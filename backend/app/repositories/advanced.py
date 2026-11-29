from uuid import UUID

from app.repositories.reservations import Db, Row
from app.schemas.advanced import CreateEvent, CreateReview, DecideEvent, ModerateReview

EVENTS = """
SELECT e.id, e.session_id, e.user_id, e.request_hash, e.status, e.occasion,
       e.note, e.version, e.created_at, e.decision_note,
       COALESCE((r.starts_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, e.event_date) AS date,
       COALESCE(to_char(r.starts_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI'),
                to_char(e.event_time, 'HH24:MI')) AS time,
       COALESCE(r.guest_count, e.guests) AS guests,
       e.contact_name AS name, e.contact_phone AS phone, r.code AS reservation_code,
       replace(r.status, '_', '-') AS reservation_status
FROM event_requests e LEFT JOIN reservations r ON r.id = e.reservation_id
"""


def find_event_retry(conn: Db, session: Row, key: str) -> Row | None:
    return conn.execute(
        EVENTS + " WHERE e.session_id = %s AND e.request_key = %s", (session["id"], key)
    ).fetchone()


def is_event_booking(conn: Db, booking_id: UUID) -> bool:
    return (
        conn.execute(
            "SELECT 1 FROM event_requests WHERE reservation_id = %s", (booking_id,)
        ).fetchone()
        is not None
    )


def create_event(
    conn: Db, session: Row, body: CreateEvent, phone: str, key: str, fingerprint: str
) -> Row:
    conn.execute(
        """
        INSERT INTO event_requests (
            session_id, user_id, request_key, request_hash, event_date, event_time,
            guests, occasion, contact_name, contact_phone, note
        ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        ON CONFLICT (session_id, request_key) DO NOTHING
        """,
        (
            session["id"],
            session["user_id"],
            key,
            fingerprint,
            body.date,
            body.time,
            body.guests,
            body.occasion,
            body.name,
            phone,
            body.note or None,
        ),
    )
    return find_event_retry(conn, session, key)


def guest_events(conn: Db, session: Row) -> list[Row]:
    return conn.execute(
        EVENTS
        + """
        WHERE e.session_id = %s OR e.user_id = %s
        ORDER BY e.created_at DESC, e.id DESC LIMIT 100
        """,
        (session["id"], session["user_id"]),
    ).fetchall()


def staff_events(conn: Db, status: str | None) -> list[Row]:
    return conn.execute(
        EVENTS
        + """
        WHERE (%s::text IS NULL OR e.status = %s)
        ORDER BY e.created_at DESC, e.id DESC LIMIT 100
        """,
        (status, status),
    ).fetchall()


def event_by_id(conn: Db, event_id: UUID, *, lock: bool = False) -> Row | None:
    query = EVENTS + " WHERE e.id = %s"
    if lock:
        query += " FOR UPDATE OF e"
    return conn.execute(query, (event_id,)).fetchone()


def decide_event(
    conn: Db, event_id: UUID, actor: UUID, body: DecideEvent, booking_id: UUID | None
) -> Row:
    conn.execute(
        """
        UPDATE event_requests SET status = %s, reservation_id = %s, decision_note = %s,
            decided_by = %s, decided_at = clock_timestamp(), updated_at = clock_timestamp(),
            version = version + 1 WHERE id = %s
        """,
        (body.status, booking_id, body.note or None, actor, event_id),
    )
    return event_by_id(conn, event_id)


def create_review(conn: Db, booking_id: UUID, body: CreateReview) -> Row | None:
    return conn.execute(
        """
        INSERT INTO reviews (reservation_id, rating, comment) VALUES (%s, %s, %s)
        ON CONFLICT (reservation_id) DO NOTHING RETURNING *
        """,
        (booking_id, body.rating, body.comment or None),
    ).fetchone()


def review_for_booking(conn: Db, booking_id: UUID) -> Row | None:
    return conn.execute("SELECT * FROM reviews WHERE reservation_id = %s", (booking_id,)).fetchone()


def review_lists(conn: Db, status: str | None) -> list[Row]:
    return conn.execute(
        """
        SELECT v.*, r.code AS reservation_code FROM reviews v
        JOIN reservations r ON r.id = v.reservation_id
        WHERE (%s::text IS NULL OR v.status = %s)
        ORDER BY v.created_at DESC, v.id DESC LIMIT 100
        """,
        (status, status),
    ).fetchall()


def review_by_id(conn: Db, review_id: UUID, *, lock: bool = False) -> Row | None:
    query = """
        SELECT v.*, r.code AS reservation_code FROM reviews v
        JOIN reservations r ON r.id = v.reservation_id WHERE v.id = %s
    """
    if lock:
        query += " FOR UPDATE OF v"
    return conn.execute(query, (review_id,)).fetchone()


def moderate(conn: Db, review_id: UUID, actor: UUID, body: ModerateReview) -> Row:
    conn.execute(
        """
        UPDATE reviews SET status = %s, decision_note = %s, moderated_by = %s,
            moderated_at = clock_timestamp(), updated_at = clock_timestamp(),
            version = version + 1 WHERE id = %s
        """,
        (body.status, body.note or None, actor, review_id),
    )
    return review_by_id(conn, review_id)
