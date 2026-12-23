import { CARDS, expect, seed, signIn, test } from "./sealday";

// The marble edition loads an extra picture that was once missing publicly.
for (const theme of ["bordeaux", "marble"])
  test("Empfänger öffnet die Karte, Motiv " + theme, async ({ page }) => {
    const account = seed({
      people: [{ name: "Mira Beispiel", theme, headline: "Für dich", message: "Bis heute Abend." }],
    });
    await page.goto(CARDS + "/#c/" + account.people[0].link);
    await expect(page.getByRole("heading", { name: "Mira Beispiel" })).toBeVisible();
    await expect(page.getByText("Bis heute Abend.")).toHaveCount(0);
    await page.getByRole("button", { name: "Deine Karte öffnen" }).click();
    await expect(page.getByText("Bis heute Abend.")).toBeVisible();
    await expect(page.getByText("Für dich", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Ich möchte Sealday auch nutzen" }).click();
    await expect(page.getByRole("status")).toContainText("kleinen, privaten Test");
    // Nothing of the sender's side is shown to a recipient.
    await expect(page.getByRole("button", { name: "Abmelden" })).toHaveCount(0);
    await expect(page.getByLabel("Benutzername")).toHaveCount(0);
  });

test("Reduzierte Bewegung öffnet die Karte sofort", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const account = seed({ people: [{ name: "Ben Beispiel", message: "Kurz und gut." }] });
  await page.goto(CARDS + "/#c/" + account.people[0].link);
  await page.getByRole("button", { name: "Deine Karte öffnen" }).click();
  await expect(page.getByText("Kurz und gut.")).toBeVisible({ timeout: 1000 });
});

test("Ungültige und noch nicht gültige Links zeigen keine Karte", async ({ page, allowed }) => {
  allowed.push(/^404 \/api\/card$/);
  const account = seed({ people: [{ name: "Emil Beispiel", inDays: 5 }] });
  const link = account.people[0].link;
  for (const wrong of [link, link.slice(0, -2) + "xx"]) {
    await page.goto("about:blank");
    await page.goto(CARDS + "/#c/" + wrong);
    await expect(page.getByRole("alert")).toContainText("gerade nicht verfügbar");
    await expect(page.getByText("Emil Beispiel")).toHaveCount(0);
  }
  await page.goto("about:blank");
  await page.goto(CARDS + "/");
  await expect(page.getByRole("alert")).toContainText("vollständigen Grußkartenlink");
});

test("Empfänger laden nichts von der Verwaltung", async ({ page }) => {
  const paths: string[] = [];
  page.on("request", (r) => paths.push(new URL(r.url()).pathname));
  const account = seed({ people: [{ name: "Mira Beispiel" }] });
  await page.goto(CARDS + "/#c/" + account.people[0].link);
  await expect(page.getByRole("button", { name: "Deine Karte öffnen" })).toBeVisible();
  expect(paths).toContain("/card.js");
  expect(paths).not.toContain("/app.js");
  expect(paths.filter((p) => p.startsWith("/api/")).sort()).toEqual(["/api/card", "/api/csrf"]);
});

// Links shared before the card service existed point to the app's address.
for (const colorScheme of ["light", "dark"] as const)
  test("Kartenlink auf der Adresse der App, " + colorScheme, async ({ page }) => {
    const paths: string[] = [];
    page.on("request", (r) => paths.push(new URL(r.url()).pathname));
    await page.emulateMedia({ colorScheme });
    const account = seed({ people: [{ name: "Mira Beispiel", message: "Bis heute Abend." }] });
    await page.goto("/#c/" + account.people[0].link);
    await page.getByRole("button", { name: "Deine Karte öffnen" }).click();
    await expect(page.getByText("Bis heute Abend.")).toBeVisible();
    await expect(page.locator(".greeting")).toBeFocused();
    // The card page is always light, whatever the app is set to.
    await expect(page.locator("html")).not.toHaveClass(/pc-dark/);
    expect(paths).not.toContain("/api/state");
  });

test("Kartenlink in der offenen App führt zur Karte", async ({ page }) => {
  const account = seed({ people: [{ name: "Mira Beispiel" }] });
  await signIn(page, account);
  await page.evaluate((link) => (location.hash = "#c/" + link), account.people[0].link);
  await expect(page.getByRole("button", { name: "Deine Karte öffnen" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Abmelden" })).toHaveCount(0);
});
