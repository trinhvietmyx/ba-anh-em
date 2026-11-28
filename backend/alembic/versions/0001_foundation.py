"""Tài khoản, phiên, bàn, thực đơn và dữ liệu nền."""

from alembic import op

revision = "0001_foundation"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        CREATE TABLE users (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            username varchar(64) NOT NULL UNIQUE CHECK (username = lower(username)),
            display_name varchar(80) NOT NULL,
            password_hash text NOT NULL,
            email varchar(254),
            role varchar(24) NOT NULL
                CHECK (role IN ('customer','employee','kitchen','manager','admin')),
            status varchar(12) NOT NULL
                CHECK (status IN ('pending','active','rejected','inactive')),
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now()
        );
        CREATE UNIQUE INDEX users_email_unique ON users(lower(email)) WHERE email IS NOT NULL;
        CREATE TABLE sessions (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id uuid REFERENCES users(id),
            kind varchar(8) NOT NULL CHECK (kind IN ('guest','customer','staff')),
            token_hash text NOT NULL UNIQUE,
            csrf_secret text NOT NULL,
            expires_at timestamptz NOT NULL,
            revoked_at timestamptz,
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now(),
            CHECK ((kind = 'guest') = (user_id IS NULL))
        );
        CREATE INDEX sessions_user_id ON sessions(user_id) WHERE revoked_at IS NULL;
        CREATE TABLE dining_areas (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            code varchar(24) NOT NULL UNIQUE,
            name varchar(80) NOT NULL,
            sort_order smallint NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
            is_active boolean NOT NULL DEFAULT true,
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now()
        );
        CREATE TABLE dining_tables (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            dining_area_id uuid NOT NULL REFERENCES dining_areas(id),
            code varchar(24) NOT NULL UNIQUE,
            seats smallint NOT NULL CHECK (seats > 0),
            is_active boolean NOT NULL DEFAULT true,
            position_x smallint CHECK (position_x >= 0),
            position_y smallint CHECK (position_y >= 0),
            version integer NOT NULL DEFAULT 1 CHECK (version > 0),
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now(),
            CHECK ((position_x IS NULL) = (position_y IS NULL))
        );
        CREATE TABLE menu_categories (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            name varchar(80) NOT NULL UNIQUE,
            slug varchar(80) NOT NULL UNIQUE,
            sort_order smallint NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
            is_active boolean NOT NULL DEFAULT true,
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now()
        );
        CREATE TABLE menu_items (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            menu_category_id uuid NOT NULL REFERENCES menu_categories(id),
            slug varchar(100) NOT NULL UNIQUE,
            name varchar(120) NOT NULL,
            description text,
            image_url text,
            price_vnd numeric(14,0) NOT NULL CHECK (price_vnd >= 0),
            is_available boolean NOT NULL DEFAULT true,
            is_published boolean NOT NULL DEFAULT false,
            version integer NOT NULL DEFAULT 1 CHECK (version > 0),
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now()
        );
    """)


def downgrade() -> None:
    op.execute(
        "DROP TABLE menu_items, menu_categories, dining_tables, dining_areas, sessions, users"
    )
