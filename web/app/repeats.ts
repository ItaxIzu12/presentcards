// How an occasion someone made up can get its date. The rules are worked out
// in calendar.py; here they only have names.
export type Pattern = "day" | "weekday" | "easter";
export const pauses = [2, 3, 4, 5, 10, 25];
export const numbers = [
  { id: "1", name: "Erster" },
  { id: "2", name: "Zweiter" },
  { id: "3", name: "Dritter" },
  { id: "4", name: "Vierter" },
  { id: "last", name: "Letzter" },
];
export const weekdaysOf = [
  { id: "mon", name: "Montag" },
  { id: "tue", name: "Dienstag" },
  { id: "wed", name: "Mittwoch" },
  { id: "thu", name: "Donnerstag" },
  { id: "fri", name: "Freitag" },
  { id: "sat", name: "Samstag" },
  { id: "sun", name: "Sonntag" },
];
const easter = [
  { rule: "easter-48", name: "Rosenmontag" },
  { rule: "easter-46", name: "Aschermittwoch" },
  { rule: "easter-2", name: "Karfreitag" },
  { rule: "easter+0", name: "Ostersonntag" },
  { rule: "easter+1", name: "Ostermontag" },
  { rule: "easter+39", name: "Christi Himmelfahrt" },
  { rule: "easter+49", name: "Pfingstsonntag" },
  { rule: "easter+50", name: "Pfingstmontag" },
  { rule: "easter+60", name: "Fronleichnam" },
];
/** The usual days, and the current one if it is none of them. */
export function easterDays(rule: string) {
  if (easter.some((x) => x.rule === rule)) return easter;
  const days = Number(rule.slice(6));
  return [...easter, { rule, name: Math.abs(days) + (days < 0 ? " Tage vor Ostern" : " Tage nach Ostern") }];
}
