# Rollback: go back to the last good version (Madera POS)

Use this if a new update breaks something and you need the old version back **now**.

## Fastest way (about 1 minute, no code)
1. Go to dash.cloudflare.com and sign in.
2. Click **Workers & Pages**, then click **maderapos**.
3. Click the **Deployments** tab.
4. Find the last deployment from **before** the problem (check the date and time).
5. Click the **three dots** at the right of that row, then **Rollback to this deployment**, then confirm.
6. Open maderapos.pages.dev on a device and reload. If it still shows the old screen, close the app fully and open it again (it updates itself within a minute).

Nothing stored in the app is lost by a rollback: orders, staff and settings live in the cloud and on the device, not in the app file.

## Second way (from GitHub)
Every released version is saved in this repository. Ask Claude: "Restore madera-pos to tag known-good-2026-12-20 and deploy it." The tags are listed under **Releases / Tags** on the repo page.

## After a rollback
- Tell Claude what broke so it can be fixed before the next update.
- Do not roll back during a busy shift unless the app is truly unusable. Finish the shift on paper first if needed.
