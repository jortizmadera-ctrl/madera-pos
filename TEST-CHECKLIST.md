# Test checklist (for Jan, on the real devices)

Plain steps. Do these once before opening to real customers, and again after big updates. Tick each box.

## A. Backup restore test (5 minutes, nothing is changed)
- [ ] Open the POS and sign in as the owner or manager.
- [ ] Open **Settings**, then **Modes and backups**.
- [ ] Tap **Back up now**. Wait for the message that says it worked.
- [ ] In the list, find the newest row and tap **Test restore**.
- [ ] A message appears saying how many paid and open orders the backup holds. It should say **"Nothing was changed."** That means the backup can be read and restored.
- [ ] Tap **Download** on one row and confirm a file lands on the device.
- [ ] Only if something is really missing: tap **Restore missing orders**. It only adds orders that are missing and never deletes or overwrites anything.

## B. The 3-step device check (2 minutes)
- [ ] 1. Open **Settings**, then **This device**, then **Device check**.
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

## E. Version 8.6 (3 minutes)
- [ ] Close the app and open it again. The logo has no button on it, and the startup sound comes with it or, on an iPhone, with your first touch. Its volume and the off button are in **Personalization**, **Sounds**.
- [ ] In **Settings**, write "color changing" in the box at the top. It asks **Did you mean: Change the background color**. Tap it.
- [ ] Tap the circle of the background, move the color and tap **Cancel**: nothing changed. Try again with **Done**: it is saved.
- [ ] At the bottom of the Main Menu, tap **Account** and type the password of the account. It shows its data. Nobody else can open it without that password.
- [ ] The version, like **v9.1.2**, is at the bottom of the Main Menu. Tap it to see what is new.

## F. Version 8.7 (3 minutes)
- [ ] In the Register, the items with a photo have its main color: a gold label, a gold button. **Display** (top right) has **Color of each item** to go back to the one of the category.
- [ ] Your name, your role and the time are under the name of the place.
- [ ] Take an item off an order. Slide the white bar to a side: it leaves, and the item stays off.
- [ ] In the Main Menu, find the clock (the last page, if nobody moved it). Tap it: the calendar opens. In **Edit layout**, pull its corner. Where there is room, the card shows the whole month, also in January, May and October of 2027, which have six weeks.
- [ ] In **Cash Count**, tap **Delete** on a past count, pick the reason, tap **Next** and then **No, keep it**: nothing changed.
- [ ] Leave the app for a few seconds and come back: the logo and its sound play together.

## G. Version 8.8 (3 minutes)
- [ ] In **Cash Count**, open **Details** on a past count. An Admin sees **No sales** at the end. Tap it on a day when nothing was sold in cash: the count says **Even**. Tap **Undo**: it says what it said before.
- [ ] In **Transactions**, tap **Delete** on a cash receipt. The window has **The money never came in**. Tap **No, keep it**: nothing changed.

## H. The three points that apps made with AI often miss
The tests check all of this by themselves with every change. This is how to see it with your own eyes.
- [ ] **1. Everybody can use it (ADA).** On a computer, don't touch the mouse: **Tab** moves, **Enter** presses, **Esc** closes. The mark never gets lost and never leaves an open window. On an iPhone, turn on VoiceOver (Settings > Accessibility): every button says its name, and what you add to an order is read out.
- [ ] **2. The privacy policy is ours and it is true.** Open **Privacy** at the bottom of the first page. "Where your data goes" names every company and what it gets. If the code ever talks to a company that isn't there, the tests fail.
- [ ] **3. Deleting an account really deletes it.** The steps are on the page **Delete your account**. It erases the login and the records in the database, not only the screen. The tests look inside the database afterwards.

## I. Version 8.9 (3 minutes)
- [ ] Close the app and open it again. The whole opening plays at the start. On an Android phone with the app installed, or on a computer, its sound plays with it. On an iPhone the sound comes with your first touch, for example when you tap your name.
- [ ] Type your PIN: you are in at once. No logo and no sound stand in the way.
- [ ] Write an order, leave the app for a few seconds and come back: nothing covers it, and nothing sounds.
- [ ] Leave the app for a few seconds and come back: the logo and its sound play together.
- [ ] On a phone, open **Stock** and tap the last field at the bottom. With the keyboard open, you can still see what you write.
- [ ] Turn on airplane mode, close the app and open it: it opens. Turn it off again.

## J. The look: 18 points
The tests check most of these by themselves (`tests/v89.test.mjs`). With your own eyes, look at the Main Menu, the Register, Reports, Settings and one window.
- [ ] **1. Text starts on the left.** Only buttons, the PIN pad and the paid window are centered.
- [ ] **2. One set of icons.** Arrows, checks and stars are drawn like the rest, never an emoji.
- [ ] **3. Real names and pictures.** Nothing made up: your team, your items, your photos.
- [ ] **4. Color comes last.** With the phone in gray (Accessibility), you can still tell what is selected and what is wrong.
- [ ] **5. Titles in one line.** **6. Short words** on every button.
- [ ] **7. The same space** between things. **8. Few lines:** only between rows, and long explanations wait behind **More**.
- [ ] **9. Names in full,** in two lines if they need it. Never "Bolitas de Qu…".
- [ ] **10. Plain colors,** no washes. **11. One kind of card.** A line around it means it can be pressed.
- [ ] **12. Photos cut the same way.**
- [ ] **13. The strip of the clock** has the color of the top of the screen.
- [ ] **14. The keyboard** never covers what you are writing.
- [ ] **15. Settings in groups.** **16. Dates in words:** "Mon, Dec 28", not "2026-12-28".
- [ ] **17. What you press shows it.** **18. A real icon** on the home screen.

## K. Version 8.9.3 (3 minutes)
- [ ] Open **Settings**, **This device**, **Device check**. **Paid orders on the server** says that this device keeps a copy of them all, and **Read from the internet today** says about how many records it has read.
- [ ] Close the app, open it again and look at that number: it went up by about 30, not by the number of orders.
- [ ] With two devices open, sell something on one. The order shows up on the other in a moment.

## L. Version 8.9.4 (1 minute, on an iPhone)
- [ ] Close the app and open it again. While the logo is playing, touch the screen once: the sound comes in and the logo goes on to the end.
- [ ] Close it and open it again. Touch twice: the second touch skips the logo.

## M. Version 9 (3 minutes)
- [ ] Close the app and open it. The line blinks a moment, and then the logo is typed without stopping.
- [ ] Go from one screen to another with the bar at the bottom and with **Back**. The old one fades and the new one comes in from its side.
- [ ] Change the language on the **Main Menu**. The words change softly and the page stays where it was.
- [ ] Tap your name on the **Main Menu** and type your PIN. Add a photo and your phone, and **Save**. Your photo shows beside your name and on **Who is working?**.
- [ ] Do the same with another person. Each one opens only their own, with their own PIN.
- [ ] On the ordering page: open an item, open the bag and tap **Change**. The page behind stays dark. In your account, add a photo: it shows at the top.

## N. Version 9.1 (5 minutes)
- [ ] In **Inventory**, delete an item and tap **Undo**. It is back in its place.
- [ ] On the **Register**, type a tip of 500 for a small order and tap **Charge**. It asks first. Tap **Fix it**.
- [ ] In **Transactions**, write part of a name without its accent. It finds it.
- [ ] Open an empty screen, like **Bar tabs** or **Gift cards**. It says what it is for and what to tap.
- [ ] In **Settings > This device > Alerts**, "If something stops working" is still on, for whoever runs the apps.

## O. Version 9.1.1 (3 minutes)
- [ ] On the **Register**, look at the number of the order and add an item. The number stays the same until you charge it, and the next order has the next number.
- [ ] Do the same on two devices at once: they never show the same number once both orders have an item.
- [ ] Sign out and type your PIN on a phone, on a tablet and on a computer: the keys sound on all of them.
- [ ] In **Personalization**, **Sounds**, change the volume on one device: the others change too. Tick **Keep only this device quiet**: only that one goes silent.

## If anything fails
Write down what you tapped and what you saw, take a photo of the screen, and send it to Claude. Do not guess or retry in the middle of a rush.
