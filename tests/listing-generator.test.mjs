// Run with: node --test tests/listing-generator.test.mjs
// Loads the REAL listing generator out of index.html (fake data only) and proves:
//  - laptop, desktop and phone listings are built in the agreed order: title, hook, Specs, Condition, Great for, closing line
//  - no price, serial number, IMEI, device ID or Notes text ever reaches a listing; "Gaming" never appears in a title
//  - storage is rounded to the marketed size (932GB -> 1TB), desktops get "Power cable" and no Display line, phones always say Unlocked
//  - a dedicated GPU gets the gaming/editing wording, no dedicated GPU gets the school/office wording
//  - a missing field leaves its line out (nothing is invented); Unusable / Parts and a missing name build no listing
//  - the suggested price uses only sold devices with the same model, averages asking and sold prices, and wants 3 sales
//  - the buttons are wired in (item drawer, In stock table, saved-entry screen for phone and PC forms only)
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const html = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'index.html'), 'utf8');
const a = html.indexOf('/*LISTING-GEN-START*/'), b = html.indexOf('/*LISTING-GEN-END*/');
assert.ok(a > 0 && b > a, 'listing generator block not found');
const ctx = vm.createContext({});
vm.runInContext(html.slice(a, b) + '\nglobalThis.__t={lgBuild,lgComps,lgStorage};', ctx);
const { lgBuild, lgComps, lgStorage } = ctx.__t;

const ACER = { kind: 'PC', name: 'Acer Nitro 5 AN515-57', cpu: 'Intel Core i7-11800H (8-core, 2.3 GHz)', gpu: 'NVIDIA GeForce RTX 3050 (4GB)', ram: '16GB', storage: '477GB SSD', screen: '15.6in, 144Hz', condition: 'Used - Like new', charger: 'Yes' };
const TOWER = { kind: 'PC', name: 'Custom PC', cpu: 'AMD Ryzen 5 3600', gpu: 'NVIDIA GeForce RTX 2060', ram: '16GB', storage: '932GB SSD', screen: 'N/A', condition: 'Used - Like new', charger: 'Yes' };
const PHONE = { kind: 'Phone', name: 'Samsung Galaxy S24 Ultra', color: 'Titanium Black', storage: 512, condition: 'Used - Like New', charger: 'Yes', case_: 'Yes', box: 'No' };
const sectionsOf = body => body.split('\n\n').map(p => p.split('\n')[0]);

test('laptop: main version follows the agreed format', () => {
  const r = lgBuild(ACER);
  assert.equal(r.ok, true); assert.equal(r.kind, 'laptop');
  assert.equal(r.main.title, 'Acer Nitro 5 AN515-57 Laptop - Intel Core i7-11800H, RTX 3050, 16GB RAM, 512GB SSD, 15.6"');
  const s = sectionsOf(r.main.body);
  assert.equal(s[1], 'Specs'); assert.equal(s[2], 'Condition'); assert.equal(s[3], 'Great for');
  assert.ok(r.main.body.startsWith('Powered by an Intel Core i7-11800H processor'));
  assert.ok(r.main.body.includes('Processor: Intel Core i7-11800H (8-core, 2.3 GHz)'));
  assert.ok(r.main.body.includes('Graphics: NVIDIA GeForce RTX 3050 (4GB)'));
  assert.ok(r.main.body.includes('Memory: 16GB\nStorage: 512GB SSD\nDisplay: 15.6" 144Hz\nIncludes: Original charger'));
  assert.ok(r.main.body.includes('Excellent. Minimal cosmetic wear, no dents or damage.'));
  assert.ok(r.main.body.includes('Gaming and streaming\nVideo and photo editing\nSchool, work and everyday use'));
  assert.ok(r.main.body.endsWith('Feel free to test it out. Meetups in Mississauga. E-transfer preferred.'));
});
test('laptop: alt version is casual with the same sections', () => {
  const r = lgBuild(ACER);
  assert.equal(r.alt.title, 'Acer Nitro 5 AN515-57 laptop, i7-11800H, RTX 3050, 16GB RAM, 512GB SSD');
  assert.ok(r.alt.body.startsWith('Selling my Acer Nitro 5 AN515-57. The i7-11800H is quick'));
  assert.ok(r.alt.body.includes('i7-11800H\nRTX 3050\n16GB RAM\n512GB SSD\n15.6" 144Hz screen\nOriginal charger included'));
  assert.ok(r.alt.body.endsWith('Feel free to test it out. Meetups in Mississauga, e-transfer preferred.'));
  assert.equal(sectionsOf(r.alt.body).slice(1, 4).join('|'), 'Specs|Condition|Great for');
});
test('desktop: power cable, no Display line, storage rounded, "Desktop" added to the title', () => {
  const r = lgBuild(TOWER);
  assert.equal(r.kind, 'desktop');
  assert.equal(r.main.title, 'Custom Desktop PC - AMD Ryzen 5 3600, RTX 2060, 16GB RAM, 1TB SSD');
  assert.ok(r.main.body.includes('Storage: 1TB SSD\nIncludes: Power cable'));
  assert.ok(!/Display:/.test(r.main.body) && !/Original charger/.test(r.main.body));
  assert.ok(r.main.body.includes('Work, school and everyday use'));
  assert.ok(r.alt.body.includes('Power cable included'));
});
test('phone: always Unlocked, Includes from the Yes answers only, no RAM or processor invented', () => {
  const r = lgBuild(PHONE);
  assert.equal(r.kind, 'phone');
  assert.equal(r.main.title, 'Samsung Galaxy S24 Ultra 512GB - Titanium Black, Unlocked');
  assert.ok(r.main.body.includes('Model: Samsung Galaxy S24 Ultra\nStorage: 512GB\nColor: Titanium Black\nCarrier: Unlocked\nIncludes: Charger, case'));
  assert.ok(!/RAM|Memory|Processor|Snapdragon|battery/i.test(r.main.body));
  assert.equal(r.alt.title, 'Samsung Galaxy S24 Ultra 512GB, unlocked, Titanium Black');
  assert.ok(r.alt.body.includes('Charger and case included'));
  assert.ok(r.main.body.includes('Photography and video\nGaming and streaming\nWork and everyday use'));
});
test('no dedicated GPU: school and office wording, integrated graphics sentence', () => {
  for (const g of ['Intel UHD Graphics 620', 'AMD Radeon Graphics', 'Intel Iris Xe Graphics', 'AMD Radeon RX Vega 11']) {
    const r = lgBuild({ ...ACER, gpu: g });
    assert.ok(r.main.body.includes('Integrated graphics keep things simple'), g);
    assert.ok(r.main.body.includes('School and online classes'), g);
    assert.ok(!/Gaming and streaming/.test(r.main.body), g);
    assert.ok(!/RTX|GTX/.test(r.main.title), g);
  }
  for (const g of ['NVIDIA GeForce GTX 1650', 'AMD Radeon RX 6600M', 'Intel Arc A370M', 'NVIDIA GeForce RTX 4060 Laptop GPU']) {
    assert.ok(lgBuild({ ...ACER, gpu: g }).main.body.includes('dedicated'), g);
  }
});
test('never writes a price, serial, IMEI, device id or Notes, and never "Gaming" in a title', () => {
  const r = lgBuild({ ...ACER, name: 'Acer Nitro 5 Gaming Laptop', serial: 'SN123456789', imei: '000000000000100', label: 'DEMO-C001', notes: 'bought for $450 from Sam', buyPrice: 450, sellPrice: 700 });
  for (const v of [r.main, r.alt]) {
    assert.ok(!/\$|SN123456789|000000000000100|DEMO-C001|Sam|450|700/.test(v.title + '\n' + v.body));
    assert.ok(!/gaming/i.test(v.title));
  }
  assert.ok(!/Gaming Laptop Laptop/i.test(r.main.title));
  assert.ok(r.main.title.length <= 150 && r.alt.title.length <= 150);
});
test('every condition has its wording; Unusable / Parts and a missing name build nothing', () => {
  const t = c => lgBuild({ ...ACER, condition: c }).main.body;
  assert.ok(t('New').includes('Condition\nBrand new, never used.'));
  assert.ok(t('Used - Like new').includes('Excellent. Minimal cosmetic wear, no dents or damage.'));
  assert.ok(t('Used - Good').includes('Good. Normal cosmetic wear, no dents or damage.'));
  assert.ok(t('Used - Fair').includes('Fair. Some visible wear, check the photos for details.'));
  assert.ok(t('Used - Bad').includes('Heavy wear. See photos for details.'));
  assert.ok(!/Condition\n/.test(t('')), 'no condition = no Condition section');
  assert.equal(JSON.stringify(lgBuild({ ...ACER, condition: 'Unusable / Parts' })), '{"ok":false,"reason":"parts"}');
  assert.equal(JSON.stringify(lgBuild({ ...ACER, name: '  ' })), '{"ok":false,"reason":"noname"}');
});
test('a missing field leaves its line out instead of guessing', () => {
  const r = lgBuild({ kind: 'PC', name: 'Dell Latitude 5420', cpu: 'Intel Core i5-1135G7', condition: 'Used - Good' });
  assert.ok(r.ok);
  assert.ok(r.main.body.includes('Processor: Intel Core i5-1135G7'));
  assert.ok(!/Graphics:|Memory:|Storage:|Display:|Includes:|Charger/.test(r.main.body));
  assert.equal(r.main.title, 'Dell Latitude 5420 Laptop - Intel Core i5-1135G7');
  assert.equal(lgBuild({ ...ACER, charger: 'No' }).main.body.includes('Charger: Not included'), true);
});
test('storage is rounded to the marketed size', () => {
  assert.equal(lgStorage('932GB SSD'), '1TB SSD');
  assert.equal(lgStorage('477GB NVMe'), '512GB NVMe');
  assert.equal(lgStorage('238GB SSD'), '256GB SSD');
  assert.equal(lgStorage('512GB SSD + 1TB HDD'), '512GB SSD + 1TB HDD');
  assert.equal(lgStorage('2TB'), '2TB');
  assert.equal(lgStorage(''), null);
});
test('suggested price: same model only, asking from the sold form, needs 3 sales', () => {
  const sold = (n, label, price, model = 'Acer Nitro 5', kind = 'PC') => ({ id: n, kind, name: model, label, sold: true, sellPrice: price, sellDate: new Date(2026, 10, n), days: 8 });
  const items = [sold(1, 'DEMO-C1', 700), sold(2, 'DEMO-C2', 650), sold(3, 'DEMO-C3', 720), sold(4, 'DEMO-C4', 900, 'Other Model'), { id: 5, kind: 'PC', name: 'Acer Nitro 5', label: 'DEMO-C5', sold: false, sellPrice: null }, sold(6, 'DEMO-P1', 999, 'Acer Nitro 5', 'Phone')];
  const raw = { SoldPCs: { rows: [{ Device: 'DEMO-C1', 'Asking Price': 750 }, { Device: 'DEMO-C2', 'Asking Price': '$720' }, { Device: 'DEMO-C3', 'Asking Price': 780 }, { Device: 'DEMO-C4', 'Asking Price': 1000 }] } };
  const c = lgComps(items, raw, { kind: 'PC', name: ' acer nitro 5 ' });
  assert.equal(c.n, 3); assert.equal(c.enough, true);
  assert.equal(c.ask, 750); assert.equal(c.expect, 690);
  assert.deepEqual(c.rows.map(r => r.asked), [780, 720, 750]);
  const two = lgComps(items.slice(0, 2), raw, { kind: 'PC', name: 'Acer Nitro 5' });
  assert.equal(two.enough, false); assert.equal(two.n, 2);
  const noAsk = lgComps(items, { SoldPCs: { rows: [] } }, { kind: 'PC', name: 'Acer Nitro 5' });
  assert.equal(noAsk.ask, null); assert.equal(noAsk.expect, 690);
  assert.equal(lgComps(items, raw, { kind: 'PC', name: 'Nothing Sold' }).n, 0);
  assert.equal(lgComps(items, raw, { kind: 'PC', name: '' }).n, 0);
});
test('the buttons are wired in without touching the sheet', () => {
  assert.ok(html.includes('data-act="listing" data-id="${esc(o.id)}">Generate listing'), 'item drawer button');
  assert.ok(html.includes("{k:'lst',h:'Listing'"), 'In stock table column');
  assert.ok(html.includes("const lgOk=!trade&&(f.id==='bphone'||f.id==='bpc')"), 'saved screen only for phone/PC purchase forms');
  for (const c of ['listing', 'listingnow', 'lgver', 'lgcopyt', 'lgcopyb', 'lgreset']) assert.ok(html.includes("case '" + c + "':"), c);
  const ui = html.slice(html.indexOf('/*LISTING-UI-START*/'), html.indexOf('/*LISTING-UI-END*/'));
  assert.ok(!/fetch\(|sendBeacon|XMLHttpRequest|LS\.set|W\(|\.post\(/.test(ui), 'the panel never sends or saves anything');
  assert.ok(!/\.notes\b|\.Notes\b|\[['"]Notes['"]\]/i.test(ui + html.slice(a, b)), 'the Notes field is never read');
});
