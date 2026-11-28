"""Lưu yêu cầu đổi lịch và hủy đặt bàn."""

from alembic import op

revision = "0005_reservation_changes"
down_revision = "0004_chat"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        CREATE TABLE reservation_change_requests (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            reservation_id uuid NOT NULL REFERENCES reservations(id),
            session_id uuid REFERENCES sessions(id) ON DELETE SET NULL,
            request_key varchar(128) NOT NULL,
            request_hash char(64) NOT NULL,
            kind varchar(12) NOT NULL CHECK (kind IN ('reschedule', 'cancel')),
            reason varchar(200) NOT NULL CHECK (length(btrim(reason)) > 0),
            proposed_starts_at timestamptz,
            proposed_guest_count smallint CHECK (proposed_guest_count BETWEEN 1 AND 100),
            status varchar(12) NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'approved', 'rejected')),
            version integer NOT NULL DEFAULT 1 CHECK (version > 0),
            decided_by uuid REFERENCES users(id),
            decision_reason varchar(200),
            decided_at timestamptz,
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now(),
            UNIQUE (reservation_id, session_id, request_key),
            CHECK ((kind = 'reschedule' AND proposed_starts_at IS NOT NULL
                    AND proposed_guest_count IS NOT NULL) OR
                   (kind = 'cancel' AND proposed_starts_at IS NULL
                    AND proposed_guest_count IS NULL)),
            CHECK ((status = 'pending' AND decided_at IS NULL AND decided_by IS NULL) OR
                   (status <> 'pending' AND decided_at IS NOT NULL AND decided_by IS NOT NULL)),
            CHECK (status <> 'rejected' OR
                   (decision_reason IS NOT NULL AND length(btrim(decision_reason)) > 0))
        );
        CREATE UNIQUE INDEX reservation_changes_pending_idx
            ON reservation_change_requests (reservation_id) WHERE status = 'pending';
        CREATE INDEX reservation_changes_history_idx
            ON reservation_change_requests (reservation_id, created_at DESC);
    """)


def downgrade() -> None:
    op.drop_table("reservation_change_requests")
