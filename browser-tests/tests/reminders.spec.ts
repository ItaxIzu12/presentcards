import AxeBuilder from "@axe-core/playwright";
import { expect, newPerson, seed, signIn, simulatePush, test, unfold } from "./sealday";

test("Erinnerungen einschalten, ändern und ausschalten", async ({ page }) => {
  await simulatePush(page);
  await signIn(page, seed({ people: [{ name: "Nora Beispiel", inDays: 2 }] }));
  await page.getByRole("button", { name: "Erinnerungen" }).click();
  await expect(page.getByRole("heading", { name: "Erinnerungen sind aus" })).toBeVisible();
  await page.getByRole("button", { name: "Aktivieren", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Erinnerungen sind an" })).toBeVisible();
  await expect(page.getByText("Am Geburtstag um 8:00 Uhr")).toBeVisible();
  // When the next reminder comes, and apart from that what it will say.
  const next = page.getByRole("group", { name: "Nächste Erinnerung" });
  await expect(next).toContainText("Nora Beispiel hat in 2 Tagen Geburtstag.");
  await expect(next).toContainText(/\S+, \d+\. \S+( \d{4})?, 08:00 Uhr/);
  await expect(next).toContainText("Deine Ortszeit");
  await expect(next).toContainText("Geplant");
  const preview = page.getByRole("group", { name: "Vorschau der Benachrichtigung" });
  await expect(preview).toContainText("Heute hat jemand Geburtstag. Die Karte ist bereit.");

  // Showing names changes the text, not the time.
  await page.getByLabel("Namen in Benachrichtigungen anzeigen").check();
  await expect(preview).toContainText("Nora Beispiel hat heute Geburtstag.");
  await expect(page.getByText("Nicht gespeichert")).toBeVisible();
  await expect(next).not.toContainText("gilt noch mit");
  await page.getByLabel("Namen in Benachrichtigungen anzeigen").uncheck();

  await page.getByRole("button", { name: "20:00" }).click();
  await expect(page.getByText("Nicht gespeichert")).toBeVisible();
  // The date still follows the saved hour, and says so.
  await expect(next).toContainText("08:00 Uhr");
  await expect(next).toContainText("gilt noch mit deinen gespeicherten Einstellungen");
  await page.getByRole("button", { name: "Verwerfen" }).click();
  await expect(page.getByText("Nicht gespeichert")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Änderungen speichern" })).toBeDisabled();
  await page.getByRole("button", { name: "20:00" }).click();
  await page.getByLabel("Meine Ortszeit").check();
  await page.getByRole("button", { name: "Änderungen speichern" }).click();
  await expect(page.getByText("Nicht gespeichert")).toHaveCount(0);
  await expect(next).toContainText("20:00 Uhr");
  await page.reload();
  await page.getByRole("button", { name: "Erinnerungen" }).click();
  await expect(page.getByText("Am Geburtstag um 20:00 Uhr · Meine Ortszeit")).toBeVisible();

  await page.getByRole("button", { name: "Deaktivieren" }).click();
  await expect(page.getByRole("heading", { name: "Erinnerungen sind aus" })).toBeVisible();
});

test("Anlässe stehen bei den Erinnerungen, sobald das Gerät sie versteht", async ({ page }) => {
  await simulatePush(page, 2);
  await signIn(page, seed({ people: [
    { name: "Nora Beispiel", inDays: 30, occasions: [{ kind: "wedding" }, { kind: "custom", label: "Umzug", inDays: 3 }] },
  ] }));
  await page.getByRole("button", { name: "Erinnerungen" }).click();
  await page.getByRole("button", { name: "Aktivieren", exact: true }).click();
  await expect(page.getByRole("group", { name: "Nächste Erinnerung" })).toContainText(/Nora Beispiel/);
  await expect(page.getByText("erinnert dieses Gerät noch nicht")).toHaveCount(0);
  const preview = page.getByRole("group", { name: "Vorschau der Benachrichtigung" });
  await expect(preview).toContainText("Heute ist ein Anlass aus deiner Liste.");
  await page.getByLabel("Namen in Benachrichtigungen anzeigen").check();
  await expect(preview).toContainText(/Heute (bei Nora Beispiel: Umzug|ist der Hochzeitstag von Nora Beispiel\.)/);
});

test("Ein älterer Service Worker bekommt keine Anlässe, und das steht da", async ({ page }) => {
  await simulatePush(page);
  await signIn(page, seed({ people: [{ name: "Nora Beispiel", inDays: 30, occasions: [{ kind: "wedding" }] }] }));
  await page.getByRole("button", { name: "Erinnerungen" }).click();
  await page.getByRole("button", { name: "Aktivieren", exact: true }).click();
  await expect(page.getByText("An Anlässe erinnert dieses Gerät noch nicht.")).toBeVisible();
  await expect(page.getByText("Nora Beispiel, Hochzeitstag")).toHaveCount(0);
});

test("Vorher erinnern: je Person einschalten, Vorschau nennt das Datum", async ({ page }) => {
  await simulatePush(page, 3);
  await signIn(page, seed({ people: [{ name: "Nora Beispiel", inDays: 30 }] }));
  await page.getByRole("button", { name: "Gruß schreiben: Nora Beispiel" }).click();
  const early = page.getByRole("combobox", { name: "Vorher erinnern" });
  await unfold(page, "Erinnerung");
  await expect(early).toHaveValue(/0/);
  await expect(early).toHaveAccessibleDescription(/Eine zusätzliche Erinnerung/);
  await early.selectOption({ label: "14 Tage vorher" });
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Änderungen gespeichert");

  await page.getByRole("button", { name: "Erinnerungen" }).click();
  await page.getByRole("button", { name: "Aktivieren", exact: true }).click();
  const preview = page.getByRole("group", { name: "Vorschau der Benachrichtigung" });
  await expect(preview).toContainText(/Am \d+\. \S+ hat jemand aus deiner Liste Geburtstag\./);
  await page.getByLabel("Namen in Benachrichtigungen anzeigen").check();
  await expect(preview).toContainText(/Nora Beispiel hat am \d+\. \S+ Geburtstag\./);
  await expect(page.getByText("Vor einem Geburtstag erinnert dieses Gerät noch nicht")).toHaveCount(0);

  // The choice is still there, and switching it off works.
  await page.getByRole("button", { name: "Übersicht" }).click();
  await page.getByRole("button", { name: "Gruß schreiben: Nora Beispiel" }).click();
  await expect(page.getByText("14 Tage vorher und am Geburtstag")).toBeVisible();
  await unfold(page, "Erinnerung");
  await expect(early.locator("option:checked")).toHaveText("14 Tage vorher");
  await early.selectOption({ label: "Nein" });
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await page.getByRole("button", { name: "Erinnerungen" }).click();
  await expect(preview).toContainText("Nora Beispiel hat heute Geburtstag");
});

test("Eine neue Person bekommt den Vorlauf gleich beim Anlegen", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Ben Beispiel", inDays: 9 }] }));
  await page.getByRole("button", { name: "Person hinzufügen" }).first().click();
  await newPerson(page, "Nora Beispiel");
  await unfold(page, "Erinnerung");
  await page.getByRole("combobox", { name: "Vorher erinnern" }).selectOption({ label: "3 Tage vorher" });
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Nora Beispiel ist eingetragen.");
  await page.getByRole("button", { name: /Nora Beispiel bearbeiten|Gruß schreiben: Nora Beispiel/ }).first().click();
  await unfold(page, "Erinnerung");
  await expect(page.getByRole("combobox", { name: "Vorher erinnern" }).locator("option:checked"))
    .toHaveText("3 Tage vorher");
});

test("Ein älterer Service Worker bekommt keinen Vorlauf, und das steht da", async ({ page }) => {
  await simulatePush(page, 2);
  await signIn(page, seed({ people: [{ name: "Nora Beispiel", inDays: 30, early: 7 }] }));
  await page.getByRole("button", { name: "Erinnerungen" }).click();
  await page.getByRole("button", { name: "Aktivieren", exact: true }).click();
  await expect(page.getByText("Vor einem Geburtstag erinnert dieses Gerät noch nicht.")).toBeVisible();
  await expect(page.getByRole("group", { name: "Vorschau der Benachrichtigung" })).toContainText("Heute hat jemand Geburtstag");
});

test("Drei Weihnachtskarten sind eine Erinnerung, und Öffnen meldet nichts doppelt", async ({ page }) => {
  await simulatePush(page, 3);
  // Without birthdays, so the next reminder is Christmas on every day of the year.
  await signIn(page, seed({ occasions: ["Familie Beispiel", "Team", "Nachbarn"].map((recipient) => (
    { kind: "christmas", recipient })) }));
  await page.getByRole("button", { name: "Erinnerungen", exact: true }).click();
  await page.getByRole("button", { name: "Aktivieren", exact: true }).click();
  await expect(page.getByRole("group", { name: "Nächste Erinnerung" })).toContainText(/Weihnachten\. 3 Karten\./);
  const preview = page.getByRole("group", { name: "Vorschau der Benachrichtigung" });
  await expect(preview).toContainText("Heute ist Weihnachten. Deine Weihnachtskarten sind bereit.");
  // The app itself says nothing on opening, however often.
  for (let i = 0; i < 10; i++) {
    const synced = page.waitForResponse("**/api/sync");
    await page.reload();
    await synced;
    await expect(page.locator(".toast")).toHaveCount(0);
  }
});

test("Die nächste Erinnerung folgt Änderungen, ohne neu einzuschalten", async ({ page }) => {
  await simulatePush(page, 3);
  await signIn(page, seed({ people: [{ name: "Nora Beispiel", inDays: 60 }] }));
  const open = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await open("Erinnerungen");
  await open("Aktivieren");
  const next = page.getByRole("group", { name: "Nächste Erinnerung" });
  await expect(next).toContainText("Nora Beispiel hat in 60 Tagen Geburtstag.");
  const day = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return { day: String(d.getDate()), month: d.toLocaleDateString("de-DE", { month: "long" }) };
  };

  // Added in the app.
  await open("Übersicht");
  await page.getByRole("button", { name: "Person hinzufügen" }).first().click();
  await newPerson(page, "Ben Beispiel", day(20).day, day(20).month);
  await open("Speichern");
  await open("Erinnerungen");
  await expect(next).toContainText("Ben Beispiel hat in 20 Tagen Geburtstag.");

  // Changed elsewhere while this page stays open, unsaved choices included.
  await page.getByRole("button", { name: "18:00" }).click();
  await page.evaluate(async () => {
    const state = await (await fetch("/api/state")).json();
    const ben = state.people.find((p: { name: string }) => p.name === "Ben Beispiel");
    await fetch("/api/delete", { method: "POST", body: JSON.stringify({ id: ben.id }),
      headers: { "Content-Type": "application/json", "X-CSRFToken": state.csrf } });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(next).toContainText("Nora Beispiel hat in 60 Tagen Geburtstag.");
  await expect(page.getByText("Nicht gespeichert")).toBeVisible();
  await expect(page.getByRole("button", { name: "18:00" })).toHaveAttribute("aria-pressed", "true");
});

test("Die nächste Erinnerung steht in der Übersicht, wenn dieses Gerät erinnert", async ({ page }) => {
  await simulatePush(page);
  await signIn(page, seed({ people: [{ name: "Nora Beispiel", inDays: 2 }] }));
  await expect(page.locator(".reminder-nudge")).toBeVisible();
  await page.getByRole("button", { name: "Jetzt einrichten" }).click();
  await page.getByRole("button", { name: "Aktivieren", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Erinnerungen sind an" })).toBeVisible();
  await page.getByRole("button", { name: "Übersicht" }).click();
  const line = page.locator(".reminder-line");
  await expect(line).toContainText(/Nächste Erinnerung auf diesem Gerät: \S+, \d+\. \S+( \d{4})?, 08:00 Uhr\. Nora Beispiel hat in 2 Tagen Geburtstag\./);
  await expect(page.locator(".reminder-nudge")).toHaveCount(0);
  // The subscription is gone without anyone switching it off.
  await page.evaluate(() => sessionStorage.removeItem("sub"));
  await page.reload();
  await expect(line).toContainText("nicht mehr aktiv");
  await line.getByRole("button", { name: "Prüfen" }).click();
  await expect(page.getByRole("heading", { name: "Erinnerungen sind aus" })).toBeVisible();
});

test("Eigene Uhrzeit und stiller Tag je Person, ohne neues Einschalten", async ({ page }) => {
  await simulatePush(page, 4);
  await signIn(page, seed({ people: [{ name: "Nora Beispiel", inDays: 30 }, { name: "Ben Beispiel", inDays: 40 }] }));
  await page.getByRole("button", { name: "Erinnerungen" }).click();
  await page.getByRole("button", { name: "Aktivieren", exact: true }).click();
  const next = page.getByRole("group", { name: "Nächste Erinnerung" });
  await expect(next).toContainText("08:00 Uhr");
  const own = page.getByRole("group", { name: "Eigene Einstellungen" });
  await expect(own).toHaveCount(0);

  const choose = async (label: string) => {
    await page.getByRole("combobox", { name: "Am Geburtstag" }).selectOption({ label });
    await page.getByRole("button", { name: "Speichern", exact: true }).click();
  };
  await page.getByRole("button", { name: "Übersicht" }).click();
  await page.getByRole("button", { name: "Gruß schreiben: Nora Beispiel" }).click();
  await unfold(page, "Erinnerung");
  await choose("Um 18:00 Uhr erinnern");
  await page.getByRole("button", { name: "Erinnerungen" }).click();
  await expect(next).toContainText("Nora Beispiel");
  await expect(next).toContainText("18:00 Uhr");
  await expect(page.getByText("Nicht gespeichert")).toHaveCount(0);

  // From the list straight to the entry and back.
  await own.getByRole("button", { name: /Nora Beispiel.*Am Geburtstag um 18:00 Uhr/ }).click();
  await unfold(page, "Erinnerung");
  await choose("Nicht erinnern");
  await expect(own.getByRole("button", { name: /Nora Beispiel.*Keine Erinnerung/ })).toBeVisible();
  await expect(next).toContainText("Ben Beispiel");
  await expect(next).toContainText("08:00 Uhr");
});

test("Vorher erinnern auch bei einem Anlass, bei Feiertagen nicht", async ({ page }) => {
  await simulatePush(page, 4);
  await signIn(page, seed({ people: [{ name: "Nora Beispiel", inDays: 60, occasions: [{ kind: "wedding", inDays: 30 }] }] }));
  await page.getByRole("button", { name: "Erinnerungen" }).click();
  await page.getByLabel("Namen in Benachrichtigungen anzeigen").check();
  await page.getByRole("button", { name: "Aktivieren", exact: true }).click();
  await page.getByRole("button", { name: "Übersicht" }).click();
  await page.locator(".next").getByRole("button", { name: /Gruß schreiben/ }).click();
  await unfold(page, "Erinnerung");
  await page.getByRole("combobox", { name: "Vorher erinnern" }).selectOption({ label: "7 Tage vorher" });
  await expect(page.getByText("7 Tage vorher und am Tag selbst")).toBeVisible();
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await page.getByRole("button", { name: "Erinnerungen" }).click();
  await expect(page.getByRole("group", { name: "Vorschau der Benachrichtigung" }))
    .toContainText(/Am \d+\. \S+ ist der Hochzeitstag von Nora Beispiel\./);
  await page.getByRole("button", { name: /Nora Beispiel, Hochzeitstag/ }).click();
  await expect(page.locator("pc-occasion-editor summary", { hasText: "Erinnerung" })).toBeVisible();
  await page.getByRole("combobox", { name: "Anlass" }).selectOption("christmas");
  await expect(page.locator("pc-occasion-editor")).toHaveCount(1);
  await expect(page.locator("pc-occasion-editor summary", { hasText: "Erinnerung" })).toHaveCount(0);
});

for (const colorScheme of ["light", "dark"] as const)
  for (const width of [320, 1280])
    test(`Eigene Einstellungen ohne Barrieren, ${colorScheme}, ${width}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 900 });
      await simulatePush(page, 4);
      await signIn(page, seed({ people: [
        { name: "Friederike von Hohenstein-Rautenberg", inDays: 20, remind: 18, early: 7,
          occasions: [{ kind: "custom", label: "Donaudampfschifffahrtsgesellschaftsjubiläum", inDays: 9, remind: "never" }] },
      ] }));
      const check = async () => {
        const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
        expect.soft(violations.flatMap((v) => v.nodes.map((n) => v.id + ": " + n.target.join(" ")))).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      };
      await page.getByRole("button", { name: "Erinnerungen" }).click();
      const own = page.getByRole("group", { name: "Eigene Einstellungen" });
      await expect(own.getByRole("button")).toHaveCount(2);
      await check();
      await own.getByRole("button").nth(1).click();
      await unfold(page, "Erinnerung");
      await check();
    });

test("Ein zweites Konto auf demselben Gerät kann Erinnerungen einschalten", async ({ page }) => {
  await simulatePush(page);
  const turnOn = async () => {
    await page.getByRole("button", { name: "Erinnerungen" }).click();
    await expect(page.getByRole("heading", { name: "Erinnerungen sind aus" })).toBeVisible();
    await page.getByRole("button", { name: "Aktivieren", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Erinnerungen sind an" })).toBeVisible();
  };
  await signIn(page, seed());
  await turnOn();
  await page.getByRole("button", { name: "Abmelden" }).click();
  await expect(page.getByRole("button", { name: "Abmelden" })).toHaveCount(0);
  // The browser still has the first account's subscription.
  await signIn(page, seed());
  await turnOn();
});
