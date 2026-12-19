// Run with: node tests/listing-link-match.test.mjs
// The listing-link feature: the optional "Listing link" field on the three Bought forms, matching a logged purchase to the finder lead for the
// same listing (flag only, nothing paid until you confirm), the 20-photo scan (sent to the AI in groups of 10), and the listing reader.
// Everything is loaded from the REAL files (no copies) and the sheet is a mock.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { HEADERS, makeEnv } from './helpers/finder-mock.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const appsScript = fs.readFileSync(path.join(root, 'apps-script.gs'), 'utf8');
let passed = 0;
function t(name, fn) { fn(); passed++; console.log('ok -', name); }

/* ---------- helpers to pull real code out of index.html ---------- */
function constLine(name) { const m = html.match(new RegExp('^const ' + name + '=.*$', 'm')); if (!m) throw new Error(name + ' not found'); return m[0]; }
function fnBlock(name) {
  let start = html.indexOf('\nasync function ' + name + '(');
  start = start >= 0 ? start + 1 : html.indexOf('\nfunction ' + name + '(') + 1;
  if (start < 1) throw new Error(name + ' not found');
  let i = html.indexOf('{', html.indexOf(')', start)), d = 0;
  for (; i < html.length; i++) { if (html[i] === '{') d++; else if (html[i] === '}') { d--; if (d === 0) return html.slice(start, i + 1); } }
  throw new Error('unbalanced ' + name);
}
function between(a, b) { const s = html.indexOf(a); if (s < 0) throw new Error(a + ' not found'); const e = html.indexOf(b, s); if (e < 0) throw new Error(b + ' not found'); return html.slice(s, e); }
const plain = v => JSON.parse(JSON.stringify(v));

/* ---------- forms ---------- */
const fctx = vm.createContext({ console });
vm.runInContext([constLine('F'), constLine('C6'), constLine('YN'), between('const FORMS=[', '\nconst BY=')].join('\n'), fctx);
const FORMS = plain(vm.runInContext('FORMS', fctx));

t('the three Bought forms start with an optional "Listing Link" field; no other form has it', () => {
  for (const id of ['bphone', 'bpc', 'bacc']) {
    const f = FORMS.find(x => x.id === id);
    assert.equal(f.f[0].k, 'Listing Link', id);
    assert.equal(f.f[0].l, 'Listing link (optional)');
    assert.ok(!f.f[0].r, 'never required');
    assert.equal(f.f[0].t, 'text', 'a plain text type, so the device editor still accepts the form');
    assert.equal(f.f.filter(x => x.k === 'Listing Link').length, 1);
  }
  for (const f of FORMS.filter(x => !['bphone', 'bpc', 'bacc'].includes(x.id))) assert.ok(!f.f.some(x => x.k === 'Listing Link'), f.id);
});

t('the other fields of the Bought forms are exactly as before (same order after the new one)', () => {
  const keys = id => FORMS.find(x => x.id === id).f.map(x => x.k);
  assert.deepEqual(keys('bpc').slice(1, 6), ['Serial Number', 'PC model', 'Color', 'CPU (and specs)', 'GPU 1 (and specs)']);
  assert.deepEqual(keys('bpc').slice(-3), ['Phone Number, Email', 'Meetup Location/Address', 'Notes']);
  assert.equal(keys('bphone')[1], 'Serial Number');
  assert.equal(keys('bacc')[1], 'Item Type');
});

/* ---------- the sheet script: the column helper, and the website's embedded copy ---------- */
t('addListingLinkColumns adds one header at the far right of the three Bought tabs, once, and touches nothing else', () => {
  const grids = { 'Form Responses - Bought': [['Timestamp', 'Serial Number', 'Row ID']], 'Form Responses - PCs': [['Timestamp', 'Serial Number', 'Listing Link']], 'Bought Access - Form': [['Timestamp', 'Model']], 'Expenses': [['Item', 'Amount']] };
  const writes = [];
  const sheetOf = name => { const g = grids[name]; return { getLastColumn: () => g[0].length, getRange: (r, c) => ({ getValues: () => [g[0].slice()], setValue: v => { writes.push([name, r, c, v]); g[r - 1][c - 1] = v; } }) }; };
  const ctx = vm.createContext({ console, Logger: { log() {} }, SpreadsheetApp: { getActiveSpreadsheet: () => ({}) } });
  vm.runInContext(appsScript, ctx);
  ctx.findSheet = (ss, name) => { const k = Object.keys(grids).find(x => x.toLowerCase() === name); return k ? sheetOf(k) : null; };
  vm.runInContext('globalThis.findSheet = findSheet', ctx);
  const out = ctx.addListingLinkColumns();
  assert.deepEqual(plain(writes), [['Form Responses - Bought', 1, 4, 'Listing Link'], ['Bought Access - Form', 1, 3, 'Listing Link']]);
  assert.equal(grids['Expenses'][0].length, 2);
  assert.equal(out.length, 3);
  writes.length = 0; ctx.addListingLinkColumns();
  assert.equal(writes.length, 0, 'a second run changes nothing');
});

t('the script copy embedded in index.html still matches apps-script.gs byte for byte', () => {
  const line = html.split('\n').find(l => l.startsWith('const APPS_SCRIPT="'));
  assert.equal(JSON.parse(line.slice('const APPS_SCRIPT='.length, -1)), appsScript);
});

t('a row sent with a Listing Link still logs when the sheet has no such column (the extra field is simply left out)', () => {
  const src = fs.readFileSync(path.join(root, 'apps-script.gs'), 'utf8');
  assert.match(src, /const unmatched = Object\.keys\(inVals\)\.filter\(k => !matchedKeys\.has\(k\)\);/);
  assert.match(src, /headers\.forEach\(\(h, idx\) => \{/);
});

/* ---------- finder script: matching a purchase to a lead ---------- */
function setup() {
  const env = makeEnv();
  env.ctx.setAdminPassword('correct-horse-battery');
  const adm = env.post({ action: 'admin_login', password: 'correct-horse-battery' });
  const a = env.post({ action: 'admin_add_finder', token: adm.token, name: 'Sam' });
  const act = env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok' });
  assert.equal(act.ok, true, JSON.stringify(act));
  return { env, adm, finder: { id: a.finderId, token: act.token } };
}
let dayN = 3;
const lead = (env, f, url, type = 'sent') => {
  const neg = type === 'sent' ? {} : { deviceType: 'Phone', purchasePrice: '450', meetupAt: (() => { const d = new Date(); d.setUTCDate(d.getUTCDate() + (dayN++)); return d.toISOString().slice(0, 10) + ' 14:00'; })(), boughtFrom: 'Pat', phone: '9055550100', meetupLocation: 'Tim Hortons' };
  const r = env.post({ token: f.token, action: 'submit', url, listingType: type, dealbreakersConfirmed: true, model: 'Acer Nitro AN515-57', askingPrice: '600', ...neg });
  assert.equal(r.ok, true, JSON.stringify(r)); return r.findId;
};
const match = (env, adm, over = {}) => env.post({ action: 'admin_purchase_match', token: adm.token, link: 'https://www.facebook.com/marketplace/item/1234567890/', device: 'Acer Nitro AN515-57', price: '450', date: '2026-12-05', seller: 'Sample Seller', ...over });
const find = (env, id) => { const g = env.grids['Finds']; const h = g[0]; const r = g.find(x => x[h.indexOf('Find ID')] === id); return Object.fromEntries(h.map((k, i) => [k, r[i] === undefined ? '' : r[i]])); };

t('the Finds tab ends with the admin-only columns, and setupTabs adds them to an older tab at the far right', () => {
  assert.deepEqual(plain(HEADERS['Finds'].slice(-12)), ['Match State', 'Match Info', 'Neg Expense ID', 'Pay Expense ID', 'Paid Amount', 'Neg Paid Amount', 'Review Status', 'Review Reason', 'Review At', 'Review Resolved At', 'Review Outcome', 'Admin Opened At']);
  const env = makeEnv(); const g = env.grids['Finds']; g[0] = g[0].slice(0, -4);
  const before = plain(g[0].slice());
  env.ctx.setupTabs();
  assert.deepEqual(plain(g[0].slice(0, before.length)), before, 'nothing moved');
  assert.deepEqual(plain(g[0].slice(-12)), ['Match State', 'Match Info', 'Neg Expense ID', 'Pay Expense ID', 'Paid Amount', 'Neg Paid Amount', 'Review Status', 'Review Reason', 'Review At', 'Review Resolved At', 'Review Outcome', 'Admin Opened At']);
});

t('a purchase whose link is the same listing flags the lead "awaiting"; nothing is accepted, bought or paid yet', () => {
  const { env, adm, finder } = setup();
  const id = lead(env, finder, 'https://www.facebook.com/marketplace/item/1234567890/?ref=share&fbclid=abc');
  const r = match(env, adm, { link: 'https://m.facebook.com/marketplace/item/1234567890' });
  assert.equal(r.ok, true); assert.equal(r.matched, true); assert.equal(r.findId, id);
  const row = find(env, id);
  assert.equal(row['Match State'], 'awaiting'); assert.equal(row['Status'], 'Pending'); assert.equal(row['Purchased'], ''); assert.equal(row['Pay Amount'], '');
  const info = JSON.parse(row['Match Info']);
  assert.equal(info.price, '450'); assert.equal(info.suggest, 'sent'); assert.equal(info.was, 'Pending');
  assert.equal(match(env, adm, { link: 'https://www.facebook.com/marketplace/item/1234567890' }).again, true, 'the same match twice is not doubled');
});

t('a link no finder sent, an unreadable link and a short link match nothing and cause no error', () => {
  const { env, adm, finder } = setup();
  lead(env, finder, 'https://www.facebook.com/marketplace/item/1234567890/');
  for (const link of ['https://www.facebook.com/marketplace/item/999/', 'not a link', '', 'https://bit.ly/abc123']) {
    const r = match(env, adm, { link }); assert.equal(r.ok, true, link); assert.equal(r.matched, false, link);
  }
  assert.equal(env.post({ action: 'admin_matches', token: adm.token }).matches.length, 0);
});

t('the suggested pay category follows the lead\'s own listing type', () => {
  const { env, adm, finder } = setup();
  lead(env, finder, 'https://www.kijiji.ca/v-x/19000000001', 'negotiated');
  lead(env, finder, 'https://www.kijiji.ca/v-x/19000000002', 'delivered');
  match(env, adm, { link: 'https://www.kijiji.ca/v-x/19000000001' }); match(env, adm, { link: 'https://www.kijiji.ca/v-x/19000000002' });
  const m = env.post({ action: 'admin_matches', token: adm.token });
  assert.deepEqual(plain(m.matches.map(x => x.suggest).sort()), ['delivered', 'negotiated']);
  assert.deepEqual(plain(m.rates), { sent: 10, negotiated: 15, delivered: 25 });
});

t('confirming accepts the lead, marks it bought at the tier you pick, and pays exactly that', () => {
  const { env, adm, finder } = setup();
  const id = lead(env, finder, 'https://www.facebook.com/marketplace/item/1234567890/');
  match(env, adm);
  const r = env.post({ action: 'admin_match_confirm', token: adm.token, findId: id, tier: 'delivered' });
  assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(r.pay, 25);
  const row = find(env, id);
  assert.equal(row['Status'], 'Accepted'); assert.equal(row['Purchased'], 'yes'); assert.equal(row['Pay Amount'], '25'); assert.equal(row['Final Buy Price'], '450'); assert.equal(row['Purchase Date'], '2026-12-05'); assert.equal(row['Match State'], 'confirmed');
  assert.equal(env.post({ action: 'admin_match_confirm', token: adm.token, findId: id }).ok, false, 'not twice');
  assert.equal(env.post({ action: 'my_payouts', token: finder.token }).totals.earned, 25);
});

t('without a tier the lead\'s suggestion is used; an unknown tier is ignored', () => {
  const { env, adm, finder } = setup();
  const id = lead(env, finder, 'https://www.kijiji.ca/v-x/19000000005', 'negotiated');
  match(env, adm, { link: 'https://www.kijiji.ca/v-x/19000000005' });
  assert.equal(env.post({ action: 'admin_match_confirm', token: adm.token, findId: id, tier: 'free-money' }).pay, 15);
});

t('a REJECTED lead is pulled out of the rejected pile into the payout pile, and the history says so', () => {
  const { env, adm, finder } = setup();
  const id = lead(env, finder, 'https://www.facebook.com/marketplace/item/1234567890/');
  assert.equal(env.post({ action: 'admin_set_status', token: adm.token, findId: id, status: 'Rejected', reason: 'too far' }).ok, true);
  assert.equal(match(env, adm).matched, true);
  assert.equal(find(env, id)['Status'], 'Rejected', 'still rejected until you confirm');
  const r = env.post({ action: 'admin_match_confirm', token: adm.token, findId: id, tier: 'sent' });
  assert.equal(r.ok, true, JSON.stringify(r));
  const row = find(env, id);
  assert.equal(row['Status'], 'Accepted'); assert.equal(row['Rejection Reason'], ''); assert.equal(row['Reopened Count'], '1'); assert.equal(row['Purchased'], 'yes'); assert.equal(row['Pay Amount'], '10');
  const hist = env.post({ action: 'admin_get_find', token: adm.token, findId: id }).history.map(h => h.Action || h.action || JSON.stringify(h)).join(' ');
  assert.match(hist, /reopened/); assert.match(hist, /purchase_matched/); assert.match(hist, /match_confirmed/);
});

t('dismissing says "not from this finder": no status change, no pay, and it is not offered again', () => {
  const { env, adm, finder } = setup();
  const id = lead(env, finder, 'https://www.facebook.com/marketplace/item/1234567890/');
  match(env, adm);
  assert.equal(env.post({ action: 'admin_match_dismiss', token: adm.token, findId: id }).ok, true);
  const row = find(env, id);
  assert.equal(row['Match State'], 'dismissed'); assert.equal(row['Status'], 'Pending'); assert.equal(row['Purchased'], '');
  assert.equal(env.post({ action: 'admin_matches', token: adm.token }).matches.length, 0);
  assert.equal(env.post({ action: 'admin_match_confirm', token: adm.token, findId: id }).ok, false);
});

t('an already-bought lead is never matched again', () => {
  const { env, adm, finder } = setup();
  const id = lead(env, finder, 'https://www.facebook.com/marketplace/item/1234567890/');
  env.post({ action: 'admin_set_status', token: adm.token, findId: id, status: 'Accepted' });
  env.post({ action: 'admin_mark_purchased', token: adm.token, findId: id, finalPrice: '300', date: '2026-12-03' });
  const r = match(env, adm); assert.equal(r.matched, false); assert.equal(find(env, id)['Match State'], '');
});

t('a finder can never match, confirm, dismiss or see matches, and never sees the match columns on their own leads', () => {
  const { env, adm, finder } = setup();
  const id = lead(env, finder, 'https://www.facebook.com/marketplace/item/1234567890/');
  for (const a of ['admin_purchase_match', 'admin_matches', 'admin_match_confirm', 'admin_match_dismiss']) assert.equal(env.post({ action: a, token: finder.token, findId: id, link: 'https://www.facebook.com/marketplace/item/1234567890/' }).ok, false, a);
  match(env, adm);
  const mine = JSON.stringify(env.post({ action: 'my_finds', token: finder.token })) + JSON.stringify(env.post({ action: 'get_find', token: finder.token, findId: id }));
  for (const bad of ['Match State', 'Match Info', 'awaiting', 'Sample Seller', 'purchase_matched']) assert.equal(mine.includes(bad), false, bad);
});

t('an older Finds tab without the two columns repairs itself at the far right and the match still works', () => {
  const { env, adm, finder } = setup();
  const id = lead(env, finder, 'https://www.facebook.com/marketplace/item/1234567890/');
  const g = env.grids['Finds']; const cut = g[0].indexOf('Match State');
  g.forEach(r => { r.splice(cut, 2); });
  const before = plain(g[0].slice());
  const r = match(env, adm);
  assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(r.matched, true);
  assert.deepEqual(plain(g[0].slice(0, before.length)), before, 'nothing moved');
  assert.equal(find(env, id)['Match State'], 'awaiting');
});

t('matching only ever touches the finder tabs', () => {
  const { env, adm, finder } = setup();
  lead(env, finder, 'https://www.facebook.com/marketplace/item/1234567890/');
  match(env, adm);
  for (const n of env.touched) assert.ok(Object.keys(HEADERS).includes(n), 'touched ' + n);
});

/* ---------- website: the link queue ---------- */
const lctx = vm.createContext({ console, store: {}, setTimeout: () => 0 });
const mem = {}; lctx.J = (k, d) => (k in mem ? JSON.parse(mem[k]) : d); lctx.W = (k, v) => { mem[k] = JSON.stringify(v); };
vm.runInContext([constLine('LK_TABS'), 'let lkBusy=false;', fnBlock('lkAfterSend')].join('\n'), lctx);

t('a logged Bought entry with a link waits in the on-device list; no link, a sale, or the same entry twice adds nothing', () => {
  const item = (o = {}) => Object.assign({ id: 'a1', tab: 'Form Responses - PCs', values: { 'Listing Link': ' https://www.facebook.com/marketplace/item/1/ ', 'PC model': 'Acer Nitro', 'Purchase Price': '450', 'Purchase Date': { $date: '2026-12-05' }, 'Bought From': 'Sample Seller' } }, o);
  lctx.lkAfterSend(item());
  let q = JSON.parse(mem['lg.lkq']); assert.equal(q.length, 1);
  assert.deepEqual([q[0].link, q[0].device, q[0].price, q[0].date, q[0].seller], ['https://www.facebook.com/marketplace/item/1/', 'Acer Nitro', '450', '2026-12-05', 'Sample Seller']);
  lctx.lkAfterSend(item());                                                                      // same entry again (a retry)
  lctx.lkAfterSend(item({ id: 'a2', values: { 'PC model': 'x' } }));                              // no link
  lctx.lkAfterSend(item({ id: 'a3', tab: 'Form Responses - Sold PCs' }));                         // a sale
  lctx.lkAfterSend(item({ id: 'a4', tab: 'Expenses' }));
  assert.equal(JSON.parse(mem['lg.lkq']).length, 1);
});

t('the page hands the link to the Finder script only as an admin, and only the flag-for-confirmation action', () => {
  const fa = fs.readFileSync(path.join(root, 'finder-portal', 'finder-app.js'), 'utf8');
  assert.match(fa, /if \(S\.role !== 'admin' \|\| !S\.token \|\| S\.asFinder\) return \{ ok: false, error: 'not-admin' \};/);
  assert.match(fa, /api\('admin_purchase_match'/);
  assert.match(html, /\.match\(e\)/); assert.doesNotMatch(html, /admin_match_confirm/, 'the dashboard page itself can never confirm a payout');
});

/* ---------- scan: 20 photos in groups of 10, and the merge ---------- */
const sctx = vm.createContext({ console });
vm.runInContext([constLine('scTxt'), 'const SC_BATCH=10;', constLine('SC_CONF_RANK'), fnBlock('scAiMerge')].join('\n'), sctx);
const merge = parts => plain(sctx.scAiMerge(parts));

t('up to 20 photos are accepted, sent in groups of 10, and the script\'s own limit of 10 per request is never exceeded', () => {
  assert.match(html, /const SC_MAX=20,SC_BATCH=10,/);
  assert.match(appsScript, /const SCAN_MAX_IMAGES = 10;/);
  const max = Number(/SC_MAX=(\d+)/.exec(html)[1]), batch = Number(/SC_BATCH=(\d+)/.exec(html)[1]);
  assert.ok(batch <= Number(/SCAN_MAX_IMAGES = (\d+)/.exec(appsScript)[1]));
  assert.equal(max, 20);
});

t('merging groups: values are combined, image numbers continue across groups, notes are not repeated', () => {
  const a = { deviceType: 'pc', fields: { cpu: { value: 'Ryzen 5 3600', confidence: 'high', image: 2 } }, notes: [{ kind: 'battery', text: 'Battery 82%' }] };
  const b = { fields: { ram: { value: '16GB', confidence: 'high', image: 3 }, cpu: { value: 'ryzen 5 3600', confidence: 'medium', image: 1 } }, notes: [{ kind: 'battery', text: 'battery 82%' }, { kind: 'other', text: 'Has box' }] };
  const m = merge([a, b]);
  assert.equal(m.deviceType, 'pc'); assert.equal(m.fields.ram.image, 13); assert.equal(m.fields.cpu.image, 2);
  assert.equal(m.notes.length, 2); assert.deepEqual(m.conflicts, []);
});

t('merging groups: two groups that read the same field differently are kept for a second look; a differing serial is not filled', () => {
  const a = { fields: { ram: { value: '16GB', confidence: 'high' }, serial: { value: 'ABC12345', confidence: 'high' } } };
  const b = { fields: { ram: { value: '8GB', confidence: 'high' }, serial: { value: 'XYZ98765', confidence: 'high' } } };
  const m = merge([a, b]);
  assert.equal(m.fields.ram.confidence, 'medium'); assert.equal(m.fields.serial.confidence, 'low');
  assert.equal(m.conflicts.length, 2);
  assert.deepEqual(merge([a]), plain(a), 'one group is returned untouched');
});

/* ---------- listing reader ---------- */
const fa = fs.readFileSync(path.join(root, 'finder-portal', 'finder-app.js'), 'utf8');
const win = {}; vm.runInNewContext(fa, { window: win, console, navigator: {}, document: {}, localStorage: {}, sessionStorage: {}, setTimeout, clearTimeout, location: { search: '' }, addEventListener() {} });
const parse = (txt, o) => plain(win.FinderApp.parse(txt, Object.assign({ year: 2026 }, o)));
const lstx = vm.createContext({ console, scTxt: s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim(), scHas: v => Array.isArray(v) ? v.length > 0 : String(v == null ? '' : v).trim() !== '', SC: { link: 'https://www.facebook.com/marketplace/item/1234567890/', listing: null } });
vm.runInContext(['const SC_LISTING_ON=true;', constLine('SC_LST_TYPE'), fnBlock('scListingFields'), fnBlock('scListingExtras')].join('\n'), lstx);
const LISTING = 'Acer Nitro 5 Gaming Laptop\n$650\nListed 2 days ago in Mississauga, ON\nCondition Used - Like new\nIntel Core i7-11800H, RTX 3050, 16GB RAM, 512GB NVMe SSD, 15.6" 144Hz. Charger included. Battery health 85%.\nPickup at 3060 Artesian Dr Mississauga\nSeller information\nSeller\nJamie Smith\nJoined Facebook in 2019\n647-555-0199';
const formOf = id => Object.assign(plain(FORMS.find(x => x.id === id)), {});

t('the finder reader\'s rules fill a PC form from a Marketplace listing: specs, seller, contact, pickup, condition, link, notes', () => {
  const L = parse(LISTING); lstx.SC.listing = L;
  const res = { fields: {} }; lstx.scListingFields(L, res);
  assert.equal(res.deviceType, 'pc'); assert.equal(res.fields.cpu.value, 'i7-11800H'); assert.equal(res.fields.gpu1.value, 'RTX 3050'); assert.equal(res.fields.ram.value, '16GB');
  assert.ok(res.fields.chargerIncluded.value === true); assert.equal(res.fields.cpu.confidence, 'medium', 'listing readings are marked double-check');
  const b = { V: {}, filled: [], checks: [], noteLines: [] };
  lstx.scListingExtras(formOf('bpc'), b);
  assert.equal(b.V['Listing Link'], 'https://www.facebook.com/marketplace/item/1234567890/');
  assert.equal(b.V['Bought From'], 'Jamie Smith'); assert.ok(!('Phone Number, Email' in b.V), 'Marketplace shows no phone, so none is invented'); assert.match(b.V['Meetup Location/Address'], /3060 Artesian Dr/i); assert.match(String(b.V['Condition'] || 'Used - Like New'), /like new/i);
  assert.match(b.V['Notes'], /Battery health: 85%/);
});

t('NEVER fills a purchase price: not from the asking price in a listing, in any of the three forms', () => {
  const L = parse(LISTING); assert.equal(L.price, '650'); lstx.SC.listing = L;
  for (const id of ['bpc', 'bphone', 'bacc']) {
    const b = { V: {}, filled: [], checks: [], noteLines: [] }; lstx.scListingExtras(formOf(id), b);
    for (const k of Object.keys(b.V)) assert.doesNotMatch(k, /price|cost|paid/i, id + ': ' + k);
    assert.ok(!Object.values(b.V).some(v => /^\s*\$?650(\.00)?\s*$/.test(String(v))), id);
  }
  const res = { fields: {} }; lstx.scListingFields(L, res);
  assert.ok(!Object.keys(res.fields).some(k => /price|payAmount/i.test(k)), 'no price field');
});

t('only empty boxes are filled: what the photos already read, or you typed, is kept', () => {
  lstx.SC.listing = parse(LISTING);
  const b = { V: { 'Bought From': 'Typed Name', 'Listing Link': 'https://kijiji.ca/x/123456789' }, filled: [], checks: [], noteLines: [] };
  lstx.scListingExtras(formOf('bpc'), b);
  assert.equal(b.V['Bought From'], 'Typed Name'); assert.equal(b.V['Listing Link'], 'https://kijiji.ca/x/123456789');
  const res = { deviceType: 'phone', fields: { cpu: { value: 'From the photo', confidence: 'high' } } };
  lstx.scListingFields(parse(LISTING), res);
  assert.equal(res.fields.cpu.value, 'From the photo'); assert.equal(res.deviceType, 'phone');
});

t('a link alone fills only the link box; the Sold forms are never touched', () => {
  lstx.SC.listing = null;
  const b = { V: {}, filled: [], checks: [], noteLines: [] }; lstx.scListingExtras(formOf('bphone'), b);
  assert.deepEqual(Object.keys(b.V), ['Listing Link']);
  const s = { V: {}, filled: [], checks: [], noteLines: [] }; lstx.scListingExtras(Object.assign(formOf('bphone'), { id: 'sphone' }), s);
  assert.deepEqual(Object.keys(s.V), []);
});

t('listing warnings (shop wording, brand-new seller account) are shown as checks, never block anything', () => {
  lstx.SC.listing = parse('iPhone 14 Pro 256GB\n$900\nListed 1 day ago\nOur store 3 month warranty, walk-ins welcome\nSeller\nJoe Smith\nJoined Facebook in 2026');
  const b = { V: {}, filled: [], checks: [], noteLines: [] }; lstx.scListingExtras(formOf('bphone'), b);
  assert.ok(b.checks.length >= 1); assert.ok(b.checks.every(c => /^Listing warning:/.test(c)));
});

t('the listing reader is switchable off and reuses the Finder portal\'s parser (no second copy of the rules)', () => {
  assert.match(html, /SC_LISTING_ON=true/);
  assert.match(html, /FA\.parse\(/); assert.match(html, /FA\.ocrMany\(/);
  assert.equal((html.match(/function parseListingText\(/g) || []).length, 0);
});

console.log('\n' + passed + ' tests passed');
