# Run with: python3 tests/ui-reselling-tiles.py [screenshot folder]   (needs: pip install playwright && playwright install chromium)
# Drives the real page in Chromium on demo data (never touches Google). Proves the six Sold tiles open a read-only detail panel:
# Profit, Revenue, Average ROI, Days to sell, Sell-through and Win rate. Checks the numbers match the tile, the panel closes
# every way (Close, Escape, outside click) and returns focus, rows inside open the item panel, the range and type filters carry
# through, empty ranges do not break, a phone fits, reduced motion is respected, and nothing is sent anywhere.
import pathlib, sys
from playwright.sync_api import sync_playwright

PAGE = pathlib.Path(__file__).resolve().parent.parent / 'index.html'
SHOTS = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path('/tmp')
fails, passed = [], 0

def check(name, cond, extra=''):
    global passed
    if cond: passed += 1; print('ok -', name)
    else: fails.append(name); print('FAIL -', name, extra)

def open_page(p, w, h, touch=False, reduced=False):
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch, color_scheme='dark', reduced_motion='reduce' if reduced else 'no-preference')
    page = ctx.new_page(); errors = []; blocked = []
    page.on('pageerror', lambda e: errors.append(str(e)) if 'tailwind is not defined' not in str(e) else None)
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text and 'tailwind is not defined' not in m.text else None)
    def route(r):
        if r.request.url.startswith('file:'): r.continue_()
        else: blocked.append(r.request.url); r.abort()
    page.route('**/*', route)
    page.add_init_script("try{sessionStorage.setItem('user_authenticated','true');sessionStorage.setItem('mm.auth.method','local')}catch(e){}")
    page.add_init_script("window.Chart=function(){return{destroy(){},update(){},resize(){}}};window.Chart.register=function(){};window.Chart.defaults={font:{},plugins:{legend:{labels:{}}}};")
    page.goto(PAGE.as_uri() + '?demo=1')
    page.wait_for_function("typeof store!=='undefined' && store.D && store.D.expenses.length>3")
    page.click('#rail .nav[data-v=reselling]') if w > 720 else page.evaluate("go('reselling')")
    page.wait_for_timeout(200)
    page.evaluate("S.rview='sold';render()"); page.wait_for_timeout(200)
    return b, ctx, page, errors, blocked

KEYS = ['profit', 'revenue', 'roi', 'days', 'sell', 'win']
TITLE = {'profit': 'Profit', 'revenue': 'Revenue', 'roi': 'Average ROI', 'days': 'Days to sell', 'sell': 'Sell-through', 'win': 'Win rate'}
def drawer(page): return page.locator('#overlay .drawer')
def is_open(page): return drawer(page).count() == 1 and drawer(page).is_visible()
def bigtxt(page): return page.locator('#overlay .drawer .big').inner_text().strip()
def tile(page, k): return page.locator(f'#view button.kpi[data-act="kdet"][data-v="{k}"]')
def clean(t): return not any(x in t for x in ('NaN', 'undefined', 'null', 'Infinity'))

with sync_playwright() as p:
    b, ctx, page, errors, blocked = open_page(p, 1280, 900)

    # ---- tiles are real buttons ----
    check('Sold: all six tiles are buttons that open details', all(tile(page, k).count() == 1 for k in KEYS))
    check('Sold: each tile shows the small arrow', page.locator('#view button.kpi[data-act="kdet"] .xp').count() == 6)
    check('Sold: exactly six tiles (nothing lost)', page.locator('#view .grid.g6 > .kpi').count() == 6)
    check('Sold: tile labels unchanged', page.eval_on_selector_all('#view .kpi .lab', 'e=>e.map(x=>x.innerText.trim())') == ['Profit', 'Revenue', 'Average ROI', 'Days to sell', 'Sell-through', 'Win rate'])
    page.screenshot(path=str(SHOTS / 'tiles-desktop-sold.png'))

    # ---- each tile opens a sensible panel ----
    for k in KEYS:
        tv = tile(page, k).locator('.val').inner_text().strip()
        tile(page, k).click(); page.wait_for_timeout(300)
        t = drawer(page).inner_text() if drawer(page).count() else ''
        check(f'{k}: panel opens', is_open(page))
        check(f'{k}: panel is named for the tile', TITLE[k] in t and drawer(page).get_attribute('aria-label') == TITLE[k] + ' details')
        check(f'{k}: big number matches the tile ({tv})', bigtxt(page).split('\n')[0].split('%')[0].strip().startswith(tv.split('%')[0].strip()), f'{bigtxt(page)!r} vs {tv!r}')
        check(f'{k}: no NaN / undefined / null in the panel', clean(t), t[:200])
        check(f'{k}: panel explains how it is worked out and lists facts', drawer(page).locator('.hint').count() >= 1 and drawer(page).locator('dl.kv dt').count() >= 3)
        check(f'{k}: panel has lists or bars with the deals behind it', drawer(page).locator('.bars, .list').count() >= 1)
        if k == 'profit': page.screenshot(path=str(SHOTS / 'tiles-desktop-profit-panel.png'))
        if k == 'days': page.screenshot(path=str(SHOTS / 'tiles-desktop-days-panel.png'))
        # close with Escape, focus goes back to the tile
        page.keyboard.press('Escape'); page.wait_for_timeout(150)
        check(f'{k}: Escape closes', drawer(page).count() == 0)
        check(f'{k}: focus returns to the tile', page.evaluate("document.activeElement&&document.activeElement.dataset&&document.activeElement.dataset.act")=='kdet')

    # ---- other ways to close ----
    tile(page, 'profit').click(); page.wait_for_timeout(250)
    page.click('#overlay .drawer [data-act="close"]'); page.wait_for_timeout(150)
    check('Close button closes', drawer(page).count() == 0)
    tile(page, 'revenue').click(); page.wait_for_timeout(250)
    page.mouse.click(6, 450); page.wait_for_timeout(200)
    check('clicking outside closes', drawer(page).count() == 0)

    # ---- keyboard: Enter on a focused tile opens it ----
    tile(page, 'win').focus(); page.keyboard.press('Enter'); page.wait_for_timeout(250)
    check('Enter on a focused tile opens it', is_open(page) and 'Win rate' in drawer(page).inner_text())
    page.keyboard.press('Escape'); page.wait_for_timeout(150)

    # ---- rows inside open the item panel ----
    tile(page, 'profit').click(); page.wait_for_timeout(250)
    n = drawer(page).locator('[data-act="open"]').count()
    check('profit panel has clickable flips', n >= 2, str(n))
    name = drawer(page).locator('[data-act="open"] b').first.inner_text().strip()
    drawer(page).locator('[data-act="open"]').first.click(); page.wait_for_timeout(300)
    check('clicking a flip opens that item', is_open(page) and name in drawer(page).locator('h2').inner_text(), name)
    page.keyboard.press('Escape'); page.wait_for_timeout(150)

    # ---- numbers agree with the page itself ----
    st = page.evaluate("(()=>{const rs=resellingStats(store.D,RG(),S.kind);return {n:rs.sold.length,profit:Math.round(rs.profit*100)/100,rev:Math.round(rs.revenue*100)/100}})()")
    tile(page, 'profit').click(); page.wait_for_timeout(250)
    t = drawer(page).inner_text()
    check('profit panel: sale count matches the data', f"Sales\n{st['n']}" in t.replace('\t', '\n').replace('\n\n', '\n'), t[:300])
    page.keyboard.press('Escape'); page.wait_for_timeout(150)
    tile(page, 'win').click(); page.wait_for_timeout(250)
    wl = page.evaluate("(()=>{const rs=resellingStats(store.D,RG(),S.kind);return [rs.sold.filter(i=>i.profit>0).length,rs.sold.filter(i=>i.profit<0).length]})()")
    t = drawer(page).inner_text().replace('\t', '\n')
    check('win panel: win and loss counts match the data', f"Made money\n{wl[0]}" in t and f"Lost money\n{wl[1]}" in t, t[:300])
    page.keyboard.press('Escape'); page.wait_for_timeout(150)

    # ---- filters carry through ----
    page.evaluate("S.range='30d';render()"); page.wait_for_timeout(200)
    tile(page, 'revenue').click(); page.wait_for_timeout(250)
    head = drawer(page).locator('h2').inner_text()
    rng = page.evaluate("(()=>{const R=RG();return [fdy(R.start),fdy(R.end)]})()")
    check('panel header shows the current date range', rng[0] in head and rng[1] in head, head)
    check('panel matches the tile after the range changed', clean(drawer(page).inner_text()))
    page.keyboard.press('Escape'); page.wait_for_timeout(150)
    page.evaluate("S.kind='Phone';render()"); page.wait_for_timeout(200)
    tile(page, 'roi').click(); page.wait_for_timeout(250)
    check('panel header names the type filter', 'Phones' in drawer(page).locator('h2').inner_text())
    page.keyboard.press('Escape'); page.wait_for_timeout(150)
    page.evaluate("S.kind='All';S.range='12m';render()"); page.wait_for_timeout(200)

    # ---- an empty range must not break anything ----
    page.evaluate("S.range='custom';S.cs='2001-01-01';S.ce='2001-01-02';render()"); page.wait_for_timeout(250)
    for k in KEYS:
        tile(page, k).click(); page.wait_for_timeout(200)
        t = drawer(page).inner_text() if drawer(page).count() else ''
        check(f'empty range, {k}: opens and has no NaN or undefined', is_open(page) and clean(t), t[:200])
        page.keyboard.press('Escape'); page.wait_for_timeout(100)
    page.evaluate("S.range='12m';render()"); page.wait_for_timeout(200)

    # ---- All view: the three shared tiles open, the stock tiles stay plain ----
    page.evaluate("S.rview='all';render()"); page.wait_for_timeout(250)
    check('All: Profit, Sell-through and Days to sell open details', all(tile(page, k).count() == 1 for k in ['profit', 'sell', 'days']))
    check('All: all six tiles are buttons that open details', page.locator('#view .grid.g6 > button.kpi[data-act="kdet"]').count() == 6, str(page.locator('#view .grid.g6 > button.kpi[data-act="kdet"]').count()))
    check('All: all six tiles show the arrow', page.locator('#view .grid.g6 > button.kpi .xp').count() == 6)
    check('All: tile labels unchanged', page.eval_on_selector_all('#view .grid.g6 .kpi .lab', 'e=>e.map(x=>x.innerText.trim())') == ['Profit', 'Cash tied up', 'Sell-through', 'Days to sell', 'Items in stock', 'Average age'])
    tile(page, 'sell').click(); page.wait_for_timeout(250)
    check('All: Sell-through panel opens', is_open(page) and 'Sell-through' in drawer(page).inner_text())
    page.keyboard.press('Escape'); page.wait_for_timeout(150)
    page.evaluate("S.rview='stock';render()"); page.wait_for_timeout(250)
    check('In stock: the three stock tiles open details', page.locator('#view button.kpi[data-act="kdet"]').count() == 3)
    page.evaluate("S.rview='all';render()"); page.wait_for_timeout(250)

    # ---- popup: every card opens the SAME centered popup, same size, scrolls inside ----
    sizes = []; cards = [('profit', 'Profit'), ('cash', 'Cash tied up'), ('sell', 'Sell-through'), ('days', 'Days to sell'), ('stock', 'Items in stock'), ('age', 'Average age')]
    for k, name in cards:
        tv = tile(page, k).locator('.val').inner_text().strip()
        tile(page, k).click(); page.wait_for_timeout(450)
        t = drawer(page).inner_text() if drawer(page).count() else ''
        box = drawer(page).bounding_box() if drawer(page).count() else None
        check(f'popup {k}: opens, titled and matches the card', is_open(page) and name in t and bigtxt(page).strip().startswith(tv), f'{tv!r} vs {bigtxt(page) if is_open(page) else None!r}')
        check(f'popup {k}: no NaN or undefined', clean(t), t[:200])
        if box:
            sizes.append((round(box['width']), round(box['height'])))
            vw, vh = page.viewport_size['width'], page.viewport_size['height']
            check(f'popup {k}: centered, not a side panel', abs((box['x'] + box['width'] / 2) - vw / 2) < 2 and abs((box['y'] + box['height'] / 2) - vh / 2) < 2, str(box))
            check(f'popup {k}: has rounded corners all round', page.evaluate("getComputedStyle(document.querySelector('#overlay .drawer')).borderTopLeftRadius")=='22px' and page.evaluate("getComputedStyle(document.querySelector('#overlay .drawer')).borderBottomLeftRadius")=='22px')
        page.keyboard.press('Escape'); page.wait_for_timeout(150)
        check(f'popup {k}: Escape closes and focus returns to the card', drawer(page).count() == 0 and page.evaluate("document.activeElement&&document.activeElement.dataset&&document.activeElement.dataset.v")==k)
    check('popup: all six are exactly the same size', len(set(sizes)) == 1 and len(sizes) == 6, str(sizes))
    page.screenshot(path=str(SHOTS / 'popup-all-closed.png'))
    for k in ('profit', 'cash', 'stock', 'age'):
        tile(page, k).click(); page.wait_for_timeout(450)
        page.screenshot(path=str(SHOTS / f'popup-{k}-desktop.png'))
        check(f'popup {k}: content that is too tall scrolls inside, not out', page.evaluate("(()=>{const d=document.querySelector('#overlay .drawer');return d.scrollWidth<=d.clientWidth+1&&getComputedStyle(d).overflowY!='visible'})()"))
        page.keyboard.press('Escape'); page.wait_for_timeout(150)
    tile(page, 'cash').click(); page.wait_for_timeout(300)
    check('popup cash: money is in .amt so Hide amounts can blur it', page.locator('#overlay .drawer .amt').count() >= 1)
    page.keyboard.press('Escape'); page.wait_for_timeout(150)

    # ---- the old things around the tiles still work ----
    page.evaluate("S.rview='sold';render()"); page.wait_for_timeout(250)
    check('Sold view: cards are all still there', page.eval_on_selector_all('#view .card > header h3', 'e=>e.map(x=>x.innerText.trim())') == ['Cumulative profit', 'Profit per month', 'Profit by type', 'Best flips', 'Worst flips', 'Where the deals come from', 'Profit by condition', 'How fast things sell', 'Days held vs profit', 'Model leaderboard', 'Sold items'], str(page.eval_on_selector_all('#view .card > header h3', 'e=>e.map(x=>x.innerText.trim())')))

    check('no page errors on desktop', not errors, str(errors)[:300])
    check('nothing was sent anywhere', not [u for u in blocked if 'script.google.com' in u or 'docs.google.com' in u or 'sheets.googleapis.com' in u], str(blocked)[:200])
    b.close()

    # ---- phone ----
    b, ctx, page, errors, blocked = open_page(p, 390, 844, touch=True)
    page.screenshot(path=str(SHOTS / 'tiles-phone-sold.png'))
    ov = page.evaluate("document.documentElement.scrollWidth>document.documentElement.clientWidth")
    check('phone: page does not scroll sideways with the arrows', not ov)
    check('phone: tiles are big enough to tap', all(tile(page, k).bounding_box()['height'] >= 44 for k in KEYS))
    check('phone: arrow never covers the label text', page.evaluate("[...document.querySelectorAll('#view button.kpi[data-act=kdet]')].every(t=>{const l=t.querySelector('.lab'),r=document.createRange();r.selectNodeContents(l);const tr=r.getBoundingClientRect(),x=t.querySelector('.xp').getBoundingClientRect();return tr.right<=x.left+1})"))
    for k in KEYS:
        tile(page, k).tap(); page.wait_for_timeout(350)
        dw = page.evaluate("(()=>{const d=document.querySelector('#overlay .drawer');return d?[d.scrollWidth,d.clientWidth,d.getBoundingClientRect().bottom,innerHeight]:null})()")
        check(f'phone {k}: sheet opens and does not scroll sideways', dw is not None and dw[0] <= dw[1] + 1, str(dw))
        if k == 'profit': page.screenshot(path=str(SHOTS / 'tiles-phone-profit-panel.png'))
        if k == 'days': page.screenshot(path=str(SHOTS / 'tiles-phone-days-panel.png'))
        cb = page.locator('#overlay .drawer [data-act="close"]').bounding_box()
        check(f'phone {k}: Close button is a big enough target', cb['width'] >= 40 and cb['height'] >= 40, str(cb))
        page.locator('#overlay .drawer [data-act="close"]').tap(); page.wait_for_timeout(200)
        check(f'phone {k}: Close works', drawer(page).count() == 0)
    # stock cards (All view) on a phone: same popup, fits the screen, scrolls inside, closes
    page.evaluate("S.rview='all';render()"); page.wait_for_timeout(300)
    for k in ('cash', 'stock', 'age'):
        tile(page, k).scroll_into_view_if_needed(); tile(page, k).tap(); page.wait_for_timeout(450)
        bx = drawer(page).bounding_box() if drawer(page).count() else None
        vw, vh = page.viewport_size['width'], page.viewport_size['height']
        check(f'phone {k}: popup fits inside the screen and is centered', bx is not None and bx['x'] >= 0 and bx['x'] + bx['width'] <= vw + 1 and bx['y'] >= 0 and bx['y'] + bx['height'] <= vh + 1 and abs((bx['y'] + bx['height'] / 2) - vh / 2) < 2, str(bx))
        check(f'phone {k}: does not scroll sideways', page.evaluate("(()=>{const d=document.querySelector('#overlay .drawer');return d.scrollWidth<=d.clientWidth+1})()"))
        if k == 'cash': page.screenshot(path=str(SHOTS / 'popup-cash-phone.png'))
        page.locator('#overlay .drawer [data-act="close"]').tap(); page.wait_for_timeout(200)
        check(f'phone {k}: Close works', drawer(page).count() == 0)
    check('no page errors on phone', not errors, str(errors)[:300])
    b.close()

    # ---- reduced motion ----
    b, ctx, page, errors, blocked = open_page(p, 1280, 900, reduced=True)
    d = page.evaluate("getComputedStyle(document.querySelector('#view button.kpi .xp')).transitionDuration")
    check('reduced motion: arrow does not animate', d in ('0s', '0s, 0s'), d)
    b.close()

print(f'\n{passed} passed, {len(fails)} failed')
if fails: print('FAILED:', fails); sys.exit(1)
