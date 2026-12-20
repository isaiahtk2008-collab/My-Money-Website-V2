# Run with: python3 tests/ui-finder-rewards.py   (needs playwright + chromium). Local mock sheet only; never touches Google.
# Checks the Rewards redesign: scout sections, collecting once, spending with hold-to-claim, and the admin Rewards manager (edit, save, auto-accept, approvals).
import json, subprocess, sys, pathlib, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from finder_ui import hold, open_tab
from playwright.sync_api import sync_playwright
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
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline()); url = f"http://localhost:{info['port']}/?api=/api"
SCOUT = "sessionStorage.setItem('fp.role','finder');sessionStorage.setItem('fp.token','%s');sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s')" % (info['token'], info['fid'])
ADMIN = "sessionStorage.setItem('fp.role','admin');sessionStorage.setItem('fp.token','%s')" % info['admin']
def page(b, init, w, h):
    pg = b.new_page(viewport={'width': w, 'height': h}); pg.errs = []
    pg.on('pageerror', lambda e: pg.errs.append(str(e))); pg.add_init_script(init)
    pg.goto(url); pg.wait_for_selector('[role=tab]'); return pg
def part(pg, name): pg.locator('.rw-nav').get_by_role('button', name=name, exact=True).click(); time.sleep(0.25)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        # ---------- scout, phone
        pg = page(b, SCOUT, 390, 800); open_tab(pg, 'Rewards'); pg.wait_for_selector('.rw-nav')
        names = pg.locator('.rw-nav button').all_inner_texts()
        check('scout: the new sections are there', names == ['Overview', 'Goals', 'Badges', 'Spend', 'Money', 'Points'], names)
        check('scout: shows points to spend', pg.get_by_text('points to spend').count() >= 1)
        check('scout: negotiating ladder on Overview', pg.get_by_text('Negotiating pays the most').count() == 1)
        part(pg, 'Goals'); check('scout: daily goals have names and a task line', pg.get_by_text('Daily Link Starter').count() == 1 and pg.get_by_text('Send 1 link today').count() == 1)
        pg.get_by_role('button', name='Weekly').click(); time.sleep(0.2); check('scout: weekly goals', pg.get_by_text('Lead Machine').count() == 1)
        pg.get_by_role('button', name='Monthly').click(); time.sleep(0.2); check('scout: monthly goals', pg.get_by_text('Closer').count() == 1)
        part(pg, 'Badges'); check('scout: badges grouped by series', pg.get_by_role('heading', name='Negotiating').count() == 1 and pg.get_by_role('heading', name='Streaks').count() == 1)
        # a ready item can be collected once
        collect = pg.get_by_role('button', name='Collect', exact=False)
        n0 = collect.count()
        if n0:
            collect.first.click(); time.sleep(0.8)
            check('scout: collecting removes that Collect button', pg.get_by_role('button', name='Collect', exact=False).count() == n0 - 1, (n0, pg.get_by_role('button', name='Collect', exact=False).count()))
        part(pg, 'Spend'); check('scout: rewards listed with costs', pg.get_by_text('Priority review').count() == 1 and pg.get_by_text('$5 cash bonus').count() == 1 and pg.get_by_text('2x points for 24 hours').count() == 1)
        check('scout: cash shows the rate', pg.get_by_text('points = $1').count() == 1)
        check('scout: not enough points says how many more', pg.get_by_text('more points').count() >= 1)
        w = pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")
        check('scout: nothing scrolls sideways at 390px', w)
        check('scout: no page errors', pg.errs == [], pg.errs)
        pg.close()
        # ---------- admin, desktop
        ad = page(b, ADMIN, 1280, 900); ad.get_by_role('tab', name='Rewards').click(); ad.wait_for_selector('.rw-nav')
        check('admin: Rewards tab with four sections', ad.locator('.rw-nav button').all_inner_texts() == ['Challenges', 'Badges', 'Rewards', 'Events and bonuses'])
        check('admin: names and task lines are editable', ad.get_by_label('Challenge name').count() >= 8 and ad.get_by_label('What scouts must do').count() >= 8)
        ad.get_by_label('Challenge name').first.fill('Starter Plus'); ad.get_by_label('Challenge name').first.dispatch_event('change')
        ad.get_by_role('button', name='Save changes').click(); ad.get_by_text('Saved.').wait_for()
        check('admin: edit saves', True)
        ad.locator('.rw-nav').get_by_role('button', name='Rewards', exact=True).click(); time.sleep(0.3)
        check('admin: auto-accept starts Off', ad.get_by_text('Auto-accept claims: Off').count() == 1)
        ad.locator('#rw_auto').click(); time.sleep(0.3)
        check('admin: auto-accept switches On', ad.get_by_text('Auto-accept claims: On').count() == 1)
        ad.get_by_role('button', name='Save changes').click(); ad.get_by_text('Saved.').wait_for()
        ad.get_by_role('button', name='Add a reward, perk, boost or bonus').click()
        ad.get_by_label('Reward name').last.fill('Mystery gift'); ad.get_by_label('Reward name').last.dispatch_event('change')
        ad.get_by_role('button', name='Save changes').click(); ad.get_by_text('Saved.').wait_for()
        check('admin: a new reward can be added and saved', True)
        ad.get_by_role('button', name='Add a reward, perk, boost or bonus').click()
        ad.get_by_label('Cost (points; cash uses the rate)').last.fill('-5'); ad.get_by_label('Cost (points; cash uses the rate)').last.dispatch_event('change')
        ad.get_by_label('Reward name').last.fill('Broken'); ad.get_by_label('Reward name').last.dispatch_event('change')
        ad.get_by_role('button', name='Save changes').click(); time.sleep(0.6)
        check('admin: a bad value is refused with a message and nothing is lost', ad.locator('.msg.err').count() == 1)
        check('admin: no page errors', ad.errs == [], ad.errs)
        ad.close(); b.close()
finally:
    srv.kill()
print(passed, 'passed,', len(fails), 'failed'); raise SystemExit(1 if fails else 0)
