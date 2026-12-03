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
console.log('\n' + n + ' autofill tests passed');
