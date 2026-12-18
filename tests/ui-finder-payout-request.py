# Run with: python3 tests/ui-finder-payout-request.py   (needs playwright + chromium). Local mock sheet only.
# Scout asks for a payout on a phone screen, your side gets the pop-up once, and paying closes the request.
import json, subprocess, pathlib, sys
import sys; sys.path.insert(0, str(__import__('pathlib').Path(__file__).resolve().parent / 'helpers'))
from finder_ui import open_scout
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline()); base = f"http://localhost:{info['port']}"
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errors = []
        def page(role, token, extra='', size={'width': 390, 'height': 844}):
            pg = b.new_context(service_workers='block', viewport=size).new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.add_init_script("sessionStorage.setItem('fp.role','%s');sessionStorage.setItem('fp.token','%s');%s" % (role, token, extra))
            pg.goto(base + '/?api=/api'); return pg
        raw = b.new_page(); raw.goto(base + '/?api=/api')
        def post(body): return raw.evaluate("b => fetch('/api', {method:'POST', body: JSON.stringify(b)}).then(r => r.json())", body)
        t, adm = info['token'], info['admin']
        def confirm_all(tok):
            # The scout must confirm each payment with a screenshot before the pop-up goes away; here the confirmation is made directly.
            for q in post({'action': 'my_payouts', 'token': tok})['payments']:
                if q['status'] == 'Awaiting':
                    r = raw.evaluate("b => fetch('/api', {method:'POST', body: JSON.stringify(b)}).then(r => r.json())", {'action': 'pay_confirm', 'token': tok, 'payId': q['id'], 'proof': 'data:image/jpeg;base64,' + __import__('base64').b64encode(('shot-' + q['id']).encode()).decode(), 'hash': {}, 'read': {'ok': False}, 'final': {'amount': '%.2f' % q['amount'], 'date': ''}})
                    assert r['ok'], r
        assert post({'action': 'submit', 'token': t, 'url': 'https://www.kijiji.ca/v-phone/x/1001001', 'listingType': 'sent', 'deviceType': 'Phone', 'noPrice': True, 'dealbreakersConfirmed': True, 'sendId': 'p1'})['ok']
        fid = post({'action': 'my_finds', 'token': t})['finds'][0]['Find ID']
        post({'action': 'admin_set_status', 'token': adm, 'findId': fid, 'status': 'Accepted'})
        assert post({'action': 'admin_pay_accepted', 'token': adm, 'findId': fid})['ok']
        sc = page('finder', t, "sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s')" % info['fid'])
        def earn(pg):
            pg.wait_for_selector('.tab'); 
            if not pg.get_by_role('tab', name='Earnings').is_visible(): pg.get_by_role('button', name='More').click()
            pg.get_by_role('tab', name='Earnings').click()
        # Under the $125 payout amount the scout can still request early, and is told how far off the amount is.
        assert post({'action': 'admin_set_settings', 'token': adm, 'settings': {'min_payout': 125}})['ok']
        low = page('finder', t, "sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s')" % info['fid']); earn(low)
        low.wait_for_selector('text=to go')
        assert low.get_by_role('button', name='Request early').is_enabled(), 'early request should be allowed'
        assert 'request it sooner' in low.evaluate("document.querySelector('#mount > div').shadowRoot.textContent")
        # At or above the payout amount the scout is asked to request.
        assert post({'action': 'admin_set_settings', 'token': adm, 'settings': {'min_payout': 1}})['ok']
        hi = page('finder', t, "sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s')" % info['fid']); earn(hi)
        hi.get_by_role('button', name='Request payout').wait_for()
        assert 'You have reached $1' in hi.evaluate("document.querySelector('#mount > div').shadowRoot.textContent")
        assert post({'action': 'admin_set_settings', 'token': adm, 'settings': {'min_payout': 0}})['ok']
        sc = page('finder', t, "sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s')" % info['fid'])
        earn(sc)
        sc.get_by_role('button', name='Request payout').click()
        box = sc.get_by_role('dialog'); box.get_by_label('Email').fill('bad'); box.get_by_role('button', name='Yes, send it here').click()
        assert 'valid email' in box.inner_text()
        box.get_by_label('Email').fill('sam@example.com'); sc.screenshot(path='/tmp/s1.png')
        box.get_by_role('button', name='Yes, send it here').dblclick()
        sc.get_by_text('Request sent').wait_for(); assert '1 to 7 days' in sc.get_by_role('dialog').inner_text()
        sc.get_by_role('button', name='Got it').click()
        assert sc.get_by_role('button', name='Payout requested').is_disabled()
        sc.reload(); earn(sc); sc.get_by_role('button', name='Payout requested').wait_for(); sc.screenshot(path='/tmp/s2.png')
        ad = page('admin', adm, '', {'width': 1100, 'height': 800})
        pop = ad.get_by_role('dialog', name='Payout requested'); pop.wait_for()
        assert 'sam@example.com' in pop.inner_text() and '$' in pop.inner_text(); ad.screenshot(path='/tmp/a1.png')
        pop.get_by_role('button', name='View in Payouts').click(); ad.get_by_text('Payout requests (1)').wait_for(); ad.screenshot(path='/tmp/a2.png')
        ad.reload(); ad.wait_for_timeout(3000); assert ad.get_by_role('dialog').count() == 0, 'pop-up came back'
        ad.get_by_role('tab', name='Payouts').click(); open_scout(ad); ad.get_by_role('button', name='Pay $').click(); dlg = ad.get_by_role('dialog', name='Record payment'); dlg.get_by_role('button', name='Mark sent').click(); dlg.get_by_role('button', name='Tap again').click(); ad.get_by_role('dialog').get_by_role('button', name='Done').click()
        ad.get_by_text('Payout requests (1)').wait_for(state='detached')
        confirm_all(t)
        sc.reload(); sc.get_by_role('dialog', name='Money just landed').get_by_role('button', name='Nice').click(); earn(sc); sc.wait_for_timeout(3000)
        assert sc.get_by_role('button', name='Payout requested').count() == 0 and sc.get_by_role('button', name='Request payout').count() == 0
        assert not errors, errors
        print('ok - request, pop-up once, pay closes it')
        b.close()
finally:
    srv.terminate()
