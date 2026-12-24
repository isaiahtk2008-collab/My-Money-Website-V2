// Run with: node tests/finder-accept-pay.test.mjs
// Accept and pay one lead from the link lookup: the right lead is paid, nothing changes when refused, a double tap pays once.
import assert from 'node:assert/strict';
import { makeEnv } from './helpers/finder-mock.mjs';

const env = makeEnv();
const x = env.sentinel['Expenses'];
x.length = 0; x.push(['Timestamp', 'Item Purchased', 'Category', 'Establishment', 'Date of Purchase  ', 'Amount  ', '  Payment Method  ', 'Notes', 'Personal or Business Expense?', 'Row ID'], ['1/2/2026', 'Gas', 'Transportation', 'Shell', '1/2/2026', '$20.00', 'Debit', '', 'Personal', 'r1']);
env.ctx.setAdminPassword('correct-horse-battery');
const adm = env.post({ action: 'admin_login', password: 'correct-horse-battery' }).token;
env.post({ action: 'admin_set_settings', token: adm, settings: { min_payout: 0 } });
const a = env.post({ action: 'admin_add_finder', token: adm, name: 'Sam' });
const fin = env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok' }).token;
const act = (action, data) => env.post(Object.assign({ action, token: adm }, data));
const url = n => 'https://www.kijiji.ca/v-phone/x/' + n;
const lead = n => {
  const r = env.post({ action: 'submit', token: fin, url: url(n), listingType: 'sent', noPrice: true, dealbreakersConfirmed: true, sendId: 's' + n });
  assert.equal(r.ok, true, JSON.stringify(r));
  const g = env.grids['Finds']; return g[g.length - 1][g[0].indexOf('Find ID')];
};
const row = id => { const g = env.grids['Finds'], r = g.find(y => y[0] === id); return Object.fromEntries(g[0].map((c, i) => [c, r[i] === undefined ? '' : r[i]])); };
const quote = n => act('admin_lookup', { url: url(n) }).finds[0].quote;

const older = lead(5000001), id = lead(5000002);
act('admin_set_status', { findId: older, status: 'Accepted' });
act('admin_pay_accepted', { findId: older, paid: false });            // an older lead still owed: must stay owed
act('admin_set_status', { findId: id, status: 'In negotiation' });
const q = quote(5000002);
assert.equal(q.fee, 10); assert.equal(q.neg, 0.1); assert.equal(q.total, 10.1); assert.equal(q.name, 'Sam');

// a wrong total changes nothing
let r = act('admin_accept_pay', { findId: id, total: '10.00', payId: 'k1' });
assert.equal(r.error, 'changed'); assert.equal(row(id)['Status'], 'In negotiation'); assert.equal(row(id)['Pay Amount'], '');
// a bad screenshot changes nothing
r = act('admin_accept_pay', { findId: id, total: '10.10', payId: 'k1', proof: 'nope' });
assert.equal(r.ok, false); assert.equal(row(id)['Status'], 'In negotiation');
// a scout can never call it
assert.equal(env.post({ action: 'admin_accept_pay', token: fin, findId: id, total: '10.10' }).ok, false);

r = act('admin_accept_pay', { findId: id, total: '10.10', payId: 'k2', ref: 'CAabc' });
assert.equal(r.ok, true, JSON.stringify(r)); assert.match(r.paymentId, /^PAY-/);
assert.equal(row(id)['Status'], 'Accepted'); assert.ok(row(id)['Paid At']); assert.ok(row(id)['Neg Paid At']);
assert.equal(row(older)['Paid At'], '', 'the older owed lead is untouched');
assert.equal(quote(5000002).total, 0);
assert.equal(env.post({ action: 'my_payouts', token: fin }).payments[0].amount, 10.1);
const again = act('admin_accept_pay', { findId: id, total: '10.10', payId: 'k2' });
assert.equal(again.already, true); assert.equal(env.grids['Finder Payments'].length, 2);

// pay later: accepted and on the balance, not paid
const l = lead(5000003);
r = act('admin_accept_pay', { findId: l, later: true });
assert.equal(r.later, true); assert.equal(row(l)['Status'], 'Accepted'); assert.equal(row(l)['Pay Amount'], '10'); assert.equal(row(l)['Paid At'], '');
assert.equal(act('admin_accept_pay', { findId: l, later: true }).ok, true); assert.equal(row(l)['Pay Amount'], '10');
// an open payout request remembers everything owed, not just this lead
assert.equal(env.post({ action: 'payout_request', token: fin, email: 'sam@example.com' }).ok, true);
assert.equal(act('admin_accept_pay', { findId: l, total: '10', payId: 'k3' }).ok, true);
assert.equal(env.post({ action: 'my_payouts', token: fin }).payout.open.amount, 10);
// rejected leads are refused
const z = lead(5000004); act('admin_set_status', { findId: z, status: 'Rejected' });
assert.equal(quote(5000004).total, 0);
assert.equal(act('admin_accept_pay', { findId: z, total: '10', payId: 'k4' }).ok, false);
console.log('finder accept and pay tests passed');
