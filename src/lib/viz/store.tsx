"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { byCountry, matches } from "./aggregate";
import type { Country, CountryFile, CountryValue, Dog, Filters } from "./types";

interface Viz {
  dogs: Dog[];
  countries: Country[];
  countryByIso: Map<string, Country>;
  meta: Omit<CountryFile, "countries">;
  filters: Filters;
  /** Dogs passing every filter: the timeline and the list. */
  filtered: Dog[];
  /** Per-country values ignoring the country filter: the map and the bars. */
  countryValues: CountryValue[];
  selected: Dog | null;
  setFilters: (patch: Partial<Filters>) => void;
  toggleCountry: (iso3: string) => void;
  select: (id: string) => void;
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
  const [selectedId, setSelectedId] = useState<string | null>(
    () => dogs[Math.floor(dogs.length * 0.37)]?.id ?? null,
  );

  const countryByIso = useMemo(() => new Map(countries.map((c) => [c.iso3, c])), [countries]);
  const filtered = useMemo(() => dogs.filter((d) => matches(d, filters)), [dogs, filters]);
  const countryValues = useMemo(
    () => byCountry(dogs, countries, filters),
    [dogs, countries, filters],
  );
  const byId = useMemo(() => new Map(dogs.map((d) => [d.id, d])), [dogs]);

  function apply(next: Filters) {
    const membership = next.reason !== filters.reason || next.where !== filters.where || next.country !== filters.country;
    setFilterState(next);
    if (membership) setSelectedId(pickRandom(dogs.filter((d) => matches(d, next))));
  }

  const value: Viz = {
    dogs,
    countries,
    countryByIso,
    meta,
    filters,
    filtered,
    countryValues,
    selected: selectedId ? (byId.get(selectedId) ?? null) : null,
    setFilters: (patch) => apply({ ...filters, ...patch }),
    toggleCountry: (iso3) => apply({ ...filters, country: filters.country === iso3 ? null : iso3 }),
    select: setSelectedId,
  };

  return <VizContext.Provider value={value}>{children}</VizContext.Provider>;
}
