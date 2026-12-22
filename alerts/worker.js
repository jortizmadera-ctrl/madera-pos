/* Madera alerts · Version 6.3
   Sends a phone notification to a pickup customer when their order is accepted, ready, or declined.
   Serves Madera Pickup (every Madera POS business) and TBT Pickup (El Taburete).
   - POST /sub     {p, b, o, sub, l, n, u}  the pickup page saves this phone for one order
   - POST /notify  {p, b, o}                the POS says "this order changed"; the real status is read from Firebase
   - GET  /key                              the public key the pickup pages use
   The message always comes from the order's real status in Firebase, so a call to /notify can't send made-up text. */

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
async function sendPush(sub, msg, env) {
  const body = await encryptPush(enc.encode(JSON.stringify(msg)), sub.k.p256dh, sub.k.auth);
  const r = await fetch(sub.e, { method: "POST", body, headers: { Authorization: await vapidHeader(sub.e, env), "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "3600", Urgency: "high" } });
  return r.status;
}

/* ---------- the order, read straight from Firebase ---------- */
const val = f => !f ? null : "stringValue" in f ? f.stringValue : "integerValue" in f ? Number(f.integerValue) : "doubleValue" in f ? f.doubleValue : "booleanValue" in f ? f.booleanValue : null;
async function order(p, b, o) {
  const P = PROJ[p];
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${P.id}/databases/(default)/documents/${P.path(b, o)}?key=${P.key}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("firestore " + r.status);
  const f = (await r.json()).fields || {};
  return { status: val(f.status), no: val(f.no), eta: val(f.eta), lang: val(f.lang) };
}

/* ---------- the words on the phone ---------- */
const LOC = { es: "es-PR", en: "en-US", fr: "fr-FR", pt: "pt-BR" };
function words(d, l, shop) {
  l = LOC[l] ? l : "es";
  const t = typeof d.eta === "number" && d.eta > 0 ? new Intl.DateTimeFormat(LOC[l], { hour: "numeric", minute: "2-digit", timeZone: "America/Puerto_Rico" }).format(new Date(d.eta)) : "";
  const W = {
    acc: t ? { es: `¡Tu orden fue aceptada! Estará lista cerca de las ${t}.`, en: `Your order was accepted! It'll be ready around ${t}.`, fr: `Votre commande est acceptée ! Elle sera prête vers ${t}.`, pt: `Seu pedido foi aceito! Vai ficar pronto por volta das ${t}.` }
           : { es: "¡Tu orden fue aceptada! Ya la estamos preparando.", en: "Your order was accepted! We're making it now.", fr: "Votre commande est acceptée ! Nous la préparons.", pt: "Seu pedido foi aceito! Já estamos preparando." },
    rdy: { es: "¡Tu orden está lista! Ya puedes pasar a recogerla.", en: "Your order is ready! You can come pick it up.", fr: "Votre commande est prête ! Vous pouvez venir la chercher.", pt: "Seu pedido está pronto! Já pode vir buscar." },
    dec: { es: "Lo sentimos, el restaurante no pudo aceptar tu orden. Abre la página para ver por qué.", en: "Sorry, the restaurant couldn't take your order. Open the page to see why.", fr: "Désolé, le restaurant n'a pas pu accepter votre commande. Ouvrez la page pour voir pourquoi.", pt: "Desculpe, o restaurante não pôde aceitar seu pedido. Abra a página para ver o motivo." }
  };
  const no = d.no ? ` · #${d.no}` : "";
  return { title: (shop || "Pickup") + no, body: W[d.status][l] };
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
        let sent = 0; const keep = [];
        for (const s of cur.subs) {
          try { const st = await sendPush(s, msg, env); if (st >= 200 && st < 300) sent++; if (st !== 404 && st !== 410) keep.push(s); }
          catch (e) { keep.push(s); }
        }
        cur.subs = keep;
        if (d.status === "dec" || !keep.length) await env.SUBS.delete(key);
        else await env.SUBS.put(key, JSON.stringify(cur), { expirationTtl: TTL_DAYS * 86400 });
        return out(req, 200, { sent });
      }

      if (url.pathname === "/") return new Response("Madera alerts", { headers: { "content-type": "text/plain" } });
      return out(req, 404, { error: "not found" });
    } catch (e) {
      return out(req, 500, { error: String(e && e.message || e).slice(0, 120) });
    }
  }
};
