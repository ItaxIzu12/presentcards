import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { CARDS, expect, newPerson, seed, signIn, test, unfold } from "./sealday";

const language = (page: Page) => page.getByRole("combobox", { name: "Sprache der Karte" });
const address = (page: Page) => page.getByRole("combobox", { name: "Anrede" });
const save = (page: Page) => page.getByRole("button", { name: "Speichern" });

// Two tests, because one walk through every language came close to the time
// limit on slow machines. Name, language, respectful, design, then what the
// page has to say.
for (const [group, cards] of [
  ["europäischen", [
    ["Camille Exemple", "fr", false, "jade", "fr", "Une carte d'anniversaire pour", "Ouvrir la carte", "Joyeux anniversaire"],
    ["Lucía Ejemplo", "es", true, "pearl", "es", "Una tarjeta de cumpleaños para", "Abrir la tarjeta", "Muchas felicidades"],
    ["Giulia Esempio", "it", false, "sage", "it", "Un biglietto di compleanno per", "Apri il biglietto", "Buon compleanno"],
  ]],
  ["ostasiatischen", [
    ["王美", "zh", true, "night", "zh-Hans", "生日贺卡，送给", "打开贺卡", "祝您生日快乐"],
    ["陳美玲", "zh-Hant", false, "rose", "zh-Hant", "生日卡片，送給", "打開賀卡", "生日快樂"],
    ["김민준", "ko", false, "marble", "ko", "생일 카드", "카드 열기", "생일 축하해요"],
    ["田中 花子", "ja", true, "deco", "ja", "お誕生日カード", "カードを開く", "お誕生日を心よりお祝い申し上げます"],
  ]],
] as const)
  test("Geburtstagskarten in " + group + " Sprachen, die App bleibt deutsch", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 320, height: 568 });
    const account = seed({ people: cards.map(([name, language, formal, theme]) => ({ name, language, formal, theme })) });
    for (const [i, [name, , , , lang, envelope, open, headline]] of cards.entries()) {
      await page.goto("about:blank");
      await page.goto(CARDS + "/#c/" + account.people[i]!.link);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.locator(".invite")).toContainText(envelope);
      // Only the respectful Japanese card adds a title to the name.
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(name + (lang === "ja" ? " 様" : ""));
      expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations).toEqual([]);
      await page.getByRole("button", { name: open }).click();
      const card = page.locator(".guest .greeting");
      await expect(card).toBeVisible();
      await expect(card).toContainText(headline);
      await expect(card.locator("h2")).toHaveText(name + (lang === "ja" ? " 様" : ""));
      // Nothing German is left, and the offer to join only stands where someone can follow it.
      await expect(page.locator("body")).not.toContainText(/Karte|Geburtstag|Ich möchte/);
      await expect(page.locator(".sealday-note button")).toHaveCount(0);
      expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    }
    await signIn(page, account);
    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    await expect(page.getByRole("heading", { name: cards.at(-1)![0] }).first()).toBeVisible();
  });

test("Sprache und Anrede einer Geburtstagskarte wählen, mit Hinweis auf ungeprüfte Texte", async ({ page }) => {
  await signIn(page, seed());
  await page.getByRole("button", { name: "Person hinzufügen" }).click();
  await newPerson(page, "田中 花子");
  await unfold(page, "Beziehung und Anrede");
  const card = page.locator(".editor-preview article");
  // Neither the name nor a time zone chooses a language.
  await expect(language(page)).toHaveValue("de");
  await expect(page.getByText("Diese Texte hat noch niemand geprüft", { exact: false })).toHaveCount(0);
  await language(page).selectOption({ label: "Japanisch" });
  await expect(page.getByText("Diese Texte hat noch niemand geprüft", { exact: false })).toBeVisible();
  await expect(address(page).locator("option")).toHaveText(["Freundlich (です・ます)", "Sehr höflich (敬語)"]);
  await expect(page.getByRole("combobox", { name: "Wer schreibt?" })).toHaveCount(0);
  await expect(card).toHaveAttribute("lang", "ja");
  await expect(card.locator("h2")).toHaveText("田中 花子");
  await address(page).selectOption("formal");
  await expect(card.locator("h2")).toHaveText("田中 花子 様");

  // The templates are Japanese, their names and the buttons are not.
  await unfold(page, "Glückwunsch und Unterschrift");
  await page.getByText("Textvorlagen").click();
  await expect(page.getByRole("button", { name: "Höflich" })).toBeVisible();
  await expect(page.locator(".variant-text").first()).toHaveAttribute("lang", "ja");
  await page.getByRole("button", { name: "Variante 1 übernehmen" }).click();
  await expect(card).toContainText("日頃よりお世話になり");
  // A template follows into another language, words someone wrote do not.
  await language(page).selectOption({ label: "Chinesisch (traditionell)" });
  await expect(card).toHaveAttribute("lang", "zh-Hant");
  await expect(card).toContainText("願您");
  await expect(card.locator("h2")).toHaveText("田中 花子");
  await page.getByLabel("Persönliche Nachricht").fill("自己寫的話。");
  await language(page).selectOption({ label: "Koreanisch" });
  await expect(card).toContainText("自己寫的話。");
  await expect(page.getByText("Dein eigener Text bleibt unverändert.", { exact: false })).toBeVisible();
  await save(page).click();
  await expect(page.getByRole("status")).toContainText("eingetragen");
  const state = await page.evaluate(async () => (await fetch("/api/state")).json());
  expect([state.people[0].language, state.people[0].formal, state.people[0].name]).toEqual(["ko", true, "田中 花子"]);
});

test("Anlasskarte: Sprachen je Anlass, fehlende werden genannt", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "김민준", inDays: 9, language: "ko", formal: true }] }));
  await page.getByRole("button", { name: /(Gruß schreiben|Bearbeiten): 김민준/ }).first().click();
  await unfold(page, "Anlässe");
  await page.getByRole("button", { name: "Anlass hinzufügen" }).click();
  const kind = page.getByRole("combobox", { name: "Anlass", exact: true });
  const card = page.locator("article.greeting").first();
  await kind.selectOption({ label: "Silvester und Jahreswechsel" });
  await expect(language(page)).toHaveValue("ko");
  await expect(card).toContainText("새해 복 많이 받으");
  await expect(card.locator("h2")).toHaveText("김민준 님");
  await expect(page.getByRole("radio", { name: "Sehr höflich (합쇼체)" })).toBeChecked();
  await kind.selectOption({ label: "Weihnachten" });
  await expect(language(page)).toHaveValue("de");
  await expect(page.getByText("Koreanisch gibt es für diesen Anlass noch nicht.", { exact: false })).toBeVisible();
  await expect(language(page).locator("option")).toHaveText(["Deutsch", "Englisch"]);
  await kind.selectOption({ label: "Silvester und Jahreswechsel" });
  await expect(language(page)).toHaveValue("ko");
});

test("Vor der Karte spricht die Seite die Sprache des Browsers", async ({ browser }) => {
  for (const [locale, lang, text] of [
    ["ja-JP", "ja", "このカードは現在開けません。"], ["zh-TW", "zh-Hant", "這張賀卡目前無法開啟。"], ["zh-CN", "zh-Hans", "这张贺卡目前无法打开。"],
    ["de-AT", "de", "Diese Karte ist gerade nicht verfügbar."], ["pt-BR", "en", "This card isn't available right now."],
  ] as const) {
    const context = await browser.newContext({ locale, ignoreHTTPSErrors: true });
    const page = await context.newPage();
    await page.goto(CARDS + "/#c/1.2027." + "a".repeat(64));
    await expect(page.getByRole("alert")).toContainText(text);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await context.close();
  }
});

test("Namen mit Buchstaben aller lateinischen Alphabete behalten die Handschrift", async ({ page }) => {
  const account = seed({ people: [
    { name: "Šárka Łukaszová", theme: "bordeaux", senders: [{ name: "Ayşe", style: "caveat" }] as never },
    { name: "Mira Beispiel", theme: "bordeaux" },
  ] });
  const fonts: string[] = [];
  page.on("request", (r) => r.url().endsWith(".woff2") && fonts.push(new URL(r.url()).pathname));
  await page.goto(CARDS + "/#c/" + account.people[1]!.link);
  await expect(page.getByRole("heading", { name: "Mira Beispiel" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  // Nobody pays for letters that are not on the card.
  expect(fonts.filter((f) => f.includes("-ext"))).toEqual([]);
  await page.goto("about:blank");
  await page.goto(CARDS + "/#c/" + account.people[0]!.link);
  await expect(page.locator(".mail-seal").first()).toHaveText("Š");
  await expect(page.locator(".mail-name")).not.toHaveClass(/foreign/);
  await expect.poll(() => fonts).toContain("/great-vibes-ext.woff2");
  await expect.poll(() => fonts).toContain("/caveat-ext.woff2");
});

test("Zeitzone nach Land und deutschem Städtenamen finden", async ({ page }) => {
  await signIn(page, seed());
  await page.getByRole("button", { name: "Person hinzufügen" }).click();
  const zone = page.getByRole("combobox", { name: "Zeitzone" });
  for (const [query, city, stored] of [
    ["Japan", /^Tokyo/, /^Asia\/Tokyo$/], ["peking", /^Shanghai/, /^Asia\/Shanghai$/], ["Indien", /^Kolkata/, /^Asia\/Kolkata$/],
  ] as const) {
    await zone.fill(query);
    await page.getByRole("option", { name: city }).click();
    await expect(zone).toHaveValue(stored);
  }
  await zone.fill("Atlantis");
  await expect(page.getByText("Keine passende Zeitzone")).toBeVisible();
});
