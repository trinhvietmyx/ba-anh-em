from datetime import date, datetime, timedelta
from uuid import uuid4

import httpx
import psycopg
import pytest
from fastapi.testclient import TestClient

PREFIX = "/api/v1"


def guest_headers(client):
    response = client.post(f"{PREFIX}/guest/sessions")
    assert response.status_code == 201
    return {"X-CSRF-Token": response.json()["csrfToken"], "Idempotency-Key": uuid4().hex}


def staff_headers(client, demo_password, role="manager"):
    response = client.post(
        f"{PREFIX}/ops/sessions",
        json={"username": f"demo-{role}", "password": demo_password},
    )
    assert response.status_code == 201
    return {"X-CSRF-Token": response.json()["csrfToken"]}


def test_event_approval_allocates_group_capacity_and_is_private(client, demo_password):
    day = str(date.today() + timedelta(days=28))
    payload = {
        "date": day,
        "time": "18:00",
        "guests": 100,
        "occasion": "Sinh nhật",
        "name": "Khách mẫu",
        "phone": "0900000000",
    }
    headers = guest_headers(client)
    request = client.post(f"{PREFIX}/event-requests", headers=headers, json=payload)
    assert request.status_code == 201, request.text
    item = request.json()
    assert item["status"] == "pending"
    session = client.post(f"{PREFIX}/guest/sessions").json()
    assert datetime.fromisoformat(session["expiresAt"]).date() >= date.fromisoformat(day)
    replay = client.post(f"{PREFIX}/event-requests", headers=headers, json=payload)
    assert replay.json()["id"] == item["id"]
    with TestClient(client.app) as other:
        other_headers = guest_headers(other)
        assert other.get(f"{PREFIX}/event-requests").json()["items"] == []
        second = other.post(f"{PREFIX}/event-requests", json=payload, headers=other_headers).json()
        staff_headers(other, demo_password, "employee")
        assert other.get(f"{PREFIX}/ops/event-requests").status_code == 403
    manager = staff_headers(client, demo_password)
    url = f"{PREFIX}/ops/event-requests"
    accepted = client.patch(
        f"{url}/{item['id']}",
        headers=manager,
        json={"status": "accepted", "expectedVersion": 1},
    )
    assert accepted.status_code == 200, accepted.text
    booking_code = accepted.json()["reservationCode"]
    assert (
        booking_code and client.get(f"{PREFIX}/reservations/{booking_code}").json()["guests"] == 100
    )
    conflict = client.patch(
        f"{url}/{second['id']}",
        headers=manager,
        json={"status": "accepted", "expectedVersion": 1},
    )
    assert conflict.status_code == 409
    assert conflict.headers["X-Error-Code"] == "EVENT_CAPACITY_UNAVAILABLE"

    booking = client.get(f"{PREFIX}/reservations/{booking_code}").json()
    next_day = str(date.fromisoformat(day) + timedelta(days=1))
    change = client.post(
        f"{PREFIX}/reservations/{booking_code}/change-requests",
        headers=headers,
        json={
            "kind": "reschedule",
            "expectedVersion": booking["version"],
            "date": next_day,
            "time": "18:00",
            "reason": "Đổi ngày tiệc",
        },
    ).json()
    ops_booking = client.get(f"{PREFIX}/ops/reservations", params={"q": booking_code}).json()[
        "items"
    ][0]
    updated = client.patch(
        f"{PREFIX}/ops/reservations/{ops_booking['id']}/change-requests/{change['id']}",
        headers=manager,
        json={
            "status": "approved",
            "expectedVersion": change["version"],
            "expectedReservationVersion": booking["version"],
        },
    )
    assert updated.status_code == 200, updated.text
    assert len(updated.json()["reservation"]["tables"]) > 1
    assert client.get(f"{PREFIX}/event-requests").json()["items"][0]["date"] == next_day


def test_review_is_owner_only_one_per_completed_meal_and_hidden_until_moderated(
    client, database_url, demo_password
):
    headers = guest_headers(client)
    booking = client.post(
        f"{PREFIX}/reservations",
        headers=headers,
        json={
            "date": str(date.today() + timedelta(days=30)),
            "time": "18:00",
            "guests": 2,
            "contact": {"name": "Khách nội bộ", "phone": "0900000000"},
        },
    ).json()["id"]
    url = f"{PREFIX}/reservations/{booking}/reviews"
    session = client.post(f"{PREFIX}/guest/sessions").json()
    assert datetime.fromisoformat(session["expiresAt"]).date() > date.today() + timedelta(days=30)
    body = {"rating": 5, "comment": "Món ngon, phục vụ tốt."}
    assert client.post(url, headers=headers, json=body).status_code == 409
    with psycopg.connect(database_url) as db:
        db.execute("UPDATE reservations SET status = 'completed' WHERE code = %s", (booking,))
    with TestClient(client.app) as other:
        assert other.post(url, headers=guest_headers(other), json=body).status_code == 404
    request = client.post(url, headers=headers, json=body)
    assert request.status_code == 201, request.text
    assert client.post(url, headers=headers, json=body).status_code == 409
    assert client.get(f"{PREFIX}/reviews").json()["items"] == []
    review_id = request.json()["id"]
    manager = staff_headers(client, demo_password)
    moderated = client.patch(
        f"{PREFIX}/ops/reviews/{review_id}",
        headers=manager,
        json={"status": "published", "expectedVersion": 1},
    )
    assert moderated.status_code == 200, moderated.text
    [review] = client.get(f"{PREFIX}/reviews").json()["items"]
    assert (review["rating"], review["comment"]) == (5, body["comment"])
    assert "reservationCode" not in review and "Khách nội bộ" not in str(review)


def test_groq_executes_catalog_tool_then_uses_its_result(client, monkeypatch):
    from app.services import chat

    calls = []

    def provider(url, *, json, **kwargs):
        calls.append(json)
        if len(calls) == 1:
            assert json["tool_choice"] == "auto"
            assert "0900000000" not in str(json)
            message = {
                "tool_calls": [
                    {
                        "id": "call_menu",
                        "type": "function",
                        "function": {
                            "name": "search_menu",
                            "arguments": '{"query":"gà","max_price":400000}',
                        },
                    }
                ]
            }
        else:
            assert json["messages"][-1]["role"] == "tool"
            assert "ga-nuong-la-chanh" in json["messages"][-1]["content"]
            message = {"content": '{"text":"Mời bạn thử món gà.","dishIds":["ga-nuong-la-chanh"]}'}
        return httpx.Response(
            200, request=httpx.Request("POST", url), json={"choices": [{"message": message}]}
        )

    monkeypatch.setenv("GROQ_API_KEY", uuid4().hex)
    monkeypatch.setenv("GROQ_MODEL", "fixture-model")
    monkeypatch.setattr(chat.httpx, "post", provider)
    result = client.post(
        f"{PREFIX}/chat/messages",
        headers=guest_headers(client),
        json={"message": "Tìm món gà, số điện thoại 0900000000"},
    )
    assert result.status_code == 201, result.text
    assert result.json()["toolCalls"] == ["search_menu"]
    assert [dish["id"] for dish in result.json()["dishes"]] == ["ga-nuong-la-chanh"]


@pytest.mark.parametrize(
    ("question", "price", "dish_ids"),
    [
        ("món gì rẻ nhất", 19000, {"bun-tuoi", "com-trang"}),
        ("món rẻ nhất", 19000, {"bun-tuoi", "com-trang"}),
        ("mon nao re nhat?", 19000, {"bun-tuoi", "com-trang"}),
        ("món đắt nhất", 389000, {"lau-bo-sa-te", "lau-rieu-cua-bap-bo"}),
        ("món nào mắc nhất?", 389000, {"lau-bo-sa-te", "lau-rieu-cua-bap-bo"}),
        ("mon co gia cao nhat trong thuc don?", 389000, {"lau-bo-sa-te", "lau-rieu-cua-bap-bo"}),
    ],
)
def test_chat_finds_price_extremes_across_the_available_menu(
    client, monkeypatch, question, price, dish_ids
):
    from app.services import chat

    def provider(messages, tools):
        return {
            "tool_calls": [
                {
                    "id": "call_menu",
                    "type": "function",
                    "function": {
                        "name": "search_menu",
                        "arguments": '{"query":"món gì rẻ nhất"}',
                    },
                }
            ]
        }

    monkeypatch.setattr(chat, "groq_message", provider)
    response = client.post(
        f"{PREFIX}/chat/messages",
        headers=guest_headers(client),
        json={"message": question},
    )

    assert response.status_code == 201, response.text
    result = response.json()
    assert {dish["id"] for dish in result["dishes"]} == dish_ids
    assert {dish["price"] for dish in result["dishes"]} == {price}
    assert f"{price:,}".replace(",", ".") in result["text"]


def test_chat_plans_for_a_group_then_understands_budget_and_previous_dishes(client, monkeypatch):
    from app.services import chat

    def provider(messages, tools, **kwargs):
        return {
            "tool_calls": [
                {
                    "id": "call_menu",
                    "type": "function",
                    "function": {
                        "name": "search_menu",
                        "arguments": '{"query":"cho 4 người"}',
                    },
                }
            ]
        }

    monkeypatch.setattr(chat, "groq_message", provider)
    headers = guest_headers(client)
    url = f"{PREFIX}/chat/messages"
    initial = client.post(url, headers=headers, json={"message": "Gợi ý món cho 4 người"})
    assert initial.status_code == 201, initial.text
    first = initial.json()
    assert len({dish["category"] for dish in first["dishes"]}) >= 3
    assert first["menuContext"]["party"] == {"min": 4, "max": 4}

    adjusted = client.post(
        url,
        headers=headers,
        json={"message": "ngân sách 500k thôi", "menuContext": first["menuContext"]},
    )
    assert adjusted.status_code == 201, adjusted.text
    second = adjusted.json()
    assert second["menuContext"]["party"] == {"min": 4, "max": 4}
    assert second["menuContext"]["maxPrice"] == 500000
    assert 0 < sum(dish["price"] for dish in second["dishes"]) <= 500000
    assert all(dish["available"] for dish in second["dishes"])

    prior = {dish["id"]: dish["price"] for dish in second["dishes"]}
    for question, select_price in [
        ("Món nào trong số đó rẻ nhất?", min),
        ("Món nào trong số đó đắt nhất?", max),
    ]:
        followed = client.post(
            url, headers=headers, json={"message": question, "menuContext": second["menuContext"]}
        )
        assert followed.status_code == 201, followed.text
        expected_price = select_price(prior.values())
        assert {dish["id"] for dish in followed.json()["dishes"]} == {
            dish_id for dish_id, price in prior.items() if price == expected_price
        }


def test_groq_booking_tool_prepares_only_and_confirmation_checks_owner(
    client, database_url, monkeypatch
):
    from app.services import chat

    draft = {"date": str(date.today() + timedelta(days=33)), "time": "17:00", "guests": 2}

    def provider(url, **kwargs):
        import json

        tools = [entry["function"]["name"] for entry in kwargs["json"]["tools"]]
        assert "create_reservation" not in tools
        message = {
            "tool_calls": [
                {
                    "id": "call_booking",
                    "type": "function",
                    "function": {
                        "name": "prepare_booking",
                        "arguments": json.dumps(draft),
                    },
                }
            ]
        }
        return httpx.Response(
            200,
            request=httpx.Request("POST", url),
            json={"choices": [{"message": message}]},
        )

    monkeypatch.setenv("GROQ_API_KEY", uuid4().hex)
    monkeypatch.setenv("GROQ_MODEL", "fixture-model")
    monkeypatch.setattr(chat.httpx, "post", provider)
    guest = guest_headers(client)
    reply = client.post(
        f"{PREFIX}/chat/messages",
        json={"message": "Đặt bàn", "draft": draft},
        headers=guest,
    )
    assert reply.status_code == 201, reply.text
    assert reply.json()["toolCalls"] == ["prepare_booking"]
    assert reply.json()["draft"] == draft
    with psycopg.connect(database_url) as db:
        assert db.execute(
            "SELECT reservation_id FROM chat_sessions WHERE id = %s",
            (reply.json()["chatContext"],),
        ).fetchone() == (None,)
    body = {
        **draft,
        "chatContext": reply.json()["chatContext"],
        "contact": {"name": "Khách thử", "phone": "0900000000"},
    }
    with TestClient(client.app) as other:
        assert (
            other.post(
                f"{PREFIX}/reservations", headers=guest_headers(other), json=body
            ).status_code
            == 409
        )
    booking = client.post(f"{PREFIX}/reservations", json=body, headers=guest)
    assert booking.status_code == 201, booking.text
    assert booking.json()["source"] == "chat"
