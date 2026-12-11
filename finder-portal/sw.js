// Keeps the portal's own files so it opens instantly and still opens with no signal.
// It never touches the Google Apps Script requests: all data always goes to the network.
// Files open from the saved copy at once and are refreshed in the background. When a refreshed file is DIFFERENT from the saved one,
// every open page is told ("fp-update") so it can offer a Refresh button, instead of quietly running an old version next to a newer script.
const CACHE = 'finder-shell-v37', SHELL = ['./index.html', './finder-app.js', './start.js', './icon.svg', './manifest.webmanifest'];
const WATCHED = /\/(finder-app\.js|start\.js|index\.html)$|\/$/;
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
function tellPages() { return self.clients.matchAll({ type: 'window' }).then(cs => cs.forEach(c => { try { c.postMessage({ type: 'fp-update' }); } catch (x) { } })); }
async function changed(hit, fresh) {
  try { const [a, b] = await Promise.all([hit.clone().text(), fresh.clone().text()]); return a !== b; } catch (x) { return false; }
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }).then(hit => {
    const net = fetch(e.request).then(async r => {
      if (r.ok) {
        const copy = r.clone();
        if (hit && WATCHED.test(u.pathname) && await changed(hit, r)) { await c.put(e.request, copy); await tellPages(); }
        else await c.put(e.request, copy);
      }
      return r;
    }).catch(() => hit);
    // Keep the worker alive until the background refresh has finished saving (it used to be cut off on some phones, so updates never landed).
    e.waitUntil(net.catch(() => { }));
    return hit || net;
  })));
});
