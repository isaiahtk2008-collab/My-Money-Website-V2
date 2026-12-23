# Appearance inside admin Settings, the phone "More" menu, the bubbles beside the details panel, and Collect all.
import json, os, subprocess, pathlib, sys, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from finder_ui import open_tab
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
def check(name, ok, extra=''):
    print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else ' ' + str(extra)))
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, env=dict(os.environ, FINDER_SEED_LEADS='1'), stdout=subprocess.PIPE, text=True)
try:
    info = json.loads(srv.stdout.readline()); url = f"http://localhost:{info['port']}/?api=/api"
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        for w, h in ((1280, 800), (390, 844)):
            pg = b.new_page(viewport={'width': w, 'height': h}); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto(url); pg.get_by_role('button', name='Admin sign in').click(); pg.fill('#pw', 'preview-admin-pass'); pg.get_by_role('button', name='Sign in', exact=True).click(); time.sleep(1.5)
            check(f'{w}: no separate Appearance tab', pg.get_by_role('tab', name='Appearance').count() == 0)
            open_tab(pg, 'Settings'); time.sleep(1.5)
            check(f'{w}: Appearance is in Settings', pg.get_by_role('heading', name='Appearance').count() == 1)
            check(f'{w}: Diagnosis is still its own tab', pg.locator('.tab[data-tab=diag]').count() == 1)
            if w < 700:
                check(f'{w}: four tabs and More', pg.locator('.tabs.abar .tab:visible').count() == 4 and pg.locator('.amore').is_visible())
                pg.locator('.amore').click(); pg.get_by_role('menuitem', name='Diagnosis').click(); time.sleep(1)
                check(f'{w}: More opens Diagnosis and lights up', pg.locator('.amore[data-on]').count() == 1 and pg.get_by_role('heading', name='Diagnosis').count() == 1)
                pg.locator('.amore').click(); pg.keyboard.press('Escape')
                check(f'{w}: Escape closes More', pg.locator('.amenu').count() == 0)
            else:
                open_tab(pg, 'Queue'); time.sleep(1); pg.locator('.tile', has_text='All leads').click(); time.sleep(1); pg.locator('.lead').first.click(); time.sleep(1.5)
                bubble, dock = pg.locator('.nd-col'), pg.locator('.dock')
                if bubble.count() and bubble.is_visible():
                    a, d = bubble.bounding_box(), dock.bounding_box()
                    check(f'{w}: bubbles sit beside the details panel', a['x'] + a['width'] <= d['x'] + 1, (a, d))
            pg.close()
        # Collect all: same request per reward, then nothing is left ready.
        t = info['token']
        pg = b.new_page(viewport={'width': 1280, 'height': 800}); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script("sessionStorage.setItem('fp.role','finder');sessionStorage.setItem('fp.token','%s')" % t)
        pg.goto(url); time.sleep(1.5); open_tab(pg, 'Rewards'); time.sleep(2)
        one = pg.locator('.rw-collect:not(.rw-all)').count()
        if one > 1:
            pg.locator('.rw-all').click(); time.sleep(4)
            check('Collect all empties the ready list', pg.locator('.rw-collect').count() == 0, pg.locator('.rw-collect').count())
        else: print('SKIP Collect all: seed has %d reward(s) ready' % one)
        pg.close()
        check('no page errors', errs == [], errs); b.close()
finally:
    srv.terminate()
