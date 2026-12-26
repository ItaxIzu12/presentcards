import type { Page } from "@playwright/test";
import { CARDS, expect, seed, signIn, test } from "./sealday";

const area = (page: Page) => page.locator("nav").getByRole("button", { name: "Anlässe" }).click();
const card = (page: Page) => page.locator(".editor-preview article");
const kind = (page: Page) => page.getByRole("combobox", { name: "Anlass", exact: true });

test("Chinesisches Neujahr: Datum, Jahreszeichen und drei Sprachen", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Mei Beispiel", inDays: 90, zone: "Asia/Shanghai" }] }));
  await area(page);
  await page.getByRole("button", { name: "Chinesisches Neujahr" }).click();
  await expect(page.getByText(/^\S+, \d+\. (Januar|Februar) \d{4}$/)).toBeVisible();
  await expect(page.getByText("Der Link gilt vom Vorabend bis zum Ende des dritten Neujahrstags.")).toBeVisible();
  await expect(card(page)).toContainText(/Jahr de[rs] \S+/);
  // A Chinese name or time zone decides nothing about the language.
  const language = page.getByRole("combobox", { name: "Sprache der Karte" });
  await expect(language.locator("option:checked")).toHaveText("Deutsch");
  await language.selectOption({ label: "Chinesisch (vereinfacht)" });
  await expect(card(page)).toHaveAttribute("lang", "zh-Hans");
  await expect(card(page)).toContainText("新年快乐");
  await expect(page.getByText("noch niemand geprüft")).toBeVisible();
  await page.getByRole("radio", { name: "Respektvoll (您)" }).check();
  await expect(card(page)).toContainText("您");
  await expect(page.getByRole("group", { name: "Wer schreibt?" })).toHaveCount(0);
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByRole("status")).toContainText("Anlass gespeichert");
  await expect(page.getByRole("heading", { name: /Chinesisches Neujahr$/ })).toBeVisible();

  // Other occasions have no Chinese texts, so the card goes back to German.
  await page.getByRole("button", { name: "Mei Beispiel, Chinesisches Neujahr bearbeiten" }).click();
  await expect(language.locator("option:checked")).toHaveText("Chinesisch (vereinfacht)");
  await kind(page).selectOption({ label: "Weihnachten" });
  await expect(language.locator("option:checked")).toHaveText("Deutsch");
  await expect(language.locator("option")).toHaveCount(2);
  await expect(card(page)).toContainText("Frohe Weihnachten");
});

test("Valentinstag: neutraler Anfang, Vorlagen nach Beziehung, kein Sie", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Jonas Beispiel", inDays: 90 }] }));
  await area(page);
  await page.getByRole("button", { name: "Valentinstag" }).click();
  await expect(page.getByText(/^\S+, 14\. Februar \d{4}$/)).toBeVisible();
  // It can also go to a friend.
  await expect(card(page)).not.toContainText("Ich liebe dich");
  await expect(page.getByRole("radio", { name: /Formell/ })).toHaveCount(0);
  await page.getByText("Textvorlagen", { exact: true }).click();
  for (const tone of ["Partnerschaft", "Ehe", "Fernbeziehung", "Frisch verliebt", "Enge Freunde"])
    await expect(page.getByRole("button", { name: tone, exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Fernbeziehung", exact: true }).click();
  await page.getByRole("button", { name: "Variante 2 übernehmen" }).or(page.getByText("Nah bei dir")).first().click();
  await page.getByRole("radio", { name: "Zwei Fenster" }).check();
  await expect(card(page)).toHaveClass(/\btwowindows\b/);
});

test("Meine Feiertage & Traditionen: suchen, ausblenden, Vorhandenes bleibt", async ({ page }) => {
  await signIn(page, seed({ people: [
    { name: "Mira Beispiel", inDays: 40, occasions: [{ kind: "chunjie", message: "Bis bald" }, { kind: "nameday", inDays: 3 }] },
  ] }));
  await area(page);
  await page.getByRole("button", { name: "Meine Feiertage & Traditionen" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Meine Feiertage & Traditionen" })).toBeVisible();
  // Everything is offered until someone decides otherwise.
  await expect(page.getByRole("checkbox", { checked: false })).toHaveCount(0);
  await page.getByLabel("Feiertag suchen").fill("chin");
  await expect(page.getByRole("checkbox")).toHaveCount(1);
  await page.getByRole("checkbox", { name: /Chinesisches Neujahr/ }).click();
  await expect(page.getByText("Deine Karte dazu bleibt")).toBeVisible();
  await page.getByLabel("Feiertag suchen").fill("ostern");
  await expect(page.getByText("Dazu gibt es noch keinen Feiertag")).toBeVisible();
  await page.getByLabel("Feiertag suchen").fill("");
  await page.getByRole("checkbox", { name: /Valentinstag/ }).click();
  await expect(page.getByRole("checkbox", { name: /Valentinstag/ })).not.toBeChecked();

  await page.reload();
  await area(page);
  // The card is still there, but neither of the two is offered any more.
  const entry = page.getByRole("button", { name: "Mira Beispiel, Chinesisches Neujahr bearbeiten" });
  await expect(entry).toBeVisible();
  await expect(page.getByRole("group", { name: "Kommende Feiertage" })).not.toContainText("Valentinstag");
  await page.getByRole("button", { name: "Anlass hinzufügen" }).click();
  await expect(kind(page).locator("option", { hasText: "Valentinstag" })).toHaveCount(0);
  await expect(kind(page).locator("option", { hasText: "Chinesisches Neujahr" })).toHaveCount(0);
  await page.getByRole("button", { name: "Abbrechen" }).click();
  await entry.click();
  await expect(kind(page).locator("option:checked")).toHaveText("Chinesisches Neujahr");
  await expect(page.getByLabel("Nachricht", { exact: true })).toHaveValue("Bis bald");
});

test("Eine chinesische Karte spricht auch drumherum Chinesisch und lädt keine Schrift", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/api/card", (r) => r.fulfill({ json: {
    name: "王美", kind: "chunjie", theme: "papercut", language: "zh", animal: "goat", headline: "", message: "",
    closing: "", signature: "", senders: [], expires: new Date(Date.now() + 86400000).toISOString() } }));
  const fonts: string[] = [];
  page.on("request", (r) => r.url().includes(".woff") && fonts.push(new URL(r.url()).pathname));
  await page.goto(CARDS + "/#c/o1.2027." + "a".repeat(64));
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hans");
  await expect(page.getByText("新春贺卡，送给")).toBeVisible();
  await page.getByRole("button", { name: "打开贺卡" }).click();
  await expect(page.getByText("羊年")).toBeVisible();
  await expect(page.locator("pc-scene text")).toHaveText("羊");
  await expect(page.getByRole("link", { name: "隐私说明（德语）" })).toBeVisible();
  expect(fonts.filter((f) => /cjk|noto|sc\b/i.test(f))).toEqual([]);
});
