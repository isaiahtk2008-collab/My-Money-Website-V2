// Run with: node tests/finder-guide-amount.test.mjs
// The line under a lead's price: how far over or under the price guide it is, measured from the top of the guide.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../finder-portal/finder-app.js', import.meta.url), 'utf8');
const grab = (start, end) => { const a = src.indexOf(start), b = src.indexOf(end, a); assert.ok(a >= 0 && b > a, 'could not find ' + start); return src.slice(a, b); };
const code = [
  grab('const normG', '// Match words made from a model name'),
  grab('const priceOf', 'const safeUrl')
].join('\n');
const h = (tag, attrs, ...kids) => ({ tag, cls: attrs && attrs.class, text: kids.join('') });
const make = new Function('h', 'G', code + '\nreturn { verdictFor, verdictLine };');
const G = { items: [{ n: 'Pixel 9 Pro', a: ['pixel 9 pro'], lo: 325, hi: 350, k: 'Phone' }] };
const { verdictFor, verdictLine } = make(h, G);
const lead = (model, price) => ({ Model: model, 'Asking Price': String(price) });
const line = (model, price) => { const f = lead(model, price); return verdictLine(f, verdictFor(f)); };

assert.deepEqual(line('Google Pixel 9 Pro', 300), { tag: 'div', cls: 'verdict under', text: '$50 under guide' }, 'below the bottom: measured from the top');
assert.equal(line('Google Pixel 9 Pro', 340).text, '$10 under guide', 'inside the range now shows an amount');
assert.equal(line('Google Pixel 9 Pro', 350).text, 'At guide');
assert.deepEqual(line('Google Pixel 9 Pro', 535), { tag: 'div', cls: 'verdict over', text: '$185 over guide' }, 'over is unchanged');
assert.deepEqual(line('Dell XPS 13 9305 Laptop', 300), { tag: 'div', cls: 'verdict none', text: 'No guide match' }, 'priced but no guide line');
assert.equal(line('Dell XPS 13 9305 Laptop', ''), null, 'no price and no guide: nothing shown');
assert.equal(line('Google Pixel 9 Pro', ''), null, 'no price: nothing shown');
console.log('finder guide amount tests passed');
