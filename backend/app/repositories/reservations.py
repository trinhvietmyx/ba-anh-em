from datetime import datetime
from typing import Any
from uuid import UUID

from psycopg import Connection
from psycopg.types.json import Jsonb

Row = dict[str, Any]
Db = Connection[Row]


def begin_reservation_write(conn: Db) -> None:
    # Mọi thay đổi bố trí giữ cùng thứ tự khóa để hai lượt không giành cùng một bàn.
    conn.execute("SELECT pg_advisory_xact_lock(292642, 1)")
    conn.execute("""
        WITH expired AS (
            UPDATE reservations SET status = 'cancelled', status_reason = 'HOLD_EXPIRED',
                version = version + 1, updated_at = clock_timestamp()
            WHERE status = 'pending' AND hold_until <= clock_timestamp()
            RETURNING id
        ), released AS (
            UPDATE table_allocations SET state = 'released', updated_at = clock_timestamp()
            WHERE reservation_id IN (SELECT id FROM expired) AND state = 'held'
        )
        INSERT INTO reservation_events
            (reservation_id, actor_kind, event_type, from_status, to_status, data)
        SELECT id, 'system', 'hold_expired', 'pending', 'cancelled',
            '{"reasonCode":"HOLD_EXPIRED"}'::jsonb
        FROM expired
    """)


def find_open_tables(
    conn: Db,
    start: datetime,
    end: datetime,
    guests: int,
    *,
    exclude_reservation: UUID | None = None,
) -> list[Row]:
    return conn.execute(
        """
        SELECT t.id, t.code, t.seats
        FROM dining_tables t
        JOIN dining_areas a ON a.id = t.dining_area_id AND a.is_active
        WHERE t.is_active AND t.seats >= %s
          AND NOT EXISTS (
            SELECT 1 FROM table_allocations ta JOIN reservations r ON r.id = ta.reservation_id
            WHERE ta.dining_table_id = t.id
              AND (%s::uuid IS NULL OR ta.reservation_id <> %s)
              AND ta.state IN ('held', 'committed')
              AND ta.occupied_during && tstzrange(%s, %s, '[)')
              AND (ta.state = 'committed' OR r.hold_until > clock_timestamp())
          )
        ORDER BY t.seats, t.code
    """,
        (guests, exclude_reservation, exclude_reservation, start, end),
    ).fetchall()


def lock_group_tables(
    conn: Db,
    start: datetime,
    end: datetime,
    guests: int,
    *,
    exclude_reservation: UUID | None = None,
) -> list[Row]:
    open_tables = find_open_tables(conn, start, end, 1, exclude_reservation=exclude_reservation)
    candidates = sorted(open_tables, key=lambda table: -table["seats"])
    remaining = guests
    codes = []
    for table in candidates:
        codes.append(table["code"])
        remaining -= table["seats"]
        if remaining <= 0:
            locked = find_tables(conn, codes)
            return locked if sum(row["seats"] for row in locked) >= guests else []
    return []


def find_guest_reservation(
    conn: Db, session_id: UUID, code: str, *, lock: bool = False
) -> Row | None:
    query = """
        SELECT r.* FROM reservations r
        JOIN sessions s ON s.id = %s
        WHERE r.code = %s AND (
            r.user_id = s.user_id OR EXISTS (
                SELECT 1 FROM reservation_grants g
                WHERE g.reservation_id = r.id AND g.session_id = s.id
                  AND g.expires_at > clock_timestamp()
            )
        )
    """
    if lock:
        query += " FOR UPDATE OF r"
    return conn.execute(query, (session_id, code)).fetchone()


def find_reservation(conn: Db, identifier: UUID, *, lock: bool = False) -> Row | None:
    query = "SELECT * FROM reservations WHERE id = %s"
    if lock:
        query += " FOR UPDATE"
    return conn.execute(query, (identifier,)).fetchone()


def list_customer_reservations(
    conn: Db, user_id: UUID, session_id: UUID, cursor: str | None, limit: int
) -> list[Row]:
    return conn.execute(
        """
        WITH accessible AS (
            SELECT r.* FROM reservations r
            WHERE r.user_id = %(user_id)s OR EXISTS (
                SELECT 1 FROM reservation_grants g
                WHERE g.reservation_id = r.id AND g.session_id = %(session_id)s
                  AND g.expires_at > clock_timestamp()
            )
        )
        SELECT * FROM accessible
        WHERE %(cursor)s::text IS NULL OR (starts_at, id) < (
            SELECT starts_at, id FROM accessible WHERE code = %(cursor)s
        )
        ORDER BY starts_at DESC, id DESC LIMIT %(limit)s
        """,
        {"user_id": user_id, "session_id": session_id, "cursor": cursor, "limit": limit},
    ).fetchall()


def lock_chat_draft(conn: Db, identifier: UUID, session_id: UUID) -> Row | None:
    return conn.execute(
        """
        SELECT * FROM chat_sessions WHERE id = %s AND session_id = %s
            AND expires_at > clock_timestamp()
        FOR UPDATE
    """,
        (identifier, session_id),
    ).fetchone()


def consume_chat_draft(conn: Db, identifier: UUID, reservation_id: UUID) -> None:
    conn.execute(
        """
        UPDATE chat_sessions SET reservation_id = %s WHERE id = %s
    """,
        (reservation_id, identifier),
    )


def create_reservation(
    conn: Db,
    *,
    code: str,
    user_id: UUID | None,
    contact_name: str,
    contact_phone: str,
    note: str | None,
    guests: int,
    start: datetime,
    end: datetime,
    hold_until: datetime | None,
    source: str,
    status: str = "pending",
) -> Row:
    row = conn.execute(
        """
        INSERT INTO reservations (
            code, user_id, contact_name, contact_phone, note, guest_count,
            starts_at, ends_at, hold_until, source, status
        ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s) RETURNING *
    """,
        (
            code,
            user_id,
            contact_name,
            contact_phone,
            note,
            guests,
            start,
            end,
            hold_until,
            source,
            status,
        ),
    ).fetchone()
    assert row is not None
    return row


def grant_reservation(conn: Db, reservation_id: UUID, session_id: UUID) -> None:
    conn.execute(
        """
        INSERT INTO reservation_grants (reservation_id, session_id, expires_at)
        SELECT %s, id, expires_at FROM sessions WHERE id = %s
        ON CONFLICT (reservation_id, session_id) DO NOTHING
    """,
        (reservation_id, session_id),
    )


def add_allocation(
    conn: Db, reservation_id: UUID, table_id: UUID, start: datetime, end: datetime, state: str
) -> None:
    conn.execute(
        """
        INSERT INTO table_allocations (reservation_id, dining_table_id, occupied_during, state)
        VALUES (%s, %s, tstzrange(%s, %s, '[)'), %s)
    """,
        (reservation_id, table_id, start, end, state),
    )


def set_allocation_state(
    conn: Db, reservation_id: UUID, previous_states: list[str], state: str
) -> None:
    conn.execute(
        """
        UPDATE table_allocations SET state = %s, updated_at = clock_timestamp()
        WHERE reservation_id = %s AND state = ANY(%s)
    """,
        (state, reservation_id, previous_states),
    )


def list_allocations(conn: Db, reservation_id: UUID) -> list[Row]:
    return conn.execute(
        """
        SELECT a.code AS area, t.code, al.state
        FROM table_allocations al
        JOIN dining_tables t ON t.id = al.dining_table_id
        JOIN dining_areas a ON a.id = t.dining_area_id
        WHERE al.reservation_id = %s AND al.state IN ('held', 'committed')
        ORDER BY t.code
    """,
        (reservation_id,),
    ).fetchall()


def get_deposit(conn: Db, reservation_id: UUID) -> Row | None:
    return conn.execute(
        """
        SELECT id, amount_due_vnd, amount_received_vnd, expires_at, status, status_reason
        FROM deposit_requests WHERE reservation_id = %s ORDER BY created_at DESC, id DESC LIMIT 1
    """,
        (reservation_id,),
    ).fetchone()


def get_preorder(conn: Db, reservation_id: UUID) -> Row | None:
    return conn.execute(
        """
        SELECT * FROM preorders WHERE reservation_id = %s
    """,
        (reservation_id,),
    ).fetchone()


def list_preorder_items(conn: Db, reservation_id: UUID) -> list[Row]:
    return conn.execute(
        """
        SELECT m.slug AS dish_id, i.item_name AS name, i.quantity,
               i.unit_price_vnd AS unit_price, i.note
        FROM preorders p
        JOIN preorder_items i ON i.preorder_id = p.id
        JOIN menu_items m ON m.id = i.menu_item_id
        WHERE p.reservation_id = %s
        ORDER BY m.slug
    """,
        (reservation_id,),
    ).fetchall()


def list_menu_for_preorder(conn: Db, slugs: list[str]) -> list[Row]:
    return conn.execute(
        """
        SELECT m.id, m.slug, m.name, m.price_vnd, m.is_published, m.is_available
        FROM menu_items m JOIN menu_categories c ON c.id = m.menu_category_id AND c.is_active
        WHERE m.slug = ANY(%s)
        ORDER BY m.id
        FOR SHARE OF m, c
    """,
        (slugs,),
    ).fetchall()


def save_preorder(
    conn: Db,
    reservation_id: UUID,
    items: list[Row],
    *,
    total: int,
    released: bool,
    note: str | None,
) -> None:
    row = conn.execute(
        """
        INSERT INTO preorders (reservation_id, total_vnd, released_to_kitchen_at, note)
        VALUES (%s, %s, CASE WHEN %s THEN clock_timestamp() ELSE NULL END, %s)
        ON CONFLICT (reservation_id) DO UPDATE SET
            total_vnd = excluded.total_vnd,
            note = excluded.note,
            released_to_kitchen_at = coalesce(
                preorders.released_to_kitchen_at, excluded.released_to_kitchen_at
            ),
            kitchen_status = CASE
                WHEN preorders.released_to_kitchen_at IS NOT NULL
                    AND excluded.released_to_kitchen_at IS NULL THEN 'cancelled'
                ELSE 'pending'
            END,
            updated_at = clock_timestamp()
        RETURNING id
    """,
        (reservation_id, total, released, note),
    ).fetchone()
    assert row is not None
    preorder_id = row["id"]
    conn.execute("DELETE FROM preorder_items WHERE preorder_id = %s", (preorder_id,))
    with conn.cursor() as cursor:
        cursor.executemany(
            """
            INSERT INTO preorder_items (
                preorder_id, menu_item_id, item_name, quantity, unit_price_vnd, note
            ) VALUES (%s, %s, %s, %s, %s, %s)
        """,
            [
                (
                    preorder_id,
                    item["id"],
                    item["name"],
                    item["quantity"],
                    item["price_vnd"],
                    item["note"],
                )
                for item in items
            ],
        )


def update_preorder_status(conn: Db, reservation_id: UUID, status: str) -> None:
    conn.execute(
        """
        UPDATE preorders SET kitchen_status = %s, kitchen_updated_at = clock_timestamp(),
            updated_at = clock_timestamp() WHERE reservation_id = %s
    """,
        (status, reservation_id),
    )


def release_preorder(conn: Db, reservation_id: UUID) -> None:
    conn.execute(
        """
        UPDATE preorders SET released_to_kitchen_at = clock_timestamp(),
            updated_at = clock_timestamp()
        WHERE reservation_id = %s AND released_to_kitchen_at IS NULL
            AND EXISTS (SELECT 1 FROM preorder_items WHERE preorder_id = preorders.id)
    """,
        (reservation_id,),
    )


def record_event(
    conn: Db,
    reservation_id: UUID,
    *,
    actor_kind: str,
    user_id: UUID | None,
    event_type: str,
    old_status: str | None = None,
    new_status: str | None = None,
    note: str | None = None,
    data: dict[str, Any] | None = None,
) -> None:
    conn.execute(
        """
        INSERT INTO reservation_events
            (reservation_id, user_id, actor_kind, event_type, from_status, to_status, note, data)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
    """,
        (
            reservation_id,
            user_id,
            actor_kind,
            event_type,
            old_status,
            new_status,
            note,
            Jsonb(data) if data else None,
        ),
    )


def list_events(conn: Db, reservation_id: UUID) -> list[Row]:
    return conn.execute(
        """
        SELECT e.*, u.display_name
        FROM reservation_events e LEFT JOIN users u ON u.id = e.user_id
        WHERE reservation_id = %s ORDER BY e.created_at DESC, e.id DESC
    """,
        (reservation_id,),
    ).fetchall()


def last_kitchen_deltas(conn: Db, reservation_id: UUID) -> list[Row]:
    row = conn.execute(
        """
        SELECT data -> 'deltas' AS deltas FROM reservation_events
        WHERE reservation_id = %s AND event_type = 'preorder_updated' AND data ? 'deltas'
        ORDER BY created_at DESC, id DESC LIMIT 1
    """,
        (reservation_id,),
    ).fetchone()
    return row["deltas"] if row else []


def find_idempotency(conn: Db, session_id: UUID, operation: str, key: str) -> Row | None:
    return conn.execute(
        """
        SELECT reservation_id, request_hash FROM reservation_idempotencies
        WHERE session_id = %s AND operation = %s AND request_key = %s
    """,
        (session_id, operation, key),
    ).fetchone()


def record_idempotency(
    conn: Db,
    session_id: UUID,
    operation: str,
    key: str,
    request_hash: str,
    reservation_id: UUID,
) -> None:
    conn.execute(
        """
        INSERT INTO reservation_idempotencies
            (session_id, operation, request_key, request_hash, reservation_id)
        VALUES (%s, %s, %s, %s, %s)
    """,
        (session_id, operation, key, request_hash, reservation_id),
    )


def update_reservation(
    conn: Db, reservation_id: UUID, *, status: str | None = None, reason: str | None = None
) -> Row:
    row = conn.execute(
        """
        UPDATE reservations SET status = coalesce(%s, status),
            status_reason = CASE WHEN %s::text IS NULL THEN status_reason ELSE %s END,
            version = version + 1, updated_at = clock_timestamp()
        WHERE id = %s RETURNING *
    """,
        (status, status, reason, reservation_id),
    ).fetchone()
    assert row is not None
    return row


def list_reservations(
    conn: Db,
    *,
    window: tuple[datetime, datetime] | None,
    time: str | None,
    q: str | None,
    status: str | None,
    cursor: UUID | None,
    limit: int,
    pending_changes: bool = False,
) -> list[Row]:
    start, end = window or (None, None)
    return conn.execute(
        """
        SELECT r.* FROM reservations r
        WHERE (%(start)s::timestamptz IS NULL OR r.starts_at >= %(start)s)
          AND (%(end)s::timestamptz IS NULL OR r.starts_at < %(end)s)
          AND (%(q)s::text IS NULL OR strpos(lower(r.code), lower(%(q)s)) > 0)
          AND (%(time)s::text IS NULL OR
               to_char(r.starts_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI') = %(time)s)
          AND (%(status)s::text IS NULL OR (
            CASE WHEN r.status = 'pending' AND r.hold_until <= clock_timestamp()
                 THEN 'cancelled' ELSE r.status END
          ) = %(status)s)
          AND (NOT %(pending_changes)s OR EXISTS (
              SELECT 1 FROM reservation_change_requests c
              WHERE c.reservation_id = r.id AND c.status = 'pending'
          ))
          AND (%(cursor)s::uuid IS NULL OR (r.starts_at, r.id) > (
            SELECT starts_at, id FROM reservations WHERE id = %(cursor)s
          ))
        ORDER BY r.starts_at, r.id
        LIMIT %(limit)s
    """,
        {
            "start": start,
            "end": end,
            "time": time,
            "q": q,
            "status": status,
            "cursor": cursor,
            "limit": limit,
            "pending_changes": pending_changes,
        },
    ).fetchall()


def find_tables(conn: Db, codes: list[str]) -> list[Row]:
    return conn.execute(
        """
        SELECT t.id, t.code, t.seats FROM dining_tables t
        JOIN dining_areas a ON a.id = t.dining_area_id
        WHERE t.code = ANY(%s) AND t.is_active AND a.is_active
        ORDER BY t.id FOR SHARE OF t, a
    """,
        (codes,),
    ).fetchall()


def table_update_conflicts(conn: Db, table_id: UUID, proposed_seats: int | None) -> bool:
    row = conn.execute(
        """
        SELECT EXISTS (
            SELECT 1
            FROM table_allocations al JOIN reservations r ON r.id = al.reservation_id
            WHERE al.dining_table_id = %(table_id)s AND al.state IN ('held', 'committed')
              AND r.status IN ('pending', 'confirmed', 'arrived')
              AND (r.status = 'arrived' OR r.ends_at > clock_timestamp())
              AND (r.status <> 'pending' OR r.hold_until > clock_timestamp())
              AND (
                %(seats)s::integer IS NULL OR %(seats)s + (
                    SELECT coalesce(sum(t.seats), 0)
                    FROM table_allocations other
                    JOIN dining_tables t ON t.id = other.dining_table_id AND t.is_active
                    JOIN dining_areas a ON a.id = t.dining_area_id AND a.is_active
                    WHERE other.reservation_id = r.id AND other.dining_table_id <> al.dining_table_id
                      AND other.state IN ('held', 'committed')
                ) < r.guest_count
              )
        ) AS conflict
    """,
        {"table_id": table_id, "seats": proposed_seats},
    ).fetchone()
    assert row is not None
    return row["conflict"]


def active_areas(conn: Db) -> list[Row]:
    return conn.execute("""
        SELECT code, name FROM dining_areas WHERE is_active ORDER BY sort_order, code
    """).fetchall()


def floor_tables(conn: Db, start: datetime, end: datetime, area: str | None) -> list[Row]:
    return conn.execute(
        """
        SELECT t.code, t.seats, t.position_x, t.position_y,
               ar.code AS area_code, occupancy.reservation_id,
               occupancy.reservation_status, occupancy.allocation_state
        FROM dining_tables t
        JOIN dining_areas ar ON ar.id = t.dining_area_id AND ar.is_active
        LEFT JOIN LATERAL (
            SELECT al.reservation_id, r.status AS reservation_status,
                   al.state AS allocation_state
            FROM table_allocations al JOIN reservations r ON r.id = al.reservation_id
            WHERE al.dining_table_id = t.id AND al.state IN ('held', 'committed')
              AND al.occupied_during && tstzrange(%s, %s, '[)')
              AND (al.state = 'committed' OR r.hold_until > clock_timestamp())
            ORDER BY
                CASE r.status WHEN 'arrived' THEN 0 WHEN 'confirmed' THEN 1 ELSE 2 END,
                r.starts_at, r.id
            LIMIT 1
        ) occupancy ON TRUE
        WHERE t.is_active AND (%s::text IS NULL OR ar.code = %s)
        ORDER BY ar.sort_order, t.code
    """,
        (start, end, area, area),
    ).fetchall()


def overlapping_reservations(conn: Db, start: datetime, end: datetime) -> list[Row]:
    return conn.execute(
        """
        SELECT r.*, EXISTS (
            SELECT 1 FROM event_requests e WHERE e.reservation_id = r.id
        ) AS allows_multiple_tables
        FROM reservations r
        WHERE starts_at < %s AND ends_at > %s
          AND status IN ('pending', 'confirmed', 'arrived')
          AND (status <> 'pending' OR hold_until > clock_timestamp())
        ORDER BY starts_at, id
    """,
        (end, start),
    ).fetchall()


def kitchen_rows(conn: Db, start: datetime, end: datetime) -> list[Row]:
    return conn.execute(
        """
        SELECT r.*, CASE WHEN p.released_to_kitchen_at IS NULL THEN 'cancelled'
                         ELSE p.kitchen_status END AS kitchen_status,
               p.note AS preorder_note
        FROM reservations r JOIN preorders p ON p.reservation_id = r.id
        WHERE r.starts_at >= %s AND r.starts_at < %s
          AND r.status IN ('confirmed', 'arrived', 'cancelled', 'no_show')
          AND (
            (p.released_to_kitchen_at IS NOT NULL
              AND (r.status IN ('confirmed', 'arrived') OR p.kitchen_status = 'cancelled'))
            OR (
              -- Phiếu từ bản cũ bị mất thời điểm chuyển bếp khi khách bỏ hết món.
              p.released_to_kitchen_at IS NULL
              AND NOT EXISTS (SELECT 1 FROM preorder_items WHERE preorder_id = p.id)
              AND EXISTS (
                SELECT 1 FROM reservation_events e
                WHERE e.reservation_id = r.id AND e.event_type = 'preorder_updated'
                  AND e.data ? 'deltas'
              )
            )
          )
        ORDER BY r.starts_at, r.id
    """,
        (start, end),
    ).fetchall()


def report_rows(conn: Db, start: datetime, end: datetime) -> list[Row]:
    return conn.execute(
        """
        SELECT r.*, p.total_vnd, d.amount_received_vnd, d.id AS deposit_id
        FROM reservations r
        LEFT JOIN preorders p ON p.reservation_id = r.id
        LEFT JOIN LATERAL (
            SELECT id, amount_received_vnd FROM deposit_requests
            WHERE reservation_id = r.id AND status = 'verified'
            ORDER BY created_at DESC, id DESC LIMIT 1
        ) d ON true
        WHERE r.starts_at >= %s AND r.starts_at < %s
    """,
        (start, end),
    ).fetchall()


def top_dishes(conn: Db, start: datetime, end: datetime) -> list[Row]:
    return conn.execute(
        """
        SELECT m.slug AS dish_id, m.name, sum(i.quantity)::integer AS quantity
        FROM reservations r
        JOIN preorders p ON p.reservation_id = r.id
        JOIN preorder_items i ON i.preorder_id = p.id
        JOIN menu_items m ON m.id = i.menu_item_id
        WHERE r.starts_at >= %s AND r.starts_at < %s AND r.status = 'completed'
        GROUP BY m.id, m.slug, m.name ORDER BY quantity DESC, m.slug LIMIT 10
    """,
        (start, end),
    ).fetchall()


def table_use(conn: Db, start: datetime, end: datetime) -> tuple[float, int]:
    row = conn.execute(
        """
        WITH active_tables AS (
            SELECT t.id FROM dining_tables t
            JOIN dining_areas a ON a.id = t.dining_area_id AND a.is_active
            WHERE t.is_active
        )
        SELECT (
            SELECT coalesce(sum(extract(epoch FROM (
                least(upper(al.occupied_during), %(end)s) -
                greatest(lower(al.occupied_during), %(start)s)
            )) / 60), 0) FROM table_allocations al
            JOIN active_tables t ON t.id = al.dining_table_id
            JOIN reservations r ON r.id = al.reservation_id
            WHERE al.state = 'committed' AND r.status IN ('confirmed', 'arrived', 'completed')
                AND al.occupied_during && tstzrange(%(start)s, %(end)s, '[)')
        ) AS occupied_minutes, (SELECT count(*) FROM active_tables) AS table_count
    """,
        {"start": start, "end": end},
    ).fetchone()
    assert row is not None
    return float(row["occupied_minutes"]), row["table_count"]
