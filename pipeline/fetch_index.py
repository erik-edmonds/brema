"""Fetch the real layer: State of Pet Homelessness Index figures + World Bank
population and GDP per head.

The index site (stateofpethomelessness.com) renders each country card from a
Drupal GraphQL endpoint; this asks it the same question the site's country
picker does, once, for all 20 countries. The World Bank figures cover every
country on the page, indexed or modeled. Raw responses are kept in raw/ so the
rest of the pipeline runs offline and the numbers can be audited.

    python3 fetch_index.py            # fetch, then parse
    python3 fetch_index.py --offline  # parse raw/ only
"""

import csv
import json
import re
import sys
import urllib.request
from datetime import date
from pathlib import Path

from countries_meta import COUNTRIES, INDEX_COUNTRIES

HERE = Path(__file__).parent
RAW = HERE / "raw"
SOPH_RAW = RAW / "soph_countries.json"
POP_RAW = RAW / "worldbank_population.json"
GDP_RAW = RAW / "worldbank_gdp_per_capita.json"
OUT_CSV = HERE / "index_countries.csv"

GRAPHQL = "https://cms.stateofpethomelessness.com/graphql"
SITE = "https://www.stateofpethomelessness.com"
UA = "Mozilla/5.0 (compatible; dataviz-pipeline/1.0)"

QUERY = """query ($limit:Int = 20, $offset:Int = 0) {
 viewcountryindexdetailsqueryMain(pageSize: $limit, offset: $offset) {
  ...on ViewcountryindexdetailsqueryMainResult {
   pageInfo { total offset }
   results { ...on NodeCountryindexdetai {
     ttitleheroheading3{ processed }
     ttextinshelterskpi{ processed } ttextinshelterskpi1{ processed }
     ttextonthestreetsk{ processed } ttextonthestreetsk1{ processed }
     lctaseedatabuttonl{ url }
     vccountrystatecoun1{ ... on TermInterface { name } }
     tvaluehomelessperc1{ processed }
     ttitlestraydogshea{ processed } tparagraphstraydog{ processed }
   } } } } }"""

FIELDS = [
    "country", "iso3", "iso_num", "lat", "lng",
    "pets_total", "pets_homeless", "homeless_pct",
    "dogs_shelter", "dogs_street", "cats_shelter", "cats_street",
    "population", "population_year", "fact", "report_url",
]


def _request(url, body=None):
    headers = {"User-Agent": UA}
    if body is not None:
        headers["Content-Type"] = "application/json"
        headers["Origin"] = SITE
        body = json.dumps(body).encode()
    req = urllib.request.Request(url, data=body, headers=headers)
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def fetch():
    RAW.mkdir(exist_ok=True)
    soph = _request(GRAPHQL, {"query": QUERY, "variables": {"limit": 20, "offset": 0}})
    if "errors" in soph:
        raise SystemExit(f"GraphQL errors: {soph['errors']}")
    soph["_fetched"] = date.today().isoformat()
    SOPH_RAW.write_text(json.dumps(soph, indent=1, ensure_ascii=False))

    codes = ";".join(c["iso3"] for c in COUNTRIES.values())
    for indicator, path in (("SP.POP.TOTL", POP_RAW), ("NY.GDP.PCAP.CD", GDP_RAW)):
        # mrnev: each country's most recent non-empty year.
        data = _request(
            f"https://api.worldbank.org/v2/country/{codes}/indicator/{indicator}"
            "?format=json&mrnev=1&per_page=200"
        )
        path.write_text(json.dumps(data, indent=1))


def load_worldbank(path):
    """iso3 -> (value, year) from a saved World Bank response."""
    rows = json.loads(path.read_text())[1]
    out = {r["countryiso3code"]: (r["value"], int(r["date"])) for r in rows if r["value"]}
    missing = {c["iso3"] for c in COUNTRIES.values()} - set(out)
    if missing:
        raise SystemExit(f"{path.name} is missing {sorted(missing)}")
    return out


def _text(field):
    html = (field or {}).get("processed") or ""
    text = re.sub(r"<[^>]+>", "", html).replace("&nbsp;", " ")
    return re.sub(r"\s+", " ", text).strip()


_UNITS = {"k": 1e3, "m": 1e6, "million": 1e6}


def parse_amount(s):
    """'8.8K dogs' -> 8800, '2.3 million dogs' -> 2300000, '730cats' -> 730."""
    m = re.match(r"\s*([\d.,]+)\s*(?:(million|k|m)(?![a-z]))?", s.lower())
    if not m:
        raise ValueError(f"no amount in {s!r}")
    n = float(m.group(1).replace(",", ""))
    return round(n * _UNITS.get(m.group(2) or "", 1))


def parse_hero(s):
    """'This means 15.9 million out of 20.95 million cats and dogs ...' -> (15.9e6, 20.95e6)."""
    m = re.search(r"means (.+?) out of (.+?) cats? and dogs", s)
    if not m:
        raise ValueError(f"unexpected hero text {s!r}")
    return parse_amount(m.group(1)), parse_amount(m.group(2))


def _tidy_fact(s):
    # One card repeats its own number ("39% 39% of people ...").
    s = re.sub(r"^(\d+%)\s+\1", r"\1", s.strip())
    return s.replace(" stay dog", " stray dog")


def parse():
    soph = json.loads(SOPH_RAW.read_text())
    pop = load_worldbank(POP_RAW)

    rows = []
    for c in soph["data"]["viewcountryindexdetailsqueryMain"]["results"]:
        name = c["vccountrystatecoun1"]["name"]
        meta = INDEX_COUNTRIES[name]
        homeless, total = parse_hero(_text(c["ttitleheroheading3"]))
        fact = _tidy_fact(_text(c["ttitlestraydogshea"]) + " " + _text(c["tparagraphstraydog"]))
        rows.append({
            "country": name,
            "iso3": meta["iso3"],
            "iso_num": meta["iso_num"],
            "lat": meta["centroid"][0],
            "lng": meta["centroid"][1],
            "pets_total": total,
            "pets_homeless": homeless,
            "homeless_pct": int(_text(c["tvaluehomelessperc1"])),
            "dogs_shelter": parse_amount(_text(c["ttextinshelterskpi"])),
            "cats_shelter": parse_amount(_text(c["ttextinshelterskpi1"])),
            "dogs_street": parse_amount(_text(c["ttextonthestreetsk"])),
            "cats_street": parse_amount(_text(c["ttextonthestreetsk1"])),
            "population": pop[meta["iso3"]][0],
            "population_year": pop[meta["iso3"]][1],
            "fact": fact,
            "report_url": (c["lctaseedatabuttonl"] or {}).get("url", "").split("?")[0],
        })

    missing = set(INDEX_COUNTRIES) - {r["country"] for r in rows}
    if missing:
        raise SystemExit(f"index is missing {sorted(missing)}")
    rows.sort(key=lambda r: r["country"])
    with OUT_CSV.open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(rows)
    return rows


if __name__ == "__main__":
    if "--offline" not in sys.argv:
        fetch()
    for r in parse():
        print(f"{r['country']:15} shelter {r['dogs_shelter']:>11,}  street {r['dogs_street']:>11,}  pop {r['population']:>13,}")
