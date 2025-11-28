# 🚀 ПОШАГОВАЯ ИНСТРУКЦИЯ ПО РАЗВЕРТЫВАНИЮ

## 📋 Что у вас будет:

```
┌─────────────────────────────────────────┐
│         ХОСТИНГ (Фронт-энд)             │
│  ❌ НЕТ паролей                         │
│  ❌ НЕТ базы данных                     │
│  ✅ Только статика (CSS, JS, картинки) │
│  ✅ Nginx проксирует на Debian          │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│      DEBIAN СЕРВЕР (Бэк-энд)            │
│  ✅ Django + Gunicorn                   │
│  ✅ PostgreSQL                          │
│  ✅ Все пароли и секреты                │
│  ✅ Firewall: только IP хостинга        │
└─────────────────────────────────────────┘
```

---

## 🔧 ШАГ 1: ПОДГОТОВКА DEBIAN СЕРВЕРА (БЭК-ЕНД)

### 1.1. Обновление системы

```bash
sudo apt update && sudo apt upgrade -y
```

### 1.2. Установка зависимостей

```bash
# Python и PostgreSQL
sudo apt install -y python3 python3-pip python3-venv postgresql postgresql-contrib

# Nginx (опционально, если хотите на Debian тоже)
sudo apt install -y nginx

# UFW Firewall
sudo apt install -y ufw

# Дополнительные пакеты
sudo apt install -y git curl wget htop
```

### 1.3. Настройка PostgreSQL

```bash
# Войти в PostgreSQL
sudo -u postgres psql

# Создать базу данных и пользователя
CREATE DATABASE mtl_production;
CREATE USER mtl_user WITH PASSWORD 'mtl_secure_pass_2025';
ALTER ROLE mtl_user SET client_encoding TO 'utf8';
ALTER ROLE mtl_user SET default_transaction_isolation TO 'read committed';
ALTER ROLE mtl_user SET timezone TO 'America/New_York';
GRANT ALL PRIVILEGES ON DATABASE mtl_production TO mtl_user;
\q
```

### 1.4. Настройка виртуального окружения

```bash
cd /home/mtlworld
python3 -m venv venv
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
pip install gunicorn psycopg2-binary
```

### 1.5. Настройка .env файла

```bash
# Скопировать шаблон
cp deployment/backend_env_template.txt .env

# Отредактировать (замените на свои значения!)
nano .env
```

**⚠️ ВАЖНО:** Измените все пароли и ключи!

### 1.6. Миграции базы данных

```bash
python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser
python manage.py collectstatic --noinput
```

### 1.7. Создание папки для логов

```bash
mkdir -p /home/mtlworld/logs
touch /home/mtlworld/logs/gunicorn_access.log
touch /home/mtlworld/logs/gunicorn_error.log
```

### 1.8. Настройка Systemd сервиса

```bash
# Скопировать service файл
sudo cp deployment/backend_systemd.service /etc/systemd/system/mtlworld.service

# Перезагрузить systemd
sudo systemctl daemon-reload

# Включить автозапуск
sudo systemctl enable mtlworld

# Запустить сервис
sudo systemctl start mtlworld

# Проверить статус
sudo systemctl status mtlworld
```

### 1.9. Настройка Firewall

```bash
# Сделать скрипт исполняемым
chmod +x deployment/backend_firewall_setup.sh

# ⚠️ ВАЖНО: Отредактируйте IP хостинга в скрипте!
nano deployment/backend_firewall_setup.sh

# Запустить настройку firewall
sudo ./deployment/backend_firewall_setup.sh
```

---

## 🌐 ШАГ 2: ПОДГОТОВКА ХОСТИНГА (ФРОНТ-ЕНД)

### 2.1. Создание структуры папок

```bash
# На хостинге
sudo mkdir -p /var/www/mtlworld/static
sudo mkdir -p /var/www/mtlworld/media
```

### 2.2. Копирование статики с Debian

```bash
# На Debian сервере
chmod +x deployment/copy_static_to_frontend.sh

# ⚠️ ВАЖНО: Отредактируйте IP и данные хостинга!
nano deployment/copy_static_to_frontend.sh

# Запустить копирование
./deployment/copy_static_to_frontend.sh
```

### 2.3. Установка Nginx на хостинге

```bash
# На хостинге
sudo apt install -y nginx
```

### 2.4. Настройка Nginx

```bash
# Скопировать конфигурацию
sudo cp /path/to/frontend_nginx.conf /etc/nginx/sites-available/mtlworld

# ⚠️ ВАЖНО: Отредактируйте IP Debian сервера!
sudo nano /etc/nginx/sites-available/mtlworld

# Создать симлинк
sudo ln -s /etc/nginx/sites-available/mtlworld /etc/nginx/sites-enabled/

# Удалить дефолтный сайт
sudo rm /etc/nginx/sites-enabled/default

# Проверить конфигурацию
sudo nginx -t

# Перезапустить Nginx
sudo systemctl restart nginx
```

### 2.5. Установка SSL сертификата (Let's Encrypt)

```bash
# Установить Certbot
sudo apt install -y certbot python3-certbot-nginx

# Получить сертификат
sudo certbot --nginx -d mtlworld.net -d www.mtlworld.net

# Автообновление сертификата
sudo systemctl enable certbot.timer
```

---

## 🔐 ШАГ 3: БЕЗОПАСНОСТЬ

### 3.1. Проверка Firewall на Debian

```bash
# Проверить статус
sudo ufw status verbose

# Должно быть:
# - SSH (порт 22) - разрешен
# - Порт 8000 - разрешен ТОЛЬКО с IP хостинга
# - Все остальное - запрещено
```

### 3.2. Проверка PostgreSQL

```bash
# PostgreSQL должен слушать только localhost
sudo netstat -plnt | grep 5432

# Должно быть: 127.0.0.1:5432
```

### 3.3. Проверка .env файла

```bash
# На Debian сервере
ls -la /home/mtlworld/.env

# Права должны быть: -rw------- (600)
# Если нет, исправить:
chmod 600 /home/mtlworld/.env
```

---

## ✅ ШАГ 4: ПРОВЕРКА РАБОТОСПОСОБНОСТИ

### 4.1. Проверка Django

```bash
# На Debian сервере
curl http://localhost:8000

# Должен вернуть HTML страницу
```

### 4.2. Проверка Nginx

```bash
# На хостинге
curl http://localhost

# Должен вернуть HTML страницу
```

### 4.3. Проверка с внешнего IP

```bash
# С любого компьютера
curl https://mtlworld.net

# Должен вернуть HTML страницу
```

### 4.4. Проверка админки

Откройте в браузере:
- **Django Admin:** https://mtlworld.net/admin-e2b1c9a5-mlt-portal-2025/
- **AI Web Admin:** https://mtlworld.net/admin-ai-web-system/

---

## 📊 ШАГ 5: МОНИТОРИНГ

### 5.1. Логи Django

```bash
# На Debian сервере
tail -f /home/mtlworld/logs/gunicorn_access.log
tail -f /home/mtlworld/logs/gunicorn_error.log
```

### 5.2. Логи Nginx

```bash
# На хостинге
tail -f /var/log/nginx/mtlworld_access.log
tail -f /var/log/nginx/mtlworld_error.log
```

### 5.3. Статус сервисов

```bash
# Django
sudo systemctl status mtlworld

# Nginx
sudo systemctl status nginx

# PostgreSQL
sudo systemctl status postgresql
```

---

## 🔄 ШАГ 6: ОБНОВЛЕНИЕ ПРОЕКТА

### 6.1. Обновление кода

```bash
# На Debian сервере
cd /home/mtlworld
git pull  # или скопируйте новые файлы

# Активировать venv
source venv/bin/activate

# Установить новые зависимости
pip install -r requirements.txt

# Миграции
python manage.py migrate

# Собрать статику
python manage.py collectstatic --noinput
```

### 6.2. Копирование статики на хостинг

```bash
# На Debian сервере
./deployment/copy_static_to_frontend.sh
```

### 6.3. Перезапуск Django

```bash
# На Debian сервере
sudo systemctl restart mtlworld
```

---

## 🆘 РЕШЕНИЕ ПРОБЛЕМ

### Django не запускается

```bash
# Проверить логи
sudo journalctl -u mtlworld -n 50 --no-pager

# Проверить конфигурацию
python manage.py check
```

### Nginx не проксирует

```bash
# Проверить конфигурацию
sudo nginx -t

# Проверить логи
tail -f /var/log/nginx/error.log
```

### PostgreSQL не подключается

```bash
# Проверить статус
sudo systemctl status postgresql

# Проверить подключение
psql -U mtl_user -d mtl_production -h localhost
```

---

## 📝 ВАЖНЫЕ ССЫЛКИ

- **Основной сайт:** https://mtlworld.net
- **Django Admin:** https://mtlworld.net/admin-e2b1c9a5-mlt-portal-2025/
- **AI Web Admin:** https://mtlworld.net/admin-ai-web-system/

---

## 🎉 ГОТОВО!

Ваш проект разделен на фронт-энд и бэк-энд:

✅ **Хостинг (фронт-энд):** Только статика, НЕТ паролей  
✅ **Debian (бэк-энд):** Django + PostgreSQL, все секреты  
✅ **Firewall:** Debian открыт только для IP хостинга  
✅ **SSL:** Let's Encrypt сертификат  
✅ **Безопасность:** Все пароли в .env на бэк-енде  

---

## 📞 ПОДДЕРЖКА

Если что-то не работает, проверьте:
1. Логи Django: `/home/mtlworld/logs/gunicorn_error.log`
2. Логи Nginx: `/var/log/nginx/mtlworld_error.log`
3. Firewall: `sudo ufw status verbose`
4. Сервисы: `sudo systemctl status mtlworld nginx postgresql`
