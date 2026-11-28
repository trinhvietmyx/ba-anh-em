"""Ngữ cảnh xác nhận đặt bàn qua chat."""

from alembic import op

revision = "0004_chat"
down_revision = "0003_deposits"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        CREATE TABLE chat_sessions (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            session_id uuid NOT NULL REFERENCES sessions(id),
            starts_at timestamptz NOT NULL,
            guest_count smallint NOT NULL CHECK (guest_count > 0),
            expires_at timestamptz NOT NULL,
            reservation_id uuid REFERENCES reservations(id),
            created_at timestamptz NOT NULL DEFAULT now()
        );
        CREATE INDEX chat_sessions_session ON chat_sessions(session_id, expires_at);
        CREATE TABLE chat_messages (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            session_id uuid NOT NULL REFERENCES sessions(id),
            chat_session_id uuid REFERENCES chat_sessions(id),
            intent varchar(24) NOT NULL CHECK (intent IN ('menu','reservation')),
            latency_ms integer NOT NULL CHECK (latency_ms >= 0),
            created_at timestamptz NOT NULL DEFAULT now()
        );
        CREATE INDEX chat_messages_session ON chat_messages(session_id, created_at);
    """)


def downgrade() -> None:
    op.execute("DROP TABLE chat_messages, chat_sessions")
