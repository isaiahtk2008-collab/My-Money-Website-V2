# Run with: python3 tests/ui-motion.py   (needs: pip install playwright && playwright install chromium)
# Drives the real page in Chromium (never touches Google). Proves the Motion feature: the Motion drawer appears in Settings > Appearance,
# presets and options save on this device only, a tab change animates the new page (and a data refresh does not), dragging a box in the
# pencil layout editor glides the other boxes (one page move per frame) and still saves the layout, reduced motion turns animation off,
# corrupt saved data falls back to the defaults, and there are no page errors.
import json, pathlib, sys
from playwright.sync_api import sync_playwright

PAGE = pathlib.Path(__file__).resolve().parent.parent / 'index.html'
KEY = 'mm.motion'
fails, passed = [], 0

def check(name, cond, extra=''):
    global passed
    if cond: passed += 1; print('ok -', name)
    else: fails.append(name); print('FAIL -', name, extra)

def open_page(p, init=None, reduce=False):
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 1280, 'height': 900}, color_scheme='dark', reduced_motion='reduce' if reduce else 'no-preference')
    page = ctx.new_page(); errors = []
    page.on('pageerror', lambda e: errors.append(str(e)) if 'tailwind is not defined' not in str(e) else None)
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text and 'tailwind is not defined' not in m.text else None)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
    page.add_init_script("try{sessionStorage.setItem('user_authenticated','true');sessionStorage.setItem('mm.auth.method','local');localStorage.setItem('mm.setfold',JSON.stringify(['Appearance']))}catch(e){}")
    page.add_init_script("window.Chart=function(){return{destroy(){},update(){},resize(){}}};window.Chart.register=function(){};window.Chart.defaults={font:{},plugins:{legend:{labels:{}}}};")
    if init: page.add_init_script(init)
    page.goto(PAGE.as_uri() + '?demo=1')
    page.wait_for_function("typeof store!=='undefined' && store.D && store.D.expenses.length>3")
    page.wait_for_timeout(200)
    return b, page, errors

def anims(page):
    return page.evaluate("document.getAnimations().filter(a=>a.effect&&a.effect.target&&a.effect.target.parentElement&&(a.effect.target.parentElement.id==='view'||(a.effect.target.parentElement.classList&&a.effect.target.parentElement.classList.contains('grid')&&a.effect.target.closest('#view')))).length")

def open_appearance(page):
    page.evaluate("document.querySelector('[data-sec=\"open\"]').click()")
    page.wait_for_selector('#hfx-card', timeout=4000)
    page.wait_for_selector('#mmo-drawer', timeout=2000)

with sync_playwright() as p:
    b, page, errors = open_page(p)
    check('motion engine loaded with the safe defaults', page.evaluate("window.__mmMotion && __mmMotion.cfg.preset==='smooth' && document.documentElement.hasAttribute('data-mmo')"))
    # tab change animates, a plain re-render does not
    page.evaluate("go('spending')"); page.wait_for_timeout(30)
    check('a tab change animates the new page', anims(page) > 0, anims(page))
    page.wait_for_timeout(900)
    page.evaluate("render()"); page.wait_for_timeout(30)
    check('a refresh of the same page does not animate', anims(page) == 0, anims(page))
    page.evaluate("__mmMotion.usePreset('instant'); go('reselling')"); page.wait_for_timeout(30)
    check('Instant preset: no page animation', anims(page) == 0)
    page.evaluate("__mmMotion.usePreset('smooth')")
    # settings drawer
    open_appearance(page)
    check('Motion drawer is in Appearance', page.locator('#hfx-card #mmo-drawer').count() == 1)
    page.locator('#mmo-drawer summary').click(); page.wait_for_timeout(100)
    for sel in ['[data-mmo-set="preset:cinematic"]', '[data-mmo-set="page:blur"]', '[data-mmo-set="ease:bouncy"]', '[data-mmo-set="lift:pop"]', '[data-mmo-set="panel:scale"]', '[data-mmo-set="stagger:cascade"]']:
        page.locator(sel).first.scroll_into_view_if_needed(); page.locator(sel).first.click(); page.wait_for_timeout(40)
    cfg = json.loads(page.evaluate(f"localStorage.getItem('{KEY}')"))
    check('options save on this device', cfg['page'] == 'blur' and cfg['ease'] == 'bouncy' and cfg['lift'] == 'pop' and cfg['panel'] == 'scale' and cfg['stagger'] == 'cascade' and cfg['preset'] == 'custom', cfg)
    check('options apply to the page', page.evaluate("document.documentElement.getAttribute('data-mmo-lift')")=='pop' and page.evaluate("document.documentElement.getAttribute('data-mmo-panel')")=='scale')
    page.evaluate("var i=document.querySelector('#mmo-pageMs');i.value='700';i.dispatchEvent(new Event('input',{bubbles:true}))")
    check('speed slider saves', json.loads(page.evaluate(f"localStorage.getItem('{KEY}')"))['pageMs'] == 700)
    check('drawer stays after a re-render', (page.evaluate("render()") or True) and page.wait_for_selector('#mmo-drawer', timeout=2000) is not None)
    page.locator('[data-mmo-reset]').first.click(); page.wait_for_timeout(40)
    check('Reset motion restores defaults', json.loads(page.evaluate(f"localStorage.getItem('{KEY}')"))['preset'] == 'smooth')
    synced = page.evaluate("(function(){try{var m=JSON.parse(localStorage.getItem('mm.sync.m')||'{}');return Object.keys(m).indexOf('mm.motion')>=0}catch(e){return false}})()")
    check('motion settings are never queued for the sheet sync', not synced)
    check('no page errors (settings)', not errors, errors)
    b.close()

    # layout editor: glide + one move per frame + layout still saved
    b, page, errors = open_page(p)
    page.evaluate("go('home')"); page.wait_for_timeout(700)
    page.evaluate("document.querySelector('[data-act=\"layoutedit\"]').click()"); page.wait_for_timeout(150)
    grips = page.locator('.bx-grip')
    check('layout editor shows grips', grips.count() >= 3, grips.count())
    g0 = grips.nth(0).bounding_box(); g1 = grips.nth(1).bounding_box()
    # count how many pointermove events the page's own handler receives
    page.evaluate("window.__real=0;document.addEventListener('pointermove',function(e){if(e.isTrusted)window.__real++})")
    page.mouse.move(g0['x'] + 10, g0['y'] + 10); page.mouse.down()
    check('holding a box lifts it', page.evaluate("document.documentElement.classList.contains('mmo-dragging')"))
    page.mouse.move(g1['x'] + 40, g1['y'] + 300, steps=40)
    page.wait_for_timeout(30)
    gliding = page.evaluate("document.getAnimations().filter(a=>a.effect&&a.effect.target&&a.effect.target.classList&&a.effect.target.classList.contains('bx-ed')).length")
    page.mouse.up(); page.wait_for_timeout(600)
    check('boxes glide while dragging', gliding > 0, gliding)
    check('the page handler only sees coalesced moves, never the raw mouse samples', page.evaluate("window.__real") <= 1, page.evaluate("window.__real"))
    check('lift class cleared after dropping', not page.evaluate("document.documentElement.classList.contains('mmo-dragging')"))
    lay = page.evaluate("localStorage.getItem('mm.lay.v1')")
    check('layout still saved', bool(lay) and lay != '{}', lay)
    page.keyboard.press('Escape')
    check('no page errors (drag)', not errors, errors)
    b.close()

    # reduced motion
    b, page, errors = open_page(p, reduce=True)
    page.evaluate("go('spending')"); page.wait_for_timeout(30)
    check('reduce-motion device: no page animation', anims(page) == 0)
    check('no page errors (reduced motion)', not errors, errors)
    b.close()

    # corrupt saved data
    b, page, errors = open_page(p, init="try{localStorage.setItem('mm.motion','{not json')}catch(e){}")
    check('corrupt saved data falls back to defaults', page.evaluate("__mmMotion.cfg.preset==='smooth' && __mmMotion.cfg.pageMs===380"))
    b.close()
    b, page, errors = open_page(p, init="try{localStorage.setItem('mm.motion',JSON.stringify({page:'<script>',pageMs:99999,ease:'x',panel:7}))}catch(e){}")
    check('tampered values are clamped to safe ones', page.evaluate("__mmMotion.cfg.page==='rise' && __mmMotion.cfg.pageMs===1200 && __mmMotion.cfg.ease==='smooth' && __mmMotion.cfg.panel==='slide'"))
    b.close()

print(f'\n{passed} passed, {len(fails)} failed')
sys.exit(1 if fails else 0)
