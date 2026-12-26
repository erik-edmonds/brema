import { Dashboard } from "@/components/Dashboard";
import countryFile from "@/data/countries.json";
import dogData from "@/data/dogs.json";
import type { CountryFile, Dog } from "@/lib/viz/types";

// Read at build time (static export) and handed to the client dashboard.
// Regenerate with `python3 pipeline/synthesize.py`.
export default function Page() {
  return <Dashboard dogs={dogData as unknown as Dog[]} file={countryFile as unknown as CountryFile} />;
}
