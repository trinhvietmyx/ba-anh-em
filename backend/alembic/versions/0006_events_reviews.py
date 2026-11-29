"""Lưu yêu cầu tiệc và đánh giá nhà hàng."""

from alembic import op

revision = "0006_events_reviews"
down_revision = "0005_reservation_changes"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        CREATE TABLE event_requests (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            session_id uuid NOT NULL REFERENCES sessions(id),
            user_id uuid REFERENCES users(id),
            request_key varchar(128) NOT NULL,
            request_hash char(64) NOT NULL,
            event_date date NOT NULL,
            event_time time NOT NULL,
            guests smallint NOT NULL CHECK (guests BETWEEN 10 AND 100),
            occasion varchar(80) NOT NULL CHECK (btrim(occasion) <> ''),
            contact_name varchar(80) NOT NULL,
            contact_phone varchar(24) NOT NULL,
            note varchar(200),
            status text NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'accepted', 'declined')),
            reservation_id uuid UNIQUE REFERENCES reservations(id),
            decision_note varchar(200),
            decided_by uuid REFERENCES users(id),
            decided_at timestamptz,
            version integer NOT NULL DEFAULT 1 CHECK (version > 0),
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now(),
            UNIQUE (session_id, request_key),
            CHECK ((status = 'accepted') = (reservation_id IS NOT NULL)),
            CHECK ((status = 'pending') = (decided_at IS NULL)),
            CHECK ((decided_at IS NULL) = (decided_by IS NULL))
        );
        CREATE INDEX event_requests_customer_idx ON event_requests (user_id, created_at DESC);
        CREATE INDEX event_requests_status_idx ON event_requests (status, created_at DESC);

        CREATE TABLE reviews (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            reservation_id uuid NOT NULL UNIQUE REFERENCES reservations(id),
            rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
            comment varchar(500),
            status text NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'published', 'declined')),
            decision_note varchar(200),
            moderated_by uuid REFERENCES users(id),
            moderated_at timestamptz,
            version integer NOT NULL DEFAULT 1 CHECK (version > 0),
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now(),
            CHECK ((status = 'pending') = (moderated_at IS NULL)),
            CHECK ((moderated_at IS NULL) = (moderated_by IS NULL))
        );
        CREATE INDEX reviews_status_idx ON reviews (status, created_at DESC);
    """)


def downgrade() -> None:
    op.drop_table("reviews")
    op.drop_table("event_requests")
