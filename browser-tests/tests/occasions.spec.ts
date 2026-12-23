import { expect, seed, signIn, test } from "./sealday";

test("Anlass anlegen, ändern und löschen, ohne die Karte zu verlieren", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Lena Beispiel", inDays: 5 }] }));
  await page.getByRole("button", { name: "Gruß schreiben: Lena Beispiel" }).click();
  await page.getByLabel("Persönliche Nachricht").fill("Noch nicht gespeichert.");
  const add = page.getByRole("button", { name: "Anlass hinzufügen" });
  await add.click();
  await expect(page.getByRole("combobox", { name: "Art", exact: true })).toBeFocused();
  await page.getByRole("combobox", { name: "Art", exact: true }).selectOption({ label: "Eigener Anlass" });
  const store = page.getByRole("button", { name: "Anlass speichern" });
  await expect(store).toBeDisabled();
  await page.getByLabel("Monat des Anlasses").selectOption({ label: "Januar" });
  await page.getByLabel("Tag des Anlasses").selectOption("31");
  await page.getByLabel("Monat des Anlasses").selectOption({ label: "Februar" });
  await expect(page.getByLabel("Tag des Anlasses")).toHaveValue(/29/);
  const label = page.getByLabel("Bezeichnung");
  await label.fill("Umzug nach Wien");

  // Saving the person now would drop the open occasion.
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Speichere den offenen Anlass");
  await label.press("Enter"); // saves the occasion, not the person around it
  await expect(page.getByRole("status")).toContainText("Anlass gespeichert");
  await expect(add).toBeFocused();
  await expect(page.getByText("29. Februar")).toBeVisible();
  await expect(page.getByLabel("Persönliche Nachricht")).toHaveValue("Noch nicht gespeichert.");

  await page.getByRole("button", { name: "Umzug nach Wien ändern" }).click();
  await page.getByRole("combobox", { name: "Art", exact: true }).selectOption({ label: "Hochzeitstag" });
  await store.click();
  await expect(page.getByRole("button", { name: "Hochzeitstag ändern" })).toBeVisible();
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Änderungen gespeichert");

  // From the list straight to this occasion.
  await page.getByRole("button", { name: "Lena Beispiel, Hochzeitstag bearbeiten" }).click();
  await expect(page.getByLabel("Persönliche Nachricht")).toHaveValue("Noch nicht gespeichert.");
  await expect(page.getByRole("group", { name: "Anlass ändern" })).toBeVisible();
  await page.getByRole("button", { name: "Abbrechen" }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Hochzeitstag löschen" }).click();
  await expect(page.getByRole("status")).toContainText("Anlass gelöscht");
  await expect(page.getByRole("button", { name: "Hochzeitstag ändern" })).toHaveCount(0);
});

test("Übersicht, Suche und Kalender zeigen Anlässe neben Geburtstagen", async ({ page }) => {
  await signIn(page, seed({ people: [
    { name: "Mira Beispiel", occasions: [{ kind: "wedding" }] },
    { name: "Tomasz Muster", inDays: 40, occasions: [{ kind: "custom", label: "Umzug nach Wien", inDays: 60 }] },
  ] }));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Heute hat Mira Beispiel Geburtstag");
  const today = page.getByRole("list", { name: "Heute" });
  await expect(today.getByText("Hochzeitstag")).toBeVisible();
  await expect(today.getByRole("button", { name: /Teilen|Vorschau/ })).toHaveCount(0);
  await expect(page.getByText("Umzug nach Wien")).toBeVisible();
  await page.getByLabel("Person suchen").fill("umzug");
  await expect(page.getByRole("heading", { name: "1 Treffer" })).toBeVisible();
  await page.getByRole("button", { name: "Kalender" }).click();
  await expect(page.getByRole("heading", { name: /1 Geburtstag, 1 Anlass/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Mira Beispiel und Mira Beispiel, Hochzeitstag/ })).toBeVisible();
});

test("An einem Tag ohne Geburtstag bleibt der Umschlag beim nächsten Geburtstag", async ({ page }) => {
  await signIn(page, seed({ people: [
    { name: "Ben Beispiel", inDays: 9, occasions: [{ kind: "nameday" }, { kind: "wedding", inDays: 3 }] },
  ] }));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("In 9 Tagen hat Ben Beispiel Geburtstag");
  await expect(page.getByRole("list", { name: "Heute" })).toContainText("Namenstag");
  await expect(page.getByText("In 3 Tagen")).toBeVisible();
});
