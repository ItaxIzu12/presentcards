import type { Locator, Page } from "@playwright/test";
import { CARDS, expect, seed, signIn, test } from "./sealday";

/** Press Tab until the element has focus, as someone without a mouse would. */
async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((e) => e === document.activeElement).catch(() => false)) {
      const ring = await target.evaluate((e) => {
        const visible = (x: Element) => {
          const s = getComputedStyle(x);
          return (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== "none";
        };
        return visible(e) || (!!e.parentElement && visible(e.parentElement));
      });
      expect(ring, "sichtbarer Fokus").toBe(true);
      return;
    }
  }
  throw Error("Mit Tab nicht erreichbar: " + target);
}

test("Anmelden und Person anlegen ohne Maus", async ({ page }) => {
  const account = seed();
  await page.goto("/#anmelden");
  await expect(page.getByLabel("Benutzername")).toBeVisible();
  await tabTo(page, page.getByLabel("Benutzername"));
  await page.keyboard.type(account.username);
  await tabTo(page, page.getByLabel("Passwort"));
  await page.keyboard.type(account.password);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Abmelden" })).toBeVisible();

  await tabTo(page, page.getByRole("button", { name: "Person hinzufügen" }));
  await page.keyboard.press("Enter");
  await tabTo(page, page.getByLabel("Name", { exact: true }));
  await page.keyboard.type("Paul Beispiel");
  await tabTo(page, page.getByRole("combobox", { name: "Tag" }));
  await page.getByRole("combobox", { name: "Tag" }).selectOption("14");
  await tabTo(page, page.getByRole("combobox", { name: "Monat" }));
  await page.getByRole("combobox", { name: "Monat" }).selectOption({ label: "März" });
  const zone = page.getByRole("combobox", { name: "Zeitzone der Person" });
  await tabTo(page, zone);
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Tokyo");
  await expect(page.getByRole("option", { name: /Tokyo/ })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(zone).toHaveValue("Asia/Tokyo");
  await tabTo(page, page.getByRole("button", { name: "Speichern" }));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Paul Beispiel");
});

test("Sprunglink führt zum Inhalt", async ({ page }) => {
  await signIn(page, seed());
  await tabTo(page, page.getByRole("button", { name: "Zum Inhalt" }));
  await page.keyboard.press("Enter");
  await expect(page.locator("#content")).toBeFocused();
});

test("Dialoge schließen mit Escape und geben den Fokus zurück", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Lena Beispiel" }] }));
  const preview = page.getByRole("button", { name: "Vorschau: Lena Beispiel" });
  await tabTo(page, preview);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(preview).toBeFocused();

  await tabTo(page, page.getByRole("button", { name: "Mein Konto" }));
  await page.keyboard.press("Enter");
  const open = page.getByRole("button", { name: "Konto löschen" });
  await tabTo(page, open);
  await page.keyboard.press("Enter");
  await expect(page.getByLabel(/Benutzernamen/)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
});

test("Empfänger öffnet die Karte ohne Maus", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const account = seed({ people: [{ name: "Ben Beispiel", message: "Kurz und gut." }] });
  await page.goto(CARDS + "/#c/" + account.people[0].link);
  const envelope = page.getByRole("button", { name: "Deine Karte öffnen" });
  await expect(envelope).toBeVisible();
  await tabTo(page, envelope);
  await page.keyboard.press("Enter");
  await expect(page.locator(".greeting")).toBeFocused();
});
