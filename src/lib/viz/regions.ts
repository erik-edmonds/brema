/** Map regions the zoom can fly to. `box` is [[west, south], [east, north]]
 *  in degrees; null means the whole map. */
export const REGIONS = [
  { id: "world", label: "World", box: null },
  { id: "americas", label: "Americas", box: [[-128, -56], [-34, 52]] },
  { id: "europe", label: "Europe", box: [[-11, 34], [46, 66]] },
  { id: "africa", label: "Africa", box: [[-18, -36], [52, 37]] },
  { id: "asia", label: "Asia & Oceania", box: [[62, -47], [180, 54]] },
] as const;

export type RegionId = (typeof REGIONS)[number]["id"];
