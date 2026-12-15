// Run with: node tests/finder-invite-signup.test.mjs
// Sign-up needs only the invite code: it finds the right account, works once, and wrong or switched-off codes are refused.
import assert from 'node:assert/strict';
import { makeEnv } from './helpers/finder-mock.mjs';

let passed = 0;
function t(name, fn) { fn(); passed++; console.log('ok -', name); }
function setup() {
  const env = makeEnv();
  env.ctx.setAdminPassword('correct-horse-battery');
  const adm = env.post({ action: 'admin_login', password: 'correct-horse-battery' }).token;
  const add = name => env.post({ action: 'admin_add_finder', token: adm, name });
  const join = inviteCode => env.post({ action: 'activate', inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok' });
  return { env, adm, add, join };
}

t('each code opens its own account, typed with spaces or small letters, and only once', () => {
  const s = setup(); const a = s.add('Sam'), b = s.add('Alex');
  const r = s.join(' ' + b.inviteCode.toLowerCase().replace(/(.{5})/, '$1 - ') + ' ');
  assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(r.finderId, b.finderId);
  assert.equal(s.join(b.inviteCode).ok, false);
  assert.equal(s.join(a.inviteCode).finderId, a.finderId);
  assert.equal(s.env.post({ action: 'login', finderId: a.finderId, password: 'my-own-password-1' }).ok, true);
});

t('wrong, empty and switched-off codes are refused', () => {
  const s = setup(); const a = s.add('Sam');
  for (const c of ['', 'ZZZZZZZZZZ', undefined]) assert.equal(s.join(c).ok, false);
  s.env.post({ action: 'admin_set_active', token: s.adm, finderId: a.finderId, active: false });
  assert.equal(s.join(a.inviteCode).ok, false);
});

t('a code made before codes were saved still works', () => {
  const s = setup(); const a = s.add('Sam');
  const g = s.env.grids['Finders'], h = g[0];
  g.find(r => r[h.indexOf('Finder ID')] === a.finderId)[h.indexOf('Invite Code')] = '';
  assert.equal(s.join(a.inviteCode).finderId, a.finderId);
});

t('a reset code signs the same person up again', () => {
  const s = setup(); const a = s.add('Sam'); s.join(a.inviteCode);
  const n = s.env.post({ action: 'admin_reset_finder', token: s.adm, finderId: a.finderId });
  assert.equal(s.join(n.inviteCode).finderId, a.finderId);
});

console.log(passed + ' passed');
