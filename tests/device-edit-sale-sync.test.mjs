// Run with: node --test tests/device-edit-sale-sync.test.mjs
// Chunk 3e: the "Edit sale" plan, the old-to-new diff for the confirmation screen, the roll-back values used by Undo, and the Undo error texts.
// Loads the REAL helpers out of index.html (no copies) into a vm sandbox.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const html = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'index.html'), 'utf8');
function constLine(name) { const m = html.match(new RegExp('^const ' + name + '=.*$', 'm')); if (!m) throw new Error(name + ' not found'); return m[0]; }
function fnBlock(name) {
  const start = html.indexOf('function ' + name + '(');
  if (start < 0) throw new Error(name + ' not found');
  let i = html.indexOf('{', html.indexOf(')', start)), d = 0;
  for (; i < html.length; i++) {
    if (html[i] === '{') d++;
    else if (html[i] === '}') { d--; if (d === 0) return html.slice(start, i + 1); }
  }
  throw new Error('unbalanced braces in ' + name);
}
function between(a, b) { const s = html.indexOf(a); if (s < 0) throw new Error(a + ' not found'); const e = html.indexOf(b, s); if (e < 0) throw new Error(b + ' not found'); return html.slice(s, e); }

const ctx = vm.createContext({ console, $$: () => [], $: () => null, toast: () => {} });
const run = code => vm.runInContext(code, ctx);
run([
  constLine('clean'), constLine('numOf'), constLine('F'), constLine('C6'), constLine('YN'),
  between('const FORMS=[', '\nconst BY='), constLine('BY'),
  fnBlock('matchDeviceRows'),
  constLine('deL'), constLine('deNum'),
  'globalThis.window=globalThis; window.MMLog={BY,YN,numOf,sugList:()=>[]};',
  constLine('DE_FORM'), constLine('DE_TYPES'), constLine('DE_TABS'), constLine('deKey'),
  constLine('DE_SALE_TABS'), constLine('DE_SALE_FORM'), constLine('DE_LABEL_KEYS'),
  ...['deRowKey', 'dePlan', 'deStr', 'deInit', 'deFieldError', 'deSame', 'deCheck', 'deExpect', 'dePatch',
      'deSalePlan', 'deSaleSync', 'deDiff', 'deRevertChanges', 'deUndoErrText'].map(fnBlock),
  "function rowErrText(e){return 'ROWERR:'+((e&&e.message)||'')}",
  'let V={};'
].join('\n'));

const plain = v => JSON.parse(JSON.stringify(v));
function pcFix(){
  const b={'Row ID':'pb1','Serial Number':'BF46CA2F-011D-446B-B075-1BC8F36F5AF0','PC model':'Asus TUF Gaming FX05DT','Color':'Black','Purchase Price':350,'Bought From':'Obada','RAM':'16GB','CPU (and specs)':'x'};
  const s={'Row ID':'ps1','Device':'Asus TUF Gaming FX05DT (Black) \u2022 $350 \u2022 Obada \u2022 [6F5AF0]','IMEI Key':'6F5AF0','Sale Price':475,'Sale Date':'2026-02-19','Sold to':'Todd','Clicks on Listing':332};
  const raw={BoughtPCs:{sheet:'Form Responses - PCs',rows:[b]},SoldPCs:{sheet:'Form Responses - Sold PCs',rows:[s]}};
  const item={kind:'PC',name:'Asus',sold:true,label:s.Device,serial:b['Serial Number']};
  return {raw,item};
}
test('PC: changing the model or colour rewrites the sold row Device text', () => {
  const {raw,item}=pcFix(); ctx.raw=raw; ctx.item=item;
  ctx.pp=run('dePlan(item,raw)');
  ctx.ch={'PC model':'Asus TUF Gaming F15','Color':'Gray'};
  const r=plain(run('deSaleSync(item,pp,ch,raw)'));
  assert.equal(r.changes.Device,'Asus TUF Gaming F15 (Gray) \u2022 $350 \u2022 Obada \u2022 [6F5AF0]');
  assert.equal(r.plan.tab,'Form Responses - Sold PCs');
  assert.ok(!('IMEI Key' in r.changes));
});
test('PC: a serial change rewrites the [key] in Device but never writes IMEI Key; an unrelated change (RAM) does nothing; unsold does nothing', () => {
  const {raw,item}=pcFix(); ctx.raw=raw; ctx.item=item; ctx.pp=run('dePlan(item,raw)');
  ctx.ch={'Serial Number':'11111111-AAAA-BBBB-CCCC-DDDDDDABCDEF'};
  const r=plain(run('deSaleSync(item,pp,ch,raw)'));
  assert.ok(!('IMEI Key' in r.changes), 'IMEI Key is a sheet formula and is never written');
  assert.ok(r.changes.Device.endsWith('[ABCDEF]'));
  ctx.ch={RAM:'32GB'}; assert.equal(run('deSaleSync(item,pp,ch,raw)'),null);
  ctx.item=Object.assign({},item,{sold:false}); ctx.ch={Color:'Red'}; assert.equal(run('deSaleSync(item,pp,ch,raw)'),null);
});
test('Phone: a new IMEI updates the sale Device Label only when it held the old IMEI', () => {
  const b={'Row ID':'b1','Serial Number':'356789012345678','Phone Model':'iPhone 13'};
  const s={'Row ID':'s1','Device Label':'356789012345678','Sale Price':600,'Sale Date':'2026-10-10',"Buyer's Name":'Mia','Clicks on Listing':12};
  ctx.raw={BoughtPhones:{sheet:'Form Responses - Bought',rows:[b]},SoldPhones:{sheet:'Form Responses - Sold',rows:[s]}};
  ctx.item={kind:'Phone',name:'iPhone 13',sold:true,label:'356789012345678',specs:{IMEI:'356789012345678'}};
  ctx.pp=run('dePlan(item,raw)');
  ctx.ch={'Serial Number':'999999999999999'};
  assert.equal(plain(run('deSaleSync(item,pp,ch,raw)')).changes['Device Label'],'999999999999999');
  ctx.ch={'Phone Model':'iPhone 13 Pro'}; assert.equal(run('deSaleSync(item,pp,ch,raw)'),null);
});
