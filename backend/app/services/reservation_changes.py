from datetime import UTC, datetime
from uuid import UUID

from psycopg.errors import ExclusionViolation

from app.core.errors import fail
from app.repositories import reservation_changes as changes
from app.repositories import reservations as records
from app.repositories.advanced import is_event_booking
from app.repositories.reservations import Db, Row
from app.schemas.reservation_changes import CreateChange, DecideChange
from app.services import reservations as bookings

ACTIVE_ALLOCATIONS = ["held", "committed"]


def change_view(change: Row) -> Row:
    start = change["proposed_starts_at"]
    local = start.astimezone(bookings.VENUE_ZONE) if start else None
    return {
        **change,
        "proposed_date": local.date() if local else None,
        "proposed_time": local.strftime("%H:%M") if local else None,
    }


def is_open(row: Row, now: datetime) -> bool:
    status, _ = bookings.reservation_state(row, now)
    return status in ("pending", "confirmed") and row["starts_at"] > now


def guest_list(conn: Db, session: Row, code: str) -> Row:
    booking = bookings.guest_reservation(conn, session["id"], code)
    requests = changes.list_for_reservation(conn, booking["id"])
    return {
        "items": [change_view(change) for change in requests],
        "can_request": is_open(booking, datetime.now(UTC))
        and not any(change["status"] == "pending" for change in requests),
    }


def staff_list(conn: Db, session: Row, identifier: UUID) -> Row:
    booking = bookings.staff_reservation(conn, identifier)
    return {
        "items": [change_view(change) for change in changes.list_for_reservation(conn, identifier)],
        "reservation": bookings.operations_view(conn, booking, session),
        "can_approve": is_open(booking, datetime.now(UTC)),
    }


def validate_new_slot(booking: Row, start: datetime, now: datetime) -> None:
    reason = bookings.slot_reason(start, now)
    if reason:
        fail(409, reason, "Khung giờ mới đã đóng hoặc ngoài thời gian nhận đặt.")
    if booking["status"] == "pending" and start < booking["hold_until"]:
        fail(409, "SLOT_BEFORE_HOLD_END", "Chọn giờ sau hạn giữ bàn hiện tại.")


def create_change(conn: Db, session: Row, code: str, body: CreateChange, key: str) -> Row:
    booking = bookings.guest_reservation(conn, session["id"], code, lock=True)
    identifier = booking["id"]
    fingerprint = bookings.request_hash(body, identifier)
    replay = changes.find_replay(conn, identifier, session["id"], key)
    if replay:
        if replay["request_hash"] != fingerprint:
            fail(409, "IDEMPOTENCY_CONFLICT", "Mã gửi lại đã dùng cho dữ liệu khác.")
        return change_view(replay)

    bookings.check_version(booking, body.expected_version)
    now = datetime.now(UTC)
    if not is_open(booking, now):
        fail(409, "CHANGE_CLOSED", "Lượt này đã quá giờ hoặc không còn nhận yêu cầu đổi/hủy.")
    if changes.has_pending(conn, identifier):
        fail(409, "CHANGE_ALREADY_PENDING", "Lượt đặt này đã có yêu cầu đang chờ xử lý.")
    start, guests = None, None
    if body.date is not None and body.time is not None:
        start = bookings.slot_start(body.date, body.time)
        guests = body.guests if body.guests is not None else booking["guest_count"]
        validate_new_slot(booking, start, now)
        if start == booking["starts_at"] and guests == booking["guest_count"]:
            fail(422, "UNCHANGED_BOOKING", "Hãy đổi ngày, giờ hoặc số khách.")
    change = changes.create(
        conn, identifier, session["id"], key, fingerprint, body.kind, body.reason, start, guests
    )
    records.record_event(
        conn,
        identifier,
        actor_kind="guest",
        user_id=session.get("user_id"),
        event_type="change_requested",
        note=body.reason,
        data={"changeId": str(change["id"]), "kind": body.kind},
    )
    return change_view(change)


def reschedule(conn: Db, booking: Row, change: Row, now: datetime) -> Row:
    identifier = booking["id"]
    start, guests = change["proposed_starts_at"], change["proposed_guest_count"]
    validate_new_slot(booking, start, now)
    end = start + bookings.MEAL_DURATION
    if is_event_booking(conn, identifier):
        selected = records.lock_group_tables(
            conn, start, end, guests, exclude_reservation=identifier
        )
    else:
        tables = records.find_open_tables(conn, start, end, guests, exclude_reservation=identifier)
        selected = records.find_tables(conn, [tables[0]["code"]]) if tables else []
    if sum(table["seats"] for table in selected) < guests:
        fail(
            409,
            "CAPACITY_UNAVAILABLE",
            "Khung giờ mới không còn bàn đủ chỗ. Lịch cũ vẫn giữ nguyên.",
        )

    records.set_allocation_state(conn, identifier, ACTIVE_ALLOCATIONS, "released")
    try:
        for table in selected:
            records.add_allocation(
                conn,
                identifier,
                table["id"],
                start,
                end,
                "held" if booking["status"] == "pending" else "committed",
            )
    except ExclusionViolation:
        fail(409, "CAPACITY_UNAVAILABLE", "Bàn vừa được đặt. Lịch cũ vẫn giữ nguyên.")
    return changes.move_booking(conn, identifier, start, end, guests)


def approve(conn: Db, booking: Row, change: Row, now: datetime) -> Row:
    if change["kind"] == "reschedule":
        return reschedule(conn, booking, change, now)
    identifier = booking["id"]
    records.set_allocation_state(conn, identifier, ACTIVE_ALLOCATIONS, "released")
    records.update_preorder_status(conn, identifier, "cancelled")
    return records.update_reservation(
        conn, identifier, status="cancelled", reason="GUEST_CANCEL_APPROVED"
    )


def decide_change(
    conn: Db, session: Row, identifier: UUID, change_id: UUID, body: DecideChange
) -> Row:
    if body.status == "approved":
        records.begin_reservation_write(conn)
    booking = bookings.staff_reservation(conn, identifier, lock=True)
    change = changes.find_change(conn, identifier, change_id)
    if change is None:
        fail(404, "CHANGE_NOT_FOUND", "Không tìm thấy yêu cầu đổi/hủy.")
    if change["status"] != "pending" or change["version"] != body.expected_version:
        fail(409, "CHANGE_ALREADY_DECIDED", "Yêu cầu đã thay đổi. Hãy tải lại kết quả.")

    previous_status = booking["status"]
    if body.status == "approved":
        now = datetime.now(UTC)
        if not is_open(booking, now):
            fail(
                409,
                "CHANGE_CLOSED",
                "Lượt này đã quá giờ hoặc đã đóng. Bạn có thể từ chối yêu cầu.",
            )
        if body.expected_reservation_version is not None:
            bookings.check_version(booking, body.expected_reservation_version)
        booking = approve(conn, booking, change, now)
    change = changes.decide(conn, change_id, session["user_id"], body.status, body.reason)
    records.record_event(
        conn,
        identifier,
        actor_kind="staff",
        user_id=session["user_id"],
        event_type=f"{change['kind']}_{body.status}",
        old_status=previous_status,
        new_status=booking["status"],
        note=body.reason,
        data={"changeId": str(change_id)},
    )
    return {
        "request": change_view(change),
        "reservation": bookings.operations_view(conn, booking, session),
    }
