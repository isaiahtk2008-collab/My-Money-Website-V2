# Run with: python3 tests/ui-blur-numbers.py   (needs playwright + chromium)
# Hide amounts (button or P) must blur every number on screen, not only money. Never touches Google or the sheet.
import pathlib, sys
exec((pathlib.Path(__file__).resolve().parent / 'ui-kbd-tips.py').read_text().split('def tip(page)')[0])
# digits still readable: not in .amt, not highlighted, not a control name or field
LEFT = """(()=>{const hl=[...(CSS.highlights.get('mm-num')||[])],out=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
while((n=w.nextNode())){const el=n.parentElement;if(!el||el.closest('.amt,script,style,textarea,option,title,svg,kbd,[data-act="range"]')||!el.getClientRects().length)continue;
for(const m of n.data.matchAll(/(?<![A-Za-z\\d])\\d+/g)){if(!hl.some(r=>r.startContainer===n&&r.startOffset<=m.index&&r.endOffset>m.index))out.push(n.data.trim())}}return out})()"""
SIZE = "CSS.highlights.get('mm-num').size"
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx, page, errors = boot(b)
    check('nothing blurred before', page.evaluate(SIZE) == 0)
    page.keyboard.press('p'); page.wait_for_timeout(1500)
    check('P turns it on', page.evaluate(SIZE) > 0)
    for v in ['home', 'spending', 'reselling', 'investing', 'data', 'owed', 'networth']:
        page.evaluate(f"location.hash='{v}'"); page.wait_for_timeout(1200)
        left = page.evaluate(LEFT); check(f'no readable numbers on {v}', not left, left[:5])
    page.keyboard.press('Shift+P'); page.wait_for_timeout(300)
    check('capital P turns it off', page.evaluate(SIZE) == 0)
    page.click('[data-act="privacy"]'); page.wait_for_timeout(300)
    check('button turns it on', page.evaluate(SIZE) > 0)
    page.reload(); page.wait_for_function(READY); page.wait_for_timeout(800)
    check('stays on after reload', page.evaluate(SIZE) > 0)
    check('no page errors', not errors, errors[:3])
    b.close()
print(f'{passed} passed, {len(fails)} failed'); sys.exit(1 if fails else 0)
