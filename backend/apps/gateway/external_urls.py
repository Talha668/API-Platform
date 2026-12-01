"""
External API endpoint URL patterns.

These are mounted at the project root (e.g. /external/v1/weather) by
config/urls.py, so `include()` requires the list to be named `urlpatterns`.
"""
from django.urls import path, re_path

from apps.gateway import views

urlpatterns = [
    # Weather APIs
    path('external/v1/weather', views.WeatherCurrentView.as_view(), name='weather-current'),
    path('external/v1/weather/forecast', views.WeatherForecastView.as_view(), name='weather-forecast'),

    # Task APIs
    path('external/v1/tasks', views.TaskListView.as_view(), name='tasks-list'),
    re_path(r'^external/v1/tasks/(?P<id>\d+)$', views.TaskDetailView.as_view(), name='task-detail'),

    # Currency APIs
    path('external/v1/currencies', views.CurrencyListView.as_view(), name='currencies-list'),
    path('external/v1/exchange-rates', views.ExchangeRateView.as_view(), name='exchange-rates'),
]
