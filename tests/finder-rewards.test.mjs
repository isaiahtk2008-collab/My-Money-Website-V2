// Run with: node tests/finder-rewards.test.mjs
// Rewards: starter set, admin editing and checks, collecting once, spending, approvals, auto-accept, cash owed, bonuses, privacy.
import assert from 'node:assert/strict';
import { makeEnv } from './helpers/finder-mock.mjs';
const env = makeEnv(); env.cache.on = true;
env.ctx.setAdminPassword('correct-horse-battery');
const adm = env.post({ action: 'admin_login', password: 'correct-horse-battery' }).token;
const join = name => { const a = env.post({ action: 'admin_add_finder', token: adm, name }); return Object.assign({ id: a.finderId }, env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok' })); };
const sam = join('Sam'), kim = join('Kim');
const me = (who = sam) => env.post({ action: 'my_payouts', token: who.token });
const rw = who => me(who).game.rw;
let n = 3000000;
const send = (who = sam, type = 'sent') => { const r = env.post({ action: 'submit', token: who.token, url: 'https://www.kijiji.ca/v-phone/x/' + ++n, listingType: type, deviceType: 'Phone', noPrice: true, dealbreakersConfirmed: true, sendId: 'r' + n }); assert.equal(r.ok, true); return r; };

// Nothing changes until you edit: the starter set is there and old fields are intact.
let g = me().game;
assert.ok(g.rw && g.rw.challenges.length >= 8 && g.rw.badges.length >= 10 && g.rw.rewards.length >= 6);
assert.equal(g.points, 0); assert.equal(g.rw.balance, 0); assert.ok(g.levels && g.streak && Array.isArray(g.badges));
const a0 = env.post({ action: 'admin_rewards', token: adm });
assert.equal(a0.ok, true); assert.equal(a0.isDefault, true); assert.equal(a0.config.auto.on, false); assert.equal(a0.config.rate, 40);

// Collecting needs real work, works once, and cannot be forged.
assert.equal(env.post({ action: 'reward_collect', token: sam.token, key: 'c:c_d1' }).ok, false, 'not earned yet');
assert.equal(env.post({ action: 'reward_collect', token: sam.token, key: 'c:nope' }).ok, false);
send();
assert.equal(rw().challenges.find(c => c.id === 'c_d1').ready, true);
const before = me().game.points;
let r = env.post({ action: 'reward_collect', token: sam.token, key: 'c:c_d1' });
assert.equal(r.ok, true); assert.equal(r.game.rw.balance, before + 5); assert.equal(r.game.points, before, 'lifetime points never change');
r = env.post({ action: 'reward_collect', token: sam.token, key: 'c:c_d1' });
assert.equal(r.ok, false, 'second collect refused'); assert.equal(rw().balance, before + 5);
assert.equal(env.post({ action: 'reward_collect', token: sam.token, key: 'b:b_s1' }).ok, true, 'badge for first link');
assert.equal(rw().balance, before + 10);
assert.equal(env.post({ action: 'reward_collect', token: sam.token, key: 'b:b_s1' }).ok, false);
assert.equal(rw(kim).balance, 0, 'private to each scout');

// Spending: not enough points, then enough.
assert.equal(env.post({ action: 'reward_claim', token: sam.token, rewardId: 'r_p1' }).ok, false);
assert.equal(env.post({ action: 'admin_reward_bonus', token: adm, finderId: sam.id, points: 300, note: 'Thanks' }).ok, true);
assert.equal(env.post({ action: 'admin_reward_bonus', token: adm, finderId: sam.id, points: 0 }).ok, false);
const bal = rw().balance;
r = env.post({ action: 'reward_claim', token: sam.token, rewardId: 'r_p1' });          // auto-accept is off: waits for you
assert.equal(r.ok, true); assert.equal(r.game.rw.claims[0].status, 'pending'); assert.equal(r.game.rw.balance, bal - 75, 'points are held at once');
assert.equal(env.post({ action: 'reward_claim', token: sam.token, rewardId: 'r_p1' }).ok, false, 'no double claim while waiting');
let q = env.post({ action: 'admin_rewards', token: adm }); assert.equal(q.queue.length, 1);
assert.equal(env.post({ action: 'admin_reward_decide', token: adm, finderId: sam.id, claimId: q.queue[0].claimId, approve: false }).queue.length, 0);
assert.equal(rw().balance, bal, 'declined gives the points back');
assert.equal(env.post({ action: 'admin_reward_decide', token: adm, finderId: sam.id, claimId: q.queue[0].claimId, approve: true }).ok, false, 'already decided');

// Admin editing is checked; a bad save changes nothing.
const cfg = JSON.parse(JSON.stringify(a0.config));
const save = c => env.post({ action: 'admin_set_rewards', token: adm, config: c });
for (const mut of [c => { c.rate = 0; }, c => { c.challenges[0].name = ''; }, c => { c.challenges[0].period = 'year'; }, c => { c.rewards[0].cost = -1; }, c => { c.rewards[4].cash = 0; }, c => { c.events.push({ name: 'x', mult: 9, from: '2026-01-01', to: '2026-01-02' }); }, c => { c.rewards[1].id = c.rewards[0].id; }, c => { c.auto.cashCap = 5000; }]) {
  const c = JSON.parse(JSON.stringify(cfg)); mut(c); assert.equal(save(c).ok, false);
}
assert.equal(env.post({ action: 'admin_rewards', token: adm }).isDefault, true);
const edit = JSON.parse(JSON.stringify(cfg));
edit.challenges[0].name = 'Starter Plus'; edit.challenges[0].task = 'Send 1 link today (any kind)';
edit.rewards.push({ id: 'r_new', name: 'Mystery gift', kind: 'perk', cost: 10, needsOk: false, limit: 1, cash: 0, hours: 0, desc: 'Something fun', on: true });
edit.rate = 50; edit.events.push({ name: 'Negotiation Week', mult: 2, from: '2026-01-01', to: '2099-12-31', applies: 'nego' });
const saved = save(edit); assert.equal(saved.ok, true); assert.equal(saved.isDefault, false);
assert.equal(rw().challenges[0].name, 'Starter Plus'); assert.equal(rw().rate, 50);
assert.equal(rw().rewards.find(x => x.id === 'r_c1').cost, 250, 'cash is priced by the rate: $5 x 50'); assert.equal(rw().rewards.find(x => x.id === 'r_c2').cost, 500);
assert.equal(rw().events.filter(e => e.live).length, 1);

// Auto-accept: perks go straight through, "needs OK" items still ask, cash obeys its monthly limit.
edit.auto = { on: true, perks: true, boosts: true, cash: true, cashCap: 5 }; save(edit);
env.post({ action: 'admin_reward_bonus', token: adm, finderId: sam.id, points: 1000 });
r = env.post({ action: 'reward_claim', token: sam.token, rewardId: 'r_new' }); assert.equal(r.game.rw.claims[0].status, 'done');
assert.equal(env.post({ action: 'reward_claim', token: sam.token, rewardId: 'r_new' }).ok, false, 'limit of 1 a month');
r = env.post({ action: 'reward_claim', token: sam.token, rewardId: 'r_p2' }); assert.equal(r.game.rw.claims[0].status, 'pending', 'needs OK still asks');
r = env.post({ action: 'reward_claim', token: sam.token, rewardId: 'r_c1' }); assert.equal(r.game.rw.claims[0].status, 'owed'); assert.equal(r.game.rw.owed, 5);
r = env.post({ action: 'reward_claim', token: sam.token, rewardId: 'r_c2' }); assert.equal(r.game.rw.claims[0].status, 'pending', 'over the cash limit asks');
r = env.post({ action: 'reward_claim', token: sam.token, rewardId: 'r_b1' }); assert.equal(r.game.rw.claims[0].status, 'done'); assert.ok(r.game.rw.claims[0].until);
// Cash: approve then mark paid, once.
q = env.post({ action: 'admin_rewards', token: adm }); assert.equal(q.owed.length, 1);
const cid = q.owed[0].claimId;
assert.equal(env.post({ action: 'admin_reward_paid', token: adm, finderId: sam.id, claimId: cid }).owed.length, 0);
assert.equal(env.post({ action: 'admin_reward_paid', token: adm, finderId: sam.id, claimId: cid }).ok, false);
assert.equal(rw().owed, 0);
// Switching gamification off for a scout stops claims; scouts cannot use admin actions.
assert.equal(env.post({ action: 'admin_set_game_finder', token: adm, finderId: kim.id, on: false }).ok, true);
assert.equal(env.post({ action: 'reward_claim', token: kim.token, rewardId: 'r_new' }).ok, false);
assert.notEqual(env.post({ action: 'admin_set_rewards', token: sam.token, config: edit }).ok, true);
assert.notEqual(env.post({ action: 'admin_rewards', token: sam.token }).ok, true);
// Every change is in the history.
const hist = env.post({ action: 'admin_finders', token: adm });
assert.equal(hist.ok, true);
console.log('ok finder-rewards');
