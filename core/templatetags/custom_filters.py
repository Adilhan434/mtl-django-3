from django import template

register = template.Library()

@register.filter
def mult(value, arg):
    """Multiply the value by the argument"""
    try:
        return float(value) * float(arg)
    except (ValueError, TypeError):
        return value

@register.filter
def flag_code(lang_code):
    """Map language code to a country code for CSS flag icons."""
    mapping = {
        'en': 'us',
        'ru': 'ru',
        'uk': 'ua',
        'es': 'es',
        'fr': 'fr',
        'ka': 'ge',
        'kk': 'kz',
        'pl': 'pl',
        'be': 'by',
        'ar': 'sa',
        'ar_kw': 'kw',
        'fr_ne': 'ne',
        'tg': 'tj',
        'tk': 'tm',
        'uz': 'uz',
    }
    return mapping.get(str(lang_code).lower(), str(lang_code).lower())