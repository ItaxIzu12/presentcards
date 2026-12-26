import { createECDH, randomBytes } from "node:crypto";
import type { Page } from "@playwright/test";
import { expect, newPerson, seed, signIn, test, unfold } from "./sealday";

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
  // When the next reminder comes, and apart from that what it will say.
  const next = page.getByRole("group", { name: "Nächste Erinnerung" });
  await expect(next).toContainText("Nora Beispiel hat in 2 Tagen Geburtstag.");
  await expect(next).toContainText(/\S+, \d+\. \S+( \d{4})?, 08:00 Uhr/);
  await expect(next).toContainText("Deine Ortszeit");
  await expect(next).toContainText("Geplant");
  const preview = page.getByRole("group", { name: "Vorschau der Benachrichtigung" });
  await expect(preview).toContainText("Heute hat jemand Geburtstag. Die Karte ist bereit.");

  // Showing names changes the text, not the time.
  await page.getByLabel("Namen in Benachrichtigungen anzeigen").check();
  await expect(preview).toContainText("Nora Beispiel hat heute Geburtstag.");
  await expect(page.getByText("Nicht gespeichert")).toBeVisible();
  await expect(next).not.toContainText("gilt noch mit");
  await page.getByLabel("Namen in Benachrichtigungen anzeigen").uncheck();

  await page.getByRole("button", { name: "20:00" }).click();
  await expect(page.getByText("Nicht gespeichert")).toBeVisible();
  // The date still follows the saved hour, and says so.
  await expect(next).toContainText("08:00 Uhr");
  await expect(next).toContainText("gilt noch mit deinen gespeicherten Einstellungen");
  await page.getByRole("button", { name: "Verwerfen" }).click();
  await expect(page.getByText("Nicht gespeichert")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Änderungen speichern" })).toBeDisabled();
  await page.getByRole("button", { name: "20:00" }).click();
  await page.getByLabel("Meine Ortszeit").check();
  await page.getByRole("button", { name: "Änderungen speichern" }).click();
  await expect(page.getByText("Nicht gespeichert")).toHaveCount(0);
  await expect(next).toContainText("20:00 Uhr");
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
  await expect(page.getByRole("group", { name: "Nächste Erinnerung" })).toContainText(/Nora Beispiel/);
  await expect(page.getByText("erinnert dieses Gerät noch nicht")).toHaveCount(0);
  const preview = page.getByRole("group", { name: "Vorschau der Benachrichtigung" });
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
  await unfold(page, "Erinnerung");
  await expect(early).toHaveValue(/0/);
  await expect(early).toHaveAccessibleDescription(/Am Geburtstag erinnert Sealday dich trotzdem/);
  await early.selectOption({ label: "14 Tage vorher" });
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Änderungen gespeichert");

  await page.getByRole("button", { name: "Erinnerungen" }).click();
  await page.getByRole("button", { name: "Aktivieren", exact: true }).click();
  const preview = page.getByRole("group", { name: "Vorschau der Benachrichtigung" });
  await expect(preview).toContainText(/Am \d+\. \S+ hat jemand aus deiner Liste Geburtstag\./);
  await page.getByLabel("Namen in Benachrichtigungen anzeigen").check();
  await expect(preview).toContainText(/Nora Beispiel hat am \d+\. \S+ Geburtstag\./);
  await expect(page.getByText("Vor einem Geburtstag erinnert dieses Gerät noch nicht")).toHaveCount(0);

  // The choice is still there, and switching it off works.
  await page.getByRole("button", { name: "Übersicht" }).click();
  await page.getByRole("button", { name: "Gruß schreiben: Nora Beispiel" }).click();
  await expect(page.getByText("14 Tage vorher und am Geburtstag")).toBeVisible();
  await unfold(page, "Erinnerung");
  await expect(early.locator("option:checked")).toHaveText("14 Tage vorher");
  await early.selectOption({ label: "Nein" });
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await page.getByRole("button", { name: "Erinnerungen" }).click();
  await expect(preview).toContainText("Nora Beispiel hat heute Geburtstag");
});

test("Eine neue Person bekommt den Vorlauf gleich beim Anlegen", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Ben Beispiel", inDays: 9 }] }));
  await page.getByRole("button", { name: "Person hinzufügen" }).first().click();
  await newPerson(page, "Nora Beispiel");
  await unfold(page, "Erinnerung");
  await page.getByRole("combobox", { name: "Vorher erinnern" }).selectOption({ label: "3 Tage vorher" });
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Nora Beispiel ist eingetragen.");
  await page.getByRole("button", { name: /Nora Beispiel bearbeiten|Gruß schreiben: Nora Beispiel/ }).first().click();
  await unfold(page, "Erinnerung");
  await expect(page.getByRole("combobox", { name: "Vorher erinnern" }).locator("option:checked"))
    .toHaveText("3 Tage vorher");
});

test("Ein älterer Service Worker bekommt keinen Vorlauf, und das steht da", async ({ page }) => {
  await simulatePush(page, 2);
  await signIn(page, seed({ people: [{ name: "Nora Beispiel", inDays: 30, early: 7 }] }));
  await page.getByRole("button", { name: "Erinnerungen" }).click();
  await page.getByRole("button", { name: "Aktivieren", exact: true }).click();
  await expect(page.getByText("Vor einem Geburtstag erinnert dieses Gerät noch nicht.")).toBeVisible();
  await expect(page.getByRole("group", { name: "Vorschau der Benachrichtigung" })).toContainText("Heute hat jemand Geburtstag");
});

test("Drei Weihnachtskarten sind eine Erinnerung, und Öffnen meldet nichts doppelt", async ({ page }) => {
  await simulatePush(page, 3);
  // Without birthdays, so the next reminder is Christmas on every day of the year.
  await signIn(page, seed({ occasions: ["Familie Beispiel", "Team", "Nachbarn"].map((recipient) => (
    { kind: "christmas", recipient })) }));
  await page.getByRole("button", { name: "Erinnerungen", exact: true }).click();
  await page.getByRole("button", { name: "Aktivieren", exact: true }).click();
  await expect(page.getByRole("group", { name: "Nächste Erinnerung" })).toContainText(/Weihnachten\. 3 Karten\./);
  const preview = page.getByRole("group", { name: "Vorschau der Benachrichtigung" });
  await expect(preview).toContainText("Heute ist Weihnachten. Deine Weihnachtskarten sind bereit.");
  // The app itself says nothing on opening, however often.
  for (let i = 0; i < 10; i++) {
    const synced = page.waitForResponse("**/api/sync");
    await page.reload();
    await synced;
    await expect(page.locator(".toast")).toHaveCount(0);
  }
});

test("Die nächste Erinnerung folgt Änderungen, ohne neu einzuschalten", async ({ page }) => {
  await simulatePush(page, 3);
  await signIn(page, seed({ people: [{ name: "Nora Beispiel", inDays: 60 }] }));
  const open = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await open("Erinnerungen");
  await open("Aktivieren");
  const next = page.getByRole("group", { name: "Nächste Erinnerung" });
  await expect(next).toContainText("Nora Beispiel hat in 60 Tagen Geburtstag.");
  const day = (n: number) => {
    const d = new Date(Date.now() + n * 86400000);
    return { day: String(d.getDate()), month: d.toLocaleDateString("de-DE", { month: "long" }) };
  };

  // Added in the app.
  await open("Übersicht");
  await page.getByRole("button", { name: "Person hinzufügen" }).first().click();
  await newPerson(page, "Ben Beispiel", day(20).day, day(20).month);
  await open("Speichern");
  await open("Erinnerungen");
  await expect(next).toContainText("Ben Beispiel hat in 20 Tagen Geburtstag.");

  // Changed elsewhere while this page stays open, unsaved choices included.
  await page.getByRole("button", { name: "18:00" }).click();
  await page.evaluate(async () => {
    const state = await (await fetch("/api/state")).json();
    const ben = state.people.find((p: { name: string }) => p.name === "Ben Beispiel");
    await fetch("/api/delete", { method: "POST", body: JSON.stringify({ id: ben.id }),
      headers: { "Content-Type": "application/json", "X-CSRFToken": state.csrf } });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(next).toContainText("Nora Beispiel hat in 60 Tagen Geburtstag.");
  await expect(page.getByText("Nicht gespeichert")).toBeVisible();
  await expect(page.getByRole("button", { name: "18:00" })).toHaveAttribute("aria-pressed", "true");
});
