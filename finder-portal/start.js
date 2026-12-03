try {
  // Shared into the app from another app (Android: Share > Finder Portal). Keep what was shared, then clean the address.
  var q = new URLSearchParams(location.search), sh = ['url', 'text', 'title'].map(function (k) { return q.get(k); }).filter(Boolean).join('\n');
  if (sh) { sessionStorage.setItem('fp.share', sh.slice(0, 4000)); ['url', 'text', 'title'].forEach(function (k) { q.delete(k); }); var rest = q.toString(); history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '')); }
} catch (e) { }
document.getElementById('mount').append(window.FinderApp.host(false));
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) { try { navigator.serviceWorker.register('sw.js').catch(function () { }); } catch (e) { } }
