"""What an account notes about a person besides the birthday: all of it optional.

Language, form of address and who writes are printed on the card, so they are
columns of the person. How the two know each other is nobody else's business: it has a
table of its own, which the public card service cannot read (public_role.py).

A relation sorts the list and picks fitting texts. It is no judgement: there
is no order, no weight, and nothing is counted or derived from it.
"""
import unicodedata

from django.contrib.auth.models import User
from django.http import JsonResponse

from .models import Person, Relation

KINDS = ("family", "partner", "friend", "colleague", "acquaintance", "custom")
LANGUAGES = ("de", "en", "fr", "es", "it", "zh", "zh-Hant", "ja", "ko")  # those with birthday texts
LABEL = 30
VOICE = ("plural", "formal", "we")  # as for occasions: "ihr", "Sie" and "wir"


def wanted(data):
    """Validated choices. What an older app does not send stays as it is."""
    card, relation = {}, None
    if "language" in data:
        if data["language"] not in LANGUAGES:
            raise ValueError
        card["language"] = data["language"]
    for name in VOICE:
        if name in data:
            if type(data[name]) is not bool:
                raise ValueError
            card[name] = data[name]
    if "relation" in data:
        kind, label = data["relation"], data.get("relationLabel", "")
        if kind not in ("", *KINDS) or not isinstance(label, str) or "\0" in label:
            raise ValueError
        label = " ".join(label.split()) if kind == "custom" else ""
        if len(label) > LABEL or (kind == "custom" and not label):
            raise ValueError
        relation = (kind, label)
    return card, relation


def store(p, relation):
    if relation is None:
        return
    kind, label = relation
    if not kind:
        Relation.objects.filter(person=p).delete()
        return
    if label:
        # "Verein" and "verein" are the same group: the first spelling counts.
        for known in (Relation.objects.filter(person__owner=p.owner_id, kind="custom")
                      .exclude(person=p).order_by("pk").values_list("label", flat=True)):
            if known.casefold() == label.casefold():
                label = known
                break
    Relation.objects.update_or_create(person=p, defaults=dict(kind=kind, label=label))


def show(p):
    """For the owner only."""
    row = getattr(p, "relation", None)
    return dict(language=p.language, **{name: getattr(p, name) for name in VOICE},
                relation=row.kind if row else "", relationLabel=row.label if row else "")


def printed(p):
    """What the card needs to know. German with "ich" and "du" goes without saying."""
    return {**({"language": p.language} if p.language != "de" else {}),
            **{name: True for name in VOICE if getattr(p, name)}}


def same(name):
    return " ".join(unicodedata.normalize("NFC", name).split()).casefold()


def twice(p, name, day, month):
    """Refuse a second entry for the same person, for example after a double tap.

    Call it inside a transaction: the lock keeps parallel requests apart.
    Entries that already exist twice can still be edited.
    """
    if p.pk and (same(p.name), p.day, p.month) == (same(name), day, month):
        return None
    User.objects.select_for_update().get(pk=p.owner_id)
    others = Person.objects.filter(owner=p.owner_id, day=day, month=month).exclude(pk=p.pk)
    if all(same(other) != same(name) for other in others.values_list("name", flat=True)):
        return None
    return JsonResponse({"error": "Diese Person steht mit diesem Geburtstag schon in deiner Liste."}, status=409)
