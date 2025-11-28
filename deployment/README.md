# 📦 DEPLOYMENT - Развертывание MTL проекта

## 📋 Содержание папки

Эта папка содержит все необходимые файлы для развертывания проекта на **хостинге (фронт-енд)** и **Debian сервере (бэк-енд)**.

---

## 📁 Файлы в этой папке

### 📖 Документация

1. **`STEP_BY_STEP_DEPLOYMENT.md`** - Пошаговая инструкция по развертыванию
2. **`FILES_STRUCTURE.md`** - Структура файлов: что где лежит
3. **`DEPLOYMENT_GUIDE.md`** - Общее руководство по архитектуре

### ⚙️ Конфигурации для ХОСТИНГА (Фронт-енд)

4. **`frontend_nginx.conf`** - Конфигурация Nginx для хостинга

### ⚙️ Конфигурации для DEBIAN (Бэк-енд)

5. **`backend_gunicorn.conf.py`** - Конфигурация Gunicorn
6. **`backend_systemd.service`** - Systemd сервис для автозапуска Django
7. **`backend_env_template.txt`** - Шаблон .env файла с секретами
8. **`backend_firewall_setup.sh`** - Скрипт настройки firewall

### 🔧 Утилиты

9. **`copy_static_to_frontend.sh`** - Скрипт копирования статики на хостинг

---

## 🚀 Быстрый старт

### 1. Прочитайте документацию

```bash
# Откройте пошаговую инструкцию
cat STEP_BY_STEP_DEPLOYMENT.md

# Или откройте в редакторе
nano STEP_BY_STEP_DEPLOYMENT.md
```

### 2. Настройте Debian сервер (бэк-енд)

```bash
# Скопируйте шаблон .env
cp backend_env_template.txt ../.env

# Отредактируйте .env (замените пароли!)
nano ../.env

# Настройте firewall
sudo ./backend_firewall_setup.sh

# Установите systemd сервис
sudo cp backend_systemd.service /etc/systemd/system/mtlworld.service
sudo systemctl daemon-reload
sudo systemctl enable mtlworld
sudo systemctl start mtlworld
```

### 3. Настройте хостинг (фронт-енд)

```bash
# Скопируйте конфигурацию Nginx
sudo cp frontend_nginx.conf /etc/nginx/sites-available/mtlworld

# Отредактируйте IP Debian сервера
sudo nano /etc/nginx/sites-available/mtlworld

# Активируйте сайт
sudo ln -s /etc/nginx/sites-available/mtlworld /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 4. Скопируйте статику на хостинг

```bash
# Отредактируйте IP хостинга в скрипте
nano copy_static_to_frontend.sh

# Запустите копирование
./copy_static_to_frontend.sh
```

---

## 🔐 Безопасность

### ⚠️ ВАЖНО: Что НЕ копировать на хостинг

- ❌ `.env` файл
- ❌ `settings.py`
- ❌ Python код (Django)
- ❌ База данных

### ✅ Что копировать на хостинг

- ✅ `static/` (CSS, JS, изображения)
- ✅ `media/` (загруженные файлы)
- ✅ `frontend_nginx.conf`

---

## 📊 Архитектура

```
┌─────────────────────────────────────────┐
│         ХОСТИНГ (Фронт-енд)             │
│  ❌ НЕТ паролей                         │
│  ✅ Только статика                      │
│  ✅ Nginx → проксирует на Debian        │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│      DEBIAN СЕРВЕР (Бэк-енд)            │
│  ✅ Django + Gunicorn                   │
│  ✅ PostgreSQL                          │
│  ✅ Все пароли и секреты                │
│  ✅ Firewall: только IP хостинга        │
└─────────────────────────────────────────┘
```

---

## 🔗 Полезные ссылки

### Админки

- **Django Admin:** `https://mtlworld.net/admin-e2b1c9a5-mlt-portal-2025/`
- **AI Web Admin:** `https://mtlworld.net/admin-ai-web-system/`

### Документация Django

- https://docs.djangoproject.com/en/4.2/howto/deployment/
- https://docs.djangoproject.com/en/4.2/howto/deployment/wsgi/gunicorn/

### Документация Nginx

- https://nginx.org/en/docs/

---

## 🆘 Помощь

### Проблемы с Django

```bash
# Проверить логи
sudo journalctl -u mtlworld -n 50

# Проверить статус
sudo systemctl status mtlworld

# Перезапустить
sudo systemctl restart mtlworld
```

### Проблемы с Nginx

```bash
# Проверить конфигурацию
sudo nginx -t

# Проверить логи
tail -f /var/log/nginx/mtlworld_error.log

# Перезапустить
sudo systemctl restart nginx
```

### Проблемы с Firewall

```bash
# Проверить статус
sudo ufw status verbose

# Проверить открытые порты
sudo netstat -tulpn
```

---

## 📝 Чеклист развертывания

### Debian сервер (бэк-енд)

- [ ] PostgreSQL установлен и настроен
- [ ] Python venv создан
- [ ] Зависимости установлены (`pip install -r requirements.txt`)
- [ ] `.env` файл создан и настроен
- [ ] Миграции выполнены (`python manage.py migrate`)
- [ ] Superuser создан (`python manage.py createsuperuser`)
- [ ] Статика собрана (`python manage.py collectstatic`)
- [ ] Gunicorn настроен
- [ ] Systemd сервис установлен и запущен
- [ ] Firewall настроен (только IP хостинга)
- [ ] Логи создаются корректно

### Хостинг (фронт-енд)

- [ ] Nginx установлен
- [ ] Конфигурация Nginx настроена (IP Debian сервера)
- [ ] SSL сертификат установлен (Let's Encrypt)
- [ ] Статика скопирована с Debian
- [ ] Медиа файлы скопированы с Debian
- [ ] Права доступа установлены (www-data)
- [ ] Nginx перезапущен
- [ ] Сайт открывается в браузере

### Проверка безопасности

- [ ] `.env` файл НЕ на хостинге
- [ ] PostgreSQL слушает только localhost
- [ ] Firewall открыт только для IP хостинга
- [ ] DEBUG=False в production
- [ ] SECRET_KEY уникальный и секретный
- [ ] Все пароли изменены с дефолтных

---

## ✅ Готово!

После выполнения всех шагов ваш проект будет работать в production режиме с правильной архитектурой и безопасностью.

**Удачи! 🚀**
