# Run with: python3 tests/ui-finder-lost-reply.py   (needs playwright + chromium). Local mock sheet only; never touches Google.
# The script saves a lead but the answer never reaches the phone. The false "not sent" draft must clear itself once the answer can be read again.
import json, subprocess, pathlib, time, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
fails = []
def check(n, c, x=''):
    print('ok -' if c else 'FAIL -', n, '' if c else x)
    if not c: fails.append(n)
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline()); url = f"http://localhost:{info['port']}/?api=/api"
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 800}, service_workers='block'); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script("sessionStorage.setItem('fp.role','finder');sessionStorage.setItem('fp.token','%s');sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s')" % (info['token'], info['fid']))
        down = {'on': False}
        def handle(route):
            a = json.loads(route.request.post_data or '{}').get('action')
            if down['on'] and a in ('submit', 'check_dup'):
                if a == 'submit': route.fetch()          # the server gets it and saves it
                return route.abort()                     # the answer is lost
            route.continue_()
        pg.route('**/api', handle)
        pg.goto(url); pg.wait_for_selector('#hl')
        def tab(n): pg.get_by_role('tab', name=n).first.click(); time.sleep(0.8)
        def send(n, link):
            tab('Send a lead')
            pg.locator('#url').evaluate('(e, v) => { e.value = v }', link); pg.fill('#qn', n); pg.check('#noprice'); pg.check('#db'); pg.click('button[type=submit]')
        def drafts(): return pg.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('fp.drafts.')).flatMap(k=>JSON.parse(localStorage[k])).map(d=>d.vals.qn)")
        def wait_failed():
            pg.wait_for_selector('text=needs fixing', timeout=40000)
        # 1. opening Drafts clears a lead that did arrive
        down['on'] = True; send('Surface one', 'https://www.facebook.com/marketplace/item/880000001/'); wait_failed()
        check('a lost answer leaves a draft', drafts() == ['Surface one'], drafts())
        down['on'] = False; tab('Drafts')
        for _ in range(40):
            if drafts() == []: break
            pg.wait_for_timeout(500)
        check('the draft clears itself once the lead is found', drafts() == [], drafts())
        check('the "needs fixing" banner goes too', 'needs fixing' not in pg.inner_text('#app'))
        # 2. a draft open on the form: the live link check clears it
        down['on'] = True; send('Surface two', 'https://www.facebook.com/marketplace/item/880000002/'); wait_failed()
        tab('Drafts')
        pg.get_by_role('button', name='Edit draft').click(); time.sleep(1.5)
        check('while offline the warning stays', 'This lead was not sent' in pg.inner_text('#app'))
        down['on'] = False; pg.dispatch_event('#url', 'change')
        pg.wait_for_selector('text=did arrive', timeout=20000); time.sleep(1)
        t = pg.inner_text('#app')
        check('the form says it arrived, with no "not sent" warning', 'did arrive' in t and 'This lead was not sent' not in t, t[:500])
        check('and the draft is gone', drafts() == [] and pg.input_value('#qn') == '', drafts())
        tab('Home'); tab('Send a lead')
        check('it does not come back', drafts() == [] and pg.input_value('#qn') == '', drafts())
        check('no page errors', errs == [], errs)
        b.close()
finally:
    srv.terminate()
print('failed:', len(fails)); sys.exit(1 if fails else 0)
