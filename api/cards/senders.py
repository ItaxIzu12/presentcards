"""Who signs a card: one row per sender, for birthdays and occasions alike.

A signature is decoration, not an electronic signature in the legal sense. A
drawn one is stored as lines only: no pressure, speed or time, nothing that
could identify a hand beyond the picture itself.

The text column "signature" of the card stays as a short summary of the names.
A previous release shows and edits only that column. If the two disagree, such
a release wrote last, and the text wins.

Prepared for later: people invited by a link sign for themselves. They would
add a row of their own, and store() below must then leave such rows alone. The
plan is in ARCHITEKTUR.md, "Gemeinsam unterschreiben".
"""
import re

from django.db.models import Q

from .models import Occasion, Signer

LIMIT = 6
NAME = 60
# Same names as in web/app/types.ts. "drawn" is the only one with lines.
STYLES = ("vibes", "caveat", "sacramento", "drawn")
# Strokes separated by a space. Every point is two numbers of two characters in
# base 64, across 0 to 2000 and down 0 to 1000 (web/app/ink.ts). Six full
# drawings and the longest text still fit into one request of 16 KB.
DRAWING = 1400
DIGITS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"


def drawing(value):
    if not isinstance(value, str) or len(value) > DRAWING:
        raise ValueError
    if not re.fullmatch(r"(?:[A-Za-z0-9_-]{4})+(?: (?:[A-Za-z0-9_-]{4})+)*", value):
        raise ValueError
    for stroke in value.split(" "):
        for i in range(0, len(stroke), 4):
            a, b, c, d = (DIGITS.index(x) for x in stroke[i:i + 4])
            if a * 64 + b > 2000 or c * 64 + d > 1000:
                raise ValueError
    return value


def cleaned(value):
    """Validated senders as dicts. Raises ValueError for anything else."""
    if not isinstance(value, list) or len(value) > LIMIT:
        raise ValueError
    result = []
    for item in value:
        if not isinstance(item, dict) or not {"name", "style"} <= set(item) <= {"name", "style", "drawing"}:
            raise ValueError
        name, style, lines = item["name"], item["style"], item.get("drawing", "")
        if not isinstance(name, str) or "\0" in name or style not in STYLES:
            raise ValueError
        name = " ".join(name.split())
        if not 1 <= len(name) <= NAME:
            raise ValueError
        if style == "drawn":
            drawing(lines)
        elif lines != "":
            raise ValueError
        result.append(dict(name=name, style=style, drawing=lines))
    return result


def wanted(data):
    """The senders of a request, or None if the text decides.

    An app that was open during an update sends back the list it knows nothing
    about, next to the text someone just edited.
    """
    if "senders" not in data:
        return None
    result = cleaned(data["senders"])
    if "signature" in data and data["signature"] != summary(result):
        return None
    return result


def summary(senders):
    return ", ".join(s["name"] for s in senders)[:60].strip()


def rows(card):
    return [dict(name=s.name, style=s.style, drawing=s.drawing) for s in card.signers.all()]


def show(card, fresh):
    """The senders as far as the card is still current."""
    if not fresh or not card.signature:
        return []
    found = rows(card)
    if found and summary(found) == card.signature:
        return found
    return [dict(name=card.signature, style="vibes", drawing="")]


def store(card, senders):
    """Replace the senders of a saved card. None: only the text was sent, by an older app."""
    if senders is None:
        if summary(rows(card)) == card.signature:
            return
        senders = []
    card.signers.all().delete()
    place = "occasion" if isinstance(card, Occasion) else "person"
    Signer.objects.bulk_create(Signer(position=i, **{place: card}, **s) for i, s in enumerate(senders))


def forget():
    """Senders go with the text of their card, also after a rollback."""
    Signer.objects.filter(Q(person__isnull=False, person__message_until=None)
                          | Q(occasion__isnull=False, occasion__message_until=None)).delete()
