import hashlib
import os
import re
import secrets
from datetime import UTC, datetime, timedelta
from uuid import UUID

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import Request, Response
from psycopg import Connection
from psycopg.errors import UniqueViolation

from app.core.errors import fail
from app.schemas.auth import AccountInput, LoginInput, StaffAccountChange

GUEST_COOKIE = "bae_guest"
STAFF_COOKIE = "bae_staff"
PASSWORD_HASHER = PasswordHasher()
EMPTY_PASSWORD_HASH = PASSWORD_HASHER.hash(secrets.token_urlsafe())

EMPLOYEE_PERMISSIONS = {
    "reservations.read",
    "reservations.read_contact",
    "reservations.read_audit",
    "reservations.write_events",
    "floorplan.read",
    "floorplan.allocate",
    "deposits.read",
    "deposits.reconcile",
}
KITCHEN_PERMISSIONS = {"kitchen.read", "kitchen.update"}
MANAGER_PERMISSIONS = (
    EMPLOYEE_PERMISSIONS
    | KITCHEN_PERMISSIONS
    | {
        "menu.read",
        "menu.write",
        "reports.read",
        "reservations.write_changes",
        "events.manage",
        "reviews.manage",
    }
)
PERMISSIONS = {
    "employee": EMPLOYEE_PERMISSIONS,
    "kitchen": KITCHEN_PERMISSIONS,
    "manager": MANAGER_PERMISSIONS,
    "admin": MANAGER_PERMISSIONS | {"staff.manage"},
}
STAFF_PATH_PERMISSIONS: dict[str, str | None] = {
    "/van-hanh": None,
    "/van-hanh/dat-cho": "reservations.read",
    "/van-hanh/so-do-ban": "floorplan.read",
    "/van-hanh/so-do-ban/danh-muc": "menu.write",
    "/van-hanh/chuan-bi-bep": "kitchen.read",
    "/van-hanh/dat-coc": "deposits.read",
    "/van-hanh/bao-cao": "reports.read",
    "/van-hanh/tai-khoan": "staff.manage",
    "/van-hanh/thuc-don": "menu.read",
    "/van-hanh/thuc-don/danh-muc": "menu.read",
    "/van-hanh/dat-tiec": "events.manage",
    "/van-hanh/danh-gia": "reviews.manage",
}
STAFF_DETAIL_PATH = re.compile(r"^/van-hanh/dat-cho/[A-Za-z0-9_-]+(?P<changes>/doi-huy)?$")


def require_permission(session: dict, permission: str) -> None:
    if permission not in session["permissions"]:
        fail(403, "FORBIDDEN", "Tài khoản không có quyền thực hiện thao tác này.")


def _loopback_aliases(origin: str) -> set[str]:
    match = re.fullmatch(r"http://(127\.0\.0\.1|localhost)(:\d+)?", origin)
    if not match:
        return {origin}
    port = match.group(2) or ""
    return {f"http://127.0.0.1{port}", f"http://localhost{port}"}


def check_origin(request: Request) -> None:
    origin = request.headers.get("origin")
    configured = [
        item.strip().rstrip("/") for item in os.getenv("APP_ORIGIN", "").split(",") if item.strip()
    ]
    sources = configured or ["http://127.0.0.1:5173", "http://localhost:5173"]
    allowed = {alias for item in sources for alias in _loopback_aliases(item)}
    if origin and origin not in allowed:
        fail(403, "ORIGIN_NOT_ALLOWED", "Nguồn yêu cầu không được phép.")


def _digest(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def read_session(connection: Connection, request: Request, *, staff: bool) -> dict | None:
    cookie = request.cookies.get(STAFF_COOKIE if staff else GUEST_COOKIE)
    if not cookie:
        return None
    session = connection.execute(
        """
        SELECT s.id, s.user_id, s.kind, s.csrf_secret, s.expires_at,
               u.display_name, u.username, u.role, u.status
        FROM sessions s LEFT JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = %s AND s.revoked_at IS NULL AND s.expires_at > now()
        """,
        (_digest(cookie),),
    ).fetchone()
    if not session:
        return None
    role = session["role"]
    if staff:
        if session["kind"] != "staff" or role not in PERMISSIONS or session["status"] != "active":
            return None
    elif session["kind"] != "guest" and not (
        session["kind"] == "customer" and role == "customer" and session["status"] == "active"
    ):
        return None
    session["permissions"] = sorted(PERMISSIONS.get(role, ()))
    return session


def open_session(
    connection: Connection, response: Response, kind: str, user_id: UUID | None
) -> dict:
    cookie = secrets.token_urlsafe(32)
    csrf = secrets.token_urlsafe(32)
    ttl = timedelta(hours=8 if kind == "staff" else 48)
    expires_at = datetime.now(UTC) + ttl
    session = connection.execute(
        """
        INSERT INTO sessions (user_id, kind, token_hash, csrf_secret, expires_at)
        VALUES (%s, %s, %s, %s, %s) RETURNING id
        """,
        (user_id, kind, _digest(cookie), csrf, expires_at),
    ).fetchone()
    set_session_cookie(response, STAFF_COOKIE if kind == "staff" else GUEST_COOKIE, cookie, ttl)
    return {"id": session["id"], "csrfToken": csrf, "expiresAt": expires_at}


def set_session_cookie(response: Response, name: str, token: str, lifetime: timedelta) -> None:
    response.set_cookie(
        name,
        token,
        max_age=int(lifetime.total_seconds()),
        secure=os.getenv("COOKIE_SECURE", "").lower() in {"1", "true"},
        httponly=True,
        samesite="lax",
        path="/api/v1",
    )


def retain_guest_access(
    connection: Connection, request: Request, response: Response, session: dict, starts_at: datetime
) -> None:
    # Giữ phiên đã đặt đến sau ngày dùng bữa để khách xem phản hồi và đánh giá.
    expires_at = starts_at + timedelta(days=14)
    if session["kind"] != "guest" or session["expires_at"] >= expires_at:
        return
    cookie = request.cookies.get(GUEST_COOKIE)
    if not cookie:
        return
    updated = connection.execute(
        """
        UPDATE sessions SET expires_at = GREATEST(expires_at, %s)
        WHERE id = %s AND revoked_at IS NULL RETURNING expires_at
        """,
        (expires_at, session["id"]),
    ).fetchone()
    if updated is None:
        return
    expires_at = updated["expires_at"]
    connection.execute(
        """
        UPDATE reservation_grants SET expires_at = %s
        WHERE session_id = %s AND expires_at < %s
        """,
        (expires_at, session["id"], expires_at),
    )
    set_session_cookie(response, GUEST_COOKIE, cookie, expires_at - datetime.now(UTC))


def session_info(session: dict) -> dict:
    return {"csrfToken": session["csrf_secret"], "expiresAt": session["expires_at"]}


def account_view(user: dict) -> dict:
    return {
        "id": user.get("user_id", user.get("id")),
        "username": user["username"],
        "displayName": user["display_name"],
        "role": user["role"],
        "status": user["status"],
        "active": user["status"] == "active",
    }


def create_account(connection: Connection, payload: AccountInput, role: str, status: str) -> dict:
    try:
        row = connection.execute(
            """
            INSERT INTO users (username, display_name, password_hash, email, role, status)
            VALUES (%s, %s, %s, %s, %s, %s)
            RETURNING id, username, display_name, role, status
            """,
            (
                payload.username.lower(),
                payload.displayName,
                PASSWORD_HASHER.hash(payload.password),
                (payload.email.strip().lower() or None) if payload.email else None,
                role,
                status,
            ),
        ).fetchone()
    except UniqueViolation:
        fail(409, "ACCOUNT_EXISTS", "Tên đăng nhập hoặc email đã được sử dụng.")
    return account_view(row)


def authenticate(connection: Connection, payload: LoginInput, *, staff: bool) -> dict:
    user = connection.execute(
        "SELECT * FROM users WHERE username = %s",
        (payload.username.strip().lower(),),
    ).fetchone()
    try:
        valid = PASSWORD_HASHER.verify(
            user["password_hash"] if user else EMPTY_PASSWORD_HASH, payload.password
        )
    except (VerificationError, InvalidHashError):
        valid = False
    if not valid or not user or (user["role"] != "customer") != staff:
        fail(401, "INVALID_CREDENTIALS", "Tên đăng nhập hoặc mật khẩu không đúng.")
    if user["status"] != "active":
        fail(403, "ACCOUNT_INACTIVE", "Tài khoản chưa được kích hoạt.")
    return user


def _required_staff_permission(path: str) -> tuple[bool, str | None]:
    normalized = path.rstrip("/") or "/"
    if normalized in STAFF_PATH_PERMISSIONS:
        return True, STAFF_PATH_PERMISSIONS[normalized]
    match = STAFF_DETAIL_PATH.fullmatch(normalized)
    if match:
        return True, (
            "reservations.write_changes" if match.group("changes") else "reservations.read"
        )
    return False, None


def staff_location(value: str | None, role: str) -> str:
    fallback = "/van-hanh/chuan-bi-bep" if role == "kitchen" else "/van-hanh/dat-cho"
    if not value or len(value) > 512 or "\\" in value or "#" in value:
        return fallback
    if any(ord(char) < 33 for char in value):
        return fallback
    raw_path, sep, query = value.partition("?")
    if "%" in raw_path or "." in raw_path:
        return fallback
    allowed, permission = _required_staff_permission(raw_path)
    if not allowed:
        return fallback
    if permission is not None and permission not in PERMISSIONS.get(role, ()):
        return fallback
    normalized = raw_path.rstrip("/") or "/"
    return f"{normalized}?{query}" if sep else normalized


def close_session(
    connection: Connection, response: Response, session: dict, *, staff: bool
) -> None:
    connection.execute(
        "UPDATE sessions SET revoked_at = now(), updated_at = now() WHERE id = %s",
        (session["id"],),
    )
    response.delete_cookie(
        STAFF_COOKIE if staff else GUEST_COOKIE,
        path="/api/v1",
        secure=os.getenv("COOKIE_SECURE", "").lower() in {"1", "true"},
        httponly=True,
        samesite="lax",
    )


def list_staff_accounts(connection: Connection) -> dict:
    users = connection.execute(
        """
        SELECT id, username, display_name, role, status, created_at
        FROM users WHERE role <> 'customer' ORDER BY created_at DESC, id
        """
    ).fetchall()
    return {
        "pending": [
            account_view(user) | {"requestedAt": user["created_at"]}
            for user in users
            if user["status"] == "pending"
        ],
        "employees": [account_view(user) for user in users if user["status"] != "pending"],
    }


def update_staff_account(
    connection: Connection,
    account_id: UUID,
    payload: StaffAccountChange,
    actor_id: UUID,
) -> dict:
    if payload.role is None and payload.status is None:
        fail(400, "EMPTY_ACCOUNT_UPDATE", "Chọn quyền hoặc trạng thái cần cập nhật.")
    if account_id == actor_id:
        fail(409, "CANNOT_EDIT_SELF", "Hãy nhờ quản trị viên khác cập nhật tài khoản của bạn.")
    row = connection.execute(
        """
        UPDATE users SET role = COALESCE(%s, role), status = COALESCE(%s, status), updated_at = now()
        WHERE id = %s AND role <> 'customer'
        RETURNING id, username, display_name, role, status
        """,
        (payload.role, payload.status, account_id),
    ).fetchone()
    if not row:
        fail(404, "ACCOUNT_NOT_FOUND", "Không tìm thấy tài khoản nhân sự.")
    if row["status"] != "active":
        connection.execute(
            """
            UPDATE sessions SET revoked_at = now(), updated_at = now()
            WHERE user_id = %s AND revoked_at IS NULL
            """,
            (account_id,),
        )
    return account_view(row)


def change_password(connection: Connection, session: dict, current: str, new: str) -> None:
    user = connection.execute(
        "SELECT password_hash FROM users WHERE id = %s FOR UPDATE", (session["user_id"],)
    ).fetchone()
    try:
        valid = user and PASSWORD_HASHER.verify(user["password_hash"], current)
    except (VerificationError, InvalidHashError):
        valid = False
    if not valid:
        fail(400, "INVALID_CURRENT_PASSWORD", "Mật khẩu hiện tại không đúng.")
    connection.execute(
        "UPDATE users SET password_hash = %s, updated_at = now() WHERE id = %s",
        (PASSWORD_HASHER.hash(new), session["user_id"]),
    )
    connection.execute(
        """
        UPDATE sessions SET revoked_at = now(), updated_at = now()
        WHERE user_id = %s AND id <> %s AND revoked_at IS NULL
        """,
        (session["user_id"], session["id"]),
    )
