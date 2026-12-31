/* Is everything up? Opens the live addresses the way a phone would. GitHub runs this by itself; if something fails, GitHub sends an email.
   It also asks the alerts service when it last did its own check (every 5 minutes), in case that one ever stops. */
import cfg from "./config.mjs";
const sleep = ms => new Promise(r => setTimeout(r, ms)), want = cfg.liveText || {};
async function look(u) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 20000), t0 = Date.now();
  try {
    const r = await fetch(u, { signal: c.signal, headers: { "user-agent": "Mozilla/5.0 (compatible; uptime check)", "cache-control": "no-cache" } }), b = await r.text();
    if (r.status !== 200) return { why: "answered " + r.status }; if (want[u] && !b.includes(want[u])) return { why: `opened, but without “${want[u]}”` };
    const p = b.match(/<script src="(pos-[0-9a-f]{12}\.js)"/); if (p) { const q = await fetch(new URL(p[1], u), { signal: c.signal }), n = q.status === 200 ? (await q.text()).length : 0; if (n < 1e6) return { why: "opened, but its program " + (n ? "is cut" : "answered " + q.status) }; }      /* Version 8.9 · the program of a POS app is a file of its own */
    return { ms: Date.now() - t0 };
  } catch (e) { return { why: e.name === "AbortError" ? "took more than 20 seconds" : `didn't answer (${(e.cause && e.cause.code) || e.message})` }; } finally { clearTimeout(t); }
}
const list = await Promise.all(cfg.live.map(async u => { let r; for (let i = 0; i < 3; i++) { if (i) await sleep(20000); r = await look(u); if (!r.why) break; } return [u.replace(/^https:\/\//, ""), r]; }));      /* three tries, 20 seconds apart, before saying it's down */
if (cfg.heartbeat) { let j = null; for (let i = 0; i < 3 && !j; i++) { if (i) await sleep(20000); j = await fetch(cfg.heartbeat).then(r => r.ok ? r.json() : null).catch(() => null); } const min = j && j.at ? Math.round((Date.now() - j.at) / 6e4) : -1; list.push(["the 5-minute check", min >= 0 && min < 30 ? { ms: 0 } : { why: min < 0 ? "didn't say when it last ran" : `last ran ${min} minutes ago` }]); }
for (const u of cfg.closed || []) { let c = 0; for (let i = 0; i < 3 && c !== 403; i++) { if (i) await sleep(10000); c = await fetch(u).then(r => r.status, () => 0); } list.push(["the data is closed: " + u.split("/documents/")[1].split("?")[0], c === 403 ? { ms: 0 } : { why: c ? "somebody who isn't signed in gets " + c + " and not a no" : "didn't answer" }]); }      /* Version 9.1 · if the rules of the database were ever opened by mistake, this says it within the hour */
for (const [name, r] of list) console.log(r.why ? `DOWN ${name}: ${r.why}` : `ok   ${name} (${r.ms} ms)`);
const bad = list.filter(([, r]) => r.why); if (bad.length) { console.log(`::error title=An app isn't answering::${bad.map(([n, r]) => n + " " + r.why).join(" · ")}`); process.exit(1); }
