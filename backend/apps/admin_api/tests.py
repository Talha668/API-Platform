"""
Tests for the admin-only API endpoints.
"""
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from django.test import TestCase

User = get_user_model()


class AdminAPITestCase(TestCase):
    """
    Base setup: one admin user and one regular user.
    """

    def setUp(self):
        self.admin = User.objects.create_user(
            email='admin@test.com',
            password='TestPass123!',
            role='admin',
            is_staff=True,
        )
        self.user = User.objects.create_user(
            email='user@test.com',
            password='TestPass123!',
        )
        self.admin_client = APIClient()
        self.admin_client.force_authenticate(self.admin)
        self.user_client = APIClient()
        self.user_client.force_authenticate(self.user)


class AdminStatsTests(AdminAPITestCase):
    def test_admin_can_view_platform_stats(self):
        response = self.admin_client.get('/api/admin/stats/')
        self.assertEqual(response.status_code, 200)
        self.assertIn('total_users', response.data)
        self.assertIn('error_rate', response.data)
        self.assertIn('tier_distribution', response.data)

    def test_regular_user_cannot_view_stats(self):
        response = self.user_client.get('/api/admin/stats/')
        self.assertEqual(response.status_code, 403)

    def test_anonymous_user_cannot_view_stats(self):
        client = APIClient()
        response = client.get('/api/admin/stats/')
        self.assertEqual(response.status_code, 401)


class AdminUserManagementTests(AdminAPITestCase):
    def test_admin_can_list_users(self):
        response = self.admin_client.get('/api/admin/users/')
        self.assertEqual(response.status_code, 200)
        self.assertGreaterEqual(response.data['count'], 2)
        emails = [u['email'] for u in response.data['results']]
        self.assertIn('user@test.com', emails)

    def test_admin_can_search_users(self):
        response = self.admin_client.get('/api/admin/users/?search=user@test')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['count'], 1)

    def test_regular_user_cannot_list_users(self):
        response = self.user_client.get('/api/admin/users/')
        self.assertEqual(response.status_code, 403)

    def test_admin_can_change_user_role(self):
        response = self.admin_client.patch(
            f'/api/admin/users/{self.user.id}/',
            {'role': 'admin'},
        )
        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertEqual(self.user.role, 'admin')

    def test_admin_can_deactivate_user(self):
        response = self.admin_client.patch(
            f'/api/admin/users/{self.user.id}/',
            {'is_active': False},
        )
        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertFalse(self.user.is_active)

    def test_admin_cannot_deactivate_themselves(self):
        response = self.admin_client.patch(
            f'/api/admin/users/{self.admin.id}/',
            {'is_active': False},
        )
        self.assertEqual(response.status_code, 200)
        self.admin.refresh_from_db()
        self.assertTrue(self.admin.is_active)


class AdminProjectTests(AdminAPITestCase):
    def test_admin_sees_projects_of_all_users(self):
        from apps.projects.models import Project
        Project.objects.create(name='User Project', owner=self.user)

        response = self.admin_client.get('/api/admin/projects/')
        self.assertEqual(response.status_code, 200)
        owners = {p['owner_email'] for p in response.data['results']}
        self.assertIn('user@test.com', owners)

    def test_regular_user_cannot_list_all_projects(self):
        response = self.user_client.get('/api/admin/projects/')
        self.assertEqual(response.status_code, 403)

    def test_admin_can_change_project_tier(self):
        from apps.projects.models import Project
        project = Project.objects.create(name='Tiered', owner=self.user)

        response = self.admin_client.patch(
            f'/api/admin/projects/{project.id}/',
            {'tier': 'pro'},
        )
        self.assertEqual(response.status_code, 200)
        project.refresh_from_db()
        self.assertEqual(project.tier, 'pro')


class AdminLogTests(AdminAPITestCase):
    def test_admin_can_list_logs_across_projects(self):
        from apps.api_logs.models import RequestLog
        from apps.projects.models import Project
        project = Project.objects.create(name='Logged', owner=self.user)
        RequestLog.objects.create(
            project=project,
            method='GET',
            path='/v1/weather',
            status_code=200,
            response_time=100,
            ip_address='1.2.3.4',
        )
        response = self.admin_client.get('/api/admin/logs/')
        self.assertEqual(response.status_code, 200)
        self.assertGreaterEqual(response.data['count'], 1)

    def test_admin_log_filter_by_status(self):
        from apps.api_logs.models import RequestLog
        from apps.projects.models import Project
        project = Project.objects.create(name='Logged2', owner=self.user)
        RequestLog.objects.create(
            project=project, method='GET', path='/x', status_code=500,
            response_time=10, ip_address='1.2.3.4',
        )
        response = self.admin_client.get('/api/admin/logs/?status_code=500')
        self.assertEqual(response.status_code, 200)
        for entry in response.data['results']:
            self.assertEqual(entry['status_code'], 500)


class AdminAPIDefinitionTests(AdminAPITestCase):
    def test_admin_can_deactivate_api(self):
        from apps.gateway.models import APIDefinition
        api = APIDefinition.objects.create(
            name='Test API', slug='test-api', path='/v1/test', method='GET',
        )
        response = self.admin_client.patch(
            f'/api/admin/apis/{api.id}/',
            {'is_active': False},
        )
        self.assertEqual(response.status_code, 200)
        api.refresh_from_db()
        self.assertFalse(api.is_active)

    def test_admin_sees_inactive_apis(self):
        from apps.gateway.models import APIDefinition
        APIDefinition.objects.create(
            name='Dead API', slug='dead-api', path='/v1/dead', method='GET',
            is_active=False,
        )
        response = self.admin_client.get('/api/admin/apis/?search=dead')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['count'], 1)
