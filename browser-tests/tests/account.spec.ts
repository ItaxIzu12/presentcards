import { readFileSync } from "node:fs";
import { expect, seed, signIn, test } from "./sealday";

test("Anmelden und abmelden", async ({ page, allowed }) => {
  allowed.push(/^401 \/api\/login$/);
  const account = seed({ people: [{ name: "Mira Beispiel", inDays: 3 }] });
  await page.goto("/#anmelden");
  await page.getByLabel("Benutzername").fill(account.username);
  await page.getByLabel("Passwort").fill("falsches-passwort");
  await page.getByRole("button", { name: "Anmelden" }).click();
  await expect(page.getByRole("alert")).toContainText("Anmeldung prüfen");
  await page.getByLabel("Passwort").fill(account.password);
  await page.getByRole("button", { name: "Anmelden" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Mira Beispiel");
  // Signing out loads the page afresh; reloading in the middle of that fails.
  const fresh = page.waitForEvent("load");
  await page.getByRole("button", { name: "Abmelden" }).click();
  await fresh;
  await expect(page.getByLabel("Benutzername")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Benutzername")).toBeVisible();
  await expect(page.getByText("Mira Beispiel")).toHaveCount(0);
});

test("Passwort ändern meldet andere Geräte ab", async ({ page, browser, allowed }) => {
  allowed.push(/^403 \/api\/account\/password$/);
  const account = seed();
  await signIn(page, account);
  const other = await browser.newContext();
  const second = await other.newPage();
  await signIn(second, account);
  await page.getByRole("button", { name: "Mein Konto" }).click();
  const fresh = "Neues-Erfundenes-Passwort-7";
  await page.getByLabel("Aktuelles Passwort").fill("falsches-passwort");
  await page.getByLabel("Neues Passwort", { exact: true }).fill(fresh);
  await page.getByLabel("Neues Passwort wiederholen").fill(fresh);
  const save = page.getByRole("button", { name: "Passwort ändern" });
  await save.click();
  await expect(page.getByRole("alert")).toContainText("Dein aktuelles Passwort stimmt nicht.");
  await page.getByLabel("Aktuelles Passwort").fill(account.password);
  await save.click();
  await expect(page.getByRole("status")).toContainText("Passwort geändert");
  await page.reload();
  await expect(page.getByRole("button", { name: "Abmelden" })).toBeVisible();
  await second.reload();
  await expect(second.getByLabel("Benutzername")).toBeVisible();
  await other.close();
});

test("Daten herunterladen und Konto löschen", async ({ page, allowed }) => {
  allowed.push(/^401 \/api\/login$/);
  const account = seed({
    people: [{ name: "Jonas Beispiel", message: "Bis heute Abend." }],
  });
  await signIn(page, account);
  await page.getByRole("button", { name: "Mein Konto" }).click();
  const started = page.waitForEvent("download");
  await page.getByRole("button", { name: "Daten herunterladen" }).click();
  const download = await started;
  expect(download.suggestedFilename()).toMatch(/^sealday-daten-\d{4}-\d\d-\d\d\.json$/);
  const data = JSON.parse(readFileSync(await download.path(), "utf8"));
  expect(data.account.username).toBe(account.username);
  expect(data.people[0]).toMatchObject({ name: "Jonas Beispiel", message: "Bis heute Abend." });

  await page.getByRole("button", { name: "Konto löschen" }).click();
  const dialog = page.getByRole("dialog", { name: "Konto löschen" });
  const erase = dialog.getByRole("button", { name: "Endgültig löschen" });
  await dialog.getByLabel("Dein Passwort").fill(account.password);
  await expect(erase).toBeDisabled();
  await dialog.getByLabel(/Benutzernamen/).fill(account.username);
  await erase.click();
  await expect(page.getByRole("status")).toContainText("Konto gelöscht");
  // Nothing on this device points to the account any more: the start page is back.
  await page.getByRole("banner").getByRole("link", { name: "Anmelden" }).click();
  await page.getByLabel("Benutzername").fill(account.username);
  await page.getByLabel("Passwort").fill(account.password);
  await page.getByRole("button", { name: "Anmelden" }).click();
  await expect(page.getByRole("alert")).toContainText("Anmeldung prüfen");
});
