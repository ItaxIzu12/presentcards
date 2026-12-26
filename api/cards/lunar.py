"""Holidays of the Chinese lunisolar calendar, from a table of verified dates.

The first day of the year is the new moon that begins the first month, by the
time in Beijing. A new moon close to midnight decides about a whole day: in
2027 it is four minutes before, in 2030 seven minutes after. Calendars built
into browsers and libraries get such years wrong, so nothing is worked out
while Sealday runs.

Source: Gregorian-Lunar Calendar Conversion Table of the Hong Kong Observatory,
https://www.hko.gov.hk/en/gts/time/conversion.htm, read on 26 December 2026.
test_lunar.py works out every date again from the positions of sun and moon.

The table ends in 2060. For a year that is not in it there is no holiday: no
card, no link, no reminder. Better none than one on the wrong day.
"""
# Year: (month, day)
CHINESE_NEW_YEAR = {
    2026: (2, 17), 2027: (2, 6), 2028: (1, 26), 2029: (2, 13), 2030: (2, 3),
    2031: (1, 23), 2032: (2, 11), 2033: (1, 31), 2034: (2, 19), 2035: (2, 8),
    2036: (1, 28), 2037: (2, 15), 2038: (2, 4), 2039: (1, 24), 2040: (2, 12),
    2041: (2, 1), 2042: (1, 22), 2043: (2, 10), 2044: (1, 30), 2045: (2, 17),
    2046: (2, 6), 2047: (1, 26), 2048: (2, 14), 2049: (2, 2), 2050: (1, 23),
    2051: (2, 11), 2052: (2, 1), 2053: (2, 19), 2054: (2, 8), 2055: (1, 28),
    2056: (2, 15), 2057: (2, 4), 2058: (1, 24), 2059: (2, 12), 2060: (2, 2),
}
# By kind, see celebrations.py. Vietnam (UTC+7) and Korea (UTC+9) sometimes
# have another day than China. Their holidays need tables of their own.
TABLES = {"chunjie": CHINESE_NEW_YEAR}

ANIMALS = ("rat", "ox", "tiger", "rabbit", "dragon", "snake",
           "horse", "goat", "monkey", "rooster", "dog", "pig")


def animal(kind, year):
    """The animal of the Chinese year that begins in this one, "" for other holidays."""
    return ANIMALS[(year - 4) % 12] if kind == "chunjie" and year in CHINESE_NEW_YEAR else ""
