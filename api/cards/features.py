"""Which accounts may use a function that is not open to everybody.

The only place that decides this. It knows no prices and no plans: a release is
given by hand in the account administration. Should Sealday ever sell anything,
whatever is paid for creates the same rows, and nothing else has to change.

Never list here what people already have. Birthdays, reminders, cards and the
export of one's own data stay open to every account, see BETA.md.
"""
from .models import Release

FEATURES = ("invite",)  # hand out a few invitations, see invites.py


def released(user):
    """The functions opened for this account, in a fixed order."""
    if not user.is_authenticated:
        return []
    own = set(Release.objects.filter(owner=user).values_list("feature", flat=True))
    return [name for name in FEATURES if name in own]


def allowed(user, feature):
    if feature not in FEATURES:
        raise KeyError(feature)
    return user.is_active and Release.objects.filter(owner=user, feature=feature).exists()


def give(user, feature, on):
    if feature not in FEATURES or type(on) is not bool:
        raise ValueError
    if on:
        Release.objects.get_or_create(owner=user, feature=feature)
    else:
        Release.objects.filter(owner=user, feature=feature).delete()
