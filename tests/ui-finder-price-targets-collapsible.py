# Run with: python3 tests/ui-finder-price-targets-collapsible.py   (needs playwright + chromium). Local mock sheet only.
# The Finder's Price targets page: type > brand > models, everything closed until opened, search opens matches.
import re, json, subprocess, pathlib, time
from playwright.sync_api import sync_playwright
import sys; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from finder_ui import open_tab
ROOT = pathlib.Path(__file__).resolve().parent.parent
fails = []
def check(n, c, x=''):
    print(('ok - ' if c else 'FAIL - ') + n, '' if c else x)
    if not c: fails.append(n)
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline()); base = f"http://localhost:{info['port']}"
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for label, vp in (('desktop', {'width': 1280, 'height': 900}), ('phone', {'width': 390, 'height': 800})):
            pg = b.new_page(viewport=vp); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script("sessionStorage.setItem('fp.role','finder');sessionStorage.setItem('fp.token','%s');sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s')" % (info['token'], info['fid']))
            pg.goto(base + '/?api=/api'); pg.wait_for_selector('[role=tab]'); time.sleep(1.2)
            open_tab(pg, re.compile('Price targets')); time.sleep(1.5)
            kinds = pg.locator('details.ptkind'); n = kinds.count()
            check(label + ': type sections shown', n >= 2, n)
            check(label + ': every section starts closed', pg.locator('details.ptg[open]').count() == 0)
            check(label + ': no model cards visible while closed', pg.locator('.ptmodels .card:visible').count() == 0)
            check(label + ': old category chips are gone', pg.locator('.chip').count() == 0)
            kinds.first.locator('> summary').click(); time.sleep(0.3)
            check(label + ': opening a type shows its brands (still no models)', pg.locator('details.ptkind[open] details.ptbrand').first.is_visible() and pg.locator('.ptmodels .card:visible').count() == 0)
            br = pg.locator('details.ptkind[open] details.ptbrand').first
            br.locator('> summary').click(); time.sleep(0.3)
            check(label + ': opening a brand shows its models', pg.locator('.ptmodels .card:visible').count() >= 1)
            first_brand = br.locator('> summary .grow').inner_text()
            kinds.first.locator('> summary').click(); time.sleep(0.2); kinds.first.locator('> summary').click(); time.sleep(0.2)
            check(label + ': a brand stays open after its type is closed and reopened', pg.locator('details.ptkind[open] details.ptbrand[open]').count() == 1)
            pg.get_by_role('button', name='Close all').click(); time.sleep(0.3)
            check(label + ': Close all closes everything', pg.locator('details.ptg[open]').count() == 0)
            pg.get_by_role('button', name='Open all').click(); time.sleep(0.3)
            check(label + ': Open all opens everything', pg.locator('details.ptg:not([open])').count() == 0 and pg.locator('.ptmodels .card:visible').count() >= 3)
            total = pg.locator('.ptmodels .card').count()
            pg.get_by_role('button', name='Close all').click(); time.sleep(0.2)
            pg.get_by_label('Search a model').fill('galaxy'); time.sleep(0.4)
            shown = pg.locator('.ptmodels .card:visible').count()
            check(label + ': search opens matching sections and shows only matches', 1 <= shown < total and all('galaxy' in t.lower() for t in pg.locator('.ptmodels .card:visible b.grow').all_inner_texts()), (shown, total))
            check(label + ': search hides sections with no match', pg.locator('details.ptkind').count() < n or n == 1)
            pg.get_by_label('Search a model').fill('zzzz nothing'); time.sleep(0.3)
            check(label + ': no match message', 'No models match' in pg.locator('main').inner_text())
            pg.get_by_label('Search a model').fill(''); time.sleep(0.4)
            check(label + ': clearing search returns to all closed', pg.locator('details.ptg[open]').count() == 0 and pg.locator('details.ptkind').count() == n)
            pg.screenshot(path=f'/tmp/targets-{label}-closed.png', full_page=True)
            pg.get_by_role('button', name='Open all').click(); time.sleep(0.3)
            pg.screenshot(path=f'/tmp/targets-{label}-open.png', full_page=True)
            check(label + ': no sideways scroll', pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
            check(label + ': no page errors', errs == [], errs); pg.close()
        b.close()
finally:
    srv.terminate()
raise SystemExit(1 if fails else 0)
