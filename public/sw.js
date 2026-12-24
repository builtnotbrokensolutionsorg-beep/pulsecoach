// Only shows notifications and opens the app when one is tapped. It caches nothing.
self.addEventListener("push", (event) => {
  let note = {};
  try {
    note = event.data.json();
  } catch {}
  event.waitUntil(
    self.registration.showNotification(note.title || "PulseCoach", {
      body: note.body || "Your day is ready.",
      icon: "/icons/icon-192.png",
      tag: "morning",
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      const open = windows[0];
      return open ? open.focus().then(() => open.navigate("/")) : self.clients.openWindow("/");
    }),
  );
});
