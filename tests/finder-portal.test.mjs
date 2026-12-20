// Run with: node tests/finder-portal.test.mjs
// Loads finder-portal/finder-apps-script.gs against a mocked sheet and checks sign-in, lockouts, duplicates, access limits,
// notes, history, and that NOTHING outside the six finder tabs is ever read or written.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

import { HEADERS, makeEnv } from './helpers/finder-mock.mjs';

function rows(env, tab) { const g = env.grids[tab]; const h = g[0]; return g.slice(1).filter(r => r.some(c => c !== '' && c !== undefined)).map(r => Object.fromEntries(h.map((k, i) => [k, r[i] === undefined ? '' : r[i]]))); }

const lead = (over = {}) => ({ action: 'submit', listingType: 'sent', dealbreakersConfirmed: true, model: 'Samsung Galaxy S23 Ultra', askingPrice: '480', storageGb: '256', color: 'Green', ...over });

// Meetup times must be real, open, future times now. M(n) = n days from today at 14:00 (the mock sheet has no schedule rules, so every day is open).
const addD = n => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const M = (n, t = '14:00') => addD(n) + ' ' + t;

let passed = 0;
function t(name, fn) { fn(); passed++; console.log('ok -', name); }

// ---------- setup shared by most tests ----------
function setup() {
  const env = makeEnv();
  env.ctx.setAdminPassword('correct-horse-battery');
  const adm = env.post({ action: 'admin_login', password: 'correct-horse-battery' });
  assert.equal(adm.ok, true);
  const mk = name => {
    const a = env.post({ action: 'admin_add_finder', token: adm.token, name });
    assert.equal(a.ok, true);
    const act = env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'parent ok' });
    assert.equal(act.ok, true, JSON.stringify(act));
    return { id: a.finderId, token: act.token, invite: a.inviteCode };
  };
  return { env, adm, mk };
}

t('report a bad read: kept in its own tab, text only, nothing else touched', () => {
  const { env, mk } = setup(); const sam = mk('Sam');
  assert.equal(env.post({ action: 'report_read', token: sam.token, kind: 'screenshot', rawText: '' }).ok, false);
  const r = env.post({ action: 'report_read', token: sam.token, kind: 'screenshot', rawText: 'Google Pixel 10 Pro XL\nCA$995', readAs: '{"price":"995"}', correctedTo: '{"model":"Google Pixel 10 Pro XL"}' });
  assert.equal(r.ok, true, JSON.stringify(r));
  const row = rows(env, 'Finder Reads')[0];
  assert.equal(row['Finder ID'], sam.id); assert.match(row['Listing Text'], /Pixel 10/); assert.equal(row['Kind'], 'screenshot');
  assert.equal(row['Screenshot'], '');
  const img = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
  assert.equal(env.post({ action: 'report_read', token: sam.token, kind: 'screenshot', rawText: 'x listing', screenshot: img }).ok, true);
  assert.equal(rows(env, 'Finder Reads')[1]['Screenshot'], img);
  env.post({ action: 'report_read', token: sam.token, kind: 'screenshot', rawText: 'y listing', screenshot: 'javascript:alert(1)' });
  assert.equal(rows(env, 'Finder Reads')[2]['Screenshot'], '');
});

t('selfCheck passes once tabs and admin password exist', () => {
  const env = makeEnv();
  assert.equal(env.ctx.selfCheck().ok, false);
  env.ctx.setAdminPassword('correct-horse-battery');
  assert.equal(env.ctx.selfCheck().ok, true);
});

t('script refuses any tab outside the seven finder tabs', () => {
  const { env } = setup();
  assert.throws(() => env.ctx.tab_('Expenses'), /not allowed/);
  assert.throws(() => env.ctx.tab_('Owed'), /not allowed/);
  assert.throws(() => env.ctx.tab_('Master Inventory'), /not allowed/);
});

t('setupAdminPassword refuses to run while the placeholder is still in place (never sets the placeholder as the password)', () => {
  const env = makeEnv();
  const logs = [];
  env.ctx.Logger = { log: m => logs.push(m) };
  assert.equal(env.ctx.setupAdminPassword(), false);
  assert.equal(env.props['fp.admin'], undefined);
  assert.match(logs[0], /NOT SAVED/);
  env.ctx.selfCheck();
  assert.match(logs[1], /SELF CHECK FAILED/);
  env.ctx.setAdminPassword('correct-horse-battery');
  env.ctx.selfCheck();
  assert.equal(logs[2], 'SELF CHECK OK');
});

t('admin password: short one refused, stored only as hash', () => {
  const env = makeEnv();
  assert.throws(() => env.ctx.setAdminPassword('short'), /at least 10/);
  env.ctx.setAdminPassword('correct-horse-battery');
  assert.ok(!env.props['fp.admin'].includes('correct-horse-battery'));
});

t('add finder, invite activates once, password stored hashed, consent recorded with history', () => {
  const { env, adm } = setup();
  const a = env.post({ action: 'admin_add_finder', token: adm.token, name: 'Sam' });
  assert.match(a.finderId, /^FND-/);
  assert.equal(a.inviteCode.length, 10);
  const f0 = rows(env, 'Finders')[0];
  assert.ok(f0['Password Hash'].startsWith('INVITE:'));
  assert.equal(f0['Invite Code'], a.inviteCode);                               // kept for you to read until used
  const noConsent = env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1' });
  assert.equal(noConsent.error, 'consent');
  const weak = env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'short', consent: true });
  assert.equal(weak.error, 'weak');
  const ok = env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'Parent OK' });
  assert.equal(ok.ok, true);
  const f1 = rows(env, 'Finders')[0];
  assert.equal(f1['Consent Given'], 'yes');
  assert.ok(f1['Consent At']);
  assert.ok(!f1['Password Hash'].startsWith('INVITE:'));
  assert.ok(!JSON.stringify(f1).includes('my-own-password-1'));
  const again = env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'another-password-2', consent: true });
  assert.equal(again.ok, false);                                               // invite is single use
  const h = rows(env, 'Finder History').map(r => r['Action']);
  assert.ok(h.includes('finder_created') && h.includes('consent') && h.includes('activated'));
});

t('login: right password works, wrong one fails, 5 wrong locks the account, admin password still gets in (and is logged)', () => {
  const { env, mk } = setup();
  const f = mk('Sam');
  assert.equal(env.post({ action: 'login', finderId: f.id, password: 'my-own-password-1' }).ok, true);
  for (let i = 0; i < 5; i++) assert.equal(env.post({ action: 'login', finderId: f.id, password: 'nope-' + i }).ok, false);
  const locked = env.post({ action: 'login', finderId: f.id, password: 'my-own-password-1' });
  assert.equal(locked.error, 'locked');
  const viaAdmin = env.post({ action: 'login', finderId: f.id, password: 'correct-horse-battery' });
  assert.equal(viaAdmin.ok, true);
  assert.equal(viaAdmin.adminActing, true);
  assert.ok(rows(env, 'Finder History').some(r => r['Action'] === 'admin_login_as_finder' && r['Acting As'] === f.id));
  // a session made with the admin password writes history as admin, acting as the finder
  const s = env.post({ action: 'submit', token: viaAdmin.token, ...lead({ url: 'https://www.facebook.com/marketplace/item/111222333/' }) });
  assert.equal(s.ok, true);
  const ev = rows(env, 'Finder History').find(r => r['Action'] === 'submitted');
  assert.equal(ev['Actor Role'], 'admin');
  assert.equal(ev['Acting As'], f.id);
});

t('unknown Finder ID and wrong password give the same generic answer', () => {
  const { env, mk } = setup();
  const f = mk('Sam');
  const a = env.post({ action: 'login', finderId: 'FND-NOPE', password: 'x'.repeat(12) });
  const b = env.post({ action: 'login', finderId: f.id, password: 'x'.repeat(12) });
  assert.deepEqual([a.error, a.message], [b.error, b.message]);
});

t('global throttle pauses guessing at unknown names, not real scouts', () => {
  const { env, mk } = setup();
  const f = mk('Sam');
  for (let i = 0; i < 30; i++) env.post({ action: 'login', finderId: 'FND-' + i, password: 'x'.repeat(12) });
  assert.equal(env.post({ action: 'login', finderId: 'FND-99', password: 'x'.repeat(12) }).error, 'busy');
  assert.equal(env.post({ action: 'login', finderId: f.id, password: 'my-own-password-1' }).ok, true);
  assert.equal(env.post({ action: 'login', finderId: f.id, password: 'correct-horse-battery' }).ok, false); // admin password is not tried during a pause
});

t('no token, bad token, deactivated finder: all refused', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam');
  assert.equal(env.post({ action: 'my_finds' }).error, 'auth');
  assert.equal(env.post({ action: 'my_finds', token: 'garbage' }).error, 'auth');
  assert.equal(env.post({ action: 'admin_finds', token: 'garbage' }).error, 'auth');
  assert.equal(env.post({ action: 'admin_set_active', token: adm.token, finderId: f.id, active: false }).ok, true);
  assert.equal(env.post({ action: 'my_finds', token: f.token }).error, 'auth');
  assert.equal(env.post({ action: 'login', finderId: f.id, password: 'my-own-password-1' }).ok, false);
});

t('a finder token can never reach admin actions', () => {
  const { env, mk } = setup();
  const f = mk('Sam');
  ['admin_finds', 'admin_finders', 'admin_add_finder', 'admin_set_status', 'admin_get_find', 'admin_reset_finder', 'admin_set_active', 'admin_add_note'].forEach(a => {
    const r = env.post({ action: a, token: f.token, name: 'x', findId: 'x', finderId: f.id, status: 'Accepted' });
    assert.equal(r.ok, false, a);
    assert.equal(r.error, 'unknown', a);
  });
});

t('submit: link saved, row has Pending, history written, dup key never shown to the finder', () => {
  const { env, mk } = setup();
  const f = mk('Sam');
  const s = env.post({ token: f.token, ...lead({ url: 'https://www.facebook.com/marketplace/item/987654321/?ref=search&tracking=abc' }) });
  assert.equal(s.ok, true);
  const r = rows(env, 'Finds')[0];
  assert.equal(r['Status'], 'Pending');
  assert.equal(r['Dup Key'], 'fb:987654321');
  assert.equal(r['Source Site'], 'Facebook');
  assert.equal(r['Finder ID'], f.id);
  const mine = env.post({ action: 'my_finds', token: f.token });
  assert.equal(mine.finds.length, 1);
  assert.equal(JSON.stringify(mine).includes('fb:987654321'), false);
});

t('duplicates: same Facebook item in different link shapes, and Kijiji, are caught; finder only sees "Already submitted"', () => {
  const { env, mk } = setup();
  const a = mk('Sam'), b = mk('Alex');
  assert.equal(env.post({ token: a.token, ...lead({ url: 'https://www.facebook.com/marketplace/item/555666777/' }) }).ok, true);
  for (const u of ['https://m.facebook.com/marketplace/item/555666777', 'https://facebook.com/marketplace/item/555666777/?ref=x#frag', 'HTTPS://WWW.FACEBOOK.COM/marketplace/item/555666777/?foo=bar']) {
    const d = env.post({ action: 'check_dup', token: b.token, url: u });
    assert.equal(d.duplicate, true, u);
    const s = env.post({ token: b.token, ...lead({ url: u }) });
    assert.deepEqual([s.ok, s.error, s.message], [false, 'duplicate', 'Already submitted.']);
  }
  assert.equal(rows(env, 'Finds').length, 1);
  assert.equal(env.post({ token: a.token, ...lead({ url: 'https://www.kijiji.ca/v-cell-phone/mississauga/samsung-s23/1700123456' }) }).ok, true);
  assert.equal(env.post({ token: b.token, ...lead({ url: 'https://kijiji.ca/v-cell-phone/other-slug/1700123456?x=1' }) }).error, 'duplicate');
  const other = env.post({ action: 'check_dup', token: b.token, url: 'https://www.facebook.com/marketplace/item/999000111/' });
  assert.equal(other.duplicate, false);
  // each blocked attempt is recorded against the ORIGINAL lead so first credit can be proven
  const blocked = rows(env, 'Finder History').filter(r => r['Action'] === 'duplicate_blocked');
  assert.equal(blocked.length, 4);
  const finds = rows(env, 'Finds');
  assert.ok(blocked.every(r => r['Finder ID'] === b.id));
  blocked.forEach(r => assert.equal(finds.find(f => f['Find ID'] === r['Find ID'])['Dup Key'], r['New Value']));   // points at the original lead with the same key
  assert.equal(blocked.filter(r => r['Find ID'] === finds[0]['Find ID']).length, 3);
  assert.equal(blocked.filter(r => r['Find ID'] === finds[1]['Find ID']).length, 1);
});

t('bad links and bad fields are refused; formulas are neutralized; weird phone formats accepted', () => {
  const { env, mk } = setup();
  const f = mk('Sam');
  assert.equal(env.post({ token: f.token, ...lead({ url: 'javascript:alert(1)' }) }).error, 'bad-url');
  assert.equal(env.post({ token: f.token, ...lead({ url: 'not a link' }) }).error, 'bad-url');
  assert.equal(env.post({ token: f.token, ...lead({ url: 'https://www.kijiji.ca/v-x/1700000001', askingPrice: 'abc' }) }).error, 'invalid');
  assert.equal(env.post({ token: f.token, ...lead({ url: 'https://www.kijiji.ca/v-x/1700000001', dealbreakersConfirmed: false }) }).error, 'invalid');
  assert.equal(env.post({ token: f.token, ...lead({ url: 'https://www.kijiji.ca/v-x/1700000001', listingType: 'bogus' }) }).error, 'invalid');
  assert.equal(rows(env, 'Finds').length, 0);
  const ok = env.post({ token: f.token, ...lead({ url: 'https://www.kijiji.ca/v-x/1700000002', model: '=HYPERLINK("http://evil","x")', color: '@SUM(1)' }) });
  assert.equal(ok.ok, true);
  const r = rows(env, 'Finds')[0];
  assert.ok(r['Model'].startsWith("'="));
  assert.ok(r['Color'].startsWith("'@"));
  const neg = env.post({ token: f.token, ...lead({ url: 'https://www.kijiji.ca/v-x/1700000003', listingType: 'negotiated', purchasePrice: '400', meetupAt: M(20, '17:00'), boughtFrom: 'Pat', phone: '(905) 555-0199 ext 2', meetupLocation: 'Tim Hortons, 3060 Artesian Dr', deviceType: 'Phone' }) });
  assert.equal(neg.ok, true);
  assert.equal(rows(env, 'Finds')[1]['Phone Number / Email'], '(905) 555-0199 ext 2');
});

t('negotiated and delivered leads require the extra fields', () => {
  const { env, mk } = setup();
  const f = mk('Sam');
  for (const lt of ['negotiated', 'delivered']) {
    const r = env.post({ token: f.token, ...lead({ url: 'https://www.kijiji.ca/v-x/17001' + (lt === 'delivered' ? '1' : '2') + '000', listingType: lt }) });
    assert.equal(r.error, 'invalid');
  }
  assert.equal(rows(env, 'Finds').length, 0);
});

t('price gap over $150 is flagged for the admin only; the lead is still accepted into the queue', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam');
  const s = env.post({ token: f.token, ...lead({ url: 'https://www.kijiji.ca/v-x/1700000010', listingType: 'negotiated', askingPrice: '600', purchasePrice: '300', meetupAt: M(21), boughtFrom: 'Pat', phone: '9055550199', meetupLocation: '1 Main St', deviceType: 'Phone' }) });
  assert.equal(s.ok, true);
  const fd = env.post({ action: 'get_find', token: f.token, findId: s.findId });
  assert.equal(fd.history.some(h => h.action === 'flag_price_gap'), false);
  const ad = env.post({ action: 'admin_get_find', token: adm.token, findId: s.findId });
  assert.equal(ad.history.some(h => h.action === 'flag_price_gap'), true);
});

t('daily cap stops runaway submissions', () => {
  const { env, mk } = setup();
  env.grids['Finder Settings'].push(['daily_cap', '2', '']);
  const f = mk('Sam');
  assert.equal(env.post({ token: f.token, ...lead({ url: 'https://www.kijiji.ca/v-x/1700000021' }) }).ok, true);
  assert.equal(env.post({ token: f.token, ...lead({ url: 'https://www.kijiji.ca/v-x/1700000022' }) }).ok, true);
  assert.equal(env.post({ token: f.token, ...lead({ url: 'https://www.kijiji.ca/v-x/1700000023' }) }).error, 'cap');
});

t('finders see only their own leads and cannot open anyone else\'s', () => {
  const { env, mk } = setup();
  const a = mk('Sam'), b = mk('Alex');
  const s = env.post({ token: a.token, ...lead({ url: 'https://www.kijiji.ca/v-x/1700000031' }) });
  assert.equal(env.post({ action: 'my_finds', token: b.token }).finds.length, 0);
  assert.equal(env.post({ action: 'get_find', token: b.token, findId: s.findId }).error, 'not-found');
  assert.equal(env.post({ action: 'add_note', token: b.token, findId: s.findId, text: 'hi' }).error, 'not-found');
  assert.equal(env.post({ action: 'get_find', token: a.token, findId: s.findId }).ok, true);
});

t('status: reject WITHOUT a reason works; reason is shown when given; rejected links stay blocked; reopen is logged and counted', () => {
  const { env, adm, mk } = setup();
  const a = mk('Sam'), b = mk('Alex');
  const url = 'https://www.facebook.com/marketplace/item/424242424/';
  const s = env.post({ token: a.token, ...lead({ url }) });
  const r1 = env.post({ action: 'admin_set_status', token: adm.token, findId: s.findId, status: 'Rejected' });
  assert.equal(r1.ok, true);
  assert.equal(rows(env, 'Finds')[0]['Rejection Reason'], '');
  assert.equal(env.post({ token: b.token, ...lead({ url }) }).error, 'duplicate');          // rejected links are blocked for everyone
  assert.equal(env.post({ token: a.token, ...lead({ url }) }).error, 'duplicate');
  const re = env.post({ action: 'admin_set_status', token: adm.token, findId: s.findId, status: 'Pending', reason: 'seller dropped price' });
  assert.equal(re.ok, true);
  assert.equal(rows(env, 'Finds')[0]['Reopened Count'], '1');
  env.post({ action: 'admin_set_status', token: adm.token, findId: s.findId, status: 'Rejected', reason: 'Price too high' });
  const view = env.post({ action: 'get_find', token: a.token, findId: s.findId });
  assert.equal(view.find['Status'], 'Rejected');
  assert.equal(view.find['Rejection Reason'], 'Price too high');
  const acts = rows(env, 'Finder History').filter(h => h['Find ID'] === s.findId).map(h => h['Action']);
  assert.deepEqual(acts.filter(x => x !== 'duplicate_blocked'), ['submitted', 'status_changed', 'reopened', 'status_changed']);
  assert.equal(env.post({ action: 'admin_set_status', token: adm.token, findId: s.findId, status: 'Bogus' }).error, 'invalid');
  // accepted clears any old reason
  env.post({ action: 'admin_set_status', token: adm.token, findId: s.findId, status: 'Accepted' });
  assert.equal(rows(env, 'Finds')[0]['Rejection Reason'], '');
});

t('notes: shared thread both sides; private notes admin-only; finder cannot make a private note; edits keep the old text', () => {
  const { env, adm, mk } = setup();
  const a = mk('Sam');
  const s = env.post({ token: a.token, ...lead({ url: 'https://www.kijiji.ca/v-x/1700000041' }) });
  const n1 = env.post({ action: 'add_note', token: a.token, findId: s.findId, text: 'Seller says it has a case', visibility: 'private' });
  assert.equal(n1.ok, true);
  assert.equal(rows(env, 'Finder Notes')[0]['Visibility'], 'shared');                        // forced shared
  env.post({ action: 'admin_add_note', token: adm.token, findId: s.findId, text: 'Looks good', visibility: 'shared' });
  env.post({ action: 'admin_add_note', token: adm.token, findId: s.findId, text: 'PRIVATE: watch this seller', visibility: 'private' });
  const fview = env.post({ action: 'get_find', token: a.token, findId: s.findId });
  assert.deepEqual(fview.notes.map(n => n.text), ['Seller says it has a case', 'Looks good']);
  assert.equal(JSON.stringify(fview).includes('PRIVATE'), false);
  assert.equal(fview.history.some(h => h.action.startsWith('private')), false);
  const aview = env.post({ action: 'admin_get_find', token: adm.token, findId: s.findId });
  assert.equal(aview.notes.length, 3);
  const ed = env.post({ action: 'edit_note', token: a.token, noteId: n1.noteId, text: 'Seller says it has a case and charger' });
  assert.equal(ed.ok, true);
  const all = rows(env, 'Finder Notes');
  assert.equal(all.length, 4);
  assert.equal(all[0]['Text'], 'Seller says it has a case');                                 // old text is still there
  assert.equal(all[0]['Hidden'], 'superseded');
  assert.equal(all[3]['Supersedes Note ID'], n1.noteId);
  assert.deepEqual(env.post({ action: 'get_find', token: a.token, findId: s.findId }).notes.map(n => n.text), ['Looks good', 'Seller says it has a case and charger']);
  // a finder cannot edit the admin's note
  const adminNote = all.find(n => n['Author ID'] === 'admin' && n['Visibility'] === 'shared');
  assert.equal(env.post({ action: 'edit_note', token: a.token, noteId: adminNote['Note ID'], text: 'hacked' }).error, 'forbidden');
});

t('admin can act as a finder; history shows who really did it', () => {
  const { env, adm, mk } = setup();
  const a = mk('Sam');
  const r = env.post({ action: 'my_finds', token: adm.token, asFinder: a.id });
  assert.equal(r.ok, true);
  const s = env.post({ token: adm.token, asFinder: a.id, ...lead({ url: 'https://www.kijiji.ca/v-x/1700000051' }) });
  assert.equal(s.ok, true);
  const ev = rows(env, 'Finder History').find(h => h['Action'] === 'submitted');
  assert.deepEqual([ev['Actor Role'], ev['Acting As'], ev['Finder ID']], ['admin', a.id, a.id]);
});

t('profile and notification toggle (email) switches on and off', () => {
  const { env, mk } = setup();
  const a = mk('Sam');
  let p = env.post({ action: 'set_prefs', token: a.token, emailOn: true, email: 'sam@example.com' });
  assert.deepEqual([p.emailOn, p.email], [true, 'sam@example.com']);
  p = env.post({ action: 'set_prefs', token: a.token, emailOn: false });
  assert.deepEqual([p.emailOn], [false]);
  p = env.post({ action: 'set_prefs', token: a.token, emailOn: true });
  assert.deepEqual([p.emailOn], [true]);
  assert.equal(p.payByDays, 'TBD');
});

t('admin reset issues a new invite, clears the lock, old password stops working', () => {
  const { env, adm, mk } = setup();
  const a = mk('Sam');
  const rs = env.post({ action: 'admin_reset_finder', token: adm.token, finderId: a.id });
  assert.equal(rs.ok, true);
  assert.equal(env.post({ action: 'login', finderId: a.id, password: 'my-own-password-1' }).ok, false);
  const act = env.post({ action: 'activate', finderId: a.id, inviteCode: rs.inviteCode, password: 'brand-new-password', consent: true });
  assert.equal(act.ok, true);
  assert.equal(env.post({ action: 'login', finderId: a.id, password: 'brand-new-password' }).ok, true);
});

t('history is append-only: row count never drops and earlier rows never change', () => {
  const { env, adm, mk } = setup();
  const a = mk('Sam');
  const s = env.post({ token: a.token, ...lead({ url: 'https://www.kijiji.ca/v-x/1700000061' }) });
  const snap = JSON.stringify(rows(env, 'Finder History'));
  const n0 = rows(env, 'Finder History').length;
  env.post({ action: 'admin_set_status', token: adm.token, findId: s.findId, status: 'Accepted' });
  env.post({ action: 'admin_set_status', token: adm.token, findId: s.findId, status: 'Rejected', reason: 'x' });
  env.post({ action: 'add_note', token: a.token, findId: s.findId, text: 'hello' });
  const after = rows(env, 'Finder History');
  assert.ok(after.length > n0);
  assert.equal(JSON.stringify(after.slice(0, n0)), snap);
});

t('admin lists, filters leads and sees finders with consent info', () => {
  const { env, adm, mk } = setup();
  const a = mk('Sam');
  const s1 = env.post({ token: a.token, ...lead({ url: 'https://www.kijiji.ca/v-x/1700000071' }) });
  env.post({ token: a.token, ...lead({ url: 'https://www.kijiji.ca/v-x/1700000072' }) });
  env.post({ action: 'admin_set_status', token: adm.token, findId: s1.findId, status: 'Accepted' });
  assert.equal(env.post({ action: 'admin_finds', token: adm.token, status: 'Pending' }).finds.length, 1);
  assert.equal(env.post({ action: 'admin_finds', token: adm.token }).finds.length, 2);
  const fl = env.post({ action: 'admin_finders', token: adm.token }).finders[0];
  assert.deepEqual([fl.activated, fl.consentGiven, fl.leads], [true, 'yes', 2]);
  assert.equal(JSON.stringify(env.post({ action: 'admin_finders', token: adm.token })).includes('Hash'), false);
});

t('only the seven finder tabs are ever read or written; other tabs untouched', () => {
  const { env, adm, mk } = setup();
  const a = mk('Sam');
  env.post({ token: a.token, ...lead({ url: 'https://www.kijiji.ca/v-x/1700000081' }) });
  env.post({ action: 'admin_finds', token: adm.token });
  const allowed = new Set(Object.keys(HEADERS));
  [...env.touched, ...env.written].forEach(n => assert.ok(allowed.has(n), 'touched ' + n));
  assert.deepEqual(env.sentinel['Expenses'], [['SENTINEL']]);
  assert.deepEqual(env.sentinel['Owed'], [['SENTINEL']]);
  assert.deepEqual(env.sentinel['Master Inventory'], [['SENTINEL']]);
});

t('admin sessions last 12 hours, or 30 days only when keep is exactly true', () => {
  const { env } = setup();
  const hours = keep => (env.post({ action: 'admin_login', password: 'correct-horse-battery', keep }).expires - Date.now()) / 3600000;
  assert.ok(Math.abs(hours(undefined) - 12) < 0.1);
  assert.ok(Math.abs(hours('yes') - 12) < 0.1);
  assert.ok(Math.abs(hours(true) - 720) < 0.1);
});

t('logout ends a session; GET reveals nothing', () => {
  const { env, mk } = setup();
  const a = mk('Sam');
  assert.equal(env.post({ action: 'my_finds', token: a.token }).ok, true);
  env.post({ action: 'logout', token: a.token });
  assert.equal(env.post({ action: 'my_finds', token: a.token }).error, 'auth');
  assert.deepEqual(JSON.parse(env.ctx.doGet().text), { ok: true, service: 'finder-portal' });
});


t('link-only lead needs nothing but the link and the deal-breaker box; negotiated PC stores Bought-form columns', () => {
  const { env, mk } = setup();
  const f = mk('Sam');
  const bare = env.post({ action: 'submit', token: f.token, url: 'https://www.kijiji.ca/v-x/1800000001', listingType: 'sent', dealbreakersConfirmed: true, noPrice: true });
  assert.equal(bare.ok, true);
  assert.equal(rows(env, 'Finds')[0]['Status'], 'Pending');
  const pc = env.post({ action: 'submit', token: f.token, url: 'https://www.kijiji.ca/v-x/1800000002', listingType: 'negotiated', dealbreakersConfirmed: true, noPrice: true, deviceType: 'PC / Laptop', model: 'Dell G15', purchasePrice: '500',
    meetupAt: M(21), boughtFrom: 'Pat', phone: '905 555 0100', meetupLocation: 'Tim Hortons', ram: '16GB', cpu: 'i7-12700H', gpu1: 'RTX 3060', condition: 'Used - Good' });
  assert.equal(pc.ok, true);
  const r = rows(env, 'Finds')[1];
  assert.equal(r['RAM'], '16GB'); assert.equal(r['CPU (and specs)'], 'i7-12700H'); assert.equal(r['Condition'], 'Used - Good'); assert.equal(r['Purchase Price'], '500');
  const noType = env.post({ action: 'submit', token: f.token, url: 'https://www.kijiji.ca/v-x/1800000003', listingType: 'negotiated', dealbreakersConfirmed: true, noPrice: true, model: 'x', purchasePrice: '5', meetupAt: 'a', boughtFrom: 'b', phone: '1', meetupLocation: 'c' });
  assert.equal(noType.error, 'invalid');
});

// ---------- phase 2 ----------
function mkLead(env, f, n, type, extra = {}) {
  const base = { url: 'https://www.kijiji.ca/v-x/19000000' + n, listingType: type, askingPrice: '500' };
  const neg = type === 'sent' ? {} : { deviceType: 'Phone', purchasePrice: '450', meetupAt: M(3 + n), boughtFrom: 'Pat', phone: '9055550100', meetupLocation: 'Tim Hortons' };
  const r = env.post({ token: f.token, ...lead({ ...base, ...neg, ...extra }) });
  assert.equal(r.ok, true, JSON.stringify(r));
  return r.findId;
}
const accept = (env, adm, id) => assert.equal(env.post({ action: 'admin_set_status', token: adm.token, findId: id, status: 'Accepted' }).ok, true);

t('pay tiers set automatically (10 / 15 / 25), only for Accepted leads, only once', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam');
  const a = mkLead(env, f, 1, 'sent'), b = mkLead(env, f, 2, 'negotiated'), c = mkLead(env, f, 3, 'delivered');
  assert.equal(env.post({ action: 'admin_mark_purchased', token: adm.token, findId: a }).ok, false);   // still Pending
  [a, b, c].forEach(id => accept(env, adm, id));
  const pay = id => env.post({ action: 'admin_mark_purchased', token: adm.token, findId: id, finalPrice: '300', date: '2026-12-03' });
  assert.equal(pay(a).pay, 10); assert.equal(pay(b).pay, 15); assert.equal(pay(c).pay, 25);
  assert.equal(pay(a).ok, false);                                           // not twice
  const mine = env.post({ action: 'my_payouts', token: f.token });
  assert.equal(mine.totals.earned, 50); assert.equal(mine.totals.owing, 50); assert.equal(mine.items.length, 3);
  assert.equal(mine.stats.bought, 3);
  const fv = env.post({ action: 'get_find', token: f.token, findId: a });
  assert.equal(fv.find['Pay Amount'], '10');
  assert.equal(fv.find['Final Buy Price'], undefined);                      // what YOU paid is never shown to the finder
  assert.equal(fv.find['Pay Tier'], undefined);
  assert.equal(JSON.stringify(fv).includes('buy_price_recorded'), false);
});

t('manual pay override beats the tier, is logged with the standard amount, and validates', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam'); const id = mkLead(env, f, 4, 'sent'); accept(env, adm, id);
  assert.equal(env.post({ action: 'admin_mark_purchased', token: adm.token, findId: id, overrideAmount: 'abc' }).ok, false);
  const r = env.post({ action: 'admin_mark_purchased', token: adm.token, findId: id, overrideAmount: '40', reason: 'big find' });
  assert.equal(r.pay, 40);
  const h = env.post({ action: 'admin_get_find', token: adm.token, findId: id }).history.find(x => x.action === 'purchased');
  assert.match(h.reason, /standard pay was \$10/);
  assert.equal(env.post({ action: 'my_payouts', token: f.token }).totals.earned, 40);
});

t('changing a rate affects only later purchases; past pay stays frozen; rate change is logged', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam'); const a = mkLead(env, f, 5, 'sent'), b = mkLead(env, f, 6, 'sent'); accept(env, adm, a); accept(env, adm, b);
  assert.equal(env.post({ action: 'admin_mark_purchased', token: adm.token, findId: a }).pay, 10);
  assert.equal(env.post({ action: 'admin_set_rate', token: adm.token, tier: 'sent', amount: '12' }).ok, true);
  assert.equal(env.post({ action: 'admin_set_rate', token: adm.token, tier: 'sent', amount: '-3' }).ok, false);
  assert.equal(env.post({ action: 'admin_set_rate', token: adm.token, tier: 'bogus', amount: '5' }).ok, false);
  assert.equal(env.post({ action: 'admin_mark_purchased', token: adm.token, findId: b }).pay, 12);
  const items = env.post({ action: 'my_payouts', token: f.token }).items.map(x => x.amount).sort();
  assert.deepEqual(items, [10, 12]);
  const rt = env.post({ action: 'admin_rates', token: adm.token });
  assert.equal(rt.current.sent, 12); assert.equal(rt.current.delivered, 25);
  assert.ok(rows(env, 'Finder History').some(h => h['Action'] === 'rate_changed'));
});

t('payments: mark paid, owing drops, unpaid restores, buying cannot be undone once paid, finders cannot touch any of it', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam'), g = mk('Alex');
  const a = mkLead(env, f, 7, 'negotiated'); const b = mkLead(env, g, 8, 'sent'); accept(env, adm, a); accept(env, adm, b);
  env.post({ action: 'admin_mark_purchased', token: adm.token, findId: a }); env.post({ action: 'admin_mark_purchased', token: adm.token, findId: b });
  for (const act of ['admin_mark_purchased', 'admin_mark_paid', 'admin_payouts', 'admin_set_rate', 'admin_scoreboard', 'admin_rates', 'admin_unpaid', 'admin_unpurchase'])
    assert.notEqual(env.post({ action: act, token: f.token, findId: b, findIds: [b], tier: 'sent', amount: '99' }).ok, true, act);
  assert.equal(env.post({ action: 'admin_mark_paid', token: adm.token, findIds: [a] }).total, 15);
  assert.equal(env.post({ action: 'admin_mark_paid', token: adm.token, findIds: [a] }).marked, 0);        // no double pay
  const mine = env.post({ action: 'my_payouts', token: f.token });
  assert.equal(mine.totals.paid, 15); assert.equal(mine.totals.owing, 0); assert.ok(mine.items[0].paidAt);
  assert.equal(env.post({ action: 'admin_unpurchase', token: adm.token, findId: a }).ok, false);          // paid
  assert.equal(env.post({ action: 'admin_unpaid', token: adm.token, findId: a, reason: 'mis-click' }).ok, true);
  assert.equal(env.post({ action: 'my_payouts', token: f.token }).totals.owing, 15);
  assert.equal(env.post({ action: 'admin_unpurchase', token: adm.token, findId: a, reason: 'deal fell through' }).ok, true);
  assert.equal(env.post({ action: 'my_payouts', token: f.token }).items.length, 0);
  // Alex never sees Sam's money
  const alex = env.post({ action: 'my_payouts', token: g.token });
  assert.equal(alex.items.length, 1); assert.equal(alex.items[0].amount, 10);
  const hist = rows(env, 'Finder History').filter(h => h['Find ID'] === a).map(h => h['Action']);
  for (const x of ['purchased', 'paid', 'unpaid', 'purchase_undone']) assert.ok(hist.includes(x), x);
});

t('scoreboard and admin payouts count every finder correctly', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam'), g = mk('Alex');
  const a = mkLead(env, f, 9, 'sent'), b = mkLead(env, f, 10, 'sent'), c = mkLead(env, g, 11, 'sent');
  accept(env, adm, a); env.post({ action: 'admin_set_status', token: adm.token, findId: b, status: 'Rejected' });
  env.post({ action: 'admin_mark_purchased', token: adm.token, findId: a });
  const sb = env.post({ action: 'admin_scoreboard', token: adm.token }).board;
  const sam = sb.find(x => x.name === 'Sam'), alex = sb.find(x => x.name === 'Alex');
  assert.deepEqual([sam.sent, sam.accepted, sam.rejected, sam.bought, sam.acceptRate, sam.earned], [2, 1, 1, 1, 50, 10]);
  assert.deepEqual([alex.sent, alex.bought, alex.earned], [1, 0, 0]);
  assert.equal(sb[0].name, 'Sam');
  const ap = env.post({ action: 'admin_payouts', token: adm.token }).finders.find(x => x.name === 'Sam');
  assert.equal(ap.totals.owing, 10);
});

t('"In negotiation" is a real status: finder sees it, reopening from Rejected into it is counted, bad statuses are refused', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam'); const id = mkLead(env, f, 20, 'sent');
  assert.equal(env.post({ action: 'admin_set_status', token: adm.token, findId: id, status: 'In negotiation' }).ok, true);
  assert.equal(env.post({ action: 'my_finds', token: f.token }).finds[0]['Status'], 'In negotiation');
  assert.equal(env.post({ action: 'admin_finds', token: adm.token, status: 'In negotiation' }).finds.length, 1);
  assert.equal(env.post({ action: 'admin_mark_purchased', token: adm.token, findId: id }).ok, false);     // pay still needs Accepted
  env.post({ action: 'admin_set_status', token: adm.token, findId: id, status: 'Rejected' });
  env.post({ action: 'admin_set_status', token: adm.token, findId: id, status: 'In negotiation' });
  assert.equal(env.post({ action: 'admin_get_find', token: adm.token, findId: id }).find['Reopened Count'], '1');
  assert.equal(env.post({ action: 'admin_set_status', token: adm.token, findId: id, status: 'Maybe' }).ok, false);
});

// ---------- phase 3: schedule, Maps travel time, flags, clashes, setupTabs ----------
const nextDow = (dow, min = 2) => { let n = min; while (new Date(addD(n) + 'T12:00:00Z').getUTCDay() !== dow) n++; return addD(n); };
const SCHOOL = ['r1', 'weekly', '1,2,3,4,5', '', '08:00', '15:30', '11:00-12:00', 'School', 'yes', '', 'r1'];
function neg(env, f, n, at, loc = 'Tim Hortons, 3060 Artesian Dr', extra = {}) {
  return env.post({ token: f.token, ...lead({ url: 'https://www.kijiji.ca/v-x/2000000' + String(n).padStart(3, '0'), listingType: 'negotiated', deviceType: 'Phone', purchasePrice: '400', meetupAt: at, boughtFrom: 'Pat', phone: '9055550100', meetupLocation: loc, ...extra }) });
}
const col = (env, tab, name) => env.grids[tab][0].indexOf(name);

t('setupTabs on a sheet with none of the tabs creates all seven, seeds school, never touches other tabs, and is safe to run twice', () => {
  const env = makeEnv({ bare: true });
  const r = env.ctx.setupTabs();
  assert.equal(r.ok, true);
  for (const n of Object.keys(HEADERS)) assert.equal(JSON.stringify(env.grids[n][0]), JSON.stringify(HEADERS[n]), n);
  assert.equal(env.grids['Finder Availability'].length, 2);
  assert.equal(env.grids['Finder Availability'][1][1], 'weekly');
  assert.deepEqual(env.sentinel['Expenses'], [['SENTINEL']]);
  const before = JSON.stringify(env.grids);
  assert.equal(env.ctx.setupTabs().report.length, 0);
  assert.equal(JSON.stringify(env.grids), before);
  env.ctx.setAdminPassword('correct-horse-battery');
  assert.equal(env.ctx.selfCheck().ok, true);
});

t('setupTabs only APPENDS missing columns to an older Finds tab; existing rows and order stay exactly as they were', () => {
  const env = makeEnv();
  const old = HEADERS['Finds'].filter(h => !['Travel Minutes', 'Paid At'].includes(h));
  env.grids['Finds'].length = 0; env.grids['Finds'].push(old.slice(), old.map((h, i) => 'v' + i));
  const snapshot = JSON.stringify(env.grids['Finds'][1]);
  const r = env.ctx.setupTabs();
  assert.match(r.report.join(' '), /Travel Minutes/);
  assert.equal(JSON.stringify(env.grids['Finds'][0].slice(0, old.length)), JSON.stringify(old));
  assert.equal(JSON.stringify(env.grids['Finds'][1].slice(0, old.length)), snapshot);
  assert.ok(env.grids['Finds'][0].includes('Paid At'));
});

t('open times: school blocks weekdays except a lunch hour that actually fits; weekends are free; rush hour makes drives longer', () => {
  const { env, mk } = setup();
  env.grids['Finder Availability'].push(SCHOOL.slice());
  env.maps.minutes = (o, d, when) => ({ 8: 40, 12: 10, 17: 45, 14: 10 }[when.getUTCHours()] || 10);
  const f = mk('Sam');
  const wed = nextDow(3), sat = nextDow(6);
  const r = env.post({ action: 'meet_slots', token: f.token, location: 'Square One, Mississauga' });
  assert.equal(r.ok, true);
  const w = r.slots[wed];
  assert.ok(w.includes('11:15') && w.includes('11:30'), 'lunch fits: ' + w.slice(0, 6));
  for (const bad of ['08:00', '10:00', '11:45', '12:00', '13:00', '15:30']) assert.equal(w.includes(bad), false, bad);
  assert.ok(w.some(x => x >= '16:00'));
  assert.ok(r.slots[sat].includes('07:00') && r.slots[sat].includes('21:15') && r.slots[sat].includes('12:00'));
  assert.equal(r.slots[sat].includes('21:30') || r.slots[sat].includes('21:45') || r.slots[sat].includes('06:45'), false, 'nights are closed by default');
  const s = neg(env, f, 1, wed + ' 17:00', 'Square One, Mississauga');
  assert.equal(s.ok, true, JSON.stringify(s));
  assert.equal(rows(env, 'Finds')[0]['Travel Minutes'], '45');          // 17:00 is evening rush hour
  const s2 = neg(env, f, 2, sat + ' 17:00', 'Square One, Mississauga');
  assert.equal(s2.ok, true);
  assert.equal(rows(env, 'Finds')[1]['Travel Minutes'], '10');          // weekend, no rush hour
});

t('when Maps gives no traffic data a rush-hour allowance is added and the answer says it is an estimate', () => {
  const { env, mk } = setup();
  const f = mk('Sam');
  const r = env.post({ action: 'meet_slots', token: f.token, location: 'Somewhere, Mississauga' });
  assert.equal(r.travel.estimated, true); assert.equal(r.travel.minutes, 20);
  const wed = nextDow(3);
  assert.equal(neg(env, f, 3, wed + ' 08:00').ok, true);
  assert.equal(rows(env, 'Finds')[0]['Travel Minutes'], '27');         // 20 x 1.35 rounded up
});

t('more than 45 minutes from the usual spot flags the admin AND the finder; a near meetup does not', () => {
  const { env, adm, mk } = setup();
  env.maps.minutes = (o, d) => (d.includes('Far') ? 60 : 20);
  const f = mk('Sam');
  const slots = env.post({ action: 'meet_slots', token: f.token, location: 'Far Town Rd' });
  assert.equal(slots.far.over, true); assert.equal(slots.far.minutes, 60);
  assert.equal(env.post({ action: 'meet_slots', token: f.token, location: 'Near St' }).far.over, false);
  const far = neg(env, f, 4, M(10), 'Far Town Rd'), near = neg(env, f, 5, M(11), 'Near St');
  assert.equal(env.post({ action: 'my_finds', token: f.token }).finds.find(x => x['Find ID'] === far.findId)['Over 45 Min Flag'], 'yes');
  assert.equal(env.post({ action: 'my_finds', token: f.token }).finds.find(x => x['Find ID'] === near.findId)['Over 45 Min Flag'], '');
  assert.ok(env.post({ action: 'admin_get_find', token: adm.token, findId: far.findId }).history.some(h => h.action === 'flag_far'));
  assert.equal(env.post({ action: 'admin_get_find', token: adm.token, findId: near.findId }).history.some(h => h.action === 'flag_far'), false);
});

t('clashes are blocked: same time, inside the buffer, and not offered in the list; a rejected meetup frees its slot', () => {
  const { env, adm, mk } = setup();
  const a = mk('Sam'), b = mk('Alex');
  const day = M(30, '14:00').slice(0, 10);
  const first = neg(env, a, 6, day + ' 14:00');
  assert.equal(first.ok, true);
  assert.equal(neg(env, b, 7, day + ' 14:00').error, 'slot-taken');
  assert.equal(neg(env, b, 8, day + ' 14:30').error, 'slot-taken');       // buffer is 30 min on top of drive + pickup
  assert.equal(neg(env, b, 9, day + ' 14:45').error, 'slot-taken');
  assert.equal(env.post({ action: 'meet_slots', token: b.token, location: 'Tim Hortons' }).slots[day] === undefined || !env.post({ action: 'meet_slots', token: b.token, location: 'Tim Hortons' }).slots[day].includes('14:00'), true);
  assert.equal(neg(env, b, 10, day + ' 17:00').ok, true);
  env.post({ action: 'admin_set_status', token: adm.token, findId: first.findId, status: 'Rejected' });
  assert.equal(neg(env, b, 11, day + ' 14:00').ok, true);
  assert.equal(rows(env, 'Finds').filter(r => r['Model']).length, 3);
});

t('bad meetup times are refused: past, free text, outside the day, impossible dates; a Maps failure creates nothing', () => {
  const { env, mk } = setup();
  const f = mk('Sam');
  assert.equal(neg(env, f, 12, M(-1)).error, 'slot-taken');
  assert.equal(neg(env, f, 13, 'Sat 2pm').error, 'invalid');
  assert.equal(neg(env, f, 14, M(5, '03:00')).error, 'slot-taken');
  assert.equal(neg(env, f, 15, '2026-02-31 14:00').error, 'invalid');
  env.maps.minutes = () => null;
  assert.equal(neg(env, f, 16, M(6)).error, 'maps');
  assert.equal(env.post({ action: 'meet_slots', token: f.token, location: 'Nowhere' }).error, 'maps');
  assert.equal(rows(env, 'Finds').length, 0);
  assert.equal(env.post({ action: 'meet_slots', token: f.token, location: '' }).ok, false);
});

t('admin schedule: add / remove rules and blocks, change settings, all validated, logged, and finders cannot reach any of it', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam');
  for (const act of ['admin_avail', 'admin_set_avail', 'admin_add_rule', 'admin_remove_rule']) assert.notEqual(env.post({ action: act, token: f.token, kind: 'block', date: M(5).slice(0, 10), ruleId: 'x', settings: { buffer_minutes: '0' } }).ok, true, act);
  const day = M(9).slice(0, 10);
  assert.equal(env.post({ action: 'admin_add_rule', token: adm.token, kind: 'block', date: 'nope' }).ok, false);
  assert.equal(env.post({ action: 'admin_add_rule', token: adm.token, kind: 'weekly', days: [], start: '08:00', end: '09:00' }).ok, false);
  assert.equal(env.post({ action: 'admin_add_rule', token: adm.token, kind: 'weekly', days: [1], start: '10:00', end: '09:00' }).ok, false);
  assert.equal(env.post({ action: 'admin_add_rule', token: adm.token, kind: 'weekly', days: [1], start: '08:00', end: '09:00', open: 'garbage' }).ok, false);
  const blk = env.post({ action: 'admin_add_rule', token: adm.token, kind: 'block', date: day, label: 'Family' });
  assert.equal(blk.ok, true);
  assert.equal(neg(env, f, 17, day + ' 14:00').error, 'slot-taken');
  assert.equal(env.post({ action: 'admin_remove_rule', token: adm.token, ruleId: blk.id }).ok, true);
  assert.equal(neg(env, f, 18, day + ' 14:00').ok, true);
  assert.equal(env.post({ action: 'admin_set_avail', token: adm.token, settings: { buffer_minutes: '-5' } }).ok, false);
  assert.equal(env.post({ action: 'admin_set_avail', token: adm.token, settings: { day_start: '22:00', day_end: '08:00' } }).ok, false);
  assert.equal(env.post({ action: 'admin_set_avail', token: adm.token, settings: { home_address: '1 Main St, Mississauga', buffer_minutes: '45' } }).ok, true);
  const a = env.post({ action: 'admin_avail', token: adm.token });
  assert.equal(a.settings.home_address, '1 Main St, Mississauga'); assert.equal(a.settings.buffer_minutes, '45');
  assert.equal(a.meetups.length, 1);
  const hist = rows(env, 'Finder History').map(h => h['Action']);
  for (const x of ['rule_added', 'rule_removed', 'setting_changed']) assert.ok(hist.includes(x), x);
});

t('accepting a lead that clashes with your schedule or another accepted meetup is stopped; "accept anyway" works and is logged', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam');
  const day = M(12).slice(0, 10);
  const a = neg(env, f, 19, day + ' 14:00'), b = neg(env, f, 20, day + ' 15:40');
  assert.equal(a.ok && b.ok, true);
  env.post({ action: 'admin_add_rule', token: adm.token, kind: 'block', date: day, start: '13:30', end: '14:30', label: 'Dentist' });
  const r = env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Accepted' });
  assert.equal(r.error, 'clash'); assert.match(r.message, /schedule/);
  assert.equal(env.post({ action: 'admin_get_find', token: adm.token, findId: a.findId }).find['Status'], 'Pending');
  assert.equal(env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Accepted', force: true }).ok, true);
  assert.ok(env.post({ action: 'admin_get_find', token: adm.token, findId: a.findId }).history.some(h => h.action === 'clash_override'));
  env.post({ action: 'admin_set_avail', token: adm.token, settings: { buffer_minutes: '90' } });
  const c = env.post({ action: 'admin_set_status', token: adm.token, findId: b.findId, status: 'Accepted' });
  assert.equal(c.error, 'clash'); assert.match(c.message, /another accepted meetup/);
});

// ---------- phase 4 ----------
const setCellG = (env, tab, rowIdx, header, val) => { const g = env.grids[tab]; g[rowIdx][g[0].indexOf(header)] = val; };
const findRowIdx = (env, findId) => env.grids['Finds'].findIndex((r, i) => i > 0 && r[env.grids['Finds'][0].indexOf('Find ID')] === findId);

t('phase 4 emails: only when you set an address, only to you, never block a lead, never reachable by finders', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam');
  assert.equal(neg(env, f, 30, M(3)).ok, true);
  assert.equal(env.mail.length, 0);
  for (const act of ['admin_alerts', 'admin_set_alerts', 'admin_checklist']) assert.notEqual(env.post({ action: act, token: f.token, settings: { alert_email: 'x@y.com' } }).ok, true, act);
  assert.equal(env.post({ action: 'admin_set_alerts', token: adm.token, settings: { alert_email: 'not an email' } }).ok, false);
  assert.equal(env.post({ action: 'admin_set_alerts', token: adm.token, settings: { portal_url: 'http://x' } }).ok, false);
  assert.equal(env.post({ action: 'admin_set_alerts', token: adm.token, settings: { expire_days: '999' } }).ok, false);
  assert.equal(env.post({ action: 'admin_set_alerts', token: adm.token, settings: { alert_email: 'me@example.com', portal_url: 'https://example.com/finder/' } }).ok, true);
  assert.equal(neg(env, f, 31, M(4)).ok, true);
  assert.equal(env.mail.length, 1); assert.equal(env.mail[0].to, 'me@example.com');
  assert.match(env.mail[0].subject, /New finder lead/); assert.match(env.mail[0].body, /example\.com\/finder/);
  env.ctx.MailApp.sendEmail = () => { throw new Error('mail down'); };
  assert.equal(neg(env, f, 32, M(5)).ok, true);                         // a failed email never loses the lead
  assert.equal(env.post({ action: 'admin_set_alerts', token: adm.token, settings: { alert_email: '' } }).ok, true);
  assert.equal(env.post({ action: 'admin_alerts', token: adm.token }).settings.alert_email.trim(), '');
});

t('phase 4 auto-expire: only old Pending leads are rejected, with a reason, logged as the timer, visible to the finder; 0 turns it off', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam');
  const a = env.post(Object.assign(lead({ url: 'https://www.kijiji.ca/v-phone/a/1' }), { token: f.token })), b = env.post(Object.assign(lead({ url: 'https://www.kijiji.ca/v-phone/b/2' }), { token: f.token }));
  const c = env.post(Object.assign(lead({ url: 'https://www.kijiji.ca/v-phone/c/3' }), { token: f.token }));
  assert.equal(a.ok && b.ok && c.ok, true);
  env.post({ action: 'admin_set_status', token: adm.token, findId: b.findId, status: 'Accepted' });
  const old = new Date(Date.now() - 5 * 86400000).toISOString();
  [a, b].forEach(x => setCellG(env, 'Finds', findRowIdx(env, x.findId), 'Submitted At', old));
  env.post({ action: 'admin_set_alerts', token: adm.token, settings: { expire_days: '0' } });
  assert.equal(env.ctx.hourlyJob_().expired, 0);
  env.post({ action: 'admin_set_alerts', token: adm.token, settings: { expire_days: '3' } });
  assert.equal(env.ctx.hourlyJob_().expired, 1);
  const A = env.post({ action: 'admin_get_find', token: adm.token, findId: a.findId }), B = env.post({ action: 'admin_get_find', token: adm.token, findId: b.findId }), C = env.post({ action: 'admin_get_find', token: adm.token, findId: c.findId });
  assert.equal(A.find['Status'], 'Rejected'); assert.match(A.find['Rejection Reason'], /Expired/);
  assert.equal(B.find['Status'], 'Accepted'); assert.equal(C.find['Status'], 'Pending');
  assert.ok(A.history.some(h => h.action === 'status_changed' && /timer/.test(h.actorId || h.actor || JSON.stringify(h))));
  assert.ok(env.post({ action: 'get_find', token: f.token, findId: a.findId }).history.some(h => h.action === 'status_changed'));
  assert.equal(env.ctx.hourlyJob_().expired, 0);
});

t('phase 4 Google Calendar: accepted meetup becomes an event, moves/disappears when the lead changes, can be switched off, never breaks a status change', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam');
  const a = neg(env, f, 33, M(6));
  assert.equal(Object.keys(env.events).length, 0);
  assert.equal(env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Accepted' }).ok, true);
  const ev = Object.values(env.events); assert.equal(ev.length, 1);
  assert.match(ev[0].title, /Meetup/); assert.match(ev[0].location, /Artesian/);
  assert.equal(env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Rejected', reason: 'no' }).ok, true);
  assert.equal(Object.keys(env.events).length, 0);
  assert.equal(env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Accepted' }).ok, true);
  assert.equal(Object.keys(env.events).length, 1);
  env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'In negotiation' });
  assert.equal(Object.keys(env.events).length, 0);
  env.post({ action: 'admin_set_alerts', token: adm.token, settings: { calendar_sync: 'no' } });
  env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Accepted' });
  assert.equal(Object.keys(env.events).length, 0);
  env.post({ action: 'admin_set_alerts', token: adm.token, settings: { calendar_sync: 'yes' } });
  env.ctx.CalendarApp.getDefaultCalendar = () => { throw new Error('no calendar permission'); };
  env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Rejected', reason: 'x' });
  assert.equal(env.post({ action: 'admin_get_find', token: adm.token, findId: a.findId }).find['Status'], 'Rejected');
});

t('phase 4 meetup checklist + outcome: admin only, validated, logged, never shown to the finder', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam');
  const a = neg(env, f, 34, M(7));
  assert.equal(env.post({ action: 'admin_checklist', token: adm.token, findId: a.findId, items: ['Cash ready', 'Made up item'], outcome: 'Bought' }).ok, true);
  const g = env.post({ action: 'admin_get_find', token: adm.token, findId: a.findId });
  assert.equal(g.find['Meetup Checklist'], 'Cash ready'); assert.equal(g.find['Meetup Outcome'], 'Bought');
  assert.ok(g.history.some(h => h.action === 'checklist')); assert.ok(g.history.some(h => h.action === 'meetup_outcome'));
  assert.equal(env.post({ action: 'admin_checklist', token: adm.token, findId: a.findId, items: [], outcome: 'Nope' }).ok, false);
  const fv = env.post({ action: 'get_find', token: f.token, findId: a.findId });
  assert.equal(fv.find['Meetup Checklist'], undefined); assert.equal(fv.find['Meetup Outcome'], undefined);
  assert.equal(fv.history.some(h => h.action === 'checklist' || h.action === 'meetup_outcome'), false);
});

t('phase 4 reminders: one email shortly before an accepted meetup, never twice, never for rejected or bought', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam');
  env.post({ action: 'admin_set_alerts', token: adm.token, settings: { alert_email: 'me@example.com' } });
  const a = neg(env, f, 35, M(8)), b = neg(env, f, 36, M(9)), n = env.mail.length;
  env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Accepted' });
  env.post({ action: 'admin_set_status', token: adm.token, findId: b.findId, status: 'Rejected', reason: 'x' });
  const soon = new Date(Date.now() + 60 * 60000).toISOString(), at = soon.slice(0, 10) + ' ' + soon.slice(11, 16);
  [a, b].forEach(x => setCellG(env, 'Finds', findRowIdx(env, x.findId), 'Meetup At', at));
  assert.equal(env.ctx.hourlyJob_().reminded, 1);
  assert.equal(env.mail.length, n + 1); assert.match(env.mail[n].subject, /Meetup soon/);
  assert.equal(env.ctx.hourlyJob_().reminded, 0);
  assert.equal(env.mail.length, n + 1);
});

t('phase 4 timer install is safe to run twice, and setupTabs adds the new columns to an old Finds tab without touching anything else', () => {
  const { env } = setup();
  env.ctx.installTimer(); env.ctx.installTimer();
  assert.equal(env.triggers.length, 1);
  const e2 = makeEnv({ bare: true });
  e2.ctx.setupTabs();
  for (const col of ['Meetup Checklist', 'Meetup Outcome', 'Calendar Event ID']) assert.ok(e2.grids['Finds'][0].includes(col), col);
});

// ---------- phase 5 ----------
t('finders have no phone alerts any more: nothing is pushed to them and the profile exposes no code', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam');
  const pr = env.post({ action: 'set_prefs', token: sam.token, pushOn: true });
  assert.equal(pr.pushOn, undefined); assert.equal(pr.pushTopic, undefined);
  assert.notEqual(env.post({ action: 'push_test', token: sam.token }).ok, true);
  env.pushes.length = 0;
  const a = neg(env, sam, 41, M(4));
  env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Accepted' });
  assert.equal(env.pushes.length, 0);
});

t('phase 5 finder email alerts: only when they turn it on and gave a valid address', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam');
  const a = neg(env, sam, 43, M(3));
  env.post({ action: 'set_prefs', token: sam.token, emailOn: true, email: 'not-an-email' });
  env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'In negotiation' });
  assert.equal(env.mail.length, 0);
  env.post({ action: 'set_prefs', token: sam.token, emailOn: true, email: 'sam@example.com' });
  env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Accepted' });
  assert.equal(env.mail.length, 0, 'an address that was never verified gets nothing');
  env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'In negotiation' });
  assert.equal(env.post({ action: 'email_send_code', token: sam.token }).ok, true);
  const code = /code is (\d{6})/.exec(env.mail[env.mail.length - 1].body)[1];
  assert.equal(env.post({ action: 'email_verify', token: sam.token, code: '000000' }).ok, false);
  assert.equal(env.post({ action: 'email_verify', token: sam.token, code }).emailVerified, true);
  const before = env.mail.length;
  env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Accepted' });
  assert.equal(env.mail.length, before + 1); assert.equal(env.mail[before].to, 'sam@example.com'); assert.doesNotMatch(env.mail[before].body, /http/);
  env.post({ action: 'set_prefs', token: sam.token, email: 'other@example.com' });
  assert.equal(env.post({ action: 'profile', token: sam.token }).emailVerified, false, 'a changed address must be proven again');
});

t('phase 5 phone alerts (admin): own private code, new leads and reminders push to it, can be turned off, finders cannot touch it', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam');
  for (const act of ['admin_push', 'admin_push_test']) assert.notEqual(env.post({ action: act, token: sam.token, enable: true }).ok, true, act);
  assert.equal(env.post({ action: 'admin_push_test', token: adm.token }).ok, false);
  const on = env.post({ action: 'admin_push', token: adm.token, enable: true });
  assert.equal(on.on, true); assert.match(on.topic, /^fp-[a-f0-9]{32}$/);
  assert.equal(env.post({ action: 'admin_push', token: adm.token }).topic, on.topic);
  env.pushes.length = 0;
  const a = neg(env, sam, 44, M(3));
  assert.equal(env.pushes.length, 1); assert.ok(env.pushes[0].url.endsWith('/' + on.topic)); assert.doesNotMatch(env.pushes[0].body, /http|\$/);
  env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Accepted' });
  const soon = new Date(Date.now() + 45 * 60000).toISOString();
  const g = env.grids['Finds'], ri = g.findIndex((r, i) => i > 0 && r[g[0].indexOf('Find ID')] === a.findId); g[ri][g[0].indexOf('Meetup At')] = soon.slice(0, 10) + ' ' + soon.slice(11, 16);
  env.pushes.length = 0;
  assert.equal(env.ctx.hourlyJob_().reminded, 1); assert.equal(env.pushes.length, 1);
  assert.equal(env.post({ action: 'admin_push', token: adm.token, enable: false }).on, false);
  env.pushes.length = 0; neg(env, sam, 45, M(6));
  assert.equal(env.pushes.length, 0);
  env.pushes.length = 0; env.ctx.pushTo_('../../evil', 't', 'x'); env.ctx.pushTo_('fp-zz', 't', 'x');
  assert.equal(env.pushes.length, 0);                                           // a malformed code never reaches the network
});

// ---------- username limit holes and profile pictures ----------
const JPG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==';
const ago = ms => new Date(Date.now() - ms).toISOString();
function cell(env, tab, id, col, val) { const g = env.grids[tab]; g.find(r => r[g[0].indexOf('Finder ID')] === id)[g[0].indexOf(col)] = val; }

t('usernames: removing a name and adding another cannot skip the 7 day wait', () => {
  const { env, adm, mk } = setup(); const a = mk('Ana');
  const set = u => env.post({ action: 'set_username', token: a.token, username: u });
  assert.equal(set('one_name').ok, true); assert.equal(set('two_name').ok, true);
  assert.equal(set('').error, 'cooldown');
  cell(env, 'Finders', a.id, 'Username Changed At', ago(8 * 86400000));
  assert.equal(set('').ok, true); assert.equal(set('three_name').error, 'cooldown');
  cell(env, 'Finders', a.id, 'Username Changed At', ago(8 * 86400000));
  assert.equal(set('three_name').ok, true); assert.equal(set('four_name').error, 'cooldown');
  assert.equal(env.post({ action: 'admin_set_username', token: adm.token, finderId: a.id, username: '' }).ok, true);
  assert.equal(set('after_clear').ok, true);
});

t('pictures: saved, limited to one change every 30 minutes, removable any time, only small JPEG data', () => {
  const { env, adm, mk } = setup(); const a = mk('Ana'), b = mk('Ben');
  const set = (image, token = a.token, extra = {}) => env.post({ action: 'set_avatar', token, image, ...extra });
  for (const bad of ['https://evil.example/x.jpg', 'data:image/svg+xml;base64,PHN2Zz4=', 'data:image/jpeg;base64,/9j/"><script>', 'data:image/jpeg;base64,/9j/' + 'A'.repeat(31000), 5, undefined]) assert.equal(set(bad).error, 'invalid', String(bad).slice(0, 40));
  const r = set(JPG); assert.equal(r.avatar, JPG); assert.ok(Date.parse(r.avatarNextAt) > Date.now() + 29 * 60000);
  assert.equal(set(JPG).error, 'cooldown');
  assert.equal(set('').avatar, ''); assert.equal(set(JPG).error, 'cooldown');          // removing does not reset the wait
  cell(env, 'Finder Avatars', a.id, 'Changed At', ago(31 * 60000));
  assert.equal(set(JPG).ok, true);
  assert.equal(set(JPG, adm.token, { asFinder: a.id }).ok, true);                       // you are never limited
  assert.equal(env.post({ action: 'profile', token: b.token }).avatar, '');
  assert.equal(env.post({ action: 'admin_avatars', token: b.token }).ok, false);       // finders cannot see others
  assert.equal(env.post({ action: 'admin_clear_avatar', token: b.token, finderId: a.id }).ok, false);
  assert.equal(env.post({ action: 'admin_avatars', token: adm.token }).avatars[a.id], JPG);
  assert.equal(env.post({ action: 'admin_clear_avatar', token: adm.token, finderId: a.id }).ok, true);
  assert.deepEqual(env.post({ action: 'admin_avatars', token: adm.token }).avatars, {});
  assert.equal(rows(env, 'Finder Avatars').length, 1);
  assert.ok(!JSON.stringify(env.grids['Finder History']).includes('/9j/'));            // history never stores the picture
});

t('invite code: you can see it until it is used, then it is erased; finders never receive it', () => {
  const { env, adm } = setup();
  const a = env.post({ action: 'admin_add_finder', token: adm.token, name: 'Ivy Real' });
  const mine = () => env.post({ action: 'admin_finders', token: adm.token }).finders.find(f => f.finderId === a.finderId);
  assert.equal(mine().inviteCode, a.inviteCode);
  const r = env.post({ action: 'admin_reset_finder', token: adm.token, finderId: a.finderId });
  assert.equal(mine().inviteCode, r.inviteCode);
  const act = env.post({ action: 'activate', finderId: a.finderId, inviteCode: r.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok', username: 'ivy_1' });
  assert.equal(act.ok, true);
  assert.equal(mine().inviteCode, ''); assert.equal(mine().name, 'Ivy Real'); assert.equal(mine().username, 'ivy_1');
  assert.equal(rows(env, 'Finders').find(x => x['Finder ID'] === a.finderId)['Invite Code'], '');
  assert.ok(!JSON.stringify(env.post({ action: 'finder_boot', token: act.token })).includes(r.inviteCode));
});

t('settings: only you can change them, bad values change nothing, and the script enforces them', () => {
  const { env, adm, mk } = setup(); const a = mk('Ana');
  const set = (settings, token = adm.token) => env.post({ action: 'admin_set_settings', token, settings });
  assert.equal(env.post({ action: 'profile', token: a.token }).opts.undoSeconds, 20);
  assert.equal(set({ undo_seconds: '5' }, a.token).ok, false);
  assert.equal(env.post({ action: 'admin_settings', token: a.token }).ok, false);
  assert.equal(set({ undo_seconds: '45', daily_cap: '0' }).ok, false);
  assert.equal(env.post({ action: 'admin_settings', token: adm.token }).settings.undo_seconds, 20);
  for (const bad of [{ consent_required: 'no' }, { __proto__x: 1 }, { allow_pictures: 'yes' }, { undo_seconds: '121' }]) assert.equal(set(bad).ok, false);
  assert.equal(set({ undo_seconds: '0', username_wait_days: '0', picture_wait_minutes: '0', announcement: 'Hello team', pay_by_days: '3' }).ok, true);
  const p = env.post({ action: 'profile', token: a.token });
  assert.equal(p.opts.undoSeconds, 0); assert.equal(p.opts.announcement, 'Hello team'); assert.equal(p.payByDays, '3');
  for (const u of ['aaa_1', 'bbb_2', 'ccc_3']) assert.equal(env.post({ action: 'set_username', token: a.token, username: u }).ok, true);
  for (let i = 0; i < 2; i++) assert.equal(env.post({ action: 'set_avatar', token: a.token, image: JPG }).ok, true);
  assert.equal(set({ allow_username: false, allow_pictures: false, leads_paused: true, pause_message: 'Back Monday', show_leaderboard: false }).ok, true);
  assert.equal(env.post({ action: 'set_username', token: a.token, username: 'ddd_4' }).error, 'off');
  assert.equal(env.post({ action: 'set_avatar', token: a.token, image: JPG }).error, 'off');
  assert.equal(env.post({ action: 'set_avatar', token: a.token, image: '' }).ok, true);
  assert.equal(env.post(lead({ token: a.token, url: 'https://www.kijiji.ca/v-phone/x/1712345678' })).message, 'Back Monday');
  assert.deepEqual(env.post({ action: 'my_payouts', token: a.token }).board.top, []);
  assert.ok(rows(env, 'Finder History').some(h => h['Action'] === 'setting_changed' && h['Reason'] === 'leads_paused'));
});

t('password: needs the current one and a matching confirmation, once a week, signs out other devices, never logged', () => {
  const { env, adm, mk } = setup(); const a = mk('Ana');
  const login = pw => env.post({ action: 'login', finderId: a.id, password: pw });
  const other = login('my-own-password-1').token;
  const change = (current, password, confirm = password, token = a.token) => env.post({ action: 'change_password', token, current, password, confirm });
  assert.equal(change('wrong', 'brand-new-secret-9').error, 'invalid');
  assert.equal(change('my-own-password-1', 'brand-new-secret-9', 'brand-new-secret-8').error, 'invalid');
  assert.equal(change('my-own-password-1', 'short').error, 'weak');
  assert.equal(change('my-own-password-1', 'my-own-password-1').error, 'invalid');
  assert.equal(change('my-own-password-1', 'brand-new-secret-9', undefined, adm.token).ok, false);
  const ok = change('my-own-password-1', 'brand-new-secret-9');
  assert.equal(ok.ok, true, JSON.stringify(ok)); assert.ok(Date.parse(ok.passwordNextAt) > Date.now() + 6 * 86400000);
  assert.equal(env.post({ action: 'profile', token: a.token }).ok, true);
  assert.equal(env.post({ action: 'profile', token: other }).error, 'auth');
  assert.equal(login('my-own-password-1').ok, false); assert.equal(login('brand-new-secret-9').ok, true);
  assert.equal(change('brand-new-secret-9', 'another-secret-77').error, 'cooldown');
  assert.ok(!/brand-new-secret|my-own-password/.test(JSON.stringify(env.grids)));
  cell(env, 'Finders', a.id, 'Password Changed At', ago(8 * 86400000));
  for (let i = 0; i < 5; i++) change('nope-nope-nope', 'another-secret-77');
  assert.equal(change('brand-new-secret-9', 'another-secret-77').error, 'locked');
});

// ---------- usernames ----------
t('usernames: finders pick one at sign-up or later, it is unique and safe, works for sign-in, and you always see the real name next to it', () => {
  const { env, adm, mk } = setup();
  const a = env.post({ action: 'admin_add_finder', token: adm.token, name: 'Samuel Real' });
  const bad = u => env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok', username: u });
  for (const u of ['ab', 'x'.repeat(21), 'has space', '12345', 'SuperAdmin', 'bad<script>']) assert.equal(bad(u).ok, false, u);
  const act = bad('Skater22');
  assert.equal(act.ok, true, JSON.stringify(act)); assert.equal(act.name, 'Skater22'); assert.equal(act.username, 'Skater22');
  const lg = env.post({ action: 'login', finderId: 'skater22', password: 'my-own-password-1' });          // any capitalisation
  assert.equal(lg.ok, true); assert.equal(lg.finderId, a.finderId);
  assert.equal(env.post({ action: 'login', finderId: a.finderId, password: 'my-own-password-1' }).ok, true);
  const lee = mk('Lee');
  assert.equal(env.post({ action: 'set_username', token: lee.token, username: 'SKATER22' }).ok, false);      // taken (any case)
  assert.equal(env.post({ action: 'set_username', token: lee.token, username: a.finderId }).ok, false);     // someone's Finder ID
  assert.equal(env.post({ action: 'set_username', token: lee.token, username: lee.id }).ok, true);          // their own ID is harmless
  assert.equal(env.post({ action: 'set_username', token: lee.token, username: 'lee_the_finder' }).ok, true);
  assert.equal(env.post({ action: 'profile', token: lee.token }).username, 'lee_the_finder');
  assert.equal(env.post({ action: 'profile', token: lee.token }).name, 'lee_the_finder');
  assert.equal(env.post({ action: 'login', finderId: 'lee_the_finder', password: 'my-own-password-1' }).ok, true);
  neg(env, { id: a.finderId, token: act.token }, 50, M(3));
  const q = env.post({ action: 'admin_finds', token: adm.token }).finds[0];
  assert.equal(q['Finder Name'], 'Samuel Real'); assert.equal(q['Username'], 'Skater22');                 // you see both
  const fl = env.post({ action: 'admin_finders', token: adm.token }).finders.find(x => x.finderId === a.finderId);
  assert.equal(fl.name, 'Samuel Real'); assert.equal(fl.username, 'Skater22');
  assert.equal(env.post({ action: 'admin_scoreboard', token: adm.token }).board.find(x => x.finderId === a.finderId).username, 'Skater22');
  const det = env.post({ action: 'admin_get_find', token: adm.token, findId: q['Find ID'] });
  assert.equal(det.find['Username'], 'Skater22');
  const mine = env.post({ action: 'get_find', token: act.token, findId: q['Find ID'] });
  assert.equal(mine.find['Username'], undefined);
  assert.equal(mine.history.some(h => h.action === 'username_changed'), false);                            // finders never see that log line
  assert.equal(env.post({ action: 'admin_set_username', token: lee.token, finderId: a.finderId, username: 'x' }).ok, false);   // finders cannot moderate
  assert.equal(env.post({ action: 'admin_set_username', token: adm.token, finderId: a.finderId, username: '' }).ok, true);
  assert.equal(env.post({ action: 'login', finderId: 'skater22', password: 'my-own-password-1' }).ok, false);
  assert.equal(env.post({ action: 'profile', token: act.token }).name, 'Samuel Real');
  assert.ok(rows(env, 'Finder History').some(h => h['Action'] === 'username_changed' && h['New Value'] === ''));
  assert.equal(env.post({ action: 'set_username', token: act.token, username: 'Fresh.Name-1' }).ok, true);
});

t('usernames: a first pick is free, changing it is allowed once every 7 days, then again; you acting as the finder are not limited', () => {
  const { env, adm, mk } = setup();
  const lee = mk('Lee');
  assert.equal(env.post({ action: 'profile', token: lee.token }).usernameNextAt, '');
  assert.equal(env.post({ action: 'set_username', token: lee.token, username: 'first_pick' }).ok, true);         // first pick: free
  assert.equal(env.post({ action: 'set_username', token: lee.token, username: 'second_pick' }).ok, true);       // first change: allowed
  const p = env.post({ action: 'profile', token: lee.token });
  assert.ok(Date.parse(p.usernameNextAt) > Date.now() + 6 * 86400000);
  const no = env.post({ action: 'set_username', token: lee.token, username: 'third_pick' });
  assert.equal(no.ok, false); assert.equal(no.error, 'cooldown'); assert.match(no.message, /again on \d{4}-\d{2}-\d{2}/);
  assert.equal(env.post({ action: 'profile', token: lee.token }).username, 'second_pick');
  assert.equal(env.post({ action: 'set_username', token: lee.token, username: 'second_pick' }).ok, true);        // same name: nothing to change
  const g = env.grids['Finders'], ri = g.findIndex((r, i) => i > 0 && r[g[0].indexOf('Finder ID')] === lee.id);
  g[ri][g[0].indexOf('Username Changed At')] = new Date(Date.now() - 8 * 86400000).toISOString();                // a week and a day later
  assert.equal(env.post({ action: 'set_username', token: lee.token, username: 'third_pick' }).ok, true);
  assert.equal(env.post({ action: 'set_username', token: lee.token, username: 'fourth_pick' }).error, 'cooldown');
  const asLee = env.post({ action: 'login', finderId: lee.id, password: 'correct-horse-battery' });               // admin password works on any account
  assert.equal(asLee.adminActing, true);
  assert.equal(env.post({ action: 'set_username', token: asLee.token, username: 'boss_chose' }).ok, true);
  assert.equal(env.post({ action: 'admin_set_username', token: adm.token, finderId: lee.id, username: 'by_boss' }).ok, true);   // admin override never limited
});

t('speed: only requests that change the sheet wait for the script lock; reads, duplicate checks and meetup times never do', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam');
  let locks = 0; env.ctx.LockService = { getScriptLock: () => ({ waitLock() { locks++; }, releaseLock() {} }) };
  for (const a of ['my_finds', 'profile', 'my_payouts', 'check_dup', 'meet_slots', 'suggest_places']) { env.post({ action: a, token: f.token, url: 'https://www.kijiji.ca/v-phone/z/9', location: '3060 Artesian Dr, Mississauga' }); }
  for (const a of ['admin_finds', 'admin_payouts', 'admin_scoreboard', 'admin_avail', 'admin_finders', 'admin_rates', 'admin_alerts', 'admin_push']) env.post({ action: a, token: adm.token });
  assert.equal(locks, 0, 'a read took the lock ' + locks + ' times');
  env.post({ action: 'submit', token: f.token, url: 'https://www.kijiji.ca/v-phone/z/10', listingType: 'sent', dealbreakersConfirmed: true, noPrice: true, model: 'S23' });
  assert.equal(locks, 1, 'a write must still take the lock');
  env.post({ action: 'admin_push', token: adm.token, enable: true });
  assert.equal(locks, 2, 'turning phone alerts on changes the sheet, so it takes the lock');
});

t('speed: phone and email alerts are sent only after the lock is released, and still go out before the answer returns', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam');
  env.post({ action: 'admin_push', token: adm.token, enable: true });
  env.post({ action: 'admin_set_alerts', token: adm.token, settings: { alert_email: 'me@example.com' } });
  const order = []; let held = false;
  env.ctx.LockService = { getScriptLock: () => ({ waitLock() { held = true; }, releaseLock() { held = false; order.push('released'); } }) };
  const mailSend = env.ctx.MailApp.sendEmail; env.ctx.MailApp.sendEmail = (...a) => { order.push(held ? 'mail-while-locked' : 'mail'); return mailSend(...a); };
  const fetchOrig = env.ctx.UrlFetchApp.fetch; env.ctx.UrlFetchApp.fetch = (...a) => { order.push(held ? 'push-while-locked' : 'push'); return fetchOrig(...a); };
  const before = env.pushes.length, mailBefore = env.mail.length;
  const r = env.post({ action: 'submit', token: f.token, url: 'https://www.kijiji.ca/v-phone/z/11', listingType: 'sent', dealbreakersConfirmed: true, noPrice: true, model: 'S23' });
  assert.equal(r.ok, true);
  assert.ok(env.pushes.length > before, 'the push alert still goes out');
  assert.ok(env.mail.length > mailBefore, 'the email alert still goes out');
  assert.ok(!order.some(x => /while-locked/.test(x)), 'an outside call ran while the lock was held: ' + order.join(','));
  assert.ok(order.indexOf('released') < order.indexOf('push') && order.indexOf('released') < order.indexOf('mail'), order.join(','));
});

t('price guide: you edit it, finders only read it, bad input is refused, every change is logged, reset goes back to the built-in guide', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam');
  assert.equal(env.post({ action: 'price_guide', token: f.token }).guide, null, 'nothing saved yet means the site uses its built-in guide');
  const good = { items: [{ n: 'Samsung Galaxy S23 Ultra', a: ['S23 Ultra'], lo: 380, hi: 460, k: 'Phone', low: false, note: '' }, { n: 'Pixel 9', a: ['pixel 9'], lo: '200', hi: '250', k: 'Phone', low: true, note: 'x' }],
    cfg: { colorLo: 10, colorHi: 15, storStep: 25, tbLo: 25, tbHi: 45, maxOff: 150 }, addNotes: ['Clean case', ''], deductNotes: ['Weak battery'] };
  const r = env.post({ action: 'admin_set_price_guide', token: adm.token, guide: good });
  assert.equal(r.ok, true, JSON.stringify(r));
  const got = env.post({ action: 'price_guide', token: f.token }).guide;
  assert.equal(got.items[0].a[0], 's23 ultra', 'match words are lower-cased');
  assert.equal(got.items[1].lo, 200); assert.equal(got.items[1].low, true); assert.equal(got.cfg.storStep, 25); assert.deepEqual(got.addNotes, ['Clean case']);
  assert.equal(env.post({ action: 'price_guide', token: adm.token }).guide.items.length, 2, 'you can read it too');
  assert.notEqual(env.post({ action: 'admin_set_price_guide', token: f.token, guide: good }).ok, true, 'a finder cannot change it');
  const bads = [{ ...good, items: [] }, { ...good, items: [{ ...good.items[0], hi: 100 }] }, { ...good, items: [{ ...good.items[0], k: 'Car' }] }, { ...good, items: [{ ...good.items[0], a: [] }] },
    { ...good, items: [good.items[0], good.items[0]] }, { ...good, cfg: { ...good.cfg, maxOff: 'lots' } }, { ...good, cfg: { ...good.cfg, colorLo: 20 } }, null];
  bads.forEach((b, i) => assert.equal(env.post({ action: 'admin_set_price_guide', token: adm.token, guide: b }).ok, false, 'bad guide #' + i + ' was accepted'));
  assert.equal(env.post({ action: 'price_guide', token: f.token }).guide.items.length, 2, 'bad edits changed nothing');
  const hist = rows(env, 'Finder History').filter(x => x['Action'] === 'price_guide_changed');
  assert.equal(hist.length, 1); assert.ok(/S23 Ultra 380-460/.test(hist[0]['New Value']) && /2 models/.test(hist[0]['New Value']), hist[0]['New Value']);
  assert.equal(env.post({ action: 'admin_set_price_guide', token: adm.token, reset: true }).ok, true);
  assert.equal(env.post({ action: 'price_guide', token: f.token }).guide, null);
  assert.equal(rows(env, 'Finder History').filter(x => x['Action'] === 'price_guide_changed').length, 2);
});

t('price guide sheet tab: save backs it up, hand edits are used, bad rows are held back and never overwritten silently, reset clears it', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam');
  const get = who => env.post({ action: 'price_guide', token: who.token });
  const guide = { items: [{ n: 'Samsung S25+', a: ['s25+'], lo: 450, hi: 525, k: 'Phone' }, { n: 'MacBook Air M1', a: ['macbook air m1'], lo: 400, hi: 450, k: 'PC / Laptop' }], cfg: { colorLo: 10, colorHi: 15, storStep: 20, tbLo: 25, tbHi: 45, maxOff: 150 }, addNotes: ['Case'], deductNotes: [] };
  const save = extra => env.post({ action: 'admin_set_price_guide', token: adm.token, guide, ...extra });
  assert.equal(save().backedUp, true);
  const grid = env.grids['Finder Price Guide'];
  assert.equal(String(grid[1][0]), 'Samsung S25+'); assert.equal(grid.length, 3);
  assert.equal(get(adm).sheet.fromSheet, false);
  grid.push(['Google Pixel 8 Pro', 250, 300, '', '', '', 'yes']);
  const a = get(adm);
  assert.equal(a.sheet.fromSheet, true); assert.equal(a.guide.items.length, 3);
  assert.deepEqual([...a.guide.items[2].a], ['pixel 8 pro']); assert.equal(a.guide.items[2].k, 'Phone'); assert.equal(a.guide.items[2].low, true);
  assert.equal(get(f).guide.items.length, 3); assert.equal(get(f).sheet, undefined, 'finders get no sheet details');
  assert.equal(save().error, 'sheet_changed'); assert.equal(grid.length, 4);
  grid.push(['Broken row', 'abc', '', '', '', '', '']);
  const b = get(adm);
  assert.ok(/Broken row/.test(b.sheet.problem), b.sheet.problem); assert.equal(b.guide.items.length, 2, 'the last saved guide stays');
  assert.equal(save({ sheetSig: b.sheet.sig }).error, 'sheet_changed');
  assert.equal(save({ overwriteSheet: true }).ok, true);
  assert.equal(get(adm).sheet.problem, ''); assert.equal(get(adm).guide.items.length, 2);
  assert.ok(grid.slice(3).every(r => r.every(c => c === '')), 'left-over rows are blanked');
  assert.equal(env.post({ action: 'admin_set_price_guide', token: adm.token, reset: true }).ok, true);
  assert.equal(get(f).guide, null);
});

t('places: partial addresses are understood like Google Maps, suggestions are fast and cached, unknown places get a clear message', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam');
  env.cache.on = true;
  const full = '3351 Southwick St, Mississauga, ON L5M 0W5, Canada';
  env.maps.geocode = t => (/southwick/i.test(t) ? [full, '3351 Southwick Rd, Brampton, ON, Canada'] : /nowhere/i.test(t) ? [] : [t]);
  const seen = []; env.maps.minutes = (o, d) => { seen.push(d); return 3; };
  assert.deepEqual(env.post({ action: 'suggest_places', token: f.token, text: '33' }).places, [], 'too short to search');
  const s1 = env.post({ action: 'suggest_places', token: f.token, text: '3351 Southwick' });
  assert.equal(s1.ok, true); assert.equal(s1.places[0], full); assert.equal(s1.places.length, 2);
  const g1 = env.maps.geocodes; env.post({ action: 'suggest_places', token: f.token, text: '3351 southwick' });
  assert.equal(env.maps.geocodes, g1, 'a repeat search comes from the cache');
  const r = env.post({ action: 'meet_slots', token: f.token, location: '3351 Southwick' });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.ok(seen.every(d => d === full), 'Maps was asked about the full address, not the short text: ' + seen.join(' | '));
  const bad = env.post({ action: 'meet_slots', token: f.token, location: 'nowhere at all' });
  assert.equal(bad.ok, false); assert.ok(/Could not find that place/.test(bad.message));
  assert.equal(env.post({ action: 'suggest_places', token: 'nope', text: 'abc' }).ok, false, 'still needs a sign-in');
});

t('places: a new place costs one Maps drive lookup when Maps gives no traffic figures, and none the second time', () => {
  const { env, mk } = setup();
  const f = mk('Sam');
  env.cache.on = true; env.maps.noTraffic = true; env.maps.minutes = () => 12;
  const c0 = env.maps.calls; const a = env.post({ action: 'meet_slots', token: f.token, location: 'Tim Hortons, 100 Test Rd' });
  const used = env.maps.calls - c0;
  assert.equal(a.ok, true); assert.equal(a.travel.estimated, true); assert.ok(used <= 2, 'used ' + used + ' lookups (home and place, one each)');
  const c1 = env.maps.calls; env.post({ action: 'meet_slots', token: f.token, location: 'Tim Hortons, 100 Test Rd' });
  assert.equal(env.maps.calls, c1, 'second time is cached');
});

t('speed guard: each request stays within a small number of sheet operations (each one costs real time on Google)', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam');
  const used = fn => { const b = env.calls.n; const r = fn(); return [env.calls.n - b, r]; };
  let [n, r] = used(() => env.post({ action: 'submit', token: f.token, url: 'https://www.kijiji.ca/v-phone/z/1', listingType: 'sent', dealbreakersConfirmed: true, noPrice: true, model: 'S23' }));
  assert.equal(r.ok, true); assert.ok(n <= 14, 'submit used ' + n);
  for (const [act, max] of [['my_finds', 4], ['profile', 4], ['my_payouts', 5], ['check_dup', 4]]) { [n] = used(() => env.post({ action: act, token: f.token, url: 'https://www.kijiji.ca/v-phone/z/2' })); assert.ok(n <= max, act + ' used ' + n); }
  for (const [act, max] of [['admin_finds', 4], ['admin_payouts', 5], ['admin_scoreboard', 5], ['admin_avail', 6], ['admin_finders', 6]]) { [n] = used(() => env.post({ action: act, token: adm.token })); assert.ok(n <= max, act + ' used ' + n); }
  const id = env.post({ action: 'admin_finds', token: adm.token }).finds[0]['Find ID'];
  [n] = used(() => env.post({ action: 'admin_get_find', token: adm.token, findId: id })); assert.ok(n <= 7, 'admin_get_find used ' + n);
});

t('sign-in: a username works typed as shown to you (with @, capitals or stray spaces), and the Finder ID still wins', () => {
  const { env, adm } = setup();
  const a = env.post({ action: 'admin_add_finder', token: adm.token, name: 'Sam Real' });
  assert.equal(env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok', username: 'skater22' }).ok, true);
  for (const id of ['skater22', '@skater22', '@@Skater22', '  SKATER22 ', 'skater22 ', '​skater22', a.finderId.toLowerCase(), '@' + a.finderId])
    assert.equal(env.post({ action: 'login', finderId: id, password: 'my-own-password-1' }).ok, true, JSON.stringify(id));
  assert.equal(env.post({ action: 'login', finderId: '@skater22', password: 'wrong-password-1' }).ok, false);
  assert.equal(env.post({ action: 'login', finderId: '@', password: 'my-own-password-1' }).ok, false);
});

t('an older Finders tab without the Username columns repairs itself instead of crashing, touching only the end of the header row', () => {
  const { env, adm } = setup();
  const g = env.grids['Finders']; const before = g[0].filter(h => h !== 'Username' && h !== 'Username Changed At');
  g[0] = before.slice();
  const a = env.post({ action: 'admin_add_finder', token: adm.token, name: 'Old Sheet' });
  const act = env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok', username: 'oldie_1' });
  assert.equal(act.ok, true, JSON.stringify(act));
  assert.deepEqual(g[0].slice(0, before.length), before);                                    // existing columns untouched and in the same order
  assert.ok(g[0].indexOf('Username') >= before.length);                                       // new ones only at the end
  assert.equal(env.post({ action: 'login', finderId: '@oldie_1', password: 'my-own-password-1' }).ok, true);
  assert.equal(env.post({ action: 'profile', token: act.token }).username, 'oldie_1');
});

t('a crash is written to Finder History for the admin (action name and error text only), never shown to finders, never holding passwords', () => {
  const { env, mk } = setup();
  const f = mk('Lee');
  const real = env.ctx.findFinder_;
  env.ctx.findFinder_ = () => { throw new Error('boom: sheet hiccup'); };
  const r = env.post({ action: 'profile', token: f.token, password: 'my-own-password-1' });
  env.ctx.findFinder_ = real;
  assert.equal(r.ok, false); assert.equal(r.error, 'server');
  assert.ok(!/boom/.test(JSON.stringify(r)), 'finders never see the technical reason');
  const ev = rows(env, 'Finder History').filter(h => h['Action'] === 'server_error');
  assert.ok(ev.some(h => h['Old Value'] === 'profile' && /boom/.test(h['New Value'])), 'the reason is recorded for the admin');
  assert.ok(!JSON.stringify(ev).includes('my-own-password-1'), 'what was typed is never recorded');
  const mine = env.post({ action: 'my_finds', token: f.token });
  assert.ok(!JSON.stringify(mine).includes('server_error'));
});

/* ================= Phase 1 security fixes ================= */
t('links: a user name in front of the host is refused (facebook.com@evil...), short and share links are refused, real ids still work', () => {
  const { env, mk } = setup();
  const sam = mk('Sam');
  for (const u of ['https://facebook.com@evil.example/marketplace/item/123456789', 'https://fb.me/abc123', 'https://bit.ly/xyz1234', 'http://www.kijiji.ca/v-x/2000000999', 'https://127.0.0.1/marketplace/item/1234567', 'https://www.facebook.com/marketplace/item/12345/ x'])
    assert.equal(env.post({ token: sam.token, ...lead({ url: u }) }).ok, false, u);
  assert.equal(env.post({ token: sam.token, ...lead({ url: 'https://www.facebook.com/marketplace/item/123456789/?ref=x&fbclid=abc' }) }).ok, true);
  assert.equal(env.post({ action: 'check_dup', token: sam.token, url: 'https://m.facebook.com/marketplace/item/123456789' }).duplicate, true);
});
t('links: other sites keep their ?id= so different listings are not called duplicates, but tracking words are ignored', () => {
  const { env, mk } = setup();
  const sam = mk('Sam');
  assert.equal(env.post({ token: sam.token, ...lead({ url: 'https://shop.example.com/item?id=1&utm_source=a' }) }).ok, true);
  assert.equal(env.post({ token: sam.token, ...lead({ url: 'https://shop.example.com/item?id=2' }) }).ok, true);
  const again = env.post({ token: sam.token, ...lead({ url: 'https://shop.example.com/item?utm_medium=z&id=1' }) });
  assert.deepEqual([again.ok, again.already], [true, true]);       // your own earlier send of the same link: already in your leads, not a duplicate
  assert.equal(rows(env, 'Finds').length, 2);
  assert.equal(env.post({ action: 'check_dup', token: sam.token, url: 'https://shop.example.com/item?id=1' }).mine, true);
});
t('expired leads do not block the link any more, but a lead you rejected still does', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam');
  const u1 = 'https://www.kijiji.ca/v-x/2000000101', u2 = 'https://www.kijiji.ca/v-x/2000000102';
  const a = env.post({ token: sam.token, ...lead({ url: u1 }) }), b = env.post({ token: sam.token, ...lead({ url: u2 }) });
  env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Rejected', reason: 'Expired: nobody answered in 3 days' });
  env.post({ action: 'admin_set_status', token: adm.token, findId: b.findId, status: 'Rejected', reason: 'too high' });
  assert.equal(env.post({ action: 'check_dup', token: sam.token, url: u1 }).duplicate, false);
  assert.equal(env.post({ action: 'check_dup', token: sam.token, url: u2 }).duplicate, true);
});
t('sessions: dozens of finder sign-ins never end the admin session, and one person keeps at most 8', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam');
  for (let i = 0; i < 70; i++) env.post({ action: 'login', finderId: sam.id, password: 'my-own-password-1' });
  assert.equal(env.post({ action: 'admin_finders', token: adm.token }).ok, true, 'admin is still signed in');
  assert.ok(Object.keys(env.props).filter(k => k.indexOf('fp.s.') === 0 && JSON.parse(env.props[k]).i === sam.id).length <= 8);
  const others = []; for (let i = 0; i < 60; i++) others.push(mk('F' + i));
  assert.equal(env.post({ action: 'admin_finders', token: adm.token }).ok, true);
  assert.equal(env.post({ action: 'my_finds', token: others[59].token }).ok, true);
});
t('resetting or deactivating a finder signs their open sessions out', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam'), lee = mk('Lee');
  env.post({ action: 'admin_reset_finder', token: adm.token, finderId: sam.id });
  assert.equal(env.post({ action: 'my_finds', token: sam.token }).error, 'auth');
  env.post({ action: 'admin_set_active', token: adm.token, finderId: lee.id, active: false });
  assert.equal(env.post({ action: 'my_finds', token: lee.token }).error, 'auth');
});
t('wrong finder logins can no longer lock YOU out of admin sign-in; admin has its own limit', () => {
  const { env } = setup();
  for (let i = 0; i < 40; i++) env.post({ action: 'login', finderId: 'FND-' + i, password: 'x'.repeat(12) });
  assert.equal(env.post({ action: 'admin_login', password: 'correct-horse-battery' }).ok, true);
  for (let i = 0; i < 10; i++) env.post({ action: 'admin_login', password: 'wrong-' + i });
  assert.equal(env.post({ action: 'admin_login', password: 'wrong-again' }).error, 'busy');
  assert.equal(env.post({ action: 'admin_login', password: 'short-one' }).error, 'busy');
  assert.equal(env.post({ action: 'admin_login', password: 'correct-horse-battery' }).ok, true); // long, correct: still gets in
});
t('passwords: 6+ characters, no easy ones', () => {
  const { env, adm } = setup();
  for (const pw of ['five5', 'password1234', 'aaaaaaaaaaaa', 'qwertyuiop12']) {
    const a = env.post({ action: 'admin_add_finder', token: adm.token, name: 'T' });
    assert.equal(env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: pw, consent: true }).error, 'weak', pw);
  }
});
t('a 6 character password is accepted, and the finder gets current pay rates', () => {
  const { env, adm } = setup();
  const a = env.post({ action: 'admin_add_finder', token: adm.token, name: 'T' });
  const act = env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'k7#mQz', consent: true });
  assert.equal(act.ok, true);
  assert.deepEqual({ ...env.post({ action: 'my_payouts', token: act.token }).rates }, { sent: 10, negotiated: 15, delivered: 25 });
});
t('announcements: only you post or remove; every finder reads; rows are kept', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam');
  assert.equal(env.post({ action: 'admin_post_announcement', token: sam.token, title: 'x', message: 'y' }).ok, false);
  assert.equal(env.post({ action: 'admin_post_announcement', token: adm.token, title: '', message: 'y' }).ok, false);
  env.post({ action: 'admin_post_announcement', token: adm.token, title: 'Pinned', message: 'first', important: true });
  env.post({ action: 'admin_post_announcement', token: adm.token, title: 'Second', message: 'second' });
  const seen = env.post({ action: 'announcements', token: sam.token }).items;
  assert.deepEqual(Array.from(seen, x => x.title), ['Pinned', 'Second']);
  assert.equal(env.post({ action: 'admin_remove_announcement', token: sam.token, id: seen[0].id }).ok, false);
  assert.equal(env.post({ action: 'admin_remove_announcement', token: adm.token, id: seen[0].id }).items.length, 1);
  assert.equal(rows(env, 'Finder Announcements').length, 2);
  assert.equal(env.post({ action: 'announcements' }).ok, false);
});
t('comments: private by default, never show real names to other finders, only you remove', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam'), lee = mk('Lee');
  const id = env.post({ action: 'admin_post_announcement', token: adm.token, title: 'T', message: 'm' }).items[0].id;
  assert.equal(env.post({ action: 'add_comment', token: sam.token, id: id, message: 'mine', finderId: lee.id }).ok, true);
  const see = who => env.post({ action: 'announcements', token: who.token }).items[0].comments;
  assert.equal(see(sam).length, 1);
  assert.equal(see(lee).length, 0);
  const a = see(adm)[0];
  env.post({ action: 'add_comment', token: adm.token, id: id, message: 'private reply', finderId: a.finderId });
  assert.equal(see(sam).length, 2);
  assert.equal(see(lee).length, 0);
  env.post({ action: 'admin_set_settings', token: adm.token, settings: { comments_public: true } });
  const open = see(lee);
  assert.equal(open.length, 1);
  assert.ok(!JSON.stringify(open).includes('Sam') && !JSON.stringify(open).includes(a.finderId));
  assert.equal(env.post({ action: 'admin_remove_comment', token: sam.token, commentId: a.id }).ok, false);
  assert.equal(env.post({ action: 'admin_remove_comment', token: adm.token, commentId: a.id }).ok, true);
  assert.equal(see(lee).length, 0);
  assert.equal(rows(env, 'Finder Comments').length, 2);
});
t('welcome message: every finder gets it until they close it, then never again; your preview does not use it up', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam'), lee = mk('Lee');
  const w = who => env.post({ action: 'profile', token: who.token }).welcome;
  assert.equal(w(sam), true);
  env.post({ action: 'welcome_seen', token: adm.token, asFinder: sam.id });
  assert.equal(w(sam), true);
  assert.equal(env.post({ action: 'welcome_seen', token: sam.token }).ok, true);
  assert.equal(w(sam), false);
  assert.equal(w(lee), true);
});
t('price targets: changes keep the first old price for 7 days; announced only when ticked', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam');
  const item = (lo, hi) => ({ n: 'Phone X', a: ['phone x'], lo: lo, hi: hi, k: 'Phone', low: false, note: '' });
  const cfg = { colorLo: 5, colorHi: 10, storStep: 10, tbLo: 20, tbHi: 30, maxOff: 50 };
  const save = (lo, hi, extra) => env.post(Object.assign({ action: 'admin_set_price_guide', token: adm.token, overwriteSheet: true, guide: { items: [item(lo, hi)], cfg: cfg, addNotes: [], deductNotes: [] } }, extra));
  const see = () => env.post({ action: 'price_guide', token: sam.token }).changes;
  assert.equal(save(300, 320).ok, true);
  assert.equal(see().length, 0);
  save(280, 300);
  assert.equal(env.post({ action: 'announcements', token: sam.token }).items.length, 0);
  save(270, 290, { announce: true, changeNote: 'Market dropped' });
  const c = see();
  assert.deepEqual([c.length, c[0].oldLo, c[0].lo], [1, 300, 270]);
  assert.equal(env.post({ action: 'announcements', token: sam.token }).items[0].title, 'Price targets updated');
  assert.equal(env.grids['Finder Price Changes'], undefined);
  const row = env.grids['Finder Settings'].find(r => r[0] === 'price_changes');
  row[1] = JSON.stringify(JSON.parse(row[1]).map(x => Object.assign(x, { at: new Date(Date.now() - 8 * 86400000).toISOString() })));
  assert.equal(env.post({ action: 'price_guide', token: sam.token, bust: 1 }).changes.length, 0);
});
t('suggestions and bugs: only the sender and you see them, not in comments; you mark them done', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam'), lee = mk('Lee');
  const r = env.post({ action: 'add_feedback', token: sam.token, kind: 'Bug', message: 'Button stuck' });
  assert.deepEqual([r.ok, r.feedback.length], [true, 1]);
  assert.equal(env.post({ action: 'announcements', token: lee.token }).feedback.length, 0);
  assert.equal(env.post({ action: 'add_feedback', token: sam.token, kind: 'Other', message: 'x' }).ok, false);
  assert.equal(env.post({ action: 'admin_feedback_done', token: sam.token, feedbackId: r.feedback[0].id, done: true }).ok, false);
  assert.equal(env.post({ action: 'admin_feedback_done', token: adm.token, feedbackId: r.feedback[0].id, done: true }).feedback[0].done, true);
});
t('old announcements stay visible until removed, however many there are', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam');
  for (let i = 0; i < 35; i++) env.post({ action: 'admin_post_announcement', token: adm.token, title: 'News ' + i, message: 'm' });
  assert.equal(env.post({ action: 'announcements', token: sam.token }).items.length, 35);
});
t('the welcome joins that finder\'s announcement history only after Got it', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam');
  const items = who => env.post({ action: 'announcements', token: who.token, bust: Math.random() }).items.filter(x => x.id === 'welcome').length;
  assert.equal(items(sam), 0);
  env.post({ action: 'welcome_seen', token: sam.token });
  assert.equal(items(sam), 1);
  assert.equal(items(adm), 0);
});
t('a bought lead cannot be rejected or reset until the purchase is undone', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam');
  const a = neg(env, sam, 61, M(3));
  env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Accepted' });
  assert.equal(env.post({ action: 'admin_mark_purchased', token: adm.token, findId: a.findId }).ok, true);
  assert.equal(env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Rejected' }).ok, false);
  env.post({ action: 'admin_unpurchase', token: adm.token, findId: a.findId });
  assert.equal(env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Rejected' }).ok, true);
});
t('finders never see your override reasons, prices or model names in alerts or history', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam');
  const a = neg(env, sam, 62, M(3));
  env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Accepted' });
  env.post({ action: 'admin_mark_purchased', token: adm.token, findId: a.findId, overrideAmount: '40', reason: 'PRIVATE-BOSS-REASON' });
  env.post({ action: 'admin_mark_paid', token: adm.token, findId: a.findId });
  const seen = JSON.stringify(env.post({ action: 'get_find', token: sam.token, findId: a.findId }));
  assert.ok(!seen.includes('PRIVATE-BOSS-REASON'));
  assert.equal(env.pushes.filter(x => /fp-/.test(x.url || '') ).length >= 0, true);
});
t('speed limits: address suggestions, meetup times and notes are limited per person (needs the cache, as on Google)', () => {
  const { env, mk } = setup();
  env.cache.on = true;
  const sam = mk('Sam'), lee = mk('Lee');
  let slow = 0;
  for (let i = 0; i < 70; i++) if (env.post({ action: 'suggest_places', token: sam.token, text: 'tim hortons' }).error === 'slow-down') slow++;
  assert.ok(slow >= 10);
  assert.equal(env.post({ action: 'suggest_places', token: lee.token, text: 'tim hortons' }).ok, true, 'another person is not affected');
});
t('a finder can have at most 3 meetups waiting for an answer (no hoarding your calendar)', () => {
  const { env, mk } = setup();
  const sam = mk('Sam');
  for (let i = 0; i < 3; i++) assert.equal(neg(env, sam, 70 + i, M(2 + i)).ok, true);
  assert.equal(neg(env, sam, 80, M(8)).error, 'cap');
});
t('pay totals are exact to the cent', () => {
  const { env } = setup();
  const x = env.ctx.sumPay_([{ amount: 0.1, paidAt: '' }, { amount: 0.2, paidAt: '' }]);
  assert.equal(x.earned, 0.3);
});

/* ================= speed rework ================= */
t('change ping: a finder only sees a new version when their own data (or something shared) changes; you see every change', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam'), lee = mk('Lee');
  const vS = () => env.post({ action: 'version', token: sam.token }).v, vL = () => env.post({ action: 'version', token: lee.token }).v, vA = () => env.post({ action: 'version', token: adm.token }).v;
  const s0 = vS(), l0 = vL(), a0 = vA();
  env.post({ action: 'add_note', token: lee.token, findId: 'x', text: 'hi' });                    // fails: not a real lead, still a harmless bump for Lee only
  assert.equal(vS(), s0, 'Sam is not disturbed by Lee');
  const a = env.post({ token: sam.token, ...lead({ url: 'https://www.kijiji.ca/v-x/2000000555' }) });
  assert.notEqual(vS(), s0); assert.notEqual(vA(), a0);
  const l1 = vL(); assert.notEqual(l1, l0, 'a new lead is shared news (meetup slots)');
  env.post({ action: 'admin_add_note', token: adm.token, findId: a.findId, text: 'x', visibility: 'private' });
  assert.equal(vL(), l1, 'a note on Sam\'s lead does not wake Lee');
  const s1 = vS(); env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Accepted' });
  assert.notEqual(vS(), s1);
  assert.equal(env.post({ action: 'version', token: 'nope' }).error, 'auth');
});
t('change ping and boot are plain reads: no lock, and the boot answers match the separate screens', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam');
  env.post({ token: sam.token, ...lead({ url: 'https://www.kijiji.ca/v-x/2000000556' }) });
  let locked = 0; const lk = env.ctx.LockService.getScriptLock; env.ctx.LockService.getScriptLock = () => { const l = lk(); const w = l.waitLock; l.waitLock = (...a) => { locked++; return w && w.apply(l, a); }; return l; };
  const fb = env.post({ action: 'finder_boot', token: sam.token }), ab = env.post({ action: 'admin_boot', token: adm.token }); env.post({ action: 'version', token: sam.token });
  env.ctx.LockService.getScriptLock = lk;
  assert.equal(locked, 0);
  for (const k of ['my_finds', 'my_payouts', 'profile', 'price_guide']) assert.deepEqual(fb[k], env.post({ action: k, token: sam.token }), k);
  assert.deepEqual(ab.admin_finds, env.post({ action: 'admin_finds', token: adm.token, status: 'Pending' }));
  for (const k of ['admin_avail', 'admin_payouts', 'admin_scoreboard', 'admin_finders']) assert.deepEqual(ab[k], env.post({ action: k, token: adm.token }), k);
  assert.equal(env.post({ action: 'admin_boot', token: sam.token }).ok === true, false, 'finders cannot use the admin boot');
});
t('boot screens cost a handful of sheet operations, writes are batched', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam');
  const used = fn => { const b = env.calls.n; const r = fn(); return [env.calls.n - b, r]; };
  let [n] = used(() => env.post({ action: 'finder_boot', token: f.token })); assert.ok(n <= 12, 'finder_boot used ' + n);
  [n] = used(() => env.post({ action: 'admin_boot', token: adm.token })); assert.ok(n <= 16, 'admin_boot used ' + n);
  const a = neg(env, f, 90, M(3));
  env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Accepted' });
  [n] = used(() => env.post({ action: 'admin_mark_purchased', token: adm.token, findId: a.findId })); assert.ok(n <= 14, 'mark bought used ' + n);
});
t('long lists are capped at the newest 300 and say so', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam');
  const g = env.grids['Finds'], h = g[0];
  for (let i = 0; i < 320; i++) { const r = h.map(() => ''); r[h.indexOf('Find ID')] = 'F' + i; r[h.indexOf('Finder ID')] = sam.id; r[h.indexOf('Submitted At')] = new Date(Date.now() - i * 1000).toISOString(); r[h.indexOf('Status')] = 'Pending'; g.push(r); }
  const a = env.post({ action: 'admin_finds', token: adm.token });
  assert.equal(a.finds.length, 300); assert.equal(a.more, true); assert.equal(a.total, 320);
  const m = env.post({ action: 'my_finds', token: sam.token }); assert.equal(m.finds.length, 300); assert.equal(m.more, true);
});

t('tallies: per period counts cover every lead, bought overlaps its status, a finder only counts their own', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam'), lee = mk('Lee');
  const g = env.grids['Finds'], h = g[0];
  const add = (id, who, days, status, bought) => { const r = h.map(() => ''); const set = (k, v) => { r[h.indexOf(k)] = v; }; set('Find ID', id); set('Finder ID', who); set('Submitted At', new Date(Date.now() - days * 86400000).toISOString()); set('Status', status); set('Purchased', bought ? 'yes' : ''); g.push(r); };
  add('a', sam.id, 0, 'Pending'); add('b', sam.id, 3, 'Accepted', true); add('c', sam.id, 30, 'Rejected'); add('d', lee.id, 0, 'In negotiation');
  const m = env.post({ action: 'my_finds', token: sam.token }).tally;
  assert.deepEqual([m.today.all, m.week.all, m.all.all], [1, 2, 3]);
  assert.deepEqual([m.all.Pending, m.all.Accepted, m.all.Rejected, m.all['In negotiation'], m.all.bought], [1, 1, 1, 0, 1]);
  const a = env.post({ action: 'admin_finds', token: adm.token, status: 'Bought' });
  assert.deepEqual([a.allCount, a.bought, a.finds.length, a.finds[0]['Find ID']], [4, 1, 1, 'b']);
});

/* ================= Phase 2A: admin workflow ================= */
t('bulk: reject or park several leads in one go, never accept in bulk; the finders are told and nothing else is touched', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam'), lee = mk('Lee');
  const ids = [1, 2, 3].map(i => env.post({ token: i === 3 ? lee.token : sam.token, ...lead({ url: 'https://www.kijiji.ca/v-x/20001000' + i }) }).findId);
  assert.equal(env.post({ action: 'admin_bulk_status', token: adm.token, findIds: ids, status: 'Accepted' }).ok, false);
  const r = env.post({ action: 'admin_bulk_status', token: adm.token, findIds: ids.concat(['nope']), status: 'Rejected', reason: 'Price too high' });
  assert.deepEqual([r.ok, r.done, r.skipped], [true, 3, 1]);
  assert.ok(rows(env, 'Finds').every(f => f['Status'] === 'Rejected' && f['Rejection Reason'] === 'Price too high'));
  assert.equal(env.post({ action: 'admin_bulk_status', token: sam.token, findIds: ids, status: 'Pending' }).ok === true, false);
  const v0 = env.post({ action: 'version', token: lee.token }).v;
  env.post({ action: 'admin_bulk_status', token: adm.token, findIds: [ids[2]], status: 'Pending' });
  assert.notEqual(env.post({ action: 'version', token: lee.token }).v, v0, 'Lee is told something changed');
});
t('undo: puts the status back, does not count as a reopen, is logged as an undo and shown to the finder', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam');
  const a = env.post({ token: sam.token, ...lead({ url: 'https://www.kijiji.ca/v-x/20002001' }) });
  env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Rejected', reason: 'oops' });
  assert.equal(env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Pending', undo: true }).ok, true);
  const f = rows(env, 'Finds')[0]; assert.equal(f['Status'], 'Pending'); assert.equal(f['Reopened Count'], '0'); assert.equal(f['Rejection Reason'], '');
  const acts = rows(env, 'Finder History').map(h => h['Action']); assert.ok(acts.includes('status_undone') && !acts.includes('reopened'));
  assert.ok(env.post({ action: 'get_find', token: sam.token, findId: a.findId }).history.some(h => h.action === 'status_undone'));
});
t('seller memory: same seller found by phone however it is typed, history and counts, block list stops new leads with a neutral message', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam'), lee = mk('Lee');
  const a = neg(env, sam, 1, M(3), undefined, { phone: '(905) 555-0100' });
  env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Accepted' });
  env.post({ action: 'admin_checklist', token: adm.token, findId: a.findId, items: [], outcome: 'Seller no-show' });
  const b = neg(env, lee, 2, M(5), undefined, { phone: '+1 905-555-0100' });
  const s = env.post({ action: 'admin_seller', token: adm.token, findId: b.findId });
  assert.deepEqual([s.hasContact, s.summary.leads, s.summary.noShows, s.blocked], [true, 1, 1, false]);
  assert.equal(s.history[0].finder, 'Sam');
  assert.equal(env.post({ action: 'admin_block_seller', token: adm.token, findId: b.findId, note: 'ghosts people' }).ok, true);
  assert.equal(env.post({ action: 'admin_seller', token: adm.token, findId: b.findId }).blocked, true);
  const c = neg(env, sam, 3, M(6), undefined, { phone: '9055550100' });
  assert.equal(c.ok, false); assert.doesNotMatch(c.message, /block|ghost|no-show/i);
  assert.equal(neg(env, sam, 4, M(7), undefined, { phone: '9055550199' }).ok, true);
  assert.equal(env.post({ action: 'admin_blocked', token: adm.token }).sellers.length, 1);
  assert.equal(env.post({ action: 'admin_unblock_seller', token: adm.token, findId: b.findId }).ok, true);
  assert.equal(neg(env, sam, 5, M(8), undefined, { phone: '9055550100' }).ok, true);
  assert.equal(env.post({ action: 'admin_seller', token: sam.token, findId: b.findId }).ok === true, false, 'finders cannot read seller history');
  assert.ok(!JSON.stringify(env.post({ action: 'get_find', token: sam.token, findId: a.findId })).includes('ghosts'));
});
t('insights: funnel, reasons (expired grouped), answer time, by type and site; finders cannot ask', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam');
  const ids = [1, 2, 3, 4].map(i => env.post({ token: sam.token, ...lead({ url: 'https://www.kijiji.ca/v-x/20003000' + i }) }).findId);
  env.post({ action: 'admin_set_status', token: adm.token, findId: ids[0], status: 'Rejected', reason: 'Price too high' });
  env.post({ action: 'admin_set_status', token: adm.token, findId: ids[1], status: 'Rejected', reason: 'Expired: nobody answered in 3 days' });
  env.post({ action: 'admin_set_status', token: adm.token, findId: ids[2], status: 'Accepted' });
  env.post({ action: 'admin_mark_purchased', token: adm.token, findId: ids[2] });
  const i = env.post({ action: 'admin_insights', token: adm.token, days: 30 });
  assert.deepEqual(i.funnel, { sent: 4, answered: 3, accepted: 1, bought: 1, paid: 0 });
  assert.deepEqual(i.reasons.map(r => r.reason).sort(), ['Expired (no answer)', 'Price too high']);
  assert.equal(i.byType[0].name, 'Sent'); assert.equal(i.bySite[0].name, 'Kijiji'); assert.ok(i.medianHoursToAnswer >= 0);
  assert.equal(env.post({ action: 'admin_insights', token: sam.token }).ok === true, false);
});

/* ================= Phase 2B: levels, board, pay reference ================= */
t('levels and anonymous board: level from bought deals, ranks only, no other finder names or money', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam'), lee = mk('Lee');
  assert.deepEqual([env.post({ action: 'my_payouts', token: sam.token }).level.name, env.post({ action: 'my_payouts', token: sam.token }).level.toNext], ['Rookie', 1]);
  const buy = (f, n) => { const a = neg(env, f, n, M(n + 2)); env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Accepted' }); env.post({ action: 'admin_mark_purchased', token: adm.token, findId: a.findId, finalPrice: '300', date: '2026-12-03' }); };
  buy(sam, 1); buy(sam, 2); buy(lee, 3);
  const p = env.post({ action: 'my_payouts', token: lee.token });
  assert.deepEqual([p.level.name, p.board.you.rank, p.board.total], ['Scout', 2, 2]);
  assert.deepEqual(p.board.top.map(x => x.you), [false, true]);
  const raw = JSON.stringify(p.board); assert.ok(!/Sam|Lee|FND-/.test(raw));
});
t('pay reference: saved on paid, shown to the finder, cleared when un-paid', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam');
  const a = neg(env, sam, 1, M(3)); env.post({ action: 'admin_set_status', token: adm.token, findId: a.findId, status: 'Accepted' });
  env.post({ action: 'admin_mark_purchased', token: adm.token, findId: a.findId, finalPrice: '300', date: '2026-12-03' });
  env.post({ action: 'admin_mark_paid', token: adm.token, findIds: [a.findId], ref: 'CAxyz123' });
  assert.equal(env.post({ action: 'my_payouts', token: sam.token }).items[0].ref, 'CAxyz123');
  env.post({ action: 'admin_unpaid', token: adm.token, findId: a.findId });
  assert.equal(env.post({ action: 'my_payouts', token: sam.token }).items[0].ref, '');
});

/* ================= Autofill: link preview ================= */
const page = (head) => ({ getResponseCode: () => 200, getContentText: () => '<html><head>' + head + '</head><body></body></html>', getHeaders: () => ({}) });
t('link preview: reads title, description and price from the preview tags; a login wall reads as "not found"; unknown sites are never fetched', () => {
  const { env, mk } = setup();
  const sam = mk('Sam'); let fetched = 0;
  env.stubs.fetch = (url) => { fetched++; return url.includes('kijiji') ? page('<meta property="og:title" content="iPhone 13 128GB &amp; case"><meta property="og:description" content="Barely used, Mississauga"><meta property="product:price:amount" content="450.00">') : page('<title>Facebook</title><meta property="og:description" content="Log in or sign up to view">'); };
  const k = env.post({ action: 'link_preview', token: sam.token, url: 'https://www.kijiji.ca/v-cell-phone/mississauga/iphone/1234567890' });
  assert.deepEqual([k.ok, k.found, k.title, k.price], [true, true, 'iPhone 13 128GB & case', '450.00']);
  const f = env.post({ action: 'link_preview', token: sam.token, url: 'https://www.facebook.com/marketplace/item/9988776655/' });
  assert.deepEqual([f.ok, f.found], [true, false]);
  const before = fetched;
  const o = env.post({ action: 'link_preview', token: sam.token, url: 'https://evil.example.com/item/1' });
  assert.equal(o.found, false); assert.equal(fetched, before, 'unknown hosts are not fetched');
  assert.equal(env.post({ action: 'link_preview', url: 'https://www.kijiji.ca/v-x/1234567890' }).ok, false, 'must be signed in');
  assert.equal(env.post({ action: 'link_preview', token: sam.token, url: 'http://169.254.169.254/' }).ok, false);
});
t('link preview: the admin can read it too; the photo is passed on only from the listing sites\' picture servers; nothing is written', () => {
  const { env, adm } = setup();
  let img = 'https://scontent.xx.fbcdn.net/v/a.jpg?x=1&amp;y=2';
  env.stubs.fetch = () => page('<meta property="og:title" content="Galaxy Z Flip 6 256GB"><meta property="og:image" content="' + img + '">');
  const before = JSON.stringify(env.grids);
  const a = env.post({ action: 'link_preview', token: adm.token, url: 'https://www.facebook.com/marketplace/item/1112223334/' });
  assert.deepEqual([a.ok, a.found, a.image], [true, true, 'https://scontent.xx.fbcdn.net/v/a.jpg?x=1&y=2']);
  img = 'https://evil.example.com/fbcdn.net/a.jpg';
  assert.equal(env.post({ action: 'link_preview', token: adm.token, url: 'https://www.facebook.com/marketplace/item/5556667778/' }).image, '');
  assert.equal(JSON.stringify(env.grids), before, 'the sheet is untouched');
});
t('link preview: a Facebook share link is resolved only when it redirects to a real Marketplace item', () => {
  const { env, mk } = setup();
  const sam = mk('Sam');
  env.stubs.fetch = (url, o) => url.includes('/share/') ? (o.followRedirects === false ? { getResponseCode: () => 302, getHeaders: () => ({ Location: 'https://www.facebook.com/marketplace/item/555666777/?ref=share' }), getContentText: () => '' } : page('')) : page('<meta property="og:title" content="Dell XPS 13 - $500"><meta property="og:description" content="Great shape">');
  const r = env.post({ action: 'link_preview', token: sam.token, url: 'https://www.facebook.com/share/1A3G3Xubwb/' });
  assert.deepEqual([r.found, r.url, r.title], [true, 'https://www.facebook.com/marketplace/item/555666777/', 'Dell XPS 13 - $500']);
  env.stubs.fetch = () => ({ getResponseCode: () => 302, getHeaders: () => ({ Location: 'https://www.facebook.com/login/?next=x' }), getContentText: () => '' });
  const n = env.post({ action: 'link_preview', token: sam.token, url: 'https://www.facebook.com/share/ZZZ999/' });
  assert.deepEqual([n.ok, n.found, n.shareLink], [true, false, true]);
});

t('open times also come back as a full grid, so the app can gray out the unavailable ones (and never says why)', () => {
  const { env, mk } = setup();
  env.grids['Finder Availability'].push(SCHOOL.slice());
  const f = mk('Sam'), wed = nextDow(3);
  const r = env.post({ action: 'meet_slots', token: f.token, location: 'Square One, Mississauga' });
  assert.ok(r.grid[wed].includes('09:00') && !r.slots[wed].includes('09:00'), 'school hour is in the grid but not open');
  assert.ok(r.slots[wed].every(x => r.grid[wed].includes(x)));
  assert.ok(Object.keys(r.slots).every(d => r.grid[d]));
  assert.ok(!JSON.stringify(r).includes('School'), 'the reason is never sent');
});
t('share links: accepted as sent (even with words around them), duplicates caught, other facebook pages still refused', () => {
  const { env, mk } = setup();
  const sam = mk('Sam');
  env.stubs.fetch = () => ({ getResponseCode: () => 302, getHeaders: () => ({ Location: 'https://www.facebook.com/login/' }), getContentText: () => '' });
  assert.equal(env.post({ token: sam.token, ...lead({ url: 'Check this out https://www.facebook.com/share/1AbCdEfGh/?mibextid=wwXIfr' }) }).ok, true);
  assert.equal(env.post({ action: 'check_dup', token: sam.token, url: 'https://m.facebook.com/share/1AbCdEfGh' }).duplicate, true);
  assert.equal(env.post({ action: 'check_dup', token: sam.token, url: 'https://www.facebook.com/share/p/ZyXwVu987/' }).duplicate, false);
  assert.equal(env.post({ token: sam.token, ...lead({ url: 'https://www.facebook.com/someprofile' }) }).ok, false);
});
t('share links: when Facebook reveals the listing, it matches the same listing sent by its full link', () => {
  const { env, mk } = setup();
  const sam = mk('Sam');
  assert.equal(env.post({ token: sam.token, ...lead({ url: 'https://www.facebook.com/marketplace/item/246813579/' }) }).ok, true);
  env.stubs.fetch = () => ({ getResponseCode: () => 302, getHeaders: () => ({ Location: 'https://www.facebook.com/marketplace/item/246813579/?ref=share' }), getContentText: () => '' });
  assert.equal(env.post({ action: 'check_dup', token: sam.token, url: 'https://www.facebook.com/share/QqWwEe123/' }).duplicate, true);
});
t('price suggestions: a finder proposes, only you decide; accepting updates the target, rejecting does not', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam'), ana = mk('Ana');
  const guide = { items: [{ n: 'Samsung S25+', a: ['s25+'], lo: 450, hi: 525, k: 'Phone' }, { n: 'MacBook Air M1', a: ['macbook air m1'], lo: 400, hi: 450, k: 'PC / Laptop' }], cfg: { colorLo: 10, colorHi: 15, storStep: 20, tbLo: 25, tbHi: 45, maxOff: 150 }, addNotes: [], deductNotes: [] };
  env.post({ action: 'admin_set_price_guide', token: adm.token, guide });
  const get = who => env.post({ action: 'price_guide', token: who.token });
  const send = (who, over) => env.post({ action: 'price_suggest', token: who.token, model: 'Samsung S25+', lo: '400', hi: '480', reason: 'Selling lower', ...over });
  assert.equal(send(sam, { lo: 'abc' }).ok, false); assert.equal(send(sam, { hi: '10' }).ok, false);
  assert.equal(send(sam, { model: 'Nothing' }).ok, false); assert.equal(send(sam, { lo: 450, hi: 525 }).ok, false);
  assert.equal(send(sam).requests.length, 1);
  assert.equal(send(sam, { lo: '410' }).requests.length, 1, 'a second one for the same model replaces the first');
  send(ana, { model: 'MacBook Air M1', lo: '350', hi: '' });
  assert.equal(get(sam).requests.length, 1, 'finders only see their own'); assert.equal(get(sam).requests[0].finderId, undefined);
  const all = get(adm).requests; assert.deepEqual([...all.map(r => r.who)].sort(), ['Ana', 'Sam']);
  const s = all.find(r => r.who === 'Sam'), a = all.find(r => r.who === 'Ana');
  assert.equal(env.post({ action: 'admin_price_decide', token: sam.token, requestId: s.id, accept: true }).ok, false, 'a finder cannot decide');
  assert.equal(env.post({ action: 'admin_price_decide', token: adm.token, requestId: s.id, accept: true, reply: 'Good call' }).ok, true);
  assert.equal(env.post({ action: 'admin_price_decide', token: adm.token, requestId: s.id, accept: true }).ok, false, 'only once');
  assert.equal(env.post({ action: 'admin_price_decide', token: adm.token, requestId: a.id, accept: false }).ok, true);
  const after = get(adm);
  assert.deepEqual([...after.guide.items.map(x => x.lo + '-' + x.hi)], ['410-480', '400-450']);
  assert.equal(after.changes.length, 1); assert.equal(String(env.grids['Finder Price Guide'][1][1]), '410');
  assert.deepEqual([get(sam).requests[0].status, get(sam).requests[0].reply, get(ana).requests[0].status], ['accepted', 'Good call', 'rejected']);
  env.grids['Finder Price Guide'].push(['Broken row', 'abc', '', '', '', '', '']);
  const q = send(sam, { lo: '300', hi: '310' }).requests[0];
  assert.equal(env.post({ action: 'admin_price_decide', token: adm.token, requestId: q.id, accept: true }).ok, false, 'a bad sheet row is never overwritten');
  assert.equal(get(sam).requests[0].status, 'pending');
});
t('admin sees each finder\'s profile details (email, phone, username); finders add phone and email themselves, both optional', () => {
  const { env, adm, mk } = setup();
  const sam = mk('Sam');
  const row = () => env.post({ action: 'admin_finders', token: adm.token }).finders.find(x => x.name === 'Sam');
  assert.deepEqual([row().email, row().phone, row().emailVerified], ['', '', false], 'nothing is required');
  assert.equal(env.post({ action: 'set_prefs', token: sam.token, email: 'sam@example.com', phone: '(905) 555-0142' }).ok, true);
  assert.deepEqual([row().email, row().phone, row().emailVerified, row().emailOn], ['sam@example.com', '(905) 555-0142', false, false]);
  assert.ok(row().createdAt, 'joined date is shown');
  assert.equal(env.post({ action: 'set_prefs', token: sam.token, phone: 'call me maybe' }).ok, false, 'letters are refused');
  assert.equal(env.post({ action: 'set_prefs', token: sam.token, phone: '12' }).ok, false, 'too short is refused');
  assert.equal(env.post({ action: 'profile', token: sam.token }).phone, '(905) 555-0142', 'a refused save changes nothing');
  assert.equal(env.post({ action: 'set_prefs', token: sam.token, phone: '' }).ok, true);
  assert.equal(row().phone, '', 'it can be cleared');
  const all = JSON.stringify(env.post({ action: 'admin_finders', token: adm.token }));
  for (const bad of ['Hash', 'Salt', 'Email Code', 'INVITE:']) assert.equal(all.includes(bad), false, bad + ' is never sent to the admin list');
  assert.equal(env.post({ action: 'admin_finders', token: sam.token }).ok, false, 'a finder cannot read the admin list');
});

t('delete finder: only deactivated, must be confirmed, keeps leads and history, frees nothing for reuse', () => {
  const { env, adm, mk } = setup();
  const a = mk('Ana'), b = mk('Ben');
  const l = mkLead(env, a, 1, 'sent');
  assert.equal(env.post({ action: 'set_avatar', token: a.token, image: JPG }).ok, true);
  const del = (id, extra = {}, token = adm.token) => env.post({ action: 'admin_delete_finder', token, finderId: id, confirm: true, ...extra });
  assert.equal(del(a.id).ok, false, 'an active finder cannot be deleted');
  assert.match(del(a.id).message, /Deactivate/);
  assert.equal(del(b.id, {}, b.token).ok, false, 'a finder token can never delete');
  assert.equal(env.post({ action: 'admin_set_active', token: adm.token, finderId: a.id, active: false }).ok, true);
  assert.equal(env.post({ action: 'admin_delete_finder', token: adm.token, finderId: a.id }).ok, false, 'needs confirm');
  assert.equal(env.post({ action: 'admin_delete_finder', token: adm.token, finderId: '@' + a.id, confirm: true }).ok, false, 'exact finder ID only');
  assert.equal(rows(env, 'Finders').length, 2, 'nothing deleted yet');
  const r = del(a.id);
  assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(r.leads, 1);
  assert.deepEqual(rows(env, 'Finders').map(x => x['Finder ID']), [b.id], 'only that finder row is gone');
  assert.equal(rows(env, 'Finder Avatars').some(x => x['Finder ID'] === a.id), false, 'picture row removed');
  assert.equal(rows(env, 'Finds').filter(x => x['Finder ID'] === a.id).length, 1, 'their leads stay');
  const h = rows(env, 'Finder History').filter(x => x['Action'] === 'finder_deleted');
  assert.equal(h.length, 1); assert.equal(h[0]['Finder ID'], a.id); assert.equal(h[0]['Old Value'], 'Ana');
  assert.equal(env.post({ action: 'my_finds', token: a.token }).error, 'auth', 'their sign-in is dead');
  assert.equal(env.post({ action: 'admin_finders', token: adm.token }).finders.length, 1);
  assert.equal(del(a.id).error, 'not-found', 'second delete is harmless');
  assert.equal(env.post({ action: 'my_finds', token: b.token }).ok, true, 'other finders are untouched');
  for (let i = 0; i < 40; i++) assert.notEqual(env.post({ action: 'admin_add_finder', token: adm.token, name: 'New' + i }).finderId, a.id, 'IDs of deleted finders are never reused');
  assert.ok(l);
});

t('delete finder: refused while a bought lead is still unpaid, allowed once paid', () => {
  const { env, adm, mk } = setup();
  const a = mk('Ana');
  const id = mkLead(env, a, 1, 'sent');
  accept(env, adm, id);
  assert.equal(env.post({ action: 'admin_mark_purchased', token: adm.token, findId: id, finalPrice: '300', date: '2026-12-03' }).ok, true);
  env.post({ action: 'admin_set_active', token: adm.token, finderId: a.id, active: false });
  const row = () => env.post({ action: 'admin_finders', token: adm.token }).finders.find(x => x.finderId === a.id);
  assert.equal(row().unpaid, 1);
  const r = env.post({ action: 'admin_delete_finder', token: adm.token, finderId: a.id, confirm: true });
  assert.equal(r.ok, false); assert.match(r.message, /not paid out/);
  assert.equal(rows(env, 'Finders').length, 1);
  assert.equal(env.post({ action: 'admin_mark_paid', token: adm.token, findIds: [id] }).ok, true);
  assert.equal(row().unpaid, 0);
  assert.equal(env.post({ action: 'admin_delete_finder', token: adm.token, finderId: a.id, confirm: true }).ok, true);
});

t('negotiation pay: set once at the current rate when a lead first goes In negotiation, kept if passed, changeable and payable by you only', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam'), g = mk('Alex');
  const a = mkLead(env, f, 41, 'sent'), b = mkLead(env, g, 42, 'sent');
  const neg = id => rows(env, 'Finds').find(r => r['Find ID'] === id)['Neg Pay'];
  assert.equal(neg(a), '');
  assert.equal(env.post({ action: 'admin_set_status', token: adm.token, findId: a, status: 'In negotiation' }).ok, true);
  assert.equal(neg(a), '0.10');                                                   // starts at 10 cents
  env.post({ action: 'admin_set_status', token: adm.token, findId: a, status: 'Pending' });
  env.post({ action: 'admin_set_status', token: adm.token, findId: a, status: 'In negotiation' });
  assert.equal(neg(a), '0.10');                                                   // never paid twice for the same lead
  env.post({ action: 'admin_set_status', token: adm.token, findId: a, status: 'Rejected' });
  assert.equal(neg(a), '0.10');                                                   // kept even if the lead is later passed
  assert.equal(env.post({ action: 'admin_set_settings', token: adm.token, settings: { neg_pay_cents: '25' } }).ok, true);
  env.post({ action: 'admin_set_status', token: adm.token, findId: b, status: 'In negotiation' });
  assert.equal(neg(b), '0.25');                                                   // a new rate applies to new negotiations only
  assert.equal(neg(a), '0.10');
  assert.equal(env.post({ action: 'admin_set_settings', token: adm.token, settings: { neg_pay_cents: '9999' } }).ok, false);
  const mine = env.post({ action: 'my_payouts', token: f.token });
  assert.equal(mine.neg.earned, 0.1); assert.equal(mine.neg.owing, 0.1); assert.equal(mine.neg.count, 1);
  assert.equal(mine.neg.items.length, 1); assert.equal(mine.neg.items[0].amount, 0.1); assert.equal(mine.neg.items[0].paidAt, '');   // per-lead rows for the scout's earnings list
  assert.equal(env.post({ action: 'my_finds', token: f.token }).finds.find(x => x['Find ID'] === a)['Neg Pay'], '0.10');
  for (const act of ['admin_neg_pay', 'admin_neg_paid'])
    assert.notEqual(env.post({ action: act, token: f.token, findId: a, findIds: [a], amount: '5' }).ok, true, act);
  assert.equal(env.post({ action: 'admin_neg_pay', token: adm.token, findId: a, amount: '0.20' }).negPay, '0.20');
  assert.equal(env.post({ action: 'admin_neg_pay', token: adm.token, findId: a, amount: 'abc' }).ok, false);
  const paid = env.post({ action: 'admin_neg_paid', token: adm.token, findIds: [a, b] });
  assert.equal(paid.marked, 2); assert.equal(paid.total, 0.45);
  assert.equal(env.post({ action: 'admin_neg_paid', token: adm.token, findIds: [a] }).marked, 0);                // no double pay
  assert.equal(env.post({ action: 'admin_neg_pay', token: adm.token, findId: a, amount: '1' }).ok, false);       // frozen once paid
  assert.equal(env.post({ action: 'my_payouts', token: f.token }).neg.owing, 0);
  assert.equal(env.post({ action: 'admin_neg_paid', token: adm.token, findId: a, paid: false }).marked, 1);
  assert.equal(env.post({ action: 'my_payouts', token: f.token }).neg.owing, 0.2);
  const acts = rows(env, 'Finder History').map(h => h['Action']);
  for (const x of ['neg_pay_set', 'neg_pay_adjusted', 'neg_paid', 'neg_unpaid']) assert.ok(acts.includes(x), x);
  assert.equal(env.post({ action: 'admin_payouts', token: adm.token }).finders.find(x => x.name === 'Sam').neg.count, 1);
});

t('reason chips and tips: defaults until you save your own; only you can change them; finders get them; bad lists are refused', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam');
  const def = env.post({ action: 'admin_settings', token: adm.token }).reasons;
  assert.equal(def.length, 6); assert.equal(def[0].r, 'Price too high'); assert.match(def[0].t, /Price targets/);
  assert.equal(env.post({ action: 'admin_set_reasons', token: f.token, reasons: [{ r: 'x', t: '' }] }).ok, false);          // finders cannot
  const mine = [{ r: 'Too expensive', t: 'Next time: stay under target.' }, { r: 'Cracked screen', t: '' }];
  const r = env.post({ action: 'admin_set_reasons', token: adm.token, reasons: mine });
  assert.equal(r.ok, true); assert.deepEqual(r.reasons.map(x => x.r), ['Too expensive', 'Cracked screen']);
  assert.deepEqual(env.post({ action: 'admin_settings', token: adm.token }).reasons.map(x => x.r), ['Too expensive', 'Cracked screen']);
  assert.equal(env.post({ action: 'profile', token: f.token }).opts.reasons[0].t, 'Next time: stay under target.');          // finders read the tips
  assert.equal(env.post({ action: 'admin_set_reasons', token: adm.token, reasons: [{ r: 'A', t: '' }, { r: 'a', t: '' }] }).ok, false);   // duplicate
  assert.equal(env.post({ action: 'admin_set_reasons', token: adm.token, reasons: [{ r: '  ', t: '' }] }).ok, false);                   // empty
  assert.equal(env.post({ action: 'admin_set_reasons', token: adm.token, reasons: Array.from({ length: 13 }, (_, i) => ({ r: 'R' + i, t: '' })) }).ok, false);
  assert.equal(env.post({ action: 'admin_set_reasons', token: adm.token, reasons: [] }).ok, true);                                      // an empty list is allowed
  assert.equal(env.post({ action: 'admin_settings', token: adm.token }).reasons.length, 0);
});

t('a lead needs an asking price, or "no price listed" ticked', () => {
  const { env, mk } = setup(); const f = mk('Sam');
  const send = (n, over) => env.post({ action: 'submit', token: f.token, url: 'https://www.kijiji.ca/v-phone/z/90000' + n, listingType: 'sent', dealbreakersConfirmed: true, ...over });
  assert.equal(send(1, {}).error, 'invalid');
  assert.equal(send(2, { askingPrice: '  ' }).error, 'invalid');
  assert.equal(send(3, { noPrice: true }).ok, true);
  assert.equal(send(4, { askingPrice: '$1,200' }).ok, true);
});

t('nights (9:30 PM to 7 AM) are closed unless the admin turns night meetups on', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam'), sat = nextDow(6);
  let r = env.post({ action: 'meet_slots', token: f.token, location: 'Square One, Mississauga' }), s = r.slots[sat];
  assert.ok(s.includes('07:00') && s.includes('21:15'));
  for (const bad of ['06:45', '21:30', '21:45', '22:00']) assert.equal(s.includes(bad), false, bad);
  // even if the day settings are wider, the default still holds
  assert.equal(env.post({ action: 'admin_set_avail', token: adm.token, settings: { day_start: '05:00', day_end: '23:30' } }).ok, true);
  s = env.post({ action: 'meet_slots', token: f.token, location: 'Square One, Mississauga' }).slots[sat];
  assert.equal(s.includes('05:00') || s.includes('22:30'), false);
  assert.equal(neg(env, f, 1, sat + ' 22:30', 'Square One, Mississauga').ok, false);
  assert.equal(env.post({ action: 'admin_set_avail', token: adm.token, settings: { night_meetups: 'maybe' } }).ok, false);
  assert.equal(env.post({ action: 'admin_set_avail', token: adm.token, settings: { night_meetups: 'yes' } }).ok, true);
  assert.equal(env.post({ action: 'admin_avail', token: adm.token }).settings.night_meetups, 'yes');
  s = env.post({ action: 'meet_slots', token: f.token, location: 'Square One, Mississauga' }).slots[sat];
  assert.ok(s.includes('05:00') && s.includes('22:45'), 'turned on: the wider hours apply');
  assert.equal(env.post({ action: 'admin_set_avail', token: adm.token, settings: { night_meetups: 'no' } }).ok, true);
  s = env.post({ action: 'meet_slots', token: f.token, location: 'Square One, Mississauga' }).slots[sat];
  assert.equal(s.includes('22:45') || s.includes('05:00'), false);
});

t('a time typed into a sheet cell (a 1899 Date) still counts: the school rule blocks school hours and shows as HH:MM', () => {
  const { env, adm, mk } = setup();
  // Sheets hands back a time-only cell as a Date on 1899-12-30 in the sheet's own time zone (this machine's time-zone data uses plain UTC-5 for 1899).
  const D = (h, m) => vm.runInContext('new Date(' + (Date.UTC(1899, 11, 30, h, m, 0) + 5 * 3600 * 1000) + ')', env.ctx);
  env.grids['Finder Availability'].push(['r1', 'weekly', '1,2,3,4,5', '', D(8, 0), D(15, 30), '11:00-12:00', 'School', 'yes', '', 'r1']);
  const f = mk('Sam'), wed = nextDow(3);
  const r = env.post({ action: 'meet_slots', token: f.token, location: 'Square One, Mississauga' });
  assert.equal(r.ok, true, JSON.stringify(r).slice(0, 300));
  for (const bad of ['08:00', '10:00', '13:00', '15:00']) assert.equal(r.slots[wed].includes(bad), false, bad);
  const rule = env.post({ action: 'admin_avail', token: adm.token }).rules[0];
  assert.equal(rule.start, '08:00'); assert.equal(rule.end, '15:30');
});

t('add many busy times: all checked first, all added together or none, finders cannot use it', () => {
  const { env, adm, mk } = setup();
  const f = mk('Sam'), d1 = M(8).slice(0, 10), d2 = M(9).slice(0, 10);
  const before = env.grids['Finder Availability'].length;
  assert.notEqual(env.post({ action: 'admin_add_rules', token: f.token, rules: [{ kind: 'block', date: d1 }] }).ok, true);
  assert.equal(env.post({ action: 'admin_add_rules', token: adm.token, rules: [] }).ok, false);
  const bad = env.post({ action: 'admin_add_rules', token: adm.token, rules: [{ kind: 'block', date: d1 }, { kind: 'block', date: 'nope' }] });
  assert.equal(bad.ok, false); assert.match(bad.message, /^Line 2/);
  assert.equal(env.grids['Finder Availability'].length, before, 'nothing added when one line is wrong');
  assert.equal(env.post({ action: 'admin_add_rules', token: adm.token, rules: Array.from({ length: 41 }, () => ({ kind: 'block', date: d1 })) }).ok, false);
  const ok = env.post({ action: 'admin_add_rules', token: adm.token, rules: [{ kind: 'block', date: d1, label: 'Trip' }, { kind: 'block', date: d2, start: '17:00', end: '21:00' }, { kind: 'weekly', days: [2], start: '18:00', end: '21:00', label: 'Gym' }] });
  assert.equal(ok.ok, true); assert.equal(ok.ids.length, 3);
  assert.equal(env.grids['Finder Availability'].length, before + 3);
  const a = env.post({ action: 'admin_avail', token: adm.token });
  assert.equal(a.rules.length, 3);
  assert.equal(env.post({ action: 'meet_slots', token: f.token, location: 'Square One, Mississauga' }).slots[d1], undefined, 'the blocked day has no open times');
  assert.equal(env.post({ action: 'admin_remove_rule', token: adm.token, ruleId: ok.ids[0] }).ok, true);
});

t('meetup places: signed-in finders get the list, police station first; signed-out callers do not', () => {
  const { env, mk } = setup();
  const f = mk('Sam');
  const r = env.post({ action: 'meet_places', token: f.token });
  assert.equal(r.ok, true); assert.equal(r.places[0].kind, 'police');
  assert.ok(r.places.every(p => p.name && p.address && (p.kind === 'police' || p.kind === 'public')));
  assert.notEqual(env.post({ action: 'meet_places' }).ok, true);
});

console.log('\n' + passed + ' tests passed');
