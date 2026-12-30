/* What every browser test needs: a small web server that behaves like Cloudflare (it redirects /index.html and hides .html), a phone-size or computer-size browser, and a practice business to sell in. */
import { createServer } from "node:http"; import { readFile } from "node:fs/promises"; import { existsSync, statSync } from "node:fs"; import { join, extname, resolve } from "node:path"; import { fileURLToPath } from "node:url"; import { chromium, webkit, devices } from "playwright"; import cfg from "../config.mjs"; import { FakeFire } from "./fake.mjs";
export { cfg, FakeFire };
const here = fileURLToPath(new URL("..", import.meta.url));
export const POS = process.env.SITE || resolve(here, cfg.posDir), PICKUP = process.env.SITE_PICKUP || process.env.SITE || resolve(here, cfg.pickupDir);
const CT = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml", ".webmanifest": "application/manifest+json" };
export async function serve(dir) {
  const rules = existsSync(join(dir, "_redirects")) ? (await readFile(join(dir, "_redirects"), "utf8")).split("\n").map(l => l.trim().split(/\s+/)).filter(a => a.length > 2) : [], st = { swap: null };
  const file = p => { const f = join(dir, p); return !p.includes("..") && existsSync(f) && statSync(f).isFile() ? f : null; };
  const srv = createServer(async (q, r) => {
    let p = decodeURIComponent(q.url.split("?")[0]); const qs = q.url.includes("?") ? "?" + q.url.split("?")[1] : "", go = u => { r.writeHead(308, { location: u + qs }); r.end(); };
    if (p.endsWith("/index.html")) return go(p.slice(0, -10)); if (p.endsWith(".html") && file(p)) return go(p.slice(0, -5));
    let f = p.endsWith("/") ? file(p + "index.html") : file(p) || file(p + ".html"), code = 200;
    if (!f) for (const [from, to] of rules) if (from.endsWith("*") ? p.startsWith(from.slice(0, -1)) : p === from) { f = file(to + ".html") || file(to); break; }
    if (!f) { f = file("404.html"); code = 404; }
    if (!f) { r.writeHead(404, { "content-type": "text/plain" }); return r.end("Not found"); }
    let body = await readFile(f); if (st.swap) body = st.swap(p, body);
    r.writeHead(code, { "content-type": CT[extname(f)] || "application/octet-stream", "cache-control": "no-cache" }); r.end(body);
  });
  await new Promise(ok => srv.listen(0, "127.0.0.1", ok)); return { url: "http://localhost:" + srv.address().port, port: srv.address().port, st, close: () => new Promise(ok => { srv.closeAllConnections(); srv.close(ok); }) };
}
const SAFARI = process.env.ENGINE === "webkit";      /* ENGINE=webkit runs the tests in the engine every browser on an iPhone uses */
export const browser = () => SAFARI ? webkit.launch() : chromium.launch({ executablePath: process.env.CHROME || undefined, args: ["--no-sandbox", "--host-resolver-rules=MAP *.test 127.0.0.1"] });
export async function phone(b, o = {}) {
  const base = o.wide ? { viewport: { width: 1200, height: 800 } } : { viewport: { width: o.w || 390, height: 844 }, isMobile: true, hasTouch: true, ...(SAFARI ? { userAgent: devices["iPhone 15"].userAgent, deviceScaleFactor: 3 } : {}) };
  const c = await b.newContext({ ...base, locale: "en-US", timezoneId: "America/Puerto_Rico", serviceWorkers: o.sw ? "allow" : "block", colorScheme: o.dark ? "dark" : "light", ...o.ctx }); if (!o.show) await c.addInitScript(() => { try { localStorage.setItem("madera-show-v1", "1"); } catch (e) {} }); if (SAFARI && !o.wide) await c.addInitScript(() => { Object.defineProperty(Navigator.prototype, "maxTouchPoints", { configurable: true, get: () => 5 }); });      /* a real iPhone says 5 fingers; this engine says 0 on Linux */
  if (!o.opening) await c.addInitScript(() => { try { if (!sessionStorage.getItem("ix-open")) for (const k of ["tbt-splash-seen", "indexpos-splash-seen"]) sessionStorage.setItem(k, "1"); } catch (e) {} });      /* the opening was already seen: it has its own tests (opening.test.mjs). opening: 1 brings it */
  if (o.init) await c.addInitScript(o.init); const pg = await c.newPage(), errors = []; pg.setDefaultTimeout(15000);
  pg.on("pageerror", e => { if (!/ResizeObserver loop/.test(String(e))) errors.push(String((e && e.stack) || e).slice(0, 300)); }); await c.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, r => r.abort()); return { c, pg, errors, close: () => c.close() };
}
export function suite(name) {
  const s = { n: 0, bad: 0, async test(t, f) { if (process.env.ONLY && !new RegExp(process.env.ONLY).test(t)) return; const t0 = Date.now(); try { await f(); s.n++; console.log(`ok   ${t} (${((Date.now() - t0) / 1000).toFixed(1)} s)`); } catch (e) { s.bad++; console.log("FAIL " + t + "\n     " + String((e && e.stack) || e).split("\n").slice(0, 12).join("\n     ")); } }, end() { console.log(`${name}: ${s.n} passed${s.bad ? `, ${s.bad} FAILED` : ""}`); process.exit(s.bad ? 1 : 0); } };
  console.log("\n# " + name); return s;
}
export const until = async (f, ms = 12000, what = "") => { const t = Date.now(); for (;;) { const v = await f(); if (v) return v; if (Date.now() - t > ms) throw new Error("Waited too long " + what); await new Promise(r => setTimeout(r, 80)); } };
export const typePin = async pg => { await pg.waitForFunction(() => !document.querySelector(".vwout"), null, { timeout: 20000 }); await pg.getByRole("button", { name: "1", exact: true }).first().waitFor({ state: "visible", timeout: 20000 }); for (const d of "1234") { await pg.getByRole("button", { name: d, exact: true }).first().click(); await pg.waitForTimeout(50); } await pg.waitForTimeout(500); };
/* the real Firebase rules, when this project has them (they are private, so only the private project does) */
export async function realRules() { const f = join(here, "..", "rules", cfg.app === "madera" ? "madera.rules" : "taburete.rules"); if (!existsSync(f)) return null; const { loadRules } = await import("./rules.mjs"); return loadRules((await readFile(f, "utf8")).replaceAll("{{TICKET_WORD}}", "test-word")); }
const now = Date.now(), DAY = 864e5;
/* a pretend cloud with one business in it: the owner Ana, a manager with a Google account and a shared tablet */
export const world = (o = {}) => new FakeFire({ rules: o.rules || null, users: [{ uid: cfg.app === "madera" ? "owner001" : cfg.device, email: "ana@test.pr", pw: "correct-horse", displayName: "Ana Prueba" }, { uid: "device01", email: "tablet@test.pr", pw: "tablet-pass", displayName: "Tablet Uno" }, { uid: "google01", email: "leo@gmail.test", prov: "google.com", displayName: "Leo Prueba" }],
  data: cfg.app !== "madera" ? { ...(o.data || {}) } : { "biz/shop0123": { ownerUid: "owner001", name: "Bar Prueba", short: "Bar Prueba", country: "PR", plan: "pilot", createdAt: now - DAY, freeUntil: now + 90 * DAY, type: "bar", town: "Guayanilla", owner: { first: "Ana", last: "Prueba" } }, "biz/shop0123/members/owner001": { role: "owner", email: "ana@test.pr", name: "Ana" }, "biz/shop0123/members/device01": { role: "device", email: "tablet@test.pr", name: "Tablet" }, "biz/shop0123/members/google01": { role: "manager", email: "leo@gmail.test", name: "Leo" },
    "users/owner001": { bizId: "shop0123", bizIds: ["shop0123"], email: "ana@test.pr", name: "Ana", consent: { v: "x" }, createdAt: now }, "accounts/owner001": { ownBiz: "shop0123", freeUntil: now + 90 * DAY, createdAt: now, updatedAt: now }, "users/device01": { bizId: "shop0123", bizIds: ["shop0123"], email: "tablet@test.pr", name: "Tablet", consent: { v: "x" }, createdAt: now }, "accounts/device01": { ownBiz: "", freeUntil: now, createdAt: now, updatedAt: now }, "users/google01": { bizId: "shop0123", bizIds: ["shop0123"], email: "leo@gmail.test", name: "Leo", consent: { v: "x" }, createdAt: now }, ...(o.data || {}) } });
/* the POS, open and signed in as an Admin, ready to sell. cloud: a FakeFire (a business that syncs); without it, Madera POS opens its practice business */
export async function enter(b, site, o = {}) {
  const x = await phone(b, o), { pg } = x, fake = x.fake = o.cloud || (cfg.app === "madera" ? null : world()); let who = /Owner|Ana/;
  if (fake) await fake.attach(x.c); else if (!o.sw) await x.c.route(/gstatic\.com\/firebasejs/, r => r.abort());
  await x.c.route(/madera-alerts\.jortizmadera\.workers\.dev/, r => o.alerts ? o.alerts(r) : r.fulfill({ status: 200, headers: { "content-type": "application/json", "access-control-allow-origin": "*" }, body: "{}" }));
  await pg.goto(site.url + "/"); await pg.waitForFunction(() => !document.getElementById("splash"), null, { timeout: 20000 });
  if (cfg.app !== "madera") who = await (await import("../taburete.mjs")).signIn(x, o);
  else if (!fake) { await pg.evaluate(() => document.getElementById("ixDemo").click()); await pg.locator("#ixDemoGo").click(); await typePin(pg); await typePin(pg); }
  else { await pg.fill("#ixEm", o.email || "ana@test.pr"); await pg.fill("#ixPw", o.pw || "correct-horse"); await pg.locator("#ixSignGo").click(); await pg.locator("[data-ixb='0']").click(); await pg.waitForFunction(() => typeof APP_VER === "string" && !document.getElementById("splash") && document.getElementById("ixGate").hidden && window.__linkUp, null, { timeout: 25000 }); if (!o.pins) { await typePin(pg); await typePin(pg); } }
  const me = pg.getByRole("button", { name: who }).first(); if (!(await pg.evaluate(() => !!user)) && await me.waitFor({ state: "visible", timeout: 4000 }).then(() => true, () => false)) { await me.click(); await pg.waitForTimeout(300); await typePin(pg); }
  await pg.waitForFunction(() => user && view === "home", null, { timeout: 15000 });
  if (o.lang) { await pg.evaluate(l => setLang(l), o.lang); await pg.waitForTimeout(700); }
  x.go = async v => { await pg.evaluate(v => { document.querySelectorAll(".modal:not([hidden])").forEach(m => m.hidden = true); if (typeof hideReceipt === "function") hideReceipt(); go(v); }, v); await pg.waitForTimeout(280); };
  x.tap = s => pg.locator(s).first().evaluate(e => e.click());
  x.add = (...n) => pg.evaluate(l => { const it = () => [...document.querySelectorAll("#items button")].filter(x => x.offsetParent && /\$/.test(x.innerText)); for (const i of l) it()[i].click(); }, n);
  x.sale = async (method = "Cash", ...n) => { await x.go("pos"); await x.add(...(n.length ? n : [0])); await x.tap(`[data-p="${method}"]`); const k = await pg.evaluate(() => sales.length); if (method === "Card" && await pg.locator("[data-card]").count()) await x.tap("[data-card]"); await x.tap("#pay"); await pg.waitForFunction(k => sales.length > k, k); await pg.waitForTimeout(200); return pg.evaluate(() => sales.at(-1)); };
  return x;
}
