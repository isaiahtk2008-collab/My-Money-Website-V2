# Run with: python3 tests/ui-finder-onboarding.py   (needs playwright + chromium). Local mock sheet only; never touches Google.
# Checks the new-scout path on a phone: invite link, one-screen sign-up with live checks, setup, the 8-lesson tour, practice lead,
# the ? button and Help guide, and that a signed-in scout can reopen the tour. No page errors.
import json, subprocess, pathlib, re, time, urllib.request
from playwright.sync_api import sync_playwright
import sys; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from finder_ui import open_help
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
info = json.loads(srv.stdout.readline()); base = f"http://localhost:{info['port']}"
def api(body):
    r = urllib.request.Request(base + '/api', json.dumps(body).encode(), {'Content-Type': 'text/plain'})
    return json.loads(urllib.request.urlopen(r).read())
def text(pg): return pg.evaluate("document.querySelector('#mount > div').shadowRoot.querySelector('#app').innerText")
def whole(pg): return pg.evaluate("document.querySelector('#mount > div').shadowRoot.textContent")
try:
    adm = api({'action': 'admin_login', 'password': 'preview-admin-pass'})['token']
    inv = api({'action': 'admin_add_finder', 'token': adm, 'name': 'Newbie'})
    other = api({'action': 'admin_add_finder', 'token': adm, 'name': 'Other'})
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 800}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(f"{base}/?api=/api&invite={inv['inviteCode']}")
        pg.wait_for_selector('#inv')
        check('invite link opens Sign up with the code filled in', pg.input_value('#inv') == inv['inviteCode'])
        check('the code is checked and the name shown', poll(lambda: 'Welcome, Newbie' in text(pg)), text(pg)[:300])
        check('sign-up is one screen (no Continue button, no step bar)', 'Continue' not in text(pg) and 'Step 1 of' not in text(pg))
        # a bad code is said so at once
        pg.fill('#inv', 'WRONGCODE9'); pg.locator('#inv').blur()
        check('a wrong code says so before submitting', poll(lambda: 'not right' in text(pg)), text(pg)[:300])
        pg.fill('#inv', inv['inviteCode']); pg.locator('#inv').blur()
        poll(lambda: 'Welcome, Newbie' in text(pg))
        pg.fill('#un', 'newbie1')
        check('a free username shows available', poll(lambda: 'newbie1 is available' in text(pg)), text(pg)[:400])
        # take a name with someone else, then try it
        api({'action': 'activate', 'inviteCode': other['inviteCode'], 'password': 'my-own-password-1', 'username': 'taken1', 'consent': True, 'consentText': 'ok'})
        pg.fill('#un', 'taken1')
        check('a taken username says so', poll(lambda: 'taken' in text(pg).lower() and 'taken1 is available' not in text(pg)), text(pg)[:400])
        pg.fill('#un', 'newbie1')
        # password: show/hide, short is refused
        check('password starts hidden', pg.get_attribute('#pw', 'type') == 'password')
        pg.get_by_role('button', name='Show').click(); check('Show reveals the password', pg.get_attribute('#pw', 'type') == 'text')
        pg.get_by_role('button', name='Hide').click()
        pg.fill('#pw', 'abc'); pg.get_by_role('button', name='Create account').click()
        check('a short password is refused with a reason', poll(lambda: 'at least 6' in text(pg)))
        pg.fill('#pw', 'my-own-password-1'); pg.get_by_role('button', name='Create account').click()
        check('the terms box must be ticked', poll(lambda: 'agree to the finder terms' in text(pg)))
        pg.check('#cons'); pg.get_by_role('button', name='Create account').click()
        check('setup screen follows, with optional extras', poll(lambda: 'Your account is ready' in text(pg)) and 'Profile photo (optional)' in text(pg) and 'Email for alerts (optional)' in text(pg), text(pg)[:300])
        check('setup shows Finder ID and username to keep', inv['finderId'] in text(pg) and 'newbie1' in text(pg))
        pg.get_by_role('button', name='Start the tour').click()
        check('tour opens at lesson 1 of 8', poll(lambda: 'Lesson 1 of 8' in text(pg)))
        for i in range(1, 9):
            check(f'lesson {i} shows', f'Lesson {i} of 8' in text(pg) and not re.search(r'\b(null|undefined|NaN)\b', text(pg)), text(pg)[:200])
            if i == 7: check('lesson 7 explains the $125 minimum', '$125' in text(pg), text(pg)[-400:])
            if i == 8: pg.get_by_role('button', name='Try a practice lead').click()
            else: pg.get_by_role('button', name='Next', exact=True).click()
            poll(lambda: True)
        check('practice lead screen', poll(lambda: 'Try a practice lead' in text(pg)))
        pg.get_by_role('button', name='Send practice lead').click()
        check('practice says nothing was really sent', poll(lambda: 'Nothing was really sent' in text(pg)))
        pg.get_by_role('button', name='Finish the tour').click()
        check('tour ends on Home', poll(lambda: 'Welcome back' in text(pg)), text(pg)[:200])
        time.sleep(0.5)
        check('Home no longer nags after all lessons are done', 'Feeling lost?' not in text(pg))
        # ? button
        open_help(pg)
        check('? opens help for this screen', poll(lambda: 'Open the full guide' in whole(pg)))
        pg.get_by_role('button', name='Open the full guide').click()
        check('guide lists lessons with Done ticks', poll(lambda: 'How it works' in text(pg) and text(pg).count('Done') >= 8), text(pg)[:500])
        check('guide has quick answers', 'Quick answers' in text(pg))
        pg.get_by_role('button', name=re.compile('^3\\. ')).click()
        check('a lesson can be reopened in any order', poll(lambda: 'Lesson 3 of 8' in text(pg)))
        pg.get_by_role('button', name='Leave the tour').click(); pg.get_by_role('button', name='Close').click()
        check('guide closes back to the site', poll(lambda: 'Welcome back' in text(pg)))
        # progress follows the account to a new session
        pg2 = b.new_page(viewport={'width': 390, 'height': 800}); pg2.on('pageerror', lambda e: errs.append(str(e)))
        pg2.goto(f"{base}/?api=/api"); pg2.wait_for_selector('#fid')
        pg2.fill('#fid', 'newbie1'); pg2.fill('#pw', 'my-own-password-1'); pg2.get_by_role('button', name='Sign in', exact=True).last.click()
        check('signing in elsewhere keeps the lessons done', poll(lambda: 'Welcome back' in text(pg2)))
        open_help(pg2); pg2.get_by_role('button', name='Open the full guide').click()
        check('ticks are still there on the other device', poll(lambda: text(pg2).count('Done') >= 8), text(pg2)[:300])
        # a finder who skipped sees the card, can hide it
        n2 = api({'action': 'admin_add_finder', 'token': adm, 'name': 'Skipper'})
        pg3 = b.new_page(viewport={'width': 1100, 'height': 800}); pg3.on('pageerror', lambda e: errs.append(str(e)))
        pg3.goto(f"{base}/?api=/api&invite={n2['inviteCode']}"); pg3.wait_for_selector('#pw')
        pg3.fill('#un', 'skipper1'); pg3.fill('#pw', 'my-own-password-1'); pg3.check('#cons'); pg3.get_by_role('button', name='Create account').click()
        pg3.get_by_role('button', name='Skip for now').click()
        check('skipping the tour shows the Feeling lost card on Home (desktop width too)', poll(lambda: 'Feeling lost?' in text(pg3)), text(pg3)[:300])
        pg3.get_by_role('button', name='Hide this card').click()
        check('Hide this card removes it', poll(lambda: 'Feeling lost?' not in text(pg3)))
        pg3.reload(); pg3.wait_for_selector('#app'); time.sleep(1.2)
        check('hidden stays hidden after a reload', 'Feeling lost?' not in text(pg3))
        check('? still brings the guide back', pg3.get_by_role('button', name='Help').count() == 1)
        check('no page errors', not errs, errs)
        b.close()
finally:
    srv.terminate()
print(f'{passed} passed, {len(fails)} failed'); raise SystemExit(1 if fails else 0)
