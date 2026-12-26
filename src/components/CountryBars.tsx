"use client";

import * as d3 from "@/lib/viz/d3";
import { useEffect, useMemo, useRef, useState } from "react";
import { countCompact, countWords, modeledOn, perThousand } from "@/lib/viz/aggregate";
import { hatchFill } from "@/lib/viz/hatch";
import { TOKENS } from "@/lib/viz/palette";
import { useViz } from "@/lib/viz/store";
import type { CountryValue } from "@/lib/viz/types";
import { useDuration, useSize } from "@/lib/viz/useSize";
import { Tooltip, type TipState } from "./Tooltip";

const M = { top: 22, right: 4, bottom: 24, left: 44 };
/** Below this band width the ISO codes no longer fit side by side, and below
 *  the second they no longer fit at an angle either. */
const ROTATE_BELOW = 30;
const VERTICAL_BELOW = 14;
const MAX_BAR = 24;
const CAP = 4;

/** Narrower than this, 74 columns can't carry readable labels: the chart turns
 *  into ranked horizontal rows with names and values. */
const HORIZONTAL_BELOW = 800;
const H = { top: 26, right: 56, bottom: 4, left: 128 };
const ROW = 32;
const ROW_BAR = 14;
const TOP_N = 10;
const SHORT: Record<string, string> = { "Bosnia and Herzegovina": "Bosnia and Herz." };

/** A column with a 4px rounded data end and a square baseline. */
function column(x: number, y: number, w: number, base: number): string {
  const hgt = base - y;
  const r = Math.min(CAP, w / 2, hgt);
  return `M${x},${base}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${base}Z`;
}

/** A row bar from x=0, square at the baseline, 4px rounded at the data end. */
function hbar(len: number, y: number, hgt: number): string {
  const r = Math.min(CAP, hgt / 2, len);
  return `M0,${y}H${len - r}Q${len},${y} ${len},${y + r}V${y + hgt - r}Q${len},${y + hgt} ${len - r},${y + hgt}H0Z`;
}

export function CountryBars() {
  const { countryValues, countryByIso, filters, toggleCountry } = useViz();
  const [ref, size] = useSize<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const duration = useDuration();
  const [tip, setTip] = useState<TipState | null>(null);
  const [showAll, setShowAll] = useState(false);
  const drawn = useRef<{ key: unknown[] } | null>(null);

  const horizontal = size.width > 0 && size.width < HORIZONTAL_BELOW;
  // Rows for the horizontal form: the top ten, plus the active country if it
  // ranks lower, or everything.
  const rows = useMemo(() => {
    if (showAll) return countryValues;
    const top = countryValues.slice(0, TOP_N);
    const a = filters.country ? countryValues.find((v) => v.iso3 === filters.country) : undefined;
    return a && !top.includes(a) ? [...top, a] : top;
  }, [countryValues, showAll, filters.country]);
  const height = horizontal ? H.top + rows.length * ROW + H.bottom : 300;

  useEffect(() => {
    const svgNode = svgRef.current;
    if (!size.width || !svgNode) return;
    // Draw from the height worked out above, not the measured one, which lags
    // a render behind and would count its catch-up as a resize.
    const box = { width: size.width, height };
    const key = [box.width, box.height, countryValues, filters, rows, horizontal];
    const last = drawn.current;
    if (last && last.key.every((k, i) => k === key[i])) return;
    const intro = last === null;
    drawn.current = { key };

    const t = duration(box);
    const ease = d3.easeCubicInOut;
    const active = filters.country;
    const hatch = hatchFill(svgNode, "hatch-bars");
    const fmt = (v: number) => (filters.perCapita ? perThousand(v) : countCompact(v));
    const fillOf = (d: CountryValue) =>
      d.iso3 === active ? TOKENS.accent : active ? TOKENS.indexed : TOKENS.slate;
    const svg = d3.select(svgNode).attr("width", box.width).attr("height", box.height);
    const title = filters.perCapita ? "Dogs per 1,000 people" : "Dogs";

    if (horizontal) {
      svg.selectAll("g.plot-v").remove();
      const w = size.width - H.left - H.right;
      const x = d3.scaleLinear([0, d3.max(rows, (d) => d.value) || 1], [0, w]);
      const y0 = (ROW - ROW_BAR) / 2;
      const g = svg
        .selectAll<SVGGElement, null>("g.plot-h")
        .data([null])
        .join("g")
        .attr("class", "plot-h")
        .attr("transform", `translate(${H.left},${H.top})`);

      g.selectAll<SVGTextElement, null>("text.y-title")
        .data([null])
        .join("text")
        .attr("class", "y-title")
        .attr("x", -H.left)
        .attr("y", -12)
        .text(title);

      const row = g
        .selectAll<SVGGElement, CountryValue>("g.row")
        .data(rows, (d) => d.iso3)
        .join(
          (enter) =>
            enter
              .append("g")
              .attr("class", "row")
              .attr("transform", (_d, i) => `translate(0,${i * ROW})`)
              .attr("opacity", 0)
              .call((e) => {
                // Everything but the hit rect lets taps through to it.
                e.append("rect").attr("class", "hit");
                e.append("text").attr("class", "name").attr("pointer-events", "none");
                e.append("path").attr("class", "bar").attr("pointer-events", "none").attr("fill", TOKENS.slate).attr("d", hbar(0, y0, ROW_BAR));
                e.append("path").attr("class", "bar-hatch").attr("pointer-events", "none").attr("d", hbar(0, y0, ROW_BAR));
                e.append("text").attr("class", "val tabular").attr("pointer-events", "none").attr("x", 6);
              }),
          (update) => update,
          (exit) => exit.transition().duration(t ? 300 : 0).attr("opacity", 0).remove(),
        );

      row
        .transition()
        .duration(t)
        .ease(ease)
        .attr("transform", (_d, i) => `translate(0,${i * ROW})`)
        .attr("opacity", 1);

      // The whole row is the tap target, not just the bar.
      row
        .select<SVGRectElement>("rect.hit")
        .attr("x", -H.left)
        .attr("width", size.width)
        .attr("height", ROW)
        .attr("fill", "transparent")
        .attr("tabindex", 0)
        .attr("role", "button")
        .attr("aria-pressed", (d) => String(d.iso3 === active))
        .attr("aria-label", (d) => `${d.name}: ${filters.perCapita ? `${perThousand(d.value)} dogs per 1,000 people` : `${countWords(d.value)} dogs`}`)
        .style("cursor", "pointer")
        .on("click", (_e, d) => toggleCountry(d.iso3, "chart"))
        .on("keydown", (event: KeyboardEvent, d) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            toggleCountry(d.iso3, "chart");
          }
        });

      row
        .select<SVGTextElement>("text.name")
        .attr("x", -10)
        .attr("y", ROW / 2)
        .attr("dy", "0.35em")
        .attr("text-anchor", "end")
        .attr("pointer-events", "none")
        .style("font-size", "14px")
        .style("fill", (d) => (d.iso3 === active || !active ? TOKENS.ink : TOKENS.muted))
        .style("font-weight", (d) => (d.iso3 === active ? "700" : "400"))
        .text((d) => SHORT[d.name] ?? d.name);

      const grow = (sel: d3.Selection<SVGPathElement, CountryValue, SVGGElement, unknown>) =>
        sel
          .transition()
          .delay((_d, i) => (intro && t ? i * 40 : 0))
          .duration(intro && t ? 900 : t)
          .ease(intro ? d3.easeCubicOut : ease)
          .attr("d", (d) => hbar(x(d.value), y0, ROW_BAR));
      row.select<SVGPathElement>("path.bar").call((s) => grow(s).attr("fill", fillOf));
      row.select<SVGPathElement>("path.bar-hatch").attr("fill", (d) => (d.modeled ? hatch : "none")).call(grow);

      row
        .select<SVGTextElement>("text.val")
        .attr("y", ROW / 2)
        .attr("dy", "0.35em")
        .attr("pointer-events", "none")
        .style("fill", TOKENS.ink)
        .text((d) => fmt(d.value))
        .transition()
        .delay((_d, i) => (intro && t ? i * 40 : 0))
        .duration(intro && t ? 900 : t)
        .ease(intro ? d3.easeCubicOut : ease)
        .attr("x", (d) => x(d.value) + 6);
      return;
    }

    svg.selectAll("g.plot-h").remove();
    const w = size.width - M.left - M.right;
    const data = countryValues;
    const rotate = w / data.length < ROTATE_BELOW;
    const vertical = w / data.length < VERTICAL_BELOW;
    const h = box.height - M.top - (rotate ? M.bottom + 14 : M.bottom);
    const x = d3.scaleBand(data.map((d) => d.iso3), [0, w]).paddingInner(0.25).paddingOuter(0.1);
    const bw = Math.min(MAX_BAR, x.bandwidth());
    const y = d3.scaleLinear([0, d3.max(data, (d) => d.value) || 1], [h, 0]).nice(4);
    const bx = (d: CountryValue) => (x(d.iso3) ?? 0) + (x.bandwidth() - bw) / 2;

    const g = svg
      .selectAll<SVGGElement, null>("g.plot-v")
      .data([null])
      .join("g")
      .attr("class", "plot-v")
      .attr("transform", `translate(${M.left},${M.top})`);

    g.selectAll<SVGGElement, null>("g.grid")
      .data([null])
      .join("g")
      .attr("class", "grid")
      .transition()
      .duration(t)
      .call(
        d3
          .axisLeft(y)
          .ticks(4)
          .tickSize(-w)
          .tickFormat((v) => (filters.perCapita ? d3.format("~f")(+v) : countCompact(+v))),
      )
      .call((a) => a.selectAll("text").attr("dx", -4));

    g.selectAll<SVGTextElement, null>("text.y-title")
      .data([null])
      .join("text")
      .attr("class", "y-title")
      .attr("x", -M.left)
      .attr("y", -10)
      .text(title);

    g.selectAll<SVGGElement, null>("g.axis")
      .data([null])
      .join("g")
      .attr("class", "axis")
      .attr("transform", `translate(0,${h})`)
      .transition()
      .duration(t)
      .ease(ease)
      .call(d3.axisBottom(x).tickSize(0).tickPadding(8))
      .call((a) => a.select(".domain").attr("stroke", "rgba(27,33,31,0.35)"))
      .selectAll<SVGTextElement, string>("text")
      .attr("text-anchor", rotate ? "end" : "middle")
      .attr("transform", vertical ? "rotate(-90)" : rotate ? "rotate(-60)" : null)
      .attr("x", vertical ? -8 : 0)
      .attr("y", vertical ? 0 : 8)
      .attr("dx", rotate && !vertical ? "-0.4em" : null)
      .attr("dy", vertical ? "0.32em" : rotate ? "0.2em" : "0.71em")
      .style("fill", (iso) => (iso === active ? TOKENS.ink : TOKENS.muted))
      .style("font-weight", (iso) => (iso === active ? "700" : "400"));

    const rise = (sel: d3.Selection<SVGPathElement, CountryValue, SVGGElement, unknown>) =>
      sel
        .transition()
        .delay((_d, i) => (intro && t ? i * 12 : 0))
        .duration(t)
        .ease(ease)
        .attr("d", (d) => column(bx(d), y(d.value), bw, h));

    g.selectAll<SVGPathElement, CountryValue>("path.bar")
      .data(data, (d) => d.iso3)
      .join((enter) =>
        enter
          .append("path")
          .attr("class", "bar")
          .attr("fill", TOKENS.slate)
          .attr("d", (d) => column(bx(d), h, bw, h)),
      )
      .style("cursor", "pointer")
      .on("mouseenter", (_e, d) => {
        const c = countryByIso.get(d.iso3);
        setTip({
          x: M.left + bx(d) + bw / 2,
          y: M.top + y(d.value),
          content: (
            <>
              <strong className="block">{d.name}</strong>
              <span className="tabular block">
                {filters.perCapita
                  ? `${perThousand(d.value)} dogs per 1,000 people`
                  : `${countWords(d.value)} dogs`}
              </span>
              {c?.modeled && <span className="block text-surface/70">{modeledOn(c)}</span>}
            </>
          ),
        });
      })
      .on("mouseleave", () => setTip(null))
      .on("click", (_e, d) => toggleCountry(d.iso3, "chart"))
      .call((s) => rise(s).attr("fill", fillOf));

    g.selectAll<SVGPathElement, CountryValue>("path.bar-hatch")
      .data(
        data.filter((d) => d.modeled),
        (d) => d.iso3,
      )
      .join((enter) =>
        enter
          .append("path")
          .attr("class", "bar-hatch")
          .attr("pointer-events", "none")
          .attr("fill", hatch)
          .attr("d", (d) => column(bx(d), h, bw, h)),
      )
      .call(rise);

    // One direct label: the active country's bar, or the tallest.
    const labelled = data.find((d) => d.iso3 === active) ?? data[0];
    g.selectAll<SVGTextElement, CountryValue>("text.value")
      .data(labelled && labelled.value > 0 ? [labelled] : [], () => "value")
      .join("text")
      .attr("class", "value tabular")
      .attr("text-anchor", "middle")
      .style("fill", TOKENS.ink)
      .style("font-weight", "700")
      .text((d) => fmt(d.value))
      .transition()
      .duration(t)
      .ease(ease)
      .attr("x", (d) => bx(d) + bw / 2)
      .attr("y", (d) => y(d.value) - 6);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, height, countryValues, filters, rows, horizontal]);

  return (
    <div>
      <div ref={ref} className="relative w-full" style={{ height }}>
        <svg
          ref={svgRef}
          className="chart block"
          role={horizontal ? "group" : "img"}
          aria-label={`Homeless dogs by country${filters.perCapita ? ", per 1,000 people" : ""}`}
        />
        {!horizontal && <Tooltip tip={tip} containerWidth={size.width} />}
      </div>
      {horizontal && countryValues.length > TOP_N && (
        <button
          type="button"
          aria-expanded={showAll}
          onClick={() => setShowAll((v) => !v)}
          className="mt-1 h-11 text-sm font-bold underline decoration-rule underline-offset-4 hover:decoration-accent"
        >
          {showAll ? `Show the top ${TOP_N}` : `Show all ${countryValues.length}`}
        </button>
      )}
    </div>
  );
}
