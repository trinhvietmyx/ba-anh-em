from datetime import datetime, timedelta
from uuid import uuid4

import psycopg
import pytest
from test_booking_changes import BASE, reserve, sign_in
from test_deposits import match_evidence, set_test_payee

from app.services.reservations import VENUE_ZONE


def test_table_catalog_lists_areas_without_tables_and_preserves_login_destination(
    client, demo_password, database_url
):
    with psycopg.connect(database_url) as connection:
        area_id = str(
            connection.execute(
                "INSERT INTO dining_areas (code, name) VALUES (%s, %s) RETURNING id",
                ("TEST-CATALOG", "Khu vực chưa có bàn"),
            ).fetchone()[0]
        )

    table_url = f"{BASE}/ops/dining-tables"
    sign_in(client, "employee", demo_password)
    assert client.get(table_url).status_code == 403

    destination = "/van-hanh/so-do-ban/danh-muc"
    login = client.post(
        f"{BASE}/ops/sessions",
        json={
            "username": "demo-manager",
            "password": demo_password,
            "returnTo": destination,
        },
    )
    assert login.status_code == 201
    response = client.get(table_url)
    assert response.status_code == 200
    data = response.json()
    assert {"id": area_id, "name": "Khu vực chưa có bàn", "isActive": True} in data["areas"]
    assert all(table["areaId"] != area_id for table in data["items"])
    assert login.json()["location"] == destination

    headers = {"X-CSRF-Token": login.json()["csrfToken"]}
    body = {"code": "TEST-CATALOG", "areaId": area_id, "seats": 4}
    created = client.post(table_url, json=body, headers=headers)
    assert created.status_code == 201, created.text
    table = created.json()
    edited = client.patch(
        f"{table_url}/{table['id']}",
        json={**body, "seats": 6, "expectedVersion": table["version"]},
        headers=headers,
    )
    assert edited.status_code == 200, edited.text
    assert edited.json()["seats"] == 6
    assert edited.json()["version"] == table["version"] + 1


def booking_for_staff(client, code):
    response = client.get(f"{BASE}/ops/reservations", params={"q": code})
    assert response.status_code == 200, response.text
    return response.json()["items"][0]


def save_items(client, url, headers, booking, items):
    response = client.put(
        f"{url}/preorders",
        headers={**headers, "Idempotency-Key": str(uuid4())},
        json={"expectedVersion": booking["version"], "items": items},
    )
    assert response.status_code == 200, response.text
    return response.json()["reservation"]


@pytest.mark.parametrize("action", ["remove_items", "cancel_booking", "legacy_remove"])
def test_kitchen_can_see_a_cancelled_preparation(
    client, demo_password, database_url, monkeypatch, action
):
    set_test_payee(monkeypatch)
    day_offset = {"remove_items": 31, "cancel_booking": 32, "legacy_remove": 33}[action]
    guest, guest_headers = reserve(client, day_offset, guests=2)
    url = f"{BASE}/reservations/{guest['code']}"
    items = [{"dishId": "ga-nuong-la-chanh", "quantity": 2}]
    save_items(client, url, guest_headers, guest, items)

    manager_headers = sign_in(client, "manager", demo_password)
    kitchen_url = f"{BASE}/ops/kitchen/preparations"
    params = {"date": guest["date"], "time": guest["time"]}
    assert client.get(kitchen_url, params=params).json()["tickets"] == []

    issued = client.post(f"{url}/deposits", headers=guest_headers)
    assert issued.status_code == 201, issued.text
    deposit = issued.json()
    payment = client.post(
        f"{BASE}/ops/deposits/{deposit['id']}/reconciliations",
        headers={**manager_headers, "Idempotency-Key": str(uuid4())},
        json=match_evidence(deposit),
    )
    assert payment.status_code == 201, payment.text
    booking = booking_for_staff(client, guest["code"])
    released = client.get(kitchen_url, params=params).json()["tickets"]
    assert len(released) == 1 and released[0]["items"][0]["quantity"] == 2
    preparing = client.patch(
        f"{kitchen_url}/{booking['id']}",
        headers=manager_headers,
        json={"expectedVersion": booking["version"], "status": "preparing"},
    )
    assert preparing.status_code == 200, preparing.text
    booking["version"] = preparing.json()["version"]

    if action == "cancel_booking":
        cancelled = client.post(
            f"{BASE}/ops/reservations/{booking['id']}/service-events",
            headers={**manager_headers, "Idempotency-Key": str(uuid4())},
            json={
                "action": "cancel",
                "expectedVersion": booking["version"],
                "note": "Hủy lượt kiểm thử",
            },
        )
        assert cancelled.status_code == 201, cancelled.text
    else:
        emptied = save_items(client, url, guest_headers, booking, [])
        assert emptied["preorderTotal"] == 0
    if action == "legacy_remove":
        # Bản cũ xóa dấu thời điểm chuyển bếp khi giỏ rỗng nhưng còn sự kiện thay đổi.
        with psycopg.connect(database_url) as conn:
            conn.execute(
                """UPDATE preorders SET released_to_kitchen_at = NULL, kitchen_status = 'pending'
                   WHERE reservation_id = %s""",
                (booking["id"],),
            )

    changed = client.get(kitchen_url, params={**params, "changesOnly": True})
    assert changed.status_code == 200, changed.text
    tickets = changed.json()["tickets"]
    assert len(tickets) == 1
    assert (tickets[0]["code"], tickets[0]["kitchenStatus"], tickets[0]["items"]) == (
        guest["code"],
        "cancelled",
        [],
    )
    if action != "cancel_booking":
        assert [(line["before"], line["after"]) for line in tickets[0]["deltas"]] == [(2, 0)]
        save_items(client, url, guest_headers, emptied, items)
        reopened = client.get(kitchen_url, params=params).json()["tickets"][0]
        assert reopened["kitchenStatus"] == "pending"
        assert reopened["items"][0]["quantity"] == 2


@pytest.mark.parametrize(
    ("changes", "error", "offset"),
    [
        ({"isActive": False}, "TABLE_IN_USE", 34),
        ({"seats": 9}, "TABLE_CAPACITY_IN_USE", 35),
    ],
)
def test_table_keeps_its_active_reservation(client, demo_password, changes, error, offset):
    manager_headers = sign_in(client, "manager", demo_password)
    table_url = f"{BASE}/ops/dining-tables"
    tables = client.get(table_url).json()["items"]
    code = f"0-QA-{uuid4().hex[:10].upper()}"
    created = client.post(
        table_url,
        headers=manager_headers,
        json={"code": code, "areaId": tables[0]["areaId"], "seats": 10},
    )
    assert created.status_code == 201, created.text
    table = created.json()
    guest, _ = reserve(client, offset)
    booking = booking_for_staff(client, guest["code"])
    assert [assignment["code"] for assignment in booking["tables"]] == [code]
    data = {key: value for key, value in table.items() if key not in {"id", "version"}}
    data["expectedVersion"] = table["version"]

    update = client.patch(
        f"{table_url}/{table['id']}", headers=manager_headers, json=data | changes
    )
    if update.status_code == 200:
        client.patch(
            f"{table_url}/{table['id']}",
            headers=manager_headers,
            json=data | {"expectedVersion": update.json()["version"]},
        ).raise_for_status()
    assert update.status_code == 409, update.text
    assert update.headers["X-Error-Code"] == error
    floor = client.get(
        f"{BASE}/ops/floorplans", params={"date": guest["date"], "time": guest["time"]}
    ).json()
    assert next(item["state"] for item in floor["tables"] if item["code"] == code) == "held"

    rejected = client.post(
        f"{BASE}/ops/reservations/{booking['id']}/service-events",
        headers={**manager_headers, "Idempotency-Key": str(uuid4())},
        json={
            "action": "reject",
            "expectedVersion": booking["version"],
            "note": "Thử giải phóng bàn",
        },
    )
    assert rejected.status_code == 201, rejected.text
    updated = client.patch(
        f"{table_url}/{table['id']}", headers=manager_headers, json=data | changes
    )
    assert updated.status_code == 200, updated.text
    retired = client.patch(
        f"{table_url}/{table['id']}",
        headers=manager_headers,
        json=data | {"expectedVersion": updated.json()["version"], "isActive": False},
    )
    assert retired.status_code == 200, retired.text


def test_table_use_excludes_retired_tables_but_keeps_their_reservations(
    client, demo_password, database_url
):
    day = datetime.now(VENUE_ZONE).date() - timedelta(days=10)
    start = datetime.combine(day, datetime.min.time(), tzinfo=VENUE_ZONE) + timedelta(hours=11)
    end = start + timedelta(minutes=90)
    with psycopg.connect(database_url) as conn:
        table_id = conn.execute(
            """
            INSERT INTO dining_tables (code, dining_area_id, seats, is_active)
            SELECT %s, id, 4, false FROM dining_areas WHERE is_active ORDER BY id LIMIT 1
            RETURNING id
            """,
            (f"QA-{uuid4().hex[:10].upper()}",),
        ).fetchone()[0]
        booking_id = conn.execute(
            """
            INSERT INTO reservations (
                code, contact_name, contact_phone, guest_count, starts_at, ends_at, source, status
            ) VALUES (%s, 'Khách kiểm thử', '0900000000', 2, %s, %s, 'web', 'completed')
            RETURNING id
            """,
            (f"QA-{uuid4().hex[:10].upper()}", start, end),
        ).fetchone()[0]
        conn.execute(
            """
            INSERT INTO table_allocations (reservation_id, dining_table_id, occupied_during, state)
            VALUES (%s, %s, tstzrange(%s, %s, '[)'), 'committed')
            """,
            (booking_id, table_id, start, end),
        )
    sign_in(client, "manager", demo_password)
    response = client.get(f"{BASE}/ops/reports", params={"from": str(day), "to": str(day)})
    assert response.status_code == 200, response.text
    metrics = {metric["key"]: metric["value"] for metric in response.json()["metrics"]}
    assert metrics["reservations"] == 1
    assert metrics["table_utilization"] == 0

    with psycopg.connect(database_url) as conn:
        conn.execute("UPDATE dining_tables SET is_active = true WHERE id = %s", (table_id,))
    response = client.get(f"{BASE}/ops/reports", params={"from": str(day), "to": str(day)})
    assert response.status_code == 200, response.text
    metrics = {metric["key"]: metric["value"] for metric in response.json()["metrics"]}
    assert 0 < metrics["table_utilization"] <= 1
