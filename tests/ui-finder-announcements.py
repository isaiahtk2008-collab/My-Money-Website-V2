# Run with: python3 tests/ui-finder-announcements.py   (needs playwright + chromium). Local mock sheet only.
# New announcements show only on Home; "Got it" moves them to Past announcements.
import re
import json, subprocess, pathlib, time, urllib.request
from playwright.sync_api import sync_playwright
import sys; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from finder_ui import sign_up, open_tab
ROOT = pathlib.Path(__file__).resolve().parent.parent
fails, passed = [], 0
def check(n, c, x=''):
    global passed
    if c: passed += 1; print('ok -', n)
    else: fails.append(n); print('FAIL -', n, x)
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline()); base = f"http://localhost:{info['port']}"
def api(body): return json.load(urllib.request.urlopen(urllib.request.Request(base + '/api', data=json.dumps(body).encode())))
try:
    for t in ('Meetup rules', 'New targets'):
        assert api({'action': 'admin_post_announcement', 'token': info['admin'], 'title': t, 'message': t + ' body'})['ok']
    api({'action': 'admin_set_settings', 'token': info['admin'], 'settings': {'announcement': 'Banner line here'}})
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 800}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script("sessionStorage.setItem('fp.role','finder');sessionStorage.setItem('fp.token','%s');sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s')" % (info['token'], info['fid']))
        text = lambda: pg.locator('main').inner_text()
        tab = lambda n: open_tab(pg, re.compile(n))
        pg.goto(base + '/?api=/api'); pg.wait_for_selector('.hello'); time.sleep(1.5)
        check('home shows welcome, both posts and the banner', all(x in text() for x in ('Welcome to the team', 'Meetup rules', 'New targets', 'Banner line here')), text())
        for n in ('Send a lead', 'My leads', 'Price targets', 'Earnings', 'Profile', 'Announcements'):
            tab(n); time.sleep(1.2)
            check(n + ': no new announcement shown', not any(x in text() for x in ('Welcome to the team', 'Meetup rules body', 'New targets body', 'Banner line here')), text())
        check('visiting the tab does not mark them read', '2 new announcements are waiting on Home' in text(), text())
        tab('Home'); pg.wait_for_selector('.hello'); pg.locator('.hello button', has_text='Got it').click(); pg.wait_for_selector('text=Past announcements'); time.sleep(1.5)
        check('welcome Got it lands on Past announcements', 'Welcome to the team' in text(), text())
        pg.reload(); pg.wait_for_selector('[role=tab]'); tab('Home'); time.sleep(2)
        check('welcome does not come back after a reload', pg.locator('.hello').count() == 0)
        tab('Announcements'); time.sleep(1.5)
        check('welcome is still in history after a reload', 'Welcome to the team' in text(), text())
        tab('Home'); pg.wait_for_selector('text=Meetup rules body'); time.sleep(1)
        check('welcome stays gone from home', pg.locator('.hello').count() == 0)
        pg.locator('main .card', has_text='Meetup rules body').last.get_by_role('button', name='Got it').click(); pg.wait_for_selector('text=Past announcements'); time.sleep(1.5)
        check('post Got it lands on Past with only that post', 'Meetup rules body' in text() and 'New targets body' not in text(), text())
        pg.reload(); pg.wait_for_selector('[role=tab]'); tab('Home'); pg.wait_for_selector('text=New targets body'); time.sleep(1)
        check('acknowledged post stays off home after reload', 'Meetup rules body' not in text())
        # The server says "ok" but saves nothing, or cannot be reached: the tap must still stick.
        for label, reply in (('server does not save', '{"ok":true}'), ('save fails', '{"ok":false,"error":"network"}')):
            f = api({'action': 'admin_add_finder', 'token': info['admin'], 'name': label})
            api({'action': 'activate', 'finderId': f['finderId'], 'inviteCode': f['inviteCode'], 'password': 'my-own-password-1', 'consent': True, 'consentNote': 'ok'})
            tok = api({'action': 'login', 'finderId': f['finderId'], 'password': 'my-own-password-1'})['token']
            q = b.new_page(); q.on('pageerror', lambda e: errs.append(str(e)))
            q.add_init_script("sessionStorage.setItem('fp.role','finder');sessionStorage.setItem('fp.token','%s');sessionStorage.setItem('fp.name','T');sessionStorage.setItem('fp.fid','%s')" % (tok, f['finderId']))
            q.route('**/api', lambda r, req, reply=reply: r.fulfill(body=reply, content_type='application/json') if '"welcome_seen"' in (req.post_data or '') else r.continue_())
            q.goto(base + '/?api=/api'); q.wait_for_selector('.hello'); q.locator('.hello button').click(); q.wait_for_selector('text=Past announcements'); time.sleep(1)
            q.reload(); q.wait_for_selector('[role=tab]'); q.locator('[role=tab]', has_text='Home').click(); time.sleep(2)
            gone = q.locator('.hello').count() == 0
            q.locator('[role=tab]', has_text='Announcements').click(); time.sleep(1.5)
            check(label + ': welcome stays in history after reload', gone and 'Welcome to the team' in q.locator('main').inner_text())
            q.close()
        check('no page errors', errs == [], errs); b.close()
finally: srv.terminate()
print(passed, 'passed,', len(fails), 'failed')
raise SystemExit(1 if fails else 0)
