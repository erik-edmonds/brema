"use client";

import { useSyncExternalStore } from "react";

/** A media query as live state. `fallback` is what the server renders (and
 *  what the first client render matches), so pick the desktop answer. */
export function useMedia(query: string, fallback: boolean): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => fallback,
  );
}

/** A mouse or trackpad: hover tooltips make sense. */
export const useCanHover = () => useMedia("(hover: hover) and (pointer: fine)", true);

/** Below the md breakpoint (700px). */
export const usePhone = () => useMedia("(max-width: 699.98px)", false);

export const useReducedMotion = () => useMedia("(prefers-reduced-motion: reduce)", false);

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
