from secrets import token_hex

from fastapi.testclient import TestClient


def test_swagger_lists_the_public_menu():
    from app.main import app

    with TestClient(app) as client:
        response = client.get("/openapi.json")

    assert response.status_code == 200
    assert "get" in response.json()["paths"]["/api/v1/menu-items"]


def test_account_validation_omits_submitted_password(client):
    submitted = token_hex(3)
    response = client.post(
        "/api/v1/customers",
        json={"username": "test-customer", "displayName": "Khách thử", "password": submitted},
    )
    assert response.status_code == 422
    assert submitted not in response.text
    assert response.json()["detail"][0]["loc"] == ["body", "password"]


def test_seed_populates_visible_menu(client):
    response = client.get("/api/v1/menu-items")
    assert response.status_code == 200
    dishes = response.json()["items"]
    assert len(dishes) >= 50
    assert len({dish["category"] for dish in dishes}) >= 5
    featured = next(dish for dish in dishes if dish["id"] == "ga-nuong-la-chanh")
    assert featured["price"] == 329000


def test_staff_role_uses_database_and_writes_require_csrf(client, demo_password):
    response = client.post(
        "/api/v1/ops/sessions",
        json={"username": "demo-employee", "password": demo_password, "role": "admin"},
    )
    assert response.status_code == 201
    session = client.get("/api/v1/ops/sessions/current").json()
    assert session["displayRole"] == "employee"
    assert "menu.write" not in session["permissions"]
    assert client.get("/api/v1/ops/staff-accounts").status_code == 403
    assert client.delete("/api/v1/ops/sessions/current").status_code == 403

    logout = client.delete(
        "/api/v1/ops/sessions/current", headers={"X-CSRF-Token": session["csrfToken"]}
    )
    assert logout.status_code == 204
    assert client.get("/api/v1/ops/sessions/current").status_code == 401


def test_staff_role_change_updates_open_session_and_requires_admin(client, demo_password):
    base = "/api/v1/ops"
    admin = client.post(
        f"{base}/sessions", json={"username": "demo-admin", "password": demo_password}
    ).json()
    headers = {"X-CSRF-Token": admin["csrfToken"]}
    denied = client.patch(
        f"{base}/staff-accounts/{admin['user']['id']}",
        json={"role": "employee"},
        headers=headers,
    )
    assert denied.status_code == 409

    username = f"test-role-{token_hex(4)}"
    issued = client.post(
        f"{base}/staff-accounts",
        json={"username": username, "displayName": "Test", "password": demo_password},
        headers=headers,
    )
    assert issued.status_code == 201
    endpoint = f"{base}/staff-accounts/{issued.json()['id']}"

    with TestClient(client.app) as employee:
        login = employee.post(
            f"{base}/sessions", json={"username": username, "password": demo_password}
        )
        assert login.status_code == 201
        own_headers = {"X-CSRF-Token": login.json()["csrfToken"]}
        assert (
            employee.patch(endpoint, json={"role": "admin"}, headers=own_headers).status_code == 403
        )

        changed = client.patch(endpoint, json={"role": "kitchen"}, headers=headers)
        assert changed.status_code == 200
        assert changed.json()["status"] == "active"
        session = employee.get(f"{base}/sessions/current").json()
        assert session["role"] == "kitchen"
        assert session["permissions"] == ["kitchen.read", "kitchen.update"]
