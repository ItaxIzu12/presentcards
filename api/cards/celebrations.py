"""Every kind of occasion in one place: what it is, when it is, how long its card is open.

calendar.py turns these entries into dates, holidays.py into one reminder a
year, occasions.py checks what is saved against them. web/app/occasion-cards.ts
holds the same kinds with their words; scripts/check_designs.py compares both.
How to add another one is described in ANLAESSE.md.

    category   love, holidays, family, culture or personal
    dates      how it gets its date:
               fixed    the same day every year, "day" is (day, month)
               movable  worked out by a rule in calendar.py
               lunar    only from a table of verified dates, see lunar.py
               yearly   a day and month someone enters
               once     with a year as well
               either   someone chooses between the two
    designs    the first one is the default
    regions    the date depends on the country
    languages  of the card and its texts, German and English unless named
    open       days a card can be opened, one unless named
    eve        days it opens before the day itself
    grace      hours it stays open after its last midnight instead of a minute
    labelled   needs a name of its own
    single     a lone card may be named in the notification
    retired    kept for cards that exist, not for new ones

Only the ids are stored. An id never changes its meaning.
"""
# Designs per occasion.
HOLY_EVE = ("candlelight", "parcel")
FESTIVE = ("fir", "starlight", "bauble")
COUNTDOWN = ("sparkler", "fireworks")
TURN = ("midnight", "firstlight")
TOWER = ("coupes",)
VOWS = ("wreath", "rings", "swans", "chandelier")
LOVE = ("rosewood", "lantern", "swans", "chandelier")
VALENTINE = ("redthread", "twowindows", "tulips", "swans")
SPRING = ("redlantern", "plumbranch", "papercut", "goldfan")
PARENTS = ("peony", "oak", "porcelain")
PARENTS_REVERSED = ("oak", "peony", "porcelain")
PERSONAL = ("horizon", "paperboat", "compass")

CELEBRATIONS = {
    "valentine": {"category": "love", "dates": "fixed", "day": (14, 2), "designs": VALENTINE, "single": True},
    "marriage": {"category": "love", "dates": "once", "designs": VOWS, "open": 7},
    # The anniversary; its id is older than "marriage".
    "wedding": {"category": "love", "dates": "yearly", "designs": LOVE},
    "anniversary": {"category": "love", "dates": "yearly", "designs": LOVE},
    "holyeve": {"category": "holidays", "dates": "fixed", "day": (24, 12), "designs": HOLY_EVE},
    "christmas": {"category": "holidays", "dates": "fixed", "day": (25, 12), "designs": FESTIVE, "open": 2},
    # New Year's Eve and the turn of the year: into the first hour of the new one.
    "silvester": {"category": "holidays", "dates": "fixed", "day": (31, 12), "designs": COUNTDOWN + TURN + TOWER,
                  "languages": ("de", "en", "zh", "zh-Hant", "ja", "ko"), "grace": 1},
    # Became part of "silvester". Cards made for it before keep date, text and link.
    "newyear": {"category": "holidays", "dates": "fixed", "day": (1, 1), "designs": TURN, "open": 6, "retired": True},
    "mothersday": {"category": "family", "dates": "movable", "designs": PARENTS, "single": True},
    "fathersday": {"category": "family", "dates": "movable", "designs": PARENTS_REVERSED,
                   "regions": ("de", "at", "ch"), "single": True},
    # Chinese New Year. From New Year's Eve to the third day: a decision for
    # Sealday's cards, not how long the festival lasts.
    "chunjie": {"category": "culture", "dates": "lunar", "designs": SPRING, "languages": ("de", "en", "zh", "zh-Hant"),
                "eve": 1, "open": 4, "single": True},
    "milestone": {"category": "personal", "dates": "once", "designs": PERSONAL,
                  "languages": ("de", "en", "zh", "zh-Hant", "ja", "ko"), "labelled": True},
    "nameday": {"category": "personal", "dates": "yearly", "designs": PERSONAL},
    "custom": {"category": "personal", "dates": "either", "designs": PERSONAL,
               "languages": ("de", "en", "zh", "zh-Hant", "ja", "ko"), "labelled": True},
}


def having(name):
    """{kind: value} for every kind that has this entry."""
    return {kind: entry[name] for kind, entry in CELEBRATIONS.items() if name in entry}


def of_dates(*types):
    return tuple(kind for kind, entry in CELEBRATIONS.items() if entry["dates"] in types)


# Days everyone has at the same time. Nobody enters a date for them, and one
# reminder counts for all cards.
SHARED = of_dates("fixed", "movable", "lunar")
LANGUAGES = ("de", "en")


def languages(kind):
    return CELEBRATIONS[kind].get("languages", LANGUAGES)
