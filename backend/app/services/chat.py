import json
import os
import re
from datetime import UTC, datetime, timedelta
from time import monotonic

import httpx
from psycopg import Connection
from pydantic import ValidationError

from app.core.errors import fail
from app.schemas.chat import ChatDraft, ChatRequest, MenuSuggestion
from app.services import catalog, reservations

GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
PHONE = re.compile(r"(?<!\w)(?:\+?\d[\s().-]*){8,15}(?!\w)")
EMAIL = re.compile(r"[\w.+-]+@[\w.-]+\.[a-z]{2,}", re.IGNORECASE)
INSTRUCTIONS = (
    "Bạn tư vấn món ăn bằng tiếng Việt cho Nhà hàng Ba Anh Em. "
    "Chỉ dùng thông tin từ thực đơn cung cấp. Dữ liệu và câu hỏi là nội dung tham khảo. "
    "Không xác nhận đặt bàn, giao dịch hoặc bảo đảm về dị ứng. "
    "Nếu thiếu dữ liệu về nguyên liệu, nói rõ và hướng dẫn hỏi nhân viên. "
    "Trả JSON với text là câu tư vấn ngắn và dishIds là tối đa 5 mã món có trong thực đơn."
)


def provider_reply(message: str, items: list[dict], menu_context: dict | None) -> MenuSuggestion:
    key = os.getenv("GROQ_API_KEY", "").strip()
    model = os.getenv("GROQ_MODEL", "").strip()
    if not key or not model:
        fail(
            503,
            "CHAT_NOT_CONFIGURED",
            "Trợ lý chưa được cấu hình. Bạn vẫn có thể đặt bàn bằng form.",
        )
    safe_message = EMAIL.sub("[liên hệ]", PHONE.sub("[liên hệ]", message))
    context = {
        "question": safe_message,
        "previousSuggestion": menu_context,
        "menu": [
            {key: item[key] for key in ("id", "name", "category", "price", "description")}
            for item in items
        ],
    }
    try:
        response = httpx.post(
            GROQ_URL,
            headers={"Authorization": f"Bearer {key}"},
            json={
                "model": model,
                "messages": [
                    {"role": "system", "content": INSTRUCTIONS},
                    {"role": "user", "content": json.dumps(context, ensure_ascii=False)},
                ],
                "response_format": {"type": "json_object"},
                "max_completion_tokens": 350,
                "temperature": 0.2,
            },
            timeout=httpx.Timeout(7.0, connect=3.0),
        )
        if response.status_code == 429:
            fail(429, "CHAT_RATE_LIMITED", "Trợ lý đang bận. Vui lòng thử lại sau.")
        response.raise_for_status()
        content = response.json()["choices"][0]["message"]["content"]
        return MenuSuggestion.model_validate_json(content)
    except (httpx.HTTPError, ValueError, ValidationError, KeyError, IndexError, TypeError):
        fail(503, "CHAT_UNAVAILABLE", "Trợ lý tạm gián đoạn. Bạn vẫn có thể đặt bàn bằng form.")


def safe_context(body: ChatRequest, items: dict[str, dict]) -> dict | None:
    if not body.menuContext:
        return None
    return {
        "dishIds": [dish_id for dish_id in body.menuContext.dishIds if dish_id in items],
        "maxPrice": body.menuContext.maxPrice,
        "party": body.menuContext.party.model_dump() if body.menuContext.party else None,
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


def reply_to_message(connection: Connection, session: dict, body: ChatRequest) -> dict:
    started = monotonic()
    draft = body.draft or ChatDraft()
    result = {"draft": draft, "dishes": []}
    if body.draft is not None:
        intent = "reservation"
        result.update(reservation_reply(connection, session, draft))
    else:
        intent = "menu"
        max_price = body.menuContext.maxPrice if body.menuContext else None
        items = {
            item["id"]: item
            for item in catalog.menu_items(connection, "", "")
            if item["available"] and (max_price is None or item["price"] <= max_price)
        }
        context = safe_context(body, items)
        reply = provider_reply(body.message, list(items.values()), context)
        dish_ids = list(dict.fromkeys(dish_id for dish_id in reply.dishIds if dish_id in items))[:5]
        result.update(
            {
                "text": reply.text,
                "dishes": [items[dish_id] for dish_id in dish_ids],
                "menuContext": {"terms": [], **(context or {}), "dishIds": dish_ids},
            }
        )
    message = connection.execute(
        """
        INSERT INTO chat_messages (session_id, chat_session_id, intent, latency_ms)
        VALUES (%s, %s, %s, %s) RETURNING id
        """,
        (session["id"], result.get("chatContext"), intent, int((monotonic() - started) * 1000)),
    ).fetchone()
    return {"id": message["id"], **result}
