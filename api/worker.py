import json
import os, time, logging
from datetime import datetime, timedelta, timezone
import wsgi
from django.utils.timezone import now
from django.db import close_old_connections
from django.contrib.sessions.models import Session
from zoneinfo import ZoneInfo
from pywebpush import webpush, WebPushException
from cards.models import Device, Notice, Person, Bucket
from cards.calendar import window
from cards.push import subscription_keys


def due(d, p, t):
    local = t.astimezone(ZoneInfo(d.zone))
    for year in range(local.year - 1, local.year + 2):
        start, end = window(p, year)
        if t >= end:
            continue

        morning = (
            datetime.combine(start.date(), datetime.min.time(), local.tzinfo)
            .replace(hour=d.hour)
            .astimezone(timezone.utc)
        )
        recommended = start.replace(hour=8 if d.mode == "smart" else d.hour).astimezone(
            timezone.utc
        )
        if d.mode != "recipient" and t >= morning:
            yield year, "local", end
        if t >= recommended and (
            d.mode == "recipient"
            or (
                d.mode == "smart"
                and recommended > morning + timedelta(hours=1)
                and t < recommended + timedelta(hours=1)
            )
        ):
            yield year, "recipient", end


def retry(n, t, response=None):
    if n.attempts >= 4:
        return
    delay = 60 * 4 ** (n.attempts - 1)
    if response is not None:
        if response.status_code < 500 and response.status_code not in (408, 429):
            return
        header = response.headers.get("Retry-After", "0")
        if not header.isdigit() or len(header) > 6:
            return
        delay = max(delay, int(header))
    n.retry_at = t + timedelta(seconds=delay)
    n.save(update_fields=["retry_at"])


def tick():
    t = now()
    Person.objects.filter(message_until__lte=t).update(headline="", message="", message_until=None)
    Bucket.objects.filter(minute__lt=int(t.timestamp()) // 60 - 2).delete()
    Session.objects.filter(expire_date__lt=t).delete()
    Notice.objects.filter(year__lt=t.year - 1).delete()
    for d in Device.objects.filter(owner__is_active=True):
        for p in Person.objects.filter(owner=d.owner):
            for y, kind, end in due(d, p, t):
                n, new = Notice.objects.get_or_create(
                    device=d, person=p, year=y, kind=kind
                )
                if not new:
                    if not n.retry_at or n.retry_at > t:
                        continue
                    if not Notice.objects.filter(pk=n.pk, retry_at=n.retry_at).update(
                        attempts=n.attempts + 1, retry_at=None
                    ):
                        continue
                    n.attempts += 1
                try:
                    webpush(
                        subscription_info=dict(endpoint=d.endpoint, keys=subscription_keys(d)),
                        data=(json.dumps({"id": str(p.pk), "name": p.name}, ensure_ascii=False)
                              if d.keys.get("showName") is True else str(p.pk)),
                        vapid_private_key=os.environ["VAPID_PRIVATE"],
                        vapid_claims={"sub": "mailto:" + os.environ["CONTACT"]},
                        ttl=max(0, min(3600, int((end - now()).total_seconds()))),
                        timeout=10,
                    )
                except WebPushException as e:
                    if e.response is not None and e.response.status_code in (404, 410):
                        d.delete()
                        break
                    retry(n, t, e.response)
                    logging.warning("Push delivery failed")
                except Exception:
                    retry(n, t)
                    logging.warning("Check push keys and network")
            if not d.pk:
                break


if __name__ == "__main__":
    while True:
        close_old_connections()
        tick()
        time.sleep(30)
