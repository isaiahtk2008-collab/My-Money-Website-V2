# Run with: python3 tests/ui-finder-payment-receipts.py   (needs playwright + chromium + pillow). Local mock sheet, demo data only.
# You record a payment with a screenshot; the scout cannot dismiss "Did your $X arrive?", confirms with a screenshot (scan + edit), a copy of the same picture is refused,
# then a second payment is disputed and you resolve it. Phone and desktop sizes.
import json, subprocess, pathlib, sys, os, tempfile
import sys; sys.path.insert(0, str(__import__('pathlib').Path(__file__).resolve().parent / 'helpers'))
from finder_ui import open_scout
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline()); base = f"http://localhost:{info['port']}"
tmp = pathlib.Path(tempfile.mkdtemp())
def shot(name, lines, w=600, h=900):
    im = Image.new('RGB', (w, h), 'white'); d = ImageDraw.Draw(im)
    for i, t in enumerate(lines): d.text((30, 60 + i * 40), t, fill='black')
    f = tmp / name; im.save(f); return str(f)
passed = 0
def ok(msg, cond, extra=''):
    global passed
    if not cond: print('FAIL -', msg, extra); sys.exit(1)
    passed += 1; print('ok -', msg)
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
        for n in (1, 2, 3):
            assert post({'action': 'submit', 'token': t, 'url': 'https://www.kijiji.ca/v-phone/x/80000%d' % n, 'listingType': 'sent', 'deviceType': 'Phone', 'noPrice': True, 'dealbreakersConfirmed': True, 'sendId': 'r%d' % n})['ok']
        ids = [f['Find ID'] for f in post({'action': 'my_finds', 'token': t})['finds'] if 'x/80000' in f.get('Listing URL', '')]
        for i in ids:
            assert post({'action': 'admin_set_status', 'token': adm, 'findId': i, 'status': 'Accepted'})['ok']
            assert post({'action': 'admin_pay_accepted', 'token': adm, 'findId': i, 'paid': False})['ok']
        sent_for = lambda lab: shot('sent-%s.png' % lab, ['All set!', '$10.00 CAD has been sent to Sam with Interac e-Transfer.', 'Amount $10.00', 'sam@example.com', 'Autodeposit enabled', 'ref ' + lab])
        for label, size in (('phone', {'width': 390, 'height': 844}), ('desktop', {'width': 1200, 'height': 800})):
            # Your side: Pay part opens the same record form; the screenshot is optional.
            ad = page('admin', adm, '', size); ad.wait_for_selector('.tab')
            for _ in range(3):
                if ad.get_by_role('dialog').count(): ad.get_by_role('dialog').last.get_by_role('button', name='Later').click(); ad.wait_for_timeout(200)
            ad.get_by_role('tab', name='Payouts').click(); open_scout(ad); ad.get_by_role('button', name='Pay part...').first.click()
            d = ad.get_by_role('dialog', name='Pay part of the balance'); d.wait_for(); d.get_by_label('Amount to send now').fill('10')
            d.get_by_label('Screenshot of your sent screen (optional)').set_input_files(sent_for(label))
            d.get_by_text(__import__('re').compile('Screenshot read|Could not read the screenshot')).first.wait_for(timeout=90000)
            ok(label + ': your screenshot is scanned and compared', 'Could not read' in d.inner_text() or 'match' in d.inner_text() or 'says' in d.inner_text(), d.inner_text()[-300:])
            d.get_by_role('button', name='Mark sent').click(); d.get_by_role('button', name='Tap again: mark $10 sent').click()
            ad.get_by_role('dialog').get_by_text('Marked $10 sent').wait_for(); ad.get_by_role('dialog').get_by_text('saved. The scout was asked to confirm it.').wait_for()
            ok(label + ': receipt saved', True)
            ad.get_by_role('dialog').get_by_role('button', name='Done').click()
            # Scout: the pop-up cannot be dismissed.
            sc = page('finder', t, "sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s')" % info['fid'], size); sc.wait_for_selector('.tab')
            pop = sc.get_by_role('dialog', name='Did your $10 arrive?'); pop.wait_for()
            sc.keyboard.press('Escape'); sc.mouse.click(5, 5)
            ok(label + ': scout pop-up cannot be dismissed', pop.is_visible())
            okb = pop.get_by_role('button', name='Confirm I received it'); ok(label + ': confirm needs a screenshot', okb.is_disabled())
            dep = shot('dep-%s.png' % label, ['Deposit received', '$10.00 CAD', 'from Isaiah', 'for ' + label])
            pop.get_by_label('Screenshot of the deposit').set_input_files(dep); pop.get_by_text(__import__('re').compile('Screenshot read|Could not read the screenshot')).first.wait_for(timeout=90000)
            pop.get_by_label('Amount').fill('10.00'); okb.click()
            pop.wait_for(state='detached', timeout=20000)
            ok(label + ': confirmed, pop-up gone', True)
            # The same picture cannot be used for the next payment.
            if label == 'phone':
                dup = dep
        # Third payment (the Pay balance button): the same picture as before is refused, then the scout says it did not arrive.
        ad = page('admin', adm, '', {'width': 390, 'height': 844}); ad.wait_for_selector('.tab')
        for _ in range(4):
            if ad.get_by_role('dialog').count(): ad.get_by_role('dialog').last.get_by_role('button', name='Later').click(); ad.wait_for_timeout(200)
        ad.get_by_role('tab', name='Payouts').click(); open_scout(ad); ad.get_by_role('button', name='Pay $10 balance').click()
        d = ad.get_by_role('dialog', name='Record payment'); d.wait_for()
        ok('pay balance opens the same record form with the amount fixed', d.get_by_label('Amount to send now').is_disabled() or d.get_by_label('Amount to send now').get_attribute('readonly') is not None)
        d.get_by_role('button', name='Mark sent').click(); d.get_by_role('button', name='Tap again: mark $10 sent').click()
        ad.get_by_role('dialog').get_by_text('Marked $10 sent').wait_for(); ad.get_by_role('dialog').get_by_role('button', name='Done').click()
        sc = page('finder', t, "sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s')" % info['fid']); sc.wait_for_selector('.tab')
        pop = sc.get_by_role('dialog', name='Did your $10 arrive?'); pop.wait_for(); sc.wait_for_timeout(1500)
        if sc.get_by_role('dialog', name='Money just landed').count(): sc.get_by_role('dialog', name='Money just landed').get_by_role('button', name='Nice').click()
        pop.get_by_label('Screenshot of the deposit').set_input_files(str(tmp / 'dep-phone.png'))
        pop.get_by_text(__import__('re').compile('Screenshot read|Could not read the screenshot')).first.wait_for(timeout=90000)
        pop.get_by_role('button', name='Confirm I received it').click()
        pop.get_by_text('already used for another payment').wait_for()
        ok('the same screenshot is refused', True)
        pop.get_by_role('button', name="It didn't arrive").click(); pop.get_by_role('button', name='Not in my bank yet').click(); pop.get_by_label('Tell us more (optional)').fill('nothing yet')
        pop.get_by_role('button', name='Send').click(); pop.wait_for(state='detached', timeout=20000)
        ok('scout dispute sent, pop-up gone', True)
        owed = post({'action': 'admin_payouts', 'token': adm})['finders'][0]['totals']['owing']
        ok('a disputed payment is owed again, not paid', owed == 10, owed)
        # Your side: the dispute pop-up, the receipt and the thread, then resolve.
        ad = page('admin', adm, '', {'width': 1200, 'height': 800}); ad.wait_for_selector('.tab'); ad.wait_for_timeout(1500)
        dlg = ad.get_by_role('dialog', name='3 payment updates'); dlg.wait_for(); dlg.locator('.pop-item', has_text='Disputed').get_by_role('button', name='Open receipt').click()
        rc = ad.get_by_role('dialog').last; rc.get_by_text('Not in my bank yet').first.wait_for()
        rc.get_by_label('Write a message').fill('Please check again'); rc.get_by_role('button', name='Send', exact=True).click(); rc.get_by_text('Please check again').wait_for()
        ok('admin sees the dispute and can post to the thread', True)
        rc.get_by_role('button', name='Scout received it').click(); rc.get_by_role('button', name='Tap again: close as received').click()
        ad.wait_for_timeout(1500)
        ok('resolved: leads are paid again', post({'action': 'admin_payouts', 'token': adm})['finders'][0]['totals']['owing'] == 0)
        ad.get_by_role('tab', name='Payouts').click(); ad.get_by_role('button', name='Verify records').click(); ad.get_by_text('All 3 records match.').wait_for()
        ok('verify records matches', True)
        # Late proof: log an earlier payment with a screenshot, then add a screenshot to an existing receipt.
        ad.get_by_role('button', name='Add an earlier payment').click(); lg = ad.get_by_role('dialog', name='Add an earlier payment'); lg.wait_for()
        lg.get_by_label('Amount sent').fill('25'); lg.get_by_label('e-Transfer reference (optional)').fill('OLD1')
        lg.get_by_label('Screenshot of the sent payment (optional)').set_input_files(shot('old.png', ['Old payment', '$25.00 CAD', 'ref OLD1']))
        lg.get_by_text(__import__('re').compile('Screenshot read|Could not read the screenshot')).first.wait_for(timeout=90000)
        lg.get_by_role('button', name='Save', exact=True).click(); lg.wait_for(state='detached', timeout=20000)
        ad.wait_for_timeout(800)
        row = ad.locator('.ph-row', has_text='Logged').first; row.wait_for(); row.click(); ad.get_by_role('button', name='Open receipt').first.click()
        rc = ad.get_by_role('dialog').last; rc.get_by_text('Sent screenshot').first.wait_for()
        ok('logged earlier payment shows its screenshot', True)
        rc.get_by_role('button', name='Close').click()
        rr = ad.locator('.ph-row', has_text='Resolved').first; rr.click(); rr.locator('xpath=following-sibling::div[1]').get_by_role('button', name='Open receipt').click(); rc = ad.get_by_role('dialog').last
        rc.get_by_label('Add your sent screenshot').set_input_files(shot('late.png', ['Late proof', '$10.00 CAD', 'ref late']))
        rc.get_by_text(__import__('re').compile('Screenshot read|Could not read the screenshot')).first.wait_for(timeout=90000)
        rc.get_by_role('button', name='Save screenshot').click(); ad.wait_for_timeout(1200)
        rc = ad.get_by_role('dialog').last; rc.get_by_text('Sent screenshot').first.wait_for()
        ok('screenshot added to an old receipt afterwards', True)
        rc.get_by_role('button', name='Close').click(); ad.get_by_role('button', name='Verify records').click(); ad.get_by_text('All 4 records match.').wait_for()
        ok('records still match after late proof', True)
        ok('no errors on the page', not errors, errors)
        print(passed, 'passed')
finally:
    srv.terminate()
