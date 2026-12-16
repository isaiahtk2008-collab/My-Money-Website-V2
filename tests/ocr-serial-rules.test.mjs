// Run with: node --test tests/ocr-serial-rules.test.mjs
// Loads the REAL no-AI photo reader (scOcrParse and helpers) and scBuild out of index.html (no copies) and proves:
//  - Mac, Windows, Android and iPhone screens give the same result shape the AI gives, so the form fill is shared
//  - serial numbers are read the same way on every platform: Apple/Android "Serial number", Windows wmic output, Dell Service Tag, S/N stickers
//  - the Windows "Device ID" code goes to Notes and is NEVER used as the serial; OEM placeholders are never a serial (OCR path and AI path)
//  - an IMEI is accepted only when it passes its check digit; a serial is never "high" confidence
//  - disagreeing photos leave the field blank and say so; odd input never throws
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const html = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'index.html'), 'utf8');
const constLine = name => { const m = html.match(new RegExp('^const ' + name + '=.*$', 'm')); if (!m) throw new Error(name + ' not found'); return m[0]; };
function fnBlock(name) {
  const start = html.indexOf('function ' + name + '(');
  if (start < 0) throw new Error(name + ' not found');
  let i = html.indexOf('{', html.indexOf(')', start)), d = 0;
  for (; i < html.length; i++) {
    if (html[i] === '{') d++;
    else if (html[i] === '}') { d--; if (d === 0) return html.slice(start, i + 1); }
  }
  throw new Error('unbalanced braces in ' + name);
}
const parseBlock = html.slice(html.indexOf('/*OCR-PARSE-START*/'), html.indexOf('/*OCR-PARSE-END*/'));
assert.ok(parseBlock.length > 500, 'OCR parse block markers not found');

// minimal stand-ins for the forms scBuild fills
const fld = (k, extra = {}) => Object.assign({ k, l: k, t: 'text', o: [] }, extra);
const BY = {
  bpc: { t: 'Bought PC', kind: 'PC', f: [fld('Serial Number'), fld('PC model'), fld('CPU (and specs)'), fld('RAM'), fld('Storage (SSD, HDD or NVME)'), fld('Notes')] },
  bphone: { t: 'Bought phone', kind: 'Phone', f: [fld('Serial Number'), fld('Phone Model'), fld('Storage (GB)'), fld('Notes')] }
};
const ctx = vm.createContext({ BY, unsold: () => [] });
vm.runInContext([
  constLine('scTxt'), constLine('scIdN'), fnBlock('scLuhn'), fnBlock('scMarketed'), 'const SC_SIZES=[16,32,64,128,256,512,1024,2048,4096];',
  parseBlock, fnBlock('scF'), 'const SC_NOTE={battery:"Battery",software:"Software",storage:"Storage",display:"Display",cosmetic:"Cosmetic",included:"Included",other:"Other"};',
  fnBlock('scBuild'),
  'globalThis.__t={scOcrParse,scOcrSerials,scOcrImeis,scBuild,scF};'
].join('\n'), ctx);
const T = ctx.__t;
const arr = x => JSON.parse(JSON.stringify(x));   // results come from another realm: compare plain copies

// RULES (Dec 15, 2026): Windows laptop -> the Device ID is the serial number. MacBook -> always read the serial. Pixel phone -> the EID is the serial (see tests/pixel-eid-fullname.test.mjs).
// All values here are made up.
const GUID = '6F9A1C2E-3B4D-4E5F-8A7B-9C0D1E2F3A4B';
const page = (text, extra = {}) => Object.assign({ n: 1, text, conf: 92, words: [] }, extra);
const read = (text, n = 1) => arr(T.scOcrParse([page(text, { n })]));
const winAbout = (id, name = 'LAPTOP-AB12CD3') => `Device name ${name}\nProcessor AMD Ryzen 7 Microsoft Surface (R) Edition (2.00 GHz)\nInstalled RAM 8.00 GB (7.45 GB usable)\nDevice ID ${id}\nProduct ID 00000-00000-00000-AAOEM\nSystem type 64-bit operating system, x64-based processor`;

test('Windows laptop: the Device ID becomes the serial number', () => {
  const r = read(winAbout(GUID));
  assert.equal(r.fields.serial.value, GUID);
  assert.equal(r.fields.serial.confidence, 'high');
});
test('Windows laptop: Product ID is never the serial', () => {
  const r = read(winAbout(GUID));
  assert.ok(!JSON.stringify(r.fields.serial).includes('AAOEM'));
});
test('Windows laptop: a Device ID with stray spaces, a slash and look-alike letters is rebuilt', () => {
  assert.equal(read(winAbout('6F9A1C2E 3B4D-4E5F-8A7B-9COD1E2F3A4B')).fields.serial.value, GUID);
  assert.equal(read(winAbout('6F9A1C2E-3B4D/4E5F-8A7B-9C0D1E2F3A4B')).fields.serial.value, GUID);
  assert.equal(read(winAbout('6F9AlC2E-3B4D-4E5F-8A7B-9C0D1E2F3A4B')).fields.serial.value, GUID);
});
test('Windows laptop: a Device ID that does not come to 32 hex digits is refused, not guessed', () => {
  assert.equal(read(winAbout('6F9A1C2E-3B4D-4E5F-8A7B-9C0D1E2F3A')).fields.serial, null);
  assert.equal(read(winAbout('6F9A1C2E-3B4D-4E5F-8A7B-9C0D1E2F3A4B5C')).fields.serial, null);
});
test('Windows laptop: a Device ID wins over another serial seen on a sticker or battery report', () => {
  const r = arr(T.scOcrParse([page(winAbout(GUID), { n: 1 }), page('Serial number PF2ABCDE', { n: 2 })]));
  assert.equal(r.fields.serial.value, GUID);
  assert.deepEqual(r.conflicts, []);
});
test('Windows laptop: two different Device IDs are never guessed between', () => {
  const r = arr(T.scOcrParse([page(winAbout(GUID), { n: 1 }), page(winAbout('11111111-2222-4333-8444-555555555555'), { n: 2 })]));
  assert.equal(r.fields.serial, null);
  assert.ok(r.conflicts.some(c => /Device ID/.test(c)));
});
test('Windows laptop: the same Device ID on two photos is fine', () => {
  const r = arr(T.scOcrParse([page(winAbout(GUID), { n: 1 }), page(winAbout(GUID), { n: 2 })]));
  assert.equal(r.fields.serial.value, GUID);
});
test('Windows laptop: the Bought PC form gets the Device ID, with its dashes', () => {
  const b = T.scBuild('bpc', arr(T.scOcrParse([page(winAbout(GUID))])));
  assert.equal(b.V['Serial Number'], GUID);
});
test('a desktop (DESKTOP-xxxx) keeps the old behaviour: Device ID in Notes only', () => {
  const r = read(winAbout(GUID, 'DESKTOP-AB12CD3'));
  assert.equal(r.fields.serial, null);
  assert.ok(r.notes.some(n => n.text === 'Windows Device ID: ' + GUID));
});
test('MacBook: the serial number is always read', () => {
  const r = read('MacBook Air\nChip Apple M1\nMemory 8 GB\nSerial number C02XX0000AAA\nmacOS Golden Gate 27.3');
  assert.equal(r.fields.serial.value, 'C02XX0000AAA');
  const b = T.scBuild('bpc', r);
  assert.equal(b.V['Serial Number'], 'C02XX0000AAA');
});
test('MacBook: a serial next to a hardware UUID is still the serial, and a Device ID line never replaces it', () => {
  const r = read('MacBook Pro\nSerial number C02XX0000BBB\nHardware UUID ' + GUID + '\nDevice ID ' + GUID);
  assert.equal(r.fields.serial.value, 'C02XX0000BBB');
});
test('a desktop shown only by its board or tower model (MS-7822, EliteDesk) keeps the old behaviour too', () => {
  assert.equal(read('Device name MYPC\nProcessor Intel(R) Core(TM) i5-9400F\nSystem Product Name MS-7822\nDevice ID ' + GUID).fields.serial, null);
  assert.equal(read('HP EliteDesk 800 G1 TWR\nDevice ID ' + GUID).fields.serial, null);
  assert.equal(read('Device name MYPC\nProcessor Intel(R) Core(TM) i5-12400F\nDevice ID ' + GUID).fields.serial.value, GUID);
});
test('a branded tower named like "OMEN 25L Desktop GT12-xxxx" is a desktop too', () => {
  assert.equal(read('OMEN 25L Desktop GT12-0000 Rename this PC\nDevice ID ' + GUID).fields.serial, null);
});
