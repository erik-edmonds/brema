"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { byCountry, matches, newestFirst } from "./aggregate";
import type { Country, CountryFile, CountryValue, Dog, Filters } from "./types";

/** Where the selected dog was picked: a chart (timeline dot, map, bar), the
 *  card's own swipe or buttons, the list, or a filter change's random pick.
 *  The phone peek bar only answers picks made on a chart. */
export type PickSource = "chart" | "card" | "list" | "filter" | "initial";

interface Viz {
  dogs: Dog[];
  countries: Country[];
  countryByIso: Map<string, Country>;
  meta: Omit<CountryFile, "countries">;
  filters: Filters;
  /** Dogs passing every filter: the timeline and the list. */
  filtered: Dog[];
  /** `filtered`, newest first: the list's rows and the card's swipe order. */
  ordered: Dog[];
  /** Per-country values ignoring the country filter: the map and the bars. */
  countryValues: CountryValue[];
  selected: Dog | null;
  /** Bumped on every pick, with where it came from. */
  pick: { source: PickSource; n: number };
  setFilters: (patch: Partial<Filters>, source?: PickSource) => void;
  toggleCountry: (iso3: string, source?: PickSource) => void;
  select: (id: string, source?: PickSource) => void;
}

const VizContext = createContext<Viz | null>(null);

export function useViz(): Viz {
  const v = useContext(VizContext);
  if (!v) throw new Error("useViz outside <VizProvider>");
  return v;
}

const INITIAL: Filters = { reason: null, where: null, country: null, perCapita: false };

function pickRandom(dogs: Dog[]): string | null {
  return dogs.length ? dogs[Math.floor(Math.random() * dogs.length)].id : null;
}

export function VizProvider({
  dogs,
  file,
  children,
}: {
  dogs: Dog[];
  file: CountryFile;
  children: ReactNode;
}) {
  const { countries, ...meta } = file;
  const [filters, setFilterState] = useState<Filters>(INITIAL);
  // A fixed first pick keeps the server and client render identical; after
  // that, like the Nobel viz, every filter change shows a random dog from the
  // new selection.
  const [selection, setSelection] = useState<{ id: string | null; source: PickSource; n: number }>(
    () => ({ id: dogs[Math.floor(dogs.length * 0.37)]?.id ?? null, source: "initial", n: 0 }),
  );

  const countryByIso = useMemo(() => new Map(countries.map((c) => [c.iso3, c])), [countries]);
  const filtered = useMemo(() => dogs.filter((d) => matches(d, filters)), [dogs, filters]);
  const ordered = useMemo(() => newestFirst(filtered), [filtered]);
  const countryValues = useMemo(
    () => byCountry(dogs, countries, filters),
    [dogs, countries, filters],
  );
  const byId = useMemo(() => new Map(dogs.map((d) => [d.id, d])), [dogs]);

  const choose = (id: string | null, source: PickSource) =>
    setSelection((s) => ({ id, source, n: s.n + 1 }));

  function apply(next: Filters, source: PickSource) {
    const membership = next.reason !== filters.reason || next.where !== filters.where || next.country !== filters.country;
    setFilterState(next);
    if (membership) choose(pickRandom(dogs.filter((d) => matches(d, next))), source);
  }

  const value: Viz = {
    dogs,
    countries,
    countryByIso,
    meta,
    filters,
    filtered,
    ordered,
    countryValues,
    selected: selection.id ? (byId.get(selection.id) ?? null) : null,
    pick: { source: selection.source, n: selection.n },
    setFilters: (patch, source = "filter") => apply({ ...filters, ...patch }, source),
    toggleCountry: (iso3, source = "filter") =>
      apply({ ...filters, country: filters.country === iso3 ? null : iso3 }, source),
    select: (id, source = "list") => choose(id, source),
  };

  return <VizContext.Provider value={value}>{children}</VizContext.Provider>;
}
