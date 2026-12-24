from django.db import models as m
from django.contrib.auth.models import User
import uuid


class Person(m.Model):
    owner = m.ForeignKey(User, on_delete=m.CASCADE)
    name = m.CharField(max_length=80)
    day = m.PositiveSmallIntegerField()
    month = m.PositiveSmallIntegerField()
    zone = m.CharField(max_length=64)
    theme = m.CharField(max_length=20)
    rotation = m.CharField(max_length=12, default="fixed")
    rotation_start = m.PositiveSmallIntegerField(null=True)
    headline = m.CharField(max_length=90, blank=True, default="")
    message = m.CharField(max_length=1200, blank=True)
    signature = m.CharField(max_length=60, blank=True, default="", db_default="")
    message_until = m.DateTimeField(null=True)
    salt = m.UUIDField(default=uuid.uuid4)


class Device(m.Model):
    owner = m.ForeignKey(User, on_delete=m.CASCADE)
    endpoint = m.CharField(max_length=2048, unique=True)
    keys = m.JSONField()
    zone = m.CharField(max_length=64)
    hour = m.PositiveSmallIntegerField(default=8)
    mode = m.CharField(max_length=16)


class Occasion(m.Model):
    """An occasion besides the birthday, with a card of its own.

    calendar.py knows when it takes place. Day and month are always filled;
    for a movable holiday they hold the date it had when it was saved, which
    only a previous release still reads. The label never leaves the account.
    """
    person = m.ForeignKey(Person, on_delete=m.CASCADE)
    kind = m.CharField(max_length=12)  # see KINDS in occasions.py
    label = m.CharField(max_length=60, blank=True, default="")  # custom and milestone
    day = m.PositiveSmallIntegerField()
    month = m.PositiveSmallIntegerField()
    # Everything below came later: database defaults keep the previous release working.
    year = m.PositiveSmallIntegerField(null=True)  # only for an event that happens once
    region = m.CharField(max_length=2, blank=True, default="", db_default="")  # only for Father's Day
    # The card. Empty means: the person's name, the first design, the standard text.
    recipient = m.CharField(max_length=80, blank=True, default="", db_default="")
    theme = m.CharField(max_length=20, blank=True, default="", db_default="")
    language = m.CharField(max_length=2, default="de", db_default="de")
    headline = m.CharField(max_length=90, blank=True, default="", db_default="")
    message = m.CharField(max_length=1200, blank=True, default="", db_default="")
    closing = m.CharField(max_length=60, blank=True, default="", db_default="")
    signature = m.CharField(max_length=60, blank=True, default="", db_default="")
    message_until = m.DateTimeField(null=True)
    salt = m.UUIDField(null=True, default=uuid.uuid4)

    @property
    def zone(self):
        return self.person.zone

    @property
    def owner_id(self):
        return self.person.owner_id


class Signer(m.Model):
    """One sender on a birthday card or on the card of an occasion, see senders.py."""
    person = m.ForeignKey(Person, null=True, on_delete=m.CASCADE, related_name="signers")
    occasion = m.ForeignKey(Occasion, null=True, on_delete=m.CASCADE, related_name="signers")
    position = m.PositiveSmallIntegerField()
    name = m.CharField(max_length=60)
    style = m.CharField(max_length=12)
    drawing = m.CharField(max_length=1400, blank=True, default="")

    class Meta:
        ordering = ["position", "pk"]
        constraints = [m.CheckConstraint(
            name="cards_signer_one_card",
            condition=m.Q(person__isnull=False, occasion=None) | m.Q(person=None, occasion__isnull=False))]


class EarlyReminder(m.Model):
    """An extra reminder some days before the birthday. No row means none.

    Private like an occasion: it has the owner, date and zone of its person.
    """
    person = m.OneToOneField(Person, on_delete=m.CASCADE, related_name="early")
    days = m.PositiveSmallIntegerField()

    @property
    def zone(self):
        return self.person.zone

    @property
    def owner_id(self):
        return self.person.owner_id

    @property
    def day(self):
        return self.person.day

    @property
    def month(self):
        return self.person.month


class Reminder(m.Model):
    """One reminder for one device, yearly date and kind.

    Lifecycle: scheduled (asked for again) → sending (claimed, with a lease)
    → delivered, or retry → … → failed. Open reminders become expired when the
    day is over. "delivered" means the push service accepted the message;
    it never proves that the device showed it or that anyone read it.
    "received" is set only when the service worker confirms it got the push.
    """
    attempts = m.IntegerField(default=1)
    retry_at = m.DateTimeField(null=True)
    device = m.ForeignKey(Device, on_delete=m.CASCADE)
    year = m.IntegerField()
    kind = m.CharField(max_length=16)
    delivered = m.DateTimeField(null=True)
    # Database defaults keep the previous release working after a rollback.
    status = m.CharField(max_length=12, default="sending", db_default="sending")
    due_at = m.DateTimeField(null=True)
    lease_until = m.DateTimeField(null=True)
    # Only an HTTP status code or a short word such as "network", never a body.
    error = m.CharField(max_length=16, blank=True, default="", db_default="")
    received = m.DateTimeField(null=True)

    class Meta:
        abstract = True


class Notice(Reminder):
    """A birthday reminder."""
    person = m.ForeignKey(Person, on_delete=m.CASCADE)

    class Meta:
        unique_together = ("device", "person", "year", "kind")
        indexes = [m.Index(fields=["status"], name="cards_notice_status")]


class OccasionNotice(Reminder):
    """A reminder of an occasion. A table of its own, see occasions.py."""
    occasion = m.ForeignKey(Occasion, on_delete=m.CASCADE)

    class Meta:
        unique_together = ("device", "occasion", "year", "kind")
        indexes = [m.Index(fields=["status"], name="cards_occasionnotice_status")]


class EarlyNotice(Reminder):
    """A reminder ahead of a birthday. In Notice it would pass for the birthday's own."""
    early = m.ForeignKey(EarlyReminder, on_delete=m.CASCADE)

    class Meta:
        unique_together = ("device", "early", "year", "kind")
        indexes = [m.Index(fields=["status"], name="cards_earlynotice_status")]


class WorkerState(m.Model):
    """Heartbeat and counters of the push worker. No personal data."""
    id = m.PositiveSmallIntegerField(primary_key=True, default=1)
    started = m.DateTimeField(null=True)
    beat = m.DateTimeField(null=True)
    outages = m.PositiveIntegerField(default=0)
    longest_gap = m.PositiveIntegerField(default=0)
    invalid_subscriptions = m.PositiveIntegerField(default=0)


class Bucket(m.Model):
    key = m.CharField(primary_key=True, max_length=64)
    minute = m.BigIntegerField(db_index=True)
    hits = m.IntegerField()


class StatisticsOwner(m.Model):
    id = m.PositiveSmallIntegerField(primary_key=True, default=1)
    owner = m.ForeignKey(User, on_delete=m.CASCADE)


class ThemeTotal(m.Model):
    theme = m.CharField(primary_key=True, max_length=20)
    shared = m.PositiveBigIntegerField(default=0)
    copied = m.PositiveBigIntegerField(default=0)


class CardEvent(m.Model):
    """One row per card occurrence and kind: no recipient data, no repeats."""
    person = m.ForeignKey(Person, on_delete=m.CASCADE)
    year = m.IntegerField()
    kind = m.CharField(max_length=12)  # shared, opened or interest
    at = m.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        unique_together = ("person", "year", "kind")


class Invite(m.Model):
    """Single-use sign-up link. Only the SHA-256 digest of the token is stored."""
    digest = m.CharField(max_length=64, unique=True)
    created_by = m.ForeignKey(User, null=True, on_delete=m.SET_NULL, related_name="+")
    created = m.DateTimeField(auto_now_add=True)
    expires = m.DateTimeField()
    used_by = m.OneToOneField(User, null=True, on_delete=m.SET_NULL, related_name="+")
    used = m.DateTimeField(null=True)
