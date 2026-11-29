from datetime import UTC, datetime, timedelta
from uuid import uuid4

from fastapi.testclient import TestClient

from app.services.reservations import VENUE_ZONE

BASE = "/api/v1"


def reserve(
    client: TestClient, offset: int, time: str = "18:00", *, guests: int = 10
) -> tuple[dict, dict]:
    session = client.post(f"{BASE}/guest/sessions").json()
    headers = {"X-CSRF-Token": session["csrfToken"], "Idempotency-Key": str(uuid4())}
    day = datetime.now(VENUE_ZONE).date() + timedelta(days=offset)
    response = client.post(
        f"{BASE}/reservations",
        headers=headers,
        json={
            "date": day.isoformat(),
            "time": time,
            "guests": guests,
            "contact": {"name": "Khách kiểm thử", "phone": "0900000000"},
        },
    )
    assert response.status_code == 201, response.text
    return response.json(), {**headers, "Idempotency-Key": str(uuid4())}


def sign_in(client: TestClient, role: str, password: str) -> dict:
    response = client.post(
        f"{BASE}/ops/sessions", json={"username": f"demo-{role}", "password": password}
    )
    assert response.status_code == 201, response.text
    session = client.get(f"{BASE}/ops/sessions/current").json()
    return {"X-CSRF-Token": session["csrfToken"]}


def submit_change(client: TestClient, booking: dict, headers: dict, **change) -> dict:
    response = client.post(
        f"{BASE}/reservations/{booking['id']}/change-requests",
        headers=headers,
        json={"reason": "Đổi kế hoạch", "expectedVersion": booking["version"], **change},
    )
    assert response.status_code == 201, response.text
    return response.json()


def get_queue(client: TestClient, booking: dict) -> dict:
    response = client.get(
        f"{BASE}/ops/reservations", params={"q": booking["id"], "hasPendingChange": True}
    )
    assert response.status_code == 200, response.text
    return response.json()


def test_cancel_releases_table_and_updates_guest_and_manager(client, demo_password):
    booking, guest_headers = reserve(client, 20)
    change = submit_change(client, booking, guest_headers, kind="cancel")
    replay = submit_change(client, booking, guest_headers, kind="cancel")
    assert replay["id"] == change["id"]
    guest_url = f"{BASE}/reservations/{booking['id']}/change-requests"
    assert client.get(guest_url).json()["canRequest"] is False
    with TestClient(client.app) as stranger:
        stranger.post(f"{BASE}/guest/sessions")
        assert stranger.get(guest_url).status_code == 404

    manager_headers = sign_in(client, "manager", demo_password)
    record = get_queue(client, booking)["items"][0]
    decision_url = f"{BASE}/ops/reservations/{record['id']}/change-requests/{change['id']}"
    decision = {"status": "approved", "expectedVersion": 1, "expectedReservationVersion": 1}
    with TestClient(client.app) as employee:
        employee_headers = sign_in(employee, "employee", demo_password)
        assert employee.get(f"{BASE}/ops/reservations?hasPendingChange=true").status_code == 403
        assert (
            employee.patch(decision_url, headers=employee_headers, json=decision).status_code == 403
        )
    assert client.patch(decision_url, json=decision).status_code == 403
    response = client.patch(
        decision_url,
        headers=manager_headers,
        json=decision,
    )
    assert response.status_code == 200, response.text
    assert response.json()["reservation"]["statusReason"] == "GUEST_CANCEL_APPROVED"
    assert client.get(guest_url).json()["items"][0]["status"] == "approved"
    assert get_queue(client, booking)["items"] == []
    slot = client.get(
        f"{BASE}/availability-slots",
        params={"date": booking["date"], "time": "18:00", "guests": 10},
    )
    assert slot.json()["slots"][0]["available"] is True


def test_reschedule_conflict_leaves_old_slot_and_can_be_rejected(client, demo_password):
    booking, guest_headers = reserve(client, 21)
    reserve(client, 21, "20:00")
    change = submit_change(
        client, booking, guest_headers, kind="reschedule", date=booking["date"], time="20:00"
    )
    manager_headers = sign_in(client, "manager", demo_password)
    record = get_queue(client, booking)["items"][0]
    url = f"{BASE}/ops/reservations/{record['id']}/change-requests/{change['id']}"
    conflict = client.patch(
        url,
        headers=manager_headers,
        json={"status": "approved", "expectedVersion": 1, "expectedReservationVersion": 1},
    )
    assert conflict.status_code == 409
    assert conflict.headers["X-Error-Code"] == "CAPACITY_UNAVAILABLE"
    unchanged = client.get(f"{BASE}/ops/reservations/{record['id']}").json()
    assert (unchanged["time"], unchanged["version"]) == ("18:00", 1)
    assert unchanged["tables"] == [{"area": "C", "code": "C02", "state": "held"}]
    response = client.patch(
        url,
        headers=manager_headers,
        json={"status": "rejected", "reason": "Khung mới đã đầy", "expectedVersion": 1},
    )
    assert response.status_code == 200, response.text
    assert response.json()["request"]["decisionReason"] == "Khung mới đã đầy"
    assert get_queue(client, booking)["items"] == []


def test_reschedule_reuses_same_table_for_an_overlapping_new_slot(client, demo_password):
    booking, guest_headers = reserve(client, 22)
    change = submit_change(
        client, booking, guest_headers, kind="reschedule", date=booking["date"], time="18:30"
    )
    manager_headers = sign_in(client, "manager", demo_password)
    record = get_queue(client, booking)["items"][0]
    url = f"{BASE}/ops/reservations/{record['id']}/change-requests/{change['id']}"
    stale = client.patch(
        url,
        headers=manager_headers,
        json={"status": "approved", "expectedVersion": 1, "expectedReservationVersion": 2},
    )
    assert stale.status_code == 409
    assert stale.headers["X-Error-Code"] == "RESERVATION_VERSION_CONFLICT"
    approved = client.patch(
        url,
        headers=manager_headers,
        json={"status": "approved", "expectedVersion": 1, "expectedReservationVersion": 1},
    )
    assert approved.status_code == 200, approved.text
    assert approved.json()["reservation"]["tables"] == [
        {"area": "C", "code": "C02", "state": "held"}
    ]
    saved = client.get(f"{BASE}/reservations/{booking['id']}").json()
    assert (saved["id"], saved["time"], saved["version"]) == (booking["id"], "18:30", 2)


def test_approved_cancel_disables_unpaid_vietqr(client, demo_password, monkeypatch):
    monkeypatch.setenv("VIETQR_BANK", "990000")
    monkeypatch.setenv("VIETQR_ACCOUNT_NUMBER", "000000000")
    monkeypatch.setenv("VIETQR_ACCOUNT_NAME", "Tài khoản kiểm thử")
    booking, guest_headers = reserve(client, 23)
    deposit_url = f"{BASE}/reservations/{booking['id']}/deposits"
    response = client.post(deposit_url, headers=guest_headers)
    assert response.status_code == 201
    deposit = response.json()
    assert deposit["qrImage"]
    change = submit_change(client, booking, guest_headers, kind="cancel")
    manager_headers = sign_in(client, "manager", demo_password)
    record = get_queue(client, booking)["items"][0]
    response = client.patch(
        f"{BASE}/ops/reservations/{record['id']}/change-requests/{change['id']}",
        headers=manager_headers,
        json={"status": "approved", "expectedVersion": 1, "expectedReservationVersion": 1},
    )
    assert response.status_code == 200, response.text
    assert response.json()["reservation"]["deposit"]["status"] == "expired"
    expired = client.get(f"{deposit_url}/{deposit['id']}").json()
    assert (expired["status"], expired["qrImage"], expired["payTo"]) == ("expired", None, None)


def test_approved_reschedule_moves_kitchen_ticket_and_keeps_verified_deposit(
    client, demo_password, monkeypatch
):
    monkeypatch.setenv("VIETQR_BANK", "990000")
    monkeypatch.setenv("VIETQR_ACCOUNT_NUMBER", "000000000")
    monkeypatch.setenv("VIETQR_ACCOUNT_NAME", "Tài khoản kiểm thử")
    booking, guest_headers = reserve(client, 24)
    guest_url = f"{BASE}/reservations/{booking['id']}"
    order = client.put(
        f"{guest_url}/preorders",
        json={"expectedVersion": 1, "items": [{"dishId": "ga-nuong-la-chanh", "quantity": 2}]},
        headers=guest_headers,
    )
    assert order.status_code == 200, order.text
    issued = client.post(f"{guest_url}/deposits", headers=guest_headers)
    assert issued.status_code == 201, issued.text
    deposit = issued.json()
    manager_headers = sign_in(client, "manager", demo_password)
    payment = client.post(
        f"{BASE}/ops/deposits/{deposit['id']}/reconciliations",
        headers={**manager_headers, "Idempotency-Key": str(uuid4())},
        json={
            "decision": "match",
            "expectedVersion": deposit["version"],
            "evidence": {
                "transactionId": str(uuid4()),
                "transferredAt": datetime.now(UTC).isoformat(),
                "transferContent": deposit["reference"],
                "amountReceived": deposit["amountDue"],
            },
        },
    )
    assert payment.status_code == 201, payment.text
    confirmed = client.get(guest_url).json()
    assert (confirmed["status"], confirmed["version"]) == ("confirmed", 3)
    change = submit_change(
        client, confirmed, guest_headers, kind="reschedule", date=booking["date"], time="19:00"
    )
    record = get_queue(client, booking)["items"][0]
    response = client.patch(
        f"{BASE}/ops/reservations/{record['id']}/change-requests/{change['id']}",
        headers=manager_headers,
        json={"status": "approved", "expectedVersion": 1, "expectedReservationVersion": 3},
    )
    assert response.status_code == 200, response.text
    moved = client.get(guest_url).json()
    assert (moved["status"], moved["time"], moved["deposit"]["id"], moved["preorderTotal"]) == (
        "confirmed",
        "19:00",
        deposit["id"],
        658_000,
    )
    assert moved["deposit"]["status"] == "verified"
    kitchen_url = f"{BASE}/ops/kitchen/preparations"
    assert (
        client.get(kitchen_url, params={"date": booking["date"], "time": "18:00"}).json()["tickets"]
        == []
    )
    tickets = client.get(kitchen_url, params={"date": booking["date"], "time": "19:00"}).json()[
        "tickets"
    ]
    assert [(ticket["code"], ticket["items"][0]["quantity"]) for ticket in tickets] == [
        (booking["id"], 2)
    ]
