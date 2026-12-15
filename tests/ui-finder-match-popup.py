# Run with: python3 tests/ui-finder-match-popup.py   (needs playwright + chromium). Local mock sheet only; never touches Google.
# A Bought form with a listing link that matches a finder lead pops up on the dashboard: confirm, Done, shown once, never over the sign-in screen.
import json, subprocess, pathlib, sys, time, urllib.request
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
PORT = 8793
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline()); api = f"http://localhost:{info['port']}/api"
web = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
def post(body):
    return json.loads(urllib.request.urlopen(urllib.request.Request(api, data=json.dumps(body).encode())).read())
try:
    t, adm = info['token'], info['admin']
    def lead(url, model, n):
        r = post({'action': 'submit', 'token': t, 'url': url, 'listingType': 'sent', 'deviceType': 'Phone', 'model': model, 'noPrice': True, 'dealbreakersConfirmed': True, 'sendId': 's%d' % n})
        assert r['ok'], r
    item = 'https://www.facebook.com/marketplace/item/111222333444555/'
    lead(item, 'Galaxy S22', 1)
    with sync_playwright() as p:
        b = p.chromium.launch(); errors = []
        def forward(route):
            out = urllib.request.urlopen(urllib.request.Request(api, data=route.request.post_data.encode())).read()
            route.fulfill(status=200, content_type='application/json', body=out)
        def dashboard(signed_in=True, size={'width': 390, 'height': 844}):
            pg = b.new_context(viewport=size, color_scheme='dark', service_workers='block').new_page()
            pg.on('pageerror', lambda e: errors.append(str(e)) if 'tailwind' not in str(e) else None)
            pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://localhost:{PORT}') else r.abort())
            pg.route(f'http://localhost:{PORT}/api', forward)
            pg.add_init_script("sessionStorage.setItem('fp.role','admin');sessionStorage.setItem('fp.token','%s');sessionStorage.setItem('mm.auth.method','local');%s" % (adm, "sessionStorage.setItem('user_authenticated','true')" if signed_in else ''))
            pg.add_init_script("window.Chart=function(){return{destroy(){},update(){},resize(){}}};window.Chart.register=function(){};window.Chart.defaults={font:{},plugins:{legend:{labels:{}}}};")
            pg.goto(f'http://localhost:{PORT}/index.html?demo=1&api=/api')
            return pg
        # What a sent Bought form leaves behind on the device; the dashboard sends it to the finder script itself after loading.
        def bought(pg, ident, tab, model, link, price='200'):
            pg.evaluate("e => localStorage.setItem('mm.lg.lkq', JSON.stringify([e]))", {'id': ident, 'link': link, 'device': model, 'price': price, 'date': '2026-12-14', 'seller': 'Sample seller', 'ts': int(time.time() * 1000)})
            pg.reload()

        pg = dashboard(); pg.wait_for_function("typeof store!=='undefined' && store.D && window.FinderApp")
        pg.wait_for_timeout(1500); assert pg.get_by_role('dialog', name='Finder lead matched!').count() == 0
        bought(pg, 'b1', 'Form Responses - Bought', 'Galaxy S22', item)
        pop = pg.get_by_role('dialog', name='Finder lead matched!'); pop.wait_for()
        txt = pop.inner_text()
        assert 'Sam' in txt and 'Galaxy S22' in txt and '$200' in txt and 'Confirm $10' in txt, txt
        assert pg.evaluate('S.view') != 'finders', 'must show without opening Finders'
        pg.wait_for_timeout(1000); assert pg.locator('.toast', has_text='finder lead').count() == 0, 'small message shown as well'
        pg.wait_for_timeout(700); pg.keyboard.press('Enter'); pg.wait_for_timeout(500)
        assert len(post({'action': 'admin_matches', 'token': adm})['matches']) == 1, 'Enter confirmed a payout'
        pop.get_by_role('button', name='Negotiated').click(); pg.screenshot(path='/tmp/m1.png')
        pop.get_by_role('button', name='Confirm $15 payout').click()
        done = pg.get_by_role('dialog', name='Payout added'); done.wait_for()
        assert '+$15' in done.inner_text() and "Sam's balance" in done.inner_text(); pg.screenshot(path='/tmp/m2.png')
        assert post({'action': 'admin_matches', 'token': adm})['matches'] == []
        assert post({'action': 'my_payouts', 'token': t})['items'][0]['amount'] == 15
        done.get_by_role('button', name='Done').click(); assert pg.get_by_role('dialog').count() == 0

        # no link match, same device: the backup pop-up. Later keeps it on the Queue and it does not come back.
        lead('https://www.facebook.com/share/AbCdEf123/', 'iPhone 14', 2)
        bought(pg, 'b2', 'Form Responses - Bought', 'iPhone 14', 'https://www.facebook.com/marketplace/item/999888777666555/')
        maybe = pg.get_by_role('dialog', name='Possible match'); maybe.wait_for()
        assert 'iPhone 14' in maybe.inner_text() and maybe.get_by_role('link', name='Open the listing').count() == 1
        pg.screenshot(path='/tmp/m3.png'); maybe.get_by_role('button', name='Later').click()
        pg.reload(); pg.wait_for_function("window.FinderApp"); pg.wait_for_timeout(3000)
        assert pg.get_by_role('dialog').count() == 0, 'pop-up came back'
        assert len(post({'action': 'admin_matches', 'token': adm})['matches']) == 1

        # accessory form, matched on another screen: never over the sign-in screen, shown on the next signed-in visit
        other = 'https://www.facebook.com/marketplace/item/222333444555666/'
        lead(other, 'AirPods Pro', 3)
        assert post({'action': 'admin_purchase_match', 'token': adm, 'link': other, 'device': 'AirPods Pro', 'price': '80', 'date': '2026-12-14'})['matched']
        out = dashboard(signed_in=False); out.wait_for_timeout(4000)
        assert out.locator('#fp-match-layer').count() == 0, 'pop-up over the sign-in screen'
        wide = dashboard(size={'width': 1100, 'height': 800})
        # two are waiting on this new screen: they come one after the other
        wide.get_by_role('dialog', name='Possible match').get_by_role('button', name='Later').click()
        pop = wide.get_by_role('dialog', name='Finder lead matched!'); pop.wait_for(); assert 'AirPods Pro' in pop.inner_text(); wide.screenshot(path='/tmp/m4.png')
        pop.get_by_role('button', name='Not from this finder').click(); pop.get_by_role('button', name='Tap again to dismiss').click()
        pop.wait_for(state='detached')
        assert not [m for m in post({'action': 'admin_matches', 'token': adm})['matches'] if m['device'] == 'AirPods Pro']
        assert not errors, errors
        print('ok - match pop-up: confirm, Done, once only, possible match, locked screen, dismiss')
        b.close()
finally:
    srv.terminate(); web.terminate()
