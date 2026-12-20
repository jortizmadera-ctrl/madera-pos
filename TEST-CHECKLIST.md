# Test checklist (for Jan, on the real devices)

Plain steps. Do these once before opening to real customers, and again after big updates. Tick each box.

## A. Backup restore test (5 minutes, nothing is changed)
- [ ] Open the POS and sign in as the owner or manager.
- [ ] Open **Customizations**, then **Modes & backup**.
- [ ] Tap **Back up now**. Wait for the message that says it worked.
- [ ] In the list, find the newest row and tap **Test restore**.
- [ ] A message appears saying how many paid and open orders the backup holds. It should say **"Nothing was changed."** That means the backup can be read and restored.
- [ ] Tap **Download** on one row and confirm a file lands on the device.
- [ ] Only if something is really missing: tap **Restore missing orders**. It only adds orders that are missing and never deletes or overwrites anything.

## B. The 3-step device check (2 minutes)
- [ ] 1. Open **Customizations**, then **This device**, then **Device check**.
- [ ] 2. Read the lines. Every line should be a check mark. Any warning line says what to fix.
- [ ] 3. Look at **Recent errors**. It should say none. If it lists errors, tap **Copy**, and paste them to Claude.

## C. Two-device sync (5 minutes)
- [ ] Sign in on two devices (for example phone and laptop).
- [ ] Add an item to an order on device 1. It appears on device 2 within a few seconds.
- [ ] Close that order on device 2. It disappears as open on device 1.
- [ ] Turn off Wi-Fi on device 1, ring up a test sale, turn Wi-Fi back on. The sale shows up on device 2.

## D. Full test shift (one real shift, ideally a slow one)
- [ ] Open the drawer with a starting cash amount.
- [ ] Ring up: a cash sale, a card sale, a split check, a discount, a void, and a refund.
- [ ] Combine two checks into one (Madera POS only for now) and pay it.
- [ ] Send items to the kitchen and mark them done. Note anything that looks wrong and what you saw on screen.
- [ ] Print or view the receipt.
- [ ] Close the drawer. The cash count should match what is really in the drawer.
- [ ] Check the day's report totals against the paper tally.
- [ ] Run section B again at the end.

## If anything fails
Write down what you tapped and what you saw, take a photo of the screen, and send it to Claude. Do not guess or retry in the middle of a rush.
