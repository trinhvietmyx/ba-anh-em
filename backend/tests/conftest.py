import os
import secrets
from collections.abc import Iterator

import psycopg
import pytest
from alembic.config import Config
from fastapi.testclient import TestClient
from psycopg import sql
from sqlalchemy.engine import make_url

from alembic import command
from app.db.seed import seed


@pytest.fixture(scope="session")
def demo_password() -> str:
    return secrets.token_urlsafe(24)


@pytest.fixture(scope="session")
def test_schema(demo_password: str) -> Iterator[str]:
    base = os.getenv("TEST_DATABASE_URL")
    if not base:
        pytest.skip("Cần TEST_DATABASE_URL để kiểm thử tích hợp PostgreSQL.")
    schema = "test_" + secrets.token_hex(8)
    identifier = sql.Identifier(schema)
    url = make_url(base).update_query_dict({"options": f"-csearch_path={schema},public"})
    isolated = url.render_as_string(hide_password=False)
    with psycopg.connect(base, autocommit=True) as connection:
        connection.execute(sql.SQL("CREATE SCHEMA {}").format(identifier))
        connection.execute(
            sql.SQL(
                "CREATE TABLE {}.alembic_version ("
                "version_num VARCHAR(32) NOT NULL, "
                "CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num)"
                ")"
            ).format(identifier)
        )
    try:
        with pytest.MonkeyPatch.context() as environment:
            environment.setenv("DATABASE_URL", isolated)
            command.upgrade(Config("alembic.ini"), "head")
        with psycopg.connect(isolated) as connection:
            assert connection.execute("SELECT to_regclass(%s)", (f"{schema}.users",)).fetchone()[0]
            assert connection.execute(
                "SELECT to_regclass(%s)", (f"{schema}.reservations",)
            ).fetchone()[0]
            seed(connection, demo_password)
        yield isolated
    finally:
        with psycopg.connect(base, autocommit=True) as connection:
            connection.execute(sql.SQL("DROP SCHEMA {} CASCADE").format(identifier))


@pytest.fixture
def database_url(test_schema: str, monkeypatch: pytest.MonkeyPatch) -> str:
    monkeypatch.setenv("DATABASE_URL", test_schema)
    monkeypatch.setenv("COOKIE_SECURE", "0")
    monkeypatch.delenv("APP_ORIGIN", raising=False)
    return test_schema


@pytest.fixture
def client(database_url: str) -> Iterator[TestClient]:
    from app.main import app

    with TestClient(app) as test_client:
        yield test_client
