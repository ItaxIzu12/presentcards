import type { Person, Rotation } from "./types";

// Yearly cycles, same order as api/cards/calendar.py. The first edition
// ("luxury", "all") stays unchanged for people who already use it; new
// cards use the second edition with Bordeaux, Champagner and Marmor.
export const cycles: Record<string, string[]> = {
  luxury: ["onyx", "pearl", "jade", "deco"],
  all: ["onyx", "rose", "alpine", "pearl", "night", "sage", "deco", "sea", "jade"],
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
 * How a card is set. Most are centred; "letter" is written from the left like
 * a letter, "foot" opens with the words and ends with the drawing. Occasions
 * have one centred design each and one that is set differently.
 */
const layouts: Record<string, "letter" | "foot"> = {
  pearl: "letter",
  sea: "letter",
  jade: "foot",
  night: "foot",
  firstlight: "letter",
  rings: "letter",
  oak: "letter",
  paperboat: "letter",
  starlight: "foot",
  lantern: "foot",
};
export function layoutOf(theme: string) {
  return layouts[theme] ?? null;
}

export function celebration(theme: string) {
  if (["rose", "sage", "jade", "marble"].includes(theme)) return "flowers";
  if (["pearl", "night", "sea", "bordeaux"].includes(theme)) return "hearts";
  return "birthday";
}

export function celebrationLabel(theme: string) {
  return {
    flowers: "Blüten",
    hearts: "Herzen",
    birthday: "Geburtstagslichter",
  }[celebration(theme)];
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
