// Run with: node tests/finder-speed-check.test.mjs
// Speed check: every call to the sheet is timed (name and milliseconds only), screens opened from the device are only counted, the list is capped at 50,
// the wake-up "ping" is sent at most every 4 minutes, slow writes are counted while they wait, and a save marks screens old instead of wiping them.
import vm from 'node:vm'; import fs from 'node:fs'; import assert from 'node:assert/strict';

let now = 1_000_000_000_000, calls = [], bodies = [], answers = {}, gate = null;
class FakeDate extends Date { static now() { return now; } }
const src = fs.readFileSync(new URL('../finder-portal/finder-app.js', import.meta.url), 'utf8')
  .replace('window.FinderApp = {', 'window.__t = { api, peek, warmScript, softStale, SPEED, SPEED_HITS, S, CACHE, writing: () => WRITING, sent: [] };\nwindow.FinderApp = {');
const win = {};
const ctx = {
  window: win, console, navigator: {}, document: { addEventListener() {} }, localStorage: {}, sessionStorage: {}, location: { search: '', hostname: 'x.test' },
  Date: FakeDate, AbortController, URLSearchParams, setTimeout, clearTimeout,
  fetch: async (url, opt) => {
    const b = JSON.parse(opt.body); calls.push(b.action); bodies.push(b);
    if (gate) await gate;
    const a = answers[b.action];
    return { status: 200, text: async () => JSON.stringify(typeof a === 'function' ? a(b) : a || { ok: true }) };
  },
};
vm.runInNewContext(src, ctx);
const R = win.__t;
let n = 0;
const t = async (name, fn) => { calls = []; bodies = []; gate = null; R.CACHE.clear(); R.SPEED.length = 0; R.SPEED_HITS.n = 0; R.S.token = 'tok'; R.S.role = 'finder'; R.S.asFinder = ''; await fn(); n++; console.log('ok -', name); };
const tick = () => new Promise(r => setTimeout(r, 5));

await t('a call to the sheet is timed by name; a screen served from the device is only counted', async () => {
  answers.my_finds = { ok: true, finds: [1] };
  await R.api('my_finds'); await R.api('my_finds');
  assert.equal(R.SPEED.length, 1); assert.equal(R.SPEED[0].a, 'my_finds'); assert.equal(R.SPEED[0].ok, true); assert.equal(typeof R.SPEED[0].ms, 'number');
  assert.equal(R.SPEED_HITS.n, 1);
  assert.deepEqual(Object.keys(R.SPEED[0]).sort(), ['a', 'ms', 'ok', 't']);   // name, time, result, when: never what was sent
});
await t('only the last 50 calls are kept', async () => {
  answers.version = { ok: true, v: '1' };
  for (let i = 0; i < 60; i++) await R.api('check_dup', { url: 'u' + i });
  assert.equal(R.SPEED.length, 50);
});
await t('the wake-up ping goes out once, then not again for 4 minutes', async () => {
  R.warmScript(true); R.warmScript(); R.warmScript(); await tick();
  assert.equal(calls.filter(c => c === 'ping').length, 1);
  now += 5 * 60_000; R.warmScript(); await tick();
  assert.equal(calls.filter(c => c === 'ping').length, 2);
});
await t('a slow write is counted while it waits, and a quiet one is not', async () => {
  let open; gate = new Promise(r => { open = r; });
  const slow = R.api('set_goal', { x: 1 });
  assert.equal(R.writing(), 1);
  const quiet = R.api('news_seen', { ids: [] });
  assert.equal(R.writing(), 1);
  open(); await slow; await quiet;
  assert.equal(R.writing(), 0);
});
await t('after a save only the screens a lead change affects are refreshed; the rest still open from the device', async () => {
  answers.my_finds = { ok: true, finds: [1] }; answers.price_guide = { ok: true, items: [1] };
  await R.api('my_finds'); await R.api('price_guide'); calls.length = 0;
  R.softStale();
  answers.my_finds = { ok: true, finds: [1, 2] };
  const g = await R.api('price_guide');
  assert.equal(g.ok, true); assert.deepEqual(calls, []);                         // price guide: no trip to the sheet
  const f = await R.api('my_finds');
  assert.deepEqual(JSON.parse(JSON.stringify(f.finds)), [1, 2]);                  // lead list: fresh from the sheet
  assert.deepEqual(calls, ['my_finds']);
});
await t('the Disputes and Receipts screens are remembered, not asked from the sheet on every redraw', async () => {
  R.S.role = 'admin';
  answers.admin_reviews = { ok: true, stats: { open: 0 } }; answers.admin_receipts = { ok: true, senders: [] };
  await R.api('admin_reviews'); await R.api('admin_reviews'); await R.api('admin_receipts'); await R.api('admin_receipts');
  assert.deepEqual(calls, ['admin_reviews', 'admin_receipts']);
});
await t('a settings change reloads only the five main admin screens, never all twelve', async () => {
  R.S.role = 'admin'; answers.admin_boot = { ok: true };
  await R.api('admin_set_settings', { settings: {} });
  await new Promise(r => setTimeout(r, 900));
  const boots = bodies.filter(b => b.action === 'admin_boot');
  assert.equal(boots.length, 1); assert.notEqual(boots[0].full, true);
});
await t('a change the site has no rule for also reloads only the main five', async () => {
  R.S.role = 'admin'; answers.admin_boot = { ok: true };
  await R.api('admin_some_new_action', { x: 1 });
  await new Promise(r => setTimeout(r, 900));
  const boots = bodies.filter(b => b.action === 'admin_boot');
  assert.equal(boots.length, 1); assert.notEqual(boots[0].full, true);
});
await t('the timing the script sends back for a big load is kept for the Speed check card', async () => {
  R.S.role = 'admin'; answers.admin_boot = { ok: true, timing: { payouts: 2100, finds: 300 } };
  await R.api('admin_boot', {}).catch(() => { });
  assert.ok(R.SPEED.some(x => x.a === 'admin_boot (main)'));
});
await t('on the admin side a changed list opens at once from the copy on the device and is refreshed behind it', async () => {
  R.S.role = 'admin'; R.S.asFinder = false;
  answers.admin_payouts = { ok: true, finders: [1] }; await R.api('admin_payouts', undefined, true); calls.length = 0;
  R.softStale();
  answers.admin_payouts = { ok: true, finders: [1, 2] };
  const a = await R.api('admin_payouts');
  assert.deepEqual(JSON.parse(JSON.stringify(a.finders)), [1]);                   // no wait on the sheet
  await new Promise(r => setTimeout(r, 30));
  assert.deepEqual(calls, ['admin_payouts']);                                       // refreshed quietly
  const b = await R.api('admin_payouts');
  assert.deepEqual(JSON.parse(JSON.stringify(b.finders)), [1, 2]);
});
await t('the same screen asked for twice while the first is on its way makes only one call', async () => {
  let open; gate = new Promise(r => { open = r; });
  const a = R.api('profile'), b = R.api('profile'), c = R.api('profile');
  await tick(); open();
  const [x, y, z] = await Promise.all([a, b, c]);
  assert.deepEqual(calls, ['profile']);
  assert.equal(x.ok && y.ok && z.ok, true);
  x.mutated = 1; assert.equal(y.mutated, undefined);                                   // each caller gets its own copy
});
console.log(n + ' tests passed');
