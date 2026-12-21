// Shared mock of the Google Sheet + Apps Script runtime for the finder portal (used by the tests and the local dev server).
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const code = fs.readFileSync(path.join(here, '..', '..', 'finder-portal', 'finder-apps-script.gs'), 'utf8');

// The headers come from the script itself, so the mock can never drift from the real tabs.
const probe = vm.createContext({ console });
vm.runInContext(code, probe);
export const HEADERS = vm.runInContext('TAB_HEADERS', probe);

export function makeEnv(opts = {}) {
  const touched = new Set();           // every tab name the script asked for
  const written = new Set();           // every tab name the script wrote to
  const grids = {};
  if (!opts.bare) {
    Object.keys(HEADERS).forEach(n => { grids[n] = [HEADERS[n].slice()]; });
    grids['Finder Settings'].push(['consent_required', 'yes', '']);
  }
  const sentinel = { 'Expenses': [['SENTINEL']], 'Master Inventory': [['SENTINEL']], 'Owed': [['SENTINEL']] };
  const calls = { n: 0 };      // every sheet operation the script makes (each one costs real time on Google's side)
  function makeSheet(name, grid) {
    let maxRows = 2000;
    const sh = {
      getDataRange: () => { calls.n++; touched.add(name); const w = Math.max(...grid.map(r => r.length)); return { getValues: () => grid.map(r => Array.from({ length: w }, (_, j) => (r[j] === undefined ? '' : r[j]))) }; },
      getLastRow: () => { let n = grid.length; while (n > 0 && (grid[n - 1] || []).every(c => c === '' || c === undefined)) n--; return n; },
      getLastColumn: () => Math.max(0, ...grid.map(r => r.length)),
      getMaxRows: () => maxRows,
      insertRowsAfter: (a, n) => { maxRows += n; },
      deleteRow: r => { calls.n++; written.add(name); grid.splice(r - 1, 1); },
      deleteRows: (r, n) => { calls.n++; written.add(name); grid.splice(r - 1, n); },
      getRange(r, c, nr = 1, nc = 1) {
        touched.add(name); calls.n++;
        return {
          getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => { const v = (grid[r - 1 + i] || [])[c - 1 + j]; return v === undefined ? '' : v; })),
          setValues: vals => { calls.n++; written.add(name); vals.forEach((row, i) => { while (grid.length < r + i) grid.push([]); row.forEach((v, j) => { grid[r - 1 + i][c - 1 + j] = v; }); }); },
          setValue: v => { calls.n++; written.add(name); while (grid.length < r) grid.push([]); grid[r - 1][c - 1] = v; },
          clearContent: () => { calls.n++; written.add(name); for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) if (grid[r - 1 + i]) grid[r - 1 + i][c - 1 + j] = ''; },
          setNumberFormat: () => { calls.n++; if (name === 'Expenses') throw new Error("You can't set the number format of cells in a typed column."); },
          getValue: () => { const v = (grid[r - 1] || [])[c - 1]; return v === undefined ? '' : v; },
          getFormula: () => ''
        };
      }
    };
    return sh;
  }
  const sheets = {};
  Object.keys(grids).forEach(n => { sheets[n] = makeSheet(n, grids[n]); });
  Object.keys(sentinel).forEach(n => { sheets[n] = makeSheet(n, sentinel[n]); });
  const props = {};
  const mail = [], events = {}, triggers = [], pushes = [], stubs = {}, mailQuota = { left: 100 }, gmail = { aliases: ['finders@example.com', 'newbiz@example.com'], refuse: false };
  const cache = { on: false, store: {} };
  const maps = { minutes: () => 20, calls: 0 };      // tests change maps.minutes(origin, dest, when) to pretend traffic or a far address
  const ctx = {
    console,
    ContentService: { MimeType: { JSON: 'JSON' }, createTextOutput: s => ({ text: s, setMimeType() { return this; } }) },
    SpreadsheetApp: { flush: () => {}, openById: id => { calls.n++; if (id !== 'TEST-ID') throw new Error('wrong sheet'); return { getSheetByName: n => sheets[n] || null,
      insertSheet: n => { if (sheets[n] || sentinel[n]) throw new Error('exists'); grids[n] = []; sheets[n] = makeSheet(n, grids[n]); sheets[n].setFrozenRows = () => {}; return sheets[n]; } }; } },
    Maps: { DirectionFinder: { Mode: { DRIVING: 'DRIVING' } }, newDirectionFinder() {
      const st = {}; const f = { setOrigin(o) { st.o = o; return f; }, setDestination(d) { st.d = d; return f; }, setMode() { return f; }, setDepart(w) { st.w = w; return f; },
        getDirections() { maps.calls++; const mi = maps.minutes(st.o, st.d, st.w); return mi == null ? { routes: [] } : { routes: [{ legs: [maps.noTraffic ? { duration: { value: mi * 60 } } : { duration: { value: mi * 60 }, duration_in_traffic: { value: mi * 60 } }] }] }; } };
      return f; },
      // Pretend geocoder: by default every typed text is a real place and comes back unchanged. maps.geocode(text) can return a list of full addresses, or [] for "no such place".
      newGeocoder() { const g = { setRegion() { return g; }, setBounds() { return g; }, geocode(t) { maps.geocodes = (maps.geocodes || 0) + 1; const r = maps.geocode ? maps.geocode(t) : [t]; return { status: r.length ? 'OK' : 'ZERO_RESULTS', results: r.map(a => ({ formatted_address: a, geometry: { location: { lat: 43.6, lng: -79.6 } } })) }; } }; return g; } },
    CacheService: { getScriptCache: () => ({ get: k => (cache.on && cache.store[k]) || null, put: (k, v) => { if (cache.on) cache.store[k] = v; }, remove: k => { delete cache.store[k]; } }) },   // off unless a test turns cache.on on
    UrlFetchApp: { fetch: (url, o) => { if (stubs.fetch) return stubs.fetch(url, o); pushes.push({ url, body: o && o.payload, title: o && o.headers && o.headers.Title }); return { getResponseCode: () => 200 }; } },
    MailApp: { sendEmail: (to, subject, body, o) => { mail.push({ to, subject, body, opts: o || {}, via: 'mail' }); }, getRemainingDailyQuota: () => mailQuota.left },
    GmailApp: { getAliases: () => gmail.aliases, sendEmail: (to, subject, body, o) => { if (gmail.refuse) throw new Error('Invalid argument: from'); mail.push({ to, subject, body, opts: o || {}, via: 'gmail', from: o && o.from }); } },
    ScriptApp: { getProjectTriggers: () => triggers, newTrigger: fn => ({ timeBased() { return { everyHours() { return { create() { triggers.push({ getHandlerFunction: () => fn }); } }; } }; } }) },
    CalendarApp: { getDefaultCalendar: () => ({ createEvent: (title, start, end, o) => { const id = 'EV' + (Object.keys(events).length + 1); events[id] = { title, start, end, location: o && o.location, description: o && o.description }; return { getId: () => id, deleteEvent() { delete events[id]; } }; }, getEventById: id => (events[id] ? { deleteEvent() { delete events[id]; } } : null) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, tryLock: () => true, releaseLock() {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (props[k] === undefined ? null : props[k]), setProperty: (k, v) => { props[k] = v; }, deleteProperty: k => { delete props[k]; }, getProperties: () => Object.assign({}, props) }) },
    Utilities: {
      getUuid: () => crypto.randomUUID(),
      // Only HH:mm is mocked (other formats throw, so the script's own fallbacks run as before). It is used to turn a sheet time cell (a 1899 Date) back into text.
      formatDate: (d, tz, f) => { if (f !== 'HH:mm') throw new Error('formatDate: only HH:mm is mocked'); const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', hour: '2-digit', minute: '2-digit' }).formatToParts(d).map(x => [x.type, x.value])); return p.hour + ':' + p.minute; },
      DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
      computeDigest: (alg, s) => Array.from(crypto.createHash('sha256').update(String(s), 'utf8').digest()).map(b => (b > 127 ? b - 256 : b))
    }
  };
  vm.createContext(ctx);
  vm.runInContext(code.replace("'PASTE-SHEET-ID'", "'TEST-ID'"), ctx);
  const post = body => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(body) } }).text);
  return { cache, ctx, post, grids, touched, written, sentinel, props, maps, mail, mailQuota, gmail, events, triggers, pushes, calls, stubs };
}

