# Run with: python3 tests/ui-nav-dock.py        (needs: pip install playwright && playwright install chromium)
# Proves the phone dock scales to any number of tabs: it scrolls sideways with 48px tap targets, an All tabs sheet lists every tab
# (including one added later), and the dock hides while scrolling down and returns on scroll up. Desktop keeps its side rail.
import pathlib
from playwright.sync_api import sync_playwright

PAGE = pathlib.Path(__file__).resolve().parent.parent / 'index.html'
fails, passed = [], 0
def check(name, cond, extra=''):
    global passed
    if cond: passed += 1; print('ok -', name)
    else: fails.append(name); print('FAIL -', name, extra)

RECORDER = """
window.Chart = function(el, cfg){ const i = {canvas: el, config: cfg, data: cfg.data, options: cfg.options, destroy(){}, resize(){}, update(){}, setDatasetVisibility(){}}; el.__inst = i; return i };
window.Chart.register = function(){}; window.Chart.getChart = function(id){ const el = typeof id === 'string' ? document.getElementById(id) : id; return el && el.__inst || null };
window.Chart.defaults = {font:{},plugins:{legend:{labels:{}}}};
"""
def boot(p, w, h=844):
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': w, 'height': h})
    page = ctx.new_page(); errs = []
    page.on('pageerror', lambda e: errs.append(str(e)) if 'tailwind is not defined' not in str(e) else None)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
    page.add_init_script("try{sessionStorage.setItem('user_authenticated','true');sessionStorage.setItem('mm.auth.method','local')}catch(e){}")
    page.add_init_script(RECORDER)
    page.goto(PAGE.as_uri() + '?demo=1')
    page.wait_for_function("typeof store!=='undefined' && store.D && store.D.expenses.length>3")
    page.wait_for_timeout(300)
    return b, page, errs

hidden = "document.documentElement.classList.contains('mm-navhide')"
with sync_playwright() as p:
    b, page, errs = boot(p, 390)
    r = page.evaluate("""(()=>{const rl=document.querySelector('#rail'),n=[...rl.querySelectorAll('button.nav')],a=rl.querySelector('.navall').getBoundingClientRect();
      return {w:Math.min(...n.map(x=>x.getBoundingClientRect().width)),sw:rl.scrollWidth,cw:rl.clientWidth,aw:a.width,ar:a.right,rr:rl.getBoundingClientRect().right}})()""")
    check('phone: every tab keeps a 48px tap target', r['w'] >= 47.5, str(r))
    check('phone: dock scrolls sideways instead of squishing', r['sw'] > r['cw'], str(r))
    check('phone: All tabs button stays pinned inside the pill', r['aw'] >= 47.5 and r['ar'] <= r['rr'] + 1, str(r))
    page.evaluate("go('spending')"); page.wait_for_timeout(250)
    page.mouse.wheel(0, 600); page.wait_for_timeout(450)
    check('phone: scrolling down hides the dock', page.evaluate(hidden))
    check('phone: hidden dock is not reachable (no tab stops)', page.evaluate("getComputedStyle(document.querySelector('#rail')).visibility") == 'hidden')
    check('phone: the show-bar handle appears', page.evaluate("getComputedStyle(document.querySelector('#navpeek')).display") != 'none')
    page.mouse.wheel(0, -150); page.wait_for_timeout(450)
    check('phone: scrolling up shows the dock again', not page.evaluate(hidden))
    page.mouse.wheel(0, 700); page.wait_for_timeout(450)
    page.click('#navpeek'); page.wait_for_timeout(450)
    check('phone: the handle shows the dock again', not page.evaluate(hidden))
    page.evaluate("scrollTo(0,0)"); page.wait_for_timeout(300)
    # a tab added later (simulated by appending one dock tab) appears in the sheet with no extra code
    n_dock = page.evaluate("document.querySelectorAll('#rail button.nav').length")
    page.evaluate("""(()=>{const s=document.querySelector('#rail button.nav').cloneNode(true);s.dataset.v='future';s.querySelector('span').textContent='Future';s.removeAttribute('aria-current');
      document.querySelector('#rail .navall').before(s)})()""")
    page.click('#rail .navall'); page.wait_for_timeout(300)
    check('sheet: opens as a dialog', page.evaluate("!!document.querySelector('#navsheet [role=dialog]')"))
    check('sheet: lists every tab in the dock, including a newly added one', page.evaluate("document.querySelectorAll('.ns-tile').length") == n_dock + 1)
    check('sheet: Escape closes it', (page.keyboard.press('Escape'), page.wait_for_timeout(150), page.evaluate("!document.getElementById('navsheet')"))[2])
    page.click('#rail .navall'); page.wait_for_timeout(250)
    page.click('.ns-tile[data-v="data"]'); page.wait_for_timeout(300)
    check('sheet: tapping a tile opens that page and closes the sheet', page.evaluate("S.view") == 'data' and page.evaluate("!document.getElementById('navsheet')"))
    check('no page errors', not errs, str(errs))
    b.close()

    b, page, errs = boot(p, 1280, 800)
    check('desktop: side rail keeps its logo and labels, no All tabs button', page.evaluate("getComputedStyle(document.querySelector('#rail .navall')).display") == 'none' and page.evaluate("getComputedStyle(document.querySelector('#rail .logo')).display") != 'none')
    page.evaluate("go('spending')"); page.mouse.wheel(0, 600); page.wait_for_timeout(300)
    check('desktop: the rail never hides on scroll', not page.evaluate(hidden))
    b.close()

print(f'\n{passed} passed, {len(fails)} failed')
raise SystemExit(1 if fails else 0)
