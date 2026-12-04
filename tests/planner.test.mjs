// Run with: node tests/planner.test.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const load = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const mod = { exports: {} };
vm.runInNewContext(load('planner.js'), { module: mod });
const P = mod.exports;
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok -', name); };

t('repeat dates, including month ends', () => {
  assert.equal(P.nextDue('2026-12-31', { unit: 'day', every: 1 }), '2027-01-01');
  assert.equal(P.nextDue('2026-12-03', { unit: 'week', every: 2 }), '2026-12-17');
  assert.equal(P.nextDue('2027-01-31', { unit: 'month', every: 1 }, 31), '2027-02-28');
  assert.equal(P.nextDue('2027-02-28', { unit: 'month', every: 1 }, 31), '2027-03-31');
});
t('Takeout import keeps Google IDs, subtasks and completion', () => {
  const r = P.fromTakeout({ items: [{ id: 'L', title: 'Business', items: [{ id: 'a', title: 'A', position: '2', due: '2026-12-04T00:00:00.000Z' }, { id: 'b', title: 'B', parent: 'a', position: '1', status: 'completed', completed: '2026-12-01T10:00:00Z' }] }] }, 5);
  assert.equal(r.length, 3);
  const b = r.find(x => x.id === 'g_b'), a = r.find(x => x.id === 'g_a');
  assert.equal(b.data.parent, 'g_a'); assert.equal(b.data.done, true); assert.equal(a.data.due, '2026-12-04'); assert.equal(a.gid, 'a');
  assert.throws(() => P.fromTakeout({}, 1));
});

/* script side, with a fake sheet and calendar */
const tabs = {}, events = new Map(); let ev = 0, calBroken = false;
const sheet = () => { const cells = []; return { cells, getLastRow: () => cells.length, getMaxRows: () => 1000, insertRowsAfter() {}, setFrozenRows() {},
  getRange(r, c, nr = 1, nc = 1) { if (typeof r === 'string') return { setNumberFormat() {} }; return { setNumberFormat() {}, getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => (cells[r - 1 + i] || [])[c - 1 + j] ?? '')), setValues: v => v.forEach((row, i) => { cells[r - 1 + i] = cells[r - 1 + i] || []; row.forEach((x, j) => { cells[r - 1 + i][c - 1 + j] = x; }); }) }; } }; };
const ss = { getSheetByName: k => tabs[k] || null, insertSheet: k => (tabs[k] = sheet()), getNumSheets: () => 1 };
const mk = title => { if (calBroken) throw new Error('no permission'); const id = 'e' + (++ev); const e = { title, reminders: [], getId: () => id, addPopupReminder: m => e.reminders.push(m), deleteEvent: () => events.delete(id) }; events.set(id, e); return e; };
const cal = { createEvent: mk, createAllDayEvent: mk, getEventById: id => events.get(id) || null };
const ctx = { console, PropertiesService: { getScriptProperties: () => ({ getProperty: () => null }) }, CalendarApp: { getCalendarsByName: () => [cal], createCalendar: () => cal }, Session: { getScriptTimeZone: () => 'America/Toronto' }, Utilities: { formatDate: () => '2026-12-03' } };
vm.createContext(ctx); vm.runInContext(load('apps-script.gs'), ctx);
const now = Date.now();
const task = (t, over) => ({ id: 't_one', kind: 'task', t, del: false, gid: '', data: Object.assign({ title: '=HACK()', due: '2026-12-04', time: '16:30', done: false, alert: true }, over) });
t('reading never creates the tab', () => { assert.equal(ctx.plannerGet_(ss).records.length, 0); assert.equal(Object.keys(tabs).length, 0); });
t('a save creates only MM Planner, one event, and no formulas', () => {
  const r = ctx.plannerSet_(ss, [task(now)]);
  assert.deepEqual(Object.keys(tabs), ['MM Planner']); assert.equal(r.records.length, 1); assert.equal(events.size, 1);
  assert.equal(tabs['MM Planner'].cells[1][6], "'=HACK()");
});
t('older change is ignored; same event is not remade', () => {
  assert.equal(ctx.plannerSet_(ss, [task(now - 5, { title: 'old' })]).skipped[0].reason, 'older');
  ctx.plannerSet_(ss, [task(now + 1, { notes: 'x' })]); assert.equal(ev, 1);
});
t('new time replaces the event; completing removes it', () => {
  ctx.plannerSet_(ss, [task(now + 2, { time: '17:00' })]); assert.equal(events.size, 1); assert.equal(ev, 2);
  ctx.plannerSet_(ss, [task(now + 3, { done: true })]); assert.equal(events.size, 0);
});
t('past dates get no event, and a calendar failure still saves', () => {
  ctx.plannerSet_(ss, [task(now + 4, { due: '2026-01-01' })]); assert.equal(events.size, 0);
  calBroken = true; const r = ctx.plannerSet_(ss, [task(now + 5)]);
  assert.match(r.calendar.error, /no permission/); assert.equal(r.applied.length, 1);
});
t('a foreign tab with the same name is left alone', () => { tabs['MM Planner'].cells[0][0] = 'Mine'; assert.equal(ctx.plannerSet_(ss, [task(now + 9)]).ok, false); });
console.log(n, 'passed');
