import type { CoatColor, Reason, Where } from "./types";

/** Reason colours, in stack order. Validated with the dataviz skill's
 *  validate_palette.js against the page surface #EEF0EB (adjacent pairs):
 *  worst CVD ΔE 15.4, worst normal-vision ΔE 17.2. Lost (yellow) and returned
 *  (aqua) sit below 3:1 on the surface, so the legend labels them and the dog
 *  list is the table view. Never reorder without re-running the validator. */
export const REASON_COLOR: Record<Reason, string> = {
  born_street: "#257de0",
  lost: "#f2a600",
  abandoned: "#ec4647",
  surrendered: "#6a4ce2",
  rescued: "#008a17",
  returned: "#00b894",
};

export const REASON_LABEL: Record<Reason, string> = {
  born_street: "Born on the street",
  lost: "Lost",
  abandoned: "Abandoned",
  surrendered: "Surrendered by owner",
  rescued: "Rescued from neglect",
  returned: "Returned after adoption",
};

export const WHERE_LABEL: Record<Where, string> = {
  shelter: "In a shelter",
  street: "On the street",
};

/** Mirrors pipeline/priors.py COAT_COLORS. */
export const COAT_HEX: Record<CoatColor, string> = {
  black: "#22201e",
  brown: "#6b4630",
  red: "#a4552c",
  tan: "#c4935c",
  cream: "#e6cf9f",
  white: "#f2eee4",
  gray: "#8a8a86",
};

export const TOKENS = {
  surface: "#EEF0EB",
  ink: "#1B211F",
  muted: "#5A645F",
  accent: "#E4571E",
  slate: "#4E6A7A",
  land: "#D9DDD6",
  indexed: "#B9C4BC",
  indexedHover: "#A5B2A9",
  rule: "rgba(27, 33, 31, 0.12)",
  /** Stripes laid over a modeled country's fill, on the map and the bars. */
  hatch: "rgba(238, 240, 235, 0.85)",
};

export const DURATION = 2000;
