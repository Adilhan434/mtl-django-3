from django.contrib import admin
from django.utils.html import format_html
from django.db.models import Count, Avg, Sum
from django.urls import path
from django.shortcuts import render
from django.utils import timezone
from datetime import timedelta
from .models import *


@admin.register(QuoteRequest)
class QuoteRequestAdmin(admin.ModelAdmin):
    list_display = ('created_at_date', 'created_at_time', 'country_flag', 'first_name', 'last_name', 'email', 
                    'phone_number', 'ip_address', 'origin_port', 'destination_port')
    list_filter = ('created_at', 'country', 'how_find_us', 'sms_agreement', 'origin_port', 'destination_port')
    search_fields = ('first_name', 'last_name', 'email', 'phone_number', 'company_name', 'ip_address', 'country')
    readonly_fields = ('created_at', 'ip_address', 'country', 'city')
    list_per_page = 50
    date_hierarchy = 'created_at'
    
    def created_at_date(self, obj):
        """Display date in format DD.MM.YYYY"""
        return obj.created_at.strftime('%d.%m.%Y')
    created_at_date.short_description = 'Дата'
    created_at_date.admin_order_field = 'created_at'
    
    def created_at_time(self, obj):
        """Display time in format HH:MM"""
        return obj.created_at.strftime('%H:%M')
    created_at_time.short_description = 'Время'
    
    def country_flag(self, obj):
        """Display country with flag emoji if available"""
        if obj.country:
            # Country flags mapping
            flags = {
                'United States': '🇺🇸', 'Russia': '🇷🇺', 'Ukraine': '🇺🇦', 'Poland': '🇵🇱',
                'Germany': '🇩🇪', 'France': '🇫🇷', 'United Kingdom': '🇬🇧', 'Spain': '🇪🇸',
                'Italy': '🇮🇹', 'Canada': '🇨🇦', 'China': '🇨🇳', 'Japan': '🇯🇵',
                'Georgia': '🇬🇪', 'Kazakhstan': '🇰🇿', 'Belarus': '🇧🇾', 'Uzbekistan': '🇺🇿',
                'Turkey': '🇹🇷', 'UAE': '🇦🇪', 'Israel': '🇮🇱', 'India': '🇮🇳',
            }
            flag = flags.get(obj.country, '🌍')
            return format_html('<span style="font-size: 18px;">{}</span> {}', flag, obj.country)
        return '—'
    country_flag.short_description = 'Страна'
    country_flag.admin_order_field = 'country'

    fieldsets = (
        ('Personal Information', {
            'fields': ('first_name', 'last_name', 'phone_number', 'email', 'company_name')
        }),
        ('Location & IP', {
            'fields': ('ip_address', 'country', 'city'),
            'classes': ('collapse',)
        }),
        ('Project Details', {
            'fields': ('origin_port', 'destination_port', 'project_description')
        }),
        ('Additional Information', {
            'fields': ('how_find_us', 'sms_agreement', 'created_at')
        }),
    )
    
    # Add custom views for calendar dashboard
    def get_urls(self):
        urls = super().get_urls()
        custom_urls = [
            path('quotes-calendar/', self.admin_site.admin_view(self.quotes_calendar_view), 
                 name='quotes-calendar'),
        ]
        return custom_urls + urls
    
    def quotes_calendar_view(self, request):
        """Custom calendar view with quote statistics"""
        from django.db.models import Count
        from django.db.models.functions import TruncDate
        import calendar
        from datetime import datetime, timedelta
        
        # Get current month or requested month
        year = int(request.GET.get('year', timezone.now().year))
        month = int(request.GET.get('month', timezone.now().month))
        
        # Get first and last day of month
        first_day = datetime(year, month, 1)
        last_day = datetime(year, month, calendar.monthrange(year, month)[1], 23, 59, 59)
        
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
        
        # Get all quotes for selected month
        all_quotes = QuoteRequest.objects.filter(
            created_at__gte=first_day,
            created_at__lte=last_day
        ).order_by('-created_at')
        
        # Statistics
        total_quotes = all_quotes.count()
        top_countries = all_quotes.exclude(country='').values('country').annotate(
            count=Count('id')
        ).order_by('-count')[:5]
        
        # Navigation
        prev_month = month - 1 if month > 1 else 12
        prev_year = year if month > 1 else year - 1
        next_month = month + 1 if month < 12 else 1
        next_year = year if month < 12 else year + 1
        
        context = {
            'title': 'Календарь квот',
            'calendar_data': calendar_data,
            'year': year,
            'month': month,
            'month_name': calendar.month_name[month],
            'all_quotes': all_quotes,
            'total_quotes': total_quotes,
            'top_countries': top_countries,
            'prev_month': prev_month,
            'prev_year': prev_year,
            'next_month': next_month,
            'next_year': next_year,
        }
        
        return render(request, 'admin/quotes_calendar.html', context)

    def get_readonly_fields(self, request, obj=None):
        if obj:
            return self.readonly_fields + ('created_at', 'ip_address', 'country', 'city')
        return self.readonly_fields


@admin.register(Car)
class CarForSaleAdmin(admin.ModelAdmin):
    list_display = ('title', 'vin')
    list_filter = ('created_at',)
    search_fields = ('title', 'vin')
    readonly_fields = ('created_at',)

    def get_readonly_fields(self, request, obj=None):
        if obj:
            return self.readonly_fields + ('created_at',)
        return self.readonly_fields


@admin.register(Language)
class LanguageAdmin(admin.ModelAdmin):
    list_display = ('name', 'code', 'icon', 'is_active')
    list_filter = ('is_active',)
    search_fields = ('name', 'code')


@admin.register(PortPage)
class PortPageAdmin(admin.ModelAdmin):
    list_display = ('port_name', 'port_code', 'language', 'country', 'is_published', 'updated_at')
    list_filter = ('is_published', 'language', 'country', 'continent')
    search_fields = ('port_name', 'port_code', 'country', 'meta_title')
    readonly_fields = ('created_at', 'updated_at')
    list_per_page = 50
    
    fieldsets = (
        ('Basic Information', {
            'fields': ('port_code', 'port_name', 'language', 'country', 'continent', 'is_published')
        }),
        ('SEO Fields', {
            'fields': ('meta_title', 'meta_description', 'h1_title')
        }),
        ('Content Sections', {
            'fields': ('introduction', 'why_choose_mtl', 'shipping_methods', 'about_port', 
                      'shipping_process', 'required_documents', 'faq_section')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    
    actions = ['publish_pages', 'unpublish_pages']
    
    def publish_pages(self, request, queryset):
        updated = queryset.update(is_published=True)
        self.message_user(request, f'{updated} pages published successfully.')
    publish_pages.short_description = "Publish selected pages"
    
    def unpublish_pages(self, request, queryset):
        updated = queryset.update(is_published=False)
        self.message_user(request, f'{updated} pages unpublished successfully.')
    unpublish_pages.short_description = "Unpublish selected pages"


@admin.register(VisitorAnalytics)
class VisitorAnalyticsAdmin(admin.ModelAdmin):
    list_display = ['id', 'ip_address', 'country', 'city', 'page_url_short', 'visit_time', 'time_spent_display', 'device_type', 'browser_short']
    list_filter = ['visit_time', 'country', 'device_type', 'language']
    search_fields = ['ip_address', 'country', 'city', 'page_url']
    readonly_fields = ['visit_time']
    date_hierarchy = 'visit_time'
    list_per_page = 50
    
    def page_url_short(self, obj):
        """Display shortened page URL"""
        if len(obj.page_url) > 60:
            return obj.page_url[:60] + '...'
        return obj.page_url
    page_url_short.short_description = 'Page URL'
    
    def browser_short(self, obj):
        """Display shortened browser info"""
        if len(obj.browser) > 30:
            return obj.browser[:30] + '...'
        return obj.browser
    browser_short.short_description = 'Browser'
    
    def time_spent_display(self, obj):
        """Display time spent in minutes and seconds"""
        if obj.time_spent:
            minutes = obj.time_spent // 60
            seconds = obj.time_spent % 60
            return f"{minutes}m {seconds}s"
        return "0s"
    time_spent_display.short_description = 'Time Spent'
    
    def has_add_permission(self, request):
        return False
    
    def has_change_permission(self, request, obj=None):
        return False
    
    # Add custom views for analytics dashboard
    def get_urls(self):
        urls = super().get_urls()
        custom_urls = [
            path('analytics-dashboard/', self.admin_site.admin_view(self.analytics_dashboard_view), 
                 name='visitor-analytics-dashboard'),
        ]
        return custom_urls + urls
    
    def analytics_dashboard_view(self, request):
        """Custom analytics dashboard view"""
        # Get date range (last 30 days by default)
        end_date = timezone.now()
        start_date = end_date - timedelta(days=30)
        
        # Get analytics data
        total_visits = VisitorAnalytics.objects.filter(visit_time__gte=start_date).count()
        unique_visitors = VisitorAnalytics.objects.filter(visit_time__gte=start_date).values('session_key').distinct().count()
        avg_time_spent = VisitorAnalytics.objects.filter(visit_time__gte=start_date).aggregate(Avg('time_spent'))['time_spent__avg'] or 0
        
        # Top countries
        top_countries = VisitorAnalytics.objects.filter(visit_time__gte=start_date).exclude(country='').values('country').annotate(count=Count('id')).order_by('-count')[:10]
        
        # Top pages
        top_pages = VisitorAnalytics.objects.filter(visit_time__gte=start_date).values('page_url').annotate(count=Count('id')).order_by('-count')[:10]
        
        # Device breakdown
        device_stats = VisitorAnalytics.objects.filter(visit_time__gte=start_date).values('device_type').annotate(count=Count('id')).order_by('-count')
        
        # Browser breakdown
        browser_stats = VisitorAnalytics.objects.filter(visit_time__gte=start_date).values('browser').annotate(count=Count('id')).order_by('-count')[:10]
        
        # Recent visitors
        recent_visitors = VisitorAnalytics.objects.filter(visit_time__gte=start_date).order_by('-visit_time')[:50]
        
        context = {
            'title': 'Visitor Analytics Dashboard',
            'total_visits': total_visits,
            'unique_visitors': unique_visitors,
            'avg_time_spent': round(avg_time_spent, 2),
            'top_countries': top_countries,
            'top_pages': top_pages,
            'device_stats': device_stats,
            'browser_stats': browser_stats,
            'recent_visitors': recent_visitors,
            'start_date': start_date,
            'end_date': end_date,
        }
        
        return render(request, 'admin/visitor_analytics_dashboard.html', context)


# PageVisit model is hidden from admin - all data shown in VisitorAnalytics
# Uncomment below if you need detailed page visit tracking separately
#
# @admin.register(PageVisit)
# class PageVisitAdmin(admin.ModelAdmin):
#     list_display = ('session_key_short', 'page_url_short', 'entered_at', 'time_spent', 'left_at')
#     list_filter = ('entered_at',)
#     search_fields = ('session_key', 'page_url')
#     readonly_fields = ('session_key', 'page_url', 'entered_at', 'left_at', 'time_spent')
#     list_per_page = 100
#     date_hierarchy = 'entered_at'
#     
#     def session_key_short(self, obj):
#         return obj.session_key[:20] + '...' if len(obj.session_key) > 20 else obj.session_key
#     session_key_short.short_description = 'Session'
#     
#     def page_url_short(self, obj):
#         if len(obj.page_url) > 60:
#             return obj.page_url[:60] + '...'
#         return obj.page_url
#     page_url_short.short_description = 'Page URL'
#     
#     def has_add_permission(self, request):
#         return False
#     
#     def has_change_permission(self, request, obj=None):
#         return False