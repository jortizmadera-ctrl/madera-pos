/* The pretend Firebase, on the test side: one database and one list of accounts that several pages share, with real rules if you pass them (see rules.mjs). */
import { readFileSync } from "node:fs"; import { fileURLToPath } from "node:url"; import { ts } from "./time.mjs";
const LIB = readFileSync(fileURLToPath(new URL("./fake-firebase.js", import.meta.url)), "utf8");
const toRule = v => v === null || typeof v !== "object" ? v : "__ts" in v ? ts(v.__ts) : Array.isArray(v) ? v.map(toRule) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, toRule(x)]));
const stamp = (v, now) => v === null || typeof v !== "object" ? v : "__st" in v ? { __ts: now } : Array.isArray(v) ? v.map(x => stamp(x, now)) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, stamp(x, now)]));
const served = (l, v) => new Map((l.t === "d" ? [[l.path, v]] : v).map(([p, d]) => [p, JSON.stringify(d)]));      /* what a listener was given, for the bill */
const plain = v => v && typeof v === "object" && "__ts" in v ? v.__ts : v;
export class FakeFire {
  constructor({ rules = null, data = {}, users = [] } = {}) { this.rules = rules; this.db = new Map(Object.entries(data)); this.users = new Map(users.map(u => [u.uid, { emailVerified: true, prov: "password", displayName: "", ...u }])); this.mails = []; this.listeners = new Map(); this.down = false; this.log = []; this.n = 0; this.waiting = []; this.bill = null; this.off = new Map(); }
  /* what Google would count (switched on with f.bill = {}): every document of a list the first time and each time the connection comes back, then only the ones that change; an empty answer counts as one; and one for every 1,000 that are counted */
  _pay(what, n) { if (this.bill) { this.bill.n = (this.bill.n || 0) + n; this.bill[what] = (this.bill[what] || 0) + n; } }
  /* the internet is back: everything that was waiting goes through, in order */
  async resume() { this.down = false; for (const f of this.waiting.splice(0)) await f(); this._fan(); }
  _auth(s) { const u = s.uid && this.users.get(s.uid); return u ? { uid: u.uid, token: { email: u.email, email_verified: !!u.emailVerified } } : null; }
  _rules() { return new Map([...this.db].map(([k, v]) => [k, toRule(v)])); }
  _may(s, op, path) { if (!this.rules) return null; return this.rules.read(this._rules(), this._auth(s), op, path); }
  _list(path, k) { const deep = path.split("/").length; let l = [...this.db].filter(([p]) => p.startsWith(path + "/") && p.split("/").length === deep + 1); for (const c of k) { if (c.w) { const [f, o, v] = c.w, b = plain(v); l = l.filter(([, d]) => { const a = plain(f.split(".").reduce((x, y) => x == null ? x : x[y], d)); return a !== undefined && (o === "==" ? a === b : o === "!=" ? a !== b : o === ">" ? a > b : o === ">=" ? a >= b : o === "<" ? a < b : o === "<=" ? a <= b : o === "in" ? b.includes(a) : false); }); } if (c.o) l.sort((x, y) => (plain(x[1][c.o[0]]) > plain(y[1][c.o[0]]) ? 1 : -1) * (c.o[1] === "desc" ? -1 : 1)); if (c.l) l = l.slice(0, c.l); } return l; }
  _pub(u) { return u && { uid: u.uid, email: u.email, displayName: u.displayName || "", emailVerified: !!u.emailVerified, prov: u.prov }; }
  _fan() { if (this.down) return; for (const [id, l] of this.listeners) { if (this.off.has(l.pid)) continue; const v = l.t === "d" ? this.db.get(l.path) ?? null : this._list(l.path, l.k), j = JSON.stringify(v); if (j === l.last) continue; if (this.bill) { const was = l.was; l.was = served(l, v); this._pay(l.path.split("/").pop(), was ? [...l.was].filter(([p, d]) => was.get(p) !== d).length : Math.max(1, l.was.size)); } l.last = j; l.page.evaluate(([i, x]) => window.__fakePush && window.__fakePush(i, x), [id, v]).catch(() => this.listeners.delete(id)); } }
  async handle(s, page, m) {
    const no = (code, msg) => ({ code, msg }); this.log.push([m.op, m.path || (m.w || []).map(x => x.op + " " + x.path).join(", ") || ""]);
    if (this.down && !["whoami", "resume", "net", "unlisten"].includes(m.op)) { if (m.op === "listen") { this.listeners.set(m.id, { page, path: m.path, k: m.k, t: m.t, last: null, at: Date.now(), pid: m.pid }); return { v: "far" }; } return m.op === "write" ? new Promise(ok => this.waiting.push(() => this.handle(s, page, m).then(ok))) : no("unavailable"); }
    switch (m.op) {
      case "net": if (!m.on) this.off.set(m.pid, Date.now()); else { const at = this.off.get(m.pid); this.off.delete(m.pid); for (const l of this.listeners.values()) if (l.pid === m.pid) { if (this.bill && l.last && l.at < at) { l.was = l.was || served(l, JSON.parse(l.last)); this._pay("again", Math.max(1, l.was.size)); } l.last = null; } setTimeout(() => this._fan(), 0); } return { v: null };      /* a page switches its own connection off and on */
      case "agg": { const d = this._may(s, "list", m.path + "/x"); if (d) return no("permission-denied", d); const l = this._list(m.path, m.k), o = {}; for (const [k, a] of Object.entries(m.spec)) { o[k] = a.count ? l.length : l.reduce((t, [, x]) => t + (typeof x[a.sum] === "number" ? x[a.sum] : 0), 0); this._pay("counted", Math.max(1, Math.ceil(l.length / 1000))); } return { v: o }; }
      case "get": { const d = this._may(s, "get", m.path); this._pay("one", 1); return d ? no("permission-denied", d) : { v: this.db.get(m.path) ?? null }; }
      case "list": { const d = this._may(s, "list", m.path + "/x"); const l = d ? [] : this._list(m.path, m.k); this._pay("asked", Math.max(1, l.length)); return d ? no("permission-denied", d) : { v: l }; }
      case "listen": { const d = this._may(s, m.t === "d" ? "get" : "list", m.t === "d" ? m.path : m.path + "/x"); if (d) return no("permission-denied", d); this.listeners.set(m.id, { page, path: m.path, k: m.k, t: m.t, last: null, at: Date.now(), pid: m.pid }); setTimeout(() => this._fan(), 0); return { v: null }; }
      case "unlisten": this.listeners.delete(m.id); return { v: null };
      case "write": {
        const now = Date.now(); if (m.seen) for (const [p, j] of Object.entries(m.seen)) if (JSON.stringify(this.db.get(p) ?? null) !== j) return no("aborted");
        const w = m.w.map(x => ({ op: x.op, path: x.path, data: x.data ? stamp(x.op === "set" && x.merge ? { ...(this.db.get(x.path) || {}), ...x.data } : x.data, now) : null }));
        if (this.rules) { const d = this.rules.write(this._rules(), this._auth(s), w.map(x => ({ ...x, data: x.data && toRule(x.data) })), now); if (d) return no(d === "NOT_FOUND" ? "not-found" : "permission-denied", d); } else for (const x of w) if (x.op === "update" && !this.db.has(x.path)) return no("not-found");
        for (const x of w) x.op === "delete" ? this.db.delete(x.path) : this.db.set(x.path, x.op === "update" ? { ...this.db.get(x.path), ...x.data } : x.data); this._fan(); return { v: null };
      }
      case "whoami": return { v: this._pub(this.users.get(s.uid)) || null };
      case "resume": { const u = this.users.get(m.uid); s.uid = u ? u.uid : null; return { v: this._pub(u) || null }; }
      case "signIn": { const u = [...this.users.values()].find(x => x.email === m.email && x.prov === "password"); if (!u || u.pw !== m.pw) return no("auth/invalid-credential"); s.uid = u.uid; return { v: this._pub(u) }; }
      case "signUp": { if ([...this.users.values()].some(x => x.email === m.email)) return no("auth/email-already-in-use"); const u = { uid: "newuser" + String(++this.n).padStart(4, "0"), email: m.email, pw: m.pw, prov: "password", emailVerified: false, displayName: "" }; this.users.set(u.uid, u); s.uid = u.uid; return { v: this._pub(u) }; }
      case "popup": { this.asked = m.q || {}; const u = [...this.users.values()].find(x => x.prov === m.prov && (!this.asked.login_hint || x.email === this.asked.login_hint) && (!this.pick || this.asked.login_hint || x.email === this.pick)); if (!u) return no("auth/popup-closed-by-user"); s.uid = u.uid; return { v: this._pub(u) }; }
      case "reauthPopup": { const u = this.users.get(s.uid); if (!u || u.prov !== m.prov) return no("auth/user-mismatch"); if (u.closePopup) return no("auth/popup-closed-by-user"); u.fresh = true; return { v: null }; }
      case "reauth": { const u = this.users.get(s.uid); if (!u || u.pw !== m.pw || u.email !== m.email) return no("auth/invalid-credential"); u.fresh = true; return { v: null }; }
      case "deleteUser": { const u = this.users.get(s.uid); if (!u) return no("auth/no-current-user"); if (!u.fresh) return no("auth/requires-recent-login"); this.users.delete(u.uid); s.uid = null; return { v: null }; }
      case "profile": { const u = this.users.get(s.uid); if (u) u.displayName = m.displayName; return { v: null }; }
      case "mail": this.mails.push({ kind: m.kind, to: m.email || (this.users.get(s.uid) || {}).email }); return { v: null };
      case "signOut": s.uid = null; return { v: null };
    }
    return no("unimplemented", m.op);
  }
  /* connect a browser context: the real library's addresses give the pretend one instead */
  async attach(ctx) {
    await ctx.exposeBinding("__fake", async ({ page }, j) => { page.__s = page.__s || {}; return JSON.stringify(await this.handle(page.__s, page, JSON.parse(j))); });
    await ctx.route(/^https:\/\/www\.gstatic\.com\/firebasejs\//, r => r.fulfill({ status: 200, headers: { "content-type": "application/javascript", "access-control-allow-origin": "*" }, body: /firebase-firestore\.js|firebase-auth\.js|firebase-app\.js/.test(r.request().url()) ? 'export * from "https://www.gstatic.com/firebasejs/fake/all.js";' : LIB }));
  }
}
