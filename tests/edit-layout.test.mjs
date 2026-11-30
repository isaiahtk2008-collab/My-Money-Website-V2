// Static checks for the pencil "edit layout" mode (move and resize boxes). Run: node --test tests/edit-layout.test.mjs
// The logic tests run the real pure helpers from the page. The safety tests guard the rules: it never touches the Google Sheet,
// it is stored on this device only, it can be switched off with one line, and phones are left alone.
// The browser behaviour is covered by tests/ui-edit-layout.py.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = (html.match(/<script id="mm-layout-js">([\s\S]*?)<\/script>/) || [])[1];
const css = (html.match(/<style id="mm-layout-css">([\s\S]*?)<\/style>/) || [])[1];

const J = x => JSON.parse(JSON.stringify(x));
function pure() {
  const ctx = {}; ctx.window = ctx;   // no document: the module only exposes its pure helpers
  vm.runInNewContext(js, ctx);
  return ctx.__mmLayoutPure;
}

test('the module and its styles exist exactly once', () => {
  assert.ok(js && css);
  assert.equal((html.match(/<script id="mm-layout-js">/g) || []).length, 1);
  assert.equal((html.match(/<style id="mm-layout-css">/g) || []).length, 1);
});

test('one-line off switch: ENABLED = false makes the module do nothing', () => {
  assert.ok(/var ENABLED = true;/.test(js));
  const off = js.replace('var ENABLED = true;', 'var ENABLED = false;');
  const ctx = {}; ctx.window = ctx; vm.runInNewContext(off, ctx);
  assert.equal(ctx.__mmLayoutPure, undefined);
});

test('safety: never touches the sheet, the network, the queue or the data', () => {
  const body = js.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const bad of ['sheetCall', 'fetch(', 'XMLHttpRequest', 'sendBeacon', 'APPS_SCRIPT', 'store.set', 'store.load', 'lgUrl', 'lgSecret', 'patchExpenses', 'LS.set(', 'sessionStorage'])
    assert.ok(!body.includes(bad), 'must not use ' + bad);
  assert.ok(!/\.innerHTML\s*=\s*[^'"<]/.test(body.replace(/\.innerHTML = (GRIP|SIZE|'<)/g, '')), 'only fixed markup is ever written with innerHTML');
});

test('safety: the layout is stored on this device only, under one key, and read defensively', () => {
  assert.ok(/var STORE = 'mm\.lay\.v1'/.test(js));
  const keys = [...js.matchAll(/localStorage\.(get|set|remove)Item\(([^)]*)\)/g)].map(m => m[2]);
  assert.ok(keys.length >= 2 && keys.every(k => k.startsWith('STORE')), keys.join(' / '));
  assert.ok(/try \{ store = bxParse\(localStorage\.getItem\(STORE\)\); \} catch/.test(js));
  const sync = fs.readFileSync(new URL('../apps-script.gs', import.meta.url), 'utf8');
  assert.ok(!sync.includes('mm.lay.v1'), 'not part of the synced settings (device-only, widths are tied to the screen)');
});

test('locked by default: edit mode is never saved, never restored, and only the pencil turns it on', () => {
  assert.ok(/var store = \{\}, editing = false/.test(js));
  assert.ok(!/setEditing\(true\)/.test(js) || /setEditing\(!editing\)/.test(js));
  assert.ok(!/localStorage\.setItem\([^)]*edit/i.test(js));
  assert.equal((js.match(/setEditing\(!editing\)/g) || []).length, 1, 'only the pencil toggles it on');
  assert.ok(/curView\(\) !== editView/.test(js), 'leaving the screen leaves edit mode');
  assert.ok(/e\.key === 'Escape'/.test(js));
});

test('the pencil is in the top bar, handled before the app\'s own click handler, and hidden on phones', () => {
  assert.equal((html.match(/data-act="layoutedit"/g) || []).length >= 2, true);   // markup + handler
  assert.ok(/<button class="ibtn" data-act="layoutedit"[^>]*aria-label="Edit layout"/.test(html));
  assert.ok(/addEventListener\('click',[\s\S]*?\}, true\);/.test(js), 'capture phase');
  assert.ok(/@media \(max-width:700px\)\{\[data-act="layoutedit"\]\{display:none!important\}\}/.test(css));
});

test('phones and tablets below 701px are untouched: every layout rule sits inside a min-width:701px query', () => {
  const rest = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media \(min-width:701px\)\{[\s\S]*?\n\}\n/, '').replace(/@media \(max-width:700px\)\{[^}]*\{[^}]*\}\}/, '').trim();
  assert.equal(rest, '', 'leftover rules outside the desktop query: ' + rest.slice(0, 80));
  assert.ok(/function phone\(\)/.test(js) && /clearAll\(\); if \(phone\(\)\) return;/.test(js));
});

test('css: widths use the 12-column grid with !important only on the grid switch, and borders honour the line-thickness setting', () => {
  assert.ok(/\[data-bx-grid\]\{display:grid!important;grid-template-columns:repeat\(12,minmax\(0,1fr\)\)!important/.test(css));
  assert.ok(!/(?<!var\(--ap3-w,)1px (solid|dashed)/.test(css));
  assert.ok(/\.bx-ui\{pointer-events:auto/.test(css), 'handles stay clickable inside boxes that disable pointer events');
});

test('bxSlug / bxParse / bxClean: safe against bad saved data', () => {
  const P = pure();
  assert.equal(P.bxSlug('Money in and out, last 12 months'), 'money-in-and-out-last-12-months');
  assert.equal(P.bxSlug(null), '');
  for (const bad of ['{nope', '[]', '"x"', 'null', '', '5']) assert.deepEqual(J(P.bxParse(bad)), {});
  const c = P.bxClean({ o: ['a', 'a', 5, null, 'b', 'x'.repeat(200)], w: { a: 99, b: 'wide', c: 6.4, d: 0 }, h: { a: -4, b: 5000, c: 220 } });
  assert.deepEqual(J(c.o), ['a', 'b']);
  assert.deepEqual(J(c.w), { c: 6 });
  assert.deepEqual(J(c.h), { c: 220 });
  assert.deepEqual(J(P.bxClean(null)), { o: [], w: {}, h: {} });
  assert.deepEqual(J(P.bxClean('x')), { o: [], w: {}, h: {} });
  const many = P.bxClean({ o: Array.from({ length: 500 }, (_, i) => 'id' + i) });
  assert.equal(many.o.length, 60);
});

test('bxOrder: boxes that disappeared are ignored, new boxes go last, nothing is duplicated', () => {
  const P = pure();
  assert.deepEqual(J(P.bxOrder(['c', 'a', 'gone'], ['a', 'b', 'c'])), ['c', 'a', 'b']);
  assert.deepEqual(J(P.bxOrder([], ['a', 'b'])), ['a', 'b']);
  assert.deepEqual(J(P.bxOrder(['a', 'a', 'b'], ['a', 'b'])), ['a', 'b']);
});

test('bxMove / bxStep: drag and keyboard reordering', () => {
  const P = pure();
  assert.deepEqual(J(P.bxMove(['a', 'b', 'c'], 'c', 'a')), ['c', 'a', 'b']);
  assert.deepEqual(J(P.bxMove(['a', 'b', 'c'], 'a', null)), ['b', 'c', 'a']);
  assert.deepEqual(J(P.bxMove(['a', 'b', 'c'], 'a', 'b')), ['a', 'b', 'c']);
  assert.deepEqual(J(P.bxMove(['a', 'b'], 'zzz', 'a')), ['a', 'b']);
  assert.deepEqual(J(P.bxStep(['a', 'b', 'c'], 'b', -1)), ['b', 'a', 'c']);
  assert.deepEqual(J(P.bxStep(['a', 'b', 'c'], 'a', -1)), ['a', 'b', 'c']);
  assert.deepEqual(J(P.bxStep(['a', 'b', 'c'], 'c', 1)), ['a', 'b', 'c']);
});

test('bxSpan: a box keeps its look when a row is frozen into 12 columns', () => {
  const P = pure();
  assert.equal(P.bxSpan(1000, 1000), 12);
  assert.equal(P.bxSpan(499, 1000), 6);
  assert.equal(P.bxSpan(2 * (1000 - 14) / 3, 1000), 8);       // the 2fr/1fr Home row
  assert.equal(P.bxSpan((1000 - 3 * 14) / 4, 1000), 3);        // four KPI tiles
  assert.equal(P.bxSpan(5, 1000), 1);
  assert.equal(P.bxSpan(5000, 1000), 12);
  assert.equal(P.bxSpan(100, 0), 12);
});
