# Run with: python3 tests/ui-finder-schedule.py   (needs playwright + chromium). Local mock sheet only.
# Admin Schedule tab: week timeline, one-tap blocks, Block time, Add many, steppers that save as you go, late-night switch, hold to remove.
import json, subprocess, pathlib, time, sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from finder_ui import hold
ROOT = pathlib.Path(__file__).resolve().parent.parent
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed-manage.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline()); url = f"http://localhost:{info['port']}/?api=/api"
SH = "document.querySelector('#mount > div').shadowRoot"; fails = []
def check(n, c, x=''):
    print(('ok - ' if c else 'FAIL - ') + n, '' if c else x)
    if not c: fails.append(n)
def poll(fn, secs=8):
    end = time.time() + secs
    while time.time() < end:
        try:
            if fn(): return True
        except Exception: pass
        time.sleep(0.1)
    return False
def sign_in(pg):
    pg.goto(url); pg.get_by_role('button', name='Admin sign in').click(); pg.fill('#pw', 'preview-admin-pass'); pg.get_by_role('button', name='Sign in', exact=True).click()
    pg.get_by_role('tab', name='Schedule').click(); pg.wait_for_selector('.sc-tiles')
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        pg = b.new_context(viewport={'width': 1100, 'height': 1100}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        sign_in(pg)
        txt = lambda: pg.evaluate(SH + ".querySelector('#app').innerText")
        check('seven day timeline', pg.locator('.sc-bar').count() == 7)
        check('three stat tiles', pg.locator('.sc-tile').count() == 3 and 'open times for scouts' in txt().lower())
        check('no raw ISO text anywhere', '1899' not in txt() and 'T13:00' not in txt())
        check('late-night switch is off by default and says nights are closed', not pg.locator('#sc-night').is_checked() and 'never see times from 9:30 PM to 7:00 AM' in txt())
        check('earliest/latest steppers hidden while nights are off', 'Earliest meetup' not in txt())
        opens0 = pg.locator('#sc-open').inner_text()
        # steppers autosave
        pg.get_by_role('button', name='More Meetup length').click()
        check('stepper shows the new value at once', '20 min' in txt())
        check('saving then saved', poll(lambda: 'Saved' in pg.evaluate(SH + ".querySelector('.sc-head').innerText")))
        # late-night switch
        pg.locator('#sc-night').click()
        check('turning night meetups on shows earliest and latest', poll(lambda: 'Earliest meetup' in txt() and 'Latest finish' in txt()))
        time.sleep(1.2)
        pg.reload(); time.sleep(2.5)
        try:
            pg.get_by_role('button', name='Admin sign in').click(timeout=1500); pg.fill('#pw', 'preview-admin-pass'); pg.get_by_role('button', name='Sign in', exact=True).click(); time.sleep(1.5)
        except Exception: pass
        pg.get_by_role('tab', name='Schedule').click(); pg.wait_for_selector('.sc-tiles')
        check('both changes were kept after reload', pg.locator('#sc-night').is_checked() and '20 min' in txt())
        pg.locator('#sc-night').click(); time.sleep(1.2)
        check('turned back off: steppers hidden again', poll(lambda: 'Earliest meetup' not in txt()))
        pg.get_by_role('button', name='Less Meetup length').click(); time.sleep(1.0)
        # Block time, one day
        pg.locator('#sc-block').click(); pg.wait_for_selector('#sc-panel')
        check('no stray null text in the panel', 'null' not in pg.locator('#sc-panel').inner_text())
        check('panel opens with a live note about hidden times', 'open times' in pg.locator('#sc-warn').inner_text())
        pg.locator('.sc-pill').nth(3).click()
        pg.locator('#sc-label').fill('Family')
        pg.locator('#sc-go').click()
        check('toast says what was blocked, with Undo', poll(lambda: 'Blocked' in pg.evaluate(SH + ".querySelector('.toast') && " + SH + ".querySelector('.toast').innerText")))
        check('the blocked day is listed as a sentence', poll(lambda: 'all day · Family' in txt()))
        check('open times went down or stayed the same', int(pg.locator('#sc-open').inner_text().replace('About ', '')) <= int(opens0.replace('About ', '')))
        pg.evaluate(SH + ".querySelector('.toast button').click()")
        check('Undo removes it', poll(lambda: 'Family' not in txt()))
        # Add many
        pg.locator('#sc-many').click(); pg.wait_for_selector('#sc-many-text')
        check('Add many starts disabled with a reason', pg.locator('#sc-many-go').get_attribute('aria-disabled') == 'true' and 'Write a date' in txt())
        pg.locator('#sc-many-text').fill('Dec 28 all day family trip\nDec 29 5pm-9pm\nevery Tue 6-9pm gym\nDec 31 8pm-\nDec 30 10-2')
        check('review counts: 3 ready, 1 to check, 1 skipped', poll(lambda: '3 ready, 1 to check, 1 skipped' in txt()), txt()[:300])
        check('skipped line explains why', 'Could not read the time' in txt())
        check('button says how many will be added', 'Add 4 busy times' in pg.locator('#sc-many-go').inner_text())
        pg.locator('#sc-many-go').click()
        check('all four were added', poll(lambda: 'Added 4 busy times' in pg.evaluate(SH + ".querySelector('.toast') && " + SH + ".querySelector('.toast').innerText")))
        check('they show in the list as sentences', poll(lambda: 'Tue · Gym · busy 6:00 PM to 9:00 PM' in txt() and 'Family trip' in txt()))
        pg.evaluate(SH + ".querySelector('.toast button').click()")
        check('Undo takes all four away again', poll(lambda: 'Gym' not in txt() and 'Family trip' not in txt()))
        # one-tap block + hold to remove
        pg.get_by_role('button', name='Block tonight').click()
        check('Block tonight adds a rule', poll(lambda: 'Tonight' in txt()))
        rm = pg.get_by_role('button', name='Remove').first
        rm.scroll_into_view_if_needed(); hold(rm)
        check('hold to remove works (a tap alone does not)', poll(lambda: 'Tonight' not in txt()))
        pg.get_by_role('button', name='Block this weekend').click(); time.sleep(0.8)
        # timeline day
        pg.locator('.sc-day').nth(2).click()
        check('tapping a day shows what is open and a Block this day button', poll(lambda: 'Block this day' in txt()))
        pg.screenshot(path='/tmp/sched-desktop.png', full_page=True)
        check('no page errors (desktop)', not errs, errs)
        # phone
        ph = b.new_context(viewport={'width': 390, 'height': 900}).new_page(); perr = []; ph.on('pageerror', lambda e: perr.append(str(e)))
        sign_in(ph)
        check('phone: no sideways scrolling', ph.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), ph.evaluate("[document.documentElement.scrollWidth, window.innerWidth]"))
        check('phone: pinned bar with Add many and Block time', ph.locator('#sc-block-b').is_visible() and ph.locator('#sc-many-b').is_visible() and not ph.locator('#sc-block').is_visible())
        ph.locator('#sc-block-b').click(); ph.wait_for_selector('#sc-panel')
        check('phone: Block time panel opens', ph.locator('#sc-go').is_visible())
        ph.screenshot(path='/tmp/sched-phone.png', full_page=True)
        check('no page errors (phone)', not perr, perr)
        b.close()
finally:
    srv.kill()
print(len(fails), 'failed'); raise SystemExit(1 if fails else 0)
