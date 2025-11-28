"""
AI API Client
HTTP клиент для работы с AI-сервером
"""

import requests
import time
import logging
from typing import Dict, Optional
from .config import AIConfig

logger = logging.getLogger(__name__)


class AIAPIClient:
    """HTTP клиент для AI API"""
    
    @classmethod
    def _make_request(cls, method: str, url: str, **kwargs) -> Optional[requests.Response]:
        """
        Выполняет HTTP запрос с повторными попытками
        
        Args:
            method: HTTP метод (GET, POST, etc)
            url: URL endpoint
            **kwargs: Дополнительные параметры для requests
            
        Returns:
            Response объект или None в случае ошибки
        """
        # Добавляем auth если не указан
        if 'auth' not in kwargs:
            kwargs['auth'] = (AIConfig.USERNAME, AIConfig.PASSWORD)
        
        # Добавляем timeout если не указан
        if 'timeout' not in kwargs:
            kwargs['timeout'] = AIConfig.TIMEOUT
        
        # Повторные попытки
        for attempt in range(AIConfig.MAX_RETRIES):
            try:
                response = requests.request(method, url, **kwargs)
                
                # Проверяем статус
                if response.status_code == 200:
                    return response
                elif response.status_code == 401:
                    logger.error("Authentication failed")
                    return None
                elif response.status_code == 429:
                    logger.warning("Rate limit exceeded, retrying...")
                    time.sleep(AIConfig.RETRY_DELAY * 2)
                    continue
                else:
                    logger.error(f"Request failed: {response.status_code}")
                    return None
                    
            except requests.exceptions.Timeout:
                logger.warning(f"Request timeout (attempt {attempt + 1}/{AIConfig.MAX_RETRIES})")
                if attempt < AIConfig.MAX_RETRIES - 1:
                    time.sleep(AIConfig.RETRY_DELAY)
                    continue
                return None
                
            except requests.exceptions.ConnectionError:
                logger.warning(f"Connection error (attempt {attempt + 1}/{AIConfig.MAX_RETRIES})")
                if attempt < AIConfig.MAX_RETRIES - 1:
                    time.sleep(AIConfig.RETRY_DELAY)
                    continue
                return None
                
            except Exception as e:
                logger.error(f"Unexpected error: {e}")
                return None
        
        return None
    
    @classmethod
    def check_health(cls) -> bool:
        """
        Проверяет доступность AI-сервера
        
        Returns:
            True если сервер доступен, False иначе
        """
        try:
            response = cls._make_request('GET', AIConfig.HEALTH_ENDPOINT)
            return response is not None and response.status_code == 200
        except Exception as e:
            logger.error(f"Health check failed: {e}")
            return False
    
    @classmethod
    def translate(cls, text: str, target_lang: str, source_lang: str = 'en') -> Optional[str]:
        """
        Переводит текст через AI API
        
        Args:
            text: Текст для перевода
            target_lang: Целевой язык (код)
            source_lang: Исходный язык (по умолчанию английский)
            
        Returns:
            Переведенный текст или None в случае ошибки
        """
        try:
            payload = {
                'text': text,
                'source_lang': source_lang,
                'target_lang': target_lang,
            }
            
            response = cls._make_request(
                'POST',
                AIConfig.TRANSLATE_ENDPOINT,
                json=payload
            )
            
            if response and response.status_code == 200:
                data = response.json()
                return data.get('translated_text')
            else:
                logger.error(f"Translation failed for {target_lang}")
                return None
                
        except Exception as e:
            logger.error(f"Translation exception: {e}")
            return None
    
    @classmethod
    def get_supported_languages(cls) -> Optional[list]:
        """
        Получает список поддерживаемых языков от AI-сервера
        
        Returns:
            Список языков или None в случае ошибки
        """
        try:
            response = cls._make_request('GET', AIConfig.LANGUAGES_ENDPOINT)
            
            if response and response.status_code == 200:
                data = response.json()
                return data.get('languages', [])
            else:
                logger.error("Failed to get supported languages")
                return None
                
        except Exception as e:
            logger.error(f"Get languages exception: {e}")
            return None
