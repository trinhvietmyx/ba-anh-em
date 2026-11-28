from psycopg import Connection

MENU_SELECT = """
    SELECT m.slug AS id, m.name, c.id::text AS "categoryId", c.name AS category,
           COALESCE(m.description, '') AS description, m.image_url AS image,
           m.price_vnd::bigint AS price, m.is_available AS available,
           m.is_published AS published, m.version
    FROM menu_items m JOIN menu_categories c ON c.id = m.menu_category_id
"""


def list_menu(
    connection: Connection,
    q: str,
    category: str,
    *,
    for_staff: bool,
    published: bool | None = None,
) -> list[dict]:
    return connection.execute(
        MENU_SELECT
        + """
        WHERE (%s OR (m.is_published AND c.is_active))
          AND (%s::boolean IS NULL OR m.is_published = %s::boolean)
          AND (%s = '' OR c.id::text = %s OR c.slug = %s)
          AND (strpos(lower(m.name), lower(%s)) > 0 OR %s = '')
        ORDER BY c.sort_order, m.created_at, m.slug
        """,
        (for_staff, published, published, category, category, category, q, q),
    ).fetchall()


def get_item(connection: Connection, slug: str) -> dict | None:
    return connection.execute(MENU_SELECT + " WHERE m.slug = %s", (slug,)).fetchone()


def resolve_category(connection: Connection, value: str) -> dict | None:
    return connection.execute(
        "SELECT id FROM menu_categories WHERE id::text = %s OR slug = %s OR name = %s",
        (value, value, value),
    ).fetchone()
