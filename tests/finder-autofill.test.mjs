// Run with: node tests/finder-autofill.test.mjs  -- checks the rules that read listing text (pasted, screenshot or link preview).
import vm from 'node:vm'; import fs from 'node:fs'; import assert from 'node:assert/strict';
const win = {}; vm.runInNewContext(fs.readFileSync(new URL('../finder-portal/finder-app.js', import.meta.url), 'utf8'), { window: win, console, navigator: {}, document: {}, localStorage: {}, sessionStorage: {} });
const P = win.FinderApp.parse; let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok -', name); };
t('Facebook phone listing: price, kind, storage, color, condition, phone', () => {
  const r = P('iPhone 13 Pro 256GB - Graphite\nCA$480\nListed 3 days ago in Mississauga, ON\nCondition\nUsed - Good\nDescription\nSelling my iPhone 13 Pro, 256GB, graphite. Screen is perfect, no scratches. Call 905-555-0142.');
  assert.equal(r.model, 'iPhone 13 Pro 256GB - Graphite'); assert.equal(r.price, '480'); assert.equal(r.dev, 'Phone'); assert.equal(r.storageGb, '256'); assert.equal(r.color, 'Graphite'); assert.equal(r.phone, '905-555-0142');
});
t('laptop: RAM and storage are kept apart, cpu, gpu, drive type', () => {
  const r = P('Gaming laptop Lenovo Legion\n$1,150\n16GB RAM, 512GB NVMe SSD, Ryzen 7 5800H, RTX 3060. Like new, barely used.');
  assert.deepEqual([r.dev, r.price, r.ram, r.storageGb, r.storageType, r.cpu, r.gpu1, r.cond], ['PC / Laptop', '1150', '16GB', '512', 'NVMe', 'Ryzen 7 5800H', 'RTX 3060', 'Used - Like New']);
});
t('accessory is not mistaken for a phone, TB converts to GB, free is not a price', () => {
  assert.equal(P('iPhone 14 clear case\n$15').dev, 'Accessory');
  assert.equal(P('MacBook Pro 1TB SSD\n$900').storageGb, '1024');
  assert.equal(P('Free\nOld monitor stand').price, undefined);
});
t('conditions: broken parts, sealed, cracked', () => {
  assert.equal(P('PS5 controller\n$20\nFor parts, not working').cond, 'Unusable-Parts');
  assert.equal(P('iPhone 15\n$900\nBrand new sealed').cond, 'New');
  assert.equal(P('Galaxy S22\n$250\nCracked back glass').cond, 'Used - Bad');
});
t('empty or junk text gives nothing and never throws', () => { assert.equal(JSON.stringify(P('')), '{}'); assert.equal(JSON.stringify(P(null)), '{}'); P('😀😀😀 \n\n  $'); });
const pick = (r, ...k) => k.map(x => r[x]);
const is = (txt, keys, want) => assert.equal(JSON.stringify(pick(P(txt), ...keys)), JSON.stringify(want), txt);
t('shorthand specs: "i7 11th gen", "16 gigs ram", "3050ti", "i5 10300H"', () => {
  is('Dell G15 Gaming Laptop\n$650\ni7 11th gen, 16 gigs ram, 1TB SSD, 3050ti, 15.6 120hz', ['cpu', 'ram', 'storageGb', 'gpu1'], ['i7 11th gen', '16GB', '1024', 'RTX 3050 Ti']);
  is('Acer Nitro 5\nCA$550\nIntel Core i5 10300H\nGTX 1650\n8GB DDR4\n256 GB SSD', ['cpu', 'ram', 'storageGb'], ['i5 10300H', '8GB', '256']);
});
t('memory and storage written without labels, and graphics memory is neither', () => {
  is('MacBook Air M1 8GB 256GB\n$500', ['ram', 'storageGb', 'cpu'], ['8GB', '256', 'Apple M1']);
  is('Samsung S23 Ultra 12/256\n$600', ['dev', 'ram', 'storageGb'], ['Phone', '12GB', '256']);
  is('Surface Laptop 4\n$450\n16gb/512gb', ['ram', 'storageGb'], ['16GB', '512']);
  is('ThinkPad\n$400\ni7-1185G7', ['cpu'], ['i7-1185G7']);
  is('Custom PC\n$800\nRyzen 5 3600, RTX 2060 6GB, 16GB DDR4, 1TB NVMe', ['ram', 'storageGb', 'gpu1'], ['16GB', '1024', 'RTX 2060']);
});
t('"not cracked" and "never used for gaming" do not set a wrong condition', () => {
  is('Galaxy S23\n$600\nScreen not cracked, no scratches or dents', ['cond'], [null]);
  is('Pixel 8\n$350\nnever used for gaming, works great', ['cond'], ['Used - Good']);
  is('Pixel 8\n$350\nNo scratches but back is cracked', ['cond'], ['Used - Bad']);
});
t('screenshot clutter is not the name, $1 is not a price, a GPU-like price is not a GPU', () => {
  is('9:41\n5G 82%\n< Marketplace\nHP Pavilion Gaming Laptop\nCA$475', ['model', 'price'], ['HP Pavilion Gaming Laptop', '475']);
  is('Surface Laptop 4\n$1\nasking 450', ['price'], ['450']);
  is('Gaming desktop\n$3050 ti included', ['gpu1'], [null]);
});
t('Marketplace screenshot text: name above the price, Facebook condition field, seller box ignored', () => {
  is('Findfriends 35\nSamsung s24 128GB\n*Refurbished\nCA$400\nListed 5 days ago in Mississauga, ON\nDetails\nCondition Used - like Is Unlocked Yes\nnew (Y/N)\nGot it brand new Refurbished\nSeller information\nRed Green', ['model', 'dev', 'cond', 'color'], ['Samsung s24 128GB *Refurbished', 'Phone', 'Used - Like New', null]);
  is('Samsung ultra 24, 256GB\nCA$660 CA$800\nListed 2 days ago in Guelph, ON\nCondition Used - like\nnew\nIn Titanium\nBlack. Includes the original box.', ['model', 'price', 'dev', 'color', 'originalBox'], ['Samsung ultra 24, 256GB', '660', 'Phone', 'Titanium Black', 'Yes']);
});
t('computer screenshot: words from the photo beside the details are dropped', () => {
  const line = (...w) => ({ words: w.map(([text, x0]) => ({ text, bbox: { x0, y0: 0, x1: x0 + 40, y1: 20 } })) });
  const out = win.FinderApp.column([line(['NNN', 40], ['Pixel', 800], ['8', 860]), line(['RRR', 90], ['CA$300', 801]), line(['Listed', 800], ['a', 850], ['day', 870], ['ago', 900])], 'raw');
  assert.equal(out, 'Pixel 8\nCA$300\nListed a day ago');
  assert.equal(win.FinderApp.column([line(['Pixel', 10])], 'raw'), 'raw');
});
t('desktop Marketplace screenshot: four-line name kept whole, buttons and photo junk dropped', () => {
  const raw = `a
ass
HOO A (5)
.
Google Pixel 10 Pro XL
256GB Obsidian - 100%
Battery Health, With Box
and Case
CA$995 €A$160
Listed a day ago in Mississauga, ON
# Edit »
Details
Condition New
Google Pixel 10 Pro XL in Obsidian with 100%
battery capacity, original box and a protective
case. Or best offer. Extremely good condition
Mark as sold
=
Fd
Mark as pending
Promote now
Q Mississauga - a)
~ B 7
| mm ©
# + : fe +
~ a. 2 B40 wv`;
  const c = win.FinderApp.clean(raw);
  assert.ok(!/mark as|promote|B40|mm/i.test(c));
  const r = P(c);
  assert.equal(r.model, 'Google Pixel 10 Pro XL 256GB Obsidian - 100% Battery Health, With Box and Case'); assert.equal(r.price, '995'); assert.equal(r.dev, 'Phone');
});

t('from bad-read reports: "+ Case" does not make a phone an accessory', () => {
  const r = P(`Google Pixel 10 Pro XL, 256GB,
Porcelain, Android 17, 93% Battery
Health + Case
CA$995 €AST160
Listed 2 days ago in Mississauga, ON
Details
Condition Used - like new
Google Pixel 10 Pro XL in Porcelain (white), 256GB. It's in great shape
and runs the latest Android 17.
Details
Model: Pixel 10 Pro XL
Storage: 256GB.
Colour: Porcelain
Battery health: 93% (Normal), checked in Settings`);
  assert.deepEqual([r.dev, r.price, r.storageGb, r.color], ['Phone', '995', '256', 'Porcelain']); assert.match(r.model, /^Google Pixel 10 Pro XL, 256GB/);
});
t('from bad-read reports: a name made of model codes keeps its first line, and RX 6500M keeps its M', () => {
  const r = P(`HP Victus 15 Laptop - Ryzen 5 5600H,
Radeon RX 6500M 4GB, 8GB RAM,
512GB SSD
CA$575 EAS650 )
Listed 4 days ago in Mississauga, ON
7 Edit [4
Details
Condition Used - like new
A capable HP Victus 15 with dedicated graphics, ready for school,
work and gaming.
Specs:
pecs:
HP Victus 15 (15-fb0xxx series)
AMD Ryzen 5 5600H (6 cores, 12 threads)
AMD Radeon RX 6500M 4GB dedicated graphics (=)
8GB DDR4 RAM (3200 MT/s)
512GB SSD o
15.6" Full HD display =
Backlit keyboard with number pad
Windows e
Original HP 150W charger included`);
  assert.match(r.model, /^HP Victus 15 Laptop - Ryzen 5 5600H/); assert.equal(r.gpu1, 'RX 6500M'); assert.equal(r.dev, 'PC / Laptop'); assert.equal(r.price, '575');
});

console.log('\n' + n + ' autofill tests passed');
