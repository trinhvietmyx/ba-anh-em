from datetime import datetime, timedelta

import pytest

from app.services.reservations import VENUE_ZONE, allowed_actions, slot_reason


@pytest.mark.parametrize(
    ("day_offset", "start_hour", "start_minute", "expected"),
    [
        (-1, 17, 0, "SLOT_CLOSED"),
        (0, 17, 0, "SLOT_CLOSED"),
        (1, 17, 15, "SLOT_CLOSED"),
        (61, 17, 0, "BOOKING_WINDOW_CLOSED"),
        (1, 20, 30, None),
    ],
)
def test_slot_reason(
    day_offset: int, start_hour: int, start_minute: int, expected: str | None
) -> None:
    now = datetime(2026, 11, 28, 17, tzinfo=VENUE_ZONE)
    proposed = (now + timedelta(days=day_offset)).replace(hour=start_hour, minute=start_minute)
    assert slot_reason(proposed, now) == expected


def test_no_show_allowed_at_end_of_the_reserved_interval() -> None:
    end = datetime(2026, 11, 28, 18, 30, tzinfo=VENUE_ZONE)
    reservation = {"status": "confirmed", "ends_at": end}
    assert "mark_no_show" not in allowed_actions(
        reservation, now=end - timedelta(seconds=1), deposit_verified=True
    )
    assert "mark_no_show" in allowed_actions(reservation, now=end, deposit_verified=True)


def test_pending_deposit_blocks_confirmation() -> None:
    now = datetime(2026, 11, 28, 14, tzinfo=VENUE_ZONE)
    reservation = {"status": "pending", "hold_until": now + timedelta(minutes=5)}
    assert "confirm" not in allowed_actions(reservation, now=now, deposit_verified=False)
    assert "confirm" in allowed_actions(reservation, now=now, deposit_verified=True)
