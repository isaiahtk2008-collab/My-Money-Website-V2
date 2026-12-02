// Shared mock of the Google Sheet + Apps Script runtime for the finder portal (used by the tests and the local dev server).
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const code = fs.readFileSync(path.join(here, '..', '..', 'finder-portal', 'finder-apps-script.gs'), 'utf8');

export const HEADERS = {
  'Finders': ['Finder ID', 'Name', 'Password Hash', 'Salt', 'Active', 'Created At', 'Consent Given', 'Consent At', 'Consent Note', 'Email', 'Push On', 'Email On', 'Last Login', 'Failed Attempts', 'Locked Until', 'Row ID'],
  'Finds': ['Find ID', 'Submitted At', 'Finder ID', 'Finder Name', 'Listing URL', 'Dup Key', 'Source Site', 'Listing Type', 'Status', 'Device Type', 'Model', 'Asking Price', 'Purchase Price', 'Meetup At', 'Bought From', 'Phone Number / Email', 'Meetup Location / Address', 'Color', 'Condition', 'Storage (GB)', 'Original Box', 'Case', 'Charger', 'Screen Condition', 'RAM', 'CPU (and specs)', 'GPU 1 (and specs)', 'GPU 2 (and specs)', 'Storage (SSD, HDD or NVME)', 'Screen Size, Hertz', 'Specs', 'Connection Type', 'Included Accessories', 'Quick Note', 'Dealbreakers Confirmed', 'Travel Minutes', 'Over 45 Min Flag', 'Rejection Reason', 'Reopened Count', 'Purchased', 'Purchase Date', 'Final Buy Price', 'Pay Tier', 'Pay Amount', 'Pay Override CAD', 'Paid At', 'Row ID'],
  'Finder Notes': ['Note ID', 'Find ID', 'Created At', 'Author Role', 'Author ID', 'Visibility', 'Text', 'Supersedes Note ID', 'Hidden'],
  'Finder History': ['Event ID', 'Timestamp', 'Find ID', 'Finder ID', 'Actor Role', 'Actor ID', 'Acting As', 'Action', 'Old Value', 'New Value', 'Reason'],
  'Finder Rates': ['Tier', 'Label', 'Amount CAD', 'Effective From', 'Set By', 'Row ID'],
  'Finder Settings': ['Key', 'Value', 'Updated At']
};

export function makeEnv() {
  const touched = new Set();           // every tab name the script asked for
  const written = new Set();           // every tab name the script wrote to
  const grids = {};
  Object.keys(HEADERS).forEach(n => { grids[n] = [HEADERS[n].slice()]; });
  grids['Finder Settings'].push(['consent_required', 'yes', '']);
  const sentinel = { 'Expenses': [['SENTINEL']], 'Master Inventory': [['SENTINEL']], 'Owed': [['SENTINEL']] };
  function makeSheet(name, grid) {
    let maxRows = 2000;
    const sh = {
      getDataRange: () => { touched.add(name); const w = Math.max(...grid.map(r => r.length)); return { getValues: () => grid.map(r => Array.from({ length: w }, (_, j) => (r[j] === undefined ? '' : r[j]))) }; },
      getLastRow: () => { let n = grid.length; while (n > 0 && (grid[n - 1] || []).every(c => c === '' || c === undefined)) n--; return n; },
      getLastColumn: () => Math.max(0, ...grid.map(r => r.length)),
      getMaxRows: () => maxRows,
      insertRowsAfter: (a, n) => { maxRows += n; },
      getRange(r, c, nr = 1, nc = 1) {
        touched.add(name);
        return {
          getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => { const v = (grid[r - 1 + i] || [])[c - 1 + j]; return v === undefined ? '' : v; })),
          setValues: vals => { written.add(name); vals.forEach((row, i) => { while (grid.length < r + i) grid.push([]); row.forEach((v, j) => { grid[r - 1 + i][c - 1 + j] = v; }); }); },
          setValue: v => { written.add(name); while (grid.length < r) grid.push([]); grid[r - 1][c - 1] = v; },
          setNumberFormat: () => {}
        };
      }
    };
    return sh;
  }
  const sheets = {};
  Object.keys(grids).forEach(n => { sheets[n] = makeSheet(n, grids[n]); });
  Object.keys(sentinel).forEach(n => { sheets[n] = makeSheet(n, sentinel[n]); });
  const props = {};
  const ctx = {
    console,
    ContentService: { MimeType: { JSON: 'JSON' }, createTextOutput: s => ({ text: s, setMimeType() { return this; } }) },
    SpreadsheetApp: { openById: id => { if (id !== 'TEST-ID') throw new Error('wrong sheet'); return { getSheetByName: n => sheets[n] || null }; } },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (props[k] === undefined ? null : props[k]), setProperty: (k, v) => { props[k] = v; } }) },
    Utilities: {
      getUuid: () => crypto.randomUUID(),
      DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
      computeDigest: (alg, s) => Array.from(crypto.createHash('sha256').update(String(s), 'utf8').digest()).map(b => (b > 127 ? b - 256 : b))
    }
  };
  vm.createContext(ctx);
  vm.runInContext(code.replace("'PASTE-SHEET-ID'", "'TEST-ID'"), ctx);
  const post = body => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(body) } }).text);
  return { ctx, post, grids, touched, written, sentinel, props };
}

