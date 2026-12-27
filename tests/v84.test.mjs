/* Version 8.4: hold + or − in the order, No sales and cash taken out in the Cash count. */
import assert from "node:assert/strict"; import { serve, browser, enter, suite, until, typePin, POS } from "./lib/kit.mjs";
const S = suite("Version 8.4"), site = await serve(POS), b = await browser();
let x = await enter(b, site, { wide: true }), { pg } = x;
const qty = () => pg.evaluate(() => order[0] ? order[0].qty : 0);
const hold = async (sel, ms) => { const bx = await pg.locator(sel).first().boundingBox(); await pg.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await pg.mouse.down(); await pg.waitForTimeout(ms); await pg.mouse.up(); await pg.waitForTimeout(500); };
await S.test("holding + keeps adding, and the release is not one more", async () => {
  await x.go("pos"); await x.add(0); assert.equal(await qty(), 1);
  await hold('#lines .step button[data-d="1"][data-i="0"]', 1500); const q = await qty(); assert.ok(q >= 5, "only " + q);
  await pg.waitForTimeout(400); assert.equal(await qty(), q);
});
await S.test("a tap still adds exactly one", async () => { const q = await qty(); await pg.locator('#lines .step button[data-d="1"][data-i="0"]').click(); await pg.waitForTimeout(300); assert.equal(await qty(), q + 1); });
await S.test("holding − takes off and stops at 1, the line stays", async () => { await hold('#lines .step button[data-d="-1"][data-i="0"]', 4000); assert.equal(await qty(), 1); assert.equal(await pg.evaluate(() => order.length), 1); });
await S.test("a short press is a tap", async () => { await hold('#lines .step button[data-d="1"][data-i="0"]', 120); assert.equal(await qty(), 2); });
await S.test("no errors in the order", async () => assert.deepEqual(x.errors, []));
await x.close();

x = await enter(b, site, { w: 402 }); pg = x.pg;
const last = () => pg.evaluate(() => { const c = countsOnly().slice().sort((a, b) => b.id - a.id)[0]; return c ? { ...c } : null; });
const tot = () => pg.locator("#cashTotals").innerText();
await S.test("Cash count shows the new buttons on a phone", async () => { await x.go("cash"); assert.ok(await pg.locator("#cashNoSales").isVisible()); assert.ok(await pg.locator("#mvAmt").isVisible()); assert.equal(await pg.locator("#mvType").inputValue(), "out"); });
const sales0 = await pg.evaluate(() => cashSalesToday());
if (sales0 === 0) {
  await S.test("No sales with $25: saved even, $25", async () => {
    await pg.fill("#cashFloat", "25"); await pg.waitForTimeout(150); await pg.locator("#cashNoSales").click(); await pg.waitForTimeout(300);
    const c = await last(); assert.equal(c.noSales, true); assert.equal(c.counted, 2500); assert.equal(c.expected, 2500); assert.equal(c.diff, 0);
    assert.match(await pg.locator("#cashBody .orow").first().innerText(), /No sales/i);
  });
  await S.test("taking $5 out for beer: should be $20, and No sales saves $20 even", async () => {
    await pg.fill("#mvAmt", "5"); await pg.fill("#mvWhy", "buying beer"); await pg.locator("#cashMove").click();
    if (await pg.locator("#pinModal:not([hidden]), .modal:not([hidden])").count()) await typePin(pg);
    await until(() => pg.evaluate(() => counts.some(c => c.kind === "out" && c.loose && c.reason === "buying beer")));
    await pg.waitForTimeout(300); const t = await tot(); assert.match(t, /\$20\.00/); assert.match(t, /-\$5\.00|−\$5\.00|\(\$5\.00\)/);
    await pg.locator("#cashNoSales").click(); await pg.waitForTimeout(300);
    const c = await last(); assert.equal(c.noSales, true); assert.equal(c.counted, 2000); assert.equal(c.expected, 2000); assert.equal(c.diff, 0); assert.equal(c.pout, 500); assert.equal(c.paid, -500);
    const body = await pg.locator("#cashBody").innerText(); assert.match(body, /buying beer/); assert.match(body, /-\$5\.00/);
  });
  await S.test("the details and the printed count show the take-out and No sales", async () => {
    const [det, slip] = await pg.evaluate(() => { const c = countsOnly().slice().sort((a, b) => b.id - a.id)[0]; return [cashPastHTML(c), cashSlipHTML0(cashRec(c))]; });
    assert.match(det, /buying beer/); assert.match(det, /No sales/); assert.match(slip, /buying beer/); assert.match(slip, /NO SALES/); assert.match(slip, /\$20\.00/);
  });
  await S.test("in Spanish the new words are Spanish", async () => { await pg.evaluate(() => setLang("es")); await pg.waitForTimeout(600); await x.go("cash"); const t = await pg.locator("#cashBody").innerText(); assert.match(t, /Sin ventas/); assert.match(t, /Efectivo sacado/i); await pg.evaluate(() => setLang("en")); await pg.waitForTimeout(600); await x.go("cash"); });
  await S.test("counting $20 by hand after the take-out comes out even", async () => {
    await pg.fill('[data-dq="2000"]', "1"); await pg.waitForTimeout(200); assert.match(await tot(), /Even|Cuadra/);
    await pg.locator("#cashSave").click(); await pg.waitForTimeout(300); const c = await last(); assert.equal(c.diff, 0); assert.equal(c.counted, 2000); assert.equal(c.pout, 500);
  });
  await S.test("No sales with a count that doesn't match is refused", async () => {
    await pg.fill('[data-dq="1000"]', "1"); await pg.waitForTimeout(150); const n = await pg.evaluate(() => counts.length); await pg.locator("#cashNoSales").click(); await pg.waitForTimeout(300);
    assert.equal(await pg.evaluate(() => counts.length), n);
  });
} else {
  await S.test("No sales is refused when there were cash sales", async () => { const n = await pg.evaluate(() => counts.length); await pg.locator("#cashNoSales").click(); await pg.waitForTimeout(300); assert.equal(await pg.evaluate(() => counts.length), n); });
}
await S.test("after a cash sale, No sales is refused", async () => {
  await x.sale("Cash"); await x.go("cash"); const n = await pg.evaluate(() => counts.length); await pg.locator("#cashNoSales").click(); await pg.waitForTimeout(300); assert.equal(await pg.evaluate(() => counts.length), n);
});
await S.test("the drawer still opens with its own paid in/out (take-outs before it don't count inside)", async () => {
  await pg.fill("#cashFloat", "50"); await x.tap("#cashOpen"); await pg.waitForTimeout(300); assert.ok(await pg.evaluate(() => !!drawerSession()));
  const n0 = await pg.evaluate(() => cashNums()); assert.equal(n0.pout, 0);
});
await S.test("everything reached the cloud", async () => { if (!x.fake) return; await until(() => [...x.fake.db].some(([k, v]) => JSON.stringify(v).includes("buying beer"))); });
await S.test("no errors along the way", async () => assert.deepEqual(x.errors, []));
await x.close(); await b.close(); await site.close(); S.end();
