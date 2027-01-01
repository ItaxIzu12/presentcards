import type { Page } from "@playwright/test";
import { CARDS, cardOption, expect, seed, signIn, test } from "./sealday";

const kind = (page: Page) => page.getByRole("combobox", { name: "Anlass", exact: true });
const card = (page: Page) => page.locator(".editor-preview article");
const area = (page: Page) => page.locator("nav").getByRole("button", { name: "Anlässe" }).click();

test("Anlass anlegen: Karte und Text passen und wechseln mit dem Anlass", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Lena Beispiel", inDays: 5 }] }));
  await area(page);
  await expect(page).toHaveURL(/#occasions$/);
  await expect(page.getByRole("heading", { name: "Wofür möchtest du eine Karte schreiben?" })).toBeVisible();
  await page.getByRole("button", { name: "Weihnachten" }).click();
  await expect(card(page)).toHaveClass(/\bfir\b/);
  await expect(card(page)).toContainText("Frohe Weihnachten");
  await expect(page.getByLabel("Tag", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Der Link gilt am 25. und 26. Dezember.")).toBeVisible();
  // The date is there before anything is saved.
  await expect(page.getByText(/^\S+, 25\. Dezember \d{4}$/)).toBeVisible();

  await kind(page).selectOption({ label: "Muttertag" });
  await expect(card(page)).toHaveClass(/\bpeony\b/);
  await expect(card(page)).toContainText("Muttertag");
  await expect(card(page)).not.toContainText("Weihnacht");
  await expect(page.getByRole("group", { name: "Kartenmotiv", exact: true }).getByRole("radio")).toHaveCount(3);
  await expect(page.getByText("Das Datum wechselt jedes Jahr.")).toBeVisible();

  await page.getByRole("combobox", { name: "Sprache der Karte" }).selectOption({ label: "Englisch" });
  await expect(card(page)).toContainText("Mother's Day");
  await expect(card(page)).toHaveAttribute("lang", "en");
  await expect(page.getByText("Passt er noch?")).toHaveCount(0);

  await kind(page).selectOption({ label: "Vatertag" });
  await page.getByRole("combobox", { name: "Vatertag in" }).selectOption("ch");
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByRole("status")).toContainText("Anlass gespeichert");
  await expect(page.getByRole("heading", { name: /ist Vatertag$/ })).toBeVisible();
  // First Sunday in June.
  await expect(page.getByText(/^Sonntag, [1-7]\. Juni\.$/)).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: /^Vorschau: Lena Beispiel/ }).click();
  await expect(page.getByRole("dialog")).toContainText("Father's Day");
});

test("Name auf der Karte folgt der Person und lässt sich anpassen", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Lena Beispiel", inDays: 5 }, { name: "Tomasz Muster", inDays: 9, zone: "Asia/Tokyo" }] }));
  await area(page);
  await page.getByRole("button", { name: "Weihnachten" }).click();
  const person = page.getByRole("combobox", { name: "Person", exact: true });
  const name = page.getByLabel("Name auf der Karte");
  const printed = card(page).getByRole("heading");
  await person.selectOption({ label: "Lena Beispiel" });
  await expect(name).toHaveValue("Lena Beispiel");
  await person.selectOption({ label: "Tomasz Muster" });
  await expect(name).toHaveValue("Tomasz Muster");
  await expect(printed).toHaveText("Tomasz Muster");
  // Every keystroke shows, and an emptied field stays empty.
  await name.fill("");
  await expect(name).toHaveValue("");
  await expect(printed).toHaveText("Tomasz Muster");
  for (const [key, shown] of [["P", "P"], ["a", "Pa"], ["p", "Pap"], ["a", "Papa"]]) {
    await name.press(key!);
    await expect(printed).toHaveText(shown!);
  }
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByRole("status")).toContainText("Anlass gespeichert");
  const state = () => page.evaluate(async () => (await fetch("/api/state")).json());
  const saved = (await state()).people.find((p: { name: string }) => p.name === "Tomasz Muster");
  expect([saved.zone, saved.occasions[0].recipient]).toEqual(["Asia/Tokyo", "Papa"]);

  // Opened again the own name is still there, and leaving asks nothing.
  const edit = page.getByRole("button", { name: "Tomasz Muster, Weihnachten bearbeiten" });
  await edit.click();
  await expect(name).toHaveValue("Papa");
  await expect(person.locator("option:checked")).toHaveText("Tomasz Muster");
  await name.fill("Tomasz Muster");
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(edit).toBeVisible();
  expect((await state()).people.find((p: { name: string }) => p.name === "Tomasz Muster").occasions[0].recipient).toBe("");
  await edit.click();
  await expect(name).toHaveValue("Tomasz Muster");
  page.once("dialog", () => { throw Error("Nichts geändert, also keine Rückfrage."); });
  await page.getByRole("button", { name: "Abbrechen" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Anlässe" })).toBeVisible();
});

test("Eine Karte für eine Familie, ganz ohne Geburtstagskontakt", async ({ page }) => {
  await signIn(page, seed());
  await area(page);
  await page.getByRole("button", { name: "Weihnachten" }).click();
  // Nobody is saved, so there is nothing to choose.
  await expect(page.getByRole("radio", { name: /Gespeicherte Person/ })).toHaveCount(0);
  const save = page.getByRole("button", { name: "Speichern" });
  await expect(save).toBeDisabled();
  const name = page.getByLabel("Name auf der Karte");
  await name.pressSequentially("Familie Müller");
  await expect(card(page).getByRole("heading")).toHaveText("Familie Müller");
  const zone = page.getByRole("combobox", { name: "Zeitzone des Empfängers" });
  await expect(zone).toHaveValue("Europe/Berlin");
  await zone.fill("");
  await expect(save).toBeDisabled();
  await zone.fill("Tokyo");
  await page.getByRole("option", { name: /Tokyo/ }).click();
  await save.click();
  await expect(page.getByRole("status")).toContainText("Anlass gespeichert");
  const state = await page.evaluate(async () => (await fetch("/api/state")).json());
  expect([state.people.length, state.occasions.length, state.occasions[0].zone]).toEqual([0, 1, "Asia/Tokyo"]);

  await page.getByRole("button", { name: "Familie Müller, Weihnachten bearbeiten" }).click();
  await expect(name).toHaveValue("Familie Müller");
  await expect(zone).toHaveValue("Asia/Tokyo");
  // Nothing changed: an unexpected question would be dismissed and keep the form open.
  await page.getByRole("button", { name: "Abbrechen" }).click();

  // Overview, search and calendar know it as well.
  await page.getByRole("button", { name: "Übersicht" }).click();
  await expect(page.getByRole("main")).toContainText("Familie Müller");
  await page.getByLabel("Person suchen").fill("müller");
  await expect(page.getByRole("heading", { name: "1 Treffer" })).toBeVisible();
  await page.getByRole("button", { name: "Familie Müller, Weihnachten bearbeiten" }).click();
  await expect(name).toHaveValue("Familie Müller");
  await page.getByRole("button", { name: "Abbrechen" }).click();
  await area(page);
  await page.getByRole("button", { name: /^Vorschau: Familie Müller/ }).click();
  page.once("dialog", (d) => d.accept());
  await cardOption(page, "Löschen");
  await expect(page.getByRole("status")).toContainText("Anlass gelöscht");
});

test("Person oder anderer Empfänger: genau eines von beiden", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Lena Beispiel", inDays: 5, zone: "Asia/Tokyo",
    occasions: [{ kind: "wedding", inDays: 20, recipient: "Lena & Tom" }] }] }));
  await area(page);
  const edit = page.getByRole("button", { name: /Hochzeitstag bearbeiten/ });
  await edit.click();
  const saved = page.getByRole("radio", { name: /Gespeicherte Person/ });
  const other = page.getByRole("radio", { name: /Individueller Empfänger/ });
  const name = page.getByLabel("Name auf der Karte");
  const zone = page.getByRole("combobox", { name: "Zeitzone des Empfängers" });
  await expect(saved).toBeChecked();
  await expect(zone).toHaveCount(0);
  await expect(page.getByText("Zeitzone: Tokyo.")).toBeVisible();
  // A name made up for this card and its time zone come along.
  await other.check();
  await expect(name).toHaveValue("Lena & Tom");
  await expect(zone).toHaveValue("Asia/Tokyo");
  await expect(page.getByRole("combobox", { name: "Person", exact: true })).toHaveCount(0);
  await name.fill("Familie Beispiel");
  // Back and forth keeps what was entered on each side.
  await saved.check();
  await expect(name).toHaveValue("Lena & Tom");
  await other.check();
  await expect(name).toHaveValue("Familie Beispiel");
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByRole("status")).toContainText("Anlass gespeichert");
  const state = await page.evaluate(async () => (await fetch("/api/state")).json());
  expect([state.people[0].occasions.length, state.people[0].name, state.people[0].zone, state.occasions[0].recipient])
    .toEqual([0, "Lena Beispiel", "Asia/Tokyo", "Familie Beispiel"]);

  // And back to the person: the person's name again, no time zone of its own.
  await edit.click();
  await expect(other).toBeChecked();
  await saved.check();
  await expect(name).toHaveValue("Lena Beispiel");
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByRole("button", { name: "Lena Beispiel, Hochzeitstag bearbeiten" })).toBeVisible();
});

test("Karte und Erinnerungslink eines Empfängers ohne Person", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const account = seed({ occasions: [{ kind: "nameday", recipient: "Team", zone: "Europe/Berlin", message: "Schön, dass es euch gibt." }] });
  await signIn(page, account);
  await page.goto("about:blank");
  await page.goto("/#occasion/" + account.occasions[0].slice(1).split(".")[0]);
  await expect(page.getByRole("dialog")).toContainText("Team");
  await page.goto(CARDS + "/#c/" + account.occasions[0]);
  await page.getByRole("button", { name: /öffnen/i }).click();
  await expect(page.getByRole("heading", { name: "Team" })).toBeVisible();
  await expect(page.getByText("Schön, dass es euch gibt.")).toBeVisible();
});

test("Eine Familie wird mit „ihr“ angesprochen, eine Person mit „du“", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Lena Beispiel", inDays: 5 }] }));
  await area(page);
  await page.getByRole("button", { name: "Weihnachten" }).click();
  const [du, ihr] = [/Eine Person \(du\)/, /Mehrere \(ihr\)/].map((name) => page.getByRole("radio", { name }));
  const message = page.getByLabel("Nachricht", { exact: true });
  await expect(du!).toBeChecked();
  await expect(message).toHaveValue(/\b(du|dir|dich)\b/i);
  await page.getByRole("radio", { name: /Individueller Empfänger/ }).check();
  await page.getByLabel("Name auf der Karte").fill("Familie Müller");
  await expect(ihr!).toBeChecked();
  await expect(message).toHaveValue(/\beuch\b/);
  await expect(message).not.toHaveValue(/\b(du|dir|dich)\b/);
  // Templates follow, and the empty card has its own standard text.
  await page.getByText("Textvorlagen", { exact: true }).click();
  await expect(page.locator(".variant-text").first()).toContainText("euch");
  await message.fill("");
  await expect(card(page)).toContainText("Ich wünsche euch schöne Feiertage");
  await du!.check();
  await expect(card(page)).toContainText(/\bdir?\b/);
  // Words of one's own are never replaced without asking.
  await message.fill("Bis morgen beim Karpfen.");
  await ihr!.check();
  await expect(page.getByRole("alert")).toContainText("Eine Person");
  await page.getByRole("button", { name: "Eigenen Text behalten" }).click();
  await expect(message).toHaveValue("Bis morgen beim Karpfen.");
  // English has one word for both.
  await page.getByRole("combobox", { name: "Sprache der Karte" }).selectOption({ label: "Englisch" });
  await expect(ihr!).toHaveCount(0);
  await page.getByRole("combobox", { name: "Sprache der Karte" }).selectOption({ label: "Deutsch" });
  await message.fill("");
  await page.getByLabel("Überschrift").fill("");
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByRole("status")).toContainText("Anlass gespeichert");
  const saved = await page.evaluate(async () => (await (await fetch("/api/state")).json()).occasions[0]);
  expect([saved.plural, saved.message]).toEqual([true, ""]);
});

test("Die Anrede folgt dem Namen, bis man selbst wählt", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Lena Beispiel", inDays: 5 }] }));
  await area(page);
  await page.getByRole("button", { name: "Weihnachten" }).click();
  const name = page.getByLabel("Name auf der Karte");
  const message = page.getByLabel("Nachricht", { exact: true });
  const du = page.getByRole("radio", { name: /Eine Person \(du\)/ });
  const ihr = page.getByRole("radio", { name: /Mehrere \(ihr\)/ });
  // The name on the card of a saved person counts as well.
  await name.fill("Lena & Tom");
  await expect(ihr).toBeChecked();
  await expect(message).toHaveValue(/\beuch\b/);
  await page.getByRole("radio", { name: /Individueller Empfänger/ }).check();
  for (const one of ["", "Oma Erika", "Tom", "Anne-Marie von Bergen", "Die Chefin", "Undine", "Dr. Teamer", "Müller, Anna", "Paul Kinder", "Anna (Verein)"]) {
    await name.fill(one);
    await expect(du, one).toBeChecked();
  }
  await expect(message).toHaveValue(/\b(du|dir|dich)\b/i);
  for (const several of ["Lena und Tom", "Anna, Ben, Tom", "Mia+Jo", "Familie Müller", "Unser Team", "Die Müllers", "Liebe Nachbarn"]) {
    await name.fill(several);
    await expect(ihr, several).toBeChecked();
  }
  // Own words stay, and typing a name asks nothing.
  await message.fill("Bis morgen beim Karpfen.");
  await name.fill("Oma Erika");
  await expect(du).toBeChecked();
  await expect(message).toHaveValue("Bis morgen beim Karpfen.");
  await expect(page.getByRole("alert")).toHaveCount(0);
  // A choice of one's own outlives another name and the next visit.
  await ihr.check();
  await page.getByRole("button", { name: "Eigenen Text behalten" }).click();
  await name.fill("Oma Erna");
  await expect(ihr).toBeChecked();
  await page.getByRole("button", { name: "Speichern" }).click();
  await page.getByRole("button", { name: "Oma Erna, Weihnachten bearbeiten" }).click();
  await expect(ihr).toBeChecked();
  await name.fill("Oma Erika");
  await expect(ihr).toBeChecked();
});

/** The three choices about who speaks to whom, and what the card says. */
function voice(page: Page) {
  const radio = (name: string) => page.getByRole("radio", { name, exact: true });
  return {
    radio,
    message: page.getByLabel("Nachricht", { exact: true }),
    headline: page.getByLabel("Überschrift"),
    question: page.getByRole("alert"),
  };
}

test("Anrede und Absender lassen sich frei kombinieren, auch formell", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Lena Beispiel", inDays: 5 }] }));
  await area(page);
  await page.getByRole("button", { name: "Weihnachten" }).click();
  const { radio, message, headline } = voice(page);
  await expect(radio("Eine Person (ich)")).toBeChecked();
  for (const [address, writer, title, standard] of [
    ["Eine Person (du)", "Mehrere (wir)", "Frohe Weihnachten von uns allen", "Wir wünschen dir schöne Feiertage"],
    ["Eine Person (du)", "Eine Person (ich)", "Frohe Weihnachten", "Ich wünsche dir schöne Feiertage"],
    ["Mehrere (ihr)", "Eine Person (ich)", "Frohe Weihnachten, ihr Lieben", "Ich wünsche euch schöne Feiertage"],
    ["Mehrere (ihr)", "Mehrere (wir)", "Frohe Weihnachten von uns allen", "Wir wünschen euch schöne Feiertage"],
    ["Formell (Sie)", "Eine Person (ich)", "Frohe Weihnachten und ein gutes neues Jahr", "Ich wünsche Ihnen schöne Feiertage"],
    ["Formell (Sie)", "Mehrere (wir)", "Frohe Weihnachten und ein gutes neues Jahr", "Wir wünschen Ihnen schöne Feiertage"],
  ] as const) {
    await radio(address).check();
    await radio(writer).check();
    await expect(headline).toHaveValue(title);
    // Field, card and library agree.
    const template = await message.inputValue();
    await expect(card(page)).toContainText(template);
    await expect(page.locator(".variant-text").first()).toHaveText(template);
    // The standard text of an empty card has the same form.
    await headline.fill("");
    await message.fill("");
    await expect(card(page)).toContainText(standard);
    await headline.fill(title);
    await message.fill(template);
    await expect(card(page)).toContainText(template);
  }
  await headline.fill("");
  await message.fill("");
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByRole("status")).toContainText("Anlass gespeichert");
  await page.getByRole("button", { name: "Lena Beispiel, Weihnachten bearbeiten" }).click();
  await expect(radio("Formell (Sie)")).toBeChecked();
  await expect(radio("Mehrere (wir)")).toBeChecked();
  // The name does not talk it out of "Sie".
  await page.getByLabel("Name auf der Karte").fill("Familie Müller");
  await expect(radio("Formell (Sie)")).toBeChecked();
  await expect(card(page)).toContainText("Wir wünschen Ihnen schöne Feiertage");
});

test("Aus mehreren Unterschriften wird „wir“, bis man selbst wählt", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Lena Beispiel", inDays: 5 }] }));
  await area(page);
  await page.getByRole("button", { name: "Weihnachten" }).click();
  const { radio, message, question } = voice(page);
  const [ich, wir] = [radio("Eine Person (ich)"), radio("Mehrere (wir)")];
  await page.getByRole("button", { name: "Absender hinzufügen" }).click();
  await page.getByRole("textbox", { name: "Absender", exact: true }).fill("Anna");
  await expect(ich).toBeChecked();
  await page.getByRole("button", { name: "Weiteren Absender hinzufügen" }).click();
  await expect(ich).toBeChecked();
  await page.getByRole("textbox", { name: "Absender 2", exact: true }).fill("Ben");
  await expect(wir).toBeChecked();
  await expect(message).toHaveValue(/\b(wir|uns)\b/i);
  await page.getByRole("button", { name: "Ben entfernen" }).click();
  await expect(ich).toBeChecked();
  await expect(message).toHaveValue(/\bich\b/i);
  // One signature can stand for several people.
  await page.getByRole("textbox", { name: "Absender", exact: true }).fill("Familie Beispiel");
  await expect(wir).toBeChecked();
  // Own words stay without a question while typing, and with one after a choice.
  await message.fill("Bis morgen beim Karpfen.");
  await page.getByRole("textbox", { name: "Absender", exact: true }).fill("Anna");
  await expect(ich).toBeChecked();
  await expect(question).toHaveCount(0);
  await wir.check();
  await expect(question).toContainText("Eine Person (ich)");
  await page.getByRole("button", { name: "Eigenen Text behalten" }).click();
  await page.getByRole("textbox", { name: "Absender", exact: true }).fill("Anna B.");
  await expect(wir).toBeChecked();
  await expect(message).toHaveValue("Bis morgen beim Karpfen.");
});

test("Hochzeit und Hochzeitstag: an das Paar oder an eine Person", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Lena Beispiel", inDays: 5 }] }));
  await area(page);
  await page.getByRole("button", { name: "Hochzeit", exact: true }).click();
  const { radio, message, headline } = voice(page);
  const name = page.getByLabel("Name auf der Karte");
  await expect(radio("Eine Person (du)")).toBeChecked();
  await expect(message).toHaveValue(/\bdich\b/);
  await name.fill("Lena & Tom");
  await expect(radio("Das Paar (ihr)")).toBeChecked();
  await expect(message).toHaveValue(/\beuch\b/);
  await kind(page).selectOption({ label: "Hochzeitstag" });
  await expect(message).toHaveValue(/\beuch\b/);
  await radio("Formell (Sie)").check();
  await expect(message).toHaveValue(/\bIhnen\b/);
  // English knows no formal "you", but a couple is still two people.
  await page.getByRole("combobox", { name: "Sprache der Karte" }).selectOption({ label: "Englisch" });
  await expect(radio("Formell (Sie)")).toHaveCount(0);
  await radio("Eine Person").check();
  await radio("Mehrere (we)").check();
  await expect(headline).toHaveValue("Happy wedding anniversary from us");
  await radio("Das Paar").check();
  await expect(headline).toHaveValue("Happy wedding anniversary from us");
  await expect(message).toHaveValue(/\byou both\b/);
});

test("Eine Vorlage bleibt beim Wechsel der Anrede bei ihrem Thema", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Lena Beispiel", inDays: 5 }] }));
  await area(page);
  await page.getByRole("button", { name: "Eigener Anlass" }).click();
  const { radio, headline, message } = voice(page);
  await page.getByText("Textvorlagen", { exact: true }).click();
  await page.getByRole("combobox", { name: "Thema" }).selectOption({ label: "Beileid" });
  await page.getByRole("button", { name: "Variante 1 übernehmen" }).click();
  await radio("Mehrere (wir)").check();
  await expect(headline).toHaveValue("Unser herzliches Beileid");
  await expect(message).toHaveValue(/\bdir\b/);
  await radio("Mehrere (ihr)").check();
  await expect(headline).toHaveValue("Unser herzliches Beileid");
  await expect(message).toHaveValue(/\beuch\b/);
  await radio("Eine Person (du)").check();
  await radio("Eine Person (ich)").check();
  await expect(headline).toHaveValue("Mein herzliches Beileid");
  // Nothing like it for several recipients: the text can come back.
  await page.getByRole("combobox", { name: "Thema" }).selectOption({ label: "Gute Besserung" });
  await page.getByRole("button", { name: "Variante 1 übernehmen" }).click();
  await radio("Mehrere (ihr)").check();
  await expect(headline).toHaveValue("Ich denke an euch");
  await page.getByRole("button", { name: "Vorigen Text wiederherstellen" }).click();
  await expect(headline).toHaveValue("Gute Besserung");
});

test("Die Kartenseite zeigt den Standardtext in der gewählten Anrede", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const account = seed({ occasions: [
    { kind: "nameday", recipient: "Frau Beispiel", zone: "Europe/Berlin", formal: true, we: true },
    { kind: "marriage", recipient: "Lena & Tom", zone: "Europe/Berlin", plural: true },
    { kind: "marriage", recipient: "Lena", zone: "Europe/Berlin", we: true },
  ] });
  for (const [i, text] of [
    "Wir denken heute an Sie und wünschen Ihnen einen schönen Tag.",
    "Alles Liebe und ganz viel Glück für eure gemeinsame Zukunft. Ich freue mich mit euch.",
    "Alles Liebe und ganz viel Glück für eure gemeinsame Zukunft. Wir freuen uns mit dir.",
  ].entries()) {
    await page.goto("about:blank");
    await page.goto(CARDS + "/#c/" + account.occasions[i]);
    await page.getByRole("button", { name: /öffnen/i }).click();
    await expect(page.getByText(text)).toBeVisible();
  }
});

test("Eigener Text bleibt, bis man sich entscheidet", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Lena Beispiel", inDays: 5, occasions: [{ kind: "wedding", inDays: 20 }] }] }));
  await area(page);
  await page.getByRole("button", { name: "Lena Beispiel, Hochzeitstag bearbeiten" }).click();
  const message = page.getByLabel("Nachricht", { exact: true });
  await message.fill("Das habe ich selbst geschrieben.");
  await kind(page).selectOption({ label: "Hochzeit" });
  const question = page.getByRole("alert");
  await expect(question).toContainText("als „Hochzeitstag“ ausgewählt war");
  await expect(message).toHaveValue("Das habe ich selbst geschrieben.");
  // The design follows, it is not the person's own work.
  await expect(card(page)).toHaveClass(/\bwreath\b/);
  await page.getByRole("button", { name: "Eigenen Text behalten" }).click();
  await expect(question).toHaveCount(0);
  await expect(message).toHaveValue("Das habe ich selbst geschrieben.");

  await kind(page).selectOption({ label: "Namenstag" });
  await page.getByRole("button", { name: "Passende Vorlage einsetzen" }).click();
  await expect(card(page)).toContainText("Namenstag");
  await page.getByRole("button", { name: "Vorigen Text wiederherstellen" }).click();
  await expect(message).toHaveValue("Das habe ich selbst geschrieben.");

  // Leaving with unsaved changes asks first.
  page.once("dialog", (d) => d.dismiss());
  await page.getByRole("button", { name: "Abbrechen" }).click();
  await expect(message).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Abbrechen" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Anlässe" })).toBeVisible();
});

test("Eigener Anlass: Bezeichnung, einmaliges Datum, Textvorlage, Löschen", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Lena Beispiel", inDays: 5 }] }));
  await area(page);
  await page.getByRole("button", { name: "Eigener Anlass" }).click();
  const save = page.getByRole("button", { name: "Speichern" });
  await expect(save).toBeDisabled();
  await page.getByLabel("Bezeichnung").fill("Umzug nach Wien");
  await page.getByRole("combobox", { name: "Wie oft" }).selectOption({ label: "Einmal" });
  await page.getByRole("combobox", { name: "Jahr" }).selectOption(String(new Date().getFullYear() + 1));
  await page.getByRole("combobox", { name: "Tag" }).selectOption("31");
  await page.getByRole("combobox", { name: "Monat" }).selectOption({ label: "Februar" });
  // No 31st in February: the day is asked for again.
  await expect(save).toHaveAccessibleDescription("Es fehlt noch: Datum.");
  await page.getByRole("combobox", { name: "Tag" }).selectOption("28");
  await page.getByText("Textvorlagen", { exact: true }).click();
  await page.getByRole("combobox", { name: "Thema" }).selectOption({ label: "Beileid" });
  await page.getByRole("button", { name: "Variante 1 übernehmen" }).click();
  await save.click();
  await expect(page.getByRole("status")).toContainText("Anlass gespeichert");
  await expect(page.getByRole("heading", { name: /Umzug nach Wien/ })).toBeVisible();

  await page.getByRole("button", { name: /^Vorschau: Lena/ }).click();
  await expect(page.getByRole("dialog").locator("article")).not.toContainText("Umzug nach Wien");
  page.once("dialog", (d) => d.accept());
  await cardOption(page, "Löschen");
  await expect(page.getByRole("status")).toContainText("Anlass gelöscht");
  await expect(page.getByRole("heading", { name: /Wofür/ })).toBeVisible();
});

test("Der Bereich ordnet nach Ereignis, filtert und trennt Vergangenes ab", async ({ page }) => {
  const account = seed({ people: [
    { name: "Mira Beispiel", inDays: 40, occasions: [{ kind: "nameday" }, { kind: "milestone", label: "Meisterprüfung", inDays: -9 }] },
    { name: "Tomasz Muster", inDays: 50, occasions: [{ kind: "nameday" }, { kind: "wedding", inDays: 3 }] },
  ] });
  await signIn(page, account);
  await area(page);
  const lead = page.getByRole("group", { name: "Heute ist Namenstag" });
  await expect(lead.getByRole("button", { name: /^Karte teilen/ })).toHaveCount(2);
  await expect(page.getByRole("group", { name: "Hochzeitstag" })).toContainText("in 3 Tagen");
  await expect(page.getByText("Meisterprüfung")).toBeHidden();
  await page.getByText("Vergangen").click();
  await expect(page.getByText("Meisterprüfung")).toBeVisible();
  await page.getByRole("button", { name: "Liebe & Partnerschaft" }).click();
  await expect(lead).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "In 3 Tagen ist Hochzeitstag" })).toBeVisible();
});

test("Übersicht fasst Anlässe zusammen, Suche und Kalender finden sie", async ({ page }) => {
  await signIn(page, seed({ people: [
    { name: "Mira Beispiel", occasions: [{ kind: "wedding" }] },
    { name: "Tomasz Muster", inDays: 40, occasions: [{ kind: "custom", label: "Umzug nach Wien", inDays: 60 }] },
  ] }));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Heute hat Mira Beispiel Geburtstag");
  // Today's occasion right below, the later one in the same list as the birthdays.
  const today = page.getByRole("group", { name: "Hochzeitstag" });
  await expect(today.getByRole("button", { name: "Karte teilen: Mira Beispiel" })).toBeVisible();
  await expect(page.locator(".people-feed .entry h3")).toHaveText(["Tomasz Muster", "Tomasz Muster"]);
  await expect(page.locator(".people-feed .entry").nth(1)).toContainText("Umzug nach Wien");
  await page.getByLabel("Person suchen").fill("umzug");
  await expect(page.getByRole("heading", { name: "1 Treffer" })).toBeVisible();
  await page.getByLabel("Person suchen").fill("");
  await page.getByRole("button", { name: "Kalender" }).click();
  await expect(page.getByRole("button", { name: /Mira Beispiel und Mira Beispiel, Hochzeitstag/ })).toBeVisible();
  await page.getByRole("button", { name: "Mira Beispiel, Hochzeitstag bearbeiten" }).click();
  await expect(kind(page)).toHaveValue("wedding");
  await page.getByRole("button", { name: "Abbrechen" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Kalender" })).toBeVisible();
  await page.getByRole("button", { name: "Übersicht" }).click();
  await today.getByRole("button", { name: /Hochzeitstag/ }).first().click();
  await expect(page.getByRole("dialog")).toContainText("Mira Beispiel");
  await expect(page).toHaveURL(/#occasions$/);
});

test("Eine Benachrichtigung öffnet die Karte des Anlasses", async ({ page }) => {
  const account = seed({ people: [{ name: "Mira Beispiel", occasions: [{ kind: "nameday" }] }] });
  const id = account.people[0].occasions[0].slice(1).split(".")[0];
  await signIn(page, account);
  await page.goto("about:blank");
  await page.goto("/#occasion/" + id);
  await expect(page.getByRole("dialog")).toContainText("Namenstag");
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Anlässe" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("Der Geburtstagseditor kennt nur Geburtstage", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Lena Beispiel", occasions: [{ kind: "wedding" }] }] }));
  await page.getByRole("button", { name: "Gruß schreiben: Lena Beispiel" }).click();
  await page.getByText("Textvorlagen", { exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Thema" })).toHaveCount(0);
  // The person's own occasions are listed in a section of their own. Everything else is about the birthday.
  const sections = page.locator("form.editor details").filter({ hasNot: page.locator(".own-occasions") });
  await expect(sections.filter({ hasText: "Textvorlagen" }).first()).toBeVisible();
  for (const text of await sections.allTextContents()) expect(text).not.toMatch(/Hochzeit|Weihnacht|Neujahr/);
  await expect(page.locator(".editor-preview")).not.toContainText(/Hochzeit|Weihnacht|Neujahr/);
});

test("Empfänger öffnet eine englische Hochzeitskarte ohne Geburtstagstexte", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const account = seed({ people: [{ name: "Lena Beispiel", inDays: 90, occasions: [
    { kind: "marriage", inDays: -3, language: "en", recipient: "Lena & Tom", message: "So glad I could be there." },
  ] }] });
  await page.goto(CARDS + "/#c/" + account.people[0].occasions[0]);
  await expect(page.getByText("A wedding card for")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.getByRole("button", { name: "Open your card" }).click();
  await expect(page.getByRole("heading", { name: "Lena & Tom" })).toBeVisible();
  await expect(page.getByText("So glad I could be there.")).toBeVisible();
  await expect(page.getByText("On your wedding day")).toBeVisible();
  await expect(page.locator("body")).not.toContainText(/Geburtstag|birthday|Lena Beispiel/i);
  await expect(page.getByRole("button", { name: /Sealday auch nutzen/ })).toHaveCount(0);
});

test("Ein erneuerter Link macht den alten ungültig", async ({ page, allowed }) => {
  allowed.push(/^404 \/api\/card$/);
  const account = seed({ people: [{ name: "Mira Beispiel", occasions: [{ kind: "nameday" }] }] });
  await signIn(page, account);
  await area(page);
  await page.getByRole("button", { name: /^Vorschau: Mira/ }).click();
  page.once("dialog", (d) => d.accept());
  await cardOption(page, "Link erneuern");
  await expect(page.getByRole("status")).toContainText("Der alte Link ist ungültig");
  await page.goto(CARDS + "/#c/" + account.people[0].occasions[0]);
  await expect(page.getByRole("alert")).toContainText("gerade nicht verfügbar");
});

test("Heiligabend, Weihnachten und Silvester: eigene Karten, Texte und Gültigkeit", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Lena Beispiel", inDays: 5 }] }));
  await area(page);
  await expect(page.getByRole("button", { name: "Neujahr", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Silvester und Jahreswechsel" }).click();
  await expect(card(page)).toHaveClass(/\bsparkler\b/);
  await expect(card(page)).toContainText("Guten Rutsch");
  await expect(page.getByText(/am 31\. Dezember und bis 01:00 Uhr am Neujahrstag/)).toBeVisible();
  await expect(kind(page).locator("option", { hasText: /^Neujahr$/ })).toHaveCount(0);
  await page.getByText("Textvorlagen", { exact: true }).click();
  await expect(page.locator(".occasion-editor")).toContainText("Neues Jahr");
  await kind(page).selectOption({ label: "Weihnachten" });
  await expect(card(page)).toHaveClass(/\bfir\b/);
  await expect(card(page)).not.toContainText("Rutsch");
  await expect(page.getByText("Der Link gilt am 25. und 26. Dezember.")).toBeVisible();
  await kind(page).selectOption({ label: "Heiligabend" });
  await expect(card(page)).toHaveClass(/\bcandlelight\b/);
  await expect(card(page)).toContainText("Heiligabend");
  await expect(page.getByText("Der Link gilt nur am 24. Dezember.")).toBeVisible();
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByRole("heading", { name: /Heiligabend$/ })).toBeVisible();
});

test("Eine Neujahrskarte bleibt und lässt sich umstellen", async ({ page }) => {
  await signIn(page, seed({ people: [{ name: "Lena Beispiel", inDays: 5,
    occasions: [{ kind: "newyear", theme: "firstlight", headline: "Auf uns", message: "Bis bald am See." }] }] }));
  await area(page);
  await expect(page.getByRole("button", { name: /Noch eine Karte/ })).toHaveCount(0);
  const saved = async () => page.evaluate(async () => (await (await fetch("/api/state")).json()).people[0].occasions[0]);
  const before = await saved();
  const edit = page.getByRole("button", { name: /^Lena Beispiel, .* bearbeiten$/ });
  await edit.click();
  await expect(kind(page).locator("option:checked")).toHaveText("Neujahr");
  await expect(page.getByText(/Neujahr gehört jetzt zu/)).toBeVisible();
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByRole("status")).toContainText("Anlass gespeichert");
  expect((await saved()).link).toBe(before.link);
  await edit.click();
  await page.getByRole("button", { name: "Auf Silvester und Jahreswechsel umstellen" }).click();
  await expect(page.getByText(/bisherige Kartenlink ungültig/)).toBeVisible();
  await expect(card(page)).toContainText("Bis bald am See.");
  await expect(card(page)).toHaveClass(/\bfirstlight\b/);
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByRole("heading", { name: /Silvester/ })).toBeVisible();
  const after = await saved();
  expect([after.kind, after.message, after.theme]).toEqual(["silvester", "Bis bald am See.", "firstlight"]);
  expect(after.link).not.toBe(before.link);
});

// The dates are invented in the answer of the server, the clock in the browser.
for (const [zone, end, place] of [["Europe/Berlin", "2027-01-01T01:00:00+01:00", ""], ["Asia/Tokyo", "2027-01-01T01:00:00+09:00", " (Ortszeit Tokyo)"]])
  test("Silvester gilt bis 01:00 Uhr am Neujahrstag: " + zone, async ({ page }) => {
    const start = end!.replace("2027-01-01T01", "2026-12-31T00");
    await page.route("**/api/state", async (route) => {
      const response = await route.fetch();
      const json = await response.json();
      Object.assign(json.people[0], { zone });
      Object.assign(json.people[0].occasions[0], { year: 2026, on: "2026-12-31", start, expires: end, past: false });
      await route.fulfill({ json });
    });
    const at = async (time: string) => {
      await page.clock.setFixedTime(new Date(Date.parse(end!) + Date.parse("1970-01-01T" + time + "Z") - 3600000));
      await page.reload();
      await area(page);
    };
    await signIn(page, seed({ people: [{ name: "Lena Beispiel", inDays: 40, zone, occasions: [{ kind: "silvester" }] }] }));
    const lead = page.getByRole("group", { name: /Silvester/ });
    await page.clock.setFixedTime(new Date(Date.parse(start) - 3600000));
    await page.reload();
    await area(page);
    await expect(lead).toContainText("Morgen ist Silvester");
    await expect(lead).toContainText("Donnerstag, 31. Dezember. Der Kartenlink gilt bis 1. Januar, 01:00\u00a0Uhr" + place + ".");
    await expect(lead.getByRole("button", { name: /^Karte teilen/ })).toHaveCount(0);
    await at("00:59:59");
    await expect(lead).toContainText("Silvester, noch bis 01:00\u00a0Uhr");
    await expect(lead.getByRole("button", { name: /^Karte teilen/ })).toHaveCount(1);
    await at("01:00:00");
    await expect(lead.getByRole("button", { name: /^Karte teilen/ })).toHaveCount(0);
  });

test("Die Erinnerung an einen Feiertag führt zu allen seinen Karten", async ({ page }) => {
  const names = ["Anna", "Ben", "Cem", "Dana", "Elif", "Finn"];
  await signIn(page, seed({ people: [
    { name: "Mira Beispiel", inDays: 40, occasions: [{ kind: "nameday" }] },
    ...names.map((name) => ({ name, inDays: 50, occasions: [{ kind: "christmas" }] })),
  ] }));
  // What sw.js opens on a tap.
  await page.goto("about:blank");
  await page.goto("/#occasions/christmas");
  await expect(page.getByRole("heading", { name: /Weihnachten/ })).toBeFocused();
  await expect(page.getByRole("heading", { name: /Weihnachten/ })).toBeInViewport();
  const group = page.getByRole("group", { name: /Weihnachten/ });
  for (const name of names) await expect(group.getByRole("heading", { name })).toBeVisible();
  await expect(group.getByRole("heading", { name: "Mira Beispiel" })).toHaveCount(0);
  // An unknown one still opens the area.
  await page.goto("about:blank");
  await page.goto("/#occasions/ostern");
  await expect(page.getByRole("heading", { level: 1, name: "Anlässe" })).toBeVisible();
});
