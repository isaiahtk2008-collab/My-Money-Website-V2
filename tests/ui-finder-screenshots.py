# Run with: python3 tests/ui-finder-screenshots.py   (needs playwright + chromium + pillow). Local mock sheet only.
# Checks the "Add a screenshot" button of "Fill it in for me": several screenshots at once are read with one reader and
# combined (the top of the listing, then its details), the name comes from above the price, and warnings and notes show up.
import sys as _s, pathlib as _p
_s.path.insert(0, str(_p.Path(__file__).resolve().parent / 'helpers'))
from finder_ui import open_send
import json, subprocess, pathlib, time, os, tempfile
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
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
def text(pg): return pg.evaluate("%s.querySelector('.lead-form').innerText" % SH)
F = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'; BIG, SM = ImageFont.truetype(F, 40), ImageFont.truetype(F, 30)
tmp = tempfile.gettempdir()
# Screenshot 1: status bar, photo noise, then the name and the price on the same left edge.
a = os.path.join(tmp, 'shot-top.png'); im = Image.new('RGB', (900, 620), 'white'); d = ImageDraw.Draw(im)
d.text((300, 20), '11:31  5G', font=SM, fill='gray'); d.rectangle((40, 80, 860, 300), fill=(120, 120, 120)); d.text((520, 150), 'WHEE MEE GREENE', font=BIG, fill='white')
d.text((40, 340), 'Samsung Galaxy S22 Ultra 128GB', font=BIG, fill='black'); d.text((40, 400), '$350', font=BIG, fill='black'); d.text((40, 470), 'Nearby - 8 km', font=SM, fill='gray'); im.save(a)
# Screenshot 2: the details and the seller box.
b = os.path.join(tmp, 'shot-details.png'); im = Image.new('RGB', (900, 700), 'white'); d = ImageDraw.Draw(im)
for i, line in enumerate(['Description', 'Used phone, it has been refurbished.', 'Everything works. Pickup in Vaughn.', 'Seller', 'Chris Sample', f'Joined Facebook in {time.localtime().tm_year}']): d.text((40, 40 + i * 70), line, font=SM, fill='black')
im.save(b)
try:
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        pg = br.new_page(viewport={'width': 390, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script("sessionStorage.setItem('fp.role','finder');sessionStorage.setItem('fp.token','%s');sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s')" % (info['token'], info['fid']))
        pg.goto(url); pg.wait_for_selector('#hl, #qn')
        if pg.locator('#url').count() == 0: open_send(pg, kind=None)
        pg.wait_for_selector('#url')
        pg.evaluate("[...%s.querySelectorAll('input[name=lt]')].find(r => r.value === 'negotiated').click()" % SH); time.sleep(0.4)
        check('the screenshot button accepts several images', pg.evaluate("%s.querySelector('#shot').multiple" % SH))
        # details first, top second: the one with the price and name is still used first
        pg.set_input_files('#shot', [b, a])
        ok = poll(lambda: val(pg, 'ask') == '350' and val(pg, 'bf'), 90)
        check('both screenshots are read and combined', ok, (val(pg, 'ask'), val(pg, 'bf'), val(pg, 'model')))
        check('the name is the title above the price, not the status bar or photo text', 'Galaxy S22' in (val(pg, 'model') or '') and 'WHEE' not in (val(pg, 'model') or ''), val(pg, 'model'))
        check('kind and storage come from the name', (val(pg, 'dev'), val(pg, 'x_storageGb')) == ('Phone', '128'), (val(pg, 'dev'), val(pg, 'x_storageGb')))
        check('the seller name is filled in', 'Chris' in (val(pg, 'bf') or ''), val(pg, 'bf'))
        check('the paste box shows the text from the name down', not (val(pg, 'paste') or '').lstrip().startswith(('11:31', 'WHEE')), (val(pg, 'paste') or '')[:80])
        t = text(pg)
        check('warnings are listed under "Check before you send"', 'Check before you send' in t and 'refurbished' in t.lower() and 'brand new' in t.lower(), t[-500:])
        check('the pickup area is shown as a note, not put in the meetup box (the meetup box keeps its safe-place default)', 'pickup is Vaughn' in t and 'vaughn' not in (val(pg, 'ml') or '').lower(), val(pg, 'ml'))
        pg.set_input_files('#shot', [a] * 7)
        check('more than 6 screenshots is refused politely', poll(lambda: 'up to 6' in text(pg), 20))
        check('no page errors', not errs, errs)
        br.close()
finally:
    srv.kill()
print(f'{passed} passed, {len(fails)} failed'); raise SystemExit(1 if fails else 0)
