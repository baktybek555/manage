from django.contrib.auth.models import User
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import Category, TransactionType

DEFAULT_CATEGORIES = [
    ('Зарплата', TransactionType.INCOME, '#22c55e', '💼'),
    ('Подработка', TransactionType.INCOME, '#14b8a6', '🧰'),
    ('Подарки', TransactionType.INCOME, '#a855f7', '🎁'),
    ('Другое', TransactionType.INCOME, '#64748b', '➕'),
    ('Продукты', TransactionType.EXPENSE, '#f97316', '🛒'),
    ('Транспорт', TransactionType.EXPENSE, '#3b82f6', '🚌'),
    ('Жильё и связь', TransactionType.EXPENSE, '#8b5cf6', '🏠'),
    ('Кафе', TransactionType.EXPENSE, '#ec4899', '☕'),
    ('Развлечения', TransactionType.EXPENSE, '#eab308', '🎮'),
    ('Здоровье', TransactionType.EXPENSE, '#ef4444', '💊'),
    ('Одежда', TransactionType.EXPENSE, '#06b6d4', '👕'),
    ('Учёба', TransactionType.EXPENSE, '#0ea5e9', '📚'),
    ('Другое', TransactionType.EXPENSE, '#64748b', '📦'),
]


@receiver(post_save, sender=User)
def create_default_categories(sender, instance, created, **kwargs):
    if created:
        Category.objects.bulk_create(
            Category(user=instance, name=n, type=t, color=c, icon=i)
            for n, t, c, i in DEFAULT_CATEGORIES
        )
