# Run with: python3 tests/ui-finder-guide-bulk-add.py   (needs playwright + chromium). Local mock sheet only.
import json, subprocess, pathlib, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
SH = "document.querySelector('#mount > div').shadowRoot"; fails = []
def check(n, c, x=''):
    print(('ok - ' if c else 'FAIL - ') + n, '' if c else x)
    if not c: fails.append(n)
PASTE = "Samsung Galaxy S26 500-550\nSamsung S26+ 550-600\nSamsung Galaxy S26 Ultra 800-900 low\nGoogle Pixel 11 450-500\nMystery Gadget 100-150\nGoogle Pixel 9 200-250\nPixel 12"
srv = None
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for label, vp in (('desktop', {'width': 1280, 'height': 900}), ('phone', {'width': 390, 'height': 800})):
            if srv: srv.terminate()   # a fresh mock sheet for each screen size, since the first run saves models into it
            srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
            info = json.loads(srv.stdout.readline()); url = f"http://localhost:{info['port']}/?api=/api"
            pg = b.new_page(viewport=vp); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            main = lambda: pg.evaluate(SH + ".querySelector('#app').innerText")
            pg.goto(url); pg.get_by_role('tab', name='Admin').click(); pg.fill('#pw', 'preview-admin-pass'); pg.get_by_role('button', name='Sign in').click(); time.sleep(1.5)
            more = pg.locator('.tab.more')
            if not pg.get_by_role('tab', name='Price guide').first.is_visible() and more.first.is_visible(): more.first.click()
            pg.get_by_role('tab', name='Price guide').first.click(); time.sleep(1.2)
            before = pg.locator('.pgrow').count()
            pg.get_by_role('button', name='Add many').click(); time.sleep(0.3)
            check(label + ': panel opens', pg.locator('#pgbulktext').is_visible())
            pg.fill('#pgbulktext', PASTE); time.sleep(0.4)
            txt = main()
            check(label + ': Samsung Galaxy S26 understood', 'Samsung Galaxy S26' in txt and '$500–550' in txt, txt[-900:])
            check(label + ': Pixel 9 flagged as already in guide', 'Already in the guide' in txt or 'already in the guide' in txt, txt[-900:])
            check(label + ': line without a price is flagged', "No price found" in txt, txt[-900:])
            check(label + ': unknown type asks', 'Pick a type' in txt, txt[-900:])
            btn = pg.get_by_role('button', name='to the list')
            check(label + ': add button counts only ready rows (4)', btn.inner_text().startswith('Add 4 '), btn.inner_text())
            pg.locator('.pgprow select').select_option('Accessory'); time.sleep(0.3)
            check(label + ': picking a type makes it addable (5)', pg.get_by_role('button', name='to the list').inner_text().startswith('Add 5 '))
            pg.screenshot(path=f'/tmp/bulk-{label}-preview.png', full_page=True)
            pg.get_by_role('button', name='to the list').click(); time.sleep(0.5)
            check(label + ': five rows added to the list', pg.locator('.pgrow').count() == before + 5, (before, pg.locator('.pgrow').count()))
            check(label + ': says not saved yet', 'not saved yet' in main())
            check(label + ': panel closed', not pg.locator('#pgbulktext').is_visible())
            pg.get_by_role('button', name='Save price guide').click(); time.sleep(1.5)
            check(label + ': Save price guide saves them', 'Saved.' in main(), main()[-400:])
            pg.get_by_role('tab', name='Queue').first.click(); time.sleep(0.8); pg.get_by_role('tab', name='Price guide').first.click(); time.sleep(1.2)
            pg.locator('input.qsearch').fill('S26'); time.sleep(0.3)
            check(label + ': saved models survive a reload of the tab', pg.locator('.pgrow:not([hidden])').count() == 3, pg.locator('.pgrow:not([hidden])').count())
            check(label + ': no page errors', errs == [], errs); pg.close()
        b.close()
finally:
    if srv: srv.terminate()
raise SystemExit(1 if fails else 0)
