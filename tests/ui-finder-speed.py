# Run with: python3 tests/ui-finder-speed.py   Local mock sheet only.
# Speed (the 400 ms rule): sign-in answers the tap at once, a decision inside a lead shows at once and saves behind it (with Undo and a Next button),
# slow saves show "Saving...", and the admin Settings "Speed check" card lists the calls.
import json, os, subprocess, pathlib, time
from playwright.sync_api import sync_playwright
import sys; sys.path.insert(0, str(__import__('pathlib').Path(__file__).resolve().parent / 'helpers'))
from finder_ui import open_tab
ROOT = pathlib.Path(__file__).resolve().parent.parent
fails = []
def check(n, c, x=''):
    print('ok -' if c else 'FAIL -', n, '' if c else x)
    if not c: fails.append(n)
SLOW = """(() => { const real = window.fetch; window.__sent = [];
window.fetch = async (u, o) => { const b = o && o.body ? JSON.parse(o.body) : {};
  if (/^admin_set_status/.test(b.action || '')) { window.__sent.push(b); await new Promise(r => setTimeout(r, 2500)); }
  if (b.action === 'admin_login') await new Promise(r => setTimeout(r, 1500));
  return real(u, o); }; })();"""
for w, h in ((1400, 900), (390, 800)):
    srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, env={**os.environ, 'FINDER_SEED_LEADS': '1'}, stdout=subprocess.PIPE, text=True)
    info = json.loads(srv.stdout.readline()); url = f"http://localhost:{info['port']}/?api=/api"
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(); pg = b.new_page(viewport={'width': w, 'height': h}); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script(SLOW)
            pg.goto(url); pg.get_by_role('button', name='Admin sign in').click(); pg.fill('#pw', 'preview-admin-pass')
            pg.get_by_role('button', name='Sign in', exact=True).click(); time.sleep(0.15)
            check(f'{w}: Sign in button answers within a moment', pg.get_by_role('button', name='Signing in...').count() == 1 and pg.get_by_role('button', name='Signing in...').is_disabled())
            pg.locator('.lead').first.wait_for(timeout=15000); time.sleep(1.5)
            ids = pg.evaluate("[...document.querySelector('#mount > div').shadowRoot.querySelectorAll('.lead')].map(x => x.getAttribute('data-id'))")
            check(f'{w}: leads loaded', len(ids) >= 2, ids)
            pg.evaluate("id => window.FinderApp.openLead(id)", ids[0])
            pg.get_by_role('heading', name='Decision').wait_for(timeout=10000)
            pg.get_by_role('button', name='Reject', exact=True).click(); time.sleep(0.35)
            check(f'{w}: lead shows Rejected inside 400 ms, while the save is still waiting', pg.get_by_text('Rejected', exact=True).count() >= 1 and pg.evaluate('window.__sent.length') <= 1)
            check(f'{w}: saving chip shows', pg.locator('.savechip').count() == 1)
            check(f'{w}: Next pending lead is offered', pg.get_by_role('button', name='Next pending lead').count() == 1)
            check(f'{w}: Undo toast is offered', pg.locator('.toast button').count() >= 1)
            pg.locator('.savechip').wait_for(state='detached', timeout=20000); time.sleep(0.5)
            sent = pg.evaluate('window.__sent.map(b => [b.findId, b.status])')
            check(f'{w}: the sheet got exactly one Rejected save for that lead', sent == [[ids[0], 'Rejected']], sent)
            pg.get_by_role('button', name='Next pending lead').click(); time.sleep(0.6)
            check(f'{w}: Next pending lead opens the other lead', pg.get_by_role('heading', name='Decision').count() == 1)
            open_tab(pg, 'Settings'); time.sleep(1)
            check(f'{w}: Speed check card is in Settings', pg.get_by_role('heading', name='Speed check').count() == 1)
            card = pg.locator('.card', has=pg.get_by_role('heading', name='Speed check')).inner_text()
            check(f'{w}: Speed check lists calls and flags the slow one', 'calls' in card and 'admin_set_status' in card and '(slow)' in card, card[:400])
            pg.get_by_role('button', name='Clear').click(); time.sleep(0.2)
            check(f'{w}: Clear empties the list', 'No calls yet' in pg.locator('.card', has=pg.get_by_role('heading', name='Speed check')).inner_text())
            check(f'{w}: no page errors', errs == [], errs); b.close()
    finally: srv.terminate()
raise SystemExit(1 if fails else 0)
