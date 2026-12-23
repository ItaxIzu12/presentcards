"""Container health checks and a short status report. No personal data.

    python healthcheck.py api      the API answers and reaches the database
    python healthcheck.py worker   the push worker has a recent heartbeat
    python healthcheck.py report   counts as JSON for scripts/check_health.py

It asks the running service from inside its container, so no health route has
to exist that could become public by accident.
"""
import http.client
import json
import sys
from datetime import timedelta


def api():
    """A real request through all middleware. The rate limiter writes to the database."""
    from django.conf import settings
    connection = http.client.HTTPConnection("127.0.0.1", 8000, timeout=5)
    connection.request("GET", "/api/csrf", headers={
        "Host": settings.ALLOWED_HOSTS[0], "X-Forwarded-Proto": "https"})
    return connection.getresponse().status == 200


def worker_age(t):
    """Seconds since the last heartbeat, or None if there never was one."""
    from cards.models import WorkerState
    beat = WorkerState.objects.filter(pk=1).values_list("beat", flat=True).first()
    return None if beat is None else max(0, int((t - beat).total_seconds()))


def overdue(t):
    """Reminders the worker should have taken up at least SENDER_LIMIT ago."""
    from itertools import chain
    from cards.reminders import SENDER_LIMIT, claimable, reminders_of
    from worker import candidates, occasion_candidates
    late, count = t - SENDER_LIMIT, 0
    for d, p, year, kind, at, end in chain(candidates(t), occasion_candidates(t)):
        n = reminders_of(d, p).filter(year=year, kind=kind).first()
        # A retry that has just become due is on time, however old the reminder is.
        count += claimable(n.status, n.retry_at, n.lease_until, n.due_at, late) if n else at <= late
    return count


def report(t):
    from cards.models import Notice, OccasionNotice

    def ended(status):
        return sum(model.objects.filter(due_at__gte=t - timedelta(days=1), delivered=None, status=status).count()
                   for model in (Notice, OccasionNotice))

    return dict(
        workerAge=worker_age(t),
        overdue=overdue(t),
        failed=ended("failed"),
        expired=ended("expired"),
    )


def main(mode):
    if mode == "api":
        return api()
    import wsgi  # noqa: F401  (sets up Django)
    from django.utils.timezone import now
    from cards.reminders import SENDER_LIMIT
    if mode == "worker":
        age = worker_age(now())
        return age is not None and age <= SENDER_LIMIT.total_seconds()
    if mode == "report":
        print(json.dumps(report(now())))
        return True
    raise SystemExit("Aufruf: python healthcheck.py api | worker | report")


if __name__ == "__main__":
    try:
        healthy = main(sys.argv[1] if len(sys.argv) > 1 else "")
    except Exception as e:
        # Only the type: database errors can quote row values.
        sys.exit("unhealthy: " + type(e).__name__)
    sys.exit(0 if healthy else 1)
