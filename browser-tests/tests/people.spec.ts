import { cardOption, expect, newPerson, seed, signIn, test, unfold } from "./sealday";

test("Person anlegen, bearbeiten und löschen", async ({ page }) => {
  await signIn(page, seed());
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Wem möchtest du");
  await page.getByRole("button", { name: "Person hinzufügen" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Person hinzufügen" })).toBeFocused();
  // No date is preset, and the form says what it still needs.
  const save = page.getByRole("button", { name: "Speichern" });
  await expect(save).toBeDisabled();
  await expect(save).toHaveAccessibleDescription("Es fehlt noch: Name, Geburtstag.");
  await newPerson(page, "Aylin Beispiel", "30", "März");
  await expect(save).toBeEnabled();
  // February has no 30th: the day is asked for again, not moved.
  await page.getByRole("combobox", { name: "Monat" }).selectOption({ label: "Februar" });
  await expect(save).toHaveAccessibleDescription("Es fehlt noch: Geburtstag.");
  await page.getByRole("combobox", { name: "Tag" }).selectOption("29");
  await expect(page.getByText("In Jahren ohne 29. Februar gilt der 28. Februar.")).toBeVisible();
  await unfold(page, "Glückwunsch und Unterschrift");
  await page.getByLabel("Persönliche Nachricht").fill("Alles Gute, Aylin.");
  await save.click();
  await expect(page.getByRole("status")).toContainText("Aylin Beispiel ist eingetragen.");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Aylin Beispiel");

  await page.getByRole("button", { name: "Bearbeiten: Aylin Beispiel" }).click();
  await expect(page.getByLabel("Persönliche Nachricht")).toHaveValue("Alles Gute, Aylin.");
  await page.getByLabel("Name", { exact: true }).fill("Aylin Muster");
  await save.click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Aylin Muster");

  await page.getByRole("button", { name: "Vorschau: Aylin Muster" }).click();
  page.once("dialog", (d) => d.accept());
  await cardOption(page, "Löschen");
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

test("Editor fragt nach, bevor Eingaben verloren gehen", async ({ page }) => {
  await signIn(page, seed());
  await page.getByRole("button", { name: "Person hinzufügen" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Aylin Beispiel");
  page.once("dialog", (d) => d.dismiss());
  await page.getByRole("button", { name: "Abbrechen" }).click();
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Aylin Beispiel");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Abbrechen" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Wem möchtest du");
  await expect(page.locator("#content")).toBeFocused();
});

test("Vorschau zeigt, was die Karte gerade kann", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Lena Beispiel" }, { name: "Tomasz Muster", inDays: 9, zone: "Asia/Tokyo" }] }));
  const sheet = page.getByRole("dialog");
  await page.getByRole("button", { name: "Vorschau: Lena Beispiel" }).click();
  await expect(sheet).toContainText(/Jetzt geöffnet, noch \d+ (Stunden?|Minuten?)/);
  await expect(sheet.getByRole("button", { name: "Karte teilen" })).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Löschen" })).toHaveCount(0);
  // Escape closes the menu first, then the card.
  const menu = sheet.getByRole("button", { name: "Weitere Optionen" });
  await menu.click();
  await expect(sheet.getByRole("button", { name: "Löschen" })).toBeVisible();
  // The actions come after their button, so Tab leads into the menu.
  expect(await menu.evaluate((e) => !!(e.compareDocumentPosition(e.parentElement!.querySelector(".options-menu")!)
    & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(sheet.getByRole("button", { name: "Löschen" })).toHaveCount(0);
  await expect(menu).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);

  await page.goto("about:blank");
  const state = page.waitForResponse("**/api/state");
  await page.goto("/");
  const tomasz = (await (await state).json()).people.find((p: { name: string }) => p.name === "Tomasz Muster");
  await page.goto("about:blank");
  await page.goto("/#person/" + tomasz.id);
  await expect(sheet).toContainText("Noch verschlossen");
  await expect(sheet).toContainText(/In Tokyo: \d+\. \S+, 00:00 Uhr\./);
  await expect(sheet.getByRole("button", { name: "Karte teilen" })).toHaveCount(0);
  await expect(sheet.getByRole("button", { name: "Karte bearbeiten" })).toBeVisible();
});

test("Hinweis auf Erinnerungen lässt sich auf diesem Gerät abstellen", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Lena Beispiel", inDays: 5 }] }));
  const hint = page.getByText("Auf diesem Gerät meldet sich Sealday noch nicht", { exact: false });
  await expect(hint).toBeVisible();
  await page.getByRole("button", { name: "Hier nicht" }).click();
  await expect(hint).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("button", { name: "Abmelden" })).toBeVisible();
  await expect(hint).toHaveCount(0);
});

test("Ohne Zwischenablage bleibt der Link zum Markieren stehen, Abbrechen ist kein Fehler", async ({ page }) => {
  const account = seed({ people: [{ name: "Lena Beispiel" }] });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      value: async () => { throw new DOMException("", (window as any).reason ?? "AbortError"); },
    });
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async () => { throw Error("denied"); } } });
  });
  await signIn(page, account);
  const share = page.getByRole("button", { name: "Karte teilen" });
  await share.click();
  await expect(page.getByRole("status")).toContainText("Nicht geteilt");
  await page.evaluate(() => ((window as any).reason = "NotAllowedError"));
  await share.click();
  await expect(page.getByRole("alert")).toContainText("https://localhost:18444/#c/" + account.people[0].link);
  // Neither attempt counts as shared.
  await page.goto("about:blank");
  await page.goto("/#person/" + account.people[0].id);
  await expect(page.getByRole("dialog")).toContainText("Jetzt geöffnet");
  await expect(page.getByText("Karte geteilt")).toHaveCount(0);
});

test("Der Rückblick nennt die Jahre, in denen die Karte geteilt wurde", async ({ page }) => {
  const account = seed({ people: [{ name: "Lena Beispiel", shared: [2024, 2025] }, { name: "Tomasz Muster", inDays: 40 }] });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: async () => {} });
  });
  await signIn(page, account);
  await page.goto("about:blank");
  await page.goto("/#person/" + account.people[0].id);
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByText("Karte geteilt: 2024, 2025", { exact: true })).toBeVisible();
  await sheet.getByRole("button", { name: "Karte teilen" }).click();
  await expect(sheet.getByText(/^Karte geteilt: 2024, 2025, 20\d\d$/)).toBeVisible();
  await sheet.getByRole("button", { name: "Bearbeiten", exact: true }).click();
  await expect(page.getByText(/^Karte geteilt: 2024, 2025, 20\d\d$/)).toBeVisible();
  // Nothing is claimed where nothing is known.
  await page.getByRole("button", { name: "Schließen", exact: true }).click();
  await page.getByRole("button", { name: /Tomasz Muster.* bearbeiten/ }).click();
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Tomasz Muster");
  await expect(page.getByText(/geteilt/)).toHaveCount(0);
});

test("Abmelden und Startseite fragen nach, solange etwas ungespeichert ist", async ({ page }) => {
  await signIn(page, seed());
  await page.getByRole("button", { name: "Person hinzufügen" }).click();
  const name = page.getByLabel("Name", { exact: true });
  await name.fill("Aylin Beispiel");
  const asked: string[] = [];
  page.on("dialog", (d) => (asked.push(d.message()), d.dismiss()));
  await page.getByRole("button", { name: "Abmelden" }).click();
  await page.getByRole("link", { name: "Sealday Startseite" }).click();
  await expect(name).toHaveValue("Aylin Beispiel");
  expect(asked).toEqual(["Änderungen verwerfen?", "Änderungen verwerfen?"]);
});

// The dates are invented in the answer of the server, the clock in the browser.
for (const [zone, start] of [["Pacific/Kiritimati", "2027-01-20T00:00:00+14:00"], ["Pacific/Pago_Pago", "2027-01-20T00:00:00-11:00"]])
  test("Karte öffnet und schließt auf die Minute: " + zone, async ({ page }) => {
    const begin = Date.parse(start!), end = begin + 86460000;
    await page.route("**/api/state", async (route) => {
      const response = await route.fetch();
      const json = await response.json();
      if (json.people[0])
        Object.assign(json.people[0], { zone, day: 20, month: 1, start, expires: new Date(end).toISOString() });
      await route.fulfill({ json });
    });
    const account = seed({ people: [{ name: "Lena Beispiel", inDays: 3, zone }] });
    await signIn(page, account);
    const sheet = page.getByRole("dialog");
    const at = async (time: number) => {
      await page.clock.setFixedTime(new Date(time));
      await page.goto("about:blank");
      await page.goto("/#person/" + account.people[0].id);
    };
    const share = sheet.getByRole("button", { name: "Karte teilen" });
    await at(begin - 1000);
    await expect(sheet).toContainText("Noch verschlossen");
    await expect(share).toHaveCount(0);
    await at(begin);
    await expect(sheet).toContainText("Jetzt geöffnet, noch 24 Stunden");
    await expect(share).toBeVisible();
    await at(end - 1000);
    await expect(sheet).toContainText("noch 1 Minute");
    await at(end);
    await expect(sheet).toContainText("Abgelaufen");
    await expect(sheet).toContainText("Geburtstag am 20. Januar, vorbei");
    await expect(share).toHaveCount(0);
  });
