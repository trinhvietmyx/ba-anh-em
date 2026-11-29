import hashlib
import json
import re
from collections import Counter, defaultdict
from datetime import UTC, date, datetime, time, timedelta
from secrets import token_hex
from uuid import UUID
from zoneinfo import ZoneInfo

from psycopg.errors import ExclusionViolation
from pydantic import BaseModel

from app.core.errors import fail
from app.repositories import advanced as events_repository
from app.repositories import reservations as repository
from app.repositories.reservations import Db, Row
from app.schemas.reservations import (
    AssignTables,
    CreateReservation,
    ReplacePreorder,
    UpdatePreparation,
    UpdateService,
)

VENUE_ZONE = ZoneInfo("Asia/Ho_Chi_Minh")
SERVICE_STARTS = (
    "11:00",
    "11:30",
    "12:00",
    "12:30",
    "17:00",
    "17:30",
    "18:00",
    "18:30",
    "19:00",
    "19:30",
    "20:00",
    "20:30",
)
MEAL_DURATION = timedelta(minutes=90)
HOLD_DURATION = timedelta(minutes=15)
BOOKING_HORIZON = 60
SERVICE_MINUTES_PER_DAY = 480
RESERVATION_STATUSES = ("pending", "confirmed", "arrived", "completed", "no-show", "cancelled")


def slot_start(day: date, hour: str) -> datetime:
    return datetime.combine(day, time.fromisoformat(hour), tzinfo=VENUE_ZONE)


def day_window(day: date) -> tuple[datetime, datetime]:
    return slot_start(day, "00:00"), slot_start(day + timedelta(days=1), "00:00")


def slot_reason(start: datetime, now: datetime) -> str | None:
    venue_start = start.astimezone(VENUE_ZONE)
    if venue_start.strftime("%H:%M") not in SERVICE_STARTS or venue_start <= now:
        return "SLOT_CLOSED"
    if (venue_start.date() - now.astimezone(VENUE_ZONE).date()).days > BOOKING_HORIZON:
        return "BOOKING_WINDOW_CLOSED"
    return None


def availability(conn: Db, day: date, guests: int, time_filter: str | None) -> Row:
    now = datetime.now(UTC)
    slots = []
    for hour in (time_filter,) if time_filter else SERVICE_STARTS:
        start = slot_start(day, hour)
        reason = slot_reason(start, now)
        if reason is None and not repository.find_open_tables(
            conn, start, start + MEAL_DURATION, guests
        ):
            reason = "CAPACITY_UNAVAILABLE"
        slots.append(
            {"time": hour, "starts_at": start, "available": reason is None, "reason": reason}
        )
    return {"date": day, "guests": guests, "slots": slots, "time_zone": VENUE_ZONE.key}


def guest_reservation(conn: Db, session_id: UUID, code: str, *, lock: bool = False) -> Row:
    row = repository.find_guest_reservation(conn, session_id, code.upper(), lock=lock)
    if row is None:
        fail(404, "RESERVATION_NOT_FOUND", "Không tìm thấy lượt đặt này.")
    return row


def staff_reservation(conn: Db, identifier: UUID, *, lock: bool = False) -> Row:
    row = repository.find_reservation(conn, identifier, lock=lock)
    if row is None:
        fail(404, "RESERVATION_NOT_FOUND", "Không tìm thấy lượt đặt này.")
    return row


def reservation_state(row: Row, now: datetime) -> tuple[str, str | None]:
    if row["status"] == "pending" and row["hold_until"] <= now:
        return "cancelled", "HOLD_EXPIRED"
    return row["status"].replace("_", "-"), row["status_reason"]


def summary(conn: Db, row: Row, *, guest: bool = False) -> Row:
    start = row["starts_at"].astimezone(VENUE_ZONE)
    status, reason = reservation_state(row, datetime.now(UTC))
    return {
        "id": row["code"] if guest else str(row["id"]),
        "code": row["code"],
        "date": start.date(),
        "time": start.strftime("%H:%M"),
        "starts_at": row["starts_at"],
        "ends_at": row["ends_at"],
        "guests": row["guest_count"],
        "source": row["source"],
        "status": status,
        "status_reason": reason,
        "tables": []
        if guest or status in ("cancelled", "no-show")
        else repository.list_allocations(conn, row["id"]),
        "version": row["version"],
    }


def deposit_summary(deposit: Row | None, *, cancelled: bool = False) -> Row | None:
    if deposit is None:
        return None
    status = deposit["status"]
    reason = deposit["status_reason"]
    if status in ("pending", "review") and (
        cancelled or deposit["expires_at"] <= datetime.now(UTC)
    ):
        status, reason = "expired", reason or "HOLD_EXPIRED"
    return {
        "id": str(deposit["id"]),
        "amount_due": int(deposit["amount_due_vnd"]),
        "expires_at": deposit["expires_at"],
        "status": status,
        "status_reason": reason,
    }


def customer_history(conn: Db, session: Row, cursor: str | None, limit: int) -> Row:
    rows = repository.list_customer_reservations(
        conn, session["user_id"], session["id"], cursor, limit + 1
    )
    return {
        "items": [summary(conn, row, guest=True) for row in rows[:limit]],
        "next_cursor": rows[limit - 1]["code"] if len(rows) > limit else None,
    }


def guest_view(conn: Db, row: Row) -> Row:
    response = summary(conn, row, guest=True)
    deposit = deposit_summary(
        repository.get_deposit(conn, row["id"]), cancelled=response["status"] == "cancelled"
    )
    preorder = repository.get_preorder(conn, row["id"])
    actions = []
    if row["starts_at"] > datetime.now(UTC):
        if response["status"] in ("pending", "confirmed"):
            actions.append("edit_preorder")
        if response["status"] == "pending" and deposit is None:
            actions.append("request_deposit")
    return {
        **response,
        "deposit": deposit,
        "items": repository.list_preorder_items(conn, row["id"]),
        "preorder_total": int(preorder["total_vnd"]) if preorder else 0,
        "next_actions": actions,
    }


def request_hash(body: BaseModel, identifier: UUID | None = None) -> str:
    payload = json.dumps(
        {
            "body": body.model_dump(mode="json"),
            "reservation": str(identifier) if identifier else None,
        },
        sort_keys=True,
        separators=(",", ":"),
    )
    return hashlib.sha256(payload.encode()).hexdigest()


def check_replay(conn: Db, session: Row, scope: str, key: str, fingerprint: str) -> Row | None:
    saved = repository.find_idempotency(conn, session["id"], scope, key)
    if saved is None:
        return None
    if saved["request_hash"] != fingerprint:
        fail(409, "IDEMPOTENCY_CONFLICT", "Mã gửi lại đã dùng cho dữ liệu khác.")
    return staff_reservation(conn, saved["reservation_id"])


def create_booking(conn: Db, session: Row, body: CreateReservation, key: str) -> Row:
    repository.begin_reservation_write(conn)
    fingerprint = request_hash(body)
    replay = check_replay(conn, session, "create", key, fingerprint)
    if replay:
        return guest_view(conn, replay)

    name = body.contact.name.strip()
    phone = re.sub(r"[\s().-]", "", body.contact.phone)
    if not name or not re.fullmatch(r"\+?[0-9]{8,15}", phone):
        fail(422, "CONTACT_INVALID", "Nhập tên và số điện thoại hợp lệ.")

    now = datetime.now(UTC)
    start = slot_start(body.date, body.time)
    reason = slot_reason(start, now)
    if reason:
        fail(409, reason, "Khung giờ này đã đóng hoặc ngoài thời gian nhận đặt.")
    end = start + MEAL_DURATION

    if body.chat_context:
        draft = repository.lock_chat_draft(conn, body.chat_context, session["id"])
        if (
            draft is None
            or draft["reservation_id"] is not None
            or draft["starts_at"] != start
            or draft["guest_count"] != body.guests
        ):
            fail(409, "CHAT_CONTEXT_INVALID", "Khung giờ trong hội thoại cần được xác nhận lại.")

    tables = repository.find_open_tables(conn, start, end, body.guests)
    if not tables:
        fail(409, "CAPACITY_UNAVAILABLE", "Hết bàn đủ chỗ ở khung giờ này.")
    selected = repository.find_tables(conn, [tables[0]["code"]])
    if not selected or selected[0]["seats"] < body.guests:
        fail(409, "CAPACITY_UNAVAILABLE", "Bàn vừa thay đổi. Hãy chọn khung giờ lại.")

    row = repository.create_reservation(
        conn,
        code="BAE-" + token_hex(5).upper(),
        user_id=session.get("user_id"),
        contact_name=name,
        contact_phone=phone,
        note=body.note,
        guests=body.guests,
        start=start,
        end=end,
        hold_until=min(now + HOLD_DURATION, start),
        source="chat" if body.chat_context else "web",
    )
    try:
        repository.add_allocation(conn, row["id"], selected[0]["id"], start, end, "held")
    except ExclusionViolation:
        fail(409, "CAPACITY_UNAVAILABLE", "Bàn vừa được đặt. Hãy chọn khung giờ khác.")
    repository.grant_reservation(conn, row["id"], session["id"])
    repository.record_event(
        conn,
        row["id"],
        actor_kind="guest",
        user_id=session.get("user_id"),
        event_type="reservation_created",
        new_status="pending",
    )
    if body.chat_context:
        repository.consume_chat_draft(conn, body.chat_context, row["id"])
    repository.record_idempotency(conn, session["id"], "create", key, fingerprint, row["id"])
    return guest_view(conn, row)


def booking_attempt(conn: Db, session_id: UUID, key: str) -> Row:
    saved = repository.find_idempotency(conn, session_id, "create", key)
    if saved is None:
        fail(404, "OUTCOME_NOT_AVAILABLE", "Chưa có kết quả cho lần gửi này.")
    return guest_view(conn, staff_reservation(conn, saved["reservation_id"]))


def check_version(row: Row, expected: int) -> None:
    if row["version"] != expected:
        fail(409, "RESERVATION_VERSION_CONFLICT", "Lượt đặt vừa thay đổi. Hãy tải lại.")


def preorder_deltas(previous: list[Row], current: list[Row]) -> list[Row]:
    old = {line["dish_id"]: line for line in previous}
    new = {line["slug"]: line for line in current}
    changes = []
    for slug in sorted(set(old) | set(new)):
        before, after = old.get(slug), new.get(slug)
        old_count = before["quantity"] if before else 0
        new_count = after["quantity"] if after else 0
        if old_count != new_count:
            item = after or before
            assert item is not None
            changes.append(
                {"dish_id": slug, "name": item["name"], "before": old_count, "after": new_count}
            )
    return changes


def replace_preorder(conn: Db, session: Row, code: str, body: ReplacePreorder, key: str) -> Row:
    repository.begin_reservation_write(conn)
    row = guest_reservation(conn, session["id"], code, lock=True)
    fingerprint = request_hash(body, row["id"])
    replay = check_replay(conn, session, "preorder", key, fingerprint)
    if replay:
        return {"reservation": guest_view(conn, replay)}
    check_version(row, body.expected_version)
    if row["status"] not in ("pending", "confirmed") or row["starts_at"] <= datetime.now(UTC):
        fail(409, "PREORDER_CLOSED", "Lượt đặt này đã đóng chỉnh sửa món.")

    slugs = [item.dish_id for item in body.items]
    if len(slugs) != len(set(slugs)):
        fail(422, "DUPLICATE_DISH", "Gộp số lượng của các dòng món trùng nhau.")
    stored = {item["slug"]: item for item in repository.list_menu_for_preorder(conn, slugs)}
    items = []
    for line in body.items:
        item = stored.get(line.dish_id)
        if not item or not item["is_published"] or not item["is_available"]:
            fail(409, "DISH_UNAVAILABLE", "Có món đã ngừng phục vụ. Hãy tải lại thực đơn.")
        if line.expected_unit_price is not None and line.expected_unit_price != item["price_vnd"]:
            fail(409, "PRICE_CHANGED", "Giá món vừa thay đổi. Hãy kiểm tra lại tổng tiền.")
        items.append({**item, "quantity": line.quantity, "note": line.note})

    old = repository.get_preorder(conn, row["id"])
    deltas = preorder_deltas(repository.list_preorder_items(conn, row["id"]), items)
    repository.save_preorder(
        conn,
        row["id"],
        items,
        total=sum(int(item["price_vnd"]) * item["quantity"] for item in items),
        released=bool(items) and row["status"] == "confirmed",
        note=body.note,
    )
    repository.record_event(
        conn,
        row["id"],
        actor_kind="guest",
        user_id=session.get("user_id"),
        event_type="preorder_updated",
        data={"deltas": deltas} if old and old["released_to_kitchen_at"] and deltas else None,
    )
    updated = repository.update_reservation(conn, row["id"])
    repository.record_idempotency(conn, session["id"], "preorder", key, fingerprint, row["id"])
    return {"reservation": guest_view(conn, updated)}


def allowed_actions(
    row: Row, *, now: datetime, deposit_verified: bool, elevated: bool = False
) -> list[str]:
    if row["status"] == "pending" and row["hold_until"] > now:
        result = ["confirm"] if deposit_verified else []
        if elevated:
            result.append("reject")
        return result
    if row["status"] == "confirmed":
        result = ["mark_arrived"]
        if now >= row["ends_at"]:
            result.append("mark_no_show")
        if elevated and now < row["ends_at"]:
            result.append("cancel")
        return result
    if row["status"] == "arrived":
        return ["complete"]
    return []


def may_cancel(session: Row) -> bool:
    return session["role"] in ("manager", "admin")


def operations_view(conn: Db, row: Row, session: Row) -> Row:
    response = summary(conn, row)
    permissions = session["permissions"]
    contact = None
    if "reservations.read_contact" in permissions:
        contact = {"name": row["contact_name"], "phone": row["contact_phone"], "note": row["note"]}
    history = []
    if "reservations.read_audit" in permissions:
        for event in repository.list_events(conn, row["id"]):
            history.append(
                {
                    "actor_label": event["display_name"],
                    "note": event["note"],
                    "occurred_at": event["created_at"],
                    "reason_code": (event["data"] or {}).get("reasonCode"),
                    "source": row["source"]
                    if event["actor_kind"] == "guest"
                    else event["actor_kind"],
                    "type": event["event_type"],
                }
            )
    deposit = deposit_summary(
        repository.get_deposit(conn, row["id"]), cancelled=response["status"] == "cancelled"
    )
    actions = []
    if "reservations.write_events" in permissions:
        actions = allowed_actions(
            row,
            now=datetime.now(UTC),
            deposit_verified=bool(deposit and deposit["status"] == "verified"),
            elevated=may_cancel(session),
        )
    return {
        **response,
        "deposit": deposit,
        "contact": contact,
        "history": history,
        "items": repository.list_preorder_items(conn, row["id"]),
        "kitchen_changed": bool(repository.last_kitchen_deltas(conn, row["id"])),
        "allowed_service_actions": actions,
    }


def list_operations(
    conn: Db,
    *,
    day: date | None,
    time_filter: str | None,
    q: str | None,
    status: str | None,
    cursor: UUID | None,
    limit: int,
    pending_changes: bool = False,
) -> Row:
    rows = repository.list_reservations(
        conn,
        window=day_window(day) if day else None,
        time=time_filter,
        q=q,
        status=status.replace("-", "_") if status else None,
        cursor=cursor,
        limit=limit + 1,
        pending_changes=pending_changes,
    )
    return {
        "items": [summary(conn, row) for row in rows[:limit]],
        "next_cursor": str(rows[limit - 1]["id"]) if len(rows) > limit else None,
    }


def allocate_tables(conn: Db, session: Row, identifier: UUID, body: AssignTables, key: str) -> Row:
    repository.begin_reservation_write(conn)
    row = staff_reservation(conn, identifier, lock=True)
    fingerprint = request_hash(body, identifier)
    replay = check_replay(conn, session, "allocation", key, fingerprint)
    if replay:
        return summary(conn, replay)
    check_version(row, body.expected_version)
    if row["status"] not in ("pending", "confirmed", "arrived"):
        fail(409, "ALLOCATION_CLOSED", "Lượt đặt này đã đóng chỉnh sửa bàn.")
    if row["ends_at"] <= datetime.now(UTC):
        fail(409, "ALLOCATION_CLOSED", "Thời lượng sử dụng bàn đã kết thúc.")
    if len(body.table_codes) != len(set(body.table_codes)):
        fail(422, "DUPLICATE_TABLE", "Mỗi bàn chỉ được chọn một lần.")
    if len(body.table_codes) > 1 and not events_repository.is_event_booking(conn, identifier):
        fail(422, "SINGLE_TABLE_REQUIRED", "Chọn một bàn đủ sức chứa cho mỗi lượt.")
    tables = repository.find_tables(conn, body.table_codes)
    if (
        len(tables) != len(body.table_codes)
        or sum(table["seats"] for table in tables) < row["guest_count"]
    ):
        fail(409, "CAPACITY_UNAVAILABLE", "Bàn đã chọn không hoạt động hoặc không đủ chỗ.")
    repository.set_allocation_state(conn, identifier, ["held", "committed"], "released")
    try:
        for table in tables:
            repository.add_allocation(
                conn,
                identifier,
                table["id"],
                row["starts_at"],
                row["ends_at"],
                "held" if row["status"] == "pending" else "committed",
            )
    except ExclusionViolation:
        fail(409, "CAPACITY_UNAVAILABLE", "Bàn vừa được xếp cho lượt khác.")
    repository.record_event(
        conn,
        identifier,
        actor_kind="staff",
        user_id=session.get("user_id"),
        event_type="allocation_changed",
        data={"tableCodes": body.table_codes},
    )
    updated = repository.update_reservation(conn, identifier)
    repository.record_idempotency(conn, session["id"], "allocation", key, fingerprint, identifier)
    return summary(conn, updated)


def record_service_event(
    conn: Db, session: Row, identifier: UUID, body: UpdateService, key: str
) -> Row:
    repository.begin_reservation_write(conn)
    row = staff_reservation(conn, identifier, lock=True)
    fingerprint = request_hash(body, identifier)
    replay = check_replay(conn, session, "service", key, fingerprint)
    if replay:
        return operations_view(conn, replay, session)
    check_version(row, body.expected_version)

    if body.action in ("reject", "cancel") and not may_cancel(session):
        fail(403, "FORBIDDEN", "Bạn không có quyền từ chối hoặc hủy lượt đặt.")
    deposit = repository.get_deposit(conn, identifier)
    actions = allowed_actions(
        row,
        now=datetime.now(UTC),
        deposit_verified=bool(deposit and deposit["status"] == "verified"),
        elevated=may_cancel(session),
    )
    if body.action not in actions:
        fail(
            409,
            "INVALID_SERVICE_TRANSITION",
            "Trạng thái hoặc thời gian chưa cho phép thao tác này.",
        )
    if body.action == "mark_no_show" and not body.confirm_no_show:
        fail(422, "NO_SHOW_CONFIRMATION_REQUIRED", "Vui lòng xác nhận khách không đến.")
    if body.action in ("reject", "cancel") and not (body.note or "").strip():
        fail(422, "REASON_REQUIRED", "Vui lòng ghi lý do từ chối hoặc hủy.")

    status, reason = {
        "confirm": ("confirmed", None),
        "mark_arrived": ("arrived", None),
        "complete": ("completed", None),
        "mark_no_show": ("no_show", "NO_SHOW"),
        "cancel": ("cancelled", "STAFF_CANCELLED"),
        "reject": ("cancelled", "STAFF_REJECTED"),
    }[body.action]
    if status == "confirmed":
        if not repository.list_allocations(conn, identifier):
            fail(409, "ALLOCATION_REQUIRED", "Hãy xếp bàn trước khi xác nhận lượt đặt.")
        repository.set_allocation_state(conn, identifier, ["held"], "committed")
        repository.release_preorder(conn, identifier)
    if status in ("cancelled", "no_show"):
        repository.set_allocation_state(conn, identifier, ["held", "committed"], "released")
        repository.update_preorder_status(conn, identifier, "cancelled")
    repository.record_event(
        conn,
        identifier,
        actor_kind="staff",
        user_id=session.get("user_id"),
        event_type=body.action,
        old_status=row["status"],
        new_status=status,
        note=body.note,
        data={"reasonCode": reason} if reason else None,
    )
    updated = repository.update_reservation(conn, identifier, status=status, reason=reason)
    repository.record_idempotency(conn, session["id"], "service", key, fingerprint, identifier)
    return operations_view(conn, updated, session)


def floorplan(conn: Db, day: date, hour: str, area: str | None) -> Row:
    start = slot_start(day, hour)
    end = start + MEAL_DURATION
    areas = repository.active_areas(conn)
    states: dict[str | None, str] = {None: "available", "held": "held", "committed": "booked"}
    tables = []
    for row in repository.floor_tables(conn, start, end, area):
        identifier = row["reservation_id"]
        tables.append(
            {
                **row,
                "state": (
                    "occupied"
                    if row["reservation_status"] == "arrived"
                    else states[row["allocation_state"]]
                ),
                "reservation_id": str(identifier) if identifier else None,
            }
        )
    reservations = [
        {**summary(conn, row), "allows_multiple_tables": row["allows_multiple_tables"]}
        for row in repository.overlapping_reservations(conn, start, end)
    ]
    if area:
        reservations = [
            row
            for row in reservations
            if any(assignment["area"] == area for assignment in row["tables"])
        ]
    return {
        "date": day,
        "time": hour,
        "time_zone": VENUE_ZONE.key,
        "areas": areas,
        "tables": tables,
        "reservations": reservations,
    }


def kitchen_view(conn: Db, row: Row) -> Row:
    deltas = (
        []
        if row["status"] in ("cancelled", "no_show")
        else repository.last_kitchen_deltas(conn, row["id"])
    )
    cancelled = row["kitchen_status"] == "cancelled"
    return {
        "reservation_id": str(row["id"]),
        "code": row["code"],
        "time": row["starts_at"].astimezone(VENUE_ZONE).strftime("%H:%M"),
        "items": [] if cancelled else repository.list_preorder_items(conn, row["id"]),
        "deltas": deltas,
        "changed_after_cutoff": cancelled or bool(deltas),
        "note": row["preorder_note"],
        "kitchen_status": row["kitchen_status"],
        "version": row["version"],
    }


def kitchen_preparations(conn: Db, day: date, time_filter: str | None, changes_only: bool) -> Row:
    rows = repository.kitchen_rows(conn, *day_window(day))
    tickets = []
    for row in rows:
        ticket = kitchen_view(conn, row)
        if time_filter and ticket["time"] != time_filter:
            continue
        if changes_only and not ticket["changed_after_cutoff"]:
            continue
        tickets.append(ticket)
    return {"date": day, "time_zone": VENUE_ZONE.key, "tickets": tickets}


def update_kitchen(conn: Db, session: Row, identifier: UUID, body: UpdatePreparation) -> Row:
    row = staff_reservation(conn, identifier, lock=True)
    check_version(row, body.expected_version)
    preorder = repository.get_preorder(conn, identifier)
    if (
        row["status"] not in ("confirmed", "arrived")
        or not preorder
        or not preorder["released_to_kitchen_at"]
    ):
        fail(409, "PREPARATION_CLOSED", "Phiếu này chưa được chuyển vào bếp hoặc đã đóng.")
    allowed = {
        "pending": {"preparing", "ready"},
        "preparing": {"pending", "ready"},
        "ready": {"preparing"},
        "cancelled": set(),
    }
    if body.status == preorder["kitchen_status"]:
        return kitchen_view(
            conn,
            {
                **row,
                "preorder_note": preorder["note"],
                "kitchen_status": preorder["kitchen_status"],
            },
        )
    if body.status not in allowed[preorder["kitchen_status"]]:
        fail(409, "INVALID_PREPARATION_TRANSITION", "Không thể đổi trạng thái phiếu bếp.")
    repository.update_preorder_status(conn, identifier, body.status)
    repository.record_event(
        conn,
        identifier,
        actor_kind="staff",
        user_id=session.get("user_id"),
        event_type="kitchen_updated",
        data={"kitchenStatus": body.status},
    )
    updated = repository.update_reservation(conn, identifier)
    return kitchen_view(
        conn, {**updated, "preorder_note": preorder["note"], "kitchen_status": body.status}
    )


def report_stats(conn: Db, first: date, last: date, granularity: str) -> Row:
    days = (last - first).days + 1
    if days < 1 or days > 366:
        fail(422, "INVALID_REPORT_RANGE", "Chọn khoảng ngày hợp lệ, tối đa 366 ngày.")
    now = datetime.now(UTC)
    start, end = day_window(first)[0], day_window(last)[1]
    rows = repository.report_rows(conn, start, end)
    counts: Counter[str] = Counter()
    counts_by_source: Counter[tuple[str, str]] = Counter()
    bucket_counts: dict[date, Counter[str]] = defaultdict(Counter)
    expected_guests = verified_count = verified_total = completed_value = 0
    for row in rows:
        status, _ = reservation_state(row, now)
        counts[status] += 1
        counts_by_source[(status, row["source"])] += 1
        day = row["starts_at"].astimezone(VENUE_ZONE).date()
        if granularity == "week":
            day -= timedelta(days=day.weekday())
        elif granularity == "month":
            day = day.replace(day=1)
        bucket_counts[day]["reservations"] += 1
        if status not in ("cancelled", "no-show"):
            expected_guests += row["guest_count"]
            bucket_counts[day]["guests"] += row["guest_count"]
        if status == "no-show":
            bucket_counts[day]["no_shows"] += 1
        if status == "completed":
            completed_value += int(row["total_vnd"] or 0)
        if row["deposit_id"]:
            verified_count += 1
            verified_total += int(row["amount_received_vnd"] or 0)
    no_show = counts["no-show"]
    evaluated = counts["completed"] + counts["no-show"] + counts["arrived"]
    occupied, table_count = repository.table_use(conn, start, end)
    metrics: list[tuple[str, str, float | int | None]] = [
        ("reservations", "count", len(rows)),
        ("expected_guests", "count", expected_guests),
        ("no_show_count", "count", no_show),
        ("no_show_rate", "ratio", no_show / evaluated if evaluated else None),
        ("cancelled_count", "count", counts["cancelled"]),
        ("verified_deposit_count", "count", verified_count),
        ("verified_deposit_vnd", "vnd", verified_total),
        (
            "table_utilization",
            "ratio",
            occupied / (table_count * days * SERVICE_MINUTES_PER_DAY) if table_count else None,
        ),
        ("completed_preorder_vnd", "vnd", completed_value),
    ]
    return {
        "as_of": now,
        "from": first,
        "to": last,
        "time_zone": VENUE_ZONE.key,
        "metrics": [{"key": key, "unit": unit, "value": value} for key, unit, value in metrics],
        "by_status": [
            {
                "status": state,
                "total": counts[state],
                "web": counts_by_source[(state, "web")],
                "chat": counts_by_source[(state, "chat")],
            }
            for state in RESERVATION_STATUSES
        ],
        "buckets": [
            {
                "date": day,
                "reservations": bucket["reservations"],
                "guests": bucket["guests"],
                "no_shows": bucket["no_shows"],
            }
            for day, bucket in sorted(bucket_counts.items())
        ],
        "top_dishes": repository.top_dishes(conn, start, end),
    }
