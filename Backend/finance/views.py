from decimal import Decimal

from django.db.models import Count, DecimalField, Q, Sum, Value
from django.db.models.functions import Coalesce, TruncMonth
from django.utils import timezone
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from .filters import TransactionFilter
from .models import Budget, Category, Transaction, TransactionType
from .serializers import BudgetSerializer, CategorySerializer, TransactionSerializer
from .utils import month_end, parse_month, shift_month

ZERO = Value(Decimal('0'), output_field=DecimalField(max_digits=14, decimal_places=2))
MONTH_PARAM = OpenApiParameter('month', OpenApiTypes.STR, description='YYYY-MM, по умолчанию текущий')


def money(value):
    return str((value or Decimal('0')).quantize(Decimal('0.01')))


def totals(queryset):
    return queryset.aggregate(
        income=Coalesce(Sum('amount', filter=Q(type=TransactionType.INCOME)), ZERO),
        expense=Coalesce(Sum('amount', filter=Q(type=TransactionType.EXPENSE)), ZERO),
    )


class CategoryViewSet(viewsets.ModelViewSet):
    serializer_class = CategorySerializer
    pagination_class = None
    filterset_fields = ['type']
    search_fields = ['name']
    ordering_fields = ['name', 'created_at']

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Category.objects.none()
        return Category.objects.filter(user=self.request.user).annotate(
            transactions_count=Count('transactions')
        )

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    def destroy(self, request, *args, **kwargs):
        category = self.get_object()
        if category.transactions.exists():
            return Response(
                {'detail': 'В категории есть операции. Удалите или перенесите их сначала.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        category.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class TransactionViewSet(viewsets.ModelViewSet):
    serializer_class = TransactionSerializer
    filterset_class = TransactionFilter
    search_fields = ['description', 'category__name']
    ordering_fields = ['date', 'amount', 'created_at']
    ordering = ['-date', '-created_at']

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Transaction.objects.none()
        return Transaction.objects.filter(user=self.request.user).select_related('category')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class BudgetViewSet(viewsets.ModelViewSet):
    serializer_class = BudgetSerializer
    pagination_class = None

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Budget.objects.none()
        return Budget.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @extend_schema(parameters=[MONTH_PARAM], request=BudgetSerializer, responses=BudgetSerializer)
    @action(detail=False, methods=['get', 'put'])
    def current(self, request):
        """GET — бюджет на месяц (404, если не задан). PUT {amount} — задать/обновить."""
        month = parse_month(request.query_params.get('month') or request.data.get('month'))
        budget = Budget.objects.filter(user=request.user, month=month).first()

        if request.method == 'GET':
            if not budget:
                return Response({'detail': 'Бюджет не задан.'}, status=status.HTTP_404_NOT_FOUND)
            return Response(self.get_serializer(budget).data)

        data = {'month': month.strftime('%Y-%m'), 'amount': request.data.get('amount')}
        serializer = self.get_serializer(budget, data=data)
        serializer.is_valid(raise_exception=True)
        serializer.save(user=request.user)
        return Response(serializer.data, status=status.HTTP_200_OK if budget else status.HTTP_201_CREATED)


class SummaryView(APIView):
    """Баланс, доходы/расходы за месяц и состояние бюджета."""

    @extend_schema(parameters=[MONTH_PARAM], responses=OpenApiTypes.OBJECT)
    def get(self, request):
        month = parse_month(request.query_params.get('month'))
        end = month_end(month)
        user_tx = Transaction.objects.filter(user=request.user)

        all_time = totals(user_tx)
        month_totals = totals(user_tx.filter(date__range=(month, end)))
        budget = Budget.objects.filter(user=request.user, month=month).first()

        result = {
            'month': month.strftime('%Y-%m'),
            'balance': money(all_time['income'] - all_time['expense']),
            'total_income': money(all_time['income']),
            'total_expense': money(all_time['expense']),
            'month_income': money(month_totals['income']),
            'month_expense': money(month_totals['expense']),
            'month_balance': money(month_totals['income'] - month_totals['expense']),
            'transactions_count': user_tx.filter(date__range=(month, end)).count(),
            'budget': None,
        }

        if budget:
            spent = month_totals['expense']
            remaining = budget.amount - spent
            percent = float(spent / budget.amount * 100) if budget.amount else 0.0
            today = timezone.localdate()
            if month <= today <= end:
                days_left = (end - today).days + 1
            elif today < month:
                days_left = (end - month).days + 1
            else:
                days_left = 0
            daily = remaining / days_left if days_left and remaining > 0 else Decimal('0')
            result['budget'] = {
                'id': budget.id,
                'amount': money(budget.amount),
                'spent': money(spent),
                'remaining': money(remaining),
                'percent': round(percent, 1),
                'status': 'exceeded' if percent > 100 else 'warning' if percent >= 80 else 'ok',
                'days_left': days_left,
                'daily_allowance': money(daily),
            }
        return Response(result)


class ByCategoryView(APIView):
    """Суммы по категориям за месяц (для круговой диаграммы)."""

    @extend_schema(
        parameters=[
            MONTH_PARAM,
            OpenApiParameter('type', OpenApiTypes.STR, enum=['income', 'expense'], description='по умолчанию expense'),
        ],
        responses=OpenApiTypes.OBJECT,
    )
    def get(self, request):
        month = parse_month(request.query_params.get('month'))
        type_ = request.query_params.get('type', TransactionType.EXPENSE)
        if type_ not in TransactionType.values:
            raise ValidationError({'type': 'income или expense.'})

        rows = (
            Transaction.objects.filter(
                user=request.user, type=type_, date__range=(month, month_end(month))
            )
            .values('category_id', 'category__name', 'category__color', 'category__icon')
            .annotate(total=Sum('amount'), count=Count('id'))
            .order_by('-total')
        )
        grand_total = sum((r['total'] for r in rows), Decimal('0'))
        items = [
            {
                'category_id': r['category_id'],
                'name': r['category__name'],
                'color': r['category__color'],
                'icon': r['category__icon'],
                'total': money(r['total']),
                'count': r['count'],
                'percent': round(float(r['total'] / grand_total * 100), 1) if grand_total else 0.0,
            }
            for r in rows
        ]
        return Response({
            'month': month.strftime('%Y-%m'),
            'type': type_,
            'total': money(grand_total),
            'items': items,
        })


class MonthlyView(APIView):
    """Доходы и расходы по месяцам за последние N месяцев."""

    @extend_schema(
        parameters=[
            MONTH_PARAM,
            OpenApiParameter('months', OpenApiTypes.INT, description='сколько месяцев, 1–24, по умолчанию 6'),
        ],
        responses=OpenApiTypes.OBJECT,
    )
    def get(self, request):
        last = parse_month(request.query_params.get('month'))
        try:
            count = min(max(int(request.query_params.get('months', 6)), 1), 24)
        except ValueError:
            raise ValidationError({'months': 'Целое число.'})
        first = shift_month(last, -(count - 1))

        rows = (
            Transaction.objects.filter(user=request.user, date__range=(first, month_end(last)))
            .annotate(m=TruncMonth('date'))
            .values('m')
            .annotate(
                income=Coalesce(Sum('amount', filter=Q(type=TransactionType.INCOME)), ZERO),
                expense=Coalesce(Sum('amount', filter=Q(type=TransactionType.EXPENSE)), ZERO),
            )
        )
        by_month = {r['m'].strftime('%Y-%m'): r for r in rows}
        budgets = {
            b.month.strftime('%Y-%m'): b.amount
            for b in Budget.objects.filter(user=request.user, month__range=(first, last))
        }

        items = []
        for i in range(count):
            key = shift_month(first, i).strftime('%Y-%m')
            row = by_month.get(key, {'income': Decimal('0'), 'expense': Decimal('0')})
            items.append({
                'month': key,
                'income': money(row['income']),
                'expense': money(row['expense']),
                'balance': money(row['income'] - row['expense']),
                'budget': money(budgets[key]) if key in budgets else None,
            })
        return Response({'items': items})


class DailyView(APIView):
    """Расходы и доходы по дням месяца."""

    @extend_schema(parameters=[MONTH_PARAM], responses=OpenApiTypes.OBJECT)
    def get(self, request):
        month = parse_month(request.query_params.get('month'))
        end = month_end(month)
        rows = (
            Transaction.objects.filter(user=request.user, date__range=(month, end))
            .values('date')
            .annotate(
                income=Coalesce(Sum('amount', filter=Q(type=TransactionType.INCOME)), ZERO),
                expense=Coalesce(Sum('amount', filter=Q(type=TransactionType.EXPENSE)), ZERO),
            )
        )
        by_day = {r['date'].day: r for r in rows}
        items = []
        for day in range(1, end.day + 1):
            row = by_day.get(day, {'income': Decimal('0'), 'expense': Decimal('0')})
            items.append({
                'date': month.replace(day=day).isoformat(),
                'income': money(row['income']),
                'expense': money(row['expense']),
            })
        return Response({'month': month.strftime('%Y-%m'), 'items': items})
