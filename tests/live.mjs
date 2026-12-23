/* Is everything up? Opens the live addresses the way a phone would. GitHub runs this by itself; if something fails, GitHub sends an email. */
import cfg from "./config.mjs";
const sleep = ms => new Promise(r => setTimeout(r, ms)), want = cfg.liveText || {};
async function look(u) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 20000), t0 = Date.now();
  try {
    const r = await fetch(u, { signal: c.signal, headers: { "user-agent": "Mozilla/5.0 (compatible; uptime check)", "cache-control": "no-cache" } }), b = await r.text();
    if (r.status !== 200) return { why: "answered " + r.status }; if (want[u] && !b.includes(want[u])) return { why: `opened, but without “${want[u]}”` }; return { ms: Date.now() - t0 };
  } catch (e) { return { why: e.name === "AbortError" ? "took more than 20 seconds" : `didn't answer (${(e.cause && e.cause.code) || e.message})` }; } finally { clearTimeout(t); }
}
const list = await Promise.all(cfg.live.map(async u => { let r; for (let i = 0; i < 3; i++) { if (i) await sleep(20000); r = await look(u); if (!r.why) break; } return [u.replace(/^https:\/\//, ""), r]; }));      /* three tries, 20 seconds apart, before saying it's down */
for (const [name, r] of list) console.log(r.why ? `DOWN ${name}: ${r.why}` : `ok   ${name} (${r.ms} ms)`);
const bad = list.filter(([, r]) => r.why); if (bad.length) { console.log(`::error title=An app isn't answering::${bad.map(([n, r]) => n + " " + r.why).join(" · ")}`); process.exit(1); }
