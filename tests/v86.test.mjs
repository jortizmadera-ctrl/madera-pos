/* Version 8.6: the sound of the opening (8.6.1: it always comes, and no button asks for it), the search that understands descriptions, the color window with Done, more icons, the version at the bottom, the private account window and the first screen of a new device. */
import assert from "node:assert/strict"; import { readFileSync } from "node:fs"; import { createRequire } from "node:module"; import { chromium } from "playwright"; import { serve, browser, phone, enter, suite, until, world, cfg, POS } from "./lib/kit.mjs";
const MAD = cfg.app === "madera", S = suite("Version 8.6"), site = await serve(POS), b = await browser(), PW = "correct-horse";
let x = await enter(b, site, { w: 402, cloud: world() }), { pg } = x; const txt = s => pg.locator(s).first().innerText(), W = ms => pg.waitForTimeout(ms);

/* ---- the version ---- */
await S.test("v8.6.1 is at the bottom of the Main Menu, and a tap opens what is new", async () => {
  assert.equal(await pg.evaluate(() => APP_VER), "Version 8.6.1"); await x.go("home"); assert.equal(await txt("#verHome"), "v8.6.1"); await pg.locator("#verHome").click(); await until(() => pg.evaluate(() => { const d = document.querySelector("#hpBody [data-new]"); return d && d.open && /Version 8\.6\.1/.test(d.textContent); }));
  await pg.evaluate(() => document.querySelectorAll(".modal:not([hidden])").forEach(m => m.hidden = true)); await x.go("set"); assert.match(await txt(".setver"), /POS v8\.6\.1/); assert.equal(await pg.evaluate(() => document.getElementById("verUser").textContent), "v8.6.1");
});

/* ---- the search ---- */
const ask = q => pg.evaluate(q => smFind(q).map(r => r.name), q);
await S.test("the search understands what is described, with mistakes too", async () => {
  await x.go("set"); await pg.fill("#fsQ", "color changing feature"); await until(async () => /Did you mean:/.test(await txt("#fsRes"))); assert.equal(await txt("#fsRes .fsone b"), "Change the background color");
  for (const [q, re] of [["chnage backgorund colour", /background color/], ["bigger letters", /letters bigger/], ["night mode", /dark mode/], ["i took money to buy beer", /Take cash out/], ["no sales today", /no sales/], ["fire someone", /Take out an employee/], ["split evenly", /equal parts/], ["reprint", /receipt again/], ["how much did we sell", /sales/], ["export data", /accountant/], ["what's new", /what is new/], ["my account data", /data of my account/], ["log out", /Sign this device out/], ["app is frozen", /Check this device/]]) assert.match((await ask(q))[0] || "nothing", re, q);
  assert.deepEqual(await ask("zxqv wrtk"), []);
});
await S.test("in Spanish, French and Portuguese too", async () => {
  for (const [l, L] of [["es", [["cambiar el color del fondo", /color del fondo/], ["letra mas grande", /letra más grande/], ["saque chavos para cerveza", /Sacar efectivo/], ["botar empleado", /Quitar un empleado/], ["olvido el pin", /PIN/], ["mi cuenta", /datos de mi cuenta/], ["colr del fndo", /color del fondo/]]], ["fr", [["mode sombre", /mode sombre/], ["couper le son", /son/], ["diviser l'addition", /Diviser une addition/]]], ["pt", [["modo escuro", /modo escuro/], ["tirar dinheiro do caixa", /dinheiro do caixa/], ["adicionar funcionário", /Adicionar um funcionário/]]]]) {
    await pg.evaluate(l => setLang(l), l); await W(700); for (const [q, re] of L) assert.match((await ask(q))[0] || "nothing", re, l + ": " + q);
  } await pg.evaluate(() => setLang("en")); await W(700);
});
await S.test("a tap on the answer goes there and shows it", async () => {
  await x.go("set"); await pg.fill("#fsQ", "color changing feature"); await pg.locator("#fsRes [data-sm]").first().click(); await until(() => pg.evaluate(() => view === "custom" && custTab === "look" && document.querySelector(".fshit") && /Background/.test(document.querySelector(".fshit").textContent)));
  await x.go("set"); await pg.fill("#fsQ", "take cash out"); await pg.keyboard.press("Enter"); await until(() => pg.evaluate(() => view === "cash" && !!document.querySelector(".fshit")));
  await x.go("set"); await pg.fill("#fsQ", "split the bill"); await pg.keyboard.press("Enter"); await until(() => pg.evaluate(() => view === "pos" && !document.getElementById("tourCard").hidden && /Split a check/.test(document.getElementById("trT").textContent))); await pg.locator("#trNext").click(); await until(() => pg.evaluate(() => document.getElementById("tourCard").hidden));
});
await S.test("every answer leads to something that exists", async () => {
  const bad = await pg.evaluate(async () => {
    const out = [], w = ms => new Promise(r => setTimeout(r, ms)), has = async f => { for (let i = 0; i < 30; i++) { if (f()) return true; await w(40); } return false; };
    for (let i = 0; i < FX.length; i++) { if (!smHere(FX[i][0])) continue; const at = FX[i][0], c = at[0], m = /^(@?)([\w/]+)([=~:])(.*)$/.exec(at); if (c === "*" || at === "!") continue; if (c === "!") { if (!document.querySelector(at.slice(1))) out.push(at); continue; } if (!m) { const v = at.slice(1).split("/")[0]; if (!document.querySelector(`#homeView .tile[data-go="${v}"]`)) out.push(at); continue; }
      if (/data-sact="del"/.test(at)) continue; smGo("f" + i); if (!(await has(() => document.querySelector(".fshit")))) out.push(at); document.querySelectorAll(".fshit").forEach(e => e.classList.remove("fshit")); document.querySelectorAll(".modal:not([hidden])").forEach(e => e.hidden = true); } go("home"); return out;
  }); assert.deepEqual(bad, []);
});
await S.test("a dish of the menu is found, and opens to change it", async () => { const n = await pg.evaluate(() => dn(M.Food[0][2][0][0])); const r = await pg.evaluate(n => { const r = smFind(n).find(x => x.id[0] === "i"); smGo(r.id); return r.name; }, n); assert.ok(r.startsWith(n)); await until(() => pg.evaluate(() => view === "inv" && !![...document.querySelectorAll(".modal")].find(m => !m.hidden))); await pg.evaluate(() => document.querySelectorAll(".modal:not([hidden])").forEach(m => m.hidden = true)); });
await S.test("in the Register, a name written wrong brings the ones like it", async () => {
  await x.go("pos"); const n = await pg.evaluate(() => { const l = ["Food", "Drinks"].flatMap(k => M[k].flatMap(c => c[2].map(i => dn(i[0])))).filter(n => /^[A-Za-z]{6,}$/.test(n) && n[2] !== n[3]); return l[0] || ""; }); if (!n) return; const q = n.slice(0, 2) + n[3] + n[2] + n.slice(4); await pg.fill("#q", q); await until(async () => (await pg.locator("[data-qdym]").count()) > 0); await pg.locator("[data-qdym]").first().click(); await until(async () => (await pg.locator("#items button").count()) > 0); assert.equal(await pg.locator("[data-qdym]").count(), 0); await pg.fill("#q", "");
});

/* ---- colors ---- */
await S.test("a color: Cancel leaves everything as it was, Done saves it", async () => {
  await pg.evaluate(() => goCt("look")); await pg.waitForSelector("#lkBg + .colbtn"); const css = () => pg.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--bg").trim()), was = await css(), kept = () => pg.evaluate(() => JSON.stringify(look.col || null)), k0 = await kept();
  const openCol = async () => { await pg.evaluate(() => document.querySelector("#lkBg + .colbtn").click()); await until(() => pg.evaluate(() => !document.getElementById("colModal").hidden)); await W(350); };
  await openCol(); assert.deepEqual(await pg.evaluate(() => [...document.querySelectorAll("#colTabs button")].map(b => b.textContent)), ["Grid", "Spectrum", "Sliders"]); await pg.evaluate(() => { const g = document.querySelectorAll("#colGrid button"); if (document.getElementById("colGrid").hidden) document.querySelectorAll("#colTabs button")[0].click(); g[60].click(); }); await until(async () => (await css()) !== was); await pg.evaluate(() => document.getElementById("colNo").click()); await until(async () => (await css()) === was); assert.equal(await kept(), k0);
  await openCol(); await pg.evaluate(() => { document.querySelectorAll("#colTabs button")[0].click(); document.querySelectorAll("#colGrid button")[60].click(); }); await W(200); const now = await css(); await pg.evaluate(() => document.getElementById("colOk").click()); await until(() => pg.evaluate(() => document.getElementById("colModal").hidden)); await until(async () => (await kept()) !== k0); assert.equal(await css(), now); assert.notEqual(now, was);
});

/* ---- icons ---- */
await S.test("the buttons have 196 icons, by groups and with a search", async () => {
  await x.go("home"); await pg.evaluate(() => layStart()); await W(400); await pg.evaluate(() => { const t = document.querySelector('#homeView .tile[data-go="open"]'); t.click(); }); await until(async () => (await pg.locator(".icbox .icq").count()) > 0);
  const n = await pg.evaluate(() => document.querySelectorAll(".icbox .icall button").length); assert.ok(n >= 196, "only " + n); await pg.evaluate(() => { const q = document.querySelector(".icbox .icq"); q.value = "beer"; q.dispatchEvent(new Event("input", { bubbles: true })); }); await until(() => pg.evaluate(() => { const v = [...document.querySelectorAll(".icbox .icall button")].filter(b => b.offsetParent); return v.length > 0 && v.length < 12; }));
  await pg.evaluate(() => { document.querySelectorAll(".modal:not([hidden])").forEach(m => m.hidden = true); }); await x.go("home");
});

/* ---- the small fixes ---- */
await S.test("a quick tap right after holding + still counts", async () => {
  await x.go("pos"); await pg.evaluate(() => { order = []; renderOrder(); }); await x.add(0); const q = () => pg.evaluate(() => order[0].qty);
  const press = n => pg.evaluate(async n => { const at = () => document.querySelector('#lines .step button[data-d="1"][data-i="0"]'), ev = k => { const b = at(), r = b.getBoundingClientRect(); b.dispatchEvent(new PointerEvent(k, { bubbles: true, cancelable: true, clientX: r.left + 9, clientY: r.top + 9, pointerId: 1, isPrimary: true, button: 0, pointerType: "touch" })); }; ev("pointerdown"); for (let i = 0; i < 600 && order[0].qty < n; i++) await new Promise(k => setTimeout(k, 20)); ev("pointerup"); at().click(); }, n);
  await press(4); const a = await q(); assert.ok(a >= 4, "only " + a); await press(0); assert.equal(await q(), a + 1); await pg.evaluate(() => { order = []; renderOrder(); });
});
await S.test("cash taken out by a device that didn't know the drawer was open counts once, in that drawer", async () => {
  const r = await pg.evaluate(() => { const was = counts.slice(), t = Date.now(), d = today(), C = (kind, at, o) => ({ id: at, ts: at, day: d, kind, by: "Ana", ...o }); counts.length = 0; counts.push(C("out", t - 9000, { loose: true, amount: 300, reason: "before" }), C("open", t - 8000, { float: 5000 }), C("out", t - 7000, { loose: true, amount: 500, reason: "beer" }), C("out", t - 6000, { amount: 200, reason: "ice" })); const o = [drawerMoves(counts[1]).map(m => m.reason).sort(), looseMoves(d, t).map(m => m.reason)]; counts.length = 0; counts.push(...was); return o; }); assert.deepEqual(r, [["beer", "ice"], ["before"]]);
});
await S.test("a table called Table 4 isn't Table Table 4, and one ready order is not many", async () => {
  assert.deepEqual(await pg.evaluate(() => [tbNm("Table 4"), tbNm("4"), tbNm("Mesa 4"), tbNmE("Table 4"), tbNmE("Terraza")]), ["Table 4", "Table 4", "Table 4", "Table 4", "Table Terraza"]); await pg.evaluate(() => setLang("es")); await W(700);
  assert.deepEqual(await pg.evaluate(() => { const say = t => { const p = document.createElement("p"); p.textContent = t; document.body.appendChild(p); trTree(p); const o = p.textContent; p.remove(); return o; }; return [tbNm("Table 4"), say("3 to prepare · 1 ready"), say("3 to prepare · 2 ready")]; }), ["Mesa 4", "3 por preparar · 1 listo", "3 por preparar · 2 listos"]); await pg.evaluate(() => setLang("en")); await W(700);
});

/* ---- your account ---- */
await S.test("your account: a few letters for everyone, and its data only with the password", async () => {
  await x.go("home"); assert.match(await pg.evaluate(() => document.querySelector("#homeView .acctUser").textContent), /^a•••$/); assert.deepEqual(await pg.evaluate(() => ["actuallyjanyo@x.pr", "maria@x.pr", "ana@x.pr", "Demo"].map(acMask)), ["act•••yo", "ma•••a", "a•••", "Demo"]);
  await pg.evaluate(() => document.querySelector("#homeView [data-acct]").click()); await pg.waitForSelector("#acPw"); assert.doesNotMatch(await txt("#acctModal"), /ana@test\.pr/); await pg.fill("#acPw", "nope"); await pg.keyboard.press("Enter"); await until(async () => /Wrong password\./.test(await txt("#acMsg"))); assert.equal(await pg.locator("#acPw").inputValue(), "");
  await pg.fill("#acPw", PW); await pg.evaluate(() => document.getElementById("acOk").click()); await until(() => pg.locator(".acdl").count()); const t = await txt("#acBody"); assert.match(t, /ana@test\.pr/); assert.match(t, /December 10, 2026/); assert.match(t, /With email and password/); if (MAD) assert.match(t, /Owner\s+Bar Prueba/);
  await pg.evaluate(() => document.getElementById("acNo").click()); assert.deepEqual(await pg.evaluate(() => [document.getElementById("acctModal").hidden, document.getElementById("acBody").textContent, acData]), [true, "", null]);
});
await S.test("your account closes by itself when the app is left, and asks again", async () => {
  await pg.evaluate(() => acOpen()); await pg.waitForSelector("#acPw"); await pg.fill("#acPw", PW); await pg.evaluate(() => document.getElementById("acOk").click()); await until(() => pg.locator(".acdl").count());
  await pg.evaluate(() => { Object.defineProperty(document, "hidden", { value: true, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); delete document.hidden; }); assert.equal(await pg.evaluate(() => document.getElementById("acctModal").hidden && !acData), true); await pg.evaluate(() => acOpen()); await pg.waitForSelector("#acPw"); await pg.evaluate(() => acShut());
});
await S.test("no errors along the way", async () => assert.deepEqual(x.errors, []));
await x.close();

/* ---- everyone can use the new windows, on a phone and on a computer, light and dark ---- */
const axe = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
for (const [wide, dark] of [[false, false], [false, true], [true, false], [true, true]]) await S.test(`the new windows can be read and used by everyone (${wide ? "computer" : "phone"}, ${dark ? "dark" : "light"})`, async () => {
  const y = await enter(b, site, { wide, dark, cloud: world() }), p = y.pg, bad = [], shut = () => p.evaluate(() => { acShut(); document.querySelectorAll(".modal:not([hidden])").forEach(m => m.hidden = true); }); await p.addScriptTag({ content: axe });
  const check = async where => { await p.waitForTimeout(500); const v = await p.evaluate(async () => { const r = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] }); return r.violations.map(v => v.id + ": " + v.nodes.slice(0, 2).map(n => n.target.join(" ") + " (" + ((n.any[0] || n.all[0] || n.none[0] || {}).message || "").slice(0, 110) + ")").join(" · ")); }); bad.push(...v.map(x => where + " → " + x)); };
  await y.go("set"); await p.fill("#fsQ", "color changing feature"); await check("search"); await p.fill("#fsQ", ""); await p.focus("#fsQ"); await check("what to try"); await p.evaluate(() => goCt("look")); await p.waitForTimeout(300);
  for (const t of ["grid", "spec", "sl"]) { await p.evaluate(t => { if (document.getElementById("colModal").hidden) document.querySelector("#lkBg + .colbtn").click(); document.querySelector(`[data-ct="${t}"]`).click(); }, t); await check("colors, " + t); }
  if (wide) assert.equal(await p.evaluate(() => { const c = document.createElement("i"); c.style.color = "var(--accent)"; document.body.appendChild(c); const v = getComputedStyle(c).color; c.remove(); return getComputedStyle(document.getElementById("colOk")).backgroundColor === v; }), true, "Done has to stand out"); await p.evaluate(() => document.getElementById("colNo").click());
  await y.go("home"); await p.evaluate(() => layStart()); await p.waitForTimeout(400); await p.evaluate(() => document.querySelector('#homeView .tile[data-go="open"]').click()); await p.waitForTimeout(300); await check("icons"); await shut(); await y.go("home"); await p.evaluate(() => acOpen()); await p.waitForSelector("#acPw"); await check("account, closed"); await p.fill("#acPw", PW); await p.evaluate(() => document.getElementById("acOk").click()); await until(() => p.locator(".acdl").count()); await check("account, open"); await shut();
  assert.deepEqual(bad, []); assert.deepEqual(y.errors, []); await y.close();
});

/* ---- the opening ---- */
/* EAR writes down every sound of the opening when it is asked for, and every click that lands behind it. The browsers of these tests keep a page quiet until someone touches it, like an iPhone. */
const EAR = () => { const L = window.__L = []; window.__clicks = []; let f; Object.defineProperty(window, "ixTune", { configurable: true, get: () => f, set(v) { f = (...a) => { const o = v(...a), w = {}; for (const k in o) w[k] = (...n) => { if (k !== "off") L.push(k); return o[k](...n); }; return w; }; } }); document.addEventListener("click", e => { if (!(e.target.closest && e.target.closest("#splash"))) window.__clicks.push(e.target.id || e.target.tagName); }); };
const start = async (o = {}) => {
  const y = await phone(o.b || b, { init: EAR }), p = y.pg; await world().attach(y.c); await y.c.route(/madera-alerts/, r => r.abort()); await p.goto(site.url + "/"); await p.waitForSelector("#splash");
  return { p, ear: () => p.evaluate(() => window.__L.join(" ")), on: () => p.evaluate(() => !!window.ixAudio && ixAudio.state === "running"), up: () => p.evaluate(() => !!document.getElementById("splash")), tap: (at = 420) => p.touchscreen.tap(195, at), over: (ms = 20000) => p.waitForFunction(() => !document.getElementById("splash"), null, { timeout: ms }), end: async () => { assert.deepEqual(y.errors, []); await y.close(); } };
};
const SIGN = "wood up up up", woods = L => (L.match(/wood/g) || []).length;
await S.test("the opening: no button on it, the first touch brings the sound, the second one skips it, and neither presses what is behind", async () => {
  const s = await start(); await s.p.waitForTimeout(700); assert.equal(await s.p.locator("#spSnd, #splash .spsnd, #splash button").count(), 0); assert.doesNotMatch(await s.p.locator("#splash").innerText(), /sound/i);
  if (!(await s.on())) { await s.tap(); await until(s.on, 3000, "for the sound"); assert.equal(await s.up(), true); }
  await s.tap(); await s.over(2500); await until(async () => woods(await s.ear()), 3000, "for the startup sound"); await s.p.waitForTimeout(500); assert.equal(woods(await s.ear()), 1); assert.deepEqual(await s.p.evaluate(() => window.__clicks), []); await s.end();
});
await S.test("the opening ends by itself, and says its version", async () => {
  const s = await start(); assert.equal(await s.p.locator("#spVer").textContent(), "v8.6.1"); await s.p.waitForFunction(() => typeof window.ixOpening === "function"); await s.over(); await s.end();
});
await S.test("the startup sound always comes: if nobody touched the opening, with the first touch after it, and only once", async () => {
  const s = await start(); await s.over(); if (!(await s.on())) { assert.equal(await s.ear(), ""); await s.tap(3); await until(async () => woods(await s.ear()), 4000, "for the startup sound"); assert.equal(await s.ear(), SIGN); }
  await s.p.waitForTimeout(400); await s.tap(3); await s.p.waitForTimeout(900); assert.equal(woods(await s.ear()), 1); await s.end();
});
await S.test("a touch when the name is already made of wood still brings the wood", async () => {
  const s = await start(); await s.p.waitForFunction(() => { const a = document.getElementById("spA"); return a && a.className === "wood"; }); if (!(await s.on())) { assert.equal(await s.ear(), ""); await s.tap(); await until(async () => woods(await s.ear()), 4000, "for the wood"); assert.match(await s.ear(), /^wood/); }
  await s.over(); await s.p.waitForTimeout(300); assert.equal(woods(await s.ear()), 1); await s.end();
});
await S.test("turned off in Personalization, the next opening is quiet, and so is the first touch; turned on, it comes back", async () => {
  const y = await enter(b, site, { cloud: world(), init: EAR }), p = y.pg, again = async () => { await p.evaluate(() => ["tbt-splash-seen", "indexpos-splash-seen"].forEach(k => sessionStorage.removeItem(k))); await p.reload(); await p.waitForSelector("#splash"); await p.waitForFunction(() => !document.getElementById("splash"), null, { timeout: 20000 }); await p.touchscreen.tap(195, 3); await p.waitForTimeout(900); return p.evaluate(() => window.__L.join(" ")); };
  await y.go("set"); await p.evaluate(() => goCt("feel")); await p.waitForSelector("#fxOp"); assert.equal(await p.locator("#fxOp").isChecked(), true); await p.evaluate(() => document.getElementById("fxOp").click()); assert.equal(await p.evaluate(() => fx.op), false); assert.equal(await again(), "");
  await p.evaluate(() => { fx.op = true; saveFx(); }); assert.equal(woods(await again()), 1); await p.evaluate(() => { fx.sfx = false; delete fx.op; saveFx(); }); assert.equal(woods(await again()), 1, "with the other sounds off, the opening keeps its own"); assert.deepEqual(y.errors, []); await y.close();
});
if (process.env.ENGINE !== "webkit") await S.test("where the device lets it, the opening sounds by itself, and skipping it brings the short sound", async () => {
  const free = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });
  let s = await start({ b: free }); await s.over(); const L = await s.ear(); assert.match(L, /wood .*up up up shine$/); assert.equal(woods(L), 1); await s.tap(3); await s.p.waitForTimeout(700); assert.equal(await s.ear(), L); await s.end();
  s = await start({ b: free }); await until(s.on, 3000, "for the sound"); await s.p.waitForTimeout(300); await s.tap(); await s.over(2500); await s.p.waitForTimeout(500); assert.equal(woods(await s.ear()), 1); assert.deepEqual(await s.p.evaluate(() => window.__clicks), []); await s.end(); await free.close();
});

/* ---- the first screen of a new device ---- */
await S.test(MAD ? "a new device: the front page comes at once, before Firebase, and “Who is working?” never shows" : "a new device: the sign-in window comes before Firebase", async () => {
  const y = await phone(b, {}), p = y.pg; await y.c.addInitScript(() => { sessionStorage.setItem("tbt-splash-seen", "1"); sessionStorage.setItem("indexpos-splash-seen", "1"); window.__who = 0; const f = () => { const e = document.querySelector("#userView"), g = document.getElementById("ixGate"); if (e && e.getClientRects().length && getComputedStyle(e).visibility !== "hidden" && (!g || g.hidden)) window.__who++; requestAnimationFrame(f); }; f(); });
  await world().attach(y.c); await y.c.route(/madera-alerts/, r => r.abort()); await y.c.route(/gstatic\.com\/firebasejs/, async r => { await new Promise(k => setTimeout(k, 2500)); return r.fallback(); }); await p.goto(site.url + "/");
  if (MAD) { await p.waitForSelector("#ixEmailForm", { timeout: 2000 }); assert.equal(await p.locator("#ixGoogle").isDisabled(), true); assert.equal(await p.evaluate(() => window.__who), 0); await p.fill("#ixEm", "ana@test.pr"); await p.fill("#ixPw", PW); await p.locator("#ixSignGo").click(); await p.waitForSelector("[data-ixb='0']", { timeout: 15000 }); assert.equal(await p.evaluate(() => window.__who), 0); }
  else { await p.waitForSelector("#authModal:not([hidden])", { timeout: 2000 }); assert.equal(await p.locator("#authGo").isDisabled(), true); await p.fill("#authEmail", "ana@test.pr"); await p.fill("#authPass", PW); await p.locator("#authGo").click(); await p.waitForFunction(() => document.getElementById("authModal").hidden, null, { timeout: 15000 }); }
  assert.deepEqual(y.errors, []); await y.close();
});
await b.close(); await site.close(); S.end();
