/* Madera Pickup service worker · Version 6.3 · order alerts only (pages always load fresh from the network) */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

/* Version 6.3 · order alerts: show the notification the alerts server sends, and open the order when it's tapped */
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(String(d.title || "Madera Pickup").slice(0, 80), { body: String(d.body || "").slice(0, 240), tag: String(d.tag || "order"), renotify: true, icon: "/pickup-icon-192.png", badge: "/pickup-icon-192.png", data: { url: typeof d.url === "string" ? d.url : "/order/" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  let url = new URL("/order/", self.location.origin).href;
  try { const u = new URL((e.notification.data && e.notification.data.url) || "/order/", self.location.origin); if (u.origin === self.location.origin) url = u.href; } catch (x) {}
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) { if (c.url.split("#")[0].split("?")[0] === url.split("?")[0] && "focus" in c) return c.focus(); }
    return self.clients.openWindow(url);
  })());
});
