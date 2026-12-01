from django.contrib.auth import get_user_model
from rest_framework import serializers

from apps.projects.models import Project
from apps.api_keys.models import APIKey
from apps.api_logs.models import RequestLog
from apps.gateway.models import APIDefinition
from apps.common.choices import UserRole, SubscriptionTier

User = get_user_model()


class AdminStatsSerializer(serializers.Serializer):
    """Platform-wide statistics for the admin dashboard."""
    total_users = serializers.IntegerField()
    active_users = serializers.IntegerField()
    total_projects = serializers.IntegerField()
    active_projects = serializers.IntegerField()
    total_api_keys = serializers.IntegerField()
    active_api_keys = serializers.IntegerField()
    total_requests = serializers.IntegerField()
    requests_today = serializers.IntegerField()
    successful_requests = serializers.IntegerField()
    failed_requests = serializers.IntegerField()
    error_rate = serializers.FloatField()
    avg_response_time = serializers.FloatField()
    total_apis = serializers.IntegerField()
    active_apis = serializers.IntegerField()
    tier_distribution = serializers.DictField(child=serializers.IntegerField())


class AdminUserSerializer(serializers.ModelSerializer):
    """User serializer for admin views (includes admin-only fields)."""
    full_name = serializers.SerializerMethodField()
    projects_count = serializers.SerializerMethodField()
    total_requests = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            'id', 'email', 'first_name', 'last_name', 'full_name',
            'company', 'bio', 'role', 'subscription_tier',
            'is_active', 'is_staff', 'last_login', 'date_joined',
            'last_active_at', 'projects_count', 'total_requests',
        )
        read_only_fields = ('id', 'email', 'date_joined', 'last_login',
                            'projects_count', 'total_requests')

    def get_full_name(self, obj):
        return obj.get_full_name()

    def get_projects_count(self, obj):
        return obj.projects.filter(is_active=True).count()

    def get_total_requests(self, obj):
        return RequestLog.objects.filter(project__owner=obj).count()

    def validate_role(self, value):
        if value not in UserRole.values:
            raise serializers.ValidationError('Invalid role.')
        return value

    def validate_subscription_tier(self, value):
        if value not in SubscriptionTier.values:
            raise serializers.ValidationError('Invalid subscription tier.')
        return value


class AdminProjectSerializer(serializers.ModelSerializer):
    """Project serializer for admin views (includes owner info)."""
    owner_email = serializers.CharField(source='owner.email', read_only=True)
    owner_id = serializers.IntegerField(source='owner.id', read_only=True)
    api_keys_count = serializers.SerializerMethodField()
    enabled_apis_count = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = (
            'id', 'name', 'description', 'owner_id', 'owner_email',
            'is_active', 'tier', 'custom_rate_limit', 'created_at',
            'updated_at', 'total_requests', 'error_rate',
            'avg_response_time', 'api_keys_count', 'enabled_apis_count',
        )

    def get_api_keys_count(self, obj):
        return obj.api_keys_count

    def get_enabled_apis_count(self, obj):
        return obj.enabled_apis_count


class AdminRequestLogSerializer(serializers.ModelSerializer):
    """Request log serializer for admin views (includes project/owner)."""
    project_name = serializers.CharField(source='project.name', read_only=True, default=None)
    owner_email = serializers.CharField(
        source='project.owner.email', read_only=True, default=None
    )

    class Meta:
        model = RequestLog
        fields = (
            'id', 'project', 'project_name', 'owner_email', 'method',
            'path', 'full_url', 'status_code', 'response_time',
            'ip_address', 'user_agent', 'is_error', 'created_at',
        )


class AdminAPIDefinitionSerializer(serializers.ModelSerializer):
    """API definition serializer for admin management."""
    category_name = serializers.CharField(source='category.name', read_only=True, default=None)
    enabled_for_projects = serializers.SerializerMethodField()

    class Meta:
        model = APIDefinition
        fields = (
            'id', 'name', 'slug', 'description', 'path', 'method',
            'category_name', 'requires_auth', 'is_active',
            'default_rate_limit', 'enabled_for_projects', 'created_at',
        )
        read_only_fields = ('id', 'slug', 'created_at')

    def get_enabled_for_projects(self, obj):
        return obj.projects.filter(is_enabled=True).count()
