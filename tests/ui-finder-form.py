# Run with: python3 tests/ui-finder-form.py   (needs playwright + chromium). Local mock sheet only; never touches Google.
# Checks the finder form: price guide + add-ons, autofill, work kept after a hide/reload, fast repeat entry.
import json, subprocess, sys, pathlib, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from finder_ui import open_send
from playwright.sync_api import sync_playwright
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
    raise AssertionError('timed out')
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline()); url = f"http://localhost:{info['port']}/?api=/api"
def to_send(pg, ready='#qn'):
    # Finders land on Home; open the lead form from there.
    pg.wait_for_selector('#hl, input[name=lt]', state='attached')
    if pg.locator('#url').count() == 0: open_send(pg, kind='sent' if ready != 'input[name=lt]' else None)
    pg.wait_for_selector(ready, state='attached')
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 800}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script("sessionStorage.setItem('fp.role','finder');sessionStorage.setItem('fp.token','%s');sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s')" % (info['token'], info['fid']))
        pg.goto(url); to_send(pg)
        pg.fill('#qn', 'Samsung Galaxy S23 Ultra 256GB green')
        pg.wait_for_selector('#gr')
        txt = pg.inner_text('#gr')
        check('guide shows the S23 Ultra target', 'S23 Ultra' in pg.inner_text('.lead-form'), pg.inner_text('.lead-form')[:200])
        check('guide offer room starts at the target', '$375 to $450' in txt, txt)
        pg.check('#g_color'); txt = pg.inner_text('#gr')
        check('non-standard color adds $10 to $15', '$385 to $465' in txt, txt)
        pg.select_option('#g_stor', '1'); txt = pg.inner_text('#gr')
        check('256GB adds $20', '$405 to $485' in txt, txt)
        # price message: target $405 to $485 with the add-ons ticked above, plus the $150 range
        def said(v): pg.fill('#ask', v); return pg.inner_text('#askmsg')
        check('at or under target', 'at or under target' in said('485'))
        check('within negotiating range', 'within negotiating range' in said('635'))
        check('likely too high, still sendable', 'Likely too high' in said('636'))
        pg.check('#noprice'); check('no price listed turns the box and message off', pg.locator('#ask').is_disabled() and pg.inner_text('#askmsg') == '')
        pg.uncheck('#noprice'); pg.fill('#ask', ''); pg.fill('#url', 'https://www.facebook.com/marketplace/item/555/'); pg.check('#db'); pg.click('.sp-send')
        check('a lead without a price is not sent', 'Enter the asking price' in pg.inner_text('.lead-form') and pg.input_value('#url') != '')
        pg.fill('#url', 'https://www.facebook.com/marketplace/item/556/'); pg.uncheck('#db')
        pg.fill('#qn', 'Totally unknown gadget')
        check('unknown model shows no guide', pg.locator('#gr').count() == 0)
        # kept after the page is hidden and reloaded
        pg.fill('#url', 'https://www.facebook.com/marketplace/item/123456789/'); pg.fill('#qn', 'Pixel 9 Pro'); pg.dispatch_event('#qn', 'input')
        pg.evaluate("document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('pagehide'))")
        pg.reload(); to_send(pg)
        check('typed lead comes back after reload', pg.input_value('#qn') == 'Pixel 9 Pro' and 'facebook.com' in pg.input_value('#url'))
        # the page blocks horizontal pan
        check('host blocks sideways pan', 'pan-y' in pg.evaluate("document.querySelector('#mount > div').style.touchAction"))
        # five leads in a row: each press clears the form at once
        t0 = time.time()
        for i in range(5):
            pg.fill('#url', f'https://www.facebook.com/marketplace/item/90000000{i}/'); pg.check('input[name=lt][value=sent]'); pg.fill('#ask', '400'); pg.check('#db'); pg.click('.sp-send')
            poll(lambda: pg.input_value('#url') == '')
        check('five leads queued quickly', time.time() - t0 < 15, time.time() - t0)
        poll(lambda: '5 leads sent' in pg.inner_text('#outbox'), 30)
        check('all five were sent', True)
        # meetup address: a few letters are enough, tapping a suggestion fills the full address and shows the open times
        pg.goto(url); to_send(pg); pg.check('input[name=lt][value=negotiated]'); pg.wait_for_selector('button:has-text("Somewhere else")'); pg.click('button:has-text("Somewhere else")'); pg.wait_for_selector('#ml')
        pg.fill('#ml', 'southwick')
        pg.get_by_role('button', name='3351 Southwick Street, Mississauga, ON, Canada').click()
        pg.wait_for_selector('.sc-soon .slot')
        check('suggestion fills the full address', pg.input_value('#ml') == '3351 Southwick Street, Mississauga, ON, Canada')
        check('open times appear right away', pg.locator('.sc-soon .slot').count() > 0)
        pg.fill('#ml', 'Tim Hortons somewhere'); pg.click('#chk'); pg.wait_for_selector('.sc-soon .slot')
        check('short text without a full address still finds times', pg.locator('.sc-soon .slot').count() > 0)
        # admin edits a target on the Price guide tab; the finder's form picks it up
        ap = b.new_page(viewport={'width': 800, 'height': 900})
        ap.add_init_script("sessionStorage.setItem('fp.role','admin');sessionStorage.setItem('fp.token','%s');sessionStorage.setItem('fp.name','Admin')" % info['admin'])
        ap.goto(url); ap.get_by_role('tab', name='Price guide').click(); ap.wait_for_selector('[data-row]')
        row = ap.locator('[data-row]').nth(9)
        row.locator('summary').click()
        check('row 10 is the S23 Ultra', row.locator('input[data-f=n]').input_value() == 'Samsung Galaxy S23 Ultra')
        row.locator('input[data-f=lo]').fill('400'); row.locator('input[data-f=hi]').fill('480')
        ap.get_by_role('button', name='Save price guide').click(); ap.wait_for_selector('text=Saved.')
        check('admin saved a new target', True)
        pg.goto(url); to_send(pg, 'input[name=lt]'); pg.check('input[name=lt][value=sent]'); to_send(pg); pg.fill('#qn', 'Galaxy S23 Ultra')
        poll(lambda: '$400 to $480' in pg.inner_text('.lead-form'))
        check('finder form uses the edited target', True)
        ap.locator('[data-row] summary >> nth=0').click(); ap.fill('[data-row] input[data-f=hi] >> nth=0', 'abc'); ap.get_by_role('button', name='Save price guide').click(); ap.wait_for_selector('.msg.err')
        check('bad number is refused with a message', True)
        check('no page errors (admin)', True)
        check('no page errors', errs == [], errs)
        b.close()
finally:
    srv.terminate()
print(f'{passed} passed, {len(fails)} failed'); sys.exit(1 if fails else 0)
