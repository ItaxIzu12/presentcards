import type { Fall } from "./effects";
import type { Person, Rotation } from "./types";

// Yearly cycles, same order as api/cards/calendar.py. The first edition
// ("luxury", "all") stays unchanged for people who already use it; new
// cards use the second edition with Bordeaux, Champagner and Marmor. "all3"
// adds the third edition: Collier, Planetarium and Koi.
export const cycles: Record<string, string[]> = {
  luxury: ["onyx", "pearl", "jade", "deco"],
  all: [
    "onyx",
    "rose",
    "alpine",
    "pearl",
    "night",
    "sage",
    "deco",
    "sea",
    "jade",
  ],
  luxury2: ["onyx", "bordeaux", "pearl", "champagne", "jade", "marble", "deco"],
  all2: [
    "onyx",
    "rose",
    "alpine",
    "pearl",
    "night",
    "sage",
    "deco",
    "sea",
    "jade",
    "bordeaux",
    "champagne",
    "marble",
  ],
  all3: ["onyx", "rose", "alpine", "emerald", "pearl", "night", "sage", "koi", "deco", "sea", "jade", "orrery", "bordeaux", "champagne", "marble"],
};

export const designs = [
  { id: "onyx", title: "Onyx" },
  { id: "bordeaux", title: "Bordeaux" },
  { id: "champagne", title: "Champagner" },
  { id: "marble", title: "Marmor" },
  { id: "pearl", title: "Perlmutt" },
  { id: "jade", title: "Jade" },
  { id: "rose", title: "Blütenpost" },
  { id: "night", title: "Mondnacht" },
  { id: "sage", title: "Salbeigarten" },
  { id: "alpine", title: "Alpenglühen" },
  { id: "sea", title: "Meeresbrise" },
  { id: "deco", title: "Art déco" },
  { id: "emerald", title: "Collier" },
  { id: "orrery", title: "Planetarium" },
  { id: "koi", title: "Koi" },
];

/**
 * Where the drawing sits, styled in 14-card-details.css: above the words,
 * below them, up one side, around them, or hanging over a paper label.
 */
export type Layout = "top" | "foot" | "side" | "arch" | "label";
const layouts: Record<string, Layout> = {
  onyx: "top",
  bordeaux: "label",
  champagne: "foot",
  marble: "top",
  pearl: "foot",
  jade: "top",
  rose: "foot",
  night: "top",
  sage: "side",
  alpine: "foot",
  sea: "foot",
  deco: "top",
  candlelight: "foot",
  parcel: "top",
  fir: "top",
  starlight: "foot",
  sparkler: "top",
  fireworks: "foot",
  midnight: "top",
  firstlight: "foot",
  wreath: "arch",
  rings: "top",
  rosewood: "top",
  lantern: "top",
  redthread: "top",
  twowindows: "foot",
  tulips: "foot",
  redlantern: "top",
  plumbranch: "top",
  papercut: "top",
  peony: "foot",
  oak: "foot",
  horizon: "foot",
  paperboat: "foot",
  emerald: "top",
  orrery: "top",
  koi: "top",
  swans: "foot",
  chandelier: "top",
  bauble: "top",
  coupes: "top",
  porcelain: "foot",
  goldfan: "top",
  compass: "top",
};
export function layoutOf(theme: string): Layout {
  return layouts[theme] ?? "top";
}

/** What drifts across the page once a birthday card is open. */
const falls: Record<string, Fall> = {
  onyx: "glint",
  bordeaux: "leaf",
  champagne: "bubble",
  marble: "paper",
  pearl: "bubble",
  jade: "leaf",
  rose: "petal",
  night: "glint",
  sage: "leaf",
  alpine: "paper",
  sea: "paper",
  deco: "glint",
  emerald: "glint",
  orrery: "glint",
  koi: "petal",
};
export function birthdayFall(theme: string): Fall {
  return falls[theme] ?? "paper";
}

export function designName(id: string) {
  return designs.find((d) => d.id === id)?.title;
}

export function cycleOf(p: Person) {
  return cycles[p.rotation ?? ""] ?? cycles["all2"];
}

/** Designs the editor offers: all of them, or only those in the cycle. */
export function choices(p: Person) {
  if (p.rotation === "fixed") return designs;
  const cycle = cycleOf(p);
  return designs.filter((d) => cycle.includes(d.id));
}

/** The next three cards in this person's cycle, starting with the chosen one. */
export function upcoming(p: Person) {
  const cycle = cycleOf(p);
  const start = cycle.indexOf(p.theme);
  return [0, 1, 2].map((n) => cycle[(start + n) % cycle.length]);
}

export function rotate(p: Person, mode: Rotation) {
  p.rotation = mode;
  if (mode !== "fixed" && !cycleOf(p).includes(p.theme)) p.theme = "onyx";
}

/** The luxury design used least so far, suggested for a new person. */
export function suggestion(people: Person[]) {
  const count = (id: string) => people.filter((p) => p.theme === id).length;
  return designs
    .filter((d) => cycles["luxury2"].includes(d.id))
    .sort((a, b) => count(a.id) - count(b.id))[0].id;
}
