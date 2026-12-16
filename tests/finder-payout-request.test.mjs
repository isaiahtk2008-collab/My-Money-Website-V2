// Run with: node tests/finder-payout-request.test.mjs
// A scout asks to be paid: one request at a time, the amount comes from the sheet, and any payment closes it.
import assert from 'node:assert/strict';
import { makeEnv } from './helpers/finder-mock.mjs';
const env = makeEnv(); env.cache.on = true;
env.ctx.setAdminPassword('correct-horse-battery');
const adm = env.post({ action: 'admin_login', password: 'correct-horse-battery' }).token;
assert.equal(env.post({ action: 'admin_set_settings', token: adm, settings: { min_payout: 0 } }).ok, true);   // these checks are about requests, not the minimum (finder-onboarding.test.mjs covers that)
const join = name => { const a = env.post({ action: 'admin_add_finder', token: adm, name }); return Object.assign({ id: a.finderId }, env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok' })); };
const sam = join('Sam'), kim = join('Kim');
const ask = (who, email) => env.post({ action: 'payout_request', token: who.token, email });
const mine = who => env.post({ action: 'my_payouts', token: who.token });
const theirs = () => env.post({ action: 'admin_payouts', token: adm }).finders.find(f => f.finderId === sam.id);
assert.match(ask(sam, 'sam@example.com').message, /nothing to pay/);
const lead = n => { const r = env.post({ action: 'submit', token: sam.token, url: 'https://www.kijiji.ca/v-phone/x/' + n, listingType: 'sent', deviceType: 'Phone', askingPrice: '100', noPrice: true, dealbreakersConfirmed: true, sendId: 's' + n }); assert.equal(r.ok, true, JSON.stringify(r)); return env.post({ action: 'my_finds', token: sam.token }).finds.map(f => f['Find ID']); };
const id1 = lead(1001001)[0];
env.post({ action: 'admin_set_status', token: adm, findId: id1, status: 'Accepted' });
assert.equal(env.post({ action: 'admin_pay_accepted', token: adm, findId: id1 }).ok, true);
const owed = theirs().totals.owing; assert.ok(owed > 0);
for (const bad of ['', 'nope', 'a@b', '=cmd@x.com', 'a b@x.com']) assert.equal(ask(sam, bad).ok, false, bad);
assert.equal(env.post({ action: 'payout_request', email: 'x@y.com' }).error, 'auth');
assert.equal(mine(sam).payout.open, null);
env.mail.length = 0;
const r = ask(sam, 'sam@example.com'); assert.equal(r.ok, true);
assert.deepEqual(env.mail.map(m => [m.to, m.subject]), [['sam@example.com', 'We got your payout request']]); assert.equal(r.request.amount, owed);
const again = ask(sam, 'other@example.com'); assert.equal(again.already, true); assert.equal(again.request.email, 'sam@example.com');
assert.equal(theirs().request.amount, owed);
assert.equal(mine(kim).payout.open, null);
await new Promise(s => setTimeout(s, 5));
assert.equal(env.post({ action: 'admin_mark_paid', token: adm, findIds: [id1] }).marked, 1);
assert.equal(theirs().request, null); assert.equal(mine(sam).payout.open, null);
assert.deepEqual(env.mail.map(m => m.subject), ['We got your payout request', 'Your payout has been sent']);
assert.match(env.mail[1].body, new RegExp('\\$' + owed.toFixed(2).replace('.', '\\.')));
assert.match(ask(sam, 'sam@example.com').message, /nothing to pay/);
assert.equal(mine(sam).payout.email, 'sam@example.com');
// New money after a payment does not revive the old request.
const id2 = lead(1001002).find(x => x !== id1);
env.post({ action: 'admin_set_status', token: adm, findId: id2, status: 'Accepted' }); env.post({ action: 'admin_pay_accepted', token: adm, findId: id2 });
assert.equal(theirs().request, null);
await new Promise(s => setTimeout(s, 5));
assert.equal(ask(sam, 'sam@example.com').ok, true);
assert.equal(env.mail.filter(m => m.subject === 'Your payout has been sent').length, 1);
// Fees and negotiation pay are paid in two calls: still exactly one "sent" email, with the full total.
const n3 = lead(1001003).find(x => x !== id1 && x !== id2);
assert.equal(env.post({ action: 'admin_set_status', token: adm, findId: n3, status: 'In negotiation' }).ok, true);
env.mail.length = 0;
const both = theirs().totals.owing + theirs().neg.owing;
assert.equal(env.post({ action: 'admin_mark_paid', token: adm, findIds: [id2] }).marked, 1);
assert.equal(env.mail.length, 0);
env.post({ action: 'admin_neg_paid', token: adm, findIds: theirs().neg.owingIds });
assert.equal(env.mail.length, 1); assert.ok(env.mail[0].body.includes('$' + both.toFixed(2)), env.mail[0].body);
console.log('ok - payout requests: validated, one at a time, private, closed by payment');
