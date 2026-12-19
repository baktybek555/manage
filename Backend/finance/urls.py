from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    BudgetViewSet,
    ByCategoryView,
    CategoryViewSet,
    DailyView,
    MonthlyView,
    SummaryView,
    TransactionViewSet,
)

router = DefaultRouter()
router.register('categories', CategoryViewSet, basename='category')
router.register('transactions', TransactionViewSet, basename='transaction')
router.register('budgets', BudgetViewSet, basename='budget')

urlpatterns = [
    path('stats/summary/', SummaryView.as_view(), name='stats-summary'),
    path('stats/by-category/', ByCategoryView.as_view(), name='stats-by-category'),
    path('stats/monthly/', MonthlyView.as_view(), name='stats-monthly'),
    path('stats/daily/', DailyView.as_view(), name='stats-daily'),
] + router.urls
