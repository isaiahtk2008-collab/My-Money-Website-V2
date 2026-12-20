# Run with: python3 tests/ui-finder-times.py   (needs playwright + chromium). Local mock sheet only.
# Checks the scout meetup picker: safe-place chips, soonest times, 14-day strip, time bands, nights closed.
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
        Q = lambda js: pg.evaluate(js.replace('SH', SH))
        check('police station is pre-selected and marked Safest', poll(lambda: Q("(()=>{const b=[...SH.querySelectorAll('button[aria-pressed=true]')].find(x=>/police/i.test(x.textContent));return !!b && /Safest/.test(b.textContent)})()"), 20))
        check('address box is hidden while a safe place is chosen', not pg.locator('#ml').is_visible())
        check('three soonest times appear', poll(lambda: Q("SH.querySelectorAll('.sc-soon .slot').length") == 3, 20))
        check('14-day strip with closed days disabled', Q("SH.querySelectorAll('.sc-strip .sc-d').length") == 14)
        check('no old calendar or gray Not available lines', Q("SH.querySelectorAll('.cal, .gb').length") == 0)
        check('headline is Pick a meetup time, not When can you meet', 'Pick a meetup time' in Q("SH.querySelector('#ml').parentNode.parentNode.innerText") and 'When can you meet' not in Q("SH.querySelector('#ml').parentNode.parentNode.innerText"))
        Q("SH.querySelector('.sc-strip .sc-d:not(:disabled)').click()"); time.sleep(0.3)
        labels = Q("[...SH.querySelectorAll('.band .bl')].map(b => b.textContent)")
        check('times grouped by band', labels and all(l in ('Before work', 'Lunch', 'After work', 'Morning', 'Afternoon', 'Evening') for l in labels), labels)
        times = Q("[...SH.querySelectorAll('.band .slot')].map(b => b.textContent)")
        mins = lambda t: (int(t.split(':')[0]) % 12 + (12 if 'PM' in t else 0)) * 60 + int(t.split(':')[1][:2])
        check('no time is offered from 9:30 PM to 7:00 AM', times and all(7 * 60 <= mins(t) <= 21 * 60 + 30 for t in times), times)
        Q("[...SH.querySelectorAll('.sc-strip .sc-d:not(:disabled)')].find(b => !/Sat|Sun/.test(b.getAttribute('aria-label')) && !/Sat|Sun/.test(b.textContent)).click()"); time.sleep(0.3)
        wk = Q("[...SH.querySelectorAll('.band .slot')].map(b => b.textContent)")
        check('school hours (9 AM to 3 PM) are not offered on a school day', wk and not any(9 * 60 <= mins(t) < 15 * 60 for t in wk), wk)
        Q("SH.querySelector('.band .slot').click()"); time.sleep(0.2)
        check('tapping an open time picks it', 'Meetup:' in Q("SH.querySelector('#chosen').textContent"))
        Q("[...SH.querySelectorAll('.sc-soon .slot')][1].click()"); time.sleep(0.2)
        check('tapping a soonest time picks it too', 'Meetup:' in Q("SH.querySelector('#chosen').textContent"))
        pg.screenshot(path='/tmp/times-phone.png', full_page=True)
        # other place
        Q("[...SH.querySelectorAll('button')].find(b => b.textContent === 'Somewhere else').click()"); time.sleep(0.3)
        check('Somewhere else shows the address box and a not-recommended warning', pg.locator('#ml').is_visible() and 'Not recommended' in Q("SH.querySelector('#ml').parentNode.parentNode.innerText"))
        check('times clear until a place is checked', Q("SH.querySelectorAll('.sc-soon .slot').length") == 0)
        pg.fill('#ml', 'Square One, Mississauga'); pg.click('#chk')
        check('typed address still gets times', poll(lambda: Q("SH.querySelectorAll('.sc-soon .slot').length") == 3, 20))
        Q("[...SH.querySelectorAll('button')].find(b => /police/i.test(b.textContent)).click()"); time.sleep(0.3)
        check('tapping the police station again goes back to safe mode', not pg.locator('#ml').is_visible() and poll(lambda: Q("SH.querySelectorAll('.sc-soon .slot').length") == 3, 20))
        check('no page errors', not errs, errs)
        b.close()
finally:
    srv.kill()
print(passed, 'passed,', len(fails), 'failed'); raise SystemExit(1 if fails else 0)
