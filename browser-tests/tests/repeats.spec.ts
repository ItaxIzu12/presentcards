import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { expect, seed, signIn, test } from "./sealday";

const open = async (page: Page, name: string) => {
  await page.locator("nav").getByRole("button", { name: "Anlässe" }).click();
  await page.getByRole("button", { name, exact: true }).first().click();
};
const field = (page: Page, name: string) => page.getByRole("combobox", { name, exact: true });
const dates = (page: Page) => page.locator("pc-occasion-dates");
const occasions = (page: Page) =>
  page.evaluate(async () => (await (await fetch("/api/state")).json()).people[0].occasions as Record<string, unknown>[]);

test("Eigener Anlass am dritten Samstag im Juli: Datum, Karte und Erinnerung stehen vor dem Speichern da", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Lena Beispiel", inDays: 5 }] }));
  await open(page, "Eigener Anlass");
  await page.getByLabel("Bezeichnung").fill("Sommertreffen");
  // Nothing to work out yet.
  await expect(dates(page).locator("dl")).toHaveCount(0);
  await field(page, "Welcher Tag").selectOption({ label: "Ein Wochentag im Monat" });
  await expect(page.getByText("Es fehlt noch: Monat.")).toBeVisible();
  await field(page, "Welcher").selectOption({ label: "Dritter" });
  await field(page, "Monat").selectOption({ label: "Juli" });
  await expect(dates(page).locator("b")).toHaveText(/^Samstag, (1[5-9]|2[01])\. Juli \d{4}$/);
  await expect(dates(page)).toContainText(/Danach \d+\. Juli \d{4}, \d+\. Juli \d{4}/);
  await expect(dates(page)).toContainText(/Juli, 00:00\sUhr bis \d+\. Juli, 00:01\sUhr/);
  await expect(dates(page)).toContainText("auf keinem Gerät eingeschaltet");
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByRole("status")).toContainText("Anlass gespeichert");

  // Opened again everything is where it was, and leaving asks nothing.
  await page.getByRole("button", { name: "Lena Beispiel, Sommertreffen bearbeiten" }).click();
  await expect(field(page, "Welcher").locator("option:checked")).toHaveText("Dritter");
  await expect(field(page, "Wochentag").locator("option:checked")).toHaveText("Samstag");
  await expect(field(page, "Monat").locator("option:checked")).toHaveText("Juli");
  // A fixed day is asked for, not taken over from this year's date.
  await field(page, "Welcher Tag").selectOption({ label: "Immer dasselbe Datum" });
  await expect(page.getByText("Es fehlt noch: Datum.")).toBeVisible();
  await field(page, "Welcher Tag").selectOption({ label: "Hängt von Ostern ab" });
  await field(page, "Tag").selectOption({ label: "Pfingstmontag" });
  await expect(dates(page).locator("b")).toHaveText(/^Montag, \d+\. (Mai|Juni) \d{4}$/);
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByRole("status")).toContainText("Anlass gespeichert");
  expect((await occasions(page)).map((o) => [o["rule"], o["every"], o["once"]])).toEqual([["easter+50", 1, false]]);
});

test.describe("Doppelt", () => {
  test.use({ allowed: [/^409 \/api\/occasions\/save$/] });
  test("Hochzeitstag alle fünf Jahre, und nie zweimal derselbe Anlass", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Lena Beispiel", inDays: 5 }] }));
  const year = new Date().getFullYear() + 3;
  const fill = async () => {
    await field(page, "Tag").selectOption("3");
    await field(page, "Monat").selectOption({ label: "September" });
  };
  await open(page, "Hochzeitstag");
  await fill();
  await expect(field(page, "Wie oft").locator("option")).toHaveCount(2);
  await field(page, "Wie oft").selectOption({ label: "Alle paar Jahre" });
  await field(page, "Das nächste Mal").selectOption(String(year));
  await expect(dates(page).locator("b")).toHaveText(new RegExp("3\\. September " + year));
  await expect(dates(page)).toContainText("Danach 3. September " + (year + 5));
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByRole("status")).toContainText("Anlass gespeichert");
  await expect(page.getByText("Im Jahr " + year).or(page.getByText("im Jahr " + year)).first()).toBeVisible();
  expect((await occasions(page)).map((o) => [o["every"], o["year"]])).toEqual([[5, year]]);

  await page.getByRole("button", { name: "Anlass hinzufügen" }).click();
  await field(page, "Anlass").selectOption({ label: "Hochzeitstag" });
  await fill();
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByText("Diesen Anlass gibt es für den Namen auf der Karte schon.")).toBeVisible();
  expect(await occasions(page)).toHaveLength(1);
  // What was entered is still there.
  await expect(field(page, "Tag").locator("option:checked")).toHaveText("3");
  });
});

test("Chinesisches Neujahr: Die Karte öffnet am Vorabend, der Tag bleibt der Tag", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Mei Beispiel", inDays: 90, occasions: [{ kind: "chunjie" }] }] }));
  await page.locator("nav").getByRole("button", { name: "Anlässe" }).click();
  await page.getByRole("button", { name: "Mei Beispiel, Chinesisches Neujahr bearbeiten" }).click();
  const [o] = await occasions(page);
  const at = (value: unknown, days = 0) =>
    new Date(Date.parse(String(value).slice(0, 10) + "T12:00:00Z") + days * 86400000)
      .toLocaleDateString("de-DE", { day: "numeric", month: "long", timeZone: "UTC" });
  await expect(dates(page).locator("b")).toContainText(at(o!["on"]));
  await expect(dates(page)).toContainText(at(o!["on"], -1) + ", 00:00");
  await expect(dates(page)).toContainText(at(o!["on"], 3) + ", 00:01");
});

test("Ohne Verbindung sagt das Formular es und fragt auf Wunsch erneut", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Lena Beispiel", inDays: 5 }] }));
  await page.route("**/api/occasions/dates", (route) => route.abort());
  await open(page, "Weihnachten");
  await expect(dates(page)).toContainText("Das Datum ließ sich nicht berechnen. Keine Verbindung zu Sealday.");
  await page.unroute("**/api/occasions/dates");
  await dates(page).getByRole("button", { name: "Erneut versuchen" }).click();
  await expect(dates(page).locator("b")).toHaveText(/25\. Dezember/);
});

for (const colorScheme of ["light", "dark"] as const)
  test(`Wiederholung ohne Barrieren und ohne Überlauf, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await signIn(page, seed({ people: [{ name: "Lena Beispiel", inDays: 5 }] }));
    await open(page, "Eigener Anlass");
    await field(page, "Wie oft").selectOption({ label: "Alle paar Jahre" });
    await field(page, "Welcher Tag").selectOption({ label: "Ein Wochentag im Monat" });
    await field(page, "Monat").selectOption({ label: "November" });
    await expect(dates(page).locator("b")).toBeVisible();
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), String(width)).toBeLessThanOrEqual(0);
      if (process.env["SHOTS"]) {
        await dates(page).locator("dl").evaluate((e) => e.scrollIntoView({ block: "center" }));
        await page.screenshot({ path: `${process.env["SHOTS"]}/rep-${colorScheme}-${width}.png` });
      }
    }
    await page.setViewportSize({ width: 390, height: 900 });
    const found = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(found.violations.map((v) => v.id + " " + v.nodes[0]?.target)).toEqual([]);
  });
