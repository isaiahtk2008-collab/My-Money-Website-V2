// Run with: node tests/finder-client-speed.test.mjs
// Checks the finder site's read cache: stale-while-revalidate, cache never refilled by an out-of-date read, exact-only screens always asking the server,
// the Queue chips being cut from the full list only when that list is complete, and tab counters that send no request when data is already on the device.
import vm from 'node:vm'; import fs from 'node:fs'; import assert from 'node:assert/strict';

let now = 1_000_000_000_000, calls = [], answers = {}, gate = null;
class FakeDate extends Date { static now() { return now; } }
const src = fs.readFileSync(new URL('../finder-portal/finder-app.js', import.meta.url), 'utf8')
  .replace('window.FinderApp = {', 'window.__t = { api, peek, sameData, deriveFinds, warmAllLeads, clearCache, S, CACHE, setLeads: n => { LEADS_N = n; } };\nwindow.FinderApp = {');
const win = {};
const ctx = {
  window: win, console, navigator: {}, document: { addEventListener() {} }, localStorage: {}, sessionStorage: {}, location: { search: '', hostname: 'x.test' },
  Date: FakeDate, AbortController, URLSearchParams, setTimeout, clearTimeout,
  fetch: async (url, opt) => {
    const b = JSON.parse(opt.body); calls.push(b.action);
    if (gate) await gate;
    const a = answers[b.action];
    return { status: 200, text: async () => JSON.stringify(typeof a === 'function' ? a(b) : a || { ok: true }) };
  },
};
vm.runInNewContext(src, ctx);
const R = win.__t, plain = x => (x == null ? x : JSON.parse(JSON.stringify(x)));   // objects made inside the page have their own Array type; compare plain copies
const T = Object.assign({}, R, { api: async (...a) => plain(await R.api(...a)), peek: (...a) => plain(R.peek(...a)), deriveFinds: (...a) => plain(R.deriveFinds(...a)) });
let n = 0;
const t = async (name, fn) => { calls = []; gate = null; T.CACHE.clear(); T.S.token = 'tok'; T.S.role = 'finder'; T.S.asFinder = ''; await fn(); n++; console.log('ok -', name); };
const tick = () => new Promise(r => setTimeout(r, 5));

await t('a fresh copy is served with no request', async () => {
  answers.my_finds = { ok: true, finds: [1] };
  await T.api('my_finds'); await T.api('my_finds');
  assert.deepEqual(calls, ['my_finds']);
});
await t('a copy older than 2 minutes opens at once and is refreshed behind the scenes', async () => {
  answers.my_finds = { ok: true, finds: [1] };
  await T.api('my_finds');
  now += 130_000; answers.my_finds = { ok: true, finds: [1, 2] };
  const got = await T.api('my_finds');
  assert.deepEqual(got.finds, [1]);                       // the old copy, instantly
  await tick();
  assert.deepEqual(calls, ['my_finds', 'my_finds']);     // one quiet refresh
  assert.deepEqual((await T.api('my_finds')).finds, [1, 2]);
  assert.equal(calls.length, 2);                          // and now it is fresh again
});
await t('two quick screens do not start two refreshes', async () => {
  answers.my_finds = { ok: true, finds: [1] };
  await T.api('my_finds'); now += 130_000;
  let open; gate = new Promise(r => { open = r; });
  await T.api('my_finds'); await T.api('my_finds');
  open(); await tick();
  assert.equal(calls.filter(c => c === 'my_finds').length, 2);
});
await t('an old copy (11 minutes) still opens at once and refreshes behind it', async () => {
  answers.my_finds = { ok: true, finds: [1] };
  await T.api('my_finds'); now += 11 * 60_000; answers.my_finds = { ok: true, finds: [9] };
  assert.deepEqual((await T.api('my_finds')).finds, [1]); await tick();
  assert.deepEqual(T.peek('my_finds').finds, [9]);
});
await t('exact-only screens (free meetup times, one lead) never use an old copy', async () => {
  answers.meet_slots = { ok: true, slots: ['a'] };
  await T.api('meet_slots', { x: 1 }); now += 130_000; answers.meet_slots = { ok: true, slots: ['b'] };
  assert.deepEqual((await T.api('meet_slots', { x: 1 })).slots, ['b']);
  answers.get_find = { ok: true, v: 1 }; await T.api('get_find', { id: 'F1' }); now += 130_000; answers.get_find = { ok: true, v: 2 };
  assert.equal((await T.api('get_find', { id: 'F1' })).v, 2);
});
await t('a read that was in flight while something was saved never refills the cache with old data', async () => {
  answers.my_finds = { ok: true, finds: ['old'] };
  let open; gate = new Promise(r => { open = r; });
  const slow = T.api('my_finds');
  T.clearCache();                                         // a save finished meanwhile
  open(); await slow;
  assert.equal(T.peek('my_finds'), null);
});
await t('a failed refresh keeps the old copy and shows no error', async () => {
  answers.my_finds = { ok: true, finds: [1] };
  await T.api('my_finds'); now += 130_000; answers.my_finds = { ok: false, error: 'server' };
  assert.deepEqual((await T.api('my_finds')).finds, [1]); await tick();
  assert.deepEqual(T.peek('my_finds').finds, [1]);
});
await t('peek reads what is on the device and never asks the server', async () => {
  assert.equal(T.peek('announcements'), null);
  answers.announcements = { ok: true, items: [] }; await T.api('announcements'); calls = [];
  now += 5 * 60_000; assert.deepEqual(T.peek('announcements'), { ok: true, items: [] }); assert.equal(calls.length, 0);
});
const L = (id, st, bought) => ({ 'Find ID': id, 'Status': st, 'Purchased': bought ? 'yes' : '' });
await t('Queue chips are cut from the full list when it is complete', async () => {
  T.S.role = 'admin';
  answers.admin_finds = { ok: true, counts: { Pending: 2 }, allCount: 4, more: false, total: 4, finds: [L('a', 'Pending'), L('b', 'Rejected'), L('c', 'Accepted', true), L('d', 'Pending')] };
  await T.api('admin_finds', { status: '' });
  assert.deepEqual(T.deriveFinds('Pending').finds.map(x => x['Find ID']), ['a', 'd']);
  assert.deepEqual(T.deriveFinds('Bought').finds.map(x => x['Find ID']), ['c']);
  assert.equal(T.deriveFinds('Pending').total, 2);
  assert.equal(T.deriveFinds('All'), null);
});
await t('Queue chips ask the server when the full list is cut off at the cap, or not loaded', async () => {
  T.S.role = 'admin';
  assert.equal(T.deriveFinds('Pending'), null);
  answers.admin_finds = { ok: true, more: true, total: 400, finds: [L('a', 'Pending')] };
  await T.api('admin_finds', { status: '' });
  assert.equal(T.deriveFinds('Pending'), null);
});
await t('changing the derived list never changes the stored copy', async () => {
  T.S.role = 'admin';
  answers.admin_finds = { ok: true, counts: {}, more: false, finds: [L('a', 'Pending')] };
  await T.api('admin_finds', { status: '' });
  T.deriveFinds('Pending').finds.length = 0;
  assert.equal(T.deriveFinds('Pending').finds.length, 1);
});
await t('the full list is only fetched in the background when there are 300 leads or fewer', async () => {
  T.S.role = 'admin'; answers.admin_finds = { ok: true, finds: [], more: false };
  T.setLeads(null); T.warmAllLeads(); await tick(); assert.equal(calls.length, 0);
  T.setLeads(500); T.warmAllLeads(); await tick(); assert.equal(calls.length, 0);
  T.setLeads(40); T.warmAllLeads(); await tick(); assert.deepEqual(calls, ['admin_finds']);
  T.warmAllLeads(); await tick(); assert.equal(calls.length, 1);   // already loaded
});
await t('a "seen" write keeps the scout\'s screens on show instead of deleting them (no 3 second wait on the next tap)', async () => {
  answers.my_payouts = { ok: true, game: { visitDue: true }, v: 1 }; answers.announcements = { ok: true, items: [1] };
  await T.api('my_payouts'); await T.api('announcements'); calls.length = 0;
  await T.api('game_seen', { visit: true }); await T.api('news_seen', { ids: ['a'] });
  let open; gate = new Promise(r => { open = r; });                     // the sheet is slow: if a tap waited on it, this would hang
  const got = await Promise.race([T.api('my_payouts'), new Promise(r => setTimeout(() => r('WAITED'), 50))]);
  assert.notEqual(got, 'WAITED'); assert.equal(got.v, 1);
  const news = await Promise.race([T.api('announcements'), new Promise(r => setTimeout(() => r('WAITED'), 50))]);
  assert.notEqual(news, 'WAITED');
  open(); await tick();
});
await t('markers that DO change the screen (tour card, celebrations) still reload before showing', async () => {
  answers.profile = { ok: true, v: 1 }; answers.my_payouts = { ok: true, v: 1 };
  await T.api('profile'); await T.api('my_payouts');
  await T.api('tour_seen', { lesson: 'x' }); await T.api('game_seen', { celebrate: 'lvl2' });
  answers.profile = { ok: true, v: 2 }; answers.my_payouts = { ok: true, v: 2 };
  assert.equal((await T.api('profile')).v, 2); assert.equal((await T.api('my_payouts')).v, 2);
});
await t('a change the scout must see at once (a new goal) still drops the old copy', async () => {
  answers.my_payouts = { ok: true, v: 1 };
  await T.api('my_payouts'); answers.set_goal = { ok: true }; await T.api('set_goal', { name: 'x' });
  answers.my_payouts = { ok: true, v: 2 };
  assert.equal((await T.api('my_payouts')).v, 2);
});
await t('a refresh that only flips the visit marker is not a change; a real difference is', async () => {
  const a = JSON.stringify({ ok: true, game: { visitDue: true, points: 5 } });
  assert.equal(T.sameData(a, JSON.stringify({ ok: true, game: { visitDue: false, points: 5 } })), true);
  assert.equal(T.sameData(a, JSON.stringify({ ok: true, game: { visitDue: true, points: 6 } })), false);
});
console.log(n + ' tests passed');
