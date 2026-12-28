// Occasions as the account side names, dates and groups them. Not part of
// the recipients' page.
import { inline } from "./dates";
import { kindOf, type OccasionKind } from "./occasion-cards";
import type { Card, Occasion, Person, Sender, State } from "./types";

/** "Hochzeitstag", or the label of an occasion the account named itself. */
export function occasionTitle(o: Pick<Occasion, "kind" | "label">) {
  return o.label || kindOf(o.kind).title;
}

/** When the link can be opened. The rule itself is in calendar.py (CARD_DAYS, GRACE). */
export function openingText(kind: OccasionKind) {
  if (kind === "holyeve") return "Der Link gilt nur am 24. Dezember.";
  if (kind === "christmas") return "Der Link gilt am 25. und 26. Dezember.";
  if (kind === "silvester")
    return "Der Link gilt am 31. Dezember und bis 01:00 Uhr am Neujahrstag, in der Zeitzone des Empfängers.";
  if (kind === "chunjie") return "Der Link gilt vom Vorabend bis zum Ende des dritten Neujahrstags.";
  if (kind === "newyear") return "Der Link gilt vom 1. bis 6. Januar.";
  if (kind === "marriage") return "Der Link gilt ab diesem Tag eine Woche lang.";
  return "Der Link gilt nur an diesem Tag.";
}

/** An occasion with its recipient: a saved person, or a name and time zone of its own. */
export type Addressed = { person?: Person; name: string; zone: string; occasion: Occasion };

export function cardOf(c: Addressed): Card {
  return { ...c.occasion, name: c.occasion.recipient || c.name };
}

/** Every occasion of the account, whoever it is for. */
export function addressed(state: State | null): Addressed[] {
  return [
    ...(state?.people ?? []).flatMap((person) =>
      (person.occasions ?? []).map((occasion) => ({ person, name: person.name, zone: person.zone, occasion })),
    ),
    ...(state?.occasions ?? []).map((occasion) => ({ name: occasion.recipient, zone: occasion.zone!, occasion })),
  ];
}

const groups = new Set(
  ("familie fam family team eltern großeltern schwiegereltern kinder enkelkinder geschwister zwillinge drillinge " +
    "freunde freundinnen nachbarn kollegen kolleginnen mädels jungs eheleute ehepaar paar brautpaar verein klasse " +
    "abteilung alle everyone famille familia famiglia").split(" "),
);
const before = /^(die|der|das|the|unsere?|our|meine?|my|deine?|your|eure?|ihre?|liebe[srn]?|dear|ganzer?|ganzen?|whole)$/;
/** First names that end like "die Müllers". */
const women = new Set("agnes alis avis doris els gladys ines iris lis phyllis thais".split(" "));
/**
 * Whether a name clearly stands for several people. Only a suggestion, and one
 * person where in doubt: "Müller, Anna" and "Paul Kinder" are one.
 */
export function namesSeveral(name: string) {
  const plain = name.replace(/\(.*?\)/g, " ").trim(); // "Anna (Verein)"
  if (/\S\s*[&+/＆、]\s*\S/.test(plain) || /\S\s(und|u\.|and|et)\s\S/i.test(plain)) return true;
  if (plain.split(",").filter((part) => part.trim()).length > 2) return true; // "Anna, Ben, Tom"
  if (/.(一家|全家|家族|ご夫妻|夫妇|夫婦|님 가족|네 가족|가족)$/u.test(plain)) return true; // "王家一家"
  const words = plain.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? [];
  const article = words[0] === "die" || words[0] === "the";
  if (words.length === 2 && article && words[1]!.endsWith("s") && !women.has(words[1]!)) return true; // "Die Müllers"
  // A group is named first, "Familie Müller". At the end it is a surname,
  // unless it is part of a compound or English: "Marketing-Team", "The Miller family".
  while (words.length > 1 && before.test(words[0]!)) words.shift();
  if (/^\s*\p{L}+,/u.test(plain)) return words[0] === "familie";
  return groups.has(words[0] ?? "") || words.at(-1) === "family" || /-team$/i.test(plain);
}

/** Whether the signatures stand for several people: more than one name, or one like "Familie Beispiel". */
export function severalSign(senders: Sender[]) {
  const names = senders.map((s) => s.name.trim()).filter(Boolean);
  return names.length > 1 || names.some(namesSeveral);
}

/** One day with everyone who gets a card for it. */
export type Event = {
  key: string;
  title: string;
  kind: OccasionKind;
  cards: Addressed[];
};

/** "Morgen ist Weihnachten", "In 3 Tagen: Umzug nach Wien". The first part is what App.when() says. */
export function eventHeadline(e: Event, when: string) {
  if (e.cards[0].occasion.label) return when + ": " + e.title;
  const title = kindOf(e.kind).short ?? e.title;
  return /^(Noch|Vorbei)/.test(when) ? title + ", " + inline(when) : when + " ist " + title;
}
/** "christmas", "fathersday-at", as holidays.py names them. */
export function holidayOf({ kind, cards }: Event) {
  const { region } = cards[0].occasion;
  return region ? kind + "-" + region : kind;
}
/** Whether the card has a text of its own. */
export function written(o: Occasion) {
  return !!(o.headline || o.message);
}

/** Everybody's occasions by day, the next one first, past ones last. */
export function events(state: State | null): Event[] {
  const found = new Map<string, Event>();
  for (const card of addressed(state)) {
    const { occasion, zone } = card;
    const day = new Date(occasion.start).toLocaleDateString("sv-SE", { timeZone: zone });
    const title = occasionTitle(occasion);
    const key = day + " " + occasion.kind + " " + title;
    const event = found.get(key) ?? { key, title, kind: occasion.kind, cards: [] };
    event.cards.push(card);
    found.set(key, event);
  }
  for (const event of found.values())
    event.cards.sort((a, b) => a.name.localeCompare(b.name, "de"));
  return [...found.values()].sort((a, b) => a.key.localeCompare(b.key));
}
