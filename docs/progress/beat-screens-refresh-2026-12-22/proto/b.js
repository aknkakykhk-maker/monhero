// 案B ビートの舞台に寄せる: 演奏画面の「レーンの縁(水色と桃)」「判定線(金)」「刃の数字」と、一時停止・ダンジョンの金具の板で組む
const { gearPlateSvg, GEAR_PLATE_TONES: T, cut, uri } = require('./common');
const M = require('./marks');
const S = 'main[data-rhythm-demo-home]', R = '[data-rhythm-result]';
const gear = (tone, o = {}) => { const t = { ...T[tone], ...o }; return `border:0 solid transparent!important;border-width:0 0 5px!important;border-radius:0!important;border-image:${gearPlateSvg(t)} 20 20 23 20 fill/20px 20px 23px 20px stretch!important;background:none!important;box-shadow:none!important;transform:none!important`; };
const small = { kind: 'small' };
const EDGE = 'linear-gradient(90deg,#67e8f9,#a78bfa 50%,#f9a8d4)';
const NUM = 'font-style:italic;letter-spacing:-.045em;color:#fff!important;text-shadow:0 2px 0 #050417,2px 3px 0 rgba(103,232,249,.45)';
const DC = { EASY: '#8feac6', NORMAL: '#93dcff', HARD: '#f8d68b', EXPERT: '#ff9dba', MASTER: '#ddb4ff', HELL: '#ff8b9b' };
const slant = (l, r = l) => `polygon(${l}px 0,100% 0,calc(100% - ${r}px) 100%,0 100%)`;
const mark = (q, id) => `${q}::before{-webkit-mask-image:${M[id]};mask-image:${M[id]}}`;
const MARKBOX = 'content:""!important;position:static!important;display:block!important;flex:0 0 auto;width:18px!important;height:18px!important;inset:auto!important;border:0!important;border-radius:0;background:currentColor!important;box-shadow:none!important;opacity:1!important;-webkit-mask:center/contain no-repeat;mask:center/contain no-repeat';
const BG = `radial-gradient(60% 34% at 12% 0,#1f7f9a55,#0000 70%),radial-gradient(60% 34% at 90% 0,#a13f8a50,#0000 70%),linear-gradient(#120c34,#080518)`;

exports.css = (o) => (o.page === 'result' ? exports.result(o) : exports.songs(o));
exports.songs = () => `
${S}{background:${BG}!important;color:#f3f1ff}
/* 上の帯: 舞台の梁 */
${S}>header{gap:5px!important;background:linear-gradient(#2c2560 0 50%,#211b4b 50%)!important;border-bottom:0!important;box-shadow:0 2px 0 #0a0718,0 0 0 0 #000;position:relative}
${S}>header::after{content:"";position:absolute;left:0;right:0;bottom:-3px;height:3px;background:${EDGE}}
${S}>header h2{font-size:20px;font-style:italic;letter-spacing:-.01em;text-shadow:0 2px 0 #050417}
${S}>header [data-rhythm-beat-point-balance]{color:#ffe2a3!important}${S}>header [data-rhythm-beat-point-balance] span{color:#c9b8f5!important}
${S}>header :is([data-rhythm-play-mode-toggle],[data-rhythm-orientation-toggle],[data-rhythm-demo-options]){display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:4px!important;min-width:46px!important;height:47px;padding:0 4px!important;color:#fff!important;font-size:11px;${gear('normal', small)}}
${S}>header :is([data-rhythm-orientation-toggle],[data-rhythm-demo-options])::before{${MARKBOX};width:14px!important;height:14px!important}
${mark(`${S}>header [data-rhythm-orientation-toggle]`, 'turn')}${mark(`${S}>header [data-rhythm-demo-options]`, 'gear')}
${S}>header [data-rhythm-play-mode-toggle]>span:first-child{width:20px;height:7px;border-radius:0;background:#130c33!important;box-shadow:inset 0 0 0 1px #8f83d6!important;transform:skewX(-20deg)}
${S}>header [data-rhythm-play-mode-toggle][aria-pressed=true]{color:#fde047!important;border-image-source:${gearPlateSvg({ ...T.on })}!important;border-width:4px 0 1px!important}
${S}>header [data-rhythm-play-mode-toggle][aria-pressed=true]>span:first-child{background:#7df3ff!important;box-shadow:0 0 6px #67e8f9!important}
/* 知らせ */
${S} [data-rhythm-beat-point-campaign]{margin-top:3px;border:0!important;background:#0a0720!important;color:#efe6ff!important;padding:4px 12px!important}
${S} [data-rhythm-beat-point-campaign]>span:first-child{border-radius:0!important;padding:0 12px!important;background:#ffd970!important;color:#2b1704!important;font-style:italic;clip-path:${slant(6)}}
${S} [data-quick-run-start]{border:0!important;background:none!important;padding-block:0!important}
${S} [data-quick-run-start] summary{min-height:34px;color:#b9aede!important}
${S} [data-rhythm-song-notice]{padding-top:4px!important}
${S} [data-assistant-bubble]>:nth-child(2){background:#0e0a28!important;border-radius:3px!important}
${S} [data-rhythm-song-toolbar]{padding-top:6px!important;gap:7px!important}
${S} [data-rhythm-song-toolbar]>button{height:46px;min-height:46px!important;color:#fff!important;padding:0 13px!important;${gear('normal', small)}}
${S} [data-rhythm-song-toolbar]>button small{color:#cfc7ff!important}
${S} [data-rhythm-song-toolbar]>[data-rhythm-song-notice-toggle]{padding-inline:2px!important}
${S} [data-rhythm-song-notice-state]{width:7px;height:16px;border-radius:0!important;transform:skewX(-20deg);background:#7df3ff!important;box-shadow:0 0 6px #67e8f9!important}
${S} [data-rhythm-song-notice-state=off]{background:#130c33!important;box-shadow:inset 0 0 0 1px #8f83d6!important}
/* 一覧: 1曲 = 1枚の帯。ジャケットを左いっぱいに流し、斜めに切る */
${S} [data-rhythm-song-list]{padding:6px 0 10px!important}
${S} [data-rhythm-song-list] ul{display:flex;flex-direction:column;gap:3px}${S} [data-rhythm-song-list] ul>li{margin:0!important}
${S} :is([data-rhythm-song-row],[data-rhythm-song-row-loop]){position:relative;isolation:isolate;overflow:hidden;min-height:54px!important;height:54px;gap:10px!important;border:0!important;border-radius:0!important;padding:0 10px 0 0!important;background:linear-gradient(90deg,#241d52,#191440 55%,#120d2c)!important;box-shadow:none!important}
${S} :is([data-rhythm-song-row],[data-rhythm-song-row-loop]) [data-rhythm-song-art]{align-self:stretch;width:116px;aspect-ratio:auto!important;border:0;border-radius:0;clip-path:polygon(0 0,100% 0,calc(100% - 22px) 100%,0 100%)}
${S} :is([data-rhythm-song-row],[data-rhythm-song-row-loop]) [data-rhythm-song-art] img{object-position:50% 38%}
${S} [data-rhythm-song-row]::before{content:"";position:absolute;z-index:1;left:89px;top:0;width:30px;height:100%;background:linear-gradient(111.5deg,#0000 calc(50% - 2px),var(--rim,#5d5599) calc(50% - 2px) calc(50% + 1.500px),#0000 calc(50% + 1.500px))}
${S} [data-rhythm-song-row]:has([data-rhythm-song-row-rank]:not([data-rhythm-song-row-rank=""])){--rim:#b3a8f5}
${S} [data-rhythm-song-row]:has([data-rhythm-song-row-achieve=FULL_COMBO]){--rim:#ffd257}${S} [data-rhythm-song-row]:has([data-rhythm-song-row-achieve=ALL_EXCELLENT]){--rim:#7df3ff}
${S} [data-rhythm-song-row-title]{height:30px!important}
${S} :is([data-rhythm-song-row],[data-rhythm-song-row-loop])>span:nth-of-type(2){margin-right:58px}
${S} :is([data-rhythm-song-row],[data-rhythm-song-row-loop]) :is([data-rhythm-song-row-version-corner],[data-rhythm-song-row-corner-marks]){display:none!important}
${S} [data-rhythm-song-row-version-count]{display:block!important;border:0!important;border-radius:0!important;background:none!important;color:#a99fe0!important;padding:0!important}
${S} [data-rhythm-song-row-level-tone]{position:absolute!important;right:-56px;top:50%;height:34px;margin:-17px 0 0!important;padding:0!important;align-items:baseline!important;background:none!important;border-radius:0!important}
${S} [data-rhythm-song-row-level-tone] small{color:var(--d)!important;font-size:10px;font-style:italic;margin-right:1px}
${S} [data-rhythm-song-row-level-tone] b{color:var(--d)!important;font-size:29px!important;line-height:34px!important;font-style:italic;letter-spacing:-.05em;text-shadow:0 2px 0 #050417}
${Object.entries(DC).map(([k, d]) => `${S} [data-rhythm-song-row-level-tone=${k}]{--d:${d}}`).join('')}
${S} [data-rhythm-song-row-rank]{margin-left:0!important;color:#d9d3ff!important;font-size:12px!important;align-items:baseline}
${S} [data-rhythm-song-row-rank]>b{margin-right:3px;font-size:16px!important;font-style:italic;letter-spacing:-.05em}${S} [data-rhythm-song-row-rank] span{color:#d9d3ff!important}
${S} [data-rhythm-song-row-favorite]{margin-left:4px!important}
/* 選んでいる曲: レーンの縁(左が水色・右が桃)が灯る */
${S} [data-rhythm-song-row][aria-pressed=true]{height:74px;margin:2px 0;padding-right:16px!important;background:linear-gradient(#5a4cab 0 50%,#463a92 50%)!important}
${S} [data-rhythm-song-row][aria-pressed=true]::after{content:"";position:absolute;inset:0;z-index:2;pointer-events:none;background:${EDGE} 0 0/100% 3px no-repeat,${EDGE} 0 100%/100% 3px no-repeat,linear-gradient(#67e8f9,#67e8f9) 0 0/5px 100% no-repeat,linear-gradient(#f9a8d4,#f9a8d4) 100% 0/5px 100% no-repeat}
${S} [data-rhythm-song-row][aria-pressed=true] [data-rhythm-song-art]{width:150px;clip-path:polygon(0 0,100% 0,calc(100% - 31px) 100%,0 100%)}
${S} [data-rhythm-song-row][aria-pressed=true]::before{left:114px;width:41px;--rim:#fff}
${S} [data-rhythm-song-row][aria-pressed=true] [data-rhythm-song-row-title]{height:36px!important}${S} [data-rhythm-song-row][aria-pressed=true] [data-rhythm-song-row-title] b{font-size:15px!important}
${S} [data-rhythm-song-row][aria-pressed=true] [data-rhythm-song-row-level-tone]{height:44px;margin-top:-22px!important}${S} [data-rhythm-song-row][aria-pressed=true] [data-rhythm-song-row-level-tone] b{font-size:38px!important;line-height:44px!important}
${S} [data-rhythm-song-row][aria-pressed=true] [data-rhythm-song-row-version-count]{color:#d9d3ff!important}
/* 下: 大画面とレーン */
${S} [data-rhythm-song-detail]{position:relative;padding:12px 12px 8px!important;border:0!important;background:linear-gradient(90deg,#0a0720f2 34%,#0a0720c4 70%,#0a0720e8),var(--art) 50% 34%/cover!important;box-shadow:0 -5px 0 #2c2560,0 -8px 0 #0a0718}
${S} [data-rhythm-song-detail]::before{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:${EDGE}}
${S} [data-rhythm-detail-slim]{grid-template-columns:124px minmax(0,1fr)!important;grid-template-areas:'art title' 'art stats' 'art vers' 'diff diff' 'act act' 'foot foot'!important;grid-template-rows:auto 1fr auto auto auto auto;gap:0 13px!important}
${S} [data-rhythm-detail-slim] [data-rhythm-song-detail-art]{width:124px!important;height:124px}
${S} [data-rhythm-song-detail-art]>button{border:0;border-radius:0;box-shadow:0 0 0 2px #0a0718,0 0 0 4px #b3a8f5,0 0 0 5px #0a0718,-6px 0 18px 2px #67e8f94d,6px 0 18px 2px #f9a8d44d}
${S} [data-rhythm-song-detail-art]>button>i,${S} [data-rhythm-song-detail-art]>span{display:none!important}
${S} [data-rhythm-song-title]{display:-webkit-box!important;-webkit-box-orient:vertical;-webkit-line-clamp:2;max-height:none!important;height:auto!important;font-size:16px!important;line-height:1.14!important;white-space:normal!important;text-shadow:0 2px 0 #050417}${S} [data-rhythm-song-title] *{white-space:normal}
${S} [data-rhythm-song-favorite]{min-width:34px!important;min-height:34px!important;margin:-4px -2px 0 0;border:0!important;background:none!important;font-size:20px!important;color:#ff9db0!important;text-shadow:0 2px 0 #050417}
${S} [data-rhythm-song-meta]{color:#cfc7ff!important;margin-top:1px!important;line-height:15px!important;overflow:visible!important}${S} [data-rhythm-song-meta] span{color:#cfc7ff!important}
${S} .kx-listen{display:inline-flex;align-items:center;gap:3px;margin-left:8px;padding:0 9px 0 8px;height:17px;vertical-align:1px;font-size:10px;font-weight:900;font-style:normal;color:#062a2a;background:#7df3ff;clip-path:${slant(5)}}${S} .kx-listen::before{content:"";width:10px;height:10px;background:currentColor;-webkit-mask:${M.note} center/contain no-repeat;mask:${M.note} center/contain no-repeat}
${S} [data-rhythm-song-stats]{align-self:center;display:block!important;padding:0!important;border:0!important;background:none!important}
${S} [data-rhythm-song-stats]>div{display:flex!important;flex-wrap:wrap;align-items:center;gap:0 8px!important}
${S} [data-rhythm-song-stats]>div>small,${S} [data-rhythm-demo-rank]{display:none!important}
${S} [data-rhythm-song-stats] [data-rhythm-demo-best]{font-size:28px!important;line-height:1.06!important;padding-right:6px!important;margin-right:-4px;${NUM}}
${S} [data-rhythm-song-stats] [data-rhythm-demo-combo]{display:block!important;color:#cfc7ff!important;font-size:11px}
${S} .kx-rank{display:inline-flex;align-items:center;justify-content:center;order:-1;min-width:42px;height:27px;padding:0 9px;font-size:21px;font-weight:900;font-style:italic;letter-spacing:-.06em;color:#0a0820;clip-path:polygon(22% 0,100% 0,78% 100%,0 100%)}
${S} .kx-fc{padding:2px 9px;font-size:10px;line-height:14px;font-weight:900;font-style:italic;color:#2b1704;background:#ffd970;clip-path:${slant(5)}}
/* 版: 斜めの札 */
${S} [data-rhythm-detail-slim]>[style*="diff"]{display:contents!important}
${S} [data-rhythm-song-versions]{grid-area:vers;margin:2px 0 0!important;gap:0!important}
${S} [data-rhythm-song-versions]>button{min-height:30px!important;height:30px!important;margin-left:-5px;border:0!important;border-radius:0!important;padding:0 6px!important;color:#b9b0ea!important;background:#2b2358!important;box-shadow:none!important;clip-path:${slant(9)}}
${S} [data-rhythm-song-versions]>button:first-child{margin-left:0}
${S} [data-rhythm-song-versions]>button[aria-pressed=true]{color:#0a0820!important;background:linear-gradient(#fff6c9 0 50%,#fde047 50%)!important}
/* 難易度: 演奏画面の6本のレーン。選んだレーンが灯り、下に金の判定線 */
${S} [data-rhythm-difficulty-row]{grid-area:diff;position:relative;isolation:isolate;gap:0!important;margin:6px 0 0;height:57px;align-items:stretch;padding-bottom:6px}
${S} [data-rhythm-difficulty-row]>.kx-lane{position:absolute;z-index:-1;inset:0;width:100%;height:100%;overflow:visible}
${S} [data-rhythm-difficulty]{--d:#8feac6;height:auto!important;justify-content:flex-end!important;padding:0 0 5px!important;border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important;color:var(--d)!important}
${Object.entries(DC).map(([k, d]) => `${S} [data-rhythm-difficulty=${k}]{--d:${d}}`).join('')}
${S} [data-rhythm-difficulty]>b{font-size:23px!important;line-height:1!important;font-style:italic;letter-spacing:-.05em;color:var(--d)!important;text-shadow:0 2px 0 #050417!important}${S} [data-rhythm-difficulty]>span{color:var(--d)!important;font-size:10px;margin-top:3px;text-shadow:0 1px 0 #050417}
${S} [data-rhythm-difficulty][aria-pressed=true]>b{font-size:34px!important;color:#fff!important;text-shadow:0 2px 0 #050417,2px 3px 0 #0006!important}${S} [data-rhythm-difficulty][aria-pressed=true]>span{color:#fff!important}
${S} [data-rhythm-difficulty]:disabled>*{color:#6f6a94!important}${S} [data-rhythm-difficulty-best]{display:none!important}
/* 決める・ランダム・順位: 一時停止・ダンジョンと同じ金具の板 */
${S} [data-rhythm-song-act]{margin-top:7px;gap:8px!important;background:none!important}
${S} [data-rhythm-song-act] .mhg-plate{display:flex;align-items:center;justify-content:center;gap:10px;min-height:55px!important;color:#fff!important;text-shadow:0 1px 0 rgba(19,12,51,.9);${gear('normal')}}
${S} [data-rhythm-song-act] .mhg-plate.thin{flex-direction:column;gap:3px;font-size:11px!important}
${S} [data-rhythm-song-act] .mhg-plate:not(.thin){color:#2b1704!important;text-shadow:0 1px 0 rgba(255,243,194,.7);font-size:22px!important;${gear('main')}}
${S} [data-rhythm-song-act] .mhg-plate::before{${MARKBOX}}
${mark(`${S} [data-rhythm-song-act] [data-rhythm-demo-start]`, 'play')}${mark(`${S} [data-rhythm-song-act] [data-rhythm-song-random]`, 'dice')}${mark(`${S} [data-rhythm-song-act] [data-rhythm-demo-ranking]`, 'crown')}
${S} [data-rhythm-song-act] [data-rhythm-demo-ranking]{width:62px!important}
${S} [data-rhythm-song-footer]{display:none}
@media (orientation:landscape){
${S}>header [data-rhythm-header-play-modes]{display:flex!important;gap:5px}
${S}>header [data-quick-run-start-header]{max-width:210px!important}
${S} [data-rhythm-song-toolbar]{width:100px!important;padding:9px 0 8px 8px!important}
${S} [data-rhythm-song-toolbar]>button{height:52px;padding-inline:10px!important}
${S} [data-rhythm-song-toolbar]>[data-rhythm-song-notice-toggle]{height:47px}
${S} [data-rhythm-beat-band-landscape]{border:0!important;border-radius:0!important;padding:7px 8px!important;background:#0a0720!important;color:#efe6ff!important}
${S} [data-rhythm-beat-band-landscape]>span:first-child{border-radius:0!important;padding:0 10px!important;background:#ffd970!important;color:#2b1704!important;font-style:italic;clip-path:${slant(6)}}
${S} [data-rhythm-song-select]>div:first-child{border:0!important}
${S} [data-rhythm-song-list]{padding-left:8px!important}
${S} :is([data-rhythm-song-row],[data-rhythm-song-row-loop]) [data-rhythm-song-art]{width:92px;clip-path:polygon(0 0,100% 0,calc(100% - 22px) 100%,0 100%)}${S} [data-rhythm-song-row]::before{left:65px}
${S} [data-rhythm-song-list]{padding-right:8px!important}
${S} [data-rhythm-song-row][aria-pressed=true] [data-rhythm-song-art]{width:108px}${S} [data-rhythm-song-row][aria-pressed=true]::before{left:72px}${S} [data-rhythm-song-row][aria-pressed=true]{padding-right:10px!important;gap:6px!important}${S} [data-rhythm-song-row][aria-pressed=true] [data-rhythm-song-row-level-tone] small{display:none}${S} [data-rhythm-song-row][aria-pressed=true] [data-rhythm-song-row-version-count]{display:none!important}
${S} [data-rhythm-song-row][aria-pressed=true] [data-rhythm-song-row-title] b{font-size:14px!important}
${S} [data-rhythm-song-meta] :is([data-rhythm-demo-level],[data-rhythm-demo-ticks]){display:none!important}
${S} [data-rhythm-song-detail]{width:50.5%!important;max-width:620px!important;padding:14px 16px 8px 18px!important;overflow:hidden!important;background:linear-gradient(90deg,#0a0720f2 34%,#0a0720c4 70%,#0a0720e8),var(--art) 50% 34%/cover!important;box-shadow:-5px 0 0 #2c2560,-8px 0 0 #0a0718}
${S} [data-rhythm-song-detail]::before{right:auto;bottom:0;width:3px;height:auto;background:linear-gradient(#67e8f9,#a78bfa 50%,#f9a8d4)}
${S} [data-rhythm-song-detail-grid]{min-height:100%!important;gap:0 18px!important;grid-template-columns:168px minmax(0,1fr)!important;grid-template-areas:'art title' 'art stats' '. .' 'diff diff' 'act act'!important;grid-template-rows:auto auto minmax(0,1fr) auto auto!important}
${S} [data-rhythm-song-detail-art]{width:168px!important;height:168px;justify-self:start!important}${S} [data-rhythm-song-detail-art]>button{max-width:none!important;width:168px!important}
${S} [data-rhythm-song-title]{font-size:19px!important;flex-basis:0!important;order:1}${S} [data-rhythm-song-favorite]{order:2}
${S} [data-rhythm-song-versions]{order:3;flex:1 0 100%!important;margin:5px 0 0!important}${S} [data-rhythm-song-versions]>button{flex:1 1 0;max-width:none!important}
${S} [data-rhythm-song-meta]{margin-top:7px!important}
${S} [data-rhythm-song-stats]{align-self:start;margin-top:7px}
${S} [data-rhythm-song-stats] [data-rhythm-demo-best]{font-size:31px!important}
${S} .kx-rank{min-width:46px;height:30px;font-size:23px}
${S} [data-rhythm-song-notice-landscape]{display:none!important}
${S} [data-rhythm-song-act]{position:static!important}
${S} [data-rhythm-song-action-extra]{display:flex!important}
${S} [data-rhythm-difficulty-row]{height:60px}
}
`;
exports.result = () => `
${R}{background:${BG}!important;color:#f3f1ff}
${R}::before,${R} [data-rhythm-result-backdrop]{display:none!important}
${R} [data-rhythm-result-scroll]{padding:0 12px 10px!important}
${R} [data-rhythm-result-summary-main]{position:relative;display:block}
/* 舞台: 大画面にジャケット・手前に相棒・ランクは刃の大きな字 */
${R} [data-rhythm-result-song]{position:relative;display:block!important;margin:0 -12px;padding:214px 14px 0!important;border:0!important;border-radius:0!important;background:none!important}
${R} .kx-stage{position:absolute;left:0;right:0;top:0;height:214px;overflow:hidden;background:#0a0720}
${R} .kx-stage>.wall{position:absolute;inset:0 0 34px;background:linear-gradient(#0a072099,#0a0720b8),var(--art) 50% 40%/cover}
${R} .kx-stage>.truss{position:absolute;left:0;right:0;top:0;height:9px;background:linear-gradient(#5a4cab 0 50%,#332a70 50%);box-shadow:0 2px 0 #0a0718}
${R} .kx-stage>.truss::after{content:"";position:absolute;left:0;right:0;bottom:-3px;height:3px;background:${EDGE}}
${R} .kx-stage>.floor{position:absolute;left:0;right:0;bottom:0;height:38px;background:linear-gradient(#3b3280,#120c34)}
${R} .kx-stage>svg{position:absolute;left:0;bottom:0;width:100%;height:38px}
${R} .kx-stage>.beam{position:absolute;inset:9px 0 20px;background:linear-gradient(100deg,#0000 6%,#67e8f92e 12%,#0000 30%),linear-gradient(260deg,#0000 6%,#f9a8d42e 12%,#0000 30%)}
${R} [data-rhythm-result-jacket]{position:absolute;z-index:2;left:50%;top:22px;width:166px!important;height:166px!important;margin-left:-83px;border:0!important;border-radius:0!important;box-shadow:0 0 0 2px #0a0718,0 0 0 5px #b3a8f5,0 0 0 6.5px #0a0718,0 0 26px 6px #0a0720}
${R} .kx-mon{position:absolute;z-index:3;left:-14px;top:60px;width:138px;height:142px;display:flex;align-items:flex-end;justify-content:center}
${R} .kx-mon::before{content:"";position:absolute;left:12px;right:12px;bottom:-4px;height:14px;border-radius:50%;background:radial-gradient(closest-side,#05030cd0,#05030c00)}
${R} .kx-mon img{position:relative;width:100%;max-height:138px;object-fit:contain;object-position:50% 100%}
${R} [data-rhythm-result-rank]{position:absolute!important;z-index:3;right:8px;top:104px;width:auto!important;height:86px!important;padding:0 8px 0 0;border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important;animation:none!important;font-size:86px!important;line-height:86px;letter-spacing:-.1em;text-shadow:none!important;-webkit-text-stroke:9px #0a0720;paint-order:stroke fill;filter:drop-shadow(4px 5px 0 #67e8f980)}
${R} [data-rhythm-result-title-ribbon]{display:none!important}
${R} [data-rhythm-result-song]>div:not(.kx):not([data-rhythm-result-rank]){position:relative;padding-top:8px}
${R} [data-rhythm-result-song-name]{font-size:21px!important;line-height:1.15!important;font-style:italic;letter-spacing:-.01em;text-shadow:0 2px 0 #050417}
${R} [data-rhythm-result-level-row]{margin-top:2px!important;font-size:12px!important;align-items:center!important}
${R} [data-rhythm-difficulty-name]{padding:2px 10px;color:#0a0820!important;background:var(--dc,#f8d68b);font-style:italic;clip-path:${slant(6)}}
${R} [data-rhythm-result-achievement]{color:#ffe2a3!important}
/* ゲージは10コマの刃 */
${R} [data-rhythm-result-gauge]{margin-top:8px!important;padding:0 4px!important}
${R} [data-rhythm-result-gauge]>div:first-child{height:11px!important;border-radius:0!important;background:#0a0720!important;transform:skewX(-24deg);overflow:hidden}
${R} [data-rhythm-result-gauge-fill]{border-radius:0!important;background:repeating-linear-gradient(90deg,#0000 0 calc(5% - 2px),#0a0720 calc(5% - 2px) 5%),${EDGE}!important;background-size:100% 100%}
${R} [data-rhythm-result-gauge]>div:first-child>i:not([data-rhythm-result-gauge-fill]){height:11px!important;background:#fff!important;width:2px!important}
${R} [data-rhythm-result-gauge]>div:last-child{margin-top:3px!important;height:13px!important;font-size:11px!important;font-style:italic}
/* 点 */
${R} [data-rhythm-result-score-card]{position:relative!important;margin:6px -12px 0!important;padding:9px 16px 10px!important;border:0!important;border-radius:0!important;background:linear-gradient(90deg,#54479f,#33296f 62%,#1b1548)!important;box-shadow:none!important;color:#fff!important}
${R} [data-rhythm-result-score-card]::before,${R} [data-rhythm-result-score-card]::after{content:"";position:absolute;left:0;right:0;height:3px;background:${EDGE}}${R} [data-rhythm-result-score-card]::before{top:0}${R} [data-rhythm-result-score-card]::after{bottom:0}
${R} [data-rhythm-result-hero-portrait]{display:none!important}
${R} [data-rhythm-result-score-card] small{color:#d9d3ff!important;font-size:12px!important;letter-spacing:.04em!important}
${R} [data-rhythm-result-score]{font-size:64px!important;line-height:1!important;background:none!important;-webkit-text-fill-color:currentColor!important;filter:none!important;font-style:italic;letter-spacing:-.05em;color:#fff!important;text-shadow:0 3px 0 #050417,4px 5px 0 rgba(103,232,249,.5)!important}
${R} [data-rhythm-new-record]{animation:none!important;opacity:1!important;order:-1;padding:4px 14px!important;border-radius:0!important;font-size:0!important;font-style:italic;color:#2b1704!important;background:#ffd970!important;box-shadow:none!important;clip-path:${slant(7)}}
${R} [data-rhythm-new-record]::after{content:"NEW RECORD";font-size:13px;line-height:13px}
${R} [data-rhythm-record-gain],${R} [data-rhythm-result-clear]{display:none!important}
${R} [data-rhythm-record-prev]{letter-spacing:0!important;margin-top:4px!important;color:#d9d3ff!important}
${R} [data-rhythm-result-vs-best-gauge]{display:none!important}${R} [data-rhythm-result-vs-best]{position:absolute;right:16px;bottom:9px;margin:0!important}
${R} [data-rhythm-best-diff]{margin:0!important;font-size:13px!important;color:#7df3ff!important}
${R} .kx-stamp{position:absolute;right:14px;top:16px;height:38px;padding:0 20px;display:flex;align-items:center;font-size:19px;font-weight:900;font-style:italic;letter-spacing:-.01em;line-height:1;white-space:pre;color:#062a1e;background:#8ff0c0;clip-path:${slant(12)}}
${R} .kx-stamp[data-k=fc]{color:#2b1704;background:#ffd970;font-size:15px}${R} .kx-stamp[data-k=ng]{color:#fff;background:#a32431}
/* 判定: 数がそのまま刃の長さになる */
${R} [data-rhythm-result-summary-judgments]{margin-top:9px!important}${R} [data-rhythm-result-ratio]{display:none!important}
${R} [data-rhythm-result-judgments]{gap:10px!important}
${R} [data-rhythm-result-judgment-table]{padding:0!important;gap:3px 0!important;border:0!important;border-radius:0!important;background:none!important;font-style:italic!important;font-size:14px!important;font-weight:900;line-height:21px}
${R} [data-rhythm-result-judgment-table] :is(dt,dd){position:relative;height:21px;animation:none!important;filter:none!important;padding:0 10px!important;background-color:#0a0720;}
${R} [data-rhythm-result-judgment-table] :is(dt,dd){-webkit-text-fill-color:var(--jc)!important;color:var(--jc)!important;background:none!important;text-shadow:0 1px 0 #050417!important;z-index:1}
${R} [data-rhythm-result-judgment-table] dd{font-family:inherit!important;font-variant-numeric:tabular-nums;font-size:17px;letter-spacing:-.03em}
${R} [data-rhythm-result-judgment-table] [data-rhythm-judgment-row=JUST]{background:linear-gradient(90deg,#ff9db0,#ffe08a 28%,#b8f5a0 48%,#8be9ff 68%,#d3b4ff 86%,#ffb0e4)!important;-webkit-background-clip:text!important;background-clip:text!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important}
${R} .kx-bar[data-j=JUST]>i{background:linear-gradient(90deg,#ff9db0,#ffe08a 28%,#b8f5a0 48%,#8be9ff 68%,#d3b4ff 86%,#ffb0e4)}
${R} .kx-bar{position:absolute;z-index:0;left:0;height:21px;background:linear-gradient(90deg,#1c1650,#120d2c)}
${R} .kx-bar>i{position:absolute;left:0;top:0;bottom:0;background:var(--jc);opacity:.34;clip-path:polygon(0 0,100% 0,calc(100% - 9px) 100%,0 100%)}
${R} .kx-bar::before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--jc)}
${R} [data-rhythm-result-combo]{width:34%!important;justify-content:space-between!important;padding:0!important;border:0!important;border-radius:0!important;background:none!important}
${R} [data-rhythm-result-combo]>small:first-child{order:2;font-size:12px!important;font-style:italic;letter-spacing:.06em!important;color:#ffd970!important}
${R} [data-rhythm-max-combo]{order:1;font-size:52px!important;line-height:.95!important;font-style:italic;letter-spacing:-.05em;color:#ffd970!important;text-shadow:0 3px 0 #050417,3px 4px 0 #7a4a10}
${R} [data-rhythm-result-ticks]{order:3;font-size:11px!important}${R} [data-rhythm-result-ticks]>span:last-child{display:none!important}
${R} [data-rhythm-result-combo]>div:last-child{order:4;gap:4px!important}
${R} :is([data-rhythm-result-fast],[data-rhythm-result-slow]){border-radius:0!important;padding:4px 0!important;background:#1c1650!important}
/* 経験値 ほか */
${R} [data-player-rank-gain]{margin:10px 0 8px!important;padding:9px 14px 11px!important;border:0!important;border-radius:0!important;background:linear-gradient(#2c2560 0 50%,#241d52 50%)!important;box-shadow:inset 0 0 0 2px #6d62b5!important;clip-path:${cut(9)}}
${R} [data-player-rank-gain] .mh-prxb>div:first-child>span:first-child{border-radius:0!important;padding:2px 11px!important;background:#7df3ff!important;color:#062a2a!important;font-size:11px!important;font-style:italic;clip-path:${slant(6)}}${R} [data-player-rank-gain] .mh-prxb>div:first-child>span:first-child>span{display:none}
${R} [data-player-rank-gain-add]{font-size:20px!important;color:#fff!important;font-style:italic;text-shadow:0 2px 0 #050417!important}
${R} [data-player-rank-gain-parts]{margin:3px 0 0!important;gap:0 14px!important}${R} .mh-prxb-chip{padding:0!important;border:0!important;background:none!important;box-shadow:none!important;color:#cfc7ff!important;font-size:12px!important}${R} .mh-prxb-chip b{color:#ffe2a3!important}
${R} .mh-prxb-track{margin-top:7px}${R} .mh-prxb-bar{height:10px!important;border:0!important;border-radius:0!important;background:#0a0720!important;box-shadow:none!important;transform:skewX(-24deg);overflow:hidden}${R} .mh-prxb-fill{border-radius:0!important;background:repeating-linear-gradient(90deg,#0000 0 14px,#0a0720 14px 16px),${EDGE}!important;box-shadow:none!important}${R} .mh-prxb-tip{display:none!important}
${R} [data-rhythm-result-partner-line],${R} [data-rhythm-live-log]{max-width:none!important;border:0!important;border-radius:0!important;background:#0a0720!important;box-shadow:inset 0 0 0 1px #4a4088;clip-path:${cut(8)}}
/* 下のボタン */
${R} [data-rhythm-result-actions]{position:relative;padding:12px 12px 9px!important;border:0!important;background:linear-gradient(#211b4b,#120c34)!important;box-shadow:0 -3px 0 #0a0718}
${R} [data-rhythm-result-actions]::before{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:${EDGE}}
${R} [data-rhythm-result-more]{display:none!important}
${R} [data-rhythm-result-actions] .grid{grid-template-columns:minmax(0,1.32fr) minmax(0,2fr)!important;gap:10px!important}${R} [data-rhythm-result-actions] .mhg-plate span{white-space:nowrap}
${R} [data-rhythm-result-actions] .mhg-plate{display:flex;align-items:center;justify-content:center;gap:8px;min-height:56px!important;padding:0 6px!important;color:#fff!important;font-size:14px!important;text-shadow:0 1px 0 rgba(19,12,51,.9);${gear('normal')}}
${R} [data-rhythm-result-actions] .mhg-plate:not(.thin){color:#2b1704!important;text-shadow:0 1px 0 rgba(255,243,194,.7);font-size:19px!important;${gear('main')}}
${R} [data-rhythm-result-actions] .mhg-plate::before{${MARKBOX};width:17px!important;height:17px!important}
${mark(`${R} [data-rhythm-result-actions] .mhg-plate`, 'back')}${mark(`${R} [data-rhythm-result-actions] [data-rhythm-result-retry]`, 'again')}
@media (orientation:landscape){
${R} [data-rhythm-result-scroll]{padding:0 0 8px!important;display:grid!important;grid-template-columns:372px minmax(0,1fr)!important;grid-template-rows:auto auto auto!important;column-gap:0!important;row-gap:0;align-content:start}
${R} [data-rhythm-result-summary],${R} [data-rhythm-result-summary-main]{display:contents!important}
${R} [data-rhythm-result-song]{grid-column:1!important;grid-row:1/span 2!important;margin:0!important;padding:166px 16px 0 16px!important}
${R} .kx-stage{height:166px}${R} .kx-stage>.wall{inset:0 0 28px}${R} .kx-stage>.floor,${R} .kx-stage>svg{height:32px}
${R} [data-rhythm-result-jacket]{top:16px;width:132px!important;height:132px!important;margin-left:-66px}
${R} .kx-mon{left:-4px;top:34px;width:116px;height:122px}${R} .kx-mon img{max-height:118px}
${R} [data-rhythm-result-rank]{top:74px;height:76px!important;font-size:76px!important;line-height:76px}
${R} [data-rhythm-result-song]>div:not(.kx):not([data-rhythm-result-rank]){padding-top:7px}
${R} [data-rhythm-result-song-name]{font-size:19px!important}${R} [data-rhythm-result-gauge]{margin-top:6px!important}
${R} [data-rhythm-result-score-card]{grid-column:2!important;grid-row:1!important;margin:0!important;padding:9px 18px 10px 20px!important}
${R} [data-rhythm-result-score]{font-size:58px!important}
${R} [data-rhythm-result-summary-judgments]{grid-column:2!important;grid-row:2/span 2!important;margin:9px 16px 0 16px!important}
${R} [data-rhythm-result-judgment-table]{gap:2px 0!important;line-height:22px}${R} [data-rhythm-result-judgment-table] :is(dt,dd),${R} .kx-bar{height:22px}
${R} [data-rhythm-result-scroll]>[data-player-rank-gain]{grid-column:1!important;grid-row:3!important;margin:7px 16px 0!important;padding:6px 14px 9px!important;align-self:start;min-height:0!important}
${R} [data-player-rank-gain-add]{font-size:16px!important}${R} [data-player-rank-gain] .mh-prxb>div:first-child{align-items:center;flex-wrap:nowrap!important}
${R} [data-player-rank-xp-left],${R} [data-player-rank-gain-next],${R} [data-player-rank-gain-parts]{display:none!important}${R} .mh-prxb-track{margin-top:4px}
${R} [data-rhythm-result-scroll]>:is([data-rhythm-live-log],[data-rhythm-result-partner-line],.my-3:not([data-player-rank-gain])){grid-row:auto!important}
${R} [data-rhythm-result-actions]{padding:9px 16px 8px!important}
${R} [data-rhythm-result-actions] .mhg-plate{min-height:52px!important}
}
`;
exports.dress = function (o) {
  const q = (s, r = document) => [...r.querySelectorAll(s)], one = (s, r = document) => r.querySelector(s);
  const undo = window.__kxUndo = window.__kxUndo || [];
  q('style[data-rhythm-solo-picker-skin],style[data-rhythm-solo-result-skin]').forEach((s) => { const m = s.media; s.media = 'not all'; undo.push(() => { s.media = m; }); });
  const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = 'kx ' + cls; if (text != null) e.textContent = text; return e; };
  if (o.page === 'result') {
    const song = one('[data-rhythm-result-song]'), jac = one('[data-rhythm-result-jacket]'), art = one('[data-rhythm-result-hero-portrait] img'), card = one('[data-rhythm-result-score-card]'), rib = one('[data-rhythm-result-title-ribbon]');
    if (song) {
      const st = el('div', 'kx-stage'); if (jac) st.style.setProperty('--art', `url("${jac.currentSrc || jac.src}")`);
      st.innerHTML = '<div class="wall"></div><div class="beam"></div><div class="floor"></div><svg viewBox="0 0 390 38" preserveAspectRatio="none">' + Array.from({ length: 13 }, (_, i) => `<line x1="${75 + i * 20}" y1="0" x2="${-105 + i * 50}" y2="38" stroke="#cfc7ff" stroke-opacity=".28"/>`).join('') + '<line x1="0" y1="1" x2="390" y2="1" stroke="#ffd970" stroke-width="3"/></svg><div class="truss"></div>';
      song.insertBefore(st, song.firstChild);
      if (art) { const m = el('div', 'kx-mon'); const i = document.createElement('img'); i.src = art.src; m.appendChild(i); song.appendChild(m); }
      const dn = one('[data-rhythm-difficulty-name]', song); if (dn) dn.style.setProperty('--dc', { EASY: '#8feac6', NORMAL: '#93dcff', HARD: '#f8d68b', EXPERT: '#ff9dba', MASTER: '#ddb4ff', HELL: '#ff8b9b' }[dn.textContent] || '#f8d68b');
    }
    if (card) { const ng = one('[data-rhythm-result-clear][data-cleared=false]'); const st = el('i', 'kx-stamp', ng ? 'FAILED' : rib ? rib.textContent : 'CLEAR'); st.setAttribute('data-k', ng ? 'ng' : rib ? 'fc' : 'ok'); card.appendChild(st); }
    const JC = { JUST: '#fff0b0', MARVELOUS: '#ffd86b', EXCELLENT: '#f48cf0', GREAT: '#ff7d74', GOOD: '#c8f04a', BAD: '#8fbcff', MISS: '#9aa5c4' };
    const table = one('[data-rhythm-result-judgment-table]');
    if (table) { table.style.position = 'relative'; undo.push(() => { table.style.position = ''; });
      const dts = q('dt', table), dds = q('dd', table), max = Math.max(...dds.map((d) => Number(d.textContent) || 0), 1), tb = table.getBoundingClientRect();
      dts.forEach((dt, i) => { const id = dt.getAttribute('data-rhythm-judgment-row'), dd = dds[i], c = JC[id] || '#fff'; [dt, dd].forEach((x) => { x.style.setProperty('--jc', c); });
        const b = el('div', 'kx-bar'); b.setAttribute('data-j', id); b.style.setProperty('--jc', c); b.style.width = tb.width + 'px'; b.style.top = (dt.getBoundingClientRect().top - tb.top) + 'px'; const f = document.createElement('i'); f.style.width = Math.max(3, (Number(dd.textContent) || 0) / max * 100) + '%'; b.appendChild(f); table.appendChild(b); }); }
    return;
  }
  const side = one('[data-rhythm-song-detail]'), img = one('[data-rhythm-song-detail-art] img');
  if (side && img) { side.style.setProperty('--art', `url("${img.currentSrc || img.src}")`); undo.push(() => side.style.removeProperty('--art')); }
  const rk = one('[data-rhythm-demo-rank] b'), box = one('[data-rhythm-song-stats]>div'), art = one('[data-rhythm-song-detail-art]');
  if (rk && box && rk.textContent !== '—') { const r = el('i', 'kx-rank', rk.textContent); r.style.background = getComputedStyle(rk).color; box.appendChild(r); }
  const tier = art && art.getAttribute('data-rhythm-detail-achieve');
  if (tier && box) box.appendChild(el('i', 'kx-fc', { FULL_COMBO: 'FULL COMBO', ALL_EXCELLENT: 'ALL EXCELLENT', ALL_MARVELOUS: 'ALL MARVELOUS' }[tier] || ''));
  const meta = one('[data-rhythm-song-meta]'); if (meta) meta.insertBefore(el('i', 'kx-listen', '鑑賞'), one('[data-rhythm-demo-level]', meta));
  // 6本のレーン
  const row = one('[data-rhythm-difficulty-row]');
  if (row) {
    const bs = q('[data-rhythm-difficulty]', row), n = bs.length, W = 600, H = 100, floor = 90, inset = 34, tx = (i) => inset + i * (W - inset * 2) / n, bx = (i) => i * W / n;
    const on = bs.findIndex((b) => b.getAttribute('aria-pressed') === 'true');
    const col = bs.map((b) => getComputedStyle(b).getPropertyValue('--d').trim());
    const lane = (i, a, b, id) => `<polygon points="${tx(i)},0 ${tx(i + 1)},0 ${bx(i + 1)},${floor} ${bx(i)},${floor}" fill="url(#${id})"/>`;
    row.insertAdjacentHTML('afterbegin', `<svg class="kx kx-lane" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs>${col.map((c, i) => `<linearGradient id="kl${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity="${i === on ? '.12' : '0'}"/><stop offset="1" stop-color="${c}" stop-opacity="${i === on ? '.95' : '.2'}"/></linearGradient>`).join('')}<linearGradient id="kbase" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0e0a2a" stop-opacity=".55"/><stop offset="1" stop-color="#1b1548"/></linearGradient></defs><polygon points="${inset},0 ${W - inset},0 ${W},${floor} 0,${floor}" fill="url(#kbase)"/>${bs.map((b, i) => lane(i, 0, 0, 'kl' + i)).join('')}${Array.from({ length: n - 1 }, (_, i) => `<line x1="${tx(i + 1)}" y1="0" x2="${bx(i + 1)}" y2="${floor}" stroke="#cfc7ff" stroke-opacity=".32" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join('')}<line x1="${inset}" y1="0" x2="0" y2="${floor}" stroke="#67e8f9" stroke-width="3" vector-effect="non-scaling-stroke"/><line x1="${W - inset}" y1="0" x2="${W}" y2="${floor}" stroke="#f9a8d4" stroke-width="3" vector-effect="non-scaling-stroke"/><rect x="0" y="${floor}" width="${W}" height="6" fill="#ffd970"/><rect x="0" y="${floor + 6}" width="${W}" height="4" fill="#7a4a10"/>${on >= 0 ? `<rect x="${bx(on)}" y="${floor - 3}" width="${W / n}" height="10" fill="#fff"/>` : ''}</svg>`);
  }
  const list = one('[data-rhythm-song-list]'), first = one('[data-rhythm-song-row="mf_ichika_mix"]');
  if (list && first) list.scrollTop += first.getBoundingClientRect().top - list.getBoundingClientRect().top - 3;
};
