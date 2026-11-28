import os
import re
from urllib.parse import urlencode

MAX_DEPOSIT_AMOUNT = 9_999_999_999_999


def configured_payee() -> tuple[str, str, str] | None:
    bank = os.getenv("VIETQR_BANK", "").strip().lower()
    number = os.getenv("VIETQR_ACCOUNT_NUMBER", "").strip()
    name = os.getenv("VIETQR_ACCOUNT_NAME", "").strip()
    if not re.fullmatch(r"[a-z0-9]{2,16}", bank):
        return None
    if not re.fullmatch(r"[0-9]{6,19}", number) or not 1 <= len(name) <= 100:
        return None
    return bank, number, name


def configured_amount() -> int | None:
    amount = os.getenv("VIETQR_DEPOSIT_AMOUNT", "200000").strip()
    if not re.fullmatch(r"[0-9]{1,13}", amount):
        return None
    value = int(amount)
    return value if 0 < value <= MAX_DEPOSIT_AMOUNT else None


def payment_link(bank: str, number: str, name: str, amount: int, reference: str) -> str:
    query = urlencode({"amount": amount, "addInfo": reference, "accountName": name})
    return f"https://img.vietqr.io/image/{bank}-{number}-compact2.svg?{query}"
