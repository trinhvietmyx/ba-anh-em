import datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, Field, StringConstraints

from app.schemas.catalog import MenuItem
from app.schemas.reservations import Hours

Message = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1500)]


class ChatDraft(BaseModel):
    date: datetime.date | None = None
    time: Hours | None = None
    guests: int | None = Field(default=None, ge=1, le=100)


class Party(BaseModel):
    min: int = Field(ge=1, le=100)
    max: int = Field(ge=1, le=100)


class MenuContext(BaseModel):
    dishIds: list[str] = Field(default_factory=list, max_length=10)
    maxPrice: int | None = Field(default=None, ge=0)
    party: Party | None = None
    terms: list[str] = Field(default_factory=list, max_length=20)


class ChatRequest(BaseModel):
    message: Message
    draft: ChatDraft | None = None
    menuContext: MenuContext | None = None


class ChatReply(BaseModel):
    id: UUID
    chatContext: UUID | None = None
    text: str
    draft: ChatDraft
    dishes: list[MenuItem]
    nextField: Literal["date", "time", "guests", "contact"] | None = None
    menuContext: MenuContext | None = None
    toolCalls: list[Literal["search_menu", "check_availability", "prepare_booking"]] = Field(
        default_factory=list
    )


class MenuSuggestion(BaseModel):
    text: str = Field(min_length=1, max_length=1200)
    dishIds: list[str] = Field(default_factory=list, max_length=10)
