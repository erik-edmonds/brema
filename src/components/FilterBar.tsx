"use client";

import { REASON_LABEL, WHERE_LABEL } from "@/lib/viz/palette";
import { useViz } from "@/lib/viz/store";
import { REASONS, type Reason, type Where } from "@/lib/viz/types";

export function FilterBar() {
  const { filters, setFilters, countries, countryValues } = useViz();
  // Countries in the order of their current value, like the Nobel menu.
  const order = new Map(countryValues.map((v, i) => [v.iso3, i]));
  const sorted = [...countries].sort((a, b) => (order.get(a.iso3) ?? 0) - (order.get(b.iso3) ?? 0));

  return (
    <div className="flex flex-wrap items-end gap-x-8 gap-y-4 text-sm">
      <label className="flex flex-col gap-1">
        <span className="text-xs text-muted">Reason</span>
        <select
          className="field-select"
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

      <label className="flex flex-col gap-1">
        <span className="text-xs text-muted">Where</span>
        <select
          className="field-select"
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

      <label className="flex flex-col gap-1">
        <span className="text-xs text-muted">Country</span>
        <select
          className="field-select"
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
        <div className="flex">
          {[
            { v: false, label: "Total" },
            { v: true, label: "Per 1,000 people" },
          ].map((o) => (
            <label
              key={o.label}
              className={`cursor-pointer border-b px-0 py-1 pr-4 transition-colors duration-150 has-focus-visible:outline-2 has-focus-visible:outline-accent ${filters.perCapita === o.v ? "border-ink font-bold" : "border-rule text-muted hover:text-ink"}`}
            >
              <input
                type="radio"
                name="count"
                className="sr-only"
                checked={filters.perCapita === o.v}
                onChange={() => setFilters({ perCapita: o.v })}
              />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
