# Run with: python3 tests/ui-finder-panel-pay.py   Local mock sheet only.
# A lead's pay card only shows and sets what you owe. Paying, marking paid and undoing a payment happen in Payouts.
import json, os, subprocess, pathlib, time
from playwright.sync_api import sync_playwright
import sys; sys.path.insert(0, str(__import__('pathlib').Path(__file__).resolve().parent / 'helpers'))
from finder_ui import hold, status_filter
ROOT = pathlib.Path(__file__).resolve().parent.parent
fails = []
def check(n, c, x=''):
    print('ok -' if c else 'FAIL -', n, '' if c else x)
    if not c: fails.append(n)
PAYING = ('I paid them', 'Mark paid', 'Pay the rest', 'Undo paid', 'Undo part payment')
def no_paying(scope):
    return [n for n in PAYING if scope.get_by_role('button', name=n).count()]
def open_lead(pg):
    if not pg.locator('#payamt, .paytot').count(): pg.locator('.lead').first.click()
    pg.locator('.paytot').first.wait_for(timeout=8000)
for w, h in ((1400, 900), (390, 800)):
    srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, env={**os.environ, 'FINDER_SEED_LEADS': '1'}, stdout=subprocess.PIPE, text=True)
    info = json.loads(srv.stdout.readline())
    token = info.get('adminToken') or info.get('admin')
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(); pg = b.new_page(viewport={'width': w, 'height': h}); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script("sessionStorage.setItem('fp.role','admin');sessionStorage.setItem('fp.token','%s')" % token)
            pg.goto(f"http://localhost:{info['port']}/?api=/api")
            pg.locator('.lead').first.click()
            check(f'{w}: no pay card before accepting', pg.locator('#payamt').count() == 0)
            pg.locator('button[data-to="Accepted"]').click(); time.sleep(1.5)
            status_filter(pg, 'Accepted'); time.sleep(1)
            open_lead(pg)
            card = pg.locator('.paycard').first
            check(f'{w}: no way to pay from the lead', not no_paying(pg), no_paying(pg))
            pg.locator('#payamt').fill('20')
            card.scroll_into_view_if_needed(); pg.screenshot(path=f'/tmp/pay-{w}.png')
            pg.get_by_role('button', name='Add fee to what I owe').click()
            pg.locator('.paycard').filter(has_text='Already owed').first.wait_for(timeout=8000); time.sleep(1)
            open_lead(pg)
            check(f'{w}: fee added to what is owed', '$20' in pg.locator('.paytot').first.inner_text(), pg.locator('.paycard').first.inner_text())
            check(f'{w}: still no way to pay after adding', not no_paying(pg), no_paying(pg))
            pg.screenshot(path=f'/tmp/pay-added-{w}.png')
            pg.get_by_role('button', name='Pay in Payouts').first.click()
            def open_scout():
                head = pg.locator('.sc-head'); head.wait_for(timeout=8000)
                if head.get_attribute('aria-expanded') != 'true': head.click()
                pg.locator('button.sq').first.click(); pop = pg.locator('.sc-pop'); pop.wait_for(timeout=8000); return pop
            pop = open_scout()
            pay = pop.locator('button').filter(has_text='balance').first
            check(f'{w}: Payouts can pay it', '$20' in pay.inner_text(), pay.inner_text())
            pg.screenshot(path=f'/tmp/pay-pop-{w}.png')
            pay.click()
            pg.get_by_role('button', name='Mark sent').click(); pg.locator('button').filter(has_text='Tap again: mark').click()
            pg.get_by_role('button', name='Done').click()
            time.sleep(2.5)
            pg.screenshot(path=f'/tmp/pay-paid-{w}.png')
            pop = open_scout()
            pop.locator('.payundo summary').click()
            pg.screenshot(path=f'/tmp/pay-undo-{w}.png')
            undo = pop.locator('.payundo').get_by_role('button', name='Undo', exact=True).first
            undo.click(); pop.locator('.payundo').get_by_role('button', name='Tap again to undo').click()
            time.sleep(2.5)
            pop = open_scout()
            check(f'{w}: undo in Payouts makes it owed again', '$20' in pop.inner_text() and pop.locator('.payundo').count() == 0, pop.inner_text()[:300])
            check(f'{w}: no errors', not errs, errs)
            b.close()
    finally:
        srv.terminate()
raise SystemExit(1 if fails else 0)
