import type { Person } from "./types";

export const weekdays = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
export const monthNames = Array.from({ length: 12 }, (_, i) =>
  new Date(2000, i, 1).toLocaleDateString("de-DE", { month: "long" }),
);
export const shortMonths = Array.from({ length: 12 }, (_, i) =>
  new Date(2000, i, 1)
    .toLocaleDateString("de-DE", { month: "short" })
    .replace(".", ""),
);

/** Older names some browsers still list. The same table as in api/cards/zones.py. */
export const renamedZones: Record<string, string> = {
  "Africa/Asmera": "Africa/Asmara",
  "America/Buenos_Aires": "America/Argentina/Buenos_Aires",
  "America/Catamarca": "America/Argentina/Catamarca",
  "America/Cordoba": "America/Argentina/Cordoba",
  "America/Godthab": "America/Nuuk",
  "America/Indianapolis": "America/Indiana/Indianapolis",
  "America/Jujuy": "America/Argentina/Jujuy",
  "America/Louisville": "America/Kentucky/Louisville",
  "America/Mendoza": "America/Argentina/Mendoza",
  "Asia/Calcutta": "Asia/Kolkata",
  "Asia/Katmandu": "Asia/Kathmandu",
  "Asia/Rangoon": "Asia/Yangon",
  "Asia/Saigon": "Asia/Ho_Chi_Minh",
  "Atlantic/Faeroe": "Atlantic/Faroe",
  "Europe/Kiev": "Europe/Kyiv",
  "Pacific/Enderbury": "Pacific/Kanton",
  "Pacific/Ponape": "Pacific/Pohnpei",
  "Pacific/Truk": "Pacific/Chuuk",
};
/** The current name of a zone, unless the browser is too old to know it. */
export function currentZone(zone: string) {
  const name = renamedZones[zone];
  if (!name) return zone;
  try {
    return new Intl.DateTimeFormat("de-DE", { timeZone: name }) && name;
  } catch {
    return zone;
  }
}
export function zoneCity(zone: string) {
  return zone.split("/").pop()!.replaceAll("_", " ");
}

export function zoneRegion(zone: string) {
  return zone.split("/").slice(0, -1).join(" / ").replaceAll("_", " ");
}

/** One character for a name in Chinese characters, kana or Hangul: the first belongs to the family name. */
const eastAsian = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
export function initials(name: string) {
  name = name.trim().normalize("NFC");
  if (eastAsian.test(name)) return Array.from(name)[0]!;
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0] || "")
    .join("")
    .toLocaleUpperCase("de-DE");
}

/** Embossed on the wax: one initial, or both for a pair ("Lena & Tom"). */
export function sealOf(name: string) {
  const pair = name.split(/\s*[&+＆、]\s*|\s+(?:und|and|et)\s+/i).filter(Boolean);
  return (pair.length === 2 ? pair : [name])
    .map((part) => initials(part).slice(0, 1))
    .join("&");
}

/**
 * Names in scripts beyond Latin get a different typeface on the card. The
 * handwriting has the letters of all Latin alphabets except Vietnamese, and
 * the usual dashes and apostrophes.
 */
export function otherScript(name: string) {
  return /[^\u0000-\u024f\u1e00-\u1e9f\u2010-\u2027]/u.test(name.normalize("NFC"));
}

export function validDate(p: Person) {
  return (
    p.day > 0 &&
    Number.isInteger(p.day) &&
    Number.isInteger(p.month) &&
    p.month >= 1 &&
    p.month <= 12 &&
    p.day <= new Date(2000, p.month, 0).getDate()
  );
}

export function daysIn(month: number) {
  return Array.from(
    { length: new Date(2000, month || 1, 0).getDate() },
    (_, i) => i + 1,
  );
}

/** Fewer days in the new month: better to ask again than to move a birthday. */
export function keepDay(p: Pick<Person, "day" | "month">) {
  if (p.day > daysIn(p.month).length) p.day = 0;
}

/** What a birthday and an occasion have in common. */
export type Dated = Pick<Person, "start" | "expires" | "zone"> & {
  on?: string; // the day itself, where the card opens before it
};

/** Whether the day is running right now (start and expiry come from the API). */
export function isActive(p: Dated, now: number) {
  return Date.parse(p.start!) <= now && now < Date.parse(p.expires!);
}

/** "Heute" as it reads inside a sentence: "heute". */
export function inline(label: string) {
  return label[0].toLowerCase() + label.slice(1);
}

/** The last day a card is open: "26. Dezember". */
export function lastDay(p: Dated) {
  // Nearly every link ends one minute after midnight.
  return new Date(Date.parse(p.expires!) - 120000).toLocaleDateString("de-DE", {
    day: "numeric",
    month: "long",
    timeZone: p.zone,
  });
}

/**
 * The time of day a card ends in the person's zone, "01:00 Uhr", or nothing
 * if it simply ends with its last day. Only New Year's Eve has one.
 */
export function lastHour(p: Dated) {
  const time = new Date(p.expires!).toLocaleTimeString("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: p.zone,
  });
  return time === "00:01" ? "" : time + "\u00a0Uhr";
}

/** "Heute", "Morgen", "In n Tagen" or "Vorbei", counted in the person's time zone. */
export function whenLabel(p: Dated, now: number) {
  // Until the server names the next year, for example while offline.
  if (now >= Date.parse(p.expires!)) return "Vorbei";
  const day = (t: number) =>
    Date.parse(new Date(t).toLocaleDateString("sv-SE", { timeZone: p.zone }));
  const n = Math.round(((p.on ? Date.parse(p.on) : day(Date.parse(p.start!))) - day(now)) / 86400000);
  // Some cards stay open for days, such as those for Christmas.
  if (isActive(p, now))
    return n < 0 && Date.parse(p.expires!) - Date.parse(p.start!) > 86460000
      ? "Noch bis " + (lastHour(p) || lastDay(p))
      : n === 1
        ? "Morgen"
        : "Heute";
  // Counting days says little about something in five years.
  if (n > 400) return "Im Jahr " + (p.on ?? new Date(p.start!).toLocaleDateString("sv-SE", { timeZone: p.zone })).slice(0, 4);
  return n === 1 ? "Morgen" : "In " + n + " Tagen";
}

/**
 * One calendar month. Entries repeat yearly; 29 February falls on the
 * 28th in other years, as the reminders and card links do.
 */
export function calendarCells<T extends { day: number; month: number }>(
  year: number,
  month: number,
  now: number,
  entries: T[],
) {
  const length = new Date(year, month + 1, 0).getDate();
  const leap = new Date(year, 1, 29).getMonth() === 1;
  const today = new Date(now);
  const cells: { day: number; today: boolean; entries: T[] }[] = [];
  for (let day = 1; day <= length; day++) {
    cells.push({
      day,
      today:
        today.getFullYear() === year &&
        today.getMonth() === month &&
        today.getDate() === day,
      entries: entries.filter(
        (p) =>
          p.month === month + 1 &&
          (p.day === day || (!leap && month === 1 && p.day === 29 && day === 28)),
      ),
    });
  }
  return { offset: (new Date(year, month, 1).getDay() + 6) % 7, cells };
}
