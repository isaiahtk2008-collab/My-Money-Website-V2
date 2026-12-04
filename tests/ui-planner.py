# Run with: python3 tests/ui-planner.py   Drives the Tasks and Journal tabs in Chromium against local files only.
import http.server, threading, functools, json, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(root)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{srv.server_port}'
fails = []
def check(n, c, x=''):
    print('ok -' if c else 'FAIL -', n, '' if c else x)
    if not c: fails.append(n)
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, hgt in ((1400, 900), (390, 800)):
        page = b.new_page(viewport={'width': w, 'height': hgt}); errors = []
        page.on('pageerror', lambda e: errors.append(str(e)) if 'tailwind' not in str(e) else None)
        page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
        page.add_init_script("try{sessionStorage.setItem('user_authenticated','true');sessionStorage.setItem('mm.auth.method','local')}catch(e){}")
        page.add_init_script("window.Chart=function(){return{destroy(){},update(){},resize(){}}};window.Chart.register=function(){};window.Chart.defaults={font:{},plugins:{legend:{labels:{}}}};")
        page.goto(base + '/index.html?demo=1')
        page.wait_for_function("typeof store!=='undefined' && store.D")
        page.evaluate("go('planner')"); page.wait_for_selector('.pl-add input')
        sw = page.locator('[data-p=gsync]')
        check(f'{w}: Google sync switch is visible and starts off', sw.is_visible() and sw.get_attribute('aria-checked') == 'false')
        page.fill('.pl-add input', 'Get winter tires <img src=x>'); page.press('.pl-add input', 'Enter')
        check(f'{w}: task added and HTML escaped', page.locator('.pl-task').count() == 1 and page.locator('#plroot img').count() == 0)
        page.click('.pl-body'); page.fill('.pl-edit [name=due]', '2027-01-05'); page.fill('.pl-edit [name=time]', '16:30'); page.select_option('.pl-edit [name=unit]', 'week'); page.fill('.pl-edit [name=subtitle]', 'Call shop'); page.click('[data-p=addsub]'); page.click('.pl-edit .pl-primary')
        check(f'{w}: date, time, repeat and subtask saved', '16:30' in page.inner_text('.pl-cols') and page.locator('.pl-task.sub').count() == 1, page.inner_text('.pl-cols'))
        page.screenshot(path=f'/tmp/pl-tasks-{w}.png')
        page.locator('.pl-task:not(.sub) [data-p=done]').first.click()
        check(f'{w}: repeating task makes the next one', page.locator('.pl-task:not(.done):not(.sub)').count() == 1 and 'Completed (2)' in page.inner_text('.pl-cols'), page.inner_text('.pl-cols'))
        page.click('[data-p=undo]')
        check(f'{w}: undo restores', 'Completed (' not in page.inner_text('.pl-cols'), page.inner_text('.pl-cols'))
        page.locator('#rail .nav[data-v=journal]').click(); page.wait_for_selector('.pl-journal')
        check(f'{w}: journal is its own tab', page.inner_text('#ttl') == 'Journal' and page.locator('.pl-switch').count() == 0 and page.locator('.pl-tasks').count() == 0)
        page.click('[data-p=newnote]'); page.fill('.pl-edit [name=title]', 'Opened the business account'); page.select_option('.pl-edit [name=type]', 'milestone'); page.click('.pl-edit .pl-primary')
        check(f'{w}: journal entry shows with auto items', 'Opened the business account' in page.inner_text('.pl-journal') and page.locator('.pl-journal .e').count() > 1)
        page.screenshot(path=f'/tmp/pl-journal-{w}.png')
        page.evaluate("go('home')"); page.evaluate("go('planner')"); page.wait_for_selector('.pl-add input'); page.evaluate("go('journal')"); page.wait_for_selector('.pl-journal')
        check(f'{w}: survives tab switching, no errors, no sideways scroll', not errors and page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), str(errors))
        page.close()
    b.close()
srv.shutdown()
raise SystemExit(1 if fails else 0)
