from django.db.models import Count, Q, Avg
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView
from drf_spectacular.utils import extend_schema, OpenApiResponse

from apps.projects.models import Project
from apps.api_keys.models import APIKey
from apps.api_logs.models import RequestLog
from apps.gateway.models import APIDefinition
from apps.common.permissions import IsAdminRole
from apps.common.choices import SubscriptionTier

from .serializers import (
    AdminStatsSerializer,
    AdminUserSerializer,
    AdminProjectSerializer,
    AdminRequestLogSerializer,
    AdminAPIDefinitionSerializer,
)

User = get_user_model()


class AdminPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 100


class AdminStatsView(APIView):
    """
    Platform-wide statistics for the admin dashboard.
    """
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]

    @extend_schema(
        responses={
            200: AdminStatsSerializer,
            403: OpenApiResponse(description='Admin privileges required'),
        }
    )
    def get(self, request):
        today = timezone.now().date()

        users = User.objects.aggregate(
            total=Count('id'),
            active=Count('id', filter=Q(is_active=True)),
        )
        projects = Project.objects.aggregate(
            total=Count('id'),
            active=Count('id', filter=Q(is_active=True)),
        )
        api_keys = APIKey.objects.aggregate(
            total=Count('id'),
            active=Count('id', filter=Q(is_active=True)),
        )
        logs = RequestLog.objects.aggregate(
            total=Count('id'),
            today=Count('id', filter=Q(created_at__date=today)),
            successful=Count('id', filter=Q(status_code__lt=400)),
            failed=Count('id', filter=Q(status_code__gte=400)),
            avg_response=Avg('response_time'),
        )
        apis = APIDefinition.objects.aggregate(
            total=Count('id'),
            active=Count('id', filter=Q(is_active=True)),
        )

        total_requests = logs['total'] or 0
        failed = logs['failed'] or 0
        tier_distribution = dict(
            Project.objects.values_list('tier')
            .annotate(count=Count('id'))
        )

        data = {
            'total_users': users['total'] or 0,
            'active_users': users['active'] or 0,
            'total_projects': projects['total'] or 0,
            'active_projects': projects['active'] or 0,
            'total_api_keys': api_keys['total'] or 0,
            'active_api_keys': api_keys['active'] or 0,
            'total_requests': total_requests,
            'requests_today': logs['today'] or 0,
            'successful_requests': logs['successful'] or 0,
            'failed_requests': failed,
            'error_rate': (failed / total_requests * 100) if total_requests else 0.0,
            'avg_response_time': round(logs['avg_response'] or 0.0, 2),
            'total_apis': apis['total'] or 0,
            'active_apis': apis['active'] or 0,
            'tier_distribution': tier_distribution,
        }
        serializer = AdminStatsSerializer(data)
        return Response(serializer.data)


class AdminUserListView(generics.ListAPIView):
    """
    List all platform users (admin only). Supports ?search= by email/name.
    """
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]
    serializer_class = AdminUserSerializer
    pagination_class = AdminPagination

    def get_queryset(self):
        queryset = User.objects.order_by('-date_joined')
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                Q(email__icontains=search)
                | Q(first_name__icontains=search)
                | Q(last_name__icontains=search)
                | Q(company__icontains=search)
            )
        role = self.request.query_params.get('role')
        if role:
            queryset = queryset.filter(role=role)
        tier = self.request.query_params.get('tier')
        if tier:
            queryset = queryset.filter(subscription_tier=tier)
        return queryset


class AdminUserUpdateView(generics.RetrieveUpdateAPIView):
    """
    Retrieve or update a user (activate/deactivate, change role or tier).
    """
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]
    serializer_class = AdminUserSerializer
    queryset = User.objects.all()
    lookup_field = 'id'

    def perform_update(self, serializer):
        # Prevent an admin from locking themselves out
        instance = serializer.save()
        if instance == self.request.user and not instance.is_active:
            instance.is_active = True
            instance.save(update_fields=['is_active'])


class AdminProjectListView(generics.ListAPIView):
    """
    List all projects across all users (admin only).
    """
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]
    serializer_class = AdminProjectSerializer
    pagination_class = AdminPagination

    def get_queryset(self):
        queryset = Project.objects.select_related('owner').order_by('-created_at')
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search)
                | Q(owner__email__icontains=search)
            )
        tier = self.request.query_params.get('tier')
        if tier:
            queryset = queryset.filter(tier=tier)
        is_active = self.request.query_params.get('is_active')
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active.lower() == 'true')
        return queryset


class AdminProjectUpdateView(generics.RetrieveUpdateAPIView):
    """
    Retrieve or update any project (change tier, activate/deactivate).
    """
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]
    serializer_class = AdminProjectSerializer
    queryset = Project.objects.select_related('owner').all()
    lookup_field = 'id'

    fields_allowed = ('tier', 'is_active', 'custom_rate_limit', 'name', 'description')

    def get_serializer(self, *args, **kwargs):
        kwargs['partial'] = True
        return super().get_serializer(*args, **kwargs)


class AdminLogListView(generics.ListAPIView):
    """
    List request logs across all projects (admin only).
    """
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]
    serializer_class = AdminRequestLogSerializer
    pagination_class = AdminPagination

    def get_queryset(self):
        queryset = RequestLog.objects.select_related(
            'project', 'project__owner', 'api_key', 'api_definition'
        ).order_by('-created_at')
        params = self.request.query_params
        status_code = params.get('status_code')
        if status_code:
            queryset = queryset.filter(status_code=status_code)
        method = params.get('method')
        if method:
            queryset = queryset.filter(method=method.upper())
        project_id = params.get('project')
        if project_id:
            queryset = queryset.filter(project_id=project_id)
        owner_email = params.get('owner')
        if owner_email:
            queryset = queryset.filter(project__owner__email__icontains=owner_email)
        is_error = params.get('is_error')
        if is_error is not None:
            queryset = queryset.filter(is_error=is_error.lower() == 'true')
        start_date = params.get('start_date')
        if start_date:
            queryset = queryset.filter(created_at__gte=start_date)
        end_date = params.get('end_date')
        if end_date:
            queryset = queryset.filter(created_at__lte=end_date)
        return queryset


class AdminAPIDefinitionListView(generics.ListCreateAPIView):
    """
    List all API definitions (including inactive ones) or create a new one.
    """
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]
    serializer_class = AdminAPIDefinitionSerializer
    pagination_class = AdminPagination
    queryset = APIDefinition.objects.select_related('category').order_by('name')

    def get_queryset(self):
        queryset = self.queryset
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search) | Q(slug__icontains=search)
            )
        is_active = self.request.query_params.get('is_active')
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active.lower() == 'true')
        return queryset


class AdminAPIDefinitionUpdateView(generics.RetrieveUpdateDestroyAPIView):
    """
    Retrieve, update, or deactivate an API definition (admin only).
    """
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]
    serializer_class = AdminAPIDefinitionSerializer
    queryset = APIDefinition.objects.select_related('category').all()
    lookup_field = 'id'

    def perform_destroy(self, instance):
        # Soft-disable instead of deleting so historical logs keep working
        instance.is_active = False
        instance.save(update_fields=['is_active'])

    def get_serializer(self, *args, **kwargs):
        kwargs['partial'] = True
        return super().get_serializer(*args, **kwargs)
