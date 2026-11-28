from sqlalchemy import create_engine
from sqlalchemy.pool import NullPool

from alembic import context
from app.db.connection import database_url


def run_migrations() -> None:
    engine = create_engine(
        database_url().replace("postgresql://", "postgresql+psycopg://", 1), poolclass=NullPool
    )
    try:
        with engine.connect() as connection:
            context.configure(connection=connection)
            with context.begin_transaction():
                context.run_migrations()
    finally:
        engine.dispose()


run_migrations()
