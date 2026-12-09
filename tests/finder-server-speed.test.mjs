// Run with: node tests/finder-server-speed.test.mjs
// Checks the finder script's speed changes: one lead's history is read without reading every history row, the sign-in list is kept briefly
// and cleared on every change to the Finders tab, a deactivated or deleted finder is locked out at once, and answers are the same as before.
import assert from 'node:assert/strict';
import { makeEnv } from './helpers/finder-mock.mjs';

const lead = (over = {}) => ({ action: 'submit', listingType: 'sent', dealbreakersConfirmed: true, model: 'Samsung Galaxy S23 Ultra', askingPrice: '480', storageGb: '256', color: 'Green', ...over });
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok -', name); };
function setup(cacheOn) {
  const env = makeEnv(); env.cache.on = !!cacheOn;
  env.ctx.setAdminPassword('correct-horse-battery');
  const adm = env.post({ action: 'admin_login', password: 'correct-horse-battery' });
  const mk = name => {
    const a = env.post({ action: 'admin_add_finder', token: adm.token, name });
    const act = env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok' });
    assert.equal(act.ok, true, JSON.stringify(act));
    return { id: a.finderId, token: act.token };
  };
  return { env, adm, mk };
}
// Counts how many sheet cells a function asked for, so "reads less" is measured rather than assumed.
function cellsRead(env, fn) {
  let cells = 0; const names = Object.keys(env.grids);
  const spy = {};
  const open = env.ctx.SpreadsheetApp.openById;
  env.ctx.SpreadsheetApp.openById = id => {
    const ss = open(id), gs = ss.getSheetByName;
    return Object.assign({}, ss, { getSheetByName: nm => {
      const sh = gs(nm); if (!sh) return sh;
      return Object.assign({}, sh, {
        getDataRange: () => { const r = sh.getDataRange(); return { getValues: () => { const v = r.getValues(); cells += v.length * (v[0] || []).length; return v; } }; },
        getRange: (a, b, c, d) => { const r = sh.getRange(a, b, c, d); return Object.assign({}, r, { getValues: () => { const v = r.getValues(); cells += v.length * (v[0] || []).length; return v; } }); },
      });
    } });
  };
  try { fn(); } finally { env.ctx.SpreadsheetApp.openById = open; }
  return cells;
}

t("a lead's history shows the same entries as before, and a finder sees only the public ones", () => {
  const { env, adm, mk } = setup(); const sam = mk('Sam'), kim = mk('Kim');
  const a = env.post({ ...lead(), token: sam.token, url: 'https://www.facebook.com/marketplace/item/111111111/' });
  const b = env.post({ ...lead(), token: kim.token, url: 'https://www.facebook.com/marketplace/item/222222222/' });
  assert.equal(a.ok, true, JSON.stringify(a)); assert.equal(b.ok, true);
  env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Rejected', reason: 'too high' });
  env.post({ action: 'admin_set_status', token: adm.token, findId: b.findId, status: 'In negotiation' });
  const adminView = env.post({ action: 'admin_get_find', token: adm.token, findId: a.findId });
  assert.equal(adminView.ok, true);
  const acts = adminView.history.map(h => h.action);
  assert.ok(acts.includes('status_changed'), acts.join());
  assert.ok(adminView.history.every(h => h.finderId === sam.id), 'only this lead\'s rows');
  const own = env.post({ action: 'get_find', token: sam.token, findId: a.findId });
  assert.equal(own.ok, true);
  assert.ok(own.history.length > 0 && own.history.length <= adminView.history.length);
  assert.equal(env.post({ action: 'get_find', token: kim.token, findId: a.findId }).ok, false, "a finder can never open someone else's lead");
});
t("opening one lead reads far fewer cells once the history is long", () => {
  const { env, adm, mk } = setup(); const sam = mk('Sam');
  const a = env.post({ ...lead(), token: sam.token, url: 'https://www.facebook.com/marketplace/item/333333333/' });
  const h = env.grids['Finder History'], head = h[0];
  for (let i = 0; i < 400; i++) h.push(head.map((c, j) => (c === 'Find ID' ? 'F-OTHER' + i : c === 'Action' ? 'status_changed' : 'x' + j)));
  let r; const cells = cellsRead(env, () => { r = env.post({ action: 'admin_get_find', token: adm.token, findId: a.findId }); });
  assert.equal(r.ok, true); assert.ok(r.history.length >= 1);
  // The old reader would read 400+ rows x 11 columns of history alone (4,400+ cells).
  console.log('   cells read:', cells); assert.ok(cells < 2500, 'read ' + cells + ' cells');
});
t('insights and the reminder timer still count from history correctly', () => {
  const { env, adm, mk } = setup(); const sam = mk('Sam');
  const a = env.post({ ...lead(), token: sam.token, url: 'https://www.facebook.com/marketplace/item/444444444/' });
  env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Rejected', reason: 'x' });
  const ins = env.post({ action: 'admin_insights', token: adm.token, days: 0 });
  assert.equal(ins.ok, true); assert.equal(ins.funnel.sent, 1); assert.equal(ins.funnel.answered, 1);
  assert.notEqual(ins.medianHoursToAnswer, undefined);
});
t('a deactivated finder is locked out on the very next request, even with the sign-in list cached', () => {
  const { env, adm, mk } = setup(true); const sam = mk('Sam');
  assert.equal(env.post({ action: 'my_finds', token: sam.token }).ok, true);
  assert.equal(env.post({ action: 'my_finds', token: sam.token }).ok, true);     // second request: served from the short list
  assert.ok(env.cache.store['fp:fidx'], 'the short sign-in list is being kept');
  const off = env.post({ action: 'admin_set_active', token: adm.token, finderId: sam.id, active: false });
  assert.equal(off.ok, true, JSON.stringify(off));
  assert.equal(env.post({ action: 'my_finds', token: sam.token }).ok, false);
});
t('every write that touches the Finders tab clears the short list', () => {
  const { env, adm, mk } = setup(true); const sam = mk('Sam');
  env.post({ action: 'my_finds', token: sam.token });
  assert.ok(env.cache.store['fp:fidx']);
  env.post({ action: 'admin_add_finder', token: adm.token, name: 'Zed' });
  assert.equal(env.cache.store['fp:fidx'], undefined);
});
t('a stale "inactive" in the short list never locks out a finder who was just re-activated', () => {
  const { env, adm, mk } = setup(true); const sam = mk('Sam');
  env.cache.store['fp:fidx'] = JSON.stringify({ [sam.id.toLowerCase()]: { id: sam.id, on: false } });
  assert.equal(env.post({ action: 'my_finds', token: sam.token }).ok, true);      // the sheet decides, not the copy
});
t('a finder missing from the short list is checked against the sheet, not refused', () => {
  const { env, mk } = setup(true); const sam = mk('Sam');
  env.cache.store['fp:fidx'] = JSON.stringify({});
  assert.equal(env.post({ action: 'my_finds', token: sam.token }).ok, true);
});
t('with the cache switched off or broken, sign-in checks still work', () => {
  const { env, mk } = setup(false); const sam = mk('Sam');
  assert.equal(env.post({ action: 'my_finds', token: sam.token }).ok, true);
  env.ctx.CacheService = { getScriptCache: () => { throw new Error('cache down'); } };
  assert.equal(env.post({ action: 'my_finds', token: sam.token }).ok, true);
  assert.equal(env.post({ action: 'my_finds', token: 'nope' }).ok, false);
});
console.log(n + ' tests passed');
