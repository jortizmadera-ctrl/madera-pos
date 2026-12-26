/* A small stand-in for Cloudflare, so the alerts service can be tested on any computer: its D1 database (Node has SQLite built in), its KV store, and a way to send it requests. */
import { DatabaseSync } from "node:sqlite";
export function d1() {
  const db = new DatabaseSync(":memory:");
  const prepare = (sql, args = []) => {
    const now = () => { const a = {}; for (const [, n] of sql.matchAll(/\?(\d+)/g)) { if (args[n - 1] === undefined) throw new Error("D1_TYPE_ERROR: a value is missing for ?" + n); a["p" + n] = args[n - 1]; } return { results: db.prepare(sql.replace(/\?(\d+)/g, ":p$1")).all(a).map(r => ({ ...r })), success: true }; };
    return { now, bind: (...v) => prepare(sql, v), all: async () => now(), run: async () => now(), first: async () => now().results[0] || null };
  };
  return { prepare, batch: async l => { db.exec("BEGIN"); try { const r = l.map(x => x.now()); db.exec("COMMIT"); return r; } catch (e) { db.exec("ROLLBACK"); throw e; } } };
}
export function kv() {      /* text stays text; a picture stays bytes, with its notes (metadata) next to it */
  const m = new Map(), notes = new Map(), as = (v, t) => t === "stream" ? new Response(v).body : t === "arrayBuffer" ? new Uint8Array(v).buffer : String(v);
  return { get: async (k, t) => m.has(k) ? as(m.get(k), t) : null, getWithMetadata: async (k, t) => ({ value: m.has(k) ? as(m.get(k), t) : null, metadata: notes.get(k) || null }),
    put: async (k, v, o) => { m.set(k, v instanceof ArrayBuffer ? new Uint8Array(v.slice(0)) : String(v)); if (o && o.metadata) notes.set(k, JSON.parse(JSON.stringify(o.metadata))); else notes.delete(k); }, delete: async k => { m.delete(k); notes.delete(k); }, m };
}
/* a pretend phone that gets notifications: it opens them the way a real one does (RFC 8291) */
export async function phonePush(name) {
  const EC = { name: "ECDH", namedCurve: "P-256" }, sub = crypto.subtle, cat = (...a) => Buffer.concat(a.map(x => Buffer.from(x))), kp = await sub.generateKey(EC, true, ["deriveBits"]), pub = Buffer.from(await sub.exportKey("raw", kp.publicKey)), auth = Buffer.from(crypto.getRandomValues(new Uint8Array(16)));
  const hk = async (salt, ikm, info, n) => new Uint8Array(await sub.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, await sub.importKey("raw", ikm, "HKDF", false, ["deriveBits"]), n * 8));
  return { endpoint: "https://web.push.apple.com/" + name, toJSON() { return { endpoint: this.endpoint, keys: { p256dh: pub.toString("base64url"), auth: auth.toString("base64url") } }; },
    async read(body) { const b = Buffer.from(body), salt = b.subarray(0, 16), as = b.subarray(21, 21 + b[20]), shared = await sub.deriveBits({ name: "ECDH", public: await sub.importKey("raw", as, EC, false, []) }, kp.privateKey, 256), ikm = await hk(auth, shared, cat("WebPush: info\0", pub, as), 32), key = await sub.importKey("raw", await hk(salt, ikm, cat("Content-Encoding: aes128gcm\0"), 16), "AES-GCM", false, ["decrypt"]);
      const t = Buffer.from(await sub.decrypt({ name: "AES-GCM", iv: await hk(salt, ikm, cat("Content-Encoding: nonce\0"), 12) }, key, b.subarray(21 + b[20]))); return JSON.parse(t.subarray(0, t.lastIndexOf(2)).toString()); } };
}
/* code: the text of worker.js · env: its settings · net: what answers when the service calls Firebase, a page or a push server. The answer's .mod has the service's own functions */
export async function service(code, env, net) {
  const mod = await import("data:text/javascript;base64," + Buffer.from(code).toString("base64")); globalThis.fetch = async (u, o) => net(new Request(u, o));
  const send = async (path, o = {}) => { const later = [], r = await mod.default.fetch(new Request("https://alerts.test" + path, o), env, { waitUntil: p => later.push(p), passThroughOnException() {} }); await Promise.all(later); return r; }; send.mod = mod; return send;
}
