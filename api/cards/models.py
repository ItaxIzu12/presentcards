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
    # The voice of the card, see relations.py. Printed, so not private.
    language = m.CharField(max_length=8, default="de", db_default="de")
    formal = m.BooleanField(default=False, db_default=False)
    plural = m.BooleanField(default=False, db_default=False)  # twins or a couple: "ihr" instead of "du"
    we = m.BooleanField(default=False, db_default=False)  # from several senders: "wir" instead of "ich"


class Relation(m.Model):
    """How the account knows this person. No row means nobody said. Never public."""
    person = m.OneToOneField(Person, on_delete=m.CASCADE, related_name="relation")
    kind = m.CharField(max_length=12)  # see KINDS in relations.py
    label = m.CharField(max_length=30, blank=True, default="", db_default="")  # only for "custom"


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

    The card goes either to a saved person, whose name and time zone count, or
    to a recipient of its own (a family, a team). Then the account, the name
    and the time zone are here. The database refuses anything in between.
    """
    person = m.ForeignKey(Person, null=True, on_delete=m.CASCADE)
    account = m.ForeignKey(User, null=True, on_delete=m.CASCADE)  # only without a person
    own_zone = m.CharField(max_length=64, blank=True, default="", db_default="")  # only without a person
    kind = m.CharField(max_length=12)  # see KINDS in occasions.py
    label = m.CharField(max_length=60, blank=True, default="")  # custom and milestone
    day = m.PositiveSmallIntegerField()
    month = m.PositiveSmallIntegerField()
    # Everything below came later: database defaults keep the previous release working.
    year = m.PositiveSmallIntegerField(null=True)  # only for an event that happens once
    # How it repeats, only without a year. "rule" takes the place of the day,
    # see RULE in calendar.py; day and month then hold its date when it was
    # saved. "every" is the number of years from one to the next, counted from "since".
    rule = m.CharField(max_length=12, blank=True, default="", db_default="")
    every = m.PositiveSmallIntegerField(default=1, db_default=1)
    since = m.PositiveSmallIntegerField(null=True)
    region = m.CharField(max_length=2, blank=True, default="", db_default="")  # only for Father's Day
    # The card. Empty means: the person's name, the first design, the standard
    # text. Without a person the recipient is never empty.
    recipient = m.CharField(max_length=80, blank=True, default="", db_default="")
    theme = m.CharField(max_length=20, blank=True, default="", db_default="")
    language = m.CharField(max_length=8, default="de", db_default="de")
    plural = m.BooleanField(default=False, db_default=False)  # for several recipients: "ihr" instead of "du"
    formal = m.BooleanField(default=False, db_default=False)  # German only: "Sie", for one or several
    we = m.BooleanField(default=False, db_default=False)  # from several senders: "wir" instead of "ich"
    headline = m.CharField(max_length=90, blank=True, default="", db_default="")
    message = m.CharField(max_length=1200, blank=True, default="", db_default="")
    closing = m.CharField(max_length=60, blank=True, default="", db_default="")
    signature = m.CharField(max_length=60, blank=True, default="", db_default="")
    message_until = m.DateTimeField(null=True)
    salt = m.UUIDField(null=True, default=uuid.uuid4)

    class Meta:
        constraints = [m.CheckConstraint(
            name="cards_occasion_one_recipient",
            condition=m.Q(person__isnull=False, account=None, own_zone="")
            | (m.Q(person=None, account__isnull=False) & ~m.Q(own_zone="") & ~m.Q(recipient="")))]

    @classmethod
    def of(cls, user):
        """Everything this account entered, with and without a person."""
        return cls.objects.filter(m.Q(person__owner=user) | m.Q(account=user)).select_related("person")

    @property
    def zone(self):
        return self.person.zone if self.person else self.own_zone

    @property
    def owner_id(self):
        return self.person.owner_id if self.person else self.account_id

    @property
    def name(self):
        """What the account calls the recipient. On the card "recipient" comes first."""
        return self.person.name if self.person else self.recipient


class HiddenHoliday(m.Model):
    """A holiday an account does not want to be offered, see traditions.py."""
    owner = m.ForeignKey(User, on_delete=m.CASCADE)
    kind = m.CharField(max_length=12)

    class Meta:
        unique_together = ("owner", "kind")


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


class OccasionLead(m.Model):
    """The same for a personal occasion. Not for holidays: many cards share one.

    A table of its own, as a previous release expects a person in EarlyReminder.
    """
    occasion = m.OneToOneField(Occasion, on_delete=m.CASCADE, related_name="early")
    days = m.PositiveSmallIntegerField()

    @property
    def person_id(self):
        return self.occasion.person_id

    @property
    def zone(self):
        return self.occasion.zone

    @property
    def owner_id(self):
        return self.occasion.owner_id

    @property
    def kind(self):
        return self.occasion.kind

    @property
    def day(self):
        return self.occasion.day

    @property
    def month(self):
        return self.occasion.month

    @property
    def year(self):
        return self.occasion.year

    @property
    def rule(self):
        return self.occasion.rule

    @property
    def every(self):
        return self.occasion.every

    @property
    def since(self):
        return self.occasion.since


class ReminderChoice(m.Model):
    """How one birthday or personal occasion differs from the usual reminder.

    No row means: like everything else, at the hour of the device. It counts
    on all devices of the account. See choices.py.
    """
    person = m.OneToOneField(Person, null=True, on_delete=m.CASCADE, related_name="choice")
    occasion = m.OneToOneField(Occasion, null=True, on_delete=m.CASCADE, related_name="choice")
    hour = m.PositiveSmallIntegerField(null=True)  # instead of the hour of the device
    muted = m.BooleanField(default=False, db_default=False)  # nothing on the day itself

    class Meta:
        constraints = [m.CheckConstraint(
            name="cards_choice_one_subject",
            condition=m.Q(person__isnull=False, occasion=None) | m.Q(person=None, occasion__isnull=False))]


class Reminder(m.Model):
    """One reminder for one device, yearly date and kind.

    Lifecycle: scheduled (asked for again) → sending (claimed, with a lease)
    → delivered, or retry → … → failed. Open reminders become expired when the
    day is over. "delivered" means the push service accepted the message;
    it never proves that the device showed it or that anyone read it.
    "received" is set only when the service worker confirms it got the push.
    "passed" was due before this device signed up and is not sent.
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


class HolidayNotice(Reminder):
    """The reminder of a public holiday, one for all of its cards, see holidays.py.

    Not tied to an occasion: deleting or adding a card must not bring it back.
    """
    holiday = m.CharField(max_length=16)  # "christmas", "fathersday-at"

    class Meta:
        # Without "kind": there is no second one under any time zone rule.
        unique_together = ("device", "holiday", "year")
        indexes = [m.Index(fields=["status"], name="cards_holidaynotice_status")]


class EarlyNotice(Reminder):
    """A reminder ahead of a birthday. In Notice it would pass for the birthday's own."""
    early = m.ForeignKey(EarlyReminder, on_delete=m.CASCADE)

    class Meta:
        unique_together = ("device", "early", "year", "kind")
        indexes = [m.Index(fields=["status"], name="cards_earlynotice_status")]


class LeadNotice(Reminder):
    """A reminder ahead of a personal occasion."""
    lead = m.ForeignKey(OccasionLead, on_delete=m.CASCADE)

    class Meta:
        unique_together = ("device", "lead", "year", "kind")
        indexes = [m.Index(fields=["status"], name="cards_leadnotice_status")]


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


class Release(m.Model):
    """A function opened for this account only, see features.py. No price, no plan."""
    owner = m.ForeignKey(User, on_delete=m.CASCADE)
    feature = m.CharField(max_length=24)
    created = m.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("owner", "feature")


class Feedback(m.Model):
    """What someone wrote to the operator. Only ever sent by hand."""
    owner = m.ForeignKey(User, on_delete=m.CASCADE)
    kind = m.CharField(max_length=8)  # see KINDS in feedback.py
    text = m.CharField(max_length=2000)
    details = m.CharField(max_length=500, blank=True, default="")  # shown before sending, optional
    created = m.DateTimeField(auto_now_add=True)
    done = m.DateTimeField(null=True)
