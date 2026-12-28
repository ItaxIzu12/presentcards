// Contact, calendar and table files: reading people out of them and writing
// them. Works on the bytes alone and never sends anything, so what a file says
// beyond a name and a birthday is forgotten with it. That includes the year of
// birth: no function in here returns one.
import { birthdayLanguages } from "./languages";
import { relationFrom, relationTitle, tidy } from "./relations";
import type { Person } from "./types";

export type Found = Pick<Person, "name" | "day" | "month" | "relation" | "relationLabel" | "language" | "formal"> & {
  zone?: string;
  /** The file does not clearly say that this is a birthday, or whose. */
  unsure?: boolean;
};
export type Left = { name: string; reason: string };
export type People = { found: Found[]; left: Left[] };
export type Column = "name" | "last" | "date" | "month" | "relation" | "zone";
export type Mapping = Record<Column, number>; // -1 for none
export type Order = "dmy" | "mdy";
export type Table = { head: string[]; rows: string[][] };
export type Reading = { kind: "vcf" | "ics" | "json"; people: People } | { kind: "csv"; table: Table };

/** A reason to show, not a defect. */
export class FileProblem extends Error {}

export const MAX_BYTES = 30_000_000;
const MAX_ROWS = 5000;
const NAME = 80;

export function decode(bytes: Uint8Array) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes); // Excel and older address books
  }
}

export function read(bytes: Uint8Array, zone: string): Reading {
  if (!bytes.length) throw new FileProblem("Die Datei ist leer.");
  if (bytes.length > MAX_BYTES)
    throw new FileProblem("Die Datei ist zu groß. Exportiere die Kontakte ohne Fotos oder in kleineren Gruppen.");
  if (bytes[0] === 0x50 && bytes[1] === 0x4b)
    throw new FileProblem("Excel- und ZIP-Dateien kann Sealday nicht lesen. Speichere die Tabelle als CSV und versuche es damit.");
  // A Mac writes "ü" as two characters, which the handwriting cannot join.
  const text = decode(bytes).normalize("NFC");
  if (text.includes("\0")) throw new FileProblem("Diese Datei kann Sealday nicht lesen. Möglich sind VCF, ICS und CSV.");
  const start = text.slice(0, 2000).trimStart().toUpperCase();
  if (start.startsWith("BEGIN:VCARD")) return { kind: "vcf", people: fromCards(text) };
  if (start.startsWith("BEGIN:VCALENDAR")) return { kind: "ics", people: fromCalendar(text, zone) };
  if (start.startsWith("{")) return { kind: "json", people: fromSealday(text) };
  return { kind: "csv", table: parseTable(text) };
}

// Dates

const months = [
  ["januar", "january", "jänner", "jaenner"], ["februar", "february", "feber"], ["märz", "maerz", "march", "mrz"], ["april"], ["mai", "may"], ["juni", "june"],
  ["juli", "july"], ["august"], ["september"], ["oktober", "october"], ["november"], ["dezember", "december"],
];
function monthNamed(word: string) {
  const w = word.toLowerCase().replace(/\.$/, "");
  return w.length < 3 ? 0 : months.findIndex((names) => names.some((name) => name.startsWith(w))) + 1;
}
type Day = { day: number; month: number };
function valid(day: number, month: number): Day | null {
  return month >= 1 && month <= 12 && day >= 1 && day <= new Date(2000, month, 0).getDate() ? { day, month } : null;
}
const slashed = /^(\d{1,2})[/-](\d{1,2})(?:[/-](?:\d{4}|\d{2}))?$/;
const dateOnly = (text: string) => text.trim().replace(/[T ]\d{1,2}:\d\d.*$/, "");

/** Day and month of a date in any usual spelling, or null. */
export function readDate(text: string, order: Order = "dmy"): Day | null {
  const t = dateOnly(text);
  let m;
  if ((m = /^\d{4}[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(t)) || (m = /^\d{4}(\d\d)(\d\d)$/.exec(t)) || (m = /^--(\d\d)-?(\d\d)$/.exec(t)))
    return valid(+m[2]!, +m[1]!);
  if ((m = /^(\d{1,2})\.\s*(\d{1,2})\.?(?:\s*(?:\d{4}|\d{2}))?$/.exec(t))) return valid(+m[1]!, +m[2]!);
  if ((m = slashed.exec(t))) return order === "dmy" ? valid(+m[1]!, +m[2]!) : valid(+m[2]!, +m[1]!);
  if ((m = /^(\d{1,2})\.?[\s-]*(\p{L}+)\.?,?[\s-]*(?:\d{4}|\d{2})?$/u.exec(t))) return valid(+m[1]!, monthNamed(m[2]!));
  if ((m = /^(\p{L}+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?(?:\s+(?:\d{4}|\d{2}))?$/iu.exec(t))) return valid(+m[2]!, monthNamed(m[1]!));
  return null;
}

/**
 * Whether 03/04 is the 3rd of April or March 4th. Other dates of the file can
 * tell. If they do not, or contradict each other, someone has to say it.
 */
export function orderOf(dates: string[]): { order: Order; sure: boolean; example: string } {
  let dayFirst = 0, monthFirst = 0, example = "";
  for (const date of dates) {
    const m = slashed.exec(dateOnly(date));
    if (!m) continue;
    // What is no date in either order, like 0/0/00 or 40/40/90, decides nothing.
    const day = valid(+m[1]!, +m[2]!), month = valid(+m[2]!, +m[1]!);
    if (day && !month) dayFirst++;
    else if (month && !day) monthFirst++;
    else if (day && month && +m[1]! !== +m[2]!) example ||= dateOnly(date);
  }
  return {
    order: monthFirst > dayFirst ? "mdy" : "dmy",
    sure: dayFirst && monthFirst ? false : !example || !!dayFirst || !!monthFirst,
    example,
  };
}

// People, whatever the file

const clean = (text: string) => text.replace(/[\p{Cc}\s]+/gu, " ").trim();
/** Takes people in, leaves out who cannot be imported, and says why. */
class Collector {
  found: Found[] = [];
  left: Left[] = [];
  private seen = new Set<string>();
  add(name: string, date: Day | null, written: string, extra: Partial<Found> = {}) {
    name = clean(name);
    const skip = (reason: string) => void this.left.push({ name: name.slice(0, NAME) || "Ohne Namen", reason });
    if (!written) return skip("Kein Geburtstag eingetragen");
    if (!date) return skip("Datum nicht lesbar: " + clean(written).slice(0, 30));
    if (!name) return skip("Kein Name eingetragen");
    if (name.length > NAME) return skip("Name länger als " + NAME + " Zeichen");
    const key = [tidy(name), date.day, date.month].join("|");
    if (this.seen.has(key)) return;
    this.seen.add(key);
    this.found.push({ name, ...date, ...extra });
  }
  get people(): People {
    return { found: this.found, left: this.left };
  }
}

// vCard 2.1, 3.0 and 4.0

type Line = { name: string; params: string; value: string };
/** Property lines with their continuations joined. Only the wanted ones, photos are long. */
function properties(text: string, wanted: string[]) {
  const start = new RegExp("^(?:[\\w-]+\\.)?(" + wanted.join("|") + ")((?:;(?:\"[^\"]*\"|[^\":;])*)*):(.*)$", "i");
  const lines: Line[] = [];
  let open: Line | null = null;
  let soft = false; // quoted-printable goes on in the next line, whatever it begins with
  for (const raw of text.split(/\r\n|\n|\r/)) {
    if (open && (soft || /^[ \t]/.test(raw))) open.value += soft ? "\n" + raw : raw.slice(1);
    else {
      const m = start.exec(raw);
      open = m ? { name: m[1]!.toUpperCase(), params: m[2]!.toUpperCase(), value: m[3]! } : null;
      if (open) lines.push(open);
    }
    soft = !!open && /QUOTED-PRINTABLE/.test(open.params) && raw.endsWith("=");
  }
  return lines;
}
function plain({ params, value }: Line) {
  if (!/QUOTED-PRINTABLE/.test(params)) return value;
  const bytes: number[] = [];
  for (const m of value.replace(/=\n/g, "").matchAll(/=([0-9A-F]{2})|([^])/giu))
    if (m[1]) bytes.push(parseInt(m[1], 16));
    else bytes.push(...new TextEncoder().encode(m[2]!));
  return decode(new Uint8Array(bytes));
}
const unescape = (text: string) => text.replace(/\\([\\;,nN])/g, (_, c) => (/n/i.test(c) ? " " : c));

function fromCards(text: string) {
  const people = new Collector();
  let card: Record<string, Line> = {};
  for (const line of properties(text, ["BEGIN", "END", "FN", "N", "BDAY"])) {
    if (line.name === "BEGIN") card = {};
    else if (line.name !== "END") card[line.name] ??= line;
    else if (/^VCARD\s*$/i.test(line.value)) {
      const parts = card["N"] ? plain(card["N"]).split(/(?<!\\);/).map(unescape) : [];
      const name = (card["FN"] && clean(unescape(plain(card["FN"])))) || [parts[1], parts[2], parts[0]].filter(Boolean).join(" ");
      const date = card["BDAY"] ? unescape(plain(card["BDAY"])).trim() : "";
      people.add(name, readDate(date), date);
    }
  }
  return people.people;
}

// Calendars

const word = "(?:geburtstag|geb\\.|birthday|b-?day)";
const count = "(?:\\d{1,3}(?:\\.|st|nd|rd|th)?\\s+)?";
const titles = [
  new RegExp("^(.+?)(?:['’]s|['’])\\s+" + count + word + "(?!\\p{L}).*$", "iu"),
  new RegExp("^(.+?)\\s+(?:hat|feiert)\\s+(?:heute\\s+)?" + count + word + "(?!\\p{L}).*$", "iu"),
  new RegExp("^(?:happy\\s+)?" + count + word + "\\s*(?:(?:von|vom|of)\\s+|[:–-]\\s*|\\s)(.+)$", "iu"),
  new RegExp("^(.+?)[\\s,:–(-]+" + count + word + "(?!\\p{L}).*$", "iu"),
];
/** Whose birthday a calendar entry is: "Geburtstag von Lena (34)" is Lena's. */
export function whose(title: string): { name: string; birthday: boolean; unsure: boolean } {
  const text = clean(title.replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu, " "));
  const cake = /[🎂🎉🎈🥳🍰]/u.test(title);
  const bare = (name: string) => clean(name.replace(/(?:\s*\(|,\s*|\s+)\d{1,3}(?:\s*(?:Jahre?|years?))?\)?$/iu, ""));
  for (const [i, form] of titles.entries()) {
    const m = form.exec(text);
    // "Lenas Geburtstag": whether the s belongs to the name, only a person knows.
    if (m) return { name: bare(m[1]!), birthday: true, unsure: i === 3 && /s$/i.test(m[1]!) };
  }
  return { name: bare(text), birthday: cake, unsure: !cake };
}

function fromCalendar(text: string, zone: string) {
  const people = new Collector();
  let event: Record<string, Line> | null = null;
  let inner = 0; // an alarm inside the event has a title of its own
  let others = 0;
  for (const line of properties(text, ["BEGIN", "END", "SUMMARY", "DTSTART", "RRULE", "CATEGORIES"])) {
    const value = line.value.trim().toUpperCase();
    if (line.name === "BEGIN") {
      if (value === "VEVENT") [event, inner] = [{}, 0];
      else inner++;
    } else if (line.name === "END") {
      if (value !== "VEVENT") inner--;
      else if (event) {
        const title = event["SUMMARY"] ? unescape(plain(event["SUMMARY"])) : "";
        const { name, birthday, unsure } = whose(title);
        const listed = /BIRTHDAY|GEBURTSTAG/i.test(event["CATEGORIES"]?.value ?? "");
        const start = event["DTSTART"]?.value.trim() ?? "";
        // In a calendar just for birthdays the entry may be the bare name.
        const yearly = /FREQ=YEARLY/i.test(event["RRULE"]?.value ?? "") && /^\d{8}$/.test(start);
        if (birthday || listed) people.add(name, startOf(start, zone), start, unsure && !listed ? { unsure } : {});
        else if (yearly && name) people.add(name, startOf(start, zone), start, { unsure: true });
        else others++;
        event = null;
      }
    } else if (event && !inner) event[line.name] ??= line;
  }
  // Someone's appointments are nobody's business here: counted, not named.
  if (others) people.left.push({ name: others === 1 ? "1 anderer Termin" : others + " andere Termine", reason: "Kein Geburtstag" });
  return people.people;
}
/** 20270313T230000Z is the 14th in Berlin. Everything else is the day it says. */
function startOf(value: string, zone: string): Day | null {
  const utc = /^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/.exec(value);
  if (!utc) return readDate(value.replace(/T\d{6}$/, ""));
  const [, y, m, d, h, min] = utc.map(Number);
  return readDate(new Date(Date.UTC(y!, m! - 1, d, h, min)).toLocaleDateString("sv-SE", { timeZone: zone }));
}

// Sealday's own export

function fromSealday(text: string) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = null;
  }
  if (data?.format !== "sealday-export" || !Array.isArray(data.people))
    throw new FileProblem("Diese Datei kann Sealday nicht lesen. Möglich sind VCF, ICS, CSV und die Datei aus „Deine Daten herunterladen“.");
  const people = new Collector();
  for (const p of data.people.slice(0, MAX_ROWS)) {
    if (typeof p?.name !== "string") continue;
    people.add(p.name, valid(p.day, p.month), p.day + "." + p.month + ".", {
      zone: typeof p.zone === "string" ? p.zone : undefined,
      ...(p.relation === "custom" ? relationFrom(String(p.relationLabel ?? "")) : relationFrom(relationTitle(p))),
      language: birthdayLanguages.includes(p.language) ? p.language : "de",
      formal: p.formal === true,
    });
  }
  return people.people;
}

// Tables

export function parseTable(text: string): Table {
  text = text.replace(/^\ufeff/, "");
  const told = /^sep=(.)\r?\n/i.exec(text);
  if (told) text = text.slice(told[0].length);
  const first = text.trimStart().split(/\r\n|\n|\r/, 1)[0]!.replace(/"[^"]*"/g, "");
  const separator = told?.[1] ?? [";", "\t", ","].map((c) => [c, first.split(c).length] as const).sort((a, b) => b[1] - a[1])[0]![0];
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  const endRow = () => {
    row.push(cell);
    if (row.some((c) => c.trim())) rows.push(row.map((c) => c.trim()));
    [row, cell] = [[], ""];
    if (rows.length > MAX_ROWS + 1) throw new FileProblem("Die Tabelle hat mehr als " + MAX_ROWS + " Zeilen. Teile sie bitte auf.");
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') cell += text[++i];
      else quoted = false;
    } else if (c === '"' && !cell.trim()) [quoted, cell] = [true, ""];
    else if (c === separator) [row, cell] = [[...row, cell], ""];
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      endRow();
    } else cell += c;
  }
  if (quoted) throw new FileProblem("Die Tabelle ist unvollständig, ein Anführungszeichen fehlt. Speichere sie bitte noch einmal als CSV.");
  endRow();
  const width = Math.max(0, ...rows.map((r) => r.length));
  if (width < 2) throw new FileProblem("In dieser Datei erkennt Sealday keine Spalten. Möglich sind VCF, ICS und CSV.");
  // A first row with a date in it is a person already, not a heading.
  const headed = rows[0]!.some((c) => Object.values(headings).flat().includes(letters(c))) || !rows[0]!.some((c) => readDate(c));
  const head = headed ? rows.shift()! : [];
  return {
    head: Array.from({ length: width }, (_, i) => head[i] || "Spalte " + (i + 1)),
    rows,
  };
}
const letters = (text: string) => text.toLowerCase().replace(/[^\p{L}]/gu, "");
const headings = {
  full: ["name", "vollername", "vollständigername", "anzeigename", "displayname", "fullname"],
  first: ["vorname", "firstname", "givenname"],
  last: ["nachname", "familienname", "lastname", "familyname", "surname"],
  date: ["geburtstag", "geburtsdatum", "geboren", "geborenam", "birthday", "birthdate", "dateofbirth", "dob", "datum", "date"],
  day: ["tag", "day"],
  month: ["monat", "month"],
  relation: ["beziehung", "relationship"],
  zone: ["zeitzone", "timezone"],
};
/** Which column is what, as far as the headings tell. */
export function guess(table: Table): Mapping {
  const at = (key: keyof typeof headings) => {
    for (const heading of headings[key]) {
      const i = table.head.findIndex((h) => letters(h) === heading);
      if (i >= 0) return i;
    }
    return -1;
  };
  const full = at("full"), first = at("first"), last = at("last"), date = at("date"), month = at("month");
  const names =
    first < 0 ? (full < 0 ? { name: last, last: -1 } : { name: full, last: -1 })
    : last < 0 ? { name: first, last: full } // "Name;Vorname": the first is the family name
    : full < 0 ? { name: first, last }
    : { name: full, last: -1 };
  const days = date >= 0 ? { date, month: -1 } : { date: month < 0 ? -1 : at("day"), month };
  return { ...names, ...days, relation: at("relation"), zone: at("zone") };
}
export function datesOf(table: Table, map: Mapping) {
  return map.date < 0 || map.month >= 0 ? [] : table.rows.map((r) => r[map.date] ?? "");
}
export function fromTable(table: Table, map: Mapping, order: Order): People {
  const people = new Collector();
  const text = (row: string[], i: number) => (i < 0 ? "" : (row[i] ?? "")).replace(/^'(?=[=+@-])/, "");
  for (const row of table.rows) {
    const day = text(row, map.date), month = text(row, map.month);
    // Outlook writes 0/0/00 for nobody knows.
    const written = map.month >= 0 ? (day && month ? day + "." + month + "." : "") : /^[0./-]*$/.test(day) ? "" : day;
    const date = map.month < 0 ? readDate(written, order) : valid(+day.replace(/\.$/, ""), +month || monthNamed(month));
    people.add([text(row, map.name), text(row, map.last)].join(" "), date, written, {
      ...relationFrom(text(row, map.relation)),
      zone: text(row, map.zone) || undefined,
    });
  }
  return people.people;
}

// Writing

type Kept = Pick<Person, "id" | "name" | "day" | "month" | "zone" | "relation" | "relationLabel">;
const two = (n: number) => String(n).padStart(2, "0");
/** Lines of at most 75 bytes, never cut inside a character. */
function folded(line: string) {
  const parts = [""];
  let size = 0;
  for (const c of line) {
    const bytes = new TextEncoder().encode(c).length;
    if (size + bytes > 73) {
      parts.push("");
      size = 0;
    }
    parts[parts.length - 1] += c;
    size += bytes;
  }
  return parts.join("\r\n ");
}
const lines = (rows: string[]) => rows.map((row) => folded(row) + "\r\n").join("");
const escape = (text: string) => clean(text).replace(/[\\;,]/g, "\\$&");

/**
 * vCard 3.0, which every address book reads. It has no birthday without a
 * year, so the year is 1604 with Apple's mark that it means none.
 */
export function toCards(people: Kept[]) {
  return lines(people.flatMap((p) => [
    "BEGIN:VCARD", "VERSION:3.0", "N:;" + escape(p.name) + ";;;", "FN:" + escape(p.name),
    "BDAY;X-APPLE-OMIT-YEAR=1604:1604-" + two(p.month) + "-" + two(p.day), "END:VCARD",
  ]));
}
export function toCalendar(people: Kept[], now: Date) {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, "");
  const leap = Math.floor(now.getFullYear() / 4) * 4;
  return lines([
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Sealday//Geburtstage//DE", "CALSCALE:GREGORIAN",
    ...people.flatMap((p) => {
      const last = p.day === 29 && p.month === 2;
      return [
        "BEGIN:VEVENT", "UID:geburtstag-" + p.id + "@sealday", "DTSTAMP:" + stamp,
        "DTSTART;VALUE=DATE:" + (last ? leap : now.getFullYear()) + two(p.month) + two(p.day),
        // The last day of February: the 29th in leap years, otherwise the 28th, as in Sealday.
        "RRULE:FREQ=YEARLY" + (last ? ";BYMONTH=2;BYMONTHDAY=-1" : ""),
        "SUMMARY:Geburtstag von " + escape(p.name), "CATEGORIES:Geburtstag", "TRANSP:TRANSPARENT", "END:VEVENT",
      ];
    }),
    "END:VCALENDAR",
  ]);
}
/** Day and month in columns of their own: spreadsheets turn "14.3." into a date with a year. */
export function toTable(people: Kept[]) {
  // A leading = + - or @ would be a formula, so it gets the usual apostrophe.
  const cell = (text: string) => '"' + clean(text).replace(/^[=+@-]/, "'$&").replaceAll('"', '""') + '"';
  return "\ufeff" + [
    "Name;Tag;Monat;Zeitzone;Beziehung",
    ...people.map((p) => [cell(p.name), p.day, p.month, cell(p.zone), cell(relationTitle(p))].join(";")),
  ].map((row) => row + "\r\n").join("");
}
