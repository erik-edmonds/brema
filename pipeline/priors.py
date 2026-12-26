"""Assumptions behind the synthetic dogs.

Nothing here is measured. The index publishes how many dogs are homeless per
country, split into shelter and street; it does not publish why they are
homeless, their age, size, sex or coat. These priors fill that gap with
plausible, hand-set mixes so each country's dogs look like that country's
dogs. They shape the individual records only. For the 20 indexed countries,
every total and shelter/street split shown on the page comes from the index;
for the rest, model_countries.py estimates them (and PROFILE below steers
which indexed countries each one borrows from).
"""

REASONS = ["born_street", "lost", "abandoned", "surrendered", "rescued", "returned"]
STREET_REASONS = ["born_street", "lost", "abandoned"]

# Where street dogs are mostly community/village dogs, where they are mostly
# lost or dumped pets, and the two countries in between. The modeled countries
# are placed by hand; none is "mixed", which has only two indexed members to
# borrow from.
PROFILE = {
    "free_roaming": ["Brazil", "China", "Greece", "India", "Indonesia", "Mexico",
                     "Philippines", "South Africa", "Thailand", "Turkey",
                     # modeled
                     "Argentina", "Bolivia", "Chile", "Colombia", "Ecuador", "Guyana",
                     "Paraguay", "Peru", "Suriname", "Uruguay", "Venezuela",
                     "Algeria", "Egypt", "Libya", "Morocco", "Sudan", "Tunisia",
                     "Angola", "Botswana", "Eswatini", "Lesotho", "Madagascar", "Malawi",
                     "Mozambique", "Namibia", "Zambia", "Zimbabwe",
                     "Albania", "Belarus", "Bosnia and Herzegovina", "Bulgaria", "Kosovo",
                     "Moldova", "Montenegro", "North Macedonia", "Romania", "Russia",
                     "Serbia", "Ukraine",
                     "Brunei", "Cambodia", "Laos", "Malaysia", "Myanmar", "Timor-Leste",
                     "Vietnam"],
    "mixed": ["Canada", "United States"],
    "managed": ["Australia", "France", "Germany", "Japan", "Lithuania",
                "New Zealand", "Poland", "United Kingdom",
                # modeled
                "Croatia", "Czechia", "Estonia", "Hungary", "Latvia", "Slovakia",
                "Slovenia", "Singapore"],
}
PROFILE_OF = {c: p for p, cs in PROFILE.items() for c in cs}

REASON_MIX = {
    "free_roaming": {
        "street": {"born_street": .62, "abandoned": .25, "lost": .13},
        "shelter": {"born_street": .30, "abandoned": .22, "rescued": .20,
                    "surrendered": .13, "lost": .10, "returned": .05},
    },
    "mixed": {
        "street": {"born_street": .45, "abandoned": .30, "lost": .25},
        "shelter": {"surrendered": .30, "lost": .25, "returned": .13,
                    "abandoned": .12, "born_street": .10, "rescued": .10},
    },
    "managed": {
        "street": {"lost": .50, "abandoned": .38, "born_street": .12},
        "shelter": {"surrendered": .34, "lost": .22, "abandoned": .16,
                    "rescued": .12, "returned": .12, "born_street": .04},
    },
}

# Country-level nudges on top of the profile, (setting, reason) -> weight.
REASON_OVERRIDES = {
    "France": {("shelter", "abandoned"): .28},     # summer-holiday abandonment
    "Japan": {("shelter", "surrendered"): .45},
    "Philippines": {("shelter", "surrendered"): .25},
    "United States": {("shelter", "returned"): .16},
    "Poland": {("street", "born_street"): .25},
    "Lithuania": {("street", "born_street"): .22},
    "Ukraine": {("street", "abandoned"): .38},       # pets left behind by people fleeing the war
    "Romania": {("street", "born_street"): .70},
}

SIZE_MIX = {
    "free_roaming": {"small": .20, "medium": .60, "large": .20},
    "mixed": {"small": .28, "medium": .40, "large": .32},
    "managed": {"small": .35, "medium": .40, "large": .25},
}
SIZE_OVERRIDES = {
    "Japan": {"small": .55, "medium": .35, "large": .10},
    "United States": {"small": .25, "medium": .38, "large": .37},
}

# Share of dogs not spayed or neutered.
INTACT = {
    "free_roaming": {"street": .90, "shelter": .60},
    "mixed": {"street": .80, "shelter": .45},
    "managed": {"street": .60, "shelter": .30},
}

# Age when a dog became homeless (months); dogs born on the street start at 0.
AGE_AT_HOMELESS = [((3, 11), .20), ((12, 35), .35), ((36, 95), .35), ((96, 150), .10)]

# Months between becoming homeless and the snapshot: gamma(shape, scale),
# resampled past the timeline's start. Street dogs have longer tails. Kept
# gentle on purpose: a steep skew toward recent months would pile 40 dots into
# one month of the timeline.
MONTHS_HOMELESS = {"street": (1.4, 60.0), "shelter": (1.3, 30.0)}

# Intake seasonality for lost/abandoned/surrendered dogs: January (post-holiday
# surrenders) and the summer holidays run high.
SEASON = {1: 1.25, 6: 1.1, 7: 1.3, 8: 1.3, 12: .85}

# --- breed ------------------------------------------------------------------
# Landrace names for free-roaming countries; these are what local people call
# the native street dog.
LANDRACE = {
    "Brazil": "Vira-lata", "China": "Tianyuan quan", "Greece": "Greek street dog",
    "India": "Indie", "Indonesia": "Kampung dog", "Mexico": "Callejero",
    "Philippines": "Aspin", "South Africa": "Africanis", "Thailand": "Soi dog",
    "Turkey": "Anatolian street dog",
    # modeled
    "Argentina": "Callejero", "Bolivia": "Callejero", "Chile": "Quiltro",
    "Colombia": "Criollo", "Ecuador": "Callejero", "Guyana": "Pothound",
    "Paraguay": "Callejero", "Peru": "Chusco", "Suriname": "Straathond",
    "Uruguay": "Callejero", "Venezuela": "Cacri",
    "Algeria": "Beldi", "Egypt": "Baladi", "Libya": "Baladi", "Morocco": "Beldi",
    "Sudan": "Baladi", "Tunisia": "Beldi",
    "Angola": "Africanis", "Botswana": "Africanis", "Eswatini": "Africanis",
    "Lesotho": "Africanis", "Madagascar": "Village dog", "Malawi": "Africanis",
    "Mozambique": "Africanis", "Namibia": "Africanis", "Zambia": "Africanis",
    "Zimbabwe": "Africanis",
    "Albania": "Balkan street dog", "Belarus": "Dvornyaga",
    "Bosnia and Herzegovina": "Balkan street dog", "Bulgaria": "Balkan street dog",
    "Kosovo": "Balkan street dog", "Moldova": "Maidanez", "Montenegro": "Balkan street dog",
    "North Macedonia": "Balkan street dog", "Romania": "Maidanez", "Russia": "Dvornyaga",
    "Serbia": "Balkan street dog", "Ukraine": "Dvornyaha",
    "Brunei": "Kampung dog", "Cambodia": "Khmer village dog", "Laos": "Lao village dog",
    "Malaysia": "Kampung dog", "Myanmar": "Burmese street dog",
    "Timor-Leste": "Village dog", "Vietnam": "Chó cỏ",
}
# The local word for a mutt of no particular type.
MUTT = {
    "Australia": "Bitzer", "Canada": "Mixed breed", "France": "Croisé",
    "Germany": "Mischling", "Japan": "Zasshu", "Lithuania": "Mišrūnas",
    "New Zealand": "Bitzer", "Poland": "Kundel", "United Kingdom": "Crossbreed",
    "United States": "Mixed breed",
    # modeled
    "Croatia": "Mješanac", "Czechia": "Kříženec", "Estonia": "Segavereline",
    "Hungary": "Keverék", "Latvia": "Mixed breed", "Slovakia": "Kríženec",
    "Slovenia": "Mešanček", "Singapore": "Singapore Special",
}

# (label, breed group, ear type, coat length) by size. Groups match the way
# shelter intake data is usually bucketed, for the Phase 2 model.
MIXES = {
    "small": [
        ("Terrier mix", "terrier", "semi", "short"),
        ("Chihuahua mix", "toy", "prick", "short"),
        ("Dachshund mix", "hound", "drop", "short"),
        ("Shih Tzu mix", "toy", "drop", "long"),
        ("Poodle mix", "toy", "drop", "long"),
        ("Jack Russell cross", "terrier", "semi", "short"),
        ("Spitz mix", "spitz", "prick", "long"),
    ],
    "medium": [
        ("Beagle mix", "hound", "drop", "short"),
        ("Border collie mix", "herding", "semi", "long"),
        ("Cattle dog mix", "herding", "prick", "short"),
        ("Spaniel mix", "sporting", "drop", "long"),
        ("Staffie cross", "bully", "rose", "short"),
        ("Pit bull mix", "bully", "rose", "short"),
        ("Shiba mix", "spitz", "prick", "medium"),
    ],
    "large": [
        ("Lab mix", "sporting", "drop", "short"),
        ("Shepherd mix", "herding", "prick", "medium"),
        ("Husky mix", "spitz", "prick", "long"),
        ("Rottweiler mix", "working", "drop", "short"),
        ("Boxer mix", "working", "drop", "short"),
        ("Mastiff mix", "working", "drop", "short"),
        ("Huntaway cross", "herding", "drop", "short"),
    ],
}
# Where a mix is regional, only offer it there.
MIX_ONLY_IN = {
    "Jack Russell cross": {"Australia", "New Zealand", "United Kingdom"},
    "Staffie cross": {"Australia", "New Zealand", "United Kingdom"},
    "Pit bull mix": {"Canada", "United States", "Brazil", "Mexico"},
    "Shiba mix": {"Japan"},
    "Cattle dog mix": {"Australia", "New Zealand", "United States", "Canada"},
    "Huntaway cross": {"New Zealand"},
}
# Share of shelter dogs in free-roaming countries that are a recognisable mix
# rather than the landrace, and share of mixed/managed dogs with no clear type.
FREE_ROAMING_MIX_SHARE = .25
MUTT_SHARE = .30

# --- coat -------------------------------------------------------------------
# Colour names follow shelter-intake conventions (Austin-style) so the Phase 2
# model can read them; hexes are for the drawn portrait.
COAT_COLORS = {
    "black": "#22201e", "brown": "#6b4630", "red": "#a4552c", "tan": "#c4935c",
    "cream": "#e6cf9f", "white": "#f2eee4", "gray": "#8a8a86",
}
COAT_MIX = {
    "landrace": {"tan": .32, "brown": .16, "black": .18, "cream": .12, "red": .10,
                 "white": .08, "gray": .04},
    "default": {"black": .24, "brown": .18, "tan": .16, "white": .12, "cream": .10,
                "red": .10, "gray": .10},
}
# solid / white patches / saddle (black over tan) / brindle / tricolour / mask
PATTERN_MIX = {"solid": .38, "patched": .26, "saddle": .12, "brindle": .10,
               "tricolor": .07, "mask": .07}

LANDRACE_EARS = {"prick": .55, "semi": .35, "drop": .10}
