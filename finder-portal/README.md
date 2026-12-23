# Finder Portal (Phase 1)

A separate site and script for your finders (scouts). It does NOT change the dashboard, `apps-script.gs`, or `index.html` at the repo root.

- `finder-apps-script.gs`: its own Apps Script project. It can only touch six tabs: `Finders`, `Finds`, `Finder Notes`, `Finder History`, `Finder Rates`, `Finder Settings`.
- `finder-app.js`: the whole portal (finders and the admin console). The dashboard's Finders tab and `index.html` both load it. The script link (`API_URL_SETTING`) is at the top of this file.
- `index.html` + `start.js`: the standalone finder page that just loads `finder-app.js`.

## Set up on the TESTING copy of the sheet first
1. script.google.com > New project. Paste `finder-apps-script.gs`. Set `SHEET_ID` to the testing sheet's ID.
2. Fill in the two lines at the very top (`SHEET_ID`, `ADMIN_PASSWORD_TO_SET`), Save, pick `setupAdminPassword` in the toolbar and Run (log says "Admin password saved."). Then erase your password from that line and Save again. Keep your private copy of the script out of GitHub.
3. Pick `selfCheck` and Run. The log must say `SELF CHECK OK`.
4. Deploy > New deployment > Web app > Execute as: Me > Anyone. Paste the `/exec` link into `API_URL_SETTING` in `finder-app.js`.
5. Host `finder-portal/` on GitHub Pages (or any static host). Open it, choose Admin, sign in, add a finder.

## Local preview (no Google involved)
`node tests/helpers/finder-dev-server.mjs` then open `http://localhost:8765/?api=/api` (admin password: `preview-admin-pass`).

## Tests
`node tests/finder-portal.test.mjs`

## Rules built in
- Scouts sign up with a one-time invite code you issue and choose their own password. They sign back in with their Finder ID (shown to them at sign-up and under Profile) or their username. Your admin password works on any active account and every use is logged.
- Duplicate links are caught by listing ID (Facebook, Kijiji, Craigslist) or host+path. Finders only ever see "Already submitted."
- Rejected links stay blocked; you can reopen one (logged, counted). A rejection reason is optional.
- Finder History and Finder Notes are append-only. Edited notes keep the old text.
- To sign every device out: run `revokeAllSessions()`.

## Phase 2 (pay, rates, scoreboard)
- Finds tab gains these columns (add them at the end of the header row if your tab was made earlier): `Final Buy Price`, `Pay Tier`, `Pay Amount`, `Paid At`; the old `Pay Tier Override` column is renamed `Pay Override CAD`. `Purchased` and `Purchase Date` are used now.
- Pay is set only when you press "Mark as bought" on an Accepted lead: Sent = $10, negotiated = $15, seller delivers = $25 (edit under Payouts > Pay rates). The amount is frozen at purchase.
- Everything (bought, paid, undone, rate changes) is written to Finder History. Run `selfCheck` after pasting the script.

## Phase 3 (schedule, Google Maps travel time, flags) and moving to the main sheet
- New tab: `Finder Availability`. Run **setupTabs** once (Apps Script toolbar): it creates any missing Finder tabs and appends any missing columns to the END of the header row. It never edits, moves or deletes anything else, and it can only touch the seven Finder tabs.
- Finders enter the meetup place, press "Check meetup times", and can only pick open times. Open = outside your busy rules (default Mon-Fri 08:00-15:30, lunch 11:00-12:00 free but only if drive + 15 min + drive fits inside it), outside other meetups (+30 min buffer), at least 3 hours from now. Weekends are free unless blocked. Everything is editable on the Schedule tab.
- Drive time uses the Apps Script Maps service (driving, departing at the meetup time). It looks at weekday morning rush, midday, evening rush and weekend. If Maps returns no traffic figures, a rush-hour allowance is added and the form says "estimated".
- More than 45 min (setting) from the flag origin (default 3060 Artesian Dr): the finder is warned on the form, the lead is marked "Far away", and you see a warning on the lead.
- Accepting a lead that clashes with your schedule or another accepted meetup stops with an "Accept anyway" button (logged as clash_override).
- To move from the testing copy to the main sheet: change `SHEET_ID`, Save, run `setupTabs`, run `selfCheck` (must say SELF CHECK OK), then Deploy > Manage deployments > edit > New version. The Google account that deploys must be able to edit the main sheet.

## Phase 4: email alerts, auto-expire, meetup checklist, Google Calendar

Paste the new script, run `setupTabs` (adds 3 columns at the far right of Finds: Meetup Checklist, Meetup Outcome, Calendar Event ID), run `installTimer` once (hourly timer), then `selfCheck`. Google will ask for permission to send email as you, use your calendar and run on a timer: those are the new features. Redeploy a New version.

- Alerts, expiry and calendar are set in the portal: Schedule tab > "Alerts, expiry and calendar". Emails go only to the address you type there.
- Pending leads nobody answered are rejected after N days (default 3, 0 = never) with the reason "Expired". Accepted and In negotiation leads are never expired.
- One reminder email goes out N hours before an accepted meetup (default 2, 0 = never), never twice.
- Accepting a lead with a meetup puts it on your default Google Calendar; rejecting or un-accepting removes it.
- On an accepted lead you get a checklist (seller confirmed, cash ready, directions saved, item checked, photos taken) and a "How did it go?" outcome. Finders never see either.
- A failed email or calendar call never blocks a lead or a status change.

## Phase 5: phone notifications

Paste the new script, run `setupTabs` (adds a Push Topic column at the far right of Finders), run `selfCheck`, redeploy a New version. Google will ask for one more permission: contacting an outside web service (ntfy.sh).

- Uses ntfy.sh, a free push service with a free app (iPhone and Android). Each person has a private random code; they subscribe to it in the ntfy app. No accounts, no cost, nothing to host.
- Finders turn it on in Profile > Phone notifications > Save, then follow the 4 steps shown (with a Send test button). They get a short alert when a lead is accepted, rejected, expired or paid. A finder can also turn on email alerts the same way.
- You turn yours on under Schedule > "Phone alerts for you": new lead and upcoming meetup alerts.
- Alerts are short and generic on purpose (no links, prices or seller details), because ntfy.sh is a public service and anyone who learns a code could read that one topic. A finder or you can turn it off, which makes the old code stop receiving anything.
- A failed push or email never blocks a lead or a status change.

## Announcements and pay scheme
- You post under Announcements; every finder gets an Announcements tab with a count of unread ones. Removing one only hides it (the row stays in the sheet).
- Finders can comment on announcements. By default only you and the writer see a comment; Settings can let finders see each other's (usernames only). Needs the `Finder Comments` tab (`setupTabs`).
- Finders see your current pay rates at the top of Earnings.
- To switch on: paste the new script, run `setupTabs` (adds the `Finder Announcements` tab), run `selfCheck`, redeploy a New version.

## Welcome message
- Every finder (existing and new) sees a welcome message with a short role summary until they press Got it. That is saved in the `Welcomed At` column, so it never shows again. Run `setupTabs` and redeploy to switch it on.

## Price targets tab
- Finders get a Price targets tab built from your Price guide. Targets you change and save on the site show as Updated or New, with the old price, for 7 days. You can add a note and tick "Announce this change".
- Edits typed into the sheet tab are marked once you next press Save price guide. Recent changes are kept in one `Finder Settings` row, so there is no new sheet tab; just redeploy.

## Suggestions and bugs
- At the top of Announcements, finders can send a suggestion, bug or improvement. Only you and the sender see it; you mark it done.
- Stored in `Finder Comments` (new columns `Kind`, `Done At`). Run `setupTabs` and redeploy.

## Usernames and sign-up

- "Sign up" is four steps: invite code (no Finder ID needed; redeploy the script), username (3 to 20 letters, numbers, dots, dashes or underscores), optional profile photo, then password (typed twice) with consent. A one-time briefing screen follows. Redeploy the script for the 6-character minimum and the briefing pay amounts.
- A username is unique (any capitalisation), can never be someone's Finder ID, and can be used to sign in instead of the Finder ID. Finders can change it in Profile.
- You always see the real name you typed, with the username next to it: `Sam (@skater22)`, in the queue, lead details, Finders list, payouts and scoreboard. Finders never see other finders' names or usernames.
- You can clear any username from the Finders tab ("Clear username"). Every change is logged in Finder History (not visible to finders).
- Finders can change an existing username once every 7 days (picking a first one is free; you are never limited). The script adds a Username Changed At column for this.
- To use it on an existing sheet: paste the new script, run `setupTabs` (adds Username and Username Changed At columns at the far right of Finders), redeploy a New version.

## Speed and never losing a form

- The script now opens the spreadsheet once per request and reads each tab at most once (about half the sheet operations on a lead, a fifth on the Schedule tab). A test guards the numbers.
- The site remembers read-only screens for 45 seconds (any change clears them) and quietly loads the usual screens right after sign-in, so tabs open instantly.
- Pressing Send puts the lead in a queue on the device and the form clears at once; leads are sent in the background, one at a time. If the server says no, the lead comes back under Drafts with the reason. A network failure is retried three times first.
- What is typed is saved on the device as it is typed and comes back after a swipe-away, refresh or closed tab. "Start from my last lead" copies the last entry, and picking a model you used before fills in the empty detail boxes.
- Sideways swipe navigation is disabled on the finder page and the dashboard where the browser allows it.

## Speed round 2, price guide and autofill

- **Script (paste the new `finder-apps-script.gs`, then Deploy > Manage deployments > edit > New version; this is what removes the slowness):** only requests that change the sheet wait in the single-file line (the script lock). Tab screens, the duplicate check and meetup times no longer queue behind a lead being saved. Phone and email alerts are sent after the lock is released.
- **Site:** screens are remembered for 2 minutes and quietly refreshed every minute; sending a lead clears only the lead lists. Meetup times for a place you already checked open instantly. The admin lead page loads in one round trip instead of two.
- **Swipe-away:** the form is saved the moment the page is hidden or closed (as well as while typing), sideways pan is blocked on the portal, and swipes that start at the very screen edge (the Back gesture) are blocked.
- **Price guide:** type or pick a model and the form shows the target from the finders' "RESALE NOTES" doc, add-ons that raise the offer room (colour +$10 to +$15, storage +$20 per step, 1TB+ +$25 to +$45 more; colour and storage fill in from the boxes below), a list of deductions to look for, and compares the asking and reduced prices with the target. Targets are the `PRICE_GUIDE` list at the top of the form code in `finder-app.js`. Deductions and the other add-ons have no dollar amount in the doc, so they are reminders only.
- **Autofill:** model suggestions (your past models plus the guide), item type filled from the guide, meetup place suggestions (3060 Artesian Dr plus places used before).
- Tests: `node tests/finder-portal.test.mjs` and `python3 tests/ui-finder-form.py`.

## Editing the price guide from the portal

- Admin > **Price guide** tab: change any model's low and high target, match words, item type, note and low-priority flag; add or remove models; change the add-on amounts (colour, storage step, 1TB+ extra, most a finder may ask off) and the reminder lists. Press **Save price guide**.
- It is stored in Finder Settings (key `price_guide`) and every save is written to Finder History (`price_guide_changed`, with which targets moved). "Back to built-in guide" clears it.
- Finders only read it. The form picks up a new guide within a minute or two (or on the next reload).
- To use it: paste the new `finder-apps-script.gs`, then Deploy > Manage deployments > edit > New version. No new tab or column is needed.

## Price guide views, auto sort and the sheet tab

- **View:** List, Grouped (by item type and brand) or Cards. Saved on that device.
- **Auto sort + match words:** sorts the models (type, then name) and fills any empty match words from the model name. Words you typed are never changed. Press Save to keep it.
- **Teach Auto sort (optional):** change the order of item types, brands and versions (Regular, Plus, Ultra...) with arrows, or arrange under My order and press Learn. Saved on that device; Save price guide writes the resulting order. No script change needed.
- **Sheet tab `Finder Price Guide`:** Save writes the models there. You can also add or edit rows in the tab: Model Name and Low ($) are enough (High defaults to Low, item type and match words are guessed, Low Priority takes `yes`). Add-on amounts and reminder lists are edited on the site.
- A bad row is never shown to finders; the site tells you which row, and will not overwrite the tab unless you choose to.
- Install: paste the new script, run `setupTabs`, then Deploy a New version.

## Meetup addresses like Google Maps

- Finders no longer need a full address. Typing a few letters ("southwick", "tim hortons dundas", "square one") shows Google Maps suggestions (searched around the GTA); tapping one fills the full address and checks the open times straight away. With no letters typed, the field offers quick picks (3060 Artesian Dr and places used before).
- "Check meetup times" on short text also works: the script finds the best match, uses its full address for the drive time, and tells the finder "Using this address: ..." (the box is filled with it). If nothing matches, the message says to pick a suggestion or add the street and city.
- Faster: a new place now costs one Google Maps drive lookup (a second one, for evening rush, only if Maps returns traffic figures; otherwise the usual rush-hour allowance is added and the form says "estimated"). Searches and drive times are cached for 6 hours, so a repeat place is instant.
- Paste the new `finder-apps-script.gs` and redeploy a New version. Google may ask once more for Maps permission (the geocoder uses the same Maps service the script already uses).
- Tests: `node tests/finder-portal.test.mjs` and `python3 tests/ui-finder-form.py` use a pretend Google Maps; the first real check is on your live deployment.

## Fixes after tester feedback (sign-in, crashes, stray "null")

- **Script (paste the new `finder-apps-script.gs`, put your `SHEET_ID` back on the top line, Save, then Deploy > Manage deployments > edit > New version):**
  - A username now works however it is typed: with a leading `@` (the way you see it on the admin screens), in capitals, or with stray spaces. The Finder ID still wins over a username.
  - If an older Finders tab is missing a column the script writes to (for example `Username`), the script adds that column at the END of the header row by itself, the same thing `setupTabs` does, instead of crashing with "Something went wrong". Existing columns are never moved or edited.
  - Crashes are no longer invisible. The reason (action name and error text only, never passwords or what was typed) is written to `Finder History` with the action `server_error`. Finders never see it. A busy sheet now says so instead of a vague error.
- **Site:**
  - The word "null" at the bottom of Profile is gone (it was a value passed straight to the browser's `append`).
  - After sign-up the finder sees a card with their Finder ID and username to keep. The sign-in box remembers who last signed in on that device (ID and username only, never the password) with a "Not me" button; Profile spells out how to sign in.
  - If one screen ever breaks, the page shows "Something went wrong on this screen" with a Reload button instead of going blank; drafts and queued leads are untouched. Sign-in can no longer leave the button stuck disabled.
  - The edge-swipe blocker no longer swallows taps on buttons, tick boxes and fields near the screen edge (it could block the sign-up consent box).
- Tests: `node tests/finder-portal.test.mjs` and `python3 tests/ui-finder-signin.py`.

## Facebook share links accepted

**Script: paste the new `finder-apps-script.gs`, put `SHEET_ID` back on the top line, Save, then Deploy > Manage deployments > edit > New version.** No new columns.

- Share links (facebook.com/share/...) can be sent, including when words are copied with them. If Facebook reveals the real listing, that link is saved; otherwise the share link is saved.
- Limit: when it is not revealed, two different share links to one listing are not detected as duplicates.

## Phase 1 security fixes (review of Dec 2, 2026)

**Script: paste the new `finder-apps-script.gs`, put `SHEET_ID` back on the top line, Save, run `setupTabs` (adds `Email Verified` and `Email Code` at the end of Finders), then Deploy > Manage deployments > edit > New version.** Everyone signed in is signed out once (sessions moved to a new store).

- Links: a user name in front of the host (`facebook.com@evil...`) is refused. Short links (fb.me, bit.ly...), Facebook share links, non-https and IP links are refused with a "copy the full link" message. Other sites keep their `?id=` (tracking words like utm_ and fbclid are ignored), so different listings are no longer called duplicates.
- Expired leads (you never looked at them) no longer block the link. A lead you rejected still does.
- Sessions: one stored entry per session, at most 8 per person, so many finder sign-ins can never sign YOU out. Resetting or deactivating a finder ends their sessions.
- Admin sign-in has its own wrong-password limit (10 per 15 min); wrong finder logins can't lock you out. Unknown accounts take the same time as real ones.
- Finder passwords: 6+ characters (admin password: 10+), easy ones refused. Consent: the exact wording and its fingerprint are saved at sign-up.
- Email alerts only go to an address the finder proved with a 6-digit code (Profile > Send code). Changing the address resets this.
- Privacy: alerts and finder-visible history no longer carry prices, model names or your override reasons (only rejection reasons are shown).
- Limits: address suggestions 60/min, meetup times 20/min, notes 20 per 10 min, at most 3 open meetups per finder (Finder Settings `max_open_meetups`).
- A bought lead can't be rejected or reset until you undo the purchase. Pay totals are exact to the cent.
- Site: the word "null" on the sign-in screen is gone (`tests/ui-finder-auth-screen.py`). `server.js` no longer serves dotfiles, `tests/` or `.gs`/`.md` files. GitHub Actions now runs every node test on each pull request.

## Speed rework (change check, one-request start, batched writes) and removal of finder phone alerts

**Script: paste the new `finder-apps-script.gs`, put `SHEET_ID` back on the top line, Save, then Deploy > Manage deployments > edit > New version.** No new columns. The site and script must be updated together.

- The site no longer re-reads every screen each minute. It asks one tiny question ("did anything change?", action `version`) every 30 seconds while the page is open and visible, slows to 60-90 seconds when quiet, pauses when the tab is hidden, backs off after a network problem, and reloads only when the answer changed. A finder's check only moves when their own data or something shared (new lead, rates, price guide, schedule) changes; yours moves on every change.
- The first screens load in ONE request (`finder_boot` / `admin_boot`) instead of 4-5. These and `version` never wait in the lock line.
- Several cells of one row are written in one go (`setCells_`): "Mark as bought" went from 12 sheet calls to 3 for the write.
- Lists show the newest 300 leads (with a "Showing the newest 300 of N" note); older leads stay in the sheet.
- Finder phone alerts (ntfy) are removed: no Phone notifications switch, no setup card, nothing is pushed to finders. Email alerts (verified address) stay. Your own phone alerts (Schedule tab) are unchanged.
- Username: after changing it, the header, profile, sign-up card and the "last signed in as" reminder update at once, with a "Username saved" message (`tests/ui-finder-username.py`).

## Phase 2A: admin workflow

- **Reason chips** on the Decision card: tap a common reason instead of typing.
- **Undo**: after you change a status, a bottom message offers Undo for 8 seconds (logged as `status_undone`, not counted as a reopen).
- **Bulk actions**: tick leads in the queue, then reject, set in negotiation or set to pending (max 50). Accepting stays one at a time so the schedule clash check still runs.
- **Seller history and block list**: sellers are matched by the last 10 digits of the phone or the email. Block a seller and new leads with that contact are refused with a neutral message. Stored in the new `Finder Sellers` tab.
- **Progress tracker** (Sent, Accepted or Rejected, Bought, Paid) on each lead for finders.
- **Insights** on the Scoreboard: funnel, time to first answer, rejection reasons, accept rate by type and site (7 days, 30 days, all time).

After pasting the new script: put `SHEET_ID` back on the top line, Save, **run `setupTabs` once** (adds the `Finder Sellers` tab), then deploy a New version.

## Phase 2B: levels, statements, proof pack, installable app

- **Levels** (Rookie, Scout at 1 bought deal, Pro at 5, Elite at 15) with a progress bar, and an **anonymous leaderboard** (ranks and bought counts only; no names, pay or leads of other finders).
- **e-Transfer reference**: type it when you mark paid (single or "all owing"). It is saved in the new `Pay Ref` column, shown to the finder and included in the CSV.
- **Statement** button on Earnings: a plain-text payout statement (earned, paid, owed, references).
- **Download proof pack** on each lead (admin): details, notes and full history in one text file.
- **Installable app**: `manifest.webmanifest`, `sw.js` and `icon.svg`. On a phone use Add to Home Screen. The app files open offline; data never loads offline, but drafts and the outbox already save on the phone.

After pasting the script: put `SHEET_ID` back, Save, **run `setupTabs`** (adds `Pay Ref`), deploy a New version. The dashboard's Finders tab is unchanged.

## Phase 3: design pass

- **Navigation**: left rail on desktop, bottom bar on phones. Inside the dashboard's Finders tab the top tabs stay as they were.
- **Overview tiles** on the admin Queue (Pending, In negotiation, Accepted, Rejected counts). Tap one to drill into that list.
- **Appearance** (finder Profile, admin "Appearance" tab): theme (device, light, dark), five accent colours, comfortable or compact spacing. Saved on that device only. Not applied inside the dashboard, which keeps its own colours.
- **Skeleton loaders** instead of "Loading...", softer elevation and larger touch targets, visible keyboard focus, arrow keys move between tabs, no full-page screen-reader announcements, animations off for people who ask for reduced motion.
- Backend: `admin_finds` now also returns status `counts`. Paste the new script and deploy a New version (no new tab or column this time).

## Autofill: "Fill it in for me" (no AI, plain rules)

On the Send a lead screen, under the link box, a scout can get the details filled in without typing, by any of these:

1. **The link itself.** When the link is pasted, the script reads the page's preview tags (title, description, price) the way a browser would. Works on Kijiji, eBay and Craigslist. Facebook often shows scripts a login page, so it may not work there: the app then says so and offers the other ways. A `facebook.com/share/...` link is followed to the real Marketplace link when Facebook allows it.
2. **Paste the listing text.** Copy the text in the Facebook app, paste it into the box, tap Fill from text.
3. **Add a screenshot (one or several).** The text is read on the scout's own phone (tesseract.js, files in `finder-portal/ocr/`, loaded only when used; nothing is uploaded). The first use downloads about 6 MB, then it is remembered. Up to 6 screenshots can be added at once and are read with one reader: a screenshot of the top of a Marketplace listing (name and price) works best, and a second one can cover a long description and the seller box. Everything above the listing's name (status bar, photo) is dropped before the rules run.
4. **Share to the portal.** When the portal is installed on an Android phone, Share > Finder Portal sends the link (and any text) straight in. iPhone does not support this.

Only empty boxes are filled, filled boxes get a green outline so the scout checks them, and "Price reduced to" is never guessed. The rules live in `parseListingText` in `finder-app.js`.

**What the reader fills in now (Facebook Marketplace screenshots, Dec 2026):** the name from above the price (a name cut short with "..." is finished from the description), the price (the old struck-through price and a Best Buy comparison price are ignored), kind, RAM, storage and drive type (two drives are kept as "256GB SSD + 1TB HDD"), CPU, GPU, screen size and refresh rate, colour (game names like "Red Dead Redemption" are ignored), condition (Facebook's own Condition field first), charger, the seller's name, a phone number even when it is written "647x555x0100", and a street address in the Meetup box (a general pickup area is only shown as a note).

**"Check before you send" and notes:** after reading, the card lists warnings taken from the finder checklist: seller account joined this year, shop or store wording (store warranty, limited time offer), refurbished or repaired, parts-only or locked, money up front, a Surface Laptop with 8GB RAM. They never block sending. Notes show battery health, the pickup area and the seller's rating.

**Tests:** `node tests/finder-autofill.test.mjs`, `node tests/finder-screenshot-reader.test.mjs` (11 real Marketplace screenshots as text fixtures, with made-up seller names, number and address), `python3 tests/ui-finder-autofill.py` and `python3 tests/ui-finder-screenshots.py` (real browser, real reader).

**Test what Facebook returns for your account:** in the Apps Script editor open `testLinkPreview`, put a real Marketplace link in `TEST_URL`, run it, then View > Logs. If it shows a title and price, method 1 works for Facebook too.

After pasting the script: put `SHEET_ID` back on the top line, Save, deploy a New version (no new tabs or columns).

## Meetup times: open windows, unavailable time grayed out

The times list now shows each open stretch as time buttons, and each unavailable stretch (school, blocked time, drive and notice rules) as one gray "Not available" line. The finder never sees why. The backend (`meet_slots`) also returns `grid`, every time of each day. Paste the new script and deploy a New version; no new tab or column.

If a school day shows open times that should be blocked, the rule is missing from the Schedule tab (Finder Availability): add or re-enable it there.

## Profile pictures and the username limit

**Script: paste the new `finder-apps-script.gs`, put `SHEET_ID` back on the top line, Save, run `setupTabs` once (adds the `Finder Avatars` tab), run `selfCheck`, then Deploy > Manage deployments > edit > New version.**

- Finders add a picture in Profile. It is cropped to a square and shrunk on their device, previewed, then saved. One change every 30 minutes; removing is allowed any time and does not reset the wait.
- You see pictures on the queue, lead details, Finders, Payouts and Scoreboard screens, and can use "Remove picture" on the Finders tab. Finders only ever see their own.
- Only small JPEG data is accepted. History logs that a picture changed, never the picture.
- Username limit fix: removing a username and adding another no longer skips the 7-day wait. "Clear username" by you lets them pick a new one right away.
- Finders tab: filter chips (All, Active, Logged in today, Last 7 days, Never logged in, Invite not used, Deactivated, Has leads, No leads) with counts, and a Sort by menu (oldest or newest added, name, last login, most or fewest leads). Your choice is remembered on that device.
- Finders tab: a deactivated finder gets a Delete button (tap twice). It removes only their account and picture. Their leads, notes, comments and the whole history stay in the sheet, and a `finder_deleted` line is added to Finder History. Active finders have no Delete button, and the script refuses it too. A finder with a bought lead that is not paid out yet cannot be deleted until it is marked paid. Finder IDs are never reused. Update the finder Apps Script for this.
- Finders tab: each card shows your name for them, their username, picture and invite code. The code is kept readable (new `Invite Code` column) only until it is used, then erased. Codes made earlier exist only as a hash; press New invite code to get a visible one.
- Tests: `node tests/finder-portal.test.mjs`.

## Auto-save on the finder side

Site only: no new script, tab or column.

- Profile changes update in place; the screen is no longer rebuilt and reloaded after a save.
- Username saves when the finder leaves the box, pictures when chosen, both after a 20 second countdown with Cancel (because of the 7 day and 30 minute limits). Emptying the username box never removes a name; the button does.
- Email and the notifications tick box save as soon as they are changed.
- Anything typed on Send a lead appears under Drafts by itself and leaves it when sent or emptied.

## Admin Settings tab

**Script: paste the new `finder-apps-script.gs`, put `SHEET_ID` back on the top line, Save, deploy a New version.** No new tabs or columns (values live in Finder Settings).

Admin > Settings: auto-save countdown, username and picture waits, switch username or picture changes off, pause new leads with a message, daily lead and open meetup limits, announcement, pay window, leaderboard on/off. Every change is logged in History. The script enforces the limits, not just the page. You acting as a finder are not blocked.

## Finders can change their password

**Script: paste the new `finder-apps-script.gs`, put `SHEET_ID` back on the top line, Save, run `setupTabs` (adds `Password Changed At` at the end of Finders), deploy a New version.**

Profile > Password: current password, new password, confirm. Once every 7 days (Settings > Days between password changes). Five wrong current passwords locks it for 15 minutes. Other devices are signed out. Passwords are never logged. Your Reset password button still works any time and clears the wait.

## Home screen
- Finders land on Home after signing in: paste a link to start a lead, tallies, earnings, recent leads, the latest announcement and price target changes. A link shared into the app still opens Send a lead. No script change or new sheet tab is needed.

## Finder profile details and the optional email prompt
- **Admin, Finders tab:** every finder has an expandable **Profile details** section: real name, Finder ID, username, email (and whether it is verified), email alerts on/off, phone, joined date, account state, consent, last login, last username/password change, lock time and leads sent. It never includes passwords, salts, invite hashes or the email code.
- **Finders:** Home shows an optional "Add your email" card until an email is saved. **Not now** hides it for 14 days on that device. Saving only stores the address; it still has to be verified in Profile before any alert is sent. Profile also has an optional **Phone number** box (any format, 7 to 15 digits).
- **Update steps:** paste the new script, run `setupTabs` once (adds a `Phone` column at the far right of Finders), redeploy a New version. Until `setupTabs` is run, everything else works and only saving a phone number says it is not switched on yet.
- Test: `node tests/finder-portal.test.mjs` and `python3 tests/ui-finder-details.py`.

## Negotiation pay and the scout home changes

Paste the new script, run `setupTabs` (adds 2 columns at the far right of Finds: `Neg Pay`, `Neg Paid At`), run `selfCheck`, redeploy a New version. Until `setupTabs` has run, status changes keep working and simply set no negotiation pay.

- A lead earns negotiation pay ONCE, the first time it goes to In negotiation, at the amount in Settings > Pay per negotiation (cents, default 10 = $0.10, 0 = off). It is kept if the lead is later passed or moved back. A new amount applies to new negotiations only.
- This is on top of the purchase pay (10/15/25), not instead of it.
- On a lead you can change the amount (until it is paid) and mark it paid or undo that. Payouts shows each finder's negotiation pay owed, with one button to mark it all paid. Everything is logged (`neg_pay_set`, `neg_pay_adjusted`, `neg_paid`, `neg_unpaid`).
- Finders see a green "+$0.10 earned" pill on a negotiated lead and a dashed "$0.10 if it goes to negotiation" pill on a pending one. Home Earnings includes it.
- Finders see "Passed" instead of "Rejected". On My leads, passed leads sit in a collapsed "Closed" list with their reason. Your side still says Rejected.
- A passed lead shows its reason as a chip with a short "next time" tip (custom reasons get no tip). The Closed list holds passed leads from the last 3 days; older ones stay under the Passed tile and in history. The reason chips and their tips are yours to edit under Settings > Rejection reasons and tips (add up to 12, change, move, remove, reset to defaults). They are saved in Finder Settings (`reasons_json`) and feed your Decision chips and the finders' tips; leads already passed keep the reason they were saved with. The pay-per-negotiation setting has a +/- stepper in 5 cent steps.
- Home tiles are now Accepted, In negotiation, Bought, Pending. When a link's asking price is above the price target, the send form says it may get passed.

## Link lookup (admin only)
Paste a listing link into the search at the top of your Finder site, or into Search Anything on the dashboard, to see every time it came in, from whom and when. Link checks that stop a scout are now recorded too (from the day this is deployed). To switch on: paste the new script and redeploy a New version. No new tabs or columns.

## Search anything (admin only)
The bar at the top of your Finder site (or `/`, or Ctrl/Cmd+K) searches leads, finders, sellers, the price guide, announcements and tabs. Only the website changed: no script paste or redeploy.

## Money goals, levels and challenges
- Finders get a Rewards tab (Overview, Goals, Badges, Spend, Money, Points; see the Rewards update section below). Home shows what they are owed, Request payout and a short Rewards summary. "Money just landed" pops up once after you pay them.
- Levels (bought deals), a weekly lead streak, a challenge that rotates every Monday, and badges. Under Settings you can pick or write this week's challenge and rename the levels.
- Saved in two new columns on the Finders tab (`Goal`, `Payday Seen`, added by themselves) and Finder Settings rows. To switch on: paste the new script and redeploy a New version.
- Points (visit, links sent, negotiation, accepted, paid, payout) are worked out from the sheet and editable under Settings. Levels and deal badges count paid or bought leads.
- Gamification can be switched off for everyone (Settings) or one finder (Finders tab). Only you can do either.

## New-scout sign-up, the tour and the payout minimum
- **Invite link.** Finders tab > Copy invite message (also shown right after you add a finder) copies a ready-to-send text with a link like `...?invite=CODE`. Opening it lands on Sign up with the code already filled in and checked. If the link would point at the dashboard instead of the finder site, put the finder site's address in Settings > Invites.
- **One-screen sign-up.** Invite code, username (checked live as "available" or taken), password with Show/Hide, and the consent box. Photo and email come on a setup screen afterwards, both optional. Two new public script actions back this: `check_invite` and `check_username`. Wrong invite codes count toward the same pause as wrong passwords, and `check_username` only answers when the invite code is valid, so a stranger cannot list usernames.
- **The tour.** Two parts. Five hands-on steps (pay, good leads, copy a link, a practice lead that sends nothing, what happens next), then eight short screens that cover every part of the site, where a scout taps a part to see what it does. It opens after sign-up and any time from Help and tour (or the **?** button), or from Home's "Feeling lost?" card (Hide this card). Scouts who finished the earlier tour are not asked again. Progress is saved on the device and on the finder's account (`Tour Done` and `Tour Card Hidden`, run setupTabs once). **Paste the newest script and redeploy** so progress follows a scout to another phone and the review and payment-window days match your settings.
- **Minimum payout.** A finder cannot request a payout until they are owed the minimum. Default is $125. Change it in Settings > Money (0 means no minimum). It is enforced in the script, not only on the button. A request already open stays open if you raise the minimum later.
- Tests: `node tests/finder-onboarding.test.mjs` and `python3 tests/ui-finder-onboarding.py`.

## Partial payouts and copy buttons for the e-Transfer
- **Payouts tab, "Pay part..."** on each finder's card: type an amount (or tap Requested / Half / All). It goes to what they are owed oldest first; the last piece may be left part paid. The pop-up shows the result and the Expenses effect before you confirm (two taps). Optional e-Transfer reference and date sent.
- **Copy buttons** (name, email, amount as a plain number like `50.00`, message) are in the Pay part pop-up, the finder card, the "Payout requested" pop-up and the requests card.
- **New sheet columns, far right, blank = normal:** `Finds`: `Paid Amount`, `Neg Paid Amount`. `Finders`: `Payout Req Amount`, `Payout Req Base`. Run `setupTabs` once after pasting the new script (the script also adds them itself if missing).
- **Expenses:** only dollars actually sent are added. A part-paid lead is topped up later and finishes with only the remainder; undo takes back exactly what was added. A fee on a device you bought stays in device cost, never Expenses. Negotiation pay always counts.
- **Payout requests:** a part payment keeps the request open until the amount the scout asked for is sent. Old requests with no part payment behave exactly as before.
- **Safety:** admin only, stale-balance check, the same payment is never recorded twice, everything is logged in Finder History. Remove pay, unpurchase and change-negotiation-amount are blocked on a part-paid lead until the part payment is undone.
- Tests: `tests/finder-part-payouts.test.mjs`, `tests/ui-finder-part-payouts.py`.

## Payouts tab redesign (charts, scouts card, one Filters button)
- **Top of the tab:** period chips (Today, WTD, This month, 30D, 90D, YTD, 12M, All, Custom) and four tiles: Paid to scouts, Owed now, In your Expenses, Finder fees in device cost. Each shows a sparkline and the change against the period before. Tap a tile for a big chart with every time frame, a bar per day, week or month, and who it was made of.
- **Scouts card** (closed at first, between the charts and Payout requests): one small square per scout, owed balances in green and everything else gray. Tap one for the full card: balance, ledger, Pay balance, Pay part..., Add bonus or extra, Export CSV and every lead. Payout requests have an "Open ... to pay" button that goes to the same card.
- **Payment history:** the same bank-style list grouped by day, now with one **Filters** button (status, timeframe, scout) that shows a count and removable chips. Pay that is earned but not sent yet (a lead that went In negotiation, a device you bought) shows on top in gray as **Pending**. Nothing was removed: every receipt, every old payout flagged "No receipt" and the "Show more" button for long histories are there.
- **Nothing is saved for the charts.** They are worked out from the data the tab already loads. The one script change is two extra read-only fields on the Payouts reply, `expenses.expSeries` and `expenses.costSeries` (day and dollars), so the Expenses and device-cost charts have history. Paste the script and redeploy to see them. Until you do, those two tiles still show this month's total and say that history needs the update. No new sheet columns, no setupTabs needed.
- **Owed now chart:** past days count finder fees only (negotiation pay has no date on the sheet); today's value is the real balance, negotiation pay included.
- Tests: the tests that press Pay balance, Pay part... and Add bonus now open the scout first (`open_scout` in `tests/helpers/finder_ui.py`).
- **Earned rows in Payment history:** every negotiation pay and every finder fee shows as its own "+ $" row on the day the lead was sent or bought, marked "Earned · owed" or "Earned · paid out", with a new Earned status filter. Bonuses and extras are not in the balance (they go straight into Expenses), so they are not listed.

## Request a review, the Disputes tab and email receipts
Built so a scout can trust the site: they get an email record of each step, they can see their lead was opened, and they can quietly ask for a second look at a rejection.
- **Scout side ("Request a review").** On a rejected lead a quiet card says "Something look off?" with a Request a review button. There is no tab and the word "dispute" is never shown to scouts. The form has five reasons, an optional note (needed for "Something else") and up to 3 optional screenshots (the same picture twice is refused). One review per lead, inside `review_days` (default 14) of the rejection, and at most `review_max_open` (default 2) waiting at once. After sending they see "Under review", the message thread, and can reply when asked for more info.
- **Admin side (Disputes tab, admin only).** Tiles (Open, Overturned, Upheld, Average time to decide), a "Needs you" list, a Resolved list and a detail panel: the scout's message, a record check that lists similar devices you bought, the full history (cannot be edited), Reply only, Ask for more info, **Overturn and accept lead** (hold to confirm; the lead goes to Accepted and, if the box is ticked, the pay owed is added) and Uphold rejection. A badge on the tab counts open requests and you get the usual alert email and push.
- **"Opened by Isaiah".** The first time you open a lead a one-time stamp is saved (`Admin Opened At`) and shown on the scout's timeline. Done by a separate small write call so opening a lead stays a read-only request.
- **Email receipts.** Sent to scouts with a verified email: lead moved to In negotiation, accepted or rejected (with the reason), device bought, payment sent, review requested/decided, plus optional Lead received, Lead opened and a Sunday weekly statement. Which ones go out is a set of switches in Settings. Gmail only lets a script send about 100 emails a day, so **Lead received, Lead opened and Weekly statement are off by default**, and those stop when fewer than 30 sends are left for the day; decision, bought, paid and review receipts always go. A scout who has alert emails on gets the receipt instead of the plain alert for the same event, never both. A failed send never blocks a lead, status or payment, and the last failure is shown in Settings.
- **Sender (Settings > Email receipts).** Pick the From address from your Gmail "Send mail as" list, set a sender name and a reply-to, press Send me a test receipt. A new business email only needs adding in Gmail (Settings > Accounts > Send mail as) and Refresh list, no script update. If Google refuses the chosen address, the email goes from the default address instead. Payment emails use the same sender.
- **New sheet bits, far right, blank = normal:** `Finds`: `Review Status`, `Review Reason`, `Review At`, `Review Resolved At`, `Review Outcome`, `Admin Opened At`. New tab `Finder Review Messages`. New settings: `review_enabled`, `review_days`, `review_max_open`, `review_proof_required`, `rc_*` switches, `receipt_from`, `receipt_name`, `receipt_reply`.
- **Install:** paste the new script, run `setupTabs` (accept the new Gmail permission Google asks for), run `selfCheck`, redeploy as a New version. Until `setupTabs` has run, scouts see no review card and the Disputes tab says it is not switched on.
- Tests: `node tests/finder-review-requests.test.mjs` and `python3 tests/ui-finder-review.py` (phone and desktop).

## Speed: the 400 millisecond rule (Doherty threshold)

People stay in flow when the site answers within about 0.4 seconds, so every tap either changes something on screen in that time or shows progress at once.

- **Signing in.** The button turns into "Signing in..." the moment it is pressed. The site also sends a tiny `ping` as the page opens and when it comes back to the front (at most every 4 minutes) to wake the Google script before the first real tap. A sign-in that sends `wantBoot: true` gets the first screens in the same answer (`withBoot_` in the script), so there is no second trip. Old pages that do not ask get exactly what they always got, and if building those screens fails the sign-in still works.
- **Links.** A link already in the scout's own list is recognised on the device at once (the sheet still confirms behind it). "Checking the link..." and "Reading the link..." appear after a quarter of a second.
- **Screenshots.** The reader's files (about 7 MB, once) are saved quietly a few seconds after a scout signs in (not on Data Saver or a slow connection). Reading shows a real progress bar.
- **Admin lead page.** Accept, Reject, In negotiation and Pending inside a lead work like the Queue: the status shows at once and saves behind it, with Undo, "Accept anyway" if a meetup clashes, and a "Next pending lead" button.
- **After a save** only the screens a lead change can affect are marked old (before, every saved screen was thrown away). The reload that follows a change fetches the five main admin screens, not all twelve, and waits until saves have gone out.
- **Slow writes** (payments, notes, settings, goals) show a "Saving..." chip after a tenth of a second.
- **Speed check** (admin Settings): the last 50 calls to the sheet, worst first, with anything over 0.4 seconds flagged and a Copy report button. Only the action name and the time are kept, in memory, never what was sent.
- **Never wait on the sheet after a "seen" marker (Dec 20).** Measured on the scout side: tabs open in about 30 ms from the saved copy, but the app's own markers used to mark the scout's saved screens "too old to show" and start a full reload, so the next open of Announcements, Rewards or Earnings sat on a skeleton for about 3 seconds (the sheet answers in 2 to 5 seconds). Three markers that change nothing on screen (`news_seen`, `pay_viewed`, and `game_seen` when it is only the visit marker) now leave the screens on show, which refresh quietly when opened. Everything else reloads as before, on purpose: `tour_seen`, `welcome_seen`, `set_prefs` and the celebration markers change what is on screen, and goals, payout requests and leads must show at once.
- **Redraws keep your place.** When a quiet refresh brings different data, the screen redraws as before, but open sections (like Closed) and the button or field you were on stay as they were. A refresh that only flips the visit marker no longer counts as a change.
- Not done on purpose: meetup times are not pre-loaded when Send a lead opens, because each lookup uses Google Maps, which has a daily limit. Toggles and sliders keep their slower, deliberate animation.

## Rewards update (Dec 20): named goals, badges, things to spend points on

- **Scout Rewards tab:** Overview (points to spend, live events, Ready to collect, today's goals, the negotiation ladder), Goals (daily, weekly, monthly named challenges with a "what to do" line), Badges (by series), Spend (perks, cash bonuses, boosts; hold to claim), plus the old Money goal and Points parts. Older scripts without the update still show the old four parts.
- **Admin Rewards tab:** Challenges, Badges, Rewards (perks, cash, boosts, with Needs my OK, monthly limit, active switch), Events and bonuses (point multipliers between two dates, and "Give a bonus" by hold). Edits are checked as a whole before saving, so a bad value changes nothing. Until you save, scouts see the built-in starter set.
- **Auto-accept (Rewards section, squash switch, default Off):** On = claims go through at once. Needs my OK items always ask. Cash auto-accepts only up to a limit per scout per month. Cash rewards cost dollars times the "points per $1" rate, worked out on save.
- **Safety:** lifetime points, levels, streaks, the leaderboard and all payout math are untouched. Spendable points = lifetime points + collected challenge/badge/event/bonus points - points held or spent on claims (declined claims give points back). Challenge, badge and event points are worked out from the sheet and can be collected once only (a permanent key per item and period); the app never sends an amount. Cash bonuses are recorded separately (Cash bonuses to pay, hold to mark paid), not mixed into per-lead pay or Expenses. Every claim, decision, payment and bonus is written to Finder History.
- **New sheet bits, far right, blank = normal:** `Finders`: `Rewards` (JSON of that scout's claims, collected keys and bonuses). Settings tab key `rewards_json` holds everything you edit.
- **Install:** paste the new script, run `setupTabs` (adds the Rewards column), run `selfCheck`, redeploy as a New version. Until `setupTabs` runs, scouts still see Rewards and claims answer "run setupTabs".
- Tests: `node tests/finder-rewards.test.mjs` and `python3 tests/ui-finder-rewards.py`.

## Diagnosis (admin)

The Diagnosis tab shows errors, crashes, failed sends and slow loads from the scout side, grouped, with a report to copy. It is stored in the `Finder Diagnostics` tab (links and contact details stripped, kept 30 days). After updating the script: run `setupTabs`, then deploy a **New version**. When changing the site, bump `FP_BUILD` in `finder-app.js` and the cache name in `sw.js`.
