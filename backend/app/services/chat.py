import json
import os
import re
from datetime import UTC, datetime, timedelta
from time import monotonic
from typing import Literal

import httpx
from fastapi import HTTPException
from psycopg import Connection
from pydantic import ValidationError

from app.core.errors import fail
from app.schemas.chat import ChatDraft, ChatRequest, MenuSuggestion
from app.services import catalog, reservations
from app.services.chat_menu import (
    PREFERENCES,
    PREVIOUS_DISHES,
    TOTAL_REQUEST,
    fallback_menu_reply,
    format_price,
    meal_preferences,
    meal_reply,
    read_budget,
)
from app.services.chat_tools import (
    BOOKING_TOOLS,
    MENU_TOOL,
    CheckAvailability,
    PrepareBooking,
    SearchMenu,
    ToolCall,
    menu_matches,
    normalize_text,
    words,
)

GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
PHONE = re.compile(r"(?<!\w)(?:\+?\d[\s().-]*){8,15}(?!\w)")
EMAIL = re.compile(r"[\w.+-]+@[\w.-]+\.[a-z]{2,}", re.IGNORECASE)
PriceOrder = Literal["lowest", "highest"]
LOWEST_PRICE = re.compile(r"\b(?:re(?: tien)?|gia thap) nhat\b")
HIGHEST_PRICE = re.compile(r"\b(?:(?:dat|mac)(?: tien)?|gia cao) nhat\b")
MENU_PRICE_WORDS = {
    "a",
    "an",
    "biet",
    "cao",
    "cho",
    "co",
    "dat",
    "day",
    "don",
    "gi",
    "gia",
    "hang",
    "hoi",
    "la",
    "loai",
    "mac",
    "minh",
    "mon",
    "nao",
    "nha",
    "nhat",
    "o",
    "re",
    "tai",
    "thap",
    "the",
    "thuc",
    "tien",
    "toi",
    "trong",
    "vay",
}
INSTRUCTIONS = (
    "Bạn là trợ lý tiếng Việt của Nhà hàng Ba Anh Em. "
    "Hãy dùng search_menu để tìm món, check_availability để xem giờ còn bàn, "
    "hoặc prepare_booking để chuẩn bị nháp khi khách muốn đặt và đã đủ ngày, giờ, số khách. "
    "Chỉ gọi một công cụ mỗi lượt. Dùng previousSuggestion để hiểu câu hỏi tiếp theo. "
    "Với câu hỏi về món đã gợi ý, dùng dữ liệu món trong previousSuggestion. "
    "Khi tìm món mới, query chỉ chứa tên món, nguyên liệu hoặc loại món. "
    "Để query trống khi khách chỉ hỏi gợi ý chung. "
    "Chỉ dùng giá và thông tin thực đơn đã cung cấp. "
    "Khi khách chào hoặc thiếu thông tin, trả lời tự nhiên và hỏi một câu làm rõ. "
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
        "dishIds": list(
            dict.fromkeys(dish_id for dish_id in body.menuContext.dishIds if dish_id in items)
        ),
        "maxPrice": body.menuContext.maxPrice,
        "party": body.menuContext.party.model_dump() if body.menuContext.party else None,
        "terms": sorted(set(body.menuContext.terms) & PREFERENCES),
    }


def menu_price_order(question: str, *, previous: bool) -> PriceOrder | None:
    lowest = bool(LOWEST_PRICE.search(question))
    highest = bool(HIGHEST_PRICE.search(question))
    if lowest == highest or (not previous and not words(question) <= MENU_PRICE_WORDS):
        return None
    return "highest" if highest else "lowest"


def menu_facts(items: dict[str, dict]) -> list[dict]:
    return [
        {key: item[key] for key in ("id", "name", "category", "price", "description")}
        for item in items.values()
    ]


def price_reply(
    items: dict[str, dict], context: dict, order: PriceOrder, *, previous: bool
) -> dict:
    if not items:
        return {"text": "Chưa có món phù hợp đang nhận đặt trước.", "menuContext": context}
    select_price = max if order == "highest" else min
    price = select_price(item["price"] for item in items.values())
    dish_ids = [dish_id for dish_id, item in items.items() if item["price"] == price][:5]
    source = "trong các món vừa gợi ý" if previous else "của món đang nhận đặt trước"
    adjective = "cao" if order == "highest" else "thấp"
    return {
        "text": f"Giá {adjective} nhất {source} là {format_price(price)}.",
        "dishes": [items[dish_id] for dish_id in dish_ids],
        "menuContext": {**context, "dishIds": dish_ids},
    }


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
    items = {
        item["id"]: item for item in catalog.menu_items(connection, "", "") if item["available"]
    }
    context = safe_context(body, items)
    prior = {dish_id: items[dish_id] for dish_id in (context or {}).get("dishIds", [])}
    question = normalize_text(body.message)
    references_prior = bool(PREVIOUS_DISHES.search(question))
    if references_prior and not prior:
        return "menu", {"text": "Bạn đang hỏi về món nào? Cho mình xin tên món để kiểm tra."}
    if prior and TOTAL_REQUEST.search(question):
        total = sum(item["price"] for item in prior.values())
        return "menu", {
            "text": f"Tổng giá các món vừa gợi ý là {format_price(total)} cho mỗi món một phần.",
            "menuContext": context,
        }
    order = menu_price_order(question, previous=references_prior)
    if order is not None:
        return "menu", price_reply(
            prior if references_prior else items, context or {}, order, previous=references_prior
        )
    preferences = meal_preferences(body.message, context or {})
    if preferences is not None:
        return "menu", meal_reply(items, preferences)
    budget = read_budget(question)
    if budget is None:
        budget = (context or {}).get("maxPrice")
    candidates = prior if references_prior else items
    items = {
        dish_id: item
        for dish_id, item in candidates.items()
        if budget is None or item["price"] <= budget
    }
    reference_items = items if references_prior else {}
    messages = model_messages(body, {**context, "dishes": menu_facts(prior)} if context else None)
    tools = [MENU_TOOL, *BOOKING_TOOLS]
    tool_names = []
    try:
        message = groq_message(messages, tools)
        call = selected_tool(message)
        if call is not None:
            name = call.function.name
            if name != "search_menu":
                return "reservation", {
                    **booking_tool(connection, session, call, None),
                    "toolCalls": [name],
                }
            args = SearchMenu.model_validate_json(call.function.arguments)
            matches = menu_matches(items, args)
            if not matches and references_prior:
                matches = menu_matches(items, SearchMenu(max_price=args.max_price))
            items = matches
            tool_names.append(name)
            if not items:
                return "menu", {
                    "text": "Mình chưa tìm thấy món phù hợp. Bạn muốn thử nguyên liệu hoặc mức giá khác không?",
                    "menuContext": context,
                    "toolCalls": tool_names,
                }
            messages.extend(
                [
                    {"role": "assistant", "content": None, "tool_calls": [call.model_dump()]},
                    {
                        "role": "tool",
                        "tool_call_id": call.id,
                        "content": json.dumps(menu_facts(items), ensure_ascii=False),
                    },
                ]
            )
            message = groq_message(messages, tools, finish=True)
        try:
            reply = MenuSuggestion.model_validate_json(message.get("content"))
        except ValidationError:
            if call is not None:
                raise
            message = groq_message(messages, tools, finish=True)
            reply = MenuSuggestion.model_validate_json(message.get("content"))
    except HTTPException as exc:
        code = (exc.headers or {}).get("X-Error-Code")
        if code not in {"CHAT_RATE_LIMITED", "CHAT_UNAVAILABLE"}:
            raise
        reply = None
    except (ValueError, TypeError, ValidationError):
        reply = None
    if reply is None:
        return "menu", {
            **fallback_menu_reply(
                reference_items if references_prior else items,
                question,
                {**(context or {}), "maxPrice": budget, "dishIds": list(prior)},
                previous=references_prior,
                searched="search_menu" in tool_names,
            ),
            "toolCalls": tool_names,
        }
    dish_ids = list(dict.fromkeys(dish_id for dish_id in reply.dishIds if dish_id in items))[:5]
    return "menu", {
        "text": reply.text,
        "dishes": [items[dish_id] for dish_id in dish_ids],
        "menuContext": {
            **(context or {}),
            "maxPrice": budget,
            "dishIds": dish_ids or list(prior),
        },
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
