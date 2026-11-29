import json
import os
import re
from datetime import UTC, datetime, timedelta
from time import monotonic

import httpx
from fastapi import HTTPException
from psycopg import Connection
from pydantic import ValidationError

from app.core.errors import fail
from app.schemas.chat import ChatDraft, ChatRequest, MenuSuggestion
from app.services import catalog, reservations
from app.services.chat_tools import (
    BOOKING_TOOLS,
    MENU_TOOL,
    CheckAvailability,
    PrepareBooking,
    SearchMenu,
    ToolCall,
    menu_matches,
    words,
)

GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
PHONE = re.compile(r"(?<!\w)(?:\+?\d[\s().-]*){8,15}(?!\w)")
EMAIL = re.compile(r"[\w.+-]+@[\w.-]+\.[a-z]{2,}", re.IGNORECASE)
MENU_PRICE_WORDS = {
    "a",
    "an",
    "biet",
    "cho",
    "co",
    "day",
    "don",
    "gi",
    "gia",
    "hang",
    "hoi",
    "la",
    "minh",
    "mon",
    "nao",
    "nha",
    "nhat",
    "o",
    "re",
    "thap",
    "the",
    "thuc",
    "toi",
    "trong",
    "vay",
}
INSTRUCTIONS = (
    "Bạn là trợ lý tiếng Việt của Nhà hàng Ba Anh Em. "
    "Hãy dùng search_menu để tìm món, check_availability để xem giờ còn bàn, "
    "hoặc prepare_booking để chuẩn bị nháp khi khách muốn đặt và đã đủ ngày, giờ, số khách. "
    "Chỉ gọi một công cụ. Chỉ dùng dữ liệu từ công cụ. "
    "Không yêu cầu thông tin liên hệ, xác nhận đặt bàn, giao dịch hoặc bảo đảm dị ứng. "
    "Nếu thiếu dữ liệu về nguyên liệu, nói rõ và hướng dẫn hỏi nhân viên. "
    "Nếu trả lời bằng văn bản, trả JSON với text là câu trả lời ngắn và dishIds "
    "là tối đa 5 mã món có trong kết quả. Khi nhận kết quả công cụ, trả lời bằng JSON."
)


def groq_message(messages: list[dict], tools: list[dict], *, finish: bool = False) -> dict:
    key = os.getenv("GROQ_API_KEY", "").strip()
    model = os.getenv("GROQ_MODEL", "").strip()
    if not key or not model:
        fail(
            503,
            "CHAT_NOT_CONFIGURED",
            "Trợ lý chưa được cấu hình. Bạn vẫn có thể đặt bàn bằng form.",
        )
    try:
        response = httpx.post(
            GROQ_URL,
            headers={"Authorization": f"Bearer {key}"},
            json={
                "model": model,
                "messages": messages,
                "tools": tools,
                "tool_choice": "none" if finish else "auto",
                **({"response_format": {"type": "json_object"}} if finish else {}),
                "max_completion_tokens": 350,
                "temperature": 0.2,
            },
            timeout=httpx.Timeout(7.0, connect=3.0),
        )
        if response.status_code == 429:
            fail(429, "CHAT_RATE_LIMITED", "Trợ lý đang bận. Vui lòng thử lại sau.")
        response.raise_for_status()
        message = response.json()["choices"][0]["message"]
        if not isinstance(message, dict):
            raise TypeError("Invalid Groq message")
        return message
    except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError):
        fail(503, "CHAT_UNAVAILABLE", "Trợ lý tạm gián đoạn. Bạn vẫn có thể đặt bàn bằng form.")


def safe_message(message: str) -> str:
    def redact(match: re.Match[str]) -> str:
        value = match.group()
        if re.fullmatch(r"\d{4}-\d{2}-\d{2}", value.strip()):
            return value
        return "[liên hệ]"

    return EMAIL.sub("[liên hệ]", PHONE.sub(redact, message))


def model_messages(body: ChatRequest, context: dict | None) -> list[dict]:
    today = datetime.now(reservations.VENUE_ZONE).date()
    return [
        {"role": "system", "content": f"{INSTRUCTIONS} Ngày tại nhà hàng: {today.isoformat()}."},
        {
            "role": "user",
            "content": json.dumps(
                {
                    "question": safe_message(body.message),
                    "previousSuggestion": context,
                    "selectedSlot": body.draft.model_dump(mode="json")
                    if body.draft is not None
                    else None,
                },
                ensure_ascii=False,
            ),
        },
    ]


def selected_tool(message: dict) -> ToolCall | None:
    calls = message.get("tool_calls") or []
    if not calls:
        return None
    if not isinstance(calls, list) or len(calls) != 1:
        raise ValueError("Invalid tool limit")
    return ToolCall.model_validate(calls[0])


def safe_context(body: ChatRequest, items: dict[str, dict]) -> dict | None:
    if not body.menuContext:
        return None
    return {
        "dishIds": [dish_id for dish_id in body.menuContext.dishIds if dish_id in items],
        "maxPrice": body.menuContext.maxPrice,
        "party": body.menuContext.party.model_dump() if body.menuContext.party else None,
    }


def asks_lowest_menu_price(message: str) -> bool:
    terms = words(message)
    asks_lowest = {"re", "nhat"} <= terms or {"gia", "thap", "nhat"} <= terms
    return asks_lowest and terms <= MENU_PRICE_WORDS


def reservation_reply(connection: Connection, session: dict, draft: ChatDraft) -> dict:
    if draft.date is None:
        return {"nextField": "date", "text": "Bạn muốn đến ngày nào?"}
    if draft.guests is None:
        return {"nextField": "guests", "text": "Bạn muốn đặt cho bao nhiêu khách?"}
    if draft.time is None:
        return {"nextField": "time", "text": "Bạn muốn đến lúc mấy giờ?"}
    slots = reservations.availability(connection, draft.date, draft.guests, draft.time)["slots"]
    if not slots[0]["available"]:
        fail(409, slots[0]["reason"], "Khung giờ này chưa có bàn phù hợp. Hãy chọn giờ khác.")
    starts_at = reservations.slot_start(draft.date, draft.time)
    expires_at = min(datetime.now(UTC) + timedelta(minutes=10), starts_at)
    row = connection.execute(
        """
        INSERT INTO chat_sessions (session_id, starts_at, guest_count, expires_at)
        VALUES (%s, %s, %s, %s) RETURNING id
        """,
        (session["id"], starts_at, draft.guests, expires_at),
    ).fetchone()
    return {
        "nextField": "contact",
        "chatContext": row["id"],
        "text": "Khung giờ đang có bàn phù hợp. Kiểm tra liên hệ rồi xác nhận để giữ bàn.",
    }


def booking_tool(
    connection: Connection, session: dict, call: ToolCall, draft: ChatDraft | None
) -> dict:
    name = call.function.name
    schema = PrepareBooking if name == "prepare_booking" else CheckAvailability
    args = schema.model_validate_json(call.function.arguments)
    selected = ChatDraft(**args.model_dump())
    if draft is not None and selected != draft:
        raise ValueError("Groq changed the selected booking")
    if name == "prepare_booking" or draft is not None:
        return {"draft": selected, **reservation_reply(connection, session, selected)}
    slots = reservations.availability(connection, args.date, args.guests, args.time)["slots"]
    available = ", ".join(slot["time"] for slot in slots if slot["available"])
    return {
        "text": f"Giờ còn bàn ngày {args.date:%d/%m/%Y}: {available}."
        if available
        else f"Chưa có bàn phù hợp ngày {args.date:%d/%m/%Y} cho khung giờ bạn hỏi."
    }


def draft_response(connection: Connection, session: dict, body: ChatRequest) -> dict:
    draft = body.draft
    assert draft is not None
    if draft.date and draft.time and draft.guests:
        try:
            message = groq_message(model_messages(body, None), BOOKING_TOOLS)
            call = selected_tool(message)
            if call is not None and call.function.name != "search_menu":
                return {
                    **booking_tool(connection, session, call, draft),
                    "toolCalls": [call.function.name],
                }
        except (ValueError, TypeError, ValidationError):
            pass
        except HTTPException as exc:
            if exc.status_code not in {429, 503}:
                raise
    return reservation_reply(connection, session, draft)


def menu_response(connection: Connection, session: dict, body: ChatRequest) -> tuple[str, dict]:
    max_price = body.menuContext.maxPrice if body.menuContext else None
    items = {
        item["id"]: item
        for item in catalog.menu_items(connection, "", "")
        if item["available"] and (max_price is None or item["price"] <= max_price)
    }
    context = safe_context(body, items)
    if asks_lowest_menu_price(body.message):
        if not items:
            return "menu", {"text": "Chưa có món phù hợp đang nhận đặt trước."}
        price = min(item["price"] for item in items.values())
        dish_ids = [dish_id for dish_id, item in items.items() if item["price"] == price][:5]
        formatted_price = f"{price:,}".replace(",", ".")
        return "menu", {
            "text": f"Giá thấp nhất của món đang nhận đặt trước là {formatted_price} ₫.",
            "dishes": [items[dish_id] for dish_id in dish_ids],
            "menuContext": {"terms": [], **(context or {}), "dishIds": dish_ids},
        }
    messages = model_messages(body, context)
    tools = [MENU_TOOL, *BOOKING_TOOLS]
    tool_names = []
    try:
        message = groq_message(messages, tools)
        call = selected_tool(message)
        if call is not None:
            name = call.function.name
            tool_names.append(name)
            if name != "search_menu":
                return "reservation", {
                    **booking_tool(connection, session, call, None),
                    "toolCalls": tool_names,
                }
            args = SearchMenu.model_validate_json(call.function.arguments)
            items = menu_matches(items, args)
            if not items:
                return "menu", {
                    "text": "Chưa có món phù hợp đang nhận đặt trước.",
                    "toolCalls": tool_names,
                }
            menu = [
                {k: item[k] for k in ("id", "name", "category", "price", "description")}
                for item in items.values()
            ]
            messages.extend(
                [
                    {"role": "assistant", "content": None, "tool_calls": [call.model_dump()]},
                    {
                        "role": "tool",
                        "tool_call_id": call.id,
                        "content": json.dumps(menu, ensure_ascii=False),
                    },
                ]
            )
            message = groq_message(messages, tools, finish=True)
        reply = MenuSuggestion.model_validate_json(message.get("content"))
    except (ValueError, TypeError, ValidationError):
        fail(503, "CHAT_UNAVAILABLE", "Trợ lý tạm gián đoạn. Bạn vẫn có thể đặt bàn bằng form.")
    dish_ids = list(dict.fromkeys(dish_id for dish_id in reply.dishIds if dish_id in items))[:5]
    return "menu", {
        "text": reply.text,
        "dishes": [items[dish_id] for dish_id in dish_ids],
        "menuContext": {"terms": [], **(context or {}), "dishIds": dish_ids},
        "toolCalls": tool_names,
    }


def reply_to_message(connection: Connection, session: dict, body: ChatRequest) -> dict:
    started = monotonic()
    draft = body.draft or ChatDraft()
    result = {"draft": draft, "dishes": []}
    if body.draft is not None:
        intent = "reservation"
        result.update(draft_response(connection, session, body))
    else:
        intent, response = menu_response(connection, session, body)
        result.update(response)
    message = connection.execute(
        """
        INSERT INTO chat_messages (session_id, chat_session_id, intent, latency_ms)
        VALUES (%s, %s, %s, %s) RETURNING id
        """,
        (session["id"], result.get("chatContext"), intent, int((monotonic() - started) * 1000)),
    ).fetchone()
    return {"id": message["id"], **result}
