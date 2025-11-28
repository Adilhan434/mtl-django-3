# 🚢 Marine Transport Logistics - Информация о проекте

## 📋 Стек технологий

### Backend
- **Framework**: Django 4.2+ (Python)
- **Database**: PostgreSQL
  - DB Name: `mtl_production`
  - User: `mtl_user`
  - Password: `mtl_secure_pass_2025`
  - Host: `localhost:5432`

### Frontend
- **CSS Framework**: TailwindCSS 4.1.11
- **UI Components**: DaisyUI 5.0.43
- **Build Tool**: PostCSS
- **Template Engine**: Django Templates

### Дополнительные технологии
- **AI Services**: Отдельный микросервис на Flask (порт 5001)
- **Static Files**: Nginx (в продакшене)
- **Process Manager**: systemd

---

## 🚀 Как запустить проект

### 1. Активация виртуального окружения
```bash
cd /home/mtlworld
source venv/bin/activate
```

### 2. Запуск Django сервера
```bash
# Вариант 1: Напрямую
python manage.py runserver 0.0.0.0:8000

# Вариант 2: Через systemd (продакшн)
sudo systemctl start django-mtl
sudo systemctl status django-mtl
```

### 3. Запуск AI микросервиса (опционально)
```bash
# Вариант 1: Напрямую
python mtl_translation_api.py

# Вариант 2: Через systemd (продакшн)
sudo systemctl start mtl-translation-api
sudo systemctl status mtl-translation-api
```

### 4. Сборка TailwindCSS (для разработки)
```bash
cd theme/static_src
npm install  # Только первый раз
npm run dev  # Режим разработки с watch
# или
npm run build  # Продакшн сборка
```

---

## 📁 Структура проекта

```
/home/mtlworld/
├── ai_services/          # AI микросервисы
├── ai_web_admin/         # Админ-панель Django app
│   ├── templates/        # HTML шаблоны админки
│   ├── views.py          # Логика админки
│   └── urls.py           # URL маршруты
├── core/                 # Основное Django app
│   ├── models.py         # Модели БД
│   ├── views.py          # Основные views
│   └── middleware.py     # Middleware для аналитики
├── deployment/           # Скрипты деплоя
├── media/                # Загруженные файлы
├── mtl_django_project/   # Настройки Django
│   ├── settings.py       # Основные настройки
│   ├── urls.py           # Главный URL роутер
│   └── wsgi.py           # WSGI entry point
├── prompts/              # AI промпты (текстовые файлы)
├── static/               # Статические файлы (CSS, JS, images)
├── templates/            # Общие HTML шаблоны
├── theme/                # TailwindCSS тема
│   └── static_src/       # Исходники CSS
└── venv/                 # Python виртуальное окружение
```

---

## 🔧 Основные команды

### Django Management
```bash
# Миграции БД
python manage.py makemigrations
python manage.py migrate

# Создать суперпользователя
python manage.py createsuperuser

# Собрать статику
python manage.py collectstatic

# Запустить shell
python manage.py shell
```

### Systemd Services
```bash
# Django
sudo systemctl start django-mtl
sudo systemctl stop django-mtl
sudo systemctl restart django-mtl
sudo systemctl status django-mtl

# AI Service
sudo systemctl start mtl-translation-api
sudo systemctl stop mtl-translation-api
sudo systemctl restart mtl-translation-api
sudo systemctl status mtl-translation-api
```

### Логи
```bash
# Django логи
sudo journalctl -u django-mtl -f

# AI Service логи
sudo journalctl -u mtl-translation-api -f

# Nginx логи
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

---

## 🌐 URL структура

- **Главная**: `/`
- **Админка Django**: `/admin/`
- **Кастомная админка**: `/ai-admin/`
- **API**: `/api/...`
- **Статика**: `/static/...`
- **Медиа**: `/media/...`

---

## 🔐 Доступы

### Django Admin
- URL: `http://localhost:8000/admin/`
- Создать через: `python manage.py createsuperuser`

### Кастомная админка
- URL: `http://localhost:8000/ai-admin/`
- Логин/пароль настраиваются в коде

### PostgreSQL
- Host: `localhost:5432`
- Database: `mtl_production`
- User: `mtl_user`
- Password: `mtl_secure_pass_2025`

---

## 📦 Зависимости

### Python (установленные пакеты)
- Django 5.2.6
- psycopg2-binary 2.9.11 (PostgreSQL driver)
- user-agents 2.2.0 (для аналитики)
- python-dotenv 1.1.1 (переменные окружения)
- django-tailwind (для интеграции TailwindCSS)

### Node.js (theme/static_src/package.json)
- TailwindCSS 4.1.11
- DaisyUI 5.0.43
- PostCSS
- cross-env, rimraf

---

## 🛠️ Разработка

### Добавление новых зависимостей
```bash
# Python
pip install package_name
pip freeze > requirements_new.txt

# Node.js
cd theme/static_src
npm install package_name --save-dev
```

### Работа с CSS
```bash
cd theme/static_src
npm run dev  # Автоматическая пересборка при изменениях
```

### Работа с БД
```bash
# Подключиться к PostgreSQL
psql -U mtl_user -d mtl_production

# Бэкап БД
pg_dump -U mtl_user mtl_production > backup.sql

# Восстановление БД
psql -U mtl_user mtl_production < backup.sql
```

---

## 🚨 Важные заметки

1. **НЕ ТРОГАТЬ** файлы в `venv/`, `.cache/`, `.codeium/`
2. **Промпты AI** хранятся в `/prompts/` - НЕ в коде!
3. **PostgreSQL** - единственная БД, SQLite НЕ используется
4. **TailwindCSS** нужно пересобирать после изменений CSS
5. **Статика** раздается через Nginx в продакшене

---

## 📞 Поддержка

Проект: Marine Transport Logistics  
Домен: mtlworld.net  
Timezone: America/New_York
