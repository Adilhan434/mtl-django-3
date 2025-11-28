from django.urls import path, re_path
from . import views

# Place specific routes BEFORE the catch-all language route to avoid shadowing
urlpatterns = [
    path('app/include/vin_api.php', views.vin_api_view, name='vin_api'),
    # API endpoint для получения данных заказа по VIN
    path('api/orders/vin/<str:vin>', views.api_orders_by_vin, name='api_orders_by_vin'),
    path('<str:lang>/quote/success/', views.quote_success_view, name='quote_success'),
    path('ports/', views.port_list_view, name='port_list'),
    path('<str:lang>/ports/', views.port_list_view, name='port_list_lang'),
    path('ports/<str:port_code>/', views.port_page_view, name='port_page'),
    path('<str:lang>/ports/<str:port_code>/', views.port_page_view, name='port_page_lang'),
    # VIN detail route - exactly 17 characters (VIN format)
    re_path(r'^(?P<vin>[A-HJ-NPR-Z0-9]{17})/$', views.vin_detail, name='vin_detail'),
    path('', views.index, name='index'),
    path('<str:lang>/', views.index, name='index'),
]