import hashlib
import hmac
import json
import logging
import time

import requests
from django.utils import timezone

from .models import Webhook, WebhookDelivery

logger = logging.getLogger(__name__)

# Delivery tuning: keep the synchronous attempt short so a slow/unreachable
# endpoint can never stall the API request that triggered the event.
REQUEST_TIMEOUT_SECONDS = 5
MAX_ATTEMPTS = 3
RETRY_BACKOFF_SECONDS = 1  # multiplied by attempt number between retries


def compute_signature(secret: str, body: bytes) -> str:
    """
    HMAC-SHA256 signature of the raw request body, sent in the
    X-Webhook-Signature header so receivers can verify authenticity.
    """
    return hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()


def _attempt_delivery(delivery: WebhookDelivery) -> None:
    """
    Try to deliver a single WebhookDelivery with retries.
    Never raises: failures are recorded on the delivery record.
    """
    body = json.dumps(delivery.payload, default=str).encode()
    signature = compute_signature(delivery.webhook.secret, body)

    headers = {
        'Content-Type': 'application/json',
        'X-Webhook-Event': delivery.event_type,
        'X-Webhook-Signature': signature,
        'X-Webhook-Delivery-ID': str(delivery.id),
    }

    delivery.attempts = 0
    for attempt in range(1, MAX_ATTEMPTS + 1):
        delivery.attempts = attempt
        start = time.time()
        try:
            response = requests.post(
                delivery.webhook.url,
                data=body,
                headers=headers,
                timeout=REQUEST_TIMEOUT_SECONDS,
            )
            delivery.duration_ms = int((time.time() - start) * 1000)
            delivery.response_status_code = response.status_code

            if 200 <= response.status_code < 300:
                delivery.status = WebhookDelivery.Status.SUCCESS
                delivery.delivered_at = timezone.now()
                delivery.error_message = ''
                break

            delivery.error_message = f'HTTP {response.status_code}: {response.text[:500]}'
        except requests.RequestException as exc:
            delivery.duration_ms = int((time.time() - start) * 1000)
            delivery.error_message = str(exc)[:500]

        if attempt < MAX_ATTEMPTS:
            time.sleep(RETRY_BACKOFF_SECONDS * attempt)

    if delivery.status != WebhookDelivery.Status.SUCCESS:
        delivery.status = WebhookDelivery.Status.FAILED
    delivery.save()


def trigger_webhooks(project, event_type: str, payload: dict) -> None:
    """
    Fire all active webhooks subscribed to `event_type` for the given project.

    Called inside the request/response cycle, so it is fully guarded:
    a webhook failure must never break the user's API call.
    """
    try:
        webhooks = Webhook.objects.filter(project=project, is_active=True)
        for webhook in webhooks:
            if not webhook.is_subscribed_to(event_type):
                continue

            delivery = WebhookDelivery.objects.create(
                webhook=webhook,
                event_type=event_type,
                payload={
                    'event': event_type,
                    'project_id': project.id,
                    'project_name': project.name,
                    'timestamp': timezone.now().isoformat(),
                    'data': payload,
                },
            )
            try:
                _attempt_delivery(delivery)
            except Exception:  # noqa: BLE001 - delivery must never break the caller
                logger.exception('Webhook delivery %s crashed unexpectedly', delivery.id)
    except Exception:  # noqa: BLE001
        logger.exception('Failed to trigger %s webhooks for project %s', event_type, project.id)
