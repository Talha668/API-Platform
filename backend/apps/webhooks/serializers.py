from rest_framework import serializers

from apps.common.permissions import HasProjectAccess

from .models import Webhook, WebhookDelivery, WebhookEvent


class WebhookSerializer(serializers.ModelSerializer):
    """Read serializer for webhooks (never exposes the signing secret)."""
    deliveries_count = serializers.SerializerMethodField()
    last_delivery = serializers.SerializerMethodField()

    class Meta:
        model = Webhook
        fields = (
            'id', 'project', 'name', 'url', 'events', 'is_active',
            'deliveries_count', 'last_delivery', 'created_at', 'updated_at',
        )
        read_only_fields = ('id', 'project', 'created_at', 'updated_at')

    def get_deliveries_count(self, obj):
        return obj.deliveries.count()

    def get_last_delivery(self, obj):
        last = obj.deliveries.order_by('-created_at').first()
        if not last:
            return None
        return {
            'id': last.id,
            'event_type': last.event_type,
            'status': last.status,
            'created_at': last.created_at,
        }


class WebhookCreateSerializer(serializers.ModelSerializer):
    """Create serializer for webhooks."""
    class Meta:
        model = Webhook
        fields = ('id', 'name', 'url', 'events', 'is_active')
        read_only_fields = ('id',)

    def validate_events(self, value):
        if not value:
            raise serializers.ValidationError('At least one event must be selected.')
        invalid = [event for event in value if event not in WebhookEvent.values]
        if invalid:
            raise serializers.ValidationError(
                f'Unknown events: {", ".join(invalid)}'
            )
        if len(set(value)) != len(value):
            raise serializers.ValidationError('Duplicate events are not allowed.')
        return value

    def validate_url(self, value):
        # Block loopback addresses so a webhook cannot be used to probe the server
        lowered = value.lower()
        for blocked in ('localhost', '127.0.0.1', '0.0.0.0', '[::1]'):
            if blocked in lowered:
                raise serializers.ValidationError(
                    'Loopback URLs are not allowed for webhook targets.'
                )
        if not lowered.startswith(('http://', 'https://')):
            raise serializers.ValidationError('URL must start with http:// or https://.')
        return value


class WebhookDeliverySerializer(serializers.ModelSerializer):
    """Read serializer for webhook deliveries."""

    class Meta:
        model = WebhookDelivery
        fields = (
            'id', 'webhook', 'event_type', 'payload', 'status', 'attempts',
            'response_status_code', 'error_message', 'duration_ms',
            'created_at', 'delivered_at',
        )
        read_only_fields = fields


class WebhookSecretSerializer(serializers.Serializer):
    """Response for secret rotation."""
    secret = serializers.CharField()
