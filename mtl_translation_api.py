"""
MTL Translation API
Отдельный API сервис для автоматического перевода постов MTL
Работает независимо от основного AI проекта
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import uvicorn
import requests

# Конфигурация
OLLAMA_URL = "http://127.0.0.1:11434"
OLLAMA_MODEL = "qwen2.5:3b"

app = FastAPI(
    title="MTL Translation API",
    description="API для автоматического перевода постов MTL World",
    version="1.0.0"
)

# CORS для доступа с mtlworld.net
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # В production указать конкретный домен
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Модели данных
class TranslateRequest(BaseModel):
    text: str
    source_lang: str = "en"
    target_lang: str
    context: Optional[str] = None

class TranslateResponse(BaseModel):
    translated_text: str
    source_lang: str
    target_lang: str
    success: bool

class LanguageInfo(BaseModel):
    code: str
    name: str
    flag: str

# Поддерживаемые языки
SUPPORTED_LANGUAGES = [
    {"code": "uk", "name": "Ukrainian", "flag": "🇺🇦"},
    {"code": "ru", "name": "Russian", "flag": "🇷🇺"},
    {"code": "pl", "name": "Polish", "flag": "🇵🇱"},
    {"code": "ka", "name": "Georgian", "flag": "🇬🇪"},
    {"code": "uz", "name": "Uzbek", "flag": "🇺🇿"},
    {"code": "tg", "name": "Tajik", "flag": "🇹🇯"},
    {"code": "tk", "name": "Turkmen", "flag": "🇹🇲"},
    {"code": "be", "name": "Belarusian", "flag": "🇧🇾"},
    {"code": "kk", "name": "Kazakh", "flag": "🇰🇿"},
    {"code": "ar", "name": "Arabic", "flag": "🇸🇦"},
    {"code": "fr", "name": "French", "flag": "🇫🇷"},
    {"code": "es", "name": "Spanish", "flag": "🇪🇸"},
    {"code": "de", "name": "German", "flag": "🇩🇪"},
    {"code": "it", "name": "Italian", "flag": "🇮🇹"},
    {"code": "pt", "name": "Portuguese", "flag": "🇵🇹"},
    {"code": "zh", "name": "Chinese", "flag": "🇨🇳"},
    {"code": "ja", "name": "Japanese", "flag": "🇯🇵"},
    {"code": "ko", "name": "Korean", "flag": "🇰🇷"},
    {"code": "tr", "name": "Turkish", "flag": "🇹🇷"},
]

def translate_with_ollama(text: str, source_lang: str, target_lang: str, context: Optional[str] = None) -> str:
    """
    Перевод текста через Ollama
    """
    # Получаем полные названия языков
    source_name = next((l["name"] for l in SUPPORTED_LANGUAGES if l["code"] == source_lang), source_lang)
    target_name = next((l["name"] for l in SUPPORTED_LANGUAGES if l["code"] == target_lang), target_lang)
    
    # Формируем промпт
    if context:
        prompt = f"""You are a professional translator specializing in maritime shipping and logistics.

Context: {context}

Translate the following text from {source_name} to {target_name}.
Maintain the professional tone and technical accuracy.
Only return the translation, nothing else.

Text to translate:
{text}

Translation:"""
    else:
        prompt = f"""Translate the following text from {source_name} to {target_name}.
Only return the translation, nothing else.

Text:
{text}

Translation:"""
    
    try:
        # Запрос к Ollama
        response = requests.post(
            f"{OLLAMA_URL}/api/generate",
            json={
                "model": OLLAMA_MODEL,
                "prompt": prompt,
                "stream": False,
                "options": {
                    "temperature": 0.3,  # Низкая температура для точности
                    "top_p": 0.9,
                }
            },
            timeout=60
        )
        
        if response.status_code == 200:
            result = response.json()
            translated = result.get("response", "").strip()
            return translated
        else:
            raise Exception(f"Ollama error: {response.status_code}")
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Translation failed: {str(e)}")

# API Endpoints

@app.get("/")
async def root():
    """Информация об API"""
    return {
        "service": "MTL Translation API",
        "version": "1.0.0",
        "status": "running",
        "endpoints": {
            "translate": "/api/translate",
            "languages": "/api/languages",
            "health": "/api/health"
        }
    }

@app.get("/api/health")
async def health_check():
    """Проверка здоровья сервиса"""
    try:
        # Проверяем доступность Ollama
        response = requests.get(f"{OLLAMA_URL}/api/tags", timeout=5)
        ollama_status = "ok" if response.status_code == 200 else "error"
    except:
        ollama_status = "unavailable"
    
    return {
        "status": "healthy",
        "ollama": ollama_status,
        "model": OLLAMA_MODEL
    }

@app.get("/api/languages", response_model=List[LanguageInfo])
async def get_languages():
    """Получить список поддерживаемых языков"""
    return SUPPORTED_LANGUAGES

@app.post("/api/translate", response_model=TranslateResponse)
async def translate_text(request: TranslateRequest):
    """
    Перевести текст
    
    - **text**: Текст для перевода
    - **source_lang**: Исходный язык (код)
    - **target_lang**: Целевой язык (код)
    - **context**: Опциональный контекст для улучшения перевода
    """
    # Проверяем что языки поддерживаются
    supported_codes = [l["code"] for l in SUPPORTED_LANGUAGES]
    
    if request.target_lang not in supported_codes:
        raise HTTPException(
            status_code=400,
            detail=f"Language {request.target_lang} is not supported"
        )
    
    # Переводим
    try:
        translated = translate_with_ollama(
            request.text,
            request.source_lang,
            request.target_lang,
            request.context
        )
        
        return TranslateResponse(
            translated_text=translated,
            source_lang=request.source_lang,
            target_lang=request.target_lang,
            success=True
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    # Запуск на порту 8002 (отдельно от основного API на 8001)
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8002,
        log_level="info"
    )
