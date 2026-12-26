import json
from datetime import date, timedelta
from uuid import uuid4

import httpx
import pytest


def csrf(client):
    return {"X-CSRF-Token": client.post("/api/v1/guest/sessions").json()["csrfToken"]}


def set_provider(monkeypatch, provider):
    from app.services import chat

    monkeypatch.setenv("GROQ_API_KEY", uuid4().hex)
    monkeypatch.setenv("GROQ_MODEL", "test-model")
    monkeypatch.setattr(chat.httpx, "post", provider)


def test_chat_context_is_bound_to_its_session_and_used_to_book(client, monkeypatch):
    def rate_limited(url, **kwargs):
        return httpx.Response(429, request=httpx.Request("POST", url))

    set_provider(monkeypatch, rate_limited)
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


@pytest.mark.parametrize("status", [429, 503])
def test_chat_searches_menu_and_keeps_context_when_groq_is_unavailable(client, monkeypatch, status):
    def unavailable(url, **kwargs):
        return httpx.Response(status, request=httpx.Request("POST", url))

    set_provider(monkeypatch, unavailable)
    headers = csrf(client)
    url = "/api/v1/chat/messages"
    reply = client.post(url, json={"message": "Gà nướng lá chanh bao nhiêu tiền?"}, headers=headers)
    assert reply.status_code == 201, reply.text
    first = reply.json()
    assert [item["id"] for item in first["dishes"]] == ["ga-nuong-la-chanh"]
    assert "329.000" in first["text"]

    follow_up = client.post(
        url,
        json={"message": "Món đầu tiên là món gì?", "menuContext": first["menuContext"]},
        headers=headers,
    )
    assert follow_up.status_code == 201, follow_up.text
    assert "Gà nướng lá chanh" in follow_up.json()["text"]

    missing = client.post(url, json={"message": "Thực đơn có pizza không?"}, headers=headers)
    assert missing.status_code == 201, missing.text
    assert missing.json()["dishes"] == []


def test_chat_returns_catalog_matches_if_groq_hits_limit_during_final_reply(client, monkeypatch):
    def provider(url, *, json, **kwargs):
        request = httpx.Request("POST", url)
        if json["tool_choice"] == "none":
            return httpx.Response(429, request=request)
        message = {
            "tool_calls": [
                {
                    "id": "call_menu",
                    "type": "function",
                    "function": {"name": "search_menu", "arguments": '{"query":"gà"}'},
                }
            ]
        }
        return httpx.Response(200, request=request, json={"choices": [{"message": message}]})

    set_provider(monkeypatch, provider)
    reply = client.post(
        "/api/v1/chat/messages", json={"message": "Có món gà nào?"}, headers=csrf(client)
    )
    assert reply.status_code == 201, reply.text
    result = reply.json()
    assert result["toolCalls"] == ["search_menu"]
    assert result["dishes"] and all(item["available"] for item in result["dishes"])


def test_chat_uses_only_published_menu_and_redacts_contact(client, monkeypatch):
    def complete(url, *, json, **kwargs):
        assert url == "https://api.groq.com/openai/v1/chat/completions"
        assert "0900000000" not in str(json)
        return httpx.Response(
            200,
            request=httpx.Request("POST", url),
            json={"choices": [{"message": {"content": reply_payload()}}]},
        )

    set_provider(monkeypatch, complete)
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


def test_chat_dish_count_query_uses_groq_and_excludes_king_oyster_mushroom(client, monkeypatch):
    seen_tool_ids = []

    def provider(url, **kwargs):
        body = kwargs["json"]
        request = httpx.Request("POST", url)
        if body["tool_choice"] == "none":
            tool_payload = json.loads(body["messages"][-1]["content"])
            seen_tool_ids.extend(item["id"] for item in tool_payload)
            return httpx.Response(
                200,
                request=request,
                json={
                    "choices": [
                        {
                            "message": {
                                "content": json.dumps(
                                    {
                                        "text": "Gợi ý 2 món gà dưới 400.000 đồng.",
                                        "dishIds": ["ga-nuong-la-chanh", "ga-hap-hanh-gung"],
                                    }
                                )
                            }
                        }
                    ]
                },
            )
        message = {
            "tool_calls": [
                {
                    "id": "call_ga",
                    "type": "function",
                    "function": {
                        "name": "search_menu",
                        "arguments": '{"query":"gà","max_price":400000}',
                    },
                }
            ]
        }
        return httpx.Response(200, request=request, json={"choices": [{"message": message}]})

    set_provider(monkeypatch, provider)
    reply = client.post(
        "/api/v1/chat/messages",
        json={"message": "Gợi ý 2 món gà có trong thực đơn dưới 400.000 đồng."},
        headers=csrf(client),
    )
    assert reply.status_code == 201, reply.text
    result = reply.json()
    assert result["toolCalls"] == ["search_menu"]
    assert "nam-dui-ga-xao-sa-ot" not in seen_tool_ids
    assert len(result["dishes"]) == 2
    assert all("gà" in dish["name"].lower() for dish in result["dishes"])


def test_chat_fallback_respects_dish_count_and_ingredient_when_groq_limited(client, monkeypatch):
    def rate_limited(url, **kwargs):
        return httpx.Response(429, request=httpx.Request("POST", url))

    set_provider(monkeypatch, rate_limited)
    reply = client.post(
        "/api/v1/chat/messages",
        json={"message": "Gợi ý 2 món gà có trong thực đơn dưới 400.000 đồng."},
        headers=csrf(client),
    )
    assert reply.status_code == 201, reply.text
    dishes = reply.json()["dishes"]
    ids = [item["id"] for item in dishes]
    assert len(dishes) == 2
    assert "nam-dui-ga-xao-sa-ot" not in ids
    assert "dau-hu-chien-sa" not in ids
    assert all(item["price"] <= 400_000 and "gà" in item["name"].lower() for item in dishes)


def test_unconfigured_groq_returns_actionable_failure(client, monkeypatch):
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    reply = client.post(
        "/api/v1/chat/messages",
        json={"message": "Gợi ý món"},
        headers=csrf(client),
    )
    assert reply.status_code == 503
    assert reply.headers["X-Error-Code"] == "CHAT_NOT_CONFIGURED"
