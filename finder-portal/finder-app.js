/* Finder Portal app. Runs inside a shadow root so it never touches the page around it. Loaded by finder-portal/index.html and by the dashboard's Finders tab. */
(function () {
'use strict';
const CSS = `:host{--p-bg:#0f1419;--p-card:#18202a;--p-line:#2a3542;--p-text:#e8edf2;--p-mute:#8fa0b3;--p-acc:#4da3ff;--p-ok:#3ecf8e;--p-warn:#f5b942;--p-bad:#ff6b6b;--p-r:12px}
@media (prefers-color-scheme:light){:host{--p-bg:#f4f6f9;--p-card:#fff;--p-line:#d9e0e8;--p-text:#17202a;--p-mute:#5b6b7d;--p-acc:#1a73e8;--p-ok:#188a5b;--p-warn:#a86a00;--p-bad:#c62828}}
*{box-sizing:border-box}
:host{display:block;background:var(--p-bg);color:var(--p-text);font:16px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.wrap{max-width:720px;margin:0 auto;padding:16px}
header.top{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 16px;border-bottom:1px solid var(--p-line);background:var(--p-bg)}
header.top b{font-size:17px}
.tabs{display:flex;gap:6px;margin:14px 0;flex-wrap:wrap}
.tab,.btn,.pill{border:1px solid var(--p-line);background:var(--p-card);color:var(--p-text);border-radius:999px;padding:9px 16px;font:inherit;cursor:pointer}
.tab[aria-selected=true]{background:var(--p-acc);color:#fff;border-color:var(--p-acc)}
.btn{border-radius:10px}.btn.pri{background:var(--p-acc);color:#fff;border-color:var(--p-acc)}.btn.bad{color:var(--p-bad)}.btn.ok{color:var(--p-ok)}
.btn:disabled{opacity:.5;cursor:not-allowed}
.card{background:var(--p-card);border:1px solid var(--p-line);border-radius:var(--p-r);padding:14px;margin:10px 0}
.card.click{cursor:pointer}.card.click:hover{border-color:var(--p-acc)}
label{display:block;font-size:13px;color:var(--p-mute);margin:12px 0 4px}
input,select,textarea{width:100%;background:var(--p-bg);color:var(--p-text);border:1px solid var(--p-line);border-radius:10px;padding:11px 12px;font:inherit}
input[type=checkbox],input[type=radio]{width:auto;margin-right:8px}
textarea{min-height:72px;resize:vertical}
.row{display:flex;gap:10px;flex-wrap:wrap}.row>*{flex:1 1 150px}
.st{display:inline-block;border-radius:999px;padding:2px 10px;font-size:13px;border:1px solid currentColor}
.st.Pending{color:var(--p-warn)}.st.In-negotiation{color:var(--p-acc)}.st.Accepted{color:var(--p-ok)}.st.Rejected{color:var(--p-bad)}
.mute{color:var(--p-mute);font-size:14px}.msg{padding:10px 12px;border-radius:10px;margin:10px 0;border:1px solid var(--p-line)}
.msg.err{color:var(--p-bad);border-color:var(--p-bad)}.msg.good{color:var(--p-ok);border-color:var(--p-ok)}.msg.warn{color:var(--p-warn);border-color:var(--p-warn)}
.opt{display:flex;align-items:flex-start;padding:10px;border:1px solid var(--p-line);border-radius:10px;margin:6px 0;cursor:pointer}
.opt input{margin-top:4px}
.kv{display:grid;grid-template-columns:130px 1fr;gap:4px 10px;font-size:15px}.kv dt{color:var(--p-mute)}.kv dd{margin:0;overflow-wrap:anywhere}
.note{border-left:3px solid var(--p-line);padding:6px 10px;margin:8px 0}.note.private{border-color:var(--p-warn)}.note.hid{opacity:.55}
.tl{font-size:14px;margin:4px 0;color:var(--p-mute)}
.code{font:600 22px/1.2 ui-monospace,Menlo,monospace;letter-spacing:2px;padding:10px;background:var(--p-bg);border:1px dashed var(--p-acc);border-radius:10px;display:inline-block;margin:6px 0}
h2{margin:6px 0 2px;font-size:19px}h3{margin:16px 0 4px;font-size:16px}
a{color:var(--p-acc)}
.sr{position:absolute;left:-9999px}
/* inside the dashboard: use its colours, drop the page chrome */
:host(.fp-embed){--p-bg:transparent;--p-card:var(--surface2,#18202a);--p-line:var(--line,#2a3542);--p-text:var(--ink,#e8edf2);--p-mute:var(--muted,#8fa0b3);--p-acc:var(--accent,#4da3ff);--p-ok:var(--good,#3ecf8e);--p-warn:var(--warn,#f5b942);--p-bad:var(--bad,#ff6b6b);font:inherit}
:host(.fp-embed) header.top{border-bottom:0;padding:0 0 8px;justify-content:flex-end}
:host(.fp-embed) header.top b{display:none}
:host(.fp-embed) .wrap{max-width:760px;padding:4px 0 16px}
:host(.fp-embed) .tab[aria-selected=true],:host(.fp-embed) .btn.pri{color:var(--accent-ink,#fff)}
/* calendar */
.cal{border:1px solid var(--p-line);border-radius:var(--p-r);padding:10px;margin:8px 0;background:var(--p-card)}
.cal-h{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}.cal-h b{font-size:16px}
.cal-h button{border:1px solid var(--p-line);background:transparent;color:var(--p-text);border-radius:10px;width:40px;height:36px;font:inherit;cursor:pointer}.cal-h button:disabled{opacity:.3;cursor:default}
.cal-g{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}
.cal-w{font-size:12px;color:var(--p-mute);text-align:center;padding:2px 0}
.cal-d{height:44px;border-radius:10px;border:1px solid transparent;background:transparent;color:var(--p-mute);font:inherit;opacity:.45}
.cal-d.on{opacity:1;color:var(--p-text);border-color:var(--p-acc);cursor:pointer;font-weight:600}
.cal-d.sel{background:var(--p-acc);border-color:var(--p-acc);color:#fff}
.slots{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}
.slot{border:1px solid var(--p-line);background:var(--p-card);color:var(--p-text);border-radius:999px;padding:9px 16px;font:inherit;cursor:pointer}
.slot[aria-pressed=true]{background:var(--p-acc);border-color:var(--p-acc);color:#fff}
`;
// Paste your finder script's /exec link here (finder-apps-script.gs > Deploy > Web app).
const API_URL_SETTING = 'https://script.google.com/macros/s/AKfycbxRYMLUgZ41Cdhm7ZVJ_B2jZW_D7HZNg1yxa9KU1xMM44J1P7PbKRff0m6tUtdpu5M/exec';
function apiUrl() {
  // Local testing only: http://localhost:PORT/?api=/api. On any other host the link above is the only one that is ever used.
  const q = new URLSearchParams(location.search).get('api');
  if (q && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && q.charAt(0) === '/') return q;
  return API_URL_SETTING;
}
const LISTING = [
  ['sent', 'Sent', 'You sent the link only.'],
  ['negotiated', 'Sent, but you negotiated', 'You chatted with the seller and agreed a lower price.'],
  ['delivered', 'Negotiated, and the seller will deliver', 'You negotiated and the seller will bring it to the buyer.']
];
const DEALBREAKERS = 'This listing is NOT from a shop or store, NOT heavily damaged or partial, NOT repaired, the seller is NOT asking for money up front, it is NOT a Surface Laptop with 8GB RAM, and I checked the seller\'s account history.';
const S = { draft: null, role: null, token: '', name: '', finderId: '', asFinder: '', tab: 'send', filter: 'Pending', openFind: null };

function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const k in (props || {})) {
    const v = props[k];
    if (k === 'class') e.className = v;
    else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
    else if (k === 'value') e.value = v;
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  kids.flat(9).forEach(c => { if (c == null || c === false) return; e.append(c.nodeType ? c : document.createTextNode(String(c))); });
  return e;
}
let ROOT = null;
const $ = (s, r) => (r || ROOT).querySelector(s);
const $$ = (s, r) => Array.from((r || ROOT).querySelectorAll(s));
function store(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { return null; } }
function fmt(iso) { const d = new Date(iso); return isNaN(d) ? (iso || '') : d.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }); }
function money(v) { return v === '' || v == null ? '' : '$' + v; }

// Speed: screens that only read data are remembered for 45 seconds, and any change clears them, so switching tabs is instant. Right after sign-in the usual screens are fetched quietly in the background.
const READS = ['my_finds', 'my_payouts', 'profile', 'get_find', 'admin_finds', 'admin_get_find', 'admin_payouts', 'admin_scoreboard', 'admin_avail', 'admin_finders', 'admin_alerts', 'admin_push', 'admin_rates', 'price_guide', 'admin_price_guide'];
const CACHE = new Map();
function cacheKey(action, data) { return [action, JSON.stringify(data || {}), S.token, S.asFinder].join('|'); }
async function api(action, data) {
  const reading = READS.indexOf(action) >= 0, ck = reading ? cacheKey(action, data) : '';
  if (reading) { const hit = CACHE.get(ck); if (hit && Date.now() - hit.t < 45000) return JSON.parse(hit.j); }
  const j = await apiRaw(action, data);
  if (reading && j && j.ok) CACHE.set(ck, { t: Date.now(), j: JSON.stringify(j) });
  else if (!reading && action !== 'check_dup' && action !== 'meet_slots') CACHE.clear();
  return j;
}
function prefetch() {
  const list = S.role === 'admin' && !S.asFinder ? [['admin_finds', { status: 'Pending' }], ['admin_avail'], ['admin_payouts'], ['admin_scoreboard'], ['admin_finders']] : [['my_finds'], ['my_payouts'], ['profile'], ['price_guide']];
  let i = 0; const tok = S.token;
  (function next() { if (S.token !== tok || i >= list.length) return; const [a, d] = list[i++]; api(a, d).then(() => setTimeout(next, 200), () => setTimeout(next, 200)); })();
}
async function apiRaw(action, data) {
  const body = Object.assign({ action: action }, data || {});
  if (S.token) body.token = S.token;
  if (S.role === 'admin' && S.asFinder && action.indexOf('admin_') !== 0) body.asFinder = S.asFinder;
  let j;
  try {
    const ac = new AbortController(), timer = setTimeout(() => ac.abort(), 40000);
    let r; try { r = await fetch(apiUrl(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', signal: ac.signal }); } finally { clearTimeout(timer); }
    const txt = await r.text();
    try { j = JSON.parse(txt); }
    catch (pe) { return { ok: false, error: 'not-json', message: 'The server answered, but not with data (HTTP ' + r.status + '). In Apps Script, open Deploy > Manage deployments and check it is a Web app with "Who has access: Anyone".' }; }
  } catch (e) { return { ok: false, error: 'network', message: '' + (e && e.name === 'AbortError' ? 'The server took too long to answer. Press the button to try again.' : 'Cannot reach the server (' + (e && e.message ? e.message : 'network error') + ').') + ' Check your connection and that the script link at the top of this page is the right one.' }; }
  if (j && j.error === 'auth' && S.token) { signOut(true); }
  return j;
}
function signOut(expired) {
  if (S.token && !expired) api('logout');
  S.role = null; S.token = ''; S.name = ''; S.finderId = ''; S.asFinder = ''; S.openFind = null;
  store('fp.role', null); store('fp.token', null); store('fp.name', null); store('fp.fid', null);
  render(expired ? 'Your session ended. Please sign in again.' : '');
}
function signedIn(role, j) {
  S.role = role; S.token = j.token; S.name = j.name || 'Admin'; S.finderId = j.finderId || '';
  store('fp.role', role); store('fp.token', j.token); store('fp.name', S.name); store('fp.fid', S.finderId);
  S.tab = role === 'admin' ? 'queue' : 'send'; S.openFind = null;
  render();
  setTimeout(() => { prefetch(); pump(); }, 400);
}
function msg(kind, text) { return h('div', { class: 'msg ' + kind, role: kind === 'err' ? 'alert' : 'status' }, text); }

/* ---------- signed-out screens ---------- */
function renderAuth(notice) {
  const app = $('#app'); app.textContent = '';
  let mode = 'login';
  const box = h('div');
  function draw() {
    box.textContent = '';
    const out = h('div');
    const tabs = h('div', { class: 'tabs', role: 'tablist' },
      [['login', 'Sign in'], ['invite', 'Sign up'], ['admin', 'Admin']].map(([k, t]) => h('button', { class: 'tab', role: 'tab', 'aria-selected': String(mode === k), onclick: () => { mode = k; draw(); } }, t)));
    const f = h('form', { onsubmit: e => e.preventDefault() });
    if (mode === 'login') {
      f.append(h('label', { for: 'fid' }, 'Finder ID or username'), h('input', { id: 'fid', autocomplete: 'username', autocapitalize: 'none', required: true }),
        h('label', { for: 'pw' }, 'Password'), h('input', { id: 'pw', type: 'password', autocomplete: 'current-password', required: true }));
    } else if (mode === 'invite') {
      f.append(h('p', { class: 'mute' }, 'Enter the Finder ID and invite code you were given, pick a username and a password. Your username is the name you can use to sign in.'),
        h('label', { for: 'fid' }, 'Finder ID'), h('input', { id: 'fid', autocapitalize: 'characters', required: true }),
        h('label', { for: 'inv' }, 'Invite code'), h('input', { id: 'inv', autocapitalize: 'characters', autocomplete: 'off', required: true }),
        h('label', { for: 'un' }, 'Pick a username (optional, 3 to 20 letters or numbers)'), h('input', { id: 'un', autocomplete: 'off', autocapitalize: 'none', maxlength: '20' }),
        h('label', { for: 'pw' }, 'Choose a password (8+ characters)'), h('input', { id: 'pw', type: 'password', autocomplete: 'new-password', required: true }),
        h('label', { for: 'em' }, 'Email for alerts (optional)'), h('input', { id: 'em', type: 'email', autocomplete: 'email' }),
        h('label', { class: 'opt' }, h('input', { type: 'checkbox', id: 'cons' }), h('span', null, 'I agree to the finder terms. If I am under 18, a parent or guardian has okayed this.')));
    } else {
      f.append(h('label', { for: 'pw' }, 'Admin password'), h('input', { id: 'pw', type: 'password', autocomplete: 'current-password', required: true }));
    }
    const btn = h('button', { class: 'btn pri', type: 'submit' }, mode === 'invite' ? 'Sign up' : 'Sign in');
    f.append(h('div', { style: 'margin-top:14px' }, btn));
    f.addEventListener('submit', async () => {
      btn.disabled = true; out.textContent = '';
      let j;
      const v = id => ($('#' + id, f) || { value: '' }).value;
      if (mode === 'login') j = await api('login', { finderId: v('fid').trim(), password: v('pw') });
      else if (mode === 'invite') j = await api('activate', { finderId: v('fid').trim(), inviteCode: v('inv').trim(), password: v('pw'), email: v('em').trim(), username: v('un').trim(), consent: $('#cons', f).checked, consentNote: 'Checked the consent box at sign-up' });
      else j = await api('admin_login', { password: v('pw') });
      btn.disabled = false;
      if (j.ok) return signedIn(mode === 'admin' ? 'admin' : 'finder', j);
      out.append(msg('err', j.message || 'Could not sign in.'));
    });
    box.append(tabs, f, out);
  }
  draw();
  app.append(h('h2', null, 'Welcome'), h('p', { class: 'mute' }, 'Send resale leads and see where each one stands.'));
  if (notice) app.append(msg('warn', notice));
  app.append(box);
}

/* ---------- shared pieces ---------- */
// What YOU see for a finder: the real name you chose, plus the username they picked.
function nm(name, username) { return name + (username ? ' (@' + username + ')' : ''); }
function pill(s) { return h('span', { class: 'st ' + String(s).replace(/\s+/g, '-') }, s); }
function kv(pairs) {
  const dl = h('dl', { class: 'kv' });
  pairs.forEach(([k, v]) => { if (v !== '' && v != null) dl.append(h('dt', null, k), h('dd', null, v)); });
  return dl;
}
function title(f) { return f['Model'] || ('Link from ' + (f['Source Site'] || 'site')); }
function findFields(f) {
  const L = [['Status', pill(f['Status'])], ['Type', f['Listing Type']], ['Device', f['Device Type']], ['Model', f['Model']], ['Asking', money(f['Asking Price'])], ['Reduced to', money(f['Purchase Price'])],
    ['Listing', f['Listing URL'] ? h('a', { href: f['Listing URL'], target: '_blank', rel: 'noopener noreferrer' }, f['Source Site'] || 'Open link') : '']];
  ['Color', 'Condition', 'Storage (GB)', 'Original Box', 'Case', 'Charger', 'Screen Condition', 'RAM', 'CPU (and specs)', 'GPU 1 (and specs)', 'GPU 2 (and specs)', 'Storage (SSD, HDD or NVME)', 'Screen Size, Hertz',
    'Specs', 'Connection Type', 'Included Accessories'].forEach(k => L.push([k, f[k]]));
  L.push(['Quick note', f['Quick Note']], ['Meetup time', fmtMeet(f['Meetup At'])], ['Bought from', f['Bought From']], ['Seller phone / email', f['Phone Number / Email']], ['Meetup place / address', f['Meetup Location / Address']], ['Far away', f['Over 45 Min Flag'] === 'yes' ? 'Yes - more than 45 minutes from the usual spot, higher chance of rejection' : ''], ['Drive time (admin)', f['Travel Minutes'] ? f['Travel Minutes'] + ' min each way' : ''],
    ['Reason', f['Rejection Reason']], ['Bought', f['Purchased'] === 'yes' ? 'Yes, ' + f['Purchase Date'] : ''], ['Pay earned', f['Purchased'] === 'yes' ? money(f['Pay Amount']) : ''],
    ['Paid', f['Purchased'] === 'yes' ? (f['Paid At'] ? fmt(f['Paid At']) : 'Not yet') : ''], ['You paid (admin)', f['Final Buy Price'] ? money(f['Final Buy Price']) : ''],
    ['Pay tier (admin)', f['Pay Tier'] ? f['Pay Tier'] + (f['Pay Override CAD'] ? ' - overridden' : '') : ''], ['Sent', fmt(f['Submitted At'])]);
  return kv(L);
}
function noteThread(findId, notes, admin, reload) {
  const wrap = h('div');
  notes.forEach(n => {
    const live = !n.hidden;
    const box = h('div', { class: 'note' + (n.visibility === 'private' ? ' private' : '') + (n.hidden ? ' hid' : '') },
      h('div', { class: 'mute' }, (n.role === 'admin' ? 'Admin' : 'Finder') + ' - ' + fmt(n.at) + (n.visibility === 'private' ? ' - PRIVATE' : '') + (n.hidden ? ' - older version' : '') + (n.supersedes ? ' - edited' : '')),
      h('div', null, n.text));
    const mine = (admin && n.role === 'admin' && S.role === 'admin' && !S.asFinder) || (!admin && n.role === 'finder');
    if (live && mine) box.append(h('button', { class: 'btn', style: 'margin-top:6px', onclick: e => {
      const eb = e.target, ta2 = h('textarea', { maxlength: '1000', 'aria-label': 'Edit note' }), er = h('div');
      ta2.value = n.text; eb.style.display = 'none';
      box.append(h('div', { class: 'mute', style: 'margin-top:6px' }, 'The old text is kept in the history.'), ta2,
        h('div', { class: 'row', style: 'margin-top:6px' },
          h('button', { class: 'btn pri', type: 'button', onclick: async () => { if (!ta2.value.trim()) return; const j = await api(admin ? 'admin_edit_note' : 'edit_note', { noteId: n.id, text: ta2.value }); if (j.ok) reload(); else { er.textContent = ''; er.append(msg('err', j.message || 'Could not edit.')); } } }, 'Save edit'),
          h('button', { class: 'btn', type: 'button', onclick: () => reload() }, 'Cancel')), er);
    } }, 'Edit'));
    wrap.append(box);
  });
  const ta = h('textarea', { maxlength: '1000', 'aria-label': 'New note', placeholder: 'Add a note' });
  const vis = admin ? h('select', { 'aria-label': 'Who can see this note' }, h('option', { value: 'shared' }, 'Shared with the finder'), h('option', { value: 'private' }, 'Private (only me)')) : null;
  const err = h('div');
  wrap.append(h('label', null, 'Add a note'), ta);
  if (vis) wrap.append(vis);
  wrap.append(err, h('button', { class: 'btn pri', style: 'margin-top:8px', onclick: async e => {
    if (!ta.value.trim()) return;
    e.target.disabled = true;
    const j = await api(admin ? 'admin_add_note' : 'add_note', { findId: findId, text: ta.value, visibility: vis ? vis.value : 'shared' });
    e.target.disabled = false;
    if (j.ok) reload(); else { err.textContent = ''; err.append(msg('err', j.message || 'Could not save note.')); }
  } }, 'Save note'));
  return wrap;
}
function timeline(hist, admin) {
  const w = h('div');
  hist.forEach(x => {
    const what = x.action.replace(/_/g, ' ') + (x.from || x.to ? ': ' + [x.from, x.to].filter(Boolean).join(' > ') : '') + (x.reason ? ' (' + x.reason + ')' : '');
    w.append(h('div', { class: 'tl' }, fmt(x.at) + ' - ' + (x.actor === 'admin' ? 'Admin' : 'Finder') + (admin && x.actingAs ? ' (acting as ' + x.actingAs + ')' : '') + ' - ' + what));
  });
  return w;
}


/* ---------- date helpers ---------- */
const MEET_RE = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})$/;
function fmtT(t) { const [h, m] = t.split(':').map(Number); return ((h + 11) % 12 + 1) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' AM' : ' PM'); }
function fmtD(d) { return new Date(d + 'T12:00:00').toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }); }
function fmtMeet(v) { const m = MEET_RE.exec(v || ''); return m ? fmtD(m[1]) + ', ' + fmtT(m[2]) : (v || ''); }

/* ---------- money helpers ---------- */
function csvCell(v) {
  let t = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;                  // a spreadsheet must never run a cell as a formula
  return '"' + t.replace(/"/g, '""') + '"';
}
function downloadCsv(name, header, rows) {
  const text = [header].concat(rows).map(r => r.map(csvCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv' }));
  const a = h('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const cad = n => '$' + (Math.round((+n || 0) * 100) / 100).toFixed(2).replace(/\.00$/, '');
function totalsBar(t) { return h('div', { class: 'row' }, h('div', { class: 'card' }, h('div', { class: 'mute' }, 'Earned'), h('b', null, cad(t.earned))), h('div', { class: 'card' }, h('div', { class: 'mute' }, 'Paid'), h('b', null, cad(t.paid))), h('div', { class: 'card' }, h('div', { class: 'mute' }, 'Owed to you'), h('b', null, cad(t.owing)))); }
function payList(items, onOpen) {
  const w = h('div');
  if (!items.length) w.append(h('p', { class: 'mute' }, 'Nothing earned yet. You earn pay when the deal goes through.'));
  items.forEach(x => w.append(h('div', { class: 'card' + (onOpen ? ' click' : ''), onclick: onOpen ? () => onOpen(x) : null },
    h('div', { class: 'row', style: 'justify-content:space-between' }, h('b', null, x.title), h('b', null, cad(x.amount))),
    h('div', { class: 'mute' }, x.type + ' - bought ' + x.date + ' - ' + (x.paidAt ? 'paid ' + fmt(x.paidAt) : 'not paid yet')))));
  return w;
}
function exportPay(name, items, withFinder) {
  downloadCsv(name, (withFinder ? ['Finder'] : []).concat(['Date bought', 'Item', 'Listing type', 'Pay (CAD)', 'Paid on']),
    items.map(x => (withFinder ? [x.finderName] : []).concat([x.date, x.title, x.type, x.amount, x.paidAt ? x.paidAt.slice(0, 10) : ''])));
}
async function earnings(box) {
  box.textContent = 'Loading...';
  const j = await api('my_payouts');
  box.textContent = '';
  if (!j.ok) { box.append(msg('err', 'Could not load.')); return; }
  const s = j.stats;
  box.append(totalsBar(j.totals), h('div', { class: 'card' }, h('h3', null, 'Your numbers'), h('div', { class: 'mute' }, s.sent + ' sent - ' + s.accepted + ' accepted - ' + s.rejected + ' rejected - ' + s.pending + ' waiting - ' + s.bought + ' bought')),
    h('div', { class: 'row', style: 'justify-content:space-between;align-items:center' }, h('h3', null, 'Payout history'), h('button', { class: 'btn', onclick: () => exportPay('my-payouts.csv', j.items, false) }, 'Export CSV')),
    payList(j.items, x => { S.openFind = x.findId; render(); }));
}
async function payouts(box) {
  box.textContent = 'Loading...';
  const [j, r] = await Promise.all([api('admin_payouts'), api('admin_rates')]);
  box.textContent = '';
  if (!j.ok || !r.ok) { box.append(msg('err', 'Could not load.')); return; }
  const rateCard = h('div', { class: 'card' }, h('h3', null, 'Pay rates (CAD)'), h('div', { class: 'mute' }, 'A new rate applies to purchases from now on. Pay already earned never changes.'));
  Object.keys(r.current).forEach(k => {
    const inp = h('input', { id: 'rate_' + k, inputmode: 'decimal', value: String(r.current[k]), 'aria-label': r.labels[k] });
    const note = h('span', { class: 'mute' });
    rateCard.append(h('label', { for: 'rate_' + k }, r.labels[k]), h('div', { class: 'row' }, inp, h('button', { class: 'btn', onclick: async () => {
      const x = await api('admin_set_rate', { tier: k, amount: inp.value }); note.textContent = x.ok ? (x.unchanged ? 'No change.' : 'Saved.') : (x.message || 'Could not save.'); if (x.ok && !x.unchanged) setTimeout(() => render(), 600);
    } }, 'Save'), note));
  });
  box.append(rateCard);
  const all = [].concat(...j.finders.map(f => f.items));
  box.append(h('div', { class: 'row', style: 'justify-content:space-between;align-items:center' }, h('h3', null, 'By finder'), h('button', { class: 'btn', onclick: () => exportPay('all-payouts.csv', all, true) }, 'Export everything (CSV)')));
  j.finders.forEach(f => {
    const owing = f.items.filter(x => !x.paidAt);
    const msgBox = h('div');
    box.append(h('div', { class: 'card' }, h('div', { class: 'row', style: 'justify-content:space-between' }, h('b', null, nm(f.name, f.username) + ' (' + f.finderId + ')'), h('span', { class: owing.length ? '' : 'mute' }, 'Owed ' + cad(f.totals.owing))),
      h('div', { class: 'mute' }, 'Earned ' + cad(f.totals.earned) + ' - paid ' + cad(f.totals.paid) + ' - ' + f.stats.bought + ' bought'),
      h('div', { class: 'row', style: 'margin-top:8px' },
        owing.length ? sureBtn('Mark all owing as paid', 'Tap again: pay ' + cad(f.totals.owing) + ' (' + owing.length + ')', 'ok', async () => {
          const x = await api('admin_mark_paid', { findIds: owing.map(o => o.findId) }); if (x.ok) render(); else msgBox.append(msg('err', x.message || 'Failed.'));
        }) : null,
        f.items.length ? h('button', { class: 'btn', onclick: () => exportPay(f.name.replace(/[^\w-]+/g, '_') + '-payouts.csv', f.items, true) }, 'Export CSV') : null), msgBox,
      f.items.length ? payList(f.items, x => { S.openFind = x.findId; render(); }) : null));
  });
}
async function schedule(box) {
  box.textContent = 'Loading...';
  const j = await api('admin_avail');
  box.textContent = '';
  if (!j.ok) { box.append(msg('err', 'Could not load.')); return; }
  box.append(h('h3', null, 'Upcoming meetups'));
  if (!j.meetups.length) box.append(h('p', { class: 'mute' }, 'No meetups booked yet.'));
  j.meetups.forEach(m => box.append(h('div', { class: 'card click', tabindex: '0', role: 'button', onclick: () => { S.openFind = m.findId; render(); } },
    h('div', { class: 'row', style: 'justify-content:space-between' }, h('b', null, fmtMeet(m.at)), pill(m.status)),
    h('div', null, m.title + ' - ' + m.who), h('div', { class: 'mute' }, m.place + (m.travel ? ' - ' + m.travel + ' min drive' : '') + (m.far ? ' - FAR AWAY' : '')))));
  // rules
  const err = h('div');
  const rulesCard = h('div', { class: 'card' }, h('h3', null, 'When you are busy'), h('div', { class: 'mute' }, 'Finders can only pick times outside these. Weekends are free unless you block them.'));
  const dn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  j.rules.forEach(r => {
    const what = r.kind === 'weekly' ? r.days.split(',').map(d => dn[+d]).join(', ') + ' ' + r.start + '-' + r.end + (r.open ? ' (free: ' + r.open + ')' : '') : fmtD(r.date) + (r.start ? ' ' + r.start + '-' + r.end : ' all day');
    rulesCard.append(h('div', { class: 'row', style: 'justify-content:space-between;align-items:center;margin-top:8px' }, h('span', null, (r.label ? r.label + ': ' : '') + what),
      h('button', { class: 'btn bad', onclick: async () => { const x = await api('admin_remove_rule', { ruleId: r.id }); if (x.ok) render(); else { err.textContent = ''; err.append(msg('err', x.message || 'Failed.')); } } }, 'Remove')));
  });
  const kind = h('select', { id: 'rk', 'aria-label': 'Kind' }, h('option', { value: 'weekly' }, 'Every week'), h('option', { value: 'block' }, 'One date'));
  const days = h('div', { class: 'row', id: 'rdays' }, ...dn.map((d, i) => h('label', { class: 'opt', style: 'flex:0 0 auto;margin:2px' }, h('input', { type: 'checkbox', value: String(i), checked: i >= 1 && i <= 5 }), h('span', null, d))));
  const date = h('input', { id: 'rdate', type: 'date', 'aria-label': 'Date' }), st = h('input', { id: 'rs', type: 'time', 'aria-label': 'From' }), en = h('input', { id: 're', type: 'time', 'aria-label': 'To' });
  const open = h('input', { id: 'ro', maxlength: '100', placeholder: 'Free windows, e.g. 11:00-12:00 (optional)' }), lab = h('input', { id: 'rl', maxlength: '40', placeholder: 'Label (optional)' });
  const weeklyOnly = h('div', null, days, open), dateOnly = h('div', null, date);
  const sync = () => { weeklyOnly.style.display = kind.value === 'weekly' ? '' : 'none'; dateOnly.style.display = kind.value === 'block' ? '' : 'none'; };
  kind.addEventListener('change', sync); sync();
  rulesCard.append(h('h3', null, 'Add a busy time'), kind, weeklyOnly, dateOnly, h('div', { class: 'row' }, h('div', null, h('label', { for: 'rs' }, 'From'), st), h('div', null, h('label', { for: 're' }, 'To (leave both empty to block the whole date)'), en)), lab,
    h('div', { style: 'margin-top:10px' }, h('button', { class: 'btn pri', onclick: async () => {
      const x = await api('admin_add_rule', { kind: kind.value, days: $$('input[type=checkbox]:checked', days).map(c => c.value), date: date.value, start: st.value, end: en.value, open: open.value, label: lab.value });
      if (x.ok) render(); else { err.textContent = ''; err.append(msg('err', x.message || 'Could not add.')); }
    } }, 'Add')), err);
  box.append(rulesCard);
  // settings
  const S0 = j.settings, ser = h('div');
  const fields = [['home_address', 'Home address (where you drive from)'], ['flag_origin', 'Flag distance is measured from'], ['flag_minutes', 'Flag meetups farther than (minutes)'], ['pickup_minutes', 'Time at each meetup (minutes)'],
    ['buffer_minutes', 'Buffer between meetups (minutes)'], ['day_start', 'Earliest meetup (HH:MM)'], ['day_end', 'Latest finish (HH:MM)'], ['lookahead_days', 'How many days ahead finders can book'], ['min_notice_hours', 'Minimum notice (hours)']];
  const inputs = {};
  const card = h('div', { class: 'card' }, h('h3', null, 'Settings'));
  fields.forEach(([k, l]) => { inputs[k] = h('input', { id: 'set_' + k, value: S0[k], maxlength: '200' }); card.append(h('label', { for: 'set_' + k }, l), inputs[k]); });
  card.append(h('div', { style: 'margin-top:10px' }, h('button', { class: 'btn pri', onclick: async () => {
    const o = {}; fields.forEach(([k]) => { o[k] = inputs[k].value; });
    const x = await api('admin_set_avail', { settings: o }); ser.textContent = ''; ser.append(x.ok ? msg('good', 'Saved.') : msg('err', x.message || 'Could not save.'));
  } }, 'Save settings')), ser);
  box.append(card);
  const al = await api('admin_alerts');
  if (al.ok) {
    const A = al.settings, ae = h('div');
    const em = h('input', { id: 'al_email', type: 'email', value: (A.alert_email || '').trim(), placeholder: 'you@gmail.com (empty = no emails)', maxlength: '120' });
    const pu = h('input', { id: 'al_url', value: (A.portal_url || '').trim(), placeholder: 'https://... (optional, added to the emails)', maxlength: '200' });
    const ex = h('input', { id: 'al_exp', inputmode: 'numeric', value: A.expire_days, maxlength: '3' });
    const rm = h('input', { id: 'al_rem', inputmode: 'numeric', value: A.reminder_hours, maxlength: '3' });
    const cs = h('input', { type: 'checkbox', id: 'al_cal', checked: A.calendar_sync === 'yes' });
    const ph = await api('admin_push'), pushBox = h('div');
    const drawPush = p => { pushBox.textContent = ''; pushBox.append(p.on ? h('div', null, pushSteps(p.topic, 'admin_push_test'), h('button', { class: 'btn bad', type: 'button', onclick: async () => drawPush(await api('admin_push', { enable: false })) }, 'Turn off phone alerts')) : h('button', { class: 'btn', type: 'button', onclick: async () => drawPush(await api('admin_push', { enable: true })) }, 'Turn on phone alerts')); };
    if (ph.ok) drawPush(ph);
    box.append(h('div', { class: 'card' }, h('h3', null, 'Alerts, expiry and calendar'),
      h('div', { class: 'mute' }, 'Emails go to you only. Needs the hourly timer turned on once in Apps Script (installTimer).'),
      h('label', { for: 'al_email' }, 'Email me about new leads and upcoming meetups (optional)'), em,
      h('label', { for: 'al_url' }, 'Portal link to put in the emails (optional)'), pu,
      h('label', { for: 'al_exp' }, 'Reject Pending leads nobody answered after this many days (0 = never)'), ex,
      h('label', { for: 'al_rem' }, 'Email me this many hours before an accepted meetup (0 = never)'), rm,
      h('label', { class: 'opt', style: 'margin-top:12px' }, cs, h('span', null, 'Put accepted meetups on my Google Calendar')),
      h('div', { style: 'margin-top:10px' }, h('button', { class: 'btn pri', onclick: async () => {
        const x = await api('admin_set_alerts', { settings: { alert_email: em.value, portal_url: pu.value, expire_days: ex.value, reminder_hours: rm.value, calendar_sync: cs.checked ? 'yes' : 'no', alerts: em.value.trim() ? 'yes' : 'no' } });
        ae.textContent = ''; ae.append(x.ok ? msg('good', 'Saved.') : msg('err', x.message || 'Could not save.'));
      } }, 'Save')), ae), h('div', { class: 'card' }, h('h3', null, 'Phone alerts for you'), h('div', { class: 'mute' }, 'A short alert on your phone for new leads and upcoming meetups.'), pushBox));
  }
}

async function scoreboard(box) {
  box.textContent = 'Loading...';
  const j = await api('admin_scoreboard');
  box.textContent = '';
  if (!j.ok) { box.append(msg('err', 'Could not load.')); return; }
  if (!j.board.length) box.append(h('p', { class: 'mute' }, 'No finders yet.'));
  j.board.forEach((x, i) => box.append(h('div', { class: 'card' }, h('div', { class: 'row', style: 'justify-content:space-between' }, h('b', null, (i + 1) + '. ' + nm(x.name, x.username)), h('span', null, x.bought + ' bought')),
    h('div', { class: 'mute' }, x.sent + ' sent - ' + x.accepted + ' accepted - ' + x.rejected + ' rejected - accept rate ' + x.acceptRate + '% - earned ' + cad(x.earned) + ' - owed ' + cad(x.owing)))));
}
function checklistPanel(j, reload, items, outcomes) {
  const f = j.find; if (f['Status'] !== 'Accepted' || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(f['Meetup At'] || '')) return null;
  const done = (f['Meetup Checklist'] || '').split('|').filter(Boolean), err = h('div');
  let outcome = f['Meetup Outcome'] || '';
  const save = async () => { const x = await api('admin_checklist', { findId: f['Find ID'], items: $$('input[type=checkbox]:checked', box).map(c => c.value), outcome: outcome }); err.textContent = ''; if (!x.ok) err.append(msg('err', x.message || 'Could not save.')); };
  const outs = h('div', { class: 'slots', role: 'group', 'aria-label': 'Outcome' });
  const drawOuts = () => { outs.textContent = ''; outcomes.forEach(o => outs.append(h('button', { type: 'button', class: 'slot', 'aria-pressed': String(outcome === o), onclick: () => { outcome = outcome === o ? '' : o; drawOuts(); save(); } }, o))); };
  const box = h('div', { class: 'card' }, h('h3', null, 'Meetup checklist'), h('div', { class: 'mute' }, fmtMeet(f['Meetup At']) + ' - ' + (f['Meetup Location / Address'] || '')),
    ...items.map(t => h('label', { class: 'opt' }, h('input', { type: 'checkbox', value: t, checked: done.indexOf(t) >= 0, onchange: save }), h('span', null, t))), h('h3', null, 'How did it go?'), outs, err);
  drawOuts(); return box;
}
function boughtPanel(j, reload) {
  const f = j.find, err = h('div');
  if (f['Status'] !== 'Accepted') return null;
  if (f['Purchased'] === 'yes') {
    return h('div', { class: 'card' }, h('h3', null, 'Bought and pay'), h('div', null, 'Pay earned: ' + cad(f['Pay Amount']) + ' - ' + (f['Paid At'] ? 'paid ' + fmt(f['Paid At']) : 'not paid yet')),
      h('div', { class: 'row', style: 'margin-top:8px' },
        f['Paid At'] ? sureBtn('Undo paid', 'Tap again to undo the payment', '', async () => { const x = await api('admin_unpaid', { findId: f['Find ID'], reason: '' }); if (x.ok) reload(); else { err.textContent = ''; err.append(msg('err', x.message || 'Failed.')); } })
          : h('button', { class: 'btn ok', onclick: async () => { const x = await api('admin_mark_paid', { findId: f['Find ID'] }); if (x.ok) reload(); else { err.textContent = ''; err.append(msg('err', x.message || 'Failed.')); } } }, 'Mark paid'),
        !f['Paid At'] ? sureBtn('Undo bought', 'Tap again to undo the purchase', 'bad', async () => { const x = await api('admin_unpurchase', { findId: f['Find ID'], reason: '' }); if (x.ok) reload(); else { err.textContent = ''; err.append(msg('err', x.message || 'Failed.')); } }) : null), err);
  }
  const fp = h('input', { id: 'fp', inputmode: 'decimal', placeholder: 'Optional' }), dt = h('input', { id: 'bd', type: 'date', value: today() }), ov = h('input', { id: 'ov', inputmode: 'decimal', placeholder: 'Leave empty for the standard pay' }), rs = h('input', { id: 'rs', maxlength: '300', placeholder: 'Optional' });
  return h('div', { class: 'card' }, h('h3', null, 'Bought this one?'), h('div', { class: 'mute' }, 'Pay is only earned when you actually buy. It is set from the listing type and kept even if rates change later.'),
    h('label', { for: 'fp' }, 'Price you paid ($)'), fp, h('label', { for: 'bd' }, 'Date bought'), dt, h('label', { for: 'ov' }, 'Pay override ($)'), ov, h('label', { for: 'rs' }, 'Override reason'), rs,
    h('div', { style: 'margin-top:10px' }, h('button', { class: 'btn pri', onclick: async e => {
      e.target.disabled = true; const x = await api('admin_mark_purchased', { findId: f['Find ID'], finalPrice: fp.value, date: dt.value, overrideAmount: ov.value, reason: rs.value }); e.target.disabled = false;
      if (x.ok) reload(); else { err.textContent = ''; err.append(msg('err', x.message || 'Failed.')); }
    } }, 'Mark as bought')), err);
}

/* ---------- finder screens ---------- */
const CONDS = ['', 'New', 'Used - Like New', 'Used - Good', 'Used - Fair', 'Used - Bad', 'Unusable-Parts'];
const YN = ['', 'Yes', 'No'];
const TYPE_FIELDS = {
  'Phone': [['storageGb', 'Storage (GB)'], ['originalBox', 'Original Box', YN], ['caseIncl', 'Case', YN], ['charger', 'Charger', YN], ['screenCondition', 'Screen Condition']],
  'PC / Laptop': [['ram', 'RAM'], ['cpu', 'CPU (and specs)'], ['gpu1', 'GPU 1 (and specs)'], ['gpu2', 'GPU 2 (and specs)'], ['storageType', 'Storage (SSD, HDD or NVME)'], ['screenSize', 'Screen Size, Hertz'], ['charger', 'Original Charger', YN]],
  'Accessory': [['specs', 'Specs'], ['connectionType', 'Connection Type'], ['includedAccessories', 'Included Accessories']]
};
/* outbox: a lead you press Send on goes into a queue on this device and is sent in the background, so you can start the next one at once. Anything that cannot be sent is kept, with the reason, under Drafts. */
function who() { return S.asFinder || S.finderId || 'me'; }
function lsGet(k, d) { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
function lsSet(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
const outKey = () => 'fp.outbox.' + who(), recentKey = () => 'fp.recent.' + who(), curKey = () => 'fp.cur.' + who();
const OUT = { run: false, sent: 0, fixed: 0, note: '' };
function drawOutbox() {
  const el = $('#outbox'); if (!el) return;
  const left = lsGet(outKey(), []).length;
  el.textContent = '';
  const bits = [];
  if (left) bits.push(msg('warn', 'Sending ' + left + ' lead' + (left === 1 ? '' : 's') + ' in the background. You can keep going.'));
  if (OUT.sent && !left) bits.push(msg('good', OUT.sent + ' lead' + (OUT.sent === 1 ? '' : 's') + ' sent.'));
  if (OUT.fixed) bits.push(h('div', { class: 'msg err' }, OUT.fixed + ' lead' + (OUT.fixed === 1 ? ' needs' : 's need') + ' fixing. ', h('button', { class: 'btn', type: 'button', onclick: () => { OUT.fixed = 0; S.tab = 'drafts'; S.openFind = null; render(); } }, 'Open Drafts')));
  bits.forEach(b => el.append(b));
}
function enqueue(item) { const a = lsGet(outKey(), []); a.push(item); lsSet(outKey(), a); drawOutbox(); pump(); }
function rememberRecent(snap) {
  const v = snap.vals || {}; const key = String(v.model || v.qn || '').trim().toLowerCase(); if (!key) return;
  const all = lsGet(recentKey(), []).filter(x => String((x.vals || {}).model || '').trim().toLowerCase() !== key);
  all.unshift({ type: snap.type, dev: snap.dev, vals: Object.assign({}, v, { url: '' }) });
  lsSet(recentKey(), all.slice(0, 25));
}
async function pump() {
  if (OUT.run || !S.token) return;
  OUT.run = true;
  try {
    for (;;) {
      const a = lsGet(outKey(), []), it = a[0];
      if (!it || !S.token) break;
      const j = await api('submit', it.body);
      const rest = () => lsGet(outKey(), []).filter(x => x.id !== it.id);
      if (j && j.ok) { lsSet(outKey(), rest()); OUT.sent++; rememberRecent(it.snap); drawOutbox(); continue; }
      if (j && (j.error === 'network' || j.error === 'not-json')) {
        it.tries = (it.tries || 0) + 1; it.maybeSent = true;
        if (it.tries < 4) { lsSet(outKey(), [it].concat(rest())); drawOutbox(); await new Promise(r => setTimeout(r, 2500 * it.tries)); continue; }
      }
      if (j && j.error === 'auth') break;                                              // signed out: the queue waits for the next sign-in
      if (it.maybeSent && j && /already submitted/i.test(j.message || '')) { lsSet(outKey(), rest()); OUT.sent++; drawOutbox(); continue; }   // the earlier try got through after all
      const d = Object.assign({}, it.snap, { id: it.id, savedAt: new Date().toISOString(), err: (j && j.message) || 'Could not send.' });
      saveDrafts([d].concat(loadDrafts().filter(x => x.id !== it.id))); lsSet(outKey(), rest()); OUT.fixed++; drawOutbox();
    }
  } finally { OUT.run = false; drawOutbox(); }
}

/* drafts: kept on this device only (nothing is sent until the lead is submitted) */
function draftKey() { return 'fp.drafts.' + (S.asFinder || S.finderId || 'me'); }
function loadDrafts() { try { const a = JSON.parse(localStorage.getItem(draftKey()) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function saveDrafts(a) { try { localStorage.setItem(draftKey(), JSON.stringify(a.slice(0, 30))); return true; } catch (e) { return false; } }
function draftsScreen(box) {
  const list = loadDrafts();
  box.append(h('h2', null, 'Drafts'), h('p', { class: 'mute' }, 'Saved on this phone or computer only. Open one to finish it.'));
  if (!list.length) { box.append(h('div', { class: 'card mute' }, 'No drafts yet. On "Send a lead", press Save draft to keep one for later.')); return; }
  list.forEach(d => {
    const v = d.vals || {};
    const title = v.model || v.qn || (v.url ? v.url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 50) : 'Untitled draft');
    const del = h('button', { class: 'btn bad', type: 'button', onclick: () => { if (del.dataset.sure !== '1') { del.dataset.sure = '1'; del.textContent = 'Really delete?'; return; } saveDrafts(loadDrafts().filter(x => x.id !== d.id)); render(); } }, 'Delete');
    box.append(h('div', { class: 'card' }, h('b', null, title), h('div', { class: 'mute' }, 'Saved ' + fmt(d.savedAt)), d.err ? msg('err', d.err) : null,
      h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { class: 'btn pri', type: 'button', onclick: () => { S.draft = d; S.tab = 'send'; render(); } }, 'Continue'), del)));
  });
}
function sendForm() {
  const box = h('div');
  const st = { type: 'sent', dev: '' };
  const draft = S.draft; S.draft = null;
  let curId = draft ? draft.id : null, wantPick = null;
  const out = h('div');
  const dupBox = h('div');
  const url = h('input', { id: 'url', type: 'url', inputmode: 'url', placeholder: 'https://...', autocomplete: 'off', required: true });
  let dupState = null;
  async function checkDup() {
    dupBox.textContent = ''; dupState = null;
    if (!url.value.trim()) return;
    const j = await api('check_dup', { url: url.value.trim() });
    if (!j.ok) { dupBox.append(msg('err', j.message)); return; }
    dupState = j.duplicate;
    dupBox.append(j.duplicate ? msg('err', 'Already submitted.') : msg('good', 'Not submitted yet (' + j.site + ').'));
  }
  url.addEventListener('change', checkDup);
  const f = (id, label, props) => h('div', null, h('label', { for: id }, label), h('input', Object.assign({ id: id, maxlength: '300' }, props || {})));
  const sel = (id, label, opts) => h('div', null, h('label', { for: id }, label), h('select', { id: id }, ...opts.map(o => h('option', { value: o }, o || 'Choose...'))));
  const typeBox = h('div', { role: 'radiogroup', 'aria-label': 'Listing type' });
  const extra = h('div');
  const slotBox = h('div');
  let slotData = null, pick = { d: '', t: '' };
  let seq = 0;
  async function checkTimes() {
    const my = ++seq;
    slotBox.textContent = ''; slotData = null; pick = { d: '', t: '' };
    const loc = ($('#ml', extra) || {}).value || '';
    if (!loc.trim()) { slotBox.append(msg('err', 'Enter the meetup location or address first.')); return; }
    slotBox.append(h('p', { class: 'mute' }, 'Checking the drive and the open times... (up to about 10 seconds)'));
    const j = await api('meet_slots', { location: loc.trim() });
    if (my !== seq) return;
    slotBox.textContent = '';
    if (!j.ok) { slotBox.append(msg('err', j.message || 'Could not check the times.')); return; }
    slotData = j;
    slotBox.append(h('p', { class: 'mute' }, 'About ' + j.travel.minutes + ' min drive' + (j.travel.estimated ? ' (estimated, including rush hour)' : '') + '. Pick one of the open times:'));
    if (j.far && j.far.known && j.far.over) slotBox.append(msg('warn', 'This is about ' + j.far.minutes + ' minutes from the usual spot. Meetups more than ' + j.far.limit + ' minutes away have a higher chance of being rejected.'));
    const dates = Object.keys(j.slots).sort();
    if (!dates.length) { slotBox.append(msg('err', 'No open times in the next two weeks for that place.')); return; }
    pick = { d: '', t: '' };
    const months = [...new Set(dates.map(d => d.slice(0, 7)))];
    let mi = 0, showAll = false;
    const cal = h('div', { class: 'cal' }), times = h('div'), chosen = h('p', { class: 'mute', id: 'chosen' }, 'Tap a highlighted day.');
    function drawCal() {
      cal.textContent = '';
      const [y, m] = months[mi].split('-').map(Number);
      const first = new Date(y, m - 1, 1), n = new Date(y, m, 0).getDate();
      const g = h('div', { class: 'cal-g' }, ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(x => h('div', { class: 'cal-w' }, x)));
      for (let i = 0; i < first.getDay(); i++) g.append(h('div'));
      for (let day = 1; day <= n; day++) {
        const key = months[mi] + '-' + String(day).padStart(2, '0'), ok = !!j.slots[key];
        g.append(h('button', { type: 'button', class: 'cal-d' + (ok ? ' on' : '') + (pick.d === key ? ' sel' : ''), disabled: !ok, 'aria-label': ok ? fmtD(key) : null, 'aria-pressed': ok ? String(pick.d === key) : null,
          onclick: () => { pick = { d: key, t: '' }; drawCal(); drawTimes(); } }, String(day)));
      }
      cal.append(h('div', { class: 'cal-h' },
        h('button', { type: 'button', 'aria-label': 'Previous month', disabled: mi === 0, onclick: () => { mi--; drawCal(); } }, '<'),
        h('b', null, first.toLocaleDateString([], { month: 'long', year: 'numeric' })),
        h('button', { type: 'button', 'aria-label': 'Next month', disabled: mi === months.length - 1, onclick: () => { mi++; drawCal(); } }, '>')), g);
    }
    function drawTimes() {
      times.textContent = '';
      if (!pick.d) { chosen.textContent = 'Tap a highlighted day.'; return; }
      chosen.textContent = pick.t ? 'Meetup: ' + fmtD(pick.d) + ' at ' + fmtT(pick.t) : 'Now tap a time on ' + fmtD(pick.d) + '.';
      const all = j.slots[pick.d], half = all.filter(t => /:(00|30)$/.test(t)), list = showAll || !half.length || (pick.t && half.indexOf(pick.t) < 0) ? all : half;
      times.append(h('div', { class: 'slots', role: 'group', 'aria-label': 'Times' }, list.map(t => h('button', { type: 'button', class: 'slot', 'aria-pressed': String(pick.t === t), onclick: () => { pick.t = t; drawTimes(); } }, fmtT(t)))));
      if (half.length && half.length < all.length) times.append(h('button', { type: 'button', class: 'btn', onclick: () => { showAll = !showAll; drawTimes(); } }, showAll ? 'Show fewer times' : 'Show every 15 minutes'));
    }
    drawCal();
    if (wantPick && wantPick.d && j.slots[wantPick.d]) {
      mi = months.indexOf(wantPick.d.slice(0, 7));
      pick = { d: wantPick.d, t: j.slots[wantPick.d].indexOf(wantPick.t) >= 0 ? wantPick.t : '' };
      drawCal(); drawTimes();
    }
    wantPick = null;
    slotBox.append(cal, chosen, times);
  }
  const devBox = h('div');
  function drawDev() {
    devBox.textContent = '';
    const flds = TYPE_FIELDS[st.dev] || [];
    devBox.append(h('div', null, ...flds.map(([k, l, o]) => o ? sel('x_' + k, l + ' (optional)', o) : f('x_' + k, l + ' (optional)'))));
  }
  function drawExtra() {
    extra.textContent = '';
    const q = $('#quick', box); if (q) q.style.display = st.type === 'sent' ? '' : 'none';
    if (st.type === 'sent') return;
    extra.append(h('div', null, h('h3', null, 'Negotiated details'),
      sel('dev', 'What kind of item is it?', ['', 'Phone', 'PC / Laptop', 'Accessory']),
      f('model', 'Model', { placeholder: 'Exact model', list: 'models' }), f('ask', 'Asking price ($) (optional)', { inputmode: 'decimal' }), f('price', 'Price reduced to ($)', { inputmode: 'decimal' }),
      f('bf', 'Seller name'), f('ph', 'Seller phone or email (any format)', { inputmode: 'tel' }),
      f('ml', 'Meetup location / address (or the seller address if at their place)'),
      h('div', { style: 'margin-top:8px' }, h('button', { class: 'btn', type: 'button', id: 'chk', onclick: checkTimes }, 'Check meetup times')), slotBox,
      f('color', 'Color (optional)'), sel('cond', 'Condition (optional)', CONDS), devBox));
    $('#dev', extra).addEventListener('change', e => { st.dev = e.target.value; drawDev(); });
    $('#ml', extra).addEventListener('change', () => { if ($('#ml', extra).value.trim()) checkTimes(); });
    $('#ml', extra).addEventListener('input', () => { slotBox.textContent = ''; slotData = null; pick = { d: '', t: '' }; });
  }
  LISTING.forEach(([k, t, d]) => typeBox.append(h('label', { class: 'opt' }, h('input', { type: 'radio', name: 'lt', value: k, checked: k === 'sent', onchange: () => { st.type = k; drawExtra(); } }), h('span', null, h('b', null, t), h('div', { class: 'mute' }, d)))));
  const db = h('input', { type: 'checkbox', id: 'db' });
  const submit = h('button', { class: 'btn pri', type: 'submit' }, 'Send lead');
  const snapshot = () => {
    const vals = {};
    $$('input,select,textarea', form).forEach(e => { if (e.id && e.type !== 'checkbox' && e.type !== 'radio') vals[e.id] = e.value; });
    return { type: st.type, dev: st.dev, vals: vals, pick: { d: pick.d, t: pick.t } };
  };
  const hasContent = sn => Object.keys(sn.vals).some(k => sn.vals[k]);
  const saveBtn = h('button', { class: 'btn', type: 'button', onclick: () => {
    const sn = snapshot();
    if (!hasContent(sn)) { out.textContent = ''; out.append(msg('err', 'Nothing to save yet.')); return; }
    curId = curId || 'd' + Date.now().toString(36);
    const rec = Object.assign(sn, { id: curId, savedAt: new Date().toISOString() });
    const all = loadDrafts().filter(x => x.id !== curId); all.unshift(rec);
    out.textContent = ''; out.append(saveDrafts(all) ? msg('good', 'Draft saved on this device. Find it under Drafts.') : msg('err', 'Could not save the draft (browser storage is blocked).'));
  } }, 'Save draft');
  const form = h('form', { onsubmit: e => e.preventDefault() },
    h('label', { for: 'url' }, 'Link to listing'), url, dupBox,
    h('label', null, 'What did you do?'), typeBox,
    h('div', { id: 'quick' }, f('qn', 'What is it? (optional, one line)', { placeholder: 'e.g. iPhone 13, 128GB, good price', list: 'models' })),
    extra, h('label', { class: 'opt', style: 'margin-top:14px' }, db, h('span', null, DEALBREAKERS)), h('div', { class: 'row', style: 'margin-top:14px' }, submit, saveBtn), out);
  form.addEventListener('submit', async () => {
    out.textContent = '';
    if (dupState === true) { out.append(msg('err', 'Already submitted.')); return; }
    if (st.type !== 'sent' && !(slotData && pick.d && pick.t)) { out.append(msg('err', 'Check the meetup times, then tap a day and a time.')); return; }
    const v = id => { const e = $('#' + id, form); return e ? e.value : ''; };
    const body = { url: url.value.trim(), listingType: st.type, dealbreakersConfirmed: db.checked, deviceType: v('dev'), model: st.type === 'sent' ? v('qn') : v('model'), askingPrice: v('ask'), purchasePrice: v('price'), meetupAt: slotData && pick.d && pick.t ? pick.d + ' ' + pick.t : '',
      boughtFrom: v('bf'), phone: v('ph'), meetupLocation: v('ml'), color: v('color'), condition: v('cond') };
    (TYPE_FIELDS[st.dev] || []).forEach(([k]) => { body[k] = v('x_' + k); });
    if (!db.checked) { out.append(msg('err', 'Confirm the deal-breaker check (tick the box at the bottom).')); return; }
    // Queue it and give the finder a fresh form straight away. The server still checks everything; if it says no, the lead comes back under Drafts with the reason.
    const id = curId || 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    enqueue({ id: id, body: body, snap: snapshot(), label: body.model || body.url });
    rememberRecent(snapshot());
    clearTimeout(saveT);
    if (curId) saveDrafts(loadDrafts().filter(x => x.id !== curId));
    lsSet(curKey(), null);
    S.draft = null; S.tab = 'send'; render();
    const nb = $('#app'); if (nb) nb.prepend(msg('good', 'Added to the send queue. Start the next one.'));
  });
  box.append(form);
  const restore = (rec, notice) => {
    st.type = rec.type; st.dev = rec.dev;
    $$('input[name=lt]', form).forEach(r => { r.checked = r.value === rec.type; });
    drawExtra();
    if (st.dev && $('#dev', extra)) { $('#dev', extra).value = st.dev; drawDev(); }
    Object.keys(rec.vals || {}).forEach(id => { const e = $('#' + id, form); if (e && id !== 'db') e.value = rec.vals[id]; });
    if (rec.vals && rec.vals.url) checkDup();
    if (st.type !== 'sent' && rec.vals && rec.vals.ml && rec.vals.ml.trim()) { wantPick = rec.pick; checkTimes(); }
    if (notice) out.append(msg('good', notice));
  };
  // Never lose what was typed: it is kept on this device as you type, and comes back if the page is swiped away, refreshed or closed.
  let saveT = null;
  const autosave = () => { clearTimeout(saveT); saveT = setTimeout(() => { const sn = snapshot(); lsSet(curKey(), hasContent(sn) ? sn : null); }, 350); };
  form.addEventListener('input', autosave); form.addEventListener('change', autosave);
  // Autofill: models you sent before are suggested, and picking one fills in the details you gave last time (only empty boxes).
  const recents = lsGet(recentKey(), []);
  const dl = h('datalist', { id: 'models' }, recents.map(r => h('option', { value: (r.vals || {}).model || (r.vals || {}).qn || '' })));
  form.append(dl);
  form.addEventListener('change', e => {
    const t = e.target; if (!t || (t.id !== 'model' && t.id !== 'qn')) return;
    const m = String(t.value || '').trim().toLowerCase(); if (!m) return;
    const r = recents.find(x => String((x.vals || {}).model || (x.vals || {}).qn || '').trim().toLowerCase() === m); if (!r) return;
    if (st.type !== 'sent' && !$('#dev', extra).value && r.dev) { $('#dev', extra).value = r.dev; st.dev = r.dev; drawDev(); }
    let n = 0;
    Object.keys(r.vals).forEach(id => { if (id === 'model' || id === 'qn' || id === 'url' || id === 'ml' || id === 'ph' || id === 'bf' || id === 'ask' || id === 'price') return; const e2 = $('#' + id, form); if (e2 && !e2.value && r.vals[id]) { e2.value = r.vals[id]; n++; } });
    if (n) { out.textContent = ''; out.append(msg('good', 'Filled in ' + n + ' detail' + (n === 1 ? '' : 's') + ' from your last "' + (r.vals.model || r.vals.qn) + '". Check them.')); }
  });
  if (recents.length && !draft) {
    const last = recents[0];
    box.prepend(h('div', { style: 'margin-bottom:8px' }, h('button', { class: 'btn', type: 'button', onclick: () => { const c = Object.assign({}, last, { vals: Object.assign({}, last.vals, { url: '' }), pick: { d: '', t: '' } }); restore(c, 'Copied your last lead. Paste the new link and change what is different.'); } }, 'Start from my last lead')));
  }
  if (draft) restore(draft, 'Draft opened. Tick the box at the bottom again before sending.');
  else { const cur = lsGet(curKey(), null); if (cur && hasContent(cur)) { restore(cur, 'Brought back what you were typing.'); out.append(h('button', { class: 'btn', type: 'button', onclick: () => { lsSet(curKey(), null); S.draft = null; render(); } }, 'Clear form')); } }
  return box;
}
async function myLeads(box) {
  box.textContent = 'Loading...';
  const j = await api('my_finds');
  box.textContent = '';
  if (!j.ok) { box.append(msg('err', j.message || 'Could not load.')); return; }
  if (!j.finds.length) { box.append(h('p', { class: 'mute' }, 'No leads yet. Send your first one.')); return; }
  j.finds.forEach(f => box.append(h('div', { class: 'card click', tabindex: '0', role: 'button', onclick: () => { S.openFind = f['Find ID']; render(); }, onkeydown: e => { if (e.key === 'Enter') { S.openFind = f['Find ID']; render(); } } },
    h('div', { class: 'row', style: 'justify-content:space-between' }, h('b', null, title(f)), pill(f['Status'])), h('div', { class: 'mute' }, money(f['Asking Price']) + ' - ' + f['Listing Type'] + ' - ' + fmt(f['Submitted At'])))));
}
async function findDetail(box, admin) {
  box.textContent = 'Loading...';
  const j = await api(admin ? 'admin_get_find' : 'get_find', { findId: S.openFind });
  box.textContent = '';
  const back = h('button', { class: 'btn', onclick: () => { S.openFind = null; render(); } }, 'Back');
  if (!j.ok) { box.append(back, msg('err', 'Could not open that lead.')); return; }
  const reload = () => findDetail(box, admin);
  box.append(back, h('div', { class: 'card' }, h('h2', null, title(j.find)), admin ? h('div', { class: 'mute' }, 'Sent by ' + nm(j.find['Finder Name'], j.find['Username']) + ' (' + j.find['Finder ID'] + ')' + (j.find['Reopened Count'] > 0 ? ' - reopened ' + j.find['Reopened Count'] + 'x' : '')) : null, findFields(j.find)));
  if (admin) {
    const reason = h('input', { id: 'reason', maxlength: '300', placeholder: 'Reason (optional)' });
    const err = h('div');
    const setSt = (to, force) => async () => {
      const r = await api('admin_set_status', { findId: S.openFind, status: to, reason: reason.value, force: force === true });
      if (r.ok) { reload(); return; }
      err.textContent = '';
      if (r.error === 'clash') err.append(msg('warn', r.message), h('button', { class: 'btn', onclick: setSt(to, true) }, 'Accept anyway'));
      else err.append(msg('err', r.message || 'Failed.'));
    };
    box.append(h('div', { class: 'card' }, h('h3', null, 'Decision'), h('label', { for: 'reason' }, 'Reason (optional, shown to the finder if you reject)'), reason,
      h('div', { class: 'row', style: 'margin-top:10px' }, h('button', { class: 'btn ok', onclick: setSt('Accepted') }, 'Accept'), h('button', { class: 'btn bad', onclick: setSt('Rejected') }, 'Reject'),
        h('button', { class: 'btn', onclick: setSt('In negotiation') }, 'In negotiation'),
        h('button', { class: 'btn', onclick: setSt('Pending') }, j.find['Status'] === 'Rejected' ? 'Reopen' : 'Set to pending')), err));
    if (admin) { const al = await api('admin_alerts'); const cp = al.ok ? checklistPanel(j, reload, al.items, al.outcomes) : null; if (cp) box.append(cp); }
    const bp = boughtPanel(j, reload); if (bp) box.append(bp);
    const far = j.history.filter(x => x.action === 'flag_far');
    if (far.length) box.append(msg('warn', 'Far away: ' + far[0].to + '. Higher chance of rejection; the finder was warned.'));
    const flags = j.history.filter(x => x.action === 'flag_price_gap');
    if (flags.length) box.append(msg('warn', 'Price gap flag: negotiated more than the allowed amount below asking ($' + flags[0].from + ' to $' + flags[0].to + ').'));
  }
  box.append(h('div', { class: 'card' }, h('h3', null, 'Notes'), noteThread(S.openFind, j.notes, admin, reload)), h('div', { class: 'card' }, h('h3', null, 'History'), timeline(j.history, admin)));
}
// A button that asks "Are you sure?" on the page itself (no pop-up boxes): first tap changes its label, second tap does it. It resets after 5 seconds.
function sureBtn(label, sureLabel, cls, run) {
  let armed = false, timer = null;
  const b = h('button', { type: 'button', class: 'btn ' + (cls || ''), onclick: async () => {
    if (!armed) { armed = true; b.textContent = sureLabel; timer = setTimeout(() => { armed = false; b.textContent = label; }, 5000); return; }
    clearTimeout(timer); armed = false; b.textContent = label; b.disabled = true; try { await run(b); } finally { b.disabled = false; }
  } }, label);
  return b;
}
function pushSteps(topic, testAction) {
  const out = h('div');
  return h('div', { class: 'card' }, h('h3', null, 'Set up phone alerts (2 minutes)'),
    h('ol', { class: 'mute', style: 'padding-left:20px;margin:6px 0' }, h('li', null, 'Install the free "ntfy" app (App Store or Google Play).'), h('li', null, 'Open it, tap +, then Subscribe to topic.'), h('li', null, 'Paste your private code below and subscribe.'), h('li', null, 'Press Send test. A notification should arrive.')),
    h('div', { class: 'code', style: 'overflow-wrap:anywhere;font-size:15px;letter-spacing:0' }, topic),
    h('div', { class: 'mute' }, 'Keep this code private. Alerts are short and never include links or seller details.'),
    h('div', { class: 'row', style: 'margin-top:8px' },
      h('button', { class: 'btn', type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(topic); out.textContent = ''; out.append(msg('good', 'Copied.')); } catch (e) { out.textContent = ''; out.append(msg('warn', 'Could not copy. Select the code and copy it.')); } } }, 'Copy code'),
      h('button', { class: 'btn pri', type: 'button', onclick: async () => { const r = await api(testAction); out.textContent = ''; out.append(r.ok ? msg('good', 'Test sent. Check your phone.') : msg('err', r.message || 'Could not send.')); } }, 'Send test')), out);
}
async function profile(box) {
  const j = await api('profile');
  box.textContent = '';
  if (!j.ok) { box.append(msg('err', 'Could not load.')); return; }
  const out = h('div');
  const mk = (id, label, on, note) => h('label', { class: 'opt' }, h('input', { type: 'checkbox', id: id, checked: on }), h('span', null, h('b', null, label), note ? h('div', { class: 'mute' }, note) : null));
  const email = h('input', { id: 'email', type: 'email', value: j.email || '', autocomplete: 'email' });
  const un = h('input', { id: 'uname', value: j.username || '', maxlength: '20', autocomplete: 'off', autocapitalize: 'none', placeholder: 'e.g. skater22' }), unOut = h('div');
  box.append(h('div', { class: 'card' }, h('h2', null, j.name), h('div', { class: 'mute' }, 'Finder ID: ' + j.finderId),
    h('label', { for: 'uname' }, 'Username (you can sign in with it)'), un, h('div', { class: 'mute' }, j.usernameNextAt ? 'You can change it again on ' + fmt(j.usernameNextAt).split(',').slice(0, 2).join(',') + '.' : 'You can change it once a week.'),
    h('div', { style: 'margin-top:8px' }, h('button', { class: 'btn', type: 'button', onclick: async () => { const r = await api('set_username', { username: un.value.trim() }); unOut.textContent = ''; if (r.ok) { if (!S.asFinder) { S.name = r.name; store('fp.name', S.name); } unOut.append(msg('good', 'Saved. You can change it again in a week.')); } else unOut.append(msg('err', r.message || 'Could not save.')); } }, 'Save username')), unOut,
    h('h3', null, 'Alerts'), mk('push', 'Phone notifications', j.pushOn, 'A short alert when a lead is accepted, rejected or paid.'), mk('mail', 'Email notifications', j.emailOn, 'The same alerts by email. Add your email below.'),
    h('label', { for: 'email' }, 'Email'), email,
    h('div', { style: 'margin-top:12px' }, h('button', { class: 'btn pri', onclick: async () => {
      out.textContent = '';
      const r = await api('set_prefs', { pushOn: $('#push', box).checked, emailOn: $('#mail', box).checked, email: email.value.trim() });
      if (r.ok) { render(); return; }
      out.append(msg('err', r.message || 'Could not save.'));
    } }, 'Save')), out, h('h3', null, 'Pay'), h('p', { class: 'mute' }, 'You are paid by e-transfer when a purchase goes through. Pay window: ' + (j.payByDays === 'TBD' ? 'to be confirmed' : j.payByDays + ' days') + '.')), j.pushOn && j.pushTopic ? pushSteps(j.pushTopic, 'push_test') : null);
}

/* ---------- admin screens ---------- */
async function queue(box) {
  const bar = h('div', { class: 'tabs' }, ['Pending', 'In negotiation', 'Accepted', 'Rejected', 'All'].map(s => h('button', { class: 'tab', 'aria-selected': String(S.filter === s), onclick: () => { S.filter = s; render(); } }, s)));
  const list = h('div', null, 'Loading...');
  box.textContent = ''; box.append(bar, list);
  const j = await api('admin_finds', { status: S.filter === 'All' ? '' : S.filter });
  list.textContent = '';
  if (!j.ok) { list.append(msg('err', 'Could not load.')); return; }
  if (!j.finds.length) list.append(h('p', { class: 'mute' }, 'Nothing here.'));
  j.finds.forEach(f => list.append(h('div', { class: 'card click', tabindex: '0', role: 'button', onclick: () => { S.openFind = f['Find ID']; render(); }, onkeydown: e => { if (e.key === 'Enter') { S.openFind = f['Find ID']; render(); } } },
    h('div', { class: 'row', style: 'justify-content:space-between' }, h('b', null, title(f)), pill(f['Status'])),
    h('div', { class: 'mute' }, money(f['Asking Price']) + (f['Purchase Price'] ? ' > ' + money(f['Purchase Price']) : '') + ' - ' + f['Listing Type'] + ' - ' + nm(f['Finder Name'], f['Username']) + ' - ' + fmt(f['Submitted At'])))));
}
async function finders(box) {
  box.textContent = 'Loading...';
  const j = await api('admin_finders');
  box.textContent = '';
  if (!j.ok) { box.append(msg('err', 'Could not load.')); return; }
  const out = h('div');
  const name = h('input', { id: 'nf', maxlength: '60', placeholder: 'Name or nickname' });
  box.append(h('div', { class: 'card' }, h('h3', null, 'Add a finder'), name, h('div', { style: 'margin-top:8px' }, h('button', { class: 'btn pri', onclick: async () => {
    const r = await api('admin_add_finder', { name: name.value });
    out.textContent = '';
    if (!r.ok) { out.append(msg('err', r.message || 'Could not add.')); return; }
    out.append(h('div', { class: 'msg good' }, 'Give these to ' + r.name + '. The invite code is shown only once.', h('div', null, 'Finder ID: ', h('span', { class: 'code' }, r.finderId)), h('div', null, 'Invite code: ', h('span', { class: 'code' }, r.inviteCode))));
    name.value = '';
  } }, 'Create')), out));
  j.finders.forEach(f => { const codeBox = h('div'); box.append(h('div', { class: 'card' },
    h('div', { class: 'row', style: 'justify-content:space-between' }, h('b', null, nm(f.name, f.username) + ' (' + f.finderId + ')'), h('span', { class: 'mute' }, (f.active === 'yes' ? 'Active' : 'Deactivated') + (f.activated ? '' : ' - invite not used yet'))),
    h('div', { class: 'mute' }, f.leads + ' leads - consent: ' + (f.consentGiven === 'yes' ? 'given ' + fmt(f.consentAt) : 'not yet') + (f.lastLogin ? ' - last login ' + fmt(f.lastLogin) : '')),
    h('div', { class: 'row', style: 'margin-top:8px' },
      f.username ? sureBtn('Clear username', 'Tap again: remove @' + f.username, 'bad', async () => { const r = await api('admin_set_username', { finderId: f.finderId, username: '' }); if (r.ok) render(); else codeBox.append(msg('err', r.message || 'Failed.')); }) : null,
      h('button', { class: 'btn', onclick: () => { S.asFinder = f.finderId; S.role = 'admin'; S.tab = 'send'; render(); } }, 'Open as this finder'),
      sureBtn('Reset password', 'Tap again: their password stops working', '', async () => { const r = await api('admin_reset_finder', { finderId: f.finderId }); codeBox.textContent = ''; codeBox.append(r.ok ? h('div', { class: 'msg good' }, 'New invite code for ' + r.finderId + ': ', h('span', { class: 'code', style: 'font-size:18px' }, r.inviteCode), h('div', { class: 'mute' }, 'Shown once. Give it to them; they use it under First time.')) : msg('err', r.message || 'Could not reset.')); }),
      h('button', { class: 'btn ' + (f.active === 'yes' ? 'bad' : 'ok'), onclick: async () => { await api('admin_set_active', { finderId: f.finderId, active: f.active !== 'yes' }); render(); } }, f.active === 'yes' ? 'Deactivate' : 'Reactivate')), codeBox)); });
}

/* ---------- shell ---------- */
function render(notice) {
  if (!S.role) { $('#who').textContent = ''; renderAuth(notice); return; }
  const app = $('#app'); app.textContent = '';
  const acting = S.role === 'admin' && S.asFinder;
  $('#who').textContent = '';
  $('#who').append(acting ? 'Admin, acting as ' + S.asFinder + ' ' : (S.role === 'admin' ? 'Admin ' : S.name + ' '), h('button', { class: 'btn', onclick: () => signOut(false) }, 'Sign out'));
  const content = h('div');
  const tabsFor = (S.role === 'admin' && !acting) ? [['queue', 'Queue'], ['sched', 'Schedule'], ['payouts', 'Payouts'], ['board', 'Scoreboard'], ['finders', 'Finders']] : [['send', 'Send a lead'], ['drafts', 'Drafts' + (loadDrafts().length ? ' (' + loadDrafts().length + ')' : '')], ['mine', 'My leads'], ['earn', 'Earnings'], ['profile', 'Profile']];
  const bar = h('div', { class: 'tabs', role: 'tablist' }, tabsFor.map(([k, t]) => h('button', { class: 'tab', role: 'tab', 'aria-selected': String(S.tab === k && !S.openFind), onclick: () => { S.tab = k; S.openFind = null; render(); } }, t)));
  if (acting) app.append(msg('warn', 'You are acting as a finder. Everything you do is recorded as "admin acting as ' + S.asFinder + '".'), h('button', { class: 'btn', onclick: () => { S.asFinder = ''; S.tab = 'queue'; S.openFind = null; render(); } }, 'Back to admin'));
  app.append(bar, content);
  const adminView = S.role === 'admin' && !acting;
  if (S.openFind) findDetail(content, adminView);
  else if (S.tab === 'send') content.append(sendForm());
  else if (S.tab === 'drafts') draftsScreen(content);
  else if (S.tab === 'mine') myLeads(content);
  else if (S.tab === 'profile') profile(content);
  else if (S.tab === 'queue') queue(content);
  else if (S.tab === 'finders') finders(content);
  else if (S.tab === 'sched') schedule(content);
  else if (S.tab === 'payouts') payouts(content);
  else if (S.tab === 'board') scoreboard(content);
  else if (S.tab === 'earn') earnings(content);
}

let HOST = null;
function host(embed) {
  if (HOST) return HOST;
  HOST = document.createElement('div');
  if (embed) HOST.className = 'fp-embed';
  ['keydown', 'keyup', 'keypress'].forEach(t => HOST.addEventListener(t, e => e.stopPropagation()));
  addEventListener('beforeunload', e => { if (S.token && lsGet(outKey(), []).length) { e.preventDefault(); e.returnValue = ''; } });
  ROOT = HOST.attachShadow({ mode: 'open' });
  ROOT.append(h('style', null, CSS), h('header', { class: 'top' }, h('b', null, 'Finder Portal'), h('span', { id: 'who', class: 'mute' })), h('div', { id: 'outbox', class: 'wrap', style: 'padding-bottom:0' }), h('main', { class: 'wrap', id: 'app', 'aria-live': 'polite' }));
  const role = store('fp.role'), tok = store('fp.token');
  if (role && tok) { S.role = role; S.token = tok; S.name = store('fp.name') || ''; S.finderId = store('fp.fid') || ''; S.tab = role === 'admin' ? 'queue' : 'send'; }
  render();
  if (S.token) setTimeout(() => { prefetch(); pump(); drawOutbox(); }, 400);
  return HOST;
}
window.FinderApp = { host: host };
})();
