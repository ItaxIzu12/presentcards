self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(clients.claim()));
self.addEventListener("push", (e) => {
  const data = e.data?.text() || "";
  e.waitUntil(
    self.registration.showNotification("Presentcards", {
      body:
        data === "test"
          ? "Test erfolgreich: Dieses Gerät empfängt Presentcards-Mitteilungen."
          : "Ein Geburtstag steht an. Karte ansehen",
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
