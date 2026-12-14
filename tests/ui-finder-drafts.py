# Run with: python3 tests/ui-finder-drafts.py   (needs playwright + chromium). Local mock sheet only; never touches Google.
# Checks that a saved draft can be opened and edited, and that a lead that is not accepted says why.
import json, subprocess, sys, pathlib, time
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from finder_ui import open_tab
ROOT = pathlib.Path(__file__).resolve().parent.parent
fails, passed = [], 0
def check(n, c, x=''):
    global passed
    if c: passed += 1; print('ok -', n)
    else: fails.append(n); print('FAIL -', n, x)
import os
LINK = 'https://www.facebook.com/marketplace/item/777000111/'
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True, env=dict(os.environ, FINDER_SEED_TAKEN=LINK))
info = json.loads(srv.stdout.readline()); url = f"http://localhost:{info['port']}/?api=/api"
LINK = 'https://www.facebook.com/marketplace/item/777000111/'
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 800}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script("sessionStorage.setItem('fp.role','finder');sessionStorage.setItem('fp.token','%s');sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s')" % (info['token'], info['fid']))
        pg.goto(url); pg.wait_for_selector('#hl')
        def tab(n): open_tab(pg, n); time.sleep(0.6)
        def clear():
            if pg.get_by_role('button', name='Clear form').count(): pg.get_by_role('button', name='Clear form').click(); time.sleep(0.4)
        def save(name):
            tab('Send a lead'); clear(); pg.fill('#qn', name); pg.get_by_role('button', name='Save draft').click(); time.sleep(0.6)
        save('Draft one'); tab('Drafts'); tab('Send a lead'); clear(); save('Draft two')
        tab('Drafts'); pg.locator('.card', has_text='Draft one').get_by_role('button', name='Edit draft').click(); time.sleep(0.5)
        check('Edit draft opens that draft', pg.input_value('#qn') == 'Draft one')
        tab('Home'); tab('Send a lead')
        check('the opened draft stays open before any typing', pg.input_value('#qn') == 'Draft one', pg.input_value('#qn'))
        pg.fill('#qn', 'Draft one changed'); time.sleep(0.7); tab('Drafts')
        check('the edit is saved to the same draft', pg.locator('.card', has_text='Draft one changed').count() == 1 and pg.get_by_role('button', name='Edit draft').count() == 2)
        # reasons
        tab('Send a lead'); clear(); 
        pg.fill('#url', 'https://bit.ly/abc123'); pg.dispatch_event('#url', 'change'); time.sleep(1); pg.check('#db'); pg.click('button[type=submit]'); time.sleep(0.3)
        check('invalid link says why', 'Invalid link: That is a short' in pg.inner_text('.lead-form'), pg.inner_text('.lead-form')[-300:])
        # another finder already sent this link: the server refuses it as a duplicate
        for i in range(1):
            tab('Home'); tab('Send a lead'); clear(); 
            pg.locator('#url').evaluate("(e, v) => { e.value = v }", LINK); pg.locator('#qn').fill('Dup phone'); pg.check('#noprice'); pg.check('#db'); pg.click('button[type=submit]'); time.sleep(2.5)
        check('banner gives the duplicate reason', 'Duplicate: someone already sent this listing' in pg.inner_text('#outbox'), pg.inner_text('#outbox'))
        tab('Drafts'); card = pg.locator('.card', has_text='Dup phone')
        check('the draft shows the reason', 'Not sent. Duplicate' in card.inner_text(), card.inner_text())
        card.get_by_role('button', name='Edit draft').click(); time.sleep(0.8)
        check('the reason is still shown while editing', 'This lead was not sent. Duplicate' in pg.inner_text('#app'))
        pg.fill('#qn', 'Dup phone edited'); time.sleep(0.7); tab('Drafts')
        check('the reason stays on the draft after an edit', 'Not sent. Duplicate' in pg.locator('.card', has_text='Dup phone edited').inner_text())
        # switching the listing type must not wipe the negotiated details
        tab('Send a lead'); clear(); pg.check('input[name=lt][value=negotiated]'); pg.select_option('#dev', 'Phone')
        vals = {'#model': 'S23 keep', '#price': '350', '#bf': 'Alex', '#x_storageGb': '256'}
        for k, v in vals.items(): pg.fill(k, v)
        pg.check('input[name=lt][value=sent]'); time.sleep(0.7); tab('Drafts')
        pg.locator('.card', has_text='S23 keep').get_by_role('button', name='Edit draft').click(); time.sleep(0.5)
        pg.check('input[name=lt][value=negotiated]'); time.sleep(0.5)
        got = {k: pg.input_value(k) if pg.locator(k).count() else None for k in vals}
        check('negotiated details survive Sent and back, even from a saved draft', got == vals and pg.input_value('#dev') == 'Phone', got)
        pg.fill('#bf', ''); pg.check('input[name=lt][value=sent]'); pg.check('input[name=lt][value=negotiated]')
        check('a box emptied on purpose stays empty', pg.input_value('#bf') == '')
        pg.select_option('#dev', 'Accessory'); pg.select_option('#dev', 'Phone')
        check('item details survive changing the item type and back', pg.input_value('#x_storageGb') == '256')
        check('no page errors', errs == [], errs)
        b.close()
finally:
    srv.terminate()
print(f'{passed} passed, {len(fails)} failed'); sys.exit(1 if fails else 0)
