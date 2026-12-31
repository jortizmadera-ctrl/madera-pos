/* The money of the Register and of a refund adds up, also with discounts and with something that was free. The same test runs in both apps */
import assert from "node:assert/strict"; import { serve, browser, enter, world, suite, until, POS } from "./lib/kit.mjs";
const S = suite("The money adds up"), site = await serve(POS), b = await browser(), x = await enter(b, site, { wide: true, cloud: world() }), { pg } = x, wait = ms => new Promise(r => setTimeout(r, ms));
const col = () => pg.evaluate(() => { const n = id => { const e = document.getElementById(id); return e.hidden ? 0 : Math.round(parseFloat(e.textContent.replace(/[^\d.-]/g, "")) * 100); }; return { sub: n("sub"), off: n("discAmt"), tax: n("tax"), tip: n("tipAmt"), tot: n("tot"), real: calc().grand }; });
const pay = async () => { const n = await pg.evaluate(() => { document.querySelectorAll(".modal:not([hidden])").forEach(m => m.hidden = true); method = "Cash"; renderOrder(); return sales.length; }); await pg.evaluate(() => document.getElementById("pay").click()); await until(() => pg.evaluate(n => sales.length > n, n), 6000, "for the sale"); return pg.evaluate(() => { document.getElementById("paidPop").hidden = true; const s = lastSale; return { id: s.id, sub: s.sub, tax: s.tax, total: s.total }; }); };
/* gives back some of a sale through its window, and says how much money went back */
const back = async (id, units) => { await pg.evaluate(id => openRefund(id, "refund"), id); await pg.waitForSelector("#refundModal:not([hidden])"); for (const i of units) await pg.locator(`[data-rf="1"][data-i="${i}"]`).click(); const says = await pg.locator("#rfYes").innerText(), n = await pg.evaluate(() => sales.length); await pg.locator("#rfWhy").selectOption({ index: 1 }); await pg.locator("#rfYes").click(); await until(() => pg.evaluate(n => sales.length > n, n), 8000, "for the refund"); const r = await pg.evaluate(id => { const l = sales.filter(s => s.refundOf === id).sort((a, b) => b.ts - a.ts)[0]; return { total: Math.abs(l.total), units: l.lines.reduce((t, x) => t + x.qty, 0) }; }, id); assert.match(says, new RegExp("\\$" + (r.total / 100).toFixed(2).replace(".", "\\.") + "$")); await pg.evaluate(() => document.querySelectorAll(".modal:not([hidden])").forEach(m => m.hidden = true)); return r; };

await S.test("the column of the Register: subtotal, discount, IVU and tip make the total", async () => {
  await x.go("pos"); await x.add(0, 1, 2);
  for (const d of [null, { kind: "pct", value: 10, code: "" }, { kind: "amt", value: 333, code: "" }, "comp"]) for (const inc of [false, true]) {
    await pg.evaluate(([d, inc]) => { order.forEach((l, i) => { l.inc = inc && i === 0; }); disc = d === "comp" ? { kind: "comp", why: "loyal", value: 0, code: "", items: [{ key: order[1].key, qty: 1 }], by: user, ts: Date.now() } : d; tipMode = 15; tipTouched = true; renderOrder(); }, [d, inc]); const c = await col(); assert.equal(c.sub + c.off + c.tax + c.tip, c.tot, JSON.stringify([d, inc, c])); assert.equal(c.tot, c.real); assert.equal(c.off < 0, !!d);
  }
  await pg.evaluate(() => { order = []; disc = null; tipMode = "none"; tipTouched = false; setLbl(""); renderOrder(); }); });

await S.test("something that was free gives no money back, and what was paid gives all of it", async () => {
  for (const first of ["free", "paid"]) {
    await x.go("pos"); await x.add(0, 1); const names = await pg.evaluate(() => { disc = { kind: "comp", why: "loyal", value: 0, code: "", items: [{ key: order[1].key, qty: 1 }], by: user, ts: Date.now() }; renderOrder(); return order.map(l => l.name); }); assert.equal(names.length, 2); const s = await pay(), list = await pg.evaluate(id => sales.find(v => v.id === id).lines.map(l => l.qty), s.id); assert.deepEqual(list, [1, 1]);
    const a = await back(s.id, [first === "free" ? 1 : 0]), z = await back(s.id, [first === "free" ? 0 : 1]), [free, paid] = first === "free" ? [a, z] : [z, a]; assert.equal(free.total, 0, "nobody paid for it"); assert.equal(paid.total, s.total); assert.equal(free.units + paid.units, 2); assert.equal(await pg.evaluate(id => sales.filter(v => v.id === id || v.refundOf === id).reduce((t, v) => t + v.total, 0), s.id), 0);
  } });

await S.test("a refund of part of an order without anything free is still by its price", async () => {
  await x.go("pos"); await x.add(0, 1); const p = await pg.evaluate(() => order.map(l => Math.round(l.price * 100))), s = await pay(), r = await back(s.id, [0]); assert.ok(Math.abs(r.total - s.total * p[0] / (p[0] + p[1])) <= 1, JSON.stringify([r, s, p])); });
assert.deepEqual(x.errors, []); await x.close(); await b.close(); await site.close(); S.end();
