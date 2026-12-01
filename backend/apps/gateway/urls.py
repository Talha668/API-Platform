from django.urls import path, re_path
from . import views





urlpatterns = [
    # Internal APIs
    path('apis/', views.APIDefinitionListView.as_view(), name='api-definitions'),
    
    # Project API management
    path('projects/<int:project_id>/apis/',
         views.ProjectEnabledAPIsView.as_view(),
         name='project-enabled-apis'),
    
    path('projects/<int:project_id>/apis/enable/',
         views.ProjectAPIEnableView.as_view(),
         name='project-api-enable'),
    
    path('projects/<int:project_id>/apis/<slug:api_slug>/disable/',
         views.ProjectAPIDisableView.as_view(),
         name='project-api-disable'),
]

# External API endpoints live in external_urls.py and are mounted at the
# project root by config/urls.py (they are NOT under /api/gateway/).