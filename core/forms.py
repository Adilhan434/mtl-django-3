from django import forms
from .models import QuoteRequest

class QuoteRequestForm(forms.ModelForm):
    class Meta:
        model = QuoteRequest
        fields = '__all__'
        widgets = {
            'first_name': forms.TextInput(attrs={
                'class': 'w-full bg-gray-100 border border-gray-200 rounded-lg px-4 py-2 text-black focus:outline-none focus:ring-2 focus:ring-blue-500',
                'maxlength': '256',
                'required': True
            }),
            'last_name': forms.TextInput(attrs={
                'class': 'w-full bg-gray-100 border border-gray-200 rounded-lg px-4 py-2 text-black focus:outline-none focus:ring-2 focus:ring-blue-500',
                'maxlength': '256',
                'required': True
            }),
            'phone_number': forms.TextInput(attrs={
                'class': 'w-full bg-gray-100 border border-gray-200 rounded-lg px-4 py-2 text-black focus:outline-none focus:ring-2 focus:ring-blue-500',
                'maxlength': '256',
                'required': True
            }),
            'email': forms.EmailInput(attrs={
                'class': 'w-full bg-gray-100 border border-gray-200 rounded-lg px-4 py-2 text-black focus:outline-none focus:ring-2 focus:ring-blue-500',
                'maxlength': '256',
                'required': True
            }),
            'company_name': forms.TextInput(attrs={
                'class': 'w-full bg-gray-100 border border-gray-200 rounded-lg px-4 py-2 text-black focus:outline-none focus:ring-2 focus:ring-blue-500',
                'maxlength': '256'
            }),
            'how_find_us': forms.Select(attrs={
                'class': 'w-full bg-gray-100 border border-gray-200 rounded-lg px-4 py-2 text-black focus:outline-none focus:ring-2 focus:ring-blue-500',
                'required': True
            }),
            'origin_port': forms.Select(attrs={
                'class': 'w-full bg-gray-100 border border-gray-200 rounded-lg px-4 py-2 text-black focus:outline-none focus:ring-2 focus:ring-blue-500',
                'required': True
            }),
            'destination_port': forms.Select(attrs={
                'class': 'w-full bg-gray-100 border border-gray-200 rounded-lg px-4 py-2 text-black focus:outline-none focus:ring-2 focus:ring-blue-500',
                'required': True
            }),
            'project_description': forms.Textarea(attrs={
                'class': 'w-full bg-gray-100 border border-gray-200 rounded-lg px-4 py-2 text-black focus:outline-none focus:ring-2 focus:ring-blue-500 h-20 text-sm',
                'placeholder': 'Put here everything that matters: Year | Make | Model | Dimensions | Weight | Special requirements | Available Paperwork',
                'maxlength': '5000'
            }),
            'sms_agreement': forms.CheckboxInput(attrs={
                'required': True,
                'class': 'mt-1 mr-2'
            })
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        port_choices = [('', 'SELECT ORIGIN PORT...')] + self.get_port_choices()
        self.fields['origin_port'].choices = port_choices
        self.fields['destination_port'].choices = port_choices

    def get_port_choices(self):
        ports = [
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
        return ports


class QuoteRequestFormEx(forms.ModelForm):
    class Meta:
        model = QuoteRequest
        fields = '__all__'
        widgets = {
            'first_name': forms.TextInput(attrs={
                'class': 'w-full bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent',
            }),
            'last_name': forms.TextInput(attrs={
                'class': 'w-full bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent',
            }),
            'phone_number': forms.TextInput(attrs={
                'class': 'w-full bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent',
            }),
            'email': forms.EmailInput(attrs={
                'class': 'w-full bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent',
            }),
            'company_name': forms.TextInput(attrs={
                'class': 'w-full bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent',
            }),
            'how_find_us': forms.Select(attrs={
                'class': 'w-full bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
            }),
            'origin_port': forms.Select(attrs={
                'class': 'w-full bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
            }),
            'destination_port': forms.Select(attrs={
                'class': 'w-full bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
            }),
            'project_description': forms.Textarea(attrs={
                'class': 'w-full bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent',
                'rows': '4',
                'placeholder': 'Put here everything that matters: Year | Make | Model | Dimensions | Weight | Special requirements | Available Paperwork'
            }),
            'sms_agreement': forms.CheckboxInput(attrs={
                'class': 'w-5 h-5 text-blue-600 bg-blue-100 border-blue-300 rounded focus:ring-blue-500'
            })
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        port_choices = [('', 'SELECT PORT...')] + self.get_port_choices()
        self.fields['origin_port'].choices = port_choices
        self.fields['destination_port'].choices = port_choices

    def get_port_choices(self):
        ports = [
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
        return ports