"use client";

import { useEffect, useRef, useState } from "react";
import * as d3 from "@/lib/viz/d3";
import { prefersReducedMotion } from "./useMedia";
import { DURATION } from "./palette";

/** Length of the first-load count-up; the timeline's sweep ends at the same moment. */
export const INTRO = 2200;

/** A number that animates toward `target`: from 0 on first load (the intro),
 *  then from wherever it is to each new target in step with the charts' 2s
 *  transitions. `started` is false until the first frame, so the server-rendered
 *  value can stay hidden until the count-up takes over. */
export function useTween(target: number): { value: number; started: boolean } {
  const [state, setState] = useState({ value: target, started: false });
  const shown = useRef(target);
  // Flipped on the first animation frame, not in the effect body, so React's
  // dev-mode double effect doesn't eat the intro.
  const introDone = useRef(false);

  useEffect(() => {
    const intro = !introDone.current;
    const from = intro ? 0 : shown.current;
    const dur = prefersReducedMotion() ? 0 : intro ? INTRO : DURATION;
    // The intro keeps pace with the timeline's left-to-right sweep.
    const ease = intro ? d3.easeQuadInOut : d3.easeCubicInOut;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      introDone.current = true;
      const k = dur ? Math.min(1, (now - t0) / dur) : 1;
      const value = from + (target - from) * ease(k);
      shown.current = value;
      setState({ value, started: true });
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  return state;
}
