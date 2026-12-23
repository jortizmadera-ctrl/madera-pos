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
export function kv() { const m = new Map(); return { get: async k => m.has(k) ? m.get(k) : null, put: async (k, v) => { m.set(k, String(v)); }, delete: async k => { m.delete(k); }, m }; }
/* code: the text of worker.js · env: its settings · net: what answers when the service calls Firebase or a push server */
export async function service(code, env, net) {
  const mod = await import("data:text/javascript;base64," + Buffer.from(code).toString("base64")); globalThis.fetch = async (u, o) => net(new Request(u, o));
  return async (path, o = {}) => { const later = [], r = await mod.default.fetch(new Request("https://alerts.test" + path, o), env, { waitUntil: p => later.push(p), passThroughOnException() {} }); await Promise.all(later); return r; };
}
