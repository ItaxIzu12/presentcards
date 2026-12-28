// Puts the birthday templates together, one set for each language, form of
// address and sender. As in occasion-library.ts, every form has its own texts.
import { formOf, type Form, type Language, type Voice } from "./app/occasion-cards";
import { birthdayFormalWe, birthdaySeveral, birthdaySeveralWe, birthdayWe, birthdayWeEn } from "./birthday-texts";
import { birthdayWorld } from "./birthday-texts-world";
import { impersonal, merged } from "./occasion-library";
import type { Topic } from "./occasion-texts";
import { birthdayTopics, englishTopics, formalTopics } from "./wishes";

// Two groups of the general library are written for another form of address.
const forTwo = "Für zwei oder mehr";
const others = [forTwo, "Mit „Sie“"];
const one: Topic[] = birthdayTopics.map((t) => ({ name: t.name, groups: t.groups.filter((g) => !others.includes(g.tone)) }));
const several: Topic[] = [
  { name: "Für mehrere", groups: [...birthdaySeveral, ...birthdayTopics[0].groups.filter((g) => g.tone === forTwo)] },
];
/** What several senders can say as well. Between two people in love there is only one. */
const shared = (topics: Topic[]) => impersonal(topics.filter((t) => t.name !== "Partnerschaft"));

const sets: Record<string, Topic[]> = {
  "de one": one,
  "de several": several,
  "de formal": formalTopics,
  "de oneWe": merged([{ name: "Von mehreren", groups: birthdayWe }], shared(one)),
  "de severalWe": merged([{ name: "Für mehrere", groups: birthdaySeveralWe }], shared(several)),
  "de formalWe": merged([{ name: "Mit „Sie“", groups: birthdayFormalWe }], shared(formalTopics)),
  "en one": englishTopics,
  "en oneWe": merged([{ name: "Englisch", groups: birthdayWeEn }], shared(englishTopics)),
};
for (const [language, forms] of Object.entries(birthdayWorld))
  for (const [form, topics] of Object.entries(forms)) sets[language + " " + form] = topics;
export function birthdayForm(language: Language = "de", voice: Voice = {}): Form {
  return formOf("birthday", language, voice);
}
/** The same list every time, so an open library keeps its place. */
export function birthdayTexts(language: Language = "de", voice: Voice = {}): Topic[] {
  return sets[language + " " + birthdayForm(language, voice)]!;
}
export const everyBirthdaySet = Object.values(sets);
