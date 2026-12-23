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
Every version since 7.1 is saved here with its number. Ask Claude: "Put Madera POS v7.1 back." The list is under **Tags** on the repository page. Madera Pickup is in the same tag.

## If the problem is the Firebase rules
Online orders or sign-ups not going in right after new rules were published? In console.firebase.google.com open the project, then **Firestore Database**, then **Rules**. The list on the left has every version you published, with its date. Click the last good one, copy all of it, paste it over the current rules and tap **Publish**.

## After a rollback
- Tell Claude what broke so it can be fixed before the next update.
- Do not roll back during a busy shift unless the app is truly unusable. Finish the shift on paper first if needed.
