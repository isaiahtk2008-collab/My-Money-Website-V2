// Run with: node tests/finder-goals.test.mjs
// Money goals, milestones, payday card, weekly streak and challenge, level names.
import assert from 'node:assert/strict';
import { makeEnv } from './helpers/finder-mock.mjs';
const env = makeEnv(); env.cache.on = true;
env.ctx.setAdminPassword('correct-horse-battery');
const adm = env.post({ action: 'admin_login', password: 'correct-horse-battery' }).token;
const join = name => { const a = env.post({ action: 'admin_add_finder', token: adm, name }); return Object.assign({ id: a.finderId }, env.post({ action: 'activate', finderId: a.finderId, inviteCode: a.inviteCode, password: 'my-own-password-1', consent: true, consentNote: 'ok' })); };
const sam = join('Sam'), kim = join('Kim');
const mine = (who = sam) => env.post({ action: 'my_payouts', token: who.token });
const goal = body => env.post(Object.assign({ action: 'set_goal', token: sam.token }, body));
let n = 2000000;
const earn = () => {
  const before = env.post({ action: 'my_finds', token: sam.token }).finds.map(f => f['Find ID']);
  assert.equal(env.post({ action: 'submit', token: sam.token, url: 'https://www.kijiji.ca/v-phone/x/' + ++n, listingType: 'sent', deviceType: 'Phone', noPrice: true, dealbreakersConfirmed: true, sendId: 'g' + n }).ok, true);
  const id = env.post({ action: 'my_finds', token: sam.token }).finds.map(f => f['Find ID']).find(x => !before.includes(x));
  env.post({ action: 'admin_set_status', token: adm, findId: id, status: 'Accepted' });
  assert.equal(env.post({ action: 'admin_pay_accepted', token: adm, findId: id }).ok, true);
  return id;
};

assert.equal(mine().game.goal, null); assert.equal(mine().game.payday, null); assert.equal(mine().game.streak.weeks, 0);
assert.equal(env.post({ action: 'set_goal', name: 'x', amount: 50 }).error, 'auth');
for (const bad of [{ name: '', amount: 50 }, { name: 'a', amount: 5 }, { name: 'a', amount: 10.5 }, { name: 'a', amount: 50, extra: [50] }, { name: 'a', amount: 50, extra: [1, 2, 3, 4, 5, 6, 7] }]) assert.equal(goal(bad).ok, false, JSON.stringify(bad));

const first = earn();                                   // money made BEFORE the goal does not count toward it
let g = goal({ name: 'Headphones', amount: 40, extra: [15] }).game.goal;
assert.equal(g.progress, 0); assert.deepEqual(g.stones, [10, 15, 20, 30, 40]);
earn();
g = mine().game.goal; assert.equal(g.progress, 10); assert.equal(g.seen, 0);
assert.equal(env.post({ action: 'game_seen', token: sam.token, stone: 10 }).ok, true);
assert.equal(mine().game.goal.seen, 10);
assert.equal(goal({ name: 'Better headphones', amount: 80 }).game.goal.progress, 10, 'editing keeps progress');
assert.equal(goal({ name: 'Shoes', amount: 80, fresh: true }).game.goal.progress, 0, 'a new goal starts at zero');
assert.equal(mine(kim).game.goal, null, 'goals are private');
assert.equal(goal({ clear: true }).game.goal, null);

// Payday: only after money is sent, once.
assert.equal(mine().game.payday, null);
assert.equal(env.post({ action: 'admin_mark_paid', token: adm, findIds: [first] }).marked, 1);
const d = mine().game.payday; assert.equal(d.amount, 10); assert.equal(d.count, 1);
env.post({ action: 'game_seen', token: sam.token, payday: d.at });
assert.equal(mine().game.payday, null);

// Streak and challenge
let game = mine().game;
assert.deepEqual(game.streak, { weeks: 1, sentThisWeek: true });
assert.ok(game.challenge.target >= 1 && game.challenge.done <= game.challenge.target);
const set = body => env.post(Object.assign({ action: 'admin_set_game', token: adm }, body));
assert.equal(env.post({ action: 'admin_set_game', token: sam.token, challenge: { id: 'auto' } }).ok, false, 'finders cannot change it');
assert.equal(set({ challenge: { id: 'custom', text: '', target: 3 } }).ok, false);
assert.equal(set({ challenge: { id: 'custom', text: 'Send 4 phones', target: 4 } }).ok, true);
assert.deepEqual(mine().game.challenge, { text: 'Send 4 phones', target: 4, done: 2 });
assert.equal(set({ challenge: { id: 'auto' } }).game.challenge.manual, false);

// Levels
assert.equal(mine().level.name, 'Rookie');
const lv = [['New', 0], ['Spotter', 1], ['Hunter', 3], ['Ace', 9]].map(([name, min]) => ({ name, min }));
assert.equal(set({ levels: lv.map(x => ({ ...x, min: 0 })) }).ok, false);
assert.equal(set({ levels: lv }).ok, true);
assert.equal(env.post({ action: 'admin_settings', token: adm }).game.levels[2].name, 'Hunter');
assert.equal(mine().level.name, 'New');

// The pure date helpers: Monday weeks, and last week's lead keeps the streak alive.
const at = day => ({ 'Submitted At': day + 'T16:00:00Z' });
assert.equal(env.ctx.mondayOf_('2026-12-20'), '2026-12-14');
assert.equal(env.ctx.streakFor_([at('2026-12-02'), at('2026-12-09')], '2026-12-14').weeks, 2);
assert.equal(env.ctx.streakFor_([at('2026-12-02')], '2026-12-14').weeks, 0);
console.log('ok - goals, milestones, payday, streak, challenge and level names');
