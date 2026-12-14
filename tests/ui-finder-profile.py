# Run with: python3 tests/ui-finder-profile.py   (needs playwright + chromium). Local mock sheet only.
# Add a profile picture (preview, save, 30 minute wait), remove it, and check the admin sees it.
import json, subprocess, pathlib, time, struct, zlib, urllib.request
from playwright.sync_api import sync_playwright
import sys; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from finder_ui import sign_up, open_tab
ROOT = pathlib.Path(__file__).resolve().parent.parent
def png(w, h):
    chunk = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    raw = b''.join(b'\x00' + b''.join(bytes((x * 255 // w, y * 255 // h, 160)) for x in range(w)) for y in range(h))
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw)) + chunk(b'IEND', b'')
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline()); port = info['port']; url = f"http://localhost:{port}/?api=/api"
def post(b): return json.loads(urllib.request.urlopen(urllib.request.Request(f'http://localhost:{port}/api', data=json.dumps(b).encode(), method='POST')).read())
a = post({'action': 'admin_add_finder', 'token': info['admin'], 'name': 'Nadia'})
SH = "document.querySelector('#mount > div').shadowRoot"; fails = []
def check(n, c, x=''):
    print(('ok - ' if c else 'FAIL - ') + n, '' if c else x)
    if not c: fails.append(n)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 800}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(url); sign_up(pg, a, 'NadiaY'); time.sleep(1.5)
        main = lambda: pg.evaluate(SH + ".querySelector('main').innerText")
        imgs = lambda sel: pg.evaluate(SH + f".querySelectorAll('{sel} .ava img').length")
        open_tab(pg, 'Profile'); time.sleep(1)
        pg.set_input_files('#picfile', files=[{'name': 'me.png', 'mimeType': 'image/png', 'buffer': png(900, 600)}]); time.sleep(0.8)
        check('a preview and countdown show before saving', imgs('.pic') == 1 and 'Saving this picture in' in main())
        time.sleep(21.5)
        check('saved, shown in profile and header', 'Picture saved.' in main() and imgs('.pic') == 1 and imgs('#who') == 1, main()[:300])
        check('change is locked for 30 minutes', pg.get_by_role('button', name='Change picture').is_disabled() and 'change your picture again at' in main(), main()[:300])
        pg.screenshot(path='/tmp/profile.png', full_page=True)
        val = lambda i: pg.evaluate(SH + f".querySelector('#{i}').value")
        pg.fill('#email', 'half@typ'); pg.fill('#uname', 'nadia.two'); pg.locator('#email').focus(); time.sleep(0.5)
        check('leaving the username box starts a countdown', 'Saving the username nadia.two in' in main(), main()[:600])
        pg.get_by_role('button', name='Cancel').click(); time.sleep(21)
        check('cancel keeps the old name', val('uname') == 'NadiaY', val('uname'))
        pg.fill('#uname', 'nadia.two'); pg.locator('#email').focus(); time.sleep(22)
        check('username saves by itself, header too, other typing kept', 'Username saved: nadia.two' in main() and pg.evaluate(SH + ".querySelector('#who').innerText").startswith('nadia.two') and val('email') == 'half@typ', main()[:600])
        pg.fill('#email', 'n@example.com'); pg.locator('#uname').evaluate('e => 0'); pg.keyboard.press('Tab'); time.sleep(1.2)
        pg.get_by_role('tab', name='Send a lead').click(); time.sleep(0.8); pg.fill('#qn', 'Pixel 9 auto draft'); time.sleep(0.8)
        check('typing a lead counts it under Drafts', pg.locator('.tab', has_text='Drafts (1)').count() == 1)
        pg.reload(); time.sleep(2); open_tab(pg, 'Drafts (1)'); time.sleep(0.5)
        check('the draft survives a reload', 'Pixel 9 auto draft' in main())
        pg.get_by_role('tab', name='Send a lead').click(); time.sleep(0.8); pg.fill('#qn', ''); time.sleep(0.8)
        check('emptying the form removes the automatic draft', pg.locator('.tab').filter(has_text=__import__('re').compile(r'^Drafts$')).count() == 1)
        open_tab(pg, 'Profile'); time.sleep(1.2)
        check('email saved by itself', val('email') == 'n@example.com', val('email'))
        pg.set_input_files('#picfile', files=[{'name': 'x.txt', 'mimeType': 'text/plain', 'buffer': b'no'}]); time.sleep(0.5)
        check('a non-picture is refused', 'could not be read' in main())
        pg.get_by_role('button', name='Sign out').click(); time.sleep(0.8)
        ad = b.new_page(viewport={'width': 1280, 'height': 800}); ad.on('pageerror', lambda e: errs.append(str(e)))
        ad.goto(url); ad.get_by_role('tab', name='Admin').click(); ad.fill('#pw', 'preview-admin-pass'); ad.get_by_role('button', name='Sign in').click(); time.sleep(1.5)
        ad.get_by_role('tab', name='Finders').click(); time.sleep(1.5)
        count = lambda: ad.evaluate(SH + ".querySelectorAll('main .ava img').length")
        check('admin sees the picture', count() == 1, count())
        post({'action': 'admin_add_finder', 'token': info['admin'], 'name': 'Omar'})
        ad.reload(); time.sleep(1.5); ad.get_by_role('tab', name='Finders').click(); time.sleep(1.5)
        txt = ad.evaluate(SH + ".querySelector('main').innerText")
        check('card keeps the real name and shows username and invite code', 'Nadia (' in txt and '@nadia.two' in txt and 'Invite code: used' in txt.replace('\n', ' ') and ad.evaluate(SH + ".querySelectorAll('main .inv').length") >= 1, txt[:600])
        ad.screenshot(path='/tmp/admin.png', full_page=True)
        ad.get_by_role('tab', name='Queue').click(); time.sleep(1.5); ad.screenshot(path='/tmp/queue.png')
        check('no page errors', errs == [], errs); b.close()
finally: srv.terminate()
raise SystemExit(1 if fails else 0)
