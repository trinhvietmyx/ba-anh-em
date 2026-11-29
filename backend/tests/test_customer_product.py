from datetime import datetime, timedelta
from uuid import uuid4

from fastapi.testclient import TestClient
from test_advanced import guest_headers, staff_headers
from test_booking_changes import BASE, reserve

from app.services.reservations import VENUE_ZONE


def create_customer(client, password):
    credentials = {"username": "qa-" + uuid4().hex, "password": password}
    response = client.post(f"{BASE}/customers", json={**credentials, "displayName": "Khách thử"})
    assert response.status_code == 201, response.text
    return credentials


def sign_in_customer(client, credentials):
    response = client.post(f"{BASE}/customer/sessions", json=credentials)
    assert response.status_code == 201, response.text
    return {"X-CSRF-Token": response.json()["csrfToken"]}


def test_customer_history_uses_current_grants_and_durable_account_ownership(client, demo_password):
    history = f"{BASE}/customer/reservations"
    guest_booking, _ = reserve(client, 16, guests=2)
    assert client.get(history).status_code == 401
    credentials = create_customer(client, demo_password)
    customer = sign_in_customer(client, credentials)
    first, _ = reserve(client, 17, guests=2)
    second, _ = reserve(client, 18, guests=2)

    current = client.get(history, params={"limit": 1})
    assert current.status_code == 200, current.text
    assert [item["code"] for item in current.json()["items"]] == [second["code"]]
    cursor = current.json()["nextCursor"]
    assert cursor
    rest = client.get(history, params={"cursor": cursor}).json()
    assert [item["code"] for item in rest["items"]] == [first["code"], guest_booking["code"]]
    assert all(not item["tables"] and "contact" not in item for item in rest["items"])

    with TestClient(client.app) as another_browser:
        sign_in_customer(another_browser, credentials)
        previously_owned = another_browser.get(history).json()["items"]
        assert [item["code"] for item in previously_owned] == [second["code"], first["code"]]
        assert another_browser.get(f"{BASE}/reservations/{first['code']}").status_code == 200
        assert (
            another_browser.get(f"{BASE}/reservations/{guest_booking['code']}").status_code == 404
        )

    with TestClient(client.app) as stranger:
        sign_in_customer(stranger, create_customer(stranger, demo_password))
        assert stranger.get(history).json()["items"] == []
        assert stranger.get(history, params={"cursor": cursor}).json()["items"] == []
        assert stranger.get(f"{BASE}/reservations/{first['code']}").status_code == 404

    assert client.delete(f"{BASE}/customer/sessions/current").status_code == 403
    assert client.delete(f"{BASE}/customer/sessions/current", headers=customer).status_code == 204
    assert client.get(history).status_code == 401


def test_customer_password_change_uses_customer_session_with_staff_cookie(client, demo_password):
    credentials = create_customer(client, demo_password)
    customer = sign_in_customer(client, credentials)
    staff = staff_headers(client, demo_password)
    new_password = uuid4().hex
    url = f"{BASE}/customer/passwords"
    body = {"currentPassword": demo_password, "newPassword": new_password}
    with TestClient(client.app) as another_browser:
        sign_in_customer(another_browser, credentials)
        assert client.patch(url, headers=staff, json=body).status_code == 403
        changed = client.patch(url, headers=customer, json=body)
        assert changed.status_code == 204, changed.text
        assert another_browser.get(f"{BASE}/customer/sessions/current").status_code == 401

    assert client.get(f"{BASE}/ops/sessions/current").status_code == 200
    assert client.post(f"{BASE}/customer/sessions", json=credentials).status_code == 401
    sign_in_customer(client, {**credentials, "password": new_password})


def test_event_group_allocation_checks_total_capacity_and_keeps_old_tables_on_conflict(
    client, demo_password
):
    day = str(datetime.now(VENUE_ZONE).date() + timedelta(days=40))
    event = client.post(
        f"{BASE}/event-requests",
        headers=guest_headers(client),
        json={
            "date": day,
            "time": "18:00",
            "guests": 12,
            "occasion": "Tiệc thử xếp bàn",
            "name": "Khách thử",
            "phone": "0900000000",
        },
    )
    assert event.status_code == 201, event.text
    staff = staff_headers(client, demo_password)
    accepted = client.patch(
        f"{BASE}/ops/event-requests/{event.json()['id']}",
        headers=staff,
        json={"status": "accepted", "expectedVersion": 1},
    )
    assert accepted.status_code == 200, accepted.text
    other, _ = reserve(client, 40, guests=2)
    floor_url = f"{BASE}/ops/floorplans"
    filters = {"date": day, "time": "18:00"}
    floor = client.get(floor_url, params=filters).json()
    item = next(r for r in floor["reservations"] if r["code"] == accepted.json()["reservationCode"])
    occupied = next(r for r in floor["reservations"] if r["code"] == other["code"])
    free = sorted(
        (t for t in floor["tables"] if t["state"] == "available"),
        key=lambda t: -t["seats"],
    )
    picked = free[:3]
    assert sum(t["seats"] for t in picked) >= 12
    codes = [t["code"] for t in picked]
    path = f"{BASE}/ops/reservations"

    def allocate(booking, table_codes):
        return client.put(
            f"{path}/{booking['id']}/allocations",
            headers={**staff, "Idempotency-Key": uuid4().hex},
            json={"tableCodes": table_codes, "expectedVersion": booking["version"]},
        )

    moved = allocate(item, codes)
    assert moved.status_code == 200, moved.text
    assert item["allowsMultipleTables"] is True
    assert occupied["allowsMultipleTables"] is False
    assert {t["code"] for t in moved.json()["tables"]} == set(codes)
    blocked = allocate(moved.json(), [*codes, occupied["tables"][0]["code"]])
    assert (blocked.status_code, blocked.headers["X-Error-Code"]) == (409, "CAPACITY_UNAVAILABLE")
    too_small = allocate(moved.json(), codes[:1])
    assert (too_small.status_code, too_small.headers["X-Error-Code"]) == (
        409,
        "CAPACITY_UNAVAILABLE",
    )
    duplicated = allocate(moved.json(), [*codes, codes[0]])
    assert (duplicated.status_code, duplicated.headers["X-Error-Code"]) == (422, "DUPLICATE_TABLE")
    basic = allocate(occupied, codes)
    assert (basic.status_code, basic.headers["X-Error-Code"]) == (422, "SINGLE_TABLE_REQUIRED")
    current = client.get(f"{path}/{item['id']}").json()
    assert current["tables"] == moved.json()["tables"]
    assert current["version"] == moved.json()["version"]
