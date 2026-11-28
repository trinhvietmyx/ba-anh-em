"""Đặt bàn, món đặt trước và nhật ký nghiệp vụ."""

from alembic import op

revision = "0002_reservations"
down_revision = "0001_foundation"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS btree_gist")
    op.execute("""
        CREATE TABLE reservations (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            code varchar(32) NOT NULL UNIQUE,
            user_id uuid REFERENCES users(id),
            contact_name varchar(80) NOT NULL,
            contact_phone varchar(24) NOT NULL,
            note varchar(200),
            guest_count smallint NOT NULL CHECK (guest_count > 0),
            starts_at timestamptz NOT NULL,
            ends_at timestamptz NOT NULL,
            hold_until timestamptz,
            source varchar(8) NOT NULL CHECK (source IN ('web', 'chat', 'staff')),
            status varchar(16) NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'confirmed', 'arrived', 'completed',
                                  'cancelled', 'no_show')),
            status_reason text,
            version integer NOT NULL DEFAULT 1 CHECK (version > 0),
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now(),
            CHECK (ends_at > starts_at)
        );
        CREATE INDEX reservations_schedule_idx ON reservations (starts_at, id);
        CREATE INDEX reservations_hold_idx ON reservations (hold_until)
            WHERE status = 'pending';

        CREATE TABLE reservation_grants (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            reservation_id uuid NOT NULL REFERENCES reservations(id),
            session_id uuid NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
            expires_at timestamptz NOT NULL,
            UNIQUE (reservation_id, session_id)
        );

        CREATE TABLE table_allocations (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            reservation_id uuid NOT NULL REFERENCES reservations(id),
            dining_table_id uuid NOT NULL REFERENCES dining_tables(id),
            occupied_during tstzrange NOT NULL,
            state varchar(12) NOT NULL CHECK (state IN ('held', 'committed', 'released')),
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now(),
            CHECK (NOT isempty(occupied_during)
                   AND NOT lower_inf(occupied_during) AND NOT upper_inf(occupied_during)
                   AND lower_inc(occupied_during) AND NOT upper_inc(occupied_during)),
            CONSTRAINT table_allocations_no_overlap EXCLUDE USING gist (
                dining_table_id WITH =, occupied_during WITH &&
            ) WHERE (state IN ('held', 'committed'))
        );
        CREATE INDEX table_allocations_reservation_idx
            ON table_allocations (reservation_id, state);

        CREATE TABLE preorders (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            reservation_id uuid NOT NULL UNIQUE REFERENCES reservations(id),
            note varchar(200),
            total_vnd numeric(14, 0) NOT NULL CHECK (total_vnd >= 0),
            kitchen_status varchar(16) NOT NULL DEFAULT 'pending'
                CHECK (kitchen_status IN ('pending', 'preparing', 'ready', 'cancelled')),
            released_to_kitchen_at timestamptz,
            kitchen_updated_at timestamptz,
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now()
        );

        CREATE TABLE preorder_items (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            preorder_id uuid NOT NULL REFERENCES preorders(id) ON DELETE CASCADE,
            menu_item_id uuid NOT NULL REFERENCES menu_items(id),
            item_name varchar(120) NOT NULL,
            quantity smallint NOT NULL CHECK (quantity > 0),
            unit_price_vnd numeric(14, 0) NOT NULL CHECK (unit_price_vnd >= 0),
            note varchar(200),
            UNIQUE (preorder_id, menu_item_id)
        );

        CREATE TABLE reservation_events (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            reservation_id uuid NOT NULL REFERENCES reservations(id),
            user_id uuid REFERENCES users(id),
            actor_kind varchar(12) NOT NULL CHECK (actor_kind IN ('guest', 'staff', 'system')),
            event_type varchar(32) NOT NULL,
            from_status varchar(16),
            to_status varchar(16),
            note text,
            data jsonb,
            created_at timestamptz NOT NULL DEFAULT now()
        );
        CREATE INDEX reservation_events_history_idx
            ON reservation_events (reservation_id, created_at DESC);

        CREATE TABLE reservation_idempotencies (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            session_id uuid NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
            operation varchar(64) NOT NULL,
            request_key varchar(128) NOT NULL,
            request_hash char(64) NOT NULL,
            reservation_id uuid NOT NULL REFERENCES reservations(id),
            created_at timestamptz NOT NULL DEFAULT now(),
            UNIQUE (session_id, operation, request_key)
        );
    """)


def downgrade() -> None:
    for table in (
        "reservation_idempotencies",
        "reservation_events",
        "preorder_items",
        "preorders",
        "table_allocations",
        "reservation_grants",
        "reservations",
    ):
        op.drop_table(table)
