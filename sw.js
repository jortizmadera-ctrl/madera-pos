/* INDEXPOS service worker: keeps the POS working offline, with a short wait for a slow connection ("Lie-Fi"). */
const V = "indexpos-v23";   /* Version 6.2 · front page, French and Portuguese load only when used, Madera Pickup in 4 languages and on the home screen */   /* change this name when you publish a new index.html, so every device picks it up */
const SHELL = ["./", "index.html", "config.js", "manifest.json", "icon-512.png", "icon-192.png", "icon-180.png", "lang-frpt.json"];
const PAGES = ["privacy.html", "terms.html", "refunds.html", "cookies.html", "accessibility.html"];
const CDN = /^https:\/\/(www\.gstatic\.com\/firebasejs\/|fonts\.googleapis\.com\/|fonts\.gstatic\.com\/)/;
const NET_TIMEOUT_MS = 3500;

function fetchWithTimeout(req, ms) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  /* INDEXPOS 1.2 · the POS's own pages skip the browser's cache, so a device never keeps opening an older version after a new one is uploaded */
  return fetch(new URL(req.url).href, { signal: ctrl.signal, cache: "no-store", credentials: "same-origin" }).finally(() => clearTimeout(id));
}

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(V)
      .then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: "reload" })).catch(() => {}))).then(() => Promise.all(PAGES.map(p => c.add(p).catch(() => {})))))   /* a missing legal page never blocks the install */
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Network first (so a new version shows up), the saved copy when offline. */
function netFirst(e, r, keys) {
  e.respondWith(
    fetchWithTimeout(r, NET_TIMEOUT_MS)
      .then(res => {
        if (res.ok) { const cs = keys.map(() => res.clone()); e.waitUntil(caches.open(V).then(ch => Promise.all(keys.map((k, i) => ch.put(k, cs[i]))))); }
        return res;
      })
      .catch(() => caches.match(keys[0]).then(m => m || caches.match(keys[keys.length - 1])).then(m => m || new Response("Offline", { status: 503 })))
  );
}

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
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
  if (name === "icon-512.png" || name === "icon-192.png" || name === "icon-180.png" || name === "manifest.json") {
    e.respondWith(
      caches.match(name).then(m => m || fetch(r).then(res => {
        if (res.ok) { const c = res.clone(); e.waitUntil(caches.open(V).then(ch => ch.put(name, c))); }
        return res;
      }))
    );
  }
});
