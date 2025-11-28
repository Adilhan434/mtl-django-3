import re
from django.utils.deprecation import MiddlewareMixin
from django.utils import timezone
from .models import VisitorAnalytics, PageVisit
from user_agents import parse


class VisitorTrackingMiddleware(MiddlewareMixin):
    """
    Middleware to track visitor analytics including:
    - IP address and geographic location
    - Pages visited and time spent
    - Browser and device information
    - Referrer information
    """
    
    def process_request(self, request):
        # Skip tracking for admin, static files, and media
        if self._should_skip_tracking(request):
            return None
        
        # Get or create session key
        if not request.session.session_key:
            request.session.create()
        
        session_key = request.session.session_key
        
        # Get IP address
        ip_address = self._get_client_ip(request)
        
        # Get user agent info
        user_agent_string = request.META.get('HTTP_USER_AGENT', '')
        user_agent = parse(user_agent_string)
        
        # Get page info
        page_url = request.build_absolute_uri()
        referrer = request.META.get('HTTP_REFERER', '')
        
        # Get language from URL or session
        lang = request.GET.get('lang', 'en')
        
        # Get country and city from IP
        country, city = self._get_country_from_ip(ip_address)
        
        # Create visitor analytics record
        try:
            VisitorAnalytics.objects.create(
                session_key=session_key,
                ip_address=ip_address,
                country=country,
                city=city,
                page_url=page_url,
                user_agent=user_agent_string[:500],
                browser=f"{user_agent.browser.family} {user_agent.browser.version_string}",
                device_type=self._get_device_type(user_agent),
                referrer=referrer[:500],
                language=lang
            )
        except Exception as e:
            # Log error but don't break the request
            print(f"Error creating visitor analytics: {e}")
        
        # Track page visit for time spent calculation
        try:
            PageVisit.objects.create(
                session_key=session_key,
                page_url=page_url
            )
        except Exception as e:
            print(f"Error creating page visit: {e}")
        
        return None
    
    def _should_skip_tracking(self, request):
        """Skip tracking for admin, static files, media, and technical files"""
        path = request.path
        
        # Skip admin pages
        if path.startswith('/admin'):
            return True
        
        # Skip static and media files
        if path.startswith('/static') or path.startswith('/media'):
            return True
        
        # Skip API endpoints
        if path.startswith('/api') or 'vin_api' in path or path.startswith('/app/include'):
            return True
        
        # Skip technical files
        skip_files = ['favicon.ico', 'robots.txt', 'sitemap.xml', '.well-known']
        if any(skip_file in path for skip_file in skip_files):
            return True
        
        # Skip file extensions
        skip_extensions = ['.css', '.js', '.jpg', '.jpeg', '.png', '.gif', '.svg', '.ico', 
                          '.woff', '.woff2', '.ttf', '.eot', '.map', '.webp']
        if any(path.endswith(ext) for ext in skip_extensions):
            return True
        
        return False
    
    def _get_client_ip(self, request):
        """Get client IP address"""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip
    
    def _get_country_from_ip(self, ip_address):
        """Get country from IP address using ip-api.com (free service)"""
        # Skip localhost
        if ip_address in ['127.0.0.1', 'localhost', '::1']:
            return 'Local', 'Local'
        
        try:
            import requests
            # Use free ip-api.com service (45 requests/minute limit, no key needed)
            response = requests.get(f'http://ip-api.com/json/{ip_address}', timeout=3)
            if response.status_code == 200:
                data = response.json()
                if data.get('status') == 'success':
                    country = data.get('country', 'Unknown')
                    city = data.get('city', 'Unknown')
                    return country, city
        except Exception as e:
            print(f"Error getting country from IP {ip_address}: {e}")
        
        return 'Unknown', 'Unknown'
    
    def _get_device_type(self, user_agent):
        """Determine device type from user agent"""
        if user_agent.is_mobile:
            return 'Mobile'
        elif user_agent.is_tablet:
            return 'Tablet'
        elif user_agent.is_pc:
            return 'Desktop'
        elif user_agent.is_bot:
            return 'Bot'
        else:
            return 'Unknown'


class PageTimeTrackingMiddleware(MiddlewareMixin):
    """
    Middleware to update time spent on pages when user leaves
    This works by updating the previous page visit when a new page is loaded
    """
    
    def process_request(self, request):
        if self._should_skip_tracking(request):
            return None
        
        if not request.session.session_key:
            return None
        
        session_key = request.session.session_key
        
        # Update the previous page visit with time spent
        try:
            # Get the last page visit for this session
            previous_visits = PageVisit.objects.filter(
                session_key=session_key,
                left_at__isnull=True
            ).order_by('-entered_at')[:1]
            
            if previous_visits:
                previous_visit = previous_visits[0]
                now = timezone.now()
                time_diff = (now - previous_visit.entered_at).total_seconds()
                
                # Only update if time difference is reasonable (less than 1 hour)
                if 0 < time_diff < 3600:
                    previous_visit.left_at = now
                    previous_visit.time_spent = int(time_diff)
                    previous_visit.save()
                    
                    # Also update VisitorAnalytics with the same time
                    try:
                        analytics = VisitorAnalytics.objects.filter(
                            session_key=session_key,
                            page_url=previous_visit.page_url
                        ).order_by('-visit_time').first()
                        
                        if analytics:
                            analytics.time_spent = int(time_diff)
                            analytics.save()
                    except Exception as e:
                        print(f"Error updating analytics time: {e}")
        except Exception as e:
            print(f"Error updating page time: {e}")
        
        return None
    
    def _should_skip_tracking(self, request):
        """Skip tracking for admin, static files, media, and technical files"""
        path = request.path
        skip_paths = [
            '/admin', 
            '/static/', 
            '/media/', 
            '/favicon.ico',
            '/robots.txt',
            '/sitemap.xml',
            '/.well-known/',
            '/app/include/',  # Skip API endpoints
        ]
        # Skip if path contains these extensions
        skip_extensions = ['.css', '.js', '.jpg', '.jpeg', '.png', '.gif', '.svg', '.ico', '.woff', '.woff2', '.ttf', '.eot']
        
        if any(path.startswith(skip_path) for skip_path in skip_paths):
            return True
        
        if any(path.endswith(ext) for ext in skip_extensions):
            return True
            
        return False
