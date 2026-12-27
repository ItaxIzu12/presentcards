// Every occasion card must have a standard text and templates that fit whom it
// addresses and who writes, in both languages. Part of the build, because it
// looks at the texts as the editor and the card put them together.
import { build } from "esbuild";
const { outputFiles } = await build({
  stdin: {
    contents: 'export * from "./occasion-library"; export * from "./app/occasion-cards"; export { birthdayTexts, birthdayForm, everyBirthdaySet } from "./birthday-library"; export { fitting } from "./app/fitting"; export { namesSeveral } from "./app/occasion-names"; export { birthdayWords } from "./app/birthday-words";',
    resolveDir: import.meta.dirname,
    loader: "ts",
  },
  bundle: true, format: "esm", write: false,
});
const { kinds, wordingOf, formOf, forCouple, textsFor, everySet, birthdayTexts, birthdayForm, everyBirthdaySet, birthdayWords, fitting, namesSeveral } = await import(
  "data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64")
);
const word = (list, flags = "iu") => new RegExp("(?<!\\p{L})(" + list + ")(?!\\p{L})", flags);
const du = word("du|dir|dich|dein(e[mnrs]?)?");
const ihr = word("euch|euer|eure[mnrs]?");
const sie = word("Sie|Ihnen|Ihre[mnrs]?", "u");
const ich = word("ich|mir|mich|mein(e[mnrs]?)?|I|me|my|mine|myself");
const both = word("you both|you two|two of you|pair of you|both of you");
const problems = [];
const seen = new Set();
const bools = [false, true];
for (const { id, languages = ["de", "en"] } of kinds)
  for (const language of languages)
    for (const plural of bools) for (const formal of bools) for (const we of bools) {
      const voice = { plural, formal, we };
      const form = formOf(id, language, voice);
      const where = [id, language, form].join(" ");
      if (seen.has(where)) continue;
      seen.add(where);
      const set = textsFor(id, language, voice);
      if (!set || set.topics[0].groups[0].texts.length < 3 || set.closings.length < 3) {
        problems.push(where + ": zu wenige Texte");
        continue;
      }
      // A couple is still "ihr" to a guest writing to one of them.
      const refused =
        language === "en" ? [] : language === "zh" ? { formal: [/你/], several: [/您|你(?!们)/], one: [/您|你们/] }[form] : form.startsWith("formal") ? [du, ihr] : form.startsWith("several") ? [du, sie] : [sie];
      // Nothing outside ordinary Chinese writing, and no half-width punctuation.
      if (language === "zh") refused.push(/[A-Za-z,.!?！]/);
      if (form.endsWith("We")) refused.push(ich);
      const { envelope, ...standard } = wordingOf(id, language, voice);
      const texts = [
        ["Standardtext", Object.values(standard).join(" ")],
        ...set.closings.map((c) => ["Abschluss", c]),
        ...set.topics.flatMap((t) => t.groups.flatMap((g) => g.texts.map((x) => [t.name + ", " + g.tone, x.headline + " " + x.message]))),
      ];
      for (const [place, text] of texts)
        for (const rule of refused) {
          // At the start of a sentence "Sie" and "Ihr" can be ordinary words.
          const found = (rule === sie ? text.replace(/(^|[.:?]\s+)(Sie|Ihre?)(?=\s)/g, "$1") : text).match(rule);
          if (found) problems.push(`${where}, ${place}: „${found[0]}“ in „${text.slice(0, 70)}“`);
        }
      if (language === "de" && form.startsWith("one"))
        for (const [place, text] of texts)
          if (ihr.test(text) && !du.test(text)) problems.push(`${where}, ${place}: spricht mehrere an: „${text.slice(0, 70)}“`);
      if (language === "en" && form.startsWith("one") && forCouple(id))
        for (const [place, text] of texts) if (both.test(text)) problems.push(`${where}, ${place}: meint ein Paar: „${text.slice(0, 70)}“`);
    }
// Birthdays have texts of their own, in the same forms.
const birthdays = new Set();
for (const language of ["de", "en"])
  for (const plural of bools) for (const formal of bools) for (const we of bools) {
    const voice = { plural, formal, we };
    const form = birthdayForm(language, voice);
    const where = "Geburtstag " + language + " " + form;
    if (birthdays.has(where)) continue;
    birthdays.add(where);
    const topics = birthdayTexts(language, voice);
    if (!topics?.length || topics.some((t) => !t.groups.length || t.groups.some((g) => g.texts.length < 2))) problems.push(where + ": zu wenige Texte");
    const refused = [
      ...(language === "en" ? [] : form.startsWith("formal") ? [du, ihr] : form.startsWith("several") ? [du, sie] : [sie]),
      ...(form.endsWith("We") ? [ich] : []),
    ];
    const { envelope, ...standard } = birthdayWords(language, voice);
    for (const text of [Object.values(standard).join(" "), ...topics.flatMap((t) => t.groups.flatMap((g) => g.texts.map((x) => x.headline + " " + x.message)))]) {
      for (const rule of refused) {
        const found = (rule === sie ? text.replace(/(^|[.:?]\s+)(Sie|Ihre?)(?=\s)/g, "$1") : text).match(rule);
        if (found) problems.push(`${where}: „${found[0]}“ in „${text.slice(0, 70)}“`);
      }
      if (language === "de" && form.startsWith("one") && ihr.test(text) && !du.test(text)) problems.push(`${where}: spricht mehrere an: „${text.slice(0, 70)}“`);
    }
  }
if (everyBirthdaySet.length !== birthdays.size) problems.push("Geburtstagstexte, die niemand erreicht");
// Romance stays with partners, and every relation still finds a text.
const romance = /^(Partnerschaft|Romantisch|Ehe|Fernbeziehung|Frisch verliebt|For your partner|Romantic)$/;
for (const [key, topics] of [...[...everySet].map(([key, set]) => [key, set.topics]), ...everyBirthdaySet.map((t) => ["Geburtstag", t])])
  for (const relation of ["family", "partner", "friend", "colleague", "acquaintance"]) {
    const fit = fitting(topics, relation);
    if (!fit.length) problems.push(`${key}, ${relation}: kein Text`);
    if (relation !== "partner" && fit !== topics && fit.some((t) => romance.test(t.name) || t.groups.some((g) => romance.test(g.tone))))
      problems.push(`${key}, ${relation}: romantischer Text`);
    if (relation !== "partner" && fit === topics && topics.some((t) => t.groups.some((g) => romance.test(g.tone)))) console.log("nur Romantisches:", key, relation);
  }
// Who is one person and who are several. In doubt it is one.
for (const name of ["Lena & Tom", "Anna und Ben", "Anna/Ben", "Anna, Ben, Tom", "Familie Müller", "Die Müllers", "Unser Team", "Team Einkauf", "Marketing-Team", "Meine Eltern", "Deine Kollegen", "Liebe Nachbarn", "Oma und Opa", "Eheleute Kern", "Zwillinge", "The Miller family", "The Smiths"])
  if (!namesSeveral(name)) problems.push(name + ": als eine Person gelesen");
for (const name of ["", "Oma Erika", "Anna-Lena", "Müller, Anna", "Hans Müller, Berlin", "Tom Klasse", "Paul Kinder", "Kinder, Paul", "Eva Team", "Max Enkel", "Enkel Max", "Anna (Verein)", "Lena (Tom & Co)", "Die Iris", "Mein Schatz", "Hundertwasser", "Alleyne"])
  if (namesSeveral(name)) problems.push(name + ": als Gruppe gelesen");
if (everySet.size !== seen.size) problems.push(`${everySet.size} Textsammlungen, erreichbar sind ${seen.size}`);
if (problems.length) throw Error("Anrede in den Kartentexten:\n  " + problems.join("\n  "));
console.log(`Anrede geprüft: ${seen.size} Kombinationen und ${birthdays.size} für Geburtstage, aus Anlass, Sprache, Empfänger und Absender`);
if (process.argv.includes("--list"))
  for (const [key, set] of everySet)
    if (key.endsWith("We"))
      for (const t of set.topics) for (const g of t.groups) for (const x of g.texts) console.log([key, t.name, g.tone, x.headline, x.message].join(" | "));
