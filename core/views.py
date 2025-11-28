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

def get_client_ip_and_location(request):
    """Get client IP address and location"""
    # Get IP address
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        ip = x_forwarded_for.split(',')[0].strip()
    else:
        ip = request.META.get('REMOTE_ADDR')
    
    country = ''
    city = ''
    
    # Get location from IP
    try:
        response = requests.get(f'http://ip-api.com/json/{ip}', timeout=2)
        if response.status_code == 200:
            data = response.json()
            country = data.get('country', '')
            city = data.get('city', '')
    except:
        pass
    
    return ip, country, city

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
                quote = form1.save(commit=False)
                ip, country, city = get_client_ip_and_location(request)
                quote.ip_address = ip
                quote.country = country
                quote.city = city
                quote.language = lang_code
                quote.save()
                return redirect(f'/{lang_code}/?quote_submitted=true')
        elif form_type == "quote2":
            form2 = QuoteRequestFormEx(request.POST)
            if form2.is_valid():
                quote = form2.save(commit=False)
                ip, country, city = get_client_ip_and_location(request)
                quote.ip_address = ip
                quote.country = country
                quote.city = city
                quote.language = lang_code
                quote.save()
                return redirect(f'/{lang_code}/?quote_submitted=true')

    context = {
        'cars_for_sale': cars_data,
        'form1': form1,
        'form2': form2,
        'languages': _sort_languages(available_langs),
        'current_lang_code': lang_code,
        'lang': lang_code,
        'translations_json': json.dumps(translations),
        'page_title': translations.get('meta_title', 'Marine Transport Logistics - Ship Cars Worldwide'),
        'meta_description': translations.get('meta_description', 'Need to ship a car? Import and Export all types of vehicles. Cheapest moving between ports. Best auto transport shipping company.'),
        'og_title': translations.get('meta_og_title', 'Marine Transport Logistics'),
        'og_description': translations.get('meta_og_description', 'Need to ship a car? Import and Export all types of vehicles. Cheapest moving between ports. Best auto transport shipping company.'),
        'social_links': {
            'facebook': 'https://www.facebook.com/pg/MarineTransportLogistics/reviews/',
            'instagram': 'https://www.instagram.com/mtlshipping/',
            'telegram': 'https://t.me/Mtlworld_bot',
        },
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
        logger.exception("Network error while requesting VIN %s: %s", vin, e)
        return JsonResponse({'success': False, 'message': f'Network error: {e}'}, status=500)


def quote_success_view(request, lang=None):
    available_langs = Language.objects.filter(is_active=True)
    default_lang_code = 'en'

    lang_code = request.GET.get('lang')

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
    context = {
        'languages': _sort_languages(available_langs),
        'current_lang_code': lang_code,
        'lang': lang_code,
        'translations_json': json.dumps(translations),
    }
    return render(request, 'quote_success.html', context)


def port_page_view(request, port_code, lang=None):
    """View for individual port SEO pages"""
    available_langs = Language.objects.filter(is_active=True)
    default_lang_code = 'en'
    
    # Determine language
    lang_code = lang or request.GET.get('lang', default_lang_code)
    if not available_langs.filter(code=lang_code).exists():
        lang_code = default_lang_code
    
    # Get port page
    try:
        lang_obj = Language.objects.get(code=lang_code)
        port_page = PortPage.objects.get(port_code=port_code, language=lang_obj, is_published=True)
    except (PortPage.DoesNotExist, Language.DoesNotExist):
        # Try English version as fallback
        try:
            lang_obj = Language.objects.get(code='en')
            port_page = PortPage.objects.get(port_code=port_code, language=lang_obj, is_published=True)
            lang_code = 'en'
        except (PortPage.DoesNotExist, Language.DoesNotExist):
            from django.http import Http404
            raise Http404("Port page not found")
    
    # Get translations
    translations = {}
    try:
        with open(lang_obj.dictionary_file.path, 'r', encoding='utf-8') as f:
            translations = json.load(f)
    except FileNotFoundError:
        pass
    
    # Get forms
    form1 = QuoteRequestForm()
    form2 = QuoteRequestFormEx()
    
    # Handle form submissions
    if request.method == 'POST':
        form_type = request.POST.get("form_type")
        if form_type == "quote1":
            form1 = QuoteRequestForm(request.POST)
            if form1.is_valid():
                form1.save()
                return redirect(f'/{lang_code}/?quote_submitted=true')
        elif form_type == "quote2":
            form2 = QuoteRequestFormEx(request.POST)
            if form2.is_valid():
                form2.save()
                return redirect(f'/{lang_code}/?quote_submitted=true')
    
    context = {
        'port_page': port_page,
        'form1': form1,
        'form2': form2,
        'languages': _sort_languages(available_langs),
        'current_lang_code': lang_code,
        'lang': lang_code,
        'translations_json': json.dumps(translations),
    }
    
    return render(request, 'port_page.html', context)


def port_list_view(request, lang=None):
    """View for listing all available port pages"""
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


def vin_detail(request, vin):
    """
    Отображает главную страницу с автоматическим открытием VIN
    VIN будет обработан JavaScript на клиенте
    """
    # Используем ту же логику что и index view
    return index(request, lang=None)


@csrf_exempt
def api_orders_by_vin(request, vin):
    """
    Proxy endpoint для получения данных заказа по VIN из dispatch.mtlworld.net
    Решает проблему CORS при запросах из браузера
    """
    if request.method != 'GET':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    
    try:
        # API token для dispatch.mtlworld.net
        api_token = "0rGrNYmDc49iDZ9de2SSrPcfzAqIbAmeQuGfZ6dI1oZraYFUD2ZQWtqkzjBjXHXJ"
        
        # Делаем запрос к внешнему API
        external_url = f"https://dispatch.mtlworld.net/api/orders/vin/{vin}"
        headers = {
            'Authorization': f'Bearer {api_token}',
            'Content-Type': 'application/json',
        }
        
        logger.info(f"Fetching order data for VIN: {vin} from {external_url}")
        
        response = requests.get(external_url, headers=headers, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            logger.info(f"Successfully fetched order data for VIN: {vin}")
            return JsonResponse({
                'success': True,
                'data': data
            })
        elif response.status_code == 404:
            logger.warning(f"Order not found for VIN: {vin}")
            return JsonResponse({
                'success': False,
                'message': 'Order not found'
            }, status=404)
        else:
            logger.error(f"API error for VIN {vin}: {response.status_code}")
            return JsonResponse({
                'success': False,
                'message': f'API error: {response.status_code}'
            }, status=response.status_code)
            
    except requests.exceptions.Timeout:
        logger.error(f"Timeout fetching order data for VIN: {vin}")
        return JsonResponse({
            'success': False,
            'message': 'Request timeout'
        }, status=504)
    except requests.exceptions.RequestException as e:
        logger.error(f"Request error for VIN {vin}: {str(e)}")
        return JsonResponse({
            'success': False,
            'message': f'Request error: {str(e)}'
        }, status=500)
    except Exception as e:
        logger.error(f"Unexpected error for VIN {vin}: {str(e)}")
        return JsonResponse({
            'success': False,
            'message': f'Internal error: {str(e)}'
        }, status=500)