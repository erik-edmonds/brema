"use client";

import { REASON_LABEL, WHERE_LABEL } from "@/lib/viz/palette";
import { useViz } from "@/lib/viz/store";
import { REASONS, type Reason, type Where } from "@/lib/viz/types";

/** The four controls. "inline" is the desktop row; "sheet" stacks them at
 *  touch size for the phone's bottom sheet. Native selects either way: on a
 *  phone they open the system picker. */
export function FilterControls({ variant }: { variant: "inline" | "sheet" }) {
  const { filters, setFilters, countries, countryValues } = useViz();
  // Countries in the order of their current value, like the Nobel menu.
  const order = new Map(countryValues.map((v, i) => [v.iso3, i]));
  const sorted = [...countries].sort((a, b) => (order.get(a.iso3) ?? 0) - (order.get(b.iso3) ?? 0));
  const sheet = variant === "sheet";
  const field = sheet ? "flex flex-col gap-1" : "flex flex-col gap-1";
  const select = sheet ? "field-select h-11 w-full text-base" : "field-select";

  return (
    <div className={sheet ? "flex flex-col gap-5" : "flex flex-wrap items-end gap-x-8 gap-y-4 text-sm"}>
      <label className={field}>
        <span className="text-xs text-muted">Reason</span>
        <select
          className={select}
          value={filters.reason ?? ""}
          onChange={(e) => setFilters({ reason: (e.target.value || null) as Reason | null })}
        >
          <option value="">All reasons</option>
          {REASONS.map((r) => (
            <option key={r} value={r}>
              {REASON_LABEL[r]}
            </option>
          ))}
        </select>
      </label>

      <label className={field}>
        <span className="text-xs text-muted">Where</span>
        <select
          className={select}
          value={filters.where ?? ""}
          onChange={(e) => setFilters({ where: (e.target.value || null) as Where | null })}
        >
          <option value="">Shelters and streets</option>
          {(Object.keys(WHERE_LABEL) as Where[]).map((w) => (
            <option key={w} value={w}>
              {WHERE_LABEL[w]}
            </option>
          ))}
        </select>
      </label>

      <label className={field}>
        <span className="text-xs text-muted">Country</span>
        <select
          className={select}
          value={filters.country ?? ""}
          onChange={(e) => setFilters({ country: e.target.value || null })}
        >
          <option value="">All {countries.length} countries</option>
          {sorted.map((c) => (
            <option key={c.iso3} value={c.iso3}>
              {c.name}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-xs text-muted">Count</legend>
        <div className={sheet ? "grid grid-cols-2 border border-ink" : "flex"}>
          {[
            { v: false, label: "Total" },
            { v: true, label: "Per 1,000 people" },
          ].map((o) => {
            const on = filters.perCapita === o.v;
            const look = sheet
              ? `grid h-11 place-items-center text-base ${on ? "bg-ink font-bold text-surface" : "text-ink"}`
              : `border-b px-0 py-1 pr-4 ${on ? "border-ink font-bold" : "border-rule text-muted hover:text-ink"}`;
            return (
              <label
                key={o.label}
                className={`cursor-pointer transition-colors duration-150 has-focus-visible:outline-2 has-focus-visible:outline-accent ${look}`}
              >
                <input
                  type="radio"
                  name={`count-${variant}`}
                  className="sr-only"
                  checked={on}
                  onChange={() => setFilters({ perCapita: o.v })}
                />
                {o.label}
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}

export function FilterBar() {
  return <FilterControls variant="inline" />;
}
