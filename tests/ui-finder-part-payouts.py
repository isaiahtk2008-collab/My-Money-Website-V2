# Run with: python3 tests/ui-finder-part-payouts.py   (needs playwright + chromium). Local mock sheet only.
# Your side: Pay part pop-up (live preview, limits, copy buttons, two-tap confirm), the request pop-up copy buttons, and what the scout sees.
import json, subprocess, pathlib, os
import sys; sys.path.insert(0, str(__import__('pathlib').Path(__file__).resolve().parent / 'helpers'))
from finder_ui import open_scout
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
env = dict(os.environ, FINDER_SEED_MONEY='1')
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True, env=env)
info = json.loads(srv.stdout.readline()); base = f"http://localhost:{info['port']}"
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errors = []
        def page(role, token, extra='', size={'width': 390, 'height': 844}):
            ctx = b.new_context(service_workers='block', viewport=size, permissions=['clipboard-read', 'clipboard-write'])
            pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.add_init_script("sessionStorage.setItem('fp.role','%s');sessionStorage.setItem('fp.token','%s');%s" % (role, token, extra))
            pg.goto(base + '/?api=/api'); return pg
        raw = b.new_page(); raw.goto(base + '/?api=/api')
        def post(body): return raw.evaluate("b => fetch('/api', {method:'POST', body: JSON.stringify(b)}).then(r => r.json())", body)
        t, adm = info['token'], info['admin']
        # Two more accepted links, each owed $10 and not bought (the seed already has two negotiations and one bought device).
        for n in (1, 2):
            assert post({'action': 'submit', 'token': t, 'url': 'https://www.kijiji.ca/v-phone/x/90000%d' % n, 'listingType': 'sent', 'deviceType': 'Phone', 'noPrice': True, 'dealbreakersConfirmed': True, 'sendId': 'pp%d' % n})['ok']
        ids = [f['Find ID'] for f in post({'action': 'my_finds', 'token': t})['finds'] if 'x/90000' in f.get('Listing URL', '')]
        assert len(ids) == 2, ids
        for i in ids:
            assert post({'action': 'admin_set_status', 'token': adm, 'findId': i, 'status': 'Accepted'})['ok']
            assert post({'action': 'admin_pay_accepted', 'token': adm, 'findId': i, 'paid': False})['ok']
        def owing():
            f = post({'action': 'admin_payouts', 'token': adm})['finders'][0]
            return round((f['totals']['owing'] + f['neg']['owing']) * 100) / 100
        assert owing() == 30.2, owing()
        # A scout request, so the new-request pop-up and the Payouts request card both show.
        assert post({'action': 'admin_set_settings', 'token': adm, 'settings': {'min_payout': 0}})['ok']
        assert post({'action': 'payout_request', 'token': t, 'email': 'sam@example.com'})['ok']

        ad = page('admin', adm, '', {'width': 1100, 'height': 900})
        pop = ad.get_by_role('dialog', name='Payout requested'); pop.wait_for()
        for name in ('Copy name', 'Copy email', 'Copy amount', 'Copy message'): assert pop.get_by_role('button', name=name).is_visible(), name
        pop.get_by_role('button', name='Copy email').click(); assert ad.evaluate('navigator.clipboard.readText()') == 'sam@example.com'
        pop.get_by_role('button', name='Copy amount').click(); assert ad.evaluate('navigator.clipboard.readText()') == '30.20', ad.evaluate('navigator.clipboard.readText()')
        pop.get_by_role('button', name='View in Payouts').click(); ad.get_by_text('Payout requests (1)').wait_for()
        ad.screenshot(path='/tmp/pp1.png')

        open_scout(ad); ad.get_by_role('button', name='Pay part...').click()
        dlg = ad.get_by_role('dialog', name='Pay part of the balance'); dlg.wait_for()
        amt = dlg.get_by_label('Amount to send now')
        assert 'owed $30.20' in dlg.inner_text(), dlg.inner_text()
        assert dlg.get_by_role('button', name='Mark sent').is_disabled()                       # nothing typed yet
        amt.fill('99'); assert 'cannot send more than that' in dlg.inner_text(); assert dlg.get_by_role('button', name='Mark sent').is_disabled()
        amt.fill('abc'); assert 'Enter the amount as a number' in dlg.inner_text()
        amt.fill('12')
        t1 = dlg.inner_text()
        assert 'Paid now' in t1 and '$12' in t1 and 'Still owed after' in t1 and '$18.20' in t1 and 'Covers the oldest first' in t1 and 'paid in full' in t1 and '(part paid)' in t1, t1
        assert 'Their request stays open: $18.20 of $30.20 still to send.' in t1, t1
        assert 'Adds ' in t1 and 'to Expenses' in t1, t1
        # Chips fill the amount.
        dlg.get_by_role('button', name='Half $15.10').click(); assert amt.input_value() == '15.10'
        dlg.get_by_role('button', name='All $30.20').click(); assert amt.input_value() == '30.20' and 'This covers what they asked for.' in dlg.inner_text()
        amt.fill('12')
        # The copy buttons use what is typed right now.
        dlg.get_by_role('button', name='Copy amount').click(); assert ad.evaluate('navigator.clipboard.readText()') == '12.00'
        dlg.get_by_role('button', name='Copy name').click(); assert ad.evaluate('navigator.clipboard.readText()') == 'Sam'
        dlg.get_by_role('button', name='Copy message').click(); assert ad.evaluate('navigator.clipboard.readText()').startswith('Finder payout ')
        dlg.get_by_label('e-Transfer reference (optional)').fill('ET-77')
        ad.screenshot(path='/tmp/pp2.png')
        go = dlg.get_by_role('button', name='Mark sent'); go.click()
        assert owing() == 30.2                                                                 # the first tap only arms it
        dlg.get_by_role('button', name='Tap again: mark $12 sent').click()
        dlg = ad.get_by_role('dialog'); dlg.get_by_text('Marked $12 sent').wait_for(); t2 = dlg.inner_text(); assert 'null' not in t2, t2
        assert 'is now owed $18.20' in t2 and 'part paid' not in t2 and 'owed' in t2 and 'added to Expenses' in t2, t2
        ad.screenshot(path='/tmp/pp3.png')
        assert owing() == 18.2, owing()
        dlg.get_by_role('button', name='Done').click(); dlg.wait_for(state='detached')
        f = post({'action': 'admin_payouts', 'token': adm})['finders'][0]
        assert f['request']['amount'] == 18.2 and f['request']['sent'] == 12 and f['request']['requested'] == 30.2, f['request']
        ad.get_by_text('12 of the $30.20 they asked for is already sent.'.replace('12', '$12')).wait_for()
        part = [x for x in f['items'] if x['part'] > 0]; assert len(part) == 1 and part[0]['part'] == 2, part

        # The scout sees it, and is told how much of the request was sent.
        for q in post({'action': 'my_payouts', 'token': t})['payments']:
            if q['status'] == 'Awaiting':
                r = raw.evaluate("b => fetch('/api', {method:'POST', body: JSON.stringify(b)}).then(r => r.json())", {'action': 'pay_confirm', 'token': t, 'payId': q['id'], 'proof': 'data:image/jpeg;base64,' + __import__('base64').b64encode(('shot-' + q['id']).encode()).decode(), 'hash': {}, 'read': {'ok': False}, 'final': {'amount': '%.2f' % q['amount'], 'date': ''}}); assert r['ok'], r
        sc = page('finder', t, "sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s')" % info['fid'])
        sc.wait_for_selector('.tab'); sc.wait_for_timeout(1500)
        al = sc.get_by_role('dialog')
        if al.count(): al.get_by_role('button').last.click(); al.wait_for(state='detached')
        if not sc.get_by_role('tab', name='Earnings').is_visible(): sc.get_by_role('button', name='More').click()
        sc.get_by_role('tab', name='Earnings').click()
        sc.get_by_text('Payout requested: $30.20').wait_for()
        txt = sc.evaluate("document.querySelector('#mount > div').shadowRoot.textContent")
        assert '$12 of it was sent. $18.20 is still on its way to sam@example.com.' in txt, txt[:600]
        assert '$2 paid, $8 owed' in txt, txt[:900]
        sc.screenshot(path='/tmp/pp4.png')

        # Phone screen for the pop-up (your side on a phone).
        ph = page('admin', adm, '', {'width': 390, 'height': 844}); ph.wait_for_timeout(1500)
        while ph.get_by_role('dialog').count(): ph.get_by_role('dialog').last.get_by_role('button', name='Later').click(); ph.wait_for_timeout(300)
        ph.get_by_role('tab', name='Payouts').click(); open_scout(ph); ph.get_by_role('button', name='Pay part...').click()
        d2 = ph.get_by_role('dialog', name='Pay part of the balance'); d2.wait_for(); d2.get_by_label('Amount to send now').fill('10'); ph.screenshot(path='/tmp/pp5.png')
        d2.get_by_role('button', name='Cancel').click(); d2.wait_for(state='detached')
        assert not errors, errors
        print('ok - Pay part: preview, limits, copy buttons, confirm, request and scout views')
        b.close()
finally:
    srv.terminate()
