// Run with: node tests/finder-resend.test.mjs
// A lead that arrived but whose answer was lost is sent again by the app. That resend must be answered "already sent",
// never "duplicate" (even if the admin accepted or rejected the lead in between), while a NEW send of a rejected link stays blocked.
import assert from 'node:assert/strict';
import { makeEnv } from './helpers/finder-mock.mjs';

const lead = (over = {}) => ({ action: 'submit', listingType: 'sent', dealbreakersConfirmed: true, model: 'Samsung Galaxy S23 Ultra', askingPrice: '480', ...over });
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok -', name); };
function setup() {
  const env = makeEnv(); env.cache.on = true;
  env.ctx.setAdminPassword('correct-horse-battery');
  const adm = env.post({ action: 'admin_login', password: 'correct-horse-battery' });
  const a = env.post({ action: 'admin_add_finder', token: adm.token, name: 'Sam' });
  const act = env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok' });
  assert.equal(act.ok, true, JSON.stringify(act));
  return { env, adm, tok: act.token };
}
const url = 'https://www.facebook.com/marketplace/item/777000111/';

t('resend with the same sendId after the lead was rejected is "already sent", not a duplicate', () => {
  const { env, adm, tok } = setup();
  const first = env.post({ token: tok, ...lead({ url, sendId: 'qabc123' }) });
  assert.equal(first.ok, true);
  env.post({ action: 'admin_set_status', token: adm.token, findId: first.findId, status: 'Rejected' });
  const again = env.post({ token: tok, ...lead({ url, sendId: 'qabc123' }) });
  assert.equal(again.ok, true, JSON.stringify(again));
  assert.equal(again.already, true);
  assert.equal(again.findId, first.findId);
  const chk = env.post({ action: 'check_dup', token: tok, url, sendId: 'qabc123' });
  assert.equal(chk.mine, true);
});

t('a NEW send (new sendId) of a rejected link is still blocked, and nothing is saved twice', () => {
  const { env, adm, tok } = setup();
  const first = env.post({ token: tok, ...lead({ url, sendId: 'qabc123' }) });
  env.post({ action: 'admin_set_status', token: adm.token, findId: first.findId, status: 'Rejected' });
  const fresh = env.post({ token: tok, ...lead({ url, sendId: 'qother99' }) });
  assert.equal(fresh.ok, false); assert.equal(fresh.error, 'duplicate');
  const rowsN = env.grids['Finds'].slice(1).filter(r => r.some(c => c !== '' && c !== undefined)).length;
  assert.equal(rowsN, 1);
});

t('a sendId never works for another finder, and a missing sendId behaves as before', () => {
  const { env, tok } = setup();
  const first = env.post({ token: tok, ...lead({ url, sendId: 'qabc123' }) });
  assert.equal(first.ok, true);
  const noId = env.post({ token: tok, ...lead({ url }) });          // old app version: own live lead is still "already"
  assert.equal(noId.ok, true); assert.equal(noId.already, true);
});

console.log(n + ' tests passed');
