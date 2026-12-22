import { expect, seed, signIn, test } from "./sealday";

test("Person anlegen, bearbeiten und löschen", async ({ page }) => {
  await signIn(page, seed());
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Wem möchtest du");
  await page.getByRole("button", { name: "Person hinzufügen" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Aylin Beispiel");
  await page.getByLabel("Monat", { exact: true }).fill("2");
  await page.getByLabel("Tag", { exact: true }).fill("30");
  await expect(page.getByRole("alert")).toContainText("Diesen Tag gibt es");
  const save = page.getByRole("button", { name: "Speichern" });
  await expect(save).toBeDisabled();
  await page.getByLabel("Tag", { exact: true }).fill("29");
  await page.getByLabel("Persönliche Nachricht").fill("Alles Gute, Aylin.");
  await save.click();
  await expect(page.getByRole("status")).toContainText("Änderungen gespeichert");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Aylin Beispiel");

  await page.getByRole("button", { name: "Bearbeiten: Aylin Beispiel" }).click();
  await expect(page.getByLabel("Persönliche Nachricht")).toHaveValue("Alles Gute, Aylin.");
  await page.getByLabel("Name", { exact: true }).fill("Aylin Muster");
  await save.click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Aylin Muster");

  await page.getByRole("button", { name: "Vorschau: Aylin Muster" }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("dialog").getByRole("button", { name: "Löschen" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Wem möchtest du");
});

test("Suche und Kalender finden eine Person", async ({ page }) => {
  await signIn(page, seed({
    people: [{ name: "Lena Beispiel", inDays: 0 }, { name: "Tomasz Muster", inDays: 40 }],
  }));
  await page.getByLabel("Person suchen").fill("tomasz");
  await expect(page.getByRole("heading", { name: "1 Treffer" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tomasz Muster" })).toBeVisible();
  await page.getByRole("button", { name: "Kalender" }).click();
  await expect(page.getByRole("button", { name: /Lena Beispiel/ }).first()).toBeVisible();
});

test("Karte teilen kopiert den öffentlichen Link", async ({ page }) => {
  const account = seed({ people: [{ name: "Lena Beispiel" }] });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: undefined });
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (t: string) => ((window as any).copied = t) },
    });
  });
  await signIn(page, account);
  await page.getByRole("button", { name: "Karte teilen" }).click();
  await expect(page.getByRole("status")).toContainText("Link kopiert");
  expect(await page.evaluate(() => (window as any).copied)).toBe(
    "https://localhost:18444/#c/" + account.people[0].link,
  );
});
