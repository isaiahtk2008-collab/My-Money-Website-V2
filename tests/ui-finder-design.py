# Run with: python3 tests/ui-finder-design.py   (needs playwright + chromium). Local mock sheet only.
# Checks the Phase 3 design: bottom bar on phones, side rail on desktop, appearance settings, queue tiles, no page errors.
import json, os, subprocess, pathlib, time, re
from playwright.sync_api import sync_playwright
import sys; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from finder_ui import sign_up, open_tab, open_send, close_send
ROOT = pathlib.Path(__file__).resolve().parent.parent
fails, passed = [], 0
def check(n, c, x=''):
    global passed
    if c: passed += 1; print('ok -', n)
    else: fails.append(n); print('FAIL -', n, x)
def poll(fn, secs=10):
    end = time.time() + secs
    while time.time() < end:
        if fn(): return True
        time.sleep(0.1)
    return False
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, env={**os.environ, 'FINDER_SEED_LEADS': '1'}, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline()); url = f"http://localhost:{info['port']}/?api=/api"
SH = "document.querySelector('#mount > div').shadowRoot"
def box(pg, sel): return pg.evaluate("(s) => { const e = %s.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}; }" % SH, sel)
def login(pg, role, token):
    pg.add_init_script("sessionStorage.setItem('fp.role','%s');sessionStorage.setItem('fp.token','%s');sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s')" % (role, token, info['fid']))
def to_send(pg):
    # Finders land on Home; open the lead form from there.
    pg.wait_for_selector('#hl, #qn')
    if pg.locator('#url').count() == 0: open_send(pg)
    pg.wait_for_selector('#qn'); close_send(pg)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        # phone, finder
        pg = b.new_page(viewport={'width': 390, 'height': 800}); pg.on('pageerror', lambda e: errs.append(str(e)))
        login(pg, 'finder', info['token']); pg.goto(url); to_send(pg)
        t = box(pg, '.tabs'); check('phone: tabs are a bar at the bottom', t and t['y'] + t['h'] > 780 and t['w'] > 380, t)
        open_tab(pg, re.compile('Profile')); poll(lambda: pg.evaluate("!!%s.querySelector('.sw')" % SH))
        check('profile has appearance settings', pg.evaluate("!!%s.querySelector('.sw')" % SH))
        pg.evaluate("%s.querySelectorAll('.sw')[2].click()" % SH); time.sleep(0.3)
        check('accent choice is applied', pg.evaluate("%s.host.getAttribute('data-acc')" % SH) == 'purple')
        pg.evaluate("[...%s.querySelectorAll('.chip')].find(c => c.textContent === 'Dark').click()" % SH); time.sleep(0.3)
        check('dark theme is applied', pg.evaluate("%s.host.getAttribute('data-theme')" % SH) == 'dark')
        pg.reload(); to_send(pg)
        check('look is remembered after reload', pg.evaluate("%s.host.getAttribute('data-acc')" % SH) == 'purple')
        hh = pg.evaluate("%s.host.getBoundingClientRect().height" % SH)
        check('portal fills the whole screen (no dark strip under a light theme)', hh >= 799, hh)
        pg.screenshot(path='/tmp/design-phone.png')
        pg.get_by_role('tab', name=re.compile('My leads')).click()
        check('my leads: six count tiles', poll(lambda: pg.evaluate("%s.querySelectorAll('.tile').length" % SH) == 6))
        check('my leads: three date buttons', pg.evaluate("%s.querySelectorAll('.ranges .slot').length" % SH) == 3)
        pg.evaluate("%s.querySelector('[data-key=k-Rejected]').click()" % SH)
        check('my leads: tile filters the list', pg.evaluate("(s => [...s.querySelectorAll('.card .st')].every(x => x.textContent === 'Passed') && s.querySelectorAll('.card .st').length === +s.querySelector('[data-key=k-Rejected] b').textContent)(%s)" % SH))
        pg.evaluate("%s.querySelector('[data-key=k-all]').click()" % SH)
        pg.evaluate("%s.querySelector('[data-key=r-today]').click()" % SH)
        check('my leads: date button changes the counts', pg.evaluate("%s.querySelector('[data-key=k-all] b').textContent" % SH) == '2')
        pg.evaluate("%s.querySelector('[data-key=r-all]').click()" % SH)
        pg.screenshot(path='/tmp/tally-phone.png')
        # desktop, admin
        pg2 = b.new_page(viewport={'width': 1280, 'height': 800}); pg2.on('pageerror', lambda e: errs.append(str(e)))
        login(pg2, 'admin', info['admin']); pg2.goto(url); pg2.wait_for_selector('.tabs', state='attached'); time.sleep(1.2)
        t = box(pg2, '.tabs'); m = box(pg2, '.tile')
        check('desktop: tabs are a rail on the left', t and t['x'] < 260 and t['w'] < 260 and t['h'] > 150, t)
        check('desktop: queue shows overview tiles', m is not None and m['x'] > t['x'] + t['w'] - 1, (t, m))
        pg2.evaluate("[...%s.querySelectorAll('.tile')].find(x => x.textContent.includes('Accepted')).click()" % SH); time.sleep(0.5)
        check('tile drills into that status', pg2.evaluate("%s.querySelectorAll('.tabs')[1].querySelector('.tab[aria-selected=true]').textContent" % SH) == 'Accepted')
        pg2.screenshot(path='/tmp/design-desktop.png')
        pg2.evaluate("[...%s.querySelectorAll('.tile')].find(x => x.textContent.includes('Bought')).click()" % SH)
        check('admin: Bought tile lists bought leads only', poll(lambda: pg2.evaluate("%s.querySelectorAll('.card.click').length" % SH) == 1))
        check('no page errors', not errs, errs)
        b.close()
finally:
    srv.kill()
print(passed, 'passed,', len(fails), 'failed'); raise SystemExit(1 if fails else 0)
