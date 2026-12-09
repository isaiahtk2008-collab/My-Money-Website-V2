try {
  // Shared into the app from another app (Android: Share > Finder Portal). Keep what was shared, then clean the address.
  var q = new URLSearchParams(location.search), sh = ['url', 'text', 'title'].map(function (k) { return q.get(k); }).filter(Boolean).join('\n');
  if (sh) { sessionStorage.setItem('fp.share', sh.slice(0, 4000)); ['url', 'text', 'title'].forEach(function (k) { q.delete(k); }); var rest = q.toString(); history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '')); }
} catch (e) { }
document.getElementById('mount').append(window.FinderApp.host(false));
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) { try { navigator.serviceWorker.register('sw.js').catch(function () { }); } catch (e) { } }
// A newer version of the portal has been saved by the service worker: offer a Refresh instead of running the old files next to a newer script.
try {
  if ('serviceWorker' in navigator) {
    var shown = false;
    navigator.serviceWorker.addEventListener('message', function (ev) {
      if (shown || !ev.data || ev.data.type !== 'fp-update') return; shown = true;
      var bar = document.createElement('div'); bar.setAttribute('role', 'status');
      bar.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom));z-index:2147483000;background:#1a73e8;color:#fff;font:14px/1.3 system-ui,sans-serif;padding:10px 14px;border-radius:12px;box-shadow:0 4px 18px rgba(0,0,0,.35);display:flex;gap:12px;align-items:center;max-width:92vw';
      bar.append('A new version is ready.');
      var go = document.createElement('button'); go.type = 'button'; go.textContent = 'Refresh';
      go.style.cssText = 'background:#fff;color:#1a73e8;border:0;border-radius:8px;padding:6px 12px;font:600 14px system-ui,sans-serif;cursor:pointer';
      go.onclick = function () { location.reload(); };
      var x = document.createElement('button'); x.type = 'button'; x.textContent = 'Later'; x.setAttribute('aria-label', 'Dismiss');
      x.style.cssText = 'background:transparent;color:#fff;border:0;padding:6px;font:14px system-ui,sans-serif;cursor:pointer;opacity:.85';
      x.onclick = function () { bar.remove(); };
      bar.append(go, x); document.body.append(bar);
    });
  }
} catch (e) { }
