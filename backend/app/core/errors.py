from typing import NoReturn

from fastapi import HTTPException


def fail(status: int, code: str, detail: str) -> NoReturn:
    raise HTTPException(
        status_code=status,
        detail=detail,
        headers={"X-Error-Code": code},
    )
