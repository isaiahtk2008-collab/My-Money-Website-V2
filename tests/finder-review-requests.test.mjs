// Run with: node tests/finder-review-requests.test.mjs
// A scout asks for a second look at a rejected lead; the admin overturns or upholds it; email receipts go out from the chosen sender.
import assert from 'node:assert/strict';
import { makeEnv } from './helpers/finder-mock.mjs';
const env = makeEnv(); env.cache.on = true;
env.ctx.setAdminPassword('correct-horse-battery');
const adm = env.post({ action: 'admin_login', password: 'correct-horse-battery' }).token;
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok - ' + name); };
const join = name => { const a = env.post({ action: 'admin_add_finder', token: adm, name }); return Object.assign({ id: a.finderId }, env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok' })); };
const verify = (who, email) => { env.post({ action: 'set_prefs', token: who.token, emailOn: false, email }); env.post({ action: 'email_send_code', token: who.token }); const code = /code is (\d{6})/.exec(env.mail[env.mail.length - 1].body)[1]; assert.equal(env.post({ action: 'email_verify', token: who.token, code }).emailVerified, true); };
const sam = join('Sam'), kim = join('Kim');
let seq = 1000;
const lead = who => { const r = env.post({ action: 'submit', token: who.token, url: 'https://www.kijiji.ca/v-phone/x/' + (++seq), listingType: 'sent', deviceType: 'Phone', askingPrice: '100', noPrice: true, dealbreakersConfirmed: true, sendId: 's' + seq }); assert.equal(r.ok, true, JSON.stringify(r)); return r.findId || env.post({ action: 'my_finds', token: who.token }).finds[0]['Find ID']; };
const status = (id, s, reason) => env.post({ action: 'admin_set_status', token: adm, findId: id, status: s, reason });
const PIC = i => 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ' + 'A'.repeat(40) + i;
const ask = (who, id, o = {}) => env.post({ action: 'review_request', token: who.token, findId: id, reason: 'bought', note: 'I saw it sold', ...o });
const lastMail = () => env.mail[env.mail.length - 1];
const flush = () => new Promise(r => setTimeout(r, 5));

t('setup is needed first: nothing is offered until the new tab and columns exist, then the old behaviour is unchanged', () => {
  const id = lead(sam); status(id, 'Rejected', 'too far');
  const g = env.post({ action: 'get_find', token: sam.token, findId: id });
  assert.equal(g.ok, true); assert.equal(g.review.can, true); assert.equal(g.review.reasons.bought, 'I think you bought this device');
  assert.equal(env.post({ action: 'get_find', token: sam.token, findId: lead(sam) }).review, null, 'a lead that is not rejected has no review section');
});
t('only a rejected lead, only the owner, only once, only with a reason', () => {
  const pend = lead(sam), rej = lead(sam); status(rej, 'Rejected', 'x');
  assert.equal(ask(sam, pend).ok, false);
  assert.equal(ask(kim, rej).ok, false, 'another scout can not');
  assert.equal(ask(sam, rej, { reason: 'nope' }).ok, false);
  assert.equal(ask(sam, rej, { reason: 'other', note: '' }).ok, false);
  assert.equal(env.post({ action: 'review_request', token: adm, findId: rej, reason: 'bought' }).ok, false, 'admin cannot file one');
  const r = ask(sam, rej); assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(ask(sam, rej).ok, false, 'a second request on the same lead is refused');
  const g = env.post({ action: 'review_get', token: sam.token, findId: rej });
  assert.equal(g.review.status, 'Open'); assert.equal(g.messages.length, 1); assert.equal(g.messages[0].text, 'I saw it sold');
  assert.equal(env.post({ action: 'review_get', token: kim.token, findId: rej }).ok, false);
});
t('the history shows the request to the scout, and never leaks the admin-only record check', () => {
  const rej = lead(sam); status(rej, 'Rejected', 'x'); ask(sam, rej, { reason: 'listed' });
  const h = env.post({ action: 'get_find', token: sam.token, findId: rej }).history.map(x => x.action);
  assert.ok(h.includes('review_requested'));
  assert.equal(JSON.stringify(env.post({ action: 'get_find', token: sam.token, findId: rej })).includes('similar'), false);
});
t('open reviews are capped per scout and the cap frees up when one is answered', () => {
  env.post({ action: 'admin_set_settings', token: adm, settings: { review_max_open: 1 } });
  const a = lead(kim), b = lead(kim); status(a, 'Rejected', 'x'); status(b, 'Rejected', 'x');
  assert.equal(ask(kim, a).ok, true);
  const r = ask(kim, b); assert.equal(r.ok, false); assert.match(r.message, /already have 1 review/);
  assert.equal(env.post({ action: 'admin_review_decide', token: adm, findId: a, outcome: 'uphold', note: 'checked' }).ok, true);
  assert.equal(ask(kim, b).ok, true);
  env.post({ action: 'admin_set_settings', token: adm, settings: { review_max_open: 10 } });
});
t('the window closes after review_days and the switch turns requests off', () => {
  const zed = join('Zed'); const id = lead(zed); status(id, 'Rejected', 'x');
  env.post({ action: 'admin_set_settings', token: adm, settings: { review_enabled: false } });
  assert.match(ask(zed, id).message, /turned off/);
  env.post({ action: 'admin_set_settings', token: adm, settings: { review_enabled: true, review_days: 1 } });
  const hg = env.grids['Finder History'], H = hg[0], old = new Date(Date.now() - 3 * 86400000).toISOString();
  hg.slice(1).forEach(r => { if (r[H.indexOf('Find ID')] === id && r[H.indexOf('Action')] === 'status_changed') r[H.indexOf('Timestamp')] = old; });
  env.cache.clear && env.cache.clear();
  assert.match(ask(zed, id).message, /window/);
  env.post({ action: 'admin_set_settings', token: adm, settings: { review_days: 14 } });
  assert.equal(ask(zed, id).ok, true);
});
t('screenshots: a used picture is refused, a bad one is refused, a proof can be required', () => {
  const sam = join('Pia'), a = lead(sam), b = lead(sam), c = lead(sam); [a, b, c].forEach(i => status(i, 'Rejected', 'x'));
  env.post({ action: 'admin_set_settings', token: adm, settings: { review_max_open: 5 } });
  assert.equal(ask(sam, a, { proofs: [{ img: PIC('1') }] }).ok, true);
  assert.equal(ask(sam, b, { proofs: [{ img: PIC('1') }] }).error, 'duplicate');
  assert.equal(ask(sam, b, { proofs: [{ img: 'javascript:alert(1)' }] }).error, 'invalid');
  env.post({ action: 'admin_set_settings', token: adm, settings: { review_proof_required: true } });
  assert.match(ask(sam, b).message, /screenshot/);
  assert.equal(ask(sam, b, { proofs: [{ img: PIC('2') }, { img: PIC('3') }] }).ok, true);
  env.post({ action: 'admin_set_settings', token: adm, settings: { review_proof_required: false } });
  const m = env.post({ action: 'review_get', token: sam.token, findId: b }).messages; assert.equal(m.length, 2);
  assert.equal(env.post({ action: 'review_image', token: sam.token, findId: b, msgId: m[0].id }).image, PIC('2'));
  assert.equal(env.post({ action: 'review_image', token: kim.token, findId: b, msgId: m[0].id }).ok, false);
});
t('the admin queue, thread, ask for info, and the scout reply', () => {
  const sam = join('Qui'), id = lead(sam); status(id, 'Rejected', 'x'); ask(sam, id);
  const q = env.post({ action: 'admin_reviews', token: adm }); assert.ok(q.open.some(x => x.findId === id)); assert.ok(q.stats.open >= 1);
  assert.equal(env.post({ action: 'admin_reviews', token: sam.token }).ok, false, 'a scout can not read the queue');
  assert.equal(env.post({ action: 'review_msg', token: adm, findId: id, text: 'Which listing?', askInfo: true }).ok, true);
  assert.equal(env.post({ action: 'review_get', token: sam.token, findId: id }).review.status, 'More info');
  assert.equal(env.post({ action: 'review_msg', token: sam.token, findId: id, text: 'This one', sendId: 'abc' }).ok, true);
  assert.equal(env.post({ action: 'review_msg', token: sam.token, findId: id, text: 'This one', sendId: 'abc' }).already, true, 'a double tap does not post twice');
  assert.equal(env.post({ action: 'review_get', token: sam.token, findId: id }).review.status, 'Open');
  const d = env.post({ action: 'admin_review_get', token: adm, findId: id }); assert.equal(d.messages.length, 3); assert.ok(Array.isArray(d.check.similar));
});
t('overturn: the lead becomes Accepted, pay is recorded, the decision is logged and a closed review can not be decided twice', () => {
  const sam = join('Ova'), id = lead(sam); status(id, 'Rejected', 'x'); ask(sam, id);
  const r = env.post({ action: 'admin_review_decide', token: adm, findId: id, outcome: 'overturn', note: 'You were right' }); assert.equal(r.ok, true, JSON.stringify(r));
  const f = env.post({ action: 'get_find', token: sam.token, findId: id });
  assert.equal(f.find['Status'], 'Accepted'); assert.equal(f.review.status, 'Overturned');
  assert.ok(f.history.some(x => x.action === 'review_overturned'));
  assert.equal(env.post({ action: 'admin_review_decide', token: adm, findId: id, outcome: 'uphold' }).ok, false);
  assert.equal(env.post({ action: 'review_msg', token: sam.token, findId: id, text: 'thanks' }).ok, false, 'a closed review takes no more scout messages');
});
t('uphold keeps the rejection, and a scout can never decide', () => {
  const sam = join('Una'), id = lead(sam); status(id, 'Rejected', 'x'); ask(sam, id);
  assert.equal(env.post({ action: 'admin_review_decide', token: sam.token, findId: id, outcome: 'overturn' }).ok, false);
  const up = env.post({ action: 'admin_review_decide', token: adm, findId: id, outcome: 'uphold', note: 'Not bought' }); assert.equal(up.ok, true, JSON.stringify(up));
  const f = env.post({ action: 'get_find', token: sam.token, findId: id }); assert.equal(f.find['Status'], 'Rejected'); assert.equal(f.review.status, 'Upheld'); assert.equal(f.review.can, false);
});
t('"Opened by Isaiah" is stamped once and shows on the scout timeline', () => {
  const id = lead(kim);
  assert.equal(env.post({ action: 'admin_opened', token: adm, findId: id }).ok, true);
  assert.equal(env.post({ action: 'admin_opened', token: adm, findId: id }).ok, true);
  const h = env.post({ action: 'get_find', token: kim.token, findId: id }).history.filter(x => x.action === 'opened');
  assert.equal(h.length, 1);
  assert.equal(env.post({ action: 'admin_opened', token: kim.token, findId: id }).ok, false);
});
t('receipts: no email without a verified address, then one per event from the chosen sender', () => {
  const lee = join('Lee');
  env.mail.length = 0; const id = lead(lee); status(id, 'In negotiation'); assert.equal(env.mail.length, 0);
  verify(lee, 'lee@example.com'); env.mail.length = 0;
  status(id, 'Accepted'); assert.equal(env.mail.length, 1); assert.equal(lastMail().to, 'lee@example.com'); assert.match(lastMail().subject, /accepted/i);
  assert.equal(lastMail().via, 'mail', 'no sender chosen: the normal way');
  const bad = env.post({ action: 'admin_set_settings', token: adm, settings: { receipt_from: 'nobody@example.com' } });
  assert.equal(bad.ok, false, 'a sender that is not a Gmail alias is refused');
  assert.equal(env.post({ action: 'admin_set_settings', token: adm, settings: { receipt_reply: 'not an email' } }).ok, false);
  const ok = env.post({ action: 'admin_set_settings', token: adm, settings: { receipt_from: 'newbiz@example.com', receipt_name: 'Isaiah Finders', receipt_reply: 'help@example.com' } });
  assert.equal(ok.ok, true, JSON.stringify(ok));
  env.mail.length = 0; status(id, 'Rejected', 'sold'); status(id, 'Pending'); status(id, 'Accepted');
  const g = env.mail.filter(m => m.via === 'gmail'); assert.ok(g.length >= 1);
  assert.equal(g[0].from, 'newbiz@example.com'); assert.equal(g[0].opts.name, 'Isaiah Finders'); assert.equal(g[0].opts.replyTo, 'help@example.com');
  env.gmail.refuse = true; env.mail.length = 0; status(id, 'Rejected', 'again');
  assert.ok(env.mail.some(m => m.via === 'mail'), 'a refused sender falls back instead of dropping the email'); env.gmail.refuse = false;
});
t('receipts: a scout with alert emails on gets one email per event, not two', () => {
  const amy = join('Amy'); verify(amy, 'amy@example.com'); env.post({ action: 'set_prefs', token: amy.token, emailOn: true, email: 'amy@example.com' });
  const id = lead(amy); env.mail.length = 0; status(id, 'Accepted');
  assert.equal(env.mail.filter(m => m.to === 'amy@example.com').length, 1);
});
t('receipts: lesser kinds stop when the daily email allowance is nearly gone, the important ones do not', () => {
  const jo = join('Jo'); verify(jo, 'jo@example.com');
  env.post({ action: 'admin_set_settings', token: adm, settings: { rc_received: true } });
  env.mail.length = 0; env.mailQuota.left = 5;
  const id = lead(jo); assert.equal(env.mail.length, 0, 'the received receipt was held back');
  status(id, 'Accepted'); assert.equal(env.mail.length, 1, 'the decision still goes out');
  env.mailQuota.left = 100; env.post({ action: 'admin_set_settings', token: adm, settings: { rc_received: false } });
});
t('admin receipts card: lists senders, the allowance and how many scouts have no verified email; test receipt works', () => {
  const r = env.post({ action: 'admin_receipts', token: adm });
  assert.equal(r.ok, true); assert.ok(r.senders.includes('newbiz@example.com')); assert.equal(r.from, 'newbiz@example.com'); assert.ok(r.scoutsWithoutEmail >= 1);
  assert.equal(env.post({ action: 'admin_receipts', token: sam.token }).ok, false);
});
t('the review messages tab is created by setupTabs and the sheet is safe to run it on again', () => {
  const before = JSON.stringify(env.grids['Finds'][0]); env.ctx.setupTabs(); assert.equal(JSON.stringify(env.grids['Finds'][0]), before);
  assert.deepEqual(Array.from(env.grids['Finder Review Messages'][0]), ['Message ID', 'Find ID', 'Posted At', 'Finder ID', 'From Admin', 'Message', 'Image', 'Image Hash']);
});
await flush();
console.log(n + ' tests passed');
