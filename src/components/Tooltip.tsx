import type { ReactNode } from "react";

export interface TipState {
  x: number;
  y: number;
  content: ReactNode;
}

/** Positioned above (x, y) inside the nearest relative container; flips to
 *  stay inside the container's width. Never takes pointer events. */
export function Tooltip({ tip, containerWidth }: { tip: TipState | null; containerWidth: number }) {
  if (!tip) return null;
  const align = tip.x < 120 ? "0%" : tip.x > containerWidth - 120 ? "-100%" : "-50%";
  return (
    <div
      role="status"
      className="pointer-events-none absolute z-10 max-w-64 bg-ink px-3 py-2 text-sm text-surface"
      style={{ left: tip.x, top: tip.y, transform: `translate(${align}, calc(-100% - 10px))` }}
    >
      {tip.content}
    </div>
  );
}
