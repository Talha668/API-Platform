"""
Tests for the webhooks app.
"""
from unittest.mock import patch, MagicMock

from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from django.test import TestCase

from apps.common.choices import WebhookEvent
from apps.projects.models import Project
from apps.api_keys.models import APIKey

from .models import Webhook, WebhookDelivery
from .services import trigger_webhooks, compute_signature

User = get_user_model()


class WebhookAPITestCase(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user(
            email='owner@test.com', password='TestPass123!'
        )
        self.other = User.objects.create_user(
            email='other@test.com', password='TestPass123!'
        )
        self.project = Project.objects.create(name='Hooked', owner=self.owner)
        self.client = APIClient()
        self.client.force_authenticate(self.owner)
        self.other_client = APIClient()
        self.other_client.force_authenticate(self.other)


class WebhookCRUDTests(WebhookAPITestCase):
    def test_create_webhook(self):
        response = self.client.post(
            f'/api/webhooks/projects/{self.project.id}/webhooks/',
            {
                'name': 'hooks',
                'url': 'https://example.com/hook',
                'events': [WebhookEvent.API_KEY_CREATED],
            },
            format='json',
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Webhook.objects.count(), 1)
        # Secret must never be exposed in the API response
        self.assertNotIn('secret', response.data)

    def test_create_webhook_requires_event(self):
        response = self.client.post(
            f'/api/webhooks/projects/{self.project.id}/webhooks/',
            {'name': 'hooks', 'url': 'https://example.com/hook', 'events': []},
            format='json',
        )
        self.assertEqual(response.status_code, 400)

    def test_create_webhook_rejects_unknown_event(self):
        response = self.client.post(
            f'/api/webhooks/projects/{self.project.id}/webhooks/',
            {
                'name': 'hooks',
                'url': 'https://example.com/hook',
                'events': ['not.an.event'],
            },
            format='json',
        )
        self.assertEqual(response.status_code, 400)

    def test_create_webhook_rejects_loopback_url(self):
        response = self.client.post(
            f'/api/webhooks/projects/{self.project.id}/webhooks/',
            {
                'name': 'hooks',
                'url': 'http://localhost:9000/hook',
                'events': [WebhookEvent.WEBHOOK_TEST],
            },
            format='json',
        )
        self.assertEqual(response.status_code, 400)

    def test_non_owner_cannot_list_webhooks(self):
        response = self.other_client.get(
            f'/api/webhooks/projects/{self.project.id}/webhooks/'
        )
        self.assertEqual(response.status_code, 403)

    def test_list_webhooks(self):
        Webhook.objects.create(
            project=self.project,
            name='w1',
            url='https://example.com/hook',
            events=[WebhookEvent.API_KEY_CREATED],
        )
        response = self.client.get(
            f'/api/webhooks/projects/{self.project.id}/webhooks/'
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)

    def test_delete_webhook(self):
        webhook = Webhook.objects.create(
            project=self.project,
            name='w1',
            url='https://example.com/hook',
            events=[WebhookEvent.API_KEY_CREATED],
        )
        response = self.client.delete(
            f'/api/webhooks/projects/{self.project.id}/webhooks/{webhook.id}/'
        )
        self.assertEqual(response.status_code, 204)
        self.assertEqual(Webhook.objects.count(), 0)


class WebhookDeliveryTests(WebhookAPITestCase):
    def _make_webhook(self):
        return Webhook.objects.create(
            project=self.project,
            name='w1',
            url='https://example.com/hook',
            events=[WebhookEvent.WEBHOOK_TEST, WebhookEvent.API_KEY_REVOKED],
        )

    @patch('apps.webhooks.services.requests.post')
    def test_successful_delivery(self, mock_post):
        mock_resp = MagicMock(status_code=200)
        mock_resp.text = 'ok'
        mock_post.return_value = mock_resp

        webhook = self._make_webhook()
        trigger_webhooks(self.project, WebhookEvent.WEBHOOK_TEST, {'hello': 'world'})

        delivery = WebhookDelivery.objects.get(webhook=webhook)
        self.assertEqual(delivery.status, WebhookDelivery.Status.SUCCESS)
        self.assertEqual(delivery.attempts, 1)
        self.assertEqual(delivery.response_status_code, 200)
        # Signature header must be sent
        self.assertIn('X-Webhook-Signature', mock_post.call_args.kwargs['headers'])

    @patch('apps.webhooks.services.requests.post')
    def test_failed_delivery_retries(self, mock_post):
        mock_resp = MagicMock(status_code=500)
        mock_resp.text = 'boom'
        mock_post.return_value = mock_resp

        webhook = self._make_webhook()
        trigger_webhooks(self.project, WebhookEvent.WEBHOOK_TEST, {})

        delivery = WebhookDelivery.objects.get(webhook=webhook)
        self.assertEqual(delivery.status, WebhookDelivery.Status.FAILED)
        self.assertEqual(delivery.attempts, 3)  # MAX_ATTEMPTS

    @patch('apps.webhooks.services.requests.post')
    def test_events_not_subscribed_are_not_delivered(self, mock_post):
        webhook = self._make_webhook()
        trigger_webhooks(self.project, WebhookEvent.PROJECT_CREATED, {})
        self.assertEqual(webhook.deliveries.count(), 0)

    def test_signature_is_hmac_sha256(self):
        import hashlib
        import hmac as hmac_mod

        expected = hmac_mod.new(
            b'secret', b'payload', hashlib.sha256
        ).hexdigest()
        self.assertEqual(compute_signature('secret', b'payload'), expected)

    @patch('apps.webhooks.services.requests.post')
    def test_test_endpoint_creates_delivery(self, mock_post):
        mock_resp = MagicMock(status_code=200)
        mock_resp.text = 'ok'
        mock_post.return_value = mock_resp

        webhook = self._make_webhook()
        response = self.client.post(
            f'/api/webhooks/projects/{self.project.id}/webhooks/{webhook.id}/test/'
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data['status'], WebhookDelivery.Status.SUCCESS
        )

    def test_rotate_secret(self):
        webhook = self._make_webhook()
        old_secret = webhook.secret
        response = self.client.post(
            f'/api/webhooks/projects/{self.project.id}/webhooks/{webhook.id}/rotate-secret/'
        )
        self.assertEqual(response.status_code, 200)
        webhook.refresh_from_db()
        self.assertNotEqual(webhook.secret, old_secret)

    @patch('apps.webhooks.services.requests.post')
    def test_api_key_revocation_fires_webhook(self, mock_post):
        mock_resp = MagicMock(status_code=200)
        mock_resp.text = 'ok'
        mock_post.return_value = mock_resp

        webhook = self._make_webhook()
        api_key = APIKey.objects.create(
            project=self.project, name='k1', scope='read'
        )

        client = APIClient()
        client.force_authenticate(self.owner)
        response = client.delete(
            f'/api/api-keys/projects/{self.project.id}/keys/{api_key.id}/'
        )
        self.assertEqual(response.status_code, 204)

        delivery = WebhookDelivery.objects.get(
            webhook=webhook, event_type=WebhookEvent.API_KEY_REVOKED
        )
        self.assertEqual(delivery.status, WebhookDelivery.Status.SUCCESS)


class WebhookEventsEndpointTests(WebhookAPITestCase):
    def test_events_list(self):
        response = self.client.get('/api/webhooks/webhooks/events/')
        self.assertEqual(response.status_code, 200)
        values = [e['value'] for e in response.data['events']]
        self.assertIn(WebhookEvent.API_KEY_CREATED, values)
