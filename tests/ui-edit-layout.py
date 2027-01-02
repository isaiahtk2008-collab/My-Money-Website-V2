# Run with: python3 tests/ui-edit-layout.py   (needs: pip install playwright && playwright install chromium)
# Drives the real page in Chromium (never touches Google). Proves the pencil "edit layout" mode: locked by default, the pencil
# unlocks it, boxes can be dragged to a new place and resized (width in 12 columns, height), stray clicks do nothing while
# editing, Done locks it again, the layout survives a reload, Reset puts the page back, corrupt saved data falls back to the
# default, every screen still loads, phones are untouched, and there are no page errors.
import json, pathlib, sys
from playwright.sync_api import sync_playwright

PAGE = pathlib.Path(__file__).resolve().parent.parent / 'index.html'
SHOTS = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path('/tmp')
KEY = 'mm.lay.v1'
VIEWS = ['home', 'spending', 'reselling', 'inventory', 'investing', 'trading', 'data', 'owed']
fails, passed = [], 0

def check(name, cond, extra=''):
    global passed
    if cond: passed += 1; print('ok -', name)
    else: fails.append(name); print('FAIL -', name, extra)

def open_page(p, w, h, init=None):
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': w, 'height': h}, color_scheme='dark')
    page = ctx.new_page(); errors = []
    page.on('pageerror', lambda e: errors.append(str(e)) if 'tailwind is not defined' not in str(e) else None)
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text and 'tailwind is not defined' not in m.text else None)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
    page.add_init_script("try{sessionStorage.setItem('user_authenticated','true');sessionStorage.setItem('mm.auth.method','local')}catch(e){}")
    page.add_init_script("window.Chart=function(){return{destroy(){},update(){},resize(){}}};window.Chart.register=function(){};window.Chart.defaults={font:{},plugins:{legend:{labels:{}}}};")
    if init: page.add_init_script(init)
    page.goto(PAGE.as_uri() + '?demo=1')
    page.wait_for_function("typeof store!=='undefined' && store.D && store.D.expenses.length>3")
    page.wait_for_timeout(150)
    return b, ctx, page, errors

def saved(page): return page.evaluate(f"localStorage.getItem('{KEY}')")
def box(page, sel):
    r = page.locator(sel).first.bounding_box(); return r
def vis(page, sel):
    page.locator(sel).first.scroll_into_view_if_needed(); page.wait_for_timeout(60); return box(page, sel)
def center(r): return r['x'] + r['width'] / 2, r['y'] + r['height'] / 2
def pencil(page):
    # the pencil lives in the More menu until editing starts, then sits in the bar
    if not page.is_visible('#tools [data-act="layoutedit"]'):
        page.click('.mm-more'); page.click('.mm-menu >> text=Edit layout')
    else: page.click('#tools [data-act="layoutedit"]')
    page.wait_for_timeout(120)
def editing(page): return page.evaluate("document.body.classList.contains('bx-edit')")
def drag(page, x0, y0, x1, y1, steps=14):
    page.mouse.move(x0, y0); page.mouse.down()
    for i in range(1, steps + 1): page.mouse.move(x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps); page.wait_for_timeout(8)
    page.mouse.up(); page.wait_for_timeout(120)

with sync_playwright() as p:
    b, ctx, page, errors = open_page(p, 1300, 1700)
    # ---- locked by default ----
    check('pencil button is in the top bar', page.locator('#tools [data-act="layoutedit"]').count() == 1)
    check('starts locked: no edit mode, no handles', not editing(page) and page.locator('.bx-ui').count() == 0)
    check('nothing saved and no layout attributes by default', saved(page) is None and page.locator('[data-bx-ord],[data-bx-grid],.bx-i').count() == 0)
    base = {s: box(page, s) for s in ['section.mm3-ins', 'section.mm3-recent', '.mm3-kpis']}
    # ---- unlock ----
    pencil(page)
    check('pencil unlocks edit mode', editing(page))
    check('the pencil shows it is on', page.get_attribute('[data-act="layoutedit"]', 'aria-pressed') == 'true')
    check('every box gets a move grip and a resize corner', page.locator('.bx-grip').count() >= 6 and page.locator('.bx-grip').count() == page.locator('.bx-size').count(), page.locator('.bx-grip').count())
    check('the Done / Reset bar is shown', page.locator('#bxBar').is_visible())
    page.mouse.click(*center(box(page, '.mm3-kpis .card.kpi'))); page.wait_for_timeout(150)
    check('clicking a box while editing does not open it', page.evaluate('S.view') == 'home' and page.locator('#overlay *').count() == 0)
    page.screenshot(path=str(SHOTS / 'layout-editing.png'))
    # ---- drag a box to a new place (Recent activity, to the front of its row) ----
    age0, rec0 = box(page, 'section.mm-age'), box(page, 'section.mm3-recent')
    check('Recent activity starts to the right of stock age', rec0['x'] > age0['x'])
    gx, gy = center(vis(page, 'section.mm3-recent>.bx-grip'))
    a = vis(page, 'section.mm-age')
    drag(page, gx, gy, a['x'] + 20, a['y'] + 40)
    age1, rec1 = box(page, 'section.mm-age'), box(page, 'section.mm3-recent')
    check('dragging moves Recent activity ahead of stock age', rec1['x'] < age1['x'], (rec1['x'], age1['x']))
    s = json.loads(saved(page) or '{}')
    o = s.get('home', {}).get('g:mm-low:1', {}).get('o', [])
    check('the new order is saved on this device', 'c-recent-activity' in o and o.index('c-recent-activity') < o.index('c-how-old-is-your-stock'), s)
    check('a drag does not open anything or change the page', page.evaluate('S.view') == 'home')
    # ---- resize (stock age: its corner is clear of the floating + button) ----
    ix, iy = center(vis(page, 'section.mm-age>.bx-size'))
    r0 = box(page, 'section.mm-age')
    drag(page, ix, iy, ix + r0['width'] * 0.5, iy + 320)
    r1 = box(page, 'section.mm-age')
    check('dragging the corner makes the box wider', r1['width'] > r0['width'] * 1.3, (r0['width'], r1['width']))
    check('dragging the corner down makes it taller', r1['height'] > r0['height'] + 30, (r0['height'], r1['height']))
    s = json.loads(saved(page))['home']['g:mm-low:1']
    check('width and height are saved', s['w'].get('c-how-old-is-your-stock', 0) >= 5 and s['h'].get('c-how-old-is-your-stock', 0) > 40, s)
    # keyboard: arrows on the corner resize a box
    page.focus('section.mm-age>.bx-size'); page.evaluate('window.scrollTo(0,0)'); w_before = box(page, 'section.mm-age')['width']
    page.keyboard.press('ArrowRight'); page.wait_for_timeout(80)
    check('arrow key on the corner makes the box one column wider', box(page, 'section.mm-age')['width'] > w_before + 20)
    page.screenshot(path=str(SHOTS / 'layout-after-edit.png'))
    # ---- done locks it, layout stays ----
    wide = box(page, 'section.mm-age')['width']
    page.click('[data-bx-do="done"]'); page.wait_for_timeout(120)
    check('Done locks it again: no handles, no edit mode', not editing(page) and page.locator('.bx-ui').count() == 0 and not page.locator('#bxBar').count())
    check('the layout stays after Done', abs(box(page, 'section.mm-age')['width'] - wide) < 3)
    s_locked = saved(page)
    r = box(page, 'section.mm-age')
    drag(page, *center(r), center(r)[0] - 250, center(r)[1] + 120)
    check('nothing moves or saves while locked', saved(page) == s_locked)
    page.keyboard.press('Escape'); page.evaluate("go('home')"); page.wait_for_timeout(200)
    # ---- survives a reload ----
    keep = saved(page); b.close()
    b, ctx, page, errors = open_page(p, 1300, 1700, init=f"try{{if(!localStorage.getItem('{KEY}'))localStorage.setItem('{KEY}',{json.dumps(keep)})}}catch(e){{}}")
    check('the layout survives a reload', box(page, 'section.mm-age')['width'] > box(page, 'section.mm3-recent')['width'] * 1.3)
    # ---- reset ----
    pencil(page)
    page.click('[data-bx-do="reset"]'); page.wait_for_timeout(100)
    check('Reset asks to be tapped twice', saved(page) is not None and 'Tap again' in page.inner_text('[data-bx-do="reset"]'))
    page.click('[data-bx-do="reset"]'); page.wait_for_timeout(200)
    check('second tap puts the page back to the original layout', box(page, 'section.mm-age')['x'] < box(page, 'section.mm3-recent')['x'] and page.locator('[data-bx-ord],[data-bx-grid]').count() == 0)
    check('and clears the saved layout for this page', 'home' not in json.loads(saved(page) or '{}'))
    page.click('[data-bx-do="done"]')
    # ---- a column box: resize one KPI tile inside its row ----
    pencil(page)
    kp = '.mm3-kpis > .card.kpi:first-of-type'
    k0 = box(page, kp); kx, ky = center(vis(page, kp + ' >.bx-size'))
    drag(page, kx, ky, kx + k0['width'] * 0.6, ky)
    k1 = box(page, kp)
    check('releasing the drag does not open the tile', page.evaluate('S.view') == 'home' and page.locator('#overlay *').count() == 0)
    check('a tile inside a row can be made wider', k1['width'] > k0['width'] * 1.4, (k0['width'], k1['width']))
    check('its row-mates are still visible and on the same screen', page.locator('.mm3-kpis > .card.kpi').count() == 4 and all(page.locator('.mm3-kpis > .card.kpi').nth(i).is_visible() for i in range(4)))
    page.click('[data-bx-do="done"]')
    # ---- every screen loads, edit mode closes when you leave the screen ----
    for v in VIEWS:
        page.evaluate(f"go('{v}')"); page.wait_for_timeout(200)
        check(f'{v}: loads with the pencil, locked', not editing(page) and page.locator('[data-act="layoutedit"]').count() == 1)
        pencil(page); n = page.locator('.bx-grip').count()
        check(f'{v}: edit mode puts handles on its boxes ({n})', n >= 1)
        page.keyboard.press('Escape'); page.wait_for_timeout(100)
        check(f'{v}: Esc leaves edit mode', not editing(page) and page.locator('.bx-ui').count() == 0)
    pencil(page); page.evaluate("go('home')"); page.wait_for_timeout(200)
    check('switching screens leaves edit mode (so nothing moves by accident)', not editing(page))
    page.evaluate("localStorage.removeItem('mm.lay.v1')")
    check('no page errors (desktop)', not errors, errors)
    b.close()

    # ---- corrupt saved data falls back to the default ----
    for bad in ['{not json', '[]', '"x"', json.dumps({'home': {'root': {'o': [1, None, {'a': 1}], 'w': {'c-insights': 'wide', 'c-recent-activity': 99}, 'h': {'c-insights': -5}}}}), json.dumps({'home': 'x'})]:
        b, ctx, page, errors = open_page(p, 1300, 1700, init=f"try{{localStorage.setItem('{KEY}',{json.dumps(bad)})}}catch(e){{}}")
        ins, rec = box(page, 'section.mm3-ins'), box(page, 'section.mm3-recent')
        check(f'corrupt data {bad[:24]!r} does not break Home', ins['y'] < rec['y'] and ins['width'] > 300 and not errors, errors)
        pencil(page); check('and edit mode still works', editing(page) and page.locator('.bx-grip').count() >= 6); b.close()

    # ---- phone: the pencil is hidden and a saved layout is ignored ----
    lay = json.dumps({'home': {'root': {'o': ['c-recent-activity', 'c-insights'], 'w': {'c-insights': 6}, 'h': {}}}})
    b, ctx, page, errors = open_page(p, 390, 800, init=f"try{{localStorage.setItem('{KEY}',{json.dumps(lay)})}}catch(e){{}}")
    check('phone: no pencil button at all (the six phone tool buttons stay six)', page.locator('[data-act="layoutedit"]').count() == 0 and page.locator('#tools button').count() == 6, page.locator('#tools button').count())
    check('phone: a saved layout is not applied', page.locator('[data-bx-ord],[data-bx-grid],.bx-i').count() == 0)
    check('phone: no horizontal scroll', page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    check('no page errors (phone)', not errors, errors)
    b.close()

print(f'\n{passed} passed, {len(fails)} failed')
sys.exit(1 if fails else 0)
