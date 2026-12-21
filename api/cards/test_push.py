from unittest.mock import patch, Mock
from django.test import TestCase, Client
from django.contrib.auth.models import User
from pywebpush import WebPushException
from .models import Device, Bucket


class PushTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_superuser('push-owner')
        self.client.force_login(self.user)
        self.device = Device.objects.create(owner=self.user, endpoint='https://fcm.googleapis.com/test',
                                            keys={'auth': 'dummy', 'p256dh': 'dummy'}, zone='Europe/Berlin', hour=9, mode='local')

    def post(self, op, **extra):
        return self.client.post('/api/' + op, {'endpoint': self.device.endpoint, **extra}, content_type='application/json', secure=True)

    def test_status_checks_ownership_and_saved_preferences(self):
        status = self.post('push-status').json()
        self.assertEqual({k: status[k] for k in ('active', 'hour', 'mode', 'showName', 'today')},
                         {'active': True, 'hour': 9, 'mode': 'local', 'showName': False, 'today': []})
        self.client.force_login(User.objects.create_superuser('other'))
        self.assertFalse(self.post('push-status').json()['active'])
        with patch('cards.views.webpush') as send:
            self.assertEqual(self.post('push-test').status_code, 404)
            send.assert_not_called()
        self.client.logout()
        self.assertEqual(self.post('push-status').status_code, 401)
        self.assertEqual(self.post('push-test').status_code, 401)

    @patch.dict('os.environ', VAPID_PRIVATE='dummy', CONTACT='owner@example.com')
    @patch('cards.views.webpush')
    def test_real_transport_and_rate_limit(self, send):
        for _ in range(3):
            self.assertEqual(self.post('push-test').json(), {'sent': True})
        self.assertEqual(send.call_args.kwargs['data'], 'test')
        self.assertEqual(send.call_args.kwargs['subscription_info']['endpoint'], self.device.endpoint)
        self.assertEqual(self.post('push-test').status_code, 429)
        self.assertEqual(send.call_count, 3)

    @patch.dict('os.environ', VAPID_PRIVATE='dummy', CONTACT='owner@example.com')
    @patch('cards.views.webpush')
    def test_expired_subscription_and_temporary_failure(self, send):
        send.side_effect = WebPushException('unavailable', response=Mock(status_code=503))
        self.assertEqual(self.post('push-test').status_code, 502)
        self.assertTrue(Device.objects.filter(pk=self.device.pk).exists())
        send.side_effect = WebPushException('expired', response=Mock(status_code=410))
        self.assertEqual(self.post('push-test').status_code, 410)
        self.assertFalse(self.post('push-status').json()['active'])

    def test_csrf_required(self):
        client = Client(enforce_csrf_checks=True)
        client.force_login(self.user)
        self.assertEqual(client.post('/api/push-test', {'endpoint': self.device.endpoint}, content_type='application/json', secure=True).status_code, 403)

    @patch('cards.views.webpush')
    def test_normal_and_staff_users_cannot_send_even_to_own_device(self, send):
        for staff in (False, True):
            user = User.objects.create_user('regular-' + str(staff), is_staff=staff)
            self.device.owner = user
            self.device.save()
            self.client.force_login(user)
            self.assertTrue(self.post('push-status').json()['active'])
            self.assertEqual(self.post('push-test').status_code, 403)
        send.assert_not_called()
