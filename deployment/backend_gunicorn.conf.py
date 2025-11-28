# ============================================
# GUNICORN КОНФИГУРАЦИЯ ДЛЯ DEBIAN (БЭК-ЕНД)
# ============================================
# Файл: /home/mtlworld/gunicorn.conf.py

import multiprocessing
import os

# Путь к проекту
BASE_DIR = '/home/mtlworld'

# Bind адрес (слушаем только localhost, т.к. Nginx проксирует)
bind = '0.0.0.0:8000'

# Количество worker процессов (рекомендация: 2-4 × CPU cores)
workers = multiprocessing.cpu_count() * 2 + 1

# Тип worker'ов
worker_class = 'sync'

# Таймауты
timeout = 120
keepalive = 5

# Логи
accesslog = '/home/mtlworld/logs/gunicorn_access.log'
errorlog = '/home/mtlworld/logs/gunicorn_error.log'
loglevel = 'info'

# Перезапуск worker'ов после N запросов (предотвращает утечки памяти)
max_requests = 1000
max_requests_jitter = 50

# Daemon mode (для systemd лучше False)
daemon = False

# PID файл
pidfile = '/home/mtlworld/gunicorn.pid'

# Пользователь и группа
user = 'mtlworld'
group = 'mtlworld'

# Переменные окружения
raw_env = [
    'DJANGO_SETTINGS_MODULE=mtl_django_project.settings',
]

# Preload приложения (быстрее запуск)
preload_app = True

# Graceful timeout
graceful_timeout = 30
