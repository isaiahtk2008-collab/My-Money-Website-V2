# Run with: python3 tests/ui-finder-signin.py   (needs playwright + chromium). Local mock sheet only; never touches Google.
# Checks: no stray "null"/"undefined" on any screen, signing in with @username, the sign-up reminder, the remembered name, no page errors.
import json, subprocess, pathlib, re, time
from playwright.sync_api import sync_playwright
import sys; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from finder_ui import sign_up, open_tab, open_send, close_send
ROOT = pathlib.Path(__file__).resolve().parent.parent
fails, passed = [], 0
def check(n, c, x=''):
    global passed
    if c: passed += 1; print('ok -', n)
    else: fails.append(n); print('FAIL -', n, x)
def poll(fn, secs=10):
    end = time.time() + secs
    while time.time() < end:
        if fn(): return True
        time.sleep(0.1)
    return False
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline()); url = f"http://localhost:{info['port']}/?api=/api"
BAD = re.compile(r'(^|\s)(null|undefined|NaN)(\s|$)')
def text(pg): return pg.evaluate("document.querySelector('#mount > div').shadowRoot.querySelector('main').innerText")
def to_send(pg):
    # Finders land on Home; open the lead form from there.
    pg.wait_for_selector('#hl, #qn')
    if pg.locator('#url').count() == 0: open_send(pg)
    pg.wait_for_selector('#qn'); close_send(pg)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 800}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        # finder who has phone alerts on, so the Profile screen shows the extra card that used to print "null"
        pg.add_init_script("sessionStorage.setItem('fp.role','finder');sessionStorage.setItem('fp.token','%s');sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s')" % (info['token'], info['fid']))
        pg.goto(url); to_send(pg)
        for tab in ['My leads', 'Earnings', 'Profile']:
            open_tab(pg, re.compile(tab)); time.sleep(0.6)
            t = text(pg)
            check('no stray null/undefined on ' + tab, not BAD.search(t), t[-200:])
        open_tab(pg, 'Profile'); poll(lambda: 'Save username' in text(pg))
        check('profile reminds how to sign in', 'To sign in, use your Finder ID' in text(pg), text(pg)[:300])
        check('profile does not end with the word null', not text(pg).strip().endswith('null'))
        check('no page errors while browsing', not errs, errs)
        # sign in with a leading @ and capitals, then the box remembers the name
        pg2 = b.new_page(viewport={'width': 390, 'height': 800}); pg2.on('pageerror', lambda e: errs.append(str(e)))
        pg2.goto(url); pg2.wait_for_selector('#app')
        pg2.get_by_role('tab', name='Sign in').click()
        pg2.evaluate("""() => { const r = document.querySelector('#mount > div').shadowRoot; r.querySelector('#fid').value = '@' + '%s'.toUpperCase(); r.querySelector('#pw').value = 'my-own-password-1'; }""" % info['fid'])
        pg2.evaluate("document.querySelector('#mount > div').shadowRoot.querySelector('form').requestSubmit()")
        check('sign in with @ and capitals works', poll(lambda: 'Send a lead' in text(pg2) or pg2.evaluate("document.querySelector('#mount > div').shadowRoot.innerHTML.includes('Send a lead')")))
        pg2.once('dialog', lambda d: d.accept()); pg2.evaluate("document.querySelector('#mount > div').shadowRoot.querySelector('.btn').click()")   # Sign out
        poll(lambda: 'Last signed in on this device' in pg2.evaluate("document.querySelector('#mount > div').shadowRoot.innerHTML"))
        html = pg2.evaluate("document.querySelector('#mount > div').shadowRoot.innerHTML")
        check('sign-in box reminds who signed in last', 'Last signed in on this device' in html)
        check('no page errors signing in and out', not errs, errs)
        b.close()
finally:
    srv.terminate()
print(f'{passed} passed, {len(fails)} failed'); raise SystemExit(1 if fails else 0)
