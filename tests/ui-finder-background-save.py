# Run with: python3 tests/ui-finder-background-save.py   Local mock sheet only. Admin decisions show at once and save in the background.
import json, os, subprocess, pathlib, time
from playwright.sync_api import sync_playwright
import sys; sys.path.insert(0, str(__import__('pathlib').Path(__file__).resolve().parent / 'helpers'))
from finder_ui import status_filter
ROOT = pathlib.Path(__file__).resolve().parent.parent
fails = []
def check(n, c, x=''):
    print('ok -' if c else 'FAIL -', n, '' if c else x)
    if not c: fails.append(n)
# Slows every save down and can make it fail, inside the page.
SLOW = """(() => { const real = window.fetch; window.__sent = []; window.__fail = false;
window.fetch = async (u, o) => { const b = o && o.body ? JSON.parse(o.body) : {};
  if (/^admin_(set|bulk)_status/.test(b.action || '')) { window.__sent.push(b); await new Promise(r => setTimeout(r, 2500));
    if (window.__fail) return new Response(JSON.stringify({ ok: false, error: 'invalid', message: 'Nope.' })); }
  return real(u, o); }; })();"""
for w, h in ((1400, 900), (390, 800)):
    srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, env={**os.environ, 'FINDER_SEED_LEADS': '1'}, stdout=subprocess.PIPE, text=True)
    info = json.loads(srv.stdout.readline())
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(); pg = b.new_page(viewport={'width': w, 'height': h}); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script("sessionStorage.setItem('fp.role','admin');sessionStorage.setItem('fp.token','%s')" % info['admin'])
            pg.add_init_script(SLOW)
            pg.goto(f"http://localhost:{info['port']}/?api=/api")
            rows = pg.locator('.lead'); rows.first.wait_for(); time.sleep(1.5)
            n = rows.count()
            closed = lambda: pg.locator('.dock').count() == 0 and pg.locator('.qbody').count() == 0
            check(f'{w}: details closed until a lead is picked', closed())
            if w > 1000:
                rows.first.click(); time.sleep(0.2)
                check(f'{w}: picking a lead opens details', pg.locator('.dock').count() == 1)
                pg.locator('[aria-label="Close details"]').click(); time.sleep(0.2)
                check(f'{w}: close button closes details', closed())
            rows.first.click(); time.sleep(0.3)
            reject = pg.locator('[data-to="Rejected"]').first
            reject.click(); time.sleep(0.15)
            check(f'{w}: lead leaves Pending at once', rows.count() == n - 1, rows.count())
            check(f'{w}: saving chip shows', pg.locator('.savechip').count() == 1)
            pg.locator('[data-to="In negotiation"]').first.click(); time.sleep(0.15)
            check(f'{w}: second decision works while first saves', rows.count() == n - 2, rows.count())
            pg.locator('.savechip').wait_for(state='detached', timeout=20000); time.sleep(1)
            sent = pg.evaluate('window.__sent.map(b => b.status)')
            check(f'{w}: both saved in order', sent == ['Rejected', 'In negotiation'], sent)
            check(f'{w}: still gone after re-read', rows.count() == n - 2, rows.count())
            pg.reload(); time.sleep(2)
            check(f'{w}: sheet really changed', rows.count() == n - 2, rows.count())
            # undo after saving
            if n - 2 == 0: pass
            status_filter(pg, 'Rejected'); time.sleep(1)
            r0 = rows.count()
            rows.first.click(); time.sleep(0.3)
            pg.locator('[data-to="Pending"]').first.click(); time.sleep(0.15)
            check(f'{w}: reopen instant', rows.count() == r0 - 1, (r0, rows.count()))
            pg.locator('.toast button').click(); time.sleep(0.2)
            check(f'{w}: undo instant', rows.count() == r0, (r0, rows.count()))
            pg.locator('.savechip').wait_for(state='detached', timeout=20000); time.sleep(1)
            check(f'{w}: undo holds', rows.count() == r0, (r0, rows.count()))
            # refused save is put back
            pg.evaluate('window.__fail = true')
            if pg.locator('[data-to="Pending"]').count() == 0: rows.first.click(); time.sleep(0.3)
            pg.locator('[data-to="Pending"]').first.click()
            pg.locator('.toast', has_text='Not saved').wait_for(timeout=10000); time.sleep(0.5)
            check(f'{w}: refused change is put back', rows.count() == r0, (r0, rows.count()))
            pg.screenshot(path=f'/tmp/bg-{w}.png')
            check(f'{w}: no errors', not errs, errs)
            b.close()
    finally:
        srv.terminate(); srv.wait()
raise SystemExit(1 if fails else 0)
