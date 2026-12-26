"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { DURATION } from "./palette";

export interface Size {
  width: number;
  height: number;
}

/** Tracks an element's content box. */
export function useSize<T extends HTMLElement>(): [RefObject<T | null>, Size] {
  const ref = useRef<T>(null);
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return [ref, size];
}

/** Transition length for a draw: the full 2s for data changes, 0 when the
 *  draw was caused by a resize (so resizing redraws instead of replaying). */
export function useDuration() {
  const last = useRef<Size | null>(null);
  return (size: Size) => {
    const prev = last.current;
    last.current = size;
    if (prev && (prev.width !== size.width || prev.height !== size.height)) return 0;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : DURATION;
  };
}
