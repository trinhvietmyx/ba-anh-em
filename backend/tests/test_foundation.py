from secrets import token_hex

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.schemas.auth import AccountInput
from app.schemas.catalog import CategoryInput, MenuInput
from app.services import auth as auth_service
from app.services import catalog as catalog_service


def test_check_origin_pairs_loopback_aliases_without_weakening_production(monkeypatch):
    from starlette.requests import Request

    def make_request(origin: str) -> Request:
        return Request(
            {"type": "http", "headers": [(b"origin", origin.encode("utf-8"))]}
        )

    monkeypatch.setenv("APP_ORIGIN", "http://127.0.0.1:5173")
    auth_service.check_origin(make_request("http://127.0.0.1:5173"))
    auth_service.check_origin(make_request("http://localhost:5173"))
    for bad in ("http://evil.example", "http://localhost:9999"):
        with pytest.raises(HTTPException) as exc:
            auth_service.check_origin(make_request(bad))
        assert exc.value.status_code == 403

    monkeypatch.setenv("APP_ORIGIN", "https://ba-anh-em-hutech-demo.vercel.app")
    auth_service.check_origin(make_request("https://ba-anh-em-hutech-demo.vercel.app"))
    with pytest.raises(HTTPException) as exc:
        auth_service.check_origin(make_request("http://localhost:5173"))
    assert exc.value.status_code == 403


def test_category_input_enforces_database_name_limit():
    valid = CategoryInput(name="A" * 80, slug="danh-muc-hop-le")
    assert len(valid.name) == 80
    with pytest.raises(ValidationError):
        CategoryInput(name="A" * 81, slug="danh-muc-qua-dai")


def test_account_input_normalizes_and_validates_email():
    password = token_hex(12)
    blank = AccountInput(
        username="user.one", displayName="Khách hàng", password=password, email="   "
    )
    assert blank.email is None

    valid = AccountInput(
        username="user.two",
        displayName="Khách hàng",
        password=password,
        email="  Test@Example.COM ",
    )
    assert valid.email == "test@example.com"

    with pytest.raises(ValidationError):
        AccountInput(
            username="user.three",
            displayName="Khách hàng",
            password=password,
            email="not-an-email",
        )


def test_staff_location_preserves_detail_paths_and_respects_role():
    detail = "/van-hanh/dat-cho/12345678-1234-1234-1234-123456789abc?from=list"
    changes = "/van-hanh/dat-cho/12345678-1234-1234-1234-123456789abc/doi-huy"
    assert auth_service.staff_location(detail, "employee") == detail
    assert auth_service.staff_location(changes, "manager") == changes
    assert auth_service.staff_location(changes, "employee") == "/van-hanh/dat-cho"
    assert auth_service.staff_location("/van-hanh/dat-cho", "kitchen") == "/van-hanh/chuan-bi-bep"
    assert (
        auth_service.staff_location("/van-hanh/chuan-bi-bep?date=2026-12-25", "kitchen")
        == "/van-hanh/chuan-bi-bep?date=2026-12-25"
    )
    assert auth_service.staff_location("/van-hanh/../admin", "admin") == "/van-hanh/dat-cho"


def test_save_menu_rejects_image_path_traversal(monkeypatch):
    monkeypatch.setattr(catalog_service.catalog, "resolve_category", lambda *_args: {"id": "cat-1"})
    item = MenuInput(
        name="Món thử",
        category="Khai vị",
        image="/images/../secrets.png",
        price=50000,
        available=True,
        published=True,
    )
    with pytest.raises(HTTPException) as failure:
        catalog_service.save_menu(None, item)  # type: ignore[arg-type]
    assert failure.value.status_code == 422
    assert failure.value.headers == {"X-Error-Code": "INVALID_IMAGE"}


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
