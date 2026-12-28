// The languages a card can be written in, and how each of them addresses
// someone. Has nothing to do with the language of the app, which is German.
// The recipients' page loads this file; names for the editors are in
// language-names.ts. A language is chosen by the sender or the recipient's
// browser, never guessed from a name, a place or a time zone.

/** Two scripts of Chinese are two languages here: neither is turned into the other. */
export type Language = "de" | "en" | "fr" | "es" | "it" | "zh" | "zh-Hant" | "ja" | "ko";

type Rules = {
  /** What a language calls itself towards browsers and screen readers. */
  tag: string;
  /** Forms besides the usual one: for several people, and a respectful one. */
  forms: ("several" | "formal")[];
  /** Whether the texts differ between one sender and several. The others leave out who writes. */
  we?: true;
  /** What a respectful card adds to a name that has no title yet. */
  honorific?: string;
};
export const languages: Record<Language, Rules> = {
  de: { tag: "de", forms: ["several", "formal"], we: true },
  en: { tag: "en", forms: [], we: true },
  fr: { tag: "fr", forms: ["several", "formal"] },
  es: { tag: "es", forms: ["several", "formal"] },
  it: { tag: "it", forms: ["several", "formal"] },
  zh: { tag: "zh-Hans", forms: ["several", "formal"] },
  "zh-Hant": { tag: "zh-Hant", forms: ["several", "formal"] },
  // Both leave out "you", so the number does not show. Politeness does.
  ja: { tag: "ja", forms: ["formal"], honorific: " 様" },
  ko: { tag: "ko", forms: ["formal"], honorific: " 님" },
};
/** Languages of birthday cards. The same as LANGUAGES in api/cards/relations.py. */
export const birthdayLanguages = Object.keys(languages) as Language[];

/** A newer server can know a language this version does not. */
export const rulesOf = (language: Language = "de") => languages[language] ?? languages.de;
export const langTag = (language: Language = "de") => rulesOf(language).tag;

const titled = /(様|さま|さん|くん|君|ちゃん|先生|殿|님|씨|선생|교수|박사)$/;
/**
 * The name as the card prints it. Japanese and Korean do not put a bare name
 * on a respectful card. Whoever wrote a title has decided already.
 */
export function nameOnCard({ name, language, formal }: { name: string; language?: Language; formal?: boolean }) {
  const plain = name.trim();
  const { honorific } = rulesOf(language);
  return formal && honorific && plain && !titled.test(plain) ? plain + honorific : plain;
}

/** For the words shown before the card is there: the first language of the browser we know. */
export function readerLanguage(preferred: readonly string[] = navigator.languages): Language {
  for (const tag of preferred) {
    const [base, ...rest] = tag.toLowerCase().split("-");
    if (base === "zh") return rest.some((part) => ["hant", "tw", "hk", "mo"].includes(part)) ? "zh-Hant" : "zh";
    if (base! in languages) return base as Language;
  }
  return "en";
}
