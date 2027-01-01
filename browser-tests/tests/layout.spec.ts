import { expect, seed, signIn, test } from "./sealday";

// Places at the top on wide screens, at the bottom on phones; nothing wider than the screen.
for (const width of [320, 390, 899, 900, 1024, 1440])
  test(`die fünf Seiten passen auf ${width} Pixel`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await signIn(
      page,
      seed({
        admin: true,
        people: [
          { name: "Maximiliane-Friederike von Hohenstein-Rautenberg", inDays: 2 },
          { name: "Mira Sommer", inDays: 9 },
        ],
      }),
    );
    const nav = page.getByRole("navigation", { name: "Hauptnavigation" });
    for (const place of ["Übersicht", "Kalender", "Anlässe", "Erinnerungen", "Mein Konto"]) {
      await page.getByRole("button", { name: place, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: place === "Übersicht" ? "In 2 Tagen" : place })).toBeVisible();
      const beyond = await page.locator("main button, main h1, main select, header button, nav button").evaluateAll(
        (all) =>
          all
            .map((e) => ({ box: e.getBoundingClientRect(), text: e.textContent!.trim() }))
            .filter(({ box }) => box.width > 2 && (box.left < 0 || box.right > innerWidth + 0.5))
            .map(({ text }) => text),
      );
      expect(beyond, place).toEqual([]);

      // At the end of the page the bar must not cover the last line.
      // Repeated, because a page may still grow after the first scroll.
      await expect(async () => {
        await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
        const bar = (await nav.boundingBox())!;
        const main = (await page.getByRole("main").boundingBox())!;
        if (width >= 900) expect(bar.y + bar.height, place).toBeLessThan(100);
        else expect(main.y + main.height, place).toBeLessThanOrEqual(bar.y + 1);
      }).toPass({ timeout: 7_000 });
      const tops = await nav.getByRole("button").evaluateAll((all) => all.map((e) => Math.round(e.getBoundingClientRect().top)));
      expect(new Set(tops).size, "alle Orte in einer Reihe").toBe(1);
    }
  });
