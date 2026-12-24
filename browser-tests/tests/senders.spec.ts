import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page } from "@playwright/test";
import { CARDS, DRAWING, expect, seed, signIn, test } from "./sealday";

const preview = (page: Page) => page.locator(".editor-preview .card-signature");
const sheet = (page: Page) => page.getByRole("img", { name: /^Zeichenfläche/ });
async function edit(page: Page, id: number) {
  await page.goto("about:blank");
  await page.goto("/#person/" + id);
  await page.getByRole("button", { name: "Bearbeiten", exact: true }).click();
}
async function draw(page: Page, on: Locator, top: number) {
  await on.scrollIntoViewIfNeeded();
  const box = (await on.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * top);
  await page.mouse.down();
  for (let i = 1; i <= 20; i++)
    await page.mouse.move(box.x + box.width * (0.2 + i * 0.03), box.y + box.height * (top + 0.15 * Math.sin(i)));
  await page.mouse.up();
}
async function save(page: Page) {
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await expect(page.getByRole("button", { name: "Speichern", exact: true })).toHaveCount(0);
}
async function openCard(page: Page, link: string) {
  await page.goto("about:blank");
  await page.goto(CARDS + "/#c/" + link);
  await page.getByRole("button", { name: "Deine Karte öffnen" }).click();
  await expect(page.locator("article.greeting")).toBeVisible();
}

test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: "reduce" }));

test("Name und gezeichnete Unterschrift stehen zusammen auf der Karte", async ({ page }) => {
  const account = seed({ people: [{ name: "Mira Beispiel", theme: "pearl" }] });
  const { id, link } = account.people[0];
  await signIn(page, account);
  await edit(page, id);
  await page.getByRole("button", { name: "Absender hinzufügen" }).click();
  await expect(page.getByRole("textbox", { name: "Absender" })).toBeFocused();
  await page.keyboard.type("Deine Anna");
  await page.getByRole("radio", { name: "Locker" }).check();
  await page.getByRole("button", { name: "Weiteren Absender hinzufügen" }).click();
  const second = page.getByRole("group", { name: "Absender 2" });
  await second.getByRole("radio", { name: "Selbst zeichnen" }).check();
  await draw(page, sheet(page), 0.4);
  await draw(page, sheet(page), 0.7);
  // A drawing without a name would say nothing to a screen reader.
  await expect(page.getByRole("button", { name: "Speichern", exact: true })).toBeDisabled();
  await page.getByRole("textbox", { name: "Absender 2" }).fill("Ben");
  await expect(preview(page)).toHaveCount(2);
  await expect(page.locator(".editor-preview svg.card-signature")).toHaveAttribute("aria-label", "Ben");
  await save(page);

  const fonts: string[] = [];
  page.on("request", (r) => r.url().endsWith(".woff2") && fonts.push(new URL(r.url()).pathname));
  await openCard(page, link);
  await expect(page.locator("article .card-signature").first()).toHaveText("Deine Anna");
  await expect(page.locator("article").getByRole("img", { name: "Ben" })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(fonts).toContain("/caveat.woff2");
  expect(fonts).not.toContain("/sacramento.woff2");
});

test("Eine Zeichnung lässt sich ergänzen, zurücknehmen, neu beginnen und entfernen", async ({ page }) => {
  const account = seed({ people: [{ name: "Mira Beispiel", senders: [{ name: "Ben", style: "drawn", drawing: DRAWING }] }] });
  const { id, link } = account.people[0];
  await signIn(page, account);
  await edit(page, id);
  const line = sheet(page).locator(".line").first();
  const saved = await line.getAttribute("d");
  await draw(page, sheet(page), 0.5);
  await expect(line).not.toHaveAttribute("d", saved!);
  await page.getByRole("button", { name: "Rückgängig" }).click();
  await expect(line).toHaveAttribute("d", saved!);
  await page.getByRole("button", { name: "Neu zeichnen" }).click();
  await expect(line).toHaveAttribute("d", "");
  // Leaving without saving keeps the card as it was.
  page.on("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Abbrechen", exact: true }).click();
  await edit(page, id);
  await expect(line).toHaveAttribute("d", saved!);
  await page.getByRole("button", { name: "Ben entfernen" }).click();
  await expect(preview(page)).toHaveCount(0);
  await save(page);
  await openCard(page, link);
  await expect(page.locator("article .card-signature")).toHaveCount(0);
});

test("Eine Anlasskarte von mehreren, höchstens sechs", async ({ page }) => {
  const account = seed({ people: [{ name: "Mira Beispiel", occasions: [{ kind: "wedding", signature: "Anna" }] }] });
  await signIn(page, account);
  await page.getByRole("button", { name: "Kalender" }).click();
  await page.getByRole("button", { name: "Mira Beispiel, Hochzeitstag bearbeiten" }).click();
  // A signature from an earlier version is the first sender.
  await expect(page.getByRole("textbox", { name: "Absender" })).toHaveValue("Anna");
  for (let i = 2; i <= 6; i++) {
    await page.getByRole("button", { name: "Weiteren Absender hinzufügen" }).click();
    await page.getByRole("textbox", { name: "Absender " + i }).fill("Name " + i);
  }
  await expect(page.getByRole("button", { name: "Weiteren Absender hinzufügen" })).toHaveCount(0);
  await expect(preview(page)).toHaveCount(6);
  await page.getByRole("button", { name: "Name 6 entfernen" }).click();
  await save(page);
  await openCard(page, account.people[0].occasions[0]);
  await expect(page.locator("article .card-signature")).toHaveText(["Anna", "Name 2", "Name 3", "Name 4", "Name 5"]);
});

for (const colorScheme of ["light", "dark"] as const)
  test("Absender im Editor ohne Barrieren auf 320 Pixel, " + (colorScheme === "light" ? "hell" : "dunkel"), async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme });
    await page.setViewportSize({ width: 320, height: 640 });
    const account = seed({ people: [{ name: "Mira Beispiel", senders: [
      { name: "Deine Großtante Hannelore von Hohenstein-Rautenberg", style: "sacramento" },
      { name: "Ben", style: "drawn", drawing: DRAWING },
    ] }] });
    await signIn(page, account);
    await edit(page, account.people[0].id);
    await page.getByRole("textbox", { name: "Absender 2" }).fill("");
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.flatMap((v) => v.nodes.map((n) => v.id + ": " + n.target.join(" ")))).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    const small = await page.locator(".senders").evaluate((el) => [...el.querySelectorAll("button, input:not([type=radio]), .sender-styles label")]
      .filter((e) => e.getBoundingClientRect().height < 44).map((e) => e.outerHTML.slice(0, 80)));
    expect(small).toEqual([]);
  });

test("Der Finger zeichnet, ohne die Seite zu verschieben, der Handballen neben dem Stift nicht", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Echte Touch- und Stifteingaben gibt es nur über das Protokoll von Chromium.");
  await page.setViewportSize({ width: 390, height: 700 });
  const account = seed({ people: [{ name: "Mira Beispiel", senders: [{ name: "Ben", style: "drawn", drawing: "AAAAfQPo" }] }] });
  await signIn(page, account);
  await edit(page, account.people[0].id);
  await sheet(page).evaluate((el) => el.scrollIntoView({ block: "center" }));
  const line = sheet(page).locator(".line").first();
  const strokes = async () => ((await line.getAttribute("d"))!.match(/M/g) ?? []).length / 2;
  const box = (await sheet(page).boundingBox())!;
  const scroll = await page.evaluate(() => scrollY);
  const browser = await page.context().newCDPSession(page);
  const finger = async () => {
    const at = (i: number) => [{ x: box.x + 60 + i * 5, y: box.y + 20 + i * 8 }];
    await browser.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(0) });
    for (let i = 1; i < 12; i++) await browser.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(i) });
    await browser.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  await finger();
  await expect.poll(strokes).toBe(2);
  expect(await page.evaluate(() => scrollY)).toBe(scroll);
  for (const [type, i] of [["mousePressed", 0], ["mouseMoved", 1], ["mouseMoved", 2], ["mouseReleased", 2]] as const)
    await browser.send("Input.dispatchMouseEvent", {
      type, x: box.x + 40 + i * 30, y: box.y + 60, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1, pointerType: "pen",
    });
  await expect.poll(strokes).toBe(3);
  await finger();
  await page.waitForTimeout(200);
  expect(await strokes()).toBe(3);
});
