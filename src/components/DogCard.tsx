"use client";

import { ageLabel, countWords, monthLabel } from "@/lib/viz/aggregate";
import { REASON_COLOR, REASON_LABEL, WHERE_LABEL } from "@/lib/viz/palette";
import { useViz } from "@/lib/viz/store";
import { DogPortrait } from "./DogPortrait";

export function DogCard() {
  const { selected: dog, countryByIso, dogs } = useViz();
  if (!dog) {
    return <p className="text-sm text-muted">No dogs match these filters.</p>;
  }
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
      aria-live="polite"
      className="border-t-4 pt-4"
      style={{ borderTopColor: REASON_COLOR[dog.reason] }}
    >
      <div className="flex items-start gap-4">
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
          <DogPortrait dog={dog} size={112} />
        </div>
      </div>
      <p className="mt-4 text-base">{dog.bio}</p>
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
