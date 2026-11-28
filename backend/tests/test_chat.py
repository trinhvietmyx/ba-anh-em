import json
from datetime import date, timedelta
from uuid import uuid4

import httpx


def csrf(client):
    return {"X-CSRF-Token": client.post("/api/v1/guest/sessions").json()["csrfToken"]}


def test_chat_context_is_bound_to_its_session_and_used_to_book(client):
    draft = {"date": str(date.today() + timedelta(days=12)), "time": "19:00", "guests": 2}
    headers = csrf(client)
    reply = client.post(
        "/api/v1/chat/messages", json={"message": "Đặt bàn", "draft": draft}, headers=headers
    )
    assert reply.status_code == 201
    context = reply.json()["chatContext"]
    assert context
    booking = client.post(
        "/api/v1/reservations",
        json={
            **draft,
            "chatContext": context,
            "contact": {"name": "Khách mẫu", "phone": "0900000000"},
        },
        headers={**headers, "Idempotency-Key": uuid4().hex},
    )
    assert booking.status_code == 201, booking.text
    assert booking.json()["source"] == "chat"
    repeated = client.post(
        "/api/v1/reservations",
        json={
            **draft,
            "chatContext": context,
            "contact": {"name": "Khách mẫu", "phone": "0900000000"},
        },
        headers={**headers, "Idempotency-Key": uuid4().hex},
    )
    assert repeated.status_code == 409


def test_chat_uses_only_published_menu_and_redacts_contact(client, monkeypatch):
    from app.services import chat

    def complete(url, *, json, **kwargs):
        assert url == "https://api.groq.com/openai/v1/chat/completions"
        assert "0900000000" not in str(json)
        return httpx.Response(
            200,
            request=httpx.Request("POST", url),
            json={"choices": [{"message": {"content": reply_payload()}}]},
        )

    monkeypatch.setenv("GROQ_API_KEY", uuid4().hex)
    monkeypatch.setenv("GROQ_MODEL", "test-model")
    monkeypatch.setattr(chat.httpx, "post", complete)
    reply = client.post(
        "/api/v1/chat/messages",
        json={"message": "Gợi ý món. Liên hệ 0900000000"},
        headers=csrf(client),
    )
    assert reply.status_code == 201
    assert [item["id"] for item in reply.json()["dishes"]] == ["ga-nuong-la-chanh"]


def reply_payload():
    return json.dumps(
        {"text": "Mời bạn thử món trong danh sách.", "dishIds": ["ga-nuong-la-chanh", "unknown"]}
    )


def test_unconfigured_groq_returns_actionable_failure(client, monkeypatch):
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    reply = client.post(
        "/api/v1/chat/messages",
        json={"message": "Gợi ý món"},
        headers=csrf(client),
    )
    assert reply.status_code == 503
    assert reply.headers["X-Error-Code"] == "CHAT_NOT_CONFIGURED"
