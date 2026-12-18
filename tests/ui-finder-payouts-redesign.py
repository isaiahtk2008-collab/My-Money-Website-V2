# Run with: python3 tests/ui-finder-payouts-redesign.py   (needs playwright + chromium). Local mock sheet only.
# Your side: the redesigned Payouts tab: totals, Owed now, bank-style history grouped by day, Quick filters closed until opened, "No receipt" flag on old payouts.
import json, subprocess, pathlib, os
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
env = dict(os.environ, FINDER_SEED_MONEY='1')
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True, env=env)
info = json.loads(srv.stdout.readline()); base = f"http://localhost:{info['port']}"
def ok(n, c): print(('ok - ' if c else 'FAIL - ') + n); assert c, n
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errors = []
        def page(role, token, size):
            ctx = b.new_context(service_workers='block', viewport=size)
            pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.add_init_script("sessionStorage.setItem('fp.role','%s');sessionStorage.setItem('fp.token','%s')" % (role, token))
            pg.goto(base + '/?api=/api'); return pg
        raw = b.new_page(); raw.goto(base + '/?api=/api')
        def post(body): return raw.evaluate("b => fetch('/api', {method:'POST', body: JSON.stringify(b)}).then(r => r.json())", body)
        adm = info['admin']
        f = post({'action': 'admin_payouts', 'token': adm})['finders'][0]
        unpaid = [x['findId'] for x in f['items'] if not x['paidAt']]
        if unpaid:
            r = post({'action': 'admin_mark_paid', 'token': adm, 'findIds': unpaid[:1], 'ref': 'OLD'}); ok('an old style payout is recorded', r.get('ok'))
        for size, tag in (({'width': 390, 'height': 844}, 'phone'), ({'width': 1200, 'height': 900}, 'desktop')):
            ad = page('admin', adm, size)
            for t in ad.get_by_role('tab').all() if False else []: pass
            ad.get_by_text('Payouts', exact=True).first.click()
            ad.get_by_text('Payment history').wait_for()
            ok(tag + ': Owed now and Paid this month show', ad.get_by_text('Paid this month').first.is_visible() and ad.get_by_text('Owed now').first.is_visible())
            ok(tag + ': quick filters are closed at first', not ad.get_by_text('Quick filters', exact=True).last.is_visible() or ad.locator('.ph-filters').is_hidden())
            ok(tag + ': old payout carries a No receipt flag', ad.locator('.ph-noreceipt').first.is_visible())
            ad.get_by_role('button', name='Quick filters').click()
            ok(tag + ': quick filters open on tap', ad.locator('.ph-filters').is_visible())
            ad.locator('.ph-chip', has_text='Disputed').click()
            ok(tag + ': a filter hides other rows', ad.locator('.ph-noreceipt').count() == 0)
            ad.locator('.ph-chip', has_text='No receipt').click()
            ok(tag + ': No receipt filter shows the old payout', ad.locator('.ph-noreceipt').first.is_visible())
            ad.locator('.ph-row').first.click()
            ad.get_by_role('button', name='Add screenshot').click()
            dlg = ad.get_by_role('dialog', name='Add an earlier payment'); dlg.wait_for()
            ok(tag + ': Add screenshot opens the form with the scout locked', dlg.get_by_label('Scout', exact=True).is_disabled())
            dlg.get_by_role('button', name='Cancel').click()
            ad.screenshot(path='/tmp/redesign-%s.png' % tag, full_page=True)
        ok('no page errors', not errors)
finally:
    srv.terminate()
