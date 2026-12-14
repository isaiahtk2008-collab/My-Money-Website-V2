# Run with: python3 tests/ui-finder-news-seen.py   (needs playwright + chromium). Local mock sheet only.
# Press Got it on one "device", then open a second, empty one: the announcement must not come back on Home.
import json, subprocess, pathlib, sys
from playwright.sync_api import sync_playwright
import sys; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from finder_ui import sign_up, open_tab
ROOT = pathlib.Path(__file__).resolve().parent.parent
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline()); base = f"http://localhost:{info['port']}"
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        def device():
            pg = b.new_context(service_workers='block').new_page()
            pg.add_init_script("sessionStorage.setItem('fp.role','finder');sessionStorage.setItem('fp.token','%s');sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s')" % (info['token'], info['fid']))
            pg.goto(base + '/?api=/api'); pg.wait_for_selector('#hl'); return pg
        def post(body): return device_one.evaluate("b => fetch('/api', {method:'POST', body: JSON.stringify(b)}).then(r => r.json())", body)
        device_one = b.new_page(); device_one.goto(base + '/?api=/api')
        assert post({'action': 'admin_post_announcement', 'token': info['admin'], 'title': 'Pay news', 'message': 'Read me'})['ok']
        one = device()
        with one.expect_response(lambda r: 'news_seen' in (r.request.post_data or '')):
            one.locator('.card', has_text='Pay news').get_by_role('button', name='Got it').click()
        two = device(); two.wait_for_timeout(3000)
        assert two.locator('.card', has_text='Pay news').count() == 0, 'announcement came back on a second device'
        print('ok - Got it stays closed on a fresh device')
        b.close()
finally:
    srv.terminate()
