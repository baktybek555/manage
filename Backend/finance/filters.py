import django_filters

from .models import Transaction
from .utils import month_end, parse_month


class TransactionFilter(django_filters.FilterSet):
    date_from = django_filters.DateFilter(field_name='date', lookup_expr='gte')
    date_to = django_filters.DateFilter(field_name='date', lookup_expr='lte')
    amount_min = django_filters.NumberFilter(field_name='amount', lookup_expr='gte')
    amount_max = django_filters.NumberFilter(field_name='amount', lookup_expr='lte')
    month = django_filters.CharFilter(method='filter_month', help_text='YYYY-MM')

    class Meta:
        model = Transaction
        fields = ['type', 'category']

    def filter_month(self, queryset, name, value):
        start = parse_month(value)
        return queryset.filter(date__range=(start, month_end(start)))
