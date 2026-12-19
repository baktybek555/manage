import random
from datetime import timedelta
from decimal import Decimal

from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from django.utils import timezone

from finance.models import Budget, Transaction
from finance.utils import shift_month

EXPENSES = {
    'Продукты': (300, 2500, 10, ['Супермаркет', 'Базар', 'Хлеб и молоко']),
    'Транспорт': (20, 400, 12, ['Автобус', 'Такси', 'Бензин']),
    'Кафе': (200, 1200, 5, ['Кофе', 'Обед', 'Ужин с друзьями']),
    'Жильё и связь': (500, 15000, 2, ['Аренда', 'Интернет', 'Мобильная связь']),
    'Развлечения': (300, 2000, 3, ['Кино', 'Игры', 'Концерт']),
    'Здоровье': (200, 3000, 1, ['Аптека']),
    'Одежда': (1000, 6000, 1, ['Кроссовки', 'Куртка']),
}


class Command(BaseCommand):
    help = 'Создаёт демо-пользователя demo / Demo-pass-123 с операциями за 6 месяцев'

    def handle(self, *args, **options):
        User.objects.filter(username='demo').delete()
        user = User.objects.create_user('demo', 'demo@budgetmate.local', 'Demo-pass-123', first_name='Демо')
        cats = {c.name: c for c in user.categories.filter(type='expense')}
        salary = user.categories.get(name='Зарплата', type='income')
        side = user.categories.get(name='Подработка', type='income')
        today = timezone.localdate()
        rnd = random.Random(42)
        txs = []

        for back in range(5, -1, -1):
            start = shift_month(today.replace(day=1), -back)
            last_day = today if back == 0 else shift_month(start, 1) - timedelta(days=1)
            days = (last_day - start).days + 1
            txs.append(Transaction(user=user, type='income', category=salary,
                                   amount=Decimal('45000'), date=start, description='Зарплата'))
            if rnd.random() < 0.6:
                txs.append(Transaction(user=user, type='income', category=side,
                                       amount=Decimal(rnd.randrange(3000, 12000, 500)),
                                       date=start + timedelta(days=rnd.randrange(days)), description='Фриланс'))
            for name, (lo, hi, n, descs) in EXPENSES.items():
                for _ in range(max(1, round(n * days / 30))):
                    txs.append(Transaction(user=user, type='expense', category=cats[name],
                                           amount=Decimal(rnd.randrange(lo, hi, 10)),
                                           date=start + timedelta(days=rnd.randrange(days)),
                                           description=rnd.choice(descs)))
            Budget.objects.create(user=user, month=start, amount=Decimal('40000'))

        Transaction.objects.bulk_create(txs)
        self.stdout.write(self.style.SUCCESS(f'demo / Demo-pass-123 — {len(txs)} операций'))
