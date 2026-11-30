// Static + logic checks for the Motion feature (smooth tab changes, drag glide, panels, Appearance > Motion). Run: node --test tests/motion.test.mjs
// Browser behaviour is covered by tests/ui-motion.py. These guard the rules: device-only, never touches the sheet, safe on tampered data,
// one-line off switch, honors reduced motion.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = (html.match(/<script id="mm-motion-js">([\s\S]*?)<\/script>/) || [])[1];
const css = (html.match(/<style id="mm-motion-css">([\s\S]*?)<\/style>/) || [])[1];
const J = x => JSON.parse(JSON.stringify(x));
function pure() { const ctx = {}; ctx.window = ctx; vm.runInNewContext(js, ctx); return ctx.__mmMotionPure; }

test('module and styles exist exactly once', () => {
  assert.ok(js && css);
  assert.equal((html.match(/<script id="mm-motion-js">/g) || []).length, 1);
  assert.equal((html.match(/<style id="mm-motion-css">/g) || []).length, 1);
});
test('one-line off switch', () => {
  assert.ok(/var ENABLED = true;/.test(js));
  const ctx = { document: { readyState: 'complete', documentElement: {} } }; ctx.window = ctx;
  vm.runInNewContext(js.replace('var ENABLED = true;', 'var ENABLED = false;'), ctx);
  assert.equal(ctx.__mmMotion, undefined);
});
test('never touches the sheet or the network, and stays on this device', () => {
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|script\.google/.test(js));
  const sync = html.match(/<script id="mm-settings-sync">[\s\S]*?var KEYS = \[([\s\S]*?)\];/)[1];
  assert.ok(!/mm\.motion/.test(sync), 'motion keys must not be in the sync list');
  assert.ok(!/mm\.motion/.test(fs.readFileSync(new URL('../apps-script.gs', import.meta.url), 'utf8')));
});
test('defaults are valid and every preset passes clean() unchanged', () => {
  const m = pure();
  assert.deepEqual(J(m.clean(null)), J({ ...m.DEF }));
  for (const [k, p] of Object.entries(m.PRESETS)) { const c = m.clean({ preset: k, ...p.v }); for (const f of Object.keys(p.v)) assert.equal(c[f], p.v[f], k + '.' + f); }
});
test('tampered or corrupt data is clamped to safe values', () => {
  const m = pure();
  const c = m.clean({ page: '<img onerror=x>', pageMs: 1e9, flipMs: -5, panelMs: 'abc', ease: 'evil', lift: {}, panel: 7, stagger: '__proto__', lite: 'no' });
  assert.equal(c.page, m.DEF.page); assert.equal(c.pageMs, 1200); assert.equal(c.flipMs, 0); assert.equal(c.panelMs, m.DEF.panelMs);
  assert.equal(c.ease, 'smooth'); assert.equal(c.lift, 'lift'); assert.equal(c.panel, 'slide'); assert.equal(c.stagger, 'subtle');
  for (const bad of [[], 'x', 5, null, undefined]) assert.deepEqual(J(m.clean(bad)), J(m.clean(null)));
});
test('every page style has keyframes that end at rest; none has none', () => {
  const m = pure();
  for (const s of ['fade', 'rise', 'drop', 'slide', 'zoom', 'zoomout', 'blur', 'tilt']) {
    const f = m.frames(s, 1); assert.equal(f.length, 2, s); assert.equal(f[1].opacity, 1); assert.ok(!f[1].transform || f[1].transform === 'none');
  }
  assert.equal(m.frames('none', 1), null);
  assert.ok(m.frames('slide', 1)[0].transform.includes('30px') && m.frames('slide', -1)[0].transform.includes('-30px'), 'slide follows direction');
});
test('FLIP: moved boxes start where they were; boxes inside a moving parent do not move twice', () => {
  const m = pure();
  assert.deepEqual(J(m.flipDelta({ left: 100, top: 50 }, { left: 300, top: 50 })), { x: -200, y: 0 });
  assert.deepEqual(J(m.flipDelta({ left: 110, top: 60 }, { left: 310, top: 60 }, { left: 100, top: 50 }, { left: 300, top: 50 })), { x: 0, y: 0 });
});
test('cascade delay is capped so big pages never feel slow', () => {
  const m = pure();
  assert.equal(m.pageDelay(3, 'off'), 0); assert.equal(m.pageDelay(2, 'subtle'), 44); assert.equal(m.pageDelay(500, 'cascade'), 360);
});
test('reduced motion is honored and the render wrapper only reacts to a tab change', () => {
  assert.ok(/prefers-reduced-motion:reduce/.test(js));
  assert.ok(/v !== prev/.test(js));
});
