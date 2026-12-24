// Occasions as the account side names, dates and groups them. Not part of
// the recipients' page.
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
  ("familie fam team eltern großeltern schwiegereltern kinder enkel geschwister freunde freundinnen nachbarn " +
    "kollegen kolleginnen mädels jungs ehepaar verein klasse abteilung").split(" "),
);
/** Whether a name clearly stands for several people. Only a suggestion: nobody can tell from every name. */
export function namesSeveral(name: string) {
  const words = name.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? [];
  return (
    /\S\s*[&+,/]\s*\S/.test(name) || // "Lena & Tom", "Anna, Ben"
    /\S\s(und|u\.|and)\s\S/i.test(name) ||
    words.some((word) => groups.has(word)) ||
    (words.length === 2 && words[0] === "die" && words[1]!.endsWith("s")) // "Die Müllers"
  );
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

/** The notification on the phone, worded like occasionText() in sw.js. */
export function occasionNotice(name: string, o: Occasion) {
  const ready = name ? "Die Karte für " + name + " ist bereit." : "Die Karte ist bereit.";
  switch (o.kind) {
    case "holyeve":
      return "Heute ist Heiligabend. Deine Karten für heute sind bereit.";
    case "christmas":
      return "Heute ist Weihnachten. Deine Weihnachtskarten sind bereit.";
    case "silvester":
      return "Deine Karten zu Silvester und zum neuen Jahr sind bereit.";
    case "newyear":
      return "Das neue Jahr ist da. Deine Neujahrskarten sind bereit.";
    case "mothersday":
      return "Heute ist Muttertag. " + ready;
    case "fathersday":
      return "Heute ist Vatertag. " + ready;
  }
  if (!name) return "Heute ist ein Anlass aus deiner Liste.";
  if (o.label) return "Heute bei " + name + ": " + o.label;
  return (
    "Heute ist " + (o.kind === "marriage" ? "die " : "der ") + occasionTitle(o) + " von " + name +
    ". Die Karte ist bereit."
  );
}
