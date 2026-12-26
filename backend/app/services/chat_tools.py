import re
import unicodedata
from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.repositories.reservations import Row
from app.schemas.reservations import Hours

ToolName = Literal["search_menu", "check_availability", "prepare_booking"]


class SearchMenu(BaseModel):
    model_config = ConfigDict(extra="forbid")
    query: str = Field(default="", max_length=100)
    max_price: int | None = Field(default=None, ge=0, strict=True)


class CheckAvailability(BaseModel):
    model_config = ConfigDict(extra="forbid")
    date: date
    guests: int = Field(ge=1, le=100, strict=True)
    time: Hours | None = None


class PrepareBooking(CheckAvailability):
    time: Hours


class FunctionCall(BaseModel):
    name: ToolName
    arguments: str = Field(max_length=1500)


class ToolCall(BaseModel):
    id: str = Field(min_length=1, max_length=150)
    type: Literal["function"]
    function: FunctionCall


def tool(name: ToolName, description: str, arguments: type[BaseModel]) -> dict:
    return {
        "type": "function",
        "function": {
            "name": name,
            "description": description,
            "parameters": arguments.model_json_schema(),
        },
    }


MENU_TOOL = tool(
    "search_menu",
    "Tìm món đang nhận đặt. query chỉ chứa tên món, nguyên liệu hoặc loại món. "
    "Để query trống nếu không có từ khóa món. max_price là giá tối đa của một món.",
    SearchMenu,
)
BOOKING_TOOLS = [
    tool(
        "check_availability",
        "Xem giờ còn bàn theo ngày và số khách, không giữ bàn.",
        CheckAvailability,
    ),
    tool(
        "prepare_booking",
        "Chuẩn bị nháp sau khi đủ ngày, giờ và khách. Không tạo lượt đặt.",
        PrepareBooking,
    ),
]


def normalize_text(value: str) -> str:
    decomposed = unicodedata.normalize("NFD", value.casefold().replace("đ", "d"))
    return "".join(char for char in decomposed if not unicodedata.combining(char))


def words(value: str) -> set[str]:
    return set(re.findall(r"[a-z0-9]+", normalize_text(value)))


def menu_matches(items: dict[str, Row], body: SearchMenu) -> dict[str, Row]:
    terms = words(body.query) - {"mon", "an", "goi", "y", "cho", "va", "hoac", "duoi", "tim"}
    exclude_king_oyster = "ga" in terms and not ({"nam", "dui"} & terms)
    ranked = []
    for item in items.values():
        if body.max_price is not None and item["price"] > body.max_price:
            continue
        title = normalize_text(item["name"] + " " + item["category"])
        detail = normalize_text(item["description"])
        if exclude_king_oyster:
            # Tránh khớp nhầm "nấm đùi gà" khi khách hỏi chung về món gà.
            title = re.sub(r"\bnam dui ga\b", "", title)
            detail = re.sub(r"\bnam dui ga\b", "", detail)
        name_match = len(terms & set(re.findall(r"[a-z0-9]+", title)))
        detail_match = len(terms & set(re.findall(r"[a-z0-9]+", detail)))
        score = 3 * name_match + detail_match
        if score or not terms:
            ranked.append((score, item))
    ranked.sort(key=lambda pair: -pair[0])
    return {item["id"]: item for _, item in ranked[:12]}
