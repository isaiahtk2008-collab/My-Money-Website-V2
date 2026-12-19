# Run with: python3 tests/ui-button-feel.py   (needs: pip install playwright && playwright install chromium)
# Proves the dashboard's button feel: settings checkboxes are squash switches that still flip the real checkbox,
# hold-to-confirm needs a real hold (a tap only says "Press and hold"), Cancel/Esc resolve false, and copy buttons flash "Copied".
import json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from hold import hold
from playwright.sync_api import sync_playwright

PAGE = pathlib.Path(__file__).resolve().parent.parent / 'index.html'
fails, passed = [], 0
def check(name, cond, extra=''):
    global passed
    if cond: passed += 1; print('ok -', name)
    else: fails.append(name); print('FAIL -', name, extra)

with sync_playwright() as p:
    b = p.chromium.launch()
    for label, vp in (('desktop', {'width': 1100, 'height': 800}), ('phone', {'width': 390, 'height': 800})):
        page = b.new_context(viewport=vp).new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)) if 'tailwind is not defined' not in str(e) else None)
        page.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
        page.add_init_script("try{sessionStorage.setItem('user_authenticated','true');sessionStorage.setItem('mm.auth.method','local')}catch(e){}")
        page.add_init_script("window.Chart=function(){return{destroy(){},update(){},resize(){}}};window.Chart.register=function(){};window.Chart.defaults={font:{},plugins:{legend:{labels:{}}}};")
        page.goto(PAGE.as_uri() + '?demo=1')
        page.wait_for_function("typeof store!=='undefined' && store.D && store.D.expenses.length>3")

        # settings switches
        page.evaluate("document.querySelector('[data-sec=open]').click()"); page.wait_for_selector('.m3-scope'); page.locator('.mm-sc-tool-btn', has_text='Expand all').click(); page.wait_for_selector('#notif-on')
        sw = page.locator('input.sw[type=checkbox]')
        check(f'{label}: settings toggles are squash switches', sw.count() >= 3 and sw.first.get_attribute('role') == 'switch')
        box = page.locator('#notif-on').bounding_box()
        check(f'{label}: switch is a real 44x26 pill', abs(box['width'] - 44) < 1 and abs(box['height'] - 26) < 1, str(box))
        before = page.locator('#notif-on').is_checked()
        page.locator('#notif-on').click()
        check(f'{label}: clicking the switch flips the real checkbox', page.locator('#notif-on').is_checked() != before)
        page.locator('#notif-on').scroll_into_view_if_needed()
        page.screenshot(path=f'/tmp/shots/dash-{label}-switch.png')
        page.keyboard.press('Escape')
        page.evaluate("document.querySelectorAll('#overlay [data-act=close]').forEach(x=>x.click())")

        # hold-to-confirm dialog
        page.evaluate("(()=>{window.__r=null;mmHoldConfirm('Test remove?','Body text.','Remove').then(v=>{window.__r=v})})()")
        page.wait_for_selector('.mmh-box')
        page.click('.mmh-box [data-mmh=yes]'); page.wait_for_timeout(200)
        check(f'{label}: a quick tap does not confirm, it says Press and hold', page.evaluate('window.__r') is None and 'Press and hold' in page.inner_text('.mmh-box [data-mmh=yes]'))
        page.wait_for_timeout(1700)
        yes = page.locator('.mmh-box [data-mmh=yes]'); yb = yes.bounding_box()
        page.mouse.move(yb['x'] + yb['width'] / 2, yb['y'] + yb['height'] / 2); page.mouse.down(); page.wait_for_timeout(450)
        page.screenshot(path=f'/tmp/shots/dash-{label}-hold.png')
        h = float(page.evaluate("getComputedStyle(document.querySelector('.mmh-box [data-mmh=yes]')).getPropertyValue('--h')") or 0)
        check(f'{label}: the fill grows while holding', 0.2 < h < 0.9, str(h))
        page.mouse.move(5, 5); page.mouse.up(); page.wait_for_timeout(400)
        check(f'{label}: letting go early does not confirm', page.evaluate('window.__r') is None)
        hold(page, '.mmh-box [data-mmh=yes]')
        page.wait_for_function('window.__r===true')
        check(f'{label}: a full hold confirms and closes', page.locator('.mmh-box').count() == 0)
        page.evaluate("(()=>{window.__r=null;mmHoldConfirm('T','B','Go').then(v=>{window.__r=v})})()"); page.wait_for_selector('.mmh-box')
        page.keyboard.press('Escape'); page.wait_for_function('window.__r===false')
        check(f'{label}: Escape cancels', True)
        page.evaluate("(()=>{window.__r=null;mmHoldConfirm('T','B','Go').then(v=>{window.__r=v})})()"); page.wait_for_selector('.mmh-box')
        page.click('.mmh-box [data-mmh=no]'); page.wait_for_function('window.__r===false')
        check(f'{label}: Cancel returns false', True)
        # keyboard hold
        page.evaluate("(()=>{window.__r=null;mmHoldConfirm('T','B','Go').then(v=>{window.__r=v})})()"); page.wait_for_selector('.mmh-box')
        page.locator('.mmh-box [data-mmh=yes]').focus(); page.keyboard.down('Space'); page.wait_for_timeout(1300); page.keyboard.up('Space')
        page.wait_for_function('window.__r===true')
        check(f'{label}: holding Space confirms too', True)

        # copy flash
        page.evaluate("document.body.insertAdjacentHTML('beforeend','<button id=cpt class=\"btn sec\" onclick=\"copyText(\\'x\\',\\'Copied\\')\">Copy title</button>')")
        page.click('#cpt'); page.wait_for_timeout(250)
        check(f'{label}: copy button flashes Copied', page.inner_text('#cpt') == 'Copied' and 'copied' in page.get_attribute('#cpt', 'class'))
        page.wait_for_timeout(1700)
        check(f'{label}: and goes back to its label', page.inner_text('#cpt') == 'Copy title')

        # pill glide on the date-range chips
        page.evaluate("document.querySelector('#overlay [data-act=close]')&&document.querySelector('#overlay [data-act=close]').click()")
        page.wait_for_selector('#rangebar [data-v="30d"]')
        page.click('#rangebar [data-v="30d"]'); page.wait_for_timeout(140)
        check(f'{label}: a glide pill slides under the chips', page.locator('#rangebar .mm-glide').count() == 1 and page.locator('#rangebar .chips.gliding').count() == 1)
        page.screenshot(path=f'/tmp/shots/dash-{label}-glide.png', clip={'x': 0, 'y': 0, 'width': vp['width'], 'height': 200})
        page.wait_for_timeout(700)
        check(f'{label}: glide cleans up and the chip is selected', page.locator('#rangebar .mm-glide').count() == 0 and page.get_attribute('#rangebar [data-v="30d"]', 'aria-pressed') == 'true')

        # search expands from its button
        page.evaluate("document.querySelector('[data-act=palette]').click()")
        page.wait_for_selector('.palbox')
        check(f'{label}: search box animates open from the button', page.evaluate("document.querySelector('.palbox').getAnimations().length>0"))
        page.keyboard.press('Escape'); page.wait_for_timeout(400)

        # Refresh shows progress then a result
        page.evaluate("mmBusy('[data-act=refresh]',true)")
        check(f'{label}: Refresh spins while busy', page.evaluate("document.querySelector('[data-act=refresh]').classList.contains('mm-busy')"))
        page.evaluate("mmBusy('[data-act=refresh]',false)")
        page.evaluate("document.querySelector('[data-act=refresh]').click()")
        try:
            page.wait_for_function("document.querySelector('[data-act=refresh].mm-ok,[data-act=refresh].mm-err')", timeout=8000); got = True
        except Exception: got = False
        check(f'{label}: Refresh ends with a done or failed flash', got)
        page.wait_for_timeout(1400)

        # Save button progress, then shake on error
        page.evaluate("""(()=>{const o=document.getElementById('overlay');o.insertAdjacentHTML('beforeend','<form id=tf><p id=ed-msg hidden></p><button type=submit class=btn>Save changes</button></form>');
          document.getElementById('tf').addEventListener('submit',e=>e.preventDefault())})()""")
        page.evaluate("document.querySelector('#tf button').click()")
        check(f'{label}: Save shows progress while working', page.evaluate("document.querySelector('#tf button').classList.contains('mm-prog')"))
        page.evaluate("(()=>{const m=document.getElementById('ed-msg');m.textContent='Nope';m.hidden=false})()"); page.wait_for_timeout(120)
        check(f'{label}: an error stops progress and shakes the button', page.evaluate("(()=>{const c=document.querySelector('#tf button').classList;return !c.contains('mm-prog')&&c.contains('mm-shake')})()"))
        page.evaluate("document.getElementById('tf').remove()")
        check(f'{label}: no page errors', not errors, str(errors[:2]))
    b.close()
print(f'\n{passed} passed, {len(fails)} failed')
sys.exit(1 if fails else 0)
