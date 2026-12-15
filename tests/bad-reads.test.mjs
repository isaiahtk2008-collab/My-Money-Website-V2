// Run with: node tests/bad-reads.test.mjs
// Loads apps-script.gs with a mocked sheet and Drive: proves a bad-read report saves photos + one row in its own tab,
// never touches any other tab, is refused without a sign-in, and cannot inject formulas.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { authWrap } from './helpers/gs-auth.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const code = fs.readFileSync(path.join(here, '..', 'apps-script.gs'), 'utf8');

function sheet(name, grid = []) {
  const s = { name, grid, formats: [], getName: () => name, getLastRow: () => grid.length, setFrozenRows() {},
    getRange(r, c, nr = 1, nc = 1) {
      return {
        getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => (grid[r - 1 + i] || [])[c - 1 + j] ?? '')),
        setValues: v => v.forEach((row, i) => { while (grid.length < r + i) grid.push([]); row.forEach((x, j) => { grid[r - 1 + i][c - 1 + j] = x; }); }),
        setNumberFormat: f => s.formats.push(f)
      };
    } };
  return s;
}
function load({ driveFails } = {}) {
  const sheets = [sheet('Expenses', [['Timestamp', 'Amount'], ['', 4.5]])];
  const props = {}, files = [], folders = [];
  const Drive = { Files: {
    create(meta, blob) {
      if (driveFails) throw new Error(driveFails);
      if (meta.mimeType === 'application/vnd.google-apps.folder') { folders.push(meta); return { id: 'F1' }; }
      const f = { meta, blob, trashed: false, webViewLink: 'https://drive.google.com/file/d/' + files.length + '/view' }; f.id = 'P' + files.length; files.push(f); return { id: f.id, webViewLink: f.webViewLink };
    },
    get: () => ({ id: 'F1', trashed: false }),
    update: (meta, id) => { files.find(f => f.id === id).trashed = meta.trashed; }
  } };
  const ss = { getSheets: () => sheets, getNumSheets: () => sheets.length, getSheetByName: n => sheets.find(x => x.name === n) || null,
    insertSheet: n => { const s = sheet(n); sheets.push(s); return s; }, getSpreadsheetTimeZone: () => 'UTC' };
  const lock = { waits: 0, held: false, waitLock() { this.waits++; this.held = true; }, releaseLock() { this.held = false; } };
  const ctx = {
    console,
    ContentService: { MimeType: { JSON: 'JSON' }, createTextOutput: s => ({ text: s, setMimeType(m) { this.mime = m; return this; } }) },
    SpreadsheetApp: { getActiveSpreadsheet: () => ss, flush() {} },
    ...(driveFails === 'missing' ? {} : { Drive }),
    LockService: { getScriptLock: () => lock },
    CacheService: { getScriptCache: () => ({ get: () => null, put() {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
    Utilities: { base64Decode: d => Buffer.from(d, 'base64'), newBlob: (bytes, mime, name) => ({ bytes, mime, name }), formatDate: d => d.toISOString() }
  };
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  authWrap(ctx);
  return { ctx, sheets, files, folders, lock };
}
const post = (ctx, body) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(body) } }).text);
const report = (extra = {}) => ({ action: 'bad_read_add', id: 'br12345678', form: 'Bought PC', reader: 'on-device', fields: 'Storage', readAs: 'Storage: 24511 GB',
  shouldBe: 'Storage: 256GB SSD', note: '=HYPERLINK("x")', text: 'About\n24511 GB', images: [{ mime: 'image/jpeg', data: 'aGVsbG8=' }], ...extra });

let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok -', name); };

t('list before any report is empty and creates nothing', () => {
  const x = load(); const j = post(x.ctx, { action: 'bad_read_list' });
  assert.equal(j.ok, true); assert.equal(j.reports.length, 0); assert.equal(x.sheets.length, 1); assert.equal(x.folders.length, 0);
});
t('a report saves the photo to the Drive folder and one row in Bad Reads only', () => {
  const x = load(), before = JSON.stringify(x.sheets[0].grid);
  assert.equal(post(x.ctx, report()).ok, true);
  assert.equal(JSON.stringify(x.sheets[0].grid), before);
  assert.deepEqual(x.sheets.map(s => s.name), ['Expenses', 'Bad Reads']);
  const g = x.sheets[1].grid;
  assert.equal(g.length, 2); assert.equal(g[1][3], 'New'); assert.equal(g[1][6], 'Storage: 256GB SSD');
  assert.ok(g[1][7].startsWith("'="), 'formula is neutralised');
  assert.equal(g[1][10], 'https://drive.google.com/file/d/0/view');
  assert.deepEqual(x.sheets[1].formats, ['@']);
  assert.equal(x.files[0].blob.name, 'br12345678-1.jpg'); assert.equal(x.files[0].meta.parents.join(), 'F1'); assert.equal(x.lock.held, false);
});
t('a retry of the same report adds no second row and bins the extra copy', () => {
  const x = load(); post(x.ctx, report()); const j = post(x.ctx, report());
  assert.equal(j.dup, true); assert.equal(x.sheets[1].grid.length, 2);
  assert.deepEqual(x.files.map(f => f.trashed), [false, true]);
});
t('list returns newest first and follows a Status changed to Fixed', () => {
  const x = load(); post(x.ctx, report()); post(x.ctx, report({ id: 'br99999999', form: 'Bought phone' }));
  x.sheets[1].grid[1][3] = 'Fixed';
  const r = post(x.ctx, { action: 'bad_read_list' }).reports;
  assert.deepEqual(r.map(a => [a.id, a.status]), [['br99999999', 'New'], ['br12345678', 'Fixed']]);
  assert.equal(r[0].photos.length, 1);
});
t('no sign-in: refused, nothing written', () => {
  const x = load(); const j = post(x.ctx, report({ secret: 'wrong' }));
  assert.equal(j.ok, false); assert.equal(x.sheets.length, 1); assert.equal(x.files.length, 0);
});
t('bad input is refused before anything is written', () => {
  const x = load();
  for (const bad of [{ images: [] }, { id: 'x' }, { images: Array(7).fill({ mime: 'image/jpeg', data: 'aGk=' }) }, { images: [{ mime: 'text/html', data: 'aGk=' }] }]) assert.equal(post(x.ctx, report(bad)).ok, false);
  assert.equal(x.sheets.length, 1); assert.equal(x.files.length, 0);
});
t('Drive not yet allowed gives a clear error and writes no row', () => {
  const x = load({ driveFails: 'Request had insufficient authentication scopes.' }); const j = post(x.ctx, report());
  assert.equal(j.error, 'drive-auth'); assert.equal(x.sheets.length, 1);
});
t('Drive API service not added says so', () => {
  const x = load({ driveFails: 'missing' }); assert.equal(post(x.ctx, report()).error, 'drive-setup'); assert.equal(x.sheets.length, 1);
});
t('the permission list covers every Google service the script uses, with only the narrow Drive one', () => {
  const scopes = JSON.parse(fs.readFileSync(path.join(here, '..', 'apps-script-scopes.json'), 'utf8')).oauthScopes.map(s => s.split('/auth/')[1]);
  const need = { SpreadsheetApp: 'spreadsheets', CalendarApp: 'calendar', 'Tasks.': 'tasks', UrlFetchApp: 'script.external_request', ScriptApp: 'script.scriptapp', 'Drive.Files': 'drive.file' };
  for (const [used, scope] of Object.entries(need)) { assert.ok(code.includes(used), used); assert.ok(scopes.includes(scope), scope); }
  assert.ok(!scopes.includes('drive'));
  assert.ok(!/\b(DriveApp|GmailApp|MailApp|DocumentApp|FormApp)\b/.test(code), 'a new service needs a new permission in apps-script-scopes.json');
});
t('a tab of the same name with other headers is left alone', () => {
  const x = load(); x.sheets.push(sheet('Bad Reads', [['mine'], ['keep']]));
  assert.equal(post(x.ctx, report()).ok, false);
  assert.deepEqual(x.sheets[1].grid, [['mine'], ['keep']]); assert.equal(x.files[0].trashed, true);
});
console.log(`\n${n} checks passed`);
