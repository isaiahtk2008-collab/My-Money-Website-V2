# Run with: python3 tests/ui-finder-username.py   (needs playwright + chromium). Local mock sheet only.
# Sign up with a username, change it in Profile (the header, profile and sign-in reminder must update at once), sign out, sign in with @name, CAPITALS and the Finder ID.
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
        pg.goto(url); sign_up(pg, a, 'NadiaY'); time.sleep(1.5)
        who = lambda: pg.evaluate(SH + ".querySelector('#who').innerText")
        main = lambda: pg.evaluate(SH + ".querySelector('main').innerText")
        check('header shows the username after sign-up', who().startswith('NadiaY'), who())
        open_tab(pg, 'Profile'); time.sleep(1)
        pg.fill('#uname', 'nadia.y'); pg.get_by_role('button', name='Save username').click(); time.sleep(1.2)
        check('header updates at once after a change', who().startswith('nadia.y'), who())
        check('profile shows the new name, with a saved message', 'Username saved: nadia.y' in main() and 'NadiaY' not in main(), main()[:300])
        sign_out(pg); time.sleep(1)
        check('sign-in reminder shows the new name', 'Welcome back' in main() and 'nadia.y' in main(), main()[:300])
        for w in ['@nadia.y', 'NADIA.Y', ' nadia.y ', a['finderId']]:
            if pg.get_by_role('button', name='Not me').count(): pg.get_by_role('button', name='Not me').click()
            pg.fill('#fid', w); pg.fill('#pw', 'my-own-password-1'); pg.get_by_role('button', name='Sign in', exact=True).click(); time.sleep(1.2)
            check('sign in as ' + repr(w), who().startswith('nadia.y'), who())
            sign_out(pg); time.sleep(0.8)
        check('no page errors', errs == [], errs); b.close()
finally: srv.terminate()
raise SystemExit(1 if fails else 0)
