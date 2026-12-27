// Which templates fit how the account knows someone, and in which order. Plain
// rules on the names of the groups. Nothing is hidden for good: the library
// can always show all of them.
import type { Topic } from "../occasion-texts";
import type { RelationKind } from "./relations";

const love = ["Partnerschaft", "Romantisch", "Ehe", "Fernbeziehung", "Frisch verliebt", "For your partner", "Romantic"];
const family = ["Familie", "Für die Eltern", "Großeltern", "Schwiegereltern", "Wie ein Elternteil", "Family"];
const work = ["Beruf", "Kollegial", "Geschäftlich", "Im Team", "Vorgesetzte", "For a colleague"];
const friends = ["Freunde und Bekannte", "Freundschaft", "Von Freunden", "Enge Freunde", "Freunde", "Enge Freundschaft"];
const plain = ["Schlicht", "Kurz", "Short", "Elegant", "Höflich"];

type Rule = { first: string[]; never: string[] };
const rules: Partial<Record<RelationKind | "", Rule>> = {
  family: { first: family, never: [...love, ...work] },
  partner: { first: love, never: [...work, ...family, ...friends] },
  friend: { first: friends, never: [...love, ...family] },
  colleague: { first: [...work, ...plain], never: [...love, ...family, "Enge Freunde", "Enge Freundschaft"] },
  acquaintance: { first: ["Freunde und Bekannte", "Bekannte, schlicht", ...plain], never: [...love, ...family, "Enge Freunde", "Enge Freundschaft"] },
};

const front = <T>(list: T[], name: (item: T) => string, first: string[]) => {
  const rank = (item: T) => (first.indexOf(name(item)) + 1 || first.length + 1);
  return list.slice().sort((a, b) => rank(a) - rank(b));
};
const known = new WeakMap<Topic[], Map<string, Topic[]>>();
/** The same list every time, so an open library keeps its place. */
export function fitting(topics: Topic[], relation: RelationKind | "" = ""): Topic[] {
  const rule = rules[relation];
  if (!rule) return topics; // nothing known, or a category of the account's own
  const seen = known.get(topics) ?? known.set(topics, new Map()).get(topics)!;
  const found = seen.get(relation);
  if (found) return found;
  const fit = topics
    .filter((t) => !rule.never.includes(t.name))
    .map((t) => ({ name: t.name, groups: front(t.groups.filter((g) => !rule.never.includes(g.tone)), (g) => g.tone, rule.first) }))
    .filter((t) => t.groups.length);
  // An occasion that is only about love still needs a text.
  const list = fit.length ? fit : topics;
  seen.set(relation, list);
  return list;
}
/** Whether the first group is there because of the relation. */
export function closest(tone: string, relation: RelationKind | "" = "") {
  return !!rules[relation]?.first.includes(tone);
}

// The style someone used last, on this device. Only styles, never subjects
// such as an illness or a hard year.
const styles = [
  ["Herzlich", "Persönlich", "Warm"],
  ["Elegant", "Höflich"],
  ["Humorvoll", "Mit Humor", "Locker"],
  ["Schlicht", "Kurz", "Short"],
];
const key = "style";
export function rememberStyle(tone: string) {
  const style = styles.find((s) => s.includes(tone));
  if (style) localStorage.setItem(key, style[0]!);
}
/** Where a library begins: with the closest group, otherwise with the usual style. */
export function startOf(groups: { tone: string }[], relation: RelationKind | "" = "") {
  if (closest(groups[0]!.tone, relation)) return 0;
  const style = styles.find((s) => s[0] === localStorage.getItem(key));
  return Math.max(0, style ? groups.findIndex((g) => style.includes(g.tone)) : 0);
}
