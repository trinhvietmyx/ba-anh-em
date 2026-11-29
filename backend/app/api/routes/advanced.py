from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Header, Request, Response

from app.api.dependencies import Database, guest_session, guest_write, staff_session, staff_write
from app.repositories import advanced as records
from app.repositories.reservations import Row
from app.schemas.advanced import (
    CreateEvent,
    CreateReview,
    DecideEvent,
    EventStatus,
    EventsView,
    EventView,
    ModerateReview,
    OpsEvent,
    OpsEventsView,
    OpsReview,
    OpsReviews,
    PublicReviews,
    ReviewStatus,
    ReviewView,
)
from app.services import advanced, auth, reservations
from app.services.auth import require_permission

router = APIRouter(tags=["Tiệc và đánh giá"])
Guest = Annotated[Row, Depends(guest_session)]
GuestWrite = Annotated[Row, Depends(guest_write)]
Staff = Annotated[Row, Depends(staff_session)]
StaffWrite = Annotated[Row, Depends(staff_write)]
RequestKey = Annotated[str, Header(alias="Idempotency-Key", min_length=1, max_length=128)]


@router.post("/event-requests", response_model=EventView, status_code=201)
def submit_event(
    body: CreateEvent,
    conn: Database,
    session: GuestWrite,
    key: RequestKey,
    request: Request,
    response: Response,
) -> Row:
    event = advanced.submit_event(conn, session, body, key)
    auth.retain_guest_access(
        conn, request, response, session, reservations.slot_start(event["date"], event["time"])
    )
    return event


@router.get("/event-requests", response_model=EventsView)
def guest_events(conn: Database, session: Guest) -> Row:
    return {"items": records.guest_events(conn, session)}


@router.get("/ops/event-requests", response_model=OpsEventsView)
def staff_events(conn: Database, session: Staff, status: EventStatus | None = None) -> Row:
    require_permission(session, "events.manage")
    return {"items": records.staff_events(conn, status)}


@router.patch("/ops/event-requests/{event_id}", response_model=OpsEvent)
def decide_event(event_id: UUID, body: DecideEvent, conn: Database, session: StaffWrite) -> Row:
    require_permission(session, "events.manage")
    return advanced.decide_event(conn, session, event_id, body)


@router.get("/reviews", response_model=PublicReviews)
def public_reviews(conn: Database) -> Row:
    return {"items": records.review_lists(conn, "published")}


@router.get("/reservations/{code}/reviews", response_model=ReviewView | None)
def guest_review(code: str, conn: Database, session: Guest) -> Row | None:
    return advanced.guest_review(conn, session, code)


@router.post("/reservations/{code}/reviews", response_model=ReviewView, status_code=201)
def submit_review(code: str, body: CreateReview, conn: Database, session: GuestWrite) -> Row:
    return advanced.submit_review(conn, session, code, body)


@router.get("/ops/reviews", response_model=OpsReviews)
def staff_reviews(conn: Database, session: Staff, status: ReviewStatus | None = None) -> Row:
    require_permission(session, "reviews.manage")
    return {"items": records.review_lists(conn, status)}


@router.patch("/ops/reviews/{review_id}", response_model=OpsReview)
def moderate_review(
    review_id: UUID, body: ModerateReview, conn: Database, session: StaffWrite
) -> Row:
    require_permission(session, "reviews.manage")
    return advanced.moderate_review(conn, session, review_id, body)
