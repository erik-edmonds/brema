"use client";

import { useEffect, useRef, useState } from "react";
import { monthLabel } from "@/lib/viz/aggregate";
import { REASON_COLOR, REASON_LABEL } from "@/lib/viz/palette";
import { useViz } from "@/lib/viz/store";
import { usePhone } from "@/lib/viz/useMedia";

const PAGE = 20;

/** The table view of the timeline: every dog in the selection, newest first.
 *  Wider screens give it its own scroll box beside the map; phones show it in
 *  the page flow, a page of rows at a time, so nothing scrolls inside a scroll. */
export function DogList() {
  const { ordered: rows, filters, selected, select } = useViz();
  const phone = usePhone();
  const showCountry = !filters.country;
  const scroller = useRef<HTMLDivElement>(null);
  const [shownFor, setShownFor] = useState<{ rows: unknown; n: number }>({ rows, n: PAGE });
  // A new selection starts again from the first page.
  const shown = shownFor.rows === rows ? shownFor.n : PAGE;
  const visible = phone ? rows.slice(0, shown) : rows;

  // Keep the selected dog in view when it was picked somewhere else. Scrolls
  // only the list's own box: scrollIntoView would also move the page.
  useEffect(() => {
    const box = scroller.current;
    if (phone || !box) return;
    const row = box.querySelector<HTMLElement>(`[data-id="${selected?.id}"]`);
    if (!row) return;
    const head = box.querySelector("thead")?.getBoundingClientRect().height ?? 0;
    const b = box.getBoundingClientRect();
    const r = row.getBoundingClientRect();
    if (r.top < b.top + head) box.scrollTop += r.top - b.top - head;
    else if (r.bottom > b.bottom) box.scrollTop += r.bottom - b.bottom;
  }, [selected?.id, phone]);

  return (
    <section aria-labelledby="list-heading" className="flex h-full min-h-0 flex-col">
      <h2 id="list-heading" className="font-display text-lg font-bold [font-stretch:85%]">
        <span className="tabular">{rows.length.toLocaleString("en-US")}</span>{" "}
        {rows.length === 1 ? "dog" : "dogs"}
      </h2>
      <div
        ref={scroller}
        className="relative mt-2 border-t border-rule md:min-h-0 md:flex-1 md:overflow-y-auto"
      >
        <table className="w-full border-collapse text-sm">
          <thead className="bg-surface text-left text-xs text-muted md:sticky md:top-0">
            <tr>
              <th scope="col" className="py-2 pr-2 font-normal">Name</th>
              {showCountry && <th scope="col" className="py-2 pr-2 font-normal">Country</th>}
              <th scope="col" className="py-2 text-right font-normal">Since</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((d) => {
              const isSel = d.id === selected?.id;
              return (
                <tr
                  key={d.id}
                  data-id={d.id}
                  onClick={() => select(d.id)}
                  className={`cursor-pointer border-t border-rule transition-colors duration-150 ${isSel ? "bg-surface-2" : "hover:bg-surface-2"}`}
                >
                  <td className="py-2.5 pr-2 md:py-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        select(d.id);
                      }}
                      aria-current={isSel || undefined}
                      className="flex items-center gap-2 text-left"
                    >
                      <span
                        aria-hidden
                        className="size-2 shrink-0 rounded-full"
                        style={{ background: REASON_COLOR[d.reason] }}
                      />
                      <span className={isSel ? "font-bold" : ""}>{d.name}</span>
                      <span className="sr-only">, {REASON_LABEL[d.reason]}</span>
                    </button>
                  </td>
                  {showCountry && <td className="py-2.5 pr-2 text-muted md:py-1.5">{d.country}</td>}
                  <td className="tabular py-2.5 text-right whitespace-nowrap text-muted md:py-1.5">{monthLabel(d.since)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {phone && shown < rows.length && (
        <button
          type="button"
          onClick={() => setShownFor({ rows, n: shown + PAGE })}
          className="mt-1 h-11 self-start text-sm font-bold underline decoration-rule underline-offset-4 hover:decoration-accent"
        >
          Show {Math.min(PAGE, rows.length - shown)} more
        </button>
      )}
    </section>
  );
}
