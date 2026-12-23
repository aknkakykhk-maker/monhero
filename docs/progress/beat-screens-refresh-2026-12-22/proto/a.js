// 案A 円盤石に寄せる: 円盤石をレコードに見立てる。ジャケットの後ろから円盤石がのぞき、ランクは石に刻む。縁の色 = 達成の印
const { frame, cut, uri } = require('./common');
const M = require('./marks');
const S = 'main[data-rhythm-demo-home]';
const ST = "url('images/home-refresh/ui/stone.webp')";
const stone = (color, x = 0, y = 0, shade = '#ffffff30,#fff0 26%,#0000 58%,#00000070') => `linear-gradient(180deg,${shade}),${ST} ${x}px ${y}px/240px,linear-gradient(${color},${color})`;
const GOLD = ['#fff3c0', '#e0ad45', '#8a5a18', '#f4d27c'], IRON = ['#cfc6f2', '#8d80c4', '#4b4180', '#a99ddb'];
const CARVE = 'text-shadow:0 -1px 1px #000c,0 1px 0 #ffffff3d';
// 円盤石のレコード(輪と刻み)。面は石の模様、これは上に重ねる彫り
const discMarks = (rim, o = {}) => uri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='48' fill='none' stroke='${rim}' stroke-width='${o.w || 4}'/><circle cx='50' cy='50' r='45' fill='none' stroke='#05030c' stroke-opacity='.65' stroke-width='1.4'/><g fill='none' stroke='#05030c' stroke-opacity='.62' stroke-width='1.5'><circle cx='50' cy='50' r='34'/>${Array.from({ length: 36 }, (_, i) => `<path d='M50 6.500v${i % 3 ? 4 : 8}' transform='rotate(${i * 10} 50 50)'/>`).join('')}</g><g fill='none' stroke='#fff' stroke-opacity='.25' stroke-width='1'><circle cx='50.6' cy='50.8' r='34'/>${Array.from({ length: 36 }, (_, i) => `<path d='M50.900 6.800v${i % 3 ? 4 : 8}' transform='rotate(${i * 10} 50 50)'/>`).join('')}</g></svg>`);
const disc = (rim, color = '#6d6394', o) => `${discMarks(rim, o)} center/100% 100% no-repeat,radial-gradient(circle at 34% 22%,#ffffff40,#0000 46%),radial-gradient(circle at 50% 50%,#0000 55%,#0007 72%),${ST} 20px 10px/200px,${color}`;
const RIM = { none: '#8d86ad', clear: '#b9b1d6', fc: '#ffd257', ae: '#8fe9ff', am: '#ffb0e4' };
const plate = (color, x, y, rim = GOLD, under = '#3b2a12', o = {}) => `border-style:solid!important;border-color:transparent!important;border-width:0 0 ${o.T == null ? 5 : o.T}px!important;border-radius:0!important;background:${stone(color, x, y)}!important;border-image:${frame({ rim, under, T: o.T == null ? 5 : o.T, w: o.w || 3, c: o.c || 9, line: o.line, down: o.down, kind: o.kind })} 20 20 ${o.T === 0 ? 20 : 23} 20/20px 20px ${o.T === 0 ? 20 : 23}px 20px stretch!important;clip-path:${cut(o.c || 9)};box-shadow:none!important;transform:none!important`;

const DC = { EASY: ['#8feac6', '#2f8f66'], NORMAL: ['#93dcff', '#2f7fb4'], HARD: ['#f8d68b', '#b57a1e'], EXPERT: ['#ff9dba', '#c23a66'], MASTER: ['#ddb4ff', '#7d43bd'], HELL: ['#ff8b9b', '#a51e34'] };
const DIFF = Object.entries(DC).map(([k, [d, b]]) => `${S} [data-rhythm-difficulty=${k}]{--d:${d};--db:${b}}`).join('');
exports.css = (o) => (o.page === 'result' ? exports.result(o) : exports.songs(o));
exports.songs = (o) => `
${S}{--ink:#f6f0ff;--mute:#b9aede;--gold:#ffd98a;background:radial-gradient(120% 40% at 50% 0,#6a55b566,#0000 72%),linear-gradient(#1a1436b0,#0d0a1fdc),${ST} 0 0/240px,#2a2152!important;color:var(--ink)}
/* 上の帯 */
${S}>header{background:${stone('#352a63', 40, 10, '#ffffff14,#0000 40%,#0006')}!important;border-bottom:3px solid #e0ad45!important;box-shadow:0 1px 0 #6b430f,0 4px 8px #0008}
${S}>header h2{font-size:19px;letter-spacing:.04em;${CARVE}}
${S}>header [data-rhythm-beat-point-balance]{color:var(--gold)!important}${S}>header [data-rhythm-beat-point-balance] span{color:#d8c48f!important}
${S}>header :is([data-rhythm-play-mode-toggle],[data-rhythm-orientation-toggle],[data-rhythm-demo-options]){min-width:46px!important;height:44px;border:2px solid transparent!important;border-radius:0!important;color:#efe8ff!important;${plate('#54479a', 120, 30, IRON, '#130c33', { T: 3, w: 2, c: 7 })};padding:0 4px!important;font-size:11px}
${S}>header{gap:5px!important}
${S}>header :is([data-rhythm-play-mode-toggle],[data-rhythm-demo-options],[data-rhythm-orientation-toggle]) span{${CARVE}}
${S}>header [data-rhythm-play-mode-toggle]>span:first-child{width:12px;height:12px;border-radius:50%;background:#160f2e!important;box-shadow:inset 0 1px 3px #000,0 0 0 1.5px #05030c,0 1px 0 1.5px #ffffff40!important}
${S}>header [data-rhythm-play-mode-toggle][aria-pressed=true]>span:first-child{background:radial-gradient(circle at 35% 30%,#fff,#ffd257 45%,#c97d12)!important}
${S}>header :is([data-rhythm-orientation-toggle],[data-rhythm-demo-options]){display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:3px!important}
${S}>header :is([data-rhythm-orientation-toggle],[data-rhythm-demo-options])::before{content:"";display:block;width:14px;height:14px;background:#d9ccff;box-shadow:none;-webkit-mask:${M.gear} center/contain no-repeat;mask:${M.gear} center/contain no-repeat}
${S}>header [data-rhythm-orientation-toggle]::before{-webkit-mask-image:${M.turn};mask-image:${M.turn}}
/* お知らせの帯: 磨いた面 */
${S} [data-rhythm-beat-point-campaign]{border:0!important;background:linear-gradient(#0e0920,#1a1236)!important;color:#efe0b4!important;padding:3px 12px!important}
${S} [data-rhythm-beat-point-campaign]>span:first-child{border-radius:3px!important;background:#e2b048!important;color:#2f1b02!important}
${S} [data-quick-run-start]{border:0!important;background:none!important;padding-block:0!important}
${S} [data-quick-run-start] summary{min-height:34px;color:#b9aede!important}
${S} [data-rhythm-song-notice]{padding-top:4px!important}
${S} [data-assistant-bubble]>:nth-child(2){background:#140d2bdd!important;border-radius:8px!important}
/* 絞り込み: 石の引き出し */
${S} [data-rhythm-song-toolbar]{padding-top:6px!important;gap:7px!important}
${S} [data-rhythm-song-toolbar]>button{height:44px;min-height:44px!important;color:#efe8ff!important;${plate('#463a80', 60, 20, IRON, '#130c33', { T: 3, w: 2, c: 7 })};padding-inline:12px!important}
${S} [data-rhythm-song-toolbar]>button small{color:#c3b8ea!important}
${S} [data-rhythm-song-toolbar]>[data-rhythm-song-notice-toggle]{padding-inline:2px!important}
${S} [data-rhythm-song-notice-state]{border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#ffd257 45%,#c97d12)!important;box-shadow:0 0 0 1.5px #05030c!important}
${S} [data-rhythm-song-notice-state=off]{background:#160f2e!important}
/* 一覧: 石の壁に刻んだ棚。選んでいる曲だけが石の板として浮き出る */
${S} [data-rhythm-song-list]{padding:6px 8px 10px!important}
${S} [data-rhythm-song-list] ul{display:flex;flex-direction:column;gap:0}${S} [data-rhythm-song-list] ul>li{margin:0!important}
${S} :is([data-rhythm-song-row],[data-rhythm-song-row-loop]){position:relative;isolation:isolate;min-height:58px!important;gap:36px!important;border:0!important;border-radius:0!important;padding:4px 10px 5px 8px!important;background:none!important;box-shadow:inset 0 -1px 0 #05030c99,0 1px 0 #ffffff14!important}
${S} :is([data-rhythm-song-row],[data-rhythm-song-row-loop]) [data-rhythm-song-art]{z-index:1;width:49px;border:0;border-radius:3px;box-shadow:0 0 0 1.5px #05030c,2px 2px 5px #000a}
${S} [data-rhythm-song-row]>span:last-child,${S} [data-rhythm-song-row-loop]>span:last-child{z-index:0}
${S} [data-rhythm-song-row-title]{height:30px!important}
/* 円盤石がのぞく */
${S} [data-rhythm-song-row] .kx-disc{position:absolute;z-index:0;left:30px;top:50%;width:51px;height:51px;margin-top:-26px;border-radius:50%;background:${disc(RIM.none, '#574c84')};box-shadow:0 0 0 1px #05030c,2px 3px 5px #0009}
${S} [data-rhythm-song-row] .kx-disc[data-r=fc]{background:${disc(RIM.fc, '#7566ae', { w: 5 })}}${S} [data-rhythm-song-row] .kx-disc[data-r=ae]{background:${disc(RIM.ae, '#7566ae', { w: 5 })}}
${S} [data-rhythm-song-row] .kx-disc[data-r=no]{opacity:.5}
${S} [data-rhythm-song-row] .kx-disc b{position:absolute;right:3px;top:50%;width:20px;margin-top:-9px;text-align:center;font-size:15px;line-height:18px;font-weight:900;letter-spacing:-.06em;text-shadow:0 -1px 0 #000,0 1px 0 #ffffff45,0 0 3px #0009}
${S} [data-rhythm-song-row-rank]>b{display:none}
${S} [data-rhythm-song-row-level-tone]{border-radius:0!important;background:#0d081f!important;box-shadow:inset 0 0 0 1px var(--d,#ffb0c6);clip-path:none}
${S} [data-rhythm-song-row-level-tone] small{color:var(--d)!important}${S} [data-rhythm-song-row-level-tone] b{color:var(--d)!important;font-size:15px}
${S} [data-rhythm-song-row-level-tone=EASY]{--d:#8feac6}${S} [data-rhythm-song-row-level-tone=NORMAL]{--d:#93dcff}${S} [data-rhythm-song-row-level-tone=HARD]{--d:#f8d68b}${S} [data-rhythm-song-row-level-tone=EXPERT]{--d:#ff9dba}${S} [data-rhythm-song-row-level-tone=MASTER]{--d:#ddb4ff}${S} [data-rhythm-song-row-level-tone=HELL]{--d:#ff8fbc}
${S} [data-rhythm-song-row-rank]{color:#d9d0f6!important;font-size:12px!important}${S} [data-rhythm-song-row-rank] span{color:#d9d0f6!important}
${S} [data-rhythm-song-row-version-count]{border:0!important;border-radius:0!important;background:none!important;color:#b9aede!important;padding:0!important}
/* 選んでいる曲 */
${S} [data-rhythm-song-row][aria-pressed=true]{min-height:76px!important;margin:3px 0 4px;gap:44px!important;padding:8px 14px 12px 12px!important;${plate('#7a6cb8', 20, 50, GOLD, '#4a3110', { T: 5, w: 3, c: 10 })}}
${S} [data-rhythm-song-row][aria-pressed=true] [data-rhythm-song-art]{width:57px}
${S} [data-rhythm-song-row][aria-pressed=true] .kx-disc{left:42px;top:calc(50% - 2px);width:60px;height:60px;margin-top:-30px}
${S} [data-rhythm-song-row][aria-pressed=true] .kx-disc b{font-size:19px;width:26px;right:3px;line-height:20px;margin-top:-10px}
${S} [data-rhythm-song-row][aria-pressed=true] [data-rhythm-song-row-title] b{color:#fff6d8!important;text-shadow:0 0 8px #ffb52e88,0 -1px 1px #000,0 1px 2px #000}
/* 下の台: 選んだ曲 */
${S} [data-rhythm-song-detail]{padding:10px 12px 9px!important;border-top:3px solid #e0ad45!important;background:${stone('#3b3070', 80, 60, '#ffffff1f,#0000 30%,#0007')}!important;box-shadow:0 -1px 0 #05030c,0 -8px 14px #0007}
${S} [data-rhythm-song-detail]{--d:#8feac6;--db:#2f8f66}
${DIFF}
${S} [data-rhythm-detail-slim]{grid-template-columns:122px 44px minmax(0,1fr)!important;grid-template-areas:'art . title' 'art . stats' 'art . vers' 'diff diff diff' 'act act act' 'foot foot foot'!important;grid-template-rows:auto 1fr auto auto auto auto;gap:0 0!important;column-gap:0!important}
${S} [data-rhythm-detail-slim] [data-rhythm-song-detail-art]{width:122px!important;height:122px}
${S} [data-rhythm-song-detail-art]>button{position:relative;z-index:1;border:0;border-radius:3px;box-shadow:0 0 0 2px #05030c,3px 4px 8px #000b}
${S} [data-rhythm-song-detail-art]>button>i,${S} [data-rhythm-song-detail-art]>span{display:none!important}
${S} .kx-big{position:absolute;z-index:0;left:46px;top:-2px;width:126px;height:126px;border-radius:50%;background:${disc(RIM.clear, '#6d609f')};box-shadow:0 0 0 1.5px #05030c,4px 5px 9px #000a}
${S} [data-rhythm-detail-achieve=FULL_COMBO] .kx-big{background:${disc(RIM.fc, '#8375bd', { w: 5 })}}${S} [data-rhythm-detail-achieve=ALL_EXCELLENT] .kx-big{background:${disc(RIM.ae, '#8375bd', { w: 5 })}}${S} [data-rhythm-detail-achieve=ALL_MARVELOUS] .kx-big{background:${disc(RIM.am, '#8375bd', { w: 5 })}}
${S} .kx-big b{position:absolute;right:4px;top:50%;width:44px;margin-top:-19px;text-align:center;font-size:32px;line-height:38px;font-style:italic;font-weight:900;letter-spacing:-.08em;text-shadow:0 -1.5px 1px #000,0 1.5px 0 #ffffff50,0 0 10px currentColor}
${S} [data-rhythm-detail-slim]>[style*="title"]{padding-left:10px}
${S} [data-rhythm-song-title]{display:-webkit-box!important;-webkit-box-orient:vertical;-webkit-line-clamp:2;max-height:none!important;height:auto!important;font-size:16px!important;line-height:1.14!important;white-space:normal!important;text-shadow:0 -1px 1px #000a,0 1px 2px #000}${S} [data-rhythm-song-title] *{white-space:normal}
${S} [data-rhythm-song-favorite]{min-width:34px!important;min-height:34px!important;margin:-4px -2px 0 0;border:0!important;background:none!important;font-size:20px!important;color:#ff9db0!important;text-shadow:0 2px 2px #0009}
${S} [data-rhythm-song-meta]{color:#cfc4f2!important;margin-top:1px!important;line-height:15px!important;overflow:visible!important}
${S} .kx-listen{display:inline-flex;align-items:center;gap:3px;margin-left:8px;padding:0 7px 0 5px;height:17px;vertical-align:1px;font-size:10px;font-weight:900;font-style:normal;color:#d7fff4;background:#0f4a45;clip-path:${cut(4)}}${S} .kx-listen::before{content:"";width:10px;height:10px;background:currentColor;-webkit-mask:${M.note} center/contain no-repeat;mask:${M.note} center/contain no-repeat}${S} [data-rhythm-song-meta] span{color:#cfc4f2!important}
${S} [data-rhythm-detail-slim] [data-rhythm-song-stats]{align-self:center;grid-template-columns:minmax(0,1fr)!important;margin-left:10px;padding:0!important;border:0!important;background:none!important}
${S} [data-rhythm-detail-slim] [data-rhythm-song-stats]>div{display:flex!important;flex-wrap:wrap;align-items:baseline;gap:0 7px!important}
${S} [data-rhythm-detail-slim] [data-rhythm-song-stats]>div>small{display:none!important}
${S} [data-rhythm-detail-slim] [data-rhythm-song-stats] [data-rhythm-demo-best]{font-size:25px!important;line-height:1!important;color:#ffe09a!important;text-shadow:0 -1px 0 #4a2a00,0 2px 2px #000b}
${S} [data-rhythm-detail-slim] [data-rhythm-song-stats] [data-rhythm-demo-combo]{color:#cfc4f2!important;font-size:11px}
${S} [data-rhythm-demo-rank]{display:none!important}
${S} .kx-fc{display:inline-block;padding:2px 7px 2px 6px;font-size:10px;line-height:14px;font-weight:900;font-style:normal;letter-spacing:.02em;color:#3a2200;background:linear-gradient(#ffe9a8,#e2ac3f);clip-path:${cut(4)}}
/* 版の札・難易度は、台に並ぶ石 */
${S} [data-rhythm-detail-slim]>[style*="diff"]{display:contents!important}
${S} [data-rhythm-song-versions]{grid-area:vers;margin:2px 0 0 10px!important;gap:4px!important}
${S} [data-rhythm-song-versions]>button{min-height:30px!important;height:30px!important;border:0!important;border-radius:0!important;padding:0 2px!important;color:#b9aede!important;background:linear-gradient(#0008,#0000 50%),#1b1338!important;box-shadow:inset 0 0 0 1px #5a4d92!important;clip-path:${cut(5)}}
${S} [data-rhythm-song-versions]>button[aria-pressed=true]{color:#ffe9a0!important;background:${stone('#7a6cb8', 60, 0)}!important;box-shadow:inset 0 0 0 2px #e6b64f,inset 0 0 0 3px #05030c80!important;text-shadow:0 0 6px #ffb52e99,0 -1px 1px #000,0 1px 1px #000}
${S} [data-rhythm-difficulty-row]{grid-area:diff;gap:5px!important;margin-top:5px;align-items:flex-end}
${S} [data-rhythm-difficulty]{height:46px!important;border:0!important;border-radius:0!important;color:var(--d)!important;background:linear-gradient(#000a,#0000 55%),#1b1338!important;box-shadow:inset 0 0 0 1px #4f4386,inset 0 -3px 0 var(--db)!important;clip-path:${cut(7)}}
${S} [data-rhythm-difficulty]>b{font-size:20px!important;color:var(--d)!important;text-shadow:0 1px 2px #000!important}${S} [data-rhythm-difficulty]>span{color:var(--d)!important;font-size:10px}
${S} [data-rhythm-difficulty][aria-pressed=true]{height:53px!important;flex-grow:1.35;margin-bottom:-1px;${plate('var(--db)', 30, 20, GOLD, '#4a3110', { T: 4, w: 3, c: 8 })};color:#fff!important}
${S} [data-rhythm-difficulty][aria-pressed=true]>b{font-size:26px!important;color:#fff!important;text-shadow:0 -1px 1px #000a,0 0 9px #fff8,0 2px 2px #000a!important}${S} [data-rhythm-difficulty][aria-pressed=true]>span{color:#fff!important;text-shadow:0 1px 2px #000}
${S} [data-rhythm-difficulty-best]{display:none!important}
${S} [data-rhythm-difficulty]:disabled{color:#8a86a0!important;background:#211e36!important;box-shadow:none!important}${S} [data-rhythm-difficulty]:disabled>*{color:#8a86a0!important}
/* 決める・ランダム・順位 */
${S} [data-rhythm-song-act]{margin-top:8px;gap:8px!important;background:none!important}
${S} [data-rhythm-song-act] .mhg-plate{display:flex;align-items:center;justify-content:center;gap:9px;min-height:55px!important;color:#fff6dc!important;${CARVE};${plate('#5b4fa0', 150, 40, GOLD, '#2a1c08', { T: 5, w: 3, c: 9 })}}
${S} [data-rhythm-song-act] .mhg-plate.thin{flex-direction:column;gap:3px;font-size:11px!important}
${S} [data-rhythm-song-act] .mhg-plate:not(.thin){color:#2f1b02!important;text-shadow:0 1px 0 #fff8;font-size:21px!important;${plate('#e8b850', 20, 70, ['#fff8dc', '#ffe08a', '#a86f1c', '#fff0b8'], '#6b430f', { T: 6, w: 3, c: 12, line: '#8a5510' })}}
${S} [data-rhythm-song-act] .mhg-plate::before{content:""!important;position:static!important;display:block!important;width:18px!important;height:18px!important;inset:auto!important;border:0!important;border-radius:0;background:currentColor!important;box-shadow:none!important;opacity:.95!important;-webkit-mask:${M.play} center/contain no-repeat;mask:${M.play} center/contain no-repeat}
${S} [data-rhythm-song-act] [data-rhythm-song-random]::before{-webkit-mask-image:${M.dice};mask-image:${M.dice}}${S} [data-rhythm-song-act] [data-rhythm-demo-ranking]::before{-webkit-mask-image:${M.crown};mask-image:${M.crown}}
${S} [data-rhythm-song-act] [data-rhythm-demo-ranking]{width:58px!important}
${S} [data-rhythm-song-footer]{display:none}
@media (orientation:landscape){
${S}>header [data-rhythm-header-play-modes]{display:flex!important;gap:5px}
${S}>header [data-quick-run-start-header]{max-width:210px!important}
${S} [data-rhythm-song-toolbar]{width:100px!important;padding:8px 0 8px 8px!important}
${S} [data-rhythm-song-toolbar]>button{height:50px;padding-inline:9px!important}
${S} [data-rhythm-song-toolbar]>[data-rhythm-song-notice-toggle]{height:44px}
${S} [data-rhythm-beat-band-landscape]{border:0!important;border-radius:0!important;padding:7px 8px!important;background:linear-gradient(#0e0920,#1a1236)!important;color:#efe0b4!important;clip-path:${cut(6)}}
${S} [data-rhythm-beat-band-landscape]>span:first-child{border-radius:2px!important;background:#e2b048!important;color:#2f1b02!important}
${S} [data-rhythm-song-select]>div:first-child{border:0!important}
${S} [data-rhythm-song-detail]{width:50.5%!important;max-width:620px!important;border-top:0!important;border-left:3px solid #e0ad45!important;box-shadow:-1px 0 0 #05030c,-8px 0 14px #0007;padding:12px 14px 9px!important;overflow:hidden!important}
${S} [data-rhythm-song-detail-grid]{min-height:100%!important;gap:0!important;grid-template-columns:168px 58px minmax(0,1fr)!important;grid-template-areas:'art . title' 'art . stats' '. . .' 'diff diff diff' 'act act act'!important;grid-template-rows:auto auto minmax(0,1fr) auto auto!important}
${S} [data-rhythm-song-detail-art]{width:168px!important;height:168px;justify-self:start!important}
${S} [data-rhythm-song-detail-art]>button{max-width:none!important;width:168px!important}
${S} .kx-big{left:60px;top:-2px;width:172px;height:172px}
${S} .kx-big b{right:7px;width:58px;font-size:42px;line-height:50px;margin-top:-25px}
${S} [data-rhythm-song-detail-grid]>[style*="title"]{padding-left:12px}
${S} [data-rhythm-song-title]{font-size:17px!important;flex-basis:0!important;order:1}
${S} [data-rhythm-song-detail-grid]>[style*="title"]{position:relative}${S} [data-rhythm-song-favorite]{position:absolute;right:-6px;bottom:-40px;margin:0}
${S} :is([data-rhythm-song-row],[data-rhythm-song-row-loop]) :is([data-rhythm-song-row-version-corner],[data-rhythm-song-row-corner-marks]){display:none!important}${S} [data-rhythm-song-row-version-count]{display:block!important}
${S} [data-rhythm-song-row][aria-pressed=true] [data-rhythm-song-row-title] b{font-size:14px!important}
${S} [data-rhythm-song-versions]{order:3;flex:1 0 100%!important;margin:3px 0 0!important}${S} [data-rhythm-song-versions]>button{flex:1 1 0;max-width:none!important}
${S} [data-rhythm-song-meta]{margin-top:5px!important}${S} [data-rhythm-song-meta] :is([data-rhythm-demo-level],[data-rhythm-demo-ticks]){display:inline-block!important}
${S} [data-rhythm-song-stats]{align-self:start;grid-template-columns:minmax(0,1fr)!important;margin:6px 0 0 12px;padding:0!important;border:0!important;background:none!important}
${S} [data-rhythm-song-stats]>div{display:flex!important;flex-wrap:wrap;align-items:baseline;gap:0 7px!important}${S} [data-rhythm-song-stats]>div>small{display:none!important}
${S} [data-rhythm-demo-best]{font-size:27px!important;line-height:1.15!important;color:#ffe09a!important;text-shadow:0 -1px 0 #4a2a00,0 2px 2px #000b}
${S} [data-rhythm-demo-combo]{display:block!important;color:#cfc4f2!important;font-size:11px}
${S} [data-rhythm-song-notice-landscape]{display:none!important}
${S} [data-rhythm-song-act]{position:static!important}
${S} [data-rhythm-song-action-extra]{display:flex!important}
${S} [data-rhythm-difficulty]{height:48px!important}
}
`;
const R = '[data-rhythm-result]';
exports.result = () => `
${R}{--ink:#f6f0ff;background:radial-gradient(90% 34% at 50% 9%,#8f78dc70,#0000 74%),linear-gradient(#1a1436b0,#0d0a1fdc),${ST} 0 0/240px,#2a2152!important;color:var(--ink)}
${R}::before,${R} [data-rhythm-result-backdrop]{display:none!important}
${R} [data-rhythm-result-scroll]{padding:12px 12px 10px!important}
${R} [data-rhythm-result-summary-main]{position:relative;display:block}
/* 石の台: ジャケット・円盤石(ランク)・相棒 */
${R} [data-rhythm-result-song]{position:relative;display:block!important;padding:154px 2px 0!important;border:0!important;background:none!important}
${R} [data-rhythm-result-song]::before{content:"";position:absolute;left:-12px;right:-12px;top:128px;height:22px;background:${stone('#4d4188', 30, 40, '#ffffff40,#0000 50%,#000a')};border-top:2px solid #e0ad45;box-shadow:0 6px 10px #0009}
${R} [data-rhythm-result-jacket]{position:absolute;z-index:2;left:2px;top:0;width:142px!important;height:142px!important;border:0!important;border-radius:3px!important;box-shadow:0 0 0 2px #05030c,4px 5px 10px #000b}
${R} [data-rhythm-result-rank]{position:absolute!important;z-index:1;left:88px;top:-3px;width:148px!important;height:148px!important;border:0!important;border-radius:50%;box-sizing:border-box;padding-left:60px;font-size:60px!important;letter-spacing:-.09em;background:${disc(RIM.clear, '#8375bd', { w: 5 })};box-shadow:0 0 0 1.5px #05030c,5px 6px 10px #000a!important;text-shadow:0 -2px 1px #000,0 2px 0 #ffffff55,0 0 16px currentColor;animation:none!important}
${R}[data-new-fc] [data-rhythm-result-rank]{background:${disc(RIM.fc, '#8b7cc6', { w: 6 })}}
${R} [data-rhythm-result-title-ribbon]{left:auto!important;right:-6px!important;bottom:2px!important;top:auto!important;transform:none!important;padding:3px 8px!important;font-size:11px!important;font-style:normal!important;letter-spacing:0!important;color:#3a2200!important;background:linear-gradient(#ffe9a8,#e2ac3f)!important;border:0!important;border-radius:0!important;box-shadow:none!important;text-shadow:none!important;clip-path:${cut(5)}}
${R} [data-rhythm-result-hero-portrait]{display:none!important}
${R} .kx-mon{position:absolute;z-index:3;right:-8px;top:-4px;width:142px;height:148px;display:flex;align-items:flex-end;justify-content:center}
${R} .kx-mon::before{content:"";position:absolute;left:14px;right:14px;bottom:-3px;height:13px;border-radius:50%;background:radial-gradient(closest-side,#05030cd0,#05030c00)}
${R} .kx-mon img{position:relative;width:100%;max-height:140px;object-fit:contain;object-position:50% 100%}
${R} .kx-stamp{position:absolute;right:20px;top:20px;width:78px;height:78px;display:flex;align-items:center;justify-content:center;text-align:center;border-radius:50%;border:3px solid currentColor;box-shadow:inset 0 0 0 2px #0000,inset 0 0 0 3px currentColor;font-style:normal;font-weight:900;font-size:16px;line-height:1.05;letter-spacing:-.01em;color:#8ff0c0;transform:rotate(-12deg);text-shadow:0 2px 0 #0a3a26;filter:drop-shadow(0 2px 0 #05030c)}
${R} .kx-stamp[data-k=fc]{color:#ffd257;text-shadow:0 2px 0 #5b3503}${R} .kx-stamp[data-k=ng]{color:#ff8b9b;text-shadow:0 2px 0 #4a0713}
${R} [data-rhythm-result-song-name]{font-size:20px!important;line-height:1.2!important;${CARVE}}
${R} [data-rhythm-result-level-row]{margin-top:1px!important;font-size:12px!important}
${R} [data-rhythm-result-achievement]{color:#ffe09a!important}
/* 溝に金を流したゲージ */
${R} [data-rhythm-result-gauge]{margin-top:7px!important;padding:0!important}
${R} [data-rhythm-result-gauge]>div:first-child{height:10px!important;border-radius:5px;background:#0d081f!important;box-shadow:inset 0 2px 3px #000,0 1px 0 #ffffff2e}
${R} [data-rhythm-result-gauge-fill]{border-radius:5px;background:linear-gradient(#fff3c0,#e0ad45 45%,#a36f22)!important}
${R} [data-rhythm-result-gauge]>div:first-child>i:not([data-rhythm-result-gauge-fill]){height:10px!important;width:2px!important;background:#05030ccc!important}
${R} [data-rhythm-result-gauge]>div:last-child{margin-top:3px!important;height:13px!important;font-size:11px!important}
/* 点: 金の縁の石 + 磨いた面 */
${R} [data-rhythm-result-score-card]{position:static!important;margin-top:9px!important;padding:9px 14px 13px!important;${plate('#4d4188', 40, 20, GOLD, '#4a3110', { T: 5, w: 3, c: 11 })};color:var(--ink)!important}
${R} [data-rhythm-result-score-card] small{color:#cfc4f2!important;font-style:normal!important;letter-spacing:.06em!important;font-size:12px!important}
${R} [data-rhythm-result-score]{font-size:54px!important;letter-spacing:-.04em;line-height:1.02!important;color:#ffe09a!important;background:none!important;-webkit-text-fill-color:currentColor!important;filter:none!important;text-shadow:0 -2px 0 #5b3503,0 2px 1px #fff3,0 4px 6px #000b!important}
${R} [data-rhythm-new-record]{animation:none!important;opacity:1!important;order:-1;padding:4px 10px!important;border-radius:0!important;color:#fff!important;font-size:0!important;background:${stone('#b23a2a', 0, 0)}!important;box-shadow:none!important;text-shadow:0 -1px 1px #0009;clip-path:${cut(5)}}
${R} [data-rhythm-new-record]::after{content:"NEW RECORD";font-size:12px;line-height:12px}
${R} [data-rhythm-record-gain]{display:none!important}
${R} [data-rhythm-record-prev]{font-size:12px!important;color:#cfc4f2!important;letter-spacing:0!important}
${R} [data-rhythm-result-clear]{display:none!important}
${R} [data-rhythm-result-score-card]>div:first-child{position:static}${R} [data-rhythm-result-score-card]{position:relative!important}
${R} [data-rhythm-result-vs-best]{margin-top:2px!important}
${R} [data-rhythm-result-vs-best-gauge]{height:8px!important;border-radius:4px;background:#0d081f!important;box-shadow:inset 0 2px 3px #000,0 1px 0 #ffffff2e}
${R} [data-rhythm-result-vs-best-fill]{border-radius:4px;background:linear-gradient(#fff3c0,#e0ad45 45%,#a36f22)!important;box-shadow:none!important}
${R} [data-rhythm-result-vs-best-mark]{background:#fff!important;box-shadow:none!important}${R} [data-rhythm-result-vs-best-mark] small{font-size:10px!important;color:#fff!important;letter-spacing:0!important}
${R} [data-rhythm-best-diff]{font-size:13px!important;color:#9ff0c4!important}
/* 判定: 磨いた面 */
${R} [data-rhythm-result-summary-judgments]{margin-top:9px!important}
${R} [data-rhythm-result-ratio]{height:9px!important;margin:0 0 6px!important;border-radius:2px!important;box-shadow:0 0 0 1.5px #05030c}
${R} [data-rhythm-result-judgments]{gap:8px!important}
${R} [data-rhythm-result-judgment-table],${R} [data-rhythm-result-combo]{border:0!important;border-radius:0!important;background:linear-gradient(#0e0920,#1a1236)!important;box-shadow:inset 0 0 0 1px #5a4d92;clip-path:${cut(8)}}
${R} [data-rhythm-result-judgment-table]{padding:7px 14px!important;gap:0 8px!important;font-style:normal!important;font-size:14px!important;font-weight:900;line-height:21px}
${R} [data-rhythm-result-judgment-table] :is(dt,dd){border-bottom:1px solid #3a2f68;animation:none!important;filter:none!important;text-shadow:none!important}${R} [data-rhythm-result-judgment-table] :is(dt,dd):nth-last-child(-n+2){border:0}
${R} [data-rhythm-result-judgment-table] dd{font-family:inherit!important;font-variant-numeric:tabular-nums;font-size:15px}
${R} [data-rhythm-result-combo]{width:37%!important;padding:8px!important;justify-content:space-between!important}
${R} [data-rhythm-result-combo]>small:first-child{letter-spacing:.04em!important;font-size:11px!important;color:#ffe09a!important}
${R} [data-rhythm-max-combo]{font-size:42px!important;line-height:1!important;color:#ffe09a!important;letter-spacing:-.03em;text-shadow:0 -1.5px 0 #5b3503,0 3px 4px #000b}
${R} [data-rhythm-result-ticks]{font-size:11px!important}${R} [data-rhythm-result-ticks]>span:last-child{display:none!important}
${R} :is([data-rhythm-result-fast],[data-rhythm-result-slow]){border-radius:0!important;padding:3px 0!important;background:#ffffff12!important}
/* 経験値・ひとこと・ライブログ */
${R} [data-player-rank-gain]{margin:10px 0 8px!important;padding:10px 14px!important;border:0!important;border-radius:0!important;background:${stone('#3b3070', 90, 30)}!important;box-shadow:inset 0 0 0 1.5px #8d80c4!important;clip-path:${cut(8)}}
${R} [data-player-rank-gain] .mh-prxb>div:first-child>span:first-child{border-radius:0!important;background:#0f0a22!important;color:#ffe09a!important;font-size:11px!important;clip-path:${cut(4)}}${R} [data-player-rank-gain] .mh-prxb>div:first-child>span:first-child>span{display:none}
${R} [data-player-rank-gain-add]{font-size:20px!important;color:#fff!important;text-shadow:0 1px 2px #000!important}
${R} [data-player-rank-gain-parts]{margin:3px 0 0!important;gap:0 14px!important}${R} .mh-prxb-chip{padding:0!important;border:0!important;background:none!important;box-shadow:none!important;color:#cfc4f2!important;font-size:12px!important}${R} .mh-prxb-chip b{color:#ffe09a!important}
${R} .mh-prxb-track{margin-top:7px}${R} .mh-prxb-bar{height:10px!important;border:0!important;border-radius:5px!important;background:#0d081f!important;box-shadow:inset 0 2px 3px #000,0 1px 0 #ffffff2e!important}${R} .mh-prxb-fill{border-radius:5px!important;background:linear-gradient(#d9f6ff,#5fc3e8 45%,#2a6f9d)!important;box-shadow:none!important}${R} .mh-prxb-tip{display:none!important}
${R} [data-rhythm-result-partner-line]{max-width:none!important;border:0!important;border-radius:0!important;background:linear-gradient(#0e0920,#1a1236)!important;clip-path:${cut(8)}}
${R} [data-rhythm-live-log]{border:0!important;border-radius:0!important;background:linear-gradient(#0e0920,#1a1236)!important;clip-path:${cut(8)}}${R} [data-rhythm-live-log] b{color:#ffe09a!important}
/* 下のボタン */
${R} [data-rhythm-result-actions]{padding:9px 12px 10px!important;border-top:3px solid #e0ad45!important;background:${stone('#3b3070', 80, 60, '#ffffff1f,#0000 30%,#0007')}!important;box-shadow:0 -1px 0 #05030c,0 -8px 14px #0007}
${R} [data-rhythm-result-more]{display:none!important}
${R} [data-rhythm-result-actions] .grid{grid-template-columns:minmax(0,1.32fr) minmax(0,2fr)!important;gap:10px!important}${R} [data-rhythm-result-actions] .mhg-plate span{white-space:nowrap}
${R} [data-rhythm-result-actions] .mhg-plate{display:flex;align-items:center;justify-content:center;gap:8px;min-height:56px!important;color:#fff6dc!important;font-size:14px!important;${CARVE};${plate('#5b4fa0', 150, 40, GOLD, '#2a1c08', { T: 5, w: 3, c: 9 })};padding:0 6px!important}
${R} [data-rhythm-result-actions] .mhg-plate:not(.thin){color:#2f1b02!important;text-shadow:0 1px 0 #fff8;font-size:19px!important;${plate('#e8b850', 20, 70, ['#fff8dc', '#ffe08a', '#a86f1c', '#fff0b8'], '#6b430f', { T: 6, w: 3, c: 12, line: '#8a5510' })}}
${R} [data-rhythm-result-actions] .mhg-plate::before{content:""!important;position:static!important;display:block!important;flex:0 0 auto;width:17px!important;height:17px!important;inset:auto!important;border:0!important;border-radius:0;background:currentColor!important;box-shadow:none!important;opacity:.95!important;-webkit-mask:${M.back} center/contain no-repeat;mask:${M.back} center/contain no-repeat}
${R} [data-rhythm-result-actions] [data-rhythm-result-retry]::before{-webkit-mask-image:${M.again};mask-image:${M.again}}
@media (orientation:landscape){
${R} [data-rhythm-result-scroll]{padding:12px 14px 8px!important;display:grid!important;grid-template-columns:338px minmax(0,1fr)!important;grid-template-rows:auto auto auto!important;column-gap:14px!important;row-gap:8px;align-content:start}
${R} [data-rhythm-result-summary],${R} [data-rhythm-result-summary-main]{display:contents!important}
${R} [data-rhythm-result-song]{grid-column:1!important;grid-row:1/span 2!important;padding-top:168px!important}
${R} [data-rhythm-result-song]::before{top:142px;left:-14px;right:-4px}
${R} [data-rhythm-result-jacket]{width:156px!important;height:156px!important}
${R} [data-rhythm-result-rank]{left:92px;top:-3px;width:162px!important;height:162px!important;padding-left:60px;font-size:64px!important}
${R} .kx-mon{right:-14px;top:0;width:112px;height:158px}${R} .kx-mon img{max-height:128px}
${R} [data-rhythm-result-song-name]{font-size:18px!important}${R} [data-rhythm-result-gauge]{margin-top:5px!important}
${R} [data-rhythm-result-score-card]{grid-column:2!important;grid-row:1!important;margin:0!important;padding:8px 16px 12px!important}
${R} [data-rhythm-result-score]{font-size:46px!important;line-height:1!important}
${R} [data-rhythm-record-prev]{margin:2px 0 0!important}
${R} [data-rhythm-best-diff]{position:absolute;left:176px;bottom:27px;margin:0!important}
${R} [data-rhythm-result-vs-best]{margin-top:0!important}${R} [data-rhythm-result-vs-best-gauge]{margin-top:7px!important}
${R} [data-rhythm-result-vs-best-mark] small{display:none}
${R} .kx-stamp{right:22px;top:14px;width:70px;height:70px;font-size:15px}
${R} [data-rhythm-result-summary-judgments]{grid-column:2!important;grid-row:2/span 2!important;margin:0!important}
${R} [data-rhythm-result-ratio]{height:8px!important;margin-bottom:5px!important}
${R} [data-rhythm-result-judgment-table]{font-size:13px!important;line-height:18px;padding:3px 14px!important}${R} [data-rhythm-result-judgment-table] :is(dt,dd){padding:0!important}
${R} [data-rhythm-result-combo]{width:40%!important;padding:6px 10px!important}
${R} [data-rhythm-max-combo]{font-size:38px!important}
${R} [data-rhythm-result-scroll]>[data-player-rank-gain]{grid-column:1!important;grid-row:3!important;margin:-3px 0 0!important;padding:5px 12px 7px!important;align-self:start;min-height:0!important}
${R} [data-player-rank-gain-add]{font-size:15px!important}${R} [data-player-rank-gain] .mh-prxb>div:first-child{align-items:center;flex-wrap:nowrap!important}
${R} [data-player-rank-xp-left],${R} [data-player-rank-gain-parts]{display:none!important}
${R} .mh-prxb-track{margin-top:4px}
${R} [data-player-rank-gain-next]{display:none}
${R} [data-rhythm-result-scroll]>:is([data-rhythm-live-log],[data-rhythm-result-partner-line],.my-3:not([data-player-rank-gain])){grid-row:auto!important}
${R} [data-rhythm-result-actions]{padding:7px 14px 8px!important}
${R} [data-rhythm-result-actions] .mhg-plate{min-height:52px!important}
}
`;
exports.dress = function (o) {
  const q = (s, r = document) => [...r.querySelectorAll(s)], one = (s, r = document) => r.querySelector(s);
  const undo = window.__kxUndo = window.__kxUndo || [];
  // いま本番の着せ替えの CSS を外す(新しい見た目では配らない)
  q('style[data-rhythm-solo-picker-skin],style[data-rhythm-solo-result-skin]').forEach((s) => { const m = s.media; s.media = 'not all'; undo.push(() => { s.media = m; }); });
  if (o.page === 'result') {
    const main = one('[data-rhythm-result]'), song = one('[data-rhythm-result-song]'), art = one('[data-rhythm-result-hero-portrait] img'), card = one('[data-rhythm-result-score-card]'), rib = one('[data-rhythm-result-title-ribbon]');
    if (art && song) { const m = document.createElement('div'); m.className = 'kx kx-mon'; const i = document.createElement('img'); i.src = art.src; m.appendChild(i); song.appendChild(m); }
    if (rib) { main.setAttribute('data-new-fc', '1'); undo.push(() => main.removeAttribute('data-new-fc')); }
    if (card) { const ng = one('[data-rhythm-result-clear][data-cleared=false]'); const st = document.createElement('i'); st.className = 'kx kx-stamp'; st.setAttribute('data-k', ng ? 'ng' : rib ? 'fc' : 'ok'); st.innerText = ng ? 'FAILED' : rib ? rib.textContent.replace(' ', '\n') : 'CLEAR'; card.appendChild(st); }
    return;
  }
  const tier = (row) => { const t = one('[data-rhythm-song-row-achieve]', row); const id = t && t.getAttribute('data-rhythm-song-row-achieve'); return id === 'ALL_MARVELOUS' ? 'am' : id === 'ALL_EXCELLENT' ? 'ae' : id === 'FULL_COMBO' ? 'fc' : ''; };
  q('[data-rhythm-song-row]').forEach((row) => {
    const r = one('[data-rhythm-song-row-rank]', row), rank = r && r.getAttribute('data-rhythm-song-row-rank');
    const d = document.createElement('i'); d.className = 'kx kx-disc'; d.setAttribute('data-r', rank ? tier(row) || 'clear' : 'no');
    if (rank) { const b = document.createElement('b'); b.textContent = rank; const src = one('b', r); b.style.color = `color-mix(in srgb,${src ? getComputedStyle(src).color : '#fff'},#fff 24%)`; d.appendChild(b); }
    row.appendChild(d);
  });
  // 選んだ曲の円盤石
  const art = one('[data-rhythm-song-detail-art]'), rk = one('[data-rhythm-demo-rank] b');
  if (art) { const d = document.createElement('i'); d.className = 'kx kx-big'; const b = document.createElement('b'); if (rk && rk.textContent !== '—') { b.textContent = rk.textContent; b.style.color = getComputedStyle(rk).color; } d.appendChild(b); art.appendChild(d);
    const tier = art.getAttribute('data-rhythm-detail-achieve'), box = one('[data-rhythm-song-stats]>div');
    if (tier && box) { const f = document.createElement('i'); f.className = 'kx kx-fc'; f.textContent = { FULL_COMBO: 'FULL COMBO', ALL_EXCELLENT: 'ALL EXCELLENT', ALL_MARVELOUS: 'ALL MARVELOUS' }[tier] || ''; box.appendChild(f); } }
  const meta = one('[data-rhythm-song-meta]'); if (meta) { const l = document.createElement('i'); l.className = 'kx kx-listen'; l.textContent = '鑑賞'; const lv = one('[data-rhythm-demo-level]', meta); meta.insertBefore(l, lv); }
  const list = one('[data-rhythm-song-list]'), first = one('[data-rhythm-song-row="mf_ichika_mix"]');
  if (list && first) list.scrollTop += first.getBoundingClientRect().top - list.getBoundingClientRect().top - 4;
};
