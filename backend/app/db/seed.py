import json
import os
from pathlib import Path

import psycopg
from psycopg import Connection

from app.db.connection import database_url
from app.services.auth import PASSWORD_HASHER
from app.services.catalog import slug_for

ROLES = {
    "customer": "Khách demo",
    "employee": "Nhân viên demo",
    "kitchen": "Bếp demo",
    "manager": "Quản lý demo",
    "admin": "Quản trị demo",
}
AREAS = {"A": "Sảnh chính", "B": "Hiên vườn", "C": "Phòng riêng"}
INITIAL_SEATS = {
    "A01": 2,
    "A02": 2,
    "A03": 4,
    "A04": 4,
    "B01": 4,
    "B02": 4,
    "B03": 6,
    "C01": 6,
    "C02": 10,
}


def seed(connection: Connection, account_password: str | None = None) -> None:
    if account_password and len(account_password) < 12:
        raise ValueError("DEMO_ACCOUNT_PASSWORD cần có ít nhất 12 ký tự.")
    menu_path = Path(__file__).resolve().parents[3] / "database" / "seed" / "menu.json"
    dishes = json.loads(menu_path.read_text(encoding="utf-8"))
    categories = list(dict.fromkeys(dish["category"] for dish in dishes))
    with connection.cursor() as cursor:
        cursor.executemany(
            """
            INSERT INTO menu_categories (slug,name,sort_order) VALUES (%s,%s,%s)
            ON CONFLICT (slug) DO NOTHING
            """,
            [(slug_for(name), name, index) for index, name in enumerate(categories)],
        )
        cursor.executemany(
            """
            INSERT INTO menu_items (
               slug,menu_category_id,name,description,image_url,price_vnd,is_available,is_published
            ) SELECT %s,id,%s,%s,%s,%s,%s,%s FROM menu_categories WHERE slug=%s
            ON CONFLICT (slug) DO NOTHING
            """,
            [
                (
                    dish["id"],
                    dish["name"],
                    dish["description"],
                    dish.get("image"),
                    dish["price"],
                    dish["available"],
                    dish["published"],
                    slug_for(dish["category"]),
                )
                for dish in dishes
            ],
        )
        cursor.executemany(
            """
            INSERT INTO dining_areas (code,name,sort_order) VALUES (%s,%s,%s)
            ON CONFLICT (code) DO NOTHING
            """,
            [(code, name, index) for index, (code, name) in enumerate(AREAS.items())],
        )
        tables = []
        for code in AREAS:
            for index in range(1, 11):
                table_code = f"{code}{index:02d}"
                seats = INITIAL_SEATS.get(table_code, (2, 4, 4, 6, 8)[(index - 1) % 5])
                tables.append((table_code, seats, (index - 1) % 5, (index - 1) // 5, code))
        cursor.executemany(
            """
            INSERT INTO dining_tables (code,dining_area_id,seats,position_x,position_y)
            SELECT %s,id,%s,%s,%s FROM dining_areas WHERE code=%s ON CONFLICT (code) DO NOTHING
            """,
            tables,
        )
        if account_password:
            cursor.executemany(
                """
                INSERT INTO users (username,display_name,role,status,password_hash)
                VALUES (%s,%s,%s,'active',%s) ON CONFLICT (username) DO NOTHING
                """,
                [
                    (f"demo-{role}", name, role, PASSWORD_HASHER.hash(account_password))
                    for role, name in ROLES.items()
                ],
            )


if __name__ == "__main__":
    with psycopg.connect(database_url()) as conn:
        seed(conn, os.getenv("DEMO_ACCOUNT_PASSWORD"))
