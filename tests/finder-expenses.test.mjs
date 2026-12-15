// Run with: node tests/finder-expenses.test.mjs
// Scout money in the Expenses tab: what goes in, what stays out, no double counting, undo, and your own rows are never touched.
import assert from 'node:assert/strict';
import { makeEnv } from './helpers/finder-mock.mjs';

let passed = 0;
function t(name, fn) { fn(); passed++; console.log('ok -', name); }
const HEAD = ['Timestamp', 'Item Purchased', 'Category', 'Establishment', 'Date of Purchase  ', 'Amount  ', '  Payment Method  ', 'Notes', 'Personal or Business Expense?', 'Row ID'];
const MINE = ['1/2/2026', 'Gas', 'Transportation', 'Shell', '1/2/2026', '$20.00', 'Debit', '', 'Personal', 'rmine1'];

function setup(head = HEAD) {
  const env = makeEnv();
  const x = env.sentinel['Expenses'];
  x.length = 0; x.push(head.slice(), MINE.slice(0, head.length));
  env.ctx.setAdminPassword('correct-horse-battery');
  const adm = env.post({ action: 'admin_login', password: 'correct-horse-battery' }).token;
  const a = env.post({ action: 'admin_add_finder', token: adm, name: 'Sam' });
  const fin = env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok' }).token;
  let k = 0;
  const lead = () => {
    const n = 2000000 + (++k);
    const r = env.post({ action: 'submit', token: fin, url: 'https://www.kijiji.ca/v-phone/x/' + n, listingType: 'sent', noPrice: true, dealbreakersConfirmed: true, sendId: 's' + n });
    assert.equal(r.ok, true, JSON.stringify(r));
    const g = env.grids['Finds'], h = g[0];
    return g[g.length - 1][h.indexOf('Find ID')];
  };
  const act = (action, data) => env.post(Object.assign({ action, token: adm }, data));
  const nego = () => { const id = lead(); assert.equal(act('admin_set_status', { findId: id, status: 'In negotiation' }).ok, true); return id; };
  const accept = () => { const id = lead(); assert.equal(act('admin_set_status', { findId: id, status: 'Accepted' }).ok, true); return id; };
  // Scout rows only (yours are checked separately).
  const rows = () => x.slice(2).filter(r => r.some(c => c !== '' && c !== undefined)).map(r => Object.fromEntries(x[0].map((h, i) => [h.trim(), r[i] === undefined ? '' : r[i]])));
  const sum = () => Math.round(rows().reduce((n, r) => n + r['Amount'] * 100, 0)) / 100;
  const find = id => { const g = env.grids['Finds'], h = g[0], r = g.find(y => y[0] === id); return Object.fromEntries(h.map((c, i) => [c, r[i] === undefined ? '' : r[i]])); };
  const mineUntouched = () => assert.deepEqual(x[1], MINE.slice(0, head.length));
  return { env, adm, fid: a.finderId, fin, act, nego, accept, rows, sum, find, mineUntouched, x };
}

t('negotiation pay goes in as one Business row per payment, and paying twice adds nothing', () => {
  const s = setup(); const a = s.nego(), b = s.nego();
  const r = s.act('admin_neg_paid', { findIds: [a, b] });
  assert.equal(r.expensed, 0.2, JSON.stringify(r)); assert.equal(s.rows().length, 1);
  const row = s.rows()[0];
  assert.equal(row['Amount'], 0.2); assert.equal(row['Category'], 'Scout Pay'); assert.equal(row['Personal or Business Expense?'], 'Business'); assert.equal(row['Payment Method'], 'Interac');
  assert.match(row['Item Purchased'], /negotiation pay - Sam/); assert.match(row['Row ID'], /^spp/);
  s.act('admin_neg_paid', { findIds: [a, b] });
  assert.equal(s.rows().length, 1); assert.equal(s.sum(), 0.2); s.mineUntouched();
});

t('negotiation pay stays an expense even when you buy the device', () => {
  const s = setup(); const a = s.nego();
  s.act('admin_neg_paid', { findIds: [a] });
  s.act('admin_set_status', { findId: a, status: 'Accepted' });
  assert.equal(s.act('admin_mark_purchased', { findId: a }).ok, true);
  assert.equal(s.sum(), 0.1);
});

t('fee on a bought device is never added', () => {
  const s = setup(); const a = s.accept();
  s.act('admin_mark_purchased', { findId: a });
  const r = s.act('admin_mark_paid', { findId: a });
  assert.equal(r.expensed, 0); assert.equal(s.rows().length, 0);
  assert.equal(s.act('admin_payouts').expenses.deviceCost, 10);
});

t('pay on accept is added, then comes out again if you buy the device', () => {
  const s = setup(); const a = s.accept(), b = s.accept();
  s.act('admin_pay_accepted', { findId: a, paid: true });
  s.act('admin_pay_accepted', { findId: b, paid: false });
  assert.equal(s.sum(), 10);
  assert.equal(s.act('admin_mark_paid', { findIds: [b] }).expensed, 10);
  assert.equal(s.sum(), 20);
  const r = s.act('admin_mark_purchased', { findId: a });
  assert.equal(r.outOfExpenses, 10, JSON.stringify(r));
  assert.equal(s.sum(), 10); assert.equal(s.rows().length, 1); s.mineUntouched();
});

t('undo paid takes back only its own share of a row', () => {
  const s = setup(); const a = s.nego(), b = s.nego();
  s.act('admin_neg_paid', { findIds: [a, b] });
  s.act('admin_neg_paid', { findIds: [a], paid: false });
  assert.equal(s.sum(), 0.1);
  s.act('admin_neg_paid', { findIds: [b], paid: false });
  assert.equal(s.rows().length, 0); s.mineUntouched();
  const c = s.accept();
  s.act('admin_pay_accepted', { findId: c, paid: true });
  assert.equal(s.act('admin_unpaid', { findId: c }).ok, true);
  assert.equal(s.rows().length, 0); s.mineUntouched();
});

t('setupTabs imports existing negotiation pay once, dated when it was earned, and paying later adds nothing', () => {
  const s = setup(); const a = s.nego(), b = s.nego(), c = s.nego();
  const h = s.env.grids['Finder History'], hh = h[0];
  h.filter(r => r[hh.indexOf('Action')] === 'neg_pay_set' && r[hh.indexOf('Find ID')] === a).forEach(r => { r[hh.indexOf('Timestamp')] = '2026-12-11T17:00:00.000Z'; });
  s.env.ctx.setupTabs();
  assert.equal(s.rows().length, 2); assert.equal(s.sum(), 0.3);
  const old = s.rows()[0]['Date of Purchase'];
  assert.equal(old.getFullYear() + '-' + (old.getMonth() + 1) + '-' + old.getDate(), '2026-12-11');
  s.env.ctx.setupTabs();
  assert.equal(s.sum(), 0.3, 'second run adds nothing');
  const d = s.nego(); s.env.ctx.setupTabs();
  assert.equal(s.sum(), 0.3, 'pay earned after the import waits until it is paid');
  assert.equal(s.act('admin_neg_paid', { findIds: [d] }).expensed, 0.1);
  assert.equal(s.sum(), 0.4);
  s.act('admin_neg_paid', { findIds: [d], paid: false });
  const r = s.act('admin_neg_paid', { findIds: [a, b, c] });
  assert.equal(r.marked, 3); assert.equal(r.expensed, 0); assert.equal(s.sum(), 0.3);
  s.act('admin_neg_paid', { findIds: [a], paid: false });
  assert.equal(s.sum(), 0.3, 'undo keeps imported pay');
  assert.equal(s.act('admin_neg_pay', { findId: a, amount: '0.50' }).ok, true);
  assert.equal(s.sum(), 0.7); s.mineUntouched();
});

t('payout screen numbers: what would go to Expenses and what is already in device cost', () => {
  const s = setup(); s.nego(); const b = s.accept();
  s.act('admin_mark_purchased', { findId: b });
  assert.deepEqual(s.act('admin_payouts').finders[0].split, { toExpense: 0.1, inCost: 10 });
  s.env.ctx.setupTabs();
  assert.deepEqual(s.act('admin_payouts').finders[0].split, { toExpense: 0, inCost: 10 });
  assert.equal(s.act('admin_payouts').expenses.expenses, 0.1);
});

t('bonus: added once, needs a reason, finders cannot use it', () => {
  const s = setup();
  assert.equal(s.act('admin_scout_extra', { finderId: s.fid, amount: '5', note: '' }).ok, false);
  assert.equal(s.act('admin_scout_extra', { finderId: s.fid, amount: '0', note: 'x' }).ok, false);
  assert.equal(s.act('admin_scout_extra', { finderId: s.fid, amount: '5', note: '=HYPERLINK("x")', sendId: 'abc' }).ok, true);
  assert.equal(s.act('admin_scout_extra', { finderId: s.fid, amount: '5', note: 'again', sendId: 'abc' }).already, true);
  assert.equal(s.rows().length, 1); assert.equal(s.sum(), 5); assert.equal(s.rows()[0]['Notes'][0], "'");
  assert.equal(s.env.post({ action: 'admin_scout_extra', token: s.fin, finderId: s.fid, amount: '5', note: 'me' }).ok, false);
  assert.equal(s.rows().length, 1); s.mineUntouched();
});

t('switched off: payments still record, nothing goes to Expenses', () => {
  const s = setup(); const a = s.nego();
  assert.equal(s.act('admin_set_settings', { settings: { log_expenses: false } }).ok, true);
  assert.equal(s.act('admin_neg_paid', { findIds: [a] }).marked, 1);
  s.env.ctx.setupTabs();
  assert.equal(s.rows().length, 0); assert.equal(s.act('admin_payouts').expenses, null);
});

t('Expenses tab without a Row ID column: payment records, warns, and nothing is written', () => {
  const s = setup(HEAD.slice(0, 9)); const a = s.nego();
  const r = s.act('admin_neg_paid', { findIds: [a] });
  assert.equal(r.marked, 1); assert.match(r.expenseNote, /NOT added/);
  assert.equal(s.find(a)['Neg Expense ID'], ''); assert.equal(s.x.length, 2);
});

t('an import that stopped half way (leads tagged, no row) is finished on the next run, once', () => {
  const s = setup(); s.nego(); const b = s.nego();
  const g = s.env.grids['Finds'], h = g[0];
  g.slice(1).forEach(r => { r[h.indexOf('Neg Expense ID')] = 'spihalfdone'; });
  s.env.ctx.setupTabs();
  assert.equal(s.sum(), 0.2); assert.match(s.find(b)['Neg Expense ID'], /^spi/); assert.notEqual(s.find(b)['Neg Expense ID'], 'spihalfdone');
  s.env.ctx.setupTabs();
  assert.equal(s.sum(), 0.2); s.mineUntouched();
});

console.log(passed + ' passed');
