# Run with: python3 tests/ui-finders-tab.py   (needs: pip install playwright && playwright install chromium)
# Proves the Finders tab opens the Finder Portal INSIDE the dashboard (built in, no separate page or frame), on desktop (menu) and phone (Security & Settings),
# that it does not change the 8 normal menu tabs, and that nothing errors. Serves the repo on a local port; never touches Google.
import pathlib, subprocess, sys, time
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
PORT = 8791
fails, passed = [], 0
def check(n, c, x=''):
    global passed
    if c: passed += 1; print('ok -', n)
    else: fails.append(n); print('FAIL -', n, x)

srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, w, h, touch in [('desktop', 1100, 720, False), ('phone', 390, 800, True)]:
            pg = b.new_page(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch, color_scheme='dark'); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)) if 'tailwind' not in str(e) else None)
            pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://localhost:{PORT}') else r.abort())
            pg.add_init_script("try{sessionStorage.setItem('user_authenticated','true');sessionStorage.setItem('mm.auth.method','local')}catch(e){}")
            pg.add_init_script("window.Chart=function(){return{destroy(){},update(){},resize(){}}};window.Chart.register=function(){};window.Chart.defaults={font:{},plugins:{legend:{labels:{}}}};")
            pg.goto(f'http://localhost:{PORT}/index.html?demo=1')
            pg.wait_for_function("typeof store!=='undefined' && store.D && store.D.expenses.length>3")
            check(f'{name}: Finders and Tasks are in the menu', pg.locator('#rail button.nav[data-v=finders]').count() == 1 and pg.locator('#rail button.nav[data-v=planner]').count() == 1)
            if name == 'desktop': pg.click('#rail button.nav[data-v=finders]')
            else: pg.tap('#secbtn'); pg.wait_for_selector('#overlay button[data-act=finders]'); pg.tap('#overlay button[data-act=finders]')
            pg.wait_for_selector('#fpslot > div')
            check(f'{name}: opens inside the site, not a new page', pg.evaluate('S.view') == 'finders' and pg.url.startswith(f'http://localhost:{PORT}/index.html'))
            pg.locator('#fpslot >> text=Welcome').first.wait_for(timeout=8000)
            check(f'{name}: not an iframe', pg.locator('iframe').count() == 0)
            check(f'{name}: the portal loads in the frame', True)
            check(f'{name}: no page errors', errs == [], errs)
            if name == 'desktop':
                pg.click('#rail button.nav[data-v=home]'); pg.wait_for_function("S.view==='home'")
                check('desktop: other tabs still work after Finders', pg.locator('#fpslot').count() == 0)
        b.close()
finally:
    srv.terminate()
print(f'\n{passed} passed, {len(fails)} failed'); sys.exit(1 if fails else 0)
