/* The small address that Google's sign-in uses (signin/): everything of Firebase's goes through word for word, only to Firebase, and any other page opens the app. */
import assert from "node:assert/strict"; import { readFileSync } from "node:fs"; import { suite, cfg } from "./lib/kit.mjs";
const S = suite("The address of Google's sign-in"), read = f => readFileSync(new URL("../signin/" + f, import.meta.url), "utf8"), door = (await import("data:text/javascript," + encodeURIComponent(read("_worker.js")))).default, at = "https://" + cfg.door, home = "https://" + cfg.doorHome;
let asked = [], shelf = []; const env = { ASSETS: { fetch: async r => { shelf.push(r.url); return new Response("a page"); } } }, real = globalThis.fetch;
const go = async (path, o, answer = () => new Response("helper", { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "max-age=1800", "set-cookie": "a=b" } })) => { asked = []; shelf = []; globalThis.fetch = async (u, x) => { asked.push([String(u), x]); return answer(); }; try { return await door.fetch(new Request(at + path, o), env); } finally { globalThis.fetch = real; } };
await S.test("Firebase's pages come through as they are, from Firebase and from nowhere else", async () => {
  const q = "/__/auth/handler?apiKey=k&providerId=google.com&redirectUrl=https%3A%2F%2Fx.test%2F", r = await go(q, { headers: { cookie: "a=1", "x-other": "1", accept: "text/html", referer: "https://x.test/" } });
  assert.equal(asked.length, 1); assert.equal(asked[0][0], home + q); assert.equal(asked[0][1].method, "GET"); assert.equal(asked[0][1].redirect, "manual"); assert.deepEqual([...asked[0][1].headers.keys()], ["accept"], "only what it needs is passed on");
  assert.equal(r.status, 200); assert.equal(await r.text(), "helper"); assert.equal(r.headers.get("content-type"), "text/html; charset=utf-8"); assert.equal(r.headers.get("cache-control"), "max-age=1800"); assert.equal(r.headers.get("set-cookie"), null); assert.equal(r.headers.get("x-robots-tag"), "noindex"); assert.deepEqual(shelf, []);
  const n = await go("/__/firebase/init.json", {}, () => new Response("Site Not Found", { status: 404 })); assert.equal(n.status, 404, "a no of Firebase's stays a no"); assert.equal(asked[0][0], home + "/__/firebase/init.json");
});
await S.test("what a form sends goes through; anything else is refused without asking Firebase", async () => {
  await go("/__/auth/handler", { method: "POST", body: "state=1&code=2", headers: { "content-type": "application/x-www-form-urlencoded" } }); assert.equal(asked[0][1].method, "POST"); assert.equal(asked[0][1].headers.get("content-type"), "application/x-www-form-urlencoded"); assert.equal(await new Response(asked[0][1].body).text(), "state=1&code=2");
  for (const method of ["DELETE", "PUT", "PATCH", "OPTIONS"]) { const r = await go("/__/auth/handler", { method }); assert.equal(r.status, 405, method); assert.deepEqual(asked, []); }
});
await S.test("no other page reaches Firebase, however it is written", async () => {
  for (const p of ["/", "/x", "/__", "/__auth/handler", "/__/../x", "/__/auth/../../x", "/a/__/auth/handler", "//evil.test/__/auth/handler", "/?/__/auth/", "/%5F%5F/auth/handler"]) { await go(p); assert.deepEqual(asked, [], p); assert.equal(shelf.length, 1, p); }
  for (const p of ["/__/@evil.test/x", "/__//evil.test/x", "/__/auth/handler?u=https://evil.test"]) { await go(p); assert.equal(asked.length, 1); assert.equal(new URL(asked[0][0]).origin, home, p); }
});
await S.test("its settings: only /__/ wakes it up, and every other page opens the app", async () => {
  assert.deepEqual(JSON.parse(read("_routes.json")), { version: 1, include: ["/__/*"], exclude: [] }); assert.equal(read("_redirects"), `/robots.txt /robots.txt 200\n/* ${cfg.doorApp} 302\n`); assert.match(read("robots.txt"), /Disallow: \//);
  assert.ok(cfg.live.includes(at + "/__/auth/handler") && cfg.liveText[at + "/__/auth/handler"], "the hourly check looks at it too");
});
await S.test("the app signs in with it, and with the same project as always", async () => {
  const s = readFileSync(new URL(cfg.app === "madera" ? "../config.js" : "../tbt-pickup/index.html", import.meta.url), "utf8"); assert.equal(s.match(/authDomain: "([^"]+)"/)[1], cfg.door); assert.equal(s.match(/projectId: "([^"]+)"/)[1] + ".firebaseapp.com", cfg.doorHome);
});
S.end();
