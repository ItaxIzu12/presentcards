import { rulesOf, type Language } from "./languages";
import { forCouple, formOf, kindOf, type Kind } from "./occasion-cards";

// How the editors name languages and forms of address. German, because the
// app is, whatever language the card has. Not part of the recipients' page.

export type Address = "one" | "several" | "formal";
type Names = {
  title: string;
  /** What the forms of address are called in the language itself. */
  one: string;
  several?: string;
  formal?: string;
  /** One sender and several. */
  writers?: [string, string];
  /** What someone who does not write the language every day should know. */
  hint?: string;
};
const names: Record<Language, Names> = {
  de: { title: "Deutsch", one: "du", several: "ihr", formal: "Sie", writers: ["ich", "wir"] },
  en: { title: "Englisch", one: "you", writers: ["I", "we"] },
  fr: { title: "Französisch", one: "tu", several: "vous", formal: "vous" },
  es: {
    title: "Spanisch", one: "tú", several: "vosotros", formal: "usted, ustedes",
    hint: "„Vosotros“ sagt man in Spanien. Für mehrere Menschen in Lateinamerika passt die höfliche Form, sie kommt ohne Anrede aus.",
  },
  it: { title: "Italienisch", one: "tu", several: "voi", formal: "Lei" },
  zh: { title: "Chinesisch (vereinfacht)", one: "你", several: "你们", formal: "您" },
  "zh-Hant": { title: "Chinesisch (traditionell)", one: "你", several: "你們", formal: "您" },
  ja: {
    title: "Japanisch", one: "です・ます", formal: "敬語",
    hint: "In der sehr höflichen Form ergänzt die Karte „様“, wenn der Name noch keine Anrede hat. Sonst gehört ein „さん“ oder „ちゃん“ zum Namen, wenn du es so sagst.",
  },
  ko: {
    title: "Koreanisch", one: "해요체", formal: "합쇼체",
    hint: "In der sehr höflichen Form ergänzt die Karte „님“, wenn der Name noch keine Anrede hat.",
  },
};
/** A newer server can know a language this version does not. */
const namesOf = (language: Language = "de") => names[language] ?? names.de;
export const languageName = (language: Language = "de") => namesOf(language).title;
export const languageHint = (language: Language = "de") => namesOf(language).hint ?? "";
export const kindLanguages = (kind: Kind): Language[] => kind.languages ?? ["de", "en"];

/**
 * Texts nobody who grew up with the language has read yet. Take a language out
 * once someone has gone through world-words.ts, page-words.ts and both files
 * with templates.
 */
export const unchecked: Language[] = ["fr", "es", "it", "zh", "zh-Hant", "ja", "ko"];

/** What the form does on its own, below the choice of address and sender. */
export function voiceHint(language: Language = "de") {
  if (language === "de") return "Sealday schlägt „ihr“ nach dem Namen und „wir“ nach den Unterschriften vor. Du kannst beides ändern.";
  if (language === "en") return "Sealday schlägt „we“ nach den Unterschriften vor. Du kannst es ändern.";
  return rulesOf(language).forms.includes("several")
    ? "Sealday schlägt die Anrede nach dem Namen vor. Du kannst sie ändern."
    : "Im Zweifel ist die höflichere Form richtig.";
}
/** The forms of address to choose from. Empty where a language has only one. */
export function addressesOf(kind: string, language: Language = "de"): { id: Address; title: string }[] {
  const { forms } = rulesOf(language);
  const { one, several, formal } = namesOf(language);
  const couple = forCouple(kind);
  const many = couple ? "Das Paar" : "Mehrere";
  const list: { id: Address; title: string }[] = [];
  if (forms.includes("several")) list.push({ id: "several", title: `${many} (${several})` });
  else if (couple) list.push({ id: "several", title: many });
  if (forms.includes("formal") && !kindOf(kind).informal)
    list.push({ id: "formal", title: `${language === "de" ? "Formell" : forms.includes("several") ? "Respektvoll" : "Sehr höflich"} (${formal})` });
  if (!list.length) return [];
  // Japanese and Korean only differ in politeness, not in the number of people.
  const first = forms.length === 1 ? `Freundlich (${one})` : forms.length ? `Eine Person (${one})` : "Eine Person";
  return [{ id: "one", title: first }, ...list];
}
export function addressOf(kind: string, language: Language = "de", voice: { plural?: boolean; formal?: boolean }): Address {
  return formOf(kind, language, { plural: voice.plural, formal: voice.formal }) as Address;
}
/** Most languages leave out who is writing, so there is nothing to choose. */
export function writersOf(language: Language = "de"): { we: boolean; title: string }[] {
  const { writers } = namesOf(language);
  return writers ? [{ we: false, title: `Eine Person (${writers[0]})` }, { we: true, title: `Mehrere (${writers[1]})` }] : [];
}
