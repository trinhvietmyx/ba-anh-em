from datetime import datetime
from uuid import UUID

from app.repositories.reservations import Db, Row


def list_for_reservation(conn: Db, reservation_id: UUID) -> list[Row]:
    return conn.execute(
        """
        SELECT * FROM reservation_change_requests WHERE reservation_id = %s
        ORDER BY created_at DESC, id DESC
        """,
        (reservation_id,),
    ).fetchall()


def find_replay(conn: Db, reservation_id: UUID, session_id: UUID, key: str) -> Row | None:
    return conn.execute(
        """
        SELECT * FROM reservation_change_requests
        WHERE reservation_id = %s AND session_id = %s AND request_key = %s
        """,
        (reservation_id, session_id, key),
    ).fetchone()


def find_change(conn: Db, reservation_id: UUID, request_id: UUID) -> Row | None:
    return conn.execute(
        "SELECT * FROM reservation_change_requests WHERE reservation_id = %s AND id = %s",
        (reservation_id, request_id),
    ).fetchone()


def has_pending(conn: Db, reservation_id: UUID) -> bool:
    return (
        conn.execute(
            "SELECT 1 FROM reservation_change_requests WHERE reservation_id = %s AND status = 'pending'",
            (reservation_id,),
        ).fetchone()
        is not None
    )


def create(
    conn: Db,
    reservation_id: UUID,
    session_id: UUID,
    key: str,
    fingerprint: str,
    kind: str,
    reason: str,
    start: datetime | None,
    guests: int | None,
) -> Row:
    row = conn.execute(
        """
        INSERT INTO reservation_change_requests (
            reservation_id, session_id, request_key, request_hash, kind, reason,
            proposed_starts_at, proposed_guest_count
        ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s) RETURNING *
        """,
        (reservation_id, session_id, key, fingerprint, kind, reason, start, guests),
    ).fetchone()
    assert row is not None
    return row


def decide(conn: Db, change_id: UUID, actor: UUID, status: str, reason: str | None) -> Row:
    row = conn.execute(
        """
        UPDATE reservation_change_requests
        SET status = %s, decided_by = %s, decision_reason = %s, decided_at = clock_timestamp(),
            updated_at = clock_timestamp(), version = version + 1
        WHERE id = %s RETURNING *
        """,
        (status, actor, reason, change_id),
    ).fetchone()
    assert row is not None
    return row


def move_booking(conn: Db, identifier: UUID, start: datetime, end: datetime, guests: int) -> Row:
    row = conn.execute(
        """
        UPDATE reservations SET starts_at = %s, ends_at = %s, guest_count = %s,
            version = version + 1, updated_at = clock_timestamp()
        WHERE id = %s RETURNING *
        """,
        (start, end, guests, identifier),
    ).fetchone()
    assert row is not None
    return row
