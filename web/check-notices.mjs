// The preview on the reminders page must read exactly like the notification.
// Both are written down on their own, because a service worker cannot share
// modules with the page. So the build shows every kind of push to sw.js and
// compares the result with the preview.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { build } from "esbuild";
const { outputFiles } = await build({
  stdin: {
    contents: 'export * from "./app/notice"; export { kinds } from "./app/occasion-cards";',
    resolveDir: import.meta.dirname,
    loader: "ts",
  },
  bundle: true, format: "esm", write: false,
});
const { noticeOf, kinds } = await import(
  "data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64")
);
const worker = readFileSync(new URL("./public/sw.js", import.meta.url), "utf8");

/** The payload as api/worker.py builds it: names and private kinds only on request. */
function payload({ occasion, date, cards = 1 }, name) {
  const data = { id: "7", y: 2027, k: "local" };
  if (date) data.e = date;
  if (occasion) {
    data.o = "5";
    // "single" in api/cards/celebrations.py: a lone card may be named.
    const single = ["valentine", "mothersday", "fathersday", "chunjie"].includes(occasion.kind);
    const shared = ["holyeve", "christmas", "silvester", "newyear"].includes(occasion.kind);
    if (single || shared) {
      Object.assign(data, { k: "holiday", w: occasion.kind, g: 1, h: occasion.kind, n: cards });
      return single && cards === 1 && name ? { ...data, name } : data;
    }
    if (name) Object.assign(data, { w: occasion.kind }, occasion.label ? { l: occasion.label } : {});
  }
  return name ? { ...data, name } : data;
}
function shown(data) {
  const handlers = {};
  let notice;
  vm.runInNewContext(worker, {
    Date,
    clients: {},
    self: {
      addEventListener: (type, handler) => (handlers[type] = handler),
      registration: {
        showNotification: async (title, { body }) => void (notice = { title, body }),
      },
    },
  });
  handlers.push({ data: { text: () => JSON.stringify(data) }, waitUntil() {} });
  return notice;
}
const cases = [
  {},
  { date: "2027-03-15" },
  ...kinds.filter(({ dates }) => !["fixed", "movable", "lunar"].includes(dates))
    .map(({ id }) => ({
      date: "2027-03-15",
      occasion: { kind: id, label: id === "custom" || id === "milestone" ? "Umzug nach Wien" : "" },
    })),
  ...kinds.map(({ id }) => ({
    occasion: { kind: id, label: id === "custom" || id === "milestone" ? "Umzug nach Wien" : "" },
  })),
  ...kinds.filter(({ dates }) => ["fixed", "movable", "lunar"].includes(dates))
    .map(({ id }) => ({ occasion: { kind: id, label: "" }, cards: 10 })),
];
for (const subject of cases)
  for (const name of ["", "Lena & Tom"]) {
    const [preview, push] = [noticeOf({ ...subject, name }), shown(payload(subject, name))];
    if (preview.title !== push?.title || preview.body !== push?.body)
      throw Error("Vorschau und Benachrichtigung unterscheiden sich:\n  " + JSON.stringify(preview) + "\n  " + JSON.stringify(push));
  }
console.log(`Benachrichtigungen geprüft: ${cases.length * 2} Vorschauen stimmen mit sw.js überein`);
