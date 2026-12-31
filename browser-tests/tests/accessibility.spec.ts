import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { CARDS, DRAWING, expect, seed, signIn, test, unfold } from "./sealday";

async function check(page: Page, screen: string) {
  // Measure the settled page: colours are wrong halfway through a fade.
  await page.evaluate(() =>
    document.getAnimations()
      .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
      .forEach((a) => a.finish()),
  );
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const found = violations.flatMap((v) =>
    v.nodes.map((n) => v.id + ": " + n.target.join(" ") + " | " + (n.failureSummary ?? "").split("\n")[1]?.trim()),
  );
  expect.soft(found, screen).toEqual([]);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect.soft(overflow, screen + ": waagerechtes Scrollen").toBeLessThanOrEqual(0);
}

for (const colorScheme of ["light", "dark"] as const)
  test.describe(colorScheme === "light" ? "hell" : "dunkel", () => {
    test.use({ colorScheme, contextOptions: { reducedMotion: "reduce" } });

    // Several tests, because one walk through every screen came close to the
    // time limit on slow machines.
    const invented = () =>
      seed({
        people: [
          { name: "Lena Beispiel", message: "Bis heute Abend.", theme: "champagne", relation: "family",
            occasions: [{ kind: "wedding" }, { kind: "custom", label: "Umzug nach Wien", inDays: 20 }] },
          { name: "Tomasz Muster", inDays: 12, zone: "Asia/Tokyo", theme: "jade" },
        ],
      });

    test("Startseite und Anmeldung ohne Barrieren", async ({ page }) => {
      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1 })).toContainText("Für die Menschen");
      for (const question of await page.locator("summary").all()) await question.click();
      await check(page, "Startseite");
      await page.getByRole("button", { name: "Karte öffnen" }).click();
      await check(page, "Umschlag in der Demo");
      await page.keyboard.press("Escape");
      await page.getByRole("contentinfo").getByRole("link", { name: "Anmelden" }).click();
      await expect(page.getByLabel("Benutzername")).toBeVisible();
      await check(page, "Anmeldung");
    });

    test("Übersicht und Vorschau ohne Barrieren", async ({ page }) => {
      await signIn(page, invented());
      await check(page, "Übersicht");
      await page.getByRole("button", { name: "Vorschau: Lena Beispiel" }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.getByRole("button", { name: "Weitere Optionen" }).click();
      await check(page, "Vorschau");
      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");
    });

    test("Kalender und Anlässe ohne Barrieren", async ({ page }) => {
      await signIn(page, invented());
      await page.getByRole("button", { name: "Kalender" }).click();
      await check(page, "Kalender");
      await page.getByRole("button", { name: "Lena Beispiel, Hochzeitstag bearbeiten" }).click();
      await page.getByLabel("Nachricht", { exact: true }).fill("Eigene Worte.");
      await page.getByRole("combobox", { name: "Anlass", exact: true }).selectOption({ label: "Eigener Anlass" });
      await page.getByText("Textvorlagen", { exact: true }).click();
      await check(page, "Anlass im Editor");
      page.once("dialog", (d) => d.accept());
      await page.getByRole("button", { name: "Abbrechen" }).click();
      await page.getByRole("button", { name: "Anlässe", exact: true }).click();
      await check(page, "Anlässe");
      await page.getByRole("button", { name: /^Vorschau: Lena Beispiel, Hochzeitstag/ }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await check(page, "Vorschau eines Anlasses");
    });

    test("Editor, Erinnerungen und Konten ohne Barrieren", async ({ page }) => {
      const account = seed({ admin: true, people: [{ name: "Lena Beispiel", theme: "champagne" }] });
      await signIn(page, account);
      await page.getByRole("button", { name: "Person hinzufügen" }).first().click();
      for (const part of ["Glückwunsch und Unterschrift", "Kartenmotiv", "Erinnerung"]) await unfold(page, part);
      await page.getByText("Textvorlagen", { exact: true }).click();
      await check(page, "Editor");
      await page.getByRole("button", { name: "Abbrechen" }).click();
      await page.getByRole("button", { name: "Erinnerungen", exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Erinnerungen" })).toBeVisible();
      await check(page, "Erinnerungen");
      await page.getByRole("button", { name: "Konten" }).click();
      await expect(page.getByRole("heading", { name: account.username })).toBeVisible();
      await check(page, "Konten");
      await page.getByRole("button", { name: "Konto anlegen" }).click();
      await check(page, "Konto anlegen");
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await page.getByRole("button", { name: "Mein Konto" }).click();
      await check(page, "Mein Konto");
    });

    test("Rückmeldung und Einladungen ohne Barrieren", async ({ page }) => {
      await signIn(page, seed({ features: ["invite"] }));
      await page.getByRole("button", { name: "Mein Konto" }).click();
      await page.getByRole("button", { name: "Einladung erstellen" }).click();
      await expect(page.getByLabel("Einladungslink")).toBeVisible();
      await page.getByRole("button", { name: "Rückmeldung schreiben" }).click();
      await page.getByLabel("Deine Rückmeldung", { exact: true }).fill("Eine Idee");
      await page.getByLabel("Technische Angaben mitschicken").check();
      await check(page, "Rückmeldung schreiben");
      await page.getByRole("button", { name: "Senden" }).click();
      await expect(page.getByRole("list", { name: "Deine Rückmeldungen" })).toBeVisible();
      await check(page, "Mein Konto mit Einladung und Rückmeldung");
    });

    test("Leere Übersicht und Löschdialog ohne Barrieren", async ({ page }) => {
      await signIn(page, seed());
      await check(page, "Leere Übersicht");
      await page.getByRole("button", { name: "Anlässe", exact: true }).click();
      await check(page, "Anlässe ohne Personen");
      await page.getByRole("button", { name: "Meine Feiertage & Traditionen" }).click();
      await check(page, "Meine Feiertage & Traditionen");
      await page.getByRole("button", { name: "Zurück zu den Anlässen" }).click();
      await page.getByRole("button", { name: "Weihnachten" }).click();
      await page.getByLabel("Name auf der Karte").fill("Familie Beispiel");
      await page.getByRole("button", { name: "Alle Zeitzonen anzeigen" }).click();
      await check(page, "Anlass ohne Person im Editor");
      page.once("dialog", (d) => d.accept());
      await page.getByRole("button", { name: "Abbrechen" }).click();
      await page.getByRole("button", { name: "Mein Konto" }).click();
      await page.getByRole("button", { name: "Konto löschen" }).click();
      await check(page, "Konto löschen");
    });

    test("Karte ohne Barrieren", async ({ page }) => {
      const account = seed({ people: [{ name: "Mira Beispiel", message: "Bis heute Abend." }] });
      await page.goto(CARDS + "/#c/" + account.people[0].link);
      const envelope = page.getByRole("button", { name: "Deine Karte öffnen" });
      await expect(envelope).toBeVisible();
      await check(page, "Umschlag");
      await envelope.click();
      await expect(page.getByText("Bis heute Abend.")).toBeVisible();
      await check(page, "Geöffnete Karte");
      for (const path of ["/datenschutz.html", "/impressum.html"]) {
        await page.goto(CARDS + path);
        await check(page, path);
      }
    });
  });

// Every occasion design: contrast, headline and envelope on the card page.
const themes = {
  holyeve: ["candlelight", "parcel"], christmas: ["fir", "starlight", "bauble"],
  silvester: ["sparkler", "fireworks", "midnight", "firstlight", "coupes"], newyear: ["midnight", "firstlight"],
  marriage: ["wreath", "rings", "chandelier"],
  wedding: ["rosewood", "lantern"], mothersday: ["peony", "oak", "porcelain"],
  valentine: ["redthread", "twowindows", "tulips", "swans"], chunjie: ["redlantern", "plumbranch", "papercut", "goldfan"], custom: ["horizon", "paperboat", "compass"],
};
for (const [kind, designs] of Object.entries(themes))
  test("Anlasskarte ohne Barrieren: " + kind, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const [i, theme] of designs.entries()) {
      const language = kind === "chunjie" && i === 1 ? "zh" : i % 2 ? "en" : "de";
      // Holidays are not open today, so the answer of the server is invented.
      await page.route("**/api/card", (r) => r.fulfill({
        json: { name: "Mira", kind, theme, language, ...(kind === "chunjie" ? { animal: "goat" } : {}), headline: "", message: "", closing: "", signature: "Anna, Ben",
          senders: [{ name: "Anna", style: "drawn", drawing: DRAWING }, { name: "Ben", style: "caveat", drawing: "" }] },
      }));
      await page.goto("about:blank");
      await page.goto(CARDS + "/#c/o1.2026." + "a".repeat(64));
      const envelope = page.locator("button.envelope");
      await expect(envelope).toBeVisible();
      // Whatever its layout, the card waits unseen until the envelope is open.
      await expect(page.locator("article.greeting")).toBeHidden();
      await check(page, "Umschlag " + theme);
      await envelope.click();
      await expect(page.locator("article." + theme)).toBeVisible();
      await expect(page.locator("body")).not.toContainText(/Geburtstag|birthday/i);
      await check(page, "Karte " + theme);
      await page.unroute("**/api/card");
    }
  });

// Every birthday design on a narrow phone, with a long name and a long greeting.
const birthday = ["onyx", "bordeaux", "champagne", "marble", "pearl", "jade", "rose", "night", "sage", "alpine", "sea", "deco", "emerald", "orrery", "koi"];
for (const half of [birthday.slice(0, 5), birthday.slice(5, 10), birthday.slice(10)])
  test("Geburtstagskarte ohne Barrieren: " + half.join(", "), async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 320, height: 568 });
    for (const theme of half) {
      await page.route("**/api/card", (r) => r.fulfill({
        json: { name: "Maximiliane-Friederike von Hohenstein", theme, headline: "", message: "Bis heute Abend. ".repeat(40), closing: "", signature: "Deine Großtante Hannelore",
          senders: [
            { name: "Deine Großtante Hannelore von Hohenstein-Rautenberg", style: "vibes", drawing: "" },
            { name: "Donaudampfschifffahrtsgesellschaftskapitän", style: "sacramento", drawing: "" },
            { name: "Ben", style: "drawn", drawing: DRAWING }, { name: "Лена", style: "caveat", drawing: "" },
          ] },
      }));
      await page.goto("about:blank");
      await page.goto(CARDS + "/#c/1.2026." + "a".repeat(64));
      await expect(page.locator("button.envelope")).toBeVisible();
      await check(page, "Umschlag " + theme);
      await page.locator("button.envelope").click();
      const card = page.locator("article." + theme);
      await expect(card).toBeVisible();
      await check(page, "Karte " + theme);
      // The card clips its drawing, so text that is too wide would be cut off.
      const cut = await card.evaluate((el) => {
        const box = el.getBoundingClientRect();
        return [...el.querySelectorAll(":scope > small, :scope > h2, :scope > p, .card-signature")]
          .filter((e) => {
            const b = e.getBoundingClientRect();
            return b.left < box.left || b.right > box.right || b.bottom > box.bottom || (!e.matches(".card-signature") && e.scrollWidth > e.clientWidth + 2);
          }).map((e) => e.tagName + " " + e.textContent);
      });
      expect.soft(cut, "Karte " + theme + ": abgeschnittener Text").toEqual([]);
      await page.unroute("**/api/card");
    }
  });

test("Alle Bereiche passen auf 320 Pixel", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await signIn(page, seed({
    people: [{ name: "Friederike von Hohenstein-Rautenberg",
      occasions: [{ kind: "custom", label: "Donaudampfschifffahrtsgesellschaftskapitänsjubiläum" }] }, { name: "Ben Beispiel", inDays: 9 }],
  }));
  const fits = async (screen: string) => {
    const wide = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect.soft(wide, screen).toBeLessThanOrEqual(0);
  };
  await fits("Übersicht");
  await page.getByRole("button", { name: "Anlässe", exact: true }).click();
  await page.getByRole("button", { name: "Meine Feiertage & Traditionen" }).click();
  await fits("Traditionen");
  for (const name of ["Kalender", "Anlässe", "Erinnerungen", "Mein Konto"]) {
    await page.getByRole("button", { name, exact: true }).click();
    await fits(name);
  }
  await page.getByRole("button", { name: "Kalender", exact: true }).click();
  await page.getByRole("button", { name: "Person hinzufügen" }).first().click();
  await fits("Editor");
  await page.getByRole("button", { name: "Abbrechen" }).click();
  await page.getByRole("button", { name: /Donaudampf.* bearbeiten/ }).click();
  await fits("Anlass im Editor");
  await page.getByRole("radio", { name: /Individueller Empfänger/ }).check();
  await page.getByLabel("Name auf der Karte").fill("Familie von Hohenstein-Rautenberg-Donaudampfschifffahrt");
  await fits("Anlass ohne Person im Editor");
});
