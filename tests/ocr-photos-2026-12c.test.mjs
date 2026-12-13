// Run with: node --test tests/ocr-photos-2026-12c.test.mjs
// Wealthsimple e-Transfer card, Intel Iris graphics, battery-report noise, phantom screen size, doubled ASUS code. All data here is made up.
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
const card = (amt, extra = '') => `ALEX Q SAMPLE\nInterac e-Transfer Chequing + Wealthsimple Chequing\nFrom\nTo\nStatus\nDate\nAmount\n${amt}\nChequing » Wealthsimple Chequing\nALEX Q SAMPLE\nsomeone@example.com\nCompleted\nDecember 3, 2026\n${amt}${extra}`;
test('Wealthsimple transfer sent: amount, name, date, direction; email never copied', () => {
  const r = read(card('—$120.00 CAD')), f = r.fields;
  assert.deepEqual([f.payAmount.value, f.payParty.value, f.payDate.value, f.payDirection.value], [120, 'Alex Q Sample', '2026-12-03', 'sent']);
  assert.ok(!JSON.stringify(r).includes('example.com'));
});
test('Wealthsimple money received is not marked as sent', () => {
  const f = read(card('+$120.00 CAD')).fields;
  assert.equal(f.payAmount.value, 120);
  assert.equal(f.payDirection, null);
});
test('two different amounts are never guessed between', () => {
  assert.equal(read(card('-$120.00 CAD', '\n-$95.00 CAD')).fields.payAmount, null);
});
test('a list of several transfers is left alone', () => {
  assert.equal(read(card('-$120.00 CAD') + '\nInterac e-Transfer\n-$40.00 CAD').fields.payAmount, null);
});
test('Intel Iris graphics with (R) are read', () => {
  assert.equal(read('Graphics card\nIntel(R) Iris(R) Xe Graphics').fields.gpu1.value, 'Intel Iris Xe Graphics');
  assert.equal(read('Intel(R) Iris(R) Plus Graphics').fields.gpu1.value, 'Intel Iris Plus Graphics');
});
test('battery report: a stray number after mWh adds no second cycle count', () => {
  const notes = read('Battery report\nDESIGN CAPACITY 45,000 mWh 77 zy\nFULL CHARGE CAPACITY 36,000 mWh\nCYCLE COUNT 150').notes.map(n => n.text);
  assert.deepEqual(notes.filter(n => n.startsWith('Cycle')), ['Cycle count 150']);
});
test('a stray quote mark is not a 41-inch screen, but a real size still reads', () => {
  assert.equal(read('About phone\n41" Pixel 9').fields.screen, null);
  assert.equal(read('Display 15.6"').fields.screen.value, '15.6-inch');
});
test('ASUS doubled model code collapses even with one look-alike misread', () => {
  assert.equal(read('DESKTOP-ABC1234\nVivoBook_ASUSLaptop S5402ZA_S54027A').fields.model.value, 'VivoBook_ASUSLaptop S5402ZA');
});
