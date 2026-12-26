import { REASONS, type Country, type CountryValue, type Dog, type Filters } from "./types";

const REASON_RANK = Object.fromEntries(REASONS.map((r, i) => [r, i])) as Record<string, number>;

export function matches(d: Dog, f: Filters, ignoreCountry = false): boolean {
  if (f.reason && d.reason !== f.reason) return false;
  if (f.where && d.where !== f.where) return false;
  if (!ignoreCountry && f.country && d.iso3 !== f.country) return false;
  return true;
}

/** Weighted totals per country. Like a crossfilter group, it ignores the
 *  country filter itself, so the map and bars keep every country in view and
 *  highlight the active one. */
export function byCountry(dogs: Dog[], countries: Country[], f: Filters): CountryValue[] {
  const sums = new Map<string, number>();
  for (const d of dogs) {
    if (!matches(d, f, true)) continue;
    sums.set(d.iso3, (sums.get(d.iso3) ?? 0) + d.weight);
  }
  return countries
    .map((c) => {
      const raw = sums.get(c.iso3) ?? 0;
      return {
        iso3: c.iso3,
        name: c.name,
        value: f.perCapita ? (raw / c.population) * 1000 : raw,
        modeled: c.modeled,
      };
    })
    .sort((a, b) => b.value - a.value);
}

export function weightedTotal(dogs: Dog[]): number {
  let t = 0;
  for (const d of dogs) t += d.weight;
  return t;
}

/** Every month from `first` to `last` inclusive, as YYYY-MM. */
export function monthRange(first: string, last: string): string[] {
  const [y0, m0] = first.split("-").map(Number);
  const [y1, m1] = last.split("-").map(Number);
  const out: string[] = [];
  for (let i = y0 * 12 + m0 - 1; i <= y1 * 12 + m1 - 1; i++) {
    out.push(`${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`);
  }
  return out;
}

/** How the timeline groups dogs: by month on desktop, by quarter or year when
 *  the chart is too narrow for 120 columns. */
export type BinMode = "month" | "quarter" | "year";

/** "2019-07" -> "2019-07" | "2019-Q3" | "2019". */
export function binOf(ym: string, mode: BinMode): string {
  if (mode === "month") return ym;
  const y = ym.slice(0, 4);
  return mode === "year" ? y : `${y}-Q${Math.ceil(Number(ym.slice(5, 7)) / 3)}`;
}

/** Every bin from `first` to `last` inclusive, in order. */
export function binRange(first: string, last: string, mode: BinMode): string[] {
  const out: string[] = [];
  for (const m of monthRange(first, last)) {
    const b = binOf(m, mode);
    if (out[out.length - 1] !== b) out.push(b);
  }
  return out;
}

export interface Stacked {
  dog: Dog;
  bin: string;
  /** Position in its bin's stack, 0 at the baseline. */
  level: number;
}

/** Dogs grouped by bin, each bin stacked in reason order (the Nobel viz
 *  stacked each year's winners by category). */
export function stackByBin(dogs: Dog[], mode: BinMode): { stacked: Stacked[]; maxCount: number } {
  const groups = new Map<string, Dog[]>();
  for (const d of dogs) {
    const key = binOf(d.since, mode);
    const g = groups.get(key);
    if (g) g.push(d);
    else groups.set(key, [d]);
  }
  const stacked: Stacked[] = [];
  let maxCount = 0;
  for (const [bin, g] of groups) {
    g.sort((a, b) => REASON_RANK[a.reason] - REASON_RANK[b.reason] || a.id.localeCompare(b.id));
    g.forEach((dog, level) => stacked.push({ dog, bin, level }));
    maxCount = Math.max(maxCount, g.length);
  }
  return { stacked, maxCount };
}

/** The list's order, newest first; the card's swipe follows it too. */
export function newestFirst(dogs: Dog[]): Dog[] {
  return [...dogs].sort((a, b) => b.since.localeCompare(a.since) || a.name.localeCompare(b.name));
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function monthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

export function ageLabel(months: number): string {
  if (months < 12) return `${months} month${months === 1 ? "" : "s"}`;
  const y = Math.floor(months / 12);
  return `${y} year${y === 1 ? "" : "s"}`;
}

/** 60,500,000 -> "60.5 million"; 18,700 -> "18,700". For sentences. */
export function countWords(n: number): string {
  if (n >= 999_500) return `${trim(n / 1e6)} million`;
  const step = n >= 1e4 ? 100 : 1;
  return (Math.round(n / step) * step).toLocaleString("en-US");
}

/** For tooltips and labels: 60.5M, 18.7K, 940. */
export function countCompact(n: number): string {
  if (n >= 1e6) return `${trim(n / 1e6)}M`;
  if (n >= 1e3) return `${trim(n / 1e3)}K`;
  return String(Math.round(n));
}

export function perThousand(n: number): string {
  return n >= 10 ? n.toFixed(0) : n >= 1 ? n.toFixed(1) : n.toFixed(2);
}

/** "Modeled on Mexico, Brazil and Turkey" for a modeled country. */
export function modeledOn(c: Country): string {
  const n = c.neighbors;
  const list = n.length > 1 ? `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}` : n.join("");
  return `Modeled on ${list}`;
}

function trim(n: number): string {
  return n >= 100 ? n.toFixed(0) : n.toFixed(1).replace(/\.0$/, "");
}
