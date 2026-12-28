// Puts the template sets together: one for every occasion, language and form
// of address. Each form has texts written for it. Nothing is turned from one
// form into another.
import { formOf, kinds, type Form, type Language, type OccasionKind, type Voice } from "./app/occasion-cards";
import { languages } from "./app/languages";
import { asiaTexts } from "./occasion-texts-asia";
import { occasionTexts, type TextSet, type Topic } from "./occasion-texts";
import { formalTexts } from "./occasion-texts-formal";
import { formalWeTexts } from "./occasion-texts-formal-we";
import { pluralTexts, pluralTextsEn } from "./occasion-texts-plural";
import { pluralWeTexts, pluralWeTextsEn } from "./occasion-texts-plural-we";
import { weTexts, weTextsEn } from "./occasion-texts-we";
import { worldTexts } from "./occasion-texts-world";

type Sets = Partial<Record<OccasionKind, TextSet>>;
const single = (language: Language): Sets =>
  Object.fromEntries(Object.entries(occasionTexts).map(([kind, sets]) => [kind, sets?.[language as "de"]]));
const written: Partial<Record<Language, Partial<Record<Form, Sets>>>> = {
  de: {
    one: single("de"), several: pluralTexts, formal: formalTexts,
    oneWe: weTexts, severalWe: pluralWeTexts, formalWe: formalWeTexts,
  },
  en: { one: single("en"), several: pluralTextsEn, oneWe: weTextsEn, severalWe: pluralWeTextsEn },
};

// A text that never says "ich" reads the same from one sender or several, so
// it is offered for both. Between two people in love there is only one.
const alone = /\b(ich|mir|mich|mein(e[mnrs]?)?|I|me|my|mine|myself)\b/i;
const intimate = ["Partnerschaft", "Romantisch", "For your partner", "Romantic"];
/** The groups without a single sender. What is left of a group can be empty. */
export const impersonal = (topics: Topic[]): Topic[] =>
  topics.map((t) => ({
    name: t.name,
    groups: t.groups
      .filter((g) => !intimate.includes(g.tone))
      .map((g) => ({ tone: g.tone, texts: g.texts.filter((x) => !alone.test(x.headline + " " + x.message)) })),
  }));
const shareable = (kind: OccasionKind, topics: Topic[]): Topic[] =>
  kind === "anniversary" ? [] : impersonal(topics.filter((t) => t.name !== "Valentinstag"));

/** The texts written for several senders first, then what fits them as well. */
export function merged(own: Topic[], more: Topic[]): Topic[] {
  const topics = own.map((t) => ({ name: t.name, groups: t.groups.map((g) => ({ ...g })) }));
  for (const { name, groups } of more) {
    let topic = topics.find((t) => t.name === name);
    if (!topic) topics.push((topic = { name, groups: [] }));
    for (const { tone, texts } of groups) {
      const group = topic.groups.find((g) => g.tone === tone);
      if (group) group.texts = [...group.texts, ...texts];
      else if (texts.length > 1) topic.groups.push({ tone, texts });
    }
  }
  return topics.filter((t) => t.groups.length);
}
const joined = (kind: OccasionKind, own: TextSet, single: TextSet): TextSet => ({
  topics: merged(own.topics, shareable(kind, single.topics)),
  closings: own.closings,
});

const library = new Map<string, TextSet>();
for (const language of Object.keys(languages) as Language[])
  for (const { id } of kinds)
    for (const form of ["one", "several", "formal", "oneWe", "severalWe", "formalWe"] as const) {
      const texts = (f: Form) => written[language]?.[f]?.[id] ?? worldTexts[id]?.[language]?.[f] ?? asiaTexts[language]?.[id]?.[f];
      const own = texts(form);
      if (!own) continue;
      const lone = form.endsWith("We") && texts(form.slice(0, -2) as Form);
      library.set([id, language, form].join(" "), lone ? joined(id, own, lone) : own);
    }

/** The same object every time, so an open library keeps its place. */
export function textsFor(kind: OccasionKind, language: Language, voice: Voice): TextSet {
  return library.get([kind, language, formOf(kind, language, voice)].join(" "))!;
}
export const everySet: ReadonlyMap<string, TextSet> = library;
