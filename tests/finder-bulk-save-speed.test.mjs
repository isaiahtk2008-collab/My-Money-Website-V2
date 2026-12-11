// Run with: node tests/finder-bulk-save-speed.test.mjs
// A batch of rejects must not re-read the whole Finds tab once per lead, and its history rows are written in one go (all of them still there).
import assert from 'node:assert/strict';
import { makeEnv } from './helpers/finder-mock.mjs';

const env = makeEnv();
env.ctx.setAdminPassword('correct-horse-battery');
const adm = env.post({ action: 'admin_login', password: 'correct-horse-battery' });
const a = env.post({ action: 'admin_add_finder', token: adm.token, name: 'Nadia' });
const act = env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok' });
const ids = [];
for (let i = 0; i < 30; i++) {
  const r = env.post({ action: 'submit', token: act.token, listingType: 'sent', dealbreakersConfirmed: true, model: 'MacBook Neo ' + i, askingPrice: String(400 + i), url: 'https://www.facebook.com/marketplace/item/' + (900000 + i) + '/' });
  assert.equal(r.ok, true, JSON.stringify(r)); ids.push(r.findId);
}
// Count full-tab reads of the Finds tab during the batch.
let fullReads = 0;
const open = env.ctx.SpreadsheetApp.openById;
env.ctx.SpreadsheetApp.openById = id => {
  const ss = open(id), gs = ss.getSheetByName;
  return Object.assign({}, ss, { getSheetByName: nm => { const sh = gs(nm); if (!sh || nm !== 'Finds') return sh;
    return Object.assign({}, sh, { getDataRange: () => { fullReads++; return sh.getDataRange(); } }); } });
};
const histBefore = env.post({ action: 'admin_get_find', token: adm.token, findId: ids[0] }).history.length;
fullReads = 0;
const r = env.post({ action: 'admin_bulk_status', token: adm.token, findIds: ids, status: 'Rejected', reason: 'Too far' });
env.ctx.SpreadsheetApp.openById = open;
assert.equal(r.ok, true, JSON.stringify(r));
assert.equal(r.done, 30);
assert.ok(fullReads <= 2, 'Finds tab read ' + fullReads + ' times for one batch');
console.log('ok - 30 rejects read the leads tab ' + fullReads + ' time(s)');
const list = env.post({ action: 'admin_finds', token: adm.token, status: 'Rejected' });
assert.equal(list.finds.length, 30);
ids.forEach(id => { const g = env.post({ action: 'admin_get_find', token: adm.token, findId: id }); assert.equal(g.find['Status'], 'Rejected'); assert.ok(g.history.length >= (id === ids[0] ? histBefore + 1 : 2), 'history kept for ' + id); });
console.log('ok - every lead saved as Rejected with its history entry');
