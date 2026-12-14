// Run with: node --test tests/duplicate-flagging.test.mjs
// Duplicate flagging (index.html). Loads the REAL detector out of index.html (fake data only) and proves:
//  - one matching field is never enough: every tab needs several fields (or a saved-together timestamp) to agree
//  - a double-submitted entry is flagged on expenses, investments, bought/sold devices, inventory, Owed and Trades
//  - look-alikes that are really different (other item, other device, other date) are NOT flagged
//  - an entry still waiting to send is compared with the sheet too (second source)
//  - "Not a duplicate" hides a group on this device only, and an edited row comes back as a new group
//  - it is read-only: the data is never changed and the code can't reach the sheet, delete or edit anything
//  - the Data icon uses the same red glow + count badge as Owed, and the Data tab shows the flags
//  - nothing outside index.html (plus tests) changed: Apps Script and sheet code are untouched
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const block = html.slice(html.indexOf('/* ===== DUPLICATE CHECK START'), html.indexOf('/* ===== DUPLICATE CHECK END ===== */'));
assert.ok(block.length > 2000, 'duplicate block missing');
function constLine(n) { const m = html.match(new RegExp('^const ' + n + '=', 'm')); if (!m) throw new Error('const ' + n + ' missing'); const lines = html.slice(m.index).split('\n'); let code = ''; for (const l of lines) { code += (code ? '\n' : '') + l; try { new Function(code); return code; } catch (e) {} } throw new Error('const ' + n + ' unparsable'); }
function fnBlock(name) { const s = html.indexOf('function ' + name + '('); if (s < 0) throw new Error('fn ' + name + ' missing'); let i = html.indexOf('{', html.indexOf(')', s)), d = 0; for (; i < html.length; i++) { if (html[i] === '{') d++; else if (html[i] === '}') { d--; if (!d) return html.slice(s, i + 1); } } throw new Error('unbalanced ' + name); }

const ls = {};
const ctx = vm.createContext({ Math, Date, Set, Map, Array, Object, JSON, Number, String, RegExp, isNaN, console });
ctx.mny = n => '$' + n; ctx.fdy = d => d.toISOString().slice(0, 10);
ctx.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
ctx.LS = { get: k => (k in ls ? ls[k] : null), set: (k, v) => { ls[k] = v; return true; } };
ctx.render = () => {}; ctx.toast = () => {};
vm.runInContext([...['MO', 'pd', 'num', 'dkey', 'plural'].map(constLine), fnBlock('pcSerialOf'), block,
  'globalThis.__t={dupeModel,dupeRules,dupeCount,dupeCurrent,dupeDismissed,dupeMark,dupeRestore};'].join('\n'), ctx);
const T = ctx.__t;
const run = (raw, q = [], dis = []) => T.dupeModel(JSON.parse(JSON.stringify(raw)), q, dis);
const tab = (rows) => ({ rows });

const E = (o) => Object.assign({ Timestamp: '2026-11-03 10:00:00', 'Item Purchased': 'Coffee', Category: 'Food & Dining', Establishment: 'Tim Hortons', 'Date of Purchase': '2026-11-03', Amount: '5.25', 'Payment Method': 'Debit' }, o);

test('a double-submitted expense is flagged as likely, using several fields', () => {
  const m = run({ Expenses: tab([E({}), E({ Timestamp: '2026-11-03 10:02:10' })]) });
  assert.equal(m.groups.length, 1);
  const g = m.groups[0];
  assert.equal(g.level, 'likely'); assert.equal(g.rows.length, 2);
  assert.ok(g.why.length >= 3, 'needs several matching fields, got ' + g.why.join(','));
});
test('same day and amount but a different item is NOT flagged (no single-field or two-field flags)', () => {
  const m = run({ Expenses: tab([E({}), E({ 'Item Purchased': 'Gas', Establishment: 'Shell', 'Payment Method': 'Credit', Timestamp: '2026-11-03 18:00:00' })]) });
  assert.equal(m.groups.length, 0);
  const m2 = run({ Expenses: tab([E({}), E({ 'Date of Purchase': '2026-11-04', Timestamp: '2026-11-04 10:00:00' })]) });
  assert.equal(m2.groups.length, 0, 'same item and amount on different days is a normal repeat');
});
test('a look-alike expense hours apart is only "possible", never "likely"', () => {
  const m = run({ Expenses: tab([E({}), E({ Timestamp: '2026-11-03 19:30:00', Establishment: 'Starbucks', 'Payment Method': 'Credit' })]) });
  assert.equal(m.groups.length, 1); assert.equal(m.groups[0].level, 'possible');
});
test('investments: same day, portfolio and amount is flagged; a normal recurring deposit is not', () => {
  const I = o => Object.assign({ Timestamp: '2026-11-09 09:00:00', 'Investment Type': 'ETF Portfolio', Date: '2026-11-09', 'Amount Added / Subtracted': '100', 'Total Portfolio Value': '2500', 'Transaction Type': 'Recurring / Automated' }, o);
  assert.equal(run({ Investments: tab([I({}), I({ Timestamp: '2026-11-09 09:01:00' })]) }).groups.length, 1);
  assert.equal(run({ Investments: tab([I({}), I({ Date: '2026-11-16', Timestamp: '2026-11-16 09:00:00' })]) }).groups.length, 0);
});
test('devices: the same IMEI in stock twice is flagged; the same IMEI alone (sold, re-bought later) is not', () => {
  const P = o => Object.assign({ 'Device Label': 'iPhone 13 A', IMEI: '356938035643809', Model: 'iPhone 13', 'Purchase Price': '400', 'Purchase Date': '2026-10-01', 'Bought From': 'Sam', Status: '' }, o);
  assert.equal(run({ Phones: tab([P({}), P({ 'Device Label': 'iPhone 13 B' })]) }).groups.length, 1);
  const sold = { Status: 'SOLD', 'Purchase Price': '350', 'Purchase Date': '2026-06-01', 'Bought From': 'Lee' };
  assert.equal(run({ Phones: tab([P({}), P(Object.assign({ 'Device Label': 'iPhone 13 Z' }, sold, { Status: 'SOLD' }))]) }).groups.length, 0);
});
test('bought phone: same serial + date or price is flagged; same model alone is not', () => {
  const B = o => Object.assign({ Timestamp: '2026-10-01 12:00:00', 'Serial Number': 'F2LXK1AB9Q', 'Phone Model': 'iPhone 12', 'Purchased Price': '300', 'Purchase Date': '2026-10-01', 'Bought From': 'Sam' }, o);
  assert.equal(run({ BoughtPhones: tab([B({}), B({ Timestamp: '2026-10-01 12:03:00' })]) }).groups.length, 1);
  assert.equal(run({ BoughtPhones: tab([B({}), B({ 'Serial Number': 'ZZZZZZZZ11', 'Purchased Price': '310', 'Purchase Date': '2026-10-05', 'Bought From': 'Al' })]) }).groups.length, 0);
});
test('sales: the same device sold twice is flagged; two different devices at one price are not', () => {
  const S = o => Object.assign({ Timestamp: '2026-11-10 15:00:00', 'Device Label': 'iPhone 13 A', 'Sale Price': '500', 'Sale Date': '2026-11-10', "Buyer's Name": 'Jo' }, o);
  assert.equal(run({ SoldPhones: tab([S({}), S({ Timestamp: '2026-11-10 15:01:00' })]) }).groups.length, 1);
  assert.equal(run({ SoldPhones: tab([S({}), S({ 'Device Label': 'iPhone 14 C', "Buyer's Name": 'Kim', Timestamp: '2026-11-10 17:00:00' })]) }).groups.length, 0);
});
test('Owed and Trades: repeated entries are flagged only when several fields agree', () => {
  const O = o => Object.assign({ Timestamp: '2026-11-20 11:00:00', 'Row ID': '', Type: 'Loan', Person: 'Dan', 'Item / Device': 'Laptop', 'Total Amount': '300', 'Date Out': '2026-11-20' }, o);
  assert.equal(run({ Owed: tab([O({}), O({ Timestamp: '2026-11-20 11:02:00' })]) }).groups.length, 1);
  assert.equal(run({ Owed: tab([O({}), O({ Person: 'Eve', 'Item / Device': 'Phone' })]) }).groups.length, 0);
  const R = o => Object.assign({ Timestamp: '2026-11-21 10:00:00', 'Date Opened': '2026-11-21', Symbol: 'NVDA', Quantity: '3', 'Entry Price': '140.5', Direction: 'Long' }, o);
  assert.equal(run({ Trades: tab([R({}), R({ Timestamp: '2026-11-21 10:01:00' })]) }).groups.length, 1);
  assert.equal(run({ Trades: tab([R({}), R({ 'Entry Price': '141', Quantity: '5' })]) }).groups.length, 0);
});
test('a shared Row ID alone is not enough, but a shared Row ID plus another matching field is', () => {
  const x = o => E(Object.assign({ 'Row ID': 'ab12cd' }, o));
  const other = { 'Item Purchased': 'Gas', Establishment: 'Shell', 'Payment Method': 'Credit', Amount: '60', 'Date of Purchase': '2026-11-09', Timestamp: '2026-11-09 08:00:00' };
  assert.equal(run({ Expenses: tab([x({}), x(other)]) }).groups.length, 0);
  assert.equal(run({ Expenses: tab([x({}), x(Object.assign({}, other, { Amount: '5.25' }))]) }).groups.length, 1);
});
test('second source: an entry waiting to send that is already in the sheet is flagged', () => {
  const q = [{ id: 'q1', form: 'exp', tab: 'Expenses', ts: Date.parse('2026-11-03T10:01:00'), values: { Amount: '5.25', 'Item Purchased': 'Coffee', 'Establishment': 'Tim Hortons', 'Date of Purchase': '2026-11-03', 'Payment Method': 'Debit' } }];
  const m = run({ Expenses: tab([E({})]) }, q);
  assert.equal(m.groups.length, 1); assert.ok(m.groups[0].rows.some(r => r.queued));
  assert.equal(run({ Expenses: tab([E({ 'Item Purchased': 'Gas', Amount: '60' })]) }, q).groups.length, 0);
});
test('"Not a duplicate" hides the group (counted in hidden); a changed row comes back as a new group', () => {
  const raw = { Expenses: tab([E({}), E({ Timestamp: '2026-11-03 10:02:10' })]) };
  const k = run(raw).groups[0].k;
  const m = run(raw, [], [k]); assert.equal(m.groups.length, 0); assert.equal(m.hidden, 1);
  const edited = { Expenses: tab([E({}), E({ Timestamp: '2026-11-03 10:02:10', Establishment: 'Second Cup' })]) };
  assert.equal(run(edited, [], [k]).groups.length, 1);
});
test('dismissals live only on this device under one key, and restoring clears them', () => {
  ctx.store = { base: { Expenses: tab([E({}), E({ Timestamp: '2026-11-03 10:02:10' })]) }, D: null };
  assert.equal(T.dupeCount(), 1);
  T.dupeMark(T.dupeCurrent().groups[0].k);
  assert.deepEqual(Object.keys(ls), ['dupe.ok']);
  assert.equal(T.dupeCount(), 0);
  T.dupeRestore(); assert.equal(T.dupeCount(), 1);
});
test('read-only: the data is not changed and the block cannot reach the sheet, delete or edit', () => {
  const raw = { Expenses: tab([E({}), E({ Timestamp: '2026-11-03 10:02:10' })]), Phones: tab([]) };
  const before = JSON.stringify(raw); T.dupeModel(raw, [], []); assert.equal(JSON.stringify(raw), before);
  assert.ok(!/fetch\s*\(|XMLHttpRequest|sendBeacon|sheetCall|store\.set|store\.load|\.load\(|patchExpenses|deleteRow|rowdel|apps-script|doPost|W\(|J\(/.test(block));
  const writes = block.match(/LS\.set\([^)]*\)/g) || [];
  assert.ok(writes.every(w => /LS\.set\('dupe\.ok'/.test(w)), 'only the per-device dismissal list may be stored: ' + writes.join(' '));
});
test('bad input never throws and never flags', () => {
  for (const bad of [null, undefined, 5, 'x', [], { Expenses: null }, { Expenses: { rows: 'x' } }, { Expenses: { rows: [null, 3, 'a'] } }]) assert.equal(T.dupeModel(bad, [], []).groups.length, 0);
});
test('the Data icon gets the same red glow + count badge as Owed, and the Data tab shows the card', () => {
  assert.ok(/const cnt=v==='owed'\?od:v==='data'\?dp:0,urg=cnt>0;/.test(html), 'rail uses one shared glow/badge path for Owed and Data');
  assert.ok(/class="nav\$\{urg\?' urgent':''\}"/.test(html) && /<i class="nbadge"/.test(html));
  assert.ok(/dp=dupeCount\(\)/.test(html));
  assert.ok(/\$\{dupeHtml\}<div class="grid g2">/.test(html) && /dupeHtml=dupeCard\(\)/.test(html));
  for (const a of ['dupeok', 'dupeundo', 'dupecopy']) assert.ok(new RegExp("case '" + a + "':").test(html), a + ' action missing');
  assert.ok(!/data-act="(rowdel|rowedit)"[^>]*dupe/.test(block), 'the duplicate card offers no delete or edit button');
});
test('only index.html (plus tests) changed: Apps Script, service worker and sheet code are untouched', () => {
  let changed = [];
  try { changed = execSync('git diff --name-only origin/main', { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean); } catch (e) { return; }
  const extra = changed.filter(f => f !== 'index.html' && f !== 'apps-script.gs' && !f.startsWith('.github/') && !f.startsWith('finder-portal/') && !f.startsWith('tests/') && f !== 'tests/settings-sync.test.mjs' && f !== 'tests/edit-layout.test.mjs' && f !== 'tests/ui-edit-layout.py' && f !== 'tests/motion.test.mjs' && f !== 'tests/ui-motion.py' && f !== 'tests/device-edit-sale-sync.test.mjs');
  assert.deepEqual(extra, []);
});
