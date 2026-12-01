from django.urls import path
from . import views

urlpatterns = [
    path('stats/', views.AdminStatsView.as_view(), name='admin-stats'),
    path('users/', views.AdminUserListView.as_view(), name='admin-users'),
    path('users/<int:id>/', views.AdminUserUpdateView.as_view(), name='admin-user-detail'),
    path('projects/', views.AdminProjectListView.as_view(), name='admin-projects'),
    path('projects/<int:id>/', views.AdminProjectUpdateView.as_view(), name='admin-project-detail'),
    path('logs/', views.AdminLogListView.as_view(), name='admin-logs'),
    path('apis/', views.AdminAPIDefinitionListView.as_view(), name='admin-apis'),
    path('apis/<int:id>/', views.AdminAPIDefinitionUpdateView.as_view(), name='admin-api-detail'),
]
