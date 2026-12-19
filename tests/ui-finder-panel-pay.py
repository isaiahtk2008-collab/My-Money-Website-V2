# Run with: python3 tests/ui-finder-panel-pay.py   Local mock sheet only. Pay a scout straight from the queue's details panel.
import json, os, subprocess, pathlib, time
from playwright.sync_api import sync_playwright
import sys; sys.path.insert(0, str(__import__('pathlib').Path(__file__).resolve().parent / 'helpers'))
from finder_ui import hold
ROOT = pathlib.Path(__file__).resolve().parent.parent
fails = []
def check(n, c, x=''):
    print('ok -' if c else 'FAIL -', n, '' if c else x)
    if not c: fails.append(n)
for w, h in ((1400, 900), (390, 800)):
    srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, env={**os.environ, 'FINDER_SEED_LEADS': '1'}, stdout=subprocess.PIPE, text=True)
    info = json.loads(srv.stdout.readline())
    token = info.get('adminToken') or info.get('admin')
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(); pg = b.new_page(viewport={'width': w, 'height': h}); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script("sessionStorage.setItem('fp.role','admin');sessionStorage.setItem('fp.token','%s')" % token)
            pg.goto(f"http://localhost:{info['port']}/?api=/api")
            pg.locator('.lead').first.click()
            check(f'{w}: no pay card before accepting', pg.locator('#payamt').count() == 0)
            pg.locator('button[data-to="Accepted"]').click(); time.sleep(1.5)
            pg.locator('.tabs .tab', has_text='Accepted').first.click(); time.sleep(1)
            if not pg.locator('#payamt').count(): pg.locator('.lead').first.click()
            pg.locator('#payamt').fill('20')
            pg.screenshot(path=f'/tmp/pay-{w}.png')
            pg.get_by_role('button', name='I paid them').click(); hold(pg.get_by_role('button', name='I paid them'))
            pg.get_by_role('button', name='Undo paid').wait_for(timeout=8000)
            check(f'{w}: paid from the panel', '$20' in pg.locator('.quickpay').inner_text(), pg.locator('.quickpay').inner_text())
            check(f'{w}: no errors', not errs, errs)
            b.close()
    finally:
        srv.terminate()
raise SystemExit(1 if fails else 0)
