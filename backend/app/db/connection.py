import os
from collections.abc import Iterator
from urllib.parse import quote

import psycopg
from psycopg.rows import dict_row

from app.core.errors import fail


def database_url() -> str:
    url = os.getenv("DATABASE_URL", "").strip()
    if not url:
        password = os.getenv("POSTGRES_PASSWORD")
        if not password:
            raise ValueError("Cần cấu hình DATABASE_URL hoặc POSTGRES_PASSWORD.")
        host = os.getenv("POSTGRES_HOST", "127.0.0.1")
        port = os.getenv("POSTGRES_PORT", "5432")
        user = quote(os.getenv("POSTGRES_USER", "ba_anh_em"), safe="")
        database = quote(os.getenv("POSTGRES_DB", "ba_anh_em"), safe="")
        return f"postgresql://{user}:{quote(password, safe='')}@{host}:{port}/{database}"
    if url.startswith("postgres://"):
        return "postgresql://" + url.removeprefix("postgres://")
    return url.replace("postgresql+psycopg://", "postgresql://", 1)


def get_db() -> Iterator[psycopg.Connection]:
    try:
        connection = psycopg.connect(database_url(), row_factory=dict_row, connect_timeout=5)
    except (ValueError, psycopg.OperationalError):
        fail(503, "DATABASE_UNAVAILABLE", "Cơ sở dữ liệu chưa sẵn sàng.")
    with connection:
        yield connection
