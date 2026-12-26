import re
from decimal import Decimal

from app.repositories.reservations import Row
from app.services.chat_tools import SearchMenu, menu_matches, normalize_text, words

GUEST_COUNTS = {
    "mot": 1,
    "hai": 2,
    "ba": 3,
    "bon": 4,
    "tu": 4,
    "nam": 5,
    "sau": 6,
    "bay": 7,
    "tam": 8,
    "chin": 9,
    "muoi": 10,
}
GUEST_NUMBER = r"\d{1,3}|mot|hai|ba|bon|tu|nam|sau|bay|tam|chin|muoi"
PARTY = re.compile(
    rf"\b({GUEST_NUMBER})(?:\s*(?:-|–|den|toi)\s*({GUEST_NUMBER}))?\s*(?:nguoi|khach)\b"
)
AMOUNT = re.compile(
    r"(?<![\w.,])(\d{1,3}(?:[.,]\d{3})+|\d{1,9}(?:[.,]\d{1,2})?)\s*"
    r"(trieu|tr|nghin|ngan|k|vnd|dong|d)\b"
)
MEAL_REQUEST = re.compile(
    r"\b(goi y|tu van|nen an|nen goi|len mon|thuc don|chon mon|set mon|combo|an gi|mon gi)\b"
)
DISH_COUNT = re.compile(rf"\b({GUEST_NUMBER})\s+mon\b")
COMBO_EXPLICIT = re.compile(r"\b(combo|set mon|ngan sach|bua an)\b")
BUDGET_CHANGE = re.compile(r"\b(ngan sach|tam|khoang|toi da|chi|duoi|khong qua)\b")
RESTRICTION = re.compile(r"\b(di ung|khong an|an chay|an kieng|tranh|nguyen lieu|thanh phan)\b")
PREVIOUS_DISHES = re.compile(
    r"\b(trong so do|(?:cac|nhung) mon (?:do|nay|tren)|"
    r"mon (?:do|nay|dau tien|thu hai|cuoi cung)|vua goi y)\b"
)
TOTAL_REQUEST = re.compile(r"^(?:vay )?(?:tong|tong cong|tong gia|tat ca)(?: het| la)? bao nhieu\b")
MENU_BROWSE = re.compile(r"\b(mon|thuc don|goi y|an gi|nen an)\b")
MENU_FILLER = {
    "a",
    "an",
    "ban",
    "bao",
    "biet",
    "cho",
    "co",
    "con",
    "danh",
    "day",
    "don",
    "dang",
    "duoc",
    "gi",
    "gia",
    "goi",
    "hang",
    "hay",
    "hoi",
    "khong",
    "la",
    "loai",
    "minh",
    "mon",
    "nao",
    "nha",
    "nhieu",
    "nhe",
    "nhi",
    "o",
    "thuc",
    "tien",
    "tim",
    "toi",
    "trong",
    "va",
    "vay",
    "xem",
    "xin",
    "y",
}
PRICE_FILLER = {
    "da",
    "den",
    "dong",
    "duoi",
    "k",
    "khoang",
    "khong",
    "ngan",
    "nghin",
    "qua",
    "tam",
    "toi",
    "tr",
    "trieu",
    "tu",
    "vnd",
}
PREFERENCES = {
    "ga",
    "bo",
    "ca",
    "tom",
    "muc",
    "heo",
    "hai san",
    "lau",
    "nuong",
    "goi",
    "rau",
    "com",
    "mi",
    "do uong",
    "trang mieng",
}
COURSES = (
    {"mon chinh", "mon nuong", "lau"},
    {"khai vi"},
    {"rau mon kem"},
    {"com bun mi"},
    {"mon chinh", "mon nuong", "lau"},
)


def format_price(price: int) -> str:
    return f"{price:,}".replace(",", ".") + " ₫"


def read_party(value: str) -> dict | None:
    match = PARTY.search(value)
    if match is None:
        return None
    low, high = (
        int(number) if number.isdecimal() else GUEST_COUNTS[number]
        for number in (match[1], match[2] or match[1])
    )
    if 1 <= low <= high <= 100:
        return {"min": low, "max": high}
    return None


def read_dish_count(value: str) -> int | None:
    match = DISH_COUNT.search(value)
    if match is None:
        return None
    token = match[1]
    count = int(token) if token.isdecimal() else GUEST_COUNTS[token]
    return max(1, min(5, count)) if count > 0 else None


def read_budget(value: str) -> int | None:
    match = AMOUNT.search(value)
    if match is None:
        return None
    amount, unit = match.groups()
    if re.fullmatch(r"\d{1,3}(?:[.,]\d{3})+", amount):
        amount = re.sub(r"[.,]", "", amount)
    multiplier = 1_000_000 if unit in {"trieu", "tr"} else 1
    if unit in {"nghin", "ngan", "k"}:
        multiplier = 1_000
    return int(Decimal(amount.replace(",", ".")) * multiplier)


def meal_preferences(message: str, previous: dict) -> dict | None:
    value = normalize_text(message)
    if RESTRICTION.search(value):
        return None
    party = read_party(value)
    budget = read_budget(value)
    wants_suggestions = MEAL_REQUEST.search(value)
    budget_only = budget is not None and (
        BUDGET_CHANGE.search(value) or AMOUNT.fullmatch(value.removesuffix(" thoi").strip())
    )
    updates_party = party is not None and (
        wants_suggestions or (previous.get("maxPrice") is not None and PARTY.fullmatch(value))
    )
    if not (updates_party or budget_only or (wants_suggestions and budget is not None)):
        return None
    keywords = MEAL_REQUEST.sub("", value)
    terms = sorted(term for term in PREFERENCES if re.search(rf"\b{term}\b", keywords))
    if party is None and not previous.get("party"):
        # Câu hỏi theo số lượng món hoặc một nhóm nguyên liệu không phải combo bữa ăn.
        if DISH_COUNT.search(value):
            return None
        if terms and not COMBO_EXPLICIT.search(value):
            return None
    return {
        "party": party or previous.get("party"),
        "maxPrice": budget if budget is not None else previous.get("maxPrice"),
        "terms": terms or previous.get("terms", []),
    }


def dish_category(item: Row) -> str:
    return re.sub(r"[^a-z0-9]+", " ", normalize_text(item["category"])).strip()


def meal_dishes(items: dict[str, Row], context: dict) -> list[Row]:
    party = context["party"]
    budget = context["maxPrice"]
    course_count = min(5, max(2, party["max"])) if party else 3
    remaining = budget
    preferred = (
        menu_matches(items, SearchMenu(query=" ".join(context["terms"])))
        if context["terms"]
        else {}
    )
    chosen = []
    selected_ids = set()
    for index, categories in enumerate(COURSES[:course_count]):
        candidates = [
            item
            for item in items.values()
            if item["id"] not in selected_ids and (remaining is None or item["price"] <= remaining)
        ]
        course = [item for item in candidates if dish_category(item) in categories]
        if index == 0 and preferred:
            course = [item for item in candidates if item["id"] in preferred] or course
        if not course:
            continue
        course.sort(key=lambda item: item["price"])
        if remaining is None:
            selected = course[len(course) // 2]
        else:
            allowance = remaining // (course_count - index)
            if index == 0:
                allowance *= 2
            selected = next(
                (item for item in reversed(course) if item["price"] <= allowance), course[0]
            )
            remaining -= selected["price"]
        chosen.append(selected)
        selected_ids.add(selected["id"])
    if not chosen:
        affordable = [item for item in items.values() if budget is None or item["price"] <= budget]
        if affordable:
            chosen.append(min(affordable, key=lambda item: item["price"]))
    return chosen


def meal_reply(items: dict[str, Row], context: dict) -> dict:
    dishes = meal_dishes(items, context)
    if not dishes:
        text = (
            "Chưa có món đang nhận đặt trước phù hợp với ngân sách này."
            if context["maxPrice"] is not None
            else "Hiện chưa có món nào đang nhận đặt trước."
        )
    else:
        party = context["party"]
        group = ""
        if party:
            guests = (
                str(party["min"])
                if party["min"] == party["max"]
                else f"{party['min']}–{party['max']}"
            )
            group = f" cho {guests} người"
        total = sum(item["price"] for item in dishes)
        text = (
            f"Mình gợi ý {len(dishes)} món{group}. "
            f"Tổng tạm tính {format_price(total)} cho mỗi món một phần."
        )
    return {
        "text": text,
        "dishes": dishes,
        "menuContext": {**context, "dishIds": [item["id"] for item in dishes]},
    }


def fallback_menu_reply(
    items: dict[str, Row], question: str, context: dict, *, previous: bool, searched: bool
) -> dict:
    if RESTRICTION.search(question) or re.search(r"\b(co chua|an toan|tiep xuc cheo)\b", question):
        return {
            "text": "Bạn hỏi nhân viên để xác nhận nguyên liệu và thông tin dị ứng trước khi chọn món.",
            "menuContext": context,
        }
    requested_count = read_dish_count(question)
    if previous:
        dishes = list(items.values())
        position = next(
            (
                index
                for phrase, index in (
                    ("mon dau tien", 0),
                    ("mon thu hai", 1),
                    ("mon cuoi cung", -1),
                )
                if phrase in question
            ),
            None,
        )
        if position is not None:
            if not dishes or position >= len(dishes):
                return {"text": "Bạn cho mình xin tên món muốn hỏi nhé.", "menuContext": context}
            dishes = [dishes[position]]
    elif searched:
        dishes = list(items.values())
    else:
        exact = [
            item
            for item in items.values()
            if re.search(rf"\b{re.escape(normalize_text(item['name']))}\b", question)
        ]
        cleaned = DISH_COUNT.sub("", AMOUNT.sub("", re.sub(r"\bgoi y\b", "", question)))
        terms = words(cleaned) - MENU_FILLER - PRICE_FILLER
        query = " ".join(sorted(terms))[:100]
        if exact:
            dishes = exact
        elif query:
            dishes = list(menu_matches(items, SearchMenu(query=query)).values())
        elif MENU_BROWSE.search(question):
            dishes = meal_dishes(items, {"party": None, "maxPrice": None, "terms": []})
        else:
            return {
                "text": "Bạn muốn xem món nào, hỏi giá hay đặt bàn? Bạn có thể nhắn tên món hoặc ngày, giờ và số khách.",
                "menuContext": context,
            }
    dishes = dishes[: requested_count or 5]
    if not dishes:
        return {
            "text": "Mình chưa tìm thấy món đang nhận đặt trước phù hợp. Bạn muốn thử tên món khác không?",
            "menuContext": context,
        }
    text = "Đây là các món phù hợp đang nhận đặt trước."
    if len(dishes) == 1:
        dish = dishes[0]
        text = f"{dish['name']} hiện có giá {format_price(dish['price'])}."
    return {
        "text": text,
        "dishes": dishes,
        "menuContext": context
        if previous
        else {**context, "dishIds": [dish["id"] for dish in dishes]},
    }
