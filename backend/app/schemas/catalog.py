from typing import Annotated

from pydantic import BaseModel, Field, StringConstraints

Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
CategoryTitle = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)
]


class MenuItem(BaseModel):
    id: str
    name: str
    categoryId: str
    category: str
    description: str
    image: str | None
    price: int
    available: bool
    published: bool


class MenuList(BaseModel):
    items: list[MenuItem]


class MenuInput(BaseModel):
    name: Title
    category: Title | None = None
    categoryId: str | None = None
    description: str | None = Field(default=None, max_length=2000)
    image: str | None = Field(default=None, max_length=400)
    price: int = Field(ge=0, le=99999999999999)
    available: bool
    published: bool


class MenuUpdate(BaseModel):
    item: MenuInput
    expectedVersion: int = Field(ge=1)


class StoredMenuItem(BaseModel):
    dish: MenuItem
    version: int


class StoredMenuList(BaseModel):
    items: list[StoredMenuItem]


class CategoryInput(BaseModel):
    name: CategoryTitle
    slug: str = Field(min_length=1, max_length=80, pattern=r"^[a-z0-9-]+$")
    sortOrder: int = Field(default=0, ge=0, le=32767)
    isActive: bool = True


class Category(CategoryInput):
    id: str


class CategoryList(BaseModel):
    items: list[Category]


class DiningTableInput(BaseModel):
    code: str = Field(min_length=1, max_length=24, pattern=r"^[A-Za-z0-9-]+$")
    areaId: str = Field(min_length=1, max_length=36)
    seats: int = Field(ge=1, le=32767)
    isActive: bool = True
    positionX: int | None = Field(default=None, ge=0, le=32767)
    positionY: int | None = Field(default=None, ge=0, le=32767)


class DiningTableUpdate(DiningTableInput):
    expectedVersion: int = Field(ge=1)


class DiningTable(DiningTableInput):
    id: str
    version: int


class DiningArea(BaseModel):
    id: str
    name: str
    isActive: bool


class DiningTableList(BaseModel):
    items: list[DiningTable]
    areas: list[DiningArea]
