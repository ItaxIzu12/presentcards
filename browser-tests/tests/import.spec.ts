import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, newPerson, seed, signIn, test, unfold } from "./sealday";

const vcard = (name: string, birthday = "", more = "") =>
  `BEGIN:VCARD\r\nVERSION:3.0\r\nFN:${name}\r\n${birthday ? `BDAY:${birthday}\r\n` : ""}${more}END:VCARD\r\n`;
const CONTACTS =
  vcard("Aylin Beispiel", "1990-03-14", "TEL:+49 30 5550100\r\nNOTE:Geheime Notiz\r\n") +
  vcard("Ben Muster", "--0501") + vcard("Cem Muster", "1985-02-29") + vcard("Ohne Datum");

async function start(page: Page) {
  await page.getByRole("button", { name: "Mein Konto" }).click();
  await page.getByRole("button", { name: "Personen importieren" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Personen importieren" })).toBeFocused();
}
const choose = (page: Page, name: string, content: string | Buffer) =>
  page.locator('input[type="file"]').setInputFiles({ name, mimeType: "", buffer: Buffer.from(content) });
const tick = (page: Page, name: string) => page.getByRole("checkbox", { name });
const save = (page: Page) => page.locator(".import-save button").first();
/** What the browser sends for an import. */
function sent(page: Page) {
  const bodies: string[] = [];
  page.on("request", (r) => r.url().endsWith("/api/people/import") && bodies.push(r.postData()!));
  return bodies;
}

test("Kontakte importieren: nur Ausgewählte und nur Name und Geburtstag", async ({ page }) => {
  const bodies = sent(page);
  await signIn(page, seed());
  await page.getByRole("button", { name: "Mehrere aus einer Datei importieren" }).click();
  // The real button opens the picker of the device.
  const picker = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Datei auswählen" }).click();
  await (await picker).setFiles({ name: "kontakte.vcf", mimeType: "text/vcard", buffer: Buffer.from(CONTACTS) });
  // Nobody is chosen in advance, and nothing has left the device.
  await expect(tick(page, "Aylin Beispiel")).not.toBeChecked();
  await expect(page.locator('input[type="file"]')).toBeHidden();
  await expect(save(page)).toBeDisabled();
  await expect(page.getByText("Noch niemand ausgewählt.")).toBeVisible();
  await unfold(page, "Nicht möglich");
  await expect(page.locator(".import-left")).toContainText("Ohne DatumKein Geburtstag eingetragen");
  expect(bodies).toEqual([]);
  await tick(page, "Aylin Beispiel").check();
  await tick(page, "Cem Muster").check();
  await expect(save(page)).toHaveText("2 Personen speichern");
  await save(page).click();
  await expect(page.getByRole("status")).toContainText("2 Personen sind eingetragen.");
  await expect(page.getByRole("heading", { name: "Aylin Beispiel" }).first()).toBeVisible();
  await expect(page.getByText("Ben Muster")).toHaveCount(0);
  expect(bodies).toHaveLength(1);
  expect(Object.keys(JSON.parse(bodies[0]!).people[0]).sort()).toEqual(["day", "month", "name", "zone"]);
  expect(bodies[0]).not.toMatch(/1990|1985|5550100|Geheim|Ben/);

  // The same file again: who is there stays as it is and cannot be chosen.
  await start(page);
  await choose(page, "kontakte.vcf", CONTACTS);
  await expect(tick(page, "Ben Muster")).toBeVisible();
  await expect(tick(page, "Aylin Beispiel")).toHaveCount(0);
  await unfold(page, "Schon in deiner Liste");
  await expect(page.locator(".import-left").first()).toContainText("Aylin Beispiel");
});

test("Tabelle: Spalten zuordnen und Datum klären", async ({ page }) => {
  await signIn(page, seed());
  await start(page);
  await choose(page, "liste.csv", "Wer,Wann,Woher\nAylin Beispiel,03/04/1990,Familie\nBen Muster,05/06/1991,Chor\n");
  // Nothing is guessed: both columns have to be named.
  await expect(page.getByLabel("Name oder Vorname")).toHaveValue(/-1/);
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  await page.getByLabel("Name oder Vorname").selectOption({ label: "Wer" });
  await expect(page.getByText("Zum Beispiel: Aylin Beispiel")).toBeVisible();
  await page.getByRole("combobox", { name: "Geburtstag", exact: true }).selectOption({ label: "Wann" });
  await page.getByLabel("Beziehung").selectOption({ label: "Woher" });
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  const question = page.getByRole("group", { name: "Welcher Tag ist 03/04/1990?" });
  await question.getByRole("radio", { name: "3. April" }).check();
  await expect(page.locator(".import-rows")).toContainText("3. April");
  await question.getByRole("radio", { name: "4. März" }).check();
  await expect(page.locator(".import-rows")).toContainText("4. März");
  await expect(page.locator(".import-rows")).toContainText("6. Mai");
  await page.getByRole("button", { name: "Alle 2 auswählen" }).click();
  await save(page).click();
  await expect(page.getByRole("status")).toContainText("2 Personen sind eingetragen.");
  await expect(page.getByLabel("Nach Beziehung filtern").locator("option")).toHaveText(["Alle Beziehungen", "Familie", "Chor"]);
});

test("Gleicher Name mit anderem Geburtstag wird einzeln entschieden", async ({ page }) => {
  const account = seed({ people: [{ name: "Lena Beispiel", inDays: 40, message: "Eigener Text." }] });
  await signIn(page, account);
  await start(page);
  const far = new Date(Date.now() + 100 * 86400000);
  const date = "--" + String(far.getMonth() + 1).padStart(2, "0") + "15";
  await choose(page, "k.vcf", vcard("lena  beispiel", date) + vcard("Tom Muster", "--0501") + vcard("Tom Muster", "--0502") + vcard("Ben Muster", "--0601"));
  await page.getByRole("button", { name: "Eine auswählen" }).click();
  await expect(save(page)).toHaveText("1 Person speichern");
  await expect(tick(page, "lena beispiel")).not.toBeChecked();
  await expect(tick(page, "lena beispiel")).toHaveAccessibleDescription(/Lena Beispiel steht schon in deiner Liste.*zweite Person.*bleibt, wie sie ist/s);
  await expect(page.getByText("mit verschiedenen Geburtstagen")).toHaveCount(2);
  await tick(page, "lena beispiel").check();
  await save(page).click();
  await expect(page.getByRole("status")).toContainText("2 Personen sind eingetragen.");
  const people = await page.evaluate(async () => (await (await fetch("/api/state")).json()).people);
  expect(people).toHaveLength(3);
  expect(people.find((p: { id: number }) => p.id === account.people[0]!.id)).toMatchObject({ name: "Lena Beispiel", message: "Eigener Text." });
});

test("Kalender: unsichere Einträge erst nach einem Blick, andere Termine bleiben ungenannt", async ({ page }) => {
  await signIn(page, seed());
  await start(page);
  const event = (...rows: string[]) => ["BEGIN:VEVENT", ...rows, "END:VEVENT"].join("\r\n");
  await choose(page, "kalender.ics", ["BEGIN:VCALENDAR",
    event("DTSTART;VALUE=DATE:19900314", "SUMMARY:Geburtstag von Aylin Beispiel"),
    event("DTSTART;VALUE=DATE:20200501", "RRULE:FREQ=YEARLY", "SUMMARY:Bens Geburtstag"),
    event("DTSTART:20270105T090000Z", "SUMMARY:Geheimer Arzttermin"), "END:VCALENDAR"].join("\r\n"));
  await page.getByRole("button", { name: "Eine auswählen" }).click();
  await tick(page, "Bens").check();
  const name = page.getByRole("textbox", { name: "Name" });
  await name.fill("");
  await expect(save(page)).toBeDisabled();
  await name.fill("Ben Muster");
  await expect(page.getByText("Arzttermin")).toHaveCount(0);
  await save(page).click();
  await expect(page.getByRole("status")).toContainText("2 Personen sind eingetragen.");
  await page.getByLabel("Person suchen").fill("Ben");
  await expect(page.getByRole("heading", { name: "Ben Muster" })).toBeVisible();
});

test("Unlesbare Dateien werden erklärt und speichern nichts", async ({ page }) => {
  const bodies = sent(page);
  await signIn(page, seed());
  await start(page);
  for (const [name, content, text] of [
    ["liste.xlsx", Buffer.from([0x50, 0x4b, 3, 4, 0, 0]), "Speichere die Tabelle als CSV"],
    ["leer.csv", "", "Die Datei ist leer."],
    ["bild.jpg", Buffer.from([0xff, 0xd8, 0xff, 0, 0]), "Diese Datei kann Sealday nicht lesen."],
  ] as const) {
    await choose(page, name, content);
    await expect(page.getByRole("alert")).toContainText(text);
    await expect(page.getByRole("button", { name: "Datei auswählen" })).toBeEnabled();
  }
  await choose(page, "ohne.vcf", vcard("Ohne Datum"));
  await expect(page.getByRole("status")).toContainText("keinen Geburtstag gefunden");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(save(page)).toBeDisabled();
  expect(bodies).toEqual([]);
});

test("Viele Personen in mehreren Schritten, ein Abbruch verliert und verdoppelt nichts", async ({ page, allowed }) => {
  const bodies = sent(page);
  await signIn(page, seed());
  await start(page);
  const many = Array.from({ length: 230 }, (_, i) => vcard("Person " + String(i + 1).padStart(3, "0"), "--0" + (1 + (i % 9)) + "15")).join("");
  await choose(page, "viele.vcf", many);
  await expect(page.getByRole("checkbox")).toHaveCount(50);
  await page.getByLabel("In der Datei suchen").fill("Person 230");
  await expect(page.getByRole("checkbox")).toHaveCount(1);
  await page.getByLabel("In der Datei suchen").fill("");
  await page.getByRole("button", { name: "Alle 230 auswählen" }).click();
  // The second request fails.
  let n = 0;
  allowed.push(/^503 \/api\/people\/import$/);
  await page.route("**/api/people/import", (route) => (++n === 2 ? route.fulfill({ status: 503, body: "{}" }) : route.continue()));
  await save(page).click();
  await expect(page.getByRole("alert")).toContainText(/^\s*\d+ Personen sind gespeichert, der Rest noch nicht\./);
  await expect(page.getByText("Schon in deiner Liste")).toBeVisible();
  await expect(save(page)).toBeEnabled();
  await save(page).click();
  await expect(page.getByRole("status")).toContainText("Personen sind eingetragen.");
  await expect(page.getByLabel("Person suchen")).toHaveAttribute("placeholder", "230 Personen durchsuchen");
  expect(bodies.length).toBeGreaterThan(2);
  for (const body of bodies) expect(Buffer.byteLength(body)).toBeLessThan(16000);
});

test("Auswahl geht nicht unbemerkt verloren, der Import ist auch beim Hinzufügen erreichbar", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Mira Beispiel", inDays: 3 }] }));
  await page.getByRole("button", { name: "Person hinzufügen" }).click();
  await newPerson(page, "Halb fertig");
  const answers = [false, true, false, true];
  const asked: string[] = [];
  page.on("dialog", (d) => (asked.push(d.message()), answers.shift() ? d.accept() : d.dismiss()));
  const more = page.getByRole("button", { name: "Mehrere aus einer Datei importieren" });
  await more.click();
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Halb fertig");
  await more.click();
  await choose(page, "k.vcf", CONTACTS);
  await tick(page, "Ben Muster").check();
  await page.getByRole("button", { name: "Abbrechen" }).click();
  await expect(tick(page, "Ben Muster")).toBeChecked();
  await page.getByRole("button", { name: "Abbrechen" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Mira Beispiel");
  expect(asked).toEqual(Array(4).fill("Änderungen verwerfen?"));
});

test("Geburtstage mitnehmen und in einem anderen Konto wieder einlesen", async ({ page, browser }) => {
  await signIn(page, seed({ people: [
    { name: "Lena; Beispiel", inDays: 3, relation: "custom", relationLabel: "Chor", message: "Geheimer Text." },
    { name: "Müßig 🎈 Muster", inDays: 40, zone: "Asia/Tokyo" },
  ] }));
  await page.getByRole("button", { name: "Mein Konto" }).click();
  const context = await browser.newContext();
  const other = await context.newPage();
  for (const [button, file] of [["Kontakte (VCF)", /\.vcf$/], ["Tabelle (CSV)", /\.csv$/], ["Kalender (ICS)", /\.ics$/], ["Daten herunterladen", /\.json$/]] as const) {
    const started = page.waitForEvent("download");
    await page.getByRole("button", { name: button }).click();
    const download = await started;
    expect(download.suggestedFilename()).toMatch(file);
    const content = readFileSync(await download.path());
    if (button !== "Daten herunterladen") expect(content.toString()).not.toContain("Geheim");
    await context.clearCookies();
    await signIn(other, seed());
    await start(other);
    await choose(other, download.suggestedFilename(), content);
    await other.getByRole("button", { name: "Alle 2 auswählen" }).click();
    await expect(other.locator(".import-rows")).toContainText("Lena; Beispiel");
    if (/Tabelle|Daten/.test(button)) for (const text of ["Chor", "Zeitzone Tokyo"]) await expect(other.locator(".import-rows")).toContainText(text);
    await save(other).click();
    await expect(other.getByRole("status")).toContainText("2 Personen sind eingetragen.");
  }
  await context.close();
});

for (const colorScheme of ["light", "dark"] as const)
  for (const width of [320, 1280])
    test(`Import ohne Barrieren, ${colorScheme}, ${width}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 900 });
      await signIn(page, seed({ people: [{ name: "Lena Beispiel", inDays: 40 }] }));
      const check = async (screen: string) => {
        const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
        expect.soft(violations.flatMap((v) => v.nodes.map((n) => v.id + ": " + n.target.join(" "))), screen).toEqual([]);
        expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), screen).toBeLessThanOrEqual(0);
        const small = await page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>("main button, main select, .import-row, .import-order label, main summary")]
            .filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5).map((e) => e.outerHTML.slice(0, 80)));
        expect.soft(small, screen + ": zu kleine Bedienelemente").toEqual([]);
      };
      await start(page);
      await unfold(page, "iPhone und iPad");
      await check("Datei wählen");
      await choose(page, "eine-liste-mit-einem-sehr-langen-dateinamen-ohne-leerzeichen.csv",
        "Wer,Wann\nLena Beispiel,03/04/1990\n" + "Donaudampfschifffahrtsgesellschaft".repeat(2) + ",05/06/1990\nTom,1/2/90\nTom,2/1/90\n,1/1/90\nBen,40/40/90");
      await page.getByLabel("Name oder Vorname").selectOption({ label: "Wer" });
      await page.getByRole("combobox", { name: "Geburtstag", exact: true }).selectOption({ label: "Wann" });
      await page.getByRole("radio", { name: "3. April" }).check();
      await page.getByRole("checkbox").first().check();
      await unfold(page, "Nicht möglich");
      await check("Vorschau");
    });
