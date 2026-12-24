// Occasions as the account side names, dates and groups them. Not part of
// the recipients' page.
import { kindOf, type OccasionKind } from "./occasion-cards";
import type { Card, Occasion, Person } from "./types";

/** "Hochzeitstag", or the label of an occasion the account named itself. */
export function occasionTitle(o: Pick<Occasion, "kind" | "label">) {
  return o.label || kindOf(o.kind).title;
}

/** When the link can be opened. The rule itself is in calendar.py (CARD_DAYS, GRACE). */
export function openingText(kind: OccasionKind) {
  if (kind === "holyeve") return "Der Link gilt nur am 24. Dezember.";
  if (kind === "christmas") return "Der Link gilt vom 24. bis 26. Dezember.";
  if (kind === "silvester")
    return "Der Link gilt am 31. Dezember und bis 01:00 Uhr am Neujahrstag, in der Zeitzone der Person.";
  if (kind === "newyear") return "Der Link gilt vom 1. bis 6. Januar.";
  if (kind === "marriage") return "Der Link gilt ab diesem Tag eine Woche lang.";
  return "Der Link gilt nur an diesem Tag.";
}

export function cardOf(person: Person, o: Occasion): Card {
  return { ...o, name: o.recipient || person.name };
}

/** One day with everyone who gets a card for it. */
export type Event = {
  key: string;
  title: string;
  kind: OccasionKind;
  cards: { person: Person; occasion: Occasion }[];
};

/** Everybody's occasions by day, the next one first, past ones last. */
export function events(people: Person[]): Event[] {
  const found = new Map<string, Event>();
  for (const person of people)
    for (const occasion of person.occasions ?? []) {
      const day = new Date(occasion.start).toLocaleDateString("sv-SE", { timeZone: person.zone });
      const title = occasionTitle(occasion);
      const key = day + " " + occasion.kind + " " + title;
      const event = found.get(key) ?? { key, title, kind: occasion.kind, cards: [] };
      event.cards.push({ person, occasion });
      found.set(key, event);
    }
  for (const event of found.values())
    event.cards.sort((a, b) => a.person.name.localeCompare(b.person.name, "de"));
  return [...found.values()].sort((a, b) => a.key.localeCompare(b.key));
}

/** The notification on the phone, worded like occasionText() in sw.js. */
export function occasionNotice(name: string, o: Occasion) {
  const ready = name ? "Die Karte für " + name + " ist bereit." : "Die Karte ist bereit.";
  switch (o.kind) {
    case "holyeve":
      return "Heute ist Heiligabend. Deine Karten für heute sind bereit.";
    case "christmas":
      return "Heute ist Heiligabend. Deine Weihnachtskarten sind bereit.";
    case "silvester":
      return "Deine Silvesterkarten sind bereit.";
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
