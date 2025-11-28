# 📁 СТРУКТУРА ФАЙЛОВ: ФРОНТ-ЕНД vs БЭК-ЕНД

## 🌐 ХОСТИНГ (ФРОНТ-ЕНД)

### Что лежит на хостинге:

```
/var/www/mtlworld/
│
├── static/                          # Статические файлы (CSS, JS, изображения)
│   ├── css/
│   │   ├── style.css
│   │   ├── tailwind.css
│   │   └── admin.css
│   │
│   ├── js/
│   │   ├── main.js
│   │   ├── tracking.js
│   │   ├── map.js
│   │   └── translations.js
│   │
│   ├── images/
│   │   ├── logo.png
│   │   ├── hero-bg.jpg
│   │   └── icons/
│   │
│   ├── fonts/
│   │   └── custom-fonts/
│   │
│   ├── favicon.ico
│   └── robots.txt
│
├── media/                           # Медиа файлы (загруженные пользователями)
│   ├── languages/
│   │   ├── en.json
│   │   ├── ru.json
│   │   ├── uk.json
│   │   └── ... (другие языки)
│   │
│   ├── cars/                        # Фото автомобилей
│   │   ├── car_001.jpg
│   │   └── car_002.jpg
│   │
│   ├── posts/                       # Изображения постов
│   │   └── post_images/
│   │
│   └── uploads/                     # Другие загрузки
│
└── nginx.conf                       # Конфигурация Nginx

```

### ❌ ЧЕГо НЕТ на хостинге:

- ❌ `.env` файла с паролями
- ❌ Python кода (Django)
- ❌ База данных PostgreSQL
- ❌ Логики приложения
- ❌ Секретных ключей

---

## 🖥️ DEBIAN СЕРВЕР (БЭК-ЕНД)

### Что лежит на Debian:

```
/home/mtlworld/
│
├── core/                            # Основное Django приложение
│   ├── __init__.py
│   ├── models.py                    # Модели БД (Car, QuoteRequest, Language, etc.)
│   ├── views.py                     # Логика обработки запросов
│   ├── urls.py                      # URL маршруты
│   ├── admin.py                     # Django админка
│   ├── forms.py                     # Формы
│   ├── middleware.py                # Middleware (tracking, visitors)
│   ├── context_processors.py       # Контекстные процессоры
│   └── migrations/                  # Миграции БД
│
├── ai_web_admin/                    # AI Web Admin приложение
│   ├── __init__.py
│   ├── models.py                    # Модели для AI (Topic, Post, etc.)
│   ├── views.py                     # Логика AI админки
│   ├── urls.py
│   ├── forms.py
│   ├── admin.py
│   ├── templates/                   # Шаблоны AI админки
│   │   └── ai_web_admin/
│   │       ├── dashboard.html
│   │       ├── topics.html
│   │       ├── posts.html
│   │       └── ...
│   └── migrations/
│
├── mtl_django_project/              # Настройки Django проекта
│   ├── __init__.py
│   ├── settings.py                  # ⚠️ СЕКРЕТНЫЕ настройки (DB, SECRET_KEY)
│   ├── urls.py                      # Главные URL маршруты
│   ├── wsgi.py                      # WSGI для Gunicorn
│   └── asgi.py
│
├── templates/                       # HTML шаблоны
│   ├── base.html
│   ├── index.html
│   ├── footer.html
│   ├── tracking.html
│   └── ...
│
├── prompts/                         # Промпты для AI
│   ├── content_generation_prompt_v2.txt
│   ├── meta_description_prompt.txt
│   └── ...
│
├── deployment/                      # Конфигурации для развертывания
│   ├── backend_gunicorn.conf.py
│   ├── backend_systemd.service
│   ├── backend_firewall_setup.sh
│   ├── backend_env_template.txt
│   └── ...
│
├── logs/                            # Логи приложения
│   ├── gunicorn_access.log
│   ├── gunicorn_error.log
│   └── django.log
│
├── static/                          # Статика (будет скопирована на хостинг)
│   └── (см. структуру выше)
│
├── media/                           # Медиа (будет скопирована на хостинг)
│   └── (см. структуру выше)
│
├── venv/                            # Виртуальное окружение Python
│   ├── bin/
│   ├── lib/
│   └── ...
│
├── .env                             # ⚠️ СЕКРЕТНЫЕ переменные окружения
├── .gitignore
├── manage.py                        # Django management команды
├── requirements.txt                 # Python зависимости
├── gunicorn.pid                     # PID файл Gunicorn
└── db.sqlite3                       # ❌ НЕ используется (только PostgreSQL)

```

### ✅ ЧТО ЕСТЬ на Debian:

- ✅ `.env` файл с паролями БД, SECRET_KEY, API ключами
- ✅ Django приложение (вся логика)
- ✅ PostgreSQL база данных
- ✅ Gunicorn WSGI сервер
- ✅ AI сервисы
- ✅ Все секреты и конфиденциальные данные

---

## 🔐 СЕКРЕТНЫЕ ФАЙЛЫ (ТОЛЬКО НА БЭК-ЕНДЕ!)

### `/home/mtlworld/.env`

```bash
# ⚠️ ЭТОТ ФАЙЛ НИКОГДА НЕ КОПИРУЕТСЯ НА ХОСТИНГ!

DJANGO_SECRET_KEY=your-super-secret-key-here
DEBUG=False
DB_PASSWORD=mtl_secure_pass_2025
EMAIL_HOST_PASSWORD=your-email-password
AI_API_KEY=your-ai-api-key
```

### `/home/mtlworld/mtl_django_project/settings.py`

```python
# ⚠️ ЭТОТ ФАЙЛ СОДЕРЖИТ НАСТРОЙКИ БД И СЕКРЕТЫ!

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': 'mtl_production',
        'USER': 'mtl_user',
        'PASSWORD': os.getenv('DB_PASSWORD'),  # ← Из .env
        'HOST': 'localhost',
        'PORT': '5432',
    }
}

SECRET_KEY = os.getenv('DJANGO_SECRET_KEY')  # ← Из .env
```

---

## 📊 СРАВНЕНИЕ: ЧТО ГДЕ ЛЕЖИТ

| Файл/Папка | Хостинг (Фронт-энд) | Debian (Бэк-енд) |
|------------|---------------------|------------------|
| `static/` (CSS, JS, изображения) | ✅ ДА | ✅ ДА (исходник) |
| `media/` (загруженные файлы) | ✅ ДА | ✅ ДА (исходник) |
| `templates/` (HTML шаблоны) | ❌ НЕТ | ✅ ДА |
| `core/` (Django приложение) | ❌ НЕТ | ✅ ДА |
| `ai_web_admin/` (AI админка) | ❌ НЕТ | ✅ ДА |
| `mtl_django_project/` (настройки) | ❌ НЕТ | ✅ ДА |
| `.env` (секретные переменные) | ❌ НЕТ | ✅ ДА |
| `manage.py` | ❌ НЕТ | ✅ ДА |
| `requirements.txt` | ❌ НЕТ | ✅ ДА |
| `venv/` (Python окружение) | ❌ НЕТ | ✅ ДА |
| PostgreSQL база данных | ❌ НЕТ | ✅ ДА |
| Nginx конфигурация | ✅ ДА | ❌ НЕТ |

---

## 🔄 ПРОЦЕСС ОБНОВЛЕНИЯ

### Когда вы меняете код:

1. **Обновляете код на Debian** (бэк-енд)
2. **Запускаете `python manage.py collectstatic`** (собирает статику)
3. **Копируете статику на хостинг** (скрипт `copy_static_to_frontend.sh`)
4. **Перезапускаете Django** (`sudo systemctl restart mtlworld`)

### Когда вы меняете только CSS/JS:

1. **Обновляете файлы в `/home/mtlworld/static/`** (на Debian)
2. **Копируете на хостинг** (скрипт `copy_static_to_frontend.sh`)
3. **Перезапуск Django НЕ нужен**

### Когда вы меняете логику (Python):

1. **Обновляете код в `core/` или `ai_web_admin/`** (на Debian)
2. **Запускаете миграции** (если меняли модели): `python manage.py migrate`
3. **Перезапускаете Django**: `sudo systemctl restart mtlworld`
4. **Копирование на хостинг НЕ нужно**

---

## 🎯 ИТОГО

### ХОСТИНГ (Фронт-энд):
- 📦 Только статика и медиа
- 🌐 Nginx проксирует запросы на Debian
- ❌ НЕТ паролей, НЕТ секретов

### DEBIAN (Бэк-енд):
- 🐍 Django приложение
- 🐘 PostgreSQL база данных
- 🔐 Все пароли и секреты
- 🔥 Firewall: только IP хостинга

**Это безопасная и правильная архитектура!** ✅
