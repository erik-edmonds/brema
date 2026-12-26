"use client";

import * as d3 from "@/lib/viz/d3";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { useEffect, useMemo, useRef, useState } from "react";
import { feature, mesh } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import world from "world-atlas/countries-110m.json";
import { countCompact, countWords, modeledOn, perThousand } from "@/lib/viz/aggregate";
import { hatchFill } from "@/lib/viz/hatch";
import { TOKENS } from "@/lib/viz/palette";
import { useViz } from "@/lib/viz/store";
import type { Country, CountryValue } from "@/lib/viz/types";
import { useDuration, useSize } from "@/lib/viz/useSize";
import { Tooltip, type TipState } from "./Tooltip";

const topo = world as unknown as Topology<{ countries: GeometryCollection }>;
const ANTARCTICA = "010";
const allCountries = (
  feature(topo, topo.objects.countries) as FeatureCollection<Geometry, { name: string }>
).features.filter((f) => f.id !== ANTARCTICA);
const borders = mesh(topo, topo.objects.countries, (a, b) => a !== b);
/** world-atlas leaves a few features without an ISO number (Kosovo among
 *  them); those join on their name. */
const featureKey = (f: Feature<Geometry, { name: string }>) =>
  f.id != null ? String(f.id) : f.properties.name;
const countryKey = (c: Country) => c.isoNum || c.name;

interface Bubble {
  c: Country;
  v: CountryValue;
}

export function WorldMap() {
  const { countries, countryValues, filters, toggleCountry } = useViz();
  const [ref, size] = useSize<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const duration = useDuration();
  const [tip, setTip] = useState<TipState | null>(null);

  const byKey = useMemo(() => new Map(countries.map((c) => [countryKey(c), c])), [countries]);
  const valueByIso = useMemo(
    () => new Map(countryValues.map((v) => [v.iso3, v])),
    [countryValues],
  );

  useEffect(() => {
    if (!size.width || !svgRef.current) return;
    const t = duration(size);
    const { width: w, height: h } = size;
    const maxR = Math.max(18, w * 0.045);
    const pad = Math.round(maxR * 0.6);
    // Rates don't grow with country size, so per capita most bubbles sit near
    // the top of the scale; a smaller ceiling keeps Europe and southern Africa
    // from fusing into one blob.
    const bubbleMax = filters.perCapita ? maxR * 0.6 : maxR;
    const projection = d3
      .geoEquirectangular()
      .fitExtent(
        [
          [pad, 4],
          [w - pad, h - 4],
        ],
        { type: "FeatureCollection", features: allCountries },
      );
    const path = d3.geoPath(projection);
    const svg = d3.select(svgRef.current).attr("width", w).attr("height", h);

    svg
      .selectAll<SVGPathElement, null>("path.graticule")
      .data([null])
      .join("path")
      .attr("class", "graticule")
      .attr("d", path(d3.geoGraticule().step([20, 20])()) ?? "")
      .attr("fill", "none")
      .attr("stroke", TOKENS.rule);

    const active = filters.country;
    const hatch = hatchFill(svgRef.current, "hatch-map");
    const fillOf = (f: Feature<Geometry, { name: string }>) => {
      const c = byKey.get(featureKey(f));
      if (!c) return TOKENS.land;
      if (c.iso3 === active) return TOKENS.slate;
      return (valueByIso.get(c.iso3)?.value ?? 0) > 0 ? TOKENS.indexed : TOKENS.land;
    };

    svg
      .selectAll<SVGGElement, null>("g.land")
      .data([null])
      .join("g")
      .attr("class", "land")
      .selectAll<SVGPathElement, Feature<Geometry, { name: string }>>("path")
      .data(allCountries, featureKey)
      .join((enter) => enter.append("path").attr("fill", TOKENS.land))
      .attr("d", (f) => path(f) ?? "")
      .style("cursor", (f) => (byKey.has(featureKey(f)) ? "pointer" : "default"))
      .on("mouseenter", (event: MouseEvent, f) => {
        const c = byKey.get(featureKey(f));
        if (!c) return;
        d3.select(event.currentTarget as SVGPathElement).attr("fill", c.iso3 === active ? TOKENS.slate : TOKENS.indexedHover);
        showTip(c, projection);
      })
      .on("mouseleave", (event: MouseEvent, f) => {
        d3.select(event.currentTarget as SVGPathElement).attr("fill", fillOf(f));
        setTip(null);
      })
      .on("click", (_e, f) => {
        const c = byKey.get(featureKey(f));
        if (c) toggleCountry(c.iso3);
      })
      .transition()
      .duration(t)
      .attr("fill", fillOf);

    svg
      .selectAll<SVGGElement, null>("g.hatch")
      .data([null])
      .join("g")
      .attr("class", "hatch")
      .attr("pointer-events", "none")
      .selectAll<SVGPathElement, Feature<Geometry, { name: string }>>("path")
      .data(
        allCountries.filter((f) => byKey.get(featureKey(f))?.modeled),
        featureKey,
      )
      .join("path")
      .attr("d", (f) => path(f) ?? "")
      .attr("fill", hatch);

    svg
      .selectAll<SVGPathElement, null>("path.borders")
      .data([null])
      .join("path")
      .attr("class", "borders")
      .attr("d", path(borders) ?? "")
      .attr("fill", "none")
      .attr("stroke", TOKENS.surface)
      .attr("stroke-width", 0.6)
      .attr("pointer-events", "none");

    // Bubbles: area ∝ value, largest drawn first so small ones stay on top.
    const bubbles: Bubble[] = countries
      .map((c) => ({ c, v: valueByIso.get(c.iso3)! }))
      .sort((a, b) => b.v.value - a.v.value);
    const max = d3.max(bubbles, (b) => b.v.value) || 1;
    const radius = d3.scaleSqrt([0, max], [0, bubbleMax]);
    const at = (b: Bubble) => projection([b.c.lng, b.c.lat]) ?? [0, 0];
    const rOf = (b: Bubble) => (b.v.value > 0 ? Math.max(3, radius(b.v.value)) : 0);

    svg
      .selectAll<SVGGElement, null>("g.bubbles")
      .data([null])
      .join("g")
      .attr("class", "bubbles")
      .selectAll<SVGCircleElement, Bubble>("circle")
      .data(bubbles, (b) => b.c.iso3)
      .join((enter) => enter.append("circle").attr("r", 0))
      .order()
      .attr("cx", (b) => at(b)[0])
      .attr("cy", (b) => at(b)[1])
      .attr("fill", TOKENS.accent)
      .attr("stroke", (b) => (b.c.iso3 === active ? TOKENS.ink : TOKENS.surface))
      .attr("stroke-width", (b) => (b.c.iso3 === active ? 2 : 1.5))
      .attr("tabindex", 0)
      .attr("role", "button")
      .attr("aria-label", (b) => `${b.c.name}: ${label(b.v.value)}`)
      .style("cursor", "pointer")
      .on("mouseenter focus", (_e, b) => showTip(b.c, projection))
      .on("mouseleave blur", () => setTip(null))
      .on("click", (_e, b) => toggleCountry(b.c.iso3))
      .on("keydown", (event: KeyboardEvent, b) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          toggleCountry(b.c.iso3);
        }
      })
      .transition()
      .duration(t)
      .ease(d3.easeCubicInOut)
      .attr("fill-opacity", (b) => (active && b.c.iso3 !== active ? 0.3 : 0.88))
      .attr("r", rOf);

    function showTip(c: Country, proj: d3.GeoProjection) {
      const v = valueByIso.get(c.iso3)?.value ?? 0;
      const [x, y] = proj([c.lng, c.lat]) ?? [0, 0];
      // With a reason filter on, even an indexed country's figure comes from
      // the synthetic reasons.
      const fromReasons = filters.reason !== null && !c.modeled;
      setTip({
        x,
        y: y - (v > 0 ? rOf({ c, v: { iso3: c.iso3, name: c.name, value: v, modeled: c.modeled } }) : 0),
        content: (
          <>
            <strong className="block">{c.name}</strong>
            <span className="tabular block">
              {label(v)}
              {fromReasons ? " (modeled)" : ""}
            </span>
            {c.modeled ? (
              <span className="block text-surface/70">{modeledOn(c)}</span>
            ) : (
              !filters.where &&
              !fromReasons && (
                <span className="tabular block text-surface/70">
                  {countCompact(c.dogs.shelter)} in shelters · {countCompact(c.dogs.street)} on the
                  streets
                </span>
              )
            )}
          </>
        ),
      });
    }

    function label(v: number) {
      return filters.perCapita
        ? `${perThousand(v)} dogs per 1,000 people`
        : `${countWords(v)} dogs`;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, valueByIso, filters]);

  return (
    <div ref={ref} className="relative h-full w-full">
      <svg
        ref={svgRef}
        className="chart block"
        aria-label="World map of homeless dogs per country"
      />
      <ul className="pointer-events-none absolute bottom-0 left-0 flex gap-4 text-xs text-muted">
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="size-3 bg-indexed" />
          In the index
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="hatch-swatch size-3" />
          Modeled
        </li>
      </ul>
      <Tooltip tip={tip} containerWidth={size.width} />
    </div>
  );
}
