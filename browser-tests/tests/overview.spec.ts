import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, seed, signIn, test } from "./sealday";

const title = (page: Page) => page.getByRole("heading", { level: 1 });
const list = (page: Page) => page.locator(".people-feed .entry");
const custom = (label: string, inDays = 0, message = "") => ({ kind: "custom", label, inDays, message });

test("Ein Anlass von heute steht oben und lässt sich gleich teilen", async ({ page }) => {
  await signIn(page, seed({ people: [
    { name: "Mira Beispiel", inDays: 40, occasions: [custom("Prüfung", 0, "Viel Erfolg.")] },
  ] }));
  await expect(title(page)).toHaveText("Heute: Prüfung");
  const lead = page.locator(".next");
  await expect(lead).toContainText("Karte für Mira Beispiel.");
  await expect(lead).toContainText("Der Kartenlink gilt bis");
  await expect(lead).toContainText("Dein Gruß ist geschrieben.");
  // The link of this very card, copied where the browser cannot share.
  await page.evaluate(() => {
    Object.defineProperty(navigator, "share", { value: async (d: { url: string }) => void (document.title = d.url) });
  });
  await lead.getByRole("button", { name: "Karte teilen: Mira Beispiel" }).click();
  await expect(page).toHaveTitle(/\/#c\/o/);
  await expect(list(page).locator("h3")).toHaveText(["Mira Beispiel"]);
  await expect(list(page)).toContainText("Geburtstag");
});

test("Ohne Personen, aber mit Anlass: kein leerer Zustand", async ({ page }) => {
  await signIn(page, seed({ occasions: [{ ...custom("Einweihung", 6), recipient: "Familie Muster" }] }));
  await expect(title(page)).toHaveText("In 6 Tagen: Einweihung");
  await expect(page.locator(".next")).toContainText("Karte für Familie Muster.");
  await expect(page.locator(".next").getByRole("button", { name: /teilen/ })).toHaveCount(0);
});

test("Geburtstage und Anlässe in einer Liste nach Datum, mehrere Karten sind eine Zeile", async ({ page }) => {
  const party = (message = "") => custom("Sommerfest", 12, message);
  await signIn(page, seed({ people: [
    { name: "Aylin Beispiel", inDays: 3 },
    { name: "Ben Muster", inDays: 20, message: "Alles Gute.", occasions: [party("Bis bald.")] },
    { name: "Cem Muster", inDays: 9, occasions: [party()] },
    { name: "Dana Muster", inDays: 30, occasions: [party()] },
  ] }));
  await expect(title(page)).toHaveText("In 3 Tagen hat Aylin Beispiel Geburtstag");
  await expect(list(page)).toHaveCount(4);
  const rows = await list(page).allInnerTexts();
  expect(rows.map((r) => /Cem Muster\n|Sommerfest|Ben Muster\n|Dana Muster/.exec(r)?.[0].trim()))
    .toEqual(["Cem Muster", "Sommerfest", "Ben Muster", "Dana Muster"]);
  await expect(page.getByText("Sommerfest")).toHaveCount(1);
  await expect(list(page).nth(1)).toContainText("Ben Muster, Cem Muster und Dana Muster");
  await expect(list(page).nth(1)).toContainText("1 von 3 Texten steht");
  await expect(list(page).nth(2)).toContainText("Text steht");
  await expect(list(page).nth(0)).not.toContainText("Text steht");
  await list(page).nth(1).getByRole("button").click();
  await expect(page.getByRole("heading", { level: 1, name: "Anlässe" })).toBeVisible();
});

test("Viele Karten für heute nennen den Anlass einmal", async ({ page }) => {
  await signIn(page, seed({ people: [
    { name: "Mira Beispiel" },
    ...["Ada", "Bea", "Cleo", "Dora", "Eva", "Fee"].map((name) => ({ name, inDays: 50, occasions: [custom("Sommerfest")] })),
  ] }));
  await expect(title(page)).toHaveText("Heute hat Mira Beispiel Geburtstag");
  const block = page.getByRole("group", { name: "Sommerfest" });
  await expect(page.getByText("Sommerfest")).toHaveCount(1);
  await expect(block.getByRole("button", { name: /^Karte teilen/ })).toHaveCount(4);
  await block.getByRole("button", { name: "Alle 6 Karten ansehen" }).click();
  await expect(page.getByRole("button", { name: /^Karte teilen/ })).toHaveCount(6);
});

for (const colorScheme of ["light", "dark"] as const)
  for (const width of [320, 1280])
    test(`Volle Übersicht ohne Barrieren, ${colorScheme}, ${width}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 900 });
      await signIn(page, seed({ people: [
        { name: "Mira Beispiel", occasions: [custom("Donaudampfschifffahrtsgesellschaftsjubiläum")] },
        { name: "Friederike von Hohenstein-Rautenberg", inDays: 20, occasions: [custom("Sommerfest", 9, "Bis bald.")] },
        { name: "Ben Muster", inDays: 30, zone: "Asia/Tokyo", occasions: [custom("Sommerfest", 9)] },
      ] }));
      await expect(page.getByText("1 von 2 Texten steht")).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      expect.soft(violations.flatMap((v) => v.nodes.map((n) => v.id + ": " + n.target.join(" ")))).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    });

test("Lange Namen bleiben auf 320 Pixel in der Überschrift", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await signIn(page, seed({ people: [{ name: "Donaudampfschifffahrtsgesellschaft" }, { name: "Mira" }] }));
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toContainText("Mira");
  // The page hides what sticks out, so measure the text itself.
  const right = await heading.evaluate((e) => {
    const text = document.createRange();
    text.selectNodeContents(e);
    return Math.max(...[...text.getClientRects()].map((r) => r.right));
  });
  expect(right).toBeLessThanOrEqual(320 - 16);
});
