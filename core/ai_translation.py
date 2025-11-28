"""
AI Translation Service
Подключение к AI серверу для автоматического перевода постов
"""

import requests
import json
import time
from typing import Dict, List, Optional


class AITranslationService:
    """Сервис для работы с AI переводами"""
    
    # AI Server Configuration
    AI_SERVER_HOST = "172.17.5.244"
    AI_SERVER_PORT = 8000  # Порт может быть другим
    AI_SERVER_USER = "gpt-server"
    AI_SERVER_PASSWORD = "Gptserver123456@"
    
    # API Endpoints
    TRANSLATE_ENDPOINT = f"http://{AI_SERVER_HOST}:{AI_SERVER_PORT}/api/translate"
    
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
    def translate_text(cls, text: str, target_lang: str, source_lang: str = 'en') -> Optional[str]:
        """
        Переводит текст на указанный язык
        
        Args:
            text: Текст для перевода
            target_lang: Целевой язык (код)
            source_lang: Исходный язык (по умолчанию английский)
            
        Returns:
            Переведенный текст или None в случае ошибки
        """
        try:
            # TODO: Когда AI сервер будет доступен, раскомментировать
            # response = requests.post(
            #     cls.TRANSLATE_ENDPOINT,
            #     json={
            #         'text': text,
            #         'source_lang': source_lang,
            #         'target_lang': target_lang,
            #     },
            #     timeout=30,
            #     auth=(cls.AI_SERVER_USER, cls.AI_SERVER_PASSWORD)
            # )
            # 
            # if response.status_code == 200:
            #     data = response.json()
            #     return data.get('translated_text')
            # else:
            #     print(f"Translation error: {response.status_code}")
            #     return None
            
            # ВРЕМЕННО: Возвращаем исходный текст с пометкой
            # Когда AI сервер будет готов, это будет заменено на реальный перевод
            return f"[{target_lang.upper()}] {text}"
            
        except Exception as e:
            print(f"Translation exception: {e}")
            return None
    
    @classmethod
    def translate_post_fields(cls, post_data: Dict, target_lang: str) -> Dict:
        """
        Переводит все поля поста на указанный язык
        
        Args:
            post_data: Словарь с данными поста
            target_lang: Целевой язык
            
        Returns:
            Словарь с переведенными данными
        """
        translated_data = {}
        
        # Поля для перевода
        fields_to_translate = [
            'meta_title',
            'meta_description',
            'h1_title',
            'introduction',
            'why_choose_mtl',
            'shipping_methods',
            'about_port',
            'shipping_process',
            'required_documents',
            'faq_section',
            'country',  # Название страны переводим
        ]
        
        # Поля которые НЕ переводим
        fields_no_translate = [
            'port_name',  # Можно оставить на английском
            'port_code',  # Всегда на английском
            'continent',  # Можно перевести отдельно
        ]
        
        # Переводим каждое поле
        for field in fields_to_translate:
            if field in post_data and post_data[field]:
                translated_text = cls.translate_text(
                    post_data[field],
                    target_lang
                )
                translated_data[field] = translated_text or post_data[field]
        
        # Копируем поля без перевода
        for field in fields_no_translate:
            if field in post_data:
                translated_data[field] = post_data[field]
        
        return translated_data
    
    @classmethod
    def get_translation_progress(cls, current: int, total: int, current_lang: str) -> Dict:
        """
        Возвращает информацию о прогрессе перевода
        
        Args:
            current: Текущее количество переведенных языков
            total: Общее количество языков
            current_lang: Текущий язык перевода
            
        Returns:
            Словарь с информацией о прогрессе
        """
        percentage = int((current / total) * 100) if total > 0 else 0
        
        return {
            'current': current,
            'total': total,
            'percentage': percentage,
            'current_lang': current_lang,
            'remaining': total - current,
        }
    
    @classmethod
    def translate_post_to_all_languages(cls, original_post, progress_callback=None):
        """
        Переводит пост на все поддерживаемые языки
        
        Args:
            original_post: Оригинальный пост на английском
            progress_callback: Функция для обновления прогресса
            
        Returns:
            Список созданных постов
        """
        from core.models import PortPage, Language
        
        created_posts = []
        total_languages = len(cls.SUPPORTED_LANGUAGES)
        
        # Подготавливаем данные оригинального поста
        post_data = {
            'port_name': original_post.port_name,
            'port_code': original_post.port_code,
            'country': original_post.country,
            'continent': original_post.continent,
            'meta_title': original_post.meta_title,
            'meta_description': original_post.meta_description,
            'h1_title': original_post.h1_title,
            'introduction': original_post.introduction,
            'why_choose_mtl': original_post.why_choose_mtl,
            'shipping_methods': original_post.shipping_methods,
            'about_port': original_post.about_port,
            'shipping_process': original_post.shipping_process,
            'required_documents': original_post.required_documents,
            'faq_section': original_post.faq_section,
        }
        
        # Переводим на каждый язык
        for index, lang_info in enumerate(cls.SUPPORTED_LANGUAGES, 1):
            lang_code = lang_info['code']
            lang_name = lang_info['name']
            
            try:
                # Обновляем прогресс
                if progress_callback:
                    progress = cls.get_translation_progress(index, total_languages, lang_name)
                    progress_callback(progress)
                
                # Получаем объект языка из БД
                language = Language.objects.get(code=lang_code)
                
                # Переводим все поля
                translated_data = cls.translate_post_fields(post_data, lang_code)
                
                # Создаем новый пост на этом языке
                translated_post = PortPage.objects.create(
                    port_name=translated_data.get('port_name', original_post.port_name),
                    port_code=original_post.port_code,
                    language=language,
                    country=translated_data.get('country', original_post.country),
                    continent=original_post.continent,
                    meta_title=translated_data.get('meta_title', ''),
                    meta_description=translated_data.get('meta_description', ''),
                    h1_title=translated_data.get('h1_title', ''),
                    introduction=translated_data.get('introduction', ''),
                    why_choose_mtl=translated_data.get('why_choose_mtl', ''),
                    shipping_methods=translated_data.get('shipping_methods', ''),
                    about_port=translated_data.get('about_port', ''),
                    shipping_process=translated_data.get('shipping_process', ''),
                    required_documents=translated_data.get('required_documents', ''),
                    faq_section=translated_data.get('faq_section', ''),
                    is_published=True,  # Публикуем сразу
                    port_image=original_post.port_image,  # Копируем изображение
                )
                
                created_posts.append(translated_post)
                
                # Небольшая задержка между запросами
                time.sleep(0.5)
                
            except Language.DoesNotExist:
                print(f"Language {lang_code} not found in database")
                continue
            except Exception as e:
                print(f"Error translating to {lang_name}: {e}")
                continue
        
        return created_posts
