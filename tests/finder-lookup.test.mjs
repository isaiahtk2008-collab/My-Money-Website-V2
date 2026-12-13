// Run with: node tests/finder-lookup.test.mjs
// Admin link lookup: every time one listing link came in (saved, blocked, resent, stopped at the live check), from whom.
import assert from 'node:assert/strict';
import { makeEnv } from './helpers/finder-mock.mjs';

const env = makeEnv(); env.cache.on = true;
env.ctx.setAdminPassword('correct-horse-battery');
const adm = env.post({ action: 'admin_login', password: 'correct-horse-battery' });
const join = name => {
  const a = env.post({ action: 'admin_add_finder', token: adm.token, name });
  return env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok' }).token;
};
const sam = join('Sam'), lee = join('Lee'), kim = join('Kim');
const url = 'https://www.facebook.com/marketplace/item/777000111/';
const send = (token, sendId) => env.post({ action: 'submit', token, url, sendId, listingType: 'sent', dealbreakersConfirmed: true, askingPrice: '480' });
const look = (u = url, token = adm.token) => env.post({ action: 'admin_lookup', token, url: u });

assert.deepEqual(look().events, []);
assert.equal(send(sam, 'qsam1').ok, true);
assert.equal(send(lee, 'qlee1').error, 'duplicate');                      // blocked on Send
env.post({ action: 'check_dup', token: lee, url });                       // already recorded by the Send, not counted again
env.post({ action: 'check_dup', token: kim, url });                       // stopped at the live check
env.post({ action: 'check_dup', token: kim, url });                       // same scout a moment later: once only
env.post({ action: 'check_dup', token: sam, url });                       // the sender's own link: nothing to record
assert.equal(send(sam, 'qsam2').already, true);                           // own resend

const r = look('https://m.facebook.com/marketplace/item/777000111/?ref=share');
assert.equal(r.ok, true, JSON.stringify(r));
assert.deepEqual(r.events.map(e => e.name + ':' + e.kind).sort(), ['Kim:checked', 'Lee:blocked', 'Sam:resend', 'Sam:saved']);
assert.equal(r.events[0].kind, 'saved');
assert.equal(r.finds.length, 1);
assert.equal(r.finds[0]['Finder Name'], 'Sam');
assert.equal(look(url, sam).ok, false, 'a scout can never use the lookup');
assert.equal(look('nonsense').ok, false);
console.log('finder lookup tests passed');
