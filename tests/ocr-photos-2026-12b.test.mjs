// Run with: node --test tests/ocr-photos-2026-12b.test.mjs
// Reading rules from later December 2026 photos (MacBook Neo, Device Manager, Pixel battery health). No real identifiers here.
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
  between('/*SC-NAMES-START*/', '/*SC-NAMES-END*/'), between('/*OCR-PARSE-START*/', '/*OCR-PARSE-END*/'), fnBlock('scDarkBox'),
  'globalThis.__t={scOcrParse,scDarkBox};'].join('\n'), ctx);
const T = ctx.__t;
const read = text => JSON.parse(JSON.stringify(T.scOcrParse([{ n: 1, text, conf: 90, words: [] }])));

test('MacBook Neo: model, chip on its own line, two-word macOS name', () => {
  const f = read('MacBook Neo\nChip\nApple A18 Pro\nmacOS Golden Gate Version 27.2.1').fields;
  assert.equal(f.model.value, 'MacBook Neo');
  assert.equal(f.cpu.value, 'Apple A18 Pro');
  assert.equal(f.os.value, 'macOS Golden Gate 27.2.1');
});
test('sidebar scraps are dropped from an Apple chip', () => {
  assert.equal(read('Chip Co ) Apple M1').fields.cpu.value, 'Apple M1');
});
test('Device Manager graphics with (TM)', () => {
  const f = read('Display adapters\nAMD Radeon(TM) Graphics\nAMD Radeon(TM) RX 6500M').fields;
  assert.equal(f.gpu2.value, 'AMD Radeon RX 6500M');
});
test('a percent sign read as x under Battery capacity', () => {
  assert.ok(read('Battery capacity\n93x').notes.some(n => n.text === 'Maximum Capacity 93%'));
});
test('dark phone box: finds a tall dark rectangle, ignores a plain picture', () => {
  const w = 100, h = 200, px = new Uint8Array(w * h * 4).fill(180);
  assert.equal(T.scDarkBox(px, w, h), null);
  for (let y = 40; y < 160; y++) for (let x = 25; x < 80; x++) px.fill(20, (y * w + x) * 4, (y * w + x) * 4 + 3);
  assert.ok(T.scDarkBox(px, w, h));
});
