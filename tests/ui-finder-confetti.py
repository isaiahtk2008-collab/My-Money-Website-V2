# Run with: python3 tests/ui-finder-confetti.py   (needs playwright + chromium). Local mock sheet only; never touches Google.
# Confetti on the scout's earned moments: payout requested and reward collected. None when motion is reduced, none on a failed request, and it cleans itself up.
import json, subprocess, pathlib, sys, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from finder_ui import open_tab
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
fails, passed = [], 0
def check(n, c, x=''):
    global passed
    if c: passed += 1; print('ok -', n)
    else: fails.append(n); print('FAIL -', n, x)
def poll(fn, secs=3):
    end = time.time() + secs
    while time.time() < end:
        if fn(): return True
        time.sleep(0.05)
    return False
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline()); base = f"http://localhost:{info['port']}"
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errors = []
        def page(size, motion='no-preference'):
            pg = b.new_context(service_workers='block', viewport=size, reduced_motion=motion).new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.add_init_script("sessionStorage.setItem('fp.role','finder');sessionStorage.setItem('fp.token','%s');sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s')" % (info['token'], info['fid']))
            pg.goto(base + '/?api=/api'); return pg
        raw = b.new_page(); raw.goto(base + '/?api=/api')
        def post(body): return raw.evaluate("b => fetch('/api', {method:'POST', body: JSON.stringify(b)}).then(r => r.json())", body)
        t, adm = info['token'], info['admin']
        assert post({'action': 'submit', 'token': t, 'url': 'https://www.kijiji.ca/v-phone/x/1001001', 'listingType': 'sent', 'deviceType': 'Phone', 'noPrice': True, 'dealbreakersConfirmed': True, 'sendId': 'p1'})['ok']
        fid = post({'action': 'my_finds', 'token': t})['finds'][0]['Find ID']
        post({'action': 'admin_set_status', 'token': adm, 'findId': fid, 'status': 'Accepted'})
        assert post({'action': 'admin_pay_accepted', 'token': adm, 'findId': fid})['ok']
        assert post({'action': 'admin_set_settings', 'token': adm, 'settings': {'min_payout': 0}})['ok']
        def earn(pg):
            pg.wait_for_selector('.tab')
            if not pg.get_by_role('tab', name='Earnings').is_visible(): pg.get_by_role('button', name='More').click()
            pg.get_by_role('tab', name='Earnings').click()
        # ---- phone: a bad email does not burst; a good one does, then the layer cleans itself up
        pg = page({'width': 390, 'height': 844}); earn(pg)
        pg.get_by_role('button', name='Request payout').click()
        box = pg.get_by_role('dialog'); box.get_by_label('Email').fill('bad'); box.get_by_role('button', name='Yes, send it here').click()
        time.sleep(0.4); check('no confetti when the request is refused', pg.locator('.fp-confetti').count() == 0)
        box.get_by_label('Email').fill('sam@example.com'); box.get_by_role('button', name='Yes, send it here').click()
        check('confetti appears when the payout request goes through', poll(lambda: pg.locator('.fp-confetti i').count() >= 20))
        time.sleep(0.25); pg.screenshot(path='/tmp/confetti-phone.png')
        check('confetti never blocks taps (click-through, hidden from screen readers)', pg.evaluate("(() => { const l = document.querySelector('#mount > div').shadowRoot.querySelector('.fp-confetti'); return !l || (getComputedStyle(l).pointerEvents === 'none' && l.getAttribute('aria-hidden') === 'true'); })()"))
        check('confetti removes itself', poll(lambda: pg.locator('.fp-confetti').count() == 0, 4))
        check('phone: no sideways scroll', pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
        # ---- reduced motion: pay the first request, owe a new one, and ask again with motion reduced: request goes through, no pieces
        assert post({'action': 'admin_mark_paid', 'token': adm, 'findIds': [fid]})['marked'] == 1
        for q in post({'action': 'my_payouts', 'token': t})['payments']:    # the scout has to confirm the payment before anything else (done directly here; the pop-up is tested elsewhere)
            if q['status'] == 'Awaiting':
                assert post({'action': 'pay_confirm', 'token': t, 'payId': q['id'], 'proof': 'data:image/jpeg;base64,' + __import__('base64').b64encode(('shot-' + q['id']).encode()).decode(), 'hash': {}, 'read': {'ok': False}, 'final': {'amount': '%.2f' % q['amount'], 'date': ''}})['ok']
        assert post({'action': 'submit', 'token': t, 'url': 'https://www.kijiji.ca/v-phone/x/1001002', 'listingType': 'sent', 'deviceType': 'Phone', 'noPrice': True, 'dealbreakersConfirmed': True, 'sendId': 'p2'})['ok']
        fid2 = [f for f in post({'action': 'my_finds', 'token': t})['finds'] if f['Find ID'] != fid][0]['Find ID']
        post({'action': 'admin_set_status', 'token': adm, 'findId': fid2, 'status': 'Accepted'})
        assert post({'action': 'admin_pay_accepted', 'token': adm, 'findId': fid2})['ok']
        lp = page({'width': 390, 'height': 844}); lp.get_by_text('Money just landed').wait_for(); lp.get_by_role('button', name='Nice').click()
        check('confetti bursts from Nice on the "Money just landed" pop-up', poll(lambda: lp.locator('.fp-confetti i').count() >= 20))
        rm = page({'width': 1280, 'height': 800}, 'reduce'); rm.wait_for_selector('.tab')
        earn(rm)
        rm.get_by_role('button', name='Request payout').click()
        rb = rm.get_by_role('dialog'); rb.get_by_label('Email').fill('sam@example.com'); rb.get_by_role('button', name='Yes, send it here').click()
        rm.get_by_text('Request sent').wait_for(); time.sleep(0.3)
        check('reduced motion: request still goes through, no confetti', rm.locator('.fp-confetti').count() == 0)
        # ---- desktop: collect a ready reward
        dk = page({'width': 1280, 'height': 800}); open_tab(dk, 'Rewards'); dk.wait_for_selector('.rw-nav')
        dk.locator('.rw-nav').get_by_role('button', name='Badges', exact=True).click(); time.sleep(0.3)
        col = dk.get_by_role('button', name='Collect', exact=False)
        if col.count():
            col.first.click()
            check('confetti bursts when a reward is collected', poll(lambda: dk.locator('.fp-confetti i').count() >= 20))
            time.sleep(0.3); dk.screenshot(path='/tmp/confetti-desktop.png')
        else:
            print('note - no ready reward in the seed to collect (source test covers the wiring)')
        check('no page errors', not errors, errors)
        b.close()
finally:
    srv.terminate()
print(f'{passed} passed, {len(fails)} failed')
if fails: sys.exit(1)
