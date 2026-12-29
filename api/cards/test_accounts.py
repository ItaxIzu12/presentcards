import json
from datetime import datetime, timezone
from unittest.mock import patch
from django.test import TestCase, Client
from django.contrib.auth.models import User
from django.contrib.sessions.models import Session
from django.conf import settings
from .models import Person, Device, Bucket
from .calendar import token

ADMIN_PASSWORD = 'Owner-Only-Long-Passphrase-37!'
NEW_PASSWORD = 'Friend-Unique-Long-Passphrase-92!'


class AccountManagementTests(TestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser('owner', password=ADMIN_PASSWORD)
        self.friend = User.objects.create_user('friend', password=NEW_PASSWORD)
        self.client.force_login(self.admin)

    def post(self, operation, **data):
        return self.client.post('/api/admin/' + operation,
                                {'adminPassword': ADMIN_PASSWORD, **data},
                                content_type='application/json', secure=True)

    def test_only_active_superusers_can_access(self):
        anonymous = Client()
        self.assertEqual(anonymous.get('/api/admin/users', secure=True).status_code, 401)
        for user in (self.friend, User.objects.create_user('staff', is_staff=True)):
            Bucket.objects.all().delete()
            self.client.force_login(user)
            self.assertEqual(self.client.get('/api/admin/users', secure=True).status_code, 403)
            for op in ('create', 'status', 'password', 'delete'):
                self.assertEqual(self.post(op).status_code, 403)
            self.assertFalse(self.client.get('/api/state', secure=True).json()['isAdmin'])
        self.client.force_login(self.admin)
        self.assertTrue(self.client.get('/api/state', secure=True).json()['isAdmin'])

    def test_listing_contains_no_password_or_birthdays(self):
        Person.objects.create(owner=self.friend, name='Private person', day=1, month=1, zone='UTC', theme='onyx')
        response = self.client.get('/api/admin/users', secure=True)
        self.assertEqual(response.status_code, 200)
        self.assertIn('no-store', response['Cache-Control'])
        self.assertNotIn('Private person', response.content.decode())
        for user in response.json()['users']:
            self.assertEqual(set(user), {'id', 'username', 'active', 'protected', 'lastLogin', 'features'})

    def test_create_normal_user_and_reject_privilege_injection(self):
        self.assertEqual(self.post('create', username='new-friend', password=NEW_PASSWORD).status_code, 200)
        user = User.objects.get(username='new-friend')
        self.assertTrue(user.check_password(NEW_PASSWORD))
        self.assertFalse(user.is_staff or user.is_superuser)
        self.assertTrue(user.is_active)
        self.assertEqual(self.post('create', username='injected', password=NEW_PASSWORD, is_superuser=True).status_code, 400)
        self.assertFalse(User.objects.filter(username='injected').exists())

    def test_invalid_create_and_wrong_confirmation_have_no_side_effects(self):
        for data in ({'username': 'bad name'}, {'username': 'friend'}, {'username': 'short', 'password': 'short'}, {'username': 'wrong', 'adminPassword': 'wrong'}):
            response = self.post('create', **{'password': NEW_PASSWORD, **data})
            self.assertIn(response.status_code, (400, 403))
        self.assertEqual(User.objects.count(), 2)

    def test_self_and_other_admins_are_protected(self):
        other = User.objects.create_superuser('second-owner', password=ADMIN_PASSWORD)
        for user in (self.admin, other):
            Bucket.objects.all().delete()
            self.assertEqual(self.post('status', id=user.pk, active=False).status_code, 403)
            self.assertEqual(self.post('password', id=user.pk, password=NEW_PASSWORD).status_code, 403)
            self.assertEqual(self.post('delete', id=user.pk, confirm=user.username).status_code, 403)
            user.refresh_from_db()
            self.assertTrue(user.is_active)
            self.assertTrue(user.check_password(ADMIN_PASSWORD))

    def test_suspend_reactivate_never_revives_old_sessions(self):
        browser = Client()
        browser.force_login(self.friend)
        old_cookie = browser.cookies[settings.SESSION_COOKIE_NAME].value
        device = Device.objects.create(owner=self.friend, endpoint='https://web.push.apple.com/test', keys={}, zone='UTC', mode='local')
        person = Person.objects.create(owner=self.friend, name='Keep me', day=1, month=1, zone='UTC', theme='onyx')
        self.assertEqual(self.post('status', id=self.friend.pk, active=False).status_code, 200)
        self.assertFalse(Session.objects.filter(session_key=old_cookie).exists())
        self.assertFalse(Device.objects.filter(pk=device.pk).exists())
        self.assertTrue(Person.objects.filter(pk=person.pk).exists())
        self.assertFalse(Client().login(username='friend', password=NEW_PASSWORD))
        self.assertEqual(self.post('status', id=self.friend.pk, active=True).status_code, 200)
        self.assertEqual(browser.get('/api/state', secure=True).json()['user'], '')
        self.assertTrue(Client().login(username='friend', password=NEW_PASSWORD))

    def test_password_reset_revokes_sessions_and_keeps_suspension(self):
        browser = Client()
        browser.force_login(self.friend)
        replacement = 'Replacement-Unique-Password-58!'
        self.friend.is_active = False
        self.friend.save()
        self.assertEqual(self.post('password', id=self.friend.pk, password=replacement).status_code, 200)
        self.friend.refresh_from_db()
        self.assertTrue(self.friend.check_password(replacement))
        self.assertFalse(self.friend.check_password(NEW_PASSWORD))
        self.assertFalse(self.friend.is_active)
        self.friend.is_active = True
        self.friend.save()
        self.assertEqual(browser.get('/api/state', secure=True).json()['user'], '')
        self.assertTrue(Client().login(username='friend', password=replacement))

    def test_csrf_required_for_admin_mutations(self):
        browser = Client(enforce_csrf_checks=True)
        browser.force_login(self.admin)
        data = {'username': 'new-friend', 'password': NEW_PASSWORD, 'adminPassword': ADMIN_PASSWORD}
        self.assertEqual(browser.post('/api/admin/create', data, content_type='application/json', secure=True).status_code, 403)
        csrf = browser.get('/api/state', secure=True).json()['csrf']
        self.assertEqual(browser.post('/api/admin/create', data, content_type='application/json', secure=True,
                         HTTP_X_CSRFTOKEN=csrf, HTTP_ORIGIN='https://unrelated.example').status_code, 403)

    def test_admin_confirmation_attempts_are_rate_limited(self):
        with patch('cards.limit.time.time', return_value=1800000010):
            for _ in range(5):
                self.assertEqual(self.post('status', id=self.friend.pk, active=False, adminPassword='wrong').status_code, 403)
            self.assertEqual(self.post('status', id=self.friend.pk, active=False).status_code, 429)

    def test_delete_requires_typed_username_and_removes_everything(self):
        person = Person.objects.create(owner=self.friend, name='Card', day=19, month=12, zone='UTC', theme='onyx')
        Device.objects.create(owner=self.friend, endpoint='https://push.example/x', keys={}, zone='UTC', mode='smart')
        session = Client()
        session.force_login(self.friend)
        for data in ({'confirm': 'Friend'}, {'confirm': ''}, {'confirm': 'friend', 'adminPassword': 'wrong'}):
            Bucket.objects.all().delete()
            self.assertIn(self.post('delete', id=self.friend.pk, **data).status_code, (400, 403))
            self.assertTrue(User.objects.filter(pk=self.friend.pk).exists())
        with patch('cards.views.now', return_value=datetime(2026, 12, 19, 12, tzinfo=timezone.utc)):
            link = token(person, 2026)
            response = self.post('delete', id=self.friend.pk, confirm='friend')
            self.assertEqual(response.status_code, 200)
            self.assertNotIn('friend', [u['username'] for u in response.json()['users']])
            self.assertFalse(Person.objects.filter(pk=person.pk).exists())
            self.assertFalse(Device.objects.filter(owner_id=self.friend.pk).exists())
            self.assertFalse(session.get('/api/state', secure=True).json().get('user'))
            guest = Client()
            self.assertEqual(guest.post('/api/card', {'link': link}, content_type='application/json', secure=True).status_code, 404)

    def test_cards_of_suspended_owner_are_unavailable(self):
        person = Person.objects.create(owner=self.friend, name='Card', day=19, month=12, zone='UTC', theme='onyx')
        with patch('cards.views.now', return_value=datetime(2026, 12, 19, 12, tzinfo=timezone.utc)):
            link = token(person, 2026)
            guest = Client()
            self.assertEqual(guest.post('/api/card', {'link': link}, content_type='application/json', secure=True).status_code, 200)
            self.post('status', id=self.friend.pk, active=False)
            self.assertEqual(guest.post('/api/card', {'link': link}, content_type='application/json', secure=True).status_code, 404)
            self.post('status', id=self.friend.pk, active=True)
            self.assertEqual(guest.post('/api/card', {'link': link}, content_type='application/json', secure=True).status_code, 200)

    def test_inactive_accounts_receive_no_push(self):
        from worker import tick
        self.friend.is_active = False
        self.friend.save()
        Person.objects.create(owner=self.friend, name='Today', day=19, month=12, zone='UTC', theme='onyx')
        Device.objects.create(owner=self.friend, endpoint='https://web.push.apple.com/test', keys={}, zone='UTC', mode='local')
        with patch('worker.now', return_value=datetime(2026, 12, 19, 12, tzinfo=timezone.utc)), patch('worker.webpush') as push:
            tick()
            push.assert_not_called()
