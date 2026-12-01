"""
Tests for authentication endpoints (registration, login, roles).
"""
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from django.test import TestCase

User = get_user_model()


class AuthFlowTestCase(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_register_creates_regular_user(self):
        response = self.client.post('/api/auth/register/', {
            'email': 'new@test.com',
            'password': 'SuperSecure123!',
            'password_confirm': 'SuperSecure123!',
            'first_name': 'New',
        }, format='json')
        self.assertEqual(response.status_code, 201)
        user = User.objects.get(email='new@test.com')
        self.assertEqual(user.role, 'user')
        self.assertFalse(user.is_staff)

    def test_register_rejects_mismatched_passwords(self):
        response = self.client.post('/api/auth/register/', {
            'email': 'new2@test.com',
            'password': 'SuperSecure123!',
            'password_confirm': 'Different123!',
        }, format='json')
        self.assertEqual(response.status_code, 400)

    def test_login_sets_role_in_response(self):
        User.objects.create_user(email='login@test.com', password='TestPass123!')
        response = self.client.post('/api/auth/login/', {
            'email': 'login@test.com',
            'password': 'TestPass123!',
        }, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['role'], 'user')

    def test_me_includes_role(self):
        admin = User.objects.create_user(
            email='admin2@test.com', password='TestPass123!', role='admin'
        )
        client = APIClient()
        client.force_authenticate(admin)
        response = client.get('/api/auth/me/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['role'], 'admin')
