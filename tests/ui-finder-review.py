# Run with: python3 tests/ui-finder-review.py   (needs playwright + chromium). Local mock sheet, demo data only.
# A scout asks for a review of a rejected lead (the quiet card, the form, the status), never sees a Disputes tab;
# Isaiah sees it under Disputes (admin only), replies, and overturns it. Phone and desktop sizes.
import json, subprocess, pathlib, sys, tempfile
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from finder_ui import open_tab, hold
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline()); base = f"http://localhost:{info['port']}"
passed = 0
def ok(msg, cond, extra=''):
    global passed
    if not cond: print('FAIL -', msg, extra); sys.exit(1)
    passed += 1; print('ok -', msg)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errors = []
        def page(role, token, size):
            pg = b.new_context(service_workers='block', viewport=size).new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.add_init_script("sessionStorage.setItem('fp.role','%s');sessionStorage.setItem('fp.token','%s');" % (role, token))
            pg.goto(base + '/?api=/api'); return pg
        raw = b.new_page(); raw.goto(base + '/?api=/api')
        def post(body): return raw.evaluate("b => fetch('/api', {method:'POST', body: JSON.stringify(b)}).then(r => r.json())", body)
        t, adm = info['token'], info['admin']
        n = 0
        for label, size in (('phone', {'width': 390, 'height': 844}), ('desktop', {'width': 1200, 'height': 800})):
            n += 1
            r = post({'action': 'submit', 'token': t, 'url': 'https://www.kijiji.ca/v-phone/x/9100%d' % n, 'listingType': 'sent', 'deviceType': 'Phone', 'noPrice': True, 'dealbreakersConfirmed': True, 'sendId': 'rv%d' % n})
            ok(label + ': a lead is sent', r['ok'], r)
            fid = r['findId']
            ok(label + ': it is rejected', post({'action': 'admin_set_status', 'token': adm, 'findId': fid, 'status': 'Rejected', 'reason': 'Too far'})['ok'])
            sc = page('finder', t, size); sc.wait_for_selector('.tab')
            for _ in range(3):
                if sc.get_by_role('dialog').count(): sc.get_by_role('dialog').last.get_by_role('button', name='Later').click(); sc.wait_for_timeout(200)
            ok(label + ': a scout has no Disputes tab', sc.get_by_role('tab', name='Disputes').count() == 0)
            open_tab(sc, 'My leads'); sc.wait_for_timeout(600)
            sc.get_by_role('button', name='Passed').first.click(); sc.wait_for_timeout(300)
            sc.locator('.card', has_text='Link from Kijiji').first.click()
            sc.wait_for_selector('text=Something look off?', timeout=8000)
            ok(label + ': the quiet card says Request a review, not Dispute', sc.get_by_role('button', name='Request a review').count() == 1 and sc.locator('text=/dispute/i').count() == 0)
            sc.get_by_role('button', name='Request a review').click()
            sc.screenshot(path='/tmp/rv-form-%s.png' % label, full_page=True)
            sc.get_by_role('button', name='Send request').click()
            ok(label + ': a request with no reason is refused', sc.locator('text=Pick what we should look at.').count() == 1)
            sc.get_by_label('I think you bought this device').check(); sc.fill('#revnote', 'I saw it sold on your page')
            sc.get_by_role('button', name='Send request').click()
            sc.wait_for_selector('text=Under review', timeout=8000)
            ok(label + ': the scout now sees Under review and their own message', sc.locator('text=I saw it sold on your page').count() >= 1)
            sc.screenshot(path='/tmp/rv-status-%s.png' % label, full_page=True)
            ok(label + ': the request card is gone for this lead', sc.get_by_role('button', name='Request a review').count() == 0)
            ad = page('admin', adm, size); ad.wait_for_selector('.tab')
            for _ in range(3):
                if ad.get_by_role('dialog').count(): ad.get_by_role('dialog').last.get_by_role('button', name='Later').click(); ad.wait_for_timeout(200)
            ad.get_by_role('tab', name='Disputes').click(); ad.wait_for_selector('text=Needs you')
            ok(label + ': the admin sees the request in Disputes', ad.locator('text=I think you bought this device').count() >= 1)
            ad.locator('button.card', has_text='I think you bought this device').first.click()
            ad.wait_for_selector('#revdetail:not([hidden]) >> text=The scout says')
            ad.fill('#revdetail textarea', 'Which listing?'); ad.get_by_role('button', name='Ask for more info').click(); ad.wait_for_timeout(700)
            ad.get_by_role('tab', name='Disputes').click(); ad.wait_for_selector('text=Needs you')
            ad.locator('button.card', has_text='waiting on scout').first.click(); ad.wait_for_selector('text=Which listing?')
            ok(label + ': ask for info shows as waiting on the scout', True)
            ad.screenshot(path='/tmp/rv-admin-%s.png' % label, full_page=True)
            hold(ad.get_by_role('button', name='Overturn and accept lead'))
            ad.wait_for_selector('text=Overturned', timeout=8000)
            ok(label + ': the admin overturned it (hold to confirm)', True)
            sc.reload(); sc.wait_for_selector('.tab'); open_tab(sc, 'My leads'); sc.wait_for_timeout(600)
            ok(label + ': the lead is Accepted for the scout', post({'action': 'get_find', 'token': t, 'findId': fid})['find']['Status'] == 'Accepted')
        # Settings: the receipts card and review rules
        ad = page('admin', adm, {'width': 1200, 'height': 800}); ad.wait_for_selector('.tab')
        for _ in range(3):
            if ad.get_by_role('dialog').count(): ad.get_by_role('dialog').last.get_by_role('button', name='Later').click(); ad.wait_for_timeout(200)
        ad.get_by_role('tab', name='Settings').click(); ad.wait_for_selector('text=Send receipts from')
        ok('settings: the sender dropdown lists the Gmail addresses', ad.locator('#rc_from option').count() >= 2)
        ad.select_option('#rc_from', 'newbiz@example.com'); ad.fill('#rc_name', 'Isaiah Finders'); ad.get_by_role('button', name='Save', exact=True).first.click()
        ad.wait_for_selector('text=Saved.'); ok('settings: a new sender is saved without touching the script', post({'action': 'admin_receipts', 'token': adm})['from'] == 'newbiz@example.com')
        ok('settings: dispute rules are there', ad.locator('text=Days after a rejection a scout can ask').count() == 1)
        ok('no page errors', not errors, errors)
        b.close()
finally:
    srv.terminate()
print(passed, 'checks passed')
