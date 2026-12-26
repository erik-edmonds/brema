"use client";

import * as d3 from "@/lib/viz/d3";
import { useEffect, useRef, useState } from "react";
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

/** A column with a 4px rounded data end and a square baseline. */
function column(x: number, y: number, w: number, base: number): string {
  const hgt = base - y;
  const r = Math.min(CAP, w / 2, hgt);
  return `M${x},${base}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${base}Z`;
}

export function CountryBars() {
  const { countryValues, countryByIso, filters, toggleCountry } = useViz();
  const [ref, size] = useSize<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const duration = useDuration();
  const [tip, setTip] = useState<TipState | null>(null);

  useEffect(() => {
    if (!size.width || !svgRef.current) return;
    const t = duration(size);
    const w = size.width - M.left - M.right;
    const data = countryValues;
    const rotate = w / data.length < ROTATE_BELOW;
    const vertical = w / data.length < VERTICAL_BELOW;
    const hatch = hatchFill(svgRef.current, "hatch-bars");
    const h = size.height - M.top - (rotate ? M.bottom + 14 : M.bottom);
    const x = d3.scaleBand(data.map((d) => d.iso3), [0, w]).paddingInner(0.25).paddingOuter(0.1);
    const bw = Math.min(MAX_BAR, x.bandwidth());
    const y = d3.scaleLinear([0, d3.max(data, (d) => d.value) || 1], [h, 0]).nice(4);
    const bx = (d: CountryValue) => (x(d.iso3) ?? 0) + (x.bandwidth() - bw) / 2;
    const fmt = (v: number) => (filters.perCapita ? perThousand(v) : countCompact(v));
    const ease = d3.easeCubicInOut;
    const active = filters.country;

    const svg = d3.select(svgRef.current).attr("width", size.width).attr("height", size.height);
    const g = svg
      .selectAll<SVGGElement, null>("g.plot")
      .data([null])
      .join("g")
      .attr("class", "plot")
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
      .text(filters.perCapita ? "Dogs per 1,000 people" : "Dogs");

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
      .on("click", (_e, d) => toggleCountry(d.iso3))
      .transition()
      .duration(t)
      .ease(ease)
      .attr("fill", (d) => (d.iso3 === active ? TOKENS.accent : active ? TOKENS.indexed : TOKENS.slate))
      .attr("d", (d) => column(bx(d), y(d.value), bw, h));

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
      .transition()
      .duration(t)
      .ease(ease)
      .attr("d", (d) => column(bx(d), y(d.value), bw, h));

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
  }, [size, countryValues, filters]);

  return (
    // 74 columns need about 10px each; narrower screens scroll sideways, like the timeline.
    <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
      <div ref={ref} className="relative h-[300px] w-full min-w-[800px]">
        <svg
          ref={svgRef}
          className="chart block"
          role="img"
          aria-label={`Homeless dogs by country${filters.perCapita ? ", per 1,000 people" : ""}`}
        />
        <Tooltip tip={tip} containerWidth={size.width} />
      </div>
    </div>
  );
}
