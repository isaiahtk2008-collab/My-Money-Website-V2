# Run with: python3 tests/ui-finder-keep.py   (needs playwright + chromium). Local mock sheet only.
# A scout who ticks "Keep me signed in" stays in after closing the tab; signing out forgets it. Phone bar: four tabs and More.
import json, subprocess, pathlib, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline()); url = f"http://localhost:{info['port']}/?api=/api"; fails = []
def check(n, c, x=''):
    print(('ok - ' if c else 'FAIL - ') + n, '' if c else x)
    if not c: fails.append(n)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 375, 'height': 760}); errs = []
        def open_page():
            pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto(url); return pg
        def sign_in(pg, keep):
            pg.wait_for_selector('#fid'); pg.fill('#fid', info['fid']); pg.fill('#pw', 'my-own-password-1')
            if keep: pg.check('#keep')
            pg.get_by_role('button', name='Sign in').click(); pg.wait_for_selector('.tab.more')
        pg = open_page(); sign_in(pg, False); pg.close()
        pg = open_page(); time.sleep(1.5); check('without the box, a new tab asks to sign in', pg.locator('#fid').count() == 1)
        sign_in(pg, True)
        saved = pg.evaluate("localStorage.getItem('fp.keepf') || ''")
        check('the password is not saved on the device', 'my-own-password-1' not in saved and 'token' in saved)
        pg.close(); pg = open_page(); pg.wait_for_selector('.tab.more'); check('with the box, a new tab is signed in', pg.locator('#fid').count() == 0)
        shown = lambda: [t for t in pg.locator('[role=tablist] .tab').all() if t.is_visible()]
        check('phone bar shows four tabs and More', len(shown()) == 5, [t.inner_text() for t in shown()])
        check('nothing spills sideways', pg.evaluate('document.documentElement.scrollWidth') <= 375)
        box = pg.locator('.tab.more').bounding_box(); check('More is fully on screen', box['x'] + box['width'] <= 375, box)
        pg.locator('.tab.more').click(); check('More reveals the rest', len(shown()) == 10, [t.inner_text() for t in shown()])
        pg.screenshot(path='/tmp/more.png'); pg.locator('.tab.more').click(); pg.screenshot(path='/tmp/phone.png')
        pg.get_by_role('button', name='Sign out').click(); pg.wait_for_selector('#fid'); pg.close()
        pg = open_page(); time.sleep(1.5); check('signing out forgets the device', pg.locator('#fid').count() == 1)
        check('no page errors', errs == [], errs); b.close()
finally: srv.terminate()
raise SystemExit(1 if fails else 0)
