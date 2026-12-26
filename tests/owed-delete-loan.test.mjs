// Run with: node --test tests/owed-delete-loan.test.mjs
// Deleting an OLD (closed) loan: only the Status cell changes (the sheet row stays), the loan leaves every total,
// Restore puts the old status back, and open loans or deposits can never be deleted.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const html = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'index.html'), 'utf8');
const block = html.slice(html.indexOf('const OWED_LOAN_STATUSES'), html.indexOf('/* ===== TRADING + PRE-IPO MODELS'));
const D = (y, m, d) => new Date(y, m - 1, d);
const ctx = {
  Date, Math, JSON, Object, Array, String, Set, Boolean,
  TODAY: D(2026, 12, 26),
  num: v => { const n = parseFloat(String(v).replace(/[$,]/g, '')); return isNaN(n) ? null : n; },
  pd: v => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || '')); return m ? D(+m[1], +m[2], +m[3]) : null; },
  diffD: (x, y) => Math.round((y - x) / 864e5),
  isoDay: d => d.toISOString().slice(0, 10),
  mny: n => '$' + n, M: n => '$' + n, fdy: d => d.toISOString().slice(0, 10), esc: s => String(s == null ? '' : s),
  store: { D: { items: [] } }, LS: { get: () => null }
};
vm.createContext(ctx);
vm.runInContext(block + '\nthis.api={owedModel,owedDeleteChanges,owedRows,owedDeletedHtml};', ctx);
const { owedModel, owedDeleteChanges, owedRows, owedDeletedHtml } = ctx.api;

const row = o => Object.assign({ 'Row ID': 'r1', Type: 'Loan', Person: 'Ali', 'Total Amount': 10, 'Amount Paid': 15, Status: 'Returned', 'Date Closed': '2026-11-20' }, o);
const model = rows => owedModel({ Owed: { rows: rows.map((r, i) => Object.assign({ _row: i + 2 }, r)) } }, ctx.TODAY);
const plain = v => JSON.parse(JSON.stringify(v));

for (const was of ['Returned', 'Written off']) {
  test(`delete then restore a ${was} loan changes only Status`, () => {
    const del = owedDeleteChanges(model([row({ Status: was })]).loans[0], false);
    assert.deepEqual(plain(del.changes), { Status: `Deleted (${was})` });
    assert.equal(del.expect['Row ID'], 'r1');
    assert.equal(del.expect.Status, was);
    const gone = model([row(del.patch)]);
    assert.equal(gone.loans.length, 0);
    assert.equal(gone.deletedLoans.length, 1);
    assert.deepEqual(plain(owedDeleteChanges(gone.deletedLoans[0], true).changes), { Status: was });
  });
}
test('a deleted loan counts in no total', () => {
  const t = model([row({ Status: 'Deleted (Returned)' })]).totals;
  assert.equal(t.loansClosed, 0);
  assert.equal(t.loanProfit, 0);
  assert.equal(t.loansOpen, 0);
  assert.equal(t.owedToMe, 0);
});
test('open loans and loans without a Row ID cannot be deleted', () => {
  assert.ok(owedDeleteChanges(model([row({ Status: 'Out' })]).loans[0], false).error);
  assert.ok(owedDeleteChanges(model([row({ 'Row ID': '' })]).loans[0], false).error);
});
test('Delete shows on closed loans only, Restore on deleted ones', () => {
  assert.match(owedRows(model([row()]).loans, 'loan'), /data-owed-del="r1"/);
  assert.doesNotMatch(owedRows(model([row({ Status: 'Out' })]).loans, 'loan'), /data-owed-del/);
  assert.doesNotMatch(owedRows(model([row({ Type: 'Deposit', Status: 'Picked Up' })]).deps, 'dep'), /data-owed-del/);
  assert.match(owedDeletedHtml(model([row({ Status: 'Deleted (Returned)' })]).deletedLoans), /data-owed-restore="r1"/);
});
test('deleted loans stay reachable inside the Closed list, even when nothing else is closed', () => {
  const m = model([row({ Status: 'Deleted (Returned)' })]);
  const out = owedRows(m.loans, 'loan', m.deletedLoans);
  assert.match(out, /Closed \(0\)/);
  assert.match(out, /Deleted \(1\)/);
});
