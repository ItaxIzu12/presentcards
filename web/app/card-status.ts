import { zoneCity, type Dated } from "./dates";

export type CardStatus = { state: "ahead" | "open" | "over"; title: string; detail: string };

/** "31. Dezember, 00:00 Uhr" */
function moment(at: number, timeZone: string) {
  const time = new Date(at);
  return (
    time.toLocaleDateString("de-DE", { day: "numeric", month: "long", timeZone }) +
    ", " +
    time.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone }) +
    " Uhr"
  );
}
/** "noch 2 Tage", "noch 5 Stunden", "noch 12 Minuten" */
function remaining(ms: number) {
  const minutes = Math.max(1, Math.floor(ms / 60000));
  const [n, one, many] =
    minutes >= 2880
      ? [Math.floor(minutes / 1440), "Tag", "Tage"]
      : minutes >= 60
        ? [Math.floor(minutes / 60), "Stunde", "Stunden"]
        : [minutes, "Minute", "Minuten"];
  return "noch " + n + " " + (n === 1 ? one : many);
}

/**
 * What the card can do right now: open later, open, or over. Start and end
 * come from the server. Times are the sender's own; the recipient's place is
 * named where its clock shows something else.
 */
export function cardStatus(p: Dated, now: number, here: string): CardStatus {
  const [start, end] = [Date.parse(p.start!), Date.parse(p.expires!)];
  const there = (at: number) =>
    moment(at, p.zone) === moment(at, here) ? "" : " In " + zoneCity(p.zone) + ": " + moment(at, p.zone) + ".";
  if (now >= end)
    return { state: "over", title: "Abgelaufen", detail: "Der Link öffnet diese Karte nicht mehr." };
  if (now >= start)
    return {
      state: "open",
      title: "Jetzt geöffnet, " + remaining(end - now),
      detail: "Der Kartenlink gilt bis " + moment(end, here) + "." + there(end),
    };
  return {
    state: "ahead",
    title: "Noch verschlossen",
    detail: "Öffnet sich am " + moment(start, here) + "." + there(start) + " Dann kannst du sie teilen.",
  };
}
