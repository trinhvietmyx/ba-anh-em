import re
from datetime import UTC, datetime
from secrets import token_hex
from uuid import UUID

from psycopg.errors import ExclusionViolation

from app.core.errors import fail
from app.repositories import advanced as records
from app.repositories import reservations as tables
from app.repositories.reservations import Db, Row
from app.schemas.advanced import CreateEvent, CreateReview, DecideEvent, ModerateReview
from app.services import reservations


def submit_event(conn: Db, session: Row, body: CreateEvent, key: str) -> Row:
    fingerprint = reservations.request_hash(body)
    row = records.find_event_retry(conn, session, key)
    if row is None:
        phone = re.sub(r"[\s().-]", "", body.phone)
        if not re.fullmatch(r"\+?[0-9]{8,15}", phone):
            fail(422, "CONTACT_INVALID", "Nhập số điện thoại hợp lệ.")
        start = reservations.slot_start(body.date, body.time)
        if reason := reservations.slot_reason(start, datetime.now(UTC)):
            fail(409, reason, "Khung giờ này đã đóng hoặc ngoài thời gian nhận đặt.")
        row = records.create_event(conn, session, body, phone, key, fingerprint)
    if row["request_hash"] != fingerprint:
        fail(409, "IDEMPOTENCY_CONFLICT", "Mã gửi lại đã dùng cho dữ liệu khác.")
    return row


def allocate_event(conn: Db, event: Row, actor: Row) -> UUID:
    start = reservations.slot_start(event["date"], event["time"])
    if reason := reservations.slot_reason(start, datetime.now(UTC)):
        fail(409, reason, "Khung giờ tổ chức đã đóng.")
    end = start + reservations.MEAL_DURATION
    locked = tables.lock_group_tables(conn, start, end, event["guests"])
    if not locked:
        fail(409, "EVENT_CAPACITY_UNAVAILABLE", "Không còn đủ bàn cho số khách của tiệc.")
    booking = tables.create_reservation(
        conn,
        code="BAE-" + token_hex(5).upper(),
        user_id=event["user_id"],
        contact_name=event["name"],
        contact_phone=event["phone"],
        note=event["note"],
        guests=event["guests"],
        start=start,
        end=end,
        hold_until=None,
        source="web",
        status="confirmed",
    )
    try:
        for table in locked:
            tables.add_allocation(conn, booking["id"], table["id"], start, end, "committed")
    except ExclusionViolation:
        fail(409, "EVENT_CAPACITY_UNAVAILABLE", "Bàn đã được dùng trong khung giờ này.")
    tables.grant_reservation(conn, booking["id"], event["session_id"])
    tables.record_event(
        conn,
        booking["id"],
        actor_kind="staff",
        user_id=actor["user_id"],
        event_type="event_accepted",
        new_status="confirmed",
        data={"occasion": event["occasion"]},
    )
    return booking["id"]


def decide_event(conn: Db, session: Row, event_id: UUID, body: DecideEvent) -> Row:
    if body.status == "accepted":
        tables.begin_reservation_write(conn)
    event = records.event_by_id(conn, event_id, lock=True)
    if event is None:
        fail(404, "EVENT_NOT_FOUND", "Không tìm thấy yêu cầu tiệc.")
    if event["version"] != body.expected_version or event["status"] != "pending":
        fail(409, "EVENT_VERSION_CONFLICT", "Yêu cầu đã thay đổi. Hãy tải lại danh sách.")
    if body.status == "declined" and not body.note:
        fail(422, "EVENT_REASON_REQUIRED", "Nhập lý do từ chối tiệc.")
    booking_id = allocate_event(conn, event, session) if body.status == "accepted" else None
    return records.decide_event(conn, event_id, session["user_id"], body, booking_id)


def guest_review(conn: Db, session: Row, code: str) -> Row | None:
    booking = reservations.guest_reservation(conn, session["id"], code)
    return records.review_for_booking(conn, booking["id"])


def submit_review(conn: Db, session: Row, code: str, body: CreateReview) -> Row:
    booking = reservations.guest_reservation(conn, session["id"], code, lock=True)
    if booking["status"] != "completed":
        fail(409, "REVIEW_NOT_ELIGIBLE", "Bạn có thể đánh giá sau khi lượt đặt hoàn thành.")
    review = records.create_review(conn, booking["id"], body)
    if review is None:
        fail(409, "REVIEW_EXISTS", "Lượt đặt này đã có đánh giá.")
    return review


def moderate_review(conn: Db, session: Row, review_id: UUID, body: ModerateReview) -> Row:
    review = records.review_by_id(conn, review_id, lock=True)
    if review is None:
        fail(404, "REVIEW_NOT_FOUND", "Không tìm thấy đánh giá.")
    if review["version"] != body.expected_version:
        fail(409, "REVIEW_VERSION_CONFLICT", "Đánh giá đã thay đổi. Hãy tải lại danh sách.")
    if body.status == "declined" and not body.note:
        fail(422, "REVIEW_REASON_REQUIRED", "Nhập lý do ẩn hoặc từ chối đánh giá.")
    return records.moderate(conn, review_id, session["user_id"], body)
