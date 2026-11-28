from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

from app.services.vietqr import MAX_DEPOSIT_AMOUNT

DepositStatus = Literal["pending", "review", "verified", "exception", "expired"]
DepositFilter = Literal["all", "open", "pending", "review", "verified", "exception", "expired"]
DepositDecision = Literal["match", "flag_exception"]


class DepositSchema(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel, populate_by_name=True, str_strip_whitespace=True
    )


class Payee(DepositSchema):
    bank_code: str
    account_number: str
    account_name: str


class GuestDeposit(DepositSchema):
    id: UUID
    amount_due: int
    expires_at: datetime
    reference: str
    status: DepositStatus
    status_reason: str | None
    pay_to: Payee | None
    qr_image: str | None
    version: int
    can_report_transfer: Literal[False] = False
    reported_at: None = None


class OpsDepositSummary(DepositSchema):
    id: UUID
    reservation_id: UUID
    reservation_code: str
    date: date
    time: str
    amount_due: int
    amount_received: int | None
    late: bool
    status: DepositStatus
    status_reason: str | None
    version: int


class OpsDepositPage(DepositSchema):
    items: list[OpsDepositSummary]
    next_cursor: str | None


class Evidence(DepositSchema):
    amount_received: Annotated[int, Field(strict=True, ge=1, le=MAX_DEPOSIT_AMOUNT)]
    transaction_id: Annotated[str, Field(min_length=1, max_length=80)]
    transfer_content: Annotated[str, Field(min_length=1, max_length=300)]
    transferred_at: AwareDatetime


class Observation(DepositSchema):
    reported_amount: Annotated[int, Field(strict=True, ge=0, le=MAX_DEPOSIT_AMOUNT)] | None = None
    transaction_id: Annotated[str, Field(min_length=1, max_length=80)] | None = None
    transfer_content: Annotated[str, Field(min_length=1, max_length=300)] | None = None


class MatchDeposit(DepositSchema):
    decision: Literal["match"]
    expected_version: Annotated[int, Field(strict=True, ge=1)]
    note: Annotated[str, Field(max_length=300)] | None = None
    evidence: Evidence


class FlagDeposit(DepositSchema):
    decision: Literal["flag_exception"]
    expected_version: Annotated[int, Field(strict=True, ge=1)]
    note: Annotated[str, Field(min_length=1, max_length=300)]
    observation: Observation | None = None


class EvidenceSummary(DepositSchema):
    source_label: str
    transaction_id: str
    transfer_content: str
    transferred_at: datetime


class ReconciliationHistory(DepositSchema):
    actor_label: str
    decision: Literal["matched", "exception"]
    note: str | None
    occurred_at: datetime
    reason_code: str | None
    source: Literal["staff"] = "staff"


class ReservationContext(DepositSchema):
    status: Literal["pending", "confirmed", "arrived", "completed", "no-show", "cancelled"]
    table_codes: list[str]
    reassigned_table_codes: list[str]


class OpsDeposit(OpsDepositSummary):
    expires_at: datetime
    reference: str
    allowed_decisions: list[DepositDecision]
    history: list[ReconciliationHistory]
    latest_evidence: EvidenceSummary | None
    latest_observation: Observation | None
    reservation_context: ReservationContext
