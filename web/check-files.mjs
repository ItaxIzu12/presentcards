// What address books, calendars and spreadsheets write must be understood, and
// what Sealday writes must come back unchanged. Invented people only.
import assert from "node:assert/strict";
import { build } from "esbuild";
const { outputFiles } = await build({
  entryPoints: [new URL("./app/people-files.ts", import.meta.url).pathname],
  bundle: true, format: "esm", write: false,
});
const f = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));
const bytes = (text) => new TextEncoder().encode(text);
const read = (text) => f.read(typeof text === "string" ? bytes(text) : text, "Europe/Berlin");
const brief = ({ found }) => found.map((p) => `${p.name} ${p.day}.${p.month}.${p.unsure ? " ?" : ""}`);
const reasons = ({ left }) => left.map((l) => `${l.name}: ${l.reason}`);
const table = (text, order) => {
  const { table } = read(text);
  const map = f.guess(table);
  const guessed = f.orderOf(f.datesOf(table, map));
  return { ...f.fromTable(table, map, order ?? guessed.order), map, guessed, table };
};

// Dates
for (const [text, wanted] of Object.entries({
  "14.3.1990": "14.3", "14.03.": "14.3", "14. 3. 90": "14.3", "1990-03-14": "14.3", "19900314": "14.3", "--0314": "14.3",
  "--03-14": "14.3", "1990-03-14T00:00:00Z": "14.3", "1990-03-14 00:00:00": "14.3", "14. März 1990": "14.3", "14 Mar 1990": "14.3",
  "14-Mar-90": "14.3", "March 14, 1990": "14.3", "Mar 14th": "14.3", "29.2.": "29.2", "24. Dez.": "24.12", "1. Jänner": "1.1",
  "3/4/1990": "3.4", "03-04-1990": "3.4", "14/3": "14.3",
  "31.2.1990": null, "30.02.": null, "14.13.1990": null, "14/13/1990": null, "32947": null, "circa 1990": null, "14": null, "": null,
  "14. Foo": null, "0.0.": null, "---14": null, "1990": null,
})) {
  const date = f.readDate(text);
  assert.equal(date && `${date.day}.${date.month}`, wanted, text);
}
assert.deepEqual(f.readDate("3/4/1990", "mdy"), { day: 4, month: 3 });
const order = (...dates) => { const o = f.orderOf(dates); return [o.order, o.sure]; };
assert.deepEqual(order("3/4/1990", "14/4/1990"), ["dmy", true]);
assert.deepEqual(order("3/4/1990", "4/14/1990"), ["mdy", true]);
assert.deepEqual(order("3/4/1990", "0/0/00"), ["dmy", false]);
assert.deepEqual(order("3/4/1990", "40/40/90", "31/2/90"), ["dmy", false]);
assert.deepEqual(order("14/4/1990", "4/14/1990"), ["dmy", false]);
assert.deepEqual(order("5/5/1990", "14.3.1990", ""), ["dmy", true]);

// vCard, in the spellings of iPhone, Android and older phones
const cards = read([
  "BEGIN:VCARD", "VERSION:3.0", "N:Beispiel;Lena;;;", "FN:Lena Beispiel", "item1.TEL:+49 30 1", "PHOTO;ENCODING=b;TYPE=JPEG:/9j/4AAQ", " BDAY:2001-01-01", " AAAA",
  "BDAY;value=date:1990-03-14", "NOTE:BDAY:2000-01-01", "END:VCARD",
  "BEGIN:VCARD", "VERSION:3.0", "FN:Tom Mus", " ter", "BDAY;X-APPLE-OMIT-YEAR=1604:1604-02-29", "END:VCARD",
  "BEGIN:VCARD", "VERSION:4.0", "FN:Weiß\\, Änne", "BDAY:--0501", "END:VCARD",
  "BEGIN:VCARD", "VERSION:2.1", "N;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:M=C3=BCller;J=C3=B6=", "rg;;;", "BDAY:19801224", "END:VCARD",
  "BEGIN:VCARD", "VERSION:3.0", "FN:Ohne Datum", "END:VCARD",
  "BEGIN:VCARD", "VERSION:4.0", "FN:Unklar", "BDAY;VALUE=text:circa 1800", "END:VCARD",
  "BEGIN:VCARD", "VERSION:3.0", "FN:lena  beispiel", "BDAY:1990-03-14", "END:VCARD",
].join("\r\n"));
assert.equal(cards.kind, "vcf");
assert.deepEqual(brief(cards.people), ["Lena Beispiel 14.3.", "Tom Muster 29.2.", "Weiß, Änne 1.5.", "Jörg Müller 24.12."]);
assert.deepEqual(reasons(cards.people), ["Ohne Datum: Kein Geburtstag eingetragen", "Unklar: Datum nicht lesbar: circa 1800"]);
assert.ok(!/1990|\+49/.test(JSON.stringify(cards)), "Geburtsjahr oder Telefonnummer übernommen");

// Calendars
for (const [title, name, unsure = false] of [
  ["Geburtstag von Lena Beispiel", "Lena Beispiel"], ["Lena Beispiel hat Geburtstag", "Lena Beispiel"], ["Lena's 30th birthday", "Lena"],
  ["Lena Beispiel’s Birthday", "Lena Beispiel"], ["🎂 Lena Beispiel (34)", "Lena Beispiel"], ["Geburtstag: Lena", "Lena"], ["Lena Geburtstag", "Lena"],
  ["40. Geburtstag Lena", "Lena"], ["Lenas Geburtstag", "Lenas", true], ["Happy Birthday Lena", "Lena"], ["Lena Beispiel - Geburtstag", "Lena Beispiel"],
]) {
  const w = f.whose(title);
  assert.deepEqual([w.name, w.birthday, w.unsure], [name, true, unsure], title);
}
const event = (...rows) => ["BEGIN:VEVENT", ...rows, "END:VEVENT"];
const calendar = read(["BEGIN:VCALENDAR", "VERSION:2.0",
  ...event("DTSTART;VALUE=DATE:19900314", "RRULE:FREQ=YEARLY", "BEGIN:VALARM", "SUMMARY:Geburtstag von Falsch", "END:VALARM", "SUMMARY:Geburtstag von Le", " na"),
  ...event("DTSTART:20240313T230000Z", "SUMMARY:Tom hat Geburtstag"),
  ...event("DTSTART;TZID=Europe/Berlin:20240315T090000", "SUMMARY:Bens Geburtstag"),
  ...event("DTSTART;VALUE=DATE:20200501", "RRULE:FREQ=YEARLY;INTERVAL=1", "SUMMARY:Mira Muster"),
  ...event("DTSTART;VALUE=DATE:20200601", "CATEGORIES:Birthday", "SUMMARY:Aylin"),
  ...event("DTSTART:20240315T090000", "SUMMARY:Geheimer Arzttermin"),
  "END:VCALENDAR"].join("\r\n"));
assert.deepEqual(brief(calendar.people), ["Lena 14.3.", "Tom 14.3.", "Bens 15.3. ?", "Mira Muster 1.5. ?", "Aylin 1.6."]);
assert.deepEqual(reasons(calendar.people), ["1 anderer Termin: Kein Geburtstag"]);

// Tables
let t = table('Vorname;Nachname;Geburtstag;Telefon\r\nLena;"Beispiel; geb. ""Muster""";14.03.1990;1\r\nTom;Muster;;2\r\n;;;\r\n');
assert.deepEqual(brief(t), ['Lena Beispiel; geb. "Muster" 14.3.']);
assert.deepEqual(reasons(t), ["Tom Muster: Kein Geburtstag eingetragen"]);
t = table("First Name,Middle Name,Last Name,Birthday,E-mail 1 - Value\nLena,,Beispiel,1990-03-14,a@example.com\n");
assert.deepEqual(brief(t), ["Lena Beispiel 14.3."]);
t = table("Name,Given Name,Family Name,Birthday\nLena Beispiel,Lena,Beispiel, --03-14\n");
assert.deepEqual(brief(t), ["Lena Beispiel 14.3."]);
t = table("Name;Vorname;Geburtsdatum\nBeispiel;Lena;14.3.90");
assert.deepEqual(brief(t), ["Lena Beispiel 14.3."]);
t = table('"First Name","Last Name","Birthday"\n"Lena","Beispiel","3/14/1990"\n"Tom","Muster","0/0/00"\n"Ben","","4/3/1990"');
assert.deepEqual([brief(t), t.guessed.sure], [["Lena Beispiel 14.3.", "Ben 3.4."], true]);
assert.deepEqual(reasons(t), ["Tom Muster: Kein Geburtstag eingetragen"]);
t = table("Lena Beispiel\t14.3.1990\nTom Muster\t1. Mai");
assert.deepEqual([t.table.head, t.map.name, t.table.rows.length], [["Spalte 1", "Spalte 2"], -1, 2]);
t = table("Name;Tag;Monat;Beziehung\nLena;14;März;Familie\nTom;1.;5;Chor\nBen;31;2;x\nMia;2;5;constructor");
assert.deepEqual(brief(t), ["Lena 14.3.", "Tom 1.5.", "Mia 2.5."]);
assert.deepEqual(t.found.map((p) => p.relation + p.relationLabel), ["family", "customChor", "customconstructor"]);
// Excel in Germany writes Windows characters, "Unicode text" is UTF-16.
const latin = new Uint8Array([..."Name;Geburtstag\nJ\xf6rg M\xfcller;1.5.1980"].map((c) => c.charCodeAt(0)));
assert.deepEqual(brief(table(latin)), ["Jörg Müller 1.5."]);
assert.deepEqual(brief(table(new Uint8Array([0xff, 0xfe, ...Buffer.from("Name\tGeburtstag\nJörg\t1.5.1980", "utf16le")]))), ["Jörg 1.5."]);

// Broken and foreign files are explained
for (const [data, says] of [
  ["", /leer/], [new Uint8Array([0x50, 0x4b, 3, 4]), /CSV/], ["a\0b;c", /nicht lesen/], ["nur Text", /keine Spalten/], ['Name;Tag\n"Lena;1', /Anführungszeichen/],
  ["{}", /nicht lesen/], ["{kaputt", /nicht lesen/], ['{"format":"sealday-export","people":5}', /nicht lesen/],
  ["Name;Geburtstag\n" + "A;1.1.\n".repeat(5002), /5000 Zeilen/],
]) assert.throws(() => read(data), (e) => e instanceof f.FileProblem && says.test(e.message), String(data).slice(0, 20));
assert.deepEqual(read("BEGIN:VCARD\nFN:Abgebrochen\nBDAY:1990").people, { found: [], left: [] });
assert.match(table("Name;Geburtstag\n" + "x".repeat(81) + ";1.1.").left[0].reason, /länger als 80/);

// Out and in again
const people = [
  { id: 1, name: "Lena; \"Beispiel\", geb. Müßig\\Muster mit einem ziemlich langen Namen 🎂 und mehr", day: 29, month: 2, zone: "Asia/Tokyo", relation: "custom", relationLabel: "Chor" },
  { id: 2, name: "=1+1", day: 14, month: 3, zone: "Europe/Berlin", relation: "family", relationLabel: "" },
  { id: 3, name: "-Tom", day: 1, month: 12, zone: "UTC", relation: "", relationLabel: "" },
];
const same = (found, names = people.map((p) => p.name)) =>
  assert.deepEqual(found.map((p) => [p.name, p.day, p.month]), people.map((p, i) => [names[i], p.day, p.month]));
same(read(f.toCards(people)).people.found);
const ics = f.toCalendar(people, new Date("2027-01-02T10:00:00Z"));
same(read(ics).people.found, people.map((p) => p.name.replace(" 🎂", "")));
assert.match(ics, /DTSTART;VALUE=DATE:20240229\r\nRRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1\r\n/);
assert.ok([ics, f.toCards(people)].every((text) => text.split("\r\n").every((l) => Buffer.byteLength(l) <= 75)));
const csv = f.toTable(people);
const back = table(csv);
same(back.found);
assert.deepEqual(back.found.map((p) => [p.zone, p.relation, p.relationLabel]), people.map((p) => [p.zone, p.relation, p.relationLabel]));
assert.match(csv, /"'=1\+1"/);
const own = read(JSON.stringify({ format: "sealday-export", people: people.map((p) => ({ ...p, message: "Geheim", language: "en", formal: true })) }));
same(own.people.found);
assert.deepEqual([own.people.found[0].relationLabel, own.people.found[0].language, own.people.found[0].message], ["Chor", "en", undefined]);
console.log("Dateien für Import und Export geprüft.");
