# BudgetMate

Веб-сайт для учёта личных доходов и расходов: операции по категориям, месячный бюджет,
баланс и статистика расходов.

- **Backend** — Django 6 + Django REST Framework + JWT (SimpleJWT), Swagger-документация
- **Frontend** — React 19 + Vite + React Router + Recharts

## Запуск

### Backend

```bash
cd Backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env          # по умолчанию SQLite, для PostgreSQL задайте DB_* в .env
.venv/bin/python manage.py migrate
.venv/bin/python manage.py seed_demo        # демо-пользователь demo / Demo-pass-123
.venv/bin/python manage.py createsuperuser  # для /admin (необязательно)
.venv/bin/python manage.py runserver
```

API: http://127.0.0.1:8000/api/ · Swagger: http://127.0.0.1:8000/api/docs/ · Админка: http://127.0.0.1:8000/admin/

Тесты: `.venv/bin/python manage.py test`

### Frontend

```bash
cd Frontend
npm install
npm run dev
```

Открыть http://localhost:5173. Запросы `/api` проксируются Vite на `127.0.0.1:8000`.
Для продакшена: `VITE_API_URL=https://api.example.com npm run build`.

## Возможности

- Регистрация и вход (JWT, автообновление токена), профиль, смена пароля
- При регистрации создаются стандартные категории доходов и расходов
- Операции: добавление, редактирование, удаление; фильтры по месяцу, типу, категории, поиск, сортировка, пагинация
- Категории: свои названия, цвета и значки; категорию с операциями удалить нельзя
- Месячный бюджет: остаток, процент расхода, сколько можно тратить в день, предупреждение при 80% и превышении
- Статистика: доходы/расходы по месяцам, структура расходов по категориям, расходы по дням

## API

Все эндпоинты, кроме регистрации и входа, требуют `Authorization: Bearer <access>`.
Месяц передаётся как `?month=YYYY-MM` (по умолчанию — текущий).

| Метод | Путь | Описание |
|---|---|---|
| POST | `/api/auth/register/` | регистрация → `{user, access, refresh}` |
| POST | `/api/auth/login/` | вход → `{access, refresh}` |
| POST | `/api/auth/refresh/` | новый access по refresh |
| GET / PATCH | `/api/auth/me/` | профиль |
| POST | `/api/auth/change-password/` | `{old_password, new_password}` |
| CRUD | `/api/categories/` | категории (`?type=income\|expense`) |
| CRUD | `/api/transactions/` | операции (`?month`, `type`, `category`, `date_from`, `date_to`, `amount_min`, `amount_max`, `search`, `ordering`, `page`) |
| CRUD | `/api/budgets/` | бюджеты |
| GET / PUT | `/api/budgets/current/?month=` | бюджет месяца; PUT `{amount}` создаёт или обновляет |
| GET | `/api/stats/summary/?month=` | баланс, доходы/расходы месяца, состояние бюджета |
| GET | `/api/stats/by-category/?month=&type=` | суммы и доли по категориям |
| GET | `/api/stats/monthly/?month=&months=6` | доходы/расходы по месяцам |
| GET | `/api/stats/daily/?month=` | доходы/расходы по дням |

## Модели

- **Category** — пользователь, название, тип (доход/расход), цвет, значок
- **Transaction** — пользователь, категория, тип, сумма (> 0), дата, комментарий; тип должен совпадать с типом категории
- **Budget** — пользователь, месяц (уникален), сумма лимита расходов
