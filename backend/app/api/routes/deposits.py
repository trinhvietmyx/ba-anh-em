from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Body, Depends, Header, Query, Response

from app.api.dependencies import (
    Database,
    guest_session,
    guest_write,
    require_permission,
    staff_session,
    staff_write,
)
from app.schemas.deposits import (
    DepositFilter,
    FlagDeposit,
    GuestDeposit,
    MatchDeposit,
    OpsDeposit,
    OpsDepositPage,
)
from app.services import deposits

router = APIRouter(tags=["Tiền cọc"])

GuestSession = Annotated[dict, Depends(guest_session)]
GuestWrite = Annotated[dict, Depends(guest_write)]
StaffSession = Annotated[dict, Depends(staff_session)]
StaffWrite = Annotated[dict, Depends(staff_write)]
RequestKey = Annotated[str, Header(alias="Idempotency-Key", min_length=1, max_length=128)]


@router.post(
    "/reservations/{code}/deposits",
    response_model=GuestDeposit,
    status_code=201,
    responses={200: {"model": GuestDeposit}, 503: {"description": "Chưa cấu hình VietQR"}},
)
def issue_deposit(
    code: str, conn: Database, session: GuestWrite, key: RequestKey, response: Response
) -> GuestDeposit:
    result, created = deposits.issue(conn, session["id"], code, key)
    if not created:
        response.status_code = 200
    return result


@router.get("/reservations/{code}/deposits/{deposit_id}", response_model=GuestDeposit)
def get_guest_deposit(
    code: str, deposit_id: UUID, conn: Database, session: GuestSession
) -> GuestDeposit:
    return deposits.guest_detail(conn, session["id"], code, deposit_id)


@router.get("/ops/deposits", response_model=OpsDepositPage)
def list_ops_deposits(
    conn: Database,
    session: StaffSession,
    status: DepositFilter = "open",
    reservation: Annotated[str | None, Query(alias="reservationId", max_length=64)] = None,
    cursor: Annotated[str | None, Query(max_length=36)] = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 25,
) -> OpsDepositPage:
    require_permission(session, "deposits.read")
    return deposits.ops_list(conn, status, reservation, cursor, limit)


@router.get("/ops/deposits/{deposit_id}", response_model=OpsDeposit)
def get_ops_deposit(
    deposit_id: UUID,
    conn: Database,
    session: StaffSession,
    key: Annotated[
        str | None, Header(alias="Idempotency-Key", min_length=1, max_length=128)
    ] = None,
) -> OpsDeposit:
    require_permission(session, "deposits.read")
    return deposits.ops_detail(conn, deposit_id, session["id"], key)


@router.post(
    "/ops/deposits/{deposit_id}/reconciliations", response_model=OpsDeposit, status_code=201
)
def reconcile_deposit(
    deposit_id: UUID,
    conn: Database,
    session: StaffWrite,
    key: RequestKey,
    data: Annotated[MatchDeposit | FlagDeposit, Body(discriminator="decision")],
) -> OpsDeposit:
    require_permission(session, "deposits.reconcile")
    return deposits.reconcile(conn, deposit_id, session, key, data)
