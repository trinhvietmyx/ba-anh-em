from datetime import UTC, datetime, timedelta, timezone
from urllib.parse import parse_qs, urlsplit
from uuid import uuid4

import psycopg
from fastapi.testclient import TestClient


def test_vietqr_link_encodes_the_exact_amount_and_reference():
    from app.services.vietqr import payment_link

    result = urlsplit(payment_link("990000", "000000000", "Nguyễn Văn A & B", 200_000, "BAE42"))

    assert (result.scheme, result.hostname) == ("https", "img.vietqr.io")
    assert result.path == "/image/990000-000000000-compact2.svg"
    assert parse_qs(result.query) == {
        "amount": ["200000"],
        "addInfo": ["BAE42"],
        "accountName": ["Nguyễn Văn A & B"],
    }


def test_payment_account_requires_complete_valid_configuration(monkeypatch):
    from app.services.vietqr import configured_payee

    monkeypatch.setenv("VIETQR_BANK", "testbank")
    monkeypatch.setenv("VIETQR_ACCOUNT_NUMBER", "000000000")
    monkeypatch.delenv("VIETQR_ACCOUNT_NAME", raising=False)
    assert configured_payee() is None

    monkeypatch.setenv("VIETQR_ACCOUNT_NAME", "Tài khoản kiểm thử")
    assert configured_payee() == ("testbank", "000000000", "Tài khoản kiểm thử")

    monkeypatch.setenv("VIETQR_ACCOUNT_NUMBER", "NOT-A-NUMBER")
    assert configured_payee() is None


def set_test_payee(monkeypatch) -> None:
    monkeypatch.setenv("VIETQR_BANK", "990000")
    monkeypatch.setenv("VIETQR_ACCOUNT_NUMBER", "000000000")
    monkeypatch.setenv("VIETQR_ACCOUNT_NAME", "Tài khoản kiểm thử")
    monkeypatch.setenv("VIETQR_DEPOSIT_AMOUNT", "200000")


def reserve_table(client) -> tuple[str, str]:
    guest = client.post("/api/v1/guest/sessions")
    assert guest.status_code in {200, 201}
    csrf = guest.json()["csrfToken"]
    tomorrow = datetime.now(timezone(timedelta(hours=7))).date() + timedelta(days=1)
    response = client.post(
        "/api/v1/reservations",
        headers={"X-CSRF-Token": csrf, "Idempotency-Key": str(uuid4())},
        json={
            "date": tomorrow.isoformat(),
            "time": "11:00",
            "guests": 2,
            "contact": {"name": "Khách kiểm thử", "phone": "0900000000"},
        },
    )
    assert response.status_code == 201, response.text
    return response.json()["id"], csrf


def issue_deposit(client, code: str, csrf: str, key: str):
    return client.post(
        f"/api/v1/reservations/{code}/deposits",
        headers={"X-CSRF-Token": csrf, "Idempotency-Key": key},
    )


def staff_headers(client, password: str, key: str) -> dict[str, str]:
    response = client.post(
        "/api/v1/ops/sessions", json={"username": "demo-manager", "password": password}
    )
    assert response.status_code == 201, response.text
    session = client.get("/api/v1/ops/sessions/current").json()
    return {"X-CSRF-Token": session["csrfToken"], "Idempotency-Key": key}


def match_evidence(deposit: dict, *, amount: int = 200_000) -> dict:
    return {
        "decision": "match",
        "expectedVersion": deposit["version"],
        "evidence": {
            "amountReceived": amount,
            "transactionId": str(uuid4()),
            "transferContent": deposit["reference"],
            "transferredAt": datetime.now(UTC).isoformat(),
        },
    }


def test_deposit_requires_configuration_and_cannot_be_read_by_another_guest(client, monkeypatch):
    monkeypatch.delenv("VIETQR_ACCOUNT_NUMBER", raising=False)
    code, csrf = reserve_table(client)
    key = str(uuid4())
    blocked = issue_deposit(client, code, csrf, key)
    assert blocked.status_code == 503
    assert blocked.headers["X-Error-Code"] == "PAYMENT_UNCONFIGURED"

    set_test_payee(monkeypatch)
    issued = issue_deposit(client, code, csrf, key)
    assert issued.status_code == 201, issued.text
    deposit = issued.json()
    assert deposit["amountDue"] == 200_000
    assert deposit["payTo"]["accountNumber"] == "000000000"
    assert issue_deposit(client, code, csrf, key).json()["id"] == deposit["id"]

    with TestClient(client.app) as other_guest:
        assert other_guest.post("/api/v1/guest/sessions").status_code in {200, 201}
        status = other_guest.get(f"/api/v1/reservations/{code}/deposits/{deposit['id']}")
        assert status.status_code == 404


def test_wrong_amount_then_correct_reconciliation_confirms_once(client, demo_password, monkeypatch):
    set_test_payee(monkeypatch)
    code, csrf = reserve_table(client)
    issued = issue_deposit(client, code, csrf, str(uuid4()))
    assert issued.status_code == 201, issued.text
    deposit = issued.json()
    headers = staff_headers(client, demo_password, str(uuid4()))
    detail = f"/api/v1/ops/deposits/{deposit['id']}"
    action = f"{detail}/reconciliations"

    wrong = client.post(action, headers=headers, json=match_evidence(deposit, amount=199_999))
    assert wrong.status_code == 409
    assert client.get(detail, headers=headers).status_code == 404
    assert client.get(f"/api/v1/reservations/{code}").json()["status"] == "pending"

    payload = match_evidence(deposit)
    response = client.post(action, headers=headers, json=payload)
    assert response.status_code == 201, response.text
    assert response.json()["status"] == "verified"
    replay = client.post(action, headers=headers, json=payload)
    assert replay.status_code == 201
    assert len(replay.json()["history"]) == 1
    assert client.get(detail, headers=headers).json()["status"] == "verified"
    assert client.get(f"/api/v1/reservations/{code}").json()["status"] == "confirmed"


def test_late_reconciliation_preserves_a_reallocated_table(
    client, demo_password, database_url, monkeypatch
):
    set_test_payee(monkeypatch)
    code, csrf = reserve_table(client)
    issued = issue_deposit(client, code, csrf, str(uuid4()))
    assert issued.status_code == 201, issued.text
    deposit = issued.json()

    with psycopg.connect(database_url) as conn:
        original = conn.execute(
            "SELECT r.id, a.dining_table_id FROM reservations r JOIN table_allocations a "
            "ON a.reservation_id = r.id WHERE r.code = %s",
            (code,),
        ).fetchone()
        conn.execute("UPDATE dining_tables SET is_active = false WHERE id <> %s", (original[1],))
        conn.execute(
            "UPDATE reservations SET hold_until = now() - interval '1 minute' WHERE id = %s",
            (original[0],),
        )
        conn.execute(
            "UPDATE deposit_requests SET expires_at = now() - interval '1 minute', "
            "created_at = now() - interval '5 minutes' WHERE id = %s",
            (deposit["id"],),
        )

    replacement, _ = reserve_table(client)
    headers = staff_headers(client, demo_password, str(uuid4()))
    response = client.post(
        f"/api/v1/ops/deposits/{deposit['id']}/reconciliations",
        headers=headers,
        json=match_evidence(deposit),
    )
    assert response.status_code == 201, response.text
    assert response.json()["statusReason"] == "LATE_TRANSFER"
    assert response.json()["status"] == "exception"

    with psycopg.connect(database_url) as conn:
        allocations = conn.execute(
            "SELECT r.code, a.state FROM table_allocations a JOIN reservations r "
            "ON r.id = a.reservation_id WHERE a.dining_table_id = %s",
            (original[1],),
        ).fetchall()
    assert dict(allocations) == {code: "released", replacement: "held"}
