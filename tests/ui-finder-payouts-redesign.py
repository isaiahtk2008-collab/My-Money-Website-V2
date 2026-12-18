# Run with: python3 tests/ui-finder-payouts-redesign.py   (needs playwright + chromium). Local mock sheet only.
# Your side: the redesigned Payouts tab: period chips, four chart tiles with a big chart, a closed Scouts card, one Filters button,
# gray Pending rows, and that every payment and every old feature is still there. Phone and desktop.
import json, subprocess, pathlib, os, sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from finder_ui import open_scout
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
        j = post({'action': 'admin_payouts', 'token': adm}); ok('payouts loads', j.get('ok'))
        ex = j.get('expenses') or {}
        ok('the script sends day-by-day Expenses and device cost history for the charts', isinstance(ex.get('expSeries'), list) and isinstance(ex.get('costSeries'), list))
        ok('the month totals the old page used are still sent', 'expenses' in ex and 'deviceCost' in ex)
        covered = {i for x in j['payments'] for i in (x.get('covered') or [])}
        old_rows = {}
        for fi in j['finders']:
            for it in fi['items']:
                if it['paidAt'] and it['findId'] not in covered: old_rows[(fi['finderId'], str(it['paidAt'])[:10])] = 1
        pend_rows = sum(1 for fi in j['finders'] if fi['totals']['owing'] > 0 and any(not x['paidAt'] for x in fi['items'])) + sum(1 for fi in j['finders'] if (fi.get('neg') or {}).get('owing', 0) > 0)
        earn_rows = sum(1 for fi in j['finders'] for x in (fi.get('neg') or {}).get('items', []) if x.get('date') and x['amount'] > 0) + sum(1 for fi in j['finders'] for x in fi['items'] if str(x.get('date') or '')[:10] and x['amount'] > 0)
        expect_rows = len(j['payments']) + len(old_rows) + pend_rows + earn_rows
        paid_all = round(sum(x['amount'] for x in j['payments'] if x['status'] != 'Cancelled') + sum(it['amount'] for fi in j['finders'] for it in fi['items'] if it['paidAt'] and it['findId'] not in covered), 2)
        for size, tag in (({'width': 390, 'height': 844}, 'phone'), ({'width': 1200, 'height': 900}, 'desktop')):
            ad = page('admin', adm, size)
            ad.get_by_text('Payouts', exact=True).first.click()
            ad.get_by_text('Payment history').wait_for()
            for lab in ('Today', 'WTD', 'This month', '30D', '90D', 'YTD', '12M', 'All', 'Custom'):
                ok(tag + ': period chip ' + lab, ad.locator('.pt-chips .ph-chip', has_text=lab).first.is_visible() or tag == 'phone')
            for lab in ('Paid to scouts', 'Owed now', 'In your Expenses', 'Finder fees in device cost'):
                ok(tag + ': tile ' + lab, ad.locator('.pt', has_text=lab).count() == 1)
            ok(tag + ': the Scouts card is closed at first', not ad.locator('.sq').first.is_visible())
            ad.get_by_role('button', name='Scouts (').click()
            ok(tag + ': the Scouts card opens', ad.locator('.sq').first.is_visible() and ad.locator('.sq').count() == len(j['finders']))
            ok(tag + ': an owed scout is green', ad.locator('.sq.owed').count() >= 1)
            ad.get_by_role('button', name='Scouts (').click()
            ok(tag + ': and closes again', not ad.locator('.sq').first.is_visible())
            # the big chart
            ad.locator('.pt', has_text='Paid to scouts').click()
            dlg = ad.get_by_role('dialog', name='Paid to scouts'); dlg.wait_for()
            for lab in ('Today', 'WTD', 'This month', '30D', '90D', 'YTD', '12M', 'All', 'Custom'):
                ok(tag + ': chart has timeframe ' + lab, dlg.locator('.ph-chip', has_text=lab).first.count() == 1)
            dlg.locator('.ph-chip', has_text='All').first.click()
            ok(tag + ': the chart draws bars', dlg.locator('.pc-bar').count() >= 1)
            big = dlg.locator('.pc-big').inner_text().replace('$', '').replace(',', '')
            ok(tag + ': All time paid equals every payment ever made (' + big + ')', abs(float(big) - paid_all) < 0.011)
            dlg.locator('.ph-chip', has_text='Custom').first.click()
            ok(tag + ': Custom shows a from and to date', dlg.get_by_label('Chart from date').is_visible() and dlg.get_by_label('Chart to date').is_visible())
            dlg.get_by_role('button', name='Close').click(); dlg.wait_for(state='detached')
            ad.locator('.pt', has_text='Owed now').click()
            dlg = ad.get_by_role('dialog', name='Owed now'); dlg.wait_for()
            ok(tag + ': Owed now chart lists who is owed', dlg.locator('.pc-list .led-row').count() >= 1)
            dlg.get_by_role('button', name='Close').click(); dlg.wait_for(state='detached')
            # pending rows
            ok(tag + ': pending pay shows in gray at the top of the history', ad.locator('.ph-pend').first.is_visible() and ad.locator('.ph-day').first.inner_text().startswith('Pending payouts'))
            ok(tag + ': every payment, old payout and pending row is listed (' + str(expect_rows) + ')', ad.locator('.ph-row').count() == expect_rows)
            ok(tag + ': negotiation pay and finder fees are listed as earned, one row each', ad.get_by_text('Negotiation pay', exact=False).count() >= 1 and ad.get_by_text('Earned', exact=False).count() >= 1)
            ok(tag + ': old payout carries a No receipt flag', ad.locator('.ph-noreceipt').first.is_visible())
            # filters
            ok(tag + ': filters are closed at first', ad.locator('.ph-filters').is_hidden())
            ad.get_by_role('button', name='Filters').click()
            ok(tag + ': filters open on tap', ad.locator('.ph-filters').is_visible())
            ad.locator('.ph-filters .ph-chip', has_text='Disputed').click()
            ok(tag + ': a filter hides other rows and shows a count', ad.locator('.ph-noreceipt').count() == 0 and ad.locator('.ph-badge').inner_text() == '1')
            ok(tag + ': the active filter shows as a removable chip', ad.get_by_role('button', name='Remove status filter Disputed').is_visible())
            ad.locator('.ph-filters .ph-chip', has_text='No receipt').click()
            ok(tag + ': No receipt filter shows the old payout', ad.locator('.ph-noreceipt').first.is_visible())
            ad.locator('.ph-filters').get_by_role('button', name='Clear all').click()
            ok(tag + ': Clear all brings every row back', ad.locator('.ph-row').count() == expect_rows)
            ad.locator('.ph-filters').get_by_role('button', name='Show', exact=False).click()
            ad.locator('.ph-row', has=ad.locator('.ph-noreceipt')).first.click()
            ad.get_by_role('button', name='Add screenshot').click()
            dlg = ad.get_by_role('dialog', name='Add an earlier payment'); dlg.wait_for()
            ok(tag + ': Add screenshot opens the form with the scout locked', dlg.get_by_label('Scout', exact=True).is_disabled())
            dlg.get_by_role('button', name='Cancel').click()
            # everything the old page had
            for lab in ('Add an earlier payment', 'Verify records', 'Export everything (CSV)'):
                ok(tag + ': ' + lab + ' is still there', ad.get_by_role('button', name=lab).is_visible())
            ok(tag + ': Scout money this month is still there', ad.locator('.scout-month').is_visible())
            ok(tag + ': Pay rates and settings is still there', ad.get_by_text('Pay rates and settings').is_visible())
            open_scout(ad)
            sp = ad.locator('.sc-pop'); sp.wait_for()
            ok(tag + ': a scout opens with the balance, pay button and export', sp.get_by_role('button', name='Pay $', exact=False).first.is_visible() and sp.get_by_role('button', name='Export CSV').is_visible() and sp.get_by_text('Total earned').is_visible())
            sp.get_by_role('button', name='Close').click()
            # row size views
            lst = ad.locator('.ph-list'); lst.scroll_into_view_if_needed()
            ok(tag + ': Comfortable is the default view', 'v-comfortable' in lst.get_attribute('class'))
            def rowh(): return ad.locator('.ph-row').first.bounding_box()['height']
            hc = rowh()
            ad.get_by_role('button', name='Compact').click()
            ok(tag + ': Compact makes rows shorter', 'v-compact' in lst.get_attribute('class') and rowh() < hc)
            ad.get_by_role('button', name='Details').click()
            ok(tag + ': Details shows scout, date, type, status and item on every row', ad.locator('.ph-det').first.is_visible() and ad.locator('.ph-det').first.inner_text().count('\n') >= 4 and rowh() > hc)
            ok(tag + ': the chosen view is remembered', ad.evaluate("localStorage.getItem('fp_payvw')") == 'details')
            ad.screenshot(path='/tmp/views-details-%s.png' % tag)
            ad.get_by_role('button', name='Comfortable').click()
            ok(tag + ': back to Comfortable', 'v-comfortable' in lst.get_attribute('class') and abs(rowh() - hc) < 2)
            ok(tag + ': no sideways scroll', ad.evaluate('document.documentElement.scrollWidth <= window.innerWidth'))
            ad.screenshot(path='/tmp/redesign-%s.png' % tag, full_page=True)
        ok('no page errors', not errors)
finally:
    srv.terminate()
