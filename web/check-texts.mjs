// Every occasion card must have a standard text and templates that fit whom it
// addresses and who writes, in every language it is offered in. Part of the build, because it
// looks at the texts as the editor and the card put them together.
import { build } from "esbuild";
const { outputFiles } = await build({
  stdin: {
    contents: 'export * from "./occasion-library"; export * from "./app/occasion-cards"; export * from "./app/languages"; export * from "./app/language-names"; export { worldWords } from "./app/world-words"; export { pageWords } from "./app/page-words"; export { currentZone, initials, otherScript, sealOf } from "./app/dates"; export { findZones } from "./app/zone-search"; export { birthdayTexts, birthdayForm, everyBirthdaySet } from "./birthday-library"; export { fitting } from "./app/fitting"; export { namesSeveral } from "./app/occasion-names"; export { birthdayWords } from "./app/birthday-words";',
    resolveDir: import.meta.dirname,
    loader: "ts",
  },
  bundle: true, format: "esm", write: false,
});
const { languages: rules, kindLanguages, unchecked, readerLanguage, nameOnCard, worldWords, pageWords, currentZone, initials, otherScript, sealOf, findZones, kinds, wordingOf, formOf, forCouple, textsFor, everySet, birthdayTexts, birthdayForm, everyBirthdaySet, birthdayWords, fitting, namesSeveral } = await import(
  "data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64")
);
const word = (list, flags = "iu") => new RegExp("(?<!\\p{L})(" + list + ")(?!\\p{L})", flags);
const du = word("du|dir|dich|dein(e[mnrs]?)?");
const ihr = word("euch|euer|eure[mnrs]?");
const sie = word("Sie|Ihnen|Ihre[mnrs]?", "u");
const ich = word("ich|mir|mich|mein(e[mnrs]?)?|I|me|my|mine|myself");
const both = word("you both|you two|two of you|pair of you|both of you");
const problems = [];
// Which characters a language is written with. The two scripts of Chinese and
// the Japanese one have old national standards, and the decoders of those
// still know exactly what belongs to them.
const table = (encoding, first, last, seconds) => {
  const known = new Set();
  const decoder = new TextDecoder(encoding);
  for (let a = first; a <= last; a++) for (const b of seconds) for (const c of decoder.decode(new Uint8Array([a, b]))) known.add(c);
  return known;
};
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const hans = table("gb18030", 0xb0, 0xf7, range(0xa1, 0xfe)); // GB 2312
const hant = table("big5", 0xa4, 0xf9, [...range(0x40, 0x7e), ...range(0xa1, 0xfe)]);
const kanji = table("shift_jis", 0x88, 0x9f, range(0x40, 0xfc)); // JIS X 0208
for (const c of table("shift_jis", 0xe0, 0xea, range(0x40, 0xfc))) kanji.add(c);
const han = /\p{Script=Han}/u;
const punctuation = "，。、；：？（）—…《》「」 ";
const written = {
  zh: (c) => (han.test(c) ? hans.has(c) : punctuation.includes(c)),
  "zh-Hant": (c) => (han.test(c) ? hant.has(c) : punctuation.includes(c)),
  ja: (c) => (han.test(c) ? kanji.has(c) || c === "々" : /[\p{Script=Hiragana}\p{Script=Katakana}ー]/u.test(c) || punctuation.includes(c)),
  ko: (c) => /[\p{Script=Hangul} .,()]/u.test(c),
  // What the fonts of the card can draw without a second file.
  fr: (c) => /[ -~\u00a0-\u00ff\u0152\u0153]/.test(c),
};
written.es = written.it = written.fr;
/** Pronouns and endings that belong to another form of address. */
const refusals = {
  de: { one: [sie], several: [du, sie], formal: [du, ihr] },
  fr: { one: [word("vous|votre|vos")], several: [word("tu|te|toi|ton|ta|tes")], formal: [word("tu|te|toi|ton|ta|tes")] },
  es: {
    one: [word("os|vosotr[oa]s|vuestr[oa]s?|usted(es)?")], several: [word("tú|te|ti|tu|tus|usted(es)?")],
    formal: [word("tú|te|ti|tu|tus|os|vuestr[oa]s?|usted(es)?|le|les")],
  },
  it: {
    one: [word("vi|voi|vostr[oaei]")], several: [word("ti|tu|te|tuo|tua|tuoi|tue")],
    formal: [word("ti|tu|te|tuo|tua|vi|voi|vostr[oaei]"), word("Le|Lei|Suo|Sua", "u")],
  },
  zh: { one: [/您|你们/], several: [/您|你(?!们)/], formal: [/你/] },
  "zh-Hant": { one: [/您|你們/], several: [/您|你(?!們)/], formal: [/你/] },
  // Friendly texts stay friendly, very polite ones very polite.
  ja: { one: [/申し上げ|いたします|ございませ|あなた/], formal: [/くださいね|よ。|ね。|あなた|おつかれさま/] },
  ko: { one: [/니다|십시오|당신|너/], formal: [/요\.|요$|당신|너/] },
};
// First person singular in languages where one text serves one sender and several.
const singular = { fr: word("je|j'|me|m'|moi|mon|ma|mes"), es: word("yo|me|mi|mis|deseo"), it: word("io|mi|mio|mia|miei|auguro"), zh: /我/, "zh-Hant": /我/, ja: /私|僕/, ko: /저|제가|나는/ };
const refusedIn = (language, form) => [
  ...(refusals[language]?.[form.replace("We", "")] ?? []),
  ...(form.endsWith("We") ? [ich] : []),
  ...(singular[language] ? [singular[language]] : []),
];
const strange = (language, text) => (written[language] ? [...text].filter((c) => !written[language](c)) : []);
const seen = new Set();
const bools = [false, true];
for (const { id, ...kind } of kinds)
  for (const language of kindLanguages(kind))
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
      const refused = refusedIn(language, form);
      const { envelope, ...standard } = wordingOf(id, language, voice);
      const texts = [
        ["Standardtext", Object.values(standard).join(" ")],
        ...set.closings.map((c) => ["Abschluss", c]),
        ...set.topics.flatMap((t) => t.groups.flatMap((g) => g.texts.map((x) => [t.name + ", " + g.tone, x.headline + " " + x.message]))),
      ];
      for (const [place, text] of [...texts, ["Umschlag", envelope]])
        if (strange(language, text).length) problems.push(`${where}, ${place}: ungewöhnliche Zeichen „${strange(language, text).join("")}“`);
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
for (const language of Object.keys(rules))
  for (const plural of bools) for (const formal of bools) for (const we of bools) {
    const voice = { plural, formal, we };
    const form = birthdayForm(language, voice);
    const where = "Geburtstag " + language + " " + form;
    if (birthdays.has(where)) continue;
    birthdays.add(where);
    const topics = birthdayTexts(language, voice);
    if (!topics?.length || topics.some((t) => !t.groups.length || t.groups.some((g) => g.texts.length < 2))) problems.push(where + ": zu wenige Texte");
    const refused = refusedIn(language, form);
    const { envelope, ...standard } = birthdayWords(language, voice);
    for (const text of [Object.values(standard).join(" "), ...topics.flatMap((t) => t.groups.flatMap((g) => g.texts.map((x) => x.headline + " " + x.message)))]) {
      if (strange(language, envelope + text).length) problems.push(`${where}: ungewöhnliche Zeichen „${strange(language, envelope + text).join("")}“ in „${text.slice(0, 70)}“`);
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
// A language has texts for every kind it is offered in, and none nobody can reach.
for (const [language, found] of Object.entries(worldWords)) {
  const offered = ["birthday", ...kinds.filter((k) => kindLanguages(k).includes(language)).map((k) => k.id)];
  for (const kind of new Set([...offered, ...Object.keys(found)]))
    if (!offered.includes(kind) || !found[kind]) problems.push(`${language}, ${kind}: Standardtext und Auswahl passen nicht zusammen`);
}
for (const language of Object.keys(rules)) {
  if (!["de", "en"].includes(language) && !unchecked.includes(language)) console.log("Von Muttersprachlern geprüft:", language);
  for (const [key, text] of Object.entries(pageWords[language])) {
    const other = strange(language, [text].flat().join("").replaceAll("Sealday", "").replaceAll("…", "")).filter((c) => c !== " ");
    if (other.length || !text) problems.push(`${language}, ${key}: ungewöhnliche Zeichen „${other.join("")}“`);
  }
}
const same = (what, found, wanted) => found !== wanted && problems.push(`${what}: „${found}“ statt „${wanted}“`);
for (const [tags, wanted] of [[["zh-TW"], "zh-Hant"], [["zh-Hant-HK"], "zh-Hant"], [["zh-CN"], "zh"], [["zh"], "zh"], [["pt-BR", "ja-JP"], "ja"], [["tr"], "en"], [[], "en"], [["de-CH"], "de"]])
  same("Sprache für " + tags, readerLanguage(tags), wanted);
for (const [name, language, formal, wanted] of [
  ["田中 花子", "ja", true, "田中 花子 様"], ["田中先生", "ja", true, "田中先生"], ["花子さん", "ja", true, "花子さん"], ["花子", "ja", false, "花子"],
  ["김민준", "ko", true, "김민준 님"], ["김민준님", "ko", true, "김민준님"], ["王美", "zh", true, "王美"], [" Lena ", "de", true, "Lena"], ["", "ja", true, ""],
])
  same("Name auf der Karte", nameOnCard({ name, language, formal }), wanted);
for (const [name, letters, seal] of [
  ["Lena Beispiel", "LB", "L"], ["Lena & Tom", "L&", "L&T"], ["田中 花子", "田", "田"], ["王美", "王", "王"], ["太郎＆花子", "太", "太&花"], ["さとみ", "さ", "さ"],
  ["김민준", "김", "김"], ["Šárka Nováková", "ŠN", "Š"], ["O\u0308zil Muster", "ÖM", "Ö"], ["Αθηνά", "Α", "Α"],
]) {
  same("Kürzel von " + name, initials(name), letters);
  same("Siegel von " + name, sealOf(name), seal);
}
for (const [name, other] of [["Łukasz", false], ["Ayşe", false], ["Mu\u0308ller", false], ["Sean O’Neill", false], ["Nguyễn", true], ["Иван", true], ["花子", true], ["محمد", true]])
  same("Schrift für " + name, otherScript(name), other);
const zones = Intl.supportedValuesOf("timeZone").map(currentZone);
for (const [query, wanted] of [["japan", "Asia/Tokyo"], ["Tokio", "Asia/Tokyo"], ["peking", "Asia/Shanghai"], ["Südkorea", "Asia/Seoul"], ["kalkutta", "Asia/Kolkata"], ["Indien", "Asia/Kolkata"], ["Argentinien", "America/Argentina/Buenos_Aires"], ["Zürich", "Europe/Zurich"], ["Deutschland", "Europe/Berlin"], ["Brasilien", "America/Sao_Paulo"], ["USA", "America/New_York"], ["new york", "America/New_York"], ["Sao Paulo", "America/Sao_Paulo"]])
  if (!findZones(zones, query).includes(wanted)) problems.push(`Zeitzone „${query}“ findet ${wanted} nicht`);
if (findZones(zones, "Berlin")[0] !== "Europe/Berlin" || findZones(zones, "gibt es nicht").length) problems.push("Suche nach Zeitzonen");
// Who is one person and who are several. In doubt it is one.
for (const name of ["Lena & Tom", "Anna und Ben", "Anna/Ben", "Anna, Ben, Tom", "Familie Müller", "Die Müllers", "Unser Team", "Team Einkauf", "Marketing-Team", "Meine Eltern", "Deine Kollegen", "Liebe Nachbarn", "Oma und Opa", "Eheleute Kern", "Zwillinge", "The Miller family", "The Smiths", "Anna et Paul", "Famille Martin", "Familia García", "太郎、花子", "太郎＆花子", "王家全家"])
  if (!namesSeveral(name)) problems.push(name + ": als eine Person gelesen");
for (const name of ["", "Oma Erika", "Anna-Lena", "Müller, Anna", "Hans Müller, Berlin", "Tom Klasse", "Paul Kinder", "Kinder, Paul", "Eva Team", "Max Enkel", "Enkel Max", "Anna (Verein)", "Lena (Tom & Co)", "Die Iris", "Mein Schatz", "Hundertwasser", "Alleyne", "José Ortega y Gasset", "さとみ", "和子", "김민준"])
  if (namesSeveral(name)) problems.push(name + ": als Gruppe gelesen");
if (everySet.size !== seen.size) problems.push(`${everySet.size} Textsammlungen, erreichbar sind ${seen.size}`);
if (problems.length) throw Error("Anrede in den Kartentexten:\n  " + problems.join("\n  "));
console.log(`Anrede geprüft: ${seen.size} Kombinationen und ${birthdays.size} für Geburtstage, aus Anlass, Sprache, Empfänger und Absender`);
if (process.argv.includes("--list"))
  for (const [key, set] of everySet)
    if (key.endsWith("We"))
      for (const t of set.topics) for (const g of t.groups) for (const x of g.texts) console.log([key, t.name, g.tone, x.headline, x.message].join(" | "));
