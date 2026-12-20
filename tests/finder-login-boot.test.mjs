// Run with: node tests/finder-login-boot.test.mjs
// Speed: a sign-in that asks for it (wantBoot) carries the first screens in the same answer; one that does not ask gets exactly what it always got;
// and a failure while building those screens never stops the sign-in.
import assert from 'node:assert/strict';
import { makeEnv } from './helpers/finder-mock.mjs';

let passed = 0;
function t(name, fn) { fn(); passed++; console.log('ok -', name); }
function setup() {
  const env = makeEnv();
  env.ctx.setAdminPassword('correct-horse-battery');
  const adm = env.post({ action: 'admin_login', password: 'correct-horse-battery' }).token;
  const a = env.post({ action: 'admin_add_finder', token: adm, name: 'Sam' });
  env.post({ action: 'activate', inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok' });
  return { env, adm, fid: a.finderId };
}

t('a scout sign-in that asks gets the first screens with it', () => {
  const s = setup();
  const r = s.env.post({ action: 'login', finderId: s.fid, password: 'my-own-password-1', wantBoot: true });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.boot && r.boot.ok, true);
  for (const k of ['announcements', 'my_finds', 'my_payouts', 'profile', 'price_guide']) assert.ok(r.boot[k], 'missing ' + k);
  assert.equal(s.env.post({ action: 'my_finds', token: r.token }).ok, true);   // and the session still works
});

t('a sign-in that does not ask gets no extra data (old pages are unchanged)', () => {
  const s = setup();
  const r = s.env.post({ action: 'login', finderId: s.fid, password: 'my-own-password-1' });
  assert.equal(r.ok, true); assert.equal(r.boot, undefined);
  const w = s.env.post({ action: 'admin_login', password: 'correct-horse-battery' });
  assert.equal(w.ok, true); assert.equal(w.boot, undefined);
});

t('an admin sign-in that asks gets the main five admin screens, and the other screens come from a second request', () => {
  const s = setup();
  const r = s.env.post({ action: 'admin_login', password: 'correct-horse-battery', wantBoot: true });
  assert.equal(r.ok, true); assert.equal(r.boot && r.boot.ok, true);
  for (const k of ['admin_finds', 'admin_payouts', 'admin_finders', 'admin_avail', 'admin_scoreboard']) assert.ok(r.boot[k], 'missing ' + k);
  assert.equal(r.boot.price_guide, undefined);
  const rest = s.env.post({ action: 'admin_boot', token: r.token, rest: true });
  assert.equal(rest.ok, true);
  for (const k of ['admin_finds_all', 'price_guide']) assert.ok(rest[k], 'missing ' + k);
  assert.equal(rest.admin_payouts, undefined);
});

t('a wrong password never gets data, even when it asks', () => {
  const s = setup();
  const r = s.env.post({ action: 'login', finderId: s.fid, password: 'nope-nope-nope', wantBoot: true });
  assert.equal(r.ok, false); assert.equal(r.boot, undefined);
  const w = s.env.post({ action: 'admin_login', password: 'wrong-wrong-wrong', wantBoot: true });
  assert.equal(w.ok, false); assert.equal(w.boot, undefined);
});

console.log(passed + ' tests passed');
