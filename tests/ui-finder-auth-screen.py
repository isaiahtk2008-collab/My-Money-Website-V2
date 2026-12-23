# Run with: python3 tests/ui-finder-auth-screen.py   (needs playwright + chromium). Local mock sheet only.
# Checks the SIGNED-OUT screens (Sign in, Sign up, Admin) never print the word "null"/"undefined" (a first-time visitor has no remembered name).
import json, subprocess, pathlib, re
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline()); url = f"http://localhost:{info['port']}/?api=/api"
BAD = re.compile(r'(^|\s)(null|undefined|NaN)(\s|$)'); fails = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 800})
        pg.goto(url); pg.wait_for_selector('#fid')
        for tab in ['Sign in', 'Sign up', 'Admin sign in']:
            pg.get_by_role('button' if tab == 'Admin sign in' else 'tab', name=tab).click()
            t = pg.evaluate("document.querySelector('#mount > div').shadowRoot.querySelector('main').innerText")
            if BAD.search(t): fails.append(tab + ': ' + t)
            else: print('ok - no stray null on', tab)
        b.close()
finally:
    srv.terminate()
if fails: print('FAIL', fails); raise SystemExit(1)
