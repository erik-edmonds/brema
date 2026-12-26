"""python3 -m unittest -v   (from pipeline/)"""

import json
import math
import unittest
from collections import Counter, defaultdict

import model_countries as MC
import priors as P
from countries_meta import INDEX_COUNTRIES, MODELED_COUNTRIES
from fetch_index import GDP_RAW, POP_RAW, load_worldbank, parse_amount, parse_hero
from names import CITIES, NAMES
from synthesize import (CELL_FLOOR, FLOOR, MAX_MONTHS, SNAPSHOT, load_all,
                        load_index, load_modeled, synthesize)

INDEX = load_index()
MODELED = load_modeled()
ROWS = load_all()
DOGS, CELLS = synthesize(ROWS)


class ParseIndex(unittest.TestCase):
    def test_amounts(self):
        self.assertEqual(parse_amount("8.8K dogs"), 8_800)
        self.assertEqual(parse_amount("4.36M dogs"), 4_360_000)
        self.assertEqual(parse_amount("2.3 million dogs"), 2_300_000)
        self.assertEqual(parse_amount("730cats"), 730)
        self.assertEqual(parse_amount("1K dogs"), 1_000)

    def test_hero(self):
        self.assertEqual(
            parse_hero("This means 949.9K out of 12.34M cats and dogs in Poland are homeless"),
            (949_900, 12_340_000))
        self.assertEqual(
            parse_hero("This means 1.16 million out of 24.73 million cat and dogs in the United Kingdom"),
            (1_160_000, 24_730_000))

    def test_all_countries_present(self):
        self.assertEqual({r["country"] for r in INDEX}, set(INDEX_COUNTRIES))
        self.assertEqual({r["country"] for r in MODELED}, set(MODELED_COUNTRIES))
        for r in ROWS:
            self.assertGreater(r["dogs_shelter"] + r["dogs_street"], 0, r["country"])
            self.assertGreater(r["population"], 0, r["country"])


class Model(unittest.TestCase):
    """The modeled countries borrow rates from indexed ones, and only from them."""

    def setUp(self):
        self.gdp, self.pop = load_worldbank(GDP_RAW), load_worldbank(POP_RAW)
        self.rates = MC.index_rates(self.gdp)

    def test_matches_saved_csv(self):
        fresh = MC.model(self.gdp, self.pop)
        saved = {r["country"]: r for r in MODELED}
        for r in fresh:
            for where in ("shelter", "street"):
                self.assertEqual(r[f"dogs_{where}"], saved[r["country"]][f"dogs_{where}"], r["country"])

    def test_neighbors_are_indexed_and_alike(self):
        for r in MODELED:
            self.assertEqual(len(r["neighbors"]), MC.K, r["country"])
            for n in r["neighbors"]:
                self.assertIn(n, INDEX_COUNTRIES)
                self.assertEqual(P.PROFILE_OF[n], P.PROFILE_OF[r["country"]], r["country"])

    def test_rate_within_neighbors(self):
        # A geometric mean can't leave the range of what it averages; allow for
        # rounding to three significant figures.
        for r in MODELED:
            for where in ("shelter", "street"):
                rate = r[f"dogs_{where}"] / r["population"] * 1000
                near = [self.rates[n][where] for n in r["neighbors"]]
                self.assertGreaterEqual(rate, min(near) * 0.995, (r["country"], where))
                self.assertLessEqual(rate, max(near) * 1.005, (r["country"], where))

    def test_every_country_has_priors(self):
        for r in ROWS:
            c = r["country"]
            self.assertIn(c, P.PROFILE_OF)
            self.assertIn(c, CITIES)
            self.assertTrue(NAMES[c]["m"] and NAMES[c]["f"], c)
            table = P.LANDRACE if P.PROFILE_OF[c] == "free_roaming" else P.MUTT
            self.assertIn(c, table)


class Synthesize(unittest.TestCase):
    def test_weights_reproduce_totals(self):
        sums = defaultdict(float)
        for d in DOGS:
            sums[(d["country"], d["where"])] += d["weight"]
        for r in ROWS:
            for where in ("shelter", "street"):
                real = r[f"dogs_{where}"]
                got = sums.get((r["country"], where), 0.0)
                self.assertTrue(math.isclose(got, real, rel_tol=1e-9, abs_tol=1e-6),
                                f"{r['country']} {where}: {got} != {real}")

    def test_deterministic(self):
        again, _ = synthesize(ROWS)
        self.assertEqual(json.dumps(DOGS), json.dumps(again))

    def test_floors(self):
        per_country = Counter(d["country"] for d in DOGS)
        for r in ROWS:
            self.assertGreaterEqual(per_country[r["country"]], FLOOR, r["country"])
            for where in ("shelter", "street"):
                if r[f"dogs_{where}"]:
                    self.assertGreaterEqual(CELLS[(r["country"], where)], CELL_FLOOR)

    def test_schema(self):
        last = f"{SNAPSHOT[0]}-{SNAPSHOT[1]:02d}"
        ids = set()
        for d in DOGS:
            self.assertNotIn(d["id"], ids)
            ids.add(d["id"])
            self.assertIn(d["where"], ("shelter", "street"))
            self.assertIn(d["reason"], P.REASONS)
            if d["where"] == "street":
                self.assertIn(d["reason"], P.STREET_REASONS)
            self.assertIn(d["sex"], ("male", "female"))
            self.assertIn(d["name"], NAMES[d["country"]][d["sex"][0]])
            self.assertIn(d["size"], ("small", "medium", "large"))
            self.assertIn(d["earType"], ("prick", "semi", "drop", "rose"))
            self.assertIn(d["coat"]["base"], P.COAT_COLORS)
            self.assertTrue(0 <= d["monthsHomeless"] <= MAX_MONTHS)
            self.assertTrue("2014-01" <= d["since"] <= last, d["since"])
            self.assertGreaterEqual(d["ageMonths"], d["monthsHomeless"])
            self.assertTrue(d["bio"].startswith(d["name"]))
            self.assertNotIn("{", d["bio"])

    def test_every_reason_appears(self):
        self.assertEqual(set(d["reason"] for d in DOGS), set(P.REASONS))


if __name__ == "__main__":
    unittest.main()
