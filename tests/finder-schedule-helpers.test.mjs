// Run with: node tests/finder-schedule-helpers.test.mjs
// The admin Schedule screen's helpers that never touch the page: Add many parsing, open-time estimate, hours rules, plain-sentence rules.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../finder-portal/finder-app.js', import.meta.url), 'utf8');
const a = src.indexOf('const SC_DOW'), b = src.indexOf('/* ---------- schedule screen (admin)');
assert.ok(a >= 0 && b > a, 'could not find the schedule helpers');
const H = new Function(src.slice(a, b) + '\nreturn { scParseLines, scSlots, scHours, scBusy, scDescRule, scT12, scMin, scHm, scKey };')();
let passed = 0; const ok = (name, fn) => { fn(); passed++; console.log('ok -', name); };
const TODAY = '2026-12-20';   // a Sunday
const WORK = { id: 'r1', kind: 'weekly', days: '1,2,3,4,5', start: '07:00', end: '15:00', open: '11:00-12:00', label: 'Work' };
const one = (text, rules = []) => { const r = H.scParseLines(text, rules, TODAY); assert.equal(r.length, 1, text); return r[0]; };

ok('a date, a time range and a label', () => {
  const r = one('Dec 29 5pm-9pm gym');
  assert.equal(r.status, 'ready'); assert.deepEqual(r.rules, [{ kind: 'block', date: '2026-12-29', start: '17:00', end: '21:00', label: 'Gym' }]);
  assert.match(r.desc, /Tue, Dec 29 · 5:00 PM to 9:00 PM · Gym/);
});
ok('all day, with and without a label; keywords', () => {
  assert.deepEqual(one('Dec 28 all day family trip').rules[0], { kind: 'block', date: '2026-12-28', start: '', end: '', label: 'Family trip' });
  assert.equal(one('Dec 28').rules[0].start, '', 'no time means all day');
  assert.deepEqual([one('Jan 2 morning').rules[0].start, one('Jan 2 morning').rules[0].end], ['07:00', '12:00']);
  assert.deepEqual([one('Jan 3 lunch dentist').rules[0].start, one('Jan 3 lunch dentist').rules[0].end, one('Jan 3 lunch dentist').rules[0].label], ['11:00', '12:00', 'Dentist']);
});
ok('a range of dates becomes one block per day; January means next year', () => {
  const r = one('Dec 28-30 all day');
  assert.deepEqual(r.rules.map(x => x.date), ['2026-12-28', '2026-12-29', '2026-12-30']);
  assert.equal(one('Jan 3 5-9pm').rules[0].date, '2027-01-03');
  assert.equal(one('Dec 30-Jan 2 all day').rules.length, 4);
  assert.equal(one('Dec 1-30 all day').status, 'skip', 'too many days in one line');
});
ok('weekly lines: days, ranges, free windows', () => {
  let r = one('every Tue 6-9pm gym'); assert.deepEqual(r.rules[0], { kind: 'weekly', days: [2], start: '18:00', end: '21:00', open: '', label: 'Gym' });
  r = one('every Mon, Wed 6-9pm'); assert.deepEqual(r.rules[0].days, [1, 3]);
  r = one('every Mon-Fri 7am-3pm work free 11-12'); assert.deepEqual([r.rules[0].days, r.rules[0].start, r.rules[0].end, r.rules[0].open, r.rules[0].label], [[1, 2, 3, 4, 5], '07:00', '15:00', '11:00-12:00', 'Work']);
  r = one('every weekend 9am-1pm'); assert.equal(r.status, 'skip'); r = one('every weekends 9am-1pm'); assert.deepEqual(r.rules[0].days, [0, 6]);
  assert.equal(one('every Tue').status, 'skip'); assert.equal(one('every 6-9pm').status, 'skip');
});
ok('no AM or PM is read as a guess and marked Check; times with AM or PM are Ready', () => {
  const r = one('Dec 29 10-2'); assert.equal(r.status, 'check'); assert.deepEqual([r.rules[0].start, r.rules[0].end], ['10:00', '14:00']);
  assert.equal(one('Dec 29 10am-2pm').status, 'ready'); assert.equal(one('Dec 29 17:00-21:00').status, 'ready', '24-hour times are clear'); assert.deepEqual([one('Dec 29 17:00-21:00').rules[0].start, one('Dec 29 17:00-21:00').rules[0].end], ['17:00', '21:00']);
});
ok('lines that cannot be added say why', () => {
  assert.match(one('Dec 1 all day').why, /passed/); assert.match(one('Feb 31 all day').why, /does not exist/);
  assert.match(one('hello there').why, /Start with a date/); assert.match(one('Dec 29 8pm-').why, /Could not read the time/);
  assert.equal(one('Dec 29 9pm-8pm').status, 'skip');
  const dup = one('Dec 29 5pm-9pm', [{ kind: 'block', date: '2026-12-29', start: '17:00', end: '21:00' }]); assert.equal(dup.status, 'skip'); assert.match(dup.why, /Already/);
  const two = H.scParseLines('Dec 29 5pm-9pm\nDec 29 5pm-9pm', [], TODAY); assert.deepEqual(two.map(x => x.status), ['ready', 'skip'], 'a repeated line in the same paste');
});
ok('blank lines are ignored and no more than 40 lines are accepted', () => {
  assert.equal(H.scParseLines('\n  \n', [], TODAY).length, 0);
  const many = Array.from({ length: 45 }, (_, i) => 'Jan ' + (i % 28 + 1) + ' ' + (i % 5 + 1) + 'pm-' + (i % 5 + 6) + 'pm').join('\n');
  const rows = H.scParseLines(many, [], TODAY); assert.equal(rows.filter(r => /Only 40/.test(r.why)).length, 5);
});
ok('hours: nights are closed unless night meetups are on', () => {
  assert.deepEqual(H.scHours({ day_start: '07:00', day_end: '22:00', night_meetups: 'no' }), [420, 1290]);
  assert.deepEqual(H.scHours({ day_start: '05:00', day_end: '23:30' }), [420, 1290]);
  assert.deepEqual(H.scHours({ day_start: '06:00', day_end: '22:30', night_meetups: 'yes' }), [360, 1350]);
});
ok('open-time estimate: work blocks the day except lunch; weekends free; blocked day empty; booked meetup removes its time', () => {
  const set = { day_start: '07:00', day_end: '22:00', night_meetups: 'no', pickup_minutes: '15', buffer_minutes: '30', min_notice_hours: '3', lookahead_days: '14' };
  const ctx = { rules: [WORK], meetups: [], set, now: { date: TODAY, min: 947 }, drive: 8 };
  const mon = H.scSlots('2026-12-21', ctx);
  assert.ok(mon.includes(11 * 60 + 15) && mon.includes(11 * 60 + 30), 'lunch fits');
  assert.equal(mon.includes(10 * 60), false); assert.ok(mon.includes(15 * 60 + 15)); assert.equal(mon.includes(21 * 60 + 30), false); assert.ok(mon.includes(21 * 60 + 15));
  assert.ok(H.scSlots('2026-12-26', ctx).includes(7 * 60 + 15) && H.scSlots('2026-12-26', ctx).includes(12 * 60), 'weekend is free all day');
  assert.equal(H.scSlots('2026-12-20', ctx).some(m => m < 947 + 180), false, 'today respects the notice');
  const blocked = Object.assign({}, ctx, { rules: [WORK, { kind: 'block', date: '2026-12-26', start: '', end: '' }] }); assert.equal(H.scSlots('2026-12-26', blocked).length, 0);
  const bk = Object.assign({}, ctx, { meetups: [{ at: '2026-12-26 12:00', travel: '8', status: 'Accepted' }] }); const sat = H.scSlots('2026-12-26', bk);
  assert.equal(sat.includes(12 * 60), false); assert.equal(sat.includes(11 * 60), false); assert.ok(sat.includes(10 * 60));
  assert.equal(H.scSlots('2026-12-19', ctx).length, 0, 'past dates have nothing open');
});
ok('rules read as plain sentences', () => {
  assert.equal(H.scDescRule(WORK), 'Mon to Fri · Work · busy 7:00 AM to 3:00 PM, free 11:00 AM to 12:00 PM');
  assert.equal(H.scDescRule({ kind: 'block', date: '2026-12-24', start: '', end: '', label: 'Christmas Eve' }), 'Thu, Dec 24 · all day · Christmas Eve');
  assert.equal(H.scDescRule({ kind: 'block', date: '2026-12-29', start: '17:00', end: '21:00', label: '' }), 'Tue, Dec 29 · 5:00 PM to 9:00 PM');
  assert.equal(H.scT12(0), '12:00 AM'); assert.equal(H.scT12(720), '12:00 PM');
});
console.log('\n' + passed + ' tests passed');
