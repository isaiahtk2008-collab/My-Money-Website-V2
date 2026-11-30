// Guards the minimize (minus) button placement on cards: inset matches the card's 18px padding, the title and the
// preview line leave room for it, and nothing outside the fold CSS block changed. Pure text checks on index.html.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = (html.match(/<style id="mm-fold-css">([\s\S]*?)<\/style>/) || [])[1] || '';

test('fold css block exists', () => assert.ok(css.length > 200));
test('corner buttons sit inset 18px (card padding) and 16px from the edge', () => {
  assert.match(css, /mm-fold-c-tr \.mm-fold-btn\{top:16px;right:18px\}/);
  assert.match(css, /mm-fold-c-tl \.mm-fold-btn\{top:16px;left:18px\}/);
  assert.match(css, /mm-fold-c-bl \.mm-fold-btn\{bottom:16px;left:18px\}/);
  assert.match(css, /mm-fold-c-br \.mm-fold-btn\{bottom:16px;right:18px\}/);
});
test('title and folded preview keep clear of a top button', () => {
  assert.match(css, /c-tr \.mm-fold-card > \.mm-fold-head\{padding-right:38px\}/);
  assert.match(css, /c-tl \.mm-fold-card > \.mm-fold-head\{padding-left:38px\}/);
  assert.match(css, /c-tr \.mm-folded > \.mm-fold-prev\{padding-right:38px\}/);
  assert.match(css, /c-tl \.mm-folded > \.mm-fold-prev\{padding-left:38px\}/);
});
test('everything stays scoped to html.mm-fold-on so Off looks like the original', () => {
  assert.match(css, /^\.mm-fold-btn\{display:none\}/m);
  for (const line of css.split('\n').filter(l => /\.mm-fold-btn\{[^}]*(top|right|left|bottom):/.test(l))) assert.match(line, /^html\.mm-fold-c-/);
});
