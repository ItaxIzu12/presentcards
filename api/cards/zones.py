"""Time zones by their IANA names, the only ones Sealday stores.

The names come from the time zone data of the server. It also holds a few
entries that are no place on earth; a browser would refuse to calculate with
them, so they are refused here.

Chrome still calls some places by an older name, and the server's data no
longer has those. They are stored under the current one. web/app/dates.ts has
the same table, compared by scripts/check_designs.py.
"""
from functools import cache
from zoneinfo import ZoneInfoNotFoundError, available_timezones

NO_PLACE = {"Factory", "localtime", "posixrules"}
RENAMED = {
    "Africa/Asmera": "Africa/Asmara",
    "America/Buenos_Aires": "America/Argentina/Buenos_Aires",
    "America/Catamarca": "America/Argentina/Catamarca",
    "America/Cordoba": "America/Argentina/Cordoba",
    "America/Godthab": "America/Nuuk",
    "America/Indianapolis": "America/Indiana/Indianapolis",
    "America/Jujuy": "America/Argentina/Jujuy",
    "America/Louisville": "America/Kentucky/Louisville",
    "America/Mendoza": "America/Argentina/Mendoza",
    "Asia/Calcutta": "Asia/Kolkata",
    "Asia/Katmandu": "Asia/Kathmandu",
    "Asia/Rangoon": "Asia/Yangon",
    "Asia/Saigon": "Asia/Ho_Chi_Minh",
    "Atlantic/Faeroe": "Atlantic/Faroe",
    "Europe/Kiev": "Europe/Kyiv",
    "Pacific/Enderbury": "Pacific/Kanton",
    "Pacific/Ponape": "Pacific/Pohnpei",
    "Pacific/Truk": "Pacific/Chuuk",
}


@cache
def known():
    return frozenset(available_timezones() - NO_PLACE)


def time_zone(value):
    if not isinstance(value, str) or not 1 <= len(value) <= 64:
        raise ValueError
    value = RENAMED.get(value, value)
    if value not in known():
        raise ZoneInfoNotFoundError
    return value
