import { createECDH, randomBytes } from "node:crypto";
import type { Page } from "@playwright/test";
import { expect, seed, signIn, test } from "./sealday";

/** A push subscription, and a service worker that reports this version. */
async function simulatePush(page: Page, version = 0) {
  // The browser side of push is simulated, the server stores a real device.
  const ecdh = createECDH("prime256v1");
  const subscription = {
    endpoint: "https://web.push.apple.com/test-" + randomBytes(8).toString("hex"),
    keys: {
      p256dh: ecdh.generateKeys("base64url"),
      auth: randomBytes(16).toString("base64url"),
    },
  };
  await page.addInitScript(({ json, version }) => {
    const make = () => ({
      endpoint: json.endpoint,
      toJSON: () => json,
      unsubscribe: async () => (sessionStorage.removeItem("sub"), true),
    });
    const registration = {
      // Service workers from before occasions do not answer.
      active: version
        ? { postMessage: (_: string, [port]: MessagePort[]) => port.postMessage(version) }
        : null,
      update: async () => {},
      pushManager: {
        getSubscription: async () => (sessionStorage.getItem("sub") ? make() : null),
        subscribe: async () => (sessionStorage.setItem("sub", "1"), make()),
      },
    };
    Object.defineProperty(navigator, "serviceWorker", {
      value: {
        addEventListener: () => {},
        register: async () => registration,
        getRegistration: async () => registration,
        ready: Promise.resolve(registration),
      },
    });
    Object.defineProperty(Notification, "permission", { value: "granted" });
    Notification.requestPermission = async () => "granted";
  }, { json: subscription, version });
}

test("Erinnerungen einschalten, ändern und ausschalten", async ({ page }) => {
  await simulatePush(page);
  await signIn(page, seed({ people: [{ name: "Nora Beispiel", inDays: 2 }] }));
  await page.getByRole("button", { name: "Erinnerungen" }).click();
  await expect(page.getByRole("heading", { name: "Erinnerungen sind aus" })).toBeVisible();
  await page.getByRole("button", { name: "Aktivieren", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Erinnerungen sind an" })).toBeVisible();
  await expect(page.getByText("Am Geburtstag um 8:00 Uhr")).toBeVisible();
  await expect(page.getByText("Nora Beispiel · in 2 Tagen", { exact: false })).toBeVisible();

  await page.getByRole("button", { name: "20:00" }).click();
  await expect(page.getByText("Nicht gespeichert")).toBeVisible();
  await page.getByLabel("Meine Ortszeit").check();
  await page.getByRole("button", { name: "Änderungen speichern" }).click();
  await expect(page.getByText("Nicht gespeichert")).toHaveCount(0);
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
  await expect(page.getByRole("listitem").filter({ hasText: "Nora Beispiel, Hochzeitstag" })).toBeVisible();
  await expect(page.getByText("erinnert dieses Gerät noch nicht")).toHaveCount(0);
  const preview = page.getByLabel("Beispiel der nächsten Benachrichtigung");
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
  await expect(early).toHaveValue(/0/);
  await expect(early).toHaveAccessibleDescription(/Am Geburtstag erinnert Sealday dich trotzdem/);
  await early.selectOption({ label: "14 Tage vorher" });
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Änderungen gespeichert");

  await page.getByRole("button", { name: "Erinnerungen" }).click();
  await page.getByRole("button", { name: "Aktivieren", exact: true }).click();
  const preview = page.getByLabel("Beispiel der nächsten Benachrichtigung");
  await expect(preview).toContainText(/Am \d+\. \S+ hat jemand aus deiner Liste Geburtstag\./);
  await page.getByLabel("Namen in Benachrichtigungen anzeigen").check();
  await expect(preview).toContainText(/Nora Beispiel hat am \d+\. \S+ Geburtstag\./);
  await expect(page.getByText("Vor einem Geburtstag erinnert dieses Gerät noch nicht")).toHaveCount(0);

  // The choice is still there, and switching it off works.
  await page.getByRole("button", { name: "Übersicht" }).click();
  await page.getByRole("button", { name: "Gruß schreiben: Nora Beispiel" }).click();
  await expect(early.locator("option:checked")).toHaveText("14 Tage vorher");
  await early.selectOption({ label: "Nein" });
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await page.getByRole("button", { name: "Erinnerungen" }).click();
  await expect(preview).toContainText("Nora Beispiel hat heute Geburtstag");
});

test("Eine neue Person bekommt den Vorlauf gleich beim Anlegen", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Ben Beispiel", inDays: 9 }] }));
  await page.getByRole("button", { name: "Person hinzufügen" }).first().click();
  await page.getByLabel("Name", { exact: true }).fill("Nora Beispiel");
  await page.getByRole("combobox", { name: "Vorher erinnern" }).selectOption({ label: "3 Tage vorher" });
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Änderungen gespeichert");
  await page.getByRole("button", { name: /Nora Beispiel bearbeiten|Gruß schreiben: Nora Beispiel/ }).first().click();
  await expect(page.getByRole("combobox", { name: "Vorher erinnern" }).locator("option:checked"))
    .toHaveText("3 Tage vorher");
});

test("Ein älterer Service Worker bekommt keinen Vorlauf, und das steht da", async ({ page }) => {
  await simulatePush(page, 2);
  await signIn(page, seed({ people: [{ name: "Nora Beispiel", inDays: 30, early: 7 }] }));
  await page.getByRole("button", { name: "Erinnerungen" }).click();
  await page.getByRole("button", { name: "Aktivieren", exact: true }).click();
  await expect(page.getByText("Vor einem Geburtstag erinnert dieses Gerät noch nicht.")).toBeVisible();
  await expect(page.getByLabel("Beispiel der nächsten Benachrichtigung")).toContainText("Heute hat jemand Geburtstag");
});
