"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { countCompact } from "@/lib/viz/aggregate";
import { REASON_LABEL } from "@/lib/viz/palette";
import { useViz } from "@/lib/viz/store";
import type { Filters } from "@/lib/viz/types";
import { FilterControls } from "./FilterBar";

/** Phones: a bar that sticks to the top of the screen with the active filters
 *  as chips (tap one to clear it) and a button that opens the filters in a
 *  bottom sheet. Once it sticks, it also carries the running total, since the
 *  headline has scrolled away. */
export function MobileFilters({ total }: { total: number }) {
  const { filters, setFilters, countryByIso } = useViz();
  const sentinel = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const [stuck, setStuck] = useState(false);
  const drag = useRef<{ y: number; dy: number } | null>(null);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const chips: { key: keyof Filters; label: string; clear: Partial<Filters> }[] = [];
  if (filters.reason) chips.push({ key: "reason", label: REASON_LABEL[filters.reason], clear: { reason: null } });
  if (filters.where) chips.push({ key: "where", label: filters.where === "shelter" ? "Shelters" : "Streets", clear: { where: null } });
  if (filters.country)
    chips.push({ key: "country", label: countryByIso.get(filters.country)?.name ?? filters.country, clear: { country: null } });
  if (filters.perCapita) chips.push({ key: "perCapita", label: "Per 1,000 people", clear: { perCapita: false } });

  const close = () => dialog.current?.close();

  // Drag the sheet's top edge down to dismiss it.
  const onDown = (e: ReactPointerEvent) => {
    drag.current = { y: e.clientY, dy: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    const el = dialog.current;
    if (!d || !el) return;
    d.dy = Math.max(0, e.clientY - d.y);
    el.style.transition = "none";
    el.style.transform = `translateY(${d.dy}px)`;
  };
  const onUp = () => {
    const d = drag.current;
    const el = dialog.current;
    drag.current = null;
    if (!d || !el) return;
    el.style.transition = "transform 200ms cubic-bezier(.2,.8,.2,1)";
    el.style.transform = "";
    if (d.dy > 80) close();
  };

  return (
    <>
      <div ref={sentinel} aria-hidden className="mt-6 h-px md:hidden" />
      <div className="sticky top-0 z-30 -mx-4 flex h-14 items-center gap-3 border-b border-rule bg-surface px-4 md:hidden">
        {stuck && (
          <p
            aria-hidden
            className="tabular shrink-0 animate-[fade-in_150ms_ease-out] font-display text-lg font-extrabold whitespace-nowrap [font-stretch:80%]"
          >
            {countCompact(total)} dogs
          </p>
        )}
        <div className="no-scrollbar flex min-w-0 flex-1 gap-2 overflow-x-auto">
          {chips.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setFilters(c.clear)}
              aria-label={`Clear ${c.label}`}
              className="flex h-9 shrink-0 items-center gap-1.5 border border-ink px-2.5 text-sm whitespace-nowrap"
            >
              {c.label}
              <svg aria-hidden viewBox="0 0 24 24" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            // Focus the title, not the first select: opening the sheet
            // shouldn't look like a field was picked.
            dialog.current?.showModal();
            title.current?.focus();
          }}
          className="flex h-11 shrink-0 items-center gap-2 text-sm font-bold"
        >
          <svg aria-hidden viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
            <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" />
            <circle cx="16" cy="6" r="2" />
            <circle cx="10" cy="12" r="2" />
            <circle cx="18" cy="18" r="2" />
          </svg>
          Filters
        </button>
      </div>

      <dialog
        ref={dialog}
        aria-labelledby="filter-sheet-title"
        className="sheet md:hidden"
        onClick={(e) => {
          // A click on the dimmed backdrop lands on the dialog itself.
          if (e.target === dialog.current) close();
        }}
      >
        <div className="px-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
          <div
            className="flex h-11 cursor-grab touch-none items-center justify-center"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            <span aria-hidden className="h-1 w-10 rounded-full bg-rule" />
          </div>
          <h2
            ref={title}
            id="filter-sheet-title"
            tabIndex={-1}
            className="font-display text-xl font-extrabold [font-stretch:80%] outline-none"
          >
            Filters
          </h2>
          <div className="mt-4">
            <FilterControls variant="sheet" />
          </div>
          <div className="mt-6 flex gap-3">
            <button
              type="button"
              disabled={!chips.length}
              onClick={() => setFilters({ reason: null, where: null, country: null, perCapita: false })}
              className="h-11 flex-1 border border-ink text-base disabled:border-rule disabled:text-muted"
            >
              Reset
            </button>
            <button type="button" onClick={close} className="h-11 flex-1 bg-ink text-base font-bold text-surface">
              Done
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
