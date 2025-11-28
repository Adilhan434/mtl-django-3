from django.urls import path
from . import views
from . import views_image_picker

app_name = 'ai_web_admin'

urlpatterns = [
    # Auth
    path('', views.login_view, name='login'),
    path('logout/', views.logout_view, name='logout'),
    
    # Main pages
    path('dashboard/', views.dashboard_view, name='dashboard'),
    path('logs/', views.logs_view, name='logs'),
    path('users/', views.users_view, name='users'),
    path('users/create/', views.user_create_view, name='user_create'),
    path('users/<int:user_id>/edit/', views.user_edit_view, name='user_edit'),
    path('api/', views.api_view, name='api'),
    path('prompts/', views.prompts_view, name='prompts'),
    
    # Port Pages
    path('port-pages/', views.port_pages_view, name='port_pages'),
    path('port-pages/dashboard/', views.port_pages_dashboard_view, name='port_pages_dashboard'),
    path('port-pages/create/', views.port_page_create_view, name='port_page_create'),
    path('port-pages/create-ai/', views.port_page_create_ai_view, name='port_page_create_ai'),
    path('port-pages/<int:page_id>/edit/', views.port_page_edit_view, name='port_page_edit'),
    path('port-pages/<int:page_id>/delete/', views.port_page_delete_view, name='port_page_delete'),
    path('port-pages/<int:page_id>/translate/', views.port_page_translate_view, name='port_page_translate'),
    path('port-pages/<int:page_id>/translation-progress/', views.port_page_translation_progress_view, name='port_page_translation_progress'),
    
    # AI API
    path('api/generate-field/', views.ai_generate_field_view, name='ai_generate_field'),
    
    # Image Picker
    path('image-picker/', views_image_picker.image_picker_view, name='image_picker'),
    path('get-random-image/', views_image_picker.get_random_image, name='get_random_image'),
    path('approve-image/', views_image_picker.approve_image, name='approve_image'),
    path('approved-images/', views_image_picker.approved_images_list, name='approved_images'),
    
    # Quotes
    path('quotes/', views.quotes_calendar_view, name='quotes'),
    path('quotes/delete/<int:quote_id>/', views.delete_quote, name='delete_quote'),
]
