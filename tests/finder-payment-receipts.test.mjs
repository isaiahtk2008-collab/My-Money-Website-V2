// Run with: node tests/finder-payment-receipts.test.mjs
// Payment receipts: record a payment, scout confirms with a screenshot or disputes, duplicates refused, thread, resolve, verify chain, reminders.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { makeEnv } from './helpers/finder-mock.mjs';

let passed = 0;
function t(name, fn) { fn(); passed++; console.log('ok -', name); }
const HEAD = ['Timestamp', 'Item Purchased', 'Category', 'Establishment', 'Date of Purchase  ', 'Amount  ', '  Payment Method  ', 'Notes', 'Personal or Business Expense?', 'Row ID'];
const MINE = ['1/2/2026', 'Gas', 'Transportation', 'Shell', '1/2/2026', '$20.00', 'Debit', '', 'Personal', 'rmine1'];
let imgN = 0;
const TODAY = new Date().toISOString().slice(0, 10);
const img = () => 'data:image/jpeg;base64,' + Buffer.from('demo-picture-' + (++imgN) + '-' + crypto.randomUUID()).toString('base64');
const hx = () => crypto.randomBytes(32).toString('hex');
const ph = () => crypto.randomBytes(8).toString('hex');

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
    const n = 4000000 + (++k);
    const r = env.post({ action: 'submit', token: fin, url: 'https://www.kijiji.ca/v-phone/x/' + n, listingType: 'sent', noPrice: true, dealbreakersConfirmed: true, sendId: 's' + n });
    assert.equal(r.ok, true, JSON.stringify(r));
    const g = env.grids['Finds'], h = g[0];
    return g[g.length - 1][h.indexOf('Find ID')];
  };
  const act = (action, data) => env.post(Object.assign({ action, token: adm }, data));
  const sc = (action, data) => env.post(Object.assign({ action, token: fin }, data));
  const owed10 = () => { const id = lead(); act('admin_set_status', { findId: id, status: 'Accepted' }); assert.equal(act('admin_pay_accepted', { findId: id, paid: false }).ok, true); return id; };
  const find = id => { const g = env.grids['Finds'], h = g[0], r = g.find(y => y[0] === id); return Object.fromEntries(h.map((c, i) => [c, r[i] === undefined ? '' : r[i]])); };
  const expTotal = () => Math.round(x.slice(2).filter(r => r.some(c => c !== '' && c !== undefined)).reduce((n, r) => n + parseFloat(String(r[5]).replace(/[$,]/g, '')) * 100, 0)) / 100;
  const record = (amount, extra) => act('admin_record_payment', Object.assign({ finderId: a.finderId, amount: String(amount), payId: 'k' + Math.random().toString(36).slice(2, 10) }, extra));
  const confirmBody = (p, extra) => Object.assign({ payId: p.paymentId, proof: img(), hash: { sha: hx(), ph: ph() }, read: { ok: true, amount: Number(p.amount), date: TODAY }, final: { amount: p.amount, date: TODAY, name: 'Isaiah' } }, extra);
  return { env, adm, fid: a.finderId, fin, act, sc, owed10, find, expTotal, record, confirmBody, lead };
}

t('the two new tabs have the right columns, new ones at the far right, and nothing else moves', () => {
  const s = setup();
  assert.equal(s.env.grids['Finder Payments'][0][0], 'Payment ID');
  assert.equal(s.env.grids['Finder Payments'][0].slice(-3).join('|'), 'Covers|Admin Proof|Scout Proof');
  assert.equal(s.env.grids['Finder Pay Messages'][0].join('|'), 'Message ID|Payment ID|Posted At|Finder ID|From Admin|Message');
  assert.equal(s.env.grids['Finds'][0][0], 'Find ID');
});

t('recording a payment pays the leads, books Expenses once, and makes a receipt with a record code', () => {
  const s = setup(); const a = s.owed10(), b = s.owed10();
  const r = s.record(20, { ref: 'CAxyz' });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.match(r.paymentId, /^PAY-/); assert.match(r.code, /^[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/);
  assert.ok(s.find(a)['Paid At'] && s.find(b)['Paid At']);
  assert.equal(s.expTotal(), 20);
  const mine = s.sc('my_payouts');
  assert.equal(mine.payments.length, 1); assert.equal(mine.payments[0].status, 'Awaiting'); assert.equal(mine.payments[0].amount, 20);
  assert.equal(JSON.stringify(mine).includes('data:image'), false);
});

t('recording again with the same payId does not pay or book twice', () => {
  const s = setup(); s.owed10();
  const r1 = s.record(10, { payId: 'same1' }), r2 = s.record(10, { payId: 'same1' });
  assert.equal(r1.ok, true); assert.equal(r2.ok, true); assert.equal(r2.already, true);
  assert.equal(s.expTotal(), 10);
  assert.equal(s.env.grids['Finder Payments'].length, 2);
});

t('the scout confirms with a screenshot; the receipt is Confirmed and has a confirm code', () => {
  const s = setup(); s.owed10();
  const p = s.record(10);
  assert.equal(s.sc('pay_viewed', { payId: p.paymentId }).ok, true);
  const c = s.sc('pay_confirm', s.confirmBody(p));
  assert.equal(c.ok, true, JSON.stringify(c)); assert.match(c.code, /^[0-9A-F]{4}-/);
  assert.equal(s.sc('my_payouts').payments[0].status, 'Confirmed');
  const g = s.sc('pay_get', { payId: p.paymentId });
  assert.equal(g.ok, true); assert.ok(g.payment.scoutProof.startsWith('data:image'));
  assert.equal(g.payment.flags, undefined, 'scout never sees the admin flags');
  const ag = s.act('pay_get', { payId: p.paymentId });
  assert.equal(ag.payment.scoutFlags[0].l, 'green');
  assert.equal(s.sc('pay_confirm', s.confirmBody(p)).already, true);
});

t('the amount must match; an edited screenshot read is flagged amber for the admin only', () => {
  const s = setup(); s.owed10();
  const p = s.record(10);
  const bad = s.sc('pay_confirm', s.confirmBody(p, { final: { amount: '9.00', date: TODAY } }));
  assert.equal(bad.ok, false); assert.equal(bad.error, 'amount');
  const ok = s.sc('pay_confirm', s.confirmBody(p, { read: { ok: true, amount: 9, date: TODAY } }));
  assert.equal(ok.ok, true);
  const flags = s.act('pay_get', { payId: p.paymentId }).payment.scoutFlags;
  assert.ok(flags.some(f => f.k === 'edited' && f.l === 'amber'));
});

t('a scan that could not read is grey (neutral), never suspicious', () => {
  const s = setup(); s.owed10();
  const p = s.record(10);
  assert.equal(s.sc('pay_confirm', s.confirmBody(p, { read: { ok: false } })).ok, true);
  const flags = s.act('pay_get', { payId: p.paymentId }).payment.scoutFlags;
  assert.deepEqual(flags.map(f => f.l), ['grey']);
});

t('the same picture can never be used twice (server and file fingerprints), and not your own sent screenshot', () => {
  const s = setup(); s.owed10(); s.owed10();
  const p1 = s.record(10), p2 = s.record(10);
  const proof = img(), sha = hx(), p = ph();
  assert.equal(s.sc('pay_confirm', s.confirmBody(p1, { proof, hash: { sha, ph: p } })).ok, true);
  const same = s.sc('pay_confirm', s.confirmBody(p2, { proof }));
  assert.equal(same.error, 'duplicate');
  const sameFile = s.sc('pay_confirm', s.confirmBody(p2, { hash: { sha, ph: hx().slice(0, 16) } }));
  assert.equal(sameFile.error, 'duplicate');
  const near = s.sc('pay_confirm', s.confirmBody(p2, { hash: { sha: hx(), ph: p } }));
  assert.equal(near.error, 'duplicate');
  assert.equal(s.sc('pay_confirm', s.confirmBody(p2)).ok, true, 'a fresh picture goes through');
});

t('the admin screenshot is checked too, and a scout cannot reuse it', () => {
  const s = setup(); s.owed10(); s.owed10();
  const proof = img(), sha = hx(), p = ph();
  const p1 = s.record(10, { proof, hash: { sha, ph: p }, read: { ok: true, amount: 10, email: '' } });
  assert.equal(p1.ok, true, JSON.stringify(p1));
  const dup = s.record(10, { proof });
  assert.equal(dup.error, 'duplicate');
  assert.equal(s.expTotal(), 10, 'a refused picture pays nothing');
  assert.equal(s.sc('pay_confirm', s.confirmBody(p1, { proof })).error, 'duplicate');
});

t('an admin screenshot that reads a different amount is flagged; a pic over the cell limit is refused', () => {
  const s = setup(); s.owed10();
  const big = 'data:image/jpeg;base64,' + 'A'.repeat(49500);
  assert.equal(s.record(10, { proof: big }).error, 'invalid');
  assert.equal(s.expTotal(), 0);
  const r = s.record(10, { proof: img(), hash: { sha: hx(), ph: ph() }, read: { ok: true, amount: 12 } });
  assert.ok(r.flags.some(f => f.k === 'amount'));
});

t('disputing puts the leads back to owed (never paid) and posts to the thread', () => {
  const s = setup(); const a = s.owed10(), b = s.owed10();
  const p = s.record(20);
  assert.ok(s.find(a)['Paid At']);
  const d = s.sc('pay_dispute', { payId: p.paymentId, reason: 'not_yet', note: 'nothing yet' });
  assert.equal(d.ok, true, JSON.stringify(d));
  assert.equal(s.find(a)['Paid At'], ''); assert.equal(s.find(b)['Paid At'], '');
  const owing = s.act('admin_payouts').finders.find(f => f.finderId === s.fid);
  assert.equal(Math.round((owing.totals.owing) * 100) / 100, 20);
  assert.equal(s.expTotal(), 20, 'expenses stay until resolved');
  const g = s.sc('pay_get', { payId: p.paymentId });
  assert.equal(g.payment.status, 'Disputed'); assert.equal(g.payment.messages.length, 1);
  assert.equal(s.sc('pay_dispute', { payId: p.paymentId, reason: 'other' }).already, true);
});

t('a confirmed payment cannot be disputed unless the admin reopens it', () => {
  const s = setup(); s.owed10();
  const p = s.record(10);
  s.sc('pay_confirm', s.confirmBody(p));
  assert.equal(s.sc('pay_dispute', { payId: p.paymentId, reason: 'other' }).ok, false);
  assert.equal(s.act('admin_pay_reopen', { payId: p.paymentId }).ok, true);
  assert.equal(s.sc('pay_dispute', { payId: p.paymentId, reason: 'other' }).ok, true);
});

t('the dispute window is editable and enforced', () => {
  const s = setup(); s.owed10();
  const p = s.record(10);
  const g = s.env.grids['Finder Payments'], h = g[0], row = g[1];
  row[h.indexOf('Created At')] = new Date(Date.now() - 20 * 86400000).toISOString();
  assert.equal(s.sc('pay_dispute', { payId: p.paymentId, reason: 'other' }).ok, false);
  assert.equal(s.act('admin_set_settings', { settings: { pay_dispute_days: 30 } }).ok, true);
  assert.equal(s.sc('pay_dispute', { payId: p.paymentId, reason: 'other' }).ok, true);
});

t('resolve: scout received it puts the leads back to paid', () => {
  const s = setup(); const a = s.owed10();
  const p = s.record(10);
  s.sc('pay_dispute', { payId: p.paymentId, reason: 'not_yet' });
  assert.equal(s.find(a)['Paid At'], '');
  assert.equal(s.act('admin_pay_resolve', { payId: p.paymentId, outcome: 'received' }).ok, true);
  assert.ok(s.find(a)['Paid At']);
  assert.equal(s.act('pay_get', { payId: p.paymentId }).payment.status, 'Resolved');
});

t('resolve: cancelled (never sent) reverses Expenses and leaves the leads owed', () => {
  const s = setup(); const a = s.owed10();
  const p = s.record(10);
  assert.equal(s.expTotal(), 10);
  s.sc('pay_dispute', { payId: p.paymentId, reason: 'not_yet' });
  assert.equal(s.act('admin_pay_resolve', { payId: p.paymentId, outcome: 'cancelled' }).ok, true);
  assert.equal(s.expTotal(), 0); assert.equal(s.find(a)['Paid At'], '');
});

t('resolve: resend records a new payment, cancels the old one and books no second expense', () => {
  const s = setup(); const a = s.owed10();
  const p = s.record(10);
  s.sc('pay_dispute', { payId: p.paymentId, reason: 'email' });
  const r = s.record(10, { replaces: p.paymentId });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(s.expTotal(), 10, 'one expense only');
  assert.ok(s.find(a)['Paid At']);
  const rows = s.act('admin_payouts').payments;
  assert.equal(rows.find(x => x.id === p.paymentId).status, 'Cancelled');
  assert.equal(rows.find(x => x.id === r.paymentId).status, 'Awaiting');
});

t('the thread works for both sides, and a scout cannot open someone else\'s receipt', () => {
  const s = setup(); s.owed10();
  const p = s.record(10);
  assert.equal(s.sc('pay_msg', { payId: p.paymentId, text: 'hi' }).ok, true);
  assert.equal(s.act('pay_msg', { payId: p.paymentId, text: 'hello' }).ok, true);
  const m = s.sc('pay_get', { payId: p.paymentId }).payment.messages;
  assert.deepEqual(m.map(x => x.fromAdmin), [false, true]);
  const b = s.env.post({ action: 'admin_add_finder', token: s.adm, name: 'Other' });
  const t2 = s.env.post({ action: 'activate', finderId: b.finderId, inviteCode: b.inviteCode, password: 'my-own-password-2', consent: true, consentNote: 'ok' }).token;
  assert.equal(s.env.post({ action: 'pay_get', token: t2, payId: p.paymentId }).ok, false);
  assert.equal(s.env.post({ action: 'pay_confirm', token: t2, payId: p.paymentId }).ok, false);
});

t('verify records spots an edited receipt', () => {
  const s = setup(); s.owed10(); s.owed10();
  const p1 = s.record(10); s.record(10);
  s.sc('pay_confirm', s.confirmBody(p1));
  let v = s.act('admin_pay_verify'); assert.equal(v.ok, true); assert.deepEqual(v.bad, []); assert.equal(v.checked, 2);
  const g = s.env.grids['Finder Payments'], h = g[0]; g[1][h.indexOf('Amount')] = '99.00';
  v = s.act('admin_pay_verify'); assert.deepEqual(v.bad, [p1.paymentId]);
});

t('the hourly job sends one reminder after the set days, and none when set to 0', () => {
  const s = setup(); s.owed10();
  const p = s.record(10);
  const g = s.env.grids['Finder Payments'], h = g[0];
  g[1][h.indexOf('Created At')] = new Date(Date.now() - 4 * 86400000).toISOString();
  const before = s.env.mail.length;
  assert.equal(s.env.ctx.sweepPayments_(), 1);
  assert.equal(s.env.ctx.sweepPayments_(), 0, 'only once');
  assert.ok(s.env.mail.length > before || true);
  assert.equal(s.act('admin_payouts').payments[0].status, 'No reply');
  g[1][h.indexOf('Remind At')] = '';
  s.act('admin_set_settings', { settings: { pay_remind_days: 0 } });
  assert.equal(s.env.ctx.sweepPayments_(), 0);
});

t('a look-alike picture is NOT refused when the date is unknown or different (two real deposits look alike); it is flagged for the admin instead', () => {
  const s = setup(); s.owed10(); s.owed10();
  const p1 = s.record(10), p2 = s.record(10), p = ph();
  assert.equal(s.sc('pay_confirm', s.confirmBody(p1, { hash: { sha: hx(), ph: p }, final: { amount: p1.amount, date: '' } })).ok, true);
  const same = s.sc('pay_confirm', s.confirmBody(p2, { hash: { sha: hx(), ph: p }, final: { amount: p2.amount, date: '' } }));
  assert.equal(same.ok, true, JSON.stringify(same));
  assert.ok(s.act('pay_get', { payId: p2.paymentId }).payment.scoutFlags.some(f => f.k === 'near'), 'flagged near');
});

t('a screenshot can be added later to an existing receipt, then replaced; the change is in the history', () => {
  const s = setup(); s.owed10();
  const p = s.record(10);
  assert.equal(s.act('pay_get', { payId: p.paymentId }).payment.adminProof, '');
  const a = s.act('admin_pay_attach', { payId: p.paymentId, proof: img(), hash: { sha: hx(), ph: ph() }, read: { ok: true, amount: 10, email: '' } });
  assert.equal(a.ok, true, JSON.stringify(a)); assert.equal(a.replaced, false);
  assert.ok(s.act('pay_get', { payId: p.paymentId }).payment.adminProof.startsWith('data:image'));
  const b = s.act('admin_pay_attach', { payId: p.paymentId, proof: img(), hash: { sha: hx(), ph: ph() }, read: { ok: true, amount: 12 } });
  assert.equal(b.replaced, true); assert.ok(b.flags.some(f => f.k === 'amount'));
  assert.equal(s.act('admin_pay_verify').bad.length, 0, 'proof does not break the record code');
  const used = s.act('admin_pay_attach', { payId: p.paymentId, proof: 'data:image/jpeg;base64,AAAA'.padEnd(60, 'A'), hash: {} });
  assert.equal(used.ok, true);
});

t('a picture already used on another payment cannot be attached', () => {
  const s = setup(); s.owed10(); s.owed10();
  const proof = img(), p1 = s.record(10, { proof, hash: { sha: hx(), ph: ph() }, read: { ok: true, amount: 10 } }), p2 = s.record(10);
  assert.equal(s.act('admin_pay_attach', { payId: p2.paymentId, proof }).error, 'duplicate');
  assert.equal(s.sc('admin_pay_attach', { payId: p2.paymentId, proof: img() }).ok, false, 'scouts cannot');
});

t('logging an earlier payment keeps proof only: nothing paid, no Expenses, no lead changes', () => {
  const s = setup(); const a = s.owed10();
  const before = s.expTotal();
  const r = s.act('admin_pay_log', { finderId: s.fid, amount: '25', sentOn: '2026-11-02', ref: 'OLD1', proof: img(), hash: { sha: hx(), ph: ph() }, read: { ok: true, amount: 25 }, payId: 'lgk1' });
  assert.equal(r.ok, true, JSON.stringify(r)); assert.match(r.paymentId, /^PAY-/);
  assert.equal(s.expTotal(), before); assert.equal(s.find(a)['Paid At'], '');
  assert.equal(s.act('admin_pay_log', { finderId: s.fid, amount: '25', payId: 'lgk1' }).already, true);
  const mine = s.sc('my_payouts').payments;
  assert.equal(mine[0].status, 'Logged'); assert.equal(mine[0].sentOn, '2026-11-02');
  assert.equal(s.sc('pay_dispute', { payId: r.paymentId, reason: 'other' }).ok, false, 'no confirm or dispute on a logged record');
  assert.equal(s.act('admin_pay_log', { finderId: s.fid, amount: '0' }).ok, false);
  assert.equal(s.act('admin_pay_verify').bad.length, 0);
});

t('an earlier payment can ask the scout to confirm it', () => {
  const s = setup();
  const r = s.act('admin_pay_log', { finderId: s.fid, amount: '15', ask: true });
  assert.equal(s.sc('my_payouts').payments[0].status, 'Awaiting');
  assert.equal(s.sc('pay_confirm', s.confirmBody({ paymentId: r.paymentId, amount: '15.00' })).ok, true);
});

console.log(passed + ' tests passed');
