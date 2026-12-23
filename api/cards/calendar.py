from datetime import datetime, date, timedelta
from zoneinfo import ZoneInfo
from django.utils.crypto import salted_hmac


def birthday(p, y):
    try:
        return date(y, p.month, p.day)
    except ValueError:
        return date(y, 2, 28)


def window(p, y):
    z = ZoneInfo(p.zone)
    start = datetime.combine(birthday(p, y), datetime.min.time(), z)
    return start, start + timedelta(days=1, minutes=1)


def ahead(p, y, days):
    """The day that many days before the birthday, and the moment the birthday begins."""
    start = window(p, y)[0]
    return start.date() - timedelta(days=days), start


def occurrence(p, now):
    year = now.astimezone(ZoneInfo(p.zone)).year
    for y in range(year - 1, year + 2):
        start, end = window(p, y)
        if now < end:
            return y, start, end


def token(p, y):
    sig = salted_hmac(
        "birthday", f"{p.pk}:{p.salt}:{y}", algorithm="sha256"
    ).hexdigest()
    return f"{p.pk}.{y}.{sig}"


# Stored offsets refer to these immutable editions. Version future editions separately.
LUXURY = ("onyx", "pearl", "jade", "deco")
ALL_THEMES = ("onyx", "rose", "alpine", "pearl", "night", "sage", "deco", "sea", "jade")
# Second edition (December 2026): adds Bordeaux, Champagner and Marmor. A new
# cycle instead of extending the old ones, so stored offsets keep their cards.
NEW_THEMES = ("bordeaux", "champagne", "marble")
LUXURY_2 = ("onyx", "bordeaux", "pearl", "champagne", "jade", "marble", "deco")
ALL_THEMES_2 = ALL_THEMES + NEW_THEMES
CYCLES = {"luxury": LUXURY, "all": ALL_THEMES, "luxury2": LUXURY_2, "all2": ALL_THEMES_2}


def theme_for(p, year):
    cycle = CYCLES.get(p.rotation)
    if not cycle or p.rotation_start is None:
        return p.theme
    index = cycle.index(p.theme) + year - p.rotation_start
    return cycle[index % len(cycle)]
