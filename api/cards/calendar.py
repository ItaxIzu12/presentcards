import re
from datetime import datetime, date, timedelta
from zoneinfo import ZoneInfo
from django.utils.crypto import salted_hmac
from .celebrations import having
from .lunar import TABLES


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


def nth_weekday(y, month, number, weekday):
    """The first to fourth of a weekday in a month, or the "last" one. Monday is 0."""
    if number == "last":
        end = date(y + month // 12, month % 12 + 1, 1) - timedelta(days=1)
        return end - timedelta(days=(end.weekday() - weekday) % 7)
    first = date(y, month, 1)
    return first + timedelta(days=(weekday - first.weekday()) % 7 + 7 * (int(number) - 1))


# How an occasion someone made up can get its date, apart from a day and month:
# "3-sat" and "last-fri" within its month, "easter-2" and "easter+0" counted
# from Easter Sunday of the western churches. There is no fifth weekday, as
# most months have none.
WEEKDAYS = ("mon", "tue", "wed", "thu", "fri", "sat", "sun")
RULE = re.compile(r"(?P<number>[1-4]|last)-(?P<weekday>" + "|".join(WEEKDAYS) + r")|easter(?P<offset>[+-]\d{1,2})")
# Rose Monday to Corpus Christi. All of these are in the year of their Easter.
EASTER_SPAN = range(-48, 61)
# Longest pause between two dates of an occasion.
MOST_YEARS = 25


def valid_rule(rule):
    found = RULE.fullmatch(rule)
    if not found or (found["offset"] and (int(found["offset"]) not in EASTER_SPAN
                                          or rule != f"easter{int(found['offset']):+}")):
        return False
    return True


def by_rule(rule, month, y):
    found = RULE.fullmatch(rule)
    if found["offset"]:
        return easter(y) + timedelta(days=int(found["offset"]))
    return nth_weekday(y, month, found["number"], WEEKDAYS.index(found["weekday"]))


def fathers_day(p, y):
    """Ascension Day in Germany, a Sunday in June in Austria and Switzerland."""
    if p.region == "at":
        return sunday(y, 6, 2)
    if p.region == "ch":
        return sunday(y, 6, 1)
    return easter(y) + timedelta(days=39)


# Rules for the movable ones. Mother's Day is the same in all three countries.
MOVABLE = {"mothersday": lambda p, y: sunday(y, 5, 2), "fathersday": fathers_day}
# What an entry has stored for a fixed holiday does not count: older ones hold
# 24 December for Christmas.
FIXED = having("day")
# Days a card stays open, counted from its first day. One for everything
# else, birthdays included. Confirmed as a product decision, see ANLAESSE.md.
CARD_DAYS = having("open")
# How long after the last midnight a card and its reminder still count. New
# Year's Eve runs into the first hour of the new year, 25 hours altogether.
GRACE = {kind: timedelta(hours=hours) for kind, hours in having("grace").items()}
EVE = having("eve")


def day_in(p, y):
    """The day of a birthday or an occasion in that year. Only if it happens()."""
    kind = getattr(p, "kind", None)
    if kind in FIXED:
        day, month = FIXED[kind]
        return date(y, month, day)
    if kind in TABLES:
        return date(y, *TABLES[kind][y])
    if kind in MOVABLE:
        return MOVABLE[kind](p, y)
    rule = getattr(p, "rule", "")
    return by_rule(rule, p.month, y) if rule else birthday(p, y)


def happens(p, y):
    """False for years an occasion leaves out, and for years without a verified date."""
    kind = getattr(p, "kind", None)
    every = getattr(p, "every", 1)
    if every > 1 and (y < p.since or (y - p.since) % every):
        return False
    return getattr(p, "year", None) in (None, y) and (kind not in TABLES or y in TABLES[kind])


def window(p, y, days=1):
    """The first day and its grace, for most one minute. Reminders never look further.

    For Chinese New Year the first day is New Year's Eve.
    """
    kind = getattr(p, "kind", None)
    start = datetime.combine(day_in(p, y) - timedelta(days=EVE.get(kind, 0)), datetime.min.time(), ZoneInfo(p.zone))
    return start, start + timedelta(days=days) + GRACE.get(kind, timedelta(minutes=1))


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

    None once an event that happens only once is over, or if no date is known.
    """
    if getattr(p, "year", None):
        start, end = card_window(p, p.year)
        return (p.year, start, end) if now < end else None
    year = now.astimezone(ZoneInfo(p.zone)).year
    every = getattr(p, "every", 1)
    # One that comes every few years: from its first year, or one round ahead.
    last = max(year, p.since) + every if every > 1 else year + 1
    for y in range(year - 1, last + 1):
        if not happens(p, y):
            continue
        start, end = card_window(p, y)
        if now < end:
            return y, start, end
    return None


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
# Third edition (December 2026): Collier, Planetarium and Koi, spread over the years.
ALL_THEMES_3 = ("onyx", "rose", "alpine", "emerald", "pearl", "night", "sage", "koi", "deco", "sea", "jade", "orrery",
                "bordeaux", "champagne", "marble")
CYCLES = {"luxury": LUXURY, "all": ALL_THEMES, "luxury2": LUXURY_2, "all2": ALL_THEMES_2, "all3": ALL_THEMES_3}


def theme_for(p, year):
    cycle = CYCLES.get(p.rotation)
    if not cycle or p.rotation_start is None:
        return p.theme
    index = cycle.index(p.theme) + year - p.rotation_start
    return cycle[index % len(cycle)]
