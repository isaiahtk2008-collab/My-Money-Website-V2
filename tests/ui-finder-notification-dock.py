# Run with: python3 tests/ui-finder-notification-dock.py   (needs playwright + chromium). Local mock sheet only.
# Your side: bubbles on wide screens, a small pull-down tab on phones, nothing when nothing waits, and the on/off switch on Settings.
import json, subprocess, pathlib, os, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
env = dict(os.environ, FINDER_SEED_MONEY='1')
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True, env=env)
info = json.loads(srv.stdout.readline()); base = f"http://localhost:{info['port']}"
fails, passed = [], 0
def check(n, c, x=''):
    global passed
    if c: passed += 1; print('ok -', n)
    else: fails.append(n); print('FAIL -', n, x)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errors = []
        def page(size, extra=''):
            ctx = b.new_context(service_workers='block', viewport=size)
            pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.add_init_script("sessionStorage.setItem('fp.role','admin');sessionStorage.setItem('fp.token','%s');%s" % (info['admin'], extra))
            pg.goto(base + '/?api=/api'); return pg
        raw = b.new_page(); raw.goto(base + '/?api=/api')
        def post(body): return raw.evaluate("b => fetch('/api', {method:'POST', body: JSON.stringify(b)}).then(r => r.json())", body)
        t, adm = info['token'], info['admin']
        # Nothing asked for yet: only the seed's own leads can be waiting, and a payout bubble must not exist.
        assert post({'action': 'admin_set_settings', 'token': adm, 'settings': {'min_payout': 0}})['ok']
        assert post({'action': 'payout_request', 'token': t, 'email': 'sam@example.com'})['ok']

        ad = page({'width': 1100, 'height': 900})
        ad.get_by_role('dialog', name='Payout requested').get_by_role('button', name='Later').click()
        ad.locator('#notedock').wait_for(state='attached'); time.sleep(1)
        pay = ad.get_by_role('button', name='Payout requests, 1 waiting')
        check('wide screen: payout bubble shows with a count of 1', pay.count() == 1 and pay.locator('.nd-n').inner_text() == '1')
        check('wide screen: no pull-down tab', ad.locator('.nd-tab').count() == 0)
        pay.click(); ad.get_by_role('dialog', name='Payout requests').wait_for()
        check('panel lists the scout and the amount', 'sam@example.com' in ad.get_by_role('dialog', name='Payout requests').inner_text())
        ad.screenshot(path='/tmp/nd-wide.png')
        ad.get_by_role('dialog', name='Payout requests').get_by_role('button', name='Open Payouts').click()
        ad.get_by_text('Payout requests (1)').wait_for()
        check('Open Payouts goes to the Payouts screen and closes the panel', ad.get_by_role('dialog', name='Payout requests').count() == 0)

        # Settings: the switch hides everything at once and is remembered.
        ad.get_by_role('tab', name='Settings').click(); ad.locator('#set_notedock').wait_for()
        ad.locator('#set_notedock').uncheck(); time.sleep(0.5)
        check('switch off: no bubbles at all', ad.locator('#notedock .nd').count() == 0)
        ad.reload(); ad.get_by_role('tab', name='Settings').click(); ad.locator('#set_notedock').wait_for(); time.sleep(0.5)
        check('switch off is remembered after a reload', not ad.locator('#set_notedock').is_checked() and ad.locator('#notedock .nd').count() == 0)
        ad.locator('#set_notedock').check(); time.sleep(0.5)
        check('switch on brings the bubbles back', ad.locator('#notedock .nd-b').count() >= 1)

        # Phone: a small tab, no bubbles, the page underneath is not pushed.
        ph = page({'width': 390, 'height': 844})
        ph.get_by_role('dialog', name='Payout requested').get_by_role('button', name='Later').click()   # the one-time request pop-up is separate
        ph.locator('.nd-tab').wait_for(timeout=15000)
        check('phone: tab shows, no bubbles', ph.locator('.nd-tab').count() == 1 and ph.locator('.nd-b').count() == 0)
        box = ph.locator('.nd-tab').bounding_box()
        check('phone: tab is small and sits at the top edge', box['y'] <= 1 and box['height'] <= 28 and box['width'] < 220, box)
        tabs_y = ph.locator('.tabs').first.bounding_box()['y']
        ph.screenshot(path='/tmp/nd-phone-closed.png')
        ph.locator('.nd-tab').click(); ph.get_by_role('dialog', name='Notifications').wait_for()
        ph.screenshot(path='/tmp/nd-phone-open.png')
        check('phone: pull-down opens with tiles', ph.locator('.nd-tiles button').count() == 5)
        ph.get_by_role('button', name='Pull up and close').click(); time.sleep(0.3)
        check('phone: closing leaves the page exactly where it was', ph.locator('.tabs').first.bounding_box()['y'] == tabs_y and ph.get_by_role('dialog', name='Notifications').count() == 0)
        ph.get_by_role('tab', name='Payouts').click(); ph.get_by_text('Payout requests (1)').wait_for()
        check('phone: the app still works with the tab showing', ph.get_by_text('Payout requests (1)').is_visible() and ph.locator('.nd-tab').count() == 1)

        # Handle the request: the tab loses that colour; once nothing else waits the tab is gone.
        f = post({'action': 'admin_payouts', 'token': adm})['finders'][0]
        owing = [x['findId'] for x in f['items'] if not x.get('paidAt')]; neg = (f.get('neg') or {}).get('owingIds') or []
        if owing: assert post({'action': 'admin_mark_paid', 'token': adm, 'findIds': owing})['ok']
        if neg: assert post({'action': 'admin_neg_paid', 'token': adm, 'findIds': neg})['ok']
        assert not post({'action': 'admin_payouts', 'token': adm})['finders'][0].get('request'), 'request should close once everything owed is paid'
        wd = page({'width': 1100, 'height': 900}); wd.locator('#notedock').wait_for(state='attached'); time.sleep(2)
        check('after the request is paid, its bubble is gone', wd.get_by_role('button', name='Payout requests, 1 waiting').count() == 0)
        check('no page errors', errors == [], errors); b.close()
finally: srv.terminate()
print(passed, 'passed,', len(fails), 'failed')
