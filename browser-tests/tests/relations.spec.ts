import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { CARDS, expect, newPerson, seed, signIn, test, unfold } from "./sealday";

const relation = (page: Page) => page.getByRole("combobox", { name: "Beziehung" });
const save = (page: Page) => page.getByRole("button", { name: "Speichern" });

test("Beziehung ist freiwillig, eigene Bezeichnungen lassen sich wiederverwenden", async ({ page }) => {
  await signIn(page, seed());
  await page.getByRole("button", { name: "Person hinzufügen" }).click();
  await newPerson(page, "Aylin Beispiel");
  // Nothing more is needed, and the optional part is closed.
  await expect(save(page)).toBeEnabled();
  await expect(relation(page)).toBeHidden();
  await unfold(page, "Beziehung und Anrede");
  await relation(page).selectOption({ label: "Eigene Bezeichnung" });
  await expect(save(page)).toHaveAccessibleDescription("Es fehlt noch: Bezeichnung der Beziehung.");
  await page.getByLabel("Bezeichnung", { exact: true }).fill("Chor");
  await save(page).click();
  await expect(page.getByRole("status")).toContainText("Aylin Beispiel ist eingetragen.");

  await page.getByRole("button", { name: "Person hinzufügen" }).click();
  await newPerson(page, "Ben Muster", "20", "Mai");
  await unfold(page, "Beziehung und Anrede");
  await relation(page).selectOption({ label: "Chor" });
  await expect(page.getByLabel("Bezeichnung", { exact: true })).toHaveCount(0);
  await save(page).click();
  // Typing a second name for a usual one does not make another group.
  await page.getByRole("button", { name: "Person hinzufügen" }).click();
  await newPerson(page, "Cem Muster", "21", "Mai");
  await unfold(page, "Beziehung und Anrede");
  await relation(page).selectOption({ label: "Eigene Bezeichnung" });
  await page.getByLabel("Bezeichnung", { exact: true }).fill(" familie ");
  await save(page).click();
  const filter = page.getByLabel("Nach Beziehung filtern");
  await expect(filter.locator("option")).toHaveText(["Alle Beziehungen", "Familie", "Chor"]);
});

test("Filter nach Beziehung zeigt Geburtstage und Anlässe dieser Gruppe", async ({ page }) => {
  await signIn(page, seed({ people: [
    { name: "Lena Beispiel", inDays: 3, relation: "family", occasions: [{ kind: "wedding", inDays: 9 }] },
    { name: "Tomasz Muster", inDays: 12, relation: "colleague" },
    { name: "Mira Muster", inDays: 20 },
  ] }));
  await page.getByLabel("Nach Beziehung filtern").selectOption("Familie");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Familie");
  await expect(page.getByRole("heading", { name: "1 Geburtstag, 1 Anlass" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tomasz Muster" })).toHaveCount(0);
  await page.getByLabel("Nach Beziehung filtern").selectOption("Alle Beziehungen");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Lena Beispiel");
  await expect(page.getByRole("heading", { name: "Tomasz Muster" })).toBeVisible();
  // The search knows the groups as well.
  await page.getByLabel("Person suchen").fill("kolleg");
  await expect(page.getByRole("heading", { name: "1 Treffer" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tomasz Muster" })).toBeVisible();
});

test("Dieselbe Person wird nicht zweimal angelegt", async ({ page, allowed }) => {
  await signIn(page, seed());
  for (const name of ["Aylin Beispiel", "aylin  beispiel"]) {
    await page.getByRole("button", { name: "Person hinzufügen" }).click();
    await newPerson(page, name);
    if (name === "Aylin Beispiel") await save(page).click();
  }
  await expect(page.getByText("Aylin Beispiel steht mit diesem Geburtstag schon in deiner Liste.")).toBeVisible();
  allowed.push(/^409 \/api\/save$/);
  await save(page).click();
  await expect(page.getByRole("alert")).toContainText("Diese Person steht mit diesem Geburtstag schon in deiner Liste.");
  // Another day: only a hint, since two people can share a name.
  await page.getByRole("combobox", { name: "Tag" }).selectOption("15");
  await expect(page.getByText("Geburtstag am 14. März", { exact: false })).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Vorhandenen Eintrag öffnen" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Geburtstag bearbeiten" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Tag" })).toHaveValue(/14/);
  await expect(page.getByText("schon in deiner Liste")).toHaveCount(0);
  // It is a form of its own: nothing to lose yet, then something.
  const asked: string[] = [];
  page.on("dialog", (d) => (asked.push(d.message()), d.dismiss()));
  await page.getByLabel("Name", { exact: true }).fill("Aylin Muster");
  await page.getByRole("button", { name: "Abbrechen" }).click();
  expect(asked).toEqual(["Änderungen verwerfen?"]);
  await page.getByLabel("Name", { exact: true }).fill("Aylin Beispiel");
  await page.getByRole("button", { name: "Abbrechen" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Aylin Beispiel");
  expect(asked).toHaveLength(1);
});

test("Doppeltes Tippen auf Speichern legt eine Person an", async ({ page }) => {
  await signIn(page, seed());
  await page.getByRole("button", { name: "Person hinzufügen" }).click();
  await newPerson(page, "Aylin Beispiel");
  let saved = 0;
  page.on("request", (r) => (saved += Number(r.url().endsWith("/api/save"))));
  await save(page).dblclick();
  await expect(page.getByRole("status")).toContainText("Aylin Beispiel ist eingetragen.");
  expect(saved).toBe(1);
});

test("Sprache und Anrede gelten für Karte, Vorlagen und neue Anlässe", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Herr Muster", inDays: 4 }] }));
  await page.getByRole("button", { name: "Gruß schreiben: Herr Muster" }).click();
  const card = page.locator(".editor-preview article");
  await expect(card).toContainText("wünsche dir");
  await unfold(page, "Beziehung und Anrede");
  await page.getByRole("combobox", { name: "Anrede" }).selectOption({ label: "Sie" });
  await expect(card).toContainText("Ich wünsche Ihnen");
  await page.getByText("Textvorlagen").click();
  await expect(page.getByRole("button", { name: "Mit „Sie“" })).toBeVisible();
  await page.getByLabel("Persönliche Nachricht").fill("Eigene Worte.");
  await page.getByLabel("Sprache der Karte").selectOption({ label: "Englisch" });
  await expect(page.getByRole("combobox", { name: "Anrede" })).toHaveCount(0);
  await expect(card).toContainText("Happy birthday");
  await expect(card).toContainText("Eigene Worte.");
  await expect(page.getByText("Dein eigener Text bleibt unverändert.", { exact: false })).toBeVisible();
  await page.getByLabel("Sprache der Karte").selectOption({ label: "Deutsch" });
  await save(page).click();
  await expect(page.getByRole("status")).toContainText("Änderungen gespeichert");

  // From the person to a new occasion and back again.
  await page.getByRole("button", { name: "Bearbeiten: Herr Muster" }).click();
  await unfold(page, "Anlässe");
  await page.getByRole("button", { name: "Anlass hinzufügen" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Anlass hinzufügen" })).toBeFocused();
  await page.getByRole("combobox", { name: "Anlass", exact: true }).selectOption({ label: "Weihnachten" });
  await expect(page.getByRole("combobox", { name: "Person" })).toHaveValue(/\d/);
  await expect(page.getByRole("radio", { name: "Formell (Sie)" })).toBeChecked();
  await save(page).click();
  await expect(page.getByRole("heading", { level: 1, name: "Geburtstag bearbeiten" })).toBeVisible();
  await expect(page.locator(".own-occasions")).toContainText("Weihnachten");
  // Several occasions in a row, and cancelling leads back as well.
  await page.getByRole("button", { name: "Anlass hinzufügen" }).click();
  await page.getByRole("button", { name: "Abbrechen" }).click();
  await page.locator(".own-occasions button").click();
  await expect(page.getByRole("heading", { level: 1, name: "Anlass bearbeiten" })).toBeVisible();
});

test("Geburtstagskarte auf Englisch und mit Sie", async ({ page }) => {
  const account = seed({ people: [
    { name: "Emma Example", language: "en", relation: "custom", relationLabel: "Geheime Gruppe" },
    { name: "Frau Muster", formal: true },
    { name: "Lena Beispiel" },
  ] });
  const answers: string[] = [];
  page.on("response", async (r) => r.url().endsWith("/api/card") && answers.push(await r.text()));
  for (const [i, lang, envelope, open, text] of [
    [0, "en", "A birthday card for", "Open your card", "Happy birthday"],
    [1, "de", "Eine Geburtstagskarte für", "Ihre Karte öffnen", "Ich wünsche Ihnen"],
    [2, "de", "Eine Geburtstagskarte für", "Deine Karte öffnen", "wünsche dir"],
  ] as const) {
    await page.goto("about:blank");
    await page.goto(CARDS + "/#c/" + account.people[i]!.link);
    await expect(page.locator(".invite")).toContainText(envelope);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await page.getByRole("button", { name: open }).click();
    await expect(page.locator(".guest .greeting")).toContainText(text);
  }
  expect(answers.join()).not.toContain("Geheime Gruppe");
});

test("Gespeicherte Person statt derselben von Hand", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Lena Beispiel", inDays: 9, language: "en" }] }));
  await page.locator("nav").getByRole("button", { name: "Anlässe" }).click();
  await page.getByRole("button", { name: /Anlass hinzufügen|Weihnachten/ }).first().click();
  await expect(page.getByRole("combobox", { name: "Sprache der Karte" })).toHaveValue("en");
  await page.getByRole("radio", { name: /Individueller Empfänger/ }).check();
  await expect(page.getByRole("combobox", { name: "Sprache der Karte" })).toHaveValue("de");
  await page.getByLabel("Name auf der Karte").fill("lena beispiel");
  await page.getByRole("button", { name: "Gespeicherte Person verwenden" }).click();
  await expect(page.getByRole("radio", { name: /Gespeicherte Person/ })).toBeChecked();
  await expect(page.getByLabel("Name auf der Karte")).toHaveValue("Lena Beispiel");
  await expect(page.getByRole("combobox", { name: "Sprache der Karte" })).toHaveValue("en");
});

for (const colorScheme of ["light", "dark"] as const)
  for (const width of [320, 1280])
    test(`Personenformular ohne Barrieren, ${colorScheme}, ${width}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 900 });
      await signIn(page, seed({ people: [
        { name: "Lena Beispiel", inDays: 3, relation: "custom", relationLabel: "Chor am Dienstagabend",
          occasions: [{ kind: "wedding", inDays: 9 }, { kind: "custom", label: "Umzug nach Wien", inDays: 20 }] },
        { name: "Lena Beispiel", inDays: 40, relation: "family" },
      ] }));
      const check = async (screen: string) => {
        const { violations } = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
        expect.soft(violations.flatMap((v) => v.nodes.map((n) => v.id + ": " + n.target.join(" "))), screen).toEqual([]);
        expect.soft(await page.evaluate(() =>
          document.documentElement.scrollWidth - document.documentElement.clientWidth), screen).toBeLessThanOrEqual(0);
        const small = await page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>("main button, main select, main input:not([type=radio])")]
            .filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5 && !e.classList.contains("text-link"))
            .map((e) => e.outerHTML.slice(0, 80)));
        expect.soft(small, screen + ": zu kleine Bedienelemente").toEqual([]);
      };
      await check("Übersicht mit Filter");
      await page.getByRole("button", { name: "Gruß schreiben: Lena Beispiel" }).click();
      await unfold(page, "Beziehung und Anrede");
      await unfold(page, "Anlässe");
      await check("Bearbeiten");
      await page.getByRole("button", { name: "Schließen" }).click();
      await page.getByRole("button", { name: "Person hinzufügen" }).click();
      await page.getByLabel("Name", { exact: true }).fill("Lena Beispiel");
      await unfold(page, "Beziehung und Anrede");
      await relation(page).selectOption({ label: "Eigene Bezeichnung" });
      await check("Neu mit Hinweis");
    });
