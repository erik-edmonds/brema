"use client";

import { useEffect, useMemo, useRef } from "react";
import { monthLabel } from "@/lib/viz/aggregate";
import { REASON_COLOR, REASON_LABEL } from "@/lib/viz/palette";
import { useViz } from "@/lib/viz/store";

/** The table view of the timeline: every dog in the selection, newest first. */
export function DogList() {
  const { filtered, filters, selected, select } = useViz();
  const showCountry = !filters.country;
  const rows = useMemo(
    () => [...filtered].sort((a, b) => b.since.localeCompare(a.since) || a.name.localeCompare(b.name)),
    [filtered],
  );
  const scroller = useRef<HTMLDivElement>(null);

  // Keep the selected dog in view when it was picked somewhere else. Scrolls
  // only the list's own box: scrollIntoView would also move the page.
  useEffect(() => {
    const box = scroller.current;
    const row = box?.querySelector<HTMLElement>(`[data-id="${selected?.id}"]`);
    if (!box || !row) return;
    const head = box.querySelector("thead")?.getBoundingClientRect().height ?? 0;
    const b = box.getBoundingClientRect();
    const r = row.getBoundingClientRect();
    if (r.top < b.top + head) box.scrollTop += r.top - b.top - head;
    else if (r.bottom > b.bottom) box.scrollTop += r.bottom - b.bottom;
  }, [selected?.id]);

  return (
    <section aria-labelledby="list-heading" className="flex h-full min-h-0 flex-col">
      <h2 id="list-heading" className="font-display text-lg font-bold [font-stretch:85%]">
        <span className="tabular">{rows.length.toLocaleString("en-US")}</span>{" "}
        {rows.length === 1 ? "dog" : "dogs"}
      </h2>
      <div ref={scroller} className="relative mt-2 min-h-0 flex-1 overflow-y-auto border-t border-rule">
        <table className="w-full border-collapse text-sm">
          <thead className="sticky top-0 bg-surface text-left text-xs text-muted">
            <tr>
              <th scope="col" className="py-2 pr-2 font-normal">Name</th>
              {showCountry && <th scope="col" className="py-2 pr-2 font-normal">Country</th>}
              <th scope="col" className="py-2 text-right font-normal">Since</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((d) => {
              const isSel = d.id === selected?.id;
              return (
                <tr
                  key={d.id}
                  data-id={d.id}
                  onClick={() => select(d.id)}
                  className={`cursor-pointer border-t border-rule transition-colors duration-150 ${isSel ? "bg-surface-2" : "hover:bg-surface-2"}`}
                >
                  <td className="py-1.5 pr-2">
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
                  {showCountry && <td className="py-1.5 pr-2 text-muted">{d.country}</td>}
                  <td className="tabular py-1.5 text-right whitespace-nowrap text-muted">{monthLabel(d.since)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
