import secrets

from django.db import models
from django.utils import timezone
from django.utils.translation import gettext_lazy as _

from apps.common.choices import WebhookEvent


class Webhook(models.Model):
    """
    A webhook endpoint registered by a project. When one of the subscribed
    events happens on the project, the platform POSTs a signed payload to
    the target URL and records the delivery.
    """
    project = models.ForeignKey(
        'projects.Project',
        on_delete=models.CASCADE,
        related_name='webhooks',
        verbose_name=_('project')
    )
    name = models.CharField(_('name'), max_length=100)
    url = models.URLField(_('target URL'), max_length=500)
    secret = models.CharField(_('signing secret'), max_length=64, default=secrets.token_hex, unique=True)
    events = models.JSONField(
        _('subscribed events'),
        default=list,
        help_text='List of WebhookEvent values this webhook subscribes to'
    )
    is_active = models.BooleanField(_('active'), default=True)

    created_at = models.DateTimeField(_('created at'), default=timezone.now)
    updated_at = models.DateTimeField(_('updated at'), auto_now=True)

    class Meta:
        db_table = 'webhooks'
        verbose_name = _('webhook')
        verbose_name_plural = _('webhooks')
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['project', 'is_active']),
        ]

    def __str__(self):
        return f"{self.name} -> {self.url}"

    def is_subscribed_to(self, event: str) -> bool:
        """Check whether this webhook subscribes to the given event type."""
        return event in (self.events or [])

    def generate_new_secret(self) -> str:
        """Rotate the signing secret."""
        self.secret = secrets.token_hex()
        self.save(update_fields=['secret', 'updated_at'])
        return self.secret


class WebhookDelivery(models.Model):
    """
    A single delivery attempt of an event payload to a webhook endpoint.
    """
    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        SUCCESS = 'success', 'Success'
        FAILED = 'failed', 'Failed'

    webhook = models.ForeignKey(
        Webhook,
        on_delete=models.CASCADE,
        related_name='deliveries',
        verbose_name=_('webhook')
    )
    event_type = models.CharField(_('event type'), max_length=50)
    payload = models.JSONField(_('payload'), blank=True, null=True)

    status = models.CharField(
        _('status'),
        max_length=10,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True
    )
    attempts = models.IntegerField(_('attempts'), default=0)
    response_status_code = models.IntegerField(
        _('response status code'), blank=True, null=True
    )
    error_message = models.TextField(_('error message'), blank=True, null=True)
    duration_ms = models.IntegerField(_('duration (ms)'), blank=True, null=True)

    created_at = models.DateTimeField(_('created at'), default=timezone.now, db_index=True)
    delivered_at = models.DateTimeField(_('delivered at'), blank=True, null=True)

    class Meta:
        db_table = 'webhook_deliveries'
        verbose_name = _('webhook delivery')
        verbose_name_plural = _('webhook deliveries')
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.event_type} -> {self.webhook.name} ({self.status})"
