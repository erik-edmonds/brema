"use client";

import { countWords, weightedTotal } from "@/lib/viz/aggregate";
import { VizProvider, useViz } from "@/lib/viz/store";
import type { Country, CountryFile, Dog, Filters, Reason } from "@/lib/viz/types";
import { CountryBars } from "./CountryBars";
import { DogCard } from "./DogCard";
import { DogList } from "./DogList";
import { FilterBar } from "./FilterBar";
import { Timeline } from "./Timeline";
import { WorldMap } from "./WorldMap";

export function Dashboard({ dogs, file }: { dogs: Dog[]; file: CountryFile }) {
  return (
    <VizProvider dogs={dogs} file={file}>
      <main className="mx-auto max-w-[1280px] px-4 pt-10 pb-16 md:px-8">
        <Header />
        <div className="mt-8">
          <FilterBar />
        </div>
        <div className="mt-10">
          <Timeline />
        </div>
        <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-10">
          <div className="aspect-[2/1] md:col-span-2 lg:col-span-7 lg:aspect-auto lg:h-[440px]">
            <WorldMap />
          </div>
          <div className="h-[420px] md:order-2 lg:order-none lg:col-span-3 lg:h-[440px]">
            <DogList />
          </div>
          <div className="md:order-4 md:col-span-2 lg:order-none lg:col-span-7">
            <CountryBars />
          </div>
          <div className="md:order-3 lg:order-none lg:col-span-3">
            <DogCard />
          </div>
        </div>
      </main>
    </VizProvider>
  );
}

const REASON_PHRASE: Record<Reason, string> = {
  born_street: "born on the street",
  lost: "that were lost",
  abandoned: "that were abandoned",
  surrendered: "surrendered by their owners",
  rescued: "rescued from neglect",
  returned: "returned after adoption",
};

const WITH_THE = new Set(["United States", "United Kingdom", "Philippines"]);

function headline(total: number, f: Filters, country: Country | null, nCountries: number): string {
  // Only an indexed country with no reason filter is a measured number.
  const estimate = f.reason !== null || !country || country.modeled;
  const parts = [
    estimate ? `An estimated ${countWords(total)}` : countWords(total),
    f.where ? "dogs" : "homeless dogs",
  ];
  if (f.reason) parts.push(REASON_PHRASE[f.reason]);
  if (f.where) parts.push(f.where === "shelter" ? "in shelters" : "on the streets");
  parts.push(
    country
      ? `in ${WITH_THE.has(country.name) ? "the " : ""}${country.name}`
      : `across ${nCountries} countries`,
  );
  const s = parts.join(" ") + ".";
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function Header() {
  const { filtered, filters, countries, countryByIso, meta } = useViz();
  const country = filters.country ? (countryByIso.get(filters.country) ?? null) : null;
  const indexed = countries.filter((c) => !c.modeled).length;
  return (
    <header>
      <h1 className="font-display text-2xl font-extrabold [font-stretch:75%]">
        The world&rsquo;s homeless dogs
      </h1>
      <p className="tabular mt-3 max-w-[38ch] text-lg" aria-live="polite">
        {headline(weightedTotal(filtered), filters, country, countries.length)}
      </p>
      <p className="mt-3 max-w-[72ch] text-xs text-muted">
        Totals for {indexed} countries, split into shelter and street, come from the{" "}
        <a
          href={meta.source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-ink underline decoration-rule underline-offset-2 hover:decoration-accent"
        >
          {meta.source.name}
        </a>
        . The other {countries.length - indexed}, hatched on the map, are modeled on the three
        indexed countries closest in income and region. Population and GDP per head from the World
        Bank. Every individual dog is synthetic, drawn to match those totals, so reasons, ages and
        stories are modeled too.
      </p>
    </header>
  );
}
