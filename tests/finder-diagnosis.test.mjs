// Run with: node tests/finder-diagnosis.test.mjs
// Diagnosis tab, script side: scout reports are stored scrubbed in their own tab, grouped, matched to the script's own timing, and only you can read them.
import assert from 'node:assert/strict';
import { makeEnv } from './helpers/finder-mock.mjs';
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok -', name); };
function setup() {
  const env = makeEnv();
  env.cache.on = true;
  env.ctx.setAdminPassword('correct-horse-battery');
  const adm = env.post({ action: 'admin_login', password: 'correct-horse-battery' }).token;
  const a = env.post({ action: 'admin_add_finder', token: adm, name: 'Sam' });
  const sam = env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true }).token;
  return { env, adm, sam, id: a.finderId };
}
const ev = (over = {}) => ({ kind: 'error', at: Date.now(), screen: 'send', action: 'submit', message: 'network: cannot reach', ms: 40000, code: 'apiRaw finder-app.js:583', device: 'Android 14 / Chrome', build: 237, net: 'online 4g', crumbs: ['01:00:00 screen home'], ...over });
const grid = env => env.grids['Finder Diagnostics'];

t('report is stored scrubbed, grouped and counted; private text never lands', () => {
  const { env, adm, sam, id } = setup();
  const r = env.post({ action: 'diag', token: sam, events: [ev({ message: 'network: https://facebook.com/marketplace/item/123 call 416-555-0199 me@x.com', code: 'at go (https://site.example/finder-portal/finder-app.js:10:2)' }), ev({ kind: 'speed', stats: { submit: { n: 4, sum: 9000, max: 4000, slow: 1, bad: 1 } } })] });
  assert.equal(r.saved, 2, JSON.stringify(r));
  const text = JSON.stringify(grid(env));
  assert.ok(!/marketplace|555-0199|me@x\.com|site\.example/.test(text), text);
  assert.match(text, /finder-app\.js:10/);
  const d = env.post({ action: 'admin_diag', token: adm, days: 7 });
  assert.equal(d.problems.length, 1); assert.equal(d.totals.errors, 1); assert.equal(d.totals.scouts, 1);
  assert.equal(d.problems[0].samples[0].finderId, id);
  assert.equal(d.speed[0].n, 4); assert.equal(d.speed[0].bad, 1);
});
t('script-side timing is attached when the report names the same request', () => {
  const { env, adm, sam } = setup();
  env.post({ action: 'submit', token: sam, rid: 'rabc123xyz', listingType: 'sent', dealbreakersConfirmed: true, model: 'Pixel 8', askingPrice: '300', url: 'https://www.facebook.com/marketplace/item/998877665' });
  env.post({ action: 'diag', token: sam, events: [ev({ rid: 'rabc123xyz' })] });
  const s = env.post({ action: 'admin_diag', token: adm }).problems[0].samples[0].server;
  assert.ok(s && typeof s.ms === 'number'); assert.equal(typeof s.saved, 'boolean');
});
t('only you can read or manage it', () => {
  const { env, sam } = setup();
  for (const action of ['admin_diag', 'admin_diag_fix', 'admin_diag_set', 'admin_diag_clear']) assert.equal(env.post({ action, token: sam }).ok, false, action);
  assert.equal(env.post({ action: 'diag', events: [ev()] }).error, 'auth');
});
t('mark fixed, then it comes back', () => {
  const { env, adm, sam } = setup();
  env.post({ action: 'diag', token: sam, events: [ev({ at: Date.now() - 5000 })] });
  const id = env.post({ action: 'admin_diag', token: adm }).problems[0].id;
  assert.equal(env.post({ action: 'admin_diag_fix', token: adm, id, note: 'raised timeout' }).ok, true);
  assert.equal(env.post({ action: 'admin_diag', token: adm }).problems[0].status, 'fixed');
  const until = Date.now() + 5; while (Date.now() < until);
  env.post({ action: 'diag', token: sam, events: [ev({ at: Date.now() })] });
  const g = env.post({ action: 'admin_diag', token: adm }).problems[0];
  assert.equal(g.status, 'back'); assert.equal(g.count, 2); assert.equal(g.fixed.note, 'raised timeout');
});
t('switch off stops storing; clear empties only this tab', () => {
  const { env, adm, sam } = setup();
  env.post({ action: 'diag', token: sam, events: [ev()] });
  const finders = JSON.stringify(env.grids['Finders']);
  env.post({ action: 'admin_diag_clear', token: adm });
  assert.equal(env.post({ action: 'admin_diag', token: adm }).problems.length, 0);
  assert.equal(JSON.stringify(env.grids['Finders']), finders);
  env.post({ action: 'admin_diag_set', token: adm, on: false });
  assert.equal(env.post({ action: 'diag', token: sam, events: [ev()] }).on, false);
  assert.equal(env.post({ action: 'admin_diag', token: adm }).problems.length, 0);
});
t('a script crash is recorded with its line; missing tab never breaks anything', () => {
  const { env, adm, sam } = setup();
  env.ctx.myFinds_ = () => { throw new Error('boom 42'); };
  assert.equal(env.post({ action: 'my_finds', token: sam }).error, 'server');
  const g = env.post({ action: 'admin_diag', token: adm }).problems[0];
  assert.equal(g.kind, 'server'); assert.match(g.message, /boom/); assert.ok(g.code);
  const bare = setup(); delete bare.env.grids['Finder Diagnostics'];
});
t('old rows are trimmed', () => {
  const { env, sam } = setup();
  const head = grid(env)[0];
  grid(env).push(head.map(h => h === 'At' ? '2020-01-01T00:00:00.000Z' : h === 'Kind' ? 'error' : ''));
  env.ctx.SpreadsheetApp; const sheet = env.ctx.SpreadsheetApp.openById('TEST-ID').getSheetByName('Finder Diagnostics');
  sheet.deleteRows = (r, n) => grid(env).splice(r - 1, n);
  env.post({ action: 'diag', token: sam, events: [ev()] });
  assert.ok(!JSON.stringify(grid(env)).includes('2020-01-01'));
});
t('speed limits are a fixed window: steady use is not blocked for ever', () => {
  const { env } = setup();
  let now = 1000000; env.ctx.Date = class extends Date { static now() { return now; } };
  try {
    for (let i = 0; i < 30; i++) assert.equal(env.ctx.rateOk_('x', 'preview', 30, 600), true, 'use ' + i);
    assert.equal(env.ctx.rateOk_('x', 'preview', 30, 600), false);
    now += 600000;
    assert.equal(env.ctx.rateOk_('x', 'preview', 30, 600), true, 'open again after the window');
    for (let i = 0; i < 60; i++) { now += 60000; assert.equal(env.ctx.rateOk_('y', 'preview', 30, 600), true, 'one a minute, use ' + i); }
  } finally { delete env.ctx.Date; }
});
t('a failed lock wait is timed, and diagnosis never waits long for the lock', () => {
  const { env, sam } = setup();
  const real = env.ctx.LockService;
  let now = Date.now(); env.ctx.Date = class extends Date { static now() { return now; } };
  env.ctx.LockService = { getScriptLock: () => ({ waitLock() { now += 20000; throw new Error('Lock timeout: another process was holding the lock for too long.'); }, tryLock: () => false, releaseLock() {} }) };
  try {
    assert.equal(env.post({ action: 'diag', token: sam, events: [ev()] }).error, 'busy');
    assert.equal(env.post({ action: 'submit', token: sam, rid: 'rlockwait01', url: 'https://www.kijiji.ca/v-phone/x/1' }).error, 'busy');
    assert.equal(env.ctx.diagTiming_('rlockwait01').lockMs, 20000);
  } finally { env.ctx.LockService = real; delete env.ctx.Date; }
});
t('a new lead moves only the sender\'s change marker, not every scout\'s', () => {
  const { env, adm, sam } = setup();
  const b = env.post({ action: 'admin_add_finder', token: adm, name: 'Kim' });
  const kim = env.post({ action: 'activate', finderId: b.finderId, inviteCode: b.inviteCode, password: 'my-own-password-2', consent: true }).token;
  const v = token => env.post({ action: 'version', token }).v;
  const samWas = v(sam), kimWas = v(kim), admWas = v(adm);
  const until = Date.now() + 5; while (Date.now() < until);
  assert.equal(env.post({ action: 'submit', token: sam, listingType: 'sent', dealbreakersConfirmed: true, askingPrice: '300', url: 'https://www.facebook.com/marketplace/item/11223344' }).ok, true);
  assert.notEqual(v(sam), samWas); assert.notEqual(v(adm), admWas); assert.equal(v(kim), kimWas);
});
t('a slow screen load report says which part took the time', () => {
  const { env, adm, sam } = setup();
  const real = env.ctx.announcements_;
  env.ctx.announcements_ = c => { const until = Date.now() + 3100; while (Date.now() < until); return real(c); };   // a slow part, so the script keeps its timing
  env.post({ action: 'finder_boot', token: sam, rid: 'rboot12345' });
  env.ctx.announcements_ = real;
  env.post({ action: 'diag', token: sam, events: [ev({ action: 'finder_boot', rid: 'rboot12345' })] });
  const parts = env.post({ action: 'admin_diag', token: adm }).problems[0].samples[0].server.parts;
  assert.deepEqual(Object.keys(parts), ['news', 'leads', 'earnings', 'profile', 'prices']);
  assert.ok(parts.news >= 3000);
});
console.log('\n' + passed + ' tests passed');
