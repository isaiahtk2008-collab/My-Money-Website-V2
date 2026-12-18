// Run with: node tests/finder-notification-dock.test.mjs
// Checks the admin notification dock's counts: what is waiting is read only from screens already on the device, payout requests, disputes, leads and
// price suggestions stay until handled, a scout's payment message goes away once marked seen, and the on/off switch defaults to on.
import vm from 'node:vm'; import fs from 'node:fs'; import assert from 'node:assert/strict';

const src = fs.readFileSync(new URL('../finder-portal/finder-app.js', import.meta.url), 'utf8')
  .replace('window.FinderApp = {', 'window.__t = { noteItems, noteOn, noteSetOn, noteMarkSeen, noteSeen, peek, S, CACHE, cacheKey };\nwindow.FinderApp = {');
const store = {}, win = {}, calls = [];
const ctx = {
  window: win, console, navigator: {}, document: { addEventListener() {} }, sessionStorage: {}, location: { search: '', hostname: 'x.test' },
  localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
  Date, AbortController, URLSearchParams, setTimeout, clearTimeout, fetch: async () => { calls.push(1); return { status: 200, text: async () => '{"ok":true}' }; },
};
vm.runInNewContext(src, ctx);
const R = win.__t, plain = x => JSON.parse(JSON.stringify(x));
const put = (a, d, j) => R.CACHE.set(R.cacheKey(a, d), { t: Date.now(), j: JSON.stringify(j) });
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok -', name); };

t('nothing is waiting when no screens are on the device, and nothing is requested', () => {
  const o = plain(R.noteItems());
  assert.deepEqual(o.n, { pay: 0, msg: 0, proof: 0, lead: 0, sugg: 0 }); assert.equal(calls.length, 0);
});
put('admin_payouts', undefined, { ok: true,
  finders: [{ finderId: 'F1', name: 'Nadia Younes', username: 'nadia', request: { amount: 85, email: 'n@example.com', at: '2026-12-18T10:00:00Z' } }, { finderId: 'F2', name: 'Marcus' }],
  payments: [
    { id: 'P1', finderId: 'F2', name: 'Marcus', amount: 30, status: 'Disputed', reason: 'Not received', disputedAt: '2026-12-18T09:00:00Z', messages: [] },
    { id: 'P2', finderId: 'F1', name: 'Nadia Younes', amount: 20, status: 'Confirmed', messages: [{ fromAdmin: false, at: '2026-12-18T11:00:00Z', text: 'Sent the screenshot' }] },
    { id: 'P3', finderId: 'F1', name: 'Nadia Younes', amount: 10, status: 'Confirmed', messages: [{ fromAdmin: false, at: '2026-12-17T11:00:00Z', text: 'hi' }, { fromAdmin: true, at: '2026-12-17T12:00:00Z', text: 'ok' }] }] });
put('admin_finds', { status: 'Pending' }, { ok: true, counts: { Pending: 11 }, finds: [{ 'Find ID': 'L1', Model: 'iPhone 13', 'Finder Name': 'Nadia', 'Asking Price': '380', 'Submitted At': '2026-12-18T08:00:00Z' }] });
put('price_guide', undefined, { ok: true, requests: [{ id: 'R1', model: 'iPhone 13 128GB', lo: 290, hi: 320, status: 'pending', name: 'Priya', at: '2026-12-18T07:00:00Z' }, { id: 'R2', model: 'Old', status: 'accepted' }] });

t('each kind of alert is counted from the screens already on the device', () => {
  const o = plain(R.noteItems());
  assert.deepEqual(o.n, { pay: 1, msg: 1, proof: 1, lead: 11, sugg: 1 });
  assert.equal(o.pay[0].sub, '$85 · n@example.com'); assert.equal(o.proof[0].title, 'Marcus disputed a $30 payment');
  assert.equal(o.msg[0].id, 'm|P2|2026-12-18T11:00:00Z');   // P3 was last answered by the admin, so it is not waiting
  assert.equal(o.lead[0].title, 'iPhone 13'); assert.equal(calls.length, 0);
});
t('a payment message leaves the list once marked seen, the others stay', () => {
  R.noteMarkSeen('m|P2|2026-12-18T11:00:00Z');
  const o = plain(R.noteItems()); assert.equal(o.n.msg, 0); assert.equal(o.n.pay, 1); assert.equal(o.n.proof, 1);
});
t('payout requests close only when the request is gone from the payouts screen', () => {
  put('admin_payouts', undefined, { ok: true, finders: [{ finderId: 'F1', name: 'Nadia Younes' }], payments: [] });
  const o = plain(R.noteItems()); assert.equal(o.n.pay, 0); assert.equal(o.n.proof, 0);
});
t('the bubbles switch is on by default, saved on this device, and turns back on', () => {
  assert.equal(R.noteOn(), true); R.noteSetOn(false); assert.equal(R.noteOn(), false); assert.equal(store['fp.notify'], 'off');
  R.noteSetOn(true); assert.equal(R.noteOn(), true); assert.equal('fp.notify' in store, false);
});
console.log(n + ' checks passed');
