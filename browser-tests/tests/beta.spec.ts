import { expect, seed, signIn, test } from "./sealday";

test("Rückmeldung: nichts geht ungefragt mit, der Administrator hakt sie ab", async ({ page, browser }) => {
  const account = seed();
  await signIn(page, account);
  await page.getByRole("button", { name: "Mein Konto" }).click();
  await page.getByRole("button", { name: "Rückmeldung schreiben" }).click();
  const dialog = page.getByRole("dialog", { name: "Rückmeldung geben" });
  await expect(dialog.getByRole("button", { name: "Senden" })).toBeDisabled();
  const details = dialog.getByLabel("Technische Angaben mitschicken");
  await expect(details).not.toBeChecked();
  await expect(dialog.getByText("Bereich: Mein Konto")).toBeVisible();
  const text = "Zeile eins " + account.username + "\nZeile zwei";
  await dialog.getByLabel("Deine Rückmeldung", { exact: true }).fill(text);
  const sent = page.waitForRequest("**/api/feedback/send");
  await dialog.getByRole("button", { name: "Senden" }).click();
  expect((await sent).postDataJSON()).toEqual({ kind: "idea", text });
  await expect(page.getByText("Deine Rückmeldung ist angekommen")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const mine = page.getByRole("list", { name: "Deine Rückmeldungen" }).getByRole("listitem");
  await expect(mine).toContainText("Zeile zwei");

  const office = await browser.newPage();
  await signIn(office, seed({ admin: true }));
  await office.getByRole("button", { name: "Konten" }).click();
  await office.getByText(/^Rückmeldungen \(\d+ offen\)$/).click();
  await office.getByRole("button", { name: "Erledigt, Rückmeldung von " + account.username }).click();
  await expect(office.getByRole("button", { name: "Wieder öffnen, Rückmeldung von " + account.username })).toBeVisible();
  await office.close();

  await page.reload();
  await page.getByRole("button", { name: "Mein Konto" }).click();
  await expect(mine).toContainText("erledigt");
  page.once("dialog", (d) => d.accept());
  await mine.getByRole("button", { name: /löschen$/ }).click();
  await expect(mine).toHaveCount(0);
});

test("Fehlerbericht: nur bei einem Serverfehler, mit sichtbaren Angaben, Text bleibt", async ({ page, allowed }) => {
  allowed.push(/^50\d /);
  await signIn(page, seed());
  await page.getByRole("button", { name: "Person hinzufügen" }).first().click();
  await page.getByLabel("Name", { exact: true }).fill("Lena Beispiel");
  await page.getByRole("combobox", { name: "Tag" }).selectOption("14");
  await page.getByRole("combobox", { name: "Monat" }).selectOption({ label: "März" });
  await page.route("**/api/save", (r) => r.fulfill({ status: 500, json: {} }));
  await page.getByRole("button", { name: /speichern/i }).last().click();
  await page.getByRole("button", { name: "Problem melden" }).click();
  const dialog = page.getByRole("dialog", { name: "Rückmeldung geben" });
  await expect(dialog.getByLabel("Worum geht es?")).toHaveValue("problem");
  await expect(dialog.getByText("Fehler: save (500)")).toBeVisible();
  await expect(dialog.getByText("Lena")).toHaveCount(0);
  await dialog.getByLabel("Deine Rückmeldung", { exact: true }).fill("Speichern geht nicht");
  await dialog.getByLabel("Technische Angaben mitschicken").check();
  // Sending fails, too: the words stay.
  await page.route("**/api/feedback/send", (r) => r.fulfill({ status: 502, body: "" }), { times: 1 });
  await dialog.getByRole("button", { name: "Senden" }).click();
  await expect(dialog.getByRole("alert")).toContainText("Sealday hat gerade ein Problem");
  await expect(dialog.getByLabel("Deine Rückmeldung", { exact: true })).toHaveValue("Speichern geht nicht");
  const sent = page.waitForRequest("**/api/feedback/send");
  await dialog.getByRole("button", { name: "Senden" }).click();
  expect((await sent).postDataJSON().details).toContain("Fehler: save (500)");
  await expect(dialog).toHaveCount(0);
  // The editor was only covered.
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Lena Beispiel");
});

test("Einladung: erst nach Freigabe, Link anlegen, zurückziehen, benutzen", async ({ page, browser }) => {
  const account = seed(), admin = seed({ admin: true });
  await signIn(page, account);
  await page.getByRole("button", { name: "Mein Konto" }).click();
  await expect(page.getByRole("heading", { name: "Rückmeldung geben" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Jemanden einladen" })).toHaveCount(0);

  const office = await browser.newPage();
  await signIn(office, admin);
  await office.getByRole("button", { name: "Konten" }).click();
  const row = office.locator(".account-row").filter({ has: office.getByRole("heading", { name: account.username }) });
  await row.getByRole("button", { name: "Einladungen freischalten" }).click();
  await office.getByLabel("Dein Administratorpasswort").fill(admin.password);
  await office.getByRole("button", { name: "Jetzt freischalten" }).click();
  await expect(row).toContainText("Darf einladen");

  await page.reload();
  await page.getByRole("button", { name: "Mein Konto" }).click();
  await page.getByRole("button", { name: "Einladung erstellen" }).click();
  const field = page.getByLabel("Einladungslink");
  await expect(field).toHaveValue(/#invite\/[\w-]{43}$/);
  const first = await field.inputValue();
  await page.getByRole("button", { name: "Weitere Einladung" }).click();
  await expect(field).not.toHaveValue(first);
  const second = await field.inputValue();
  const mine = page.getByRole("list", { name: "Deine Einladungen" }).getByRole("listitem");
  await expect(mine).toHaveCount(2);

  const guest = await browser.newPage();
  await guest.goto(second);
  await guest.getByLabel("Benutzername").fill("gast-" + account.username);
  await guest.getByLabel("Passwort", { exact: true }).fill(account.password);
  const again = guest.getByLabel("Passwort wiederholen");
  if (await again.count()) await again.fill(account.password);
  await guest.getByRole("button", { name: "Konto anlegen" }).last().click();
  await expect(guest.getByRole("button", { name: "Abmelden" })).toBeVisible();
  await guest.close();

  await office.getByRole("button", { name: "Aktualisieren", exact: true }).click();
  await office.getByText(/^Offene Einladungen/).click();
  await office.locator("li").filter({ hasText: "Erstellt von " + account.username }).getByRole("button", { name: "Zurückziehen" }).click();
  await office.getByLabel("Dein Administratorpasswort").fill(admin.password);
  await office.getByRole("button", { name: "Jetzt zurückziehen" }).click();
  await expect(office.getByText("Erstellt von " + account.username)).toHaveCount(0);
  await office.close();

  await page.reload();
  await page.getByRole("button", { name: "Mein Konto" }).click();
  await expect(mine).toHaveCount(1);
  await expect(mine).toContainText("Benutzt");
});
