from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

ReservationStatus = Literal["pending", "confirmed", "arrived", "completed", "cancelled", "no-show"]
BookingSource = Literal["web", "chat", "staff"]
ServiceAction = Literal["confirm", "reject", "mark_arrived", "complete", "mark_no_show", "cancel"]
KitchenStatus = Literal["pending", "preparing", "ready", "cancelled"]
Notes = Annotated[str | None, Field(max_length=200)]
Hours = Annotated[str, Field(pattern=r"^(?:[01][0-9]|2[0-3]):[0-5][0-9]$")]


class ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class GuestContact(ApiModel):
    name: str = Field(min_length=1, max_length=80)
    phone: str = Field(min_length=8, max_length=30)


class CreateReservation(ApiModel):
    date: date
    time: Hours
    guests: int = Field(ge=1, le=100)
    contact: GuestContact
    chat_context: UUID | None = None
    note: Notes = None


class MenuQuantity(ApiModel):
    dish_id: str = Field(min_length=1, max_length=120)
    quantity: int = Field(ge=1, le=99)
    expected_unit_price: int | None = Field(default=None, ge=0)
    note: Notes = None


class ReplacePreorder(ApiModel):
    expected_version: int = Field(ge=1)
    items: list[MenuQuantity] = Field(max_length=100)
    note: Notes = None


class AssignTables(ApiModel):
    expected_version: int = Field(ge=1)
    table_codes: list[str] = Field(min_length=1, max_length=100)


class UpdateService(ApiModel):
    expected_version: int = Field(ge=1)
    action: ServiceAction
    confirm_no_show: bool = False
    note: Notes = None


class UpdatePreparation(ApiModel):
    expected_version: int = Field(ge=1)
    status: KitchenStatus


class AvailabilitySlot(ApiModel):
    time: str
    starts_at: datetime
    available: bool
    reason: str | None


class Availability(ApiModel):
    date: date
    guests: int
    slots: list[AvailabilitySlot]
    time_zone: str


class TableAssignment(ApiModel):
    area: str
    code: str
    state: Literal["held", "committed"]


class ReservationSummary(ApiModel):
    id: str
    code: str | None = None
    date: date
    time: str
    starts_at: datetime
    ends_at: datetime
    guests: int
    status: ReservationStatus
    status_reason: str | None
    source: BookingSource
    tables: list[TableAssignment]
    version: int


class DepositSummary(ApiModel):
    id: str
    amount_due: int
    expires_at: datetime
    status: str
    status_reason: str | None


class PreorderItem(ApiModel):
    dish_id: str
    name: str
    quantity: int
    unit_price: int
    note: str | None = None


class GuestReservation(ReservationSummary):
    deposit: DepositSummary | None
    items: list[PreorderItem]
    next_actions: list[Literal["edit_preorder", "request_deposit"]]
    preorder_total: int


class ReservationAttempt(ApiModel):
    reservation: GuestReservation
    rejected_items: list[str] = Field(default_factory=list)


class ReservationPage(ApiModel):
    items: list[ReservationSummary]
    next_cursor: str | None


class ContactDetails(GuestContact):
    note: str | None


class HistoryItem(ApiModel):
    actor_label: str | None
    note: str | None
    occurred_at: datetime
    reason_code: str | None
    source: str
    type: str


class OperationsReservation(ReservationSummary):
    allowed_service_actions: list[ServiceAction]
    contact: ContactDetails | None
    deposit: DepositSummary | None
    history: list[HistoryItem]
    items: list[PreorderItem]
    kitchen_changed: bool


class Area(ApiModel):
    code: str
    name: str


class FloorTable(ApiModel):
    area_code: str
    code: str
    seats: int
    state: Literal["available", "held", "booked", "occupied"]
    reservation_id: str | None
    position_x: int | None = None
    position_y: int | None = None


class FloorReservation(ReservationSummary):
    allows_multiple_tables: bool


class Floorplan(ApiModel):
    date: date
    time: str
    time_zone: str
    areas: list[Area]
    tables: list[FloorTable]
    reservations: list[FloorReservation]


class KitchenDelta(ApiModel):
    before: int
    after: int
    dish_id: str
    name: str


class KitchenTicket(ApiModel):
    reservation_id: str
    code: str
    time: str
    items: list[PreorderItem]
    deltas: list[KitchenDelta]
    changed_after_cutoff: bool
    note: str | None
    kitchen_status: KitchenStatus
    version: int


class KitchenPreparations(ApiModel):
    date: date
    time_zone: str
    tickets: list[KitchenTicket]


class ReportMetric(ApiModel):
    key: str
    unit: Literal["count", "vnd", "ratio"]
    value: float | int | None


class ReportStatus(ApiModel):
    status: ReservationStatus
    total: int
    chat: int
    web: int


class ReportBucket(ApiModel):
    date: date
    reservations: int
    guests: int
    no_shows: int


class PopularDish(ApiModel):
    dish_id: str
    name: str
    quantity: int


class ReservationReport(ApiModel):
    as_of: datetime
    from_: date = Field(alias="from")
    to: date
    time_zone: str
    metrics: list[ReportMetric]
    by_status: list[ReportStatus]
    buckets: list[ReportBucket]
    top_dishes: list[PopularDish]
