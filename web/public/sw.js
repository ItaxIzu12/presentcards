self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(clients.claim()));
// The app asks which payloads this version understands (worker-version.ts).
// 2: reminders of occasions besides the birthday. 3: reminders ahead of one.
// 4: reminders ahead of an occasion.
self.addEventListener("message", (e) => {
  if (e.data === "version") e.ports[0]?.postMessage(4);
});
// Title and text of an occasion's notification. Holidays arrive without a
// name for all their cards at once. "Heute bei …" is neutral on purpose: an
// occasion named by the user can also be a sad one.
function occasionText(p) {
  // New Year's Eve can still arrive in the first hour of the new year, so it
  // does not say "heute".
  const holidays = {
    holyeve: ["Heiligabend", "Heute ist Heiligabend. Deine Karten für heute sind bereit."],
    christmas: ["Weihnachten", "Heute ist Weihnachten. Deine Weihnachtskarten sind bereit."],
    silvester: ["Silvester", "Deine Karten zu Silvester und zum neuen Jahr sind bereit."],
    newyear: ["Neujahr", "Das neue Jahr ist da. Deine Neujahrskarten sind bereit."],
  };
  if (Object.hasOwn(holidays, p.w)) return holidays[p.w];
  const name = typeof p.name === "string" ? p.name : "";
  const card = name
    ? "Die Karte für " + name + " ist bereit."
    : p.n > 1
      ? "Deine Karten sind bereit."
      : "Die Karte ist bereit.";
  if (p.w === "valentine") return ["Valentinstag", "Heute ist Valentinstag. " + card];
  // Comes on New Year's Eve, when the card opens.
  if (p.w === "chunjie") return ["Chinesisches Neujahr", "Das chinesische Neujahr steht vor der Tür. " + card];
  if (p.w === "mothersday") return ["Muttertag", "Heute ist Muttertag. " + card];
  if (p.w === "fathersday") return ["Vatertag", "Heute ist Vatertag. " + card];
  if (name && p.w === "marriage") return ["Hochzeit", "Heute ist die Hochzeit von " + name + ". Die Karte ist bereit."];
  if (name && p.w === "wedding") return ["Hochzeitstag", "Heute ist der Hochzeitstag von " + name + ". Die Karte ist bereit."];
  if (name && p.w === "anniversary") return ["Jahrestag", "Heute ist der Jahrestag von " + name + ". Die Karte ist bereit."];
  if (name && p.w === "nameday") return ["Namenstag", "Heute ist der Namenstag von " + name + ". Die Karte ist bereit."];
  if (name && typeof p.l === "string") return ["Sealday", "Heute bei " + name + ": " + p.l];
  return ["Sealday", "Heute ist ein Anlass aus deiner Liste."];
}
// Title and text. The date instead of "in 7 days", because the push may arrive days later.
function earlyText(p) {
  const day = new Date(p.e + "T12:00:00Z").toLocaleDateString("de-DE", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
  if (/^\d+$/.test(p.o)) {
    const what = { marriage: "die Hochzeit", wedding: "der Hochzeitstag", anniversary: "der Jahrestag", nameday: "der Namenstag" };
    if (typeof p.name === "string" && Object.hasOwn(what, p.w))
      return [what[p.w].slice(4), "Am " + day + " ist " + what[p.w] + " von " + p.name + "."];
    if (typeof p.name === "string" && typeof p.l === "string")
      return ["Sealday", "Am " + day + " bei " + p.name + ": " + p.l];
    return ["Sealday", "Am " + day + " ist ein Anlass aus deiner Liste."];
  }
  return ["Sealday", typeof p.name === "string"
    ? p.name + " hat am " + day + " Geburtstag."
    : "Am " + day + " hat jemand aus deiner Liste Geburtstag."];
}
self.addEventListener("push", (e) => {
  // Payloads: "test", a bare person id (older servers) or JSON
  // {id, y: year, k: kind, r: receipt, x?: expiry in seconds, name?,
  // a?: asked again}. Other occasions add {o: occasion id, w?: which kind,
  // l?: label}, w and l only together with the name. A holiday comes once for
  // all of its cards: {o, w, g: 1, h?: which holiday ("fathersday-at"), n?:
  // how many cards}. The server sees to it that there is only one; the tag is
  // for a repeated delivery of that one. A reminder ahead of the birthday
  // or a personal occasion adds {e: date of that day}.
  const text = e.data?.text() || "";
  let id = "";
  let title = "Sealday";
  let body = "Heute hat jemand Geburtstag. Die Karte ist bereit.";
  let tag = "";
  let renotify = false;
  let receipt = "";
  let holiday = "";
  if (text === "test") {
    body = "Test erfolgreich: Dieses Gerät empfängt Sealday-Mitteilungen.";
  } else if (/^\d+$/.test(text)) {
    id = text;
  } else if (text.startsWith("{")) {
    try {
      const p = JSON.parse(text);
      // The card is over: say nothing, "heute" would be wrong. The TTL already
      // stops nearly all of these. This is the second check, because browsers
      // expect a visible notification and may withdraw push after silent ones.
      if (Number.isFinite(p.x) && Date.now() >= p.x * 1000) return;
      if (/^\d+$/.test(p.id)) {
        id = String(p.id);
        const occasion = /^\d+$/.test(p.o) ? String(p.o) : "";
        const shared = occasion && p.g === 1 && /^[a-z]{1,12}$/.test(p.w);
        if (occasion) {
          [title, body] = /^\d{4}-\d{2}-\d{2}$/.test(p.e) ? earlyText(p) : occasionText(p);
          if (shared) holiday = typeof p.h === "string" && /^[a-z]{1,12}(-[a-z]{2})?$/.test(p.h) ? p.h : p.w;
          id = holiday ? "occasions/" + holiday : "o" + occasion;
        }
        else if (/^\d{4}-\d{2}-\d{2}$/.test(p.e)) [title, body] = earlyText(p);
        else if (typeof p.name === "string")
          body = p.name + " hat heute Geburtstag. Die Karte ist bereit.";
        // One notification per birthday and kind: a repeated delivery of
        // the same reminder replaces it quietly instead of stacking up.
        if (/^\d{4}$/.test(String(p.y)) && /^[a-z]{1,12}$/.test(p.k))
          tag = "sealday-" + (holiday || id) + "-" + p.y + "-" + p.k;
        renotify = p.a === 1 && tag !== "";
        if (typeof p.r === "string" && /^\d{1,18}\.[0-9a-f]{32}$/.test(p.r))
          receipt = p.r;
      }
    } catch {
      id = "";
    }
  }
  const options = { body, icon: "/192.png", data: id };
  if (tag) Object.assign(options, { tag, renotify });
  e.waitUntil(
    self.registration.showNotification(title, options).then(() =>
      // Tell Sealday the push arrived. Only the signed token is sent, no
      // cookie; it says nothing about whether anyone looked at it.
      receipt
        ? fetch("/api/push-receipt", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ r: receipt }),
            credentials: "omit",
            keepalive: true,
          }).catch(() => {})
        : undefined,
    ),
  );
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const data = String(e.notification.data || "");
  const place = /^\d+$/.test(data)
    ? "/#person/" + data
    : /^o\d+$/.test(data)
      ? "/#occasion/" + data.slice(1)
      : /^occasions(\/[a-z-]{1,16})?$/.test(data)
        ? "/#" + data
        : "/";
  e.waitUntil(clients.openWindow(place));
});
