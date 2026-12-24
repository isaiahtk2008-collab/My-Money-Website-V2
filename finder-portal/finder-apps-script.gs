// Finder Portal script (Phase 1). This is its OWN Apps Script project (script.google.com > New project). It is NOT the dashboard script.
// It opens your sheet by ID and can ONLY touch the Finder tabs: Finders, Finds, Finder Notes, Finder History, Finder Rates, Finder Settings, Finder Availability, Finder Sellers, Finder Price Guide, plus the tabs setupTabs adds (payments, announcements, comments, review messages, ...).
// Every other tab (Master Inventory, Owed, ...) is unreachable from this script: tab_() refuses any name that is not in TAB.
// The one exception is scout money in your Expenses tab (see "scout money in your Expenses tab" below): it adds rows there, and changes or removes only the rows it added itself.
/* ================= EDIT THESE TWO LINES (the only parts you ever change) ================= */
const SHEET_ID = 'PASTE-SHEET-ID';                                  // the long text in your sheet's link, between /d/ and /edit
const ADMIN_PASSWORD_TO_SET = 'TYPE-YOUR-ADMIN-PASSWORD-HERE';       // 10+ characters. Used ONLY when you run setupAdminPassword. Erase it afterwards.
/* ================= END OF THE PART YOU EDIT ================= */
/* ================= OPTIONAL: THE MEETUP PLACES YOUR SCOUTS ARE POINTED TO (edit the list if you like) =================
   Scouts see these first, in this order. kind 'police' is shown as Safest, 'public' as a busy public place.
   CHECK EVERY ADDRESS before you use it: these are examples. Scouts can still choose Somewhere else, but they are warned it is not recommended. */
const SAFE_PLACES = [
  { name: '12 Division police station', address: '3050 Constitution Blvd, Mississauga, ON', kind: 'police' },
  { name: 'Square One', address: '100 City Centre Dr, Mississauga, ON', kind: 'public' },
  { name: 'Erin Mills Town Centre', address: '5100 Erin Mills Pkwy, Mississauga, ON', kind: 'public' }
];
/* ================= END OF THE OPTIONAL PART ================= */

// HOW TO INSTALL (do this on the TESTING copy of the sheet first):
//   1. Paste this whole file into a new project at script.google.com. Fill in the two lines above and press Save (Ctrl+S).
//   2. In the toolbar pick  setupAdminPassword  and press Run. Click Allow when Google asks. The Execution log must say: Admin password saved.
//      Then ERASE your password from the line above and Save again.
//   3. Pick  setupTabs  and press Run (it adds the Finder tabs and any missing columns to your sheet, nothing else), then pick  selfCheck  and press Run. The log must say: SELF CHECK OK
//   4. Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone. Copy the /exec link into finder-portal/index.html (API_URL_SETTING).
// Finders never get a Google sign-in. They get a Finder ID and a one-time invite code from you, then choose their own password.
// Your admin password also works on ANY finder account (every use is recorded in Finder History as "admin acting as").
// Passwords are stored as salted hashes. Nothing is ever deleted from Finder History or Finder Notes (edits add a new row; old text stays).

const TAB = { finders: 'Finders', finds: 'Finds', notes: 'Finder Notes', history: 'Finder History', rates: 'Finder Rates', settings: 'Finder Settings', avail: 'Finder Availability', sellers: 'Finder Sellers', guide: 'Finder Price Guide', avatars: 'Finder Avatars', news: 'Finder Announcements', comments: 'Finder Comments', reads: 'Finder Reads', payments: 'Finder Payments', payMsgs: 'Finder Pay Messages', reviewMsgs: 'Finder Review Messages', diag: 'Finder Diagnostics' };
// Every column the script uses. setupTabs() creates missing tabs and APPENDS missing columns to the end of the header row. It never changes or deletes anything else.
const TAB_HEADERS = {
  'Finder Diagnostics': ['Event ID', 'At', 'Finder ID', 'Kind', 'Screen', 'Action', 'Message', 'Ms', 'Code', 'Detail'],
  'Finder Payments': ['Payment ID', 'Finder ID', 'Created At', 'Sent On', 'Amount', 'Ref', 'Email', 'Status', 'Replaces', 'Admin Hash', 'Admin Flags', 'Admin Read', 'Viewed At', 'Confirmed At', 'Scout Hash', 'Scout Flags', 'Scout Final', 'Scout Read', 'Remind At', 'Disputed At', 'Dispute Reason', 'Dispute Note', 'Resolved At', 'Resolution', 'Resolution Note', 'Code', 'Prev Code', 'Confirm Code', 'Key', 'Row ID', 'Covers', 'Admin Proof', 'Scout Proof'],
  'Finder Review Messages': ['Message ID', 'Find ID', 'Posted At', 'Finder ID', 'From Admin', 'Message', 'Image', 'Image Hash'],
  'Finder Pay Messages': ['Message ID', 'Payment ID', 'Posted At', 'Finder ID', 'From Admin', 'Message'],
  'Finder Comments': ['Comment ID', 'Announcement ID', 'Posted At', 'Finder ID', 'From Admin', 'Message', 'Removed At', 'Kind', 'Done At'],
  'Finder Reads': ['Read ID', 'Reported At', 'Finder ID', 'Kind', 'Listing Text', 'Screenshot', 'Read As', 'Corrected To'],
  'Finder Announcements': ['Announcement ID', 'Posted At', 'Title', 'Message', 'Important', 'Removed At'],
  'Finder Avatars': ['Finder ID', 'Image', 'Changed At'],
  'Finder Price Guide': ['Model Name', 'Low ($)', 'High ($)', 'Item Type', 'Match Words', 'Note', 'Low Priority'],
  'Finders': ['Finder ID', 'Name', 'Password Hash', 'Salt', 'Active', 'Created At', 'Consent Given', 'Consent At', 'Consent Note', 'Email', 'Push On', 'Email On', 'Last Login', 'Failed Attempts', 'Locked Until', 'Row ID', 'Push Topic', 'Username', 'Username Changed At', 'Email Verified', 'Email Code', 'Invite Code', 'Password Changed At', 'Welcomed At', 'Phone', 'News Seen', 'Payout Req At', 'Payout Req Email', 'Goal', 'Payday Seen', 'Visit Days', 'Visit Last', 'Game Off', 'Tour Done', 'Tour Card Hidden', 'Payout Req Amount', 'Payout Req Base', 'Rewards'],
  'Finds': ['Find ID', 'Submitted At', 'Finder ID', 'Finder Name', 'Listing URL', 'Dup Key', 'Source Site', 'Listing Type', 'Status', 'Device Type', 'Model', 'Asking Price', 'Purchase Price', 'Meetup At', 'Bought From', 'Phone Number / Email', 'Meetup Location / Address', 'Color', 'Condition', 'Storage (GB)', 'Original Box', 'Case', 'Charger', 'Screen Condition', 'RAM', 'CPU (and specs)', 'GPU 1 (and specs)', 'GPU 2 (and specs)', 'Storage (SSD, HDD or NVME)', 'Screen Size, Hertz', 'Specs', 'Connection Type', 'Included Accessories', 'Quick Note', 'Dealbreakers Confirmed', 'Travel Minutes', 'Over 45 Min Flag', 'Rejection Reason', 'Reopened Count', 'Purchased', 'Purchase Date', 'Final Buy Price', 'Pay Tier', 'Pay Amount', 'Pay Override CAD', 'Paid At', 'Row ID', 'Meetup Checklist', 'Meetup Outcome', 'Calendar Event ID', 'Pay Ref', 'Neg Pay', 'Neg Paid At', 'Match State', 'Match Info', 'Neg Expense ID', 'Pay Expense ID', 'Paid Amount', 'Neg Paid Amount', 'Review Status', 'Review Reason', 'Review At', 'Review Resolved At', 'Review Outcome', 'Admin Opened At'],
  'Finder Notes': ['Note ID', 'Find ID', 'Created At', 'Author Role', 'Author ID', 'Visibility', 'Text', 'Supersedes Note ID', 'Hidden'],
  'Finder History': ['Event ID', 'Timestamp', 'Find ID', 'Finder ID', 'Actor Role', 'Actor ID', 'Acting As', 'Action', 'Old Value', 'New Value', 'Reason'],
  'Finder Rates': ['Tier', 'Label', 'Amount CAD', 'Effective From', 'Set By', 'Row ID'],
  'Finder Settings': ['Key', 'Value', 'Updated At'],
  'Finder Sellers': ['Seller Key', 'Seller Name', 'Contact', 'Note', 'Blocked', 'Added At', 'Row ID'],
  'Finder Availability': ['Rule ID', 'Kind', 'Days', 'Date', 'Start', 'End', 'Open Windows', 'Label', 'Active', 'Created At', 'Row ID']
};

const FINDER_SESSION_HOURS = 24 * 14;
const ADMIN_SESSION_HOURS = 12;
const ADMIN_KEPT_SESSION_HOURS = 24 * 30;   // admin sign-in with "Keep me signed in on this device" ticked
const PW_ROUNDS = 1000;
const MIN_PW = 6;
const COMMON_PW = /^(password|passw0rd|12345|qwerty|letmein|iloveyou|welcome|admin|football|hockey|snapchat|abc123|123456)/i;
const LOCK_AFTER = 5;                   // wrong passwords before one account is locked
const LOCK_MINUTES = 15;
const GLOBAL_FAIL_MAX = 30;             // wrong passwords across ALL accounts in LOCK_MINUTES before every login is paused
const DEFAULT_DAILY_CAP = 30;           // leads one finder can send per 24 h (Finder Settings key daily_cap changes it)
const MAX_TEXT = 500;
const STATUSES = ['Pending', 'In negotiation', 'Accepted', 'Rejected'];
const LISTING_TYPES = { sent: 'Sent', negotiated: 'Sent - negotiated', delivered: 'Sent - negotiated, seller delivers' };
const DEVICE_TYPES = ['Phone', 'PC / Laptop', 'Accessory'];
const CONDITIONS = ['New', 'Used - Like New', 'Used - Good', 'Used - Fair', 'Used - Bad', 'Unusable-Parts'];
// Column names match the Bought forms (Form Responses - Bought / PCs / Bought Access - Form) so the two can be merged later.
const FIELD_KEY = { 'Model': 'model', 'Color': 'color', 'Condition': 'condition', 'Storage (GB)': 'storageGb', 'Original Box': 'originalBox', 'Case': 'caseIncl', 'Charger': 'charger',
  'Screen Condition': 'screenCondition', 'RAM': 'ram', 'CPU (and specs)': 'cpu', 'GPU 1 (and specs)': 'gpu1', 'GPU 2 (and specs)': 'gpu2', 'Storage (SSD, HDD or NVME)': 'storageType',
  'Screen Size, Hertz': 'screenSize', 'Specs': 'specs', 'Connection Type': 'connectionType', 'Included Accessories': 'includedAccessories',
  'Bought From': 'boughtFrom', 'Phone Number / Email': 'phone', 'Meetup Location / Address': 'meetupLocation', 'Quick Note': 'quickNote' };
const DETAIL_FIELDS = Object.keys(FIELD_KEY);
const FIND_PUBLIC = ['Find ID', 'Submitted At', 'Listing URL', 'Source Site', 'Listing Type', 'Status', 'Device Type', 'Asking Price', 'Purchase Price', 'Meetup At', 'Over 45 Min Flag', 'Rejection Reason', 'Purchased', 'Purchase Date', 'Pay Amount', 'Paid At', 'Pay Ref', 'Neg Pay', 'Neg Paid At', 'Paid Amount', 'Neg Paid Amount', 'Review Status', 'Review Reason', 'Review At', 'Review Resolved At', 'Review Outcome'].concat(DETAIL_FIELDS);
const PUBLIC_ACTIONS = ['submitted', 'status_changed', 'status_undone', 'reopened', 'note_added', 'note_edited', 'consent', 'activated', 'purchased', 'purchase_undone', 'paid', 'unpaid', 'neg_pay_set', 'neg_pay_adjusted', 'neg_paid', 'neg_unpaid', 'paid_part', 'unpaid_part', 'neg_paid_part', 'neg_unpaid_part', 'opened', 'review_requested', 'review_more_info', 'review_message', 'review_overturned', 'review_upheld'];
const DEFAULT_RATES = { sent: 10, negotiated: 15, delivered: 25 };       // CAD; change them in the Rates screen, never here
const ADMIN_ONLY_FIELDS = ['Final Buy Price', 'Pay Tier', 'Pay Override CAD', 'Travel Minutes', 'Meetup Checklist', 'Meetup Outcome', 'Match State', 'Match Info', 'Neg Expense ID', 'Pay Expense ID'];

/* ---------- small helpers ---------- */
function hex_(bytes) { return bytes.map(b => ((b < 0 ? b + 256 : b) + 256).toString(16).slice(1)).join(''); }
function sha256_(s) { return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8)); }
function safeEq_(a, b) {
  a = String(a); b = String(b);
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}
function hashPw_(pw, salt) {
  let h = sha256_(salt + ':' + pw);
  for (let i = 0; i < PW_ROUNDS; i++) h = sha256_(h + salt + pw);
  return h;
}
function newId_(prefix) { return prefix + Date.now().toString(36).toUpperCase() + Utilities.getUuid().replace(/-/g, '').slice(0, 4).toUpperCase(); }
function nowIso_() { return new Date().toISOString(); }
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function str_(v) { if (v === null || v === undefined) return ''; if (v instanceof Date) return v.toISOString(); return String(v); }
// A time typed into a sheet cell (like 07:00 or 3:00 PM) comes back as a Date in 1899. str_ turned that into text like 1899-12-30T13:00:00.000Z, which the schedule could not read, so a school or work rule typed that way blocked nothing. cell_ turns such a cell back into HH:MM (in the schedule's time zone). Real dates still come back exactly as before.
// The time zone Sheets used to make the time-cell Date: the spreadsheet's own, else the schedule's.
function timeCellTz_() { try { if (MEMO_.ss) { const z = MEMO_.ss.getSpreadsheetTimeZone && MEMO_.ss.getSpreadsheetTimeZone(); if (z) return z; } } catch (e) { } return SCHEDULE_DEFAULTS.timezone; }
function cell_(v) {
  if (v instanceof Date && v.getFullYear() < 1950) { try { return Utilities.formatDate(new Date(v.getTime() + 30000), timeCellTz_(), 'HH:mm'); } catch (e) { } }
  return str_(v);
}
// Text that starts with = + - or @ could become a formula. Put a ' in front so it stays plain text (same rule as the dashboard script).
function tx_(v) {
  v = str_(v);
  if (v === '') return v;
  if (!/^[=+\-@\t\r]/.test(v)) return v;
  if (/^[+-]?\s*\$?\s*(\d[\d,]*)?\.?\d+%?$/.test(v.trim())) return v;
  return "'" + v;
}
function clean_(v, max) {
  v = str_(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  return v.slice(0, max || MAX_TEXT);
}
function randCode_(n) {
  const cs = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const hexs = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  let out = '';
  for (let i = 0; i < n; i++) out += cs[parseInt(hexs.substr(i * 2, 2), 16) % 32];
  return out;
}

/* ---------- sheet access (ONLY the tabs in TAB) ---------- */
// Speed: every request opens the spreadsheet once, reads each tab at most once and each header row once. A write to a tab throws away that tab's copy so later reads in the same request are fresh.
let MEMO_ = { ss: null, sheets: {}, tabs: {}, heads: {} };
function memoReset_() { MEMO_ = { ss: null, sheets: {}, tabs: {}, heads: {} }; }
function tab_(name) {
  if (Object.keys(TAB).map(k => TAB[k]).indexOf(name) < 0) throw new Error('tab not allowed: ' + name);
  if (MEMO_.sheets[name]) return MEMO_.sheets[name];
  if (!MEMO_.ss) MEMO_.ss = SpreadsheetApp.openById(SHEET_ID);
  const s = MEMO_.ss.getSheetByName(name);
  if (!s) throw new Error('missing tab: ' + name);
  MEMO_.sheets[name] = s;
  return s;
}
function headOf_(name) {
  if (MEMO_.heads[name]) return MEMO_.heads[name];
  const s = tab_(name);
  const head = s.getRange(1, 1, 1, Math.max(s.getLastColumn(), 1)).getValues()[0].map(str_);
  // Self-repair: if an older tab is missing a column this script writes to (for example Username after an update), add it at the END of the header row, exactly as setupTabs does.
  // Without this, a missing column made the whole request fail with "Something went wrong". Only an existing header row is repaired, only by adding to the end, and only on the Finder tabs.
  const want = TAB_HEADERS[name] || [];
  const missing = head.some(x => x !== '') ? want.filter(x => head.indexOf(x) < 0) : [];
  if (missing.length) {
    s.getRange(1, head.length + 1, 1, missing.length).setValues([missing]);
    missing.forEach(x => head.push(x));
    delete MEMO_.tabs[name];
  }
  return (MEMO_.heads[name] = head);
}
function readTab_(name) {
  if (name === TAB.history) flushLog_();
  if (MEMO_.tabs[name]) return MEMO_.tabs[name];
  const s = tab_(name);
  const v = s.getDataRange().getValues();
  const head = (v[0] || []).map(str_);
  const rows = [];
  for (let i = 1; i < v.length; i++) {
    if (v[i].every(c => c === '' || c === null)) continue;
    const o = { _row: i + 1 };
    head.forEach((h, j) => { o[h] = cell_(v[i][j]); });
    rows.push(o);
  }
  return (MEMO_.tabs[name] = { sheet: s, head: head, rows: rows });
}
// Reads only the named columns (each as one tall block) instead of every cell of a tab. Rows come back as {_row, <column>: text}, with the same text rules as readTab_.
// Used where a screen only needs to know "which rows match", so a long Finder History no longer slows every lead screen. If a column is missing it falls back to the full reader.
function readCols_(name, cols) {
  if (name === TAB.history) flushLog_();
  if (MEMO_.tabs[name]) return MEMO_.tabs[name].rows;
  const s = tab_(name), head = headOf_(name), idx = cols.map(c => head.indexOf(c));
  if (idx.some(i => i < 0)) return readTab_(name).rows;
  const last = s.getLastRow();
  if (last < 2) return [];
  const blocks = idx.map(i => s.getRange(2, i + 1, last - 1, 1).getValues());
  const rows = [];
  for (let r = 0; r < last - 1; r++) {
    if (blocks.every(b => b[r][0] === '' || b[r][0] === null)) continue;
    const o = { _row: r + 2 };
    cols.forEach((c, k) => { o[c] = cell_(blocks[k][r][0]); });
    rows.push(o);
  }
  return rows;
}
// Reads whole rows, but only the ones asked for (row numbers from readCols_). Same shape as readTab_ rows.
function readRowsAt_(name, rowNums) {
  if (name === TAB.history) flushLog_();
  if (MEMO_.tabs[name]) return MEMO_.tabs[name].rows.filter(r => rowNums.indexOf(r._row) >= 0);
  const s = tab_(name), head = headOf_(name);
  return rowNums.map(n => {
    const v = s.getRange(n, 1, 1, head.length).getValues()[0], o = { _row: n };
    head.forEach((h, j) => { o[h] = cell_(v[j]); });
    return o;
  });
}
// Who may sign in, kept for a short while so most requests need not read the whole Finders tab just to check the session. Any change to the Finders tab clears it.
const FIDX_KEY = 'fp:fidx', FIDX_TTL = 120;
function bustFinders_(name) { if (name !== TAB.finders) return; try { CacheService.getScriptCache().remove(FIDX_KEY); } catch (e) { } }
function activeFinderEntry_(id) {
  const key = String(id || '').toLowerCase();
  if (!key) return null;
  try { const c = CacheService.getScriptCache().get(FIDX_KEY); if (c) { const e = JSON.parse(c)[key]; if (e && e.on) return e; } } catch (e) { }
  // Not found in the short copy (or it says inactive): the sheet decides, and the copy is rebuilt for next time.
  const idx = {}; let hit = null;
  readTab_(TAB.finders).rows.forEach(r => {
    const k = String(r['Finder ID']).toLowerCase(), on = String(r['Active']).toLowerCase() === 'yes';
    idx[k] = { id: r['Finder ID'], on: on };
    if (k === key && on) hit = idx[k];
  });
  try { CacheService.getScriptCache().put(FIDX_KEY, JSON.stringify(idx), FIDX_TTL); } catch (e) { }
  return hit;
}
function appendObj_(name, obj) {
  const s = tab_(name);
  delete MEMO_.tabs[name];
  bustFinders_(name);
  const head = headOf_(name);
  const row = head.map(h => tx_(obj[h]));
  const r = Math.max(s.getLastRow(), 1) + 1;
  if (r > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), 500);
  const rg = s.getRange(r, 1, 1, head.length);
  rg.setNumberFormat('@');          // plain text: phone numbers keep their zeros, nothing turns into a date or formula
  rg.setValues([row]);
  return r;
}
function setCell_(name, rowNum, header, val) {
  const s = tab_(name);
  delete MEMO_.tabs[name];
  bustFinders_(name);
  const head = headOf_(name);
  const c = head.indexOf(header);
  if (c < 0) throw new Error('missing column: ' + header);
  const rg = s.getRange(rowNum, c + 1);
  rg.setNumberFormat('@');
  rg.setValue(tx_(val));
}
// Writes several cells of ONE row in a single round trip (3 sheet calls instead of 2 per cell). Values go through the same plain-text rule as setCell_.
function setCells_(name, rowNum, obj) {
  const keys = Object.keys(obj);
  if (!keys.length) return;
  const s = tab_(name);
  const kept = MEMO_.tabs[name];
  delete MEMO_.tabs[name];
  const head = headOf_(name);
  bustFinders_(name);
  keys.forEach(k => { if (head.indexOf(k) < 0) throw new Error('missing column: ' + k); });
  const rg = s.getRange(rowNum, 1, 1, head.length), row = rg.getValues()[0].map(v => (v === null || v === undefined ? '' : v));
  keys.forEach(k => { row[head.indexOf(k)] = tx_(obj[k]); });
  rg.setNumberFormat('@');
  rg.setValues([row]);
  // Speed: keep this request's copy of the tab and update just this row in it, so a batch of 50 leads does not re-read the whole tab 50 times.
  // Only when the header row did not change (headOf_ throws the copy away after a repair) and the row is in the copy.
  const o = kept && kept.head.length === head.length && kept.head.every((h, i) => h === head[i]) ? kept.rows.find(x => x._row === rowNum) : null;
  if (o) { keys.forEach(k => { o[k] = str_(row[head.indexOf(k)]); }); MEMO_.tabs[name] = kept; }
}
// Removes one whole row (used only to delete a deactivated finder). Rows below move up, so the cached copy of the tab is thrown away.
function deleteRow_(name, rowNum) {
  const s = tab_(name);
  delete MEMO_.tabs[name];
  bustFinders_(name);
  if (rowNum < 2) throw new Error('refusing to delete the header row');
  s.deleteRow(rowNum);
}
function getSetting_(key, dflt) {
  try {
    const r = readTab_(TAB.settings).rows.find(x => x['Key'] === key);
    return r && r['Value'] !== '' ? r['Value'] : dflt;
  } catch (e) { return dflt; }
}

/* ---------- history (append only: this script never edits or deletes a history row) ---------- */
// During a web request the history rows wait in LOGBUF_ and are written together at the end (one sheet write instead of one per lead).
// Anything that reads the history first writes the waiting rows, so nothing is ever missing from a read.
let LOGBUF_ = null;
function flushLog_() {
  if (!LOGBUF_ || !LOGBUF_.length) return;
  const rows = LOGBUF_; LOGBUF_ = [];
  const s = tab_(TAB.history);
  delete MEMO_.tabs[TAB.history];
  const head = headOf_(TAB.history);
  const r = Math.max(s.getLastRow(), 1) + 1;
  if (r + rows.length - 1 > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), Math.max(500, rows.length));
  const rg = s.getRange(r, 1, rows.length, head.length);
  rg.setNumberFormat('@');
  rg.setValues(rows.map(o => head.map(h => tx_(o[h]))));
}
function log_(c, findId, finderId, action, oldV, newV, reason) {
  (LOGBUF_ ? (o => LOGBUF_.push(o)) : (o => appendObj_(TAB.history, o)))({
    'Event ID': newId_('E'), 'Timestamp': nowIso_(), 'Find ID': findId || '', 'Finder ID': finderId || '',
    'Actor Role': c.actor, 'Actor ID': c.actorId || '', 'Acting As': c.actingAs || '',
    'Action': action, 'Old Value': str_(oldV).slice(0, 300), 'New Value': str_(newV).slice(0, 300), 'Reason': str_(reason).slice(0, 300)
  });
}

/* ---------- sessions (only a hash of each token is stored) ---------- */
// One script property per session (key = fp.s.<hash of the token>), so the number of finders and devices is not limited by one 9 KB property.
// Each person keeps at most MAX_SESSIONS_PER_PERSON sessions (the oldest one is dropped), so a finder signing in a lot can never push YOUR admin session out.
const SESSION_PREFIX = 'fp.s.';
const MAX_SESSIONS_PER_PERSON = 8;
function props_() { return PropertiesService.getScriptProperties(); }
function readSession_(raw) { try { const o = JSON.parse(raw); return o && typeof o === 'object' ? o : null; } catch (e) { return null; } }
function newSession_(role, id, adminActing, keep) {
  const token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  const now = Date.now();
  const hours = role === 'admin' ? (keep ? ADMIN_KEPT_SESSION_HOURS : ADMIN_SESSION_HOURS) : FINDER_SESSION_HOURS;
  const entry = { e: now + hours * 3600000, r: role, i: id || '', c: now };
  if (adminActing) entry.a = 1;
  const P = props_(), all = P.getProperties ? P.getProperties() : {}, mine = [];
  Object.keys(all).forEach(k => {
    if (k.indexOf(SESSION_PREFIX) !== 0) return;
    const o = readSession_(all[k]);
    if (!o || !(o.e > now)) { P.deleteProperty(k); return; }
    if (o.r === role && o.i === (id || '')) mine.push({ k: k, c: o.c || 0 });
  });
  mine.sort((a, b) => a.c - b.c);
  while (mine.length >= MAX_SESSIONS_PER_PERSON) P.deleteProperty(mine.shift().k);
  P.setProperty(SESSION_PREFIX + sha256_(token), JSON.stringify(entry));
  return { token: token, expires: entry.e };
}
function sessionLookup_(token) {
  if (!token || typeof token !== 'string') return null;
  const s = readSession_(props_().getProperty(SESSION_PREFIX + sha256_(token)));
  return s && s.e > Date.now() ? s : null;
}
function endSession_(token) { props_().deleteProperty(SESSION_PREFIX + sha256_(token)); }
// Ends every session of one finder (used when you reset their password or deactivate them).
function endSessionsOf_(finderId, keepToken) {
  const keep = keepToken ? SESSION_PREFIX + sha256_(keepToken) : '';
  const P = props_(), all = P.getProperties ? P.getProperties() : {};
  Object.keys(all).forEach(k => { if (k.indexOf(SESSION_PREFIX) !== 0 || k === keep) return; const o = readSession_(all[k]); if (o && o.r === 'finder' && o.i === finderId) P.deleteProperty(k); });
}
function revokeAllSessions() {
  const P = props_(), all = P.getProperties ? P.getProperties() : {};
  Object.keys(all).forEach(k => { if (k.indexOf(SESSION_PREFIX) === 0) P.deleteProperty(k); });
}

/* ---------- login throttling ---------- */
const FAILS_KEY = 'fp.fails';
function globalFails_() {
  try {
    const a = JSON.parse(props_().getProperty(FAILS_KEY) || '[]');
    const cut = Date.now() - LOCK_MINUTES * 60000;
    return Array.isArray(a) ? a.filter(t => t > cut) : [];
  } catch (e) { return []; }
}
function noteFail_() { const a = globalFails_(); a.push(Date.now()); props_().setProperty(FAILS_KEY, JSON.stringify(a.slice(-100))); }
function loginPaused_() { return globalFails_().length >= GLOBAL_FAIL_MAX; }
// Admin sign-in has its OWN counter: nobody can lock you out by spamming wrong finder logins.
const ADMIN_FAILS_KEY = 'fp.afails', ADMIN_FAIL_MAX = 10;
function adminFails_() { try { const a = JSON.parse(props_().getProperty(ADMIN_FAILS_KEY) || '[]'); const cut = Date.now() - LOCK_MINUTES * 60000; return Array.isArray(a) ? a.filter(t => t > cut) : []; } catch (e) { return []; } }
function noteAdminFail_() { const a = adminFails_(); a.push(Date.now()); props_().setProperty(ADMIN_FAILS_KEY, JSON.stringify(a.slice(-50))); }
function adminPaused_() { return adminFails_().length >= ADMIN_FAIL_MAX; }

/* ---------- admin password (set once from the editor; only a salted hash is stored) ---------- */
const ADMIN_KEY = 'fp.admin';
function setAdminPassword(pw) {
  pw = String(pw || '');
  if (pw.length < 10) throw new Error('Admin password must be at least 10 characters.');
  const salt = randCode_(16);
  props_().setProperty(ADMIN_KEY, JSON.stringify({ salt: salt, hash: hashPw_(pw, salt) }));
  return 'Admin password saved.';
}
function adminPwOk_(pw) {
  try {
    const a = JSON.parse(props_().getProperty(ADMIN_KEY) || 'null');
    return !!(a && a.salt && a.hash && safeEq_(hashPw_(String(pw || ''), a.salt), a.hash));
  } catch (e) { return false; }
}
// Run this once from the editor (pick it in the toolbar, press Run). It reads ADMIN_PASSWORD_TO_SET at the top of the file.
function setupAdminPassword() {
  if (ADMIN_PASSWORD_TO_SET === 'TYPE-YOUR-ADMIN-PASSWORD-HERE') { log2_('NOT SAVED: type your password on the ADMIN_PASSWORD_TO_SET line at the top, press Save, then run this again.'); return false; }
  setAdminPassword(ADMIN_PASSWORD_TO_SET);
  log2_('Admin password saved. Now erase your password from the ADMIN_PASSWORD_TO_SET line at the top and press Save.');
  return true;
}
function log2_(m) { if (typeof Logger !== 'undefined') Logger.log(m); }

function selfCheck() {
  const need = TAB_HEADERS;
  const problems = [];
  Object.keys(need).forEach(n => {
    try { const t = readTab_(n); need[n].forEach(h => { if (t.head.indexOf(h) < 0) problems.push(n + ': missing column ' + h); }); } catch (e) { problems.push(String(e.message || e)); }
  });
  if (!props_().getProperty(ADMIN_KEY)) problems.push('Admin password not set yet (run setupAdminPassword once).');
  if (problems.length) { log2_('SELF CHECK FAILED:\n- ' + problems.join('\n- ')); return { ok: false, problems: problems }; }
  log2_('SELF CHECK OK');
  return { ok: true };
}

/* ---------- duplicate key: the same listing gets the same key however the link is written ---------- */
const SHORT_HOSTS = /^(fb\.me|fb\.com|l\.facebook\.com|lm\.facebook\.com|bit\.ly|tinyurl\.com|t\.co|goo\.gl|ow\.ly|is\.gd|cutt\.ly|rb\.gy|shorturl\.at)$/;
const TRACKING_PARAM = /^(utm_.*|fbclid|gclid|igshid|ref|referral_.*|mibextid|__tn__|__cft__.*|__xts__.*|source|campaign_id|fb_.*)$/i;
// Strict link reading. A link with a user name in front of the host ("https://facebook.com@evil.example/...") is refused: the browser would open evil.example.
// Returns { ok:true, url, key, site } or { ok:false, message }.
function parseListingX_(u) {
  u = clean_(u, 600);
  // Facebook's share button often copies words around the link: keep just the link.
  const inText = /https:\/\/(?:www\.|m\.)?facebook\.com\/share\/[^\s<>"']+/i.exec(u);
  if (inText) u = inText[0];
  if (u.length < 12 || !/^https:\/\//i.test(u) || /\s/.test(u)) return { ok: false, message: 'Paste the full listing link (it must start with https://).' };
  const m = /^https:\/\/([^\/?#]*)([^?#]*)(\?[^#]*)?(#.*)?$/i.exec(u);
  if (!m) return { ok: false, message: 'That link does not look right.' };
  const auth = m[1];
  if (/[@\\\u0000- ]/.test(auth) || auth.indexOf('%') >= 0) return { ok: false, message: 'That link looks unsafe. Open the listing and copy the link from the address bar.' };
  const hm = /^([a-z0-9.-]+)(?::(\d{1,5}))?$/i.exec(auth);
  if (!hm) return { ok: false, message: 'That link does not look right.' };
  const host = hm[1].toLowerCase().replace(/^(www|m|mobile|web|touch)\./, '');
  if (host.indexOf('.') < 0 || /^\d+\.\d+\.\d+\.\d+$/.test(host) || host.indexOf('xn--') >= 0 || /\.\./.test(host)) return { ok: false, message: 'That link does not look right.' };
  if (SHORT_HOSTS.test(host)) return { ok: false, message: 'That is a short or redirect link. Open the listing and copy the full link from the address bar.' };
  const path = m[2].replace(/\/+$/, '');
  let key, site, x;
  if (/(^|\.)facebook\.com$/.test(host)) {
    site = 'Facebook';
    x = /^\/marketplace\/item\/(\d+)/.exec(path) || /^\/commerce\/listing\/(\d+)/.exec(path);
    // Share links (facebook.com/share/...) are accepted too. Their code is case sensitive.
    const sh = x ? null : /^\/share\/(?:[a-z]\/)?([A-Za-z0-9_-]{5,})$/.exec(path);
    if (!x && !sh) return { ok: false, message: 'Use the link of one Marketplace listing (Share > Copy link on the listing works).' };
    key = x ? 'fb:' + x[1] : 'fbs:' + sh[1];
  } else if (/(^|\.)kijiji\.ca$/.test(host)) {
    site = 'Kijiji'; x = /\/(\d{6,})$/.exec(path); key = x ? 'kj:' + x[1] : null;
  } else if (/(^|\.)craigslist\.org$/.test(host)) {
    site = 'Craigslist'; x = /\/(\d{8,})\.html$/.exec(path); key = x ? 'cl:' + host + ':' + x[1] : null;
  } else { site = host; key = null; }
  if (!key) {
    // Other sites: the path plus the query without tracking words, in a fixed order, so ?id=1 and ?id=2 stay different listings.
    const q = (m[3] || '').replace(/^\?/, '').split('&').filter(Boolean).filter(kv => !TRACKING_PARAM.test(kv.split('=')[0])).sort().join('&');
    key = 'url:' + host + path.toLowerCase() + (q ? '?' + q.toLowerCase() : '');
  }
  return { ok: true, url: u, key: key, site: site };
}
function parseListing_(u) { const r = parseListingX_(u); return r.ok ? r : null; }

/* ---------- per-person speed limits (stops one account using up Maps, email or sheet space for everyone) ---------- */
function rateOk_(who, what, max, seconds) {
  try {
    const cache = CacheService.getScriptCache(), key = 'rl:' + what + ':' + sha256_(String(who)).slice(0, 16);
    // Stored as "count|window start". The window must not restart on every use, or steady work ends up blocked.
    const now = Date.now(), was = String(cache.get(key) || '').split('|');
    let n = parseInt(was[0], 10) || 0, start = parseInt(was[1], 10) || 0;
    if (!start || now - start >= seconds * 1000) { n = 0; start = now; }
    if (n >= max) return false;
    cache.put(key, (n + 1) + '|' + start, Math.max(1, Math.ceil((start + seconds * 1000 - now) / 1000)));
    return true;
  } catch (e) { return true; }
}
const TOO_FAST = { ok: false, error: 'slow-down', message: 'Too many tries in a short time. Wait a minute and try again.' };

/* ---------- who is calling ---------- */
// Returns a context { role:'finder'|'admin', id, actor, actorId, actingAs } or null.
// An admin session may add asFinder to act as one finder; a finder session made with the admin password counts as admin acting.
function ctxFor_(body) {
  const s = sessionLookup_(body.token);
  if (!s) return null;
  if (s.r === 'admin') {
    if (body.asFinder) {
      const f = findFinder_(clean_(body.asFinder, 40));
      if (!f) return null;
      return { role: 'finder', id: f['Finder ID'], actor: 'admin', actorId: 'admin', actingAs: f['Finder ID'] };
    }
    return { role: 'admin', id: 'admin', actor: 'admin', actorId: 'admin', actingAs: '' };
  }
  const f = activeFinderEntry_(s.i);
  if (!f) return null;
  if (s.a) return { role: 'finder', id: f.id, actor: 'admin', actorId: 'admin', actingAs: f.id };
  return { role: 'finder', id: f.id, actor: 'finder', actorId: f.id, actingAs: '' };
}
function findFinder_(id) {
  // A finder can be found by Finder ID or by the username they picked. The ID always wins, so a username can never take over someone's ID.
  // People type the name the way the admin screens show it ("@skater22"), with stray spaces, or pasted with invisible characters. All of those still find the account.
  id = String(id || '').replace(/[\u200B-\u200D\u2060\uFEFF\u00A0]/g, ' ').trim().replace(/^@+/, '').trim().toLowerCase();
  if (!id) return null;
  const rows = readTab_(TAB.finders).rows;
  return rows.find(r => String(r['Finder ID']).toLowerCase() === id) || rows.find(r => r['Username'] && String(r['Username']).toLowerCase() === id) || null;
}
// Usernames: 3 to 20 letters, numbers, dot, dash or underscore. Unique, never someone's Finder ID, nothing that looks like "admin". Shown to you next to the real name.
function usernameProblem_(u, selfId) {
  if (!/^[A-Za-z0-9._-]{3,20}$/.test(u)) return 'Use 3 to 20 letters, numbers, dots, dashes or underscores.';
  if (!/[A-Za-z]/.test(u)) return 'Include at least one letter.';
  if (/admin|moderator|support|staff/i.test(u)) return 'Pick a different username.';
  const low = u.toLowerCase();
  const clash = readTab_(TAB.finders).rows.find(r => r['Finder ID'] !== selfId && (String(r['Finder ID']).toLowerCase() === low || String(r['Username'] || '').toLowerCase() === low));
  return clash ? 'That username is taken. Try another.' : '';
}
function usernameOf_(finderId) { const f = readTab_(TAB.finders).rows.find(r => r['Finder ID'] === finderId); return f ? f['Username'] || '' : ''; }
function usernameWait_(f) { const t = Date.parse(f['Username Changed At']), ms = opt_('username_wait_days') * 86400000; return t && Date.now() - t < ms ? ms - (Date.now() - t) : 0; }
function setUsername_(c, body) {
  const f = findFinder_(c.id);
  if (!f) return { ok: false, error: 'not-found' };
  const u = clean_(body.username, 40).replace(/^@/, '');
  if (u === (f['Username'] || '')) return profile_(c);
  if (c.actor !== 'admin' && !opt_('allow_username')) return { ok: false, error: 'off', message: 'Username changes are switched off right now.' };
  if (u) { const pr = usernameProblem_(u, f['Finder ID']); if (pr) return { ok: false, error: 'invalid', message: pr }; }
  // Picking a first username is free. Changing an existing one is allowed once every 7 days (you, acting as them, are not limited).
  const wait = usernameWait_(f);
  // The wait applies even after a name was removed, so removing and re-adding cannot skip it.
  if (wait > 0 && c.actor !== 'admin') return { ok: false, error: 'cooldown', message: 'You can change your username again on ' + new Date(Date.now() + wait).toISOString().slice(0, 10) + '.' };
  setCell_(TAB.finders, f._row, 'Username', u);
  if (f['Username'] || f['Username Changed At']) setCell_(TAB.finders, f._row, 'Username Changed At', nowIso_());
  log_(c, '', f['Finder ID'], 'username_changed', f['Username'] || '', u, '');
  return profile_(c);
}
function adminSetUsername_(c, body) {
  const f = findFinder_(body.finderId);
  if (!f) return { ok: false, error: 'not-found' };
  const u = clean_(body.username, 40).replace(/^@/, '');
  if (u) { const pr = usernameProblem_(u, f['Finder ID']); if (pr) return { ok: false, error: 'invalid', message: pr }; }
  setCell_(TAB.finders, f._row, 'Username', u);
  if (!u) setCell_(TAB.finders, f._row, 'Username Changed At', '');      // you removed it, so they may pick a new one right away
  log_(c, '', f['Finder ID'], 'username_changed', f['Username'] || '', u, 'set by admin');
  return { ok: true };
}

/* ---------- profile pictures ---------- */
// The site shrinks every picture to a small square JPEG before sending it. It lives in its own tab (Finder Avatars), so sign-in and lead screens never carry picture data.
// Only a plain base64 JPEG is accepted: no links, no SVG, nothing that could run. History records that a picture changed, never the picture itself.
const AVATAR_MAX_CHARS = 30000;                 // a sheet cell holds 50,000
const AVATAR_RE = /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+\/]+={0,2}$/;
function avatarRow_(finderId) {
  try { return readTab_(TAB.avatars).rows.find(r => r['Finder ID'] === finderId) || null; }
  catch (e) { if (/missing tab/.test(String(e.message || e))) return undefined; throw e; }      // undefined: setupTabs has not been run yet
}
function avatarInfo_(finderId) {
  const r = avatarRow_(finderId), t = r ? Date.parse(r['Changed At']) : 0;
  const ms = opt_('picture_wait_minutes') * 60000, left = t ? ms - (Date.now() - t) : 0;
  return { avatar: r && AVATAR_RE.test(r['Image']) ? r['Image'] : '', avatarNextAt: left > 0 ? new Date(t + ms).toISOString() : '', avatarReady: r !== undefined };
}
const AVATAR_SETUP = { ok: false, error: 'setup', message: 'Profile pictures are not switched on yet. (Run setupTabs in the finder script.)' };
function setAvatar_(c, body) {
  const f = findFinder_(c.id);
  if (!f) return { ok: false, error: 'not-found' };
  const img = typeof body.image === 'string' ? body.image : null;
  if (img === null || (img && (img.length > AVATAR_MAX_CHARS || !AVATAR_RE.test(img)))) return { ok: false, error: 'invalid', message: 'That picture could not be used. Pick a normal photo.' };
  const row = avatarRow_(f['Finder ID']);
  if (row === undefined) return AVATAR_SETUP;
  const admin = c.actor === 'admin';
  if (!img) {                                     // removing is always allowed; it does not restart or shorten the wait
    if (!row || !row['Image']) return profile_(c);
    setCell_(TAB.avatars, row._row, 'Image', '');
    log_(c, '', f['Finder ID'], 'picture_removed', '', '', '');
    return profile_(c);
  }
  if (!admin && !opt_('allow_pictures')) return { ok: false, error: 'off', message: 'New profile pictures are switched off right now.' };
  if (!admin && avatarInfo_(f['Finder ID']).avatarNextAt) {
    const mins = Math.ceil((Date.parse(row['Changed At']) + opt_('picture_wait_minutes') * 60000 - Date.now()) / 60000);
    return { ok: false, error: 'cooldown', message: 'You can change your picture again in ' + mins + (mins === 1 ? ' minute.' : ' minutes.') };
  }
  const upd = { 'Image': img };
  if (!admin) upd['Changed At'] = nowIso_();      // you changing it for them never uses up their turn
  if (row) setCells_(TAB.avatars, row._row, upd);
  else appendObj_(TAB.avatars, Object.assign({ 'Finder ID': f['Finder ID'] }, upd));
  log_(c, '', f['Finder ID'], 'picture_changed', '', '', '');
  return profile_(c);
}
// For your screens only. Finders never receive anyone else's picture.
function adminAvatars_() {
  const out = {};
  try { readTab_(TAB.avatars).rows.forEach(r => { if (AVATAR_RE.test(r['Image'])) out[r['Finder ID']] = r['Image']; }); }
  catch (e) { if (!/missing tab/.test(String(e.message || e))) throw e; }
  return { ok: true, avatars: out };
}
function adminClearAvatar_(c, body) {
  const f = findFinder_(body.finderId);
  if (!f) return { ok: false, error: 'not-found' };
  const row = avatarRow_(f['Finder ID']);
  if (row === undefined) return AVATAR_SETUP;
  if (row && row['Image']) { setCell_(TAB.avatars, row._row, 'Image', ''); log_(c, '', f['Finder ID'], 'picture_removed', '', '', 'removed by admin'); }
  return { ok: true };
}

/* ---------- passwords ---------- */
function pwProblem_(pw, f) {
  if (pw.length < MIN_PW) return 'Choose a password of at least ' + MIN_PW + ' characters.';
  if (COMMON_PW.test(pw) || /^(.)\1+$/.test(pw)) return 'That password is too easy to guess. Try three random words.';
  const low = pw.toLowerCase();
  if ([f['Name'], f['Finder ID'], f['Username']].some(v => v && low === String(v).toLowerCase())) return 'Your password cannot be your name, username or Finder ID.';
  return '';
}
function passwordWait_(f) { const t = Date.parse(f['Password Changed At']), ms = opt_('password_wait_days') * 86400000; return t && Date.now() - t < ms ? ms - (Date.now() - t) : 0; }
// The finder proves the current password, then types the new one twice. Nothing typed here is ever logged.
function changePassword_(c, body) {
  if (c.actor === 'admin') return { ok: false, error: 'admin', message: 'You are acting as this finder. Use Reset password on the Finders tab instead.' };
  const f = findFinder_(c.id);
  if (!f) return { ok: false, error: 'not-found' };
  const wait = passwordWait_(f);
  if (wait > 0) return { ok: false, error: 'cooldown', message: 'You can change your password again on ' + new Date(Date.now() + wait).toISOString().slice(0, 10) + '.' };
  const lockedUntil = Date.parse(f['Locked Until']);
  if (lockedUntil > Date.now()) return { ok: false, error: 'locked', message: 'Too many wrong passwords. Try again in ' + Math.ceil((lockedUntil - Date.now()) / 60000) + ' minutes.' };
  const current = String(body.current || ''), pw = String(body.password || '');
  if (!safeEq_(hashPw_(current, f['Salt']), f['Password Hash'])) {
    const n = (parseInt(f['Failed Attempts'], 10) || 0) + 1;
    if (n >= LOCK_AFTER) setCells_(TAB.finders, f._row, { 'Failed Attempts': '0', 'Locked Until': new Date(Date.now() + LOCK_MINUTES * 60000).toISOString() });
    else setCells_(TAB.finders, f._row, { 'Failed Attempts': String(n) });
    return { ok: false, error: 'invalid', message: 'Your current password is not right.' };
  }
  if (pw !== String(body.confirm || '')) return { ok: false, error: 'invalid', message: 'The two new passwords do not match.' };
  if (pw === current) return { ok: false, error: 'invalid', message: 'The new password must be different from the current one.' };
  const weak = pwProblem_(pw, f);
  if (weak) return { ok: false, error: 'weak', message: weak };
  const salt = randCode_(16);
  setCells_(TAB.finders, f._row, { 'Salt': salt, 'Password Hash': hashPw_(pw, salt), 'Password Changed At': nowIso_(), 'Failed Attempts': '0', 'Locked Until': '' });
  endSessionsOf_(f['Finder ID'], body.token);            // every other device is signed out; this one stays in
  log_(c, '', f['Finder ID'], 'password_changed', '', '', '');
  return profile_(c);
}

/* ---------- sign-in ---------- */
// Sign-up needs the invite code only: the code itself says whose account it is. Each code works once (the saved copy is erased on use).
function findByInvite_(code) {
  const waiting = readTab_(TAB.finders).rows.filter(r => String(r['Active']).toLowerCase() === 'yes' && String(r['Password Hash']).indexOf('INVITE:') === 0);
  const fits = r => safeEq_(hashPw_(code, r['Salt']), r['Password Hash'].slice(7));
  // The saved copy of a code finds the row at once; codes made before copies were saved are checked against their hash.
  return waiting.find(r => r['Invite Code'] === code && fits(r)) || waiting.find(r => !r['Invite Code'] && fits(r)) || null;
}
function activate_(body) {
  if (loginPaused_()) return { ok: false, error: 'busy', message: 'Too many attempts. Try again in a few minutes.' };
  const code = String(body.inviteCode || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 40);
  const f = code ? findByInvite_(code) : null;
  if (!f) { noteFail_(); return { ok: false, error: 'invalid', message: 'That invite code is not right. Each code works once.' }; }
  const pw = String(body.password || '');
  const weak = pwProblem_(pw, f);
  if (weak) return { ok: false, error: 'weak', message: weak };
  if (String(getSetting_('consent_required', 'yes')).toLowerCase() === 'yes' && body.consent !== true) return { ok: false, error: 'consent', message: 'You need to confirm the consent box (a parent or guardian must okay this if you are under 18).' };
  const wantName = clean_(body.username, 40).replace(/^@/, '');
  if (wantName && !opt_('allow_username')) return { ok: false, error: 'off', message: 'Usernames are switched off right now. Leave that box empty.' };
  if (wantName) { const pr = usernameProblem_(wantName, f['Finder ID']); if (pr) return { ok: false, error: 'invalid', message: pr }; }
  const salt = randCode_(16);
  const upd = { 'Salt': salt, 'Password Hash': hashPw_(pw, salt), 'Consent Given': 'yes', 'Consent At': nowIso_(),
    'Consent Note': 'consent text ' + getSetting_('consent_text_version', 'v1') + ' (sha256 ' + sha256_(clean_(body.consentText, 600)).slice(0, 16) + '): ' + clean_(body.consentText || body.consentNote, 300),
    'Failed Attempts': '0', 'Last Login': nowIso_(), 'Invite Code': '' };
  if (wantName) upd['Username'] = wantName;
  if (body.email) upd['Email'] = clean_(body.email, 120);
  setCells_(TAB.finders, f._row, upd);
  const c = { actor: 'finder', actorId: f['Finder ID'], actingAs: '' };
  log_(c, '', f['Finder ID'], 'consent', '', 'given', 'text ' + getSetting_('consent_text_version', 'v1'));
  log_(c, '', f['Finder ID'], 'activated', '', 'password set', '');
  const s = newSession_('finder', f['Finder ID'], false);
  return { ok: true, token: s.token, expires: s.expires, name: wantName || f['Name'], username: wantName, finderId: f['Finder ID'] };
}

function login_(body) {
  // The pause across all accounts only stops guessing at names that do not exist. Real accounts lock one at a time, so a stranger cannot stop every scout signing in.
  const paused = loginPaused_();
  const bad = { ok: false, error: 'invalid', message: 'That Finder ID (or username) or password is not right.' };
  const f = findFinder_(body.finderId);
  if (!f || String(f['Active']).toLowerCase() !== 'yes') {
    if (paused) return { ok: false, error: 'busy', message: 'Too many attempts. Try again in a few minutes.' };
    hashPw_(String(body.password || ''), 'timing-decoy'); noteFail_(); return bad;
  }
  const pw = String(body.password || '');
  const isAdmin = !paused && adminPwOk_(pw);           // your admin password works on any active account, even a locked one (not during a pause: use the Admin tab then)
  if (!isAdmin) {
    if (String(f['Password Hash']).indexOf('INVITE:') === 0 || !f['Password Hash']) { noteFail_(); return bad; }
    const lockedUntil = Date.parse(f['Locked Until']);
    if (lockedUntil > Date.now()) noteFail_();           // counts too, so a locked account cannot be used to keep guessing the admin password
    if (lockedUntil > Date.now()) return { ok: false, error: 'locked', message: 'Too many wrong passwords. Try again in ' + Math.ceil((lockedUntil - Date.now()) / 60000) + ' minutes.' };
    if (!safeEq_(hashPw_(pw, f['Salt']), f['Password Hash'])) {
      const n = (parseInt(f['Failed Attempts'], 10) || 0) + 1;
      if (n >= LOCK_AFTER) setCells_(TAB.finders, f._row, { 'Failed Attempts': '0', 'Locked Until': new Date(Date.now() + LOCK_MINUTES * 60000).toISOString() });
      else setCells_(TAB.finders, f._row, { 'Failed Attempts': String(n) });
      noteFail_();
      return bad;
    }
    setCells_(TAB.finders, f._row, { 'Failed Attempts': '0', 'Last Login': nowIso_() });
  } else {
    log_({ actor: 'admin', actorId: 'admin', actingAs: f['Finder ID'] }, '', f['Finder ID'], 'admin_login_as_finder', '', '', '');
  }
  const s = newSession_('finder', f['Finder ID'], isAdmin);
  return { ok: true, token: s.token, expires: s.expires, name: f['Username'] || f['Name'], username: f['Username'] || '', finderId: f['Finder ID'], adminActing: isAdmin };
}

// Speed: a sign-in that asks for it (wantBoot) gets the first screens in the same answer, so the site does not make a second trip right after signing in.
// If anything in it fails the sign-in still works and the site loads the screens the usual way.
function withBoot_(r, body, role) {
  if (!r || r.ok !== true || !body || body.wantBoot !== true) return r;
  try {
    if (role === 'admin') r.boot = adminBoot_({ role: 'admin', id: 'admin', actor: 'admin', actorId: 'admin', actingAs: '' }, { full: false });   // main five only; the page asks for the rest at the same time as other work
    else {
      const acting = r.adminActing === true, id = r.finderId;
      r.boot = finderBoot_({ role: 'finder', id: id, actor: acting ? 'admin' : 'finder', actorId: acting ? 'admin' : id, actingAs: acting ? id : '' });
    }
  } catch (e) { delete r.boot; }
  return r;
}
function adminLogin_(body) {
  // A stranger typing wrong passwords pauses this screen. A long admin password (16+ characters, far too long to guess) still gets in during a pause, so you are not locked out.
  if (adminPaused_() && !(String(body.password || '').length >= 16 && adminPwOk_(body.password))) return { ok: false, error: 'busy', message: 'Too many wrong admin passwords. Try again in a few minutes.' };
  if (!adminPwOk_(body.password)) { noteAdminFail_(); return { ok: false, error: 'invalid', message: 'Wrong admin password.' }; }
  const s = newSession_('admin', 'admin', false, body.keep === true);
  return { ok: true, token: s.token, expires: s.expires };
}

/* ---------- admin link lookup: every time one listing link came in, from whom and when (read only) ---------- */
const DUP_EVENTS = { duplicate_blocked: 'blocked', duplicate_resend: 'resend', link_check_blocked: 'checked' };
function adminLookup_(body) {
  const d = checkDup_(body.url);
  if (!d.ok) return d;
  const keys = [d._p.key], first = parseListingX_(body.url);
  if (first.ok && keys.indexOf(first.key) < 0) keys.push(first.key);
  const same = r => { if (keys.indexOf(r['Dup Key']) >= 0) return true; const p = parseListingX_(r['Listing URL']); return p.ok && keys.indexOf(p.key) >= 0; };
  const rows = readTab_(TAB.finds).rows.filter(same).sort((a, b) => (a['Submitted At'] < b['Submitted At'] ? -1 : 1));
  const ids = {}; rows.forEach(r => { ids[r['Find ID']] = 1; });
  const names = {}; readTab_(TAB.finders).rows.forEach(f => { names[f['Finder ID']] = f['Name']; });
  const who = id => names[id] || id;
  const events = rows.map(r => ({ at: r['Submitted At'], finderId: r['Finder ID'], name: r['Finder Name'] || who(r['Finder ID']), kind: 'saved', findId: r['Find ID'] }));
  const at = readCols_(TAB.history, ['Find ID', 'Action', 'New Value']).filter(h => DUP_EVENTS[h['Action']] && (ids[h['Find ID']] || keys.indexOf(h['New Value']) >= 0)).map(h => h._row);
  if (at.length) readRowsAt_(TAB.history, at).forEach(h => events.push({ at: h['Timestamp'], finderId: h['Finder ID'], name: who(h['Finder ID']), kind: DUP_EVENTS[h['Action']], findId: h['Find ID'] }));
  events.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
  const finds = rows.map(r => { const o = publicFind_(r); o['Finder ID'] = r['Finder ID']; o['Finder Name'] = r['Finder Name']; ADMIN_ONLY_FIELDS.forEach(k => { o[k] = r[k] || ''; }); return o; });
  finds.forEach((o, i) => { o.quote = payQuote_(rows[i]); });
  return { ok: true, site: d.site, finds: finds, events: events };
}
// A scout who is told "already submitted" by the live link check cannot press Send, so the attempt is written down here (once per scout and link each 10 minutes).
function dupMarkKey_(c, key) { return 'lk:' + c.id + ':' + key; }
function logCheck_(c, d) {
  try {
    if (c.actor === 'admin') return;
    const cache = CacheService.getScriptCache(), k = dupMarkKey_(c, d._p.key);
    if (cache.get(k)) return;
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(3000)) return;
    try { log_(c, d._hit['Find ID'], c.id, 'link_check_blocked', '', d._p.key, ''); flushLog_(); cache.put(k, '1', 600); }
    finally { lock.releaseLock(); }
  } catch (e) { /* the check itself must never fail because of the record */ }
}

/* ---------- finder actions ---------- */
function publicFind_(r) {
  // Everything a finder may see about their OWN lead. The duplicate key is never sent.
  const o = {};
  FIND_PUBLIC.forEach(k => { o[k] = r[k] || ''; });
  return o;
}
function checkDup_(url) {
  let p = parseListingX_(url);
  if (!p.ok) return { ok: false, error: 'bad-url', message: p.message };
  // A share link is swapped for the real listing link when Facebook reveals it. If not, the share link itself is kept: it opens the listing fine.
  const keys = [p.key];
  if (p.key.indexOf('fbs:') === 0) {
    const real = resolveShareCached_(p.url);
    if (real) { p = parseListingX_(real); keys.push(p.key); }
  }
  // A lead that only EXPIRED (you never looked at it) does not block the link; a lead you rejected does.
  const same = r => { if (keys.indexOf(r['Dup Key']) >= 0) return true; const q = parseListingX_(r['Listing URL']); return q.ok && keys.indexOf(q.key) >= 0; };
  const hit = readTab_(TAB.finds).rows.find(r => same(r) && !(r['Status'] === 'Rejected' && /^Expired/.test(r['Rejection Reason'])));
  return { ok: true, duplicate: !!hit, site: p.site, _hit: hit || null, _p: p };
}
// Every send from the app carries its own ID (sendId). When an answer is lost on the way back, the app sends the same lead again with the SAME id.
// The server remembers the ids it already saved for an hour, so that resend is answered "already sent" even if you accepted or rejected the lead in between.
// (Without this the resend was told "duplicate" the moment you rejected it, and the scout saw an error for a lead that had arrived fine.) A new send of a rejected link has a new id, so it is still blocked.
function sendIdKey_(c, body) { const id = clean_(body && body.sendId, 40); return /^[A-Za-z0-9_-]{4,40}$/.test(id) ? 'sid:' + c.id + ':' + id : ''; }
function sendIdSeen_(c, body) { const k = sendIdKey_(c, body); if (!k) return ''; try { return CacheService.getScriptCache().get(k) || ''; } catch (e) { return ''; } }
function sendIdSave_(c, body, findId) { const k = sendIdKey_(c, body); if (!k) return; try { CacheService.getScriptCache().put(k, findId, 3600); } catch (e) { } }
function submit_(c, body) {
  if (c.actor !== 'admin' && opt_('leads_paused')) return { ok: false, error: 'paused', message: opt_('pause_message') || 'New leads are paused right now.' };
  const sent = sendIdSeen_(c, body);
  if (sent) { log_(c, sent, c.id, 'duplicate_resend', '', 'sendId', ''); return { ok: true, findId: sent, already: true }; }
  const d = checkDup_(body.url);
  if (!d.ok) return d;
  if (d.duplicate && d._hit['Finder ID'] === c.id && d._hit['Status'] !== 'Rejected') {
    // The finder's OWN earlier send of this same link (a resend after a dropped connection, an old draft, another phone). It is already in their leads, so this is a success, not a duplicate.
    log_(c, d._hit['Find ID'], c.id, 'duplicate_resend', '', d._p.key, '');
    return { ok: true, findId: d._hit['Find ID'], already: true, again: true };   // again = a link the finder sent before (not a resend of the same send)
  }
  if (d.duplicate) {
    // The finder only learns "already submitted". The attempt is recorded so you can prove who sent it first.
    log_(c, d._hit['Find ID'], c.id, 'duplicate_blocked', '', d._p.key, '');
    try { CacheService.getScriptCache().put(dupMarkKey_(c, d._p.key), '1', 600); } catch (e) { }
    return { ok: false, error: 'duplicate', message: 'Already submitted.' };
  }
  const type = LISTING_TYPES[body.listingType];
  if (!type) return { ok: false, error: 'invalid', message: 'Choose a listing type.' };
  if (body.dealbreakersConfirmed !== true) return { ok: false, error: 'invalid', message: 'Confirm the deal-breaker check first.' };
  const pre = body.listingType !== 'sent';
  // Link-only leads need nothing but the link (+ the deal-breaker box). Everything else is optional there.
  const o = {};
  DETAIL_FIELDS.forEach(k => { o[k] = clean_(body[FIELD_KEY[k]], k === 'Quick Note' ? 400 : 200); });
  const asking = clean_(body.askingPrice, 20).replace(/[$,\s]/g, '');
  if (asking && !/^\d+(\.\d{1,2})?$/.test(asking)) return { ok: false, error: 'invalid', message: 'Enter the asking price as a number.' };
  if (asking && parseFloat(asking) > 100000) return { ok: false, error: 'invalid', message: 'That asking price is too high. Enter it as a number up to 100000.' };
  if (!asking && body.noPrice !== true) return { ok: false, error: 'invalid', message: 'Enter the asking price, or tick "No price listed". Reload the page if you do not see that box.' };
  let price = '', meetAt = '';
  if (pre) {
    const dt = DEVICE_TYPES.indexOf(clean_(body.deviceType, 20)) >= 0 ? clean_(body.deviceType, 20) : '';
    price = clean_(body.purchasePrice, 20).replace(/[$,\s]/g, '');
    meetAt = clean_(body.meetupAt, 40);
    if (!dt || !o['Model'] || !/^\d+(\.\d{1,2})?$/.test(price) || !meetAt || !o['Bought From'] || !o['Phone Number / Email'] || !o['Meetup Location / Address'])
      return { ok: false, error: 'invalid', message: 'Negotiated leads need the type, model, price reduced to, seller name, seller phone, meetup location and a meetup time from the list.' };
    if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(meetAt) || !validDate_(meetAt.slice(0, 10)) || hm_(meetAt.slice(11)) === null)
      return { ok: false, error: 'invalid', message: 'Pick the meetup time from the available times.' };
    o['Device Type'] = dt;
  } else { o['Device Type'] = DEVICE_TYPES.indexOf(clean_(body.deviceType, 20)) >= 0 ? clean_(body.deviceType, 20) : ''; }
  if (o['Condition'] && CONDITIONS.indexOf(o['Condition']) < 0) o['Condition'] = '';
  const cap = parseInt(getSetting_('daily_cap', String(DEFAULT_DAILY_CAP)), 10) || DEFAULT_DAILY_CAP;
  const since = Date.now() - 86400000;
  const mine = readTab_(TAB.finds).rows.filter(r => r['Finder ID'] === c.id && Date.parse(r['Submitted At']) > since).length;
  if (mine >= cap) return { ok: false, error: 'cap', message: 'Daily limit of ' + cap + ' leads reached. Try again tomorrow.' };
  let travelMin = '', far = null;
  if (pre) {
    const maxOpen = parseInt(getSetting_('max_open_meetups', '3'), 10) || 3, today = nowLocal_().date;
    const open = readTab_(TAB.finds).rows.filter(r => r['Finder ID'] === c.id && r['Status'] !== 'Rejected' && r['Purchased'] !== 'yes' && /^\d{4}-\d{2}-\d{2}/.test(r['Meetup At']) && r['Meetup At'].slice(0, 10) >= today).length;
    if (open >= maxOpen) return { ok: false, error: 'cap', message: 'You already have ' + open + ' meetups waiting for an answer. Wait for one to be decided, then book the next.' };
    // The time must still be open (your schedule, buffers and other meetups), checked here again so two finders cannot grab the same slot.
    const bands = travelBands_(cfg_('home_address'), o['Meetup Location / Address']);
    if (!bands) return { ok: false, error: 'maps', message: 'Could not work out the drive to that address. Check it and try again.' };
    const date = meetAt.slice(0, 10), start = hm_(meetAt.slice(11));
    const chk = slotCheck_(date, start, bands, activeRules_(), bookedBlocks_(''), nowLocal_());
    if (!chk.ok) return { ok: false, error: 'slot-taken', message: 'That time is no longer available. Pick another time.' };
    travelMin = String(chk.tOut);
    far = farInfo_(o['Meetup Location / Address'], bands, date, start);
  }
  if (pre && blockedRow_(sellerKey_(o['Phone Number / Email']))) return { ok: false, error: 'invalid', message: 'This seller cannot be used. Pick a different listing.' };
  const f = findFinder_(c.id);
  const id = newId_('F');
  const row = { 'Find ID': id, 'Submitted At': nowIso_(), 'Finder ID': c.id, 'Finder Name': f ? f['Name'] : '', 'Listing URL': d._p.url, 'Dup Key': d._p.key, 'Source Site': d._p.site,
    'Listing Type': type, 'Status': 'Pending', 'Asking Price': asking, 'Dealbreakers Confirmed': 'yes', 'Purchase Price': price, 'Meetup At': meetAt, 'Travel Minutes': travelMin, 'Over 45 Min Flag': far && far.over ? 'yes' : '', 'Reopened Count': '0', 'Row ID': id };
  DETAIL_FIELDS.concat(['Device Type']).forEach(k => { row[k] = o[k]; });
  const twin = likelyRepeat_(row);
  const newRow = appendObj_(TAB.finds, row);
  // Last line of defence: read the sheet again. If this link is now on any other lead, take the new row straight back out and refuse it.
  const clash = readTab_(TAB.finds).rows.find(r => r['Find ID'] !== id && r['Dup Key'] === d._p.key && !(r['Status'] === 'Rejected' && /^Expired/.test(r['Rejection Reason'])));
  if (clash) {
    const mine = readTab_(TAB.finds).rows.find(r => r['Find ID'] === id);
    if (mine) deleteRow_(TAB.finds, mine._row);
    log_(c, clash['Find ID'], c.id, 'duplicate_blocked', '', d._p.key, 'caught after saving; row removed');
    return { ok: false, error: 'duplicate', message: 'Already submitted.' };
  }
  if (twin) log_(c, id, c.id, 'flag_possible_repeat', '', twin['Find ID'], 'same name and asking price as an earlier lead');
  log_(c, id, c.id, 'submitted', '', type + ' | ' + (o['Model'] || d._p.site) + (asking ? ' | $' + asking : ' | no price listed'), '');
  if (far && far.over) log_(c, id, c.id, 'flag_far', '', far.minutes + ' min from ' + far.origin, 'more than ' + far.limit + ' minutes away');
  // Flag for YOU only (never blocks, never shown to the finder): negotiated more than the allowed amount below asking.
  if (pre && asking && parseFloat(asking) - parseFloat(price) > parseFloat(getSetting_('max_below_asking', '150')))
    log_(c, id, c.id, 'flag_price_gap', asking, price, 'negotiated more than ' + getSetting_('max_below_asking', '150') + ' below asking');
  sendAlert_('New finder lead: ' + (o['Model'] || d._p.site), (f ? f['Name'] : c.id) + ' sent a ' + LISTING_TYPES[type] + ' lead.\n' + d._p.url + (asking ? '\nAsking $' + asking : '') + (price ? ' / reduced to $' + price : '') + (meetAt ? '\nMeetup: ' + meetAt + ' at ' + o['Meetup Location / Address'] + (far && far.over ? '\nFAR AWAY: ' + far.minutes + ' minutes' : '') : '') + (twin ? '\nPOSSIBLE REPEAT of a lead from ' + twin['Finder Name'] + ': ' + twin['Listing URL'] : '') + portalLine_());
  notifyAdmin_('New finder lead', (f ? f['Name'] : 'A finder') + ' sent a ' + LISTING_TYPES[type] + ' lead' + (meetAt ? ' with a meetup on ' + meetAt.slice(0, 10) : '') + '.');
  receipt_(c.id, 'received', 'We received your lead', [['Lead', (o['Model'] || d._p.site) + ' (' + id + ')'], ['Status', 'Pending']], 'Isaiah will look at it and decide.', id);
  sendIdSave_(c, body, id);
  return { ok: true, findId: id };
}
const LIST_CAP = 300;     // newest first; older leads stay in the sheet. Keeps every screen fast as the history grows.
function myFinds_(c) {
  const all = readTab_(TAB.finds).rows.filter(r => r['Finder ID'] === c.id).sort((a, b) => (a['Submitted At'] < b['Submitted At'] ? 1 : -1));
  return { ok: true, finds: all.slice(0, LIST_CAP).map(publicFind_), more: all.length > LIST_CAP, total: all.length, tally: tally_(all), cap: parseInt(getSetting_('daily_cap', String(DEFAULT_DAILY_CAP)), 10) || DEFAULT_DAILY_CAP };
}
// Counts for the tiles on My leads, taken from every row (not only the newest ones listed). "week" is today and the 6 days before it.
// A bought lead keeps its status, so "bought" overlaps the four statuses and is never added into "all".
function tally_(rows) {
  const day = d => { try { return Utilities.formatDate(d, cfg_('timezone'), 'yyyy-MM-dd'); } catch (e) { return d.toISOString().slice(0, 10); } };
  const today = day(new Date()), back = new Date(today + 'T12:00:00Z'); back.setUTCDate(back.getUTCDate() - 6);
  const from = { today: today, week: back.toISOString().slice(0, 10), all: '' }, out = {};
  Object.keys(from).forEach(k => { out[k] = { all: 0, bought: 0, 'Pending': 0, 'In negotiation': 0, 'Accepted': 0, 'Rejected': 0 }; });
  rows.forEach(r => {
    const t = new Date(r['Submitted At']), d = isNaN(t.getTime()) ? '' : day(t);
    Object.keys(from).forEach(k => {
      if (from[k] && d < from[k]) return;
      const c = out[k]; c.all++; if (r['Purchased'] === 'yes') c.bought++;
      if (c[r['Status']] !== undefined) c[r['Status']]++;
    });
  });
  return out;
}
function ownFind_(c, findId) {
  const r = readTab_(TAB.finds).rows.find(x => x['Find ID'] === findId);
  if (!r) return null;
  if (c.role === 'finder' && r['Finder ID'] !== c.id) return null;      // a finder can never open another finder's lead
  return r;
}
function notesFor_(findId, adminView) {
  return readTab_(TAB.notes).rows.filter(n => n['Find ID'] === findId && (adminView || (n['Visibility'] === 'shared' && n['Hidden'] === '')))
    .sort((a, b) => (a['Created At'] < b['Created At'] ? -1 : 1))
    .map(n => ({ id: n['Note ID'], at: n['Created At'], role: n['Author Role'], author: n['Author ID'], visibility: n['Visibility'], text: n['Text'], supersedes: n['Supersedes Note ID'], hidden: n['Hidden'] }));
}
function historyFor_(findId, adminView) {
  // Only this lead's history rows are read (the tab only ever grows), not the whole tab.
  const mine = readCols_(TAB.history, ['Find ID']).filter(h => h['Find ID'] === findId).map(h => h._row);
  return readRowsAt_(TAB.history, mine).filter(h => (adminView || PUBLIC_ACTIONS.indexOf(h['Action']) >= 0))
    .sort((a, b) => (a['Timestamp'] < b['Timestamp'] ? -1 : 1))
    .map(h => adminView ? { at: h['Timestamp'], actor: h['Actor Role'], actorId: h['Actor ID'], actingAs: h['Acting As'], action: h['Action'], from: h['Old Value'], to: h['New Value'], reason: h['Reason'], finderId: h['Finder ID'] }
      : { at: h['Timestamp'], actor: h['Actor Role'], action: h['Action'], from: h['Old Value'], to: h['New Value'], reason: ['status_changed', 'reopened', 'status_undone'].indexOf(h['Action']) >= 0 ? h['Reason'] : '' });
}
function getFind_(c, body) {
  const r = ownFind_(c, clean_(body.findId, 40));
  if (!r) return { ok: false, error: 'not-found' };
  return { ok: true, find: publicFind_(r), notes: notesFor_(r['Find ID'], false), history: historyFor_(r['Find ID'], false), review: reviewInfo_(c, r) };
}
function addNote_(c, body, adminRoute) {
  if (!adminRoute && !rateOk_(c.id, 'note', 20, 600)) return TOO_FAST;
  const r = ownFind_(adminRoute ? { role: 'admin' } : c, clean_(body.findId, 40));
  if (!r) return { ok: false, error: 'not-found' };
  const text = clean_(body.text, 1000);
  if (!text) return { ok: false, error: 'invalid', message: 'Write a note first.' };
  const vis = adminRoute && body.visibility === 'private' ? 'private' : 'shared';     // finders can only write shared notes
  const id = newId_('N');
  appendObj_(TAB.notes, { 'Note ID': id, 'Find ID': r['Find ID'], 'Created At': nowIso_(), 'Author Role': c.actor, 'Author ID': c.actorId, 'Visibility': vis, 'Text': text, 'Supersedes Note ID': '', 'Hidden': '' });
  log_(c, r['Find ID'], r['Finder ID'], vis === 'private' ? 'private_note_added' : 'note_added', '', vis === 'private' ? '' : text.slice(0, 120), '');
  return { ok: true, noteId: id };
}
function editNote_(c, body, adminRoute) {
  const all = readTab_(TAB.notes).rows;
  const n = all.find(x => x['Note ID'] === clean_(body.noteId, 40));
  if (!n || n['Hidden'] !== '') return { ok: false, error: 'not-found' };
  const r = ownFind_(adminRoute ? { role: 'admin' } : c, n['Find ID']);
  if (!r) return { ok: false, error: 'not-found' };
  if (n['Author ID'] !== c.actorId) return { ok: false, error: 'forbidden', message: 'You can only edit your own notes.' };
  const text = clean_(body.text, 1000);
  if (!text) return { ok: false, error: 'invalid', message: 'Write a note first.' };
  const id = newId_('N');
  appendObj_(TAB.notes, { 'Note ID': id, 'Find ID': n['Find ID'], 'Created At': nowIso_(), 'Author Role': n['Author Role'], 'Author ID': n['Author ID'], 'Visibility': n['Visibility'], 'Text': text, 'Supersedes Note ID': n['Note ID'], 'Hidden': '' });
  setCell_(TAB.notes, n._row, 'Hidden', 'superseded');            // the old text stays in the sheet as proof
  log_(c, n['Find ID'], r['Finder ID'], n['Visibility'] === 'private' ? 'private_note_edited' : 'note_edited', n['Text'].slice(0, 120), text.slice(0, 120), '');
  return { ok: true, noteId: id };
}
// A finder reports an automatic read that got things wrong. Kept: the listing text (what the reader saw), a small copy of their screenshot, what was read and what they corrected it to, so the reader can be improved from real examples.
function reportRead_(c, body) {
  const text = clean_(body.rawText, 4000);
  if (!text) return { ok: false, error: 'invalid', message: 'Nothing to report.' };
  const kind = ['screenshot', 'text', 'link'].indexOf(body.kind) >= 0 ? body.kind : 'screenshot';
  const shot = typeof body.screenshot === 'string' && body.screenshot.length <= 49000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(body.screenshot) ? body.screenshot : '';
  try {
    appendObj_(TAB.reads, { 'Read ID': newId_('R'), 'Reported At': nowIso_(), 'Finder ID': c.actor === 'admin' ? 'admin' : c.id, 'Kind': kind, 'Listing Text': text, 'Screenshot': shot, 'Read As': clean_(body.readAs, 1500), 'Corrected To': clean_(body.correctedTo, 1500) });
  } catch (e) { return { ok: false, error: 'server', message: 'Reports are not switched on yet. Run setupTabs once.' }; }
  return { ok: true };
}
// The first-time tour: which steps (b1 to b5) and site areas (a1 to a8) a finder has seen is kept with their account, so Resume and the ticks follow them to any phone. 1 to 8 and p are from the earlier tour.
// No column yet (setupTabs not run): nothing is saved and the tour simply starts from lesson 1 each time.
const TOUR_IDS = ['1', '2', '3', '4', '5', '6', '7', '8', 'p', 'b1', 'b2', 'b3', 'b4', 'b5', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8'];
function tourDone_(f) { return String((f && f['Tour Done']) || '').split(',').filter(x => TOUR_IDS.indexOf(x) >= 0); }
function tourSeen_(c, body) {
  if (c.actor === 'admin') return { ok: true };                        // you looking as a finder never changes their progress
  const f = findFinder_(c.id);
  if (!f) return { ok: false, error: 'not-found' };
  const upd = {};
  if (body.reset === true) upd['Tour Done'] = '';
  else if (body.lesson !== undefined) {
    const add = [].concat(body.lesson).map(x => String(x)).filter(x => TOUR_IDS.indexOf(x) >= 0);
    const have = tourDone_(f);
    const all = TOUR_IDS.filter(x => have.indexOf(x) >= 0 || add.indexOf(x) >= 0);
    if (all.join(',') !== have.join(',')) upd['Tour Done'] = all.join(',');
  }
  if (body.hideCard === true || body.hideCard === false) upd['Tour Card Hidden'] = body.hideCard ? 'yes' : '';
  if (Object.keys(upd).length) setCells_(TAB.finders, f._row, upd);
  return Object.assign(profile_(c), { ok: true });
}

// Before sign-up: the invite link opens the sign-up screen with the code already in, and this says whether the code is good (and whose it is) before the scout types anything.
// Wrong guesses count toward the same pause as wrong passwords. Only the name you typed when adding them is returned.
function checkInvite_(body) {
  if (loginPaused_()) return { ok: false, error: 'busy', message: 'Too many attempts. Try again in a few minutes.' };
  const code = String(body.inviteCode || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 40);
  const f = code ? findByInvite_(code) : null;
  if (!f) { noteFail_(); return { ok: false, error: 'invalid', message: 'That invite code is not right. Each code works once. Ask Isaiah for a new one.' }; }
  return { ok: true, name: f['Name'], usernamesOn: opt_('allow_username') };
}
// "Is this username free?" while typing it. Only works with a good invite code, so a stranger cannot use it to list your finders' usernames.
function checkUsername_(body) {
  if (loginPaused_()) return { ok: false, error: 'busy', message: 'Too many attempts. Try again in a few minutes.' };
  const code = String(body.inviteCode || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 40);
  const f = code ? findByInvite_(code) : null;
  if (!f) { noteFail_(); return { ok: false, error: 'invalid', message: 'That invite code is not right.' }; }
  if (!rateOk_(f['Finder ID'], 'unchk', 60, 600)) return TOO_FAST;
  const u = clean_(body.username, 40).replace(/^@/, '');
  if (!u) return { ok: true, available: false, message: '' };
  if (!opt_('allow_username')) return { ok: true, available: false, message: 'Usernames are switched off right now.' };
  const bad = usernameProblem_(u, f['Finder ID']);
  return { ok: true, available: !bad, message: bad };
}

function welcomeSeen_(c) {
  if (c.actor === 'admin') return { ok: true };                        // you looking as a finder never uses up their welcome
  const f = findFinder_(c.id);
  if (!f) return { ok: false, error: 'not-found' };
  if (!f['Welcomed At']) { setCell_(TAB.finders, f._row, 'Welcomed At', nowIso_()); log_(c, '', c.id, 'welcome_seen', '', '', ''); }
  return { ok: true };
}
// "Got it" on an announcement, kept with the finder's account so it stays closed on every device and after signing in again.
function seenNews_(f) { return String((f && f['News Seen']) || '').split(',').filter(String); }
function newsSeen_(c, body) {
  if (c.actor === 'admin') return { ok: true };                        // you looking as a finder never closes their announcements
  const f = findFinder_(c.id), rows = newsRows_();
  if (!f) return { ok: false, error: 'not-found' };
  if (!rows) return NEWS_SETUP;
  const real = rows.map(r => r['Announcement ID']), have = seenNews_(f);
  const add = (Array.isArray(body.ids) ? body.ids.slice(0, 300) : []).map(x => clean_(x, 40)).filter((x, i, a) => real.indexOf(x) >= 0 && have.indexOf(x) < 0 && a.indexOf(x) === i);
  if (add.length) setCell_(TAB.finders, f._row, 'News Seen', have.concat(add).filter(x => real.indexOf(x) >= 0).join(','));
  return { ok: true };
}
// The app says why a send ended up in Drafts, so lost replies can be told apart from real refusals. History only; scouts never see it.
function sendFailed_(c, body) {
  if (c.actor === 'admin') return { ok: true };
  if (!rateOk_(c.id, 'sendfail', 20, 600)) return TOO_FAST;
  log_(c, '', c.id, 'send_failed', '', clean_(body.reason, 40), (body.wasAway === true ? 'app was in the background' : 'app was open') + ', ' + (parseInt(body.tries, 10) || 0) + ' tries');
  return { ok: true };
}
// A share link and a full link to one item look different. Same asking price and same name on one of each is worth a look. It never blocks the lead.
function likelyRepeat_(row) {
  const norm = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const name = norm(row['Model'] || row['Quick Note']), share = k => String(k).indexOf('fbs:') === 0;
  if (name.length < 8 || !row['Asking Price']) return null;
  return readTab_(TAB.finds).rows.find(r => r['Find ID'] !== row['Find ID'] && r['Status'] !== 'Rejected' && share(r['Dup Key']) !== share(row['Dup Key']) &&
    r['Source Site'] === row['Source Site'] && Number(r['Asking Price']) === Number(row['Asking Price']) && norm(r['Model'] || r['Quick Note']) === name) || null;
}
function profile_(c) {
  const f = findFinder_(c.id);
  // The welcome message shows until the finder closes it, then never again (on any device). No column yet (setupTabs not run): nothing shows, so it can't repeat.
  return Object.assign(avatarInfo_(f['Finder ID']), { ok: true, welcome: f['Welcomed At'] === '', finderId: c.id, name: f['Username'] || f['Name'], realName: f['Name'], username: f['Username'] || '', usernameNextAt: usernameWait_(f) > 0 ? new Date(Date.now() + usernameWait_(f)).toISOString() : '', emailOn: f['Email On'] === 'yes', email: f['Email'], emailVerified: f['Email Verified'] === 'yes' && !!f['Email'], phone: f['Phone'] || '', tourDone: tourDone_(f), tourCardHidden: f['Tour Card Hidden'] === 'yes', payByDays: getSetting_('pay_by_days', 'TBD'), opts: finderOpts_(), passwordNextAt: passwordWait_(f) > 0 ? new Date(Date.now() + passwordWait_(f)).toISOString() : '', adminActing: c.actor === 'admin' });
}
// Email is only used after the person proves it is theirs with a 6-digit code (stops anyone typing someone else's address).
function emailSendCode_(c) {
  const f = findFinder_(c.id);
  if (!f || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f['Email'] || '')) return { ok: false, error: 'invalid', message: 'Save your email address first.' };
  if (!rateOk_(c.id, 'emailcode', 3, 3600)) return { ok: false, error: 'slow-down', message: 'You asked for too many codes. Try again in an hour.' };
  const code = String(100000 + parseInt(randCode_(6).split('').map(ch => '0123456789'[ch.charCodeAt(0) % 10]).join(''), 10) % 900000);
  const salt = randCode_(8);
  setCell_(TAB.finders, f._row, 'Email Code', salt + ':' + hashPw_(code, salt) + ':' + (Date.now() + 15 * 60000));
  const to = f['Email'], send = () => { try { MailApp.sendEmail(to, 'Your Finder Portal code', 'Your code is ' + code + '. It works for 15 minutes. If you did not ask for it, ignore this email.'); } catch (e) { } };
  if (DEFER_) DEFER_.push(send); else send();
  return { ok: true };
}
function emailVerify_(c, body) {
  const f = findFinder_(c.id);
  if (!f || !f['Email Code']) return { ok: false, error: 'invalid', message: 'Ask for a code first.' };
  if (!rateOk_(c.id, 'emailverify', 5, 900)) return TOO_FAST;
  const p = String(f['Email Code']).split(':');
  if (p.length !== 3 || !(parseInt(p[2], 10) > Date.now())) return { ok: false, error: 'invalid', message: 'That code ran out. Ask for a new one.' };
  if (!safeEq_(hashPw_(String(body.code || '').trim(), p[0]), p[1])) return { ok: false, error: 'invalid', message: 'That code is not right.' };
  setCell_(TAB.finders, f._row, 'Email Verified', 'yes'); setCell_(TAB.finders, f._row, 'Email Code', '');
  log_(c, '', f['Finder ID'], 'email_verified', '', '', '');
  return profile_(c);
}
function setPrefs_(c, body) {
  const f = findFinder_(c.id);
  if (typeof body.emailOn === 'boolean') setCell_(TAB.finders, f._row, 'Email On', body.emailOn ? 'yes' : 'no');
  if (typeof body.email === 'string') {
    const em = clean_(body.email, 120);
    if (em && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return { ok: false, error: 'invalid', message: 'That email address does not look right.' };
    if (em.toLowerCase() !== String(f['Email'] || '').toLowerCase()) {      // a new address must be proven again before anything is sent to it
      setCell_(TAB.finders, f._row, 'Email', em); setCell_(TAB.finders, f._row, 'Email Verified', ''); setCell_(TAB.finders, f._row, 'Email Code', '');
    }
  }
  if (typeof body.phone === 'string') {        // optional, any format; only saved once the Phone column exists (run setupTabs)
    const ph = clean_(body.phone, 30);
    if (ph !== String(f['Phone'] || '')) {
      if (ph && (!/^[+()\d\s.-]+$/.test(ph) || ph.replace(/\D/g, '').length < 7 || ph.replace(/\D/g, '').length > 15)) return { ok: false, error: 'invalid', message: 'That phone number does not look right.' };
      if (headOf_(TAB.finders).indexOf('Phone') < 0) return { ok: false, error: 'setup', message: 'Phone numbers are not switched on yet. Ask the admin to run setupTabs once.' };
      setCell_(TAB.finders, f._row, 'Phone', ph);
    }
  }
  return profile_(c);
}

/* ---------- admin actions ---------- */
function adminFinds_(body) {
  const st = clean_(body.status, 20);
  const every = readTab_(TAB.finds).rows;
  const all = every.filter(r => !st || (st === 'Bought' ? r['Purchased'] === 'yes' : r['Status'] === st)).sort((a, b) => (a['Submitted At'] < b['Submitted At'] ? 1 : -1)), rows = all.slice(0, LIST_CAP);
  const counts = {}; every.forEach(r => { counts[r['Status']] = (counts[r['Status']] || 0) + 1; });
  return { ok: true, counts: counts, allCount: every.length, bought: every.filter(r => r['Purchased'] === 'yes').length, more: all.length > LIST_CAP, total: all.length, finds: rows.map(r => { const o = publicFind_(r); o['Finder ID'] = r['Finder ID']; o['Finder Name'] = r['Finder Name']; o['Username'] = usernameOf_(r['Finder ID']); o['Reopened Count'] = r['Reopened Count']; ADMIN_ONLY_FIELDS.forEach(k => { o[k] = r[k] || ''; }); return o; }) };
}
function adminGetFind_(c, body) {
  const r = readTab_(TAB.finds).rows.find(x => x['Find ID'] === clean_(body.findId, 40));
  if (!r) return { ok: false, error: 'not-found' };
  const o = publicFind_(r); o['Finder ID'] = r['Finder ID']; o['Finder Name'] = r['Finder Name']; o['Username'] = usernameOf_(r['Finder ID']); o['Dup Key'] = r['Dup Key']; o['Reopened Count'] = r['Reopened Count']; ADMIN_ONLY_FIELDS.forEach(k => { o[k] = r[k] || ''; });
  return { ok: true, find: o, notes: notesFor_(r['Find ID'], true), history: historyFor_(r['Find ID'], true), review: reviewInfo_(c, r) };
}
// reason is OPTIONAL: you can reject (or accept) without giving one. Reopening a rejected link is logged.
function adminSetStatus_(c, body) {
  const r = readTab_(TAB.finds).rows.find(x => x['Find ID'] === clean_(body.findId, 40));
  if (!r) return { ok: false, error: 'not-found' };
  const to = clean_(body.status, 20);
  if (STATUSES.indexOf(to) < 0) return { ok: false, error: 'invalid', message: 'Status must be Pending, In negotiation, Accepted or Rejected.' };
  const from = r['Status'];
  if (from === to) return { ok: true, unchanged: true };
  if (r['Purchased'] === 'yes' && to !== 'Accepted') return { ok: false, error: 'invalid', message: 'This lead is marked as bought. Undo the purchase first.' };
  if (hasPay_(r) && to !== 'Accepted') return { ok: false, error: 'invalid', message: 'Pay is recorded for this lead. Remove it first.' };
  const reason = clean_(body.reason, 300);
  const undo = body.undo === true, reopen = !undo && from === 'Rejected' && to !== 'Rejected';
  if (to === 'Accepted' && body.force !== true && !undo) { const cl = clashFor_(r); if (cl) return { ok: false, error: 'clash', message: cl }; }
  if (to === 'Accepted' && body.force === true && clashFor_(r)) log_(c, r['Find ID'], r['Finder ID'], 'clash_override', '', 'accepted despite a clash', clean_(body.reason, 300));
  const upd = { 'Status': to, 'Rejection Reason': to === 'Rejected' ? reason : '' };
  // Negotiation pay: set ONCE, the first time a lead goes In negotiation, at today's rate. It is kept even if the lead is later passed or moved back.
  if (to === 'In negotiation' && !undo && !r['Neg Pay'] && headOf_(TAB.finds).indexOf('Neg Pay') >= 0) { const nc = opt_('neg_pay_cents'); if (nc > 0) { upd['Neg Pay'] = (nc / 100).toFixed(2); } }
  if (reopen) upd['Reopened Count'] = String((parseInt(r['Reopened Count'], 10) || 0) + 1);
  setCells_(TAB.finds, r._row, upd);
  log_(c, r['Find ID'], r['Finder ID'], undo ? 'status_undone' : (reopen ? 'reopened' : 'status_changed'), from, to, reason);
  if (upd['Neg Pay']) log_(c, r['Find ID'], r['Finder ID'], 'neg_pay_set', '', '$' + upd['Neg Pay'], 'In negotiation');
  calSync_(r, to);
  if (to !== 'Pending') notifyFinder_(r['Finder ID'], 'Lead update', 'One of your leads is now: ' + to + '. Open the portal.');
  if (!undo) statusReceipt_(r, to, reason);
  return { ok: true, status: to };
}
// Several leads at once (reject, in negotiation or back to pending). Accepting stays one at a time because each one is checked against your schedule.
function adminBulkStatus_(c, body) {
  const ids = (Array.isArray(body.findIds) ? body.findIds : []).map(x => clean_(x, 40)).filter(Boolean).slice(0, 50);
  const to = clean_(body.status, 20);
  if (!ids.length) return { ok: false, error: 'invalid', message: 'Pick at least one lead.' };
  if (['Rejected', 'In negotiation', 'Pending'].indexOf(to) < 0) return { ok: false, error: 'invalid', message: 'Bulk actions can reject, set in negotiation or set to pending. Accept leads one at a time.' };
  let done = 0, skipped = 0;
  ids.forEach(id => { const r = adminSetStatus_(c, { findId: id, status: to, reason: body.reason }); if (r.ok && !r.unchanged) done++; else skipped++; });
  return { ok: true, done: done, skipped: skipped };
}

// Negotiation pay: change the amount of one lead's negotiation pay (before it is paid), or mark it paid / unpaid. Everything is logged.
function adminNegPay_(c, body) {
  const r = readTab_(TAB.finds).rows.find(x => x['Find ID'] === clean_(body.findId, 40));
  if (!r) return { ok: false, error: 'not-found' };
  if (r['Neg Paid At']) return { ok: false, error: 'invalid', message: 'Already paid. Undo the payment first.' };
  if (negPartCents_(r) > 0) return { ok: false, error: 'invalid', message: 'Part of this pay was already sent. Undo the part payment first.' };
  const amt = money_(body.amount, 50);
  if (amt === null) return { ok: false, error: 'invalid', message: 'Enter the amount as a number (0 to 50).' };
  const to = Number(amt).toFixed(2);
  if (to === (r['Neg Pay'] ? Number(r['Neg Pay']).toFixed(2) : '')) return { ok: true, unchanged: true, negPay: to };
  // Pay that is already in Expenses (imported before it was paid) moves by the same difference.
  if (r['Neg Expense ID'] && !expAdjust_(r['Neg Expense ID'], cents_(to) - cents_(r['Neg Pay']))) return { ok: false, error: 'invalid', message: 'Could not update the matching row in Expenses, so nothing was changed.' };
  setCells_(TAB.finds, r._row, cents_(to) ? { 'Neg Pay': to } : { 'Neg Pay': to, 'Neg Expense ID': '' });
  log_(c, r['Find ID'], r['Finder ID'], 'neg_pay_adjusted', r['Neg Pay'] || '', '$' + to, clean_(body.reason, 200));
  return { ok: true, negPay: to };
}
function adminNegPaid_(c, body) {
  const ids = (Array.isArray(body.findIds) ? body.findIds : [body.findId]).map(x => clean_(x, 40)).filter(Boolean).slice(0, 100);
  const paid = body.paid !== false;
  let n = 0, total = 0;
  const paidFor = new Set(), book = expenseBook_('neg', body.sentOn);
  let note = '';
  ids.forEach(id => {
    const r = readTab_(TAB.finds).rows.find(x => x['Find ID'] === id);
    if (!r || !r['Neg Pay']) return;
    if (paid && r['Neg Paid At']) return;
    const part = negPartCents_(r), rest = cents_(r['Neg Pay']) - part;
    if (!paid && !r['Neg Paid At']) {
      // Undo a part payment of negotiation pay: back to fully owed. Pay that was imported into Expenses stays there (it was counted when earned).
      if (!(part > 0)) return;
      const back = { 'Neg Paid Amount': '' };
      if (r['Neg Expense ID'] && !isImported_(r['Neg Expense ID'])) { if (expAdjust_(r['Neg Expense ID'], -part)) back['Neg Expense ID'] = ''; else note = EXPENSE_STUCK; }
      setCells_(TAB.finds, r._row, back);
      log_(c, r['Find ID'], r['Finder ID'], 'neg_unpaid_part', '$' + (part / 100).toFixed(2), '', clean_(body.note, 200));
      n++; total += part / 100;
      return;
    }
    const set = { 'Neg Paid At': paid ? nowIso_() : '' };
    if (paid && part > 0) set['Neg Paid Amount'] = '';
    // Paying adds it to Expenses, unless it is already there (imported). Undoing takes back only what a payment added.
    if (paid && !r['Neg Expense ID']) { const x = book.add(r['Finder ID'], cents_(r['Neg Pay'])); if (x) set['Neg Expense ID'] = x; }
    else if (paid && part > 0 && rest > 0 && !isImported_(r['Neg Expense ID']) && !expAdjust_(r['Neg Expense ID'], rest)) note = EXPENSE_STUCK;
    if (!paid && r['Neg Expense ID'] && !isImported_(r['Neg Expense ID'])) {
      if (expAdjust_(r['Neg Expense ID'], -cents_(r['Neg Pay']))) set['Neg Expense ID'] = '';
      else note = EXPENSE_STUCK;
    }
    setCells_(TAB.finds, r._row, set);
    log_(c, r['Find ID'], r['Finder ID'], paid ? 'neg_paid' : 'neg_unpaid', '', '$' + r['Neg Pay'], clean_(body.note, 200));
    if (paid) paidFor.add(r['Finder ID']);
    n++; total += (paid ? rest : cents_(r['Neg Pay'])) / 100;
  });
  const exp = book.write(c);
  paidFor.forEach(payoutPaid_);
  return { ok: true, marked: n, total: Math.round(total * 100) / 100, expensed: exp.added, expenseNote: exp.note || note };
}
function negTotals_(rows) {
  const c = v => Math.round((parseFloat(v) || 0) * 100), mine = rows.filter(r => r['Neg Pay']);
  const earned = mine.reduce((a, r) => a + c(r['Neg Pay']), 0), paid = mine.reduce((a, r) => a + negPaidCents_(r), 0);
  return { count: mine.length, earned: earned / 100, paid: paid / 100, owing: (earned - paid) / 100, owingIds: mine.filter(r => !r['Neg Paid At']).map(r => r['Find ID']),
    items: mine.map(r => ({ findId: r['Find ID'], title: r['Model'] || ('Link from ' + r['Source Site']), amount: c(r['Neg Pay']) / 100, paidAt: r['Neg Paid At'] || '', part: negPartCents_(r) / 100, status: r['Status'], bought: r['Purchased'] === 'yes', date: String(r['Submitted At'] || '').slice(0, 10) })) };
}
function adminAddFinder_(c, body) {
  const name = clean_(body.name, 60);
  if (!name) return { ok: false, error: 'invalid', message: 'Enter a name or nickname.' };
  // A finder ID is never reused, even after a delete: their old leads and history stay in the sheet under that ID, and a new finder must not inherit them.
  const used = {};
  readTab_(TAB.finders).rows.forEach(r => { used[r['Finder ID']] = 1; });
  readTab_(TAB.finds).rows.forEach(r => { used[r['Finder ID']] = 1; });
  let id = 'FND-' + randCode_(4);
  for (let i = 0; used[id] && i < 50; i++) id = 'FND-' + randCode_(4);
  if (used[id]) return { ok: false, error: 'server', message: 'Could not make a free finder ID. Try again.' };
  const invite = randCode_(10);
  const salt = randCode_(16);
  appendObj_(TAB.finders, { 'Finder ID': id, 'Name': name, 'Password Hash': 'INVITE:' + hashPw_(invite, salt), 'Salt': salt, 'Active': 'yes', 'Created At': nowIso_(), 'Consent Given': 'no', 'Push On': 'no', 'Email On': 'no', 'Failed Attempts': '0', 'Row ID': id, 'Invite Code': invite });
  log_(c, '', id, 'finder_created', '', name, '');
  return { ok: true, finderId: id, name: name, inviteCode: invite };        // kept readable for you until it is used, then erased
}
function adminResetFinder_(c, body) {
  const f = findFinder_(body.finderId);
  if (!f) return { ok: false, error: 'not-found' };
  const invite = randCode_(10), salt = randCode_(16);
  setCells_(TAB.finders, f._row, { 'Salt': salt, 'Password Hash': 'INVITE:' + hashPw_(invite, salt), 'Failed Attempts': '0', 'Locked Until': '', 'Invite Code': invite, 'Password Changed At': '' });
  endSessionsOf_(f['Finder ID']);
  log_(c, '', f['Finder ID'], 'finder_reset', '', 'new invite issued', '');
  return { ok: true, finderId: f['Finder ID'], inviteCode: invite };
}
function adminSetActive_(c, body) {
  const f = findFinder_(body.finderId);
  if (!f) return { ok: false, error: 'not-found' };
  const to = body.active === true ? 'yes' : 'no';
  setCell_(TAB.finders, f._row, 'Active', to);
  if (to === 'no') endSessionsOf_(f['Finder ID']);
  log_(c, '', f['Finder ID'], 'finder_active', f['Active'], to, '');
  return { ok: true, active: to };
}
// Leads that were bought but not yet paid out. A finder with any of these cannot be deleted, so no money owed can ever lose its owner.
function unpaidCount_(finderId, finds) { return finds.filter(r => r['Finder ID'] === finderId && hasPay_(r) && !r['Paid At']).length; }
// Deletes ONE deactivated finder (their account row and picture). Their leads, notes, comments and the whole history are kept, so everything stays provable.
function adminDeleteFinder_(c, body) {
  const id = clean_(body.finderId, 40);
  const f = readTab_(TAB.finders).rows.find(r => r['Finder ID'] === id);       // exact Finder ID only, never a username
  if (!f) return { ok: false, error: 'not-found', message: 'That finder was not found. It may already be deleted.' };
  if (f['Active'] !== 'no') return { ok: false, error: 'invalid', message: 'Deactivate this finder first. Only deactivated finders can be deleted.' };
  if (body.confirm !== true) return { ok: false, error: 'invalid', message: 'Delete was not confirmed.' };
  const finds = readTab_(TAB.finds).rows, owed = unpaidCount_(f['Finder ID'], finds);
  if (owed) return { ok: false, error: 'invalid', message: f['Name'] + ' has ' + owed + ' bought lead' + (owed === 1 ? '' : 's') + ' not paid out yet. Mark them paid first, then delete.' };
  const leads = finds.filter(r => r['Finder ID'] === f['Finder ID']).length;
  endSessionsOf_(f['Finder ID']);
  const av = avatarRow_(f['Finder ID']);
  if (av) deleteRow_(TAB.avatars, av._row);
  deleteRow_(TAB.finders, f._row);
  log_(c, '', f['Finder ID'], 'finder_deleted', f['Name'], '', leads + ' lead' + (leads === 1 ? '' : 's') + ' and all history kept');
  return { ok: true, finderId: f['Finder ID'], name: f['Name'], leads: leads };
}
function adminFinders_() {
  const finds = readTab_(TAB.finds).rows;
  const values = points_();
  return { ok: true, finders: readTab_(TAB.finders).rows.map(f => ({
    gameOff: f['Game Off'] === 'yes', points: pointsFor_(f, finds.filter(r => r['Finder ID'] === f['Finder ID']), values),
    inviteCode: String(f['Password Hash']).indexOf('INVITE:') === 0 ? f['Invite Code'] || '' : '',      // admin only; empty once used
    finderId: f['Finder ID'], name: f['Name'], username: f['Username'] || '', active: f['Active'], activated: String(f['Password Hash']).indexOf('INVITE:') !== 0 && f['Password Hash'] !== '',
    consentGiven: f['Consent Given'], consentAt: f['Consent At'], lastLogin: f['Last Login'], lockedUntil: f['Locked Until'],
    // Profile details for the admin's expandable view. Never the password hash, salt, invite hash or the email code.
    email: f['Email'] || '', emailVerified: f['Email Verified'] === 'yes' && !!f['Email'], emailOn: f['Email On'] === 'yes', phone: f['Phone'] || '',
    createdAt: f['Created At'] || '', usernameChangedAt: f['Username Changed At'] || '', passwordChangedAt: f['Password Changed At'] || '',
    leads: finds.filter(r => r['Finder ID'] === f['Finder ID']).length, unpaid: unpaidCount_(f['Finder ID'], finds)
  })) };
}

/* ---------- entry point ---------- */
function doGet() { return json({ ok: true, service: 'finder-portal' }); }      // reveals nothing


/* ---------- seller memory: who has been met before, how it went, and a block list ---------- */
// One key per seller: the last 10 digits of a phone number, or the lower-cased email. Seller name alone is never used (too many "John"s).
function sellerKey_(contact) {
  const t = String(contact || '').trim();
  if (!t) return '';
  if (t.indexOf('@') > 0) return t.toLowerCase().slice(0, 120);
  const d = t.replace(/\D/g, '');
  return d.length >= 7 ? d.slice(-10) : '';
}
function sellerHistory_(key, excludeId) {
  if (!key) return [];
  return readTab_(TAB.finds).rows.filter(r => r['Find ID'] !== excludeId && sellerKey_(r['Phone Number / Email']) === key)
    .sort((a, b) => (a['Submitted At'] < b['Submitted At'] ? 1 : -1))
    .map(r => ({ findId: r['Find ID'], at: r['Submitted At'], title: r['Model'] || r['Source Site'], status: r['Status'], outcome: r['Meetup Outcome'], bought: r['Purchased'] === 'yes', price: r['Purchase Price'], finder: r['Finder Name'], reason: r['Rejection Reason'] }));
}
function blockedRow_(key) { return key ? readTab_(TAB.sellers).rows.find(r => r['Seller Key'] === key && r['Blocked'] === 'yes') : null; }
function adminSeller_(body) {
  const r = findRow_(body.findId);
  if (!r) return { ok: false, error: 'not-found' };
  const key = sellerKey_(r['Phone Number / Email']), hist = sellerHistory_(key, r['Find ID']), b = blockedRow_(key);
  const sum = { leads: hist.length, bought: hist.filter(x => x.bought).length, noShows: hist.filter(x => x.outcome === 'Seller no-show').length, cancelled: hist.filter(x => x.outcome === 'Seller cancelled').length, rejected: hist.filter(x => x.status === 'Rejected').length };
  return { ok: true, hasContact: !!key, history: hist.slice(0, 10), summary: sum, blocked: !!b, note: b ? b['Note'] : '' };
}
function adminBlockSeller_(c, body) {
  const r = findRow_(body.findId);
  if (!r) return { ok: false, error: 'not-found' };
  const key = sellerKey_(r['Phone Number / Email']);
  if (!key) return { ok: false, error: 'invalid', message: 'This lead has no phone number or email to block.' };
  const note = clean_(body.note, 200), old = readTab_(TAB.sellers).rows.find(x => x['Seller Key'] === key);
  if (old) setCells_(TAB.sellers, old._row, { 'Blocked': 'yes', 'Note': note || old['Note'], 'Seller Name': r['Bought From'] || old['Seller Name'] });
  else { const id = newId_('S'); appendObj_(TAB.sellers, { 'Seller Key': key, 'Seller Name': r['Bought From'], 'Contact': r['Phone Number / Email'], 'Note': note, 'Blocked': 'yes', 'Added At': nowIso_(), 'Row ID': id }); }
  log_(c, r['Find ID'], r['Finder ID'], 'seller_blocked', '', key.indexOf('@') > 0 ? 'email' : 'phone ending ' + key.slice(-4), note);
  return { ok: true };
}
function adminUnblockSeller_(c, body) {
  const key = clean_(body.sellerKey, 120) || (findRow_(body.findId) ? sellerKey_(findRow_(body.findId)['Phone Number / Email']) : '');
  const old = key ? readTab_(TAB.sellers).rows.find(x => x['Seller Key'] === key && x['Blocked'] === 'yes') : null;
  if (!old) return { ok: false, error: 'not-found' };
  setCells_(TAB.sellers, old._row, { 'Blocked': 'no' });
  log_(c, '', '', 'seller_unblocked', '', key.indexOf('@') > 0 ? 'email' : 'phone ending ' + key.slice(-4), '');
  return { ok: true };
}
function adminBlocked_() {
  return { ok: true, sellers: readTab_(TAB.sellers).rows.filter(r => r['Blocked'] === 'yes').map(r => ({ key: r['Seller Key'], name: r['Seller Name'], contact: r['Contact'], note: r['Note'], at: r['Added At'] })) };
}

/* ---------- insights: how leads move, why they are rejected, how fast you answer ---------- */
function adminInsights_(body) {
  const days = Math.max(0, Math.min(parseInt(body.days, 10) || 0, 3650)), since = days ? Date.now() - days * 86400000 : 0;
  const rows = readTab_(TAB.finds).rows.filter(r => !(Date.parse(r['Submitted At']) < since));
  const first = {};
  readCols_(TAB.history, ['Action', 'Find ID', 'Actor Role', 'Timestamp']).forEach(h => { if ((h['Action'] === 'status_changed' || h['Action'] === 'reopened') && h['Find ID'] && !first[h['Find ID']] && h['Actor Role'] === 'admin') first[h['Find ID']] = Date.parse(h['Timestamp']); });
  const waits = rows.map(r => first[r['Find ID']] && Date.parse(r['Submitted At']) ? (first[r['Find ID']] - Date.parse(r['Submitted At'])) / 3600000 : null).filter(x => x !== null && x >= 0).sort((a, b) => a - b);
  const median = waits.length ? Math.round(waits[Math.floor(waits.length / 2)] * 10) / 10 : null;
  const cnt = f => rows.filter(f).length;
  const funnel = { sent: rows.length, answered: cnt(r => r['Status'] !== 'Pending'), accepted: cnt(r => r['Status'] === 'Accepted' || r['Purchased'] === 'yes'), bought: cnt(r => r['Purchased'] === 'yes'), paid: cnt(r => !!r['Paid At']) };
  const reasons = {};
  rows.filter(r => r['Status'] === 'Rejected').forEach(r => { const k = (r['Rejection Reason'] || '').replace(/^Expired.*/, 'Expired (no answer)').trim() || 'No reason given'; reasons[k] = (reasons[k] || 0) + 1; });
  const reasonList = Object.keys(reasons).map(k => ({ reason: k, n: reasons[k] })).sort((a, b) => b.n - a.n).slice(0, 8);
  const group = keyf => { const g = {}; rows.forEach(r => { const k = keyf(r) || 'Other'; g[k] = g[k] || { name: k, sent: 0, accepted: 0, bought: 0 }; g[k].sent++; if (r['Status'] === 'Accepted' || r['Purchased'] === 'yes') g[k].accepted++; if (r['Purchased'] === 'yes') g[k].bought++; }); return Object.keys(g).map(k => g[k]).sort((a, b) => b.sent - a.sent).slice(0, 8); };
  const outcomes = {}; rows.forEach(r => { if (r['Meetup Outcome']) outcomes[r['Meetup Outcome']] = (outcomes[r['Meetup Outcome']] || 0) + 1; });
  return { ok: true, days: days, funnel: funnel, medianHoursToAnswer: median, reasons: reasonList, byType: group(r => r['Listing Type']), bySite: group(r => r['Source Site']), outcomes: outcomes };
}

/* ---------- phase 2: purchases, pay, rates, scoreboard ---------- */
function tierKey_(label) { return Object.keys(LISTING_TYPES).filter(k => LISTING_TYPES[k] === label)[0] || 'sent'; }
function rateTable_() { return readTab_(TAB.rates).rows; }
function rateFor_(key, atIso) {
  // The newest rate that was already in effect at that moment. Past purchases keep the pay they were given.
  let best = null;
  rateTable_().forEach(r => {
    if (r['Tier'] !== key || !(r['Effective From'] <= atIso)) return;
    if (!best || r['Effective From'] >= best['Effective From']) best = r;
  });
  return best ? parseFloat(best['Amount CAD']) : DEFAULT_RATES[key];
}
function money_(v, max) {
  const t = clean_(v, 20).replace(/[$,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(t) || parseFloat(t) > max) return null;
  return String(parseFloat(t));
}
function findRow_(id) { return readTab_(TAB.finds).rows.find(x => x['Find ID'] === clean_(id, 40)); }
function adminMarkPurchased_(c, body) {
  const r = findRow_(body.findId);
  if (!r) return { ok: false, error: 'not-found' };
  if (r['Status'] !== 'Accepted') return { ok: false, error: 'invalid', message: 'Only an Accepted lead can be marked as bought.' };
  if (r['Purchased'] === 'yes') return { ok: false, error: 'invalid', message: 'Already marked as bought.' };
  const date = clean_(body.date, 10) || nowIso_().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, error: 'invalid', message: 'Enter the purchase date as YYYY-MM-DD.' };
  let finalPrice = '';
  if (clean_(body.finalPrice, 20)) { finalPrice = money_(body.finalPrice, 100000); if (finalPrice === null) return { ok: false, error: 'invalid', message: 'Enter the price you paid as a number.' }; }
  let override = '';
  if (clean_(body.overrideAmount, 20)) { override = money_(body.overrideAmount, 1000); if (override === null) return { ok: false, error: 'invalid', message: 'Enter the pay override as a number (0 to 1000).' }; }
  if (hasPay_(r)) {
    const set = { 'Purchased': 'yes', 'Purchase Date': date, 'Final Buy Price': finalPrice };
    // The fee now belongs in the device's cost, so it comes back out of Expenses (otherwise it would count twice).
    let moved = 0, note = '';
    // A lead you only part paid has only that part in Expenses, so only that part comes back out (taking more could shrink another lead's money in the same row).
    if (r['Pay Expense ID']) {
      const inThere = feePartCents_(r) > 0 ? feePartCents_(r) : cents_(r['Pay Amount']);
      if (expAdjust_(r['Pay Expense ID'], -inThere)) { set['Pay Expense ID'] = ''; moved = inThere / 100; }
      else note = EXPENSE_STUCK;
    }
    setCells_(TAB.finds, r._row, set);
    log_(c, r['Find ID'], r['Finder ID'], 'purchased', '', '$' + r['Pay Amount'] + ' (recorded when accepted)', moved ? 'taken out of Expenses; counts in the device cost' : '');
    receipt_(r['Finder ID'], 'bought', 'The device was bought', [['Lead', leadTitle_(r)], ['Pay owed', cad_(r['Pay Amount'])]], 'Your pay for this lead is on your balance.', r['Find ID']);
    return { ok: true, pay: parseFloat(r['Pay Amount']) || 0, tier: r['Pay Tier'], outOfExpenses: moved, expenseNote: note };
  }
  // An optional tier (used when you confirm a matched purchase) wins over the lead's own listing type. Anything unknown is ignored.
  const key = LISTING_TYPES[clean_(body.tier, 20)] ? clean_(body.tier, 20) : tierKey_(r['Listing Type']);
  const auto = rateFor_(key, nowIso_());
  const pay = override !== '' ? parseFloat(override) : auto;
  const reason = clean_(body.reason, 300);
  setCells_(TAB.finds, r._row, { 'Purchased': 'yes', 'Purchase Date': date, 'Final Buy Price': finalPrice, 'Pay Tier': key, 'Pay Override CAD': override, 'Pay Amount': String(pay) });
  log_(c, r['Find ID'], r['Finder ID'], 'purchased', '', '$' + pay + ' earned (' + (override !== '' ? 'override' : LISTING_TYPES[key]) + ')', override !== '' ? 'standard pay was $' + auto + (reason ? '; ' + reason : '') : reason);
  if (finalPrice !== '') log_(c, r['Find ID'], r['Finder ID'], 'buy_price_recorded', '', '$' + finalPrice, '');
  receipt_(r['Finder ID'], 'bought', 'The device was bought', [['Lead', leadTitle_(r)], ['Pay owed', cad_(pay)]], 'Your pay for this lead is on your balance.', r['Find ID']);
  return { ok: true, pay: pay, tier: key };
}
/* ---------- pay on accept: you may pay a scout for an accepted link before (or without) buying the device ---------- */
const hasPay_ = r => r['Purchased'] === 'yes' || String(r['Pay Amount'] || '') !== '';
/* ---------- part payments: money already sent on a lead ----------
   Fully paid (Paid At / Neg Paid At filled in) means the whole amount is paid, exactly as before. A lead you have only part paid has no Paid At yet:
   the dollars sent so far sit in "Paid Amount" (finder fee) or "Neg Paid Amount" (negotiation pay), and the rest is still owed. Blank means nothing part paid. */
const feePaidCents_ = r => r['Paid At'] ? cents_(r['Pay Amount']) : Math.min(cents_(r['Paid Amount']), cents_(r['Pay Amount']));
const negPaidCents_ = r => r['Neg Paid At'] ? cents_(r['Neg Pay']) : Math.min(cents_(r['Neg Paid Amount']), cents_(r['Neg Pay']));
const feePartCents_ = r => r['Paid At'] ? 0 : feePaidCents_(r);
const negPartCents_ = r => r['Neg Paid At'] ? 0 : negPaidCents_(r);
// Everything sent to one finder so far, part payments included (cents).
function paidTotalCents_(mine) { return mine.reduce((a, r) => a + (hasPay_(r) ? feePaidCents_(r) : 0) + (r['Neg Pay'] ? negPaidCents_(r) : 0), 0); }
function adminPayAccepted_(c, body) {
  const r = findRow_(body.findId);
  if (!r) return { ok: false, error: 'not-found' };
  if (r['Status'] !== 'Accepted') return { ok: false, error: 'invalid', message: 'Accept the lead first.' };
  if (hasPay_(r)) return { ok: false, error: 'invalid', message: 'Pay is already recorded for this lead.' };
  let override = '';
  if (clean_(body.amount, 20)) { override = money_(body.amount, 1000); if (override === null) return { ok: false, error: 'invalid', message: 'Enter the pay as a number (0 to 1000).' }; }
  const key = tierKey_(r['Listing Type']), pay = override !== '' ? parseFloat(override) : rateFor_(key, nowIso_()), paid = body.paid === true;
  const set = { 'Pay Tier': key, 'Pay Override CAD': override, 'Pay Amount': String(pay), 'Paid At': paid ? nowIso_() : '', 'Pay Ref': paid ? clean_(body.ref, 60) : '' };
  const book = expenseBook_('pay', body.sentOn);
  if (paid) { const x = book.add(r['Finder ID'], cents_(pay)); if (x) set['Pay Expense ID'] = x; }
  setCells_(TAB.finds, r._row, set);
  log_(c, r['Find ID'], r['Finder ID'], paid ? 'paid' : 'pay_added', '', '$' + pay, 'paid for an accepted link');
  const exp = book.write(c);
  if (paid) { const f = findFinder_(r['Finder ID']); if (!f || !f['Payout Req At']) notifyFinder_(r['Finder ID'], 'You got paid', 'A lead you found was marked paid. Open the portal to see your earnings.'); else payoutPaid_(r['Finder ID']); }
  return { ok: true, pay: pay, expensed: exp.added, expenseNote: exp.note };
}
// Take back pay recorded on accept, while it is still unpaid and the device has not been bought.
function adminPayRemove_(c, body) {
  const r = findRow_(body.findId);
  if (!r || r['Purchased'] === 'yes' || !hasPay_(r)) return { ok: false, error: 'not-found' };
  if (r['Paid At']) return { ok: false, error: 'invalid', message: 'Already paid. Undo the payment first.' };
  if (feePartCents_(r) > 0) return { ok: false, error: 'invalid', message: 'Part of this pay was already sent. Undo the part payment first.' };
  setCells_(TAB.finds, r._row, { 'Pay Tier': '', 'Pay Override CAD': '', 'Pay Amount': '' });
  log_(c, r['Find ID'], r['Finder ID'], 'pay_removed', '$' + r['Pay Amount'], '', '');
  return { ok: true };
}
/* ---------- accept and pay one lead, from the link lookup ---------- */
// What is still owed on this one lead once it is accepted: its finder fee (today's rate if none is recorded yet) plus any negotiation pay.
function payQuote_(r) {
  const fee = r['Status'] === 'Rejected' ? 0 : (hasPay_(r) ? cents_(r['Pay Amount']) - feePaidCents_(r) : cents_(rateFor_(tierKey_(r['Listing Type']), nowIso_())));
  const neg = r['Status'] !== 'Rejected' && r['Neg Pay'] ? cents_(r['Neg Pay']) - negPaidCents_(r) : 0;
  const f = findFinder_(r['Finder ID']);
  return { fee: fee / 100, neg: neg / 100, total: (fee + neg) / 100, name: f ? f['Name'] : r['Finder Name'], email: f ? f['Payout Req Email'] || f['Email'] || '' : '' };
}
// One step: accept the lead, then either record the e-Transfer you just sent for THIS lead (with the usual receipt the scout confirms) or leave it on their balance.
// Everything that can be refused is checked before anything is changed. Nothing here sends money.
function adminAcceptPay_(c, body) {
  const r = findRow_(body.findId);
  if (!r) return { ok: false, error: 'not-found' };
  const fid = r['Finder ID'], id = r['Find ID'], later = body.later === true;
  if (!findFinder_(fid)) return { ok: false, error: 'not-found', message: 'That scout no longer has an account.' };
  if (!later) {
    if (!paysReady_()) return PAYS_SETUP;
    const key = clean_(body.payId, 40).replace(/[^A-Za-z0-9]/g, '');
    if (key) { const had = payLight_().find(x => x['Key'] === key && x['Finder ID'] === fid); if (had) return { ok: true, already: true, paymentId: had['Payment ID'] }; }
  }
  if (r['Status'] === 'Rejected') return { ok: false, error: 'invalid', message: 'This lead was rejected. Open it and reopen it first.' };
  const q = payQuote_(r);
  if (!(q.total > 0)) return { ok: false, error: 'invalid', message: 'Nothing is owed on this lead.' };
  if (!later) {
    if (cents_(body.total) !== cents_(q.total)) return { ok: false, error: 'changed', message: 'What is owed on this lead changed. Close this and search the link again.' };
    if (body.proof) { const p = proofCheck_(body.proof, body.hash, body.fileTime, '', '', readClean_(body.read)); if (!p.ok) return p; }
  }
  if (r['Status'] !== 'Accepted') { const s = adminSetStatus_(c, { findId: id, status: 'Accepted', force: body.force === true }); if (!s.ok) return s; }
  if (!hasPay_(findRow_(id))) { const a = adminPayAccepted_(c, { findId: id, paid: false }); if (!a.ok) return a; }
  if (later) return { ok: true, later: true, total: q.total };
  return adminRecordPayment_(c, Object.assign({}, body, { finderId: fid, findId: id, amount: q.total.toFixed(2), owing: q.total.toFixed(2), replaces: '' }));
}
/* ---------- purchase matching: a Bought form with a listing link finds the finder lead for that same listing ---------- */
// Nothing is paid here. A match only flags the lead "awaiting"; you confirm it (and pick the pay category) on the Finders screen.
const MATCH_COLS = ['Match State', 'Match Info'];
function matchReady_() { const head = headOf_(TAB.finds); return MATCH_COLS.every(k => head.indexOf(k) >= 0); }
function matchInfo_(r) { try { const o = JSON.parse(r['Match Info'] || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
function adminPurchaseMatch_(c, body) {
  if (!matchReady_()) return { ok: false, error: 'needs-setup', message: 'Run setupTabs in the finder script once (it adds the two match columns).' };
  const p = parseListingX_(body.link);
  if (!p.ok) return { ok: true, matched: false };            // a link we cannot read simply matches nothing
  const keys = [p.key];
  if (p.key.indexOf('fbs:') === 0) { const real = resolveShareCached_(p.url); if (real) { const q = parseListingX_(real); if (q.ok) keys.push(q.key); } }
  // Expired leads count too: you may well buy something a finder sent days ago.
  const byKey = () => readTab_(TAB.finds).rows.find(r => keys.indexOf(r['Dup Key']) >= 0);
  let hit = byKey();
  // A lead saved under its share link is converted now, in case Facebook did not answer when it was sent.
  if (!hit && p.key.indexOf('fb:') === 0 && repairShareLinks_(12, keys)) hit = byKey();
  if (!hit) return p.key.indexOf('fb:') === 0 ? possibleMatch_(c, body, p) : { ok: true, matched: false };
  if (hit['Purchased'] === 'yes') return { ok: true, matched: false, already: true };
  const price = clean_(body.price, 20) ? money_(body.price, 100000) : '';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(clean_(body.date, 10)) ? clean_(body.date, 10) : nowIso_().slice(0, 10);
  const info = { device: clean_(body.device, 120), price: price === null ? '' : price, date: date, seller: clean_(body.seller, 80), was: hit['Status'], suggest: tierKey_(hit['Listing Type']), at: nowIso_() };
  if (hit['Match State'] === 'awaiting') return { ok: true, matched: true, findId: hit['Find ID'], again: true };
  setCells_(TAB.finds, hit._row, { 'Match State': 'awaiting', 'Match Info': JSON.stringify(info) });
  log_(c, hit['Find ID'], hit['Finder ID'], 'purchase_matched', hit['Status'], info.device + (info.price !== '' ? ' for $' + info.price : ''), 'matched by listing link; waiting for your confirmation');
  return { ok: true, matched: true, findId: hit['Find ID'], suggest: info.suggest };
}
// PREVENTION, second chance: leads still saved under a share link get their real listing key. Newest first, a few at a time.
// Stops early once one of the wanted keys turns up. Only the Dup Key changes; the link the finder sent is kept as it is.
function warmShareLinks_(limit) {
  const since = Date.now() - 30 * 86400000;
  readTab_(TAB.finds).rows.slice().reverse().filter(r => r['Purchased'] !== 'yes' && Date.parse(r['Submitted At']) >= since && unreadKey_(r['Dup Key']))
    .map(r => parseListingX_(r['Listing URL'])).filter(s => s.ok && s.key.indexOf('fbs:') === 0).slice(0, limit)
    .forEach(s => resolveShareCached_(s.url));
}
function repairShareLinks_(limit, want) {
  const rows = readTab_(TAB.finds).rows, since = Date.now() - 30 * 86400000;
  let tried = 0, fixed = 0;
  for (let i = rows.length - 1; i >= 0 && tried < limit; i--) {
    const r = rows[i];
    if (r['Purchased'] === 'yes' || Date.parse(r['Submitted At']) < since) continue;
    if (!unreadKey_(r['Dup Key'])) continue;
    const s = parseListingX_(r['Listing URL']);
    if (!s.ok || s.key.indexOf('fbs:') !== 0) continue;
    tried++;
    const real = resolveShareCached_(s.url), q = real ? parseListingX_(real) : null;
    if (!q || !q.ok) continue;
    setCells_(TAB.finds, r._row, { 'Dup Key': q.key });
    r['Dup Key'] = q.key; fixed++;
    if (want && want.indexOf(q.key) >= 0) break;
  }
  return fixed;
}
// BACKUP, only when no link matches: offer the leads that look like the same device. Nothing is accepted or paid until you pick one.
const VARIANTS = ['ultra', 'edge', 'plus', 'pro', 'max', 'xl', 'fe', 'flip', 'fold', 'mini', 'air', 'neo'];
function deviceWords_(s) {
  const t = String(s || '').toLowerCase().replace(/(\d)\+/g, '$1 plus ').replace(/sm-[a-z0-9]+/g, ' ').replace(/\d+\s*(gb|tb)\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  const w = t ? t.split(' ') : [];
  return { words: w, model: w.filter(x => /^([a-z]{1,3}\d{1,4}|\d{1,2})$/.test(x))[0] || '', variants: VARIANTS.filter(v => w.indexOf(v) >= 0).join(' ') };
}
function likeness_(device, price, seller, r, now) {
  const a = deviceWords_(device), b = deviceWords_(r['Model']);
  if (!a.words.length || !b.words.length || a.variants !== b.variants) return 0;
  const both = a.words.filter((x, i) => x.length > 1 && a.words.indexOf(x) === i && b.words.indexOf(x) >= 0).length;
  if (a.model ? b.words.indexOf(a.model) < 0 || !both : both < 2) return 0;
  let score = 10 + both;
  const paid = parseFloat(price), asked = parseFloat(r['Purchase Price'] || r['Asking Price']);
  if (paid > 0 && asked > 0) {
    const over = asked - paid;
    if (over < -50 || over > 250) return 0;                  // you do not pay far above the asking price, or haggle away more than this
    score += 8 - Math.min(8, Math.abs(over) / 25);
  }
  const who = String(seller || '').trim().toLowerCase(), them = String(r['Bought From'] || '').trim().toLowerCase();
  if (who && them && (who.indexOf(them) === 0 || them.indexOf(who) === 0)) score += 10;
  if (r['Status'] === 'In negotiation' || r['Status'] === 'Accepted') score += 6;
  if (r['Status'] === 'Rejected') score -= 6;
  return score - Math.min(10, (now - Date.parse(r['Submitted At'])) / 86400000 / 2);
}
// Only a lead still saved under a share link can be the same listing as a link that did not match. A lead with its own item link is provably another listing.
const unreadKey_ = k => /^(fbs:|url:facebook\.com\/share\/)/.test(k);
function possibleMatch_(c, body, p) {
  const none = { ok: true, matched: false };
  const device = clean_(body.device, 120);
  const price = clean_(body.price, 20) ? money_(body.price, 100000) : '';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(clean_(body.date, 10)) ? clean_(body.date, 10) : nowIso_().slice(0, 10);
  const pid = sha256_(p.key + '|' + date + '|' + device).slice(0, 12), rows = readTab_(TAB.finds).rows;
  if (rows.some(r => matchInfo_(r).pid === pid && r['Match State'])) return none;          // already offered or answered
  const now = Date.now();
  const top = rows.filter(r => r['Purchased'] !== 'yes' && unreadKey_(r['Dup Key']) && (r['Match State'] === '' || r['Match State'] === 'dismissed') && now - Date.parse(r['Submitted At']) < 30 * 86400000)
    .map(r => ({ r: r, s: likeness_(device, price, body.seller, r, now) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 3);
  top.forEach(x => {
    const info = { pid: pid, device: device, price: price === null ? '' : price, date: date, seller: clean_(body.seller, 80), was: x.r['Status'], suggest: tierKey_(x.r['Listing Type']), at: nowIso_() };
    setCells_(TAB.finds, x.r._row, { 'Match State': 'possible', 'Match Info': JSON.stringify(info) });
    log_(c, x.r['Find ID'], x.r['Finder ID'], 'purchase_maybe', x.r['Status'], device, 'link did not match; looks like the same device');
  });
  return { ok: true, matched: false, possible: top.length };
}
// Every other lead offered for the same purchase.
function siblings_(r) {
  const pid = matchInfo_(r).pid;
  return pid ? readTab_(TAB.finds).rows.filter(x => x['Find ID'] !== r['Find ID'] && x['Match State'] === 'possible' && matchInfo_(x).pid === pid) : [];
}
const isWaiting_ = r => r && (r['Match State'] === 'awaiting' || r['Match State'] === 'possible');
function adminMatches_() {
  if (!matchReady_()) return { ok: true, matches: [], rates: {} };
  const now = nowIso_(), rates = {}; Object.keys(LISTING_TYPES).forEach(k => { rates[k] = rateFor_(k, now); });
  const rows = readTab_(TAB.finds).rows.filter(r => isWaiting_(r));
  return { ok: true, rates: rates, types: LISTING_TYPES, matches: rows.map(r => { const i = matchInfo_(r); return { findId: r['Find ID'], possible: r['Match State'] === 'possible', group: i.pid || '', paidPay: hasPay_(r) ? parseFloat(r['Pay Amount']) || 0 : null, link: r['Listing URL'], asking: r['Asking Price'] || '', finderName: r['Finder Name'], model: r['Model'] || '', site: r['Source Site'], status: r['Status'], listingType: r['Listing Type'], submittedAt: r['Submitted At'], device: i.device || '', price: i.price === undefined ? '' : i.price, date: i.date || '', seller: i.seller || '', was: i.was || r['Status'], suggest: i.suggest || tierKey_(r['Listing Type']), at: i.at || '' }; }) };
}
// Confirm: the lead is accepted (a rejected one is reopened, and that is logged), marked as bought at your tier, and the match is closed.
function adminMatchConfirm_(c, body) {
  if (!matchReady_()) return { ok: false, error: 'needs-setup', message: 'Run setupTabs in the finder script once.' };
  const r = findRow_(body.findId);
  if (!isWaiting_(r)) return { ok: false, error: 'not-found', message: 'That match is not waiting any more.' };
  const info = matchInfo_(r), tier = LISTING_TYPES[clean_(body.tier, 20)] ? clean_(body.tier, 20) : (info.suggest || tierKey_(r['Listing Type']));
  const date = /^\d{4}-\d{2}-\d{2}$/.test(info.date || '') ? info.date : nowIso_().slice(0, 10);
  const from = r['Status'];
  if (from !== 'Accepted') {
    const a = adminSetStatus_(c, { findId: r['Find ID'], status: 'Accepted', force: true, reason: 'Purchase matched' });
    if (!a.ok) return a;
  }
  const m = adminMarkPurchased_(c, { findId: r['Find ID'], finalPrice: info.price === undefined || info.price === '' ? '' : String(info.price), date: date, tier: tier, reason: 'Matched purchase' });
  if (!m.ok) return m;
  siblings_(findRow_(r['Find ID'])).forEach(x => setCells_(TAB.finds, x._row, { 'Match State': '', 'Match Info': '' }));
  const fresh = findRow_(r['Find ID']);
  setCells_(TAB.finds, fresh._row, { 'Match State': 'confirmed' });
  log_(c, r['Find ID'], r['Finder ID'], 'match_confirmed', from, '$' + m.pay + ' (' + LISTING_TYPES[tier] + ')', from === 'Accepted' ? '' : 'was ' + from + ', moved to payout');
  return { ok: true, pay: m.pay, tier: tier, outOfExpenses: m.outOfExpenses || 0, expenseNote: m.expenseNote || '' };
}
function adminMatchDismiss_(c, body) {
  const r = findRow_(body.findId);
  if (!isWaiting_(r)) return { ok: false, error: 'not-found', message: 'That match is not waiting any more.' };
  // "None of these" closes every lead offered for that purchase.
  siblings_(r).forEach(x => setCells_(TAB.finds, x._row, { 'Match State': 'dismissed' }));
  setCells_(TAB.finds, r._row, { 'Match State': 'dismissed' });
  log_(c, r['Find ID'], r['Finder ID'], 'match_dismissed', '', '', 'you said the purchase is not from this finder');
  return { ok: true };
}
function adminUnpurchase_(c, body) {
  const r = findRow_(body.findId);
  if (!r) return { ok: false, error: 'not-found' };
  if (r['Purchased'] !== 'yes') return { ok: false, error: 'invalid', message: 'This lead is not marked as bought.' };
  if (r['Paid At']) return { ok: false, error: 'invalid', message: 'Already paid. Undo the payment first.' };
  if (feePartCents_(r) > 0) return { ok: false, error: 'invalid', message: 'Part of this pay was already sent. Undo the part payment first.' };
  const reason = clean_(body.reason, 300);
  setCells_(TAB.finds, r._row, { 'Purchased': '', 'Purchase Date': '', 'Final Buy Price': '', 'Pay Tier': '', 'Pay Override CAD': '', 'Pay Amount': '' });
  log_(c, r['Find ID'], r['Finder ID'], 'purchase_undone', '$' + r['Pay Amount'], '', reason);
  return { ok: true };
}
function adminMarkPaid_(c, body) {
  const ids = (Array.isArray(body.findIds) ? body.findIds : [body.findId]).map(x => clean_(x, 40)).filter(Boolean).slice(0, 200);
  const all = readTab_(TAB.finds).rows;
  let n = 0, total = 0, partNote = '';
  const paidFor = new Set(), book = expenseBook_('pay', body.sentOn);
  ids.forEach(id => {
    const r = all.find(x => x['Find ID'] === id);
    if (!r || !hasPay_(r) || r['Paid At']) return;
    const set = { 'Paid At': nowIso_(), 'Pay Ref': clean_(body.ref, 60) };
    // A lead you part paid earlier is finished here: only what is left counts, and the part already sent is cleared (Paid At now says all of it is paid).
    const part = feePartCents_(r), rest = cents_(r['Pay Amount']) - part;
    if (part > 0) set['Paid Amount'] = '';
    // A bought device's fee is already in that device's cost. Only pay for a lead you did not buy is an expense.
    if (r['Purchased'] !== 'yes' && !r['Pay Expense ID']) { const x = book.add(r['Finder ID'], cents_(r['Pay Amount'])); if (x) set['Pay Expense ID'] = x; }
    else if (r['Purchased'] !== 'yes' && part > 0 && rest > 0 && !expAdjust_(r['Pay Expense ID'], rest)) partNote = EXPENSE_STUCK;
    setCells_(TAB.finds, r._row, set);
    log_(c, r['Find ID'], r['Finder ID'], 'paid', '', '$' + r['Pay Amount'], clean_(body.note, 200) || (part > 0 ? 'finished after a part payment of $' + (part / 100).toFixed(2) : ''));
    n++; total += rest / 100;
    paidFor.add(r['Finder ID']);
    const f = findFinder_(r['Finder ID']);
    if (!f || !f['Payout Req At']) notifyFinder_(r['Finder ID'], 'You got paid', 'A lead you found was marked paid. Open the portal to see your earnings.');
  });
  const exp = book.write(c);
  paidFor.forEach(payoutPaid_);
  return { ok: true, marked: n, total: total, expensed: exp.added, expenseNote: exp.note || partNote };
}
function adminUnpaid_(c, body) {
  const r = findRow_(body.findId);
  if (r && !r['Paid At'] && feePartCents_(r) > 0) {
    // Undo a part payment: the lead goes back to fully owed. Only the part that was added to Expenses comes back out.
    const part = feePartCents_(r), set = { 'Paid Amount': '' };
    let note = '';
    if (r['Pay Expense ID']) { if (expAdjust_(r['Pay Expense ID'], -part)) set['Pay Expense ID'] = ''; else note = EXPENSE_STUCK; }
    setCells_(TAB.finds, r._row, set);
    log_(c, r['Find ID'], r['Finder ID'], 'unpaid_part', '$' + (part / 100).toFixed(2), '', clean_(body.reason, 300));
    return { ok: true, expenseNote: note };
  }
  if (!r || !r['Paid At']) return { ok: false, error: 'not-found' };
  const set = { 'Paid At': '', 'Pay Ref': '' };
  let note = '';
  if (r['Pay Expense ID']) { if (expAdjust_(r['Pay Expense ID'], -cents_(r['Pay Amount']))) set['Pay Expense ID'] = ''; else note = EXPENSE_STUCK; }
  setCells_(TAB.finds, r._row, set);
  log_(c, r['Find ID'], r['Finder ID'], 'unpaid', '$' + r['Pay Amount'], '', clean_(body.reason, 300));
  return { ok: true, expenseNote: note };
}
/* ---------- pay part of what a finder is owed ----------
   You send an amount; it goes to the oldest owed pieces first (a finder fee on a lead, or negotiation pay). A piece the money covers in full is marked paid exactly as "Pay balance" does it.
   The one piece the money runs out on is left part paid: the dollars sent so far go in "Paid Amount" / "Neg Paid Amount" and the rest stays owed.
   Expenses only gets the money actually sent (see the notes above each piece below), and every step is written to Finder History. */
function payQueue_(mine) {
  const q = [], day = v => String(v || '').slice(0, 10);
  mine.forEach(r => {
    if (hasPay_(r) && !r['Paid At']) { const part = feePartCents_(r), full = cents_(r['Pay Amount']); if (full - part > 0) q.push({ kind: 'fee', r: r, part: part, full: full, due: full - part, date: day(r['Purchase Date'] || r['Submitted At']) }); }
    if (r['Neg Pay'] && !r['Neg Paid At']) { const part = negPartCents_(r), full = cents_(r['Neg Pay']); if (full - part > 0) q.push({ kind: 'neg', r: r, part: part, full: full, due: full - part, date: day(r['Submitted At']) }); }
  });
  q.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.kind !== b.kind ? (a.kind === 'fee' ? -1 : 1) : (a.r['Find ID'] < b.r['Find ID'] ? -1 : 1)));
  return q;
}
// "exp" says how paying this piece touches Expenses, so the pop-up can show it before you confirm (the same rules adminPayPart_ follows below):
// "new" = nothing of it is in Expenses yet (what you send now is added; finishing it adds its whole pay), "topup" = part of it is already there (what you send now is added), "none" = nothing is added.
const queueView_ = q => q.map(p => {
  const r = p.r, neg = p.kind === 'neg', id = r[neg ? 'Neg Expense ID' : 'Pay Expense ID'], counts = neg || r['Purchased'] !== 'yes';
  return { findId: r['Find ID'], kind: p.kind, title: r['Model'] || ('Link from ' + r['Source Site']), due: p.due / 100, full: p.full / 100, part: p.part / 100, bought: r['Purchased'] === 'yes',
    exp: !counts ? 'none' : !id ? 'new' : (p.part > 0 && !(neg && isImported_(id))) ? 'topup' : 'none' };
});
function adminPayPart_(c, body) {
  const f = findFinder_(clean_(body.finderId, 40));
  if (!f) return { ok: false, error: 'not-found' };
  const amt = money_(body.amount, 5000), take = amt === null ? 0 : cents_(amt);
  if (!(take > 0)) return { ok: false, error: 'invalid', message: 'Enter the amount as a number (0.01 to 5000).' };
  const fid = f['Finder ID'], payId = clean_(body.payId, 40).replace(/[^A-Za-z0-9]/g, ''), ref = clean_(body.ref, 60);
  // The same payment sent twice (a double tap, or a resend after a dropped connection) is recorded once.
  if (payId && readTab_(TAB.history).rows.some(h => h['Action'] === 'paid_part_total' && h['Finder ID'] === fid && String(h['Reason']).indexOf('id ' + payId) === 0)) return { ok: true, already: true };
  const mine = readTab_(TAB.finds).rows.filter(r => r['Finder ID'] === fid), every = payQueue_(mine), allOwed = every.reduce((a, p) => a + p.due, 0);
  // Normally the money goes to the oldest owed pieces first. With a findId it goes only to that lead.
  const only = clean_(body.findId, 40), queue = only ? every.filter(p => p.r['Find ID'] === only) : every, owed = queue.reduce((a, p) => a + p.due, 0);
  // The screen you are looking at can be a little old: if what they owe has changed since, nothing is paid.
  if (body.owing !== undefined && cents_(body.owing) !== owed) return { ok: false, error: 'changed', message: 'What they are owed changed since this screen loaded. Close this and open it again.' };
  if (!(owed > 0)) return { ok: false, error: 'invalid', message: 'They are not owed anything right now.' };
  if (take > owed) return { ok: false, error: 'invalid', message: 'They are owed $' + (owed / 100).toFixed(2) + ', so you cannot send more than that.' };
  // A request made before part payments existed does not remember its amount: remember it now, so a part payment can leave it open.
  if (f['Payout Req At'] && !(cents_(f['Payout Req Amount']) > 0)) setCells_(TAB.finders, f._row, { 'Payout Req Amount': (allOwed / 100).toFixed(2), 'Payout Req Base': (paidTotalCents_(mine) / 100).toFixed(2) });
  const feeBook = expenseBook_('pay', body.sentOn), negBook = expenseBook_('neg', body.sentOn), covered = [], recs = [];
  let left = take, note = '';
  queue.forEach(p => {
    if (left <= 0) return;
    const r = p.r, give = Math.min(left, p.due), done = give >= p.due, neg = p.kind === 'neg', set = {};
    left -= give;
    const paidAt = neg ? 'Neg Paid At' : 'Paid At', partCol = neg ? 'Neg Paid Amount' : 'Paid Amount', idCol = neg ? 'Neg Expense ID' : 'Pay Expense ID', book = neg ? negBook : feeBook;
    if (done) { set[paidAt] = nowIso_(); if (!neg) set['Pay Ref'] = ref; if (p.part > 0) set[partCol] = ''; }
    else set[partCol] = ((p.part + give) / 100).toFixed(2);
    // Expenses: negotiation pay always counts. A finder fee counts unless you bought the device (it is already in that device's cost).
    // Money already in Expenses for this lead (an earlier part payment, or pay imported earlier) is never added a second time.
    let exAdded = 0, exNew = false;
    if (neg || r['Purchased'] !== 'yes') {
      if (!r[idCol]) { const x = book.add(fid, done ? p.full : give); if (x) { set[idCol] = x; exAdded = done ? p.full : give; exNew = true; } }
      else if (p.part > 0 && !(neg && isImported_(r[idCol]))) { if (expAdjust_(r[idCol], give)) exAdded = give; else note = EXPENSE_STUCK; }
    }
    setCells_(TAB.finds, r._row, set);
    log_(c, r['Find ID'], fid, done ? (neg ? 'neg_paid' : 'paid') : (neg ? 'neg_paid_part' : 'paid_part'), '', '$' + (give / 100).toFixed(2),
      (done ? 'finished' : 'part payment') + ' (' + (p.part > 0 || !done ? '$' + ((p.part + give) / 100).toFixed(2) + ' of $' + (p.full / 100).toFixed(2) : 'all of it') + ')' + (ref ? ', ref ' + ref : ''));
    covered.push({ findId: r['Find ID'], kind: p.kind, title: r['Model'] || ('Link from ' + r['Source Site']), paid: give / 100, done: done, left: (p.due - give) / 100 });
    // What this payment changed on the lead, so a disputed payment can be put back exactly (see the payment receipts below).
    recs.push({ f: r['Find ID'], k: p.kind, g: give, pb: p.part, d: done, at: done ? set[paidAt] : '', x: exAdded, xn: exNew, t: r['Model'] || ('Link from ' + r['Source Site']) });
  });
  const a = feeBook.write(c), b = negBook.write(c);
  log_(c, '', fid, 'paid_part_total', '', '$' + (take / 100).toFixed(2), 'id ' + (payId || '-') + (ref ? ', ref ' + ref : '') + ', still owed $' + ((allOwed - take) / 100).toFixed(2));
  // The scout is told once. A request that is now fully sent closes with its usual "sent" email; one still open gets a "part sent" email; with no request they get the usual alert.
  const fresh = findFinder_(fid), hadRequest = !!(fresh && fresh['Payout Req At']);
  let request = null;
  if (!hadRequest) notifyFinder_(fid, 'You got paid', 'Part of what you are owed was sent. Open the portal to see your earnings.');
  else if (!payoutPaid_(fid)) {
    request = openRequest_(findFinder_(fid), readTab_(TAB.finds).rows.filter(r => r['Finder ID'] === fid));
    if (request) payMail_(request.email, 'Part of your payout has been sent', 'Hi ' + f['Name'] + ',\n\nWe sent $' + (take / 100).toFixed(2) + ' of your payout request by e-Transfer to this email address. The other $' + request.amount.toFixed(2) + ' is still coming.\n\nPlease open the portal, check your bank, and confirm this part arrived with a screenshot of the deposit.' + portalLine_() + '\n\nThank you for scouting.');
  }
  return { ok: true, paid: take / 100, covered: covered, owing: (allOwed - take) / 100, expensed: a.added + b.added, expenseNote: a.note || b.note || note, request: request, _recs: recs, _hadRequest: hadRequest };
}
/* ---------- payment receipts: proof that a payment was sent, and that the scout got it ----------
   Every payment you record (Pay balance or Pay part) also gets a receipt here: amount, e-Transfer reference, the leads it covered and, if you add it, your bank screenshot.
   The scout is asked to confirm with a screenshot of the deposit. A scout who says it did not arrive opens a dispute: the leads go back to owed (never "paid") until you resolve it.
   Nothing is ever deleted. A receipt's record code is built from its own details and the receipt before it, so an edited receipt can be spotted ("Verify records").
   Screenshots are shrunk in the browser to fit one cell (limit 50,000 characters). Duplicate screenshots are refused: the same file (exact fingerprint) is always refused, a near copy only when its details match too. */
const PAYS_SETUP = { ok: false, error: 'setup', message: 'Payment receipts are not switched on yet. Run setupTabs in the finder script.' };
const PAY_REASONS = { not_yet: 'Not in my bank yet', amount: 'Wrong amount', email: 'Sent to the wrong email', security: 'Asked for a security answer', other: 'Something else' };
const PAY_IMG_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/]+={0,2}$/;
function paysReady_() {
  try { return headOf_(TAB.payments).indexOf('Confirm Code') >= 0 && headOf_(TAB.payMsgs).indexOf('Message') >= 0; }
  catch (e) { if (/missing tab/.test(String(e.message || e))) return false; throw e; }
}
// Reads every receipt WITHOUT its pictures: one read of the columns up to Row ID (the pictures and the lead list sit at the far right and are only read for one receipt at a time).
function payLight_() {
  const s = tab_(TAB.payments), last = s.getLastRow();
  if (last < 2) return [];
  const head = headOf_(TAB.payments), n = Math.max(head.indexOf('Row ID'), head.indexOf('Covers')) + 1;
  if (head.indexOf('Row ID') < 0) throw new Error('missing column: Row ID');
  const v = s.getRange(2, 1, last - 1, n).getValues(), rows = [];
  for (let i = 0; i < v.length; i++) {
    if (v[i].every(x => x === '' || x === null)) continue;
    const o = { _row: i + 2 };
    for (let j = 0; j < n; j++) o[head[j]] = str_(v[i][j]);
    rows.push(o);
  }
  return rows;
}
// One whole receipt, pictures included.
function payRowById_(id) {
  const light = payLight_().find(r => r['Payment ID'] === id);
  if (!light) return null;
  const head = headOf_(TAB.payments), v = tab_(TAB.payments).getRange(light._row, 1, 1, head.length).getValues()[0], o = { _row: light._row };
  head.forEach((h, j) => { o[h] = str_(v[j]); });
  return o;
}
function jsonOr_(v, d) { try { const o = JSON.parse(v); return o === null || o === undefined ? d : o; } catch (e) { return d; } }
function hamming_(a, b) {
  if (!a || !b || a.length !== b.length) return 999;
  let n = 0;
  for (let i = 0; i < a.length; i++) { let x = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (x) { n += x & 1; x >>= 1; } }
  return n;
}
// What the browser's scan read from a screenshot, cleaned. The scan is a help, never the proof: the picture itself is kept.
function readClean_(x) {
  x = x && typeof x === 'object' ? x : {};
  const amt = typeof x.amount === 'number' && isFinite(x.amount) && x.amount >= 0 && x.amount <= 100000 ? Math.round(x.amount * 100) / 100 : null;
  return { amount: amt, date: /^\d{4}-\d{2}-\d{2}$/.test(String(x.date || '')) ? x.date : '', email: clean_(x.email, 120), name: clean_(x.name, 60), cue: x.cue === true, auto: x.auto === true, ok: x.ok === true };
}
function payCode_(prev, o) { const x = sha256_([prev, o.id, o.fid, o.at, o.amount, o.ref, o.email, o.covers].join('|')).slice(0, 12).toUpperCase(); return x.slice(0, 4) + '-' + x.slice(4, 8) + '-' + x.slice(8, 12); }
function payConfirmCode_(code, at, hash, fin) { const x = sha256_([code, at, hash, fin].join('|')).slice(0, 12).toUpperCase(); return x.slice(0, 4) + '-' + x.slice(4, 8) + '-' + x.slice(8, 12); }
function payDisputeDays_() { return opt_('pay_dispute_days') || 14; }
function payStatus_(r) {
  const st = r['Status'] || 'Awaiting';
  if (st !== 'Awaiting') return st;
  const d = opt_('pay_remind_days') || 0, t = Date.parse(r['Created At']);
  return d > 0 && !isNaN(t) && Date.now() - t > d * 86400000 ? 'No reply' : 'Awaiting';
}
function payCanDispute_(r) {
  const st = r['Status'] || 'Awaiting', t = Date.parse(r['Created At']);
  return st === 'Awaiting' && !isNaN(t) && Date.now() - t <= payDisputeDays_() * 86400000;
}
function payView_(r, admin, names) {
  const o = { id: r['Payment ID'], finderId: r['Finder ID'], at: r['Created At'], sentOn: r['Sent On'], amount: parseFloat(r['Amount']) || 0, ref: r['Ref'], email: r['Email'], status: payStatus_(r), viewedAt: r['Viewed At'], confirmedAt: r['Confirmed At'],
    disputedAt: r['Disputed At'], reasonKey: r['Dispute Reason'], reason: PAY_REASONS[r['Dispute Reason']] || '', note: r['Dispute Note'], resolvedAt: r['Resolved At'], resolution: r['Resolution'], resolutionNote: admin ? r['Resolution Note'] : '', replaces: r['Replaces'],
    code: r['Code'], confirmCode: r['Confirm Code'], hasAdminProof: !!r['Admin Hash'], hasScoutProof: !!r['Scout Hash'], canDispute: payCanDispute_(r) };
  if (admin) { o.name = names && names[r['Finder ID']] || ''; o.flags = jsonOr_(r['Admin Flags'], []); o.scoutFlags = jsonOr_(r['Scout Flags'], []); }
  return o;
}
function paysFor_(finderId) {
  try {
    return payLight_().filter(r => r['Finder ID'] === finderId).sort((a, b) => (a['Created At'] < b['Created At'] ? 1 : -1)).slice(0, 60).map(r => payView_(r, false));
  } catch (e) { return []; }
}
function adminPays_() {
  try {
    const names = {}; readTab_(TAB.finders).rows.forEach(f => { names[f['Finder ID']] = f['Name']; });
    return payLight_().sort((a, b) => (a['Created At'] < b['Created At'] ? 1 : -1)).slice(0, 300).map(r => { const v = payView_(r, true, names); v.covered = jsonOr_(r['Covers'], []).map(x => x.f); return v; });
  } catch (e) { return null; }
}
// The picture rules shared by both sides. Returns the pieces to store, or an error that is shown to the person.
function proofCheck_(shot, hash, fileTime, exceptPay, exceptCol, read) {   // exceptCol is no longer used
  if (typeof shot !== 'string' || shot.length > 49000 || !PAY_IMG_RE.test(shot)) return { ok: false, error: 'invalid', message: 'That picture could not be used. Take a screenshot and try again.' };
  const srv = sha256_(shot), hh = hash && typeof hash === 'object' ? hash : {};
  const cli = /^[0-9a-f]{64}$/.test(String(hh.sha || '')) ? hh.sha : '', ph = /^[0-9a-f]{16}$/.test(String(hh.ph || '')) ? hh.ph : '';
  const ft = /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(String(fileTime || '')) ? fileTime : '';
  const me = read || {}, near = [];
  let dupOf = '';
  payLight_().forEach(r => {
    if (r['Payment ID'] === exceptPay) return;            // the same payment's own pictures are checked against each other by the caller
    ['Admin Hash', 'Scout Hash'].forEach(col => {
      if (dupOf || !r[col]) return;
      const p = String(r[col]).split('|'), d = hamming_(ph, p[2]);
      if ((srv && p[0] === srv) || (cli && p[1] === cli)) { dupOf = r['Payment ID']; return; }       // the very same picture
      // A very close copy is refused only when the details match too (amount and a date both read and equal). Two real deposits from the same bank app look alike, so a look-alone never blocks an honest scout; it is only flagged for you.
      const other = jsonOr_(r[col === 'Admin Hash' ? 'Admin Read' : 'Scout Final'], {});
      if (d <= 8 && me.amount !== undefined && me.amount !== null && other && other.amount !== undefined && other.amount !== null && Number(other.amount) === Number(me.amount) && me.date && other.date && me.date === other.date) { dupOf = r['Payment ID']; return; }
      if (d <= 24) near.push(r['Payment ID']);
    });
  });
  if (dupOf) return { ok: false, error: 'duplicate', message: 'This screenshot was already used for another payment. Take a new screenshot of this payment.' };
  return { ok: true, hash: [srv, cli, ph, ft].join('|'), near: near[0] || '', fileTime: ft };
}
function adminFlags_(read, amountCents, email, near) {
  const f = [];
  if (!read.ok || read.amount === null) f.push({ k: 'unread', l: 'grey', t: 'Could not read the screenshot. Check it yourself.' });
  else if (Math.round(read.amount * 100) !== amountCents) f.push({ k: 'amount', l: 'amber', t: 'Your screenshot reads $' + read.amount.toFixed(2) + ', not $' + (amountCents / 100).toFixed(2) + '.' });
  if (read.email && email && read.email.toLowerCase() !== String(email).toLowerCase()) f.push({ k: 'email', l: 'amber', t: 'The screenshot email (' + read.email + ') is not the scout\'s (' + email + ').' });
  if (near) f.push({ k: 'near', l: 'amber', t: 'Looks very like the proof on ' + near + '.' });
  if (!f.length) f.push({ k: 'ok', l: 'green', t: 'Amount and email match.' });
  return f;
}
function scoutFlags_(pay, read, fin, check) {
  const f = [], sentOn = pay['Sent On'], made = Date.parse(pay['Created At']);
  if (!read.ok || read.amount === null) f.push({ k: 'unread', l: 'grey', t: 'The scan could not read the screenshot. Look at it yourself.' });
  const edited = [];
  if (read.ok && read.amount !== null && Math.round(read.amount * 100) !== cents_(fin.amount)) edited.push('amount (screenshot read $' + read.amount.toFixed(2) + ')');
  if (read.date && fin.date && read.date !== fin.date) edited.push('date (screenshot read ' + read.date + ')');
  if (read.name && fin.name && read.name.toLowerCase() !== fin.name.toLowerCase()) edited.push('name (screenshot read ' + read.name + ')');
  if (edited.length) f.push({ k: 'edited', l: 'amber', t: 'The scout changed what the scan read: ' + edited.join(', ') + '.' });
  const ft = Date.parse(check.fileTime);
  if (check.fileTime && !isNaN(ft) && !isNaN(made) && ft < made - 300000) f.push({ k: 'old_file', l: 'amber', t: 'The screenshot file was taken before the payment was sent.' });
  const useDate = read.date || '';
  if (useDate && sentOn && useDate < sentOn) f.push({ k: 'date_before', l: 'amber', t: 'The date on the screenshot (' + useDate + ') is before the payment was sent (' + sentOn + ').' });
  if (check.near) f.push({ k: 'near', l: 'amber', t: 'Looks very like the proof on ' + check.near + '.' });
  if (!f.length) f.push({ k: 'ok', l: 'green', t: 'Amount matched, nothing edited, file taken after the payment.' });
  return f;
}
/* ----- you record a payment ----- */
function adminRecordPayment_(c, body) {
  if (!paysReady_()) return PAYS_SETUP;
  const fid = clean_(body.finderId, 40), f = findFinder_(fid);
  if (!f) return { ok: false, error: 'not-found' };
  const key = clean_(body.payId, 40).replace(/[^A-Za-z0-9]/g, '');
  if (key) { const had = payLight_().find(r => r['Key'] === key && r['Finder ID'] === fid); if (had) return { ok: true, already: true, paymentId: had['Payment ID'] }; }
  const reqEmail = f['Payout Req Email'] || f['Email'] || '', hadRequest = !!f['Payout Req At'];
  let proof = null, read = readClean_(body.read);
  if (body.proof) { proof = proofCheck_(body.proof, body.hash, body.fileTime, '', '', read); if (!proof.ok) return proof; }
  let replaces = clean_(body.replaces, 40), old = null;
  if (replaces) { old = payRowById_(replaces); if (!old || old['Finder ID'] !== fid || old['Status'] !== 'Disputed') return { ok: false, error: 'invalid', message: 'That disputed payment is not open any more.' }; }
  const r = adminPayPart_(c, { finderId: fid, findId: body.findId, amount: body.amount, owing: body.owing, ref: body.ref, sentOn: body.sentOn, payId: key });
  if (!r.ok || r.already) return r.already ? { ok: true, already: true } : r;
  const recs = r._recs || [], cents = Math.round(r.paid * 100);
  let covers = JSON.stringify(recs);
  while (covers.length > 40000 && recs.length) { recs.pop(); covers = JSON.stringify(recs); }
  const at = nowIso_(), id = 'PAY-' + randCode_(4), ref = clean_(body.ref, 60), amount = (cents / 100).toFixed(2);
  const all = payLight_(), prev = all.length ? all[all.length - 1]['Code'] : '';
  const rec = { id: id, fid: fid, at: at, amount: amount, ref: ref, email: reqEmail, covers: covers };
  const code = payCode_(prev, rec);
  try {
    appendObj_(TAB.payments, { 'Payment ID': id, 'Finder ID': fid, 'Created At': at, 'Sent On': sentDay_(body.sentOn), 'Amount': amount, 'Ref': ref, 'Email': reqEmail, 'Covers': covers, 'Status': 'Awaiting', 'Replaces': replaces,
      'Admin Proof': proof ? body.proof : '', 'Admin Read': proof ? JSON.stringify(read) : '', 'Admin Hash': proof ? proof.hash : '', 'Admin Flags': proof ? JSON.stringify(adminFlags_(read, cents, reqEmail, proof.near)) : '',
      'Code': code, 'Prev Code': prev, 'Key': key, 'Row ID': newId_('Y') });
  } catch (e) { r.receiptError = 'The payment was recorded, but its receipt could not be saved.'; log2_('PAYMENT RECEIPT FAILED: ' + ((e && e.message) || e)); }
  if (!r.receiptError) {
    log_(c, '', fid, 'payment_recorded', '', '$' + amount, id + (ref ? ', ref ' + ref : '') + (proof ? ', screenshot added' : ''));
    if (old) {
      setCells_(TAB.payments, old._row, { 'Status': 'Cancelled', 'Resolved At': at, 'Resolution': 'Cancelled: resent as ' + id, 'Resolution Note': clean_(body.note, 300) });
      log_(c, '', fid, 'payment_resolved', replaces, 'Cancelled', 'resent as ' + id);
    }
    // A scout with an open payout request already gets the "sent" email (it carries the same line); the others get one now.
    receipt_(fid, 'paid', 'A payment was sent to you', [['Amount', cad_(amount)], ['Reference', ref || 'None'], ['Sent to', reqEmail ? reqEmail.replace(/^(.).*(@.*)$/, '$1***$2') : 'your e-Transfer email']], 'Please open the portal and confirm it arrived.', '', reqEmail);
    const to = reqEmail;
    if (!r._hadRequest && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) payMail_(to, 'We sent you $' + amount, 'Hi ' + f['Name'] + ',\n\nWe sent $' + amount + ' to this email address by e-Transfer.\n\nPlease open the portal, check your bank, and confirm it arrived with a screenshot of the deposit.' + portalLine_());
  }
  delete r._recs; delete r._hadRequest;
  r.amount = amount;
  r.paymentId = r.receiptError ? '' : id; r.code = r.receiptError ? '' : code; r.flags = proof ? adminFlags_(read, cents, reqEmail, proof.near) : [];
  return r;
}
/* ----- opening a receipt (both sides) ----- */
function payGet_(c, body) {
  if (!paysReady_()) return PAYS_SETUP;
  const r = payRowById_(clean_(body.payId, 40));
  const admin = c.role === 'admin';
  if (!r || (!admin && r['Finder ID'] !== c.id)) return { ok: false, error: 'not-found' };
  const v = payView_(r, admin, null);
  const f = findFinder_(r['Finder ID']);
  v.name = f ? f['Name'] : '';
  v.covers = jsonOr_(r['Covers'], []).map(x => ({ title: x.t, kind: x.k, paid: x.g / 100, done: !!x.d }));
  v.adminProof = r['Admin Proof'] || '';
  v.scoutProof = r['Scout Proof'] || '';
  v.scoutFinal = jsonOr_(r['Scout Final'], null);
  if (admin) { v.adminRead = jsonOr_(r['Admin Read'], null); v.scoutRead = jsonOr_(r['Scout Read'], null); v.hashes = { admin: r['Admin Hash'], scout: r['Scout Hash'] }; }
  const msgs = readTab_(TAB.payMsgs).rows.filter(m => m['Payment ID'] === r['Payment ID']).sort((a, b) => (a['Posted At'] < b['Posted At'] ? -1 : 1));
  v.messages = msgs.map(m => ({ at: m['Posted At'], fromAdmin: m['From Admin'] === 'yes', text: m['Message'] }));
  return { ok: true, payment: v, disputeDays: payDisputeDays_() };
}
function payViewed_(c, body) {
  if (!paysReady_()) return PAYS_SETUP;
  const r = payRowById_(clean_(body.payId, 40));
  if (!r || r['Finder ID'] !== c.id) return { ok: false, error: 'not-found' };
  if (!r['Viewed At']) { setCells_(TAB.payments, r._row, { 'Viewed At': nowIso_() }); log_(c, '', c.id, 'payment_viewed', '', '$' + r['Amount'], r['Payment ID']); }
  return { ok: true };
}
function payNotifyAdmin_(title, text) { try { sendAlert_(title, text + portalLine_()); } catch (e) { } try { notifyAdmin_(title, text); } catch (e) { } }
/* ----- the scout confirms with a screenshot ----- */
function payConfirm_(c, body) {
  if (!paysReady_()) return PAYS_SETUP;
  const r = payRowById_(clean_(body.payId, 40));
  if (!r || r['Finder ID'] !== c.id) return { ok: false, error: 'not-found' };
  if (r['Status'] === 'Confirmed') return { ok: true, already: true };
  if (r['Status'] !== 'Awaiting') return { ok: false, error: 'invalid', message: 'This payment is ' + String(r['Status']).toLowerCase() + ', so it cannot be confirmed now.' };
  if (!rateOk_(c.id, 'payconfirm', 12, 600)) return TOO_FAST;
  const fin0 = body.final && typeof body.final === 'object' ? body.final : {};
  const amtC = Math.round((parseFloat(String(fin0.amount).replace(/[$,\s]/g, '')) || 0) * 100);
  const fin = { amount: (amtC / 100).toFixed(2), date: /^\d{4}-\d{2}-\d{2}$/.test(String(fin0.date || '')) ? fin0.date : '', name: clean_(fin0.name, 60) };
  if (amtC !== cents_(r['Amount'])) return { ok: false, error: 'amount', message: 'To confirm, the amount must be $' + r['Amount'] + '. If you were sent a different amount, tap "It didn\'t arrive" and choose "Wrong amount".' };
  const read = readClean_(body.read);
  const check = proofCheck_(body.proof, body.hash, body.fileTime, r['Payment ID'], 'Scout Hash', { amount: amtC / 100, date: fin.date });
  if (!check.ok) return check;
  const adm = String(r['Admin Hash'] || '').split('|');
  if (adm.length >= 3 && ((check.hash.split('|')[0] === adm[0]) || (check.hash.split('|')[1] && check.hash.split('|')[1] === adm[1]))) return { ok: false, error: 'duplicate', message: 'Please add a screenshot from your own bank, not the one we sent you.' };
  const flags = scoutFlags_(r, read, fin, check), at = nowIso_();
  const cc = payConfirmCode_(r['Code'], at, check.hash.split('|')[0], JSON.stringify(fin));
  setCells_(TAB.payments, r._row, { 'Status': 'Confirmed', 'Confirmed At': at, 'Viewed At': r['Viewed At'] || at, 'Scout Proof': body.proof, 'Scout Read': JSON.stringify(read), 'Scout Final': JSON.stringify(fin), 'Scout Hash': check.hash, 'Scout Flags': JSON.stringify(flags), 'Confirm Code': cc });
  log_(c, '', c.id, 'payment_confirmed', '', '$' + r['Amount'], r['Payment ID'] + (flags.some(x => x.l === 'amber' || x.l === 'red') ? ', flagged' : ''));
  payNotifyAdmin_('Payment confirmed', 'A scout confirmed $' + r['Amount'] + ' (' + r['Payment ID'] + '). Open Payouts to see the screenshot.');
  return { ok: true, code: cc };
}
/* ----- the scout says it did not arrive: the leads go back to owed ----- */
const COVER_COLS = { fee: { at: 'Paid At', part: 'Paid Amount' }, neg: { at: 'Neg Paid At', part: 'Neg Paid Amount' } };
function reverseCovers_(covers) {
  let n = 0;
  covers.forEach(x => {
    const row = findRow_(x.f), col = COVER_COLS[x.k];
    if (!row || !col) return;
    const set = {};
    if (x.d) { if (!row[col.at]) return; set[col.at] = ''; set[col.part] = x.pb > 0 ? (x.pb / 100).toFixed(2) : ''; if (x.k === 'fee') set['Pay Ref'] = ''; }
    else { if (row[col.at] || cents_(row[col.part]) !== x.pb + x.g) return; set[col.part] = x.pb > 0 ? (x.pb / 100).toFixed(2) : ''; }
    setCells_(TAB.finds, row._row, set); n++;
  });
  return n;
}
function reapplyCovers_(covers, ref) {
  let n = 0;
  covers.forEach(x => {
    const row = findRow_(x.f), col = COVER_COLS[x.k];
    if (!row || !col) return;
    const set = {};
    if (x.d) { if (row[col.at]) return; set[col.at] = x.at || nowIso_(); set[col.part] = ''; if (x.k === 'fee') set['Pay Ref'] = ref || ''; }
    else { if (row[col.at] || cents_(row[col.part]) !== x.pb) return; set[col.part] = ((x.pb + x.g) / 100).toFixed(2); }
    setCells_(TAB.finds, row._row, set); n++;
  });
  return n;
}
function reverseExpenses_(covers) {
  let stuck = false;
  covers.forEach(x => {
    if (!(x.x > 0)) return;
    const row = findRow_(x.f), idCol = x.k === 'neg' ? 'Neg Expense ID' : 'Pay Expense ID';
    if (!row || !row[idCol]) return;
    if (expAdjust_(row[idCol], -x.x)) { if (x.xn) setCells_(TAB.finds, row._row, (o => { o[idCol] = ''; return o; })({})); } else stuck = true;
  });
  return stuck;
}
function payDispute_(c, body) {
  if (!paysReady_()) return PAYS_SETUP;
  const r = payRowById_(clean_(body.payId, 40));
  if (!r || r['Finder ID'] !== c.id) return { ok: false, error: 'not-found' };
  if (r['Status'] === 'Disputed') return { ok: true, already: true };
  if (r['Status'] === 'Confirmed') return { ok: false, error: 'invalid', message: 'You already confirmed this payment. Message us if something is wrong.' };
  if (!payCanDispute_(r)) return { ok: false, error: 'invalid', message: 'This payment can no longer be disputed here (' + payDisputeDays_() + ' days). Message us instead.' };
  if (!rateOk_(c.id, 'paydispute', 6, 600)) return TOO_FAST;
  const reason = PAY_REASONS[body.reason] ? body.reason : 'other', note = clean_(body.note, 300), at = nowIso_();
  const n = reverseCovers_(jsonOr_(r['Covers'], []));
  setCells_(TAB.payments, r._row, { 'Status': 'Disputed', 'Disputed At': at, 'Dispute Reason': reason, 'Dispute Note': note, 'Viewed At': r['Viewed At'] || at });
  log_(c, '', c.id, 'payment_disputed', '$' + r['Amount'], PAY_REASONS[reason], r['Payment ID'] + (note ? ': ' + note : '') + ' (' + n + ' leads back to owed)');
  appendObj_(TAB.payMsgs, { 'Message ID': newId_('Q'), 'Payment ID': r['Payment ID'], 'Posted At': at, 'Finder ID': c.id, 'From Admin': 'no', 'Message': 'Says it did not arrive: ' + PAY_REASONS[reason] + (note ? '. ' + note : '') });
  const f = findFinder_(c.id);
  payNotifyAdmin_('Payment disputed', (f ? f['Name'] : 'A scout') + ' says $' + r['Amount'] + ' did not arrive (' + PAY_REASONS[reason] + '). The leads are back to owed.');
  return { ok: true };
}
/* ----- the message thread on a payment ----- */
function payMsg_(c, body) {
  if (!paysReady_()) return PAYS_SETUP;
  const r = payRowById_(clean_(body.payId, 40)), admin = c.role === 'admin';
  if (!r || (!admin && r['Finder ID'] !== c.id)) return { ok: false, error: 'not-found' };
  const text = clean_(body.text, 600);
  if (!text) return { ok: false, error: 'invalid', message: 'Write a message first.' };
  if (!admin && !rateOk_(c.id, 'paymsg', 20, 600)) return TOO_FAST;
  const sendKey = clean_(body.sendId, 40).replace(/[^A-Za-z0-9]/g, '');
  if (sendKey && readTab_(TAB.payMsgs).rows.some(m => m['Payment ID'] === r['Payment ID'] && String(m['Message ID']).indexOf(sendKey) >= 0)) return { ok: true, already: true };
  appendObj_(TAB.payMsgs, { 'Message ID': newId_('Q') + (sendKey ? '-' + sendKey : ''), 'Payment ID': r['Payment ID'], 'Posted At': nowIso_(), 'Finder ID': r['Finder ID'], 'From Admin': admin ? 'yes' : 'no', 'Message': text });
  if (admin) notifyFinder_(r['Finder ID'], 'Message about your payment', 'You have a new message about your $' + r['Amount'] + ' payment. Open the portal.');
  else payNotifyAdmin_('Payment message', 'A scout wrote about ' + r['Payment ID'] + ' ($' + r['Amount'] + ').');
  return { ok: true };
}
/* ----- you resolve, reopen or remind ----- */
function adminPayResolve_(c, body) {
  if (!paysReady_()) return PAYS_SETUP;
  const r = payRowById_(clean_(body.payId, 40));
  if (!r) return { ok: false, error: 'not-found' };
  if (r['Status'] !== 'Disputed') return { ok: false, error: 'invalid', message: 'This payment is not disputed.' };
  const out = body.outcome, note = clean_(body.note, 300), at = nowIso_(), covers = jsonOr_(r['Covers'], []);
  if (out === 'received') {
    const n = reapplyCovers_(covers, r['Ref']);
    setCells_(TAB.payments, r._row, { 'Status': 'Resolved', 'Resolved At': at, 'Resolution': 'Scout received it', 'Resolution Note': note });
    log_(c, '', r['Finder ID'], 'payment_resolved', 'Disputed', 'Scout received it', r['Payment ID'] + (note ? ': ' + note : '') + ' (' + n + ' leads paid again)');
    notifyFinder_(r['Finder ID'], 'Payment update', 'Your $' + r['Amount'] + ' payment dispute was closed. Open the portal.');
    return { ok: true, restored: n };
  }
  if (out === 'cancelled') {
    const stuck = reverseExpenses_(covers);
    setCells_(TAB.payments, r._row, { 'Status': 'Cancelled', 'Resolved At': at, 'Resolution': 'Cancelled: it was never sent', 'Resolution Note': note });
    log_(c, '', r['Finder ID'], 'payment_resolved', 'Disputed', 'Cancelled', r['Payment ID'] + (note ? ': ' + note : ''));
    notifyFinder_(r['Finder ID'], 'Payment update', 'Your $' + r['Amount'] + ' payment was cancelled and is still owed. Open the portal.');
    return { ok: true, expenseNote: stuck ? EXPENSE_STUCK : '' };
  }
  return { ok: false, error: 'invalid', message: 'Choose how to resolve it.' };
}
function adminPayReopen_(c, body) {
  if (!paysReady_()) return PAYS_SETUP;
  const r = payRowById_(clean_(body.payId, 40));
  if (!r || r['Status'] !== 'Confirmed') return { ok: false, error: 'invalid', message: 'Only a confirmed payment can be reopened.' };
  setCells_(TAB.payments, r._row, { 'Status': 'Awaiting', 'Remind At': '' });
  log_(c, '', r['Finder ID'], 'payment_reopened', 'Confirmed', 'Awaiting', r['Payment ID'] + ' (was confirmed ' + r['Confirmed At'] + ')' + (clean_(body.note, 200) ? ': ' + clean_(body.note, 200) : ''));
  notifyFinder_(r['Finder ID'], 'Payment update', 'We need you to confirm your $' + r['Amount'] + ' payment again. Open the portal.');
  return { ok: true };
}
function payRemindMail_(r) {
  const f = findFinder_(r['Finder ID']), to = r['Email'] || (f && f['Email']) || '';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return false;
  payMail_(to, 'Please confirm your $' + r['Amount'] + ' payment', 'Hi ' + (f ? f['Name'] : '') + ',\n\nWe are still waiting for you to confirm the $' + r['Amount'] + ' e-Transfer we sent on ' + r['Sent On'] + '. Check your bank, then open the portal and add a screenshot of the deposit.' + portalLine_());
  return true;
}
function adminPayRemind_(c, body) {
  if (!paysReady_()) return PAYS_SETUP;
  const r = payRowById_(clean_(body.payId, 40));
  if (!r || r['Status'] !== 'Awaiting') return { ok: false, error: 'invalid', message: 'This payment is not waiting for confirmation.' };
  const mailed = payRemindMail_(r);
  setCells_(TAB.payments, r._row, { 'Remind At': nowIso_() });
  notifyFinder_(r['Finder ID'], 'Please confirm your payment', 'Please confirm your $' + r['Amount'] + ' payment. Open the portal.');
  log_(c, '', r['Finder ID'], 'payment_reminded', '', r['Payment ID'], mailed ? 'email sent' : 'no email address');
  return { ok: true, mailed: mailed };
}
// Runs every hour (with the timer): one reminder email for each payment nobody has confirmed after the set number of days.
function sweepPayments_() {
  const days = opt_('pay_remind_days') || 0;
  if (!(days > 0) || !paysReady_()) return 0;
  let n = 0;
  payLight_().forEach(r => {
    if ((r['Status'] || 'Awaiting') !== 'Awaiting' || r['Remind At']) return;
    const t = Date.parse(r['Created At']);
    if (isNaN(t) || Date.now() - t < days * 86400000) return;
    payRemindMail_(r);
    setCells_(TAB.payments, r._row, { 'Remind At': nowIso_() });
    notifyFinder_(r['Finder ID'], 'Please confirm your payment', 'Please confirm your $' + r['Amount'] + ' payment. Open the portal.');
    n++;
  });
  return n;
}
// Checks every receipt against the one before it. A receipt that was edited by hand in the sheet shows up here.
function adminPayVerify_() {
  if (!paysReady_()) return PAYS_SETUP;
  const rows = readCols_(TAB.payments, ['Payment ID', 'Finder ID', 'Created At', 'Amount', 'Ref', 'Email', 'Covers', 'Code', 'Prev Code', 'Confirm Code', 'Confirmed At', 'Scout Hash', 'Scout Final']), bad = [];
  let prev = '';
  rows.forEach(r => {
    const want = payCode_(prev, { id: r['Payment ID'], fid: r['Finder ID'], at: r['Created At'], amount: r['Amount'], ref: r['Ref'], email: r['Email'], covers: r['Covers'] });
    let ok = want === r['Code'] && r['Prev Code'] === prev;
    if (ok && r['Confirm Code']) ok = payConfirmCode_(r['Code'], r['Confirmed At'], String(r['Scout Hash']).split('|')[0], r['Scout Final']) === r['Confirm Code'];
    if (!ok) bad.push(r['Payment ID']);
    prev = r['Code'];
  });
  return { ok: true, checked: rows.length, bad: bad };
}
/* ----- add or replace your screenshot afterwards, and log a payment that was sent before receipts existed ----- */
// Nothing is paid or booked here. It only keeps proof: a screenshot on an existing receipt, or a receipt for an earlier payment.
function adminPayAttach_(c, body) {
  if (!paysReady_()) return PAYS_SETUP;
  const r = payRowById_(clean_(body.payId, 40));
  if (!r) return { ok: false, error: 'not-found' };
  const read = readClean_(body.read), proof = proofCheck_(body.proof, body.hash, body.fileTime, r['Payment ID'], '', read);
  if (!proof.ok) return proof;
  const cents = cents_(r['Amount']), flags = adminFlags_(read, cents, r['Email'], proof.near), had = !!r['Admin Hash'];
  setCells_(TAB.payments, r._row, { 'Admin Proof': body.proof, 'Admin Read': JSON.stringify(read), 'Admin Hash': proof.hash, 'Admin Flags': JSON.stringify(flags) });
  log_(c, '', r['Finder ID'], had ? 'payment_proof_replaced' : 'payment_proof_added', had ? 'old screenshot ' + String(r['Admin Hash']).slice(0, 12) : '', r['Payment ID'], 'screenshot ' + (had ? 'replaced' : 'added') + ' after the payment');
  return { ok: true, flags: flags, replaced: had };
}
function adminPayLog_(c, body) {
  if (!paysReady_()) return PAYS_SETUP;
  const fid = clean_(body.finderId, 40), f = findFinder_(fid);
  if (!f) return { ok: false, error: 'not-found' };
  const amtC = Math.round((parseFloat(String(body.amount).replace(/[$,\s]/g, '')) || 0) * 100);
  if (!(amtC > 0) || amtC > 10000000) return { ok: false, error: 'invalid', message: 'Enter the amount that was sent.' };
  const key = clean_(body.payId, 40).replace(/[^A-Za-z0-9]/g, '');
  if (key) { const had = payLight_().find(r => r['Key'] === key && r['Finder ID'] === fid); if (had) return { ok: true, already: true, paymentId: had['Payment ID'] }; }
  const read = readClean_(body.read);
  let proof = null;
  if (body.proof) { proof = proofCheck_(body.proof, body.hash, body.fileTime, '', '', read); if (!proof.ok) return proof; }
  // Leads that were already paid before receipts existed can be tied to this record. They stay paid; this only says which receipt covers them.
  const tied = [], allFinds = Array.isArray(body.finds) && body.finds.length ? readTab_(TAB.finds).rows : [];
  (Array.isArray(body.finds) ? body.finds : []).slice(0, 200).forEach(x => {
    const row = allFinds.find(y => y['Find ID'] === clean_(x && x.id, 40));
    if (row && row['Finder ID'] === fid && row['Paid At']) tied.push({ f: row['Find ID'], k: 'fee', g: Math.max(0, Math.round((parseFloat(x.amount) || 0) * 100)), pb: 0, d: true, at: row['Paid At'], x: 0, xn: false, t: row['Model'] || '' });
  });
  const coversJson = JSON.stringify(tied);
  const email = clean_(body.email, 120) || f['Payout Req Email'] || f['Email'] || '', ask = body.ask === true;
  const at = nowIso_(), id = 'PAY-' + randCode_(4), ref = clean_(body.ref, 60), amount = (amtC / 100).toFixed(2);
  const all = payLight_(), prev = all.length ? all[all.length - 1]['Code'] : '';
  const code = payCode_(prev, { id: id, fid: fid, at: at, amount: amount, ref: ref, email: email, covers: coversJson });
  appendObj_(TAB.payments, { 'Payment ID': id, 'Finder ID': fid, 'Created At': at, 'Sent On': sentDay_(body.sentOn), 'Amount': amount, 'Ref': ref, 'Email': email, 'Covers': coversJson, 'Status': ask ? 'Awaiting' : 'Logged', 'Replaces': '',
    'Admin Proof': proof ? body.proof : '', 'Admin Read': proof ? JSON.stringify(read) : '', 'Admin Hash': proof ? proof.hash : '', 'Admin Flags': proof ? JSON.stringify(adminFlags_(read, amtC, email, proof.near)) : '',
    'Code': code, 'Prev Code': prev, 'Key': key, 'Row ID': newId_('Y') });
  log_(c, '', fid, 'payment_logged', '', '$' + amount, id + ' (earlier payment, nothing paid or booked)' + (clean_(body.note, 200) ? ': ' + clean_(body.note, 200) : ''));
  if (ask && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) payMail_(email, 'Please confirm your $' + amount + ' payment', 'Hi ' + f['Name'] + ',\n\nWe sent $' + amount + ' to this email address by e-Transfer. Please open the portal, check your bank, and confirm it arrived with a screenshot of the deposit.' + portalLine_());
  if (ask) notifyFinder_(fid, 'Please confirm your payment', 'Please confirm your $' + amount + ' payment. Open the portal.');
  return { ok: true, paymentId: id, code: code, flags: proof ? adminFlags_(read, amtC, email, proof.near) : [] };
}
/* ---------- scout money in your Expenses tab ----------
   What goes in: negotiation pay (always), pay for an accepted link you have not bought, and bonuses or extras you add.
   What stays out: the finder's fee on a device you bought, because you already count it in that device's cost.
   Safety: this adds rows, and only ever changes or removes a row it added itself (found by the Row ID saved on the lead). It never adds columns or touches your other rows. */
const EXPENSE_TABS = ['Expenses ', 'Expenses'];
const EXPENSE_CATEGORY = 'Scout Pay';
const EXPENSE_STUCK = 'The matching row in your Expenses tab could not be updated. Check it on the dashboard.';
const EXPENSE_MISSING = 'Recorded, but NOT added to Expenses. The Expenses tab needs the columns Item Purchased, Date of Purchase, Amount and Row ID.';
// Row IDs: "sp" + letters and numbers for a payment, "spi..." for the one-time import of pay you already owed.
const cents_ = v => Math.round((parseFloat(v) || 0) * 100);
const isImported_ = id => String(id).indexOf('spi') === 0;
const expKey_ = h => String(h).toLowerCase().replace(/[^a-z0-9]/g, '');
const newExpId_ = imported => (imported ? 'spi' : 'spp') + Date.now().toString(36) + randCode_(5).toLowerCase();
function expTab_() {
  if (MEMO_.exp !== undefined) return MEMO_.exp;
  if (!MEMO_.ss) MEMO_.ss = SpreadsheetApp.openById(SHEET_ID);
  let s = null;
  for (let i = 0; !s && i < EXPENSE_TABS.length; i++) s = MEMO_.ss.getSheetByName(EXPENSE_TABS[i]);
  if (!s) return (MEMO_.exp = null);
  const keys = s.getRange(1, 1, 1, Math.max(s.getLastColumn(), 1)).getValues()[0].map(expKey_);
  const once = k => keys.filter(x => x === k).length === 1;
  return (MEMO_.exp = ['itempurchased', 'dateofpurchase', 'amount', 'rowid'].every(once) ? { sheet: s, keys: keys } : null);
}
// Every row as { row, id, cents, day }.
function expRows_() {
  const t = expTab_();
  if (!t) return [];
  const last = t.sheet.getLastRow();
  if (last < 2) return [];
  const v = t.sheet.getRange(2, 1, last - 1, t.keys.length).getValues();
  const at = k => t.keys.indexOf(k);
  return v.map((r, i) => ({ row: i + 2, id: String(r[at('rowid')] || ''), cents: cents_(String(r[at('amount')]).replace(/[$,\s]/g, '')), day: r[at('dateofpurchase')], values: r }));
}
// Speed: the Payouts screen only needs the scout rows (id starting "sp"), their amount and their day. This reads just those three columns once instead of every cell of the whole Expenses table (it used to read the whole table twice per Payouts load).
function expLite_() {
  const t = expTab_();
  if (!t) return [];
  const last = t.sheet.getLastRow();
  if (last < 2) return [];
  const ci = ['rowid', 'amount', 'dateofpurchase'].map(k => t.keys.indexOf(k));
  const col = i => t.sheet.getRange(2, i + 1, last - 1, 1).getValues();
  const ids = col(ci[0]), out = [];
  const want = [];
  for (let i = 0; i < ids.length; i++) { const id = String(ids[i][0] || ''); if (id.indexOf('sp') === 0) want.push(i); }
  if (!want.length) return out;
  const amt = col(ci[1]), day = col(ci[2]);
  want.forEach(i => out.push({ row: i + 2, id: String(ids[i][0]), cents: cents_(String(amt[i][0]).replace(/[$,\s]/g, '')), day: day[i][0] }));
  return out;
}
// Writes one new row at the next free line, the same way the dashboard adds an expense.
function expAppend_(o) {
  const t = expTab_();
  if (!t) return false;
  const p = o.day.split('-').map(Number), when = new Date(p[0], p[1] - 1, p[2], 12);   // noon, so a time zone difference cannot move the date
  const val = { timestamp: new Date(), itempurchased: tx_(o.item), category: EXPENSE_CATEGORY, establishment: tx_(o.who), dateofpurchase: when, amount: o.cents / 100,
    paymentmethod: 'Interac', notes: tx_(o.notes), personalorbusinessexpense: 'Business', rowid: o.id };
  const cols = Object.keys(val).map(k => ({ k: k, c: t.keys.indexOf(k) })).filter(x => x.c >= 0);
  const rows = expRows_();
  let target = 2;
  for (let i = rows.length - 1; i >= 0; i--) if (cols.some(x => rows[i].values[x.c] !== '')) { target = rows[i].row + 1; break; }
  const s = t.sheet;
  if (target > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), target - s.getMaxRows() + 50);
  if (cols.some(x => { const cell = s.getRange(target, x.c + 1); return cell.getValue() !== '' || cell.getFormula() !== ''; })) return false;
  // Values only, never a number format: your Expenses table has typed Date and Currency columns, and Google Sheets refuses to format those.
  cols.forEach(x => s.getRange(target, x.c + 1).setValue(val[x.k]));
  SpreadsheetApp.flush();      // if Sheets refuses the row, the error happens here (where it is handled), not later
  return true;
}
// Adds or takes away cents from one of this script's own rows. A row that reaches $0 is removed. A row you already deleted counts as done.
function expAdjust_(id, delta) {
  if (String(id).indexOf('sp') !== 0) return false;
  const t = expTab_();
  if (!t) return false;
  const hits = expRows_().filter(r => r.id === id);
  if (!hits.length) return true;
  if (hits.length > 1) return false;
  const left = hits[0].cents + delta;
  if (left > 0) t.sheet.getRange(hits[0].row, t.keys.indexOf('amount') + 1).setValue(left / 100);
  else t.sheet.deleteRow(hits[0].row);
  return true;
}
function sentDay_(v) {
  const today = nowLocal_().date, d = clean_(v, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= today && d >= '2025-01-01' ? d : today;
}
// Collects one payment per finder, so paying 40 leads makes one tidy row instead of 40.
function expenseBook_(kind, sentOn) {
  const on = opt_('log_expenses'), ready = on && !!expTab_(), groups = {};
  let wanted = false;
  return {
    add: (finderId, cents) => {
      if (!on || !(cents > 0)) return '';
      wanted = true;
      if (!ready) return '';
      const g = groups[finderId] || (groups[finderId] = { id: newExpId_(false), cents: 0, n: 0 });
      g.cents += cents; g.n++;
      return g.id;
    },
    write: c => {
      let added = 0, note = wanted && !ready ? EXPENSE_MISSING : '';
      Object.keys(groups).forEach(fid => {
        const g = groups[fid], f = findFinder_(fid), name = f ? f['Name'] : fid;
        const what = kind === 'neg' ? 'negotiation pay' : 'accepted link pay';
        let ok = false;
        try { ok = expAppend_({ id: g.id, day: sentDay_(sentOn), cents: g.cents, who: name, item: 'Scout ' + what + ' - ' + name, notes: g.n + ' lead' + (g.n === 1 ? '' : 's') + ', added by the Finders site' }); } catch (e) { log2_('EXPENSE ROW FAILED: ' + ((e && e.message) || e)); }
        if (ok) { added += g.cents; log_(c, '', fid, 'expense_added', '', '$' + (g.cents / 100).toFixed(2), what); return; }
        note = EXPENSE_MISSING;
        const col = kind === 'neg' ? 'Neg Expense ID' : 'Pay Expense ID';
        readTab_(TAB.finds).rows.filter(r => r[col] === g.id).forEach(r => setCells_(TAB.finds, r._row, { [col]: '' }));
      });
      return { added: added / 100, note: note };
    }
  };
}
// One time import of negotiation pay that was already on the books: one row per finder per day it was earned, dated that day.
// It runs once (setupTabs runs it). After that, negotiation pay goes in when you mark it paid.
function importNegPay_() {
  if (!opt_('log_expenses') || getSetting_('neg_import_done', '')) return { rows: 0, total: 0 };
  const c = { actor: 'system', actorId: 'setup', actingAs: '' };
  // A lead tagged by an import that stopped half way (tagged, but its row never reached Expenses) is imported again.
  const there = new Set(expRows_().map(r => r.id));
  const todo = readTab_(TAB.finds).rows.filter(r => cents_(r['Neg Pay']) > 0 && (!r['Neg Expense ID'] || (expTab_() && isImported_(r['Neg Expense ID']) && !there.has(r['Neg Expense ID']))));
  if (!todo.length) { setSetting_(c, 'neg_import_done', nowLocal_().date); return { rows: 0, total: 0 }; }
  if (!expTab_()) return { rows: 0, total: 0, note: EXPENSE_MISSING };
  const earned = {};
  readTab_(TAB.history).rows.forEach(h => { if (h['Action'] === 'neg_pay_set' && !earned[h['Find ID']]) earned[h['Find ID']] = h['Timestamp']; });
  const groups = {};
  todo.forEach(r => {
    const day = localDay_(r['Neg Paid At'] || earned[r['Find ID']] || r['Submitted At']) || nowLocal_().date, key = r['Finder ID'] + '|' + day;
    const g = groups[key] || (groups[key] = { finder: r['Finder ID'], day: day, cents: 0, leads: [] });
    g.cents += cents_(r['Neg Pay']); g.leads.push(r);
  });
  let rows = 0, total = 0, failed = false;
  Object.keys(groups).sort().forEach(key => {
    const g = groups[key], f = findFinder_(g.finder), name = f ? f['Name'] : g.finder, id = newExpId_(true);
    // The leads are marked first: if anything stops half way, a second run cannot add the same money twice.
    g.leads.forEach(r => setCells_(TAB.finds, r._row, { 'Neg Expense ID': id }));
    let ok = false;
    try { ok = expAppend_({ id: id, day: g.day, cents: g.cents, who: name, item: 'Scout negotiation pay - ' + name, notes: g.leads.length + ' lead' + (g.leads.length === 1 ? '' : 's') + ', added by the Finders site' }); } catch (e) { log2_('EXPENSE ROW FAILED: ' + ((e && e.message) || e)); }
    if (!ok) { failed = true; g.leads.forEach(r => setCells_(TAB.finds, r._row, { 'Neg Expense ID': '' })); return; }
    rows++; total += g.cents;
    log_(c, '', g.finder, 'expense_added', '', '$' + (g.cents / 100).toFixed(2), 'negotiation pay from ' + g.day);
  });
  if (!failed) setSetting_(c, 'neg_import_done', nowLocal_().date);
  return { rows: rows, total: total / 100, note: failed ? EXPENSE_MISSING : '' };
}
// A bonus or anything else you send a finder. It is only written to Expenses and your history; it does not change what they are owed.
function adminScoutExtra_(c, body) {
  const f = findFinder_(clean_(body.finderId, 40));
  if (!f) return { ok: false, error: 'not-found' };
  if (!opt_('log_expenses')) return { ok: false, error: 'off', message: 'Adding scout money to Expenses is switched off in Settings.' };
  const amt = money_(body.amount, 5000);
  if (amt === null || !(cents_(amt) > 0)) return { ok: false, error: 'invalid', message: 'Enter the amount as a number (0.01 to 5000).' };
  const why = clean_(body.note, 120), send = clean_(body.sendId, 40).replace(/[^A-Za-z0-9]/g, '').toLowerCase();
  if (!why) return { ok: false, error: 'invalid', message: 'Say what it was for.' };
  if (!expTab_()) return { ok: false, error: 'setup', message: EXPENSE_MISSING.replace('Recorded, but NOT', 'Not') };
  const id = send ? 'spx' + send : newExpId_(false);
  if (expRows_().some(r => r.id === id)) return { ok: true, already: true };      // a double tap or a resend never adds it twice
  if (!expAppend_({ id: id, day: sentDay_(body.sentOn), cents: cents_(amt), who: f['Name'], item: 'Scout extra - ' + f['Name'], notes: why })) return { ok: false, error: 'server', message: 'Could not add it to Expenses. Nothing was saved.' };
  log_(c, '', f['Finder ID'], 'expense_added', '', '$' + Number(amt).toFixed(2), 'extra: ' + why);
  return { ok: true, expensed: Number(amt) };
}
// This month's scout money: what is in Expenses (read from the tab itself, so your own edits count) and the fees inside device costs.
function scoutMonth_(finds) {
  const month = nowLocal_().date.slice(0, 7);
  const monthOf = v => { if (v instanceof Date) { try { return Utilities.formatDate(v, cfg_('timezone'), 'yyyy-MM'); } catch (e) { return v.toISOString().slice(0, 7); } } const m = /^(\d{1,2})\/\d{1,2}\/(\d{4})/.exec(String(v)); return m ? m[2] + '-' + ('0' + m[1]).slice(-2) : String(v).slice(0, 7); };
  let inExp = 0, er = [];
  try { er = expLite_(); } catch (e) { }
  try { er.forEach(r => { if (monthOf(r.day) === month) inExp += r.cents; }); } catch (e) { }
  const inCost = finds.reduce((a, r) => a + (r['Purchased'] === 'yes' && !r['Pay Expense ID'] && r['Paid At'] && localDay_(r['Paid At']).slice(0, 7) === month ? cents_(r['Pay Amount']) : 0), 0);
  // Day-by-day history for the Payouts charts (added only; the month totals above are unchanged). [yyyy-MM-dd, dollars] pairs.
  const dayOf = v => { if (v instanceof Date) { try { return Utilities.formatDate(v, cfg_('timezone'), 'yyyy-MM-dd'); } catch (e) { return v.toISOString().slice(0, 10); } } const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(String(v)); return m ? m[3] + '-' + ('0' + m[1]).slice(-2) + '-' + ('0' + m[2]).slice(-2) : String(v).slice(0, 10); };
  const expSeries = [], costSeries = [];
  try { er.forEach(r => { if (r.cents) expSeries.push([dayOf(r.day), r.cents / 100]); }); } catch (e) { }
  try { finds.forEach(r => { if (r['Purchased'] === 'yes' && !r['Pay Expense ID'] && r['Paid At'] && cents_(r['Pay Amount'])) costSeries.push([localDay_(r['Paid At']), cents_(r['Pay Amount']) / 100]); }); } catch (e) { }
  return { month: month, expenses: inExp / 100, deviceCost: inCost / 100, expSeries: expSeries, costSeries: costSeries };
}

function payRow_(r) {
  return { findId: r['Find ID'], title: r['Model'] || ('Link from ' + r['Source Site']), type: r['Listing Type'], bought: r['Purchased'] === 'yes', date: r['Purchase Date'] || String(r['Paid At'] || r['Submitted At']).slice(0, 10), amount: parseFloat(r['Pay Amount']) || 0, paidAt: r['Paid At'], part: feePartCents_(r) / 100, ref: r['Pay Ref'] || '', finderId: r['Finder ID'], finderName: r['Finder Name'] };
}
function sumPay_(list) {
  const c = v => Math.round(v * 100), earned = list.reduce((a, x) => a + c(x.amount), 0), paid = list.reduce((a, x) => a + (x.paidAt ? c(x.amount) : c(x.part || 0)), 0);
  return { earned: earned / 100, paid: paid / 100, owing: (earned - paid) / 100 };
}
function statsFor_(rows) {
  return { sent: rows.length, pending: rows.filter(r => r['Status'] === 'Pending').length, accepted: rows.filter(r => r['Status'] === 'Accepted').length, rejected: rows.filter(r => r['Status'] === 'Rejected').length,
    bought: rows.filter(r => r['Purchased'] === 'yes').length };
}
// Levels are earned by deals that went through (bought leads). Names and thresholds are yours to change (Finder Settings tab, key levels_json).
const DEFAULT_LEVELS = [{ name: 'Rookie', min: 0 }, { name: 'Scout', min: 1 }, { name: 'Hunter', min: 5 }, { name: 'Sharp Eye', min: 15 }];
// Four names, lowest first. The first always starts at 0 and each one must need more than the one before.
function cleanLevels_(list) {
  if (!Array.isArray(list) || list.length !== DEFAULT_LEVELS.length) return null;
  const out = list.map((x, i) => ({ name: clean_(x && x.name, 24), min: i === 0 ? 0 : Number(x && x.min) }));
  const ok = out.every((x, i) => x.name && (i === 0 || (x.min % 1 === 0 && x.min > out[i - 1].min && x.min <= 100000)));
  return ok ? out : null;
}
function levels_() {
  const raw = getSetting_('levels_json', '');
  if (raw) { try { const v = cleanLevels_(JSON.parse(raw)); if (v) return v; } catch (e) { } }
  return DEFAULT_LEVELS.map(x => ({ name: x.name, min: x.min }));
}
function levelFor_(bought) {
  const all = levels_(); let i = 0; all.forEach((l, k) => { if (bought >= l.min) i = k; });
  const nx = all[i + 1];
  return { name: all[i].name, index: i, bought: bought, min: all[i].min, next: nx ? nx.name : '', toNext: nx ? nx.min - bought : 0 };
}

/* ---------- points. Worked out from what is already in the sheet, so past work counts and nothing can be farmed by reloading. ---------- */
const POINT_KINDS = [
  { id: 'visit', label: 'Open the site (once a day)', dflt: 1 },
  { id: 'lead', label: 'Send a link', dflt: 5 },
  { id: 'negotiated', label: 'Send a link you negotiated', dflt: 15 },
  { id: 'delivered', label: 'Negotiated, and the seller delivers', dflt: 20 },
  { id: 'nego', label: 'Your lead goes In negotiation', dflt: 10 },
  { id: 'accepted', label: 'Your lead is accepted', dflt: 10 },
  { id: 'deal', label: 'Your lead is bought or paid', dflt: 50 },
  { id: 'payout', label: 'You receive a payout', dflt: 10 }
];
const POINT_LEADS_A_DAY = 10;      // links past this in one day earn no "sent" points, so junk links are not worth sending
function points_() {
  let saved = {};
  try { saved = JSON.parse(getSetting_('points_json', '') || '{}') || {}; } catch (e) { }
  const out = {};
  POINT_KINDS.forEach(k => { const v = saved[k.id]; out[k.id] = typeof v === 'number' && v >= 0 && v <= 1000 && v % 1 === 0 ? v : k.dflt; });
  return out;
}
// A lead counts as a paid device once it is bought OR you have recorded finder pay for it.
function isDeal_(r) { return r['Purchased'] === 'yes' || hasPay_(r); }
function deals_(rows) { return rows.filter(isDeal_).length; }
function pointsFor_(f, mine, values) {
  const v = values || points_(), perDay = {}, paidDays = {};
  let total = (parseInt(f && f['Visit Days'], 10) || 0) * v.visit;
  mine.slice().sort((a, b) => (a['Submitted At'] < b['Submitted At'] ? -1 : 1)).forEach(r => {
    const day = localDay_(r['Submitted At']), type = r['Listing Type'];
    perDay[day] = (perDay[day] || 0) + 1;
    if (perDay[day] <= POINT_LEADS_A_DAY) total += type === LISTING_TYPES.delivered ? v.delivered : type === LISTING_TYPES.negotiated ? v.negotiated : v.lead;
    if (r['Status'] === 'In negotiation' || r['Neg Pay']) total += v.nego;
    if (r['Status'] === 'Accepted') total += v.accepted;
    if (isDeal_(r)) total += v.deal;
    [r['Paid At'], r['Neg Paid At']].forEach(at => { if (at) paidDays[localDay_(at)] = 1; });
  });
  return total + Object.keys(paidDays).length * v.payout;
}
// The last few things that earned points, newest first, for the Rewards tab.
function recentPoints_(f, mine, v) {
  const ev = [], perDay = {}, paid = {};
  const add = (at, label, value) => { if (value > 0) ev.push({ at: String(at || ''), label: label, value: value }); };
  mine.slice().sort((a, b) => (a['Submitted At'] < b['Submitted At'] ? -1 : 1)).forEach(r => {
    const day = localDay_(r['Submitted At']), type = r['Listing Type'], what = r['Model'] || ('Link from ' + r['Source Site']), at = r['Submitted At'];
    perDay[day] = (perDay[day] || 0) + 1;
    if (perDay[day] <= POINT_LEADS_A_DAY) add(at, 'Sent: ' + what, type === LISTING_TYPES.delivered ? v.delivered : type === LISTING_TYPES.negotiated ? v.negotiated : v.lead);
    if (r['Status'] === 'In negotiation' || r['Neg Pay']) add(at, 'In negotiation: ' + what, v.nego);
    if (r['Status'] === 'Accepted') add(at, 'Accepted: ' + what, v.accepted);
    if (isDeal_(r)) add(r['Paid At'] || r['Purchase Date'] || at, 'Bought or paid: ' + what, v.deal);
    [r['Paid At'], r['Neg Paid At']].forEach(x => { if (x) paid[localDay_(x)] = x; });
  });
  Object.keys(paid).forEach(d => add(paid[d], 'Payout received', v.payout));
  if (f && f['Visit Last']) add(f['Visit Last'], 'Daily visit', v.visit);
  return ev.sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 8).map(x => ({ label: x.label, value: x.value }));
}
// Gamification is on unless you switched it off for everyone or for this finder.
function gameOn_(f) { return opt_('gamification') && !(f && f['Game Off'] === 'yes'); }
function adminSetGameFinder_(c, body) {
  const f = findFinder_(clean_(body.finderId, 40));
  if (!f) return { ok: false, error: 'not-found' };
  if (typeof body.on !== 'boolean') return { ok: false, error: 'invalid', message: 'Use on or off.' };
  setCells_(TAB.finders, f._row, { 'Game Off': body.on ? '' : 'yes' });
  log_(c, '', f['Finder ID'], 'gamification', '', body.on ? 'on' : 'off', '');
  return { ok: true, on: body.on };
}

/* ---------- Rewards: named challenges, badges, rewards to buy with points, events and bonuses. ----------
   Everything you edit lives in ONE setting (Finder Settings tab, key rewards_json). Blank means the built-in starter set, so nothing changes until you edit.
   What a finder has spent or been given lives in their own Finders row (column Rewards, JSON). Lifetime points and levels are never touched:
   spendable = lifetime points + collected challenge/badge/event/bonus points - points spent on rewards that were not declined.
   Challenge, badge and event points are worked out from the sheet and can be collected once only (a permanent key per item and period). */
const RW_KINDS = ['perk', 'cash', 'boost'], RW_PERIODS = ['day', 'week', 'month'], RW_METRICS = ['sent', 'days', 'nego', 'deals'];
const RW_BADGE_METRICS = ['sent', 'nego', 'deals', 'streak', 'made'];
const RW_DEFAULT = {
  rate: 40,
  auto: { on: false, perks: true, boosts: true, cash: true, cashCap: 10 },
  challenges: [
    { id: 'c_d1', name: 'Daily Link Starter', task: 'Send 1 link today', period: 'day', metric: 'sent', target: 1, pts: 5, on: true },
    { id: 'c_d2', name: 'Haggle Time', task: 'Send 1 link you negotiated today', period: 'day', metric: 'nego', target: 1, pts: 10, on: true },
    { id: 'c_w1', name: 'Lead Machine', task: 'Send 5 links this week', period: 'week', metric: 'sent', target: 5, pts: 25, on: true },
    { id: 'c_w2', name: 'Deal Maker', task: 'Get 1 deal this week', period: 'week', metric: 'deals', target: 1, pts: 50, on: true },
    { id: 'c_w3', name: 'Regular', task: 'Send links on 3 different days this week', period: 'week', metric: 'days', target: 3, pts: 20, on: true },
    { id: 'c_m1', name: 'Link Legend', task: 'Send 20 links this month', period: 'month', metric: 'sent', target: 20, pts: 80, on: true },
    { id: 'c_m2', name: 'Haggle Master', task: 'Send 8 negotiated links this month', period: 'month', metric: 'nego', target: 8, pts: 120, on: true },
    { id: 'c_m3', name: 'Closer', task: 'Get 3 deals this month', period: 'month', metric: 'deals', target: 3, pts: 200, on: true }
  ],
  badges: [
    { id: 'b_s1', name: 'First link', series: 'Sending', metric: 'sent', target: 1, pts: 5, on: true },
    { id: 'b_s2', name: '25 links', series: 'Sending', metric: 'sent', target: 25, pts: 25, on: true },
    { id: 'b_s3', name: '100 links', series: 'Sending', metric: 'sent', target: 100, pts: 100, on: true },
    { id: 'b_n1', name: 'First haggle', series: 'Negotiating', metric: 'nego', target: 1, pts: 10, on: true },
    { id: 'b_n2', name: '10 haggles', series: 'Negotiating', metric: 'nego', target: 10, pts: 50, on: true },
    { id: 'b_n3', name: '30 haggles', series: 'Negotiating', metric: 'nego', target: 30, pts: 150, on: true },
    { id: 'b_d1', name: 'First deal', series: 'Deals', metric: 'deals', target: 1, pts: 25, on: true },
    { id: 'b_d2', name: 'Ten deals', series: 'Deals', metric: 'deals', target: 10, pts: 100, on: true },
    { id: 'b_d3', name: '25 deals', series: 'Deals', metric: 'deals', target: 25, pts: 250, on: true },
    { id: 'b_k1', name: '4 week streak', series: 'Streaks', metric: 'streak', target: 4, pts: 40, on: true },
    { id: 'b_k2', name: '12 week streak', series: 'Streaks', metric: 'streak', target: 12, pts: 150, on: true },
    { id: 'b_m1', name: 'Made $100', series: 'Deals', metric: 'made', target: 100, pts: 50, on: true },
    { id: 'b_m2', name: 'Made $500', series: 'Deals', metric: 'made', target: 500, pts: 200, on: true }
  ],
  rewards: [
    { id: 'r_p1', name: 'Priority review', kind: 'perk', cost: 75, needsOk: false, limit: 0, cash: 0, hours: 0, desc: 'Your next link is looked at first.', on: true },
    { id: 'r_p2', name: 'Pick the weekly challenge', kind: 'perk', cost: 90, needsOk: true, limit: 1, cash: 0, hours: 0, desc: 'Suggest next week\'s challenge. Needs approval.', on: true },
    { id: 'r_p3', name: 'Profile title', kind: 'perk', cost: 60, needsOk: false, limit: 0, cash: 0, hours: 0, desc: 'A title under your name.', on: true },
    { id: 'r_p4', name: 'Early look at price targets', kind: 'perk', cost: 100, needsOk: false, limit: 0, cash: 0, hours: 0, desc: 'See new price targets first.', on: true },
    { id: 'r_c1', name: '$5 cash bonus', kind: 'cash', cost: 200, needsOk: false, limit: 0, cash: 5, hours: 0, desc: 'Paid with your next payout.', on: true },
    { id: 'r_c2', name: '$10 cash bonus', kind: 'cash', cost: 400, needsOk: false, limit: 0, cash: 10, hours: 0, desc: 'Paid with your next payout.', on: true },
    { id: 'r_b1', name: '2x points for 24 hours', kind: 'boost', cost: 120, needsOk: false, limit: 0, cash: 0, hours: 24, desc: 'Points from links sent in the next 24 hours count double.', on: true },
    { id: 'r_b2', name: 'Double-pay lead', kind: 'boost', cost: 150, needsOk: true, limit: 1, cash: 0, hours: 0, desc: 'One lead pays double. Needs approval.', on: true }
  ],
  events: []
};
function rwNum_(v, lo, hi) { const n = Number(v); return n % 1 === 0 && n >= lo && n <= hi ? n : null; }
function rwId_(v, pre) { const s = clean_(v, 30).replace(/[^A-Za-z0-9_-]/g, ''); return s || newId_(pre); }
// Checks and cleans what you save. Returns { cfg } or { error }.
function rwClean_(raw) {
  const bad = m => ({ error: m });
  if (!raw || typeof raw !== 'object') return bad('Nothing to save.');
  const cfg = { rate: null, auto: {}, challenges: [], badges: [], rewards: [], events: [] }, seen = {};
  const uniq = (id, what) => { if (seen[id]) return false; seen[id] = 1; return true; };
  cfg.rate = rwNum_(raw.rate, 1, 1000);
  if (cfg.rate === null) return bad('Points per $1 must be a whole number from 1 to 1000.');
  const a = raw.auto || {};
  const cap = Number(a.cashCap);
  if (!(cap >= 0 && cap <= 1000 && cap % 1 === 0)) return bad('The auto-accept cash limit must be whole dollars from 0 to 1000.');
  cfg.auto = { on: a.on === true, perks: a.perks !== false, boosts: a.boosts !== false, cash: a.cash !== false, cashCap: cap };
  const list = (k, max) => (Array.isArray(raw[k]) ? raw[k] : []).slice(0, max);
  for (const x of list('challenges', 60)) {
    const o = { id: rwId_(x.id, 'C'), name: clean_(x.name, 40), task: clean_(x.task, 90), period: x.period, metric: x.metric, target: rwNum_(x.target, 1, 1000), pts: rwNum_(x.pts, 0, 5000), on: x.on !== false };
    if (!o.name || !o.task) return bad('Every challenge needs a name and a line saying what to do.');
    if (RW_PERIODS.indexOf(o.period) < 0 || RW_METRICS.indexOf(o.metric) < 0 || o.target === null || o.pts === null) return bad('Check the period, what it counts, the target and the points on "' + o.name + '".');
    if (!uniq(o.id)) return bad('Two challenges share an ID.');
    cfg.challenges.push(o);
  }
  for (const x of list('badges', 80)) {
    const o = { id: rwId_(x.id, 'B'), name: clean_(x.name, 30), series: clean_(x.series, 24) || 'Other', metric: x.metric, target: rwNum_(x.target, 1, 1000000), pts: rwNum_(x.pts, 0, 5000), on: x.on !== false, from: clean_(x.from, 10), to: clean_(x.to, 10) };
    if (!o.name) return bad('Every badge needs a name.');
    if (RW_BADGE_METRICS.indexOf(o.metric) < 0 || o.target === null || o.pts === null) return bad('Check what it counts, the target and the points on "' + o.name + '".');
    if (!uniq(o.id)) return bad('Two badges share an ID.');
    cfg.badges.push(o);
  }
  for (const x of list('rewards', 60)) {
    const o = { id: rwId_(x.id, 'R'), name: clean_(x.name, 40), kind: x.kind, cost: rwNum_(x.cost, 0, 100000), needsOk: x.needsOk === true, limit: rwNum_(x.limit || 0, 0, 100), cash: Number(x.cash || 0), hours: rwNum_(x.hours || 0, 0, 720), desc: clean_(x.desc, 120), on: x.on !== false };
    if (!o.name) return bad('Every reward needs a name.');
    if (RW_KINDS.indexOf(o.kind) < 0 || o.cost === null || o.limit === null || o.hours === null) return bad('Check the kind, cost, limit and hours on "' + o.name + '".');
    if (o.kind === 'cash' && !(o.cash > 0 && o.cash <= 1000 && Math.round(o.cash * 100) === o.cash * 100)) return bad('"' + o.name + '" needs a cash amount from $0.01 to $1000.');
    if (o.kind !== 'cash') o.cash = 0;
    else { o.cost = Math.round(o.cash * cfg.rate); if (o.cost > 100000) return bad('"' + o.name + '" would cost too many points at this rate.'); }      // cash is priced by the rate: dollars times points per $1
    if (!uniq(o.id)) return bad('Two rewards share an ID.');
    cfg.rewards.push(o);
  }
  for (const x of list('events', 40)) {
    const o = { id: rwId_(x.id, 'E'), name: clean_(x.name, 40), mult: Number(x.mult), from: clean_(x.from, 10), to: clean_(x.to, 10), applies: x.applies === 'nego' ? 'nego' : 'all', on: x.on !== false };
    if (!o.name || !/^\d{4}-\d{2}-\d{2}$/.test(o.from) || !/^\d{4}-\d{2}-\d{2}$/.test(o.to) || o.to < o.from) return bad('Every event needs a name and a start and end date (end not before start).');
    if (!(o.mult >= 1.1 && o.mult <= 5)) return bad('An event multiplier must be from 1.1 to 5.');
    if (!uniq(o.id)) return bad('Two events share an ID.');
    cfg.events.push(o);
  }
  return { cfg: cfg };
}
function rwCfg_() {
  const raw = getSetting_('rewards_json', '');
  if (raw) { try { const r = rwClean_(JSON.parse(raw)); if (r.cfg) return r.cfg; } catch (e) { } }
  return JSON.parse(JSON.stringify(RW_DEFAULT));
}
function rwMine_(f) { try { const v = JSON.parse((f && f['Rewards']) || 'null'); if (v && typeof v === 'object') return { claims: Array.isArray(v.claims) ? v.claims : [], got: v.got && typeof v.got === 'object' ? v.got : {}, bonus: Array.isArray(v.bonus) ? v.bonus : [] }; } catch (e) { } return { claims: [], got: {}, bonus: [] }; }
function rwReady_() { try { return headOf_(TAB.finders).indexOf('Rewards') >= 0; } catch (e) { return false; } }
const RW_SETUP = { ok: false, error: 'setup', message: 'Rewards are not switched on yet. Run setupTabs in the finder script.' };
function rwSave_(f, m) { setCells_(TAB.finders, f._row, { 'Rewards': JSON.stringify(m) }); }
function rwPeriod_(p, today) {      // the first and last day of the day, week or month that today is in, plus a permanent key
  if (p === 'day') return { from: today, to: today, key: today };
  if (p === 'week') { const m = mondayOf_(today), d = new Date(m + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 6); return { from: m, to: d.toISOString().slice(0, 10), key: m }; }
  return { from: today.slice(0, 7) + '-01', to: today.slice(0, 7) + '-31', key: today.slice(0, 7) };
}
function rwCount_(metric, rows, from, to) {
  const inWin = rows.filter(r => { const d = localDay_(r['Submitted At']); return d && d >= from && d <= to; });
  if (metric === 'days') { const s = {}; inWin.forEach(r => { s[localDay_(r['Submitted At'])] = 1; }); return Object.keys(s).length; }
  if (metric === 'nego') return inWin.filter(r => r['Listing Type'] && r['Listing Type'] !== LISTING_TYPES.sent && r['Listing Type'] !== 'sent').length;
  if (metric === 'deals') return inWin.filter(isDeal_).length;
  return inWin.length;
}
function rwBadgeValue_(b, mine, week) {
  if (b.metric === 'streak') return streakFor_(mine, week).weeks;
  if (b.metric === 'made') return Math.floor(made_(mine));
  return rwCount_(b.metric, mine, '0000-00-00', '9999-99-99');
}
// Extra points an event or boost earns: the extra share of what the finder's own links in that window were worth.
function rwWindowBonus_(mine, from, to, mult, nego, v) {
  let base = 0;
  mine.forEach(r => {
    const d = localDay_(r['Submitted At']);
    if (!d || d < from || d > to) return;
    const t = r['Listing Type'], isN = t && t !== LISTING_TYPES.sent && t !== 'sent';
    if (nego && !isN) return;
    base += t === LISTING_TYPES.delivered ? v.delivered : t === LISTING_TYPES.negotiated ? v.negotiated : v.lead;
  });
  return Math.round(base * (mult - 1));
}
function rwSpent_(m) { return m.claims.reduce((a, c) => a + (c.status === 'declined' ? 0 : Number(c.cost) || 0), 0); }
function rwEarnedExtra_(m) { return Object.keys(m.got).reduce((a, k) => a + (Number(m.got[k]) || 0), 0) + m.bonus.reduce((a, b) => a + (Number(b.pts) || 0), 0); }
function rwMonthSpent_(m, kind, month) { return m.claims.filter(c => c.kind === kind && c.status !== 'declined' && String(c.at).slice(0, 7) === month).reduce((a, c) => a + (Number(c.cash) || 0), 0); }
// What the finder sees. Safe to call on every read: it never writes.
function rewardsView_(f, mine, lifetime) {
  const cfg = rwCfg_(), m = rwMine_(f), today = nowLocal_().date, week = mondayOf_(today), v = points_();
  const challenges = cfg.challenges.filter(c => c.on).map(c => {
    const p = rwPeriod_(c.period, today), n = Math.min(rwCount_(c.metric, mine, p.from, p.to), c.target), key = 'c:' + c.id + ':' + p.key;
    return { id: c.id, name: c.name, task: c.task, period: c.period, target: c.target, pts: c.pts, done: n, got: m.got[key] !== undefined, ready: n >= c.target && m.got[key] === undefined, endsOn: p.to };
  });
  const badges = cfg.badges.filter(b => b.on).map(b => {
    const val = Math.min(rwBadgeValue_(b, mine, week), b.target), key = 'b:' + b.id;
    return { id: b.id, name: b.name, series: b.series, target: b.target, value: val, pts: b.pts, earned: val >= b.target, got: m.got[key] !== undefined, limited: !!(b.from || b.to) };
  });
  const events = cfg.events.filter(e => e.on).map(e => {
    const over = e.to < today, live = e.from <= today && today <= e.to, key = 'e:' + e.id;
    const bonus = rwWindowBonus_(mine, e.from, e.to, e.mult, e.applies === 'nego', v);
    return { id: e.id, name: e.name, mult: e.mult, from: e.from, to: e.to, applies: e.applies, live: live, over: over, bonus: bonus, got: m.got[key] !== undefined, ready: over && bonus > 0 && m.got[key] === undefined };
  }).filter(e => e.live || (e.over && (e.ready || e.got)) || e.from > today);
  const boosts = m.claims.filter(c => c.kind === 'boost' && c.status === 'done' && c.until).map(c => {
    const key = 'x:' + c.id, from = String(c.at).slice(0, 10), to = String(c.until).slice(0, 10), over = new Date(c.until).getTime() < Date.now();
    const bonus = rwWindowBonus_(mine, from, to, 2, false, v);
    return { claimId: c.id, name: c.name, until: c.until, live: !over, bonus: bonus, got: m.got[key] !== undefined, ready: over && bonus > 0 && m.got[key] === undefined };
  });
  const spent = rwSpent_(m), balance = lifetime + rwEarnedExtra_(m) - spent, month = today.slice(0, 7);
  const rewards = cfg.rewards.filter(r => r.on).map(r => {
    const used = m.claims.filter(c => c.rid === r.id && c.status !== 'declined' && String(c.at).slice(0, 7) === month).length;
    return { id: r.id, name: r.name, kind: r.kind, cost: r.cost, needsOk: r.needsOk, limit: r.limit, left: r.limit ? Math.max(0, r.limit - used) : null, cash: r.cash, hours: r.hours, desc: r.desc };
  });
  const claims = m.claims.slice(-30).reverse().map(c => ({ id: c.id, rid: c.rid, name: c.name, kind: c.kind, cost: c.cost, cash: c.cash || 0, at: c.at, status: c.status, until: c.until || '' }));
  return { rate: cfg.rate, balance: balance, spent: spent, extra: rwEarnedExtra_(m), challenges: challenges, badges: badges, events: events, boosts: boosts, rewards: rewards, claims: claims,
    owed: Math.round(m.claims.filter(c => c.status === 'owed').reduce((a, c) => a + (Number(c.cash) || 0) * 100, 0)) / 100 };
}
function rwLifetime_(f, mine) { return pointsFor_(f, mine, points_()); }
function rwFinderMine_(c) { return readTab_(TAB.finds).rows.filter(r => r['Finder ID'] === c.id); }
// Collect points that are already earned. Each item and period can be collected once (permanent key), and the amount is worked out here, never taken from the app.
function rewardCollect_(c, body) {
  if (!rwReady_()) return RW_SETUP;
  const f = findFinder_(c.id);
  if (!f) return { ok: false, error: 'not-found' };
  if (!gameOn_(f)) return { ok: false, error: 'off', message: 'Rewards are switched off.' };
  const mine = rwFinderMine_(c), view = rewardsView_(f, mine, rwLifetime_(f, mine)), m = rwMine_(f), want = clean_(body.key, 80), today = nowLocal_().date, cfg = rwCfg_();
  let key = '', pts = 0, what = '';
  const t = want.split(':');
  if (t[0] === 'c') { const x = view.challenges.filter(y => y.id === t[1])[0], p = x && rwPeriod_(x.period, today); if (x && x.ready) { key = 'c:' + x.id + ':' + p.key; pts = x.pts; what = x.name; } }
  else if (t[0] === 'b') { const x = view.badges.filter(y => y.id === t[1])[0]; if (x && x.earned && !x.got) { key = 'b:' + x.id; pts = x.pts; what = x.name; } }
  else if (t[0] === 'e') { const x = view.events.filter(y => y.id === t[1])[0]; if (x && x.ready) { key = 'e:' + x.id; pts = x.bonus; what = x.name; } }
  else if (t[0] === 'x') { const x = view.boosts.filter(y => y.claimId === t[1])[0]; if (x && x.ready) { key = 'x:' + x.claimId; pts = x.bonus; what = x.name; } }
  if (!key) return { ok: false, error: 'invalid', message: 'That is not ready to collect (or you already collected it).' };
  if (m.got[key] === undefined) {
    m.got[key] = pts; rwSave_(f, m);
    log_(c, '', f['Finder ID'], 'reward-collect', '', key + ' +' + pts, what);
  }
  return myPayouts_(c);
}
// Spend points. The cost and the rules come from the saved config, never from the app. Points are held at once; declining gives them back.
function rewardClaim_(c, body) {
  if (!rwReady_()) return RW_SETUP;
  const f = findFinder_(c.id);
  if (!f) return { ok: false, error: 'not-found' };
  if (!gameOn_(f)) return { ok: false, error: 'off', message: 'Rewards are switched off.' };
  const bad = m => ({ ok: false, error: 'invalid', message: m });
  const cfg = rwCfg_(), r = cfg.rewards.filter(x => x.id === clean_(body.rewardId, 40) && x.on)[0];
  if (!r) return bad('That reward is not available any more.');
  const mine = rwFinderMine_(c), m = rwMine_(f), today = nowLocal_().date, month = today.slice(0, 7);
  const balance = rwLifetime_(f, mine) + rwEarnedExtra_(m) - rwSpent_(m);
  if (balance < r.cost) return bad('You need ' + (r.cost - balance) + ' more points for this one.');
  if (r.limit && m.claims.filter(x => x.rid === r.id && x.status !== 'declined' && String(x.at).slice(0, 7) === month).length >= r.limit) return bad('You have used this one for the month.');
  if (m.claims.some(x => x.rid === r.id && x.status === 'pending')) return bad('This one is already waiting for approval.');
  const auto = cfg.auto, doneAlready = r.kind === 'cash' ? rwMonthSpent_(m, 'cash', month) : 0;
  let ok = auto.on && !r.needsOk && (r.kind === 'perk' ? auto.perks : r.kind === 'boost' ? auto.boosts : (auto.cash && doneAlready + r.cash <= auto.cashCap));
  const now = nowIso_(), claim = { id: newId_('K'), rid: r.id, name: r.name, kind: r.kind, cost: r.cost, cash: r.cash || 0, at: now, status: 'pending' };
  if (ok) { claim.status = r.kind === 'cash' ? 'owed' : 'done'; claim.by = 'auto'; claim.decided = now; if (r.kind === 'boost' && r.hours) claim.until = new Date(Date.now() + r.hours * 3600000).toISOString(); }
  m.claims.push(claim); if (m.claims.length > 200) m.claims = m.claims.slice(-200);
  rwSave_(f, m);
  log_(c, '', f['Finder ID'], 'reward-claim', '', r.name + ' (' + r.cost + ' pts) ' + claim.status, ok ? 'auto-accepted' : 'waiting for you');
  return myPayouts_(c);
}
// Admin side.
function rwFinderName_(f) { return f['Name'] || f['Username'] || f['Finder ID']; }
function adminRewards_() {
  const cfg = rwCfg_(), queue = [], owed = [];
  readTab_(TAB.finders).rows.forEach(f => {
    const m = rwMine_(f);
    m.claims.forEach(c => {
      const item = { finderId: f['Finder ID'], finder: rwFinderName_(f), claimId: c.id, name: c.name, kind: c.kind, cost: c.cost, cash: c.cash || 0, at: c.at, status: c.status };
      if (c.status === 'pending') queue.push(item);
      if (c.status === 'owed') owed.push(item);
    });
  });
  const by = (a, b) => (a.at < b.at ? -1 : 1);
  return { ok: true, config: cfg, queue: queue.sort(by), owed: owed.sort(by), defaults: RW_DEFAULT, isDefault: !getSetting_('rewards_json', '') };
}
function adminSetRewards_(c, body) {
  const r = rwClean_(body.config);
  if (r.error) return { ok: false, error: 'invalid', message: r.error };
  setSetting_(c, 'rewards_json', JSON.stringify(r.cfg));
  return adminRewards_();
}
function adminRewardDecide_(c, body) {
  if (!rwReady_()) return RW_SETUP;
  const f = findFinder_(clean_(body.finderId, 40));
  if (!f) return { ok: false, error: 'not-found' };
  const m = rwMine_(f), cl = m.claims.filter(x => x.id === clean_(body.claimId, 40))[0];
  if (!cl || cl.status !== 'pending') return { ok: false, error: 'invalid', message: 'That one is not waiting any more.' };
  const now = nowIso_();
  if (body.approve === true) {
    cl.status = cl.kind === 'cash' ? 'owed' : 'done';
    if (cl.kind === 'boost') { const r = rwCfg_().rewards.filter(x => x.id === cl.rid)[0]; if (r && r.hours) cl.until = new Date(Date.now() + r.hours * 3600000).toISOString(); }
  } else cl.status = 'declined';
  cl.decided = now; cl.by = 'admin';
  rwSave_(f, m);
  log_(c, '', f['Finder ID'], 'reward-decide', 'pending', cl.status, cl.name);
  return adminRewards_();
}
function adminRewardPaid_(c, body) {
  if (!rwReady_()) return RW_SETUP;
  const f = findFinder_(clean_(body.finderId, 40));
  if (!f) return { ok: false, error: 'not-found' };
  const m = rwMine_(f), cl = m.claims.filter(x => x.id === clean_(body.claimId, 40))[0];
  if (!cl || cl.status !== 'owed') return { ok: false, error: 'invalid', message: 'That bonus is not waiting to be paid.' };
  cl.status = 'paid'; cl.paidAt = nowIso_();
  rwSave_(f, m);
  log_(c, '', f['Finder ID'], 'reward-paid', 'owed', 'paid', cl.name + ' $' + cl.cash);
  return adminRewards_();
}
function adminRewardBonus_(c, body) {
  if (!rwReady_()) return RW_SETUP;
  const f = findFinder_(clean_(body.finderId, 40));
  if (!f) return { ok: false, error: 'not-found' };
  const pts = Number(body.points), note = clean_(body.note, 80);
  if (!(pts % 1 === 0 && pts >= 1 && pts <= 5000)) return { ok: false, error: 'invalid', message: 'A bonus is 1 to 5000 whole points.' };
  const m = rwMine_(f);
  m.bonus.push({ id: newId_('G'), pts: pts, note: note, at: nowIso_() }); if (m.bonus.length > 100) m.bonus = m.bonus.slice(-100);
  rwSave_(f, m);
  log_(c, '', f['Finder ID'], 'reward-bonus', '', '+' + pts, note);
  return adminRewards_();
}

/* ---------- money goals, weekly streak, weekly challenge and badges ---------- */
const CHALLENGES = [
  { id: 'send3', text: 'Send 3 leads this week', target: 3 },
  { id: 'days2', text: 'Send leads on 2 different days', target: 2 },
  { id: 'nego1', text: 'Send 1 lead you negotiated', target: 1 },
  { id: 'send5', text: 'Send 5 leads this week', target: 5 }
];
function localDay_(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  try { return Utilities.formatDate(d, cfg_('timezone'), 'yyyy-MM-dd'); } catch (e) { return d.toISOString().slice(0, 10); }
}
// The Monday that starts the week a yyyy-MM-dd day is in.
function mondayOf_(day) {
  const d = new Date(day + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
  return d.toISOString().slice(0, 10);
}
function weekBefore_(monday) { const d = new Date(monday + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 7); return d.toISOString().slice(0, 10); }
// Your own pick for one week, if you made one. It stops applying by itself when the week ends.
function challengePick_(week) {
  try { const v = JSON.parse(getSetting_('challenge_pick', '') || 'null'); return v && v.week === week ? v : null; } catch (e) { return null; }
}
function challengeFor_(week) {
  const pick = challengePick_(week);
  if (pick && pick.id === 'custom') return { id: 'custom', text: pick.text, target: pick.target, manual: true };
  const chosen = pick && CHALLENGES.filter(x => x.id === pick.id)[0];
  const n = Math.round(new Date(week + 'T12:00:00Z').getTime() / (7 * 86400000));      // rotates every Monday
  const c = chosen || CHALLENGES[n % CHALLENGES.length];
  return { id: c.id, text: c.text, target: c.target, manual: !!chosen };
}
function weekProgress_(challenge, rows) {
  if (challenge.id === 'days2') { const days = {}; rows.forEach(r => { days[localDay_(r['Submitted At'])] = 1; }); return Object.keys(days).length; }
  if (challenge.id === 'nego1') return rows.filter(r => r['Listing Type'] && r['Listing Type'] !== LISTING_TYPES.sent && r['Listing Type'] !== 'sent').length;
  return rows.length;
}
// Weeks in a row with at least one lead. The week still in progress never breaks it.
function streakFor_(rows, week) {
  const had = {}; rows.forEach(r => { const d = localDay_(r['Submitted At']); if (d) had[mondayOf_(d)] = 1; });
  let w = had[week] ? week : weekBefore_(week), n = 0;
  while (had[w]) { n++; w = weekBefore_(w); }
  return { weeks: n, sentThisWeek: !!had[week] };
}
// Money made = finder fees plus negotiation pay, paid or not.
function made_(mine) { return Math.round((sumPay_(mine.filter(hasPay_).map(payRow_)).earned + negTotals_(mine).earned) * 100) / 100; }
function goalOf_(f) { try { const g = JSON.parse((f && f['Goal']) || 'null'); return g && g.amount > 0 ? g : null; } catch (e) { return null; } }
function goalView_(f, made) {
  const g = goalOf_(f);
  if (!g) return null;
  const extra = g.extra || [];
  const stones = [0.25, 0.5, 0.75, 1].map(q => Math.round(g.amount * q)).concat(extra).sort((a, b) => a - b).filter((v, i, all) => v > 0 && v !== all[i - 1]);
  return { name: g.name, amount: g.amount, progress: Math.max(0, Math.round((made - g.base) * 100) / 100), extra: extra, stones: stones, seen: g.seen || 0 };
}
// The latest money you sent this finder, shown to them once as "Money just landed" (only if it is from the last 14 days).
function payday_(f, mine) {
  const ev = [];
  mine.forEach(r => {
    const what = r['Model'] || ('Link from ' + r['Source Site']);
    if (r['Paid At'] && parseFloat(r['Pay Amount']) > 0) ev.push({ at: r['Paid At'], amount: parseFloat(r['Pay Amount']), title: what });
    if (r['Neg Paid At'] && parseFloat(r['Neg Pay']) > 0) ev.push({ at: r['Neg Paid At'], amount: parseFloat(r['Neg Pay']), title: what });
  });
  if (!ev.length) return null;
  ev.sort((a, b) => (a.at < b.at ? 1 : -1));
  const last = new Date(ev[0].at).getTime();
  if (!(Date.now() - last < 14 * 86400000) || String((f && f['Payday Seen']) || '') >= ev[0].at) return null;
  const batch = ev.filter(e => last - new Date(e.at).getTime() < 10 * 60000);      // everything paid in the same go
  return { at: ev[0].at, amount: Math.round(batch.reduce((a, e) => a + e.amount * 100, 0)) / 100, title: batch[0].title, count: batch.length };
}
function game_(f, mine) {
  const week = mondayOf_(nowLocal_().date), ch = challengeFor_(week);
  const thisWeek = mine.filter(r => { const d = localDay_(r['Submitted At']); return d && mondayOf_(d) === week; });
  const made = made_(mine), bought = deals_(mine), streak = streakFor_(mine, week);
  const badges = [['1st', 'First deal', bought >= 1], ['10', 'Ten deals', bought >= 10], ['$100', 'Made', made >= 100], ['4w', 'Streak', streak.weeks >= 4], ['$500', 'Made', made >= 500], ['25', 'Deals', bought >= 25]]
    .map(b => ({ mark: b[0], label: b[1], got: b[2] }));
  const values = points_();
  return { points: pointsFor_(f, mine, values), ways: POINT_KINDS.map(k => ({ label: k.label, value: values[k.id] })).filter(k => k.value > 0), visitDue: !!f && f['Visit Last'] !== nowLocal_().date, recent: recentPoints_(f, mine, values), levels: levels_(),
    made: made, goal: goalView_(f, made), payday: payday_(f, mine), streak: streak, badges: badges,
    challenge: { text: ch.text, target: ch.target, done: Math.min(weekProgress_(ch, thisWeek), ch.target) },
    rw: rewardsSafe_(f, mine) };
}
// A problem in the new rewards must never stop the old points screen from loading.
function rewardsSafe_(f, mine) { try { return rewardsView_(f, mine, rwLifetime_(f, mine)); } catch (e) { return null; } }
function setGoal_(c, body) {
  const f = findFinder_(c.id);
  if (!f) return { ok: false, error: 'not-found' };
  if (!gameOn_(f)) return { ok: false, error: 'off', message: 'Goals are switched off.' };
  if (body.clear === true) { setCells_(TAB.finders, f._row, { 'Goal': '' }); return myPayouts_(c); }
  const bad = m => ({ ok: false, error: 'invalid', message: m });
  const name = clean_(body.name, 40), amount = Number(body.amount);
  if (!name) return bad('Say what you are saving for.');
  if (!(amount % 1 === 0 && amount >= 10 && amount <= 100000)) return bad('Pick a goal from $10 to $100,000, in whole dollars.');
  const extra = (Array.isArray(body.extra) ? body.extra : []).map(Number);
  if (extra.length > 6 || !extra.every(v => v % 1 === 0 && v > 0 && v < amount)) return bad('Your own milestones must be whole dollars below the goal (up to 6).');
  const old = goalOf_(f), made = made_(readTab_(TAB.finds).rows.filter(r => r['Finder ID'] === c.id));
  // Editing a goal keeps its progress. A new one (or the next one after finishing) starts at $0.
  const keep = old && body.fresh !== true;
  const base = keep ? old.base : made;
  const g = { name: name, amount: amount, extra: extra, base: base, seen: keep ? Math.min(old.seen || 0, Math.max(0, made - base), amount) : 0 };
  setCells_(TAB.finders, f._row, { 'Goal': JSON.stringify(g) });
  return myPayouts_(c);
}
// Remembers what has already been celebrated, so each pop-up shows once on every device.
function gameSeen_(c, body) {
  const f = findFinder_(c.id);
  if (!f) return { ok: false, error: 'not-found' };
  if (!gameOn_(f)) return { ok: true };
  // One visit point a day, never for your own preview of a finder.
  const today = nowLocal_().date;
  if (body.visit === true && c.actor !== 'admin' && f['Visit Last'] !== today) setCells_(TAB.finders, f._row, { 'Visit Days': String((parseInt(f['Visit Days'], 10) || 0) + 1), 'Visit Last': today });
  const g = goalOf_(f), stone = Number(body.stone);
  if (g && stone > (g.seen || 0) && stone <= g.amount) { g.seen = stone; setCells_(TAB.finders, f._row, { 'Goal': JSON.stringify(g) }); }
  const at = clean_(body.payday, 30);
  if (/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(at) && at > String(f['Payday Seen'] || '')) setCells_(TAB.finders, f._row, { 'Payday Seen': at });
  return { ok: true };
}
function gameAdmin_() {
  const week = mondayOf_(nowLocal_().date);
  return { points: points_(), kinds: POINT_KINDS, levels: levels_(), week: week, challenge: challengeFor_(week), choices: CHALLENGES };
}
function adminSetGame_(c, body) {
  const bad = m => ({ ok: false, error: 'invalid', message: m });
  const week = mondayOf_(nowLocal_().date);
  let lv = null, pick, pts;
  if (body.points !== undefined) {
    const want = body.points || {};
    pts = {};
    for (const k of POINT_KINDS) { const n = Number(want[k.id]); if (!(n % 1 === 0 && n >= 0 && n <= 1000)) return bad('Points must be whole numbers from 0 to 1000.'); pts[k.id] = n; }
    if (!(pts.delivered >= pts.negotiated && pts.negotiated >= pts.lead)) return bad('Keep more work worth more: delivered at least negotiated, negotiated at least a plain link.');
  }
  // Both parts are checked before either is saved.
  if (body.levels !== undefined) { lv = cleanLevels_(body.levels); if (!lv) return bad('Give each level a name, and make each one need more buys than the one before.'); }
  if (body.challenge !== undefined) {
    const ch = body.challenge || {};
    if (ch.id === 'auto') pick = '';
    else if (ch.id === 'custom') {
      const text = clean_(ch.text, 80), target = Number(ch.target);
      if (!text || !(target % 1 === 0 && target >= 1 && target <= 50)) return bad('A custom challenge needs a short description and a number of leads from 1 to 50.');
      pick = JSON.stringify({ week: week, id: 'custom', text: text, target: target });
    } else if (CHALLENGES.some(x => x.id === ch.id)) pick = JSON.stringify({ week: week, id: ch.id });
    else return bad('Unknown challenge.');
  }
  if (lv) setSetting_(c, 'levels_json', JSON.stringify(lv));
  if (pts) setSetting_(c, 'points_json', JSON.stringify(pts));
  if (pick !== undefined) setSetting_(c, 'challenge_pick', pick);
  return { ok: true, game: gameAdmin_() };
}
// Anonymous leaderboard: ranks and bought counts only. Other finders' names, pay and leads are never included.
function myBoard_(c, rows) {
  if (!opt_('show_leaderboard')) return { top: [], you: null, total: 0 };
  const counts = {};
  (rows || readTab_(TAB.finds).rows).forEach(r => { if (isDeal_(r)) counts[r['Finder ID']] = (counts[r['Finder ID']] || 0) + 1; });
  const ids = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || (a < b ? -1 : 1));
  const top = ids.slice(0, 5).map((id, i) => ({ rank: i + 1, bought: counts[id], you: id === c.id }));
  const at = ids.indexOf(c.id);
  return { top: top, you: at >= 0 ? { rank: at + 1, bought: counts[c.id] } : null, total: ids.length };
}
// Payout requests. A request is only a note to you: it never moves money and never changes what is owed.
// It stays open until ANY payment to that finder is recorded after it (or nothing is owed), so no payment path has to remember to close it.
function owing_(mine) { return Math.round((sumPay_(mine.filter(hasPay_).map(payRow_)).owing + negTotals_(mine).owing) * 100) / 100; }
// A request behaves exactly as it always has (ANY payment after it closes it) until you part pay it. The first part payment saves how much was asked for and how much had been sent by then
// ("Payout Req Amount" / "Payout Req Base"); from then on it stays open until the asked-for amount has been sent. That is worked out from what is paid now, so undoing a payment reopens it.
function openRequest_(f, mine) {
  const at = f ? String(f['Payout Req At'] || '') : '';
  if (!at) return null;
  const asked = cents_(f['Payout Req Amount']);
  if (asked > 0) {
    const sent = Math.max(0, paidTotalCents_(mine) - cents_(f['Payout Req Base'])), left = Math.min(asked - sent, Math.round(owing_(mine) * 100));
    return left > 0 ? { at: at, email: f['Payout Req Email'] || '', amount: left / 100, requested: asked / 100, sent: Math.min(sent, asked) / 100 } : null;
  }
  if (mine.some(r => String(r['Paid At'] || '') >= at || String(r['Neg Paid At'] || '') >= at)) return null;
  const amount = owing_(mine);
  return amount > 0 ? { at: at, email: f['Payout Req Email'] || '', amount: amount } : null;
}
// Payout emails go to the address the scout confirmed for this request. Sent after the lock is released; a mail failure never undoes a request or a payment.
function payMail_(to, subject, text) {
  if (!to) return;
  const send = () => { try { mailOut_(to, subject, text, ''); } catch (e) { log2_('PAYOUT EMAIL FAILED: ' + ((e && e.message) || e)); } };
  if (DEFER_) DEFER_.push(send); else send();
}
// Called after any payment is recorded. Once a requested payout leaves nothing owing, the scout gets ONE "sent" email and the request is cleared.
function payoutPaid_(finderId) {
  const f = findFinder_(finderId), at = f ? String(f['Payout Req At'] || '') : '';
  if (!at) return false;
  const mine = readTab_(TAB.finds).rows.filter(r => r['Finder ID'] === finderId);
  const asked = cents_(f['Payout Req Amount']);
  if (asked > 0) {
    // A request that remembers its amount closes once that amount has been sent (a part payment leaves it open).
    if (openRequest_(f, mine)) return false;
    const sent = Math.max(0, paidTotalCents_(mine) - cents_(f['Payout Req Base']));
    if (!sent) return false;
    setCells_(TAB.finders, f._row, { 'Payout Req At': '', 'Payout Req Amount': '', 'Payout Req Base': '' });
    payMail_(f['Payout Req Email'], 'Your payout has been sent', 'Hi ' + f['Name'] + ',\n\nYour payout of $' + (sent / 100).toFixed(2) + ' has been sent by e-Transfer to this email address.\n\nPlease open the portal, check your bank, and confirm it arrived with a screenshot of the deposit.' + portalLine_() + '\n\nThank you for scouting.');
    return true;
  }
  if (owing_(mine) > 0) return false;
  const cents = mine.reduce((a, r) => a + (String(r['Paid At'] || '') >= at ? Math.round((parseFloat(r['Pay Amount']) || 0) * 100) : 0) + (String(r['Neg Paid At'] || '') >= at ? Math.round((parseFloat(r['Neg Pay']) || 0) * 100) : 0), 0);
  if (!cents) return false;
  setCells_(TAB.finders, f._row, { 'Payout Req At': '' });
  payMail_(f['Payout Req Email'], 'Your payout has been sent', 'Hi ' + f['Name'] + ',\n\nYour payout of $' + (cents / 100).toFixed(2) + ' has been sent by e-Transfer to this email address.\n\nPlease open the portal, check your bank, and confirm it arrived with a screenshot of the deposit.' + portalLine_() + '\n\nThank you for scouting.');
  return true;
}
function payoutRequest_(c, body) {
  const email = clean_(body.email, 120);
  if (!/^[A-Za-z0-9][^@\s,;<>"]*@[^@\s,;<>"]+\.[A-Za-z]{2,}$/.test(email)) return { ok: false, error: 'invalid', message: 'Enter a valid email address.' };
  const f = findFinder_(c.id);
  if (!f) return { ok: false, error: 'not-found' };
  const mine = readTab_(TAB.finds).rows.filter(r => r['Finder ID'] === c.id);
  const open = openRequest_(f, mine);
  if (open) return { ok: true, already: true, request: open };          // a double tap or a resend never makes a second request
  const amount = owing_(mine);
  if (!(amount > 0)) return { ok: false, error: 'invalid', message: 'There is nothing to pay out right now.' };
  // No minimum: a finder is asked to request at min_payout but may request any time they are owed something.
  const at = nowIso_();
  setCells_(TAB.finders, f._row, { 'Payout Req At': at, 'Payout Req Email': email });
  log_(c, '', c.id, 'payout_requested', '', '$' + amount.toFixed(2), email);
  payMail_(email, 'We got your payout request', 'Hi ' + f['Name'] + ',\n\nWe got your request for $' + amount.toFixed(2) + '. Expect your money in 1 to 7 days by e-Transfer to this email address.\n\nIf you did not ask for this, reply to this email.');
  notifyAdmin_('Payout requested', f['Name'] + ' asked for $' + amount.toFixed(2) + '. Open Payouts for the email.');
  return { ok: true, request: { at: at, email: email, amount: amount } };
}
function myPayouts_(c) {
  const mine = readTab_(TAB.finds).rows.filter(r => r['Finder ID'] === c.id);
  const list = mine.filter(hasPay_).map(payRow_).sort((a, b) => (a.date < b.date ? 1 : -1));
  const all = readTab_(TAB.finds).rows, st = statsFor_(mine);
  const now = nowIso_(), rates = {};
  Object.keys(DEFAULT_RATES).forEach(k => { rates[k] = rateFor_(k, now); });             // today's pay, for the briefing screen
  const me = findFinder_(c.id);
  return { ok: true, payments: paysFor_(c.id), payout: { open: openRequest_(me, mine), email: me ? me['Payout Req Email'] || me['Email'] || '' : '', min: opt_('min_payout') }, rates: rates, items: list, totals: sumPay_(list), neg: negTotals_(mine), stats: st, level: levelFor_(deals_(mine)), board: gameOn_(me) ? myBoard_(c, all) : { top: [], you: null, total: 0 }, game: gameOn_(me) ? game_(me, mine) : null };
}
function adminPayouts_() {
  const rows = readTab_(TAB.finds).rows;
  const finders = readTab_(TAB.finders).rows;
  const out = finders.map(f => {
    const mine = rows.filter(r => r['Finder ID'] === f['Finder ID']);
    const list = mine.filter(hasPay_).map(payRow_).sort((a, b) => (a.date < b.date ? 1 : -1));
    // What a payment would add to Expenses right now: everything owed except fees on devices you bought, and pay already in there.
    // A lead you part paid already has its sent part in Expenses (when it was counted there), so only what is left to send is new.
    const feeNew = r => hasPay_(r) && !r['Paid At'] && r['Purchased'] !== 'yes' ? (!r['Pay Expense ID'] ? cents_(r['Pay Amount']) : feePartCents_(r) > 0 ? cents_(r['Pay Amount']) - feePartCents_(r) : 0) : 0;
    const negNew = r => r['Neg Pay'] && !r['Neg Paid At'] ? (!r['Neg Expense ID'] ? cents_(r['Neg Pay']) : negPartCents_(r) > 0 && !isImported_(r['Neg Expense ID']) ? cents_(r['Neg Pay']) - negPartCents_(r) : 0) : 0;
    const toExpense = mine.reduce((a, r) => a + feeNew(r) + negNew(r), 0);
    const inCost = mine.reduce((a, r) => a + (r['Purchased'] === 'yes' && !r['Paid At'] && !r['Pay Expense ID'] ? cents_(r['Pay Amount']) - feePartCents_(r) : 0), 0);
    return { finderId: f['Finder ID'], name: f['Name'], username: f['Username'] || '', email: f['Payout Req Email'] || f['Email'] || '', request: openRequest_(f, mine), items: list, totals: sumPay_(list), neg: negTotals_(mine), stats: statsFor_(mine), split: { toExpense: toExpense / 100, inCost: inCost / 100 }, queue: queueView_(payQueue_(mine)) };
  });
  return { ok: true, payments: adminPays_(), finders: out, expenses: opt_('log_expenses') ? Object.assign({ ready: !!expTab_() }, scoutMonth_(rows)) : null };
}
function adminScoreboard_(pay) {
  const p = (pay || adminPayouts_()).finders.map(f => ({ finderId: f.finderId, name: f.name, username: f.username, sent: f.stats.sent, accepted: f.stats.accepted, rejected: f.stats.rejected, bought: f.stats.bought,
    acceptRate: (f.stats.accepted + f.stats.rejected) ? Math.round(100 * f.stats.accepted / (f.stats.accepted + f.stats.rejected)) : 0, earned: f.totals.earned, owing: f.totals.owing }));
  p.sort((a, b) => b.bought - a.bought || b.accepted - a.accepted || b.sent - a.sent);
  return { ok: true, board: p };
}
function adminRates_() {
  const now = nowIso_();
  const cur = {}; Object.keys(DEFAULT_RATES).forEach(k => { cur[k] = rateFor_(k, now); });
  const hist = rateTable_().sort((a, b) => (a['Effective From'] < b['Effective From'] ? 1 : -1)).map(r => ({ tier: r['Tier'], amount: r['Amount CAD'], from: r['Effective From'], by: r['Set By'] }));
  return { ok: true, current: cur, labels: LISTING_TYPES, history: hist };
}
function adminSetRate_(c, body) {
  const key = clean_(body.tier, 20);
  if (!DEFAULT_RATES.hasOwnProperty(key)) return { ok: false, error: 'invalid', message: 'Unknown pay tier.' };
  const amt = money_(body.amount, 500);
  if (amt === null) return { ok: false, error: 'invalid', message: 'Enter the new pay as a number (0 to 500).' };
  const now = nowIso_();
  const old = rateFor_(key, now);
  if (parseFloat(amt) === old) return { ok: true, unchanged: true };
  appendObj_(TAB.rates, { 'Tier': key, 'Label': LISTING_TYPES[key], 'Amount CAD': amt, 'Effective From': now, 'Set By': c.actorId || 'admin', 'Row ID': newId_('R') });
  log_(c, '', '', 'rate_changed', LISTING_TYPES[key] + ' $' + old, '$' + amt, 'applies to purchases from now on');
  return { ok: true };
}


/* ---------- price guide (targets, add-on amounts, deductions) kept in Finder Settings so you can edit it from the portal ---------- */
const GUIDE_KEY = 'price_guide';
const GUIDE_KINDS = ['Phone', 'PC / Laptop', 'Accessory'];
const GUIDE_CFG_KEYS = ['colorLo', 'colorHi', 'storStep', 'tbLo', 'tbHi', 'maxOff'];
function guideNum_(v, hi) { const n = parseFloat(String(v === undefined || v === null ? '' : v).replace(/[$,\s]/g, '')); return isNaN(n) || n < 0 || n > hi ? null : Math.round(n * 100) / 100; }
function guideClean_(g) {
  const bad = m => ({ ok: false, error: 'invalid', message: m });
  if (!g || typeof g !== 'object' || !Array.isArray(g.items) || !g.cfg || typeof g.cfg !== 'object') return bad('The price guide is not in the right shape.');
  if (g.items.length < 1 || g.items.length > 200) return bad('Keep between 1 and 200 models in the guide.');
  const items = [], seen = {};
  for (let i = 0; i < g.items.length; i++) {
    const it = g.items[i] || {}, n = clean_(it.n, 80);
    if (!n) return bad('Row ' + (i + 1) + ' needs a name.');
    if (seen[n.toLowerCase()]) return bad('"' + n + '" is in the guide twice.');
    seen[n.toLowerCase()] = 1;
    const a = (Array.isArray(it.a) ? it.a : []).map(x => clean_(x, 40).toLowerCase().replace(/[^a-z0-9+ ]+/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 6);
    if (!a.length) return bad('"' + n + '" needs at least one match word (what a finder might type).');
    const lo = guideNum_(it.lo, 20000), hi = guideNum_(it.hi, 20000);
    if (lo === null || hi === null || hi < lo) return bad('"' + n + '": enter the low and high price as numbers (high at least the low).');
    if (GUIDE_KINDS.indexOf(it.k) < 0) return bad('"' + n + '": pick the item type.');
    items.push({ n: n, a: a, lo: lo, hi: hi, low: it.low === true, k: it.k, note: clean_(it.note, 200) });
  }
  const cfg = {};
  for (const k of GUIDE_CFG_KEYS) { const v = guideNum_(g.cfg[k], 2000); if (v === null) return bad('Add-on amount "' + k + '" must be a number.'); cfg[k] = v; }
  if (cfg.colorHi < cfg.colorLo || cfg.tbHi < cfg.tbLo) return bad('In each add-on range the high amount must be at least the low amount.');
  const list = x => (Array.isArray(x) ? x : []).map(v => clean_(v, 200)).filter(Boolean).slice(0, 20);
  const out = { items: items, cfg: cfg, addNotes: list(g.addNotes), deductNotes: list(g.deductNotes) };
  if (JSON.stringify(out).length > 40000) return bad('The guide is too long. Remove some models or shorten notes.');
  return { ok: true, guide: out };
}
/* The "Finder Price Guide" tab is a copy of the models that you can also type into. Save on the site writes it. If you change the tab by hand,
   the script notices (it remembers a fingerprint of what it last wrote) and uses your rows. A row with a mistake never reaches finders: the last good guide stays. */
const GUIDE_SIG_KEY = 'price_guide_sheet_sig';
const GUIDE_CFG_DEFAULT = { colorLo: 10, colorHi: 15, storStep: 20, tbLo: 25, tbHi: 45, maxOff: 150 };
// Match words made from a model name, for rows where you left them empty. Same rules as matchWords() in finder-app.js.
function autoWords_(name) {
  const norm = t => String(t || '').toLowerCase().replace(/[^a-z0-9+ ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const paren = (/\(([^)]*)\)/.exec(String(name)) || [])[1] || '';
  const spec = /only/i.test(paren) ? '' : norm(paren);
  const full = norm(String(name).replace(/\([^)]*\)/g, ' ') + ' ' + spec);
  let short = full.replace(/^(?:(?:samsung|galaxy|google|microsoft|asus|apple) )+/, '');
  if (short.length < 2 || /^\d+\+?$/.test(short)) short = full;
  const out = [short];
  if (/\+/.test(short)) out.push(short.replace(/\s*\+/g, ' plus').replace(/\s+/g, ' ').trim());
  const z = /^z (flip|fold) ?(\d+.*)$/.exec(short); if (z) out.push(z[1] + ' ' + z[2]);
  return out.map(x => x.slice(0, 40).trim()).filter(Boolean);
}
function guideKind_(v, name) {
  const t = String(v || '').trim().toLowerCase();
  if (t) return GUIDE_KINDS.filter(k => k.toLowerCase() === t)[0] || (/^(pc|laptop|computer)s?$/.test(t) ? 'PC / Laptop' : /^phones?$/.test(t) ? 'Phone' : /^accessor/.test(t) ? 'Accessory' : String(v));
  return /laptop|macbook|surface|vivobook|rtx|gtx|\bpc\b/i.test(name) ? 'PC / Laptop' : /iphone|pixel|galaxy|samsung|\bs\d\d\b/i.test(name) ? 'Phone' : 'Accessory';
}
// Reads the tab without ever changing it. null = no tab yet.
function guideSheet_() {
  let s;
  try { s = tab_(TAB.guide); } catch (e) { return null; }
  const want = TAB_HEADERS[TAB.guide];
  const v = s.getDataRange().getValues();
  const head = (v[0] || []).map(x => str_(x).trim());
  const headOk = want.every((h, i) => head[i] === h);
  const rows = [];
  for (let i = 1; i < v.length; i++) {
    const r = want.map((h, j) => str_(v[i][j]).trim());
    if (r.some(x => x !== '')) rows.push({ row: i + 1, c: r });
  }
  const blank = !head.some(x => x !== '') && !rows.length;
  return { sheet: s, headOk: headOk, blank: blank, rows: rows, last: v.length, sig: rows.length ? sha256_(JSON.stringify(rows.map(r => r.c))) : '' };
}
function guideFromRows_(rows, base) {
  const items = rows.map(r => {
    const c = r.c, name = c[0], words = c[4].split(',').map(x => x.trim()).filter(Boolean);
    return { n: name, lo: c[1], hi: c[2] === '' ? c[1] : c[2], k: guideKind_(c[3], name), a: words.length ? words : autoWords_(name), note: c[5], low: /^(yes|y|true|x|1|low)$/i.test(c[6]) };
  });
  return guideClean_({ items: items, cfg: base ? base.cfg : GUIDE_CFG_DEFAULT, addNotes: base ? base.addNotes : [], deductNotes: base ? base.deductNotes : [] });
}
function savedGuide_() {
  const raw = getSetting_(GUIDE_KEY, '');
  if (!raw || !String(raw).trim()) return null;
  try { const g = guideClean_(JSON.parse(raw)); return g.ok ? g.guide : null; } catch (e) { return null; }
}
// Targets that changed in the last PRICE_NEW_DAYS days, one line per model: the price before the first of those changes and the price now.
const PRICE_NEW_DAYS = 7, PRICE_LOG_KEY = 'price_changes';       // one row in Finder Settings, so no extra sheet tab
function priceLog_() {
  const since = new Date(Date.now() - PRICE_NEW_DAYS * 86400000).toISOString();
  try { return JSON.parse(getSetting_(PRICE_LOG_KEY, '[]')).filter(r => r.at >= since); } catch (e) { return []; }
}
function priceChanges_() {
  const by = new Map();
  priceLog_().forEach(r => {                                          // saved oldest first
    const was = by.get(r.model);
    by.set(r.model, Object.assign({}, r, was ? { oldLo: was.oldLo, oldHi: was.oldHi } : {}));
  });
  return Array.from(by.values()).filter(x => x.oldLo !== x.lo || x.oldHi !== x.hi).sort((a, b) => (a.at < b.at ? 1 : -1));
}
// Compares what you are saving with what you saved last (so edits typed into the sheet tab are noticed too, once saved from the site).
function recordPriceChanges_(c, before, after, body) {
  if (!before) return 0;                                              // first ever save: nothing to compare with
  const was = {}; before.items.forEach(x => { was[x.n] = x; });
  const changed = after.items.filter(x => !was[x.n] || was[x.n].lo !== x.lo || was[x.n].hi !== x.hi);
  if (!changed.length) return 0;
  const now = nowIso_(), note = clean_(body.changeNote, 200);
  let log = priceLog_().concat(changed.map(x => { const o = was[x.n]; return { id: newId_('P'), at: now, model: x.n, oldLo: o ? o.lo : null, oldHi: o ? o.hi : null, lo: x.lo, hi: x.hi, note: note }; }));
  while (JSON.stringify(log).length > 45000) log.shift();             // a sheet cell holds 50,000 characters
  setSettingRow_(PRICE_LOG_KEY, JSON.stringify(log));
  if (body.announce === true) {
    const money = (lo, hi) => (lo === hi ? '$' + lo : '$' + lo + ' to $' + hi);
    const lines = changed.slice(0, 20).map(x => x.n + ': ' + (was[x.n] ? money(was[x.n].lo, was[x.n].hi) + ' is now ' : 'new target ') + money(x.lo, x.hi));
    if (changed.length > 20) lines.push('...and ' + (changed.length - 20) + ' more under Price targets.');
    adminPostNews_(c, { title: 'Price targets updated', message: (note ? note + '\n' : '') + lines.join('\n') });
  }
  return changed.length;
}
function priceGuide_(admin) {
  let guide = savedGuide_();
  const info = { ready: false, fromSheet: false, sig: '', problem: '' };
  try {
    const sh = guideSheet_();
    if (sh) {
      info.ready = true; info.sig = sh.sig;
      if (!sh.blank && !sh.headOk) info.problem = 'The first row of the "' + TAB.guide + '" tab was changed. It must read: ' + TAB_HEADERS[TAB.guide].join(', ') + '.';
      else if (sh.rows.length && sh.sig !== String(getSetting_(GUIDE_SIG_KEY, ''))) {
        const g = guideFromRows_(sh.rows, guide);
        if (g.ok) { guide = g.guide; info.fromSheet = true; }
        else info.problem = 'Your changes in the "' + TAB.guide + '" tab are not in use yet: ' + g.message.replace(/Row (\d+)/, (m, n) => 'Row ' + (sh.rows[n - 1] ? sh.rows[n - 1].row : n));
      }
    }
  } catch (e) { info.problem = 'The "' + TAB.guide + '" tab could not be read.'; }
  const changes = priceChanges_();
  return admin ? { ok: true, guide: guide, sheet: info, changes: changes } : { ok: true, guide: guide, changes: changes };
}
// Writes the models to the tab in one go (creates the tab the first time). Never overwrites a tab whose first row is not ours.
function writeGuideSheet_(items) {
  const want = TAB_HEADERS[TAB.guide];
  let sh = guideSheet_();
  if (!sh) {
    if (!MEMO_.ss) MEMO_.ss = SpreadsheetApp.openById(SHEET_ID);
    const made = MEMO_.ss.insertSheet(TAB.guide);
    try { made.setFrozenRows(1); } catch (e) { }
    MEMO_.sheets[TAB.guide] = made;
    sh = guideSheet_();
  }
  if (!sh.blank && !sh.headOk) return { ok: false };
  const grid = [want].concat(items.map(x => [x.n, x.lo, x.hi, x.k, x.a.join(', '), x.note, x.low ? 'yes' : ''].map(tx_)));
  while (grid.length < sh.last) grid.push(want.map(() => ''));       // blanks out rows left over from a longer list
  const s = sh.sheet;
  if (grid.length > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), grid.length - s.getMaxRows());
  const rg = s.getRange(1, 1, grid.length, want.length);
  rg.setNumberFormat('@');
  rg.setValues(grid);
  delete MEMO_.tabs[TAB.guide];
  return { ok: true, sig: guideSheet_().sig };
}
function adminSetPriceGuide_(c, body) {
  const now = priceGuide_(true), old = now.guide;
  let val = '', summary, clean = null;
  if (body.reset !== true) {
    const g = guideClean_(body.guide);
    if (!g.ok) return g;
    clean = g.guide;
  }
  // Never wipe rows you typed into the tab that the site has not shown you.
  const unseen = now.sheet.ready && (now.sheet.fromSheet || now.sheet.problem) && body.sheetSig !== now.sheet.sig;
  if (unseen && body.overwriteSheet !== true) return { ok: false, error: 'sheet_changed', message: (now.sheet.problem || 'The "' + TAB.guide + '" tab was changed since you opened this screen.') + ' Reload the Price guide to bring in your sheet rows, or choose to overwrite the tab.' };
  if (now.sheet.ready && now.sheet.problem && body.overwriteSheet !== true) return { ok: false, error: 'sheet_changed', message: now.sheet.problem + ' Fix the tab, or choose to overwrite it.' };
  const before = savedGuide_();
  const w = writeGuideSheet_(clean ? clean.items : []);
  if (!clean) summary = 'back to the built-in guide';
  else {
    val = JSON.stringify(clean);
    const was = {}; (old ? old.items : []).forEach(x => { was[x.n] = x; });
    const ch = [];
    clean.items.forEach(x => { const o = was[x.n]; if (!o) ch.push('+' + x.n + ' ' + x.lo + '-' + x.hi); else if (o.lo !== x.lo || o.hi !== x.hi) ch.push(x.n + ' ' + o.lo + '-' + o.hi + ' to ' + x.lo + '-' + x.hi); delete was[x.n]; });
    Object.keys(was).forEach(n => ch.push('-' + n));
    summary = clean.items.length + ' models' + (ch.length ? '; ' + ch.join(', ').slice(0, 230) : '; targets unchanged (add-ons or notes edited)');
  }
  setSettingRow_(GUIDE_KEY, val);
  if (w.ok) setSettingRow_(GUIDE_SIG_KEY, w.sig);
  log_(c, '', '', 'price_guide_changed', old ? old.items.length + ' models' : 'built-in guide', summary, '');
  const changed = clean ? recordPriceChanges_(c, before, clean, body) : 0;
  return { ok: true, backedUp: w.ok, changed: changed };
}
/* ---------- price change suggestions: a finder proposes a new target, you accept or reject it. Kept in one Finder Settings row, so no new tab or column. ---------- */
const PRICE_REQ_KEY = 'price_requests', PRICE_REQ_OPEN = 10, PRICE_REQ_DONE = 30;   // open ones allowed per finder; answered ones kept
function priceReqs_() {
  try { const a = JSON.parse(getSetting_(PRICE_REQ_KEY, '[]')); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}
// Saved oldest first. Open suggestions are never dropped to make room; only old answered ones are.
function savePriceReqs_(list) {
  let done = list.filter(r => r.status !== 'pending').length;
  const keep = list.filter(r => r.status === 'pending' || done-- <= PRICE_REQ_DONE);
  while (JSON.stringify(keep).length > 45000) { const i = keep.findIndex(r => r.status !== 'pending'); if (i < 0) return false; keep.splice(i, 1); }
  setSettingRow_(PRICE_REQ_KEY, JSON.stringify(keep));
  return true;
}
// You see everyone's with real names. A finder only ever sees their own.
function priceGuideFor_(c) {
  const admin = c.role === 'admin', out = priceGuide_(admin);
  const finders = admin ? readTab_(TAB.finders).rows : [];
  out.requests = priceReqs_().filter(r => admin || r.finderId === c.id).map(r => {
    const x = Object.assign({}, r), f = finders.find(y => y['Finder ID'] === r.finderId);
    if (admin) x.who = f ? f['Name'] : r.finderId; else delete x.finderId;
    return x;
  }).reverse();
  return out;
}
function suggestPrice_(c, body) {
  const model = clean_(body.model, 80), reason = clean_(body.reason, 200);
  const lo = guideNum_(body.lo, 20000), hi = String(body.hi || '').trim() ? guideNum_(body.hi, 20000) : lo;
  if (!model) return { ok: false, error: 'invalid', message: 'Pick a model first.' };
  if (lo === null || hi === null || lo <= 0 || hi < lo) return { ok: false, error: 'invalid', message: 'Enter the prices as numbers (high at least the low).' };
  const guide = priceGuide_(true).guide;               // null until the guide is saved once: the site then shows its built-in list
  const item = guide ? guide.items.find(x => x.n === model) : null;
  if (guide && !item) return { ok: false, error: 'not-found', message: 'That model is no longer in the price targets.' };
  if (item && item.lo === lo && item.hi === hi) return { ok: false, error: 'invalid', message: 'That is already the target.' };
  if (!rateOk_(c.id, 'price_suggest', 10, 600)) return TOO_FAST;
  const list = priceReqs_();
  const mine = list.filter(r => r.finderId === c.id && r.status === 'pending');
  const old = mine.find(r => r.model === model);        // a second suggestion for the same model replaces the first
  if (!old && mine.length >= PRICE_REQ_OPEN) return { ok: false, error: 'limit', message: 'You have ' + PRICE_REQ_OPEN + ' suggestions waiting. Wait for an answer before sending more.' };
  const num = v => { const n = guideNum_(v, 20000); return n === null ? null : n; };
  const next = list.filter(r => r !== old).concat([{ id: newId_('Q'), at: nowIso_(), finderId: c.id, model: model, fromLo: item ? item.lo : num(body.fromLo), fromHi: item ? item.hi : num(body.fromHi), lo: lo, hi: hi, reason: reason, status: 'pending' }]);
  if (!savePriceReqs_(next)) return { ok: false, error: 'limit', message: 'Too many suggestions are waiting right now. Try again later.' };
  log_(c, '', c.id, 'price_suggested', item ? item.lo + '-' + item.hi : '', model + ' ' + lo + '-' + hi, reason);
  const f = findFinder_(c.id);
  sendAlert_('Price target suggestion: ' + model, (f ? f['Name'] : c.id) + ' suggests ' + lo + ' to ' + hi + ' CAD for ' + model + '. Open the Price guide tab to accept or reject it.');
  return priceGuideFor_(c);
}
function adminPriceDecide_(c, body) {
  const list = priceReqs_(), r = list.find(x => x.id === clean_(body.requestId, 40) && x.status === 'pending');
  if (!r) return { ok: false, error: 'not-found', message: 'That suggestion was already answered or replaced.' };
  const accept = body.accept === true, reply = clean_(body.reply, 200);
  if (accept) {
    const now = priceGuide_(true);
    if (!now.guide) return { ok: false, error: 'setup', message: 'Press Save price guide once, then accept this.' };
    const guide = JSON.parse(JSON.stringify(now.guide)), item = guide.items.find(x => x.n === r.model);
    if (!item) return { ok: false, error: 'not-found', message: '"' + r.model + '" is no longer in the guide. Reject this one.' };
    item.lo = r.lo; item.hi = r.hi;
    // Same path as pressing Save price guide: sheet backup, history, and the 7 day "Updated" label.
    const saved = adminSetPriceGuide_(c, { guide: guide, sheetSig: now.sheet.sig, changeNote: reply, announce: body.announce === true });
    if (!saved.ok) return saved;
  }
  r.status = accept ? 'accepted' : 'rejected'; r.reply = reply; r.doneAt = nowIso_();
  savePriceReqs_(list.filter(x => x !== r).concat([r]));
  log_(c, '', r.finderId, accept ? 'price_suggestion_accepted' : 'price_suggestion_rejected', r.model, r.lo + '-' + r.hi, reply);
  return priceGuideFor_(c);
}
function setSettingRow_(key, val) {
  const r = readTab_(TAB.settings).rows.find(x => x['Key'] === key);
  if (r) { setCell_(TAB.settings, r._row, 'Value', val); setCell_(TAB.settings, r._row, 'Updated At', nowIso_()); }
  else appendObj_(TAB.settings, { 'Key': key, 'Value': val, 'Updated At': nowIso_() });
}

/* ---------- setup: creates the finder tabs on whichever sheet SHEET_ID points to (additive only) ---------- */
function setupTabs() {
  memoReset_();
  if (SHEET_ID === 'PASTE-SHEET-ID') { log2_('NOT DONE: put your sheet ID on the SHEET_ID line at the top first.'); return { ok: false }; }
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const report = [];
  Object.keys(TAB).map(k => TAB[k]).forEach(name => {
    const want = TAB_HEADERS[name];
    let sh = ss.getSheetByName(name);
    if (!sh) {
      sh = ss.insertSheet(name);
      sh.getRange(1, 1, 1, want.length).setValues([want]);
      try { sh.setFrozenRows(1); } catch (e) { }
      report.push('created tab ' + name);
      if (name === TAB.settings) sh.getRange(2, 1, 1, 3).setValues([['consent_required', 'yes', nowIso_()]]);
      if (name === TAB.avail) sh.getRange(2, 1, 1, want.length).setValues([[newId_('V'), 'weekly', '1,2,3,4,5', '', '08:00', '15:30', '11:00-12:00', 'School (lunch is free)', 'yes', nowIso_(), 'seed']]);
      return;
    }
    const have = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0].map(str_);
    const missing = want.filter(h => have.indexOf(h) < 0);
    if (missing.length) {
      sh.getRange(1, have.length + 1, 1, missing.length).setValues([missing]);
      report.push(name + ': added columns ' + missing.join(', '));
    }
  });
  // Negotiation pay you already owed goes into Expenses now (once; a later run skips what is already there).
  memoReset_();
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const imp = importNegPay_();
    if (imp.rows) { report.push('added $' + imp.total.toFixed(2) + ' of existing negotiation pay to Expenses (' + imp.rows + ' row' + (imp.rows === 1 ? '' : 's') + ')'); bumpVer_(['all', 'g']); }
    if (imp.note) report.push(imp.note);
  } finally { lock.releaseLock(); }
  log2_(report.length ? 'SETUP DONE:\n- ' + report.join('\n- ') : 'SETUP DONE: nothing to add, everything was already in place.');
  return { ok: true, report: report };
}

/* ---------- phase 3: schedule, travel time (Google Maps), clashes ---------- */
const SCHEDULE_DEFAULTS = { home_address: '3060 Artesian Dr, Mississauga, ON', flag_origin: '3060 Artesian Dr, Mississauga, ON', buffer_minutes: '30', pickup_minutes: '15', flag_minutes: '45',
  day_start: '07:00', day_end: '21:30', lookahead_days: '14', min_notice_hours: '3', night_meetups: 'no', timezone: 'America/Toronto' };
function cfg_(k) { return getSetting_(k, SCHEDULE_DEFAULTS[k]); }
function cfgNum_(k) { const n = parseFloat(cfg_(k)); return isNaN(n) ? parseFloat(SCHEDULE_DEFAULTS[k]) : n; }
function hm_(s) { const m = /^(\d{1,2}):(\d{2})$/.exec(String(s == null ? '' : s).trim()); if (!m) return null; const h = +m[1], mi = +m[2]; return h > 23 || mi > 59 ? null : h * 60 + mi; }
// The hours scouts can book. Unless you turn on night meetups, nothing before 7:00 or after 21:30 is ever offered, whatever the day start and end settings say.
const NIGHT_START_ = 7 * 60, NIGHT_END_ = 21 * 60 + 30;
function dayBounds_() {
  let s = hm_(cfg_('day_start')), e = hm_(cfg_('day_end'));
  if (s === null) s = hm_(SCHEDULE_DEFAULTS.day_start); if (e === null) e = hm_(SCHEDULE_DEFAULTS.day_end);
  if (cfg_('night_meetups') !== 'yes') { s = Math.max(s, NIGHT_START_); e = Math.min(e, NIGHT_END_); }
  return [s, e];
}
function hmStr_(n) { return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); }
function dowOf_(d) { return new Date(d + 'T12:00:00Z').getUTCDay(); }
function addDays_(d, n) { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
function validDate_(d) { return /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(new Date(d + 'T12:00:00Z').getTime()) && new Date(d + 'T12:00:00Z').toISOString().slice(0, 10) === d; }
function nowLocal_() {
  let s;
  try { s = Utilities.formatDate(new Date(), cfg_('timezone'), 'yyyy-MM-dd HH:mm'); } catch (e) { s = new Date().toISOString().slice(0, 16).replace('T', ' '); }
  return { date: s.slice(0, 10), min: hm_(s.slice(11)) };
}
function parseLocal_(date, min) {
  try { return Utilities.parseDate(date + ' ' + hmStr_(min), cfg_('timezone'), 'yyyy-MM-dd HH:mm'); } catch (e) { return new Date(date + 'T' + hmStr_(min) + ':00Z'); }
}
function activeRules_() { return readTab_(TAB.avail).rows.filter(r => r['Active'] !== 'no'); }
function busyFor_(date, rules) {
  // Minutes of the day you are NOT available. Weekends have no rules, so they are free unless you add a block.
  const out = [], dow = String(dowOf_(date));
  rules.forEach(r => {
    let s = hm_(r['Start']), e = hm_(r['End']);
    if (r['Kind'] === 'weekly') {
      if (String(r['Days']).split(',').map(x => x.trim()).indexOf(dow) < 0 || s === null || e === null || e <= s) return;
      const open = String(r['Open Windows'] || '').split(';').map(w => w.trim()).filter(Boolean).map(w => { const p = w.split('-'); return [hm_(p[0]), hm_(p[1])]; })
        .filter(w => w[0] !== null && w[1] !== null && w[1] > w[0]).sort((a, b) => a[0] - b[0]);
      let cur = s;
      open.forEach(w => { const ws = Math.max(w[0], s), we = Math.min(w[1], e); if (we <= ws) return; if (ws > cur) out.push([cur, ws]); cur = Math.max(cur, we); });
      if (cur < e) out.push([cur, e]);
    } else if (r['Kind'] === 'block' && r['Date'] === date) {
      if (s === null || e === null) { s = 0; e = 1440; }
      if (e > s) out.push([s, e]);
    }
  });
  return out;
}
function bookedBlocks_(excludeId) {
  const pk = cfgNum_('pickup_minutes');
  return readTab_(TAB.finds).rows.filter(r => r['Find ID'] !== excludeId && r['Status'] !== 'Rejected' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(r['Meetup At'])).map(r => {
    const st = hm_(r['Meetup At'].slice(11)), t = parseInt(r['Travel Minutes'], 10) || 30;
    return { id: r['Find ID'], date: r['Meetup At'].slice(0, 10), start: st - t, end: st + pk + t, at: r['Meetup At'], who: r['Finder Name'], title: r['Model'] || r['Source Site'] };
  });
}
function bandOf_(date, min) {
  const d = dowOf_(date);
  if (d === 0 || d === 6) return 'wk';
  if (min >= 420 && min < 570) return 'am';        // 7:00-9:30 weekday rush hour
  if (min >= 930 && min < 1110) return 'pm';       // 15:30-18:30 weekday rush hour
  return 'mid';
}
function mapsMinutes_(origin, dest, when, probe) {
  const res = Maps.newDirectionFinder().setOrigin(origin).setDestination(dest).setMode(Maps.DirectionFinder.Mode.DRIVING).setDepart(when).getDirections();
  const leg = res && res.routes && res.routes[0] && res.routes[0].legs && res.routes[0].legs[0];
  if (probe) probe.traffic = !!(leg && leg.duration_in_traffic);
  const sec = leg && ((leg.duration_in_traffic || leg.duration || {}).value);
  return sec ? Math.ceil(sec / 60) : null;
}
/* ---------- places: understand short or partial addresses the way Google Maps does ---------- */
// Searches are biased to the Greater Toronto Area, so "Tim Hortons Dundas", "3351 Southwick" or "Square One" work without a city or postal code. Results are cached for 6 hours.
const GTA_BOX = [43.35, -80.35, 44.15, -78.75];       // south-west lat/lng, north-east lat/lng
function placeSearch_(text) {
  text = clean_(text, 200);
  if (text.length < 3) return [];
  if (typeof Maps.newGeocoder !== 'function') return [{ addr: text }];
  const key = 'pl:' + sha256_(text.toLowerCase()).slice(0, 24);
  try { const c = CacheService.getScriptCache().get(key); if (c) return JSON.parse(c); } catch (e) { }
  let out = [];
  try {
    const r = Maps.newGeocoder().setRegion('ca').setBounds(GTA_BOX[0], GTA_BOX[1], GTA_BOX[2], GTA_BOX[3]).geocode(text);
    const res = (r && r.status === 'OK' && r.results) || [];
    const inBox = x => { const l = x.geometry && x.geometry.location; return l && l.lat >= GTA_BOX[0] - 0.5 && l.lat <= GTA_BOX[2] + 0.5 && l.lng >= GTA_BOX[1] - 0.5 && l.lng <= GTA_BOX[3] + 0.5; };
    const near = res.filter(inBox);
    out = (near.length ? near : res).slice(0, 5).map(x => ({ addr: clean_(x.formatted_address, 200) })).filter(x => x.addr);
  } catch (e) { return []; }
  try { CacheService.getScriptCache().put(key, JSON.stringify(out), 21600); } catch (e) { }
  return out;
}
// The best full address for what was typed (or the typed text itself when the Maps geocoder is unavailable). null when nothing matches.
function resolveAddr_(text) {
  const hits = placeSearch_(text);
  return hits.length ? hits[0].addr : null;
}
/* ---------- read a listing's link preview so the finder does not have to type the details ----------
   Fetches the page the same way any visitor's browser would and reads only the preview tags (title, description, price).
   Facebook often shows a login page to scripts: then "found" is false and the app falls back to paste or screenshot. */
const PREVIEW_HOSTS = /(^|\.)(facebook\.com|kijiji\.ca|craigslist\.org|ebay\.com|ebay\.ca)$/;
const PREVIEW_IMG = /^https:\/\/([a-z0-9-]+\.)*(fbcdn\.net|media\.kijiji\.ca|ebayimg\.com|images\.craigslist\.org)\/[^\s"'<>\\]*$/i;
const PREVIEW_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
function htmlText_(s) {
  return String(s || '').replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCharCode(parseInt(h, 16))).replace(/&#(\d+);/g, (m, d) => String.fromCharCode(parseInt(d, 10)))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
}
function metaOf_(html, names) {
  for (let i = 0; i < names.length; i++) {
    const n = names[i].replace(/[.:]/g, '\\$&');
    const m = new RegExp('<meta[^>]+(?:property|name)=["\']' + n + '["\'][^>]*?content=["\']([^"\']*)["\']', 'i').exec(html) || new RegExp('<meta[^>]+content=["\']([^"\']*)["\'][^>]*?(?:property|name)=["\']' + n + '["\']', 'i').exec(html);
    if (m && m[1]) return htmlText_(m[1]);
  }
  return '';
}
// A Facebook share link (facebook.com/share/...) stands for a real listing. Facebook answers different visitors differently, so it is asked a few ways:
// by the redirect it sends (also a sign-in redirect that carries the listing in "next"), or by the address the page names for itself.
// Only a real Marketplace listing link is ever accepted.
const SHARE_UAS = ['facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)', PREVIEW_UA, ''];
function itemLink_(s) {
  let t = String(s || '').replace(/\\\//g, '/').replace(/&amp;/g, '&');
  for (let i = 0; i < 2; i++) { try { t = decodeURIComponent(t); } catch (e) { break; } }
  const m = /^(?:https:\/\/(?:www\.|m\.|web\.)?facebook\.com)?\/(?:login\/?(?:\.php)?\?(?:[^#]*&)?next=https:\/\/(?:www\.|m\.|web\.)?facebook\.com\/)?(?:marketplace\/item|commerce\/listing)\/(\d+)/i.exec(t)
    || /[?&]next=https:\/\/(?:www\.|m\.|web\.)?facebook\.com\/(?:marketplace\/item|commerce\/listing)\/(\d+)/i.exec(t);
  return m ? 'https://www.facebook.com/marketplace/item/' + m[1] + '/' : '';
}
function shareTry_(u, ua) {
  let at = u;
  for (let hop = 0; hop < 3; hop++) {
    const opts = { muteHttpExceptions: true, followRedirects: false, headers: { 'Accept-Language': 'en-CA,en;q=0.9' } };
    if (ua) opts.headers['User-Agent'] = ua;
    const r = UrlFetchApp.fetch(at, opts);
    const h = r.getHeaders ? r.getHeaders() : {}, loc = String(h['Location'] || h['location'] || '');
    if (loc) {
      const found = itemLink_(loc);
      if (found) return found;
      if (!/^https:\/\/(?:www\.|m\.|web\.)?facebook\.com\/share\//i.test(loc)) return '';
      at = loc; continue;
    }
    const html = String((r.getContentText && r.getContentText()) || '').slice(0, 300000);
    const c = /<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']+)["']/i.exec(html);
    return itemLink_(metaOf_(html, ['og:url'])) || itemLink_(c && c[1]);
  }
  return '';
}
function resolveShare_(u) {
  for (let i = 0; i < SHARE_UAS.length; i++) {
    try { const real = shareTry_(u, SHARE_UAS[i]); if (real) return real; } catch (e) { }
  }
  return '';
}
// One look-up per share link, remembered (also when it fails), so the duplicate check and the send do not both wait on Facebook.
function resolveShareCached_(u) {
  const cache = CacheService.getScriptCache(), k = 'sh:' + sha256_(u).slice(0, 20);
  try { const hit = cache.get(k); if (hit) return hit === '-' ? '' : hit; } catch (e) { }
  const real = resolveShare_(u);
  try { cache.put(k, real || '-', real ? 21600 : 600); } catch (e) { }
  return real;
}
function linkPreview_(c, body) {
  if (!rateOk_(c.id, 'preview', c.role === 'admin' ? 120 : 30, 600)) return TOO_FAST;
  let u = clean_(body.url, 600), resolved = '';
  if (/^https:\/\/(www\.|m\.)?facebook\.com\/share\//i.test(u)) { resolved = resolveShareCached_(u); if (!resolved) return { ok: true, found: false, site: 'Facebook', shareLink: true }; u = resolved; }
  const p = parseListingX_(u);
  if (!p.ok) return p;
  const host = /^https:\/\/([^\/?#:]*)/i.exec(p.url)[1].toLowerCase().replace(/^(www|m)\./, '');
  if (!PREVIEW_HOSTS.test(host)) return { ok: true, found: false, site: p.site };
  const cache = CacheService.getScriptCache(), ck = 'pv2:' + sha256_(p.key).slice(0, 20);
  try { const hit = cache.get(ck); if (hit) { const o = JSON.parse(hit); if (resolved) o.url = resolved; return o; } } catch (e) { }
  let html = '';
  try {
    const r = UrlFetchApp.fetch(p.url, { muteHttpExceptions: true, followRedirects: true, headers: { 'User-Agent': PREVIEW_UA, 'Accept-Language': 'en-CA,en;q=0.9' } });
    if (r.getResponseCode() === 200) html = String(r.getContentText() || '').slice(0, 300000);
  } catch (e) { }
  let title = metaOf_(html, ['og:title', 'twitter:title']) || htmlText_((/<title[^>]*>([^<]*)<\/title>/i.exec(html) || [])[1]);
  const desc = metaOf_(html, ['og:description', 'description', 'twitter:description']);
  let price = metaOf_(html, ['product:price:amount', 'og:price:amount']);
  if (!price) { const m = /"price"\s*:\s*"?(\d[\d,.]*)/.exec(html); if (m) price = m[1]; }
  if (/^(facebook|log in|log into|login|sign up|sign in|kijiji|ebay)$/i.test(title) || /log in or sign up|connect with friends/i.test(desc)) { title = ''; }
  // The photo is only passed on when it lives on the listing sites' own picture servers.
  let image = title ? metaOf_(html, ['og:image:secure_url', 'og:image', 'twitter:image']) : '';
  if (!PREVIEW_IMG.test(image) || image.length > 1500) image = '';
  const out = { ok: true, image: image, found: !!(title && !/^(facebook|log in)/i.test(title)), site: p.site, title: title.slice(0, 200), description: desc.slice(0, 1200), price: String(price || '').replace(/,/g, '').slice(0, 12), url: resolved || undefined };
  try { cache.put(ck, JSON.stringify(out), 600); } catch (e) { }
  return out;
}
// RUN THIS YOURSELF to see what a Facebook (or any) link returns: put a real link in TEST_URL, run testLinkPreview, then open View > Logs.
function testLinkPreview() {
  const TEST_URL = 'https://www.facebook.com/marketplace/item/PASTE_A_REAL_ITEM_ID_HERE/';
  const out = linkPreview_({ id: 'test' }, { url: TEST_URL });
  Logger.log(JSON.stringify(out, null, 2));
}
// RUN THIS YOURSELF to see whether Facebook gives this script the real link behind a share link. Put a share link below, run, open View > Logs.
function testShareLink() {
  const SHARE_URL = 'https://www.facebook.com/share/1ACirEjQRv/';
  SHARE_UAS.forEach((ua, i) => { let out = ''; try { out = shareTry_(SHARE_URL, ua); } catch (e) { out = 'error: ' + e.message; } Logger.log('way ' + (i + 1) + ': ' + (out || 'no listing link')); });
}
// RUN THIS YOURSELF once: checks the Bought entries of the last 14 days that have a listing link, and puts anything that looks like a finder lead
// under "Purchases to confirm". Nothing is accepted or paid. It only reads the Bought tabs.
function recheckPurchaseLinks() {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  let checked = 0, found = 0;
  try {
    const since = Date.now() - 14 * 86400000;
    ['Form Responses - Bought', 'Form Responses - PCs', 'Bought Access - Form'].forEach(name => {
      let t; try { t = readTab_(name); } catch (e) { return; }
      t.rows.forEach(r => {
        const get = (...ks) => { for (let i = 0; i < ks.length; i++) { const h = Object.keys(r).find(k => k.trim().toLowerCase() === ks[i]); if (h && String(r[h]).trim()) return String(r[h]).trim(); } return ''; };
        const link = get('listing link'), at = Date.parse(get('timestamp'));
        if (!link || !(at >= since)) return;
        const d = new Date(at), date = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
        const out = adminPurchaseMatch_({ role: 'admin', actor: 'admin', actorId: 'admin', actingAs: '' }, { link: link, device: get('pc model', 'phone model', 'model'), price: get('purchase price', 'purchased price').replace(/[$,]/g, ''), date: date, seller: get('bought from') });
        checked++; if (out.matched || out.possible) found++;
      });
    });
    bumpVer_(['all', 'g']);
  } finally { try { lock.releaseLock(); } catch (x) { } }
  log2_('RECHECK: ' + checked + ' purchases with a link, ' + found + ' waiting for you on the Finders screen.');
}
function suggestPlaces_(c, body) {
  if (!rateOk_(c.id, 'places', 60, 60)) return TOO_FAST;
  const t = clean_(body.text, 200);
  if (t.length < 3) return { ok: true, places: [] };
  return { ok: true, places: placeSearch_(t).map(x => x.addr) };
}
function travelBands_(origin, dest) {
  // Driving minutes in four situations: weekday morning rush, weekday midday, weekday evening rush, weekend. Cached for 6 hours.
  dest = resolveAddr_(dest); origin = resolveAddr_(origin) || origin;
  if (!dest) return null;
  const key = 'tb:' + sha256_(origin + '|' + dest).slice(0, 24);
  try { const c = CacheService.getScriptCache().get(key); if (c) return JSON.parse(c); } catch (e) { }
  const today = nowLocal_().date;
  let wd = addDays_(today, 1); while ([0, 6].indexOf(dowOf_(wd)) >= 0) wd = addDays_(wd, 1);
  // One Maps lookup (each takes a second or two). A second one, for the evening rush, is made only when Maps actually returns traffic figures; otherwise a rush-hour allowance is added below.
  const out = {};
  try {
    const probe = {}, mid = mapsMinutes_(origin, dest, parseLocal_(wd, 720), probe);
    if (mid === null) throw new Error('no route');
    let pm = mid;
    if (probe.traffic) { const p = mapsMinutes_(origin, dest, parseLocal_(wd, 1050)); if (p !== null) pm = Math.max(p, mid); }
    out.mid = mid; out.pm = pm; out.am = out.pm; out.wk = mid;
  } catch (e) { return null; }
  out.estimated = false;
  if (out.pm === out.mid) { out.am = Math.ceil(out.mid * 1.35); out.pm = Math.ceil(out.mid * 1.45); out.estimated = true; }   // Maps gave no traffic data: add a rush-hour allowance
  try { CacheService.getScriptCache().put(key, JSON.stringify(out), 21600); } catch (e) { }
  return out;
}
function slotCheck_(date, start, bands, rules, others, now) {
  const pk = cfgNum_('pickup_minutes'), buf = cfgNum_('buffer_minutes');
  const dayB = dayBounds_(), dayS = dayB[0], dayE = dayB[1];
  if (start < dayS || start + pk > dayE) return { ok: false, reason: 'hours' };
  if (date < now.date || (date === now.date && start < now.min + cfgNum_('min_notice_hours') * 60)) return { ok: false, reason: 'past' };
  const tOut = bands[bandOf_(date, start)], tBack = bands[bandOf_(date, start + pk)];
  const bs = start - tOut, be = start + pk + tBack;
  if (bs < 0 || be > 1440) return { ok: false, reason: 'hours' };
  const busy = busyFor_(date, rules);
  if (busy.some(b => bs < b[1] && be > b[0])) return { ok: false, reason: 'busy' };
  const hit = others.find(o => o.date === date && bs < o.end + buf && be + buf > o.start);
  if (hit) return { ok: false, reason: 'clash', with: hit };
  return { ok: true, tOut: tOut, tBack: tBack };
}
function farInfo_(dest, homeBands, date, start) {
  const fo = cfg_('flag_origin'), limit = cfgNum_('flag_minutes');
  const fb = fo === cfg_('home_address') ? homeBands : travelBands_(fo, dest);
  if (!fb) return { known: false };
  const m = fb[bandOf_(date || addDays_(nowLocal_().date, 1), start == null ? 720 : start)];
  return { known: true, minutes: m, over: m > limit, limit: limit, origin: fo };
}
function meetSlots_(c, body) {
  if (!rateOk_(c.id, 'slots', 20, 60)) return TOO_FAST;
  const loc = clean_(body.location, 200);
  if (!loc) return { ok: false, error: 'invalid', message: 'Enter the meetup location or address first.' };
  const bands = travelBands_(cfg_('home_address'), loc);
  if (!bands) return { ok: false, error: 'maps', message: 'Could not find that place. Pick one of the suggestions under the box, or add the street and city.' };
  const rules = activeRules_(), others = bookedBlocks_(''), now = nowLocal_(), pk = cfgNum_('pickup_minutes');
  const dayB = dayBounds_(), dayS = dayB[0], dayE = dayB[1], slots = {}, grid = {};
  for (let i = 0; i < cfgNum_('lookahead_days'); i++) {
    const date = addDays_(now.date, i), list = [], every = [];
    for (let m = dayS; m + pk <= dayE; m += 15) { every.push(hmStr_(m)); if (slotCheck_(date, m, bands, rules, others, now).ok) list.push(hmStr_(m)); }
    // grid = every time of that day, open or not, so the app can show the unavailable ones grayed out (no reason is given)
    if (list.length) { slots[date] = list; grid[date] = every; }
  }
  const far = farInfo_(loc, bands);
  return { ok: true, slots: slots, grid: grid, travel: { minutes: bands.mid, estimated: bands.estimated }, far: far, place: resolveAddr_(loc) || loc };
}
/* ---------- settings only you can change (kept in Finder Settings; every change is written to History) ---------- */
const ADMIN_SETTINGS = {
  undo_seconds: { type: 'int', min: 0, max: 120, dflt: '20' },
  username_wait_days: { type: 'int', min: 0, max: 365, dflt: '7' },
  picture_wait_minutes: { type: 'int', min: 0, max: 10080, dflt: '30' },
  password_wait_days: { type: 'int', min: 0, max: 365, dflt: '7' },
  allow_username: { type: 'yesno', dflt: 'yes' },
  allow_pictures: { type: 'yesno', dflt: 'yes' },
  comments_public: { type: 'yesno', dflt: 'no' },
  leads_paused: { type: 'yesno', dflt: 'no' },
  pause_message: { type: 'text', max: 200, dflt: '' },
  announcement: { type: 'text', max: 300, dflt: '' },
  daily_cap: { type: 'int', min: 1, max: 500, dflt: '30' },
  max_open_meetups: { type: 'int', min: 1, max: 50, dflt: '3' },
  pay_by_days: { type: 'int', min: 0, max: 90, dflt: '', blank: true },
  show_leaderboard: { type: 'yesno', dflt: 'yes' },
  gamification: { type: 'yesno', dflt: 'yes' },
  neg_pay_cents: { type: 'int', min: 0, max: 500, dflt: '10' },      // what a finder earns once when a lead first goes In negotiation (cents)
  log_expenses: { type: 'yesno', dflt: 'yes' },                       // scout money you pay is added to your Expenses tab
  pay_remind_days: { type: 'int', min: 0, max: 30, dflt: '3' },        // days before a scout who has not confirmed a payment gets a reminder (0 = never)
  pay_dispute_days: { type: 'int', min: 1, max: 90, dflt: '14' },       // days a scout has to say a payment did not arrive
  min_payout: { type: 'int', min: 0, max: 100000, dflt: '125' },      // a finder can request a payout once this much is owed (dollars). 0 means no minimum
  review_enabled: { type: 'yesno', dflt: 'yes' },                     // scouts may ask for a second look at a rejected lead
  review_days: { type: 'int', min: 1, max: 60, dflt: '14' },           // days after a rejection a scout can ask
  review_max_open: { type: 'int', min: 1, max: 10, dflt: '2' },        // review requests one scout can have waiting at once
  review_proof_required: { type: 'yesno', dflt: 'no' },                // ask for a screenshot with every review request
  rc_received: { type: 'yesno', dflt: 'no' }, rc_opened: { type: 'yesno', dflt: 'no' }, rc_negotiation: { type: 'yesno', dflt: 'yes' }, rc_decision: { type: 'yesno', dflt: 'yes' },
  rc_bought: { type: 'yesno', dflt: 'yes' }, rc_paid: { type: 'yesno', dflt: 'yes' }, rc_review: { type: 'yesno', dflt: 'yes' }, rc_weekly: { type: 'yesno', dflt: 'no' },   // which email receipts go out
  receipt_from: { type: 'text', max: 120, dflt: '' }, receipt_name: { type: 'text', max: 60, dflt: '' }, receipt_reply: { type: 'text', max: 120, dflt: '' },   // who receipts come from (chosen in Settings)
  finder_site_url: { type: 'text', max: 200, dflt: '' }               // the address finders use; only needed when the invite link cannot work it out
};
function opt_(key) {
  const d = ADMIN_SETTINGS[key], v = String(getSetting_(key, d.dflt));
  if (d.type === 'yesno') return v.toLowerCase() === 'yes' ? true : v.toLowerCase() === 'no' ? false : d.dflt === 'yes';
  if (d.type === 'int') { const n = parseInt(v, 10); return isNaN(n) || n < d.min || n > d.max ? (d.dflt === '' ? '' : Number(d.dflt)) : n; }
  return v;
}
// Rejection reason chips and the "next time" tip shown under each one. Kept in Finder Settings as JSON; the defaults apply until you save your own.
const DEFAULT_REASONS = [
  { r: 'Price too high', t: 'Next time: check Price targets first and aim under the target.' },
  { r: 'Already have one', t: 'We already had this one. Try a different model.' },
  { r: 'Too far away', t: 'Next time: look for meetups closer to Mississauga.' },
  { r: 'Condition not good enough', t: 'Next time: ask for clear photos of the screen and body before sending.' },
  { r: 'Wrong kind of device', t: 'Next time: check Price targets for what we are buying.' },
  { r: 'Seller seems unreliable', t: 'Next time: favour sellers with a clear profile and quick replies.' }];
const MAX_REASONS = 12;
function cleanReasons_(list) {
  if (!Array.isArray(list) || list.length > MAX_REASONS) return null;
  const out = [], seen = {};
  for (let i = 0; i < list.length; i++) {
    const x = list[i];
    if (!x || typeof x !== 'object') return null;
    const r = clean_(x.r, 60), t = clean_(x.t, 140);
    if (!r || seen[r.toLowerCase()]) return null;
    seen[r.toLowerCase()] = 1; out.push({ r: r, t: t });
  }
  return out;
}
function reasons_() {
  const raw = getSetting_('reasons_json', '');
  if (raw) { try { const v = cleanReasons_(JSON.parse(raw)); if (v) return v; } catch (e) { } }
  return DEFAULT_REASONS.map(x => ({ r: x.r, t: x.t }));
}
function adminSetReasons_(c, body) {
  const v = cleanReasons_(body.reasons);
  if (!v) return { ok: false, error: 'invalid', message: 'Give every reason a different name (up to ' + MAX_REASONS + ' reasons, 60 characters each, tips up to 140).' };
  setSetting_(c, 'reasons_json', JSON.stringify(v));
  return { ok: true, reasons: reasons_() };
}
function adminSettings_() { const o = {}; Object.keys(ADMIN_SETTINGS).forEach(k => { o[k] = opt_(k); }); return { ok: true, settings: o, reasons: reasons_(), game: gameAdmin_() }; }
function adminSetSettings_(c, body) {
  const want = body.settings && typeof body.settings === 'object' ? body.settings : {}, out = [];
  // Everything is checked first, so one bad box never leaves the settings half saved.
  for (const k of Object.keys(want)) {
    if (!Object.prototype.hasOwnProperty.call(ADMIN_SETTINGS, k)) return { ok: false, error: 'invalid', message: 'Unknown setting.' };
    const d = ADMIN_SETTINGS[k], v = want[k];
    if (k === 'receipt_reply' && String(v).trim() && !MAIL_RE.test(String(v).trim())) return { ok: false, error: 'invalid', message: 'Reply-to must be an email address.' };
    if (k === 'receipt_from' && String(v).trim()) { const al = senderAliases_(), me = ownAddress_(), x = String(v).trim().toLowerCase(); if (!MAIL_RE.test(x) || !(x === me || (al && al.indexOf(x) >= 0))) return { ok: false, error: 'invalid', message: 'That address is not one of your Gmail "Send mail as" addresses yet. Add and verify it in Gmail first, then press Refresh list.' }; }
    if (d.type === 'yesno') { if (typeof v !== 'boolean') return { ok: false, error: 'invalid', message: 'Use on or off.' }; out.push([k, v ? 'yes' : 'no']); }
    else if (d.type === 'int') {
      const t = String(v).trim();
      if (!(d.blank && t === '') && !(/^\d{1,6}$/.test(t) && +t >= d.min && +t <= d.max)) return { ok: false, error: 'invalid', message: k.replace(/_/g, ' ') + ': enter a whole number from ' + d.min + ' to ' + d.max + '.' };
      out.push([k, t]);
    } else out.push([k, clean_(v, d.max)]);
  }
  out.forEach(p => { if (String(getSetting_(p[0], ADMIN_SETTINGS[p[0]].dflt)) !== p[1]) setSetting_(c, p[0], p[1]); });
  return adminSettings_();
}
// What a finder's screen needs to know. Never anything about other finders.
function finderOpts_() {
  return { undoSeconds: opt_('undo_seconds'), usernameWaitDays: opt_('username_wait_days'), pictureWaitMinutes: opt_('picture_wait_minutes'), passwordWaitDays: opt_('password_wait_days'), allowUsername: opt_('allow_username'), allowPictures: opt_('allow_pictures'),
    negPayCents: opt_('neg_pay_cents'), minPayout: opt_('min_payout'), reviewDays: reviewDays_(), disputeDays: payDisputeDays_(), reasons: reasons_(), leadsPaused: opt_('leads_paused'), pauseMessage: opt_('pause_message'), announcement: opt_('announcement') };
}

function setSetting_(c, key, val) {
  const r = readTab_(TAB.settings).rows.find(x => x['Key'] === key);
  if (r) { if (r['Value'] === val) return; setCell_(TAB.settings, r._row, 'Value', val); setCell_(TAB.settings, r._row, 'Updated At', nowIso_()); }
  else appendObj_(TAB.settings, { 'Key': key, 'Value': val, 'Updated At': nowIso_() });
  log_(c, '', '', 'setting_changed', r ? r['Value'] : '', val, key);
}
// The places scouts are pointed to (see SAFE_PLACES at the top). Read-only.
function meetPlaces_() { return { ok: true, places: SAFE_PLACES.map(p => ({ name: p.name, address: p.address, kind: p.kind === 'police' ? 'police' : 'public' })) }; }
function adminAvail_() {
  const settings = {}; Object.keys(SCHEDULE_DEFAULTS).forEach(k => { settings[k] = cfg_(k); });
  const now = nowLocal_();
  const meetups = readTab_(TAB.finds).rows.filter(r => r['Status'] !== 'Rejected' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(r['Meetup At']) && r['Meetup At'].slice(0, 10) >= now.date)
    .sort((a, b) => (a['Meetup At'] < b['Meetup At'] ? -1 : 1))
    .map(r => ({ findId: r['Find ID'], at: r['Meetup At'], who: r['Finder Name'], title: r['Model'] || r['Source Site'], status: r['Status'], place: r['Meetup Location / Address'], travel: r['Travel Minutes'], far: r['Over 45 Min Flag'] === 'yes' }));
  const rules = activeRules_().map(r => ({ id: r['Rule ID'], kind: r['Kind'], days: r['Days'], date: r['Date'], start: r['Start'], end: r['End'], open: r['Open Windows'], label: r['Label'] }));
  return { ok: true, settings: settings, rules: rules, meetups: meetups };
}
function adminSetAvail_(c, body) {
  const s = body.settings || {}, out = {};
  const num = (k, lo, hi) => { if (s[k] === undefined) return true; const n = parseFloat(s[k]); if (isNaN(n) || n < lo || n > hi) return false; out[k] = String(n); return true; };
  const addr = k => { if (s[k] === undefined) return true; const v = clean_(s[k], 200); if (!v) return false; out[k] = v; return true; };
  const tm = k => { if (s[k] === undefined) return true; if (hm_(s[k]) === null) return false; out[k] = hmStr_(hm_(s[k])); return true; };
  if (s.night_meetups !== undefined) { if (s.night_meetups !== 'yes' && s.night_meetups !== 'no') return { ok: false, error: 'invalid', message: 'Night meetups must be yes or no.' }; out.night_meetups = s.night_meetups; }
  if (!(num('buffer_minutes', 0, 240) && num('pickup_minutes', 0, 120) && num('flag_minutes', 5, 240) && num('lookahead_days', 1, 60) && num('min_notice_hours', 0, 72) && addr('home_address') && addr('flag_origin') && tm('day_start') && tm('day_end')))
    return { ok: false, error: 'invalid', message: 'One of the settings is not valid. Check the numbers, times and addresses.' };
  const ds = hm_(out.day_start || cfg_('day_start')), de = hm_(out.day_end || cfg_('day_end'));
  if (ds >= de) return { ok: false, error: 'invalid', message: 'The day must end after it starts.' };
  Object.keys(out).forEach(k => setSetting_(c, k, out[k]));
  return { ok: true };
}
// Checks one rule and returns {ok:true, row:{...}} or {ok:false, message}. Used by the single add and the bulk add, so both follow the same rules.
function ruleFrom_(body) {
  const kind = body.kind === 'block' ? 'block' : 'weekly';
  let days = '', date = '', open = '';
  const st = clean_(body.start, 5), en = clean_(body.end, 5);
  if (kind === 'weekly') {
    const d = (Array.isArray(body.days) ? body.days : []).map(x => parseInt(x, 10)).filter(x => x >= 0 && x <= 6);
    if (!d.length || hm_(st) === null || hm_(en) === null || hm_(en) <= hm_(st)) return { ok: false, error: 'invalid', message: 'Pick the days and a start and end time (end after start).' };
    days = Array.from(new Set(d)).sort().join(',');
    const ws = clean_(body.open, 100).split(';').map(w => w.trim()).filter(Boolean);
    for (const w of ws) { const p = w.split('-'); if (p.length !== 2 || hm_(p[0]) === null || hm_(p[1]) === null || hm_(p[1]) <= hm_(p[0])) return { ok: false, error: 'invalid', message: 'Free windows look like 11:00-12:00 (separate several with ;).' }; }
    open = ws.join(';');
  } else {
    date = clean_(body.date, 10);
    if (!validDate_(date)) return { ok: false, error: 'invalid', message: 'Pick a date.' };
    if ((st || en) && (hm_(st) === null || hm_(en) === null || hm_(en) <= hm_(st))) return { ok: false, error: 'invalid', message: 'Give both a start and end time, or leave both empty to block the whole day.' };
  }
  return { ok: true, kind: kind, days: days, date: date, open: open, st: st, en: en, label: clean_(body.label, 40) };
}
function ruleRow_(r, id) {
  return { 'Rule ID': id, 'Kind': r.kind, 'Days': r.days, 'Date': r.date, 'Start': r.st ? hmStr_(hm_(r.st)) : '', 'End': r.en ? hmStr_(hm_(r.en)) : '', 'Open Windows': r.open, 'Label': r.label, 'Active': 'yes', 'Created At': nowIso_(), 'Row ID': id };
}
function adminAddRule_(c, body) {
  const r = ruleFrom_(body);
  if (!r.ok) return r;
  if (activeRules_().length >= 100) return { ok: false, error: 'invalid', message: 'Too many rules. Remove some first.' };
  const id = newId_('V');
  appendObj_(TAB.avail, ruleRow_(r, id));
  log_(c, '', '', 'rule_added', '', r.kind + ' ' + (r.days || r.date) + ' ' + r.st + '-' + r.en + ' ' + r.label, '');
  return { ok: true, id: id };
}
// Add many busy times in one go (the "Add many" panel). Every line is checked first; if any line is not valid NOTHING is added, so you never get half a paste.
function adminAddRules_(c, body) {
  const list = Array.isArray(body.rules) ? body.rules : [];
  if (!list.length) return { ok: false, error: 'invalid', message: 'Nothing to add.' };
  if (list.length > 40) return { ok: false, error: 'invalid', message: 'Add up to 40 busy times at a time.' };
  const checked = [];
  for (let i = 0; i < list.length; i++) { const r = ruleFrom_(list[i] || {}); if (!r.ok) return { ok: false, error: 'invalid', message: 'Line ' + (i + 1) + ': ' + r.message }; checked.push(r); }
  if (activeRules_().length + checked.length > 100) return { ok: false, error: 'invalid', message: 'Too many rules. Remove some first.' };
  const ids = checked.map(r => { const id = newId_('V'); appendObj_(TAB.avail, ruleRow_(r, id)); return id; });
  log_(c, '', '', 'rules_added', '', ids.length + ' busy times added in one go', '');
  return { ok: true, ids: ids };
}
function adminRemoveRule_(c, body) {
  const r = readTab_(TAB.avail).rows.find(x => x['Rule ID'] === clean_(body.ruleId, 40) && x['Active'] !== 'no');
  if (!r) return { ok: false, error: 'not-found' };
  setCell_(TAB.avail, r._row, 'Active', 'no');
  log_(c, '', '', 'rule_removed', r['Kind'] + ' ' + (r['Days'] || r['Date']) + ' ' + r['Start'] + '-' + r['End'] + ' ' + r['Label'], '', '');
  return { ok: true };
}
function clashFor_(find) {
  // Used when YOU accept a lead: does its meetup overlap your schedule or another meetup that is already Accepted?
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(find['Meetup At'])) return null;
  const date = find['Meetup At'].slice(0, 10), st = hm_(find['Meetup At'].slice(11)), pk = cfgNum_('pickup_minutes'), buf = cfgNum_('buffer_minutes');
  const t = parseInt(find['Travel Minutes'], 10) || 30, bs = st - t, be = st + pk + t;
  const busy = busyFor_(date, activeRules_());
  if (busy.some(b => bs < b[1] && be > b[0])) return 'This meetup overlaps your schedule (school or a blocked time).';
  const acc = readTab_(TAB.finds).rows.filter(r => r['Find ID'] !== find['Find ID'] && r['Status'] === 'Accepted');
  const others = bookedBlocks_(find['Find ID']).filter(o => acc.some(a => a['Find ID'] === o.id));
  const hit = others.find(o => o.date === date && bs < o.end + buf && be + buf > o.start);
  return hit ? 'Too close to another accepted meetup (' + hit.title + ' with ' + hit.who + ' at ' + hit.at + '). You need ' + buf + ' minutes between meetups.' : null;
}

/* ---------- phase 4: email alerts, auto-expire, meetup checklist, Google Calendar ---------- */
const P4_DEFAULTS = { alert_email: '', alerts: 'yes', portal_url: '', expire_days: '3', calendar_sync: 'yes', reminder_hours: '2' };
const CHECKLIST_ITEMS = ['Seller confirmed the time', 'Cash ready', 'Directions saved', 'Item checked on site', 'Photos taken'];
const OUTCOMES = ['Bought', 'Seller no-show', 'Seller cancelled', 'Rescheduled', 'Passed on it'];
const SYSTEM_CTX = { actor: 'system', actorId: 'timer', actingAs: '' };
function p4_(k) { return getSetting_(k, P4_DEFAULTS[k]); }
function portalLine_() { const u = clean_(p4_('portal_url'), 200); return u ? '\nOpen the portal: ' + u : ''; }
// Email to YOU only (Finder Settings key alert_email). Never throws: a failed email must not stop a lead being saved.
function sendAlert_(subject, text) {
  const to = clean_(p4_('alert_email'), 120);
  if (!to || String(p4_('alerts')).toLowerCase() !== 'yes' || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return false;
  const send = () => MailApp.sendEmail(to, String(subject).slice(0, 150), String(text).slice(0, 4000));
  if (DEFER_) { DEFER_.push(send); return true; }
  try { send(); return true; } catch (e) { return false; }
}
function meetDate_(at) { return /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(at || '') ? parseLocal_(at.slice(0, 10), hm_(at.slice(11))) : null; }
// Google Calendar: an Accepted lead with a meetup gets an event on your default calendar; it is moved or removed when the lead changes. Never throws.
function calSync_(r, status) {
  if (String(p4_('calendar_sync')).toLowerCase() !== 'yes') return;
  if (status !== 'Accepted' && !r['Calendar Event ID']) return;      // nothing on the calendar to add or remove: skip opening the calendar (slow)
  try {
    const cal = CalendarApp.getDefaultCalendar(), old = r['Calendar Event ID'];
    if (old) { try { const ev = cal.getEventById(old); if (ev) ev.deleteEvent(); } catch (e) { } setCell_(TAB.finds, r._row, 'Calendar Event ID', ''); }
    const start = meetDate_(r['Meetup At']);
    if (status !== 'Accepted' || !start) return;
    const end = new Date(start.getTime() + Math.max(15, cfgNum_('pickup_minutes')) * 60000);
    const ev = cal.createEvent('Meetup: ' + (r['Model'] || r['Source Site'] || 'lead') + ' (' + (r['Finder Name'] || '') + ')', start, end, {
      location: r['Meetup Location / Address'] || '',
      description: ['Seller: ' + (r['Bought From'] || ''), 'Contact: ' + (r['Phone Number / Email'] || ''), 'Asking: ' + (r['Asking Price'] || '') + ' / reduced to: ' + (r['Purchase Price'] || ''), r['Listing URL'] || ''].join('\n') });
    setCell_(TAB.finds, r._row, 'Calendar Event ID', ev.getId());
  } catch (e) { }
}
function adminChecklist_(c, body) {
  const r = findRow_(body.findId);
  if (!r) return { ok: false, error: 'not-found' };
  const items = (Array.isArray(body.items) ? body.items : []).map(x => String(x)).filter(x => CHECKLIST_ITEMS.indexOf(x) >= 0);
  const outcome = clean_(body.outcome, 30);
  if (outcome && OUTCOMES.indexOf(outcome) < 0) return { ok: false, error: 'invalid', message: 'Pick one of the outcomes shown.' };
  const oldItems = r['Meetup Checklist'] || '', oldOut = r['Meetup Outcome'] || '';
  setCells_(TAB.finds, r._row, { 'Meetup Checklist': items.join('|'), 'Meetup Outcome': outcome });
  if (oldItems !== items.join('|')) log_(c, r['Find ID'], r['Finder ID'], 'checklist', oldItems, items.join('|'), '');
  if (oldOut !== outcome) log_(c, r['Find ID'], r['Finder ID'], 'meetup_outcome', oldOut, outcome, '');
  return { ok: true };
}
function adminAlerts_() {
  const o = {}; Object.keys(P4_DEFAULTS).forEach(k => { o[k] = p4_(k); });
  return { ok: true, settings: o, items: CHECKLIST_ITEMS, outcomes: OUTCOMES };
}
function adminSetAlerts_(c, body) {
  const s = body.settings || {}, out = {};
  if (s.alert_email !== undefined) { const v = clean_(s.alert_email, 120); if (v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) return { ok: false, error: 'invalid', message: 'That email address does not look right.' }; out.alert_email = v; }
  if (s.alerts !== undefined) out.alerts = s.alerts === 'no' ? 'no' : 'yes';
  if (s.calendar_sync !== undefined) out.calendar_sync = s.calendar_sync === 'no' ? 'no' : 'yes';
  if (s.portal_url !== undefined) { const v = clean_(s.portal_url, 200); if (v && !/^https:\/\//.test(v)) return { ok: false, error: 'invalid', message: 'The portal link must start with https://' }; out.portal_url = v; }
  const num = (k, lo, hi) => { if (s[k] === undefined) return true; const n = parseFloat(s[k]); if (isNaN(n) || n < lo || n > hi) return false; out[k] = String(n); return true; };
  if (!(num('expire_days', 0, 60) && num('reminder_hours', 0, 48))) return { ok: false, error: 'invalid', message: 'Expire days must be 0 to 60 and reminder hours 0 to 48 (0 turns it off).' };
  Object.keys(out).forEach(k => setSetting_(c, k, out[k] === '' ? ' ' : out[k]));
  return { ok: true };
}
// Runs every hour from the timer: (1) Pending leads nobody answered are rejected after expire_days, (2) one reminder email before each accepted meetup.
function hourlyJob_() {
  const ctx = SYSTEM_CTX, report = { expired: 0, reminded: 0 };
  const days = parseFloat(p4_('expire_days')) || 0, rows = readTab_(TAB.finds).rows, now = Date.now();
  if (days > 0) rows.forEach(r => {
    if (r['Status'] !== 'Pending') return;
    const t = Date.parse(r['Submitted At']);
    if (isNaN(t) || now - t < days * 86400000) return;
    setCells_(TAB.finds, r._row, { 'Status': 'Rejected', 'Rejection Reason': 'Expired: nobody answered in ' + days + ' days' });
    log_(ctx, r['Find ID'], r['Finder ID'], 'status_changed', 'Pending', 'Rejected', 'Expired: nobody answered in ' + days + ' days');
    calSync_(r, 'Rejected');
    notifyFinder_(r['Finder ID'], 'Lead update', 'One of your leads expired because nobody answered in time. Open the portal.');
    statusReceipt_(r, 'Rejected', 'Expired: nobody answered in ' + days + ' days');
    report.expired++;
  });
  report.linked = repairShareLinks_(10);
  try { report.payReminded = sweepPayments_(); } catch (e) { log2_('PAYMENT REMINDERS FAILED: ' + ((e && e.message) || e)); }
  try { report.weekly = weeklyStatements_(); } catch (e) { log2_('WEEKLY STATEMENTS FAILED: ' + ((e && e.message) || e)); }
  const hrs = parseFloat(p4_('reminder_hours')) || 0;
  if (hrs > 0) {
    const sent = {}; readCols_(TAB.history, ['Action', 'Find ID']).forEach(h => { if (h['Action'] === 'reminder_sent') sent[h['Find ID']] = 1; });
    readTab_(TAB.finds).rows.forEach(r => {
      if (r['Status'] !== 'Accepted' || r['Purchased'] === 'yes' || sent[r['Find ID']]) return;
      const d = meetDate_(r['Meetup At']); if (!d) return;
      const left = d.getTime() - now;
      if (left <= 0 || left > hrs * 3600000) return;
      if (sendAlert_('Meetup soon: ' + (r['Model'] || 'lead') + ' at ' + r['Meetup At'].slice(11), 'In about ' + Math.max(1, Math.round(left / 60000)) + ' minutes.\n' + (r['Meetup Location / Address'] || '') + '\nSeller: ' + (r['Bought From'] || '') + ' ' + (r['Phone Number / Email'] || '') + '\n' + (r['Listing URL'] || '') + portalLine_())) {
        log_(ctx, r['Find ID'], r['Finder ID'], 'reminder_sent', '', r['Meetup At'], ''); report.reminded++;
      }
      else if (notifyAdmin_('Meetup soon', (r['Model'] || 'Lead') + ' at ' + r['Meetup At'].slice(11) + '. Open the portal for the details.')) { log_(ctx, r['Find ID'], r['Finder ID'], 'reminder_sent', '', r['Meetup At'], 'push'); report.reminded++; }
    });
  }
  return report;
}
function hourlyJob() {
  // Facebook share links are looked up before taking the lock, so nobody's lead waits on Facebook.
  try { warmShareLinks_(10); } catch (e) { }
  memoReset_();
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { const r = hourlyJob_(); if (r.expired || r.reminded || r.linked || r.payReminded) bumpVer_(['all', 'g']); log2_('HOURLY JOB: expired ' + r.expired + ', reminders sent ' + r.reminded); } finally { try { lock.releaseLock(); } catch (x) { } }
}
// Run this once. It adds the hourly timer (and does nothing if the timer already exists).
function installTimer() {
  const have = ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'hourlyJob');
  if (have.length) { log2_('TIMER ALREADY ON: nothing changed.'); return; }
  ScriptApp.newTrigger('hourlyJob').timeBased().everyHours(1).create();
  log2_('TIMER ON: hourlyJob will run every hour (it expires unanswered leads and sends meetup reminders).');
}

/* ---------- phase 5: phone push notifications (via ntfy.sh, a free push service) ---------- */
// Each person gets a long random topic name. Anyone who knows the name could read that topic, so messages are kept short and never contain links, seller details or prices.
function newTopic_() { return 'fp-' + (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 32); }
function pushTo_(topic, title, text, now) {
  if (!/^fp-[a-f0-9]{32}$/.test(String(topic || ''))) return false;
  if (DEFER_ && !now) { DEFER_.push(() => pushTo_(topic, title, text, true)); return true; }
  try {
    const res = UrlFetchApp.fetch('https://ntfy.sh/' + topic, { method: 'post', payload: String(text).slice(0, 300), headers: { Title: String(title).replace(/[^\x20-\x7e]/g, '').slice(0, 60), Priority: 'default' }, muteHttpExceptions: true });
    return !res || !res.getResponseCode || res.getResponseCode() < 300;
  } catch (e) { return false; }
}
function notifyAdmin_(title, text) { return pushTo_(String(getSetting_('admin_push_topic', '')).trim(), title, text); }
// To a finder: email only (phone alerts for finders were removed), only if THEY turned it on and proved the address. Never throws.
// One email per finder per request: a batch of 30 decisions sends one email, not 30 (each email takes about a second before the answer can go back).
let NOTIFIED_ = null;
function notifyFinder_(finderId, title, text) {
  try {
    if (DEFER_) { NOTIFIED_ = NOTIFIED_ || {}; const k = finderId + '|' + title; if (NOTIFIED_[k]) { NOTIFIED_[k].n++; return; } NOTIFIED_[k] = { n: 1 }; const slot = NOTIFIED_[k]; const base = text; text = { toString: () => slot.n > 1 ? slot.n + ' of your leads were updated. Open the portal.' : base }; }
    const f = findFinder_(finderId); if (!f) return;
    // a receipt for the same event already covers the plain alert email (see RC_COVER_)
    if (f['Email On'] === 'yes' && f['Email Verified'] === 'yes' && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f['Email'] || '')) { const em = f['Email'], send = () => { try { if (RC_COVER_ && RC_COVER_[finderId]) return; MailApp.sendEmail(em, title, String(text)); } catch (e) { } }; if (DEFER_) DEFER_.push(send); else send(); }
  } catch (e) { }
}
function adminPush_(c, body) {
  let t = String(getSetting_('admin_push_topic', '')).trim();
  if (body.enable === true && !t) { t = newTopic_(); setSetting_(c, 'admin_push_topic', t); }
  if (body.enable === false && t) { setSetting_(c, 'admin_push_topic', ' '); t = ''; }
  return { ok: true, on: !!t, topic: t };
}
function adminPushTest_() {
  DEFER_ = null;
  return notifyAdmin_('Test', 'This is a test alert from the Finder Portal.') ? { ok: true } : { ok: false, error: 'push', message: 'Turn on phone alerts first, or try again in a minute.' };
}

/* ---------- email receipts: the scout's own copy of the record ----------
   Every status change, review request and payment can email the scout a receipt. They sit in the scout's inbox, so you could not change them later.
   The sender is chosen in Settings > Email receipts. It must be one of the "Send mail as" addresses of the Google account that runs this script (Gmail > Settings > Accounts),
   so a new business address only has to be added there. Nothing in this file changes. A failed email never blocks a lead, a status or a payment. */
const RECEIPT_KINDS = { received: 'rc_received', opened: 'rc_opened', negotiation: 'rc_negotiation', decision: 'rc_decision', bought: 'rc_bought', paid: 'rc_paid', review: 'rc_review', weekly: 'rc_weekly' };
const RECEIPT_CRITICAL = { decision: 1, bought: 1, paid: 1, review: 1 };    // these still go out when the daily email allowance is nearly used up
const RECEIPT_RESERVE = 30;                                                 // the lesser receipts stop when fewer than this many emails are left for the day
const RC_FAIL_KEY = 'fp.rcfail';
const MAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
function senderAliases_() { try { return (GmailApp.getAliases() || []).map(x => String(x).toLowerCase()); } catch (e) { return null; } }
function ownAddress_() { try { return typeof Session !== 'undefined' ? String(Session.getEffectiveUser().getEmail() || '').toLowerCase() : ''; } catch (e) { return ''; } }
function esc_(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function whenText_(iso) {
  try { if (typeof Utilities.formatDate === 'function') return Utilities.formatDate(new Date(iso || Date.now()), cfg_('timezone'), 'MMM d, yyyy, h:mm a'); } catch (e) { }
  return String(iso || nowIso_());
}
// One place that sends scout-facing email. With a sender chosen it goes out through Gmail "send as"; if that is refused it falls back to the default address, never silently dropping the email.
function mailOut_(to, subject, text, html) {
  const from = clean_(opt_('receipt_from'), 120), name = clean_(opt_('receipt_name'), 60), reply = clean_(opt_('receipt_reply'), 120);
  const o = {}; if (name) o.name = name; if (reply && MAIL_RE.test(reply)) o.replyTo = reply; if (html) o.htmlBody = html;
  if (from && MAIL_RE.test(from)) {
    try { GmailApp.sendEmail(to, subject, text, Object.assign({ from: from }, o)); return true; }
    catch (e) { log2_('RECEIPT SENDER REFUSED (' + from + '), sent from the default address instead: ' + ((e && e.message) || e)); }
  }
  MailApp.sendEmail(to, subject, text, o);
  return true;
}
function receiptHtml_(heading, rows, blurb, portal) {
  const tr = rows.map(x => '<tr><td style="padding:9px 0;border-bottom:1px solid #eceff1;color:#5f6368;font-size:14px">' + esc_(x[0]) + '</td><td style="padding:9px 0;border-bottom:1px solid #eceff1;text-align:right;font-size:14px;color:#202124">' + esc_(x[1]) + '</td></tr>').join('');
  return '<div style="background:#eef0f3;padding:20px;font-family:Arial,Helvetica,sans-serif"><div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #dadce0;border-radius:10px;padding:26px 28px">' +
    '<div style="font-size:12px;font-weight:bold;letter-spacing:.08em;color:#1a56c4">RECEIPT &middot; KEEP THIS EMAIL</div><div style="font-size:21px;font-weight:bold;margin:8px 0 14px;color:#202124">' + esc_(heading) + '</div>' +
    '<table style="width:100%;border-collapse:collapse">' + tr + '</table><div style="font-size:13px;line-height:1.5;color:#5f6368;margin-top:16px">' + esc_(blurb) + '</div>' +
    (portal ? '<div style="margin-top:16px;font-size:13px"><a href="' + esc_(portal) + '" style="color:#1a56c4">Open the portal</a></div>' : '') + '</div></div>';
}
function receiptFail_(msg) { try { props_().setProperty(RC_FAIL_KEY, JSON.stringify({ at: nowIso_(), msg: String(msg).slice(0, 200) })); } catch (e) { } }
// kind: see RECEIPT_KINDS. rows: [[label, value], ...]. Queued and sent after the sheet lock is released. Returns true when an email was queued.
function receipt_(finderId, kind, heading, rows, blurb, findId, skipTo) {
  try {
    const key = RECEIPT_KINDS[kind];
    if (!key || !opt_(key)) return false;
    const f = findFinder_(finderId); if (!f) return false;
    const to = String(f['Email'] || '').trim();
    if (f['Email Verified'] !== 'yes' || !MAIL_RE.test(to)) return false;     // no verified email on file: nothing to send (Settings shows how many scouts this affects)
    if (skipTo && String(skipTo).trim().toLowerCase() === to.toLowerCase()) return false;     // that address already gets its own email for this event
    if (!RECEIPT_CRITICAL[kind]) { try { if (MailApp.getRemainingDailyQuota() < RECEIPT_RESERVE) return false; } catch (e) { } }
    const portal = clean_(p4_('portal_url'), 200), all = [['Sent', whenText_()]];
    const lines = rows.concat(all).map(x => x[0] + ': ' + x[1]);
    const text = 'Hi ' + (f['Name'] || '') + ',\n\n' + heading + '\n\n' + lines.join('\n') + '\n\n' + (blurb || '') + '\nThis email is your record. Keep it.' + (portal ? '\nOpen the portal: ' + portal : '');
    const html = receiptHtml_(heading, rows.concat(all), blurb || '', portal);
    const subject = String(heading + (rows[0] && rows[0][0] === 'Lead' ? ': ' + rows[0][1] : '')).slice(0, 150);
    const send = () => { try { mailOut_(to, subject, text, html); } catch (e) { receiptFail_((e && e.message) || e); log2_('RECEIPT EMAIL FAILED: ' + ((e && e.message) || e)); } };
    log_(SYSTEM_CTX, findId || '', finderId, 'receipt_sent', kind, to.replace(/^(.).*(@.*)$/, '$1***$2'), subject);
    if (kind === 'negotiation' || kind === 'decision' || kind === 'bought' || kind === 'review') { RC_COVER_ = RC_COVER_ || {}; if (DEFER_) RC_COVER_[finderId] = 1; }
    if (DEFER_) DEFER_.push(send); else send();
    return true;
  } catch (e) { return false; }
}
const leadTitle_ = r => String((r && (r['Model'] || r['Device Type'])) || 'Lead').slice(0, 80) + (r && r['Find ID'] ? ' (' + r['Find ID'] + ')' : '');
// The email for a status change. Called after the status is saved. Never throws.
function statusReceipt_(r, to, reason) {
  try {
    if (to === 'In negotiation') receipt_(r['Finder ID'], 'negotiation', 'Your lead is now in negotiation', [['Lead', leadTitle_(r)], ['Status', 'In negotiation']], 'Isaiah is talking to the seller.', r['Find ID']);
    else if (to === 'Accepted' || to === 'Rejected') {
      const rows = [['Lead', leadTitle_(r)], ['Decision', to]]; if (to === 'Rejected' && reason) rows.push(['Reason', reason]);
      receipt_(r['Finder ID'], 'decision', 'Your lead was ' + to.toLowerCase(), rows, to === 'Rejected' && opt_('review_enabled') ? 'If something looks off, open the lead in the portal and ask for a review within ' + reviewDays_() + ' days.' : 'Thank you for the lead.', r['Find ID']);
    }
  } catch (e) { }
}

/* ---------- review requests: a scout asks for a second look at a rejected lead ---------- */
const REV_COLS = ['Review Status', 'Review Reason', 'Review At', 'Review Resolved At', 'Review Outcome', 'Admin Opened At'];
const REV_SETUP = { ok: false, error: 'setup', message: 'Review requests are not switched on yet. Run setupTabs in the finder script, then redeploy.' };
const REV_REASONS = { bought: 'I think you bought this device', sold: 'The seller told me it sold to you', listed: 'I saw it listed on your page', reason: "The reason given isn't what happened", other: 'Something else' };
const REV_ACTIVE = ['Open', 'More info'];
function reviewReady_() {
  try { const hd = headOf_(TAB.finds); return REV_COLS.every(k => hd.indexOf(k) >= 0) && headOf_(TAB.reviewMsgs).indexOf('Image Hash') >= 0; }
  catch (e) { if (/missing tab/.test(String(e.message || e))) return false; throw e; }
}
const revStatus_ = r => String(r['Review Status'] || '');
function reviewDays_() { return opt_('review_days') || 14; }
function rejectedAtMs_(r) {
  const h = historyFor_(r['Find ID'], true).filter(x => x.action === 'status_changed' && x.to === 'Rejected'), t = h.length ? Date.parse(h[h.length - 1].at) : Date.parse(r['Submitted At']);
  return isNaN(t) ? Date.now() : t;
}
// Can this scout ask for a review of this lead right now? { ok, message, daysLeft }
function reviewCan_(c, r, finds) {
  if (!opt_('review_enabled')) return { ok: false, message: 'Review requests are turned off right now.' };
  if (r['Status'] !== 'Rejected') return { ok: false, message: 'Only a rejected lead can be reviewed.' };
  if (revStatus_(r)) return { ok: false, message: 'This lead already had a review request.' };
  const left = Math.ceil((rejectedAtMs_(r) + reviewDays_() * 86400000 - Date.now()) / 86400000);
  if (left <= 0) return { ok: false, message: 'The ' + reviewDays_() + '-day window to ask for a review has passed.' };
  const open = (finds || readTab_(TAB.finds).rows).filter(x => x['Finder ID'] === r['Finder ID'] && REV_ACTIVE.indexOf(revStatus_(x)) >= 0).length;
  if (open >= opt_('review_max_open')) return { ok: false, message: 'You already have ' + open + ' review' + (open === 1 ? '' : 's') + ' waiting for a reply. Please wait for an answer first.' };
  return { ok: true, daysLeft: left };
}
function reviewInfo_(c, r) {
  if (r['Status'] !== 'Rejected' && !revStatus_(r)) return null;      // only rejected or reviewed leads have anything to show (and this keeps the open of other leads fast)
  if (!reviewReady_()) return { ready: false, can: false };
  const can = revStatus_(r) ? { ok: false } : reviewCan_(c, r);
  return { ready: true, status: revStatus_(r), reason: r['Review Reason'] || '', at: r['Review At'] || '', resolvedAt: r['Review Resolved At'] || '', outcome: r['Review Outcome'] || '', can: can.ok === true, why: can.ok ? '' : (can.message || ''), daysLeft: can.daysLeft || 0, reasons: REV_REASONS };
}
function revMsgsFor_(findId) {
  const mine = readCols_(TAB.reviewMsgs, ['Find ID']).filter(m => m['Find ID'] === findId).map(m => m._row);
  return readRowsAt_(TAB.reviewMsgs, mine).sort((a, b) => (a['Posted At'] < b['Posted At'] ? -1 : 1))
    .map(m => ({ id: m['Message ID'], at: m['Posted At'], fromAdmin: m['From Admin'] === 'yes', text: m['Message'], image: !!m['Image'] }));
}
function revImgDup_(shot, cliSha) {
  const srv = sha256_(shot);
  return readCols_(TAB.reviewMsgs, ['Image Hash']).some(m => { if (!m['Image Hash']) return false; const p = String(m['Image Hash']).split('|'); return p[0] === srv || (cliSha && p[1] === cliSha); });
}
function revProofs_(body) {
  const list = (Array.isArray(body.proofs) ? body.proofs : []).slice(0, 3), out = [];
  for (let i = 0; i < list.length; i++) {
    const p = list[i] && typeof list[i] === 'object' ? list[i] : {}, shot = p.img, cli = /^[0-9a-f]{64}$/.test(String(p.sha || '')) ? p.sha : '';
    if (typeof shot !== 'string' || shot.length > 49000 || !PAY_IMG_RE.test(shot)) return { ok: false, error: 'invalid', message: 'One of the pictures could not be used. Take a screenshot and try again.' };
    if (revImgDup_(shot, cli) || out.some(x => x.srv === sha256_(shot) || (cli && x.cli === cli))) return { ok: false, error: 'duplicate', message: 'That screenshot was already used. Add a new one.' };
    out.push({ img: shot, srv: sha256_(shot), cli: cli });
  }
  return { ok: true, list: out };
}
function revAlert_(title, text) { try { sendAlert_(title, text + portalLine_()); } catch (e) { } try { notifyAdmin_(title, text); } catch (e) { } }
function reviewRequest_(c, body) {
  if (!reviewReady_()) return REV_SETUP;
  const r = ownFind_(c, clean_(body.findId, 40));
  if (!r || c.role !== 'finder') return { ok: false, error: 'not-found' };
  if (REV_ACTIVE.indexOf(revStatus_(r)) >= 0 && clean_(body.sendId, 40)) return { ok: true, already: true };
  const can = reviewCan_(c, r);
  if (!can.ok) return { ok: false, error: 'invalid', message: can.message };
  if (!rateOk_(c.id, 'review', 6, 600)) return TOO_FAST;
  const key = REV_REASONS[body.reason] ? body.reason : '', note = clean_(body.note, 600);
  if (!key) return { ok: false, error: 'invalid', message: 'Choose what we should look at.' };
  if (key === 'other' && !note) return { ok: false, error: 'invalid', message: 'Tell us what happened.' };
  const pr = revProofs_(body); if (!pr.ok) return pr;
  if (opt_('review_proof_required') && !pr.list.length) return { ok: false, error: 'invalid', message: 'Please add a screenshot.' };
  const at = nowIso_(), label = REV_REASONS[key], f = findFinder_(c.id);
  setCells_(TAB.finds, r._row, { 'Review Status': 'Open', 'Review Reason': label, 'Review At': at });
  appendObj_(TAB.reviewMsgs, { 'Message ID': newId_('R'), 'Find ID': r['Find ID'], 'Posted At': at, 'Finder ID': c.id, 'From Admin': 'no', 'Message': note || label, 'Image': pr.list[0] ? pr.list[0].img : '', 'Image Hash': pr.list[0] ? pr.list[0].srv + '|' + pr.list[0].cli : '' });
  pr.list.slice(1).forEach(p => appendObj_(TAB.reviewMsgs, { 'Message ID': newId_('R'), 'Find ID': r['Find ID'], 'Posted At': nowIso_(), 'Finder ID': c.id, 'From Admin': 'no', 'Message': 'Screenshot', 'Image': p.img, 'Image Hash': p.srv + '|' + p.cli }));
  log_(c, r['Find ID'], c.id, 'review_requested', 'Rejected', label, (pr.list.length ? pr.list.length + ' screenshot' + (pr.list.length === 1 ? '' : 's') : 'no screenshot'));
  revAlert_('Review requested', (f ? f['Name'] : 'A scout') + ' asked for a second look at a rejected lead (' + label + ').');
  receipt_(c.id, 'review', 'Your review request was sent', [['Lead', leadTitle_(r)], ['Decision to review', 'Rejected' + (r['Rejection Reason'] ? ' (' + r['Rejection Reason'] + ')' : '')], ['Your reason', label], ['Proof attached', pr.list.length ? pr.list.length + ' screenshot' + (pr.list.length === 1 ? '' : 's') : 'None']],
    'Isaiah will reply in the portal and you will get another email with the outcome. Reviews can be requested within ' + reviewDays_() + ' days of a decision.', r['Find ID']);
  return { ok: true };
}
function reviewGet_(c, body) {
  if (!reviewReady_()) return REV_SETUP;
  const r = ownFind_(c, clean_(body.findId, 40));
  if (!r) return { ok: false, error: 'not-found' };
  return { ok: true, review: reviewInfo_(c, r), messages: revStatus_(r) ? revMsgsFor_(r['Find ID']) : [] };
}
function reviewImage_(c, body) {
  if (!reviewReady_()) return REV_SETUP;
  const r = ownFind_(c, clean_(body.findId, 40));
  if (!r) return { ok: false, error: 'not-found' };
  const id = clean_(body.msgId, 40), m = readTab_(TAB.reviewMsgs).rows.find(x => x['Message ID'] === id && x['Find ID'] === r['Find ID']);
  return m && m['Image'] ? { ok: true, image: m['Image'] } : { ok: false, error: 'not-found' };
}
function reviewMsg_(c, body) {
  if (!reviewReady_()) return REV_SETUP;
  const admin = c.role === 'admin', r = ownFind_(c, clean_(body.findId, 40));
  if (!r || !revStatus_(r)) return { ok: false, error: 'not-found' };
  if (!admin && REV_ACTIVE.indexOf(revStatus_(r)) < 0) return { ok: false, error: 'invalid', message: 'This review is closed.' };
  const text = clean_(body.text, 600);
  if (!text) return { ok: false, error: 'invalid', message: 'Write a message first.' };
  if (!admin && !rateOk_(c.id, 'revmsg', 20, 600)) return TOO_FAST;
  const sendKey = clean_(body.sendId, 40).replace(/[^A-Za-z0-9]/g, '');
  if (sendKey && readTab_(TAB.reviewMsgs).rows.some(m => m['Find ID'] === r['Find ID'] && String(m['Message ID']).indexOf(sendKey) >= 0)) return { ok: true, already: true };
  appendObj_(TAB.reviewMsgs, { 'Message ID': newId_('R') + (sendKey ? '-' + sendKey : ''), 'Find ID': r['Find ID'], 'Posted At': nowIso_(), 'Finder ID': r['Finder ID'], 'From Admin': admin ? 'yes' : 'no', 'Message': text });
  if (admin) {
    const ask = body.askInfo === true && REV_ACTIVE.indexOf(revStatus_(r)) >= 0;
    if (ask) { setCells_(TAB.finds, r._row, { 'Review Status': 'More info' }); log_(c, r['Find ID'], r['Finder ID'], 'review_more_info', revStatus_(r), 'More info', ''); }
    notifyFinder_(r['Finder ID'], 'Message about your review request', 'You have a new message about a lead you asked us to review. Open the portal.');
    if (ask) receipt_(r['Finder ID'], 'review', 'Isaiah asked a question about your review request', [['Lead', leadTitle_(r)], ['Question', text]], 'Reply in the portal and the review will continue.', r['Find ID']);
  } else {
    if (revStatus_(r) === 'More info') { setCells_(TAB.finds, r._row, { 'Review Status': 'Open' }); log_(c, r['Find ID'], c.id, 'review_message', 'More info', 'Open', ''); }
    revAlert_('Review message', 'A scout wrote about a review request (' + leadTitle_(r) + ').');
  }
  return { ok: true };
}
// What the site found in your own records for this lead: a lead already bought, or a similar device bought from another link.
function reviewCheck_(r) {
  const now = Date.now(), out = { similar: [] };
  readTab_(TAB.finds).rows.forEach(x => {
    if (x['Find ID'] === r['Find ID'] || x['Purchased'] !== 'yes') return;
    const price = x['Final Buy Price'] || x['Purchase Price'] || x['Asking Price'];
    const s = likeness_(x['Model'], price, x['Bought From'], r, now);
    if (s > 0) out.similar.push({ s: s, findId: x['Find ID'], model: x['Model'], date: x['Purchase Date'], price: price, finder: x['Finder Name'], sameLink: !!x['Dup Key'] && x['Dup Key'] === r['Dup Key'] });
  });
  out.similar.sort((a, b) => b.s - a.s); out.similar = out.similar.slice(0, 3).map(x => ({ findId: x.findId, model: x.model, date: x.date, price: x.price, finder: x.finder, sameLink: x.sameLink }));
  return out;
}
function adminReviews_() {
  if (!reviewReady_()) return { ok: true, ready: false, open: [], resolved: [], stats: { open: 0, overturned: 0, upheld: 0, avgDays: null } };
  const rows = readTab_(TAB.finds).rows.filter(r => revStatus_(r)), view = r => ({ findId: r['Find ID'], title: leadTitle_(r), model: r['Model'], status: revStatus_(r), reason: r['Review Reason'], at: r['Review At'], resolvedAt: r['Review Resolved At'], outcome: r['Review Outcome'], rejectionReason: r['Rejection Reason'],
    finderId: r['Finder ID'], finder: r['Finder Name'], username: usernameOf_(r['Finder ID']), daysOpen: Math.max(0, Math.floor((Date.now() - Date.parse(r['Review At'])) / 86400000)) });
  const open = rows.filter(r => REV_ACTIVE.indexOf(revStatus_(r)) >= 0).sort((a, b) => (a['Review At'] < b['Review At'] ? -1 : 1)).map(view);
  const done = rows.filter(r => REV_ACTIVE.indexOf(revStatus_(r)) < 0).sort((a, b) => (a['Review Resolved At'] < b['Review Resolved At'] ? 1 : -1));
  const spans = done.map(r => Date.parse(r['Review Resolved At']) - Date.parse(r['Review At'])).filter(x => x >= 0);
  return { ok: true, ready: true, open: open, resolved: done.slice(0, 50).map(view), stats: { open: open.length, overturned: done.filter(r => revStatus_(r) === 'Overturned').length, upheld: done.filter(r => revStatus_(r) === 'Upheld').length, avgDays: spans.length ? Math.round(spans.reduce((a, b) => a + b, 0) / spans.length / 8640000) / 10 : null } };
}
function adminReviewGet_(c, body) {
  if (!reviewReady_()) return REV_SETUP;
  const r = findRow_(body.findId);
  if (!r || !revStatus_(r)) return { ok: false, error: 'not-found' };
  return { ok: true, review: reviewInfo_(c, r), messages: revMsgsFor_(r['Find ID']), check: reviewCheck_(r), history: historyFor_(r['Find ID'], true), find: { title: leadTitle_(r), status: r['Status'], rejectionReason: r['Rejection Reason'], finder: r['Finder Name'], username: usernameOf_(r['Finder ID']), link: r['Listing URL'], asking: r['Asking Price'] } };
}
// outcome 'overturn' puts the lead back to Accepted (and, unless you untick it, records the pay owed); 'uphold' keeps the rejection. The scout gets an email receipt either way.
function adminReviewDecide_(c, body) {
  if (!reviewReady_()) return REV_SETUP;
  const r = findRow_(body.findId);
  if (!r || !revStatus_(r)) return { ok: false, error: 'not-found' };
  if (REV_ACTIVE.indexOf(revStatus_(r)) < 0) return { ok: false, error: 'invalid', message: 'This review is already closed.' };
  const out = body.outcome, note = clean_(body.note, 300), at = nowIso_();
  if (out !== 'overturn' && out !== 'uphold') return { ok: false, error: 'invalid', message: 'Choose overturn or uphold.' };
  let payNote = '';
  if (out === 'overturn') {
    const st = adminSetStatus_(c, { findId: r['Find ID'], status: 'Accepted', reason: note || 'Review: the scout was right', force: body.force === true });
    if (!st.ok) return st;
    if (body.addPay !== false) { const p = adminPayAccepted_(c, { findId: r['Find ID'] }); if (p.ok) payNote = 'Pay of $' + p.pay + ' added to what you owe this scout.'; }
    setCells_(TAB.finds, r._row, { 'Review Status': 'Overturned', 'Review Resolved At': at, 'Review Outcome': note });
    log_(c, r['Find ID'], r['Finder ID'], 'review_overturned', 'Rejected', 'Accepted', note + (payNote ? ' (' + payNote + ')' : ''));
  } else {
    setCells_(TAB.finds, r._row, { 'Review Status': 'Upheld', 'Review Resolved At': at, 'Review Outcome': note });
    log_(c, r['Find ID'], r['Finder ID'], 'review_upheld', 'Rejected', 'Rejected', note);
  }
  notifyFinder_(r['Finder ID'], 'Your review request has an answer', 'We looked again at a lead you asked about. Open the portal.');
  receipt_(r['Finder ID'], 'review', out === 'overturn' ? 'Your review request: the decision was changed' : 'Your review request: the decision stands', [['Lead', leadTitle_(r)], ['Outcome', out === 'overturn' ? 'Now accepted' : 'Rejection stands'], ['Note from Isaiah', note || 'None']],
    out === 'overturn' ? 'Thank you for speaking up. Any pay owed for this lead is now on your balance.' : 'Thank you for asking. This lead can not be reviewed again, but there are always more to find.', r['Find ID']);
  return { ok: true, payNote: payNote };
}
// A lead's first visit by you leaves a stamp the scout can see on their timeline ("Opened by Isaiah"). It never changes after that.
function adminOpened_(c, body) {
  if (!reviewReady_()) return { ok: true, skipped: true };
  const r = findRow_(body.findId);
  if (!r || r['Admin Opened At']) return { ok: true };
  setCells_(TAB.finds, r._row, { 'Admin Opened At': nowIso_() });
  log_(c, r['Find ID'], r['Finder ID'], 'opened', '', '', '');
  receipt_(r['Finder ID'], 'opened', 'Your lead was opened', [['Lead', leadTitle_(r)]], 'Isaiah has seen it and will decide soon.', r['Find ID']);
  return { ok: true };
}
/* ----- Settings > Email receipts ----- */
function adminReceipts_() {
  const own = ownAddress_(), al = senderAliases_(), list = [], seen = {};
  (own ? [own] : []).concat(al || []).forEach(a => { if (!seen[a]) { seen[a] = 1; list.push(a); } });
  let quota = null; try { quota = MailApp.getRemainingDailyQuota(); } catch (e) { }
  let fail = null; try { fail = JSON.parse(props_().getProperty(RC_FAIL_KEY) || 'null'); } catch (e) { }
  const sc = {}; Object.keys(RECEIPT_KINDS).forEach(k => { sc[k] = opt_(RECEIPT_KINDS[k]); });
  const noMail = readTab_(TAB.finders).rows.filter(f => f['Active'] === 'yes' && !(f['Email Verified'] === 'yes' && MAIL_RE.test(String(f['Email'] || '')))).length;
  return { ok: true, senders: list, aliasesKnown: al !== null, from: opt_('receipt_from'), name: opt_('receipt_name'), reply: opt_('receipt_reply'), kinds: sc, quota: quota, lastFail: fail, scoutsWithoutEmail: noMail, critical: Object.keys(RECEIPT_CRITICAL) };
}
function adminReceiptTest_(c) {
  const to = ownAddress_() || clean_(p4_('alert_email'), 120);
  if (!MAIL_RE.test(to)) return { ok: false, error: 'invalid', message: 'No address to send the test to. Set your alert email under Schedule first.' };
  DEFER_ = null;
  try { mailOut_(to, 'Test receipt', 'Hi,\n\nThis is a test receipt from the Finder Portal. If you can read this from the right address, scouts will see the same sender.', receiptHtml_('Test receipt', [['Lead', 'Example phone (F-TEST)'], ['Status', 'Accepted']], 'This is what a scout sees.', clean_(p4_('portal_url'), 200))); }
  catch (e) { receiptFail_((e && e.message) || e); return { ok: false, error: 'mail', message: 'The test email could not be sent: ' + String((e && e.message) || e).slice(0, 140) }; }
  return { ok: true, to: to };
}
// Weekly statement: owed, paid and pending, once a week (Sunday evening) from the hourly timer. Off unless you switch it on.
function weeklyStatements_() {
  if (!opt_('rc_weekly')) return 0;
  let day = '', hour = -1;
  try { day = Utilities.formatDate(new Date(), cfg_('timezone'), 'u'); hour = parseInt(Utilities.formatDate(new Date(), cfg_('timezone'), 'H'), 10); } catch (e) { return 0; }
  if (day !== '7' || hour < 18) return 0;
  const wk = Utilities.formatDate(new Date(), cfg_('timezone'), 'yyyy-MM-dd');
  if (getSetting_('weekly_last', '') === wk) return 0;
  const rows = readTab_(TAB.finds).rows;
  let n = 0;
  readTab_(TAB.finders).rows.filter(f => f['Active'] === 'yes').forEach(f => {
    const mine = rows.filter(r => r['Finder ID'] === f['Finder ID']);
    if (!mine.length) return;
    const owed = owing_(mine), paid = paidTotalCents_(mine) / 100, pending = mine.filter(r => r['Status'] === 'Pending' || r['Status'] === 'In negotiation').length;
    if (receipt_(f['Finder ID'], 'weekly', 'Your weekly statement', [['Owed to you', cad_(owed)], ['Paid so far', cad_(paid)], ['Leads waiting on a decision', String(pending)]], 'This is a summary of your account as of now.', '')) n++;
  });
  setSetting_(SYSTEM_CTX, 'weekly_last', wk);
  return n;
}
const cad_ = n => '$' + (Math.round((+n || 0) * 100) / 100).toFixed(2);

/* ---------- diagnosis: problems and slow spots on the scout side, for your Diagnosis tab ----------
   Only its own tab ("Finder Diagnostics") is written. Links, emails and long numbers are stripped from every text. Kept 30 days, at most DIAG_MAX_ROWS rows.
   It never gets in the way: every part is wrapped so a problem here cannot fail a scout's request. */
const DIAG_VERSION = 1;            // shown in the report so you can tell which script was running
const DIAG_MAX_ROWS = 3000;
const DIAG_DAYS = 30;
const DIAG_SLOW_MS = 3000;
const DIAG_KINDS = ['error', 'crash', 'slow', 'send', 'load', 'speed', 'server'];
function diagOn_() { return getSetting_('diag_on', 'yes') !== 'no'; }
function scrub_(v, max) {
  return clean_(v, 4000)
    .replace(/\b(?:https?|blob|data|file):[^\s"')]*?\/((?:finder-app|start|sw)\.js)/g, '$1')
    .replace(/\b(?:https?|blob|data|file):[^\s"')]+/gi, '[link]')
    .replace(/\b(?:www\.|m\.)?(?:facebook|kijiji|craigslist|ebay|offerup)\.(?:com|ca)\/[^\s"')]*/gi, '[link]')
    .replace(/[^\s@"']+@[^\s@"']+\.[a-z]{2,}/gi, '[email]')
    .replace(/\+?\d[\d\s().-]{6,}\d/g, '[number]')
    .slice(0, max || 300);
}
function diagNum_(v, max) { const n = Math.round(+v); return isFinite(n) && n > 0 ? Math.min(n, max || 3600000) : 0; }
function diagAppend_(objs) {
  if (!objs.length) return;
  const s = tab_(TAB.diag), head = headOf_(TAB.diag);
  delete MEMO_.tabs[TAB.diag];
  const r = Math.max(s.getLastRow(), 1) + 1;
  if (r + objs.length - 1 > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), Math.max(200, objs.length));
  const rg = s.getRange(r, 1, objs.length, head.length);
  rg.setNumberFormat('@');
  rg.setValues(objs.map(o => head.map(h => tx_(o[h]))));
}
// Drops rows older than 30 days, and the oldest ones past the cap. Rows are in time order, so only the top of the tab is ever removed.
function diagTrim_() {
  const s = tab_(TAB.diag), last = s.getLastRow(), n = last - 1;
  if (n < 1) return;
  const at = headOf_(TAB.diag).indexOf('At'), cut = new Date(Date.now() - DIAG_DAYS * 86400000).toISOString();
  if (n <= DIAG_MAX_ROWS && str_(s.getRange(2, at + 1).getValue()) >= cut) return;
  const times = s.getRange(2, at + 1, n, 1).getValues();
  let old = 0;
  while (old < times.length && str_(times[old][0]) < cut) old++;
  let drop = Math.max(old, n > DIAG_MAX_ROWS ? n - DIAG_MAX_ROWS + 300 : 0);
  if (!drop) return;
  drop = Math.min(drop, n);
  delete MEMO_.tabs[TAB.diag];
  if (drop >= n) { s.getRange(2, 1, n, headOf_(TAB.diag).length).clearContent(); return; }
  s.deleteRows(2, drop);
}
function diagTiming_(rid) {
  try { const raw = CacheService.getScriptCache().get('diagrid:' + rid); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
}
// What the script itself saw for one request, kept for 6 hours so a scout's error report can say whether the request arrived and whether the lead was saved.
function diagRemember_(rid, info) {
  try { if (/^[a-z0-9-]{6,40}$/i.test(rid)) CacheService.getScriptCache().put('diagrid:' + rid, JSON.stringify(info), 21600); } catch (e) { }
}
function diagIn_(c, body) {
  if (c.actor === 'admin') return { ok: true, on: true };
  if (!diagOn_()) return { ok: true, on: false };
  try { tab_(TAB.diag); } catch (e) { return { ok: false, error: 'setup' }; }
  if (!rateOk_(c.id, 'diag', 20, 600)) return TOO_FAST;
  const now = Date.now(), out = [];
  (Array.isArray(body.events) ? body.events.slice(0, 25) : []).forEach(e => {
    if (!e || DIAG_KINDS.indexOf(e.kind) < 0) return;
    const at = diagNum_(e.at, now) || now;
    const d = { device: scrub_(e.device, 60), build: diagNum_(e.build, 100000), script: DIAG_VERSION };
    let message = scrub_(e.message, 300);
    if (e.kind === 'speed') {
      const sp = {};
      Object.keys(e.stats || {}).slice(0, 40).forEach(k => { const x = e.stats[k] || {}; if (/^[\w :.-]{1,40}$/.test(k)) sp[k] = [diagNum_(x.n, 10000), diagNum_(x.sum, 36000000), diagNum_(x.max), diagNum_(x.slow, 10000), diagNum_(x.bad, 10000)]; });
      if (!Object.keys(sp).length) return;
      d.stats = sp; message = '';
    } else {
      d.net = scrub_(e.net, 30); d.hidden = e.hidden === true; d.tries = diagNum_(e.tries, 99);
      d.crumbs = (Array.isArray(e.crumbs) ? e.crumbs.slice(-12) : []).map(x => scrub_(x, 60));
      const server = typeof e.rid === 'string' ? diagTiming_(e.rid) : null;
      if (server) d.server = server;
    }
    out.push({ 'Event ID': newId_('D'), 'At': new Date(Math.min(at, now)).toISOString(), 'Finder ID': c.id, 'Kind': e.kind, 'Screen': scrub_(e.screen, 30), 'Action': scrub_(e.action, 40),
      'Message': message, 'Ms': diagNum_(e.ms) || '', 'Code': scrub_(e.code, 300), 'Detail': JSON.stringify(d).slice(0, 4000) });
  });
  // Stored by arrival order; "At" is when it happened.
  diagAppend_(out);
  diagTrim_();
  return { ok: true, on: true, saved: out.length };
}
// A crash inside the script, with the line it happened on.
function diagServerError_(c, action, err, rid) {
  try {
    if (!diagOn_()) return;
    const stack = String((err && err.stack) || '').split('\n').slice(1, 5).map(x => x.trim()).join(' < ');
    diagAppend_([{ 'Event ID': newId_('D'), 'At': nowIso_(), 'Finder ID': c && c.role === 'finder' ? c.id : '', 'Kind': 'server', 'Screen': '', 'Action': scrub_(action, 40),
      'Message': scrub_((err && err.message) || err, 300), 'Ms': '', 'Code': scrub_(stack, 300), 'Detail': JSON.stringify({ script: DIAG_VERSION, rid: scrub_(rid, 40) }) }]);
  } catch (x) { }
}
function diagFixed_() { try { return JSON.parse(getSetting_('diag_fixed', '{}')) || {}; } catch (e) { return {}; } }
// The same problem is the same line of code (or action) failing with the same words; numbers do not make it a new one.
function diagKey_(r) {
  return [r['Kind'], r['Action'], r['Screen'], String(r['Message']).replace(/\d+(\.\d+)?/g, '#'), String(r['Code']).split(' < ')[0].replace(/:\d+(?=:\d|\)|$)/, '')].join('|');
}
function diagId_(key) { return 'D-' + sha256_(key).slice(0, 6).toUpperCase(); }
function adminDiag_(body) {
  let rows;
  try { rows = readTab_(TAB.diag).rows; } catch (e) { return { ok: false, error: 'setup', message: 'Run setupTabs in the finder script to switch on the Diagnosis tab.' }; }
  const days = [1, 7, 30].indexOf(+body.days) >= 0 ? +body.days : 7, cut = new Date(Date.now() - days * 86400000).toISOString();
  const fixed = diagFixed_(), groups = {}, speed = {}, scouts = {}, totals = { errors: 0, slow: 0, sends: 0, scouts: 0 }, times = [];
  const parsed = rows.filter(r => r['At'] >= cut).map(r => { let d = {}; try { d = JSON.parse(r['Detail'] || '{}') || {}; } catch (e) { } return { r: r, d: d }; }).sort((a, b) => (a.r['At'] < b.r['At'] ? -1 : 1));
  parsed.forEach(x => {
    const r = x.r, d = x.d;
    if (r['Kind'] === 'speed') {
      Object.keys(d.stats || {}).forEach(k => { const v = d.stats[k], o = speed[k] || (speed[k] = { name: k, n: 0, sum: 0, max: 0, slow: 0, bad: 0 }); o.n += v[0]; o.sum += v[1]; o.max = Math.max(o.max, v[2]); o.slow += v[3]; o.bad += v[4]; });
      return;
    }
    if (r['Finder ID']) scouts[r['Finder ID']] = 1;
    if (r['Kind'] === 'slow') totals.slow++; else if (r['Kind'] === 'send') totals.sends++; else totals.errors++;
    times.push([Date.parse(r['At']), r['Finder ID']]);
    const key = diagKey_(r), g = groups[key] || (groups[key] = { id: diagId_(key), kind: r['Kind'], action: r['Action'], screen: r['Screen'], message: r['Message'], code: r['Code'], count: 0, who: {}, devices: {}, builds: {}, nets: {}, hidden: 0, maxMs: 0, sumMs: 0, nMs: 0, first: r['At'], last: r['At'], samples: [] });
    g.count++; g.last = r['At'];
    if (r['Finder ID']) g.who[r['Finder ID']] = (g.who[r['Finder ID']] || 0) + 1;
    if (d.device) g.devices[d.device] = (g.devices[d.device] || 0) + 1;
    if (d.build) g.builds[d.build] = 1;
    if (d.net) g.nets[d.net] = (g.nets[d.net] || 0) + 1;
    if (d.hidden) g.hidden++;
    const ms = +r['Ms'] || 0;
    if (ms) { g.maxMs = Math.max(g.maxMs, ms); g.sumMs += ms; g.nMs++; }
    g.code = r['Code'] || g.code; g.message = r['Message'];
    g.samples.push({ at: r['At'], finderId: r['Finder ID'], device: d.device || '', ms: ms, net: d.net || '', hidden: !!d.hidden, tries: d.tries || 0, crumbs: d.crumbs || [], server: d.server || null, build: d.build || 0, script: d.script || 0 });
    if (g.samples.length > 5) g.samples.shift();
  });
  totals.scouts = Object.keys(scouts).length;
  const weight = { send: 5, crash: 4, server: 4, error: 3, load: 3, slow: 1 };
  const problems = Object.keys(groups).map(k => {
    const g = groups[k], fx = fixed[g.id] || null;
    g.scouts = Object.keys(g.who).length; delete g.who;
    g.avgMs = g.nMs ? Math.round(g.sumMs / g.nMs) : 0; delete g.sumMs; delete g.nMs;
    g.fixed = fx; g.status = !fx ? 'open' : g.last > fx.at ? 'back' : 'fixed';
    const lastAt = Date.parse(g.last);
    g.others = Object.keys(times.reduce((m, t) => { if (Math.abs(t[0] - lastAt) <= 60000 && t[1] && t[1] !== g.samples[g.samples.length - 1].finderId) m[t[1]] = 1; return m; }, {})).length;
    g.rank = (g.status === 'fixed' ? 0 : 1000000) + weight[g.kind] * (g.count + 2 * g.scouts);
    return g;
  }).sort((a, b) => b.rank - a.rank).slice(0, 40);
  return { ok: true, days: days, on: diagOn_(), script: DIAG_VERSION, totals: totals, problems: problems, speed: Object.keys(speed).map(k => speed[k]).sort((a, b) => b.max - a.max) };
}
function adminDiagFix_(c, body) {
  const id = clean_(body.id, 12);
  if (!/^D-[0-9A-F]{6}$/.test(id)) return { ok: false, error: 'invalid', message: 'Unknown problem.' };
  const all = diagFixed_();
  if (body.fixed === false) delete all[id]; else all[id] = { at: nowIso_(), note: scrub_(body.note, 120) };
  const keep = Object.keys(all).sort((a, b) => (all[a].at < all[b].at ? 1 : -1)).slice(0, 100).reduce((m, k) => { m[k] = all[k]; return m; }, {});
  setSettingRow_('diag_fixed', JSON.stringify(keep));
  return { ok: true };
}
function adminDiagSet_(c, body) {
  setSettingRow_('diag_on', body.on === false ? 'no' : 'yes');
  log_(c, '', '', 'diagnosis_switch', '', body.on === false ? 'off' : 'on', '');
  return { ok: true, on: body.on !== false };
}
function adminDiagClear_(c) {
  let s;
  try { s = tab_(TAB.diag); } catch (e) { return { ok: false, error: 'setup', message: 'Run setupTabs in the finder script.' }; }
  const n = s.getLastRow() - 1;
  if (n > 0) { delete MEMO_.tabs[TAB.diag]; s.getRange(2, 1, n, headOf_(TAB.diag).length).clearContent(); }
  log_(c, '', '', 'diagnosis_cleared', '', String(Math.max(n, 0)), '');
  return { ok: true };
}

// Speed: only requests that CHANGE the sheet wait in the single-file line (the script lock). Plain reads (tab screens, duplicate check, meetup times) run straight away, so one lead being saved never stalls everyone else's screens.
const READ_ONLY_ACTIONS = ['review_get', 'review_image', 'admin_reviews', 'admin_review_get', 'admin_receipts', 'announcements', 'admin_seller', 'admin_blocked', 'admin_insights', 'version', 'finder_boot', 'admin_boot', 'suggest_places', 'link_preview', 'check_dup', 'meet_slots', 'meet_places', 'my_finds', 'my_payouts', 'pay_get', 'profile', 'get_find', 'price_guide', 'admin_finds', 'admin_get_find', 'admin_lookup', 'admin_finders', 'admin_payouts', 'admin_scoreboard', 'admin_rates', 'admin_alerts', 'admin_avail', 'admin_price_guide', 'admin_avatars', 'admin_settings', 'admin_rewards', 'admin_diag'];
function needsLock_(a, body) {
  if (READ_ONLY_ACTIONS.indexOf(a) >= 0) return false;
  if (a === 'admin_push' && body && body.enable === undefined) return false;   // just reading the phone-alert status
  return true;
}
// The slow outside look-ups a lead needs (Facebook share link, drive time) are done BEFORE waiting in line, and kept in the cache, so the lock is held for less time.
// Signed-in callers only. Any failure is ignored: submit_ does the same work again itself.
function warmSubmit_(body) {
  try {
    if (!sessionLookup_(body.token)) return;
    const u = clean_(body.url, 600);
    if (/^https:\/\/(www\.|m\.)?facebook\.com\/share\//i.test(u)) resolveShareCached_(u);
    const place = clean_(body[FIELD_KEY['Meetup Location / Address']], 200);
    if (body.listingType !== 'sent' && place) travelBands_(cfg_('home_address'), place);
  } catch (e) { }
  finally { memoReset_(); }      // anything read before the lock may be out of date once we hold it
}
// Slow outside calls (phone push, email) are sent AFTER the lock is released, still before the answer goes back, so they never hold up other requests.
let DEFER_ = null;
// "Has anything changed?" counters. Every request that changes the sheet bumps them, so the site can ask one tiny question every 30 seconds instead of re-reading whole screens.
// fp.v.all moves on every change (for you); fp.v.g moves on changes everyone depends on (rates, price guide, schedule); fp.v.f.<id> moves when one finder's own data changes.
// A new lead is NOT one of the shared changes: it only moves the sender's own counter, so one scout sending does not make every other scout's page reload all its screens.
// (Free meetup times are always asked for fresh, so they do not need it.)
const GLOBAL_WRITES = ['add_feedback', 'admin_feedback_done', 'add_comment', 'admin_remove_comment', 'admin_post_announcement', 'admin_remove_announcement', 'admin_set_settings', 'admin_set_reasons', 'admin_set_game', 'admin_set_game_finder', 'admin_set_rewards', 'admin_reward_decide', 'admin_reward_paid', 'admin_reward_bonus', 'reward_claim', 'reward_collect', 'admin_bulk_status', 'admin_block_seller', 'admin_unblock_seller', 'admin_set_rate', 'admin_set_price_guide', 'admin_price_decide', 'admin_set_avail', 'admin_add_rule', 'admin_remove_rule', 'admin_set_status', 'admin_neg_pay', 'admin_neg_paid', 'admin_mark_paid', 'admin_pay_part', 'admin_record_payment', 'admin_accept_pay', 'admin_pay_attach', 'admin_pay_log', 'admin_scout_extra', 'admin_unpaid', 'admin_mark_purchased', 'admin_unpurchase', 'admin_delete_finder'];
// news_seen, tour_seen and welcome_seen only change what that one scout sees of their own screens (their own page already refreshes itself), so they must not make every open page reload everything.
const NO_BUMP = ['login', 'admin_login', 'logout', 'ping', 'version', 'news_seen', 'tour_seen', 'welcome_seen', 'diag', 'admin_diag_fix', 'admin_diag_set', 'admin_diag_clear'];
let VER_ = null;
function verStamp_() { return Date.now().toString(36) + randCode_(2); }
function bumpVer_(keys) { const P = props_(), v = verStamp_(); keys.forEach(k => P.setProperty('fp.v.' + k, v)); }
function bumpFor_(a, body, c) {
  if (NO_BUMP.indexOf(a) >= 0 || !c) return;
  const keys = ['all'];
  if (GLOBAL_WRITES.indexOf(a) >= 0) keys.push('g');
  let fid = c.role === 'finder' ? c.id : '';
  if (!fid && body.finderId) { const f = findFinder_(clean_(body.finderId, 40)); if (f) fid = f['Finder ID']; }
  if (!fid && body.findId) { const r = findRow_(body.findId); if (r) fid = r['Finder ID']; }
  if (fid) keys.push('f.' + fid);
  if (a === 'admin_bulk_status' && Array.isArray(body.findIds)) body.findIds.slice(0, 50).forEach(id => { const r = findRow_(id); if (r && keys.indexOf('f.' + r['Finder ID']) < 0) keys.push('f.' + r['Finder ID']); });
  bumpVer_(keys);
}
function versionFor_(body) {
  const s = sessionLookup_(body.token);
  if (!s) return { ok: false, error: 'auth' };
  const P = props_(), g = k => P.getProperty('fp.v.' + k) || '0';
  if (s.r === 'admin' && !body.asFinder) return { ok: true, v: g('all') };
  const fid = s.r === 'admin' ? clean_(body.asFinder, 40) : s.i;
  return { ok: true, v: g('g') + '.' + g('f.' + fid) };
}
// One request that returns the usual first screens together (one script start-up instead of four or five).
/* ---------- announcements: you post, every finder reads. Nothing is deleted; removing one only stamps Removed At. ---------- */
const NEWS_SETUP = { ok: false, error: 'setup', message: 'Announcements are not switched on yet. Run setupTabs in the finder script.' };
function newsRows_() {
  try { return readTab_(TAB.news).rows; }
  catch (e) { if (/missing tab/.test(String(e.message || e))) return null; throw e; }
}
function announcements_(c) {
  const rows = newsRows_();
  if (!rows) return NEWS_SETUP;
  const items = rows.filter(r => !r['Removed At']).map(r => ({ id: r['Announcement ID'], at: r['Posted At'], title: r['Title'], message: r['Message'], important: r['Important'] === 'yes' }))
    .sort((a, b) => (a.important !== b.important ? (a.important ? -1 : 1) : a.at < b.at ? 1 : -1));                 // every announcement stays until you remove it
  const com = comments_(c);
  // Once a finder taps "Got it", their welcome joins their own announcement history (the app holds the wording).
  const me = c.role === 'admin' ? null : findFinder_(c.id);
  if (me && me['Welcomed At']) {
    items.push({ id: 'welcome', at: me['Welcomed At'], title: 'Welcome to the team', message: '', important: false, welcome: true });
    items.sort((a, b) => (a.important !== b.important ? (a.important ? -1 : 1) : a.at < b.at ? 1 : -1));
  }
  items.forEach(x => { x.comments = com ? com.filter(m => m.news === x.id).map(m => m.out).slice(-50) : []; });
  return { ok: true, items: items, seen: me ? seenNews_(me) : [], feedback: feedback_(c), commentsReady: !!com, commentsPublic: opt_('comments_public') };
}
// Suggestions and bug reports share the Finder Comments tab: a row with a Kind and no announcement. Only you and the sender see it.
const FEEDBACK_KINDS = ['Suggestion', 'Bug', 'Improvement'];
function feedback_(c) {
  if (comments_(c) === null) return [];
  const admin = c.role === 'admin', finders = readTab_(TAB.finders).rows;
  return readTab_(TAB.comments).rows.filter(r => r['Kind'] && !r['Removed At'] && (admin || r['Finder ID'] === c.id)).map(r => {
    const f = finders.find(x => x['Finder ID'] === r['Finder ID']);
    return { id: r['Comment ID'], at: r['Posted At'], kind: r['Kind'], message: r['Message'], done: !!r['Done At'], who: admin ? (f ? f['Name'] : r['Finder ID']) : 'You' };
  }).sort((a, b) => (a.done !== b.done ? (a.done ? 1 : -1) : a.at < b.at ? 1 : -1)).slice(0, 50);
}
function addFeedback_(c, body) {
  if (comments_(c) === null) return { ok: false, error: 'setup', message: 'Reports are not switched on yet. Run setupTabs in the finder script.' };
  const kind = FEEDBACK_KINDS.indexOf(body.kind) >= 0 ? body.kind : '', message = clean_(body.message, 500);
  if (!kind || !message) return { ok: false, error: 'invalid', message: 'Pick a type and describe it first.' };
  if (!rateOk_(c.id, 'feedback', 5, 600)) return TOO_FAST;
  const id = newId_('C');
  appendObj_(TAB.comments, { 'Comment ID': id, 'Announcement ID': '', 'Posted At': nowIso_(), 'Finder ID': c.id, 'From Admin': '', 'Message': message, 'Removed At': '', 'Kind': kind, 'Done At': '' });
  log_(c, '', c.id, 'feedback_added', '', kind, id);
  return announcements_(c);
}
function adminFeedbackDone_(c, body) {
  if (comments_(c) === null) return { ok: false, error: 'setup', message: 'Run setupTabs in the finder script.' };
  const r = readTab_(TAB.comments).rows.find(x => x['Kind'] && x['Comment ID'] === clean_(body.feedbackId, 40) && !x['Removed At']);
  if (!r) return { ok: false, error: 'not-found', message: 'That report is gone.' };
  setCell_(TAB.comments, r._row, 'Done At', body.done === true ? nowIso_() : '');
  log_(c, '', r['Finder ID'], 'feedback_status', '', body.done === true ? 'done' : 'open', r['Comment ID']);
  return announcements_(c);
}
// Who sees what: you see every comment with real names. A finder sees their own, your replies to them and your notes to everyone.
// Other finders' comments show only when you switch that on, and then only with their username, never their real name or ID.
function comments_(c) {
  let rows;
  try { rows = readTab_(TAB.comments).rows; }
  catch (e) { if (/missing tab/.test(String(e.message || e))) return null; throw e; }
  const admin = !!c && c.role === 'admin', open = opt_('comments_public'), finders = readTab_(TAB.finders).rows;
  return rows.filter(r => {
    if (r['Removed At'] || r['Kind']) return false;
    if (admin) return true;
    if (r['From Admin'] === 'yes') return !r['Finder ID'] || r['Finder ID'] === c.id;
    return r['Finder ID'] === c.id || open;
  }).map(r => {
    const f = finders.find(x => x['Finder ID'] === r['Finder ID']), fromAdmin = r['From Admin'] === 'yes', mine = !admin && !fromAdmin && r['Finder ID'] === c.id;
    const who = fromAdmin ? (admin && f ? 'You, to ' + f['Name'] : admin ? 'You, to everyone' : r['Finder ID'] ? 'Isaiah, to you' : 'Isaiah')
      : admin ? (f ? f['Name'] + (f['Username'] ? ' (@' + f['Username'] + ')' : '') : r['Finder ID']) : mine ? 'You' : (f && f['Username'] ? '@' + f['Username'] : 'Another finder');
    const out = { id: r['Comment ID'], at: r['Posted At'], who: who, message: r['Message'], fromAdmin: fromAdmin };
    if (admin && !fromAdmin) out.finderId = r['Finder ID'];
    return { news: r['Announcement ID'], out: out };
  });
}
function addComment_(c, body) {
  if (comments_(c) === null) return { ok: false, error: 'setup', message: 'Comments are not switched on yet. Run setupTabs in the finder script.' };
  const admin = c.role === 'admin', news = clean_(body.id, 40), message = clean_(body.message, 500);
  if (!(newsRows_() || []).some(r => r['Announcement ID'] === news && !r['Removed At'])) return { ok: false, error: 'not-found', message: 'That announcement is gone.' };
  if (!message) return { ok: false, error: 'invalid', message: 'Type a comment first.' };
  if (!admin && !rateOk_(c.id, 'comment', 10, 600)) return TOO_FAST;
  let to = admin ? clean_(body.finderId, 40) : c.id;
  if (admin && to) { const f = findFinder_(to); if (!f) return { ok: false, error: 'not-found', message: 'That finder was not found.' }; to = f['Finder ID']; }
  const cid = newId_('C');
  appendObj_(TAB.comments, { 'Comment ID': cid, 'Announcement ID': news, 'Posted At': nowIso_(), 'Finder ID': to, 'From Admin': admin ? 'yes' : '', 'Message': message, 'Removed At': '' });
  log_(c, '', to, 'comment_added', '', '', cid);
  return announcements_(c);
}
function adminRemoveComment_(c, body) {
  let rows;
  try { rows = readTab_(TAB.comments).rows; } catch (e) { return { ok: false, error: 'setup', message: 'Run setupTabs in the finder script.' }; }
  const r = rows.find(x => x['Comment ID'] === clean_(body.commentId, 40) && !x['Removed At']);
  if (!r) return { ok: false, error: 'not-found', message: 'That comment is already gone.' };
  setCell_(TAB.comments, r._row, 'Removed At', nowIso_());
  log_(c, '', r['Finder ID'], 'comment_removed', '', '', r['Comment ID']);
  return announcements_(c);
}
function adminPostNews_(c, body) {
  if (!newsRows_()) return NEWS_SETUP;
  const title = clean_(body.title, 80), message = clean_(body.message, 1500);
  if (!title || !message) return { ok: false, error: 'invalid', message: 'Give the announcement a title and a message.' };
  const id = newId_('N');
  appendObj_(TAB.news, { 'Announcement ID': id, 'Posted At': nowIso_(), 'Title': title, 'Message': message, 'Important': body.important === true ? 'yes' : '', 'Removed At': '' });
  log_(c, '', '', 'announcement_posted', '', title, id);
  return announcements_(c);
}
function adminRemoveNews_(c, body) {
  const rows = newsRows_();
  if (!rows) return NEWS_SETUP;
  const r = rows.find(x => x['Announcement ID'] === clean_(body.id, 40) && !x['Removed At']);
  if (!r) return { ok: false, error: 'not-found', message: 'That announcement is already gone.' };
  setCell_(TAB.news, r._row, 'Removed At', nowIso_());
  log_(c, '', '', 'announcement_removed', r['Title'], '', r['Announcement ID']);
  return announcements_(c);
}
// Each part is timed for the Diagnosis report (milliseconds, names only), so a slow "Load scout screens" says which part was slow.
let PARTS_ = null;
function finderBoot_(c) {
  const parts = {}, T = (k, fn) => { const t0 = Date.now(); const v = fn(); parts[k] = Date.now() - t0; return v; };
  const out = { ok: true, announcements: T('news', () => announcements_(c)), my_finds: T('leads', () => myFinds_(c)), my_payouts: T('earnings', () => myPayouts_(c)), profile: T('profile', () => profile_(c)), price_guide: T('prices', () => priceGuideFor_(c)) };
  PARTS_ = parts;
  return out;
}
function adminBoot_(c, body) {
  // Each part is timed (milliseconds, sent back as "timing") so the Speed check card can show which part of a big load is slow.
  const tm = {}, T = (k, fn) => { const t0 = Date.now(); const v = fn(); tm[k] = Date.now() - t0; return v; };
  // rest:true = only the other screens (price guide, news, pictures, rates, alerts, matches, settings, blocked, full lead list). The page asks for this and the main five at the same time, so a full load takes as long as the slower of the two instead of both added together.
  if (body && body.rest === true) {
    const o = { ok: true, timing: tm }, add2 = (k, fn) => { try { const v = T(k, fn); if (v && v.ok) o[k] = v; } catch (e) { } };
    add2('admin_finds_all', () => adminFinds_({ status: '' }));
    add2('price_guide', () => priceGuideFor_(c)); add2('announcements', () => announcements_(c)); add2('admin_avatars', () => adminAvatars_());
    add2('admin_rates', () => adminRates_()); add2('admin_alerts', () => adminAlerts_()); add2('admin_matches', () => adminMatches_());
    add2('admin_settings', () => adminSettings_()); add2('admin_blocked', () => adminBlocked_());
    return o;
  }
  const pay = T('payouts', () => adminPayouts_()), out = { ok: true, admin_finds: T('finds', () => adminFinds_({ status: 'Pending' })), admin_avail: T('avail', () => adminAvail_()), admin_payouts: pay, admin_scoreboard: T('scoreboard', () => adminScoreboard_(pay)), admin_finders: T('finders', () => adminFinders_()), timing: tm };
  if (!(body && body.full === true)) return out;
  // Everything your screens need, in one request (the site then works from this copy, like the My Money site). Each part is optional: one that fails is just left out and loads on its own.
  const add = (k, fn) => { try { const v = T(k, fn); if (v && v.ok) out[k] = v; } catch (e) { } };
  add('admin_finds_all', () => adminFinds_({ status: '' }));
  add('price_guide', () => priceGuideFor_(c)); add('announcements', () => announcements_(c)); add('admin_avatars', () => adminAvatars_());
  add('admin_rates', () => adminRates_()); add('admin_alerts', () => adminAlerts_()); add('admin_matches', () => adminMatches_());
  add('admin_settings', () => adminSettings_()); add('admin_blocked', () => adminBlocked_());
  return out;
}
let RC_COVER_ = null;      // finders who get a receipt email in this request, so they do not also get the plain alert email for the same event
function flushDeferred_() { const q = DEFER_ || []; DEFER_ = null; q.forEach(fn => { try { fn(); } catch (e) { } }); RC_COVER_ = null; }
// Crashes used to vanish with only a vague message. Now the reason is written to Finder History (action "server_error", admin only, never shown to finders) and to the Apps Script log. It never records passwords, tokens or what was typed, only the action name and the error text.
function recordError_(action, why) {
  try { log2_('ERROR in ' + action + ': ' + why); } catch (x) { }
  try { log_({ actor: 'system', actorId: 'system', actingAs: '' }, '', '', 'server_error', action, why, ''); } catch (x) { }
}
function doPost(e) {
  memoReset_();
  DEFER_ = [];
  LOGBUF_ = [];
  NOTIFIED_ = null;
  PARTS_ = null;
  const lock = LockService.getScriptLock();
  let held = false;
  let actionName = '';
  const started = Date.now();
  let body, who_ = null, lockMs = 0, failed = '', saved = null;
  try {
    try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (x) { return json({ ok: false, error: 'bad json' }); }
    if (!body || typeof body !== 'object') return json({ ok: false, error: 'bad json' });
    const a = String(body.action || '');
    actionName = a.slice(0, 40);
    if (a === 'ping') return json({ ok: true });
    if (a === 'version') return json(versionFor_(body));
    if (needsLock_(a, body)) {
      if (a === 'submit') warmSubmit_(body);
      const w = Date.now();
      // Diagnosis notes are never worth making a lead wait: give up quickly and let the page send them later.
      if (a === 'diag') { if (!lock.tryLock(2000)) return json({ ok: false, error: 'busy' }); }
      else { try { lock.waitLock(20000); } finally { lockMs = Date.now() - w; } }   // measured even when the wait fails
      held = true;
    }
    if (a === 'activate') { const r = activate_(body); if (r.ok) bumpVer_(['all']); return json(r); }
    if (a === 'login') return json(withBoot_(login_(body), body, 'finder'));
    if (a === 'check_invite') return json(checkInvite_(body));
    if (a === 'check_username') return json(checkUsername_(body));
    if (a === 'admin_login') return json(withBoot_(adminLogin_(body), body, 'admin'));
    const c = ctxFor_(body);
    if (!c) return json({ ok: false, error: 'auth' });
    who_ = c;
    if (held) VER_ = { a: a, body: body, c: c };
    if (a === 'logout') { endSession_(body.token); return json({ ok: true }); }
    if (c.role === 'admin') {
      switch (a) {
        case 'admin_boot': return json(adminBoot_(c, body));
        case 'announcements': return json(announcements_(c));
        case 'admin_feedback_done': return json(adminFeedbackDone_(c, body));
        case 'add_comment': return json(addComment_(c, body));
        case 'admin_remove_comment': return json(adminRemoveComment_(c, body));
        case 'admin_post_announcement': return json(adminPostNews_(c, body));
        case 'admin_remove_announcement': return json(adminRemoveNews_(c, body));
        case 'admin_finds': return json(adminFinds_(body));
        case 'admin_get_find': return json(adminGetFind_(c, body));
        case 'admin_lookup': return json(adminLookup_(body));
        case 'admin_set_status': return json(adminSetStatus_(c, body));
        case 'admin_bulk_status': return json(adminBulkStatus_(c, body));
        case 'admin_neg_pay': return json(adminNegPay_(c, body));
        case 'admin_neg_paid': return json(adminNegPaid_(c, body));
        case 'admin_seller': return json(adminSeller_(body));
        case 'admin_block_seller': return json(adminBlockSeller_(c, body));
        case 'admin_unblock_seller': return json(adminUnblockSeller_(c, body));
        case 'admin_blocked': return json(adminBlocked_());
        case 'admin_insights': return json(adminInsights_(body));
        case 'admin_add_note': return json(addNote_(c, body, true));
        case 'admin_edit_note': return json(editNote_(c, body, true));
        case 'admin_finders': return json(adminFinders_());
        case 'admin_add_finder': return json(adminAddFinder_(c, body));
        case 'admin_reset_finder': return json(adminResetFinder_(c, body));
        case 'admin_set_active': return json(adminSetActive_(c, body));
        case 'admin_delete_finder': return json(adminDeleteFinder_(c, body));
        case 'admin_pay_accepted': return json(adminPayAccepted_(c, body));
        case 'admin_pay_remove': return json(adminPayRemove_(c, body));
        case 'admin_mark_purchased': return json(adminMarkPurchased_(c, body));
        case 'admin_purchase_match': return json(adminPurchaseMatch_(c, body));
        case 'admin_matches': return json(adminMatches_());
        case 'admin_match_confirm': return json(adminMatchConfirm_(c, body));
        case 'admin_match_dismiss': return json(adminMatchDismiss_(c, body));
        case 'admin_unpurchase': return json(adminUnpurchase_(c, body));
        case 'admin_mark_paid': return json(adminMarkPaid_(c, body));
        case 'admin_accept_pay': return json(adminAcceptPay_(c, body));
        case 'admin_pay_part': { const r = adminPayPart_(c, body); delete r._recs; delete r._hadRequest; return json(r); }
        case 'admin_record_payment': return json(adminRecordPayment_(c, body));
        case 'pay_get': return json(payGet_(c, body));
        case 'pay_msg': return json(payMsg_(c, body));
        case 'admin_pay_resolve': return json(adminPayResolve_(c, body));
        case 'admin_pay_reopen': return json(adminPayReopen_(c, body));
        case 'admin_pay_remind': return json(adminPayRemind_(c, body));
        case 'admin_pay_verify': return json(adminPayVerify_());
        case 'admin_pay_attach': return json(adminPayAttach_(c, body));
        case 'admin_pay_log': return json(adminPayLog_(c, body));
        case 'admin_scout_extra': return json(adminScoutExtra_(c, body));
        case 'admin_unpaid': return json(adminUnpaid_(c, body));
        case 'admin_payouts': return json(adminPayouts_());
        case 'admin_scoreboard': return json(adminScoreboard_());
        case 'admin_rates': return json(adminRates_());
        case 'admin_settings': return json(adminSettings_());
        case 'admin_set_settings': return json(adminSetSettings_(c, body));
        case 'admin_set_reasons': return json(adminSetReasons_(c, body));
        case 'admin_set_game': return json(adminSetGame_(c, body));
        case 'admin_set_game_finder': return json(adminSetGameFinder_(c, body));
        case 'admin_rewards': return json(adminRewards_());
        case 'admin_set_rewards': return json(adminSetRewards_(c, body));
        case 'admin_reward_decide': return json(adminRewardDecide_(c, body));
        case 'admin_reward_paid': return json(adminRewardPaid_(c, body));
        case 'admin_reward_bonus': return json(adminRewardBonus_(c, body));
        case 'admin_avatars': return json(adminAvatars_());
        case 'admin_clear_avatar': return json(adminClearAvatar_(c, body));
        case 'admin_set_username': return json(adminSetUsername_(c, body));
        case 'admin_reviews': return json(adminReviews_());
        case 'admin_review_get': return json(adminReviewGet_(c, body));
        case 'review_get': return json(reviewGet_(c, body));
        case 'review_image': return json(reviewImage_(c, body));
        case 'review_msg': return json(reviewMsg_(c, body));
        case 'admin_review_decide': return json(adminReviewDecide_(c, body));
        case 'admin_opened': return json(adminOpened_(c, body));
        case 'admin_diag': return json(adminDiag_(body));
        case 'admin_diag_fix': return json(adminDiagFix_(c, body));
        case 'admin_diag_set': return json(adminDiagSet_(c, body));
        case 'admin_diag_clear': return json(adminDiagClear_(c));
        case 'admin_receipts': return json(adminReceipts_());
        case 'admin_receipt_test': return json(adminReceiptTest_(c));
        case 'admin_push': return json(adminPush_(c, body));
        case 'admin_push_test': return json(adminPushTest_());
        case 'admin_alerts': return json(adminAlerts_());
        case 'admin_set_alerts': return json(adminSetAlerts_(c, body));
        case 'admin_checklist': return json(adminChecklist_(c, body));
        case 'admin_avail': return json(adminAvail_());
        case 'admin_set_avail': return json(adminSetAvail_(c, body));
        case 'admin_add_rule': return json(adminAddRule_(c, body));
        case 'admin_add_rules': return json(adminAddRules_(c, body));
        case 'admin_remove_rule': return json(adminRemoveRule_(c, body));
        case 'admin_set_rate': return json(adminSetRate_(c, body));
        case 'admin_set_price_guide': return json(adminSetPriceGuide_(c, body));
        case 'suggest_places': return json(suggestPlaces_(c, body));
        case 'link_preview': return json(linkPreview_(c, body));
        case 'price_guide': return json(priceGuideFor_(c));
        case 'admin_price_decide': return json(adminPriceDecide_(c, body));
      }
      return json({ ok: false, error: 'unknown' });
    }
    switch (a) {
      case 'finder_boot': return json(finderBoot_(c));
      case 'profile': return json(profile_(c));
      case 'suggest_places': return json(suggestPlaces_(c, body));
      case 'link_preview': return json(linkPreview_(c, body));
      case 'price_guide': return json(priceGuideFor_(c));
      case 'price_suggest': return json(suggestPrice_(c, body));
      case 'set_prefs': return json(setPrefs_(c, body));
      case 'email_send_code': return json(emailSendCode_(c));
      case 'email_verify': return json(emailVerify_(c, body));
      case 'check_dup': { if (c.actor !== 'admin' && !rateOk_(c.id, 'dup', 120, 600)) return json(TOO_FAST); const d = checkDup_(body.url); if (d.ok && d.duplicate && !body.sendId && !(d._hit['Finder ID'] === c.id && d._hit['Status'] !== 'Rejected')) logCheck_(c, d); return json(d.ok ? { ok: true, duplicate: d.duplicate, mine: !!(sendIdSeen_(c, body) || (d.duplicate && d._hit && d._hit['Finder ID'] === c.id && d._hit['Status'] !== 'Rejected')), site: d.site } : d); }
      case 'submit': { const sr = submit_(c, body); saved = !!(sr && sr.ok); return json(sr); }
      case 'diag': return json(diagIn_(c, body));
      case 'my_finds': return json(myFinds_(c));
      case 'set_username': return json(setUsername_(c, body));
      case 'change_password': return json(changePassword_(c, body));
      case 'set_avatar': return json(setAvatar_(c, body));
      case 'announcements': return json(announcements_(c));
      case 'add_feedback': return json(addFeedback_(c, body));
      case 'add_comment': return json(addComment_(c, body));
      case 'welcome_seen': return json(welcomeSeen_(c));
      case 'tour_seen': return json(tourSeen_(c, body));
      case 'news_seen': return json(newsSeen_(c, body));
      case 'send_failed': return json(sendFailed_(c, body));
      case 'report_read': return json(reportRead_(c, body));
      case 'my_payouts': return json(myPayouts_(c));
      case 'payout_request': return json(payoutRequest_(c, body));
      case 'pay_get': return json(payGet_(c, body));
      case 'pay_viewed': return json(payViewed_(c, body));
      case 'pay_confirm': return json(payConfirm_(c, body));
      case 'pay_dispute': return json(payDispute_(c, body));
      case 'pay_msg': return json(payMsg_(c, body));
      case 'set_goal': return json(setGoal_(c, body));
      case 'game_seen': return json(gameSeen_(c, body));
      case 'reward_claim': return json(rewardClaim_(c, body));
      case 'reward_collect': return json(rewardCollect_(c, body));
      case 'meet_slots': return json(meetSlots_(c, body));
      case 'meet_places': return json(meetPlaces_());
      case 'get_find': return json(getFind_(c, body));
      case 'review_request': return json(reviewRequest_(c, body));
      case 'review_get': return json(reviewGet_(c, body));
      case 'review_image': return json(reviewImage_(c, body));
      case 'review_msg': return json(reviewMsg_(c, body));
      case 'add_note': return json(addNote_(c, body, false));
      case 'edit_note': return json(editNote_(c, body, false));
    }
    return json({ ok: false, error: 'unknown' });
  } catch (err) {
    const why = String((err && err.message) || err);
    recordError_(actionName, why);
    failed = why;
    if (!(who_ && who_.role === 'admin')) diagServerError_(who_, actionName, err, body && body.rid);
    if (/lock/i.test(why) && /(obtain|time|wait)/i.test(why)) return json({ ok: false, error: 'busy', message: 'The sheet is busy with someone else right now. Wait a few seconds and press the button again.' });
    return json({ ok: false, error: 'server', message: 'Something went wrong. Nothing was lost; try again.' });
  } finally {
    if (body && typeof body.rid === 'string' && actionName !== 'diag') {
      const ms = Date.now() - started;
      if (actionName === 'submit' || failed || ms > DIAG_SLOW_MS) diagRemember_(body.rid, Object.assign({ ms: ms, lockMs: lockMs, saved: saved, error: failed ? scrub_(failed, 120) : '' }, PARTS_ ? { parts: PARTS_ } : null));
    }
    try { flushLog_(); } catch (x) { try { log2_('HISTORY WRITE FAILED: ' + ((x && x.message) || x)); } catch (y) { } }
    LOGBUF_ = null;
    if (held && VER_) { try { bumpFor_(VER_.a, VER_.body, VER_.c); } catch (x) { } }
    VER_ = null;
    memoReset_();
    if (held) bustFinders_(TAB.finders);        // a request that changed the sheet leaves no old sign-in list behind
    if (held) { try { lock.releaseLock(); } catch (x) { } }
    flushDeferred_();
  }
}
