// Run with: node tests/finder-part-payouts.test.mjs
// Pay part of what a finder is owed: oldest first, one lead left part paid, Expenses gets only what was sent, undo, guards, payout requests.
import assert from 'node:assert/strict';
import { makeEnv } from './helpers/finder-mock.mjs';

let passed = 0;
function t(name, fn) { fn(); passed++; console.log('ok -', name); }
const HEAD = ['Timestamp', 'Item Purchased', 'Category', 'Establishment', 'Date of Purchase  ', 'Amount  ', '  Payment Method  ', 'Notes', 'Personal or Business Expense?', 'Row ID'];
const MINE = ['1/2/2026', 'Gas', 'Transportation', 'Shell', '1/2/2026', '$20.00', 'Debit', '', 'Personal', 'rmine1'];

function setup() {
  const env = makeEnv();
  const x = env.sentinel['Expenses'];
  x.length = 0; x.push(HEAD.slice(), MINE.slice());
  env.ctx.setAdminPassword('correct-horse-battery');
  const adm = env.post({ action: 'admin_login', password: 'correct-horse-battery' }).token;
  env.post({ action: 'admin_set_settings', token: adm, settings: { min_payout: 0 } });
  const a = env.post({ action: 'admin_add_finder', token: adm, name: 'Sam' });
  const fin = env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok' }).token;
  let k = 0;
  const lead = () => {
    const n = 3000000 + (++k);
    const r = env.post({ action: 'submit', token: fin, url: 'https://www.kijiji.ca/v-phone/x/' + n, listingType: 'sent', noPrice: true, dealbreakersConfirmed: true, sendId: 's' + n });
    assert.equal(r.ok, true, JSON.stringify(r));
    const g = env.grids['Finds'], h = g[0];
    return g[g.length - 1][h.indexOf('Find ID')];
  };
  const act = (action, data) => env.post(Object.assign({ action, token: adm }, data));
  const setDay = (id, day) => { const g = env.grids['Finds'], h = g[0], r = g.find(y => y[0] === id); r[h.indexOf('Submitted At')] = day + 'T12:00:00.000Z'; };
  // An accepted lead that is owed $10 (pay on accept, not paid yet). Older days come first.
  let d = 0;
  const owed10 = () => { const id = lead(); act('admin_set_status', { findId: id, status: 'Accepted' }); assert.equal(act('admin_pay_accepted', { findId: id, paid: false }).ok, true); setDay(id, '2026-01-' + String(10 + (++d)).padStart(2, '0')); return id; };
  const nego = () => { const id = lead(); assert.equal(act('admin_set_status', { findId: id, status: 'In negotiation' }).ok, true); setDay(id, '2026-01-' + String(10 + (++d)).padStart(2, '0')); return id; };
  const rows = () => x.slice(2).filter(r => r.some(c => c !== '' && c !== undefined)).map(r => Object.fromEntries(x[0].map((h, i) => [h.trim(), r[i] === undefined ? '' : r[i]])));
  const sum = () => Math.round(rows().reduce((n, r) => n + r['Amount'] * 100, 0)) / 100;
  const find = id => { const g = env.grids['Finds'], h = g[0], r = g.find(y => y[0] === id); return Object.fromEntries(h.map((c, i) => [c, r[i] === undefined ? '' : r[i]])); };
  const me = () => act('admin_payouts').finders.find(f => f.finderId === a.finderId);
  const owing = () => Math.round((me().totals.owing + me().neg.owing) * 100) / 100;
  const part = (amount, extra) => act('admin_pay_part', Object.assign({ finderId: a.finderId, amount: String(amount) }, extra));
  const hist = action => env.grids['Finder History'].slice(1).filter(r => r[env.grids['Finder History'][0].indexOf('Action')] === action).length;
  const mineUntouched = () => assert.deepEqual(x[1], MINE.slice());
  return { env, adm, fid: a.finderId, fin, act, lead, owed10, nego, rows, sum, find, me, owing, part, hist, mineUntouched, setDay };
}

t('the new columns go at the far right and nothing before them moves', () => {
  const s = setup();
  const h = s.env.grids['Finds'][0], i = h.indexOf('Pay Expense ID');
  assert.equal(h.slice(i + 1).join('|'), 'Paid Amount|Neg Paid Amount|Review Status|Review Reason|Review At|Review Resolved At|Review Outcome|Admin Opened At');
  assert.equal(h[0], 'Find ID'); assert.equal(new Set(h).size, h.length);
  const f = s.env.grids['Finders'][0];
  assert.equal(f.slice(-3).join('|'), 'Payout Req Amount|Payout Req Base|Rewards');   // Rewards was added after, at the far right
});

t('the money goes to the oldest leads first and one lead is left part paid', () => {
  const s = setup(); const a = s.owed10(), b = s.owed10(), c = s.owed10();
  assert.equal(s.owing(), 30);
  assert.deepEqual(s.me().queue.map(q => q.findId), [a, b, c]);
  const r = s.part(25, { ref: 'e-T-1' });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.deepEqual(r.covered.map(v => [v.findId, v.paid, v.done, v.left]), [[a, 10, true, 0], [b, 10, true, 0], [c, 5, false, 5]]);
  assert.equal(r.owing, 5); assert.equal(s.owing(), 5);
  assert.ok(s.find(a)['Paid At'] && s.find(b)['Paid At']); assert.equal(s.find(a)['Pay Ref'], 'e-T-1');
  assert.equal(s.find(c)['Paid At'], ''); assert.equal(s.find(c)['Paid Amount'], '5.00');
  assert.deepEqual(s.me().queue.map(q => [q.findId, q.due, q.part]), [[c, 5, 5]]);
  // Expenses got exactly what was sent, in one row, and your own row is untouched.
  assert.equal(s.sum(), 25); assert.equal(s.rows().length, 1); assert.equal(r.expensed, 25); s.mineUntouched();
  assert.equal(s.hist('paid'), 2); assert.equal(s.hist('paid_part'), 1); assert.equal(s.hist('paid_part_total'), 1);
});

t('finishing a part paid lead adds only the rest to Expenses', () => {
  const s = setup(); const a = s.owed10(), b = s.owed10(), c = s.owed10();
  s.part(25);
  const r = s.act('admin_mark_paid', { findIds: [c] });
  assert.equal(r.marked, 1); assert.equal(r.total, 5);
  assert.ok(s.find(c)['Paid At']); assert.equal(s.find(c)['Paid Amount'], '');
  assert.equal(s.owing(), 0); assert.equal(s.sum(), 30); assert.equal(s.rows().length, 1); s.mineUntouched();
  assert.equal(s.me().totals.paid, 30);
  assert.equal(a && b && true, true);
});

t('a second part payment finishes the lead and adds the rest', () => {
  const s = setup(); const a = s.owed10(), b = s.owed10(); s.owed10();
  s.part(15);                                   // a done, b part 5
  assert.equal(s.find(b)['Paid Amount'], '5.00');
  const r = s.part(7);                          // b done (5 left), then the next lead part 2
  assert.deepEqual(r.covered.map(v => [v.paid, v.done]), [[5, true], [2, false]]);
  assert.ok(s.find(b)['Paid At']); assert.equal(s.find(b)['Paid Amount'], '');
  assert.equal(s.sum(), 22); assert.equal(s.owing(), 8);
  assert.ok(s.find(a)['Paid At']);
});

t('undoing a part payment takes only that part back out of Expenses', () => {
  const s = setup(); const a = s.owed10(), b = s.owed10(), c = s.owed10();
  s.part(25);
  assert.equal(s.act('admin_unpaid', { findId: c, reason: '' }).ok, true);
  assert.equal(s.find(c)['Paid Amount'], ''); assert.equal(s.find(c)['Pay Expense ID'], '');
  assert.equal(s.sum(), 20); assert.equal(s.owing(), 10); assert.equal(s.hist('unpaid_part'), 1);
  assert.ok(s.find(a)['Paid At'] && s.find(b)['Paid At']); s.mineUntouched();
});

t('undoing a lead that was part paid and then finished takes its whole pay back out', () => {
  const s = setup(); s.owed10(); s.owed10(); const c = s.owed10();
  s.part(25); s.act('admin_mark_paid', { findIds: [c] });
  assert.equal(s.sum(), 30);
  assert.equal(s.act('admin_unpaid', { findId: c, reason: '' }).ok, true);
  assert.equal(s.sum(), 20); assert.equal(s.owing(), 10); assert.equal(s.find(c)['Paid Amount'], '');
});

t('Pay balance on a finder with a part paid lead pays everything left, once', () => {
  const s = setup(); s.owed10(); s.owed10(); s.owed10();
  s.part(25);
  const owingIds = s.me().items.filter(x => !x.paidAt).map(x => x.findId);
  assert.equal(owingIds.length, 1);
  assert.equal(s.act('admin_mark_paid', { findIds: owingIds }).marked, 1);
  assert.equal(s.owing(), 0); assert.equal(s.sum(), 30);
  assert.equal(s.act('admin_mark_paid', { findIds: owingIds }).marked, 0);
  assert.equal(s.sum(), 30);
});

t('the checks: amount, more than owed, a stale screen, a double send, nothing owed', () => {
  const s = setup(); s.owed10(); s.owed10();
  for (const bad of ['', '0', '-5', 'abc', '1.234', '5001', '=1+1']) assert.equal(s.part(bad).ok, false, bad);
  const over = s.part(20.01); assert.equal(over.ok, false); assert.match(over.message, /owed \$20\.00/);
  const stale = s.part(5, { owing: '35' }); assert.equal(stale.error, 'changed'); assert.equal(s.owing(), 20); assert.equal(s.sum(), 0);
  assert.equal(s.part(5, { owing: '20', payId: 'abc123' }).ok, true);
  const again = s.part(5, { owing: '15', payId: 'abc123' }); assert.equal(again.already, true);
  assert.equal(s.owing(), 15); assert.equal(s.sum(), 5); assert.equal(s.hist('paid_part_total'), 1);
  assert.equal(s.part(15).ok, true); assert.equal(s.owing(), 0);
  assert.match(s.part(1).message, /not owed anything/);
  assert.equal(s.env.post({ action: 'admin_pay_part', token: s.fin, finderId: s.fid, amount: '1' }).ok, false);   // a finder cannot do this
  assert.equal(s.env.post({ action: 'admin_pay_part', finderId: s.fid, amount: '1' }).ok, false);
  assert.equal(s.part(1, { finderId: 'nope' }).error, 'not-found');
});

t('pay cannot be removed, changed or un-bought while part of it has been sent', () => {
  const s = setup(); const a = s.owed10();
  s.part(4);
  assert.match(s.act('admin_pay_remove', { findId: a }).message, /part payment/);
  assert.match(s.act('admin_mark_purchased', { findId: a }).ok ? s.act('admin_unpurchase', { findId: a, reason: '' }).message : 'x', /part payment/);
  const n = s.nego(); s.part(10);
  assert.equal(s.find(n)['Neg Paid Amount'], '');            // fees come first on the same day, so negotiation pay is untouched here
});

t('negotiation pay can be part paid and finished later', () => {
  const s = setup(); const a = s.nego(), b = s.nego();
  assert.equal(s.owing(), 0.2);
  const r = s.part(0.15);
  assert.deepEqual(r.covered.map(v => [v.findId, v.paid, v.done]), [[a, 0.1, true], [b, 0.05, false]]);
  assert.ok(s.find(a)['Neg Paid At']); assert.equal(s.find(b)['Neg Paid Amount'], '0.05');
  assert.equal(s.me().neg.paid, 0.15); assert.equal(s.me().neg.owing, 0.05); assert.equal(s.sum(), 0.15);
  const done = s.act('admin_neg_paid', { findIds: s.me().neg.owingIds });
  assert.equal(done.total, 0.05);
  assert.equal(s.owing(), 0); assert.equal(s.sum(), 0.2); assert.equal(s.rows().length, 1);
  assert.equal(s.find(b)['Neg Paid Amount'], '');
});

t('undoing a negotiation part payment puts it back and takes it out of Expenses', () => {
  const s = setup(); s.nego(); const b = s.nego();
  s.part(0.15);
  assert.equal(s.act('admin_neg_pay', { findId: b, amount: '0.20' }).ok, false);        // blocked while part paid
  assert.equal(s.act('admin_neg_paid', { findIds: [b], paid: false }).ok, true);
  assert.equal(s.find(b)['Neg Paid Amount'], ''); assert.equal(s.sum(), 0.1); assert.equal(s.owing(), 0.1);
  assert.equal(s.hist('neg_unpaid_part'), 1);
});

t('fees and negotiation pay share one oldest-first line', () => {
  const s = setup(); const n = s.nego(), a = s.owed10();
  assert.deepEqual(s.me().queue.map(q => [q.findId, q.kind]), [[n, 'neg'], [a, 'fee']]);
  const r = s.part(0.5);
  assert.deepEqual(r.covered.map(v => [v.kind, v.paid, v.done]), [['neg', 0.1, true], ['fee', 0.4, false]]);
  assert.equal(s.sum(), 0.5);
});

t('a bought device: part paying adds nothing to Expenses, finishing it adds nothing', () => {
  const s = setup(); const a = s.owed10();
  s.act('admin_mark_purchased', { findId: a });
  assert.equal(s.me().split.inCost, 10);
  const r = s.part(4); assert.equal(r.ok, true); assert.equal(r.expensed, 0);
  assert.equal(s.me().split.inCost, 6); assert.equal(s.sum(), 0);
  assert.equal(s.part(6).ok, true); assert.equal(s.owing(), 0); assert.equal(s.sum(), 0); assert.equal(s.rows().length, 0);
  assert.ok(s.find(a)['Paid At']); assert.equal(s.find(a)['Paid Amount'], '');
});

t('buying a device you part paid takes back only the part that went into Expenses', () => {
  const s = setup(); const a = s.owed10(), b = s.owed10();
  s.part(14);                                   // a done ($10), b part $4: one row of $14
  assert.equal(s.sum(), 14); assert.equal(s.rows().length, 1);
  const r = s.act('admin_mark_purchased', { findId: b });
  assert.equal(r.ok, true); assert.equal(r.outOfExpenses, 4, JSON.stringify(r));
  assert.equal(s.sum(), 10); assert.equal(s.rows().length, 1);        // the $10 for lead a is still there
  assert.equal(s.owing(), 6); assert.equal(s.me().split.inCost, 6);
  assert.equal(s.part(6).ok, true); assert.equal(s.sum(), 10); assert.equal(s.owing(), 0);
  assert.ok(s.find(a)['Paid At']);
});

t('with Expenses switched off nothing is added, and the payment still works', () => {
  const s = setup(); s.owed10(); s.owed10();
  s.act('admin_set_settings', { settings: { log_expenses: false } });
  const r = s.part(13); assert.equal(r.ok, true); assert.equal(r.expensed, 0); assert.equal(s.sum(), 0);
  assert.equal(s.part(7).ok, true); assert.equal(s.owing(), 0); assert.equal(s.sum(), 0);
});

t('a payout request stays open after a part payment and closes when the asked amount is sent', () => {
  const s = setup(); s.owed10(); s.owed10(); s.owed10();
  s.env.mail.length = 0;
  const asked = s.env.post({ action: 'payout_request', token: s.fin, email: 'sam@example.com' });
  assert.equal(asked.ok, true); assert.equal(asked.request.amount, 30);
  const r = s.part(10);
  assert.equal(r.request.requested, 30); assert.equal(r.request.sent, 10); assert.equal(r.request.amount, 20);
  assert.deepEqual(s.env.mail.map(m => m.subject), ['We got your payout request', 'Part of your payout has been sent']);
  assert.equal(s.env.mail[1].to, 'sam@example.com'); assert.match(s.env.mail[1].body, /\$10\.00 of your payout request/); assert.match(s.env.mail[1].body, /\$20\.00 is still coming/);
  assert.equal(s.me().request.amount, 20);
  const mine = s.env.post({ action: 'my_payouts', token: s.fin });
  assert.deepEqual([mine.payout.open.amount, mine.payout.open.requested, mine.payout.open.sent], [20, 30, 10]);
  assert.equal(s.part(5).request.amount, 15);
  const last = s.part(15);
  assert.equal(last.request, null); assert.equal(s.me().request, null);
  assert.deepEqual(s.env.mail.map(m => m.subject).slice(-1), ['Your payout has been sent']);
  assert.match(s.env.mail[s.env.mail.length - 1].body, /payout of \$30\.00 has been sent/);
  assert.equal(s.env.mail.filter(m => m.subject === 'Your payout has been sent').length, 1);
});

t('undoing a part payment puts the request back to what was asked; a closed request stays closed', () => {
  const s = setup(); const a = s.owed10(), b = s.owed10();
  s.env.post({ action: 'payout_request', token: s.fin, email: 'sam@example.com' });
  s.part(5);
  assert.equal(s.me().request.amount, 15); assert.equal(s.me().request.sent, 5);
  assert.equal(s.act('admin_unpaid', { findId: a, reason: '' }).ok, true);
  assert.equal(s.me().request.amount, 20); assert.equal(s.me().request.sent, 0);
  s.part(20);
  assert.equal(s.me().request, null);
  s.act('admin_unpaid', { findId: b, reason: '' });
  assert.equal(s.me().request, null);          // the scout was told it was sent; it does not reopen on its own
});

t('a request is closed by Pay balance exactly as before', () => {
  const s = setup(); const a = s.owed10();
  s.env.post({ action: 'payout_request', token: s.fin, email: 'sam@example.com' });
  s.env.mail.length = 0;
  assert.equal(s.act('admin_mark_paid', { findIds: [a] }).marked, 1);
  assert.equal(s.me().request, null);
  assert.deepEqual(s.env.mail.map(m => m.subject), ['Your payout has been sent']);
});

t('with no request the scout gets the normal alert, and sees part payments in their own totals', () => {
  const s = setup(); const a = s.owed10(), b = s.owed10();
  s.env.mail.length = 0;
  s.part(14);
  assert.equal(s.env.mail.length, 0);
  const mine = s.env.post({ action: 'my_payouts', token: s.fin });
  assert.deepEqual([mine.totals.earned, mine.totals.paid, mine.totals.owing], [20, 14, 6]);
  const it = mine.items.find(x => x.findId === b); assert.equal(it.part, 4); assert.equal(it.paidAt, '');
  assert.equal(mine.items.find(x => x.findId === a).part, 0);
  // The scout's own lead page shows the part payment, and never anything about Expenses.
  const lead = s.env.post({ action: 'get_find', token: s.fin, findId: b });
  assert.equal(lead.ok, true); assert.equal(lead.find['Paid Amount'], '4.00'); assert.equal(lead.find['Pay Expense ID'], undefined);
});

t('the sheet columns can be missing: the script adds them at the end and carries on', () => {
  const s = setup(); s.owed10(); s.owed10();
  const g = s.env.grids['Finds'], h = g[0]; const i = h.indexOf('Paid Amount');
  h.splice(i, 2); g.slice(1).forEach(r => r.splice(i, 2));
  assert.equal(s.part(15).ok, true);
  assert.equal(s.env.grids['Finds'][0].slice(-2).join('|'), 'Paid Amount|Neg Paid Amount');
  assert.equal(s.owing(), 5);
});

console.log(passed + ' passed');
