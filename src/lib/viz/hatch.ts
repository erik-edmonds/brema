import * as d3 from "@/lib/viz/d3";
import { TOKENS } from "./palette";

/** Adds (once) a 45° stripe pattern to an SVG and returns its fill URL. The
 *  stripes are drawn over a mark's own fill as a separate layer, so the mark
 *  keeps its colour transitions and a modeled country reads as "the same
 *  colour, but estimated". */
export function hatchFill(svg: SVGSVGElement, id: string): string {
  const s = d3.select(svg);
  const defs = s.selectAll<SVGDefsElement, null>("defs").data([null]).join("defs");
  defs
    .selectAll<SVGPatternElement, null>(`pattern#${id}`)
    .data([null])
    .join((enter) =>
      enter
        .append("pattern")
        .attr("id", id)
        .attr("patternUnits", "userSpaceOnUse")
        .attr("width", 4)
        .attr("height", 4)
        .attr("patternTransform", "rotate(45)")
        .call((p) =>
          p.append("rect").attr("width", 1.6).attr("height", 4).attr("fill", TOKENS.hatch),
        ),
    );
  return `url(#${id})`;
}
