# Run with: python3 tests/ui-finder-manage.py   (needs playwright + chromium). Local mock sheet only.
# Admin Finders tab: filter chips, sort menu, and Delete (only on deactivated finders, never while a bought lead is unpaid).
import json, subprocess, pathlib, time
from playwright.sync_api import sync_playwright
import sys; sys.path.insert(0, str(__import__('pathlib').Path(__file__).resolve().parent / 'helpers'))
from finder_ui import hold
ROOT = pathlib.Path(__file__).resolve().parent.parent
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed-manage.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline()); url = f"http://localhost:{info['port']}/?api=/api"
SH = "document.querySelector('#mount > div').shadowRoot"; fails = []
def check(n, c, x=''):
    print(('ok - ' if c else 'FAIL - ') + n, '' if c else x)
    if not c: fails.append(n)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        ap = b.new_context(viewport={'width': 900, 'height': 1000}).new_page(); ap.on('pageerror', lambda e: errs.append(str(e)))
        ap.goto(url); ap.get_by_role('button', name='Admin sign in').click(); ap.fill('#pw', 'preview-admin-pass'); ap.get_by_role('button', name='Sign in', exact=True).click(); time.sleep(1.5)
        ap.get_by_role('tab', name='Finders').click(); time.sleep(1.2)
        names = lambda: ap.evaluate("Array.from(" + SH + ".querySelectorAll('#app .who b')).map(e=>e.textContent.split(' (')[0])")
        chip = lambda t: ap.evaluate(SH + ".querySelector('#app').innerText").count(t)
        press = lambda t: ap.evaluate("(t)=>{const b=Array.from(" + SH + ".querySelectorAll('.chip')).find(x=>x.textContent.startsWith(t)); b.click()}", t)
        check('all six finders listed oldest first', names() == ['Ana', 'Ben', 'Cara', 'Dev', 'Eli'][:5] or names() == ['Ana', 'Ben', 'Cara', 'Dev', 'Eli'], names())
        press('Active'); time.sleep(0.3); check('Active shows only active accounts', names() == ['Ana', 'Cara', 'Dev'], names())
        press('Logged in today'); time.sleep(0.3); check('Logged in today shows only Ana', names() == ['Ana'], names())
        press('Last 7 days'); time.sleep(0.3); check('Last 7 days includes Ana and Eli, not Dev (10 days ago)', names() == ['Ana', 'Eli'], names())
        press('Never logged in'); time.sleep(0.3); check('Never logged in', names() == ['Ben', 'Cara'], names())
        press('Invite not used'); time.sleep(0.3); check('Invite not used shows Cara', names() == ['Cara'], names())
        press('Has leads'); time.sleep(0.3); check('Has leads shows Eli', names() == ['Eli'], names())
        press('No leads'); time.sleep(0.3); check('No leads', names() == ['Ana', 'Ben', 'Cara', 'Dev'], names())
        press('All'); time.sleep(0.3)
        ap.evaluate("()=>{const s=" + SH + ".querySelector('select.qsort'); s.value='name'; s.dispatchEvent(new Event('change'))}"); time.sleep(0.3)
        check('Sort by name', names() == ['Ana', 'Ben', 'Cara', 'Dev', 'Eli'], names())
        ap.evaluate("()=>{const s=" + SH + ".querySelector('select.qsort'); s.value='added-new'; s.dispatchEvent(new Event('change'))}"); time.sleep(0.3)
        check('Newest added first', names() == ['Eli', 'Dev', 'Cara', 'Ben', 'Ana'], names())
        ap.evaluate("()=>{const s=" + SH + ".querySelector('select.qsort'); s.value='login'; s.dispatchEvent(new Event('change'))}"); time.sleep(0.3)
        check('Last login newest first (Ana today, Eli 3 days, Dev 10 days)', names()[:3] == ['Ana', 'Eli', 'Dev'], names())
        ap.reload(); time.sleep(2.5)
        try: ap.get_by_role('button', name='Admin sign in').click(timeout=1500); ap.fill('#pw', 'preview-admin-pass'); ap.get_by_role('button', name='Sign in', exact=True).click(); time.sleep(1.5)
        except Exception: pass
        try: ap.get_by_role('tab', name='Finders').click(timeout=3000); time.sleep(1.2)
        except Exception: pass
        check('chosen sort is remembered after a reload', names()[:3] == ['Ana', 'Eli', 'Dev'], names())
        # delete buttons
        btns = lambda: ap.evaluate("Array.from(" + SH + ".querySelectorAll('#app .card')).filter(c=>c.querySelector('.who')).map(c=>[c.querySelector('.who b').textContent.split(' (')[0], Array.from(c.querySelectorAll('button')).some(x=>x.textContent.startsWith('Delete')), c.innerText.includes('Cannot delete yet')])")
        time.sleep(0.5)
        state = {n: (d, blk) for n, d, blk in btns()}
        check('active finders have NO delete button', not state['Ana'][0] and not state['Cara'][0] and not state['Dev'][0], state)
        check('deactivated finder with no money owed has Delete', state['Ben'][0], state)
        check('deactivated finder with an unpaid bought lead cannot be deleted', not state['Eli'][0] and state['Eli'][1], state)
        ap.evaluate("()=>{const c=Array.from(" + SH + ".querySelectorAll('#app .card')).find(c=>c.querySelector('.who b')&&c.querySelector('.who b').textContent.startsWith('Ben')); Array.from(c.querySelectorAll('button')).find(x=>x.textContent==='Delete').click()}"); time.sleep(0.3)
        txt = ap.evaluate(SH + ".querySelector('#app').innerText"); check('a quick tap does not delete, it says to hold', 'Press and hold' in txt and 'Ben (' in txt)
        hold(ap.locator('#mount > div').locator('css=.card', has=ap.locator('css=.who b', has_text='Ben')).get_by_role('button', name='Delete')); time.sleep(1.5)
        txt = ap.evaluate(SH + ".querySelector('#app').innerText")
        check('holding Delete deletes Ben and confirms', 'Deleted Ben' in txt and 'Ben' not in names(), txt[:300])
        check('five becomes four finders', len(names()) == 4, names())
        check('no script errors', not errs, errs)
        ap.screenshot(path='/tmp/finders-manage.png')
        b.close()
finally:
    srv.terminate()
print('FAILED: ' + ', '.join(fails) if fails else 'all passed'); raise SystemExit(1 if fails else 0)
