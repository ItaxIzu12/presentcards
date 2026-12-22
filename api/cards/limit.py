import time
from django.db import connection
from django.conf import settings
from django.http import JsonResponse
from django.utils.crypto import salted_hmac


class Limit:
    def __init__(self, get_response):
        self.next = get_response

    def __call__(self, r):
        now = int(time.time())
        ip = r.META.get("HTTP_X_REAL_IP", r.META.get("REMOTE_ADDR", ""))
        for scope, cap in [
            ("all", 120),
            *(
                [("login", 5)]
                if r.path in ("/api/login", "/api/register")
                or (r.path.startswith(("/api/admin/", "/api/account/")) and r.method == "POST")
                else [("push-test", 3)]
                if r.path == "/api/push-test"
                else [("push-reschedule", 6)]
                if r.path == "/api/push-reschedule"
                else [("push-receipt", 30)]
                if r.path == "/api/push-receipt"
                else [("card", 30)]
                if r.path in ("/api/card", "/api/card-interest")
                else []
            ),
        ]:
            key = salted_hmac(
                getattr(settings, "RATE_LIMIT_NAMESPACE", "") + scope,
                ip + ":" + str(now // 60), algorithm="sha256"
            ).hexdigest()
            with connection.cursor() as c:
                c.execute(
                    """INSERT INTO cards_bucket (key,minute,hits) VALUES (%s,%s,1)
    ON CONFLICT (key) DO UPDATE SET hits=cards_bucket.hits+1 RETURNING hits""",
                    [key, now // 60],
                )
                if c.fetchone()[0] > cap:
                    return JsonResponse(
                        {"error": "Zu viele Anfragen"},
                        status=429,
                        headers={"Retry-After": str(60 - now % 60)},
                    )
        return self.next(r)
