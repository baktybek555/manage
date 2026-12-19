from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from decimal import Decimal


class TransactionType(models.TextChoices):
    INCOME = 'income', 'Доход'
    EXPENSE = 'expense', 'Расход'


class Category(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='categories'
    )
    name = models.CharField(max_length=50)
    type = models.CharField(max_length=10, choices=TransactionType.choices)
    color = models.CharField(max_length=7, default='#6366f1')
    icon = models.CharField(max_length=8, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['type', 'name']
        verbose_name = 'Категория'
        verbose_name_plural = 'Категории'
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'name', 'type'], name='unique_category_per_user'
            )
        ]

    def __str__(self):
        return f'{self.name} ({self.get_type_display()})'


class Transaction(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='transactions'
    )
    category = models.ForeignKey(
        Category, on_delete=models.RESTRICT, related_name='transactions'
    )
    type = models.CharField(max_length=10, choices=TransactionType.choices)
    amount = models.DecimalField(
        max_digits=12, decimal_places=2, validators=[MinValueValidator(Decimal('0.01'))]
    )
    date = models.DateField()
    description = models.CharField(max_length=255, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-date', '-created_at']
        verbose_name = 'Операция'
        verbose_name_plural = 'Операции'
        indexes = [models.Index(fields=['user', 'date'])]

    def __str__(self):
        return f'{self.get_type_display()} {self.amount} — {self.date}'


class Budget(models.Model):
    """Месячный бюджет на расходы. month — всегда первое число месяца."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='budgets'
    )
    month = models.DateField()
    amount = models.DecimalField(
        max_digits=12, decimal_places=2, validators=[MinValueValidator(Decimal('0.01'))]
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-month']
        verbose_name = 'Бюджет'
        verbose_name_plural = 'Бюджеты'
        constraints = [
            models.UniqueConstraint(fields=['user', 'month'], name='unique_budget_per_month')
        ]

    def save(self, *args, **kwargs):
        self.month = self.month.replace(day=1)
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.user} {self.month:%Y-%m}: {self.amount}'
