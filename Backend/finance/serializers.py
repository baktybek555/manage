import re

from rest_framework import serializers

from .models import Budget, Category, Transaction


class CategorySerializer(serializers.ModelSerializer):
    transactions_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Category
        fields = ['id', 'name', 'type', 'color', 'icon', 'transactions_count', 'created_at']
        read_only_fields = ['id', 'created_at']

    def validate_color(self, value):
        if not re.fullmatch(r'#[0-9a-fA-F]{6}', value):
            raise serializers.ValidationError('Цвет в формате #RRGGBB.')
        return value

    def validate_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError('Название не может быть пустым.')
        return value

    def validate(self, attrs):
        user = self.context['request'].user
        name = attrs.get('name', getattr(self.instance, 'name', None))
        type_ = attrs.get('type', getattr(self.instance, 'type', None))
        # сравнение в Python: LIKE в SQLite не умеет регистр для кириллицы
        qs = Category.objects.filter(user=user, type=type_)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
            if 'type' in attrs and attrs['type'] != self.instance.type \
                    and self.instance.transactions.exists():
                raise serializers.ValidationError(
                    {'type': 'Нельзя сменить тип категории, в которой есть операции.'}
                )
        if name and any(n.casefold() == name.casefold() for n in qs.values_list('name', flat=True)):
            raise serializers.ValidationError({'name': 'Такая категория уже есть.'})
        return attrs


class CategoryShortSerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'color', 'icon']


class TransactionSerializer(serializers.ModelSerializer):
    category_detail = CategoryShortSerializer(source='category', read_only=True)

    class Meta:
        model = Transaction
        fields = [
            'id', 'type', 'amount', 'date', 'description',
            'category', 'category_detail', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            self.fields['category'].queryset = Category.objects.filter(user=request.user)

    def validate(self, attrs):
        category = attrs.get('category', getattr(self.instance, 'category', None))
        type_ = attrs.get('type', getattr(self.instance, 'type', None))
        if category and type_ and category.type != type_:
            raise serializers.ValidationError(
                {'category': 'Тип категории не совпадает с типом операции.'}
            )
        return attrs


class BudgetSerializer(serializers.ModelSerializer):
    month = serializers.DateField(
        input_formats=['%Y-%m', '%Y-%m-%d'], format='%Y-%m'
    )

    class Meta:
        model = Budget
        fields = ['id', 'month', 'amount', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']

    def validate_month(self, value):
        value = value.replace(day=1)
        user = self.context['request'].user
        qs = Budget.objects.filter(user=user, month=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError('Бюджет на этот месяц уже задан.')
        return value
