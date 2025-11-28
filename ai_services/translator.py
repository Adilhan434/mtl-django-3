"""
AI Translator Service
Сервис для автоматического перевода постов через AI
"""

import time
import logging
from typing import Dict, List, Optional, Callable
from .api_client import AIAPIClient
from .config import AIConfig

logger = logging.getLogger(__name__)


class AITranslator:
    """Сервис для перевода постов через AI"""
    
    # Поля для перевода
    TRANSLATABLE_FIELDS = [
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
    NON_TRANSLATABLE_FIELDS = [
        'port_name',  # Можно оставить на английском
        'port_code',  # Всегда на английском
        'continent',  # Можно перевести отдельно
    ]
    
    @classmethod
    def is_server_available(cls) -> bool:
        """
        Проверяет доступность AI-сервера
        
        Returns:
            True если сервер доступен
        """
        return AIAPIClient.check_health()
    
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
        if not text or not text.strip():
            return text
        
        # Проверяем поддержку языка
        if not AIConfig.is_supported_language(target_lang):
            logger.warning(f"Language {target_lang} is not supported")
            return None
        
        # Пробуем перевести через AI
        translated = AIAPIClient.translate(text, target_lang, source_lang)
        
        if translated:
            return translated
        else:
            # Fallback: возвращаем исходный текст с пометкой
            logger.warning(f"Translation failed for {target_lang}, using fallback")
            return f"[{target_lang.upper()}] {text}"
    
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
        
        # Переводим каждое поле
        for field in cls.TRANSLATABLE_FIELDS:
            if field in post_data and post_data[field]:
                logger.info(f"Translating field '{field}' to {target_lang}")
                
                translated_text = cls.translate_text(
                    post_data[field],
                    target_lang
                )
                
                translated_data[field] = translated_text or post_data[field]
        
        # Копируем поля без перевода
        for field in cls.NON_TRANSLATABLE_FIELDS:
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
            'status': 'translating' if current < total else 'completed',
        }
    
    @classmethod
    def translate_post_to_all_languages(
        cls,
        original_post,
        progress_callback: Optional[Callable] = None,
        languages: Optional[List[str]] = None
    ) -> List:
        """
        Переводит пост на все поддерживаемые языки
        
        Args:
            original_post: Оригинальный пост на английском
            progress_callback: Функция для обновления прогресса
            languages: Список языков для перевода (если None - все)
            
        Returns:
            Список созданных постов
        """
        from core.models import PortPage, Language
        
        created_posts = []
        
        # Определяем языки для перевода
        if languages:
            target_languages = [
                lang for lang in AIConfig.SUPPORTED_LANGUAGES
                if lang['code'] in languages
            ]
        else:
            target_languages = AIConfig.SUPPORTED_LANGUAGES
        
        total_languages = len(target_languages)
        logger.info(f"Starting translation to {total_languages} languages")
        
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
        for index, lang_info in enumerate(target_languages, 1):
            lang_code = lang_info['code']
            lang_name = lang_info['name']
            
            try:
                logger.info(f"Translating to {lang_name} ({index}/{total_languages})")
                
                # Обновляем прогресс
                if progress_callback:
                    progress = cls.get_translation_progress(index, total_languages, lang_name)
                    progress_callback(progress)
                
                # Получаем объект языка из БД
                try:
                    language = Language.objects.get(code=lang_code)
                except Language.DoesNotExist:
                    logger.error(f"Language {lang_code} not found in database")
                    continue
                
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
                logger.info(f"Created post for {lang_name}: {translated_post.id}")
                
                # Небольшая задержка между запросами
                time.sleep(0.5)
                
            except Exception as e:
                logger.error(f"Error translating to {lang_name}: {e}")
                continue
        
        logger.info(f"Translation completed: {len(created_posts)}/{total_languages} posts created")
        return created_posts
