// Run with: node tests/finder-screenshot-reader.test.mjs
// Real text read (by the portal's own screenshot reader) from 11 Facebook Marketplace phone screenshots (Dec 2026): laptops, gaming PCs and phones.
// Seller names, the phone number and the street address in them are made up. Checks that the rules fill in the right boxes from that text.
import vm from 'node:vm'; import fs from 'node:fs'; import assert from 'node:assert/strict';
const win = {}; vm.runInNewContext(fs.readFileSync(new URL('../finder-portal/finder-app.js', import.meta.url), 'utf8'), { window: win, console, navigator: {}, document: {}, localStorage: {}, sessionStorage: {} });
const P = (txt, o) => JSON.parse(JSON.stringify(win.FinderApp.parse(txt, Object.assign({ year: 2026 }, o)))); let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok -', name); };
const shots = JSON.parse(fs.readFileSync(new URL('./fixtures/finder-screenshots-2026-12.json', import.meta.url), 'utf8'));

t('each of the 11 real screenshots fills in what the listing shows', () => {
  for (const s of shots) { const got = P(s.text); for (const [k, v] of Object.entries(s.expect)) assert.equal(got[k], v, 'screenshot ' + s.shot + ', ' + k + ': ' + JSON.stringify(got)); }
});
t('the name is the title above the price, never the status bar or the photo', () => {
  for (const s of shots) { const m = P(s.text).model || ''; assert.ok(/[A-Za-z]{3,}/.test(m) && !/^\d{1,2}:\d\d|^[xX] ?[Qq]\b/.test(m), 'screenshot ' + s.shot + ': ' + m); }
});
t('warnings: brand new account, shop wording, refurbished; nothing flagged on a clean listing', () => {
  const by = n => P(shots[n - 1].text).flags || [];
  assert.match(by(9).join(' '), /joined Facebook in 2026/);
  assert.match(by(5).join(' '), /shop or store/);
  assert.match(by(10).join(' '), /refurbished/);
  for (const n of [1, 3, 4, 6, 7, 8, 11]) assert.deepEqual(by(n), [], 'screenshot ' + n);
  assert.deepEqual(P(shots[8].text, { year: 2027 }).flags || [], []);
});
t('notes: battery, pickup area, seller rating', () => {
  assert.match((P(shots[0].text).notes || []).join(' '), /Battery health: 82%.*4\.6 from 88 reviews/);
  assert.match((P(shots[2].text).notes || []).join(' '), /pickup is St George station in the Annex/);
  assert.match((P(shots[8].text).notes || []).join(' '), /pickup is Vaughn/);
});
t('a computer with two drives keeps each size with its own drive type', () => {
  assert.equal(P('Gaming PC\n$500\n256gb SSD\n1TB hard drive').drives, '256GB SSD + 1TB HDD');
  assert.equal(P('Gaming PC\n$500\n"1tb Hard drive"\n256gb SSD').drives, '1TB HDD + 256GB SSD');
  assert.equal(P('Gaming PC\n$500\n512GB NVMe SSD').drives, undefined);
});
t('graphics card is found through trademark signs and line breaks; "16.0 GB" is 16GB', () => {
  assert.equal(P('Laptop\n$700\nGraphics: NVIDIA® GeForce RTX™ 3050 with 6 GB GDDR6').gpu1, 'RTX 3050');
  assert.equal(P('Laptop\n$700\nIntel Core i5-11400H and NVIDIA GeForce RTX\n3050 graphics').gpu1, 'RTX 3050');
  assert.equal(P('Laptop\n$700\nRAM: 16.0 GB 3200 MT/s').ram, '16GB');
  assert.equal(P('Laptop\n$700\nMemory: 8 GB DDR5 Memory\nStorage: 512GB PCIe NVMe SSD').ram, '8GB');
});
t('a colour word inside a game name is not the colour', () => {
  assert.equal(P('Gaming PC\n$550\n50-60 Fps High settings Red dead redemption 2').color, undefined);
  assert.equal(P('Gaming PC\n$550\nBlack, white fans').color, 'Black');
});
t('links wrapped over several lines never add details', () => {
  const r = P('Laptop\n$700\nhttps://www.bestbuy.ca/en-ca/product/acer\n-nitro-v-15-6-165hz-gaming-laptop-amd-ryzen-5\n-7535hs-8gb-ddr5-5 12gb-ssd-rtx-3050-windows\n-11-black/19274603');
  assert.deepEqual([r.color, r.gpu1, r.storageGb], [undefined, undefined, undefined]);
});
t('prices: a model name is not a price, "350$" works, the old struck-through price is skipped, the Best Buy price is not the price', () => {
  assert.equal(P('Used s22 ultra 128gb. Sold as is.\n350$').price, '350');
  assert.equal(P('ASUS TUF Gaming Laptop\n$599 $630\nHas 16GB').price, '599');
  assert.equal(P('Phone\n$500 $550').price, '500');
  assert.equal(P('Laptop thing\n$700\nSame one is $1,099 at Best Buy.').price, '700');
});
t('condition: "bought it brand new" is history; "minor cosmetic damages" is not like new; "good working condition" is good', () => {
  assert.equal(P('Laptop\n$500\nBought this brand new from Best Buy in 2020. Works great.').cond, 'Used - Good');
  assert.equal(P('Laptop\n$500\nMinor cosmetic damages shown in pictures, laptop screen is in perfect condition.').cond, 'Used - Good');
  assert.equal(P('Laptop\n$500\nIn good working condition with original adapter.').cond, 'Used - Good');
  assert.equal(P('Laptop\n$500\nAlmost new, barely used.').cond, 'Used - Like New');
});
t('charger: "comes with" counts, "I also have the charger for $50 extra" does not', () => {
  assert.equal(P('Laptop\n$500\nComes with\noriginal charger and box.').charger, 'Yes');
  assert.equal(P('Laptop\n$500\nw/ Charger').charger, 'Yes');
  assert.equal(P('Laptop\n$500\nI also have the original Apple charger and cable if you want it, take both for $550.').charger, undefined);
  assert.equal(P('Laptop\n$500\nNo charger.').charger, 'No');
});
t('screen size and refresh rate', () => {
  assert.equal(P('Acer Nitro V 15.6" 165Hz Gaming Laptop\n$700').screenSize, '15.6", 165Hz');
  assert.equal(P('MacBook Air 13” 2020\n$600').screenSize, '13"');
  assert.equal(P('Pixel 9 Pro XL\n$500\n120Hz').screenSize, undefined);
});
t('phone numbers: sellers hide them with letters between the digits', () => {
  assert.equal(P('MacBook\n$550\nInterested can DM me or can reach at\n647x555x0100.').phone, '647-555-0100');
  assert.equal(P('MacBook\n$550\n(416) 555-0100').phone, '416-555-0100');
  assert.equal(P('MacBook\n$550\n4165550100').phone, '416-555-0100');
  assert.equal(P('MacBook\n$550\nSerial 1234567890').phone, undefined);
});
t('a street address is picked up; a pickup area is only a note', () => {
  const a = P('Laptop\n$500\nPickup only\n101 pape avenue toronto'); assert.equal(a.address, '101 Pape Avenue Toronto'); assert.equal(a.notes, undefined);
  const b = P('Laptop\n$500\nPickup in Vaughn'); assert.equal(b.address, undefined); assert.deepEqual(b.notes, ['The seller says pickup is Vaughn.']);
});
t('seller name: short surnames, avatar letters in front, nothing made up', () => {
  assert.equal(P('Laptop\n$500\nSeller > See reviews\nRonald Lu\n5.0 (8) Follow').seller, 'Ronald Lu');
  assert.equal(P('Laptop\n$500\nSeller >\nBn Victor Sample\nJoined Facebook in 2009').seller, 'Victor Sample');
  assert.equal(P('Laptop\n$500\nSeller >\nJoined Facebook in 2009\nActive seller').seller, undefined);
});
t('an emoji in the name is dropped, including the letters it was misread as', () => {
  assert.equal(P('MacBook \u{1F4BB} Air M1 2020 Space Grey\n$550').model, 'MacBook Air M1 2020 Space Grey');
  assert.equal(P('MacBook MX Air M1 2020 Space Grey\n$550').model, 'MacBook Air M1 2020 Space Grey');
});
t('a name cut short with "..." is finished from the description', () => {
  assert.equal(P('Rose Gold - MacBook Air M1 2020 13”\n8GB & 256GB SSD w/ Charger 82% B...\n$550\nDescription\nRose Gold - MacBook Air M1 2020 13” 8GB &\n256GB SSD w/ Charger 82% Battery').model, 'Rose Gold - MacBook Air M1 2020 13” 8GB & 256GB SSD w/ Charger 82% Battery');
  assert.equal(P('Acer Nitro V Gaming Laptop - 8GB...\n$700').model, 'Acer Nitro V Gaming Laptop - 8GB');
});
t('startAtTitle drops the status bar and photo text above the name, and only that', () => {
  const L = (text, x0, y0, y1) => ({ text, bbox: { x0, y0, x1: x0 + 300, y1 } });
  const lines = [L('11:31 GED', 40, 10, 40), L('WHEE MEE GREENE ER', 14, 421, 450), L('DYJIgGETCEAEER BL EER', 3, 576, 606), L('ASUS TUF Gaming Laptop', 20, 780, 810), L('$599 $630', 20, 820, 843), L('Description', 20, 900, 930)];
  assert.equal(win.FinderApp.top(lines, 'raw'), 'ASUS TUF Gaming Laptop\n$599 $630\nDescription');
  assert.equal(win.FinderApp.top([L('no price here', 10, 10, 30)], 'raw'), 'raw');
  assert.equal(win.FinderApp.top([L('$550', 20, 10, 30)], 'raw'), 'raw');
});
t('old behaviour stays: empty or junk text gives nothing and never throws', () => { assert.deepEqual(P(''), {}); assert.deepEqual(P(null), {}); P('\u{1F600}\u{1F600} \n\n  $'); });
console.log('\n' + n + ' screenshot reader tests passed');
