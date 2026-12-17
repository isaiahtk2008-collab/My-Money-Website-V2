// Run with: node tests/finder-price-targets-group.test.mjs
// Grouping behind the Finder's collapsible Price targets page: type > brand > models.
import fs from 'node:fs'; import assert from 'node:assert/strict';
const src = fs.readFileSync(new URL('../finder-portal/finder-app.js', import.meta.url), 'utf8');
const a = src.indexOf('function guideBrand'), b = src.indexOf('async function priceTargets');
const { guideBrand, groupGuide } = new Function(src.slice(a, b) + '\nreturn { guideBrand, groupGuide };')();
let n = 0; const t = (name, f) => { f(); n++; console.log('ok -', name); };
t('brands come from the first word, with the known aliases', () => {
  const m = { 'iPhone 13': 'Apple', 'MacBook Air M1': 'Apple', 'AirPods Pro 2': 'Apple', 'Samsung Galaxy S23': 'Samsung', 'Galaxy S23': 'Samsung', 'Pixel 8': 'Google', 'Google Pixel 8': 'Google', 'Surface Laptop 4 (i5)': 'Microsoft', 'Microsoft Surface Pro 8': 'Microsoft', 'ASUS TUF Gaming F15 (RTX 4050)': 'ASUS', 'HP Victus 15 (RTX 4050)': 'HP', 'hp omen 15': 'HP', 'MSI Katana GF66 (RTX 3060)': 'MSI', 'Dell G15 (RTX 4060)': 'Dell', 'Lenovo LOQ 15 (RTX 4050)': 'Lenovo', 'PS5 disc': 'Sony', '': 'Other' };
  Object.entries(m).forEach(([k, v]) => assert.equal(guideBrand(k), v, k));
});
t('types come in a fixed order, brands A to Z, models keep the guide order', () => {
  const g = groupGuide([{ n: 'Dell G15', k: 'PC / Laptop' }, { n: 'iPhone 14', k: 'Phone' }, { n: 'ASUS TUF A15', k: 'PC / Laptop' }, { n: 'AirPods Pro', k: 'Accessory' }, { n: 'iPhone 12', k: 'Phone' }, { n: 'Acer Nitro 5', k: 'PC / Laptop' }, { n: 'ASUS ROG Strix', k: 'PC / Laptop' }]);
  assert.deepEqual(g.map(x => x.label), ['Phones', 'Laptops', 'Accessories']);
  assert.deepEqual(g[1].brands.map(x => x.b), ['Acer', 'ASUS', 'Dell']);
  assert.deepEqual(g[1].brands[1].list.map(x => x.n), ['ASUS TUF A15', 'ASUS ROG Strix']);
  assert.deepEqual(g[0].brands[0].list.map(x => x.n), ['iPhone 14', 'iPhone 12']);
});
t('desktops get their own section, told apart by name, and laptops stay laptops', () => {
  const g = groupGuide([{ n: 'HP Omen GT12 Gaming PC (RTX 3060)', k: 'PC / Laptop' }, { n: 'HP Omen 16 (RTX 4060)', k: 'PC / Laptop' }, { n: 'Dell Optiplex Desktop Tower', k: 'PC / Laptop' }, { n: 'RTX 3060 laptop', k: 'PC / Laptop' }, { n: 'iPhone 12', k: 'Phone' }, { n: 'Custom Gaming PC (RTX 2060)', k: 'Accessory' }]);
  assert.deepEqual(g.map(x => x.label), ['Phones', 'Laptops', 'Desktops', 'Accessories']);
  assert.deepEqual(g[1].brands.flatMap(b => b.list.map(x => x.n)).sort(), ['HP Omen 16 (RTX 4060)', 'RTX 3060 laptop']);
  assert.deepEqual(g[2].brands.flatMap(b => b.list.map(x => x.n)).sort(), ['Dell Optiplex Desktop Tower', 'HP Omen GT12 Gaming PC (RTX 3060)']);
});
t('empty types are left out and an unknown type still shows', () => {
  const g = groupGuide([{ n: 'Thing', k: 'Gadget' }, { n: 'iPhone 12', k: 'Phone' }]);
  assert.deepEqual(g.map(x => x.label), ['Phones', 'Gadget']);
  assert.deepEqual(groupGuide([]), []);
});
t('every model lands in exactly one group', () => {
  const items = ['ASUS A', 'ASUS B', 'Dell C', 'iPhone 1', 'Pixel 2', 'Mystery'].map((x, i) => ({ n: x, k: i % 2 ? 'Phone' : 'PC / Laptop' }));
  const out = groupGuide(items).flatMap(k => k.brands.flatMap(b => b.list));
  assert.equal(out.length, items.length);
});
console.log(n + ' passed');
