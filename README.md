# Madera POS

A free, open-source **point-of-sale web app for bars and restaurants in Puerto Rico**. It runs in any modern browser, installs like an app on phones, tablets and laptops, keeps working when the internet drops, and is fully bilingual (English and Spanish).

**Live app:** https://maderapos.pages.dev &nbsp;·&nbsp; **License:** MIT &nbsp;·&nbsp; **Built in:** Guayanilla, Puerto Rico

> Try it without an account: open the live app and tap **"Try it on this device first"**. The practice business never leaves your device.

## What it does

- **Orders and tables:** open checks, add items and sizes, notes, discounts, tips and the IVU tax, with a rate you set.
- **Checks:** split a check, combine two checks into one, void, refund, and restore deleted orders.
- **Kitchen screen:** send items to the kitchen and mark them done.
- **Cash drawer:** open and close the drawer with a count, tied to the day's sales.
- **Staff:** per-person PINs and roles, clock in and out, schedules, and hourly pay reports.
- **Reports:** daily sales, receipts you can print or view, and an accounting export in a QuickBooks Online journal layout.
- **Inventory and stock counts.**
- **Offline first:** orders are saved on the device and sync when the connection returns.
- **Backups:** automatic cloud copies about every 3 hours, one-tap **Test restore** (changes nothing), and a restore that only adds missing orders.
- **Device check:** a screen that shows connection, backup age and recent errors, with a copy button for support.
- **Multi-business:** many businesses on one install, kept apart by database security rules. Staff join with single-use invite codes.
- **Sign-in:** Google or email and password, with password reset.
- **Bilingual:** switch between English and Spanish at any time.

## How it works

| Piece | Choice |
| --- | --- |
| App | One self-contained `index.html`. No build step and no framework to install. |
| Data | Firebase Authentication and Cloud Firestore |
| Hosting | Cloudflare Pages (any static host works) |
| Offline | Service worker (`sw.js`) plus a local cache and sync queue |
| Install | Web app manifest, so it can be added to a home screen |

The Firebase settings in `config.js` are **not secrets**. They identify a project; they don't unlock it. What keeps each business's data private is the set of **Firestore security rules** in your Firebase project.

## Repository map

| File | What it is |
| --- | --- |
| `index.html` | The whole application |
| `config.js` | The one file you edit to run your own copy (Firebase project, who runs it, contact email) |
| `robots.txt`, `sitemap.xml`, `llms.txt`, `404.html` | Search-engine and AI-crawler files, and a real "not found" page |
| `sw.js` | Service worker for offline use. Bump its cache name when you change the app. |
| `manifest.json`, `icon-*.png` | Install-to-home-screen settings and icons |
| `privacy.html`, `terms.html`, `refunds.html`, `cookies.html`, `accessibility.html`, `operator.html` | Legal and information pages, filled in from `config.js` |
| `SETUP.md` | Step-by-step guide to run your own copy |
| `ROLLBACK.md` | How to go back to the last good version in one step |
| `TEST-CHECKLIST.md` | Checks to run before relying on it in a real shop |
| `SECURITY.md`, `CONTRIBUTING.md` | Reporting problems and contributing |

## Run your own copy

Read [SETUP.md](SETUP.md). In short: create a Firebase project, put its settings in `config.js`, publish security rules, and upload the files to any static host.

## Important notes

- **Security rules are required.** Never run this against a Firebase project without Firestore rules that keep each business's data apart. A copy of the rules is not in this repository yet.
- **Money and tax.** Madera POS is a tool for keeping records. You are responsible for your own tax filings and for checking that totals are right. See the [terms](terms.html).
- **Legal pages are a template** written for one operator in Puerto Rico. If you run your own copy, replace them with text that fits you, and have a local attorney review them.

## Contributing and support

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). To report a security problem privately, see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © 2026 Jan L. Ortiz. The code is open source. The hosted service at maderapos.pages.dev is governed by its [terms](terms.html).
