"""Run inside Django's temporary test database, with outbound push replaced."""
import os
import statistics
import time
from datetime import datetime, date, timedelta, timezone
from unittest.mock import patch

import django
django.setup()
from django.contrib.auth.models import User
from django.db import connection
from django.test import RequestFactory
from django.test.utils import setup_databases, teardown_databases
from cards.models import Person, Device
from cards.views import state
import worker


def measure(label, function, repeats=3):
    runs = []
    for _ in range(repeats):
        count = 0
        def count_query(execute, sql, params, many, context):
            nonlocal count
            count += 1
            return execute(sql, params, many, context)
        with connection.execute_wrapper(count_query):
            start = time.perf_counter()
            result = function()
            runs.append((time.perf_counter() - start) * 1000)
    print(label, 'median_ms', round(statistics.median(runs), 2), 'sql', count,
          'body_bytes', len(getattr(result, 'content', b'')), flush=True)
    return result


def run():
    users = User.objects.bulk_create([User(username=f'bench{i}') for i in range(500)])
    zones = ['Europe/Berlin', 'America/New_York', 'Asia/Tokyo', 'UTC']
    Device.objects.bulk_create([Device(owner=u, endpoint=f'https://example.invalid/{i}/{j}',
        keys={}, zone=zones[i % 4], mode='local', hour=8)
        for i,u in enumerate(users) for j in range(2)])
    for i in range(0, 50000, 1000):
        batch = []
        for n in range(i, i + 1000):
            day = date(2027, 1, 1) + timedelta(days=n % 365)
            batch.append(Person(owner=users[n // 100], name=f'Test {n}', day=day.day,
                                month=day.month, zone=zones[(n // 100) % 4], theme='jade'))
        Person.objects.bulk_create(batch)
    with connection.cursor() as c:
        for table in ('cards_person','cards_device','auth_user'):
            c.execute('ANALYZE ' + table)
    instant = datetime(2027, 3, 15, 13, tzinfo=timezone.utc)
    sent = []
    def dummy(**kwargs):
        sent.append((kwargs['subscription_info']['endpoint'], kwargs['data']))
    with patch('worker.now',return_value=instant), patch('worker.webpush',dummy), patch.dict(
            os.environ, VAPID_PRIVATE='dummy',CONTACT='test@example.invalid'):
        measure('first tick',worker.tick,1)
        first = len(sent)
        measure('repeat tick',worker.tick)
        assert len(sent) == first == len(set(sent)) == 274, (first,len(sent))
        print('unique sends', first)
    factory = RequestFactory()
    def read():
        request = factory.get('/api/state',secure=True,HTTP_IF_NONE_MATCH=tag)
        request.user = users[0]
        request.session = {}
        request.META['CSRF_COOKIE'] = 'a'*32
        return state(request)
    tag = ''
    response = measure('full state',read,20)
    tag = response.get('ETag','')
    measure('unchanged state',read,50)


if __name__ == '__main__':
    if os.environ.get("SEALDAY_BENCHMARK") != "isolated":
        raise SystemExit("Use scripts/benchmark-reminders.sh with its disposable database")
    config = setup_databases(verbosity=0, interactive=True)
    try:
        run()
    finally:
        teardown_databases(config, verbosity=0)
