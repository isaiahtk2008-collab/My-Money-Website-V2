document.getElementById('mount').append(window.FinderApp.host(false));
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) { try { navigator.serviceWorker.register('sw.js').catch(function () { }); } catch (e) { } }
