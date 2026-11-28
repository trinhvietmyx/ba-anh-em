import hashlib
import json
from datetime import UTC, datetime
from uuid import UUID, uuid4

from psycopg import Connection

from app.core.errors import fail
from app.repositories import deposits as records
from app.schemas.deposits import (
    EvidenceSummary,
    FlagDeposit,
    GuestDeposit,
    MatchDeposit,
    Observation,
    OpsDeposit,
    OpsDepositPage,
    OpsDepositSummary,
    Payee,
    ReconciliationHistory,
    ReservationContext,
)
from app.services.reservations import guest_reservation
from app.services.vietqr import configured_amount, configured_payee, payment_link


def _deposit(conn: Connection, deposit_id: UUID) -> dict:
    row = records.find_deposit(conn, deposit_id)
    if row is None:
        fail(404, "DEPOSIT_NOT_FOUND", "Không tìm thấy khoản cọc.")
    return row


def _status_reason(row: dict) -> str | None:
    if row["status_reason"]:
        return row["status_reason"]
    if row["effective_status"] == "expired":
        return "HOLD_EXPIRED"
    return None


def _guest_view(row: dict) -> GuestDeposit:
    payee = None
    qr = None
    if row["effective_status"] in {"pending", "review"}:
        payee = Payee(
            bank_code=row["bank_code"],
            account_number=row["account_number"],
            account_name=row["account_name"],
        )
        qr = payment_link(
            payee.bank_code,
            payee.account_number,
            payee.account_name,
            int(row["amount_due_vnd"]),
            row["reference"],
        )
    return GuestDeposit(
        id=row["id"],
        amount_due=row["amount_due_vnd"],
        expires_at=row["expires_at"],
        reference=row["reference"],
        status=row["effective_status"],
        status_reason=_status_reason(row),
        pay_to=payee,
        qr_image=qr,
        version=row["version"],
    )


def _ops_summary(row: dict) -> OpsDepositSummary:
    return OpsDepositSummary(
        id=row["id"],
        amount_due=row["amount_due_vnd"],
        amount_received=row["amount_received_vnd"],
        date=row["local_date"],
        time=row["local_time"],
        reservation_id=row["reservation_id"],
        reservation_code=row["reservation_code"],
        status=row["effective_status"],
        status_reason=_status_reason(row),
        late=row["effective_status"] == "expired"
        or row["status_reason"] in {"LATE_TRANSFER", "HOLD_RELEASED"},
        version=row["version"],
    )


def _ops_detail(conn: Connection, row: dict) -> OpsDeposit:
    summary = _ops_summary(row)
    entries = records.history(conn, row["id"])
    last_evidence = next((entry for entry in entries if entry["payment_transaction_id"]), None)
    last_observation = next(
        (entry["observation"] for entry in entries if entry["observation"]), None
    )
    tables = records.reservation_table_context(conn, row["reservation_id"])
    return OpsDeposit(
        **summary.model_dump(),
        expires_at=row["expires_at"],
        reference=row["reference"],
        allowed_decisions=[] if summary.status == "verified" else ["match", "flag_exception"],
        history=[
            ReconciliationHistory(
                actor_label=entry["display_name"],
                decision=entry["decision"],
                note=entry["reason"],
                occurred_at=entry["created_at"],
                reason_code=entry["reason_code"],
            )
            for entry in entries
        ],
        latest_evidence=EvidenceSummary(
            source_label="Sao kê do nhân sự đối chiếu",
            transaction_id=last_evidence["transaction_ref"],
            transfer_content=last_evidence["transfer_content"],
            transferred_at=last_evidence["transferred_at"],
        )
        if last_evidence
        else None,
        latest_observation=Observation.model_validate(last_observation)
        if last_observation
        else None,
        reservation_context=ReservationContext(
            status=row["reservation_status"].replace("_", "-"),
            table_codes=sorted(
                {
                    table["code"]
                    for table in tables
                    if table["state"] == "committed"
                    or (
                        table["state"] == "held"
                        and row["hold_until"] is not None
                        and row["hold_until"] > datetime.now(UTC)
                    )
                }
            ),
            reassigned_table_codes=sorted(
                {
                    table["code"]
                    for table in tables
                    if table["state"] == "released" and table["reassigned"]
                }
            ),
        ),
    )


def _request_digest(value: dict) -> str:
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


def _reserve(
    conn: Connection, session_id: UUID, operation: str, key: str, value: dict
) -> UUID | None:
    digest = _request_digest(value)
    replay = records.reserve_key(conn, session_id, operation, key, digest)
    if replay is None:
        return None
    if replay["request_hash"] != digest or replay["deposit_request_id"] is None:
        fail(409, "IDEMPOTENCY_CONFLICT", "Mã lần gửi đã được dùng với dữ liệu khác.")
    return replay["deposit_request_id"]


def issue(conn: Connection, session_id: UUID, code: str, key: str) -> tuple[GuestDeposit, bool]:
    reservation = guest_reservation(conn, session_id, code, lock=True)
    replay = _reserve(conn, session_id, "create", key, {"reservation_id": str(reservation["id"])})
    if replay:
        return _guest_view(_deposit(conn, replay)), False

    existing = records.find_reservation_deposit(conn, reservation["id"])
    if existing:
        records.finish_key(conn, session_id, "create", key, existing["id"])
        return _guest_view(existing), False

    if reservation["status"] != "pending":
        fail(409, "DEPOSIT_UNAVAILABLE", "Lượt đặt chưa còn đủ điều kiện để cấp cọc.")
    payee = configured_payee()
    amount = configured_amount()
    if payee is None or amount is None:
        fail(503, "PAYMENT_UNCONFIGURED", "Chưa cấu hình VietQR cho website.")
    deposit_id = records.insert_deposit(
        conn, reservation, amount, "BAE" + uuid4().hex[:16].upper(), payee
    )
    if deposit_id is None:
        fail(409, "HOLD_EXPIRED", "Lượt đặt đã hết thời hạn giữ bàn.")
    records.finish_key(conn, session_id, "create", key, deposit_id)
    return _guest_view(_deposit(conn, deposit_id)), True


def guest_detail(conn: Connection, session_id: UUID, code: str, deposit_id: UUID) -> GuestDeposit:
    reservation = guest_reservation(conn, session_id, code)
    row = _deposit(conn, deposit_id)
    if row["reservation_id"] != reservation["id"]:
        fail(404, "DEPOSIT_NOT_FOUND", "Không tìm thấy khoản cọc.")
    return _guest_view(row)


def ops_list(
    conn: Connection, status: str, reservation: str | None, cursor: str | None, limit: int
) -> OpsDepositPage:
    try:
        cursor_id = UUID(cursor) if cursor else None
    except ValueError:
        fail(400, "INVALID_CURSOR", "Vị trí phân trang không hợp lệ.")
    rows = records.list_deposits(conn, status, reservation, cursor_id, limit + 1)
    return OpsDepositPage(
        items=[_ops_summary(row) for row in rows[:limit]],
        next_cursor=str(rows[limit - 1]["id"]) if len(rows) > limit else None,
    )


def ops_detail(conn: Connection, deposit_id: UUID, session_id: UUID, key: str | None) -> OpsDeposit:
    row = _deposit(conn, deposit_id)
    if key is not None:
        replay = records.find_key(conn, session_id, "reconcile", key)
        if replay is None or replay["deposit_request_id"] != deposit_id:
            fail(404, "RECONCILIATION_NOT_FOUND", "Chưa ghi nhận lần đối chiếu này.")
    return _ops_detail(conn, row)


def _match(conn: Connection, row: dict, reservation: dict, actor: UUID, data: MatchDeposit) -> None:
    evidence = data.evidence
    if evidence.amount_received != row["amount_due_vnd"]:
        fail(409, "AMOUNT_MISMATCH", "Số tiền trên sao kê khác số tiền cọc.")
    if evidence.transfer_content.upper() != row["reference"]:
        fail(409, "REFERENCE_MISMATCH", "Nội dung trên sao kê khác mã chuyển khoản.")
    if evidence.transferred_at > datetime.now(UTC) or evidence.transferred_at < row[
        "created_at"
    ].replace(microsecond=0):
        fail(422, "INVALID_TRANSFER_TIME", "Giờ chuyển khoản nằm ngoài khoảng hợp lệ.")

    transaction_id = records.insert_transaction(conn, row, evidence)
    if transaction_id is None:
        fail(409, "DUPLICATE_TRANSACTION", "Giao dịch này đã được đối chiếu.")

    reason_code = None
    fallback_note = None
    if evidence.transferred_at >= row["expires_at"]:
        reason_code, fallback_note = "LATE_TRANSFER", "Giao dịch đến sau hạn giữ bàn."
    elif not records.confirm_active_hold(conn, reservation["id"], actor):
        reason_code, fallback_note = "HOLD_RELEASED", "Bàn đã hết hạn giữ hoặc đã được giải phóng."

    records.update_deposit(
        conn,
        row["id"],
        "exception" if reason_code else "verified",
        reason_code,
        evidence.amount_received,
    )
    records.insert_reconciliation(
        conn,
        row["id"],
        actor,
        "exception" if reason_code else "matched",
        reason_code,
        data.note or fallback_note,
        transaction_id,
        None,
    )


def reconcile(
    conn: Connection, deposit_id: UUID, session: dict, key: str, data: MatchDeposit | FlagDeposit
) -> OpsDeposit:
    # Mọi thay đổi giữ bàn bắt đầu bằng khóa dòng đặt bàn.
    reservation = records.lock_reservation_for_deposit(conn, deposit_id)
    if reservation is None:
        fail(404, "DEPOSIT_NOT_FOUND", "Không tìm thấy khoản cọc.")
    row = _deposit(conn, deposit_id)
    request = {"deposit_id": str(deposit_id), **data.model_dump(mode="json", exclude_none=True)}
    replay = _reserve(conn, session["id"], "reconcile", key, request)
    if replay:
        return _ops_detail(conn, row)

    if row["version"] != data.expected_version:
        fail(409, "VERSION_CONFLICT", "Khoản cọc đã thay đổi. Hãy tải lại trước khi đối chiếu.")
    if row["status"] == "verified":
        fail(409, "DEPOSIT_ALREADY_VERIFIED", "Khoản cọc đã được xác minh.")
    if isinstance(data, MatchDeposit):
        _match(conn, row, reservation, session["user_id"], data)
    else:
        records.update_deposit(
            conn, deposit_id, "exception", "MANUAL_EXCEPTION", row["amount_received_vnd"]
        )
        records.insert_reconciliation(
            conn,
            deposit_id,
            session["user_id"],
            "exception",
            "MANUAL_EXCEPTION",
            data.note,
            None,
            data.observation,
        )
    records.finish_key(conn, session["id"], "reconcile", key, deposit_id)
    return _ops_detail(conn, _deposit(conn, deposit_id))
