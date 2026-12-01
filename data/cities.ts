export interface City {
  name: string;
  districts: string[];
  lat: number;
  lng: number;
}

export const turkishCities: City[] = [
  { name: 'Adana', districts: ['Seyhan', 'Cukurova', 'Yuregir', 'Saricam', 'Kozan', 'Ceyhan', 'Imamoglu', 'Karaisali', 'Pozanti', 'Tufanbeyli', 'Yumurtalik', 'Aladağ', 'Feke', 'Karataş', 'Saimbeyli'], lat: 37.0000, lng: 35.3213 },
  { name: 'Adıyaman', districts: ['Merkez', 'Besni', 'Celikhan', 'Gerger', 'Golbasi', 'Kahta', 'Samsat', 'Sincik', 'Tut'], lat: 37.7648, lng: 38.2786 },
  { name: 'Afyonkarahisar', districts: ['Merkez', 'Bolvadin', 'Cay', 'Dinar', 'Emirdağ', 'Ihsaniye', 'Iscehisar', 'Kızıloren', 'Sandıklı', 'Sinanpasa', 'Sultandagi', 'Suhut', 'Bayat', 'Hocalar', 'Cobanlar', 'Evciler', 'Gece', 'Kiziloren'], lat: 38.7507, lng: 30.5567 },
  { name: 'Ağrı', districts: ['Merkez', 'Diyadin', 'Dogubayazit', 'Eleskirt', 'Hamur', 'Patnos', 'Taslıcay', 'Tuzluca'], lat: 39.7191, lng: 43.0503 },
  { name: 'Amasya', districts: ['Merkez', 'Gumushacikoy', 'Hamamozu', 'Merzifon', 'Suluova', 'Tasova', 'Goynucek'], lat: 40.6499, lng: 35.8353 },
  { name: 'Ankara', districts: ['Cankaya', 'Kecioren', 'Mamak', 'Yenimahalle', 'Etimesgut', 'Sincan', 'Altindag', 'Polatli', 'Pursaklar', 'Golbasi', 'Cubuk', 'Beypazari', 'Kazan', 'Ayaş', 'Bala', 'Camlidere', 'Çubuk', 'Elvankent', 'Gudul', 'Haymana', 'Kalecik', 'Kizilcahamam', 'Nallihan', 'Sereflikochisar'], lat: 39.9334, lng: 32.8597 },
  { name: 'Antalya', districts: ['Muratpasa', 'Konyaalti', 'Kepez', 'Aksu', 'Dosemealti', 'Alanya', 'Manavgat', 'Serik', 'Kemer', 'Kas', 'Kumluca', 'Finike', 'Gazipasa', 'Elmalı', 'Gundogmus', 'Ibradi', 'Korkuteli', 'Akseki'], lat: 36.8969, lng: 30.7133 },
  { name: 'Artvin', districts: ['Merkez', 'Ardanuc', 'Arhavi', 'Borçka', 'Hopa', 'Murgul', 'Savsat', 'Yusufeli'], lat: 41.1828, lng: 41.8183 },
  { name: 'Aydın', districts: ['Efeler', 'Nazilli', 'Kusadasi', 'Didim', 'Soke', 'Germencik', 'Incirliova', 'Karpuzlu', 'Kocarli', 'Kösk', 'Sultanhisar', 'Yenipazar', 'Buharkent', 'Cine', 'Karacasu', 'Kuyucak'], lat: 37.8444, lng: 27.8458 },
  { name: 'Balıkesir', districts: ['Altieylul', 'Karesi', 'Bandirma', 'Bigadic', 'Burhaniye', 'Dursunbey', 'Edremit', 'Erdek', 'Gomec', 'Havran', 'Ivrindi', 'Kepsut', 'Manyas', 'Marmara', 'Savaltepe', 'Sindirgi', 'Susurluk', 'Ayvalik', 'Balikesir Merkez'], lat: 39.6484, lng: 27.8826 },
  { name: 'Bilecik', districts: ['Merkez', 'Bozuyuk', 'Golpazari', 'Inhisar', 'Osmaneli', 'Pazaryeri', 'Sogut', 'Yenipazar'], lat: 40.1506, lng: 29.9792 },
  { name: 'Bingöl', districts: ['Merkez', 'Adakli', 'Genc', 'Karlıova', 'Kiği', 'Solhan', 'Yayladere', 'Yedisu'], lat: 38.8854, lng: 40.4983 },
  { name: 'Bitlis', districts: ['Merkez', 'Adilcevaz', 'Ahlat', 'Gurpinar', 'Hizan', 'Mutki', 'Tatvan'], lat: 38.3938, lng: 42.1232 },
  { name: 'Bolu', districts: ['Merkez', 'Dortdivan', 'Gerede', 'Goynuk', 'Kibriscik', 'Mengen', 'Mudurnu', 'Seben', 'Yeniçağa'], lat: 40.7359, lng: 31.6061 },
  { name: 'Burdur', districts: ['Merkez', 'Aglasun', 'Altinyayla', 'Bucak', 'Cavdir', 'Celtikci', 'Golhisar', 'Karamanli', 'Kemer', 'Tefenni', 'Yesilova'], lat: 37.7205, lng: 30.2893 },
  { name: 'Bursa', districts: ['Osmangazi', 'Nilufer', 'Yildirim', 'Mudanya', 'Gemlik', 'Inegol', 'Kestel', 'Gursu', 'Orhangazi', 'Mustafakemalpasa', 'Buyukorhan', 'Harmancik', 'Iznik', 'Karacabey', 'Keles', 'Orhaneli'], lat: 40.1885, lng: 29.0610 },
  { name: 'Çanakkale', districts: ['Merkez', 'Ayvacik', 'Bayramic', 'Biga', 'Bozcaada', 'Can', 'Eceabat', 'Ezine', 'Gelibolu', 'Gokceada', 'Lapseki', 'Yenice'], lat: 40.1553, lng: 26.4142 },
  { name: 'Çankırı', districts: ['Merkez', 'Atkaracalar', 'Bayramoren', 'Cerkes', 'Eldivan', 'Ilgaz', 'Kizilirmak', 'Korgun', 'Kursunlu', 'Orta', 'Sahinkaya', 'Yaprakli'], lat: 40.6013, lng: 33.6134 },
  { name: 'Çorum', districts: ['Merkez', 'Alaca', 'Bayat', 'Bogaykoy', 'Dodurga', 'Iskilip', 'Kargi', 'Lacin', 'Mecitözü', 'Oguzlar', 'Ortakoy', 'Osmancik', 'Sungurlu', 'Ugurludag'], lat: 40.5506, lng: 34.9556 },
  { name: 'Denizli', districts: ['Merkezefendi', 'Pamukkale', 'Civril', 'Acipayam', 'Tavas', 'Buldan', 'Saraykoy', 'Honaz', 'Guney', 'Kale', 'Baklan', 'Babadag', 'Bekilli', 'Beyağaç', 'Bozkurt', 'Cameli', 'Cardak', 'Collesik', 'Serinhisar'], lat: 37.7765, lng: 29.0864 },
  { name: 'Diyarbakır', districts: ['Baglar', 'Kayapinar', 'Sur', 'Yenisehir', 'Ergani', 'Bismil', 'Silvan', 'Cermik', 'Dicle', 'Lice', 'Kulp', 'Hazro', 'Egil', 'Cin', 'Kocakoy', 'Hani', 'Cungus'], lat: 37.9144, lng: 40.2306 },
  { name: 'Edirne', districts: ['Merkez', 'Enez', 'Havsa', 'Ipsala', 'Kesan', 'Lalapasa', 'Meric', 'Suleoglu', 'Uzunkopru'], lat: 41.6818, lng: 26.5623 },
  { name: 'Elazığ', districts: ['Merkez', 'Agin', 'Alacakaya', 'Aricak', 'Baskil', 'Karakocan', 'Keban', 'Kovancilar', 'Maden', 'Palu', 'Sivrice'], lat: 38.6810, lng: 39.2264 },
  { name: 'Erzincan', districts: ['Merkez', 'Cayirli', 'Ilic', 'Kemah', 'Kemaliye', 'Otlukbeli', 'Refahiye', 'Tercan', 'Uzumlu'], lat: 39.7500, lng: 39.5000 },
  { name: 'Erzurum', districts: ['Yakutiye', 'Palandoken', 'Aziziye', 'Horasan', 'Oltu', 'Ispir', 'Askale', 'Hinis', 'Karayazi', 'Tekman', 'Aşkale', 'Cat', 'Karacoban', 'Narman', 'Olucak', 'Pazaryolu', 'Senkaya', 'Tortum', 'Uzundere'], lat: 39.9043, lng: 41.2679 },
  { name: 'Eskişehir', districts: ['Odunpazari', 'Tepebasi', 'Alpu', 'Beylikova', 'Cifteler', 'Han', 'Inonu', 'Mahmudiye', 'Mihalgazi', 'Mihaliccik', 'Saricakaya', 'Seyitgazi', 'Sivrihisar'], lat: 39.7767, lng: 30.5206 },
  { name: 'Gaziantep', districts: ['Sahinbey', 'Sehitkamil', 'Nizip', 'Islahiye', 'Nurdagi', 'Oguzeli', 'Araban', 'Yavuzeli', 'Karkamis'], lat: 37.0662, lng: 37.3833 },
  { name: 'Giresun', districts: ['Merkez', 'Alucra', 'Bulancak', 'Camoluk', 'Canakci', 'Dogankent', 'Espiye', 'Eynesil', 'Gorele', 'Gucegoze', 'Keşap', 'Piraziz', 'Seben', 'Sebinkarahisar', 'Tirebolu', 'Yaglidere'], lat: 40.9128, lng: 38.3895 },
  { name: 'Gümüşhane', districts: ['Merkez', 'Keles', 'Kurtun', 'Siran', 'Torul', 'Köse'], lat: 40.4386, lng: 39.4814 },
  { name: 'Hakkari', districts: ['Merkez', 'Cukurca', 'Semdinli', 'Yukari Cukurca', 'Yuksekova'], lat: 37.5744, lng: 43.7408 },
  { name: 'Hatay', districts: ['Antakya', 'Iskenderun', 'Defne', 'Dortyol', 'Erzin', 'Altınözü', 'Belen', 'Hassa', 'Kirikhan', 'Kumlu', 'Reyhanli', 'Samandag', 'Yayladagi', 'Arsuz', 'Payas'], lat: 36.2025, lng: 36.1606 },
  { name: 'Isparta', districts: ['Merkez', 'Aksu', 'Atabey', 'Egirdir', 'Gelendost', 'Gonen', 'Keciborlu', 'Senirkent', 'Sarkikaraagac', 'Sutculer', 'Uluborlu', 'Yalvac', 'Yenisarbademli'], lat: 37.7648, lng: 30.5566 },
  { name: 'Mersin', districts: ['Yenisehir', 'Mezitli', 'Toroslar', 'Akdeniz', 'Erdemli', 'Tarsus', 'Silifke', 'Anamur', 'Mut', 'Gulnar', 'Bozyazi', 'Aydincik', 'Camliyayla', 'Gülnar'], lat: 36.8121, lng: 34.6415 },
  { name: 'İstanbul', districts: ['Kadikoy', 'Besiktas', 'Uskudar', 'Fatih', 'Bakirkoy', 'Beyoglu', 'Sisli', 'Atasehir', 'Umraniye', 'Kartal', 'Pendik', 'Maltepe', 'Sariyer', 'Beykoz', 'Eyupsultan', 'Bagcilar', 'Bahcelievler', 'Esenyurt', 'Basaksehir', 'Avcilar', 'Sultangazi', 'Zeytinburnu', 'Gaziosmanpasa', 'Arnavutkoy', 'Buyukcekmece', 'Catalca', 'Cekmekoy', 'Esenler', 'Gungoren', 'Sultanbeyli', 'Sile', 'Silivri', 'Tuzla', 'Beylikduzu', 'Adalar', 'Kagithane', 'Kucukcekmece', 'Sancaktepe'], lat: 41.0082, lng: 28.9784 },
  { name: 'İzmir', districts: ['Konak', 'Bornova', 'Karsiyaka', 'Buca', 'Cigli', 'Bayrakli', 'Gaziemir', 'Narlidere', 'Balcova', 'Karabaglar', 'Menemen', 'Torbali', 'Odemis', 'Bergama', 'Kemalpasa', 'Tire', 'Urla', 'Cesme', 'Aliaga', 'Seferihisar', 'Beydağ', 'Dikili', 'Foca', 'Golcuk', 'Guzelyurt', 'Karaburun', 'Kinik', 'Kiraz', 'Menderes', 'Selcuk'], lat: 38.4237, lng: 27.1428 },
  { name: 'Kars', districts: ['Merkez', 'Akyaka', 'Arpaçay', 'Digor', 'Kagizman', 'Sarıkamış', 'Selim', 'Susuz'], lat: 40.6013, lng: 43.0975 },
  { name: 'Kastamonu', districts: ['Merkez', 'Abana', 'Aglı', 'Araç', 'Azdavay', 'Bozkurt', 'Cide', 'Çatalzeytin', 'Daday', 'Devrekani', 'Doganyurt', 'Hanonu', 'Ihsangazi', 'Inebolu', 'Kure', 'Pinarbasi', 'Pommukova', 'Seydiler', 'Senpazar', 'Taskopru', 'Tosya'], lat: 41.3887, lng: 33.7827 },
  { name: 'Kayseri', districts: ['Melikgazi', 'Kocasinan', 'Talas', 'Hacılar', 'Incesu', 'Develi', 'Bunyan', 'Yahyali', 'Tomarza', 'Akkisla', 'Bünyan', 'Felahiye', 'Ozvatan', 'Pınarbaşı', 'Sarioglan', 'Sarız'], lat: 38.7312, lng: 35.4787 },
  { name: 'Kırklareli', districts: ['Merkez', 'Babaeski', 'Demirkoy', 'Kirklareli', 'Luleburgaz', 'Pehlivankoy', 'Pinarhisar', 'Vize'], lat: 41.7333, lng: 27.2167 },
  { name: 'Kırşehir', districts: ['Merkez', 'Akçakent', 'Akpinar', 'Boztepe', 'Çiçekdağı', 'Kaman', 'Mucur'], lat: 39.1425, lng: 34.1600 },
  { name: 'Kocaeli', districts: ['Izmit', 'Gebze', 'Darica', 'Golcuk', 'Kandira', 'Karamursel', 'Kartepe', 'Korfez', 'Basiskele', 'Cayirova', 'Derince', 'Dilovasi'], lat: 40.8533, lng: 29.8815 },
  { name: 'Konya', districts: ['Meram', 'Selcuklu', 'Karatay', 'Eregli', 'Aksehir', 'Beysehir', 'Seydisehir', 'Cihanbeyli', 'Kulu', 'Ilgin', 'Akoren', 'Altinekin', 'Bozkir', 'Cumra', 'Derbent', 'Derebucak', 'Doganhisar', 'Emirgazi', 'Guneysınır', 'Hadim', 'Halkapinar', 'Hüyük', 'Kadinhani', 'Karapinar', 'Sarayonu', 'Taskent', 'Tuzlukcu', 'Yalihüyük'], lat: 37.8746, lng: 32.4932 },
  { name: 'Kütahya', districts: ['Merkez', 'Altintas', 'Aslanapa', 'Cavdarhisar', 'Domanic', 'Dumlupinar', 'Emet', 'Gediz', 'Hisarcik', 'Pazarlar', 'Saphane', 'Simav', 'Tavsanli'], lat: 39.4167, lng: 29.9833 },
  { name: 'Malatya', districts: ['Battalgazi', 'Yesilyurt', 'Akcadag', 'Darende', 'Dogansehir', 'Hekimhan', 'Puturge', 'Yazihan', 'Arguvan', 'Arapgir', 'Kuluncak', 'Poturge'], lat: 38.3554, lng: 38.3096 },
  { name: 'Manisa', districts: ['Yunusemre', 'Sehzadeler', 'Akhisar', 'Turgutlu', 'Salihli', 'Alasehir', 'Soma', 'Saruhanli', 'Demirci', 'Kula', 'Golmarmara', 'Gordes', 'Kirkagac', 'Sarigol', 'Ahmetli', 'Koprubasi', 'Selendi'], lat: 38.6191, lng: 27.4289 },
  { name: 'Kahramanmaraş', districts: ['Dulkadiroğlu', 'Onikişubat', 'Afsin', 'Andirin', 'Caglayancerit', 'Ekinozu', 'Elbistan', 'Göksun', 'Nurhak', 'Pazarcik', 'Turkoglu'], lat: 37.5858, lng: 36.9371 },
  { name: 'Mardin', districts: ['Artuklu', 'Dargeçit', 'Derik', 'Kiziltepe', 'Mazidagi', 'Midyat', 'Nusaybin', 'Omerli', 'Savur', 'Yesilyurt'], lat: 37.3212, lng: 40.7245 },
  { name: 'Muğla', districts: ['Menteşe', 'Bodrum', 'Dalaman', 'Datca', 'Fethiye', 'Kavaklidere', 'Koycegiz', 'Marmaris', 'Milas', 'Ortaca', 'Seydikemer', 'Ula', 'Yatagan'], lat: 37.2153, lng: 28.3636 },
  { name: 'Muş', districts: ['Merkez', 'Bulanik', 'Hasköy', 'Korkut', 'Malazgirt', 'Varto'], lat: 38.7462, lng: 41.5066 },
  { name: 'Nevşehir', districts: ['Merkez', 'Acigol', 'Avanos', 'Derinkuyu', 'Gülşehir', 'Hacibektaş', 'Kozakli', 'Urgup'], lat: 38.6939, lng: 34.6857 },
  { name: 'Niğde', districts: ['Merkez', 'Altunhisar', 'Bor', 'Camardi', 'Çiftlik', 'Ulukışla'], lat: 37.9667, lng: 34.6833 },
  { name: 'Ordu', districts: ['Altinordu', 'Akkus', 'Aybasti', 'Camaş', 'Çatalpınar', 'Çaybaşı', 'Fatsa', 'Golkoy', 'Gurgentepe', 'Ikizce', 'Kabaduz', 'Kabataş', 'Korgan', 'Kumru', 'Mesudiye', 'Perşembe', 'Ulubey', 'Unye'], lat: 40.9862, lng: 37.8797 },
  { name: 'Rize', districts: ['Merkez', 'Ardeşen', 'Çamlıhemşin', 'Çayeli', 'Fındıklı', 'Güneysu', 'Hemşin', 'İkizdere', 'İyidere', 'Kalkandere', 'Pazar'], lat: 41.0201, lng: 40.5234 },
  { name: 'Sakarya', districts: ['Adapazari', 'Serdivan', 'Erenler', 'Arifiye', 'Hendek', 'Akyazi', 'Geyve', 'Sapanca', 'Kaynarca', 'Ferizli', 'Karasu', 'Sogutlu', 'Pamukova', 'Tarakli', 'Karapurçek'], lat: 40.6940, lng: 30.4358 },
  { name: 'Samsun', districts: ['Ilkadim', 'Atakum', 'Canik', 'Tekkekkoy', 'Bafra', 'Carsamba', 'Terme', 'Vezirkopru', 'Havza', 'Kavak', '19 Mayis', 'Alaçam', 'Asarcık', 'Ayvacık', 'Ladik', 'Ondokuzmayis', 'Salipazari', 'Yakakent'], lat: 41.2867, lng: 36.3300 },
  { name: 'Siirt', districts: ['Merkez', 'Aydınlar', 'Baykan', 'Eruh', 'Kurtalan', 'Pervari', 'Sirvan', 'Tillo'], lat: 37.9333, lng: 41.9500 },
  { name: 'Sinop', districts: ['Merkez', 'Ayancik', 'Boyabat', 'Dikmen', 'Durağan', 'Erfelek', 'Gerze', 'Saraydüzü', 'Türkeli'], lat: 42.0231, lng: 35.1531 },
  { name: 'Sivas', districts: ['Merkez', 'Akincilar', 'Altinyayla', 'Divrigi', 'Doğanşar', 'Gemerek', 'Getinkaya', 'Golova', 'Gurun', 'Hafik', 'Imranli', 'Kangal', 'Koyulhisar', 'Pınarbaşı', 'Sarkisla', 'Suşehri', 'Ulas', 'Yildizeli', 'Zara'], lat: 39.7477, lng: 37.0179 },
  { name: 'Tekirdağ', districts: ['Merkez', 'Caorlu', 'Cerkezkoy', 'Hayrabolu', 'Kapikule', 'Malkara', 'Marmara Ereğlisi', 'Muratlı', 'Saray', 'Şarköy', 'Suleymanpasa'], lat: 40.9833, lng: 27.5167 },
  { name: 'Tokat', districts: ['Merkez', 'Almus', 'Artova', 'Basciftlik', 'Erbaa', 'Niksar', 'Pazar', 'Resadiye', 'Sulusaray', 'Turhal', 'Yesilyurt', 'Zile'], lat: 40.3167, lng: 36.5500 },
  { name: 'Trabzon', districts: ['Ortahisar', 'Akcaabat', 'Arakli', 'Of', 'Yomra', 'Surmene', 'Macka', 'Vakfikebir', 'Besikduzu', 'Caykara', 'Arsin', 'Çarşıbaşı', 'Dernekpazari', 'Duzkoy', 'Hayrat', 'Koprubasi', 'Pelitli', 'Tonya'], lat: 41.0027, lng: 39.7168 },
  { name: 'Tunceli', districts: ['Merkez', 'Çemişgezek', 'Hozat', 'Mazgirt', 'Nazmiye', 'Ovacık', 'Pertek', 'Pülümür'], lat: 39.1079, lng: 39.5401 },
  { name: 'Şanlıurfa', districts: ['Haliliye', 'Eyyubiye', 'Karakopru', 'Suruc', 'Viransehir', 'Siverek', 'Akcakale', 'Bozova', 'Hilvan', 'Birecik', 'Ceylanpinar', 'Halfeti', 'Harran'], lat: 37.1591, lng: 38.7969 },
  { name: 'Uşak', districts: ['Merkez', 'Banaz', 'Esme', 'Karahalli', 'Sivaslı', 'Ulubey'], lat: 38.6823, lng: 29.4082 },
  { name: 'Van', districts: ['Ipekyolu', 'Tusba', 'Edremit', 'Baskale', 'Caldiran', 'Çatak', 'Ercis', 'Gevas', 'Gurpinar', 'Muradiye', 'Özalp', 'Saray'], lat: 38.4891, lng: 43.4089 },
  { name: 'Yozgat', districts: ['Merkez', 'Akdagmadeni', 'Aydincik', 'Bogazliyan', 'Çandır', 'Çayıralan', 'Çekerek', 'Kadisehri', 'Saraykent', 'Sarıkaya', 'Sefaatli', 'Sorgun', 'Yerkoy'], lat: 39.8181, lng: 34.8147 },
  { name: 'Zonguldak', districts: ['Merkez', 'Alapli', 'Caycuma', 'Devrek', 'Eregli', 'Gokcebey', 'Kilimli', 'Kozlu'], lat: 41.4564, lng: 31.7987 },
  { name: 'Aksaray', districts: ['Merkez', 'Agaçören', 'Eskil', 'Gülağaç', 'Güzelyurt', 'Ortaköy', 'Sarıyahşi'], lat: 38.3687, lng: 34.0370 },
  { name: 'Bayburt', districts: ['Merkez', 'Aydıntepe', 'Demirözü'], lat: 40.2552, lng: 40.2249 },
  { name: 'Karaman', districts: ['Merkez', 'Ayrancı', 'Başyayla', 'Ermenek', 'Kazımkarabekir', 'Sarıveliler'], lat: 37.1759, lng: 33.2287 },
  { name: 'Kırıkkale', districts: ['Merkez', 'Bahşili', 'Balışeyh', 'Çelebi', 'Delice', 'Karakeçili', 'Keskin', 'Sulakyurt', 'Yahşihan'], lat: 39.8468, lng: 33.5153 },
  { name: 'Batman', districts: ['Merkez', 'Beşiri', 'Gercüş', 'Hasankeyf', 'Kozluk', 'Sason'], lat: 37.8812, lng: 41.1351 },
  { name: 'Şırnak', districts: ['Merkez', 'Beytüşşebap', 'Cizre', 'Güçlükonak', 'İdil', 'Silopi', 'Uludere'], lat: 37.5164, lng: 42.4611 },
  { name: 'Bartın', districts: ['Merkez', 'Amasra', 'Kurucaşile', 'Ulus'], lat: 41.6344, lng: 32.3375 },
  { name: 'Ardahan', districts: ['Merkez', 'Çıldır', 'Damal', 'Göle', 'Hanak', 'Posof'], lat: 41.1105, lng: 42.7022 },
  { name: 'Iğdır', districts: ['Merkez', 'Aralık', 'Karakoyunlu', 'Tuzluca'], lat: 39.9167, lng: 44.0333 },
  { name: 'Yalova', districts: ['Merkez', 'Altınova', 'Armutlu', 'Çınarcık', 'Çiftlikköy', 'Termal'], lat: 40.6500, lng: 29.2667 },
  { name: 'Karabük', districts: ['Merkez', 'Eflani', 'Eskipazar', 'Ovacık', 'Safranbolu', 'Yenice'], lat: 41.2061, lng: 32.6204 },
  { name: 'Kilis', districts: ['Merkez', 'Elbeyli', 'Musabeyli', 'Polateli'], lat: 36.7184, lng: 37.1212 },
  { name: 'Osmaniye', districts: ['Merkez', 'Bahçe', 'Düziçi', 'Hasanbeyli', 'Kadirli', 'Sumbas', 'Toprakkale'], lat: 37.0742, lng: 36.2461 },
  { name: 'Düzce', districts: ['Merkez', 'Akçakoca', 'Cumayeri', 'Çilimli', 'Gölyaka', 'Gümüşova', 'Kaynaşlı', 'Yığılca'], lat: 40.8438, lng: 31.1565 },
];

export function findNearestCity(lat: number, lng: number): string {
  let minDist = Infinity;
  let nearest = turkishCities[0].name;
  for (const city of turkishCities) {
    const dLat = city.lat - lat;
    const dLng = city.lng - lng;
    const dist = dLat * dLat + dLng * dLng;
    if (dist < minDist) {
      minDist = dist;
      nearest = city.name;
    }
  }
  return nearest;
}
