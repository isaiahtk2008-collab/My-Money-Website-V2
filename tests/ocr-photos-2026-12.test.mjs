// Run with: node --test tests/ocr-photos-2026-12.test.mjs
// Reading rules added from the December 2026 photos (Pixel 9 Pro XL, MacBook Air, HP Victus). All identifiers here are made up.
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
const ctx = vm.createContext({});
vm.runInContext([constLine('scTxt'), constLine('scIdN'), fnBlock('scLuhn'), fnBlock('scMarketed'), 'const SC_SIZES=[16,32,64,128,256,512,1024,2048,4096];',
  between('/*SC-NAMES-START*/', '/*SC-NAMES-END*/'), between('/*OCR-PARSE-START*/', '/*OCR-PARSE-END*/'), fnBlock('scEidRepair'), fnBlock('scInkGray'), fnBlock('scNumberPick'), fnBlock('scDeviceBox'),
  'globalThis.__t={scOcrParse,scEidClean,scEidRepair,scNumberPick,scDeviceBox,scInkGray};'].join('\n'), ctx);
const T = ctx.__t;
const read = text => JSON.parse(JSON.stringify(T.scOcrParse([{ n: 1, text, conf: 90, words: [] }])));
// a made-up EID that really has a 5 in it and passes the check
const body = '890443211100220533004455667788';
const EID = body + String(98n - (BigInt(body) * 100n) % 97n).padStart(2, '0');

test('Pixel names keep every suffix, storage "GB total" and battery capacity are read', () => {
  assert.equal(read('Model\nPixel 9 Pro XL').fields.model.value, 'Pixel 9 Pro XL');
  assert.equal(read('Storage\n15 GB used 128 GB total').fields.storage.totalGB, 128);
  assert.ok(read('Battery health\nBattery capacity\n95%').notes.some(n => n.text === 'Maximum Capacity 95%'));
});
test('EID repair: a 5 read as 6 is put back only when exactly one change passes; a good or hopeless value is left alone', () => {
  assert.ok(T.scEidClean(EID));
  const i = EID.indexOf('5'), bad = EID.slice(0, i) + '6' + EID.slice(i + 1);
  const fixed = T.scEidRepair(bad);
  assert.ok(fixed === null || T.scEidClean(fixed));
  assert.equal(T.scEidRepair(EID), null);
  assert.equal(T.scEidRepair('12345'), null);
});
test('long numbers need two agreeing readings', () => {
  assert.equal(T.scNumberPick(['1']), null);
  assert.equal(T.scNumberPick(['1', '2']), null);
  assert.equal(T.scNumberPick(['1', '2', '1']), '1');
});
test('MacBook two-column page: lone "8GB" is the memory, and an Apple serial has no letter O', () => {
  const r = read('MacBook Air\nName\nChip\nMemory\nSerial number\nApple M1\n8GB\nSerial number CO2ABC12Q6LX');
  assert.equal(r.fields.ram.value, '8 GB');
  assert.equal(r.fields.serial.value, 'C02ABC12Q6LX');
});
test('HP Victus: long model name, Radeon(TM) card and battery report', () => {
  assert.equal(read('SYSTEM PRODUCT NAME HP Victus by HP Gaming Laptop 15-fbOxxx').fields.model.value, 'Victus 15-fb0xxx');
  assert.equal(read('Graphics card AMD Radeon(TM) RX 6500M (4 GB)').fields.gpu1.value, 'AMD Radeon RX 6500M');
  assert.ok(read('Battery report\nDESIGN CAPACITY 46,153 mWh\nFULL CHARGE CAPACITY. 46,153 mWh').notes.some(n => n.text.startsWith('Battery health 100%')));
});
test('phone finder: a tall cool dark block on warm wood is found; plain wood is not', () => {
  const w = 100, h = 150, px = new Uint8Array(w * h * 4);
  const paint = on => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px.set(on && x >= 30 && x < 70 && y >= 30 && y < 120 ? [30, 35, 55, 255] : [170, 120, 80, 255], (y * w + x) * 4); };
  paint(true); const b = T.scDeviceBox(px, w, h); assert.ok(b && Math.abs(b.x0 - 0.3) < 0.02 && Math.abs(b.y1 - 0.8) < 0.02);
  paint(false); assert.equal(T.scDeviceBox(px, w, h), null);
});
