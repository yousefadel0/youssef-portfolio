import type { BuildingArt } from "./art";

/**
 * Developer inventory for the Maskan demo: projects → buildings → floors → units, each unit with a
 * sales status. Fictional, generated deterministically so every visitor sees the same building.
 */

export type Status = "available" | "reserved" | "sold" | "soon";
export type Plan = "A" | "B" | "C";
export type View = "Garden" | "Pool" | "Park" | "Street" | "Sea";

export type Unit = {
  id: string;
  building: string;
  floor: number;
  /** Position on the floor, 1 = first from the left on the elevation. */
  pos: number;
  beds: number;
  baths: number;
  size: number;
  view: View;
  plan: Plan;
  price: number;
  status: Status;
};

export type Building = { id: string; name: string; floors: number; perFloor: number; launch?: { fromFloor: number; when: string } };

export type Project = {
  id: string;
  name: string;
  area: string;
  tagline: string;
  delivery: string;
  /** EGP per m², before floor and view premiums. */
  rate: number;
  views: [View, View];
  amenities: string[];
  buildings: Building[];
  art: BuildingArt;
};

export const projects: Project[] = [
  {
    id: "basalt",
    name: "Basalt Residence",
    area: "New Cairo",
    tagline: "Two towers on a private park, five minutes from the Ring Road.",
    delivery: "Q4 2027",
    rate: 46_000,
    views: ["Park", "Garden"],
    amenities: ["Clubhouse", "Kids' area", "Underground parking", "24/7 security"],
    buildings: [
      { id: "A", name: "Tower A", floors: 8, perFloor: 4 },
      { id: "B", name: "Tower B", floors: 8, perFloor: 4, launch: { fromFloor: 6, when: "March 2027" } },
    ],
    art: { sky: "#E9DCC6", wall: "#EDE7DC", trim: "#9A4A2F", window: "#3B4A52", floors: 6, cols: 4, kind: "tower" },
  },
  {
    id: "palm",
    name: "Palm Crescent",
    area: "Sheikh Zayed",
    tagline: "Low-rise apartments around a crescent of palms and a lap pool.",
    delivery: "Q2 2027",
    rate: 41_000,
    views: ["Pool", "Garden"],
    amenities: ["Lap pool", "Gym", "Co-working lounge", "EV charging"],
    buildings: [
      { id: "1", name: "Building 1", floors: 5, perFloor: 5 },
      { id: "2", name: "Building 2", floors: 5, perFloor: 5, launch: { fromFloor: 4, when: "January 2027" } },
    ],
    art: { sky: "#D8B48C", wall: "#F4EEE4", trim: "#1C1A16", window: "#5C6E78", floors: 2, cols: 5, kind: "villa" },
  },
  {
    id: "lagoon",
    name: "Lagoon Bay",
    area: "North Coast",
    tagline: "First-row chalets, every one within a short walk of the lagoon.",
    delivery: "Summer 2028",
    rate: 52_000,
    views: ["Sea", "Pool"],
    amenities: ["Private beach", "Lagoon", "Beach club", "Marina walk"],
    buildings: [{ id: "L", name: "Lagoon Block", floors: 3, perFloor: 6, launch: { fromFloor: 3, when: "May 2027" } }],
    art: { sky: "#BFD6D6", wall: "#FBF8F2", trim: "#3E5B45", window: "#2F6F7E", floors: 2, cols: 4, kind: "chalet" },
  },
];

/** Small deterministic hash → [0, 1). */
const rand = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
};

export const unitsOf = (p: Project): Unit[] =>
  p.buildings.flatMap((b) =>
    Array.from({ length: b.floors * b.perFloor }, (_, i) => {
      const floor = b.floors - Math.floor(i / b.perFloor);
      const pos = (i % b.perFloor) + 1;
      const corner = pos === 1 || pos === b.perFloor;
      const plan: Plan = corner ? "A" : pos % 2 === 0 ? "B" : "C";
      const beds = plan === "A" ? 3 : plan === "B" ? 2 : 3;
      const size = plan === "A" ? 168 : plan === "B" ? 118 : 142;
      const view = corner ? p.views[0] : p.views[1];
      const premium = 1 + (floor - 1) * 0.015 + (view === p.views[0] ? 0.06 : 0);
      const price = Math.round((size * p.rate * premium) / 10_000) * 10_000;
      const id = `${b.id}-${String(floor).padStart(2, "0")}${String(pos).padStart(2, "0")}`;
      const r = rand(`${p.id}${id}`);
      const status: Status = b.launch && floor >= b.launch.fromFloor ? "soon" : r < 0.32 ? "sold" : r < 0.44 ? "reserved" : "available";
      return { id, building: b.id, floor, pos, beds, baths: beds === 3 ? 2 : 1, size, view, plan, price, status };
    }),
  );

export const egp = (n: number) => `EGP ${new Intl.NumberFormat("en-US").format(Math.round(n))}`;
export const egpShort = (n: number) => (n >= 1_000_000 ? `EGP ${(n / 1_000_000).toFixed(2).replace(/\.?0+$/, "")}M` : egp(n));

/** Equal installments with no interest, as most developer payment plans here work. */
export const installment = (price: number, downPct: number, years: number, every: "month" | "quarter") =>
  (price * (1 - downPct / 100)) / (years * (every === "month" ? 12 : 4));

export const statusLabel: Record<Status, string> = { available: "Available", reserved: "Reserved", sold: "Sold", soon: "Launching soon" };
