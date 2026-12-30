import { defineConfig, devices } from "@playwright/test";

// The app, the test accounts and the browser count days in German time. The tests must too:
// on a machine in UTC, "in 20 days" was a day off between midnight and one o'clock.
const timeZone = "Europe/Berlin";
process.env["TZ"] = timeZone;

export default defineConfig({
  testDir: "tests",
  // Tests share one database, but every test has its own account.
  workers: 2,
  fullyParallel: true,
  forbidOnly: !!process.env["CI"],
  // A flaky test is a finding, not something to repeat until it passes.
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: process.env["CI"] ? [["list"], ["github"]] : [["list"]],
  use: {
    baseURL: "https://localhost:18443",
    ignoreHTTPSErrors: true,
    locale: "de-DE",
    timezoneId: timeZone,
    // Push is simulated where a test needs it.
    serviceWorkers: "block",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 } },
    },
    {
      // Tab does not reach buttons and links in WebKit by default.
      name: "iphone",
      testIgnore: ["keyboard.spec.ts", "reminders.spec.ts", "service-worker.spec.ts"],
      use: { ...devices["iPhone 15"] },
    },
  ],
});
