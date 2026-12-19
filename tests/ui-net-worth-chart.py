# Run with: python3 tests/ui-net-worth-chart.py   (needs: pip install playwright && playwright install chromium)
# Opens the Net worth tab in demo mode and drives the new daily chart: ranges, layers, pins, expand, and adding categories.
import pathlib,sys
from playwright.sync_api import sync_playwright
PAGE=pathlib.Path(__file__).resolve().parent.parent/'index.html'
with sync_playwright() as p:
    b=p.chromium.launch();ctx=b.new_context(viewport={'width':1440,'height':900});page=ctx.new_page();err=[]
    page.on('pageerror',lambda e:err.append(str(e)) if 'tailwind is not defined' not in str(e) else None)
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort())
    page.add_init_script("try{sessionStorage.setItem('user_authenticated','true');sessionStorage.setItem('mm.auth.method','local')}catch(e){}")
    page.add_init_script("window.Chart=function(){return{destroy(){},update(){},resize(){}}};window.Chart.register=function(){};window.Chart.defaults={font:{},plugins:{legend:{labels:{}}}};")
    page.goto(PAGE.as_uri()+'?demo=1');page.wait_for_function("typeof store!=='undefined' && store.D && store.D.expenses.length>3")
    page.evaluate("go('networth')");page.wait_for_selector('#nwxh');page.wait_for_timeout(1200)
    sh=lambda js:page.evaluate("(js)=>{const r=document.getElementById('nwxh').shadowRoot;return eval(js)}",js)
    print('start',sh("r.getElementById('hd1').textContent"))
    # range chip: hover to unfold, click 30D
    page.hover('#nwxh >> .seg') if False else None
    page.locator('#nwxh').locator('css=#rseg').hover();page.wait_for_timeout(400)
    page.locator('#nwxh').locator('css=#rseg button',has_text='30D').click();page.wait_for_timeout(600)
    print('30D',sh("r.getElementById('hd1').textContent"))
    # layer toggle
    page.locator('#nwxh').locator('css=.lc').first.click();page.wait_for_timeout(500)
    print('layers on',sh("[...r.querySelectorAll('.lc')].map(b=>b.getAttribute('aria-pressed')).join()"))
    # tap chart places pin
    box=page.locator('#nwxh').locator('css=#svg').bounding_box();page.mouse.click(box['x']+box['width']*.5,box['y']+120);page.wait_for_timeout(400)
    print('after tap',sh("r.getElementById('hd1').textContent"))
    # expand
    page.locator('#nwxh').locator('css=#xp').click();page.wait_for_timeout(700)
    print('expanded',page.evaluate("document.getElementById('nwxh')?.classList.contains('nwx-xpd')||document.querySelector('.nwx-xpd')!=null"),page.evaluate("(()=>{const h=document.querySelector('.nwx-xpd');const r=h.getBoundingClientRect();return [r.width,r.height]})()"))
    
    page.keyboard.press('Escape');page.wait_for_timeout(500)
    print('collapsed',page.evaluate("document.querySelector('.nwx-xpd')==null && !!document.getElementById('nwxh').parentElement.closest('#nwroot')"))
    # add asset category via site form
    page.fill('#nw-n','Car');page.fill('#nw-v','4500');page.click('[data-nw=add]');page.wait_for_timeout(1200)
    print('layers after cat',sh("[...r.querySelectorAll('.lc')].map(b=>b.textContent.trim()).join('|')"),sh("r.getElementById('big').textContent"))
    print('range kept',sh("r.getElementById('hd1').textContent"))
    page.fill('#nw-n','Loan');page.select_option('#nw-t','liab');page.fill('#nw-v','1000');page.click('[data-nw=add]');page.wait_for_timeout(1200)
    print('net',sh("r.getElementById('big').textContent"),sh("[...r.querySelectorAll('#tbl .tr')].map(x=>x.firstChild.textContent).join('|')"))
    
    print('errors',err);b.close();sys.exit(1 if err else 0)
