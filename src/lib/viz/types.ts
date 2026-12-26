export const REASONS = [
  "born_street",
  "lost",
  "abandoned",
  "surrendered",
  "rescued",
  "returned",
] as const;
export type Reason = (typeof REASONS)[number];

export type Where = "shelter" | "street";
export type Size = "small" | "medium" | "large";
export type EarType = "prick" | "semi" | "drop" | "rose";
export type CoatColor = "black" | "brown" | "red" | "tan" | "cream" | "white" | "gray";
export type CoatPattern = "solid" | "patched" | "saddle" | "brindle" | "tricolor" | "mask";

export interface Dog {
  id: string;
  name: string;
  country: string;
  iso3: string;
  where: Where;
  reason: Reason;
  /** YYYY-MM the dog became homeless. */
  since: string;
  monthsHomeless: number;
  sex: "male" | "female";
  intact: boolean;
  ageMonths: number;
  size: Size;
  breed: string;
  breedGroup: string;
  coat: {
    base: CoatColor;
    secondary: CoatColor | null;
    pattern: CoatPattern;
    length: "short" | "medium" | "long";
  };
  earType: EarType;
  colorLabel: string;
  intakeType: string;
  bio: string;
  /** Real dogs this synthetic dog stands for. */
  weight: number;
}

export interface Country {
  name: string;
  iso3: string;
  /** world-atlas join key; empty for Kosovo, which joins on its name. */
  isoNum: string;
  lat: number;
  lng: number;
  population: number;
  populationYear: number;
  /** True when the index has no figure and the counts are estimated. */
  modeled: boolean;
  /** The indexed countries a modeled country's rates come from. */
  neighbors: string[];
  dogs: Record<Where, number>;
  sample: Record<Where, number>;
  reportUrl: string | null;
}

export interface CountryFile {
  source: { name: string; url: string; fetched: string };
  population: { name: string; url: string };
  gdp: { name: string; url: string };
  snapshot: string;
  seed: number;
  countries: Country[];
}

export interface Filters {
  reason: Reason | null;
  where: Where | null;
  country: string | null; // iso3
  perCapita: boolean;
}

export interface CountryValue {
  iso3: string;
  name: string;
  /** Weighted dog count, or dogs per 1,000 people when perCapita. */
  value: number;
  modeled: boolean;
}
