import { expect, seed, signIn, test } from "./sealday";

test("Startseite sagt ohne JavaScript, was Sealday ist", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, ignoreHTTPSErrors: true });
  const page = await context.newPage();
  await page.goto("https://localhost:18443/");
  await expect(page).toHaveTitle("Sealday · An Geburtstage denken und Karten verschicken");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Karten, die sich erst am Geburtstag öffnen");
  await expect(page.getByRole("heading", { name: "Häufige Fragen" })).toBeVisible();
  expect(await page.locator('meta[name="description"]').getAttribute("content")).toContain("Geburtstage");
  await context.close();
});

test("Karte ausprobieren und wie beim Empfänger öffnen", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const sent: string[] = [];
  page.on("request", (r) => sent.push(r.method() + " " + new URL(r.url()).pathname + " " + (r.postData() ?? "")));
  await page.getByRole("link", { name: "Karte ausprobieren" }).first().click();
  await expect(page.getByRole("heading", { name: "Schreib eine Karte zur Probe" })).toBeFocused();
  const card = page.locator(".demo-card .greeting");
  await page.getByLabel("Für wen").fill("Aylin Beispiel");
  await page.getByLabel("Von wem").fill("Tomasz Muster");
  await expect(card).toContainText("Aylin Beispiel");
  await expect(card).toContainText("Tomasz Muster");

  // Suggestions change with the occasion, words of one's own do not.
  const message = page.getByLabel("Nachricht");
  const first = await message.inputValue();
  await page.getByRole("button", { name: "Anderen Text vorschlagen" }).click();
  await expect(message).not.toHaveValue(first);
  await message.fill("Auf ein ruhiges Jahr.");
  await page.getByRole("radio", { name: "Weihnachten" }).check();
  await expect(card).toHaveAttribute("data-occasion", "christmas");
  await expect(card).toContainText("Auf ein ruhiges Jahr.");
  await page.getByRole("radio", { name: "Tannenbaum" }).check();
  await expect(card).toHaveClass(/\bfir\b/);
  await page.getByLabel("Sprache der Karte").selectOption({ label: "Englisch" });
  await expect(card).toHaveAttribute("lang", "en");
  await expect(card).toContainText("Christmas");

  await page.getByRole("button", { name: "Als Empfänger öffnen" }).click();
  const stage = page.getByRole("dialog", { name: "Die Karte beim Empfänger" });
  await expect(stage.locator(".invite")).toContainText("Aylin Beispiel");
  await stage.locator(".envelope").click();
  await expect(stage.locator(".greeting")).toBeFocused();
  await expect(stage.locator(".greeting")).toContainText("Auf ein ruhiges Jahr.");
  await stage.getByRole("button", { name: "Weiter ausprobieren" }).click();
  await expect(stage).toBeHidden();
  // Safari never focuses a button that was tapped, so there is nothing to return to.
  if (test.info().project.name !== "iphone")
    await expect(page.getByRole("button", { name: "Als Empfänger öffnen" })).toBeFocused();
  await expect(message).toHaveValue("Auf ein ruhiges Jahr.");
  // Nothing of it has left the page.
  expect(sent.filter((line) => !/^GET \/(api\/state )?[\w.-]* ?$/.test(line) || line.includes("Aylin"))).toEqual([]);
});

test("Beim Schreiben auf dem Handy bleibt die Karte im Blick", async ({ page }) => {
  // What is left of a phone's screen above its keyboard.
  await page.setViewportSize({ width: 390, height: 430 });
  await page.goto("/#demo");
  const card = page.locator(".demo-card .greeting");
  const message = page.getByLabel("Nachricht");
  const place = () => page.locator(".demo-next").evaluate((e) => Math.round(e.getBoundingClientRect().top + scrollY));
  await message.focus();
  await message.fill("Auf ein ruhiges Jahr.");
  await expect(message).toBeInViewport({ ratio: 1 });
  await expect(card.getByText("Auf ein ruhiges Jahr.")).toBeInViewport({ ratio: 1 });
  const words = (await card.getByText("Auf ein ruhiges Jahr.").boundingBox())!;
  expect(words.y + words.height).toBeLessThan((await message.boundingBox())!.y);
  // Nothing below may move, or the next tap would miss.
  const before = await place();
  await message.blur();
  expect(await place()).toBe(before);
});

test("Der Ausschnitt zeigt den gewählten Anlass und führt in die Probekarte", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const days = page.getByRole("region", { name: "Nicht nur zum Geburtstag" });
  await expect(days.getByRole("button", { name: "Weihnachten" })).toHaveAttribute("aria-pressed", "true");
  await expect(days.getByText("Motiv: Tannenbaum")).toBeVisible();
  const choice = days.getByRole("button", { name: "Chinesisches Neujahr" });
  await choice.focus();
  await page.keyboard.press("Enter");
  await expect(choice).toHaveAttribute("aria-pressed", "true");
  await expect(days.locator("[aria-live]")).toHaveText("Motiv: Scherenschnitt");
  await expect(days.locator(".cut-art.papercut svg")).toBeVisible();
  await expect(days.locator(".cut-art.fir")).toBeHidden();
  await days.getByRole("link", { name: "Karte dazu schreiben" }).click();
  await expect(page.getByRole("heading", { name: "Schreib eine Karte zur Probe" })).toBeFocused();
  await expect(page.locator(".demo-card .greeting")).toHaveAttribute("data-occasion", "chunjie");
});

test("Die Startseite passt auf jede Breite", async ({ page }) => {
  await page.goto("/");
  // The drawing about time zones is added to the part written in index.html.
  await expect(page.locator(".zones pc-scene svg")).toBeAttached();
  for (const width of [320, 390, 820, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), String(width)).toBeLessThanOrEqual(width);
    const [title, cut] = await page.evaluate(() =>
      [".hero h1", ".hero .cut"].map((q) => document.querySelector("pc-landing " + q)!.getBoundingClientRect().toJSON()));
    // Beside each other or below each other, but never on top of each other.
    if (width >= 900) expect(title.left, String(width)).toBeLessThan(cut.left);
    else expect(title.bottom, String(width)).toBeLessThanOrEqual(cut.top);
  }
});

test("Von der Einladung über die Probekarte zur ersten eigenen Karte", async ({ page }) => {
  const { invite } = seed({ invite: true });
  await page.goto("/");
  await page.getByRole("link", { name: "Einladung einlösen" }).last().click();
  const link = page.getByLabel("Einladungslink");
  await link.fill("https://localhost:18443/");
  await page.getByRole("button", { name: "Weiter" }).click();
  await expect(page.getByRole("alert")).toContainText("Das ist kein Einladungslink");
  await link.fill("https://localhost:18443/#invite/" + invite);
  await page.getByRole("button", { name: "Weiter" }).click();
  await expect(page.getByLabel("Passwort wiederholen")).toBeVisible();

  // The invitation is still there after a look at the demo.
  await page.getByRole("link", { name: "Karte ausprobieren, ganz ohne Konto" }).click();
  await page.getByLabel("Für wen").fill("Aylin Beispiel");
  await page.getByLabel("Nachricht").fill("Schön, dass es dich gibt.");
  await page.getByRole("banner").getByRole("link", { name: "Konto anlegen" }).click();
  await page.getByLabel("Benutzername").fill("neu-" + invite.slice(0, 8));
  await page.getByLabel("Passwort", { exact: true }).fill("Erfundenes-Testpasswort-9");
  await page.getByLabel("Passwort wiederholen").fill("Erfundenes-Testpasswort-9");
  await page.getByRole("button", { name: "Konto anlegen" }).click();

  await expect(page.getByRole("heading", { name: "Person hinzufügen" })).toBeVisible();
  await expect(page).toHaveTitle("Sealday");
  await expect(page.getByRole("heading", { name: "Häufige Fragen" })).toBeHidden();
  await expect(page.getByRole("status")).toContainText("Deine Karte von vorhin liegt hier.");
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Aylin Beispiel");
  await expect(page.getByLabel("Persönliche Nachricht")).toHaveValue("Schön, dass es dich gibt.");
  await page.getByRole("combobox", { name: "Tag" }).selectOption("14");
  await page.getByRole("combobox", { name: "Monat" }).selectOption({ label: "März" });
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByRole("status")).toContainText("Deine erste Karte");
  await expect(page.getByRole("status")).toContainText("Aylin Beispiel ist eingetragen.");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Aylin Beispiel");
  await expect(page.getByText("Dein Gruß ist geschrieben.")).toBeVisible();
});

test("Die Begrüßung verdeckt das erste Formular nicht", async ({ page }) => {
  const { invite } = seed({ invite: true });
  await page.goto("/#invite/" + invite);
  await page.getByLabel("Benutzername").fill("neu-" + invite.slice(0, 8));
  await page.getByLabel("Passwort", { exact: true }).fill("Erfundenes-Testpasswort-9");
  await page.getByLabel("Passwort wiederholen").fill("Erfundenes-Testpasswort-9");
  await page.getByRole("button", { name: "Konto anlegen" }).click();
  await expect(page.getByRole("status")).toContainText("Willkommen bei Sealday");
  await page.getByRole("button", { name: "Person hinzufügen" }).first().click();
  await expect(page.getByRole("heading", { name: "Person hinzufügen" })).toBeVisible();
  // Closed by opening the form, not by its own timer.
  await expect(page.getByText("Willkommen bei Sealday")).toBeHidden({ timeout: 1500 });
});

test("Eine Karte zu einem Anlass kommt ebenfalls mit", async ({ page }) => {
  const { invite } = seed({ invite: true });
  await page.goto("/#invite/" + invite);
  await page.getByRole("link", { name: "Karte ausprobieren, ganz ohne Konto" }).click();
  await page.getByRole("radio", { name: "Hochzeitstag" }).check();
  await page.getByLabel("Für wen").fill("Mira und Ben");
  await page.getByLabel("Nachricht").fill("Auf euch.");
  await page.getByRole("banner").getByRole("link", { name: "Konto anlegen" }).click();
  await page.getByLabel("Benutzername").fill("neu-" + invite.slice(0, 8));
  await page.getByLabel("Passwort", { exact: true }).fill("Erfundenes-Testpasswort-9");
  await page.getByLabel("Passwort wiederholen").fill("Erfundenes-Testpasswort-9");
  await page.getByRole("button", { name: "Konto anlegen" }).click();
  await expect(page.getByRole("combobox", { name: "Anlass", exact: true })).toHaveValue("wedding");
  await expect(page.getByLabel("Nachricht", { exact: true })).toHaveValue("Auf euch.");
  await expect(page.locator(".greeting").first()).toContainText("Mira und Ben");
});

test("Wer schon angemeldet war, sieht gleich das Formular", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByLabel("Benutzername")).toHaveCount(0);
  await page.getByRole("banner").getByRole("link", { name: "Anmelden" }).click();
  await expect(page.getByLabel("Benutzername")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Häufige Fragen" })).toBeHidden();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Häufige Fragen" })).toBeVisible();

  await signIn(page, seed());
  await expect(page.getByRole("heading", { name: "Häufige Fragen" })).toBeHidden();
  await page.context().clearCookies();
  await page.goto("/");
  await expect(page.getByLabel("Benutzername")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Häufige Fragen" })).toBeHidden();
  // The start page stays within reach.
  await page.getByRole("link", { name: "Karte ausprobieren, ganz ohne Konto" }).click();
  await expect(page.getByRole("heading", { name: "Schreib eine Karte zur Probe" })).toBeVisible();
});

test("Auf einem langsamen Gerät nimmt die Seite niemandem das Feld wieder weg", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    const later = window.setTimeout;
    window.setTimeout = ((f: () => void, ms = 0) => later(f, ms + 500)) as typeof setTimeout;
  });
  await page.getByRole("banner").getByRole("link", { name: "Anmelden" }).click();
  await page.getByLabel("Benutzername").click();
  await page.waitForTimeout(900);
  await expect(page.getByLabel("Benutzername")).toBeFocused();
});
