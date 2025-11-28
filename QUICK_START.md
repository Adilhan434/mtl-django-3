# 🚀 Быстрый старт проекта

## Что это за проект?

**Marine Transport Logistics** - веб-сайт логистической компании

- **Backend**: Django 5.2.6 (Python)
- **Frontend**: TailwindCSS 4.1.11 + DaisyUI
- **Database**: PostgreSQL
- **AI**: Отдельный микросервис на Flask

---

## Запуск за 30 секунд

```bash
# 1. Перейти в проект
cd /home/mtlworld

# 2. Активировать виртуальное окружение
source venv/bin/activate

# 3. Запустить Django
python manage.py runserver 0.0.0.0:8000

# 4. Открыть в браузере
# http://localhost:8000
```

---

## Основные URL

- **Сайт**: http://localhost:8000
- **Админка**: http://localhost:8000/admin/
- **Кастомная админка**: http://localhost:8000/ai-admin/

---

## Структура проекта (кратко)

```
/home/mtlworld/
├── manage.py              # Django entry point
├── venv/                  # Python окружение
├── core/                  # Основное приложение
├── ai_web_admin/          # Админ-панель
├── mtl_django_project/    # Настройки Django
├── static/                # CSS, JS, images
├── templates/             # HTML шаблоны
├── theme/                 # TailwindCSS исходники
└── prompts/               # AI промпты
```

---

## Полезные команды

```bash
# Запуск Django
python manage.py runserver 0.0.0.0:8000

# Миграции БД
python manage.py migrate

# Создать админа
python manage.py createsuperuser

# Сборка CSS (разработка)
cd theme/static_src && npm run dev

# Сборка CSS (продакшн)
cd theme/static_src && npm run build
```

---

## Systemd (продакшн)

```bash
# Запуск/остановка Django
sudo systemctl start django-mtl
sudo systemctl stop django-mtl
sudo systemctl status django-mtl

# Логи
sudo journalctl -u django-mtl -f
```

---

## База данных

- **Host**: localhost:5432
- **Database**: mtl_production
- **User**: mtl_user
- **Password**: mtl_secure_pass_2025

```bash
# Подключиться к БД
psql -U mtl_user -d mtl_production
```

---

## Важно помнить

1. ✅ Всегда активируй `venv` перед работой
2. ✅ PostgreSQL должен быть запущен
3. ✅ После изменений CSS - пересобрать TailwindCSS
4. ✅ Промпты AI хранятся в `/prompts/` - НЕ в коде!
5. ❌ НЕ трогай `venv/`, `.cache/`, `.codeium/`

---

📖 **Полная документация**: `PROJECT_INFO.md`
