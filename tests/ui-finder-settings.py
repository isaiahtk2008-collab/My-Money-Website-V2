# Run with: python3 tests/ui-finder-settings.py   (needs playwright + chromium). Local mock sheet only.
import json, subprocess, pathlib, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline()); url = f"http://localhost:{info['port']}/?api=/api"
SH = "document.querySelector('#mount > div').shadowRoot"; fails = []
def check(n, c, x=''):
    print(('ok - ' if c else 'FAIL - ') + n, '' if c else x)
    if not c: fails.append(n)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 900}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        main = lambda: pg.evaluate(SH + ".querySelector('#app').innerText")
        pg.goto(url); pg.get_by_role('button', name='Admin sign in').click(); pg.fill('#pw', 'preview-admin-pass'); pg.get_by_role('button', name='Sign in', exact=True).click(); time.sleep(1.5)
        pg.get_by_role('tab', name='Settings').click(); time.sleep(1)
        check('countdown starts at 20', pg.input_value('#set_undo_seconds') == '20')
        pg.fill('#set_undo_seconds', '45'); pg.fill('#set_announcement', 'Hello team'); pg.get_by_role('button', name='Save settings').click(); time.sleep(1.2)
        check('saved', 'Settings saved' in main(), main())
        pg.screenshot(path='/tmp/settings.png', full_page=True)
        pg.get_by_role('tab', name='Finders').click(); time.sleep(1.2); pg.get_by_role('button', name='Open as this finder').first.click(); time.sleep(1.2)
        check('finder sees the announcement', 'Hello team' in main(), main()[:300])
        pg.get_by_role('tab', name='Profile').click(); time.sleep(1.2)
        pg.fill('#uname', 'timer_test'); pg.locator('#email').focus(); time.sleep(0.5)
        check('countdown uses your setting', 'Saving the username timer_test in 4' in main(), main()[:600])
        check('no page errors', errs == [], errs); b.close()
finally: srv.terminate()
raise SystemExit(1 if fails else 0)
