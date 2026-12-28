# Run with: python3 tests/ui-header-pill.py        (needs: pip install playwright && playwright install chromium)
# Desktop header pill: every function still reachable, names slide out on hover, sheet dot stands alone,
# Menu panel works by mouse and keyboard, search opens over the search field, phones unchanged. Never touches Google.
import os, pathlib, sys
from playwright.sync_api import sync_playwright
PAGE = pathlib.Path(__file__).resolve().parent.parent / 'index.html'
SHOTS = os.environ.get('SHOTS')
fails = []
def check(name, cond, extra=''):
    print(('ok - ' if cond else 'FAIL - ') + name, '' if cond else extra)
    if not cond: fails.append(name)
INIT_AUTH = "try{sessionStorage.setItem('user_authenticated','true');sessionStorage.setItem('mm.auth.method','local')}catch(e){}"
INIT_CHART = "window.Chart=function(){return{destroy(){},update(){},resize(){}}};window.Chart.register=function(){};window.Chart.defaults={font:{},plugins:{legend:{labels:{}}}};"
READY = "typeof store!=='undefined' && store.D && store.D.expenses.length>3"
def box(p, s): return p.locator(s).bounding_box()
def shot(p, n):
    if SHOTS: p.screenshot(path=f'{SHOTS}/{n}.png')

with sync_playwright() as pw:
    b = pw.chromium.launch()
    for w in (1440, 1000, 760, 390):
        p = b.new_context(viewport={'width': w, 'height': 800}).new_page()
        errs = []
        p.on('pageerror', lambda e: errs.append(str(e)) if 'tailwind' not in str(e) else None)
        p.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
        p.add_init_script(INIT_AUTH); p.add_init_script(INIT_CHART)
        p.goto(PAGE.as_uri() + '?demo=1'); p.wait_for_function(READY); p.wait_for_timeout(1500)
        check(f'{w}: no sideways scroll', p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
        shot(p, f'w{w}')
        if w < 701:
            check('phone: six tool buttons, no Menu button, no slide-out names', p.locator('#tools button').count() == 6 and p.locator('.mm-more,.mm-lb').count() == 0)
            check('phone: no page errors', not errs, errs); continue
        pill, dot, ttl = box(p, '#tools'), box(p, '#syncpill'), box(p, '#ttl')
        check(f'{w}: dot stands beside the pill', dot['x'] >= pill['x'] + pill['width'] + 8 and abs((dot['y'] + dot['height'] / 2) - (pill['y'] + pill['height'] / 2)) < 2, (pill, dot))
        check(f'{w}: title sits under the pill', ttl['y'] >= pill['y'] + pill['height'], (pill, ttl))
        for act in ('privacy', 'refresh'):
            s = f'#tools [data-act={act}]'
            small = box(p, s)['width']; p.hover(s); p.wait_for_timeout(800); big = box(p, s)['width']
            check(f'{w}: {act} is small until hovered', small <= 46 and big > small + 30, (small, big))
        shot(p, f'w{w}-hover')
        small = box(p, '#syncpill')['width']; p.hover('#syncpill'); p.wait_for_timeout(800)
        check(f'{w}: sheet status name slides out', box(p, '#syncpill')['width'] > small + 40)
        p.mouse.move(5, 700); p.wait_for_timeout(800)
        check(f'{w}: dot blinks', p.evaluate("getComputedStyle(document.querySelector('#syncpill .dot')).animationName") == 'mmDot')
        p.click('#tools [data-act=palette]'); p.wait_for_timeout(1000)
        pal = box(p, '.overlay.pal .palbox')
        check(f'{w}: search opens in the middle of the screen', abs(pal['x'] + pal['width'] / 2 - w / 2) < 3 and abs(pal['y'] + pal['height'] / 2 - 400) < 3, pal)
        p.keyboard.type('zzzz'); p.wait_for_timeout(400)
        check(f'{w}: search box stays put while typing', abs(box(p, '.overlay.pal .palbox')['y'] - pal['y']) < 2)
        shot(p, f'w{w}-search'); p.keyboard.press('Escape'); p.wait_for_timeout(400)
        p.click('.mm-more'); p.wait_for_timeout(600); shot(p, f'w{w}-menu')
        txt = p.inner_text('.mm-menu')
        for row in ('Log an entry', 'Check devices', 'Refresh', 'Google Sheet status', 'Hide amounts', 'Edit layout', 'Dark', 'Light', 'Auto', 'Keyboard shortcuts'):
            check(f'{w}: Menu has {row}', row in txt)
        p.keyboard.press('Shift+Tab'); check(f'{w}: Tab stays in the Menu', p.evaluate("!!document.activeElement.closest('.mm-menu')"))
        p.keyboard.press('Escape'); check(f'{w}: Escape closes Menu', p.locator('.mm-menu,.mm-veil').count() == 0)
        p.click('.mm-more'); p.click('.mm-menu >> text=Hide amounts'); p.wait_for_timeout(400)
        check(f'{w}: Hide amounts from Menu', p.evaluate("document.body.classList.contains('privacy')"))
        p.click('#tools [data-act=privacy]'); p.wait_for_timeout(400)
        check(f'{w}: eye button shows amounts again', not p.evaluate("document.body.classList.contains('privacy')"))
        p.click('.mm-more'); p.click('.mm-menu >> text=Log an entry'); p.wait_for_timeout(600)
        check(f'{w}: Log an entry opens the form list', p.locator('.lg-top >> text=Log an entry').count() == 1)
        p.keyboard.press('Escape'); p.wait_for_timeout(500)
        p.click('.mm-more'); p.click('.mm-menu >> text=Edit layout'); p.wait_for_timeout(500)
        check(f'{w}: a way out of layout editing is in the pill', p.is_visible('#tools [data-act=layoutedit]'))
        p.click('#tools [data-act=layoutedit]'); p.wait_for_timeout(500)
        p.click('.mm-more'); p.click('.mm-menu .mm-seg >> text=Light'); p.wait_for_timeout(500); shot(p, f'w{w}-light')
        check(f'{w}: theme switches', p.evaluate("document.documentElement.getAttribute('data-theme')") == 'light')
        p.click('#tools [data-act=refresh]'); p.wait_for_timeout(1200)
        check(f'{w}: button names survive refresh', p.locator('#tools [data-act=refresh]>.mm-lb').count() == 1 and p.locator('#tools [data-act=privacy]>.mm-lb').count() == 1)
        p.evaluate("""S.theme='dark';applyTheme();matchfixStatus=()=>({level:'issue',count:14,cls:' mf mf-issue',label:'Check matching: 14 devices need attention',title:'Check matching',badge:'<i class="ss-b ss-b-issue">14</i>'});render()""")
        p.mouse.move(5, 700); p.wait_for_timeout(900); shot(p, f'w{w}-check')
        small = box(p, '#tools [data-act=matchfix]')['width']; p.hover('#tools [data-act=matchfix]'); p.wait_for_timeout(800)
        check(f'{w}: flagged count is small, then says "to check"', small <= 50 and box(p, '#tools [data-act=matchfix]')['width'] > small + 40 and 'to check' in p.inner_text('#tools [data-act=matchfix]'), small)
        shot(p, f'w{w}-check-hover')
        p.click('#tools [data-act=matchfix]'); p.wait_for_timeout(600)
        check(f'{w}: flagged count opens the matching check', 'match' in p.inner_text('#overlay').lower())
        p.keyboard.press('Escape'); p.wait_for_timeout(500)
        check(f'{w}: no page errors', not errs, errs)
    b.close()
print('\nFAILED: ' + ', '.join(fails) if fails else '\nAll passed'); sys.exit(1 if fails else 0)
