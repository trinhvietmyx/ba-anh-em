from datetime import date
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Header, Query, Request, Response

from app.api.dependencies import (
    Database,
    customer_session,
    guest_session,
    guest_write,
    require_permission,
    staff_session,
    staff_write,
)
from app.repositories.reservations import Row
from app.schemas.reservation_changes import (
    ChangeDecision,
    ChangeRequest,
    CreateChange,
    DecideChange,
    GuestChanges,
    OperationsChanges,
)
from app.schemas.reservations import (
    AssignTables,
    Availability,
    CreateReservation,
    Floorplan,
    GuestReservation,
    Hours,
    KitchenPreparations,
    KitchenTicket,
    OperationsReservation,
    ReplacePreorder,
    ReservationAttempt,
    ReservationPage,
    ReservationReport,
    ReservationStatus,
    ReservationSummary,
    UpdatePreparation,
    UpdateService,
)
from app.services import auth, reservation_changes
from app.services import reservations as service

router = APIRouter(tags=["Đặt bàn và vận hành"])
Guest = Annotated[Row, Depends(guest_session)]
Customer = Annotated[Row, Depends(customer_session)]
GuestWrite = Annotated[Row, Depends(guest_write)]
Staff = Annotated[Row, Depends(staff_session)]
StaffWrite = Annotated[Row, Depends(staff_write)]
RequestKey = Annotated[str, Header(alias="Idempotency-Key", min_length=1, max_length=128)]


@router.get("/availability-slots", response_model=Availability)
def availability(
    conn: Database,
    date: date,
    guests: Annotated[int, Query(ge=1, le=100)],
    time: Hours | None = None,
) -> Row:
    return service.availability(conn, date, guests, time)


@router.post("/reservations", response_model=GuestReservation, status_code=201)
def create_reservation(
    conn: Database,
    session: GuestWrite,
    body: CreateReservation,
    request_key: RequestKey,
    request: Request,
    response: Response,
) -> Row:
    booking = service.create_booking(conn, session, body, request_key)
    auth.retain_guest_access(conn, request, response, session, booking["starts_at"])
    return booking


@router.get("/guest/reservation-attempts", response_model=GuestReservation)
def reservation_attempt(conn: Database, session: Guest, request_key: RequestKey) -> Row:
    return service.booking_attempt(conn, session["id"], request_key)


@router.get("/customer/reservations", response_model=ReservationPage)
def customer_history(
    conn: Database,
    session: Customer,
    cursor: Annotated[str | None, Query(min_length=1, max_length=32)] = None,
    limit: Annotated[int, Query(ge=1, le=50)] = 20,
) -> Row:
    return service.customer_history(conn, session, cursor, limit)


@router.get("/reservations/{code}", response_model=GuestReservation)
def guest_reservation(conn: Database, session: Guest, code: str) -> Row:
    return service.guest_view(conn, service.guest_reservation(conn, session["id"], code))


@router.put("/reservations/{code}/preorders", response_model=ReservationAttempt)
def replace_preorder(
    conn: Database,
    session: GuestWrite,
    code: str,
    body: ReplacePreorder,
    request_key: RequestKey,
) -> Row:
    return service.replace_preorder(conn, session, code, body, request_key)


@router.get("/reservations/{code}/change-requests", response_model=GuestChanges)
def guest_change_requests(conn: Database, session: Guest, code: str) -> Row:
    return reservation_changes.guest_list(conn, session, code)


@router.post("/reservations/{code}/change-requests", response_model=ChangeRequest, status_code=201)
def create_change_request(
    conn: Database,
    session: GuestWrite,
    code: str,
    body: CreateChange,
    request_key: RequestKey,
    request: Request,
    response: Response,
) -> Row:
    change = reservation_changes.create_change(conn, session, code, body, request_key)
    if body.date and body.time:
        auth.retain_guest_access(
            conn, request, response, session, service.slot_start(body.date, body.time)
        )
    return change


@router.get("/ops/reservations", response_model=ReservationPage)
def staff_reservations(
    conn: Database,
    session: Staff,
    date: date | None = None,
    time: Hours | None = None,
    status: ReservationStatus | None = None,
    q: Annotated[str | None, Query(max_length=80)] = None,
    cursor: UUID | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 25,
    has_pending_change: Annotated[bool, Query(alias="hasPendingChange")] = False,
) -> Row:
    require_permission(session, "reservations.read")
    if has_pending_change:
        require_permission(session, "reservations.write_changes")
    return service.list_operations(
        conn,
        day=date,
        time_filter=time,
        status=status,
        q=q,
        cursor=cursor,
        limit=limit,
        pending_changes=has_pending_change,
    )


@router.get("/ops/reservations/{identifier}", response_model=OperationsReservation)
def operations_reservation(conn: Database, session: Staff, identifier: UUID) -> Row:
    require_permission(session, "reservations.read")
    return service.operations_view(conn, service.staff_reservation(conn, identifier), session)


@router.get("/ops/reservations/{identifier}/change-requests", response_model=OperationsChanges)
def operations_change_requests(conn: Database, session: Staff, identifier: UUID) -> Row:
    require_permission(session, "reservations.write_changes")
    return reservation_changes.staff_list(conn, session, identifier)


@router.patch(
    "/ops/reservations/{identifier}/change-requests/{change_id}", response_model=ChangeDecision
)
def decide_change_request(
    conn: Database, session: StaffWrite, identifier: UUID, change_id: UUID, body: DecideChange
) -> Row:
    require_permission(session, "reservations.write_changes")
    return reservation_changes.decide_change(conn, session, identifier, change_id, body)


@router.put("/ops/reservations/{identifier}/allocations", response_model=ReservationSummary)
def allocate_tables(
    conn: Database,
    session: StaffWrite,
    identifier: UUID,
    body: AssignTables,
    request_key: RequestKey,
) -> Row:
    require_permission(session, "floorplan.allocate")
    return service.allocate_tables(conn, session, identifier, body, request_key)


@router.post(
    "/ops/reservations/{identifier}/service-events",
    response_model=OperationsReservation,
    status_code=201,
)
def record_service_event(
    conn: Database,
    session: StaffWrite,
    identifier: UUID,
    body: UpdateService,
    request_key: RequestKey,
) -> Row:
    require_permission(session, "reservations.write_events")
    return service.record_service_event(conn, session, identifier, body, request_key)


@router.get("/ops/floorplans", response_model=Floorplan)
def floorplan(
    conn: Database,
    session: Staff,
    date: date,
    time: Hours,
    area: Annotated[str | None, Query(max_length=24)] = None,
) -> Row:
    require_permission(session, "floorplan.read")
    return service.floorplan(conn, date, time, area)


@router.get("/ops/kitchen/preparations", response_model=KitchenPreparations)
def kitchen_preparations(
    conn: Database,
    session: Staff,
    date: date,
    time: Hours | None = None,
    changes_only: Annotated[bool, Query(alias="changesOnly")] = False,
) -> Row:
    require_permission(session, "kitchen.read")
    return service.kitchen_preparations(conn, date, time, changes_only)


@router.patch("/ops/kitchen/preparations/{reservation_id}", response_model=KitchenTicket)
def update_kitchen(
    conn: Database, session: StaffWrite, reservation_id: UUID, body: UpdatePreparation
) -> Row:
    require_permission(session, "kitchen.update")
    return service.update_kitchen(conn, session, reservation_id, body)


@router.get("/ops/reports", response_model=ReservationReport)
def reports(
    conn: Database,
    session: Staff,
    first: Annotated[date, Query(alias="from")],
    last: Annotated[date, Query(alias="to")],
    granularity: Literal["day", "week", "month"] = "day",
) -> Row:
    require_permission(session, "reports.read")
    return service.report_stats(conn, first, last, granularity)
