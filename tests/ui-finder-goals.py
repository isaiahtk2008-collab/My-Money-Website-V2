# Run with: python3 tests/ui-finder-goals.py   (needs playwright + chromium). Local mock sheet only.
# A scout sets a goal, hits a milestone, gets the payday pop-up, and you change the weekly challenge.
import json, subprocess, pathlib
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
        def earn(n):
            before = [f['Find ID'] for f in post({'action': 'my_finds', 'token': t})['finds']]
            assert post({'action': 'submit', 'token': t, 'url': 'https://www.kijiji.ca/v-phone/x/%d' % n, 'listingType': 'sent', 'deviceType': 'Phone', 'noPrice': True, 'dealbreakersConfirmed': True, 'sendId': 'u%d' % n})['ok']
            fid = [f['Find ID'] for f in post({'action': 'my_finds', 'token': t})['finds'] if f['Find ID'] not in before][0]
            post({'action': 'admin_set_status', 'token': adm, 'findId': fid, 'status': 'Accepted'})
            assert post({'action': 'admin_pay_accepted', 'token': adm, 'findId': fid})['ok']
            return fid
        me = "sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s')" % info['fid']
        sc = page('finder', t, me)
        sc.get_by_role('tab', name='Rewards').click()
        sc.get_by_role('button', name='Set a goal').click()
        box = sc.get_by_role('dialog'); box.get_by_label('What are you saving for?').fill('New headphones')
        box.get_by_label('How much? ($)').fill('40'); sc.screenshot(path='/tmp/g1.png')
        box.get_by_role('button', name='Start my goal').click()
        sc.get_by_role('button', name='Goal', exact=True).click(); sc.get_by_text('New headphones: $40 to go').wait_for()
        fid = earn(3000001); sc.reload()
        d = sc.get_by_role('dialog', name='Milestone hit!'); d.wait_for(); sc.screenshot(path='/tmp/g2.png'); d.get_by_role('button', name='Nice').click()
        sc.get_by_role('tab', name='Home').click(); sc.wait_for_timeout(2500); sc.get_by_text('New headphones: $30 to go').wait_for(); sc.screenshot(path='/tmp/g3.png')
        sc.get_by_role('tab', name='Rewards').click()
        for part in ['Overview', 'Goal', 'Points', 'Badges']:
            sc.get_by_role('button', name=part, exact=True).click(); sc.screenshot(path='/tmp/r-%s.png' % part)
        sc.get_by_role('tab', name='Home').click()
        assert not sc.get_by_role('tab', name='Drafts').is_visible()
        assert '[object' not in sc.locator('main').inner_text()
        post({'action': 'admin_mark_paid', 'token': adm, 'findIds': [fid]}); sc.reload()
        d = sc.get_by_role('dialog', name='Money just landed'); d.wait_for(); sc.screenshot(path='/tmp/g4.png'); d.get_by_role('button', name='Nice').click()
        sc.reload(); sc.get_by_text('New headphones: $30 to go').wait_for(); sc.wait_for_timeout(500); assert sc.get_by_role('dialog').count() == 0
        ad = page('admin', adm, '', {'width': 1100, 'height': 900})
        ad.wait_for_selector('.tab')
        if not ad.get_by_role('tab', name='Settings').is_visible(): ad.get_by_role('button', name='More').click()
        ad.get_by_role('tab', name='Settings').click()
        ad.get_by_label("This week's challenge").select_option('custom'); ad.get_by_label('Challenge', exact=True).fill('Send 4 phones')
        ad.get_by_role('button', name='Save challenge').click(); ad.get_by_text('Saved.', exact=True).wait_for()
        ad.get_by_role('button', name='Save challenge').scroll_into_view_if_needed(); ad.screenshot(path='/tmp/g5.png')
        ad.get_by_role('button', name='Save points').click(); ad.get_by_text('Points saved').wait_for()
        ad.get_by_label('Goals, points, levels and pop-ups for finders').uncheck(); ad.get_by_role('button', name='Save settings').click(); ad.get_by_text('Settings saved').first.wait_for()
        sc.reload(); sc.get_by_role('heading', name='Earnings').wait_for(); sc.wait_for_timeout(1000)
        assert not sc.get_by_role('tab', name='Rewards').is_visible() and sc.get_by_role('tab', name='Drafts').is_visible() and not sc.get_by_role('heading', name='Rewards').is_visible()
        sc.screenshot(path='/tmp/g6.png', full_page=True)
        assert not errors, errors
        print('ok - goals UI')
finally:
    srv.kill()
