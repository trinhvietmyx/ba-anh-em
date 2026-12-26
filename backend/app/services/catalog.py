import re
import unicodedata
from urllib.parse import urlsplit

from psycopg import Connection
from psycopg.errors import UniqueViolation

from app.core.errors import fail
from app.repositories import catalog, reservations
from app.schemas.catalog import CategoryInput, DiningTableInput, MenuInput

CATEGORY_VIEW = """
    id::text, name, slug, sort_order AS "sortOrder", is_active AS "isActive"
"""
TABLE_VIEW = """
    id::text, code, dining_area_id::text AS "areaId", seats, is_active AS "isActive",
    position_x AS "positionX", position_y AS "positionY", version
"""


def menu_items(connection: Connection, q: str, category: str) -> list[dict]:
    return catalog.list_menu(connection, q, category, for_staff=False)


def staff_menu(
    connection: Connection,
    q: str,
    category: str,
    published: bool | None,
) -> list[dict]:
    rows = catalog.list_menu(connection, q, category, for_staff=True, published=published)
    return [{"dish": row, "version": row["version"]} for row in rows]


def slug_for(name: str) -> str:
    value = name.lower().replace("đ", "d")
    value = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", value).strip("-")[:100].rstrip("-")


def save_menu(
    connection: Connection,
    item: MenuInput,
    slug: str | None = None,
    version: int | None = None,
) -> dict:
    category = catalog.resolve_category(connection, item.categoryId or item.category or "")
    if not category:
        fail(422, "CATEGORY_NOT_FOUND", "Chọn danh mục thực đơn hợp lệ.")
    image = item.image.strip() if item.image is not None else None
    if image == "":
        image = None
    if image:
        parsed = urlsplit(image)
        local_image = (
            image.startswith("/images/")
            and "\\" not in image
            and ".." not in parsed.path.split("/")
            and not parsed.scheme
            and not parsed.netloc
        )
        if not local_image and not (parsed.scheme == "https" and parsed.hostname):
            fail(422, "INVALID_IMAGE", "Ảnh phải là đường dẫn ảnh nội bộ hoặc URL HTTPS.")
    if slug is None:
        slug = slug_for(item.name)
        if not slug:
            fail(422, "INVALID_DISH_NAME", "Tên món cần có ít nhất một chữ cái hoặc chữ số.")
        try:
            connection.execute(
                """
                INSERT INTO menu_items (
                    slug, menu_category_id, name, description, image_url,
                    price_vnd, is_available, is_published
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    slug,
                    category["id"],
                    item.name,
                    item.description,
                    image,
                    item.price,
                    item.available,
                    item.published,
                ),
            )
        except UniqueViolation:
            fail(409, "MENU_ITEM_EXISTS", "Món đã tồn tại.")
    else:
        result = connection.execute(
            """
            UPDATE menu_items SET menu_category_id = %s, name = %s,
                description = COALESCE(%s, description), image_url = COALESCE(%s, image_url),
                price_vnd = %s, is_available = %s, is_published = %s,
                version = version + 1, updated_at = now()
            WHERE slug = %s AND version = %s
            """,
            (
                category["id"],
                item.name,
                item.description,
                image,
                item.price,
                item.available,
                item.published,
                slug,
                version,
            ),
        )
        if not result.rowcount:
            if not catalog.get_item(connection, slug):
                fail(404, "MENU_ITEM_NOT_FOUND", "Không tìm thấy món.")
            fail(409, "VERSION_CONFLICT", "Món đã thay đổi. Vui lòng tải lại.")
    row = catalog.get_item(connection, slug)
    return {"dish": row, "version": row["version"]}


def list_categories(connection: Connection) -> list[dict]:
    return connection.execute(
        "SELECT " + CATEGORY_VIEW + " FROM menu_categories ORDER BY sort_order, name"
    ).fetchall()


def save_category(connection: Connection, body: CategoryInput, item_id: str | None) -> dict:
    values = (body.name, body.slug, body.sortOrder, body.isActive)
    try:
        if item_id is None:
            row = connection.execute(
                """
                INSERT INTO menu_categories (name,slug,sort_order,is_active)
                VALUES (%s,%s,%s,%s) RETURNING
                """
                + CATEGORY_VIEW,
                values,
            ).fetchone()
        else:
            row = connection.execute(
                """
                UPDATE menu_categories SET name=%s, slug=%s, sort_order=%s, is_active=%s,
                    updated_at=now() WHERE id::text=%s RETURNING
                """
                + CATEGORY_VIEW,
                (*values, item_id),
            ).fetchone()
    except UniqueViolation:
        fail(409, "CATEGORY_EXISTS", "Tên hoặc mã danh mục đã tồn tại.")
    if not row:
        fail(404, "CATEGORY_NOT_FOUND", "Không tìm thấy danh mục.")
    return row


def list_tables(connection: Connection, q: str, area: str, active: bool | None) -> list[dict]:
    return connection.execute(
        "SELECT "
        + TABLE_VIEW
        + """
        FROM dining_tables WHERE (%s = '' OR strpos(lower(code), lower(%s)) > 0)
          AND (%s = '' OR dining_area_id::text = %s)
          AND (%s::boolean IS NULL OR is_active = %s::boolean) ORDER BY code
        """,
        (q, q, area, area, active, active),
    ).fetchall()


def list_dining_areas(connection: Connection) -> list[dict]:
    return connection.execute(
        """
        SELECT id::text, name, is_active AS "isActive"
        FROM dining_areas ORDER BY sort_order, code
        """
    ).fetchall()


def save_table(
    connection: Connection,
    body: DiningTableInput,
    item_id: str | None,
    version: int | None,
) -> dict:
    if (body.positionX is None) != (body.positionY is None):
        fail(422, "INVALID_POSITION", "Điền cả hai tọa độ hoặc để trống cả hai.")
    area = connection.execute(
        "SELECT id FROM dining_areas WHERE id::text = %s OR code = %s", (body.areaId, body.areaId)
    ).fetchone()
    if not area:
        fail(422, "AREA_NOT_FOUND", "Chọn khu vực bàn hợp lệ.")
    values = (
        body.code.upper(),
        area["id"],
        body.seats,
        body.isActive,
        body.positionX,
        body.positionY,
    )
    try:
        if item_id is None:
            row = connection.execute(
                """
                INSERT INTO dining_tables (code,dining_area_id,seats,is_active,position_x,position_y)
                VALUES (%s,%s,%s,%s,%s,%s) RETURNING
                """
                + TABLE_VIEW,
                values,
            ).fetchone()
        else:
            reservations.begin_reservation_write(connection)
            table = connection.execute(
                """SELECT id, version, seats, is_active FROM dining_tables
                   WHERE id::text=%s OR code=%s FOR UPDATE""",
                (item_id, item_id),
            ).fetchone()
            if not table:
                fail(404, "TABLE_NOT_FOUND", "Không tìm thấy bàn.")
            if table["version"] != version:
                fail(409, "VERSION_CONFLICT", "Bàn đã thay đổi. Vui lòng tải lại.")
            if table["is_active"] and (not body.isActive or body.seats < table["seats"]):
                proposed_seats = body.seats if body.isActive else None
                if reservations.table_update_conflicts(connection, table["id"], proposed_seats):
                    if not body.isActive:
                        fail(
                            409, "TABLE_IN_USE", "Hãy chuyển lượt sang bàn khác trước khi tắt bàn."
                        )
                    fail(
                        409,
                        "TABLE_CAPACITY_IN_USE",
                        "Sức chứa mới không đủ cho lượt đang được xếp bàn.",
                    )
            row = connection.execute(
                """
                UPDATE dining_tables SET code=%s, dining_area_id=%s, seats=%s, is_active=%s,
                    position_x=%s, position_y=%s, updated_at=now(), version=version+1
                WHERE id=%s RETURNING
                """
                + TABLE_VIEW,
                (*values, table["id"]),
            ).fetchone()
    except UniqueViolation:
        fail(409, "TABLE_EXISTS", "Mã bàn đã tồn tại.")
    return row
