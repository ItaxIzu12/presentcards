import { CARDS, expect, seed, signIn, test } from "./sealday";

// The marble edition loads an extra picture that was once missing publicly.
for (const theme of ["bordeaux", "marble"])
  test("Empfänger öffnet die Karte, Motiv " + theme, async ({ page }) => {
    const account = seed({
      people: [{ name: "Mira Beispiel", theme, headline: "Für dich", message: "Bis heute Abend." }],
    });
    await page.goto(CARDS + "/#c/" + account.people[0].link);
    await expect(page.getByRole("heading", { name: "Mira Beispiel" })).toBeVisible();
    await expect(page.getByText("Bis heute Abend.")).toBeHidden();
    await page.getByRole("button", { name: "Deine Karte öffnen" }).click();
    await expect(page.getByText("Bis heute Abend.")).toBeVisible();
    await expect(page.getByText("Für dich", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Ich möchte Sealday auch nutzen" }).click();
    await expect(page.getByRole("status")).toContainText("kleinen, privaten Test");
    // Nothing of the sender's side is shown to a recipient.
    await expect(page.getByRole("button", { name: "Abmelden" })).toHaveCount(0);
    await expect(page.getByLabel("Benutzername")).toHaveCount(0);
  });

test("Unterschrift aus dem Editor steht auf der Karte", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const account = seed({ people: [{ name: "Mira Beispiel", theme: "pearl" }, { name: "Ben Beispiel", theme: "onyx" }] });
  await signIn(page, account);
  await page.goto("/#person/" + account.people[0].id);
  await page.getByRole("button", { name: "Bearbeiten", exact: true }).click();
  await page.getByText("Textvorlagen", { exact: true }).click();
  await page.getByRole("combobox", { name: "Für wen" }).selectOption({ label: "Familie" });
  await page.getByRole("button", { name: "Geschwister", exact: true }).click();
  await page.getByRole("button", { name: "Variante 1 übernehmen" }).click();
  await page.getByRole("button", { name: "Absender hinzufügen" }).click();
  await page.getByRole("textbox", { name: "Absender" }).fill("Deine Anna");
  await expect(page.locator(".editor-preview .card-signature")).toHaveText("Deine Anna");
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await expect(page.getByRole("status")).toBeVisible();
  for (const [person, signature, layout] of [[0, 1, "foot"], [1, 0, "top"]] as const) {
    await page.goto("about:blank");
    await page.goto(CARDS + "/#c/" + account.people[person].link);
    await page.getByRole("button", { name: "Deine Karte öffnen" }).click();
    await expect(page.locator("article .card-signature")).toHaveCount(signature);
    await expect(page.locator("article.greeting")).toHaveAttribute("data-layout", layout);
  }
});

test("Zweiter Tipp überspringt das Öffnen, ein Tipp auf die Karte den Rest", async ({ page }) => {
  const account = seed({ people: [{ name: "Mira & Jonas", theme: "rose", message: "Kurz und gut.", senders: [{ name: "Tom", style: "caveat" }] }] });
  await page.goto(CARDS + "/#c/" + account.people[0].link);
  await expect(page.locator(".mail-seal").first()).toContainText("M&J");
  await page.getByRole("button", { name: "Deine Karte öffnen" }).click();
  // Later than an accidental double tap, well before the envelope is done.
  await page.waitForTimeout(1300);
  await expect(page.locator("article.greeting")).toBeHidden();
  // The third tap was still meant for the envelope and must end nothing. All in
  // the page, because it only counts as such within the first second.
  const stillRunning = await page.evaluate(async () => {
    document.querySelector<HTMLElement>(".envelope")!.click();
    const card = document.querySelector<HTMLElement>("article.greeting")!;
    while (!card.getAnimations({ subtree: true }).length) await new Promise(requestAnimationFrame);
    card.click();
    return card.getAnimations({ subtree: true }).some((a) => a.playState === "running" || a.pending);
  });
  expect(stillRunning).toBe(true);
  const card = page.locator("article.greeting");
  await expect(card).toBeVisible({ timeout: 1000 });
  const animations = () =>
    card.evaluate((el) => el.getAnimations({ subtree: true }).map((a) => ({
      state: a.playState,
      end: Number(a.effect!.getComputedTiming().endTime),
      life: !!((a.effect as KeyframeEffect).target as Element).closest(".life"),
    })));
  // It may take its time, but it ends: all has arrived, what lives on comes to rest.
  const all = await animations();
  expect(all.some((a) => a.life)).toBe(true);
  for (const { end, life } of all) expect(end).toBeLessThan(life ? 28000 : 13000);
  // Nothing falls across the pen while it is still signing.
  const signed = await card.locator(".card-senders").evaluate((el) => Number(el.getAnimations()[0]!.effect!.getComputedTiming().endTime));
  expect(signed).toBeLessThan(9500);
  await expect(page.locator("canvas.effect")).toHaveCount(0);
  await page.waitForTimeout(1100);
  await card.click();
  expect((await animations()).filter((a) => a.state === "running")).toEqual([]);
});

// A pond, a toast, a starting sky: drawn anew for every frame.
for (const theme of ["koi", "champagne", "orrery"])
  test("Was sich bewegt, endet genau im fertigen Bild, " + theme, async ({ page }) => {
    const account = seed({ people: [{ name: "Mira Beispiel", theme }] });
    const drawing = page.locator("article.greeting pc-scene");
    const drawn = () => drawing.evaluate((el) => el.innerHTML.replace(/s\d+-/g, ""));
    const open = async () => {
      await page.goto("about:blank");
      await page.goto(CARDS + "/#c/" + account.people[0].link);
      await page.getByRole("button", { name: "Deine Karte öffnen" }).click();
      await expect(page.locator("article.greeting")).toBeVisible();
    };
    await open();
    await drawing.scrollIntoViewIfNeeded();
    const early = await drawn();
    await expect.poll(drawn).not.toBe(early);
    await page.waitForTimeout(1100);
    await page.locator("article.greeting").click();
    const end = await drawn();
    // It stands still from here on.
    await page.waitForTimeout(300);
    expect(await drawn()).toBe(end);
    // With reduced motion the finished drawing is there from the start.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open();
    expect(await drawn()).toBe(end);
    await page.waitForTimeout(300);
    expect(await drawn()).toBe(end);
  });

// One design for each cut of the flap: straight, pointed, round, stepped.
for (const theme of ["onyx", "jade", "rose", "deco"])
  test("Beim Öffnen verdeckt der Umschlag nie den Namen, " + theme, async ({ page }) => {
    const account = seed({ people: [{ name: "Maximilian Beispiel", theme }] });
    await page.goto(CARDS + "/#c/" + account.people[0].link);
    await expect(page.locator(".invite h1")).toBeVisible();
    const { covered, seen } = await page.evaluate(async () => {
      // The opening stands still at any moment we like and never finishes.
      const later = window.setTimeout.bind(window);
      window.setTimeout = ((run: () => void, ms: number) => (ms === 2900 ? 0 : later(run, ms))) as typeof window.setTimeout;
      document.querySelector<HTMLElement>(".envelope")!.click();
      while (!document.querySelector(".invite.opening")) await new Promise((r) => later(r, 10));
      const covered: string[] = [];
      let seen = 0;
      for (let t = 0; t <= 2850; t += 75) {
        for (const a of document.getAnimations()) {
          a.pause();
          a.currentTime = t;
        }
        for (const name of [".invite h1", ".mail-name"]) {
          const el = document.querySelector<HTMLElement>(name)!;
          if (Number(getComputedStyle(el).opacity) < 0.1) continue;
          const range = document.createRange();
          range.selectNodeContents(el);
          const box = range.getBoundingClientRect();
          // What clip-path cuts away is not hit, just as it is not seen.
          const hits = [0.02, 0.25, 0.5, 0.75, 0.98].flatMap((x) =>
            [0.25, 0.75].map((y) => document.elementFromPoint(box.left + box.width * x, box.top + box.height * y)),
          );
          const over = hits.find((hit) => hit?.matches(".mail-flap, .mail-pocket"));
          if (over) covered.push(`${name} ${t}: ${over.className}`);
          else if (name === ".mail-name") seen++;
        }
      }
      return { covered, seen };
    });
    expect(covered).toEqual([]);
    expect(seen).toBeGreaterThan(5);
  });

test("Reduzierte Bewegung blendet die Karte ein, ohne etwas zu bewegen", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const account = seed({ people: [{ name: "Ben Beispiel", message: "Kurz und gut." }] });
  await page.goto(CARDS + "/#c/" + account.people[0].link);
  await page.getByRole("button", { name: "Deine Karte öffnen" }).click();
  await expect(page.getByText("Kurz und gut.")).toBeVisible({ timeout: 1500 });
  const names = await page.locator("article.greeting").evaluate((el) =>
    [el, ...el.querySelectorAll("*")].map((e) => getComputedStyle(e).animationName).filter((name) => name !== "none"),
  );
  // Fades only: something is seen to happen, but nothing travels.
  expect(names.length).toBeGreaterThan(5);
  expect([...new Set(names)]).toEqual(["show"]);
  await expect(page.locator("canvas.effect")).toHaveCount(0);
});

test("Ungültige und noch nicht gültige Links zeigen keine Karte", async ({ page, allowed }) => {
  allowed.push(/^404 \/api\/card$/);
  const account = seed({ people: [{ name: "Emil Beispiel", inDays: 5 }] });
  const link = account.people[0].link;
  for (const wrong of [link, link.slice(0, -2) + "xx"]) {
    await page.goto("about:blank");
    await page.goto(CARDS + "/#c/" + wrong);
    await expect(page.getByRole("alert")).toContainText("gerade nicht verfügbar");
    await expect(page.getByRole("alert")).toContainText("noch zu früh");
    await expect(page.getByRole("button", { name: "Noch einmal versuchen" })).toHaveCount(0);
    await expect(page.getByText("Emil Beispiel")).toHaveCount(0);
  }
  await page.goto("about:blank");
  await page.goto(CARDS + "/");
  await expect(page.getByRole("alert")).toContainText("vollständigen Grußkartenlink");
});

test("Bis zum Start der Seite steht da, dass die Karte lädt", async ({ page }) => {
  let go = () => {};
  const wait = new Promise<void>((resolve) => (go = resolve));
  await page.route("**/card.js", async (route) => (await wait, route.continue()));
  const account = seed({ people: [{ name: "Mira Beispiel" }] });
  await page.goto(CARDS + "/#c/" + account.people[0].link, { waitUntil: "commit" });
  await expect(page.getByText("Karte wird geladen …")).toBeVisible();
  go();
  await expect(page.getByRole("button", { name: "Deine Karte öffnen" })).toBeVisible();
  await expect(page.getByText("Karte wird geladen …")).toHaveCount(0);
});

test("Schriften und Papier sind da, bevor der Umschlag aufgeht", async ({ page }) => {
  const paths: string[] = [];
  page.on("requestfinished", (r) => paths.push(new URL(r.url()).pathname));
  const account = seed({
    people: [{ name: "Mira Beispiel", theme: "jade", message: "Alles Gute.", senders: [{ name: "Tom", style: "caveat" }, { name: "Lea", style: "sacramento" }, { name: "Ida", style: "vibes" }] }],
  });
  await page.goto(CARDS + "/#c/" + account.people[0].link);
  await expect(page.getByRole("button", { name: "Deine Karte öffnen" })).toBeVisible();
  for (const file of ["/great-vibes.woff2", "/caveat.woff2", "/sacramento.woff2", "/paper.webp"])
    await expect.poll(() => paths, { message: file }).toContain(file);
});

test("Eine Karte lädt nur die Schriften, die auf ihr stehen", async ({ page }) => {
  const paths: string[] = [];
  page.on("request", (r) => paths.push(new URL(r.url()).pathname));
  const account = seed({ people: [{ name: "Mira Beispiel", theme: "jade" }] });
  await page.goto(CARDS + "/#c/" + account.people[0].link);
  await expect.poll(() => paths).toContain("/paper.webp");
  expect(paths).not.toContain("/caveat.woff2");
  expect(paths).not.toContain("/sacramento.woff2");
});

test("Nach einem Abbruch der Verbindung hilft ein neuer Versuch", async ({ page, allowed }) => {
  allowed.push(/^503 \/api\/card$/);
  const account = seed({ people: [{ name: "Mira Beispiel" }] });
  let answer: "offline" | "broken" | "fine" = "offline";
  await page.route("**/api/card", (route) =>
    answer === "offline" ? route.abort() : answer === "broken" ? route.fulfill({ status: 503, body: "" }) : route.continue(),
  );
  await page.goto(CARDS + "/#c/" + account.people[0].link);
  const again = page.getByRole("button", { name: "Noch einmal versuchen" });
  await expect(page.getByRole("alert")).toContainText("konnte nicht geladen werden");
  answer = "broken";
  await Promise.all([page.waitForResponse((r) => r.status() === 503), again.click()]);
  await expect(again).toBeVisible();
  answer = "fine";
  await again.click();
  await expect(page.getByRole("button", { name: "Deine Karte öffnen" })).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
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

test("Neue Motive lassen sich im Wechsel und fest wählen", async ({ page }) => {
  const account = seed({ people: [{ name: "Mira Beispiel", theme: "pearl" }] });
  await signIn(page, account);
  const open = async () => {
    await page.goto("about:blank");
    await page.goto("/#person/" + account.people[0].id);
    await page.getByRole("button", { name: "Bearbeiten", exact: true }).click();
    await page.getByText("Kartenmotiv", { exact: true }).click();
  };
  const years = page.getByRole("combobox", { name: "In den Jahren danach" });
  for (const [mode, label, title, id] of [
    ["all3", "Wechselnd, 15 Motive", "Koi", "koi"],
    ["fixed", "Immer dasselbe Motiv", "Collier", "emerald"],
  ]) {
    await open();
    await years.selectOption({ label });
    await page.getByRole("radio", { name: title, exact: true }).check({ force: true });
    await page.getByRole("button", { name: "Speichern" }).click();
    await expect(page.getByRole("status")).toContainText("gespeichert");
    await open();
    await expect(years).toHaveValue(mode);
    await expect(page.getByRole("radio", { name: title, exact: true })).toBeChecked();
    await expect(page.locator(".greeting." + id).first()).toBeAttached();
  }
});

// The measures come from web/styles/00-cards.css and hold for every layout.
for (const width of [320, 390, 1280])
  test("Ränder und Kanten sind auf jeder Karte gleich, Breite " + width, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 900 });
    const themes = ["onyx", "pearl", "jade", "sage", "koi"];
    const { people } = seed({ people: themes.map((theme) => ({ name: "Mira Beispiel", theme })) });
    for (const [i, theme] of themes.entries()) {
      await page.goto("about:blank");
      await page.goto(CARDS + "/#c/" + people[i].link);
      await page.locator("button.envelope").click();
      const card = page.locator("article.greeting." + theme);
      await expect(card.locator("pc-scene svg")).toBeVisible();
      const m = await card.evaluate((e) => {
        const ink = (s: string) => {
          const r = document.createRange();
          r.selectNodeContents(e.querySelector(s)!);
          return r.getBoundingClientRect();
        };
        const c = e.getBoundingClientRect();
        const [head, name, text] = [ink("small"), ink("h2"), ink(":scope > p")];
        const css = getComputedStyle(e);
        return {
          radius: css.borderTopLeftRadius, gap: c.width * 0.05,
          lefts: [head.left - c.left, name.left - c.left, text.left - c.left],
          rights: [c.right - head.right, c.right - name.right, c.right - text.right],
        };
      });
      expect(m.radius, theme).toBe("0px");
      for (const side of [...m.lefts, ...m.rights]) expect(side, theme).toBeGreaterThan(m.gap);
      // Written from the left edge: every line starts on the same one.
      if (["jade", "sage"].includes(theme)) expect(Math.max(...m.lefts) - Math.min(...m.lefts), theme).toBeLessThan(2);
    }
  });
