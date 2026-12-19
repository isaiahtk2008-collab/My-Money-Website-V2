import fs from 'node:fs';
const idx = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const t = (n, c) => { if (!c) { console.error('FAIL', n); process.exit(1); } };
t('settings keeps scroll', /const keepTop=d\.scrollTop;d\.innerHTML=html;d\.scrollTop=keepTop/.test(idx));
t('remove in own row', /<\/div>\$\{has\?'<div class="sec-danger">/.test(idx) && !/Update username and password':'Save username and password'}<\/button>\$\{has\?'<button class="btn sec" data-sec="remove"/.test(idx));
t('65ch caps', /\.note\{[^}]*max-width:65ch/.test(idx) && /\.card \.hint,\.empty\{max-width:65ch\}/.test(idx));
t('sales empty next step', /No completed sales in this range yet\. Try a longer range\./.test(idx));
t('networth correction confirm', /k==='delfix'\)\{mmHoldConfirm\(/.test(idx));
console.log('ui-ux-tips-money: ok');
