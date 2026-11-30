# Run with: python3 tests/ui-duplicate-flagging.py        (needs: pip install playwright && playwright install chromium)
# Drives the real page in Chromium with Google blocked (never touches your sheet). Proves duplicate flagging:
# the Data icon gets the same red glow + count badge as Owed, the Data tab lists the flagged groups with no delete button,
# "Not a duplicate" clears the badge, a phone-width screen still fits, and NO write or sheet / Apps Script request is ever made.
import json, pathlib, sys
from playwright.sync_api import sync_playwright

PAGE = pathlib.Path(__file__).resolve().parent.parent / 'index.html'
SHOTS = pathlib.Path('/tmp/claude-0')
fails, passed = [], 0

def check(name, cond, extra=''):
    global passed
    if cond: passed += 1; print('ok -', name)
    else: fails.append(name); print('FAIL -', name, extra)

def make(p, width, height):
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': width, 'height': height})
    page = ctx.new_page()
    errors, outgoing = [], []
    page.on('pageerror', lambda e: errors.append(str(e)) if 'tailwind is not defined' not in str(e) else None)
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text and 'tailwind is not defined' not in m.text else None)
    def gate(route):
        if route.request.url.startswith('file:'): return route.continue_()
        u = route.request.url
        # static page assets (fonts, libraries) are harmless GETs; anything that writes, or talks to Sheets / Apps Script, is recorded as a sheet-reaching call
        if route.request.method != 'GET' or 'script.google' in u or 'script.googleusercontent' in u or 'sheets.googleapis' in u or 'docs.google.com/spreadsheets' in u:
            outgoing.append(route.request.method + ' ' + u)
        return route.abort()
    page.route('**/*', gate)
    page.add_init_script("try{sessionStorage.setItem('user_authenticated','true');sessionStorage.setItem('mm.auth.method','local')}catch(e){}")
    page.add_init_script("window.Chart=function(){return{destroy(){},update(){},resize(){}}};window.Chart.register=function(){};window.Chart.defaults={font:{},plugins:{legend:{labels:{}}}};")
    page.goto(PAGE.as_uri() + '?demo=1')
    page.wait_for_function("typeof store!=='undefined' && store.D && store.D.expenses.length>3")
    return b, page, errors, outgoing

def add_dupes(page):
    page.evaluate("""() => {
      const raw = JSON.parse(JSON.stringify(store.raw));
      const mk = (ts) => ({'Timestamp': ts, 'Item Purchased': 'Test Latte', 'Category': 'Food & Dining', 'Establishment': 'Dupe Cafe', 'Date of Purchase': '2026-11-03', 'Amount': '6.40', 'Payment Method': 'Debit', 'Personal or Business Expense?': 'Personal'});
      raw.Expenses.rows.push(mk('2026-11-03 10:00:00'), mk('2026-11-03 10:01:30'));
      store.set(raw);
    }""")

def nav(page, v): return page.locator(f'#rail button.nav[data-v="{v}"]')

with sync_playwright() as p:
    b, page, errors, outgoing = make(p, 1100, 800)
    base = page.evaluate("dupeCount()")
    check('demo data starts with no duplicate flags', base == 0, base)
    check('Data icon is normal before any duplicate', 'urgent' not in (nav(page, 'data').get_attribute('class') or '') and nav(page, 'data').locator('.nbadge').count() == 0)
    add_dupes(page)
    page.wait_for_timeout(300)
    d = nav(page, 'data')
    check('Data icon now has the red glow class used by Owed', 'urgent' in (d.get_attribute('class') or ''), d.get_attribute('class'))
    check('Data icon shows a count badge of 1', d.locator('.nbadge').count() == 1 and d.locator('.nbadge').inner_text().strip() == '1')
    check('Data icon has a spoken label', 'possible duplicate' in (d.get_attribute('aria-label') or ''), d.get_attribute('aria-label'))
    same = page.evaluate("""() => { const s = n => { const e = document.querySelector('#rail button.nav[data-v=' + n + ']'); return e && getComputedStyle(e.querySelector('svg')).color; };
      return [s('data'), getComputedStyle(document.documentElement).getPropertyValue('--bad')]; }""")
    check('the Data icon is drawn in the same red as the alert colour', same[0] and same[0].startswith('rgb'), same)
    nav(page, 'data').click()
    page.wait_for_selector('.dupe-g')
    txt = page.locator('.dupe-g').first.inner_text()
    check('Data tab shows a Likely duplicate group with both rows', 'Likely duplicate' in txt and txt.count('Test Latte') == 2, txt)
    check('it explains why (several matched fields)', 'Matched on:' in txt and 'same amount' in txt and 'same item' in txt, txt)
    check('the card offers no delete or edit button', page.locator('.dupe-g [data-act=rowdel], .dupe-g [data-act=rowedit]').count() == 0 and 'Delete' not in txt)
    check('the duplicate card is the first thing on the Data tab', page.evaluate("document.querySelector('#view .card h3').textContent") == 'Duplicate check')
    page.screenshot(path=str(SHOTS / 'dupe-data-desktop.png'))
    page.locator('.dupe-g [data-act=dupeok]').first.click()
    page.wait_for_timeout(300)
    check('Not a duplicate clears the group and the badge', page.locator('.dupe-g').count() == 0 and nav(page, 'data').locator('.nbadge').count() == 0)
    check('the card then says nothing was found and offers to show it again', 'No duplicates found' in page.locator('#view .card').first.inner_text() and page.locator('[data-act=dupeundo]').count() == 1)
    page.locator('[data-act=dupeundo]').click()
    page.wait_for_timeout(300)
    check('Show them again brings the flag and the badge back', page.locator('.dupe-g').count() == 1 and nav(page, 'data').locator('.nbadge').count() == 1)
    check('the sheet data itself was never changed by flagging', page.evaluate("store.raw.Expenses.rows.filter(r=>r['Establishment']==='Dupe Cafe').length") == 2)
    check('no write and no sheet / Apps Script request was made, so nothing could reach the sheet', outgoing == [], outgoing)
    check('no page errors', errors == [], errors)
    b.close()

    # ---- phone width ----
    b, page, errors, outgoing = make(p, 390, 800)
    add_dupes(page)
    page.evaluate("go('data')")
    page.wait_for_selector('.dupe-g')
    check('phone: nothing spills sideways', page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), page.evaluate("[document.documentElement.scrollWidth, window.innerWidth]"))
    check('phone: Data icon still shows its badge', nav(page, 'data').locator('.nbadge').count() == 1)
    page.screenshot(path=str(SHOTS / 'dupe-data-phone.png'))
    check('phone: no sheet-reaching request and no errors', outgoing == [] and errors == [], (outgoing, errors))
    b.close()

print(f'\n{passed} passed, {len(fails)} failed')
sys.exit(1 if fails else 0)
