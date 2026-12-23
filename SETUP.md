# Run your own copy of Madera POS

You need a free Google account (for Firebase) and a free Cloudflare account (or any static host). No coding tools are needed.

## 1. Create a Firebase project
1. Go to console.firebase.google.com and click **Add project**. Name it anything.
2. In the project, open **Build, then Authentication, then Get started**. Turn on **Email/Password** and, if you want it, **Google**.
3. Open **Build, then Firestore Database, then Create database**. Choose a region close to you. Start in **production mode**.
4. Open **Project settings, then Your apps, then the web icon (</>)** and register a web app. Copy the `firebaseConfig` values it shows.
5. Under **Authentication, then Settings, then Authorized domains**, add the address where you will host the app (for example `yourname.pages.dev`).

## 2. Publish security rules (do not skip)
Open **Firestore Database, then Rules**, and publish rules that let each signed-in business read and write only its own data. Without good rules, anyone who finds your project could read or change your data. This repository does not include a rules file, so write your own and test them in the Rules playground before opening to customers.

## 3. Edit `config.js`
- Paste your `firebaseConfig` values into the `firebase` block.
- Set `operator` (your name or company), `contactEmail` and `mailingAddress`. The legal pages show these.
- Leave `billing` alone unless you set up your own payments. Empty links turn it off.
- Set `demo: false` if you do not want the practice mode on the sign-in screen.

## 4. Host the files
1. In Cloudflare, open **Workers & Pages, then Create, then Pages, then Upload assets**.
2. Upload every file at the top of this repository. The folders (`alerts`, `tests`) are not part of the site.
3. Open the address Cloudflare gives you and sign in.

Phone alerts, the limit for fake online orders, and error reports from customers' phones need the small Worker in `alerts/`. Ours only answers our own address. To use yours, put `alerts/worker.js` on Cloudflare (its settings are explained at the top of the file), create its D1 database with `alerts/schema.sql`, and change the `madera-alerts` address in `index.html` and `pickup.html`. Without it, everything else works.

## 5. Check it works
Follow [TEST-CHECKLIST.md](TEST-CHECKLIST.md). At minimum, run **Back up now**, then **Test restore**, and look at **Device check** for errors.

## Updating later
Change the files, bump the cache name inside `sw.js` (for example `indexpos-v35` to `indexpos-v36`) so devices pick up the new version, and upload again. If an update goes wrong, see [ROLLBACK.md](ROLLBACK.md).
