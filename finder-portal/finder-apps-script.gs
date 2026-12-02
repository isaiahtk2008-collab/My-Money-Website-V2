// Finder Portal script (Phase 1). This is its OWN Apps Script project (script.google.com > New project). It is NOT the dashboard script.
// It opens your sheet by ID and can ONLY touch these six tabs: Finders, Finds, Finder Notes, Finder History, Finder Rates, Finder Settings.
// Every other tab (Expenses, Master Inventory, Owed, ...) is unreachable from this script: tab_() refuses any name that is not in TAB.
/* ================= EDIT THESE TWO LINES (the only parts you ever change) ================= */
const SHEET_ID = 'PASTE-SHEET-ID';                                  // the long text in your sheet's link, between /d/ and /edit
const ADMIN_PASSWORD_TO_SET = 'TYPE-YOUR-ADMIN-PASSWORD-HERE';       // 10+ characters. Used ONLY when you run setupAdminPassword. Erase it afterwards.
/* ================= END OF THE PART YOU EDIT ================= */

// HOW TO INSTALL (do this on the TESTING copy of the sheet first):
//   1. Paste this whole file into a new project at script.google.com. Fill in the two lines above and press Save (Ctrl+S).
//   2. In the toolbar pick  setupAdminPassword  and press Run. Click Allow when Google asks. The Execution log must say: Admin password saved.
//      Then ERASE your password from the line above and Save again.
//   3. Pick  selfCheck  and press Run. The Execution log must say: SELF CHECK OK
//   4. Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone. Copy the /exec link into finder-portal/index.html (API_URL_SETTING).
// Finders never get a Google sign-in. They get a Finder ID and a one-time invite code from you, then choose their own password.
// Your admin password also works on ANY finder account (every use is recorded in Finder History as "admin acting as").
// Passwords are stored as salted hashes. Nothing is ever deleted from Finder History or Finder Notes (edits add a new row; old text stays).

const TAB = { finders: 'Finders', finds: 'Finds', notes: 'Finder Notes', history: 'Finder History', rates: 'Finder Rates', settings: 'Finder Settings' };
const FINDER_SESSION_HOURS = 24 * 14;
const ADMIN_SESSION_HOURS = 12;
const MAX_SESSIONS = 50;                // a Script property holds ~9 KB; 50 sessions stay well under it
const PW_ROUNDS = 1000;
const MIN_PW = 8;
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
const FIND_PUBLIC = ['Find ID', 'Submitted At', 'Listing URL', 'Source Site', 'Listing Type', 'Status', 'Device Type', 'Asking Price', 'Purchase Price', 'Meetup At', 'Over 45 Min Flag', 'Rejection Reason', 'Purchased', 'Purchase Date', 'Pay Amount', 'Paid At'].concat(DETAIL_FIELDS);
const PUBLIC_ACTIONS = ['submitted', 'status_changed', 'reopened', 'note_added', 'note_edited', 'consent', 'activated', 'purchased', 'purchase_undone', 'paid', 'unpaid'];
const DEFAULT_RATES = { sent: 10, negotiated: 15, delivered: 25 };       // CAD; change them in the Rates screen, never here
const ADMIN_ONLY_FIELDS = ['Final Buy Price', 'Pay Tier', 'Pay Override CAD'];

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

/* ---------- sheet access (ONLY the six tabs in TAB) ---------- */
function tab_(name) {
  if (Object.keys(TAB).map(k => TAB[k]).indexOf(name) < 0) throw new Error('tab not allowed: ' + name);
  const s = SpreadsheetApp.openById(SHEET_ID).getSheetByName(name);
  if (!s) throw new Error('missing tab: ' + name);
  return s;
}
function readTab_(name) {
  const s = tab_(name);
  const v = s.getDataRange().getValues();
  const head = (v[0] || []).map(str_);
  const rows = [];
  for (let i = 1; i < v.length; i++) {
    if (v[i].every(c => c === '' || c === null)) continue;
    const o = { _row: i + 1 };
    head.forEach((h, j) => { o[h] = str_(v[i][j]); });
    rows.push(o);
  }
  return { sheet: s, head: head, rows: rows };
}
function appendObj_(name, obj) {
  const s = tab_(name);
  const head = s.getRange(1, 1, 1, Math.max(s.getLastColumn(), 1)).getValues()[0].map(str_);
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
  const head = s.getRange(1, 1, 1, Math.max(s.getLastColumn(), 1)).getValues()[0].map(str_);
  const c = head.indexOf(header);
  if (c < 0) throw new Error('missing column: ' + header);
  const rg = s.getRange(rowNum, c + 1);
  rg.setNumberFormat('@');
  rg.setValue(tx_(val));
}
function getSetting_(key, dflt) {
  try {
    const r = readTab_(TAB.settings).rows.find(x => x['Key'] === key);
    return r && r['Value'] !== '' ? r['Value'] : dflt;
  } catch (e) { return dflt; }
}

/* ---------- history (append only: this script never edits or deletes a history row) ---------- */
function log_(c, findId, finderId, action, oldV, newV, reason) {
  appendObj_(TAB.history, {
    'Event ID': newId_('E'), 'Timestamp': nowIso_(), 'Find ID': findId || '', 'Finder ID': finderId || '',
    'Actor Role': c.actor, 'Actor ID': c.actorId || '', 'Acting As': c.actingAs || '',
    'Action': action, 'Old Value': str_(oldV).slice(0, 300), 'New Value': str_(newV).slice(0, 300), 'Reason': str_(reason).slice(0, 300)
  });
}

/* ---------- sessions (only a hash of each token is stored) ---------- */
const SESSIONS_KEY = 'fp.sessions';
function props_() { return PropertiesService.getScriptProperties(); }
function loadSessions_() {
  try { const o = JSON.parse(props_().getProperty(SESSIONS_KEY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; }
}
function newSession_(role, id, adminActing) {
  const token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  const now = Date.now();
  const all = loadSessions_();
  Object.keys(all).forEach(h => { if (!(all[h].e > now)) delete all[h]; });
  const mine = sha256_(token);
  const hours = role === 'admin' ? ADMIN_SESSION_HOURS : FINDER_SESSION_HOURS;
  const entry = { e: now + hours * 3600000, r: role, i: id || '' };
  if (adminActing) entry.a = 1;
  const others = Object.keys(all).sort((a, b) => all[b].e - all[a].e).slice(0, MAX_SESSIONS - 1);
  const out = {};
  out[mine] = entry;
  others.forEach(h => { out[h] = all[h]; });
  props_().setProperty(SESSIONS_KEY, JSON.stringify(out));
  return { token: token, expires: entry.e };
}
function sessionLookup_(token) {
  if (!token || typeof token !== 'string') return null;
  const s = loadSessions_()[sha256_(token)];
  return s && s.e > Date.now() ? s : null;
}
function endSession_(token) {
  const all = loadSessions_();
  delete all[sha256_(token)];
  props_().setProperty(SESSIONS_KEY, JSON.stringify(all));
}
function revokeAllSessions() { props_().setProperty(SESSIONS_KEY, '{}'); }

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
  const need = {
    'Finders': ['Finder ID', 'Name', 'Password Hash', 'Salt', 'Active', 'Consent Given', 'Failed Attempts', 'Locked Until'],
    'Finds': ['Find ID', 'Submitted At', 'Finder ID', 'Listing URL', 'Dup Key', 'Status', 'Device Type', 'Asking Price', 'Purchase Price', 'Meetup At', 'Dealbreakers Confirmed', 'Rejection Reason', 'Row ID'].concat(DETAIL_FIELDS),
    'Finder Notes': ['Note ID', 'Find ID', 'Visibility', 'Text', 'Supersedes Note ID', 'Hidden'],
    'Finder History': ['Event ID', 'Timestamp', 'Action', 'Acting As'],
    'Finder Rates': ['Tier', 'Amount CAD', 'Effective From'],
    'Finder Settings': ['Key', 'Value']
  };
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
function parseListing_(u) {
  u = clean_(u, 600);
  if (u.length < 12 || !/^https?:\/\//i.test(u)) return null;
  const m = /^https?:\/\/([^\/?#:@]+)(?::\d+)?([^?#]*)/i.exec(u);
  if (!m) return null;
  const host = m[1].toLowerCase().replace(/^(www|m|mobile|web|touch)\./, '');
  const path = m[2].replace(/\/+$/, '');
  if (host.indexOf('.') < 0) return null;
  let key, site;
  let x;
  if (/(^|\.)facebook\.com$|(^|\.)fb\.com$/.test(host)) {
    site = 'Facebook';
    x = /\/marketplace\/item\/(\d+)/.exec(path) || /\/commerce\/listing\/(\d+)/.exec(path);
    key = x ? 'fb:' + x[1] : 'url:' + host + path.toLowerCase();
  } else if (/(^|\.)kijiji\.ca$/.test(host)) {
    site = 'Kijiji';
    x = /\/(\d{6,})$/.exec(path);
    key = x ? 'kj:' + x[1] : 'url:' + host + path.toLowerCase();
  } else if (/craigslist\.org$/.test(host)) {
    site = 'Craigslist';
    x = /\/(\d{8,})\.html$/.exec(path);
    key = x ? 'cl:' + host + ':' + x[1] : 'url:' + host + path.toLowerCase();
  } else {
    site = host;
    key = 'url:' + host + path.toLowerCase();
  }
  return { url: u, key: key, site: site };
}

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
  const f = findFinder_(s.i);
  if (!f || String(f['Active']).toLowerCase() !== 'yes') return null;
  if (s.a) return { role: 'finder', id: f['Finder ID'], actor: 'admin', actorId: 'admin', actingAs: f['Finder ID'] };
  return { role: 'finder', id: f['Finder ID'], actor: 'finder', actorId: f['Finder ID'], actingAs: '' };
}
function findFinder_(id) {
  id = String(id || '').trim().toLowerCase();
  if (!id) return null;
  return readTab_(TAB.finders).rows.find(r => String(r['Finder ID']).toLowerCase() === id) || null;
}

/* ---------- sign-in ---------- */
function activate_(body) {
  if (loginPaused_()) return { ok: false, error: 'busy', message: 'Too many attempts. Try again in a few minutes.' };
  const f = findFinder_(body.finderId);
  const bad = { ok: false, error: 'invalid', message: 'That Finder ID or invite code is not right.' };
  if (!f || String(f['Active']).toLowerCase() !== 'yes' || String(f['Password Hash']).indexOf('INVITE:') !== 0) { noteFail_(); return bad; }
  if (!safeEq_(hashPw_(String(body.inviteCode || '').trim().toUpperCase(), f['Salt']), f['Password Hash'].slice(7))) { noteFail_(); return bad; }
  const pw = String(body.password || '');
  if (pw.length < MIN_PW) return { ok: false, error: 'weak', message: 'Choose a password of at least ' + MIN_PW + ' characters.' };
  if (pw.toLowerCase() === String(f['Name']).toLowerCase() || pw.toLowerCase() === String(f['Finder ID']).toLowerCase()) return { ok: false, error: 'weak', message: 'Your password cannot be your name or Finder ID.' };
  if (String(getSetting_('consent_required', 'yes')).toLowerCase() === 'yes' && body.consent !== true) return { ok: false, error: 'consent', message: 'You need to confirm the consent box (a parent or guardian must okay this if you are under 18).' };
  const salt = randCode_(16);
  setCell_(TAB.finders, f._row, 'Salt', salt);
  setCell_(TAB.finders, f._row, 'Password Hash', hashPw_(pw, salt));
  setCell_(TAB.finders, f._row, 'Consent Given', 'yes');
  setCell_(TAB.finders, f._row, 'Consent At', nowIso_());
  setCell_(TAB.finders, f._row, 'Consent Note', 'consent text ' + getSetting_('consent_text_version', 'v1') + ': ' + clean_(body.consentNote, 200));
  if (body.email) setCell_(TAB.finders, f._row, 'Email', clean_(body.email, 120));
  setCell_(TAB.finders, f._row, 'Failed Attempts', '0');
  setCell_(TAB.finders, f._row, 'Last Login', nowIso_());
  const c = { actor: 'finder', actorId: f['Finder ID'], actingAs: '' };
  log_(c, '', f['Finder ID'], 'consent', '', 'given', 'text ' + getSetting_('consent_text_version', 'v1'));
  log_(c, '', f['Finder ID'], 'activated', '', 'password set', '');
  const s = newSession_('finder', f['Finder ID'], false);
  return { ok: true, token: s.token, expires: s.expires, name: f['Name'], finderId: f['Finder ID'] };
}

function login_(body) {
  if (loginPaused_()) return { ok: false, error: 'busy', message: 'Too many attempts. Try again in a few minutes.' };
  const bad = { ok: false, error: 'invalid', message: 'That Finder ID or password is not right.' };
  const f = findFinder_(body.finderId);
  if (!f || String(f['Active']).toLowerCase() !== 'yes') { noteFail_(); return bad; }
  const pw = String(body.password || '');
  const isAdmin = adminPwOk_(pw);                      // your admin password works on any active account, even a locked one
  if (!isAdmin) {
    if (String(f['Password Hash']).indexOf('INVITE:') === 0 || !f['Password Hash']) { noteFail_(); return bad; }
    const lockedUntil = Date.parse(f['Locked Until']);
    if (lockedUntil > Date.now()) return { ok: false, error: 'locked', message: 'Too many wrong passwords. Try again in ' + Math.ceil((lockedUntil - Date.now()) / 60000) + ' minutes.' };
    if (!safeEq_(hashPw_(pw, f['Salt']), f['Password Hash'])) {
      const n = (parseInt(f['Failed Attempts'], 10) || 0) + 1;
      setCell_(TAB.finders, f._row, 'Failed Attempts', String(n));
      if (n >= LOCK_AFTER) { setCell_(TAB.finders, f._row, 'Locked Until', new Date(Date.now() + LOCK_MINUTES * 60000).toISOString()); setCell_(TAB.finders, f._row, 'Failed Attempts', '0'); }
      noteFail_();
      return bad;
    }
    setCell_(TAB.finders, f._row, 'Failed Attempts', '0');
    setCell_(TAB.finders, f._row, 'Last Login', nowIso_());
  } else {
    log_({ actor: 'admin', actorId: 'admin', actingAs: f['Finder ID'] }, '', f['Finder ID'], 'admin_login_as_finder', '', '', '');
  }
  const s = newSession_('finder', f['Finder ID'], isAdmin);
  return { ok: true, token: s.token, expires: s.expires, name: f['Name'], finderId: f['Finder ID'], adminActing: isAdmin };
}

function adminLogin_(body) {
  if (loginPaused_()) return { ok: false, error: 'busy', message: 'Too many attempts. Try again in a few minutes.' };
  if (!adminPwOk_(body.password)) { noteFail_(); return { ok: false, error: 'invalid', message: 'Wrong admin password.' }; }
  const s = newSession_('admin', 'admin', false);
  return { ok: true, token: s.token, expires: s.expires };
}

/* ---------- finder actions ---------- */
function publicFind_(r) {
  // Everything a finder may see about their OWN lead. The duplicate key is never sent.
  const o = {};
  FIND_PUBLIC.forEach(k => { o[k] = r[k] || ''; });
  return o;
}
function checkDup_(url) {
  const p = parseListing_(url);
  if (!p) return { ok: false, error: 'bad-url', message: 'Paste the full listing link (it must start with https://).' };
  const hit = readTab_(TAB.finds).rows.find(r => r['Dup Key'] === p.key);
  return { ok: true, duplicate: !!hit, site: p.site, _hit: hit || null, _p: p };
}
function submit_(c, body) {
  const d = checkDup_(body.url);
  if (!d.ok) return d;
  if (d.duplicate) {
    // The finder only learns "already submitted". The attempt is recorded so you can prove who sent it first.
    log_(c, d._hit['Find ID'], c.id, 'duplicate_blocked', '', d._p.key, '');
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
  let price = '', meetAt = '';
  if (pre) {
    const dt = DEVICE_TYPES.indexOf(clean_(body.deviceType, 20)) >= 0 ? clean_(body.deviceType, 20) : '';
    price = clean_(body.purchasePrice, 20).replace(/[$,\s]/g, '');
    meetAt = clean_(body.meetupAt, 40);
    if (!dt || !o['Model'] || !/^\d+(\.\d{1,2})?$/.test(price) || !meetAt || !o['Bought From'] || !o['Phone Number / Email'] || !o['Meetup Location / Address'])
      return { ok: false, error: 'invalid', message: 'Negotiated leads need the type, model, price reduced to, seller name, seller phone, meetup time and meetup location or address.' };
    o['Device Type'] = dt;
  } else { o['Device Type'] = DEVICE_TYPES.indexOf(clean_(body.deviceType, 20)) >= 0 ? clean_(body.deviceType, 20) : ''; }
  if (o['Condition'] && CONDITIONS.indexOf(o['Condition']) < 0) o['Condition'] = '';
  const cap = parseInt(getSetting_('daily_cap', String(DEFAULT_DAILY_CAP)), 10) || DEFAULT_DAILY_CAP;
  const since = Date.now() - 86400000;
  const mine = readTab_(TAB.finds).rows.filter(r => r['Finder ID'] === c.id && Date.parse(r['Submitted At']) > since).length;
  if (mine >= cap) return { ok: false, error: 'cap', message: 'Daily limit of ' + cap + ' leads reached. Try again tomorrow.' };
  const f = findFinder_(c.id);
  const id = newId_('F');
  const row = { 'Find ID': id, 'Submitted At': nowIso_(), 'Finder ID': c.id, 'Finder Name': f ? f['Name'] : '', 'Listing URL': d._p.url, 'Dup Key': d._p.key, 'Source Site': d._p.site,
    'Listing Type': type, 'Status': 'Pending', 'Asking Price': asking, 'Dealbreakers Confirmed': 'yes', 'Purchase Price': price, 'Meetup At': meetAt, 'Reopened Count': '0', 'Row ID': id };
  DETAIL_FIELDS.concat(['Device Type']).forEach(k => { row[k] = o[k]; });
  appendObj_(TAB.finds, row);
  log_(c, id, c.id, 'submitted', '', type + ' | ' + (o['Model'] || d._p.site) + (asking ? ' | $' + asking : ''), '');
  // Flag for YOU only (never blocks, never shown to the finder): negotiated more than the allowed amount below asking.
  if (pre && asking && parseFloat(asking) - parseFloat(price) > parseFloat(getSetting_('max_below_asking', '150')))
    log_(c, id, c.id, 'flag_price_gap', asking, price, 'negotiated more than ' + getSetting_('max_below_asking', '150') + ' below asking');
  return { ok: true, findId: id };
}
function myFinds_(c) {
  return { ok: true, finds: readTab_(TAB.finds).rows.filter(r => r['Finder ID'] === c.id).sort((a, b) => (a['Submitted At'] < b['Submitted At'] ? 1 : -1)).map(publicFind_) };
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
  return readTab_(TAB.history).rows.filter(h => h['Find ID'] === findId && (adminView || PUBLIC_ACTIONS.indexOf(h['Action']) >= 0))
    .sort((a, b) => (a['Timestamp'] < b['Timestamp'] ? -1 : 1))
    .map(h => adminView ? { at: h['Timestamp'], actor: h['Actor Role'], actorId: h['Actor ID'], actingAs: h['Acting As'], action: h['Action'], from: h['Old Value'], to: h['New Value'], reason: h['Reason'], finderId: h['Finder ID'] }
      : { at: h['Timestamp'], actor: h['Actor Role'], action: h['Action'], from: h['Old Value'], to: h['New Value'], reason: h['Reason'] });
}
function getFind_(c, body) {
  const r = ownFind_(c, clean_(body.findId, 40));
  if (!r) return { ok: false, error: 'not-found' };
  return { ok: true, find: publicFind_(r), notes: notesFor_(r['Find ID'], false), history: historyFor_(r['Find ID'], false) };
}
function addNote_(c, body, adminRoute) {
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
function profile_(c) {
  const f = findFinder_(c.id);
  return { ok: true, finderId: c.id, name: f['Name'], pushOn: f['Push On'] === 'yes', emailOn: f['Email On'] === 'yes', email: f['Email'], payByDays: getSetting_('pay_by_days', 'TBD'), adminActing: c.actor === 'admin' };
}
function setPrefs_(c, body) {
  const f = findFinder_(c.id);
  if (typeof body.pushOn === 'boolean') setCell_(TAB.finders, f._row, 'Push On', body.pushOn ? 'yes' : 'no');
  if (typeof body.emailOn === 'boolean') setCell_(TAB.finders, f._row, 'Email On', body.emailOn ? 'yes' : 'no');
  if (typeof body.email === 'string') setCell_(TAB.finders, f._row, 'Email', clean_(body.email, 120));
  return profile_(c);
}

/* ---------- admin actions ---------- */
function adminFinds_(body) {
  const st = clean_(body.status, 20);
  const rows = readTab_(TAB.finds).rows.filter(r => !st || r['Status'] === st).sort((a, b) => (a['Submitted At'] < b['Submitted At'] ? 1 : -1));
  return { ok: true, finds: rows.map(r => { const o = publicFind_(r); o['Finder ID'] = r['Finder ID']; o['Finder Name'] = r['Finder Name']; o['Reopened Count'] = r['Reopened Count']; ADMIN_ONLY_FIELDS.forEach(k => { o[k] = r[k] || ''; }); return o; }) };
}
function adminGetFind_(c, body) {
  const r = readTab_(TAB.finds).rows.find(x => x['Find ID'] === clean_(body.findId, 40));
  if (!r) return { ok: false, error: 'not-found' };
  const o = publicFind_(r); o['Finder ID'] = r['Finder ID']; o['Finder Name'] = r['Finder Name']; o['Dup Key'] = r['Dup Key']; o['Reopened Count'] = r['Reopened Count']; ADMIN_ONLY_FIELDS.forEach(k => { o[k] = r[k] || ''; });
  return { ok: true, find: o, notes: notesFor_(r['Find ID'], true), history: historyFor_(r['Find ID'], true) };
}
// reason is OPTIONAL: you can reject (or accept) without giving one. Reopening a rejected link is logged.
function adminSetStatus_(c, body) {
  const r = readTab_(TAB.finds).rows.find(x => x['Find ID'] === clean_(body.findId, 40));
  if (!r) return { ok: false, error: 'not-found' };
  const to = clean_(body.status, 20);
  if (STATUSES.indexOf(to) < 0) return { ok: false, error: 'invalid', message: 'Status must be Pending, In negotiation, Accepted or Rejected.' };
  const from = r['Status'];
  if (from === to) return { ok: true, unchanged: true };
  const reason = clean_(body.reason, 300);
  const reopen = from === 'Rejected' && to !== 'Rejected';
  setCell_(TAB.finds, r._row, 'Status', to);
  setCell_(TAB.finds, r._row, 'Rejection Reason', to === 'Rejected' ? reason : '');
  if (reopen) setCell_(TAB.finds, r._row, 'Reopened Count', String((parseInt(r['Reopened Count'], 10) || 0) + 1));
  log_(c, r['Find ID'], r['Finder ID'], reopen ? 'reopened' : 'status_changed', from, to, reason);
  return { ok: true, status: to };
}
function adminAddFinder_(c, body) {
  const name = clean_(body.name, 60);
  if (!name) return { ok: false, error: 'invalid', message: 'Enter a name or nickname.' };
  const id = 'FND-' + randCode_(4);
  const invite = randCode_(10);
  const salt = randCode_(16);
  appendObj_(TAB.finders, { 'Finder ID': id, 'Name': name, 'Password Hash': 'INVITE:' + hashPw_(invite, salt), 'Salt': salt, 'Active': 'yes', 'Created At': nowIso_(), 'Consent Given': 'no', 'Push On': 'no', 'Email On': 'no', 'Failed Attempts': '0', 'Row ID': id });
  log_(c, '', id, 'finder_created', '', name, '');
  return { ok: true, finderId: id, name: name, inviteCode: invite };        // the invite code is shown once; only its hash is kept
}
function adminResetFinder_(c, body) {
  const f = findFinder_(body.finderId);
  if (!f) return { ok: false, error: 'not-found' };
  const invite = randCode_(10), salt = randCode_(16);
  setCell_(TAB.finders, f._row, 'Salt', salt);
  setCell_(TAB.finders, f._row, 'Password Hash', 'INVITE:' + hashPw_(invite, salt));
  setCell_(TAB.finders, f._row, 'Failed Attempts', '0');
  setCell_(TAB.finders, f._row, 'Locked Until', '');
  log_(c, '', f['Finder ID'], 'finder_reset', '', 'new invite issued', '');
  return { ok: true, finderId: f['Finder ID'], inviteCode: invite };
}
function adminSetActive_(c, body) {
  const f = findFinder_(body.finderId);
  if (!f) return { ok: false, error: 'not-found' };
  const to = body.active === true ? 'yes' : 'no';
  setCell_(TAB.finders, f._row, 'Active', to);
  log_(c, '', f['Finder ID'], 'finder_active', f['Active'], to, '');
  return { ok: true, active: to };
}
function adminFinders_() {
  const finds = readTab_(TAB.finds).rows;
  return { ok: true, finders: readTab_(TAB.finders).rows.map(f => ({
    finderId: f['Finder ID'], name: f['Name'], active: f['Active'], activated: String(f['Password Hash']).indexOf('INVITE:') !== 0 && f['Password Hash'] !== '',
    consentGiven: f['Consent Given'], consentAt: f['Consent At'], lastLogin: f['Last Login'], lockedUntil: f['Locked Until'],
    leads: finds.filter(r => r['Finder ID'] === f['Finder ID']).length
  })) };
}

/* ---------- entry point ---------- */
function doGet() { return json({ ok: true, service: 'finder-portal' }); }      // reveals nothing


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
  const key = tierKey_(r['Listing Type']);
  const auto = rateFor_(key, nowIso_());
  const pay = override !== '' ? parseFloat(override) : auto;
  const reason = clean_(body.reason, 300);
  setCell_(TAB.finds, r._row, 'Purchased', 'yes');
  setCell_(TAB.finds, r._row, 'Purchase Date', date);
  setCell_(TAB.finds, r._row, 'Final Buy Price', finalPrice);
  setCell_(TAB.finds, r._row, 'Pay Tier', key);
  setCell_(TAB.finds, r._row, 'Pay Override CAD', override);
  setCell_(TAB.finds, r._row, 'Pay Amount', String(pay));
  log_(c, r['Find ID'], r['Finder ID'], 'purchased', '', '$' + pay + ' earned (' + (override !== '' ? 'override' : LISTING_TYPES[key]) + ')', override !== '' ? 'standard pay was $' + auto + (reason ? '; ' + reason : '') : reason);
  if (finalPrice !== '') log_(c, r['Find ID'], r['Finder ID'], 'buy_price_recorded', '', '$' + finalPrice, '');
  return { ok: true, pay: pay, tier: key };
}
function adminUnpurchase_(c, body) {
  const r = findRow_(body.findId);
  if (!r) return { ok: false, error: 'not-found' };
  if (r['Purchased'] !== 'yes') return { ok: false, error: 'invalid', message: 'This lead is not marked as bought.' };
  if (r['Paid At']) return { ok: false, error: 'invalid', message: 'Already paid. Undo the payment first.' };
  const reason = clean_(body.reason, 300);
  ['Purchased', 'Purchase Date', 'Final Buy Price', 'Pay Tier', 'Pay Override CAD', 'Pay Amount'].forEach(k => setCell_(TAB.finds, r._row, k, ''));
  log_(c, r['Find ID'], r['Finder ID'], 'purchase_undone', '$' + r['Pay Amount'], '', reason);
  return { ok: true };
}
function adminMarkPaid_(c, body) {
  const ids = (Array.isArray(body.findIds) ? body.findIds : [body.findId]).map(x => clean_(x, 40)).filter(Boolean).slice(0, 200);
  const all = readTab_(TAB.finds).rows;
  let n = 0, total = 0;
  ids.forEach(id => {
    const r = all.find(x => x['Find ID'] === id);
    if (!r || r['Purchased'] !== 'yes' || r['Paid At']) return;
    setCell_(TAB.finds, r._row, 'Paid At', nowIso_());
    log_(c, r['Find ID'], r['Finder ID'], 'paid', '', '$' + r['Pay Amount'], clean_(body.note, 200));
    n++; total += parseFloat(r['Pay Amount']) || 0;
  });
  return { ok: true, marked: n, total: total };
}
function adminUnpaid_(c, body) {
  const r = findRow_(body.findId);
  if (!r || !r['Paid At']) return { ok: false, error: 'not-found' };
  setCell_(TAB.finds, r._row, 'Paid At', '');
  log_(c, r['Find ID'], r['Finder ID'], 'unpaid', '$' + r['Pay Amount'], '', clean_(body.reason, 300));
  return { ok: true };
}
function payRow_(r) {
  return { findId: r['Find ID'], title: r['Model'] || ('Link from ' + r['Source Site']), type: r['Listing Type'], date: r['Purchase Date'], amount: parseFloat(r['Pay Amount']) || 0, paidAt: r['Paid At'], finderId: r['Finder ID'], finderName: r['Finder Name'] };
}
function sumPay_(list) {
  const earned = list.reduce((a, x) => a + x.amount, 0), paid = list.filter(x => x.paidAt).reduce((a, x) => a + x.amount, 0);
  return { earned: earned, paid: paid, owing: earned - paid };
}
function statsFor_(rows) {
  return { sent: rows.length, pending: rows.filter(r => r['Status'] === 'Pending').length, accepted: rows.filter(r => r['Status'] === 'Accepted').length, rejected: rows.filter(r => r['Status'] === 'Rejected').length,
    bought: rows.filter(r => r['Purchased'] === 'yes').length };
}
function myPayouts_(c) {
  const mine = readTab_(TAB.finds).rows.filter(r => r['Finder ID'] === c.id);
  const list = mine.filter(r => r['Purchased'] === 'yes').map(payRow_).sort((a, b) => (a.date < b.date ? 1 : -1));
  return { ok: true, items: list, totals: sumPay_(list), stats: statsFor_(mine) };
}
function adminPayouts_() {
  const rows = readTab_(TAB.finds).rows;
  const finders = readTab_(TAB.finders).rows;
  const out = finders.map(f => {
    const mine = rows.filter(r => r['Finder ID'] === f['Finder ID']);
    const list = mine.filter(r => r['Purchased'] === 'yes').map(payRow_).sort((a, b) => (a.date < b.date ? 1 : -1));
    return { finderId: f['Finder ID'], name: f['Name'], items: list, totals: sumPay_(list), stats: statsFor_(mine) };
  });
  return { ok: true, finders: out };
}
function adminScoreboard_() {
  const p = adminPayouts_().finders.map(f => ({ finderId: f.finderId, name: f.name, sent: f.stats.sent, accepted: f.stats.accepted, rejected: f.stats.rejected, bought: f.stats.bought,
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

function doPost(e) {
  const lock = LockService.getScriptLock();
  let held = false;
  try {
    let body;
    try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (x) { return json({ ok: false, error: 'bad json' }); }
    if (!body || typeof body !== 'object') return json({ ok: false, error: 'bad json' });
    const a = String(body.action || '');
    if (a === 'ping') return json({ ok: true });
    lock.waitLock(20000); held = true;
    if (a === 'activate') return json(activate_(body));
    if (a === 'login') return json(login_(body));
    if (a === 'admin_login') return json(adminLogin_(body));
    const c = ctxFor_(body);
    if (!c) return json({ ok: false, error: 'auth' });
    if (a === 'logout') { endSession_(body.token); return json({ ok: true }); }
    if (c.role === 'admin') {
      switch (a) {
        case 'admin_finds': return json(adminFinds_(body));
        case 'admin_get_find': return json(adminGetFind_(c, body));
        case 'admin_set_status': return json(adminSetStatus_(c, body));
        case 'admin_add_note': return json(addNote_(c, body, true));
        case 'admin_edit_note': return json(editNote_(c, body, true));
        case 'admin_finders': return json(adminFinders_());
        case 'admin_add_finder': return json(adminAddFinder_(c, body));
        case 'admin_reset_finder': return json(adminResetFinder_(c, body));
        case 'admin_set_active': return json(adminSetActive_(c, body));
        case 'admin_mark_purchased': return json(adminMarkPurchased_(c, body));
        case 'admin_unpurchase': return json(adminUnpurchase_(c, body));
        case 'admin_mark_paid': return json(adminMarkPaid_(c, body));
        case 'admin_unpaid': return json(adminUnpaid_(c, body));
        case 'admin_payouts': return json(adminPayouts_());
        case 'admin_scoreboard': return json(adminScoreboard_());
        case 'admin_rates': return json(adminRates_());
        case 'admin_set_rate': return json(adminSetRate_(c, body));
      }
      return json({ ok: false, error: 'unknown' });
    }
    switch (a) {
      case 'profile': return json(profile_(c));
      case 'set_prefs': return json(setPrefs_(c, body));
      case 'check_dup': { const d = checkDup_(body.url); return json(d.ok ? { ok: true, duplicate: d.duplicate, site: d.site } : d); }
      case 'submit': return json(submit_(c, body));
      case 'my_finds': return json(myFinds_(c));
      case 'my_payouts': return json(myPayouts_(c));
      case 'get_find': return json(getFind_(c, body));
      case 'add_note': return json(addNote_(c, body, false));
      case 'edit_note': return json(editNote_(c, body, false));
    }
    return json({ ok: false, error: 'unknown' });
  } catch (err) {
    return json({ ok: false, error: 'server', message: 'Something went wrong. Nothing was lost; try again.' });
  } finally {
    if (held) { try { lock.releaseLock(); } catch (x) { } }
  }
}
