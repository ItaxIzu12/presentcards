self.addEventListener("push", (e) =>
  e.waitUntil(
    self.registration.showNotification("Presentcards", {
      body: "Ein Geburtstag steht an. Karte ansehen",
      icon: "/192.png",
      data: e.data.text(),
    }),
  ),
);
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(clients.openWindow("/#person/" + e.notification.data));
});
