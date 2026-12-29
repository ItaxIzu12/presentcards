// The start page may only promise what the app does. Its words are plain HTML,
// so the build compares every number and occasion in them with the code, and the
// first screen in index.html with the one Angular puts in its place.
import { readFileSync } from "node:fs";
import { build } from "esbuild";
const file = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
const { outputFiles } = await build({
  stdin: {
    contents: `
      export { kinds, occasionDesigns, categories } from "./app/occasion-cards";
      export { designs } from "./app/designs";
      export { birthdayLanguages } from "./app/languages";
      export { unchecked } from "./app/language-names";
      export { SENDERS, styles } from "./app/signers";
      export { noticeOf } from "./app/notice";`,
    resolveDir: import.meta.dirname,
    loader: "ts",
  },
  bundle: true, format: "esm", write: false,
});
const app = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));
const text = (html) => html.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const page = file("public/index.html");
const words = text(page.slice(page.indexOf("<body")));
const need = (ok, what) => {
  if (!ok) throw Error("Startseite: " + what);
};

const hero = (html) => text(/<div class="hero-text">([\s\S]*?)<\/div>\s*<p class="hero-note">[^<]*/.exec(html)[0]);
const landing = file("app/landing.html");
need(hero(page) === hero(landing), "index.html und landing.html beginnen mit verschiedenen Texten");

const drawn = app.styles.filter(({ id }) => id === "drawn").length;
for (const claim of [
  `Bis zu ${app.SENDERS} Absender auf einer Karte, in einer von ${app.styles.length - drawn} Handschriften oder selbst gezeichnet`,
  `${app.designs.length} für Geburtstage und ${app.occasionDesigns.length} für andere Anlässe`,
  `Karten in ${app.birthdayLanguages.length} Sprachen. ${app.unchecked.length} davon`,
])
  need(words.includes(claim), "stimmt nicht mehr mit der App überein: " + claim);
// Each category lists exactly what can still be chosen. Personal occasions are a sentence.
const current = app.kinds.filter(({ retired }) => !retired);
for (const { id, title } of app.categories) {
  if (id === "personal") continue;
  const listed = new RegExp(`<dt>${title.replace("&", "und")}</dt><dd>([^<]*)`).exec(page)?.[1].split(", ") ?? [];
  const real = current.filter((k) => k.category === id).map((k) => k.title);
  need(listed.sort().join() === real.sort().join(), `${title}: ${listed} statt ${real}`);
}
for (const { id, category, title } of current)
  if (category === "personal") need(words.includes(id === "custom" ? "ein eigener Anlass" : title), "Anlass fehlt: " + title);
const shown = JSON.parse(/const moments: Moment\[\] = (\[.*?\]);/.exec(file("app/landing.ts"))[1]);
need(shown.every((id) => id === "birthday" || current.some((k) => k.id === id)), "Die Demo zeigt einen Anlass, den es nicht mehr gibt");

const notice = app.noticeOf({ name: "Clara" }).body;
need(words.includes(notice) && text(landing).includes(notice), "zeigt eine andere Benachrichtigung als die App");

// Every link inside the page leads somewhere, and all lists of its parts agree.
const all = page + landing;
const ids = [...all.matchAll(/<section[^>]* id="([\w-]+)"/g)].map((m) => "#" + m[1]).sort();
for (const [, hash] of all.matchAll(/href="(#[\w-]+)"/g))
  need([...ids, "#anmelden", "#einladung"].includes(hash), "Ziel fehlt: " + hash);
for (const name of ["main.ts", "public/theme.js"]) {
  const parts = JSON.parse(/const parts = (\[.*?\]);/.exec(file(name))[1]);
  need(parts.sort().join() === ids.join(), "andere Abschnitte in " + name);
}
console.log(`Startseite geprüft: ${ids.length} Abschnitte, Zahlen und Anlässe stimmen mit der App überein`);
