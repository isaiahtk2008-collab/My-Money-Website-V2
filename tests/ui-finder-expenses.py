# Run with: python3 tests/ui-finder-expenses.py   (needs playwright + chromium). Local mock sheet only; never touches Google.
# Payouts screen: month totals, what a payment adds to Expenses, paying, a bonus, and the Settings switch. Phone and desktop.
import json, os, subprocess, sys, pathlib
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from finder_ui import open_tab, open_scout
ROOT = pathlib.Path(__file__).resolve().parent.parent
fails, passed = [], 0
def check(n, c, x=''):
    global passed
    if c: passed += 1; print('ok -', n)
    else: fails.append(n); print('FAIL -', n, x)
shots = os.environ.get('SHOTS')
for width, height in ((390, 800), (1200, 850)):
    srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True, env=dict(os.environ, FINDER_SEED_MONEY='1'))
    try:
        info = json.loads(srv.stdout.readline()); url = f"http://localhost:{info['port']}/?api=/api"
        with sync_playwright() as p:
            b = p.chromium.launch(); pg = b.new_page(viewport={'width': width, 'height': height}); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script("sessionStorage.setItem('fp.role','admin');sessionStorage.setItem('fp.token','%s')" % info['admin'])
            pg.goto(url); open_tab(pg, 'Payouts')
            pg.wait_for_selector('.scout-month')
            open_scout(pg)
            line = pg.inner_text('.split-line')
            check(f'{width}: says what paying adds', 'adds $0.20 to Expenses' in line and '$10 is finder fees' in line, line)
            if shots: pg.screenshot(path=f'{shots}/pay-{width}.png', full_page=True)
            btn = pg.get_by_role('button', name='Pay $10.20 balance'); btn.click(); dlg = pg.get_by_role('dialog', name='Record payment'); dlg.get_by_role('button', name='Mark sent').click(); dlg.get_by_role('button', name='Tap again: mark $10.20 sent').click(); pg.get_by_role('dialog').get_by_role('button', name='Done').click()
            pg.wait_for_selector('.toast')
            check(f'{width}: toast after paying', 'Added $0.20 to Expenses' in pg.inner_text('.toast'), pg.inner_text('.toast'))
            pg.wait_for_function("() => { const h = [...document.querySelectorAll('div')].find(d => d.shadowRoot); const r = h ? h.shadowRoot : document; const c = r.querySelector('.scout-month'); return c && c.innerText.includes('$0.20') && !r.querySelector('.split-line'); }")
            month = pg.inner_text('.scout-month')
            check(f'{width}: month totals', '$0.20' in month and '$10' in month and '$10.20' in month, month)
            open_scout(pg, owed=False)
            pg.get_by_role('button', name='Add bonus or extra').click()
            pg.fill('#xamt', '5'); pg.fill('#xwhy', 'Holiday bonus')
            if shots: pg.screenshot(path=f'{shots}/bonus-{width}.png')
            pg.get_by_role('button', name='Add to Expenses').click()
            pg.wait_for_selector('.pop-box', state='detached')
            pg.wait_for_function("() => { const h = [...document.querySelectorAll('div')].find(d => d.shadowRoot); const r = h ? h.shadowRoot : document; const c = r.querySelector('.scout-month'); return c && c.innerText.includes('$5.20'); }")
            check(f'{width}: bonus counted', '$15.20' in pg.inner_text('.scout-month'), pg.inner_text('.scout-month'))
            check(f'{width}: no sideways scroll', pg.evaluate('document.documentElement.scrollWidth <= window.innerWidth'))
            if shots: pg.screenshot(path=f'{shots}/after-{width}.png', full_page=True)
            open_tab(pg, 'Settings')
            pg.wait_for_selector('#set_log_expenses')
            check(f'{width}: switch is on by default', pg.is_checked('#set_log_expenses'))
            # The page refreshes itself when the sheet changed (a poll that can land any second), which resets an open settings form. Try again if that happened.
            for _try in range(3):
                pg.wait_for_selector('#set_log_expenses'); pg.uncheck('#set_log_expenses'); pg.get_by_role('button', name='Save settings').click()
                try: pg.wait_for_selector('text=Settings saved', timeout=4000); break
                except Exception: pg.wait_for_timeout(1500)
            pg.wait_for_selector('text=Settings saved')
            open_tab(pg, 'Payouts'); pg.wait_for_selector('text=Payment history')
            pg.wait_for_timeout(500)
            check(f'{width}: off hides the Expenses parts', pg.locator('.scout-month').count() == 0 and pg.get_by_role('button', name='Add bonus or extra').count() == 0)
            check(f'{width}: no page errors', not errs, errs)
            b.close()
    finally:
        srv.kill(); srv.wait()
print(f'{passed} passed, {len(fails)} failed'); sys.exit(1 if fails else 0)
