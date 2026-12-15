# Run with: python3 tests/ui-bad-read.py [folder-for-screenshots]   (needs: pip install playwright pillow)
# Drives the real page with a FAKE sheet script and a FAKE text reader. Proves "Report a bad read":
#  - the button sits on a scan-filled form; the report shows what was read against what you changed it to
#  - the report sends the photos, the reader's text and the fix; nothing is logged and the form is left as it was
#  - a failed send keeps the report open; an old script says what to do
#  - "Nothing readable" offers the same button; the list shows reports and copies the new ones
import json, pathlib, sys, tempfile
from PIL import Image
from playwright.sync_api import sync_playwright

PAGE = pathlib.Path(__file__).resolve().parent.parent / 'index.html'
URL = 'https://script.example/exec'
SHOTS = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
tmp = pathlib.Path(tempfile.mkdtemp())
PHOTOS = []
for i, c in enumerate([(230, 236, 250), (250, 236, 230)]):
    Image.new('RGB', (900, 700), c).save(tmp / f'p{i}.jpg'); PHOTOS.append(str(tmp / f'p{i}.jpg'))
fails, passed = [], 0
def check(name, cond, extra=''):
    global passed
    if cond: passed += 1; print('ok -', name)
    else: fails.append(name); print('FAIL -', name, extra)

MAC = "About This Mac\nMacBook Air\nChip Apple M1\nMemory 8 GB\nSerial number HRTJ5BLUQ6L4\nmacOS Sequoia 15.3\nMacintosh HD 214.63 GB available of 245.11 GB"
STUB = """window.__ocr={text:''};window.Tesseract={createWorker:async()=>({recognize:async()=>({data:{text:window.__ocr.text,confidence:93,words:[]}}),terminate(){}})};"""
SKU = 'Storage (SSD, HDD or NVME)'

def run(p, width, scheme='light'):
    b = p.chromium.launch()
    page = b.new_context(viewport={'width': width, 'height': 860}, color_scheme=scheme).new_page()
    errors, posts, reply = [], [], {'add': {'ok': True}, 'list': {'ok': True, 'reports': []}}
    page.on('pageerror', lambda e: errors.append(str(e)) if 'tailwind is not defined' not in str(e) else None)
    def script(route):
        req = route.request
        h = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}
        if req.method != 'POST': return route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'service': 'my-money-entry', 'version': 3, 'read': True}), headers=h)
        body = json.loads(req.post_data); posts.append(body)
        a = body.get('action')
        r = reply['add'] if a == 'bad_read_add' else reply['list'] if a == 'bad_read_list' else {'ok': True}
        return route.fulfill(status=200, content_type='application/json', body=json.dumps(r), headers=h)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
    page.route(URL + '*', script)
    page.add_init_script("try{sessionStorage.setItem('user_authenticated','true');sessionStorage.setItem('mm.auth.method','local')}catch(e){}")
    page.add_init_script("window.Chart=function(){return{destroy(){},update(){},resize(){}}};window.Chart.register=function(){};window.Chart.defaults={font:{},plugins:{legend:{labels:{}}}};")
    page.add_init_script(STUB)
    page.goto(PAGE.as_uri() + '?demo=1')
    page.wait_for_function("typeof store!=='undefined' && store.D && store.D.expenses.length>3")
    page.evaluate(f"LS.set('lgUrl','{URL}');LS.set('lgSecret','test-key')")
    return b, page, errors, posts, reply

def open_scan(page, files, text):
    page.evaluate("document.querySelector('.lg-fab').click()")
    page.wait_for_selector('#overlay [data-sc=fresh]'); page.click('#overlay [data-sc=fresh]')
    page.wait_for_selector('#sc-st', state='attached')
    page.locator('#overlay input[data-sc-file][multiple]').set_input_files(files)
    page.wait_for_function(f"document.querySelectorAll('.sc-t').length>={len(files)}", timeout=60000)
    page.evaluate("t=>{window.__ocr.text=t}", text)
    page.click('#overlay [data-sc=ocr]')

def shot(page, name):
    if SHOTS: page.wait_for_timeout(350); page.screenshot(path=str(SHOTS / f'{name}.png'))
adds = lambda posts: [x for x in posts if x.get('action') == 'bad_read_add']
val = lambda page, k: page.input_value(f'#overlay [data-k="{k}"]')

with sync_playwright() as p:
    for width, scheme in ((390, 'light'), (1280, 'dark')):
        tag = f'{width}-{scheme}'
        b, page, errors, posts, reply = run(p, width, scheme)
        open_scan(page, PHOTOS, MAC); page.wait_for_selector('#br-box', timeout=30000)
        check(tag + ' button is on the filled form', page.locator('#br-box [data-br=open]').is_visible())
        shot(page, tag + '-1-form')
        page.fill(f'#overlay [data-k="{SKU}"]', '256GB SSD')
        page.click('[data-br=open]')
        check(tag + ' report shows the fix', page.locator('.br-row').count() == 1 and '256GB SSD' in page.inner_text('.br-row') and 'Read: 256GB' in page.inner_text('.br-row'), page.inner_text('#br-panel'))
        check(tag + ' the form is hidden behind the report', not page.locator(f'#overlay [data-k="{SKU}"]').is_visible())
        page.click('#br-panel [data-br=miss]')
        page.click('#br-panel [data-br=chip][data-set=miss]:has-text("Color")')
        page.click('#br-panel [data-br=chip][data-set=chips]:has-text("RAM")')
        page.fill('#br-note', 'glare')
        shot(page, tag + '-2-report')
        page.keyboard.press('Control+Enter'); page.wait_for_timeout(300)
        check(tag + ' Ctrl+Enter does not log the entry from the report screen', not [x for x in posts if x.get('tab')])

        reply['add'] = {'ok': False, 'error': 'tab not allowed: undefined'}
        page.click('[data-br=send]'); page.wait_for_selector('.br-err:not(:empty)')
        check(tag + ' an old script says to update it', 'authorizeDrive' in page.inner_text('.br-err') and page.input_value('#br-note') == 'glare')
        reply['add'] = {'ok': True}
        page.click('[data-br=send]'); page.wait_for_selector('#br-box .br-ok')
        sent = adds(posts)[-1]
        check(tag + ' same id on the retry', adds(posts)[0]['id'] == sent['id'])
        check(tag + ' payload has the fields', sent['fields'].startswith(SKU) and 'RAM' in sent['fields'] and 'Color' in sent['fields'], sent['fields'])
        check(tag + ' payload has read and should-be', f'{SKU}: 256GB' in sent['readAs'].split('\n') and f'{SKU}: 256GB SSD' in sent['shouldBe'])
        check(tag + ' payload has reader text, note, reader, photos', 'Memory 8 GB' in sent['text'] and sent['note'] == 'glare' and sent['reader'] == 'on-device' and len(sent['images']) >= 1 and sent['images'][0]['data'])
        check(tag + ' form is as you left it', val(page, SKU) == '256GB SSD' and page.locator(f'#overlay [data-k="{SKU}"]').is_visible())
        check(tag + ' nothing was logged', not [x for x in posts if x.get('tab')])
        shot(page, tag + '-3-saved')

        reply['list'] = {'ok': True, 'reports': [
            {'id': sent['id'], 'at': '2026-12-14T20:00:00Z', 'form': 'Bought PC', 'status': 'New', 'fields': SKU, 'readAs': sent['readAs'], 'shouldBe': sent['shouldBe'], 'note': 'glare', 'reader': 'on-device', 'text': sent['text'], 'photos': ['https://drive.google.com/file/d/abc/view', 'javascript:alert(1)']},
            {'id': 'brOLD123', 'at': '2026-12-09T20:00:00Z', 'form': 'Bought phone', 'status': 'Fixed', 'fields': '<img src=x onerror=window.__x=1>', 'readAs': '', 'shouldBe': '', 'note': '', 'reader': '', 'text': '', 'photos': []}]}
        page.click('#br-box [data-br=list]'); page.wait_for_selector('.br-card')
        check(tag + ' list shows both, only Drive links', page.locator('.br-card').count() == 2 and page.locator('.br-ph a').count() == 1 and '1 waiting' in page.inner_text('#br-panel'))
        check(tag + ' sheet text is shown as text', page.evaluate("!window.__x && !document.querySelector('.br-card img')"))
        page.evaluate("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:t=>{window.__clip=t;return Promise.resolve()}}})")
        page.click('#br-panel [data-br=copy]'); page.wait_for_function('window.__clip')
        txt = page.evaluate("window.__clip")
        check(tag + ' copy holds only the new ones', sent['id'] in txt and 'brOLD123' not in txt)
        shot(page, tag + '-5-list')
        page.click('#br-panel [data-br=close]')
        check(tag + ' Back returns to the form', val(page, SKU) == '256GB SSD' and page.locator('#br-panel').count() == 0)

        # nothing readable
        page.click('#overlay [data-lg=menu]')
        page.on('dialog', lambda d: d.accept())
        open_scan(page, PHOTOS[:1], 'zz qq'); page.wait_for_selector('[data-br=open-fail]', timeout=30000)
        check(tag + ' nothing readable offers the report', 'Nothing readable' in page.inner_text('#sc-st'))
        shot(page, tag + '-4-failed')
        page.click('[data-br=open-fail]')
        check(tag + ' failed-read report is photos and a note', page.locator('.br-row').count() == 0 and page.locator('.br-th button').count() == 1)
        page.click('[data-br=send]'); page.wait_for_selector('.br-ok')
        check(tag + ' failed read sent', adds(posts)[-1]['fields'] == 'Nothing read' and len(adds(posts)[-1]['images']) == 1)

        # guests never see it
        page.evaluate("window.mmGuest={active:true}")
        page.click('#overlay [data-sc=mode][data-v=sell]')
        check(tag + ' a guest sees no report button or list', page.locator('#overlay [data-br]').count() == 0)
        check(tag + ' no page errors', not errors, errors)
        b.close()

print(f'\n{passed} passed, {len(fails)} failed')
sys.exit(1 if fails else 0)
