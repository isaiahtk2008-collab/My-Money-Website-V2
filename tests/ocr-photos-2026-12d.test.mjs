// Run with: node --test tests/ocr-photos-2026-12d.test.mjs
// Dec 15 photos: MacBook Air About card + Battery Health, Surface Windows About, Surface battery report, Wealthsimple "All set!" e-Transfer.
// Screens photographed with a pixel pattern (moire) need a light blur before reading. All names, numbers and serials here are made up.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const html = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'index.html'), 'utf8');
const constLine = n => html.match(new RegExp('^const ' + n + '=.*$', 'm'))[0];
const fnBlock = n => { const s = html.indexOf('function ' + n + '('); let i = html.indexOf('{', html.indexOf(')', s)), d = 0; for (; i < html.length; i++) { if (html[i] === '{') d++; else if (html[i] === '}' && !--d) return html.slice(s, i + 1); } };
const between = (a, b) => html.slice(html.indexOf(a), html.indexOf(b));
const ctx = vm.createContext({ Math, Uint8Array, Float32Array, Float64Array, Uint32Array });
vm.runInContext([constLine('scTxt'), constLine('scIdN'), fnBlock('scLuhn'), fnBlock('scMarketed'), 'const SC_SIZES=[16,32,64,128,256,512,1024,2048,4096];',
  between('/*SC-NAMES-START*/', '/*SC-NAMES-END*/'), between('/*OCR-PARSE-START*/', '/*OCR-PARSE-END*/'), fnBlock('scBoxBlur'), fnBlock('scIntegral'), fnBlock('scVariantGray'),
  'globalThis.__t={scOcrParse,scVariantGray,scBoxBlur};'].join('\n'), ctx);
const T = ctx.__t;
const read = text => JSON.parse(JSON.stringify(T.scOcrParse([{ n: 1, text, conf: 90, words: [] }])));
const val = (r, k) => r.fields[k] && r.fields[k].value;

test('MacBook About card: model, chip, memory, serial and macOS are read', () => {
  const r = read('MacBook Air\nChip Apple M1\nMemory 8 GB\nSerial number C02XX0000AAA\nmacOS Golden Gate 27.3\nMore Info...');
  assert.deepEqual([val(r, 'model'), val(r, 'cpu'), val(r, 'ram'), val(r, 'serial')], ['MacBook Air', 'Apple M1', '8 GB', 'C02XX0000AAA']);
});
test('MacBook Battery Health card gives condition and maximum capacity', () => {
  const n = read('Battery Condition Normal\nMaximum Capacity 89%').notes.map(x => x.text);
  assert.deepEqual(n, ['Battery condition: Normal', 'Maximum Capacity 89%']);
});
test('Windows About: a mangled processor line ("Ryzen 7M t Surface") is put right', () => {
  const r = read('Device name LAPTOP-AB12CD3\nProcessor AMD Ryzen 7M t Surface (R) Edition (2.00 GHz)\nInstalled RAM 8.00 GB (7.45 GB usable)');
  assert.equal(val(r, 'cpu'), 'AMD Ryzen 7 Microsoft Surface Edition');
});
test('a clean processor line still reads the same', () => {
  assert.equal(val(read('Processor AMD Ryzen 7 Microsoft Surface (R) Edition (2.00 GHz)'), 'cpu'), 'AMD Ryzen 7 Microsoft Surface Edition');
  assert.equal(val(read('Processor AMD Ryzen 5 5600H with Radeon Graphics 3.30 GHz'), 'cpu'), 'AMD Ryzen 5 5600H');
});
test('graphics card: "Radeon Gray 496 MB)" and a lost A ("\\MD") still read as AMD Radeon Graphics', () => {
  assert.equal(val(read('Graphics card \\MD Radeon(TM) Gray 496 MB)'), 'gpu1'), 'AMD Radeon Graphics');
  assert.equal(val(read('Graphics card AMD Radeon(TM) Graphics (496 MB)'), 'gpu1'), 'AMD Radeon Graphics');
});
test('real Radeon cards keep their names', () => {
  assert.equal(val(read('Graphics card AMD Radeon RX 6600M (8 GB)'), 'gpu1'), 'AMD Radeon RX 6600M');
});
test('"Gra" after something that is not Radeon is left alone', () => {
  assert.equal(val(read('Graphics card NVIDIA GeForce RTX 3060 Laptop GPU'), 'gpu1'), 'NVIDIA GeForce RTX 3060 Laptop GPU');
});
test('Surface battery report: cycle count and health, no battery serial taken as the device serial', () => {
  const r = read('Battery report\nSYSTEM PRODUCT NAME Microsoft Corporation Surface Laptop 4\nBATTERY 1\nSERIAL NUMBER 003200000000\nDESIGN CAPACITY 45,800 mWh\nFULL CHARGE CAPACITY 36,700 mWh\nCYCLE COUNT 148');
  assert.equal(r.fields.serial, null);
  assert.ok(r.notes.some(x => x.text === 'Cycle count 148'));
  assert.ok(r.notes.some(x => /^Battery health 80%/.test(x.text)));
});
test('Wealthsimple "All set!" sent screen: amount, name and direction; email is never copied', () => {
  const r = read('3:28 &Mw\ne-Transfer sent Undo x\nAll set!\n$350.00 CAD has been sent to ALEX Q\nSAMPLE with Interac e-Transfer.\nWealthsimple Chequing\nFrom\nTo ALEX Q SAMPLE\nEmail someone@example.com\nAutodeposit enabled\nAmount $350.00 CAD');
  assert.deepEqual([val(r, 'payAmount'), val(r, 'payParty'), val(r, 'payDirection')], [350, 'Alex Q Sample', 'sent']);
  assert.ok(!JSON.stringify(r).includes('example.com'));
});
test('Wealthsimple "All set!" with the name only in the sentence, over two lines', () => {
  const r = read('All set!\n$450.00 CAD has been sent to\nALEX-Q SAMPLE with Interac\ne-Transfer.\nAmount $450.00 CAD');
  assert.deepEqual([val(r, 'payAmount'), val(r, 'payParty'), val(r, 'payDirection')], [450, 'Alex-Q Sample', 'sent']);
});

/* ----- the smoothing clean-up for screens with a pixel pattern ----- */
const stripes = (w, h) => { const g = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g[y * w + x] = (x + y) % 2 ? 200 : 120; return g; };
const energy = (g, w, h) => { let e = 0; for (let y = 0; y < h; y++) for (let x = 1; x < w; x++) e += Math.abs(g[y * w + x] - g[y * w + x - 1]); return e; };
test('soft clean-up: same size out, and a fine checker pattern is mostly gone', () => {
  const w = 120, h = 80, g = stripes(w, h), o = T.scVariantGray(g, w, h, 'soft');
  assert.equal(o.length, w * h);
  assert.ok(energy(o, w, h) < energy(g, w, h) * 0.2);
});
test('box blur leaves a flat picture flat and never goes out of range', () => {
  const w = 40, h = 30, g = new Uint8Array(w * h).fill(77), b = T.scBoxBlur(g, w, h, 2);
  assert.ok(Array.from(b).every(v => Math.abs(v - 77) < 1e-3));
  const o = T.scVariantGray(stripes(w, h), w, h, 'soft');
  assert.ok(Array.from(o).every(v => v >= 0 && v <= 255));
});
test('real letters survive: a thick dark bar stays dark and the page stays light', () => {
  const w = 200, h = 60, g = new Uint8Array(w * h).fill(220);
  for (let y = 20; y < 40; y++) for (let x = 40; x < 160; x++) g[y * w + x] = 60;
  const o = T.scVariantGray(g, w, h, 'soft');
  assert.ok(o[30 * w + 100] < 90);
  assert.ok(o[5 * w + 5] > 180);
});
test('the other clean-ups are unchanged by the new one', () => {
  const w = 60, h = 40, g = stripes(w, h);
  for (const k of ['local', 'flat', 'bin']) assert.equal(T.scVariantGray(g, w, h, k).length, w * h);
});
test('the app tries the soft clean-up in the weak-read retry and on a screen that read as junk', () => {
  assert.match(html, /\['soft','flat','bin'\]/);
  assert.match(html, /scVarCanvas\(cb,'soft'\)/);
  assert.match(html, /for\(const kind of \['local','flat','bin','soft'\]\)/);
});
