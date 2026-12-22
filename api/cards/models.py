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
    message_until = m.DateTimeField(null=True)
    salt = m.UUIDField(default=uuid.uuid4)


class Device(m.Model):
    owner = m.ForeignKey(User, on_delete=m.CASCADE)
    endpoint = m.CharField(max_length=2048, unique=True)
    keys = m.JSONField()
    zone = m.CharField(max_length=64)
    hour = m.PositiveSmallIntegerField(default=8)
    mode = m.CharField(max_length=16)


class Notice(m.Model):
    """One reminder for one device, birthday occurrence and kind.

    Lifecycle: scheduled (asked for again) → sending (claimed, with a lease)
    → delivered, or retry → … → failed. Open reminders become expired when the
    card expires. "delivered" means the push service accepted the message;
    it never proves that the device showed it or that anyone read it.
    "received" is set only when the service worker confirms it got the push.
    """
    attempts = m.IntegerField(default=1)
    retry_at = m.DateTimeField(null=True)
    device = m.ForeignKey(Device, on_delete=m.CASCADE)
    person = m.ForeignKey(Person, on_delete=m.CASCADE)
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
        unique_together = ("device", "person", "year", "kind")
        indexes = [m.Index(fields=["status"], name="cards_notice_status")]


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
