from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import Field, StringConstraints

from app.schemas.reservations import ApiModel, Hours

Text80 = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
Note = Annotated[str, StringConstraints(strip_whitespace=True, max_length=200)]
EventStatus = Literal["pending", "accepted", "declined"]
ReviewStatus = Literal["pending", "published", "declined"]


class CreateEvent(ApiModel):
    date: date
    time: Hours
    guests: int = Field(ge=10, le=100)
    occasion: Text80
    name: Text80
    phone: str = Field(min_length=8, max_length=30)
    note: Note | None = None


class DecideEvent(ApiModel):
    status: Literal["accepted", "declined"]
    expected_version: int = Field(ge=1)
    note: Note | None = None


class EventView(ApiModel):
    id: UUID
    date: date
    time: str
    guests: int
    occasion: str
    note: str | None
    status: EventStatus
    reservation_code: str | None
    reservation_status: str | None
    decision_note: str | None
    created_at: datetime
    version: int


class OpsEvent(EventView):
    name: str
    phone: str


class EventsView(ApiModel):
    items: list[EventView]


class OpsEventsView(ApiModel):
    items: list[OpsEvent]


class CreateReview(ApiModel):
    rating: int = Field(ge=1, le=5, strict=True)
    comment: Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)] | None = None


class ModerateReview(ApiModel):
    status: Literal["published", "declined"]
    expected_version: int = Field(ge=1)
    note: Note | None = None


class PublicReview(ApiModel):
    id: UUID
    rating: int
    comment: str | None
    created_at: datetime


class ReviewView(PublicReview):
    status: ReviewStatus
    version: int
    decision_note: str | None


class OpsReview(ReviewView):
    reservation_code: str


class PublicReviews(ApiModel):
    items: list[PublicReview]


class OpsReviews(ApiModel):
    items: list[OpsReview]
