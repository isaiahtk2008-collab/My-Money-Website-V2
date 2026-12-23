# Run with: python3 tests/ui-finder-keep.py   (needs playwright + chromium). Local mock sheet only.
# A scout who ticks "Keep me signed in" stays in after closing the tab; signing out forgets it. Phone bar: four tabs and Send; the rest sit in the header (bell and account menu).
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
            pg.wait_for_selector('#fid', state='attached')
            if pg.get_by_role('button', name='Not me').count(): pg.get_by_role('button', name='Not me').click()
            pg.fill('#fid', info['fid']); pg.fill('#pw', 'my-own-password-1')
            if keep: pg.check('#keep')
            pg.get_by_role('button', name='Sign in', exact=True).click(); pg.wait_for_selector('.sendbtn')
        pg = open_page(); sign_in(pg, False); pg.close()
        pg = open_page(); time.sleep(1.5); check('without the box, a new tab asks to sign in', pg.locator('#fid').count() == 1)
        sign_in(pg, True)
        saved = pg.evaluate("localStorage.getItem('fp.keepf') || ''")
        check('the password is not saved on the device', 'my-own-password-1' not in saved and 'token' in saved)
        pg.close(); pg = open_page(); pg.wait_for_selector('.sendbtn'); check('with the box, a new tab is signed in', pg.locator('#fid').count() == 0)
        shown = lambda: [t for t in pg.locator('[role=tablist] .tab').all() if t.is_visible()]
        check('phone bar shows four tabs (Send sits in the middle)', len(shown()) == 4, [t.inner_text() for t in shown()])
        check('nothing spills sideways', pg.evaluate('document.documentElement.scrollWidth') <= 375)
        box = pg.locator('.sendbtn').bounding_box(); bar = pg.locator('.tabs').bounding_box(); mid = box['x'] + box['width'] / 2
        check('Send is raised in the centre of the bar', abs(mid - 187.5) < 12 and box['y'] < bar['y'] + 20, box)
        check('every bar tab is at least 44px tall', all(t.bounding_box()['height'] >= 44 for t in shown()))
        bell, acct = pg.locator('.hbell'), pg.locator('.hacct')
        check('the header has a bell and an account button, 44px each', bell.bounding_box()['width'] >= 44 and acct.bounding_box()['height'] >= 44)
        check('the old header Sign out and ? are hidden on a phone', not pg.locator('#who > .btn').first.is_visible() and not pg.locator('.helpbtn').first.is_visible())
        acct.click(); pg.wait_for_selector('.acctmenu')
        items = [i.inner_text().replace('\n', ' ').strip() for i in pg.locator('.acctmenu [role=menuitem]').all()]
        check('the account menu lists Profile, Price targets, Help and tour, Sign out', [i.split(' New')[0] for i in items] == ['Profile', 'Price targets', 'Help and tour', 'Sign out'], items)
        pg.screenshot(path='/tmp/menu.png'); pg.keyboard.press('Escape'); check('Escape closes the menu', pg.locator('.acctmenu').count() == 0)
        acct.click(); pg.get_by_role('menuitem', name='Profile').click(); pg.wait_for_selector('.acctmenu', state='detached')
        check('Profile opens from the menu and the account button looks selected', 'on' in (acct.get_attribute('class') or '').split())
        bell.click(); check('the bell opens Announcements', pg.get_by_role('heading', name='Announcements').count() >= 1 or 'on' in (bell.get_attribute('class') or '').split())
        pg.screenshot(path='/tmp/phone.png')
        pg.once('dialog', lambda d: d.accept()); acct.click(); pg.get_by_role('menuitem', name='Sign out').click(); pg.wait_for_selector('#fid', state='attached'); pg.close()
        pg = open_page(); time.sleep(1.5); check('signing out forgets the device', pg.locator('#fid').count() == 1)
        check('no page errors', errs == [], errs); b.close()
finally: srv.terminate()
raise SystemExit(1 if fails else 0)
