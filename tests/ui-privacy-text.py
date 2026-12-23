# Run with: python3 tests/ui-privacy-text.py
# With "Hide amounts" on, no dollar figure written inside a line of text may stay readable on any tab.
# Demo data only; every request except the page itself is blocked.
import pathlib, sys
from playwright.sync_api import sync_playwright
PAGE = pathlib.Path(__file__).resolve().parent.parent / 'index.html'
VIEWS = ['home', 'spending', 'reselling', 'inventory', 'investing', 'trading', 'data', 'owed', 'networth', 'journal']
LEAKS = r"""()=>{const out=[],re=/\$\s?\d/,w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
  while(n=w.nextNode()){const p=n.parentElement;if(!p||!re.test(n.nodeValue)||p.closest('script,style,option,.amt,.pv,#finderHost'))continue;
    if(!p.getClientRects().length)continue;out.push(n.nodeValue.trim().slice(0,70)+'  <'+p.tagName.toLowerCase()+' '+p.getAttribute('class')+'>')}return out}"""
fails = []
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_context(viewport={'width': 1280, 'height': 900}).new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)) if 'tailwind is not defined' not in str(e) and 'Chart' not in str(e) else None)
    pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
    pg.add_init_script("try{sessionStorage.setItem('user_authenticated','true');sessionStorage.setItem('mm.auth.method','local');localStorage.setItem('mm.privacy','1')}catch(e){}")
    pg.goto(PAGE.as_uri() + '?demo=1')
    pg.wait_for_function("typeof store!=='undefined'&&store.D&&document.querySelector('#view .card')", timeout=20000)
    for v in VIEWS:
        pg.evaluate("v=>{S.view=v;location.hash=v;render()}", v); pg.wait_for_timeout(1200)
        leaks = pg.evaluate(LEAKS)
        print(('ok - ' if not leaks else 'FAIL - ') + v, len(leaks) or '', leaks[:5] or '')
        if leaks: fails.append(v)
    # a line added after the screen is drawn, the way loan rows, summaries and toasts are
    pg.evaluate("document.querySelector('#view').insertAdjacentHTML('beforeend','<div id=probe style=display:flex>Out 2 days \\u00b7 borrowed $50 \\u00b7 repaid $0</div>')"); pg.wait_for_timeout(100)
    pr = pg.evaluate("({n:document.querySelectorAll('#probe .amt').length,kids:document.querySelector('#probe').children.length,t:document.querySelector('#probe').textContent})")
    ok = pr['n'] == 2 and pr['kids'] == 1 and '$50' in pr['t']
    print(('ok - ' if ok else 'FAIL - ') + 'a loan-style line is hidden and stays one piece', '' if ok else pr); ok or fails.append('probe')
    pg.evaluate("togglePrivacy()"); pg.wait_for_timeout(1000)
    ok = pg.evaluate("!document.body.classList.contains('privacy')&&[...document.querySelectorAll('.amt')].every(e=>getComputedStyle(e).filter==='none')")
    print(('ok - ' if ok else 'FAIL - ') + 'turning it off shows everything again'); ok or fails.append('off')
    print(('ok - ' if not errs else 'FAIL - ') + 'no page errors', errs[:3] or ''); errs and fails.append('errors')
    b.close()
sys.exit(1 if fails else 0)
