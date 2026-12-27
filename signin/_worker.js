/* The address that Google's sign-in page shows ("to continue to ...") is the one the sign-in goes back to. Firebase's own one carries the name of its project,
   so this small door, on an address with the right name, takes its place. It is Firebase's own way: option 3 of https://firebase.google.com/docs/auth/web/redirect-best-practices
   Everything under /__/ is answered by Firebase, word for word, and nothing is kept. Any other page of this address opens the app (_redirects).
   What Google gives back travels after the # of the address, which a browser never sends: it doesn't pass through here.
   It lives apart from the app on purpose: publishing the app again can't take it away. */
const HOME = "https://actually-1nd3xp05.firebaseapp.com", KEEP = ["accept", "accept-language", "content-type", "if-none-match", "user-agent"];
export default {
  async fetch(req, env) {
    const u = new URL(req.url); if (!u.pathname.startsWith("/__/")) return env.ASSETS.fetch(req);
    if (!["GET", "HEAD", "POST"].includes(req.method)) return new Response("Method not allowed", { status: 405, headers: { allow: "GET, HEAD, POST" } });
    const h = new Headers(); for (const k of KEEP) { const v = req.headers.get(k); if (v) h.set(k, v); }
    const r = await fetch(HOME + u.pathname + u.search, { method: req.method, headers: h, body: req.method === "POST" ? req.body : undefined, redirect: "manual" }), o = new Response(r.body, r);
    o.headers.delete("set-cookie"); o.headers.set("x-robots-tag", "noindex"); return o;
  }
};
