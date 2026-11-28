from datetime import date as calendar_date
from datetime import datetime
from typing import Annotated, Literal, Self
from uuid import UUID

from pydantic import Field, StringConstraints, model_validator

from app.schemas.reservations import ApiModel, Hours, OperationsReservation

ChangeKind = Literal["reschedule", "cancel"]
DecisionStatus = Literal["approved", "rejected"]
Reason = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]


class CreateChange(ApiModel):
    kind: ChangeKind
    reason: Reason
    expected_version: int = Field(ge=1)
    date: calendar_date | None = None
    time: Hours | None = None
    guests: int | None = Field(default=None, ge=1, le=100)

    @model_validator(mode="after")
    def validate_proposal(self) -> Self:
        if self.kind == "reschedule" and (self.date is None or self.time is None):
            raise ValueError("Chọn ngày và giờ mới.")
        if self.kind == "cancel" and any(
            value is not None for value in (self.date, self.time, self.guests)
        ):
            raise ValueError("Yêu cầu hủy không nhận lịch mới.")
        return self


class DecideChange(ApiModel):
    status: DecisionStatus
    expected_version: int = Field(ge=1)
    expected_reservation_version: int | None = Field(default=None, ge=1)
    reason: Reason | None = None

    @model_validator(mode="after")
    def validate_decision(self) -> Self:
        if self.status == "rejected" and self.reason is None:
            raise ValueError("Nhập lý do từ chối.")
        if self.status == "approved" and self.expected_reservation_version is None:
            raise ValueError("Cần phiên bản lượt đặt khi duyệt.")
        return self


class ChangeRequest(ApiModel):
    id: UUID
    kind: ChangeKind
    reason: str
    status: Literal["pending", "approved", "rejected"]
    version: int
    proposed_date: calendar_date | None
    proposed_time: str | None
    proposed_guest_count: int | None
    decision_reason: str | None
    decided_at: datetime | None
    created_at: datetime


class GuestChanges(ApiModel):
    items: list[ChangeRequest]
    can_request: bool


class OperationsChanges(ApiModel):
    items: list[ChangeRequest]
    reservation: OperationsReservation
    can_approve: bool


class ChangeDecision(ApiModel):
    request: ChangeRequest
    reservation: OperationsReservation
