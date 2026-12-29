// Shared set-up: an invented account per test, and checks no page may fail.
import { execFileSync } from "node:child_process";
import { createECDH, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test as base, expect, type Page } from "@playwright/test";

export { expect };
export const CARDS = "https://localhost:18444";

export type Sender = { name: string; style: string; drawing?: string };
/** An invented signature: a wave across the sheet and a line below it. */
export const DRAWING = (() => {
  const digits = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const pack = (n: number) => digits[Math.round(n) >> 6] + digits[Math.round(n) & 63];
  const points = (n: number, at: (i: number) => [number, number]) =>
    Array.from({ length: n }, (_, i) => at(i).map(pack).join("")).join("");
  const name = points(110, (i) => [
    300 + i * 11 + 90 * Math.sin(i / 3.1), 500 - (i < 24 ? 330 : 130) * Math.sin(i / 3.1 + 1.1) * Math.exp(-i / 160),
  ]);
  return name + " " + points(12, (i) => [380 + i * 110, 760 - 60 * Math.sin(i / 4)]);
})();

type WantedOccasion = {
  early?: 3 | 7 | 14;
  remind?: number | "never";
  kind: string;
  label?: string;
  inDays?: number;
  once?: boolean;
  theme?: string;
  language?: string;
  recipient?: string;
  plural?: boolean;
  formal?: boolean;
  we?: boolean;
  headline?: string;
  message?: string;
  closing?: string;
  signature?: string;
  zone?: string; // only without a person
};
type Wanted = {
  occasions?: WantedOccasion[]; // for recipients without a person
  admin?: boolean;
  invite?: boolean; // a link for one more account
  features?: string[]; // opened for this account
  people?: {
    name: string;
    inDays?: number;
    zone?: string;
    theme?: string;
    headline?: string;
    message?: string;
    signature?: string;
    senders?: Sender[];
    plural?: boolean;
    we?: boolean;
    shared?: number[]; // years
    early?: 3 | 7 | 14;
    remind?: number | "never";
    relation?: string;
    relationLabel?: string;
    language?: string;
    formal?: boolean;
    occasions?: WantedOccasion[];
  }[];
};
export type Account = {
  username: string;
  password: string;
  session: string;
  people: { name: string; id: number; link: string; occasions: string[] }[];
  occasions: string[];
  invite: string;
};

const script = readFileSync(join(__dirname, "..", "seed.py"), "utf8");
export function seed(wanted: Wanted = {}): Account {
  const container = process.env["SEALDAY_API_CONTAINER"];
  if (!container) throw Error("Bitte mit sh browser-tests/run.sh starten.");
  return JSON.parse(
    execFileSync(
      "docker",
      ["exec", "-i", container, "python", "-c", script, JSON.stringify(wanted)],
      { encoding: "utf8" },
    ),
  );
}

export async function signIn(page: Page, account: Account) {
  await page.context().addCookies([
    {
      name: "sessionid",
      value: account.session,
      domain: "localhost",
      path: "/",
      secure: true,
      httpOnly: true,
      sameSite: "Strict",
    },
  ]);
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Abmelden" })).toBeVisible();
}

/** Open one of the optional parts of the birthday editor. */
export async function unfold(page: Page, part: string) {
  const fold = page.locator("details.fold").filter({ has: page.getByText(part, { exact: true }) });
  if (!(await fold.evaluate((e) => (e as HTMLDetailsElement).open))) await fold.locator("summary").first().click();
}
/** Rare actions on a card are in the menu of its preview. */
export async function cardOption(page: Page, name: string) {
  await page.getByRole("dialog").getByRole("button", { name: "Weitere Optionen" }).click();
  await page.getByRole("dialog").getByRole("button", { name }).click();
}
/** Name and birthday, all a new person needs. */
export async function newPerson(page: Page, name: string, day = "14", month = "März") {
  await page.getByLabel("Name", { exact: true }).fill(name);
  await page.getByRole("combobox", { name: "Tag" }).selectOption(day);
  await page.getByRole("combobox", { name: "Monat" }).selectOption({ label: month });
}

export const test = base.extend<{ problems: string[]; allowed: RegExp[] }>({
  // Answers a test provokes on purpose, for example a refused password.
  allowed: async ({}, use) => use([]),
  problems: [
    async ({ page, allowed }, use) => {
      const problems: string[] = [];
      page.on("pageerror", (e) => problems.push("Skriptfehler: " + e.message));
      page.on("console", (m) => {
        // Failed requests are reported below, with their address.
        if (m.type() === "error" && !m.text().startsWith("Failed to load resource"))
          problems.push("Konsole: " + m.text());
      });
      page.on("response", (r) => {
        const line = r.status() + " " + new URL(r.url()).pathname;
        if (r.status() >= 400 && !allowed.some((a) => a.test(line)))
          problems.push("Antwort: " + line);
      });
      page.on("request", (r) => {
        const url = new URL(r.url());
        if (url.protocol.startsWith("http") && url.hostname !== "localhost")
          problems.push("Fremder Server: " + url.hostname);
      });
      await use(problems);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

/** A push subscription, and a service worker that reports this version. */
export async function simulatePush(page: Page, version = 0) {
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
    // As in a browser, every new subscription has an address of its own.
    const count = () => Number(sessionStorage.getItem("subs") ?? 0);
    const address = () => json.endpoint + (count() > 1 ? "-" + count() : "");
    const make = () => ({
      endpoint: address(),
      toJSON: () => ({ ...json, endpoint: address() }),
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
        subscribe: async () => {
          if (!sessionStorage.getItem("sub")) sessionStorage.setItem("subs", String(count() + 1));
          sessionStorage.setItem("sub", "1");
          return make();
        },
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
