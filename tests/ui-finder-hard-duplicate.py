# Run with: python3 tests/ui-finder-drafts.py   (needs playwright + chromium). Local mock sheet only; never touches Google.
# A duplicate link is never kept: typing it does not create a draft, Save draft refuses it, and old duplicate drafts are cleared.
import json, subprocess, sys, pathlib, time
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from finder_ui import open_tab
ROOT = pathlib.Path(__file__).resolve().parent.parent
fails, passed = [], 0
def check(n, c, x=''):
    global passed
    if c: passed += 1; print('ok -', n)
    else: fails.append(n); print('FAIL -', n, x)
import os
LINK = 'https://www.facebook.com/marketplace/item/777000111/'
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True, env=dict(os.environ, FINDER_SEED_TAKEN=LINK))
info = json.loads(srv.stdout.readline()); url = f"http://localhost:{info['port']}/?api=/api"
LINK = 'https://www.facebook.com/marketplace/item/777000111/'
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 800}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script("sessionStorage.setItem('fp.role','finder');sessionStorage.setItem('fp.token','%s');sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s')" % (info['token'], info['fid']))
        pg.goto(url); pg.wait_for_selector('#hl')
        def tab(n): open_tab(pg, n); time.sleep(0.6)
        tab('Send a lead')
        if pg.get_by_role('button', name='Clear form').count(): pg.get_by_role('button', name='Clear form').click(); time.sleep(0.4)
        pg.locator('#url').evaluate("(e, v) => { e.value = v }", LINK); pg.dispatch_event('#url', 'change'); time.sleep(1.5)
        pg.fill('#qn', 'Typed dup phone'); time.sleep(1.2)
        check('the form says it is a duplicate', 'already' in pg.inner_text('.lead-form').lower(), pg.inner_text('.lead-form')[:300])
        if pg.get_by_role('button', name='Save draft').count():
            pg.get_by_role('button', name='Save draft').click(); time.sleep(0.6)
        tab('Drafts')
        check('no draft exists for a duplicate link', pg.locator('.card', has_text='Typed dup phone').count() == 0, pg.inner_text('#app')[:300])
        check('no page errors', errs == [], errs)
        b.close()
finally:
    srv.terminate()
print(f'{passed} passed, {len(fails)} failed'); sys.exit(1 if fails else 0)
