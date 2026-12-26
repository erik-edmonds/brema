"use client";

import * as d3 from "@/lib/viz/d3";
import type { Feature, FeatureCollection, Geometry, Polygon } from "geojson";
import { useEffect, useMemo, useRef, useState } from "react";
import { feature, mesh } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import world from "world-atlas/countries-110m.json";
import { countCompact, countWords, modeledOn, perThousand } from "@/lib/viz/aggregate";
import { hatchFill } from "@/lib/viz/hatch";
import { TOKENS } from "@/lib/viz/palette";
import { REGIONS, type RegionId } from "@/lib/viz/regions";
import { useViz } from "@/lib/viz/store";
import type { Country, CountryValue, Filters } from "@/lib/viz/types";
import { prefersReducedMotion, useCanHover } from "@/lib/viz/useMedia";
import { useDuration, useSize, type Size } from "@/lib/viz/useSize";
import { Tooltip, type TipState } from "./Tooltip";

type Land = Feature<Geometry, { name: string }>;

const topo = world as unknown as Topology<{ countries: GeometryCollection }>;
const ANTARCTICA = "010";
const allCountries = (
  feature(topo, topo.objects.countries) as FeatureCollection<Geometry, { name: string }>
).features.filter((f) => f.id !== ANTARCTICA);
const borders = mesh(topo, topo.objects.countries, (a, b) => a !== b);
/** world-atlas leaves a few features without an ISO number (Kosovo among
 *  them); those join on their name. */
const featureKey = (f: Land) => (f.id != null ? String(f.id) : f.properties.name);
const countryKey = (c: Country) => c.isoNum || c.name;
const featureByKey = new Map(allCountries.map((f) => [featureKey(f), f]));

const FLIGHT = 1200;
const MAX_ZOOM = 8;
/** Pick-up distance beyond a bubble's edge. */
const SLACK = { mouse: 12, touch: 24 };

interface Bubble {
  c: Country;
  v: CountryValue;
  /** Projected centre at zoom 1. */
  px: number;
  py: number;
  r: number;
}

interface Scene {
  svg: SVGSVGElement;
  zoom: d3.ZoomBehavior<SVGSVGElement, unknown>;
  regionTransform: (id: RegionId) => d3.ZoomTransform;
  countryTransform: (iso3: string) => d3.ZoomTransform;
}

type Bounds = [[number, number], [number, number]];

/** Projected bounds of a country's main landmass: parts under a quarter of
 *  the largest (French Guiana, Alaska, Hawaii) don't stretch the frame. */
function mainBounds(f: Land, path: d3.GeoPath): Bounds {
  const g = f.geometry;
  if (g.type !== "MultiPolygon") return path.bounds(f);
  const parts = g.coordinates.map((coordinates) => {
    const p: Polygon = { type: "Polygon", coordinates };
    return { b: path.bounds(p), a: path.area(p) };
  });
  const big = Math.max(...parts.map((p) => p.a));
  const keep = parts.filter((p) => p.a >= big * 0.25);
  return [
    [Math.min(...keep.map((p) => p.b[0][0])), Math.min(...keep.map((p) => p.b[0][1]))],
    [Math.max(...keep.map((p) => p.b[1][0])), Math.max(...keep.map((p) => p.b[1][1]))],
  ];
}

function valueLabel(v: number, f: Filters) {
  return f.perCapita ? `${perThousand(v)} dogs per 1,000 people` : `${countWords(v)} dogs`;
}

export function WorldMap() {
  const { countries, countryByIso, countryValues, filters, toggleCountry } = useViz();
  const canHover = useCanHover();
  const [ref, size] = useSize<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const duration = useDuration();
  const [tip, setTip] = useState<TipState | null>(null);
  // Bumped on every chip press, so pressing the current region again still flies.
  const [regionPick, setRegionPick] = useState<{ id: RegionId; n: number }>({ id: "world", n: 0 });
  const scene = useRef<Scene | null>(null);
  const drawn = useRef<{ values: unknown; filters: Filters; w: number; h: number } | null>(null);

  const byKey = useMemo(() => new Map(countries.map((c) => [countryKey(c), c])), [countries]);
  const valueByIso = useMemo(
    () => new Map(countryValues.map((v) => [v.iso3, v])),
    [countryValues],
  );

  useEffect(() => {
    const svgNode = svgRef.current;
    if (!size.width || !svgNode) return;
    const last = drawn.current;
    if (last && last.values === valueByIso && last.filters === filters && last.w === size.width && last.h === size.height) return;
    const intro = last === null;
    drawn.current = { values: valueByIso, filters, w: size.width, h: size.height };

    const t = duration(size);
    const { width: w, height: h } = size;
    const maxR = Math.max(18, w * 0.045);
    const pad = Math.round(maxR * 0.6);
    // Rates don't grow with country size, so per capita most bubbles sit near
    // the top of the scale; a smaller ceiling keeps Europe and southern Africa
    // from fusing into one blob.
    const bubbleMax = filters.perCapita ? maxR * 0.6 : maxR;
    const projection = d3.geoEquirectangular().fitExtent(
      [
        [pad, 4],
        [w - pad, h - 4],
      ],
      { type: "FeatureCollection", features: allCountries },
    );
    const path = d3.geoPath(projection);
    const svg = d3.select(svgNode).attr("width", w).attr("height", h);
    const hatch = hatchFill(svgNode, "hatch-map");
    const active = filters.country;

    // Everything geographic zooms as one layer; strokes keep their width.
    const zg = svg.selectAll<SVGGElement, null>("g.zoom").data([null]).join("g").attr("class", "zoom");

    zg.selectAll<SVGPathElement, null>("path.graticule")
      .data([null])
      .join("path")
      .attr("class", "graticule")
      .attr("d", path(d3.geoGraticule().step([20, 20])()) ?? "")
      .attr("fill", "none")
      .attr("stroke", TOKENS.rule)
      .attr("vector-effect", "non-scaling-stroke");

    const fillOf = (f: Land) => {
      const c = byKey.get(featureKey(f));
      if (!c) return TOKENS.land;
      if (c.iso3 === active) return TOKENS.slate;
      return (valueByIso.get(c.iso3)?.value ?? 0) > 0 ? TOKENS.indexed : TOKENS.land;
    };

    const land = zg
      .selectAll<SVGGElement, null>("g.land")
      .data([null])
      .join("g")
      .attr("class", "land")
      .selectAll<SVGPathElement, Land>("path")
      .data(allCountries, featureKey)
      .join((enter) => enter.append("path").attr("fill", TOKENS.land))
      .attr("d", (f) => path(f) ?? "");
    land.transition().duration(t).attr("fill", fillOf);

    zg.selectAll<SVGGElement, null>("g.hatch")
      .data([null])
      .join("g")
      .attr("class", "hatch")
      .attr("pointer-events", "none")
      .selectAll<SVGPathElement, Land>("path")
      .data(
        allCountries.filter((f) => byKey.get(featureKey(f))?.modeled),
        featureKey,
      )
      .join("path")
      .attr("d", (f) => path(f) ?? "")
      .attr("fill", hatch);

    zg.selectAll<SVGPathElement, null>("path.borders")
      .data([null])
      .join("path")
      .attr("class", "borders")
      .attr("d", path(borders) ?? "")
      .attr("fill", "none")
      .attr("stroke", TOKENS.surface)
      .attr("stroke-width", 0.6)
      .attr("vector-effect", "non-scaling-stroke")
      .attr("pointer-events", "none");

    // Bubbles sit above the zoom layer, placed by the zoom transform and
    // scaled by √k, so crowded regions spread out as you zoom in. Largest
    // first, so the small ones stay on top.
    const max = d3.max(countryValues, (v) => v.value) || 1;
    const radius = d3.scaleSqrt([0, max], [0, bubbleMax]);
    const bubbles: Bubble[] = countries
      .map((c) => {
        const v = valueByIso.get(c.iso3)!;
        const [px, py] = projection([c.lng, c.lat]) ?? [0, 0];
        return { c, v, px, py, r: v.value > 0 ? Math.max(3, radius(v.value)) : 0 };
      })
      .sort((a, b) => b.v.value - a.v.value);

    const bg = svg.selectAll<SVGGElement, null>("g.bubbles").data([null]).join("g").attr("class", "bubbles");
    const groups = bg
      .selectAll<SVGGElement, Bubble>("g.bubble")
      .data(bubbles, (b) => b.c.iso3)
      .join((enter) =>
        enter
          .append("g")
          .attr("class", "bubble")
          .call((g) =>
            g.append("circle").attr("r", 0).attr("vector-effect", "non-scaling-stroke"),
          ),
      )
      .order();
    groups
      .select<SVGCircleElement>("circle")
      .attr("fill", TOKENS.accent)
      .attr("stroke", (b) => (b.c.iso3 === active ? TOKENS.ink : TOKENS.surface))
      .attr("stroke-width", (b) => (b.c.iso3 === active ? 2 : 1.5))
      .attr("pointer-events", "none")
      .attr("tabindex", 0)
      .attr("role", "button")
      .attr("aria-label", (b) => `${b.c.name}: ${valueLabel(b.v.value, filters)}`)
      .on("focus", (_e, b) => showTip(b))
      .on("blur", () => setTip(null))
      .on("keydown", (event: KeyboardEvent, b) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          toggleCountry(b.c.iso3, "chart");
        }
      })
      .call((sel) =>
        intro && t
          ? // First load: bubbles grow in west to east, behind the timeline's sweep.
            sel
              .transition()
              .delay((b) => (b.px / w) * 1200)
              .duration(900)
              .ease(d3.easeCubicOut)
              .attr("fill-opacity", 0.88)
              .attr("r", (b) => b.r)
          : sel
              .transition()
              .duration(t)
              .ease(d3.easeCubicInOut)
              .attr("fill-opacity", (b) => (active && b.c.iso3 !== active ? 0.3 : 0.88))
              .attr("r", (b) => b.r),
      );

    const applyZoom = (tr: d3.ZoomTransform) => {
      zg.attr("transform", tr.toString());
      const s = Math.sqrt(tr.k);
      bg.selectAll<SVGGElement, Bubble>("g.bubble").attr(
        "transform",
        (b) => `translate(${tr.applyX(b.px)},${tr.applyY(b.py)}) scale(${s})`,
      );
      // Keep the stripes 4px apart at any zoom.
      svg.select("pattern#hatch-map").attr("patternTransform", `rotate(45) scale(${1 / tr.k})`);
    };

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, MAX_ZOOM])
      .extent([
        [0, 0],
        [w, h],
      ])
      .translateExtent([
        [0, 0],
        [w, h],
      ])
      .clickDistance(4)
      // A plain wheel scrolls the page and one finger scrolls the page;
      // ctrl/⌘ + wheel (and trackpad pinch), two fingers, or a drag move the map.
      .filter((event: Event) => {
        if (event.type === "wheel") return (event as WheelEvent).ctrlKey || (event as WheelEvent).metaKey;
        if (event.type.startsWith("touch")) return (event as TouchEvent).touches.length > 1;
        return !(event as MouseEvent).button && event.type !== "dblclick";
      })
      .on("zoom", (event: d3.D3ZoomEvent<SVGSVGElement, unknown>) => applyZoom(event.transform));
    svg.call(zoom).on("dblclick.zoom", null).style("touch-action", "pan-y");
    applyZoom(d3.zoomTransform(svgNode));

    // Hit test: the nearest bubble within reach wins, then the land under the
    // pointer. Small Balkan bubbles become easy to hit with a mouse or a thumb.
    const hitAt = (event: MouseEvent, slack: number): Country | null => {
      const tr = d3.zoomTransform(svgNode);
      const [px, py] = d3.pointer(event, svgNode);
      const s = Math.sqrt(tr.k);
      let best: Bubble | null = null;
      let bestD = Infinity;
      for (const b of bubbles) {
        if (!b.r) continue;
        const d = Math.hypot(tr.applyX(b.px) - px, tr.applyY(b.py) - py) - b.r * s;
        if (d <= slack && d < bestD) {
          best = b;
          bestD = d;
        }
      }
      if (best) return best.c;
      const target = event.target as Element;
      if (target.parentElement?.classList.contains("land")) {
        const f = d3.select<Element, Land>(target).datum();
        return byKey.get(featureKey(f)) ?? null;
      }
      return null;
    };

    function showTip(b: Bubble) {
      const tr = d3.zoomTransform(svgNode!);
      const c = b.c;
      const v = b.v.value;
      // With a reason filter on, even an indexed country's figure comes from
      // the synthetic reasons.
      const fromReasons = filters.reason !== null && !c.modeled;
      setTip({
        x: tr.applyX(b.px),
        y: tr.applyY(b.py) - b.r * Math.sqrt(tr.k),
        content: (
          <>
            <strong className="block">{c.name}</strong>
            <span className="tabular block">
              {valueLabel(v, filters)}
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

    let hovered: string | null = null;
    const setHover = (c: Country | null) => {
      const iso = c?.iso3 ?? null;
      const tr = d3.zoomTransform(svgNode);
      svg.style("cursor", c ? "pointer" : tr.k > 1.01 ? "grab" : "");
      if (iso === hovered) return;
      const prev = hovered;
      hovered = iso;
      land
        .filter((f) => {
          const k = byKey.get(featureKey(f))?.iso3;
          return k != null && (k === prev || k === iso);
        })
        .attr("fill", (f) => {
          const k = byKey.get(featureKey(f))?.iso3;
          return k === iso && k !== active ? TOKENS.indexedHover : fillOf(f);
        });
      const b = c && bubbles.find((x) => x.c.iso3 === c.iso3);
      if (b) showTip(b);
      else setTip(null);
    };

    let pointerType = "mouse";
    svg
      .on("pointerdown.hit", (event: PointerEvent) => {
        pointerType = event.pointerType;
      })
      .on("pointermove.hit", (event: PointerEvent) => {
        if (event.pointerType === "mouse") setHover(hitAt(event, SLACK.mouse));
      })
      .on("pointerleave.hit", () => setHover(null))
      .on("click.hit", (event: MouseEvent) => {
        const c = hitAt(event, pointerType === "mouse" ? SLACK.mouse : SLACK.touch);
        if (c) toggleCountry(c.iso3, "chart");
      });

    // Zoom targets for the flights below.
    const fit = ([[x0, y0], [x1, y1]]: Bounds, fill: number) => {
      const k = Math.max(1, Math.min(MAX_ZOOM, fill / Math.max((x1 - x0) / w, (y1 - y0) / h)));
      const tx = Math.min(0, Math.max(w - k * w, w / 2 - (k * (x0 + x1)) / 2));
      const ty = Math.min(0, Math.max(h - k * h, h / 2 - (k * (y0 + y1)) / 2));
      return d3.zoomIdentity.translate(tx, ty).scale(k);
    };
    scene.current = {
      svg: svgNode,
      zoom,
      regionTransform: (id) => {
        const box = REGIONS.find((r) => r.id === id)?.box;
        if (!box) return d3.zoomIdentity;
        const [x0, y0] = projection([box[0][0], box[1][1]]) ?? [0, 0];
        const [x1, y1] = projection([box[1][0], box[0][1]]) ?? [w, h];
        return fit([[x0, y0], [x1, y1]], 0.96);
      },
      countryTransform: (iso3) => {
        const c = countryByIso.get(iso3);
        const f = c && featureByKey.get(countryKey(c));
        if (f) return fit(mainBounds(f, path), 0.55);
        // Too small for the 110m atlas (Singapore): centre on the bubble.
        const [cx, cy] = c ? (projection([c.lng, c.lat]) ?? [w / 2, h / 2]) : [w / 2, h / 2];
        return fit([[cx - w / 24, cy - h / 24], [cx + w / 24, cy + h / 24]], 0.5);
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, valueByIso, filters]);

  // Flights: picking a country flies to it, clearing it flies back to the
  // current region, and a region chip flies there. A resize jumps instead.
  const flight = useRef<{ country: string | null; pickN: number; size: Size | null; focus: "country" | "region" }>({
    country: null,
    pickN: 0,
    size: null,
    focus: "region",
  });
  useEffect(() => {
    const sc = scene.current;
    if (!sc || !size.width) return;
    const f = flight.current;
    const resized = !f.size || f.size.width !== size.width || f.size.height !== size.height;
    if (filters.country !== f.country) f.focus = filters.country ? "country" : "region";
    else if (regionPick.n !== f.pickN) f.focus = "region";
    f.country = filters.country;
    f.pickN = regionPick.n;
    f.size = size;
    const target =
      f.focus === "country" && filters.country
        ? sc.countryTransform(filters.country)
        : sc.regionTransform(regionPick.id);
    const svg = d3.select(sc.svg);
    if (resized || prefersReducedMotion()) svg.interrupt("fly").call(sc.zoom.transform, target);
    else svg.transition("fly").duration(FLIGHT).ease(d3.easeCubicInOut).call(sc.zoom.transform, target);
  }, [filters.country, regionPick, size]);

  const activeCountry = filters.country ? countryByIso.get(filters.country) : undefined;

  return (
    <div className="flex h-full flex-col">
      <div
        role="group"
        aria-label="Zoom the map"
        className="no-scrollbar -mx-4 flex shrink-0 snap-x scroll-px-4 gap-x-5 overflow-x-auto px-4 md:mx-0 md:px-0"
      >
        {REGIONS.map((r) => {
          const on = regionPick.id === r.id;
          return (
            <button
              key={r.id}
              type="button"
              aria-pressed={on}
              onClick={() => setRegionPick((p) => ({ id: r.id, n: p.n + 1 }))}
              className={`h-11 shrink-0 snap-start border-b-2 text-sm whitespace-nowrap transition-colors duration-150 ${on ? "border-ink font-bold" : "border-transparent text-muted hover:text-ink"}`}
            >
              {r.label}
            </button>
          );
        })}
      </div>
      <div ref={ref} className="relative mt-2 aspect-[3/2] w-full md:aspect-[2/1] lg:aspect-auto lg:min-h-0 lg:flex-1">
        <svg ref={svgRef} className="chart block" aria-label="World map of homeless dogs per country" />
        {canHover && <Legend className="pointer-events-none absolute bottom-0 left-0" />}
        <Tooltip tip={tip} containerWidth={size.width} />
      </div>
      {/* Touch screens: the selected country's numbers sit under the map, in
          place of a tooltip; with nothing selected, the legend does. */}
      {!canHover && (
        <div className="mt-2 min-h-11 text-sm" aria-live="polite">
          {activeCountry ? (
            <Readout c={activeCountry} v={valueByIso.get(activeCountry.iso3)?.value ?? 0} filters={filters} />
          ) : (
            <Legend />
          )}
        </div>
      )}
    </div>
  );
}

function Legend({ className = "" }: { className?: string }) {
  return (
    <ul className={`flex gap-4 text-xs text-muted ${className}`}>
      <li className="flex items-center gap-1.5">
        <span aria-hidden className="size-3 bg-indexed" />
        In the index
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden className="hatch-swatch size-3" />
        Modeled
      </li>
    </ul>
  );
}

function Readout({ c, v, filters }: { c: Country; v: number; filters: Filters }) {
  const fromReasons = filters.reason !== null && !c.modeled;
  return (
    <p>
      <strong>{c.name}</strong>
      <span className="tabular">
        {" "}
        · {valueLabel(v, filters)}
        {fromReasons ? " (modeled)" : ""}
      </span>
      {c.modeled ? (
        <span className="block text-xs text-muted">{modeledOn(c)}</span>
      ) : (
        !filters.where &&
        !fromReasons && (
          <span className="tabular block text-xs text-muted">
            {countCompact(c.dogs.shelter)} in shelters · {countCompact(c.dogs.street)} on the streets
          </span>
        )
      )}
    </p>
  );
}
