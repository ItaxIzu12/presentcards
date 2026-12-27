// Runs web/public/sw.js in plain Node with simulated browser objects.
// This checks Sealday's own logic, not how a real browser or phone behaves.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const source = readFileSync(
  new URL("../web/public/sw.js", import.meta.url),
  "utf8",
);
const NOW = Date.UTC(2027, 2, 15, 6);
const receipt = "7." + "a".repeat(32);

async function push(text, { showFails = false, offline = false } = {}) {
  const handlers = {};
  const shown = [];
  const sent = [];
  class FakeDate extends Date {
    static now() {
      return NOW;
    }
  }
  vm.runInNewContext(source, {
    Date: FakeDate,
    clients: { claim() {}, openWindow() {} },
    fetch: async (url, options) => {
      sent.push({ url, ...options });
      if (offline) throw new TypeError("offline");
    },
    self: {
      addEventListener: (name, handler) => (handlers[name] = handler),
      skipWaiting() {},
      registration: {
        showNotification: async (title, options) => {
          if (showFails) throw new TypeError("not allowed");
          shown.push({ title, ...options });
        },
      },
    },
  });
  let waiting;
  handlers.push({
    data: text === null ? null : { text: () => text },
    waitUntil: (promise) => (waiting = promise),
  });
  await Promise.resolve(waiting).catch(() => {});
  return { shown, sent };
}
const payload = (extra) =>
  JSON.stringify({ id: "3", y: 2027, k: "local", r: receipt, ...extra });

test("valid reminder is shown and then confirmed", async () => {
  const { shown, sent } = await push(payload({ x: NOW / 1000 + 60, name: "Lena" }));
  assert.equal(shown.length, 1);
  assert.match(shown[0].body, /^Lena hat heute Geburtstag/);
  assert.equal(shown[0].tag, "sealday-3-2027-local");
  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, "/api/push-receipt");
  assert.equal(sent[0].credentials, "omit");
  assert.deepEqual(JSON.parse(sent[0].body), { r: receipt });
});

test("reminder after the card expired is neither shown nor confirmed", async () => {
  for (const x of [NOW / 1000, NOW / 1000 - 1, 1]) {
    const { shown, sent } = await push(payload({ x }));
    assert.deepEqual([shown.length, sent.length], [0, 0]);
  }
});

test("occasions have neutral texts and their own tag", async () => {
  const text = async (extra) => (await push(payload({ o: "9", ...extra }))).shown[0];
  assert.equal((await text({ name: "Lena", w: "wedding" })).body, "Heute ist der Hochzeitstag von Lena. Die Karte ist bereit.");
  assert.equal((await text({ name: "Lena", w: "nameday" })).body, "Heute ist der Namenstag von Lena. Die Karte ist bereit.");
  assert.equal((await text({ name: "Lena", w: "custom", l: "Todestag von Opa" })).body, "Heute bei Lena: Todestag von Opa");
  for (const hidden of [{}, { w: "wedding" }, { l: "Todestag von Opa" }, { name: "Lena", w: "later" }])
    assert.equal((await text(hidden)).body, "Heute ist ein Anlass aus deiner Liste.");
  const { tag, data } = await text({});
  assert.deepEqual([tag, data], ["sealday-o9-2027-local", "o9"]);
});

test("an occasion without a person names its recipient and opens its card", async () => {
  const { body, data } = (await push(payload({ id: "0", o: "9", w: "custom", l: "Sommerfest", name: "Familie Müller" }))).shown[0];
  assert.deepEqual([body, data], ["Heute bei Familie Müller: Sommerfest", "o9"]);
  assert.equal((await push(payload({ id: "0", o: "9", w: "custom" }))).shown[0].body, "Heute ist ein Anlass aus deiner Liste.");
});

test("each occasion has its own title, holidays share one notification", async () => {
  const show = async (extra) => (await push(payload({ o: "9", ...extra }))).shown[0];
  assert.equal((await show({ w: "wedding", name: "Lena" })).title, "Hochzeitstag");
  assert.equal((await show({ w: "mothersday" })).title, "Muttertag");
  assert.doesNotMatch((await show({ w: "marriage", name: "Lena" })).body, /Geburtstag/);
  const [first, second] = [await show({ w: "christmas", g: 1 }), await show({ o: "10", w: "christmas", g: 1 })];
  assert.deepEqual([first.title, first.tag, first.data], ["Weihnachten", "sealday-christmas-2027-local", "occasions/christmas"]);
  assert.match(first.body, /^Heute ist Weihnachten\./);
  assert.equal(first.tag, second.tag);
  assert.equal((await show({ w: "constructor", g: 1 })).title, "Sealday");
  // As the server sends it now: once for all cards.
  const group = { k: "holiday", g: 1 };
  const father = await show({ ...group, w: "fathersday", h: "fathersday-at", n: 3 });
  assert.deepEqual([father.tag, father.data, father.body],
    ["sealday-fathersday-at-2027-holiday", "occasions/fathersday-at", "Heute ist Vatertag. Deine Karten sind bereit."]);
  assert.match((await show({ ...group, w: "mothersday", h: "mothersday", n: 1, name: "Mama" })).body, /Karte für Mama/);
  assert.equal((await show({ ...group, w: "christmas", h: "//evil", n: 2 })).data, "occasions/christmas");
  const titles = [];
  for (const w of ["holyeve", "christmas", "silvester", "newyear"]) titles.push((await show({ w, g: 1 })).title);
  assert.deepEqual(titles, ["Heiligabend", "Weihnachten", "Silvester", "Neujahr"]);
});

test("a New Year's Eve reminder may arrive until 1:00 and never says today", async () => {
  const night = payload({ o: "9", w: "silvester", g: 1, x: NOW / 1000 + 1 });
  const { shown } = await push(night);
  assert.equal(shown[0].body, "Deine Karten zu Silvester und zum neuen Jahr sind bereit.");
  assert.equal(shown[0].tag, "sealday-silvester-2027-local");
  assert.equal((await push(payload({ o: "9", w: "silvester", g: 1, x: NOW / 1000 }))).shown.length, 0);
});

test("a tap opens the person, the occasion or the area", async () => {
  const opened = [];
  const handlers = {};
  vm.runInNewContext(source, {
    clients: { openWindow: (url) => opened.push(url) },
    self: { addEventListener: (n, h) => (handlers[n] = h) },
  });
  for (const data of ["3", "o9", "occasions", "occasions/fathersday-at", "occasions///evil", "//evil", ""])
    handlers.notificationclick({ notification: { data, close() {} }, waitUntil() {} });
  assert.deepEqual(opened, ["/#person/3", "/#occasion/9", "/#occasions", "/#occasions/fathersday-at", "/", "/", "/"]);
});

test("a reminder ahead of the birthday names the date, never today", async () => {
  const early = async (extra) => (await push(payload({ k: "early", e: "2027-03-22", ...extra }))).shown[0];
  assert.equal((await early({ name: "Lena" })).body, "Lena hat am 22. März Geburtstag.");
  const { body, tag, data } = await early({});
  assert.equal(body, "Am 22. März hat jemand aus deiner Liste Geburtstag.");
  assert.deepEqual([tag, data], ["sealday-3-2027-early", "3"]);
});

test("a reminder ahead of an occasion names the date and opens its card", async () => {
  const early = async (extra) => (await push(payload({ k: "early", e: "2027-06-20", o: "5", ...extra }))).shown[0];
  const named = await early({ name: "Lena", w: "wedding" });
  assert.deepEqual([named.title, named.body], ["Hochzeitstag", "Am 20. Juni ist der Hochzeitstag von Lena."]);
  assert.equal((await early({ name: "Lena", w: "custom", l: "Umzug" })).body, "Am 20. Juni bei Lena: Umzug");
  const { title, body, tag, data } = await early({});
  assert.deepEqual([title, body], ["Sealday", "Am 20. Juni ist ein Anlass aus deiner Liste."]);
  assert.deepEqual([tag, data], ["sealday-o5-2027-early", "o5"]);
});

test("the app learns which payloads this version understands", () => {
  const handlers = {};
  vm.runInNewContext(source, { self: { addEventListener: (n, h) => (handlers[n] = h) } });
  const answers = [];
  const ports = [{ postMessage: (v) => answers.push(v) }];
  handlers.message({ data: "version", ports });
  handlers.message({ data: "other", ports });
  handlers.message({ data: "version", ports: [] });
  assert.deepEqual(answers, [4]);
});

test("payloads of older servers still work", async () => {
  assert.equal((await push(payload({}))).shown.length, 1);
  assert.equal((await push("3")).shown[0].data, "3");
  assert.match((await push("test")).shown[0].body, /^Test erfolgreich/);
  for (const odd of [null, "", "{broken", payload({ x: "soon" })])
    assert.equal((await push(odd)).shown.length, 1);
});

test("a repeated reminder replaces the first one", async () => {
  const first = (await push(payload({}))).shown[0];
  const again = (await push(payload({ a: 1 }))).shown[0];
  assert.equal(first.tag, again.tag);
  assert.deepEqual([first.renotify, again.renotify], [false, true]);
});

test("no confirmation if showing fails, no error if it cannot be sent", async () => {
  assert.equal((await push(payload({}), { showFails: true })).sent.length, 0);
  assert.equal((await push(payload({}), { offline: true })).shown.length, 1);
});
