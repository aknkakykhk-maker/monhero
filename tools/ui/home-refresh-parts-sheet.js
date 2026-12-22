#!/usr/bin/env node
// 部品の仕上げの決まり(ボタン・枠・札・ゲージ・印・数字・SVG の印)を、実際の CSS と SVG で1枚に描く(2026-12-22 大型アップデートの見た目の基準・案)。
//   node tools/ui/home-refresh-parts-sheet.js   → docs/progress/home-refresh-2026-12-22/7-parts.webp
// ここの CSS(PARTS_CSS)と印(MARKS)が案の元。社長の OK のあと、本体の部品(41-game-buttons.jsx など)へ移す。
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), sharp = require(path.join(ROOT, 'tools/node_modules/sharp'));
const OUT = path.join(ROOT, 'docs/progress/home-refresh-2026-12-22/7-parts.webp');

// 印: 24×24。塗り(currentColor)+ 濃いふち1本。中の線は class="d"(ふちと同じ濃い色)。[id, 名前, 今の絵文字, 色, 中身]
const MARKS = [
  ['hp', '体力', '❤️', 'red', '<path d="M12 20.5C5 15.6 2.8 12.300 2.800 8.900 2.800 6.100 4.900 4 7.500 4c1.900 0 3.500 1 4.500 2.700C13 5 14.600 4 16.500 4c2.600 0 4.700 2.100 4.700 4.900 0 3.400-2.200 6.700-9.200 11.600Z"/>'],
  ['power', '力', '🏋️', 'red', '<path d="M2 9.500h3V7h3.500v3.700h7V7H19v2.500h3v5h-3V17h-3.500v-3.700h-7V17H5v-2.500H2Z"/>'],
  ['smart', '賢さ', '📖', 'green', '<path d="M12 6.300C9.500 4.600 6.300 4.200 3 4.500v13.700c3.300-.3 6.500.1 9 1.800 2.500-1.700 5.700-2.100 9-1.800V4.500c-3.300-.3-6.500.1-9 1.800Z"/><path class="d" d="M12 6.300V20"/>'],
  ['hit', '命中', '🎯', 'gold', '<circle cx="12" cy="12" r="9.200"/><circle class="d" cx="12" cy="12" r="5"/><circle class="k" cx="12" cy="12" r="1.900"/>'],
  ['dodge', '回避', '👣', 'blue', '<path d="M5 3.500h6.200v7.200c2 1.600 4.600 2.100 7.300 2.700 1.700.4 2.500 1.500 2.500 3V19H5Z"/><path class="d" d="M5 15.700h16M11.200 7.500H8.500"/>'],
  ['guard', '丈夫さ', '🛡️', 'blue', '<path d="M12 2.500 20.300 5.500v6c0 5-3.300 8.200-8.300 10.300-5-2.100-8.300-5.300-8.300-10.300v-6Z"/><path class="d" d="M12 6v12"/>'],
  ['attack', '攻撃', '⚔️', 'ink', '<path d="M20.800 3.200 19.800 8 11 16.800l2 2-1.800 1.800-2.700-2.700-3.100 3.100-2.500-2.500L6 15.400l-2.700-2.700L5.100 11l2 2 8.900-8.800Z"/>'],
  ['bolt', '行動力', '⚡', 'gold', '<path d="M13.800 2 4.300 13.600h6L8.800 22l10.900-12.700h-6.500Z"/>'],
  ['fire', '勢い', '🔥', 'orange', '<path d="M12.800 2c.6 3.300 5.900 6.100 5.900 11.800 0 4.300-2.900 7.700-6.700 7.700s-6.700-3-6.700-7c0-3 1.700-4.800 3-6.500.4 1.500 1 2.400 2 3C10.700 8 11 4.600 12.800 2Z"/><path class="k" d="M12 13.500c1.300 1.400 2.300 2.500 2.300 4 0 1.400-1 2.300-2.300 2.300s-2.300-.9-2.300-2.300c0-1.500 1-2.600 2.300-4Z"/>'],
  ['water', '水・雨', '💧', 'blue', '<path d="M12 2.300c3 4.400 6.700 8 6.700 12.400 0 3.900-2.900 6.800-6.700 6.800s-6.700-2.900-6.700-6.800C5.300 10.300 9 6.700 12 2.300Z"/>'],
  ['star', '大事・評価', '★', 'gold', '<path d="m12 2.300 2.900 6.300 6.900.8-5.100 4.700 1.400 6.800L12 17.500l-6.100 3.400 1.400-6.800-5.100-4.700 6.900-.8Z"/>'],
  ['shine', '特別', '✨', 'gold', '<path d="M10.500 3c1.100 5 2.800 6.700 7.800 7.800-5 1.100-6.700 2.800-7.800 7.800-1.100-5-2.800-6.700-7.800-7.800C7.700 9.700 9.400 8 10.500 3ZM18.500 14.500c.5 2.200 1.300 3 3.500 3.500-2.200.5-3 1.300-3.500 3.500-.5-2.200-1.300-3-3.500-3.500 2.200-.5 3-1.300 3.500-3.500Z"/>'],
  ['bond', '仲良し度', '💗', 'pink', '<path d="M9.300 18.200C4.300 14.700 2.300 12 2.300 9.200c0-2.300 1.700-4 3.800-4 1.500 0 2.600.8 3.200 2 .6-1.200 1.800-2 3.200-2 2.200 0 3.900 1.700 3.900 4 0 2.800-2 5.500-7.100 9Z"/><path d="M17.600 21c-2.700-1.900-3.800-3.300-3.800-4.900 0-1.200.9-2.200 2.100-2.200.8 0 1.400.4 1.700 1.100.4-.7 1-1.100 1.800-1.100 1.200 0 2.100 1 2.100 2.200 0 1.600-1.100 3-3.900 4.900Z"/>'],
  ['friend', 'フレンド', '🤝', 'green', '<circle cx="16.700" cy="8.300" r="3"/><path d="M12.500 19.500c0-3.700 1.500-6 4.200-6s4.800 2.300 4.800 6Z"/><circle cx="8.500" cy="7" r="3.700"/><path d="M2.300 19.500c0-4.300 2.500-7 6.200-7s6.200 2.700 6.200 7Z"/>'],
  ['paw', 'モンスター', '🐾', 'orange', '<ellipse cx="5" cy="11" rx="2.200" ry="2.900"/><ellipse cx="9.300" cy="6" rx="2.200" ry="3"/><ellipse cx="14.700" cy="6" rx="2.200" ry="3"/><ellipse cx="19" cy="11" rx="2.200" ry="2.900"/><path d="M12 11c3 0 6 3.400 6 6.500 0 2-1.400 3-3 3-1.200 0-1.900-.6-3-.6s-1.800.6-3 .6c-1.600 0-3-1-3-3C6 14.400 9 11 12 11Z"/>'],
  ['grow', '育成', '🌱', 'green', '<path d="M10.800 21v-7.500C6 13.500 3 10.600 2.800 5.500 8 5.500 11 7.600 12 11.300c.8-3.500 3.700-6 9.200-6.300 0 5.500-3 9-7.900 9V21Z"/>'],
  ['note', '曲・音', '🎵', 'violet', '<path d="M8.500 4.800 20 2.500v13.200c0 2-1.500 3.300-3.400 3.300s-3.100-1.100-3.100-2.700 1.400-2.800 3.300-2.800V8.200l-5.100 1v8.500c0 2-1.500 3.300-3.400 3.300s-3.100-1.100-3.100-2.700 1.400-2.800 3.300-2.800Z"/>'],
  ['mic', '声援・歌', '🎤', 'pink', '<rect x="8" y="2.300" width="8" height="12" rx="4"/><path class="s" d="M4.800 10.500c0 4.300 3 7.300 7.200 7.300s7.200-3 7.200-7.300M12 17.800v3.500M8.300 21.300h7.400"/>'],
  ['cup', '順位・大会', '🏆', 'gold', '<path d="M7 3h10v2h4c0 4.400-1.700 6.800-4.600 7.300-.8 1.500-1.800 2.300-3 2.600V18H17v3.200H7V18h3.600v-3.100c-1.200-.3-2.200-1.100-3-2.600C4.700 11.800 3 9.400 3 5h4Z"/><path class="d" d="M7 5v4.500M17 5v4.500"/>'],
  ['crown', '1位・王', '👑', 'gold', '<path d="M3.500 19.500 2 6.500l5.500 4L12 3.500l4.500 7 5.500-4-1.500 13Z"/><path class="d" d="M4 16h16"/>'],
  ['gift', 'ギフト', '🎁', 'red', '<path d="M3.500 11.500h17v9.700h-17ZM2.300 7h19.400v4.700H2.300Z"/><path class="k" d="M10.200 7h3.600v14.200h-3.600Z"/><path class="s" d="M12 7C8 7 6 5.800 6.300 4c.3-1.900 4-1.700 5.700 3 1.700-4.700 5.400-4.900 5.700-3C18 5.800 16 7 12 7Z"/>'],
  ['ticket', 'チケット', '🎟️', 'orange', '<path d="M2.300 6h19.400v4a2 2 0 0 0 0 4v4H2.300v-4a2 2 0 0 0 0-4Z"/><path class="d dash" d="M15.500 6.500v11"/>'],
  ['gem', 'ダイヤ', '💎', 'blue', '<path d="M6.500 3.500h11L22 9.300 12 21.300 2 9.300Z"/><path class="d" d="M2 9.300h20M8.500 9.300 12 20.500l3.500-11.200L12 3.700Z"/>'],
  ['lock', '鍵つき', '🔒', 'ink', '<path class="s" d="M7.500 11V7.500a4.500 4.500 0 0 1 9 0V11"/><rect x="4" y="10.500" width="16" height="11" rx="2.500"/><path class="d" d="M12 14.300v3.200"/>'],
  ['done', '済み', '✅', 'green', '<circle cx="12" cy="12" r="9.500"/><path class="d w" d="m7.300 12.300 3.200 3.200 6.300-6.800"/>'],
  ['warn', '注意', '⚠️', 'orange', '<path d="M12 2.500 22.500 21h-21Z"/><path class="d w" d="M12 9v5.200M12 17.600v.2"/>'],
  ['talk', '会話', '💬', 'ink', '<path d="M3 4h18v12.500h-8.500L7.300 21v-4.500H3Z"/><path class="d" d="M7 8.500h10M7 12h6.500"/>'],
  ['look', '見る', '👀', 'ink', '<path d="M1.500 12C4.300 7.300 7.800 5 12 5s7.700 2.300 10.500 7c-2.800 4.700-6.300 7-10.500 7S4.300 16.700 1.500 12Z"/><circle class="k" cx="12" cy="12" r="3.400"/>'],
  ['rest', '休む', '💤', 'violet', '<path d="M20.500 15.300A9.300 9.300 0 0 1 8.700 3.500a9.300 9.300 0 1 0 11.800 11.800Z"/><path class="s" d="M14.500 4h5l-5 6h5"/>'],
  ['day', '日付・予定', '📅', 'red', '<path d="M3 4.800h18v16.400H3Z"/><path class="k" d="M4 10h16v10.200H4Z"/><path class="s" d="M7.800 2.500v4.300M16.200 2.500v4.300"/>'],
];
const svg = (id, size = 24) => { const m = MARKS.find((x) => x[0] === id); return `<svg class="mk ${m[3]}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${m[4]}</svg>`; };

const PARTS_CSS = `
:root{--ink:#fff6dc;--sub:#cdbf9b;--deep:#10251f;--panel:#1b352d;--cell:#132a23;--gold:#e3c27a;--num:#ffd96a;--line:#3f5c4d;--edge:#0a1612}
/* ---- 印 ---- */
.mk{flex:none;display:block;overflow:visible;fill:currentColor;stroke:var(--edge);stroke-width:1.500;stroke-linejoin:round;stroke-linecap:round;paint-order:stroke}
.mk .d{fill:none;stroke:var(--edge);stroke-width:1.500}.mk .w{stroke-width:2.600}.mk .k{fill:var(--edge);stroke:none}.mk .s{fill:none;stroke:currentColor;stroke-width:2.200}.mk .dash{stroke-dasharray:1.500 2.600}
.red{color:#ff8372}.orange{color:#ffab57}.gold{color:#ffd96a}.green{color:#93d982}.blue{color:#86c9f2}.violet{color:#c9a5ff}.pink{color:#ff9cc4}.ink{color:#fff2d2}
/* ---- ボタン3段 ---- */
.b{--f1:#ffdc80;--f2:#f6c654;--rim:#fff5cf;--u:#8a5a14;--t:#2d1c05;position:relative;display:inline-flex;align-items:center;justify-content:center;gap:6px;box-sizing:border-box;border:0;font-weight:900;color:var(--t);white-space:nowrap}
.b.main{height:52px;padding:0 17px;border-radius:12px;font-size:17px;background:linear-gradient(var(--f1) 0 34%,var(--f2) 34%);box-shadow:inset 0 0 0 1.500px var(--rim),0 0 0 2px var(--edge),0 5px 0 0 var(--u),0 5px 0 2px var(--edge);margin-bottom:8px}
.b.main::before{content:"";position:absolute;inset:5px;border-radius:8px;border:1px solid color-mix(in srgb,var(--t) 26%,transparent);pointer-events:none}
.b.main.down{transform:translateY(4px);box-shadow:inset 0 0 0 1.500px var(--rim),0 0 0 2px var(--edge),0 1px 0 0 var(--u),0 1px 0 2px var(--edge)}
.b.main.off{--f1:#5b6a61;--f2:#4d5b53;--rim:#75857b;--u:#2b362f;--t:#b6c2b8}
.b.o{--f1:#ffb067;--f2:#fb9647;--rim:#ffe7cd;--u:#8c3c0c;--t:#331302}.b.p{--f1:#ffa9cb;--f2:#f688b5;--rim:#ffe6f0;--u:#8c2454;--t:#360a1f}.b.r{--f1:#d9503d;--f2:#c53a28;--rim:#ff9f90;--u:#771a0f;--t:#fff}
.b.sub{height:44px;padding:0 16px;border-radius:10px;font-size:14px;color:var(--ink);background:linear-gradient(#2c5145 0 50%,#254539 50%);box-shadow:inset 0 0 0 1.500px var(--gold),0 0 0 1.500px var(--edge),0 3px 0 1.500px var(--edge);margin-bottom:4px}
.b.sub.down{transform:translateY(3px);box-shadow:inset 0 0 0 1.500px var(--gold),0 0 0 1.500px var(--edge)}.b.sub.off{color:#93a499;background:#22362e;box-shadow:inset 0 0 0 1.500px #55685d,0 0 0 1.500px var(--edge),0 3px 0 1.500px var(--edge)}
.b.min{height:32px;padding:0 11px 0 8px;border-radius:16px;font-size:12px;color:var(--ink);background:#254539;box-shadow:inset 0 0 0 1px #7f9a7b,0 2px 0 1px var(--edge);margin-bottom:3px}.b.min.q{width:32px;padding:0}
/* ---- 枠と札 ---- */
.wood{box-sizing:border-box;padding:5px;border-radius:12px;background:linear-gradient(#9c7649,#6b4a2b);box-shadow:inset 0 0 0 1.500px #d8b078,0 0 0 1.500px var(--edge),0 4px 0 0 #4a2f17,0 4px 0 1.500px var(--edge);overflow:hidden}
.wood>i{display:block;height:58px;border-radius:7px 7px 0 0;background:center 30%/cover}.wood>b{display:block;padding:7px 0 8px;border-top:1.500px solid #d8b078;border-radius:0 0 7px 7px;text-align:center;font-size:14px;background:#33463a}
.panel{box-sizing:border-box;padding:12px;border-radius:12px;background:var(--panel);box-shadow:inset 0 0 0 1.500px var(--line),0 0 0 1.500px var(--edge)}
.panel>h4{display:flex;align-items:center;gap:6px;margin:0 0 9px;padding-bottom:7px;border-bottom:1.500px solid var(--gold);font-size:15px}
.cell{box-sizing:border-box;padding:7px 9px;border-radius:8px;background:var(--cell);box-shadow:inset 0 0 0 1px #2c473b}
.sel{box-shadow:inset 0 0 0 2px var(--num),0 0 0 1.500px var(--edge)}
.panel.tap{box-shadow:inset 0 0 0 1.500px #7f9a7b,0 0 0 1.500px var(--edge),0 4px 0 1.500px var(--edge);position:relative;overflow:hidden}.panel.tap::after{content:"";position:absolute;right:0;bottom:0;border:9px solid;border-color:transparent var(--gold) var(--gold) transparent}
/* ---- ゲージ ---- */
.g{display:grid;grid-template-columns:auto 1fr auto;gap:7px;align-items:center;font-size:12px;font-weight:800}
.g>u{position:relative;display:block;height:14px;border-radius:5px;background:#07110d;box-shadow:inset 0 0 0 1px #000,0 0 0 1.500px #9a8656;overflow:hidden;text-decoration:none}
.g>u::before{content:"";position:absolute;inset:2px auto 2px 2px;width:calc(var(--v)*1% - 4px);border-radius:3px;background:linear-gradient(color-mix(in srgb,var(--c),#fff 38%) 0 42%,var(--c) 42%);box-shadow:1.500px 0 0 #fff}
.g>u::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc(10% - 1.500px),#07110d99 calc(10% - 1.500px) 10%)}
.g.s>u{height:8px}.g.s>u::after{display:none}.g.l>u{height:20px}
.g b{font-size:15px;font-variant-numeric:tabular-nums}
/* ---- 数の印 ---- */
.n{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:22px;height:22px;padding:0 6px;border-radius:11px;font-size:12px;font-weight:900;font-variant-numeric:tabular-nums;color:#fff;background:#d6382b;box-shadow:inset 0 0 0 1.500px #fff,0 0 0 1.500px var(--edge)}
.n.plus{color:#14251e;background:#fff6dc}.n.dot{min-width:12px;width:12px;height:12px;padding:0}
.t{display:inline-flex;align-items:center;gap:3px;height:22px;padding:0 9px;border-radius:5px;font-size:12px;font-weight:900;box-shadow:0 0 0 1.500px var(--edge)}
.t.new{color:#fff;background:#d6382b}.t.up{color:#2d1c05;background:var(--num)}.t.time{color:#fff;background:#8f1f1a}.t.fin{color:#0f2a17;background:#93d982}.t.lock{color:#d7dfd6;background:#46564c}
/* ---- 数字 ---- */
.num{font-weight:900;font-variant-numeric:tabular-nums;line-height:1}.num.xl{font-size:44px;color:var(--num);-webkit-text-stroke:5px var(--edge);paint-order:stroke fill;text-shadow:0 3px 0 var(--edge)}.num.m{font-size:24px;color:var(--num)}.num.i{font-size:16px;color:var(--ink)}.num small{font-size:.5em;margin-left:2px;color:var(--ink);-webkit-text-stroke:0}
.up,.num.up{color:var(--num)}.dn,.num.dn{color:#ff8372}
`;
const stat = (id, name, v, c, d, cls = '') => `<div class="g ${cls}">${svg(id, 20)}<u style="--v:${v / 10};--c:${c}"></u><span><b>${v}</b> <b class="${d > 0 ? 'up' : 'dn'}" style="font-size:12px;display:inline-block;width:28px;text-align:right">${d > 0 ? '+' + d : d < 0 ? '−' + -d : ''}</b></span></div>`;
const img = (p) => `data:image/webp;base64,${fs.readFileSync(path.join(ROOT, p)).toString('base64')}`;
const html = () => `<!doctype html><meta charset=utf8><style>${PARTS_CSS}
*{box-sizing:border-box}body{margin:0;background:#0d1f1a;color:var(--ink);font-family:"Noto Sans CJK JP","Noto Sans JP",sans-serif}#w{width:860px;padding:26px 28px 30px}h1{margin:0 0 4px;font-size:24px}#w>p{margin:0 0 18px;font-size:13px;color:var(--sub)}
h2{margin:24px 0 12px;font-size:17px;color:var(--num)}h2 small{margin-left:10px;font-size:12px;font-weight:500;color:var(--sub)}.row{display:flex;flex-wrap:wrap;gap:16px;align-items:flex-end}figure{margin:0;display:grid;gap:7px;justify-items:start}figcaption{font-size:11px;color:var(--sub)}
.marks{display:grid;grid-template-columns:repeat(6,1fr);gap:8px}.marks div{display:grid;grid-template-columns:28px 1fr;gap:9px;align-items:center;padding:8px 9px;border-radius:8px;background:#152c25;font-size:12px;font-weight:700;line-height:1.300}.marks small{display:block;font-size:11px;font-weight:400;color:var(--sub)}</style><div id=w>
<h1>部品の仕上げの決まり(案)</h1><p>面は2段の色・細い照りのふち・濃い外ふち・下のべた影。光らせない。ぼかさない。色は役で決める。</p>
<h2>1. ボタンは3段だけ<small>主は1画面に1つ。押すと影のぶん沈む</small></h2><div class=row>
<figure><button class="b main">決定する</button><figcaption>主 52px</figcaption></figure><figure><button class="b main down">決定する</button><figcaption>押した時</figcaption></figure><figure><button class="b main off">決定する</button><figcaption>押せない時</figcaption></figure>
<figure><button class="b main o">育成を始める</button><figcaption>モンサク</figcaption></figure><figure><button class="b main p">部屋へ行く</button><figcaption>助手ライフ</figcaption></figure><figure><button class="b main r">お別れする</button><figcaption>戻せない操作</figcaption></figure></div>
<div class=row style="margin-top:14px"><figure><button class="b sub">閉じる</button><figcaption>副 44px</figcaption></figure><figure><button class="b sub">${svg('gift', 18)}ギフトを見る</button><figcaption>印つき</figcaption></figure><figure><button class="b sub down">閉じる</button><figcaption>押した時</figcaption></figure><figure><button class="b sub off">閉じる</button><figcaption>押せない時</figcaption></figure>
<figure><button class="b min">${svg('look', 17)}詳細</button><figcaption>小 32px(押す範囲は44px)</figcaption></figure><figure><button class="b min">${svg('talk', 17)}会話</button><figcaption>小</figcaption></figure><figure><button class="b min q">?</button><figcaption>1字</figcaption></figure></div>
<h2>2. 枠と札<small>入口は木の額縁、中身は緑の札、その中は升まで。3段重ねない</small></h2><div class=row style="align-items:stretch">
<div class="wood" style="width:150px"><i style="background-image:url(${img('monster-hero/images/home-refresh/home/battle-scene.webp')})"></i><b>入口の額縁</b></div>
<div class="panel" style="width:200px"><h4>${svg('grow', 19)}札の見出し</h4><div class="cell" style="font-size:12px">升。数や短い中身を置く</div></div>
<div class="panel sel" style="width:170px"><h4>${svg('paw', 19)}選択中</h4><div class="cell" style="font-size:12px">黄のふち 2px</div></div>
<div class="panel tap" style="width:190px"><h4>${svg('note', 19)}押せる札</h4><div class="cell" style="font-size:12px">角の印と下の影</div></div></div>
<h2>3. ゲージ<small>印・溝・数をそろえる。10等分の目盛り。先端に白い線</small></h2><div class=row style="align-items:stretch"><div class="panel" style="width:392px;display:grid;gap:9px">
${stat('hp', '体力', 820, '#e2513f', 12)}${stat('power', '力', 640, '#e2513f', 8)}${stat('smart', '賢さ', 455, '#4fae4c', 0)}${stat('hit', '命中', 710, '#e0a526', 5)}${stat('dodge', '回避', 380, '#3d95cf', -3)}${stat('guard', '丈夫さ', 560, '#3d95cf', 0)}</div>
<div class="panel" style="width:396px;display:grid;gap:11px;align-content:center"><div class="g l">${svg('fire', 24)}<u style="--v:72;--c:#ee7a26"></u><b>72<small style="font-size:11px">%</small></b></div><figcaption>大 20px: その画面の主役に1本だけ</figcaption>
<div class="g s">${svg('bond', 18)}<u style="--v:46;--c:#e8639a"></u><span>あと <b>270</b></span></div><figcaption>小 8px: 一覧の中。目盛りなし</figcaption><div class="g">${svg('bolt', 20)}<u style="--v:16;--c:#d6382b"></u><b class=dn>16</b></div><figcaption>足りない時は、溝でなく中身と数を赤に</figcaption></div></div>
<h2>4. 数の印と札の印<small>枠の右上のふちへ。絵と字にかけない</small></h2><div class=row style="align-items:center"><span class="n">3</span><span class="n">99+</span><span class="n dot"></span><span class="n plus">+4</span><span class="t new">NEW</span><span class="t up">UP</span><span class="t time">12/31 3:59まで</span><span class="t fin">${svg('done', 15)}達成</span><span class="t lock">${svg('lock', 15)}Lv.20で開く</span></div>
<h2>5. 数字<small>主役・見出し・本文の3段。単位は半分の大きさ</small></h2><div class=row style="align-items:flex-end;gap:30px"><figure><span class="num xl">12,480<small>点</small></span><figcaption>主役 44px(1画面に1つ)</figcaption></figure><figure><span class="num m">79</span><figcaption>見出し 24px</figcaption></figure><figure><span class="num i">1,520,950</span><figcaption>本文 16px</figcaption></figure><figure><span class="num i up">+12</span><figcaption>増えた</figcaption></figure><figure><span class="num i dn">−8</span><figcaption>減った・足りない</figcaption></figure></div>
<h2>6. 絵文字に替わる印 ${MARKS.length}個<small>塗り1色+濃いふち1本。24px で描き、16〜28px で使う</small></h2><div class=marks>${MARKS.map((m) => `<div>${svg(m[0], 28)}<span>${m[1]}<small>今は ${m[2]}</small></span></div>`).join('')}</div>
</div>`;
(async () => {
  const b = await require('playwright').chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), p = await b.newPage({ viewport: { width: 860, height: 1200 }, deviceScaleFactor: 2 });
  await p.setContent(html()); const buf = await p.locator('#w').screenshot(); await b.close();
  await sharp(buf).webp({ quality: 92 }).toFile(OUT); if (process.argv[2]) fs.writeFileSync(process.argv[2], buf);
  console.log('書き出し:', path.relative(ROOT, OUT));
})();
