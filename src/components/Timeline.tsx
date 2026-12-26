"use client";

import * as d3 from "@/lib/viz/d3";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  binRange,
  monthLabel,
  stackByBin,
  type BinMode,
  type Stacked,
} from "@/lib/viz/aggregate";
import { REASON_COLOR, REASON_LABEL, TOKENS } from "@/lib/viz/palette";
import { useViz } from "@/lib/viz/store";
import { REASONS } from "@/lib/viz/types";
import { useDuration, useSize } from "@/lib/viz/useSize";
import { INTRO } from "@/lib/viz/useTween";
import { Tooltip, type TipState } from "./Tooltip";

const FIRST_MONTH = "2014-01";
const M = { top: 6, right: 2, bottom: 22, left: 2 };
/** Stacks are sized for at least this many rows, so a narrow filter doesn't
 *  blow a handful of dots up to the full column height. */
const MIN_LEVELS = 12;
/** Largest dot pitch, for the same reason. */
const MAX_STEP = 12;
/** Pick-up radius around a dot centre, beyond the dot itself. */
const HIT = { mouse: 6, touch: 18 };

/** 120 monthly columns need about 7px each; narrower charts group by quarter,
 *  and phones by year. */
function modeFor(width: number): BinMode {
  if (!width || width >= 860) return "month";
  return width >= 480 ? "quarter" : "year";
}

const HEIGHT: Record<BinMode, number> = { month: 240, quarter: 260, year: 320 };

/** Dots per row within a column, and the dot pitch, that make the dots as big
 *  as the width and height both allow. One per row is the Nobel look; wider
 *  bins become small waffles. */
function packing(bw: number, h: number, maxCount: number) {
  let best = { k: 1, s: 0 };
  for (let k = 1; k <= 12; k++) {
    const colW = k === 1 ? bw : bw * 0.86;
    const rows = Math.max(Math.ceil(maxCount / k), MIN_LEVELS);
    const s = Math.min(colW / k, h / rows, MAX_STEP);
    if (s > best.s + 0.01) best = { k, s };
  }
  return best;
}

interface Geo {
  g: SVGGElement;
  /** When the first-load sweep ends (performance.now() time), or 0. */
  introEnd: number;
  cx: (d: Stacked) => number;
  cy: (d: Stacked) => number;
  r: number;
  t: number;
  stacked: Stacked[];
}

export function Timeline() {
  const { filtered, meta, filters, setFilters, select, selected } = useViz();
  const [ref, size] = useSize<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const duration = useDuration();
  const [tip, setTip] = useState<TipState | null>(null);
  // Geometry from the last dot draw, read by the selection ring below.
  const geo = useRef<Geo | null>(null);
  const ringData = useRef<Stacked[] | null>(null);
  const drawn = useRef<{ stacked: Stacked[]; w: number; h: number } | null>(null);
  const pointerType = useRef("mouse");

  const mode = modeFor(size.width);
  const bins = useMemo(() => binRange(FIRST_MONTH, meta.snapshot, mode), [meta.snapshot, mode]);
  const { stacked, maxCount } = useMemo(() => stackByBin(filtered, mode), [filtered, mode]);

  useEffect(() => {
    if (!size.width || !svgRef.current) return;
    // The box's height follows the bin mode, so draw from that rather than the
    // measured height: the measurement lags a render behind, and its catch-up
    // would otherwise count as a resize and cut the first-load sweep short.
    const box = { width: size.width, height: HEIGHT[mode] };
    // React's dev-mode double effect redraws identical input; skipping keeps
    // the sweep from being interrupted too.
    const last = drawn.current;
    if (last && last.stacked === stacked && last.w === box.width && last.h === box.height) return;
    const intro = last === null;
    drawn.current = { stacked, w: box.width, h: box.height };

    const t = duration(box);
    const w = box.width - M.left - M.right;
    const h = box.height - M.top - M.bottom;
    const x = d3.scaleBand(bins, [0, w]);
    const bw = x.bandwidth();
    const { k, s } = packing(bw, h, maxCount);
    const r = Math.max(1.25, s / 2 - (k > 1 ? 0.45 : 0.6));
    const pad = (bw - k * s) / 2;
    const cx = (d: Stacked) => (x(d.bin) ?? 0) + pad + ((d.level % k) + 0.5) * s;
    const cy = (d: Stacked) => h - (Math.floor(d.level / k) + 0.5) * s;
    const binIndex = new Map(bins.map((b, i) => [b, i]));

    const svg = d3.select(svgRef.current).attr("width", box.width).attr("height", box.height);
    const g = svg
      .selectAll<SVGGElement, null>("g.plot")
      .data([null])
      .join("g")
      .attr("class", "plot")
      .attr("transform", `translate(${M.left},${M.top})`);

    // A tick at the first bin of each year, labelled with the year.
    const yearStarts = bins.filter((b, i) => i === 0 || b.slice(0, 4) !== bins[i - 1].slice(0, 4));
    const short = mode === "year" && bw < 30;
    g.selectAll<SVGGElement, null>("g.axis")
      .data([null])
      .join("g")
      .attr("class", "axis")
      .attr("transform", `translate(0,${h + 4})`)
      .call(
        d3
          .axisBottom(x)
          .tickValues(yearStarts)
          .tickFormat((b) => (short ? `’${b.slice(2, 4)}` : b.slice(0, 4)))
          .tickSize(mode === "year" ? 0 : 4)
          .tickPadding(4),
      )
      .call((a) => a.select(".domain").remove())
      .selectAll("text")
      .attr("text-anchor", mode === "year" ? "middle" : "start")
      .attr("dx", mode === "year" ? 0 : -bw / 2);

    const ease = d3.easeCubicInOut;
    g.selectAll<SVGCircleElement, Stacked>("circle.dot")
      .data(stacked, (d) => d.dog.id)
      .join(
        (enter) =>
          enter
            .append("circle")
            .attr("class", "dot")
            .attr("cx", cx)
            .attr("cy", h)
            .attr("r", intro && t ? 0 : r)
            .attr("fill", (d) => REASON_COLOR[d.dog.reason])
            .attr("pointer-events", "none")
            .call((e) =>
              intro && t
                ? // First load: the timeline fills in left to right, as if the
                  // years were passing, ending with the headline's count-up.
                  e
                    .transition()
                    .duration(700)
                    .delay(
                      (d) =>
                        ((binIndex.get(d.bin) ?? 0) / bins.length) * (INTRO - 700) +
                        Math.floor(d.level / k) * 4,
                    )
                    .ease(d3.easeCubicOut)
                    .attr("cy", cy)
                    .attr("r", r)
                : e
                    .transition()
                    .duration(t)
                    .delay((d) => (t ? Math.floor(d.level / k) * 18 : 0))
                    .ease(ease)
                    .attr("cy", cy),
            ),
        (update) =>
          update.call((u) =>
            u.transition().duration(t).ease(ease).attr("cx", cx).attr("cy", cy).attr("r", r),
          ),
        (exit) => exit.call((e) => e.transition().duration(t ? 300 : 0).attr("r", 0).remove()),
      );

    // One nearest-dot lookup for mouse and touch, instead of 1,436 listeners:
    // a tap only has to land near a dot, not on its 5px.
    const delaunay = stacked.length ? d3.Delaunay.from(stacked, cx, cy) : null;
    const nearest = (event: PointerEvent | MouseEvent, slack: number): Stacked | null => {
      if (!delaunay) return null;
      const [px, py] = d3.pointer(event, g.node());
      const i = delaunay.find(px, py);
      const d = stacked[i];
      return Math.hypot(cx(d) - px, cy(d) - py) <= r + slack ? d : null;
    };
    svg
      .on("pointerdown", (event: PointerEvent) => {
        pointerType.current = event.pointerType;
      })
      .on("pointermove", (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        const d = nearest(event, HIT.mouse);
        svg.style("cursor", d ? "pointer" : "");
        setTip(
          d
            ? {
                x: cx(d) + M.left,
                y: cy(d) + M.top - r,
                content: (
                  <>
                    <strong className="block">{d.dog.name}</strong>
                    {REASON_LABEL[d.dog.reason]} · {d.dog.country} · {monthLabel(d.dog.since)}
                  </>
                ),
              }
            : null,
        );
      })
      .on("pointerleave", () => setTip(null))
      .on("click", (event: MouseEvent) => {
        const touch = pointerType.current !== "mouse";
        const d = nearest(event, touch ? HIT.touch : HIT.mouse);
        if (d) select(d.dog.id, "chart");
      });

    geo.current = { g: g.node()!, introEnd: intro && t ? performance.now() + INTRO : 0, cx, cy, r, t: intro ? INTRO : t, stacked };
    // Run only on data or size changes; `duration` and the handlers are stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stacked, maxCount, size, bins, mode]);

  // The selected dog wears an ink ring, drawn on top. It grows in place for a
  // new selection, glides quickly between dogs on a click, and moves with the
  // dots (same 2s) when a filter change re-stacks them.
  useEffect(() => {
    const gm = geo.current;
    if (!gm) return;
    const sameData = ringData.current === gm.stacked;
    ringData.current = gm.stacked;
    // During the first-load sweep the ring waits for its dot to land. Timed
    // from the clock, so React's dev double effect lands on the same answer.
    const wait = Math.max(0, gm.introEnd - performance.now());
    const sel = gm.stacked.find((s) => s.dog.id === selected?.id);
    d3.select(gm.g)
      .selectAll<SVGCircleElement, Stacked>("circle.selected")
      .data(sel ? [sel] : [], () => "ring")
      .join((enter) =>
        enter
          .append("circle")
          .attr("class", "selected")
          .attr("fill", "none")
          .attr("stroke", TOKENS.ink)
          .attr("stroke-width", 2)
          .attr("pointer-events", "none")
          .attr("cx", gm.cx)
          .attr("cy", gm.cy)
          .attr("r", 0),
      )
      .raise()
      .transition()
      .delay(Math.max(0, wait - 250))
      .duration(wait ? 450 : sameData && gm.t ? 450 : gm.t)
      .ease(d3.easeCubicInOut)
      .attr("cx", gm.cx)
      .attr("cy", gm.cy)
      .attr("r", gm.r + 2.5);
  }, [selected?.id, stacked, maxCount, size, bins]);

  return (
    <section aria-labelledby="timeline-heading">
      <h2 id="timeline-heading" className="sr-only">
        When each dog became homeless
      </h2>
      {/* Phones: one row of chips that scrolls sideways. Wider: wraps. */}
      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 items-center gap-x-5 overflow-x-auto px-4 md:mx-0 md:mb-3 md:flex-wrap md:items-baseline md:gap-y-2 md:overflow-visible md:px-0">
        {REASONS.map((r) => {
          const active = filters.reason === r;
          const dim = filters.reason !== null && !active;
          return (
            <button
              key={r}
              type="button"
              aria-pressed={active}
              onClick={() => setFilters({ reason: active ? null : r })}
              className={`flex h-11 shrink-0 snap-start items-center gap-2 text-sm whitespace-nowrap transition-opacity duration-150 hover:opacity-100 md:h-auto ${dim ? "opacity-45" : ""} ${active ? "font-bold" : ""}`}
            >
              <span
                aria-hidden
                className="size-2.5 rounded-full"
                style={{ background: REASON_COLOR[r] }}
              />
              {REASON_LABEL[r]}
            </button>
          );
        })}
        <span className="ml-auto hidden text-xs text-muted md:inline">Became homeless</span>
      </div>
      <p className="mt-1 mb-2 text-xs text-muted md:hidden">Became homeless</p>
      <div ref={ref} className="relative w-full" style={{ height: HEIGHT[mode] }}>
        <svg
          ref={svgRef}
          className="chart block touch-manipulation"
          role="img"
          aria-label={`${filtered.length} dogs by the ${mode} they became homeless, ${monthLabel(FIRST_MONTH)} to ${monthLabel(meta.snapshot)}`}
        />
        <Tooltip tip={tip} containerWidth={size.width} />
      </div>
    </section>
  );
}
