import re
from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

Role = Literal["customer", "employee", "kitchen", "manager", "admin"]
StaffRole = Literal["employee", "kitchen", "manager", "admin"]
UserStatus = Literal["pending", "active", "rejected", "inactive"]


class AccountInput(BaseModel):
    username: str = Field(min_length=3, max_length=64, pattern=r"^[A-Za-z0-9._-]+$")
    displayName: str = Field(min_length=1, max_length=80)
    password: str = Field(min_length=8, max_length=200)
    email: str | None = Field(default=None, max_length=254)

    @field_validator("displayName", mode="before")
    @classmethod
    def clean_name(cls, value: str) -> str:
        return value.strip() if isinstance(value, str) else value

    @field_validator("email", mode="before")
    @classmethod
    def clean_email(cls, value: str | None) -> str | None:
        if not isinstance(value, str):
            return value
        cleaned = value.strip().lower()
        if not cleaned:
            return None
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", cleaned):
            raise ValueError("Email không hợp lệ.")
        return cleaned


class StaffAccountInput(AccountInput):
    role: StaffRole = "employee"


class LoginInput(BaseModel):
    username: str = Field(min_length=1, max_length=64)
    password: str = Field(min_length=1, max_length=200)
    returnTo: str | None = Field(default=None, max_length=2048)


class SessionInfo(BaseModel):
    csrfToken: str
    expiresAt: datetime


class AccountView(BaseModel):
    id: UUID
    displayName: str
    username: str
    role: Role
    status: UserStatus
    active: bool


class PendingAccountView(AccountView):
    requestedAt: datetime


class AccountsView(BaseModel):
    pending: list[PendingAccountView]
    employees: list[AccountView]


class StaffSessionInfo(SessionInfo):
    displayName: str
    displayRole: Literal["employee", "admin"]
    role: StaffRole
    permissions: list[str]
    user: AccountView


class LoginResult(SessionInfo):
    location: str
    user: AccountView


class StaffAccountChange(BaseModel):
    status: UserStatus | None = None
    role: StaffRole | None = None


class PasswordChange(BaseModel):
    currentPassword: str = Field(min_length=1, max_length=200)
    newPassword: str = Field(min_length=8, max_length=200)
