"use client";

import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";
import { ageLabel, countWords, monthLabel } from "@/lib/viz/aggregate";
import { REASON_COLOR, REASON_LABEL, WHERE_LABEL } from "@/lib/viz/palette";
import { useViz } from "@/lib/viz/store";
import { prefersReducedMotion } from "@/lib/viz/useMedia";
import { DogPortrait } from "./DogPortrait";

/** Horizontal travel that commits a swipe. */
const SWIPE = 60;

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d={dir === "left" ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"} />
    </svg>
  );
}

export function DogCard() {
  const { selected: dog, ordered, countryByIso, dogs, select } = useViz();
  const slider = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; dx: number; active: boolean } | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  if (!dog) {
    return <p className="text-sm text-muted">No dogs match these filters.</p>;
  }
  const idx = ordered.findIndex((d) => d.id === dog.id);

  /** Next (+1) or previous (-1) dog in the list's order. The card slides out
   *  the way it was pushed and the new dog slides in from the other side. */
  function go(dir: 1 | -1) {
    if (!ordered.length) return;
    const next = ordered[(Math.max(idx, 0) + dir + ordered.length) % ordered.length];
    const el = slider.current;
    if (!el || prefersReducedMotion()) {
      select(next.id, "card");
      return;
    }
    el.style.transition = "transform 160ms ease-in, opacity 160ms ease-in";
    el.style.transform = `translateX(${-dir * 28}%)`;
    el.style.opacity = "0";
    timers.current.push(
      window.setTimeout(() => {
        select(next.id, "card");
        el.style.transition = "none";
        el.style.transform = `translateX(${dir * 28}%)`;
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            el.style.transition = "transform 240ms cubic-bezier(.2,.8,.2,1), opacity 240ms ease-out";
            el.style.transform = "";
            el.style.opacity = "";
          }),
        );
      }, 160),
    );
  }

  function snapBack() {
    const el = slider.current;
    if (!el) return;
    el.style.transition = "transform 220ms cubic-bezier(.2,.8,.2,1), opacity 220ms";
    el.style.transform = "";
    el.style.opacity = "";
  }

  // Touch swipes only; a mouse uses the buttons or the arrow keys. The card
  // is `touch-action: pan-y`, so a vertical drag still scrolls the page.
  const onPointerDown = (e: ReactPointerEvent) => {
    if (e.pointerType === "mouse") return;
    drag.current = { x: e.clientX, y: e.clientY, dx: 0, active: false };
  };
  const onPointerMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    const el = slider.current;
    if (!d || !el) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.active) {
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
        d.active = true;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } else if (Math.abs(dy) > 10) {
        drag.current = null;
        return;
      } else return;
    }
    d.dx = dx;
    el.style.transition = "none";
    el.style.transform = `translateX(${dx}px) rotate(${dx / 60}deg)`;
    el.style.opacity = String(Math.max(0.35, 1 - Math.abs(dx) / 500));
  };
  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.active) return;
    if (Math.abs(d.dx) > SWIPE) go(d.dx < 0 ? 1 : -1);
    else snapBack();
  };

  const country = countryByIso.get(dog.iso3);
  const props: [string, string][] = [
    ["Country", dog.country],
    ["Situation", WHERE_LABEL[dog.where]],
    ["Reason", REASON_LABEL[dog.reason]],
    ["Since", monthLabel(dog.since)],
    ["Age", ageLabel(dog.ageMonths)],
    ["Sex", `${dog.sex === "male" ? "Male" : "Female"}${dog.intact ? "" : dog.sex === "male" ? ", neutered" : ", spayed"}`],
    ["Breed", dog.breed],
    ["Coat", dog.colorLabel],
  ];

  return (
    <article
      id="dog-card"
      aria-roledescription="carousel"
      aria-label="Dog details"
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        else if (e.key === "ArrowLeft") go(-1);
      }}
      className="scroll-mt-20 border-t-4 pt-1 outline-none"
      style={{ borderTopColor: REASON_COLOR[dog.reason] }}
    >
      <div className="flex items-center justify-between">
        <p className="tabular text-xs text-muted">
          {idx + 1} of {ordered.length.toLocaleString("en-US")}
        </p>
        <div className="-mr-3 flex">
          <button type="button" aria-label="Previous dog" onClick={() => go(-1)} className="grid size-11 place-items-center text-muted hover:text-ink">
            <Chevron dir="left" />
          </button>
          <button type="button" aria-label="Next dog" onClick={() => go(1)} className="grid size-11 place-items-center text-muted hover:text-ink">
            <Chevron dir="right" />
          </button>
        </div>
      </div>
      <div
        ref={slider}
        className="touch-pan-y select-none md:select-auto"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          drag.current = null;
          snapBack();
        }}
      >
        <div aria-live="polite" className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-extrabold [font-stretch:80%]">{dog.name}</h2>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
              {props.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="shrink-0">
            <DogPortrait key={dog.id} dog={dog} size={112} alive="full" />
          </div>
        </div>
        <p className="mt-4 text-base">{dog.bio}</p>
      </div>
      <p className="mt-4 text-xs text-muted">
        One of {dogs.length.toLocaleString("en-US")} synthetic dogs, standing in for{" "}
        {country?.modeled ? "an estimated " : ""}
        <span className="tabular">{countWords(dog.weight)}</span> real ones.
        {country?.reportUrl && (
          <>
            {" "}
            <a
              href={country.reportUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-ink underline decoration-rule underline-offset-2 hover:decoration-accent"
            >
              {country.name} report (PDF)
            </a>
          </>
        )}
      </p>
    </article>
  );
}
