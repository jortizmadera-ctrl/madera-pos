/* The alerts service: order tickets, the limit, and errors from customers' phones. */
import { suite } from "./lib/kit.mjs"; import { d1, kv, service } from "./lib/cloud.mjs";
import { createHash } from "node:crypto"; import { readFileSync } from "node:fs"; import assert from "node:assert/strict";
const KEY = "test-key-only", calls = [];
const db = d1(), send = await service(readFileSync(new URL("../alerts/worker.js", import.meta.url), "utf8"), { TICKET_KEY: KEY, VAPID_JWK: "{}", DB: db, SUBS: kv() },
  q => { const u = new URL(q.url); calls.push(u.pathname); return u.hostname === "firestore.googleapis.com" ? new Response("{}", { status: (q.headers.get("authorization") || "").includes("GOOD") ? 200 : 403 }) : new Response("", { status: 500 }); });
for (const q of readFileSync(new URL("../alerts/schema.sql", import.meta.url), "utf8").split(";\n").map(x => x.trim()).filter(Boolean)) await db.prepare(q).run();
const post = async (path, body, ip = "10.0.0.1") => { const r = await send(path, { method: "POST", headers: { "CF-Connecting-IP": ip, "content-type": "text/plain", origin: "https://maderapos.pages.dev" }, body: JSON.stringify(body) }); return [r.status, await r.json(), r.headers.get("access-control-allow-origin")]; };
const id = n => ("order" + n + "aaaaaaaaaaaaaaaaaaaa").slice(0, 20), T = (n, ip, x = {}) => post("/ticket", { p: "m", b: "biz123", o: id(n), ...x }, ip);
const S = suite("Alerts service"), t = S.test;
await t("a ticket is the signature the Firebase rules expect", async () => { const [c, j, o] = await T(1); assert.equal(c, 200); assert.equal(o, "https://maderapos.pages.dev"); assert.equal(j.k, createHash("sha256").update([KEY, "m", "biz123", id(1), j.x, KEY].join("|")).digest("hex")); assert.ok(j.x > Date.now() + 9 * 6e4 && j.x <= Date.now() + 10 * 6e4 + 50); });
await t("4 orders in 10 minutes pass, the 5th doesn't", async () => { for (const n of [2, 3, 4]) assert.equal((await T(n))[0], 200); assert.deepEqual((await T(5)).slice(0, 2), [429, { error: "many" }]); });
await t("Try again on an order that already got a ticket always works", async () => assert.equal((await T(3))[0], 200));
await t("another phone isn't affected", async () => assert.equal((await T(6, "10.0.0.2"))[0], 200));
await t("another business isn't affected", async () => assert.equal((await T(7, "10.0.0.1", { b: "other1" }))[0], 200));
await t("one IPv6 home counts as one connection", async () => { for (const [n, a] of [[11, "2001:db8:1:2::1"], [12, "2001:db8:1:2:9:9:9:9"], [13, "2001:0db8:0001:0002::5"], [14, "2001:db8:1:2:0:0:0:7"]]) assert.equal((await T(n, a))[0], 200); assert.equal((await T(15, "2001:db8:1:2:abcd::3"))[0], 429); assert.equal((await T(16, "2001:db8:1:3::1"))[0], 200); });
await t("after 10 minutes it opens again, but 30 a day is the most", async () => {
  await db.prepare("UPDATE hits SET t = t - 660000").run(); assert.equal((await T(20))[0], 200);
  const k = (await db.prepare("SELECT k FROM hits WHERE o = ?1").bind(id(20)).first()).k; for (let i = 0; i < 26; i++) await db.prepare("INSERT INTO hits VALUES (?1, 'm:biz123', ?2, ?3)").bind("old" + i, k, Date.now() - 3600000 * 5).run(); assert.equal((await T(21))[0], 429); });
await t("60 orders in 10 minutes for one business is the most", async () => { for (let i = 0; i < 60; i++) await db.prepare("INSERT INTO hits VALUES (?1, 'm:busy1', ?2, ?3)").bind("busy" + i, "k" + i, Date.now() - 1000).run(); assert.equal((await T(30, "10.9.9.9", { b: "busy1" }))[0], 429); });
await t("the address itself is never saved", async () => assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM hits WHERE k LIKE '%.%' OR k LIKE '%:%' OR length(k) != 20 AND k NOT LIKE 'k%'").first()).n, 0));
await t("El Taburete always signs with its own name", async () => { const [c, j] = await post("/ticket", { p: "t", b: "whatever", o: id(40) }, "10.0.0.7"); assert.equal(c, 200); assert.equal(j.k, createHash("sha256").update([KEY, "t", "tbt", id(40), j.x, KEY].join("|")).digest("hex")); });
await t("bad ids are refused", async () => { for (const b of [{ p: "x", b: "biz123", o: id(1) }, { p: "m", b: "a b", o: id(1) }, { p: "m", b: "biz123", o: "short" }, { p: "m", b: "biz123" }]) assert.equal((await post("/ticket", b))[0], 400); });
await t("no Firebase reads are spent on tickets", async () => assert.equal(calls.length, 0));
await t("errors are cleaned, counted together and limited", async () => {
  for (let i = 0; i < 3; i++) assert.equal((await post("/err", { p: "m", b: "biz123", m: "TypeError: x at https://maderapos.pages.dev/pickup.html:12:3 ana@mail.com 787-555-1234", v: "Version 7.2", u: "iPhone · Safari" }))[0], 200);
  const r = await db.prepare("SELECT * FROM errs").all(); assert.equal(r.results.length, 1); assert.equal(r.results[0].n, 3); assert.equal(r.results[0].m, "TypeError: x at pickup.html:12:3 (email) (number)");
  for (let i = 0; i < 7; i++) assert.equal((await post("/err", { p: "m", b: "biz123", m: "e" + i, v: "7.2" }))[0], 200); assert.equal((await post("/err", { p: "m", b: "biz123", m: "one more", v: "7.2" }))[0], 429); assert.equal((await post("/err", { p: "m", b: "biz123", m: "" }, "10.0.0.8"))[0], 400); });
const jwt = w => "x".repeat(40) + "." + Buffer.from(JSON.stringify({ user_id: "member01" })).toString("base64url") + "." + w + "y".repeat(80);
await t("only members of the business can read or clear its error list", async () => {
  const q = { p: "m", b: "biz123", dev: "abcd1234" }; assert.equal((await post("/pos-errs", { ...q, t: jwt("BAD") }))[0], 403); assert.equal((await post("/pos-errs", q))[0], 403);
  const [c, j] = await post("/pos-errs", { ...q, t: jwt("GOOD") }); assert.equal(c, 200); assert.equal(j.list.length, 8); assert.deepEqual(Object.keys(j.list[0]).sort(), ["m", "n", "t", "u", "v"]); assert.equal((await post("/pos-errs", { ...q, b: "other1", t: jwt("GOOD") }))[1].list.length, 0);
  assert.deepEqual((await post("/pos-errs", { ...q, t: jwt("GOOD"), clear: true }))[1], { list: [] }); assert.equal((await post("/pos-errs", { ...q, t: jwt("GOOD") }))[1].list.length, 0); });
await t("the old address still answers", async () => { const r = await send("/"); assert.equal(await r.text(), "Madera alerts"); assert.equal((await post("/pos-paid", { p: "t", dev: "abcd1234" }))[0], 403); assert.equal((await post("/notify", { p: "t", o: id(90) }))[0], 200); });
S.end();
