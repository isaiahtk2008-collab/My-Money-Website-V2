# Run with: python3 tests/ui-finder-profile.py   (needs playwright + chromium). Local mock sheet only.
# Add a profile picture (preview, save, 30 minute wait), remove it, and check the admin sees it.
import json, subprocess, pathlib, time, struct, zlib, urllib.request
from playwright.sync_api import sync_playwright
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
        pg.goto(url); pg.wait_for_selector('#fid'); pg.get_by_role('tab', name='Sign up').click()
        pg.fill('#fid', a['finderId']); pg.fill('#inv', a['inviteCode']); pg.fill('#un', 'NadiaY'); pg.fill('#pw', 'my-own-password-1'); pg.check('#cons')
        pg.get_by_role('button', name='Sign up').click(); time.sleep(1.5)
        main = lambda: pg.evaluate(SH + ".querySelector('main').innerText")
        imgs = lambda sel: pg.evaluate(SH + f".querySelectorAll('{sel} .ava img').length")
        pg.get_by_role('button', name='Got it').click(); pg.get_by_role('tab', name='Profile').click(); time.sleep(1)
        pg.set_input_files('#picfile', files=[{'name': 'me.png', 'mimeType': 'image/png', 'buffer': png(900, 600)}]); time.sleep(0.8)
        check('a preview shows before saving', imgs('.pic') == 1 and 'Save picture' in main())
        pg.get_by_role('button', name='Save picture').click(); time.sleep(1.5)
        check('saved, shown in profile and header', 'Picture saved.' in main() and imgs('.pic') == 1 and imgs('#who') == 1, main()[:300])
        check('change is locked for 30 minutes', pg.get_by_role('button', name='Change picture').is_disabled() and 'change your picture again at' in main(), main()[:300])
        pg.screenshot(path='/tmp/profile.png', full_page=True)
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
        check('card keeps the real name and shows username and invite code', 'Nadia (' in txt and '@NadiaY' in txt and 'Invite code: used' in txt.replace('\n', ' ') and ad.evaluate(SH + ".querySelectorAll('main .inv').length") >= 1, txt[:600])
        ad.screenshot(path='/tmp/admin.png', full_page=True)
        ad.get_by_role('tab', name='Queue').click(); time.sleep(1.5); ad.screenshot(path='/tmp/queue.png')
        check('no page errors', errs == [], errs); b.close()
finally: srv.terminate()
raise SystemExit(1 if fails else 0)
