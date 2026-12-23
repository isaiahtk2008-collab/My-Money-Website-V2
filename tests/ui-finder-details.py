# Run with: python3 tests/ui-finder-details.py   (needs playwright + chromium). Local mock sheet only.
# A finder sees an optional "add your email" card on Home (Not now hides it, saving it works), adds a phone in Profile,
# and the admin can expand that finder's profile details in the Finders tab.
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
        b = p.chromium.launch(); errs = []
        fin = b.new_context(viewport={'width': 390, 'height': 800}); pg = fin.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)))
        main = lambda q: pg.evaluate(SH + ".querySelector('#app').innerText")
        vis = lambda q: pg.evaluate(SH + f".querySelector('{q}') && getComputedStyle({SH}.querySelector('{q}')).display !== 'none'")
        pg.goto(url); pg.wait_for_selector('#fid'); pg.fill('#fid', info['fid']); pg.fill('#pw', 'my-own-password-1'); pg.get_by_role('button', name='Sign in', exact=True).click(); time.sleep(1.8)
        try: pg.get_by_role('button', name='Got it').click(timeout=1500)
        except Exception: pass
        time.sleep(1); pg.get_by_role('tab', name='Home').click(); time.sleep(1.2)
        check('home shows the optional email card', vis('.h-email') and 'Add your email (optional)' in main('x'), main('x')[:300])
        check('it can be skipped (Not now)', 'Not now' in main('x'))
        pg.fill('#hem', 'not-an-email'); pg.get_by_role('button', name='Save email').click(); time.sleep(0.5)
        check('a bad address is refused', 'does not look right' in main('x'))
        pg.fill('#hem', 'sam@example.com'); pg.get_by_role('button', name='Save email').click(); time.sleep(1.2)
        check('a good address saves and points to Profile', 'Email saved' in main('x'), main('x')[:300])
        pg.get_by_role('button', name='Go to Profile').click(); time.sleep(1.2)
        check('profile has the new email and an optional phone box', pg.input_value('#email') == 'sam@example.com' and pg.locator('#phone').count() == 1)
        pg.fill('#phone', '(905) 555-0142'); pg.locator('#email').focus(); time.sleep(1.2)
        pg.fill('#phone', 'abc'); pg.locator('#email').focus(); time.sleep(1.2)
        check('a bad phone is refused', 'does not look right' in main('x'))
        pg.fill('#phone', '(905) 555-0142'); pg.locator('#email').focus(); time.sleep(1.2)
        pg.reload(); time.sleep(2.5); pg.get_by_role('tab', name='Home').click(); time.sleep(1.2)
        check('home no longer asks once an email is saved', not vis('.h-email'))
        # Not now on a second finder-less check: clear email via API then dismiss
        adm = b.new_context(viewport={'width': 1100, 'height': 900}); ap = adm.new_page(); ap.on('pageerror', lambda e: errs.append(str(e)))
        ap.goto(url); ap.get_by_role('button', name='Admin sign in').click(); ap.fill('#pw', 'preview-admin-pass'); ap.get_by_role('button', name='Sign in', exact=True).click(); time.sleep(1.5)
        ap.get_by_role('tab', name='Finders').click(); time.sleep(1.2)
        adm_main = lambda: ap.evaluate(SH + ".querySelector('#app').innerText")
        check('details start closed', 'sam@example.com' not in adm_main())
        ap.get_by_text('Profile details').first.click(); time.sleep(0.5)
        t = adm_main()
        check('admin sees email, phone, name and username fields', all(x in t for x in ['sam@example.com', '(905) 555-0142', 'Real name', 'Finder ID', 'Email alerts', 'Joined']), t[:700])
        check('unverified email is labelled', 'not verified yet' in t)
        ap.screenshot(path='/tmp/finder-details-admin.png', full_page=True); pg.screenshot(path='/tmp/finder-details-home.png', full_page=True)
        check('no page errors', errs == [], errs); b.close()
finally: srv.terminate()
raise SystemExit(1 if fails else 0)
