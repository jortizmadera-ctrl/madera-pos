/* INDEXPOS service worker: keeps the POS working offline, with a short wait for a slow connection ("Lie-Fi"). */
const V = "indexpos-v48";   /* Version 8.6.1 · Version 6.2 · front page, French and Portuguese load only when used, Madera Pickup in 4 languages and on the home screen */   /* change this name when you publish a new index.html, so every device picks it up */
const SHELL = ["./", "index.html", "config.js", "manifest.json", "pos-icon-512.png", "pos-icon-192.png", "pos-icon-180.png", "lang-frpt.json"];
const PAGES = ["privacy.html", "terms.html", "refunds.html", "cookies.html", "accessibility.html", "logo-wood.webp", "show.js"];
const CDN = /^https:\/\/(www\.gstatic\.com\/firebasejs\/|fonts\.googleapis\.com\/|fonts\.gstatic\.com\/)/;
const PICS = "pos-pics", PIC = /^https:\/\/madera-alerts\.jortizmadera\.workers\.dev\/pic\//;      /* Version 8.2 · the photos of the items have their own drawer, and a new version doesn't empty it */
const NET_TIMEOUT_MS = 3500;

function fetchWithTimeout(req, ms) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  /* INDEXPOS 1.2 · the POS's own pages skip the browser's cache, so a device never keeps opening an older version after a new one is uploaded */
  return fetch(new URL(req.url).href, { signal: ctrl.signal, cache: "no-store", credentials: "same-origin" }).finally(() => clearTimeout(id));
}

/* Version 7.1 · Cloudflare answers index.html and the legal pages with a redirect, and a browser refuses a redirected answer for a page. A plain copy of the same answer works, online and offline. */
const plain = res => res && res.redirected ? res.blob().then(b => new Response(b, { status: res.status, statusText: res.statusText, headers: res.headers })) : res;
const save = (c, u, req) => fetch(req).then(res => { if (!res.ok) throw new Error(u); return plain(res); }).then(res => c.put(u, res));

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(V)
      .then(c => Promise.all(SHELL.map(u => save(c, u, new Request(u, { cache: "reload" })).catch(() => {}))).then(() => Promise.all(PAGES.map(p => save(c, p, p).catch(() => {})))))   /* a missing legal page never blocks the install */
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== V && k !== PICS).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Network first (so a new version shows up), the saved copy when offline. */
function netFirst(e, r, keys) {
  e.respondWith(
    fetchWithTimeout(r, NET_TIMEOUT_MS).then(plain)
      .then(res => {
        if (res.ok) { const cs = keys.map(() => res.clone()); e.waitUntil(caches.open(V).then(ch => Promise.all(keys.map((k, i) => ch.put(k, cs[i]))))); }
        return res;
      })
      .catch(() => caches.match(keys[0]).then(m => m || caches.match(keys[keys.length - 1])).then(m => m ? plain(m) : new Response("Offline", { status: 503 })))
  );
}

/* Version 8.2 · a photo never changes (another photo has another address), so the saved copy goes first. The small ones are kept, up to 700 */
function photo(e, r) {
  e.respondWith(caches.open(PICS).then(ch => ch.match(r.url).then(m => m || fetch(r).then(res => {
    if (res.ok && /-s$/.test(r.url)) { const c = res.clone(); e.waitUntil(ch.put(r.url, c).then(() => ch.keys()).then(k => k.length > 700 ? Promise.all(k.slice(0, 100).map(x => ch.delete(x))) : 0).catch(() => {})); }
    return res;
  }))).catch(() => new Response("", { status: 504, statusText: "Offline" })));
}

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  if (PIC.test(r.url)) return photo(e, r);
  const u = new URL(r.url);
  if (u.origin !== location.origin) {
    if (CDN.test(r.url)) {
      e.respondWith(
        caches.match(r).then(m => m || fetch(r).then(res => {
          if (res.ok) { const c = res.clone(); e.waitUntil(caches.open(V).then(ch => ch.put(r, c))); }
          return res;
        }).catch(() => new Response("", { status: 504, statusText: "Offline" })))
      );
    }
    return;
  }
  /* Only the POS's own files are kept. Any other page on this address passes straight through and can never replace the POS's offline copy. */
  const here = new URL("./", location).pathname, name = u.pathname.slice(here.length);
  if (u.pathname === here || name === "index.html") return netFirst(e, r, ["index.html", "./"]);
  if (name === "config.js" || name === "lang-frpt.json" || PAGES.includes(name)) return netFirst(e, r, [name]);
  if (name === "pos-icon-512.png" || name === "pos-icon-192.png" || name === "pos-icon-180.png" || name === "manifest.json") {
    e.respondWith(
      caches.match(name).then(m => m || fetch(r).then(res => {
        if (res.ok) { const c = res.clone(); e.waitUntil(caches.open(V).then(ch => ch.put(name, c))); }
        return res;
      }))
    );
  }
});

/* Version 6.4 · POS alerts: show "Order #6 paid with cash" and "New online order from …" and open the POS when tapped */
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(String(d.title || "Madera POS").slice(0, 80), { body: String(d.body || "").slice(0, 240), tag: String(d.tag || "order"), renotify: true, icon: "pos-icon-192.png", badge: "pos-icon-192.png", data: { url: typeof d.url === "string" ? d.url : "/" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  let url = new URL("/", self.location.origin).href;
  try { const u = new URL((e.notification.data && e.notification.data.url) || "/", self.location.origin); if (u.origin === self.location.origin) url = u.href; } catch (x) {}
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) { if (c.url.split("#")[0].split("?")[0] === url.split("?")[0] && "focus" in c) return c.focus(); }
    return self.clients.openWindow(url);
  })());
});
