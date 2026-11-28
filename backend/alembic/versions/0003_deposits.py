"""Tạo các bảng cấp và đối chiếu tiền cọc."""

from alembic import op

revision = "0003_deposits"
down_revision = "0002_reservations"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        CREATE TABLE deposit_requests (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            reservation_id uuid NOT NULL REFERENCES reservations(id),
            reference varchar(64) NOT NULL UNIQUE,
            amount_due_vnd numeric(14,0) NOT NULL CHECK (amount_due_vnd > 0),
            amount_received_vnd numeric(14,0) CHECK (amount_received_vnd >= 0),
            expires_at timestamptz NOT NULL,
            status varchar(12) NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'review', 'verified', 'exception', 'expired')),
            status_reason text,
            version integer NOT NULL DEFAULT 1 CHECK (version > 0),
            bank_code varchar(16) NOT NULL,
            account_number varchar(19) NOT NULL,
            account_name varchar(100) NOT NULL,
            created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
            updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
        )
    """)
    op.execute("""
        CREATE UNIQUE INDEX deposit_requests_active_reservation
        ON deposit_requests (reservation_id)
        WHERE status IN ('pending', 'review', 'verified', 'exception')
    """)
    op.execute("CREATE INDEX deposit_requests_status ON deposit_requests (status, expires_at)")
    op.execute("""
        CREATE TABLE payment_transactions (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            deposit_request_id uuid REFERENCES deposit_requests(id),
            bank_source varchar(48) NOT NULL,
            transaction_ref varchar(120) NOT NULL,
            transfer_content varchar(300) NOT NULL,
            amount_vnd numeric(14,0) NOT NULL CHECK (amount_vnd > 0),
            transferred_at timestamptz NOT NULL,
            created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
            UNIQUE (bank_source, transaction_ref)
        )
    """)
    op.execute("""
        CREATE TABLE deposit_reconciliations (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            deposit_request_id uuid NOT NULL REFERENCES deposit_requests(id),
            payment_transaction_id uuid REFERENCES payment_transactions(id),
            user_id uuid NOT NULL REFERENCES users(id),
            decision varchar(12) NOT NULL CHECK (decision IN ('matched', 'exception')),
            reason text,
            reason_code text,
            observation jsonb,
            created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
            CHECK (
                (decision = 'matched' AND payment_transaction_id IS NOT NULL)
                OR (decision = 'exception' AND reason IS NOT NULL)
            )
        )
    """)
    op.execute("""
        CREATE UNIQUE INDEX deposit_reconciliations_one_match
        ON deposit_reconciliations (deposit_request_id) WHERE decision = 'matched'
    """)
    op.execute("""
        CREATE INDEX deposit_reconciliations_request ON deposit_reconciliations
        (deposit_request_id, created_at DESC, id DESC)
    """)
    op.execute("""
        CREATE TABLE deposit_request_keys (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            session_id uuid NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
            operation varchar(16) NOT NULL CHECK (operation IN ('create', 'reconcile')),
            request_key varchar(128) NOT NULL,
            request_hash text NOT NULL,
            deposit_request_id uuid REFERENCES deposit_requests(id),
            created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
            UNIQUE (session_id, operation, request_key)
        )
    """)


def downgrade() -> None:
    op.drop_table("deposit_request_keys")
    op.drop_table("deposit_reconciliations")
    op.drop_table("payment_transactions")
    op.drop_table("deposit_requests")
