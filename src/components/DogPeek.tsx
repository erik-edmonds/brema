"use client";

import { useEffect, useState } from "react";
import { REASON_COLOR, REASON_LABEL } from "@/lib/viz/palette";
import { useViz } from "@/lib/viz/store";
import { prefersReducedMotion, usePhone } from "@/lib/viz/useMedia";
import { DogPortrait } from "./DogPortrait";

/** Phones: a dog picked on a chart shows at the bottom of the screen while its
 *  card is out of view; a tap scrolls to the card. Each pick shows once: after
 *  the card has been seen, or the peek closed, it stays away until the next. */
export function DogPeek() {
  const { selected: dog, pick } = useViz();
  const phone = usePhone();
  const [cardVisible, setCardVisible] = useState(true);
  const [seen, setSeen] = useState(0);

  useEffect(() => {
    const card = document.getElementById("dog-card");
    if (!phone || !card) return;
    const io = new IntersectionObserver(([e]) => setCardVisible(e.isIntersecting), {
      threshold: 0.35,
    });
    io.observe(card);
    return () => io.disconnect();
  }, [phone]);

  // A pick made while the card is already on screen counts as seen.
  if (cardVisible && seen !== pick.n) setSeen(pick.n);

  const show = phone && dog && pick.source === "chart" && !cardVisible && seen !== pick.n;
  if (!show) return null;

  const toCard = () => {
    const card = document.getElementById("dog-card");
    card?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    card?.focus({ preventScroll: true });
  };

  return (
    <div className="peek fixed inset-x-0 bottom-0 z-40 bg-ink text-surface md:hidden">
      <div className="flex items-center gap-3 py-2 pr-1 pl-4 pb-[calc(8px+env(safe-area-inset-bottom))]">
        <button type="button" onClick={toCard} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <span className="shrink-0 overflow-hidden rounded-full bg-surface">
            <DogPortrait key={dog.id} dog={dog} size={44} alive="blink" />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-bold">{dog.name}</span>
            <span className="flex items-center gap-1.5 text-xs text-surface/70">
              <span aria-hidden className="size-2 rounded-full" style={{ background: REASON_COLOR[dog.reason] }} />
              {REASON_LABEL[dog.reason]}, {dog.country}
            </span>
          </span>
        </button>
        <button
          type="button"
          aria-label="Close"
          onClick={() => setSeen(pick.n)}
          className="grid size-11 shrink-0 place-items-center text-surface/70"
        >
          <svg aria-hidden viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}
