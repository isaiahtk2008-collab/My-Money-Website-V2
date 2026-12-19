// Run with: node tests/ui-ux-tips.test.mjs
// Checks the UI/UX tip changes: readable text on the accent colour, a reason under the faded Send bar, teaching empty states and a sign-out confirm.
import fs from 'node:fs'; import assert from 'node:assert/strict';
const src = fs.readFileSync(new URL('../finder-portal/finder-app.js', import.meta.url), 'utf8');
assert.match(src, /--p-ink:#06131f/, 'dark theme uses dark text on the blue accent');
assert.match(src, /\.btn\.pri\{background:var\(--p-acc\);color:var\(--p-ink,#fff\)/, 'primary button uses the ink colour');
assert.match(src, /\.slot\[aria-pressed=true\]\{[^}]*var\(--p-ink,#fff\)/, 'selected pills use the ink colour');
assert.match(src, /:host\(\.fp-embed\)\{--p-ink:var\(--accent-ink,#fff\)\}/, 'embedded dashboard keeps its own ink colour');
assert.match(src, /to unlock Send\./, 'faded Send bar says why');
assert.match(src, /out, why, btns/, 'reason line sits above the Send bar');
assert.equal((src.match(/Its status shows up here\./g) || []).length, 2, 'both no-leads messages teach');
assert.match(src, /No price changes in the last 7 days\. When a target changes/, 'price empty state teaches');
assert.match(src, /confirm\('Sign out of Finder Portal\?'\)/, 'sign out asks first');
console.log('ui-ux-tips: ok');
// Second pass: line length, Reject kept apart from the other decisions, a duplicate error that says what to do.
assert.match(src, /\.measure\{max-width:65ch\}/, 'announcement text is capped at about 65 characters');
assert.match(src, /class: 'btn bad sep'/, 'Reject sits apart from Accept');
assert.match(src, /send that one instead/, 'duplicate error says what to do');
console.log('ui-ux-tips pass 2: ok');

// pass 3: payout confirm explains why it is disabled
{
  const src = (await import('node:fs')).readFileSync(new URL('../finder-portal/finder-app.js', import.meta.url), 'utf8');
  if (!/Add the screenshot of the deposit to unlock Confirm\./.test(src) || !/aria-describedby', 'pcwhy'/.test(src)) { console.error('FAIL payout confirm reason missing'); process.exit(1); }
  console.log('ok payout confirm reason');
}
