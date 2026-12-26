"""Static reference data for every country on the page.

INDEX_COUNTRIES are the 20 in the State of Pet Homelessness Index; their dog
counts are real. MODELED_COUNTRIES have no published count; model_countries.py
estimates theirs from similar indexed countries.

`iso_num` joins to world-atlas (ISO 3166-1 numeric, zero-padded). Kosovo has no
ISO number and joins on its atlas name instead. `centroid` is [lat, lng] where
the map bubble sits: a visual anchor on the mainland, not a geographic centroid
(France sits in metropolitan France, the US in the lower 48, Malaysia on the
peninsula). `region` steers which indexed countries a modeled one borrows from.
"""

INDEX_COUNTRIES = {
    "Australia": {"iso3": "AUS", "iso_num": "036", "centroid": [-25.0, 134.0], "region": "oceania"},
    "Brazil": {"iso3": "BRA", "iso_num": "076", "centroid": [-10.0, -52.0], "region": "latin_america"},
    "Canada": {"iso3": "CAN", "iso_num": "124", "centroid": [56.0, -100.0], "region": "north_america"},
    "China": {"iso3": "CHN", "iso_num": "156", "centroid": [34.0, 104.0], "region": "asia"},
    "France": {"iso3": "FRA", "iso_num": "250", "centroid": [46.5, 2.5], "region": "europe"},
    "Germany": {"iso3": "DEU", "iso_num": "276", "centroid": [51.0, 10.0], "region": "europe"},
    "Greece": {"iso3": "GRC", "iso_num": "300", "centroid": [39.3, 22.0], "region": "europe"},
    "India": {"iso3": "IND", "iso_num": "356", "centroid": [22.0, 79.0], "region": "asia"},
    "Indonesia": {"iso3": "IDN", "iso_num": "360", "centroid": [-2.5, 117.0], "region": "asia"},
    "Japan": {"iso3": "JPN", "iso_num": "392", "centroid": [36.5, 138.5], "region": "asia"},
    "Lithuania": {"iso3": "LTU", "iso_num": "440", "centroid": [55.3, 23.9], "region": "europe"},
    "Mexico": {"iso3": "MEX", "iso_num": "484", "centroid": [23.5, -102.0], "region": "latin_america"},
    "New Zealand": {"iso3": "NZL", "iso_num": "554", "centroid": [-41.5, 173.0], "region": "oceania"},
    "Philippines": {"iso3": "PHL", "iso_num": "608", "centroid": [12.5, 122.0], "region": "asia"},
    "Poland": {"iso3": "POL", "iso_num": "616", "centroid": [52.0, 19.5], "region": "europe"},
    "South Africa": {"iso3": "ZAF", "iso_num": "710", "centroid": [-29.0, 24.5], "region": "africa"},
    "Thailand": {"iso3": "THA", "iso_num": "764", "centroid": [15.5, 101.0], "region": "asia"},
    "Turkey": {"iso3": "TUR", "iso_num": "792", "centroid": [39.0, 35.0], "region": "europe"},
    "United Kingdom": {"iso3": "GBR", "iso_num": "826", "centroid": [53.0, -1.5], "region": "europe"},
    "United States": {"iso3": "USA", "iso_num": "840", "centroid": [39.0, -98.0], "region": "north_america"},
}

MODELED_COUNTRIES = {
    # South America
    "Argentina": {"iso3": "ARG", "iso_num": "032", "centroid": [-35.0, -64.5], "region": "latin_america"},
    "Bolivia": {"iso3": "BOL", "iso_num": "068", "centroid": [-16.7, -64.7], "region": "latin_america"},
    "Chile": {"iso3": "CHL", "iso_num": "152", "centroid": [-30.5, -71.0], "region": "latin_america"},
    "Colombia": {"iso3": "COL", "iso_num": "170", "centroid": [4.0, -73.0], "region": "latin_america"},
    "Ecuador": {"iso3": "ECU", "iso_num": "218", "centroid": [-1.5, -78.3], "region": "latin_america"},
    "Guyana": {"iso3": "GUY", "iso_num": "328", "centroid": [5.0, -58.9], "region": "latin_america"},
    "Paraguay": {"iso3": "PRY", "iso_num": "600", "centroid": [-23.3, -58.0], "region": "latin_america"},
    "Peru": {"iso3": "PER", "iso_num": "604", "centroid": [-9.5, -75.0], "region": "latin_america"},
    "Suriname": {"iso3": "SUR", "iso_num": "740", "centroid": [4.0, -56.0], "region": "latin_america"},
    "Uruguay": {"iso3": "URY", "iso_num": "858", "centroid": [-32.8, -56.0], "region": "latin_america"},
    "Venezuela": {"iso3": "VEN", "iso_num": "862", "centroid": [7.0, -66.0], "region": "latin_america"},
    # Northern Africa
    "Algeria": {"iso3": "DZA", "iso_num": "012", "centroid": [28.0, 2.6], "region": "africa"},
    "Egypt": {"iso3": "EGY", "iso_num": "818", "centroid": [26.5, 30.0], "region": "africa"},
    "Libya": {"iso3": "LBY", "iso_num": "434", "centroid": [27.0, 17.5], "region": "africa"},
    "Morocco": {"iso3": "MAR", "iso_num": "504", "centroid": [31.8, -6.8], "region": "africa"},
    "Sudan": {"iso3": "SDN", "iso_num": "729", "centroid": [15.5, 30.0], "region": "africa"},
    "Tunisia": {"iso3": "TUN", "iso_num": "788", "centroid": [34.0, 9.5], "region": "africa"},
    # Southern Africa
    "Angola": {"iso3": "AGO", "iso_num": "024", "centroid": [-12.3, 17.5], "region": "africa"},
    "Botswana": {"iso3": "BWA", "iso_num": "072", "centroid": [-22.3, 24.7], "region": "africa"},
    "Eswatini": {"iso3": "SWZ", "iso_num": "748", "centroid": [-26.5, 31.5], "region": "africa"},
    "Lesotho": {"iso3": "LSO", "iso_num": "426", "centroid": [-29.6, 28.2], "region": "africa"},
    "Madagascar": {"iso3": "MDG", "iso_num": "450", "centroid": [-19.4, 46.7], "region": "africa"},
    "Malawi": {"iso3": "MWI", "iso_num": "454", "centroid": [-13.3, 34.3], "region": "africa"},
    "Mozambique": {"iso3": "MOZ", "iso_num": "508", "centroid": [-17.5, 35.5], "region": "africa"},
    "Namibia": {"iso3": "NAM", "iso_num": "516", "centroid": [-22.5, 17.5], "region": "africa"},
    "Zambia": {"iso3": "ZMB", "iso_num": "894", "centroid": [-13.5, 27.8], "region": "africa"},
    "Zimbabwe": {"iso3": "ZWE", "iso_num": "716", "centroid": [-19.0, 29.8], "region": "africa"},
    # Eastern Europe, in the broad sense: the former Eastern Bloc, the Baltics
    # and the Balkans.
    "Albania": {"iso3": "ALB", "iso_num": "008", "centroid": [41.1, 20.0], "region": "europe"},
    "Belarus": {"iso3": "BLR", "iso_num": "112", "centroid": [53.7, 28.0], "region": "europe"},
    "Bosnia and Herzegovina": {"iso3": "BIH", "iso_num": "070", "centroid": [44.2, 17.8], "region": "europe"},
    "Bulgaria": {"iso3": "BGR", "iso_num": "100", "centroid": [42.7, 25.3], "region": "europe"},
    "Croatia": {"iso3": "HRV", "iso_num": "191", "centroid": [45.4, 16.2], "region": "europe"},
    "Czechia": {"iso3": "CZE", "iso_num": "203", "centroid": [49.8, 15.5], "region": "europe"},
    "Estonia": {"iso3": "EST", "iso_num": "233", "centroid": [58.7, 25.5], "region": "europe"},
    "Hungary": {"iso3": "HUN", "iso_num": "348", "centroid": [47.2, 19.4], "region": "europe"},
    "Kosovo": {"iso3": "XKX", "iso_num": "", "centroid": [42.6, 20.9], "region": "europe"},
    "Latvia": {"iso3": "LVA", "iso_num": "428", "centroid": [56.9, 24.9], "region": "europe"},
    "Moldova": {"iso3": "MDA", "iso_num": "498", "centroid": [47.2, 28.5], "region": "europe"},
    "Montenegro": {"iso3": "MNE", "iso_num": "499", "centroid": [42.8, 19.3], "region": "europe"},
    "North Macedonia": {"iso3": "MKD", "iso_num": "807", "centroid": [41.6, 21.7], "region": "europe"},
    "Romania": {"iso3": "ROU", "iso_num": "642", "centroid": [45.9, 25.0], "region": "europe"},
    "Russia": {"iso3": "RUS", "iso_num": "643", "centroid": [61.5, 97.0], "region": "europe"},
    "Serbia": {"iso3": "SRB", "iso_num": "688", "centroid": [44.0, 20.9], "region": "europe"},
    "Slovakia": {"iso3": "SVK", "iso_num": "703", "centroid": [48.7, 19.5], "region": "europe"},
    "Slovenia": {"iso3": "SVN", "iso_num": "705", "centroid": [46.1, 14.8], "region": "europe"},
    "Ukraine": {"iso3": "UKR", "iso_num": "804", "centroid": [49.0, 31.5], "region": "europe"},
    # Southeast Asia (Indonesia, the Philippines and Thailand are indexed)
    "Brunei": {"iso3": "BRN", "iso_num": "096", "centroid": [4.5, 114.7], "region": "asia"},
    "Cambodia": {"iso3": "KHM", "iso_num": "116", "centroid": [12.6, 104.9], "region": "asia"},
    "Laos": {"iso3": "LAO", "iso_num": "418", "centroid": [18.8, 103.0], "region": "asia"},
    "Malaysia": {"iso3": "MYS", "iso_num": "458", "centroid": [3.8, 102.2], "region": "asia"},
    "Myanmar": {"iso3": "MMR", "iso_num": "104", "centroid": [21.0, 96.0], "region": "asia"},
    "Singapore": {"iso3": "SGP", "iso_num": "702", "centroid": [1.35, 103.82], "region": "asia"},
    "Timor-Leste": {"iso3": "TLS", "iso_num": "626", "centroid": [-8.8, 125.9], "region": "asia"},
    "Vietnam": {"iso3": "VNM", "iso_num": "704", "centroid": [16.4, 107.4], "region": "asia"},
}

COUNTRIES = {**INDEX_COUNTRIES, **MODELED_COUNTRIES}
