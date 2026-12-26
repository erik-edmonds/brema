"""Estimate dog counts for the countries the index doesn't cover.

Each modeled country borrows its shelter and street rates (dogs per 1,000
people) from the K indexed countries most like it, and scales them to its own
population. "Most like it" means the same street-dog profile (priors.PROFILE),
then the closest GDP per head on a log scale, with a penalty for being in a
different region. Rates are averaged geometrically, because they span four
orders of magnitude (France has 0.01 street dogs per 1,000 people, Mexico 140),
and weighted toward the closest neighbour, so countries that share a
neighbour set still differ with their own income.

The estimates are rounded to three significant figures and are labelled as
modeled everywhere they appear. They are a structured guess, not a measurement.

    python3 model_countries.py   # reads index_countries.csv + raw/, writes modeled_countries.csv
"""

import csv
import math
from pathlib import Path

import priors as P
from countries_meta import COUNTRIES, MODELED_COUNTRIES
from fetch_index import GDP_RAW, POP_RAW, load_worldbank

HERE = Path(__file__).parent
INDEX_CSV = HERE / "index_countries.csv"
OUT_CSV = HERE / "modeled_countries.csv"

K = 3
REGION_PENALTY = 1.5  # in log-GDP units: another region counts as a 4.5× income gap
SMOOTH = 0.1          # keeps an exact GDP match from taking all the weight
WHERE = ("shelter", "street")

FIELDS = ["country", "iso3", "iso_num", "lat", "lng", "region", "profile",
          "population", "population_year", "gdp_pc", "gdp_year",
          "dogs_shelter", "dogs_street", "neighbors"]


def sig3(x):
    if x <= 0:
        return 0
    return int(round(x, 2 - int(math.floor(math.log10(x)))))


def index_rates(gdp):
    with open(INDEX_CSV, newline="") as f:
        rows = list(csv.DictReader(f))
    out = {}
    for r in rows:
        c, pop = r["country"], int(r["population"])
        out[c] = {
            "gdp": gdp[r["iso3"]][0],
            "region": COUNTRIES[c]["region"],
            "profile": P.PROFILE_OF[c],
            **{w: int(r[f"dogs_{w}"]) / pop * 1000 for w in WHERE},
        }
    return out


def neighbors(name, gdp_pc, rates):
    meta = MODELED_COUNTRIES[name]
    profile = P.PROFILE_OF[name]

    def dist(c):
        r = rates[c]
        return abs(math.log(gdp_pc) - math.log(r["gdp"])) + REGION_PENALTY * (r["region"] != meta["region"])

    pool = [c for c, r in rates.items() if r["profile"] == profile]
    return [(c, dist(c)) for c in sorted(pool, key=lambda c: (dist(c), c))[:K]]


def model(gdp, pop):
    rates = index_rates(gdp)
    rows = []
    for name, meta in sorted(MODELED_COUNTRIES.items()):
        g, gy = gdp[meta["iso3"]]
        p, py = pop[meta["iso3"]]
        near = neighbors(name, g, rates)
        weights = {c: 1 / (d + SMOOTH) for c, d in near}
        total = sum(weights.values())
        row = {
            "country": name, "iso3": meta["iso3"], "iso_num": meta["iso_num"],
            "lat": meta["centroid"][0], "lng": meta["centroid"][1],
            "region": meta["region"], "profile": P.PROFILE_OF[name],
            "population": p, "population_year": py, "gdp_pc": round(g), "gdp_year": gy,
            "neighbors": ";".join(c for c, _ in near),
        }
        for w in WHERE:
            rate = math.exp(sum(weights[c] * math.log(rates[c][w]) for c in weights) / total)
            row[f"dogs_{w}"] = sig3(rate * p / 1000)
        rows.append(row)
    return rows


def main():
    rows = model(load_worldbank(GDP_RAW), load_worldbank(POP_RAW))
    with OUT_CSV.open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(rows)
    for r in rows:
        print(f"{r['country']:23} shelter {r['dogs_shelter']:>9,}  street {r['dogs_street']:>10,}"
              f"  <- {r['neighbors'].replace(';', ', ')}")


if __name__ == "__main__":
    main()
