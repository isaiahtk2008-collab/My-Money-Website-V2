// Run with: node tests/google-tasks-sync.test.mjs   Two-way Google Tasks sync against a fake sheet and a fake Tasks API.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const tabs = {}, props = {}; let triggers = [];
const sheet = () => { const cells = []; return { cells, getLastRow: () => cells.length, getMaxRows: () => 1000, insertRowsAfter() {}, setFrozenRows() {},
  getRange(r, c, nr = 1, nc = 1) { if (typeof r === 'string') return { setNumberFormat() {} }; return { setNumberFormat() {}, getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => (cells[r - 1 + i] || [])[c - 1 + j] ?? '')), setValues: v => v.forEach((row, i) => { cells[r - 1 + i] = cells[r - 1 + i] || []; row.forEach((x, j) => { cells[r - 1 + i][c - 1 + j] = x; }); }) }; } }; };
const ss = { getSheetByName: k => tabs[k] || null, insertSheet: k => (tabs[k] = sheet()), getNumSheets: () => 1 };
let n = 0, clock = Date.now() - 100000; const G = { lists: [{ id: 'L1', title: 'My Tasks' }], tasks: { L1: [] } };
const find = (l, id) => G.tasks[l].find(t => t.id === id);
const Tasks = {
  Tasklists: { list: () => ({ items: G.lists.map(l => ({ ...l })) }), insert: b => { const l = { id: 'L' + (++n + 1), title: b.title }; G.lists.push(l); G.tasks[l.id] = []; return { ...l }; }, patch: (b, id) => Object.assign(G.lists.find(l => l.id === id), b) },
  Tasks: { list: l => ({ items: G.tasks[l].map(t => ({ ...t })) }), insert: (b, l, o = {}) => { const t = { ...b, id: 'T' + (++n), parent: o.parent, updated: new Date(clock).toISOString() }; G.tasks[l].push(t); return { ...t }; },
    patch: (b, l, id) => Object.assign(find(l, id), b, { updated: new Date(clock).toISOString() }), remove: (l, id) => { find(l, id).deleted = true; }, move: (l, id, o) => { find(l, id).parent = o.parent; } }
};
const ev = { getId: () => 'e', addPopupReminder() {}, deleteEvent() {} }, cal = { createEvent: () => ev, createAllDayEvent: () => ev, getEventById: () => null };
const ctx = { console, Tasks, CalendarApp: { getCalendarsByName: () => [cal] }, Session: { getScriptTimeZone: () => 'America/Toronto' }, Utilities: { formatDate: () => '2026-12-03' },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k], setProperty: (k, v) => { props[k] = v; } }) },
  ScriptApp: { getProjectTriggers: () => triggers, deleteTrigger: t => { triggers = triggers.filter(x => x !== t); }, newTrigger: f => ({ timeBased: () => ({ everyMinutes: () => ({ create: () => triggers.push({ getHandlerFunction: () => f }) }) }) }) } };
vm.createContext(ctx); vm.runInContext(fs.readFileSync(new URL('../apps-script.gs', import.meta.url), 'utf8'), ctx);
let count = 0; const t = (name, fn) => { fn(); count++; console.log('ok -', name); };
const rec = id => ctx.plannerGet_(ss).records.find(r => r.id === id);
const run = () => { const r = ctx.plannerGoogle_(ss, 'sync'); assert.equal(r.ok, true); assert.equal(r.google.error, ''); return r.google; };
const save = (id, kind, data, del = false) => { const r = ctx.plannerSet_(ss, [{ id, kind, t: Math.max(Date.now(), (rec(id)?.t || 0) + 1), del, gid: rec(id)?.gid || '', data }]); assert.equal(r.applied.length, 1, JSON.stringify(r.skipped)); };
const task = o => ({ list: 'l_default', parent: '', title: 'Tires', notes: '', due: '', time: '', repeat: null, star: false, done: false, doneAt: 0, order: 1, alert: true, ...o });
const live = () => Object.entries(G.tasks).filter(([l]) => G.lists.find(x => x.id === l).title !== 'Deleted from My Money').flatMap(([, a]) => a).filter(x => !x.deleted);

t('off until switched on', () => { assert.equal(ctx.plannerGoogle_(ss, 'sync').google.on, false); assert.equal(tabs['MM GTasks'], undefined); });
G.tasks.L1.push({ id: 'gA', title: 'From phone', due: '2026-12-10T00:00:00.000Z', status: 'needsAction', updated: new Date(clock).toISOString() });
save('l_default', 'list', { name: 'My Tasks', order: 1, sort: 'my' });
save('t_web', 'task', task({ star: true, time: '16:30', due: '2026-12-05' }));
save('t_sub', 'task', task({ parent: 't_web', title: 'Call shop' }));
t('turning on copies both ways, matches lists by name and adds one timer', () => {
  const r = ctx.plannerGoogle_(ss, 'on'); assert.equal(r.google.error, ''); assert.equal(triggers.length, 1);
  assert.equal(G.lists.length, 1); assert.equal(live().length, 3);
  const web = live().find(x => x.title === 'Tires'); assert.equal(live().find(x => x.title === 'Call shop').parent, web.id);
  assert.equal(rec('g_gA').data.due, '2026-12-10'); assert.equal(rec('g_gA').data.list, 'l_default');
});
t('running again changes nothing and makes no duplicates', () => { const r = run(); assert.equal(r.toGoogle + r.fromGoogle, 0); assert.equal(live().length, 3); });
t('Google edits come over, and website-only fields stay', () => {
  Object.assign(live().find(x => x.title === 'Tires'), { title: 'Winter tires', status: 'completed', updated: new Date().toISOString() }); run();
  const d = rec('t_web').data; assert.equal(d.title, 'Winter tires'); assert.equal(d.done, true); assert.equal(d.star, true); assert.equal(d.time, '16:30');
});
t('website edits go to Google', () => { save('g_gA', 'task', { ...rec('g_gA').data, title: 'Renamed here', due: '' }); run(); const g = find('L1', 'gA'); assert.equal(g.title, 'Renamed here'); assert.equal(g.due, null); assert.equal(run().fromGoogle, 0); });
t('when both changed, the newer one wins', () => {
  save('g_gA', 'task', { ...rec('g_gA').data, title: 'Web older' }); Object.assign(find('L1', 'gA'), { title: 'Google newer', updated: new Date(Date.now() + 60000).toISOString() }); run();
  assert.equal(rec('g_gA').data.title, 'Google newer');
});
t('moving to a new list moves it in Google without duplicating', () => {
  save('l_biz', 'list', { name: 'Business', order: 2, sort: 'my' }); save('g_gA', 'task', { ...rec('g_gA').data, list: 'l_biz' }); run(); run();
  assert.equal(live().filter(x => x.title === 'Google newer').length, 1); assert.equal(live().length, 3); assert.equal(rec('g_gA').del, false);
});
t('website delete keeps a copy in Google', () => {
  save('g_gA', 'task', rec('g_gA').data, true); run(); run();
  assert.equal(live().length, 2); const bin = G.lists.find(l => l.title === 'Deleted from My Money'); assert.equal(G.tasks[bin.id].length, 1); assert.equal(rec('g_gA').del, true);
});
t('Google delete only marks the row, and a missing task is never treated as deleted', () => {
  live().find(x => x.title === 'Call shop').deleted = true; run(); assert.equal(rec('t_sub').del, true); assert.equal(rec('t_sub').data.title, 'Call shop');
  G.tasks.L1 = []; run(); assert.equal(rec('t_web').del, false);
});
t('deleting a list on the website bins its tasks and keeps the Google list', () => {
  save('l_x', 'list', { name: 'Temp', order: 3, sort: 'my' }); save('t_x', 'task', task({ list: 'l_x', title: 'x' })); run();
  save('t_x', 'task', rec('t_x').data, true); save('l_x', 'list', rec('l_x').data, true); ctx.plannerGoogle_(ss, 'sync');
  assert.equal(live().filter(x => x.title === 'x').length, 0); assert.ok(G.lists.some(l => l.title === 'Temp'));
});
t('a mass delete in Google is held back', () => {
  for (let i = 0; i < 30; i++) G.tasks.L1.push({ id: 'm' + i, title: 'm' + i, status: 'needsAction', updated: new Date().toISOString() });
  run(); G.tasks.L1.forEach(x => { x.deleted = true; });
  assert.match(ctx.plannerGoogle_(ss, 'sync').google.error, /deleted in Google at once/); assert.equal(rec('g_m3').del, false);
});
t('turning off removes the timer', () => { ctx.plannerGoogle_(ss, 'off'); assert.equal(triggers.length, 0); });
console.log(count, 'passed');
