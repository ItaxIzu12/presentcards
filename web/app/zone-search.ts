import { currentZone, zoneCity } from "./dates";

// Finding a time zone. The names are IANA names as the browser lists them,
// "Asia/Tokyo". People look for a country or for the German name of a city.

/** German names of cities whose zone is spelled differently or named after another city. */
const cities: Record<string, string> = {
  "Asia/Tokyo": "Tokio Osaka", "Asia/Shanghai": "Peking Beijing Schanghai Shenzhen", "Asia/Hong_Kong": "Hongkong",
  "Asia/Taipei": "Taipeh", "Asia/Seoul": "Busan", "Asia/Singapore": "Singapur", "Asia/Kolkata": "Kalkutta Delhi Mumbai", "Asia/Ho_Chi_Minh": "Hanoi Saigon", "Asia/Tehran": "Teheran",
  "Asia/Riyadh": "Riad", "Asia/Damascus": "Damaskus", "Asia/Tbilisi": "Tiflis", "Europe/Rome": "Rom Mailand", "Europe/Vienna": "Wien",
  "Europe/Zurich": "Zürich Genf Bern", "Europe/Prague": "Prag", "Europe/Warsaw": "Warschau", "Europe/Moscow": "Moskau",
  "Europe/Athens": "Athen", "Europe/Brussels": "Brüssel", "Europe/Copenhagen": "Kopenhagen", "Europe/Lisbon": "Lissabon",
  "Europe/Bucharest": "Bukarest", "Europe/Belgrade": "Belgrad", "Europe/Kyiv": "Kiew Kyjiw",
  "Europe/Berlin": "München Hamburg Köln Frankfurt", "Europe/Istanbul": "Ankara", "Europe/Madrid": "Barcelona",
  "Africa/Cairo": "Kairo", "Africa/Algiers": "Algier", "America/New_York": "USA Washington Boston Miami", "America/Chicago": "USA Houston Dallas",
  "America/Denver": "USA", "America/Los_Angeles": "USA San Francisco Seattle", "America/Toronto": "Montreal Ottawa", "America/Mexico_City": "Mexiko-Stadt",
  "America/Havana": "Havanna", "America/Sao_Paulo": "Rio de Janeiro", "Australia/Sydney": "Canberra",
};
const plain = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replaceAll("_", " ").trim();

/** "Mitteleuropäische Zeit": the browser knows it in German. */
function described(zone: string) {
  try {
    const parts = new Intl.DateTimeFormat("de-DE", { timeZone: zone, timeZoneName: "longGeneric" }).formatToParts(0);
    return parts.find((p) => p.type === "timeZoneName")?.value ?? "";
  } catch {
    return ""; // an older browser: the list is still found by its own names
  }
}
/** The countries of each zone, in German. Browsers know them; one that does not leaves them out. */
function countries() {
  const found = new Map<string, string>();
  const names = new Intl.DisplayNames("de-DE", { type: "region", fallback: "none" });
  const letters = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i));
  for (const code of letters.flatMap((a) => letters.map((b) => a + b))) {
    const country = names.of(code);
    if (!country) continue;
    const locale = new Intl.Locale("und-" + code) as Intl.Locale & { getTimeZones?: () => string[] | undefined };
    for (const zone of (locale.getTimeZones?.() ?? []).map(currentZone))
      found.set(zone, (found.get(zone) ?? "") + " " + country);
  }
  return found;
}
let words: Map<string, string> | undefined;
/** Built with the first search and kept, it takes a tenth of a second. */
function wordsOf(zones: string[]) {
  if (words) return words;
  const home = countries();
  return (words = new Map(
    zones.map((z) => [z, plain([z, zoneCity(z), cities[z] ?? "", home.get(z) ?? "", described(z)].join(" "))]),
  ));
}
/** Names that begin like the query come first. */
export function findZones(zones: string[], query: string) {
  const q = plain(query);
  if (!q) return zones;
  const known = wordsOf(zones);
  const found = zones.filter((z) => (known.get(z) ?? plain(z)).includes(q));
  const own = (z: string) => Number(plain(z).includes(q));
  return found.sort((a, b) => own(b) - own(a));
}
