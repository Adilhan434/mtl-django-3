"""
AI Server Configuration
Конфигурация подключения к AI-серверу
"""

class AIConfig:
    """Настройки AI-сервера"""
    
    # Server connection
    # Внутренний IP: 172.17.5.244 (используем этот!)
    # Внешний IP: 108.46.174.225
    # SSH порт: 22 (стандартный)
    HOST = "172.17.5.244"  # Внутренний IP
    PORT = 8002  # MTL Translation API (наш отдельный сервис!)
    SSH_PORT = 22  # SSH порт
    BASE_URL = f"http://{HOST}:{PORT}"
    
    # Authentication
    USERNAME = "gpt-server"
    PASSWORD = "Gptserver123456@"
    
    # API Endpoints
    TRANSLATE_ENDPOINT = f"{BASE_URL}/api/translate"
    LANGUAGES_ENDPOINT = f"{BASE_URL}/api/languages"
    HEALTH_ENDPOINT = f"{BASE_URL}/api/health"
    
    # Request settings
    TIMEOUT = 30  # seconds
    MAX_RETRIES = 3
    RETRY_DELAY = 2  # seconds
    
    # Supported languages (все кроме английского)
    SUPPORTED_LANGUAGES = [
        {'code': 'uk', 'name': 'Ukrainian', 'flag': '🇺🇦'},
        {'code': 'ru', 'name': 'Russian', 'flag': '🇷🇺'},
        {'code': 'pl', 'name': 'Polish', 'flag': '🇵🇱'},
        {'code': 'ka', 'name': 'Georgian', 'flag': '🇬🇪'},
        {'code': 'uz', 'name': 'Uzbek', 'flag': '🇺🇿'},
        {'code': 'tg', 'name': 'Tajik', 'flag': '🇹🇯'},
        {'code': 'tk', 'name': 'Turkmen', 'flag': '🇹🇲'},
        {'code': 'be', 'name': 'Belarusian', 'flag': '🇧🇾'},
        {'code': 'kk', 'name': 'Kazakh', 'flag': '🇰🇿'},
        {'code': 'ar', 'name': 'Arabic', 'flag': '🇸🇦'},
        {'code': 'fr', 'name': 'French', 'flag': '🇫🇷'},
        {'code': 'es', 'name': 'Spanish', 'flag': '🇪🇸'},
        {'code': 'de', 'name': 'German', 'flag': '🇩🇪'},
        {'code': 'it', 'name': 'Italian', 'flag': '🇮🇹'},
        {'code': 'pt', 'name': 'Portuguese', 'flag': '🇵🇹'},
        {'code': 'zh', 'name': 'Chinese', 'flag': '🇨🇳'},
        {'code': 'ja', 'name': 'Japanese', 'flag': '🇯🇵'},
        {'code': 'ko', 'name': 'Korean', 'flag': '🇰🇷'},
        {'code': 'tr', 'name': 'Turkish', 'flag': '🇹🇷'},
    ]
    
    @classmethod
    def get_language_name(cls, code: str) -> str:
        """Получить название языка по коду"""
        for lang in cls.SUPPORTED_LANGUAGES:
            if lang['code'] == code:
                return lang['name']
        return code.upper()
    
    @classmethod
    def is_supported_language(cls, code: str) -> bool:
        """Проверить поддерживается ли язык"""
        return any(lang['code'] == code for lang in cls.SUPPORTED_LANGUAGES)
