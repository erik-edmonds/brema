"""Dog names that are common in each country (by sex), and real cities for the bios.

The indexed countries have their own lists. The modeled countries mostly share
one list per language (LANG_NAMES), so neighbours speaking the same language
name their dogs alike."""

NAMES = {
    "Australia": {
        "m": ["Banjo", "Ned", "Digger", "Rusty", "Bundy", "Jack", "Ollie", "Koda", "Archie", "Max"],
        "f": ["Matilda", "Pip", "Tilly", "Ruby", "Millie", "Coco", "Rosie", "Sasha", "Bonnie", "Molly"],
    },
    "Brazil": {
        "m": ["Caramelo", "Thor", "Bidu", "Tobias", "Faísca", "Bolinha", "Fumaça", "Pingo", "Bob",
              "Rex", "Duque", "Zeca", "Totó", "Marley"],
        "f": ["Pipoca", "Paçoca", "Mel", "Pretinha", "Amora", "Nina", "Luna", "Princesa", "Lili",
              "Belinha", "Cacau", "Jade", "Mia", "Kiara"],
    },
    "Canada": {
        "m": ["Moose", "Timber", "Hudson", "Bear", "Finn", "Remi", "Tucker", "Birch", "Kona"],
        "f": ["Maple", "Juno", "Willow", "Nova", "Ellie", "Luna", "Poutine", "Daisy", "Hazel"],
    },
    "China": {
        "m": ["Wangcai", "Dahuang", "Xiaohei", "Laifu", "Huzi", "Pangpang", "Mantou", "Doudou",
              "Qiuqiu", "Heihu", "Ahuang", "Shitou"],
        "f": ["Huahua", "Lele", "Nini", "Xiaobai", "Tuanzi", "Niuniu", "Meimei", "Tiantian",
              "Guoguo", "Yuanyuan", "Xixi", "Beibei"],
    },
    "France": {
        "m": ["Filou", "Rox", "Ulysse", "Gribouille", "Caramel", "Oscar", "Rocky", "Loustic", "Pacha", "Hercule"],
        "f": ["Pistache", "Biscotte", "Nala", "Lilou", "Praline", "Noisette", "Vanille", "Pupuce", "Prune", "Câline"],
    },
    "Germany": {
        "m": ["Bello", "Lumpi", "Struppi", "Bruno", "Kalle", "Balu", "Wuschel", "Hasso", "Anton", "Rudi"],
        "f": ["Frieda", "Paula", "Emma", "Mia", "Lotte", "Ella", "Wilma", "Kira"],
    },
    "Greece": {
        "m": ["Mavros", "Arapis", "Kanellos", "Loukoumas", "Bobos", "Zeus", "Spiros", "Rex", "Aris", "Ziggy"],
        "f": ["Lola", "Fifi", "Kira", "Melina", "Athena", "Bella", "Asproula", "Nefeli", "Lulu"],
    },
    "India": {
        "m": ["Moti", "Sheru", "Tommy", "Kalu", "Bhura", "Raja", "Chotu", "Laddoo", "Golu", "Simba",
              "Bruno", "Jimmy", "Badal", "Chikoo", "Tiger", "Rocky"],
        "f": ["Rani", "Kaali", "Bijli", "Gauri", "Chinki", "Laali", "Rosy", "Sweety", "Pinky",
              "Chutki", "Lily", "Dolly"],
    },
    "Indonesia": {
        "m": ["Belang", "Kopi", "Bobi", "Bleki", "Gembul", "Doni", "Ciko", "Ucok", "Bimo", "Bento", "Coklat"],
        "f": ["Molly", "Kiki", "Putih", "Sasa", "Manis", "Lulu", "Mimi", "Cici", "Melati", "Bunga"],
    },
    "Japan": {
        "m": ["Pochi", "Hachi", "Shiro", "Kuro", "Maru", "Kotaro", "Riku", "Taro", "Gonta", "Sora"],
        "f": ["Momo", "Coco", "Hana", "Kinako", "Mugi", "Azuki", "Sakura", "Yuki", "Choco", "Nana"],
    },
    "Lithuania": {
        "m": ["Brisius", "Sargis", "Rudis", "Margis", "Kudlius", "Meškis", "Reksas", "Šarikas"],
        "f": ["Bitė", "Taška", "Pupa", "Žvaigždė", "Lapė", "Ūla", "Bela"],
    },
    "Mexico": {
        "m": ["Firulais", "Canelo", "Manchas", "Negrito", "Paco", "Frijol", "Pirata", "Tamal",
              "Chato", "Solovino", "Pancho", "Rufo"],
        "f": ["Chispa", "Güera", "Lupita", "Chiquita", "Nube", "Canela", "Pelusa", "Morena",
              "Luna", "Princesa", "Dulce", "Chula"],
    },
    "New Zealand": {
        "m": ["Kauri", "Ned", "Tama", "Moss", "Mac", "Bob", "Rata"],
        "f": ["Pip", "Flo", "Kiwi", "Bonnie", "Tui", "Jess", "Nell", "Aroha"],
    },
    "Philippines": {
        "m": ["Bantay", "Tagpi", "Brownie", "Choco", "Blacky", "Bogart", "Bruno", "Lucky", "Tisoy",
              "Pogi", "Whitey", "Bunso"],
        "f": ["Princess", "Ube", "Mochi", "Kisses", "Ganda", "Lucy", "Bebang", "Bunny", "Daisy", "Sky"],
    },
    "Poland": {
        "m": ["Burek", "Azor", "Łatek", "Fafik", "Tofik", "Bryś", "Pimpek", "Dropsik", "Kajtek"],
        "f": ["Kropka", "Pusia", "Saba", "Misia", "Kluska", "Figa", "Sonia", "Lola", "Fiona"],
    },
    "South Africa": {
        "m": ["Rusty", "Simba", "Lucky", "Mpho", "Jakkals", "Tjokkie", "Bliksem", "Sipho", "Duma", "Shumba"],
        "f": ["Bokkie", "Zola", "Thandi", "Lerato", "Naledi", "Bella", "Lulu", "Nandi", "Daisy"],
    },
    "Thailand": {
        "m": ["Khao", "Dam", "Somtam", "Moo Ping", "Lucky", "Som", "Kanom"],
        "f": ["Mali", "Nam Tan", "Taeng Mo", "Khao Niao", "Mamuang", "Fah", "Ploy"],
    },
    "Turkey": {
        "m": ["Karabaş", "Çomar", "Paşa", "Zeytin", "Pamuk", "Fındık", "Tarçın", "Duman", "Kömür",
              "Badem", "Aslan"],
        "f": ["Kontes", "Boncuk", "Lokum", "Sarıkız", "Prenses", "Bal", "Minnoş", "Çiçek"],
    },
    "United Kingdom": {
        "m": ["Alfie", "Archie", "Teddy", "Monty", "Rolo", "Hector", "Biscuit", "Barney", "Rufus", "Murphy"],
        "f": ["Poppy", "Bonnie", "Mabel", "Nell", "Dotty", "Bramble", "Rosie", "Tilly", "Maisie", "Hattie"],
    },
    "United States": {
        "m": ["Max", "Rocky", "Charlie", "Cooper", "Buddy", "Murphy", "Toby", "Bear", "Duke",
              "Scout", "Hank", "Tucker", "Bentley", "Zeus", "Diesel"],
        "f": ["Luna", "Bella", "Daisy", "Molly", "Lucy", "Sadie", "Rosie", "Penny", "Ruby",
              "Pepper", "Winnie", "Olive", "Bailey", "Nala", "Chloe", "Roxy"],
    },
}

CITIES = {
    "Australia": ["Sydney", "Melbourne", "Brisbane", "Perth", "Adelaide", "Darwin", "Hobart"],
    "Brazil": ["São Paulo", "Rio de Janeiro", "Salvador", "Fortaleza", "Recife", "Belém", "Manaus"],
    "Canada": ["Winnipeg", "Edmonton", "Thunder Bay", "Iqaluit", "Saskatoon", "Montreal", "Regina"],
    "China": ["Chengdu", "Guangzhou", "Wuhan", "Kunming", "Xi'an", "Harbin", "Nanning"],
    "France": ["Marseille", "Lyon", "Toulouse", "Lille", "Nantes", "Montpellier", "Bordeaux"],
    "Germany": ["Berlin", "Hamburg", "Leipzig", "Cologne", "Dresden", "Dortmund", "Munich"],
    "Greece": ["Athens", "Thessaloniki", "Patras", "Heraklion", "Larissa", "Volos", "Chania"],
    "India": ["Mumbai", "Bengaluru", "Jaipur", "Kolkata", "Chennai", "Lucknow", "Pune", "Delhi"],
    "Indonesia": ["Jakarta", "Denpasar", "Surabaya", "Medan", "Yogyakarta", "Makassar", "Bandung"],
    "Japan": ["Osaka", "Fukuoka", "Sapporo", "Nagoya", "Hiroshima", "Kobe", "Sendai"],
    "Lithuania": ["Vilnius", "Kaunas", "Klaipėda", "Šiauliai", "Panevėžys", "Alytus"],
    "Mexico": ["Mexico City", "Guadalajara", "Puebla", "Oaxaca", "Mérida", "Tijuana", "León"],
    "New Zealand": ["Auckland", "Hamilton", "Rotorua", "Whanganui", "Christchurch", "Napier"],
    "Philippines": ["Manila", "Cebu City", "Davao", "Quezon City", "Iloilo", "Baguio", "Bacolod"],
    "Poland": ["Warsaw", "Kraków", "Łódź", "Wrocław", "Poznań", "Lublin", "Gdańsk"],
    "South Africa": ["Johannesburg", "Durban", "Cape Town", "Gqeberha", "Pretoria", "Polokwane"],
    "Thailand": ["Bangkok", "Chiang Mai", "Phuket", "Khon Kaen", "Pattaya", "Hat Yai", "Udon Thani"],
    "Turkey": ["Istanbul", "Ankara", "Izmir", "Antalya", "Bursa", "Konya", "Trabzon"],
    "United Kingdom": ["Manchester", "Glasgow", "Birmingham", "Leeds", "Cardiff", "Belfast", "Bristol"],
    "United States": ["Houston", "Memphis", "Los Angeles", "Detroit", "Phoenix", "Atlanta",
                      "San Antonio", "Tulsa"],
}


# --- modeled countries --------------------------------------------------------

LANG_NAMES = {
    "es": {
        "m": ["Firulais", "Negro", "Toby", "Rocco", "Manchas", "Pancho", "Coco", "Tito",
              "Simón", "Chocolate", "Bruno", "Panchito", "Rayo", "Lobo"],
        "f": ["Lola", "Negra", "Canela", "Chispa", "Mora", "Pelusa", "Nina", "Princesa",
              "Luna", "Kira", "Muñeca", "Flaca", "Pecas", "Reina"],
    },
    "pt": {
        "m": ["Bobi", "Tobias", "Rex", "Leão", "Kiko", "Faísca", "Pingo", "Bolt"],
        "f": ["Lua", "Pipoca", "Bolinha", "Nina", "Mel", "Kika", "Estrela", "Pretinha"],
    },
    "en": {
        "m": ["Rex", "Bruno", "Blackie", "Brownie", "Spotty", "Rocky", "Lucky", "Duke", "Simba"],
        "f": ["Lady", "Princess", "Brownie", "Daisy", "Bella", "Lucy", "Snowy", "Sheba"],
    },
    "nl": {
        "m": ["Boris", "Bobby", "Rakker", "Max", "Bram", "Joep", "Rex"],
        "f": ["Fleur", "Saar", "Bella", "Noor", "Lotje", "Dribbel", "Pien"],
    },
    "ar": {
        "m": ["Antar", "Fahd", "Nemr", "Simsim", "Rex", "Lucky", "Rocky", "Bondo", "Assad"],
        "f": ["Mishmish", "Asal", "Lulu", "Fofa", "Zizi", "Nunu", "Loza", "Yasmina"],
    },
    "ar_fr": {
        "m": ["Rex", "Simba", "Oscar", "Antar", "Kiko", "Rocky", "Filou", "Sahbi", "Zorro"],
        "f": ["Lola", "Mimi", "Nala", "Laika", "Bella", "Rosa", "Mishmish", "Perla"],
    },
    "fr_mg": {
        "m": ["Médor", "Filou", "Rex", "Tsara", "Max", "Bobby", "Rakoto"],
        "f": ["Mimi", "Belle", "Lola", "Fifi", "Soa", "Nala", "Perle"],
    },
    "ru": {
        "m": ["Sharik", "Tuzik", "Bobik", "Druzhok", "Barbos", "Polkan", "Mukhtar", "Rex",
              "Bim", "Ryzhik", "Dik", "Bayan"],
        "f": ["Zhuchka", "Belka", "Strelka", "Naida", "Laika", "Dina", "Kashtanka", "Alma",
              "Nochka", "Pushinka", "Lada"],
    },
    "uk": {
        "m": ["Sirko", "Barbos", "Bim", "Patron", "Tuzik", "Rudyi", "Bublyk", "Dzhek"],
        "f": ["Laika", "Zhuzha", "Bulka", "Lada", "Dina", "Mavka", "Alma", "Kvitka"],
    },
    "ro": {
        "m": ["Azor", "Grivei", "Lăbuș", "Rex", "Bobiță", "Bruno", "Cuțu", "Max", "Negruț"],
        "f": ["Laika", "Bella", "Lola", "Ursa", "Tara", "Dora", "Zara", "Pufi"],
    },
    "bg": {
        "m": ["Sharo", "Balkan", "Mecho", "Bobi", "Rex", "Karo", "Bimbo"],
        "f": ["Bella", "Lisa", "Zara", "Mimi", "Dzhina", "Rumi", "Lora"],
    },
    "sh": {  # Serbo-Croatian: Serbia, Croatia, Bosnia, Montenegro
        "m": ["Žućo", "Šarko", "Garo", "Medo", "Rex", "Bobi", "Džeki", "Lucky", "Kiki"],
        "f": ["Lesi", "Bela", "Mrvica", "Lola", "Luna", "Zara", "Mica", "Tara"],
    },
    "mk": {
        "m": ["Sharko", "Rex", "Bobi", "Mecho", "Džeki", "Leo"],
        "f": ["Bela", "Lesi", "Luna", "Lola", "Bubi", "Zara"],
    },
    "sq": {
        "m": ["Leo", "Bobi", "Rex", "Max", "Murro", "Çupi"],
        "f": ["Bella", "Luna", "Lola", "Mira", "Kiki", "Zara"],
    },
    "cs": {
        "m": ["Alík", "Punťa", "Rex", "Ben", "Bobík", "Max", "Dunčo", "Bruno"],
        "f": ["Bára", "Bella", "Lajka", "Žofka", "Ája", "Cindy", "Bonnie"],
    },
    "hu": {
        "m": ["Bodri", "Burkus", "Bundás", "Pamacs", "Rex", "Bogyó", "Füles", "Morzsi"],
        "f": ["Morzsa", "Csöpi", "Füge", "Szuszi", "Mazsola", "Bella", "Pötyi"],
    },
    "sl": {
        "m": ["Piki", "Rex", "Max", "Bobi", "Floki", "Aron"],
        "f": ["Luna", "Bela", "Lola", "Pika", "Tara", "Nika"],
    },
    "et": {
        "m": ["Muki", "Pontu", "Muri", "Reks", "Kutsu", "Tommi"],
        "f": ["Liisu", "Mona", "Lotte", "Bella", "Mia", "Kiki"],
    },
    "lv": {
        "m": ["Rekss", "Duksis", "Džeks", "Bobis", "Reksis", "Tobis"],
        "f": ["Lote", "Mona", "Bella", "Laima", "Džesija", "Ronja"],
    },
    "vi": {
        "m": ["Mực", "Vàng", "Đốm", "Lu", "Bin", "Ki", "Tôm", "Khoai", "Mít"],
        "f": ["Bông", "Mi", "Na", "Su", "Xù", "Bơ", "Mây", "Lu"],
    },
    "lo": {
        "m": ["Dam", "Daeng", "Khao", "Lucky", "Boy", "Noy"],
        "f": ["Noi", "Mali", "Fon", "Dao", "Mimi", "Lucky"],
    },
    "km": {
        "m": ["Khmao", "Lucky", "Toto", "Tiger", "Boy", "Kiki"],
        "f": ["Mimi", "Lily", "Nana", "Srey", "Sar", "Daisy"],
    },
    "my": {
        "m": ["Ah Phyu", "Ah Ni", "Ah Wa", "Lucky", "Tiger", "Bobby"],
        "f": ["Mimi", "Lily", "Snow", "Daisy", "Pyone", "Ah Phyu"],
    },
    "ms": {
        "m": ["Lucky", "Bobby", "Brownie", "Blackie", "Tompok", "Comot", "Hitam"],
        "f": ["Comel", "Manja", "Lucy", "Snowy", "Coco", "Putih", "Mimi"],
    },
    "sg": {
        "m": ["Lucky", "Kopi", "Milo", "Max", "Bobby", "Ah Boy", "Teh"],
        "f": ["Coco", "Mochi", "Kaya", "Lucy", "Ah Girl", "Muffin", "Snowy"],
    },
    "tet": {
        "m": ["Bobi", "Rex", "Lucky", "Tigre", "Mau", "Lafaek"],
        "f": ["Linda", "Nina", "Mimi", "Lua", "Bela", "Flor"],
    },
}

LANG_OF = {
    "Argentina": "es", "Bolivia": "es", "Chile": "es", "Colombia": "es", "Ecuador": "es",
    "Paraguay": "es", "Peru": "es", "Uruguay": "es", "Venezuela": "es",
    "Guyana": "en", "Suriname": "nl",
    "Egypt": "ar", "Libya": "ar", "Sudan": "ar",
    "Algeria": "ar_fr", "Morocco": "ar_fr", "Tunisia": "ar_fr",
    "Angola": "pt", "Mozambique": "pt", "Madagascar": "fr_mg",
    "Botswana": "en", "Eswatini": "en", "Lesotho": "en", "Malawi": "en", "Namibia": "en",
    "Zambia": "en", "Zimbabwe": "en",
    "Russia": "ru", "Belarus": "ru", "Ukraine": "uk", "Romania": "ro", "Moldova": "ro",
    "Bulgaria": "bg", "Serbia": "sh", "Croatia": "sh", "Bosnia and Herzegovina": "sh",
    "Montenegro": "sh", "North Macedonia": "mk", "Albania": "sq", "Kosovo": "sq",
    "Czechia": "cs", "Slovakia": "cs", "Hungary": "hu", "Slovenia": "sl", "Estonia": "et",
    "Latvia": "lv",
    "Vietnam": "vi", "Laos": "lo", "Cambodia": "km", "Myanmar": "my", "Malaysia": "ms",
    "Brunei": "ms", "Singapore": "sg", "Timor-Leste": "tet",
}

NAMES.update({c: LANG_NAMES[l] for c, l in LANG_OF.items()})

CITIES.update({
    "Argentina": ["Buenos Aires", "Córdoba", "Rosario", "Mendoza", "La Plata", "Mar del Plata", "Tucumán"],
    "Bolivia": ["La Paz", "El Alto", "Santa Cruz", "Cochabamba", "Sucre", "Oruro"],
    "Chile": ["Santiago", "Valparaíso", "Concepción", "Antofagasta", "Temuco", "La Serena"],
    "Colombia": ["Bogotá", "Medellín", "Cali", "Barranquilla", "Cartagena", "Bucaramanga"],
    "Ecuador": ["Quito", "Guayaquil", "Cuenca", "Ambato", "Manta"],
    "Guyana": ["Georgetown", "Linden", "New Amsterdam", "Bartica"],
    "Paraguay": ["Asunción", "Ciudad del Este", "Encarnación", "San Lorenzo", "Luque"],
    "Peru": ["Lima", "Arequipa", "Trujillo", "Cusco", "Chiclayo", "Piura", "Iquitos"],
    "Suriname": ["Paramaribo", "Lelydorp", "Nieuw Nickerie", "Moengo"],
    "Uruguay": ["Montevideo", "Salto", "Paysandú", "Maldonado", "Rivera"],
    "Venezuela": ["Caracas", "Maracaibo", "Valencia", "Barquisimeto", "Mérida", "Maracay"],
    "Algeria": ["Algiers", "Oran", "Constantine", "Annaba", "Blida", "Sétif"],
    "Egypt": ["Cairo", "Alexandria", "Giza", "Luxor", "Aswan", "Port Said", "Mansoura"],
    "Libya": ["Tripoli", "Benghazi", "Misrata", "Sabha", "Zawiya"],
    "Morocco": ["Casablanca", "Marrakesh", "Fes", "Rabat", "Tangier", "Agadir", "Meknes"],
    "Sudan": ["Khartoum", "Omdurman", "Port Sudan", "Kassala", "Wad Madani"],
    "Tunisia": ["Tunis", "Sfax", "Sousse", "Kairouan", "Bizerte", "Gabès"],
    "Angola": ["Luanda", "Huambo", "Lobito", "Benguela", "Lubango"],
    "Botswana": ["Gaborone", "Francistown", "Maun", "Molepolole", "Serowe"],
    "Eswatini": ["Mbabane", "Manzini", "Lobamba", "Siteki"],
    "Lesotho": ["Maseru", "Teyateyaneng", "Mafeteng", "Leribe"],
    "Madagascar": ["Antananarivo", "Toamasina", "Antsirabe", "Mahajanga", "Fianarantsoa", "Toliara"],
    "Malawi": ["Lilongwe", "Blantyre", "Mzuzu", "Zomba"],
    "Mozambique": ["Maputo", "Matola", "Beira", "Nampula", "Quelimane", "Tete"],
    "Namibia": ["Windhoek", "Walvis Bay", "Swakopmund", "Rundu", "Oshakati"],
    "Zambia": ["Lusaka", "Ndola", "Kitwe", "Livingstone", "Kabwe"],
    "Zimbabwe": ["Harare", "Bulawayo", "Mutare", "Gweru", "Masvingo"],
    "Albania": ["Tirana", "Durrës", "Vlorë", "Shkodër", "Elbasan"],
    "Belarus": ["Minsk", "Gomel", "Mogilev", "Vitebsk", "Grodno", "Brest"],
    "Bosnia and Herzegovina": ["Sarajevo", "Banja Luka", "Tuzla", "Zenica", "Mostar"],
    "Bulgaria": ["Sofia", "Plovdiv", "Varna", "Burgas", "Ruse"],
    "Croatia": ["Zagreb", "Split", "Rijeka", "Osijek", "Zadar"],
    "Czechia": ["Prague", "Brno", "Ostrava", "Plzeň", "Olomouc"],
    "Estonia": ["Tallinn", "Tartu", "Narva", "Pärnu"],
    "Hungary": ["Budapest", "Debrecen", "Szeged", "Miskolc", "Pécs"],
    "Kosovo": ["Pristina", "Prizren", "Peja", "Gjakova", "Mitrovica"],
    "Latvia": ["Riga", "Daugavpils", "Liepāja", "Jelgava"],
    "Moldova": ["Chișinău", "Bălți", "Cahul", "Ungheni"],
    "Montenegro": ["Podgorica", "Nikšić", "Bar", "Herceg Novi", "Budva"],
    "North Macedonia": ["Skopje", "Bitola", "Kumanovo", "Ohrid", "Tetovo"],
    "Romania": ["Bucharest", "Cluj-Napoca", "Timișoara", "Iași", "Constanța", "Brașov", "Craiova"],
    "Russia": ["Moscow", "Saint Petersburg", "Novosibirsk", "Yekaterinburg", "Kazan",
               "Nizhny Novgorod", "Samara", "Omsk"],
    "Serbia": ["Belgrade", "Novi Sad", "Niš", "Kragujevac", "Subotica"],
    "Slovakia": ["Bratislava", "Košice", "Prešov", "Žilina", "Nitra"],
    "Slovenia": ["Ljubljana", "Maribor", "Celje", "Kranj", "Koper"],
    "Ukraine": ["Kyiv", "Kharkiv", "Odesa", "Dnipro", "Lviv", "Zaporizhzhia"],
    "Brunei": ["Bandar Seri Begawan", "Kuala Belait", "Seria", "Tutong"],
    "Cambodia": ["Phnom Penh", "Siem Reap", "Battambang", "Sihanoukville", "Kampot"],
    "Laos": ["Vientiane", "Luang Prabang", "Pakse", "Savannakhet"],
    "Malaysia": ["Kuala Lumpur", "George Town", "Ipoh", "Johor Bahru", "Kota Kinabalu", "Kuching"],
    "Myanmar": ["Yangon", "Mandalay", "Naypyidaw", "Mawlamyine", "Bago", "Taunggyi"],
    # A city-state: neighbourhoods instead of cities.
    "Singapore": ["Jurong", "Tampines", "Woodlands", "Yishun", "Punggol", "Bedok"],
    "Timor-Leste": ["Dili", "Baucau", "Maliana", "Suai", "Lospalos"],
    "Vietnam": ["Hanoi", "Ho Chi Minh City", "Da Nang", "Hai Phong", "Huế", "Cần Thơ", "Nha Trang"],
})
