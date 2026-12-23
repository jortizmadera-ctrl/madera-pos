/* A pretend Firebase for tests, in the browser. Same names as the real library (only what the apps use); every call goes to tests/lib/fake.mjs through window.__fake. */
const enc = v => v === undefined ? undefined : v === null || typeof v !== "object" ? v : v instanceof Timestamp ? { __ts: v.ms } : v.__st ? { __st: 1 } : Array.isArray(v) ? v.map(enc) : Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => [k, enc(x)]));
const dec = v => v === null || typeof v !== "object" ? v : "__ts" in v ? new Timestamp(v.__ts) : Array.isArray(v) ? v.map(dec) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, dec(x)]));
const call = async (op, a) => { const r = JSON.parse(await window.__fake(JSON.stringify({ op, ...a }))); if (r.code) { const e = new Error("Fake Firebase: " + r.code + " " + (r.msg || "")); e.code = r.code; throw e; } return r.v; };
/* ---- firebase-app ---- */
export const initializeApp = cfg => ({ cfg });
/* ---- firebase-firestore ---- */
export class Timestamp { constructor(ms) { this.ms = ms; } toMillis() { return this.ms; } toDate() { return new Date(this.ms); } static fromMillis(m) { return new Timestamp(m); } static now() { return new Timestamp(Date.now()); } valueOf() { return this.ms; } }
export const getFirestore = app => ({ app }), connectFirestoreEmulator = () => {}, serverTimestamp = () => ({ __st: 1 });
const join = (a, p) => [a && a.path, ...p].filter(Boolean).join("/");
export const doc = (a, ...p) => { const path = join(a, p); return { t: "d", path, id: path.split("/").pop() }; }, collection = (a, ...p) => ({ t: "c", path: join(a, p) });
export const where = (f, o, v) => ({ w: [f, o, enc(v)] }), limit = n => ({ l: n }), orderBy = (f, d) => ({ o: [f, d] }), query = (c, ...k) => ({ ...c, k: [...(c.k || []), ...k] });
const meta = { fromCache: false, hasPendingWrites: false }, dsnap = (path, d) => ({ id: path.split("/").pop(), ref: { t: "d", path, id: path.split("/").pop() }, exists: () => d != null, data: () => d == null ? undefined : dec(d), metadata: meta });
const qsnap = l => { const docs = l.map(([p, d]) => dsnap(p, d)); return { docs, size: docs.length, empty: !docs.length, forEach: f => docs.forEach(f), metadata: meta, docChanges: () => docs.map(doc => ({ type: "added", doc })) }; };
export const getDoc = async r => dsnap(r.path, await call("get", { path: r.path })), getDocs = async q => qsnap(await call("list", { path: q.path, k: q.k || [] }));
const W = (op, r, data) => ({ op, path: r.path, data: data && enc(data) });
export const setDoc = (r, d, o) => call("write", { w: [{ ...W("set", r, d), merge: !!(o && o.merge) }] }), updateDoc = (r, d) => call("write", { w: [W("update", r, d)] }), deleteDoc = r => call("write", { w: [W("delete", r)] });
export const writeBatch = () => { const w = [], b = { set: (r, d, o) => (w.push({ ...W("set", r, d), merge: !!(o && o.merge) }), b), update: (r, d) => (w.push(W("update", r, d)), b), delete: r => (w.push(W("delete", r)), b), commit: () => call("write", { w }) }; return b; };
export const runTransaction = async (db, f) => { for (let i = 0; ; i++) { const w = [], seen = {}, tx = { get: async r => { const d = await call("get", { path: r.path }); seen[r.path] = JSON.stringify(d); return dsnap(r.path, d); }, set: (r, d) => (w.push(W("set", r, d)), tx), update: (r, d) => (w.push(W("update", r, d)), tx), delete: r => (w.push(W("delete", r)), tx) }; const v = await f(tx); try { await call("write", { w, seen }); return v; } catch (e) { if (e.code !== "aborted" || i > 4) throw e; } } };
let lid = 0; const L = window.__fakeL || (window.__fakeL = new Map());
window.__fakePush = (id, v, code) => { const l = L.get(id); if (!l) return; if (code) { L.delete(id); const e = new Error("Fake Firebase: " + code); e.code = code; if (l.err) l.err(e); return; } l.cb(l.r.t === "d" ? dsnap(l.r.path, v) : qsnap(v)); };
export const onSnapshot = (r, a, b, c) => { const [cb, err] = typeof a === "function" ? [a, b] : [b, c], id = "l" + (++lid) + Math.random().toString(36).slice(2, 7); L.set(id, { r, cb, err }); call("listen", { id, path: r.path, k: r.k || [], t: r.t }).catch(e => err && err(e)); return () => { L.delete(id); call("unlisten", { id }).catch(() => {}); }; };
export const disableNetwork = async () => {}, enableNetwork = async () => {};
/* ---- firebase-auth ---- */
const AK = "__fakeAuth", subs = new Set(), auth0 = { currentUser: null, languageCode: null, ready: false };
const user = u => u && ({ ...u, providerData: [{ providerId: u.prov }], getIdToken: async () => "h." + btoa(JSON.stringify({ user_id: u.uid })).replace(/=+$/, "") + ".sig" + "x".repeat(100), reload: async () => { const n = await call("whoami", {}); if (n && auth0.currentUser) auth0.currentUser.emailVerified = n.emailVerified; } });
const set = u => { auth0.currentUser = user(u); try { u ? localStorage.setItem(AK, u.uid) : localStorage.removeItem(AK); } catch (e) {} subs.forEach(f => f(auth0.currentUser)); return auth0.currentUser; };
const boot = (async () => { let id = null; try { id = localStorage.getItem(AK); } catch (e) {} const u = id ? await call("resume", { uid: id }) : null; auth0.currentUser = user(u); auth0.ready = true; })();
export const getAuth = () => auth0, connectAuthEmulator = () => {}, getRedirectResult = async () => { await boot; return null; }, signInWithRedirect = async () => {};
export const onAuthStateChanged = (a, cb) => { let on = true; const f = u => on && cb(u); boot.then(() => { if (on) { subs.add(f); f(auth0.currentUser); } }); return () => { on = false; subs.delete(f); }; };
export const signInWithEmailAndPassword = async (a, email, pw) => ({ user: set(await call("signIn", { email, pw })) }), createUserWithEmailAndPassword = async (a, email, pw) => ({ user: set(await call("signUp", { email, pw })) });
export class GoogleAuthProvider { constructor() { this.id = "google.com"; } setCustomParameters() {} addScope() {} } export class OAuthProvider { constructor(id) { this.id = id; } setCustomParameters() {} addScope() {} }
export const signInWithPopup = async (a, p) => ({ user: set(await call("popup", { prov: p.id })) }), reauthenticateWithPopup = async (u, p) => call("reauthPopup", { prov: p.id });
export const EmailAuthProvider = { credential: (email, pw) => ({ email, pw }) }, reauthenticateWithCredential = (u, c) => call("reauth", c);
export const updateProfile = async (u, o) => { u.displayName = o.displayName; await call("profile", o); }, sendEmailVerification = async () => call("mail", { kind: "verify" }), sendPasswordResetEmail = async (a, email) => call("mail", { kind: "reset", email });
export const signOut = async () => { await call("signOut", {}); set(null); }, deleteUser = async () => { await call("deleteUser", {}); set(null); };
export const setPersistence = async () => {}, browserLocalPersistence = {}, indexedDBLocalPersistence = {};
