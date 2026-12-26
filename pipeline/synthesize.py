"""Generate the synthetic dogs that stand in for each country's totals.

Each (country, shelter|street) cell gets a handful of dogs; every dog carries
weight = dogs in that cell / synthetic dogs in that cell, so weighted sums
reproduce the index exactly for the 20 indexed countries, and the estimates
from model_countries.py for the rest. Everything about an individual dog
(name, reason, age, coat, bio) is drawn from priors.py with a fixed seed.

    python3 synthesize.py   # reads index_countries.csv + modeled_countries.csv, writes ../src/data/
"""

import csv
import json
import math
import random
from pathlib import Path

import priors as P
from names import CITIES, NAMES

HERE = Path(__file__).parent
INDEX_CSV = HERE / "index_countries.csv"
MODELED_CSV = HERE / "modeled_countries.csv"
SOPH_RAW = HERE / "raw" / "soph_countries.json"
OUT = HERE.parent / "src" / "data"

SEED = 20231201
N_TARGET = 1300
FLOOR = 8           # every country gets at least this many dogs
CELL_FLOOR = 3      # and every non-empty shelter/street cell at least this many
SHELTER_SHARE = .3  # oversample shelters (weights undo it) so all six reasons show
SNAPSHOT = (2023, 12)
MAX_MONTHS = 119    # the timeline starts January 2014

INT_FIELDS = ["pets_total", "pets_homeless", "homeless_pct", "dogs_shelter",
              "dogs_street", "cats_shelter", "cats_street", "population",
              "population_year", "gdp_pc", "gdp_year"]

INTAKE_TYPE = {"born_street": "Stray", "lost": "Stray", "abandoned": "Abandoned",
               "surrendered": "Owner Surrender", "returned": "Owner Surrender",
               "rescued": "Public Assist"}


def _read(path):
    with open(path, newline="") as f:
        rows = list(csv.DictReader(f))
    for r in rows:
        for k in INT_FIELDS:
            if k in r:
                r[k] = int(r[k])
        r["lat"], r["lng"] = float(r["lat"]), float(r["lng"])
    return rows


def load_index(path=INDEX_CSV):
    rows = _read(path)
    for r in rows:
        r["modeled"], r["neighbors"] = False, []
    return rows


def load_modeled(path=MODELED_CSV):
    rows = _read(path)
    for r in rows:
        r["modeled"], r["neighbors"] = True, r["neighbors"].split(";")
    return rows


def load_all():
    return load_index() + load_modeled()


def allocate(rows):
    """Synthetic dogs per (country, where): ∝ √(real dogs), with floors.

    Shelters are oversampled to at least SHELTER_SHARE of each country's dogs;
    the weights undo that, so weighted totals still equal the index."""
    roots = {r["country"]: math.sqrt(r["dogs_shelter"] + r["dogs_street"]) for r in rows}
    total = sum(roots.values())
    cells = {}
    for r in rows:
        c = r["country"]
        n = max(FLOOR, round(N_TARGET * roots[c] / total))
        s, t = r["dogs_shelter"], r["dogs_street"]
        ns = round(n * max(s / (s + t), SHELTER_SHARE if s else 0))
        lo = CELL_FLOOR if s else 0
        hi = n - (CELL_FLOOR if t else 0)
        ns = min(max(ns, lo), hi)
        cells[(c, "shelter")] = ns
        cells[(c, "street")] = n - ns
    return cells


def pick(rng, weights):
    keys = list(weights)
    return rng.choices(keys, weights=[weights[k] for k in keys])[0]


def reason_mix(country, where):
    mix = dict(P.REASON_MIX[P.PROFILE_OF[country]][where])
    for (w, reason), v in P.REASON_OVERRIDES.get(country, {}).items():
        if w == where:
            mix[reason] = v
    return mix


def month_label(months_back):
    idx = SNAPSHOT[0] * 12 + (SNAPSHOT[1] - 1) - months_back
    return f"{idx // 12}-{idx % 12 + 1:02d}"


def months_homeless(rng, where, seasonal):
    shape, scale = P.MONTHS_HOMELESS[where]
    peak = max(P.SEASON.values())
    while True:
        m = int(rng.gammavariate(shape, scale))
        if m > MAX_MONTHS:
            continue
        if not seasonal:
            return m
        cal_month = int(month_label(m)[5:])
        if rng.random() < P.SEASON.get(cal_month, 1.0) / peak:
            return m


def breed(rng, country, where, size):
    profile = P.PROFILE_OF[country]
    if profile == "free_roaming" and (where == "street" or rng.random() > P.FREE_ROAMING_MIX_SHARE):
        coat = "medium" if rng.random() < .2 else "short"
        return P.LANDRACE[country], "landrace", pick(rng, P.LANDRACE_EARS), coat
    if profile != "free_roaming" and rng.random() < P.MUTT_SHARE:
        ear = pick(rng, {"prick": .3, "semi": .3, "drop": .4})
        coat = pick(rng, {"short": .5, "medium": .3, "long": .2})
        return P.MUTT[country], "mixed", ear, coat
    options = [m for m in P.MIXES[size]
               if country in P.MIX_ONLY_IN.get(m[0], {country})]
    return rng.choice(options)


def coat(rng, group):
    base = pick(rng, P.COAT_MIX["landrace" if group == "landrace" else "default"])
    pattern = pick(rng, P.PATTERN_MIX)
    secondary = None
    if pattern == "patched":
        secondary = "white" if base != "white" else rng.choice(["black", "brown", "tan"])
    elif pattern == "saddle":
        base, secondary = "black", "tan"
    elif pattern == "tricolor":
        base, secondary = "black", "white"
    elif pattern == "brindle":
        base = base if base in ("tan", "brown", "red") else "tan"
        secondary = "black"
    elif pattern == "mask":
        base = base if base not in ("black", "gray") else "tan"
        secondary = "black"
    if base == "white" and pattern not in ("solid", "patched"):
        pattern, secondary = "solid", None

    label = {
        "solid": base.title(),
        "patched": f"{base.title()}/{(secondary or '').title()}",
        "saddle": "Black/Tan",
        "tricolor": "Tricolor",
        "brindle": f"{base.title()} Brindle",
        "mask": f"{base.title()}/Black",
    }[pattern]
    return base, secondary, pattern, label


# --- bios -------------------------------------------------------------------

OPENERS = {
    ("born_street", "street"): [
        "{name} was born on a street in {city} and has never lived indoors.",
        "{name} was born behind a row of shops in {city} and still keeps to the same few blocks.",
        "{name} has lived on the streets of {city} since birth.",
    ],
    ("born_street", "shelter"): [
        "{name} was born on the street in {city} and picked up {ago}.",
        "{name} grew up on the streets of {city} until a volunteer brought {obj} in {ago}.",
    ],
    ("lost", "street"): [
        "{name} went missing in {city} {ago} and never made it home.",
        "{name} slipped out of a yard in {city} {ago} and was never found.",
    ],
    ("lost", "shelter"): [
        "{name} came in as a stray in {city} {ago}. No microchip, no collar, and nobody has called.",
        "{name} was found wandering outside a supermarket in {city} {ago}. Nobody came looking.",
    ],
    ("abandoned", "street"): [
        "{name} was left at the edge of {city} {ago}.",
        "{name} was dumped beside a highway outside {city} {ago}.",
    ],
    ("abandoned", "shelter"): [
        "{name} was found tied to the shelter gate in {city} {ago}.",
        "{name} was left behind in an empty flat in {city} when the tenants moved out {ago}.",
    ],
    ("surrendered", "shelter"): [
        "{name}'s family in {city} moved somewhere that doesn't allow dogs and handed {obj} in {ago}.",
        "{name} was handed in {ago} when {pos} owner in {city} could no longer pay for vet care.",
        "{name}'s owner in {city} went into care {ago}, and nobody else could take {obj}.",
    ],
    ("rescued", "shelter"): [
        "{name} was taken from a yard in {city} where {subj} had been chained for years.",
        "{name} was one of {k} dogs removed from a single house in {city} {ago}.",
    ],
    ("returned", "shelter"): [
        "{name} was adopted in {city} and brought back {weeks} weeks later.",
        "{name} went home with a family in {city} and was returned {ago} when they had a baby.",
    ],
}

TRAITS = [
    "shy for the first ten minutes, then glued to whoever has treats",
    "good with other dogs and unsure about cats",
    "calm on a lead",
    "loud at the door and quiet everywhere else",
    "happiest outdoors",
    "food-motivated and quick to learn",
    "quiet and watchful",
    "a strong swimmer",
    "an escape artist",
    "gentle with children",
    "wary of strangers and devoted once settled",
    "always first to the gate at feeding time",
    "fond of long naps in the sun",
]

# Street dogs in free-roaming countries are part of the neighbourhood; in the
# rest they are mostly lost or dumped pets keeping out of sight.
STREET_LIFE = {
    "free_roaming": [
        "{Subj} sleeps behind a bakery and eats what the night shift leaves out.",
        "{Subj} sleeps under a bus shelter and follows the morning school crowd.",
        "A woman who runs a food stall feeds {obj} most evenings.",
        "{Subj} guards a building site at night, unpaid.",
        "{Subj} spends the days near the fish market.",
        "The local kids call {obj} by a different name.",
    ],
    "other": [
        "{Subj} has been seen near the ring road but won't let anyone close.",
        "Neighbours leave food out by the bins, and it is gone by morning.",
        "{Subj} has slipped past two attempts to catch {obj}.",
        "{Subj} sleeps in a disused garage on the edge of town.",
        "A delivery driver spots {obj} on the same corner most mornings.",
    ],
}

SHELTER_LIFE = [
    "Volunteers walk {obj} twice a day.",
    "{Subj} shares a run with a much older dog and looks out for him.",
    "{Subj} has had two meet-and-greets and no offers so far.",
    "{Subj} knows sit, wait and paw.",
    "{Subj} sleeps curled in the corner of the kennel with one eye on the door.",
    "Staff say {subj} is the easiest dog on the block to handle.",
]

_WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight",
          "nine", "ten", "eleven", "twelve"]


def duration(months):
    if months < 1:
        return "a few weeks"
    if months == 1:
        return "a month"
    if months == 12:
        return "a year"
    if months < 24:
        return f"{_WORDS[months] if months < 12 else months} months"
    years = months // 12
    return f"{_WORDS[years]} years" if years <= 12 else f"{years} years"


def ago(months):
    return "a few weeks ago" if months < 1 else f"{duration(months)} ago"


def bio(rng, d, city):
    male = d["sex"] == "male"
    pr = {"subj": "he" if male else "she", "obj": "him" if male else "her",
          "pos": "his" if male else "her"}
    pr["Subj"] = pr["subj"].capitalize()
    m = d["monthsHomeless"]
    pickup = max(0, round(m * rng.uniform(.1, .6))) if d["reason"] == "born_street" else m
    opener = rng.choice(OPENERS[(d["reason"], d["where"])]).format(
        name=d["name"], city=city, ago=ago(pickup if d["where"] == "shelter" else m),
        k=rng.randint(6, 31), weeks=rng.randint(2, 9), **pr)
    trait = f"{pr['Subj']} is {rng.choice(TRAITS)}."
    if d["where"] == "street":
        lines = STREET_LIFE["free_roaming" if P.PROFILE_OF[d["country"]] == "free_roaming" else "other"]
    else:
        lines = SHELTER_LIFE
    life = rng.choice(lines).format(**pr)
    return " ".join([opener, trait, life])


# --- assembly ---------------------------------------------------------------

def make_dog(rng, country, iso3, where, k, sex, name):
    profile = P.PROFILE_OF[country]
    reason = pick(rng, reason_mix(country, where))
    m = months_homeless(rng, where, seasonal=reason in ("lost", "abandoned", "surrendered"))
    if reason == "born_street":
        age = max(2, m)
    else:
        (lo, hi) = pick(rng, {band: w for band, w in P.AGE_AT_HOMELESS})
        age = min(180, rng.randint(lo, hi) + m)
    size = pick(rng, P.SIZE_OVERRIDES.get(country) or P.SIZE_MIX[profile])
    breed_label, group, ear, coat_len = breed(rng, country, where, size)
    base, secondary, pattern, color_label = coat(rng, group)
    return {
        "id": f"{iso3}-{where[:2]}-{k:03d}",
        "name": name,
        "country": country,
        "iso3": iso3,
        "where": where,
        "reason": reason,
        "since": month_label(m),
        "monthsHomeless": m,
        "sex": sex,
        "intact": rng.random() < P.INTACT[profile][where],
        "ageMonths": age,
        "size": size,
        "breed": breed_label,
        "breedGroup": group,
        "coat": {"base": base, "secondary": secondary, "pattern": pattern, "length": coat_len},
        "earType": ear,
        "colorLabel": color_label,
        "intakeType": INTAKE_TYPE[reason],
    }


def synthesize(rows, seed=SEED):
    rng = random.Random(seed)
    cells = allocate(rows)
    dogs = []
    for r in sorted(rows, key=lambda r: r["country"]):
        c = r["country"]
        # Deal names out of a shuffled deck per sex so repeats are spread evenly.
        decks = {s: rng.sample(NAMES[c][s], len(NAMES[c][s])) for s in ("m", "f")}
        dealt = {"m": 0, "f": 0}
        for where in ("shelter", "street"):
            n = cells[(c, where)]
            real = r[f"dogs_{where}"]
            for k in range(n):
                sex = "male" if rng.random() < .52 else "female"
                deck = decks[sex[0]]
                name = deck[dealt[sex[0]] % len(deck)]
                dealt[sex[0]] += 1
                d = make_dog(rng, c, r["iso3"], where, k, sex, name)
                d["bio"] = bio(rng, d, rng.choice(CITIES[c]))
                d["weight"] = real / n
                dogs.append(d)
    return dogs, cells


def country_records(rows, cells):
    out = []
    for r in sorted(rows, key=lambda r: r["country"]):
        c = r["country"]
        out.append({
            "name": c,
            "iso3": r["iso3"],
            "isoNum": r["iso_num"],
            "lat": r["lat"],
            "lng": r["lng"],
            "population": r["population"],
            "populationYear": r["population_year"],
            "modeled": r["modeled"],
            # For a modeled country: the indexed countries its rates come from.
            "neighbors": r["neighbors"],
            "dogs": {"shelter": r["dogs_shelter"], "street": r["dogs_street"]},
            "sample": {"shelter": cells[(c, "shelter")], "street": cells[(c, "street")]},
            "reportUrl": r.get("report_url") or None,
        })
    return out


def main():
    rows = load_all()
    dogs, cells = synthesize(rows)
    fetched = json.loads(SOPH_RAW.read_text()).get("_fetched")
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "countries.json").write_text(json.dumps({
        "source": {
            "name": "State of Pet Homelessness Index",
            "url": "https://www.stateofpethomelessness.com/",
            "fetched": fetched,
        },
        "population": {"name": "World Bank, SP.POP.TOTL", "url": "https://data.worldbank.org/indicator/SP.POP.TOTL"},
        "gdp": {"name": "World Bank, NY.GDP.PCAP.CD", "url": "https://data.worldbank.org/indicator/NY.GDP.PCAP.CD"},
        "snapshot": f"{SNAPSHOT[0]}-{SNAPSHOT[1]:02d}",
        "seed": SEED,
        "countries": country_records(rows, cells),
    }, ensure_ascii=False, indent=1))
    (OUT / "dogs.json").write_text(json.dumps(dogs, ensure_ascii=False, separators=(",", ":")))
    modeled = sum(r["modeled"] for r in rows)
    print(f"{len(dogs)} dogs across {len(rows)} countries ({modeled} modeled) -> {OUT}")


if __name__ == "__main__":
    main()
