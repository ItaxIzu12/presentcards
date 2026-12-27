import { occasionTitle } from "./occasion-names";
import type { Occasion } from "./types";

/** What a reminder is about, as far as the push for it says so. */
export type Subject = {
  name: string; // empty if the device does not show names
  occasion?: Pick<Occasion, "kind" | "label">;
  date?: string; // the birthday or occasion, only for a reminder ahead of it
  cards?: number; // how many cards a holiday has, there is one reminder for all
};
export type Notice = { title: string; body: string };

const holidays: Record<string, Notice> = {
  holyeve: { title: "Heiligabend", body: "Heute ist Heiligabend. Deine Karten für heute sind bereit." },
  christmas: { title: "Weihnachten", body: "Heute ist Weihnachten. Deine Weihnachtskarten sind bereit." },
  silvester: { title: "Silvester", body: "Deine Karten zu Silvester und zum neuen Jahr sind bereit." },
  newyear: { title: "Neujahr", body: "Das neue Jahr ist da. Deine Neujahrskarten sind bereit." },
};

/** "15. März" */
export function longDay(date: string) {
  return new Date(date + "T12:00:00Z").toLocaleDateString("de-DE", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}

/**
 * The notification as it appears on the device, word for word what sw.js
 * shows. The build compares the two (check-notices.mjs).
 */
export function noticeOf({ name, occasion, date, cards = 1 }: Subject): Notice {
  if (!occasion) {
    const body = date
      ? name
        ? name + " hat am " + longDay(date) + " Geburtstag."
        : "Am " + longDay(date) + " hat jemand aus deiner Liste Geburtstag."
      : (name ? name + " hat heute" : "Heute hat jemand") + " Geburtstag. Die Karte ist bereit.";
    return { title: "Sealday", body };
  }
  const { kind, label } = occasion;
  if (date) {
    // Only personal occasions have one, see api/cards/early.py.
    const day = "Am " + longDay(date);
    if (!name) return { title: "Sealday", body: day + " ist ein Anlass aus deiner Liste." };
    if (label) return { title: "Sealday", body: day + " bei " + name + ": " + label };
    const title = occasionTitle(occasion);
    return { title, body: day + " ist " + (kind === "marriage" ? "die " : "der ") + title + " von " + name + "." };
  }
  if (holidays[kind]) return holidays[kind];
  const ready =
    cards > 1 ? "Deine Karten sind bereit." : name ? "Die Karte für " + name + " ist bereit." : "Die Karte ist bereit.";
  if (kind === "valentine") return { title: "Valentinstag", body: "Heute ist Valentinstag. " + ready };
  if (kind === "chunjie")
    return { title: "Chinesisches Neujahr", body: "Das chinesische Neujahr steht vor der Tür. " + ready };
  if (kind === "mothersday") return { title: "Muttertag", body: "Heute ist Muttertag. " + ready };
  if (kind === "fathersday") return { title: "Vatertag", body: "Heute ist Vatertag. " + ready };
  if (!name) return { title: "Sealday", body: "Heute ist ein Anlass aus deiner Liste." };
  if (label) return { title: "Sealday", body: "Heute bei " + name + ": " + label };
  const title = occasionTitle(occasion);
  return {
    title,
    body: "Heute ist " + (kind === "marriage" ? "die " : "der ") + title + " von " + name + ". Die Karte ist bereit.",
  };
}
