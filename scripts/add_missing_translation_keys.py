#!/usr/bin/env python3
"""
Скрипт для добавления недостающих ключей перевода во все языковые файлы.
Добавляет car_available, car_sold, vin_label с переводами для каждого языка.
"""

import json
import os

# Базовый путь к языковым файлам
LANGUAGES_DIR = '/home/mtlworld/media/languages'

# Новые ключи с переводами для каждого языка
NEW_KEYS = {
    'en': {
        'car_available': 'Available',
        'car_sold': 'Sold',
        'vin_label': 'VIN:'
    },
    'uk': {
        'car_available': 'Доступний',
        'car_sold': 'Продано',
        'vin_label': 'VIN:'
    },
    'ru': {
        'car_available': 'Доступен',
        'car_sold': 'Продан',
        'vin_label': 'VIN:'
    },
    'pl': {
        'car_available': 'Dostępny',
        'car_sold': 'Sprzedany',
        'vin_label': 'VIN:'
    },
    'ka': {
        'car_available': 'ხელმისაწვდომია',
        'car_sold': 'გაყიდულია',
        'vin_label': 'VIN:'
    },
    'uz': {
        'car_available': 'Mavjud',
        'car_sold': 'Sotilgan',
        'vin_label': 'VIN:'
    },
    'tg': {
        'car_available': 'Дастрас',
        'car_sold': 'Фурӯхта шуд',
        'vin_label': 'VIN:'
    },
    'tk': {
        'car_available': 'Elýeterli',
        'car_sold': 'Satyldy',
        'vin_label': 'VIN:'
    },
    'be': {
        'car_available': 'Даступны',
        'car_sold': 'Прададзены',
        'vin_label': 'VIN:'
    },
    'kk': {
        'car_available': 'Қолжетімді',
        'car_sold': 'Сатылды',
        'vin_label': 'VIN:'
    },
    'ar': {
        'car_available': 'متاح',
        'car_sold': 'مباع',
        'vin_label': 'VIN:'
    },
    'fr': {
        'car_available': 'Disponible',
        'car_sold': 'Vendu',
        'vin_label': 'VIN:'
    },
    'es': {
        'car_available': 'Disponible',
        'car_sold': 'Vendido',
        'vin_label': 'VIN:'
    },
    'ar_kw': {
        'car_available': 'متاح',
        'car_sold': 'مباع',
        'vin_label': 'VIN:'
    },
    'fr_ne': {
        'car_available': 'Disponible',
        'car_sold': 'Vendu',
        'vin_label': 'VIN:'
    }
}

def add_keys_to_language_file(lang_code):
    """Добавляет недостающие ключи в файл языка"""
    file_path = os.path.join(LANGUAGES_DIR, f'{lang_code}.json')
    
    if not os.path.exists(file_path):
        print(f'⚠️  Файл {file_path} не найден, пропускаем...')
        return
    
    try:
        # Читаем существующий файл
        with open(file_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        # Проверяем и добавляем новые ключи
        keys_added = []
        if lang_code in NEW_KEYS:
            for key, value in NEW_KEYS[lang_code].items():
                if key not in data:
                    data[key] = value
                    keys_added.append(key)
        
        if keys_added:
            # Сохраняем обновлённый файл
            with open(file_path, 'w', encoding='utf-8') as f:
                json.dump(data, f, ensure_ascii=False, indent=2)
            print(f'✅ {lang_code}.json: добавлено {len(keys_added)} ключей: {", ".join(keys_added)}')
        else:
            print(f'ℹ️  {lang_code}.json: все ключи уже существуют')
    
    except Exception as e:
        print(f'❌ Ошибка при обработке {lang_code}.json: {e}')

def main():
    """Главная функция"""
    print('🚀 Начинаем добавление недостающих ключей перевода...\n')
    
    # Обрабатываем все языки
    for lang_code in NEW_KEYS.keys():
        add_keys_to_language_file(lang_code)
    
    print('\n✨ Готово!')

if __name__ == '__main__':
    main()
