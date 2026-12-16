// Run with: node tests/finder-hard-duplicates.test.mjs
// A duplicate is refused for good: every way of writing the same link is caught, nothing extra is saved,
// a Facebook share link that cannot be checked can be refused, and a duplicate that slips past the first check is removed again.
import assert from 'node:assert/strict';
import { makeEnv } from './helpers/finder-mock.mjs';

const lead = (over = {}) => ({ action: 'submit', listingType: 'sent', dealbreakersConfirmed: true, model: 'Samsung Galaxy S23 Ultra', askingPrice: '480', ...over });
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok -', name); };
function setup() {
  const env = makeEnv(); env.cache.on = true;
  env.ctx.setAdminPassword('correct-horse-battery');
  const adm = env.post({ action: 'admin_login', password: 'correct-horse-battery' });
  const join = name => { const a = env.post({ action: 'admin_add_finder', token: adm.token, name }); const act = env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok' }); assert.equal(act.ok, true); return act.token; };
  return { env, adm, sam: join('Sam'), kim: join('Kim') };
}
const rowsN = env => env.grids['Finds'].slice(1).filter(r => r.some(c => c !== '' && c !== undefined)).length;
const url = 'https://www.facebook.com/marketplace/item/555000111/';

t('every way of writing the same Marketplace link is refused for another finder, and only one lead exists', () => {
  const { env, sam, kim } = setup();
  assert.equal(env.post({ token: sam, ...lead({ url, sendId: 'qa1' }) }).ok, true);
  for (const v of ['https://m.facebook.com/marketplace/item/555000111', 'https://facebook.com/marketplace/item/555000111/?ref=search&fbclid=abc', 'https://www.facebook.com/marketplace/item/555000111/?__tn__=x#top', 'https://web.facebook.com/commerce/listing/555000111/']) {
    const r = env.post({ token: kim, ...lead({ url: v, sendId: 'q' + Math.random().toString(36).slice(2, 8) }) });
    assert.equal(r.ok, false, v); assert.equal(r.error, 'duplicate', v);
  }
  assert.equal(rowsN(env), 1);
});

t('a rejected lead keeps blocking the link', () => {
  const { env, adm, sam, kim } = setup();
  const first = env.post({ token: sam, ...lead({ url, sendId: 'qa2' }) });
  env.post({ action: 'admin_set_status', token: adm.token, findId: first.findId, status: 'Rejected' });
  const r = env.post({ token: kim, ...lead({ url, sendId: 'qkim2' }) });
  assert.equal(r.error, 'duplicate'); assert.equal(rowsN(env), 1);
});

t('a duplicate that slips past the first check is taken straight back out', () => {
  const { env, sam, kim } = setup();
  assert.equal(env.post({ token: sam, ...lead({ url, sendId: 'qa3' }) }).ok, true);
  const orig = env.ctx.checkDup_;
  env.ctx.checkDup_ = u => Object.assign({}, orig(u), { duplicate: false, _hit: null });   // pretend the first look found nothing (as in a race)
  const r = env.post({ token: kim, ...lead({ url, sendId: 'qkim3' }) });
  env.ctx.checkDup_ = orig;
  assert.equal(r.ok, false); assert.equal(r.error, 'duplicate');
  assert.equal(rowsN(env), 1, 'the second row must be removed');
  const mine = env.post({ action: 'my_finds', token: kim });
  assert.equal(mine.finds.length, 0);
});

const share = 'https://www.facebook.com/share/1AbCdEfGh/';
t('an unverifiable share link is accepted by default, and refused when "Refuse share links we cannot check" is on', () => {
  const { env, adm, sam, kim } = setup();
  env.stubs.fetch = () => ({ getResponseCode: () => 404, getContentText: () => '', getHeaders: () => ({}) });
  assert.equal(env.post({ token: sam, ...lead({ url: share, sendId: 'qs1' }) }).ok, true);        // today's behaviour is kept while the setting is off
  assert.equal(env.post({ action: 'admin_set_settings', token: adm.token, settings: { strict_share_links: true } }).settings.strict_share_links, true);
  const other = 'https://www.facebook.com/share/1ZzZzZzZz/';
  const chk = env.post({ action: 'check_dup', token: kim, url: other });
  assert.equal(chk.ok, false); assert.equal(chk.error, 'unverified');
  const r = env.post({ token: kim, ...lead({ url: other, sendId: 'qs2' }) });
  assert.equal(r.ok, false); assert.equal(r.error, 'unverified'); assert.equal(rowsN(env), 1);
  // The same share link that is already saved still reads as a duplicate (not "unverified"), and the owner's own resend is still fine.
  assert.equal(env.post({ token: kim, ...lead({ url: share, sendId: 'qs3' }) }).error, 'duplicate');
  assert.equal(env.post({ token: sam, ...lead({ url: share, sendId: 'qs4' }) }).ok, true);
  env.stubs.fetch = null;
});
console.log(n + ' passed');
