from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Request, Response

from app.api.dependencies import (
    Database,
    customer_session,
    customer_write,
    guest_session,
    guest_write,
    staff_session,
    staff_write,
)
from app.core.errors import fail
from app.schemas.auth import (
    AccountInput,
    AccountsView,
    AccountView,
    LoginInput,
    LoginResult,
    PasswordChange,
    SessionInfo,
    StaffAccountChange,
    StaffAccountInput,
    StaffSessionInfo,
)
from app.services import auth

router = APIRouter(tags=["Tài khoản và phiên"])
Customer = Annotated[dict, Depends(customer_session)]
CustomerWrite = Annotated[dict, Depends(customer_write)]
Staff = Annotated[dict, Depends(staff_session)]
StaffWrite = Annotated[dict, Depends(staff_write)]


@router.post("/guest/sessions", response_model=SessionInfo, status_code=201)
def establish_guest(request: Request, response: Response, conn: Database) -> dict:
    auth.check_origin(request)
    session = auth.read_session(conn, request, staff=False)
    if session:
        response.status_code = 200
        return auth.session_info(session)
    return auth.open_session(conn, response, "guest", None)


@router.post("/ops/sessions", response_model=LoginResult, status_code=201)
def open_staff_session(
    body: LoginInput,
    request: Request,
    response: Response,
    conn: Database,
) -> dict:
    auth.check_origin(request)
    user = auth.authenticate(conn, body, staff=True)
    session = auth.open_session(conn, response, "staff", user["id"])
    return session | {
        "location": auth.staff_location(body.returnTo, user["role"]),
        "user": auth.account_view(user),
    }


@router.get("/ops/sessions/current", response_model=StaffSessionInfo)
def read_staff_session(session: Staff) -> dict:
    return auth.session_info(session) | {
        "displayName": session["display_name"],
        "displayRole": "admin" if session["role"] == "admin" else "employee",
        "role": session["role"],
        "permissions": session["permissions"],
        "user": auth.account_view(session),
    }


@router.delete("/ops/sessions/current", status_code=204)
def end_staff_session(response: Response, session: StaffWrite, conn: Database) -> None:
    auth.close_session(conn, response, session, staff=True)


@router.post("/ops/staff-account-requests", response_model=AccountView, status_code=201)
def register_staff(body: AccountInput, request: Request, conn: Database) -> dict:
    auth.check_origin(request)
    return auth.create_account(conn, body, "employee", "pending")


@router.get("/ops/staff-accounts", response_model=AccountsView)
def list_staff(session: Staff, conn: Database) -> dict:
    auth.require_permission(session, "staff.manage")
    return auth.list_staff_accounts(conn)


@router.post("/ops/staff-accounts", response_model=AccountView, status_code=201)
def issue_staff(body: StaffAccountInput, session: StaffWrite, conn: Database) -> dict:
    auth.require_permission(session, "staff.manage")
    return auth.create_account(conn, body, body.role, "active")


@router.patch("/ops/staff-accounts/{account_id}", response_model=AccountView)
def decide_staff(
    account_id: UUID,
    body: StaffAccountChange,
    session: StaffWrite,
    conn: Database,
) -> dict:
    auth.require_permission(session, "staff.manage")
    return auth.update_staff_account(conn, account_id, body, session["user_id"])


@router.post("/customers", response_model=AccountView, status_code=201)
def register_customer(body: AccountInput, request: Request, conn: Database) -> dict:
    auth.check_origin(request)
    return auth.create_account(conn, body, "customer", "active")


@router.post("/customer/sessions", response_model=LoginResult, status_code=201)
def open_customer_session(
    body: LoginInput,
    request: Request,
    response: Response,
    conn: Database,
) -> dict:
    auth.check_origin(request)
    user = auth.authenticate(conn, body, staff=False)
    previous = auth.read_session(conn, request, staff=False)
    session = auth.open_session(conn, response, "customer", user["id"])
    if previous and previous["kind"] == "guest":
        conn.execute(
            """
            INSERT INTO reservation_grants (reservation_id, session_id, expires_at)
            SELECT reservation_id, %s, %s FROM reservation_grants WHERE session_id = %s
              AND expires_at > now()
            ON CONFLICT DO NOTHING
            """,
            (session["id"], session["expiresAt"], previous["id"]),
        )
        conn.execute(
            """
            UPDATE event_requests SET session_id = %s, updated_at = now()
            WHERE session_id = %s AND user_id IS NULL
            """,
            (session["id"], previous["id"]),
        )
    return session | {"location": "/", "user": auth.account_view(user)}


@router.get("/customer/sessions/current", response_model=LoginResult)
def read_customer_session(session: Customer) -> dict:
    return auth.session_info(session) | {"location": "/", "user": auth.account_view(session)}


@router.delete("/customer/sessions/current", status_code=204)
def end_customer_session(response: Response, session: CustomerWrite, conn: Database) -> None:
    auth.close_session(conn, response, session, staff=False)


@router.patch("/customer/passwords", status_code=204)
def change_customer_password(body: PasswordChange, session: CustomerWrite, conn: Database) -> None:
    auth.change_password(conn, session, body.currentPassword, body.newPassword)


@router.patch("/accounts/me/passwords")
def update_password(body: PasswordChange, request: Request, conn: Database) -> dict:
    session = auth.read_session(conn, request, staff=True)
    if session:
        staff_write(request, session)
    else:
        session = guest_session(request, conn)
        if not session["user_id"]:
            fail(401, "CUSTOMER_SESSION_REQUIRED", "Bạn cần đăng nhập để tiếp tục.")
        guest_write(request, session)
    auth.change_password(conn, session, body.currentPassword, body.newPassword)
    return {"updated": True}
