// Run with: node tests/light-front-end.test.mjs
// Keeps both sites light: no in-browser CSS compiler, only the icons in use are downloaded, the always-on dot
// animates cheaply, and the 7 MB screenshot reader is not fetched at sign-in.
import fs from 'node:fs';
import assert from 'node:assert';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const html = read('index.html'), app = read('finder-portal/finder-app.js');

assert(!html.includes('cdn.tailwindcss.com'), 'the Tailwind compiler must not load in the browser');
const tw = html.match(/<style id="mm-tw">([\s\S]*?)<\/style>/)[1];
// every bracket-style or numbered utility written in a class="..." has a rule somewhere on the page
const util = /^(-?(?:[pm][xytblr]?|w|h|gap|top|right|left|bottom|inset|z|space-[xy]|min-[wh]|max-[wh])-[\w.\[\]#\/%-]+|(?:text|bg|border|shadow|rounded)-\[.+)$/;
const rules = html.replace(/\\/g, '');
for (const m of html.matchAll(/class="([^"$'+<>{}]*)"/g))
  for (const c of m[1].split(/\s+/).filter(c => util.test(c))) assert(rules.includes('.' + c), 'no CSS rule for class ' + c);
assert(tw.includes('.flex{display:flex}'));

const names = html.match(/icon_names=([a-z_,]+)/)[1].split(',');
assert.deepStrictEqual(names, [...names].sort(), 'Google Fonts needs icon_names in alphabetical order');
for (const m of html.matchAll(/class="m3-icon[^"]*"[^>]*>([a-z_]+)</g)) assert(names.includes(m[1]), 'add ' + m[1] + ' to icon_names');

assert(!/@keyframes mmDot\{[^\n]*box-shadow/.test(html), 'the status dot animates opacity only');
assert(!/reportFailures\(\); idleOcr\(\)/.test(app), 'the screenshot reader is not fetched at sign-in');
assert(/S\.sendOpen = true;\s*idleOcr\(\);/.test(app), 'it is fetched when Send a lead opens');
console.log('ok - light front end');
