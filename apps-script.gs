// My Money sheet connector v3: reads AND writes your sheet (adds rows; edits or deletes ONE row only after re-checking it; deletes only from Expenses and the Sold tabs).
// HOW TO INSTALL: open your Google Sheet > Extensions > Apps Script. Select ALL the old code, delete it, paste this,
// press Save. Then Deploy > Manage deployments > pencil icon > Version: New version > Deploy.
// Keep "Execute as: Me" and "Who has access: Anyone". The /exec link stays the same.
// The first time you deploy this version Google asks you to authorize it again (it calls Google to check your sign-in, and uses Calendar
// for task reminders). Click Allow. To be sure the prompt appears, run authorizeCalendar from the editor once before deploying.
// REPORT A BAD READ saves photos to your Google Drive, with access ONLY to files this script creates. BEFORE you deploy, do these once:
// 1. In the editor press + next to Services, pick Drive API (version v3) and Add.
// 2. Project Settings (gear) > tick 'Show "appsscript.json" manifest file', then add the "oauthScopes" list from apps-script-scopes.json to it.
// 3. Run authorizeDrive from the editor and Allow.
// SIGN-IN: every request except the status ping must carry a session token. The website gets one by sending your Google sign-in to this
// script, which asks Google to verify it and only accepts GOOGLE_CLIENT_ID + ALLOWED_EMAIL below. No token = no data, no writes, no deletes.
// HOW TO CHECK IT: sign in on the website, then open Log > Sheet connection and press Test.

// Fill in both values below before you deploy. CLIENT_ID is the Web client ID from Google Cloud (it is not a secret).
const GOOGLE_CLIENT_ID = 'PASTE-YOUR-GOOGLE-CLIENT-ID.apps.googleusercontent.com';
const ALLOWED_EMAIL = 'you@example.com';
// GEMINI_API_KEY (optional, only for Scan photos): paste your Gemini API key between the quotes. Leave empty to use a script property of the same name.
// Keep this key ONLY in your Apps Script editor. Never put it in the copy of this file on GitHub or the website.
const GEMINI_API_KEY = '';
const SESSION_DAYS = 7;   // how long one sign-in stays valid
const MAX_SESSIONS = 8;   // newest sessions kept; older ones are signed out

// OPTIONAL break-glass word. Leave empty. If set, the same word typed into Log > Sheet connection is also accepted as a token.
// An empty value does NOT mean "open": with no valid token every request is refused.
const SECRET = '';

/* ---------- SIGN-IN AND SESSIONS ----------
   Tokens are random, shown to the website once, and only their SHA-256 hash is stored (Script properties, key mm.sessions).
   To sign every device out at once, run revokeAllSessions() from the Apps Script editor. */
const SESSIONS_KEY = 'mm.sessions';

function hex_(bytes) {
  return bytes.map(b => ((b < 0 ? b + 256 : b) + 256).toString(16).slice(1)).join('');
}
function sha256_(s) {
  return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8));
}
// Compares without stopping at the first difference.
function safeEq_(a, b) {
  a = String(a); b = String(b);
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}
function loadSessions_() {
  try {
    const raw = PropertiesService.getScriptProperties().getProperty(SESSIONS_KEY);
    const o = raw ? JSON.parse(raw) : {};
    return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  } catch (err) { return {}; }
}
function saveSessions_(o) {
  PropertiesService.getScriptProperties().setProperty(SESSIONS_KEY, JSON.stringify(o));
}
function newSession_() {
  const token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  const now = Date.now();
  const all = loadSessions_();
  Object.keys(all).forEach(h => { if (!(all[h] > now)) delete all[h]; });          // drop expired
  const mine = sha256_(token);
  const expires = now + SESSION_DAYS * 86400000;
  const others = Object.keys(all).filter(h => h !== mine).sort((a, b) => all[b] - all[a]);   // newest first
  const out = {};
  out[mine] = expires;                                                                        // the one just made is always kept
  others.slice(0, MAX_SESSIONS - 1).forEach(h => { out[h] = all[h]; });
  saveSessions_(out);
  return { token: token, expires: expires };
}
function sessionOk_(token) {
  if (!token) return false;
  const exp = loadSessions_()[sha256_(token)];
  return typeof exp === 'number' && exp > Date.now();
}
function endSession_(token) {
  const all = loadSessions_();
  delete all[sha256_(token)];
  saveSessions_(all);
}
function revokeAllSessions() { saveSessions_({}); }

// True only for a live session token (or the optional SECRET word). Everything except the status ping calls this first.
function authOk_(token) {
  token = typeof token === 'string' ? token : '';
  if (!token) return false;
  if (SECRET && safeEq_(token, SECRET)) return true;
  return sessionOk_(token);
}

/* ---------- GUEST LINKS (read-only, time-limited, you choose how much they see) ----------
   You create a guest key from the website ($ menu > Guest access). Only the SHA-256 hash of the key is stored (Script properties, key mm.guests),
   together with when it ends and which preset it uses. A guest key can ONLY read, and only what its preset allows. It can never write,
   edit, delete, change settings, or make/revoke guest links. To end every guest link at once, run revokeAllGuests() from the editor. */
const GUESTS_KEY = 'mm.guests';
const MAX_GUESTS = 20;                                         // live (not yet ended) guest links at one time
const GUEST_MINUTES = [30, 60, 120, 240, 360, 720, 1440, 2880, 10080];   // 30 min, 1 h, 2 h, 4 h, 6 h, 12 h, 24 h, 48 h, 7 days. Nothing else is accepted.
/* Who has looked at which link, and for how long. A guest tab says hello (a random id for that tab + a short device name like "iPhone/iPad · Safari")
   about once a minute while it is open. Guests are anonymous: this shows WHICH link was opened, on what kind of device, when, and for how long,
   not a name. The live "who is on right now" picture lives in the script cache (it never writes to the sheet or to the guest list, so a visit can
   never undo a revoke). A short history is also kept in its own Script property (mm.guestlog, newest 60 visits) so it survives the cache. */
const GUESTLOG_KEY = 'mm.guestlog';
const GUESTLOG_MAX = 60;            // visits kept in the history
const GUESTLOG_CHARS = 8000;        // a Script property holds at most ~9 KB; the history is trimmed to stay under this
const GUEST_LIVE_MS = 150000;       // a guest tab counts as "on right now" if it said hello in the last 2.5 minutes (it pings every 60 s)
const GUEST_VISIT_GAP_MS = 1800000; // quiet for 30 minutes, then back: that is counted as a new visit
const GUEST_FLUSH_MS = 300000;      // the history property is refreshed at most every 5 minutes per visit
const GUEST_MAX_VIEWERS = 30;       // tabs tracked per link; more can still read, they just are not listed
// Tabs a preset hides come back with the same headers and NO rows. Masked columns show (hidden) instead of the value.
const GUEST_HIDE_TABS = ['Expenses', 'Investments', 'Owed', 'Trades', 'Pre-IPO'];
const GUEST_MASK_COLS = ['Sold To', 'Sold to', 'Bought From', 'Found By', 'Bought By', 'Sale By', 'IMEI', 'Device Label', 'Notes', 'Notes (Bought)', 'Notes (Sold)', 'Sale Notes', 'Establishment'];
const GUEST_PRESETS = {
  all:      { name: 'Everything (read-only)', hideTabs: [], maskCols: [] },
  business: { name: 'Business only (no expenses, investments or owed)', hideTabs: GUEST_HIDE_TABS, maskCols: [] },
  sales:    { name: 'Sales and stock without personal details', hideTabs: GUEST_HIDE_TABS, maskCols: GUEST_MASK_COLS },
  // "Show off the site": the script NEVER reads the sheet for this one. It answers with empty tabs, and the website fills the screens with its own made-up sample data.
  demo:     { name: 'Demo: made-up sample data only (none of my data)', hideTabs: [], maskCols: [], demo: true }
};
const guestIsDemo_ = k => !!(GUEST_PRESETS[k] && GUEST_PRESETS[k].demo === true);
function emptyDemoTabs_() {
  const out = {};
  Object.keys(READ_TABS).forEach(k => { out[k] = { sheet: READ_TABS[k].tab, headers: [], rows: [] }; });
  return out;
}
const gnorm_ = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');

function loadGuests_() {
  try {
    const raw = PropertiesService.getScriptProperties().getProperty(GUESTS_KEY);
    const o = raw ? JSON.parse(raw) : {};
    return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  } catch (err) { return {}; }
}
function saveGuests_(o) {
  PropertiesService.getScriptProperties().setProperty(GUESTS_KEY, JSON.stringify(o));
}
function pruneGuests_(all, now) {
  Object.keys(all).forEach(h => { const g = all[h]; if (!g || typeof g !== 'object' || !(g.exp > now)) delete all[h]; });
  return all;
}
// What kind of key is this? { ok:true, preset, exp } for a live guest key, { ok:false, expired:true } for one that has run out, else { ok:false }.
function guestLookup_(token) {
  token = typeof token === 'string' ? token : '';
  if (!token) return { ok: false };
  const hash = sha256_(token);
  const g = loadGuests_()[hash];
  if (!g || typeof g !== 'object') return { ok: false };
  if (!(typeof g.exp === 'number' && g.exp > Date.now())) return { ok: false, expired: true };
  return { ok: true, preset: GUEST_PRESETS[g.preset] ? g.preset : 'sales', exp: g.exp, id: hash.slice(0, 10), label: String(g.label || '').slice(0, 20) };   // an unknown preset fails closed to the strictest one
}

/* ---- who is on a guest link (tracking only: never changes the guest list, the sheet or what a guest can see) ---- */
function loadGuestLog_() {
  try {
    const raw = PropertiesService.getScriptProperties().getProperty(GUESTLOG_KEY);
    const a = raw ? JSON.parse(raw) : [];
    return Array.isArray(a) ? a.filter(x => x && typeof x === 'object' && typeof x.l === 'string' && typeof x.s === 'number') : [];
  } catch (err) { return []; }
}
function saveGuestLog_(a) {
  a = a.slice(-GUESTLOG_MAX);
  let s = JSON.stringify(a);
  while (s.length > GUESTLOG_CHARS && a.length > 1) { a.shift(); s = JSON.stringify(a); }
  PropertiesService.getScriptProperties().setProperty(GUESTLOG_KEY, s);
}
// Insert or update one visit (found by link id + tab id + start time). The caller must already hold the script lock.
function upsertGuestVisit_(log, id, label, vid, dev, rec) {
  let hit = null;
  for (let i = log.length - 1; i >= 0; i--) { const x = log[i]; if (x.l === id && x.v === vid && x.s === rec.s) { hit = x; break; } }
  if (!hit) { hit = { l: id, n: String(label || '').slice(0, 20), v: vid, d: dev || '', s: rec.s, e: rec.e, c: rec.n }; log.push(hit); }
  hit.e = rec.e; hit.c = rec.n; if (dev && !hit.d) hit.d = dev;
  return log;
}
const guestDev_ = s => String(s === undefined || s === null ? '' : s).replace(/[^A-Za-z0-9 ·\/.\-]/g, '').slice(0, 40).trim();
function guestViewers_(id) {
  try { const raw = CacheService.getScriptCache().get('gv:' + id); const m = raw ? JSON.parse(raw) : {}; return m && typeof m === 'object' && !Array.isArray(m) ? m : {}; }
  catch (err) { return {}; }
}
// Called for every guest read and every guest "hello". It can NEVER make a guest request fail: any problem here is swallowed.
function recordGuestSeen_(g, body) {
  try {
    if (!g || !g.id) return;
    const now = Date.now();
    const vid = typeof body.vid === 'string' && /^[0-9a-f]{16}$/.test(body.vid) ? body.vid : 'anon';
    const dev = guestDev_(body.dev);
    const cache = CacheService.getScriptCache();
    const map = guestViewers_(g.id);
    let rec = map[vid];
    if (rec && typeof rec === 'object' && now - Number(rec.e) > GUEST_VISIT_GAP_MS) rec = null;   // back after a long quiet spell = a new visit
    if (!rec || typeof rec !== 'object') {
      if (Object.keys(map).length >= GUEST_MAX_VIEWERS && !(vid in map)) return;
      rec = { s: now, e: now, d: dev, n: 0, f: 0 };
    }
    rec.e = now; rec.n = (Number(rec.n) || 0) + 1; if (dev && !rec.d) rec.d = dev;
    map[vid] = rec;
    let flushed = false;
    if (!(rec.f > 0) || now - rec.f >= GUEST_FLUSH_MS) {
      // Own short lock for the history only; if the sheet is busy with a real change we simply skip and try again at the next hello.
      const lock = LockService.getScriptLock();
      if (lock.tryLock(300)) {
        try { saveGuestLog_(upsertGuestVisit_(loadGuestLog_(), g.id, g.label, vid, rec.d, rec)); flushed = true; }
        finally { lock.releaseLock(); }
      }
    }
    if (flushed) rec.f = now;
    cache.put('gv:' + g.id, JSON.stringify(map), 21600);
  } catch (err) { /* tracking is best effort */ }
}
// Makes a guest key. Returns { ok:true, key, id, exp, preset } (the key is shown ONCE and cannot be recovered) or { ok:false, error }.
function createGuest_(minutes, preset, label) {
  minutes = Number(minutes);
  if (GUEST_MINUTES.indexOf(minutes) < 0) return { ok: false, error: 'bad duration' };
  preset = String(preset || '');
  if (!Object.prototype.hasOwnProperty.call(GUEST_PRESETS, preset)) return { ok: false, error: 'bad preset' };
  const now = Date.now();
  const all = pruneGuests_(loadGuests_(), now);
  if (Object.keys(all).length >= MAX_GUESTS) return { ok: false, error: 'too many guest links (' + MAX_GUESTS + '); revoke one first' };
  const key = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  const hash = sha256_(key);
  const exp = now + minutes * 60000;
  all[hash] = { exp: exp, preset: preset, label: String(label || '').slice(0, 40), created: now };
  saveGuests_(all);
  return { ok: true, key: key, id: hash.slice(0, 10), exp: exp, preset: preset };
}
// The owner's list: never includes keys or hashes, only a short id to revoke by.
function listGuests_() {
  const now = Date.now();
  const all = pruneGuests_(loadGuests_(), now);
  saveGuests_(all);
  const out = Object.keys(all).map(h => ({ id: h.slice(0, 10), exp: all[h].exp, preset: GUEST_PRESETS[all[h].preset] ? all[h].preset : 'sales', label: all[h].label || '', created: all[h].created || 0, live: 0, visits: 0, seconds: 0 }));
  out.sort((a, b) => a.exp - b.exp);
  // Who is on right now + the visit history. Owner only (the owner's request already holds the script lock). Never fails the list.
  let visits = [];
  try {
    let log = loadGuestLog_();
    const liveKey = {};
    out.forEach(x => {
      const map = guestViewers_(x.id);
      Object.keys(map).forEach(vid => {
        const r = map[vid];
        if (!r || typeof r !== 'object' || typeof r.s !== 'number' || typeof r.e !== 'number') return;
        log = upsertGuestVisit_(log, x.id, x.label, vid, r.d, r);     // bring the history up to date from the live picture
        if (now - r.e <= GUEST_LIVE_MS) { x.live++; liveKey[x.id + '|' + vid + '|' + r.s] = true; }
      });
    });
    saveGuestLog_(log);
    log.forEach(v => {
      const x = out.find(o => o.id === v.l);
      if (x) { x.visits++; x.seconds += Math.max(0, Math.round((v.e - v.s) / 1000)); }
    });
    visits = log.slice(-40).reverse().map(v => ({ id: v.l, label: v.n || '', dev: v.d || '', start: v.s, last: v.e, hellos: v.c || 0, live: !!liveKey[v.l + '|' + v.v + '|' + v.s], ended: v.x || 0 }));
  } catch (err) { visits = []; }
  return { ok: true, guests: out, visits: visits, now: now };
}
function revokeGuest_(id, all) {
  const cur = loadGuests_();
  let n = 0;
  if (all === true || id === 'all') {
    const ids = Object.keys(cur).map(h => h.slice(0, 10));
    n = ids.length; saveGuests_({}); markGuestsEnded_(ids, true);
    return { ok: true, revoked: n };
  }
  id = String(id || '');
  if (!/^[0-9a-f]{10}$/.test(id)) return { ok: false, error: 'bad id' };
  Object.keys(cur).forEach(h => { if (h.slice(0, 10) === id) { delete cur[h]; n++; } });
  saveGuests_(cur);
  if (n) markGuestsEnded_([id], false);
  return { ok: true, revoked: n };
}
// After a link is ended by the owner: forget who was "on" it and note in the history that it was ended early. Never throws.
function markGuestsEnded_(ids, everything) {
  try {
    const now = Date.now();
    const cache = CacheService.getScriptCache();
    ids.forEach(i => { try { cache.remove('gv:' + i); } catch (e) {} });
    const log = loadGuestLog_();
    log.forEach(v => { if (!v.x && (everything || ids.indexOf(v.l) >= 0)) v.x = now; });
    saveGuestLog_(log);
  } catch (err) { /* the link is already ended; the history note is optional */ }
}
function revokeAllGuests() { const ids = Object.keys(loadGuests_()).map(h => h.slice(0, 10)); saveGuests_({}); markGuestsEnded_(ids, true); }
// Fallback if the website is not handy: run createGuestLink from the Apps Script editor, then read the key from View > Logs.
// Link = https://<your site>/#guest=<script id>~<key>~<ends at, ms>  (the website's Guest access card builds it for you).
function createGuestLink(minutes, preset) {
  const r = createGuest_(minutes || 60, preset || 'business', 'editor');
  console.log(JSON.stringify(r));
  return r;
}
// Applies a preset to what readAll() returned. Hidden tabs keep their headers but lose every row; masked columns lose their values.
function filterForGuest_(tabs, presetKey) {
  const p = GUEST_PRESETS[presetKey] || GUEST_PRESETS.sales;
  if (p.demo === true) return emptyDemoTabs_();   // belt and braces: even if real tabs are passed in, a demo guest never gets any of them
  const mask = {}; p.maskCols.forEach(c => { mask[gnorm_(c)] = true; });
  const out = {};
  Object.keys(tabs).forEach(key => {
    const t = tabs[key];
    if (p.hideTabs.indexOf(key) >= 0) { out[key] = Object.assign({}, t, { rows: [] }); return; }
    const hid = (t.headers || []).filter(h => h && mask[gnorm_(h)]);
    if (!hid.length) { out[key] = t; return; }
    out[key] = Object.assign({}, t, {
      rows: t.rows.map(r => {
        const o = Object.assign({}, r);
        hid.forEach(h => { if (o[h] !== null && o[h] !== undefined && o[h] !== '') o[h] = '(hidden)'; });
        return o;
      })
    });
  });
  return out;
}

// Asks Google whether this sign-in credential is real, for THIS app and THIS email. (Google calls this endpoint "for debugging";
// that is fine for one person signing in now and then. A busier app would check Google's public keys instead.)
function login_(credential) {
  // Every refusal says WHY in "reason" (a short code, never anything secret) so a failed sign-in can be fixed instead of guessed at.
  const no = why => ({ ok: false, error: 'auth', reason: String(why).slice(0, 90) });
  credential = String(credential || '');
  if (credential.length > 4096 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(credential)) return no('shape');   // not even shaped like a sign-in token: do not bother Google
  let info;
  try {
    const res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential), { muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) return no('google-http-' + res.getResponseCode());
    info = JSON.parse(res.getContentText());
  } catch (err) { return no('fetch: ' + String(err && err.message || err)); }
  if (!info || typeof info !== 'object') return no('google-reply');
  const iss = String(info.iss || '');
  const email = String(info.email || '').trim().toLowerCase();
  const exp = Number(info.exp) * 1000;
  if (iss !== 'accounts.google.com' && iss !== 'https://accounts.google.com') return no('issuer');
  if (info.aud !== GOOGLE_CLIENT_ID) return no('client-id-mismatch');
  if (String(info.email_verified) !== 'true') return no('email-not-verified');
  if (!email || email !== String(ALLOWED_EMAIL).trim().toLowerCase()) return no('email-mismatch');
  if (!(exp > Date.now())) return no('expired');
  const s = newSession_();
  return { ok: true, token: s.token, expires: s.expires };
}

// A cell that starts with = + - or @ would be turned into a formula by Google Sheets. Put a ' in front so it stays plain text.
// Real numbers (and number-looking text such as -12.50 or $5) are left alone so amounts still work.
function tx_(v) {
  if (typeof v !== 'string' || v === '') return v;
  if (!/^[=+\-@\t\r]/.test(v)) return v;
  if (/^[+-]?\s*\$?\s*(\d[\d,]*)?\.?\d+%?$/.test(v.trim())) return v;
  return "'" + v;
}

// WRITE: these are the ONLY tabs entries can be added to (matched ignoring case and spaces).
// Summary, Master Inventory, PCs, PnA and the other formula tabs are not listed, so they can never be touched.
const ALLOWED_TABS = ['Form Responses - Bought', 'Form Responses - PCs', 'Bought Access - Form', 'Form Responses - Sold', 'Form Responses - Sold PCs', 'Sold Access - Form', 'Expenses', 'Investment Tracking Sheet', 'Owed', 'Trades', 'Pre-IPO'];

// EDIT / DELETE: the ONLY tabs where an existing row can be changed or removed (matched ignoring case and spaces).
// Formula tabs (Master Inventory, PCs, PnA, Summary...) are not listed, so a row there can never be edited or deleted.
const EDITABLE_TABS = ['Expenses'];

// EDIT ONLY: the six entry tabs plus the Owed, Trades and Pre-IPO tabs. An existing row can be EDITED here (every change is written to the "Edit Log" tab first). A row can be deleted only from the three Sold tabs (see SALE_DELETE_TABS), never from a Bought, Owed, Trades or Pre-IPO tab.
// Formula tabs (Master Inventory, PCs, PnA, Summary...) must never be added to this list or to EDITABLE_TABS.
const EDIT_ONLY_TABS = ['Form Responses - Bought', 'Form Responses - PCs', 'Bought Access - Form', 'Form Responses - Sold', 'Form Responses - Sold PCs', 'Sold Access - Form', 'Owed', 'Trades', 'Pre-IPO'];

// DELETE (sale rows): the only entry tabs a row can be deleted from (plus Expenses via EDITABLE_TABS).
// Bought tabs and formula tabs must never be added here. A sale row is logged in full to the "Edit Log" tab before it is removed.
const SALE_DELETE_TABS = ['Form Responses - Sold', 'Form Responses - Sold PCs', 'Sold Access - Form'];

// TRADE: the only tabs a `trade` request may write to (one Sold tab and one Bought tab per trade). Never Expenses or any formula tab.
const TRADE_SOLD_TABS = ['Form Responses - Sold', 'Form Responses - Sold PCs', 'Sold Access - Form'];
const TRADE_BOUGHT_TABS = ['Form Responses - Bought', 'Form Responses - PCs', 'Bought Access - Form'];

// The "Edit Log" tab is the ONLY tab this script may create. Each edited cell adds one row here (old value and new value).
const EDIT_LOG_TAB = 'Edit Log';
const EDIT_LOG_HEADERS = ['Timestamp', 'Tab', 'Row ID', 'Column', 'Old value', 'New value', 'Action'];

// READ: what the website loads. key = the site's name, tab = your tab, keys = columns that prove a row is real data.
// Reading never changes anything in the sheet.
const READ_TABS = {
  Expenses:    { tab: 'Expenses',                  keys: ['Item Purchased', 'Amount', 'Date of Purchase'] },
  Phones:      { tab: 'Master Inventory',          keys: ['Model', 'IMEI', 'Device Label'] },
  PCs:         { tab: 'PCs',                       keys: ['PC model', 'Device Label'] },
  Accessories: { tab: 'PnA',                       keys: ['Item ID', 'Model', 'Brand'] },
  Investments: { tab: 'Investment Tracking Sheet', keys: ['Investment Type', 'Date', 'Total Portfolio Value'] },
  // READ-ONLY entry tabs under new keys. The website does not use these yet. keys: [] means "every column counts as data".
  BoughtPhones: { tab: 'Form Responses - Bought',   keys: [] },
  BoughtPCs:    { tab: 'Form Responses - PCs',      keys: [] },
  BoughtAccess: { tab: 'Bought Access - Form',      keys: [] },
  SoldPhones:   { tab: 'Form Responses - Sold',     keys: [] },
  SoldPCs:      { tab: 'Form Responses - Sold PCs', keys: [] },
  SoldAccess:   { tab: 'Sold Access - Form',        keys: [] },
  // Owed (loans and deposits, told apart by its Type column): you create this tab by hand (the script never creates it). If it is missing it is reported as missing and the website simply skips it.
  Owed:         { tab: 'Owed',                      keys: [] },
  // Trades (day / swing trading journal) and Pre-IPO (IPO bids and holdings): you create these tabs by hand (the script never creates them). A missing tab is reported as missing and the website simply skips it.
  Trades:       { tab: 'Trades',                    keys: [] },
  PreIPO:       { tab: 'Pre-IPO',                   keys: [] }
};

// Every reply is JSON. `status` is added alongside the existing `ok` flag so older and newer callers both work.
function json(obj) {
  if (obj && typeof obj === 'object' && obj.status === undefined) obj.status = obj.ok ? 'success' : 'error';
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Optional flat view for simple callers: every real row from every read tab as one array, each tagged with its tab key.
function flatten(tabs) {
  const data = [];
  Object.keys(tabs).forEach(key => { tabs[key].rows.forEach(row => data.push(Object.assign({ _tab: key }, row))); });
  return data;
}

function findSheet(ss, name) {
  const want = String(name).trim().toLowerCase();
  return ss.getSheets().find(s => s.getName().trim().toLowerCase() === want);
}

/* ---------- turn whatever is in a cell into the clean shape the website expects ---------- */
const pad2 = n => (n < 10 ? '0' : '') + n;

function makeDate(y, mo, d, h, mi, s) {
  y = +y; mo = +mo; d = +d; h = +(h || 0); mi = +(mi || 0); s = +(s || 0);
  if (y < 1900 || y > 2200 || mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || s > 59) return null;
  const t = new Date(Date.UTC(y, mo - 1, d));
  if (t.getUTCMonth() !== mo - 1) return null; // e.g. Feb 31
  const day = y + '-' + pad2(mo) + '-' + pad2(d);
  return (h || mi || s) ? day + 'T' + pad2(h) + ':' + pad2(mi) + ':' + pad2(s) : day;
}

function to24(h, ap) {
  h = +h;
  if (!ap) return h;
  ap = ap.toLowerCase();
  if (ap === 'pm' && h < 12) return h + 12;
  if (ap === 'am' && h === 12) return 0;
  return h;
}

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

// Text that is ONLY a date (or date and time). Anything else (like a note) is left alone.
function parseDateText(t) {
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?Z?)?$/);
  if (m) return makeDate(m[1], m[2], m[3], m[4], m[5], m[6]);
  m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp][Mm])?)?$/);
  if (m) {
    let a = +m[1], b = +m[2];
    if (a > 12 && b <= 12) { const x = a; a = b; b = x; } // 25/12/2026 style
    return makeDate(m[3], a, b, to24(m[4] || 0, m[7]), m[5], m[6]);
  }
  m = t.match(/^([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})$/);
  if (m) {
    const mo = MONTHS[m[1].toLowerCase().slice(0, 3)];
    if (mo) return makeDate(m[3], mo, m[2]);
  }
  return null;
}

function cleanCell(v, tz) {
  if (v instanceof Date) {
    if (isNaN(v.getTime())) return null;
    const day = Utilities.formatDate(v, tz, 'yyyy-MM-dd'), tm = Utilities.formatDate(v, tz, 'HH:mm:ss');
    if (day.indexOf('1899') === 0 || day.indexOf('1900') === 0) return tm;      // a time-only cell
    return tm === '00:00:00' ? day : day + 'T' + tm;
  }
  if (typeof v === 'number') return isFinite(v) ? v : null;
  if (typeof v === 'boolean') return v;
  if (typeof v !== 'string') return null;
  const t = v.replace(/ /g, ' ').trim();
  if (t === '' || t === '-' || t === '—' || /^n\/?a$/i.test(t) || /^#(N\/A|REF!|VALUE!|DIV\/0!|NAME\?|NUM!|NULL!|ERROR!)/.test(t)) return null;
  const d = parseDateText(t);
  if (d) return d;
  let m = t.match(/^(-?)\s*\$\s*(-?)\s*(\d[\d,]*(?:\.\d+)?|\.\d+)$/);          // $1,000.00  -$5  $-325.00
  if (m) return (m[1] || m[2] ? -1 : 1) * parseFloat(m[3].replace(/,/g, ''));
  m = t.match(/^\(\s*\$?\s*(\d[\d,]*(?:\.\d+)?)\s*\)$/);                         // (12.50)
  if (m) return -parseFloat(m[1].replace(/,/g, ''));
  m = t.match(/^(-?\d+(?:\.\d+)?)\s*%$/);                                        // 12.5%  ->  0.125
  if (m) return parseFloat(m[1]) / 100;
  return t;
}

function readTab(ss, spec, tz) {
  const sheet = findSheet(ss, spec.tab);
  if (!sheet) return { sheet: spec.tab, headers: [], rows: [], missing: true };
  const lastRow = sheet.getLastRow(), lastCol = sheet.getLastColumn();
  if (lastRow < 1 || lastCol < 1) return { sheet: spec.tab, headers: [], rows: [] };
  // Speed: a formula tab (like PCs) can reach thousands of empty-looking rows. Find the last row that really has data by reading only the key
  // columns, then read the full width only that far. Same rows come out as before; if anything looks odd it falls back to reading everything.
  let readRows = lastRow;
  if (lastRow > 1 && spec.keys.length) {
    try {
      const head0 = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h).replace(/ /g, ' ').trim());
      const keyCols = spec.keys.map(k => head0.lastIndexOf(k)).filter(i => i >= 0);   // last match wins, like the row object built below
      if (keyCols.length) {
        let lastReal = 1;   // sheet row number of the last row with data in any key column (1 = none)
        keyCols.forEach(ci => {
          const col = sheet.getRange(2, ci + 1, lastRow - 1, 1).getValues();
          for (let r = col.length - 1; r >= 0 && r + 2 > lastReal; r--) {
            const c = cleanCell(col[r][0], tz);
            if (c !== null && c !== undefined) { lastReal = r + 2; break; }
          }
        });
        readRows = lastReal;
      }
    } catch (err) { readRows = lastRow; }
  }
  const values = sheet.getRange(1, 1, readRows, lastCol).getValues();
  const headers = values[0].map(h => String(h).replace(/ /g, ' ').trim());
  const rows = [];
  for (let r = 1; r < values.length; r++) {
    const o = {};
    headers.forEach((h, i) => { if (h) o[h] = cleanCell(values[r][i], tz); });
    if (o._row === undefined) o._row = r + 1; // the row's number in the sheet (every header, "Row ID" included, is already a key above)
    rows.push(o);
  }
  // Formula tabs can stretch far below the real data. Drop rows at the very bottom that have none of the key columns.
  let keys = spec.keys.filter(k => headers.indexOf(k) >= 0);
  if (!keys.length) keys = headers.filter(Boolean);
  const real = row => keys.some(k => row[k] !== null && row[k] !== undefined);
  while (rows.length && !real(rows[rows.length - 1])) rows.pop();
  return { sheet: spec.tab, headers, rows };
}

function readAll() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tz = ss.getSpreadsheetTimeZone();
  const tabs = {};
  Object.keys(READ_TABS).forEach(key => { tabs[key] = readTab(ss, READ_TABS[key], tz); });
  return tabs;
}

/* ---------- READ CACHE (speed only) ----------
   Reading every tab used to run from scratch on every request. The finished result is now kept for a short time in the script's own private cache
   (CacheService: nothing outside this script can read it). Every request that can change the sheet clears it before it lets go of the lock, so the website
   never shows its own edits late. Edits made by hand in the sheet, or by Google Forms, can take up to READ_CACHE_TTL_S seconds to appear; the website's
   Refresh button asks for a fresh read and skips the cache. A guest link is filtered AFTER the cache, so it can never see more than before.
   If the cache ever fails, reads simply go to the sheet exactly as they did before. */
const READ_CACHE_TTL_S = 60;            // how long a cached read may be served
const READ_CACHE_GEN_KEY = 'mm.rd.gen'; // the "generation": changing it makes every older cached read unusable at once
const READ_CACHE_GEN_TTL_S = 21600;
const READ_CACHE_CHUNK = 30000;         // characters per cache entry (an entry must stay under 100 KB)
const READ_CACHE_MAX_CHUNKS = 60;       // bigger than this is not cached at all

// Called after anything that may change the sheet. Never throws.
function readCacheBump_() {
  try {
    let id;
    try { id = Utilities.getUuid(); } catch (err) { id = String(Date.now()) + String(Math.random()).slice(2); }
    CacheService.getScriptCache().put(READ_CACHE_GEN_KEY, id, READ_CACHE_GEN_TTL_S);
  } catch (err) { /* only a speed-up: if it fails, reads just go to the sheet */ }
}

function readCacheLoad_(cache, gen) {
  const base = 'mm.rd.' + gen + '.';
  const n = parseInt(cache.get(base + 'n'), 10);
  if (!(n >= 1 && n <= READ_CACHE_MAX_CHUNKS)) return null;
  const keys = [];
  for (let i = 0; i < n; i++) keys.push(base + i);
  const parts = [];
  if (typeof cache.getAll === 'function') { const got = cache.getAll(keys); keys.forEach(k => parts.push(got[k])); }
  else keys.forEach(k => parts.push(cache.get(k)));
  if (parts.some(part => typeof part !== 'string')) return null;
  try { return JSON.parse(parts.join('')); } catch (err) { return null; }
}

function readCacheStore_(cache, gen, obj) {
  try {
    // Plain-ASCII JSON (every non-ASCII character written as \uXXXX): the text is then cut into entries by length with no risk of splitting an emoji
    // or accented letter in half, and every entry is the same size in bytes as in characters (the 100 KB limit is in bytes). JSON.parse puts it all back.
    const text = JSON.stringify(obj).replace(/[\u007f-\uffff]/g, c => '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4));
    const n = Math.ceil(text.length / READ_CACHE_CHUNK);
    if (n < 1 || n > READ_CACHE_MAX_CHUNKS) return;
    const base = 'mm.rd.' + gen + '.';
    for (let i = 0; i < n; i++) cache.put(base + i, text.slice(i * READ_CACHE_CHUNK, (i + 1) * READ_CACHE_CHUNK), READ_CACHE_TTL_S);
    cache.put(base + 'n', String(n), READ_CACHE_TTL_S);   // the count goes in LAST, so a half-stored read is never used
  } catch (err) { /* skip caching */ }
}

// Same result as readAll(). A cache hit needs no lock. A miss takes the script lock (like every write does), so the snapshot is never taken halfway through a write.
// The caller must NOT already hold the script lock.
function readAllCached_(opts) {
  const fresh = !!(opts && opts.fresh);
  let cache;
  try { cache = CacheService.getScriptCache(); } catch (err) { return readAll(); }
  if (!fresh) {
    try {
      const gen = cache.get(READ_CACHE_GEN_KEY);
      if (gen) { const hit = readCacheLoad_(cache, gen); if (hit) return hit; }
    } catch (err) { /* fall through to a normal read */ }
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (!fresh) {   // someone else may have filled the cache while this request waited for the lock
      try {
        const gen2 = cache.get(READ_CACHE_GEN_KEY);
        if (gen2) { const hit2 = readCacheLoad_(cache, gen2); if (hit2) return hit2; }
      } catch (err) { /* read the sheet */ }
    }
    const data = readAll();
    try {
      if (fresh) readCacheBump_();   // a fresh read replaces the cached copy for everybody
      let gen3 = cache.get(READ_CACHE_GEN_KEY);
      if (!gen3) { readCacheBump_(); gen3 = cache.get(READ_CACHE_GEN_KEY); }
      if (gen3) readCacheStore_(cache, gen3, data);
    } catch (err) { /* skip caching */ }
    return data;
  } finally {
    lock.releaseLock();
  }
}

// Reports what it read and anything the website could not use. Shows a few example cells, never the whole sheet.
function checkAll() {
  const tabs = readAll(), out = {};
  const isDateCol = h => /date|timestamp/i.test(h), isMoneyCol = h => /amount|price|profit|portfolio value/i.test(h);
  Object.keys(tabs).forEach(key => {
    const t = tabs[key], problems = [];
    t.headers.filter(Boolean).forEach(h => {
      let bad = 0; const samples = [];
      t.rows.forEach((r, i) => {
        const v = r[h];
        if (v === null || v === undefined) return;
        const wrong = isDateCol(h) ? !(typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)) : isMoneyCol(h) ? typeof v !== 'number' : false;
        if (wrong) { bad++; if (samples.length < 3) samples.push({ row: i + 2, value: v, type: typeof v }); }
      });
      if (bad) problems.push({ column: h, notUsable: bad, examples: samples });
    });
    out[key] = { tab: t.sheet, found: !t.missing, rows: t.rows.length, columns: t.headers.filter(Boolean).length, problems };
    // Report only (nothing is written): real data rows whose "Row ID" cell is empty. null when the tab has no "Row ID" column.
    const ridHeader = t.headers.find(h => normHeader(h) === 'rowid');
    let dataKeys = READ_TABS[key].keys.filter(k => t.headers.indexOf(k) >= 0);
    if (!dataKeys.length) dataKeys = t.headers.filter(h => h && h !== ridHeader);
    const filled = v => v !== null && v !== undefined;
    out[key].hasRowId = ridHeader !== undefined;
    out[key].missingRowId = ridHeader === undefined ? null : t.rows.filter(r => dataKeys.some(k => filled(r[k])) && !filled(r[ridHeader])).length;
  });
  return out;
}

/* ---------- SETTINGS SYNC (themes, appearance and the saved login record, shared by every device) ----------
   Uses ONE tab called "MM Settings". It is created only when the first setting is saved, and this code never reads, writes or
   changes any other tab. Each setting is one row: key, value (JSON text, so it can never turn into a formula), time changed.
   The newest change to each setting wins. The saved-login record is only stored when SECRET (top of this file) is set. */
const SETTINGS_TAB = 'MM Settings';
const SETTINGS_HEADER = ['Key', 'Value (JSON)', 'UpdatedAt (ms)', 'UpdatedAt (ISO)'];
const SETTINGS_ALLOWED = [
  'mm.theme', 'mm.privacy', 'mm.dense', 'mm.nav.order', 'mm.ss.prefs',   // not synced on purpose: the date-range filter and open/closed panels change constantly
  'mm.hfx.s', 'mm.hfx.dir', 'mm.hfx.col', 'mm.hfx.acc', 'mm.hfx.tile', 'mm.hfx.out', 'mm.hoverfx',
  'mm.hfx.round', 'mm.hfx.text', 'mm.hfx.enl', 'mm.hfx.bg', 'mm.hfx.anim', 'mm.hfx.amoled', 'mm.hfx.ink',
  'mm.clr.accent', 'mm.clr.glow', 'mm.clr.outline', 'mm.clr.tile.dark', 'mm.clr.tile.light',
  'mm.hfx.line', 'mm.hfx.bgc', 'mm.inc.col', 'mm.expiry', 'mm.expiry.style', 'mm.kbdtips', 'mm.ap.recent',
  'mm.fold.corner', 'mm.fold.on', 'mm.notif', 'mm.nw.cash', 'mm.nw.cats', 'mm.auth.cred'
];
const SETTINGS_NEEDS_SECRET = ['mm.auth.cred']; // the salted login hash is only kept/returned when SECRET is not empty
const SETTINGS_MAX_ITEMS = 40;
const SETTINGS_MAX_LEN = 2000;

function settingsKeyOk_(k) {
  if (SETTINGS_ALLOWED.indexOf(k) < 0) return false;
  if (SETTINGS_NEEDS_SECRET.indexOf(k) >= 0 && !SECRET) return false;
  return true;
}

// Returns the settings tab. create=false never creates it (undefined if missing). null = a tab with that name exists but is not ours.
function settingsSheet_(ss, create) {
  let sh = ss.getSheetByName(SETTINGS_TAB);
  if (!sh) {
    if (!create) return undefined;
    sh = ss.insertSheet(SETTINGS_TAB, ss.getNumSheets());
    sh.getRange(1, 1, 1, SETTINGS_HEADER.length).setValues([SETTINGS_HEADER]);
    sh.getRange('B:B').setNumberFormat('@');
    sh.setFrozenRows(1);
    return sh;
  }
  const have = sh.getRange(1, 1, 1, SETTINGS_HEADER.length).getValues()[0];
  for (let i = 0; i < SETTINGS_HEADER.length; i++) if (String(have[i]) !== SETTINGS_HEADER[i]) return null;
  return sh;
}

// { key: { v: string|null, t: ms } } for allowed keys only. Never creates the tab.
function readSettings_(ss) {
  const out = {};
  const sh = settingsSheet_(ss, false);
  if (!sh) return out;
  const n = sh.getLastRow() - 1;
  if (n < 1) return out;
  sh.getRange(2, 1, n, 3).getValues().forEach(function (r) {
    const k = String(r[0]);
    if (!settingsKeyOk_(k)) return;
    const t = Number(r[2]);
    if (!isFinite(t) || t <= 0) return;
    let v;
    try { v = JSON.parse(String(r[1])); } catch (e) { return; }
    if (v !== null && typeof v !== 'string') return;
    out[k] = { v: v, t: t };
  });
  return out;
}

// items: [{k, v, t}] with v a string or null (null = setting removed). Newest t wins. The script lock is already held by doPost.
function writeSettings_(ss, items) {
  const sh = settingsSheet_(ss, true);
  if (!sh) return { ok: false, error: 'settings tab conflict' };
  const rowOf = {}, tOf = {};
  const last = sh.getLastRow();
  if (last > 1) {
    sh.getRange(2, 1, last - 1, 3).getValues().forEach(function (r, i) {
      const k = String(r[0]);
      if (!(k in rowOf)) { rowOf[k] = i + 2; tOf[k] = Number(r[2]) || 0; }
    });
  }
  const now = Date.now();
  const applied = [], skipped = [], pending = {}, order = [];
  items.slice(0, SETTINGS_MAX_ITEMS).forEach(function (it) {
    const k = it && it.k;
    const skip = function (why) { skipped.push({ k: typeof k === 'string' ? k : null, reason: why }); };
    if (typeof k !== 'string' || SETTINGS_ALLOWED.indexOf(k) < 0) return skip('key not allowed');
    if (SETTINGS_NEEDS_SECRET.indexOf(k) >= 0 && !SECRET) return skip('secret required');
    if (!(it.v === null || typeof it.v === 'string')) return skip('bad value');
    if (typeof it.v === 'string' && it.v.length > SETTINGS_MAX_LEN) return skip('too long');
    const t = it.t;
    if (typeof t !== 'number' || !isFinite(t) || Math.floor(t) !== t || t <= 0) return skip('bad time');
    if (t > now + 10 * 60 * 1000) return skip('time in future');
    if (t <= (k in tOf ? tOf[k] : 0)) return skip('older');
    tOf[k] = t;
    if (!(k in pending)) { order.push(k); applied.push(k); }
    pending[k] = [k, JSON.stringify(it.v), t, new Date(t).toISOString()];
  });
  const fresh = [];
  order.forEach(function (k) {
    if (k in rowOf) sh.getRange(rowOf[k], 1, 1, 4).setValues([pending[k]]);
    else fresh.push(pending[k]);
  });
  if (fresh.length) sh.getRange(sh.getLastRow() + 1, 1, fresh.length, 4).setValues(fresh);
  return { ok: true, applied: applied, skipped: skipped, settings: readSettings_(ss) };
}

/* ---------- JOURNAL AND TASKS ----------
   Everything lives in its own tab, "MM Planner" (created on the first save; no other tab is read or changed).
   One row per list, task or journal note. IDs are permanent. "Google ID" is kept for a possible Google Tasks sync later.
   Open tasks with a date also get an event in a separate calendar called "My Money Tasks", which is what notifies your phone. */
const PLANNER_TAB = 'MM Planner';
const PLANNER_HEADER = ['ID', 'Kind', 'Updated (ms)', 'Deleted', 'Google ID', 'Calendar Event', 'Title', 'Data (JSON)'];
const PLANNER_CALENDAR = 'My Money Tasks';
const PLANNER_MAX_ITEMS = 100;

// Run this once from the editor to grant the Calendar permission.
function authorizeCalendar() { return CalendarApp.getDefaultCalendar().getName(); }

// Run this ONCE from the editor (pick addListingLinkColumns, press Run) before using the "Listing link (optional)" field on the Bought forms.
// It adds one header, "Listing Link", at the far right of the three Bought tabs, only if it is not there yet. It writes nothing else:
// no existing cell, row, column or formula is touched. Without the column the website still logs everything; the link is simply not saved.
function addListingLinkColumns() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), out = [];
  ['Form Responses - Bought', 'Form Responses - PCs', 'Bought Access - Form'].forEach(name => {
    const sh = findSheet(ss, name.toLowerCase());
    if (!sh) { out.push(name + ': tab not found, skipped'); return; }
    const last = Math.max(sh.getLastColumn(), 1);
    const heads = sh.getRange(1, 1, 1, last).getValues()[0].map(h => String(h).replace(/\s+/g, ' ').trim().toLowerCase());
    if (heads.indexOf('listing link') >= 0) { out.push(name + ': already has Listing Link'); return; }
    sh.getRange(1, last + 1).setValue('Listing Link');
    out.push(name + ': added Listing Link in column ' + (last + 1));
  });
  Logger.log(out.join('\n'));
  return out;
}

function plannerSheet_(ss, create) {
  let sh = ss.getSheetByName(PLANNER_TAB);
  if (!sh) {
    if (!create) return undefined;
    sh = ss.insertSheet(PLANNER_TAB, ss.getNumSheets());
    sh.getRange('A:H').setNumberFormat('@');
    sh.getRange(1, 1, 1, PLANNER_HEADER.length).setValues([PLANNER_HEADER]);
    sh.setFrozenRows(1);
    return sh;
  }
  const have = sh.getRange(1, 1, 1, PLANNER_HEADER.length).getValues()[0];
  for (let i = 0; i < PLANNER_HEADER.length; i++) if (String(have[i]) !== PLANNER_HEADER[i]) return null;
  return sh;
}

function plannerRows_(sh) {
  const n = sh ? sh.getLastRow() - 1 : 0;
  return n > 0 ? sh.getRange(2, 1, n, PLANNER_HEADER.length).getValues().map(function (r) { return r.map(String); }) : [];
}

function plannerRecords_(rows) {
  const out = [];
  rows.forEach(function (r) {
    let data;
    try { data = JSON.parse(r[7]); } catch (e) { return; }
    if (r[0] && data && typeof data === 'object') out.push({ id: r[0], kind: r[1], t: Number(r[2]) || 0, del: r[3] === '1', gid: r[4], data: data });
  });
  return out;
}

function plannerGet_(ss) {
  const sh = plannerSheet_(ss, false);
  if (sh === null) return { ok: false, error: 'planner tab conflict' };
  return { ok: true, planner: 1, google: { on: gtOn_() }, records: plannerRecords_(plannerRows_(sh)) };
}

// What the calendar event for a row should look like, or '' when there should be none.
function plannerEventSig_(r, data, today) {
  if (r[1] !== 'task' || r[3] === '1' || data.done || data.alert === false) return '';
  if (!/^\d{4}-\d\d-\d\d$/.test(data.due || '') || data.due < today) return '';
  const time = /^([01]\d|2[0-3]):[0-5]\d$/.test(data.time || '') ? data.time : '';
  return encodeURIComponent([data.due, time, String(data.title || '').slice(0, 200)].join('\n'));
}

// Brings the calendar in line with the changed rows. The "Calendar Event" cell holds "eventId|signature".
// Any calendar problem is reported but never stops the task itself from being saved.
function plannerCalendar_(rows, changed) {
  const res = { made: 0, removed: 0, error: '' };
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  let cal = null;
  const calendar = function () {
    if (!cal) cal = CalendarApp.getCalendarsByName(PLANNER_CALENDAR)[0] || CalendarApp.createCalendar(PLANNER_CALENDAR);
    return cal;
  };
  changed.forEach(function (i) {
    const r = rows[i];
    try {
      const data = JSON.parse(r[7]);
      const sig = plannerEventSig_(r, data, today);
      const cut = r[5].indexOf('|');
      const oldId = cut > 0 ? r[5].slice(0, cut) : '';
      if (oldId && r[5].slice(cut + 1) === sig) return;
      if (!oldId && !sig) return;
      if (oldId) {
        const old = calendar().getEventById(oldId);
        if (old) { old.deleteEvent(); res.removed++; }
        r[5] = '';
      }
      if (!sig) return;
      const d = data.due.split('-').map(Number);
      const title = 'Task: ' + String(data.title || 'Untitled').slice(0, 200);
      const opts = { description: String(data.notes || '').slice(0, 2000) };
      let ev;
      if (data.time) {
        const hm = data.time.split(':').map(Number);
        const start = new Date(d[0], d[1] - 1, d[2], hm[0], hm[1]);
        ev = calendar().createEvent(title, start, new Date(start.getTime() + 15 * 60000), opts);
        ev.addPopupReminder(5);   // Google's smallest reminder: 5 minutes before
      } else {
        ev = calendar().createAllDayEvent(title, new Date(d[0], d[1] - 1, d[2]), opts);
        ev.addPopupReminder(900); // 9:00 the morning before
      }
      r[5] = ev.getId() + '|' + sig;
      res.made++;
    } catch (err) { res.error = String(err && err.message || err).slice(0, 200); }
  });
  return res;
}

// items: [{id, kind, t, del, gid, data}]. Newest t wins per ID. Rows are never removed (a delete only marks them). Script lock is held by doPost.
function plannerSet_(ss, items) {
  const sh = plannerSheet_(ss, true);
  if (!sh) return { ok: false, error: 'planner tab conflict' };
  const rows = plannerRows_(sh);
  const before = rows.length;
  const at = {};
  rows.forEach(function (r, i) { at[r[0]] = i; });
  const now = Date.now();
  const changed = [], applied = [], skipped = [];
  items.slice(0, PLANNER_MAX_ITEMS).forEach(function (it) {
    const id = it && it.id;
    if (typeof id !== 'string' || !/^[\w~.:-]{3,120}$/.test(id)) return;
    const skip = function (why) { skipped.push({ id: id, reason: why }); };
    if (['list', 'task', 'note'].indexOf(it.kind) < 0 || !it.data || typeof it.data !== 'object') return skip('bad item');
    const t = it.t;
    if (typeof t !== 'number' || !isFinite(t) || t <= 0 || t > now + 10 * 60000) return skip('bad time');
    const json = JSON.stringify(it.data);
    if (json.length > 40000) return skip('too long');
    let i = at[id];
    if (i !== undefined && t <= Number(rows[i][2])) return skip('older');
    if (i === undefined) { i = rows.length; at[id] = i; rows.push([id, '', '', '', '', '', '', '']); }
    const r = rows[i];
    r[1] = it.kind; r[2] = String(t); r[3] = it.del ? '1' : '';
    r[4] = String(it.gid || '').replace(/[^\w-]/g, '').slice(0, 120);
    r[6] = tx_(String(it.data.title || it.data.name || '').slice(0, 300));
    r[7] = json;
    changed.push(i); applied.push(id);
  });
  const calendar = plannerCalendar_(rows, changed);
  plannerWrite_(sh, rows, before, changed);
  return { ok: true, planner: 1, applied: applied, skipped: skipped, calendar: calendar, records: plannerRecords_(rows) };
}

/* ---------- GOOGLE TASKS, TWO-WAY ----------
   Off until you turn it on from the Tasks tab. Needs the "Tasks API" service added in the editor (Services, +).
   Synced: lists, titles, notes, subtasks, due dates, completion. Stars, due times, repeats and order stay on the website.
   "MM GTasks" remembers what both sides looked like after the last sync, so it can tell which side changed. If both did, the newer change wins.
   Nothing is thrown away: a task deleted on the website is first copied to the Google list "Deleted from My Money";
   a task deleted in Google is only marked deleted in "MM Planner" (its row stays). Google lists are never deleted. */
const GT_TAB = 'MM GTasks';
const GT_HEADER = ['ID', 'Google ID', 'Google List ID', 'Last synced'];
const GT_BIN = 'Deleted from My Money';
const GT_PROP = 'mm.gtasks';
const GT_BUDGET_MS = 60000;   // one run stops here and carries on next time, so other saves are never held up for long
const GT_MAX_REMOTE_DELETES = 25;

// Run this once from the editor after adding the Tasks API service, and approve the permissions.
function authorizeGoogleTasks() { ScriptApp.getProjectTriggers(); return Tasks.Tasklists.list({ maxResults: 1 }); }

function gtOn_() { return PropertiesService.getScriptProperties().getProperty(GT_PROP) === 'on'; }

function gtAll_(fn) {
  const out = []; let page;
  do { const r = fn(page) || {}; (r.items || []).forEach(function (x) { out.push(x); }); page = r.nextPageToken; } while (page);
  return out;
}

// The synced fields of a website row and of a Google task, written the same way so they can be compared.
function gtSig_(title, notes, due, done, list, parent) { return JSON.stringify([String(title || '').slice(0, 1024), String(notes || '').slice(0, 8000), due || '', !!done, list || '', parent || '']); }

function gtTimer() {
  if (!gtOn_()) return;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return;
  try { gtSync_(SpreadsheetApp.getActiveSpreadsheet()); } finally { lock.releaseLock(); }
}

function gtSwitch_(on) {
  PropertiesService.getScriptProperties().setProperty(GT_PROP, on ? 'on' : 'off');
  try {
    const have = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'gtTimer'; });
    if (on && !have.length) ScriptApp.newTrigger('gtTimer').timeBased().everyMinutes(10).create();
    if (!on) have.forEach(function (t) { ScriptApp.deleteTrigger(t); });
  } catch (e) { return 'The 10 minute timer could not be set: ' + String(e && e.message || e).slice(0, 150); }
  return '';
}

function plannerGoogle_(ss, mode) {
  if (mode === 'off') { gtSwitch_(false); return { ok: true, planner: 1, google: { on: false } }; }
  if (typeof Tasks === 'undefined') return { ok: false, error: 'In Apps Script, add the "Tasks API" service (Services, +), run authorizeGoogleTasks once, then redeploy.' };
  let warn = '';
  if (mode === 'on') warn = gtSwitch_(true);
  if (!gtOn_()) return { ok: true, planner: 1, google: { on: false } };
  const res = gtSync_(ss);
  if (warn) res.google.error = res.google.error || warn;
  return res;
}

function gtSync_(ss) {
  const started = Date.now();
  const sh = plannerSheet_(ss, true);
  if (!sh) return { ok: false, error: 'planner tab conflict' };
  let map = ss.getSheetByName(GT_TAB);
  if (!map) { map = ss.insertSheet(GT_TAB, ss.getNumSheets()); map.getRange('A:D').setNumberFormat('@'); map.getRange(1, 1, 1, GT_HEADER.length).setValues([GT_HEADER]); map.setFrozenRows(1); }
  if (String(map.getRange(1, 1, 1, 1).getValues()[0][0]) !== GT_HEADER[0]) return { ok: false, error: 'The "MM GTasks" tab is not the one this script made.' };
  const rows = plannerRows_(sh), before = rows.length, changed = {};
  const mapN = map.getLastRow() - 1;
  const links = {}, byGid = {};
  (mapN > 0 ? map.getRange(2, 1, mapN, GT_HEADER.length).getValues() : []).forEach(function (m) {
    const l = { gid: String(m[1]), list: String(m[2]), sig: String(m[3]) };
    links[String(m[0])] = l; if (l.gid) byGid[l.gid] = String(m[0]);
  });
  const at = {}; rows.forEach(function (r, i) { at[r[0]] = i; });
  const stats = { toGoogle: 0, fromGoogle: 0, error: '', more: false };
  const data = function (i) { try { return JSON.parse(rows[i][7]); } catch (e) { return null; } };
  const late = function () { if (Date.now() - started < GT_BUDGET_MS) return false; stats.more = true; return true; };
  const link = function (id, gid, list, sig) { links[id] = { gid: gid, list: list, sig: sig }; if (gid) byGid[gid] = id; };
  const writeRow = function (id, kind, d, del, gid) {
    let i = at[id];
    if (i === undefined) { i = rows.length; at[id] = i; rows.push([id, '', '', '', '', '', '', '']); }
    const r = rows[i];
    r[1] = kind; r[2] = String(Math.max(Date.now(), (Number(r[2]) || 0) + 1)); r[3] = del ? '1' : ''; r[4] = gid;
    r[6] = tx_(String(d.title || d.name || '').slice(0, 300)); r[7] = JSON.stringify(d);
    changed[i] = true; stats.fromGoogle++;
  };
  const newId = function (gid) { let id = 'g_' + String(gid).replace(/[^\w-]/g, '').slice(0, 100); while (at[id] !== undefined) id += '~g'; return id; };

  try {
    /* lists */
    const glists = gtAll_(function (p) { return Tasks.Tasklists.list({ maxResults: 100, pageToken: p }); });
    const bins = glists.filter(function (l) { return l.title === GT_BIN; });
    const live = glists.filter(function (l) { return l.title !== GT_BIN; });
    const gl = {}; live.forEach(function (l) { gl[l.id] = l; });
    const listOf = {}, dead = {};   // website list id -> Google list id
    rows.forEach(function (r, i) {
      const d = data(i); if (r[1] !== 'list' || !d) return;
      let l = links[r[0]];
      if (!l && r[3] !== '1') {
        const hit = (gl[r[4]] && !byGid[r[4]] && gl[r[4]]) || live.filter(function (g) { return !byGid[g.id] && g.title === d.name; })[0];
        if (hit) { link(r[0], hit.id, '', hit.title); l = links[r[0]]; }
        else if (!late()) { const made = Tasks.Tasklists.insert({ title: String(d.name || 'Untitled list') }); gl[made.id] = made; link(r[0], made.id, '', made.title); l = links[r[0]]; stats.toGoogle++; }
      }
      if (!l || !gl[l.gid]) return;
      listOf[r[0]] = l.gid;
      if (r[3] === '1') { dead[l.gid] = true; return; }   // still read, so its deleted tasks are handled; nothing new is brought into it
      const g = gl[l.gid];
      if (d.name !== l.sig) { Tasks.Tasklists.patch({ title: String(d.name) }, l.gid); g.title = d.name; l.sig = d.name; stats.toGoogle++; }
      else if (g.title !== l.sig) { d.name = g.title; writeRow(r[0], 'list', d, false, l.gid); l.sig = g.title; }
    });
    live.forEach(function (g, n) {
      if (byGid[g.id] || !gl[g.id]) return;
      const id = newId(g.id);
      writeRow(id, 'list', { name: g.title || 'Untitled list', order: 1000 + n, sort: 'my' }, false, g.id);
      link(id, g.id, '', g.title); listOf[id] = g.id;
    });
    const webList = {}; Object.keys(listOf).forEach(function (id) { webList[listOf[id]] = id; });

    /* read every Google task, including completed, hidden and deleted ones */
    const gt = {};
    live.forEach(function (l) {
      if (!webList[l.id]) return;
      gtAll_(function (p) { return Tasks.Tasks.list(l.id, { maxResults: 100, pageToken: p, showCompleted: true, showHidden: true, showDeleted: true }); }).forEach(function (t) {
        if (gt[t.id] && t.deleted) return;
        t.listId = l.id; gt[t.id] = t;
      });
    });
    const gsig = function (t) { return gtSig_(t.title, t.notes, t.due ? String(t.due).slice(0, 10) : '', t.status === 'completed', t.listId, t.parent || ''); };
    const lsig = function (d) { const p = d.parent && links[d.parent] ? links[d.parent].gid : ''; return gtSig_(d.title, d.notes, d.due, d.done, listOf[d.list], p); };
    const remoteGone = Object.keys(links).filter(function (id) { const t = gt[links[id].gid]; return t && t.deleted && at[id] !== undefined && rows[at[id]][3] !== '1'; });
    const holdDeletes = remoteGone.length > GT_MAX_REMOTE_DELETES;
    if (holdDeletes) stats.error = remoteGone.length + ' tasks were deleted in Google at once, so none were removed here. Delete them on the website if you meant it.';

    let bin = bins[0] ? bins[0].id : '';
    const keepCopy = function (t) {
      if (!bin) bin = Tasks.Tasklists.insert({ title: GT_BIN }).id;
      Tasks.Tasks.insert({ title: t.title || '', notes: t.notes || '', due: t.due, status: t.status }, bin);
    };
    const body = function (d) { return { title: String(d.title || '').slice(0, 1024), notes: String(d.notes || '').slice(0, 8000), due: d.due ? d.due + 'T00:00:00.000Z' : null, status: d.done ? 'completed' : 'needsAction', completed: d.done ? new Date(d.doneAt || Date.now()).toISOString() : null }; };
    const create = function (id, d) {
      const list = listOf[d.list], parent = d.parent && links[d.parent] ? links[d.parent].gid : '';
      const made = Tasks.Tasks.insert(body(d), list, parent ? { parent: parent } : {});
      made.listId = list; made.parent = parent; gt[made.id] = made;
      link(id, made.id, list, lsig(d)); rows[at[id]][4] = made.id; changed[at[id]] = true; stats.toGoogle++;
    };

    /* website -> Google, and Google -> website for tasks already linked; parents before subtasks */
    const taskRows = rows.map(function (r, i) { return i; }).filter(function (i) { return rows[i][1] === 'task' && data(i); })
      .sort(function (a, b) { return (data(a).parent ? 1 : 0) - (data(b).parent ? 1 : 0); });
    const claimed = {};
    taskRows.forEach(function (i) {
      const r = rows[i], id = r[0], d = data(i), del = r[3] === '1';
      let l = links[id];
      if (!l) {
        if (del || !listOf[d.list]) return;
        // match an earlier import (same Google ID), or an identical task, before making a new one
        let hit = gt[r[4]] && !gt[r[4]].deleted && !byGid[r[4]] ? gt[r[4]] : null;
        if (!hit) hit = Object.keys(gt).map(function (k) { return gt[k]; }).filter(function (t) { return !t.deleted && !byGid[t.id] && t.listId === listOf[d.list] && t.title === d.title && (t.due ? String(t.due).slice(0, 10) : '') === (d.due || ''); })[0];
        if (hit) { link(id, hit.id, hit.listId, gsig(hit)); l = links[id]; r[4] = hit.id; changed[i] = true; }
        else { if (!d.done && d.title && !late()) create(id, d); return; }
      }
      const t = gt[l.gid];
      claimed[l.gid] = true;
      if (!l.sig) return;                                   // already settled as deleted
      if (del) {
        if (late()) return;
        if (t && !t.deleted) { keepCopy(t); Tasks.Tasks.remove(t.listId, t.id); stats.toGoogle++; }
        l.sig = ''; return;
      }
      if (!t) return;                                       // not seen this time: never treated as deleted
      // gone from the old list because the website moved it (or its parent) to another list: make it in the new one
      if (t.deleted && listOf[d.list] && listOf[d.list] !== l.list) { if (!late()) create(id, d); return; }
      if (t.deleted) { if (!holdDeletes) { writeRow(id, 'task', d, true, l.gid); l.sig = ''; } return; }
      if (!listOf[d.list]) return;
      const mine = lsig(d), theirs = gsig(t);
      if (mine === theirs) { l.sig = mine; l.list = t.listId; return; }
      const iChanged = mine !== l.sig, theyChanged = theirs !== l.sig;
      if (iChanged && (!theyChanged || Number(r[2]) >= Date.parse(t.updated || 0))) {
        if (late()) return;
        if (listOf[d.list] !== t.listId) {                  // moved to another list: make it there, then remove the old one
          create(id, d); Tasks.Tasks.remove(t.listId, t.id); claimed[links[id].gid] = true; return;
        }
        const parent = d.parent && links[d.parent] ? links[d.parent].gid : '';
        Tasks.Tasks.patch(body(d), t.listId, t.id);
        if ((t.parent || '') !== parent) Tasks.Tasks.move(t.listId, t.id, parent ? { parent: parent } : {});
        l.sig = mine; stats.toGoogle++;
      } else if (theyChanged) {
        const due = t.due ? String(t.due).slice(0, 10) : '', done = t.status === 'completed';
        d.title = t.title || ''; d.notes = t.notes || '';
        if (due !== (d.due || '')) { d.due = due; d.time = ''; if (!due) d.repeat = null; }
        if (done !== !!d.done) { d.done = done; d.doneAt = done ? Date.parse(t.completed || t.updated) || Date.now() : 0; }
        d.list = webList[t.listId] || d.list;
        if (t.parent && byGid[t.parent]) d.parent = byGid[t.parent]; else if (!d.parent || links[d.parent]) d.parent = '';
        writeRow(id, 'task', d, false, t.id); l.sig = theirs; l.list = t.listId;
      }
    });

    /* tasks that only exist in Google; parents first */
    Object.keys(gt).map(function (k) { return gt[k]; })
      .filter(function (t) { return !t.deleted && !byGid[t.id] && !claimed[t.id] && webList[t.listId] && !dead[t.listId] && (t.title || t.notes); })
      .sort(function (a, b) { return (a.parent ? 1 : 0) - (b.parent ? 1 : 0) || String(a.position || '').localeCompare(String(b.position || '')); })
      .forEach(function (t, n) {
        const done = t.status === 'completed', id = newId(t.id);
        writeRow(id, 'task', { list: webList[t.listId], parent: t.parent && byGid[t.parent] ? byGid[t.parent] : '', title: t.title || '', notes: t.notes || '', due: t.due ? String(t.due).slice(0, 10) : '', time: '', repeat: null,
          star: false, starAt: 0, done: done, doneAt: done ? Date.parse(t.completed || t.updated) || Date.now() : 0, order: 1000 + n, alert: false }, false, t.id);   // Google already reminds you about its own tasks
        link(id, t.id, t.listId, gsig(t));
      });
  } catch (e) {
    stats.error = String(e && e.message || e).slice(0, 200);
  } finally {
    // Whatever was done is always written down, so a failure part way never makes duplicates next time.
    const touched = Object.keys(changed).map(Number);
    if (touched.length) { plannerCalendar_(rows, touched); plannerWrite_(sh, rows, before, touched); }
    const out = Object.keys(links).map(function (id) { return [id, links[id].gid, links[id].list, links[id].sig]; });
    if (out.length) {
      if (out.length + 1 > map.getMaxRows()) map.insertRowsAfter(map.getMaxRows(), out.length + 1 - map.getMaxRows());
      map.getRange(2, 1, out.length, GT_HEADER.length).setNumberFormat('@'); map.getRange(2, 1, out.length, GT_HEADER.length).setValues(out);
    }
  }
  return { ok: true, planner: 1, google: { on: true, toGoogle: stats.toGoogle, fromGoogle: stats.fromGoogle, more: stats.more, error: stats.error }, records: plannerRecords_(rows) };
}

function plannerWrite_(sh, rows, before, changed) {
  if (!rows.length) return;
  if (rows.length + 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), rows.length + 1 - sh.getMaxRows());
  if (rows.length > before) { sh.getRange(before + 2, 1, rows.length - before, PLANNER_HEADER.length).setNumberFormat('@'); sh.getRange(before + 2, 1, rows.length - before, PLANNER_HEADER.length).setValues(rows.slice(before)); }
  changed.forEach(function (i) { if (i < before) sh.getRange(i + 2, 1, 1, PLANNER_HEADER.length).setValues([rows[i]]); });
}

// A plain GET only ever answers the harmless status ping below. It never returns sheet data and never needs a token, so it
// cannot leak anything. Reading, checking and settings are POST requests that must carry a valid token (see doPost).
function doGet(e) {
  return json({ ok: true, service: 'my-money-entry', version: 3, read: true, edit: true, backfill: true, trade: true, settings: true, settingsSecret: !!SECRET, auth: 'session', guests: true, badReads: true });
}

// The read-type answers. Only doPost calls this, and only after authOk_ passed.
// guest = null for the owner, or { preset, exp } for a guest key (doPost only ever lets a guest reach plain "read").
function readReply_(body, guest) {
  try {
    if (guest) {
      if (body.action !== 'read') return { ok: false, error: 'view-only' };   // belt and braces: settings and check are never shown to guests
      const demo = guestIsDemo_(guest.preset);
      const gtabs = demo ? emptyDemoTabs_() : filterForGuest_(readAllCached_(), guest.preset);   // a guest never gets to skip the cache; a demo guest never touches the sheet at all
      const greply = { ok: true, version: 3, at: new Date().toISOString(), tabs: gtabs, guest: { preset: guest.preset, exp: guest.exp } };
      if (demo) greply.guest.demo = true;
      if (body.flat === '1' || body.flat === 1 || body.flat === true) greply.data = flatten(gtabs);
      return greply;
    }
    if (body.action === 'settings_get') {
      return { ok: true, version: 3, secretSet: !!SECRET, settings: readSettings_(SpreadsheetApp.getActiveSpreadsheet()) };
    }
    if (body.action === 'check') return { ok: true, version: 3, at: new Date().toISOString(), tabs: checkAll() };
    const tabs = readAllCached_({ fresh: body.fresh === true || body.fresh === 1 || body.fresh === '1' });   // the owner's Refresh button sends fresh
    const reply = { ok: true, version: 3, at: new Date().toISOString(), tabs: tabs };
    if (body.flat === '1' || body.flat === 1 || body.flat === true) reply.data = flatten(tabs); // action "read" with flat -> { status: "success", data: [...] }
    return reply;
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

/* ---------- writing (unchanged behaviour: only ever ADDS a row, never overwrites) ---------- */
function seenId(id) {
  if (!id) return false;
  const cache = CacheService.getScriptCache();
  if (cache.get('id:' + id)) return true;
  try {
    const map = JSON.parse(PropertiesService.getScriptProperties().getProperty('SEEN_IDS') || '{}');
    if (map[id]) { cache.put('id:' + id, '1', 21600); return true; }
  } catch (e) {}
  return false;
}

function markId(id) {
  if (!id) return;
  CacheService.getScriptCache().put('id:' + id, '1', 21600);
  const props = PropertiesService.getScriptProperties();
  let map = {};
  try { map = JSON.parse(props.getProperty('SEEN_IDS') || '{}') || {}; } catch (e) {}
  const now = Date.now();
  map[id] = now;
  let entries = Object.keys(map).map(k => [k, map[k]]).filter(p => p[1] >= now - 30 * 86400000);
  if (entries.length > 200) { entries.sort((a, b) => b[1] - a[1]); entries = entries.slice(0, 200); }
  const out = {};
  entries.forEach(p => { out[p[0]] = p[1]; });
  props.setProperty('SEEN_IDS', JSON.stringify(out));
}

/* ---------- TRADE: one sold row + one received-device row as ONE request, all or nothing ----------
   planAddRow follows exactly the same rules as the plain add in doPost (header match, next free row, optional Row ID, never overwrite)
   but only READS. addTrade plans both rows first, writes only if both are safe, undoes its own writes if anything fails midway,
   and remembers the id only after both rows landed, so a retry of the same id can never add a second pair. */
function planAddRow(ss, tabName, inVals) {
  const sheet = findSheet(ss, tabName);
  if (!sheet) return { ok: false, error: 'no tab: ' + tabName };

  const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn() || 1).getValues()[0].map(norm);
  const inputVals = inVals || {};
  const matchedCols = {}, matchedKeys = new Set();

  headers.forEach((h, idx) => {
    if (h === 'timestamp') {
      matchedCols[idx + 1] = new Date();
    } else if (h) {
      const k = Object.keys(inputVals).find(key => norm(key) === h);
      if (k !== undefined) {
        matchedKeys.add(k);
        let v = inputVals[k];
        if (v && typeof v === 'object' && v.$date) {
          const [y, m, d] = v.$date.split('-').map(Number);
          v = new Date(y, m - 1, d);
        }
        matchedCols[idx + 1] = v;
      }
    }
  });
  const unmatched = Object.keys(inputVals).filter(k => !matchedKeys.has(k));

  const cols = Object.keys(matchedCols).map(Number);
  let targetRow = 2;
  const maxRows = sheet.getMaxRows();
  if (maxRows > 1 && cols.length > 0) {
    const data = sheet.getRange(2, 1, maxRows - 1, sheet.getLastColumn()).getValues();
    for (let r = data.length - 1; r >= 0; r--) {
      if (cols.some(c => data[r][c - 1] !== '')) {
        targetRow = r + 3;
        break;
      }
    }
  }

  const ridCol = headers.indexOf('rowid') + 1;
  let rowId;
  if (ridCol > 0 && cols.length > 0) {
    const given = matchedCols[ridCol];
    if (given === undefined || given === null || String(given).trim() === '') {
      rowId = makeRowId();
      matchedCols[ridCol] = rowId;
      if (cols.indexOf(ridCol) < 0) cols.push(ridCol);
    } else {
      rowId = String(given);
    }
  }

  if (targetRow <= maxRows) {
    const clash = cols.some(c => { const cell = sheet.getRange(targetRow, c); return cell.getFormula() !== '' || cell.getValue() !== ''; });
    if (clash) return { ok: false, error: 'target row not empty' };
  }

  return { ok: true, sheet: sheet, targetRow: targetRow, maxRows: maxRows, cols: cols, matchedCols: matchedCols, rowId: rowId, unmatched: unmatched };
}

function addTrade(ss, body) {
  const id = body && body.id;
  if (typeof id !== 'string' || !id.trim()) return { ok: false, error: 'trade needs an id' };

  // Ignore retries of a trade that already landed
  if (seenId(id)) return { ok: true, dup: true };

  const soldTabStr = String((body && body.soldTab) || '').trim().toLowerCase();
  if (!TRADE_SOLD_TABS.some(t => t.toLowerCase() === soldTabStr)) return { ok: false, error: 'tab not allowed: ' + body.soldTab };
  const boughtTabStr = String((body && body.boughtTab) || '').trim().toLowerCase();
  if (!TRADE_BOUGHT_TABS.some(t => t.toLowerCase() === boughtTabStr)) return { ok: false, error: 'tab not allowed: ' + body.boughtTab };

  const isObjectWithKeys = obj => obj && typeof obj === 'object' && !Array.isArray(obj) && Object.keys(obj).length > 0;
  if (!isObjectWithKeys(body.soldValues) || !isObjectWithKeys(body.boughtValues)) return { ok: false, error: 'trade needs soldValues and boughtValues' };

  // Plan BOTH rows before writing anything (reads only).
  const soldPlan = planAddRow(ss, body.soldTab, body.soldValues);
  if (!soldPlan.ok) return { ok: false, error: soldPlan.error, which: 'sold' };
  const boughtPlan = planAddRow(ss, body.boughtTab, body.boughtValues);
  if (!boughtPlan.ok) return { ok: false, error: boughtPlan.error, which: 'bought' };

  // Write sold, then bought. If anything throws, put back every cell we wrote (each was verified empty, so '' restores it exactly).
  const written = [];
  try {
    const plans = [soldPlan, boughtPlan];
    for (let i = 0; i < plans.length; i++) {
      const p = plans[i];
      if (p.targetRow > p.maxRows) p.sheet.insertRowsAfter(p.maxRows, p.targetRow - p.maxRows);
      for (let j = 0; j < p.cols.length; j++) {
        const c = p.cols[j];
        p.sheet.getRange(p.targetRow, c).setValue(tx_(p.matchedCols[c]));
        written.push([p.sheet, p.targetRow, c]);
      }
    }
  } catch (err) {
    let rolledBack = true;
    for (let k = written.length - 1; k >= 0; k--) {
      try { written[k][0].getRange(written[k][1], written[k][2]).setValue(''); } catch (rbErr) { rolledBack = false; }
    }
    if (rolledBack) return { ok: false, error: 'trade write failed, nothing was kept: ' + String(err), rolledBack: true };
    markId(id); // the undo failed too: remember the id so a retry can never add a second pair
    return { ok: false, error: 'trade partly written, check the Sold and Bought tabs: ' + String(err) + '. Do not retry: this trade will not be added again.', partial: true };
  }

  markId(id);
  const res = { ok: true, trade: true, id: id, soldRow: soldPlan.targetRow, boughtRow: boughtPlan.targetRow, unmatchedSold: soldPlan.unmatched, unmatchedBought: boughtPlan.unmatched };
  if (soldPlan.rowId !== undefined) res.soldRowId = soldPlan.rowId;
  if (boughtPlan.rowId !== undefined) res.boughtRowId = boughtPlan.rowId;
  return res;
}

/* ---------- editing and deleting ONE existing row (new requests use `target` and `changes`, never `tab` and `values`,
   so an older copy of this script can only reject them, never mistake them for a new entry) ---------- */
const normHeader = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');

// Is the cell the website saw still what the sheet holds right now?
function sameCell(live, want) {
  const blank = v => v === null || v === undefined || String(v).trim() === '';
  if (blank(live) || blank(want)) return blank(live) && blank(want);
  const iso = /^\d{4}-\d{2}-\d{2}/;
  if (typeof live === 'string' && iso.test(live) && iso.test(String(want))) return live.slice(0, 10) === String(want).slice(0, 10);
  if (typeof live === 'number') { const n = parseFloat(String(want).replace(/[$,]/g, '')); return !isNaN(n) && Math.abs(n - live) < 0.005; }
  return String(live).trim().toLowerCase() === String(want).trim().toLowerCase();
}

// Finds the one row the website means and proves it is still the same row. Any doubt = refuse, change nothing.
// A request may carry `rowId`. Then the row is found by its "Row ID" cell (exactly one match, otherwise refuse) and the `row` number is ignored,
// so rows deleted above it cannot shift the target. The `expect` check below STILL runs on that row, as a second lock.
// Without `rowId` nothing is different: the `row` number plus `expect`, exactly as before.
function lockRow(ss, body, allowEditOnly, allowSaleDelete) {
  const reqTab = String(body.target || '').trim().toLowerCase();
  // allowEditOnly adds EDIT_ONLY_TABS. Only editRow passes it. allowSaleDelete adds SALE_DELETE_TABS. Only deleteRow passes it.
  // Bought tabs are therefore never allowed for delete (they are in EDIT_ONLY_TABS but not in SALE_DELETE_TABS).
  let allowed = EDITABLE_TABS;
  if (allowEditOnly === true) allowed = allowed.concat(EDIT_ONLY_TABS);
  if (allowSaleDelete === true) allowed = allowed.concat(SALE_DELETE_TABS);
  if (!allowed.some(t => t.toLowerCase() === reqTab)) return { error: 'tab not allowed: ' + body.target };
  const sheet = findSheet(ss, reqTab);
  if (!sheet) return { error: 'no tab: ' + body.target };
  const byId = body.rowId !== undefined && body.rowId !== null;
  let row;
  if (!byId) {
    row = Number(body.row);
    if (!Number.isInteger(row) || row < 2 || row > sheet.getLastRow()) return { error: 'bad row' };
  }
  const expect = body.expect && typeof body.expect === 'object' ? body.expect : {};
  const keys = Object.keys(expect);
  if (keys.length < 2) return { error: 'expect needs at least 2 columns' };
  const lastCol = sheet.getLastColumn();
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(normHeader);
  if (byId) {
    const id = typeof body.rowId === 'string' || typeof body.rowId === 'number' ? String(body.rowId).trim() : '';
    if (id === '') return { error: 'bad row id' };
    if (headers.filter(h => h === 'rowid').length !== 1) return { error: 'tab needs exactly one Row ID column' };
    const ridIdx = headers.indexOf('rowid'), lastRow = sheet.getLastRow();
    const ids = lastRow >= 2 ? sheet.getRange(2, ridIdx + 1, lastRow - 1, 1).getValues() : [];
    const hits = [];
    ids.forEach((cell, i) => { if (String(cell[0]).trim() === id) hits.push(i + 2); });
    if (hits.length === 0) return { error: 'row id not found' };
    if (hits.length > 1) return { error: 'row id not unique' };
    row = hits[0];
  }
  const live = sheet.getRange(row, 1, 1, lastCol).getValues()[0];
  const tz = ss.getSpreadsheetTimeZone();
  const changed = keys.some(k => { const c = headers.indexOf(normHeader(k)); return c < 0 || !sameCell(cleanCell(live[c], tz), expect[k]); });
  if (changed) return { error: 'row changed' };
  return { sheet, row, headers, lastCol };
}

// Finds the "Edit Log" tab, or creates it (with its header row) if it does not exist. This is the ONLY tab the script may create.
// An existing Edit Log is never changed here; headers are written only into a brand-new or completely empty one.
function ensureEditLog(ss) {
  let sheet = findSheet(ss, EDIT_LOG_TAB);
  if (!sheet) sheet = ss.insertSheet(EDIT_LOG_TAB);
  if (sheet.getLastRow() === 0) sheet.getRange(1, 1, 1, EDIT_LOG_HEADERS.length).setValues([EDIT_LOG_HEADERS]);
  return sheet;
}

// Writes only the named cells of that one row. Formula cells and the Timestamp are never touched.
// Before each cell is written, one row (old value, new value) is added to the Edit Log. If that cannot be done, the cell is NOT written.
function editRow(ss, body) {
  const g = lockRow(ss, body, true);
  if (g.error) return { ok: false, error: g.error };
  let logSheet;
  try { logSheet = ensureEditLog(ss); } catch (logErr) { return { ok: false, error: 'edit log unavailable' }; }
  const rawHeaders = g.sheet.getRange(1, 1, 1, g.lastCol).getValues()[0];
  const ridCols = g.headers.map((h, i) => (h === 'rowid' ? i + 1 : 0)).filter(Boolean);
  const rowIdValue = ridCols.length === 1 ? g.sheet.getRange(g.row, ridCols[0]).getValue() : g.row;
  const changes = body.changes && typeof body.changes === 'object' ? body.changes : {};
  const updated = [], skipped = [];
  const names = Object.keys(changes);
  for (let n = 0; n < names.length; n++) {
    const k = names[n];
    const c = g.headers.indexOf(normHeader(k));
    if (c < 0 || normHeader(k) === 'timestamp') { skipped.push(k); continue; }
    const cell = g.sheet.getRange(g.row, c + 1);
    if (cell.getFormula() !== '') { skipped.push(k); continue; }
    let v = changes[k];
    if (v && typeof v === 'object' && v.$date) { const [y, m, d] = String(v.$date).split('-').map(Number); v = new Date(y, m - 1, d); }
    if (v !== null && typeof v === 'object' && !(v instanceof Date)) { skipped.push(k); continue; }
    const newValue = v === null ? '' : v;
    try {
      logSheet.appendRow([new Date(), g.sheet.getName(), rowIdValue, rawHeaders[c] || k, tx_(cell.getValue()), tx_(newValue), 'edit']);
    } catch (logErr) {
      return { ok: false, error: 'edit log write failed', row: g.row, updated, skipped };
    }
    cell.setValue(tx_(newValue));
    updated.push(k);
  }
  return { ok: true, row: g.row, updated, skipped };
}

// Removes exactly that one row, and only if it holds no formulas.
// Allowed tabs: Expenses, and the three Sold tabs (SALE_DELETE_TABS). Never passes allowEditOnly to lockRow, so the three Bought tabs can never have a row deleted.
// Expenses: deleted as before (no log row). A Sold tab row is also refused if it has a Trade ID (trade sales are fixed by editing or by hand),
// and its full old row is written to the Edit Log (Action 'delete') BEFORE it is removed. If the log cannot be written, nothing is deleted.
function deleteRow(ss, body) {
  const g = lockRow(ss, body, false, true);
  if (g.error) return { ok: false, error: g.error };
  for (let c = 1; c <= g.lastCol; c++) if (g.sheet.getRange(g.row, c).getFormula() !== '') return { ok: false, error: 'row has formulas' };

  const isSale = SALE_DELETE_TABS.some(t => t.toLowerCase() === String(g.sheet.getName()).trim().toLowerCase());
  if (!isSale) {
    g.sheet.deleteRow(g.row);
    return { ok: true, row: g.row, deleted: true };
  }

  // Sale row: exactly one Trade ID column, and this row's Trade ID must be empty.
  const tradeCols = g.headers.map((h, i) => (h === 'tradeid' ? i + 1 : 0)).filter(Boolean);
  if (tradeCols.length !== 1) return { ok: false, error: 'tab needs exactly one Trade ID column' };
  if (String(g.sheet.getRange(g.row, tradeCols[0]).getValue()).trim() !== '') return { ok: false, error: 'trade sale: edit it or fix it by hand' };

  let logSheet;
  try { logSheet = ensureEditLog(ss); } catch (logErr) { return { ok: false, error: 'edit log unavailable' }; }

  // The full old row as {header: value}, so it can be re-created by hand.
  const rawHeaders = g.sheet.getRange(1, 1, 1, g.lastCol).getValues()[0];
  const values = g.sheet.getRange(g.row, 1, 1, g.lastCol).getValues()[0];
  const old = {};
  for (let i = 0; i < g.lastCol; i++) {
    let key = String(rawHeaders[i] || '').trim() || 'col ' + (i + 1);
    if (Object.prototype.hasOwnProperty.call(old, key)) key = key + ' (col ' + (i + 1) + ')';
    old[key] = values[i];
  }
  const ridCols = g.headers.map((h, i) => (h === 'rowid' ? i + 1 : 0)).filter(Boolean);
  const rowIdValue = ridCols.length === 1 ? g.sheet.getRange(g.row, ridCols[0]).getValue() : g.row;

  try {
    logSheet.appendRow([new Date(), g.sheet.getName(), rowIdValue, 'ALL COLUMNS (row deleted)', JSON.stringify(old), '', 'delete']);
  } catch (logErr) {
    return { ok: false, error: 'edit log write failed' };
  }
  g.sheet.deleteRow(g.row);
  return { ok: true, row: g.row, deleted: true };
}

// UNDO. Restores the most recent Edit Log change that has not been undone yet. Nothing in the Edit Log is ever changed or removed: an undo is
// recorded by appending a row with Action 'undo', and each 'undo' row cancels the nearest earlier 'edit' row (so an edit can never be undone twice).
// The cell is restored only if it STILL holds the logged new value. Only EDITABLE_TABS / EDIT_ONLY_TABS; never formula cells, Timestamp or Row ID.
// Optional `logRow` (the Edit Log row the caller means) makes a retry safe: if that row is no longer the latest undoable one, nothing is changed.
function undoRow(ss, body) {
  const logSheet = findSheet(ss, EDIT_LOG_TAB);
  if (!logSheet || logSheet.getLastRow() < 2) return { ok: false, error: 'nothing to undo' };

  const lastRow = logSheet.getLastRow();
  const rows = logSheet.getRange(2, 1, lastRow - 1, 7).getValues();

  let target = null;
  let logRow = -1;
  let pending = 0;

  for (let i = rows.length - 1; i >= 0; i--) {
    const action = String(rows[i][6] || '').trim();
    if (action === 'undo') {
      pending++;
    } else if (action === 'edit') {
      if (pending > 0) {
        pending--;
      } else {
        target = rows[i];
        logRow = i + 2;
        break;
      }
    }
  }

  if (!target) return { ok: false, error: 'nothing to undo' };
  if (body && body.logRow !== undefined && Number(body.logRow) !== logRow) {
    return { ok: false, error: 'log row changed' };
  }

  const loggedTab = String(target[1] || '').trim();
  const loggedRowId = String(target[2] === null || target[2] === undefined ? '' : target[2]).trim();
  const loggedColumn = target[3];
  const loggedOld = target[4];
  const loggedNew = target[5];

  const allowedTabs = EDITABLE_TABS.concat(EDIT_ONLY_TABS);
  const isAllowed = allowedTabs.some(t => t.trim().toLowerCase() === loggedTab.toLowerCase());
  if (!isAllowed) return { ok: false, error: 'tab not allowed: ' + loggedTab };

  const sheet = findSheet(ss, loggedTab);
  if (!sheet) return { ok: false, error: 'no tab: ' + loggedTab };

  const sheetLastRow = sheet.getLastRow();
  const sheetLastCol = sheet.getLastColumn();
  if (sheetLastRow < 1 || sheetLastCol < 1) return { ok: false, error: 'tab needs exactly one Row ID column' };

  const headers = sheet.getRange(1, 1, 1, sheetLastCol).getValues()[0].map(normHeader);
  const rowIdCols = [];
  headers.forEach((h, idx) => { if (h === 'rowid') rowIdCols.push(idx); });
  if (rowIdCols.length !== 1) return { ok: false, error: 'tab needs exactly one Row ID column' };
  if (sheetLastRow < 2) return { ok: false, error: 'row id not found' };

  const ids = sheet.getRange(2, rowIdCols[0] + 1, sheetLastRow - 1, 1).getValues();
  const hits = [];
  ids.forEach((cellId, idx) => { if (String(cellId[0] === null || cellId[0] === undefined ? '' : cellId[0]).trim() === loggedRowId) hits.push(idx + 2); });
  if (hits.length === 0) return { ok: false, error: 'row id not found' };
  if (hits.length > 1) return { ok: false, error: 'row id not unique' };
  const targetRow = hits[0];

  const colIdx = headers.indexOf(normHeader(loggedColumn));
  if (colIdx < 0) return { ok: false, error: 'column not found' };
  if (headers[colIdx] === 'timestamp' || headers[colIdx] === 'rowid') return { ok: false, error: 'column not allowed' };

  const cell = sheet.getRange(targetRow, colIdx + 1);
  if (cell.getFormula() !== '') return { ok: false, error: 'cell has a formula' };

  const tz = ss.getSpreadsheetTimeZone();
  if (!sameCell(cleanCell(cell.getValue(), tz), cleanCell(loggedNew, tz))) return { ok: false, error: 'cell changed since the edit' };

  // Log first, like editRow: if the log row cannot be written, the cell is NOT written.
  try {
    logSheet.appendRow([new Date(), sheet.getName(), loggedRowId, loggedColumn, tx_(cell.getValue()), tx_(loggedOld), 'undo']);
  } catch (logErr) {
    return { ok: false, error: 'edit log write failed' };
  }
  cell.setValue(tx_(loggedOld));
  return { ok: true, row: targetRow, undone: loggedColumn, logRow };
}

// Short unique ID for the optional "Row ID" column. Starts with a letter so Sheets never turns it into a number or date.
function makeRowId() { return 'r' + Date.now().toString(36) + (Math.random().toString(36) + '0000').slice(2, 6); }

// ROW ID BACKFILL. Google Forms writes rows straight into the sheet, so they never get a Row ID from this script.
// These two functions fill ONLY a truly empty "Row ID" cell on a row that has real data. They never change an existing ID,
// never touch a formula, never write any other cell, and never add or delete rows. Running them again changes nothing.
// ONE-TIME BACKFILL: in the Apps Script editor pick `backfillRowIds` in the function list at the top, then click Run. Check View > Executions for the count.
// AUTO-FILL NEW FORM ROWS (4 clicks): 1) click the clock icon (Triggers) on the left; 2) click Add Trigger;
// 3) choose function `fillMissingIdsOnSubmit`, event source "From spreadsheet", event type "On form submit"; 4) click Save.
// (This is NOT created by the script. Add it by hand, once.)
function fillEmptyRowIds(ss, used) {
  const counts = {};
  const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  ALLOWED_TABS.forEach(name => {
    const sheet = findSheet(ss, name);
    if (!sheet) return;
    const lastRow = sheet.getLastRow(), lastCol = sheet.getLastColumn();
    if (lastRow < 2 || lastCol < 1) return;
    const range = sheet.getRange(1, 1, lastRow, lastCol);
    const values = range.getValues(), formulas = range.getFormulas();
    const ridIdx = values[0].map(norm).indexOf('rowid');
    if (ridIdx < 0) return; // no Row ID header: this tab is left completely alone
    counts[name] = 0;
    for (let r = 1; r < lastRow; r++) {
      const v = values[r][ridIdx];
      if (v !== '' && v !== null && v !== undefined) used.add(String(v));
    }
    for (let r = 1; r < lastRow; r++) {
      const cellEmpty = values[r][ridIdx] === '' && formulas[r][ridIdx] === '';
      if (!cellEmpty) continue;
      const hasData = values[r].some((val, c) => c !== ridIdx && formulas[r][c] === '' && String(val).trim() !== '');
      if (!hasData) continue;
      let id = makeRowId();
      while (used.has(id)) id = makeRowId();
      used.add(id);
      sheet.getRange(r + 1, ridIdx + 1).setValue(id); // one empty Row ID cell, nothing else
      counts[name]++;
    }
  });
  return counts;
}

function runRowIdFill(label) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
  } catch (err) {
    console.log(label + ': could not get the lock, nothing changed');
    return { ok: false, error: 'lock' };
  }
  try {
    const counts = fillEmptyRowIds(SpreadsheetApp.getActiveSpreadsheet(), new Set());
    const total = Object.keys(counts).reduce((sum, k) => sum + counts[k], 0);
    console.log(label + ' filled ' + total + ' Row IDs: ' + JSON.stringify(counts));
    return { ok: true, total: total, counts: counts };
  } finally {
    readCacheBump_();   // new Row IDs may have been written
    lock.releaseLock();
  }
}

// Run by hand once to fill every empty Row ID that already exists.
function backfillRowIds() { return runRowIdFill('backfillRowIds'); }
// Attach as an installable "On form submit" trigger (see the 4 clicks above).
function fillMissingIdsOnSubmit(e) { return runRowIdFill('fillMissingIdsOnSubmit'); }

// ---- Photo scan (read photos of a device, return what is VISIBLE in them) ----
// Reads nothing from and writes nothing to the sheet. The website fills a form with the answer and waits for you to press Log.
// Needs your Gemini key: either the GEMINI_API_KEY line near the top of this file, or a script property of the same name. Optional property: GEMINI_MODEL.
// The key lives only in your Apps Script project; it is never sent to the website and never committed.
const SCAN_MAX_IMAGES = 10;
const SCAN_MAX_IMAGE_B64 = 6000000;    // about 4.5 MB per photo after the site shrinks it
const SCAN_MAX_TOTAL_B64 = 16000000;   // Gemini takes about 20 MB of inline data per request
const SCAN_DAILY_CAP = 80;             // photo-scan requests per day, so a stolen session cannot run up your quota
const SCAN_DEFAULT_MODEL = 'gemini-3.8-flash';

const SCAN_PROMPT = [
  'You read photos taken while buying or selling a used electronic device (phone, laptop, desktop PC, or accessory).',
  'The photos may include: the device itself, its box or charger, and screenshots of its settings (About / System Information / Battery / Storage / Device Manager / Task Manager / dxdiag / battery report).',
  'Return ONLY a JSON object. Accuracy matters more than completeness: a blank is always better than a guess.',
  '',
  'RULES',
  '1. Only report what is actually visible or written in the photos. Never fill a field from general knowledge of the model. If a spec is not shown, use null.',
  '2. Copy serial numbers and IMEIs character by character exactly as shown. If any character is unclear or could be two different characters (0/O, 1/I/l, 5/S, 8/B), set confidence to "low" and say which character in evidence.',
  '3. If two photos disagree about the same thing, set that field to null and describe the disagreement in "conflicts".',
  '4. Do not judge cosmetic condition as New / Good / Fair etc. Describe only what you can see (scratches, dents, stickers, film, missing keys, cracks) in "notes".',
  '5. Do not guess price, seller, dates, phone numbers or locations. Never output personal data other than what is needed (ignore names, emails and account IDs shown on screen, except that you may note "signed in to an Apple/Google/Microsoft account" or "not signed in"). The ONE exception is a bank-app payment confirmation screenshot, handled by rule 10.',
  '6. confidence is "high" only when the text is sharp and fully readable. Otherwise "medium" or "low".',
  '7. evidence is the exact short text you read (for example "Memory 8 GB" or "Maximum Capacity 81%"). image is the 1-based number of the photo it came from.',
  '8. Where the serial number is shown depends on the device. Apple: "Serial Number" in About This Mac or Settings > General > About. Android: "Serial number" under About phone > Status information. Windows: "Serial number" in Settings > System > About on some PCs, a line "SerialNumber" followed by the value (output of wmic bios get serialnumber or Get-CimInstance Win32_BIOS), a Dell "Service Tag", or the S/N printed on the sticker under the laptop or on the box. Use any of these for "serial".',
  '9. Ignore placeholder serials such as "To Be Filled By O.E.M.", "Default string", "System Serial Number" or "None": use null. The Windows "Device ID" (a long code of hex digits and dashes) and "Product ID" are NOT serial numbers: never put them in "serial"; add the Device ID as a notes entry of kind "software" with text "Windows Device ID: <code>".',
  '10. A screenshot of a bank-app payment or Interac e-Transfer confirmation (for example "All set!", "has been sent to", "Amount") is read ONLY for these four fields: payAmount (the dollar amount as a number, no currency symbol), payParty (the name written after "has been sent to" or in the "To" row, exactly as shown), payDate (only if a full date is printed on the screen, as YYYY-MM-DD; most such screens print none, so use null, and never use the phone status-bar clock), payDirection ("sent" when the screen says money was sent, "received" when it says money was received, otherwise null). The name may be a person or an item name. Never copy an email address, account number, security question or security answer. If two screens show different amounts or names, set that field to null and describe it in "conflicts". A payment screenshot says nothing about the device: do not fill model, serial or anything else from it.',
  '',
  'OUTPUT SHAPE (every key required; use null where not visible):',
  '{',
  '  "deviceType": "phone" | "pc" | "accessory" | "unknown",   // pc = laptop, desktop, all-in-one, mini PC',
  '  "accessoryType": "Monitor" | "Mouse" | "Controller" | "Keyboard" | "Headphones" | "Earbuds" | "Watch" | null,',
  '  "fields": {',
  '    "model":   F,   // marketing name as shown, e.g. "MacBook Air" with chip, or "Galaxy S23 Ultra"',
  '    "color":   F,',
  '    "serial":  F,   // serial number',
  '    "imei":    F,   // phone IMEI (15 digits), digits only',
  '    "cpu":     F,   // processor name as shown',
  '    "gpu1":    F,   // main graphics as shown (an integrated GPU may be named from the chip only if the chip name is shown)',
  '    "gpu2":    F,   // second graphics, if shown',
  '    "ram":     F,   // as shown, e.g. "8 GB"',
  '    "storage": F,   // total storage as shown, e.g. "245.11 GB" or "256 GB"; value is the text, plus "totalGB" as a number',
  '    "screen":  F,   // screen size and/or refresh rate if shown',
  '    "os":      F,   // operating system and version',
  '    "chargerIncluded": F,  // value true/false, only if a charger is clearly visible (true) ',
  '    "boxIncluded":     F,  // value true only if the retail box is visible',
  '    "caseIncluded":    F,  // value true only if a case is visible',
  '    "connection": F,       // for accessories only: array of: "Wired USB-A","Wired USB-C","Wireless 2.4GHz","Bluetooth","3.5mm Audio","HDMI/DisplayPort"',
  '    "payAmount":    F,     // payment screenshots only (rule 10): number, e.g. 400 or 450.5',
  '    "payParty":     F,     // payment screenshots only: name shown, e.g. "JANE Q TESTER" or "MacBook Air M1"',
  '    "payDate":      F,     // payment screenshots only: "YYYY-MM-DD" only if printed, else null',
  '    "payDirection": F      // payment screenshots only: "sent" or "received"',
  '  },',
  '  "notes": [ { "kind": "battery" | "software" | "storage" | "display" | "cosmetic" | "included" | "other", "text": "short factual sentence", "image": 1 } ],',
  '  "conflicts": [ "short sentence" ]',
  '}',
  'F is either null or { "value": <string|number|boolean|array>, "confidence": "high"|"medium"|"low", "evidence": "<text seen>", "image": <number>, "totalGB": <number, storage only> }.',
  'notes should capture: battery maximum capacity / health / cycle count / battery condition message, OS version, storage used and free, display resolution, device name shown on screen, whether the device is signed in to an account or has a lock, visible cosmetic wear, accessories visible, anything unusual (stickers, film on the palm rest, missing items).',
  'No text outside the JSON.'
].join('\n');

function scanPhotos_(body) {
  const props = PropertiesService.getScriptProperties();
  const key = (GEMINI_API_KEY || props.getProperty('GEMINI_API_KEY') || '').trim();
  if (!key) return { ok: false, error: 'no-key' };

  const imgs = Array.isArray(body.images) ? body.images : [];
  if (!imgs.length) return { ok: false, error: 'no-images' };
  if (imgs.length > SCAN_MAX_IMAGES) return { ok: false, error: 'too-many-images' };
  let total = 0;
  const parts = [{ text: SCAN_PROMPT + '\n\nThe photos follow, in order (photo 1 first).' }];
  for (let i = 0; i < imgs.length; i++) {
    const im = imgs[i] || {};
    const mime = String(im.mime || '');
    const data = String(im.data || '');
    if (!/^image\/(jpeg|png|webp)$/.test(mime) || !/^[A-Za-z0-9+\/=]+$/.test(data) || !data.length) return { ok: false, error: 'bad-image' };
    if (data.length > SCAN_MAX_IMAGE_B64) return { ok: false, error: 'image-too-large' };
    total += data.length;
    if (total > SCAN_MAX_TOTAL_B64) return { ok: false, error: 'image-too-large' };
    parts.push({ text: 'Photo ' + (i + 1) + ':' });
    parts.push({ inline_data: { mime_type: mime, data: data } });
  }

  // Daily cap (counts attempts that pass the checks above)
  const cache = CacheService.getScriptCache();
  const day = Utilities.formatDate(new Date(), 'UTC', 'yyyyMMdd');
  const ck = 'scan-' + day;
  const used = parseInt(cache.get(ck) || '0', 10) || 0;
  if (used >= SCAN_DAILY_CAP) return { ok: false, error: 'daily-cap' };
  cache.put(ck, String(used + 1), 90000);

  const model = (props.getProperty('GEMINI_MODEL') || SCAN_DEFAULT_MODEL).trim().replace(/[^A-Za-z0-9._-]/g, '');
  let res;
  try {
    res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
      method: 'post',
      contentType: 'application/json',
      headers: { 'x-goog-api-key': key },
      payload: JSON.stringify({ contents: [{ role: 'user', parts: parts }], generationConfig: { temperature: 0, responseMimeType: 'application/json' } }),
      muteHttpExceptions: true
    });
  } catch (err) { return { ok: false, error: 'network' }; }

  const code = res.getResponseCode();
  if (code === 429) return { ok: false, error: 'quota' };
  if (code === 401 || code === 403) return { ok: false, error: 'bad-key' };
  if (code === 404) return { ok: false, error: 'bad-model' };
  if (code === 503 || code === 500) return { ok: false, error: 'busy' };
  if (code !== 200) return { ok: false, error: 'ai-error' };

  let text = '';
  try {
    const j = JSON.parse(res.getContentText());
    const cand = j && j.candidates && j.candidates[0];
    const ps = (cand && cand.content && cand.content.parts) || [];
    text = ps.map(p => (p && typeof p.text === 'string' ? p.text : '')).join('').trim();
  } catch (err) { return { ok: false, error: 'unreadable' }; }
  text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  let out;
  try { out = JSON.parse(text); } catch (err) { return { ok: false, error: 'unreadable' }; }
  if (!out || typeof out !== 'object' || Array.isArray(out)) return { ok: false, error: 'unreadable' };
  return { ok: true, result: out, model: model, count: imgs.length };
}

/* ---------- Bad reads: photos the on-screen reader got wrong, kept so the reader can be improved ----------
   Photos go to a private folder in YOUR Google Drive ("My Money - OCR bad reads"). One row per report goes to the "Bad Reads" tab,
   which is created with the first report. No other tab is read or written. Guest links can never reach any of this.
   Setup is at the top of this file. */
const BAD_TAB = 'Bad Reads';
const BAD_HEADER = ['ID', 'Reported At', 'Form', 'Status', 'Fields', 'Read As', 'Should Be', 'Note', 'Reader', 'Reader Text', 'Photos'];
const BAD_FOLDER = 'My Money - OCR bad reads';
const BAD_FOLDER_PROP = 'BAD_READ_FOLDER';
const BAD_MAX_PHOTOS = 6;

// Uses the Drive API service with the narrow "drive.file" permission: this script can only reach files it created itself.
function badFolderId_() {
  const props = PropertiesService.getScriptProperties(), id = props.getProperty(BAD_FOLDER_PROP);
  if (id) {
    try { if (!Drive.Files.get(id, { fields: 'id,trashed' }).trashed) return id; }
    catch (err) { if (!/not found/i.test(String(err))) throw err; }   // deleted by hand: make a new one
  }
  const made = Drive.Files.create({ name: BAD_FOLDER, mimeType: 'application/vnd.google-apps.folder' }, null, { fields: 'id' });
  props.setProperty(BAD_FOLDER_PROP, made.id);
  return made.id;
}
function authorizeDrive() { return badFolderId_(); }

function badSheet_(ss, create) {
  let sh = ss.getSheetByName(BAD_TAB);
  if (!sh) {
    if (!create) return undefined;
    sh = ss.insertSheet(BAD_TAB, ss.getNumSheets());
    sh.getRange(1, 1, 1, BAD_HEADER.length).setValues([BAD_HEADER]);
    sh.setFrozenRows(1);
    return sh;
  }
  const have = sh.getRange(1, 1, 1, BAD_HEADER.length).getValues()[0];
  for (let i = 0; i < BAD_HEADER.length; i++) if (String(have[i]) !== BAD_HEADER[i]) return null;   // someone else's tab with the same name: leave it alone
  return sh;
}

// Saves the photos first (no lock, so a slow upload never holds up a save), then adds the one row under the script lock.
function badReadAdd_(body) {
  const id = String(body.id || '');
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(id)) return { ok: false, error: 'bad-id' };
  const imgs = Array.isArray(body.images) ? body.images : [];
  if (!imgs.length) return { ok: false, error: 'no-images' };
  if (imgs.length > BAD_MAX_PHOTOS) return { ok: false, error: 'too-many-images' };
  let total = 0;
  for (let i = 0; i < imgs.length; i++) {
    const im = imgs[i] || {}, data = String(im.data || '');
    if (!/^image\/(jpeg|png|webp)$/.test(String(im.mime || '')) || !data.length || !/^[A-Za-z0-9+\/=]+$/.test(data)) return { ok: false, error: 'bad-image' };
    total += data.length;
    if (data.length > SCAN_MAX_IMAGE_B64 || total > SCAN_MAX_TOTAL_B64) return { ok: false, error: 'image-too-large' };
  }
  const clip = (v, n) => tx_(String(v === undefined || v === null ? '' : v).slice(0, n));
  const lock = LockService.getScriptLock(), files = [];
  const discard = () => files.forEach(f => { try { Drive.Files.update({ trashed: true }, f.id); } catch (err) { /* left in the folder */ } });
  let held = false;
  try {
    const folder = badFolderId_();
    imgs.forEach((im, i) => {
      const ext = im.mime === 'image/png' ? '.png' : im.mime === 'image/webp' ? '.webp' : '.jpg';
      const name = id + '-' + (i + 1) + ext;
      files.push(Drive.Files.create({ name: name, parents: [folder] }, Utilities.newBlob(Utilities.base64Decode(im.data), im.mime, name), { fields: 'id,webViewLink' }));
    });
    lock.waitLock(20000); held = true;
    const sh = badSheet_(SpreadsheetApp.getActiveSpreadsheet(), true);
    if (!sh) { discard(); return { ok: false, error: 'bad-reads tab conflict' }; }
    const last = sh.getLastRow();
    if (last > 1 && sh.getRange(2, 1, last - 1, 1).getValues().some(r => String(r[0]) === id)) { discard(); return { ok: true, dup: true }; }   // a retry of a report that already landed
    const row = [id, new Date().toISOString(), clip(body.form, 60), 'New', clip(body.fields, 500), clip(body.readAs, 3000), clip(body.shouldBe, 3000),
      clip(body.note, 1000), clip(body.reader, 20), clip(body.text, 40000), files.map(f => f.webViewLink).join('\n')];
    const range = sh.getRange(last + 1, 1, 1, row.length);
    range.setNumberFormat('@');   // kept exactly as read: "24511" must not turn into a number
    range.setValues([row]);
    SpreadsheetApp.flush();
    return { ok: true };
  } catch (err) {
    discard();
    const why = String(err);
    return { ok: false, error: /Drive is not defined/i.test(why) ? 'drive-setup' : /permission|authori[sz]|insufficient|has not been used|is disabled/i.test(why) ? 'drive-auth' : why };
  } finally {
    if (held) lock.releaseLock();
  }
}

// Newest first, at most 50. Never creates the tab.
function badReadList_(ss) {
  const sh = badSheet_(ss, false);
  if (sh === null) return { ok: false, error: 'bad-reads tab conflict' };
  const out = [];
  const last = sh ? sh.getLastRow() : 0;
  if (last > 1) {
    const from = Math.max(2, last - 49);
    sh.getRange(from, 1, last - from + 1, BAD_HEADER.length).getValues().forEach(r => {
      if (!String(r[0])) return;
      out.unshift({ id: String(r[0]), at: r[1] instanceof Date ? r[1].toISOString() : String(r[1]), form: String(r[2]), status: String(r[3]), fields: String(r[4]),
        readAs: String(r[5]), shouldBe: String(r[6]), note: String(r[7]), reader: String(r[8]), text: String(r[9]), photos: String(r[10]).split('\n').filter(Boolean) });
    });
  }
  return { ok: true, reports: out };
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  let held = false;    // true once this request holds the script lock
  let wrote = false;   // true once this request may have changed the sheet: the read cache is then cleared before the lock is let go
  try {
    let body;
    try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (parseErr) { return json({ ok: false, error: 'bad json' }); }
    if (!body || typeof body !== 'object') return json({ ok: false, error: 'bad json' });

    // Signing in is the only request that needs no token: it carries a Google sign-in, which login_ checks with Google.
    if (body.action === 'login') { lock.waitLock(20000); held = true; return json(login_(body.credential)); }

    // Everything else needs a live session token or a live guest key. An empty or missing token is refused (an unset SECRET never means "open").
    if (!authOk_(body.secret)) {
      const g = guestLookup_(body.secret);
      if (!g.ok) return json(g.expired ? { ok: false, error: 'auth', reason: 'guest-expired' } : { ok: false, error: 'auth' });
      // A guest can ONLY read. Everything else is refused with "view-only" (not "auth", so the website does not sign them out).
      // This return comes before every path that writes, edits, deletes or changes settings, so a guest key can never reach them.
      if (body.action === 'read') { recordGuestSeen_(g, body); return json(readReply_(body, g)); }
      // "guest_ping" is the guest tab saying it is still open (and finding out within a minute if the link was ended). It returns no sheet data.
      if (body.action === 'guest_ping') { recordGuestSeen_(g, body); const pr = { ok: true, exp: g.exp }; if (guestIsDemo_(g.preset)) pr.demo = true; return json(pr); }
      return json({ ok: false, error: 'view-only' });
    }

    if (body.action === 'logout') { lock.waitLock(20000); held = true; endSession_(body.secret); return json({ ok: true }); }
    // A plain read does NOT take the lock here: it is answered from a short-lived cache, and only a cache miss takes the lock (inside readAllCached_).
    if (body.action === 'read') return json(readReply_(body, null));

    // Photo scan: owner only (a guest key never gets past the block above). It touches no sheet, so it takes NO script lock
    // (a slow AI answer must never hold up a save) and does not clear the read cache.
    if (body.action === 'scan_photos') return json(scanPhotos_(body));

    // Bad reads: owner only, like the scan above. It takes the script lock itself, only for the one row it adds.
    if (body.action === 'bad_read_add') return json(badReadAdd_(body));
    if (body.action === 'bad_read_list') return json(badReadList_(SpreadsheetApp.getActiveSpreadsheet()));

    // Everything below behaves exactly as before: the script lock is taken first, then the request runs.
    lock.waitLock(20000); held = true;
    if (body.action === 'check' || body.action === 'settings_get') return json(readReply_(body, null));
    wrote = true;   // from here on the request may change the sheet, so the read cache is cleared in `finally` before the lock is released

    // Guest links: owner only (a guest key never gets past the block above).
    if (body.action === 'guest_create') return json(createGuest_(body.minutes, body.preset, body.label));
    if (body.action === 'guest_list') return json(listGuests_());
    if (body.action === 'guest_revoke') return json(revokeGuest_(body.id, body.all));

    // Edit or delete one existing row (handled before anything that could add a row)
    if (body.action === 'edit' || body.action === 'delete') {
      const ss0 = SpreadsheetApp.getActiveSpreadsheet();
      return json(body.action === 'edit' ? editRow(ss0, body) : deleteRow(ss0, body));
    }

    // Undo the latest Edit Log change (also handled before anything that could add a row)
    if (body.action === 'undo') return json(undoRow(SpreadsheetApp.getActiveSpreadsheet(), body));

    // Journal and Tasks: reads and writes the "MM Planner" tab (and its own calendar) only. Handled before anything that could add a row.
    if (body.action === 'planner_get') { wrote = false; return json(plannerGet_(SpreadsheetApp.getActiveSpreadsheet())); }
    if (body.action === 'planner_google') { wrote = false; return json(plannerGoogle_(SpreadsheetApp.getActiveSpreadsheet(), String(body.mode || 'sync'))); }
    if (body.action === 'planner_set') { wrote = false; return json(plannerSet_(SpreadsheetApp.getActiveSpreadsheet(), Array.isArray(body.items) ? body.items : [])); }

    // Save settings (themes, appearance, login record) to the "MM Settings" tab only (also handled before anything that could add a row).
    // The script lock is already held here. Newest change per setting wins; nothing else in the sheet is touched.
    if (body.action === 'settings_set') return json(writeSettings_(SpreadsheetApp.getActiveSpreadsheet(), Array.isArray(body.items) ? body.items : []));

    // Fill missing Row IDs (also handled before anything that could add a row). The script lock is already held here.
    // Same rule as the hand-run backfillRowIds: only truly empty Row ID cells on rows with real data, nothing else is written.
    if (body.action === 'backfill') {
      const counts = fillEmptyRowIds(SpreadsheetApp.getActiveSpreadsheet(), new Set());
      const total = Object.keys(counts).reduce((sum, k) => sum + counts[k], 0);
      return json({ ok: true, total: total, counts: counts });
    }

    // A trade: one Sold row and one received-device Bought row as ONE request, all or nothing (handled before the plain add path).
    // The script lock is already held here. A retry of the same id returns {ok:true, dup:true} and adds nothing.
    if (body.action === 'trade') return json(addTrade(SpreadsheetApp.getActiveSpreadsheet(), body));

    // Ignore retries of an entry that already landed
    if (seenId(body.id)) return json({ ok: true, dup: true });

    // Find the tab (ignores case and trailing spaces)
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const reqTab = String(body.tab || '').trim().toLowerCase();
    if (!ALLOWED_TABS.some(t => t.toLowerCase() === reqTab)) return json({ ok: false, error: 'tab not allowed: ' + body.tab });
    const sheet = findSheet(ss, reqTab);
    if (!sheet) return json({ ok: false, error: 'no tab: ' + body.tab });

    // Match incoming field names to column headers
    const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn() || 1).getValues()[0].map(norm);
    const inVals = body.values || {};
    const matchedCols = {}, matchedKeys = new Set();

    headers.forEach((h, idx) => {
      if (h === 'timestamp') {
        matchedCols[idx + 1] = new Date();
      } else if (h) {
        const k = Object.keys(inVals).find(key => norm(key) === h);
        if (k !== undefined) {
          matchedKeys.add(k);
          let v = inVals[k];
          if (v && typeof v === 'object' && v.$date) {
            const [y, m, d] = v.$date.split('-').map(Number);
            v = new Date(y, m - 1, d);
          }
          matchedCols[idx + 1] = v;
        }
      }
    });
    const unmatched = Object.keys(inVals).filter(k => !matchedKeys.has(k));

    // Next free row, judged only by the columns we write (formula columns are left alone)
    const cols = Object.keys(matchedCols).map(Number);
    let targetRow = 2;
    const maxRows = sheet.getMaxRows();
    if (maxRows > 1 && cols.length > 0) {
      const data = sheet.getRange(2, 1, maxRows - 1, sheet.getLastColumn()).getValues();
      for (let r = data.length - 1; r >= 0; r--) {
        if (cols.some(c => data[r][c - 1] !== '')) {
          targetRow = r + 3;
          break;
        }
      }
    }

    // Optional Row ID: only on tabs that already have a "Row ID" header, only when the request did not set it, and only when a row is really being written.
    // It joins `cols`, so the safety check below counts it and it lands in the same locked write. The next-free-row search above is unchanged.
    const ridCol = headers.indexOf('rowid') + 1;
    let rowId;
    if (ridCol > 0 && cols.length > 0) {
      const given = matchedCols[ridCol];
      if (given === undefined || given === null || String(given).trim() === '') {
        rowId = makeRowId();
        matchedCols[ridCol] = rowId;
        if (cols.indexOf(ridCol) < 0) cols.push(ridCol);
      } else {
        rowId = String(given);
      }
    }

    // Safety: never overwrite anything. Refuse if any target cell already holds a value or a formula.
    if (targetRow <= maxRows) {
      const clash = cols.some(c => { const cell = sheet.getRange(targetRow, c); return cell.getFormula() !== '' || cell.getValue() !== ''; });
      if (clash) return json({ ok: false, error: 'target row not empty' });
    }

    // Write only the cells we have values for
    if (targetRow > maxRows) sheet.insertRowsAfter(maxRows, targetRow - maxRows);
    cols.forEach(c => sheet.getRange(targetRow, c).setValue(tx_(matchedCols[c])));

    markId(body.id);
    const reply = { ok: true, row: targetRow, unmatched };
    if (rowId !== undefined) reply.rowId = rowId;
    return json(reply);
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    if (held) {
      if (wrote) readCacheBump_();
      lock.releaseLock();
    }
  }
}
