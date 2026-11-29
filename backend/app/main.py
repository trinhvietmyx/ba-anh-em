from collections.abc import Awaitable, Callable

from fastapi import FastAPI, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.api.dependencies import Database
from app.api.routes import advanced, auth, catalog, chat, deposits, reservations

app = FastAPI(title="Nhà hàng Ba Anh Em", version="1.0.0")
PREFIX = "/api/v1"
app.include_router(auth.router, prefix=PREFIX)
app.include_router(catalog.router, prefix=PREFIX)
app.include_router(reservations.router, prefix=PREFIX)
app.include_router(deposits.router, prefix=PREFIX)
app.include_router(chat.router, prefix=PREFIX)
app.include_router(advanced.router, prefix=PREFIX)


@app.exception_handler(RequestValidationError)
async def validation_error(_request: Request, error: RequestValidationError) -> JSONResponse:
    detail = [
        {"loc": item["loc"], "msg": item["msg"], "type": item["type"]} for item in error.errors()
    ]
    return JSONResponse(status_code=422, content={"detail": detail})


@app.middleware("http")
async def prevent_session_cache(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
) -> Response:
    response = await call_next(request)
    if request.url.path.startswith(PREFIX + "/"):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.get(PREFIX + "/health/live", tags=["Kiểm tra dịch vụ"])
def liveness() -> dict[str, str]:
    return {"status": "ok"}


@app.get(PREFIX + "/health/ready", tags=["Kiểm tra dịch vụ"])
def readiness(conn: Database) -> dict[str, str]:
    conn.execute("SELECT 1 FROM menu_items LIMIT 1")
    return {"status": "ok"}
