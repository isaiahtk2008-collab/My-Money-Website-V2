// Run with: node tests/finder-onboarding.test.mjs
// New-scout onboarding on the script side: the payout minimum, the saved tour progress, and the checks that run before sign-up.
import assert from 'node:assert/strict';
import { makeEnv, HEADERS } from './helpers/finder-mock.mjs';

let passed = 0;
async function t(name, fn) { await fn(); passed++; console.log('ok -', name); }
function setup() {
  const env = makeEnv();
  env.ctx.setAdminPassword('correct-horse-battery');
  const adm = env.post({ action: 'admin_login', password: 'correct-horse-battery' }).token;
  const add = name => env.post({ action: 'admin_add_finder', token: adm, name });
  const join = (a, extra = {}) => Object.assign({ id: a.finderId }, env.post(Object.assign({ action: 'activate', inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok' }, extra)));
  const lead = (who, n, price = '100') => { const r = env.post({ action: 'submit', token: who.token, url: 'https://www.kijiji.ca/v-phone/x/' + n, listingType: 'sent', deviceType: 'Phone', askingPrice: price, noPrice: true, dealbreakersConfirmed: true, sendId: 's' + n }); assert.equal(r.ok, true, JSON.stringify(r)); return env.post({ action: 'my_finds', token: who.token }).finds.map(f => f['Find ID']); };
  return { env, adm, add, join, lead };
}

await t('the payout minimum starts at $125, shows on the finder side, and can be changed', async () => {
  const s = setup(); const sam = s.join(s.add('Sam'));
  assert.equal(s.env.post({ action: 'my_payouts', token: sam.token }).payout.min, 125);
  assert.equal(s.env.post({ action: 'profile', token: sam.token }).opts.minPayout, 125);
  assert.equal(s.env.post({ action: 'admin_settings', token: s.adm }).settings.min_payout, 125);
  assert.equal(s.env.post({ action: 'admin_set_settings', token: s.adm, settings: { min_payout: 40 } }).settings.min_payout, 40);
  assert.equal(s.env.post({ action: 'my_payouts', token: sam.token }).payout.min, 40);
  for (const bad of ['-1', 'abc', '100001', '']) assert.equal(s.env.post({ action: 'admin_set_settings', token: s.adm, settings: { min_payout: bad } }).ok, false, bad);
});

await t('a request below the minimum is refused with the amount owed, and at or above it goes through', async () => {
  const s = setup(); const sam = s.join(s.add('Sam'));
  const ask = () => s.env.post({ action: 'payout_request', token: sam.token, email: 'sam@example.com' });
  assert.match(ask().message, /nothing to pay/);
  const id = s.lead(sam, 2002001)[0];
  s.env.post({ action: 'admin_set_status', token: s.adm, findId: id, status: 'Accepted' });
  s.env.post({ action: 'admin_pay_accepted', token: s.adm, findId: id });
  const have = s.env.post({ action: 'admin_payouts', token: s.adm }).finders.find(f => f.finderId === sam.id).totals.owing;
  assert.ok(have > 0 && have < 125, 'one lead owes less than $125: ' + have);
  const no = ask(); assert.equal(no.ok, false); assert.equal(no.error, 'min'); assert.equal(no.min, 125); assert.equal(no.amount, have);
  assert.match(no.message, /\$125\.00/); assert.match(no.message, new RegExp('\\$' + have.toFixed(2).replace('.', '\\.')));
  assert.equal(s.env.post({ action: 'my_payouts', token: sam.token }).payout.open, null);
  // Exactly at the minimum is allowed (not just above it).
  s.env.post({ action: 'admin_set_settings', token: s.adm, settings: { min_payout: Math.round(have) === have ? have : Math.ceil(have) } });
  if (Math.ceil(have) !== have) assert.equal(ask().ok, false);
  s.env.post({ action: 'admin_set_settings', token: s.adm, settings: { min_payout: Math.floor(have) } });
  assert.equal(ask().ok, true);
  // Zero means no minimum.
  const kim = s.join(s.add('Kim')); const id2 = s.lead(kim, 2002002)[0];
  s.env.post({ action: 'admin_set_status', token: s.adm, findId: id2, status: 'Accepted' }); s.env.post({ action: 'admin_pay_accepted', token: s.adm, findId: id2 });
  s.env.post({ action: 'admin_set_settings', token: s.adm, settings: { min_payout: 0 } });
  assert.equal(s.env.post({ action: 'payout_request', token: kim.token, email: 'kim@example.com' }).ok, true);
});

await t('a request that is already open is not cancelled if you raise the minimum later', async () => {
  const s = setup(); const sam = s.join(s.add('Sam'));
  s.env.post({ action: 'admin_set_settings', token: s.adm, settings: { min_payout: 0 } });
  const id = s.lead(sam, 2003001)[0];
  s.env.post({ action: 'admin_set_status', token: s.adm, findId: id, status: 'Accepted' }); s.env.post({ action: 'admin_pay_accepted', token: s.adm, findId: id });
  assert.equal(s.env.post({ action: 'payout_request', token: sam.token, email: 'sam@example.com' }).ok, true);
  s.env.post({ action: 'admin_set_settings', token: s.adm, settings: { min_payout: 500 } });
  const again = s.env.post({ action: 'payout_request', token: sam.token, email: 'sam@example.com' });
  assert.equal(again.ok, true); assert.equal(again.already, true);
});

await t('tour progress is saved on the account, only valid lessons count, and it survives a new sign-in', async () => {
  const s = setup(); const a = s.add('Sam'); const sam = s.join(a);
  const prof = () => s.env.post({ action: 'profile', token: sam.token });
  assert.deepEqual(prof().tourDone, []); assert.equal(prof().tourCardHidden, false);
  assert.deepEqual(s.env.post({ action: 'tour_seen', token: sam.token, lesson: '2' }).tourDone, ['2']);
  assert.deepEqual(s.env.post({ action: 'tour_seen', token: sam.token, lesson: ['1', '2', '9', 'x', '<b>'] }).tourDone, ['1', '2']);
  assert.deepEqual(s.env.post({ action: 'tour_seen', token: sam.token, lesson: 'p' }).tourDone, ['1', '2', 'p']);
  const again = s.env.post({ action: 'login', finderId: a.finderId, password: 'my-own-password-1' });
  assert.deepEqual(s.env.post({ action: 'profile', token: again.token }).tourDone, ['1', '2', 'p']);
  assert.equal(s.env.post({ action: 'tour_seen', token: sam.token, hideCard: true }).tourCardHidden, true);
  assert.equal(s.env.post({ action: 'tour_seen', token: sam.token, hideCard: false }).tourCardHidden, false);
  assert.deepEqual(s.env.post({ action: 'tour_seen', token: sam.token, reset: true }).tourDone, []);
  assert.equal(s.env.post({ action: 'tour_seen', lesson: '1' }).error, 'auth');
});

await t('you looking as a finder never changes their tour progress, and one finder never sees another\'s', async () => {
  const s = setup(); const sam = s.join(s.add('Sam')), kim = s.join(s.add('Kim'));
  s.env.post({ action: 'tour_seen', token: sam.token, lesson: '3' });
  assert.deepEqual(s.env.post({ action: 'profile', token: kim.token }).tourDone, []);
  const act = s.env.post({ action: 'admin_as_finder', token: s.adm, finderId: sam.id });
  if (act && act.token) { s.env.post({ action: 'tour_seen', token: act.token, reset: true }); assert.deepEqual(s.env.post({ action: 'profile', token: sam.token }).tourDone, ['3']); }
});

await t('the invite check says whose code it is before sign-up, and refuses wrong, used and switched-off codes', async () => {
  const s = setup(); const a = s.add('Sam');
  const chk = code => s.env.post({ action: 'check_invite', inviteCode: code });
  const ok = chk(a.inviteCode.toLowerCase()); assert.equal(ok.ok, true); assert.equal(ok.name, 'Sam');
  assert.deepEqual(Object.keys(ok).sort(), ['name', 'ok', 'usernamesOn']);          // nothing else about the account leaves
  for (const c of ['', 'ZZZZZZZZZZ', undefined, '<b>']) assert.equal(chk(c).ok, false);
  s.join(a); assert.equal(chk(a.inviteCode).ok, false);
  const b = s.add('Alex'); s.env.post({ action: 'admin_set_active', token: s.adm, finderId: b.finderId, active: false });
  assert.equal(chk(b.inviteCode).ok, false);
});

await t('wrong invite guesses are slowed down like wrong passwords', async () => {
  const s = setup(); const a = s.add('Sam');
  let last; for (let i = 0; i < 40; i++) last = s.env.post({ action: 'check_invite', inviteCode: 'ZZZZZZZZ' + (10 + i) });
  assert.equal(last.error, 'busy');
  assert.equal(s.env.post({ action: 'check_invite', inviteCode: a.inviteCode }).error, 'busy');
});

await t('the username check needs a good invite code, and only says free or taken', async () => {
  const s = setup(); const a = s.add('Sam'); const b = s.add('Alex'); s.join(b, { username: 'skater22' });
  const chk = (code, username) => s.env.post({ action: 'check_username', inviteCode: code, username });
  assert.equal(chk(a.inviteCode, 'freshname').available, true);
  assert.equal(chk(a.inviteCode, '@FreshName').available, true);
  const taken = chk(a.inviteCode, 'Skater22'); assert.equal(taken.available, false); assert.match(taken.message, /taken/);
  assert.equal(chk(a.inviteCode, 'ab').available, false);
  assert.equal(chk(a.inviteCode, 'adminfan').available, false);
  assert.equal(chk(a.inviteCode, '').available, false);
  assert.equal(chk('ZZZZZZZZZZ', 'skater22').ok, false);          // no valid code, no answer: a stranger cannot list usernames
  assert.equal(chk(undefined, 'skater22').ok, false);
  s.env.post({ action: 'admin_set_settings', token: s.adm, settings: { allow_username: false } });
  assert.match(chk(a.inviteCode, 'freshname').message, /switched off/);
});

await t('the setup tab adds the two new columns at the far right and leaves the rest alone', async () => {
  const s = setup();
  const heads = HEADERS['Finders'];
  assert.equal(heads.slice(-3).join('|'), 'Tour Done|Tour Card Hidden|Theme');   // Theme was added after these two, still at the far right
  assert.equal(new Set(heads).size, heads.length);
});

console.log(passed + ' passed');
