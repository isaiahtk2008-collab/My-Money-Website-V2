import sys
# Run with: python3 tests/ui-finder-home.py   (needs playwright + chromium). Local mock sheet only.
# Checks the finder Home screen on phone and desktop: cards, tallies, link hand-off to the lead form, unfinished typing, shared links.
import json, os, subprocess, pathlib, time
from urllib.parse import quote
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from finder_ui import open_tab
ROOT = pathlib.Path(__file__).resolve().parent.parent
fails, passed = [], 0
def check(n, c, x=''):
    global passed
    if c: passed += 1; print('ok -', n)
    else: fails.append(n); print('FAIL -', n, x)
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, env={**os.environ, 'FINDER_SEED_LEADS': '1'}, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline()); url = f"http://localhost:{info['port']}/?api=/api"
SH = "document.querySelector('#mount > div').shadowRoot"
A, B = 'https://www.facebook.com/marketplace/item/555000111222/', 'https://www.facebook.com/marketplace/item/555000333444/'
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        for name, size in (('phone', (390, 800)), ('desktop', (1280, 900))):
            pg = b.new_page(viewport={'width': size[0], 'height': size[1]}); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script("sessionStorage.setItem('fp.role','finder');sessionStorage.setItem('fp.token','%s');sessionStorage.setItem('fp.name','Da_Tester_Boiii');sessionStorage.setItem('fp.fid','%s')" % (info['token'], info['fid']))
            pg.goto(url); pg.wait_for_selector('#hl'); pg.wait_for_selector('.h-tiles .tile'); pg.wait_for_selector('.h-money .led-bal'); time.sleep(1.5)
            check(name + ': home is the first screen', pg.get_by_role('tab', name='Home').get_attribute('aria-selected') == 'true')
            check(name + ': four tallies', pg.locator('.h-tiles .tile').count() == 4)
            check(name + ': no card is left loading or failed', pg.locator('.home .skel').count() == 0 and 'Could not load' not in pg.locator('.home').inner_text())
            s, m = pg.locator('.h-send').bounding_box(), pg.locator('.h-money').bounding_box()
            check(name + ': layout', m['x'] > s['x'] + s['width'] - 1 if name == 'desktop' else m['y'] > s['y'] and abs(m['x'] - s['x']) < 2, (s, m))
            check(name + ': nothing spills sideways', pg.evaluate("document.documentElement.scrollWidth") <= size[0])
            pg.screenshot(path=f'/tmp/home-{name}.png', full_page=True)
            pg.fill('#hl', A); pg.locator('.h-send button[type=submit]').click(); pg.wait_for_selector('#url')
            check(name + ': pasted link opens the lead form filled in', pg.input_value('#url') == A)
            pg.locator('label.seg-b').first.click(); pg.fill('#ask', '250'); time.sleep(0.8)
            pg.get_by_role('button', name='Close').click(); time.sleep(0.4); pg.fill('#hl', B); pg.press('#hl', 'Enter'); pg.wait_for_selector('#url'); time.sleep(0.8)
            check(name + ': a second link starts a fresh form', pg.input_value('#url') == B and pg.locator('input[name=lt]:checked').count() == 0)
            pg.get_by_role('button', name='Close').click(); time.sleep(0.4)
            check(name + ': the unfinished lead is kept (draft dot on the Send button)', 'has-draft' in (pg.get_attribute('.sendbtn', 'class') or ''))
            pg.get_by_role('tab', name='Home').click(); pg.wait_for_selector('.h-tiles .tile'); pg.locator('.h-tiles .tile').filter(has_text='Pending').click(); pg.wait_for_selector('.tiles.mine')
            check(name + ': a tally opens My leads with that filter', pg.locator('[data-key=k-Pending]').get_attribute('aria-pressed') == 'true')
            pg.get_by_role('tab', name='Home').click(); pg.wait_for_selector('.h-leads .h-row'); pg.locator('.h-leads .h-row').first.click()
            pg.wait_for_selector('[aria-label=Progress]'); check(name + ': a recent lead opens', True)
            if name == 'phone':
                pg.goto(url + '&text=' + quote('Dell XPS 13 $500 ' + A)); pg.wait_for_selector('#url'); time.sleep(0.8)
                check('a shared link still opens the lead form', pg.input_value('#url') == A)
            pg.close()
        check('no page errors', errs == [], errs); b.close()
finally: srv.terminate()
print(passed, 'passed,', len(fails), 'failed')
raise SystemExit(1 if fails else 0)
