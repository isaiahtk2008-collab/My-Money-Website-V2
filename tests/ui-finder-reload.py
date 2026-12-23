# Run with: python3 tests/ui-finder-reload.py   Local mock sheet only.
# Scout screens reload once after a batch of sends (not once per lead), never while the app is in the background, and the meetup places are kept on the device.
import json, subprocess, pathlib, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
fails = []
def check(n, c, x=''):
    print('ok -' if c else 'FAIL -', n, '' if c else x)
    if not c: fails.append(n)
SPY = """(() => { const real = window.fetch; window.__log = []; window.__hidden = false;
Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.__hidden });
window.__setHidden = v => { window.__hidden = v; document.dispatchEvent(new Event('visibilitychange')); };
window.fetch = async (u, o) => { const b = o && o.body ? JSON.parse(o.body) : {}; if (b.action) window.__log.push(b.action);
  if (b.action === 'submit') await new Promise(r => setTimeout(r, 1500));
  return real(u, o); }; })();"""
QUEUE = """([fid, n, from]) => { const k = Object.keys(localStorage); const a = [];
  for (let i = from; i < from + n; i++) a.push({ id: 'q' + i, label: 'Lead ' + i, snap: { type: 'sent', dev: '', vals: {} }, body: { url: 'https://www.kijiji.ca/v-phone/x/90000' + i, listingType: 'sent', noPrice: true, dealbreakersConfirmed: true } });
  localStorage.setItem('fp.outbox.' + fid, JSON.stringify(a)); }"""
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline()); url = f"http://localhost:{info['port']}/?api=/api"
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 800}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script(SPY)
        pg.add_init_script("sessionStorage.setItem('fp.role','finder');sessionStorage.setItem('fp.token','%s');sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s')" % (info['token'], info['fid']))
        pg.goto(url); time.sleep(3)
        count = lambda a: pg.evaluate("a => window.__log.filter(x => x === a).length", a)
        pg.evaluate("window.__log.length = 0")
        pg.evaluate(QUEUE, [info['fid'], 3, 0]); pg.evaluate("window.__setHidden(false)"); time.sleep(9)
        check('three queued leads were all sent', count('submit') == 3, pg.evaluate('window.__log'))
        check('screens reload once for the whole batch', count('finder_boot') == 1, pg.evaluate('window.__log'))
        pg.evaluate("window.__log.length = 0")
        pg.evaluate(QUEUE, [info['fid'], 1, 10]); pg.evaluate("window.__setHidden(false)"); time.sleep(0.3)
        pg.evaluate("window.__setHidden(true)"); time.sleep(5)
        check('lead still goes out after the app is left', count('submit') == 1, pg.evaluate('window.__log'))
        check('no screen reload while the app is in the background', count('finder_boot') == 0, pg.evaluate('window.__log'))
        pg.evaluate("window.__setHidden(false)"); time.sleep(4)
        check('the held reload happens once on return', count('finder_boot') == 1, pg.evaluate('window.__log'))
        pg.evaluate("localStorage.setItem('fp.places', JSON.stringify({ t: Date.now(), places: [{ name: 'Kept station', address: '1 Test St', kind: 'police' }] })); window.__log.length = 0")
        pg.locator('.sendbtn:visible').first.click(); time.sleep(1.5)
        check('meetup places come from this device', count('meet_places') == 0, pg.evaluate('window.__log'))
        check('no page errors', errs == [], errs); b.close()
finally: srv.terminate()
raise SystemExit(1 if fails else 0)
