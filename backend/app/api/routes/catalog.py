from typing import Annotated

from fastapi import APIRouter, Depends

from app.api.dependencies import Database, require_permission, staff_session, staff_write
from app.schemas.catalog import (
    Category,
    CategoryInput,
    CategoryList,
    DiningTable,
    DiningTableInput,
    DiningTableList,
    DiningTableUpdate,
    MenuInput,
    MenuList,
    MenuUpdate,
    StoredMenuItem,
    StoredMenuList,
)
from app.services import catalog

router = APIRouter(tags=["Thực đơn và bàn"])
Staff = Annotated[dict, Depends(staff_session)]
StaffWrite = Annotated[dict, Depends(staff_write)]


@router.get("/menu-items", response_model=MenuList)
def public_menu(conn: Database, q: str = "", categoryId: str = "") -> dict:
    return {"items": catalog.menu_items(conn, q.strip(), categoryId)}


@router.get("/ops/menu-items", response_model=StoredMenuList)
def list_for_staff(
    conn: Database,
    session: Staff,
    q: str = "",
    categoryId: str = "",
    published: bool | None = None,
) -> dict:
    require_permission(session, "menu.read")
    return {"items": catalog.staff_menu(conn, q.strip(), categoryId, published)}


@router.post("/ops/menu-items", response_model=StoredMenuItem, status_code=201)
def create_menu_item(body: MenuInput, conn: Database, session: StaffWrite) -> dict:
    require_permission(session, "menu.write")
    return catalog.save_menu(conn, body)


@router.patch("/ops/menu-items/{dish_id}", response_model=StoredMenuItem)
def patch_menu_item(dish_id: str, body: MenuUpdate, conn: Database, session: StaffWrite) -> dict:
    require_permission(session, "menu.write")
    return catalog.save_menu(conn, body.item, dish_id, body.expectedVersion)


@router.get("/ops/menu-categories", response_model=CategoryList)
def list_categories(conn: Database, session: Staff) -> dict:
    require_permission(session, "menu.read")
    return {"items": catalog.list_categories(conn)}


@router.post("/ops/menu-categories", response_model=Category, status_code=201)
def create_category(body: CategoryInput, conn: Database, session: StaffWrite) -> dict:
    require_permission(session, "menu.write")
    return catalog.save_category(conn, body, None)


@router.patch("/ops/menu-categories/{category_id}", response_model=Category)
def patch_category(
    category_id: str,
    body: CategoryInput,
    conn: Database,
    session: StaffWrite,
) -> dict:
    require_permission(session, "menu.write")
    return catalog.save_category(conn, body, category_id)


@router.get("/ops/dining-tables", response_model=DiningTableList)
def list_dining_tables(
    conn: Database,
    session: Staff,
    q: str = "",
    areaId: str = "",
    active: bool | None = None,
) -> dict:
    require_permission(session, "menu.write")
    return {
        "items": catalog.list_tables(conn, q.strip(), areaId, active),
        "areas": catalog.list_dining_areas(conn),
    }


@router.post("/ops/dining-tables", response_model=DiningTable, status_code=201)
def create_dining_table(body: DiningTableInput, conn: Database, session: StaffWrite) -> dict:
    require_permission(session, "menu.write")
    return catalog.save_table(conn, body, None, None)


@router.patch("/ops/dining-tables/{table_id}", response_model=DiningTable)
def patch_dining_table(
    table_id: str,
    body: DiningTableUpdate,
    conn: Database,
    session: StaffWrite,
) -> dict:
    require_permission(session, "menu.write")
    return catalog.save_table(conn, body, table_id, body.expectedVersion)
