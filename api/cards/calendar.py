from datetime import datetime, date, timedelta
from zoneinfo import ZoneInfo
from django.utils.crypto import salted_hmac


def birthday(p, y):
    try:
        return date(y, p.month, p.day)
    except ValueError:
        return date(y, 2, 28)


def easter(y):
    """Easter Sunday in the Gregorian calendar (Meeus, Jones and Butcher)."""
    a, (b, c) = y % 19, divmod(y, 100)
    d, e = divmod(b, 4)
    g = (8 * b + 13) // 25
    h = (19 * a + b - d - g + 15) % 30
    i, k = divmod(c, 4)
    n = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a + 11 * h + 22 * n) // 451
    month, day = divmod(h + n - 7 * m + 114, 31)
    return date(y, month, day + 1)


def sunday(y, month, number):
    """The first, second, … Sunday of a month."""
    first = date(y, month, 1)
    return first + timedelta(days=6 - first.weekday() + 7 * (number - 1))


def fathers_day(p, y):
    """Ascension Day in Germany, a Sunday in June in Austria and Switzerland."""
    if p.region == "at":
        return sunday(y, 6, 2)
    if p.region == "ch":
        return sunday(y, 6, 1)
    return easter(y) + timedelta(days=39)


# Holidays whose date changes. Mother's Day is the same in all three countries.
MOVABLE = {"mothersday": lambda p, y: sunday(y, 5, 2), "fathersday": fathers_day}
# Holidays on the same date every year. What an entry has stored for them does
# not count: older ones hold 24 December for Christmas.
FIXED = {"holyeve": (24, 12), "christmas": (25, 12), "silvester": (31, 12), "newyear": (1, 1)}
# Days a card stays open, counted from the day itself. One for everything
# else, birthdays included. Confirmed as a product decision, see ANLAESSE.md.
CARD_DAYS = {"christmas": 2, "newyear": 6, "marriage": 7}
# How long after the last midnight a card and its reminder still count. New
# Year's Eve runs into the first hour of the new year, 25 hours altogether.
GRACE = {"silvester": timedelta(hours=1)}


def day_in(p, y):
    """The day of a birthday or an occasion in that year."""
    kind = getattr(p, "kind", None)
    if kind in FIXED:
        day, month = FIXED[kind]
        return date(y, month, day)
    rule = MOVABLE.get(kind)
    return rule(p, y) if rule else birthday(p, y)


def happens(p, y):
    """False only for the other years of an event that happens once."""
    return getattr(p, "year", None) in (None, y)


def window(p, y, days=1):
    """The day itself and its grace, for most one minute. Reminders never look further."""
    start = datetime.combine(day_in(p, y), datetime.min.time(), ZoneInfo(p.zone))
    grace = GRACE.get(getattr(p, "kind", None), timedelta(minutes=1))
    return start, start + timedelta(days=days) + grace


def latest_hour(p, y):
    """Reminders are planned for a time before this one.

    The long grace of New Year's Eve is only for catching up. A reminder is
    never planned for the time after midnight.
    """
    start, end = window(p, y)
    return start + timedelta(days=1) if getattr(p, "kind", None) in GRACE else end


def card_window(p, y):
    """When the card can be opened. For birthdays exactly window()."""
    return window(p, y, CARD_DAYS.get(getattr(p, "kind", None), 1))


def ahead(p, y, days):
    """The day that many days before the birthday, and the moment the birthday begins."""
    start = window(p, y)[0]
    return start.date() - timedelta(days=days), start


def occurrence(p, now):
    """Year, start and end of the current or next card.

    None once an event that happens only once is over.
    """
    if getattr(p, "year", None):
        start, end = card_window(p, p.year)
        return (p.year, start, end) if now < end else None
    year = now.astimezone(ZoneInfo(p.zone)).year
    for y in range(year - 1, year + 2):
        start, end = card_window(p, y)
        if now < end:
            return y, start, end


def token(p, y):
    sig = salted_hmac(
        "birthday", f"{p.pk}:{p.salt}:{y}", algorithm="sha256"
    ).hexdigest()
    return f"{p.pk}.{y}.{sig}"


def occasion_token(o, y):
    """The card link of an occasion: a purpose and prefix of its own, never a birthday's."""
    sig = salted_hmac(
        "occasion-card", f"{o.pk}:{o.salt}:{y}", algorithm="sha256"
    ).hexdigest()
    return f"o{o.pk}.{y}.{sig}"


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
