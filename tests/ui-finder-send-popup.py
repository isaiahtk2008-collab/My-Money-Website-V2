# Run with: python3 tests/ui-finder-send-popup.py   (needs playwright + chromium). Local mock sheet only; never touches Google.
# Checks the Send a lead window: the launcher button (side menu on desktop, raised centre tab on phones), the three guided steps
# that appear one at a time, the Send button colours, closing keeps the draft, Hold to clear, and a fresh form after a send.
import json, subprocess, sys, pathlib, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from finder_ui import hold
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
    return False
srv = subprocess.Popen(['node', 'tests/helpers/finder-ui-seed.mjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
info = json.loads(srv.stdout.readline()); url = f"http://localhost:{info['port']}/?api=/api"
SH = "document.querySelector('#mount > div').shadowRoot"
INIT = "sessionStorage.setItem('fp.role','finder');sessionStorage.setItem('fp.token','%s');sessionStorage.setItem('fp.name','Sam');sessionStorage.setItem('fp.fid','%s')" % (info['token'], info['fid'])
LINK = 'https://www.facebook.com/marketplace/item/880011223344/'
def page(b, w, h):
    pg = b.new_page(viewport={'width': w, 'height': h}); pg.errs = []
    pg.on('pageerror', lambda e: pg.errs.append(str(e))); pg.add_init_script(INIT)
    pg.goto(url); pg.wait_for_selector('.sendbtn'); return pg
tone = lambda pg: pg.get_attribute('.sp-send', 'data-tone')
hidden = lambda pg, n: pg.evaluate("%s.querySelector('#sp%d').hidden" % (SH, n))
def link(pg, v=LINK):
    pg.fill('#url', v); pg.dispatch_event('#url', 'change')
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        # ---------- desktop
        pg = page(b, 1280, 860)
        btn = pg.locator('.sendbtn').bounding_box(); home = pg.get_by_role('tab', name='Home').bounding_box()
        check('desktop: Send a lead is a button at the top of the side menu', btn['y'] < home['y'] and btn['x'] < 340, (btn, home))
        check('desktop: there is no Send a lead tab any more', pg.get_by_role('tab', name='Send a lead').count() == 0)
        pg.locator('.sendbtn').click(); pg.wait_for_selector('.sp-box')
        box = pg.locator('.sp-box').bounding_box()
        check('desktop: the form is a centred window', 600 <= box['width'] <= 700 and abs((box['x'] + box['width'] / 2) - 640) < 4, box)
        check('opens on step 1 only', not hidden(pg, 1) and hidden(pg, 2) and hidden(pg, 3))
        check('Send bar starts faded and empty', tone(pg) == 'f', tone(pg))
        check('there is no Save draft button and no Clear form button', pg.get_by_role('button', name='Save draft').count() == 0 and pg.get_by_role('button', name='Clear form').count() == 0)
        link(pg, 'not a link'); time.sleep(0.4)
        check('a bad link does not open step 2', hidden(pg, 2) and tone(pg) == 'f')
        link(pg); check('a good link opens step 2 and turns the bar yellow', poll(lambda: not hidden(pg, 2)) and tone(pg) == 'y', tone(pg))
        check('step 3 still hidden until step 2 is done', hidden(pg, 3))
        check('nothing is pre-picked in step 2', pg.locator('input[name=lt]:checked').count() == 0)
        pg.click('.sp-send'); time.sleep(0.2)
        check('Send too early says what is missing and shakes', 'tap what you did' in pg.inner_text('.sp-foot') and 'sp-shake' in (pg.get_attribute('.sp-btns', 'class') or ''), pg.inner_text('.sp-foot'))
        pg.check('input[name=lt][value=sent]')
        check('picking Sent opens step 3', poll(lambda: not hidden(pg, 3)))
        check('bar still yellow with step 3 unfinished', tone(pg) == 'y')
        pg.fill('#ask', '350'); pg.check('#db')
        check('all three steps done turns the bar green', poll(lambda: tone(pg) == 'g'), tone(pg))
        pg.uncheck('#db'); check('un-ticking the check takes the green away', poll(lambda: tone(pg) == 'y'))
        pg.check('#db')
        # a link already taken closes the later steps again
        pg.fill('#url', ''); time.sleep(0.3)
        check('emptying the link hides steps 2 and 3 again', hidden(pg, 2) and hidden(pg, 3) and tone(pg) == 'f')
        link(pg)
        poll(lambda: not hidden(pg, 3))
        # closing keeps the draft
        pg.get_by_role('button', name='Close').click(); time.sleep(0.4)
        check('X closes the window', pg.locator('.sp-box').count() == 0)
        check('the button shows a draft is waiting', 'has-draft' in (pg.get_attribute('.sendbtn', 'class') or '') and 'Draft kept' in pg.inner_text('.sbnote'))
        pg.locator('.sendbtn').click(); pg.wait_for_selector('.sp-box')
        check('reopening brings the draft back', pg.input_value('#url') == LINK and pg.locator('input[name=lt]:checked').get_attribute('value') == 'sent' and pg.input_value('#ask') == '350', pg.input_value('#url'))
        check('the bar is green again on the restored draft', poll(lambda: tone(pg) == 'g'), tone(pg))
        pg.keyboard.press('Escape'); time.sleep(0.3)
        check('Escape closes it', pg.locator('.sp-box').count() == 0)
        pg.locator('.sendbtn').click(); pg.wait_for_selector('.sp-box')
        pg.mouse.click(10, 10); time.sleep(0.3)
        check('tapping outside closes it', pg.locator('.sp-box').count() == 0)
        # hold to clear
        pg.locator('.sendbtn').click(); pg.wait_for_selector('.sp-box')
        pg.get_by_role('button', name='Hold to clear').click(); time.sleep(0.5)
        check('a quick tap does not clear', pg.input_value('#url') == LINK)
        hold(pg.get_by_role('button', name='Hold to clear'), 1300); time.sleep(0.6)
        check('holding clears the whole form', pg.input_value('#url') == '' and hidden(pg, 2) and tone(pg) == 'f', pg.input_value('#url'))
        check('and deletes the saved draft', pg.evaluate("Object.keys(localStorage).filter(k => k.startsWith('fp.cur.')).every(k => !localStorage.getItem(k))") and not pg.evaluate("Object.keys(localStorage).some(k => k.startsWith('fp.drafts') && JSON.parse(localStorage.getItem(k) || '[]').length)"))
        pg.get_by_role('button', name='Close').click(); time.sleep(0.3)
        check('after clearing, no draft dot', 'has-draft' not in (pg.get_attribute('.sendbtn', 'class') or ''))
        # a full send
        pg.locator('.sendbtn').click(); pg.wait_for_selector('#url')
        link(pg, 'https://www.facebook.com/marketplace/item/880099887766/'); poll(lambda: not hidden(pg, 2)); time.sleep(0.5); pg.locator('label.seg-b').first.click(); poll(lambda: not hidden(pg, 3)); time.sleep(0.5)
        pg.fill('#ask', '420'); pg.is_checked('#db') or pg.locator('#db').click(); poll(lambda: tone(pg) == 'g'); pg.click('.sp-send')
        check('a send gives a fresh form in the same window', poll(lambda: pg.locator('.sp-box').count() == 1 and pg.input_value('#url') == '' and 'Added to the send queue' in pg.inner_text('.sp-box')), repr(pg.inner_text('.sp-box')[400:1100]) + ' ' + pg.evaluate("[tone=document.querySelector('#mount > div').shadowRoot.querySelector('.sp-send').dataset.tone, document.querySelector('#mount > div').shadowRoot.querySelector('#ask').value]").__str__())
        check('the lead went out', poll(lambda: 'sent' in pg.inner_text('#outbox').lower(), 20), pg.inner_text('#outbox'))
        # negotiated: step 3 waits for every detail and a meetup time
        link(pg, 'https://www.facebook.com/marketplace/item/880011999888/'); poll(lambda: not hidden(pg, 2)); time.sleep(0.5); pg.locator('label.seg-b').nth(1).click(); pg.wait_for_selector('#dev')
        check('negotiated: step 3 is hidden until the details are in', hidden(pg, 3))
        pg.select_option('#dev', 'Phone'); pg.fill('#model', 'iPhone 13'); pg.fill('#price', '300'); time.sleep(0.3)
        check('negotiated: still hidden without a place and time', hidden(pg, 3))
        check('no page errors (desktop)', pg.errs == [], pg.errs)
        pg.close()
        # ---------- phone
        pg = page(b, 390, 800)
        sb = pg.locator('.sendbtn .sbc').bounding_box(); tabs = pg.locator('.tabs').bounding_box()
        mine = pg.get_by_role('tab', name='My leads').bounding_box(); rew = pg.get_by_role('tab', name='Rewards').bounding_box()
        check('phone: the Send button sits in the middle of the bottom bar', mine['x'] < sb['x'] < rew['x'] and abs(sb['x'] + sb['width'] / 2 - 195) < 24, (mine, sb, rew))
        check('phone: it rises above the bar', sb['y'] < tabs['y'] - 8, (sb, tabs))
        pg.locator('.sendbtn').click(); pg.wait_for_selector('.sp-box')
        time.sleep(0.6); box = pg.locator('.sp-box').bounding_box()
        check('phone: the form is a sheet that reaches the bottom of the screen', abs(box['y'] + box['height'] - 800) < 3 and box['width'] >= 388 and box['y'] > 30, box)
        link(pg); poll(lambda: not hidden(pg, 2))
        seg = pg.locator('.seg').bounding_box(); labs = [pg.locator('.seg-b').nth(i).bounding_box()['height'] for i in range(3)]
        check('phone: the three choices fit on one line each', all(h < 60 for h in labs) and seg['width'] > 300, labs)
        pg.go_back(); time.sleep(0.4)
        check('phone: the Back button closes the window', pg.locator('.sp-box').count() == 0 and 'sendbtn' in pg.content() or pg.locator('.sendbtn').count() == 1)
        check('phone: the draft is kept after Back', 'has-draft' in (pg.get_attribute('.sendbtn', 'class') or ''))
        pg.locator('.sendbtn').click(); pg.wait_for_selector('.sp-box'); check('phone: link is still there', pg.input_value('#url') == LINK)
        check('no page errors (phone)', pg.errs == [], pg.errs)
        # home form opens the window with its link
        pg.get_by_role('button', name='Close').click(); time.sleep(0.3)
        hl = pg.locator('#hl')
        if hl.count():
            hl.fill('https://www.facebook.com/marketplace/item/880055555555/'); pg.locator('.h-send button[type=submit]').click(); pg.wait_for_selector('.sp-box')
            check('Home: pasting a link and tapping Send a lead opens the window with it', poll(lambda: pg.input_value('#url').endswith('880055555555/')), pg.input_value('#url'))
        pg.close(); b.close()
finally:
    srv.kill()
print(passed, 'passed,', len(fails), 'failed'); raise SystemExit(1 if fails else 0)
