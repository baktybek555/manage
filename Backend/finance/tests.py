from datetime import date

from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from .models import Budget, Category, Transaction


class AuthTests(APITestCase):
    def test_register_returns_tokens_and_creates_default_categories(self):
        res = self.client.post('/api/auth/register/', {
            'username': 'aibek', 'email': 'Aibek@Mail.com',
            'password': 'Strong-pass-123', 'password_confirm': 'Strong-pass-123',
        })
        self.assertEqual(res.status_code, 201, res.data)
        self.assertIn('access', res.data)
        self.assertEqual(res.data['user']['email'], 'aibek@mail.com')
        user = User.objects.get(username='aibek')
        self.assertTrue(user.categories.filter(type='income').exists())
        self.assertTrue(user.categories.filter(type='expense').exists())

    def test_register_password_mismatch(self):
        res = self.client.post('/api/auth/register/', {
            'username': 'x', 'email': 'x@x.com',
            'password': 'Strong-pass-123', 'password_confirm': 'other-pass-123',
        })
        self.assertEqual(res.status_code, 400)
        self.assertIn('password_confirm', res.data)

    def test_login_and_me(self):
        User.objects.create_user('u1', 'u1@x.com', 'Strong-pass-123')
        res = self.client.post('/api/auth/login/', {'username': 'u1', 'password': 'Strong-pass-123'})
        self.assertEqual(res.status_code, 200)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {res.data["access"]}')
        me = self.client.get('/api/auth/me/')
        self.assertEqual(me.data['username'], 'u1')

    def test_requires_auth(self):
        self.assertEqual(self.client.get('/api/transactions/').status_code, 401)


class FinanceTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user('u', 'u@x.com', 'Strong-pass-123')
        self.other = User.objects.create_user('o', 'o@x.com', 'Strong-pass-123')
        self.client.force_authenticate(self.user)
        self.food = self.user.categories.get(name='Продукты')
        self.salary = self.user.categories.get(name='Зарплата')

    def add(self, type_, amount, category, day):
        return Transaction.objects.create(
            user=self.user, type=type_, amount=amount, category=category, date=day
        )

    def test_create_transaction(self):
        res = self.client.post('/api/transactions/', {
            'type': 'expense', 'amount': '250.50', 'date': '2026-12-05',
            'category': self.food.id, 'description': 'Globus',
        })
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data['category_detail']['name'], 'Продукты')

    def test_category_type_must_match(self):
        res = self.client.post('/api/transactions/', {
            'type': 'income', 'amount': '100', 'date': '2026-12-05', 'category': self.food.id,
        })
        self.assertEqual(res.status_code, 400)
        self.assertIn('category', res.data)

    def test_cannot_use_foreign_category(self):
        foreign = self.other.categories.get(name='Продукты')
        res = self.client.post('/api/transactions/', {
            'type': 'expense', 'amount': '100', 'date': '2026-12-05', 'category': foreign.id,
        })
        self.assertEqual(res.status_code, 400)

    def test_negative_amount_rejected(self):
        res = self.client.post('/api/transactions/', {
            'type': 'expense', 'amount': '-5', 'date': '2026-12-05', 'category': self.food.id,
        })
        self.assertEqual(res.status_code, 400)

    def test_user_sees_only_own_transactions(self):
        self.add('expense', 100, self.food, date(2026, 12, 1))
        Transaction.objects.create(
            user=self.other, type='expense', amount=999,
            category=self.other.categories.get(name='Продукты'), date=date(2026, 12, 1),
        )
        res = self.client.get('/api/transactions/')
        self.assertEqual(res.data['count'], 1)

    def test_filter_by_month_and_type(self):
        self.add('expense', 100, self.food, date(2026, 12, 1))
        self.add('expense', 50, self.food, date(2026, 11, 30))
        self.add('income', 1000, self.salary, date(2026, 12, 2))
        res = self.client.get('/api/transactions/?month=2026-12&type=expense')
        self.assertEqual(res.data['count'], 1)

    def test_category_crud_and_protected_delete(self):
        res = self.client.post('/api/categories/', {'name': 'Спорт', 'type': 'expense', 'color': '#112233'})
        self.assertEqual(res.status_code, 201, res.data)
        dup = self.client.post('/api/categories/', {'name': 'спорт', 'type': 'expense'})
        self.assertEqual(dup.status_code, 400)
        self.add('expense', 10, self.food, date(2026, 12, 1))
        self.assertEqual(self.client.delete(f'/api/categories/{self.food.id}/').status_code, 400)
        self.assertEqual(self.client.delete(f'/api/categories/{res.data["id"]}/').status_code, 204)

    def test_budget_upsert(self):
        res = self.client.put('/api/budgets/current/?month=2026-12', {'amount': '20000'})
        self.assertEqual(res.status_code, 201, res.data)
        res = self.client.put('/api/budgets/current/?month=2026-12', {'amount': '25000'})
        self.assertEqual(res.status_code, 200)
        self.assertEqual(Budget.objects.get(user=self.user).amount, 25000)
        self.assertEqual(self.client.get('/api/budgets/current/?month=2027-01').status_code, 404)

    def test_summary(self):
        self.add('income', 50000, self.salary, date(2026, 11, 10))
        self.add('expense', 8000, self.food, date(2026, 11, 12))
        self.add('expense', 9000, self.food, date(2026, 12, 3))
        Budget.objects.create(user=self.user, month=date(2026, 12, 1), amount=10000)
        res = self.client.get('/api/stats/summary/?month=2026-12')
        self.assertEqual(res.data['balance'], '33000.00')
        self.assertEqual(res.data['month_expense'], '9000.00')
        self.assertEqual(res.data['budget']['remaining'], '1000.00')
        self.assertEqual(res.data['budget']['status'], 'warning')

    def test_by_category_and_monthly(self):
        transport = self.user.categories.get(name='Транспорт')
        self.add('expense', 300, self.food, date(2026, 12, 3))
        self.add('expense', 100, transport, date(2026, 12, 4))
        res = self.client.get('/api/stats/by-category/?month=2026-12')
        self.assertEqual(res.data['total'], '400.00')
        self.assertEqual(res.data['items'][0]['name'], 'Продукты')
        self.assertEqual(res.data['items'][0]['percent'], 75.0)

        res = self.client.get('/api/stats/monthly/?month=2026-12&months=3')
        self.assertEqual([i['month'] for i in res.data['items']], ['2026-10', '2026-11', '2026-12'])
        self.assertEqual(res.data['items'][2]['expense'], '400.00')

        res = self.client.get('/api/stats/daily/?month=2026-12')
        self.assertEqual(len(res.data['items']), 31)
        self.assertEqual(res.data['items'][2]['expense'], '300.00')

    def test_bad_month_param(self):
        self.assertEqual(self.client.get('/api/stats/summary/?month=abc').status_code, 400)

    def test_deleting_user_removes_their_data(self):
        self.add('expense', 100, self.food, date(2026, 12, 1))
        self.user.delete()
        self.assertFalse(Transaction.objects.filter(user_id=self.user.id).exists())
        self.assertFalse(Category.objects.filter(user_id=self.user.id).exists())
