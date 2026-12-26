"use client";

import * as d3 from "@/lib/viz/d3";
import { useEffect, useMemo, useRef, useState } from "react";
import { monthLabel, monthRange, stackByMonth, type Stacked } from "@/lib/viz/aggregate";
import { REASON_COLOR, REASON_LABEL, TOKENS } from "@/lib/viz/palette";
import { useViz } from "@/lib/viz/store";
import { REASONS } from "@/lib/viz/types";
import { useDuration, useSize } from "@/lib/viz/useSize";
import { Tooltip, type TipState } from "./Tooltip";

const FIRST_MONTH = "2014-01";
const M = { top: 6, right: 2, bottom: 22, left: 2 };
/** Stacks are sized for at least this many dots, so a narrow filter doesn't
 *  blow a handful of dots up to the full column height. */
const MIN_LEVELS = 12;

export function Timeline() {
  const { filtered, meta, filters, setFilters, select, selected } = useViz();
  const [ref, size] = useSize<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const duration = useDuration();
  const [tip, setTip] = useState<TipState | null>(null);
  // Geometry from the last dot draw, read by the selection ring below.
  const geo = useRef<{
    g: SVGGElement;
    cx: (d: Stacked) => number;
    cy: (d: Stacked) => number;
    r: number;
    t: number;
    stacked: Stacked[];
  } | null>(null);
  const ringData = useRef<Stacked[] | null>(null);

  const months = useMemo(() => monthRange(FIRST_MONTH, meta.snapshot), [meta.snapshot]);
  const { stacked, maxLevel } = useMemo(() => stackByMonth(filtered), [filtered]);

  useEffect(() => {
    if (!size.width || !svgRef.current) return;
    const t = duration(size);
    const w = size.width - M.left - M.right;
    const h = size.height - M.top - M.bottom;
    const x = d3.scaleBand(months, [0, w]);
    const bw = x.bandwidth();
    const step = Math.min(bw, h / Math.max(maxLevel, MIN_LEVELS));
    const r = Math.max(1.25, step / 2 - 0.6);
    const cx = (d: Stacked) => (x(d.month) ?? 0) + bw / 2;
    const cy = (d: Stacked) => h - (d.level + 0.5) * step;

    const svg = d3.select(svgRef.current).attr("width", size.width).attr("height", size.height);
    const g = svg
      .selectAll<SVGGElement, null>("g.plot")
      .data([null])
      .join("g")
      .attr("class", "plot")
      .attr("transform", `translate(${M.left},${M.top})`);

    g.selectAll<SVGGElement, null>("g.axis")
      .data([null])
      .join("g")
      .attr("class", "axis")
      .attr("transform", `translate(0,${h + 4})`)
      .call(
        d3
          .axisBottom(x)
          .tickValues(months.filter((m) => m.endsWith("-01")))
          .tickFormat((m) => m.slice(0, 4))
          .tickSize(4)
          .tickPadding(4),
      )
      .call((a) => a.select(".domain").remove())
      .selectAll("text")
      .attr("text-anchor", "start")
      .attr("dx", -bw / 2);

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
            .attr("r", r)
            .attr("fill", (d) => REASON_COLOR[d.dog.reason])
            .attr("stroke", "transparent")
            .attr("stroke-width", 3)
            .style("cursor", "pointer")
            .call((e) =>
              e
                .transition()
                .duration(t)
                .delay((d) => (t ? d.level * 18 : 0))
                .ease(ease)
                .attr("cy", cy),
            ),
        (update) =>
          update.call((u) =>
            u.transition().duration(t).ease(ease).attr("cx", cx).attr("cy", cy).attr("r", r),
          ),
        (exit) => exit.call((e) => e.transition().duration(t ? 300 : 0).attr("r", 0).remove()),
      )
      .on("mouseenter", (event: MouseEvent, d) => {
        const node = event.currentTarget as SVGCircleElement;
        setTip({
          x: Number(node.getAttribute("cx")) + M.left,
          y: Number(node.getAttribute("cy")) + M.top - r,
          content: (
            <>
              <strong className="block">{d.dog.name}</strong>
              {REASON_LABEL[d.dog.reason]} · {d.dog.country} · {monthLabel(d.month)}
            </>
          ),
        });
      })
      .on("mouseleave", () => setTip(null))
      .on("click", (_e, d) => select(d.dog.id));

    geo.current = { g: g.node()!, cx, cy, r, t, stacked };
    // Run only on data or size changes; `duration` and the handlers are stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stacked, maxLevel, size, months]);

  // The selected dog wears an ink ring, drawn on top. It grows in place for a
  // new selection, glides quickly between dogs on a click, and moves with the
  // dots (same 2s) when a filter change re-stacks them.
  useEffect(() => {
    const gm = geo.current;
    if (!gm) return;
    const sameData = ringData.current === gm.stacked;
    ringData.current = gm.stacked;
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
      .duration(sameData && gm.t ? 450 : gm.t)
      .ease(d3.easeCubicInOut)
      .attr("cx", gm.cx)
      .attr("cy", gm.cy)
      .attr("r", gm.r + 2.5);
  }, [selected?.id, stacked, maxLevel, size, months]);

  return (
    <section aria-labelledby="timeline-heading">
      <div className="mb-3 flex flex-wrap items-baseline gap-x-5 gap-y-2">
        <h2 id="timeline-heading" className="sr-only">
          When each dog became homeless
        </h2>
        {REASONS.map((r) => {
          const active = filters.reason === r;
          const dim = filters.reason !== null && !active;
          return (
            <button
              key={r}
              type="button"
              aria-pressed={active}
              onClick={() => setFilters({ reason: active ? null : r })}
              className={`flex items-center gap-2 text-sm transition-opacity duration-150 hover:opacity-100 ${dim ? "opacity-45" : ""}`}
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
        <span className="ml-auto text-xs text-muted">Became homeless</span>
      </div>
      <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <div ref={ref} className="relative h-[240px] min-w-[880px]">
          <svg
            ref={svgRef}
            className="chart block"
            role="img"
            aria-label={`${filtered.length} dogs by the month they became homeless, ${monthLabel(FIRST_MONTH)} to ${monthLabel(meta.snapshot)}`}
          />
          <Tooltip tip={tip} containerWidth={size.width} />
        </div>
      </div>
    </section>
  );
}
