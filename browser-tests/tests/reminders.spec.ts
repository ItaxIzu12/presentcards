import { createECDH, randomBytes } from "node:crypto";
import { expect, seed, signIn, test } from "./sealday";

test("Erinnerungen einschalten, ändern und ausschalten", async ({ page }) => {
  // The browser side of push is simulated, the server stores a real device.
  const ecdh = createECDH("prime256v1");
  const subscription = {
    endpoint: "https://web.push.apple.com/test-" + randomBytes(8).toString("hex"),
    keys: {
      p256dh: ecdh.generateKeys("base64url"),
      auth: randomBytes(16).toString("base64url"),
    },
  };
  await page.addInitScript((json) => {
    const make = () => ({
      endpoint: json.endpoint,
      toJSON: () => json,
      unsubscribe: async () => (sessionStorage.removeItem("sub"), true),
    });
    const registration = {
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
  }, subscription);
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
