/* Journal and Tasks screen. Loaded on demand by index.html. Data is kept on this device and mirrored to the
   "MM Planner" sheet tab through the signed-in script. Newest change per item wins. */
(function (root) {
'use strict';
const KEY = 'mm.planner';

/* ---------- pure helpers (tested in tests/planner.test.mjs) ---------- */
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = s => { const p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
// Next date of a repeating task. `day` is the original day of month, so 31 Jan -> 28 Feb -> 31 Mar.
function nextDue(due, rep, day) {
  const d = parse(due), n = Math.max(1, Math.floor(rep.every) || 1);
  if (rep.unit === 'day') d.setDate(d.getDate() + n);
  else if (rep.unit === 'week') d.setDate(d.getDate() + 7 * n);
  else {
    const m = d.getMonth() + (rep.unit === 'year' ? 12 * n : n), y = d.getFullYear();
    const last = new Date(y, m + 1, 0).getDate();
    return iso(new Date(y, m, Math.min(day || d.getDate(), last)));
  }
  return iso(d);
}
// Google Takeout "Tasks.json" -> records. Google's own IDs are kept so a later sync can match them.
function fromTakeout(json, now) {
  if (!json || !Array.isArray(json.items)) throw new Error('This is not a Google Tasks export file.');
  const out = [], safe = s => String(s || '').replace(/[^\w-]/g, '').slice(0, 100);
  json.items.forEach((l, li) => {
    if (!safe(l.id)) return;
    const lid = 'g_' + safe(l.id);
    out.push({ id: lid, kind: 'list', t: now, del: false, gid: safe(l.id), data: { name: String(l.title || 'Untitled list'), order: li + 1, sort: 'my' } });
    const items = (l.items || []).filter(x => safe(x.id) && !x.deleted);
    const ids = new Set(items.map(x => x.id));
    items.slice().sort((a, b) => String(a.position || '').localeCompare(String(b.position || ''))).forEach((x, i) => {
      const done = x.status === 'completed';
      out.push({ id: 'g_' + safe(x.id), kind: 'task', t: now, del: false, gid: safe(x.id), data: {
        list: lid, parent: x.parent && ids.has(x.parent) ? 'g_' + safe(x.parent) : '', title: String(x.title || ''), notes: String(x.notes || ''),
        due: x.due ? String(x.due).slice(0, 10) : '', time: '', repeat: null, star: !!x.starred, starAt: x.starred ? now : 0,
        done: done, doneAt: done ? (Date.parse(x.completed || x.updated) || now) : 0, order: i + 1, alert: true } });
    });
  });
  return out;
}
function sortTasks(arr, mode) {
  const by = {
    my: (a, b) => a.data.order - b.data.order,
    date: (a, b) => ((a.data.due || '9999') + (a.data.time || '99')).localeCompare((b.data.due || '9999') + (b.data.time || '99')) || a.data.order - b.data.order,
    star: (a, b) => (b.data.star ? b.data.starAt || 1 : 0) - (a.data.star ? a.data.starAt || 1 : 0) || a.data.order - b.data.order,
    title: (a, b) => a.data.title.localeCompare(b.data.title)
  };
  return arr.slice().sort(by[mode] || by.my);
}
function milestones(D) {
  const out = [];
  if (!D) return out;
  const cross = (series, steps, make) => { let i = 0; series.forEach(p => { while (i < steps.length && p.v >= steps[i]) { out.push(make(p, steps[i])); i++; } }); };
  const sold = (D.items || []).filter(x => x.sold && x.sellDate).sort((a, b) => a.sellDate - b.sellDate);
  let n = 0, sum = 0;
  const run = sold.map(x => ({ date: x.sellDate, n: ++n, v: (sum += x.profit || 0) }));
  cross(run, [1000, 2500, 5000, 10000, 15000, 20000, 30000, 50000], (p, s) => ({ date: iso(p.date), title: 'Total flip profit passed $' + s.toLocaleString('en-CA') }));
  cross(run.map(p => ({ date: p.date, v: p.n })), [1, 10, 25, 50, 100, 150, 200, 300, 500], (p, s) => ({ date: iso(p.date), title: s === 1 ? 'First device sold' : s + ' devices sold' }));
  const names = [...new Set((D.investments || []).map(v => v.portfolio))];
  names.forEach(nm => cross(D.investments.filter(v => v.portfolio === nm && v.value != null).map(v => ({ date: v.date, v: v.value })), [250, 500, 1000, 2500, 5000, 10000, 25000],
    (p, s) => ({ date: iso(p.date), title: nm + ' passed $' + s.toLocaleString('en-CA') })));
  return out;
}
const pure = { nextDue, fromTakeout, sortTasks, milestones };
if (typeof module !== 'undefined' && module.exports) { module.exports = pure; return; }

/* ---------- store ---------- */
let db = { recs: {}, dirty: {} };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.recs) db = s; } catch (_) {}
const ui = Object.assign({ view: 'tasks', side: 'all', hidden: {}, closed: {}, jf: 'all' }, (() => { try { return JSON.parse(localStorage.getItem(KEY + '.ui')) || {}; } catch (_) { return {}; } })());
let google = null, gLast = 0, gForce = false;
// The switch shows where you last left it straight away; the script's answer (shared by all your devices) then confirms it.
const gOn = () => !!(google ? google.on : ui.gon);
function setGoogle(g) { google = g || null; if (google) { ui.gon = !!google.on; save(); } }
let el = null, status = '', busy = false, again = false, timer = 0, edit = null, undo = null;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); localStorage.setItem(KEY + '.ui', JSON.stringify(ui)); } catch (_) { status = 'This device is out of storage space.'; } };
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const all = k => Object.values(db.recs).filter(r => r.kind === k && !r.del);
function put(rec) { rec.t = Math.max(Date.now(), (rec.t || 0) + 1); db.recs[rec.id] = rec; db.dirty[rec.id] = 1; save(); clearTimeout(timer); timer = setTimeout(sync, 900); }
function change(ids, fn) {
  const before = ids.map(i => JSON.parse(JSON.stringify(db.recs[i])));
  ids.forEach(i => { const r = db.recs[i]; fn(r); put(r); });
  return before;
}
const lists = () => all('list').sort((a, b) => a.data.order - b.data.order);
const tasksIn = l => all('task').filter(t => t.data.list === l);
const kids = id => all('task').filter(t => t.data.parent === id).sort((a, b) => a.data.order - b.data.order);
const endOrder = (l, top) => { const o = tasksIn(l).map(t => t.data.order); return top ? Math.min(1, ...o) - 1 : Math.max(0, ...o) + 1; };

/* ---------- sync ---------- */
const demo = () => !!root.mmGuest || (typeof root.mmIsDemoGuest === 'function' && root.mmIsDemoGuest());
function creds() { try { return { url: LS.get('lgUrl'), secret: LS.get('lgSecret') }; } catch (_) { return {}; } }
async function call(c, body) {
  const r = await fetch(c.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ secret: c.secret }, body)), redirect: 'follow' });
  const j = await r.json();
  if (!j.ok || j.planner !== 1) throw new Error(j.error === 'auth' ? 'auth' : /tab not allowed/.test(j.error || '') ? 'old' : j.error || 'old');
  return j;
}
function merge(records) {
  (records || []).forEach(r => { const mine = db.recs[r.id]; if (!mine || r.t >= mine.t) { db.recs[r.id] = r; delete db.dirty[r.id]; } });
}
async function sync() {
  const c = creds();
  if (demo() || !c.url || !c.secret) { status = 'Saved on this device only. Sign in and connect your sheet to sync.'; return paint(); }
  if (busy) { again = true; return; }
  busy = true;
  try {
    const first = await call(c, { action: 'planner_get' });
    merge(first.records);
    setGoogle(first.google);
    let calErr = '', sent = 0;
    for (let n = 0; n < 200; n++) {
      const items = Object.keys(db.dirty).slice(0, 50).map(i => db.recs[i]).filter(Boolean);
      if (!items.length) break;
      status = 'Saving ' + Object.keys(db.dirty).length + ' changes...'; paint();
      const j = await call(c, { action: 'planner_set', items });
      sent += items.length;
      if (j.calendar && j.calendar.error) calErr = j.calendar.error;
      const bad = (j.skipped || []).filter(s => s.reason !== 'older');
      items.forEach(it => { if (db.recs[it.id].t === it.t && !bad.some(s => s.id === it.id)) delete db.dirty[it.id]; });
      merge(j.records);
      if (bad.length) throw new Error(bad.length + ' items were refused (' + bad[0].reason + ')');
    }
    status = calErr ? 'Saved, but Calendar reminders failed: ' + calErr : 'Synced with your sheet';
    // Google Tasks: after your own changes, when you press sync, or once a minute at most.
    if (google && google.on && (sent || gForce || Date.now() - gLast > 60000)) {
      status = 'Syncing with Google Tasks...'; paint();
      try {
        const g = await call(c, { action: 'planner_google', mode: 'sync' });
        merge(g.records); gLast = Date.now();
        const s = g.google || {};
        status = s.error ? 'Google Tasks: ' + s.error : s.more ? 'Google Tasks: more to copy, press ⟳ again' : 'Synced with your sheet and Google Tasks';
      } catch (e) { status = 'Saved to your sheet. Google Tasks failed: ' + (e.message || ''); }
    }
    gForce = false;
  } catch (e) {
    status = e.message === 'old' ? 'Saved on this device. Update and redeploy your Apps Script to sync.'
      : e.message === 'auth' ? 'Saved on this device. Sign in again to sync.' : 'Saved on this device, will retry. ' + (e.message || '');
  }
  busy = false; save(); paint();
  if (again) { again = false; sync(); }
}

async function switchGoogle(on) {
  const c = creds();
  if (demo() || !c.url || !c.secret) { status = 'Sign in and connect your sheet first.'; return paint(); }
  if (busy) { status = 'Still syncing, try again in a moment.'; return paint(); }
  if (on && !confirm('Turn on two-way sync with Google Tasks? Your website tasks will be copied to Google, and your Google tasks to the website.')) return;
  busy = true; status = on ? 'Turning on Google Tasks sync...' : 'Turning off...'; paint();
  try {
    const g = await call(c, { action: 'planner_google', mode: on ? 'on' : 'off' });
    setGoogle(g.google); merge(g.records); gLast = Date.now();
    status = !google.on ? 'Google Tasks sync is off.' : google.error ? 'Google Tasks: ' + google.error : google.more ? 'Google Tasks: more to copy, press ⟳' : 'Google Tasks sync is on.';
  } catch (e) { status = e.message === 'old' ? 'Update and redeploy your Apps Script first.' : e.message; }
  busy = false; save(); paint();
  if (again) { again = false; sync(); }
}

/* ---------- actions ---------- */
// The starter list carries the oldest possible time, so anything already in the sheet (including its deletion) wins over it.
function ensureList() {
  if (lists().length) return;
  const old = db.recs.l_default;
  if (old) return put(Object.assign(old, { del: false }));
  db.recs.l_default = { id: 'l_default', kind: 'list', t: 1, del: false, gid: '', data: { name: 'My Tasks', order: 1, sort: 'my' } }; db.dirty.l_default = 1; save();
}
function addTask(list, title, parent) {
  const id = uid('t');
  put({ id, kind: 'task', del: false, gid: '', data: { list, parent: parent || '', title, notes: '', due: '', time: '', repeat: null, star: ui.side === 'star', starAt: ui.side === 'star' ? Date.now() : 0, done: false, doneAt: 0, order: endOrder(list, !parent), alert: true } });
  return id;
}
function toggleDone(id) {
  const t = db.recs[id], to = !t.data.done;
  const ids = [id, ...(to ? kids(id).filter(k => !k.data.done).map(k => k.id) : [])];
  if (!to && t.data.parent && db.recs[t.data.parent] && db.recs[t.data.parent].data.done) ids.push(t.data.parent);
  const before = change(ids, r => { r.data.done = to; r.data.doneAt = to ? Date.now() : 0; });
  let made = '';
  if (to && t.data.repeat && t.data.due) {
    const day = t.data.repeat.day || parse(t.data.due).getDate();
    const due = nextDue(t.data.due, t.data.repeat, day), nid = id.split('~')[0] + '~' + due;
    if (!db.recs[nid] || db.recs[nid].del) {
      made = nid;
      put({ id: nid, kind: 'task', t: db.recs[nid] ? db.recs[nid].t : 0, del: false, gid: '', data: Object.assign({}, t.data, { due, done: false, doneAt: 0, repeat: Object.assign({}, t.data.repeat, { day }) }) });
    }
  }
  if (to) offerUndo('Task completed', before, made);
}
function remove(ids, label) { offerUndo(label, change(ids, r => { r.del = true; }), ''); }
function offerUndo(label, before, made) {
  const u = undo = { label, run() { before.forEach(b => { b.t = db.recs[b.id].t; put(b); }); if (made) change([made], r => { r.del = true; }); } };
  setTimeout(() => { if (undo === u) { undo = null; paint(); } }, 6000);
}
// Drop `id` into `list`, before task `beforeId` (or at the end); `parent` makes it a subtask.
function move(id, list, beforeId, parent) {
  const t = db.recs[id];
  if (!t || id === beforeId || id === parent) return;
  if (parent && (kids(id).length || db.recs[parent].data.parent)) parent = '';
  const sib = tasksIn(list).filter(x => x.id !== id && x.data.parent === (parent || '')).sort((a, b) => a.data.order - b.data.order);
  let order = endOrder(list, false);
  const i = sib.findIndex(x => x.id === beforeId);
  if (i >= 0) order = i ? (sib[i - 1].data.order + sib[i].data.order) / 2 : sib[0].data.order - 1;
  const children = kids(id).map(k => k.id);
  change([id], r => { Object.assign(r.data, { list, parent: parent || '', order }); });
  if (children.length) change(children, r => { r.data.list = list; });
}

/* ---------- views ---------- */
const h = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const linkify = s => h(s).replace(/https?:\/\/[^\s<]+/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
const nice = (s, year) => parse(s).toLocaleDateString('en-CA', Object.assign({ weekday: 'short', month: 'short', day: 'numeric' }, year || parse(s).getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}));
function dueChip(t) {
  const d = t.data; if (!d.due) return '';
  const diff = Math.round((parse(d.due) - parse(iso(new Date()))) / 864e5);
  const now = new Date(), late = diff < 0 || (diff === 0 && d.time && d.time < pad(now.getHours()) + ':' + pad(now.getMinutes()));
  const word = diff === 0 ? 'Today' : diff === 1 ? 'Tomorrow' : diff === -1 ? 'Yesterday' : diff < -13 ? Math.round(-diff / 7) + ' weeks ago' : diff < 0 ? -diff + ' days ago' : nice(d.due);
  return `<span class="pl-chip${late && !d.done ? ' late' : diff === 0 ? ' today' : ''}">${word}${d.time ? ', ' + d.time : ''}${d.repeat ? ' ↻' : ''}</span>`;
}
function row(t, sub) {
  const d = t.data;
  return `<div class="pl-task${sub ? ' sub' : ''}${d.done ? ' done' : ''}" draggable="${!d.done}" data-id="${h(t.id)}">
    <button class="pl-check" data-p="done" aria-label="${d.done ? 'Mark not completed' : 'Mark completed'}">${d.done ? '✓' : ''}</button>
    <div class="pl-body" data-p="open" tabindex="0" role="button"><div class="pl-title">${h(d.title) || '<i>No title</i>'}</div>
      ${d.notes ? `<div class="pl-notes">${h(d.notes)}</div>` : ''}${d.done ? `<div class="pl-notes">Completed: ${nice(iso(new Date(d.doneAt)))}</div>` : dueChip(t)}</div>
    <button class="pl-star${d.star ? ' on' : ''}" data-p="star" aria-pressed="${!!d.star}" aria-label="Star">${d.star ? '★' : '☆'}</button></div>`;
}
function column(l) {
  const ts = l ? tasksIn(l.id) : all('task').filter(t => t.data.star && !t.data.done && db.recs[t.data.list] && !db.recs[t.data.list].del);
  const ids = new Set(ts.map(t => t.id)), mode = l ? l.data.sort : 'star';
  const open = sortTasks(ts.filter(t => !t.data.done && (!l || !t.data.parent || !ids.has(t.data.parent) || db.recs[t.data.parent].data.done)), mode);
  const done = l ? ts.filter(t => t.data.done).sort((a, b) => b.data.doneAt - a.data.doneAt) : [];
  const key = l ? l.id : 'star', shut = ui.closed[key] !== false, limit = ui['more' + key] || 50;
  return `<section class="pl-col card" data-list="${l ? h(l.id) : ''}">
    <header><h3>${l ? h(l.data.name) : 'Starred'}</h3>${l ? '<button class="pl-icon" data-p="menu" aria-label="List options">⋮</button>' : ''}</header>
    ${l && edit && edit.menu === l.id ? `<div class="pl-menu">
      <b>Sort by</b>${[['my', 'My order'], ['date', 'Date'], ['star', 'Starred recently'], ['title', 'Title']].map(s => `<button data-p="sort" data-v="${s[0]}">${l.data.sort === s[0] ? '✓ ' : ''}${s[1]}</button>`).join('')}
      <hr><button data-p="rename">Rename list</button><button data-p="dellist"${lists().length < 2 ? ' disabled' : ''}>Delete list</button><button data-p="print">Print list</button><button data-p="cleardone"${done.length ? '' : ' disabled'}>Delete all completed tasks</button></div>` : ''}
    ${l ? `<form class="pl-add"><input name="title" maxlength="1024" placeholder="＋ Add a task" aria-label="Add a task to ${h(l.data.name)}" autocomplete="off"></form>` : ''}
    <div class="pl-open">${open.map(t => row(t) + (l ? sortTasks(kids(t.id).filter(k => !k.data.done), mode).map(k => row(k, true)).join('') : '')).join('') || `<p class="pl-empty">${l ? 'No tasks yet' : 'No starred tasks'}</p>`}</div>
    ${done.length ? `<button class="pl-donehead" data-p="fold" data-k="${h(key)}">${shut ? '▸' : '▾'} Completed (${done.length})</button>${shut ? '' : done.slice(0, limit).map(t => row(t)).join('') + (done.length > limit ? `<button class="pl-donehead" data-p="more" data-k="${h(key)}">Show more</button>` : '')}` : ''}
  </section>`;
}
function editor() {
  if (edit && edit.note) return noteEditor();
  const t = edit && edit.task && db.recs[edit.task];
  if (!t || t.del) return '';
  const d = t.data, r = d.repeat || {};
  const sel = (v, c, label) => `<option value="${h(v)}"${v === c ? ' selected' : ''}>${h(label)}</option>`;
  return `<div class="pl-scrim" data-p="close"><form class="pl-edit card" data-form="task" role="dialog" aria-label="Edit task">
    <input name="title" maxlength="1024" value="${h(d.title)}" placeholder="Title" aria-label="Title">
    <textarea name="notes" maxlength="8192" rows="4" placeholder="Details" aria-label="Details">${h(d.notes)}</textarea>
    ${/https?:\/\//.test(d.notes) ? `<div class="pl-notes pl-links">${linkify(d.notes)}</div>` : ''}
    <div class="pl-two"><label>Date<input type="date" name="due" value="${h(d.due)}"></label><label>Time (optional)<input type="time" name="time" value="${h(d.time)}"></label></div>
    <div class="pl-two"><label>Repeat every (optional)<input type="number" name="every" min="1" max="999" value="${r.unit ? r.every : 1}"></label><label>Unit<select name="unit">${sel('', r.unit || '', 'Does not repeat')}${['day', 'week', 'month', 'year'].map(u => sel(u, r.unit, u + '(s)')).join('')}</select></label></div>
    <label>List<select name="list">${lists().map(l => sel(l.id, d.list, l.data.name)).join('')}</select></label>
    <label class="pl-inline"><input type="checkbox" name="alert"${d.alert !== false ? ' checked' : ''}> Calendar reminder</label>
    ${d.parent ? '<button type="button" data-p="outdent">Move out of subtasks</button>' : `<div class="pl-subadd"><input name="subtitle" maxlength="1024" placeholder="Add a subtask (optional)" aria-label="Subtask"><button type="button" data-p="addsub">Add</button></div>`}
    ${!d.parent && !kids(t.id).length ? indentTarget(t) : ''}
    <div class="pl-subadd"><button type="button" data-p="shift" data-v="-1">↑ Move up</button><button type="button" data-p="shift" data-v="1">↓ Move down</button></div>
    <div class="pl-actions"><button type="button" class="pl-danger" data-p="del">Delete</button><span></span><button type="button" data-p="close">Cancel</button><button class="pl-primary">Save</button></div></form></div>`;
}
function indentTarget(t) {
  const above = sortTasks(tasksIn(t.data.list).filter(x => !x.data.done && !x.data.parent), 'my');
  const i = above.findIndex(x => x.id === t.id);
  return i > 0 ? `<button type="button" data-p="indent" data-v="${h(above[i - 1].id)}">Make a subtask of “${h(above[i - 1].data.title.slice(0, 40))}”</button>` : '';
}
const TYPES = { note: 'Note', milestone: 'Milestone', checkin: 'Progress check' };
function noteEditor() {
  const n = db.recs[edit.note], d = n ? n.data : { type: 'note', date: iso(new Date()), title: '', text: '' };
  return `<div class="pl-scrim" data-p="close"><form class="pl-edit card" data-form="note" role="dialog" aria-label="Journal entry">
    <div class="pl-two"><label>Type<select name="type">${Object.keys(TYPES).map(k => `<option value="${k}"${k === d.type ? ' selected' : ''}>${TYPES[k]}</option>`).join('')}</select></label><label>Date<input type="date" name="date" required value="${h(d.date)}"></label></div>
    <input name="title" maxlength="200" required value="${h(d.title)}" placeholder="Title" aria-label="Title">
    <textarea name="text" maxlength="20000" rows="8" placeholder="What happened? (optional)" aria-label="Entry">${h(d.text)}</textarea>
    <div class="pl-actions">${n ? '<button type="button" class="pl-danger" data-p="delnote">Delete</button>' : '<i></i>'}<span></span><button type="button" data-p="close">Cancel</button><button class="pl-primary">Save</button></div></form></div>`;
}
function journal() {
  const D = typeof store !== 'undefined' ? store.D : null;
  const mine = all('note').map(n => ({ id: n.id, type: n.data.type, date: n.data.date, title: n.data.title, text: n.data.text }));
  const inv = ((D && D.investments) || []).filter(v => v.notes).map(v => ({ type: 'invest', date: iso(v.date), title: v.portfolio + (v.value != null ? ' · $' + v.value.toLocaleString('en-CA', { minimumFractionDigits: 2 }) : ''), text: v.notes }));
  const auto = milestones(D).map(m => ({ type: 'auto', date: m.date, title: m.title, text: '' }));
  const f = ui.jf;
  const items = [...mine, ...inv, ...auto].filter(e => f === 'all' || (f === 'mine' ? e.id : f === 'milestone' ? e.type === 'milestone' || e.type === 'auto' : e.type === f)).sort((a, b) => b.date.localeCompare(a.date));
  const color = { note: 'var(--accent)', milestone: '#e8a33d', checkin: '#3fbf8f', invest: '#9b7fe6', auto: '#e8a33d' };
  const label = { note: 'Note', milestone: 'Milestone', checkin: 'Progress check', invest: 'Investment note', auto: 'Auto milestone' };
  const limit = ui.jmore || 60;
  return `<div class="pl-bar">${[['all', 'All'], ['mine', 'My entries'], ['milestone', 'Milestones'], ['checkin', 'Progress checks'], ['invest', 'Investment notes']].map(x => `<button class="chip-b" data-p="jf" data-v="${x[0]}" aria-pressed="${f === x[0]}">${x[1]}</button>`).join('')}<span></span><button class="pl-primary" data-p="newnote">＋ New entry</button></div>
    <section class="card pl-journal"><h3>Journal</h3><div class="tl">${items.slice(0, limit).map(e => `<div class="e${e.type === 'milestone' ? ' pl-big' : ''}"><time>${nice(e.date, false)}</time><i style="background:${color[e.type] || color.note}"></i>
      <div${e.id ? ` data-p="note" data-id="${h(e.id)}" tabindex="0" role="button"` : ''}><p><b>${h(e.title)}</b> <span class="pl-tag">${label[e.type] || 'Note'}</span></p>${e.text ? `<small>${h(e.text)}</small>` : ''}</div></div>`).join('') || '<p class="pl-empty">Nothing here yet. Add your first entry.</p>'}</div>
    ${items.length > limit ? '<button class="pl-donehead" data-p="jmore">Show older</button>' : ''}</section>`;
}
function tasksView() {
  const ls = lists();
  if (ui.side !== 'all' && ui.side !== 'star' && !ls.some(l => l.id === ui.side)) ui.side = 'all';
  const cols = ui.side === 'star' ? [column(null)] : ls.filter(l => ui.side === 'all' ? !ui.hidden[l.id] : l.id === ui.side).map(column);
  const nav = (v, label) => `<button class="pl-nav" data-p="side" data-v="${v}" aria-pressed="${ui.side === v}">${label}</button>`;
  return `<div class="pl-tasks"><aside><button class="pl-primary" data-p="create">＋ Create</button>${nav('all', 'All tasks')}${nav('star', '☆ Starred')}<h4>Lists</h4>
    ${ls.map(l => `<div class="pl-li"><input type="checkbox" data-c="show" data-v="${h(l.id)}"${ui.hidden[l.id] ? '' : ' checked'} aria-label="Show ${h(l.data.name)}"><button data-p="side" data-v="${h(l.id)}" aria-pressed="${ui.side === l.id}">${h(l.data.name)}</button><small>${tasksIn(l.id).filter(t => !t.data.done).length || ''}</small></div>`).join('')}
    <button class="pl-nav" data-p="newlist">＋ Create new list</button><label class="pl-nav pl-import">Import from Google Tasks<input type="file" accept=".json,application/json" data-c="import" hidden></label></aside>
    <div class="pl-cols">${cols.join('') || '<p class="pl-empty">Tick a list to show it.</p>'}</div></div>`;
}
function paint() {
  if (!el || !el.isConnected) return;
  // Never wipe something being typed: wait until the editor closes or the box is empty.
  const a = document.activeElement;
  if (el.querySelector('.pl-edit') && edit && !edit.fresh) { const s = el.querySelector('.pl-status'); if (s) s.textContent = status; return; }
  const keep = a && el.contains(a) && a.closest('.pl-add') ? { list: a.closest('[data-list]').dataset.list, v: a.value } : null;
  const sx = (el.querySelector('.pl-cols') || {}).scrollLeft || 0;
  el.innerHTML = `<div class="pl-bar">${ui.view === 'tasks' ? `<button class="pl-sw" data-p="gsync" role="switch" aria-checked="${gOn()}"><i aria-hidden="true"></i>Google Tasks sync: <b>${gOn() ? 'On' : 'Off'}</b></button>` : ''}<span></span><small class="pl-status" role="status">${h(status)}</small><button class="pl-icon" data-p="sync" aria-label="Sync now">⟳</button></div>
    ${ui.view === 'tasks' ? tasksView() : journal()}${editor()}${undo ? `<div class="pl-undo">${h(undo.label)} <button data-p="undo">Undo</button></div>` : ''}`;
  if (edit) edit.fresh = false;
  const c = el.querySelector('.pl-cols'); if (c) c.scrollLeft = sx;
  if (keep) { const i = el.querySelector(`[data-list="${keep.list}"] .pl-add input`); if (i) { i.value = keep.v; i.focus(); } }
}
const redraw = () => { if (edit) edit.fresh = true; save(); paint(); };
function click(e) {
  const b = e.target.closest('[data-p]'); if (!b || !el.contains(b)) { if (edit && edit.menu) { edit = null; paint(); } return; }
  const p = b.dataset.p, v = b.dataset.v;
  if (p === 'close' && b.classList.contains('pl-scrim') && e.target !== b) return;
  const row_ = b.closest('.pl-task'), col = b.closest('[data-list]'), id = row_ && row_.dataset.id, lid = col && col.dataset.list;
  if (p === 'sync') { gForce = true; return void sync(); }
  if (p === 'gsync') return void switchGoogle(!gOn());
  else if (p === 'side') ui.side = v;
  else if (p === 'done') toggleDone(id);
  else if (p === 'star') change([id], r => { r.data.star = !r.data.star; r.data.starAt = r.data.star ? Date.now() : 0; });
  else if (p === 'open') edit = { task: id };
  else if (p === 'close') { const t = edit && edit.task && db.recs[edit.task]; if (t && !t.data.title && !t.data.notes && !kids(t.id).length) change([t.id], r => { r.del = true; }); edit = null; }
  else if (p === 'shift') { const t = edit.task; applyTask(b.closest('form')); const d = db.recs[t].data, s = sortTasks(tasksIn(d.list).filter(x => !x.data.done && x.data.parent === d.parent), 'my'), i = s.findIndex(x => x.id === t), j = i + Number(v);
    if (s[j]) { change([d.list], r => { r.data.sort = 'my'; }); move(t, d.list, v < 0 ? s[j].id : s[j + 1] ? s[j + 1].id : '', d.parent); } }
  else if (p === 'menu') edit = edit && edit.menu === lid ? null : { menu: lid };
  else if (p === 'sort') change([lid], r => { r.data.sort = v; }), edit = null;
  else if (p === 'rename') { const n = prompt('List name', db.recs[lid].data.name); if (n && n.trim()) change([lid], r => { r.data.name = n.trim().slice(0, 200); }); edit = null; }
  else if (p === 'dellist') { if (confirm('Delete this list and all its tasks?')) remove([lid, ...tasksIn(lid).map(t => t.id)], 'List deleted'); edit = null; }
  else if (p === 'cleardone') { if (confirm('Delete all completed tasks in this list?')) remove(tasksIn(lid).filter(t => t.data.done).map(t => t.id), 'Completed tasks deleted'); edit = null; }
  else if (p === 'print') { edit = null; paint(); col.isConnected || (void 0); const c = el.querySelector(`[data-list="${lid}"]`); c.classList.add('pl-printing'); document.body.classList.add('pl-print'); window.print(); document.body.classList.remove('pl-print'); c.classList.remove('pl-printing'); return; }
  else if (p === 'newlist') { const n = prompt('New list name'); if (n && n.trim()) { const i = uid('l'); put({ id: i, kind: 'list', del: false, gid: '', data: { name: n.trim().slice(0, 200), order: Math.max(0, ...lists().map(l => l.data.order)) + 1, sort: 'my' } }); ui.side = 'all'; } }
  else if (p === 'create') { const l = lists().find(x => x.id === ui.side) || lists()[0]; edit = { task: addTask(l.id, '', '') }; }
  else if (p === 'fold') ui.closed[b.dataset.k] = ui.closed[b.dataset.k] === false;
  else if (p === 'more') ui['more' + b.dataset.k] = (ui['more' + b.dataset.k] || 50) + 100;
  else if (p === 'del') { remove([edit.task, ...kids(edit.task).map(k => k.id)], 'Task deleted'); edit = null; }
  else if (p === 'addsub' || p === 'indent' || p === 'outdent') {
    const f = b.closest('form'), t = edit.task; applyTask(f);
    if (p === 'addsub') { const s = f.subtitle.value.trim(); if (s) addTask(db.recs[t].data.list, s, t); }
    else move(t, db.recs[t].data.list, '', p === 'indent' ? v : '');
  }
  else if (p === 'undo') { undo.run(); undo = null; }
  else if (p === 'jf') ui.jf = v;
  else if (p === 'jmore') ui.jmore = (ui.jmore || 60) + 100;
  else if (p === 'newnote') edit = { note: 'new' };
  else if (p === 'note') edit = { note: b.dataset.id };
  else if (p === 'delnote') { remove([edit.note], 'Entry deleted'); edit = null; }
  redraw();
}
function applyTask(f) {
  const id = edit.task, old = db.recs[id].data, list = f.list.value;
  const due = f.due.value || (f.time.value || f.unit.value ? iso(new Date()) : '');
  const next = { title: f.title.value.trim(), notes: f.notes.value, due, time: due ? f.time.value : '', alert: f.alert.checked,
    repeat: f.unit.value && due ? { unit: f.unit.value, every: Math.max(1, Math.floor(+f.every.value) || 1), day: parse(due).getDate() } : null };
  if (list !== old.list) move(id, list, '', '');
  change([id], r => { Object.assign(r.data, next); });
}
function submit(e) {
  e.preventDefault();
  const f = e.target;
  if (f.classList.contains('pl-add')) { const v = f.title.value.trim(), l = f.closest('[data-list]').dataset.list; if (!v) return; f.title.value = ''; addTask(l, v, ''); }
  else if (f.dataset.form === 'task') {
    if (document.activeElement === f.subtitle && f.subtitle.value.trim()) { applyTask(f); addTask(db.recs[edit.task].data.list, f.subtitle.value.trim(), edit.task); return redraw(); }
    applyTask(f); edit = null;
  } else {
    const id = edit.note === 'new' ? uid('n') : edit.note;
    put({ id, kind: 'note', t: db.recs[id] ? db.recs[id].t : 0, del: false, gid: '', data: { type: f.type.value, date: f.date.value, title: f.title.value.trim(), text: f.text.value } });
    edit = null;
  }
  redraw();
}
function changed(e) {
  const c = e.target.dataset.c;
  if (c === 'show') { if (e.target.checked) delete ui.hidden[e.target.dataset.v]; else ui.hidden[e.target.dataset.v] = 1; ui.side = 'all'; redraw(); }
  if (c === 'import') {
    const file = e.target.files[0]; if (!file) return;
    file.text().then(txt => {
      const recs = fromTakeout(JSON.parse(txt), Date.now()).filter(r => !db.recs[r.id]);
      const n = recs.filter(r => r.kind === 'task').length;
      if (!recs.length) { status = 'Nothing new in that file.'; return paint(); }
      if (!confirm('Import ' + n + ' tasks and ' + (recs.length - n) + ' lists?')) return;
      const def = db.recs.l_default;
      if (def && !def.del && !tasksIn(def.id).length) change([def.id], r => { r.del = true; });
      recs.forEach(r => { r.t = 0; put(r); }); redraw();
    }).catch(err => { status = 'Import failed: ' + err.message; paint(); });
  }
}
let drag = '';
function mount(node, view) {
  el = node;
  const next = view === 'journal' ? 'journal' : 'tasks';
  if (ui.view !== next) edit = null;
  ui.view = next;
  if (!el.dataset.bound) {
    el.dataset.bound = '1';
    el.addEventListener('click', click); el.addEventListener('submit', submit); el.addEventListener('change', changed);
    el.addEventListener('keydown', e => { if (e.key === 'Escape' && edit) { edit = null; redraw(); } else if (e.key === 'Enter' && e.target.matches('[role=button]')) e.target.click(); e.stopPropagation(); });
    el.addEventListener('dragstart', e => { const t = e.target.closest && e.target.closest('.pl-task'); if (!t) return; drag = t.dataset.id; e.dataTransfer.setData('text/plain', drag); });
    el.addEventListener('dragover', e => { if (drag && e.target.closest('.pl-col[data-list]:not([data-list=""])')) e.preventDefault(); });
    el.addEventListener('dragend', () => { drag = ''; });
    el.addEventListener('drop', e => {
      const col = e.target.closest('.pl-col'); if (!drag || !col || !col.dataset.list) return;
      e.preventDefault();
      const over = e.target.closest('.pl-task:not(.done)'), o = over && db.recs[over.dataset.id];
      const list = col.dataset.list;
      if (db.recs[list].data.sort !== 'my') change([list], r => { r.data.sort = 'my'; });
      // Dropping toward the right side of a task makes it a subtask of that task.
      if (o && !o.data.parent && e.clientX - over.getBoundingClientRect().left > over.offsetWidth * 0.6) move(drag, list, '', o.id);
      else move(drag, list, o ? o.id : '', o ? o.data.parent : '');
      drag = ''; redraw();
    });
    window.addEventListener('online', sync);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && el.isConnected) sync(); });
  }
  const c = creds();
  if (demo() || !c.url || !c.secret) ensureList();
  paint();
  sync().then(() => { if (!lists().length) { ensureList(); paint(); } });
}
const css = `.pl-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:14px}.pl-bar>span{flex:1}.pl-status{color:var(--muted)}
#plroot button,#plroot input,#plroot select,#plroot textarea{font:inherit;color:inherit}
#plroot input:not([type=checkbox]),#plroot select,#plroot textarea{width:100%;background:var(--surface2);border:1px solid var(--line);border-radius:8px;padding:9px 10px}
#plroot button{background:none;border:0;border-radius:8px;padding:7px 10px;cursor:pointer}#plroot button:disabled{opacity:.4;cursor:default}#plroot button:not(:disabled):hover{background:var(--surface2)}
#plroot .pl-primary{background:var(--accent);color:var(--accent-ink);font-weight:600}#plroot .pl-primary:hover{background:var(--accent);filter:brightness(1.08)}#plroot .pl-danger{color:#e5645e}
.pl-switch{display:inline-flex;border:1px solid var(--line);border-radius:10px;padding:3px}#plroot .pl-switch button[aria-pressed=true],#plroot .pl-nav[aria-pressed=true],#plroot .pl-li button[aria-pressed=true]{background:var(--accent-soft)}
.pl-tasks{display:grid;grid-template-columns:200px minmax(0,1fr);gap:16px;align-items:start}.pl-tasks aside{display:flex;flex-direction:column;gap:4px}.pl-tasks aside h4{margin:10px 8px 2px}
#plroot .pl-nav{text-align:left;padding:8px 10px;cursor:pointer;border-radius:8px}.pl-li{display:flex;align-items:center;gap:4px;padding-left:8px}#plroot .pl-li button{flex:1;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pl-li small{color:var(--muted)}
.pl-cols{display:flex;gap:12px;overflow-x:auto;align-items:flex-start;padding-bottom:12px}.pl-col{flex:0 0 300px;min-width:0;position:relative;padding:12px}.pl-col header{display:flex;justify-content:space-between;align-items:center}
#plroot .pl-add input{border:0;background:transparent;color:var(--accent);padding:8px 4px}#plroot .pl-add input::placeholder{color:var(--accent)}
.pl-task{display:flex;gap:8px;align-items:flex-start;padding:7px 0;border-radius:8px}.pl-task.sub{margin-left:28px}.pl-body{flex:1;min-width:0;cursor:pointer;overflow-wrap:anywhere}.pl-task.done .pl-title{text-decoration:line-through;color:var(--muted)}
#plroot .pl-check{flex:0 0 20px;height:20px;padding:0;border:2px solid var(--muted);border-radius:50%;line-height:1;font-size:12px;margin-top:2px}#plroot .done .pl-check{border-color:transparent;color:var(--accent);font-size:16px}
.pl-notes{color:var(--muted);font-size:12.5px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;white-space:pre-wrap}.pl-links{display:block;max-height:80px;overflow:auto}.pl-links a{color:var(--accent)}
.pl-chip{display:inline-block;border:1px solid var(--line);border-radius:99px;padding:1px 9px;font-size:12px;margin-top:4px}.pl-chip.today{color:var(--accent);border-color:var(--accent)}.pl-chip.late{color:#e5645e;border-color:#e5645e}
#plroot .pl-star{padding:0 4px;color:var(--muted)}#plroot .pl-star.on{color:var(--accent)}#plroot .pl-donehead{display:block;width:100%;text-align:left;color:var(--muted)}.pl-empty{color:var(--muted);padding:12px 4px}
.pl-menu{position:absolute;right:8px;top:44px;z-index:5;background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:8px;display:flex;flex-direction:column;min-width:220px;box-shadow:0 8px 30px rgba(0,0,0,.3)}#plroot .pl-menu button{text-align:left}.pl-menu b{padding:4px 10px}
.pl-scrim{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:80;display:grid;place-items:center;padding:16px}.pl-edit{width:min(480px,100%);max-height:90vh;overflow:auto;display:flex;flex-direction:column;gap:10px;background:var(--surface);padding:16px}.pl-edit label{display:flex;flex-direction:column;gap:4px;font-size:12.5px;color:var(--muted)}.pl-edit .pl-inline{flex-direction:row;align-items:center;gap:8px}
.pl-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}.pl-subadd,.pl-actions{display:flex;gap:8px}.pl-actions span{flex:1}
.pl-sw{display:inline-flex;align-items:center;gap:8px;min-height:36px;padding:4px 12px;border:1px solid currentColor;border-radius:99px;background:transparent;color:inherit;font:inherit;cursor:pointer}.pl-sw i{position:relative;width:32px;height:18px;border-radius:99px;background:rgba(127,127,127,.5)}.pl-sw i::after{content:'';position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:#fff;transition:left .15s}.pl-sw[aria-checked=true] i{background:#1a9c63}.pl-sw[aria-checked=true] i::after{left:16px}.pl-journal{padding:16px}.pl-journal h3{margin-bottom:12px}.pl-journal .tl .e{grid-template-columns:96px 14px 1fr}.pl-journal [role=button]{cursor:pointer}.pl-journal small{display:block;white-space:pre-wrap;overflow-wrap:anywhere}.pl-journal .e.pl-big b{font-size:1.1em}#plroot .chip-b{border:1px solid var(--line);border-radius:99px}#plroot .chip-b[aria-pressed=true]{background:var(--accent-soft);border-color:var(--accent)}.pl-tag{font-size:11px;color:var(--muted);border:1px solid var(--line);border-radius:99px;padding:0 7px;margin-left:4px}
.pl-undo{position:fixed;left:16px;bottom:90px;z-index:90;background:var(--ink);color:var(--bg);border-radius:8px;padding:8px 14px}#plroot .pl-undo button{color:var(--bg);font-weight:700;text-decoration:underline}
@media(max-width:700px){.pl-tasks{grid-template-columns:1fr}.pl-tasks aside{flex-direction:row;overflow-x:auto;align-items:center}.pl-tasks aside>*{flex:0 0 auto}.pl-tasks aside h4,.pl-li input,.pl-li small{display:none}.pl-cols{flex-direction:column;align-items:stretch}.pl-col{flex:none}}
@media print{body.pl-print *{visibility:hidden}body.pl-print .pl-printing,body.pl-print .pl-printing *{visibility:visible;color:#000}body.pl-print .pl-printing{position:absolute;left:0;top:0;width:100%}}`;
const st = document.createElement('style'); st.textContent = css; document.head.append(st);
root.Planner = Object.assign({ mount }, pure);
})(typeof window !== 'undefined' ? window : globalThis);
