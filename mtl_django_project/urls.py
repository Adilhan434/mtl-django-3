from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.views.generic import RedirectView

urlpatterns = [
    # Старая админка Django (оставляем)
    path('admin-e2b1c9a5-mlt-portal-2025/', admin.site.urls),
    
    # AI Web System Admin
    path('admin-ai-web-system/', include('ai_web_admin.urls')),
    
    # Редирект со старого URL на новый
    path('admin-dispatch-2025-mtl/', RedirectView.as_view(url='/admin-ai-web-system/', permanent=True)),
    path('admin-dispatch-2025-mtl/<path:path>', RedirectView.as_view(url='/admin-ai-web-system/%(path)s', permanent=True)),
    
    # Основной сайт
    path('', include('core.urls')),
]

# Serve media files in development
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)