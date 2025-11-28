#!/bin/bash
# ============================================
# СКРИПТ ДЛЯ КОПИРОВАНИЯ СТАТИКИ НА ХОСТИНГ
# ============================================
# Этот скрипт копирует статические файлы с Debian на хостинг

set -e

echo "📦 Копирование статических файлов на хостинг..."

# Цвета для вывода
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# ============================================
# ПЕРЕМЕННЫЕ (ЗАМЕНИТЕ НА СВОИ!)
# ============================================
FRONTEND_HOST="XXX.XXX.XXX.XXX"           # ← IP хостинга
FRONTEND_USER="your_username"             # ← Пользователь на хостинге
FRONTEND_PATH="/var/www/mtlworld"         # ← Путь на хостинге
BACKEND_PATH="/home/mtlworld"             # ← Путь на Debian

echo -e "${YELLOW}⚠️  ВАЖНО: Проверьте переменные в скрипте!${NC}"
echo "Frontend Host: $FRONTEND_HOST"
echo "Frontend User: $FRONTEND_USER"
echo "Frontend Path: $FRONTEND_PATH"
echo ""
read -p "Продолжить? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Отменено."
    exit 1
fi

# ============================================
# СБОРКА СТАТИКИ (Django collectstatic)
# ============================================
echo "🔨 Сборка статических файлов..."
cd $BACKEND_PATH
source venv/bin/activate
python manage.py collectstatic --noinput --clear

# ============================================
# КОПИРОВАНИЕ НА ХОСТИНГ
# ============================================
echo "📤 Копирование static/ на хостинг..."
rsync -avz --delete \
    $BACKEND_PATH/static/ \
    $FRONTEND_USER@$FRONTEND_HOST:$FRONTEND_PATH/static/

echo "📤 Копирование media/ на хостинг..."
rsync -avz --delete \
    $BACKEND_PATH/media/ \
    $FRONTEND_USER@$FRONTEND_HOST:$FRONTEND_PATH/media/

# ============================================
# УСТАНОВКА ПРАВ ДОСТУПА
# ============================================
echo "🔐 Установка прав доступа на хостинге..."
ssh $FRONTEND_USER@$FRONTEND_HOST << 'EOF'
sudo chown -R www-data:www-data /var/www/mtlworld/static
sudo chown -R www-data:www-data /var/www/mtlworld/media
sudo chmod -R 755 /var/www/mtlworld/static
sudo chmod -R 755 /var/www/mtlworld/media
EOF

# ============================================
# ГОТОВО
# ============================================
echo ""
echo -e "${GREEN}✅ Статические файлы скопированы!${NC}"
echo ""
echo "📊 Статистика:"
echo "Static: $(du -sh $BACKEND_PATH/static | cut -f1)"
echo "Media: $(du -sh $BACKEND_PATH/media | cut -f1)"
echo ""
echo -e "${GREEN}🎉 Готово!${NC}"
