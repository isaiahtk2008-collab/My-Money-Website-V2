# Run with: python3 tests/ui-finder-select-all.py   Local mock sheet only. Select all / Deselect all on the admin lead list.
import json, os, subprocess, pathlib, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
fails = []
def check(n, c, x=''):
    print('ok -' if c else 'FAIL -', n, '' if c else x)
    if not c: fails.append(n)
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, env={**os.environ, 'FINDER_SEED_LEADS': '1'}, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline())
token = info.get('adminToken') or info.get('admin')
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for w, h in ((1400, 900), (390, 800)):
            pg = b.new_page(viewport={'width': w, 'height': h}); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script("sessionStorage.setItem('fp.role','admin');sessionStorage.setItem('fp.token','%s')" % token)
            pg.goto(f"http://localhost:{info['port']}/?api=/api")
            btn = pg.locator('.qall'); btn.wait_for()
            boxes = pg.locator('.selbox')
            btn.click(); time.sleep(0.3)
            n = boxes.count()
            check(f'{w}: select all ticks every box', n > 0 and pg.locator('.selbox:checked').count() == n and btn.inner_text() == 'Deselect all', (n, btn.inner_text()))
            pg.screenshot(path=f'/tmp/selall-{w}.png')
            btn.click(); time.sleep(0.3)
            check(f'{w}: deselect all clears', pg.locator('.selbox:checked').count() == 0 and btn.inner_text() == 'Select all')
            check(f'{w}: no errors', not errs, errs)
            pg.close()
        b.close()
finally:
    srv.terminate()
raise SystemExit(1 if fails else 0)
