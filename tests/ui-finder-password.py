# Run with: python3 tests/ui-finder-password.py   (needs playwright + chromium). Local mock sheet only.
import json, subprocess, pathlib, time, urllib.request
from playwright.sync_api import sync_playwright
import sys; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from finder_ui import sign_up, open_tab, sign_out
ROOT = pathlib.Path(__file__).resolve().parent.parent
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline()); port = info['port']; url = f"http://localhost:{port}/?api=/api"
def post(b): return json.loads(urllib.request.urlopen(urllib.request.Request(f'http://localhost:{port}/api', data=json.dumps(b).encode(), method='POST')).read())
a = post({'action': 'admin_add_finder', 'token': info['admin'], 'name': 'Nadia'})
SH = "document.querySelector('#mount > div').shadowRoot"; fails = []
def check(n, c, x=''):
    print(('ok - ' if c else 'FAIL - ') + n, '' if c else x)
    if not c: fails.append(n)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 800}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        main = lambda: pg.evaluate(SH + ".querySelector('#app').innerText")
        pg.goto(url); sign_up(pg, a, 'pwtester'); time.sleep(1.5)
        open_tab(pg, 'Profile'); time.sleep(1.2)
        go = lambda: (pg.get_by_role('button', name='Change password').click(), time.sleep(1.2))
        pg.fill('#pw_cur', 'my-own-password-1'); pg.fill('#pw_new', 'brand-new-secret-9'); pg.fill('#pw_again', 'brand-new-secret-8'); go()
        check('mismatch is refused', 'do not match' in main())
        pg.fill('#pw_again', 'brand-new-secret-9'); go()
        check('changed', 'Password changed' in main(), main()[-600:])
        open_tab(pg, 'My leads'); time.sleep(1); open_tab(pg, 'Profile'); time.sleep(1.2)
        check('still signed in, and the weekly wait shows', 'change your password again on' in main(), main()[-600:])
        sign_out(pg); time.sleep(0.8)
        if pg.get_by_role('button', name='Not me').count(): pg.get_by_role('button', name='Not me').click()
        pg.fill('#fid', a['finderId']); pg.fill('#pw', 'brand-new-secret-9'); pg.get_by_role('button', name='Sign in', exact=True).click(); time.sleep(1.5)
        check('new password signs in', pg.locator('.tab', has_text='Profile').count() == 1)
        check('no page errors', errs == [], errs); b.close()
finally: srv.terminate()
raise SystemExit(1 if fails else 0)
