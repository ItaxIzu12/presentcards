self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(clients.claim()));
self.addEventListener("push", (e) => {
  // Payloads: "test", a bare person id (older servers) or JSON
  // {id, y: year, k: kind, r: receipt, x?: expiry in seconds, name?,
  // a?: asked again}.
  const text = e.data?.text() || "";
  let id = "";
  let body = "Heute hat jemand Geburtstag. Die Karte ist bereit.";
  let tag = "";
  let renotify = false;
  let receipt = "";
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
        if (typeof p.name === "string")
          body = p.name + " hat heute Geburtstag. Die Karte ist bereit.";
        // One notification per birthday and kind: a repeated delivery of
        // the same reminder replaces it quietly instead of stacking up.
        if (/^\d{4}$/.test(String(p.y)) && /^[a-z]{1,12}$/.test(p.k))
          tag = "sealday-" + id + "-" + p.y + "-" + p.k;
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
    self.registration.showNotification("Sealday", options).then(() =>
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
  e.waitUntil(
    clients.openWindow(/^\d+$/.test(data) ? "/#person/" + data : "/"),
  );
});
