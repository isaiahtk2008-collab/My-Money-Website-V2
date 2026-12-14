// Run with: node tests/share-link-backup.test.mjs
// Share links: converting them, the "possible match" backup, and paying a scout for an accepted link. Real script, mock sheet.
import assert from 'node:assert/strict';
import { makeEnv } from './helpers/finder-mock.mjs';
let passed = 0;
function t(name, fn) { fn(); passed++; console.log('ok -', name); }
const ITEM = 'https://www.facebook.com/marketplace/item/976565718727953/';
function setup() {
  const env = makeEnv();
  env.ctx.setAdminPassword('correct-horse-battery');
  const adm = env.post({ action: 'admin_login', password: 'correct-horse-battery' });
  const a = env.post({ action: 'admin_add_finder', token: adm.token, name: 'Nadia' });
  const act = env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok' });
  const f = { id: a.finderId, token: act.token };
  const A = (action, o = {}) => env.post({ action, token: adm.token, ...o });
  const lead = (url, model, ask) => { const r = env.post({ token: f.token, action: 'submit', url, listingType: 'sent', dealbreakersConfirmed: true, model, askingPrice: ask }); assert.equal(r.ok, true, JSON.stringify(r)); return r.findId; };
  const row = id => { const g = env.grids['Finds'], h = g[0], r = g.find(x => x[h.indexOf('Find ID')] === id); return Object.fromEntries(h.map((k, i) => [k, r[i] === undefined ? '' : r[i]])); };
  const buy = (o = {}) => A('admin_purchase_match', { link: ITEM, device: 'Samsung Galaxy S25', price: '510', date: '2026-12-13', ...o });
  return { env, f, A, lead, row, buy };
}
const fb = respond => ({ fetch: (url, opts) => respond(url, (opts && opts.headers && opts.headers['User-Agent']) || '') });
const answer = (headers, body = '') => ({ getHeaders: () => headers, getContentText: () => body, getResponseCode: () => 200 });

t('a share link is read from a redirect, a sign-in redirect, or the page itself; anything else is refused', () => {
  const { env } = setup(), run = a => { env.ctx.UrlFetchApp = fb(() => a); return env.ctx.resolveShare_('https://www.facebook.com/share/abcdef/'); };
  assert.equal(run(answer({ Location: ITEM + '?rdid=x' })), ITEM);
  assert.equal(run(answer({ Location: 'https://www.facebook.com/login/?next=' + encodeURIComponent(ITEM) })), ITEM);
  assert.equal(run(answer({}, '<meta property="og:url" content="' + ITEM + '" />')), ITEM);
  assert.equal(run(answer({}, '<link rel="canonical" href="' + ITEM + '" />')), ITEM);
  assert.equal(run(answer({ Location: 'https://evil.example/marketplace/item/5/' })), '');
  assert.equal(run(answer({}, 'log in')), '');
});

t('Nadia\'s case: converting failed at send time, so the purchase converts it then and matches', () => {
  const { env, lead, row, buy } = setup();
  env.ctx.UrlFetchApp = fb(() => answer({}));
  const id = lead('https://www.facebook.com/share/1ACirEjQRv/', 'Samsung Galaxy S25 128GB', '575');
  assert.equal(row(id)['Dup Key'], 'fbs:1ACirEjQRv');
  env.cache && env.cache.clear && env.cache.clear();
  env.ctx.CacheService.getScriptCache().remove('sh:' + env.ctx.sha256_('https://www.facebook.com/share/1ACirEjQRv/').slice(0, 20));
  env.ctx.UrlFetchApp = fb(() => answer({ Location: ITEM }));
  const r = buy(); assert.equal(r.matched, true, JSON.stringify(r)); assert.equal(row(id)['Match State'], 'awaiting'); assert.equal(row(id)['Dup Key'], 'fb:976565718727953');
});

t('backup: when Facebook never answers, the likely leads are offered; picking one clears the rest', () => {
  const { env, A, lead, row, buy } = setup();
  env.ctx.UrlFetchApp = fb(() => answer({}));
  const right = lead('https://www.facebook.com/share/aaaaaa1/', 'Samsung Galaxy S25 128GB Unlocked + 3 Cases', '575');
  const other = lead('https://www.facebook.com/share/aaaaaa2/', 'Samsung Galaxy S25 (Icy Blue)', '700');
  const edge = lead('https://www.facebook.com/share/aaaaaa3/', 'Samsung S25 EDGE 256GB', '550');
  const s24 = lead('https://www.facebook.com/share/aaaaaa4/', 'Samsung Galaxy S24', '550');
  const r = buy(); assert.equal(r.matched, false); assert.equal(r.possible, 2);
  assert.equal(row(edge)['Match State'], ''); assert.equal(row(s24)['Match State'], '');
  assert.equal(row(right)['Match State'], 'possible'); assert.equal(row(right)['Pay Amount'], ''); assert.equal(row(right)['Status'], 'Pending');
  assert.equal(buy().possible, undefined, 'not offered twice');
  const m = A('admin_matches').matches; assert.equal(m.length, 2); assert.equal(m.every(x => x.possible), true);
  assert.equal(A('admin_match_confirm', { findId: right, tier: 'sent' }).pay, 10);
  assert.equal(row(other)['Match State'], ''); assert.equal(A('admin_matches').matches.length, 0);
});

t('"None of these" closes the whole offer', () => {
  const { env, A, lead, buy } = setup();
  env.ctx.UrlFetchApp = fb(() => answer({}));
  const a = lead('https://www.facebook.com/share/bbbbbb1/', 'Galaxy S25', '550'); lead('https://www.facebook.com/share/bbbbbb2/', 'Galaxy S25', '560');
  buy(); assert.equal(A('admin_match_dismiss', { findId: a }).ok, true); assert.equal(A('admin_matches').matches.length, 0);
});

t('pay on accept: needs Accepted, pays once, shows on balances, and buying later adds nothing', () => {
  const { env, f, A, lead, row } = setup();
  const id = lead(ITEM, 'Galaxy S25', '575');
  assert.equal(A('admin_pay_accepted', { findId: id, paid: true }).ok, false);
  A('admin_set_status', { findId: id, status: 'Accepted' });
  assert.equal(A('admin_pay_accepted', { findId: id, paid: false }).pay, 10);
  assert.equal(env.post({ action: 'my_payouts', token: f.token }).totals.owing, 10);
  assert.equal(A('admin_pay_accepted', { findId: id, paid: true }).ok, false, 'not twice');
  assert.equal(A('admin_set_status', { findId: id, status: 'Rejected' }).ok, false);
  assert.equal(A('admin_mark_paid', { findId: id }).marked, 1);
  assert.equal(A('admin_mark_purchased', { findId: id, finalPrice: '510', overrideAmount: '99' }).pay, 10);
  assert.equal(row(id)['Pay Amount'], '10');
  const tot = env.post({ action: 'my_payouts', token: f.token }).totals; assert.equal(tot.earned, 10); assert.equal(tot.owing, 0);
  assert.equal(env.post({ action: 'admin_pay_accepted', token: f.token, findId: id }).ok, false, 'finders cannot');
});

t('unpaid pay can be removed, and a chosen amount is used', () => {
  const { A, lead, row } = setup();
  const id = lead(ITEM, 'Galaxy S25', '575');
  A('admin_set_status', { findId: id, status: 'Accepted' });
  assert.equal(A('admin_pay_accepted', { findId: id, amount: '20' }).pay, 20);
  assert.equal(A('admin_pay_remove', { findId: id }).ok, true); assert.equal(row(id)['Pay Amount'], '');
});
console.log(passed + ' passed');
