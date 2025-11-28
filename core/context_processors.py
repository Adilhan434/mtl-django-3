from django.conf import settings


def social_links(request):
    default_links = {
        "facebook": "#",
        "instagram": "#",
        "telegram": "#",
    }
    links = getattr(settings, "SOCIAL_LINKS", default_links)
    return {"social_links": links}