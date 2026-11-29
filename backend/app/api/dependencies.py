import hmac
from typing import Annotated

from fastapi import Depends, Request
from psycopg import Connection

from app.core.errors import fail
from app.db.connection import get_db
from app.services.auth import check_origin, read_session, require_permission

__all__ = [
    "customer_session",
    "customer_write",
    "guest_session",
    "guest_write",
    "require_permission",
    "staff_session",
    "staff_write",
]

Database = Annotated[Connection, Depends(get_db, scope="function")]


def guest_session(request: Request, conn: Database) -> dict:
    session = read_session(conn, request, staff=False)
    if not session:
        fail(401, "GUEST_SESSION_REQUIRED", "Hãy tải lại để bắt đầu phiên khách.")
    return session


def staff_session(request: Request, conn: Database) -> dict:
    session = read_session(conn, request, staff=True)
    if not session:
        fail(401, "STAFF_SESSION_REQUIRED", "Bạn cần đăng nhập để tiếp tục.")
    return session


def _check_csrf(request: Request, session: dict) -> None:
    check_origin(request)
    provided = request.headers.get("X-CSRF-Token", "").encode("utf-8")
    if not hmac.compare_digest(provided, session["csrf_secret"].encode("utf-8")):
        fail(403, "CSRF_INVALID", "Phiên thao tác đã thay đổi. Hãy tải lại và thử lại.")


def guest_write(request: Request, session: Annotated[dict, Depends(guest_session)]) -> dict:
    _check_csrf(request, session)
    return session


def customer_session(session: Annotated[dict, Depends(guest_session)]) -> dict:
    if session["kind"] != "customer":
        fail(401, "CUSTOMER_SESSION_REQUIRED", "Bạn cần đăng nhập để tiếp tục.")
    return session


def customer_write(request: Request, session: Annotated[dict, Depends(customer_session)]) -> dict:
    _check_csrf(request, session)
    return session


def staff_write(request: Request, session: Annotated[dict, Depends(staff_session)]) -> dict:
    _check_csrf(request, session)
    return session
