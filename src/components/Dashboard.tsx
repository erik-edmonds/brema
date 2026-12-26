"use client";

import { countWords, weightedTotal } from "@/lib/viz/aggregate";
import { VizProvider, useViz } from "@/lib/viz/store";
import type { Country, CountryFile, Dog, Filters, Reason } from "@/lib/viz/types";
import { useTween } from "@/lib/viz/useTween";
import { CountryBars } from "./CountryBars";
import { DogCard } from "./DogCard";
import { DogList } from "./DogList";
import { DogPeek } from "./DogPeek";
import { FilterBar } from "./FilterBar";
import { MobileFilters } from "./FilterSheet";
import { Timeline } from "./Timeline";
import { WorldMap } from "./WorldMap";

export function Dashboard({ dogs, file }: { dogs: Dog[]; file: CountryFile }) {
  return (
    <VizProvider dogs={dogs} file={file}>
      <DashboardBody />
    </VizProvider>
  );
}

/** Phones read top to bottom: timeline, then the card (so a tapped dot's dog
 *  is right below it), map, bars, list. Tablets and desktops keep the grid. */
function DashboardBody() {
  const { filtered } = useViz();
  const total = weightedTotal(filtered);
  const tween = useTween(total);
  return (
    <main className="mx-auto max-w-[1280px] px-4 pt-8 pb-24 md:px-8 md:pt-10 md:pb-16">
      <Header total={total} shown={tween.value} started={tween.started} />
      <MobileFilters total={tween.value} />
      <div className="mt-8 hidden md:block">
        <FilterBar />
      </div>
      <div className="mt-6 md:mt-10">
        <Timeline />
      </div>
      <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2 md:gap-y-10 lg:grid-cols-10">
        <div className="order-2 md:order-1 md:col-span-2 lg:order-none lg:col-span-7 lg:h-[440px]">
          <WorldMap />
        </div>
        <div className="order-4 md:order-2 md:h-[420px] lg:order-none lg:col-span-3 lg:h-[440px]">
          <DogList />
        </div>
        <div className="order-3 md:order-4 md:col-span-2 lg:order-none lg:col-span-7">
          <CountryBars />
        </div>
        <div className="order-1 md:order-3 lg:order-none lg:col-span-3">
          <DogCard />
        </div>
      </div>
      <DogPeek />
    </main>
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

/** The headline sentence in three parts, so the number can count on its own. */
function headline(f: Filters, country: Country | null, nCountries: number) {
  // Only an indexed country with no reason filter is a measured number.
  const estimate = f.reason !== null || !country || country.modeled;
  const rest = [f.where ? "dogs" : "homeless dogs"];
  if (f.reason) rest.push(REASON_PHRASE[f.reason]);
  if (f.where) rest.push(f.where === "shelter" ? "in shelters" : "on the streets");
  rest.push(
    country
      ? `in ${WITH_THE.has(country.name) ? "the " : ""}${country.name}`
      : `across ${nCountries} countries`,
  );
  return { before: estimate ? "An estimated " : "", after: ` ${rest.join(" ")}.` };
}

function Header({ total, shown, started }: { total: number; shown: number; started: boolean }) {
  const { filters, countries, countryByIso, meta } = useViz();
  const country = filters.country ? (countryByIso.get(filters.country) ?? null) : null;
  const indexed = countries.filter((c) => !c.modeled).length;
  const { before, after } = headline(filters, country, countries.length);
  const number = (n: number) => (before ? countWords(n) : capitalize(countWords(n)));
  return (
    <header>
      <h1 className="font-display text-2xl font-extrabold [font-stretch:75%]">
        The world&rsquo;s homeless dogs
      </h1>
      {/* The counting number is for the eye; screen readers get the settled sentence. */}
      <p aria-hidden className="tabular mt-3 max-w-[38ch] text-lg">
        {before}
        <span className={started ? "" : "intro-pending"}>{number(started ? shown : total)}</span>
        {after}
      </p>
      <p className="sr-only" aria-live="polite">
        {before}
        {number(total)}
        {after}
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

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
