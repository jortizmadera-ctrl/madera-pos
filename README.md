# Madera POS

[![Tests](https://github.com/jortizmadera-ctrl/madera-pos/actions/workflows/tests.yml/badge.svg)](https://github.com/jortizmadera-ctrl/madera-pos/actions/workflows/tests.yml)

An open-source **point-of-sale web app for bars and restaurants in Puerto Rico**. It runs in any modern browser, installs like an app on phones, tablets and laptops, keeps working when the internet drops, and speaks English, Spanish, French and Portuguese. It comes with **Madera Pickup**, a page where a business's customers order ahead from their phones.

**Live app:** https://maderapos.pages.dev &nbsp;·&nbsp; **Version:** 9.1.1 (2026-12-31) &nbsp;·&nbsp; **License:** MIT &nbsp;·&nbsp; **Built in:** Guayanilla, Puerto Rico

> Try it without an account: open the live app and tap **"Try it on this device first"**. The practice business never leaves your device.

## What it does

- **Orders and tables:** open checks, add items and sizes, notes, discounts, tips and the IVU tax, with a rate you set.
- **Checks:** split a check, combine two checks into one, void, refund, and restore deleted orders.
- **Kitchen screen:** send items to the kitchen and mark them done.
- **Cash drawer:** open and close the drawer with a count, tied to the day's sales. Only an Admin can delete a saved count, with a reason that stays in the activity log.
- **Staff:** per-person PINs and roles, clock in and out, schedules, and hourly pay reports.
- **Reports:** daily sales, receipts you can print or view, and an accounting export in a QuickBooks Online journal layout.
- **Inventory and stock counts.**
- **Photos of the items:** added from a phone or computer, shown while selling and on the ordering page. Each button takes the main color of its photo, or one you pick.
- **Your own look:** 15 color themes for light and dark (black and white and high contrast among them), your own color with matching ones suggested, always checked so the words can be read, and 12 fonts.
- **Offline first:** orders are saved on the device and sync when the connection returns.
- **Backups:** automatic cloud copies about every 3 hours, one-tap **Test restore** (changes nothing), and a restore that only adds missing orders.
- **Device check:** a screen that shows connection, backup age and recent errors, with a copy button for support.
- **Your own profile:** each person changes their own name, photo, phone and PIN, after typing that PIN.
- **Online orders (Madera Pickup):** each business gets its own ordering link. Orders land in the POS, the customer's phone gets an alert when the order is accepted and ready, and a limit stops fake orders.
- **Phone alerts** for the staff devices that turn them on: paid orders and new online orders. Whoever runs the apps also gets one if something stops working.
- **Multi-business:** many businesses on one install, kept apart by database security rules. Staff join with single-use invite codes.
- **Sign-in:** Google or email and password, with email confirmation and password reset. A device can keep several accounts and open each one with one tap. People can delete their own account.
- **Four languages:** English, Spanish, French and Portuguese, at any time.
- **Error report:** what failed on any device or on a customer's phone, inside Help. The first time that something fails, whoever runs the apps gets an alert.
- **Mistakes can be undone:** what is deleted comes back with one tap, a strange amount is asked before it counts, and an order charged on two devices is noticed.

## How it works

| Piece | Choice |
| --- | --- |
| App | One self-contained `index.html`, and `pickup.html` for the customers' ordering page. No build step and no framework to install. When it is published, the big program inside `index.html` goes out in a file of its own (`pos-<12 letters>.js`, named after what it says), so opening the app again brings about 165 KB instead of 750 KB. `sw.js` keeps the page and its program as a pair, also with no internet; a copy published as one file works just the same. |
| Data | Firebase Authentication and Cloud Firestore. Each device keeps its own copy of every paid order and asks only for the ones that changed |
| Hosting | Cloudflare Pages (any static host works) |
| Offline | Service worker (`sw.js`) plus a local cache and sync queue |
| Alerts, photos of the items, order limit, error reports, a check every 5 minutes | A small Cloudflare Worker with a KV store and a D1 database (`alerts/`) |
| Install | Web app manifest, so it can be added to a home screen |

The Firebase settings in `config.js` are **not secrets**. They identify a project; they don't unlock it. What keeps each business's data private is the set of **Firestore security rules** in your Firebase project.

## Repository map

| File | What it is |
| --- | --- |
| `index.html` | Madera POS, the whole application |
| `pickup.html`, `pickup-sw.js`, `pickup.webmanifest`, `pickup-*` | Madera Pickup, the customers' ordering page (`/order/<business>`) |
| `zxing.min.js` | Reads the barcode of an ID on the ordering page (ZXing, Apache 2.0). It loads only when a business sells alcohol online |
| `lang-frpt.json` | French and Portuguese, loaded only when used |
| `show.js` | The slides that play by themselves on someone's first visit, and from the button at the bottom of the first page. Only that page loads it |
| `config.js` | The one file you edit to run your own copy (Firebase project, who runs it, contact email) |
| `robots.txt`, `sitemap.xml`, `llms.txt`, `404.html` | Search-engine and AI-crawler files, and a real "not found" page |
| `8c1f4e0b7a2d49d6b35e9a7710c6f2de.txt` | Tells Bing and the other search engines of IndexNow that this address is ours. It is public by design |
| `sw.js` | Service worker for offline use. Bump its cache name when you change the app. |
| `_redirects` | Sends `/order/…` to the ordering page (Cloudflare Pages) |
| `signin/` | A small site of its own (Cloudflare Pages project `madera-pos`): it lends its address to Google's sign-in, so Google says `madera-pos.pages.dev` and not the name of the Firebase project. Publish it only if it changes |
| `manifest.json`, `icon-*.png`, `pos-icon-*.png` | Install-to-home-screen settings and icons |
| `alerts/` | The Worker behind phone alerts, the photos of the items, the order limit, error reports and the 5-minute check, and its database tables |
| `tests/`, `.github/workflows/` | The tests, the two jobs GitHub runs by itself, and the one that builds the Android app |
| `about.html` | What Madera POS is, in plain words: the home page for Google's review of the sign-in |
| `privacy.html`, `terms.html`, `refunds.html`, `cookies.html`, `accessibility.html`, `delete-account.html`, `operator.html` | Legal and information pages, filled in from `config.js` |
| `android/` | The Android app for Google Play: it opens the site full screen. See [The Android app](#the-android-app) |
| `.well-known/assetlinks.json` | Tells Android that the app and the site have the same owner. Without it, the app shows a browser bar |
| `SETUP.md` | Step-by-step guide to run your own copy |
| `ROLLBACK.md` | How to go back to the last good version in one step |
| `TEST-CHECKLIST.md` | Checks to run before relying on it in a real shop |
| `SECURITY.md`, `CONTRIBUTING.md` | Reporting problems and contributing |

## When someone doesn't pay

Payments are off until the Stripe links are in `config.js`. From then on, an owner who opens Stripe's page and comes back without paying is asked what stopped them, and so is one who cancels: one tap, a few words if they want, and **Skip** is always there. It comes at most once a week, never over an order, and never to someone who paid. The answers stay with the business (`why` in its record) and whoever runs the app reads them in `operator.html`.

## Tests

GitHub runs them by itself: **Tests** on every change, and **Is everything up?** about once an hour (GitHub picks the exact minute), which opens the live addresses and emails the owner if one stops answering.

The Worker in `alerts/` looks more often: every 5 minutes it opens every page and asks both databases. If something fails twice in a row, it sends an alert to the devices that turned on **If something stops working**, and another one when it is back. The hourly job also checks that the Worker itself keeps looking.

They open the real app in a browser with a pretend cloud and sell, refund, send to the kitchen, back up and restore, order online, work without internet, keep and delete accounts, turn alerts on and off, follow every movement from its first moment to its last, change the ordering page from inside the POS, and try every screen in four languages. The main ones also run in the engine iPhones use. To run them on your computer you need Node 22 or newer:

```
cd tests
npm ci
npx playwright install chromium
npm test
```

One group only: `node run.mjs selling`.

## The Android app

`android/` is a small app that opens the site full screen in the phone's own browser engine (a [Trusted Web Activity](https://developer.chrome.com/docs/android/trusted-web-activity/)). What is published on the site shows up in the app by itself, so the app only needs a new file on Google Play when Google asks for a newer Android version or its icon or permissions change.

- **Build it:** on GitHub, **Actions > Android app > Run workflow**. The files come out at the bottom of that run's page: `madera-pos.aab` for Google Play and `madera-pos.apk` to try on a phone. The same job opens the app on a virtual phone and leaves pictures of it.
- **A new file for Google Play:** first add 1 to `versionCode` in `android/app/build.gradle`.
- **The signing key:** it lives in this project's secrets (`ANDROID_KEYSTORE`, in base64, and `ANDROID_KEYSTORE_PASSWORD`), never in the files.
- **The link with the site:** `.well-known/assetlinks.json` lists the fingerprint of the key that signs the app. Google Play signs it again with its own key, so that fingerprint goes in the list too (Play Console shows it under **App signing**).
- **Your own copy:** change `applicationId`, the address of the site and the icons, and use your own key.

## Run your own copy

Read [SETUP.md](SETUP.md). In short: create a Firebase project, put its settings in `config.js`, publish security rules, and upload the files to any static host.

## Important notes

- **Security rules are required.** Never run this against a Firebase project without Firestore rules that keep each business's data apart. The rules are not in this repository.
- **Money and tax.** Madera POS is a tool for keeping records. You are responsible for your own tax filings and for checking that totals are right. See the [terms](terms.html).
- **Legal pages are a template** written for one operator in Puerto Rico. If you run your own copy, replace them with text that fits you, and have a local attorney review them.

## Contributing and support

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). To report a security problem privately, see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © 2026 Jan L. Ortiz. The code is open source. The hosted service at maderapos.pages.dev is governed by its [terms](terms.html).
