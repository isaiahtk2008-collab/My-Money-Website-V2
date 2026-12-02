# Finder Portal (Phase 1)

A separate site and script for your finders (scouts). It does NOT change the dashboard, `apps-script.gs`, or `index.html` at the repo root.

- `finder-apps-script.gs`: its own Apps Script project. It can only touch six tabs: `Finders`, `Finds`, `Finder Notes`, `Finder History`, `Finder Rates`, `Finder Settings`.
- `index.html`: the finder site (finders and the admin console, one page).

## Set up on the TESTING copy of the sheet first
1. script.google.com > New project. Paste `finder-apps-script.gs`. Set `SHEET_ID` to the testing sheet's ID.
2. Fill in the two lines at the very top (`SHEET_ID`, `ADMIN_PASSWORD_TO_SET`), Save, pick `setupAdminPassword` in the toolbar and Run (log says "Admin password saved."). Then erase your password from that line and Save again. Keep your private copy of the script out of GitHub.
3. Pick `selfCheck` and Run. The log must say `SELF CHECK OK`.
4. Deploy > New deployment > Web app > Execute as: Me > Anyone. Paste the `/exec` link into `API_URL_SETTING` in `index.html`.
5. Host `finder-portal/` on GitHub Pages (or any static host). Open it, choose Admin, sign in, add a finder.

## Local preview (no Google involved)
`node tests/helpers/finder-dev-server.mjs` then open `http://localhost:8765/?api=/api` (admin password: `preview-admin-pass`).

## Tests
`node tests/finder-portal.test.mjs`

## Rules built in
- Finders sign in with a Finder ID + their own password. You issue the ID and a one-time invite code. Your admin password works on any active account and every use is logged.
- Duplicate links are caught by listing ID (Facebook, Kijiji, Craigslist) or host+path. Finders only ever see "Already submitted."
- Rejected links stay blocked; you can reopen one (logged, counted). A rejection reason is optional.
- Finder History and Finder Notes are append-only. Edited notes keep the old text.
- To sign every device out: run `revokeAllSessions()`.

## Phase 2 (pay, rates, scoreboard)
- Finds tab gains these columns (add them at the end of the header row if your tab was made earlier): `Final Buy Price`, `Pay Tier`, `Pay Amount`, `Paid At`; the old `Pay Tier Override` column is renamed `Pay Override CAD`. `Purchased` and `Purchase Date` are used now.
- Pay is set only when you press "Mark as bought" on an Accepted lead: Sent = $10, negotiated = $15, seller delivers = $25 (edit under Payouts > Pay rates). The amount is frozen at purchase.
- Everything (bought, paid, undone, rate changes) is written to Finder History. Run `selfCheck` after pasting the script.
