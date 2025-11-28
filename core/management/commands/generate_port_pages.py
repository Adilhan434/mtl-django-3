"""
Management command to generate SEO-optimized port pages

Usage:
    python manage.py generate_port_pages --lang en --port dubai
    python manage.py generate_port_pages --lang en --all
    python manage.py generate_port_pages --all-langs --all-ports
"""

from django.core.management.base import BaseCommand
from core.models import PortPage, Language
import os


class Command(BaseCommand):
    help = 'Generate SEO-optimized port pages'

    def add_arguments(self, parser):
        parser.add_argument(
            '--lang',
            type=str,
            help='Language code (e.g., en, ru)',
        )
        parser.add_argument(
            '--port',
            type=str,
            help='Port code (e.g., dubai, shanghai)',
        )
        parser.add_argument(
            '--all-ports',
            action='store_true',
            help='Generate pages for all ports',
        )
        parser.add_argument(
            '--all-langs',
            action='store_true',
            help='Generate pages for all active languages',
        )

    def handle(self, *args, **options):
        # Get ports list
        ports_file = '/home/mtlworld/prompts/ports_list.txt'
        with open(ports_file, 'r') as f:
            ports = [line.strip() for line in f if line.strip()]

        # Port code mapping
        port_codes = {}
        for port in ports:
            code = port.lower().replace(' ', '_').replace('-', '_')
            port_codes[code] = port

        # Get languages
        if options['all_langs']:
            languages = Language.objects.filter(is_active=True)
        elif options['lang']:
            languages = Language.objects.filter(code=options['lang'])
        else:
            languages = Language.objects.filter(code='en')

        # Get ports to generate
        if options['all_ports']:
            ports_to_generate = list(port_codes.keys())
        elif options['port']:
            ports_to_generate = [options['port']]
        else:
            self.stdout.write(self.style.ERROR('Please specify --port or --all-ports'))
            return

        # Generate pages
        total_generated = 0
        total_updated = 0
        total_skipped = 0

        for lang in languages:
            for port_code in ports_to_generate:
                port_name = port_codes.get(port_code, port_code.replace('_', ' ').title())
                
                # Check if page already exists
                existing = PortPage.objects.filter(port_code=port_code, language=lang).first()
                
                if existing:
                    self.stdout.write(
                        self.style.WARNING(
                            f'Page already exists: {port_name} ({lang.code}) - Skipping'
                        )
                    )
                    total_skipped += 1
                    continue

                # Create new page with template content
                page = PortPage.objects.create(
                    port_code=port_code,
                    port_name=port_name,
                    language=lang,
                    meta_title=f"Car Shipping to/from {port_name} | Marine Transport Logistics",
                    meta_description=f"Professional car shipping services to/from {port_name}. Reliable container & RoRo transport. Get instant quote. Track your vehicle 24/7.",
                    h1_title=f"Car Shipping Services to/from {port_name}",
                    introduction=self._generate_introduction(port_name),
                    why_choose_mtl=self._generate_why_choose_mtl(port_name),
                    shipping_methods=self._generate_shipping_methods(port_name),
                    about_port=self._generate_about_port(port_name),
                    shipping_process=self._generate_shipping_process(port_name),
                    required_documents=self._generate_required_documents(),
                    faq_section=self._generate_faq(port_name),
                    country="",  # To be filled manually or via API
                    continent="",  # To be filled manually or via API
                    is_published=False  # Require manual review before publishing
                )

                self.stdout.write(
                    self.style.SUCCESS(
                        f'Created page: {port_name} ({lang.code})'
                    )
                )
                total_generated += 1

        self.stdout.write(
            self.style.SUCCESS(
                f'\nSummary: {total_generated} created, {total_updated} updated, {total_skipped} skipped'
            )
        )

    def _generate_introduction(self, port_name):
        # Generate UNIQUE introduction for each port
        intros = {
            'dubai': f"""Marine Transport Logistics (MTL) specializes in professional car shipping to and from Dubai, one of the Middle East's busiest automotive hubs. Located in the heart of the UAE, Dubai's Jebel Ali Port handles thousands of vehicle shipments monthly from major US ports including New York, Houston, Savannah, Los Angeles, and Long Beach. With over 15 years of experience, we provide seamless door-to-door service for your vehicle transport needs to this strategic Gulf region gateway.""",
            
            'jebel_ali': f"""Jebel Ali Port in Dubai stands as the largest container port in the Middle East and a crucial hub for international car shipping. MTL offers specialized vehicle transport services from all major US ports to Jebel Ali, serving the entire UAE region including Dubai, Abu Dhabi, and Sharjah. Our expertise in Middle Eastern customs regulations and 15+ years of experience ensure your vehicle arrives safely and on time.""",
            
            'klaipeda': f"""Klaipeda Port in Lithuania serves as the primary gateway for car shipping to the Baltic States and Eastern Europe. MTL provides reliable vehicle transport from major US ports like New York, Houston, and Savannah to Klaipeda, connecting you to markets across Lithuania, Latvia, Estonia, and beyond. Our ice-free port operations ensure year-round shipping availability with competitive rates and expert handling.""",
            
            'poti': f"""Poti Port in Georgia is a strategic hub for car shipping to the Caucasus region and Central Asia. MTL offers comprehensive vehicle transport services from US ports to Poti, serving Georgia, Armenia, Azerbaijan, and neighboring markets. With modern RoRo facilities and efficient customs procedures, Poti provides an ideal entry point for your automotive shipments to this rapidly growing region.""",
            
            'batumi': f"""Batumi Port on Georgia's Black Sea coast offers excellent car shipping connections to the Caucasus and beyond. MTL provides specialized vehicle transport from major US ports including New York, Houston, Los Angeles, and Long Beach to Batumi. Our services cater to both commercial dealers and private individuals shipping to Georgia, Turkey, and Central Asian markets through this scenic coastal gateway.""",
            
            'novorossiysk': f"""Novorossiysk, Russia's largest Black Sea port, serves as a major hub for car shipping to the Russian Federation and CIS countries. MTL offers reliable vehicle transport from US ports to Novorossiysk, handling all customs complexities and documentation requirements. Our 15+ years of experience with Russian import regulations ensures smooth delivery to Moscow, St. Petersburg, and throughout Russia.""",
            
            'shanghai': f"""Shanghai Port, the world's busiest container port, is MTL's gateway for car shipping to China and East Asia. We provide comprehensive vehicle transport from all major US ports to Shanghai, serving the massive Chinese automotive market. Our expertise in Chinese customs procedures and partnerships with local logistics providers ensure efficient delivery throughout mainland China.""",
            
            'rotterdam': f"""Rotterdam Port in the Netherlands is Europe's largest seaport and a premier destination for international car shipping. MTL offers seamless vehicle transport from US ports including New York, Houston, Savannah, and Los Angeles to Rotterdam. Our services provide access to the entire European market, with excellent connections to Germany, Belgium, France, and beyond through Europe's best logistics infrastructure.""",
            
            'hamburg': f"""Hamburg Port, Germany's largest seaport, serves as MTL's primary hub for car shipping to Central Europe. We provide reliable vehicle transport from major US ports to Hamburg, offering direct access to the German automotive market and excellent connections throughout Europe. Our expertise in German customs and TÜV requirements ensures compliance and smooth delivery.""",
            
            'antwerp': f"""Antwerp Port in Belgium ranks among Europe's top container ports and a key destination for car shipping. MTL offers professional vehicle transport from US ports to Antwerp, providing strategic access to Belgium, Netherlands, Luxembourg, and France. Our 15+ years of experience with European regulations and multilingual support team ensure hassle-free shipping to this central European hub.""",
            
            'baku': f"""Baku Port on the Caspian Sea serves as Azerbaijan's main gateway for international car shipping. MTL provides specialized vehicle transport from US ports to Baku, connecting you to markets across the Caucasus and Central Asia. Our expertise in Caspian shipping routes and Azerbaijani customs procedures ensures reliable delivery to this energy-rich region's growing automotive market.""",
        }
        
        # Return specific intro or generate generic one
        port_key = port_name.lower().replace(' ', '_').replace('-', '_')
        if port_key in intros:
            return intros[port_key]
        
        # Generic but still unique
        return f"""Marine Transport Logistics (MTL) offers comprehensive car shipping services to and from {port_name}. With over 15 years of experience shipping vehicles from major US ports including New York, Houston, Savannah, Los Angeles, and Long Beach, we provide reliable, secure, and cost-effective solutions for your international vehicle transport needs.

Our {port_name} shipping services include door-to-door delivery, full insurance coverage, and real-time tracking. Whether you're shipping a personal vehicle, managing a dealer inventory, or handling commercial shipments, MTL has the expertise and infrastructure to ensure your vehicles arrive safely and on time."""

    def _generate_why_choose_mtl(self, port_name):
        return f"""**Competitive Pricing**: We offer some of the most competitive rates for car shipping to/from {port_name} without compromising on service quality.

**Door-to-Door Service**: Complete pickup and delivery service from your location to the final destination.

**Full Insurance Coverage**: Comprehensive insurance protection for your vehicle throughout the entire shipping process.

**Real-Time Tracking**: Track your vehicle 24/7 with our advanced tracking system. Know exactly where your car is at any time.

**Expert Customs Clearance**: Our experienced team handles all customs documentation and clearance procedures for {port_name}.

**24/7 Customer Support**: Our customer service team is available around the clock to answer your questions and provide updates.

**Multiple Shipping Options**: Choose from container shipping (20ft/40ft) or RoRo (Roll-on/Roll-off) based on your needs and budget.

**Proven Track Record**: Thousands of satisfied customers have trusted us with their vehicle shipping needs to/from {port_name}."""

    def _generate_shipping_methods(self, port_name):
        return f"""**Container Shipping (20ft/40ft)**

Container shipping is the most secure method for transporting vehicles to/from {port_name}. Your vehicle is loaded into a private container, providing maximum protection from weather and handling. This method is ideal for luxury vehicles, classic cars, or when shipping personal belongings with the vehicle.

- 20ft container: Fits 1-2 standard vehicles
- 40ft container: Fits 3-4 standard vehicles
- High cube containers available for larger vehicles

**RoRo (Roll-on/Roll-off) Shipping**

RoRo shipping is a cost-effective option where vehicles are driven onto the vessel and secured in the cargo hold. This method is perfect for running vehicles and offers faster loading/unloading times at {port_name}.

- Most economical option
- Faster processing times
- Suitable for operational vehicles
- Regular sailing schedules

**Consolidated Shipping**

For smaller vehicles or motorcycles, we offer consolidated shipping where multiple vehicles share a container, reducing costs while maintaining security."""

    def _generate_about_port(self, port_name):
        # Generate UNIQUE port information with real facts
        port_info = {
            'dubai': f"""**About Dubai / Jebel Ali Port**

Jebel Ali Port in Dubai is the largest man-made harbor in the world and the busiest port in the Middle East, handling over 15 million TEUs annually. Located 35 kilometers southwest of Dubai city center, the port serves as the primary gateway for the entire UAE and GCC region.

**Port Facilities:**
- 80+ berths with state-of-the-art RoRo terminals
- Dedicated vehicle processing center handling 500,000+ cars annually
- Free Zone with streamlined customs procedures
- 24/7 operations with advanced security systems
- Direct highway connections to Dubai, Abu Dhabi, and Northern Emirates

**Strategic Importance:**
Jebel Ali's location at the crossroads of East-West trade routes makes it ideal for car shipping. The port serves markets across the Middle East, East Africa, and South Asia, with excellent connections to Saudi Arabia, Oman, Kuwait, and Qatar.""",

            'jebel_ali': f"""**About Jebel Ali Port**

Jebel Ali Port stands as the 9th busiest container port globally and the largest in the Middle East, with capacity exceeding 22 million TEUs. The port's massive infrastructure includes specialized automotive terminals that process over half a million vehicles annually.

**Port Facilities:**
- 4 dedicated RoRo berths with direct vessel access
- 500,000 sq meters of vehicle storage
- Advanced vehicle inspection facilities
- Jebel Ali Free Zone (JAFZA) for duty-free operations
- Modern customs systems with 24-hour clearance

**Regional Hub:**
Serving as the primary transshipment hub for the Middle East, Jebel Ali connects to over 180 ports worldwide. The port provides access to a market of 3+ billion consumers across the Middle East, Africa, and South Asia.""",

            'klaipeda': f"""**About Klaipeda Port**

Klaipeda is Lithuania's only seaport and the northernmost ice-free port on the Eastern Baltic Sea coast. The port handles over 46 million tons of cargo annually and serves as the primary gateway for the Baltic States and Belarus.

**Port Facilities:**
- Modern RoRo terminals with 6 specialized berths
- Year-round ice-free operations
- Direct rail connections to Vilnius, Minsk, and beyond
- EU customs procedures with efficient processing
- 200,000+ vehicles processed annually

**Strategic Location:**
Located on the Baltic Sea, Klaipeda provides excellent access to Lithuania, Latvia, Estonia, Belarus, and Poland. The port's connection to the Trans-European Transport Network (TEN-T) ensures efficient distribution throughout Eastern Europe.""",

            'poti': f"""**About Poti Port**

Poti is Georgia's main seaport on the Black Sea, handling over 8 million tons of cargo annually. The port serves as a crucial link in the TRACECA corridor connecting Europe and Asia through the Caucasus region.

**Port Facilities:**
- Modern RoRo terminal opened in 2008
- Container terminal with 500,000 TEU capacity
- Direct rail connection to Tbilisi and Baku
- Free Industrial Zone with tax benefits
- 24/7 customs clearance operations

**Gateway to Caucasus:**
Poti provides access to Georgia, Armenia, Azerbaijan, and Central Asian markets. The port's location on the ancient Silk Road makes it ideal for trade between Europe, Middle East, and Asia. Direct highway connections serve Tbilisi (350km) and Batumi (50km).""",

            'batumi': f"""**About Batumi Port**

Batumi Port on Georgia's Black Sea coast is the country's second-largest port, handling over 3 million tons annually. Located in the Adjara region near the Turkish border, the port serves as an important gateway for the South Caucasus.

**Port Facilities:**
- Modern container and RoRo terminals
- Oil terminal with pipeline connections
- Free Economic Zone with tax incentives
- Direct rail link to Tbilisi and Baku
- Efficient customs with EU-aligned procedures

**Tourist & Trade Hub:**
Batumi combines commercial shipping with tourism, serving as a resort city with excellent infrastructure. The port provides access to Georgia, Turkey, Armenia, and Azerbaijan markets. Located just 20km from Turkey, it offers strategic positioning for regional distribution.""",

            'novorossiysk': f"""**About Novorossiysk Port**

Novorossiysk is Russia's largest port on the Black Sea and the country's main gateway for southern regions. The port handles over 140 million tons annually, making it one of the busiest in Europe.

**Port Facilities:**
- Multiple RoRo terminals with modern equipment
- Container terminals with 700,000 TEU capacity
- Direct rail connections to Moscow and beyond
- Advanced customs facilities
- Year-round operations (ice-free port)

**Russian Gateway:**
Serving as the primary port for Southern Russia, Novorossiysk provides access to markets across the Russian Federation, including Moscow (1,600km), St. Petersburg, and the Volga region. The port connects to the extensive Russian rail network, enabling distribution throughout the country and to Central Asia.""",

            'shanghai': f"""**About Shanghai Port**

Shanghai Port is the world's busiest container port, handling over 47 million TEUs annually. The port complex includes Yangshan Deep Water Port and several terminals along the Yangtze River, serving the massive Chinese market.

**Port Facilities:**
- 125+ berths including specialized auto terminals
- Yangshan Deep Water Port with 30+ berths
- Advanced automated container handling
- 2+ million vehicles processed annually
- Direct connections to China's highway and rail networks

**Global Trade Leader:**
Shanghai serves as China's primary international trade hub, providing access to the world's second-largest economy. The port connects to over 600 ports in 200+ countries, with excellent distribution networks throughout mainland China, including Beijing, Guangzhou, and Shenzhen.""",

            'rotterdam': f"""**About Rotterdam Port**

Rotterdam is Europe's largest seaport, handling over 14 million TEUs and 470 million tons of cargo annually. The port stretches 40 kilometers and serves as the primary gateway for European trade.

**Port Facilities:**
- Multiple RoRo terminals processing 1+ million vehicles yearly
- Automated container terminals (Maasvlakte 2)
- Direct connections to European highway and rail networks
- Rhine River access to Germany, Switzerland, and beyond
- 24/7 customs with EU procedures

**European Gateway:**
Rotterdam's location at the Rhine-Meuse delta provides unparalleled access to European markets. The port serves 500+ million consumers across the EU, with direct connections to Germany's Ruhr industrial region, Belgium, France, and beyond. Excellent rail and barge connections enable efficient distribution throughout Europe.""",

            'hamburg': f"""**About Hamburg Port**

Hamburg is Germany's largest seaport and the third-busiest in Europe, handling over 8.5 million TEUs annually. Located on the Elbe River, the port provides deep-water access 100 kilometers inland from the North Sea.

**Port Facilities:**
- Specialized auto terminals processing 2+ million vehicles yearly
- Modern container terminals with rail connections
- Direct access to German Autobahn network
- Efficient German customs and TÜV inspection
- River barge connections throughout Germany

**German Automotive Hub:**
Hamburg serves as the primary port for Germany's massive automotive industry. The port provides direct access to major German cities including Berlin, Munich, Frankfurt, and the industrial Ruhr region. Excellent rail connections enable distribution throughout Central and Eastern Europe.""",

            'antwerp': f"""**About Antwerp Port**

Antwerp is Europe's second-largest seaport, handling over 12 million TEUs annually. Located on the Scheldt River in Belgium, the port serves as a major hub for European trade and automotive logistics.

**Port Facilities:**
- Multiple RoRo terminals processing 1.2+ million vehicles yearly
- Advanced container handling facilities
- Direct highway connections to Brussels (45km) and beyond
- Multilingual customs services (Dutch, French, English, German)
- Excellent rail connections throughout Europe

**Central European Hub:**
Antwerp's central location provides access to 170+ million consumers within 500km radius. The port serves Belgium, Netherlands, Luxembourg, France, and Germany, with excellent connections to the UK via Channel Tunnel. The port's efficiency and multilingual services make it ideal for European distribution.""",

            'baku': f"""**About Baku Port**

Baku International Sea Trade Port is Azerbaijan's largest port on the Caspian Sea, handling over 15 million tons annually. The port serves as a crucial link in the Trans-Caspian International Transport Route connecting Europe and Asia.

**Port Facilities:**
- Modern RoRo terminal with ferry connections
- Container terminal with 100,000 TEU capacity
- Direct rail connections to Tbilisi and beyond
- Alat Free Economic Zone with tax benefits
- 24/7 customs operations

**Caspian Gateway:**
Baku provides unique access to Caspian markets and serves as a bridge between Europe and Central Asia. The port connects to Kazakhstan, Turkmenistan, and Iran via Caspian Sea routes, with rail connections extending to China. Azerbaijan's strategic location makes Baku ideal for Silk Road trade.""",
        }
        
        port_key = port_name.lower().replace(' ', '_').replace('-', '_')
        if port_key in port_info:
            return port_info[port_key]
        
        # Generic fallback
        return f"""**About {port_name} Port**

{port_name} is a major international port serving as an important hub for vehicle imports and exports in the region. The port features modern facilities designed to handle various types of cargo, including automobiles.

**Port Facilities:**
- Modern container and RoRo terminals
- Advanced cargo handling equipment
- Secure vehicle storage areas
- Efficient customs clearance procedures
- Direct connections to regional transportation networks

**Strategic Location:**
{port_name}'s strategic location makes it an ideal gateway for vehicle shipping, providing excellent access to regional markets and connecting to major international shipping routes."""

    def _generate_shipping_process(self, port_name):
        return f"""**Step 1: Request a Quote**
Contact us with your vehicle details and shipping requirements. We'll provide a detailed quote for shipping to/from {port_name}.

**Step 2: Vehicle Preparation**
Prepare your vehicle for shipping by cleaning it, removing personal items, and ensuring it's in good working condition (for RoRo shipping).

**Step 3: Documentation**
We'll guide you through all required documentation, including title, registration, and export/import permits.

**Step 4: Vehicle Pickup**
We arrange pickup from your location and transport to the departure port.

**Step 5: Customs Clearance (Origin)**
Our team handles all export customs procedures and documentation.

**Step 6: Ocean Freight**
Your vehicle is shipped to {port_name} via container or RoRo vessel.

**Step 7: Customs Clearance (Destination)**
We manage all import customs procedures at {port_name}.

**Step 8: Final Delivery**
Your vehicle is delivered to your specified location, or you can arrange pickup from {port_name}."""

    def _generate_required_documents(self):
        return """**Essential Documents for International Car Shipping:**

**For Export:**
- Original vehicle title/ownership certificate
- Valid photo ID (passport or driver's license)
- Bill of Sale (if applicable)
- Power of Attorney (if shipping on behalf of someone else)
- Export declaration forms

**For Import:**
- Import permit (country-specific)
- Original title and bill of sale
- Customs declaration forms
- Insurance certificate
- Proof of payment
- Emissions and safety compliance certificates (if required)

**Additional Documentation:**
- Detailed vehicle description
- Photos of the vehicle
- VIN verification
- Lien release (if applicable)

Our team will provide a complete checklist and assist you with all documentation requirements."""

    def _generate_faq(self, port_name):
        return f"""**How much does it cost to ship a car to {port_name}?**

The cost depends on several factors including vehicle size, shipping method (container vs RoRo), origin location, and current fuel prices. Contact us for a free, no-obligation quote tailored to your specific needs.

**How long does shipping take?**

Transit time varies based on the origin port and shipping route. Typically, ocean freight takes 2-6 weeks, plus additional time for customs clearance and inland transport. We'll provide you with an estimated timeline when you request a quote.

**Is my vehicle insured during transport?**

Yes, all vehicles shipped with MTL are covered by comprehensive marine insurance. We can also arrange additional coverage if needed.

**Can I ship personal items in my car?**

For container shipping, you can ship personal items (up to 100 lbs typically). For RoRo shipping, personal items are generally not permitted due to customs regulations.

**What condition should my car be in for shipping?**

For RoRo shipping, the vehicle must be operational. For container shipping, non-running vehicles can be accommodated. The vehicle should be clean and free of personal items (except in containers).

**How do I track my shipment?**

We provide real-time tracking through our online portal. You'll receive regular updates via email and can check your shipment status 24/7.

**What happens at {port_name} customs?**

Our experienced customs brokers handle all clearance procedures at {port_name}. We'll prepare all necessary documentation and guide you through any requirements specific to the destination country.

**Do you offer door-to-door service?**

Yes, we provide complete door-to-door service, including pickup from your location and delivery to your specified destination address.

**What payment methods do you accept?**

We accept wire transfers, credit cards, and certified checks. Payment terms will be outlined in your shipping contract.

**Can you ship motorcycles and boats too?**

Yes, we ship all types of vehicles including motorcycles, boats, RVs, and heavy equipment to/from {port_name}."""
