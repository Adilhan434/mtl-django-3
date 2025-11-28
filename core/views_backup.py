import json
import requests
from datetime import datetime
from .forms import QuoteRequestForm, QuoteRequestFormEx
from django.shortcuts import render, redirect
from django.http import JsonResponse, HttpRequest
from django.views.decorators.http import require_POST
from django.views.decorators.csrf import csrf_exempt
from django.core.mail import send_mail
from .models import *
from django.conf import settings
from django.template.loader import render_to_string
import logging

logger = logging.getLogger(__name__)

def _sort_languages(queryset):
    desired_order = [
        'en',       # English
        'uk',       # Ukrainian
        'pl',       # Polish
        'ka',       # Georgian
        'uz',       # Uzbek
        'tg',       # Tajik
        'tk',       # Turkmen
        'be',       # Belarusian
        'kk',       # Kazakh (before Russian as requested)
        'ru',       # Russian
        'ar',       # Arabic
        'fr',       # French
        'es',       # Spanish
        'ar_kw',    # Kuwaiti Arabic
        'fr_ne',    # Niger (French)
    ]
    order_index = {code: i for i, code in enumerate(desired_order)}
    return sorted(list(queryset), key=lambda l: order_index.get(l.code, len(desired_order)))


def index(request: HttpRequest, lang=None):
    available_langs = Language.objects.filter(is_active=True)
    default_lang_code = 'en'

    lang_code = request.GET.get('lang')

    if not lang_code and lang:
        if available_langs.filter(code=lang).exists():
            lang_code = lang

    # if not lang_code and 'HTTP_ACCEPT_LANGUAGE' in request.META:
    #     browser_lang = request.META['HTTP_ACCEPT_LANGUAGE'].split(',')[0].split('-')[0]
    #     if available_langs.filter(code=browser_lang).exists():
    #         lang_code = browser_lang

    if not lang_code or not available_langs.filter(code=lang_code).exists():
        lang_code = default_lang_code

    translations = {}
    try:
        lang_object = Language.objects.get(code=lang_code)
        with open(lang_object.dictionary_file.path, 'r', encoding='utf-8') as f:
            translations = json.load(f)
    except (Language.DoesNotExist, FileNotFoundError):
        try:
            lang_object = Language.objects.get(code=default_lang_code)
            with open(lang_object.dictionary_file.path, 'r', encoding='utf-8') as f:
                translations = json.load(f)
        except (Language.DoesNotExist, FileNotFoundError):
            pass

    cars_data = Car.objects.all()
    form1 = QuoteRequestForm()
    form2 = QuoteRequestFormEx()

    if request.method == 'POST':
        form_type = request.POST.get("form_type")
        if form_type == "quote1":
            form1 = QuoteRequestForm(request.POST)
            if form1.is_valid():
                form1.save()
                return redirect('quote_success', lang=lang_code)
        elif form_type == "quote2":
            form2 = QuoteRequestFormEx(request.POST)
            if form2.is_valid():
                form2.save()
                return redirect('quote_success', lang=lang_code)

    context = {
        'cars_for_sale': cars_data,
        'form1': form1,
        'form2': form2,
        'languages': _sort_languages(available_langs),
        'current_lang_code': lang_code,
        'lang': lang_code,
        'translations_json': json.dumps(translations),
    }
    return render(request, 'index.html', context)


def format_date(date_string):
    if not date_string:
        return None
    try:
        return datetime.fromisoformat(date_string.replace('Z', '+00:00')).strftime('%m.%d.%y')
    except (ValueError, TypeError):
        return None


def safe_get(obj, *keys, default=None):
    current = obj
    for k in keys:
        if not isinstance(current, dict):
            return default
        current = current.get(k)
        if current is None:
            return default
    return current

def format_api_response(api_data):
    if not api_data or not isinstance(api_data, dict):
        return None

    data = api_data.get('data') or {}
    sg = lambda *keys: safe_get(data, *keys, default=None)

    order_status = {
        'current_status': sg('parkingDetails', 'status'),
        'stages': {
            'auction': {'date': format_date(sg('auction', 'purchaseDate'))},
            'received': {'date': format_date(sg('parkingDetails', 'parkingDate'))},
            'loaded': {'date': format_date(sg('shipment', 'departureDate'))},
            'in_transit': {'date': format_date(sg('shipment', 'departureDate'))},
            'arrive': {'date': format_date(sg('shipment', 'arrivalDate'))}
        }
    }

    vehicle_info = {
        'make': sg('specifications', 'make'),
        'model': sg('specifications', 'model'),
        'year': sg('specifications', 'year'),
        'color': sg('specifications', 'color') or 'N/A',
        'body_type': sg('specifications', 'bodyType'),
        'engine': sg('specifications', 'engineType'),
    }

    shipping_info = {
        'sale_origin': sg('auction', 'name'),
        'delivery_to_branch': sg('auction', 'terminal'),
        'origin_port': sg('shipment', 'originPort'),
        'destination_port': sg('shipment', 'destinationPort'),
        'container': sg('shipment', 'container'),
        'booking': sg('shipment', 'booking'),
        'carrier': sg('shipment', 'carrierOut'),
        'waybill': sg('shipment', 'name'),
        'departure': format_date(sg('shipment', 'departureDate')),
        'arrival': format_date(sg('shipment', 'arrivalDate')),
        'status': sg('parkingDetails', 'status'),
    }

    photos = {'auction': [], 'received': [], 'destination': []}
    assets = data.get('assets')
    if isinstance(assets, list):
        for asset in assets:
            if not isinstance(asset, dict):
                continue
            asset_type = (asset.get('type') or '').lower()
            val = asset.get('value')
            if not val:
                continue

            source = (asset.get('source') or '').lower()
            role = (asset.get('role') or '').lower()

            if asset_type == 'image' or asset_type == 'photo' or source in ('title', 'auction') or role in ('title', 'auction'):
                photos['auction'].append(val)
            elif source in ('inspection', 'received', 'warehouse') or role in ('inspection', 'received', 'warehouse'):
                photos['received'].append(val)
            else:
                photos['destination'].append(val)

    return {
        'order_status': order_status,
        'vehicle_information': vehicle_info,
        'shipping': shipping_info,
        'photos': photos
    }



def vin_api_view(request: HttpRequest):
    vin = request.GET.get('vin')
    if not vin:
        return JsonResponse({'success': False, 'message': 'VIN code is required.'}, status=400)

    timestamp = round(datetime.now().timestamp() * 1000)
    api_url = f"https://check.mtlworld.net/api/vehicle/{vin}?t={timestamp}"

    try:
        response = requests.get(api_url, timeout=10, verify=False)

        if response.status_code != 200:
            logger.warning("VIN API returned status %s for VIN %s", response.status_code, vin)
            return JsonResponse({'success': False, 'message': 'Failed to fetch data from the provider.'}, status=502)

        try:
            raw_data = response.json()
        except ValueError:
            logger.exception("VIN API returned non-JSON for VIN %s: %s", vin, response.text[:1000])
            return JsonResponse({'success': False, 'message': 'Invalid response from provider.'}, status=502)

        logger.debug("VIN API raw data for %s: %s", vin, raw_data)

        if not raw_data.get('success'):
            return JsonResponse({'success': False, 'message': raw_data.get('message', 'Vehicle not found.')}, status=404)

        formatted_data = format_api_response(raw_data)

        if not formatted_data:
            logger.error("Failed to parse vehicle data for VIN %s (raw_data: %s)", vin, raw_data)
            return JsonResponse({'success': False, 'message': 'Failed to parse vehicle data.'}, status=500)

        return JsonResponse({
            'success': True,
            'message': 'Vehicle data retrieved successfully.',
            'data': formatted_data
        })

    except requests.RequestException as e:
    available_langs = Language.objects.filter(is_active=True)
    default_lang_code = 'en'
    
    # Determine language
    lang_code = lang or request.GET.get('lang', default_lang_code)
    if not available_langs.filter(code=lang_code).exists():
        lang_code = default_lang_code
    
    # Get translations
    translations = {}
    try:
        lang_obj = Language.objects.get(code=lang_code)
        with open(lang_obj.dictionary_file.path, 'r', encoding='utf-8') as f:
            translations = json.load(f)
    except (Language.DoesNotExist, FileNotFoundError):
        pass
    
    # Get all published port pages for current language
    try:
        lang_obj = Language.objects.get(code=lang_code)
        port_pages = PortPage.objects.filter(language=lang_obj, is_published=True).order_by('port_name')
    except Language.DoesNotExist:
        port_pages = []
    
    # Group by continent
    ports_by_continent = {}
    for port in port_pages:
        continent = port.continent or 'Other'
        if continent not in ports_by_continent:
            ports_by_continent[continent] = []
        ports_by_continent[continent].append(port)
    
    context = {
        'ports_by_continent': ports_by_continent,
        'languages': _sort_languages(available_langs),
        'current_lang_code': lang_code,
        'lang': lang_code,
        'translations_json': json.dumps(translations),
    }
    
    return render(request, 'port_list.html', context)