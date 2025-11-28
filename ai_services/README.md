# AI Services Module

Отдельный модуль для работы с AI-сервером для автоматического перевода постов.

## Структура:

```
ai_services/
├── __init__.py           - Инициализация модуля
├── config.py             - Конфигурация AI-сервера
├── translator.py         - Сервис перевода
├── api_client.py         - HTTP клиент для AI API
└── README.md             - Документация
```

## AI Server:

- **IP:** 172.17.5.244
- **Port:** 8000
- **User:** gpt-server
- **Password:** Gptserver123456@

## Использование:

```python
from ai_services.translator import AITranslator

# Перевести текст
translated = AITranslator.translate_text(
    text="Hello, world!",
    target_lang="ru"
)

# Перевести пост на все языки
posts = AITranslator.translate_post_to_all_languages(
    original_post=post,
    progress_callback=lambda p: print(f"{p['percentage']}%")
)
```

## API Endpoints:

- `POST /api/translate` - Перевод текста
- `GET /api/languages` - Список поддерживаемых языков
- `GET /api/health` - Проверка доступности

## Статус:

⚠️ AI-сервер пока недоступен (172.17.5.244:8000)
Возможно нужен VPN или SSH туннель для доступа.
