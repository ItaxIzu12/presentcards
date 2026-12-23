import { expect, seed, signIn, test } from "./sealday";

// The real sw.js in a real browser. Service workers ignore ignoreHTTPSErrors,
// so this browser has to accept the test certificate itself.
test.use({
  serviceWorkers: "allow",
  launchOptions: { args: ["--ignore-certificate-errors"] },
});

test("Die App meldet, welche Mitteilungen der Service Worker versteht", async ({ page }) => {
  await page.addInitScript(() => {
    // Only the subscription is invented: no push service is contacted.
    PushManager.prototype.getSubscription = async () =>
      ({ endpoint: "https://web.push.apple.com/unknown" }) as PushSubscription;
  });
  const reported = page.waitForRequest(
    (r) => r.url().endsWith("/api/sync") && r.postDataJSON().sw === 2,
  );
  await signIn(page, seed());
  expect((await reported).postDataJSON().endpoint).toBe("https://web.push.apple.com/unknown");
});
