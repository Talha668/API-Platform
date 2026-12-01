from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from drf_spectacular.utils import extend_schema, OpenApiResponse

from apps.common.permissions import HasProjectAccess

from .models import Webhook, WebhookDelivery, WebhookEvent
from .serializers import (
    WebhookSerializer,
    WebhookCreateSerializer,
    WebhookDeliverySerializer,
    WebhookSecretSerializer,
)
from .services import trigger_webhooks


class WebhookListCreateView(generics.ListCreateAPIView):
    """
    List webhooks for a project, or register a new webhook.
    """
    permission_classes = [permissions.IsAuthenticated, HasProjectAccess]

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return WebhookCreateSerializer
        return WebhookSerializer

    def get_queryset(self):
        return Webhook.objects.filter(
            project_id=self.kwargs['project_id']
        ).order_by('-created_at')

    def perform_create(self, serializer):
        # HasProjectAccess stores the project on the view during permission checks
        serializer.save(project=self.project)

    @extend_schema(
        responses={
            200: WebhookSerializer(many=True),
            201: WebhookSerializer,
            401: OpenApiResponse(description='Authentication required'),
            403: OpenApiResponse(description='Project not found or access denied'),
        }
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(
        request=WebhookCreateSerializer,
        responses={
            201: WebhookSerializer,
            400: OpenApiResponse(description='Validation error'),
            401: OpenApiResponse(description='Authentication required'),
            403: OpenApiResponse(description='Project not found or access denied'),
        }
    )
    def post(self, request, *args, **kwargs):
        return super().post(request, *args, **kwargs)


class WebhookDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    Retrieve, update, or delete a webhook.
    """
    permission_classes = [permissions.IsAuthenticated, HasProjectAccess]
    lookup_field = 'id'

    def get_serializer_class(self):
        if self.request.method in ('PUT', 'PATCH'):
            return WebhookCreateSerializer
        return WebhookSerializer

    def get_queryset(self):
        return Webhook.objects.filter(
            project_id=self.kwargs['project_id']
        )

    @extend_schema(
        responses={
            200: WebhookSerializer,
            204: OpenApiResponse(description='Webhook deleted'),
            401: OpenApiResponse(description='Authentication required'),
            404: OpenApiResponse(description='Webhook not found'),
        }
    )
    def delete(self, request, *args, **kwargs):
        return super().delete(request, *args, **kwargs)


class WebhookDeliveriesView(generics.ListAPIView):
    """
    List recent deliveries for a webhook (delivery log).
    """
    permission_classes = [permissions.IsAuthenticated, HasProjectAccess]
    serializer_class = WebhookDeliverySerializer

    def get_queryset(self):
        return WebhookDelivery.objects.filter(
            webhook_id=self.kwargs['id'],
            webhook__project_id=self.kwargs['project_id'],
        ).order_by('-created_at')[:50]


class WebhookTestView(APIView):
    """
    Fire a test event at a webhook endpoint.
    """
    permission_classes = [permissions.IsAuthenticated, HasProjectAccess]

    @extend_schema(
        responses={
            200: WebhookDeliverySerializer,
            401: OpenApiResponse(description='Authentication required'),
            404: OpenApiResponse(description='Webhook not found'),
        }
    )
    def post(self, request, project_id, id):
        try:
            webhook = Webhook.objects.get(id=id, project_id=project_id)
        except Webhook.DoesNotExist:
            return Response(
                {'detail': 'Webhook not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        trigger_webhooks(
            webhook.project,
            WebhookEvent.WEBHOOK_TEST,
            {'message': 'This is a test delivery from API Hub.', 'webhook_id': webhook.id},
        )
        delivery = webhook.deliveries.filter(event_type=WebhookEvent.WEBHOOK_TEST).first()
        serializer = WebhookDeliverySerializer(delivery)
        return Response(serializer.data, status=status.HTTP_200_OK)


class WebhookRotateSecretView(APIView):
    """
    Rotate the signing secret of a webhook.
    """
    permission_classes = [permissions.IsAuthenticated, HasProjectAccess]

    @extend_schema(
        responses={
            200: WebhookSecretSerializer,
            401: OpenApiResponse(description='Authentication required'),
            404: OpenApiResponse(description='Webhook not found'),
        }
    )
    def post(self, request, project_id, id):
        try:
            webhook = Webhook.objects.get(id=id, project_id=project_id)
        except Webhook.DoesNotExist:
            return Response(
                {'detail': 'Webhook not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        secret = webhook.generate_new_secret()
        return Response({'secret': secret}, status=status.HTTP_200_OK)


class WebhookEventsView(APIView):
    """
    List the webhook event types available for subscription.
    """
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        responses={
            200: OpenApiResponse(description='List of available event types'),
        }
    )
    def get(self, request):
        return Response({
            'events': [
                {'value': value, 'label': label}
                for value, label in WebhookEvent.choices
            ]
        })
