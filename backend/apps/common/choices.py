from django.db import models
from django.utils.translation import gettext_lazy as _




class SubscriptionTier(models.TextChoices):
    """Subscription tier"""
    FREE = 'free', 'Free'
    PRO = 'pro', 'Pro'
    ENTERPRISE = 'enterprise', 'Enterprise'


class UserRole(models.TextChoices):
    """Platform role for dashboard users"""
    USER = 'user', 'User'
    ADMIN = 'admin', 'Admin'


class WebhookEvent(models.TextChoices):
    """Events that can trigger webhook deliveries."""
    API_KEY_CREATED = 'api_key.created', 'API Key Created'
    API_KEY_REVOKED = 'api_key.revoked', 'API Key Revoked'
    PROJECT_CREATED = 'project.created', 'Project Created'
    WEBHOOK_TEST = 'webhook.test', 'Webhook Test'