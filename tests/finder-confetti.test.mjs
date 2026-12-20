// Run with: node tests/finder-confetti.test.mjs
// The scout side's confetti burst: one helper, used only for earned moments, never for requests that still wait on someone.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../finder-portal/finder-app.js', import.meta.url), 'utf8');
const body = fn => { const i = src.indexOf('function ' + fn + '('); assert.ok(i > 0, fn); return src.slice(i, i + 2600); };
// the helper: its own fixed, click-through layer, transform + opacity only, reduced motion respected, cleans itself up
const c = body('confettiFrom');
assert.match(c, /prefers-reduced-motion: reduce/); assert.match(c, /pointer-events:none/); assert.match(c, /aria-hidden/);
assert.match(c, /layer\.remove\(\)/); assert.match(c, /S\.asFinder/);
assert.doesNotMatch(c, /\b(top|left):\s*['"]?[^'",;]*\+\s*['"]px['"]\s*\}/, 'pieces are moved with transform, not left/top, in the animation');
// collecting points and instant claims burst from the pressed button; asks that need approval do not
assert.match(body('rwAct'), /if \(burstFrom\) confettiFrom\(burstFrom\)/);
assert.match(body('rwCollectBtn'), /rwAct\(box, 'reward_collect'[^)]*, b\)/);
assert.match(body('rwCollectBtn'), /b\.disabled = false/, 'a failed collect gives the button back');
assert.match(body('rwSpend'), /ask \? null : hb/);
// payouts: the request (not a repeat of an open one) and confirming the money arrived
assert.match(body('payoutAsk'), /if \(!r\.already\) confettiFrom\(go\)/);
assert.match(body('scoutConfirmPop'), /confettiFrom\(ok\)/);
// the "Money just landed" and "Goal reached" pop-ups burst from Nice (milestones along the way do not)
assert.match(body('celebrate'), /if \(burst\) confettiFrom\(ev\.currentTarget\)/); assert.match(body('celebrate'), /\{ payday: d\.at \}, true\)/); assert.match(body('celebrate'), /\{ stone: hit \}, hit >= goal\.amount\)/);
// never on a dispute or a failure
assert.doesNotMatch(body('scoutConfirmPop').split('const disputeForm')[1].split('const main')[0], /confettiFrom/);
console.log('finder-confetti ok');
