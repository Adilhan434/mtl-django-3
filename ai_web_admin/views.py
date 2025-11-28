from django.shortcuts import render, redirect, get_object_or_404
from django.http import JsonResponse, StreamingHttpResponse
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required, user_passes_test
from django.contrib.auth.models import User
from django.contrib import messages
from django.core.paginator import Paginator
from django.db.models import Count, Avg, Q
from django.utils import timezone
from datetime import timedelta
from core.models import VisitorAnalytics, PortPage, Language, QuoteRequest
from core.ai_translation import AITranslationService
import os
import json
import threading


def is_staff_user(user):
    """Check if user is staff"""
    return user.is_authenticated and user.is_staff


def login_view(request):
    """Login page"""
    if request.user.is_authenticated:
        return redirect('ai_web_admin:dashboard')
    
    if request.method == 'POST':
        username = request.POST.get('username')
        password = request.POST.get('password')
        user = authenticate(request, username=username, password=password)
        
        if user is not None and user.is_staff:
            login(request, user)
            return redirect('ai_web_admin:dashboard')
        else:
            messages.error(request, 'Invalid credentials or insufficient permissions')
    
    return render(request, 'ai_web_admin/login.html')


def logout_view(request):
    """Logout"""
    logout(request)
    return redirect('ai_web_admin:login')


@login_required(login_url='ai_web_admin:login')
@user_passes_test(is_staff_user, login_url='ai_web_admin:login')
def dashboard_view(request):
    """Dashboard with visitor statistics"""
    # Get date range (last 30 days)
    end_date = timezone.now()
    start_date = end_date - timedelta(days=30)
    
    # Total visits
    total_visits = VisitorAnalytics.objects.filter(visit_time__gte=start_date).count()
    
    # Unique visitors
    unique_visitors = VisitorAnalytics.objects.filter(
        visit_time__gte=start_date
    ).values('ip_address').distinct().count()
    
    # Average time spent
    avg_time = VisitorAnalytics.objects.filter(
        visit_time__gte=start_date
    ).aggregate(Avg('time_spent'))['time_spent__avg'] or 0
    
    # Total port pages
    total_pages = PortPage.objects.filter(is_published=True).count()
    
    # Top countries
    top_countries = VisitorAnalytics.objects.filter(
        visit_time__gte=start_date
    ).exclude(country='').values('country').annotate(
        count=Count('id')
    ).order_by('-count')[:10]
    
    # Top pages
    top_pages = VisitorAnalytics.objects.filter(
        visit_time__gte=start_date
    ).values('page_url').annotate(
        count=Count('id')
    ).order_by('-count')[:10]
    
    # Device stats
    device_stats = VisitorAnalytics.objects.filter(
        visit_time__gte=start_date
    ).values('device_type').annotate(
        count=Count('id')
    ).order_by('-count')
    
    # Recent visitors
    recent_visitors = VisitorAnalytics.objects.filter(
        visit_time__gte=start_date
    ).order_by('-visit_time')[:20]
    
    # Last 7 days activity
    last_7_days = []
    for i in range(6, -1, -1):
        day = end_date - timedelta(days=i)
        day_start = day.replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        count = VisitorAnalytics.objects.filter(
            visit_time__gte=day_start,
            visit_time__lt=day_end
        ).count()
        last_7_days.append({
            'date': day,
            'count': count
        })
    
    context = {
        'total_visits': total_visits,
        'unique_visitors': unique_visitors,
        'avg_time': int(avg_time),
        'total_pages': total_pages,
        'top_countries': top_countries,
        'top_pages': top_pages,
        'device_stats': device_stats,
        'recent_visitors': recent_visitors,
        'last_7_days': last_7_days,
        'start_date': start_date,
        'end_date': end_date,
    }
    
    return render(request, 'ai_web_admin/dashboard.html', context)


@login_required(login_url='ai_web_admin:login')
@user_passes_test(is_staff_user, login_url='ai_web_admin:login')
def logs_view(request):
    """Visitor analytics logs"""
    # Filters
    country_filter = request.GET.get('country', '')
    device_filter = request.GET.get('device', '')
    date_from = request.GET.get('date_from', '')
    date_to = request.GET.get('date_to', '')
    search = request.GET.get('search', '')
    
    # Base queryset
    logs = VisitorAnalytics.objects.all().order_by('-visit_time')
    
    # Apply filters
    if country_filter:
        logs = logs.filter(country=country_filter)
    
    if device_filter:
        logs = logs.filter(device_type=device_filter)
    
    if date_from:
        logs = logs.filter(visit_time__gte=date_from)
    
    if date_to:
        logs = logs.filter(visit_time__lte=date_to)
    
    if search:
        logs = logs.filter(
            Q(ip_address__icontains=search) |
            Q(page_url__icontains=search) |
            Q(country__icontains=search) |
            Q(city__icontains=search)
        )
    
    # Get unique countries and devices for filters
    countries = VisitorAnalytics.objects.exclude(country='').values_list('country', flat=True).distinct()
    devices = VisitorAnalytics.objects.exclude(device_type='').values_list('device_type', flat=True).distinct()
    
    # Pagination (50 per page)
    from django.core.paginator import Paginator
    paginator = Paginator(logs, 50)
    page_number = request.GET.get('page', 1)
    page_obj = paginator.get_page(page_number)
    
    context = {
        'page_obj': page_obj,
        'countries': countries,
        'devices': devices,
        'filters': {
            'country': country_filter,
            'device': device_filter,
            'date_from': date_from,
            'date_to': date_to,
            'search': search,
        }
    }
    
    return render(request, 'ai_web_admin/logs.html', context)


@login_required(login_url='ai_web_admin:login')
@user_passes_test(is_staff_user, login_url='ai_web_admin:login')
def users_view(request):
    """User management"""
    users = User.objects.all().order_by('-date_joined')
    
    context = {
        'users': users,
    }
    
    return render(request, 'ai_web_admin/users.html', context)


@login_required(login_url='ai_web_admin:login')
@user_passes_test(is_staff_user, login_url='ai_web_admin:login')
def user_edit_view(request, user_id):
    """Edit user - ВНУТРИ НОВОЙ АДМИНКИ"""
    user_obj = get_object_or_404(User, id=user_id)
    
    if request.method == 'POST':
        user_obj.username = request.POST.get('username')
        user_obj.email = request.POST.get('email', '')
        user_obj.first_name = request.POST.get('first_name', '')
        user_obj.last_name = request.POST.get('last_name', '')
        user_obj.is_active = 'is_active' in request.POST
        user_obj.is_staff = 'is_staff' in request.POST
        user_obj.is_superuser = 'is_superuser' in request.POST
        
        # Change password if provided
        password = request.POST.get('password', '')
        password_confirm = request.POST.get('password_confirm', '')
        
        if password:
            if password == password_confirm:
                user_obj.set_password(password)
            else:
                messages.error(request, 'Passwords do not match!')
                return render(request, 'ai_web_admin/user_edit.html', {'user_obj': user_obj})
        
        user_obj.save()
        messages.success(request, f'User "{user_obj.username}" updated successfully!')
        return redirect('ai_web_admin:users')
    
    context = {'user_obj': user_obj}
    return render(request, 'ai_web_admin/user_edit.html', context)


@login_required(login_url='ai_web_admin:login')
@user_passes_test(is_staff_user, login_url='ai_web_admin:login')
def user_create_view(request):
    """Create new user - ВНУТРИ НОВОЙ АДМИНКИ"""
    if request.method == 'POST':
        username = request.POST.get('username')
        password = request.POST.get('password')
        password_confirm = request.POST.get('password_confirm')
        
        if password != password_confirm:
            messages.error(request, 'Passwords do not match!')
            return render(request, 'ai_web_admin/user_create.html')
        
        # Create user
        user_obj = User.objects.create_user(
            username=username,
            password=password,
            email=request.POST.get('email', ''),
            first_name=request.POST.get('first_name', ''),
            last_name=request.POST.get('last_name', '')
        )
        
        user_obj.is_active = 'is_active' in request.POST
        user_obj.is_staff = 'is_staff' in request.POST
        user_obj.is_superuser = 'is_superuser' in request.POST
        user_obj.save()
        
        messages.success(request, f'User "{user_obj.username}" created successfully!')
        return redirect('ai_web_admin:users')
    
    return render(request, 'ai_web_admin/user_create.html')


@login_required(login_url='ai_web_admin:login')
@user_passes_test(is_staff_user, login_url='ai_web_admin:login')
def api_view(request):
    """API management"""
    # TODO: Implement API token management
    context = {}
    return render(request, 'ai_web_admin/api.html', context)


@login_required(login_url='ai_web_admin:login')
@user_passes_test(is_staff_user, login_url='ai_web_admin:login')
def prompts_view(request):
    """Prompts editor - 7 файлов"""
    prompts_dir = '/home/mtlworld/prompts/'
    
    # Load all 7 prompts
    prompts = {}
    prompt_files = {
        'ports_from': '1_ports_from.txt',
        'ports_to': '2_ports_to.txt',
        'seo_keywords': '3_seo_keywords.txt',
        'content_structure': '4_content_structure.txt',
        'content_requirements': '5_content_requirements.txt',
        'internal_links': '6_internal_links.txt',
        'language_rules': '7_language_url_rules.txt',
    }
    
    for key, filename in prompt_files.items():
        try:
            with open(os.path.join(prompts_dir, filename), 'r') as f:
                prompts[key] = f.read()
        except:
            prompts[key] = ''
    
    # Save if POST
    if request.method == 'POST':
        prompt_type = request.POST.get('prompt_type')
        content = request.POST.get('content', '')
        
        if prompt_type in prompt_files:
            try:
                filename = prompt_files[prompt_type]
                with open(os.path.join(prompts_dir, filename), 'w') as f:
                    f.write(content)
                
                # Friendly names for messages
                names = {
                    'ports_from': 'Ports From (US)',
                    'ports_to': 'Ports To (Destinations)',
                    'seo_keywords': 'SEO Keywords',
                    'content_structure': 'Content Structure',
                    'content_requirements': 'Content Requirements',
                    'internal_links': 'Internal Links',
                    'language_rules': 'Languages & URL Rules',
                }
                messages.success(request, f'{names[prompt_type]} saved successfully!')
                return redirect('ai_web_admin:prompts')
            except Exception as e:
                messages.error(request, f'Error saving: {str(e)}')
    
    context = prompts
    return render(request, 'ai_web_admin/prompts.html', context)


@login_required(login_url='ai_web_admin:login')
@user_passes_test(is_staff_user, login_url='ai_web_admin:login')
def port_pages_view(request):
    """Port pages management - redirect to dashboard"""
    return redirect('ai_web_admin:port_pages_dashboard')


@login_required(login_url='ai_web_admin:login')
@user_passes_test(is_staff_user, login_url='ai_web_admin:login')
def port_pages_dashboard_view(request):
    """Port pages dashboard with filters"""
    # Get filter parameters
    selected_languages = request.GET.getlist('language')
    status_filter = request.GET.get('status', '')
    date_from = request.GET.get('date_from', '')
    date_to = request.GET.get('date_to', '')
    port_filter = request.GET.get('port', '')
    search = request.GET.get('search', '')
    
    # Base queryset
    pages = PortPage.objects.all().select_related('language').order_by('-created_at')
    
    # Apply filters
    if selected_languages:
        pages = pages.filter(language__code__in=selected_languages)
    
    if status_filter == 'published':
        pages = pages.filter(is_published=True)
    elif status_filter == 'draft':
        pages = pages.filter(is_published=False)
    
    if date_from:
        pages = pages.filter(created_at__gte=date_from)
    
    if date_to:
        pages = pages.filter(created_at__lte=date_to)
    
    if port_filter:
        pages = pages.filter(
            Q(port_name__icontains=port_filter) |
            Q(port_code__icontains=port_filter)
        )
    
    if search:
        pages = pages.filter(
            Q(port_name__icontains=search) |
            Q(port_code__icontains=search) |
            Q(meta_title__icontains=search)
        )
    
    # Statistics
    total_pages = PortPage.objects.count()
    published_pages = PortPage.objects.filter(is_published=True).count()
    draft_pages = PortPage.objects.filter(is_published=False).count()
    languages_count = Language.objects.count()
    
    # Get all languages for filter
    languages = Language.objects.all()
    
    # Pagination
    from django.core.paginator import Paginator
    paginator = Paginator(pages, 50)
    page_number = request.GET.get('page', 1)
    page_obj = paginator.get_page(page_number)
    
    # Build query string for pagination
    query_params = request.GET.copy()
    if 'page' in query_params:
        query_params.pop('page')
    query_string = '&' + query_params.urlencode() if query_params else ''
    
    # Posts by date for calendar
    from django.db.models.functions import TruncDate
    posts_by_date = PortPage.objects.annotate(
        date=TruncDate('created_at')
    ).values('date').annotate(
        count=Count('id')
    ).order_by('date')
    
    # Convert to dict {date: count}
    posts_calendar = {}
    for item in posts_by_date:
        if item['date']:
            posts_calendar[item['date'].strftime('%Y-%m-%d')] = item['count']
    
    context = {
        'page_obj': page_obj,
        'languages': languages,
        'selected_languages': selected_languages,
        'total_pages': total_pages,
        'published_pages': published_pages,
        'draft_pages': draft_pages,
        'languages_count': languages_count,
        'filters': {
            'status': status_filter,
            'date_from': date_from,
            'date_to': date_to,
            'port': port_filter,
            'search': search,
        },
        'query_string': query_string,
        'posts_calendar_json': json.dumps(posts_calendar),
    }
    
    return render(request, 'ai_web_admin/port_pages_dashboard.html', context)


@login_required(login_url='ai_web_admin:login')
@user_passes_test(is_staff_user, login_url='ai_web_admin:login')
def port_page_create_view(request):
    """Create new port page"""
    languages = Language.objects.all()
    
    if request.method == 'POST':
        action = request.POST.get('action', 'save_draft')
        
        # Create new page
        page = PortPage()
        page.port_name = request.POST.get('port_name')
        page.port_code = request.POST.get('port_code')
        page.language_id = request.POST.get('language')
        page.country = request.POST.get('country', '')
        page.continent = request.POST.get('continent', '')
        page.meta_title = request.POST.get('meta_title')
        page.meta_description = request.POST.get('meta_description')
        page.h1_title = request.POST.get('h1_title')
        page.introduction = request.POST.get('introduction')
        page.why_choose_mtl = request.POST.get('why_choose_mtl')
        page.shipping_methods = request.POST.get('shipping_methods')
        page.about_port = request.POST.get('about_port')
        page.shipping_process = request.POST.get('shipping_process')
        page.required_documents = request.POST.get('required_documents')
        page.faq_section = request.POST.get('faq_section')
        
        # Set published status based on action
        page.is_published = (action == 'publish')
        
        # Handle image upload
        if request.FILES.get('port_image'):
            page.port_image = request.FILES['port_image']
        
        # Calculate word count
        import re
        all_text = ' '.join([
            page.introduction,
            page.why_choose_mtl,
            page.shipping_methods,
            page.about_port,
            page.shipping_process,
            page.required_documents,
            page.faq_section
        ])
        text = re.sub(r'<[^>]+>', '', all_text)
        page.word_count = len(text.split())
        
        page.save()
        
        if action == 'publish':
            messages.success(request, f'Post "{page.port_name}" created and published successfully!')
        else:
            messages.success(request, f'Post "{page.port_name}" saved as draft!')
        
        return redirect('ai_web_admin:port_pages_dashboard')
    
    context = {
        'languages': languages,
    }
    
    return render(request, 'ai_web_admin/port_page_create.html', context)


@login_required(login_url='ai_web_admin:login')
@user_passes_test(is_staff_user, login_url='ai_web_admin:login')
def port_page_delete_view(request, page_id):
    """Delete port page"""
    if request.method == 'POST':
        page = get_object_or_404(PortPage, id=page_id)
        page.delete()
        return JsonResponse({'success': True})
    return JsonResponse({'success': False})


@login_required(login_url='ai_web_admin:login')
@user_passes_test(is_staff_user, login_url='ai_web_admin:login')
def port_page_edit_view(request, page_id):
    """Edit port page - ВНУТРИ НОВОЙ АДМИНКИ"""
    page = get_object_or_404(PortPage, id=page_id)
    languages = Language.objects.all()
    
    if request.method == 'POST':
        action = request.POST.get('action', 'save_draft')
        
        # Update page
        page.port_name = request.POST.get('port_name')
        page.port_code = request.POST.get('port_code')
        page.language_id = request.POST.get('language')
        page.country = request.POST.get('country', '')
        page.continent = request.POST.get('continent', '')
        page.meta_title = request.POST.get('meta_title')
        page.meta_description = request.POST.get('meta_description')
        page.h1_title = request.POST.get('h1_title')
        page.introduction = request.POST.get('introduction')
        page.why_choose_mtl = request.POST.get('why_choose_mtl')
        page.shipping_methods = request.POST.get('shipping_methods')
        page.about_port = request.POST.get('about_port')
        page.shipping_process = request.POST.get('shipping_process')
        page.required_documents = request.POST.get('required_documents')
        page.faq_section = request.POST.get('faq_section')
        
        # Set published status based on action
        page.is_published = (action == 'publish')
        
        # Handle image upload
        if request.FILES.get('port_image'):
            page.port_image = request.FILES['port_image']
        
        # Calculate word count
        import re
        all_text = ' '.join([
            page.introduction,
            page.why_choose_mtl,
            page.shipping_methods,
            page.about_port,
            page.shipping_process,
            page.required_documents,
            page.faq_section
        ])
        text = re.sub(r'<[^>]+>', '', all_text)
        page.word_count = len(text.split())
        
        page.save()
        
        if action == 'publish':
            messages.success(request, f'Post "{page.port_name}" updated and published successfully!')
        else:
            messages.success(request, f'Post "{page.port_name}" saved as draft!')
        
        return redirect('ai_web_admin:port_pages_dashboard')
    
    context = {
        'page': page,
        'languages': languages,
    }
    
    return render(request, 'ai_web_admin/port_page_edit.html', context)


@login_required(login_url='ai_web_admin:login')
@user_passes_test(is_staff_user, login_url='ai_web_admin:login')
def port_page_translate_view(request, page_id):
    """Translate post to all languages with progress"""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    
    try:
        # Получаем оригинальный пост
        original_post = get_object_or_404(PortPage, id=page_id)
        
        # Проверяем что пост на английском
        if original_post.language.code != 'en':
            return JsonResponse({
                'error': 'Only English posts can be translated',
                'success': False
            })
        
        # Запускаем перевод в отдельном потоке
        translation_progress = {'current': 0, 'total': 19, 'status': 'starting'}
        
        def translate_callback(progress):
            translation_progress.update(progress)
        
        # Переводим на все языки
        created_posts = AITranslationService.translate_post_to_all_languages(
            original_post,
            progress_callback=translate_callback
        )
        
        return JsonResponse({
            'success': True,
            'message': f'Post translated to {len(created_posts)} languages',
            'created_posts': len(created_posts),
            'languages': [post.language.code for post in created_posts]
        })
        
    except Exception as e:
        return JsonResponse({
            'error': str(e),
            'success': False
        }, status=500)


@login_required(login_url='ai_web_admin:login')
@user_passes_test(is_staff_user, login_url='ai_web_admin:login')
def port_page_translation_progress_view(request, page_id):
    """Get translation progress via Server-Sent Events"""
    def event_stream():
        original_post = get_object_or_404(PortPage, id=page_id)
        
        if original_post.language.code != 'en':
            yield f"data: {json.dumps({'error': 'Only English posts can be translated'})}\n\n"
            return
        
        total_languages = len(AITranslationService.SUPPORTED_LANGUAGES)
        
        def progress_callback(progress):
            # Отправляем прогресс клиенту
            yield f"data: {json.dumps(progress)}\n\n"
        
        try:
            # Переводим на все языки с прогрессом
            created_posts = AITranslationService.translate_post_to_all_languages(
                original_post,
                progress_callback=progress_callback
            )
            
            # Отправляем финальное сообщение
            yield f"data: {json.dumps({'status': 'completed', 'created_posts': len(created_posts)})}\n\n"
            
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e), 'status': 'error'})}\n\n"
    
    response = StreamingHttpResponse(event_stream(), content_type='text/event-stream')
    response['Cache-Control'] = 'no-cache'
    response['X-Accel-Buffering'] = 'no'
    return response



@login_required(login_url='ai_web_admin:login')
@user_passes_test(is_staff_user, login_url='ai_web_admin:login')
def port_page_create_ai_view(request):
    """Create new port page with AI assistance"""
    languages = Language.objects.all()
    
    if request.method == 'POST':
        action = request.POST.get('action', 'save_draft')
        
        page = PortPage()
        page.port_name = request.POST.get('port_name')
        page.port_code = request.POST.get('port_code')
        page.language_id = request.POST.get('language', 1)
        page.country = request.POST.get('country', '')
        page.continent = request.POST.get('continent', '')
        page.meta_title = request.POST.get('meta_title')
        page.meta_description = request.POST.get('meta_description')
        page.h1_title = request.POST.get('h1_title', '')
        page.focus_keyword = request.POST.get('focus_keyword', '')
        page.secondary_keywords = request.POST.get('secondary_keywords', '')
        page.content = request.POST.get('content', '')
        page.is_published = (action == 'publish')
        
        if request.FILES.get('port_image'):
            page.port_image = request.FILES['port_image']
        elif not page.port_image:
            # Auto-download image if not provided
            image_file = download_port_image(page.port_name)
            if image_file:
                page.port_image = image_file
        
        import re
        text = re.sub(r'<[^>]+>', '', page.content or '')
        page.word_count = len(text.split())
        page.save()
        
        if action == 'publish_translate':
            messages.success(request, f'Post "{page.port_name}" created!')
            return redirect('ai_web_admin:port_page_translate', page_id=page.id)
        elif action == 'publish':
            messages.success(request, f'Post "{page.port_name}" published!')
        else:
            messages.success(request, f'Post "{page.port_name}" saved!')
        
        return redirect('ai_web_admin:port_pages_dashboard')
    
    return render(request, 'ai_web_admin/port_page_create_ai.html', {'languages': languages})


@login_required(login_url='ai_web_admin:login')
@user_passes_test(is_staff_user, login_url='ai_web_admin:login')
def ai_generate_field_view(request):
    """Generate content for a field using AI with prompts"""
    if request.method != 'POST':
        return JsonResponse({'success': False, 'error': 'POST required'})
    
    try:
        data = json.loads(request.body)
        port_name = data.get('port_name')
        field_name = data.get('field_name')
        
        if not port_name or not field_name:
            return JsonResponse({'success': False, 'error': 'Missing parameters'})
        
        # Load main prompt from file
        prompts_dir = '/home/mtlworld/prompts/'
        try:
            with open(f'{prompts_dir}content_generation_prompt_v2.txt', 'r') as f:
                main_prompt = f.read()
        except:
            main_prompt = ""
        
        # Build specific prompt for each field
        if field_name == 'meta_title':
            prompt = f"""Generate ONLY a meta title for: {port_name}

Requirements:
- Length: 50-60 characters (STRICT!)
- Use the topic as-is: "{port_name}"
- If topic already contains "to", keep it
- NO explanations, NO "Sure, here's...", JUST THE TITLE!
- Examples: "Car Shipping to Dubai", "Vehicle Transport to Germany"

Output ONLY the meta title, nothing else:"""
        
        elif field_name == 'meta_description':
            # Extract destination from topic (e.g. "Car Shipping to Dubai" -> "Dubai")
            destination = port_name.split(' to ')[-1] if ' to ' in port_name else port_name
            prompt = f"""Generate ONLY a meta description for: {port_name}

Requirements:
- Length: 120-160 characters (STRICT!)
- Mention: shipping from USA, {destination}, Container & RoRo, reliable service, instant quote
- NO explanations, NO code blocks, JUST THE DESCRIPTION!
- Example: "Professional car shipping from USA to Dubai. Container & RoRo transport. Reliable service. Get instant quote."

Output ONLY the meta description, nothing else:"""
        
        elif field_name == 'h1_title':
            prompt = f"""Generate ONLY an H1 title for: {port_name}

Requirements:
- Length: 20-70 characters
- Use topic as-is or add "Services" or "from USA"
- Examples: "{port_name} Services", "{port_name} from USA"
- NO explanations, NO markdown, JUST THE TITLE!

Output ONLY the H1 title, nothing else:"""
        
        elif field_name == 'focus_keyword':
            # Extract key parts from topic
            destination = port_name.split(' to ')[-1] if ' to ' in port_name else port_name
            vehicle = port_name.split(' ')[0] if ' ' in port_name else 'car'
            prompt = f"""Generate ONLY a focus keyword for: {port_name}

Requirements:
- Format: "{destination} {vehicle.lower()} shipping" or "{vehicle.lower()} shipping to {destination}"
- 2-5 words
- NO explanations, JUST THE KEYWORD!
- Example: "Dubai car shipping" or "car shipping to Dubai"

Output ONLY the focus keyword, nothing else:"""
        
        elif field_name == 'secondary_keywords':
            destination = port_name.split(' to ')[-1] if ' to ' in port_name else port_name
            prompt = f"""Generate ONLY secondary keywords for: {port_name}

Requirements:
- Format: "vehicle transport to {destination}, auto shipping {destination}, car delivery {destination}, container shipping USA to {destination}"
- 4-6 keywords, comma-separated
- Include variations: vehicle, auto, car, transport, shipping, delivery
- NO explanations, JUST THE KEYWORDS!

Output ONLY the keywords, nothing else:"""
        
        elif field_name == 'content':
            # Extract destination from topic
            destination = port_name.split(' to ')[-1] if ' to ' in port_name else port_name
            vehicle_type = port_name.split(' ')[0] if ' ' in port_name else 'vehicle'
            
            prompt = f"""Generate ONLY body content for: {port_name}

CRITICAL REQUIREMENTS:
- Length: 300-1000 words (random)
- Topic: {port_name} (shipping FROM USA TO {destination})
- MUST mention "from USA" or "from US ports" multiple times
- MUST mention US cities: New York, Houston, Los Angeles, Savannah
- MUST use Font Awesome icons (minimum 6-10 icons)
- Professional tone
- NO explanations, NO code blocks, JUST THE CONTENT!

CRITICAL: EACH POST MUST BE COMPLETELY DIFFERENT!

Choose ONE structure randomly:

A) Focus on Company: History → Expertise → Methods → Success Stories → CTA
B) Focus on Process: Intro → Detailed 7-8 Steps → Benefits → Pricing → CTA  
C) Focus on Destination: Intro about {destination} → Unique Facts → Services → Benefits → CTA
D) Focus on Vehicle: Intro → Special Requirements → Best Methods → Why MTL → CTA
E) Focus on Benefits: Intro → Top 8 Reasons → Brief Process → CTA

VARY EVERYTHING:
- Different opening sentences (not always "MTL offers...")
- Different section titles (not always "Why Choose MTL")
- Different number of points (4-8, not always 6)
- Some focus on price, others on speed, others on safety
- Add unique facts about {destination}
- NEVER use same structure twice

ICONS TO USE:
- <i class="fa-solid fa-ship"></i> for shipping
- <i class="fa-solid fa-shield"></i> for insurance
- <i class="fa-solid fa-truck"></i> for delivery
- <i class="fa-solid fa-dollar-sign"></i> for pricing
- <i class="fa-solid fa-clock"></i> for speed
- <i class="fa-solid fa-phone"></i> for support
- <i class="fa-solid fa-box"></i> for container
- <i class="fa-solid fa-clipboard-check"></i> for process

EXAMPLE START:
Marine Transport Logistics (MTL) offers professional {vehicle_type.lower()} shipping from USA to {destination}. With over 30 years of experience shipping vehicles from major US ports including New York, Houston, Savannah, and Los Angeles, we provide reliable solutions from the United States to {destination}.

## Why Choose MTL for Shipping from USA to {destination}?

<i class="fa-solid fa-ship"></i> **30+ Years Experience** - Professional shipping from USA since 1990

<i class="fa-solid fa-shield"></i> **Full Insurance** - Complete coverage from US ports to {destination}

Output ONLY the body content with icons and "from USA to {destination}" mentions:"""
        
        else:
            prompt = f"Generate content for {field_name} about {port_name}"
        
        # Call Ollama directly
        try:
            import requests
            response = requests.post(
                'http://172.17.5.244:11434/api/generate',
                json={
                    'model': 'qwen2.5:3b',
                    'prompt': prompt,
                    'stream': False,
                    'options': {
                        'temperature': 0.7,
                        'top_p': 0.9,
                        'num_predict': 2000 if field_name == 'content' else 200,
                    }
                },
                timeout=180 if field_name == 'content' else 60
            )
            
            if response.status_code == 200:
                result = response.json()
                generated = result.get('response', '').strip()
                
                # Clean unwanted prefixes
                unwanted_prefixes = [
                    "Sure, here's",
                    "Sure, here is",
                    "Here's",
                    "Here is",
                    "# ",
                    "## ",
                    "### ",
                    "```",
                ]
                for prefix in unwanted_prefixes:
                    if generated.startswith(prefix):
                        # Find first newline and skip to content
                        lines = generated.split('\n')
                        generated = '\n'.join(lines[1:]).strip()
                        break
                
                # Remove markdown code blocks
                generated = generated.replace('```html', '').replace('```', '')
                generated = generated.replace('**', '')
                
                # Enforce length limits
                if field_name == 'meta_title' and len(generated) > 60:
                    generated = generated[:60].rsplit(' ', 1)[0]
                elif field_name == 'meta_description' and len(generated) > 160:
                    generated = generated[:160].rsplit(' ', 1)[0]
                elif field_name == 'h1_title' and len(generated) > 100:
                    generated = generated[:100].rsplit(' ', 1)[0]
                
                if generated and len(generated) > 5:
                    return JsonResponse({'success': True, 'content': generated, 'field_name': field_name})
        except Exception as e:
            print(f"Ollama error: {e}")
        
        # Fallback if AI fails
        fallbacks = {
            'meta_title': f"Car Shipping to {port_name}",
            'meta_description': f"Professional car shipping to {port_name} from major US ports. Container & RoRo transport. Reliable service. Get instant quote.",
            'h1_title': f"Car Shipping Services to/from {port_name} Port",
            'focus_keyword': f"{port_name} car shipping",
            'secondary_keywords': f"vehicle transport {port_name}, auto shipping to {port_name}, car delivery {port_name}, container car shipping USA to {port_name}",
            'content': f"MTL World provides professional car shipping services to {port_name} with over 30 years of experience in the industry.",
        }
        
        content = fallbacks.get(field_name, f"Content for {port_name}")
        return JsonResponse({'success': True, 'content': content, 'field_name': field_name})
    
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)})


def download_port_image(port_name):
    """Download port/shipping related image from approved collection"""
    import requests
    from django.core.files.base import ContentFile
    from django.conf import settings
    import json
    
    try:
        # Extract destination from topic (e.g. "Car Shipping to Dubai" -> "Dubai")
        if ' to ' in port_name:
            destination = port_name.split(' to ')[-1].strip()
        else:
            destination = port_name
        
        # Try to load approved images first
        approved_file = os.path.join(settings.BASE_DIR, 'media', 'approved_images.json')
        approved_images = []
        
        if os.path.exists(approved_file):
            with open(approved_file, 'r') as f:
                approved_images = json.load(f)
        
        # If we have approved images, use them
        if approved_images:
            # Select image based on destination hash
            image_data = approved_images[hash(destination) % len(approved_images)]
            image_url = image_data['url']
            
            try:
                response = requests.get(image_url, timeout=10, allow_redirects=True)
                
                if response.status_code == 200 and len(response.content) > 10000:
                    filename = f"{port_name.lower().replace(' ', '_').replace('/', '-')[:50]}.jpg"
                    return ContentFile(response.content, name=filename)
            except:
                pass
        
        # Fallback: use specific shipping/port related images from Picsum
        shipping_image_ids = [
            1, 10, 20, 30, 40, 50, 60, 70, 80, 90,
            100, 110, 120, 130, 140, 150, 160, 170, 180, 190,
            200, 210, 220, 230, 240, 250, 260, 270, 280, 290
        ]
        
        # Generate consistent image ID based on destination
        image_id = shipping_image_ids[hash(destination) % len(shipping_image_ids)]
        
        try:
            picsum_url = f"https://picsum.photos/id/{image_id}/1200/600"
            response = requests.get(picsum_url, timeout=10, allow_redirects=True)
            
            if response.status_code == 200 and len(response.content) > 10000:
                filename = f"{port_name.lower().replace(' ', '_').replace('/', '-')[:50]}.jpg"
                return ContentFile(response.content, name=filename)
        except:
            pass
            
    except Exception as e:
        print(f"Image download error: {e}")
    
    return None


@login_required(login_url='ai_web_admin:login')
@user_passes_test(is_staff_user, login_url='ai_web_admin:login')
def quotes_view(request):
    """Quotes list view"""
    # Get all quotes
    quotes_list = QuoteRequest.objects.all().order_by('-created_at')
    
    # Filters
    country_filter = request.GET.get('country')
    date_from = request.GET.get('date_from')
    date_to = request.GET.get('date_to')
    search = request.GET.get('search')
    
    if country_filter:
        quotes_list = quotes_list.filter(country=country_filter)
    
    if date_from:
        quotes_list = quotes_list.filter(created_at__gte=date_from)
    
    if date_to:
        quotes_list = quotes_list.filter(created_at__lte=date_to)
    
    if search:
        quotes_list = quotes_list.filter(
            Q(first_name__icontains=search) |
            Q(last_name__icontains=search) |
            Q(email__icontains=search) |
            Q(phone_number__icontains=search) |
            Q(ip_address__icontains=search) |
            Q(company_name__icontains=search)
        )
    
    # Pagination
    paginator = Paginator(quotes_list, 50)
    page_number = request.GET.get('page')
    quotes = paginator.get_page(page_number)
    
    # Statistics
    total_quotes = QuoteRequest.objects.count()
    today_quotes = QuoteRequest.objects.filter(
        created_at__date=timezone.now().date()
    ).count()
    
    # Top countries
    top_countries = QuoteRequest.objects.exclude(country='').values('country').annotate(
        count=Count('id')
    ).order_by('-count')[:10]
    
    # Get all unique countries for filter
    all_countries = QuoteRequest.objects.exclude(country='').values_list('country', flat=True).distinct().order_by('country')
    
    context = {
        'quotes': quotes,
        'total_quotes': total_quotes,
        'today_quotes': today_quotes,
        'top_countries': top_countries,
        'all_countries': all_countries,
        'current_country': country_filter,
        'current_search': search,
    }
    
    return render(request, 'ai_web_admin/quotes.html', context)


@login_required(login_url='ai_web_admin:login')
@user_passes_test(is_staff_user, login_url='ai_web_admin:login')
def quotes_calendar_view(request):
    """Quotes calendar view with filters"""
    from django.db.models.functions import TruncDate
    import calendar
    from datetime import datetime
    
    # Get filters from request
    selected_country = request.GET.get('country', '')
    date_from = request.GET.get('date_from', '')
    date_to = request.GET.get('date_to', '')
    
    # Default to current month if no date filter
    if not date_from and not date_to:
        year = int(request.GET.get('year', timezone.now().year))
        month = int(request.GET.get('month', timezone.now().month))
        first_day = datetime(year, month, 1)
        last_day = datetime(year, month, calendar.monthrange(year, month)[1], 23, 59, 59)
    else:
        first_day = datetime.strptime(date_from, '%Y-%m-%d') if date_from else datetime(2020, 1, 1)
        last_day = datetime.strptime(date_to, '%Y-%m-%d').replace(hour=23, minute=59, second=59) if date_to else timezone.now()
        year = first_day.year
        month = first_day.month
    
    # Get quotes count per day
    quotes_per_day = QuoteRequest.objects.filter(
        created_at__gte=first_day,
        created_at__lte=last_day
    ).annotate(
        date=TruncDate('created_at')
    ).values('date').annotate(
        count=Count('id')
    ).order_by('date')
    
    # Convert to dict for easy lookup
    quotes_dict = {item['date']: item['count'] for item in quotes_per_day}
    
    # Generate calendar data
    cal = calendar.monthcalendar(year, month)
    calendar_data = []
    for week in cal:
        week_data = []
        for day in week:
            if day == 0:
                week_data.append({'day': 0, 'count': 0})
            else:
                date_obj = datetime(year, month, day).date()
                count = quotes_dict.get(date_obj, 0)
                week_data.append({'day': day, 'count': count, 'date': date_obj})
        calendar_data.append(week_data)
    
    # Get all quotes with filters
    all_quotes = QuoteRequest.objects.filter(
        created_at__gte=first_day,
        created_at__lte=last_day
    )
    
    # Apply country filter
    if selected_country:
        all_quotes = all_quotes.filter(country=selected_country)
    
    all_quotes = all_quotes.order_by('-created_at')
    
    # Statistics
    total_quotes = all_quotes.count()
    top_countries = all_quotes.exclude(country='').values('country').annotate(
        count=Count('id')
    ).order_by('-count')[:5]
    
    # Get all unique languages with counts for filter
    languages_data = all_quotes.exclude(language='').values('language').annotate(
        count=Count('id')
    ).order_by('language')
    
    # Add language names
    language_names = {
        'uk': 'Ukrainian',
        'ru': 'Russian',
        'pl': 'Polish',
        'es': 'Spanish',
        'de': 'German',
        'fr': 'French',
        'tr': 'Turkish',
        'ar': 'Arabic',
        'en': 'English',
    }
    
    languages = []
    for lang in languages_data:
        languages.append({
            'language': lang['language'],
            'language_name': language_names.get(lang['language'], lang['language'].upper()),
            'count': lang['count']
        })
    
    # Keep countries for backward compatibility
    countries = all_quotes.exclude(country='').values('country').annotate(
        count=Count('id')
    ).order_by('country')
    
    # Navigation
    prev_month = month - 1 if month > 1 else 12
    prev_year = year if month > 1 else year - 1
    next_month = month + 1 if month < 12 else 1
    next_year = year if month < 12 else year + 1
    
    context = {
        'calendar_data': calendar_data,
        'year': year,
        'month': month,
        'month_name': calendar.month_name[month],
        'all_quotes': all_quotes,
        'total_quotes': total_quotes,
        'top_countries': top_countries,
        'countries': countries,
        'languages': languages,
        'selected_country': selected_country,
        'date_from': date_from,
        'date_to': date_to,
        'prev_month': prev_month,
        'prev_year': prev_year,
        'next_month': next_month,
        'next_year': next_year,
    }
    
    return render(request, 'ai_web_admin/quotes_calendar.html', context)


@login_required(login_url='ai_web_admin:login')
@user_passes_test(is_staff_user, login_url='ai_web_admin:login')
def delete_quote(request, quote_id):
    """Delete a quote"""
    if request.method == 'POST':
        try:
            quote = QuoteRequest.objects.get(id=quote_id)
            quote.delete()
            return JsonResponse({'success': True})
        except QuoteRequest.DoesNotExist:
            return JsonResponse({'success': False, 'error': 'Quote not found'}, status=404)
        except Exception as e:
            return JsonResponse({'success': False, 'error': str(e)}, status=500)
    return JsonResponse({'success': False, 'error': 'Invalid method'}, status=405)
