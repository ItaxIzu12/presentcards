self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(clients.claim()));
self.addEventListener("push", (e) => {
  let data = e.data?.text() || "";
  let body = data === "test"
    ? "Test erfolgreich: Dieses Gerät empfängt Sealday-Mitteilungen."
    : "Heute hat jemand Geburtstag. Die Karte ist bereit.";
  if (data.startsWith("{")) {
    try {
      const payload = JSON.parse(data);
      if (/^\d+$/.test(payload.id) && typeof payload.name === "string") {
        data = String(payload.id);
        body = payload.name + " hat heute Geburtstag. Die Karte ist bereit.";
      }
    } catch {
      data = "";
    }
  }
  e.waitUntil(
    self.registration.showNotification("Sealday", {
      body,
      icon: "/192.png",
      data,
    }),
  );
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const data = String(e.notification.data || "");
  e.waitUntil(
    clients.openWindow(/^\d+$/.test(data) ? "/#person/" + data : "/"),
  );
});
