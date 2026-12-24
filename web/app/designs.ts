import type { Person, Rotation } from "./types";

// Yearly cycles, same order as api/cards/calendar.py. The first edition
// ("luxury", "all") stays unchanged for people who already use it; new
// cards use the second edition with Bordeaux, Champagner and Marmor.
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
];

/**
 * How a card is composed, styled in 14-card-details.css. The drawing hangs
 * from the upper edge, lies along the lower one, sits in a corner, grows up
 * the side or arches over the words. "label" and "mirror" use the small motif.
 */
export type Layout =
  | "hang"
  | "foot"
  | "corner"
  | "base"
  | "side"
  | "side-end"
  | "arch"
  | "label"
  | "mirror";
const layouts: Record<string, Layout> = {
  onyx: "hang",
  bordeaux: "label",
  champagne: "foot",
  marble: "mirror",
  pearl: "base",
  jade: "corner",
  rose: "arch",
  night: "corner",
  sage: "side",
  alpine: "foot",
  sea: "foot",
  deco: "hang",
  candlelight: "foot",
  parcel: "hang",
  fir: "hang",
  starlight: "foot",
  sparkler: "hang",
  fireworks: "foot",
  midnight: "hang",
  firstlight: "foot",
  wreath: "arch",
  rings: "corner",
  rosewood: "base",
  lantern: "hang",
  peony: "base",
  oak: "side-end",
  horizon: "foot",
  paperboat: "foot",
};
export function layoutOf(theme: string): Layout {
  return layouts[theme] ?? "hang";
}

/** What drifts across the page once a birthday card is open, and its name. */
const falls: Record<string, [string, string]> = {
  onyx: ["glint", "Funken"],
  bordeaux: ["paper", "Konfetti"],
  champagne: ["bubble", "Perlen"],
  marble: ["petal", "Blütenblätter"],
  pearl: ["bubble", "Perlen"],
  jade: ["leaf", "Blätter"],
  rose: ["petal", "Blütenblätter"],
  night: ["glint", "Sterne"],
  sage: ["leaf", "Blätter"],
  alpine: ["paper", "Konfetti"],
  sea: ["paper", "Konfetti"],
  deco: ["glint", "Funken"],
};
export function birthdayFall(theme: string) {
  return falls[theme]?.[0] ?? "paper";
}
export function fallLabel(theme: string) {
  return falls[theme]?.[1] ?? "Konfetti";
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
