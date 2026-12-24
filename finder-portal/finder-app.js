/* Finder Portal app. Runs inside a shadow root so it never touches the page around it. Loaded by finder-portal/index.html and by the dashboard's Finders tab. */
(function () {
'use strict';
const CSS = `.fp-note{font-size:13px;margin:4px 0 0;min-height:18px}.fp-note.good{color:var(--p-ok)}.fp-note.bad{color:var(--p-bad)}.helpbtn{min-width:36px;min-height:36px;padding:4px 10px;font-weight:700;margin-right:6px}.card details{padding:8px 0;border-top:1px solid var(--p-line)}.card details:first-child{border-top:0}
:host{--p-ink:#06131f;--p-bg:#0f1419;--p-card:#18202a;--p-line:#2a3542;--p-text:#e8edf2;--p-mute:#8fa0b3;--p-acc:#4da3ff;--p-ok:#3ecf8e;--p-warn:#f5b942;--p-bad:#ff6b6b;--p-r:12px}
@media (prefers-color-scheme:light){:host{--p-ink:#fff;--p-bg:#f4f6f9;--p-card:#fff;--p-line:#d9e0e8;--p-text:#17202a;--p-mute:#5b6b7d;--p-acc:#1a73e8;--p-ok:#188a5b;--p-warn:#a86a00;--p-bad:#c62828}}
*{box-sizing:border-box}
:host{display:block;background:var(--p-bg);color:var(--p-text);font:16px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.wrap{max-width:720px;margin:0 auto;padding:16px}
header.top{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 16px;border-bottom:1px solid var(--p-line);background:var(--p-bg)}
header.top b{font-size:17px}
.tabs{display:flex;gap:6px;margin:14px 0;flex-wrap:wrap}.tabs .tab.more{display:none}#outbox:empty,#crash:empty{display:none}
.tab,.btn,.pill{border:1px solid var(--p-line);background:var(--p-card);color:var(--p-text);border-radius:999px;padding:9px 16px;font:inherit;cursor:pointer}
.tab[aria-selected=true]{background:var(--p-acc);color:#fff;border-color:var(--p-acc)}
.btn{border-radius:10px}.btn.pri{background:var(--p-acc);color:var(--p-ink,#fff);border-color:var(--p-acc)}.btn.bad{color:var(--p-bad)}.btn.ok{color:var(--p-ok)}
.btn:disabled{opacity:.5;cursor:not-allowed}
.card{background:var(--p-card);border:1px solid var(--p-line);border-radius:var(--p-r);padding:14px;margin:10px 0}
.paycard>.btn,.paybuy>.btn{width:100%;margin-top:8px}.payline{display:flex;align-items:center;gap:10px;min-height:44px;margin-top:6px}.payline>.grow{flex:1;min-width:0}.payline label{margin:0}.paysub{display:block;font-size:12px}.payline input.payamt{width:92px;flex:none;text-align:right}.paytot{border-top:1px solid var(--p-line);padding-top:8px}.paytot b{font-size:22px}.paybuy summary,.payundo summary{cursor:pointer;font-weight:700;min-height:32px;line-height:32px}.paybuy .row>*{flex:1 1 140px}
.card.click{cursor:pointer}.card.click:hover{border-color:var(--p-acc)}
label{display:block;font-size:13px;color:var(--p-mute);margin:12px 0 4px}
input,select,textarea{width:100%;background:var(--p-bg);color:var(--p-text);border:1px solid var(--p-line);border-radius:10px;padding:11px 12px;font:inherit}
input[type=checkbox],input[type=radio]{width:auto;margin-right:8px}
textarea{min-height:72px;resize:vertical}
.row{display:flex;gap:10px;flex-wrap:wrap}.row>*{flex:1 1 150px}.row>.btn.sep{flex:0 1 150px;margin-left:auto}.measure{max-width:65ch}
.card>h3:first-child{margin-top:0}
.row.between{align-items:center}.row.between>*{flex:0 0 auto}.row.between>.grow{flex:1 1 150px;margin:0}
.st{display:inline-block;border-radius:999px;padding:2px 10px;font-size:13px;border:1px solid currentColor}
.neg{display:inline-block;border-radius:999px;padding:2px 10px;font-size:13px}.neg.on{color:var(--p-ok);border:1px solid var(--p-ok)}.neg.maybe{color:var(--p-mute);border:1px dashed var(--p-mute)}
.closed{margin-top:12px}.closed>summary{cursor:pointer;min-height:44px;display:flex;align-items:center}.chipr{display:inline-block;border:1px solid var(--p-line);border-radius:999px;padding:2px 10px;font-size:13px}
.st.Pending{color:var(--p-warn)}.st.In-negotiation{color:var(--p-acc)}.st.Accepted{color:var(--p-ok)}.st.Rejected{color:var(--p-bad)}
.mute{color:var(--p-mute);font-size:14px}.msg{padding:10px 12px;border-radius:10px;margin:10px 0;border:1px solid var(--p-line)}
.msg.err{color:var(--p-bad);border-color:var(--p-bad)}.msg.good{color:var(--p-ok);border-color:var(--p-ok)}.msg.warn{color:var(--p-warn);border-color:var(--p-warn)}
.opt{display:flex;align-items:flex-start;padding:10px;border:1px solid var(--p-line);border-radius:10px;margin:6px 0;cursor:pointer}
.opt input{margin-top:4px}
input.tg[type=checkbox]{-webkit-appearance:none;appearance:none;flex:none;position:relative;width:44px;height:26px;min-height:0;padding:0;border:0;margin:2px 12px 0 0;border-radius:999px;background:var(--p-line);cursor:pointer;touch-action:manipulation;transition:background .28s ease}
.opt input.tg[type=checkbox]{margin:2px 12px 0 0}
input.tg[type=checkbox]::before{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:999px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.35);transition:left .45s cubic-bezier(.34,1.56,.64,1),width .22s cubic-bezier(.34,1.56,.64,1)}
input.tg[type=checkbox]:checked{background:var(--p-acc)}
input.tg[type=checkbox]:checked::before{left:21px}
input.tg[type=checkbox]:active::before{width:28px}
input.tg[type=checkbox]:checked:active::before{left:13px}
input.tg[type=checkbox]:focus-visible{outline:2px solid var(--p-acc);outline-offset:3px}
.btn.hold{position:relative;overflow:hidden;user-select:none;-webkit-user-select:none;touch-action:manipulation;-webkit-touch-callout:none;transition:transform .2s cubic-bezier(.34,1.56,.64,1)}
.btn.hold.holding{transform:scale(.97)}
.hold-fill{position:absolute;left:0;top:0;bottom:0;right:0;background:rgba(255,255,255,.3);transform-origin:left;transform:scaleX(0);transition:transform .35s ease;pointer-events:none}
.hold.holding .hold-fill{transition:none}
.hold-txt{position:relative}
.cdbar{height:4px;margin-top:10px;border-radius:99px;background:rgba(127,127,127,.28);overflow:hidden}
.cdbar i{display:block;height:100%;background:currentColor;opacity:.7;transform-origin:left;transform:scaleX(1);transition-property:transform;transition-timing-function:linear}
@media (prefers-reduced-motion:reduce){.tg,.tg::before,.btn.hold,.hold-fill{transition:none}.cdbar{display:none}}
.kv{display:grid;grid-template-columns:130px 1fr;gap:4px 10px;font-size:15px}.kv dt{color:var(--p-mute)}.kv dd{margin:0;overflow-wrap:anywhere}
.note{border-left:3px solid var(--p-line);padding:6px 10px;margin:8px 0}.note.private{border-color:var(--p-warn)}.note.hid{opacity:.55}
.tl{font-size:14px;margin:4px 0;color:var(--p-mute)}
.code{font:600 22px/1.2 ui-monospace,Menlo,monospace;letter-spacing:2px;padding:10px;background:var(--p-bg);border:1px dashed var(--p-acc);border-radius:10px;display:inline-block;margin:6px 0}
h2{margin:6px 0 2px;font-size:19px}h3{margin:16px 0 4px;font-size:16px}
a{color:var(--p-acc)}
.sr{position:absolute;left:-9999px}
.ava{display:inline-flex;flex:0 0 var(--ava)!important;width:var(--ava);height:var(--ava);border-radius:50%;overflow:hidden;align-items:center;justify-content:center;background:color-mix(in srgb,var(--p-acc) 22%,var(--p-card));color:var(--p-text);font-weight:700;font-size:calc(var(--ava)*.45);line-height:1;vertical-align:middle}
.ava[data-i]::before{content:attr(data-i)}
.finfo{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0;font-size:14px}.finfo .inv{font-size:16px;margin:0;padding:6px 10px;user-select:all}.finfo .btn{min-height:32px;padding:4px 12px}
.fdet{margin:8px 0}.fdet>summary{cursor:pointer;min-height:34px;display:flex;align-items:center;font-size:14px;font-weight:600}
.fgrid{display:grid;grid-template-columns:minmax(110px,max-content) 1fr;gap:4px 14px;margin:6px 0 2px;font-size:14px}.fgrid dt{color:var(--p-mute)}.fgrid dd{margin:0;overflow-wrap:anywhere}.fgrid a{color:var(--p-acc)}
.slotbtn{display:none!important}.slotbtn.on{display:flex!important}.slotbtn>.btn{flex:1}
.row>.sw{flex:0 0 32px}
.ava img{width:100%;height:100%;object-fit:cover}
.who{display:flex;align-items:center;gap:10px;min-width:0}.who>span:last-child{min-width:0;overflow-wrap:anywhere}
.pic{display:flex;align-items:center;gap:16px;margin:12px 0}.picside{flex:1;min-width:0}.picacts{gap:8px;margin-bottom:6px}.picacts>.btn{flex:0 0 auto}
#who{display:flex;align-items:center;gap:8px}
.hdrc{display:flex}.hbell{display:none}.hacct{border:0;background:none;width:32px;height:32px}.hbtn{position:relative;width:44px;height:44px;box-sizing:border-box;border-radius:50%;border:1px solid var(--p-line);background:var(--p-card);color:var(--p-text);display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer}
.hbtn.on{border-color:var(--p-acc);background:color-mix(in srgb,var(--p-acc) 22%,transparent);color:var(--p-acc)}
.hbell::before{content:'';width:24px;height:24px;background:currentColor;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0'/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0'/%3E%3C/svg%3E") center/contain no-repeat}
.hbadge{position:absolute;top:-3px;right:-3px;min-width:18px;height:18px;box-sizing:border-box;padding:0 4px;border-radius:9px;background:var(--p-acc);color:#06121f;font:700 11px/18px system-ui,sans-serif;text-align:center}.hbadge[hidden]{display:none}
.acctscrim{position:fixed;inset:0;z-index:14;background:rgba(0,0,0,.5)}
.acctmenu{position:absolute;right:12px;top:calc(100% + 4px);width:250px;max-width:calc(100vw - 24px);box-sizing:border-box;z-index:16;background:var(--p-card);border:1px solid var(--p-line);border-radius:18px;padding:6px;box-shadow:0 12px 32px rgba(0,0,0,.5)}
.amr{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;padding:0 12px;border:0;border-radius:12px;background:none;color:var(--p-text);font:inherit;font-size:15px;font-weight:500;text-align:left;cursor:pointer}.amr:hover,.amr:focus-visible{background:color-mix(in srgb,var(--p-acc) 14%,transparent)}.amr.out{color:var(--p-bad)}
.achip{margin-left:auto;padding:2px 9px;border-radius:10px;background:var(--p-acc);color:#06121f;font-size:12px;font-weight:700}.achip[hidden]{display:none}
.acctmenu hr{border:0;border-top:1px solid var(--p-line);margin:4px 8px}
@media (max-width:700px){#who.newhdr .hbell{display:inline-flex}#who.newhdr .hdrc{gap:8px}#who.newhdr .hacct{border:1px solid var(--p-line);background:var(--p-card);width:44px;height:44px}#who.newhdr .helpbtn,#who.fin>.btn{display:none}#who.newhdr .whoname{max-width:min(84px,18vw);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}}
@media (prefers-reduced-motion:no-preference){.hbtn{transition:background-color .28s,border-color .28s,transform .16s cubic-bezier(.34,1.56,.64,1)}.hbtn:active{transform:scale(.94)}}
/* inside the dashboard: use its colours, drop the page chrome */
:host(.fp-embed){--p-bg:transparent;--p-card:var(--surface2,#18202a);--p-line:var(--line,#2a3542);--p-text:var(--ink,#e8edf2);--p-mute:var(--muted,#8fa0b3);--p-acc:var(--accent,#4da3ff);--p-ok:var(--good,#3ecf8e);--p-warn:var(--warn,#f5b942);--p-bad:var(--bad,#ff6b6b);font:inherit}
:host(.fp-embed) header.top{border-bottom:0;padding:0 0 8px;justify-content:flex-end}
:host(.fp-embed) header.top b{display:none}
:host(.fp-embed) header.top{position:static;backdrop-filter:none;background:transparent}
:host(.fp-embed) .wrap{max-width:760px;padding:4px 0 16px}
:host(.fp-embed) .tab[aria-selected=true],:host(.fp-embed) .btn.pri{color:var(--accent-ink,#fff)}
/* calendar */
.cal{border:1px solid var(--p-line);border-radius:var(--p-r);padding:10px;margin:8px 0;background:var(--p-card)}
.cal-h{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}.cal-h b{font-size:16px}
.cal-h button{border:1px solid var(--p-line);background:transparent;color:var(--p-text);border-radius:10px;width:40px;height:36px;font:inherit;cursor:pointer}.cal-h button:disabled{opacity:.3;cursor:default}
.cal-g{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}
.cal-w{font-size:12px;color:var(--p-mute);text-align:center;padding:2px 0}
.cal-d{height:44px;border-radius:10px;border:1px solid transparent;background:transparent;color:var(--p-mute);font:inherit;opacity:.45}
.cal-d.on{opacity:1;color:var(--p-text);border-color:var(--p-acc);cursor:pointer;font-weight:600}
.cal-d.sel{background:var(--p-acc);border-color:var(--p-acc);color:#fff}
.slots{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}
.band{margin:10px 0 4px}.band .bl{font-size:13px;color:var(--p-mute);margin-bottom:2px}.band .slots{margin:4px 0}
.gb{padding:10px 14px;border-radius:10px;background:color-mix(in srgb,var(--p-line) 45%,transparent);color:var(--p-mute);font-size:14px}
/* schedule screen (admin) and the scout time picker */
.sc-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap}.sc-actions{margin:0;flex-wrap:nowrap}.sc-actions .btn{white-space:nowrap}
.sc-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:12px 0}
.sc-tile{border:1px solid var(--p-line);background:var(--p-card);border-radius:14px;padding:12px 14px}.sc-tile small{display:block;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--p-mute)}.sc-tile b{display:block;font-size:20px;margin-top:2px}
.sc-wk{display:grid;grid-template-columns:86px 1fr;gap:6px 10px;align-items:center;margin-top:10px}
.sc-day{text-align:left;background:none;border:0;color:var(--p-text);font:inherit;font-size:14px;padding:6px 0;cursor:pointer;min-height:36px;white-space:nowrap}.sc-day[aria-pressed=true]{color:var(--p-acc)}
.sc-bar{position:relative;height:30px;border-radius:8px;border:1px solid var(--p-line);background:rgba(62,207,142,.2);overflow:hidden}
.sc-bar[data-sel=true]{box-shadow:0 0 0 2px var(--p-acc)}
.sc-bar i{position:absolute;top:0;bottom:0;font-style:normal;font-size:11px;display:flex;align-items:center;justify-content:center;color:var(--p-mute);white-space:nowrap;overflow:hidden}
.sc-hatch{background:repeating-linear-gradient(135deg,#2b3646,#2b3646 6px,#243040 6px,#243040 12px)}.sc-off{background:#141a22}.sc-book{background:#4da3ff;border-radius:4px}.sc-pad{background:rgba(77,163,255,.38)}.sc-far{background:rgba(255,107,107,.45)}
.sc-selbox{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:12px;padding:10px 12px;border:1px solid var(--p-line);border-radius:12px;background:color-mix(in srgb,var(--p-line) 25%,transparent)}
.sc-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid var(--p-line)}.sc-row.click{cursor:pointer}.sc-right{display:flex;flex-direction:column;align-items:flex-end;gap:4px}
.sc-step{display:flex;align-items:center;gap:6px}.sc-step b{min-width:76px;text-align:center}.sc-step .btn{width:40px;padding:0}
.sc-pills{display:flex;gap:6px;overflow-x:auto;padding:6px 0}.sc-pill{flex:0 0 auto;width:50px;display:flex;flex-direction:column;align-items:center;padding:6px 0;border-radius:12px;line-height:1.2}.sc-pill small{font-size:11px}
.sc-rev{display:flex;gap:10px;padding:10px 0;border-top:1px solid var(--p-line)}.sc-badge{font-size:11px;font-weight:700;padding:2px 8px;border-radius:99px;flex:none;align-self:flex-start;border:1px solid}
.sc-ready{color:var(--p-ok)}.sc-check{color:var(--p-warn)}.sc-skip{color:var(--p-mute)}
.btn.faded{opacity:.55}.seg2{display:flex;gap:6px;margin-top:10px}
.sc-place{display:flex;align-items:center;gap:8px}.sc-tag{font-size:11px;font-weight:700;color:var(--p-ok)}
.sc-soon{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;margin:8px 0}.sc-soon .slot{border-radius:12px;text-align:left;padding:10px 12px;line-height:1.3}.sc-soon small{display:block;color:var(--p-mute);font-size:12px}.sc-soon .slot[aria-pressed=true] small{color:inherit;opacity:.85}
.sc-strip{display:flex;gap:8px;overflow-x:auto;padding:6px 2px 10px}.sc-d{flex:0 0 auto;width:58px;border:1px solid var(--p-line);background:var(--p-card);color:var(--p-text);border-radius:12px;padding:6px 0;font:inherit;text-align:center;cursor:pointer;line-height:1.25}.sc-d small{display:block;font-size:11px;color:var(--p-mute)}.sc-d[aria-pressed=true]{border-color:var(--p-acc);background:color-mix(in srgb,var(--p-acc) 18%,transparent)}.sc-d:disabled{border-style:dashed;cursor:default;opacity:.7}
.sc-bottom{display:none}
@media (max-width:640px){.sc-wk{grid-template-columns:70px 1fr}.sc-actions{display:none}.sc-bottom{display:flex;gap:8px;position:sticky;bottom:calc(8px + env(safe-area-inset-bottom));z-index:5;padding:10px;margin-top:12px;border:1px solid var(--p-line);border-radius:14px;background:var(--p-card)}.sc-bottom .btn{flex:1;white-space:nowrap}.sc-bottom .btn.pri{flex:2}}
@media (prefers-reduced-motion:no-preference){.sc-bar i,.sc-d{transition:background-color .28s,border-color .28s}}
.slot{border:1px solid var(--p-line);background:var(--p-card);color:var(--p-text);border-radius:999px;padding:9px 16px;font:inherit;cursor:pointer}
.slot[aria-pressed=true]{background:var(--p-acc);border-color:var(--p-acc);color:var(--p-ink,#fff)}
.pttiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:0 0 8px}.pttile{display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:18px 14px;min-height:96px;background:var(--p-card);border:1px solid var(--p-line);border-radius:var(--p-r);color:var(--p-text);font:inherit;text-align:left;cursor:pointer}.pttile b{font-size:17px}.pttile:active,.pttile:hover{border-color:var(--p-acc)}.ptttl{font-size:16px}.ptg{margin:0 0 8px;padding:0!important;border:1px solid var(--p-line)!important;background:var(--p-card);border-radius:var(--p-r);overflow:hidden}.ptg>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:10px;min-height:var(--p-tap,44px);padding:8px 14px}.ptg>summary::-webkit-details-marker{display:none}.ptkind>summary{font-weight:600}.ptchev{width:8px;height:8px;border-right:2px solid var(--p-mute);border-bottom:2px solid var(--p-mute);transform:rotate(-45deg);transition:transform .15s;flex:none;margin:0 4px}.ptg[open]>summary>.ptchev{transform:rotate(45deg)}.ptcnt{font-size:12px;color:var(--p-mute);border:1px solid var(--p-line);border-radius:999px;padding:1px 9px}.ptupd{font-size:12px;color:var(--p-warn);border:1px solid var(--p-warn);border-radius:999px;padding:1px 9px}.ptbody{padding:0 10px 4px}.ptbrand{background:transparent}.ptmodels{padding:0 8px 8px}.ptmodels .card{margin:8px 0 0}.pttools{display:flex;align-items:center;gap:8px;margin:8px 0}.pttools .btn{min-height:34px;padding:4px 12px;font-size:14px}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.chip{border:1px solid var(--p-line);background:transparent;color:var(--p-text);border-radius:999px;padding:6px 12px;font:inherit;font-size:14px;cursor:pointer}.chip[aria-pressed=true]{background:var(--p-acc);border-color:var(--p-acc);color:#fff}
.toast{position:fixed;left:50%;transform:translateX(-50%);bottom:max(16px,env(safe-area-inset-bottom));z-index:50;max-width:min(92vw,520px);display:flex;gap:14px;align-items:center;background:#1f2933;color:#f1f5f9;border-radius:12px;padding:12px 16px;box-shadow:0 6px 24px rgba(0,0,0,.35)}.toast button{background:transparent;border:0;color:#8ab4f8;font:inherit;font-weight:600;cursor:pointer;padding:4px 8px}
.bar{position:sticky;bottom:0;background:var(--p-card);border:1px solid var(--p-line);border-radius:var(--p-r);padding:10px;margin:10px 0;z-index:5}
.step{display:flex;align-items:flex-start;margin:8px 0 2px}.step>div{flex:1;text-align:center;position:relative;font-size:12px;color:var(--p-mute)}.step>div:before{content:'';display:block;width:16px;height:16px;border-radius:50%;border:2px solid var(--p-line);background:var(--p-bg);margin:0 auto 4px;position:relative;z-index:1}
.step>div:after{content:'';position:absolute;top:7px;left:calc(-50% + 8px);right:calc(50% + 8px);height:2px;background:var(--p-line)}.step>div:first-child:after{display:none}
.step>div.on{color:var(--p-text)}.step>div.on:before{background:var(--p-ok);border-color:var(--p-ok)}.step>div.on:after{background:var(--p-ok)}.step>div.now:before{box-shadow:0 0 0 4px color-mix(in srgb,var(--p-ok) 25%,transparent)}.step>div.bad:before{background:var(--p-bad);border-color:var(--p-bad)}.step>div.bad{color:var(--p-bad)}
.auto{border-color:var(--p-ok)!important;box-shadow:0 0 0 1px var(--p-ok)}.need{border-color:#d99a00!important;box-shadow:0 0 0 1px #d99a00}
.bars{margin:6px 0}.bars .br{display:grid;grid-template-columns:96px 1fr 44px;gap:8px;align-items:center;font-size:14px;margin:5px 0}.bars .tr{height:10px;border-radius:6px;background:var(--p-line);overflow:hidden}.bars .tr i{display:block;height:100%;background:var(--p-acc);border-radius:6px}

/* ---- Phase 3 design layer: tonal surfaces, scale, motion, focus, navigation ---- */
:host{--p-r2:16px;--p-r3:28px;--p-e1:0 1px 2px rgba(0,0,0,.18),0 1px 3px rgba(0,0,0,.12);--p-e2:0 2px 6px rgba(0,0,0,.2),0 4px 14px rgba(0,0,0,.14);--p-pad:14px;--p-tap:44px}
:host([data-dens=compact]){--p-pad:9px;--p-tap:36px}
@media (prefers-color-scheme:light){:host{--p-e1:0 1px 2px rgba(20,30,50,.08),0 1px 3px rgba(20,30,50,.06);--p-e2:0 2px 6px rgba(20,30,50,.1),0 6px 18px rgba(20,30,50,.08)}}
:host(:not(.fp-embed)[data-theme=dark]){--p-bg:#0f1419;--p-card:#18202a;--p-line:#2a3542;--p-text:#e8edf2;--p-mute:#9aabbd;--p-ok:#3ecf8e;--p-warn:#f5b942;--p-bad:#ff6b6b}
:host(:not(.fp-embed)[data-theme=light]){--p-ink:#fff;--p-bg:#f4f6f9;--p-card:#fff;--p-line:#d9e0e8;--p-text:#17202a;--p-mute:#566678;--p-ok:#188a5b;--p-warn:#a86a00;--p-bad:#c62828}
:host(:not(.fp-embed)[data-acc=blue][data-theme=dark]),:host(:not(.fp-embed)[data-acc=blue]:not([data-theme=light])){--p-acc:#4da3ff}
:host(:not(.fp-embed)[data-acc=green]),:host(:not(.fp-embed)[data-acc=purple]),:host(:not(.fp-embed)[data-acc=orange]),:host(:not(.fp-embed)[data-acc=pink]){--p-ink:#fff}:host(.fp-embed){--p-ink:var(--accent-ink,#fff)}:host(:not(.fp-embed)[data-acc=green]){--p-acc:#188a5b}:host(:not(.fp-embed)[data-acc=purple]){--p-acc:#7c4dff}:host(:not(.fp-embed)[data-acc=orange]){--p-acc:#c25e00}:host(:not(.fp-embed)[data-acc=pink]){--p-acc:#d81b60}
.card{border-radius:var(--p-r2);padding:var(--p-pad);box-shadow:var(--p-e1);transition:box-shadow .18s,border-color .18s,transform .18s}
.card.click:hover{box-shadow:var(--p-e2);transform:translateY(-1px)}
.btn,.tab,.chip,.slot{min-height:var(--p-tap);transition:background .15s,border-color .15s,box-shadow .15s}
.btn:hover:not(:disabled),.tab:hover,.chip:hover{border-color:var(--p-acc)}
.btn.pri{box-shadow:var(--p-e1)}
:focus-visible{outline:3px solid var(--p-acc);outline-offset:2px;border-radius:8px}
input:focus-visible,select:focus-visible,textarea:focus-visible{outline-offset:0;border-color:var(--p-acc)}
header.top{position:sticky;top:0;z-index:15;backdrop-filter:blur(8px);background:color-mix(in srgb,var(--p-bg) 88%,transparent)}
h2{font-size:22px;font-weight:600}h3{font-size:17px;font-weight:600}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important;scroll-behavior:auto!important}}
:host(:not(.fp-embed)){min-height:100vh;min-height:100dvh}
/* loading skeletons */
.skel{height:58px;border-radius:var(--p-r2);margin:10px 0;background:linear-gradient(90deg,var(--p-card) 25%,color-mix(in srgb,var(--p-line) 70%,var(--p-card)) 50%,var(--p-card) 75%);background-size:200% 100%;animation:sk 1.3s linear infinite;border:1px solid var(--p-line)}
@keyframes sk{from{background-position:200% 0}to{background-position:-200% 0}}
/* overview tiles */
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:10px;margin:10px 0}
.tile{text-align:left;border:1px solid var(--p-line);background:var(--p-card);color:var(--p-text);border-radius:var(--p-r2);padding:12px 14px;font:inherit;cursor:pointer;box-shadow:var(--p-e1);min-height:76px}
.tile b{display:block;font-size:28px;line-height:1.1;font-weight:600}.tile span{font-size:13px;color:var(--p-mute)}
.tile[aria-pressed=true]{border-color:var(--p-acc);box-shadow:0 0 0 2px var(--p-acc)}
.tile i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:var(--p-text)}
.tile i.Pending{background:var(--p-warn)}.tile i.In-negotiation{background:var(--p-acc)}.tile i.Accepted,.tile i.Bought{background:var(--p-ok)}.tile i.Rejected{background:var(--p-bad)}
.tiles.mine{grid-template-columns:repeat(3,minmax(0,1fr))}@media (max-width:500px){.tiles.mine{grid-template-columns:repeat(2,minmax(0,1fr))}}
.ranges{display:flex;gap:6px;margin:10px 0}.ranges .slot{flex:1}
.sw{display:inline-block;width:32px;height:32px;border-radius:50%;border:2px solid var(--p-line);cursor:pointer;padding:0}.sw[aria-pressed=true]{box-shadow:0 0 0 3px var(--p-card),0 0 0 5px var(--p-text)}
.tiles.qt{grid-template-columns:repeat(6,minmax(0,1fr))}.expl{font-size:12.5px;color:var(--p-mute);margin-top:2px}.expl.soon{color:var(--p-warn);font-weight:600}
.dbk{display:block;position:relative;padding-left:14px;margin-top:4px}.dbk::before{content:'\\2022';position:absolute;left:2px}.rw-all{width:100%;margin-bottom:8px}.dbk+.mute{margin-top:6px}.pay-ask .gbar{margin-top:4px}
.amore,.amenu,.amscrim{display:none}
/* navigation: left rail on desktop, bottom bar on phones (not when embedded in the dashboard) */
@media (min-width:900px){
:host(:not(.fp-embed)) .wrap{max-width:1040px}
:host(:not(.fp-embed)) #app.auth{display:block;max-width:440px;margin:0 auto}
:host(:not(.fp-embed)) #app{display:grid;grid-template-columns:200px minmax(0,1fr);column-gap:24px;align-items:start}
:host(:not(.fp-embed)) #app>*{grid-column:2}
:host(:not(.fp-embed)) #app>.tabs{grid-column:1;grid-row:1 / span 30;position:sticky;top:72px;flex-direction:column;margin:0;gap:4px}
:host(:not(.fp-embed)) #app>.tabs .tab{border:0;background:transparent;border-radius:999px;text-align:left}
:host(:not(.fp-embed)) #app>.tabs .tab:hover{background:var(--p-card)}
:host(:not(.fp-embed)) #app>.tabs .tab[aria-selected=true]{background:color-mix(in srgb,var(--p-acc) 20%,transparent);color:var(--p-text);font-weight:600}
}
@media (max-width:700px){
:host(:not(.fp-embed)) #app>.tabs{position:fixed;left:0;right:0;bottom:0;z-index:30;margin:0;padding:6px 8px calc(6px + env(safe-area-inset-bottom));background:var(--p-card);border-top:1px solid var(--p-line);flex-wrap:nowrap;overflow-x:auto;gap:2px;box-shadow:0 -2px 10px rgba(0,0,0,.15)}
:host(:not(.fp-embed)) #app>.tabs .tab{border:0;background:transparent;flex:1 0 auto;min-width:76px;padding:8px 10px;font-size:13px;border-radius:14px;text-align:center}
:host(:not(.fp-embed)) #app>.tabs .tab[aria-selected=true]{background:color-mix(in srgb,var(--p-acc) 22%,transparent);color:var(--p-text);font-weight:600}
:host(:not(.fp-embed)) .wrap{padding-bottom:88px}
:host(:not(.fp-embed)) #app>.tabs:not(.fbar) .tab{flex:1 0 auto;min-width:64px;min-height:44px;padding:8px 10px;white-space:nowrap}
:host(:not(.fp-embed)) #app>.tabs.fbar .tab.sec{display:none}
:host(:not(.fp-embed)) #app>.tabs.abar .tab.amor{display:none}
:host(:not(.fp-embed)) .amore{display:block;flex:1 0 auto;min-width:64px;min-height:44px;border:0;border-radius:14px;background:transparent;color:var(--p-text);font:inherit;font-size:13px;cursor:pointer}
:host(:not(.fp-embed)) .amore[data-on]{background:color-mix(in srgb,var(--p-acc) 22%,transparent);font-weight:600}
:host(:not(.fp-embed)) .amscrim{display:block;position:fixed;inset:0;z-index:61;border:0;padding:0;background:rgba(0,0,0,.45)}
:host(:not(.fp-embed)) .amenu{display:flex;flex-direction:column;position:fixed;right:8px;bottom:calc(68px + env(safe-area-inset-bottom));z-index:62;min-width:210px;max-height:70vh;overflow:auto;padding:6px;background:var(--p-card);border:1px solid var(--p-line);border-radius:16px;box-shadow:0 8px 28px rgba(0,0,0,.4)}
:host(:not(.fp-embed)) .amenu button{min-height:44px;padding:0 14px;border:0;border-radius:10px;background:transparent;color:var(--p-text);font:inherit;text-align:left;cursor:pointer}
:host(:not(.fp-embed)) .amenu button[aria-current=page]{background:color-mix(in srgb,var(--p-acc) 22%,transparent);font-weight:600}
:host(:not(.fp-embed)) #app>.tabs.fbar .tab{flex:1 1 0;min-width:0;min-height:56px;padding:6px 2px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;white-space:nowrap;font-size:12px;font-weight:500;color:var(--p-mute);background:none;border-radius:0}
:host(:not(.fp-embed)) #app>.tabs.fbar .tab::before{content:'';display:block;width:24px;height:24px;margin:9px 0 6px;background:currentColor;-webkit-mask:var(--ic) center/contain no-repeat;mask:var(--ic) center/contain no-repeat}
:host(:not(.fp-embed)) #app>.tabs.fbar .tab[data-tab=home]{--ic:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'/%3E%3C/svg%3E")}:host(:not(.fp-embed)) #app>.tabs.fbar .tab[data-tab=mine]{--ic:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01'/%3E%3C/svg%3E")}:host(:not(.fp-embed)) #app>.tabs.fbar .tab[data-tab=earn]{--ic:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='3' y='6' width='18' height='13' rx='2'/%3E%3Cpath d='M3 10h18M16 14.5h2'/%3E%3C/svg%3E")}:host(:not(.fp-embed)) #app>.tabs.fbar .tab[data-tab=rewards]{--ic:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z'/%3E%3C/svg%3E")}
:host(:not(.fp-embed)) #app>.tabs.fbar .tab[aria-selected=true]{color:var(--p-acc);font-weight:700;}
:host(:not(.fp-embed)) #app>.tabs.fbar .tab{position:relative}:host(:not(.fp-embed)) #app>.tabs.fbar .tab::before{position:relative;z-index:1}
:host(:not(.fp-embed)) #app>.tabs.fbar .tab[aria-selected=true]::after{content:'';position:absolute;top:6px;left:50%;width:52px;height:30px;margin-left:-26px;border-radius:15px;background:color-mix(in srgb,var(--p-acc) 22%,transparent)}
:host(:not(.fp-embed)) .toast{bottom:calc(76px + env(safe-area-inset-bottom))}
:host(:not(.fp-embed)) .bar{bottom:72px}
.kv{grid-template-columns:104px 1fr}
}
/* ---- inside the dashboard: same shapes as the dashboard's own cards, chips, buttons and fields. Its theme variables (colours, outline, roundness) reach in here. ---- */
.row>.st{flex:0 0 auto;align-self:center}
.row>span.row{flex:1 1 auto;flex-wrap:nowrap;align-items:center;min-width:0}.row>span.row>*{flex:0 1 auto}
:host(.fp-embed){--p-card:var(--surface,#161a21);--p-r:calc(12px * var(--ap3-rf,1));--p-r2:calc(20px * var(--ap3-rf,1));--p-e1:var(--shadow,none);--p-e2:var(--shadow,none);--p-edge:var(--ap3-w,1px) solid var(--ap3-lc,var(--line,#2a303b));--p-tap:36px;font-size:14px;line-height:1.5;font-feature-settings:"tnum" 1}
:host(.fp-embed) .wrap{max-width:1100px;margin:0;padding:0 0 24px}
:host(.fp-embed) header.top{display:none}
:host(.fp-embed) .fpbar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin:0 0 14px}
:host(.fp-embed) .fpbar .tabs{display:flex;flex-wrap:nowrap;gap:6px;margin:0;padding:2px;overflow-x:auto;max-width:100%;scrollbar-width:none}
:host(.fp-embed) .fpwho{display:flex;gap:10px;align-items:center;margin-left:auto;color:var(--p-mute);font-size:12.5px;font-weight:600}
:host(.fp-embed) :is(.tab,.chip,.slot){min-height:32px;height:auto;padding:5px 13px;border-radius:calc(18px * var(--ap3-rf,1));border:var(--p-edge);background:var(--p-card);color:var(--p-mute);font-weight:600;font-size:13px;white-space:nowrap;box-shadow:none}
:host(.fp-embed) :is(.tab[aria-selected=true],.chip[aria-pressed=true],.slot[aria-pressed=true]){background:var(--accent-soft,#16294a);color:var(--accent,#7fb0ff);border-color:var(--accent,#7fb0ff)}
:host(.fp-embed) .btn{min-height:36px;padding:6px 16px;border:0;border-radius:var(--p-r);background:var(--surface2,#1f242d);color:var(--p-text);font-weight:700;font-size:13.5px;box-shadow:none}
:host(.fp-embed) .btn:hover:not(:disabled){filter:brightness(1.1)}
:host(.fp-embed) .btn.pri{background:var(--p-acc);color:var(--accent-ink,#fff)}
:host(.fp-embed) .btn.bad{background:var(--bad-soft,transparent);color:var(--p-bad)}
:host(.fp-embed) .btn.ok{background:var(--good-soft,transparent);color:var(--p-ok)}
:host(.fp-embed) .fpwho .btn{min-height:32px;padding:4px 12px}
:host(.fp-embed) .card{border:var(--p-edge);padding:18px;margin:0 0 14px}
:host(.fp-embed) .card.click:hover{border-color:var(--p-acc);transform:none}
:host(.fp-embed) :is(h2,h3){font-weight:700;letter-spacing:-.01em;font-size:15px}
:host(.fp-embed) label{font-size:12.5px;font-weight:600;margin:12px 0 5px}
:host(.fp-embed) :is(input,select,textarea):not([type=checkbox]):not([type=radio]){min-height:42px;padding:9px 12px;border:var(--p-edge);border-radius:var(--p-r);background:var(--bg,#0e1116)}
:host(.fp-embed) :is(input,select,textarea):focus{outline:2px solid var(--p-acc);outline-offset:1px}
:host(.fp-embed) input:is([type=checkbox],[type=radio]){accent-color:var(--p-acc)}
:host(.fp-embed) .opt{gap:4px;margin:0;padding:12px 14px;border:var(--p-edge);border-radius:var(--p-r);background:var(--bg,#0e1116);color:var(--p-text);font-weight:400}
:host(.fp-embed) .opt:has(input:checked){border-color:var(--p-acc);background:var(--accent-soft,#16294a)}
:host(.fp-embed) .opt .mute{font-size:12.5px}
:host(.fp-embed) .msg{border:0;border-radius:var(--p-r);background:var(--surface2,#1f242d);font-size:13px;font-weight:600}
:host(.fp-embed) .msg.err{background:var(--bad-soft,var(--surface2))}:host(.fp-embed) .msg.good{background:var(--good-soft,var(--surface2))}:host(.fp-embed) .msg.warn{background:var(--warn-soft,var(--surface2))}
:host(.fp-embed) .st{border:0;padding:2px 9px;font-size:12px;font-weight:700;background:color-mix(in srgb,currentColor 14%,transparent)}
:host(.fp-embed) .tiles{grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:14px;margin:0 0 14px}
:host(.fp-embed) .tile{border:var(--p-edge);padding:14px 16px;display:flex;flex-direction:column-reverse;justify-content:flex-end;gap:6px}
:host(.fp-embed) .tile b{font-size:28px;font-weight:800;letter-spacing:-.03em}
:host(.fp-embed) .tile span{font-size:12.5px;font-weight:600}
:host(.fp-embed) .tile[aria-pressed=true]{border-color:var(--p-acc);box-shadow:0 0 0 1px var(--p-acc);background:var(--accent-soft,var(--p-card))}
:host(.fp-embed) .ranges{justify-content:flex-start;margin:0 0 14px}:host(.fp-embed) .ranges .slot{flex:0 0 auto}
:host(.fp-embed) .leads{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(320px,100%),1fr));gap:14px}
:host(.fp-embed) .leads .card{margin:0}
:host(.fp-embed) .lead-form{border:var(--p-edge);border-radius:var(--p-r2);background:var(--p-card);box-shadow:var(--p-e1);padding:18px}
:host(.fp-embed) .lead-form>label:first-child{margin-top:0}
:host(.fp-embed) .types{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}
:host(.fp-embed) .fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));column-gap:14px;align-items:end}
:host(.fp-embed) .fields>:is(h3,.wide),:host(.fp-embed) .fields>div:has(>#ml){grid-column:1/-1}
:host(.fp-embed) .fields>div:empty{display:none}
:host(.fp-embed) .lead-form>.opt{margin-top:16px}
:host(.fp-embed) .lead-form>.row>*{flex:0 0 auto;min-width:140px;min-height:42px}
@media (max-width:700px){:host(.fp-embed) .card,:host(.fp-embed) .lead-form{padding:14px}:host(.fp-embed) .tiles{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}:host(.fp-embed) .lead-form>.row>*{flex:1 1 140px}:host(.fp-embed) .btn{min-height:42px}:host(.fp-embed) :is(.tab,.chip,.slot){min-height:40px}}
.selbar{position:sticky;bottom:16px;z-index:6;display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:14px 0 0;padding:10px;background:var(--p-card);border:1px solid var(--p-line);border-radius:20px;box-shadow:0 10px 30px rgba(0,0,0,.4)}
.selbar[hidden],.sellink[hidden]{display:none}
.selhead{display:flex;align-items:center;gap:10px;padding-left:6px}.selcount{font-size:14px;white-space:nowrap}
.sellink{background:none;border:0;padding:6px 2px;font:inherit;font-size:12.5px;font-weight:600;color:var(--p-mute);text-decoration:underline;cursor:pointer;white-space:nowrap}
.selx{order:-1;width:30px;height:30px;border-radius:50%;border:0;background:transparent;color:var(--p-text);font:inherit;font-size:20px;line-height:1;cursor:pointer}.selx:hover{background:rgba(127,127,127,.2)}
.selbar .selwhy{flex:1 1 180px;width:auto;min-width:0}
.selacts{display:flex;gap:8px}.selacts .btn{white-space:nowrap}
.card.click:has(.selbox:checked){border-color:var(--p-acc)}
:host(.fp-embed) .selbar{border:var(--p-edge);border-radius:var(--p-r2);background:var(--surface,#161a21)}
:host(.fp-embed) .selbar .selwhy{min-height:38px;padding:7px 14px}
:host(:not(.fp-embed)) .selbar{bottom:72px}
@media (max-width:700px){.selhead{flex:1 1 100%}.selx{order:0;margin-left:auto}.selbar .selwhy{flex-basis:100%}.selacts{flex:1 1 100%}.selacts .btn{flex:1}:host(.fp-embed) .selbar{position:fixed;left:10px;right:10px;margin:0;bottom:calc(84px + env(safe-area-inset-bottom,0px))}:host(.fp-embed) div:has(>.selbar:not([hidden])){padding-bottom:190px}}
.qtools{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}.qtools .qsearch{flex:1 1 180px;width:auto}.qtools .qsort{width:auto}
.card.lead{display:flex;align-items:center;gap:12px}.lead .selbox,.selgap{flex:0 0 18px;margin:0}.leadtext{flex:1;min-width:0;overflow-wrap:anywhere}.leadprice{text-align:right;white-space:nowrap}
.card.lead.cur{border-color:var(--p-acc);box-shadow:0 0 0 1px var(--p-acc)}
.qchips{flex-wrap:nowrap;overflow-x:auto}.qchips .tab{flex:0 0 auto;white-space:nowrap}.qchips small{margin-left:6px;font-size:12px;font-weight:700;opacity:.75}
.qlist{display:flex;flex-direction:column;gap:6px;margin:0 0 12px}.qitem{border:1px solid var(--p-line);border-radius:16px;background:var(--p-card)}.qitem.open{border-color:var(--p-text)}
.qhead{display:flex;align-items:center;gap:12px;min-height:60px;padding:8px 14px;cursor:pointer}.qhead .selbox{flex:0 0 18px;width:18px;margin:0}.qhead .leadprice{font-size:14px}
.qdot{flex:0 0 10px;height:10px;margin:0 4px;border-radius:50%;background:var(--p-mute)}.qdot.Pending{background:var(--p-warn)}.qdot.In-negotiation{background:var(--p-acc)}.qdot.Accepted{background:var(--p-ok)}.qdot.Rejected{background:var(--p-bad)}
.qbody{display:flex;flex-direction:column;gap:10px;padding:0 14px 14px}.qbody .dockacts{margin:0}.qbody .dockacts .btn{min-height:44px}.qbody .qerr:empty{display:none}
.verdict{font-size:12px;font-weight:700}.verdict.under{color:var(--p-ok)}.verdict.over{color:var(--p-bad)}.verdict.none{color:var(--p-mute);font-weight:400}
.keys{font-size:12px}
.dock{position:fixed;top:0;right:0;bottom:0;width:var(--fp-w,360px);z-index:40;display:flex;flex-direction:column;background:var(--p-card);border-left:1px solid var(--p-line)}
:host(.fp-embed) .dock{background:var(--surface,#161a21);border-left:var(--p-edge)}
.grip{position:absolute;left:-4px;top:0;bottom:0;width:9px;cursor:col-resize;touch-action:none;z-index:2}.grip:hover,.grip.drag,.grip:focus-visible{background:linear-gradient(90deg,transparent 3px,var(--p-acc) 3px,var(--p-acc) 6px,transparent 6px);outline:0}
.dockbody{flex:1;min-height:0;overflow:auto;padding:18px 16px}.dockbody h2{overflow-wrap:anywhere;margin:0 0 12px}
.dockfoot{border-top:1px solid var(--p-line);padding:12px 16px;max-height:55%;overflow:auto}.dockfoot[hidden]{display:none}
.dockfoot .chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}.dockfoot textarea{min-height:60px}
.dockacts{display:grid;grid-template-columns:repeat(auto-fit,minmax(112px,1fr));gap:8px;margin-top:10px}.dockacts .btn{text-align:center;text-decoration:none;display:flex;align-items:center;justify-content:center}
.dock .selhead{flex:none;padding:0;margin:0 0 12px}.dock .selcount{font-size:17px}.dock .selhead .selx{order:0;margin-left:auto}
/* standalone portal only: smaller reason chips, and the action buttons stay in view on short windows */
:host(:not(.fp-embed)) .dockfoot .chip{border:1px solid var(--p-line);background:transparent;color:var(--p-text);border-radius:999px;padding:5px 11px;font:inherit;font-size:13px;cursor:pointer;min-height:32px;height:auto}
:host(:not(.fp-embed)) .dockfoot .chip[aria-pressed=true]{border-color:var(--p-acc);background:color-mix(in srgb,var(--p-acc) 22%,transparent)}
:host(:not(.fp-embed)) .dockfoot{padding-bottom:0;flex:none}
:host(:not(.fp-embed)) .dockfoot textarea{min-height:44px;height:44px}
:host(:not(.fp-embed)) .dockfoot .dockacts{position:sticky;bottom:0;margin-top:0;padding:8px 0 12px;background:var(--p-card)}
:host(:not(.fp-embed)) .dockfoot .dockacts .btn{padding:7px 10px}
.savechip{position:fixed;left:12px;bottom:12px;z-index:60;padding:7px 14px;border-radius:99px;border:1px solid var(--p-line);background:var(--p-card);font-size:13px;color:var(--p-mute);pointer-events:none;box-shadow:0 2px 8px rgba(0,0,0,.2)}
/* price guide: compact rows */
.pglist{display:flex;flex-direction:column;gap:3px}.pghint{margin:0 0 6px}.pghint:empty{display:none}
.pgrow{border:1px solid var(--p-line);border-radius:10px;background:var(--p-card)}.pgrow[open]{border-color:var(--p-acc)}.pgrow[hidden]{display:none}
.pgrow>summary{display:flex;align-items:center;gap:10px;min-height:34px;padding:3px 12px;cursor:pointer;list-style:none;font-size:14px}.pgrow>summary::-webkit-details-marker{display:none}
.pgname{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}.pgmeta{font-size:12px;color:var(--p-mute);white-space:nowrap}.pgprice{min-width:84px;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.pgmoves{display:none;gap:2px}.pglist.manual .pgmoves{display:flex}.pglist.manual summary{cursor:grab}
.pgmove{border:0;background:transparent;color:var(--p-mute);width:28px;height:28px;border-radius:6px;cursor:pointer;font-size:10px;padding:0}.pgmove:hover{background:rgba(127,127,127,.2)}
.pgedit{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:4px 12px 12px;align-items:end}.pgedit .wide{grid-column:1/-1}
.pgedit .pgf{margin:0;font-size:12px}.pgedit .pgf :is(input,select){display:block;margin-top:3px}
.pgedit .pglow{grid-column:1/3;display:flex;align-items:center;margin:0}.pgedit .btn{min-height:34px;padding:5px 12px}
.pgreq{border-top:1px solid var(--p-line);padding:10px 0}.suggest{margin-top:6px}.suggest>summary{cursor:pointer;font-weight:600}.pgaddons>summary{cursor:pointer;font-weight:700}.pgaddons{padding:10px 14px}
@media (max-width:500px){.pgmeta{display:none}}
.pgbar{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin:0 0 10px}.pgbar .slots{margin:0}.pgbar .btn{min-height:38px}
.pgranks{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(180px,100%),1fr));gap:12px;margin:0 0 10px}.pgrankrow{display:flex;align-items:center;gap:4px;min-height:32px;border-bottom:1px solid var(--p-line);font-size:14px}.pgrankrow span{flex:1;min-width:0}.pgmove:disabled{opacity:.3;cursor:default}
.pggroup{margin:10px 0 2px;font-size:12.5px;color:var(--p-mute)}
.pgbulk{margin:10px 0}.pgbulk textarea{font:13px/1.6 ui-monospace,Menlo,monospace;min-height:120px}.pgbadges{gap:6px;margin:8px 0}.pgbadges>*{flex:0 0 auto}.pgbadge{border:1px solid currentColor;border-radius:999px;padding:2px 10px;font-size:13px}
.pgprev{border:1px solid var(--p-line);border-radius:10px;overflow:hidden;margin:6px 0 10px}
.pgprow{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:2px 10px;align-items:center;padding:7px 12px;border-top:1px solid var(--p-line);font-size:14px}.pgprow:first-child{border-top:0}
.pgprow .pgpn{overflow-wrap:anywhere;font-weight:600}.pgprow .pgpm{grid-column:1/-1;font-size:12px;color:var(--p-mute)}.pgprow select{width:auto;padding:4px 8px;font-size:13px}.pgprow .pgpp{font-variant-numeric:tabular-nums;white-space:nowrap}
.pgprow.ready .pgps{color:var(--p-ok)}.pgprow.check{background:rgba(255,190,60,.08)}.pgprow.check .pgps{color:var(--p-warn)}.pgprow.dup .pgpn,.pgprow.dup .pgpp{color:var(--p-mute);font-weight:400}.pgprow.bad .pgps{color:var(--p-bad)}
.pglist.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(180px,100%),1fr));gap:8px;align-items:start}
.pglist.cards .pggroup,.pglist.cards .pgrow[open]{grid-column:1/-1}
.pglist.cards .pgrow:not([open])>summary{flex-wrap:wrap;align-content:center;gap:4px 8px;padding:10px 12px;min-height:76px}
.pglist.cards .pgrow:not([open]) .pgname{flex:1 1 100%;white-space:normal}.pglist.cards .pgrow:not([open]) .pgmeta{display:inline;flex:1 1 100%;white-space:normal}.pglist.cards .pgrow:not([open]) .pgprice{text-align:left;font-size:16px;font-weight:700}
.lprev{margin-top:16px;border-top:1px solid var(--p-line);padding-top:14px;display:flex;flex-direction:column;gap:10px}.lprev p{margin:0}.lpimg{width:100%;max-height:320px;object-fit:contain;border-radius:14px;background:rgba(127,127,127,.15)}.lptitle,.lpdesc{overflow-wrap:anywhere}.lpdesc{white-space:pre-line;max-height:180px;overflow:auto}
.meter{border:1px solid var(--p-line);border-radius:14px;padding:12px;margin:0 0 12px}.track{height:7px;border-radius:9px;background:rgba(127,127,127,.3);margin:8px 0 6px;overflow:hidden}.track i{display:block;height:100%}.track i.under{background:var(--p-ok)}.track i.over{background:var(--p-bad)}
.sum{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 12px}.sum>div{border:1px solid var(--p-line);border-radius:14px;padding:10px}.sum b{display:block;font-size:19px}.sum small{color:var(--p-mute)}
.mini{display:flex;align-items:center;gap:8px;border:1px solid var(--p-line);border-radius:12px;padding:6px 6px 6px 12px;margin:0 0 7px}.mini .selx{order:0}.mini span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media (max-width:700px){.card.lead{flex-wrap:wrap}.leadtext{flex:1 1 calc(100% - 40px)}.leadprice{flex:1;text-align:left;padding-left:30px}}
/* ---- finder home: one column on phones, two on wide screens ---- */
.home h2{overflow-wrap:anywhere}
.h-grid{display:flex;flex-direction:column}.h-col{display:contents}
.h-send{order:1}.h-tally{order:2}.h-money{order:3}.h-leads{order:4}.h-game{order:4}.h-prices{order:5}
.ring{width:200px;height:200px;margin:4px auto 10px;border-radius:50%;background:conic-gradient(var(--p-ok) calc(var(--pct)*1%),var(--p-line) 0);display:flex;align-items:center;justify-content:center}.ring>div{width:172px;height:172px;border-radius:50%;background:var(--p-card);display:flex;flex-direction:column;align-items:center;justify-content:center}.ring b{font-size:32px}.goal-line{text-align:center}.stones{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:10px 0}.stones:empty{margin:0}.stone{border:1px solid var(--p-line);border-radius:999px;padding:4px 11px;background:transparent;color:var(--p-mute);font:inherit}.stone.hit{border-color:var(--p-ok);color:var(--p-ok)}.goal-btns{justify-content:center;margin-bottom:14px}.goal-set{width:100%;margin-top:10px}.party{font-size:56px;font-weight:800;color:var(--p-ok);text-align:center;animation:party .5s ease-out}@keyframes party{from{transform:scale(.7);opacity:0}}@media (prefers-reduced-motion:reduce){.party{animation:none}}.points{display:flex;align-items:baseline;gap:8px}.points b{font-size:34px;color:var(--p-ok)}.rw-nav{margin-bottom:12px;flex-wrap:wrap}.rw-nav .slot{flex:1 1 30%}.rw-nav .slot{flex:1;min-height:44px}.gbar{height:10px;border-radius:5px;background:var(--p-line);margin:8px 0;overflow:hidden}.gbar i{display:block;height:100%;background:var(--p-ok)}.g-gap{margin-top:12px}.badges{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.badge{border:1px solid var(--p-line);border-radius:12px;padding:10px 4px;text-align:center;color:var(--p-mute);display:flex;flex-direction:column}.badge b{font-size:18px}.badge.got{border-color:var(--p-ok);color:var(--p-ok)}.rw-card{padding-bottom:12px}.rw-small{font-size:13px}.rw-tag{border:1px solid var(--p-line);border-radius:999px;padding:2px 10px;font-size:13px;color:var(--p-mute);white-space:nowrap}.rw-tag.ok{color:var(--p-ok);border-color:var(--p-ok)}.rw-collect{min-height:44px;white-space:nowrap;transition:transform .2s cubic-bezier(.34,1.56,.64,1)}.rw-collect:active{transform:scale(.96)}.rw-event{border-color:var(--p-ok)}.rw-line{padding:8px 0}.rw-item{border-top:1px solid var(--p-line);padding:10px 0;display:flex;flex-direction:column;gap:6px}.rw-item:first-of-type{border-top:0}.rw-item .hold{align-self:flex-start;min-height:44px}.rw-badges{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.rw-badge{border:1px solid var(--p-line);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:4px}.rw-badge.got{border-color:var(--p-ok)}.rw-badge>b{overflow-wrap:anywhere}.rw-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px}.rw-f label{display:block}.rw-f input:not([type=checkbox]),.rw-f select{width:100%}.rw-edit{margin-top:10px}@media (prefers-reduced-motion:reduce){.rw-collect{transition:none}}
.h-go{display:flex;flex-wrap:wrap;gap:10px}.h-go>input{flex:1 1 220px;width:auto;min-width:0}.h-go>.btn{flex:1 0 auto}
.h-send{border-color:var(--p-acc)}.h-drafts{margin-top:10px}
.h-tiles{grid-template-columns:repeat(4,minmax(0,1fr))}.h-tiles .tile{padding:12px 10px}.h-tiles .tile span{white-space:nowrap}
.led-top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}.led-bal{font-size:30px;line-height:1.2;color:var(--p-ok)}.led-bal.zero{color:var(--p-mute)}.led-rows{border-top:1px solid var(--p-line);margin-top:12px;padding-top:4px}.led-row{display:flex;justify-content:space-between;gap:10px;padding:6px 0}.led-row.tot{font-weight:700;border-top:1px solid var(--p-line)}.led-pill{font-size:12px;border-radius:999px;padding:2px 9px;border:1px solid var(--p-line);color:var(--p-mute)}.led-pill.owe{color:var(--p-warn);border-color:var(--p-warn)}.led-pill.flip{color:var(--p-ok);border-color:var(--p-ok)}.led-pill.nego{color:var(--p-acc);border-color:var(--p-acc)}@media (max-width:500px){.led-top{flex-direction:column-reverse;align-items:center;text-align:center}.led-bal{font-size:36px}}.h-sums{display:flex;flex-wrap:wrap;gap:28px}.h-sums b{font-size:30px;line-height:1.2}.h-owed{color:var(--p-ok)}.pay-ask{display:flex;flex-direction:column;gap:8px;margin-top:12px}.pay-ask:empty{display:none}.pay-ask .btn{min-height:46px}.pay-reqs{border-color:var(--p-warn)}.pop-back{position:fixed;inset:0;z-index:70;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:16px}.pop-box{width:min(380px,100%);max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px);overflow:auto;background:var(--p-card);color:var(--p-text);border:1px solid var(--p-line);border-radius:14px;padding:20px;display:flex;flex-direction:column;gap:12px;overflow-wrap:anywhere}.pop-box h3,.pop-box p{margin:0}.pop-box form{display:flex;flex-direction:column;gap:10px}.pop-box label{margin:0}.pop-box .btn{min-height:46px}.pop-box[tabindex]:focus{outline:none}.match-body{display:flex;flex-direction:column;gap:12px}.match-body .match-line{text-align:center}.match-body .match-warn{text-align:left;color:var(--p-warn)}.match-body .led-rows{margin-top:0;padding-bottom:4px;border-bottom:1px solid var(--p-line)}.match-body .match-tiers{flex-wrap:nowrap;margin:0}.match-body .match-tiers .slot{flex:1 1 0;min-width:0;white-space:normal;min-height:44px;padding:4px 6px}.match-body .match-one{display:flex;flex-direction:column;gap:10px}.match-body a.btn{display:flex;align-items:center;justify-content:center;text-decoration:none}.match-body .btn{width:100%;flex:none}.match-body button.btn.match-no{background:transparent;border-color:transparent;color:var(--p-mute);text-decoration:underline}.pop-item+.pop-item{border-top:1px solid var(--p-line);padding-top:8px;margin-top:8px}.copy-bar{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.copy-bar .btn{min-height:44px;width:100%}.amt-box{display:flex;align-items:center;gap:8px;border:2px solid var(--p-acc);border-radius:10px;padding:0 14px;min-height:52px}.amt-box span{color:var(--p-mute);font-size:20px}.amt-box input{flex:1;min-width:0;background:transparent;border:0;outline:none;color:inherit;font-size:24px;font-weight:700;padding:8px 0}.chips{display:flex;flex-wrap:wrap;gap:8px}.chips .btn{min-height:44px;border-radius:999px;padding:0 12px;font-size:14px}.part-list{display:flex;flex-direction:column;gap:4px;font-size:14px}.part-list>div{display:flex;justify-content:space-between;gap:10px}.part-ok{color:var(--p-ok);text-align:right}.part-part{color:var(--p-warn);text-align:right}
.h-row{display:flex;justify-content:space-between;align-items:center;gap:12px;width:100%;min-height:var(--p-tap);padding:9px 0;border:0;border-top:1px solid var(--p-line);background:transparent;color:inherit;font:inherit;text-align:left}
button.h-row{cursor:pointer}.h-row>span:first-child{min-width:0;overflow-wrap:anywhere}.h-row b,.h-row .mute{display:block}.h-row>.st{white-space:nowrap}
.h-clip{white-space:pre-wrap;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
@media (max-width:500px){.h-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (min-width:900px){.h-grid{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:0 14px;align-items:start}.h-col{display:block;min-width:0}}
.tr{max-width:560px;margin:0 auto}.tr h2{margin:10px 0 4px}.tr ul,.tr ol{padding-left:20px}.tr li{margin:6px 0}.tr-steps{padding-left:34px!important}.tr .btn{min-height:var(--p-tap,44px)}.tr-wide{width:100%;margin-top:8px}
.tr-bar{display:flex;gap:6px;margin-top:8px}.tr-bar i{flex:1;height:5px;border-radius:3px;background:var(--p-line)}.tr-bar i.on{background:var(--p-acc)}
.tr-foot{position:sticky;bottom:0;z-index:3;padding:10px 0 calc(10px + env(safe-area-inset-bottom));background:var(--p-bg)}.tr-foot>.row>.btn{flex:1}.tr-why{font-size:13px;margin-bottom:6px}.tr-why:empty{display:none}
.tr-part{padding:0}.tr-part>button{display:flex;gap:12px;align-items:center;width:100%;padding:10px 12px;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}.tr-part span b,.tr-part span .mute{display:block}
.tr-part i{flex:none;width:28px;height:28px;border-radius:50%;background:var(--p-acc);color:var(--p-ink,#fff);display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:700;font-size:14px}.tr-part i.seen{background:var(--p-ok);color:var(--p-bg)}.tr-info{margin:0 12px 12px;padding:10px 12px;border:1px solid var(--p-acc);border-radius:10px}
.tr .tr-send{width:100%;margin-top:10px;background:linear-gradient(90deg,var(--p-line) var(--fill,0%),transparent var(--fill,0%))}.tr .tr-send.ready{background:var(--p-acc);color:var(--p-ink,#fff);border-color:var(--p-acc)}
`;
// Paste your finder script's /exec link here (finder-apps-script.gs > Deploy > Web app).
const API_URL_SETTING = 'https://script.google.com/macros/s/AKfycbxRYMLUgZ41Cdhm7ZVJ_B2jZW_D7HZNg1yxa9KU1xMM44J1P7PbKRff0m6tUtdpu5M/exec';
function apiUrl() {
  // Local testing only: http://localhost:PORT/?api=/api. On any other host the link above is the only one that is ever used.
  const q = new URLSearchParams(location.search).get('api');
  if (q && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && q.charAt(0) === '/') return q;
  return API_URL_SETTING;
}
const LISTING = [
  ['sent', 'Sent', 'You sent the link only.'],
  ['negotiated', 'Sent, but you negotiated', 'You chatted with the seller and agreed a lower price.'],
  ['delivered', 'Negotiated, and the seller will deliver', 'You negotiated and the seller will bring it to the buyer.']
];
const CONSENT_TEXT = 'I agree to the finder terms. If I am under 18, a parent or guardian has okayed this.';
const DEALBREAKERS = ['It is not from a shop or store', 'It is not heavily damaged or partial', 'It has not been repaired', 'The seller is not asking for money up front', 'It is not a Surface Laptop with 8GB RAM', 'I checked the seller\'s account history'];
const S = { welcome: null, draft: null, role: null, token: '', name: '', finderId: '', asFinder: '', tab: 'home', homeLink: '', link: '', filter: 'Pending', mineRange: 'all', mineKind: 'all', openFind: null };

function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const k in (props || {})) {
    const v = props[k];
    if (k === 'class') e.className = v;
    else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
    else if (k === 'value') e.value = v;
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  kids.flat(9).forEach(c => { if (c == null || c === false) return; e.append(c.nodeType ? c : document.createTextNode(String(c))); });
  return e;
}
let ROOT = null, FLUSH = null;
const $ = (s, r) => (r || ROOT).querySelector(s);
const $$ = (s, r) => Array.from((r || ROOT).querySelectorAll(s));
function store(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { return null; } }
function fmt(iso) { const d = new Date(iso); return isNaN(d) ? (iso || '') : d.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }); }
function money(v) { return v === '' || v == null ? '' : '$' + v; }

// Speed: screens that only read data are remembered for 2 minutes and quietly refreshed in the background every minute, so tabs open instantly and stay current. A change clears only the screens it affects (a new lead clears the lead lists, not Profile).
const READS = ['announcements', 'link_preview', 'admin_seller', 'admin_blocked', 'admin_insights', 'suggest_places', 'meet_places', 'price_guide', 'my_finds', 'my_payouts', 'profile', 'get_find', 'admin_finds', 'admin_get_find', 'admin_payouts', 'admin_scoreboard', 'admin_avail', 'admin_finders', 'admin_alerts', 'admin_push', 'admin_rates', 'admin_matches', 'meet_slots', 'admin_avatars', 'admin_settings', 'admin_reviews', 'admin_receipts', 'admin_rewards', 'admin_diag'];
const FRESH_MS = 120000;
const AFFECTS = { tour_seen: ['profile'], welcome_seen: ['profile', 'announcements'], news_seen: ['announcements'], send_failed: [], admin_diag_fix: ['admin_diag'], admin_diag_set: ['admin_diag'], admin_diag_clear: ['admin_diag'], payout_request: ['my_payouts', 'admin_payouts'], pay_confirm: ['my_payouts', 'admin_payouts'], pay_dispute: ['my_payouts', 'admin_payouts'], pay_msg: ['my_payouts', 'admin_payouts'], pay_viewed: ['my_payouts', 'admin_payouts'], set_goal: ['my_payouts'], reward_claim: ['my_payouts', 'admin_rewards'], reward_collect: ['my_payouts'], admin_set_rewards: ['admin_rewards', 'my_payouts', 'admin_scoreboard'], admin_reward_decide: ['admin_rewards', 'my_payouts'], admin_reward_paid: ['admin_rewards', 'my_payouts'], admin_reward_bonus: ['admin_rewards', 'my_payouts'], game_seen: ['my_payouts'], report_read: [], change_password: [], set_username: [], set_avatar: [], set_prefs: [], email_send_code: [], email_verify: [], review_request: ['my_finds', 'get_find', 'admin_finds', 'admin_get_find', 'admin_reviews'], review_msg: ['get_find', 'admin_get_find', 'admin_reviews'], admin_review_decide: ['admin_finds', 'admin_get_find', 'admin_payouts', 'admin_scoreboard', 'admin_finders', 'my_finds', 'get_find', 'my_payouts', 'admin_alerts', 'admin_reviews'],
  // Settings changes touch only the settings screens. Before, any change not listed here marked every screen old and reloaded all twelve admin screens (about 8 seconds each time).
  admin_set_settings: ['admin_settings', 'admin_receipts', 'admin_alerts', 'admin_payouts', 'admin_scoreboard', 'admin_finds', 'my_payouts', 'my_finds', 'profile', 'announcements'], admin_set_alerts: ['admin_settings', 'admin_alerts'], admin_set_game: ['admin_settings', 'admin_scoreboard'], admin_set_rate: ['admin_rates', 'admin_payouts'], admin_receipt_test: [], admin_post_announcement: ['announcements'], admin_remove_announcement: ['announcements'], admin_remove_comment: ['announcements'], add_comment: ['announcements'], admin_feedback_done: ['announcements'], admin_opened: [], submit: ['my_finds', 'get_find', 'admin_finds', 'admin_get_find', 'admin_avail', 'admin_scoreboard', 'admin_finders', 'meet_slots'] };
// Lead changes on your side clear only the lead screens. Before, an admin change wiped every saved screen (price guide, settings, pictures...), so the next tab or chip tap waited on the sheet.
const LEAD_SCREENS = ['admin_finds', 'admin_get_find', 'admin_avail', 'admin_scoreboard', 'admin_finders', 'admin_insights', 'admin_payouts', 'admin_matches', 'admin_alerts', 'my_finds', 'get_find', 'my_payouts', 'meet_slots'];
['admin_set_status', 'admin_mark_purchased', 'admin_unpurchase', 'admin_match_confirm', 'admin_match_dismiss', 'admin_pay_accepted', 'admin_pay_remove', 'admin_neg_paid', 'admin_mark_paid', 'admin_pay_part', 'admin_record_payment', 'admin_accept_pay', 'admin_pay_attach', 'admin_pay_log', 'admin_pay_resolve', 'admin_pay_reopen', 'admin_pay_remind', 'admin_unpaid', 'admin_purchase_match', 'admin_scout_extra'].forEach(a => { AFFECTS[a] = LEAD_SCREENS; });
const CACHE = new Map();
const INFLIGHT = new Map();
// Speed: "old" now means old enough to refresh behind the scenes, but still shown at once. Before, a screen was marked 0 (too old to show), so the next tap waited on the sheet (5 to 7 seconds for Payouts and Matches) until the reload finished.
const staleT = () => S.role === 'admin' && !S.asFinder ? Date.now() - FRESH_MS - 1000 : 0;   // admin side only: scouts must see their own change at once, so theirs stay "too old to show"
function cacheKey(action, data) { return [action, JSON.stringify(data || {}), S.token, S.asFinder].join('|'); }
let CGEN = 0;
// Writes that only record "seen" (a visit, a read announcement, a viewed payout) change nothing the scout is looking at, so their screens keep the copy on show and refresh quietly behind it.
// Before, a scout's copy was stamped "too old to show" and a full reload followed, so the next tap waited on the sheet (2 to 5 seconds, a skeleton the whole time).
// Only markers that change nothing on screen qualify. tour_seen, welcome_seen and set_prefs do (the Home tour card, the welcome message, the look), and game_seen only when it is the visit marker (the others mark celebrations as seen).
const SOFT_WRITES = ['news_seen', 'pay_viewed', 'game_seen'];
const isSoft = (action, data) => SOFT_WRITES.indexOf(action) >= 0 && (action !== 'game_seen' || !!(data && data.visit && Object.keys(data).length === 1));
function clearCache(actions, soft) {
  CGEN++;
  const admin = !!S.role;   // both sides keep their copies and reload in one request
  if (!actions) { if (admin) { CACHE.forEach(v => { v.t = staleT(); }); refreshAll(false); } else CACHE.clear(); return; }
  if (soft) { const t = Date.now() - FRESH_MS - 1000; CACHE.forEach((v, k) => { if (actions.indexOf(k.split('|')[0]) >= 0) v.t = t; }); return; }   // shown at once, refreshed quietly when opened; no full reload
  CACHE.forEach((v, k) => { if (actions.indexOf(k.split('|')[0]) >= 0) { if (admin) v.t = staleT(); else CACHE.delete(k); } });
  if (admin && actions.length) refreshAll(false);
}
// One request reloads every admin screen; the open screen redraws once if anything changed. Several changes in a row share one reload.
let RA_T = null;
// Speed: after one change only the five main admin screens are reloaded (not all twelve), and never while saves are still going out, so the reload does not slow the next tap. Other screens are marked old and refresh quietly the moment they are opened.
let RA_TRIES = 0, RA_WAIT = null;   // RA_WAIT: a reload held back while the app was in the background
function refreshAll(full) { clearTimeout(RA_T); RA_T = setTimeout(async () => {
  // Scouts: wait until the leads in the queue have gone, so one reload covers them all and never competes with a send. While the app is in the background the phone cuts requests off, so the reload waits until it is back.
  if (S.role === 'finder') { if (document.hidden) { RA_WAIT = full === true; return; } if (OUT.run) { refreshAll(full); return; } }
  if ((SAVE.run || SAVE.ops.length) && RA_TRIES++ < 8) { refreshAll(full); return; } RA_TRIES = 0; const before = snapKey(); await prefetch(true, full !== true); noteDock(); if (snapKey() !== before) staleChanged(); }, 600); }
const snapKey = () => { let x = ''; CACHE.forEach((v, k) => { x += k.length + ':' + v.j.length + ';'; }); return x + CGEN; };
// Stale-while-revalidate: a screen whose copy is older than 2 minutes (but under 10) opens at once from that copy and is refreshed quietly behind it, instead of making you wait for the server.
// Only plain lists are allowed to do this. Anything that must be exact right now (free meetup times, one lead's notes, link previews) always asks the server.
const STALE_OK = ['announcements', 'price_guide', 'my_finds', 'my_payouts', 'profile', 'admin_finds', 'admin_payouts', 'admin_scoreboard', 'admin_avail', 'admin_finders', 'admin_rates', 'admin_settings', 'admin_matches', 'admin_insights', 'admin_avatars', 'admin_alerts', 'admin_blocked', 'admin_reviews', 'admin_receipts'];
const STALE_MAX_MS_FINDER = 600000, REFRESHING = new Map();
// Your side works like the My Money site: whatever copy is on this device opens at once, however old, and the fresh one loads behind it. A click never waits on the sheet when a copy exists.
const staleMax = () => 864e5;   // scouts too: any copy opens at once and refreshes behind it
let CHANGED_T = null;
// When the quiet refresh brings different data, redraw the screen once, but never while you are typing, saving, or on a form.
function staleChanged() {
  clearTimeout(CHANGED_T);
  CHANGED_T = setTimeout(() => {
    if (!S.token || !ROOT || document.hidden || S.openFind || SAVE.run || SAVE.ops.length || OUT.run) return;
    if (S.sendOpen || S.tab === 'drafts' || S.brief) return;
    const a = ROOT.activeElement; if (a && /^(TEXTAREA|INPUT|SELECT)$/.test(a.tagName) && a.type !== 'checkbox') return;
    render();
  }, 250);
}
// Flags the site flips by itself (a visit marker) are not a reason to redraw a screen.
const VOLATILE = { visitDue: 1 };
const sameData = (a, b) => a === b || (typeof a === 'string' && typeof b === 'string' && JSON.stringify(JSON.parse(a), (k, v) => VOLATILE[k] ? undefined : v) === JSON.stringify(JSON.parse(b), (k, v) => VOLATILE[k] ? undefined : v));
function refreshQuietly(action, data, ck) {
  if (REFRESHING.has(ck)) return;
  const tok = S.token, gen = CGEN;
  REFRESHING.set(ck, 1);
  apiRaw(action, data).then(j => {
    if (S.token !== tok || gen !== CGEN || !j || !j.ok) return;
    const old = CACHE.get(ck), nj = JSON.stringify(j);
    CACHE.set(ck, { t: Date.now(), j: nj });
    if (old && !sameData(old.j, nj)) staleChanged();
    if (!old || old.j !== nj) setTimeout(noteDock, 0);
  }).catch(() => { }).finally(() => { REFRESHING.delete(ck); });
}
let WRITING = 0;
const QUIET_WRITES = ['submit', 'send_failed', 'news_seen', 'tour_seen', 'welcome_seen', 'game_seen', 'pay_viewed', 'check_dup', 'report_read', 'ping', 'version', 'logout', 'login', 'admin_login', 'check_invite', 'check_username', 'activate'];
async function api(action, data, force) {
  const reading = READS.indexOf(action) >= 0, ck = reading ? cacheKey(action, data) : '';
  if (reading && !force) {
    const hit = CACHE.get(ck);
    if (hit) {
      const age = Date.now() - hit.t;
      if (age < FRESH_MS) { SPEED_HITS.n++; return JSON.parse(hit.j); }
      if (age < staleMax() && STALE_OK.indexOf(action) >= 0) { SPEED_HITS.n++; refreshQuietly(action, data, ck); return JSON.parse(hit.j); }
    }
  }
  // Speed: the same read asked twice while the first is still on its way (the home screen draws, then draws again) shares one trip to the sheet.
  if (reading && !force && INFLIGHT.has(ck)) { const first = await INFLIGHT.get(ck); if (first && typeof first === 'object') return JSON.parse(JSON.stringify(first)); }
  const gen = CGEN;
  // A change that is not instant (payments, notes, settings, goals...) shows "Saving..." after a tenth of a second, so a slow answer from the sheet never looks like nothing happened.
  const loud = !reading && QUIET_WRITES.indexOf(action) < 0;
  let j;
  if (loud) { WRITING++; setTimeout(() => { if (WRITING) drawSaving(); }, 120); }
  let done; if (reading && !force) INFLIGHT.set(ck, new Promise(r => { done = r; }));
  try { j = await apiRaw(action, data); } finally { if (loud) { WRITING--; drawSaving(); } if (done) { INFLIGHT.delete(ck); done(j); } }
  if (reading && j && j.ok) { if (gen === CGEN || force) CACHE.set(ck, { t: Date.now(), j: JSON.stringify(j) }); }
  else if (!reading && action !== 'check_dup') { clearCache(AFFECTS[action], isSoft(action, data)); if (AFFECTS[action] === LEAD_SCREENS && j && j.ok) setTimeout(warmAllLeads, 400); if (j && j.ok) expenseToast(j); }
  return j;
}
// What is already on this device for a screen, however old (never asks the server). Used for tab counts so switching tabs sends no extra requests.
function peek(action, data) { const hit = CACHE.get(cacheKey(action, data)); return hit ? JSON.parse(hit.j) : null; }
// The Queue chips (Pending, Accepted, Rejected, Bought) are cut from the "All" list when that list is complete (nothing hidden past the 300 cap), so switching chips needs no server trip.
function deriveFinds(filter) {
  if (filter === 'All' || !filter) return null;
  const hit = CACHE.get(cacheKey('admin_finds', { status: '' }));
  if (!hit) return null;
  // An older copy still opens the chip at once; a fresh copy is fetched quietly behind it and the screen updates when it lands.
  if (Date.now() - hit.t > FRESH_MS) refreshQuietly('admin_finds', { status: '' }, cacheKey('admin_finds', { status: '' }));
  const all = JSON.parse(hit.j);
  if (!all || !all.ok || all.more || !Array.isArray(all.finds)) return null;
  const finds = all.finds.filter(r => filter === 'Bought' ? r['Purchased'] === 'yes' : r['Status'] === filter);
  return Object.assign({}, all, { finds: finds, total: finds.length, more: false });
}
// After the first screens load, quietly fetch the full lead list once (only when it is small enough to be complete) so the chips become instant.
function warmAllLeads() {
  if (!(S.role === 'admin' && !S.asFinder)) return;
  if (LEADS_N === null || LEADS_N > 300) return;
  if (peek('admin_finds', { status: '' })) return;
  api('admin_finds', { status: '' }).catch(() => { });
}
function screenList() { return S.role === 'admin' && !S.asFinder ? [['admin_finds', { status: 'Pending' }], ['admin_avail'], ['admin_payouts'], ['admin_scoreboard'], ['admin_finders'], ['admin_finds', { status: '' }, 'admin_finds_all'], ['price_guide'], ['announcements'], ['admin_avatars'], ['admin_rates'], ['admin_alerts'], ['admin_matches'], ['admin_settings'], ['admin_blocked']] : [['my_finds'], ['my_payouts'], ['profile'], ['price_guide'], ['announcements']]; }
// One request fetches the usual first screens together and fills the screen cache (one server start-up instead of four or five).
function seedCache(boot, partial) {
  const adminSide = S.role === 'admin' && !S.asFinder, now = Date.now();
  screenList().forEach(([a, d, f]) => { const j = boot && boot[f || a]; if (j && j.ok) { CACHE.set(cacheKey(a, d), { t: now, j: JSON.stringify(j) }); if (a === 'price_guide') applyGuide(j); } });
  setTimeout(noteDock, 0);
  if (adminSide && boot && boot.admin_finds_all && boot.admin_finds_all.ok) LEADS_N = boot.admin_finds_all.allCount;
  if (S.token && !partial) { try { (adminSide ? sessionStorage : localStorage).setItem(BOOT_KEY, JSON.stringify({ tok: S.token, t: now, boot: boot })); } catch (e) { } }
  return adminSide;
}
const BOOT_KEY = 'fp.boot';
// A reload in the same browser tab opens straight from the last full load (then refreshes behind it). Kept for this tab only and dropped on sign-out.
function seedFromSaved() {
  if (!S.token) return;
  try { const o = JSON.parse(sessionStorage.getItem(BOOT_KEY) || localStorage.getItem(BOOT_KEY) || 'null'); if (!o || o.tok !== S.token || !o.boot) return; seedCache(o.boot); CACHE.forEach(v => { v.t = Math.min(v.t, o.t); }); } catch (e) { }
}
let BOOTING = false, BOOT_IN_LOGIN = false;
async function prefetch(force, partial) {
  if (BOOTING) return; BOOTING = true;
  const tok = S.token, adminSide = S.role === 'admin' && !S.asFinder;
  try {
    // Speed: the main five screens and the rest are asked for at the same time (two requests side by side), so a full load takes as long as the slower one. The change marker is asked for in the same breath.
    // The sign-in answer can already carry the main five; then only the rest (and the marker) is read.
    const haveMain = BOOT_IN_LOGIN && !force;
    BOOT_IN_LOGIN = false;
    const wantRest = adminSide && !partial;
    const [boot, rest, v] = await Promise.all([
      haveMain ? Promise.resolve(null) : apiRaw(adminSide ? 'admin_boot' : 'finder_boot', adminSide ? { full: false } : undefined),
      wantRest ? apiRaw('admin_boot', { rest: true }) : Promise.resolve(null),
      adminSide ? apiRaw('version').catch(() => null) : null   // scouts keep the old order (the marker after the screens)
    ]);
    if (S.token !== tok) return;
    if (boot && boot.ok) LAST_MAIN = boot;
    const merged = adminSide ? Object.assign({}, boot && boot.ok ? boot : haveMain ? LAST_MAIN : null, rest && rest.ok ? rest : null) : boot;
    if (merged && merged.ok) { seedCache(merged, adminSide && partial); setTimeout(warmAllLeads, 300); }
    let v2 = v;
    if (!adminSide) v2 = await apiRaw('version').catch(() => null);
    if (S.token !== tok) return;
    if (v2 && v2.ok) S.ver = v2.v;
  } catch (e) { } finally { BOOTING = false; }
}
let LAST_MAIN = null;
// Keeping screens fresh: instead of re-reading everything every minute, ask one tiny question ("did anything change?") and only reload when the answer is yes.
// Checks pause while the page is hidden, come back the moment it is shown again, slow down when nothing is happening and back off after a network problem.
let WARM = null, WARM_MS = 30000, QUIET = 0;
function scheduleCheck() { clearTimeout(WARM); WARM = setTimeout(checkChanged, WARM_MS); }
// What the open list was built from, so a background check only redraws it when something in it really changed.
function seen() { const hit = CACHE.get(S.role === 'admin' && !S.asFinder ? cacheKey('admin_finds', { status: 'Pending' }) : cacheKey('my_finds')); return hit && (S.role === 'finder' || S.filter === 'Pending') ? hit.j : ''; }
async function checkChanged() {
  if (!S.token) { WARM = null; return; }
  if (document.hidden || OUT.run || SAVE.run || SAVE.ops.length) { scheduleCheck(); return; }
  const tok = S.token;
  try {
    const r = await apiRaw('version');
    if (S.token !== tok) return;
    if (r && r.ok) {
      if (S.ver && r.v !== S.ver) { S.ver = r.v; const before = seen(); if (S.role) CACHE.forEach(v => { v.t = 0; }); else CACHE.clear(); QUIET = 0; WARM_MS = 30000; await prefetch(true, true); noteDock(); const same = before !== '' && before === seen(); const typing = ROOT.activeElement && /^(TEXTAREA|INPUT)$/.test(ROOT.activeElement.tagName) && ROOT.activeElement.type !== 'checkbox'; if (!same && !typing && !S.openFind && ((S.role === 'admin' && !S.asFinder && S.tab === 'queue') || (S.role === 'finder' && (S.tab === 'mine' || S.tab === 'home')))) { if (S.role === 'admin' && SAVE.view && SAVE.view.alive()) await quietRefresh(); else render(); } }
      else { S.ver = r.v; QUIET++; WARM_MS = QUIET > 6 ? 90000 : QUIET > 2 ? 60000 : 30000; }
    } else if (r && r.error !== 'auth') WARM_MS = Math.min(WARM_MS * 2, 300000);
  } catch (e) { WARM_MS = Math.min(WARM_MS * 2, 300000); }
  scheduleCheck();
}
function startWarm() {
  if (WARM) return;
  scheduleCheck();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.token) { WARM_MS = 30000; QUIET = 0; pump(); if (RA_WAIT !== null) { const full = RA_WAIT; RA_WAIT = null; refreshAll(full); } else checkChanged(); recheckDrafts(); } });
  addEventListener('online', () => { if (S.token) { pump(); recheckDrafts(); reportFailures(); } });
}
// Tells the page around the portal how many leads are waiting for review (admin only). Only the number is kept, never lead details.
function setPending(n) {
  try {
    const v = n == null ? null : String(n);
    if (localStorage.getItem('fp.pending') === v) return;
    if (v === null) localStorage.removeItem('fp.pending'); else localStorage.setItem('fp.pending', v);
    dispatchEvent(new Event('fp-pending'));
  } catch (e) { }
}
let LEADS_N = null;   // how many leads exist in total, as last reported by the server (null until known)
function notePending(action, j) {
  if (S.role !== 'admin' || !j || !j.ok) return;
  const q = action === 'admin_boot' ? j.admin_finds : action === 'admin_finds' ? j : null;
  if (q && q.ok && q.counts) { setPending(q.counts.Pending || 0); if (q.allCount !== undefined) LEADS_N = q.allCount; }
}
const MOVES_PENDING = ['admin_set_status', 'admin_bulk_status', 'admin_mark_purchased', 'admin_match_confirm', 'admin_unpurchase', 'admin_block_seller'];
/* ---------- diagnosis collector (scout side only; you read it on your Diagnosis tab) ----------
   Notes failed calls, crashes, slow loads and speed totals, and sends them in small batches when the page is quiet. It never records what was typed, links or contact details,
   and it must never break the page: every entry point is wrapped. */
const FP_BUILD = 239;                       // bump with every site update, so a report says which version a problem happened on
const DG_KEY = 'fp.diag.q', DG_SLOW_MS = 3000;
const DG = { crumbs: [], stats: {}, timer: 0, off: false, busy: false, seen: {}, opened: false, screen: '' };
const dgScout = () => S.role !== 'admin';   // nothing is recorded while you are signed in, including "acting as a scout"
function dgScrub(v, max) {
  return String(v == null ? '' : v)
    .replace(/\b(?:https?|blob|data|file):[^\s"')]*?\/((?:finder-app|start|sw)\.js)/g, '$1')
    .replace(/\b(?:https?|blob|data|file):[^\s"')]+/gi, '[link]')
    .replace(/\b(?:www\.|m\.)?(?:facebook|kijiji|craigslist|ebay|offerup)\.(?:com|ca)\/[^\s"')]*/gi, '[link]')
    .replace(/[^\s@"']+@[^\s@"']+\.[a-z]{2,}/gi, '[email]')
    .replace(/\+?\d[\d\s().-]{6,}\d/g, '[number]')
    .slice(0, max || 300);
}
// The app's own lines from a stack, newest first: "apiRaw finder-app.js:583".
function dgCode(stack) {
  return String(stack || '').split('\n').map(l => { const m = /((?:finder-app|start)\.js)(?:\?[^:]*)?:(\d+)/.exec(l); if (!m) return ''; const f = /^\s*at (?:async )?([\w$.]+) \(|^\s*([\w$.]+)@/.exec(l); const n = f ? (f[1] || f[2]) : ''; return (n && n !== 'dgCode' ? n + ' ' : '') + m[1] + ':' + m[2]; }).filter(Boolean).slice(0, 4).join(' < ');
}
function dgDevice() {
  const u = navigator.userAgent || '';
  const os = /Android ([\d.]+)/.exec(u) ? 'Android ' + /Android ([\d.]+)/.exec(u)[1] : /(iPhone|iPad).*? OS (\d+)/.exec(u) ? /(iPhone|iPad)/.exec(u)[1] + ' iOS ' + /OS (\d+)/.exec(u)[1] : /Windows/.test(u) ? 'Windows' : /Mac OS X/.test(u) ? 'Mac' : /Linux/.test(u) ? 'Linux' : 'Other';
  const br = /FBAN|FBAV/.test(u) ? 'Facebook in-app' : /Instagram/.test(u) ? 'Instagram in-app' : /SamsungBrowser/.test(u) ? 'Samsung Internet' : /Edg/.test(u) ? 'Edge' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /CriOS|Chrome/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : 'Other';
  return os + ' / ' + br + (typeof innerWidth === 'number' ? ' ' + innerWidth + 'px' : '');
}
function dgNet() { const c = navigator.connection || null; return (navigator.onLine === false ? 'offline' : 'online') + (c && c.effectiveType ? ' ' + c.effectiveType : ''); }
function dgCrumb(text) { try { if (!dgScout()) return; const d = new Date(); DG.crumbs.push(d.toTimeString().slice(0, 8) + ' ' + dgScrub(text, 45)); if (DG.crumbs.length > 12) DG.crumbs.shift(); } catch (e) { } }
function dgSoon(ms) { if (DG.timer && DG.due <= Date.now() + ms) return; clearTimeout(DG.timer); DG.due = Date.now() + ms; DG.timer = setTimeout(dgFlush, ms); }
function dgNote(kind, o) {
  try {
    if (!dgScout() || DG.off) return;
    // The same thing over and over (a loop, a dead connection) is kept once a minute.
    const sig = kind + '|' + (o.action || '') + '|' + (o.message || '') + '|' + (o.code || '');
    if (kind !== 'send' && Date.now() - (DG.seen[sig] || 0) < 60000) return;
    DG.seen[sig] = Date.now();
    const e = { kind: kind, at: Date.now(), screen: o.screen || DG.screen, action: o.action || '', message: dgScrub(o.message), ms: Math.round(o.ms || 0), code: dgScrub(o.code), rid: o.rid || '',
      device: dgDevice(), build: FP_BUILD, net: dgNet(), hidden: o.hidden === undefined ? document.hidden : o.hidden, tries: o.tries || 0, crumbs: DG.crumbs.slice() };
    lsSet(DG_KEY, lsGet(DG_KEY, []).concat(e).slice(-40));
    dgSoon(kind === 'slow' ? 60000 : 15000);
  } catch (x) { }
}
function dgSpeed(name, ms, ok) {
  try {
    if (!dgScout() || DG.off) return;
    const x = DG.stats[name] || (DG.stats[name] = { n: 0, sum: 0, max: 0, slow: 0, bad: 0 });
    x.n++; x.sum += Math.round(ms); x.max = Math.max(x.max, Math.round(ms)); if (ms > DG_SLOW_MS) x.slow++; if (!ok) x.bad++;
    dgSoon(120000);
  } catch (e) { }
}
function dgCrash(where, err) {
  try { dgNote('crash', { action: where, message: (err && (err.name ? err.name + ': ' : '') + (err.message || err)) || 'unknown error', code: dgCode(err && err.stack) }); } catch (x) { }
}
// Every call to the sheet passes through here once it is over.
function dgCall(action, j, ms, rid, hidden, stack) {
  try {
    if (!dgScout() || action === 'diag') return;
    const err = j && !j.ok ? j.error : '', broken = !j || ['network', 'not-json', 'server', 'busy', 'slow-down'].indexOf(err) >= 0;
    if (action !== 'version' && action !== 'ping') { dgCrumb(action + ' ' + (broken ? 'failed' : 'ok') + ' ' + (ms / 1000).toFixed(1) + 's'); dgSpeed(action, ms, !broken); }
    if (action === 'version' && hidden && err === 'network') return;   // the phone paused the quiet "anything new?" check while the app was away
    const o = { action: action, ms: ms, rid: rid, hidden: hidden, code: dgCode(stack) };
    if (broken) dgNote('error', Object.assign(o, { message: err + ': ' + ((j && j.message) || 'no answer') }));
    else if (ms > DG_SLOW_MS && action !== 'version' && action !== 'ping') dgNote('slow', Object.assign(o, { message: action + ' took over ' + DG_SLOW_MS / 1000 + ' s' }));
  } catch (e) { }
}
// Screens are timed from the tap to the moment they are drawn.
function dgScreen(name, started, result) {
  try {
    if (!dgScout()) return;
    const done = ok => { const ms = performance.now() - started; dgSpeed('screen: ' + name, ms, ok); if (ms > DG_SLOW_MS) dgNote('slow', { action: 'screen: ' + name, screen: name, ms: ms, message: name + ' screen took over ' + DG_SLOW_MS / 1000 + ' s to show' }); };
    if (result && typeof result.then === 'function') result.then(() => done(true), () => done(false)); else done(true);
  } catch (e) { }
}
function dgPageOpen() {
  if (DG.opened) return; DG.opened = true;
  try {
    const nav = performance.getEntriesByType('navigation')[0], ms = nav ? nav.domContentLoadedEventEnd : 0;
    if (!ms || !dgScout()) return;
    dgSpeed('page open', ms, true);
    if (ms > DG_SLOW_MS) dgNote('slow', { action: 'page open', message: 'the page took over ' + DG_SLOW_MS / 1000 + ' s to open', ms: ms });
  } catch (e) { }
}
// Sends what is waiting. Only for a signed-in scout; anything noted before sign-in waits on the device.
function dgFlush() { return dgSend().catch(() => { DG.busy = false; }); }
async function dgSend() {
  DG.timer = 0;
  if (DG.busy || !S.token || S.role !== 'finder' || navigator.onLine === false) return;
  const q = lsGet(DG_KEY, []), batch = q.slice(0, 20), stats = DG.stats;
  if (Object.keys(stats).length) { batch.push({ kind: 'speed', at: Date.now(), build: FP_BUILD, device: dgDevice(), stats: stats }); DG.stats = {}; }
  if (!batch.length) return;
  DG.busy = true;
  let r;
  try { r = await apiRaw0('diag', { events: batch }); } catch (e) { r = null; }
  DG.busy = false;
  if (r && r.ok) {
    if (r.on === false) { DG.off = true; DG.stats = {}; lsSet(DG_KEY, []); return; }
    const sent = new Set(batch.map(e => e.at + e.kind + e.action));
    lsSet(DG_KEY, lsGet(DG_KEY, []).filter(e => !sent.has(e.at + e.kind + e.action)));
    if (lsGet(DG_KEY, []).length) dgSoon(20000);
  } else if (r && (r.error === 'unknown' || r.error === 'setup')) { DG.off = true; }   // the script has not been updated yet: keep the few waiting entries and stop asking
  else { Object.keys(stats).forEach(k => { if (!DG.stats[k]) DG.stats[k] = stats[k]; }); dgSoon(300000); }
}
// Speed check: every call to the sheet is timed (name and milliseconds only, never what was sent) and the last 50 are kept in memory for the admin Settings "Speed check" card.
const SPEED = [], SPEED_HITS = { n: 0 }, SLOW_MS = 400;
let SPEED_BOOT = null;   // how long each part of the last big load took inside the script (sent back by the script)
function noteSpeed(action, ms, ok) { SPEED.push({ a: action, ms: ms, ok: !!ok, t: Date.now() }); if (SPEED.length > 50) SPEED.shift(); }
async function apiRaw(action, data) {
  // The request id lets the script's own timing be matched to this call if it goes wrong.
  const rid = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), stack = new Error().stack;
  const mine = dgScout() && !/^admin/.test(action);
  let hid = document.hidden; const onHide = () => { if (document.hidden) hid = true; }; if (mine && document.addEventListener) document.addEventListener('visibilitychange', onHide);
  const t0 = Date.now(), j = await apiRaw0(action, mine ? Object.assign({ rid: rid }, data) : data);
  if (mine && document.removeEventListener) document.removeEventListener('visibilitychange', onHide);
  if (mine) dgCall(action, j, Date.now() - t0, rid, hid, stack);
  noteSpeed(action === 'admin_boot' ? (data && data.rest ? 'admin_boot (rest)' : 'admin_boot (main)') : action, Date.now() - t0, j && j.ok);
  if (j && j.timing && typeof j.timing === 'object') SPEED_BOOT = Object.assign(action === 'admin_boot' && data && data.rest ? SPEED_BOOT || {} : {}, j.timing);
  return j;
}
// Google's script goes to sleep when nobody uses it and the first call after that is slow. A tiny "ping" as the sign-in screen opens (and when the page comes back to the front) wakes it before the first real tap.
let LAST_PING = 0;
function warmScript(force) {
  const n = Date.now(); if (!force && n - LAST_PING < 240000) return;
  LAST_PING = n; apiRaw('ping').catch(() => { });
}
async function apiRaw0(action, data) {
  const body = Object.assign({ action: action }, data || {});
  if (S.token) body.token = S.token;
  if (S.role === 'admin' && S.asFinder && action.indexOf('admin_') !== 0) body.asFinder = S.asFinder;
  let j;
  try {
    // The timer now covers reading the whole answer, not just the first reply bytes (a stalled body used to hang forever).
    // Plain reads give up after 20 seconds and try once more; anything that changes the sheet is never re-sent automatically.
    const safe = READS.indexOf(action) >= 0 || ['version', 'admin_boot', 'finder_boot'].indexOf(action) >= 0;
    let r, txt;
    for (let attempt = 0; ; attempt++) {
      const ac = new AbortController(), timer = setTimeout(() => ac.abort(), safe ? 20000 : 40000);
      try {
        r = await fetch(apiUrl(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', signal: ac.signal });
        txt = await r.text();
        break;
      } catch (e) {
        if (!(safe && attempt === 0 && e && e.name === 'AbortError')) throw e;
      } finally { clearTimeout(timer); }
    }
    try { j = JSON.parse(txt); if (!j || typeof j !== 'object') throw new Error('not an object'); }
    catch (pe) { return { ok: false, error: 'not-json', message: 'The server answered, but not with data (HTTP ' + r.status + '). In Apps Script, open Deploy > Manage deployments and check it is a Web app with "Who has access: Anyone".' }; }
  } catch (e) { return { ok: false, error: 'network', message: '' + (e && e.name === 'AbortError' ? 'The server took too long to answer. Press the button to try again.' : 'Cannot reach the server (' + (e && e.message ? e.message : 'network error') + ').') + ' Check your connection and that the script link at the top of this page is the right one.' }; }
  notePending(action, j);
  if (S.token === body.token) mergeSeen(action === 'finder_boot' ? j && j.announcements : j);
  if (S.role === 'admin' && j && j.ok && MOVES_PENDING.indexOf(action) >= 0) apiRaw('admin_finds', { status: 'Pending' });
  if (j && j.error === 'auth' && S.token) { signOut(true); }
  return j;
}
// Phones throw away per-tab storage when you leave the site. If you tick "Keep me signed in", your admin session (never the password) is also saved on this device until it ends or you sign out.
const KEEP_KEY = 'fp.keep';
function keptAdmin() { const k = lsGet(KEEP_KEY, null); if (k && k.token && k.expires > Date.now()) return k; if (k) lsSet(KEEP_KEY, null); return null; }
function signOut(expired) {
  const kept = lsGet(KEEP_KEY, null);
  if (kept && S.role === 'admin' && kept.token === S.token) lsSet(KEEP_KEY, null);
  if (keptFinder() && keptFinder().token === S.token) lsSet(KEEP_FINDER, null);
  CACHE.clear(); try { sessionStorage.removeItem(BOOT_KEY); localStorage.removeItem(BOOT_KEY); } catch (e) { } clearTimeout(WARM); WARM = null; S.ver = '';
  clearTimeout(SAVE.timer); SAVE.view = null;
  if (!expired && S.role === 'admin') { SAVE.ops = []; lsSet(SAVE_KEY, null); }
  if (S.role === 'admin') setPending(null);
  if (S.token && !expired) api('logout');
  S.role = null; closeSearch(); S.pgFind = ''; S.token = ''; S.name = ''; S.finderId = ''; S.asFinder = ''; S.openFind = null; S.welcome = null; S.brief = false; S.tour = null; S.help = false; S.tourDone = null; S.tourHidden = false;
  store('fp.role', null); store('fp.token', null); store('fp.name', null); store('fp.fid', null);
  render(expired ? 'Your session ended. Please sign in again.' : '');
}
const HINT_KEY = 'fp.hint';
const KEEP_FINDER = 'fp.keepf';          // a scout who ticked "Keep me signed in": the session (never the password) until it ends or they sign out
function keptFinder() { const k = lsGet(KEEP_FINDER, null); return k && k.token && k.fid && k.expires > Date.now() ? k : null; }
function signInHint() { const x = lsGet(HINT_KEY, null); return x && typeof x === 'object' && (x.id || x.un) ? x : null; }
function signedIn(role, j) {
  S.role = role; S.token = j.token; S.name = j.name || 'Admin'; S.finderId = j.finderId || '';
  store('fp.role', role); store('fp.token', j.token); store('fp.name', S.name); store('fp.fid', S.finderId);
  S.tab = role === 'admin' ? 'queue' : 'home'; S.homeLink = S.link = ''; S.openFind = null;
  if (role === 'admin') lsSet(KEEP_KEY, j.keep ? { token: j.token, name: S.name, expires: j.expires } : null);
  // Remember who signed in on this device (ID and username only, never the password) so the sign-in box can remind them.
  if (role === 'finder' && !j.adminActing && j.finderId) lsSet(HINT_KEY, { id: j.finderId, un: j.username || '' });
  if (role === 'finder') lsSet(KEEP_FINDER, j.keep && !j.adminActing ? { token: j.token, name: S.name, fid: S.finderId, expires: j.expires } : null);
  // The sign-in answer can carry the first screens, so the home screen draws from real data at once.
  if (j.boot && j.boot.ok) { try { const mainOnly = !!(j.boot.admin_finds && !j.boot.price_guide); if (mainOnly) LAST_MAIN = j.boot; seedCache(j.boot, mainOnly); BOOT_IN_LOGIN = true; setTimeout(warmAllLeads, 300); } catch (e) { BOOT_IN_LOGIN = false; } }
  render();
  seedFromSaved(); setTimeout(() => { prefetch(); pump(); startWarm(); reportFailures(); idleOcr(); }, BOOT_IN_LOGIN ? 100 : 400);
}
function loading(box) { box.textContent = ''; for (let i = 0; i < 3; i++) box.append(h('div', { class: 'skel', 'aria-hidden': 'true' })); box.setAttribute('aria-busy', 'true'); setTimeout(() => box.removeAttribute('aria-busy'), 4000); }
const ACCENTS = [['blue', '#1a73e8', 'Blue'], ['green', '#188a5b', 'Green'], ['purple', '#7c4dff', 'Purple'], ['orange', '#c25e00', 'Orange'], ['pink', '#d81b60', 'Pink']];
function applyLook() {
  const k = lsGet('fp.look', {}) || {};
  if (!HOST) return;
  [['theme', 'theme'], ['acc', 'acc'], ['dens', 'dens']].forEach(([a, key]) => { if (k[key]) HOST.setAttribute('data-' + a, k[key]); else HOST.removeAttribute('data-' + a); });
}
// Look and feel: theme, accent colour and spacing. Saved on this device only.
function appearance() {
  const k = Object.assign({}, lsGet('fp.look', {}) || {});
  const set = (key, v) => { if (v) k[key] = v; else delete k[key]; lsSet('fp.look', k); applyLook(); redraw(); };
  const seg = (key, opts) => h('div', { class: 'chips', role: 'group' }, opts.map(([v, t]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String((k[key] || '') === v), onclick: () => set(key, v) }, t)));
  const wrap = h('div', { class: 'card' }), redraw = () => { const n = appearance(); wrap.replaceWith(n); };
  wrap.append(h('h3', null, 'Appearance'), h('div', { class: 'mute' }, 'Saved on this device only.'),
    h('label', null, 'Theme'), seg('theme', [['', 'Match my device'], ['light', 'Light'], ['dark', 'Dark']]),
    h('label', null, 'Accent colour'), h('div', { class: 'row', style: 'gap:10px' }, ACCENTS.map(([v, c, t]) => h('button', { type: 'button', class: 'sw', style: 'background:' + c, title: t, 'aria-label': t, 'aria-pressed': String((k.acc || '') === v), onclick: () => set('acc', k.acc === v ? '' : v) }))),
    h('label', null, 'Spacing'), seg('dens', [['', 'Comfortable'], ['compact', 'Compact']]));
  return wrap;
}

// A small message at the bottom with an Undo button. It disappears by itself after 8 seconds.
let TOAST = null;
function toast(text, undoLabel, onUndo) {
  try { if (TOAST) { clearTimeout(TOAST.t); TOAST.el.remove(); } } catch (e) { }
  const el = h('div', { class: 'toast', role: 'status' }, h('span', null, text), onUndo ? h('button', { type: 'button', onclick: async () => { clearTimeout(TOAST.t); el.remove(); TOAST = null; await onUndo(); } }, undoLabel || 'Undo') : null);
  ROOT.append(el); TOAST = { el: el, t: setTimeout(() => { el.remove(); TOAST = null; }, 8000) };
}
function msg(kind, text) { return h('div', { class: 'msg ' + kind, role: kind === 'err' ? 'alert' : 'status' }, text); }
// Says when scout money goes into (or comes back out of) your Expenses tab. Calls made together are added up into one message.
let EXP = { at: 0, inn: 0, out: 0, note: '' };
function expenseToast(j) {
  if (!j.expensed && !j.outOfExpenses && !j.expenseNote) return;
  if (Date.now() - EXP.at > 5000) EXP = { at: 0, inn: 0, out: 0, note: '' };
  EXP.at = Date.now(); EXP.inn += j.expensed || 0; EXP.out += j.outOfExpenses || 0; EXP.note = j.expenseNote || EXP.note;
  toast([EXP.inn ? 'Added ' + cad(EXP.inn) + ' to Expenses.' : '', EXP.out ? 'Took ' + cad(EXP.out) + ' back out of Expenses: it now counts in the device cost.' : '', EXP.note].filter(Boolean).join(' '));
}

/* ---------- new finder sign-up: one screen, then an optional setup, then the tour ---------- */
// Everything typed stays in memory only until "Create account"; the password is never saved on the device.
// An invite link (...?invite=CODE) opens this screen with the code already in.
let INVITE_PARAM = (() => { try { const v = new URLSearchParams(location.search).get('invite'); return v ? v.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 40) : ''; } catch (e) { return ''; } })();
const SIGN = { inv: INVITE_PARAM, un: '', unOff: false, pw: '', cons: false };
function signReset() { INVITE_PARAM = ''; Object.assign(SIGN, { inv: '', un: '', unOff: false, pw: '', cons: false }); }
const UN_OK = /^[A-Za-z0-9._-]{3,20}$/;
// "Copy invite message": a ready-to-send text with the sign-up link, which opens the sign-up screen with the code already in.
async function copyInvite(name, code) {
  let base = '';
  try { const r = await api('admin_settings'); base = (r && r.settings && r.settings.finder_site_url) || ''; } catch (e) { }
  if (!base && !HOST.classList.contains('fp-embed')) base = location.origin + location.pathname;
  const link = base ? base.replace(/[?#].*$/, '') + '?invite=' + encodeURIComponent(code) : '';
  const text = 'Hey ' + name + '! \uD83D\uDC4B\n\nYou\'re invited to join the Finder team.\n\n' + (link ? '\uD83D\uDC49 Sign up here:\n' + link + '\n\n' : '') + '\uD83D\uDD11 Your invite code: ' + code + (link ? '' : '\n\nOpen the finder site, choose Sign up and enter it.') + '\n\n\u26A0\uFE0F Heads up: this invite only works once, so use it on your own device and don\'t share it.\n\nAny trouble signing up, just message me.';
  try { await navigator.clipboard.writeText(text); toast(link ? 'Invite message copied.' : 'Invite message copied. Add the finder site address in Settings to include a link.'); } catch (e) { toast('Could not copy. Select the code instead.'); }
}
function signUp() {
  const wrap = h('div'), out = h('div', { 'aria-live': 'polite' });
  const note = () => h('div', { class: 'mute fp-note', 'aria-live': 'polite' });
  const inv = h('input', { id: 'inv', value: SIGN.inv, autocapitalize: 'characters', autocomplete: 'off', spellcheck: 'false', maxlength: '40' }), invNote = note();
  const un = h('input', { id: 'un', value: SIGN.un, autocomplete: 'username', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', maxlength: '20' }), unNote = note();
  const pw = h('input', { id: 'pw', type: 'password', autocomplete: 'new-password', value: SIGN.pw }), rule = note();
  const eye = h('button', { type: 'button', class: 'btn', 'aria-pressed': 'false', onclick: () => { const on = pw.type === 'password'; pw.type = on ? 'text' : 'password'; eye.textContent = on ? 'Hide' : 'Show'; eye.setAttribute('aria-pressed', String(on)); } }, 'Show');
  const cons = h('input', { type: 'checkbox', id: 'cons', checked: SIGN.cons });
  const go = h('button', { class: 'btn pri au-go', type: 'submit' }, 'Create account');
  const unWrap = h('div');
  let okInv = false, seqI = 0, seqU = 0, tI = 0, tU = 0;
  const setNote = (el, kind, text) => { el.className = 'fp-note ' + (kind === 'good' ? 'good' : kind === 'bad' ? 'bad' : 'mute'); el.textContent = text; };
  const drawRule = () => { const ok = SIGN.pw.length >= 6; setNote(rule, SIGN.pw ? (ok ? 'good' : 'bad') : 'mute', (ok ? '✓ ' : '') + '6 or more characters. Easy ones like "password" or "123456" are not allowed.'); };
  const drawUn = () => { unWrap.textContent = ''; if (SIGN.unOff) { unWrap.append(h('div', { class: 'mute' }, 'Usernames are switched off right now. You will sign in with your Finder ID.')); return; } unWrap.append(h('label', { for: 'un' }, 'Username (3 to 20 letters or numbers)'), un, unNote); };
  async function checkInv() {
    const v = SIGN.inv.trim(), my = ++seqI; okInv = false;
    if (!v) { setNote(invNote, 'mute', ''); return; }
    setNote(invNote, 'mute', 'Checking...');
    let j; try { j = await api('check_invite', { inviteCode: v }); } catch (e) { j = null; }
    if (my !== seqI) return;
    if (!j) { setNote(invNote, 'mute', 'Could not check it right now. You can still press Create account.'); okInv = true; return; }
    if (j.ok) { okInv = true; setNote(invNote, 'good', '✓ Welcome, ' + j.name + '. This code is yours.'); if (j.usernamesOn === false) { SIGN.unOff = true; drawUn(); } else if (SIGN.un) checkUn(); }
    else setNote(invNote, 'bad', j.message || 'That invite code is not right.');
  }
  async function checkUn() {
    const v = SIGN.un.trim().replace(/^@/, ''), my = ++seqU;
    if (!v) { setNote(unNote, 'mute', ''); return; }
    if (!UN_OK.test(v)) { setNote(unNote, 'bad', 'Use 3 to 20 letters, numbers, dots, dashes or underscores.'); return; }
    if (!okInv) { setNote(unNote, 'mute', 'Enter your invite code first and I will check this name.'); return; }
    let j; try { j = await api('check_username', { inviteCode: SIGN.inv.trim(), username: v }); } catch (e) { j = null; }
    if (my !== seqU) return;
    if (!j || !j.ok) { setNote(unNote, 'mute', ''); return; }
    setNote(unNote, j.available ? 'good' : 'bad', j.available ? '✓ ' + v + ' is available' : (j.message || 'That name is taken. Try another.'));
  }
  inv.addEventListener('input', () => { SIGN.inv = inv.value; clearTimeout(tI); tI = setTimeout(checkInv, 500); });
  inv.addEventListener('blur', () => { clearTimeout(tI); checkInv(); });
  un.addEventListener('input', () => { SIGN.un = un.value; clearTimeout(tU); tU = setTimeout(checkUn, 450); });
  pw.addEventListener('input', () => { SIGN.pw = pw.value; drawRule(); });
  cons.addEventListener('change', () => { SIGN.cons = cons.checked; });
  const f = h('form', { novalidate: true },
    h('h3', null, 'Join the finder team'),
    h('p', { class: 'mute' }, 'One screen, about a minute. Photo and email come after, and both are optional.'),
    h('label', { for: 'inv' }, 'Invite code'), inv, invNote, unWrap,
    h('label', { for: 'pw' }, 'Password'), HOST.classList.contains('fp-embed') ? h('div', { class: 'row' }, h('div', { class: 'grow' }, pw), eye) : pwBox(pw), rule,
    h('label', { class: 'opt' }, cons, h('span', null, CONSENT_TEXT)),
    h('div', { class: 'au-end', style: 'margin-top:14px' }, go));
  drawUn(); drawRule();
  f.addEventListener('submit', async e => {
    e.preventDefault(); out.textContent = '';
    const u = SIGN.un.trim().replace(/^@/, '');
    const bad = !SIGN.inv.trim() ? ['inv', 'Enter your invite code.'] : !SIGN.unOff && !UN_OK.test(u) ? ['un', 'Pick a username of 3 to 20 letters, numbers, dots, dashes or underscores.'] : SIGN.pw.length < 6 ? ['pw', 'Your password needs at least 6 characters.'] : !SIGN.cons ? ['cons', 'Tick the box to agree to the finder terms.'] : null;
    if (bad) { out.append(msg('err', bad[1])); const el = f.querySelector('#' + bad[0]); if (el) el.focus(); return; }
    go.disabled = true; go.setAttribute('aria-busy', 'true');
    let j;
    try { j = await api('activate', { inviteCode: SIGN.inv.trim(), password: SIGN.pw, email: '', username: SIGN.unOff ? '' : u, consent: SIGN.cons, consentText: CONSENT_TEXT }); }
    catch (x) { j = { ok: false, message: 'Could not sign up. Check your connection and try again.' }; }
    go.disabled = false; go.removeAttribute('aria-busy');
    if (!j || !j.ok) {
      const m = (j && j.message) || 'Could not sign up.';
      if (j && j.error === 'off' && /username/i.test(m)) { SIGN.unOff = true; drawUn(); }
      out.append(msg('err', m));
      const el = /invite code/i.test(m) ? inv : /username/i.test(m) && !SIGN.unOff ? un : /password/i.test(m) ? pw : null; if (el) el.focus();
      return;
    }
    signReset();
    S.welcome = { id: j.finderId || '', un: j.username || '' };
    S.brief = true;
    signedIn('finder', j);
  });
  wrap.append(f, out);
  if (SIGN.inv) setTimeout(checkInv, 0);
  return wrap;
}
// Shown once, right after sign-up: two optional things, where to find your login, then the tour.
function briefing(box) {
  const w = S.welcome || {}, out = h('div', { 'aria-live': 'polite' });
  const picSlot = h('div'), file = h('input', { type: 'file', accept: 'image/*', class: 'sr', tabindex: '-1', 'aria-hidden': 'true' });
  const drawPic = src => { picSlot.replaceChildren(h('div', { class: 'pic' }, avatar(src || '', S.name || 'F', 72), h('div', { class: 'row picacts' }, h('button', { type: 'button', class: 'btn', onclick: () => file.click() }, src ? 'Change photo' : 'Choose photo')))); };
  file.addEventListener('change', async () => {
    const x = file.files && file.files[0]; if (!x) return;
    out.textContent = '';
    try {
      const img = await shrinkPhoto(x), r = await saveProfile('set_avatar', { image: img });
      if (r && r.ok) { drawPic(img); ROOT.querySelectorAll('.whoava').forEach(el => paintAvatar(el, r.avatar, r.name)); } else out.append(msg('err', 'Your photo did not save. You can add it under Profile.'));
    } catch (e) { out.append(msg('err', 'That picture could not be used. Pick a normal photo.')); }
  });
  drawPic('');
  const em = h('input', { id: 'bem', type: 'email', inputmode: 'email', autocomplete: 'email', placeholder: 'you@gmail.com' }), emOut = h('div', { 'aria-live': 'polite' });
  const emGo = h('button', { type: 'button', class: 'btn', onclick: async () => {
    const v = em.value.trim(); emOut.textContent = '';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { emOut.append(msg('err', 'That email address does not look right.')); return; }
    emGo.disabled = true; let r; try { r = await saveProfile('set_prefs', { email: v }); } catch (e) { r = null; } emGo.disabled = false;
    emOut.append(r && r.ok ? msg('good', 'Saved. To get alerts, open Profile later and press Send code to verify it.') : msg('err', (r && r.message) || 'Could not save. Try again.'));
  } }, 'Save email');
  const start = () => { S.welcome = null; openTour('b1'); };
  box.append(h('h2', null, 'Welcome, ' + S.name), h('p', { class: 'mute' }, 'Your account is ready. Two optional extras, then a short tour of the site.'),
    h('div', { class: 'card' }, h('h3', null, 'Profile photo (optional)'), h('div', { class: 'mute' }, 'So Isaiah knows who sent the lead. You can change it later in Profile.'), picSlot, file),
    h('div', { class: 'card' }, h('h3', null, 'Email for alerts (optional)'), h('div', { class: 'mute' }, 'A short email when a lead is accepted, passed or paid.'), h('label', { for: 'bem' }, 'Email (optional)'), em, emGo, emOut),
    h('div', { class: 'card' }, h('h3', null, 'Put this site on your home screen'), h('div', { class: 'mute' }, 'iPhone: open this page in Safari, tap Share, then Add to Home Screen. Android: open the browser menu and tap Add to Home screen. Then it opens like an app.')),
    h('div', { class: 'card' }, h('h3', null, 'Keep this for next time'), h('div', null, 'Finder ID: ', h('b', null, w.id || S.finderId)), w.un ? h('div', null, 'Username: ', h('b', null, w.un)) : null, h('div', { class: 'mute' }, 'Sign in with either one and the password you just chose.')),
    out,
    h('button', { type: 'button', class: 'btn pri', style: 'width:100%', onclick: start }, 'Start the tour (about 3 minutes)'),
    h('button', { type: 'button', class: 'btn', style: 'width:100%;margin-top:8px', onclick: () => { S.brief = false; S.welcome = null; S.tab = 'home'; render(); } }, 'Skip for now'),
    h('p', { class: 'mute', style: 'text-align:center' }, 'You can open the tour any time from the ? button at the top.'));
}

/* ---------- the tour, the help guide and the "?" button ---------- */
// Two parts: five hands-on steps (b1 to b5), then eight short screens (a1 to a8) where a scout taps each part of the site.
// Progress is saved on the finder's account and also on this device. Nothing in the tour sends or changes a real lead.
const BASICS = [['b1', 'How you earn'], ['b2', 'What counts as a good lead'], ['b3', 'Copy the listing link'], ['b4', 'Practice lead'], ['b5', 'What happens next']];
const PRACTICE_URL = 'https://www.kijiji.ca/v-cell-phone/practice-listing';
function minPayoutNow() { return S.opts && S.opts.minPayout !== undefined ? +S.opts.minPayout : 125; }
const optNum = (k, d) => (S.opts && S.opts[k] !== undefined && S.opts[k] !== '' ? +S.opts[k] : d);
const many = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
// Each area: name, one line, and its parts as [title, hint, what it does].
function tourAreas(info) {
  const r = info.rates, min = minPayoutNow(), nameDays = optNum('usernameWaitDays', 7), picMin = optNum('pictureWaitMinutes', 30), review = optNum('reviewDays', 14), disp = optNum('disputeDays', 14);
  return [
    ['a1', 'Home', 'Where you land each time.', [
      ['Send it in', 'Paste a listing link', 'Paste a link here to start a lead without opening the menu.'],
      ['Unsent drafts', 'Leads you have not sent', 'Leads you started but did not send. They are saved on this device only.'],
      ['Your tallies', 'Today, 7 days, all time', 'Counts of accepted, in negotiation, bought and pending. Tap a number to see those leads.'],
      ['Recent leads', 'Your newest ones', 'Tap one to see where it stands.'],
      ['Earnings and Rewards', 'Balance and points', 'A quick look. Tap Details or Open for the full screen.'],
      ['Price target changes', 'What moved lately', 'Models whose target changed. Check before you send.']]],
    ['a2', 'Send a lead', 'Extras that save you time.', [
      ['Fill it in for me', 'Link, text or screenshot', 'Reads the details for you. Facebook links cannot be read, so paste the listing text or add a screenshot. Always check what it filled in.'],
      ['Report a bad read', 'If it got something wrong', 'Sends it to Isaiah so the reader can be improved. Cover anything private in a screenshot first.'],
      ['Price guide', 'Add-ons and deductions', 'Shows the target for the model, plus extras that raise it and faults that lower it.'],
      ['If you negotiated', 'Extra details and a meetup', 'Add the item, model, new price, seller and place. Then check meetup times and pick a day and time.'],
      ['Saved automatically', 'Drafts and sending', 'Your typing is saved. Start the next lead while one sends. If one fails, it goes back to Drafts with the reason.'],
      ['Shortcuts', 'Copy last lead, hold to clear', 'Reuse your last lead, or press and hold to empty the form. No price on the listing? Tick No price listed.']]],
    ['a3', 'My leads', 'Every lead you have sent.', [
      ['Filters', 'Time and status', 'Show today, 7 days or all time, and only the status you want.'],
      ['A lead card', 'Status, price, date', 'Tap it to see its progress: Sent, Talking or Accepted, Bought, Paid.'],
      ['Negotiation pay', 'Small extra', 'Some negotiated leads earn a little extra. A label shows whether it is earned yet.'],
      ['Passed and Closed', 'Reason and tip', 'A passed lead may show why, with a tip for next time. Finished ones sit under Closed.'],
      ['History and notes', 'What happened', 'See when Isaiah opened it, what changed, and notes about the lead.'],
      ['Request a review', 'Something look off?', 'On a passed lead, ask for a second look within ' + many(review, 'day') + '. Pick a reason and add up to 3 screenshots.']]],
    ['a4', 'Earnings and payouts', 'Your money.', [
      ['Balance', 'Earned, paid, still owed', 'Finder fees and negotiation pay added together.'],
      ['Request payout', 'e-Transfer', 'Confirm your email. Money arrives in 1 to 7 days.' + (min > 0 ? ' You are reminded at ' + cad(min) + ' and can ask sooner.' : '')],
      ['Did it arrive?', 'A pop-up after a payment', 'Add a screenshot of the deposit to confirm. If nothing came, tap It didn\u2019t arrive.'],
      ['Payments', 'Receipts and messages', 'Every payment with its receipt. You have ' + many(disp, 'day') + ' to say one did not arrive, and you can message about it.'],
      ['Pay rates', r ? cad(r.sent) + ', ' + cad(r.negotiated) + ', ' + cad(r.delivered) : 'Per kind of lead', 'What each kind of lead pays right now.'],
      ['Export and Statement', 'Your records', 'Download the leads that earned, or a payout statement.']]],
    info.game === false ? null : ['a5', 'Rewards', 'Points, goals and badges.', [
      ['Overview', 'Points and level', 'Points you can spend, your level, and anything ready to collect.'],
      ['Goals', 'Daily, weekly, monthly', 'Finish a goal, then tap to collect its points.'],
      ['Badges and leaderboard', 'Progress over time', 'Earn badges and see your rank. Other scouts stay anonymous.'],
      ['Spend', 'Perks, cash, boosts', 'Hold to claim. Some need Isaiah to approve first.'],
      ['Money goal', 'Save toward something', 'Set an amount and watch it fill as you earn.'],
      ['Points', 'Ways to earn', 'What each action is worth. Some events multiply points.']]],
    ['a6', 'Price targets', 'The most Isaiah will pay. On a phone it is in the menu under your picture.', [
      ['Search and browse', 'By type and brand', 'Search a model, or open Phones, Laptops and the other tiles.'],
      ['Changed recently', 'Old and new price', 'Targets that moved in the last 7 days.'],
      ['Add-ons and deductions', 'What moves the price', 'Extras worth more and faults worth less.'],
      ['Suggest a change', 'Think a target is off?', 'Send a new range and why. You see whether it was accepted.']]],
    ['a7', 'Announcements', 'Messages from Isaiah. On a phone, the bell at the top.', [
      ['New messages', 'Shown on Home', 'Read a new one on Home and tap Got it.'],
      ['Past announcements', 'Always here', 'Read older ones again.'],
      ['Comments', 'Ask or reply', 'Comment under an announcement.'],
      ['Report a bug or idea', 'Tell Isaiah', 'Send a bug, suggestion or improvement from this screen.']]],
    ['a8', 'Profile and help', 'On a phone, tap your picture, top right.', [
      ['Photo and username', 'Optional', 'You can change your photo every ' + many(picMin, 'minute') + ' and your username every ' + many(nameDays, 'day') + '. You can sign in with the username.'],
      ['Email alerts', 'Verify to receive', 'Add your email, then enter the 6-digit code. You get emails about your leads and payments.'],
      ['Phone and password', 'Account', 'Phone is optional. Change your password here.'],
      ['Appearance', 'Theme, colour, spacing', 'Light or dark, your accent colour, and compact spacing. Saved on this device.'],
      ['Add to home screen', 'Opens like an app', 'iPhone: Share, then Add to Home Screen. Android: browser menu, then Add to Home screen. On Android you can also share a listing into the site.'],
      ['Help and sign out', 'Always available', 'Help and tour reopens any part of this walkthrough.']]]
  ].filter(Boolean);
}
const AREA_COUNT = () => tourAreas(TOUR_INFO).length;
let TOUR_INFO = { rates: null, game: undefined };
const tourKey = () => 'fp.tour.' + (S.finderId || 'me');
function tourDoneNow() { return [...new Set([].concat(Array.isArray(S.tourDone) ? S.tourDone : [], lsGet(tourKey(), [])))]; }
// Scouts who finished the earlier lesson-by-lesson tour are not asked to start again.
function oldTourDone() { const d = tourDoneNow(); return d.indexOf('8') >= 0 && d.indexOf('p') >= 0; }
function nextBasic() { const d = tourDoneNow(), x = BASICS.find(([id]) => d.indexOf(id) < 0); return x ? x[0] : ''; }
function areasLeft() { const d = tourDoneNow(); return tourAreas(TOUR_INFO).filter(a => d.indexOf(a[0]) < 0); }
async function loadTour() {
  try { const j = await api('profile'); if (j && j.ok) { S.tourDone = j.tourDone || []; S.tourHidden = !!j.tourCardHidden; if (j.opts) S.opts = j.opts; } } catch (e) { }
  try { const p = await api('my_payouts'); if (p && p.ok) TOUR_INFO = { rates: p.rates || null, game: !!p.game }; } catch (e) { }
}
function markLesson(id) {
  if (tourDoneNow().indexOf(id) >= 0) return;
  S.tourDone = (S.tourDone || []).concat(id);
  lsSet(tourKey(), tourDoneNow());
  if (S.role === 'finder' && !S.asFinder) api('tour_seen', { lesson: id }).catch(() => { });
}
function goTour(n) { S.tour = { n: n }; render(); scrollTo(scrollX, 0); }
function openTour(n) { S.help = false; S.brief = false; goTour(n || nextBasic() || 'rest'); }
function openHelp() { S.tour = null; S.help = true; render(); scrollTo(scrollX, 0); }
function closeTour() { S.tour = null; S.help = false; render(); scrollTo(scrollX, 0); }
function leaveTour() { S.tour = null; S.help = false; S.tab = 'home'; render(); scrollTo(scrollX, 0); }
function tourScreen(box) {
  if (!S.tour) return helpHub(box);
  const n = S.tour.n, wrap = h('div', { class: 'tr' });
  box.append(wrap);
  const draw = () => {
    wrap.textContent = '';
    if (n === 'rest') return restScreen(wrap);
    if (n === 'ready') return readyScreen(wrap);
    if (n[0] === 'a') return areaScreen(wrap, n);
    return basicScreen(wrap, n);
  };
  draw();
  // Pay rates and settings come from the server; draw again once they arrive (not in the middle of the practice lead).
  if (n !== 'b4') loadTour().then(() => { if (S.tour && S.tour.n === n && wrap.isConnected) { const at = scrollY, open = [...wrap.querySelectorAll('.tr-part > button[aria-expanded=true]')].map(x => x.dataset.k); draw(); open.forEach(k => { const x = wrap.querySelector('.tr-part > button[data-k="' + k + '"]'); if (x) x.click(); }); scrollTo(scrollX, at); } });
}
const trBtn = (cls, label, fn) => h('button', { type: 'button', class: 'btn ' + cls, onclick: fn }, label);
function basicScreen(wrap, n) {
  const i = BASICS.findIndex(b => b[0] === n);
  if (i < 0) return goTour('b1');
  const why = h('div', { class: 'mute tr-why', 'aria-live': 'polite' });
  const next = trBtn('pri', n === 'b1' ? 'Show me how' : 'Next', () => { markLesson(n); goTour(i === BASICS.length - 1 ? 'rest' : BASICS[i + 1][0]); });
  const lock = reason => { next.disabled = !!reason; why.textContent = reason || ''; };
  wrap.append(h('div', { class: 'row between' }, h('div', { class: 'mute grow' }, h('b', null, 'Step ' + (i + 1) + ' of ' + BASICS.length), ' \u00b7 ' + BASICS[i][1]), trBtn('', 'Skip for now', leaveTour)),
    h('div', { class: 'tr-bar', 'aria-hidden': 'true' }, BASICS.map((x, k) => h('i', { class: k <= i ? 'on' : '' }))));
  if (n === 'b1') {
    wrap.append(h('h2', null, 'Find a deal. Send the link. Get paid.'), h('p', { class: 'mute' }, 'You look for phones, laptops and PCs listed for less than they are worth. You never buy anything or spend your own money.'), payScheme());
  } else if (n === 'b2') {
    wrap.append(h('h2', null, 'What counts as a good lead'),
      h('div', { class: 'card' }, h('h3', null, '\u2713 Send it'), h('ul', null, h('li', null, 'A phone, laptop, PC or accessory'), h('li', null, 'Sold by a person, not a shop'), h('li', null, 'At or under the price target'))),
      h('div', { class: 'card' }, h('h3', null, '\u2715 Do not send'), h('ul', null, ['A shop or store listing', 'Heavily damaged, partial or repaired', 'Seller asks for money up front', 'Surface Laptop with 8GB RAM', 'Seller history looks wrong (check it)'].map(t => h('li', null, t)))));
  } else if (n === 'b3') {
    const out = h('div', { 'aria-live': 'polite' }), sheet = h('div', { class: 'card', style: 'display:none' });
    const share = trBtn('', 'Share', () => { sheet.style.display = ''; });
    sheet.append(h('div', { class: 'mute' }, 'Share menu'), trBtn('pri', 'Copy link', () => { out.replaceChildren(msg('good', 'Link copied. That is all you need.')); sheet.style.display = 'none'; lock(''); }));
    wrap.append(h('h2', null, 'Copy the listing link'), h('p', { class: 'mute' }, 'In Facebook or Kijiji, open the listing, tap Share, then Copy link. Try it here.'),
      h('div', { class: 'card' }, h('h3', null, 'Practice listing'), h('p', null, 'Used phone, $200'), share), sheet, out);
    lock('Tap Share, then Copy link, to go on.');
  } else if (n === 'b4') { practiceForm(wrap, lock); } else {
    const min = minPayoutNow();
    wrap.append(h('h2', null, 'What happens next'), h('ol', { class: 'card tr-steps' },
      h('li', null, h('b', null, 'Pending'), ': waiting for Isaiah to look.'),
      h('li', null, h('b', null, 'Accepted or bought'), ': you have earned your fee. Passed means not this time.'),
      h('li', null, h('b', null, 'Request your payout'), min > 0 ? ': you are reminded at ' + cad(min) + ', or ask sooner.' : ': from Home or Earnings.'),
      h('li', null, h('b', null, 'e-Transfer'), ': arrives in 1 to 7 days.'),
      h('li', null, h('b', null, 'Confirm it'), ': add a screenshot of the deposit when asked.')));
  }
  wrap.append(h('div', { class: 'tr-foot' }, why, h('div', { class: 'row' }, i > 0 ? trBtn('', 'Back', () => goTour(BASICS[i - 1][0])) : null, next)));
}
// Practice: the same three steps as the real form, on a pretend listing. Nothing here reaches the server.
function practiceForm(wrap, lock) {
  let type = '', sent = false;
  const url = h('input', { id: 'tr_url', readonly: 'readonly', placeholder: 'Your copied link goes here' });
  const s2 = h('div', { class: 'card', style: 'display:none' }), s3 = h('div', { class: 'card', style: 'display:none' });
  const price = h('input', { id: 'tr_price', inputmode: 'decimal', autocomplete: 'off' }), verdict = h('div', { 'aria-live': 'polite' }), tick = h('input', { type: 'checkbox' }), out = h('div', { 'aria-live': 'polite' });
  const send = h('button', { type: 'button', class: 'btn tr-send', disabled: 'disabled' }, 'Send practice lead');
  const check = () => {
    const v = parseFloat(price.value.replace(/[^0-9.]/g, ''));
    verdict.replaceChildren(...(v > 0 ? [v <= 220 ? msg('good', 'Great price, at or under target.') : msg('warn', 'Likely too high. You can still send it.')] : []));
    const got = [!!url.value, !!type, v > 0, tick.checked].filter(Boolean).length;
    send.style.setProperty('--fill', got * 25 + '%'); send.classList.toggle('ready', got === 4); send.disabled = got < 4 || sent;
  };
  const paste = trBtn('', 'Paste the link', () => { url.value = PRACTICE_URL; paste.disabled = true; s2.style.display = ''; check(); });
  price.addEventListener('input', check); tick.addEventListener('change', check);
  s2.append(h('h3', null, '2. What did you do?'), ...[['sent', 'I found it'], ['neg', 'I negotiated the price'], ['del', 'They deliver']].map(([v, t]) => h('label', { class: 'opt' }, h('input', { type: 'radio', name: 'tr_type', value: v, onchange: () => { type = v; s3.style.display = ''; check(); } }), h('span', null, t))));
  s3.append(h('h3', null, '3. Price and check'), h('label', { for: 'tr_price' }, 'Asking price (practice target $220)'), price, verdict, h('label', { class: 'opt', style: 'margin-top:10px' }, tick, h('span', null, 'I checked the seller and it is not on the Do not send list.')), send, out);
  send.onclick = () => { sent = true; send.disabled = true; out.replaceChildren(msg('good', 'Practice lead "sent". Nothing was really sent, and Isaiah never sees it.')); lock(''); };
  wrap.append(h('h2', null, 'Try a practice lead'), h('p', { class: 'mute' }, 'A pretend listing at $200. The real form has these same three steps.'),
    h('div', { class: 'card' }, h('h3', null, '1. Paste the link'), h('label', { for: 'tr_url' }, 'Listing link'), url, h('div', { style: 'margin-top:8px' }, paste)), s2, s3);
  lock('Finish the practice lead to go on.');
}
function areaRows() {
  const d = tourDoneNow();
  return tourAreas(TOUR_INFO).map(([id, name]) => h('button', { type: 'button', class: 'h-row', onclick: () => goTour(id) }, h('span', null, h('b', null, name)), h('span', { class: 'st ' + (d.indexOf(id) >= 0 ? 'Accepted' : '') }, d.indexOf(id) >= 0 ? '\u2713 Seen' : 'Open')));
}
function restScreen(wrap) {
  const total = AREA_COUNT(), left = areasLeft();
  wrap.append(h('h2', null, 'Basics done. Now see the whole site.'), h('p', { class: 'mute' }, total + ' short screens. Tap any part of a screen to learn what it does. ' + (total - left.length) + ' of ' + total + ' finished.'),
    left.length ? h('button', { type: 'button', class: 'btn pri tr-wide', onclick: () => goTour(left[0][0]) }, left.length === total ? 'Show me the rest' : 'Continue: ' + left[0][1]) : h('div', { class: 'msg good' }, 'You have seen the whole site.'),
    h('div', { class: 'card' }, ...areaRows()),
    h('button', { type: 'button', class: 'btn tr-wide', onclick: () => goTour('ready') }, left.length ? 'Finish later' : 'Done'));
}
function areaScreen(wrap, id) {
  const all = tourAreas(TOUR_INFO), i = all.findIndex(a => a[0] === id);
  if (i < 0) return goTour('rest');
  const [, name, line, parts] = all[i], nx = all[i + 1], seen = new Set();
  wrap.append(h('div', { class: 'row between' }, trBtn('', 'All areas', () => goTour('rest')), h('div', { class: 'mute' }, (i + 1) + ' of ' + all.length)), h('h2', null, name), h('p', { class: 'mute' }, line + ' Tap each part.'),
    ...parts.map(([t, hint, text], k) => {
      const info = h('div', { class: 'tr-info', role: 'status', hidden: true }, text), num = h('i', { 'aria-hidden': 'true' }, String(k + 1));
      const btn = h('button', { type: 'button', 'aria-expanded': 'false', 'data-k': String(k), onclick: () => {
        const open = info.hidden; info.hidden = !open; btn.setAttribute('aria-expanded', open ? 'true' : 'false'); seen.add(k);
        num.classList.add('seen'); num.textContent = open ? String(k + 1) : '\u2713';
        if (seen.size === parts.length) markLesson(id);
      } }, num, h('span', null, h('b', null, t), h('span', { class: 'mute' }, hint)));
      return h('div', { class: 'card tr-part' }, btn, info);
    }),
    h('div', { class: 'tr-foot' }, h('button', { type: 'button', class: 'btn pri tr-wide', onclick: () => { markLesson(id); goTour(nx ? nx[0] : 'ready'); } }, nx ? 'Next: ' + nx[1] : 'Finish')));
}
function readyScreen(wrap) {
  // This is the one welcome: the Home welcome card and the email nudge do not repeat straight after it.
  const done = () => { lsSet(welcomeKey(), new Date().toISOString()); lsSet('fp.emailprompt.' + (S.finderId || 'me'), Date.now() + 14 * 86400000); if (!S.asFinder) api('welcome_seen').catch(() => { }); };
  done();
  wrap.append(h('h2', null, 'You are ready, ' + S.name + '.'), h('p', { class: 'mute' }, 'Welcome to the team. Here is a good first day.'),
    h('div', { class: 'card' }, h('ol', null, h('li', null, 'Open Price targets and pick one model to watch.'), h('li', null, 'Find a listing at or under its target.'), h('li', null, 'Tap Send a lead and send it in.'))),
    h('p', { class: 'mute' }, 'Lost later? Open Help and tour (on a phone, under your picture) to reopen any step or area.'),
    h('div', { class: 'tr-foot' }, h('button', { type: 'button', class: 'btn pri tr-wide', onclick: leaveTour }, 'Go to Home'), h('button', { type: 'button', class: 'btn tr-wide', onclick: () => goTour('rest') }, 'See all areas of the site')));
}
const QUICK = [
  ['How do I send a lead?', 'Copy the listing link, tap the Send a lead button, paste it, check the price, say what happened, tick the box, press Send.'],
  ['What does Passed mean?', 'Isaiah is not going ahead with that one. Open the lead to read its tip for next time.'],
  ['When do I get paid?', 'When your lead is bought or accepted for pay. Request a payout from Home or Earnings once you are owed the minimum. It arrives in 1 to 7 days.'],
  ['I sent something by mistake', 'Tell Isaiah what happened and which lead it was. He can sort it out.'],
  ['Where is my saved draft?', 'On Home, tap "unsent drafts".']
];
function helpHub(box) {
  const d = tourDoneNow(), nx = nextBasic(), left = areasLeft(), started = BASICS.some(([id]) => d.indexOf(id) >= 0);
  box.append(h('div', { class: 'row between' }, h('h2', { class: 'grow' }, 'How it works'), h('button', { type: 'button', class: 'btn', onclick: closeTour }, 'Close')),
    h('p', { class: 'mute' }, 'Lost? Start here. Open any step or area, in any order.'),
    nx ? h('button', { type: 'button', class: 'btn pri', style: 'width:100%', onclick: () => openTour(nx) }, started ? 'Resume: ' + BASICS.find(x => x[0] === nx)[1] : 'Start the tour')
      : left.length ? h('button', { type: 'button', class: 'btn pri', style: 'width:100%', onclick: () => openTour(left[0][0]) }, 'Continue: ' + left[0][1]) : h('div', { class: 'msg good' }, 'You have finished the whole tour.'),
    h('h3', null, 'The basics'),
    h('div', { class: 'card' }, ...BASICS.map(([id, t], i) => { const done = d.indexOf(id) >= 0; return h('button', { type: 'button', class: 'h-row', onclick: () => openTour(id) }, h('span', null, h('b', null, (i + 1) + '. ' + t)), h('span', { class: 'st ' + (done ? 'Accepted' : '') }, done ? 'Done' : 'Open')); })),
    h('h3', null, 'Every part of the site'), h('div', { class: 'card' }, ...areaRows()),
    h('h3', null, 'Quick answers'), h('div', { class: 'card' }, ...QUICK.map(([q, a]) => h('details', null, h('summary', null, q), h('p', { class: 'mute' }, a)))));
}
// The "?" in the header: what this screen is for, and the way into the full guide.
const TAB_HELP = {
  home: 'Home shows your money, your recent leads and the newest price targets.',
  send: 'Paste a listing link, check the price, say what happened, tick the box and press Send. Nothing is final until you press Send.',
  rewards: 'Rewards shows your points and goals.',
  mine: 'My leads shows every lead you sent and where it stands: Pending, In negotiation, Accepted or Passed. Open one to read its tip.',
  drafts: 'Drafts are leads you started and saved. Finish and send them when you are ready.',
  prices: 'Price targets show the most Isaiah will pay for each model. Check one before you send.',
  earn: 'Earnings shows what you earned, what was paid and what you are owed. You can request a payout here once you are owed ' + '$125' + ' or more.',
  news: 'Announcements are messages from Isaiah.',
  profile: 'Profile is for your photo, username, email and password.'
};
function helpPopup() {
  let t = TAB_HELP[S.tab] || 'Use the tabs to move around.';
  if (S.tab === 'earn') t = t.replace('$125', cad(minPayoutNow()));
  const p = popUp('Help', h('p', null, t), h('button', { type: 'button', class: 'btn pri', style: 'width:100%', onclick: () => { p.close(); openHelp(); } }, 'Open the full guide'), h('button', { type: 'button', class: 'btn', style: 'width:100%;margin-top:8px', onclick: () => p.close() }, 'Close'));
}
function helpButton() {
  return h('button', { type: 'button', class: 'btn helpbtn', 'aria-label': 'Help', onclick: helpPopup }, '?');
}
// A card on Home until the tour is done: Resume it, or hide it for good.
function tourCard() {
  if (S.asFinder) return null;
  const card = h('section', { class: 'card h-tour', style: 'display:none' });
  loadTour().then(() => {
    const nx = nextBasic(), left = areasLeft();
    if (S.tourHidden || oldTourDone() || (!nx && !left.length)) return;
    const started = BASICS.some(([id]) => tourDoneNow().indexOf(id) >= 0);
    card.replaceChildren(h('h3', null, nx ? 'Feeling lost?' : 'See the rest of the site'), h('div', { class: 'mute' }, !nx ? (AREA_COUNT() - left.length) + ' of ' + AREA_COUNT() + ' areas seen.' : started ? 'Pick up the tour where you left off. It takes a few minutes.' : 'A short, hands-on tour shows how the site works.'),
      h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { type: 'button', class: 'btn pri', onclick: () => openTour(nx || left[0][0]) }, !nx ? 'Continue' : started ? 'Resume the tour' : 'Start the tour'), h('button', { type: 'button', class: 'btn', onclick: openHelp }, 'All steps'),
        h('button', { type: 'button', class: 'btn', onclick: () => { S.tourHidden = true; card.style.display = 'none'; api('tour_seen', { hideCard: true }).catch(() => { }); toast('Hidden. Help and tour always brings it back.'); } }, 'Hide this card')));
    card.style.display = '';
  });
  return card;
}

/* ---------- home: the first screen a finder sees ---------- */
function shared() { try { return !!sessionStorage.getItem('fp.share'); } catch (e) { return false; } }
function goTab(tab) { if (tab === 'send') { openSend(); return; } S.tab = tab; S.openFind = null; render(); scrollTo(scrollX, 0); }
// One card on Home. It fills itself when its data arrives, so a slow or failed read never blocks the others.
function homeCard(cls, heading, linkText, tab, action, fill) {
  const body = h('div', null, h('div', { class: 'skel', 'aria-hidden': 'true' }));
  const card = h('section', { class: 'card ' + cls }, h('div', { class: 'row between' }, h('h3', { class: 'grow' }, heading), linkText ? h('button', { type: 'button', class: 'btn', onclick: () => goTab(tab) }, linkText) : null), body);
  const fail = () => body.replaceChildren(h('div', { class: 'mute' }, 'Could not load this right now.'));
  api(action).then(j => { if (!j || !j.ok) return fail(); body.replaceChildren(...[].concat(fill(j)).filter(Boolean)); }).catch(fail);
  return card;
}
// A gentle, optional nudge for finders who have not added an email. "Not now" hides it for 14 days on this device. Not shown while the admin previews a finder.
function emailPrompt() {
  if (S.asFinder) return null;
  const key = 'fp.emailprompt.' + (S.finderId || 'me');
  if (Date.now() < lsGet(key, 0)) return null;
  const card = h('section', { class: 'card h-email', style: 'display:none' });
  api('profile').then(j => {
    if (!j || !j.ok || j.email) return;
    const em = h('input', { id: 'hem', type: 'email', inputmode: 'email', autocomplete: 'email', placeholder: 'you@gmail.com', 'aria-label': 'Email address (optional)' }), out = h('div', { 'aria-live': 'polite' });
    const go = h('button', { type: 'button', class: 'btn pri' }, 'Save email');
    const save = async () => {
      const v = em.value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { out.replaceChildren(msg('err', 'That email address does not look right.')); return; }
      go.disabled = true;
      let r; try { r = await saveProfile('set_prefs', { email: v }); } catch (e) { r = null; }
      go.disabled = false;
      if (!r || !r.ok) { out.replaceChildren(msg('err', (r && r.message) || 'Could not save. Try again.')); return; }
      card.replaceChildren(h('h3', null, 'Email saved'), h('div', { class: 'mute' }, 'One more step: open Profile and press Send code to verify it. Alerts only go to verified emails.'),
        h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { type: 'button', class: 'btn pri', onclick: () => goTab('profile') }, 'Go to Profile')));
    };
    go.addEventListener('click', save); em.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
    card.replaceChildren(h('h3', null, 'Add your email (optional)'), h('div', { class: 'mute' }, 'Get a short email when a lead is accepted, rejected or paid. You can skip this and add it later in Profile.'),
      h('label', { for: 'hem' }, 'Email (optional)'), em,
      h('div', { class: 'row', style: 'margin-top:8px' }, go, h('button', { type: 'button', class: 'btn', onclick: () => { lsSet(key, Date.now() + 14 * 86400000); card.remove(); } }, 'Not now')), out);
    card.style.display = '';
  }).catch(() => { });
  return card;
}
function homeScreen() {
  const link = h('input', { id: 'hl', type: 'url', inputmode: 'url', placeholder: 'Paste the listing link', autocomplete: 'off', value: S.homeLink, oninput: () => { S.homeLink = link.value; } });
  const drafts = loadDrafts().length;
  const send = h('form', { class: 'card h-send', novalidate: true, onsubmit: e => { e.preventDefault(); S.link = link.value.trim(); S.homeLink = ''; goTab('send'); } },
    h('h3', null, 'Found a deal? Send it in.'), h('label', { for: 'hl' }, 'Listing link'),
    h('div', { class: 'h-go' }, link, h('button', { type: 'submit', class: 'btn pri' }, 'Send a lead')),
    drafts ? h('button', { type: 'button', class: 'btn h-drafts', onclick: () => goTab('drafts') }, 'You have ' + drafts + ' unsent draft' + (drafts === 1 ? '' : 's')) : null);
  const tallies = homeCard('h-tally', 'Your tallies', '', '', 'my_finds', j => {
    const ranges = h('div', { class: 'ranges', role: 'group', 'aria-label': 'Time period' }), tiles = h('div', { class: 'tiles h-tiles' });
    const since = r => { const d = new Date(); d.setHours(0, 0, 0, 0); if (r === 'week') d.setDate(d.getDate() - 6); return d; };
    const count = (r, k) => j.tally ? j.tally[r][k] : j.finds.filter(f => (r === 'all' || new Date(f['Submitted At']) >= since(r)) && (k === 'all' || (k === 'bought' ? f['Purchased'] === 'yes' : f['Status'] === k))).length;
    const draw = () => {
      ranges.replaceChildren(...[['today', 'Today'], ['week', '7 days'], ['all', 'All time']].map(([r, t]) => h('button', { type: 'button', class: 'slot', 'aria-pressed': String(S.mineRange === r), onclick: e => { const i = [...ranges.children].indexOf(e.currentTarget); S.mineRange = r; draw(); ranges.children[i].focus(); } }, t)));
      tiles.replaceChildren(...[['Accepted', 'Accepted'], ['In negotiation', 'In negotiation'], ['bought', 'Bought'], ['Pending', 'Pending']].map(([k, t]) => h('button', { type: 'button', class: 'tile', onclick: () => { S.mineKind = k; goTab('mine'); } },
        h('b', null, String(count(S.mineRange, k))), h('span', null, h('i', { class: t, 'aria-hidden': 'true' }), t))));
    };
    draw();
    return [ranges, tiles];
  });
  const progress = homeCard('h-game', 'Rewards', 'Open', 'rewards', 'my_payouts', j => j.game ? rewardsSummary(j) : (card => { card.style.display = 'none'; return null; })(progress));
  const earned = homeCard('h-money', 'Earnings', 'Details', 'earn', 'my_payouts', j => moneyHome(j));
  const recent = homeCard('h-leads', 'Recent leads', 'See all', 'mine', 'my_finds', j => j.finds.length ? j.finds.slice().sort((a, b) => new Date(b['Submitted At']) - new Date(a['Submitted At'])).slice(0, 3).map(f => {
    const state = f['Purchased'] === 'yes' ? 'Bought' : f['Status'];
    return h('button', { type: 'button', class: 'h-row', onclick: () => { S.openFind = f['Find ID']; render(); scrollTo(scrollX, 0); } },
      h('span', null, h('b', null, title(f)), h('span', { class: 'mute' }, fmt(f['Submitted At']))), h('span', null, h('span', { class: 'st ' + (state === 'Bought' ? 'Accepted' : String(state).replace(/\s+/g, '-')) }, state === 'Rejected' ? 'Passed' : state), ' ', negPill(f)));
  }) : h('div', { class: 'mute' }, 'No leads yet. Paste a listing link above, or tap the + button, to send your first one. Its status shows up here.'));
  const targets = homeCard('h-prices', 'Price target changes', 'All targets', 'prices', 'price_guide', j => {
    const list = j.changes || [];
    if (!list.length) return h('div', { class: 'mute' }, 'No price changes in the last 7 days. When a target changes it shows up here, so check All targets before you send a lead.');
    return list.slice(0, 3).map(x => h('div', { class: 'h-row' }, h('span', null, h('b', null, x.model), h('span', { class: 'mute' }, x.oldLo === null ? 'Target ' + cadR(x.lo, x.hi) : 'Was ' + cadR(x.oldLo, x.oldHi) + ', now ' + cadR(x.lo, x.hi))),
      h('span', { class: 'st In-negotiation' }, x.oldLo === null ? 'New' : 'Updated'))).concat(list.length > 3 ? h('div', { class: 'mute' }, 'and ' + (list.length - 3) + ' more') : []);
  });
  return h('div', { class: 'home' }, h('h2', null, 'Welcome back, ' + (S.asFinder || S.name)), h('p', { class: 'mute' }, 'Here is where your leads stand.'),
    h('div', { class: 'h-grid' }, h('div', { class: 'h-col' }, send, tourCard(), emailPrompt(), tallies, recent), h('div', { class: 'h-col' }, earned, progress, targets)));
}

/* ---------- price targets ---------- */
const seenPriceKey = () => 'fp.prices.' + (S.finderId || 'me');
function countPrices() {
  // Uses what is already on this device, so a tab switch sends no extra request; it only asks the server when nothing has been loaded yet.
  const got = (j) => { if (S.role === 'admin' && !S.asFinder) { if (j && j.ok) labelGuideTab(j); return; }
    const t = $$('.tab').find(x => /^Price targets/.test(x.textContent)); if (!t || !j || !j.ok) return;
    const seen = lsGet(seenPriceKey(), []), n = (j.changes || []).filter(x => seen.indexOf(x.id) < 0).length;
    t.textContent = 'Price targets' + (n && S.tab !== 'prices' ? ' (' + n + ' new)' : ''); t.toggleAttribute('data-new', !!n && S.tab !== 'prices'); syncHdr(); };
  if (S.role !== 'finder' && !(S.role === 'admin' && !S.asFinder)) return;
  const c = peek('price_guide'); if (c) return got(c);
  api('price_guide').then(got).catch(() => { });
}
// Brand shown on the Finder's Price targets page. Same idea as the brand column in the admin Price guide editor.
function guideBrand(name) {
  const n = String(name || '').trim(); if (!n) return 'Other';
  const w = (/^[a-z0-9]+/i.exec(n) || [''])[0].toLowerCase();
  const map = { macbook: 'Apple', iphone: 'Apple', ipad: 'Apple', airpods: 'Apple', apple: 'Apple', surface: 'Microsoft', pixel: 'Google', galaxy: 'Samsung', rtx: 'Graphics card laptops', gtx: 'Graphics card laptops', hp: 'HP', msi: 'MSI', asus: 'ASUS', ps5: 'Sony', playstation: 'Sony' };
  return map[w] || w.charAt(0).toUpperCase() + w.slice(1);
}
const GUIDE_KIND_LABEL = { 'Phone': 'Phones', 'PC / Laptop': 'Laptops', 'Desktop': 'Desktops', 'Accessory': 'Accessories' };
// Desktops are told apart by name only, so the sheet's Item Type stays 'PC / Laptop'.
const GUIDE_DESKTOP_RE = /\b(gaming pc|desktop|tower|all-in-one|imac|mac mini|workstation)\b/i;
const guideKindOf = it => (it.k === 'PC / Laptop' && GUIDE_DESKTOP_RE.test(it.n || '')) ? 'Desktop' : (it.k || 'Other');
// Groups guide items as type > brand > models. Types in a fixed order, brands A to Z, models keep the guide's own order.
function groupGuide(items) {
  const kinds = new Map();
  Object.keys(GUIDE_KIND_LABEL).forEach(k => kinds.set(k, new Map()));
  items.forEach(it => { const k = guideKindOf(it); if (!kinds.has(k)) kinds.set(k, new Map()); const b = guideBrand(it.n), m = kinds.get(k); if (!m.has(b)) m.set(b, []); m.get(b).push(it); });
  return [...kinds].filter(([, m]) => m.size).map(([k, m]) => ({ k: k, label: GUIDE_KIND_LABEL[k] || k, brands: [...m].sort((a, b) => a[0].localeCompare(b[0])).map(([b, list]) => ({ b: b, list: list })) }));
}
async function priceTargets(box) {
  loading(box);
  const j = await api('price_guide');
  box.textContent = '';
  box.append(h('h2', null, 'Price targets'));
  if (!j.ok) { box.append(msg('err', j.message || 'Could not load.')); return; }
  applyGuide(j);
  const changes = j.changes || [], by = new Map(changes.map(x => [x.model, x]));
  const range = (lo, hi) => cadR(lo, hi);
  const now = x => [x.oldLo === null ? null : h('s', { class: 'mute' }, range(x.oldLo, x.oldHi)), ' ', h('b', null, (x.oldLo === null ? 'New: ' : '') + range(x.lo, x.hi))];
  const recent = changes.length ? h('details', { class: 'card recent' }, h('summary', null, 'Changed in the last 7 days (' + changes.length + ')'), changes.map(x => h('div', { style: 'margin-top:8px' }, h('div', { class: 'row between' }, h('span', { class: 'grow' }, x.model), h('span', null, now(x))), x.note ? h('div', { class: 'mute' }, x.note) : null))) : null;
  const canSuggest = Array.isArray(j.requests);       // missing until the new finder script is deployed
  const mine = h('div'), openFor = new Map();
  const drawMine = () => {
    openFor.clear(); (j.requests || []).forEach(r => { if (r.status === 'pending') openFor.set(r.model, r); });
    mine.textContent = '';
    if (!(j.requests || []).length) return;
    mine.append(h('details', { class: 'card' }, h('summary', null, 'Your suggestions' + (openFor.size ? ' (' + openFor.size + ' waiting)' : '')), j.requests.slice(0, 15).map(r => h('div', { style: 'margin-top:8px' },
      h('div', { class: 'row between' }, h('span', { class: 'grow' }, r.model + ': ' + range(r.lo, r.hi)), h('span', { class: 'st ' + REQ_STATE[r.status][0] }, REQ_STATE[r.status][1])),
      r.reply ? h('div', { class: 'mute' }, 'Isaiah: ' + r.reply) : null))));
  };
  const suggestBox = it => {
    const waiting = openFor.get(it.n), out = h('div');
    const field = (label, value) => { const el = h('input', { inputmode: 'decimal', maxlength: '7', value: String(value) }); return [h('label', { class: 'grow' }, label, el), el]; };
    const [loBox, lo] = field('Low ($)', waiting ? waiting.lo : it.lo), [hiBox, hi] = field('High ($)', waiting ? waiting.hi : it.hi);
    const why = h('input', { maxlength: '200', value: waiting ? waiting.reason : '' });
    const sendIt = h('button', { type: 'button', class: 'btn pri', onclick: async () => {
      sendIt.disabled = true; out.textContent = '';
      const r = await api('price_suggest', { model: it.n, lo: lo.value, hi: hi.value, reason: why.value, fromLo: it.lo, fromHi: it.hi });
      sendIt.disabled = false;
      if (!r.ok) { out.append(msg('err', r.message || 'Could not send.')); return; }
      j.requests = r.requests; drawMine(); draw(); toast('Suggestion sent.');
    } }, waiting ? 'Update suggestion' : 'Send suggestion');
    return h('details', { class: 'suggest' }, h('summary', null, waiting ? 'Suggestion waiting: ' + range(waiting.lo, waiting.hi) : 'Suggest a change'),
      h('div', { class: 'row' }, loBox, hiBox), h('label', null, 'Why (optional)', why), h('div', { class: 'row', style: 'margin-top:8px' }, sendIt), out);
  };
  const list = h('div'), tools = h('div', { class: 'pttools' }), openKeys = new Set(), allKeys = [];
  let picked = null;   // the tile the finder tapped; null shows the tiles
  const find = h('input', { type: 'search', placeholder: 'Search a model', 'aria-label': 'Search a model', oninput: () => draw() });
  // One closed-by-default section. What the finder opened is remembered while they stay on this page; a search opens every section that has a match.
  const section = (key, cls, label, count, upd, body, searching) => {
    allKeys.push(key);
    const d = h('details', { class: cls }, h('summary', null, h('span', { class: 'ptchev', 'aria-hidden': 'true' }), h('span', { class: 'grow' }, label), upd ? h('span', { class: 'ptupd' }, upd + ' updated') : null, h('span', { class: 'ptcnt', 'aria-label': count + ' models' }, String(count))), body);
    d.open = searching || openKeys.has(key);
    d.addEventListener('toggle', () => { if (!find.value.trim()) { if (d.open) openKeys.add(key); else openKeys.delete(key); } });
    return d;
  };
  const modelCard = it => { const x = by.get(it.n); return h('div', { class: 'card target' }, h('div', { class: 'row between' }, h('b', { class: 'grow' }, it.n), x ? h('span', { class: 'st In-negotiation' }, x.oldLo === null ? 'New' : 'Updated') : null, h('b', null, range(it.lo, it.hi))),
      x && x.oldLo !== null ? h('div', { class: 'mute' }, 'Was ', h('s', null, range(x.oldLo, x.oldHi))) : null,
      it.note ? h('div', { class: 'mute' }, it.note) : null, it.low ? h('div', { class: 'mute' }, 'Low priority') : null,
      canSuggest ? suggestBox(it) : null); };
  const draw = () => {
    const t = find.value.trim().toLowerCase();
    const items = G.items.filter(it => !t || (it.n + ' ' + (it.a || []).join(' ')).toLowerCase().indexOf(t) >= 0);
    const groups = groupGuide(items), cur = t ? null : groups.find(kd => kd.k === picked);
    if (!cur) picked = null;
    if (recent) recent.hidden = !!t || !!cur;
    allKeys.length = 0; list.textContent = ''; tools.textContent = '';
    const upd = arr => arr.filter(it => by.has(it.n)).length;
    const tally = kd => ({ total: kd.brands.reduce((n, x) => n + x.list.length, 0), upd: kd.brands.reduce((n, x) => n + upd(x.list), 0) });
    const openAll = [h('button', { type: 'button', class: 'btn', onclick: () => { allKeys.forEach(k => openKeys.add(k)); draw(); } }, 'Open all'),
      h('button', { type: 'button', class: 'btn', onclick: () => { allKeys.forEach(k => openKeys.delete(k)); draw(); } }, 'Close all')];
    if (!items.length) { tools.append(h('span', { class: 'mute grow' }, '0 of ' + G.items.length + ' models')); list.append(h('div', { class: 'card mute' }, 'No models match.')); return; }
    if (t) {                       // a search shows every match, with its type and brand opened
      tools.append(h('span', { class: 'mute grow' }, items.length + ' of ' + G.items.length + ' models'), ...openAll);
      groups.forEach(kd => {
        const n = tally(kd);
        list.append(section('s/' + kd.k, 'ptg ptkind', kd.label, n.total, n.upd, h('div', { class: 'ptbody' }, kd.brands.map(bd => section('s/' + kd.k + '/' + bd.b, 'ptg ptbrand', bd.b, bd.list.length, upd(bd.list), h('div', { class: 'ptmodels' }, bd.list.map(modelCard)), true))), true));
      });
    } else if (cur) {              // one tile opened: its brands, each closed until tapped
      const n = tally(cur);
      tools.append(h('button', { type: 'button', class: 'btn', onclick: () => { picked = null; draw(); } }, '\u2039 Back'), h('b', { class: 'grow ptttl' }, cur.label + ' (' + n.total + ')'), ...openAll);
      cur.brands.forEach(bd => list.append(section('p/' + cur.k + '/' + bd.b, 'ptg ptbrand', bd.b, bd.list.length, upd(bd.list), h('div', { class: 'ptmodels' }, bd.list.map(modelCard)), false)));
    } else {                       // home: one big tile per type
      tools.append(h('span', { class: 'mute grow' }, G.items.length + ' models'));
      list.append(h('div', { class: 'pttiles' }, groups.map(kd => { const n = tally(kd);
        return h('button', { type: 'button', class: 'pttile', 'data-kind': kd.k, onclick: () => { picked = kd.k; draw(); } }, h('b', null, kd.label), h('span', { class: 'mute' }, n.total + ' models'), n.upd ? h('span', { class: 'ptupd' }, n.upd + ' updated') : null); })));
    }
  };
  const c = G.cfg || {}, extra = [];
  if (c.colorHi) extra.push('Non-standard colour: add ' + cadR(c.colorLo, c.colorHi));
  if (c.storStep) extra.push('Storage: add $' + c.storStep + ' per step above 128GB');
  if (c.tbHi) extra.push('1TB or more: extra ' + cadR(c.tbLo, c.tbHi));
  const bullets = a => h('ul', null, a.filter(Boolean).map(x => h('li', null, x)));
  drawMine();
  box.append(...[h('p', { class: 'mute' }, 'All prices CAD.' + (canSuggest ? ' Think a target is off? Suggest a change.' : '')), mine, find, tools, recent, list,
    h('details', { class: 'card' }, h('summary', null, 'Add-ons and deductions'), h('b', null, 'Add-ons'), bullets(extra.concat(G.addNotes || [])), h('b', null, 'Deductions to look for'), bullets(G.deductNotes || []))].filter(Boolean));
  draw();
  lsSet(seenPriceKey(), changes.map(x => x.id));
}

/* ---------- pay scheme and announcements ---------- */
// Your current pay rates, as finders see them (read from the script, so a rate change shows up by itself).
function payScheme() {
  const rows = h('div', null, h('div', { class: 'mute' }, 'Loading...'));
  api('my_payouts').then(j => {
    rows.textContent = '';
    if (!j || !j.ok || !j.rates) { rows.append(h('div', { class: 'mute' }, 'Pay rates are not available right now.')); return; }
    rows.append(...[['sent', 'You send a listing'], ['negotiated', 'You also negotiate a lower price'], ['delivered', 'You negotiate and the seller delivers']].map(([k, t]) => h('div', { class: 'row between', style: 'margin-top:8px' }, h('span', { class: 'grow' }, t), h('b', null, cad(j.rates[k])))));
    const nc = S.opts && S.opts.negPayCents;
    if (nc > 0) rows.append(h('div', { class: 'row between', style: 'margin-top:8px' }, h('span', { class: 'grow' }, 'Your lead goes into negotiation (paid even if it is not bought)'), h('b', null, cad(nc / 100))));
  }).catch(() => { rows.textContent = ''; rows.append(h('div', { class: 'mute' }, 'Pay rates are not available right now.')); });
  return h('div', { class: 'card pay' }, h('h3', null, 'Pay scheme'), h('div', { class: 'mute' }, 'CAD per lead. You are paid when your lead is bought, or when it is accepted for pay.'), rows);
}
const seenKey = () => 'fp.news.' + (S.finderId || 'me');
// Announcements you pressed "Got it" on. New ones show on Home; these show under Past announcements.
// The first time, anything already read on the Announcements tab counts as past.
const ackKey = () => 'fp.ack.' + (S.finderId || 'me');
const acked = () => lsGet(ackKey(), null) || lsGet(seenKey(), []);
const isPast = n => n.welcome || acked().indexOf(n.id) >= 0;
// The sheet keeps what this scout closed; this device keeps a copy so it closes at once. Anything closed here that the sheet does not know yet is sent up.
const SENT_SEEN = []; let VISIT_SENT = false;
function mergeSeen(j) {
  if (!j || !j.ok || !Array.isArray(j.seen) || !Array.isArray(j.items) || S.role !== 'finder' || S.asFinder) return;
  const here = acked(), missing = j.items.filter(n => !n.welcome && here.indexOf(n.id) >= 0 && j.seen.indexOf(n.id) < 0).map(n => n.id);
  lsSet(ackKey(), here.concat(j.seen.filter(x => here.indexOf(x) < 0)));
  const fresh = missing.filter(id => SENT_SEEN.indexOf(id) < 0);   // each id is reported once per visit (the screen redraws several times while the first report is still on its way)
  if (fresh.length) { SENT_SEEN.push(...fresh); setTimeout(() => api('news_seen', { ids: fresh }).catch(() => { }), 0); }
}
function newAnnouncement(n) {
  return newsCard(n, h('div', { style: 'margin-top:10px' }, h('button', { type: 'button', class: 'btn pri', onclick: () => { lsSet(ackKey(), acked().filter(x => x !== n.id).concat(n.id)); if (!S.asFinder) api('news_seen', { ids: [n.id] }).catch(() => { }); goTab('news'); } }, 'Got it')));
}
function commentBlock(n, admin, ready, open, update) {
  const wrap = h('div', { style: 'margin-top:10px' });
  if (!ready) return wrap;
  let to = null;
  const box = h('textarea', { maxlength: '500', 'aria-label': 'Comment on ' + n.title, placeholder: 'Write a comment' }), out = h('div', { 'aria-live': 'polite' }), target = h('div', { class: 'mute' });
  const aim = c => { to = c; target.textContent = ''; if (!admin) return; target.append(to ? 'Replying privately to ' + to.who + '. ' : 'Your comment goes to everyone.'); if (to) target.append(h('button', { type: 'button', class: 'btn', onclick: () => aim(null) }, 'Cancel reply')); };
  (n.comments || []).forEach(c => wrap.append(h('div', { class: 'note' }, h('b', null, c.who), h('div', { style: 'white-space:pre-wrap;overflow-wrap:anywhere' }, c.message), h('div', { class: 'mute' }, fmt(c.at)),
    admin ? h('div', { class: 'row between', style: 'margin-top:6px' }, c.finderId ? h('button', { type: 'button', class: 'btn', onclick: () => { aim(c); box.focus(); } }, 'Reply') : null,
      sureBtn('Remove', 'Tap again to remove', 'bad', async () => { const r = await api('admin_remove_comment', { commentId: c.id }); if (r.ok) update(r); else toast(r.message || 'Could not remove.'); })) : null)));
  const btn = h('button', { type: 'button', class: 'btn', onclick: async () => {
    out.textContent = '';
    if (!box.value.trim()) { out.append(msg('err', 'Type a comment first.')); return; }
    btn.disabled = true;
    const r = await api('add_comment', Object.assign({ id: n.id, message: box.value }, admin && to ? { finderId: to.finderId } : {}));
    btn.disabled = false;
    if (r.ok) update(r, n.id); else out.append(msg('err', r.message || 'Could not post.'));
  } }, 'Comment');
  aim(null);
  wrap.append(box, admin ? target : h('div', { class: 'mute' }, open ? 'Other finders can see your comment, with your username.' : 'Only you and Isaiah can see your comment.'), h('div', { style: 'margin-top:8px' }, btn), out);
  return wrap;
}
function newsCard(n, extra) {
  return h('div', { class: 'card' }, h('div', { class: 'row between' }, h('h3', { class: 'grow' }, n.title), n.important ? h('span', { class: 'st Pending' }, 'Important') : null),
    n.welcome ? h('div', null, welcomeBody()) : h('p', { class: 'measure', style: 'white-space:pre-wrap;overflow-wrap:anywhere' }, n.message), h('div', { class: 'mute' }, fmt(n.at)), extra || null);
}
// Puts the number of unread announcements on the finder's tab.
function countNews() {
  if (S.role !== 'finder') return;
  const got = (j) => { const t = $$('.tab').find(x => /^Announcements/.test(x.textContent)); if (!t || !j || !j.ok) return;
    const n = j.items.filter(x => !isPast(x)).length;
    t.textContent = 'Announcements' + (n ? ' (' + n + ' new)' : ''); t.toggleAttribute('data-new', !!n); syncHdr(); };
  const c = peek('announcements'); if (c) return got(c);
  api('announcements').then(got).catch(() => { });
}
function feedbackCard(j, admin) {
  const list = h('div'), out = h('div', { 'aria-live': 'polite' });
  const draw = items => {
    list.textContent = '';
    if (!items.length) list.append(h('p', { class: 'mute' }, admin ? 'No reports yet.' : 'You have not sent any yet.'));
    items.forEach(x => list.append(h('div', { style: 'margin-top:10px' }, h('div', { class: 'row between' }, h('b', { class: 'grow' }, x.kind + (admin ? ' from ' + x.who : '')), h('span', { class: 'mute' }, x.done ? 'Done' : 'Open')),
      h('div', { style: 'white-space:pre-wrap;overflow-wrap:anywhere' }, x.message),
      admin ? h('button', { type: 'button', class: 'btn', onclick: async () => { const r = await api('admin_feedback_done', { feedbackId: x.id, done: !x.done }); if (r.ok) draw(r.feedback); else toast(r.message || 'Could not save.'); } }, x.done ? 'Reopen' : 'Mark done') : null)));
  };
  let form = null;
  if (!admin) {
    const kind = h('select', { id: 'fbk' }, ['Suggestion', 'Bug', 'Improvement'].map(k => h('option', { value: k }, k))), text = h('textarea', { id: 'fbm', maxlength: '500' });
    const btn = h('button', { type: 'submit', class: 'btn pri' }, 'Send');
    form = h('form', { onsubmit: async e => {
      e.preventDefault(); out.textContent = '';
      if (!text.value.trim()) { out.append(msg('err', 'Describe it first.')); return; }
      btn.disabled = true;
      const r = await api('add_feedback', { kind: kind.value, message: text.value });
      btn.disabled = false;
      if (!r.ok) { out.append(msg('err', r.message || 'Could not send.')); return; }
      text.value = ''; draw(r.feedback); out.append(msg('good', 'Sent. Thank you!'));
    } }, h('label', { for: 'fbk' }, 'Type'), kind, h('label', { for: 'fbm' }, 'What happened, or what would help?'), text, h('div', { style: 'margin-top:10px' }, btn), out);
  }
  const open = (j.feedback || []).filter(x => !x.done).length;
  draw(j.feedback || []);
  return h('details', { class: 'card' }, h('summary', null, admin ? 'Suggestions and bugs (' + open + ' open)' : 'Report a bug or suggest an improvement'), form, list);
}
async function news(box, admin) {
  loading(box);
  let j = await api('announcements');
  const mine = !admin && j.ok && !S.asFinder ? lsGet(welcomeKey(), null) : null;
  if (mine && !j.items.some(x => x.welcome)) j.items.push({ id: 'welcome', at: mine, title: 'Welcome to the team', welcome: true });
  box.textContent = '';
  box.append(h('h2', null, 'Announcements'));
  const waiting = h('div');
  if (!admin) box.append(waiting, h('h3', null, 'Past announcements'));
  if (!j.ok) { box.append(msg('err', j.message || 'Could not load.')); return; }
  const list = h('div');
  const draw = () => {
    list.textContent = '';
    const shown = admin ? j.items : j.items.filter(isPast), fresh = j.items.length - shown.length;
    waiting.replaceChildren(...(fresh ? [h('div', { class: 'card row between' }, h('span', { class: 'grow' }, fresh + ' new announcement' + (fresh === 1 ? ' is' : 's are') + ' waiting on Home.'), h('button', { type: 'button', class: 'btn', onclick: () => goTab('home') }, 'Go to Home'))] : []));
    if (!shown.length) list.append(h('div', { class: 'card mute' }, admin ? 'Nothing posted yet.' : 'No past announcements yet.'));
    // Anything half typed on another announcement survives a redraw.
    shown.forEach(n => list.append(newsCard(n, h('div', null, n.welcome ? null : commentBlock(n, admin, j.commentsReady, j.commentsPublic, (r, sent) => {
      const kept = {}; $$('textarea', list).forEach(t => { const k = t.getAttribute('aria-label'); if (t.value) kept[k] = t.value; });
      if (sent) { const done = j.items.find(x => x.id === sent); if (done) delete kept['Comment on ' + done.title]; }
      j = r; draw(); $$('textarea', list).forEach(t => { t.value = kept[t.getAttribute('aria-label')] || ''; });
    }), admin ? h('div', { style: 'margin-top:8px' }, sureBtn('Remove announcement', 'Tap again to remove it for everyone', 'bad', async () => {
      const r = await api('admin_remove_announcement', { id: n.id }); if (r.ok) { j = r; draw(); } else toast(r.message || 'Could not remove.');
    })) : null))));
  };
  if (admin) {
    const title = h('input', { id: 'nt', maxlength: '80' }), text = h('textarea', { id: 'nm', maxlength: '1500' }), imp = h('input', { type: 'checkbox', id: 'ni' }), out = h('div', { 'aria-live': 'polite' });
    const btn = h('button', { class: 'btn pri', type: 'submit' }, 'Post to all finders');
    box.append(h('form', { class: 'card', onsubmit: async e => {
      e.preventDefault(); out.textContent = '';
      if (!title.value.trim() || !text.value.trim()) { out.append(msg('err', 'Give the announcement a title and a message.')); return; }
      btn.disabled = true;
      const r = await api('admin_post_announcement', { title: title.value, message: text.value, important: imp.checked });
      btn.disabled = false;
      if (!r.ok) { out.append(msg('err', r.message || 'Could not post.')); return; }
      j = r; title.value = ''; text.value = ''; imp.checked = false; draw(); out.append(msg('good', 'Posted. Every finder can see it now.'));
    } }, h('label', { for: 'nt' }, 'Title'), title, h('label', { for: 'nm' }, 'Message'), text,
      h('label', { class: 'opt' }, imp, h('span', null, 'Mark as important (stays at the top) (optional)')), h('div', { style: 'margin-top:10px' }, btn), out));
  }
  draw(); box.append(feedbackCard(j, admin), list);
}

/* ---------- signed-out screens ---------- */
// The standalone site gets the full sign-in page. The Finders tab inside the dashboard keeps its compact tabs (Sign in, Sign up, Admin).
const AUTH_CSS = `:host(:not(.fp-embed)[data-out]) header.top{display:none}
:host(:not(.fp-embed)[data-out]) main.wrap{max-width:none;padding:0}
:host(:not(.fp-embed)) #app.auth{display:block;max-width:none;margin:0}
:host(:not(.fp-embed)) .au{display:flex;flex-wrap:wrap;min-height:100vh;min-height:100dvh}
.au-brand{flex:1 1 440px;display:flex;flex-direction:column;justify-content:space-between;gap:32px;box-sizing:border-box;padding:56px clamp(24px,5vw,72px);background:var(--p-card);border-right:1px solid var(--p-line)}
.au-logo{display:flex;align-items:center;gap:12px;font-weight:700;font-size:18px}.au-logo img{width:40px;height:40px}
.au-hero h1{margin:0 0 14px;font-size:clamp(30px,4.2vw,52px);line-height:1.08;letter-spacing:-.02em}.au-hero p{margin:0;color:var(--p-mute);max-width:40ch}
.au-steps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:22px}.au-steps li{display:flex;gap:16px}.au-steps b{display:block}.au-steps small{display:block;font-size:14px;color:var(--p-mute)}
.au-n{flex:none;width:36px;height:36px;border-radius:18px;border:1px solid var(--p-line);display:flex;align-items:center;justify-content:center;font-weight:700;color:var(--p-acc)}
.au-foot{font-size:13px;color:var(--p-mute)}
.au-main{flex:1 1 440px;display:flex;align-items:center;justify-content:center;box-sizing:border-box;padding:40px 24px}
.au-card{width:100%;max-width:430px;box-sizing:border-box;display:flex;flex-direction:column;gap:16px;background:var(--p-card);border:1px solid var(--p-line);border-radius:24px;padding:32px}
.au-seg{position:relative;display:grid;grid-template-columns:1fr 1fr;background:var(--p-bg);border-radius:14px;padding:4px}
.au-thumb{position:absolute;top:4px;bottom:4px;left:4px;width:calc(50% - 4px);border-radius:11px;background:var(--p-acc);transition:transform .38s cubic-bezier(.34,1.56,.64,1)}
.au-seg[data-m=invite] .au-thumb{transform:translateX(100%)}
.au .au-seg button{position:relative;min-height:44px;border:0;background:none;color:var(--p-mute);font:inherit;font-weight:700;cursor:pointer}
.au .au-seg button[aria-selected=true]{color:var(--p-ink)}
.au form{display:flex;flex-direction:column;gap:12px}.au form label{margin:0;color:var(--p-text);font-size:14px;font-weight:600}.au form label.opt{font-weight:400}.au form .fp-note:empty{display:none}.au form>div:not([class]){display:flex;flex-direction:column;gap:6px}.au form h3{margin:0}.au form p{margin:0}
.au .au-field{display:flex;flex-direction:column;gap:6px}
.au input:not([type=checkbox]){box-sizing:border-box;width:100%;min-height:50px;border-radius:12px}
.au input.au-bad{border-color:var(--p-bad)}
.au-pw{position:relative}.au .au-pw input{padding-right:74px}
.au .au-eye{position:absolute;right:4px;top:3px;height:44px;padding:0 12px;border:0;background:none;color:var(--p-acc);font:inherit;font-weight:600;cursor:pointer}
.au .au-who{display:flex;align-items:center;gap:12px;padding:10px 12px;border:1px solid var(--p-line);border-radius:14px}
.au-who>span.au-txt{flex:1;min-width:0;line-height:1.3;overflow-wrap:anywhere}.au-who small{display:block;font-size:14px;color:var(--p-mute)}
.au-ava{flex:none;width:40px;height:40px;border-radius:20px;display:flex;align-items:center;justify-content:center;font-weight:700;background:color-mix(in srgb,var(--p-acc) 30%,transparent)}
.au .au-link{min-height:44px;padding:0 10px;border:0;background:none;color:var(--p-acc);font:inherit;font-weight:600;cursor:pointer}
.au .au-keep{display:flex;align-items:center;gap:14px;min-height:44px;cursor:pointer}.au-keep b{display:block;font-weight:600}.au-keep small{display:block;font-weight:400;font-size:13px;color:var(--p-mute);line-height:1.3}
.au input.au-switch{-webkit-appearance:none;appearance:none;flex:none;position:relative;width:52px;height:30px;min-height:0;margin:0;padding:0;border:0;border-radius:15px;background:color-mix(in srgb,var(--p-mute) 45%,transparent);cursor:pointer}
.au input.au-switch::after{content:'';position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:12px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.35);transition:transform .38s cubic-bezier(.34,1.56,.64,1),width .2s}
.au input.au-switch:active::after{width:28px}
.au input.au-switch:checked{background:var(--p-acc)}.au input.au-switch:checked::after{transform:translateX(22px)}.au input.au-switch:checked:active::after{transform:translateX(18px)}
.au .au-go{position:relative;overflow:hidden;width:100%;min-height:54px;border-radius:14px;font-weight:700;transition:transform .3s cubic-bezier(.34,1.56,.64,1)}
.au .au-go:active{transform:scale(.97)}
.au .au-go[aria-busy=true]::after{content:'';position:absolute;top:0;bottom:0;left:0;width:40%;background:rgba(255,255,255,.35);animation:au-run 1.1s linear infinite}
@keyframes au-run{from{transform:translateX(-100%)}to{transform:translateX(250%)}}
.au-shake{animation:au-shake .4s}@keyframes au-shake{20%,60%{transform:translateX(-7px)}40%,80%{transform:translateX(7px)}}
.au .au-admin{align-self:center;min-height:44px;border:0;background:none;color:var(--p-mute);font:inherit;font-size:14px;text-decoration:underline;cursor:pointer}
.au :focus-visible{outline:3px solid var(--p-acc);outline-offset:2px}
@media (max-width:899px){:host(:not(.fp-embed)) .au{flex-direction:column;flex-wrap:nowrap}.au-brand{flex:none;gap:18px;padding:24px 24px 8px;background:none;border:0}.au-steps,.au-foot{display:none}.au-hero h1{margin-bottom:8px}
.au-main{flex:1;align-items:stretch;padding:12px 24px calc(20px + env(safe-area-inset-bottom))}.au-card{background:none;border:0;border-radius:0;padding:0}
.au-box{flex:1;display:flex;flex-direction:column}.au-box>form{flex:1}.au-end{margin-top:auto}}
@media (prefers-reduced-motion:reduce){.au *,.au *::before,.au *::after{animation:none!important;transition:none!important}}`;
// Show/Hide sits inside the password box.
function pwBox(pw) {
  const eye = h('button', { type: 'button', class: 'au-eye', 'aria-pressed': 'false', onclick: () => { const on = pw.type === 'password'; pw.type = on ? 'text' : 'password'; eye.textContent = on ? 'Hide' : 'Show'; eye.setAttribute('aria-pressed', String(on)); } }, 'Show');
  return h('div', { class: 'au-pw' }, pw, eye);
}
function authBrand() {
  const step = (n, t, d) => h('li', null, h('span', { class: 'au-n', 'aria-hidden': 'true' }, n), h('span', null, h('b', null, t), h('small', null, d)));
  return h('section', { class: 'au-brand' },
    h('div', { class: 'au-logo' }, h('img', { src: 'icon.svg', alt: '' }), 'Finder Portal'),
    h('div', { class: 'au-hero' }, h('h1', null, 'Find it. Send it.', h('br'), 'Get paid.'), h('p', null, 'Send resale leads and see where each one stands.')),
    h('ol', { class: 'au-steps' }, step('1', 'Send a listing link', 'Paste it in and the form fills what it can.'), step('2', 'Follow its status', 'See each lead move from Pending to a decision.'), step('3', 'Get paid', 'Track what you have earned and request a payout.')),
    h('div', { class: 'au-foot' }, 'Invite only. Ask for a code to join.'));
}
function renderAuth(notice) {
  const app = $('#app'); app.textContent = '';
  const site = !HOST.classList.contains('fp-embed');
  let mode = INVITE_PARAM ? 'invite' : 'login';
  const box = h('div', { class: 'au-box' });
  // Built once so the highlight can slide between Sign in and Sign up.
  const pick = k => h('button', { type: 'button', role: 'tab', 'data-k': k, onclick: () => { mode = k; draw(); } }, k === 'login' ? 'Sign in' : 'Sign up');
  const seg = h('div', { class: 'au-seg', role: 'tablist', 'aria-label': 'Sign in or sign up' }, h('span', { class: 'au-thumb', 'aria-hidden': 'true' }), pick('login'), pick('invite'));
  function draw() {
    box.textContent = '';
    const out = h('div', { 'aria-live': 'polite' });
    if (site) {
      seg.hidden = mode === 'admin'; seg.style.display = mode === 'admin' ? 'none' : '';
      seg.setAttribute('data-m', mode);
      $$('button', seg).forEach(t => t.setAttribute('aria-selected', String(t.getAttribute('data-k') === mode)));
    }
    const tabs = site ? null : h('div', { class: 'tabs', role: 'tablist' },
      [['login', 'Sign in'], ['invite', 'Sign up'], ['admin', 'Admin']].map(([k, t]) => h('button', { class: 'tab', role: 'tab', 'aria-selected': String(mode === k), onclick: () => { mode = k; draw(); } }, t)));
    const adminLink = () => h('button', { type: 'button', class: 'au-admin', onclick: () => { mode = mode === 'admin' ? 'login' : 'admin'; draw(); } }, mode === 'admin' ? 'Back to scout sign in' : 'Admin sign in');
    if (mode === 'invite') {
      box.append(...[tabs, signUp(), site ? adminLink() : null].filter(Boolean));
      return;
    }
    const f = h('form', { novalidate: true });
    const keepRow = () => site
      ? h('label', { class: 'au-keep' }, h('input', { type: 'checkbox', id: 'keep', class: 'au-switch', role: 'switch' }), h('span', null, h('b', null, 'Keep me signed in'), h('small', null, 'Only on your own, locked phone or computer')))
      : h('label', { class: 'opt' }, h('input', { type: 'checkbox', id: 'keep' }), h('span', null, 'Keep me signed in on this device (only on your own, locked phone or computer)'));
    const pw = h('input', { id: 'pw', type: 'password', autocomplete: 'current-password', required: true });
    const pwField = label => h('div', { class: 'au-field' }, h('label', { for: 'pw' }, label), site ? pwBox(pw) : pw);
    let fid = null;
    if (mode === 'login') {
      const hint = signInHint(), who = hint ? (hint.un || hint.id) : '';
      fid = h('input', { id: 'fid', autocomplete: 'username', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', required: true, value: who });
      const fidField = h('div', { class: 'au-field' }, h('label', { for: 'fid' }, 'Finder ID or username'), fid);
      const forget = () => { lsSet(HINT_KEY, null); draw(); const x = $('#fid', box); if (x) x.focus(); };
      if (hint && site) {
        // The box stays in the form (password managers need it) but is out of sight while the remembered name is shown.
        const card = h('div', { class: 'au-who' }, h('span', { class: 'au-ava', 'aria-hidden': 'true' }, who.charAt(0).toUpperCase()),
          h('span', { class: 'au-txt' }, h('b', null, 'Welcome back'), h('small', null, who, hint.un ? ' · Finder ID ' + hint.id : '')),
          h('button', { type: 'button', class: 'au-link', onclick: forget }, 'Not me'));
        fidField.style.display = 'none';
        // If a password manager fills in a different account, show the box so it is clear who is signing in.
        const check = () => { if (fid.value !== who) { card.remove(); fidField.style.display = ''; } };
        fid.addEventListener('input', check); fid.addEventListener('change', check);
        f.append(card, fidField);
      } else {
        if (hint) f.append(h('div', { class: 'msg good' }, 'Last signed in on this device as ', h('b', null, who), hint.un ? ' (Finder ID ' + hint.id + ')' : '', '. ', h('button', { class: 'btn', type: 'button', onclick: forget }, 'Not me')));
        f.append(fidField);
      }
    } else if (site) f.append(h('h3', null, 'Admin sign in'));
    f.append(pwField(mode === 'admin' && !site ? 'Admin password' : 'Password'), keepRow());
    const btn = h('button', { class: 'btn pri' + (site ? ' au-go' : ''), type: 'submit' }, 'Sign in');
    const end = h('div', { class: 'au-field au-end' }, ...[site ? out : null, btn, site ? adminLink() : null].filter(Boolean));
    if (!site) end.style.marginTop = '14px';
    f.append(end);
    f.addEventListener('submit', async e => {
      e.preventDefault();
      if (btn.disabled) return;
      out.textContent = '';
      const keep = $('#keep', f).checked;
      [fid, pw].forEach(x => x && x.classList.remove('au-bad'));
      const miss = fid && !fid.value.trim() ? [fid, 'Enter your Finder ID or username.'] : !pw.value ? [pw, 'Enter your password.'] : null;
      if (miss) {
        out.append(msg('err', miss[1])); miss[0].classList.add('au-bad'); miss[0].focus();
        btn.classList.remove('au-shake'); void btn.offsetWidth; btn.classList.add('au-shake');
        return;
      }
      // Feedback inside 100 ms: the button changes the moment it is pressed, so a slow first answer never looks like nothing happened.
      btn.disabled = true; const btnText = btn.textContent; btn.textContent = 'Signing in...'; btn.setAttribute('aria-busy', 'true');
      let j;
      try {
        if (mode === 'login') { j = await api('login', { finderId: fid.value.trim(), password: pw.value, wantBoot: true }); if (j && j.ok) j.keep = keep; }
        else { j = await api('admin_login', { password: pw.value, keep: keep, wantBoot: true }); if (j && j.ok) j.keep = keep; }
      } catch (x) { j = { ok: false, message: 'Could not sign in. Check your connection and try again.' }; }
      btn.disabled = false; btn.textContent = btnText; btn.removeAttribute('aria-busy');
      if (j && j.ok) return signedIn(mode === 'admin' ? 'admin' : 'finder', j);
      btn.classList.remove('au-shake'); void btn.offsetWidth; btn.classList.add('au-shake');
      out.append(msg('err', (j && j.message) || 'Could not sign in.'));
      if (mode === 'login' && j && j.error === 'invalid') out.append(h('div', { class: 'mute' }, 'Tip: use your Finder ID or your username. Capital letters and a leading @ do not matter.'));
    });
    box.append(...[tabs, f, site ? null : out].filter(Boolean));
  }
  draw();
  const warn = notice ? msg('warn', notice) : null;
  if (site) app.append(h('div', { class: 'au' }, authBrand(), h('div', { class: 'au-main' }, h('div', { class: 'au-card' }, ...[warn, seg, box].filter(Boolean)))));
  else app.append(...[h('h2', null, 'Welcome'), h('p', { class: 'mute' }, 'Send resale leads and see where each one stands.'), warn, box].filter(Boolean));
}

/* ---------- profile pictures ---------- */
const AVATAR_MAX = 30000;
const okPic = s => typeof s === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+\/]+={0,2}$/.test(s);
// A round picture, or the first letter of the name when there is none.
function avatar(src, name, size) {
  const el = h('span', { class: 'ava', style: '--ava:' + (size || 32) + 'px', 'aria-hidden': 'true' });
  paintAvatar(el, src, name);
  return el;
}
function paintAvatar(el, src, name) {
  el.textContent = '';
  if (okPic(src)) { el.removeAttribute('data-i'); el.append(h('img', { src: src, alt: '' })); }
  else el.setAttribute('data-i', (String(name || '').replace(/^@/, '').trim()[0] || '?').toUpperCase());
}
// Admin screens: draw the letter at once, swap in the picture when the one shared list arrives. An older script simply leaves the letters.
let AVA_WAIT = null;
function finderAvatar(id, name, size) {
  const el = avatar('', name, size);
  if (!AVA_WAIT) AVA_WAIT = api('admin_avatars').catch(() => null).finally(() => { setTimeout(() => { AVA_WAIT = null; }, 0); });
  AVA_WAIT.then(j => { const p = j && j.ok && j.avatars && j.avatars[id]; if (p) paintAvatar(el, p, name); });
  return el;
}
function removeSlot(id, make) {
  const slot = h('span', { class: 'slotbtn' });
  api('admin_avatars').then(j => { if (j && j.ok && j.avatars && j.avatars[id]) { slot.append(make()); slot.classList.add('on'); } }).catch(() => { });
  return slot;
}
// The signed-in finder's own picture, shown in the header.
function headerTwin() { const el = avatar('', S.name, 28); el.classList.add('whoava'); return el; }
function headerAvatar(twin) {
  const el = avatar('', S.name, 28); el.classList.add('whoava'); const tok = S.token, who = S.asFinder;
  api('profile').then(j => { if (j && j.ok && S.token === tok && S.asFinder === who) { paintAvatar(el, j.avatar, j.name); if (twin) paintAvatar(twin, j.avatar, j.name); } }).catch(() => { });
  return el;
}
/* ---------- phone header: bell (Announcements) and account menu (Profile, Price targets, Help and tour, Sign out) ---------- */
let ACCT = null;
function goTab(k) { S.tab = k; S.openFind = null; render(); }
function closeAcct() { if (!ACCT) return; const a = ACCT; ACCT = null; a.scrim.remove(); a.menu.remove(); a.btn.setAttribute('aria-expanded', 'false'); }
function newCount(k) { const t = $('.tab[data-tab="' + k + '"]'), m = t ? /\((\d+) new\)/.exec(t.textContent) : null; return m ? +m[1] : 0; }
function syncHdr() {
  const b = $('.hbadge'), bell = $('.hbell'), n = newCount('news');
  if (b) { b.textContent = String(n); b.hidden = !n; }
  if (bell) bell.setAttribute('aria-label', 'Announcements' + (n ? ', ' + n + ' new' : ''));
  const c = $('.acctmenu .achip'); if (c) c.hidden = !newCount('prices');
}
function openAcct(btn) {
  closeAcct();
  const item = (k, label, run, extra) => h('button', { type: 'button', role: 'menuitem', class: 'amr' + (k === 'out' ? ' out' : ''), 'data-k': k, onclick: () => { closeAcct(); run(); } }, label, extra || null);
  const menu = h('div', { class: 'acctmenu', role: 'menu', 'aria-label': 'Account', onkeydown: e => { if (e.key === 'Escape') { e.stopPropagation(); closeAcct(); btn.focus(); } } },
    item('profile', 'Profile', () => goTab('profile')),
    item('prices', 'Price targets', () => goTab('prices'), h('span', { class: 'achip', hidden: !newCount('prices') }, 'New')),
    item('help', 'Help and tour', helpPopup),
    h('hr'),
    item('out', 'Sign out', () => { if (confirm('Sign out of Finder Portal?')) signOut(false); }));
  const scrim = h('div', { class: 'acctscrim', onclick: () => closeAcct() });
  ROOT.append(scrim); ROOT.querySelector('header.top').append(menu);
  btn.setAttribute('aria-expanded', 'true'); ACCT = { scrim: scrim, menu: menu, btn: btn };
  menu.firstChild.focus();
}
function headerControls(twin) {
  const bell = h('button', { type: 'button', class: 'hbtn hbell' + (S.tab === 'news' && !S.openFind ? ' on' : ''), 'aria-label': 'Announcements', onclick: () => goTab('news') }, h('span', { class: 'hbadge', hidden: true, 'aria-hidden': 'true' }, '0'));
  const btn = h('button', { type: 'button', class: 'hbtn hacct' + ((S.tab === 'profile' || S.tab === 'prices') && !S.openFind ? ' on' : ''), 'aria-label': 'Account menu', 'aria-haspopup': 'menu', 'aria-expanded': 'false', onclick: () => ACCT ? closeAcct() : openAcct(btn) }, twin);
  setTimeout(syncHdr, 0);
  return h('span', { class: 'hdrc' }, bell, btn);
}
// Cuts the middle square out of a photo and shrinks it on the device, so only a small picture is ever uploaded (and hidden photo details such as location are dropped).
function shrinkPhoto(file) {
  return new Promise((ok, no) => {
    if (!file || !/^image\//.test(file.type) || file.size > 25e6) { no(new Error('type')); return; }
    const rd = new FileReader();
    rd.onerror = () => no(new Error('read'));
    rd.onload = () => {
      const im = new Image();
      im.onerror = () => no(new Error('decode'));
      im.onload = () => {
        const side = Math.min(im.naturalWidth, im.naturalHeight);
        if (!side) { no(new Error('decode')); return; }
        for (const [px, q] of [[160, .86], [160, .7], [128, .7], [96, .65]]) {
          const c = document.createElement('canvas'); c.width = c.height = px;
          const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, px, px); g.imageSmoothingQuality = 'high';
          g.drawImage(im, (im.naturalWidth - side) / 2, (im.naturalHeight - side) / 2, side, side, 0, 0, px, px);
          const out = c.toDataURL('image/jpeg', q);
          if (out.length <= AVATAR_MAX) { ok(out); return; }
        }
        no(new Error('big'));
      };
      im.src = rd.result;
    };
    rd.readAsDataURL(file);
  });
}
const timeOf = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleTimeString([], { timeStyle: 'short' }); };
// A short, cancellable countdown before an automatic save. Used where a wrong save would lock the finder out of changing it (username 7 days, picture 30 minutes).
const AUTO_WAIT = 20;                    // used until your setting arrives from the script
const autoWait = () => (S.opts && Number.isInteger(S.opts.undoSeconds) ? S.opts.undoSeconds : AUTO_WAIT);
function countdown(out, text, nowLabel, commit, cancel) {
  let left = autoWait(), timer = null, live = true;
  const tok = S.token, as = S.asFinder, line = h('span');
  const stop = () => { live = false; clearInterval(timer); out.textContent = ''; };
  const go = () => { if (!live) return; stop(); if (S.token === tok && S.asFinder === as) commit(); };      // signed out or switched account: nothing is sent
  const show = () => { line.textContent = text + ' in ' + left + 's. '; };
  show(); out.textContent = '';
  const bar = h('i'), barBox = h('div', { class: 'cdbar', 'aria-hidden': 'true' }, bar);
  if (left > 0) requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transitionDuration = left + 's'; bar.style.transform = 'scaleX(0)'; }));
  out.append(h('div', { class: 'msg warn auto-wait', role: 'status' }, line, barBox, h('div', { class: 'row picacts', style: 'margin-top:8px' },
    h('button', { type: 'button', class: 'btn pri', onclick: go }, nowLabel), h('button', { type: 'button', class: 'btn', onclick: () => { stop(); if (cancel) cancel(); } }, 'Cancel'))));
  if (left <= 0) setTimeout(go, 0); else timer = setInterval(() => { left--; if (left <= 0) go(); else show(); }, 1000);
  return { stop: stop, now: go };
}
// Sends one change to your own profile and keeps the answer, so the screen updates in place without loading again.
async function saveProfile(action, data) {
  const r = await api(action, data);
  if (r && r.ok && r.finderId) CACHE.set(cacheKey('profile'), { t: Date.now(), j: JSON.stringify(r) });
  return r;
}
function showWho(j) {
  const nameEl = ROOT.querySelector('.whoname'), avaEls = ROOT.querySelectorAll('.whoava');
  if (!S.asFinder) { S.name = j.name; store('fp.name', S.name); lsSet(HINT_KEY, { id: S.finderId, un: j.username || '' }); if (nameEl) nameEl.textContent = j.name + ' '; }
  avaEls.forEach(avaEl => paintAvatar(avaEl, j.avatar, j.name));
}
function pictureEditor(j, saved, note) {
  const big = avatar(j.avatar, j.name, 96), out = h('div', { 'aria-live': 'polite' }), acts = h('div', { class: 'row picacts' });
  if (j.avatarReady === undefined) return h('div', { class: 'pic' }, big, h('div', { class: 'mute' }, 'Profile pictures turn on after the finder script is updated.'));
  const o = j.opts || {}, off = !j.adminActing && o.allowPictures === false, mins = o.pictureWaitMinutes === undefined ? 30 : o.pictureWaitMinutes;
  const wait = !j.adminActing && j.avatarNextAt && Date.parse(j.avatarNextAt) > Date.now() ? j.avatarNextAt : '';
  let pending = null;
  const file = h('input', { type: 'file', accept: 'image/*', id: 'picfile', class: 'sr', tabindex: '-1' });
  const send = async (image, done) => {
    acts.querySelectorAll('button').forEach(b => { b.disabled = true; });
    out.textContent = ''; out.append(h('div', { class: 'mute' }, 'Saving...'));
    const r = await saveProfile('set_avatar', { image: image });
    if (r.ok) { saved(r, done); return; }
    idle(); out.append(msg('err', r.message || 'Could not save.'));
  };
  const idle = () => {
    if (pending) pending.stop(); pending = null;
    file.value = ''; out.textContent = ''; paintAvatar(big, j.avatar, j.name); acts.textContent = '';
    acts.append(h('button', { type: 'button', class: 'btn', disabled: off || !!wait || j.avatarReady === false, onclick: () => file.click() }, j.avatar ? 'Change picture' : 'Add picture'));
    if (j.avatar) acts.append(h('button', { type: 'button', class: 'btn bad', onclick: () => send('', 'Picture removed.') }, 'Remove'));
  };
  file.addEventListener('change', async () => {
    const f = file.files && file.files[0]; if (!f) return;
    idle();
    let chosen = '';
    try { chosen = await shrinkPhoto(f); } catch (e) { out.append(msg('err', 'That file could not be read. Use a JPG or PNG photo, or a screenshot of it.')); return; }
    paintAvatar(big, chosen, j.name); acts.textContent = '';
    pending = countdown(out, 'Saving this picture', 'Save picture', () => send(chosen, 'Picture saved.'), () => { pending = null; idle(); });
  });
  idle();
  if (note) out.append(msg('good', note));
  return h('div', { class: 'pic' }, big, h('div', { class: 'picside' }, acts, file,
    h('div', { class: 'mute' }, j.avatarReady === false ? 'Profile pictures are not switched on yet.' : off ? 'New pictures are switched off right now.' : wait ? 'You can change your picture again at ' + timeOf(wait) + '.' : 'Saves by itself.' + (mins ? ' You can change it once every ' + mins + ' minute' + (mins === 1 ? '' : 's') + '.' : '')), out));
}

/* ---------- shared pieces ---------- */
// What YOU see for a finder: the real name you chose, plus the username they picked.
function nm(name, username) { return name + (username ? ' (@' + username + ')' : ''); }
const finderState = f => ((S.role === 'finder' || S.asFinder) && f['Purchased'] === 'yes' ? 'Bought' : f['Status']);
function pill(s) { return h('span', { class: 'st ' + String(s === 'Bought' ? 'Accepted' : s).replace(/\s+/g, '-') }, (S.role === 'finder' || S.asFinder) && s === 'Rejected' ? 'Passed' : s); }
// Negotiation pay indicator: solid green once earned, dashed while it could still be earned.
function negPill(f) {
  if (f['Neg Pay']) return h('span', { class: 'neg on' }, '+' + cad(f['Neg Pay']) + (f['Neg Paid At'] ? ' paid' : ' earned'));
  const c = S.opts && S.opts.negPayCents;
  return f['Status'] === 'Pending' && c > 0 ? h('span', { class: 'neg maybe' }, cad(c / 100) + ' if it goes to negotiation') : null;
}
function kv(pairs) {
  const dl = h('dl', { class: 'kv' });
  pairs.forEach(([k, v]) => { if (v !== '' && v != null) dl.append(h('dt', null, k), h('dd', null, v)); });
  return dl;
}
function title(f) { return f['Model'] || ('Link from ' + (f['Source Site'] || 'site')); }
function findFields(f) {
  const L = [['Status', pill(finderState(f))], ['Type', f['Listing Type']], ['Device', f['Device Type']], ['Model', f['Model']], ['Asking', money(f['Asking Price'])], ['Reduced to', money(f['Purchase Price'])],
    ['Listing', f['Listing URL'] ? h('a', { href: f['Listing URL'], target: '_blank', rel: 'noopener noreferrer' }, f['Source Site'] || 'Open link') : '']];
  ['Color', 'Condition', 'Storage (GB)', 'Original Box', 'Case', 'Charger', 'Screen Condition', 'RAM', 'CPU (and specs)', 'GPU 1 (and specs)', 'GPU 2 (and specs)', 'Storage (SSD, HDD or NVME)', 'Screen Size, Hertz',
    'Specs', 'Connection Type', 'Included Accessories'].forEach(k => L.push([k, f[k]]));
  L.push(['Quick note', f['Quick Note']], ['Meetup time', fmtMeet(f['Meetup At'])], ['Bought from', f['Bought From']], ['Seller phone / email', f['Phone Number / Email']], ['Meetup place / address', f['Meetup Location / Address']], ['Far away', f['Over 45 Min Flag'] === 'yes' ? 'Yes - more than 45 minutes from the usual spot, higher chance of rejection' : ''], ['Drive time (admin)', f['Travel Minutes'] ? f['Travel Minutes'] + ' min each way' : ''],
    ['Reason', f['Rejection Reason']], ['Bought', f['Purchased'] === 'yes' ? 'Yes, ' + f['Purchase Date'] : ''], ['Pay earned', f['Purchased'] === 'yes' || f['Pay Amount'] ? money(f['Pay Amount']) : ''],
    ['Paid', f['Purchased'] === 'yes' || f['Pay Amount'] ? (f['Paid At'] ? fmt(f['Paid At']) : 'Not yet') : ''], ['You paid (admin)', f['Final Buy Price'] ? money(f['Final Buy Price']) : ''],
    ['Pay tier (admin)', f['Pay Tier'] ? f['Pay Tier'] + (f['Pay Override CAD'] ? ' - overridden' : '') : ''], ['Sent', fmt(f['Submitted At'])]);
  return kv(L);
}
function noteThread(findId, notes, admin, reload) {
  const wrap = h('div');
  notes.forEach(n => {
    const live = !n.hidden;
    const box = h('div', { class: 'note' + (n.visibility === 'private' ? ' private' : '') + (n.hidden ? ' hid' : '') },
      h('div', { class: 'mute' }, (n.role === 'admin' ? 'Admin' : 'Finder') + ' - ' + fmt(n.at) + (n.visibility === 'private' ? ' - PRIVATE' : '') + (n.hidden ? ' - older version' : '') + (n.supersedes ? ' - edited' : '')),
      h('div', null, n.text));
    const mine = (admin && n.role === 'admin' && S.role === 'admin' && !S.asFinder) || (!admin && n.role === 'finder');
    if (live && mine) box.append(h('button', { class: 'btn', style: 'margin-top:6px', onclick: e => {
      const eb = e.target, ta2 = h('textarea', { maxlength: '1000', 'aria-label': 'Edit note' }), er = h('div');
      ta2.value = n.text; eb.style.display = 'none';
      box.append(h('div', { class: 'mute', style: 'margin-top:6px' }, 'The old text is kept in the history.'), ta2,
        h('div', { class: 'row', style: 'margin-top:6px' },
          h('button', { class: 'btn pri', type: 'button', onclick: async () => { if (!ta2.value.trim()) return; const j = await api(admin ? 'admin_edit_note' : 'edit_note', { noteId: n.id, text: ta2.value }); if (j.ok) reload(); else { er.textContent = ''; er.append(msg('err', j.message || 'Could not edit.')); } } }, 'Save edit'),
          h('button', { class: 'btn', type: 'button', onclick: () => reload() }, 'Cancel')), er);
    } }, 'Edit'));
    wrap.append(box);
  });
  const ta = h('textarea', { maxlength: '1000', 'aria-label': 'New note', placeholder: 'Add a note' });
  const vis = admin ? h('select', { 'aria-label': 'Who can see this note' }, h('option', { value: 'shared' }, 'Shared with the finder'), h('option', { value: 'private' }, 'Private (only me)')) : null;
  const err = h('div');
  wrap.append(h('label', null, 'Add a note'), ta);
  if (vis) wrap.append(vis);
  wrap.append(err, h('button', { class: 'btn pri', style: 'margin-top:8px', onclick: async e => {
    if (!ta.value.trim()) return;
    const btn = e.currentTarget; btn.disabled = true;   // (e.target is not usable after an await inside the portal's shadow root)
    const j = await api(admin ? 'admin_add_note' : 'add_note', { findId: findId, text: ta.value, visibility: vis ? vis.value : 'shared' });
    btn.disabled = false;
    if (j.ok) reload(); else { err.textContent = ''; err.append(msg('err', j.message || 'Could not save note.')); }
  } }, 'Save note'));
  return wrap;
}
function timeline(hist, admin) {
  const w = h('div');
  hist.forEach(x => {
    const what = reviewWords(x, admin) || x.action.replace(/_/g, ' ') + (x.from || x.to ? ': ' + [x.from, x.to].filter(Boolean).join(' > ') : '') + (x.reason ? ' (' + x.reason + ')' : '');
    w.append(h('div', { class: 'tl' }, fmt(x.at) + ' - ' + (x.actor === 'admin' ? 'Admin' : 'Finder') + (admin && x.actingAs ? ' (acting as ' + x.actingAs + ')' : '') + ' - ' + what));
  });
  return w;
}


/* ---------- date helpers ---------- */
const MEET_RE = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})$/;
function fmtT(t) { const [h, m] = t.split(':').map(Number); return ((h + 11) % 12 + 1) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' AM' : ' PM'); }
function fmtD(d) { return new Date(d + 'T12:00:00').toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }); }
function fmtMeet(v) { const m = MEET_RE.exec(v || ''); return m ? fmtD(m[1]) + ', ' + fmtT(m[2]) : (v || ''); }

/* ---------- money helpers ---------- */
function csvCell(v) {
  let t = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;                  // a spreadsheet must never run a cell as a formula
  return '"' + t.replace(/"/g, '""') + '"';
}
function downloadCsv(name, header, rows) {
  const text = [header].concat(rows).map(r => r.map(csvCell).join(',')).join('\r\n');
  download(name, '﻿' + text, 'text/csv');
}
function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = h('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const cad = n => '$' + (Math.round((+n || 0) * 100) / 100).toFixed(2).replace(/\.00$/, '');
function totalsBar(t) { return h('div', { class: 'row' }, h('div', { class: 'card' }, h('div', { class: 'mute' }, 'Earned'), h('b', null, cad(t.earned))), h('div', { class: 'card' }, h('div', { class: 'mute' }, 'Paid'), h('b', null, cad(t.paid))), h('div', { class: 'card' }, h('div', { class: 'mute' }, 'Owed to you'), h('b', null, cad(t.owing)))); }
function payList(items, onOpen) {
  const w = h('div');
  if (!items.length) w.append(h('p', { class: 'mute' }, 'Nothing earned yet. You earn pay when the deal goes through.'));
  items.forEach(x => w.append(h('div', { class: 'card' + (onOpen ? ' click' : ''), onclick: onOpen ? () => onOpen(x) : null },
    h('div', { class: 'row', style: 'justify-content:space-between' }, h('b', null, x.title), h('b', null, cad(x.amount))),
    h('div', { class: 'mute' }, x.type + (x.bought === false ? ' - accepted ' : ' - bought ') + x.date + ' - ' + (x.paidAt ? 'paid ' + fmt(x.paidAt) + (x.ref ? ' - ref ' + x.ref : '') : x.part > 0 ? 'part paid: ' + cad(x.part) + ' sent, ' + cad(Math.round((x.amount - x.part) * 100) / 100) + ' owed' : 'not paid yet')))));
  return w;
}
// One balance for both kinds of pay: finder fees on bought items plus negotiation pay. Owed is always earned minus paid.
function payBalance(j) {
  const t = j.totals || { earned: 0, paid: 0, owing: 0 }, n = j.neg || { earned: 0, paid: 0, owing: 0, count: 0 }, r = v => Math.round(v * 100) / 100;
  return { flip: t, neg: n, earned: r(t.earned + (n.earned || 0)), paid: r(t.paid + (n.paid || 0)), owing: r(t.owing + (n.owing || 0)) };
}
// The ledger: the balance on top, then where it comes from. "you" switches the wording to the scout's own view.
function ledgerRows(b, bought, you) {
  return h('div', { class: 'led-rows' },
    h('div', { class: 'led-row' }, h('span', null, 'Finder fees ', h('span', { class: 'mute' }, '· ' + bought + ' bought')), h('span', null, cad(b.flip.earned))),
    h('div', { class: 'led-row' }, h('span', null, 'Negotiation pay ', h('span', { class: 'mute' }, '· ' + (b.neg.count || 0) + ' deal' + (b.neg.count === 1 ? '' : 's'))), h('span', null, cad(b.neg.earned || 0))),
    h('div', { class: 'led-row tot' }, h('span', null, 'Total earned'), h('span', null, cad(b.earned))),
    h('div', { class: 'led-row mute' }, h('span', null, you ? 'Already paid to you' : 'Paid out'), h('span', null, '−' + cad(b.paid))));
}
// The money card on Home: what you are owed and Request payout.
function moneyHome(j) {
  const b = payBalance(j);
  const owed = h('div', { class: 'led-top' },
    h('div', null, h('div', { class: 'mute' }, b.owing > 0 ? "You're owed" : 'Your balance'), h('b', { class: 'led-bal' + (b.owing > 0 ? '' : ' zero') }, cad(b.owing)), h('div', { class: 'mute' }, cad(b.earned) + ' earned · ' + cad(b.paid) + ' paid')),
    b.owing > 0 ? h('span', { class: 'led-pill owe' }, 'Pending payout') : null);
  return [owed, j.game ? null : ledgerRows(b, (j.stats || {}).bought || 0, true), j.payout ? payoutAsk(j) : null];
}
// Pop-ups and the once-a-day visit point, from Home or Rewards.
function gameTick(j) {
  celebrate(j);
  if (j.game.visitDue && !S.asFinder && !VISIT_SENT) { VISIT_SENT = true; j.game.visitDue = false; api('game_seen', { visit: true }).catch(() => { VISIT_SENT = false; }); }
}
function meter(now, max, label) { return h('div', { class: 'gbar', role: 'progressbar', 'aria-label': label, 'aria-valuemin': '0', 'aria-valuemax': String(max), 'aria-valuenow': String(now) }, h('i', { style: 'width:' + Math.min(100, Math.round(100 * now / max)) + '%' })); }
function rewardsSummary(j) {
  gameTick(j);
  const g = j.game, goal = g.goal, lv = j.level;
  return [h('div', null, h('b', null, g.points + ' points'), h('span', { class: 'mute' }, ' · ' + lv.name)),
    goal ? [h('div', { class: 'mute g-gap' }, goal.progress >= goal.amount ? goal.name + ': goal reached!' : goal.name + ': ' + cad(goal.amount - goal.progress) + ' to go'), meter(Math.min(goal.progress, goal.amount), goal.amount, 'Goal progress')] : h('div', { class: 'mute g-gap' }, 'Set a money goal in Rewards.')].flat();
}
function goalView(goal) {
  if (!goal) return h('div', { class: 'card' }, h('h3', null, 'No goal yet'), h('div', { class: 'mute' }, 'Pick something to save for and watch it fill up.'), h('button', { type: 'button', class: 'btn pri goal-set', onclick: () => goalEditor(null) }, 'Set a goal'));
  const done = goal.progress >= goal.amount, pct = Math.min(100, Math.floor(100 * goal.progress / goal.amount));
  return h('div', { class: 'card' },
    h('div', { class: 'ring', style: '--pct:' + pct, role: 'progressbar', 'aria-label': 'Goal progress', 'aria-valuemin': '0', 'aria-valuemax': String(goal.amount), 'aria-valuenow': String(Math.min(goal.amount, goal.progress)) },
      h('div', null, h('b', null, cad(goal.progress)), h('span', { class: 'mute' }, 'of ' + cad(goal.amount)))),
    h('div', { class: 'goal-line' }, h('b', null, done ? goal.name + ': goal reached!' : goal.name + ': ' + cad(goal.amount - goal.progress) + ' to go')),
    h('div', { class: 'stones' }, goal.stones.map(v => h('span', { class: 'stone' + (goal.progress >= v ? ' hit' : '') }, cad(v), goal.progress >= v ? h('span', { class: 'sr' }, ' reached') : null))),
    h('div', { class: 'row goal-btns' }, done ? h('button', { type: 'button', class: 'btn pri', onclick: () => goalEditor(null, true) }, 'Start a new goal') : null, h('button', { type: 'button', class: 'btn', onclick: () => goalEditor(goal) }, 'Edit goal')));
}
const REWARD_PARTS = [['overview', 'Overview'], ['goal', 'Goal'], ['points', 'Points'], ['badges', 'Badges']];
const REWARD_PARTS_NEW = [['overview', 'Overview'], ['goals', 'Goals'], ['badges', 'Badges'], ['spend', 'Spend'], ['goal', 'Money'], ['points', 'Points']];
async function rewards(box) {
  loading(box);
  const j = await api('my_payouts');
  box.textContent = '';
  if (!j.ok) { box.append(msg('err', 'Could not load.')); return; }
  if (!j.game) { box.append(h('p', { class: 'mute' }, 'Rewards are switched off right now.')); return; }
  gameTick(j);
  const g = j.game, lv = j.level, s = g.streak, c = g.challenge, body = h('div'), nav = h('div', { class: 'ranges rw-nav', role: 'group', 'aria-label': 'Rewards sections' });
  const level = () => h('div', null, h('b', null, 'Level ' + (lv.index + 1) + ': ' + lv.name), meter(lv.next ? lv.bought - lv.min : 1, lv.next ? (lv.bought - lv.min) + lv.toNext : 1, 'Level progress'),
    h('div', { class: 'mute' }, lv.next ? lv.toNext + ' more paid deal' + (lv.toNext === 1 ? '' : 's') + ' to reach ' + lv.next + '.' : 'Top level reached.'));
  const list = rows => rows.map(w => h('div', { class: 'led-row' }, h('span', null, w.label), h('b', null, '+' + w.value)));
  const total = () => h('div', { class: 'points' }, h('b', null, String(g.points)), h('span', { class: 'mute' }, 'points'));
  const rw = g.rw, parts = rw ? REWARD_PARTS_NEW : REWARD_PARTS;
  const views = {
    overview: () => rw ? rwOverview(box, j, rw, level()).concat([h('div', { class: 'card' }, h('div', { class: 'row between' }, h('h3', { class: 'grow' }, g.goal ? g.goal.name : 'Money goal'), h('button', { type: 'button', class: 'btn', onclick: () => g.goal ? pick('goal') : goalEditor(null) }, g.goal ? 'View goal' : 'Set a goal')), g.goal ? [h('div', { class: 'mute' }, cad(g.goal.progress) + ' of ' + cad(g.goal.amount)), meter(Math.min(g.goal.progress, g.goal.amount), g.goal.amount, 'Goal progress')] : null),
      h('div', { class: 'card' }, h('b', null, s.weeks ? s.weeks + ' week streak' : 'Start a streak'), h('div', { class: 'mute' }, s.sentThisWeek ? 'This week counted' : 'Send 1 lead this week'))]) : [h('div', { class: 'card' }, total(), level()),
      h('div', { class: 'card' }, h('div', { class: 'row between' }, h('h3', { class: 'grow' }, g.goal ? g.goal.name : 'Money goal'), h('button', { type: 'button', class: 'btn', onclick: () => g.goal ? pick('goal') : goalEditor(null) }, g.goal ? 'View goal' : 'Set a goal')),
        g.goal ? [h('div', { class: 'mute' }, cad(g.goal.progress) + ' of ' + cad(g.goal.amount)), meter(Math.min(g.goal.progress, g.goal.amount), g.goal.amount, 'Goal progress')] : null),
      h('div', { class: 'card' }, h('div', { class: 'row between' }, h('b', { class: 'grow' }, "This week's challenge"), h('span', null, c.done + ' of ' + c.target)), h('div', { class: 'mute' }, c.text + (c.done >= c.target ? ' - done!' : '')), meter(c.done, c.target, 'Challenge progress'),
        h('div', { class: 'row between g-gap' }, h('b', { class: 'grow' }, s.weeks ? s.weeks + ' week streak' : 'Start a streak'), h('span', { class: 'mute' }, s.sentThisWeek ? 'This week counted' : 'Send 1 lead this week')))],
    goals: () => rwGoals(box, rw),
    spend: () => rwSpend(box, rw),
    goal: () => [goalView(g.goal)],
    points: () => [h('div', { class: 'card' }, total(), h('h3', null, 'Ways to earn'), list(g.ways)),
      g.recent && h('div', { class: 'card' }, h('h3', null, 'Recent points'), g.recent.length ? list(g.recent) : h('div', { class: 'mute' }, 'Nothing yet. Send your first lead.'))],
    badges: () => {
      const bd = j.board;
      return (rw ? rwBadges(box, j, rw) : [h('div', { class: 'card' }, h('div', { class: 'badges' }, g.badges.map(b => h('div', { class: 'badge' + (b.got ? ' got' : '') }, h('b', null, b.mark), h('span', null, b.label), h('span', { class: 'sr' }, b.got ? ', earned' : ', not yet earned')))))]).concat([
        g.levels && h('div', { class: 'card' }, h('h3', null, 'Levels'), g.levels.map((l, i) => h('div', { class: 'led-row' }, h('span', null, l.name), h('b', null, i === lv.index ? 'You' : i < lv.index ? 'Done' : l.min + ' deals')))),
        bd.total ? h('div', { class: 'card' }, h('h3', null, 'Leaderboard'), h('div', { class: 'mute' }, 'Other finders are anonymous. Ranked by paid deals.'),
          bd.top.map(x => h('div', { class: 'tl', style: x.you ? 'font-weight:700' : '' }, '#' + x.rank + ' ' + (x.you ? 'You' : 'Finder') + ' - ' + x.bought + ' paid')),
          bd.you && bd.you.rank > 5 ? h('div', { class: 'tl', style: 'font-weight:700' }, '#' + bd.you.rank + ' You - ' + bd.you.bought + ' paid') : null) : null]);
    }
  };
  function pick(id) {
    S.rw = id;
    nav.replaceChildren(...parts.map(([k, t]) => h('button', { type: 'button', class: 'slot', 'aria-pressed': String(k === id), onclick: () => { pick(k); nav.children[parts.findIndex(x => x[0] === k)].focus(); } }, t)));
    body.replaceChildren(...[].concat(views[id]()).flat(Infinity).filter(Boolean));
  }
  box.append(h('h2', null, 'Rewards'), nav, body);
  pick(views[S.rw] ? S.rw : 'overview');
}
/* ---------- Rewards: goals, badges and things to spend points on (the new parts of the Rewards tab) ---------- */
const RW_PERIOD_LABEL = { day: 'Daily', week: 'Weekly', month: 'Monthly' };
const RW_KIND_LABEL = { perk: 'Perks', cash: 'Cash bonuses', boost: 'Boosts' };
async function rwAct(box, action, body, okText, burstFrom) {
  let r; try { r = await api(action, body); } catch (e) { r = null; }
  if (!r || !r.ok) { toast((r && r.message) || (r && r.error === 'setup' ? 'Rewards turn on after the finder script is updated.' : 'Could not do that. Try again.')); return false; }
  const y = window.scrollY; if (burstFrom) confettiFrom(burstFrom); if (okText) toast(okText);
  await rewards(box); try { window.scrollTo(0, y); } catch (e) { }
  return true;
}
function rwCollectBtn(box, key, pts, label) {
  return h('button', { type: 'button', class: 'btn pri rw-collect', 'aria-label': (label || 'Collect') + ' ' + pts + ' points', onclick: ev => { const b = ev.currentTarget, was = b.textContent; b.disabled = true; b.textContent = 'Collecting...'; rwAct(box, 'reward_collect', { key: key }, '+' + pts + ' points', b).then(ok => { if (!ok) { b.disabled = false; b.textContent = was; } }); } }, 'Collect +' + pts);
}
// One tap for everything ready: the same request per reward as tapping each, one after another, then a single redraw.
function rwCollectAll(box, ready) {
  const total = ready.reduce((a, x) => a + (+x.pts || 0), 0);
  return h('button', { type: 'button', class: 'btn pri rw-collect rw-all', onclick: async ev => {
    const b = ev.currentTarget; $$('.rw-collect', box).forEach(x => { x.disabled = true; });
    let got = 0, bad = null;
    for (let i = 0; i < ready.length; i++) {
      b.textContent = 'Collecting ' + (i + 1) + ' of ' + ready.length + '...';
      let r; try { r = await api('reward_collect', { key: ready[i].key }); } catch (e) { r = null; }
      if (!r || !r.ok) { bad = (r && r.message) || 'Could not collect them all. Try again.'; break; }
      got += +ready[i].pts || 0;
    }
    const y = window.scrollY; if (got) confettiFrom(b); toast(bad || '+' + got + ' points');
    await rewards(box); try { window.scrollTo(0, y); } catch (e) { }
  } }, 'Collect all +' + total);
}
function rwChallengeCard(box, c) {
  const state = c.got ? h('span', { class: 'rw-tag ok' }, 'Collected') : c.ready ? rwCollectBtn(box, 'c:' + c.id, c.pts, c.name) : h('span', { class: 'rw-tag' }, '+' + c.pts + ' pts');
  return h('div', { class: 'card rw-card' }, h('div', { class: 'row between' }, h('b', { class: 'grow' }, c.name), state),
    h('div', { class: 'mute' }, c.task), meter(c.done, c.target, c.name + ' progress'), h('div', { class: 'mute rw-small' }, c.done + ' of ' + c.target));
}
function rwOverview(box, j, rw, level) {
  const g = j.game, live = rw.events.filter(e => e.live), ready = [].concat(
    rw.challenges.filter(c => c.ready).map(c => ({ key: 'c:' + c.id, pts: c.pts, name: c.name })),
    rw.badges.filter(b => b.earned && !b.got).map(b => ({ key: 'b:' + b.id, pts: b.pts, name: b.name + ' badge' })),
    rw.events.filter(e => e.ready).map(e => ({ key: 'e:' + e.id, pts: e.bonus, name: e.name })),
    rw.boosts.filter(b => b.ready).map(b => ({ key: 'x:' + b.claimId, pts: b.bonus, name: b.name })));
  const today = rw.challenges.filter(c => c.period === 'day' && !c.got).slice(0, 3);
  const top = g.ways.filter(w => w.value > 0).slice().sort((a, b) => b.value - a.value).slice(0, 5);
  return [h('div', { class: 'card' }, h('div', { class: 'points' }, h('b', null, String(rw.balance)), h('span', { class: 'mute' }, 'points to spend')),
      h('div', { class: 'mute' }, g.points + ' earned in total'), level),
    live.map(e => h('div', { class: 'card rw-event' }, h('b', null, e.name + ': ' + e.mult + 'x points' + (e.applies === 'nego' ? ' on negotiated links' : '')), h('div', { class: 'mute' }, 'Until ' + e.to + '. Extra points arrive when it ends.'))),
    rw.boosts.filter(b => b.live).map(b => h('div', { class: 'card rw-event' }, h('b', null, b.name + ' is on'), h('div', { class: 'mute' }, 'Until ' + String(b.until).slice(0, 16).replace('T', ' ') + ' UTC'))),
    ready.length ? h('div', { class: 'card' }, h('h3', null, 'Ready to collect'), ready.length > 1 ? rwCollectAll(box, ready) : null, ready.map(x => h('div', { class: 'row between rw-line' }, h('span', { class: 'grow' }, x.name), rwCollectBtn(box, x.key, x.pts, x.name)))) : null,
    today.length ? h('div', { class: 'card' }, h('h3', null, "Today's goals"), today.map(c => h('div', { class: 'rw-line' }, h('div', { class: 'row between' }, h('b', { class: 'grow' }, c.name), h('span', null, c.done + ' of ' + c.target)), h('div', { class: 'mute' }, c.task), meter(c.done, c.target, c.name + ' progress')))) : null,
    top.length ? h('div', { class: 'card' }, h('h3', null, 'Negotiating pays the most'), h('div', { class: 'mute' }, 'Points you earn for each step.'), top.map(w => h('div', { class: 'led-row' }, h('span', null, w.label), h('b', null, '+' + w.value)))) : null];
}
function rwGoals(box, rw) {
  const per = RW_PERIOD_LABEL[S.rwp] ? S.rwp : 'day', bar = h('div', { class: 'ranges', role: 'group', 'aria-label': 'Goal length' }, Object.keys(RW_PERIOD_LABEL).map(k => h('button', { type: 'button', class: 'slot', 'aria-pressed': String(k === per), onclick: () => { S.rwp = k; rewards(box); } }, RW_PERIOD_LABEL[k])));
  const list = rw.challenges.filter(c => c.period === per);
  const sweep = list.length > 1 && list.every(c => c.got || c.ready) ? h('div', { class: 'msg ok' }, 'Every ' + per + ' goal is done. Nice work.') : null;
  return [bar, list.length ? list.map(c => rwChallengeCard(box, c)) : h('div', { class: 'card mute' }, 'No ' + per + ' goals right now.'), sweep];
}
function rwBadges(box, j, rw) {
  const series = []; rw.badges.forEach(b => { if (series.indexOf(b.series) < 0) series.push(b.series); });
  return series.map(s => h('div', { class: 'card' }, h('h3', null, s), h('div', { class: 'rw-badges' }, rw.badges.filter(b => b.series === s).map(b => h('div', { class: 'rw-badge' + (b.earned ? ' got' : '') },
    h('b', null, b.name), meter(b.value, b.target, b.name + ' progress'), h('span', { class: 'mute rw-small' }, b.earned ? (b.got ? 'Earned' : 'Earned, +' + b.pts + ' pts') : b.value + ' of ' + b.target + ' (+' + b.pts + ' pts)'),
    b.earned && !b.got ? rwCollectBtn(box, 'b:' + b.id, b.pts, b.name) : null)))));
}
function rwSpend(box, rw) {
  const out = [h('div', { class: 'card' }, h('div', { class: 'points' }, h('b', null, String(rw.balance)), h('span', { class: 'mute' }, 'points to spend')), rw.owed > 0 ? h('div', { class: 'mute' }, cad(rw.owed) + ' in cash bonuses is coming with your next payout.') : null)];
  const pend = rw.claims.filter(c => c.status === 'pending');
  if (pend.length) out.push(h('div', { class: 'card' }, h('h3', null, 'Waiting for approval'), pend.map(c => h('div', { class: 'led-row' }, h('span', null, c.name), h('b', null, c.cost + ' pts held')))));
  ['perk', 'cash', 'boost'].forEach(k => {
    const items = rw.rewards.filter(r => r.kind === k); if (!items.length) return;
    out.push(h('div', { class: 'card' }, h('h3', null, RW_KIND_LABEL[k]), k === 'cash' ? h('div', { class: 'mute' }, rw.rate + ' points = $1') : null, items.map(r => {
      const short = rw.balance < r.cost, used = r.left === 0, waiting = pend.some(c => c.rid === r.id);
      const why = used ? 'You used this one this month.' : waiting ? 'Waiting for approval.' : short ? 'You need ' + (r.cost - rw.balance) + ' more points.' : '';
      const ask = r.needsOk || k === 'cash';
      return h('div', { class: 'rw-item' }, h('div', { class: 'row between' }, h('b', { class: 'grow' }, r.name), h('span', { class: 'rw-tag' }, r.cost + ' pts')),
        r.desc ? h('div', { class: 'mute' }, r.desc) : null, r.needsOk ? h('div', { class: 'mute rw-small' }, 'Needs approval.') : null,
        why ? h('div', { class: 'mute rw-small' }, why) : holdBtn(ask ? 'Hold to ask' : 'Hold to claim', 'pri', hb => rwAct(box, 'reward_claim', { rewardId: r.id }, r.name + (ask ? ': sent' : ': claimed'), ask ? null : hb)));
    })));
  });
  const hist = rw.claims.filter(c => c.status !== 'pending').slice(0, 8);
  if (hist.length) out.push(h('div', { class: 'card' }, h('h3', null, 'Your claims'), hist.map(c => h('div', { class: 'led-row' }, h('span', null, c.name), h('b', null, { done: 'Active', owed: 'Cash on the way', paid: 'Paid', declined: 'Not approved (points back)' }[c.status] || c.status)))));
  return out;
}
// The Rewards tab only shows while gamification is on for this finder; Drafts takes its place otherwise.
function gameTab(bar) {
  const set = on => {
    const r = $$('.tab', bar).find(x => x.textContent === 'Rewards'), d = $$('.tab', bar).find(x => /^Drafts/.test(x.textContent));
    if (r) r.style.display = on ? '' : 'none';
    if (d) d.classList.toggle('sec', on);
  };
  set(S.gameOn !== false);
  api('my_payouts').then(j => { if (j && j.ok) { S.gameOn = !!j.game; set(S.gameOn); } }).catch(() => { });
}
function redraw() { render(); }
function goalEditor(goal, fresh) {
  if (S.asFinder) { toast('Goals can only be changed by the finder.'); return; }
  const name = h('input', { id: 'gname', maxlength: '40', value: goal ? goal.name : '', placeholder: 'New headphones' });
  const amt = h('input', { id: 'gamt', inputmode: 'numeric', maxlength: '6', value: String(goal ? goal.amount : 100) });
  const step = d => () => { amt.value = String(Math.max(10, (parseInt(amt.value, 10) || 0) + d)); };
  let extra = goal ? goal.extra.slice() : [];
  const list = h('div', { class: 'stones' }), mine = h('input', { id: 'gmine', inputmode: 'numeric', maxlength: '6', placeholder: 'e.g. 60' }), err = h('div', { 'aria-live': 'polite' });
  const draw = () => list.replaceChildren(...extra.map(v => h('button', { type: 'button', class: 'stone', 'aria-label': 'Remove milestone ' + cad(v), onclick: () => { extra = extra.filter(x => x !== v); draw(); } }, cad(v) + ' ×')));
  const add = () => { const v = parseInt(mine.value, 10); err.textContent = ''; if (!(v > 0 && v < parseInt(amt.value, 10)) || extra.length >= 6) { err.append(msg('err', 'Pick a whole number below your goal (up to 6).')); return; } if (extra.indexOf(v) < 0) extra = extra.concat(v).sort((a, b) => a - b); mine.value = ''; draw(); };
  const send = async (body) => {
    err.textContent = ''; save.disabled = true; p.back.busy = true;
    let r; try { r = await api('set_goal', body); } catch (e) { r = null; }
    save.disabled = false; p.back.busy = false;
    if (!r || !r.ok) { err.append(msg('err', (r && r.message) || (r && r.error === 'unknown' ? 'Goals turn on after the finder script is updated.' : 'Could not save. Try again.'))); return; }
    p.close(); redraw();
  };
  const save = h('button', { type: 'submit', class: 'btn pri' }, goal ? 'Save goal' : 'Start my goal');
  const form = h('form', { novalidate: 'novalidate', onsubmit: e => { e.preventDefault(); send({ name: name.value.trim(), amount: Number(amt.value), extra: extra.filter(v => v < Number(amt.value)), fresh: !!fresh }); } },
    h('label', { for: 'gname' }, 'What are you saving for?'), name,
    h('label', { for: 'gamt' }, 'How much? ($)'), h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', 'aria-label': 'Lower by $25', onclick: step(-25) }, '−'), amt, h('button', { type: 'button', class: 'btn', 'aria-label': 'Raise by $25', onclick: step(25) }, '+')),
    h('div', { class: 'mute' }, 'Milestones at each quarter are added for you.' + (goal ? '' : ' The ring starts at $0 and counts money you make from today.')),
    h('label', { for: 'gmine' }, 'Your own milestone ($, optional)'), h('div', { class: 'row' }, mine, h('button', { type: 'button', class: 'btn', onclick: add }, 'Add')), list, err, save,
    goal ? h('button', { type: 'button', class: 'btn', onclick: () => send({ clear: true }) }, 'Remove goal') : null,
    h('button', { type: 'button', class: 'btn', onclick: () => p.close() }, 'Cancel'));
  draw();
  const p = popUp(goal ? 'Edit your goal' : 'Set your goal', form);
}
// "Money just landed" after a payment, then the milestone pop-up. Each shows once; never during your preview of a finder.
let PARTY = null;
function celebrate(j) {
  if (S.asFinder || !j.game || (PARTY && PARTY.back.isConnected)) return;
  const g = j.game, goal = g.goal;
  const hit = goal ? goal.stones.filter(v => goal.progress >= v && v > goal.seen).pop() : null;
  const show = (title, big, lines, seen, burst) => {
    api('game_seen', seen).catch(() => { });
    PARTY = popUp(title, h('div', { class: 'party' }, big), ...lines.map(t => h('p', null, t)), h('button', { type: 'button', class: 'btn pri', onclick: ev => { if (burst) confettiFrom(ev.currentTarget); PARTY.close(); } }, 'Nice'));
  };
  if (g.payday) { const d = g.payday; g.payday = null; show('Money just landed', '+' + cad(d.amount), [d.count > 1 ? d.count + ' payments, sent by e-Transfer.' : d.title + '. Sent by e-Transfer.'], { payday: d.at }, true); }
  else if (hit) { goal.seen = hit; show(hit >= goal.amount ? 'Goal reached!' : 'Milestone hit!', cad(hit), [hit >= goal.amount ? 'You did it: ' + goal.name + '.' : 'On the way to ' + goal.name + '.'], { stone: hit }, hit >= goal.amount); }
}
// Your side: this week's challenge (rotates by itself unless you pick one) and the level names.
function pointsEditor(box, game) {
  if (!game || !game.points) return;
  const out = h('div', { 'aria-live': 'polite' }), inputs = {};
  const rows = game.kinds.map(k => { inputs[k.id] = h('input', { value: String(game.points[k.id]), inputmode: 'numeric', maxlength: '4', 'aria-label': 'Points: ' + k.label, style: 'flex:0 0 80px' }); return h('div', { class: 'row', style: 'align-items:center;margin-top:8px' }, h('span', { class: 'grow' }, k.label), inputs[k.id]); });
  const save = h('button', { type: 'button', class: 'btn pri', onclick: async () => {
    out.textContent = ''; save.disabled = true;
    const points = {}; Object.keys(inputs).forEach(k => { points[k] = Number(inputs[k].value.trim() || NaN); });
    let r; try { r = await api('admin_set_game', { points: points }); } catch (e) { r = null; }
    save.disabled = false;
    out.append(r && r.ok ? msg('good', 'Points saved. Totals update to match, including past work.') : msg('err', (r && r.message) || 'Could not save.'));
  } }, 'Save points');
  box.append(h('div', { class: 'card' }, h('h3', null, 'Points'), h('div', { class: 'mute' }, 'Only the first 10 links a day earn sending points.'), rows, h('div', { style: 'margin-top:10px' }, save), out));
}
function gameEditor(box, game) {
  if (!game) return;
  const out = h('div', { 'aria-live': 'polite' }), cur = game.challenge;
  const pick = h('select', { id: 'gch' }, h('option', { value: 'auto' }, 'Automatic (rotates every Monday)'), game.choices.map(x => h('option', { value: x.id }, x.text)), h('option', { value: 'custom' }, 'Write my own'));
  pick.value = cur.manual ? cur.id : 'auto';
  const text = h('input', { id: 'gtext', maxlength: '80', value: cur.id === 'custom' ? cur.text : '' }), target = h('input', { id: 'gtarget', inputmode: 'numeric', maxlength: '2', value: String(cur.id === 'custom' ? cur.target : 3) });
  const own = h('div', null, h('label', { for: 'gtext' }, 'Challenge'), text, h('label', { for: 'gtarget' }, 'How many leads this week'), target);
  const showOwn = () => { own.style.display = pick.value === 'custom' ? '' : 'none'; };
  pick.addEventListener('change', showOwn); showOwn();
  const names = game.levels.map((l, i) => ({ name: h('input', { value: l.name, maxlength: '24', 'aria-label': 'Level ' + (i + 1) + ' name' }), min: h('input', { value: String(l.min), inputmode: 'numeric', maxlength: '6', 'aria-label': 'Level ' + (i + 1) + ' buys needed', disabled: i === 0, style: 'flex:0 0 80px' }) }));
  const nowText = c => 'This week: ' + c.text + '. A pick of your own lasts until Sunday.', now = h('div', { class: 'mute' }, nowText(cur));
  const save = (body, button) => async () => {
    out.textContent = ''; button().disabled = true;
    let r; try { r = await api('admin_set_game', body()); } catch (e) { r = null; }
    button().disabled = false;
    if (r && r.ok && r.game) now.textContent = nowText(r.game.challenge);
    out.append(r && r.ok ? msg('good', 'Saved.') : msg('err', (r && r.message) || 'Could not save.'));
  };
  const b1 = h('button', { type: 'button', class: 'btn pri' }, 'Save challenge'), b2 = h('button', { type: 'button', class: 'btn pri' }, 'Save levels');
  b1.addEventListener('click', save(() => ({ challenge: { id: pick.value, text: text.value.trim(), target: Number(target.value) } }), () => b1));
  b2.addEventListener('click', save(() => ({ levels: names.map(n => ({ name: n.name.value.trim(), min: Number(n.min.value) })) }), () => b2));
  box.append(h('div', { class: 'card' }, h('h3', null, 'Weekly challenge'), now, h('label', { for: 'gch' }, "This week's challenge"), pick, own, h('div', { style: 'margin-top:10px' }, b1),
    h('h3', { style: 'margin-top:18px' }, 'Level names'), h('div', { class: 'mute' }, 'Name and paid deals needed.'), names.map(n => h('div', { class: 'row', style: 'margin-top:8px' }, n.name, n.min)), h('div', { style: 'margin-top:10px' }, b2), out));
}

function ledgerCard(j, bought) {
  const b = payBalance(j);
  return h('div', { class: 'card' }, h('div', { class: 'led-top' },
    h('div', null, h('div', { class: 'mute' }, b.owing > 0 ? "You're owed" : 'Your balance'), h('b', { class: 'led-bal' + (b.owing > 0 ? '' : ' zero') }, cad(b.owing)), h('div', { class: 'mute' }, 'Paid by e-Transfer.')),
    b.owing > 0 ? h('span', { class: 'led-pill owe' }, 'Pending payout') : h('span', { class: 'led-pill' }, 'All paid up')), ledgerRows(b, bought, true));
}
// Each lead that earned something, with what it earned and whether that is paid yet.
function leadEarnings(j, onOpen) {
  const by = new Map(), get = (id, title) => { if (!by.has(id)) by.set(id, { findId: id, title, fee: null, neg: null, date: '' }); return by.get(id); };
  (j.items || []).forEach(x => { const e = get(x.findId, x.title); e.fee = x; e.date = x.date || e.date; });
  ((j.neg || {}).items || []).forEach(x => { const e = get(x.findId, x.title); e.neg = x; e.status = x.status; if (!e.date) e.date = x.date; });
  const list = [...by.values()].sort((a, b) => (a.date < b.date ? 1 : -1)), w = h('div');
  if (!list.length) w.append(h('p', { class: 'mute' }, 'Nothing earned yet. You earn pay when a lead goes to negotiation or gets bought.'));
  const st = x => x.paidAt ? h('span', { class: 'mute' }, 'paid') : x.part > 0 ? h('span', { style: 'color:var(--p-warn)' }, cad(x.part) + ' paid, ' + cad(Math.round((x.amount - x.part) * 100) / 100) + ' owed') : h('span', { style: 'color:var(--p-ok)' }, 'unpaid');
  list.forEach(e => w.append(h('div', { class: 'card' + (onOpen ? ' click' : ''), onclick: onOpen ? () => onOpen(e) : null },
    h('div', { class: 'row between' }, h('b', { class: 'grow' }, e.title), e.fee ? h('span', { class: 'led-pill flip' }, 'Bought') : e.neg ? h('span', { class: 'led-pill nego' }, e.status === 'Rejected' ? 'Negotiated, passed' : 'Negotiated') : null),
    e.fee ? h('div', { class: 'led-row' }, h('span', { class: 'mute' }, 'Finder fee' + (e.fee.paidAt && e.fee.ref ? ' · ref ' + e.fee.ref : '')), h('span', null, cad(e.fee.amount) + ' · ', st(e.fee))) : null,
    e.neg ? h('div', { class: 'led-row' }, h('span', { class: 'mute' }, 'Negotiation pay'), h('span', null, cad(e.neg.amount) + ' · ', st(e.neg))) : null)));
  return w;
}
function exportPay(name, items, withFinder) {
  downloadCsv(name, (withFinder ? ['Finder'] : []).concat(['Date', 'Item', 'Listing type', 'Pay (CAD)', 'Paid so far (CAD)', 'Paid on', 'e-Transfer ref']),
    items.map(x => (withFinder ? [x.finderName] : []).concat([x.date, x.title, x.type, x.amount, x.paidAt ? x.amount : (x.part || 0), x.paidAt ? x.paidAt.slice(0, 10) : '', x.ref || ''])));
}
// A plain statement you can keep or print: what was earned, what has been paid and the e-Transfer reference.
function statement(j) {
  const b = payBalance(j), L = ['PAYOUT STATEMENT', 'Date: ' + today(), '', 'Finder fees: ' + cad(b.flip.earned), 'Negotiation pay: ' + cad(b.neg.earned || 0), 'Total earned: ' + cad(b.earned), 'Paid: ' + cad(b.paid), 'Still owed: ' + cad(b.owing), '', 'PAID'];
  j.items.filter(x => x.paidAt).forEach(x => L.push(x.paidAt.slice(0, 10) + '  ' + cad(x.amount) + '  ' + x.title + (x.ref ? '  ref ' + x.ref : '')));
  L.push('', 'NOT PAID YET'); j.items.filter(x => !x.paidAt).forEach(x => L.push(x.date + '  ' + cad(x.amount) + '  ' + x.title + (x.part > 0 ? '  (' + cad(x.part) + ' of it already sent)' : '')));
  download('payout-statement-' + today() + '.txt', L.join('\r\n'), 'text/plain');
}
// A centred pop-up inside the portal. Escape or a tap outside closes it, and Tab stays inside.
function popUp(titleText, ...kids) { return popUpIn(ROOT, titleText, ...kids); }
function popUpIn(root, titleText, ...kids) {
  const before = root.activeElement;
  const close = () => { back.remove(); if (before && before.isConnected) before.focus(); };
  const box = h('div', { class: 'pop-box', role: 'dialog', 'aria-modal': 'true', 'aria-label': titleText }, h('h3', null, titleText), ...kids);
  const back = h('div', { class: 'pop-back', onclick: e => { if (e.target === back && !back.busy) close(); }, onkeydown: e => {
    if (e.key === 'Escape') { e.stopPropagation(); if (!back.busy) close(); return; }
    if (e.key !== 'Tab') return;
    const t = [...box.querySelectorAll('button,input')].filter(x => !x.disabled), i = t.indexOf(root.activeElement);
    if (!t.length) return;
    if (e.shiftKey && i <= 0) { e.preventDefault(); t[t.length - 1].focus(); } else if (!e.shiftKey && i === t.length - 1) { e.preventDefault(); t[0].focus(); }
  } }, box);
  root.append(back);
  const first = box.querySelector('input,button'); if (first) first.focus();
  return { close: close, back: back, box: box };
}
// The scout's "Request payout" button, or what they were told after pressing it.
function payoutAsk(j) {
  const wrap = h('div', { class: 'pay-ask' });
  const asked = r => { wrap.textContent = ''; wrap.append(h('button', { type: 'button', class: 'btn', disabled: 'disabled' }, 'Payout requested: ' + cad(r.requested || r.amount)), h('div', { class: 'mute' }, r.sent > 0 ? cad(r.sent) + ' of it was sent. ' + cad(r.amount) + ' is still on its way to ' + r.email + '.' : 'Expect your money in 1 to 7 days at ' + r.email + '.')); };
  if (j.payout.open) { asked(j.payout.open); return wrap; }
  const owing = payBalance(j).owing;
  if (!(owing > 0)) return wrap;
  const min = +j.payout.min || 0, early = min > 0 && Math.round(owing * 100) < Math.round(min * 100);
  // At the payout amount the scout is asked to request; before it they can still request early.
  if (min > 0 && !early) wrap.append(h('div', { class: 'msg warn', role: 'status' }, 'You have reached ' + cad(min) + '. Please request your payout now.'));
  if (early) wrap.append(meter(owing, min, 'Progress toward a payout'), h('div', { class: 'mute', style: 'margin:6px 0' }, 'Payouts are usually requested at ' + cad(min) + '. You are owed ' + cad(owing) + ', so ' + cad(Math.round((min - owing) * 100) / 100) + ' to go. You can also request it sooner.'));
  wrap.append(h('button', { type: 'button', class: early ? 'btn' : 'btn pri', onclick: () => {
    const email = h('input', { type: 'email', id: 'payem', maxlength: '120', autocomplete: 'email', value: j.payout.email || '' }), err = h('div', { 'aria-live': 'polite' });
    const go = h('button', { type: 'submit', class: 'btn pri' }, 'Yes, send it here'), no = h('button', { type: 'button', class: 'btn', onclick: () => p.close() }, 'Cancel');
    const form = h('form', { novalidate: 'novalidate', onsubmit: async e => {
      e.preventDefault(); err.textContent = '';
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email.value.trim())) { err.append(msg('err', 'Enter a valid email address.')); email.focus(); return; }
      go.disabled = no.disabled = true; p.back.busy = true; go.textContent = 'Sending...';
      let r; try { r = await api('payout_request', { email: email.value.trim() }); } catch (x) { r = null; }
      go.disabled = no.disabled = false; p.back.busy = false; go.textContent = 'Yes, send it here';
      if (!r || !r.ok) { err.append(msg('err', (r && r.message) || 'Could not send. Check your connection and try again.')); return; }
      if (!r.already) confettiFrom(go);
      p.close(); asked(r.request);
      const done = popUp('Request sent', h('p', null, 'Expect your money in 1 to 7 days. We are emailing you a confirmation.'), h('div', { class: 'mute' }, cad(r.request.amount) + ' to ' + r.request.email), h('button', { type: 'button', class: 'btn pri', onclick: () => done.close() }, 'Got it'));
    } }, h('label', { for: 'payem' }, 'Email'), email, err, go, no);
    const p = popUp('Confirm your email', h('div', { class: 'mute' }, 'Your ' + cad(owing) + ' e-Transfer will be sent here.'), form);
  } }, early ? 'Request early' : 'Request payout'));
  return wrap;
}
// Your side: pop up once for each new payout request. It also stays on the Payouts screen until paid.
const PAY_SEEN = 'fp.payseen';
function paySeen() { try { return JSON.parse(localStorage.getItem(PAY_SEEN) || '[]'); } catch (e) { return []; } }
let PAY_POP = null;
async function checkPayRequests() {
  const tok = S.token;
  let j; try { j = await api('admin_payouts'); } catch (e) { return; }
  if (!j || !j.ok || S.token !== tok || S.role !== 'admin' || S.asFinder) return;
  if (PAY_POP && PAY_POP.back.isConnected) return;
  const a = ROOT.activeElement; if (FS || (a && /^(TEXTAREA|INPUT|SELECT)$/.test(a.tagName) && a.type !== 'checkbox')) return;
  const seen = paySeen(), fresh = j.finders.filter(f => f.request && seen.indexOf(f.finderId + '|' + f.request.at) < 0);
  if (!fresh.length) return;
  const mark = () => { try { localStorage.setItem(PAY_SEEN, JSON.stringify(paySeen().concat(fresh.map(f => f.finderId + '|' + f.request.at)).slice(-200))); } catch (e) { } };
  PAY_POP = popUp(fresh.length === 1 ? 'Payout requested' : fresh.length + ' payout requests',
    h('div', { class: 'pop-list' }, fresh.map(f => h('div', { class: 'pop-item' },
      h('div', { class: 'led-row' }, h('span', { class: 'mute' }, 'Scout'), h('b', null, nm(f.name, f.username))),
      h('div', { class: 'led-row' }, h('span', { class: 'mute' }, 'Amount'), h('b', { style: 'color:var(--p-ok)' }, cad(f.request.amount))),
      h('div', { class: 'led-row' }, h('span', { class: 'mute' }, 'Email'), h('b', null, f.request.email)),
      copyBar(f, () => f.request.amount)))),
    h('button', { type: 'button', class: 'btn pri', onclick: () => { mark(); PAY_POP.close(); S.tab = 'payouts'; S.openFind = null; render(); } }, 'View in Payouts'),
    h('button', { type: 'button', class: 'btn', onclick: () => { mark(); PAY_POP.close(); } }, 'Later'));
  // Escape or a tap outside counts as "Later" too.
  const watch = new MutationObserver(() => { if (!PAY_POP.back.isConnected) { mark(); watch.disconnect(); } }); watch.observe(ROOT, { childList: true });
}
async function earnings(box) {
  loading(box);
  const j = await api('my_payouts');
  box.textContent = '';
  if (!j.ok) { box.append(msg('err', 'Could not load.')); return; }
  const s = j.stats, lv = j.level, bd = j.board;
  const lvCard = j.game !== undefined ? null : h('div', { class: 'card' }, h('div', { class: 'row between' }, h('h3', { class: 'grow' }, 'Level: ' + lv.name), h('span', { class: 'mute' }, lv.bought + ' paid')),
    h('div', { class: 'bars' }, h('div', { class: 'br', style: 'grid-template-columns:1fr' }, h('span', { class: 'tr', role: 'progressbar', 'aria-valuenow': String(lv.bought) }, h('i', { style: 'width:' + (lv.next ? Math.round(100 * lv.bought / (lv.bought + lv.toNext)) : 100) + '%' })))),
    h('div', { class: 'mute' }, lv.next ? lv.toNext + ' more paid deal' + (lv.toNext === 1 ? '' : 's') + ' to reach ' + lv.next + '.' : 'Top level reached.'),
    bd.total ? h('div', { style: 'margin-top:10px' }, h('b', null, 'Leaderboard'), h('div', { class: 'mute' }, 'Other finders are anonymous. Ranked by paid deals.'),
      bd.top.map(x => h('div', { class: 'tl', style: x.you ? 'font-weight:700' : '' }, '#' + x.rank + ' ' + (x.you ? 'You' : 'Finder') + ' - ' + x.bought + ' bought')),
      bd.you && bd.you.rank > 5 ? h('div', { class: 'tl', style: 'font-weight:700' }, '#' + bd.you.rank + ' You - ' + bd.you.bought + ' bought') : null) : null);
  const card = ledgerCard(j, s.bought);
  if (j.payout) card.append(payoutAsk(j));
  box.append(card, paymentsCard(j.payments, false) || '', payScheme(), lvCard || '', h('div', { class: 'card' }, h('h3', null, 'Your numbers'), h('div', { class: 'mute' }, s.sent + ' sent - ' + s.accepted + ' accepted - ' + s.rejected + ' rejected - ' + s.pending + ' waiting - ' + s.bought + ' bought')),
    h('div', { class: 'row between' }, h('h3', { class: 'grow' }, 'Your leads that earned'), h('button', { class: 'btn', onclick: () => exportPay('my-payouts.csv', j.items, false) }, 'Export CSV'), h('button', { class: 'btn', onclick: () => statement(j) }, 'Statement')),
    leadEarnings(j, x => { S.openFind = x.findId; render(); }));
}
async function payouts(box) {
  loading(box);
  const [j, r, st] = await Promise.all([api('admin_payouts'), api('admin_rates'), api('admin_settings').catch(() => null)]);
  box.textContent = '';
  if (!j.ok || !r.ok) { box.append(msg('err', 'Could not load.')); return; }
  const rateCard = h('div', { class: 'card' }, h('h3', null, 'Pay rates (CAD)'), h('div', { class: 'mute' }, 'A new rate applies to purchases from now on. Pay already earned never changes.'));
  Object.keys(r.current).forEach(k => {
    const inp = h('input', { id: 'rate_' + k, inputmode: 'decimal', value: String(r.current[k]), 'aria-label': r.labels[k] });
    const note = h('span', { class: 'mute' });
    rateCard.append(h('label', { for: 'rate_' + k }, r.labels[k]), h('div', { class: 'row' }, inp, h('button', { class: 'btn', onclick: async () => {
      const x = await api('admin_set_rate', { tier: k, amount: inp.value }); note.textContent = x.ok ? (x.unchanged ? 'No change.' : 'Saved.') : (x.message || 'Could not save.'); if (x.ok && !x.unchanged) setTimeout(() => render(), 600);
    } }, 'Save'), note));
  });
  // Negotiation pay sits with the other rates. It is the same "neg_pay_cents" setting as on Settings (typed here in dollars).
  if (st && st.ok && st.settings && st.settings.neg_pay_cents !== undefined) {
    const inp = h('input', { id: 'rate_neg', inputmode: 'decimal', value: (parseInt(st.settings.neg_pay_cents, 10) / 100 || 0).toFixed(2), 'aria-label': 'In negotiation (per lead)' });
    const note = h('span', { class: 'mute' });
    rateCard.append(h('label', { for: 'rate_neg' }, 'In negotiation (per lead)'), h('div', { class: 'row' }, inp, h('button', { class: 'btn', onclick: async () => {
      const d = parseFloat(String(inp.value).replace(/[$,\s]/g, ''));
      if (isNaN(d) || d < 0 || d > 5) { note.textContent = 'Enter an amount from 0 to 5 (0.10 is 10 cents, 0 turns it off).'; return; }
      const x = await api('admin_set_settings', { settings: { neg_pay_cents: String(Math.round(d * 100)) } }); note.textContent = x.ok ? 'Saved.' : (x.message || 'Could not save.'); if (x.ok) setTimeout(() => render(), 600);
    } }, 'Save'), note), h('div', { class: 'mute' }, 'Paid once per lead, when it first goes In negotiation. New negotiations only.'));
  }
  const asks = j.finders.filter(f => f.request);
  const ex = j.expenses, sorted = j.finders.slice().sort((x, y) => payBalance(y).owing - payBalance(x).owing), byFid = {}; j.finders.forEach(f => { byFid[f.finderId] = f; });
  const openScout = f => scoutPop(f, j, ex);
  const rates = h('details', { class: 'card pay-rates' }, h('summary', null, h('b', null, 'Pay rates and settings')), rateCard);
  const E = payEvents(j, ex), topBox = h('div', { class: 'pt-wrap' });
  const paintTop = () => {
    topBox.textContent = '';
    const chips = h('div', { class: 'ph-chips pt-chips', role: 'group', 'aria-label': 'Time period' }, P_RANGES.map(([k, l]) => h('button', { type: 'button', class: 'ph-chip' + (PAYUI.r === k ? ' on' : ''), 'aria-pressed': String(PAYUI.r === k), onclick: () => { PAYUI.r = k; paintTop(); } }, l)));
    const cu = PAYUI.r === 'C' ? h('div', { class: 'row pt-custom' }, h('label', null, 'From', h('input', { type: 'date', max: today(), value: PAYUI.cs || '', 'aria-label': 'From date', onchange: ev => { PAYUI.cs = ev.currentTarget.value; paintTop(); } })), h('label', null, 'To', h('input', { type: 'date', max: today(), value: PAYUI.ce || '', 'aria-label': 'To date', onchange: ev => { PAYUI.ce = ev.currentTarget.value; paintTop(); } }))) : null;
    const top = payCalc('paid', PAYUI.r, E);
    const tiles = h('div', { class: 'pt-grid' }, P_METRICS.map(([m, label]) => {
      const c = payCalc(m, PAYUI.r, E), dl = payDelta(c), green = m === 'owed' && c.total > 0;
      return h('button', { type: 'button', class: 'pt', 'aria-label': label + ' ' + (c.noData ? 'not available' : cad(c.total)) + '. Open the chart.', onclick: () => payChartPop(m, j, E, byFid) },
        h('span', { class: 'mute pt-l' }, label), h('b', { class: 'pt-v' + (green ? ' ok' : '') }, c.noData ? '\u2014' : cad(c.total)), paySpark(c.buckets),
        h('span', { class: 'pt-foot' }, dl ? h('span', { class: 'pt-d ' + dl.cls }, dl.text) : h('span', { class: 'mute' }, c.noData ? 'Needs the script update' : ''), h('span', { class: 'mute' }, 'View chart \u203A')));
    }));
    put(topBox, chips, cu, h('div', { class: 'mute pt-range' }, top.range + (top.prevText ? ' \u00B7 compared with ' + top.prevText : '')), tiles);
  };
  paintTop();
  const owedSc = sorted.filter(f => payBalance(f).owing > 0), owedTotal = Math.round(owedSc.reduce((n, f) => n + payBalance(f).owing, 0) * 100) / 100;
  const scBody = h('div', { class: 'sc-grid' }, sorted.map(f => {
    const b = payBalance(f), on = b.owing > 0;
    return h('button', { type: 'button', class: 'sq' + (on ? ' owed' : ''), 'aria-label': nm(f.name, f.username) + ', ' + (on ? 'owed ' + cad(b.owing) : 'nothing owed') + '. Open.', onclick: () => openScout(f) },
      finderAvatar(f.finderId, f.name, 34), h('b', { class: 'sq-n' }, nm(f.name, f.username)), h('span', { class: 'mute sq-i' }, f.finderId), h('b', { class: 'sq-a' + (on ? ' ok' : '') }, cad(b.owing)), on ? h('span', { class: 'sq-pay' }, 'Pay') : h('span', { class: 'sq-pay none' }, '\u00A0'));
  }));
  const scSum = h('span', { class: owedSc.length ? 'ok' : 'mute' }, owedSc.length ? owedSc.length + ' owed \u00B7 ' + cad(owedTotal) + ' ready to pay' : 'Nobody is owed anything');
  const scArrow = h('span', { class: 'mute', 'aria-hidden': 'true' }, PAYUI.scOpen ? '\u2303' : '\u2304');
  const scHead = h('button', { type: 'button', class: 'sc-head', 'aria-expanded': String(!!PAYUI.scOpen), onclick: () => { PAYUI.scOpen = !PAYUI.scOpen; scBody.style.display = PAYUI.scOpen ? '' : 'none'; scHead.setAttribute('aria-expanded', String(PAYUI.scOpen)); scArrow.textContent = PAYUI.scOpen ? '\u2303' : '\u2304'; } },
    h('b', null, 'Scouts (' + j.finders.length + ')'), h('span', { class: 'grow' }), scSum, scArrow);
  if (!PAYUI.scOpen) scBody.style.display = 'none';
  const scCard = h('div', { class: 'card sc-card' }, scHead, scBody);
  const monthCard = ex ? h('div', { class: 'card scout-month' }, h('h3', null, 'Scout money this month'),
    ex.ready ? h('div', { class: 'led-rows' },
      h('div', { class: 'led-row' }, h('span', null, 'In your Expenses'), h('span', null, cad(ex.expenses))),
      h('div', { class: 'led-row' }, h('span', null, 'Finder fees paid, counted in device cost'), h('span', null, cad(ex.deviceCost))),
      h('div', { class: 'led-row tot' }, h('span', null, 'Total'), h('span', null, cad(Math.round((ex.expenses + ex.deviceCost) * 100) / 100))))
      : msg('warn', 'Nothing can be added: your Expenses tab needs the columns Item Purchased, Date of Purchase, Amount and Row ID.')) : null;
  const reqCard = asks.length ? h('div', { class: 'card pay-reqs' }, h('h3', null, 'Payout requests (' + asks.length + ')'), ...asks.map(f => h('div', { class: 'pop-item' },
    h('div', { class: 'row between' }, h('span', { class: 'grow' }, h('b', null, nm(f.name, f.username)), h('div', { class: 'mute' }, f.request.email + ' \u00B7 ' + fmt(f.request.at))), h('b', { class: 'led-bal' }, cad(f.request.amount))),
    f.request.sent > 0 ? h('div', { class: 'mute' }, cad(f.request.sent) + ' of the ' + cad(f.request.requested) + ' they asked for is already sent.') : null,
    copyBar(f, () => f.request.amount), h('button', { type: 'button', class: 'btn ok', style: 'margin-top:8px', onclick: () => openScout(f) }, 'Open ' + nm(f.name, f.username) + ' to pay'))),
    h('div', { class: 'mute' }, 'Send the e-Transfer, then open the scout above and use Pay balance to close the request, or Pay part if you are sending only some of it now. A part payment keeps the request open until the amount they asked for is sent.')) : null;
  const actions = h('div', { class: 'row', style: 'flex-wrap:wrap' }, h('button', { type: 'button', class: 'btn', onclick: () => logEarlierPop(j.finders) }, 'Add an earlier payment'), h('button', { type: 'button', class: 'btn', onclick: async ev => {
    const bt = ev.currentTarget; bt.disabled = true; let x; try { x = await api('admin_pay_verify'); } catch (e) { x = null; } bt.disabled = false;
    toastNote(!x || !x.ok ? 'Could not check.' : x.bad.length ? 'These receipts do not match their record code: ' + x.bad.join(', ') : 'All ' + x.checked + ' records match.');
  } }, 'Verify records'), h('button', { class: 'btn', onclick: () => exportPay('all-payouts.csv', [].concat(...j.finders.map(f => f.items)), true) }, 'Export everything (CSV)'));
  box.append(topBox, monthCard || '', scCard, reqCard || '', actions, payHistory(j, openScout), rates);
}
// One scout's full card (balance, what it is made of, pay buttons, every lead) in a pop-up. Everything the old card did lives here.
function scoutPop(f, j, ex) {
  const owing = f.items.filter(x => !x.paidAt), b = payBalance(f), negIds = (f.neg && f.neg.owingIds) || [];
  const pop = popUp(nm(f.name, f.username)), msgBox = h('div'), refIn = h('input', { maxlength: '60', placeholder: 'e-Transfer reference (optional)', 'aria-label': 'e-Transfer reference' });
  const sp = ex && ex.ready ? f.split : null, already = sp ? Math.round((b.owing - sp.toExpense - sp.inCost) * 100) / 100 : 0;
  const sentIn = sp && sp.toExpense > 0 ? h('input', { type: 'date', max: today(), 'aria-label': 'Date sent (optional)' }) : null;
  const splitLine = sp && b.owing > 0 ? h('div', { class: 'mute split-line', style: 'margin-top:8px' }, [sp.toExpense > 0 ? 'Paying this adds ' + cad(sp.toExpense) + ' to Expenses.' : 'Paying this adds nothing new to Expenses.',
    already > 0 ? cad(already) + ' is already in Expenses.' : '', sp.inCost > 0 ? cad(sp.inCost) + " is finder fees on devices you bought (in their cost)." : ''].filter(Boolean).join(' ')) : null;
  // One button pays the whole balance: finder fees and negotiation pay together.
  const payAll = async () => {
    const sentOn = sentIn ? sentIn.value : '';
    if (owing.length) { const x = await api('admin_mark_paid', { findIds: owing.map(o => o.findId), ref: refIn.value, sentOn: sentOn }); if (!x.ok) { msgBox.append(msg('err', x.message || 'Failed.')); return; } }
    if (negIds.length) { const x = await api('admin_neg_paid', { findIds: negIds, note: refIn.value, sentOn: sentOn }); if (!x.ok) { msgBox.append(msg('err', x.message || 'Finder fees saved, negotiation pay failed.')); pop.close(); render(); return; } }
    pop.close(); render();
  };
  pop.box.classList.add('sc-pop');
  put(pop.box, h('div', { class: 'led-top' },
      h('span', { class: 'who' }, finderAvatar(f.finderId, f.name), h('span', null, h('b', null, nm(f.name, f.username)), h('div', { class: 'mute' }, f.finderId))),
      h('div', { style: 'text-align:right' }, h('div', { class: 'mute' }, 'Owed now'), h('b', { class: 'led-bal' + (b.owing > 0 ? '' : ' zero') }, cad(b.owing)))),
    h('div', { class: 'row', style: 'flex-wrap:wrap' },
      b.owing > 0 ? (f.queue ? h('button', { type: 'button', class: 'btn ok', onclick: () => { pop.close(); payPartPopUp(f, b.owing, ex, { fixed: Math.round(b.owing * 100) }); } }, 'Pay ' + cad(b.owing) + ' balance') : sureBtn('Pay ' + cad(b.owing) + ' balance', 'Tap again: mark ' + cad(b.owing) + ' paid', 'ok', payAll)) : null,
      b.owing > 0 && f.queue ? h('button', { type: 'button', class: 'btn', onclick: () => { pop.close(); payPartPopUp(f, b.owing, ex); } }, 'Pay part...') : null,
      ex && ex.ready ? h('button', { type: 'button', class: 'btn', onclick: () => { pop.close(); extraPopUp(f); } }, 'Add bonus or extra') : null,
      f.items.length ? h('button', { class: 'btn', onclick: () => exportPay(f.name.replace(/[^\w-]+/g, '_') + '-payouts.csv', f.items, true) }, 'Export CSV') : null),
    msgBox, ledgerRows(b, f.stats.bought, false), b.owing > 0 ? copyBar(f, () => b.owing) : null, splitLine, b.owing > 0 ? refIn : null,
    sentIn ? h('label', null, 'Date sent (optional)', sentIn) : null, undoList(f, () => { pop.close(); render(); }), f.items.length ? payList(f.items, x => { pop.close(); S.openFind = x.findId; render(); }) : null,
    h('button', { type: 'button', class: 'btn', onclick: () => pop.close() }, 'Close'));
}
/* ----- the four tiles, their sparklines and the big chart ----- */
// DOM append() writes the word "null" for a null; this skips empty parts the way h() does.
const put = (el, ...kids) => { kids.flat(9).forEach(c => { if (c == null || c === false) return; el.append(c.nodeType ? c : document.createTextNode(String(c))); }); return el; };
const PAYUI = { r: 'M', cs: '', ce: '', scOpen: false, vw: (function () { try { const v = localStorage.getItem('fp_payvw'); return v === 'compact' || v === 'details' ? v : 'comfortable'; } catch (e) { return 'comfortable'; } })() };
const P_RANGES = [['T', 'Today'], ['W', 'WTD'], ['M', 'This month'], ['D30', '30D'], ['D90', '90D'], ['Y', 'YTD'], ['Y12', '12M'], ['A', 'All'], ['C', 'Custom']];
const P_METRICS = [['paid', 'Paid to scouts'], ['owed', 'Owed now'], ['exp', 'In your Expenses'], ['cost', 'Finder fees in device cost']];
const P_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pDay = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const pDate = s => { const p = String(s).slice(0, 10).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], 12); };
const pAdd = (s, n) => { const d = pDate(s); d.setDate(d.getDate() + n); return pDay(d); };
const pDiff = (a, b) => Math.round((pDate(b) - pDate(a)) / 864e5);
const pShort = s => { const d = pDate(s); return P_MON[d.getMonth()] + ' ' + d.getDate(); };
const pLong = s => pShort(s) + ', ' + pDate(s).getFullYear();
const pOk = s => /^\d{4}-\d{2}-\d{2}/.test(String(s || ''));
// Everything the charts need, worked out from what the Payouts page already loaded. Nothing here is saved anywhere.
function payEvents(j, ex) {
  const covered = new Set(); (j.payments || []).forEach(x => (x.covered || []).forEach(id => covered.add(id)));
  const paid = [], r2 = v => Math.round(v * 100) / 100;
  (j.payments || []).forEach(x => { if (x.status === 'Cancelled') return; const d = String(x.sentOn || x.at || '').slice(0, 10); if (pOk(d)) paid.push({ d: d, v: x.amount, who: x.name || x.finderId, h: x.at && String(x.at).slice(0, 10) === d && !isNaN(new Date(x.at)) ? new Date(x.at).getHours() : -1 }); });
  const items = [];
  j.finders.forEach(f => f.items.forEach(x => {
    if (x.paidAt && !covered.has(x.findId) && pOk(x.paidAt)) paid.push({ d: String(x.paidAt).slice(0, 10), v: x.amount, who: f.name || f.finderId, h: -1 });
    if (pOk(x.date)) items.push({ d: String(x.date).slice(0, 10), p: x.paidAt && pOk(x.paidAt) ? String(x.paidAt).slice(0, 10) : '', v: x.amount });
  }));
  const owedNow = r2(j.finders.reduce((n, f) => n + payBalance(f).owing, 0));
  const series = a => Array.isArray(a) ? a.filter(p => pOk(p[0])).map(p => ({ d: String(p[0]).slice(0, 10), v: +p[1] || 0 })) : null;
  const E = { paid: paid, items: items, owedNow: owedNow, exp: ex && ex.ready ? series(ex.expSeries) : null, cost: ex && ex.ready ? series(ex.costSeries) : null, ex: ex };
  const all = paid.concat(items, E.exp || [], E.cost || []).map(x => x.d).sort();
  E.first = all[0] || '';
  return E;
}
function payOwedAt(E, d) { let n = 0; E.items.forEach(x => { if (x.d <= d && (!x.p || x.p > d)) n += x.v; }); return Math.round(n * 100) / 100; }
function payCalc(m, R, E, own) {
  const T = pDay(new Date()), r2 = v => Math.round(v * 100) / 100;
  let s = T, e = T;
  if (R === 'W') s = pAdd(T, -((pDate(T).getDay() + 6) % 7)); else if (R === 'M') s = T.slice(0, 8) + '01'; else if (R === 'D30') s = pAdd(T, -29); else if (R === 'D90') s = pAdd(T, -89);
  else if (R === 'Y') s = T.slice(0, 4) + '-01-01'; else if (R === 'Y12') s = pAdd(T, -364); else if (R === 'A') s = E.first && E.first < T ? E.first : pAdd(T, -29);
  else if (R === 'C') { s = (own && own.cs) || PAYUI.cs || T.slice(0, 8) + '01'; e = (own && own.ce) || PAYUI.ce || T; if (e < s) { const t = s; s = e; e = t; } if (e > T) e = T; if (s > T) s = T; }
  const n = pDiff(s, e) + 1, bal = m === 'owed', evs = m === 'owed' ? [] : m === 'paid' ? E.paid : E[m];
  const out = { range: R === 'T' ? pLong(T) : pShort(s) + ' \u2013 ' + pShort(e) + ', ' + pDate(e).getFullYear(), prevText: '', buckets: [], total: 0, prev: null, noData: false, start: s, end: e, events: [] };
  if ((m === 'exp' || m === 'cost') && !evs) {
    // The script has not been updated yet: only this month's total is known.
    out.noData = R !== 'M'; out.total = R === 'M' ? (E.ex ? (m === 'exp' ? E.ex.expenses : E.ex.deviceCost) : 0) || 0 : 0;
    out.buckets = [{ lab: 'Month', v: out.total, tip: 'This month: ' + cad(out.total) }]; return out;
  }
  const slots = [];
  if (R === 'T') { const hr = new Date().getHours(); for (let k = 0; k <= hr; k++) slots.push({ a: T, b: T, hr: k, lab: k % 3 === 0 ? (k % 12 || 12) + (k < 12 ? 'a' : 'p') : '', tip: (k % 12 || 12) + (k < 12 ? 'am' : 'pm') }); }
  else if (n <= 31) for (let k = 0; k < n; k++) { const d = pAdd(s, k); slots.push({ a: d, b: d, lab: R === 'W' ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][pDate(d).getDay()] : String(pDate(d).getDate()), tip: pShort(d) }); }
  else if (n <= 100) for (let k = 0; k < n; k += 7) { const a = pAdd(s, k), b = pAdd(s, Math.min(k + 6, n - 1)); slots.push({ a: a, b: b, lab: pShort(a), tip: 'Week of ' + pShort(a) }); }
  else { let d = s; while (d <= e) { const dd = pDate(d), last = pDay(new Date(dd.getFullYear(), dd.getMonth() + 1, 0, 12)), b = last < e ? last : e; slots.push({ a: d, b: b, lab: P_MON[dd.getMonth()], tip: P_MON[dd.getMonth()] + ' ' + dd.getFullYear() }); d = pAdd(b, 1); } }
  const inRange = (ev, a, b) => ev.d >= a && ev.d <= b;
  slots.forEach(sl => {
    let v;
    if (bal) v = sl.b >= T ? E.owedNow : payOwedAt(E, sl.b);
    else v = r2(evs.filter(ev => inRange(ev, sl.a, sl.b) && (R !== 'T' || (m !== 'paid' ? sl.hr === slots.length - 1 : (ev.h >= 0 ? ev.h : slots.length - 1) === sl.hr))).reduce((a, ev) => a + ev.v, 0));
    out.buckets.push({ lab: sl.lab, v: v, tip: sl.tip + ': ' + cad(v) });
  });
  out.events = bal ? [] : evs.filter(ev => inRange(ev, s, e));
  out.total = bal ? (out.buckets.length ? out.buckets[out.buckets.length - 1].v : 0) : r2(out.buckets.reduce((a, x) => a + x.v, 0));
  if (R !== 'A') {
    const ps = pAdd(s, -n), pe = pAdd(s, -1); out.prevText = R === 'T' ? pShort(pe) : pShort(ps) + ' \u2013 ' + pShort(pe);
    out.prev = bal ? payOwedAt(E, pe) : r2(evs.filter(ev => inRange(ev, ps, pe)).reduce((a, ev) => a + ev.v, 0));
  }
  return out;
}
// Red when it went up, green when it went down (it is money going out), like the mockup.
function payDelta(c) {
  if (c.noData || c.prev === null || c.prev === undefined) return null;
  if (!c.prev) return c.total ? { text: 'New', cls: 'up' } : null;
  const p = Math.round(Math.abs(c.total - c.prev) / c.prev * 100); if (!p) return { text: '0%', cls: 'flat' };
  return c.total > c.prev ? { text: '\u2191 ' + p + '%', cls: 'up' } : { text: '\u2193 ' + p + '%', cls: 'down' };
}
function paySpark(buckets) {
  const v = buckets.map(b => b.v), mx = Math.max.apply(null, v.concat([1])), n = Math.max(v.length - 1, 1);
  const pts = (v.length > 1 ? v : [v[0] || 0, v[0] || 0]).map((x, i, a) => (Math.round(i / Math.max(a.length - 1, 1) * 840) / 10) + ',' + (Math.round((30 - x / mx * 24) * 10) / 10)).join(' ');
  const s = document.createElement('span'); s.className = 'pt-spark'; s.setAttribute('aria-hidden', 'true');
  s.innerHTML = '<svg viewBox="0 0 84 34" preserveAspectRatio="none"><polyline fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="' + pts + '"/></svg>'; return s;
}
// The big chart: the same four numbers with every time frame, a bar per day, week or month, and who it was made of.
function payChartPop(m, j, E, byFid) {
  const title = P_METRICS.find(x => x[0] === m)[1];
  let R = PAYUI.r; const own = { cs: PAYUI.cs, ce: PAYUI.ce };
  const pop = popUp(title), body = h('div', { class: 'pc-body' }); pop.box.classList.add('pc-pop');
  const draw = () => {
    body.textContent = '';
    const c = payCalc(m, R, E, own), dl = payDelta(c);
    const chips = h('div', { class: 'ph-chips', role: 'group', 'aria-label': 'Time frame' }, P_RANGES.map(([k, l]) => h('button', { type: 'button', class: 'ph-chip' + (R === k ? ' on' : ''), 'aria-pressed': String(R === k), onclick: () => { R = k; draw(); } }, l)));
    const cu = R === 'C' ? h('div', { class: 'row pt-custom' }, h('label', null, 'From', h('input', { type: 'date', max: today(), value: own.cs || c.start, 'aria-label': 'Chart from date', onchange: ev => { own.cs = ev.currentTarget.value; own.ce = own.ce || c.end; draw(); } })), h('label', null, 'To', h('input', { type: 'date', max: today(), value: own.ce || c.end, 'aria-label': 'Chart to date', onchange: ev => { own.ce = ev.currentTarget.value; own.cs = own.cs || c.start; draw(); } }))) : null;
    const mx0 = Math.max.apply(null, c.buckets.map(b => b.v).concat([1])), mag = Math.pow(10, Math.floor(Math.log10(mx0)));
    let nice = Math.ceil(mx0 / mag) * mag; if (nice / mx0 > 1.6) nice = Math.ceil(mx0 / (mag / 2)) * (mag / 2);
    const step = Math.ceil(c.buckets.length / 10), last = c.buckets.length - 1;
    const bars = h('div', { class: 'pc-bars' }, c.buckets.map((b, i) => h('div', { class: 'pc-col', title: b.tip, 'aria-label': b.tip, role: 'img' }, h('div', { class: 'pc-barwrap' }, h('div', { class: 'pc-bar' + (i === last ? ' last' : ''), style: 'height:' + (b.v / nice * 100).toFixed(1) + '%;' + (b.v > 0 ? 'min-height:3px' : '') })), h('span', { class: 'pc-lab' }, (i % step === 0 || i === last) ? b.lab : ''))));
    const axis = h('div', { class: 'pc-axis' }, h('span', null, cad(nice)), h('span', null, cad(nice * 2 / 3)), h('span', null, cad(nice / 3)), h('span', null, '$0'));
    let listTitle, rows = [];
    if (m === 'paid') { listTitle = 'Who was paid'; const g = {}; c.events.forEach(ev => { g[ev.who] = (g[ev.who] || 0) + ev.v; }); rows = Object.keys(g).sort((a, b) => g[b] - g[a]).map(k => [k, cad(g[k])]); }
    else if (m === 'owed') { listTitle = 'Who is owed right now'; rows = j.finders.map(f => [nm(f.name, f.username), payBalance(f).owing]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).map(x => [x[0], cad(x[1])]); if (!rows.length) rows = [['Nobody is owed anything right now', '$0']]; }
    else { listTitle = m === 'exp' ? 'Entries in this period' : 'Finder fees paid in this period'; rows = c.events.slice().sort((a, b) => (a.d < b.d ? 1 : -1)).slice(0, 25).map(ev => [pLong(ev.d), cad(ev.v)]); if (!rows.length) rows = [[c.noData ? 'History needs the Apps Script update' : 'Nothing in this period', '']]; }
    put(body, chips, cu, h('div', { class: 'pc-top' }, h('b', { class: 'pc-big' + (m === 'owed' && c.total > 0 ? ' ok' : '') }, c.noData ? '\u2014' : cad(c.total)), dl ? h('span', { class: 'pt-d ' + dl.cls }, dl.text) : null), h('div', { class: 'mute' }, c.range),
      h('div', { class: 'pc-chart' }, axis, bars), h('h4', { class: 'pc-lt' }, listTitle), h('div', { class: 'led-rows pc-list' }, rows.map(r => h('div', { class: 'led-row' }, h('span', null, r[0]), h('b', null, r[1])))),
      c.prevText && c.prev !== null ? h('div', { class: 'mute pc-prev' }, 'Compared with ' + c.prevText + ': ' + cad(c.prev)) : null,
      m === 'owed' ? h('div', { class: 'mute pc-prev' }, 'Past days count finder fees only. Negotiation pay is counted from today.') : null);
  };
  pop.box.append(body, h('button', { type: 'button', class: 'btn', onclick: () => pop.close() }, 'Close'));
  draw();
}
/* ---------- payment receipts: proof that a payment was sent and that the scout got it ---------- */
const PAY_CSS = `.ph-top{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.ph-met{flex:1 1 120px;border:1px solid var(--p-line);border-radius:12px;padding:10px}.ph-met b{display:block;font-size:20px}.ph-chips{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 10px}.ph-chip{border:1px solid var(--p-line);background:none;color:inherit;border-radius:99px;padding:5px 12px;font:inherit;font-size:13px;cursor:pointer}.ph-chip.on{background:var(--p-ok);color:#fff;border-color:var(--p-ok)}.ph-day{font-weight:700;margin:14px 0 4px}.ph-row{display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid var(--p-line);cursor:pointer}.ph-more{padding:8px 0 12px}.pay-chip.ph-noreceipt{color:var(--p-warn);border-color:var(--p-warn);background:rgba(255,170,0,.12)}.pay-rates summary{cursor:pointer}.pay-chip{display:inline-block;padding:2px 10px;border-radius:99px;font-size:12px;font-weight:700;border:1px solid var(--p-line);white-space:nowrap}.pay-chip.Awaiting,.pay-chip.No-reply{color:var(--p-warn);border-color:var(--p-warn)}.pay-chip.Confirmed,.pay-chip.Resolved{color:var(--p-ok);border-color:var(--p-ok)}.pay-chip.Disputed{color:var(--p-bad);border-color:var(--p-bad)}.pay-chip.Cancelled,.pay-chip.Logged{color:var(--p-mute)}
.pay-thumb{display:block;max-width:100%;max-height:220px;margin:8px 0;border-radius:8px;border:1px solid var(--p-line)}.pay-flag{padding:6px 10px;border-radius:8px;margin:4px 0;font-size:13px;border-left:4px solid var(--p-line)}.pay-flag.green{border-color:var(--p-ok)}.pay-flag.amber{border-color:var(--p-warn)}.pay-flag.red{border-color:var(--p-bad)}.pay-flag.grey{border-color:var(--p-mute)}
.pay-thread{display:flex;flex-direction:column;gap:6px;margin:8px 0}.pay-thread .m{max-width:85%;padding:8px 12px;border-radius:12px;background:var(--p-card);border:1px solid var(--p-line);font-size:14px;overflow-wrap:anywhere}.pay-thread .m.me{align-self:flex-end;border-color:var(--p-acc)}.pay-thread .m small{display:block;color:var(--p-mute);font-size:11px}
.pay-reasons{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.pay-reasons .btn.on{border-color:var(--p-acc);font-weight:700}.pay-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--p-line);cursor:pointer}.pay-row:first-child{border-top:0}.pay-code{font-family:ui-monospace,Menlo,monospace;letter-spacing:.04em}
.sc-head .ok,.sq-a.ok{color:var(--p-ok)}.pt-wrap{margin:8px 0}.pt-chips{flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px;-webkit-overflow-scrolling:touch}.pt-chips .ph-chip{flex:0 0 auto;white-space:nowrap}.pt-custom{gap:12px;flex-wrap:wrap;margin:4px 0 8px}.pt-custom label{display:flex;align-items:center;gap:6px;font-size:13px}.pt-range{font-size:13px;margin:0 0 8px}
.pt-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}@media (min-width:700px){.pt-grid{grid-template-columns:repeat(4,minmax(0,1fr))}}
.pt{display:flex;flex-direction:column;gap:4px;text-align:left;border:1px solid var(--p-line);background:var(--p-card);color:var(--p-text);border-radius:12px;padding:12px;font:inherit;cursor:pointer;min-height:44px;min-width:0}.pt:hover,.pt:focus-visible{border-color:var(--p-acc)}.pt-l{font-size:12px}.pt-v{font-size:22px;line-height:1.2}.pt-v.ok{color:var(--p-ok)}.pt-spark{display:block;height:34px;color:var(--p-acc)}.pt-spark svg{width:100%;height:100%;display:block}.pt-foot{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:11px}
.pt-d{border-radius:99px;padding:1px 8px;font-size:11px;font-weight:700}.pt-d.up{color:var(--p-bad);background:color-mix(in srgb,var(--p-bad) 14%,transparent)}.pt-d.down{color:var(--p-ok);background:color-mix(in srgb,var(--p-ok) 14%,transparent)}.pt-d.flat{color:var(--p-mute);border:1px solid var(--p-line)}
.sc-card{padding:0}.sc-head{display:flex;align-items:center;gap:10px;width:100%;background:none;border:0;color:inherit;font:inherit;padding:14px;cursor:pointer;text-align:left;min-height:48px}.sc-head .grow{flex:1}.sc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px;padding:0 14px 14px}
.sq>*{flex:none}.sq{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:3px;text-align:center;height:140px;padding:10px 6px;border:1px solid var(--p-line);background:var(--p-card);color:var(--p-text);border-radius:12px;font:inherit;cursor:pointer;min-width:0}.sq.owed{border-color:var(--p-ok)}.sq-n{font-size:13px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sq-i{font-size:11px}.sq-a{font-size:16px;color:var(--p-mute)}.sq-a.ok{color:var(--p-ok)}.sq-pay{font-size:11px;font-weight:700;color:var(--p-ok);border:1px solid var(--p-ok);border-radius:99px;padding:0 8px}.sq-pay.none{border-color:transparent}
.sc-pop{width:min(520px,100%)}.pc-pop{width:min(720px,100%)}.pc-top{display:flex;align-items:center;gap:10px}.pc-big{font-size:30px}.pc-big.ok{color:var(--p-ok)}
.pc-chart{display:flex;gap:8px;height:190px;margin:10px 0 4px}.pc-axis{display:flex;flex-direction:column;justify-content:space-between;font-size:11px;color:var(--p-mute);text-align:right;padding-bottom:18px}.pc-bars{flex:1;display:flex;align-items:stretch;gap:2px;border-bottom:1px solid var(--p-line);min-width:0}.pc-col{flex:1;display:flex;flex-direction:column;min-width:0}.pc-barwrap{flex:1;display:flex;align-items:flex-end}.pc-bar{width:100%;background:var(--p-acc);border-radius:3px 3px 0 0;opacity:.85}.pc-bar.last{opacity:1}.pc-lab{height:18px;font-size:10px;color:var(--p-mute);text-align:center;white-space:nowrap;overflow:visible}.pc-lt{margin:12px 0 0}.pc-list{margin-top:4px}.pc-prev{font-size:13px;margin-top:6px}
.ph-card{position:relative}.ph-headrow{align-items:center}.ph-fbtn{display:inline-flex;align-items:center;gap:6px}.ph-badge{background:var(--p-acc);color:#fff;border-radius:99px;font-size:11px;padding:0 7px;min-width:18px;text-align:center}.ph-pop{position:absolute;right:12px;top:52px;z-index:20;width:min(380px,calc(100% - 24px));background:var(--p-card);border:1px solid var(--p-line);border-radius:12px;padding:12px;box-shadow:0 8px 30px rgba(0,0,0,.45);display:flex;flex-direction:column;gap:6px}.ph-active{margin-top:0}@media (max-width:699px){.ph-pop{position:static;width:auto;margin:8px 0;box-shadow:none}}
.ph-card{padding:16px}.ph-day{font-size:13px;font-weight:700;color:var(--p-mute);margin:22px 0 8px}.ph-day:first-of-type{margin-top:14px}.ph-row{align-items:center;gap:12px;padding:12px 14px;margin:0 0 8px;border:0;border-radius:10px;background:color-mix(in srgb,var(--p-text) 7%,var(--p-card));transition:background .15s}.ph-row:hover{background:color-mix(in srgb,var(--p-text) 11%,var(--p-card))}.ph-ic{flex:0 0 28px;width:28px;height:28px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;background:color-mix(in srgb,var(--p-text) 12%,var(--p-card))}.ph-mid{flex:1;min-width:0}.ph-mid b{display:block;font-size:13px}.ph-sub{font-size:11px;color:var(--p-mute);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ph-sa{font-weight:600;color:var(--p-text);opacity:.85}.ph-amt{font-size:12px;white-space:nowrap}.ph-amt.ok{color:var(--p-ok)}.ph-amt.gray{color:var(--p-mute)}.ph-amt.bad{color:var(--p-bad)}.ph-chev{color:var(--p-mute);font-size:14px}.ph-row .pay-chip{font-size:10px;padding:2px 9px;border:0;background:color-mix(in srgb,var(--p-text) 14%,var(--p-card));color:inherit}.ph-row .pay-chip.ph-noreceipt{background:rgba(255,170,0,.16);color:var(--p-warn)}.ph-row .pay-chip.Disputed{color:var(--p-bad)}.ph-row .pay-chip.Awaiting,.ph-row .pay-chip.No-reply{color:var(--p-warn)}.ph-row .pay-chip.Confirmed{color:var(--p-ok)}.ph-more{padding:0 14px 12px 54px;margin-top:-4px}.ph-headrow{margin-bottom:4px}.ph-mid b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}@media (max-width:520px){.ph-row{gap:8px;padding:12px 10px}.ph-ic{display:none}.ph-row .pay-chip{font-size:9px;padding:2px 7px}.ph-more{padding-left:10px}}.ph-pend .ph-mid b,.ph-pend .ph-sa{color:var(--p-mute)}.pay-chip.Pending{color:var(--p-mute);border-color:var(--p-line)}.lg{gap:14px}.lg-note{display:flex;gap:10px;align-items:flex-start;background:rgba(77,163,255,.1);border:1px solid rgba(77,163,255,.28);border-radius:10px;padding:10px 12px;font-size:13px;line-height:1.5;color:var(--p-text)}.lg-note i{flex:none;width:18px;height:18px;border-radius:50%;background:var(--p-acc);color:#fff;font:700 12px/18px sans-serif;text-align:center;font-style:normal;margin-top:1px}.lg-f{display:flex;flex-direction:column;min-width:0}.lg label{margin:0 0 6px}.lg-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media (max-width:420px){.lg-grid{grid-template-columns:1fr}}.lg select{appearance:none;-webkit-appearance:none;padding-right:38px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%238fa0b3' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center}.lg .amt-box{min-height:60px;padding:0 16px}.lg .amt-box input{font-size:28px;padding:10px 0}.lg input[type=file]{border:1px dashed var(--p-line);border-radius:12px;padding:10px;font-size:13px;color:var(--p-mute);cursor:pointer}.lg input[type=file]::file-selector-button{background:var(--p-card);color:var(--p-text);border:1px solid var(--p-line);border-radius:8px;padding:7px 12px;margin-right:10px;font:inherit;font-size:13px;cursor:pointer}.lg input[type=file]:hover{border-color:var(--p-acc)}.lg .pay-thumb{max-height:96px;max-width:100%;width:auto;margin:10px 0 0;object-fit:contain}.lg-tog{display:flex;align-items:center;gap:12px;margin:0!important;padding:10px 12px;border:1px solid var(--p-line);border-radius:10px;background:var(--p-bg);color:var(--p-text)!important;font-size:13px!important;cursor:pointer}.lg-tog span{flex:1;line-height:1.4}.lg-tog span small{color:var(--p-mute);font-size:13px}.lg-tog input{appearance:none;-webkit-appearance:none;order:2;flex:none;width:40px!important;height:22px;margin:0!important;padding:0;border-radius:999px;background:var(--p-line);border:0;position:relative;cursor:pointer;transition:background .15s}.lg-tog input::after{content:"";position:absolute;left:3px;top:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .15s}.lg-tog input:checked{background:var(--p-acc)}.lg-tog input:checked::after{transform:translateX(18px)}.lg-foot{display:flex;gap:10px;position:sticky;bottom:-20px;margin:0 -20px -20px;padding:14px 20px;background:var(--p-card);border-top:1px solid var(--p-line)}.lg-foot .btn{margin:0}.lg-foot .pri{flex:1}.ph-vw{display:inline-flex;border:1px solid var(--p-line);border-radius:99px;padding:3px;margin-right:8px}.ph-vb{border:0;background:none;color:var(--p-mute);border-radius:99px;padding:6px 12px;font:inherit;font-size:13px;font-weight:700;cursor:pointer}.ph-vb.on{background:var(--p-acc);color:#fff}.ph-row{flex-wrap:wrap}.ph-amt{font-size:19px}.ph-det{display:none;flex:1 1 100%;border-top:1px solid var(--p-line);padding-top:10px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px 16px;font-size:12px}.ph-det small{display:block;color:var(--p-mute);font-size:11px}.ph-det .ph-di{grid-column:1/-1}.v-details .ph-det{display:grid}.v-compact .ph-row{padding:6px 10px;margin-bottom:4px}.v-compact .ph-ic{display:none}.v-compact .ph-amt{font-size:14px}.v-compact .ph-mid b{font-size:12px}.v-compact .ph-day{margin-top:14px}@media (max-width:520px){.ph-vw{margin:0 0 6px;width:100%;justify-content:space-between}.ph-vb{padding:6px 8px;font-size:12px}.ph-amt{font-size:16px}.v-compact .ph-amt{font-size:13px}}@media (min-width:900px){.pop-box{width:min(600px,100%)}.sc-pop{width:min(780px,100%)}.pc-pop{width:min(1000px,100%)}}`;
const PAY_REASONS = [['not_yet', 'Not in my bank yet'], ['amount', 'Wrong amount'], ['email', 'Sent to the wrong email'], ['security', 'Asked for a security answer'], ['other', 'Something else']];
const chipOf = st => h('span', { class: 'pay-chip ' + String(st).replace(' ', '-') }, st);
async function sha256File(file) { try { const d = await crypto.subtle.digest('SHA-256', await file.arrayBuffer()); return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { return ''; } }
// A tiny 9x8 grey copy, compared side to side: 16 letters that stay almost the same when a picture is resized or recompressed.
async function dHash(file) {
  try {
    const bmp = await createImageBitmap(file), c = document.createElement('canvas'); c.width = 9; c.height = 8;
    const g = c.getContext('2d'); g.drawImage(bmp, 0, 0, 9, 8);
    const d = g.getImageData(0, 0, 9, 8).data, v = i => d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114;
    let bits = ''; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits += v(y * 9 + x) > v(y * 9 + x + 1) ? '1' : '0';
    let out = ''; for (let i = 0; i < 64; i += 4) out += parseInt(bits.slice(i, i + 4), 2).toString(16);
    return out;
  } catch (e) { return ''; }
}
// The plain text of a screenshot, nothing removed (the listing reader above throws away lines that a bank screen needs).
async function ocrRaw(file) {
  await loadOcr();
  const opt = { workerPath: OCR_BASE + 'worker.min.js', corePath: OCR_BASE, langPath: OCR_BASE, workerBlobURL: false, gzip: true };
  let worker = null; try { worker = await window.Tesseract.createWorker('eng', 1, opt); } catch (e) { worker = null; }
  try {
    const img = await smallImage(file);
    const r = worker ? await worker.recognize(img, {}, { text: true }) : await window.Tesseract.recognize(img, 'eng', opt);
    return String(r && r.data && r.data.text || '');
  } finally { if (worker) { try { await worker.terminate(); } catch (e) { } } }
}
const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
// What an e-Transfer screen says. A help only: the person can fix every field, and a screen that cannot be read is simply "not checked".
function readReceipt(text) {
  const t = String(text || ''), o = { ok: false, amount: null, date: '', email: '', name: '', cue: /all set|has been sent|completed|deposit|received/i.test(t), auto: /auto-?deposit/i.test(t) };
  const em = t.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/); if (em) o.email = em[0].toLowerCase();
  const am = t.match(/\$\s?([\d,]+\.\d{2})\s*(?:CAD)?\s*(?:has been|was)/i) || t.match(/amount[^$\n]{0,30}\$\s?([\d,]+(?:\.\d{2})?)/i) || t.match(/\$\s?([\d,]+\.\d{2})/);
  if (am) { const n = parseFloat(am[1].replace(/,/g, '')); if (isFinite(n) && n >= 0 && n <= 100000) o.amount = Math.round(n * 100) / 100; }
  const nm_ = t.match(/sent to ([A-Za-z][A-Za-z .'-]{1,40}?)\s+(?:with|via|by|using)\b/i) || t.match(/\bfrom ([A-Za-z][A-Za-z .'-]{1,40}?)\s*(?:\n|$)/im); if (nm_) o.name = nm_[1].trim().slice(0, 60);
  const iso = t.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/), mon = t.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? (\d{1,2}),? (20\d{2})\b/i);
  if (iso) o.date = iso[0]; else if (mon) o.date = mon[3] + '-' + String(MONTHS[mon[1].toLowerCase()]).padStart(2, '0') + '-' + String(mon[2]).padStart(2, '0');
  o.ok = o.amount !== null;
  return o;
}
// One screenshot box: shrinks the picture to fit one sheet cell, fingerprints it and reads it. onChange(state) runs when a picture has been read.
function proofPicker(label, onChange) {
  const state = { proof: '', hash: null, fileTime: '', read: null, busy: false };
  const out = h('div', { class: 'mute', 'aria-live': 'polite' }), thumb = h('img', { class: 'pay-thumb', alt: 'Your screenshot', style: 'display:none' });
  const inp = h('input', { type: 'file', accept: 'image/*', 'aria-label': label, onchange: async () => {
    const file = inp.files && inp.files[0]; state.proof = ''; state.read = null; thumb.style.display = 'none';
    if (!file) { out.textContent = ''; onChange && onChange(state); return; }
    state.busy = true; out.textContent = 'Reading your screenshot...'; onChange && onChange(state);
    state.proof = await tinyShot(file);
    if (!state.proof) { state.busy = false; out.textContent = 'That picture could not be used. Take a new screenshot and try again.'; onChange && onChange(state); return; }
    thumb.src = state.proof; thumb.style.display = '';
    state.hash = { sha: await sha256File(file), ph: await dHash(file) };
    state.fileTime = file.lastModified ? new Date(file.lastModified).toISOString() : '';
    try { state.read = readReceipt(await ocrRaw(file)); } catch (e) { state.read = { ok: false }; }
    state.busy = false; out.textContent = state.read.ok ? 'Screenshot read.' : 'Could not read the screenshot automatically.';
    onChange && onChange(state);
  } });
  return { el: h('div', null, inp, thumb, out), state: state, reset: () => { inp.value = ''; state.proof = ''; state.read = null; thumb.style.display = 'none'; out.textContent = ''; } };
}
const proofBody = st => st.proof ? { proof: st.proof, hash: st.hash || {}, fileTime: st.fileTime, read: st.read || { ok: false } } : {};
const payErr = x => (x && x.message) || 'Something went wrong. Try again.';
/* ----- the scout: "Did your $X arrive?" stays until a screenshot is added or they say it did not arrive ----- */
let PAY_CONFIRM_POP = null;
async function checkPayConfirm() {
  if (S.role !== 'finder' || S.asFinder || (PAY_CONFIRM_POP && PAY_CONFIRM_POP.back.isConnected)) return;
  let j; try { j = await api('my_payouts'); } catch (e) { return; }
  const p = j && j.ok && (j.payments || []).filter(x => x.status === 'Awaiting' || x.status === 'No reply').sort((a, b) => (a.at < b.at ? -1 : 1))[0];
  if (!p || (PAY_CONFIRM_POP && PAY_CONFIRM_POP.back.isConnected)) return;
  scoutConfirmPop(p);
}
function scoutConfirmPop(p) {
  const out = h('div', { 'aria-live': 'polite' }), body = h('div');
  const amount = h('input', { id: 'pcamt', inputmode: 'decimal', maxlength: '10', value: p.amount.toFixed(2), 'aria-label': 'Amount you received' });
  const date = h('input', { id: 'pcdate', type: 'date', max: today(), 'aria-label': 'Date you received it' });
  const from = h('input', { id: 'pcname', maxlength: '60', 'aria-label': 'Who it came from (optional)' });
  const ok = h('button', { type: 'button', class: 'btn ok', disabled: 'disabled' }, 'Confirm I received it');
  const okWhy = h('p', { class: 'mute', id: 'pcwhy', 'aria-live': 'polite' }, 'Add the screenshot of the deposit to unlock Confirm.');
  ok.setAttribute('aria-describedby', 'pcwhy');
  const no = h('button', { type: 'button', class: 'btn', onclick: () => disputeForm() }, "It didn't arrive");
  const pk = proofPicker('Screenshot of the deposit', st => {
    ok.disabled = !st.proof || st.busy;
    okWhy.hidden = !!st.proof;
    if (st.read && st.read.ok) { if (st.read.amount !== null) amount.value = st.read.amount.toFixed(2); if (st.read.date) date.value = st.read.date; if (st.read.name) from.value = st.read.name; }
  });
  const pop = popUp('Did your ' + cad(p.amount) + ' arrive?');
  pop.back.busy = true;                                              // cannot be closed: it goes away once they confirm or say it did not arrive
  PAY_CONFIRM_POP = pop;
  ok.onclick = async () => {
    out.textContent = ''; ok.disabled = no.disabled = true; ok.textContent = 'Saving...';
    let x; try { x = await api('pay_confirm', Object.assign({ payId: p.id, final: { amount: amount.value, date: date.value, name: from.value } }, proofBody(pk.state))); } catch (e) { x = null; }
    ok.textContent = 'Confirm I received it'; no.disabled = false; ok.disabled = !pk.state.proof;
    if (!x || !x.ok) { out.append(msg('err', x ? payErr(x) : 'Could not confirm that it went through. Try again.')); return; }
    confettiFrom(ok);
    pop.back.busy = false; pop.close();
    toastNote('Thanks. Your confirmation is saved.'); render();
  };
  const disputeForm = () => {
    let reason = '';
    const note = h('input', { maxlength: '300', placeholder: 'Tell us more (optional)', 'aria-label': 'Tell us more (optional)' }), err = h('div', { 'aria-live': 'polite' });
    const send = h('button', { type: 'button', class: 'btn pri', disabled: 'disabled' }, 'Send');
    const chips = h('div', { class: 'pay-reasons' }, PAY_REASONS.map(([k, l]) => h('button', { type: 'button', class: 'btn', onclick: e => { reason = k; [...chips.children].forEach(c => c.classList.remove('on')); e.currentTarget.classList.add('on'); send.disabled = false; } }, l)));
    send.onclick = async () => {
      send.disabled = true; err.textContent = '';
      let x; try { x = await api('pay_dispute', { payId: p.id, reason: reason, note: note.value }); } catch (e) { x = null; }
      if (!x || !x.ok) { send.disabled = false; err.append(msg('err', x ? payErr(x) : 'Could not send. Try again.')); return; }
      pop.back.busy = false; pop.close(); toastNote('Thanks. We were told it did not arrive and will look into it.'); render();
    };
    body.textContent = '';
    body.append(h('p', { class: 'mute' }, 'What happened?'), chips, note, err, h('div', { class: 'row' }, send, h('button', { type: 'button', class: 'btn', onclick: () => { body.textContent = ''; body.append(main); } }, 'Back')));
  };
  const main = h('div', null,
    h('p', { class: 'mute' }, 'We sent ' + cad(p.amount) + ' by e-Transfer on ' + (p.sentOn || fmt(p.at)) + '. Check your bank, then add a screenshot of the deposit. We read it for you. Fix anything that is wrong.'),
    h('label', { for: 'pcshot' }, 'Screenshot of the deposit'), pk.el,
    h('label', { for: 'pcamt' }, 'Amount'), h('div', { class: 'amt-box' }, h('span', null, '$'), amount),
    h('label', { for: 'pcdate' }, 'Date received (optional)'), date, h('label', { for: 'pcname' }, 'Who it came from (optional)'), from, out,
    okWhy, h('div', { class: 'row' }, ok, no));
  body.append(main); pop.box.append(body);
}
function toastNote(text) { try { const t = h('div', { class: 'msg ok', role: 'status', style: 'position:fixed;left:12px;right:12px;bottom:12px;z-index:9999' }, text); ROOT.append(t); setTimeout(() => t.remove(), 3500); } catch (e) { } }
/* ----- a receipt, for both sides ----- */
async function openReceipt(id, admin, f) {
  let r; try { r = await apiRaw('pay_get', { payId: id }); } catch (e) { r = null; }
  if (!r || !r.ok) { popUp('Receipt', msg('err', r ? payErr(r) : 'Could not load it.'), h('button', { type: 'button', class: 'btn', onclick: ev => ev.currentTarget.closest('.pop-back').remove() }, 'Close')); return; }
  const p = r.payment, pop = popUp('Payment ' + p.id), flagBox = h('div');
  const rows = [['Amount', cad(p.amount)], ['Sent', p.sentOn || fmt(p.at)], ['e-Transfer reference', p.ref || 'none'], ['To', p.email || null], ['Status', null]].filter(r => r[1] !== undefined && !(r[0] === 'To' && !p.email));
  const led = h('div', { class: 'led-rows' }, rows.map(([k, v]) => h('div', { class: 'led-row' }, h('span', { class: 'mute' }, k), v === null ? chipOf(p.status) : h('b', null, v))));
  const covers = p.covers && p.covers.length ? h('div', { class: 'part-list' }, p.covers.map(c => h('div', null, h('span', null, c.title + (c.kind === 'neg' ? ' (negotiation pay)' : '')), h('span', null, cad(c.paid))))) : null;
  const times = [p.viewedAt ? 'Opened ' + fmt(p.viewedAt) : '', p.confirmedAt ? 'Confirmed ' + fmt(p.confirmedAt) : '', p.disputedAt ? 'Said it did not arrive ' + fmt(p.disputedAt) + (p.reason ? ' (' + p.reason + ')' : '') : '', p.resolvedAt ? 'Closed ' + fmt(p.resolvedAt) + (p.resolution ? ': ' + p.resolution : '') : ''].filter(Boolean);
  if (admin) { (p.flags || []).concat(p.scoutFlags || []).forEach(x => flagBox.append(h('div', { class: 'pay-flag ' + x.l }, x.t))); }
  const shot = (t, u) => u ? h('div', null, h('div', { class: 'mute' }, t), h('img', { class: 'pay-thumb', src: u, alt: t })) : null;
  const thread = h('div', { class: 'pay-thread' }), draw = ms => { thread.textContent = ''; ms.forEach(m => thread.append(h('div', { class: 'm' + (m.fromAdmin === admin ? ' me' : '') }, h('small', null, (m.fromAdmin ? 'Isaiah' : 'Scout') + ' · ' + fmt(m.at)), m.text))); };
  draw(p.messages || []);
  const say = h('input', { maxlength: '600', placeholder: 'Write a message', 'aria-label': 'Write a message' }), sayErr = h('div');
  const sendMsg = h('button', { type: 'button', class: 'btn', onclick: async () => {
    if (!say.value.trim()) return; sendMsg.disabled = true; sayErr.textContent = '';
    let x; try { x = await api(admin ? 'pay_msg' : 'pay_msg', { payId: p.id, text: say.value, sendId: Date.now().toString(36) }); } catch (e) { x = null; }
    sendMsg.disabled = false;
    if (!x || !x.ok) { sayErr.append(msg('err', x ? payErr(x) : 'Could not send.')); return; }
    p.messages.push({ at: new Date().toISOString(), fromAdmin: admin, text: say.value }); say.value = ''; draw(p.messages);
  } }, 'Send');
  const act = h('div', { class: 'row', style: 'flex-wrap:wrap;margin-top:8px' }), actOut = h('div');
  const call = async (action, extra, label) => { actOut.textContent = ''; let x; try { x = await api(action, Object.assign({ payId: p.id }, extra || {})); } catch (e) { x = null; } if (!x || !x.ok) { actOut.append(msg('err', x ? payErr(x) : 'Could not do that.')); return; } if (label) toastNote(label); pop.close(); render(); };
  if (admin) {
    if (p.status === 'Awaiting' || p.status === 'No reply') act.append(h('button', { type: 'button', class: 'btn', onclick: () => call('admin_pay_remind', {}, 'Reminder sent.') }, 'Send a reminder'));
    if (p.status === 'Confirmed') act.append(sureBtn('Reopen', 'Tap again: reopen', '', () => call('admin_pay_reopen', {}, 'Reopened.')));
    if (p.status === 'Disputed') {
      const em = p.scoutRead && p.scoutRead.email;
      act.append(sureBtn('Scout received it', 'Tap again: close as received', 'ok', () => call('admin_pay_resolve', { outcome: 'received' }, 'Closed. The leads are paid again.')),
        h('button', { type: 'button', class: 'btn', onclick: () => { pop.close(); payPartPopUp(f || { finderId: p.finderId, name: p.name, username: '', email: p.email, queue: null }, p.amount, null, { fixed: Math.round(p.amount * 100), replaces: p.id }); } }, 'Resend'),
        sureBtn('Cancel (never sent)', 'Tap again: cancel it', '', () => call('admin_pay_resolve', { outcome: 'cancelled' }, 'Cancelled. It is owed again.')));
    }
  } else if (p.status === 'Awaiting' || p.status === 'No reply') {
    act.append(h('button', { type: 'button', class: 'btn pri', onclick: () => { pop.close(); scoutConfirmPop(p); } }, 'Confirm with a screenshot'));
  }
  let attachBox = null;
  if (admin) {
    const aOut = h('div'), aGo = h('button', { type: 'button', class: 'btn', disabled: 'disabled' }, p.adminProof ? 'Replace screenshot' : 'Save screenshot');
    const ap = proofPicker(p.adminProof ? 'Replace your sent screenshot' : 'Add your sent screenshot', st => { aGo.disabled = !st.proof || st.busy; });
    aGo.onclick = async () => {
      aOut.textContent = ''; aGo.disabled = true; let x; try { x = await api('admin_pay_attach', Object.assign({ payId: p.id }, proofBody(ap.state))); } catch (e) { x = null; }
      if (!x || !x.ok) { aGo.disabled = false; aOut.append(msg('err', x ? payErr(x) : 'Could not save it.')); return; }
      toastNote('Screenshot saved.'); pop.close(); openReceipt(p.id, true, f);
    };
    attachBox = h('div', { style: 'margin-top:8px' }, h('div', { class: 'mute' }, p.adminProof ? 'Replace your screenshot (the old one is noted in the history)' : 'Add your screenshot of the sent payment, any time (optional)'), ap.el, aOut, aGo);
  }
  const dl = h('button', { type: 'button', class: 'btn', onclick: () => {
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const html = '<!doctype html><meta charset="utf-8"><title>Payment ' + esc(p.id) + '</title><body style="font-family:system-ui;max-width:640px;margin:24px auto;padding:0 12px"><h2>Payment ' + esc(p.id) + '</h2>' +
      rows.filter(x => x[1] !== null).map(([k, v]) => '<p><b>' + esc(k) + ':</b> ' + esc(v) + '</p>').join('') + '<p><b>Status:</b> ' + esc(p.status) + '</p>' + times.map(x => '<p>' + esc(x) + '</p>').join('') +
      (p.code ? '<p><b>Record code:</b> ' + esc(p.code) + '</p>' : '') + (p.confirmCode ? '<p><b>Confirm code:</b> ' + esc(p.confirmCode) + '</p>' : '') +
      (p.adminProof ? '<h4>Sent screenshot</h4><img style="max-width:100%" src="' + esc(p.adminProof) + '">' : '') + (p.scoutProof ? '<h4>Deposit screenshot</h4><img style="max-width:100%" src="' + esc(p.scoutProof) + '">' : '');
    download('payment-' + p.id + '.html', html, 'text/html');
  } }, 'Download receipt');
  pop.box.append(...[led, covers, h('div', { class: 'mute', style: 'margin-top:6px' }, times.map(x => h('div', null, x))), flagBox,
    p.code ? h('div', { class: 'mute' }, 'Record code ', h('span', { class: 'pay-code' }, p.code), p.confirmCode ? [' · Confirm code ', h('span', { class: 'pay-code' }, p.confirmCode)] : '') : '',
    shot('Sent screenshot', p.adminProof), attachBox, shot('Deposit screenshot', p.scoutProof),
    h('h4', null, 'Messages'), thread, h('div', { class: 'row' }, say, sendMsg), sayErr, act, actOut, h('div', { class: 'row', style: 'margin-top:8px' }, dl, h('button', { type: 'button', class: 'btn', onclick: () => pop.close() }, 'Close'))].filter(Boolean));
  if (!admin && !p.viewedAt) { try { api('pay_viewed', { payId: p.id }).catch(() => { }); } catch (e) { } }
}
// A payment sent before receipts existed (or one you want on record): nothing is paid or booked, it only keeps the proof.
function logEarlierPop(finders, pre) {
  pre = pre || {};
  const pop = popUp('Add an earlier payment'), out = h('div', { 'aria-live': 'polite' });
  const who = h('select', { id: 'lgwho', 'aria-label': 'Scout' }, finders.map(f => h('option', { value: f.finderId }, f.name || f.finderId)));
  const amt = h('input', { id: 'lgamt', inputmode: 'decimal', maxlength: '10', 'aria-label': 'Amount sent' }), when = h('input', { id: 'lgwhen', type: 'date', max: today(), 'aria-label': 'Date sent (optional)' });
  const ref = h('input', { id: 'lgref', maxlength: '60', 'aria-label': 'e-Transfer reference (optional)' }), note = h('input', { id: 'lgnote', maxlength: '200', 'aria-label': 'Note (optional)' });
  const ask = h('input', { id: 'lgask', type: 'checkbox' }), go = h('button', { type: 'button', class: 'btn pri' }, 'Save');
  const pk = proofPicker('Screenshot of the sent payment (optional)', st => { if (st.read && st.read.ok) { if (st.read.amount !== null && !amt.value) amt.value = st.read.amount.toFixed(2); if (st.read.date && !when.value) when.value = st.read.date; } go.disabled = st.busy; });
  if (pre.finderId) { who.value = pre.finderId; who.disabled = true; } if (pre.amount) amt.value = Number(pre.amount).toFixed(2); if (pre.sentOn) when.value = pre.sentOn;
  go.onclick = async () => {
    out.textContent = ''; if (!(parseFloat(amt.value) > 0)) { out.append(msg('err', 'Enter the amount that was sent.')); return; }
    go.disabled = true; let x; try { x = await api('admin_pay_log', Object.assign({ finds: pre.finds || [], finderId: who.value, amount: amt.value, sentOn: when.value, ref: ref.value, note: note.value, ask: ask.checked, payId: 'lg' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) }, proofBody(pk.state))); } catch (e) { x = null; }
    go.disabled = false;
    if (!x || !x.ok) { out.append(msg('err', x ? payErr(x) : 'Could not save it.')); return; }
    toastNote('Saved as ' + x.paymentId + '.'); pop.close(); render();
  };
  pop.box.classList.add('lg');
  const fld = (id, t, el) => h('div', { class: 'lg-f' }, h('label', { for: id }, t), el);
  pop.box.append(h('div', { class: 'lg-note' }, h('i', { 'aria-hidden': 'true' }, 'i'), h('span', null, 'For a payment you already sent. Nothing is paid or added to Expenses again. It only keeps the proof.')),
    fld('lgwho', 'Scout', who), fld('lgamt', 'Amount sent', h('div', { class: 'amt-box' }, h('span', null, '$'), amt)),
    h('div', { class: 'lg-grid' }, fld('lgwhen', 'Date sent (optional)', when), fld('lgref', 'e-Transfer reference (optional)', ref)),
    h('div', { class: 'lg-f' }, h('label', null, 'Screenshot of the sent payment (optional)'), pk.el),
    fld('lgnote', 'Note (optional)', note), h('label', { class: 'lg-tog', for: 'lgask' }, h('span', null, 'Ask the scout to confirm it with a screenshot ', h('small', null, '(optional)')), ask), out,
    h('div', { class: 'lg-foot' }, h('button', { type: 'button', class: 'btn', onclick: () => pop.close() }, 'Cancel'), go));
}
// Payment history in the style of a bank's activity page: grouped by day, one row per payment, tap a row for its receipt.
// Payments from before receipts existed show up too, flagged "No receipt", with a way to add the screenshot afterwards.
function payHistory(j, openScout) {
  const byId = {}; j.finders.forEach(f => { byId[f.finderId] = f; });
  const covered = new Set(); (j.payments || []).forEach(x => (x.covered || []).forEach(id => covered.add(id)));
  const rows = (j.payments || []).map(x => ({ kind: 'rcpt', day: String(x.sentOn || x.at || '').slice(0, 10), name: x.name || x.finderId, fid: x.finderId, amount: x.amount, status: x.status, p: x }));
  j.finders.forEach(f => { const g = {};
    f.items.filter(x => x.paidAt && !covered.has(x.findId)).forEach(x => { const d = String(x.paidAt).slice(0, 10), k = d; (g[k] = g[k] || { day: d, amount: 0, ids: [] }); g[k].amount = Math.round((g[k].amount + x.amount) * 100) / 100; g[k].ids.push({ id: x.findId, amount: x.amount }); });
    Object.keys(g).forEach(k => rows.push({ kind: 'none', day: g[k].day, name: f.name || f.finderId, fid: f.finderId, amount: g[k].amount, status: 'No receipt', ids: g[k].ids })); });
  // The build-up before a payout: every negotiation pay and every finder fee, one row each, on the day it was earned.
  j.finders.forEach(f => {
    (f.neg && f.neg.items || []).forEach(x => { const d = String(x.date || '').slice(0, 10); if (d && x.amount > 0) rows.push({ kind: 'earn', day: d, name: f.name || f.finderId, fid: f.finderId, amount: x.amount, status: 'Earned', nego: true, sub: 'Negotiation pay \u00B7 ' + x.title, paid: !!x.paidAt, paidAt: x.paidAt, lead: x.findId }); });
    f.items.forEach(x => { const d = String(x.date || '').slice(0, 10); if (d && x.amount > 0) rows.push({ kind: 'earn', day: d, name: f.name || f.finderId, fid: f.finderId, amount: x.amount, status: 'Earned', sub: 'Finder fee \u00B7 ' + (x.bought === false ? 'accepted' : 'bought') + ' \u00B7 ' + x.title, paid: !!x.paidAt, paidAt: x.paidAt, lead: x.findId }); });
  });
  rows.sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
  // Pay that is earned but not sent yet: shown on top in grey, so a lead that went In negotiation or a device you bought is visible straight away.
  const pend = [];
  j.finders.forEach(f => {
    const t = f.totals || { owing: 0 }, un = f.items.filter(x => !x.paidAt), nz = f.neg || { owing: 0, count: 0, owingIds: [] }, nn = (nz.owingIds || []).length || nz.count || 0;
    if (t.owing > 0 && un.length) pend.push({ kind: 'pend', day: '', name: f.name || f.finderId, fid: f.finderId, amount: t.owing, status: 'Pending', sub: un.length + ' lead' + (un.length === 1 ? '' : 's') + (un.some(x => x.bought !== false) ? ' \u00B7 you bought ' + un.filter(x => x.bought !== false).length : '') + ' \u00B7 finder fee', leads: un.map(x => [x.title, x.amount]) });
    if (nz.owing > 0) pend.push({ kind: 'pend', day: '', name: f.name || f.finderId, fid: f.finderId, amount: nz.owing, status: 'Pending', nego: true, sub: nn + ' lead' + (nn === 1 ? '' : 's') + ' In negotiation \u00B7 negotiation pay', leads: (nz.items || []).filter(x => !x.paidAt && x.amount > 0).map(x => [x.title, x.amount]) });
  });
  pend.sort((a, b) => b.amount - a.amount);
  const all = pend.concat(rows);
  const F = { q: 'All', who: '', span: 'All time' }, wrap = h('div', { class: 'card ph-card' }), list = h('div'), pop = h('div', { class: 'ph-filters ph-pop' }), actv = h('div', { class: 'ph-chips ph-active' });
  pop.style.display = 'none';
  let lim = 150;
  const QUICK = ['All', 'Pending', 'Earned', 'Awaiting', 'Confirmed', 'Disputed', 'No reply', 'Logged', 'No receipt'], SPAN = ['All time', 'This month', 'Last 30 days'];
  const chip = (label, on, fn) => h('button', { type: 'button', class: 'ph-chip' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: fn }, label);
  const nowD = new Date(), mo = nowD.toISOString().slice(0, 7), cut = new Date(nowD.getTime() - 30 * 864e5).toISOString().slice(0, 10), tdy = today(), yst = new Date(nowD.getTime() - 864e5).toISOString().slice(0, 10);
  const dayLabel = d => d === tdy ? 'Today' : d === yst ? 'Yesterday' : (d ? fmt(d) : 'Undated');
  const count = () => (F.q !== 'All' ? 1 : 0) + (F.who ? 1 : 0) + (F.span !== 'All time' ? 1 : 0);
  // In the plain view an unpaid amount is already in the grey "Pending payouts" rows, so its "Earned, owed" row is left out there.
  const twice = r => F.q === 'All' && F.span === 'All time' && r.kind === 'earn' && !r.paid && pend.some(p => p.fid === r.fid && !p.nego === !r.nego);
  const pass = r => !twice(r) && (F.q === 'All' || r.status === F.q) && (!F.who || r.fid === F.who) && (F.span === 'All time' || (r.kind !== 'pend' && (F.span === 'This month' ? r.day.slice(0, 7) === mo : r.day >= cut)));
  const fb = h('button', { type: 'button', class: 'btn ph-fbtn', 'aria-expanded': 'false', 'aria-haspopup': 'true', onclick: () => { const show = pop.style.display === 'none'; pop.style.display = show ? '' : 'none'; fb.setAttribute('aria-expanded', String(show)); } });
  function paint() {
    const n = count(), shown = all.filter(pass);
    fb.textContent = ''; put(fb, 'Filters \u25BE', n ? h('span', { class: 'ph-badge' }, String(n)) : null);
    actv.textContent = ''; actv.style.display = n ? '' : 'none';
    if (F.q !== 'All') actv.append(h('button', { type: 'button', class: 'ph-chip on', 'aria-label': 'Remove status filter ' + F.q, onclick: () => { F.q = 'All'; paint(); } }, F.q + ' \u2715'));
    if (F.who) actv.append(h('button', { type: 'button', class: 'ph-chip on', 'aria-label': 'Remove scout filter', onclick: () => { F.who = ''; paint(); } }, (byId[F.who] ? (byId[F.who].name || F.who) : F.who) + ' \u2715'));
    if (F.span !== 'All time') actv.append(h('button', { type: 'button', class: 'ph-chip on', 'aria-label': 'Remove timeframe filter ' + F.span, onclick: () => { F.span = 'All time'; paint(); } }, F.span + ' \u2715'));
    pop.textContent = '';
    pop.append(h('div', { class: 'mute' }, 'Status'), h('div', { class: 'ph-chips' }, QUICK.map(q => chip(q, F.q === q, () => { F.q = q; paint(); }))),
      h('div', { class: 'mute' }, 'Timeframe'), h('div', { class: 'ph-chips' }, SPAN.map(t => chip(t, F.span === t, () => { F.span = t; paint(); }))),
      h('div', { class: 'mute' }, 'Scout'), h('div', { class: 'ph-chips' }, [chip('Everyone', !F.who, () => { F.who = ''; paint(); })].concat(j.finders.map(f => chip(f.name || f.finderId, F.who === f.finderId, () => { F.who = f.finderId; paint(); })))),
      h('div', { class: 'row between' }, h('button', { type: 'button', class: 'btn', onclick: () => { F.q = 'All'; F.who = ''; F.span = 'All time'; paint(); } }, 'Clear all'), h('button', { type: 'button', class: 'btn pri', onclick: () => { pop.style.display = 'none'; fb.setAttribute('aria-expanded', 'false'); } }, 'Show ' + shown.length + ' payment' + (shown.length === 1 ? '' : 's'))));
    list.textContent = '';
    if (!shown.length) list.append(h('p', { class: 'mute' }, all.length ? 'Nothing matches these filters.' : 'No payments yet.'));
    let last = null;
    shown.slice(0, lim).forEach(r => {
      const pd = r.kind === 'pend', gk = pd ? 'pending' : r.day;
      if (gk !== last) { last = gk; list.append(h('div', { class: 'ph-day' }, pd ? 'Pending payouts (not paid yet)' : dayLabel(r.day))); }
      const flag = r.kind === 'earn' ? h('span', { class: 'pay-chip ' + (r.paid ? 'Logged' : 'Pending') }, r.paid ? 'Earned \u00B7 paid out' : 'Earned \u00B7 owed') : pd ? h('span', { class: 'pay-chip Pending' }, 'Pending') : r.kind === 'none' ? h('span', { class: 'pay-chip ph-noreceipt' }, '\u26A0 No receipt') : chipOf(r.status);
      const sub = pd || r.kind === 'earn' ? r.sub : r.kind === 'none' ? r.ids.length + ' lead' + (r.ids.length === 1 ? '' : 's') + ' paid before receipts' : 'Interac e-Transfer' + (r.p.ref ? ' \u00B7 ' + r.p.ref : '');
      const more = h('div', { class: 'ph-more' }); more.style.display = 'none';
      const open = () => { const show = more.style.display === 'none'; more.style.display = show ? '' : 'none'; row.setAttribute('aria-expanded', String(show)); };
      if (pd) { put(more, h('p', { class: 'mute' }, 'Earned but not sent yet. It moves to Paid once you pay the scout.'), ...r.leads.map(l => h('div', { class: 'led-row mute' }, h('span', null, l[0]), h('span', null, cad(l[1])))), openScout && byId[r.fid] ? h('button', { type: 'button', class: 'btn ok', onclick: () => openScout(byId[r.fid]) }, 'Open ' + r.name + ' to pay') : null); }
      else if (r.kind === 'earn') put(more, h('p', { class: 'mute' }, 'Added to ' + r.name + "'s balance on " + dayLabel(r.day).toLowerCase() + '. ' + (r.paid ? 'Paid out ' + fmt(r.paidAt) + '.' : 'Not paid out yet.')), openScout && byId[r.fid] ? h('button', { type: 'button', class: 'btn', onclick: () => openScout(byId[r.fid]) }, 'Open ' + r.name) : null);
      else if (r.kind === 'none') more.append(h('p', { class: 'mute' }, 'Paid ' + dayLabel(r.day).toLowerCase() + ', but no screenshot or record code is attached. Add the sent screenshot to keep proof.'), h('button', { type: 'button', class: 'btn pri', onclick: () => logEarlierPop(j.finders, { finderId: r.fid, amount: r.amount, sentOn: r.day, finds: r.ids }) }, 'Add screenshot'));
      else more.append(h('button', { type: 'button', class: 'btn', onclick: () => openReceipt(r.p.id, true, byId[r.fid]) }, 'Open receipt'));
      const gl = r.kind === 'earn' ? '+' : pd ? '\u25F7' : r.kind === 'none' ? '!' : '\u2197', parts = String(sub).split(' \u00B7 ');
      const row = h('div', { class: 'ph-row' + (pd ? ' ph-pend' : ''), role: 'button', tabindex: '0', 'aria-expanded': 'false', onclick: open, onkeydown: e => { if (e.key === 'Enter') open(); } },
        h('span', { class: 'ph-ic', 'aria-hidden': 'true' }, gl), h('span', { class: 'ph-mid' }, h('b', null, String(r.name).toUpperCase()), h('div', { class: 'ph-sub' }, h('span', { class: 'ph-sa' }, parts[0]), parts.length > 1 ? ' ' + parts.slice(1).join(' \u00B7 ') : '')),
        flag, h('b', { class: 'ph-amt' + (pd ? ' gray' : r.kind === 'earn' ? ' bad' : ' ok') }, pd ? cad(r.amount) : r.kind === 'earn' ? '+ ' + cad(r.amount) : '\u2013 ' + cad(r.amount)), h('span', { class: 'ph-chev', 'aria-hidden': 'true' }, '\u2304'),
        h('div', { class: 'ph-det' }, [['Scout', String(r.name)], ['Date', pd ? 'Not paid yet' : dayLabel(r.day)], ['Type', pd ? 'Pending' : r.kind === 'earn' ? 'Earned (+)' : 'Payment (\u2013)'], ['Status', pd ? 'Pending' : r.kind === 'earn' ? (r.paid ? 'Earned \u00B7 paid out' : 'Earned \u00B7 owed') : r.kind === 'none' ? 'No receipt' : String(r.status || '')], ['Item', String(sub)]].map(x => h('div', { class: x[0] === 'Item' ? 'ph-di' : '' }, h('small', null, x[0]), String(x[1])))));
      list.append(row, more);
    });
    if (shown.length > lim) list.append(h('button', { type: 'button', class: 'btn', onclick: () => { lim += 150; paint(); } }, 'Show more (' + (shown.length - lim) + ' left)'));
  }
  const vwBtns = [['compact', 'Compact'], ['comfortable', 'Comfortable'], ['details', 'Details']].map(v => h('button', { type: 'button', class: 'ph-vb', onclick: () => { PAYUI.vw = v[0]; try { localStorage.setItem('fp_payvw', v[0]); } catch (e) { } setVw(); } }, v[1]));
  const setVw = () => { list.className = 'ph-list v-' + PAYUI.vw; vwBtns.forEach((b, i) => { const on = ['compact', 'comfortable', 'details'][i] === PAYUI.vw; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); };
  wrap.append(h('div', { class: 'row between ph-headrow' }, h('h3', { class: 'grow' }, 'Payment history'), h('div', { class: 'ph-vw', role: 'group', 'aria-label': 'Row size' }, vwBtns), fb), pop, actv, list);
  setVw();
  paint();
  return wrap;
}
// The list of receipts. Scouts see their own; the admin sees everyone's (with names).
function paymentsCard(list, admin, finders) {
  list = list || [];
  if (!list.length && !admin) return null;
  const byId = {}; (finders || []).forEach(f => { byId[f.finderId] = f; });
  const open = list.filter(x => x.status === 'Disputed').length;
  const c = h('div', { class: 'card' }, h('div', { class: 'row between' }, h('h3', { class: 'grow' }, 'Payments'), admin && open ? h('span', { class: 'pay-chip Disputed' }, open + ' disputed') : null));
  list.slice(0, 40).forEach(x => c.append(h('div', { class: 'pay-row', role: 'button', tabindex: '0', onclick: () => openReceipt(x.id, admin, byId[x.finderId]), onkeydown: e => { if (e.key === 'Enter') openReceipt(x.id, admin, byId[x.finderId]); } },
    h('span', null, h('b', null, cad(x.amount)), h('div', { class: 'mute' }, (admin && x.name ? x.name + ' · ' : '') + (x.sentOn || fmt(x.at)) + (x.ref ? ' · ' + x.ref : ''))),
    h('span', { style: 'text-align:right' }, chipOf(x.status), admin && (x.flags || []).some(g => g.l === 'amber' || g.l === 'red') ? h('div', { class: 'mute' }, 'check flags') : null))));
  if (admin) c.append(h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { type: 'button', class: 'btn', onclick: () => logEarlierPop(finders || []) }, 'Add an earlier payment'), h('button', { type: 'button', class: 'btn', onclick: async ev => {
    const b = ev.currentTarget; b.disabled = true; let x; try { x = await api('admin_pay_verify'); } catch (e) { x = null; } b.disabled = false;
    toastNote(!x || !x.ok ? 'Could not check.' : x.bad.length ? 'These receipts do not match their record code: ' + x.bad.join(', ') : 'All ' + x.checked + ' records match.');
  } }, 'Verify records')));
  return c;
}
// The admin hears about a confirmation or a dispute once.
let PAY_EVENT_POP = null;
async function checkPayEvents() {
  const tok = S.token;
  let j; try { j = await api('admin_payouts'); } catch (e) { return; }
  if (!j || !j.ok || !j.payments || S.token !== tok || S.role !== 'admin' || S.asFinder || (PAY_EVENT_POP && PAY_EVENT_POP.back.isConnected)) return;
  const a = ROOT.activeElement; if (FS || (a && /^(TEXTAREA|INPUT|SELECT)$/.test(a.tagName) && a.type !== 'checkbox')) return;
  const key = p => 'p|' + p.id + '|' + p.status, seen = paySeen(), fresh = j.payments.filter(p => (p.status === 'Confirmed' || p.status === 'Disputed') && seen.indexOf(key(p)) < 0);
  if (!fresh.length) return;
  const mark = () => { try { localStorage.setItem(PAY_SEEN, JSON.stringify(paySeen().concat(fresh.map(key)).slice(-200))); } catch (e) { } };
  const fm = {}; j.finders.forEach(f => { fm[f.finderId] = f; });
  PAY_EVENT_POP = popUp(fresh.length === 1 ? (fresh[0].status === 'Disputed' ? 'Payment disputed' : 'Payment confirmed') : fresh.length + ' payment updates',
    h('div', { class: 'pop-list' }, fresh.map(p => h('div', { class: 'pop-item' }, h('div', { class: 'led-row' }, h('b', null, p.name || p.finderId), chipOf(p.status)), h('div', { class: 'mute' }, cad(p.amount) + (p.reason ? ' · ' + p.reason : '')), h('button', { type: 'button', class: 'btn', onclick: () => { mark(); PAY_EVENT_POP.close(); openReceipt(p.id, true, fm[p.finderId]); } }, 'Open receipt')))),
    h('button', { type: 'button', class: 'btn', onclick: () => { mark(); PAY_EVENT_POP.close(); } }, 'Later'));
  const watch = new MutationObserver(() => { if (!PAY_EVENT_POP.back.isConnected) { mark(); watch.disconnect(); } }); watch.observe(ROOT, { childList: true });
}
/* ---------- helping you send the e-Transfer: one tap copies one thing for your bank ---------- */
async function copyNow(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) { }
  try { const t = h('textarea', { 'aria-hidden': 'true', tabindex: '-1', style: 'position:fixed;left:-9999px;opacity:0' }); t.value = text; ROOT.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return !!ok; } catch (e) { return false; }
}
// "get" runs at the moment you tap, so an amount you are still typing is always the current one.
function copyBtn(label, get) {
  const b = h('button', { type: 'button', class: 'btn', onclick: async () => {
    const v = get(); if (!v) return;
    const ok = await copyNow(String(v)); b.textContent = ok ? 'Copied' : 'Could not copy';
    setTimeout(() => { b.textContent = label; }, 1500);
  } }, label);
  return b;
}
// Name, email, amount (a plain number, which is what a bank's e-Transfer screen accepts) and a short message.
function copyBar(f, getAmount) {
  const email = (f.request && f.request.email) || f.email || '';
  return h('div', { class: 'copy-bar', role: 'group', 'aria-label': 'Copy details for your e-Transfer' },
    copyBtn('Copy name', () => f.name),
    email ? copyBtn('Copy email', () => email) : h('button', { type: 'button', class: 'btn', disabled: 'disabled' }, 'No email yet'),
    copyBtn('Copy amount', () => { const a = Math.round((+getAmount() || 0) * 100); return a > 0 ? (a / 100).toFixed(2) : ''; }),
    copyBtn('Copy message', () => 'Finder payout ' + today()));
}
// Dollars sent so far on a lead you only part paid ("" or 0 means none).
const partOf = v => { const n = parseFloat(v); return n > 0 ? n : 0; };
const partText = (sent, full) => 'part paid: ' + cad(partOf(sent)) + ' sent, ' + cad(Math.round(((+full || 0) - partOf(sent)) * 100) / 100) + ' owed';
// Pay part of what a finder is owed. The money goes to their oldest owed pieces first; the one it runs out on is left part paid. The screen shows exactly that before you confirm.
function payPartPopUp(f, owing, ex, opt) {
  opt = opt || {};
  const queue = f.queue || [], owedC = Math.round(owing * 100), req = f.request, scoutEmail = String((req && req.email) || f.email || '').toLowerCase();
  const payId = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);       // the same payment sent twice is recorded once
  const amt = h('input', { id: 'ppamt', inputmode: 'decimal', maxlength: '10', autocomplete: 'off', 'aria-label': 'Amount to send now', value: opt.fixed ? (opt.fixed / 100).toFixed(2) : req && Math.round(req.amount * 100) < owedC ? req.amount.toFixed(2) : '' });
  if (opt.fixed) amt.readOnly = true;
  const ref = h('input', { id: 'ppref', maxlength: '60', placeholder: 'e-Transfer reference (optional)', 'aria-label': 'e-Transfer reference (optional)' });
  const when = h('input', { id: 'ppdate', type: 'date', max: today() });
  const sum = h('div', { 'aria-live': 'polite' }), out = h('div', { 'aria-live': 'polite' });
  const cents = () => { const t = String(amt.value).replace(/[$,\s]/g, ''); return /^\d+(\.\d{1,2})?$/.test(t) ? Math.round(parseFloat(t) * 100) : 0; };
  const cmp = h('div', { 'aria-live': 'polite' });
  const pk = proofPicker('Screenshot of your sent screen (optional)', () => { check(); go.disabled = !cents() || cents() > owedC || pk.state.busy; });
  // Your screenshot against what you are recording, and against the scout's email. A warning never blocks you.
  const check = () => {
    cmp.textContent = ''; const r = pk.state.read, c = cents(); if (!pk.state.proof || pk.state.busy || !r) return;
    if (!r.ok) { cmp.append(h('div', { class: 'pay-flag grey' }, 'Could not read the screenshot. You can still record the payment.')); return; }
    const bad = [];
    if (r.amount !== null && Math.round(r.amount * 100) !== c) bad.push('Your screenshot says ' + cad(r.amount) + ' but you are recording ' + cad(c / 100) + '.');
    if (r.email && scoutEmail && r.email !== scoutEmail) bad.push('The email on your screenshot (' + r.email + ') is not the scout\'s (' + scoutEmail + ').');
    if (bad.length) bad.forEach(t => cmp.append(h('div', { class: 'pay-flag amber' }, t))); else cmp.append(h('div', { class: 'pay-flag green' }, 'Amount' + (r.email && scoutEmail ? ' and email' : '') + ' match.' + (r.auto ? ' Autodeposit was on.' : '')));
  };
  let armed = false, timer = null, pop = null;
  const disarm = () => { armed = false; clearTimeout(timer); go.textContent = 'Mark sent'; };
  const go = h('button', { type: 'button', class: 'btn ok', disabled: 'disabled', onclick: async () => {
    const c = cents(); if (!c || c > owedC || pk.state.busy) return;
    if (!armed) { armed = true; go.textContent = 'Tap again: mark ' + cad(c / 100) + ' sent'; timer = setTimeout(disarm, 5000); return; }
    disarm(); go.disabled = true; cancel.disabled = true; pop.back.busy = true; out.textContent = '';
    let x; try { x = await api('admin_record_payment', Object.assign({ finderId: f.finderId, amount: (c / 100).toFixed(2), owing: (owedC / 100).toFixed(2), ref: ref.value, sentOn: when.value, payId: payId, replaces: opt.replaces || '' }, proofBody(pk.state))); } catch (e) { x = null; }
    pop.back.busy = false; cancel.disabled = false;
    if (!x || !x.ok) {
      go.disabled = false;
      out.append(msg('err', x ? (x.message || 'Could not record it.') : 'Could not confirm that it went through. Tap again to retry: the same payment is never recorded twice.'));
      if (x && x.error === 'changed') { go.disabled = true; render(); }
      return;
    }
    done(x);
  } }, 'Mark sent');
  const cancel = h('button', { type: 'button', class: 'btn', onclick: () => pop.close() }, 'Cancel');
  const done = x => {
    pop.box.textContent = ''; pop.box.setAttribute('aria-label', 'Marked sent');
    const fin = h('button', { type: 'button', class: 'btn pri', onclick: () => { pop.close(); render(); } }, 'Done');
    pop.box.append(...[h('h3', null, x.already ? 'Already recorded' : 'Marked ' + cad(x.paid) + ' sent'),
      h('p', { class: 'mute' }, x.already ? 'This payment was already saved, so nothing was added twice.' : nm(f.name, f.username) + ' is now owed ' + cad(x.owing) + '.'),
      x.covered && x.covered.length ? h('div', { class: 'part-list' }, x.covered.map(v => h('div', null, h('span', null, v.title + (v.kind === 'neg' ? ' (negotiation pay)' : '')), h('span', { class: v.done ? 'part-ok' : 'part-part' }, v.done ? cad(v.paid) + ' paid' : cad(v.paid) + ' sent, ' + cad(v.left) + ' owed')))) : null,
      x.expensed > 0 ? h('div', { class: 'mute' }, cad(x.expensed) + ' added to Expenses.') : null,
      x.expenseNote ? msg('warn', x.expenseNote) : null,
      x.receiptError ? msg('warn', x.receiptError) : x.paymentId ? h('div', { class: 'mute' }, 'Receipt ' + x.paymentId + ' saved. The scout was asked to confirm it.') : null,
      (x.flags || []).filter(g => g.l === 'amber').map(g => h('div', { class: 'pay-flag amber' }, g.t)),
      x.request ? h('div', { class: 'mute' }, 'Their request stays open: ' + cad(x.request.amount) + ' of ' + cad(x.request.requested || x.request.amount) + ' still to send.') : null,
      fin].filter(Boolean));
    fin.focus();
  };
  const draw = () => {
    disarm(); sum.textContent = ''; go.disabled = true;
    const c = cents();
    if (!String(amt.value).trim()) return;
    if (!c) { sum.append(msg('warn', 'Enter the amount as a number, like 40 or 40.50.')); return; }
    if (c > owedC) { sum.append(msg('warn', 'They are owed ' + cad(owing) + ', so you cannot send more than that.')); return; }
    go.disabled = false;
    // The same walk the sheet does: oldest first, the last piece may be left part paid.
    let left = c, added = 0, inCost = 0;
    const rowsEl = [];
    queue.forEach(p => {
      if (left <= 0) return;
      const due = Math.round(p.due * 100), full = Math.round(p.full * 100), before = Math.round(p.part * 100), give = Math.min(left, due), fin = give >= due;
      left -= give;
      if (p.exp === 'new') added += fin ? full : give; else if (p.exp === 'topup') added += give;
      if (p.kind === 'fee' && p.bought) inCost += give;
      rowsEl.push(h('div', null, h('span', null, p.title + (p.kind === 'neg' ? ' (negotiation pay)' : '')),
        h('span', { class: fin ? 'part-ok' : 'part-part' }, fin ? cad(give / 100) + (before > 0 ? ' finishes it' : ' paid in full') : cad((before + give) / 100) + ' of ' + cad(full / 100) + ' (part paid)')));
    });
    sum.append(h('div', { class: 'led-rows' }, h('div', { class: 'led-row' }, h('span', { class: 'mute' }, 'Paid now'), h('b', null, cad(c / 100))),
      h('div', { class: 'led-row' }, h('span', { class: 'mute' }, 'Still owed after'), h('b', { style: 'color:var(--p-ok)' }, cad((owedC - c) / 100)))),
      h('div', { class: 'mute', style: 'margin-top:8px' }, 'Covers the oldest first:'), h('div', { class: 'part-list' }, rowsEl),
      ex && ex.ready ? h('div', { class: 'mute', style: 'margin-top:8px' }, (added > 0 ? 'Adds ' + cad(added / 100) + ' to Expenses.' : 'Adds nothing new to Expenses.') + (inCost > 0 ? ' ' + cad(inCost / 100) + ' is finder fees on devices you bought (in their cost).' : '')) : null,
      req ? h('div', { class: 'mute' }, Math.round(req.amount * 100) - c > 0 ? 'Their request stays open: ' + cad((Math.round(req.amount * 100) - c) / 100) + ' of ' + cad(req.requested || req.amount) + ' still to send.' : 'This covers what they asked for.') : null);
  };
  amt.addEventListener('input', draw);
  const chips = h('div', { class: 'chips' });
  const chip = (label, v) => h('button', { type: 'button', class: 'btn', onclick: () => { amt.value = (v / 100).toFixed(2); draw(); amt.focus(); } }, label);
  if (req && Math.round(req.amount * 100) < owedC) chips.append(chip('Requested ' + cad(req.amount), Math.round(req.amount * 100)));
  const half = Math.floor(owedC / 2); if (half > 0 && half < owedC) chips.append(chip('Half ' + cad(half / 100), half));
  chips.append(chip('All ' + cad(owing), owedC));
  pop = popUp(opt.fixed ? (opt.replaces ? 'Resend the payment' : 'Record payment') : 'Pay part of the balance', h('p', { class: 'mute' }, nm(f.name, f.username) + ' is owed ' + cad(owing) + (req ? '. They asked for ' + cad(req.requested || req.amount) + '.' : '.')),
    h('label', { for: 'ppamt' }, 'Amount to send now'), h('div', { class: 'amt-box' }, h('span', null, '$'), amt), opt.fixed ? '' : chips,
    copyBar(f, () => cents() / 100), sum,
    h('label', null, 'Screenshot of your sent screen (optional)'), pk.el, cmp,
    h('label', { for: 'ppref' }, 'e-Transfer reference (optional)'), ref, h('label', { for: 'ppdate' }, 'Date sent (optional)'), when, out, go, cancel);
  draw();
}
// Money you sent a finder outside the normal pay. It goes into Expenses and their history only; what they are owed does not change.
function extraPopUp(f) {
  const amt = h('input', { id: 'xamt', inputmode: 'decimal', maxlength: '10' }), why = h('input', { id: 'xwhy', maxlength: '120', placeholder: 'Gas money, holiday bonus...' });
  const when = h('input', { id: 'xdate', type: 'date', max: today() }), out = h('div', { 'aria-live': 'polite' });
  const sendId = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);       // the same form sent twice is added once
  let pop = null;
  const go = h('button', { type: 'button', class: 'btn ok', onclick: async () => {
    go.disabled = true; out.textContent = '';
    const x = await api('admin_scout_extra', { finderId: f.finderId, amount: amt.value, note: why.value, sentOn: when.value, sendId: sendId });
    if (x.ok) { pop.close(); render(); return; }
    go.disabled = false; out.append(msg('err', x.message || 'Could not add it.'));
  } }, 'Add to Expenses');
  pop = popUp('Bonus or extra for ' + nm(f.name, f.username), h('p', { class: 'mute' }, 'Send the money yourself; this records it in your Expenses.'),
    h('label', { for: 'xamt' }, 'Amount ($)'), amt, h('label', { for: 'xwhy' }, 'What it was for'), why, h('label', { for: 'xdate' }, 'Date sent (optional)'), when, out, go,
    h('button', { type: 'button', class: 'btn', onclick: () => pop.close() }, 'Cancel'));
}
/* ---------- schedule screen: helpers that never touch the page (the tests load these straight from this file) ---------- */
const SC_DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], SC_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SC_DOWI = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 }, SC_MONI = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
const SC_NIGHT_START = 420, SC_NIGHT_END = 1290;          // 7:00 AM and 9:30 PM: nothing outside these is offered unless night meetups are on
const scMin = s => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(s == null ? '' : s).trim()); return m ? +m[1] * 60 + +m[2] : null; };
const scHm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const scT12 = m => { const hh = Math.floor(m / 60) % 24, mm = m % 60; return (hh % 12 || 12) + ':' + String(mm).padStart(2, '0') + ' ' + (hh >= 12 ? 'PM' : 'AM'); };
const scYmd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const scDate = ymd => new Date(ymd + 'T12:00:00');
const scAdd = (ymd, n) => { const d = scDate(ymd); d.setDate(d.getDate() + n); return scYmd(d); };
const scDayLab = ymd => { const d = scDate(ymd); return SC_DOW[d.getDay()] + ', ' + SC_MON[d.getMonth()] + ' ' + d.getDate(); };
function scHours(set) {
  let s = scMin(set.day_start), e = scMin(set.day_end);
  if (s === null) s = SC_NIGHT_START; if (e === null) e = SC_NIGHT_END;
  if (set.night_meetups !== 'yes') { s = Math.max(s, SC_NIGHT_START); e = Math.min(e, SC_NIGHT_END); }
  return [s, e];
}
// Busy stretches on one date from the rules (weekly rules minus their free windows, plus blocked dates).
function scBusy(date, rules) {
  const dw = scDate(date).getDay(), out = [];
  rules.forEach(r => {
    if (r.kind === 'weekly') {
      if (String(r.days).split(',').map(Number).indexOf(dw) < 0) return;
      const s = scMin(r.start), e = scMin(r.end); if (s === null || e === null) return;
      let cur = s;
      String(r.open || '').split(';').map(w => w.trim().split('-').map(scMin)).filter(w => w.length === 2 && w[0] !== null && w[1] !== null).sort((a, b) => a[0] - b[0])
        .forEach(w => { if (w[0] > cur) out.push({ a: cur, b: w[0], label: r.label || '' }); cur = Math.max(cur, w[1]); });
      if (cur < e) out.push({ a: cur, b: e, label: r.label || '' });
    } else if (r.date === date) {
      const s = scMin(r.start), e = scMin(r.end);
      out.push(s === null || e === null ? { a: 0, b: 1440, label: r.label || 'Blocked' } : { a: s, b: e, label: r.label || 'Blocked' });
    }
  });
  return out;
}
// Booked meetups on one date, with the drive there and back around each.
function scBooked(date, meetups, pk) {
  return (meetups || []).filter(m => m.at && m.at.slice(0, 10) === date && m.status !== 'Rejected').map(m => {
    const st = scMin(m.at.slice(11)), tr = parseInt(m.travel, 10) || 30;
    return { st: st, tr: tr, a: st - tr, b: st + pk + tr, far: !!m.far, title: m.title || '' };
  });
}
// The open start times for one date. This is the screen's own estimate with one typical drive time; the server works out the real ones per place.
function scSlots(date, ctx) {
  const set = ctx.set, pk = parseFloat(set.pickup_minutes) || 15, buf = parseFloat(set.buffer_minutes) || 0, notice = parseFloat(set.min_notice_hours) || 0, drive = ctx.drive == null ? 15 : ctx.drive;
  const hrs = scHours(set), busy = scBusy(date, ctx.rules), booked = scBooked(date, ctx.meetups, pk), out = [];
  if (date < ctx.now.date) return out;
  for (let m = hrs[0]; m + pk <= hrs[1]; m += 15) {
    if (date === ctx.now.date && m < ctx.now.min + notice * 60) continue;
    const bs = m - drive, be = m + pk + drive;
    if (bs < 0 || be > 1440) continue;
    if (busy.some(b => bs < b.b && be > b.a)) continue;
    if (booked.some(o => bs < o.b + buf && be + buf > o.a)) continue;
    out.push(m);
  }
  return out;
}
const scHalfCount = list => list.filter(m => m % 30 === 0).length;
function scDayNames(days) {
  const d = String(days).split(',').map(Number).sort(), s = d.join(',');
  return s === '1,2,3,4,5' ? 'Mon to Fri' : s === '0,6' ? 'Weekends' : s === '0,1,2,3,4,5,6' ? 'Every day' : d.map(x => SC_DOW[x]).join(', ');
}
// A rule as one plain sentence (also used for the rows of the Add many review).
function scDescRule(r) {
  const s = scMin(r.start), e = scMin(r.end), lab = r.label ? ' · ' + r.label : '';
  if (r.kind === 'weekly') {
    const free = String(r.open || '').split(';').map(w => w.trim().split('-').map(scMin)).filter(w => w.length === 2 && w[0] !== null && w[1] !== null);
    return scDayNames(r.days) + lab + ' · busy ' + (s === null ? '' : scT12(s)) + ' to ' + (e === null ? '' : scT12(e)) + (free.length ? ', free ' + free.map(w => scT12(w[0]) + ' to ' + scT12(w[1])).join(', ') : '');
  }
  return scDayLab(r.date) + ' · ' + (s === null || e === null ? 'all day' : scT12(s) + ' to ' + scT12(e)) + lab;
}
const scKey = r => r.kind === 'weekly' ? ['w', String(r.days).split(',').map(Number).sort().join(','), scMin(r.start), scMin(r.end), r.open || ''].join('|') : ['b', r.date, scMin(r.start), scMin(r.end)].join('|');
function scTimeOf(h, m, ap) { h = +h; m = +(m || 0); if (ap === 'pm' && h < 12) h += 12; if (ap === 'am' && h === 12) h = 0; return h * 60 + m; }
// One time range or keyword out of free text. Returns { all, start, end, guess, rest } or null.
function scParseTime(text) {
  const s = String(text).toLowerCase();
  const kw = [['all day', null], ['morning', [420, 720]], ['lunch', [660, 720]], ['afternoon', [720, 1020]], ['evening', [1020, 1290]], ['tonight', [1020, 1290]]];
  for (const k of kw) if (s.indexOf(k[0]) >= 0) return { all: k[1] === null, start: k[1] ? k[1][0] : null, end: k[1] ? k[1][1] : null, rest: s.replace(k[0], '') };
  const m = /(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?:-|to)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/.exec(s);
  if (!m) return /\d/.test(s) ? null : { all: true, rest: s };
  let a1 = m[3], a2 = m[6], guess = false;
  if (!a1 && !a2) { if (+m[1] > 12 || +m[4] > 12) { a1 = a2 = '24'; } else { guess = true; const f = x => (x >= 7 && x <= 11) ? 'am' : 'pm'; a1 = f(+m[1]); a2 = f(+m[4]); } }   // 17:00-21:00 is clear; 10-2 is a guess
  else if (!a1) { a1 = a2; if (+m[1] > +m[4] && a2 === 'pm') a1 = 'am'; }
  else if (!a2) a2 = a1;
  const st = scTimeOf(m[1], m[2], a1), en = scTimeOf(m[4], m[5], a2);
  if (en <= st || st > 1439 || en > 1440) return null;
  return { all: false, start: st, end: en, guess: guess, rest: s.replace(m[0], '') };
}
const scCap = s => { s = String(s).replace(/\s+/g, ' ').replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, ''); return s ? s[0].toUpperCase() + s.slice(1) : ''; };
const SC_MAX_LINES = 40, SC_MAX_SPAN = 14;
// Pasted lines -> rows to review. Each row: { text, status: ready | check | skip, why, desc, rules: [bodies for admin_add_rules] }.
// Nothing is saved here. "check" means it was read but a guess was made (no AM/PM), so look at it first.
function scParseLines(text, existing, today) {
  const rows = [], have = (existing || []).map(scKey);
  String(text || '').split('\n').map(x => x.trim()).filter(Boolean).forEach((L, i) => {
    const row = { text: L, status: 'skip', why: '', desc: '', rules: [] };
    rows.push(row);
    if (i >= SC_MAX_LINES) { row.why = 'Only ' + SC_MAX_LINES + ' lines at a time. Add the rest after.'; return; }
    let rules = [], guess = false;
    const ev = /^every\s+(.*)$/i.exec(L);
    if (ev) {
      const toks = ev[1].split(/[\s,]+/).filter(Boolean), days = []; let k = 0;
      for (; k < toks.length; k++) {
        const w = toks[k].toLowerCase();
        if (w === 'and' || w === '&') continue;
        if (w === 'weekdays') { [1, 2, 3, 4, 5].forEach(x => days.push(x)); continue; }
        if (w === 'weekends') { days.push(0, 6); continue; }
        if (w === 'day') { [0, 1, 2, 3, 4, 5, 6].forEach(x => days.push(x)); continue; }
        const rg = /^([a-z]{3})[a-z]*-([a-z]{3})[a-z]*$/.exec(w);
        if (rg && SC_DOWI[rg[1]] !== undefined && SC_DOWI[rg[2]] !== undefined) { for (let d = SC_DOWI[rg[1]], n = 0; n < 8; d = (d + 1) % 7, n++) { days.push(d); if (d === SC_DOWI[rg[2]]) break; } continue; }
        if (/^[a-z]+$/.test(w) && SC_DOWI[w.slice(0, 3)] !== undefined) days.push(SC_DOWI[w.slice(0, 3)]); else break;
      }
      let rest = toks.slice(k).join(' '), free = '';
      const fm = /\bfree\b\s*(.*)$/i.exec(rest);
      if (fm) { free = fm[1]; rest = rest.slice(0, fm.index); }
      if (!days.length) { row.why = 'Which days? Try "every Tue 6-9pm".'; return; }
      const tm = scParseTime(rest);
      if (!tm || tm.all) { row.why = 'Add the times, like 6-9pm.'; return; }
      const open = [];
      if (free) for (const part of free.split(/[,;]| and /i)) { if (!part.trim()) continue; const f = scParseTime(part); if (!f || f.all) { row.why = 'Could not read the free time. Try "free 11-12".'; return; } open.push(scHm(f.start) + '-' + scHm(f.end)); }
      guess = !!tm.guess;
      rules = [{ kind: 'weekly', days: Array.from(new Set(days)).sort(), start: scHm(tm.start), end: scHm(tm.end), open: open.join(';'), label: scCap(tm.rest).slice(0, 40) }];
    } else {
      const dm = /^(?:(?:sun|mon|tue|wed|thu|fri|sat)[a-z]*\.?,?\s+)?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:\s*(?:-|to)\s*(?:(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+)?(\d{1,2})(?!\d|:|\s*[ap]m))?/i.exec(L);
      if (!dm) { row.why = 'Start with a date like "Dec 28" or "every Tue".'; return; }
      const t0 = scDate(today), at = (mo, d) => { let c = new Date(t0.getFullYear(), mo, +d, 12); if (c.getMonth() !== mo) return null; if (c < t0 && (t0 - c) / 86400000 > 60) c = new Date(t0.getFullYear() + 1, mo, +d, 12); return c; };
      const m1 = SC_MONI[dm[1].toLowerCase()], from = at(m1, dm[2]); let to = from;
      if (!from) { row.why = 'That date does not exist.'; return; }
      if (dm[4]) { to = at(dm[3] ? SC_MONI[dm[3].toLowerCase()] : m1, dm[4]); if (!to) { row.why = 'That date does not exist.'; return; } if (to < from && !dm[3]) { row.why = 'The end date is before the start.'; return; } if (to < from) to = new Date(to.getFullYear() + 1, to.getMonth(), to.getDate(), 12); }
      if (to < t0 && scYmd(to) < scYmd(t0)) { row.why = 'That date has passed.'; return; }
      if ((to - from) / 86400000 + 1 > SC_MAX_SPAN) { row.why = 'Up to ' + SC_MAX_SPAN + ' days in one line. Split it into two.'; return; }
      const tm = scParseTime(L.slice(dm[0].length));
      if (!tm) { row.why = 'Could not read the time. Try 5pm-9pm or "all day".'; return; }
      guess = !!tm.guess;
      for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) {
        const ymd = scYmd(d); if (ymd < scYmd(t0)) continue;
        rules.push({ kind: 'block', date: ymd, start: tm.all ? '' : scHm(tm.start), end: tm.all ? '' : scHm(tm.end), label: scCap(tm.rest).slice(0, 40) });
      }
      if (!rules.length) { row.why = 'That date has passed.'; return; }
    }
    const fresh = rules.filter(r => { const k = scKey(r); if (have.indexOf(k) >= 0) return false; have.push(k); return true; });
    if (!fresh.length) { row.why = 'Already on your schedule.'; return; }
    row.rules = fresh; row.status = guess ? 'check' : 'ready';
    row.why = guess ? 'No AM or PM, so it was read as shown. Check it.' : '';
    row.desc = fresh.length > 1 ? scDayLab(fresh[0].date) + ' to ' + scDayLab(fresh[fresh.length - 1].date) + ' · ' + (fresh[0].start ? scT12(scMin(fresh[0].start)) + ' to ' + scT12(scMin(fresh[0].end)) : 'all day') + (fresh[0].label ? ' · ' + fresh[0].label : '') : scDescRule(fresh[0]);
  });
  return rows;
}

/* ---------- schedule screen (admin) ---------- */
async function schedule(box) {
  loading(box);
  const first = await api('admin_avail', undefined, true);
  box.textContent = '';
  if (!first.ok) { box.append(msg('err', 'Could not load your schedule. Check your connection and open the Schedule tab again.')); return; }
  let J = first, sel = -1, panel = '', ptab = 'one', saveTimer = 0, saveSeq = 0;
  const today = () => { const d = new Date(); return { date: scYmd(d), min: d.getHours() * 60 + d.getMinutes() }; };
  const ctx = () => ({ rules: J.rules, meetups: J.meetups, set: J.settings, now: today(), drive: 15 });
  const saveNote = h('span', { class: 'mute', role: 'status', 'aria-live': 'polite' }, '');
  const errBox = h('div', { 'aria-live': 'polite' });
  const say = (kind, text) => { errBox.textContent = ''; if (text) errBox.append(msg(kind, text)); };
  async function reload() { const x = await api('admin_avail', undefined, true); if (x.ok) { J = x; drawAll(); } return x; }
  async function addRules(bodies, doneText) {
    const x = bodies.length === 1 ? await api('admin_add_rule', bodies[0]) : await api('admin_add_rules', { rules: bodies });
    if (!x.ok) { say('err', (x.message || 'Could not add it.') + ' Nothing was added. Fix it and try again.'); return null; }
    const ids = x.ids || [x.id]; say('', '');
    await reload();
    toast(doneText, 'Undo', async () => { for (const id of ids) await api('admin_remove_rule', { ruleId: id }); await reload(); });
    return ids;
  }
  // ----- top: title, actions, one-tap blocks
  const top = h('div'), tiles = h('div'), week = h('div', { class: 'card' }), upcoming = h('div'), hours = h('div', { class: 'card' }), rulesCard = h('div', { class: 'card' }), panelBox = h('div');
  const openPanel = p => { panel = panel === p ? '' : p; ptab = p === 'many' ? 'many' : 'one'; drawPanel(); if (panel) { const f = panelBox.querySelector('textarea, button'); if (f) f.focus({ preventScroll: false }); } };
  function drawTop() {
    top.textContent = '';
    top.append(h('div', { class: 'sc-head' }, h('div', null, h('h3', { style: 'margin:0' }, 'Schedule'), h('div', { class: 'mute' }, 'When scouts can book a meetup with you. Changes save as you go. ', saveNote)),
      h('div', { class: 'sc-actions row' }, h('button', { type: 'button', class: 'btn', id: 'sc-many', onclick: () => openPanel('many') }, 'Add many'), h('button', { type: 'button', class: 'btn pri', id: 'sc-block', onclick: () => openPanel('one') }, 'Block time'))),
      h('div', { class: 'row', style: 'margin-top:8px;align-items:center' }, h('span', { class: 'mute' }, 'One-tap blocks'),
        [['Block today', 'today'], ['Block tonight', 'tonight'], ['Block this weekend', 'weekend']].map(([l, k]) => h('button', { type: 'button', class: 'chip', onclick: () => quick(k) }, l))));
  }
  async function quick(k) {
    const t = today(), d = scDate(t.date), mk = (date, s, e, label) => ({ kind: 'block', date: date, start: s, end: e, label: label });
    let bodies = [], text = '';
    if (k === 'today') { bodies = [mk(t.date, '', '', 'Blocked')]; text = 'Blocked all of today.'; }
    else if (k === 'tonight') { bodies = [mk(t.date, scHm(Math.max(1020, Math.min(1245, Math.ceil(t.min / 15) * 15))), '21:30', 'Tonight')]; text = 'Blocked tonight until 9:30 PM.'; }
    else { const toSat = (6 - d.getDay() + 7) % 7, sat = d.getDay() === 0 ? scAdd(t.date, -1) : scAdd(t.date, toSat), sun = scAdd(sat, 1); bodies = [sat, sun].filter(x => x >= t.date).map(x => mk(x, '', '', 'Weekend')); text = 'Blocked this weekend.'; }
    await addRules(bodies, text);
  }
  // ----- stat tiles
  function drawTiles() {
    tiles.textContent = '';
    const c = ctx(), nxt = J.meetups.find(m => m.status !== 'Rejected'), wkEnd = scAdd(c.now.date, 6);
    const booked = J.meetups.filter(m => m.at.slice(0, 10) <= wkEnd), acc = booked.filter(m => m.status === 'Accepted').length;
    const ahead = parseInt(J.settings.lookahead_days, 10) || 14; let open = 0;
    for (let i = 0; i < ahead; i++) open += scHalfCount(scSlots(scAdd(c.now.date, i), c));
    tiles.append(h('div', { class: 'sc-tiles' },
      h('div', { class: 'sc-tile' }, h('small', null, 'Next meetup'), nxt ? h('b', null, (nxt.at.slice(0, 10) === c.now.date ? 'Today' : SC_DOW[scDate(nxt.at.slice(0, 10)).getDay()]) + ' ' + scT12(scMin(nxt.at.slice(11)))) : h('b', null, 'None yet'), h('div', { class: 'mute' }, nxt ? (nxt.place || '') + ' · ' + nxt.title + ' · ' + nxt.who : 'Nothing booked')),
      h('div', { class: 'sc-tile' }, h('small', null, 'Booked this week'), h('b', null, String(booked.length)), h('div', { class: 'mute' }, acc + ' accepted, ' + (booked.length - acc) + ' waiting for you')),
      h('div', { class: 'sc-tile' }, h('small', null, 'Open times for scouts'), h('b', { id: 'sc-open' }, 'About ' + open), h('div', { class: 'mute' }, 'in the next ' + ahead + ' days'))));
  }
  // ----- the week as a timeline
  const T0 = 420, T1 = 1320;
  function drawWeek() {
    const c = ctx(), set = J.settings, pk = parseFloat(set.pickup_minutes) || 15, hrs = scHours(set);
    week.textContent = '';
    week.append(h('h3', null, 'This week'), h('div', { class: 'mute' }, 'Tap a day to see what is open and block it.'));
    const grid = h('div', { class: 'sc-wk', role: 'list' });
    const pct = (a, b) => { a = Math.max(a, T0); b = Math.min(b, T1); return b <= a ? null : 'left:' + ((a - T0) / (T1 - T0) * 100).toFixed(2) + '%;width:' + ((b - a) / (T1 - T0) * 100).toFixed(2) + '%'; };
    for (let i = 0; i < 7; i++) {
      const date = scAdd(c.now.date, i), d = scDate(date), bar = h('div', { class: 'sc-bar', 'data-sel': String(sel === i) });
      const seg = (a, b, cls, label) => { const p = pct(a, b); if (p) bar.append(h('i', { class: cls, style: p }, label || '')); };
      seg(0, hrs[0], 'sc-off'); seg(hrs[1], 1440, 'sc-off');
      if (i === 0) seg(0, c.now.min + (parseFloat(set.min_notice_hours) || 0) * 60, 'sc-off', 'Too soon');
      scBusy(date, J.rules).forEach(b => seg(b.a, b.b, 'sc-hatch', (b.b - b.a) >= 150 ? b.label : ''));
      scBooked(date, J.meetups, pk).forEach(o => { const pad = o.far ? 'sc-far' : 'sc-pad'; seg(o.a, o.st, pad); seg(o.st + pk, o.b, pad); seg(o.st, o.st + pk, 'sc-book'); });
      const n = scHalfCount(scSlots(date, c));
      grid.append(h('button', { type: 'button', class: 'sc-day', 'aria-pressed': String(sel === i), 'aria-label': SC_DOW[d.getDay()] + ' ' + SC_MON[d.getMonth()] + ' ' + d.getDate() + ', about ' + n + ' open times', onclick: () => { sel = sel === i ? -1 : i; drawWeek(); } }, h('b', null, SC_DOW[d.getDay()]), ' ', SC_MON[d.getMonth()] + ' ' + d.getDate()), bar);
    }
    week.append(grid, h('div', { class: 'mute', style: 'margin-top:8px' }, 'Green is open for scouts. Hatched is busy or blocked. Blue is a booked meetup. Red is a far-away drive.'));
    if (sel >= 0) {
      const date = scAdd(c.now.date, sel), n = scHalfCount(scSlots(date, c));
      week.append(h('div', { class: 'sc-selbox' }, h('div', null, h('b', null, scDayLab(date)), h('div', { class: 'mute' }, n ? 'About ' + n + ' open times on this day.' : 'Nothing is open on this day.')),
        h('button', { type: 'button', class: 'btn', onclick: () => { panel = 'one'; ptab = 'one'; oneDay = date; oneAll = true; drawPanel(); panelBox.scrollIntoView({ block: 'nearest' }); } }, 'Block this day')));
    }
  }
  // ----- upcoming meetups
  function drawUpcoming() {
    upcoming.textContent = '';
    const card = h('div', { class: 'card' }, h('h3', null, 'Upcoming meetups'));
    if (!J.meetups.length) card.append(h('p', { class: 'mute' }, 'No meetups booked yet. When a scout books one it shows here, with the drive time and a Far away flag if it is over ' + J.settings.flag_minutes + ' minutes.'));
    J.meetups.forEach(m => card.append(h('div', { class: 'sc-row click', tabindex: '0', role: 'button', onclick: () => { S.openFind = m.findId; render(); }, onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); S.openFind = m.findId; render(); } } },
      h('div', null, h('b', null, fmtMeet(m.at)), h('div', null, m.title + ' - ' + m.who), h('div', { class: 'mute' }, (m.place || '') + (m.travel ? ' · ' + m.travel + ' min drive' : ''))),
      h('div', { class: 'sc-right' }, pill(m.status), m.far ? h('span', { class: 'st Rejected' }, 'Far away') : null))));
    upcoming.append(card);
  }
  // ----- weekly hours and blocked times, as sentences
  function drawHours() {
    hours.textContent = '';
    hours.append(h('h3', null, 'Weekly hours and blocked times'), h('div', { class: 'mute' }, 'Weekends are free unless you block them. Add several at once with Add many.'));
    if (!J.rules.length) hours.append(h('p', { class: 'mute' }, 'Nothing blocked yet. Scouts can book any open time between ' + scT12(scHours(J.settings)[0]) + ' and ' + scT12(scHours(J.settings)[1]) + '. Use Block time for a one-off, or Add many for several.'));
    J.rules.forEach(r => hours.append(h('div', { class: 'sc-row' }, h('div', null, scDescRule(r)),
      holdBtn('Remove', 'bad', async () => { const x = await api('admin_remove_rule', { ruleId: r.id }); if (x.ok) { say('', ''); await reload(); } else say('err', (x.message || 'Could not remove it.') + ' Your schedule is unchanged. Try again.'); }))));
  }
  // ----- the rules (steppers) with autosave, plus the late-night switch
  function save(patch, undo) {
    clearTimeout(saveTimer); saveNote.textContent = 'Saving...'; const my = ++saveSeq;
    saveTimer = setTimeout(async () => {
      const x = await api('admin_set_avail', { settings: patch });
      if (my !== saveSeq) return;
      if (x.ok) { saveNote.textContent = 'Saved'; setTimeout(() => { if (my === saveSeq) saveNote.textContent = ''; }, 2500); say('', ''); }
      else { saveNote.textContent = ''; if (undo) undo(); say('err', (x.message || 'Could not save that.') + ' It was put back to what it was. Try again.'); drawAll(); }
    }, 500);
  }
  function stepper(label, note, key, step, min, max, fmtv) {
    const val = h('b', { 'aria-live': 'polite' }, fmtv(parseFloat(J.settings[key])));
    const go = dir => () => {
      const old = J.settings[key], n = Math.min(max, Math.max(min, parseFloat(old) + dir * step));
      if (n === parseFloat(old)) return;
      J.settings[key] = String(n); val.textContent = fmtv(n); drawTiles(); drawWeek(); drawHoursNote();
      save({ [key]: key === 'day_start' || key === 'day_end' ? scHm(n) : String(n) }, () => { J.settings[key] = old; });
    };
    return h('div', { class: 'sc-row' }, h('div', null, h('div', null, label), note ? h('div', { class: 'mute' }, note) : null),
      h('div', { class: 'sc-step' }, h('button', { type: 'button', class: 'btn', 'aria-label': 'Less ' + label, onclick: go(-1) }, '−'), val, h('button', { type: 'button', class: 'btn', 'aria-label': 'More ' + label, onclick: go(1) }, '+')));
  }
  const rulesNote = h('div', { class: 'mute' });
  function drawHoursNote() {
    const n = $('#sc-open', tiles); const t = n ? n.textContent.replace('About ', '') : '';
    rulesNote.textContent = 'With these rules scouts see about ' + t + ' open times in the next ' + (J.settings.lookahead_days || 14) + ' days.';
  }
  function drawRules() {
    rulesCard.textContent = '';
    const set = J.settings, night = set.night_meetups === 'yes', fm = x => String(Math.round(x));
    rulesCard.append(h('h3', null, 'Meetup rules'), rulesNote);
    const cb = h('input', { type: 'checkbox', class: 'tg', role: 'switch', id: 'sc-night', checked: night, 'aria-label': 'Allow late-night meetups' });
    const nightNote = h('div', { class: 'mute', id: 'sc-night-note' });
    const nt = () => { nightNote.textContent = cb.checked ? 'Scouts can book from ' + scT12(scHours({ day_start: set.day_start, day_end: set.day_end, night_meetups: 'yes' })[0]) + ' to ' + scT12(scHours({ day_start: set.day_start, day_end: set.day_end, night_meetups: 'yes' })[1]) + '. Late nights are riskier.' : 'Scouts never see times from 9:30 PM to 7:00 AM.'; };
    nt();
    cb.addEventListener('change', () => {
      const old = { n: set.night_meetups, s: set.day_start, e: set.day_end };
      if (cb.checked) { set.night_meetups = 'yes'; set.day_start = '06:00'; set.day_end = '22:30'; } else { set.night_meetups = 'no'; set.day_start = '07:00'; set.day_end = '21:30'; }
      drawAll();
      save({ night_meetups: set.night_meetups, day_start: set.day_start, day_end: set.day_end }, () => { set.night_meetups = old.n; set.day_start = old.s; set.day_end = old.e; });
    });
    rulesCard.append(h('label', { class: 'sc-row', style: 'cursor:pointer' }, h('div', null, h('div', null, 'Allow late-night meetups'), nightNote), cb));
    rulesCard.append(stepper('Meetup length', '', 'pickup_minutes', 5, 5, 60, x => fm(x) + ' min'),
      stepper('Buffer between meetups', 'Time you keep free before and after each one', 'buffer_minutes', 5, 0, 120, x => fm(x) + ' min'),
      stepper('Minimum notice', '', 'min_notice_hours', 1, 0, 24, x => fm(x) + (x === 1 ? ' hour' : ' hours')),
      stepper('Book ahead', '', 'lookahead_days', 1, 1, 30, x => fm(x) + ' days'));
    if (night) rulesCard.append(stepper('Earliest meetup', '', 'day_start', 30, 240, 720, x => scT12(x)), stepper('Latest finish', '', 'day_end', 30, 1080, 1410, x => scT12(x)));
    // addresses and the far-away flag stay as text fields, behind Edit
    const addr = h('div', { hidden: true });
    const f = (k, l, max) => { const i = h('input', { id: 'set_' + k, value: J.settings[k], maxlength: String(max || 200) }); return [h('label', { for: 'set_' + k }, l), i, i]; };
    const a1 = f('home_address', 'Home address (where you drive from)'), a2 = f('flag_origin', 'Flag distance is measured from'), a3 = f('flag_minutes', 'Flag meetups farther than (minutes)', 4);
    const asave = h('button', { type: 'button', class: 'btn pri', style: 'margin-top:10px', onclick: async () => {
      const x = await api('admin_set_avail', { settings: { home_address: a1[2].value, flag_origin: a2[2].value, flag_minutes: a3[2].value } });
      if (x.ok) { say('', ''); await reload(); } else say('err', (x.message || 'Could not save.') + ' Check the addresses and the minutes.');
    } }, 'Save addresses');
    addr.append(a1[0], a1[1], a2[0], a2[1], a3[0], a3[1], asave);
    rulesCard.append(h('div', { class: 'sc-row' }, h('div', null, h('div', null, 'Home and far-away flag'), h('div', { class: 'mute' }, J.settings.home_address + ' · flag over ' + J.settings.flag_minutes + ' min')),
      h('button', { type: 'button', class: 'btn', 'aria-expanded': 'false', onclick: e => { addr.hidden = !addr.hidden; e.currentTarget.setAttribute('aria-expanded', String(!addr.hidden)); } }, 'Edit')), addr);
    drawHoursNote();
  }
  // ----- Block time / Add many panel
  let oneDay = '', oneAll = true, oneFrom = 540, oneTo = 1020, oneLabel = '', manyText = '';
  function oneWarn(rule) {
    const c = ctx(), after = Object.assign({}, c, { rules: J.rules.concat([rule]) }), d = rule.date;
    const before = scHalfCount(scSlots(d, c)), now = scHalfCount(scSlots(d, after));
    const hit = scBooked(d, J.meetups, parseFloat(J.settings.pickup_minutes) || 15).filter(o => { const s = scMin(rule.start), e = scMin(rule.end); return s === null || e === null ? true : o.st + (parseFloat(J.settings.pickup_minutes) || 15) > s && o.st < e; });
    return { hidden: Math.max(0, before - now), hit: hit };
  }
  function drawPanel() {
    panelBox.textContent = '';
    if (!panel) return;
    const t = today(), days = Array.from({ length: Math.min(14, parseInt(J.settings.lookahead_days, 10) || 14) }, (_, i) => scAdd(t.date, i));
    if (!oneDay) oneDay = days[0];
    const tabs = h('div', { class: 'seg2', role: 'tablist' }, [['one', 'One time'], ['many', 'Add many']].map(([k, l]) => h('button', { type: 'button', role: 'tab', class: 'chip', 'aria-selected': String(ptab === k), 'aria-pressed': String(ptab === k), onclick: () => { ptab = k; drawPanel(); } }, l)));
    const card = h('div', { class: 'card', id: 'sc-panel' }, h('div', { class: 'sc-head' }, h('h3', { style: 'margin:0' }, 'Block time'), h('button', { type: 'button', class: 'btn', onclick: () => { panel = ''; drawPanel(); } }, 'Close')), tabs);
    if (ptab === 'one') {
      const warn = h('div', { class: 'mute', 'aria-live': 'polite', id: 'sc-warn' }), go = h('button', { type: 'button', class: 'btn pri', id: 'sc-go' });
      const body = () => ({ kind: 'block', date: oneDay, start: oneAll ? '' : scHm(oneFrom), end: oneAll ? '' : scHm(oneTo), label: oneLabel.trim() });
      const upd = () => {
        const w = oneWarn(body()); warn.textContent = '';
        if (w.hit.length) warn.append(h('div', { class: 'msg warn' }, 'This overlaps ' + w.hit.length + ' booked meetup' + (w.hit.length === 1 ? '' : 's') + '. It stays booked; you would need to reschedule it.'));
        warn.append(h('div', null, w.hidden ? 'This hides about ' + w.hidden + ' open times from scouts.' : 'No open times are hidden: that time is already busy.'));
        go.textContent = oneAll ? 'Block ' + scDayLab(oneDay) : 'Block ' + scT12(oneFrom) + ' to ' + scT12(oneTo);
      };
      const pills = h('div', { class: 'sc-pills', role: 'group', 'aria-label': 'Day' }, days.map(d => { const dd = scDate(d); return h('button', { type: 'button', class: 'chip sc-pill', 'aria-pressed': String(oneDay === d), onclick: () => { oneDay = d; drawPanel(); } }, h('small', null, SC_DOW[dd.getDay()]), h('b', null, String(dd.getDate()))); }));
      const all = h('input', { type: 'checkbox', class: 'tg', role: 'switch', checked: oneAll, 'aria-label': 'All day' });
      all.addEventListener('change', () => { oneAll = all.checked; drawPanel(); });
      const ft = (l, get, set) => h('div', { class: 'sc-step', role: 'group', 'aria-label': l }, h('span', { class: 'mute' }, l), h('button', { type: 'button', class: 'btn', 'aria-label': 'Earlier ' + l, onclick: () => { set(get() - 30); drawPanel(); } }, '−'), h('b', null, scT12(get())), h('button', { type: 'button', class: 'btn', 'aria-label': 'Later ' + l, onclick: () => { set(get() + 30); drawPanel(); } }, '+'));
      const lab = h('input', { id: 'sc-label', maxlength: '40', placeholder: 'e.g. Dentist', value: oneLabel, oninput: e => { oneLabel = e.target.value; } });
      card.append(h('div', { class: 'mute', style: 'margin-top:12px' }, 'Day'), pills, h('label', { class: 'sc-row' }, h('div', null, h('div', null, 'All day'), h('div', { class: 'mute' }, oneAll ? 'Turn off to block only part of the day.' : '')), all),
        oneAll ? '' : h('div', { class: 'row' }, ft('From', () => oneFrom, v => { oneFrom = Math.max(300, Math.min(v, oneTo - 30)); }), ft('To', () => oneTo, v => { oneTo = Math.min(1410, Math.max(v, oneFrom + 30)); })),
        h('label', { for: 'sc-label', style: 'margin-top:8px' }, 'Label (optional)'), lab, warn, h('div', { style: 'margin-top:10px' }, go));
      go.addEventListener('click', async () => { go.disabled = true; const ids = await addRules([body()], 'Blocked ' + (oneAll ? scDayLab(oneDay) : scDayLab(oneDay) + ', ' + scT12(oneFrom) + ' to ' + scT12(oneTo)) + '.'); go.disabled = false; if (ids) { panel = ''; oneLabel = ''; drawPanel(); } });
      upd();
    } else {
      const ta = h('textarea', { id: 'sc-many-text', rows: '6', spellcheck: 'false', 'aria-label': 'Busy times to add', placeholder: 'Dec 28 all day family trip\nDec 29 5pm-9pm\nevery Tue 6-9pm gym\nevery Mon-Fri 7am-3pm work free 11-12\nJan 2 morning' }), prev = h('div'), act = h('div', { class: 'row', style: 'margin-top:10px;align-items:center' });
      ta.value = manyText;
      let rows = [];
      const addable = () => rows.filter(r => r.status === 'ready' || r.status === 'check');
      const paintAct = () => {
        act.textContent = '';
        const bodies = [].concat(...addable().map(r => r.rules)), n = bodies.length;
        const b = h('button', { type: 'button', class: 'btn pri', id: 'sc-many-go', 'aria-disabled': String(!n), onclick: async () => {
          if (!n) return;
          if (n > 40) { say('err', 'That is ' + n + ' busy times. Add up to 40 at a time, then paste the rest.'); return; }
          b.disabled = true; const ids = await addRules(bodies, 'Added ' + n + ' busy time' + (n === 1 ? '' : 's') + '.'); b.disabled = false; if (ids) { manyText = ''; panel = ''; drawPanel(); }
        } }, n ? 'Add ' + n + ' busy time' + (n === 1 ? '' : 's') : 'Add busy times');
        if (!n) b.classList.add('faded');
        act.append(b, h('span', { class: 'mute', id: 'sc-many-why' }, n ? '' : 'Write a date and a time on each line to enable this.'));
      };
      const paint = () => {
        manyText = ta.value; rows = scParseLines(ta.value, J.rules, today().date); prev.textContent = '';
        const c = k => rows.filter(r => r.status === k).length;
        if (rows.length) prev.append(h('div', { class: 'mute', style: 'margin-top:8px', 'aria-live': 'polite' }, c('ready') + ' ready, ' + c('check') + ' to check, ' + c('skip') + ' skipped'));
        rows.forEach(r => prev.append(h('div', { class: 'sc-rev' }, h('span', { class: 'sc-badge sc-' + r.status }, r.status === 'ready' ? 'Ready' : r.status === 'check' ? 'Check' : 'Skipped'),
          h('div', null, h('div', null, r.status === 'skip' ? r.text : r.desc), r.why ? h('div', { class: 'mute' }, r.why) : null))));
        paintAct();
      };
      ta.addEventListener('input', paint);
      card.append(h('p', { class: 'mute' }, 'One busy time per line. Paste as many as you like (up to 40 at a time). Check each line below, then press Add. Nothing is saved until you do.'),
        h('label', { for: 'sc-many-text' }, 'Busy times'), ta, prev, act, h('div', { class: 'mute', style: 'margin-top:6px' }, 'Examples: "Dec 29 5pm-9pm", "Dec 28-30 all day", "Jan 3 lunch dentist", "every Tue 6-9pm gym", "every Mon-Fri 7am-3pm work free 11-12".'));
      paint();
    }
    panelBox.append(card);
  }
  function drawAll() { drawTop(); drawTiles(); drawWeek(); drawUpcoming(); drawHours(); drawRules(); if (panel) drawPanel(); }
  const bottom = h('div', { class: 'sc-bottom' }, h('button', { type: 'button', class: 'btn', id: 'sc-many-b', onclick: () => openPanel('many') }, 'Add many'), h('button', { type: 'button', class: 'btn pri', id: 'sc-block-b', onclick: () => openPanel('one') }, 'Block time'));
  box.append(top, errBox, tiles, panelBox, week, upcoming, hours, rulesCard, bottom);
  drawAll();
  // ----- the alerts / expiry / calendar and phone-alert cards (unchanged)
  const al = await api('admin_alerts');
  if (al.ok) {
    const A = al.settings, ae = h('div');
    const em = h('input', { id: 'al_email', type: 'email', value: (A.alert_email || '').trim(), placeholder: 'you@gmail.com (empty = no emails)', maxlength: '120' });
    const pu = h('input', { id: 'al_url', value: (A.portal_url || '').trim(), placeholder: 'https://... (optional, added to the emails)', maxlength: '200' });
    const ex = h('input', { id: 'al_exp', inputmode: 'numeric', value: A.expire_days, maxlength: '3' });
    const rm = h('input', { id: 'al_rem', inputmode: 'numeric', value: A.reminder_hours, maxlength: '3' });
    const cs = h('input', { type: 'checkbox', id: 'al_cal', checked: A.calendar_sync === 'yes' });
    const ph = await api('admin_push'), pushBox = h('div');
    const drawPush = p => { pushBox.textContent = ''; pushBox.append(p.on ? h('div', null, pushSteps(p.topic, 'admin_push_test'), h('button', { class: 'btn bad', type: 'button', onclick: async () => drawPush(await api('admin_push', { enable: false })) }, 'Turn off phone alerts')) : h('button', { class: 'btn', type: 'button', onclick: async () => drawPush(await api('admin_push', { enable: true })) }, 'Turn on phone alerts')); };
    if (ph.ok) drawPush(ph);
    box.append(h('div', { class: 'card' }, h('h3', null, 'Alerts, expiry and calendar'),
      h('div', { class: 'mute' }, 'Emails go to you only. Needs the hourly timer turned on once in Apps Script (installTimer).'),
      h('label', { for: 'al_email' }, 'Email me about new leads and upcoming meetups (optional)'), em,
      h('label', { for: 'al_url' }, 'Portal link to put in the emails (optional)'), pu,
      h('label', { for: 'al_exp' }, 'Reject Pending leads nobody answered after this many days (0 = never)'), ex,
      h('label', { for: 'al_rem' }, 'Email me this many hours before an accepted meetup (0 = never)'), rm,
      h('label', { class: 'opt', style: 'margin-top:12px' }, cs, h('span', null, 'Put accepted meetups on my Google Calendar')),
      h('div', { style: 'margin-top:10px' }, h('button', { class: 'btn pri', onclick: async () => {
        const x = await api('admin_set_alerts', { settings: { alert_email: em.value, portal_url: pu.value, expire_days: ex.value, reminder_hours: rm.value, calendar_sync: cs.checked ? 'yes' : 'no', alerts: em.value.trim() ? 'yes' : 'no' } });
        ae.textContent = ''; ae.append(x.ok ? msg('good', 'Saved.') : msg('err', x.message || 'Could not save.'));
      } }, 'Save')), ae), h('div', { class: 'card' }, h('h3', null, 'Phone alerts for you'), h('div', { class: 'mute' }, 'A short alert on your phone for new leads and upcoming meetups.'), pushBox));
  }
}

async function insights(box) {
  const wrap = h('div', { class: 'card' }, h('h3', null, 'Insights')), body = h('div', null, 'Loading...');
  let days = 30;
  const rng = h('div', { class: 'chips', role: 'group', 'aria-label': 'Time range' }, [['7 days', 7], ['30 days', 30], ['All time', 0]].map(([t, d]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(d === days), onclick: e => { days = d; $$('.chip', rng).forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); load(); } }, t)));
  wrap.append(rng, body); box.append(wrap);
  const bars = (rows, label) => h('div', { class: 'bars' }, rows.map(r => { const mx = Math.max(...rows.map(x => x.n), 1); return h('div', { class: 'br' }, h('span', null, label(r)), h('span', { class: 'tr' }, h('i', { style: 'width:' + Math.round(r.n / mx * 100) + '%' })), h('b', null, String(r.n))); }));
  async function load() {
    body.textContent = 'Loading...';
    const j = await api('admin_insights', { days });
    body.textContent = '';
    if (!j.ok) { body.append(msg('err', 'Could not load.')); return; }
    const f = j.funnel;
    body.append(h('h4', null, 'Funnel'), bars([{ n: f.sent, l: 'Sent' }, { n: f.answered, l: 'Answered' }, { n: f.accepted, l: 'Accepted' }, { n: f.bought, l: 'Bought' }, { n: f.paid, l: 'Paid' }], r => r.l),
      h('div', { class: 'mute' }, j.medianHoursToAnswer === null ? 'No answers yet.' : 'Typical time to your first answer: ' + (j.medianHoursToAnswer < 1 ? 'under an hour' : j.medianHoursToAnswer + ' hours') + '.'));
    if (j.reasons.length) body.append(h('h4', null, 'Why leads are rejected'), bars(j.reasons, r => r.reason));
    const rate = r => r.sent ? Math.round(r.accepted / r.sent * 100) + '%' : '-';
    [['By type', j.byType], ['By site', j.bySite]].forEach(([t, rows]) => { if (rows.length) body.append(h('h4', null, t), h('div', { class: 'mute' }, rows.map(r => r.name + ': ' + r.sent + ' sent, ' + rate(r) + ' accepted, ' + r.bought + ' bought').join(' | '))); });
  }
  load();
}
async function scoreboard(box) {
  loading(box);
  const j = await api('admin_scoreboard');
  box.textContent = '';
  if (!j.ok) { box.append(msg('err', 'Could not load.')); return; }
  await insights(box);
  if (!j.board.length) box.append(h('p', { class: 'mute' }, 'No finders yet.'));
  j.board.forEach((x, i) => box.append(h('div', { class: 'card' }, h('div', { class: 'row', style: 'justify-content:space-between' }, h('span', { class: 'who' }, finderAvatar(x.finderId, x.name), h('b', null, (i + 1) + '. ' + nm(x.name, x.username))), h('span', null, x.bought + ' bought')),
    h('div', { class: 'mute' }, x.sent + ' sent - ' + x.accepted + ' accepted - ' + x.rejected + ' rejected - accept rate ' + x.acceptRate + '% - earned ' + cad(x.earned) + ' - owed ' + cad(x.owing)))));
}
const REQ_STATE = { pending: ['Pending', 'Waiting'], accepted: ['Accepted', 'Accepted'], rejected: ['Rejected', 'Rejected'] };
function labelGuideTab(j) {
  const t = $$('.tab').find(x => /^Price guide/.test(x.textContent)); if (!t) return;
  const n = (j.requests || []).filter(r => r.status === 'pending').length;
  t.textContent = 'Price guide' + (n ? ' (' + n + ')' : '');
}
// The finders' suggested price changes, with Accept and Reject. unsaved() is true while the editor below holds changes a reload would lose.
function priceRequests(j, reload, unsaved) {
  if (!Array.isArray(j.requests)) return null;
  const open = j.requests.filter(r => r.status === 'pending'), done = j.requests.filter(r => r.status !== 'pending');
  if (!open.length && !done.length) return h('div', { class: 'card mute' }, 'No price suggestions from finders yet.');
  const card = r => {
    const it = G.items.find(x => x.n === r.model), out = h('div'), reply = h('input', { maxlength: '200' }), tell = h('input', { type: 'checkbox' });
    const moved = it && r.fromLo !== null && (it.lo !== r.fromLo || it.hi !== r.fromHi);
    let busy = false;
    const decide = async accept => {
      if (busy) return; out.textContent = '';
      if (accept && unsaved()) { out.append(msg('err', 'You have unsaved edits below. Press Save price guide first, then accept.')); return; }
      busy = true;
      const x = await api('admin_price_decide', { requestId: r.id, accept: accept, reply: reply.value, announce: accept && tell.checked });
      busy = false;
      if (!x.ok) { out.append(msg('err', x.message || 'Could not save.')); return; }
      toast(accept ? 'Accepted. ' + r.model + ' is now ' + cadR(r.lo, r.hi) + '.' : 'Rejected.');
      if (!unsaved()) reload(); else { box.replaceChild(h('div', { class: 'mute' }, r.model + ': rejected.'), el); labelGuideTab(x); }
    };
    const el = h('div', { class: 'pgreq' }, h('div', { class: 'row between' }, h('b', { class: 'grow' }, r.model), h('span', null, it ? h('s', { class: 'mute' }, cadR(it.lo, it.hi)) : null, ' ', h('b', null, cadR(r.lo, r.hi)))),
      h('div', { class: 'mute' }, r.who + ', ' + fmt(r.at)), r.reason ? h('div', null, r.reason) : null,
      moved ? h('div', { class: 'mute' }, 'The target changed after this was sent (it was ' + cadR(r.fromLo, r.fromHi) + ').') : null,
      it ? null : h('div', { class: 'mute' }, 'This model is not in the guide any more.'),
      h('label', null, 'Reply to the finder (optional)', reply), h('label', { class: 'opt' }, tell, h('span', null, 'Announce to all finders if accepted (optional)')),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn pri', disabled: !it, onclick: () => decide(true) }, 'Accept'), h('button', { type: 'button', class: 'btn bad', onclick: () => decide(false) }, 'Reject')), out);
    return el;
  };
  const box = h('div', { class: 'card' }, h('h3', { style: 'margin-top:0' }, 'Suggested changes' + (open.length ? ' (' + open.length + ')' : '')), open.length ? open.map(card) : h('div', { class: 'mute' }, 'Nothing waiting.'),
    done.length ? h('details', null, h('summary', null, 'Answered'), done.slice(0, 15).map(r => h('div', { class: 'row between' }, h('span', { class: 'grow' }, r.who + ': ' + r.model + ' ' + cadR(r.lo, r.hi)), h('span', { class: 'st ' + REQ_STATE[r.status][0] }, REQ_STATE[r.status][1])))) : null);
  return box;
}

/* ---------- admin: edit the price guide (targets, add-on amounts, notes). Saved in the sheet; every change is written to Finder History. ---------- */
async function guideEditor(box) {
  loading(box);
  const j = await api('price_guide', undefined, true);
  box.textContent = '';
  if (!j.ok) { box.append(msg('err', j.message || 'Could not load the guide.')); return; }
  const sheet = j.sheet || null;       // missing until the new finder script is deployed
  applyGuide(j);
  const g = JSON.parse(JSON.stringify(G));
  const list = h('div', { class: 'pglist' }), out = h('div');
  const num = (id, label, v) => h('div', null, h('label', { for: id }, label), h('input', { id: id, inputmode: 'decimal', value: String(v) }));
  // One slim line per model; tap to edit. Automatic sorts only change what you see (CSS order). "My order" is the saved order itself.
  const rowEl = it => {
    const sName = h('b', { class: 'pgname' }), sMeta = h('span', { class: 'pgmeta' }), sPrice = h('span', { class: 'pgprice' });
    const mv = (dir, label, mark) => h('button', { type: 'button', class: 'pgmove', 'aria-label': label, title: label, onclick: e => { e.preventDefault(); e.stopPropagation(); const o = dir < 0 ? r.previousElementSibling : r.nextElementSibling; if (!o) return; if (dir < 0) list.insertBefore(r, o); else list.insertBefore(o, r); moved(); } }, mark);
    const sum = h('summary', {
      ondragstart: e => { dragged = r; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'model'); },
      ondragend: () => { dragged = null; }
    }, sName, sMeta, sPrice, h('span', { class: 'pgmoves' }, mv(-1, 'Move up', '▲'), mv(1, 'Move down', '▼')));
    const field = (label, el, cls) => h('label', { class: 'pgf' + (cls || '') }, label, el);
    const r = h('details', {
      class: 'pgrow', 'data-row': '1', oninput: () => paint(),
      ondragover: e => { if (dragged && dragged !== r) e.preventDefault(); },
      ondrop: e => { if (!dragged || dragged === r) return; e.preventDefault(); const box_ = r.getBoundingClientRect(); list.insertBefore(dragged, e.clientY > box_.top + box_.height / 2 ? r.nextSibling : r); moved(); }
    }, sum, h('div', { class: 'pgedit' },
      field('Model name', h('input', { 'data-f': 'n', maxlength: '80', value: it.n, onchange: () => { if (fillWords()) hint.textContent = 'Match words added. You can change them.'; } }), ' wide'),
      field('Low ($)', h('input', { 'data-f': 'lo', inputmode: 'decimal', value: String(it.lo) })),
      field('High ($)', h('input', { 'data-f': 'hi', inputmode: 'decimal', value: String(it.hi) })),
      field('Item type', h('select', { 'data-f': 'k' }, ...['Phone', 'PC / Laptop', 'Accessory'].map(k => h('option', { value: k, selected: k === it.k }, k)))),
      field('Match words (commas, filled in for you if empty)', h('input', { 'data-f': 'a', maxlength: '200', value: it.a.join(', ') }), ' wide'),
      field('Note (optional)', h('input', { 'data-f': 'note', maxlength: '200', value: it.note || '' }), ' wide'),
      h('label', { class: 'pglow' }, h('input', { type: 'checkbox', 'data-f': 'low', checked: !!it.low }), 'Low priority'),
      h('button', { type: 'button', class: 'btn bad', onclick: () => { r.remove(); arrange(); } }, 'Remove')));
    const val = f => r.querySelector('[data-f=' + f + ']');
    const paint = () => {
      sName.textContent = val('n').value || 'New model';
      sMeta.textContent = val('k').value + (val('low').checked ? ' · low priority' : '');
      sPrice.textContent = '$' + (val('lo').value || '?') + '–' + (val('hi').value || '?');
    };
    paint();
    return r;
  };
  let dragged = null, sortBy = lsGet('fp.pgSort', 'auto'), view = lsGet('fp.pgView', 'list');
  const val = (r, f) => r.querySelector('[data-f=' + f + ']').value;
  const family = r => val(r, 'n').toLowerCase().replace(/^samsung (galaxy )?/, 'samsung ').replace(/\+/g, ' +');
  const byName = (x, y) => family(x).localeCompare(family(y), undefined, { numeric: true, sensitivity: 'base' });
  const brandOf = r => { const n = val(r, 'n').trim(); if (!n) return 'New'; const m = /^(samsung|google|apple|macbook|iphone|microsoft|asus|rtx|gtx|lenovo|dell|hp|acer|msi|sony)\b/i.exec(n); const w = m ? m[1].toLowerCase() : n.split(/\s+/)[0].toLowerCase(); return ({ macbook: 'Apple', iphone: 'Apple', rtx: 'Graphics card laptops', gtx: 'Graphics card laptops', hp: 'HP', msi: 'MSI' })[w] || w.charAt(0).toUpperCase() + w.slice(1); };
  // Auto sort: item type, then brand, then model series, then version. You can change those orders in "Teach Auto sort" (saved on this device).
  const KINDS = ['Phone', 'PC / Laptop', 'Accessory'], VARIANTS = ['Regular', 'Plus', 'FE', 'Mini', 'Pro', 'Pro Max', 'Pro XL', 'Ultra'];
  const saved = lsGet('fp.pgRules', null) || {};
  const rules = { kinds: saved.kinds || [], brands: saved.brands || [], variants: saved.variants || [] };
  const ordered = (mine, all) => mine.filter(x => all.indexOf(x) >= 0).concat(all.filter(x => mine.indexOf(x) < 0));
  const parts = r => { const f = family(r).replace(/\s+/g, ' ').trim(); const m = /^(.*?) ?(\+|\bplus|\bpro max|\bpro xl|\bpro|\bultra|\bfe|\bmini)$/.exec(f); if (!m) return { series: f, variant: 'Regular' }; return { series: m[1].trim(), variant: m[2] === '+' || m[2] === 'plus' ? 'Plus' : VARIANTS.filter(v => v.toLowerCase() === m[2])[0] }; };
  const brandList = () => ordered(rules.brands, Array.from(new Set($$('[data-row]', list).map(brandOf))).sort((x, y) => x.localeCompare(y)));
  const kindRank = r => ordered(rules.kinds, KINDS).indexOf(val(r, 'k'));
  const brandRank = r => brandList().indexOf(brandOf(r));
  const variantRank = r => ordered(rules.variants, VARIANTS).indexOf(parts(r).variant);
  const SORTS = {
    auto: (x, y) => kindRank(x) - kindRank(y) || brandRank(x) - brandRank(y) || parts(x).series.localeCompare(parts(y).series, undefined, { numeric: true }) || variantRank(x) - variantRank(y) || byName(x, y),
    name: byName,
    high: (x, y) => (+val(y, 'hi') || 0) - (+val(x, 'hi') || 0) || byName(x, y),
    low: (x, y) => (+val(x, 'hi') || 0) - (+val(y, 'hi') || 0) || byName(x, y)
  };
  const find = h('input', { class: 'qsearch', type: 'search', placeholder: 'Search models', 'aria-label': 'Search models', oninput: () => arrange() });
  const sorter = h('select', { class: 'qsort', 'aria-label': 'Sort models', onchange: e => { sortBy = e.target.value; lsSet('fp.pgSort', sortBy); arrange(); } },
    [['auto', 'Auto: type, then name'], ['name', 'Name'], ['high', 'Highest price'], ['low', 'Lowest price'], ['manual', 'My order']].map(([v, t]) => h('option', { value: v }, t)));
  if (sortBy !== 'manual' && !SORTS[sortBy]) sortBy = 'auto';
  sorter.value = sortBy;
  if (['list', 'group', 'cards'].indexOf(view) < 0) view = 'list';
  const views = h('div', { class: 'slots pgviews', role: 'group', 'aria-label': 'View' });
  const drawViews = () => { views.textContent = ''; [['list', 'List'], ['group', 'Grouped'], ['cards', 'Cards']].forEach(([v, t]) => views.append(h('button', { type: 'button', class: 'slot', 'data-view': v, 'aria-pressed': String(view === v), onclick: () => { view = v; lsSet('fp.pgView', v); drawViews(); arrange(); } }, t))); };
  drawViews();
  const hint = h('p', { class: 'mute pghint' });
  const arrange = () => {
    const rows = $$('[data-row]', list), t = find.value.trim().toLowerCase(), manual = sortBy === 'manual', grouped = view === 'group';
    rows.forEach(r => { r.hidden = !!t && (val(r, 'n') + ' ' + val(r, 'a') + ' ' + val(r, 'k')).toLowerCase().indexOf(t) < 0; r.querySelector('summary').draggable = manual && !t && !grouped; });
    let order = manual ? rows.slice() : rows.slice().sort(SORTS[sortBy]);
    $$('.pggroup', list).forEach(x => x.remove());
    const groupOf = r => val(r, 'k') + ' · ' + brandOf(r);
    if (grouped) {
      const pos = new Map(order.map((r, i) => [r, i]));
      order.sort((x, y) => kindRank(x) - kindRank(y) || brandRank(x) - brandRank(y) || pos.get(x) - pos.get(y));
    }
    let n = 0, last = null;
    order.forEach(r => {
      if (grouped && !r.hidden && groupOf(r) !== last) { last = groupOf(r); const head = h('h4', { class: 'pggroup' }, last + ' (' + order.filter(x => !x.hidden && groupOf(x) === last).length + ')'); head.style.order = String(n++); list.append(head); }
      r.style.order = String(n++);
    });
    list.classList.toggle('manual', manual && !t && !grouped);
    list.classList.toggle('cards', view === 'cards');
    hint.textContent = manual ? (grouped ? 'Switch to List or Cards to rearrange.' : t ? 'Clear the search to rearrange.' : 'Drag a row or use the arrows, then press Save price guide to keep your order.') : '';
  };
  const moved = () => { arrange(); hint.textContent = 'Order changed. Press Save price guide to keep it.'; };
  // Fills empty match words only; anything you typed is left alone. A word another model already uses is not given out twice.
  const fillWords = () => {
    const rows = $$('[data-row]', list), words = r => val(r, 'a').split(',').map(x => normG(x).trim()).filter(Boolean);
    const used = new Set(); rows.forEach(r => words(r).forEach(w => used.add(w)));
    let filled = 0;
    rows.forEach(r => {
      if (words(r).length || !val(r, 'n').trim()) return;
      let w = matchWords(val(r, 'n')).filter(x => !used.has(x));
      if (!w.length) w = [normG(val(r, 'n')).trim().slice(0, 40)].filter(x => x && !used.has(x));
      if (!w.length) return;
      w.forEach(x => used.add(x)); r.querySelector('[data-f=a]').value = w.join(', '); filled++;
    });
    return filled;
  };
  // Puts the rows themselves in sorted order, so that is the order that gets saved (and written to the sheet).
  const reorder = () => { $$('[data-row]', list).sort(SORTS.auto).forEach(r => list.append(r)); };
  const autoSort = () => {
    const filled = fillWords();
    reorder(); sortBy = 'auto'; sorter.value = sortBy; lsSet('fp.pgSort', sortBy); find.value = '';
    $$('[data-row]', list).forEach(r => { r.open = false; });
    arrange();
    hint.textContent = 'Sorted ' + $$('[data-row]', list).length + ' models and added match words to ' + filled + '. Press Save price guide to keep it.';
  };
  g.items.forEach(it => list.append(rowEl(it)));
  const teachBody = h('div'), teachNote = h('p', { class: 'mute pghint', 'aria-live': 'polite' });
  const keepRules = note => { lsSet('fp.pgRules', rules.kinds.length || rules.brands.length || rules.variants.length ? rules : null); sortBy = 'auto'; sorter.value = sortBy; lsSet('fp.pgSort', sortBy); arrange(); drawTeach(); teachNote.textContent = note + ' Press Save price guide to keep this order for finders and the sheet.'; };
  // Learns the type, brand and version orders from how the rows are arranged on screen right now.
  const learn = () => {
    const rows = $$('[data-row]', list).sort((x, y) => (+x.style.order || 0) - (+y.style.order || 0));
    rules.kinds = Array.from(new Set(rows.map(r => val(r, 'k'))));
    rules.brands = Array.from(new Set(rows.map(brandOf)));
    const score = {}, games = {}; VARIANTS.forEach(v => { score[v] = 0; games[v] = 0; });
    rows.forEach((x, i) => rows.slice(i + 1).forEach(y => { const p = parts(x), q = parts(y); if (p.series === q.series && p.variant !== q.variant) { score[p.variant]++; score[q.variant]--; games[p.variant]++; games[q.variant]++; } }));
    const rate = v => score[v] / games[v];
    const now = ordered(rules.variants, VARIANTS), seen = now.filter(v => games[v]), best = seen.slice().sort((x, y) => rate(y) - rate(x));
    rules.variants = now.map(v => seen.indexOf(v) >= 0 ? best.shift() : v);
    keepRules('Learned from your order.');
  };
  const rankList = (title, key, items) => h('div', { class: 'pgrank' }, h('b', null, title), items.map((name, i) => h('div', { class: 'pgrankrow' }, h('span', null, name),
    [[-1, 'up', '▲'], [1, 'down', '▼']].map(([d, word, mark]) => h('button', { type: 'button', class: 'pgmove', 'aria-label': 'Move ' + name + ' ' + word, disabled: i + d < 0 || i + d >= items.length, onclick: () => { const next = items.slice(); next[i] = items[i + d]; next[i + d] = name; rules[key] = next; keepRules('Moved ' + name + ' ' + word + '.'); } }, mark)))));
  const drawTeach = () => {
    teachBody.textContent = '';
    teachBody.append(h('p', { class: 'mute' }, 'Use the arrows, or arrange models under "My order" and press Learn. It learns the order of types, brands and versions, not one-off placements. Saved on this device.'),
      h('div', { class: 'pgranks' }, rankList('Item types', 'kinds', ordered(rules.kinds, KINDS)), rankList('Brands', 'brands', brandList()), rankList('Versions', 'variants', ordered(rules.variants, VARIANTS))),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: learn }, 'Learn from the order on screen'),
        h('button', { type: 'button', class: 'btn', onclick: () => { rules.kinds = []; rules.brands = []; rules.variants = []; keepRules('Back to the standard rules.'); } }, 'Reset rules')), teachNote);
  };
  const teach = h('details', { class: 'card pgaddons', ontoggle: () => { if (teach.open) drawTeach(); } }, h('summary', null, 'Teach Auto sort (optional)'), teachBody);
  arrange();
  const lines = (id, label, arr) => h('div', null, h('label', { for: id }, label), h('textarea', { id: id }, arr.join('\n')));
  const collect = () => {
    fillWords(); if (sortBy === 'auto') { reorder(); arrange(); }
    const get = (r, f) => r.querySelector('[data-f=' + f + ']');
    return {
      items: $$('[data-row]', list).map(r => ({ n: get(r, 'n').value, a: get(r, 'a').value.split(','), lo: get(r, 'lo').value, hi: get(r, 'hi').value, k: get(r, 'k').value, low: get(r, 'low').checked, note: get(r, 'note').value })),
      cfg: { colorLo: $('#c_colorLo', box).value, colorHi: $('#c_colorHi', box).value, storStep: $('#c_storStep', box).value, tbLo: $('#c_tbLo', box).value, tbHi: $('#c_tbHi', box).value, maxOff: $('#c_maxOff', box).value },
      addNotes: $('#addNotes', box).value.split('\n'), deductNotes: $('#deductNotes', box).value.split('\n')
    };
  };
  const done = async (r, retry) => {
    out.textContent = '';
    if (r.ok) {
      const x = await api('price_guide', undefined, true); applyGuide(x); if (sheet && x.sheet) Object.assign(sheet, x.sheet);
      out.append(msg('good', 'Saved. Finders get it the next time their form loads (within a minute or two).' + (r.backedUp ? ' Backed up to the "Finder Price Guide" tab.' : '')));
      if (r.backedUp === false) out.append(msg('err', 'Not backed up: the first row of the "Finder Price Guide" tab is not the expected header.'));
    } else {
      out.append(msg('err', r.message || 'Could not save.'));
      if (r.error === 'sheet_changed' && retry) out.append(h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: () => guideEditor(box) }, 'Reload from sheet'), sureBtn('Overwrite the sheet tab', 'Really overwrite?', 'bad', () => retry({ overwriteSheet: true }))));
    }
  };
  const why = h('input', { id: 'pgwhy', maxlength: '200' }), tell = h('input', { type: 'checkbox', id: 'pgtell' });
  const send = async extra => { const r = await api('admin_set_price_guide', Object.assign({ sheetSig: sheet ? sheet.sig : '' }, extra.reset ? {} : { guide: collect(), changeNote: why.value, announce: tell.checked }, extra)); if (r.ok) { why.value = ''; tell.checked = false; } await done(r, more => send(Object.assign({}, extra, more))); return r; };
  const sheetNote = !sheet ? msg('err', 'Sheet backup is off until you paste the new finder script and deploy a new version.')
    : sheet.problem ? msg('err', sheet.problem)
    : sheet.fromSheet ? msg('good', 'Showing your changes from the "Finder Price Guide" tab. Finders already see them.')
    : h('p', { class: 'mute' }, sheet.sig ? 'Backed up in your sheet, tab "Finder Price Guide". You can edit models there too.' : 'Press Save price guide once to copy this list into a "Finder Price Guide" tab in your sheet.');
  // Anything changed in the editor below (text, ticks, order, removed rows) counts as unsaved, so accepting a suggestion never throws edits away.
  const snapshot = () => JSON.stringify([$$('[data-row] [data-f]', list).map(e => (e.type === 'checkbox' ? e.checked : e.value)), $$('.pgaddons input, .pgaddons textarea', box).map(e => e.value)]);
  let clean = '';
  const unsaved = () => snapshot() !== clean;
  const requests = priceRequests(j, () => guideEditor(box), unsaved);
  // "Add many": paste lines, review what was understood, then add them to the list below. They count as unsaved edits until Save price guide.
  const bulkText = h('textarea', { id: 'pgbulktext', rows: '6', spellcheck: 'false', 'aria-label': 'Models to add', placeholder: 'Samsung Galaxy S26 500-550\nSamsung S26+ 550-600\nGoogle Pixel 11 450-500 low\nMacBook Air M3 700-775' });
  const bulkPrev = h('div'), bulkAct = h('div', { class: 'row' }), bulkNote = h('div'), picks = {};
  const bulkPanel = h('div', { class: 'card pgbulk', hidden: true },
    h('h3', null, 'Add many models'),
    h('p', { class: 'mute' }, 'One model per line: name, then low-high. Type, match words and low priority are filled in for you. Add "low" after the price for low priority. Rows copied from your sheet also work. Nothing is saved until you press Save price guide.'),
    bulkText, bulkPrev, bulkAct);
  let bulkRows = [];
  const bulkExisting = () => $$('[data-row]', list).map(r => ({ n: val(r, 'n'), a: val(r, 'a').split(',').map(x => x.trim()).filter(Boolean) }));
  const bulkAddable = () => bulkRows.filter(r => r.status === 'ready' || (r.status === 'check' && r.k));
  const drawBulkAct = () => {
    bulkAct.textContent = '';
    const room = BULK_MAX - bulkExisting().length, ok = bulkAddable(), n = Math.min(ok.length, Math.max(room, 0));
    if (ok.length) bulkAct.append(h('button', { type: 'button', class: 'btn pri', onclick: addBulk }, 'Add ' + n + (n === 1 ? ' model' : ' models') + ' to the list'));
    bulkAct.append(h('button', { type: 'button', class: 'btn', onclick: () => { bulkPanel.hidden = true; } }, 'Cancel'));
    Array.from(bulkPrev.querySelectorAll('.pgcap')).forEach(x => x.remove());
    if (ok.length > n) bulkPrev.append(h('div', { class: 'pgcap' }, msg('err', 'The guide holds ' + BULK_MAX + ' models, so only the first ' + n + ' will be added.')));
  };
  const drawBulk = () => {
    bulkRows = parseBulkModels(bulkText.value, bulkExisting());
    bulkRows.forEach(r => { if (r.status === 'check' && picks[r.n]) r.k = picks[r.n]; });
    bulkPrev.textContent = '';
    if (!bulkRows.length) { bulkAct.textContent = ''; bulkAct.append(h('button', { type: 'button', class: 'btn', onclick: () => { bulkPanel.hidden = true; } }, 'Cancel')); return; }
    const count = s => bulkRows.filter(r => r.status === s).length, badge = (s, t, c) => (s ? h('span', { class: 'pgbadge', style: 'color:var(' + c + ')' }, s + ' ' + t) : null);
    const status = r => r.status === 'ready' ? 'Ready' + (r.low ? ' · low priority' : '') : r.status === 'check' ? (r.k ? 'Ready' + (r.low ? ' · low priority' : '') : r.why) : r.why;
    bulkPrev.append(h('div', { class: 'row pgbadges' }, badge(count('ready') + bulkRows.filter(r => r.status === 'check' && r.k).length, 'ready', '--p-ok'), badge(bulkRows.filter(r => r.status === 'check' && !r.k).length, 'need a type', '--p-warn'), badge(count('dup'), 'already in guide', '--p-mute'), badge(count('bad'), "couldn't read", '--p-bad')),
      h('div', { class: 'pgprev' }, bulkRows.map(r => {
        const meta = h('span', { class: 'pgps' }, status(r)), kind = r.status === 'check'
          ? h('select', { 'aria-label': 'Item type for ' + r.n, onchange: e => { r.k = e.target.value; picks[r.n] = r.k; meta.textContent = status(r); row.className = 'pgprow ' + (r.k ? 'ready' : 'check'); drawBulkAct(); } }, h('option', { value: '' }, 'Pick a type'), BULK_KINDS.map(k => h('option', { value: k, selected: k === r.k }, k)))
          : h('span', { class: 'mute' }, r.status === 'ready' ? r.k : '');
        const row = h('div', { class: 'pgprow ' + (r.status === 'check' && r.k ? 'ready' : r.status) }, h('span', { class: 'pgpn' }, r.n || '(no name)'), kind, h('span', { class: 'pgpp' }, r.lo === null ? '' : '$' + r.lo + (r.hi !== r.lo ? '–' + r.hi : '')),
          h('span', { class: 'pgpm' }, meta, r.a.length ? ' · match words: ' + r.a.join(', ') : ''));
        return row;
      })));
    drawBulkAct();
  };
  const addBulk = () => {
    const room = Math.max(BULK_MAX - bulkExisting().length, 0), take = bulkAddable().slice(0, room), left = bulkRows.length - take.length;
    if (!take.length) return;
    take.forEach(r => list.append(rowEl({ n: r.n, a: r.a, lo: r.lo, hi: r.hi, k: r.k, low: r.low, note: r.note })));
    find.value = ''; arrange();
    bulkText.value = ''; bulkRows = []; bulkPanel.hidden = true; drawBulk();
    bulkNote.textContent = '';
    bulkNote.append(msg('good', 'Added ' + take.length + (take.length === 1 ? ' model' : ' models') + ' to the list above. They are not saved yet: press Save price guide to keep them.' + (left ? ' ' + left + ' line' + (left === 1 ? ' was' : 's were') + ' skipped (see the review).' : '')));
    bulkNote.scrollIntoView({ block: 'center' });
  };
  bulkText.addEventListener('input', drawBulk);
  labelGuideTab(j);
  box.append(h('h2', null, 'Price guide'), h('p', { class: 'mute' }, 'Targets, add-on amounts and notes finders see on the "Send a lead" form. All prices CAD. Every save is logged in Finder History.'), ...(requests ? [requests] : []),
    h('details', { class: 'card pgaddons' }, h('summary', null, 'Add-on amounts'),
      h('div', { class: 'row' }, num('c_colorLo', 'Non-standard colour: from (+$)', g.cfg.colorLo), num('c_colorHi', 'to (+$)', g.cfg.colorHi)),
      h('div', { class: 'row' }, num('c_storStep', 'Storage: per step above 128GB (+$)', g.cfg.storStep), num('c_tbLo', '1TB or more, extra from (+$)', g.cfg.tbLo), num('c_tbHi', 'to (+$)', g.cfg.tbHi)),
      h('div', { class: 'row' }, num('c_maxOff', 'Most a finder may ask off the asking price ($). Also how far over target a lead still shows as good to send', g.cfg.maxOff)),
      lines('addNotes', 'Other add-ons (reminders, one per line)', g.addNotes), lines('deductNotes', 'Deductions to look for (one per line)', g.deductNotes)),
    sheetNote, h('h3', null, 'Models and targets'), h('div', { class: 'qtools' }, find, sorter), h('div', { class: 'pgbar' }, views, h('button', { type: 'button', class: 'btn', onclick: autoSort }, 'Auto sort + match words')), teach, hint, list,
    h('div', { class: 'card' }, h('label', { for: 'pgwhy' }, 'Note to finders about changed prices (optional)'), why, h('label', { class: 'opt' }, tell, h('span', null, 'Announce this change (optional)')), h('div', { class: 'mute' }, 'Changed prices show as "Updated" to finders for 7 days.')),
    bulkPanel, bulkNote,
    h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { type: 'button', class: 'btn', onclick: () => { bulkPanel.hidden = true; const r = rowEl({ n: '', a: [], lo: '', hi: '', k: 'Phone', low: false, note: '' }); find.value = ''; list.append(r); arrange(); r.style.order = '-1'; r.open = true; r.querySelector('input').focus(); } }, 'Add a model'),
      h('button', { type: 'button', class: 'btn', onclick: () => { bulkNote.textContent = ''; bulkPanel.hidden = !bulkPanel.hidden; if (!bulkPanel.hidden) { drawBulk(); bulkText.focus(); bulkPanel.scrollIntoView({ block: 'center' }); } } }, 'Add many'),
      h('button', { type: 'button', class: 'btn pri', onclick: async e => { const btn = e.currentTarget; btn.disabled = true; try { await send({}); } finally { btn.disabled = false; } } }, 'Save price guide'),
      sureBtn('Back to built-in guide', 'Really reset?', 'bad', async () => { const r = await send({ reset: true }); if (r.ok) guideEditor(box); })), out);
  clean = snapshot();
  if (S.pgFind) { find.value = S.pgFind; S.pgFind = ''; arrange(); find.scrollIntoView({ block: 'center' }); }
}
function checklistPanel(j, reload, items, outcomes) {
  const f = j.find; if (f['Status'] !== 'Accepted' || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(f['Meetup At'] || '')) return null;
  const done = (f['Meetup Checklist'] || '').split('|').filter(Boolean), err = h('div');
  let outcome = f['Meetup Outcome'] || '';
  const save = async () => { const x = await api('admin_checklist', { findId: f['Find ID'], items: $$('input[type=checkbox]:checked', box).map(c => c.value), outcome: outcome }); err.textContent = ''; if (!x.ok) err.append(msg('err', x.message || 'Could not save.')); };
  const outs = h('div', { class: 'slots', role: 'group', 'aria-label': 'Outcome' });
  const drawOuts = () => { outs.textContent = ''; outcomes.forEach(o => outs.append(h('button', { type: 'button', class: 'slot', 'aria-pressed': String(outcome === o), onclick: () => { outcome = outcome === o ? '' : o; drawOuts(); save(); } }, o))); };
  const box = h('div', { class: 'card' }, h('h3', null, 'Meetup checklist'), h('div', { class: 'mute' }, fmtMeet(f['Meetup At']) + ' - ' + (f['Meetup Location / Address'] || '')),
    ...items.map(t => h('label', { class: 'opt' }, h('input', { type: 'checkbox', value: t, checked: done.indexOf(t) >= 0, onchange: save }), h('span', null, t))), h('h3', null, 'How did it go?'), outs, err);
  drawOuts(); return box;
}
// Pay on one lead (you only). Nothing here pays or marks paid: that happens in Payouts. This shows what is owed, sets the amounts, and records a purchase.
function payPanel(j, reload) {
  const f = j.find, accepted = f['Status'] === 'Accepted', bought = f['Purchased'] === 'yes', hasNeg = !!f['Neg Pay'];
  if (!accepted && !hasNeg && f['Status'] !== 'In negotiation') return null;
  const err = h('div'), buyErr = h('div');
  const act = async (action, data, out) => { const x = await api(action, Object.assign({ findId: f['Find ID'] }, data)); if (x.ok) reload(); else { const o = out || err; o.textContent = ''; o.append(msg('err', x.message || 'Failed.')); } };
  const added = bought || String(f['Pay Amount'] || '') !== '';
  const left = (full, part, paidAt) => paidAt ? 0 : Math.max(0, Math.round((+full || 0) * 100) - Math.round(partOf(part) * 100)) / 100;
  const state = (full, part, paidAt, ref) => paidAt ? 'Paid ' + fmt(paidAt) + (ref ? ' (ref ' + ref + ')' : '') : partOf(part) ? 'Part ' + partText(part, full).slice(5) : 'Already owed';
  const line = (label, sub, ...right) => h('div', { class: 'payline' }, h('span', { class: 'grow' }, label, h('span', { class: 'mute paysub' }, sub)), ...right);
  const rows = [];
  if (hasNeg) {
    if (!f['Neg Paid At'] && !partOf(f['Neg Paid Amount'])) {
      const amt = h('input', { id: 'negamt', class: 'payamt', inputmode: 'decimal', value: String(f['Neg Pay']) });
      const save = h('button', { type: 'button', class: 'btn', hidden: true, onclick: () => act('admin_neg_pay', { amount: amt.value }) }, 'Save negotiation pay');
      amt.addEventListener('input', () => { save.hidden = amt.value.trim() === String(f['Neg Pay']); });
      rows.push(line(h('label', { for: 'negamt' }, 'Negotiation pay ($)'), 'Already owed', amt), save);
    } else rows.push(line('Negotiation pay', state(f['Neg Pay'], f['Neg Paid Amount'], f['Neg Paid At']), h('b', null, cad(f['Neg Pay']))));
    if (f['Neg Expense ID']) rows.push(h('div', { class: 'mute' }, 'Negotiation pay is already in your Expenses.'));
  } else if (f['Status'] === 'In negotiation') rows.push(h('div', { class: 'mute' }, 'No negotiation pay set. The rate is 0 or the finder script has not been updated yet.'));
  // The finder fee box: empty means the standard pay for this kind of link. "Bought" below uses the same box, so there is only one fee to type.
  let fee = null, standard = null;
  if (accepted && !added) {
    fee = h('input', { id: 'payamt', class: 'payamt', inputmode: 'decimal', placeholder: 'Std' });
    const hint = h('span', null, 'Leave empty for the standard pay');
    api('admin_rates').then(r => {
      const key = r && r.ok && Object.keys(r.labels).find(k => r.labels[k] === f['Listing Type']);
      if (key) { standard = +r.current[key]; fee.placeholder = String(standard); hint.textContent = 'Empty means the standard ' + cad(standard); }
    }).catch(() => { });
    rows.push(line(h('label', { for: 'payamt' }, 'Finder fee ($)'), hint, fee),
      h('button', { type: 'button', class: 'btn', onclick: () => act('admin_pay_accepted', { amount: fee.value, paid: false }) }, 'Add fee to what I owe'));
  } else if (added) {
    const removable = !bought && !f['Paid At'] && !partOf(f['Paid Amount']);
    rows.push(line('Finder fee', state(f['Pay Amount'], f['Paid Amount'], f['Paid At'], f['Pay Ref']), removable ? sureBtn('Remove', 'Tap again to remove the pay', 'bad', () => act('admin_pay_remove', {})) : null, h('b', null, cad(f['Pay Amount']))));
  }
  const owed = Math.round((left(f['Neg Pay'], f['Neg Paid Amount'], f['Neg Paid At']) + (added ? left(f['Pay Amount'], f['Paid Amount'], f['Paid At']) : 0)) * 100) / 100;
  const paidSome = f['Neg Paid At'] || partOf(f['Neg Paid Amount']) || f['Paid At'] || partOf(f['Paid Amount']);
  const payCard = h('div', { class: 'card paycard' }, h('h3', null, 'Scout pay'), ...rows,
    h('div', { class: 'payline paytot' }, h('span', { class: 'grow' }, 'Owed for this lead'), h('b', null, cad(owed))),
    owed > 0 || paidSome ? h('button', { type: 'button', class: 'btn', onclick: () => { S.tab = 'payouts'; S.openFind = null; render(); } }, owed > 0 ? 'Pay in Payouts ›' : 'Undo a payment in Payouts ›') : null, err);
  if (!accepted) return payCard;
  if (bought) {
    const undoable = !f['Paid At'] && !partOf(f['Paid Amount']);
    return h('div', null, payCard, h('div', { class: 'card' }, h('h3', null, 'Bought'),
      undoable ? sureBtn('Undo bought', 'Tap again to undo the purchase', 'bad', () => act('admin_unpurchase', { reason: '' }, buyErr)) : h('div', { class: 'mute' }, 'To undo the purchase, first undo the payment in Payouts.'), buyErr));
  }
  const fp = h('input', { id: 'fp', inputmode: 'decimal', placeholder: '$' }), dt = h('input', { id: 'bd', type: 'date', value: today() }), rs = h('input', { id: 'rs', maxlength: '300' });
  const why = h('div', { hidden: true }, h('label', { for: 'rs' }, 'Why a different fee? (optional)'), rs);
  if (fee) fee.addEventListener('input', () => { why.hidden = !fee.value.trim() || +fee.value === standard; });
  const buyCard = h('details', { class: 'card paybuy' }, h('summary', null, 'Bought this device?'),
    h('div', { class: 'row' }, h('div', null, h('label', { for: 'fp' }, 'Price you paid (optional)'), fp), h('div', null, h('label', { for: 'bd' }, 'Date bought'), dt)),
    added ? null : why,
    h('button', { type: 'button', class: 'btn pri', onclick: async e => {
      const btn = e.currentTarget; btn.disabled = true; try { await act('admin_mark_purchased', { finalPrice: fp.value, date: dt.value, overrideAmount: fee ? fee.value : '', reason: why.hidden ? '' : rs.value }, buyErr); } finally { btn.disabled = false; }
    } }, 'Mark as bought'),
    h('div', { class: 'mute' }, added ? 'The fee is already recorded, so buying adds nothing more.' : 'Also adds the finder fee to what you owe.'), buyErr);
  return h('div', null, payCard, buyCard);
}
// In a scout's Payouts pop-up: the only place to take back a payment marked by mistake (finder fees and negotiation pay, whole or part).
function undoList(f, done) {
  const sent = x => x.paidAt || x.part > 0;
  const list = f.items.filter(sent).map(x => ({ x: x, kind: 'Finder fee', run: () => api('admin_unpaid', { findId: x.findId, reason: '' }) }))
    .concat(((f.neg && f.neg.items) || []).filter(sent).map(x => ({ x: x, kind: 'Negotiation pay', run: () => api('admin_neg_paid', { findIds: [x.findId], paid: false }) })));
  if (!list.length) return null;
  const err = h('div');
  return h('details', { class: 'card payundo' }, h('summary', null, 'Undo a payment (' + list.length + ')'), ...list.map(o => h('div', { class: 'payline' },
    h('span', { class: 'grow' }, o.x.title, h('span', { class: 'mute paysub' }, o.kind + ' · ' + (o.x.paidAt ? cad(o.x.amount) + ' paid ' + fmt(o.x.paidAt) : cad(o.x.part) + ' part paid'))),
    sureBtn('Undo', 'Tap again to undo', '', async () => { const r = await o.run(); if (r.ok) { if (r.expenseNote || r.note) toastNote(r.expenseNote || r.note); done(); } else { err.textContent = ''; err.append(msg('err', r.message || 'Failed.')); } }))), err);
}

/* ---------- finder screens ---------- */
const CONDS = ['', 'New', 'Used - Like New', 'Used - Good', 'Used - Fair', 'Used - Bad', 'Unusable-Parts'];
const YN = ['', 'Yes', 'No'];
/* ---------- read listing text (pasted, from a screenshot, or from a link preview). Plain rules, no AI. Returns only what it is fairly sure of. ---------- */
const COLORS = ['black', 'white', 'silver', 'gray', 'grey', 'gold', 'blue', 'red', 'green', 'purple', 'pink', 'yellow', 'orange', 'graphite', 'obsidian', 'porcelain', 'hazel', 'moonstone', 'lemongrass', 'peony', 'phantom black', 'phantom silver', 'onyx', 'lavender', 'navy', 'cobalt violet', 'cobalt', 'violet', 'sapphire blue', 'sapphire', 'space black', 'deep purple', 'sierra blue', 'alpine green', 'pacific blue', 'desert titanium', 'natural titanium', 'marble gray', 'midnight', 'starlight', 'space gray', 'titanium', 'natural', 'rose gold', 'teal', 'cream'];
// A price on a line of its own: "$550", "CA$550", or "$599 $630" (the second one is the old, struck-through price).
const PRICE_LINE = /^[^\w$]{0,3}(?:CA|C)?\$\s?(\d{1,3}(?:,\d{3})+|\d{1,6})(?:\.\d{2})?(?:\s+(?:CA|C)?\$\s?\d[\d,]*(?:\.\d{2})?)?[^\w]{0,6}$/i;
// Game names that contain a colour or a spec-looking word ("Red Dead Redemption 2"): taken out before colours are read.
const GAME_NAMES = /\b(?:red dead redemption(?: ?2)?|call of duty[^.\n]{0,25}|black ops[^.\n]{0,15}|black myth[^.\n]{0,15}|blue prince|green hell|cyberpunk(?: 2077)?|fortnite|valorant|minecraft|apex legends|gta ?v?)\b/gi;
const LINE_WORDS = l => String(l).split(/\s+/).map(w => w.replace(/^[^\w]+|[^\w]+$/g, '')).filter(Boolean);
// Does this line read like words (a name or a sentence) and not like the leftovers of a photo or the phone's status bar?
function wordyLine(l) {
  const w = LINE_WORDS(l), long = w.filter(x => (/^[A-Za-z][A-Za-z'’]{2,}$/.test(x) && !/[A-Z]{2}[a-z][A-Z]{2}/.test(x)) || /^(?:[A-Za-z]{1,6}\d{1,5}[A-Za-z]{0,4}|[A-Za-z]\d-\d{3,5}[A-Za-z]{0,2}|\d{1,4}(?:gb|tb|hz|mm))$/i.test(x));
  // Model codes ("15", "HP", "5600H", "5") count as neutral when at least three real words are there.
  const real = w.filter(x => !/^(?:\d+[a-z]{0,2}|[A-Z]{1,3}|[a-z]\d+)$/.test(x));
  return (long.length >= 2 && long.length * 2 >= w.length) || (long.length >= 3 && long.length * 2 >= real.length) || (long.length >= 1 && w.length <= 3 && long.some(x => /[a-z]{5,}/i.test(x)));
}
// Page chrome and links wrapped over several lines never carry details.
const LINK_LINE = /^(?:https?:\/\/|www\.)\S*$|^\S*\.(?:ca|com|net|org)\b\S*$|^-?[\w.%\/]+(?:-[\w.%\/]+){2,}$|^\S+\/\S+\/\S+$|^\S*-\S*\/\d{6,}$/i;
function parseListingText(raw, opts) {
  const text = String(raw || '').replace(/\r/g, '').replace(/[™®©\uFE0F]|\p{Extended_Pictographic}/gu, '').replace(/\b(MacBook)[ \t]+[A-Za-z]{1,2}[ \t]+(?=Air\b|Pro\b)/g, '$1 ').replace(/[ \t]+/g, ' ').replace(/\b(\d{2,5})\s?\$(?![\d\w])/g, '$$$1').replace(/(\d)\.0+ ?(gb|tb)\b/gi, '$1$2').trim();
  const out = {};
  if (!text) return out;
  const year = (opts && opts.year) || new Date().getFullYear();
  let lines = text.split('\n').map(x => x.trim()).filter(x => x && !LINK_LINE.test(x));
  // The seller box ("Seller > name, Joined Facebook in 2021, 4.6 (88)") is read before it is cut away below.
  const sAt = lines.findIndex(l => /^\W{0,3}seller\b[\s>›»:]*(?:see reviews)?\W*$/i.test(l));
  if (sAt >= 0) {
    const tail = lines.slice(sAt + 1, sAt + 6);
    let nm = '';
    tail.some(l => { const c = l.replace(/\s+(?:follow|see reviews)\b.*$/i, '').trim(), m = /^([A-Z][a-z'’-]+(?: [A-Z][a-z'’-]+){1,3})$/.exec(c) || /([A-Z][a-z'’-]{2,}(?: [A-Z][a-z'’-]+){1,3})\W*$/.exec(c); if (m && !/^(?:Joined|Active|Follow|See|Details|Message|Send|Seller|Condition|Description|Include|Add|Pickup)\b/.test(m[1])) { const w = m[1].split(' '); while (w.length > 2 && w[0].length < 3) w.shift(); nm = w.join(' '); return true; } return false; });
    if (nm) out.seller = nm;
  }
  const sellerBox = lines.slice(sAt >= 0 ? sAt : lines.length).join('\n');
  const joined = /joined facebook in (\d{4})/i.exec(sellerBox), rating = /\b([1-5]\.\d) ?\((\d{1,5})\)/.exec(sellerBox);
  // Everything from the seller's box down (name, ratings, ads, other listings) is not about this item.
  const end = lines.findIndex((l, i) => i > 1 && /^\W{0,4}(seller information|send seller ?a message|today'?s picks)/i.test(l));
  if (end > 0) lines = lines.slice(0, end);
  if (sAt > 1 && (end < 0 || sAt < end)) lines = lines.slice(0, sAt);
  const body = lines.join('\n');
  // $0 and $1 are placeholder prices on Marketplace, so look further: another price, or "asking 450".
  const priceAt = lines.findIndex((l, i) => i < 60 && PRICE_LINE.test(l) && +PRICE_LINE.exec(l)[1].replace(/,/g, '') > 1);
  const prices = [...body.matchAll(/(?:CA\$|C\$|\$)\s?(\d{1,3}(?:,\d{3})+|\d{1,6})(?:\.\d{2})?(?!\s?(?:ultra|pro|plus|max|fe|mini|gb|tb)\b)/gi)].map(m => m[1].replace(/,/g, '')).filter(v => +v > 1);
  const asked = /\b(?:asking|price(?:d at)?)\s*:?\s*\$?\s?(\d{2,5})\b(?!\s?(?:gb|tb|hz))/i.exec(text);
  if (priceAt >= 0) out.price = PRICE_LINE.exec(lines[priceAt])[1].replace(/,/g, ''); else if (prices.length) out.price = prices[0]; else if (asked) out.price = asked[1];
  const skip = /^(\$?\s?[\d,.]+|free|listed .*|marketplace|message|send|share|save|details|condition|description|seller.*|log in.*|sign up.*|facebook|ca\$[\d,.]+)$/i;
  const chrome = /^(\d{1,2}:\d{2}\b.*|.{0,3}marketplace|is this( item)? still available.*|send seller.*|(5g|lte|wi-?fi)\b.*|\d{1,3}\s?%)$/i;
  let title = lines.find(l => !skip.test(l) && !chrome.test(l) && /[a-z]{2}/i.test(l) && (l.match(/[a-z0-9]/gi) || []).length >= 4 && wordyLine(l) && !/^(listed|ago|in )/i.test(l)) || lines.find(l => !skip.test(l) && !chrome.test(l) && /[a-z]{3}/i.test(l) && (l.match(/[a-z0-9]/gi) || []).length >= 4 && !/^(listed|ago|in )/i.test(l)) || '';
  // On Marketplace the name sits right above the price, sometimes on two or three lines. Everything above it (status bar, photo text) is ignored.
  const nextLine = (lines[priceAt + 1] || '').replace(/^\W*listed/i, 'listed');
  const at = priceAt >= 0 ? priceAt : lines.findIndex((l, i) => /^(CA|C)\$ ?\d/.test(l) && /^\W{0,3}(\w{0,3}\W{0,3}li)?sted\b.*\bago\b/i.test((lines[i + 1] || '').replace(/^\W*listed/i, 'listed')));
  if (at > 0) {
    const above = [];
    for (let i = at - 1; i >= 0 && above.length < 5; i--) { const l = lines[i]; if (chrome.test(l) || skip.test(l) || /find ?friends|search marketplace|^\W*marketplace\b/i.test(l) || !/[a-z]{2}|\d{2}/i.test(l) || !wordyLine(l)) break; above.unshift(l); }
    if (above.length) title = above.join(' ');
  }
  title = title.replace(/\s*[-|·•]\s*(CA\$|C\$|\$)\s?[\d,.]+.*$/, '').replace(/(CA\$|C\$|\$)\s?[\d,.]+/g, '').replace(/\s+/g, ' ').trim();
  // Marketplace cuts long names short with "...". The full name is usually repeated at the top of the description.
  if (/(?:\.{2,}|…)$/.test(title)) {
    const stem = title.replace(/\s*(?:\.{2,}|…)$/, ''), tail = stem.split(' ').slice(-2).join(' ');
    const full = lines.slice(Math.max(at, 0) + 1).join(' ').replace(/\s+/g, ' '), k = tail.length > 2 ? full.toLowerCase().indexOf(tail.toLowerCase()) : -1;
    const rest = k >= 0 ? /^\S*/.exec(full.slice(k + tail.length))[0] : '';
    title = k >= 0 && rest ? stem.slice(0, stem.length - tail.length) + full.slice(k, k + tail.length) + rest : stem;
  }
  title = title.slice(0, 90).trim();
  if (title) out.model = title;
  const head = (title + ' ' + lines.slice(0, 3).join(' ')).toLowerCase(), lc = body.toLowerCase(), lcf = lc.replace(/\s+/g, ' ');
  const accessory = /\b(case|cover|charger|cable|airpods?|earbuds|headphones|keyboard|mouse|controller|stand|screen protector|adapter|dock)\b/.test(title.toLowerCase()) && !/\b(with|incl|includes|including|and|plus|laptop|macbook|w)\b|[+&]/.test(title.toLowerCase());
  const hasSpecs = /\b\d{2,4} ?(gb|tb)\b/i.test(title) && /\b(iphone|galaxy|pixel|oneplus|ipad|macbook|laptop|thinkpad|ryzen|rtx|gtx)\b|\b(?:s2\d|z (?:flip|fold) ?\d)\b/i.test(title);
  if (accessory && !hasSpecs) out.dev = 'Accessory';
  else if (/\b(iphone|galaxy [sazfn]\d|samsung (?:galaxy )?(?:ultra )?[sa]?\d\d|s2\d(?: ultra| plus|\+)?|pixel \d+|oneplus|xiaomi|motorola|moto [gef]|samsung galaxy|smartphone|cell ?phone|ipad)\b/.test(head) || /\b(iphone|galaxy s\d|pixel \d+)\b/.test(lc)) out.dev = 'Phone';
  else if (/\b(laptop|macbook|thinkpad|notebook|chromebook|xps|zenbook|ideapad|inspiron|latitude|pavilion|gaming pc|desktop|workstation|all-in-one|imac|mac mini)\b/.test(head) || /\b(ryzen|i[3579]-\d{4,5}|rtx ?\d{4}|gtx ?\d{3,4})\b/.test(lc)) out.dev = 'PC / Laptop';
  // Graphics memory ("RTX 2060 6GB") is taken out first so it is never read as storage or RAM.
  const GPU = /\b(?:(rtx|gtx|rx)\s?(\d{3,4})|(?<![$\d,.])([234]0[5-9]0)(?=\s?(?:ti|super)\b))(?:\s?(ti|super|xt)\b)?(m\b)?/i;
  const gp = GPU.exec(body) || /\bgpu\s?:?\s?()()([234]0[5-9]0)()\b/i.exec(body);
  if (gp) out.gpu1 = [(gp[1] || (gp[3] ? 'RTX' : '')).toUpperCase(), (gp[2] || gp[3]) + (gp[5] ? 'M' : ''), (gp[4] || '').toUpperCase().replace('TI', 'Ti')].filter(Boolean).join(' ');
  const mem = body.replace(/\b((?:rtx|gtx|rx) ?\d{3,4}(?: ?(?:ti|super|xt))?|[234]0[5-9]0 ?(?:ti|super))\s*\(?\d{1,2} ?gb(?! ?(?:ram|ddr|memory))\)?/gi, '$1').replace(/\b\d{1,2} ?gb (?:vram|gddr\d\w*|graphics|dedicated)\b/gi, ' ');
  const RAMS = [4, 6, 8, 12, 16, 18, 24, 32, 36, 48, 64, 96, 128];
  const rm = /\b(\d{1,3}) ?(?:gb|gigs?)(?: of)? ?(?:ram|ddr\d\w*|(?:unified )?memory)\b/i.exec(mem) || /\b(?:ram|memory) ?:? ?(\d{1,3}) ?(?:gb|gigs?)\b/i.exec(mem);
  let ram = rm ? +rm[1] : 0, store = 0;
  const gbOf = (n, u) => /t/i.test(u || '') ? n * 1024 : n;
  // "12/256" or "16GB/512GB": memory first, storage second.
  const pair = /(?<![\d\/])(\d{1,2}) ?(?:gb)? ?\/ ?(64|128|256|512|1024|1|2)(?![\d\/]) ?(gb|tb)?/i.exec(mem);
  if (pair && RAMS.includes(+pair[1]) && (+pair[2] > 2 || /tb/i.test(pair[3] || ''))) { ram = ram || +pair[1]; store = gbOf(+pair[2], pair[3]); }
  const sizes = [...mem.matchAll(/\b(\d{1,4}) ?(gb|tb|gigs?)\b(?! ?(?:ram|memory|ddr|of ram|unified))/gi)]
    .filter(m => !(rm && m.index >= rm.index && m.index < rm.index + rm[0].length)).map(m => gbOf(+m[1], m[2])).filter(n => n >= 32 || n === 16);
  if (!store) store = sizes.find(n => n >= 100) || sizes.find(n => n >= 32) || (out.dev === 'Phone' ? sizes[0] : 0) || 0;
  // A computer listing that says "8GB 256GB" without the word RAM: the small one is the memory.
  if (!ram && out.dev === 'PC / Laptop') { const small = [...mem.matchAll(/\b(\d{1,3}) ?(?:gb|gigs?)\b(?! ?(?:ssd|hdd|nvme|storage|emmc))/gi)].map(m => +m[1]).find(n => n < 100 && n !== store && RAMS.includes(n)); if (small) ram = small; }
  if (store) out.storageGb = String(store);
  if (ram) out.ram = ram + 'GB';
  const st = /\b(nvme|ssd|hdd)\b/i.exec(body); if (st) out.storageType = st[1].toUpperCase().replace('NVME', 'NVMe');
  // Computers can have two drives ("256GB SSD" and "1TB hard drive"). Each size is kept with its own drive type.
  if (out.dev === 'PC / Laptop') {
    const kinds = [], seen = {}, kind = k => /nvme|m\.?2/i.test(k) ? 'NVMe' : /ssd/i.test(k) ? 'SSD' : 'HDD';
    const add = (n, u, k) => { const gb = gbOf(+n, u); if (gb < 64 || gb > 16384) return; const lbl = (gb % 1024 ? gb + 'GB' : gb / 1024 + 'TB') + ' ' + kind(k); if (!seen[lbl]) { seen[lbl] = 1; kinds.push(lbl); } };
    for (const m of mem.matchAll(/\b(\d{1,4}) ?(gb|tb)\s*(?:pc[il1]e\s*)?(?:gen ?\d\s*)?(?:m\.?2\s*)?(nvme|ssd|hdd|hard (?:disk )?drive|hard disk|m\.?2)\b/gi)) add(m[1], m[2], m[3]);
    for (const m of mem.matchAll(/\b(nvme|ssd|hdd|hard (?:disk )?drive)[ \t]*:?[ \t]*(\d{2,4}) ?(gb|tb)\b/gi)) add(m[2], m[3], m[1]);
    for (const m of mem.matchAll(/(?<![\w.])tb[ \t]+(hard (?:disk )?drive|hdd|ssd|nvme)\b/gi)) add(1, 'tb', m[1]);
    if (kinds.length > 1) out.drives = kinds.slice(0, 3).join(' + ');
  }
  const cp = /\b(i[3579][- ]?\d{4,5}(?:g\d|[a-z]{0,2})|i[3579][- ]\(?\d{1,2}(?:th|st|nd|rd) gen\)?|ryzen [3579] ?\d{4}[a-z]{0,2}|core ultra [579](?: \d{3}[a-z]?)?|(?:apple )?m[1-4](?: pro| max| ultra)?(?=\b)|i[3579]\b|ryzen [3579]\b)/i.exec(body);
  if (cp && (!/^m\d/i.test(cp[0]) || /\b(macbook|imac|mac mini|ipad|apple)\b/i.test(body))) out.cpu = /^m\d/i.test(cp[0]) ? 'Apple ' + cp[0].replace(/^m/, 'M') : cp[0].replace(/[()]/g, '');
  // Screen: the size in inches and the refresh rate ("15.6", 165Hz"). Computers only.
  if (out.dev === 'PC / Laptop') {
    const sz = /\b(1[0-9](?:\.\d)?|2[0-9](?:\.\d)?)\s?(?:"|”|″|''|-?inch(?:es)?\b)/i.exec(body), hz = /\b(\d{2,3}) ?hz\b/i.exec(body);
    const scr = [sz ? sz[1] + '"' : '', hz && +hz[1] >= 50 ? hz[1] + 'Hz' : ''].filter(Boolean).join(', ');
    if (scr) out.screenSize = scr;
  }
  const shade = /\b(titanium\s+(?:black|gr[ae]y|violet|yellow|blue|silver)|onyx\s+black|phantom\s+black|space\s+gr[ae]y)\b/i.exec(head + ' ' + lc.slice(0, 600));
  const cLow = (head + ' ' + lc.slice(0, 600)).replace(GAME_NAMES, ' ');
  const cm = shade || new RegExp('\\b(' + COLORS.join('|') + ')\\b', 'i').exec(cLow); if (cm) out.color = cm[1].replace(/\s+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  // "not cracked", "no scratches or dents", "never used for gaming" must not set the condition.
  const cl = lc.replace(/\bnever used (?:for|to|with)\b[^.,\n]*/g, ' ').replace(/\b(?:bought|purchased|got|ordered|received)\b[^.\n]{0,40}\b(?:brand )?new\b/g, ' ').replace(/\b(?:no|not|never|without|zero|free of)\s+(?:(?:any|a|single|been|major|visible)\s+)*(?:crack(?:s|ed)?|scratch(?:es|ed)?|scuff(?:s|ed)?|dent(?:s|ed)?|damaged?|broken|shattered|water damage)(?:\s*(?:,|or|and|nor|\/)\s*(?:crack(?:s|ed)?|scratch(?:es|ed)?|scuff(?:s|ed)?|dent(?:s|ed)?|damaged?|broken))*/g, ' ');
  const clf = cl.replace(/\s+/g, ' ');
  // Facebook's own "Condition" field beats guessing from the description. The words can wrap onto a second line.
  const fb = /\bcondition\b[\s:~.-]{0,6}(used\s*[-–—]\s*(?:like|good|fair)\b|new\b)/i.exec(body);
  const field = !fb ? '' : /like/i.test(fb[1]) ? 'Used - Like New' : /good/i.test(fb[1]) ? 'Used - Good' : /fair/i.test(fb[1]) ? 'Used - Fair' : 'New';
  const cond = /\b(brand new|sealed|new in box|nib|never used)\b/.test(clf) ? 'New' : /\b(parts only|for parts|not working|doesn'?t (turn|power) on|water damage)\b/.test(clf) ? 'Unusable-Parts' : /\b(cracked|broken|damaged|shattered)\b/.test(clf.replace(/\b(?:minor|light|slight|small) (?:cosmetic )?damages?\b/g, ' ')) ? 'Used - Bad' : /\b(minor|light|slight|small) (cosmetic )?(damage|wear|marks?|blemish)|cosmetic (damage|wear|marks?|blemish)|signs of (use|wear)/.test(clf) ? 'Used - Good' : /\b(like new|mint|excellent condition|perfect condition|barely used)\b/.test(clf) ? 'Used - Like New' : /\b(scratch|scuff|dent|worn|fair condition)/.test(clf) ? 'Used - Fair' : /\b(good (?:working )?condition|works great|works perfectly|great condition|used)\b/.test(clf) ? 'Used - Good' : '';
  if (cond === 'Unusable-Parts' || cond === 'Used - Bad') out.cond = cond; else if (field || cond) out.cond = field || cond;
  if (out.dev === 'Phone') {
    if (/\b(no|without) (original )?box\b/.test(clf)) out.originalBox = 'No'; else if (/\b(original (\w+ )?box|box included|with (the |its )?box|includes? (the )?(original )?box|comes with (the )?box)\b/.test(clf)) out.originalBox = 'Yes';
  }
  // "also have the charger ... take both for $600" is an extra for sale, not part of this price, so only "with / includes" counts.
  const CHG = '(?:the |a |an |original |apple |oem |power |usb-c |magsafe |its |new )*(?:charger|adapter|power brick)';
  if (new RegExp('\\bno charger\\b|\\bwithout (?:a )?' + CHG + '|\\b(?:charger|adapter) (?:is )?(?:not included|sold separately|extra|separate)').test(clf)) out.charger = 'No';
  else if (new RegExp('\\b(?:with|w/|includes?|including|comes with|incl\\.?)\\s+' + CHG + '|\\b(?:charger|adapter) (?:is )?included').test(clf)) out.charger = 'Yes';
  // Sellers hide their number from Facebook's filters ("647x327x9001"), so letters between the digit groups are accepted.
  const ph = /(?<![\d$.])(?:\+?1[\s.-]?)?\(?\b([2-9]\d{2})\)?[\s.x×*-]{0,2}(\d{3})[\s.x×*-]{0,2}(\d{4})\b(?!\d)/i.exec(body); if (ph) out.phone = ph[1] + '-' + ph[2] + '-' + ph[3];
  const em = /[\w.+-]+@[\w-]+\.[\w.]+/.exec(text); if (em && !out.phone) out.phone = em[0];
  // Where the seller says the pickup is. A street address goes in the meetup box; a general area (Vaughn, the Annex) is only shown as a note.
  const ad = /\b\d{1,5}\s+[A-Za-z][A-Za-z.' -]{2,28}?\s+(?:st|street|ave|avenue|rd|road|dr|drive|blvd|boulevard|ln|lane|cres|crescent|way|court|ct|pl|place|trail|terrace)\b\.?(?:[ ,]+[A-Za-z .'-]{3,30})?/i.exec(body);
  if (ad) out.address = ad[0].replace(/\s+/g, ' ').trim().replace(/\b\w/g, c => c.toUpperCase());
  const pk = /\bpick ?-?up\b(?: only)?\s*(?:is |at |in |near |by |right by |:|-)*\s*([^\n]{3,90})/i.exec(body.replace(/\b(st|ave|rd|dr|blvd|mt)\./gi, '$1'));
  const notes = [];
  if (pk && !/^(?:only|available|preferred|please)\b/i.test(pk[1]) && !(ad && pk[1].toLowerCase().includes(ad[0].slice(0, 6).toLowerCase()))) notes.push('The seller says pickup is ' + pk[1].split(/[.!?,;](?:\s|$)/)[0].replace(/\s+/g, ' ').trim() + '.');
  const bat = /\b(\d{2,3}) ?% ?(?:battery|health)|battery(?: health| capacity)?(?:'s| is| at|:)? ?(?:at )?(\d{2,3}) ?%/i.exec(clf);
  if (bat) notes.push('Battery health: ' + (bat[1] || bat[2]) + '%.');
  if (rating) notes.push('Seller rating ' + rating[1] + ' from ' + rating[2] + ' reviews' + (joined ? ', on Facebook since ' + joined[1] : '') + '.'); else if (joined) notes.push('Seller has been on Facebook since ' + joined[1] + '.');
  if (notes.length) out.notes = notes;
  // The finder's checklist, as warnings. These never block anything: they only say what to double-check before sending.
  const flags = [];
  if (joined && +joined[1] >= year) flags.push('The seller joined Facebook in ' + joined[1] + ', so the account is brand new. Check their history.');
  const shop = /\b(?:\d+[- ]?(?:month|day|year)s?'? (?:store |shop )?warranty|store warranty|shop warranty|limited time offer|our (?:store|shop)|visit (?:us|our)|walk-?ins? welcome|wholesale|bulk (?:order|price)|financing available)\b/.exec(clf);
  if (shop) flags.push('This reads like a shop or store listing ("' + shop[0].trim() + '").');
  const fixed = /\b(?:refurbished|refurbed|repaired|reconditioned|rebuilt|renewed|aftermarket (?:screen|battery)|(?:screen|battery|lcd|display) (?:was |has been |is )?replaced|replaced (?:the )?(?:screen|battery|lcd|display))\b/.exec(clf.replace(/\bnot (?:been )?(?:refurbished|repaired)\b/g, ' '));
  if (fixed) flags.push('It says "' + fixed[0] + '". Repaired or refurbished items are a dealbreaker.');
  if (/\b(?:for parts|parts only|not working|water damage|icloud lock(?:ed)?|activation lock(?:ed)?|bios lock(?:ed)?|blacklisted|mdm lock(?:ed)?)\b/.test(clf)) flags.push('It mentions parts-only, a lock or damage.');
  const upfront = /\b(?:deposit (?:first|required|needed|upfront)|pay (?:first|upfront|up front|in advance)|e-?transfer (?:first|before|upfront)|send (?:me )?(?:money|payment) first)\b/.exec(clf);
  if (upfront) flags.push('The seller seems to want money up front ("' + upfront[0] + '").');
  if (/\bsurface laptop\b/.test(head + ' ' + clf.slice(0, 300)) && out.ram === '8GB') flags.push('A Surface Laptop with 8GB RAM is a dealbreaker.');
  if (flags.length) out.flags = flags;
  return out;
}
/* Screenshot reading (OCR) runs on the finder's own device with files that ship with the portal (ocr/ folder). Loaded only when first used. Nothing is uploaded. */
const OCR_BASE = (function () { try { return (document.currentScript && document.currentScript.src || '').replace(/[^\/]*$/, '') + 'ocr/'; } catch (e) { return 'ocr/'; } })();
let OCR_LOAD = null;
function loadOcr() {
  if (window.Tesseract) return Promise.resolve();
  if (!OCR_LOAD) OCR_LOAD = new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = OCR_BASE + 'tesseract.min.js'; sc.onload = ok; sc.onerror = () => { OCR_LOAD = null; dgNote('load', { action: 'screenshot reader', message: 'the screenshot reader did not load' }); no(new Error('load')); }; document.head.append(sc); });
  return OCR_LOAD;
}
// Big screenshots are shrunk first (faster). The limit is on the width, so a tall phone screenshot keeps its small print readable.
// A small copy of the screenshot that fits in one sheet cell (limit 50,000 characters). Gets smaller until it fits; '' if it cannot.
async function tinyShot(file) {
  try {
    const bmp = await createImageBitmap(file);
    for (const w of [900, 720, 560, 440, 340]) {
      const k = Math.min(1, w / bmp.width), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
      for (const q of [0.6, 0.45, 0.3]) { const u = c.toDataURL('image/jpeg', q); if (u.length <= 48000) return u; }
    }
  } catch (e) { }
  return '';
}
async function smallImage(file) {
  try {
    const bmp = await createImageBitmap(file), k = Math.min(1, 1500 / bmp.width, 3200 / bmp.height), c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(b => r(b || file), 'image/png'));
  } catch (e) { return file; }
}
// A computer screenshot has the photo beside the details, and the photo reads as junk. On a Facebook-style listing
// (a price with "Listed ... ago" under it) only the words lined up with the price or to its right are kept.
function listingColumn(lines, raw) {
  const words = (lines || []).map(l => (l.words || []).filter(w => w && w.bbox && String(w.text).trim()));
  if (!words.some(ws => /sted\b.*\bago\b/i.test(ws.map(w => w.text).join(' ')))) return raw;
  let price = null;
  words.some(ws => (price = ws.find(w => /^(CA|C)\$ ?\d/.test(w.text))));
  if (!price) return raw;
  const left = price.bbox.x0 - Math.max(12, (price.bbox.y1 - price.bbox.y0) * 0.8);
  return words.map(ws => ws.filter(w => w.bbox.x0 >= left).map(w => w.text).join(' ')).filter(Boolean).join('\n');
}
// A phone screenshot starts with the status bar, then the photo, and the photo reads as junk too. The listing's name sits right above
// its price, lined up on the same left edge, so everything above that block is dropped. Without a price line the text is left as it is.
function startAtTitle(lines, raw) {
  const L = (lines || []).map(l => ({ t: String(l && l.text || '').trim(), b: l && l.bbox })).filter(l => l.t && l.b);
  const pi = L.findIndex(l => PRICE_LINE.test(l.t) && +PRICE_LINE.exec(l.t)[1].replace(/,/g, '') > 1);
  if (pi < 1) return raw;
  const p = L[pi].b, ph = Math.max(12, p.y1 - p.y0); let first = pi;
  for (let j = pi - 1; j >= 0 && pi - j <= 5; j--) {
    const b = L[j].b, below = L[j + 1].b;
    if (Math.abs(b.x0 - p.x0) > Math.max(14, ph * 0.9) || below.y0 - b.y1 > ph * 2.2 || !wordyLine(L[j].t)) break;
    first = j;
  }
  return first === pi ? raw : L.slice(first).map(l => l.t).join('\n');
}
// Page buttons, menus and photo leftovers are thrown away: everything after the listing's own buttons, and any line that is only symbols or stray letters.
const SHOT_END = /^\W{0,4}(mark as (sold|pending|available)|promote now|boost listing|seller information|send seller ?a message|message seller|today'?s picks|similar items)\b/i;
function cleanShot(text) {
  let lines = String(text || '').replace(/\r/g, '').split('\n').map(x => x.trim()).filter(Boolean);
  const end = lines.findIndex((l, i) => i > 1 && SHOT_END.test(l));
  if (end > 0) lines = lines.slice(0, end);
  return lines.filter(l => PRICE_LINE.test(l) || (l.match(/[a-z0-9]/gi) || []).length >= 4 && /[a-z]{3}|\d{2}/i.test(l) && !/^\W*(edit|share|save)\W*$/i.test(l)).join('\n');
}
function shotText(data) {
  const raw = String(data && data.text || ''), col = listingColumn(data && data.lines, raw);
  return col !== raw ? col : startAtTitle(data && data.lines, raw);
}
// Reads one or more screenshots with ONE reader (starting it is the slow part). Returns the text of each, the one with the price and name first.
async function ocrImages(files, onProgress) {
  files = [...files || []];
  if (!files.length || files.length > 6 || files.some(f => !f || !/^image\//.test(f.type || 'image/png') || f.size > 25 * 1024 * 1024)) throw new Error('image');
  // Progress for the screen: which stage, which picture, and how far (0 to 1). It only reports; it never changes what is read.
  let idx = 0; const say = (stage, frac) => { try { if (onProgress) onProgress({ stage: stage, i: idx, n: files.length, frac: frac }); } catch (e) { } };
  say('load', 0);
  await loadOcr();
  const opt = { workerPath: OCR_BASE + 'worker.min.js', corePath: OCR_BASE, langPath: OCR_BASE, workerBlobURL: false, gzip: true, logger: m => { if (m && m.status === 'recognizing text') say('read', m.progress || 0); else if (m && m.status) say('load', m.progress || 0); } };
  let worker = null; try { worker = await window.Tesseract.createWorker('eng', 1, opt); } catch (e) { worker = null; }
  const texts = [];
  try {
    for (const f of files) {
      idx++; say('read', 0);
      const img = await smallImage(f);
      const r = worker ? await worker.recognize(img, {}, { blocks: true, text: true }) : await window.Tesseract.recognize(img, 'eng', opt);
      texts.push(shotText(r && r.data));
    }
  } finally { if (worker) { try { await worker.terminate(); } catch (e) {} } }
  const hasPrice = t => t.split('\n').some(l => PRICE_LINE.test(l.trim()));
  return texts.map((t, i) => ({ t, i })).sort((x, y) => (hasPrice(y.t) ? 1 : 0) - (hasPrice(x.t) ? 1 : 0) || x.i - y.i).map(x => x.t);
}
async function ocrImage(file) { return (await ocrImages([file]))[0]; }
// Scouts only: quietly save the reader's files (about 7 MB, once) a few seconds after sign-in, so the first screenshot does not wait on a download. Skipped on Data Saver or a slow connection.
let OCR_IDLE = false;
function idleOcr() {
  if (OCR_IDLE || S.role !== 'finder' || S.asFinder) return;
  try {
    const c = (navigator && navigator.connection) || {};
    if (c.saveData || /(^|-)(2g|3g)$/.test(String(c.effectiveType || ''))) return;
    OCR_IDLE = true;
    const go = () => ['tesseract.min.js', 'worker.min.js', 'eng.traineddata.gz', 'tesseract-core-simd-lstm.wasm.js'].forEach(f => { try { fetch(OCR_BASE + f).catch(() => { }); } catch (e) { } });
    if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 15000 }); else setTimeout(go, 6000);
  } catch (e) { }
}
const AUTO_LABELS = { model: 'Name', price: 'Price', dev: 'Kind', storageGb: 'Storage', ram: 'RAM', storageType: 'Drive', drives: 'Drive', cpu: 'CPU', gpu1: 'GPU', screenSize: 'Screen', color: 'Color', cond: 'Condition', originalBox: 'Original Box', charger: 'Charger', phone: 'Seller contact', seller: 'Seller name', address: 'Seller address' };
const TYPE_FIELDS = {
  'Phone': [['storageGb', 'Storage (GB)'], ['originalBox', 'Original Box', YN], ['caseIncl', 'Case', YN], ['charger', 'Charger', YN], ['screenCondition', 'Screen Condition']],
  'PC / Laptop': [['ram', 'RAM'], ['cpu', 'CPU (and specs)'], ['gpu1', 'GPU 1 (and specs)'], ['gpu2', 'GPU 2 (and specs)'], ['storageType', 'Storage (SSD, HDD or NVME)'], ['screenSize', 'Screen Size, Hertz'], ['charger', 'Original Charger', YN]],
  'Accessory': [['specs', 'Specs'], ['connectionType', 'Connection Type'], ['includedAccessories', 'Included Accessories']]
};
/* outbox: a lead you press Send on goes into a queue on this device and is sent in the background, so you can start the next one at once. Anything that cannot be sent is kept, with the reason, under Drafts. */
function who() { return S.asFinder || S.finderId || 'me'; }
function lsGet(k, d) { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
function lsSet(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
const outKey = () => 'fp.outbox.' + who(), recentKey = () => 'fp.recent.' + who(), curKey = () => 'fp.cur.' + who();
const OUT = { run: false, sent: 0, again: 0, fixed: 0, why: [], ids: [], dups: [] };
// Links whose send was cut off by a bad connection. The server may have saved them anyway, so a later "Duplicate" for the same link means it arrived, not that the scout sent it twice. Kept on this device so it survives drafts and reloads.
const maybeKey = () => 'fp.maybe.' + who();
const linkKey = u => String(u || '').trim().toLowerCase();
const isMaybe = u => lsGet(maybeKey(), []).indexOf(linkKey(u)) >= 0;
function markMaybe(u) { const a = lsGet(maybeKey(), []).filter(x => x !== linkKey(u)); a.push(linkKey(u)); lsSet(maybeKey(), a.slice(-50)); }
function clearMaybe(u) { lsSet(maybeKey(), lsGet(maybeKey(), []).filter(x => x !== linkKey(u))); }
// Why a lead was not accepted, in words a finder can act on. The script's own message is used when it already says it clearly.
function whyNotSent(j) {
  const e = j && j.error, m = (j && j.message) || '';
  if (e === 'duplicate') return 'Duplicate: this listing was already sent or rejected. Look for a different listing and send that one instead.';
  if (e === 'bad-url') return 'Invalid link: ' + (m || 'that link does not look right.');
  if (e === 'network') return 'The connection dropped, so we could not confirm this lead arrived. Check My leads first: if it is listed there, it was sent and you do not need to send it again.';
  if (e === 'not-json') return 'The server is not answering properly. Try again later, and tell the admin if it keeps happening.';
  if (e === 'server') return 'Server error: something went wrong on our side. Try again, and tell the admin if it keeps happening.';
  return m || 'Could not send' + (e ? ' (error: ' + e + ')' : '') + '. Tell the admin if it keeps happening.';
}
function drawOutbox() {
  const el = $('#outbox'); if (!el) return;
  const left = lsGet(outKey(), []).length;
  el.textContent = '';
  const bits = [];
  if (left) bits.push(msg('warn', 'Sending ' + left + ' lead' + (left === 1 ? '' : 's') + ' in the background. You can keep going.'));
  if (OUT.sent && !left) bits.push(msg('good', OUT.sent + ' lead' + (OUT.sent === 1 ? '' : 's') + ' sent.'));
  if (OUT.again && !left) bits.push(h('div', { class: 'msg warn', role: 'status' }, OUT.again + ' link' + (OUT.again === 1 ? ' was' : 's were') + ' already in My leads, so nothing new was added. ', h('button', { class: 'btn', type: 'button', onclick: () => { OUT.again = 0; drawOutbox(); } }, 'Got it')));
  if (OUT.fixed) bits.push(h('div', { class: 'msg err', role: 'alert' }, OUT.fixed + ' lead' + (OUT.fixed === 1 ? ' needs' : 's need') + ' fixing. ', OUT.why.slice(-OUT.fixed).map(x => h('div', null, x)), h('button', { class: 'btn', type: 'button', onclick: () => { OUT.fixed = 0; OUT.why = []; OUT.ids = []; S.tab = 'drafts'; S.openFind = null; render(); } }, 'Open Drafts')));
  if (OUT.dups.length) bits.push(h('div', { class: 'msg err', role: 'alert' }, h('b', null, 'Rejected as a duplicate. '), whyNotSent({ error: 'duplicate' }), OUT.dups.map(x => h('div', null, x)), h('button', { class: 'btn', type: 'button', onclick: () => { OUT.dups = []; drawOutbox(); } }, 'Got it')));
  bits.forEach(b => el.append(b));
}
function enqueue(item) { const a = lsGet(outKey(), []); a.push(item); lsSet(outKey(), a); drawOutbox(); pump(); }
function rememberRecent(snap) {
  const v = snap.vals || {}; const key = String(v.model || v.qn || '').trim().toLowerCase(); if (!key) return;
  const all = lsGet(recentKey(), []).filter(x => String((x.vals || {}).model || '').trim().toLowerCase() !== key);
  all.unshift({ type: snap.type, dev: snap.dev, vals: Object.assign({}, v, { url: '' }) });
  lsSet(recentKey(), all.slice(0, 25));
}
async function pump() {
  if (OUT.run || !S.token) return;
  OUT.run = true;
  try {
    for (;;) {
      const a = lsGet(outKey(), []), it = a[0];
      if (!it || !S.token) break;
      let j = await api('submit', Object.assign({ sendId: it.id }, it.body));
      const rest = () => lsGet(outKey(), []).filter(x => x.id !== it.id);
      if (j && j.ok) { clearMaybe(it.body.url); lsSet(outKey(), rest()); if (j.again && !it.maybeSent) OUT.again++; else OUT.sent++; rememberRecent(it.snap); drawOutbox(); continue; }   // again: you sent this link before, so nothing new was added
      // "busy" means the script never got the lock, so nothing was saved and nothing was seen: just wait a little and send again. It must not land in Drafts.
      if (j && j.error === 'busy') {
        it.busy = (it.busy || 0) + 1;
        if (it.busy < 6) { lsSet(outKey(), [it].concat(rest())); drawOutbox(); await new Promise(r => setTimeout(r, 3000 * it.busy)); continue; }
      }
      if (j && (j.error === 'network' || j.error === 'not-json')) {
        // Phones often cut a request off when the scout switches to another app (usually to copy the next link). That is not a failed try: keep the lead in the queue and carry on when they are back.
        if (document.hidden) { it.maybeSent = true; markMaybe(it.body.url); lsSet(outKey(), [it].concat(rest())); drawOutbox(); break; }
        it.tries = (it.tries || 0) + 1; it.maybeSent = true; markMaybe(it.body.url);
        // The answer may simply have been lost. Ask first (a quick read that needs no lock) whether the lead is already in My leads, instead of sending it again.
        const seen = await api('check_dup', { url: it.body.url, sendId: it.id }, true);
        if (seen && seen.ok && seen.mine) { clearMaybe(it.body.url); lsSet(outKey(), rest()); OUT.sent++; rememberRecent(it.snap); drawOutbox(); continue; }
        if (it.tries < 4) { lsSet(outKey(), [it].concat(rest())); drawOutbox(); await new Promise(r => setTimeout(r, 2500 * it.tries)); continue; }
      }
      // An earlier try of this very lead may have arrived. A "duplicate" answer after that means it did, so it is sent, not a problem for the scout.
      if (j && j.error === 'duplicate' && it.maybeSent) {
        const c2 = await api('check_dup', { url: it.body.url, sendId: it.id }, true);
        if (c2 && c2.ok && c2.mine) { clearMaybe(it.body.url); lsSet(outKey(), rest()); OUT.sent++; rememberRecent(it.snap); drawOutbox(); continue; }
      }
      if (j && j.error === 'auth') break;                                              // signed out: the queue waits for the next sign-in
      // The server answers ok for a finder's own resend, so "duplicate" here always means someone else (or a rejected lead) has it. Never call that a connection problem.
      if (j && (j.error === 'network' || j.error === 'not-json')) {
        const c = await api('check_dup', { url: it.body.url, sendId: it.id }, true);
        if (c && c.ok && c.mine) { clearMaybe(it.body.url); lsSet(outKey(), rest()); OUT.sent++; rememberRecent(it.snap); drawOutbox(); continue; }
        if (c && c.ok && c.duplicate) j = { ok: false, error: 'duplicate' };
      }
      // A duplicate is refused for good: it is never kept as a draft, there is nothing to fix. The scout is told once and it is gone.
      if (j && j.error === 'duplicate') { clearMaybe(it.body.url); lsSet(outKey(), rest()); OUT.dups.push(String(it.label || it.body.url || 'Lead').slice(0, 60)); noteFailure(j, it); drawOutbox(); continue; }
      clearMaybe(it.body.url);
      const d = Object.assign({}, it.snap, { id: it.id, savedAt: new Date().toISOString(), err: whyNotSent(j) });
      saveDrafts([d].concat(loadDrafts().filter(x => x.id !== it.id))); lsSet(outKey(), rest()); countDrafts(); noteFailure(j, it); OUT.fixed++; OUT.ids.push(it.id); OUT.why.push(String(it.label || 'Lead').slice(0, 60) + ': ' + d.err); drawOutbox();
    }
  } finally { OUT.run = false; drawOutbox(); if (loadDrafts().some(unconfirmed)) setTimeout(recheckDrafts, 8000); }
}
// Why a send failed is kept until it can be told to the script (often there is no connection at that moment).
const failKey = () => 'fp.fails.' + who();
function noteFailure(j, it) { lsSet(failKey(), lsGet(failKey(), []).concat({ reason: String((j && j.error) || 'unknown'), wasAway: document.hidden, tries: it.tries || 1 }).slice(-10)); setTimeout(reportFailures, 5000);
  const why = String((j && j.error) || 'unknown'); if (why !== 'duplicate') dgNote('send', { action: 'submit', message: 'lead not sent: ' + why + (j && j.message ? ' (' + j.message + ')' : ''), tries: it.tries || 1 }); }
async function reportFailures() {
  if (!S.token || S.role !== 'finder' || document.hidden) return;
  const a = lsGet(failKey(), []); if (!a.length) return;
  lsSet(failKey(), a.slice(1));
  const r = await api('send_failed', a[0]).catch(() => null);
  if (r && r.error === 'network') lsSet(failKey(), [a[0]].concat(lsGet(failKey(), []))); else if (a.length > 1) setTimeout(reportFailures, 2000);
}
// The server often saves a lead and only the answer is lost. Those drafts are asked about again later, and cleared once the lead turns out to be in My leads. Nothing is re-sent.
const unconfirmed = d => !!d && (d.err === whyNotSent({ error: 'network' }) || d.err === whyNotSent({ error: 'not-json' }));
let RECHECK = false;
async function recheckDrafts() {
  // Drafts saved as duplicates by an older version are removed: a duplicate can never be sent, so there is nothing to keep.
  if (S.token) { const dm = whyNotSent({ error: 'duplicate' }); if (loadDrafts().some(d => d.err === dm)) { saveDrafts(loadDrafts().filter(d => d.err !== dm)); countDrafts(); if (S.tab === 'drafts') render(); } }
  if (RECHECK || OUT.run || !S.token || document.hidden) return;
  RECHECK = true;
  const tok = S.token, key = draftKey(), found = [];
  try {
    for (const d of loadDrafts().filter(unconfirmed)) {
      const url = String((d.vals || {}).url || '').trim(); if (!url) continue;
      // The fixed sendId only tells the script this is a follow-up (not a scout trying someone else's link), so "mine" means the link really is in this scout's leads.
      const c = await api('check_dup', { url: url, sendId: 'recheck' }, true);
      if (S.token !== tok || draftKey() !== key) return;
      if (!c || (!c.ok && (c.error === 'network' || c.error === 'slow-down'))) break;
      if (!c.ok || !c.mine) continue;
      const now = loadDrafts().find(x => x.id === d.id);
      if (!now || !unconfirmed(now) || linkKey((now.vals || {}).url) !== linkKey(url)) continue;     // edited while we were asking
      if ((lsGet(curKey(), null) || {}).id === d.id) { if (S.sendOpen) continue; lsSet(curKey(), null); }   // never pull the form from under a finger
      saveDrafts(loadDrafts().filter(x => x.id !== d.id)); clearMaybe(url); found.push(d.id);
    }
  } finally { RECHECK = false; }
  if (!found.length) return;
  found.forEach(id => { const i = OUT.ids.indexOf(id); if (i >= 0) { OUT.ids.splice(i, 1); OUT.why.splice(i, 1); OUT.fixed--; } });
  OUT.sent += found.length; clearCache(AFFECTS.submit); drawOutbox();
  if (S.tab === 'drafts') render(); else countDrafts();
}

/* drafts: kept on this device only (nothing is sent until the lead is submitted) */
function draftKey() { return 'fp.drafts.' + (S.asFinder || S.finderId || 'me'); }
function loadDrafts() { try { const a = JSON.parse(localStorage.getItem(draftKey()) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function saveDrafts(a) { try { localStorage.setItem(draftKey(), JSON.stringify(a.slice(0, 30))); return true; } catch (e) { return false; } }
function countDrafts() { const n = loadDrafts().length, t = $$('.tab').find(x => /^Drafts/.test(x.textContent)); if (t) t.textContent = 'Drafts' + (n ? ' (' + n + ')' : ''); }
function draftsScreen(box) {
  const list = loadDrafts();
  box.append(h('h2', null, 'Drafts'), h('p', { class: 'mute' }, 'Saved on this phone or computer only. Open one to finish it.'));
  if (!list.length) { box.append(h('div', { class: 'card mute' }, 'No drafts yet. Anything you type in the Send a lead window is kept here until you send it.')); return; }
  list.forEach(d => {
    const v = d.vals || {};
    const title = v.model || v.qn || (v.url ? v.url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 50) : 'Untitled draft');
    const del = h('button', { class: 'btn bad', type: 'button', onclick: () => { if (del.dataset.sure !== '1') { del.dataset.sure = '1'; del.textContent = 'Really delete?'; return; } saveDrafts(loadDrafts().filter(x => x.id !== d.id)); const c = lsGet(curKey(), null); if (c && c.id === d.id) lsSet(curKey(), null); render(); } }, 'Delete');
    box.append(h('div', { class: 'card' }, h('b', null, title), h('div', { class: 'mute' }, 'Saved ' + fmt(d.savedAt)), d.err ? msg('err', 'Not sent. ' + d.err) : null,
      h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { class: 'btn pri', type: 'button', onclick: () => openDraft(d) }, 'Edit draft'), del)));
  });
}
// The opened draft becomes the form's current lead at once, so leaving or redrawing the form before typing cannot swap it for another one.
function openDraft(d) { lsSet(curKey(), d); S.draft = d; goTab('send'); }
/* ---------- price guide (from the finders' "RESALE NOTES" doc, Price Targets and Add-ons tabs; all prices CAD). To change a target, edit the numbers here. lo/hi are the target range; low:true marks "low priority". ---------- */
const DEFAULT_ITEMS = [
  { n: 'Google Pixel 9', a: ['pixel 9'], lo: 200, hi: 250, low: true, k: 'Phone' },
  { n: 'Google Pixel 10', a: ['pixel 10'], lo: 400, hi: 400, k: 'Phone' },
  { n: 'Google Pixel 9 Pro', a: ['pixel 9 pro'], lo: 350, hi: 400, k: 'Phone' },
  { n: 'Google Pixel 10 Pro', a: ['pixel 10 pro'], lo: 775, hi: 900, low: true, k: 'Phone' },
  { n: 'Google Pixel 9 Pro XL', a: ['pixel 9 pro xl'], lo: 425, hi: 450, k: 'Phone' },
  { n: 'Samsung Galaxy S23', a: ['s23'], lo: 150, hi: 200, k: 'Phone' },
  { n: 'Samsung Galaxy S24', a: ['s24'], lo: 300, hi: 300, k: 'Phone' },
  { n: 'Samsung Galaxy S25', a: ['s25'], lo: 400, hi: 450, k: 'Phone' },
  { n: 'Samsung Galaxy S22 Ultra', a: ['s22 ultra'], lo: 250, hi: 250, k: 'Phone' },
  { n: 'Samsung Galaxy S23 Ultra', a: ['s23 ultra'], lo: 375, hi: 450, k: 'Phone' },
  { n: 'Samsung Galaxy S24 Ultra', a: ['s24 ultra'], lo: 550, hi: 600, k: 'Phone' },
  { n: 'Samsung Galaxy S25 Ultra', a: ['s25 ultra'], lo: 725, hi: 800, low: true, k: 'Phone' },
  { n: 'Samsung Galaxy Z Flip 6', a: ['z flip 6', 'flip 6'], lo: 300, hi: 325, low: true, k: 'Phone' },
  { n: 'Samsung Galaxy Z Flip 7', a: ['z flip 7', 'flip 7'], lo: 400, hi: 425, low: true, k: 'Phone' },
  { n: 'Samsung Galaxy Z Fold 4', a: ['z fold 4', 'fold 4'], lo: 400, hi: 400, low: true, k: 'Phone' },
  { n: 'Microsoft Surface Laptop 3 (i5)', a: ['surface laptop 3 i5'], lo: 200, hi: 200, k: 'PC / Laptop', note: 'Never buy 8GB RAM models.' },
  { n: 'Microsoft Surface Laptop 3 (i7)', a: ['surface laptop 3 i7'], lo: 250, hi: 250, k: 'PC / Laptop', note: 'Never buy 8GB RAM models.' },
  { n: 'Microsoft Surface Laptop 4 (i5)', a: ['surface laptop 4 i5'], lo: 275, hi: 275, k: 'PC / Laptop', note: 'Never buy 8GB RAM models.' },
  { n: 'Microsoft Surface Laptop 4 (i7)', a: ['surface laptop 4 i7'], lo: 325, hi: 325, k: 'PC / Laptop', note: 'Never buy 8GB RAM models.' },
  { n: 'Asus Vivobook 15 (RTX 3050 only)', a: ['vivobook 15'], lo: 450, hi: 475, k: 'PC / Laptop', note: 'RTX 3050 models only. OLED is worth more.' },
  { n: 'RTX 2050 laptop', a: ['rtx 2050'], lo: 300, hi: 350, k: 'PC / Laptop' },
  { n: 'RTX 2060 laptop', a: ['rtx 2060'], lo: 300, hi: 350, k: 'PC / Laptop' },
  { n: 'RTX 2070 laptop', a: ['rtx 2070'], lo: 325, hi: 375, k: 'PC / Laptop' },
  { n: 'RTX 3050 laptop', a: ['rtx 3050'], lo: 400, hi: 450, k: 'PC / Laptop' },
  { n: 'RTX 3060 laptop', a: ['rtx 3060'], lo: 400, hi: 450, k: 'PC / Laptop' },
  { n: 'RTX 3070 laptop', a: ['rtx 3070'], lo: 450, hi: 475, k: 'PC / Laptop' },
  { n: 'RTX 3080 laptop', a: ['rtx 3080'], lo: 450, hi: 500, k: 'PC / Laptop' },
  { n: 'RTX 4050 laptop', a: ['rtx 4050'], lo: 600, hi: 675, k: 'PC / Laptop' },
  { n: 'RTX 4060 laptop', a: ['rtx 4060'], lo: 650, hi: 725, k: 'PC / Laptop' },
  { n: 'MacBook Air M1', a: ['macbook air m1'], lo: 400, hi: 450, k: 'PC / Laptop' },
  { n: 'MacBook Air M2', a: ['macbook air m2'], lo: 525, hi: 600, k: 'PC / Laptop' },
  { n: 'MacBook Pro M1', a: ['macbook pro m1'], lo: 450, hi: 500, k: 'PC / Laptop' },
  { n: 'MacBook Pro M2', a: ['macbook pro m2'], lo: 550, hi: 650, k: 'PC / Laptop' }
];
const DEFAULT_GUIDE = {
  items: DEFAULT_ITEMS,
  cfg: { colorLo: 10, colorHi: 15, storStep: 20, tbLo: 25, tbHi: 45, maxOff: 150 },
  addNotes: ['Higher RAM (16GB is the default; 24GB or 32GB+ is worth more, laptops especially)', 'Clean case', 'Charging cable (OEM or high-wattage is best)', 'OEM fast charger / brick (missing on a laptop lowers the price)', 'Original box (matching IMEI or serial sticker is a plus)', 'Convenient meetup, low travel'],
  deductNotes: ['Missing S Pen', 'Deep screen scratches', 'Weak battery health', 'Carrier locked', 'Heavy travel or hassle', 'Missing charger (gaming laptops especially: significant)']
};
// The live guide comes from the script (you edit it on the Price guide tab); until it loads, or if none is saved, the built-in one above is used.
let G = DEFAULT_GUIDE;
function applyGuide(j) { G = j && j.ok && j.guide && j.guide.items ? j.guide : DEFAULT_GUIDE; }
const normG = t => ' ' + String(t || '').toLowerCase().replace(/[^a-z0-9+ ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
function guideFor(text) {
  const t = normG(text); if (t.trim().length < 2) return null;
  let best = null, bl = 0;
  G.items.forEach(g => g.a.forEach(a => { if (t.indexOf(' ' + a + ' ') >= 0 && a.length > bl) { best = g; bl = a.length; } }));
  if (!best) { // Surface or other models typed without the CPU: offer the i5 line
    G.items.forEach(g => { const base = g.n.toLowerCase().replace(/\s*\(.*\)/, ''); if (/\(/.test(g.n) && t.indexOf(' ' + base + ' ') >= 0 && base.length > bl) { best = g; bl = base.length; } });
  }
  return best;
}
// Match words made from a model name (used when the box is left empty). Same rules as autoWords_() in the script.
function matchWords(name) {
  const paren = (/\(([^)]*)\)/.exec(String(name)) || [])[1] || '';
  const spec = /only/i.test(paren) ? '' : normG(paren).trim();
  const full = normG(String(name).replace(/\([^)]*\)/g, ' ') + ' ' + spec).trim();
  let short = full.replace(/^(?:(?:samsung|galaxy|google|microsoft|asus|apple) )+/, '');
  if (short.length < 2 || /^\d+\+?$/.test(short)) short = full;
  const out = [short];
  if (/\+/.test(short)) out.push(short.replace(/\s*\+/g, ' plus').replace(/\s+/g, ' ').trim());
  const z = /^z (flip|fold) ?(\d+.*)$/.exec(short); if (z) out.push(z[1] + ' ' + z[2]);
  return out.map(x => x.slice(0, 40).trim()).filter(Boolean);
}
/* ---------- bulk add to the price guide ("Add many"): pasted lines become rows to review. Nothing is saved until Save price guide. ---------- */
const BULK_MAX = 200;                                   // same cap as the script's guideClean_
const BULK_KINDS = ['Phone', 'PC / Laptop', 'Accessory'];
const BULK_P = '\\$?\\d[\\d,]*(?:\\.\\d{1,2})?';        // one price: 500, $500, 1,200, 499.99
const BULK_NUM = s => { const n = parseFloat(String(s).replace(/[$,\s]/g, '')); return isNaN(n) ? null : n; };
const BULK_RANGE = new RegExp('^(' + BULK_P + ')\\s*(?:-|–|—|to)\\s*(' + BULK_P + ')$', 'i'), BULK_ONE = new RegExp('^(' + BULK_P + ')$');
// Same idea as guideKind_() in the script, with a few accessory words. '' means "can't tell, ask".
function bulkKindOf(name) {
  if (/\b(airpods?|buds|watch|ipad|tablet|monitor|keyboard|mouse|charger|speaker|console|ps5|xbox|headphones?|earbuds|galaxy tab)\b/i.test(name)) return 'Accessory';
  if (/laptop|macbook|surface|vivobook|thinkpad|chromebook|notebook|desktop|\brtx\b|\bgtx\b|\bpc\b/i.test(name)) return 'PC / Laptop';
  if (/iphone|pixel|galaxy|samsung|oneplus|motorola|\bs\d\d\b|\bz (flip|fold)/i.test(name)) return 'Phone';
  return '';
}
function bulkKindWord(v) {
  const t = String(v || '').trim().toLowerCase();
  return /^phones?$/.test(t) ? 'Phone' : /^(pc|laptop|computer)s?$|^pc ?\/ ?laptop$/.test(t) ? 'PC / Laptop' : /^accessor(y|ies)$/.test(t) ? 'Accessory' : '';
}
// "Samsung Galaxy S26 500-550 low "note"" -> name, lo, hi, low, note. Reads from the end so numbers inside names (S26, Pixel 11) stay in the name.
function bulkTail(s) {
  let t = String(s).trim(), note = '', low = false;
  const q = /["“]([^"”]*)["”]\s*$/.exec(t); if (q) { note = q[1].trim(); t = t.slice(0, q.index).trim(); }
  const l = /(?:^|[\s,;])low(?:\s+priority)?\s*$/i.exec(t); if (l && t.slice(0, l.index).trim()) { low = true; t = t.slice(0, l.index).trim(); }
  const m = new RegExp('(?:^|[\\s,:;])(' + BULK_P + ')(?:\\s*(?:-|–|—|to)\\s*(' + BULK_P + '))?\\s*$', 'i').exec(t);
  let lo = null, hi = null, name = t;
  if (m) {
    const a = BULK_NUM(m[1]), b = m[2] ? BULK_NUM(m[2]) : a;
    if (m[2] || /\$/.test(m[1]) || a >= 30) { lo = a; hi = b; name = t.slice(0, m.index); }   // a bare "11" in "Pixel 11" is a name, not a price
  }
  return { name: name.replace(/[\s,:;\-–—]+$/, '').trim(), lo: lo, hi: hi, low: low, note: note };
}
// existing = models already in the editor: [{ n, a: [match words] }]. Returns one row per pasted line with a status:
// ready (can be added), check (pick the item type first), dup (already there, skipped), bad (could not read it, skipped).
function parseBulkModels(text, existing) {
  const names = new Map(), taken = new Map(), rows = [];
  (existing || []).forEach(x => { names.set(normG(x.n).trim(), x.n); (x.a || []).forEach(w => { const k = normG(w).trim(); if (k && !taken.has(k)) taken.set(k, x.n); }); });
  String(text || '').split(/\r?\n/).forEach((raw, idx) => {
    const line = raw.trim(); if (!line) return;
    const tabbed = raw.indexOf('\t') >= 0, cells = (tabbed ? raw.split('\t') : line.split(/,\s+|\s*;\s*/)).map(c => c.trim());
    if (/^model( name)?$/i.test(cells[0])) return;      // header row copied from the sheet
    let n, lo = null, hi = null, low = false, note = '', kind = '', words = '';
    if (tabbed && cells.length >= 3 && BULK_NUM(cells[1]) !== null && BULK_ONE.test(cells[1])) {   // same column order as the "Finder Price Guide" tab
      n = cells[0]; lo = BULK_NUM(cells[1]); hi = cells[2] === '' ? lo : (BULK_ONE.test(cells[2]) ? BULK_NUM(cells[2]) : null);
      kind = bulkKindWord(cells[3]); words = cells[4] || ''; note = cells[5] || ''; low = /^(yes|y|true|x|1|low)$/i.test(cells[6] || '');
    } else {
      const first = bulkTail(cells[0]); n = first.name; lo = first.lo; hi = first.hi; low = first.low; note = first.note;
      const nums = [];
      cells.slice(1).forEach(c => {
        if (!c) return;
        let m;
        if ((m = BULK_RANGE.exec(c))) nums.push([BULK_NUM(m[1]), BULK_NUM(m[2])]);
        else if (BULK_ONE.test(c)) nums.push([BULK_NUM(c)]);
        else if (bulkKindWord(c)) kind = bulkKindWord(c);
        else if (/^(low( priority)?|yes|y|true|x)$/i.test(c)) low = true;
        else if (n.toLowerCase().indexOf(c.toLowerCase()) >= 0) return;   // a brand column ("Samsung") that is already in the name
        else if (!note) note = c.replace(/^["“]|["”]$/g, '');
      });
      if (lo === null && nums.length) { lo = nums[0][0]; hi = nums[0].length === 2 ? nums[0][1] : (nums[1] && nums[1].length === 1 ? nums[1][0] : lo); }
    }
    const r = { line: idx + 1, n: n, lo: lo, hi: hi, k: '', a: [], low: low, note: String(note).slice(0, 200), status: 'ready', why: '' };
    const bad = why => { r.status = 'bad'; r.why = why; rows.push(r); };
    if (!n) return bad('No model name.');
    if (n.length > 80) return bad('Name is longer than 80 characters.');
    if (lo === null || hi === null) return bad('No price found. Add it like 500-550.');
    if (lo > 20000 || hi > 20000) return bad('Price is over $20,000.');
    if (hi < lo) return bad('High is lower than low.');
    const key = normG(n).trim();
    if (names.has(key)) { r.status = 'dup'; r.why = 'Already in the guide.'; rows.push(r); return; }
    let a = String(words).split(',').map(x => normG(x).trim()).filter(Boolean);
    if (!a.length) a = matchWords(n).filter(x => !taken.has(x));
    if (!a.length || a.every(x => taken.has(x))) {
      const same = taken.get(normG(matchWords(n)[0] || n).trim()) || taken.get(a[0]);
      r.status = 'dup'; r.why = same ? 'Looks like "' + same + '" already in the guide.' : 'Same match words as a model already in the guide.'; rows.push(r); return;
    }
    r.a = a; r.k = kind || bulkKindOf(n);
    if (!r.k) { r.status = 'check'; r.why = 'Pick the item type.'; }
    names.set(key, n); a.forEach(x => taken.set(x, n));
    rows.push(r);
  });
  return rows;
}
function cadR(lo, hi) { return lo === hi ? '$' + lo : '$' + lo + ' to $' + hi; }
const PLACES_KEY = 'fp.places';
function sendForm(closeFn) {
  const box = h('div', { class: 'sp-wrap' }), top = h('div', { class: 'sp-top' });   // top holds notices (daily limit, "brought back", "not sent")
  const st = { type: '', dev: '' };   // nothing is picked until the scout says what they did (step 2)
  const draft = S.draft; S.draft = null;
  let curId = draft ? draft.id : null, wantPick = null;
  let autoMade = !!(draft && draft.auto);        // true when the draft was created by typing, not by the Save draft button
  const out = h('div');
  const dupBox = h('div');
  const url = h('input', { id: 'url', type: 'url', inputmode: 'url', placeholder: 'https://...', autocomplete: 'off', required: true, 'aria-label': 'Link to listing' });
  let dupState = null, badLink = null, lastErr = (draft && draft.err) || '';
  let dupSeq = 0;
  async function checkDup() {
    const my = ++dupSeq;
    dupBox.textContent = ''; dupState = null;
    if (!url.value.trim()) return;
    // Shown only if the check is slow, so the screen never jumps under a finger that is already tapping Send.
    const asked = url.value.trim();
    // Instant answer from this device: a link already in the scout's own list needs no trip to the sheet (the sheet still confirms behind it).
    try { const mine = peek('my_finds'); if (mine && Array.isArray(mine.finds) && mine.finds.some(x => linkKey(x['Listing URL']) === linkKey(asked))) { dupState = false; dupBox.append(msg('good', 'You already sent this link. It is in My leads, so there is nothing more to do.')); paint(); } } catch (e) { }
    // Shown after a quarter of a second (inside the 400 ms limit) so slow checks are never silent, yet quick ones do not flash.
    setTimeout(() => { if (my === dupSeq && dupState === null && !dupBox.firstChild) dupBox.append(h('p', { class: 'mute', 'aria-live': 'polite' }, 'Checking the link... you can keep going.')); }, 250);
    const j = await api('check_dup', { url: asked });
    if (my !== dupSeq || asked !== url.value.trim()) return;
    dupBox.textContent = '';   // a newer check (paste + change both fire) owns the box: no doubled messages
    if (!j.ok) { if (j.error === 'bad-url') badLink = { url: asked, why: whyNotSent(j) }; dupBox.append(msg('err', whyNotSent(j))); paint(); return; }
    dupState = j.duplicate && !j.mine; paint();
    if (dupState === true) { clearTimeout(saveT); if (curId) { saveDrafts(loadDrafts().filter(x => x.id !== curId)); curId = null; autoMade = false; countDrafts(); } }   // a duplicate is never kept as a draft
    if (j.mine && unconfirmed({ err: lastErr })) {
      // The "not sent" draft on screen did arrive: drop it and its red warning, and give a clean form.
      clearTimeout(saveT); if (curId) saveDrafts(loadDrafts().filter(x => x.id !== curId));
      clearMaybe(asked); lsSet(curKey(), null); S.draft = null; SHOWN = ''; render();
      const nb = $('#app'); if (nb) nb.prepend(msg('good', 'Good news: that lead did arrive. It is in My leads, so there is nothing more to do.'));
      return;
    }
    dupBox.append(j.mine ? msg('good', 'You already sent this link. It is in My leads, so there is nothing more to do.') : j.duplicate ? msg('err', whyNotSent({ error: 'duplicate' })) : msg('good', 'Not submitted yet (' + j.site + ').'));
  }
  /* Fill it in for me: three ways to get the details without typing (the link itself, pasted text, a screenshot). Only empty boxes are filled, and filled boxes are marked so the finder can check them. */
  const AUTO = {}, autoOut = h('div', { 'aria-live': 'polite' });
  const setVal = (id, v, got) => {
    const el = $('#' + id, form); if (!el || v == null || v === '' || (String(el.value).trim() && !el.classList.contains('auto'))) return;   // typed boxes are kept; boxes this reader filled earlier can be updated
    if (String(el.value) === String(v)) return;
    if (el.tagName === 'SELECT' && ![...el.options].some(o => o.value === v)) return;
    el.value = v; el.classList.add('auto'); el.addEventListener('input', () => el.classList.remove('auto'), { once: true }); got.push(id);
  };
  function applyAuto() {
    const got = [], A = AUTO;
    if (!$('#noprice', form).checked) setVal('ask', A.price, got);
    askCalc();
    if (st.type === 'sent') { const q = $('#qn', form); if (q && A.model) setVal('qn', (A.model + (A.storageGb && !/\d\s?(gb|tb)/i.test(A.model) ? ' ' + A.storageGb + 'GB' : '')).slice(0, 120), got); guideCalc(); return got; }
    if (A.dev && $('#dev', form) && !$('#dev', form).value) { setVal('dev', A.dev, got); st.dev = A.dev; drawDev(); }
    setVal('model', A.model, got); setVal('color', A.color, got); setVal('cond', A.cond, got); setVal('ph', A.phone, got);
    setVal('bf', A.seller, got); setVal('ml', A.address, got);
    // Computers have one storage box, so the size and the drive type go in together ("1TB SSD"). Two drives go in as "256GB SSD + 1TB HDD".
    if ((A.drives || A.storageGb) && $('#x_storageType', form)) setVal('x_storageType', A.drives || (+A.storageGb % 1024 ? A.storageGb + 'GB' : A.storageGb / 1024 + 'TB') + (A.storageType ? ' ' + A.storageType : ''), got);
    ['storageGb', 'ram', 'storageType', 'cpu', 'gpu1', 'screenSize', 'originalBox', 'charger'].forEach(k => setVal('x_' + k, A[k], got));
    return got;
  }
  // Boxes the reader could not fill get an amber outline until the finder types in them.
  function markMissing() {
    $$need().forEach(el => el.classList.remove('need'));
    const ids = st.type === 'sent' ? ['qn', 'ask'] : ['dev', 'model', 'ask', 'color', 'cond', 'x_storageGb', 'x_ram', 'x_storageType', 'x_cpu', 'x_gpu1'];
    const names = [];
    ids.forEach(id => {
      const el = $('#' + id, form); if (!el || el.disabled || String(el.value).trim()) return;
      el.classList.add('need'); el.addEventListener('input', () => el.classList.remove('need'), { once: true }); el.addEventListener('change', () => el.classList.remove('need'), { once: true });
      names.push(AUTO_LABELS[id.replace('x_', '')] || { ask: 'Price', qn: 'Name' }[id]);
    });
    return names;
  }
  const $$need = () => [...form.querySelectorAll('.need')];
  // The last automatic read, kept so a scout can report a bad one: the listing text, what we read, what they corrected it to and a small copy of the screenshot.
  let LASTREAD = null;
  const reportBox = h('div');
  function reportBtn() {
    reportBox.textContent = '';
    if (!LASTREAD || !LASTREAD.text) return;
    const b = h('button', { type: 'button', class: 'btn', onclick: async () => {
      b.disabled = true; b.textContent = 'Sending...';
      let corrected = {}; try { const sn = snapshot(); corrected = sn.vals; } catch (e) { }
      const shot = LASTREAD.files && LASTREAD.files[0] ? await tinyShot(LASTREAD.files[0]) : '';
      const j = await api('report_read', { kind: LASTREAD.kind, rawText: LASTREAD.text, readAs: JSON.stringify(LASTREAD.parsed || {}), correctedTo: JSON.stringify(corrected), screenshot: shot });
      reportBox.textContent = ''; reportBox.append(j && j.ok ? msg('good', 'Thanks. The listing text and a small copy of your screenshot were sent to the admin so the reader can be fixed.') : msg('err', 'Could not send the report. Try again in a moment.'));
    } }, 'Report a bad read');
    reportBox.append(b, h('div', { class: 'mute' }, 'Fix the boxes first if you can, then tap this. It sends the listing text, a small copy of your screenshot and what you changed. Cover anything private in the screenshot first.'));
  }
  function absorb(parsed, source) {
    LASTREAD = { kind: /screenshot/i.test(source) ? 'screenshot' : /text/i.test(source) ? 'text' : 'link', text: paste.value, parsed: parsed };
    const keys = Object.keys(parsed || {}), fieldKeys = keys.filter(k => AUTO_LABELS[k]);
    keys.forEach(k => {
      if (k === 'flags' || k === 'notes') { const have = AUTO[k] || []; AUTO[k] = have.concat((parsed[k] || []).filter(x => !have.includes(x))); }
      else if (AUTO[k] == null || /text/i.test(source)) AUTO[k] = parsed[k];   // pasted text is an explicit ask, so it replaces an earlier read
    });
    const got = applyAuto();
    autoOut.textContent = '';
    if (!keys.length) { autoOut.append(msg('warn', 'Could not find any details in that. You can fill them in yourself, or try another way.')); reportBtn(); autoOut.append(reportBox); return; }
    const IDNAME = { ask: 'Price', qn: 'Name', bf: 'Seller name', ph: 'Seller contact', ml: 'Seller address' };
    const names = got.map(id => IDNAME[id] || AUTO_LABELS[id.replace(/^x_/, '')]).filter((x, i, a) => x && a.indexOf(x) === i);   // only boxes that really changed
    if (names.length) autoOut.append(msg('good', source + ' Filled in: ' + names.join(', ') + '. Please check the green boxes.' + (st.type === 'sent' ? ' The other details are only needed if you negotiated.' : '')));
    if (!names.length && fieldKeys.length) autoOut.append(msg('warn', 'Nothing changed: the boxes you typed in were kept.'));
    const miss = markMissing();
    if (miss.length) autoOut.append(msg('warn', 'Not found: ' + miss.join(', ') + '. Those boxes are outlined in amber. Fill them in if the listing says.'));
    // Warnings come from the finder's own checklist (shop, repaired, money up front, brand new account). They never block sending.
    if (AUTO.flags && AUTO.flags.length) autoOut.append(h('div', { class: 'msg warn', role: 'status' }, h('b', null, 'Check before you send'), h('ul', { style: 'margin:4px 0 0;padding-left:18px' }, ...AUTO.flags.map(x => h('li', null, x)))));
    if (AUTO.notes && AUTO.notes.length) autoOut.append(h('div', { class: 'mute', style: 'margin-top:6px' }, AUTO.notes.join(' ')));
    reportBtn(); autoOut.append(reportBox);
  }
  async function readLink(manual) {
    let done = false; setTimeout(() => { if (!done && !autoOut.firstChild) autoOut.append(h('p', { class: 'mute' }, 'Reading the link...')); }, 250);   // only when slow: no jump under the finger
    const j = await api('link_preview', { url: url.value.trim() }); done = true;
    autoOut.textContent = '';
    if (j.ok && j.url && j.url !== url.value.trim()) { url.value = j.url; await checkDup(); }
    if (!j.ok || !j.found) {
      // Only Facebook links are known to be unreadable. For any other site stay quiet unless the scout pressed "Read my link", so nothing jumps under their finger while they type.
      const fb = /(^|\.)facebook\.com\//i.test(url.value.trim().replace(/^https?:\/\//i, ''));
      if (j.ok && (fb || manual)) autoOut.append(msg('warn', (j.shareLink ? 'Share link accepted, but its details cannot be read. ' : fb ? 'Facebook does not let us read the link. ' : 'We could not read details from this link. ') + 'No problem: paste the listing text or add a screenshot below.'));
      return;
    }
    absorb(parseListingText([j.title, j.price ? '$' + j.price : '', j.description].filter(Boolean).join('\n')), 'Read from the link.');
  }
  // Pasting what Facebook's share button copies (words plus a link) leaves just the link in the box.
  const tidyUrl = () => { const m = /https:\/\/[^\s<>"']+/i.exec(url.value); if (m) url.value = m[0]; };
  async function onUrl() {
    tidyUrl();
    const v = url.value.trim();
    if (/^https:\/\/(www\.|m\.)?facebook\.com\/share\//i.test(v)) {
      autoOut.textContent = ''; autoOut.append(h('p', { class: 'mute' }, 'Opening the share link...'));
      const j = await api('link_preview', { url: v });
      autoOut.textContent = '';
      if (j.ok && j.url) { url.value = j.url; }
      else if (j.ok && j.shareLink) { await checkDup(); if (dupState === false) autoOut.append(msg('good', 'Share link accepted. You can send it as is. To fill in details, paste the listing text or add a screenshot below.')); return; }
    }
    // Both at once: the details start filling in while the duplicate check runs (it only fills empty boxes, so nothing is lost if the link turns out taken).
    await Promise.all([checkDup(), readLink()]);
  }
  url.addEventListener('change', onUrl);
  url.addEventListener('input', () => { dupState = null; dupBox.textContent = ''; });
  url.addEventListener('paste', () => setTimeout(() => url.dispatchEvent(new Event('change')), 60));
  const paste = h('textarea', { id: 'paste', rows: '3', placeholder: 'Paste the listing text here (title, price, description), or press Ctrl+V to paste a screenshot', 'aria-label': 'Paste the listing text or a screenshot' });
  const shotIn = h('input', { type: 'file', accept: 'image/*', multiple: true, id: 'shot', class: 'sr', tabindex: '-1', onchange: e => { const fl = [...e.target.files || []]; if (fl.length) readShot(fl); e.target.value = ''; } });
  const autoCard = h('div', { class: 'card' }, h('b', null, 'Fill it in for me'), h('div', { class: 'mute' }, 'Skip the typing. We read the link by ourselves when we can. If not, paste the listing text or add a screenshot of it. A screenshot of the top of the listing (name and price) works best. If the details run on, add a second one.'),
    paste, h('div', { class: 'row', style: 'margin-top:8px' },
      h('button', { type: 'button', class: 'btn', onclick: () => absorb(parseListingText(paste.value), 'Read your text.') }, 'Fill from text'),
      h('button', { type: 'button', class: 'btn', onclick: () => { if (url.value.trim()) readLink(true); else { autoOut.textContent = ''; autoOut.append(msg('err', 'Paste the link first.')); } } }, 'Read my link'),
      h('button', { type: 'button', class: 'btn', onclick: () => shotIn.click() }, 'Add a screenshot'), shotIn), autoOut);
  // Ctrl+V (or long-press Paste) of a copied picture or screenshot works in the box too. Pasted text still goes in as normal text.
  paste.addEventListener('paste', e => {
    const cd = e.clipboardData; if (!cd) return;
    let imgs = [...cd.files || []].filter(f => /^image\//.test(f.type));
    if (!imgs.length) imgs = [...cd.items || []].filter(i => i.kind === 'file' && /^image\//.test(i.type)).map(i => i.getAsFile()).filter(Boolean);
    if (!imgs.length) return;
    e.preventDefault();
    readShot(imgs.slice(0, 6));
  });
  async function readShot(files) {
    files = [].concat(files);
    // A real progress bar (not just words) from the first moment, so a long read never looks stuck.
    const lab = h('p', { class: 'mute', 'aria-live': 'polite' }, 'Getting the reader ready...'), bar = h('progress', { max: '100', 'aria-label': 'Reading progress' });
    autoOut.textContent = ''; autoOut.append(lab, bar);
    const onProg = p => {
      if (!lab.isConnected) return;
      if (p.stage === 'load' && !p.i) { lab.textContent = 'Getting the reader ready...'; bar.removeAttribute('value'); return; }
      lab.textContent = 'Reading ' + (p.n > 1 ? 'screenshot ' + p.i + ' of ' + p.n : 'the screenshot') + '...';
      bar.value = Math.round(100 * ((p.i - 1) + (p.stage === 'read' ? p.frac : 0)) / p.n);
    };
    try {
      const text = (await window.FinderApp.ocrMany(files, onProg)).map(cleanShot).join('\n');
      paste.value = text; absorb(parseListingText(text), files.length > 1 ? 'Read from the screenshots.' : 'Read from the screenshot.'); if (LASTREAD) LASTREAD.files = files;
    } catch (e) { autoOut.textContent = ''; autoOut.append(msg('err', files.length > 6 ? 'Add up to 6 screenshots at a time.' : 'Could not read that screenshot. Try a clearer one, or paste the text.')); }
  }
  const f = (id, label, props) => h('div', null, h('label', { for: id }, label), h('input', Object.assign({ id: id, maxlength: '300' }, props || {})));
  const sel = (id, label, opts) => h('div', null, h('label', { for: id }, label), h('select', { id: id }, ...opts.map(o => h('option', { value: o }, o || 'Choose...'))));
  const typeBox = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': 'Listing type' }, h('i', { class: 'seg-thumb', 'aria-hidden': 'true' })), typeNote = h('div', { class: 'mute seg-note', 'aria-live': 'polite' });
  const SHORT = { sent: 'Sent', negotiated: 'Negotiated', delivered: 'Delivery' };
  const extra = h('div');
  const slotBox = h('div');
  const placeBox = h('div');
  let placeSeq = 0, placeT = null;
  const quickPlaces = () => ['3060 Artesian Dr, Mississauga, ON'].concat(lsGet(recentKey(), []).map(r => (r.vals || {}).ml || '')).filter((x, i, a) => x && a.indexOf(x) === i).slice(0, 5);
  // Suggestions come from Google Maps (searched around the GTA), so a short name or partial address is enough. Tapping one fills the full address and checks the times at once.
  function showPlaces(list, label) {
    placeBox.textContent = '';
    if (!list.length) return;
    if (label) placeBox.append(h('div', { class: 'mute' }, label));
    list.forEach(a => placeBox.append(h('button', { type: 'button', class: 'btn', style: 'display:block;width:100%;text-align:left;margin:4px 0', onclick: () => { const e = $('#ml', extra); e.value = a; placeBox.textContent = ''; autosave(); checkTimes(); } }, a)));
  }
  function suggestNow() {
    const e = $('#ml', extra); if (!e) return;
    const t = e.value.trim(), my = ++placeSeq;
    if (t.length < 3) { showPlaces(quickPlaces(), t ? '' : 'Quick picks'); return; }
    api('suggest_places', { text: t }).then(j => { if (my !== placeSeq || !j.ok) return; showPlaces(j.places.filter(a => a !== t), j.places.length ? 'Tap the right one' : 'No match yet: keep typing or add the street and city.'); }).catch(() => { });
  }
  let slotData = null, pick = { d: '', t: '' };
  let seq = 0;
  // Safe places first: police station, then busy public places. Tapping one fills #ml and checks the times; "Somewhere else" reveals the address box with a warning.
  const chipBox = h('div');
  let places = [], other = false, selPlace = '';
  const mlVal = () => ((($('#ml', extra)) || {}).value || '').trim();
  const placeFor = v => places.find(p => p.name === selPlace && selPlace) || places.find(p => v && v.toLowerCase().startsWith(p.address.toLowerCase().slice(0, 12)));
  function drawChips() {
    chipBox.textContent = '';
    const v = mlVal(), m = !other && placeFor(v), isOther = other || (!m && (!!v || !places.length)), ml = $('#ml', extra);
    if (ml && ml.parentNode) ml.parentNode.style.display = isOther ? '' : 'none';
    const chk = $('#chk', extra); if (chk) chk.parentNode.style.display = isOther || !places.length ? '' : 'none';
    if (places.length) {
      chipBox.append(h('h4', { style: 'margin:4px 0' }, 'Pick a meetup time'), h('div', { class: 'mute' }, 'Police stations and busy public places only.'));
      const row = h('div', { class: 'row', role: 'group', 'aria-label': 'Meetup place', style: 'flex-wrap:wrap;gap:8px;margin:8px 0' });
      places.forEach(p => row.append(h('button', { type: 'button', class: 'btn' + (m && m.name === p.name ? ' pri' : ''), 'aria-pressed': String(!!(m && m.name === p.name)), onclick: () => {
        other = false; selPlace = p.name; const e = $('#ml', extra); e.value = p.address; placeBox.textContent = ''; autosave(); drawChips(); checkTimes(); } },
        p.name, p.kind === 'police' ? h('span', { class: 'sc-tag', style: 'margin-left:6px' }, 'Safest') : null)));
      row.append(h('button', { type: 'button', class: 'btn' + (isOther ? ' pri' : ''), 'aria-pressed': String(isOther), onclick: () => {
        other = true; selPlace = ''; const e = $('#ml', extra); if (placeFor(e.value.trim())) e.value = ''; slotBox.textContent = ''; slotData = null; pick = { d: '', t: '' }; drawChips(); paint(); e.focus(); } }, 'Somewhere else'));
      chipBox.append(row);
      chipBox.append(isOther ? msg('warn', 'Not recommended. Meeting somewhere private is riskier and more likely to be rejected. Pick a police station or busy public place if you can.') : msg('good', 'Good choice. Police stations and busy public places are the safest for both of you.'));
    }
  }
  function initPlace() {
    const e = $('#ml', extra);
    if (e && places.length && !e.value.trim() && !other) { selPlace = places[0].name; e.value = places[0].address; autosave(); drawChips(); checkTimes(); return; }
    drawChips();
  }
  // The safe meetup places only change with a script update, so this device keeps them for a day instead of asking every time the form opens.
  const savedPlaces = lsGet(PLACES_KEY, null);
  if (savedPlaces && Date.now() - savedPlaces.t < 864e5 && Array.isArray(savedPlaces.places) && savedPlaces.places.length) { places = savedPlaces.places; setTimeout(initPlace, 0); }
  else api('meet_places').then(j => { places = (j && j.ok && j.places) || []; if (places.length) lsSet(PLACES_KEY, { t: Date.now(), places: places }); initPlace(); }).catch(() => drawChips());
  async function checkTimes() {
    const my = ++seq;
    slotBox.textContent = ''; slotData = null; pick = { d: '', t: '' };
    const loc = ($('#ml', extra) || {}).value || '';
    if (!loc.trim()) { slotBox.append(msg('err', 'Enter the meetup location or address first.')); return; }
    slotBox.append(h('p', { class: 'mute', role: 'status' }, 'Checking the drive and the open times... (up to about 10 seconds)'), h('div', { class: 'skel', style: 'height:44px;border-radius:12px;margin:6px 0' }), h('div', { class: 'skel', style: 'height:64px;border-radius:12px' }));
    const j = await api('meet_slots', { location: loc.trim() });
    if (my !== seq) return;
    slotBox.textContent = '';
    if (!j.ok) { slotBox.append(msg('err', j.message || 'Could not check the times.')); return; }
    slotData = j;
    const mlEl = $('#ml', extra); if (j.place && mlEl && mlEl.value.trim() === loc.trim()) { mlEl.value = j.place; autosave(); }
    if (j.place && j.place !== loc.trim()) slotBox.append(h('p', { class: 'mute' }, 'Using this address: ' + j.place));
    slotBox.append(h('p', { class: 'mute' }, 'About ' + j.travel.minutes + ' min drive' + (j.travel.estimated ? ' (estimated, including rush hour)' : '') + '.'));
    if (j.far && j.far.known && j.far.over) slotBox.append(msg('warn', 'This is about ' + j.far.minutes + ' minutes from the usual spot. Meetups more than ' + j.far.limit + ' minutes away have a higher chance of being rejected.'));
    const dates = Object.keys(j.slots).sort().filter(d => j.slots[d] && j.slots[d].length);
    if (!dates.length) { slotBox.append(msg('err', 'No open times in the next two weeks for that place. Try another place, or check back tomorrow.')); return; }
    pick = { d: '', t: '' };
    let showAll = false;
    const soon = h('div', { class: 'sc-soon' }), strip = h('div', { class: 'sc-strip', role: 'group', 'aria-label': 'Day' }), times = h('div'), chosen = h('p', { class: 'mute', id: 'chosen' }, 'Tap a time.');
    const dObj = k => new Date(k + 'T12:00:00'), ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const dShort = k => dObj(k).toLocaleDateString([], { weekday: 'short' });
    const choose = (d, t) => { pick = { d, t }; drawStrip(); drawTimes(); drawSoon(); if (t) { const sel = $('.slot[aria-pressed=true]', slotBox); if (sel) sel.scrollIntoView({ block: 'nearest' }); } paint(); autosave(); };
    const first3 = [];
    dates.forEach(d => j.slots[d].forEach(t => { if (first3.length < 3 && /:(00|30)$/.test(t)) first3.push([d, t]); }));
    function drawSoon() {
      soon.textContent = '';
      first3.forEach(([d, t]) => soon.append(h('button', { type: 'button', class: 'slot', 'aria-pressed': String(pick.d === d && pick.t === t), onclick: () => choose(d, t) }, h('b', null, fmtT(t)), h('small', null, d === ymd(new Date()) ? 'Today' : dShort(d) + ' ' + dObj(d).toLocaleDateString([], { month: 'short', day: 'numeric' })))));
    }
    function drawStrip() {
      strip.textContent = '';
      const start = new Date(); start.setHours(12, 0, 0, 0);
      for (let i = 0; i < 14; i++) {
        const dd = new Date(start.getTime() + i * 864e5), k = ymd(dd), n = (j.slots[k] || []).length;
        strip.append(h('button', { type: 'button', class: 'sc-d', disabled: !n, 'aria-pressed': String(pick.d === k), 'aria-label': n ? fmtD(k) + ', ' + n + ' open times' : fmtD(k) + ', closed', onclick: () => choose(k, '') },
          h('small', null, i === 0 ? 'Today' : dShort(k)), h('b', null, String(dd.getDate())), h('small', null, n ? String(n) : 'Closed')));
      }
    }
    function drawTimes() {
      times.textContent = '';
      if (!pick.d) { chosen.textContent = 'Tap a time above, or pick a day.'; return; }
      chosen.textContent = pick.t ? 'Meetup: ' + fmtD(pick.d) + ' at ' + fmtT(pick.t) : 'Now tap a time on ' + fmtD(pick.d) + '.';
      const open = j.slots[pick.d] || [], isHalf = t => /:(00|30)$/.test(t), openHalf = open.filter(isHalf);
      const fine = showAll || !openHalf.length || (pick.t && !isHalf(pick.t)), list = fine ? open : openHalf, wk = [0, 6].includes(dObj(pick.d).getDay());
      const band = t => { const hr = parseInt(t.slice(0, 2), 10); return wk ? (hr < 12 ? 'Morning' : hr < 17 ? 'Afternoon' : 'Evening') : (hr < 11 ? 'Before work' : hr < 15 ? 'Lunch' : 'After work'); };
      const groups = []; list.forEach(t => { const b = band(t); let g = groups.find(x => x[0] === b); if (!g) groups.push(g = [b, []]); g[1].push(t); });
      const wrap = h('div', { role: 'group', 'aria-label': 'Times' });
      groups.forEach(([b, ts]) => wrap.append(h('div', { class: 'band' }, h('div', { class: 'bl' }, b), h('div', { class: 'slots' }, ts.map(t => h('button', { type: 'button', class: 'slot', 'aria-pressed': String(pick.t === t), onclick: () => choose(pick.d, t) }, fmtT(t)))))));
      times.append(wrap);
      if (openHalf.length && open.length > openHalf.length) times.append(h('button', { type: 'button', class: 'btn', onclick: () => { showAll = !showAll; drawTimes(); } }, showAll ? 'Show fewer times' : 'Show every 15 min'));
    }
    drawSoon(); drawStrip(); drawTimes();
    if (wantPick && wantPick.d && j.slots[wantPick.d]) {
      pick = { d: wantPick.d, t: j.slots[wantPick.d].indexOf(wantPick.t) >= 0 ? wantPick.t : '' };
      drawSoon(); drawStrip(); drawTimes();
    }
    wantPick = null;
    slotBox.append(h('div', { class: 'mute', style: 'margin-top:8px' }, 'Soonest times'), soon, h('div', { class: 'mute' }, 'Or pick a day'), strip, chosen, times);
    paint();
  }
  /* price guide panel: target range for the model typed, plus add-ons that raise the offer room */
  const guideBox = h('div');
  const GS = { color: false, stor: 0, touched: {} };
  let gcur = null;
  const modelText = () => { const e = $(st.type === 'sent' ? '#qn' : '#model', form); return e ? e.value : ''; };
  const askMsg = h('div', { id: 'askmsg', role: 'status' }), askHint = h('div', { class: 'mute' });
  const askValue = () => { const e = $('#ask', form); const t = e ? String(e.value).replace(/[$,\s]/g, '') : ''; return /^\d+(\.\d{1,2})?$/.test(t) ? parseFloat(t) : NaN; };
  // At or under target, within the negotiating range (target + the admin's "most a finder may ask off"), or above it. It never blocks sending.
  function askCalc() {
    askHint.textContent = 'You can send listings up to $' + G.cfg.maxOff + ' over target.';
    askMsg.textContent = '';
    const ask = askValue(), np = $('#noprice', form);
    if (!gcur || isNaN(ask) || (np && np.checked)) return;
    const over = ask - topPrice();
    askMsg.append(over <= 0 ? msg('good', 'Great price, at or under target.')
      : over <= G.cfg.maxOff ? msg('good', 'Good to send, within negotiating range.')
        : msg('warn', 'Likely too high. You can still send it.'));
  }
  // The top of the target range for the model, with the ticked add-ons.
  function topPrice() {
    const C = G.cfg; let hi = gcur.hi;
    if (GS.color) hi += C.colorHi;
    if (GS.stor > 0) hi += C.storStep * Math.min(GS.stor, 3);
    if (GS.stor >= 3) hi += C.tbHi;
    return hi;
  }
  function guideCalc() {
    askCalc();
    const g = gcur, r = $('#gr', guideBox); if (!g || !r) return;
    let lo = g.lo, hi = g.hi;
    const C = G.cfg;
    if (GS.color) { lo += C.colorLo; hi += C.colorHi; }
    if (GS.stor > 0) { lo += C.storStep * Math.min(GS.stor, 3); hi += C.storStep * Math.min(GS.stor, 3); }
    if (GS.stor >= 3) { lo += C.tbLo; hi += C.tbHi; }
    r.textContent = '';
    r.append(h('div', null, h('b', null, 'Offer room with these add-ons: ' + cadR(lo, hi))));
    const num = id => { const e = $('#' + id, form); const v = e ? parseFloat(String(e.value).replace(/[$,\s]/g, '')) : NaN; return isNaN(v) ? null : v; };
    const ask = num('ask'), red = num('price');
    if (ask !== null) r.append(h('div', { class: 'mute' }, 'You can ask for at most $' + G.cfg.maxOff + ' off, so the lowest you can negotiate to is $' + Math.max(0, Math.round(ask - G.cfg.maxOff)) + '.'));
    if (red !== null) r.append(h('div', { class: red > hi ? 'msg warn' : 'mute' }, 'Price reduced to $' + red + (red > hi ? ': this is $' + Math.round(red - hi) + ' above your offer room. Check with me before agreeing.' : ': within your offer room.')));
  }
  function guideAuto() {
    const c = $('#color', form), sv = $('#x_storageGb', form);
    if (c && !GS.touched.color && c.value.trim()) { GS.color = !/^(space |midnight |graphite |phantom )?(black|gr[ae]y|silver)\b/i.test(c.value.trim()); const cb = $('#g_color', guideBox); if (cb) cb.checked = GS.color; }
    if (sv && !GS.touched.stor && sv.value.trim()) { const n = parseFloat(sv.value), tb = /tb/i.test(sv.value) ? 1024 : n; if (!isNaN(tb)) { GS.stor = tb >= 1000 ? 3 : tb >= 512 ? 2 : tb >= 256 ? 1 : 0; const se = $('#g_stor', guideBox); if (se) se.value = String(GS.stor); } }
  }
  function drawGuide() {
    const g = guideFor(modelText());
    if (!g) { guideBox.textContent = ''; gcur = null; askCalc(); return; }
    if (g !== gcur) {
      gcur = g; GS.color = false; GS.stor = 0; GS.touched = {};
      const li = arr => h('ul', { style: 'margin:4px 0 0;padding-left:20px' }, arr.map(x => h('li', { class: 'mute' }, x)));
      guideBox.textContent = '';
      guideBox.append(h('div', { class: 'card' }, h('h3', { style: 'margin-top:0' }, 'Price guide: ' + g.n),
        h('div', null, 'Target: ', h('b', null, cadR(g.lo, g.hi)), g.low ? ' (low priority)' : ''), g.note ? h('div', { class: 'mute' }, g.note) : null,
        h('h3', null, 'Add-ons (room to offer more)'),
        h('label', { class: 'opt' }, h('input', { type: 'checkbox', id: 'g_color', onchange: e => { GS.color = e.target.checked; GS.touched.color = true; guideCalc(); } }), h('span', null, 'Non-standard color (anything but black or grey), phones especially: +' + cadR(G.cfg.colorLo, G.cfg.colorHi).replace(' to ', ' to +'))),
        g.k === 'Phone' ? h('div', null, h('label', { for: 'g_stor' }, 'Storage (128GB is the default)'), h('select', { id: 'g_stor', onchange: e => { GS.stor = parseInt(e.target.value, 10); GS.touched.stor = true; guideCalc(); } },
          [['0', '128GB or less'], ['1', '256GB: +$' + G.cfg.storStep], ['2', '512GB: +$' + 2 * G.cfg.storStep], ['3', '1TB or more: +$' + 3 * G.cfg.storStep + ', and ' + cadR(G.cfg.tbLo, G.cfg.tbHi) + ' more']].map(([v, t]) => h('option', { value: v }, t)))) : null,
        h('div', { class: 'mute', style: 'margin-top:8px' }, 'Also worth more (no fixed amount, use your judgment):'), li(G.addNotes),
        h('h3', null, 'Deductions to look for'), li(G.deductNotes.filter(x => g.k === 'Phone' || !/S Pen|Carrier/.test(x))),
        h('div', { id: 'gr', 'aria-live': 'polite', style: 'margin-top:10px' })));
      guideAuto();
    }
    guideCalc();
  }
  const devBox = h('div');
  // What was typed in the negotiated boxes is remembered while they are off screen (listing type or item type switched).
  let kept = {};
  const grab = () => [extra, devBox].forEach(box_ => $$('input,select,textarea', box_).forEach(e => { if (e.id && e.id.slice(0, 2) !== 'g_') kept[e.id] = e.value; }));
  const putBack = box_ => $$('input,select,textarea', box_).forEach(e => { if (kept[e.id]) e.value = kept[e.id]; });
  function drawDev() {
    grab(); devBox.textContent = '';
    const flds = TYPE_FIELDS[st.dev] || [];
    devBox.append(h('div', { class: 'fields' }, ...flds.map(([k, l, o]) => o ? sel('x_' + k, l + ' (optional)', o) : f('x_' + k, l + ' (optional)'))));
    putBack(devBox);
  }
  function drawExtra() {
    grab(); extra.textContent = '';
    const q = $('#quick', box); if (q) q.style.display = st.type === 'sent' ? '' : 'none';
    if (!st.type) return;
    if (st.type === 'sent') { askBox.after(guideBox); drawGuide(); applyAuto(); return; }
    extra.append(h('div', { class: 'fields' }, h('h3', null, 'Negotiated details'),
      sel('dev', 'What kind of item is it?', ['', 'Phone', 'PC / Laptop', 'Accessory']),
      f('model', 'Model', { placeholder: 'Exact model', list: 'models' }), f('price', 'Price reduced to ($)', { inputmode: 'decimal' }),
      f('bf', 'Seller name'), f('ph', 'Seller phone or email (any format)', { inputmode: 'tel' }),
      f('ml', 'Meetup location / address (or the seller address if at their place)', { autocomplete: 'off', placeholder: 'Start typing: a place, street or address' }), h('div', { class: 'wide' }, chipBox, placeBox,
      h('div', { style: 'margin-top:8px' }, h('button', { class: 'btn', type: 'button', id: 'chk', onclick: checkTimes }, 'Check meetup times')), slotBox),
      f('color', 'Color (optional)'), sel('cond', 'Condition (optional)', CONDS), h('div', { class: 'wide' }, devBox)));
    guideBox.className = 'wide';
    $('#price', extra).parentNode.after(guideBox);
    putBack(extra);
    if (st.dev) { $('#dev', extra).value = st.dev; drawDev(); }
    $('#dev', extra).addEventListener('change', e => { st.dev = e.target.value; drawDev(); });
    $('#ml', extra).addEventListener('change', () => { if ($('#ml', extra).value.trim()) checkTimes(); });
    $('#ml', extra).addEventListener('input', () => { slotBox.textContent = ''; slotData = null; pick = { d: '', t: '' }; clearTimeout(placeT); placeT = setTimeout(suggestNow, 300); });
    $('#ml', extra).addEventListener('focus', () => { if (!$('#ml', extra).value.trim()) suggestNow(); });
    initPlace();
    drawGuide(); applyAuto();
  }
  LISTING.forEach(([k, t, d]) => typeBox.append(h('label', { class: 'seg-b', title: t }, h('input', { type: 'radio', name: 'lt', value: k, 'aria-label': t, onchange: () => { st.type = k; const was = { d: pick.d, t: pick.t }; drawExtra(); if (k !== 'sent' && kept.ml && kept.ml.trim()) { wantPick = was.d ? was : wantPick; checkTimes(); } paint(); } }), h('span', null, SHORT[k] || t))));
  const dbKey = () => 'fp.db.' + who() + '.' + new Date().toLocaleDateString('en-CA');
  const db = h('input', { type: 'checkbox', id: 'db', checked: !!lsGet(dbKey(), false), onchange: () => lsSet(dbKey(), db.checked ? true : null) });
  const noPrice = h('input', { type: 'checkbox', id: 'noprice', onchange: () => syncPrice() });
  const askBox = h('div', { id: 'askbox' }, f('ask', 'Asking price ($)', { inputmode: 'decimal' }), askHint, askMsg, h('label', { class: 'opt' }, noPrice, h('span', null, 'No price listed')));
  function syncPrice() { const e = $('#ask', form); e.disabled = noPrice.checked; if (noPrice.checked) { e.classList.remove('need'); e.value = ''; } askCalc(); }   // ticking the box empties the price so no stale number is left
  const why = h('div', { class: 'mute sp-why', 'aria-live': 'polite' });
  const submit = h('button', { class: 'btn sp-send', type: 'submit', 'data-tone': 'f' }, h('i', { class: 'sp-fill', 'aria-hidden': 'true' }), h('span', null, 'Send lead'));
  const snapshot = () => {
    grab();
    const vals = Object.assign({}, kept);
    $$('input,select,textarea', form).forEach(e => { if (e.id && e.type !== 'checkbox' && e.type !== 'radio') vals[e.id] = e.value; });
    return { type: st.type, dev: st.dev, noPrice: noPrice.checked, vals: vals, pick: { d: pick.d, t: pick.t } };
  };
  const hasContent = sn => Object.keys(sn.vals).some(k => sn.vals[k]);
  // The form is three steps. Step 2 appears once the link is good, step 3 once step 2 is done. The Send button fills and changes colour as the steps are finished.
  const stepEl = (n, title, ...kids) => { const el = h('section', { class: 'sp-st', id: 'sp' + n, 'aria-label': 'Step ' + n + ': ' + title }, h('div', { class: 'sp-rail' }, h('span', { class: 'sp-dot', 'aria-hidden': 'true' }, String(n))), h('div', { class: 'sp-main' }, h('h3', { class: 'sp-h' }, title), ...kids)); if (n > 1) el.hidden = true; return el; };
  const autoWrap = h('details', { class: 'sp-auto' }, h('summary', null, 'Fill it in for me (optional)'), autoCard);
  new MutationObserver(() => { if (autoOut.firstChild && !autoWrap.open) autoWrap.open = true; }).observe(autoOut, { childList: true });   // a message from the reader opens its card so it is never missed
  const sp1 = stepEl(1, 'Paste the link', url, dupBox, autoWrap);
  const sp2 = stepEl(2, 'What did you do?', typeBox, typeNote, extra);
  const sp3 = stepEl(3, 'Price and check', h('div', { id: 'quick' }, f('qn', 'What is it? (optional, one line)', { placeholder: 'e.g. iPhone 13, 128GB, good price', list: 'models' })),
    askBox, h('label', { class: 'opt', style: 'margin-top:14px' }, db, h('span', null, h('b', null, 'All of these are true:'), DEALBREAKERS.map(t => h('span', { class: 'dbk' }, t)), h('div', { class: 'mute' }, 'Stays ticked for the rest of today on this device.'))));
  const STEPS = [sp1, sp2, sp3];
  function paint() {
    const link = url.value.trim(), gv = id => { const e = $('#' + id, form); return e ? String(e.value).trim() : ''; };
    const s1 = /^https?:\/\/[^\s\/]+\.[^\s]+/i.test(link) && dupState !== true && !(badLink && badLink.url === link);
    const s2 = !!st.type && (st.type === 'sent' || !!(gv('dev') && gv('model') && gv('price') && gv('ml') && slotData && pick.d && pick.t));
    const s3 = (noPrice.checked || askValue() > 0) && db.checked;
    const ok = [s1, s1 && s2, s1 && s2 && s3], show = [true, s1, s1 && s2], n = ok.filter(Boolean).length;
    let cur = -1;
    STEPS.forEach((el, i) => {
      const was = el.hidden; el.hidden = !show[i];
      if (was && !el.hidden) { el.classList.remove('rev'); void el.offsetWidth; el.classList.add('rev'); setTimeout(() => { try { const bd = el.closest('.sp-body'); if (!bd) return; const d = el.getBoundingClientRect().bottom - bd.getBoundingClientRect().bottom + 14; if (d > 0) bd.scrollBy({ top: d, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); } catch (e) { } }, 60); }
      el.classList.toggle('done', ok[i]); if (!ok[i] && show[i] && cur < 0) cur = i;
      el.querySelector('.sp-dot').textContent = ok[i] ? '\u2713' : String(i + 1);
      el.classList.toggle('lastv', !show[i + 1]);
    });
    STEPS.forEach((el, i) => el.classList.toggle('on', i === cur));
    typeBox.classList.toggle('picked', !!st.type); typeBox.style.setProperty('--i', String(Math.max(0, LISTING.findIndex(x => x[0] === st.type))));
    typeNote.textContent = st.type ? (LISTING.find(x => x[0] === st.type) || [])[2] || '' : 'Tap what you did.';
    submit.dataset.tone = n === 3 ? 'g' : n > 0 ? 'y' : 'f'; submit.style.setProperty('--pct', Math.round(n / 3 * 100) + '%');
    why.textContent = n === 3 ? '' : cur >= 0 ? 'Finish step ' + (cur + 1) + ' to unlock Send.' : 'Fill in every step to unlock Send.';
  }
  const shake = () => { btns.classList.remove('sp-shake'); void btns.offsetWidth; btns.classList.add('sp-shake'); };
  const clearBtn = holdBtn('Hold to clear', 'sp-clear', () => clearAll());
  const btns = h('div', { class: 'sp-btns' }, submit, clearBtn);
  const form = h('form', { class: 'lead-form sp-form', onsubmit: e => e.preventDefault() },
    h('div', { class: 'sp-body' }, top, sp1, sp2, sp3), h('div', { class: 'sp-foot' }, out, why, btns, h('div', { class: 'mute sp-note' }, 'Saved automatically as you type.')));
  form.addEventListener('input', paint); form.addEventListener('change', paint); form.addEventListener('click', () => setTimeout(paint, 0));
  // Clear listing: empties the form and also deletes the draft that was auto-saved for it.
  function clearAll() { clearTimeout(saveT); if (curId) saveDrafts(loadDrafts().filter(x => x.id !== curId)); lsSet(curKey(), null); S.draft = null; countDrafts(); mountSend(); }
  const lastBtn = h('button', { type: 'button', class: 'sp-link' }, 'Copy my last lead'); lastBtn.hidden = true;
  const head = h('div', { class: 'sp-head' }, h('h2', { id: 'sp-title' }, 'Send a lead'), lastBtn,
    h('button', { type: 'button', class: 'sp-x', 'aria-label': 'Close', onclick: () => { if (closeFn) closeFn(); } }, h('span', { 'aria-hidden': 'true' }, '\u00d7')));
  const trySend = async () => {
    out.textContent = '';
    if (badLink && badLink.url === url.value.trim()) { out.append(msg('err', badLink.why)); return; }
    if (dupState === true) { out.append(msg('err', whyNotSent({ error: 'duplicate' }))); return; }
    if (!st.type) { out.append(msg('err', 'Step 2: tap what you did (Sent, Negotiated or Delivery).')); return; }
    if (st.type !== 'sent' && !(slotData && pick.d && pick.t)) { out.append(msg('err', 'Check the meetup times, then tap a day and a time.')); return; }
    if (st.type !== 'sent' && !($('#dev', form) && $('#dev', form).value && $('#model', form).value.trim() && $('#price', form).value.trim())) { out.append(msg('err', 'Step 2: fill in the item type, the model and the price it was reduced to.')); return; }
    const v = id => { const e = $('#' + id, form); return e ? e.value : ''; };
    if (!noPrice.checked && !(askValue() > 0)) { out.append(msg('err', 'Enter the asking price as a number, or tick "No price listed".')); $('#ask', form).focus(); return; }
    if (!noPrice.checked && askValue() > 100000) { out.append(msg('err', 'That asking price is too high. Enter it as a number up to 100000.')); $('#ask', form).focus(); return; }
    const body = { noPrice: noPrice.checked, url: url.value.trim(), listingType: st.type, dealbreakersConfirmed: db.checked, deviceType: v('dev'), model: st.type === 'sent' ? v('qn') : v('model'), askingPrice: noPrice.checked ? '' : v('ask'), purchasePrice: v('price'), meetupAt: slotData && pick.d && pick.t ? pick.d + ' ' + pick.t : '',
      boughtFrom: v('bf'), phone: v('ph'), meetupLocation: v('ml'), color: v('color'), condition: v('cond') };
    (TYPE_FIELDS[st.dev] || []).forEach(([k]) => { body[k] = v('x_' + k); });
    if (!db.checked) { out.append(msg('err', 'Confirm the deal-breaker check (tick the box at the bottom).')); return; }
    // Queue it and give the finder a fresh form straight away. The server still checks everything; if it says no, the lead comes back under Drafts with the reason.
    const id = curId || 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    if (lsGet(outKey(), []).some(x => linkKey(x.body && x.body.url) === linkKey(body.url))) { out.append(msg('warn', 'This link is already in the send queue.')); return; }
    enqueue({ id: id, body: body, snap: snapshot(), label: body.model || body.url });
    rememberRecent(snapshot());
    clearTimeout(saveT);
    if (curId) saveDrafts(loadDrafts().filter(x => x.id !== curId));
    lsSet(curKey(), null);
    S.draft = null; countDrafts(); mountSend('Added to the send queue. Start the next one.');   // a fresh form in the same window
  };
  form.addEventListener('submit', async () => { await trySend(); if (out.querySelector('.msg.err')) shake(); });
  box.append(head, form);
  try { const mf = peek('my_finds'); const cap = mf && mf.cap, used = mf && mf.tally && mf.tally.today ? mf.tally.today.all : null;
    if (cap && used != null && used >= cap - 5) top.prepend(msg(used >= cap ? 'err' : 'warn', used >= cap ? 'You reached today\'s limit of ' + cap + ' leads. New ones wait in Drafts until tomorrow, or ask the admin to raise it.' : 'You have sent ' + used + ' of ' + cap + ' leads today.')); } catch (e) { }
  askBox.after(guideBox);
  askCalc();
  const restore = (rec, notice) => {
    st.type = rec.type; st.dev = rec.dev;
    $$('input[name=lt]', form).forEach(r => { r.checked = r.value === rec.type; });
    // Start from this record only: nothing left over from what was on screen before.
    extra.textContent = ''; devBox.textContent = ''; kept = {};
    Object.keys(rec.vals || {}).forEach(id => { if (/^(dev|model|ask|price|bf|ph|ml|color|cond)$|^x_/.test(id)) kept[id] = rec.vals[id]; });
    wantPick = rec.pick || null;
    drawExtra();
    if (st.dev && $('#dev', extra)) { $('#dev', extra).value = st.dev; drawDev(); }
    $('#ask', form).value = '';
    Object.keys(rec.vals || {}).forEach(id => { const e = $('#' + id, form); if (e && id !== 'db') e.value = rec.vals[id]; }); noPrice.checked = !!rec.noPrice; syncPrice(); db.checked = !!lsGet(dbKey(), false);
    if (rec.vals && rec.vals.url) checkDup();
    if (st.type !== 'sent' && rec.vals && rec.vals.ml && rec.vals.ml.trim()) { wantPick = rec.pick; checkTimes(); }
    drawGuide();
    if (rec.err) { lastErr = rec.err; $$('.not-sent', box).forEach(x => x.remove()); const m = msg('err', 'This lead was not sent. ' + rec.err); m.classList.add('not-sent'); top.prepend(m); }
    if (notice) top.prepend(msg('good', notice));
    paint();
  };
  // Never lose what was typed: it is kept on this device as you type, and comes back if the page is swiped away, refreshed or closed.
  let saveT = null;
  const keep = () => {
    if (dupState === true) { if (curId) { saveDrafts(loadDrafts().filter(x => x.id !== curId)); curId = null; autoMade = false; countDrafts(); } return; }   // never keep a duplicate
    const sn = snapshot(), has = hasContent(sn);
    let list = loadDrafts();
    if (has) {
      const old = curId && list.find(x => x.id === curId);
      if (!curId) { curId = 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); autoMade = true; }
      const d = Object.assign({}, sn, { id: curId, savedAt: new Date().toISOString(), auto: autoMade, err: lastErr });
      if (old) saveDrafts(list.map(x => x.id === curId ? d : x));
      else if (list.length < 30) saveDrafts([d].concat(list));        // a full list never loses an older draft; the form itself is still kept
    } else if (autoMade && curId) { saveDrafts(list.filter(x => x.id !== curId)); curId = null; autoMade = false; }
    lsSet(curKey(), has ? Object.assign({}, sn, { id: curId, auto: autoMade, err: lastErr }) : null);
    countDrafts(); refreshSendDot();
  };
  const autosave = () => { clearTimeout(saveT); saveT = setTimeout(() => { if (form.isConnected) keep(); }, 350); };
  form.addEventListener('input', autosave); form.addEventListener('change', autosave);
  // A red message from Send goes away as soon as the scout changes something, so it never describes a problem that is already fixed. Send checks everything again.
  const clearErr = () => { out.querySelectorAll('.msg.err').forEach(m => m.remove()); };
  form.addEventListener('input', clearErr); form.addEventListener('change', clearErr);
  form.addEventListener('input', e => {
    const id = e.target && e.target.id;
    if (id === 'qn' || id === 'model') drawGuide();
    else if (id === 'color' || id === 'x_storageGb') { guideAuto(); guideCalc(); }
    else if (id === 'ask' || id === 'price') guideCalc();
  });
  // Price boxes take only digits and one decimal point (up to 2 decimals), so letters, minus signs and 1e3 never get in.
  form.addEventListener('input', e => { const t = e.target; if (!t || (t.id !== 'ask' && t.id !== 'price')) return; const c = t.value.replace(/[^0-9.,$\s]/g, '').replace(/^(\D*\d*\.\d{0,2}).*$/, '$1'); if (c !== t.value) t.value = c; });
  // Picking a model from the price guide fills in the item type.
  form.addEventListener('change', e => {
    const id = e.target && e.target.id; if (id !== 'model') return;
    const g = guideFor(e.target.value), d = $('#dev', extra);
    if (g && d && !d.value) { d.value = g.k; st.dev = g.k; drawDev(); }
  });
  // Save at once (no waiting) the moment the page is hidden, swiped away or closed (listeners are added once, in host()).
  FLUSH = () => { if (!form.isConnected) return; clearTimeout(saveT); keep(); };
  // Autofill: models you sent before are suggested, and picking one fills in the details you gave last time (only empty boxes).
  const recents = lsGet(recentKey(), []);
  const dl = h('datalist', { id: 'models' });
  const fillNames = () => {
    const seen = new Set(), names = [];
    recents.map(r => (r.vals || {}).model || (r.vals || {}).qn || '').concat(G.items.map(g => g.n)).forEach(n => { const k = n.toLowerCase(); if (n && !seen.has(k)) { seen.add(k); names.push(n); } });
    dl.textContent = ''; names.forEach(n => dl.append(h('option', { value: n })));
  };
  fillNames();
  // The saved guide (your edits) loads in the background; the form switches to it as soon as it arrives.
  api('price_guide').then(j => { applyGuide(j); fillNames(); gcur = null; if (form.isConnected) drawGuide(); }).catch(() => { });
  form.append(dl);
  form.addEventListener('change', e => {
    const t = e.target; if (!t || (t.id !== 'model' && t.id !== 'qn')) return;
    const m = String(t.value || '').trim().toLowerCase(); if (!m) return;
    const r = recents.find(x => String((x.vals || {}).model || (x.vals || {}).qn || '').trim().toLowerCase() === m); if (!r) return;
    if (st.type !== 'sent' && !$('#dev', extra).value && r.dev) { $('#dev', extra).value = r.dev; st.dev = r.dev; drawDev(); }
    let n = 0;
    Object.keys(r.vals).forEach(id => { if (id === 'model' || id === 'qn' || id === 'url' || id === 'ml' || id === 'ph' || id === 'bf' || id === 'ask' || id === 'price') return; const e2 = $('#' + id, form); if (e2 && !e2.value && r.vals[id]) { e2.value = r.vals[id]; n++; } });
    if (n) { out.textContent = ''; out.append(msg('good', 'Filled in ' + n + ' detail' + (n === 1 ? '' : 's') + ' from your last "' + (r.vals.model || r.vals.qn) + '". Check them.')); }
  });
  if (recents.length && !draft) {
    const last = recents[0];
    lastBtn.hidden = false;
    lastBtn.onclick = () => { const c = Object.assign({}, last, { noPrice: false, vals: Object.assign({}, last.vals, { url: '', ask: '' }), pick: { d: '', t: '' } }); restore(c, 'Copied your last lead. Paste the new link and change what is different.'); };
  }
  // A link pasted on Home. Typing that is already saved under Drafts stays there; typing that could not be saved there is never replaced.
  function startFromLink(link) {
    const cur = lsGet(curKey(), null), old = cur && hasContent(cur) ? cur : null, other = old && old.vals.url && old.vals.url.trim() !== link;
    if (old && (!other || !loadDrafts().some(x => x.id === old.id))) {
      curId = old.id || null; autoMade = !!old.auto; restore(old, 'Brought back what you were typing.');
      if (other) { out.append(msg('err', 'Your drafts are full, so the new link was not added. Send or clear this lead first: ' + link)); return; }
    } else if (other) out.append(msg('good', 'Your unfinished lead is saved. Find it on Home under "unsent drafts".'));
    url.value = link; onUrl(); keep(); paint();
  }
  if (draft) restore(draft, 'Draft opened. Tick the box at the bottom again before sending.');
  const homeLink = S.link; S.link = '';
  // Shared into the portal from another app (Share > Finder Portal): the link, and any text that came with it, are filled in.
  let shared = ''; try { shared = sessionStorage.getItem('fp.share') || ''; if (shared) sessionStorage.removeItem('fp.share'); } catch (e) { }
  if (shared && !draft) setTimeout(() => {
    const m = /https:\/\/[^\s<>"']+/.exec(shared), rest = (m ? shared.replace(m[0], '') : shared).replace(/\s+/g, ' ').trim();
    if (m) { url.value = m[0]; onUrl(); }
    if (rest.length > 12) { paste.value = rest; absorb(parseListingText(rest), 'Read the text you shared.'); }
  }, 50);
  else if (homeLink && !draft) setTimeout(() => startFromLink(homeLink), 0);
  else { const cur = lsGet(curKey(), null); if (cur && hasContent(cur)) { curId = cur.id || null; autoMade = !!cur.auto; restore(cur, 'Brought back what you were typing.'); } }
  paint();
  return box;
}
async function myLeads(box) {
  loading(box);
  const j = await api('my_finds');
  box.textContent = '';
  if (!j.ok) { box.append(msg('err', j.message || 'Could not load.')); return; }
  if (!j.finds.length) { box.append(h('p', { class: 'mute' }, 'No leads yet. Tap the + button or paste a listing link on Home to send your first one. Its status shows up here.')); return; }
  const ranges = h('div', { class: 'ranges', role: 'group', 'aria-label': 'Time period' }), tiles = h('div', { class: 'tiles mine' }), note = h('p', { class: 'mute', role: 'status' }), list = h('div', { class: 'leads' });
  box.append(ranges, tiles, note, list);
  const RANGES = [['today', 'Today'], ['week', '7 days'], ['all', 'All time']];
  const KINDS = [['all', 'All leads'], ['bought', 'Bought'], ['Pending', 'Pending'], ['In negotiation', 'In negotiation'], ['Accepted', 'Accepted'], ['Rejected', 'Passed']];
  const inRange = (f, r) => {
    if (r === 'all') return true;
    const from = new Date(); from.setHours(0, 0, 0, 0); if (r === 'week') from.setDate(from.getDate() - 6);
    return new Date(f['Submitted At']) >= from;
  };
  const isKind = (f, k) => k === 'all' || (k === 'bought' ? f['Purchased'] === 'yes' : f['Status'] === k);
  const draw = () => {
    const r = S.mineRange, k = S.mineKind;
    // The script counts every lead. An older deployed script sends no tally, so count the leads listed here instead.
    const count = key => j.tally ? j.tally[r][key] : j.finds.filter(f => inRange(f, r) && isKind(f, key)).length;
    const keep = box.getRootNode().activeElement, held = keep && keep.dataset ? keep.dataset.key : '';
    ranges.replaceChildren(...RANGES.map(x => h('button', { type: 'button', class: 'slot', 'data-key': 'r-' + x[0], 'aria-pressed': String(r === x[0]), onclick: () => { S.mineRange = x[0]; draw(); } }, x[1])));
    tiles.replaceChildren(...KINDS.map(x => h('button', { type: 'button', class: 'tile', 'data-key': 'k-' + x[0], 'aria-pressed': String(k === x[0]), onclick: () => { S.mineKind = x[0]; draw(); } },
      h('b', null, String(count(x[0]))), h('span', null, h('i', { class: x[1].replace(/ /g, '-'), 'aria-hidden': 'true' }), x[1]))));
    if (held) { const el = box.querySelector('[data-key="' + held + '"]'); if (el) el.focus(); }
    const shown = j.finds.filter(f => inRange(f, r) && isKind(f, k)), n = count(k);
    note.textContent = !shown.length && !n ? 'No leads match this view.' : shown.length < n ? 'Listing ' + shown.length + ' of ' + n + '. Only your newest ' + j.finds.length + ' leads are listed.' : !j.tally && j.more ? 'Counts cover your newest ' + j.finds.length + ' of ' + j.total + ' leads.' : '';
    note.hidden = !note.textContent;
    // Passed (rejected) leads sit in a collapsed Closed section so the list a finder sees first is about what is still alive.
    const card = f => h('div', { class: 'card click', tabindex: '0', role: 'button', onclick: () => { S.openFind = f['Find ID']; render(); }, onkeydown: e => { if (e.key === 'Enter') { S.openFind = f['Find ID']; render(); } } },
      h('div', { class: 'row', style: 'justify-content:space-between' }, h('b', null, title(f)), pill(finderState(f))), h('div', { class: 'mute' }, [f['Asking Price'] ? money(f['Asking Price']) : '', f['Listing Type'], fmt(f['Submitted At'])].filter(Boolean).join(' - ')),
      negPill(f) ? h('div', { style: 'margin-top:6px' }, negPill(f)) : null,
      f['Status'] === 'Rejected' && f['Rejection Reason'] ? h('div', { style: 'margin-top:6px' }, h('span', { class: 'chipr' }, f['Rejection Reason']), tipFor(f['Rejection Reason']) ? h('div', { class: 'mute', style: 'margin-top:4px' }, tipFor(f['Rejection Reason'])) : null) : null);
    const recent = f => (Date.now() - new Date(f['Submitted At']).getTime()) < CLOSED_DAYS * 86400000;
    const passed = shown.filter(f => f['Status'] === 'Rejected'), older = k === 'all' ? passed.filter(f => !recent(f)).length : 0;
    const split = k === 'all' || k === 'Rejected' ? [shown.filter(f => f['Status'] !== 'Rejected'), k === 'all' ? passed.filter(recent) : passed] : [shown, []];
    const closedOpen = list.querySelector('details.closed') && list.querySelector('details.closed').open;
    list.replaceChildren(...split[0].map(card), ...(k === 'Rejected' ? split[1].map(card) : split[1].length ? [h('details', Object.assign({ class: 'closed' }, closedOpen ? { open: '' } : {}), h('summary', null, 'Closed (' + split[1].length + ')'), ...split[1].map(card), older ? h('p', { class: 'mute' }, older + ' older passed lead' + (older === 1 ? ' is' : 's are') + ' under the Passed tile.') : null)] : (older ? [h('p', { class: 'mute' }, older + ' older passed lead' + (older === 1 ? ' is' : 's are') + ' under the Passed tile.')] : [])));
  };
  draw();
}
// Where a lead stands, in plain steps (what a finder sees).
function progressCard(f) {
  const rejected = f['Status'] === 'Rejected', accepted = f['Status'] === 'Accepted' || f['Purchased'] === 'yes', bought = f['Purchased'] === 'yes', paid = !!f['Paid At'];
  const steps = [['Sent', true], [rejected ? 'Rejected' : (f['Status'] === 'In negotiation' ? 'Talking' : 'Accepted'), rejected || accepted || f['Status'] === 'In negotiation'], ['Bought', bought], ['Paid', paid]];
  if (rejected) steps.splice(2);
  let now = -1; steps.forEach((x, i) => { if (x[1]) now = i; });
  return h('div', { class: 'card', 'aria-label': 'Progress' }, h('div', { class: 'step' }, steps.map((x, i) => h('div', { class: (x[1] ? 'on ' : '') + (i === now ? 'now ' : '') + (rejected && i === 1 ? 'bad' : '') }, x[0]))),
    rejected && f['Rejection Reason'] ? h('div', { style: 'margin-top:8px' }, h('span', { class: 'chipr' }, f['Rejection Reason']), tipFor(f['Rejection Reason']) ? h('div', { class: 'mute', style: 'margin-top:4px' }, tipFor(f['Rejection Reason'])) : null) : null);
}
// Seller history for YOU: have we met this seller before, how did it go, and a block button.
async function sellerCard(box, findId, reload) {
  const holder = h('div'); box.append(holder);
  const j = await api('admin_seller', { findId });
  if (!j.ok || !j.hasContact) return;
  const sm = j.summary, bad = sm.noShows + sm.cancelled;
  holder.append(h('div', { class: 'card' }, h('h3', null, 'Seller history'),
    j.blocked ? h('div', { class: 'msg err' }, 'Blocked seller' + (j.note ? ': ' + j.note : '') + '. New leads with this phone or email are refused.') : null,
    h('div', { class: 'mute' }, sm.leads ? 'Seen on ' + sm.leads + ' other lead' + (sm.leads === 1 ? '' : 's') + ': ' + sm.bought + ' bought, ' + sm.noShows + ' no-show, ' + sm.cancelled + ' cancelled, ' + sm.rejected + ' rejected.' : 'First time we see this seller.'),
    bad >= 2 && !j.blocked ? h('div', { class: 'msg warn' }, 'This seller has let you down ' + bad + ' times.') : null,
    j.history.slice(0, 5).map(x => h('div', { class: 'tl' }, fmt(x.at) + ' - ' + x.title + ' - ' + x.status + (x.outcome ? ' (' + x.outcome + ')' : '') + ' - ' + x.finder)),
    h('div', { class: 'row', style: 'margin-top:8px' }, j.blocked
      ? sureBtn('Unblock seller', 'Tap again to unblock', '', async () => { await api('admin_unblock_seller', { findId }); reload(); })
      : sureBtn('Block this seller', 'Tap again: refuse their future leads', 'bad', async () => { await api('admin_block_seller', { findId, note: bad ? 'Let us down ' + bad + ' times' : '' }); reload(); }))));
}
// Everything about one lead in one text file: details, notes and the full history. Useful for a dispute or a chargeback.
function proofPack(j) {
  const f = j.find, L = ['PROOF PACK - ' + title(f), 'Lead ID: ' + f['Find ID'], 'Created: ' + (f['Submitted At'] || ''), 'Finder: ' + (f['Finder Name'] || ''), ''];
  Object.keys(f).forEach(k => { if (f[k] !== '' && f[k] != null && k !== 'Dup Key') L.push(k + ': ' + f[k]); });
  L.push('', 'NOTES'); (j.notes || []).forEach(n => L.push((n.at || n.time || '') + ' ' + (n.by || n.author || '') + ': ' + (n.text || n.body || '')));
  L.push('', 'HISTORY'); (j.history || []).forEach(x => L.push((x.at || '') + ' ' + (x.who || x.actor || '') + ' ' + x.action + (x.from || x.to ? ' ' + (x.from || '') + ' > ' + (x.to || '') : '') + (x.reason ? ' (' + x.reason + ')' : '')));
  download('proof-' + f['Find ID'] + '.txt', L.join('\r\n'), 'text/plain');
}
async function findDetail(box, admin) {
  if (!box.childElementCount) loading(box);
  const [j, al] = await Promise.all([api(admin ? 'admin_get_find' : 'get_find', { findId: S.openFind }), admin ? api('admin_alerts') : null, admin ? loadReasons() : null]);
  box.textContent = '';
  const back = h('button', { class: 'btn', onclick: () => { S.openFind = null; render(); } }, 'Back');
  if (!j.ok) { box.append(back, msg('err', 'Could not open that lead.')); return; }
  const reload = () => findDetail(box, admin);
  if (!admin) box.append(progressCard(j.find));
  if (!admin) { const np = negPill(j.find); if (np) box.append(h('div', { style: 'margin:8px 0' }, np)); }
  box.append(back, h('div', { class: 'card' }, h('h2', null, title(j.find)), admin ? h('div', { class: 'mute who' }, finderAvatar(j.find['Finder ID'], j.find['Finder Name']), h('span', null, 'Sent by ' + nm(j.find['Finder Name'], j.find['Username']) + ' (' + j.find['Finder ID'] + ')' + (j.find['Reopened Count'] > 0 ? ' - reopened ' + j.find['Reopened Count'] + 'x' : ''))) : null, findFields(j.find)));
  if (admin) {
    const reason = h('input', { id: 'reason', maxlength: '300', placeholder: 'Reason (optional)' });
    const err = h('div');
    const prev = j.find['Status'], REASONS = reasonList().map(x => x.r);
    const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Quick reasons' }, REASONS.map(t => h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', onclick: e => { const on = reason.value === t; reason.value = on ? '' : t; $$('.chip', chips).forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget && !on))); } }, t)));
    // Instant, like the Queue: the lead shows its new status at once and the change goes to the sheet behind it (one waiting change per lead; Undo and "Accept anyway" work the same way as in the Queue).
    const setSt = (to, force) => async () => {
      if (to === prev && force !== true) return;
      if (j.find['Purchased'] === 'yes' && to !== 'Accepted') { err.textContent = ''; err.append(msg('err', 'A lead marked as bought cannot change. Undo the purchase first.')); return; }
      err.textContent = '';
      const id = j.find['Find ID'], snap = j.find, why = reason.value;
      const order = (peek('admin_finds', { status: 'Pending' }) || {}).finds || [];
      const next = order.map(f => f['Find ID']).find(x => x !== id && !SAVE.ops.some(o => o.id === x));
      decide(snap, to, why, force === true ? { force: true } : undefined);
      keepOps(); paintSaving(); kick(0);
      const nj = Object.assign({}, j, { find: Object.assign({}, j.find, { 'Status': to, 'Rejection Reason': to === 'Rejected' ? why : '' }) });
      CACHE.set(cacheKey('admin_get_find', { findId: S.openFind }), { t: Date.now(), j: JSON.stringify(nj) });
      toast('Marked ' + to, 'Undo', async () => { undoDecisions([{ id: id, status: prev, reason: j.find['Rejection Reason'] || '', to: to, snap: snap }]); CACHE.set(cacheKey('admin_get_find', { findId: id }), { t: Date.now(), j: JSON.stringify(j) }); if (S.openFind === id) reload(); });
      await reload();
      if (next && to !== 'Pending') box.prepend(h('div', { class: 'row', style: 'margin:8px 0' }, h('button', { class: 'btn pri', type: 'button', onclick: () => { S.openFind = next; render(); } }, 'Next pending lead')));
    };
    box.append(h('div', { class: 'card' }, h('h3', null, 'Decision'), h('label', { for: 'reason' }, 'Reason (optional, shown to the finder if you reject). Tap one or type your own.'), chips, reason,
      h('div', { class: 'row', style: 'margin-top:10px' }, h('button', { class: 'btn ok', onclick: setSt('Accepted') }, 'Accept'), h('button', { class: 'btn bad sep', onclick: setSt('Rejected') }, 'Reject'),
        h('button', { class: 'btn', onclick: setSt('In negotiation') }, 'In negotiation'),
        h('button', { class: 'btn', onclick: setSt('Pending') }, j.find['Status'] === 'Rejected' ? 'Reopen' : 'Set to pending')), err));
    if (admin) box.append(h('div', { class: 'row', style: 'margin:8px 0' }, h('button', { class: 'btn', onclick: () => proofPack(j) }, 'Download proof pack')));
    sellerCard(box, S.openFind, reload);
    if (admin) { const cp = al.ok ? checklistPanel(j, reload, al.items, al.outcomes) : null; if (cp) box.append(cp); }
    const pp = payPanel(j, reload); if (pp) box.append(pp);
    const far = j.history.filter(x => x.action === 'flag_far');
    if (far.length) box.append(msg('warn', 'Far away: ' + far[0].to + '. Higher chance of rejection; the finder was warned.'));
    const flags = j.history.filter(x => x.action === 'flag_price_gap');
    if (flags.length) box.append(msg('warn', 'Price gap flag: negotiated more than the allowed amount below asking ($' + flags[0].from + ' to $' + flags[0].to + ').'));
  }
  { const rc = admin ? adminReviewNote(j) : reviewCard(j, reload); if (rc) box.append(rc); }
  if (admin && !j.history.some(x => x.action === 'opened')) api('admin_opened', { findId: S.openFind }).catch(() => { });      // the scout's timeline shows "Opened by Isaiah"
  box.append(h('div', { class: 'card' }, h('h3', null, 'Notes'), noteThread(S.openFind, j.notes, admin, reload)), h('div', { class: 'card' }, h('h3', null, 'History'), timeline(j.history, admin)));
}
/* ---------- review requests (scout) and the Disputes tab (admin only) ---------- */
// Scouts never see a "Disputes" tab or the word. On a rejected lead they see a quiet card that asks if something looks off.
const REV_REASON_LIST = [['bought', 'I think you bought this device'], ['sold', 'The seller told me it sold to you'], ['listed', 'I saw it listed on your page'], ['reason', "The reason given isn't what happened"], ['other', 'Something else']];
const REV_STATE_WORDS = { Open: 'Under review', 'More info': 'More info requested', Overturned: 'Decision changed', Upheld: 'Decision stands' };
// Friendly words for the new history lines; null leaves the usual wording alone.
function reviewWords(x, admin) {
  switch (x.action) {
    case 'opened': return 'Opened by Isaiah';
    case 'review_requested': return admin ? 'Review requested' + (x.reason ? ' (' + x.reason + ')' : '') : 'You asked for a review';
    case 'review_more_info': return admin ? 'More info requested' : 'More info requested from you';
    case 'review_message': return admin ? 'Scout replied' : 'You replied';
    case 'review_overturned': return 'Review: decision changed to Accepted' + (x.reason ? ' (' + x.reason + ')' : '');
    case 'review_upheld': return 'Review: the rejection stands' + (x.reason ? ' (' + x.reason + ')' : '');
  }
  return null;
}
function reviewPics(list, findId) {
  const w = h('div', { class: 'row', style: 'gap:8px;margin-top:6px' });
  list.forEach(m => { if (!m.image) return; const b = h('button', { type: 'button', class: 'btn', onclick: async () => { b.disabled = true; const r = await api('review_image', { findId, msgId: m.id }); b.disabled = false; if (r.ok) { b.replaceWith(h('img', { src: r.image, alt: 'Screenshot', style: 'max-width:100%;border-radius:8px;border:1px solid var(--p-line,#ccc)' })); } } }, 'View screenshot'); w.append(b); });
  return w;
}
// The conversation about one review. admin is true on the Disputes tab.
function reviewThread(findId, msgs, admin, again) {
  const w = h('div', { class: 'revthread' });
  msgs.forEach(m => {
    const mine = admin ? m.fromAdmin : !m.fromAdmin;
    w.append(h('div', { style: 'margin:8px 0;padding:8px 10px;border-radius:10px;background:' + (mine ? 'var(--p-acc-soft,#e8f0fe)' : 'var(--p-card2,#f3f4f6)') + ';' }, h('div', { class: 'mute' }, (m.fromAdmin ? 'Isaiah' : 'Scout') + ' - ' + fmt(m.at)), h('div', null, m.text), m.image ? reviewPics([m], findId) : null));
  });
  return w;
}
function reviewReply(findId, admin, again, withAsk) {
  const ta = h('textarea', { rows: '2', maxlength: '600', placeholder: admin ? 'Write a reply' : 'Add a message (optional pictures not needed)', 'aria-label': 'Message' }), out = h('div'), sendId = Math.random().toString(36).slice(2, 10);
  const send = async ask => {
    if (!ta.value.trim()) { out.textContent = ''; out.append(msg('err', 'Write a message first.')); shake(ta); return; }
    const r = await api('review_msg', { findId, text: ta.value, askInfo: ask === true, sendId });
    if (r.ok) { ta.value = ''; again(); } else { out.textContent = ''; out.append(msg('err', r.message || 'Could not send.')); shake(ta); }
  };
  return h('div', null, ta, h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { class: 'btn', onclick: () => send(false) }, admin ? 'Send reply only' : 'Send message'), withAsk ? h('button', { class: 'btn', onclick: () => send(true) }, 'Ask for more info') : null), out);
}
function shake(el) { try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 260, easing: 'cubic-bezier(.34,1.56,.64,1)' }); } catch (e) { } }
// Confetti burst: pieces fly out of the button that was just pressed, arc up and fall while fading. Only for earned moments (a payout asked for or received, a reward collected).
// transform and opacity only, on its own fixed layer, so nothing in the page moves. Reduced motion: no pieces (the toast and screen still say it worked).
function confettiFrom(el) {
  try {
    if (!el || !ROOT || (S && S.asFinder) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = el.getBoundingClientRect(); if (!r.width && !r.height) return;
    if (ROOT.querySelectorAll('.fp-confetti').length > 3) return;
    const cs = getComputedStyle(ROOT.host || document.documentElement);
    const cols = ['--p-ok', '--p-acc', '--p-warn'].map(v => cs.getPropertyValue(v).trim()).filter(Boolean).concat(['#ff7ab6', '#b388ff', '#f5b942']);
    const layer = h('div', { class: 'fp-confetti', 'aria-hidden': 'true', style: 'position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:90' });
    ROOT.append(layer);
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2, N = 28; let left = N;
    const gone = () => { if (--left <= 0) layer.remove(); };
    for (let i = 0; i < N; i++) {
      const w = 5 + Math.random() * 5, ht = i % 3 ? w * (1.4 + Math.random()) : w;
      const piece = h('i', { style: 'position:absolute;left:' + cx + 'px;top:' + cy + 'px;width:' + w + 'px;height:' + ht + 'px;border-radius:' + (i % 3 ? '2px' : '50%') + ';background:' + cols[i % cols.length] + ';will-change:transform,opacity' });
      layer.append(piece);
      const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.25, sp = 70 + Math.random() * 150;
      const dx = Math.cos(a) * sp, up = Math.sin(a) * sp, spin = (Math.random() - 0.5) * 900;
      const at = (x, y, rot, o) => ({ transform: 'translate(' + x + 'px,' + y + 'px) rotate(' + rot + 'deg)', opacity: o });
      const an = piece.animate([Object.assign(at(0, 0, 0, 1), { offset: 0, easing: 'cubic-bezier(.2,.7,.4,1)' }), Object.assign(at(dx * 0.75, up, spin * 0.5, 1), { offset: 0.4, easing: 'cubic-bezier(.5,0,.9,.6)' }), Object.assign(at(dx, up + 150 + Math.random() * 90, spin, 0), { offset: 1 })], { duration: 900 + Math.random() * 500, fill: 'forwards' });
      an.onfinish = gone; an.oncancel = gone;
    }
    setTimeout(() => { try { layer.remove(); } catch (e) { } }, 2600);
  } catch (e) { }
}
// What a scout sees on a lead after a rejection (and later, how the review is going).
function reviewCard(j, reload) {
  const rv = j.review; if (!rv || !rv.ready) return null;
  const card = h('div', { class: 'card', id: 'revcard' });
  if (rv.status) {
    card.append(h('h3', null, 'Your review request'), h('div', null, h('b', null, REV_STATE_WORDS[rv.status] || rv.status), rv.reason ? h('span', { class: 'mute' }, ' - ' + rv.reason) : null));
    const body = h('div'); card.append(body);
    const paint = async () => {
      const r = await api('review_get', { findId: S.openFind }, true); body.textContent = '';
      if (!r.ok) { body.append(msg('err', r.message || 'Could not load.')); return; }
      body.append(reviewThread(S.openFind, r.messages, false, paint));
      if (r.review.status === 'Open' || r.review.status === 'More info') body.append(reviewReply(S.openFind, false, () => { paint(); }, false));
      else if (r.review.status === 'Overturned') body.append(msg('good', 'Isaiah changed the decision. This lead is now accepted, and any pay owed is on your balance.'));
      else if (r.review.status === 'Upheld') body.append(msg('warn', 'Isaiah looked again and the rejection stands. Thank you for asking.' + (r.review.outcome ? ' Note: ' + r.review.outcome : '')));
    };
    paint(); return card;
  }
  if (j.find['Status'] !== 'Rejected') return null;
  if (!rv.can) { return rv.why ? h('div', { class: 'mute', style: 'margin:8px 0' }, rv.why) : null; }
  const open = h('button', { class: 'btn', onclick: () => { card.textContent = ''; card.append(reviewForm(j, reload)); card.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, 'Request a review');
  card.append(h('h3', null, 'Something look off?'), h('div', { class: 'mute' }, 'If you think this was a mistake or a misunderstanding, ask Isaiah to take a second look.'), h('div', { style: 'margin-top:10px' }, open), h('div', { class: 'mute', style: 'margin-top:6px' }, rv.daysLeft + ' day' + (rv.daysLeft === 1 ? '' : 's') + ' left to ask - one review per lead'));
  return card;
}
function reviewForm(j, reload) {
  const reasons = j.review.reasons || {}, picked = { v: '' }, shots = [], out = h('div'), list = h('div'), note = h('textarea', { rows: '3', maxlength: '600', id: 'revnote', 'aria-label': 'What should we look at' });
  const radios = REV_REASON_LIST.map(([k, t]) => h('label', { class: 'opt', style: 'margin-top:8px' }, h('input', { type: 'radio', name: 'revreason', value: k, onchange: () => { picked.v = k; } }), h('span', null, reasons[k] || t)));
  const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => {
    const f = file.files && file.files[0]; file.value = ''; if (!f || shots.length >= 3) return;
    const [img, sha] = await Promise.all([tinyShot(f), sha256File(f)]);
    if (!img) { out.textContent = ''; out.append(msg('err', 'That picture could not be used. Try a screenshot.')); return; }
    if (shots.some(x => x.sha && x.sha === sha)) { out.textContent = ''; out.append(msg('err', 'You already added that screenshot.')); return; }
    shots.push({ img, sha }); out.textContent = ''; paintShots();
  } });
  const add = h('button', { type: 'button', class: 'btn', onclick: () => file.click() }, 'Add a screenshot (optional)');
  const paintShots = () => { list.textContent = ''; shots.forEach((s, i) => list.append(h('span', { style: 'display:inline-flex;align-items:center;gap:6px;margin:6px 8px 0 0' }, h('img', { src: s.img, alt: 'Screenshot ' + (i + 1), style: 'height:56px;border-radius:6px' }), h('button', { type: 'button', class: 'btn', 'aria-label': 'Remove screenshot ' + (i + 1), onclick: () => { shots.splice(i, 1); paintShots(); } }, 'Remove')))); add.hidden = shots.length >= 3; };
  const sendId = Math.random().toString(36).slice(2, 10);
  const go = h('button', { class: 'btn', onclick: async () => {
    out.textContent = '';
    if (!picked.v) { out.append(msg('err', 'Pick what we should look at.')); shake(go); return; }
    if (picked.v === 'other' && !note.value.trim()) { out.append(msg('err', 'Tell us what happened.')); shake(note); return; }
    go.disabled = true;
    const r = await api('review_request', { findId: S.openFind, reason: picked.v, note: note.value, proofs: shots.map(s => ({ img: s.img, sha: s.sha })), sendId });
    go.disabled = false;
    if (r.ok) { toast('Review request sent'); reload(); } else { out.append(msg('err', r.message || 'Could not send.')); shake(go); }
  } }, 'Send request');
  return h('div', null, h('h3', null, 'Request a review'), h('div', { class: 'mute' }, 'Tell us what looks off and Isaiah will take a second look. You will get an email receipt.'), h('div', { role: 'radiogroup', 'aria-label': 'What should we look at' }, ...radios),
    h('label', { for: 'revnote', style: 'margin-top:10px;display:block' }, 'What should we look at? (optional)'), note, h('div', { style: 'margin-top:8px' }, add, file, list),
    h('div', { class: 'row', style: 'margin-top:10px' }, go, h('button', { class: 'btn', onclick: reload }, 'Cancel')), out);
}
// ----- admin: the Disputes tab -----
async function disputes(box) {
  loading(box);
  const j = await api('admin_reviews');
  box.textContent = '';
  if (!j.ok) { box.append(msg('err', 'Could not load.')); return; }
  if (!j.ready) { box.append(msg('warn', 'Review requests turn on after you paste the updated finder script, run setupTabs, and redeploy.')); return; }
  const st = j.stats, tile = (n, l) => h('div', { class: 'card', style: 'flex:1;min-width:120px;text-align:center' }, h('div', { style: 'font-size:24px;font-weight:700' }, String(n)), h('div', { class: 'mute' }, l));
  box.append(h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' }, tile(st.open, 'Open'), tile(st.overturned, 'Overturned'), tile(st.upheld, 'Upheld'), tile(st.avgDays == null ? '-' : st.avgDays + 'd', 'Average time to decide')));
  const det = h('div', { class: 'card', id: 'revdetail', hidden: true });
  const row = r => h('button', { type: 'button', class: 'card', style: 'display:block;width:100%;text-align:left;cursor:pointer;font:inherit;color:inherit', onclick: () => openOne(r.findId) }, h('b', null, r.title), h('div', { class: 'mute' }, (r.username || r.finder) + ' - ' + (r.reason || '') + ' - ' + (r.status === 'More info' ? 'waiting on scout' : r.daysOpen + ' day' + (r.daysOpen === 1 ? '' : 's') + ' open')));
  box.append(h('h3', null, 'Needs you'), ...(j.open.length ? j.open.map(row) : [h('div', { class: 'mute' }, 'Nothing waiting. Nice.')]), det, h('h3', null, 'Resolved'), ...(j.resolved.length ? j.resolved.map(r => h('button', { type: 'button', class: 'card', style: 'display:block;width:100%;text-align:left;cursor:pointer;font:inherit;color:inherit', onclick: () => openOne(r.findId) }, h('b', null, r.title), h('div', { class: 'mute' }, (r.username || r.finder) + ' - ' + r.status + (r.outcome ? ' - ' + r.outcome : '')))) : [h('div', { class: 'mute' }, 'None yet.')]));
  const openOne = async id => {
    det.hidden = false; det.textContent = ''; loading(det); det.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const d = await api('admin_review_get', { findId: id }, true); det.textContent = '';
    if (!d.ok) { det.append(msg('err', d.message || 'Could not open.')); return; }
    const again = () => openOne(id), done = d.review.status === 'Overturned' || d.review.status === 'Upheld', note = h('input', { maxlength: '300', placeholder: 'Note to the scout (optional)', 'aria-label': 'Note to the scout' }), out = h('div');
    det.append(h('h3', null, d.find.title), h('div', { class: 'mute' }, 'From ' + (d.find.username || d.find.finder) + ' - rejected' + (d.find.rejectionReason ? ' (' + d.find.rejectionReason + ')' : '')),
      h('div', { style: 'margin-top:6px' }, h('button', { class: 'btn', onclick: () => { S.openFind = id; render(); } }, 'Open the lead')), h('h4', null, 'The scout says'), reviewThread(id, d.messages, true, again));
    if (d.check.similar.length) det.append(msg('warn', 'Your records may agree with the scout. Similar purchases: ' + d.check.similar.map(x => x.model + (x.date ? ' (' + x.date + ')' : '') + (x.price ? ' $' + x.price : '') + (x.sameLink ? ', same link' : '')).join('; ') + '.'));
    else det.append(h('div', { class: 'mute' }, 'Your records show no similar purchase.'));
    det.append(h('h4', null, 'What happened (cannot be edited)'), timeline(d.history, true));
    if (!done) {
      const addPay = h('input', { type: 'checkbox', checked: true, id: 'revpay' });
      const decide = (outcome, force) => async () => { const r = await api('admin_review_decide', { findId: id, outcome, note: note.value, addPay: addPay.checked, force: force === true }); out.textContent = ''; if (r.ok) { toast(outcome === 'overturn' ? 'Lead accepted' + (r.payNote ? '. ' + r.payNote : '') : 'Rejection upheld'); S.tab = 'disputes'; render(); } else { out.append(msg(r.error === 'clash' ? 'warn' : 'err', r.message || 'Could not save.')); if (r.error === 'clash') out.append(h('button', { class: 'btn', onclick: decide(outcome, true) }, 'Accept anyway')); } };
      det.append(h('h4', null, 'Reply'), reviewReply(id, true, again, true), h('h4', null, 'Decide'), note, h('label', { class: 'opt', style: 'margin-top:8px' }, addPay, h('span', null, 'Add the pay owed when I overturn')),
        h('div', { class: 'row', style: 'margin-top:10px' }, holdBtn('Overturn and accept lead', 'ok', decide('overturn')), sureBtn('Uphold rejection', 'Tap again: keep it rejected', '', decide('uphold'))), out);
    } else det.append(msg(d.review.status === 'Overturned' ? 'good' : 'warn', 'Closed: ' + d.review.status + (d.review.outcome ? ' - ' + d.review.outcome : '')));
  };
  if (S.openReview) { const id = S.openReview; S.openReview = ''; openOne(id); }
}
// A small card on the admin lead screen when that lead has a review request.
function adminReviewNote(j) {
  const rv = j.review; if (!rv || !rv.status) return null;
  return h('div', { class: 'card' }, h('h3', null, 'Review request: ' + (REV_STATE_WORDS[rv.status] || rv.status)), h('div', { class: 'mute' }, rv.reason || ''), h('div', { style: 'margin-top:8px' }, h('button', { class: 'btn', onclick: () => { S.openReview = S.openFind; S.openFind = null; S.tab = 'disputes'; render(); } }, 'Open in Disputes')));
}
// Settings > Email receipts: pick the sender from the Gmail "Send mail as" list, so a new business email needs no script update.
// Speed check (admin Settings): the last 50 calls to the sheet from this page, worst first, with anything over 0.4 seconds flagged. Only the action name and the time are kept, in memory, never what was sent.
function speedCard(box) {
  const NAMES = { ping: 'ping (wake-up)', 'admin_boot (all)': 'reload all 12 admin screens', 'admin_boot (rest)': 'reload the other 7 admin screens (runs beside the main 5)', 'admin_boot (main)': 'reload the 5 main admin screens', finder_boot: 'load scout screens', version: 'change check' };
  const card = h('div', { class: 'card' }, h('h3', null, 'Speed check'), h('div', { class: 'mute' }, 'How long each call to the sheet took since this page opened. Anything over 0.4 seconds is flagged. Screens opened from this device have no wait and are only counted.'));
  const out = h('div', { 'aria-live': 'polite' });
  const rows = () => {
    const by = {};
    SPEED.forEach(x => { const o = by[x.a] || (by[x.a] = { a: x.a, n: 0, sum: 0, max: 0, slow: 0, bad: 0 }); o.n++; o.sum += x.ms; o.max = Math.max(o.max, x.ms); if (x.ms > SLOW_MS) o.slow++; if (!x.ok) o.bad++; });
    return Object.keys(by).map(k => by[k]).sort((a, b) => b.max - a.max);
  };
  const sec = ms => (ms / 1000).toFixed(ms < 10000 ? 2 : 1) + ' s';
  const report = () => {
    const r = rows(), slow = SPEED.filter(x => x.ms > SLOW_MS).length;
    const inside = SPEED_BOOT ? 'Inside the script, last big load (seconds): ' + Object.keys(SPEED_BOOT).sort((a, b) => SPEED_BOOT[b] - SPEED_BOOT[a]).map(k => k + ' ' + (SPEED_BOOT[k] / 1000).toFixed(2)).join(', ') : '';
    return ['Speed check: ' + SPEED.length + ' calls, ' + slow + ' over 0.4 s, ' + SPEED_HITS.n + ' screens opened from the device with no wait.']
      .concat(r.map(o => (NAMES[o.a] || o.a) + ': ' + o.n + ' call' + (o.n === 1 ? '' : 's') + ', average ' + sec(o.sum / o.n) + ', slowest ' + sec(o.max) + (o.slow ? ', ' + o.slow + ' over 0.4 s' : '') + (o.bad ? ', ' + o.bad + ' failed' : ''))).concat(inside ? [inside] : []).join('\n');
  };
  const draw = () => {
    out.textContent = '';
    if (!SPEED.length) { out.append(h('p', { class: 'mute' }, 'No calls yet. Use the site for a minute, then press Refresh.')); return; }
    const slow = SPEED.filter(x => x.ms > SLOW_MS).length;
    out.append(h('p', { style: 'margin:10px 0 6px' }, h('b', null, SPEED.length + ' calls, ' + slow + ' over 0.4 s.'), ' ' + SPEED_HITS.n + ' screens opened from this device with no wait.'));
    if (SPEED_BOOT) out.append(h('p', { class: 'mute', style: 'margin:0 0 6px' }, 'Inside the script, last big load: ' + Object.keys(SPEED_BOOT).sort((a, b) => SPEED_BOOT[b] - SPEED_BOOT[a]).map(k => k + ' ' + (SPEED_BOOT[k] / 1000).toFixed(2) + ' s').join(', ')));
    rows().forEach(o => out.append(h('div', { class: 'row', style: 'justify-content:space-between;gap:10px;padding:6px 0;border-top:1px solid var(--p-line)' },
      h('span', null, NAMES[o.a] || o.a, h('span', { class: 'mute' }, ' x' + o.n)),
      h('span', { style: o.max > SLOW_MS ? 'color:var(--p-warn);font-weight:600' : 'color:var(--p-mute)' }, 'avg ' + sec(o.sum / o.n) + ' / slowest ' + sec(o.max) + (o.bad ? ' / ' + o.bad + ' failed' : '') + (o.max > SLOW_MS ? ' (slow)' : '')))));
  };
  card.append(out, h('div', { class: 'row', style: 'margin-top:10px' },
    h('button', { type: 'button', class: 'btn', onclick: draw }, 'Refresh'),
    h('button', { type: 'button', class: 'btn', onclick: async ev => { const b = ev.currentTarget; try { await navigator.clipboard.writeText(report()); b.textContent = 'Copied'; } catch (e) { b.textContent = 'Could not copy'; } setTimeout(() => { b.textContent = 'Copy report'; }, 1500); } }, 'Copy report'),
    h('button', { type: 'button', class: 'btn', onclick: () => { SPEED.length = 0; SPEED_HITS.n = 0; draw(); } }, 'Clear')));
  draw(); box.append(card);
}
async function receiptsCard(box) {
  const card = h('div', { class: 'card' }, h('h3', null, 'Email receipts'), h('div', { class: 'mute' }, 'Scouts with a verified email get a receipt they can keep.')); box.append(card);
  const paint = async force => {
    const r = await api('admin_receipts', undefined, force === true); card.querySelectorAll('.rcbody').forEach(x => x.remove());
    const body = h('div', { class: 'rcbody' }); card.append(body);
    if (!r.ok) { body.append(msg('err', 'Receipts turn on after the finder script is updated.')); return; }
    const sel = h('select', { id: 'rc_from', 'aria-label': 'Send receipts from' }, h('option', { value: '' }, 'The default address (this Google account)'), ...r.senders.map(a => h('option', { value: a, selected: a === r.from }, a)));
    const nm2 = h('input', { id: 'rc_name', maxlength: '60', value: r.name || '', placeholder: 'Isaiah Finders' }), rp = h('input', { id: 'rc_reply', maxlength: '120', inputmode: 'email', value: r.reply || '', placeholder: 'you@example.com' }), out = h('div', { 'aria-live': 'polite' });
    body.append(h('label', { for: 'rc_from', style: 'margin-top:10px;display:block' }, 'Send receipts from'), sel,
      r.aliasesKnown ? h('div', { class: 'mute' }, 'To add a new business email, add it in Gmail under "Send mail as", then press Refresh list.') : msg('warn', 'Google has not given the script permission to read your Gmail sender list yet. Run setupTabs once from the script editor and accept the new permission, then press Refresh list.'),
      h('label', { for: 'rc_name', style: 'margin-top:10px;display:block' }, 'Sender name (optional)'), nm2, h('label', { for: 'rc_reply', style: 'margin-top:10px;display:block' }, 'Replies go to (optional)'), rp,
      h('div', { class: 'row', style: 'margin-top:10px' },
        h('button', { class: 'btn ok', onclick: async () => { const x = await api('admin_set_settings', { settings: { receipt_from: sel.value, receipt_name: nm2.value, receipt_reply: rp.value } }); out.textContent = ''; out.append(msg(x.ok ? 'good' : 'err', x.ok ? 'Saved.' : (x.message || 'Could not save.'))); if (!x.ok) shake(sel); } }, 'Save'),
        h('button', { class: 'btn', onclick: () => paint(true) }, 'Refresh list'),
        h('button', { class: 'btn', onclick: async () => { const x = await api('admin_receipt_test', {}); out.textContent = ''; out.append(msg(x.ok ? 'good' : 'err', x.ok ? 'A test receipt was sent to ' + x.to + '.' : (x.message || 'Could not send.'))); } }, 'Send me a test receipt')), out,
      h('div', { class: 'mute', style: 'margin-top:8px' }, (r.quota != null ? 'Emails left today: ' + r.quota + '. ' : '') + (r.scoutsWithoutEmail ? r.scoutsWithoutEmail + ' active scout' + (r.scoutsWithoutEmail === 1 ? ' has' : 's have') + ' no verified email, so they get no receipts.' : 'Every active scout has a verified email.')),
      r.lastFail ? msg('warn', 'The last receipt that failed to send (' + fmt(r.lastFail.at) + '): ' + r.lastFail.msg) : null);
  };
  paint();
}

/* ---------- the Send a lead window and its buttons ---------- */
const SP_CSS = `.sendbtn{position:relative;display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:var(--p-tap,44px);padding:10px 16px;border:0;border-radius:14px;background:var(--p-acc);color:#fff;font:inherit;font-weight:700;cursor:pointer;box-shadow:0 4px 0 color-mix(in srgb,var(--p-acc) 55%,#000);transition:transform .14s cubic-bezier(.34,1.56,.64,1),box-shadow .14s,filter .15s;touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
.sendbtn:hover{filter:brightness(1.07)}.sendbtn:active{transform:translateY(3px);box-shadow:0 1px 0 color-mix(in srgb,var(--p-acc) 55%,#000)}
.sendbtn .sbc{font-size:20px;line-height:1;font-weight:600}.sendbtn .sb-short{display:none}
.sendbtn .sbd{display:none;position:absolute;top:7px;right:9px;width:9px;height:9px;border-radius:50%;background:var(--p-warn);box-shadow:0 0 0 2px var(--p-acc)}.sendbtn.has-draft .sbd{display:block}
.sbnote{display:none;font-size:12.5px;color:var(--p-mute);margin:-2px 4px 8px}
@media (min-width:900px){:host(:not(.fp-embed)) .sbnote:not([hidden]){display:block}:host(:not(.fp-embed)) #app>.tabs .sendbtn{margin-bottom:10px}}
:host(.fp-embed) .sendbtn{width:auto;flex:none;min-height:32px;padding:5px 14px;border-radius:calc(18px * var(--ap3-rf,1));font-size:13px;box-shadow:0 2px 0 color-mix(in srgb,var(--p-acc) 55%,#000);margin-right:4px}
:host(.fp-embed) .sendbtn:active{transform:translateY(2px);box-shadow:none}:host(.fp-embed) .sendbtn .sbd{top:3px;right:5px;width:7px;height:7px}
@media (max-width:700px){
:host(:not(.fp-embed)) #app>.tabs{overflow:visible}
:host(:not(.fp-embed)) #app>.tabs:not(.fbar){overflow-x:auto;overflow-y:hidden}
:host(:not(.fp-embed)) #app>.tabs>*{order:6}
:host(:not(.fp-embed)) #app>.tabs .tab[data-tab=home]{order:1}:host(:not(.fp-embed)) #app>.tabs .tab[data-tab=mine]{order:2}:host(:not(.fp-embed)) #app>.tabs .sendbtn{order:3}:host(:not(.fp-embed)) #app>.tabs .tab[data-tab=earn]{order:4}:host(:not(.fp-embed)) #app>.tabs .tab[data-tab=rewards]{order:5}
:host(:not(.fp-embed)) #app>.tabs .sendbtn{flex:1 1 0;width:auto;min-width:0;min-height:0;flex-direction:column;justify-content:flex-end;gap:2px;padding:0 2px 6px;background:transparent;box-shadow:none;color:var(--p-acc);font-size:12px;border-radius:14px;filter:none}
:host(:not(.fp-embed)) #app>.tabs .sendbtn .sbc{display:flex;align-items:center;justify-content:center;width:56px;height:56px;margin-top:-30px;border-radius:50%;background:var(--p-acc);color:#fff;font-size:32px;box-shadow:0 4px 12px rgba(0,0,0,.35),0 0 0 5px var(--p-card);translate:0 -16px;transition:transform .16s cubic-bezier(.34,1.56,.64,1)}
:host(:not(.fp-embed)) #app>.tabs .sendbtn:active{transform:none}:host(:not(.fp-embed)) #app>.tabs .sendbtn:active .sbc{transform:scale(.92)}
:host(:not(.fp-embed)) #app>.tabs .sendbtn .sb-long{display:none}:host(:not(.fp-embed)) #app>.tabs .sendbtn .sb-short{display:inline;font-weight:600}
:host(:not(.fp-embed)) #app>.tabs .sendbtn .sbd{top:-44px;right:calc(50% - 32px);width:12px;height:12px;box-shadow:0 0 0 3px var(--p-card)}
}
.sp-back{position:fixed;inset:0;z-index:45;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(4,9,18,.64);animation:sp-fade .18s ease-out}
.sp-box{outline:none;width:min(700px,100%);max-height:min(780px,calc(100dvh - 32px));display:flex;flex-direction:column;background:var(--p-card);color:var(--p-text);border:1px solid var(--p-line);border-radius:24px;box-shadow:0 24px 80px rgba(0,0,0,.5);overflow:hidden;animation:sp-pop .28s cubic-bezier(.34,1.56,.64,1)}
.sp-wrap{display:flex;flex-direction:column;min-height:0;flex:1}
.sp-head{display:flex;align-items:center;gap:10px;padding:14px 14px 14px 22px;border-bottom:1px solid var(--p-line)}.sp-head h2{margin:0;flex:1;font-size:19px}
.sp-link{background:none;border:0;color:var(--p-acc);font:inherit;font-size:14px;text-decoration:underline;cursor:pointer;padding:6px 4px;min-height:36px}
.sp-x{flex:none;width:44px;height:44px;border-radius:50%;border:0;background:transparent;color:var(--p-text);cursor:pointer;font-size:28px;line-height:1;transition:background .15s}.sp-x:hover{background:color-mix(in srgb,var(--p-text) 10%,transparent)}
.sp-form{display:flex;flex-direction:column;min-height:0;flex:1;margin:0}
.sp-body{overflow-y:auto;overscroll-behavior:contain;padding:18px 22px;flex:1;min-height:0}
.sp-foot{border-top:1px solid var(--p-line);padding:14px 22px calc(14px + env(safe-area-inset-bottom,0px));background:var(--p-card)}.sp-foot .msg{margin:0 0 10px}
.sp-why{margin-bottom:8px;font-size:13px}.sp-why:empty{display:none}.sp-btns{display:flex;gap:10px}.sp-btns .sp-send{flex:1 1 auto}.sp-btns .btn.hold{flex:0 0 auto;min-height:52px;border-radius:14px}.sp-note{margin-top:8px;font-size:13px}
.sp-top>.msg:first-child{margin-top:0}
.sp-st{display:flex;gap:14px;padding-bottom:24px}.sp-st[hidden]{display:none}.sp-st.lastv{padding-bottom:0}
.sp-rail{flex:0 0 28px;display:flex;flex-direction:column;align-items:center}.sp-rail::after{content:"";flex:1;width:2px;margin-top:6px;background:var(--p-line);border-radius:2px;transition:background .3s}.sp-st.lastv .sp-rail::after{display:none}.sp-st.done .sp-rail::after{background:var(--p-ok)}
.sp-dot{width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:2px solid var(--p-line);font-size:13px;font-weight:700;color:var(--p-mute);background:var(--p-card);transition:background .25s,border-color .25s,color .25s,transform .3s cubic-bezier(.34,1.56,.64,1)}
.sp-st.on .sp-dot{border-color:var(--p-acc);color:var(--p-text)}.sp-st.done .sp-dot{background:var(--p-ok);border-color:var(--p-ok);color:#06210f;transform:scale(1.06)}
.sp-main{flex:1;min-width:0}.sp-h{margin:3px 0 8px;font-size:16px}.sp-main label:not(.opt):not(.seg-b){margin-top:10px}
.sp-st.rev{animation:sp-rev .34s cubic-bezier(.22,1,.36,1)}
.seg{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));background:var(--p-bg);border:1px solid var(--p-line);border-radius:999px;padding:4px;margin:2px 0 8px}
.seg-thumb{position:absolute;top:4px;bottom:4px;left:4px;width:calc((100% - 8px) / 3);border-radius:999px;background:var(--p-acc);transform:translateX(calc(var(--i,0) * 100%));transition:transform .4s cubic-bezier(.34,1.3,.64,1),opacity .2s;opacity:0}.seg.picked .seg-thumb{opacity:1}
.seg-b{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;min-height:42px;padding:6px 6px;border-radius:999px;font-size:14px;font-weight:600;text-align:center;cursor:pointer;color:var(--p-text);margin:0;transition:color .2s}
.seg-b input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}.seg-b:has(input:checked){color:#fff}.seg-b:has(input:focus-visible){outline:3px solid var(--p-acc);outline-offset:2px}.seg-note{min-height:20px}
.sp-auto{margin:12px 0 0;border:1px dashed var(--p-line);border-radius:12px;padding:0 12px}.sp-auto>summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-size:14px;font-weight:600;color:var(--p-acc)}.sp-auto[open]{padding-bottom:10px}.sp-auto .card{box-shadow:none;border:0;padding:0;background:transparent;margin:0}.sp-auto .card>b:first-child{display:none}
.sp-send{position:relative;overflow:hidden;min-height:52px;font-size:16px;font-weight:700;border-radius:14px;color:var(--p-text);background:var(--p-card);border:1px solid var(--p-line);transition:opacity .3s,border-color .3s,color .3s,background .3s,transform .2s cubic-bezier(.34,1.56,.64,1)}
.sp-send>span{position:relative}.sp-fill{position:absolute;left:0;top:0;bottom:0;width:var(--pct,0%);background:var(--sp-c,transparent);opacity:.35;transition:width .45s cubic-bezier(.34,1.2,.64,1)}
.sp-send[data-tone=f]{opacity:.55;color:var(--p-mute)}.sp-send[data-tone=y]{--sp-c:var(--p-warn);border-color:var(--p-warn)}.sp-send[data-tone=g]{background:var(--p-ok);border-color:var(--p-ok);color:#05200f}.sp-send[data-tone=g] .sp-fill{opacity:0}.sp-send:active{transform:scale(.98)}
.sp-btns.sp-shake{animation:sp-shake .42s cubic-bezier(.36,.07,.19,.97)}
@keyframes sp-fade{from{opacity:0}to{opacity:1}}@keyframes sp-pop{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}@keyframes sp-up{from{transform:translateY(100%)}to{transform:none}}@keyframes sp-rev{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes sp-shake{10%,90%{transform:translateX(-1px)}20%,80%{transform:translateX(2px)}30%,50%,70%{transform:translateX(-4px)}40%,60%{transform:translateX(4px)}}
@media (max-width:700px){.sp-back{align-items:flex-end;padding:48px 0 0}.sp-box{width:100%;height:calc(100dvh - 48px);max-height:none;border-radius:22px 22px 0 0;border-bottom:0;animation:sp-up .3s cubic-bezier(.22,1,.36,1)}.sp-box::before{content:"";display:block;flex:none;width:40px;height:4px;border-radius:99px;background:var(--p-line);margin:8px auto 0}.sp-head{padding-left:18px}.sp-body{padding:16px 16px}.sp-foot{padding-left:16px;padding-right:16px}}
@media (prefers-reduced-motion:reduce){.sendbtn,.sp-send,.seg-thumb{transition:none}}`;

let SEND = null;   // the open Send a lead window: { back, body, prevFocus, hist, overflow }
const hasLiveDraft = () => { try { const c = lsGet(curKey(), null); return !!(c && c.vals && Object.keys(c.vals).some(k => c.vals[k])); } catch (e) { return false; } };
// The amber dot on the Send a lead button (and the note under it on wide screens) says there is an unfinished lead waiting.
function refreshSendDot() {
  try { const on = !!S.role && !SEND && hasLiveDraft(); $$('.sendbtn').forEach(b => b.classList.toggle('has-draft', on)); $$('.sbnote').forEach(n => { n.hidden = !on; }); } catch (e) { }
}
function sendLauncher() {
  return h('button', { type: 'button', class: 'sendbtn', 'aria-haspopup': 'dialog', 'aria-label': 'Send a lead', onclick: () => openSend() },
    h('span', { class: 'sbc', 'aria-hidden': 'true' }, '+'), h('span', { class: 'sb-long', 'aria-hidden': 'true' }, 'Send a lead'), h('span', { class: 'sb-short', 'aria-hidden': 'true' }, 'Send'), h('i', { class: 'sbd', 'aria-hidden': 'true' }));
}
// The form lives in its own window on top of whatever screen you were on. Opening it again (a draft, a link from Home) rebuilds the form inside the same window.
function openSend() {
  if (!S.role || (S.role === 'admin' && !S.asFinder)) return;
  S.sendOpen = true;
  dgCrumb('opened Send a lead'); DG.screen = 'send';
  if (!SEND) {
    const body = h('div', { class: 'sp-body-host', style: 'display:flex;flex-direction:column;min-height:0;flex:1' });
    const box = h('div', { class: 'sp-box', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'sp-title' }, body);
    const back = h('div', { class: 'sp-back', onclick: e => { if (e.target === back) closeSend(); }, onkeydown: e => {
      if (e.key === 'Escape') { e.stopPropagation(); closeSend(); return; }
      if (e.key !== 'Tab') return;
      const t = [...box.querySelectorAll('button,input,select,textarea,summary,a[href]')].filter(x => !x.disabled && !x.closest('[hidden]') && x.offsetParent !== null), i = t.indexOf(ROOT.activeElement);
      if (!t.length) return;
      if (e.shiftKey && i <= 0) { e.preventDefault(); t[t.length - 1].focus(); } else if (!e.shiftKey && i === t.length - 1) { e.preventDefault(); t[0].focus(); }
    } }, box);
    const root = document.documentElement;
    SEND = { back: back, body: body, prevFocus: ROOT.activeElement, overflow: root.style.overflow, hist: false };
    root.style.overflow = 'hidden';
    if (!HOST.classList.contains('fp-embed')) { try { history.pushState({ fpSend: 1 }, ''); SEND.hist = true; } catch (e) { } }   // the phone's Back button closes the window
    ROOT.append(back);
    refreshSendDot();
  }
  mountSend();
}
function mountSend(note) {
  if (!SEND) return;
  const f = sendForm(closeSend);
  SEND.body.replaceChildren(f);
  if (note) { const t = f.querySelector('.sp-top'); if (t) t.prepend(msg('good', note)); }
  // Focus goes into the window so Escape and Tab work at once. The link box is focused on a computer; on a phone the window itself, so the keyboard does not cover the form.
  const u = f.querySelector('#url'), dlg = SEND.body.parentNode;
  dlg.tabIndex = -1; try { (u && matchMedia('(pointer:fine)').matches ? u : dlg).focus({ preventScroll: true }); } catch (e) { }
}
// Closing keeps what was typed (it is saved as you type), so the button shows the amber dot until the lead is sent or cleared.
function closeSend(fromBack) {
  if (!SEND) return;
  try { if (FLUSH) FLUSH(); } catch (e) { }
  const x = SEND; SEND = null; S.sendOpen = false;
  x.back.remove(); document.documentElement.style.overflow = x.overflow;
  if (!fromBack && x.hist) { try { if (history.state && history.state.fpSend) history.back(); } catch (e) { } }
  refreshSendDot(); countDrafts();
  try { if (x.prevFocus && x.prevFocus.isConnected) x.prevFocus.focus({ preventScroll: true }); } catch (e) { }
}
// A button that asks "Are you sure?" on the page itself (no pop-up boxes): first tap changes its label, second tap does it. It resets after 5 seconds.
function sureBtn(label, sureLabel, cls, run) {
  return /(^|\s)(ok|bad)(\s|$)/.test(cls || '') ? holdBtn(label, cls, run) : sureTap(label, sureLabel, cls, run);
}
// Money and delete buttons: press and hold about a second (a fill grows), let go early and it drains back. Space or Enter held down works too.
function holdBtn(label, cls, run) {
  const HOLD = 900;
  let raf = 0, t0 = 0, busy = false, swallow = false, hint = 0;
  const fill = h('i', { class: 'hold-fill', 'aria-hidden': 'true' }), txt = h('span', { class: 'hold-txt' }, label);
  const b = h('button', { type: 'button', class: 'btn hold ' + (cls || ''), 'aria-label': label + '. Press and hold to confirm.' }, fill, txt);
  const reset = () => { cancelAnimationFrame(raf); raf = 0; t0 = 0; b.classList.remove('holding'); fill.style.transform = ''; if (!hint) txt.textContent = label; };
  const finish = async () => {
    cancelAnimationFrame(raf); raf = 0; t0 = 0; busy = true; swallow = true; setTimeout(() => { swallow = false; }, 500);
    b.disabled = true; b.classList.remove('holding'); fill.style.transform = 'scaleX(1)'; txt.textContent = 'Confirmed';
    try { await run(b); } finally { busy = false; b.disabled = false; txt.textContent = label; fill.style.transform = ''; }
  };
  const tick = ts => { if (!t0) return; const p = Math.min(1, (ts - t0) / HOLD); fill.style.transform = 'scaleX(' + p + ')'; if (p >= 1) finish(); else raf = requestAnimationFrame(tick); };
  const start = () => { if (busy || t0) return; clearTimeout(hint); hint = 0; t0 = performance.now(); b.classList.add('holding'); txt.textContent = 'Keep holding...'; raf = requestAnimationFrame(tick); };
  const end = () => { if (t0 && !busy) reset(); };
  b.addEventListener('pointerdown', e => { if (e.button === 0 || e.pointerType === 'touch') start(); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => b.addEventListener(t, end));
  b.addEventListener('contextmenu', e => e.preventDefault());
  b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); } });
  b.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') end(); });
  b.addEventListener('blur', end);
  b.addEventListener('click', e => {      // a tap that was not a hold (or a screen reader activation) just says how it works
    e.preventDefault(); if (busy || swallow) return;
    txt.textContent = 'Press and hold'; clearTimeout(hint); hint = setTimeout(() => { hint = 0; if (!t0 && !busy) txt.textContent = label; }, 1600);
  });
  return b;
}
function sureTap(label, sureLabel, cls, run) {
  let armed = false, timer = null;
  const b = h('button', { type: 'button', class: 'btn ' + (cls || ''), onclick: async () => {
    if (!armed) { armed = true; b.textContent = sureLabel; timer = setTimeout(() => { armed = false; b.textContent = label; }, 5000); return; }
    clearTimeout(timer); armed = false; b.textContent = label; b.disabled = true; try { await run(b); } finally { b.disabled = false; }
  } }, label);
  return b;
}
function pushSteps(topic, testAction) {
  const out = h('div');
  return h('div', { class: 'card' }, h('h3', null, 'Set up phone alerts (2 minutes)'),
    h('ol', { class: 'mute', style: 'padding-left:20px;margin:6px 0' }, h('li', null, 'Install the free "ntfy" app (App Store or Google Play).'), h('li', null, 'Open it, tap +, then Subscribe to topic.'), h('li', null, 'Paste your private code below and subscribe.'), h('li', null, 'Press Send test. A notification should arrive.')),
    h('div', { class: 'code', style: 'overflow-wrap:anywhere;font-size:15px;letter-spacing:0' }, topic),
    h('div', { class: 'mute' }, 'Keep this code private. Alerts are short and never include links or seller details.'),
    h('div', { class: 'row', style: 'margin-top:8px' },
      h('button', { class: 'btn', type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(topic); out.textContent = ''; out.append(msg('good', 'Copied.')); } catch (e) { out.textContent = ''; out.append(msg('warn', 'Could not copy. Select the code and copy it.')); } } }, 'Copy code'),
      h('button', { class: 'btn pri', type: 'button', onclick: async () => { const r = await api(testAction); out.textContent = ''; out.append(r.ok ? msg('good', 'Test sent. Check your phone.') : msg('err', r.message || 'Could not send.')); } }, 'Send test')), out);
}
// Changing a password is never automatic: current password, new one, new one again, then the button.
function passwordSection(j) {
  const wrap = h('div'), o = j.opts || {}, days = o.passwordWaitDays;
  wrap.append(h('h3', null, 'Password'));
  if (days === undefined) { wrap.append(h('div', { class: 'mute' }, 'Password changes turn on after the finder script is updated.')); return wrap; }
  if (j.adminActing) { wrap.append(h('div', { class: 'mute' }, 'You are acting as this finder. Use Reset password on the Finders tab instead.')); return wrap; }
  if (j.passwordNextAt && Date.parse(j.passwordNextAt) > Date.now()) { wrap.append(h('div', { class: 'mute' }, 'You can change your password again on ' + fmt(j.passwordNextAt).split(',').slice(0, 2).join(',') + '.')); return wrap; }
  const box = (id, label, auto) => { const el = h('input', { id: id, type: 'password', autocomplete: auto, required: true, maxlength: '200' }); return [el, [h('label', { for: id }, label), el]]; };
  const [cur, a] = box('pw_cur', 'Current password', 'current-password');
  const [nw, b] = box('pw_new', 'New password (6 or more characters)', 'new-password');
  const [again, c] = box('pw_again', 'Confirm new password', 'new-password');
  const out = h('div', { 'aria-live': 'polite' });
  const show = h('input', { type: 'checkbox', onchange: () => [cur, nw, again].forEach(el => { el.type = show.checked ? 'text' : 'password'; }) });
  const btn = h('button', { class: 'btn pri', type: 'submit' }, 'Change password');
  const form = h('form', { onsubmit: async e => {
    e.preventDefault(); out.textContent = '';
    const bad = !cur.value ? 'Type your current password.' : nw.value.length < 6 ? 'The new password needs at least 6 characters.' : nw.value !== again.value ? 'The two new passwords do not match.' : '';
    if (bad) { out.append(msg('err', bad)); return; }
    btn.disabled = true; out.append(h('div', { class: 'mute' }, 'Saving...'));
    const r = await saveProfile('change_password', { current: cur.value, password: nw.value, confirm: again.value });
    btn.disabled = false; out.textContent = '';
    if (!r.ok) { out.append(msg('err', r.message || 'Could not change the password.')); return; }
    wrap.replaceWith(h('div', null, h('h3', null, 'Password'), msg('good', 'Password changed. Use the new one next time. Your other devices have been signed out.')));
  } }, h('input', { type: 'text', autocomplete: 'username', value: j.username || j.finderId, class: 'sr', tabindex: '-1', 'aria-hidden': 'true', readonly: true }),
    a, b, c, h('label', { class: 'opt', style: 'margin-top:10px' }, show, h('span', null, 'Show passwords')),
    h('div', { class: 'mute' }, days ? 'You can change it once every ' + days + ' day' + (days === 1 ? '' : 's') + '.' : ''), h('div', { style: 'margin-top:8px' }, btn), out);
  wrap.append(form);
  return wrap;
}

async function profile(box) {
  const first = await api('profile');
  box.textContent = '';
  if (!first.ok) { box.append(msg('err', 'Could not load.')); return; }
  let j = first;
  if (j.opts) S.opts = j.opts;
  const title_ = h('h2'), signIn = h('div', { class: 'msg good' }), picSlot = h('div'), unSlot = h('div'), mailSlot = h('div');
  const head = () => { title_.textContent = j.name; signIn.textContent = 'To sign in, use your Finder ID (' + j.finderId + ')' + (j.username ? ' or your username (' + j.username + ')' : '') + ' and your password.'; };
  // Each part of the screen redraws itself only, so nothing you are typing elsewhere is lost.
  const drawPic = note => { picSlot.textContent = ''; picSlot.append(pictureEditor(j, (r, done) => { j = r; head(); showWho(j); drawPic(done); }, note)); };

  function drawUsername(note) {
    const o = j.opts || {}, off = !j.adminActing && o.allowUsername === false, days = o.usernameWaitDays === undefined ? 7 : o.usernameWaitDays;
    const locked = off || (!j.adminActing && !!j.usernameNextAt);
    const un = h('input', { id: 'uname', value: j.username || '', maxlength: '20', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', placeholder: 'e.g. skater22', disabled: locked });
    const out = h('div', { 'aria-live': 'polite' });
    let pending = null, busy = false;
    const drop = () => { if (pending) pending.stop(); pending = null; };
    const save = async () => {
      drop(); if (busy) return;
      const want = un.value.trim().replace(/^@/, '');
      if (want === (j.username || '')) return;
      busy = true; un.disabled = true; out.textContent = ''; out.append(h('div', { class: 'mute' }, 'Saving...'));
      const r = await saveProfile('set_username', { username: want });
      busy = false; un.disabled = false; out.textContent = '';
      if (!r.ok) { out.append(msg('err', r.message || 'Could not save.')); return; }
      j = r;
      head(); showWho(j); drawUsername(r.username ? 'Username saved: ' + r.username + '. Sign in with it or your Finder ID.' : 'Username removed. Sign in with your Finder ID.');
    };
    un.addEventListener('input', () => { drop(); out.textContent = ''; });
    // Saves by itself once you leave the box. Emptying the box never removes a name by itself; that takes the button.
    un.addEventListener('change', () => {
      const want = un.value.trim().replace(/^@/, '');
      drop(); out.textContent = '';
      if (!want || want === (j.username || '')) return;
      if (!/^(?=.*[A-Za-z])[A-Za-z0-9._-]{3,20}$/.test(want)) { out.append(msg('err', 'Use 3 to 20 letters, numbers, dots, dashes or underscores, with at least one letter.')); return; }
      pending = countdown(out, 'Saving the username ' + want, 'Save now', save, () => { pending = null; un.value = j.username || ''; });
    });
    un.addEventListener('keydown', e => { if (e.key === 'Enter') un.blur(); });
    unSlot.textContent = '';
    unSlot.append(h('label', { for: 'uname' }, 'Username (you can sign in with it)'), un,
      h('div', { class: 'mute' }, off ? 'Username changes are switched off right now.' : locked ? 'You can change it again on ' + fmt(j.usernameNextAt).split(',').slice(0, 2).join(',') + '.' : 'Saves by itself when you leave the box.' + (days ? ' You can change it once every ' + days + ' day' + (days === 1 ? '' : 's') + '.' : '')),
      h('div', { style: 'margin-top:8px' }, h('button', { class: 'btn', type: 'button', disabled: locked, onclick: save }, 'Save username')), out);
    if (note) out.append(msg('good', note));
  }

  const mail = h('input', { type: 'checkbox', id: 'mail', checked: j.emailOn });
  const email = h('input', { id: 'email', type: 'email', value: j.email || '', autocomplete: 'email' });
  const phone = h('input', { id: 'phone', type: 'tel', value: j.phone || '', autocomplete: 'tel', inputmode: 'tel', maxlength: '30', placeholder: '(optional)' });
  const mailOut = h('div', { 'aria-live': 'polite' });
  let chain = Promise.resolve();
  function drawVerify() {
    mailSlot.textContent = '';
    if (!j.email) return;
    if (j.emailVerified) { mailSlot.append(h('div', { class: 'mute' }, 'Email verified.')); return; }
    const vCode = h('input', { inputmode: 'numeric', maxlength: '6', placeholder: '6-digit code', autocomplete: 'one-time-code', 'aria-label': '6-digit code' }), vOut = h('div');
    mailSlot.append(h('div', { class: 'msg warn' }, 'Not verified yet. Press Send code and type the 6-digit code we email you. Emails are only sent to verified addresses.',
      h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { class: 'btn', type: 'button', onclick: async () => { const r = await api('email_send_code'); vOut.textContent = ''; vOut.append(r.ok ? msg('good', 'Code sent. Check your email.') : msg('err', r.message || 'Could not send.')); } }, 'Send code'), vCode,
        h('button', { class: 'btn pri', type: 'button', onclick: async () => { const r = await saveProfile('email_verify', { code: vCode.value }); vOut.textContent = ''; if (r.ok) { j = r; drawVerify(); } else vOut.append(msg('err', r.message || 'Wrong code.')); } }, 'Verify')), vOut));
  }
  // Email and the alerts tick box save by themselves, one after the other so an older save can never overwrite a newer one.
  const savePrefs = () => {
    const want = { emailOn: mail.checked, email: email.value.trim(), phone: phone.value.trim() };
    if (want.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(want.email)) { mailOut.textContent = ''; mailOut.append(msg('err', 'That email address does not look right. It is not saved yet.')); return; }
    mailOut.textContent = ''; mailOut.append(h('div', { class: 'mute' }, 'Saving...'));
    chain = chain.then(async () => {
      const r = await saveProfile('set_prefs', want);
      mailOut.textContent = '';
      if (!r.ok) { mailOut.append(msg('err', r.message || 'Could not save.')); return; }
      const changed = r.email !== j.email || r.emailVerified !== j.emailVerified;
      j = r; if (changed) drawVerify();
      mailOut.append(h('div', { class: 'mute' }, 'Saved.'));
    }).catch(() => { });
  };
  mail.addEventListener('change', savePrefs); email.addEventListener('change', savePrefs); phone.addEventListener('change', savePrefs);
  email.addEventListener('keydown', e => { if (e.key === 'Enter') email.blur(); }); phone.addEventListener('keydown', e => { if (e.key === 'Enter') phone.blur(); });

  head(); drawPic(); drawUsername(); drawVerify();
  box.append(h('div', { class: 'card' }, title_, h('div', { class: 'mute' }, 'Finder ID: ' + j.finderId), picSlot, signIn, unSlot,
    h('h3', null, 'Alerts'), h('label', { class: 'opt' }, mail, h('span', null, h('b', null, 'Email notifications'), h('div', { class: 'mute' }, 'A short email when a lead is accepted, rejected or paid. Add and verify your email below.'))),
    h('label', { for: 'email' }, 'Email (optional, saves by itself)'), email, h('label', { for: 'phone' }, 'Phone number (optional, only you and the admin can see it)'), phone, mailOut, mailSlot,
    h('h3', null, 'How it works'), h('div', { class: 'mute' }, 'Lost? The tour and quick answers are always here.'), h('div', { class: 'row', style: 'margin:8px 0' }, h('button', { type: 'button', class: 'btn', onclick: openHelp }, 'Open the guide')),
    passwordSection(j),
    h('h3', null, 'Pay'), h('p', { class: 'mute' }, 'You are paid by e-transfer when a purchase goes through.' + (j.payByDays === 'TBD' || !j.payByDays ? '' : ' Pay window: ' + j.payByDays + ' days.'))));
}

/* ---------- admin screens ---------- */
// Lets the dashboard tuck its floating + button away while the selection bar is up.
function selecting(on) { document.documentElement.classList.toggle('fp-selecting', on); }
/* The details panel: on a wide screen it docks to the right edge and pushes the page over, like Windows' Details view. Narrower screens keep the floating selection card. */
// The reason chips and the "next time" tip under each one are yours to edit (Settings > Rejection reasons and tips). These are the defaults until you save your own.
const DEFAULT_REASONS = [{ r: 'Price too high', t: 'Next time: check Price targets first and aim under the target.' }, { r: 'Already have one', t: 'We already had this one. Try a different model.' },
  { r: 'Too far away', t: 'Next time: look for meetups closer to Mississauga.' }, { r: 'Condition not good enough', t: 'Next time: ask for clear photos of the screen and body before sending.' },
  { r: 'Wrong kind of device', t: 'Next time: check Price targets for what we are buying.' }, { r: 'Seller seems unreliable', t: 'Next time: favour sellers with a clear profile and quick replies.' }];
let RS = DEFAULT_REASONS.map(x => Object.assign({}, x));
const reasonList = () => (S.opts && Array.isArray(S.opts.reasons) ? S.opts.reasons : RS);
const tipFor = r => { const k = String(r || '').trim().toLowerCase(), x = reasonList().find(y => y.r.toLowerCase() === k); return x ? x.t : (k === 'expired' ? 'It was not looked at in time. This one is not about your lead.' : ''); };
const loadReasons = () => { if (S.role !== 'admin' || S.asFinder) return Promise.resolve(); return api('admin_settings').then(j => { if (j && j.ok && Array.isArray(j.reasons)) RS = j.reasons; }).catch(() => { }); };
const CLOSED_DAYS = 3;       // passed leads older than this leave the main Closed list (they stay under the Passed tile and in history)
const Q = { sel: new Set(), cur: '', why: '', q: '', sort: 'new', filter: '', picking: false, closed: false };
const wideMQ = typeof matchMedia === 'function' ? matchMedia('(min-width:1100px)') : { matches: false, addEventListener() {} };
let DOCK_KEYS = null;
function panelWidth(v) {
  const w = Math.round(Math.max(280, Math.min(+v || 360, 640, innerWidth - 640)));
  document.documentElement.style.setProperty('--fp-w', w + 'px');
  return w;
}
// The page only makes room while the panel is actually on screen.
function syncDock() { const on = !!(HOST && HOST.isConnected && ROOT.querySelector('.dock')); if (on) panelWidth(lsGet('fp.panelW', 360)); document.documentElement.classList.toggle('fp-panel', on); if (HOST) HOST.toggleAttribute('data-docked', on); }
const priceOf = f => parseFloat(f['Purchase Price'] || f['Asking Price']) || 0;
// Compares the price with your price guide line for the model typed on the lead (before any extras or deductions).
function verdictFor(f) {
  const g = guideFor(f['Model']), p = priceOf(f);
  if (!g || !p) return null;
  if (p > g.hi) return { g: g, p: p, cls: 'over', text: '$' + Math.round(p - g.hi) + ' over guide' };
  // Measured from the top of the guide, the same yardstick as "over guide", so every priced lead shows an amount.
  const below = Math.round(g.hi - p);
  return { g: g, p: p, cls: 'under', text: below > 0 ? '$' + below + ' under guide' : 'At guide' };
}
// The small line under a lead's price. A priced lead with no guide line to compare against says so quietly instead of showing nothing.
function verdictLine(f, v) {
  if (v) return h('div', { class: 'verdict ' + v.cls }, v.text);
  return priceOf(f) ? h('div', { class: 'verdict none' }, 'No guide match') : null;
}
const safeUrl = u => (/^https?:\/\//i.test(u || '') ? u : '');
/* Listing preview in the admin side panel. Read-only: it asks the script for the link's preview tags and never writes anything.
   If anything fails, the panel stays as it was and just says why. */
let PREVIEW_WAIT = null;
function listingPreview(url) {
  const box = h('section', { class: 'lprev', 'aria-label': 'Listing preview', 'aria-live': 'polite' });
  const say = (text, retry) => { box.textContent = ''; box.append(h('p', { class: 'mute' }, text)); if (retry) box.append(h('button', { type: 'button', class: 'btn', onclick: () => load(true) }, 'Try again')); };
  async function load(force) {
    say('Loading preview...');
    let j;
    try { j = await api('link_preview', { url: url }, force); } catch (e) { j = null; }
    if (!box.isConnected) return;
    if (!j || !j.ok) { say(j && j.error === 'unknown' ? 'Previews turn on after the finder script is updated.' : (j && j.message) || 'The preview could not be loaded.', true); return; }
    if (!j.found) { say(j.site === 'Facebook' ? 'Facebook did not share a preview for this listing. Use Open listing to see it.' : 'This site did not share a preview. Use Open listing to see it.', true); return; }
    const d = parseListingText([j.title, j.price ? '$' + j.price : '', j.description].filter(Boolean).join('\n'));
    const price = +j.price > 1 ? j.price : d.price;
    box.textContent = '';
    if (/^https:\/\//i.test(j.image || '')) box.append(h('img', { class: 'lpimg', src: j.image, alt: 'Listing photo', referrerpolicy: 'no-referrer', onerror: e => e.target.remove() }));
    box.append(h('b', { class: 'lptitle' }, j.title),
      kv([['Listed price', price ? '$' + price : ''], ['Storage (GB)', d.storageGb], ['RAM', d.ram], ['Processor', d.cpu], ['Graphics', d.gpu1], ['Colour', d.color], ['Condition', d.cond], ['Charger', d.charger], ['Original box', d.originalBox], ['Contact', d.phone]]));
    if (j.description) box.append(h('p', { class: 'lpdesc' }, j.description));
    box.append(h('p', { class: 'mute' }, 'Read from the listing preview. Check the listing before you pay.'));
  }
  // A short pause, so arrowing quickly down the list does not look up every lead on the way.
  clearTimeout(PREVIEW_WAIT);
  say('Loading preview...');
  PREVIEW_WAIT = setTimeout(() => { if (box.isConnected) load(false); }, 350);
  return box;
}
/* ---------- admin decisions save in the background ----------
   A tap changes the screen at once. The change then waits in this line and is sent to the sheet one request at a time
   (leads with the same new status and reason go together). If the sheet refuses or cannot be reached, the lead is put back and you are told. */
const SAVE = { ops: [], run: false, timer: null, view: null, loaded: false, waits: [2000, 5000, 10000] };
const SAVE_KEY = 'fp.decisions';
function keepOps() { lsSet(SAVE_KEY, SAVE.ops.length ? SAVE.ops : null); drawSaving(); }
// Anything still unsaved when the page was closed is picked up again (only if it is recent, so an old tap never overrides newer work).
function restoreOps() {
  if (SAVE.loaded) return; SAVE.loaded = true;
  const old = lsGet(SAVE_KEY, []);
  if (Array.isArray(old)) SAVE.ops = old.filter(o => o && o.id && o.snap && Date.now() - o.t < 1800000).map(o => Object.assign(o, { sending: false }));
  if (SAVE.ops.length) kick(0);
}
function applyOp(raw, filter, op) {
  const fits = filter === 'All' || filter === op.to || (filter === 'Bought' && op.snap['Purchased'] === 'yes');
  const at = raw.finds.findIndex(f => f['Find ID'] === op.id), cur = at >= 0 ? raw.finds[at]['Status'] : op.from;
  if (at < 0 && filter === 'All') return;
  if (cur === op.to) return;
  if (raw.counts) { raw.counts[cur] = Math.max(0, (raw.counts[cur] || 0) - 1); raw.counts[op.to] = (raw.counts[op.to] || 0) + 1; }
  const next = Object.assign({}, at >= 0 ? raw.finds[at] : op.snap, { 'Status': op.to, 'Rejection Reason': op.to === 'Rejected' ? op.reason : '' });
  if (at >= 0) { if (fits) raw.finds[at] = next; else raw.finds.splice(at, 1); }
  else if (fits) { raw.finds.push(next); raw.finds.sort((a, b) => (a['Submitted At'] < b['Submitted At'] ? 1 : -1)); }
}
function overlay(raw, filter) {
  const j = Object.assign({}, raw, { finds: (raw.finds || []).slice(), counts: raw.counts && Object.assign({}, raw.counts) });
  SAVE.ops.forEach(op => applyOp(j, filter, op));
  return j;
}
function paintSaving() { if (SAVE.view) SAVE.view.paint(); const v = SAVE.view; if (v && v.raw.counts) setPending(overlay(v.raw, v.filter).counts.Pending || 0); }
function drawSaving() {
  if (!ROOT) return;
  let el = $('.savechip');
  const n = (S.role === 'admin' ? SAVE.ops.length : 0) + WRITING;
  if (!n) { if (el) el.remove(); return; }
  if (!el) { el = h('div', { class: 'savechip', role: 'status' }); ROOT.append(el); }
  el.textContent = S.role === 'admin' ? 'Saving ' + n + ' change' + (n === 1 ? '' : 's') + ' to the sheet...' : 'Saving...';
}
// One lead, one waiting change: a second tap before the first is sent simply replaces it.
function decide(f, to, reason, extra) {
  const id = f['Find ID'], i = SAVE.ops.findIndex(o => o.id === id && !o.sending);
  let from = f['Status'], snap = f;
  if (i >= 0) { const o = SAVE.ops.splice(i, 1)[0]; from = o.from; snap = o.snap; if (to === from) return; }
  SAVE.ops.push(Object.assign({ id: id, from: from, to: to, reason: reason || '', snap: Object.assign({}, snap), t: Date.now(), tries: 0, sending: false }, extra || {}));
}
function undoDecisions(before) {
  before.forEach(b => {
    const i = SAVE.ops.findIndex(o => o.id === b.id && !o.sending && o.to === b.to);
    if (i >= 0) SAVE.ops.splice(i, 1);
    else SAVE.ops.push({ id: b.id, from: b.to, to: b.status, reason: b.reason, undo: true, snap: Object.assign({}, b.snap, { 'Status': b.to }), t: Date.now(), tries: 0, sending: false });
  });
  keepOps(); paintSaving(); kick();
}
function kick(ms) { if (SAVE.run) return; clearTimeout(SAVE.timer); SAVE.timer = setTimeout(drain, ms === undefined ? 400 : ms); }
// After a save only the screens a lead change can affect are marked old. Before, every saved screen was thrown away (price guide, settings, announcements...), so the next tab tap waited on the sheet for no reason.
function softStale() { CACHE.forEach((v, k) => { if (LEAD_SCREENS.indexOf(k.split('|')[0]) >= 0) v.t = staleT(); }); }
async function drain() {
  if (SAVE.run || !SAVE.ops.length || !S.token || S.role !== 'admin') return;
  SAVE.run = true;
  const tok = S.token;
  try {
    while (SAVE.ops.length && S.token === tok) {
      const first = SAVE.ops[0];
      const single = o => o.to === 'Accepted' || o.undo;
      const batch = [first];
      if (!single(first)) for (let i = 1; i < SAVE.ops.length && batch.length < 50; i++) { const o = SAVE.ops[i]; if (single(o) || o.to !== first.to || o.reason !== first.reason) break; batch.push(o); }
      batch.forEach(o => { o.sending = true; });
      const r = batch.length > 1 ? await apiRaw('admin_bulk_status', { findIds: batch.map(o => o.id), status: first.to, reason: first.reason })
        : await apiRaw('admin_set_status', { findId: first.id, status: first.to, reason: first.reason, force: first.force === true, undo: first.undo === true });
      if (S.token !== tok || (r && r.error === 'auth')) { batch.forEach(o => { o.sending = false; }); break; }
      // A timeout does not mean the sheet refused: the script often finishes after the site stops waiting.
      // Ask the sheet what it now holds before re-sending or putting anything back, and count leads already saved as done.
      if (!r.ok && r.error === 'network' && S.token === tok) {
        const chk = await apiRaw('admin_finds', { status: first.to });
        if (chk && chk.ok && Array.isArray(chk.finds)) {
          const have = {}; chk.finds.forEach(f => { have[f['Find ID']] = 1; });
          const done = batch.filter(o => have[o.id]);
          if (done.length) {
            SAVE.ops = SAVE.ops.filter(o => done.indexOf(o) < 0);
            if (SAVE.view) done.forEach(o => applyOp(SAVE.view.raw, SAVE.view.filter, o));
            softStale(); keepOps(); paintSaving();
            if (done.length === batch.length) continue;
            batch.splice(0, batch.length, ...batch.filter(o => done.indexOf(o) < 0));
          }
        }
      }
      if (!r.ok && ['network', 'busy', 'server', 'not-json'].indexOf(r.error) >= 0 && first.tries < SAVE.waits.length) {
        const wait = SAVE.waits[first.tries];
        batch.forEach(o => { o.sending = false; o.tries++; });
        await new Promise(ok => setTimeout(ok, wait));
        continue;
      }
      SAVE.ops = SAVE.ops.filter(o => batch.indexOf(o) < 0);
      softStale();
      if (r.ok) {
        if (SAVE.view) batch.forEach(o => applyOp(SAVE.view.raw, SAVE.view.filter, o));
        if (r.skipped) toast(r.skipped + ' lead' + (r.skipped === 1 ? ' was' : 's were') + ' skipped by the sheet.');
      } else {
        const name = title(first.snap) + (batch.length > 1 ? ' and ' + (batch.length - 1) + ' more' : '');
        if (r.error === 'clash') toast(name + ': ' + r.message, 'Accept anyway', async () => { decide(first.snap, 'Accepted', first.reason, { force: true }); keepOps(); paintSaving(); kick(0); });
        else toast('Not saved, put back: ' + name + '. ' + (r.message || ''));
      }
      keepOps(); paintSaving();
    }
  } finally { SAVE.run = false; keepOps(); }
  // Everything is saved: quietly read the sheet again so counts and lists match it exactly, without rebuilding the screen.
  if (!SAVE.ops.length && S.token === tok) { await quietRefresh(); warmAllLeads(); }
  else if (S.token === tok) kick(5000);
}
async function quietRefresh() {
  const v = SAVE.view;
  if (!v || !v.alive()) { try { const x = await apiRaw('version'); if (x && x.ok) S.ver = x.v; } catch (e) { } return; }   // no list on screen: just note the new change marker so the next check does not reload everything
  const ver = await apiRaw('version');
  const raw = await api('admin_finds', { status: v.filter === 'All' ? '' : v.filter }, true);
  if (SAVE.view !== v || !v.alive() || !raw.ok) return;
  if (ver && ver.ok) S.ver = ver.v;
  v.raw = raw; v.paint();
}
/* ---------- purchases to confirm: a Bought form with a listing link that matches a finder lead (admin only). Nothing is paid until you confirm. ---------- */
async function matchesCard(slot) {
  let r = null; try { r = await api('admin_matches'); } catch (e) { r = null; }
  if (!slot.isConnected) return;
  slot.textContent = '';
  if (!r || !r.ok || !Array.isArray(r.matches) || !r.matches.length) return;
  const types = r.types || {}, rates = r.rates || {}, keys = Object.keys(types);
  const box = h('div', { class: 'card matchcard' }, h('h3', null, 'Purchases to confirm (' + r.matches.length + ')'), h('div', { class: 'mute' }, 'A purchase you logged matches a finder lead. Nothing is paid until you confirm.'));
  r.matches.forEach(m => {
    let tier = keys.indexOf(m.suggest) >= 0 ? m.suggest : keys[0];
    const err = h('div'), chips = h('div', { class: 'slots', role: 'group', 'aria-label': 'Pay category' }), go = h('button', { type: 'button', class: 'btn pri' });
    const draw = () => {
      chips.textContent = '';
      keys.forEach(k => chips.append(h('button', { type: 'button', class: 'slot', 'aria-pressed': String(tier === k), onclick: () => { tier = k; draw(); } }, cad(rates[k]) + ' ' + String(types[k]).replace(/^Sent - /, '').replace(/^Sent$/, 'link only') + (k === m.suggest ? ' (suggested)' : ''))));
      chips.hidden = m.paidPay != null;
      go.textContent = m.paidPay != null ? 'Mark as bought (pay already recorded)' : (m.possible ? 'This one: confirm ' : 'Confirm ') + cad(rates[tier]) + (m.possible ? '' : ' payout');
    };
    draw();
    go.onclick = async () => { go.disabled = true; err.textContent = ''; const x = await api('admin_match_confirm', { findId: m.findId, tier: tier }); if (x.ok) render(); else { go.disabled = false; err.append(msg('err', x.message || 'Could not confirm.')); } };
    const was = m.was === 'Rejected' ? h('div', { class: 'mute' }, 'This lead was rejected. Confirming moves it to the payout list; the history keeps that it was rejected first.') : null;
    box.append(h('div', { class: 'card' }, h('b', null, m.device || m.model || 'Purchase'), h('div', { class: 'mute' }, [m.price !== '' && m.price != null ? cad(m.price) : null, m.seller ? 'from ' + m.seller : null, m.date || null].filter(Boolean).join(' - ')),
      m.possible ? msg('warn', 'Possible match: the link did not match. Check the listing before you confirm.') : null,
      m.possible ? h('div', { class: 'mute' }, m.model + (m.asking ? ' - asking ' + cad(m.asking) : '')) : null,
      m.possible && /^https:\/\//i.test(m.link || '') ? h('a', { href: m.link, target: '_blank', rel: 'noopener noreferrer' }, 'Open the listing') : null,
      h('div', { class: 'mute' }, 'Finder lead: ' + (m.finderName || 'finder') + ', ' + (m.listingType || '') + ', status ' + (m.status || '')), was, h('div', { style: 'margin-top:8px' }, chips),
      h('div', { class: 'row', style: 'margin-top:8px' }, go, sureBtn(m.possible ? 'None of these' : 'Not from this finder', 'Tap again to dismiss', '', async () => { const x = await api('admin_match_dismiss', { findId: m.findId }); if (x.ok) render(); else { err.textContent = ''; err.append(msg('err', x.message || 'Could not dismiss.')); } })), err));
  });
  slot.append(box);
}
// Pop-up for a new match, like the scout's "Money just landed". One per purchase. "Later" leaves it in Purchases to confirm on the Queue.
const MATCH_SEEN = 'fp.matchseen';
function matchSeen() { try { const a = JSON.parse(localStorage.getItem(MATCH_SEEN) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
const matchKey = m => [m.findId, m.possible ? m.group : '', m.date, m.price].join('|');
let MATCH_POP = null, MATCH_JOB = Promise.resolve(false), MATCH_HOST = null;
// On the dashboard the Finder tab is usually not on screen, so the pop-up gets its own layer on the page, in the same theme.
function matchRoot() {
  if (!HOST.classList.contains('fp-embed')) return ROOT;
  if (!MATCH_HOST) {
    MATCH_HOST = document.createElement('div');
    MATCH_HOST.id = 'fp-match-layer';
    MATCH_HOST.className = HOST.className;
    MATCH_HOST.attachShadow({ mode: 'open' }).append(h('style', null, CSS));
    MATCH_HOST.addEventListener('keydown', e => e.stopPropagation());   // keys pressed in the pop-up are not dashboard shortcuts
  }
  MATCH_HOST.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;margin:0;padding:0;z-index:99000';
  if (!MATCH_HOST.isConnected) document.body.append(MATCH_HOST);
  return MATCH_HOST.shadowRoot;
}
// Never over the dashboard's sign-in screen, and never for a guest.
function matchAllowed() {
  if (S.role !== 'admin' || !S.token || S.asFinder) return false;
  if (!HOST.classList.contains('fp-embed')) return true;
  if (window.mmGuest && window.mmGuest.active) return false;
  return store('user_authenticated') === 'true';
}
// One check at a time: a second request waits its turn, so a purchase logged during the sign-in check is not missed.
function matchPop() { return MATCH_JOB = MATCH_JOB.then(matchCheck, matchCheck); }
async function matchCheck() {
  if (!matchAllowed()) return false;
  if (MATCH_POP && MATCH_POP.back.isConnected) return true;
  const tok = S.token;
  const unseen = x => x && x.ok && Array.isArray(x.matches) ? x.matches.filter(m => matchSeen().indexOf(matchKey(m)) < 0) : [];
  let r = null, fresh = [];
  try {
    r = await api('admin_matches', undefined, true);   // a purchase was just matched: always ask the sheet, never the copy on the device
    fresh = unseen(r);
  } catch (e) { fresh = []; }
  if (!fresh.length || S.token !== tok || !matchAllowed()) return false;
  // Possible matches offered for the same purchase are shown together, because "None of these" answers all of them.
  const one = fresh[0], group = one.possible && one.group ? fresh.filter(m => m.possible && m.group === one.group) : [one];
  showMatch(group, r.types || {}, r.rates || {});
  return true;
}
function showMatch(group, types, rates) {
  const one = group[0], keys = Object.keys(types), root = matchRoot();
  try { localStorage.setItem(MATCH_SEEN, JSON.stringify(matchSeen().concat(group.map(matchKey)).slice(-200))); } catch (e) { }
  const who = m => m.finderName || 'your finder';
  const what = m => m.device || m.model || 'this purchase';
  const paid = m => m.price !== '' && m.price != null ? cad(m.price) : null;
  const tierOf = m => keys.indexOf(m.suggest) >= 0 ? m.suggest : keys[0];
  const tierName = k => ({ sent: 'Link only', negotiated: 'Negotiated', delivered: 'Delivers' })[k] || String(types[k]);
  const row = (a, b) => b ? h('div', { class: 'led-row' }, h('span', { class: 'mute' }, a), h('b', null, b)) : null;
  const err = h('div', { 'aria-live': 'polite' }), body = h('div', { class: 'match-body' });
  const born = Date.now(), ready = () => Date.now() - born > 500;   // a tap meant for the page underneath must not confirm money
  let pop = null;
  const close = () => pop.close();
  const later = () => h('button', { type: 'button', class: 'btn', onclick: close }, 'Later');
  const after = () => { if (HOST.isConnected && !S.openFind && (S.tab === 'queue' || S.tab === 'payouts')) render(); };
  const confirmIt = async (m, tier, button) => {
    if (!ready()) return;
    err.textContent = ''; button.disabled = true; pop.back.busy = true;
    let x; try { x = await api('admin_match_confirm', { findId: m.findId, tier: tier }); } catch (e) { x = null; }
    button.disabled = false; pop.back.busy = false;
    if (!x || !x.ok) { err.append(msg('err', (x && x.message) || 'Could not confirm. Check your connection and try again.')); return; }
    const had = m.paidPay != null, done = h('button', { type: 'button', class: 'btn pri', onclick: close }, 'Done');
    pop.box.setAttribute('aria-label', had ? 'Marked as bought' : 'Payout added');
    pop.box.querySelector('h3').textContent = had ? 'Marked as bought' : 'Payout added';
    body.replaceChildren(had ? h('p', { class: 'match-line' }, "Pay for this one was already recorded, so nothing was added.") : h('div', { class: 'party' }, '+' + cad(x.pay)),
      had ? '' : h('p', { class: 'match-line' }, "Added to " + who(m) + "'s balance for the " + what(m) + '.'),
      h('p', { class: 'match-line mute' }, 'The lead is now marked bought.'), done);
    done.focus(); after();
  };
  const dismiss = async () => {
    err.textContent = ''; pop.back.busy = true;
    let x; try { x = await api('admin_match_dismiss', { findId: one.findId }); } catch (e) { x = null; }
    pop.back.busy = false;
    if (!x || !x.ok) { err.append(msg('err', (x && x.message) || 'Could not dismiss. Check your connection and try again.')); return; }
    close(); after();
  };
  const rejected = m => m.was === 'Rejected' ? msg('warn', 'This lead was rejected. Confirming moves it to the payout list.') : '';
  if (!one.possible) {
    let tier = tierOf(one);
    const had = one.paidPay != null, big = h('div', { class: 'party' }), chips = h('div', { class: 'slots match-tiers', role: 'group', 'aria-label': 'Pay category' });
    const go = h('button', { type: 'button', class: 'btn pri', onclick: () => confirmIt(one, tier, go) });
    const draw = () => {
      big.textContent = cad(had ? one.paidPay : rates[tier]);
      chips.replaceChildren(...keys.map(k => h('button', { type: 'button', class: 'slot', 'aria-pressed': String(k === tier), onclick: () => { tier = k; draw(); chips.children[keys.indexOf(k)].focus(); } }, cad(rates[k]) + ' ' + tierName(k))));
      go.textContent = had ? 'Mark as bought' : 'Confirm ' + cad(rates[tier]) + ' payout';
    };
    draw();
    body.append(big, h('p', { class: 'match-line' }, had ? 'already recorded for ' + who(one) : 'to ' + who(one) + ' for finding this one'),
      h('div', { class: 'led-rows' }, row('Device', what(one)), row('You paid', paid(one)), row('Sent', one.submittedAt ? new Date(one.submittedAt).toLocaleDateString([], { month: 'short', day: 'numeric' }) : null)),
      rejected(one), had ? '' : chips, err, go, later(),
      sureBtn('Not from this finder', 'Tap again to dismiss', 'match-no', dismiss));
  } else {
    const many = group.length > 1;
    body.append(h('p', { class: 'match-line match-warn' }, "The link didn't match, but " + (many ? 'these look' : 'this looks') + ' like the same device.'),
      ...group.map(m => {
        const tier = tierOf(m), had = m.paidPay != null;
        const go = h('button', { type: 'button', class: 'btn pri', onclick: () => confirmIt(m, tier, go) }, had ? 'Yes, mark as bought' : 'Yes, confirm ' + cad(rates[tier]));
        return h('div', { class: 'match-one' },
          h('div', { class: 'led-rows' }, row('Scout', who(m)), row('Their lead', [m.model || m.device, m.asking ? 'asking ' + cad(m.asking) : null].filter(Boolean).join(', ')), row('You paid', paid(m)), row(had ? 'Pay already recorded' : 'Pay if confirmed', cad(had ? m.paidPay : rates[tier]))),
          rejected(m),
          /^https:\/\//i.test(m.link || '') ? h('a', { class: 'btn', href: m.link, target: '_blank', rel: 'noopener noreferrer' }, 'Open the listing') : null, go);
      }), err, sureBtn('None of these', 'Tap again to dismiss', 'match-no', dismiss), later());
  }
  pop = popUpIn(root, one.possible ? 'Possible match' : 'Finder lead matched!', body);
  MATCH_POP = pop;
  // Focus the box, not a button: you may still be typing the next entry, and Enter must not confirm a payout.
  pop.box.setAttribute('tabindex', '-1'); pop.box.focus();
  // When this one is closed (any way), the next new match gets its turn.
  const watch = new MutationObserver(() => { if (!pop.back.isConnected) { watch.disconnect(); if (MATCH_POP === pop) MATCH_POP = null; setTimeout(matchPop, 300); } });
  watch.observe(root, { childList: true });
}
// Called by the dashboard after a Bought form is logged with a listing link. Only an admin session can do it; anything else returns quietly and the dashboard keeps the link to try again.
async function matchPurchase(e) {
  if (S.role !== 'admin' || !S.token || S.asFinder) return { ok: false, error: 'not-admin' };
  return api('admin_purchase_match', { link: e && e.link, device: e && e.device, price: e && e.price, date: e && e.date, seller: e && e.seller });
}
async function queue(box) {
  const bar = h('div', { class: 'tabs' }, ['Pending', 'In negotiation', 'Accepted', 'Rejected', 'All'].map(s => h('button', { class: 'tab', 'aria-selected': String(S.filter === s), onclick: () => { S.filter = s; render(); } }, s)));
  const list = h('div'), tiles = h('div', { class: 'tiles qt' }), tools = h('div', { class: 'qtools' });
  // Phones and narrow windows get the compact list: counts sit on the status chips and a tapped lead opens in place.
  const compact = !wideMQ.matches;
  if (compact) bar.classList.add('qchips');
  loading(list);
  const mslot = h('div');
  box.textContent = ''; box.append(mslot, ...(compact ? [bar, tools, list] : [tiles, tools, list]));
  matchesCard(mslot);
  restoreOps();
  const filter = S.filter;
  const [raw, pg] = await Promise.all([Promise.resolve(deriveFinds(filter) || api('admin_finds', { status: filter === 'All' ? '' : filter })), api('price_guide').catch(() => null)]);
  if (!box.isConnected) return;
  if (pg && pg.ok) applyGuide(pg);
  list.textContent = '';
  if (!raw.ok) { list.append(msg('err', raw.message || 'Could not load.'), h('button', { type: 'button', class: 'btn', onclick: () => render() }, 'Try again')); return; }
  let j = overlay(raw, filter);
  const allLeads = x => x.allCount !== undefined ? x.allCount : Object.values(x.counts).reduce((a, b) => a + b, 0);
  function paintCounts() {
  tiles.textContent = '';
  if (j.counts) {
    // An older deployed script sends no allCount or bought: the total is then added up from the statuses and the Bought tile waits for the new script.
    const total = allLeads(j);
    [['All', 'All leads', total], ['Bought', 'Bought', j.bought]].concat(['Pending', 'In negotiation', 'Accepted', 'Rejected'].map(st => [st, st, j.counts[st] || 0])).filter(x => x[2] !== undefined)
      .forEach(([key, label, n]) => tiles.append(h('button', { type: 'button', class: 'tile', 'aria-pressed': String(S.filter === key), onclick: () => { S.filter = key; render(); } }, h('b', null, String(n)), h('span', null, h('i', { class: label.replace(/ /g, '-'), 'aria-hidden': 'true' }), label))));
  }
  if (compact && j.counts) {
    const total = allLeads(j);
    const chip = (key, label, n) => h('button', { type: 'button', class: 'tab', 'aria-selected': String(S.filter === key), onclick: () => { S.filter = key; render(); } }, label, h('small', null, String(n)));
    bar.textContent = '';
    bar.append(...['Pending', 'In negotiation', 'Accepted', 'Rejected'].map(st => chip(st, st === 'In negotiation' ? 'Negotiating' : st, j.counts[st] || 0)),
      ...(j.bought !== undefined ? [chip('Bought', 'Bought', j.bought)] : []), chip('All', 'All', total));
  }
  }
  paintCounts();
  if (!compact && !j.counts) tiles.after(bar);
  // What you ticked and typed survives a background refresh; changing the status filter starts clean.
  if (Q.filter !== S.filter) { Q.filter = S.filter; Q.sel.clear(); Q.cur = ''; Q.why = ''; Q.picking = false; Q.closed = false; }
  let byId = new Map(j.finds.map(f => [f['Find ID'], f]));
  Q.sel.forEach(id => { if (!byId.has(id)) Q.sel.delete(id); });
  const docked = wideMQ.matches && !lsGet('fp.panelOff', false);
  let expDays = 0;
  const expLine = f => {
    if (!expDays || f['Status'] !== 'Pending') return null;
    const ms = Date.parse(f['Submitted At']) + expDays * 86400000 - Date.now();
    if (isNaN(ms)) return null;
    const d = ms < 86400000 ? 0 : Math.round(ms / 86400000), hr = Math.floor(ms / 3600000);
    return h('div', { class: 'expl' + (ms < 86400000 ? ' soon' : '') }, ms <= 0 ? 'Due to expire' : d ? d + (d === 1 ? ' day left' : ' days left') : hr ? hr + (hr === 1 ? ' hour left' : ' hours left') : 'Under 1 hour left');
  };
  const shown = () => {
    const t = Q.q.trim().toLowerCase();
    const a = j.finds.filter(f => !t || [title(f), f['Finder Name'], f['Username'], f['Source Site'], f['Quick Note']].join(' ').toLowerCase().indexOf(t) >= 0);
    const gap = f => { const v = verdictFor(f); return v ? v.g.hi - v.p : -Infinity; };
    // The script sends leads newest first. Sorting by finder keeps that order inside each finder.
    const who = f => nm(f['Finder Name'], f['Username']);
    if (Q.sort === 'old') a.reverse();
    // Waiting leads first, oldest first, because they run out soonest.
    if (Q.sort === 'exp') { a.reverse(); a.sort((x, y) => (y['Status'] === 'Pending') - (x['Status'] === 'Pending')); }
    if (Q.sort === 'finder') a.sort((x, y) => who(x).localeCompare(who(y), undefined, { sensitivity: 'base' }));
    if (Q.sort === 'low') a.sort((x, y) => (priceOf(x) || Infinity) - (priceOf(y) || Infinity));
    if (Q.sort === 'deal') a.sort((x, y) => gap(y) - gap(x) || 0);
    return a;
  };
  const open = id => { S.openFind = id; render(); };
  const search = h('input', { class: 'qsearch', type: 'search', placeholder: 'Search leads', 'aria-label': 'Search leads', value: Q.q, oninput: e => { Q.q = e.target.value; draw(); } });
  const sort = h('select', { class: 'qsort', 'aria-label': 'Sort leads', onchange: e => { Q.sort = e.target.value; draw(); } }, [['new', 'Newest'], ['old', 'Oldest'], ['low', 'Lowest price'], ['deal', 'Best deal'], ['finder', 'Finder (A–Z)']].map(([v, t]) => h('option', { value: v }, t)));
  sort.value = Q.sort;
  const useExpiry = al => {
    expDays = al && al.ok ? parseFloat(al.settings.expire_days) || 0 : 0;
    if (expDays && !sort.querySelector('[value=exp]')) sort.append(h('option', { value: 'exp' }, 'Expiring soon'));
    sort.value = Q.sort; if (!sort.value) sort.value = 'new';
  };
  const known = peek('admin_alerts'); useExpiry(known);
  if (!known) api('admin_alerts').then(al => { if (box.isConnected) { useExpiry(al); if (expDays) draw(); } }).catch(() => { });
  tools.append(search, sort);
  if (compact) tools.append(h('button', { type: 'button', class: 'btn qpick', 'aria-pressed': String(Q.picking), onclick: e => { Q.picking = !Q.picking; if (!Q.picking) { Q.sel.clear(); Q.why = ''; } e.target.setAttribute('aria-pressed', String(Q.picking)); e.target.textContent = Q.picking ? 'Done' : 'Select'; draw(); } }, Q.picking ? 'Done' : 'Select'));
  if (wideMQ.matches) tools.append(h('button', { type: 'button', class: 'btn qdetails', 'aria-pressed': String(docked), onclick: () => { lsSet('fp.panelOff', docked ? true : null); render(); } }, docked ? 'Hide details' : 'Show details'));

  const picked = () => j.finds.filter(f => Q.sel.has(f['Find ID']));
  const toggle = id => { Q.sel.has(id) ? Q.sel.delete(id) : Q.sel.add(id); draw(); };
  const clear = () => { Q.sel.clear(); Q.why = ''; setPicking(false); draw(); };
  // Only leads with a checkbox can be selected (Accepted ones have none).
  const pickable = () => shown().filter(f => f['Status'] !== 'Accepted');
  const allPicked = () => { const a = pickable(); return a.length > 0 && a.every(f => Q.sel.has(f['Find ID'])); };
  const setPicking = on => { Q.picking = on; const b = tools.querySelector('.qpick'); if (b) { b.textContent = on ? 'Done' : 'Select'; b.setAttribute('aria-pressed', String(on)); } };
  const selectAll = () => { pickable().forEach(f => Q.sel.add(f['Find ID'])); if (compact) setPicking(true); draw(); };
  const allBtn = h('button', { type: 'button', class: 'btn qall', onclick: () => { if (allPicked()) clear(); else selectAll(); } }, 'Select all');
  tools.append(allBtn);
  // The screen changes at once and the next lead is ready; saving happens behind it.
  function act(to) {
    const many = picked(), targets = (many.length ? many : (docked || compact) && byId.has(Q.cur) ? [byId.get(Q.cur)] : []).filter(f => f['Status'] !== to);
    if (!targets.length) return;
    if (targets.some(f => f['Purchased'] === 'yes' && to !== 'Accepted')) { toast('A lead marked as bought cannot change. Undo the purchase first.'); return; }
    const why = Q.why, before = targets.map(f => ({ id: f['Find ID'], status: f['Status'], reason: f['Rejection Reason'] || '', to: to, snap: f }));
    const order = shown().map(f => f['Find ID']), gone = new Set(before.map(x => x.id)), at = Math.max(0, order.indexOf(Q.cur));
    const next = order.slice(at).concat(order.slice(0, at).reverse()).find(id => !gone.has(id)) || '';
    const wasRow = ROOT.activeElement && ROOT.activeElement.classList && ROOT.activeElement.classList.contains('lead');
    targets.forEach(f => decide(f, to, why));
    Q.sel.clear(); Q.why = ''; setPicking(false); selecting(false);
    if (gone.has(Q.cur) && next) { Q.cur = next; Q.closed = false; }
    keepOps(); paintSaving();
    if (wasRow) { const el = $$('.lead', list).find(x => x.getAttribute('data-id') === Q.cur); if (el) el.focus({ preventScroll: true }); }
    const n = before.length;
    toast(n + ' lead' + (n === 1 ? '' : 's') + ' marked ' + to, 'Undo', async () => undoDecisions(before));
    kick();
  }
  const actionButtons = (targets, bulk) => [['Accepted', 'Accept', ' ok'], ['In negotiation', 'Negotiating', ''], ['Pending', 'Pending', ''], ['Rejected', 'Reject', ' bad']]
    // Accepting stays one lead at a time (each is checked against your schedule); a button that would change nothing is left out.
    .filter(([to]) => !(to === 'Accepted' && bulk) && targets.some(f => f['Status'] !== to))
    .map(([to, label, cls]) => h('button', { type: 'button', class: 'btn' + cls, 'data-to': to, onclick: () => act(to) }, label));
  const whyBox = tag => { const el = h(tag, { class: 'selwhy', maxlength: '300', placeholder: 'Add a reason (optional)', 'aria-label': 'Reason', oninput: e => { Q.why = e.target.value; } }); el.value = Q.why; return el; };
  const head = (n, all) => h('div', { class: 'selhead' }, h('b', { class: 'selcount', 'aria-live': 'polite' }, n + ' selected'), all ? null : h('button', { type: 'button', class: 'sellink', onclick: selectAll }, 'Select all'),
    h('button', { type: 'button', class: 'selx', 'aria-label': 'Clear selection', title: 'Clear selection', onclick: clear }, '×'));

  const selbar = h('div', { class: 'selbar', role: 'region', 'aria-label': 'Selected leads', hidden: '' });
  const body = h('div', { class: 'dockbody' }), foot = h('div', { class: 'dockfoot' });
  const grip = h('div', { class: 'grip', role: 'separator', 'aria-orientation': 'vertical', 'aria-label': 'Resize details panel', tabindex: '0', title: 'Drag to resize, double-click to reset' });
  const dock = docked ? h('aside', { class: 'dock', 'aria-label': 'Lead details' }, grip, body, foot) : null;
  if (dock) {
    const keep = w => lsSet('fp.panelW', panelWidth(w));
    let drag = false;
    grip.addEventListener('pointerdown', e => { drag = true; grip.setPointerCapture(e.pointerId); grip.classList.add('drag'); e.preventDefault(); });
    grip.addEventListener('pointermove', e => { if (drag) keep(document.documentElement.clientWidth - e.clientX); });
    const stop = () => { drag = false; grip.classList.remove('drag'); };
    grip.addEventListener('pointerup', stop); grip.addEventListener('pointercancel', stop);
    grip.addEventListener('dblclick', () => keep(360));
    grip.addEventListener('keydown', e => { const d = { ArrowLeft: 24, ArrowRight: -24 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); keep(dock.offsetWidth + d); } });
  }

  // The same pay and bought cards as the full lead page, for an accepted lead. Kept while its pay is unchanged, so a redraw never wipes a typed amount.
  const payCards = new Map();
  function payBox(f) {
    if (f['Status'] !== 'Accepted') return null;
    const k = [f['Find ID'], f['Purchased'], f['Pay Amount'], f['Paid At'], f['Paid Amount'], f['Neg Pay'], f['Neg Paid At'], f['Neg Paid Amount']].join('|');
    if (!payCards.has(k)) payCards.set(k, h('div', { class: 'quickpay' }, payPanel({ find: f }, () => render())));
    return payCards.get(k);
  }
  function drawPanel() {
    const many = picked(), one = byId.get(Q.cur), targets = many.length ? many : one ? [one] : [];
    body.textContent = ''; foot.textContent = ''; foot.hidden = !targets.length;
    if (many.length) {
      const priced = many.filter(priceOf), judged = many.map(verdictFor).filter(Boolean);
      body.append(head(many.length, allPicked()),
        h('div', { class: 'sum' }, h('div', null, 'Total price', h('b', null, priced.length ? '$' + Math.round(priced.reduce((a, f) => a + priceOf(f), 0)) : '-'), priced.length < many.length ? h('small', null, (many.length - priced.length) + ' without a price') : null),
          h('div', null, 'Within guide', h('b', null, judged.length ? judged.filter(v => v.cls === 'under').length + ' of ' + judged.length : '-'), judged.length < many.length ? h('small', null, (many.length - judged.length) + ' not compared') : null)),
        ...many.map(f => h('div', { class: 'mini' }, h('span', null, title(f)), h('b', null, money(f['Purchase Price'] || f['Asking Price'])), h('button', { type: 'button', class: 'selx', 'aria-label': 'Remove ' + title(f), onclick: () => toggle(f['Find ID']) }, '×'))));
    } else if (one) {
      const v = verdictFor(one), g = guideFor(one['Model']), url = safeUrl(one['Listing URL']);
      body.append(h('div', { class: 'selhead' }, h('h2', { style: 'flex:1;min-width:0;margin:0;overflow-wrap:anywhere' }, title(one)), h('button', { type: 'button', class: 'selx', 'aria-label': 'Close details', title: 'Close details', onclick: () => { Q.cur = ''; Q.why = ''; draw(); } }, '×')));
      if (g) body.append(h('div', { class: 'meter' }, h('div', null, priceOf(one) ? h('b', null, '$' + priceOf(one) + ' ') : 'No price given. ', 'Guide for ' + g.n + ': ' + cadR(g.lo, g.hi)),
        v ? h('div', { class: 'track' }, h('i', { class: v.cls, style: 'width:' + Math.min(100, Math.round(v.p / g.hi * 80)) + '%' })) : null, v ? h('div', { class: 'verdict ' + v.cls }, v.text) : null));
      const pay = payBox(one); if (pay) body.append(pay);
      body.append(kv([['Status', pill(one['Status'])], ['Asking', money(one['Asking Price'])], ['Reduced to', money(one['Purchase Price'])], ['Type', one['Listing Type']], ['Device', one['Device Type']], ['Condition', one['Condition']], ['Storage (GB)', one['Storage (GB)']],
        ['Finder', nm(one['Finder Name'], one['Username'])], ['Meetup time', fmtMeet(one['Meetup At'])], ['Meetup place', one['Meetup Location / Address']], ['Far away', one['Over 45 Min Flag'] === 'yes' ? 'Over 45 minutes' : ''], ['Quick note', one['Quick Note']], ['Reason', one['Rejection Reason']], ['Sent', fmt(one['Submitted At'])]]));
      const offer = v ? Math.floor(Math.min(v.p, v.g.lo)) : 0;
      body.append(h('div', { class: 'dockacts' }, url ? h('a', { class: 'btn', href: url, target: '_blank', rel: 'noopener noreferrer' }, 'Open listing ↗') : null,
        h('button', { type: 'button', class: 'btn', onclick: () => open(one['Find ID']) }, 'Notes and history'),
        offer ? h('button', { type: 'button', class: 'btn', onclick: async () => { const text = 'Hi, would you take $' + offer + ' for the ' + one['Model'] + '?'; try { await navigator.clipboard.writeText(text); toast('Copied: ' + text); } catch (e) { toast('Could not copy. Offer: ' + text); } } }, 'Copy offer $' + offer) : null));
      if (url) body.append(listingPreview(url));
    } else body.append(h('p', { class: 'mute' }, 'Click a lead to see its details.'));
    if (!targets.length) return;
    const why = whyBox('textarea');
    const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Quick reasons' }, reasonList().map(x => x.r).map(t => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(Q.why === t), onclick: e => { Q.why = Q.why === t ? '' : t; why.value = Q.why; $$('.chip', chips).forEach(b => b.setAttribute('aria-pressed', String(b.textContent === Q.why))); } }, t)));
    foot.append(chips, why, h('div', { class: 'qerr' }), h('div', { class: 'dockacts' }, actionButtons(targets, many.length > 0)));
  }
  function drawBar() {
    const many = picked();
    selbar.textContent = ''; selbar.hidden = !many.length; selecting(many.length > 0 && HOST.isConnected);
    if (many.length) selbar.append(head(many.length, allPicked()), whyBox('input'), h('div', { class: 'selacts' }, actionButtons(many, true)));
  }
  function row(f) {
    const id = f['Find ID'], v = verdictFor(f), price = money(f['Asking Price']) + (f['Purchase Price'] ? ' > ' + money(f['Purchase Price']) : '');
    const pick = e => { if (!docked) { open(id); return; } Q.cur = id; if (e.shiftKey) toggle(id); else draw(); };
    return h('div', { class: 'card click lead' + (docked && Q.cur === id ? ' cur' : ''), tabindex: '0', role: 'button', 'data-id': id, onclick: pick, ondblclick: () => open(id), onkeydown: e => { if (e.target === e.currentTarget && e.key === 'Enter') open(id); } },
      f['Status'] !== 'Accepted' ? h('input', { type: 'checkbox', class: 'selbox', checked: Q.sel.has(id), 'aria-label': 'Select ' + title(f), onclick: e => { e.stopPropagation(); Q.cur = id; toggle(id); }, ondblclick: e => e.stopPropagation() }) : h('span', { class: 'selgap' }),
      finderAvatar(f['Finder ID'], f['Finder Name']),
      h('div', { class: 'leadtext' }, h('b', null, title(f)), h('div', { class: 'mute' }, [f['Listing Type'], nm(f['Finder Name'], f['Username']), fmt(f['Submitted At'])].join(' · ')), expLine(f)),
      h('div', { class: 'leadprice' }, h('b', null, price), verdictLine(f, v)),
      pill(f['Status']));
  }
  function compactRow(f) {
    const id = f['Find ID'], v = verdictFor(f), g = guideFor(f['Model']), url = safeUrl(f['Listing URL']), open_ = !Q.picking && Q.cur === id;
    const tap = () => { if (Q.picking) { toggle(id); return; } Q.closed = Q.cur === id; Q.cur = Q.closed ? '' : id; Q.why = ''; draw(); };
    const canPick = f['Status'] !== 'Accepted';
    const mark = Q.picking && canPick ? h('input', { type: 'checkbox', class: 'selbox', checked: Q.sel.has(id), 'aria-label': 'Select ' + title(f), onclick: e => { e.stopPropagation(); toggle(id); } })
      : h('i', { class: 'qdot ' + String(f['Status']).replace(/\s+/g, '-'), title: f['Status'] });
    const price = money(f['Asking Price']) + (f['Purchase Price'] ? ' > ' + money(f['Purchase Price']) : '');
    const head_ = h('div', { class: 'qhead lead', tabindex: '0', role: 'button', 'data-id': id, 'aria-expanded': Q.picking ? null : String(open_), onclick: tap, onkeydown: e => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tap(); } } },
      mark, finderAvatar(f['Finder ID'], f['Finder Name']), h('div', { class: 'leadtext' }, h('b', null, title(f)), h('div', { class: 'mute' }, [nm(f['Finder Name'], f['Username']), fmt(f['Submitted At'])].filter(Boolean).join(' · ')), expLine(f)),
      h('div', { class: 'leadprice' }, h('b', null, price), verdictLine(f, v)));
    const item = h('div', { class: 'qitem' + (open_ ? ' open' : '') }, head_);
    if (!open_) return item;
    const offer = v ? Math.floor(Math.min(v.p, v.g.lo)) : 0;
    item.append(h('div', { class: 'qbody' },
      g ? h('div', { class: 'mute' }, 'Guide for ' + g.n + ': ' + cadR(g.lo, g.hi)) : null,
      payBox(f),
      kv([['Status', pill(f['Status'])], ['Type', f['Listing Type']], ['Condition', f['Condition']], ['Storage (GB)', f['Storage (GB)']], ['Meetup time', fmtMeet(f['Meetup At'])], ['Meetup place', f['Meetup Location / Address']], ['Far away', f['Over 45 Min Flag'] === 'yes' ? 'Over 45 minutes' : ''], ['Quick note', f['Quick Note']], ['Reason', f['Rejection Reason']]]),
      h('div', { class: 'dockacts' }, url ? h('a', { class: 'btn pri', href: url, target: '_blank', rel: 'noopener noreferrer' }, 'Open listing ↗') : null,
        h('button', { type: 'button', class: 'btn', onclick: () => open(id) }, 'Notes and history'),
        offer ? h('button', { type: 'button', class: 'btn', onclick: async () => { const text = 'Hi, would you take $' + offer + ' for the ' + f['Model'] + '?'; try { await navigator.clipboard.writeText(text); toast('Copied: ' + text); } catch (e) { toast('Could not copy. Offer: ' + text); } } }, 'Copy offer $' + offer) : null),
      whyBox('input'), h('div', { class: 'qerr' }), h('div', { class: 'dockacts' }, actionButtons([f], false))));
    return item;
  }
  function draw() {
    const items = shown(), at = ROOT.activeElement, focusId = at && at.getAttribute && at.getAttribute('data-id'), boxLabel = at && at.classList && at.classList.contains('selbox') ? at.getAttribute('aria-label') : '';
    // Nothing is opened for you: the details stay closed until you pick a lead.
    if (!items.some(f => f['Find ID'] === Q.cur)) Q.cur = '';
    list.textContent = '';
    if (!items.length) list.append(h('p', { class: 'mute' }, j.finds.length ? 'No leads match that search.' : 'Nothing here.'));
    if (j.more) list.append(h('p', { class: 'mute' }, 'Showing the newest ' + j.finds.length + ' of ' + j.total + '. Search and sort cover these; use the status buttons above to narrow it down.'));
    if (!compact) items.forEach(f => list.append(row(f)));
    else if (items.length) list.append(h('div', { class: 'qlist' }, items.map(compactRow)));
    allBtn.textContent = allPicked() ? 'Deselect all' : 'Select all'; allBtn.disabled = !pickable().length;
    if (docked) { list.append(h('p', { class: 'mute keys' }, 'Shift-click selects. With a lead focused: arrows move, Space selects, N negotiating, R reject, Enter opens it.')); if (Q.cur || Q.sel.size) { list.append(dock); drawPanel(); } }
    else { list.append(selbar); drawBar(); }
    if (focusId) { const el = $$('.lead', list).find(x => x.getAttribute('data-id') === focusId); if (el) el.focus({ preventScroll: true }); }
    if (boxLabel) { const el = $$('.selbox', list).find(x => x.getAttribute('aria-label') === boxLabel); if (el) el.focus({ preventScroll: true }); }
    syncDock();
  }
  // Keyboard shortcuts only act while a lead row has the focus, so typing anywhere can never reject something.
  DOCK_KEYS = e => {
    const t = e.target;
    if (!docked || !list.isConnected || !t.classList || !t.classList.contains('lead') || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const rows = $$('.lead', list), i = rows.indexOf(t), k = e.key.toLowerCase();
    if (k === 'arrowdown' || k === 'arrowup') { e.preventDefault(); const n = rows[i + (k === 'arrowdown' ? 1 : -1)]; if (n) { Q.cur = n.getAttribute('data-id'); n.focus(); draw(); } }
    else if (k === ' ') { e.preventDefault(); if (t.querySelector('.selbox')) toggle(t.getAttribute('data-id')); }
    else if (k === 'n' || k === 'r') { e.preventDefault(); Q.cur = t.getAttribute('data-id'); act(k === 'n' ? 'In negotiation' : 'Rejected'); }
  };
  SAVE.view = {
    filter: filter, raw: raw, alive: () => list.isConnected,
    paint: () => {
      if (!list.isConnected) return;
      j = overlay(SAVE.view.raw, filter); byId = new Map(j.finds.map(f => [f['Find ID'], f]));
      Q.sel.forEach(id => { if (!byId.has(id)) Q.sel.delete(id); });
      // Do not pull the page out from under someone typing a reason.
      const at = ROOT.activeElement, typing = at && at.classList && at.classList.contains('selwhy');
      paintCounts(); if (!typing) draw();
    }
  };
  draw(); drawSaving();
  if (SAVE.ops.length) kick();
}
// The admin's expandable profile for one finder. Remembers which ones are open while the list redraws.
function finderDetails(f) {
  const open = S.finOpen || (S.finOpen = new Set());
  const none = h('span', { class: 'mute' }, 'not given');
  const mail = f.email && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email) ? h('a', { href: 'mailto:' + f.email }, f.email) : f.email || '';
  const tel = f.phone && /^[+()\d\s.-]+$/.test(f.phone) ? h('a', { href: 'tel:' + f.phone.replace(/[^\d+]/g, '') }, f.phone) : f.phone || '';
  const rows = [
    ['Real name', f.name], ['Finder ID', f.finderId], ['Username', f.username ? '@' + f.username : h('span', { class: 'mute' }, 'none yet')],
    ['Email', mail ? [mail, h('span', { class: 'mute' }, f.emailVerified ? ' (verified)' : ' (not verified yet)')] : none],
    ['Email alerts', f.emailOn ? 'On' : 'Off'], ['Phone', tel || none],
    ['Joined', f.createdAt ? fmt(f.createdAt) : ''], ['Account', (f.active === 'yes' ? 'Active' : 'Deactivated') + (f.activated ? '' : ', invite not used yet')],
    ['Consent', f.consentGiven === 'yes' ? 'Given ' + fmt(f.consentAt) : 'Not yet'], ['Last login', f.lastLogin ? fmt(f.lastLogin) : 'never'],
    ['Username changed', f.usernameChangedAt ? fmt(f.usernameChangedAt) : ''], ['Password changed', f.passwordChangedAt ? fmt(f.passwordChangedAt) : ''],
    ['Locked until', f.lockedUntil ? fmt(f.lockedUntil) : ''], ['Leads sent', String(f.leads)]
  ].filter(r => r[1] !== '' && r[1] != null);
  const d = h('details', { class: 'fdet', open: open.has(f.finderId) }, h('summary', null, 'Profile details'),
    h('dl', { class: 'fgrid' }, rows.map(r => [h('dt', null, r[0]), h('dd', null, r[1])])));
  d.addEventListener('toggle', () => { if (d.open) open.add(f.finderId); else open.delete(f.finderId); });
  return d;
}
async function finders(box) {
  loading(box);
  const j = await api('admin_finders');
  box.textContent = '';
  if (!j.ok) { box.append(msg('err', 'Could not load.')); return; }
  const out = h('div');
  if (S.flash) { const was = S.flash; box.append(msg('good', was)); setTimeout(() => { if (S.flash === was) S.flash = ''; }, 4000); }   // a redraw right after must not swallow it
  const name = h('input', { id: 'nf', maxlength: '60', placeholder: 'Name or nickname' });
  box.append(h('div', { class: 'card' }, h('h3', null, 'Add a finder'), name, h('div', { style: 'margin-top:8px' }, h('button', { class: 'btn pri', onclick: async () => {
    const r = await api('admin_add_finder', { name: name.value });
    out.textContent = '';
    if (!r.ok) { out.append(msg('err', r.message || 'Could not add.')); return; }
    out.append(h('div', { class: 'msg good' }, 'Give this code to ' + r.name + '. It is all they need to sign up, and it stays in the list below until they use it.', h('div', null, 'Invite code: ', h('span', { class: 'code' }, r.inviteCode)), h('div', { style: 'margin-top:8px' }, h('button', { type: 'button', class: 'btn pri', onclick: () => copyInvite(r.name, r.inviteCode) }, 'Copy invite message'))));
    name.value = '';
    S.flash = 'Added ' + r.name + '. Their invite code is in the list below.'; render();
  } }, 'Create')), out));
  const FILTERS = [['all', 'All'], ['active', 'Active'], ['today', 'Logged in today'], ['week', 'Last 7 days'], ['never', 'Never logged in'], ['invite', 'Invite not used'], ['off', 'Deactivated'], ['leads', 'Has leads'], ['noleads', 'No leads']];
  const SORTS = [['added-old', 'Oldest added'], ['added-new', 'Newest added'], ['name', 'Name A to Z'], ['login', 'Last login (newest)'], ['leads', 'Most leads'], ['leads-low', 'Fewest leads']];
  const saved = lsGet('fp.finderView', {}) || {};
  let fFilter = FILTERS.some(x => x[0] === saved.filter) ? saved.filter : 'all', fSort = SORTS.some(x => x[0] === saved.sort) ? saved.sort : 'added-old';
  const list = j.finders.map((f, i) => Object.assign({ _i: i }, f));
  const ts = v => { const t = Date.parse(v); return isNaN(t) ? 0 : t; };
  const today = new Date().toDateString();
  const MATCH = {
    all: () => true, active: f => f.active === 'yes', off: f => f.active !== 'yes', invite: f => !f.activated,
    today: f => !!f.lastLogin && ts(f.lastLogin) > 0 && new Date(ts(f.lastLogin)).toDateString() === today,
    week: f => ts(f.lastLogin) > 0 && Date.now() - ts(f.lastLogin) < 7 * 864e5,
    never: f => !ts(f.lastLogin), leads: f => f.leads > 0, noleads: f => !f.leads
  };
  const ORDER = {
    'added-old': (a, b) => a._i - b._i, 'added-new': (a, b) => b._i - a._i,
    name: (a, b) => String(a.name).toLowerCase().localeCompare(String(b.name).toLowerCase()) || a._i - b._i,
    login: (a, b) => ts(b.lastLogin) - ts(a.lastLogin) || a._i - b._i,
    leads: (a, b) => b.leads - a.leads || a._i - b._i, 'leads-low': (a, b) => a.leads - b.leads || a._i - b._i
  };
  const bar = h('div', { class: 'card' }), listBox = h('div');
  box.append(bar, listBox);
  const paint = () => {
    lsSet('fp.finderView', { filter: fFilter, sort: fSort });
    const shown = list.filter(MATCH[fFilter]).sort(ORDER[fSort]);
    bar.textContent = '';
    bar.append(
      h('div', { class: 'chips', role: 'group', 'aria-label': 'Show finders' }, FILTERS.map(([k, t]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(fFilter === k), onclick: () => { fFilter = k; paint(); } }, t + ' ' + list.filter(MATCH[k]).length))),
      h('div', { class: 'row', style: 'justify-content:space-between;align-items:center' },
        h('span', { class: 'mute' }, 'Showing ' + shown.length + ' of ' + list.length),
        h('label', { class: 'mute' }, 'Sort by ', h('select', { class: 'qsort', 'aria-label': 'Sort finders', onchange: e => { fSort = e.target.value; paint(); } }, SORTS.map(([k, t]) => h('option', { value: k, selected: k === fSort }, t))))));
    listBox.textContent = '';
    if (!shown.length) listBox.append(h('div', { class: 'mute', style: 'padding:12px' }, 'No finders match this filter.'));
    shown.forEach(f => listBox.append(finderCard(f)));
  };
  const finderCard = f => { const codeBox = h('div'); return (h('div', { class: 'card' },
    h('div', { class: 'row', style: 'justify-content:space-between' }, h('span', { class: 'who' }, finderAvatar(f.finderId, f.name, 40), h('b', null, f.name + ' (' + f.finderId + ')')), h('span', { class: 'mute' }, (f.active === 'yes' ? 'Active' : 'Deactivated') + (f.activated ? '' : ' - invite not used yet'))),
    h('div', { class: 'finfo' }, h('span', { class: 'mute' }, 'Username: '), f.username ? h('b', null, '@' + f.username) : h('span', { class: 'mute' }, 'none yet')),
    h('div', { class: 'finfo' }, h('span', { class: 'mute' }, 'Invite code: '), f.activated ? h('span', { class: 'mute' }, 'used') : f.inviteCode ? [h('span', { class: 'code inv' }, f.inviteCode), h('button', { type: 'button', class: 'btn', onclick: async () => { try { await navigator.clipboard.writeText(f.inviteCode); toast('Invite code copied.'); } catch (e) { toast('Could not copy. Select the code instead.'); } } }, 'Copy'), h('button', { type: 'button', class: 'btn', onclick: () => copyInvite(f.name, f.inviteCode) }, 'Copy invite message')] : h('span', { class: 'mute' }, f.inviteCode === undefined ? 'shows after the finder script is updated' : 'made before codes were saved. Press New invite code.')),
    finderDetails(f),
    h('div', { class: 'mute' }, f.leads + ' leads - consent: ' + (f.consentGiven === 'yes' ? 'given ' + fmt(f.consentAt) : 'not yet') + (f.lastLogin ? ' - last login ' + fmt(f.lastLogin) : '')),
    h('div', { class: 'row', style: 'margin-top:8px' },
      f.username ? sureBtn('Clear username', 'Tap again: remove @' + f.username, 'bad', async () => { const r = await api('admin_set_username', { finderId: f.finderId, username: '' }); if (r.ok) render(); else codeBox.append(msg('err', r.message || 'Failed.')); }) : null,
      removeSlot(f.finderId, () => sureBtn('Remove picture', 'Tap again: remove their picture', 'bad', async () => { const r = await api('admin_clear_avatar', { finderId: f.finderId }); if (r.ok) { clearCache(); render(); } else codeBox.append(msg('err', r.message || 'Failed.')); })),
      h('button', { class: 'btn', onclick: () => { S.asFinder = f.finderId; S.role = 'admin'; S.tab = 'home'; S.homeLink = S.link = ''; render(); } }, 'Open as this finder'),
      sureBtn(f.activated ? 'Reset password' : 'New invite code', f.activated ? 'Tap again: their password stops working' : 'Tap again: the old code stops working', '', async () => { const r = await api('admin_reset_finder', { finderId: f.finderId }); codeBox.textContent = ''; codeBox.append(r.ok ? h('div', { class: 'msg good' }, 'New invite code for ' + r.finderId + ': ', h('span', { class: 'code', style: 'font-size:18px' }, r.inviteCode), h('div', { class: 'mute' }, 'Give it to them; they use it under Sign up.')) : msg('err', r.message || 'Could not reset.')); if (r.ok) { S.flash = 'New invite code ready for ' + r.finderId + '.'; render(); } }),
      f.gameOff === undefined ? null : h('button', { type: 'button', class: 'btn', onclick: async e => { e.currentTarget.disabled = true; const r = await api('admin_set_game_finder', { finderId: f.finderId, on: f.gameOff }); if (!r.ok) toast(r.message || 'Could not save.'); render(); } }, f.gameOff ? 'Turn gamification on (' + f.points + ' pts)' : 'Turn gamification off (' + f.points + ' pts)'),
      h('button', { class: 'btn ' + (f.active === 'yes' ? 'bad' : 'ok'), onclick: async () => { await api('admin_set_active', { finderId: f.finderId, active: f.active !== 'yes' }); render(); } }, f.active === 'yes' ? 'Deactivate' : 'Reactivate'),
      // Delete exists ONLY for deactivated finders (the script checks this again). Their leads and history stay in the sheet.
      f.active === 'yes' ? null : f.unpaid > 0 ? h('span', { class: 'mute' }, 'Cannot delete yet: ' + f.unpaid + ' unpaid lead' + (f.unpaid === 1 ? '' : 's')) :
        sureBtn('Delete', 'Tap again: delete ' + f.name + ' for good', 'bad', async () => {
          const r = await api('admin_delete_finder', { finderId: f.finderId, confirm: true });
          if (r.ok) { S.flash = 'Deleted ' + r.name + ' (' + r.finderId + '). Their ' + r.leads + ' lead' + (r.leads === 1 ? '' : 's') + ' and history were kept.'; render(); }
          else { codeBox.textContent = ''; codeBox.append(msg('err', r.message || 'Could not delete.')); }
        })), codeBox)); };
  paint();
}

/* ---------- admin settings ---------- */
const SETTING_GROUPS = [
  ['Money', [
    ['min_payout', 'int', 'Payout amount finders are asked to request at ($)', 'At this amount a finder is asked to request their payout. They can still request sooner. 0 turns the reminder off.'],
    ['pay_remind_days', 'int', 'Days before a scout is reminded to confirm a payment', 'One reminder email goes to a scout who has not confirmed a payment after this many days. 0 turns it off.'],
    ['pay_dispute_days', 'int', 'Days a scout has to say a payment did not arrive', 'After this many days they can only message you. You can still reopen a payment.'],
    ['log_expenses', 'yesno', 'Add scout money to my Expenses', "Negotiation pay, pay for accepted links you have not bought, and bonuses, added when you mark them paid. Finder fees on bought devices stay out: they are in the device cost."]]],
  ['Review requests', [
    ['review_enabled', 'yesno', 'Scouts can ask for a review of a rejected lead', 'Off hides the Request a review card on rejected leads.'],
    ['review_days', 'int', 'Days after a rejection a scout can ask', 'After this many days the card goes away.'],
    ['review_max_open', 'int', 'Reviews one scout can have open at once', 'Stops a scout filing a pile of them. They can ask again when you answer.'],
    ['review_proof_required', 'yesno', 'Ask for a screenshot with every review request']]],
  ['Email receipts: which ones', [
    ['rc_received', 'yesno', 'Lead received', 'Off by default: Gmail only lets a script send about 100 emails a day.'],
    ['rc_opened', 'yesno', 'Lead opened by you', 'Off by default for the same reason.'],
    ['rc_negotiation', 'yesno', 'Lead moved to In negotiation'],
    ['rc_decision', 'yesno', 'Accepted or rejected, with the reason'],
    ['rc_bought', 'yesno', 'Device bought'],
    ['rc_paid', 'yesno', 'Payment sent'],
    ['rc_review', 'yesno', 'Review requested and decided'],
    ['rc_weekly', 'yesno', 'Weekly statement (Sunday evening)', 'What you owe, what you paid and what is waiting. Off by default.']]],
  ['Invites', [
    ['finder_site_url', 'text', 'Address of the finder site (optional)', 'Used in the invite message. Leave empty to use the address you are on now.']]],
  ['Auto-save and limits', [
    ['undo_seconds', 'int', 'Auto-save countdown (seconds)', 'Time a finder has to cancel before a username or picture saves. 0 saves at once.'],
    ['username_wait_days', 'int', 'Days between username changes', '0 means no wait.'],
    ['picture_wait_minutes', 'int', 'Minutes between picture changes', '0 means no wait.'],
    ['password_wait_days', 'int', 'Days between password changes', '0 means no wait. Reset password on the Finders tab always works.'],
    ['comments_public', 'yesno', 'Finders can see each other\'s announcement comments (usernames only)'],
    ['allow_username', 'yesno', 'Finders can change usernames'],
    ['allow_pictures', 'yesno', 'Finders can upload pictures']]],
  ['Leads', [
    ['leads_paused', 'yesno', 'Pause new leads', 'Finders see your message, and anything they send is kept in their Drafts.'],
    ['pause_message', 'text', 'Pause message (optional)'],
    ['daily_cap', 'int', 'Leads per finder in 24 hours'],
    ['max_open_meetups', 'int', 'Unanswered meetups per finder']]],
  ['Gamification', [
    ['gamification', 'yesno', 'Goals, points, levels and pop-ups for finders', 'Off hides all of it for everyone. Money owed and Request payout stay. To switch off one finder, open them on the Finders tab.']]],
  ['What finders see', [
    ['announcement', 'text', 'Announcement (optional)', 'Shown at the top of every finder screen. Empty hides it.'],
    ['pay_by_days', 'int', 'Pay window in days (optional)', 'Empty hides the pay window line.'],
    ['show_leaderboard', 'yesno', 'Show the anonymous leaderboard'],
    ['neg_pay_cents', 'int', 'Pay per negotiation (cents)', 'Paid once per lead, when it first goes In negotiation. 10 means $0.10, 0 turns it off. A new amount applies to new negotiations only; past ones keep the amount they were set at.']]]
];
// Edit the rejection reason chips and their tips: change text, add (up to 12), move up, remove, reset. The preview shows what a finder reads.
function reasonsEditor(box, current) {
  let rows = (Array.isArray(current) ? current : RS).map(x => ({ r: x.r, t: x.t })), sel = 0;
  const card = h('div', { class: 'card' }), list = h('div'), prev = h('div', { class: 'mute', 'aria-live': 'polite' }), out = h('div', { 'aria-live': 'polite' });
  const drawPrev = () => { const x = rows[sel]; prev.replaceChildren(...(x ? [h('span', { class: 'chipr' }, x.r || '(empty reason)'), x.t ? h('div', { style: 'margin-top:4px' }, x.t) : null] : [])); };
  const draw = () => {
    list.replaceChildren(...rows.map((x, i) => {
      const ri = h('input', { value: x.r, maxlength: '60', placeholder: 'Reason chip', 'aria-label': 'Reason ' + (i + 1), oninput: e => { x.r = e.target.value; sel = i; drawPrev(); }, onfocus: () => { sel = i; drawPrev(); } });
      const ti = h('input', { value: x.t, maxlength: '140', placeholder: 'Next time: ...', 'aria-label': 'Tip ' + (i + 1), oninput: e => { x.t = e.target.value; sel = i; drawPrev(); }, onfocus: () => { sel = i; drawPrev(); } });
      return h('div', { class: 'card', style: 'margin:8px 0' }, h('div', { class: 'row', style: 'align-items:center' }, ri,
        h('button', { type: 'button', class: 'btn', style: 'flex:0 0 52px', 'aria-label': 'Move up', disabled: i === 0, onclick: () => { const t = rows[i]; rows[i] = rows[i - 1]; rows[i - 1] = t; sel = i - 1; draw(); } }, 'Up'),
        h('button', { type: 'button', class: 'btn bad', style: 'flex:0 0 72px', 'aria-label': 'Remove reason', onclick: () => { rows.splice(i, 1); sel = Math.max(0, Math.min(sel, rows.length - 1)); draw(); } }, 'Remove')),
        h('label', null, 'Tip for the finder (optional)'), ti);
    }));
    drawPrev();
  };
  const save = h('button', { type: 'button', class: 'btn pri', onclick: async () => {
    out.textContent = '';
    if (rows.some(x => !x.r.trim())) { out.append(msg('err', 'Give every reason a name, or remove the empty one.')); return; }
    save.disabled = true;
    const r = await api('admin_set_reasons', { reasons: rows.map(x => ({ r: x.r.trim(), t: x.t.trim() })) });
    save.disabled = false;
    if (!r.ok) { out.append(msg('err', r.message || 'Could not save.')); return; }
    RS = r.reasons; rows = r.reasons.map(x => ({ r: x.r, t: x.t })); draw(); out.append(msg('good', 'Saved. Your Decision chips and finder tips now use this list.'));
  } }, 'Save reasons');
  card.append(h('h3', null, 'Rejection reasons and tips'), h('div', { class: 'mute' }, 'These are the chips you tap when passing a lead. The tip is what the finder reads under it. Leads already passed keep the reason they were saved with.'),
    list,
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: () => { if (rows.length >= 12) { out.textContent = ''; out.append(msg('warn', 'Up to 12 reasons.')); return; } rows.push({ r: '', t: '' }); sel = rows.length - 1; draw(); const ins = $$('input', list); if (ins.length > 1) ins[ins.length - 2].focus(); } }, 'Add reason'),
      h('button', { type: 'button', class: 'btn', onclick: () => { rows = DEFAULT_REASONS.map(x => ({ r: x.r, t: x.t })); sel = 0; draw(); out.textContent = ''; out.append(msg('warn', 'Reset to the defaults. Save to keep it.')); } }, 'Reset to defaults')),
    h('h3', null, 'What the finder sees'), prev, h('div', { style: 'margin-top:10px' }, save), out);
  draw(); box.append(card);
}
const SETTINGS_SAVED = 'Settings saved. Finders pick them up within a minute or two.';
/* ---------- Admin: Rewards manager (challenges, badges, rewards, events, bonuses, auto-accept) ---------- */
const RW_METRIC_LABEL = { sent: 'Links sent', days: 'Different days with a link', nego: 'Negotiated links', deals: 'Deals', streak: 'Week streak', made: 'Dollars made' };
const RW_FIELDS = {
  challenges: [['name', 'Challenge name', 'text'], ['task', 'What scouts must do', 'text'], ['period', 'Length', 'select', { day: 'Daily', week: 'Weekly', month: 'Monthly' }], ['metric', 'What it counts', 'select', { sent: 'Links sent', days: 'Different days with a link', nego: 'Negotiated links', deals: 'Deals' }], ['target', 'Target', 'num'], ['pts', 'Points', 'num'], ['on', 'Active', 'bool']],
  badges: [['name', 'Badge name', 'text'], ['series', 'Series', 'text'], ['metric', 'What it counts', 'select', RW_METRIC_LABEL], ['target', 'Target', 'num'], ['pts', 'Bonus points', 'num'], ['on', 'Active', 'bool']],
  rewards: [['name', 'Reward name', 'text'], ['kind', 'Kind', 'select', { perk: 'Perk', cash: 'Cash bonus', boost: 'Boost' }], ['cost', 'Cost (points; cash uses the rate)', 'num'], ['needsOk', 'Needs my OK', 'bool'], ['limit', 'Limit per month (0 = none)', 'num'], ['cash', 'Cash amount ($, cash only)', 'num'], ['hours', 'Hours (boost, optional)', 'num'], ['desc', 'Short description (optional)', 'text'], ['on', 'Active', 'bool']],
  events: [['name', 'Event name', 'text'], ['mult', 'Points multiplier (1.1 to 5)', 'num'], ['from', 'Starts (yyyy-mm-dd)', 'text'], ['to', 'Ends (yyyy-mm-dd)', 'text'], ['applies', 'Counts', 'select', { all: 'All links', nego: 'Negotiated links only' }], ['on', 'Active', 'bool']]
};
const RW_NEW = { challenges: { name: '', task: '', period: 'week', metric: 'sent', target: 5, pts: 20, on: true }, badges: { name: '', series: 'Sending', metric: 'sent', target: 10, pts: 20, on: true }, rewards: { name: '', kind: 'perk', cost: 100, needsOk: false, limit: 0, cash: 0, hours: 0, desc: '', on: true }, events: { name: '', mult: 2, from: '', to: '', applies: 'all', on: true } };
async function adminRewards(box) {
  loading(box);
  const j = await api('admin_rewards');
  box.textContent = '';
  if (!j.ok) { box.append(msg('err', j.error === 'unknown' ? 'Rewards turn on after the finder script is updated.' : 'Could not load.')); return; }
  let cfg = JSON.parse(JSON.stringify(j.config)), dirty = false, qd = { queue: j.queue, owed: j.owed };
  const pane = S.rwpane || 'challenges', body = h('div'), bar = h('div', { class: 'ranges rw-nav', role: 'group', 'aria-label': 'Rewards sections' }), out = h('div', { 'aria-live': 'polite' });
  const panes = [['challenges', 'Challenges'], ['badges', 'Badges'], ['rewards', 'Rewards'], ['events', 'Events and bonuses']];
  const save = h('button', { type: 'button', class: 'btn pri', disabled: true }, 'Save changes');
  const mark = () => { dirty = true; save.disabled = false; save.textContent = 'Save changes'; };
  save.addEventListener('click', async () => {
    out.textContent = ''; save.disabled = true;
    let r; try { r = await api('admin_set_rewards', { config: cfg }); } catch (e) { r = null; }
    if (r && r.ok) { cfg = JSON.parse(JSON.stringify(r.config)); qd = { queue: r.queue, owed: r.owed }; dirty = false; out.append(msg('good', 'Saved. Scouts see this the next time they open Rewards.')); draw(); }
    else { save.disabled = false; out.append(msg('err', (r && r.message) || 'Could not save. Nothing was changed.')); }
  });
  const field = (it, f) => {
    const [k, label, type, opts] = f, id = 'rw_' + Math.random().toString(36).slice(2, 8);
    let el;
    if (type === 'bool') { el = h('input', { type: 'checkbox', class: 'tg', role: 'switch', id: id, checked: it[k] === true, onchange: e => { it[k] = e.target.checked; mark(); } }); return h('label', { class: 'opt rw-f', for: id }, el, h('span', null, h('b', null, label))); }
    if (type === 'select') el = h('select', { id: id, onchange: e => { it[k] = e.target.value; mark(); } }, Object.keys(opts).map(v => h('option', { value: v, selected: it[k] === v }, opts[v])));
    else el = h('input', { id: id, value: String(it[k] === undefined || it[k] === null ? '' : it[k]), inputmode: type === 'num' ? 'decimal' : 'text', maxlength: type === 'num' ? '8' : '90', onchange: e => { it[k] = type === 'num' ? Number(e.target.value) : e.target.value; mark(); } });
    return h('div', { class: 'rw-f' }, h('label', { for: id }, label), el);
  };
  const listPane = kind => {
    const items = cfg[kind];
    return [items.map((it, i) => h('div', { class: 'card rw-edit' }, h('div', { class: 'row between' }, h('b', { class: 'grow' }, it.name || 'New item'), h('button', { type: 'button', class: 'btn', 'aria-label': 'Remove ' + (it.name || 'item'), onclick: () => { items.splice(i, 1); mark(); draw(); } }, 'Remove')), h('div', { class: 'rw-grid' }, RW_FIELDS[kind].map(f => field(it, f))))),
      h('button', { type: 'button', class: 'btn', onclick: () => { items.push(Object.assign({}, RW_NEW[kind])); mark(); draw(); } }, 'Add ' + { challenges: 'a challenge', badges: 'a badge', rewards: 'a reward, perk, boost or bonus', events: 'an event' }[kind])];
  };
  const rewardsExtra = () => {
    const a = cfg.auto, sub = (k, label) => h('label', { class: 'opt', style: 'margin-top:8px' }, h('input', { type: 'checkbox', class: 'tg', role: 'switch', checked: a[k] === true, disabled: !a.on, onchange: e => { a[k] = e.target.checked; mark(); } }), h('span', null, h('b', null, label)));
    const master = h('input', { type: 'checkbox', class: 'tg', role: 'switch', id: 'rw_auto', checked: a.on === true, onchange: e => { a.on = e.target.checked; mark(); draw(); } });
    const rate = h('input', { id: 'rw_rate', value: String(cfg.rate), inputmode: 'numeric', maxlength: '4', onchange: e => { cfg.rate = Number(e.target.value); mark(); } });
    const cap = h('input', { id: 'rw_cap', value: String(a.cashCap), inputmode: 'numeric', maxlength: '5', onchange: e => { a.cashCap = Number(e.target.value); mark(); } });
    return [h('div', { class: 'card' }, h('label', { class: 'opt', for: 'rw_auto' }, master, h('span', null, h('b', null, 'Auto-accept claims: ' + (a.on ? 'On' : 'Off')), h('div', { class: 'mute' }, a.on ? 'Claims go through at once, except items marked Needs my OK.' : 'Every claim waits for you.'))),
      sub('perks', 'Perks'), sub('boosts', 'Boosts'), sub('cash', 'Cash bonuses'), h('label', { for: 'rw_cap', style: 'margin-top:8px' }, 'Auto-accepted cash limit per scout a month ($)'), cap),
      h('div', { class: 'card' }, h('h3', null, 'Cash rate'), h('label', { for: 'rw_rate' }, 'Points that buy $1. Every cash reward costs its dollars times this, worked out when you save.'), rate)];
  };
  const act = async (action, b, text) => { let r; try { r = await api(action, b); } catch (e) { r = null; } if (r && r.ok) { qd = { queue: r.queue, owed: r.owed }; if (text) toast(text); draw(); } else toast((r && r.message) || 'Could not do that.'); };
  const queueCard = () => [h('div', { class: 'card' }, h('h3', null, 'Waiting for you'), qd.queue.length ? qd.queue.map(x => h('div', { class: 'rw-item' }, h('div', { class: 'row between' }, h('b', { class: 'grow' }, x.finder + ': ' + x.name), h('span', { class: 'rw-tag' }, x.cost + ' pts')),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn pri', onclick: () => act('admin_reward_decide', { finderId: x.finderId, claimId: x.claimId, approve: true }, 'Approved') }, 'Approve'), h('button', { type: 'button', class: 'btn', onclick: () => act('admin_reward_decide', { finderId: x.finderId, claimId: x.claimId, approve: false }, 'Declined, points returned') }, 'Decline')))) : h('div', { class: 'mute' }, 'Nothing is waiting. Claims that need you show up here.')),
    h('div', { class: 'card' }, h('h3', null, 'Cash bonuses to pay'), qd.owed.length ? qd.owed.map(x => h('div', { class: 'rw-item' }, h('div', { class: 'row between' }, h('b', { class: 'grow' }, x.finder + ': ' + cad(x.cash)), h('span', { class: 'mute' }, x.name)), holdBtn('Hold: mark paid', 'ok', () => act('admin_reward_paid', { finderId: x.finderId, claimId: x.claimId }, 'Marked paid')))) : h('div', { class: 'mute' }, 'None owed. Pay these yourself, then hold to mark them paid.'))];
  const bonusCard = () => {
    const who = h('select', { id: 'rw_who' }, h('option', { value: '' }, 'Pick a scout')), pts = h('input', { id: 'rw_bp', inputmode: 'numeric', maxlength: '4', placeholder: 'e.g. 50' }), note = h('input', { id: 'rw_bn', maxlength: '80', placeholder: 'Why (optional)' });
    api('admin_finders').then(r => { if (r && r.ok) r.finders.filter(f => f.activated).forEach(f => who.append(h('option', { value: f.finderId }, f.name || f.username || f.finderId))); }).catch(() => { });
    return h('div', { class: 'card' }, h('h3', null, 'Give a bonus'), h('label', { for: 'rw_who' }, 'Scout'), who, h('label', { for: 'rw_bp' }, 'Points'), pts, h('label', { for: 'rw_bn' }, 'Note (optional)'), note,
      holdBtn('Hold to send bonus', 'pri', async () => { if (!who.value || !(Number(pts.value) >= 1)) { toast('Pick a scout and a number of points.'); return; } await act('admin_reward_bonus', { finderId: who.value, points: Number(pts.value), note: note.value.trim() }, 'Bonus sent'); pts.value = ''; note.value = ''; }));
  };
  function draw() {
    S.rwpane = S.rwpane || pane;
    bar.replaceChildren(...panes.map(([k, t]) => h('button', { type: 'button', class: 'slot', 'aria-pressed': String(k === S.rwpane), onclick: () => { S.rwpane = k; draw(); } }, t)));
    const k = S.rwpane;
    body.replaceChildren(...[].concat(k === 'rewards' ? [rewardsExtra(), queueCard(), listPane('rewards')] : k === 'events' ? [listPane('events'), bonusCard()] : [listPane(k)]).flat(2).filter(Boolean));
  }
  box.append(h('h2', null, 'Rewards'), h('div', { class: 'mute' }, j.isDefault ? 'Showing the starter set. Nothing changes for scouts until you save.' : 'Your saved set.'), bar, body, out, h('div', { class: 'row', style: 'margin-top:12px' }, save));
  draw();
}
async function adminSettings(box) {
  loading(box);
  const j = await api('admin_settings');
  box.textContent = '';
  if (!j.ok) { box.append(msg('err', j.error === 'unknown' ? 'Settings turn on after the finder script is updated.' : j.message || 'Could not load.')); return; }
  const inputs = {}, out = h('div', { 'aria-live': 'polite' });
  if (Date.now() - (S.savedAt || 0) < 6000) out.append(msg('good', SETTINGS_SAVED));   // the screen redraws after a save; keep the answer visible
  let shown = j.settings;
  SETTING_GROUPS.forEach(([name, rows]) => {
    const card = h('div', { class: 'card' }, h('h3', null, name));
    rows.forEach(([k, type, label, help]) => {
      if (shown[k] === undefined) return;
      const id = 'set_' + k, note = help ? h('div', { class: 'mute' }, help) : null;
      if (type === 'yesno') { inputs[k] = h('input', { type: 'checkbox', class: 'tg', role: 'switch', id: id, checked: shown[k] === true }); card.append(h('label', { class: 'opt', style: 'margin-top:10px' }, inputs[k], h('span', null, h('b', null, label), note))); return; }
      inputs[k] = h('input', Object.assign({ id: id, value: String(shown[k]) }, type === 'int' ? { inputmode: 'numeric', maxlength: '6' } : { maxlength: k === 'announcement' ? '300' : '200' }));
      if (k === 'neg_pay_cents') {
        // A stepper in 5 cent steps (you can still type any whole number of cents).
        const cents = () => { const n = parseInt(inputs[k].value, 10); return isNaN(n) ? 0 : n; }, proj = h('div', { class: 'mute', 'aria-live': 'polite' });
        const show = () => { proj.textContent = cad(cents() / 100) + ' per negotiation. 7 negotiations would cost ' + cad(7 * cents() / 100) + '.'; };
        const step = d => () => { inputs[k].value = String(Math.max(0, Math.min(500, cents() + d))); show(); };
        inputs[k].addEventListener('input', show);
        card.append(h('label', { for: id }, label), h('div', { class: 'row', style: 'align-items:center' }, h('button', { type: 'button', class: 'btn', style: 'flex:0 0 52px', 'aria-label': 'Decrease by 5 cents', onclick: step(-5) }, '-'), inputs[k], h('button', { type: 'button', class: 'btn', style: 'flex:0 0 52px', 'aria-label': 'Increase by 5 cents', onclick: step(5) }, '+')), proj);
        show(); if (note) card.append(note); return;
      }
      card.append(h('label', { for: id }, label), inputs[k]); if (note) card.append(note);
    });
    box.append(card);
  });
  receiptsCard(box);
  speedCard(box);
  const noteBox = h('input', { type: 'checkbox', id: 'set_notedock', checked: noteOn(), onchange: e => noteSetOn(e.target.checked) });
  box.append(h('div', { class: 'card' }, h('h3', null, 'Notifications'), h('label', { class: 'opt', style: 'margin-top:10px' }, noteBox, h('span', null, h('b', null, 'Show notification bubbles'), h('div', { class: 'mute' }, 'Payout requests, disputes, payment messages, new leads and price suggestions. Bubbles on wide screens, a small pull-down tab on phones. Applies at once and is saved on this device only.')))));
  reasonsEditor(box, j.reasons);
  gameEditor(box, j.game);
  pointsEditor(box, j.game);
  const save = h('button', { type: 'button', class: 'btn pri', onclick: async () => {
    const changed = {};
    Object.keys(inputs).forEach(k => { const el = inputs[k], v = el.type === 'checkbox' ? el.checked : el.value.trim(); if (String(v) !== String(shown[k])) changed[k] = v; });
    out.textContent = '';
    if (!Object.keys(changed).length) { out.append(msg('warn', 'Nothing has changed.')); return; }
    save.disabled = true; out.append(h('div', { class: 'mute' }, 'Saving...'));
    const r = await api('admin_set_settings', { settings: changed });
    save.disabled = false; out.textContent = '';
    if (!r.ok) { out.append(msg('err', r.message || 'Could not save.')); return; }
    shown = r.settings; S.savedAt = Date.now(); out.append(msg('good', SETTINGS_SAVED));
  } }, 'Save settings');
  box.append(h('div', { class: 'card' }, save, out));
}
// The one-time welcome message every finder gets.
const WELCOME_LINES = ['Find phones, laptops and PCs.',
  'Send each listing with the Send a lead button. If you negotiated with the seller, pick that option.',
  'Follow your leads under "My leads". You are paid when your lead is bought or accepted for pay; the pay scheme is under "Earnings".',
  'Check "Price targets" for what to pay, and "Announcements" for news.'];
const welcomeBody = () => [h('p', null, 'Glad to have you. Here is your role in short:'), h('ul', null, WELCOME_LINES.map(t => h('li', null, t))), h('p', null, h('b', null, 'Good luck!'))];
// "Got it" is remembered on this device the moment you tap it, so the welcome never comes back as new, even after a reload
// or if the server did not save it (or on purpose: signed in with your admin password, the real finder still gets theirs).
const welcomeKey = () => 'fp.welcomeSeen.' + S.finderId;
function welcomeMessage(p) {
  return h('div', { class: 'card hello', role: 'region', 'aria-label': 'Welcome message' }, h('h3', null, 'Welcome to the team, ' + p.name + '!'),
    ...welcomeBody(),
    h('button', { type: 'button', class: 'btn pri', onclick: async e => {
      e.currentTarget.disabled = true;
      lsSet(welcomeKey(), new Date().toISOString());
      try { await api('welcome_seen'); } catch (x) { }              // if this does not get through, it is sent again next time Home opens
      goTab('news');
    } }, 'Got it'));
}
// The pause notice shows on every finder screen; announcements and the welcome message only on Home.
function finderNotices() {
  const slot = h('div'), tok = S.token, as = S.asFinder, home = S.tab === 'home' && !S.openFind;
  api('profile').then(p => {
    if (!p || !p.ok || !p.opts || S.token !== tok || S.asFinder !== as) return;
    S.opts = p.opts;
    if (p.welcome && !as) {
      if (!lsGet(welcomeKey(), null)) { if (home) slot.append(welcomeMessage(p)); }
      else if (home && !p.adminActing) api('welcome_seen').catch(() => { });
    }
    if (home && p.opts.announcement) slot.append(h('div', { class: 'msg good notice' }, p.opts.announcement));
    if (p.opts.leadsPaused) slot.append(h('div', { class: 'msg warn notice' }, p.opts.pauseMessage || 'New leads are paused right now.'));
  }).catch(() => { });
  if (home) {
    const posted = h('div');
    slot.append(posted);
    api('announcements').then(j => { if (j && j.ok && S.token === tok && S.asFinder === as) posted.replaceChildren(...j.items.filter(n => !isPast(n)).map(newAnnouncement)); }).catch(() => { });
  }
  return slot;
}

/* ---------- Diagnosis (your side): what is going wrong or slow for scouts, and a report to paste to Claude ---------- */
const DG_CSS = '.dg-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.dg-tiles .card{margin:0}.dg-tiles b{display:block;font-size:28px}.dg-row{border-top:1px solid var(--p-line);padding:10px 0}.dg-head{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.dg-head b{flex:1 1 220px;overflow-wrap:anywhere}.dg-tag{border:1px solid var(--p-line);border-radius:6px;padding:1px 8px;font-size:13px}.dg-tag.bad{color:var(--p-bad);border-color:var(--p-bad)}.dg-tag.warn{color:var(--p-warn);border-color:var(--p-warn)}.dg-pre{white-space:pre-wrap;overflow-wrap:anywhere;font:12.5px/1.6 ui-monospace,monospace;font-variant-numeric:slashed-zero;margin:10px 0;padding:12px;border:1px solid var(--p-line);border-radius:10px}.dg-table{width:100%;border-collapse:collapse;font-size:14px;text-align:left}.dg-table td,.dg-table th{padding:8px 6px 8px 0;border-top:1px solid var(--p-line)}.dg-scroll{overflow-x:auto}@media (max-width:640px){.dg-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}}';
const DG_KIND = { error: 'Error', crash: 'Crash', slow: 'Slow', send: 'Failed send', load: 'Did not load', server: 'Script error' };
const DG_NAMES = { submit: 'Send lead', check_dup: 'Duplicate check', finder_boot: 'Load scout screens', login: 'Sign in', 'page open': 'Page opens', meet_slots: 'Meetup times', link_preview: 'Link preview', my_finds: 'My leads list', my_payouts: 'Earnings', activate: 'Sign up' };
const dgName = a => DG_NAMES[a] || (/^screen: /.test(a) ? 'Screen: ' + a.slice(8) : a || 'Page');
const dgSec = ms => (ms / 1000).toFixed(ms < 10000 ? 1 : 0) + ' s';
function dgAdvice(g) {
  const m = g.message || '';
  if (g.kind === 'server') return 'The script itself failed. Copy the report to Claude.';
  if (g.kind === 'crash') return 'A bug in the page. Copy the report to Claude.';
  if (/^busy/.test(m) || /lead not sent: busy/.test(m)) return 'Several people were saving at once.';
  if (/network/.test(m)) return 'Often weak phone signal. If many scouts hit it at the same time, check that the script deployment is up.';
  if (/not-json/.test(m)) return 'Check Apps Script: Deploy > Manage deployments, access set to Anyone.';
  if (g.kind === 'slow') return 'Compare the script time with the total in the report: the difference is the phone and its connection.';
  return 'Copy the report to Claude.';
}
const dgTitle = g => g.kind === 'slow' || g.kind === 'load' ? g.message : dgName(g.action) + ': ' + g.message;
const dgList = o => Object.keys(o).sort((a, b) => o[b] - o[a]).map(k => k + ' (' + o[k] + ')').join(', ');
function dgBlock(g, i, n, j) {
  const last = g.samples[g.samples.length - 1] || {}, sv = g.samples.map(x => x.server).filter(Boolean).pop(), sp = j.speed.find(x => x.name === g.action);
  const L = ['PROBLEM ' + i + ' of ' + n + ': ' + dgTitle(g) + '   ID ' + g.id,
    'Status: ' + (g.status === 'back' ? 'CAME BACK after being marked fixed' : g.status === 'fixed' ? 'marked fixed, not seen since' : 'open'),
    'Type: ' + DG_KIND[g.kind] + '. Count: ' + g.count + ' in ' + j.days + ' day(s), ' + g.scouts + ' scout(s).' + (sp && sp.n ? ' This action: ' + sp.bad + ' of ' + sp.n + ' calls failed, average ' + dgSec(sp.sum / sp.n) + ', slowest ' + dgSec(sp.max) + '.' : ''),
    'First seen: ' + g.first + '. Last seen: ' + g.last,
    'Where: screen "' + (g.screen || '?') + '", action "' + (g.action || '?') + '"',
    'Error: ' + g.message,
    g.code ? 'Code: ' + g.code : '',
    g.maxMs ? 'Time taken: average ' + dgSec(g.avgMs) + ', longest ' + dgSec(g.maxMs) : '',
    'Versions: site build ' + (Object.keys(g.builds).join(', ') || '?') + ', script version ' + j.script,
    'Devices: ' + (dgList(g.devices) || '?'),
    'Conditions: ' + (dgList(g.nets) || '?') + '; app in background ' + g.hidden + ' of ' + g.count + '; tries up to ' + Math.max(0, ...g.samples.map(x => x.tries || 0)),
    sv ? 'Script side: request arrived, took ' + dgSec(sv.ms) + ', waited for lock ' + dgSec(sv.lockMs) + (sv.saved === true ? ', lead WAS saved' : sv.saved === false ? ', lead was not saved' : '') + (sv.error ? ', script error: ' + sv.error : '') + (sv.parts ? ', parts: ' + Object.keys(sv.parts).map(k => k + ' ' + dgSec(sv.parts[k])).join(', ') : '') : (g.kind === 'error' || g.kind === 'slow' ? 'Script side: no record (it never arrived, or it was quick on the script)' : ''),
    last.crumbs && last.crumbs.length ? 'Steps before the latest one:\n  ' + last.crumbs.join('\n  ') : '',
    g.others ? 'Other scouts with problems within a minute of the latest: ' + g.others : '',
    g.fixed ? 'Earlier fix: marked fixed ' + g.fixed.at + (g.fixed.note ? ', note "' + g.fixed.note + '"' : '') : ''];
  return L.filter(Boolean).join('\n');
}
function dgReport(j) {
  const list = j.problems.filter(g => g.status !== 'fixed');
  return ['FINDER PORTAL DIAGNOSIS, last ' + j.days + ' day(s), made ' + new Date().toISOString() + ', site build ' + FP_BUILD + ', script version ' + j.script,
    'Errors ' + j.totals.errors + ', slow ' + j.totals.slow + ', failed sends ' + j.totals.sends + ', scouts affected ' + j.totals.scouts + '. Files: finder-portal/finder-app.js, finder-portal/finder-apps-script.gs.', '']
    .concat(list.map((g, i) => dgBlock(g, i + 1, list.length, j) + '\n'), ['SPEED (count, average, slowest, over 3 s, failed)'], j.speed.map(x => x.name + ': ' + x.n + ', ' + dgSec(x.sum / (x.n || 1)) + ', ' + dgSec(x.max) + ', ' + x.slow + ', ' + x.bad)).join('\n');
}
let DG_DAYS_SEL = 7;
async function diagnosis(box) {
  const view = h('div'); box.append(h('style', null, DG_CSS), h('h2', null, 'Diagnosis'), h('div', { class: 'mute' }, 'Scout side only. Scouts never see this.'), view);
  const paint = async force => {
    if (!view.firstChild) loading(view);
    const j = await api('admin_diag', { days: DG_DAYS_SEL }, force === true);
    if (!view.isConnected) return;
    view.textContent = ''; view.removeAttribute('aria-busy');
    if (!j || !j.ok) { view.append(msg('err', j && j.error === 'unknown' ? 'Update the finder script (paste the new one, run setupTabs, deploy a New version) to switch on Diagnosis.' : (j && j.message) || 'Could not load. Check your connection and try again.'), h('button', { type: 'button', class: 'btn', onclick: () => paint(true) }, 'Try again')); return; }
    view.append(h('div', { class: 'row', role: 'group', 'aria-label': 'Time range', style: 'margin:10px 0' }, ...[[1, '24 hours'], [7, '7 days'], [30, '30 days']].map(([d, t]) => h('button', { type: 'button', class: 'btn' + (DG_DAYS_SEL === d ? ' pri' : ''), 'aria-pressed': String(DG_DAYS_SEL === d), onclick: () => { DG_DAYS_SEL = d; view.textContent = ''; paint(); } }, t)), h('button', { type: 'button', class: 'btn', onclick: () => paint(true) }, 'Refresh')));
    view.append(h('div', { class: 'dg-tiles' }, ...[['Errors', j.totals.errors, 'including crashes'], ['Slow loads', j.totals.slow, 'over 3 seconds'], ['Failed sends', j.totals.sends, 'leads that did not go'], ['Scouts affected', j.totals.scouts, 'had any problem']].map(([t, v, n]) => h('div', { class: 'card' }, h('span', { class: 'mute' }, t), h('b', null, String(v)), h('span', { class: 'mute' }, n)))));
    const probs = h('div', { class: 'card' }, h('h3', null, 'Problems, worst first'));
    if (!j.problems.length) probs.append(h('p', { class: 'mute' }, j.on ? 'Nothing recorded in this period. Problems show up here within a few minutes of a scout hitting one.' : 'Collecting is off. Turn it on below to start recording.'));
    j.problems.forEach(g => {
      const note = h('input', { maxlength: '120', placeholder: 'What was changed', 'aria-label': 'Fix note (optional)' });
      const det = h('details', { class: 'dg-row' }, h('summary', null, h('span', { class: 'dg-head' },
        h('span', { class: 'dg-tag ' + (g.kind === 'slow' ? 'warn' : 'bad') }, DG_KIND[g.kind]), g.status === 'back' ? h('span', { class: 'dg-tag bad' }, 'Came back') : g.status === 'fixed' ? h('span', { class: 'dg-tag' }, 'Fixed') : null,
        h('b', null, dgTitle(g)), h('span', { class: 'mute' }, g.count + (g.count === 1 ? ' time, ' : ' times, ') + g.scouts + (g.scouts === 1 ? ' scout, ' : ' scouts, ') + fmt(g.last)))));
      det.append(h('p', null, h('b', null, 'Try this: '), dgAdvice(g)),
        h('div', { class: 'dg-pre' }, dgBlock(g, 1, 1, j)),
        h('div', { class: 'mute' }, 'Latest: ' + g.samples.slice().reverse().map(x => (x.finderId || 'script') + ' ' + fmt(x.at)).join(', ')));
      if (g.status !== 'fixed') det.append(h('label', null, 'Fix note (optional)'), note);
      det.append(h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { type: 'button', class: 'btn', onclick: async ev => { const b = ev.currentTarget; b.disabled = true; const r = await api('admin_diag_fix', { id: g.id, fixed: g.status !== 'fixed', note: note.value }); if (r && r.ok) paint(true); else { b.disabled = false; b.textContent = 'Could not save, try again'; } } }, g.status === 'fixed' ? 'Reopen' : 'Mark fixed'),
        h('button', { type: 'button', class: 'btn', onclick: ev => dgCopy(ev.currentTarget, dgBlock(g, 1, 1, j)) }, 'Copy this one')));
      probs.append(det);
    });
    view.append(probs);
    const sp = h('div', { class: 'card' }, h('h3', null, 'Speed by screen and action'));
    if (!j.speed.length) sp.append(h('p', { class: 'mute' }, 'No timings yet. They arrive a couple of minutes after a scout uses the site.'));
    else sp.append(h('div', { class: 'dg-scroll' }, h('table', { class: 'dg-table' }, h('thead', null, h('tr', null, ...['What', 'Average', 'Slowest', 'Failed', 'Verdict'].map(t => h('th', null, t)))), h('tbody', null, ...j.speed.map(x => {
      const avg = x.sum / (x.n || 1), v = x.bad && x.bad / x.n >= 0.1 ? ['Failing', 'var(--p-bad)'] : avg > 3000 ? ['Slow', 'var(--p-warn)'] : ['OK', 'inherit'];
      return h('tr', null, h('td', null, dgName(x.name), h('span', { class: 'mute' }, ' x' + x.n)), h('td', null, dgSec(avg)), h('td', null, dgSec(x.max)), h('td', null, String(x.bad)), h('td', { style: 'color:' + v[1] }, v[0]));
    })))));
    view.append(sp);
    const sw = h('input', { type: 'checkbox', class: 'tg', role: 'switch', id: 'dg_on', checked: j.on, onchange: async e => { const el = e.target, r = await api('admin_diag_set', { on: el.checked }); if (!r || !r.ok) el.checked = !el.checked; else paint(true); } });
    view.append(h('div', { class: 'row', style: 'margin:12px 0;align-items:center' }, h('button', { type: 'button', class: 'btn pri', onclick: ev => dgCopy(ev.currentTarget, dgReport(j)) }, 'Copy report for Claude'), holdBtn('Clear log', 'bad', async () => { const r = await api('admin_diag_clear'); if (r && r.ok) paint(true); })),
      h('label', { class: 'opt' }, sw, h('span', null, h('b', null, 'Collect diagnostics'), h('div', { class: 'mute' }, 'Records time, scout ID, device and browser, screen, timings, error text, code line, versions and the last few screens. Links and contact details are stripped; typed text is not recorded. Kept 30 days.'))));
  };
  await paint();
}
async function dgCopy(b, text) {
  const was = b.textContent;
  try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch (e) { b.textContent = 'Could not copy'; }
  setTimeout(() => { b.textContent = was; }, 1500);
}

/* ---------- shell ---------- */
// If one screen breaks, show a calm message with a Reload button instead of a blank page. Drafts and queued leads live on the device and are not touched.
function showCrash(where, e) {
  try { console.error('Finder portal problem in ' + where, e); } catch (x) { }
  dgCrash(where, e);
  try {
    const el = ROOT && $('#crash'); if (!el) return;
    el.textContent = '';
    el.append(h('div', { class: 'msg err', role: 'alert' }, 'Something went wrong on this screen. Your drafts and any leads waiting to send are safe on this device. ',
      h('button', { class: 'btn', type: 'button', onclick: () => render() }, 'Reload this screen')));
  } catch (x) { }
}
function guard(where, fn) {
  if (where !== DG.screen) { dgCrumb('screen ' + where); DG.screen = where; }
  const started = performance.now();
  try { const r = fn(); if (r && typeof r.then === 'function') r.catch(e => showCrash(where, e)); dgScreen(where, started, r); } catch (e) { showCrash(where, e); }
}
// Redrawing the screen you are already on (after a save, a send or a background update) must not look like a reload:
// a still copy of what you were looking at stays up until the new screen has its data, and you keep your place.
let SHOWN = '', HOLD = null;
function endHold() { if (!HOLD) return; const x = HOLD; HOLD = null; x.stop(); }
// A redraw keeps what you had open: expanded sections (like Closed) and the button or field you were on.
function snapUi(app) {
  try { const a = ROOT.activeElement, k = a && app.contains(a) ? (a.id ? '#' + a.id : a.dataset && a.dataset.key ? '[data-key="' + a.dataset.key + '"]' : '') : ''; return { d: $$('details', app).map(x => x.open), k: k }; } catch (e) { return null; }
}
function restoreUi(app, ui) {
  if (!ui) return;
  try {
    const ds = $$('details', app); if (ds.length === ui.d.length) ds.forEach((x, i) => { if (ui.d[i] && !x.open) x.open = true; });
    if (ui.k) { const el = app.querySelector(ui.k); if (el && el !== ROOT.activeElement) el.focus({ preventScroll: true }); }
  } catch (e) { }
}
function holdScreen() {
  const app = $('#app'); if (!app || !app.firstChild || $('.skel', app)) return null;
  const copy = app.cloneNode(true), from = $$('input,textarea,select', app);
  $$('input,textarea,select', copy).forEach((e, i) => { try { if (e.type !== 'file') { e.value = from[i].value; e.checked = from[i].checked; } } catch (x) { } e.removeAttribute('name'); });
  copy.removeAttribute('id'); $$('[id]', copy).forEach(e => e.removeAttribute('id'));
  copy.setAttribute('inert', ''); copy.setAttribute('aria-hidden', 'true'); copy.classList.add('held');
  return copy;
}
function showHeld(copy, y, ui) {
  const app = $('#app'); if (!$('.skel', app)) { scrollTo(scrollX, y); restoreUi(app, ui); return; }
  // The copy borrows the app's look while the real screen loads out of sight.
  copy.id = 'app'; app.style.display = 'none'; app.after(copy); scrollTo(scrollX, y);
  const done = () => { if (!$('.skel', app)) endHold(); };
  const mo = new MutationObserver(done), timer = setTimeout(endHold, 45000);
  mo.observe(app, { childList: true, subtree: true });
  HOLD = { stop: () => { mo.disconnect(); clearTimeout(timer); const at = scrollY; copy.remove(); app.style.display = ''; scrollTo(scrollX, at); restoreUi(app, ui); } };
}
let RS_TOK = null;
function render(notice) {
  endHold();
  if (S.role === 'admin' && !S.asFinder && S.token && RS_TOK !== S.token) { RS_TOK = S.token; loadReasons(); }       // your chip list, loaded once per sign-in
  const key = [S.role, S.asFinder, S.tab, S.openFind || '', S.brief ? 'b' : '', S.tour ? 't' + S.tour.n : '', S.help ? 'h' : ''].join('|');
  const copy = S.role && key === SHOWN ? holdScreen() : null, y = scrollY, ui = copy ? snapUi($('#app')) : null;
  SHOWN = S.role ? key : '';
  draw(notice);
  if (copy) showHeld(copy, y, ui);
}
// A phone cannot fit every admin tab: four stay in the bar and the rest open from More. Wider screens show them all.
const ADMIN_MAIN = ['queue', 'sched', 'payouts', 'finders'];
function adminMore(app, bar) {
  const rest = $$('.tab', bar).filter(b => ADMIN_MAIN.indexOf(b.getAttribute('data-tab')) < 0);
  bar.classList.add('abar'); rest.forEach(b => b.classList.add('amor'));
  let open = [];
  const close = () => { open.forEach(x => x.remove()); open = []; more.setAttribute('aria-expanded', 'false'); };
  const more = h('button', { type: 'button', class: 'amore', 'aria-haspopup': 'menu', 'aria-expanded': 'false', onclick: () => {
    if (open.length) { close(); return; }
    const menu = h('div', { class: 'amenu', role: 'menu', onkeydown: e => { if (e.key === 'Escape') { close(); more.focus(); } } },
      rest.map(b => h('button', { type: 'button', role: 'menuitem', 'aria-current': b.getAttribute('aria-selected') === 'true' ? 'page' : null, onclick: () => goTab(b.getAttribute('data-tab')) }, b.textContent)));
    open = [h('button', { type: 'button', class: 'amscrim', 'aria-label': 'Close menu', onclick: close }), menu];
    app.append(...open); more.setAttribute('aria-expanded', 'true'); menu.firstChild.focus();
  } }, 'More');
  if (rest.some(b => b.getAttribute('aria-selected') === 'true')) more.setAttribute('data-on', '');
  bar.append(more);
}
function draw(notice) {
  if (S.tab === 'send') { S.tab = 'home'; S.sendAuto = true; }   // older paths (a shared link, a saved draft) ask for the form this way
  selecting(false); DOCK_KEYS = null; document.documentElement.classList.remove('fp-panel'); if (HOST) HOST.removeAttribute('data-docked');
  try { const cr = ROOT && $('#crash'); if (cr) cr.textContent = ''; } catch (x) { }
  $('#app').classList.toggle('auth', !S.role);
  HOST.toggleAttribute('data-out', !S.role);
  if (!S.role) { closeSend(true); $('#who').textContent = ''; if (ND.root) ND.root.textContent = ''; renderAuth(notice); return; }
  const app = $('#app'); app.textContent = '';
  const acting = S.role === 'admin' && S.asFinder;
  $('#who').textContent = '';
  const newHdr = (S.role === 'finder' || acting) && !HOST.classList.contains('fp-embed'), twin = newHdr ? headerTwin() : null;
  closeAcct(); $('#who').classList.toggle('newhdr', newHdr); $('#who').classList.toggle('fin', newHdr && !acting);
  if (S.role === 'finder' || acting) { const av = headerAvatar(twin); if (!newHdr) $('#who').append(av); }
  $('#who').append(acting ? 'Admin, acting as ' + S.asFinder + ' ' : (S.role === 'admin' ? 'Admin ' : h('span', { class: 'whoname' }, S.name + ' ')), h('button', { class: 'btn', onclick: () => { if (confirm('Sign out of Finder Portal?')) signOut(false); } }, 'Sign out'));
  if (S.role === 'finder' && !acting) $('#who').append(' ', helpButton());
  if (newHdr) $('#who').append(headerControls(twin));
  if (S.brief && S.role === 'finder') { closeSend(true); briefing(app); return; }
  if ((S.tour || S.help) && S.role === 'finder' && !acting) { if (S.help) loadTour().then(() => { if (S.help && !S.tour && app.isConnected) { app.textContent = ''; helpHub(app); } }); tourScreen(app); return; }
  const content = h('div');
    const tabsFor = (S.role === 'admin' && !acting) ? [['queue', 'Queue'], ['sched', 'Schedule'], ['payouts', 'Payouts'], ['disputes', 'Disputes'], ['board', 'Scoreboard'], ['rewards', 'Rewards'], ['guide', 'Price guide'], ['news', 'Announcements'], ['finders', 'Finders'], ['diag', 'Diagnosis'], ['settings', 'Settings']] : [['home', 'Home'], ['rewards', 'Rewards'], ['mine', 'My leads'], ['prices', 'Price targets'], ['earn', 'Earnings'], ['news', 'Announcements'], ['profile', 'Profile']];
  const bar = h('div', { class: 'tabs', role: 'tablist', onkeydown: e => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; const t = $$('.tab', bar), i = t.indexOf(e.target); if (i < 0) return; e.preventDefault(); t[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : t.length - 1)) % t.length].focus(); } }, tabsFor.map(([k, t]) => h('button', { class: 'tab', role: 'tab', 'data-tab': k, 'aria-selected': String(S.tab === k && !S.openFind), onclick: () => { S.tab = k; S.openFind = null; render(); } }, t)));
  // Phones show Home, My leads, Send, Earnings and Rewards in the bar. Announcements, Price targets and Profile sit in the header (bell and account menu); wider screens show every tab.
  if (S.role === 'finder' || acting) {
    const extra = ['drafts', 'prices', 'news', 'profile'];
    $$('.tab', bar).forEach((b, i) => { if (extra.indexOf(tabsFor[i][0]) >= 0) b.classList.add('sec'); });
    bar.classList.add('fbar');
  }
  if (S.role === 'admin' && !acting && !HOST.classList.contains('fp-embed')) adminMore(app, bar);
  if (acting) app.append(msg('warn', 'You are acting as a finder. Everything you do is recorded as "admin acting as ' + S.asFinder + '".'), h('button', { class: 'btn', onclick: () => { S.asFinder = ''; S.tab = 'queue'; S.openFind = null; render(); } }, 'Back to admin'));
  if (S.role === 'finder' || acting) { bar.prepend(sendLauncher(), h('div', { class: 'sbnote', hidden: true }, 'Draft kept. Tap to continue.')); refreshSendDot(); gameTab(bar); app.append(finderNotices()); }
  if (S.role === 'finder' && !acting) checkPayConfirm();
  if (S.sendAuto) { S.sendAuto = false; setTimeout(openSend, 0); }
  if (HOST.classList.contains('fp-embed')) app.append(h('div', { class: 'fpbar' }, bar, h('div', { class: 'fpwho' }, ...$('#who').childNodes)), content);
  else app.append(bar, content);
  // Your side has more tabs than a phone can show at once: the bar scrolls, so keep the open one in view.
  if (S.role === 'admin' && !acting) { const on = $('.tab[aria-selected="true"]', bar); if (on && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2; }
  const adminView = S.role === 'admin' && !acting;
  if (adminView && !S.openFind && !HOST.classList.contains('fp-embed')) app.insertBefore(searchBar(), content);
  if (adminView) { checkPayRequests(); checkPayEvents(); matchPop(); api('admin_reviews').then(r => { const b = r && r.ok && r.stats && r.stats.open ? $('.tab[data-tab="disputes"]') : null; const mk = () => h('span', { class: 'revbadge', style: 'margin-left:6px;padding:0 6px;border-radius:9px;background:var(--p-bad,#c0392b);color:#fff;font-size:12px' }, String(r.stats.open)); if (b && !b.querySelector('.revbadge')) { b.append(mk()); const m = $('.amore'); if (m && !m.querySelector('.revbadge')) m.append(mk()); } }).catch(() => { }); }
  noteDock();
  countNews();
  countPrices();
  guard(S.openFind ? 'lead' : S.tab, () => {
    if (S.openFind) return findDetail(content, adminView);
    else if (S.tab === 'home') content.append(homeScreen());
    else if (S.tab === 'send') content.append(sendForm());
    else if (S.tab === 'drafts') { setTimeout(recheckDrafts, 0); return draftsScreen(content); }
    else if (S.tab === 'mine') return myLeads(content);
    else if (S.tab === 'profile') return profile(content);
    else if (S.tab === 'queue') return queue(content);
    else if (S.tab === 'finders') return finders(content);
    else if (S.tab === 'settings') return adminSettings(content);
    else if (S.tab === 'diag' && adminView) return diagnosis(content);
    else if (S.tab === 'sched') return schedule(content);
    else if (S.tab === 'payouts') return payouts(content);
    else if (S.tab === 'disputes') return disputes(content);
    else if (S.tab === 'board') return scoreboard(content);
    else if (S.tab === 'guide') return guideEditor(content);
    else if (S.tab === 'earn') return earnings(content);
    else if (S.tab === 'rewards') return adminView ? adminRewards(content) : rewards(content);
    else if (S.tab === 'news') return news(content, adminView);
    else if (S.tab === 'prices') return priceTargets(content);
  });
  if (!S.openFind && (S.tab === 'profile' || (S.tab === 'settings' && adminView)) && !HOST.classList.contains('fp-embed')) app.append(appearance());
}

/* ---------- admin link lookup (used by the search bar here and by Search Anything on the dashboard) ---------- */
const LINK_RE = /^\s*((https?:\/\/)\S+|((www|m)\.)?(facebook|kijiji|craigslist|ebay|offerup)\.(com|ca)\/\S+)|facebook\.com\/share\//i;
const isLink = q => LINK_RE.test(String(q || ''));
const LK_CSS = '.lk{display:flex;flex-direction:column;gap:10px;margin:10px 0;padding:0 8px;text-align:left;font-size:14px;overflow-wrap:anywhere}.lk-c{border:1px solid var(--p-line,var(--line,#2a303b));border-radius:14px;padding:12px 14px}.lk-m{color:var(--p-mute,var(--muted,#8fa0b3));font-size:12.5px}.lk-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px}.lk-g b{display:block;font-size:20px}.lk-r{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid var(--p-line,var(--line,#2a303b))}.lk-r:first-of-type{border-top:0}.lk-a{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.lk-a>*{min-height:40px;padding:8px 14px;border-radius:10px;border:1px solid var(--p-line,var(--line,#2a303b));background:transparent;color:inherit;font:inherit;font-weight:600;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}'
  // Accept and pay. Kept self-contained: the dashboard's search shows this too, without the portal's own styles.
  + '.lk .btn{min-height:44px;padding:8px 14px;border-radius:10px;border:1px solid var(--p-line,var(--line,#2a303b));background:transparent;color:inherit;font:inherit;font-weight:600;cursor:pointer}.lk .btn:disabled{opacity:.55;cursor:default}'
  + '.lk-foot{position:sticky;bottom:-6px;z-index:2;display:flex;flex-direction:column;gap:8px;padding:10px 0;background:var(--p-card,var(--card,#18202a));border-top:1px solid var(--p-line,var(--line,#2a303b))}'
  + '.lk .btn.lk-go{width:100%;min-height:54px;border:0;border-radius:14px;background:var(--p-ok,#3ecf8e);color:var(--p-ink,#06131f);font-size:17px;font-weight:700}'
  + '.lk .btn.hold{position:relative;overflow:hidden;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:manipulation;transition:transform .2s cubic-bezier(.34,1.56,.64,1)}.lk .btn.hold.holding{transform:scale(.97)}.lk .hold-fill{position:absolute;inset:0;background:rgba(255,255,255,.4);transform-origin:left;transform:scaleX(0);transition:transform .35s ease;pointer-events:none}.lk .btn.hold.holding .hold-fill{transition:none}.lk .hold-txt{position:relative}'
  + '@media(prefers-reduced-motion:reduce){.lk .btn.hold,.lk .btn.hold.holding{transform:none;transition:none}.lk .hold-fill{transition:none}}'
  + '.lk .copy-bar{display:grid;grid-template-columns:1fr 1fr;gap:8px}.lk input:not([type=file]){box-sizing:border-box;width:100%;min-height:44px;padding:0 12px;margin:4px 0 0;border-radius:10px;border:1px solid var(--p-line,var(--line,#2a303b));background:transparent;color:inherit;font:inherit}.lk .pay-thumb{max-width:120px;max-height:160px;display:block;margin-top:8px;border-radius:8px}'
  + '.lk-top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}.lk-top b{font-size:18px}.lk-top .lk-sum{font-size:30px;color:var(--p-ok,#3ecf8e)}';
const LK_KIND = { saved: 'Lead saved', blocked: 'Blocked on Send', resend: 'Own resend', checked: 'Stopped at link check' };
function lookupView(q, onOpen) {
  let url = String(q || '').trim();
  if (!/^https?:\/\//i.test(url) && !/\s/.test(url)) url = 'https://' + url;
  const body = h('div', { class: 'lk', 'aria-live': 'polite' }, h('div', { class: 'lk-m' }, 'Looking the link up...'));
  const root = h('div', null, h('style', null, LK_CSS), body);
  const say = t => { body.textContent = ''; body.append(h('div', { class: 'lk-c' }, t)); };
  const load = () => {
  if (!(S.role === 'admin' && S.token && !S.asFinder)) { say('Sign in to Finders as admin to look up lead links.'); return root; }
  api('admin_lookup', { url: url }, true).then(j => {
    if (!j.ok) { say(j.error === 'unknown' ? 'Update the finder script (paste the new one and deploy a New version) to use link lookup.' : j.message || 'Could not look that link up. Check your connection and try again.'); return; }
    body.textContent = '';
    if (!j.events.length) { say('No scout has sent this ' + j.site + ' link.'); return; }
    const n = k => j.events.filter(e => e.kind === k).length, sends = n('saved') + n('blocked') + n('resend');
    const people = new Set(j.events.map(e => e.finderId)).size, one = j.events[0];
    const many = (v, w) => v + ' ' + w + (v === 1 ? '' : 's');
    body.append(h('div', null, h('b', null, 'First: ' + one.name), h('div', { class: 'lk-m' }, [fmt(one.at), 'sent ' + many(sends, 'time') + ' by ' + people + (people === 1 ? ' person' : ' people'), n('saved') + ' saved, ' + many(n('resend'), 'resend') + ', ' + n('blocked') + ' blocked' + (n('checked') ? ', ' + n('checked') + ' stopped at check' : '')].join(' \u00B7 '))),
      h('div', { class: 'lk-c' }, h('b', null, 'Every time it came in'), ...j.events.map(e => h('div', { class: 'lk-r' }, h('span', null, e.name, h('div', { class: 'lk-m' }, fmt(e.at))), h('span', null, LK_KIND[e.kind])))));
    j.finds.forEach(f => {
      const v = verdictFor(f);
      const rows = [['Status', f['Status'] + (f['Rejection Reason'] ? ' (' + f['Rejection Reason'] + ')' : '')], ['Sent by', f['Finder Name']], ['Type', f['Listing Type']], ['Asking', money(f['Asking Price'])], ['Reduced to', money(f['Purchase Price'])], ['Price guide', v ? v.text : ''],
        ['Seller', f['Bought From']], ['Contact', f['Phone Number / Email']], ['Meetup', f['Meetup At'] ? fmt(f['Meetup At']) : ''], ['Bought', f['Purchased'] === 'yes' ? 'Yes' + (f['Final Buy Price'] ? ' for ' + money(f['Final Buy Price']) : '') : 'No'], ['Pay', money(f['Pay Amount']) + (f['Paid At'] ? ' (paid)' : '')]].filter(x => x[1]);
      const text = () => [url, 'First sent by ' + one.name + ', ' + fmt(one.at)].concat(j.events.map(e => fmt(e.at) + ' | ' + e.name + ' | ' + LK_KIND[e.kind])).join('\n');
      body.append(h('div', { class: 'lk-c' }, h('b', null, title(f)), ...rows.map(([k, x]) => h('div', { class: 'lk-r' }, h('span', { class: 'lk-m' }, k), h('span', null, x))),
        h('div', { class: 'lk-a' }, h('button', { type: 'button', onclick: () => onOpen(f['Find ID']) }, 'Open lead'),
          /^https:\/\//i.test(f['Listing URL']) ? h('a', { href: f['Listing URL'], target: '_blank', rel: 'noopener noreferrer' }, 'Open listing') : null,
          h('button', { type: 'button', onclick: e => { const b = e.currentTarget; navigator.clipboard.writeText(text()).then(() => { b.textContent = 'Copied'; }, () => { b.textContent = 'Could not copy'; }); } }, 'Copy proof summary'))));
    });
    payFoot(j);
  }).catch(() => say('Could not look that link up. Check your connection and try again.'));
  };
  // The pinned button under the results. Nothing changes until the next screen is confirmed.
  const payFoot = j => {
    if (j.finds.some(f => !f.quote)) { body.append(h('div', { class: 'lk-m' }, 'To accept and pay from here, paste the new finder script and deploy a New version.')); return; }
    const due = j.finds.filter(f => f.quote.total > 0);
    if (!due.length) return;
    body.append(h('div', { class: 'lk-foot' }, ...due.map(f => h('button', { type: 'button', class: 'btn lk-go', onclick: () => payStep(f) },
      (f['Status'] === 'Accepted' ? 'Pay ' : 'Accept and pay ') + cad(f.quote.total) + (due.length > 1 ? ' to ' + f.quote.name : ''))),
      h('div', { class: 'lk-m', style: 'text-align:center' }, 'Nothing changes until you confirm on the next screen.')));
  };
  const payStep = f => {
    const id = f['Find ID'], q = f.quote, total = q.total.toFixed(2);
    const payId = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);       // the same payment sent twice is recorded once
    let force = false, busy = false;
    const ref = h('input', { maxlength: '60', placeholder: 'Optional' }), out = h('div', { 'aria-live': 'polite' });
    const pk = proofPicker('Screenshot of your sent screen (optional)', () => { });
    const done = (head, sub) => { body.textContent = ''; body.append(h('div', { class: 'lk-c', role: 'status', style: 'text-align:center' }, h('b', null, head), h('div', { class: 'lk-m' }, sub)), h('button', { type: 'button', class: 'btn', onclick: load }, 'Done')); };
    const run = async later => {
      if (busy) return;
      out.textContent = '';
      if (pk.state.busy) { out.append(h('div', { class: 'lk-c', role: 'alert' }, 'Still reading your screenshot. Try again in a moment.')); return; }
      if (SAVE.ops.some(o => o.id === id)) { out.append(h('div', { class: 'lk-c', role: 'alert' }, 'A change to this lead is still saving. Try again in a moment.')); return; }
      busy = true;
      let x;
      try { x = await api('admin_accept_pay', Object.assign({ findId: id, later: later, total: total, ref: ref.value, payId: payId, force: force }, later ? {} : proofBody(pk.state))); } catch (e) { x = null; }
      busy = false;
      if (x && x.ok) {
        if (x.later) done('Lead accepted', cad(q.total) + ' is on ' + q.name + "'s balance. Pay it any time from Payouts.");
        else done(x.already ? 'Already recorded' : (f['Status'] === 'Accepted' ? 'Paid ' : 'Accepted and paid ') + cad(q.total), x.receiptError || 'Recorded in Payouts. ' + q.name + ' is asked to confirm it arrived with a screenshot.');
        return;
      }
      // A meeting clash is a warning you can overrule, exactly as in the Queue.
      if (x && x.error === 'clash') { force = true; out.append(h('div', { class: 'lk-c', role: 'alert' }, x.message + ' Press again to accept anyway.')); return; }
      out.append(h('div', { class: 'lk-c', role: 'alert' }, x && x.error === 'unknown' ? 'Update the finder script (paste the new one and deploy a New version) first.' : (x && x.message) || 'Could not save. Check your connection and try again. If you already sent the money, do not send it again.'));
    };
    const row = (k, v) => h('div', { class: 'lk-r' }, h('span', { class: 'lk-m' }, k), h('span', null, cad(v)));
    body.textContent = '';
    body.append(h('div', { class: 'lk-top' }, h('div', null, h('b', null, 'Pay ' + q.name), h('div', { class: 'lk-m' }, title(f))), h('b', { class: 'lk-sum' }, cad(q.total))),
      h('div', { class: 'lk-c' }, q.fee > 0 ? row('Finder fee (' + f['Listing Type'] + ')', q.fee) : null, q.neg > 0 ? row('Negotiation pay, still owed', q.neg) : null),
      h('b', null, '1. Send the e-Transfer from your bank'), h('div', { class: 'lk-m' }, q.email ? 'To ' + q.email : 'No email on file for this scout. Ask them for it.'),
      copyBar({ name: q.name, email: q.email }, () => q.total),
      h('b', null, '2. Record it'), h('label', { class: 'lk-m' }, 'e-Transfer reference (optional)', ref), h('div', null, h('div', { class: 'lk-m' }, 'Your sent screenshot (optional)'), pk.el), out,
      h('div', { class: 'lk-foot' }, holdBtn('Hold: I sent ' + cad(q.total), 'lk-go', () => run(false)),
        h('div', { class: 'lk-a', style: 'margin:0' }, h('button', { type: 'button', onclick: load }, 'Back'), f['Status'] === 'Accepted' ? null : h('button', { type: 'button', style: 'flex:1;justify-content:center', onclick: () => run(true) }, 'Accept, pay later'))));
  };
  load();
  return root;
}
function openLead(id) { S.tab = 'queue'; S.openFind = id; if (HOST) render(); }
/* ---------- search everything (your side of the Finder site): leads, finders, sellers, price guide, announcements, tabs, or paste a listing link ---------- */
const FS_CSS = '.fs-open{display:flex;width:100%;align-items:center;justify-content:space-between;gap:10px;min-height:46px;margin:0 0 12px;padding:8px 14px;border:1px solid var(--p-line);border-radius:14px;background:var(--p-card);color:var(--p-mute);font:inherit;text-align:left;cursor:text}.fs-open kbd{border:1px solid var(--p-line);border-radius:6px;padding:0 7px;font-size:12px}.fs-back{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.55);display:flex;justify-content:center;align-items:flex-start;padding:8vh 12px 12px}.fs-box{width:min(640px,100%);max-height:80vh;max-height:80dvh;display:flex;flex-direction:column;background:var(--p-card);color:var(--p-text);border:1px solid var(--p-line);border-radius:18px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.45)}.fs-top{display:flex;border-bottom:1px solid var(--p-line)}.fs-top input{flex:1;min-width:0;border:0!important;outline:0!important;background:transparent!important;color:inherit;font:inherit;font-size:16px;padding:16px;margin:0}.fs-top button{border:0;background:transparent;color:var(--p-mute);font:inherit;padding:0 16px;cursor:pointer}.fs-res{overflow:auto;padding:6px}.fs-res h4{margin:10px 10px 4px;font-size:11.5px;text-transform:uppercase;letter-spacing:.06em;color:var(--p-mute)}.fs-r{display:flex;width:100%;justify-content:space-between;align-items:center;gap:10px;min-height:44px;padding:8px 10px;border:0;border-radius:10px;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;overflow-wrap:anywhere}.fs-r[aria-selected=true]{background:color-mix(in srgb,var(--p-acc) 22%,transparent)}.fs-r small{display:block;color:var(--p-mute);font-size:12.5px}.fs-r em{font-style:normal;white-space:nowrap}.fs-n{padding:10px;color:var(--p-mute);font-size:13px}';
const fsNorm = t => String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[$,]/g, '');
const fsWords = t => fsNorm(t).match(/[a-z0-9]+(?:\.[0-9]+)?/g) || [];
function fsDoc(g, title, sub, amt, run, parts) {
  const text = fsNorm(parts.concat(title, sub).filter(x => x != null && x !== '').join(' '));
  return { g: g, t: title || 'Untitled', s: sub || '', amt: amt || '', run: run, text: text + ' ' + text.replace(/(\d)\s+(gb|tb)\b/g, '$1$2'), toks: fsWords(text), name: fsNorm(title) };
}
function fsScore(d, words) {
  let sc = 0;
  for (const w of words) {
    let s = d.toks.indexOf(w) >= 0 ? 4 : d.toks.some(t => t.indexOf(w) === 0) ? 3 : d.text.indexOf(w) >= 0 ? 1.5 : 0;
    if (!s) return null;
    sc += s + (d.name.indexOf(w) >= 0 ? 2 : 0);
  }
  return sc;
}
// Spelling help: the closest known word (one letter off, or two for long words) with the same first letter.
function fsEdit(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (x, i) => i);
  for (let i = 1; i <= a.length; i++) { const cur = [i]; for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
  return prev[b.length];
}
function fsFix(w, vocab) {
  if (w.length < 3 || /^[\d.]+$/.test(w)) return w;
  let best = w, bd = (w.length >= 6 ? 2 : 1) + 1;
  for (const k of vocab) { if (k.indexOf(w) >= 0) return w; if (k[0] !== w[0] || Math.abs(k.length - w.length) > 2) continue; const d = fsEdit(w, k); if (d < bd) { bd = d; best = k; } }
  return best;
}
function fsCommands() {
  const go = t => () => goTab(t);
  return [['queue', 'Queue'], ['sched', 'Schedule'], ['payouts', 'Payouts'], ['disputes', 'Disputes'], ['board', 'Scoreboard'], ['guide', 'Price guide'], ['news', 'Announcements'], ['finders', 'Finders'], ['diag', 'Diagnosis'], ['settings', 'Settings']].map(([k, t]) => fsDoc('Go to', t, '', '', go(k), []))
    .concat(fsDoc('Go to', 'Appearance', 'Settings', '', go('settings'), ['theme', 'colour', 'color', 'spacing']))
    .concat(['Pending', 'In negotiation', 'Accepted', 'Rejected', 'All'].map(st => fsDoc('Go to', st + ' leads', 'Queue', '', () => { S.filter = st; goTab('queue'); }, ['show'])))
    .concat(fsDoc('Go to', 'Sign out', '', '', () => signOut(false), ['log out']));
}
function fsDocs(f, fd, pg, nw, search) {
  const docs = [], sellers = new Map();
  (f && f.ok ? f.finds : []).forEach(x => {
    docs.push(fsDoc('Leads', title(x), [x['Finder Name'], x['Status'], x['Submitted At'] ? fmt(x['Submitted At']) : ''].filter(Boolean).join(' · '), money(x['Purchase Price'] || x['Asking Price']), () => openLead(x['Find ID']),
      Object.keys(x).map(k => x[k]).concat(x['Purchased'] === 'yes' ? 'bought' : '', x['Paid At'] ? 'paid' : '')));
    const key = fsNorm(x['Phone Number / Email']).replace(/[\s().-]/g, '') || fsNorm(x['Bought From']).trim();
    if (!key) return;
    const e = sellers.get(key) || { name: x['Bought From'], contact: x['Phone Number / Email'], n: 0, models: [] };
    e.n++; e.models.push(x['Model']); if (!e.name) e.name = x['Bought From']; sellers.set(key, e);
  });
  sellers.forEach(e => docs.push(fsDoc('Sellers', e.name || e.contact, [e.name ? e.contact : '', e.n + (e.n === 1 ? ' lead' : ' leads')].filter(Boolean).join(' · '), '', () => search(e.contact || e.name), ['seller', e.contact].concat(e.models))));
  (fd && fd.ok ? fd.finders : []).forEach(x => docs.push(fsDoc('Finders', nm(x.name, x.username), x.leads + (x.leads === 1 ? ' lead' : ' leads') + (x.unpaid ? ' · ' + x.unpaid + ' unpaid' : ''), '', () => goTab('finders'), ['finder scout', x.finderId, x.email, x.phone])));
  if (pg && pg.ok) ((pg.guide && pg.guide.items) || DEFAULT_GUIDE.items).forEach(it => docs.push(fsDoc('Price guide', it.n, 'Target', cadR(it.lo, it.hi), () => { S.pgFind = it.n; goTab('guide'); }, ['price model'].concat(it.a || []))));
  (nw && nw.ok ? nw.items : []).forEach(x => docs.push(fsDoc('Announcements', x.title, fmt(x.at), '', () => goTab('news'), [x.message])));
  return docs;
}
let FS = null;
function closeSearch() { if (FS) { FS.remove(); FS = null; } }
function openSearch(start) {
  if (!(S.role === 'admin' && S.token && !S.asFinder)) return;
  closeSearch();
  let docs = [], loaded = false, sel = 0, shown = [], did = '', linkQ = '', note = '', linkT = null;
  const cmds = fsCommands(), res = h('div', { class: 'fs-res', role: 'listbox' });
  const input = h('input', { type: 'text', placeholder: 'Search anything: model, finder, seller, price, or paste a link', 'aria-label': 'Search everything', autocomplete: 'off', value: start || '', oninput: () => { sel = 0; paint(); } });
  const back = h('div', { class: 'fs-back', onclick: e => { if (e.target === back) closeSearch(); } }, h('div', { class: 'fs-box', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Search' }, h('div', { class: 'fs-top' }, input, h('button', { type: 'button', onclick: closeSearch }, 'Close')), res));
  const run = d => { closeSearch(); d.run(); };
  const useFix = () => { input.value = did; sel = 0; paint(); input.focus(); };
  const mark = () => res.querySelectorAll('.fs-r').forEach((b, i) => { b.setAttribute('aria-selected', String(i === sel)); if (i === sel) b.scrollIntoView({ block: 'nearest' }); });
  function paint() {
    const q = input.value.trim();
    clearTimeout(linkT);
    if (isLink(q)) {
      shown = []; did = '';
      if (linkQ === q) return;
      linkQ = q; res.textContent = ''; res.append(h('div', { class: 'fs-n' }, 'Looking the link up...'));
      // typing or pasting settles first, so the script is asked once
      linkT = setTimeout(() => { res.textContent = ''; res.append(lookupView(q, id => { closeSearch(); openLead(id); })); }, 500);
      return;
    }
    linkQ = ''; did = '';
    let words = fsNorm(q).split(/\s+/).filter(Boolean);
    const match = w => {
      const out = [];
      ['Go to', 'Leads', 'Finders', 'Sellers', 'Price guide', 'Announcements'].forEach(g => {
        const found = (g === 'Go to' ? cmds : docs.filter(d => d.g === g)).map(d => ({ d: d, s: fsScore(d, w) })).filter(x => x.s !== null);
        if (w.length) found.sort((a, b) => b.s - a.s);
        found.slice(0, g === 'Go to' ? 20 : 12).forEach(x => out.push(x.d));
      });
      return out;
    };
    shown = words.length ? match(words) : cmds;
    if (!shown.length && loaded) {
      const vocab = new Set(); docs.concat(cmds).forEach(d => d.toks.forEach(t => vocab.add(t)));
      const fixed = words.map(w => fsFix(w, vocab));
      if (fixed.join(' ') !== words.join(' ')) { shown = match(fixed); if (shown.length) did = fixed.join(' '); }
    }
    res.textContent = '';
    if (did) res.append(h('div', { class: 'fs-n' }, 'Showing results for ', h('button', { type: 'button', class: 'fs-r', style: 'display:inline;width:auto;text-decoration:underline', onclick: useFix }, did)));
    let group = '';
    shown.forEach((d, i) => {
      if (d.g !== group) { group = d.g; res.append(h('h4', null, group)); }
      res.append(h('button', { type: 'button', class: 'fs-r', role: 'option', 'aria-selected': String(i === sel), onclick: () => run(d) }, h('span', null, d.t, d.s ? h('small', null, d.s) : null), d.amt ? h('em', null, d.amt) : null));
    });
    if (!loaded) res.append(h('div', { class: 'fs-n' }, 'Loading your leads...'));
    else if (!shown.length) res.append(h('div', { class: 'fs-n' }, 'No matches. Try a model, finder, seller, phone number or price.'));
    else if (note) res.append(h('div', { class: 'fs-n' }, note));
  }
  back.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); closeSearch(); }
    else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && shown.length) { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : shown.length - 1)) % shown.length; mark(); }
    else if (e.key === 'Enter' && e.target === input && shown[sel]) { e.preventDefault(); run(shown[sel]); }
    else if (e.key === 'Tab' && !e.shiftKey && did && e.target === input) { e.preventDefault(); useFix(); }
  });
  FS = back; ROOT.append(back); input.focus(); paint();
  const get = (a, d) => api(a, d).catch(() => null);
  Promise.all([get('admin_finds', { status: '' }), get('admin_finders'), get('price_guide'), get('announcements')]).then(([f, fd, pg, nw]) => {
    if (FS !== back) return;
    docs = fsDocs(f, fd, pg, nw, v => openSearch(v)); loaded = true;
    note = !f || !f.ok ? 'Leads could not be loaded. Check your connection.' : f.more ? 'Searching your newest ' + f.finds.length + ' of ' + f.total + ' leads. Paste a link to check all of them.' : '';
    paint();
  });
}
// "/" or Ctrl/Cmd+K opens the search, as on the My Money site (never while you are typing in a box).
function searchKey(e) {
  if (FS || !HOST || HOST.classList.contains('fp-embed') || !(S.role === 'admin' && S.token && !S.asFinder)) return;
  const el = e.composedPath()[0], typing = el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
  if (((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k') || (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey)) { e.preventDefault(); openSearch(); }
}
function searchBar() {
  return h('button', { type: 'button', class: 'fs-open', 'aria-haspopup': 'dialog', onclick: () => openSearch() }, h('span', null, 'Search anything or paste a listing link'), h('kbd', null, '/'));
}

/* ---------- admin notification dock: bubbles on wide screens, a pull-down tab on phones ----------
   Counts come from the copies of Payouts, Leads and the Price guide that are already on this device, so it asks the sheet for nothing new.
   Payout requests, disputes, lead and suggestion alerts stay until you deal with them. Only payment messages can be marked seen (kept on this device). */
const NOTE_KEY = 'fp.notify', NOTE_SEEN = 'fp.noteseen';
const NOTE_CSS = `.nd{position:fixed;z-index:60;font-family:inherit}.nd[hidden]{display:none}
.nd button{font:inherit;cursor:pointer}
.nd-col{right:16px;bottom:16px;display:flex;flex-direction:column;align-items:center;gap:12px}
:host([data-docked]) .nd-col{right:calc(var(--fp-w,360px) + 16px)}:host([data-docked]) .nd-panel{right:calc(var(--fp-w,360px) + 88px);max-width:calc(100vw - var(--fp-w,360px) - 110px)}
.nd-b{position:relative;width:56px;height:56px;border-radius:50%;border:3px solid var(--p-card,#fff);padding:0;display:flex;align-items:center;justify-content:center;color:#fff;box-shadow:0 2px 8px rgba(0,0,0,.35)}
.nd-b svg{width:26px;height:26px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.nd-b[aria-pressed=true]{outline:3px solid var(--p-acc);outline-offset:2px}
.nd-n{position:absolute;top:-6px;right:-6px;min-width:22px;height:22px;box-sizing:border-box;padding:0 5px;border-radius:11px;background:#d93025;color:#fff;border:2px solid var(--p-card,#fff);font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center}
.nd-pulse{animation:ndp 1.8s ease-out infinite}
@keyframes ndp{0%{box-shadow:0 0 0 0 rgba(24,128,56,.55),0 2px 8px rgba(0,0,0,.35)}70%{box-shadow:0 0 0 14px rgba(24,128,56,0),0 2px 8px rgba(0,0,0,.35)}100%{box-shadow:0 0 0 0 rgba(24,128,56,0),0 2px 8px rgba(0,0,0,.35)}}
.nd-fold{width:44px;height:44px;border-radius:50%;border:0;background:var(--p-card,#fff);color:var(--p-text);box-shadow:0 2px 8px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center}
.nd-fold svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.nd-panel{right:88px;bottom:16px;width:380px;max-width:calc(100vw - 110px);max-height:min(620px,calc(100vh - 32px));background:var(--p-card,#fff);color:var(--p-text);border:1px solid var(--p-line);border-radius:16px;box-shadow:0 8px 28px rgba(0,0,0,.4);display:flex;flex-direction:column;overflow:hidden}
.nd-h{display:flex;align-items:center;gap:8px;padding:14px 16px 10px;border-bottom:1px solid var(--p-line)}.nd-h b{flex:1;font-size:16px}
.nd-x{border:0;background:none;color:var(--p-acc);font-weight:600;padding:8px}
.nd-list{overflow:auto;padding:0 16px}
.nd-it{display:flex;gap:12px;padding:14px 0;border-bottom:1px solid var(--p-line)}.nd-it:last-child{border-bottom:0}
.nd-av{flex:none;width:40px;height:40px;border-radius:50%;color:#fff;font-weight:600;font-size:14px;display:flex;align-items:center;justify-content:center}
.nd-tx{flex:1;min-width:0}.nd-tx b{display:block;font-size:14px;line-height:1.3;overflow-wrap:anywhere}.nd-tx span{display:block;font-size:13px;color:var(--p-mute);margin-top:2px;overflow-wrap:anywhere}
.nd-act{display:flex;gap:8px;margin-top:8px}.nd-act button{min-height:44px;padding:0 16px;border-radius:8px;border:0;font-weight:600;font-size:13px;background:var(--p-line);color:var(--p-text)}.nd-act .pri{background:var(--p-acc);color:#fff}
.nd-more{padding:10px 0 14px;font-size:13px;color:var(--p-mute)}
.nd-tab{left:50%;top:0;transform:translateX(-50%);height:26px;border:0;border-radius:0 0 14px 14px;background:#202124;color:#fff;padding:0 14px;display:flex;align-items:center;gap:10px;font-size:12px;font-weight:700;box-shadow:0 2px 6px rgba(0,0,0,.35)}
.nd-tab i{display:inline-flex;align-items:center;gap:4px;font-style:normal}.nd-tab i:before{content:'';width:8px;height:8px;border-radius:50%;background:var(--c)}
.nd-scrim{inset:0;border:0;padding:0;background:rgba(32,33,36,.5)}
.nd-shade{left:0;right:0;top:0;max-height:82vh;background:var(--p-card,#fff);color:var(--p-text);border-radius:0 0 24px 24px;box-shadow:0 8px 28px rgba(0,0,0,.4);display:flex;flex-direction:column;overflow:hidden;padding-top:env(safe-area-inset-top)}
.nd-tiles{display:flex;gap:8px;padding:12px 16px}.nd-tiles button{flex:1;min-width:0;border:0;background:none;padding:0;color:var(--p-text);display:flex;flex-direction:column;align-items:center;gap:6px;font-size:11px;font-weight:600}
.nd-tiles button span{width:100%;height:52px;border-radius:16px;background:var(--p-line);color:var(--p-text);font-size:20px;font-weight:700;display:flex;align-items:center;justify-content:center}
.nd-tiles button[aria-pressed=true] span{background:var(--c);color:#fff}
.nd-grab{align-self:center;border:0;background:none;padding:10px 40px 14px}.nd-grab span{display:block;width:36px;height:4px;border-radius:2px;background:var(--p-mute)}
@media (prefers-reduced-motion:reduce){.nd-pulse{animation:none}}`;
const NOTE_CATS = [
  { id: 'pay', name: 'Payouts', title: 'Payout requests', bg: '#188038', icon: '<path d="M12 3v18M16 7.5c-1-1.2-2.4-1.8-4-1.8-2.2 0-3.8 1.1-3.8 2.8 0 4 8 2 8 6 0 1.7-1.7 2.8-4.2 2.8-1.7 0-3.3-.6-4.4-1.9"/>' },
  { id: 'msg', name: 'Messages', title: 'Payment messages', bg: '#7b1fa2', icon: '<path d="M4 5h16v11H9l-5 4z"/>' },
  { id: 'proof', name: 'Disputes', title: 'Payment disputes', bg: '#b06000', icon: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M12 8v4M12 15.5v.01"/>' },
  { id: 'lead', name: 'Leads', title: 'Leads waiting for review', bg: '#1a73e8', icon: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>' },
  { id: 'sugg', name: 'Ideas', title: 'Price suggestions', bg: '#5f6368', icon: '<path d="M3 12V4h8l10 10-8 8z"/><path d="M7.5 8.5v.01"/>' }
];
const ND = { open: '', phone: false, root: null, box: null };
function noteOn() { try { return localStorage.getItem(NOTE_KEY) !== 'off'; } catch (e) { return true; } }
function noteSetOn(on) { try { if (on) localStorage.removeItem(NOTE_KEY); else localStorage.setItem(NOTE_KEY, 'off'); } catch (e) { } noteDock(); }
function noteSeen() { try { return JSON.parse(localStorage.getItem(NOTE_SEEN) || '[]'); } catch (e) { return []; } }
function noteMarkSeen(id) { try { localStorage.setItem(NOTE_SEEN, JSON.stringify(noteSeen().concat(id).slice(-300))); } catch (e) { } noteDock(); }
function noteIcon(svg) { const s = document.createElement('span'); s.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + svg + '</svg>'; return s.firstChild; }
function noteGo(tab) { ND.open = ''; S.tab = tab; S.openFind = null; render(); }
// What is waiting, built only from the screens already on this device.
function noteItems() {
  const out = { pay: [], msg: [], proof: [], lead: [], sugg: [] };
  let pj = null, fj = null, gj = null;
  try { pj = peek('admin_payouts'); fj = peek('admin_finds', { status: 'Pending' }); gj = peek('price_guide'); } catch (e) { }
  const fm = {}; if (pj && pj.ok) {
    (pj.finders || []).forEach(f => { fm[f.finderId] = f; if (f.request) out.pay.push({ id: 'pay|' + f.finderId + '|' + f.request.at, who: f.name || f.username || 'S', title: nm(f.name || 'A scout', f.username) + ' asked for a payout', sub: cad(f.request.amount) + (f.request.email ? ' · ' + f.request.email : ''), time: fmt(f.request.at), at: f.request.at, label: 'Open Payouts', go: () => noteGo('payouts') }); });
    const seen = noteSeen();
    (pj.payments || []).forEach(p => {
      if (p.status === 'Disputed') out.proof.push({ id: 'proof|' + p.id, who: p.name || 'S', title: (p.name || 'A scout') + ' disputed a ' + cad(p.amount) + ' payment', sub: p.reason || 'Stays unpaid until you resolve it.', time: p.disputedAt ? fmt(p.disputedAt) : '', at: p.disputedAt || p.at, label: 'Review', go: () => { ND.open = ''; noteDock(); openReceipt(p.id, true, fm[p.finderId]); } });
      const ms = p.messages || [], last = ms[ms.length - 1];
      if (last && !last.fromAdmin && seen.indexOf('m|' + p.id + '|' + last.at) < 0) out.msg.push({ id: 'm|' + p.id + '|' + last.at, who: p.name || 'S', title: (p.name || 'A scout') + ' wrote on a ' + cad(p.amount) + ' payment', sub: String(last.text || '').slice(0, 90), time: fmt(last.at), at: last.at, label: 'Reply', seen: true, go: () => { noteMarkSeen('m|' + p.id + '|' + last.at); ND.open = ''; noteDock(); openReceipt(p.id, true, fm[p.finderId]); } });
    });
  }
  if (fj && fj.ok) (fj.finds || []).forEach(f => out.lead.push({ id: 'lead|' + f['Find ID'], who: f['Finder Name'] || 'S', title: f['Model'] || 'New lead', sub: (f['Finder Name'] ? f['Finder Name'] : 'A scout') + (f['Asking Price'] ? ' · asking ' + (isNaN(+f['Asking Price']) ? f['Asking Price'] : cad(f['Asking Price'])) : ''), time: f['Submitted At'] ? fmt(f['Submitted At']) : '', at: f['Submitted At'], label: 'Open lead', go: () => { ND.open = ''; S.tab = 'queue'; S.openFind = f['Find ID']; render(); } }));
  if (gj && gj.ok && Array.isArray(gj.requests)) gj.requests.filter(r => r.status === 'pending').forEach(r => out.sugg.push({ id: 'sugg|' + (r.id || r.model + '|' + r.at), who: r.name || r.finderName || 'S', title: 'Price suggestion: ' + r.model, sub: (r.name || r.finderName || 'A scout') + ' suggests ' + cad(r.lo) + ' to ' + cad(r.hi), time: r.at ? fmt(r.at) : '', at: r.at, label: 'Review', go: () => noteGo('guide') }));
  out.n = {}; Object.keys(out).forEach(k => { if (k !== 'n') out.n[k] = out[k].length; });
  if (fj && fj.ok && fj.counts && fj.counts.Pending > out.n.lead) out.n.lead = fj.counts.Pending;
  Object.keys(out).forEach(k => k !== 'n' && out[k].sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0)));
  return out;
}
const noteInit = s => String(s || 'S').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
const NOTE_AV = ['#7b1fa2', '#c5221f', '#0b6b8a', '#b06000', '#188038', '#1967d2'];
const noteAvBg = s => NOTE_AV[[...String(s || '')].reduce((a, c) => a + c.charCodeAt(0), 0) % NOTE_AV.length];
function noteDock() {
  if (!ROOT) return;
  if (!ND.root) { ND.root = h('div', { id: 'notedock' }); ROOT.append(h('style', null, NOTE_CSS), ND.root); ND.mq = matchMedia('(max-width:700px)'); ND.mq.addEventListener('change', () => noteDock()); }
  const box = ND.root; box.textContent = '';
  const show = S.role === 'admin' && !S.asFinder && S.token && !S.brief && noteOn();
  if (!show) return;
  const items = noteItems(), nn = id => items.n[id] || 0, total = NOTE_CATS.reduce((a, c) => a + nn(c.id), 0);
  if (HOST && !HOST.classList.contains('fp-embed')) { document.title = document.title.replace(/^\(\d+\)\s*/, ''); if (total) document.title = '(' + total + ') ' + document.title; }
  if (!total) { ND.open = ''; return; }
  const phone = ND.mq.matches, cur = nn(ND.open) ? ND.open : (ND.open ? (NOTE_CATS.find(c => nn(c.id)) || {}).id : '');
  const closeAll = () => { ND.open = ''; noteDock(); };
  const row = (c, x) => h('div', { class: 'nd-it' }, h('div', { class: 'nd-av', style: 'background:' + noteAvBg(x.who) }, noteInit(x.who)),
    h('div', { class: 'nd-tx' }, h('b', null, x.title), h('span', null, x.sub), x.time ? h('span', null, x.time) : null,
      h('div', { class: 'nd-act' }, h('button', { type: 'button', class: 'pri', onclick: x.go }, x.label), x.seen ? h('button', { type: 'button', onclick: () => noteMarkSeen(x.id) }, 'Mark seen') : null)));
  const list = c => { const xs = items[c], shown = xs.slice(0, 8); return h('div', { class: 'nd-list' }, shown.map(x => row(c, x)), nn(c) > shown.length ? h('div', { class: 'nd-more' }, (nn(c) - shown.length) + ' more are on the ' + (c === 'lead' ? 'Queue' : 'Payouts') + ' screen.') : null); };
  if (phone) {
    const live = NOTE_CATS.filter(c => nn(c.id));
    box.append(h('button', { type: 'button', class: 'nd nd-tab', 'aria-label': total + ' notifications waiting. Open them.', onclick: () => { ND.open = ND.open || live[0].id; noteDock(); } },
      live.map(c => h('i', { style: '--c:' + c.bg }, String(nn(c.id))))));
    if (cur) {
      box.append(h('button', { type: 'button', class: 'nd nd-scrim', 'aria-label': 'Close notifications', onclick: closeAll }),
        h('div', { class: 'nd nd-shade', role: 'dialog', 'aria-label': 'Notifications' },
          h('div', { class: 'nd-h' }, h('b', null, 'Needs your attention'), h('button', { type: 'button', class: 'nd-x', onclick: closeAll }, 'Close')),
          h('div', { class: 'nd-tiles' }, NOTE_CATS.map(c => h('button', { type: 'button', style: '--c:' + c.bg, 'aria-pressed': String(cur === c.id), 'aria-label': c.name + ', ' + nn(c.id), onclick: () => { ND.open = c.id; noteDock(); } }, h('span', null, String(nn(c.id))), c.name))),
          list(cur), h('button', { type: 'button', class: 'nd-grab', 'aria-label': 'Pull up and close', onclick: closeAll }, h('span'))));
    }
    return;
  }
  const col = h('div', { class: 'nd nd-col' });
  NOTE_CATS.forEach(c => { const n = nn(c.id); if (!n) return;
    const b = h('button', { type: 'button', class: 'nd-b' + (c.id === 'pay' ? ' nd-pulse' : ''), style: 'background:' + c.bg, 'aria-pressed': String(cur === c.id), 'aria-label': c.title + ', ' + n + ' waiting', onclick: () => { ND.open = cur === c.id ? '' : c.id; noteDock(); } });
    b.append(noteIcon(c.icon), h('span', { class: 'nd-n' }, String(n))); col.append(b); });
  box.append(col);
  if (cur) { const c = NOTE_CATS.find(k => k.id === cur);
    box.append(h('div', { class: 'nd nd-panel', role: 'dialog', 'aria-label': c.title }, h('div', { class: 'nd-h' }, h('b', null, c.title), h('button', { type: 'button', class: 'nd-x', onclick: closeAll }, 'Close')), list(cur))); }
}

let HOST = null;
function host(embed) {
  if (HOST) return HOST;
  HOST = document.createElement('div');
  if (embed) HOST.className = 'fp-embed';
  ['keydown', 'keyup', 'keypress'].forEach(t => HOST.addEventListener(t, e => e.stopPropagation()));
  addEventListener('beforeunload', e => { if (S.token && (lsGet(outKey(), []).length || SAVE.ops.length)) { e.preventDefault(); e.returnValue = ''; } });
  addEventListener('error', ev => { if (ev && /finder-app\.js/.test(String(ev.filename || ''))) showCrash('page', ev.error || ev.message); });
  addEventListener('unhandledrejection', ev => { const r = ev && ev.reason; if (r && /finder-app\.js/.test(String(r.stack || ''))) showCrash('background', r); });
  dgPageOpen(); setTimeout(dgFlush, 8000);
  addEventListener('pagehide', () => { if (FLUSH) FLUSH(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && FLUSH) FLUSH(); else if (!document.hidden) warmScript(); });
  warmScript();
  // A sideways swipe from the screen edge is the browser's Back gesture and would leave the page. Block it here: pan only up/down, and swallow touches that start at the very edge.
  HOST.style.touchAction = 'pan-y pinch-zoom';
  HOST.addEventListener('touchstart', e => {
    const t = e.touches && e.touches[0]; if (!t || !(t.clientX < 22 || t.clientX > innerWidth - 22) || !e.cancelable) return;
    // Never swallow a tap meant for a button, tick box, field or link that sits near the screen edge.
    const path = e.composedPath ? e.composedPath() : [];
    if (path.some(n => n && n.matches && n.matches('button,input,select,textarea,label,a,summary,[role=tab]'))) return;
    e.preventDefault();
  }, { passive: false });
  ROOT = HOST.attachShadow({ mode: 'open' });
  ROOT.addEventListener('keydown', e => { searchKey(e); if (DOCK_KEYS) DOCK_KEYS(e); });
  document.addEventListener('keydown', searchKey);
  wideMQ.addEventListener('change', () => { if (S.role === 'admin' && !S.asFinder && S.tab === 'queue' && !S.openFind) render(); });
  addEventListener('resize', syncDock);
  addEventListener('popstate', () => { if (SEND && !(history.state && history.state.fpSend)) closeSend(true); });
  ROOT.append(h('style', null, CSS + PAY_CSS + FS_CSS + SP_CSS + AUTH_CSS), h('header', { class: 'top' }, h('b', null, 'Finder Portal'), h('span', { id: 'who', class: 'mute' })), h('div', { id: 'outbox', class: 'wrap', style: 'padding-bottom:0' }), h('div', { id: 'crash', class: 'wrap', style: 'padding-bottom:0' }), h('main', { class: 'wrap', id: 'app' }));
  if (!HOST.classList.contains('fp-embed')) { applyLook(); }
  const kept = store('fp.token') ? null : keptAdmin();
  if (kept) { store('fp.role', 'admin'); store('fp.token', kept.token); store('fp.name', kept.name); store('fp.fid', ''); }
  const mine = store('fp.token') ? null : keptFinder();
  if (mine) { store('fp.role', 'finder'); store('fp.token', mine.token); store('fp.name', mine.name); store('fp.fid', mine.fid); }
  const role = store('fp.role'), tok = store('fp.token');
  if (role && tok) { S.role = role; S.token = tok; S.name = store('fp.name') || ''; S.finderId = store('fp.fid') || ''; S.tab = role === 'admin' ? 'queue' : shared() ? 'send' : 'home'; }
  render();
  if (S.token) { seedFromSaved(); setTimeout(() => { prefetch(); pump(); drawOutbox(); startWarm(); recheckDrafts(); reportFailures(); }, 400); }
  return HOST;
}
window.FinderApp = { isLink: isLink, lookup: lookupView, openLead: openLead, sync: syncDock, host: host, parse: parseListingText, ocr: ocrImage, ocrMany: ocrImages, clean: cleanShot, column: listingColumn, top: startAtTitle, match: matchPurchase, matchPop: matchPop, isAdmin: () => S.role === 'admin' && !!S.token && !S.asFinder };
})();
