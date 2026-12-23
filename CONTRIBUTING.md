# Contributing

Thanks for helping. Madera POS is a single-file web app with no build step, so changes are easy to try.

## Reporting a problem
Open an issue and say what you tapped, what you expected, and what happened. A screenshot helps. If the app shows errors, open **Customizations, then This device, then Device check**, tap **Copy**, and paste it in. Don't include real customer names, phone numbers or card details.

For security problems, use [SECURITY.md](SECURITY.md) instead of a public issue.

## Sending a change
1. Fork the repo and make a branch.
2. Keep changes small and focused. Match the style of the surrounding code. Every screen is in English, Spanish, French and Portuguese.
3. Run the tests: `cd tests`, `npm ci`, `npx playwright install chromium`, `npm test`. GitHub runs them again when you open the pull request.
4. If you change `index.html`, bump the cache name in `sw.js`.
5. Open a pull request that explains what changed and why.

By contributing you agree your work is released under the [MIT license](LICENSE).
