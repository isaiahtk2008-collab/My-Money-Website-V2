// Run with: node tests/finder-speed-check.test.mjs
// Speed check: every call to the sheet is timed (name and milliseconds only), screens opened from the device are only counted, the list is capped at 50,
// the wake-up "ping" is sent at most every 4 minutes, slow writes are counted while they wait, and a save marks screens old instead of wiping them.
import vm from 'node:vm'; import fs from 'node:fs'; import assert from 'node:assert/strict';

let now = 1_000_000_000_000, calls = [], answers = {}, gate = null;
class FakeDate extends Date { static now() { return now; } }
const src = fs.readFileSync(new URL('../finder-portal/finder-app.js', import.meta.url), 'utf8')
  .replace('window.FinderApp = {', 'window.__t = { api, peek, warmScript, softStale, SPEED, SPEED_HITS, S, CACHE, writing: () => WRITING, sent: [] };\nwindow.FinderApp = {');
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
const R = win.__t;
let n = 0;
const t = async (name, fn) => { calls = []; gate = null; R.CACHE.clear(); R.SPEED.length = 0; R.SPEED_HITS.n = 0; R.S.token = 'tok'; R.S.role = 'finder'; R.S.asFinder = ''; await fn(); n++; console.log('ok -', name); };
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
console.log(n + ' tests passed');
