// Run with: node tests/finder-report-fixes.test.mjs
// Possible-repeat alert, link-check limit, and the failed-send record.
import assert from 'node:assert/strict';
import { makeEnv } from './helpers/finder-mock.mjs';
const env = makeEnv(); env.cache.on = true;
env.ctx.setAdminPassword('correct-horse-battery');
const adm = env.post({ action: 'admin_login', password: 'correct-horse-battery' });
const a = env.post({ action: 'admin_add_finder', token: adm.token, name: 'Sam' });
const act = env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok' });
const history = () => { const g = env.grids['Finder History']; return g.slice(1).map(r => Object.fromEntries(g[0].map((h, i) => [h, r[i]]))); };
const lead = (url, extra) => env.post(Object.assign({ action: 'submit', token: act.token, listingType: 'sent', dealbreakersConfirmed: true, model: 'iPhone 13 Pro', askingPrice: '350', storageGb: '256', color: 'Green', url }, extra));

const one = lead('https://www.facebook.com/share/abc12XYZ/');
assert.equal(one.ok, true, JSON.stringify(one));
assert.equal(history().some(h => h.Action === 'flag_possible_repeat'), false);
const two = lead('https://www.facebook.com/marketplace/item/123456789012345/');
assert.equal(two.ok, true, 'a likely repeat is flagged, never blocked');
assert.equal(history().filter(h => h.Action === 'flag_possible_repeat').length, 1);

assert.equal(env.post({ action: 'send_failed', token: act.token, reason: 'network', wasAway: true, tries: 3 }).ok, true);
const row = history().find(h => h.Action === 'send_failed');
assert.match(row.Reason, /background, 3 tries/);

let last;
for (let i = 0; i < 121; i++) last = env.post({ action: 'check_dup', token: act.token, url: 'https://www.kijiji.ca/v-x/1234567' + i });
assert.equal(last.error, 'slow-down', JSON.stringify(last));
console.log('ok - repeat alert, failed-send record, link-check limit');
