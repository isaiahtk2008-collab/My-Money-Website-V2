import fs from 'node:fs';
const idx = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const t = (n, c) => { if (!c) { console.error('FAIL', n); process.exit(1); } };
t('daily model option', /function nwModel\(D,raw,cash,cats,daily\)/.test(idx) && /dates=out/.test(idx));
t('chart lives in a shadow root', /function nwxMount\(host,X\)/.test(idx) && /host\.attachShadow\(\{mode:'open'\}\)/.test(idx));
t('listeners are cleaned up on re-render', /NWX_OFF/.test(idx) && /ac\.abort\(\)/.test(idx));
t('keeps the cash and category forms', /data-nw="cash"/.test(idx) && /data-nw="add"/.test(idx) && /k==='delfix'\)\{mmHoldConfirm\(/.test(idx));
t('keeps the history footnote', /Worked out from your whole sheet history\. Open loans count at the full amount lent in the past\./.test(idx));
t('old redundant tiles are gone', !/\['Total assets',cur\.assets/.test(idx));
t('no hard-coded 1px borders in the new block', !/border(?:-top)?:1px solid/.test(idx.slice(idx.indexOf('const NWX_CSS'), idx.indexOf('function vInvesting(){'))));
console.log('net-worth-chart: ok');
// Privacy mode: the chart sits in a shadow root, so it needs its own blur rules and has to watch the page's privacy class.
t('chart numbers blur in privacy mode', /\.pv \.big/.test(idx) && /classList\.contains\('privacy'\)/.test(idx) && /\.pv #svg\{filter:blur/.test(idx));
t('source amounts carry the amt class', /class="nwam amt"/.test(idx));
console.log('net-worth-chart privacy: ok');
// Candles replaced the old Bars and Waterfall views.
t('chart has Area, Lines and Candles only', /\['Area','Lines','Candles'\]/.test(idx) && !/Waterfall/.test(idx) && !/S\.view==='bars'/.test(idx) && !/function drawWF/.test(idx));
t('candles are green when up and red when down', /up:g\('--good'\)/.test(idx) && /const up=x\.c>=x\.o/.test(idx));
console.log('net-worth-chart candles: ok');
