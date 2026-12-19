# Run with: python3 tests/ui-finder-autofill.py   (needs playwright + chromium). Local mock sheet only.
# Checks the "Fill it in for me" card: paste text fills the form (both lead types), filled boxes are marked, a link that cannot be read gives a friendly hint.
import json, subprocess, pathlib, time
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
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline()); url = f"http://localhost:{info['port']}/?api=/api"
SH = "document.querySelector('#mount > div').shadowRoot"
def val(pg, i): return pg.evaluate("(i) => { const e = %s.querySelector('#' + i); return e ? e.value : null; }" % SH, i)
def has(pg, i, c): return pg.evaluate("(a) => { const e = %s.querySelector('#' + a[0]); return !!e && e.classList.contains(a[1]); }" % SH, [i, c])
TXT = "iPhone 13 Pro 256GB - Graphite\nCA$480\nListed 3 days ago in Mississauga, ON\nUsed - Good\nScreen is perfect. Call 905-555-0142."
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
        pg.evaluate("(t) => { const r = %s; r.querySelector('#paste').value = t; [...r.querySelectorAll('button')].find(b => b.textContent === 'Fill from text').click(); }" % SH, TXT)
        poll(lambda: val(pg, 'qn'))
        check('quick lead: the one-line name is filled', 'iPhone 13 Pro' in (val(pg, 'qn') or ''), val(pg, 'qn'))
        check('filled box is marked for checking', has(pg, 'qn', 'auto'))
        pg.evaluate("[...%s.querySelectorAll('input[name=lt]')].find(r => r.value === 'negotiated').click()" % SH); time.sleep(0.5)
        check('negotiated lead: kind, model, asking price filled', (val(pg, 'dev'), val(pg, 'model'), val(pg, 'ask')) == ('Phone', 'iPhone 13 Pro 256GB - Graphite', '480'), (val(pg, 'dev'), val(pg, 'model'), val(pg, 'ask')))
        check('negotiated lead: storage, color, condition, phone filled', (val(pg, 'x_storageGb'), val(pg, 'color'), val(pg, 'cond'), val(pg, 'ph')) == ('256', 'Graphite', 'Used - Good', '905-555-0142'), (val(pg, 'x_storageGb'), val(pg, 'color'), val(pg, 'cond'), val(pg, 'ph')))
        check('price reduced is NOT guessed', val(pg, 'price') == '')
        check('a filled box has no amber outline', not has(pg, 'x_storageGb', 'need'))
        pg.select_option('#dev', 'PC / Laptop'); pg.wait_for_selector('#x_ram')
        pg.evaluate("[...%s.querySelectorAll('button')].find(b => b.textContent === 'Fill from text').click()" % SH)
        check('computer storage keeps its size', poll(lambda: val(pg, 'x_storageType') == '256GB'), val(pg, 'x_storageType'))
        check('an empty box the reader could not fill is outlined amber', poll(lambda: has(pg, 'x_ram', 'need')))
        pg.fill('#x_ram', '8GB')
        check('the amber outline clears once typed in', not has(pg, 'x_ram', 'need'))
        pg.select_option('#dev', 'Phone')
        # a link that cannot be read gives a friendly hint
        pg.fill('#url', 'https://www.facebook.com/marketplace/item/123456789012/'); pg.dispatch_event('#url', 'change')
        ok = poll(lambda: 'paste the listing text' in pg.evaluate("%s.querySelector('.lead-form').innerText" % SH))
        check('unreadable link gives the paste or screenshot hint', ok)
        # screenshot: reads text on the device and fills the form (needs the files in finder-portal/ocr)
        import os, tempfile
        from PIL import Image, ImageDraw, ImageFont
        shot = os.path.join(tempfile.gettempdir(), 'listing-shot.png')
        im = Image.new('RGB', (900, 700), 'white'); d = ImageDraw.Draw(im)
        F = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'; big, sm = ImageFont.truetype(F, 44), ImageFont.truetype(F, 34)
        d.text((40, 40), 'iPhone 13 Pro 256GB', font=big, fill='black'); d.text((40, 120), 'CA$480', font=big, fill='black')
        d.text((40, 200), 'Listed 3 days ago in Mississauga, ON', font=sm, fill='gray'); d.text((40, 280), 'Condition: Used - Good', font=sm, fill='black'); im.save(shot)
        pg2 = b.new_page(viewport={'width': 390, 'height': 900}); pg2.on('pageerror', lambda e: errs.append(str(e)))
        pg2.add_init_script("sessionStorage.setItem('fp.role','finder');sessionStorage.setItem('fp.token','%s');sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s')" % (info['token'], info['fid']))
        pg2.goto(url); to_send(pg2)
        pg2.set_input_files('#shot', shot)
        ok = poll(lambda: 'iPhone' in (val(pg2, 'qn') or ''), 90)
        check('screenshot is read on the device and fills the form', ok, (val(pg2, 'qn'), val(pg2, 'paste')))
        check('the text it read is shown in the paste box', 'Pro' in (val(pg2, 'paste') or ''), val(pg2, 'paste'))
        # shared into the app: the link and text that come with the share are filled in
        pg3 = b.new_page(viewport={'width': 390, 'height': 900}); pg3.on('pageerror', lambda e: errs.append(str(e)))
        pg3.add_init_script("if (!sessionStorage.getItem('fp.token')) { sessionStorage.setItem('fp.role','finder');sessionStorage.setItem('fp.token','%s');sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s') }" % (info['token'], info['fid']))
        from urllib.parse import quote
        pg3.goto(url + '&text=' + quote('Dell XPS 13 laptop 16GB RAM $500 https://www.kijiji.ca/v-laptop/mississauga/dell/1234567890')); pg3.wait_for_selector('#url')   # a shared link opens the Send a lead window by itself
        ok = poll(lambda: 'kijiji.ca' in (val(pg3, 'url') or ''))
        check('shared link lands in the link box', ok, val(pg3, 'url'))
        pg3.wait_for_selector('input[name=lt]', state='visible'); pg3.check('input[name=lt][value=sent]')   # the details wait until the scout says what they did
        poll(lambda: val(pg3, 'qn'))
        check('shared text fills the details and the address is cleaned', 'Dell' in (val(pg3, 'qn') or '') and 'text=' not in pg3.url, (val(pg3, 'qn'), pg3.url))
        check('no page errors', not errs, errs)
        b.close()
finally:
    srv.kill()
print(passed, 'passed,', len(fails), 'failed'); raise SystemExit(1 if fails else 0)
