# Run with: python3 tests/ui-finder-times.py   (needs playwright + chromium). Local mock sheet only.
# Checks the meetup times layout: open times as chips, each unavailable stretch as one gray line.
import json, subprocess, pathlib, time, os
from playwright.sync_api import sync_playwright
import sys as _s, pathlib as _p
_s.path.insert(0, str(_p.Path(__file__).resolve().parent / 'helpers'))
from finder_ui import open_send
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
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True, env=dict(os.environ, FINDER_SEED_SCHOOL='1'))
info = json.loads(srv.stdout.readline()); url = f"http://localhost:{info['port']}/?api=/api"
SH = "document.querySelector('#mount > div').shadowRoot"
def to_send(pg):
    # Finders land on Home; open the lead form from there.
    pg.wait_for_selector('#hl, #qn')
    if pg.locator('#url').count() == 0: open_send(pg)
    pg.wait_for_selector('#qn')
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        pg = b.new_page(viewport={'width': 390, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script("sessionStorage.setItem('fp.role','finder');sessionStorage.setItem('fp.token','%s');sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s')" % (info['token'], info['fid']))
        pg.goto(url); to_send(pg)
        pg.evaluate("[...%s.querySelectorAll('input[name=lt]')].find(r => r.value === 'negotiated').click()" % SH); time.sleep(0.4)
        pg.fill('#ml', 'Square One, Mississauga'); pg.click('#chk')
        check('calendar appears', poll(lambda: pg.evaluate("%s.querySelectorAll('.cal-d.on').length" % SH) > 0, 20))
        found = False
        for i in range(10):
            pg.evaluate("(i) => %s.querySelectorAll('.cal-d.on')[i].click()" % SH, i); time.sleep(0.25)
            if pg.evaluate("%s.querySelectorAll('.gb').length" % SH): found = True; break
        check('a school day shows unavailable time as a gray line', found)
        bands = pg.evaluate("[...%s.querySelectorAll('.band')].map(b => [b.querySelector('.bl').textContent, !!b.querySelector('.gb')])" % SH)
        mins = lambda t: (int(t.split(':')[0]) % 12 + (12 if 'PM' in t else 0)) * 60 + int(t.split(':')[1][:2])
        check('gray line covers the school hours', any(g and mins(a.split(' to ')[0]) <= 8 * 60 and mins(a.split(' to ')[1]) >= 15 * 60 + 30 for a, g in bands), bands)
        check('open stretches still have time buttons', pg.evaluate("%s.querySelectorAll('.band .slot').length" % SH) > 3)
        check('no reason is shown for unavailable time', 'school' not in pg.evaluate("%s.querySelector('.cal').parentNode.innerText" % SH).lower())
        pg.evaluate("%s.querySelector('.band .slot').click()" % SH); time.sleep(0.2)
        check('tapping an open time picks it', 'Meetup:' in pg.evaluate("%s.querySelector('.cal').parentNode.innerText" % SH))
        pg.screenshot(path='/tmp/times-phone.png', full_page=True)
        check('no page errors', not errs, errs)
        b.close()
finally:
    srv.kill()
print(passed, 'passed,', len(fails), 'failed'); raise SystemExit(1 if fails else 0)
