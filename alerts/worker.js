/* Madera alerts · Version 9.1
   Sends a phone notification to a pickup customer when their order is accepted, ready, or declined.
   Serves Madera Pickup (every Madera POS business) and Taburete Pickup (El Taburete).
   - POST /sub     {p, b, o, sub, l, n, u}  the pickup page saves this phone for one order
   - POST /notify  {p, b, o}                the POS says "this order changed"; the real status is read from Firebase
   - GET  /key                              the public key the pickup pages use
   Version 6.4 · POS alerts, for the POS devices that turned them on in Customizations > This device:
   - POST /pos-sub   {p, b, t, dev, sub, paid, online, l}  save or remove this device (t = the device's Firebase sign-in, checked with Firebase)
   - POST /pos-test  {p, b, t, dev}                         a test alert to this device
   - POST /pos-paid  {p, b, t, dev, no, total, m, card, who, lbl}  "Order #6 paid with cash" to the other devices
   - POST /pos-new   {p, b, o}                              "New online order from …" (read from the real order in Firebase, once per order)
   Version 7.2 · fake-order limit and error reports from the ordering pages (kept in the D1 database "madera-guard"):
   - POST /ticket    {p, b, o}        permission to send ONE order. One connection gets a few every 10 minutes; the Firebase rules check the ticket
   - POST /err       {p, b, m, v, u}  the ordering page, or the POS since Version 9.1, tells what failed (never names, phones or orders). The first time that something fails,
                                      the devices that asked for "If something stops working" get an alert
   - POST /pos-errs  {p, b, t, dev, clear}  the POS reads (or clears) that list; only for signed-in members of the business
   Version 7.4 · is everything up? Every 5 minutes Cloudflare wakes this up (a Cron Trigger) and it opens every page and asks both databases:
   - POST /pos-up    {p, b, t, dev, on, sub, l}  a device turns that alert on or off, and reads how the last check went; only for whoever runs Madera POS and for El Taburete
   - GET  /up                                    when the last check was, so GitHub can tell if the checks themselves stop
   Version 9.1 · every question to Firebase and every notification has 8 seconds to answer, and the notifications go out together: a phone that doesn't answer doesn't hold the others
   Version 8.2 · the pictures of the items on the menu (kept in SUBS, with a line for each one in the table "pics"):
   - POST /pic       a form with p, b, t, dev, l (the picture) and s (the small one)  a device of the business adds a picture and gets its code
   - GET  /pic/m/<business>/<code>  or  /pic/t/tbt/<code>  the picture (with -s at the end, the small one). Anyone can see it, like the menu
   - POST /pic-wipe  {p, b, t}   the owner of a business that was deleted erases its pictures and, with the last ones, the list of devices that had its alerts and its error reports
   The message always comes from the order's real status in Firebase, so a call to /notify can't send made-up text.
   Settings it needs in Cloudflare: SUBS (a KV store), DB (a D1 database made with schema.sql), HOME_BIZ (the id of the business that belongs to
   whoever runs Madera POS), a Cron Trigger every 5 minutes, the compatibility flag global_fetch_strictly_public (without it Cloudflare doesn't let
   this open its own workers.dev pages), and two secrets: VAPID_JWK (the key that signs
   notifications) and TICKET_KEY (any long random word; the same word goes in the Firebase rules, in the part about new orders). */

const PROJ = {
  m: { id: "actually-1nd3xp05", key: "AIzaSyA0ehm7wRtrZsn9F6EFQ7pMy4BfjJo-ukg", path: (b, o) => `biz/${b}/pickup/${o}` },
  t: { id: "taburete-pos", key: "AIzaSyANAouAdwbaWugr-e6eLrAIUeq11AfDfuY", path: (b, o) => `pickup/${o}` }
};
const PUSH_HOSTS = [/(^|\.)fcm\.googleapis\.com$/, /(^|\.)android\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)push\.apple\.com$/, /(^|\.)notify\.windows\.com$/];
const ORIGINS = [/^https:\/\/([a-z0-9-]+\.)?maderapos\.pages\.dev$/, /^https:\/\/eltaburete-[a-z0-9-]+\.jortizmadera\.workers\.dev$/, /^http:\/\/localhost(:\d+)?$/];
const SUBJECT = "https://maderapos.pages.dev";
const TTL_DAYS = 2;

const enc = new TextEncoder();
const b64u = buf => { let s = ""; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const ub64 = str => { const s = atob(String(str).replace(/-/g, "+").replace(/_/g, "/") + "===".slice((String(str).length + 3) % 4)); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
const cat = (...a) => { const n = a.reduce((t, x) => t + x.length, 0), o = new Uint8Array(n); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };

/* a server that doesn't answer in 8 seconds is let go */
async function tf(u, o, ms = 8000) { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { return await fetch(u, { ...(o || {}), signal: c.signal }); } catch (e) { clearTimeout(t); throw e; } }      /* the whole answer has to come in that time */

/* ---------- Web Push encryption (RFC 8291, aes128gcm) ---------- */
async function hkdf(salt, ikm, info, bits) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, bits));
}
export async function encryptPush(payload, p256dh, auth, test) {
  const ua = ub64(p256dh), authSecret = ub64(auth);
  if (ua.length !== 65 || authSecret.length < 16) throw new Error("bad keys");
  const pair = test && test.pair || await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", ua, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, pair.privateKey, 256));
  const ikm = await hkdf(authSecret, shared, cat(enc.encode("WebPush: info\0"), ua, asPub), 256);
  const salt = test && test.salt || crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 128);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 96);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, cat(payload, new Uint8Array([2]))));
  const head = new Uint8Array(21); head.set(salt, 0); new DataView(head.buffer).setUint32(16, 4096); head[20] = 65;
  return cat(head, asPub, ct);
}

/* ---------- VAPID (RFC 8292) ---------- */
let vapidKey = null;
async function vapid(env) {
  if (vapidKey) return vapidKey;
  const jwk = JSON.parse(env.VAPID_JWK);
  const priv = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: jwk.x, y: jwk.y, d: jwk.d, ext: true }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  vapidKey = { priv, pub: b64u(cat(new Uint8Array([4]), ub64(jwk.x), ub64(jwk.y))) };
  return vapidKey;
}
export async function vapidHeader(endpoint, env, now) {
  const v = await vapid(env), aud = new URL(endpoint).origin;
  const h = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const p = b64u(enc.encode(JSON.stringify({ aud, exp: Math.floor((now || Date.now()) / 1000) + 12 * 3600, sub: SUBJECT })));
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, v.priv, enc.encode(h + "." + p));
  return `vapid t=${h}.${p}.${b64u(sig)}, k=${v.pub}`;
}
/* the signature is the same for every phone of one maker (Apple, Google…) and lasts 12 hours, so it is made once and used for an hour */
const signed = new Map();
function vapidFor(endpoint, env) { const k = new URL(endpoint).origin, now = Date.now(), h = signed.get(k); if (h && h.x > now && h.k === env.VAPID_JWK) return h.p; const p = vapidHeader(endpoint, env); signed.set(k, { p, x: now + 36e5, k: env.VAPID_JWK }); p.catch(() => signed.delete(k)); return p; }
async function sendPush(sub, msg, env) {
  const body = await encryptPush(enc.encode(JSON.stringify(msg)), sub.k.p256dh, sub.k.auth);
  const r = await tf(sub.e, { method: "POST", body, headers: { Authorization: await vapidFor(sub.e, env), "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "3600", Urgency: "high" } });
  return r.status;
}

/* ---------- the order, read straight from Firebase ---------- */
const val = f => !f ? null : "stringValue" in f ? f.stringValue : "integerValue" in f ? Number(f.integerValue) : "doubleValue" in f ? f.doubleValue : "booleanValue" in f ? f.booleanValue : null;
async function order(p, b, o) {
  const P = PROJ[p];
  const r = await tf(`https://firestore.googleapis.com/v1/projects/${P.id}/databases/(default)/documents/${P.path(b, o)}?key=${P.key}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("firestore " + r.status);
  const f = (await r.json()).fields || {};
  const lines = f.lines && f.lines.arrayValue && Array.isArray(f.lines.arrayValue.values) ? f.lines.arrayValue.values : [];
  const items = lines.reduce((n, x) => n + (Number(val(((x.mapValue || {}).fields || {}).q)) || 1), 0);
  const at = f.at && f.at.timestampValue ? Date.parse(f.at.timestampValue) : null;
  return { status: val(f.status), no: val(f.no), eta: val(f.eta), lang: val(f.lang), name: val(f.name), est: val(f.est), when: val(f.when), items, at };
}

/* ---------- the words on the phone ---------- */
const LOC = { es: "es-PR", en: "en-US", fr: "fr-FR", pt: "pt-BR" };
const las = t => (/^1:/.test(t) ? "la " : "las ") + t;      /* Spanish: "la 1:05", "las 2:05" */
function words(d, l, shop) {
  l = LOC[l] ? l : "es";
  const t = typeof d.eta === "number" && d.eta > 0 ? clock(d.eta, l) : "";
  const W = {
    acc: t ? { es: `¡Tu orden fue aceptada! Estará lista cerca de ${las(t)}.`, en: `Your order was accepted! It'll be ready around ${t}.`, fr: `Votre commande est acceptée ! Elle sera prête vers ${t}.`, pt: `Seu pedido foi aceito! Vai ficar pronto por volta das ${t}.` }
           : { es: "¡Tu orden fue aceptada! Ya la estamos preparando.", en: "Your order was accepted! We're making it now.", fr: "Votre commande est acceptée ! Nous la préparons.", pt: "Seu pedido foi aceito! Já estamos preparando." },
    rdy: { es: "¡Tu orden está lista! Ya puedes pasar a recogerla.", en: "Your order is ready! You can come pick it up.", fr: "Votre commande est prête ! Vous pouvez venir la chercher.", pt: "Seu pedido está pronto! Já pode vir buscar." },
    dec: { es: "Lo sentimos, el restaurante no pudo aceptar tu orden. Abre la página para ver por qué.", en: "Sorry, the restaurant couldn't take your order. Open the page to see why.", fr: "Désolé, le restaurant n'a pas pu accepter votre commande. Ouvrez la page pour voir pourquoi.", pt: "Desculpe, o restaurante não pôde aceitar seu pedido. Abra a página para ver o motivo." }
  };
  const no = d.no ? ` · #${d.no}` : "";
  return { title: (shop || "Pickup") + no, body: W[d.status][l] };
}

/* ---------- Version 6.4 · POS alerts ---------- */
const clock = (ms, l) => new Intl.DateTimeFormat(LOC[l] || "es-PR", { hour: "numeric", minute: "2-digit", timeZone: "America/Puerto_Rico" }).format(new Date(ms));
const usd = c => "$" + (Math.max(0, Number(c) || 0) / 100).toFixed(2);
const PAYW = {
  Cash: { en: "with cash", es: "en efectivo", fr: "en espèces", pt: "em dinheiro" },
  Card: { en: "by card", es: "con tarjeta", fr: "par carte", pt: "no cartão" },
  "ATH Móvil": { en: "with ATH Móvil", es: "con ATH Móvil", fr: "avec ATH Móvil", pt: "com ATH Móvil" },
  "Gift card": { en: "with a gift card", es: "con tarjeta de regalo", fr: "avec une carte cadeau", pt: "com cartão-presente" }
};
export function paidWords(q, l) {
  l = LOC[l] ? l : "es";
  const how = PAYW[q.m] ? PAYW[q.m][l] + (q.m === "Card" && q.card ? " (" + q.card + ")" : "") : "";
  const n = q.no != null && q.no !== "" ? String(q.no) : "";
  const title = { en: `Order ${n ? "#" + n + " " : ""}paid${how ? " " + how : ""}`, es: `Orden ${n ? "#" + n + " " : ""}pagada${how ? " " + how : ""}`,
    fr: `Commande ${n ? "n°" + n + " " : ""}payée${how ? " " + how : ""}`, pt: `Pedido ${n ? "#" + n + " " : ""}pago${how ? " " + how : ""}` }[l];
  return { title, body: [usd(q.total), q.who, q.lbl].filter(Boolean).join(" · ") };
}
export function newWords(d, l) {
  l = LOC[l] ? l : "es";
  const name = String(d.name || "").slice(0, 40), n = d.items || 0;
  const it = { en: n === 1 ? "1 item" : n + " items", es: n === 1 ? "1 artículo" : n + " artículos", fr: n === 1 ? "1 article" : n + " articles", pt: n === 1 ? "1 item" : n + " itens" }[l];
  const t = typeof d.when === "number" ? clock(d.when, l) : "";
  const pick = t ? { en: "pickup at " + t, es: "recoger a " + las(t), fr: "retrait à " + t, pt: "retirada às " + t }[l]
                 : { en: "pickup as soon as possible", es: "recoger lo antes posible", fr: "retrait dès que possible", pt: "retirada o quanto antes" }[l];
  const title = { en: `New online order from ${name}`, es: `Nueva orden en línea de ${name}`, fr: `Nouvelle commande en ligne de ${name}`, pt: `Novo pedido online de ${name}` }[l];
  return { title, body: [n ? it : "", typeof d.est === "number" ? "$" + d.est.toFixed(2) : "", pick].filter(Boolean).join(" · ") };
}
const TESTW = { en: ["Alerts are on", "This device will get the alerts you picked."], es: ["Alertas activadas", "Este dispositivo recibirá las alertas que escogiste."],
  fr: ["Alertes activées", "Cet appareil recevra les alertes choisies."], pt: ["Alertas ativados", "Este dispositivo vai receber os alertas escolhidos."] };
/* the device proves it belongs to the business with its own Firebase sign-in: Firebase checks it, and the rules only let members read this record */
const MEMBER_DOC = { m: (b, uid) => `biz/${b}/members/${uid}`, t: () => "meta/lock" };
function jwtUid(t) { try { const p = JSON.parse(new TextDecoder().decode(ub64(t.split(".")[1]))); return String(p.user_id || p.sub || ""); } catch (e) { return ""; } }
export async function isMember(p, b, t) {
  if (typeof t !== "string" || t.length < 100 || t.length > 4096 || t.split(".").length !== 3) return false;
  const uid = jwtUid(t); if (!/^[A-Za-z0-9_-]{6,128}$/.test(uid)) return false;
  const P = PROJ[p];
  const r = await tf(`https://firestore.googleapis.com/v1/projects/${P.id}/databases/(default)/documents/${MEMBER_DOC[p](b, uid)}`, { headers: { Authorization: "Bearer " + t } });
  return r.status === 200 || r.status === 404;
}
const posKey = (p, b) => `pos|${p}|${b}`;
const okDev = d => typeof d === "string" && /^[A-Za-z0-9]{4,24}$/.test(d);
async function posList(env, p, b) { return (JSON.parse(await env.SUBS.get(posKey(p, b)) || "null") || { subs: [] }).subs || []; }
/* Version 7.4 · the POS renews its alerts every day it's open. A device that hasn't in 30 days (sold, lost, or no longer let in) stops getting the shop's sales */
const fresh = s => !s.at || Date.now() - s.at < 30 * DAY;
async function fanout(env, p, b, list, msgFor) {
  let sent = 0, dead = [];
  await Promise.all(list.map(async s => { try { const st = await sendPush(s, msgFor(s), env); if (st >= 200 && st < 300) sent++; else if (st === 404 || st === 410) dead.push(s.dev); } catch (e) {} }));
  if (dead.length) { const all = await posList(env, p, b); await env.SUBS.put(posKey(p, b), JSON.stringify({ subs: all.filter(x => !dead.includes(x.dev)) })); }
  return sent;
}
/* ---------- Version 7.2 · order tickets ----------
   A ticket is a signature of one order's id and an end time, made with a key that only this server and the Firebase rules know.
   Without a ticket the rules still let a few orders through every 10 minutes for the whole business (the slow lane), so if this
   server is ever down, ordering keeps working. The connection's address is never kept, only a scrambled code of it, for one day. */
const MIN = 60000, DAY = 86400000, LIMIT = { conn10: 4, connDay: 30, biz10: 60, err60: 10 };
const hex = async str => [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(str)))].map(x => x.toString(16).padStart(2, "0")).join("");
/* an IPv6 home or phone owns a whole block of addresses (the first 4 groups), so the block counts as one connection */
export function netOf(ip) {
  ip = String(ip || "0"); if (!ip.includes(":")) return ip;
  const [a, b] = ip.split("::"), h = a ? a.split(":") : [], t = b ? b.split(":") : [];
  while (ip.includes("::") && h.length + t.length < 8) h.push("0");
  return h.concat(t).slice(0, 4).map(x => (parseInt(x, 16) || 0).toString(16)).join(":");
}
const connKey = async (req, env) => (await hex(env.TICKET_KEY + "|conn|" + netOf(req.headers.get("CF-Connecting-IP")))).slice(0, 20);
export const ticketFor = async (env, p, b, o, x) => hex([env.TICKET_KEY, p, b, o, x, env.TICKET_KEY].join("|"));
const tidy = env => env.DB.batch([env.DB.prepare("DELETE FROM hits WHERE t < ?1").bind(Date.now() - DAY), env.DB.prepare("DELETE FROM errs WHERE t < ?1").bind(Date.now() - 14 * DAY)]).catch(() => {});
async function ticketRoute(req, env, ctx) {
  const q = await readJson(req), p = String(q.p || ""), b = p === "t" ? "tbt" : String(q.b || ""), o = String(q.o || "");
  if (!okIds(p, b, o)) return out(req, 400, { error: "ids" });
  if (!env.DB || !env.TICKET_KEY) return out(req, 503, { error: "off" });
  const now = Date.now(), biz = p + ":" + b, k = await connKey(req, env);
  const [mine, all] = await env.DB.batch([
    env.DB.prepare("SELECT COUNT(*) AS d, COALESCE(SUM(t > ?3), 0) AS m, COALESCE(SUM(o = ?4), 0) AS same FROM hits WHERE b = ?1 AND k = ?2 AND t > ?5").bind(biz, k, now - 10 * MIN, o, now - DAY),
    env.DB.prepare("SELECT COUNT(*) AS m FROM hits WHERE b = ?1 AND t > ?2").bind(biz, now - 10 * MIN)
  ]);
  const me = mine.results[0], biz10 = all.results[0].m;
  if (!me.same) {      /* asking again for the same order (Try again) doesn't count twice */
    if (me.m >= LIMIT.conn10 || me.d >= LIMIT.connDay || biz10 >= LIMIT.biz10) return out(req, 429, { error: "many" });
    await env.DB.prepare("INSERT OR IGNORE INTO hits (o, b, k, t) VALUES (?1, ?2, ?3, ?4)").bind(o, biz, k, now).run();
  }
  if (Math.random() < 0.05) ctx.waitUntil(tidy(env));
  const x = now + 10 * MIN;
  return out(req, 200, { x, k: await ticketFor(env, p, b, o, x) });
}

/* ---------- Version 7.2 · errors on customers' phones ---------- */
export const cleanErr = m => String(m || "").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/[^\s@]+@[^\s@]+/g, "(email)").replace(/\d[\d\s().-]{6,}\d/g, "(number)").replace(/https?:\/\/\S*\//g, "").replace(/\s+/g, " ").trim().slice(0, 200);
async function errRoute(req, env, ctx) {
  const q = await readJson(req), p = String(q.p || ""), b = p === "t" ? "tbt" : String(q.b || "");
  if (!PROJ[p] || !/^[A-Za-z0-9_-]{2,64}$/.test(b)) return out(req, 400, { error: "ids" });
  const m = cleanErr(q.m), v = String(q.v || "").replace(/[^\w .·-]/g, "").slice(0, 40), u = String(q.u || "").replace(/[^\w .·-]/g, "").slice(0, 30);
  if (!m) return out(req, 400, { error: "empty" });
  if (!env.DB || !env.TICKET_KEY) return out(req, 503, { error: "off" });
  const now = Date.now(), k = await connKey(req, env);
  const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM hits WHERE b = 'err' AND k = ?1 AND t > ?2").bind(k, now - 60 * MIN).first();
  if (r.n >= LIMIT.err60) return out(req, 429, { error: "many" });
  await env.DB.batch([
    env.DB.prepare("INSERT OR IGNORE INTO hits (o, b, k, t) VALUES (?1, 'err', ?2, ?3)").bind("e" + crypto.randomUUID(), k, now),
    env.DB.prepare("INSERT INTO errs (b, m, v, u, n, t) VALUES (?1, ?2, ?3, ?4, 1, ?5) ON CONFLICT (b, m, v) DO UPDATE SET n = n + 1, t = excluded.t, u = excluded.u").bind(p + ":" + b, m, v, u, now),
    env.DB.prepare("DELETE FROM errs WHERE rowid IN (SELECT rowid FROM errs ORDER BY t DESC LIMIT -1 OFFSET 2000)")
  ]);
  if (Math.random() < 0.05) ctx.waitUntil(tidy(env));
  ctx.waitUntil(errTell(env, m, v, now).catch(() => {}));
  return out(req, 200, { ok: true });
}
/* Version 9.1 · whoever runs the apps knows first. An alert the first time that something fails: in the POS at once; on a customer's phone when it happens a second time, because one phone alone can be an old browser.
   The same error is told once, and one alert an hour is the most. The line "-err" of the table "up" keeps when the last one went out and which errors were already told */
const ERRW = { en: a => [`Something failed in ${a}`, "It's the first time. To see what it was: Settings > This device > Alerts."], es: a => [`Algo falló en ${a}`, "Es la primera vez. Para ver qué fue: Ajustes > Este dispositivo > Alertas."],
  fr: a => [`Quelque chose a échoué dans ${a}`, "C'est la première fois. Pour voir ce que c'était : Réglages > Cet appareil > Alertes."], pt: a => [`Algo falhou no ${a}`, "É a primeira vez. Para ver o que foi: Ajustes > Este dispositivo > Alertas."] };
export function errWords(v, l) { const a = /^(Madera|Taburete) (POS|Pickup)/.exec(v), w = (ERRW[l] || ERRW.es)(a ? a[0] : "Madera POS"); return { title: w[0], body: w[1] }; }
const isPosErr = v => /^(Madera|Taburete) POS /.test(v);
export async function errTell(env, m, v, now) {
  const [n, w] = (await env.DB.batch([env.DB.prepare("SELECT COALESCE(SUM(n), 0) AS n FROM errs WHERE m = ?1 AND t > ?2").bind(m, now - 14 * DAY), env.DB.prepare("SELECT told, why FROM up WHERE id = '-err'")])).map(r => r.results[0] || {});
  if (n.n < (isPosErr(v) ? 1 : 2) || now - (w.told || 0) < 60 * MIN) return 0;
  const h = (await hex(m)).slice(0, 12), was = String(w.why || "").split(",").filter(Boolean); if (was.includes(h)) return 0;
  const list = await posList(env, "up", "all"); if (!list.length) return 0;
  await env.DB.prepare("INSERT OR REPLACE INTO up (id, bad, since, told, why, at) VALUES ('-err', 0, 0, ?1, ?2, 0)").bind(now, [h, ...was].slice(0, 80).join(",")).run();
  return fanout(env, "up", "all", list, s => ({ ...errWords(v, s.l), url: "/", tag: "err" }));
}
/* ---------- Version 7.4 · is everything up? ----------
   Every 5 minutes: does each page answer, and does each database? One failure can be a hiccup, so each thing is tried twice, and only two checks in a
   row (5 to 10 minutes) send an alert. There's one alert when it stops and one when it's back. "limit" is Firebase saying the free amount for the day
   ran out. The table "up" keeps the time of the last check (the line "-") and a line for each thing that isn't answering. It asks for as little as it
   can, because Cloudflare's free plan gives each run 10 milliseconds of work; what each page says inside is checked once an hour from GitHub. */
export const UP = [
  { id: "madera-pos", n: "Madera POS", u: "https://maderapos.pages.dev/" },
  { id: "madera-pickup", n: "Madera Pickup", u: "https://maderapos.pages.dev/order/" },
  { id: "taburete-pos", n: "Taburete POS", u: "https://eltaburete-maderapos.jortizmadera.workers.dev/" },
  { id: "taburete-pickup", n: "Taburete Pickup", u: "https://eltaburete-pickup.jortizmadera.workers.dev/" },
  { id: "taburete-menu", n: { en: "Taburete's website", es: "La web de Taburete", fr: "Le site de Taburete", pt: "O site do Taburete" }, u: "https://taburete-menu.jortizmadera.workers.dev/" },
  { id: "madera-data", db: "m", n: { en: "Madera's database", es: "La base de datos de Madera", fr: "La base de données de Madera", pt: "O banco de dados do Madera" } },
  { id: "taburete-data", db: "t", n: { en: "Taburete's database", es: "La base de datos de Taburete", fr: "La base de données de Taburete", pt: "O banco de dados do Taburete" } }
];
async function upLook(x) {      /* "" when it answers well, or why not */
  const c = new AbortController(), t = setTimeout(() => c.abort(), 15000), P = x.db && PROJ[x.db], h = { "user-agent": "Mozilla/5.0 (compatible; Madera up check)", "cache-control": "no-cache" };
  try {
    if (!P) { const r = await fetch(x.u, { method: "HEAD", signal: c.signal, headers: h }); return r.status !== 200 ? "answered " + r.status : /text\/html/.test(r.headers.get("content-type") || "") ? "" : "answered something else"; }
    const r = await fetch(`https://firestore.googleapis.com/v1/projects/${P.id}/databases/(default)/documents/${x.db === "m" ? "biz/up-check/pub/menu" : "pub/menu"}?key=${P.key}&mask.fieldPaths=v`, { signal: c.signal, headers: h });
    if (r.body) await r.body.cancel().catch(() => {}); return r.status === 429 ? "limit" : r.status >= 500 ? "answered " + r.status : "";      /* any other answer, even "there's no such record", means the database is there */
  } catch (e) { return e && e.name === "AbortError" ? "took more than 15 seconds" : "didn't answer"; } finally { clearTimeout(t); }
}
export function upWords(l, list, back, now) {
  l = LOC[l] ? l : "es"; const nm = x => typeof x.n === "string" ? x.n : x.n[l], one = list.length === 1 ? nm(list[0]) : "", all = list.length > 5 ? list.slice(0, 4).map(nm).join(", ") + { en: " and ", es: " y ", fr: " et ", pt: " e " }[l] + (list.length - 4) + { en: " more", es: " más", fr: " de plus", pt: " mais" }[l] : list.map(nm).join(", "), t = clock(Math.min(...list.map(x => x.since)), l), min = Math.max(5, Math.round((now - Math.min(...list.map(x => x.since))) / MIN));
  const long = min < 100 ? { en: min + " minutes", es: min + " minutos", fr: min + " minutes", pt: min + " minutos" }[l] : { en: Math.round(min / 60) + " hours", es: Math.round(min / 60) + " horas", fr: Math.round(min / 60) + " heures", pt: Math.round(min / 60) + " horas" }[l], db = list.some(x => x.db);
  if (back) return { title: one ? { en: `${one} is working again`, es: `${one} ya funciona otra vez`, fr: `${one} fonctionne à nouveau`, pt: `${one} voltou a funcionar` }[l] : { en: "Working again", es: "Ya funcionan otra vez", fr: "De nouveau en marche", pt: "Voltaram a funcionar" }[l],
    body: one ? { en: `It didn't answer for about ${long}.`, es: `Estuvo sin responder cerca de ${long}.`, fr: `Sans réponse pendant environ ${long}.`, pt: `Ficou sem responder por cerca de ${long}.` }[l]
              : all + ". " + { en: `They didn't answer for about ${long}.`, es: `Estuvieron sin responder cerca de ${long}.`, fr: `Sans réponse pendant environ ${long}.`, pt: `Ficaram sem responder por cerca de ${long}.` }[l] };
  if (one && list[0].why === "limit") return { title: { en: `${one} reached today's free limit`, es: `${one} llegó al límite gratis de hoy`, fr: `${one} a atteint la limite gratuite du jour`, pt: `${one} chegou ao limite grátis de hoje` }[l],
    body: { en: "The POS keeps selling on each device and sends it later. Online orders wait until it opens again, early in the morning.", es: "El POS sigue vendiendo en cada equipo y lo envía después. Las órdenes en línea esperan hasta que abra otra vez, de madrugada.", fr: "Le POS continue de vendre sur chaque appareil et enverra tout plus tard. Les commandes en ligne attendent sa réouverture, tôt le matin.", pt: "O POS continua vendendo em cada aparelho e envia depois. Os pedidos online esperam até reabrir, de madrugada." }[l] };
  const pos = db ? { en: " The POS keeps selling on each device.", es: " El POS sigue vendiendo en cada equipo.", fr: " Le POS continue de vendre sur chaque appareil.", pt: " O POS continua vendendo em cada aparelho." }[l] : "";
  return { title: one ? { en: `${one} isn't answering`, es: `${one} no responde`, fr: `${one} ne répond pas`, pt: `${one} não está respondendo` }[l] : { en: "Several things aren't answering", es: "Varias cosas no responden", fr: "Plusieurs choses ne répondent pas", pt: "Várias coisas não estão respondendo" }[l],
    body: (one ? "" : all + ". ") + { en: `Since ${t}. You'll get another alert when it's back.`, es: `Desde ${las(t)}. Recibirás otra alerta cuando vuelva.`, fr: `Depuis ${t}. Vous recevrez une autre alerte à son retour.`, pt: `Desde as ${t}. Você recebe outro alerta quando voltar.` }[l] + pos };
}
export async function upCheck(env, now = Date.now(), wait = 15000) {
  const got = await Promise.all(UP.map(async x => { if (!(await upLook(x))) return ""; await new Promise(ok => setTimeout(ok, wait)); return upLook(x); }));
  const [, r] = await env.DB.batch([env.DB.prepare("INSERT OR REPLACE INTO up (id, bad, since, told, why, at) VALUES ('-', 0, 0, 0, '', ?1)").bind(now), env.DB.prepare("SELECT id, bad, since, told FROM up WHERE bad > 0")]);
  const was = new Map(r.results.map(x => [x.id, x])); if (!was.size && got.every(x => !x)) return;      /* almost always: all is well */
  const rows = UP.map((x, i) => { const o = was.get(x.id) || { bad: 0, since: now, told: 0 }; return { ...x, why: got[i], bad: got[i] ? o.bad + 1 : 0, since: o.since, told: o.told }; }).filter(x => x.bad || was.has(x.id));
  const down = rows.filter(x => x.bad > 1 && !x.told), back = rows.filter(x => !x.bad && x.told);
  if (down.length || back.length) {
    const list = await posList(env, "up", "all"), tell = async (l, b) => !l.length || !list.length || await fanout(env, "up", "all", list, s => ({ ...upWords(s.l, l, b, now), url: "/", tag: b ? "up-back" : "up-down" })) > 0;
    if (await tell(down, false)) for (const x of down) x.told = now;      /* if no device could be reached, it tries again in 5 minutes */
    await tell(back, true);
  }
  await env.DB.batch(rows.map(x => x.bad ? env.DB.prepare("INSERT OR REPLACE INTO up (id, bad, since, told, why, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)").bind(x.id, x.bad, x.since, x.told, x.why, now) : env.DB.prepare("DELETE FROM up WHERE id = ?1").bind(x.id)));
}
/* whoever runs Madera POS: a member of the business in HOME_BIZ, or an account listed in "operators" in Firebase. El Taburete: every device of the shop */
async function runsIt(env, p, b, t) {
  if (p === "t" || (env.HOME_BIZ && b === env.HOME_BIZ)) return true;
  const r = await tf(`https://firestore.googleapis.com/v1/projects/${PROJ.m.id}/databases/(default)/documents/operators/${jwtUid(t)}`, { headers: { Authorization: "Bearer " + t } }); return r.status === 200;
}
async function upRoute(req, env, p, b, q) {
  if (!env.DB || !(await runsIt(env, p, b, q.t))) return out(req, 200, { can: false });
  let list = await posList(env, "up", "all");
  if (typeof q.on === "boolean") {
    const s = q.sub || {}, k = s.keys || {}; list = list.filter(x => x.dev !== q.dev);
    if (q.on) {
      if (!okEndpoint(s.endpoint) || typeof k.p256dh !== "string" || typeof k.auth !== "string" || k.p256dh.length > 120 || k.auth.length > 40) return out(req, 400, { error: "sub" });
      list = [{ dev: q.dev, e: s.endpoint, k: { p256dh: k.p256dh, auth: k.auth }, l: LOC[q.l] ? q.l : "es", at: Date.now() }, ...list].slice(0, 15);
    }
    await env.SUBS.put(posKey("up", "all"), JSON.stringify({ subs: list }));
  }
  const [r, e] = (await env.DB.batch([env.DB.prepare("SELECT id, bad, since, at FROM up"), env.DB.prepare("SELECT m, v, u, SUM(n) AS n, MAX(t) AS t FROM errs WHERE t > ?1 GROUP BY m, v ORDER BY t DESC LIMIT 10").bind(Date.now() - 14 * DAY)])).map(x => x.results);
  return out(req, 200, { can: true, errs: e, on: list.some(x => x.dev === q.dev), at: Math.max(0, ...r.map(x => x.at)), down: r.filter(x => x.bad > 1).map(x => { const i = UP.find(y => y.id === x.id); return { n: i ? i.n : x.id, since: x.since }; }) });
}
async function posRoute(req, env, path) {
  const q = await readJson(req), p = String(q.p || ""), b = p === "t" ? "tbt" : String(q.b || "");
  if (!PROJ[p] || !/^[A-Za-z0-9_-]{2,64}$/.test(b)) return out(req, 400, { error: "ids" });
  if (path === "/pos-new") {
    const o = String(q.o || ""); if (!okIds(p, b, o)) return out(req, 400, { error: "ids" });
    const d = await order(p, b, o);
    if (!d || d.status !== "new" || !d.at || Date.now() - d.at > 20 * 60000) return out(req, 200, { sent: 0 });
    const dk = `n|${p}|${b}|${o}`; if (await env.SUBS.get(dk)) return out(req, 200, { sent: 0, dup: true });
    await env.SUBS.put(dk, "1", { expirationTtl: 86400 });
    const list = (await posList(env, p, b)).filter(s => s.online && fresh(s));
    return out(req, 200, { sent: await fanout(env, p, b, list, s => ({ ...newWords(d, s.l), url: "/", tag: "new-" + o })) });
  }
  if (!okDev(q.dev)) return out(req, 400, { error: "dev" });
  if (!(await isMember(p, b, q.t))) return out(req, 403, { error: "auth" });
  if (path === "/pos-up") return await upRoute(req, env, p, b, q);
  if (path === "/pos-errs") {
    if (!env.DB) return out(req, 200, { list: [] });
    if (q.clear) { await env.DB.prepare("DELETE FROM errs WHERE b = ?1").bind(p + ":" + b).run(); return out(req, 200, { list: [] }); }
    const r = await env.DB.prepare("SELECT m, v, u, n, t FROM errs WHERE b = ?1 AND t > ?2 AND v NOT LIKE 'Madera POS %' AND v NOT LIKE 'Taburete POS %' ORDER BY t DESC LIMIT 20").bind(p + ":" + b, Date.now() - 14 * DAY).all();
    return out(req, 200, { list: r.results });
  }
  if (path === "/pos-sub") {
    let list = (await posList(env, p, b)).filter(s => s.dev !== q.dev);
    const s = q.sub || null, k = (s && s.keys) || {};
    if (s && (q.paid || q.online)) {
      if (!okEndpoint(s.endpoint) || typeof k.p256dh !== "string" || typeof k.auth !== "string" || k.p256dh.length > 120 || k.auth.length > 40) return out(req, 400, { error: "sub" });
      list = [{ dev: q.dev, e: s.endpoint, k: { p256dh: k.p256dh, auth: k.auth }, paid: !!q.paid, online: !!q.online, l: ["es", "en", "fr", "pt"].includes(q.l) ? q.l : "es", at: Date.now() }, ...list].slice(0, 25);
    }
    await env.SUBS.put(posKey(p, b), JSON.stringify({ subs: list }));
    return out(req, 200, { ok: true, devices: list.length });
  }
  if (path === "/pos-test") {
    let at = [p, b], me = (await posList(env, p, b)).filter(s => s.dev === q.dev);
    if (!me.length) { at = ["up", "all"]; me = (await posList(env, ...at)).filter(s => s.dev === q.dev); }      /* a device that only wants to know if something stops working */
    if (!me.length) return out(req, 404, { error: "not on" });
    return out(req, 200, { sent: await fanout(env, ...at, me, s => { const w = TESTW[s.l] || TESTW.es; return { title: w[0], body: w[1], url: "/", tag: "test" }; }) });
  }
  if (path === "/pos-paid") {
    const pay = { no: String(q.no == null ? "" : q.no).slice(0, 8), total: Math.min(1e9, Math.max(0, Math.round(Number(q.total) || 0))), m: String(q.m || "").slice(0, 20), card: String(q.card || "").slice(0, 20), who: String(q.who || "").slice(0, 30), lbl: String(q.lbl || "").slice(0, 40) };
    const list = (await posList(env, p, b)).filter(s => s.paid && s.dev !== q.dev && fresh(s));
    return out(req, 200, { sent: await fanout(env, p, b, list, s => ({ ...paidWords(pay, s.l), url: "/", tag: "paid-" + pay.no + "-" + pay.total })) });
  }
  return out(req, 404, { error: "not found" });
}

/* ---------- Version 8.2 · the pictures of the items ----------
   The POS already made them small (about 200 KB, and 30 KB for the lists). A picture never changes: another picture gets another code, so phones can keep it.
   Cloudflare's free plan lets this write 1,000 times a day, and each picture takes 2: so 150 a day for one business, and 350 for all together. */
const PIC = { big: 420000, small: 90000, day: 150, all: 350, room: 1200 };
export const picKind = u => u[0] === 0xff && u[1] === 0xd8 && u[2] === 0xff ? "image/jpeg" : u[0] === 82 && u[1] === 73 && u[2] === 70 && u[3] === 70 && u[8] === 87 && u[9] === 69 && u[10] === 66 && u[11] === 80 ? "image/webp" : "";      /* what the file really is, not what it says */
const picKV = (p, b, id) => `pic|${p}|${b}|${id}`;
async function picAdd(req, env) {
  if (+(req.headers.get("content-length") || 0) > PIC.big + PIC.small + 9000) return out(req, 413, { error: "big" });
  let f; try { f = await req.formData(); } catch (e) { return out(req, 400, { error: "form" }); }
  const p = String(f.get("p") || ""), b = p === "t" ? "tbt" : String(f.get("b") || ""), t = f.get("t"), L = f.get("l"), S = f.get("s");
  if (!PROJ[p] || !/^[A-Za-z0-9_-]{2,64}$/.test(b)) return out(req, 400, { error: "ids" });
  if (!okDev(f.get("dev"))) return out(req, 400, { error: "dev" });
  if (!L || !S || typeof L === "string" || typeof S === "string") return out(req, 400, { error: "picture" });
  if (L.size > PIC.big || S.size > PIC.small) return out(req, 413, { error: "big" });
  const l = await L.arrayBuffer(), s = await S.arrayBuffer(), lk = picKind(new Uint8Array(l, 0, Math.min(12, l.byteLength))), sk = picKind(new Uint8Array(s, 0, Math.min(12, s.byteLength)));
  if (l.byteLength < 100 || s.byteLength < 100 || !lk || !sk) return out(req, 400, { error: "picture" });
  if (!(await isMember(p, b, t))) return out(req, 403, { error: "auth" });
  if (!env.DB) return out(req, 503, { error: "off" });
  const now = Date.now(), biz = p + ":" + b, r = await env.DB.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(t > ?2), 0) AS d, (SELECT COUNT(*) FROM pics WHERE t > ?2) AS a FROM pics WHERE b = ?1").bind(biz, now - DAY).first();
  if (r.d >= PIC.day || r.a >= PIC.all) return out(req, 429, { error: "many" });
  if (r.n >= PIC.room) return out(req, 429, { error: "full" });
  const id = [...crypto.getRandomValues(new Uint8Array(9))].map(x => x.toString(16).padStart(2, "0")).join(""), k = picKV(p, b, id);
  await env.DB.prepare("INSERT INTO pics (id, b, n, t) VALUES (?1, ?2, ?3, ?4)").bind(id, biz, l.byteLength + s.byteLength, now).run();
  try { await Promise.all([env.SUBS.put(k, l, { metadata: { k: lk } }), env.SUBS.put(k + "-s", s, { metadata: { k: sk } })]); }
  catch (e) { await env.DB.prepare("DELETE FROM pics WHERE id = ?1").bind(id).run().catch(() => {}); throw e; }
  return out(req, 200, { id });
}
async function picGet(req, env, path) {
  const m = /^\/pic\/([mt])\/([A-Za-z0-9_-]{2,64})\/([a-z0-9]{12,24}(?:-s)?)$/.exec(path), no = () => new Response("", { status: 404, headers: { "access-control-allow-origin": "*", "cache-control": "no-store" } });
  if (!m) return no(); const r = await env.SUBS.getWithMetadata(picKV(m[1], m[2], m[3]), "stream"), k = r && r.metadata && r.metadata.k;
  if (!r || !r.value || !["image/jpeg", "image/webp"].includes(k)) return no();
  return new Response(r.value, { headers: { "content-type": k, "cache-control": "public, max-age=31536000, immutable", "access-control-allow-origin": "*", "cross-origin-resource-policy": "cross-origin", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } });
}
/* only when the business is closed for good, and only its owner: Firebase says both */
async function picWipe(req, env) {
  const q = await readJson(req), b = String(q.b || ""), t = q.t;
  if (q.p !== "m" || !/^[A-Za-z0-9_-]{2,64}$/.test(b) || typeof t !== "string" || t.length > 4096 || t.split(".").length !== 3) return out(req, 400, { error: "ids" });
  const r = await tf(`https://firestore.googleapis.com/v1/projects/${PROJ.m.id}/databases/(default)/documents/biz/${b}`, { headers: { Authorization: "Bearer " + t } }), f = r.status === 200 ? (await r.json()).fields || {} : {};
  if (val(f.closed) !== true || !val(f.ownerUid) || val(f.ownerUid) !== jwtUid(t)) return out(req, 403, { error: "auth" });
  if (!env.DB) return out(req, 503, { error: "off" });
  const l = (await env.DB.prepare("SELECT id FROM pics WHERE b = ?1 ORDER BY t LIMIT 20").bind("m:" + b).all()).results;
  for (const x of l) await Promise.all([env.SUBS.delete(picKV("m", b, x.id)), env.SUBS.delete(picKV("m", b, x.id) + "-s")]);
  if (l.length) await env.DB.batch(l.map(x => env.DB.prepare("DELETE FROM pics WHERE id = ?1").bind(x.id)));
  if (l.length < 20) { await env.SUBS.delete(posKey("m", b)); await env.DB.batch(["errs", "hits"].map(x => env.DB.prepare(`DELETE FROM ${x} WHERE b = ?1`).bind("m:" + b))); }      /* Version 8.8 · nothing of it stays here */
  return out(req, 200, { gone: l.length, more: l.length === 20 });
}

/* ---------- small helpers ---------- */
const okIds = (p, b, o) => PROJ[p] && /^[A-Za-z0-9_-]{2,64}$/.test(b) && /^[A-Za-z0-9_-]{8,40}$/.test(o);
const okEndpoint = e => { try { const u = new URL(e); return u.protocol === "https:" && PUSH_HOSTS.some(r => r.test(u.hostname)); } catch (x) { return false; } };
const kvKey = (p, b, o) => `s|${p}|${b}|${o}`;
function cors(req) { const o = req.headers.get("Origin") || ""; return ORIGINS.some(r => r.test(o)) ? { "Access-Control-Allow-Origin": o, "Vary": "Origin" } : {}; }
const out = (req, code, obj) => new Response(JSON.stringify(obj || {}), { status: code, headers: { "content-type": "application/json", "cache-control": "no-store", ...cors(req) } });
async function readJson(req) { const t = await req.text(); if (t.length > 4000) throw new Error("too big"); return JSON.parse(t); }

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...cors(req), "Access-Control-Allow-Methods": "POST, GET", "Access-Control-Allow-Headers": "content-type", "Access-Control-Max-Age": "86400" } });
    try {
      if (url.pathname === "/key" && req.method === "GET") return out(req, 200, { key: (await vapid(env)).pub });

      if (url.pathname === "/sub" && req.method === "POST") {
        const q = await readJson(req), p = String(q.p || ""), b = p === "t" ? "tbt" : String(q.b || ""), o = String(q.o || "");
        if (!okIds(p, b, o)) return out(req, 400, { error: "ids" });
        const s = q.sub || {}, k = s.keys || {};
        if (!okEndpoint(s.endpoint) || typeof k.p256dh !== "string" || typeof k.auth !== "string" || k.p256dh.length > 120 || k.auth.length > 40) return out(req, 400, { error: "sub" });
        const d = await order(p, b, o);
        if (!d) return out(req, 404, { error: "order" });
        if (["done", "cxl", "dec"].includes(d.status)) return out(req, 409, { error: "finished" });
        const key = kvKey(p, b, o), cur = JSON.parse(await env.SUBS.get(key) || "null") || { subs: [] };
        cur.subs = [{ e: s.endpoint, k: { p256dh: k.p256dh, auth: k.auth } }, ...cur.subs.filter(x => x.e !== s.endpoint)].slice(0, 3);
        cur.l = ["es", "en", "fr", "pt"].includes(q.l) ? q.l : (d.lang || "es");
        cur.n = String(q.n || "").slice(0, 40);
        cur.u = typeof q.u === "string" && /^\/(?!\/)[A-Za-z0-9_\-\/?=&.]{0,120}$/.test(q.u) ? q.u : "/";
        if (!cur.last) cur.last = d.status;
        await env.SUBS.put(key, JSON.stringify(cur), { expirationTtl: TTL_DAYS * 86400 });
        return out(req, 200, { ok: true, status: d.status });
      }

      if (url.pathname === "/notify" && req.method === "POST") {
        const q = await readJson(req), p = String(q.p || ""), b = p === "t" ? "tbt" : String(q.b || ""), o = String(q.o || "");
        if (!okIds(p, b, o)) return out(req, 400, { error: "ids" });
        const key = kvKey(p, b, o), cur = JSON.parse(await env.SUBS.get(key) || "null");
        if (!cur || !cur.subs || !cur.subs.length) return out(req, 200, { sent: 0 });
        const d = await order(p, b, o);
        if (!d || ["done", "cxl"].includes(d.status)) { await env.SUBS.delete(key); return out(req, 200, { sent: 0 }); }
        if (!["acc", "rdy", "dec"].includes(d.status) || d.status === cur.last) return out(req, 200, { sent: 0 });
        const msg = { ...words(d, cur.l, cur.n), url: cur.u, tag: "order-" + o };
        cur.last = d.status;
        let sent = 0; const st = await Promise.all(cur.subs.map(s => sendPush(s, msg, env).catch(() => 0))), keep = cur.subs.filter((s, i) => { if (st[i] >= 200 && st[i] < 300) sent++; return st[i] !== 404 && st[i] !== 410; });
        cur.subs = keep;
        if (d.status === "dec" || !keep.length) await env.SUBS.delete(key);
        else await env.SUBS.put(key, JSON.stringify(cur), { expirationTtl: TTL_DAYS * 86400 });
        return out(req, 200, { sent });
      }

      if (url.pathname.startsWith("/pic/") && (req.method === "GET" || req.method === "HEAD")) return await picGet(req, env, url.pathname);
      if (url.pathname === "/pic" && req.method === "POST") return await picAdd(req, env);
      if (url.pathname === "/pic-wipe" && req.method === "POST") return await picWipe(req, env);
      if (url.pathname === "/ticket" && req.method === "POST") return await ticketRoute(req, env, ctx);
      if (url.pathname === "/err" && req.method === "POST") return await errRoute(req, env, ctx);
      if (req.method === "POST" && ["/pos-sub", "/pos-test", "/pos-paid", "/pos-new", "/pos-errs", "/pos-up"].includes(url.pathname)) return await posRoute(req, env, url.pathname);
      if (url.pathname === "/up" && req.method === "GET") { const r = await env.DB.prepare("SELECT MAX(at) AS at, SUM(bad > 1) AS down FROM up").first(); return out(req, 200, { at: r.at || 0, down: r.down || 0 }); }
      if (url.pathname === "/") return new Response("Madera alerts", { headers: { "content-type": "text/plain" } });
      return out(req, 404, { error: "not found" });
    } catch (e) {
      return out(req, 500, { error: String(e && e.message || e).slice(0, 120) });
    }
  },
  async scheduled(ev, env, ctx) { ctx.waitUntil(upCheck(env)); }
};
