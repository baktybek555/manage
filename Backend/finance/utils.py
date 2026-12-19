import calendar
from datetime import date

from django.utils import timezone
from rest_framework.exceptions import ValidationError


def parse_month(value):
    """'YYYY-MM' -> date(первое число). Пусто -> текущий месяц."""
    if not value:
        return timezone.localdate().replace(day=1)
    try:
        year, month = (int(p) for p in value.split('-')[:2])
        return date(year, month, 1)
    except (ValueError, TypeError):
        raise ValidationError({'month': 'Формат месяца: YYYY-MM.'})


def month_end(first_day):
    last = calendar.monthrange(first_day.year, first_day.month)[1]
    return first_day.replace(day=last)


def shift_month(first_day, delta):
    index = first_day.year * 12 + first_day.month - 1 + delta
    return date(index // 12, index % 12 + 1, 1)
