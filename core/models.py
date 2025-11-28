from django.db import models

class QuoteRequest(models.Model):
    FIND_US_CHOICES = [
        ('web', 'Web search: Google, Bing, Yahoo etc.'),
        ('fb', 'Social network: Facebook'),
        ('in', 'Social network: Instagram'),
        ('fr', 'Friend'),
        ('ot', 'Other'),
    ]

    first_name = models.CharField(max_length=100, verbose_name="First Name")
    last_name = models.CharField(max_length=100, verbose_name="Last Name")
    phone_number = models.CharField(max_length=20, verbose_name="Phone Number")
    email = models.EmailField(verbose_name="Email Address")
    company_name = models.CharField(max_length=100, blank=True, verbose_name="Company Name")
    how_find_us = models.CharField(max_length=5, choices=FIND_US_CHOICES, verbose_name="How did you find us?")
    
    # IP and Location tracking
    ip_address = models.GenericIPAddressField(blank=True, null=True, verbose_name="IP Address")
    country = models.CharField(max_length=100, blank=True, verbose_name="Country")
    city = models.CharField(max_length=100, blank=True, verbose_name="City")
    PORT_CHOICES = [
            ('abu_dhabi', 'Abu Dhabi'), ('algeciras', 'Algeciras'), ('amman', 'Amman'),
            ('antwerp', 'Antwerp'), ('aqaba', 'Aqaba'), ('ashdod', 'Ashdod'),
            ('auckland', 'Auckland'), ('australia', 'Australia'), ('balboa', 'Balboa'),
            ('bangkok', 'Bangkok'), ('barcelona', 'Barcelona'), ('beirut', 'Beirut'),
            ('belawan', 'Belawan'), ('bremerhaven', 'Bremerhaven'), ('brisbane', 'Brisbane'),
            ('buenos_aires', 'Buenos Aires'), ('busan', 'Busan'), ('callao', 'Callao'),
            ('cartagena', 'Cartagena'), ('cebu', 'Cebu'), ('chennai', 'Chennai'),
            ('chornomorsk', 'Chornomorsk'), ('colombo', 'Colombo'), ('constanta', 'Constanta'),
            ('cuxhaven', 'Cuxhaven'), ('cyprus', 'Cyprus'), ('da_nang', 'Da Nang'),
            ('dalian', 'Dalian'), ('dammam', 'Dammam'), ('doha', 'Doha'),
            ('dubai', 'Dubai'), ('felixstowe', 'Felixstowe'), ('fortaleza', 'Fortaleza'),
            ('fos-sur-mer', 'Fos-Sur-Mer'), ('fremantle', 'Fremantle'), ('fuzhou', 'Fuzhou'),
            ('genoa', 'Genoa'), ('greece', 'Greece'), ('guangzhou', 'Guangzhou'),
            ('haifa', 'Haifa'), ('haiphong', 'Haiphong'), ('halifax', 'Halifax'),
            ('hambantota', 'Hambantota'), ('hamburg', 'Hamburg'), ('helsinki', 'Helsinki'),
            ('ho_chi_minh_city', 'Ho Chi Minh City'), ('hong_kong', 'Hong Kong'),
            ('houston', 'Houston'), ('istanbul', 'Istanbul'), ('izmir', 'Izmir'),
            ('jakarta', 'Jakarta'), ('jebel_ali', 'Jebel Ali'), ('jeddah', 'Jeddah'),
            ('kaohsiung', 'Kaohsiung'), ('khorfakkan', 'Khorfakkan'), ('kingston', 'Kingston'),
            ('klaipeda', 'Klaipeda'), ('kobe', 'Kobe'), ('kuwait', 'Kuwait'),
            ('la_spezia', 'La Spezia'), ('laem_chabang', 'Laem Chabang'),
            ('lazaro_cardenas', 'Lazaro Cardenas'), ('le_havre', 'Le Havre'),
            ('lebanon', 'Lebanon'), ('lima', 'Lima'), ('limassol', 'Limassol'),
            ('long_beach', 'Long Beach'), ('los_angeles', 'Los Angeles, USA'),
            ('lyttelton', 'Lyttelton'), ('manila', 'Manila'),
            ('manzanillo', 'Manzanillo'), ('marseille', 'Marseille'),
            ('melbourne', 'Melbourne'), ('mersin', 'Mersin'), ('milan', 'Milan'),
            ('montevideo', 'Montevideo'), ('montreal', 'Montreal'), ('mumbai', 'Mumbai'),
            ('muscat', 'Muscat'), ('nagoya', 'Nagoya'), ('new_orleans', 'New Orleans'),
            ('new_york', 'New York, USA'), ('nhava_sheva', 'Nhava Sheva'),
            ('ningbo', 'Ningbo'), ('novorossiysk', 'Novorossiysk'), ('oakland', 'Oakland'),
            ('odessa', 'Odessa'), ('osaka', 'Osaka'), ('panama', 'Panama'),
            ('pasir_gudang', 'Pasir Gudang'), ('piraeus', 'Piraeus'),
            ('port_chalmers', 'Port Chalmers'), ('port_kelang', 'Port Kelang'),
            ('port_of_spain', 'Port Of Spain'), ('port_said', 'Port Said'),
            ('poti', 'Poti'), ('prince_rupert', 'Prince Rupert'), ('qingdao', 'Qingdao'),
            ('riga', 'Riga'), ('rio_de_janeiro', 'Rio De Janeiro'), ('rotterdam', 'Rotterdam'),
            ('salalah', 'Salalah'), ('salvador', 'Salvador'), ('san_antonio', 'San Antonio'),
            ('san_pedro', 'San Pedro'), ('santiago', 'Santiago'), ('santos', 'Santos'),
            ('savannah', 'Savannah'), ('savona', 'Savona'), ('seattle', 'Seattle'),
            ('seoul', 'Seoul'), ('shanghai', 'Shanghai'), ('shenzhen', 'Shenzhen'),
            ('shimizu', 'Shimizu'), ('singapore', 'Singapore'), ('sohar', 'Sohar'),
            ('st_petersburg', 'St Petersburg'), ('suape', 'Suape'),
            ('suez_canal', 'Suez Canal'), ('surabaya', 'Surabaya'), ('sydney', 'Sydney'),
            ('taichung', 'Taichung'), ('taipei', 'Taipei'), ('tallinn', 'Tallinn'),
            ('tampico', 'Tampico'), ('thessaloniki', 'Thessaloniki'),
            ('tianjin', 'Tianjin'), ('tokyo', 'Tokyo'), ('tripoli', 'Tripoli'),
            ('valencia', 'Valencia'), ('valparaiso', 'Valparaiso'),
            ('vancouver', 'Vancouver'), ('varna', 'Varna'), ('veracruz', 'Veracruz'),
            ('wellington', 'Wellington'), ('wilhelmshaven', 'Wilhelmshaven'),
            ('xiamen', 'Xiamen'), ('yokohama', 'Yokohama')
        ]

    origin_port = models.CharField(max_length=100, choices=PORT_CHOICES, verbose_name="Origin Port")
    destination_port = models.CharField(max_length=100, choices=PORT_CHOICES, verbose_name="Destination Port")
    project_description = models.TextField(max_length=5000, blank=True, verbose_name="Project Description")
    sms_agreement = models.BooleanField(default=False, verbose_name="SMS Agreement")
    language = models.CharField(max_length=10, blank=True, default='en', verbose_name="Language")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.first_name} {self.last_name} - {self.email}"

    class Meta:
        verbose_name = "Quote Request"
        verbose_name_plural = "Quote Requests"


class Car(models.Model):
    title = models.CharField(max_length=100, verbose_name="Title")
    vin = models.CharField(max_length=50, verbose_name="VIN")
    location = models.CharField(max_length=100, verbose_name="Location")
    price = models.DecimalField(decimal_places=2, max_digits=10, verbose_name="Price", blank=True, null=True)
    is_free = models.BooleanField(default=False, verbose_name="Is Free")
    is_available = models.BooleanField(default=True, verbose_name="Is Available")
    link = models.URLField(blank=True, verbose_name="Link")
    car_image = models.ImageField(blank=True, null=True, upload_to="car_image", verbose_name="Image")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.title} - {self.vin}"

    class Meta:
        verbose_name = "Car for sale"
        verbose_name_plural = "Cars for sale"


class Language(models.Model):
    name = models.CharField(max_length=50, verbose_name="Language")
    code = models.CharField(max_length=5, unique=True, verbose_name="Lang-code example:(en, ru)")
    icon = models.CharField(max_length=10, blank=True, null=True, verbose_name="Flag-emoji")
    dictionary_file = models.FileField(upload_to='languages/', verbose_name="File for translation")
    is_active = models.BooleanField(default=True, verbose_name="Is active language")

    def __str__(self):
        return self.name

    class Meta:
        verbose_name = "Language"
        verbose_name_plural = "Languages"


class PortPage(models.Model):
    """SEO-optimized pages for each port"""
    port_code = models.CharField(max_length=100, verbose_name="Port Code (slug)")
    port_name = models.CharField(max_length=200, verbose_name="Port Name")
    language = models.ForeignKey(Language, on_delete=models.CASCADE, verbose_name="Language")
    
    # Image
    port_image = models.ImageField(upload_to='port_images/', blank=True, null=True, verbose_name="Port Image")
    
    # SEO fields
    meta_title = models.CharField(max_length=70, verbose_name="Meta Title")
    meta_description = models.CharField(max_length=300, verbose_name="Meta Description")
    h1_title = models.CharField(max_length=100, verbose_name="H1 Title")
    
    # Keywords
    focus_keyword = models.CharField(max_length=100, blank=True, verbose_name="Focus Keyword")
    secondary_keywords = models.TextField(blank=True, verbose_name="Secondary Keywords")
    
    # Content
    content = models.TextField(blank=True, verbose_name="Body Content")
    
    # Metadata
    country = models.CharField(max_length=100, blank=True, verbose_name="Country")
    continent = models.CharField(max_length=100, blank=True, verbose_name="Continent")
    is_published = models.BooleanField(default=False, verbose_name="Is Published")
    word_count = models.IntegerField(default=0, verbose_name="Word Count")
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Created At")
    updated_at = models.DateTimeField(auto_now=True, verbose_name="Updated At")

    def __str__(self):
        return f"{self.port_name} ({self.language.code})"
    
    class Meta:
        verbose_name = "Port Page"
        verbose_name_plural = "Port Pages"
        unique_together = ['port_code', 'language']
        ordering = ['port_name', 'language']


class VisitorAnalytics(models.Model):
    """Track visitor behavior and analytics"""
    # Session info
    session_key = models.CharField(max_length=100, db_index=True, verbose_name="Session Key")
    ip_address = models.GenericIPAddressField(verbose_name="IP Address")
    
    # Geographic info
    country = models.CharField(max_length=100, blank=True, verbose_name="Country")
    city = models.CharField(max_length=100, blank=True, verbose_name="City")
    
    # Page info
    page_url = models.CharField(max_length=500, verbose_name="Page URL")
    page_title = models.CharField(max_length=200, blank=True, verbose_name="Page Title")
    
    # Timing
    visit_time = models.DateTimeField(auto_now_add=True, verbose_name="Visit Time")
    time_spent = models.IntegerField(default=0, verbose_name="Time Spent (seconds)")
    
    # Browser info
    user_agent = models.CharField(max_length=500, blank=True, verbose_name="User Agent")
    browser = models.CharField(max_length=100, blank=True, verbose_name="Browser")
    device_type = models.CharField(max_length=50, blank=True, verbose_name="Device Type")
    
    # Referrer
    referrer = models.CharField(max_length=500, blank=True, verbose_name="Referrer")
    
    # Language
    language = models.CharField(max_length=10, blank=True, verbose_name="Language")
    
    class Meta:
        verbose_name = "Visitor Analytics"
        verbose_name_plural = "Visitor Analytics"
        ordering = ['-visit_time']
        indexes = [
            models.Index(fields=['-visit_time']),
            models.Index(fields=['session_key']),
            models.Index(fields=['country']),
        ]
    
    def __str__(self):
        return f"{self.ip_address} - {self.page_url} ({self.visit_time})"


class PageVisit(models.Model):
    """Track individual page visits with timing"""
    session_key = models.CharField(max_length=100, db_index=True, verbose_name="Session Key")
    page_url = models.CharField(max_length=500, verbose_name="Page URL")
    entered_at = models.DateTimeField(auto_now_add=True, verbose_name="Entered At")
    left_at = models.DateTimeField(null=True, blank=True, verbose_name="Left At")
    time_spent = models.IntegerField(default=0, verbose_name="Time Spent (seconds)")
    
    class Meta:
        verbose_name = "Page Visit"
        verbose_name_plural = "Page Visits"
        ordering = ['-entered_at']
    
    def __str__(self):
        return f"{self.page_url} - {self.time_spent}s"