// Run with: node tests/finder-guide-bulk-add.test.mjs
// "Add many" on the admin Price guide: pasted lines become rows to review (ready / check / dup / bad).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../finder-portal/finder-app.js', import.meta.url), 'utf8');
const grab = (start, end) => { const a = src.indexOf(start), b = src.indexOf(end, a); assert.ok(a >= 0 && b > a, 'could not find ' + start); return src.slice(a, b); };
const code = [grab('const normG', 'function guideFor'), grab('function matchWords', '/* ---------- bulk add'), grab('const BULK_MAX', 'function cadR')].join('\n');
const { parseBulkModels, bulkTail } = new Function(code + '\nreturn { parseBulkModels, bulkTail };')();

const guide = [
  { n: 'Samsung Galaxy S25', a: ['s25'] }, { n: 'Samsung S25+', a: ['s25+', 's25 plus'] },
  { n: 'Google Pixel 9 Pro', a: ['pixel 9 pro'] }
];
const one = (text, ex = guide) => { const r = parseBulkModels(text, ex); assert.equal(r.length, 1, 'one row for: ' + text); return r[0]; };

// 1. the basic line, with numbers inside the name left alone
let r = one('Samsung Galaxy S26 500-550');
assert.deepEqual([r.n, r.lo, r.hi, r.k, r.status, r.low], ['Samsung Galaxy S26', 500, 550, 'Phone', 'ready', false]);
assert.deepEqual(r.a, ['s26']);
r = one('Google Pixel 11 450'); assert.deepEqual([r.n, r.lo, r.hi], ['Google Pixel 11', 450, 450], 'a single price');
r = one('Google Pixel 11'); assert.equal(r.status, 'bad', 'a bare 11 in the name is not a price');
r = one('Google Pixel 11 $450 - $500'); assert.deepEqual([r.n, r.lo, r.hi], ['Google Pixel 11', 450, 500], 'dollar signs and spaced dash');
r = one('Desktop Gaming PC (RTX 4060) 1,100 to 1,200'); assert.deepEqual([r.n, r.lo, r.hi, r.k], ['Desktop Gaming PC (RTX 4060)', 1100, 1200, 'PC / Laptop'], 'thousands commas and "to"');
// 2. flags and notes
r = one('Samsung Galaxy S26 Ultra 800-900 low'); assert.equal(r.low, true); assert.equal(r.hi, 900);
r = one('Samsung Galaxy S26 Ultra 800-900 low priority'); assert.equal(r.low, true);
r = one('Pixel 11 450-500 "screen burn is common"'); assert.equal(r.note, 'screen burn is common');
// 3. comma format (name, type, brand, price, low) and the sheet's tab-separated column order
r = one('Samsung Galaxy S26, Phone, Samsung, 500-550, low'); assert.deepEqual([r.n, r.lo, r.hi, r.k, r.low, r.note], ['Samsung Galaxy S26', 500, 550, 'Phone', true, ''], 'brand column is not turned into a note');
r = one('Pixel 11, 450, 500'); assert.deepEqual([r.lo, r.hi], [450, 500], 'low and high in separate cells');
r = one('Asus Vivobook 16\t300\t350\tPC / Laptop\tvivobook 16\tOLED\tyes'); assert.deepEqual([r.n, r.lo, r.hi, r.k, r.a, r.note, r.low], ['Asus Vivobook 16', 300, 350, 'PC / Laptop', ['vivobook 16'], 'OLED', true]);
assert.equal(parseBulkModels('Model Name\tLow ($)\tHigh ($)\tItem Type\nPixel 11\t450\t500\tPhone', guide).length, 1, 'header row from the sheet is skipped');
// 4. type guessing: unknown types ask instead of guessing
assert.equal(one('MacBook Air M3 700-775').k, 'PC / Laptop');
assert.equal(one('Apple iPhone 15 Pro 600-650').k, 'Phone');
assert.equal(one('Samsung Galaxy Watch 6 120-150').k, 'Accessory');
r = one('Mystery Gadget 100-150'); assert.deepEqual([r.status, r.k], ['check', ''], 'unknown type needs a pick');
// 5. already in the guide, by name or by match words; and repeats inside the paste
assert.equal(one('Samsung Galaxy S25 400-450').status, 'dup');
assert.equal(one('samsung galaxy s25 400-450').status, 'dup', 'case does not matter');
r = one('Galaxy S25 400-450'); assert.equal(r.status, 'dup'); assert.match(r.why, /Samsung Galaxy S25/);
assert.equal(one('Samsung S25 Plus 425-500').status, 'dup', 'plus = +');
assert.equal(one('Google Pixel 9 450-500').status, 'ready', 'Pixel 9 is not Pixel 9 Pro');
const rep = parseBulkModels('Samsung Galaxy S26 500-550\nSamsung Galaxy S26 510-560\nSamsung S26+ 550-600', guide);
assert.deepEqual(rep.map(x => x.status), ['ready', 'dup', 'ready'], 'second copy in the same paste is skipped');
// 6. bad rows never get through
for (const t of ['500-550', 'Pixel 12 600-500', 'Pixel 12 99999', 'x'.repeat(81) + ' 100-200']) assert.equal(one(t).status, 'bad', t.slice(0, 30));
// 7. blank lines and Windows line endings
const many = parseBulkModels('\r\nSamsung Galaxy S26 500-550\r\n\r\nPixel 11 450-500\r\n', guide);
assert.deepEqual(many.map(x => x.n), ['Samsung Galaxy S26', 'Pixel 11']);
assert.deepEqual(many.map(x => x.line), [2, 4]);
// 8. markup in a pasted name stays plain text (the screen builds it with text nodes only)
r = one('<img src=x onerror=alert(1)> Phone 100-200'); assert.ok(r.n.indexOf('<img') === 0);
assert.ok(!/innerHTML/.test(grab('function guideEditor', 'function checklistPanel').split('Add many models')[1] || ''), 'the Add many screen never uses innerHTML');
console.log('finder guide bulk add tests passed');
