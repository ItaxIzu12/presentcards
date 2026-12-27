// How the account knows a person: optional, private, and only for sorting and
// for fitting texts. The kinds are the same as in api/cards/relations.py.
import type { Person } from "./types";

export type RelationKind = "family" | "partner" | "friend" | "colleague" | "acquaintance" | "custom";

/** "topic" is where the birthday texts for them are, see wishes.ts. */
export const relations: { id: RelationKind; title: string; topic: string }[] = [
  { id: "family", title: "Familie", topic: "Familie" },
  { id: "partner", title: "Partner oder Partnerin", topic: "Partnerschaft" },
  { id: "friend", title: "Freunde", topic: "Freunde und Bekannte" },
  { id: "colleague", title: "Arbeitskollegen", topic: "Beruf" },
  { id: "acquaintance", title: "Bekannte", topic: "Freunde und Bekannte" },
];
type Related = Pick<Person, "relation" | "relationLabel">;

export function relationTitle(p: Related) {
  return p.relation === "custom"
    ? (p.relationLabel ?? "").trim()
    : (relations.find((r) => r.id === p.relation)?.title ?? "");
}
export function relationTopic(p: Related) {
  return relations.find((r) => r.id === p.relation)?.topic ?? "";
}
const same = (a: string, b: string) => tidy(a) === tidy(b);
const tidy = (text: string) => text.trim().replace(/\s+/g, " ").toLocaleLowerCase("de");

/** The groups people are in: the usual ones first, then the account's own by name. */
export function groupsOf(people: Related[]) {
  const titles = new Set(people.map(relationTitle).filter(Boolean));
  const usual = relations.map((r) => r.title).filter((title) => titles.has(title));
  return [...usual, ...[...titles].filter((title) => !usual.includes(title)).sort((a, b) => a.localeCompare(b, "de"))];
}
/** An own category with the name of a usual one is the usual one. */
export function settled(p: Related): Required<Related> {
  const usual = p.relation === "custom" && relations.find((r) => same(r.title, p.relationLabel ?? ""));
  return usual
    ? { relation: usual.id, relationLabel: "" }
    : { relation: p.relation ?? "", relationLabel: p.relation === "custom" ? relationTitle(p) : "" };
}

/** Entries of the same name. "exact" also has the same birthday, so it is the same person. */
export function namesakes(p: Person, people: Person[]) {
  if (!p.name.trim()) return [];
  return people
    .filter((other) => other.id !== p.id && same(other.name, p.name))
    .map((person) => ({ person, exact: person.day === p.day && person.month === p.month }))
    .sort((a, b) => Number(b.exact) - Number(a.exact));
}
export function savedAs(name: string, people: Person[]) {
  return name.trim() ? people.find((p) => same(p.name, name)) : undefined;
}
