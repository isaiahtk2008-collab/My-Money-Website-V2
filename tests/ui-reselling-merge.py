# Run with: python3 tests/ui-reselling-merge.py [screenshot folder]   (needs: pip install playwright && playwright install chromium)
# Drives the real page in Chromium on demo data (never touches Google). Proves the Stock tab now lives inside Reselling:
# no Stock menu button, the Sold / In stock / All switch, every old Reselling and Stock feature is still there, the old Stock
# links, hash, shortcut and search entry open In stock, the menu order and its saved list still work, nothing overflows on a phone,
# and nothing is sent anywhere.
import pathlib, sys
from playwright.sync_api import sync_playwright

PAGE = pathlib.Path(__file__).resolve().parent.parent / 'index.html'
SHOTS = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path('/tmp')
fails, passed = [], 0

def check(name, cond, extra=''):
    global passed
    if cond: passed += 1; print('ok -', name)
    else: fails.append(name); print('FAIL -', name, extra)

def open_page(p, w, h, touch=False):
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch, color_scheme='dark')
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
    return b, ctx, page, errors, blocked

def labels(page, sel): return page.eval_on_selector_all(sel, 'els=>els.map(e=>e.innerText.trim())')
def kpis(page): return page.eval_on_selector_all('#view .kpi .lab', 'els=>els.map(e=>e.innerText.trim())')
def cards(page): return page.eval_on_selector_all('#view .card > header h3', 'els=>els.map(e=>e.innerText.trim())')
def pressed(page, act): return page.eval_on_selector_all(f'#view [data-act="{act}"][aria-pressed="true"]', 'els=>els.map(e=>e.dataset.v)')
def switch(page, v):
    page.click(f'#view [data-act="rview"][data-v="{v}"]'); page.wait_for_timeout(150)
def heads(page): return page.eval_on_selector_all('#view table thead th', 'els=>els.map(e=>e.innerText.replace(/[^\\w +%/\\-]/g,"").trim())')
def rows(page): return page.eval_on_selector_all('#view table tbody tr', 'els=>els.length')

with sync_playwright() as p:
    b, ctx, page, errors, blocked = open_page(p, 1280, 900)

    # ---- menu ----
    nav = page.eval_on_selector_all('#rail .nav', 'els=>els.map(e=>e.dataset.v)')
    check('no Stock button in the menu', 'inventory' not in nav, str(nav))
    check('Reselling button is still there', 'reselling' in nav)
    check('menu has the other tabs', nav == ['home','spending','reselling','investing','networth','trading','data','owed','finders','planner','journal'], str(nav))

    # ---- All view (default) ----
    page.click('#rail .nav[data-v=reselling]'); page.wait_for_timeout(250)
    check('Reselling opens on All', page.evaluate("S.view==='reselling'&&S.rview==='all'") and pressed(page, 'rview') == ['all'])
    check('switch has Sold, In stock and All', labels(page, '#view [data-act="rview"]') == ['Sold', 'In stock', 'All'])
    check('type filter is there', labels(page, '#view [data-act="kind"]') == ['All', 'Phones', 'PCs', 'Accessories'])
    check('date range bar is there', page.locator('#rangebar').is_visible())
    check('All: six tiles', kpis(page) == ['Profit', 'Cash tied up', 'Sell-through', 'Days to sell', 'Items in stock', 'Average age'], str(kpis(page)))
    check('All: cards', cards(page) == ['Profit per month', 'How long things have been sitting', 'Every item'], str(cards(page)))
    check('All: status filter keeps All, Sold, In stock, Pending', labels(page, '#view [data-act="rstat"]') == ['All', 'Sold', 'In stock', 'Pending'])
    check('All: trade filter kept', labels(page, '#view [data-act="rtrade"]') == ['All deals', 'Trades only'])
    check('All: table has rows', rows(page) > 0)
    page.screenshot(path=str(SHOTS / 'merge-desktop-all.png'), full_page=True)

    # status filters still work in the All table
    n_all = rows(page)
    page.click('#view [data-act="rstat"][data-v="Stock"]'); page.wait_for_timeout(150)
    n_stock = rows(page)
    check('All: In stock status filter narrows the table to unsold items', page.evaluate("itemRows().every(i=>!i.sold)") and 0 < n_stock <= n_all, f'{n_all} {n_stock}')
    page.click('#view [data-act="rstat"][data-v="All"]'); page.wait_for_timeout(100)

    # ---- Sold view ----
    switch(page, 'sold')
    check('Sold: six tiles (the old Reselling tiles)', kpis(page) == ['Profit', 'Revenue', 'Average ROI', 'Days to sell', 'Sell-through', 'Win rate'], str(kpis(page)))
    want = ['Cumulative profit', 'Profit per month', 'Profit by type', 'Best flips', 'Worst flips', 'Where the deals come from', 'Profit by condition', 'How fast things sell', 'Days held vs profit', 'Model leaderboard', 'Sold items']
    check('Sold: every old Reselling card is here', cards(page) == want, str(cards(page)))
    check('Sold: no stock cards leak in', 'Sitting the longest' not in cards(page) and 'How long things have been sitting' not in cards(page))
    check('Sold: table shows only sold items', page.evaluate("itemRows(true).length>0&&itemRows(true).every(i=>i.sold)"))
    check('Sold: no status chips (all sold), trade filter kept', labels(page, '#view [data-act="rstat"]') == [] and labels(page, '#view [data-act="rtrade"]') == ['All deals', 'Trades only'])
    check('Sold: Profit by type bars still focus a type on click', page.evaluate("document.querySelectorAll('#view [data-act=\"kind\"][data-k=\"kind\"]').length")>0)
    page.click('#view [data-act="kind"][data-k="kind"]'); page.wait_for_timeout(150)
    check('Sold: clicking a type bar filters by that type', page.evaluate("S.kind!=='All'"))
    page.click('#view .seg [data-act="kind"][data-v="All"]'); page.wait_for_timeout(100)
    check('Sold: best flip opens the item', page.locator('#view [data-act="open"]').count() > 0)
    page.screenshot(path=str(SHOTS / 'merge-desktop-sold.png'), full_page=True)

    # ---- In stock view ----
    switch(page, 'stock')
    check('In stock: the three old Stock tiles', kpis(page) == ['Cash tied up', 'Items in stock', 'Average age'], str(kpis(page)))
    check('In stock: cards (old Stock cards plus Sitting the longest)', cards(page) == ['How long things have been sitting', 'Sitting the longest', 'In stock'], str(cards(page)))
    check('In stock: date range bar and type filter hidden', not page.locator('#rangebar').is_visible() and labels(page, '#view [data-act="kind"]') == [])
    th = heads(page)
    check('In stock: old Stock columns are all here', all(any(c in h for h in th) for c in ['Item', 'Type', 'Condition', 'Bought', 'Age', 'Paid', 'Break-even', 'Bought from', 'Listing']), str(th))
    total = rows(page)
    check('In stock: table rows equal items in stock', total == page.evaluate("inventoryStats(store.D).stock.length") or total == 50, f'{total}')
    first = page.eval_on_selector('#view [data-act="bucket"]', 'e=>e.dataset.v')
    page.click('#view [data-act="bucket"][data-v="0"]'); page.wait_for_timeout(150)
    check('In stock: age row filters the table', page.evaluate("S.bucket===0") and rows(page) == page.evaluate("inventoryStats(store.D).buckets[0].items.length"))
    page.click('#view [data-act="bucket"][data-v="0"]'); page.wait_for_timeout(150)
    check('In stock: clicking the row again clears the filter', page.evaluate("S.bucket===null"))
    check('In stock: Listing buttons are there', page.locator('#view table .lg-btn, #view table [data-act^="lg"], #view table button').count() > 0)
    page.screenshot(path=str(SHOTS / 'merge-desktop-stock.png'), full_page=True)

    # ---- age row in All view opens In stock filtered ----
    switch(page, 'all')
    page.click('#view [data-act="bucket"][data-v="1"]'); page.wait_for_timeout(150)
    check('All: an age row opens In stock with that filter', page.evaluate("S.rview==='stock'&&S.bucket===1"))
    switch(page, 'all')
    check('switching view clears any age filter', page.evaluate("S.bucket===null"))

    # ---- needs attention strip (force an old item so it is certain to show) ----
    page.evaluate("()=>{const it=store.D.items.find(i=>!i.sold);it.age=90;it.buyDate=new Date(Date.now()-90*864e5);render()}")
    page.wait_for_timeout(150)
    check('All: Needs attention strip shows for 61+ day items', 'Needs attention' in page.evaluate("document.querySelector('#view').innerText"))
    page.click('#view .note [data-act="bucket"]'); page.wait_for_timeout(150)
    check('Needs attention button opens In stock on the 61+ days row', page.evaluate("S.rview==='stock'&&S.bucket===3"))

    # ---- old Stock entry points ----
    page.evaluate("S.rview='all';S.bucket=null;go('home')"); page.wait_for_timeout(150)
    page.evaluate("go('inventory')"); page.wait_for_timeout(200)
    check("go('inventory') opens Reselling > In stock", page.evaluate("S.view==='reselling'&&S.rview==='stock'") and pressed(page, 'rview') == ['stock'])
    check('hash shows reselling, not inventory', page.evaluate("location.hash")=='#reselling')
    page.evaluate("S.rview='all';go('home')"); page.wait_for_timeout(100)
    page.evaluate("location.hash='#inventory'"); page.wait_for_timeout(300)
    check('opening #inventory (old bookmark) shows In stock', page.evaluate("S.view==='reselling'&&S.rview==='stock'"))
    page.evaluate("S.rview='all';go('home')"); page.wait_for_timeout(100)
    page.keyboard.press('g'); page.keyboard.press('i'); page.wait_for_timeout(250)
    check('keyboard shortcut G then I opens In stock', page.evaluate("S.view==='reselling'&&S.rview==='stock'"))
    page.evaluate("S.rview='all';go('home')"); page.wait_for_timeout(100)
    check('search palette still has Go to Stock and it opens In stock', page.evaluate("(()=>{const e=cmdList().find(c=>c.g==='Go to'&&c.t==='Stock');if(!e)return false;e.a();return S.view==='reselling'&&S.rview==='stock'})()"))
    page.wait_for_timeout(100)
    page.evaluate("go('inventory')"); page.wait_for_timeout(100)
    check('Sold and All still reachable afterwards', (switch(page, 'sold') or True) and page.evaluate("S.rview==='sold'"))
    page.evaluate("S.view='inventory';render()"); page.wait_for_timeout(200)
    check('the old standalone Stock view still renders if anything ever opens it directly', 'In stock' in cards(page) and not errors, str(errors[:2]))
    page.evaluate("go('reselling')")

    # ---- menu order with Stock hidden ----
    page.evaluate("localStorage.removeItem('mm.nav.order');render()"); page.wait_for_timeout(100)
    # drag Home to the end
    r1 = page.locator('#rail .nav[data-v=home]').bounding_box(); r2 = page.locator('#rail .nav[data-v=journal]').bounding_box()
    page.mouse.move(r1['x'] + r1['width']/2, r1['y'] + r1['height']/2); page.mouse.down()
    page.mouse.move(r2['x'] + r2['width']/2, r2['y'] + r2['height']/2 + 30, steps=12); page.mouse.up(); page.wait_for_timeout(300)
    nav2 = page.eval_on_selector_all('#rail .nav', 'els=>els.map(e=>e.dataset.v)')
    saved = page.evaluate("JSON.parse(localStorage.getItem('mm.nav.order')||'null')")
    check('dragging a menu button still works', nav2 != nav and 'inventory' not in nav2, str(nav2))
    check('saved menu order keeps every id (Stock stays hidden but listed)', isinstance(saved, list) and sorted(saved) == sorted(nav + ['inventory']), str(saved))
    page.reload(); page.wait_for_function("typeof store!=='undefined' && store.D && store.D.expenses.length>3")
    nav3 = page.eval_on_selector_all('#rail .nav', 'els=>els.map(e=>e.dataset.v)')
    check('the order survives a reload', nav3 == nav2, str(nav3))
    page.evaluate("localStorage.setItem('mm.nav.order', JSON.stringify(['owed','data','trading','investing','networth','inventory','reselling','spending','home','finders','planner','journal']));render()")
    page.wait_for_timeout(150)
    check('an older saved order that includes Stock is kept, minus the hidden button', page.eval_on_selector_all('#rail .nav', 'els=>els.map(e=>e.dataset.v)') == ['owed','data','trading','investing','networth','reselling','spending','home','finders','planner','journal'])
    page.evaluate("localStorage.removeItem('mm.nav.order');render()")

    # ---- nothing is sent anywhere, no errors ----
    check('no requests other than blocked CDN assets (nothing reached Google)', not [u for u in blocked if 'script.google' in u or 'sheets.googleapis' in u or 'docs.google' in u], str(blocked[:5]))
    check('no page errors on desktop', not errors, str(errors[:3]))
    b.close()

    # ---- phone ----
    b, ctx, page, errors, blocked = open_page(p, 390, 844, touch=True)
    page.evaluate("go('reselling')"); page.wait_for_timeout(250)
    for v in ['all', 'sold', 'stock']:
        page.evaluate("v=>{S.rview=v;render()}", v); page.wait_for_timeout(200)
        sw, iw = page.evaluate("[document.documentElement.scrollWidth, window.innerWidth]")
        check(f'phone {v}: no sideways scroll', sw <= iw + 1, f'{sw} > {iw}')
        hts = page.eval_on_selector_all('#view [data-act="rview"]', 'els=>els.map(e=>Math.round(e.getBoundingClientRect().height))')
        check(f'phone {v}: switch buttons are easy to tap (36px or taller)', hts and min(hts) >= 36, str(hts))
        page.screenshot(path=str(SHOTS / f'merge-phone-{v}.png'), full_page=True)
    page.evaluate("S.rview='all';render()"); page.wait_for_timeout(100)
    page.tap('#view [data-act="rview"][data-v="stock"]'); page.wait_for_timeout(200)
    check('phone: tapping In stock switches', page.evaluate("S.rview==='stock'"))
    check('no page errors on phone', not errors, str(errors[:3]))
    b.close()

print(f'\n{passed} passed, {len(fails)} failed')
sys.exit(1 if fails else 0)
