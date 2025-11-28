#!/bin/bash

# Скрипт для управления Django сервером MTL

SERVICE_NAME="django-mtl"

case "$1" in
    start)
        echo "Запуск Django сервера..."
        sudo systemctl start $SERVICE_NAME
        sudo systemctl status $SERVICE_NAME --no-pager
        ;;
    stop)
        echo "Остановка Django сервера..."
        sudo systemctl stop $SERVICE_NAME
        echo "Django сервер остановлен."
        ;;
    restart)
        echo "Перезапуск Django сервера..."
        sudo systemctl restart $SERVICE_NAME
        sudo systemctl status $SERVICE_NAME --no-pager
        ;;
    status)
        echo "Статус Django сервера:"
        sudo systemctl status $SERVICE_NAME --no-pager
        ;;
    enable)
        echo "Включение автозапуска Django сервера..."
        sudo systemctl enable $SERVICE_NAME
        echo "Автозапуск включен."
        ;;
    disable)
        echo "Отключение автозапуска Django сервера..."
        sudo systemctl disable $SERVICE_NAME
        echo "Автозапуск отключен."
        ;;
    logs)
        echo "Логи Django сервера:"
        sudo journalctl -u $SERVICE_NAME -f
        ;;
    *)
        echo "Использование: $0 {start|stop|restart|status|enable|disable|logs}"
        echo ""
        echo "Команды:"
        echo "  start    - Запустить сервер"
        echo "  stop     - Остановить сервер"
        echo "  restart  - Перезапустить сервер"
        echo "  status   - Показать статус сервера"
        echo "  enable   - Включить автозапуск"
        echo "  disable  - Отключить автозапуск"
        echo "  logs     - Показать логи сервера"
        exit 1
        ;;
esac

exit 0