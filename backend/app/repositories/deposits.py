from uuid import UUID

from psycopg import Connection
from psycopg.types.json import Jsonb

from app.repositories import reservations
from app.schemas.deposits import Evidence, Observation

DEPOSIT_ROWS = """
    SELECT d.*, r.code AS reservation_code, r.status AS reservation_status,
           r.starts_at, r.hold_until,
           (r.starts_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS local_date,
           to_char(r.starts_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI') AS local_time,
           CASE
               WHEN d.status IN ('pending', 'review')
                    AND (d.expires_at <= statement_timestamp() OR r.status = 'cancelled')
               THEN 'expired' ELSE d.status
           END AS effective_status
      FROM deposit_requests AS d
      JOIN reservations AS r ON r.id = d.reservation_id
"""


def lock_reservation_for_deposit(conn: Connection, deposit_id: UUID) -> dict | None:
    return conn.execute(
        """SELECT r.* FROM reservations r JOIN deposit_requests d ON d.reservation_id = r.id
         WHERE d.id = %s FOR UPDATE OF r""",
        (deposit_id,),
    ).fetchone()


def find_deposit(conn: Connection, deposit_id: UUID) -> dict | None:
    return conn.execute(DEPOSIT_ROWS + " WHERE d.id = %s", (deposit_id,)).fetchone()


def find_reservation_deposit(conn: Connection, reservation_id: UUID) -> dict | None:
    return conn.execute(
        DEPOSIT_ROWS + " WHERE d.reservation_id = %s ORDER BY d.created_at DESC, d.id DESC LIMIT 1",
        (reservation_id,),
    ).fetchone()


def insert_deposit(
    conn: Connection, reservation: dict, amount: int, reference: str, payee: tuple[str, str, str]
) -> UUID | None:
    row = conn.execute(
        """
        INSERT INTO deposit_requests
            (reservation_id, reference, amount_due_vnd, expires_at, bank_code, account_number,
             account_name)
        SELECT id, %s, %s, hold_until, %s, %s, %s
          FROM reservations
         WHERE id = %s AND status = 'pending' AND hold_until > clock_timestamp()
           AND EXISTS (
                SELECT 1 FROM table_allocations
                 WHERE reservation_id = reservations.id AND state = 'held'
           )
        RETURNING id
        """,
        (reference, amount, *payee, reservation["id"]),
    ).fetchone()
    return row["id"] if row else None


def reserve_key(
    conn: Connection, session_id: UUID, operation: str, key: str, digest: str
) -> dict | None:
    inserted = conn.execute(
        """
        INSERT INTO deposit_request_keys (session_id, operation, request_key, request_hash)
        VALUES (%s, %s, %s, %s)
        ON CONFLICT (session_id, operation, request_key) DO NOTHING
        RETURNING id
        """,
        (session_id, operation, key, digest),
    ).fetchone()
    if inserted:
        return None
    return find_key(conn, session_id, operation, key)


def find_key(conn: Connection, session_id: UUID, operation: str, key: str) -> dict | None:
    return conn.execute(
        """
        SELECT deposit_request_id, request_hash
          FROM deposit_request_keys
         WHERE session_id = %s AND operation = %s AND request_key = %s
        """,
        (session_id, operation, key),
    ).fetchone()


def finish_key(
    conn: Connection, session_id: UUID, operation: str, key: str, deposit_id: UUID
) -> None:
    conn.execute(
        """
        UPDATE deposit_request_keys SET deposit_request_id = %s
         WHERE session_id = %s AND operation = %s AND request_key = %s
        """,
        (deposit_id, session_id, operation, key),
    )


def list_deposits(
    conn: Connection, status: str, reservation: str | None, cursor: UUID | None, limit: int
) -> list[dict]:
    return conn.execute(
        f"""
        WITH deposits AS ({DEPOSIT_ROWS})
        SELECT d.* FROM deposits d
         WHERE (%(status)s = 'all' OR d.effective_status = %(status)s OR
                (%(status)s = 'open' AND d.effective_status IN ('pending', 'review', 'exception')))
           AND (%(reservation)s::text IS NULL OR d.reservation_code = %(reservation)s
                OR d.reservation_id::text = %(reservation)s)
           AND (%(cursor)s::uuid IS NULL OR (d.created_at, d.id) <
                (SELECT created_at, id FROM deposit_requests WHERE id = %(cursor)s))
         ORDER BY d.created_at DESC, d.id DESC LIMIT %(limit)s
        """,
        {"status": status, "reservation": reservation, "cursor": cursor, "limit": limit},
    ).fetchall()


def history(conn: Connection, deposit_id: UUID) -> list[dict]:
    return conn.execute(
        """
        SELECT e.*, u.display_name, p.transaction_ref, p.transfer_content, p.transferred_at
          FROM deposit_reconciliations e
          JOIN users u ON u.id = e.user_id
          LEFT JOIN payment_transactions p ON p.id = e.payment_transaction_id
         WHERE e.deposit_request_id = %s
         ORDER BY e.created_at DESC, e.id DESC
        """,
        (deposit_id,),
    ).fetchall()


def reservation_table_context(conn: Connection, reservation_id: UUID) -> list[dict]:
    return conn.execute(
        """
        SELECT DISTINCT t.code, a.state,
               EXISTS (
                   SELECT 1 FROM table_allocations other
                   JOIN reservations r ON r.id = other.reservation_id
                   WHERE other.dining_table_id = a.dining_table_id
                     AND other.reservation_id <> a.reservation_id
                     AND other.occupied_during && a.occupied_during
                     AND (other.state = 'committed' OR
                          (other.state = 'held' AND r.hold_until > statement_timestamp()))
               ) AS reassigned
          FROM table_allocations a
          JOIN dining_tables t ON t.id = a.dining_table_id
         WHERE a.reservation_id = %s
         ORDER BY t.code
        """,
        (reservation_id,),
    ).fetchall()


def insert_transaction(conn: Connection, deposit: dict, evidence: Evidence) -> UUID | None:
    row = conn.execute(
        """
        INSERT INTO payment_transactions
            (deposit_request_id, bank_source, transaction_ref, transfer_content, amount_vnd,
             transferred_at)
        VALUES (%s, %s, %s, %s, %s, %s)
        ON CONFLICT (bank_source, transaction_ref) DO NOTHING
        RETURNING id
        """,
        (
            deposit["id"],
            f"{deposit['bank_code']}:{deposit['account_number']}",
            evidence.transaction_id.upper(),
            evidence.transfer_content,
            evidence.amount_received,
            evidence.transferred_at,
        ),
    ).fetchone()
    return row["id"] if row else None


def update_deposit(
    conn: Connection, deposit_id: UUID, status: str, reason_code: str | None, amount: int | None
) -> None:
    conn.execute(
        """
        UPDATE deposit_requests
           SET status = %s, status_reason = %s, amount_received_vnd = %s,
               version = version + 1, updated_at = clock_timestamp()
         WHERE id = %s
        """,
        (status, reason_code, amount, deposit_id),
    )


def insert_reconciliation(
    conn: Connection,
    deposit_id: UUID,
    user_id: UUID,
    decision: str,
    reason_code: str | None,
    note: str | None,
    transaction_id: UUID | None,
    observation: Observation | None,
) -> None:
    conn.execute(
        """
        INSERT INTO deposit_reconciliations
            (deposit_request_id, user_id, decision, reason_code, reason, payment_transaction_id,
             observation)
        VALUES (%s, %s, %s, %s, %s, %s, %s)
        """,
        (
            deposit_id,
            user_id,
            decision,
            reason_code,
            note,
            transaction_id,
            Jsonb(observation.model_dump(exclude_none=True)) if observation else None,
        ),
    )


def confirm_active_hold(conn: Connection, reservation_id: UUID, user_id: UUID) -> bool:
    confirmed = conn.execute(
        """
        UPDATE reservations
           SET status = 'confirmed', status_reason = NULL,
               version = version + 1, updated_at = clock_timestamp()
         WHERE id = %s AND status = 'pending' AND hold_until > clock_timestamp()
           AND EXISTS (
               SELECT 1 FROM table_allocations WHERE reservation_id = %s AND state = 'held'
           )
        RETURNING id
        """,
        (reservation_id, reservation_id),
    ).fetchone()
    if not confirmed:
        return False
    reservations.set_allocation_state(conn, reservation_id, ["held"], "committed")
    reservations.release_preorder(conn, reservation_id)
    reservations.record_event(
        conn,
        reservation_id,
        actor_kind="staff",
        user_id=user_id,
        event_type="deposit_verified",
        old_status="pending",
        new_status="confirmed",
    )
    return True
