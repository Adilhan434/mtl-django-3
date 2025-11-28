#!/bin/bash
# Скрипт для подключения к AI-серверу

echo "=========================================="
echo "Подключение к AI-серверу"
echo "=========================================="

# Параметры подключения
HOST="108.46.174.225"
PORT="2371"
USER="gpt-server"

echo ""
echo "Host: $HOST"
echo "Port: $PORT"
echo "User: $USER"
echo ""

# 1. Проверка доступности хоста
echo "1. Проверка доступности хоста..."
if ping -c 2 -W 5 $HOST > /dev/null 2>&1; then
    echo "   ✓ Хост доступен"
else
    echo "   ⚠ Хост не отвечает на ping (может быть заблокирован)"
fi

# 2. Проверка SSH порта
echo ""
echo "2. Проверка SSH порта $PORT..."
if timeout 5 bash -c "cat < /dev/null > /dev/tcp/$HOST/$PORT" 2>/dev/null; then
    echo "   ✓ Порт $PORT открыт"
else
    echo "   ✗ Порт $PORT недоступен"
fi

# 3. Попытка SSH подключения
echo ""
echo "3. Попытка SSH подключения..."
echo "   Команда: ssh -p $PORT $USER@$HOST"
echo ""
echo "   Выполните команду вручную:"
echo "   ssh -p $PORT $USER@$HOST"
echo ""

# 4. После подключения выполнить на сервере:
echo "=========================================="
echo "После подключения выполните на сервере:"
echo "=========================================="
echo ""
echo "# Проверить что AI API запущен:"
echo "ps aux | grep -i 'api\|gpt\|python' | grep -v grep"
echo ""
echo "# Проверить открытые порты:"
echo "sudo netstat -tlnp | grep LISTEN"
echo ""
echo "# Проверить API локально:"
echo "curl http://localhost:8000/api/health"
echo ""
echo "# Проверить firewall:"
echo "sudo ufw status"
echo ""
echo "# Открыть порт 8000 (если нужно):"
echo "sudo ufw allow 8000/tcp"
echo "sudo ufw reload"
echo ""
echo "=========================================="
