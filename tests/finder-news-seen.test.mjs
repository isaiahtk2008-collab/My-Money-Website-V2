// Run with: node tests/finder-news-seen.test.mjs
// "Got it" on an announcement is kept with the finder's account, so it stays closed after signing in again or on another device.
import assert from 'node:assert/strict';
import { makeEnv } from './helpers/finder-mock.mjs';
const env = makeEnv(); env.cache.on = true;
env.ctx.setAdminPassword('correct-horse-battery');
const adm = env.post({ action: 'admin_login', password: 'correct-horse-battery' });
const a = env.post({ action: 'admin_add_finder', token: adm.token, name: 'Sam' });
const act = env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok' });
env.post({ action: 'admin_post_announcement', token: adm.token, title: 'Hello', message: 'News' });
const id = env.post({ action: 'announcements', token: act.token }).items[0].id;
assert.deepEqual([...env.post({ action: 'announcements', token: act.token }).seen], []);
assert.equal(env.post({ action: 'news_seen', token: act.token, ids: [id, id, 'made-up'] }).ok, true);
const again = env.post({ action: 'login', finderId: a.finderId, password: 'my-own-password-1' });
assert.deepEqual([...env.post({ action: 'announcements', token: again.token }).seen], [id]);
const acting = env.post({ action: 'login', finderId: a.finderId, password: 'correct-horse-battery' });
env.post({ action: 'admin_post_announcement', token: adm.token, title: 'Second', message: 'More' });
const id2 = env.post({ action: 'announcements', token: again.token }).items.find(x => x.title === 'Second').id;
env.post({ action: 'news_seen', token: acting.token, ids: [id2] });
assert.deepEqual([...env.post({ action: 'announcements', token: again.token }).seen], [id]);
console.log('ok - Got it is remembered per finder, and the admin signed in as them does not close it');
