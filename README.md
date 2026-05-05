# Моё здоровье (My Health) v2.0

Веб-приложение для управления графиком приема лекарств для всей семьи.

[![Version](https://img.shields.io/badge/version-2.0.0-blue.svg)](https://github.com/yourusername/medfamily)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.109.0-green.svg)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18-blue.svg)](https://reactjs.org)
[![Docker](https://img.shields.io/badge/Docker-Ready-blue.svg)](https://www.docker.com)

## 🚀 Особенности версии 2.0

- ✅ **Двухтокенная аутентификация** (Access + Refresh token)
- ✅ **RBAC система** (роли: user, admin)
- ✅ **Auto-refresh токенов** на frontend
- ✅ **Админ-панель** для управления пользователями
- ✅ **Безопасный logout** с отзывом сессий

## 📋 Содержание

- [Технологический стек](#технологический-стек)
- [Система ролей](#система-ролей-rbac)
- [Быстрый старт](#быстрый-старт)
- [API Endpoints](#api-endpoints)
- [Тестовые сценарии](#тестовые-сценарии)
- [Структура проекта](#структура-проекта)

---

## Технологический стек

### Frontend
| Технология | Версия | Назначение |
|------------|--------|------------|
| React | 18 | UI фреймворк |
| Vite | 5 | Сборщик |
| Zustand | 4 | State management |
| Axios | 1.x | HTTP клиент |
| React Router | 6 | Роутинг |

### Backend
| Технология | Версия | Назначение |
|------------|--------|------------|
| FastAPI | 0.109.0 | Web фреймворк |
| Python | 3.11 | Язык |
| SQLAlchemy | 2.0 | ORM |
| Pydantic | 2.5 | Валидация |
| python-jose | 3.3.x | JWT |
| passlib | 1.7.4 | Хеширование |

### Infrastructure
- **Docker** + **Docker Compose**
- **Nginx** (frontend web server)
- **SQLite** (database)

---

## Система ролей (RBAC)

### Роли

| Роль | Описание |
|------|----------|
| **user** | Обычный пользователь (полные права на свои данные) |
| **admin** | Администратор (полные права + управление пользователями) |

### Матрица прав доступа

| Действие | user | admin |
|----------|------|-------|
| Регистрация | ✅ | ✅ (с пинкодом 0000) |
| Просмотр профилей | ✅ (свои) | ✅ (все) |
| Создание профилей | ✅ | ✅ |
| Редактирование профилей | ✅ (свои) | ✅ (все) |
| Удаление профилей | ✅ (кроме owner) | ✅ (все) |
| Просмотр лекарств | ✅ | ✅ |
| Создание лекарств | ❌ | ✅ |
| Удаление лекарств | ❌ | ✅ |
| Напоминания (все операции) | ✅ (свои) | ✅ (все) |
| Дневной лог | ✅ (свой) | ✅ (все) |
| Управление пользователями | ❌ | ✅ |

### Регистрация администратора

При регистрации выберите роль **Admin** и введите PIN-код: `0000`

---

## Быстрый старт

### Запуск через Docker Compose (рекомендуется)

```bash
docker-compose up --build
```

После запуска:
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:8000
- **Swagger UI:** http://localhost:8000/docs

### Локальная разработка

#### Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

#### Frontend

```bash
cd frontend
npm install
npm run dev
```

---

## API Endpoints

### 🔐 Аутентификация (Public)

| Endpoint | Method | Body | Response | Описание |
|----------|--------|------|----------|----------|
| `/api/auth/register` | POST | `{login, password, role, pin_code?}` | `{id, login, role}` | Регистрация |
| `/api/auth/login` | POST | `username`, `password` (form) | `{access_token, refresh_token, role}` | Вход |
| `/api/auth/refresh` | POST | `{refresh_token}` | `{access_token, refresh_token}` | Обновление токена |
| `/api/auth/logout` | POST | `{refresh_token}` | `{message}` | Выход |
| `/api/auth/me` | GET | - | `{id, login, role}` | Текущий пользователь |

### 👤 Профили (Protected)

| Endpoint | Method | Описание |
|----------|--------|----------|
| `GET /api/profiles` | GET | Список профилей семьи |
| `POST /api/profiles` | POST | Добавить профиль |
| `PUT /api/profiles/{id}` | PUT | Редактировать профиль |
| `DELETE /api/profiles/{id}` | DELETE | Удалить профиль |

### 💊 Лекарства (Protected)

| Endpoint | Method | Описание | Права |
|----------|--------|----------|-------|
| `GET /api/medications` | GET | Список лекарств | user, admin |
| `POST /api/medications` | POST | Добавить лекарство | **admin only** |
| `DELETE /api/medications/{id}` | DELETE | Удалить лекарство | **admin only** |

### ⏰ Напоминания (Protected)

| Endpoint | Method | Описание |
|----------|--------|----------|
| `GET /api/reminders?profile_id={id}` | GET | Напоминания профиля |
| `POST /api/reminders` | POST | Создать напоминание |
| `PUT /api/reminders/{id}` | PUT | Изменить напоминание |
| `DELETE /api/reminders/{id}` | DELETE | Удалить напоминание |

### 📊 Дневной лог (Protected)

| Endpoint | Method | Описание |
|----------|--------|----------|
| `GET /api/daily-log?profile_id={id}&date={YYYY-MM-DD}` | GET | Задачи на день |
| `POST /api/daily-log/check` | POST | Отметить выполнение |
| `GET /api/history?profile_id={id}` | GET | История приёмов |

### 👑 Админ-панель (Admin Only)

| Endpoint | Method | Описание |
|----------|--------|----------|
| `GET /api/admin/users` | GET | Список пользователей |
| `PUT /api/admin/users/{id}/role` | PUT | Изменить роль |
| `DELETE /api/admin/users/{id}` | DELETE | Удалить пользователя |

---

## Тестовые сценарии

### 1. Регистрация пользователя

```bash
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"login": "testuser", "password": "pass123", "role": "user"}'
```

### 2. Вход и получение токенов

```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=testuser&password=pass123"
```

**Ответ:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "refresh_token": "J53QL1w90WFFhjKgQ8GcSstp...",
  "token_type": "bearer",
  "role": "user"
}
```

### 3. Обновление токена

```bash
curl -X POST http://localhost:8000/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refresh_token": "J53QL1w90WFFhjKgQ8GcSstp..."}'
```

### 4. Доступ к защищённому ресурсу

```bash
curl -X GET http://localhost:8000/api/profiles \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."
```

### 5. Выход (отзыв токена)

```bash
curl -X POST http://localhost:8000/api/auth/logout \
  -H "Content-Type: application/json" \
  -d '{"refresh_token": "J53QL1w90WFFhjKgQ8GcSstp..."}'
```

---

## Структура проекта

```
medfamily/
├── backend/
│   ├── api/
│   │   ├── deps.py              # Dependency injection
│   │   └── routes/
│   │       ├── auth.py          # Auth endpoints
│   │       └── users.py         # Admin endpoints
│   ├── services/
│   │   ├── auth_service.py      # Business logic
│   │   └── user_service.py
│   ├── repositories/
│   │   ├── user_repository.py   # Data access
│   │   └── token_repository.py
│   ├── models/
│   │   ├── user.py
│   │   ├── profile.py
│   │   ├── medication.py
│   │   ├── reminder.py
│   │   ├── history.py
│   │   └── refresh_token.py
│   ├── schemas/
│   ├── auth.py
│   ├── database.py
│   ├── main.py
│   ├── permissions.py
│   ├── requirements.txt
│   └── seed.py
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── AddReminderModal.jsx
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── CalendarPage.jsx
│   │   │   ├── FamilyPage.jsx
│   │   │   ├── MedicationsPage.jsx
│   │   │   └── AdminPage.jsx
│   │   ├── services/
│   │   │   ├── api.js           # Axios + interceptors
│   │   │   └── index.js
│   │   ├── store/
│   │   │   ├── authStore.js
│   │   │   └── profileStore.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   ├── vite.config.js
│   └── Dockerfile
│
├── docker-compose.yml
└── README.md
```

---

## Безопасность

### Хранение токенов

| Токен | Время жизни | Хранение |
|-------|-------------|----------|
| Access Token | 15 минут | localStorage + Authorization header |
| Refresh Token | 7 дней | localStorage + БД (SHA256 хэш) |

### Защита от атак

- ✅ Refresh token хэшируется перед сохранением в БД
- ✅ При logout токен отзывается (`is_revoked = true`)
- ✅ Endpoint `/api/auth/logout/all` отзывает все сессии
- ✅ Токены в Authorization header (не в cookies)
- ✅ Проверка прав на уровне endpoint и бизнес-операций

---

## Лицензия

MIT

---

## Контакты

- **GitHub:** [yourusername/medfamily](https://github.com/yourusername/medfamily)
- **Версия:** 2.0.0
- **Последнее обновление:** Март 2026
