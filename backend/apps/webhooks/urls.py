from django.urls import path
from . import views

urlpatterns = [
    path('projects/<int:project_id>/webhooks/',
         views.WebhookListCreateView.as_view(),
         name='webhook-list-create'),

    path('projects/<int:project_id>/webhooks/<int:id>/',
         views.WebhookDetailView.as_view(),
         name='webhook-detail'),

    path('projects/<int:project_id>/webhooks/<int:id>/deliveries/',
         views.WebhookDeliveriesView.as_view(),
         name='webhook-deliveries'),

    path('projects/<int:project_id>/webhooks/<int:id>/test/',
         views.WebhookTestView.as_view(),
         name='webhook-test'),

    path('projects/<int:project_id>/webhooks/<int:id>/rotate-secret/',
         views.WebhookRotateSecretView.as_view(),
         name='webhook-rotate-secret'),

    path('webhooks/events/',
         views.WebhookEventsView.as_view(),
         name='webhook-events'),
]
