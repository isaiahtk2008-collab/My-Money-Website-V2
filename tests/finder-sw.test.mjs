// Run with: node tests/finder-sw.test.mjs
// Checks the finder site's service worker: files open from the saved copy at once, a changed file tells open pages (once it is saved),
// an unchanged file stays silent, Google Apps Script requests are never touched, offline still works, and the worker stays alive until saving is done.
import vm from 'node:vm'; import fs from 'node:fs'; import assert from 'node:assert/strict';

const src = fs.readFileSync(new URL('../finder-portal/sw.js', import.meta.url), 'utf8');
function world(network) {
  const store = new Map(), listeners = {}, messages = [], waits = [];
  const mkRes = (body, ok = true) => ({ ok, _b: body, clone() { return mkRes(body, ok); }, text: async () => body });
  const cacheObj = { match: async req => store.get(req.url.split('?')[0]), put: async (req, res) => { store.set(req.url.split('?')[0], res); }, addAll: async () => { } };
  const self = {
    addEventListener: (t, fn) => { listeners[t] = fn; },
    skipWaiting() { }, clients: { claim() { }, matchAll: async () => [{ postMessage: m => messages.push(m) }] },
  };
  const ctx = {
    self, location: { origin: 'https://site.test' }, URL,
    caches: { open: async () => cacheObj, keys: async () => [], delete: async () => true },
    fetch: async req => { if (network.down) throw new Error('offline'); return mkRes(network.body[req.url.split('?')[0]] ?? 'x', network.ok !== false); },
  };
  vm.runInNewContext(src, ctx);
  const ask = async url => {
    let out; const ev = { request: { url, method: 'GET' }, respondWith: p => { out = p; }, waitUntil: p => { waits.push(p); } };
    listeners.fetch(ev);
    if (!out) return null;
    const res = await out; await Promise.all(waits.splice(0)); return res;
  };
  return { store, messages, ask, mkRes };
}
let n = 0; const t = async (name, fn) => { await fn(); n++; console.log('ok -', name); };
const U = 'https://site.test/finder-portal/finder-app.js';

await t('the first visit fetches and saves; later visits open from the saved copy', async () => {
  const net = { body: { [U]: 'v1' } }, w = world(net);
  assert.equal(await (await w.ask(U)).text(), 'v1');
  net.body[U] = 'v2';
  assert.equal(await (await w.ask(U)).text(), 'v1');                 // instant, from the saved copy
  assert.equal(await (await w.ask(U)).text(), 'v2');                 // the background refresh has been saved
});
await t('a changed file tells open pages once, after the new copy is saved', async () => {
  const net = { body: { [U]: 'v1' } }, w = world(net);
  await w.ask(U); net.body[U] = 'v2'; await w.ask(U);
  assert.equal(JSON.stringify(w.messages), JSON.stringify([{ type: 'fp-update' }]));
  assert.equal(await w.store.get(U).text(), 'v2');
});
await t('an unchanged file stays silent', async () => {
  const net = { body: { [U]: 'same' } }, w = world(net);
  await w.ask(U); await w.ask(U); await w.ask(U);
  assert.deepEqual(w.messages, []);
});
await t('the first ever save does not announce an update', async () => {
  const w = world({ body: { [U]: 'v1' } }); await w.ask(U);
  assert.deepEqual(w.messages, []);
});
await t('pictures and other files refresh quietly without announcing', async () => {
  const I = 'https://site.test/finder-portal/icon.svg', net = { body: { [I]: 'a' } }, w = world(net);
  await w.ask(I); net.body[I] = 'b'; await w.ask(I);
  assert.deepEqual(w.messages, []);
});
await t('offline: the saved copy is served, nothing breaks', async () => {
  const net = { body: { [U]: 'v1' } }, w = world(net);
  await w.ask(U); net.down = true;
  assert.equal(await (await w.ask(U)).text(), 'v1');
});
await t('Google Apps Script and any other site are never touched', async () => {
  const w = world({ body: {} });
  assert.equal(await w.ask('https://script.google.com/macros/s/abc/exec'), null);
  assert.equal(await w.ask('https://other.test/finder-portal/finder-app.js'), null);
});
await t('a failed server answer is never saved over a good copy', async () => {
  const net = { body: { [U]: 'v1' } }, w = world(net);
  await w.ask(U); net.ok = false; net.body[U] = '<html>error</html>'; await w.ask(U);
  assert.equal(await w.store.get(U).text(), 'v1'); assert.deepEqual(w.messages, []);
});
console.log(n + ' tests passed');
