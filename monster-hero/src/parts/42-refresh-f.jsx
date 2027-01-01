// 全画面の一新 F組: モンヒロビート(演奏のほか)。2026-12-22 社長「Aがいいけどせっかくだし円盤石の模様にしたいね」
//   考え: 円盤石 = レコード(CD からモンスターを再生できたのが円盤石の始まり)。曲のジャケットの後ろから円盤石がのぞき、ランクを石に刻む。
//   達成(フルコンボ・ALL EXCELLENT・ALL MARVELOUS)は、縁と彫りの光の色で分かる。
//   絵は神殿の祭壇の絵から切り出した3枚(tools/image/beat-disc.js)。描き足し・描き直しはしていない。
// 決まりはどれも html[data-mh-refresh] の内側(公開の印は homeRefreshOn() の1つだけ)。ビートの画面を初めて開いた時に1回だけ head へ入れる。
// 触らない所: 演奏中の画面(リッタイくん)・一時停止とダンジョン(.mhgx・.mhdg・オチナイくん2)
const RFB_TIER = Object.freeze({ FULL_COMBO: 'fc', ALL_EXCELLENT: 'ae', ALL_MARVELOUS: 'am', fc: 'fc', ae: 'ae', am: 'am' });
const RFB_TIER_TEXT = Object.freeze({ fc: 'FULL COMBO', ae: 'ALL EXCELLENT', am: 'ALL MARVELOUS' });

// 円盤石。mini = 一覧の小さい円盤(1枚の絵を使い回す) / 大きい円盤 = 選んだ曲・結果
//   字は回る石の外に置く(石が回っても、字はいつもまっすぐ)
const RefreshBeatDisc = ({ mini = false, rank = '', color = '', tier = '', down = false, letter = true }) => {
  const t = down ? 'ng' : RFB_TIER[tier] || (rank ? 'ok' : 'no');
  const mark = rank && letter ? <b className={color}><u>{rank}</u></b> : null;
  if (mini) return <i aria-hidden={rank ? undefined : true} className={`rbt-mini ${rank ? color : ''}`} data-t={t} data-n={rank.length}>{rank}</i>;
  return <i aria-hidden="true" className="rbt-disc" data-t={t}><i className="rbt-base"/><i className="rbt-rim"/><i className="rbt-turn"><i className="rbt-face"/><i className="rbt-lit"/></i><i className="rbt-spun"/><i className="rbt-sheen"/>{mark}</i>;
};

const RFB_DIFF = Object.freeze({ EASY: ['#8feac6', '#2f8f66'], NORMAL: ['#93dcff', '#2f7fb4'], HARD: ['#f8d68b', '#b57a1e'], EXPERT: ['#ff9dba', '#c23a66'], MASTER: ['#ddb4ff', '#7d43bd'], HELL: ['#ff8b9b', '#a51e34'], SINGULARITY: ['#fff3d2', '#3a2870'] });
const refreshBeatSvg = (body) => `url("data:image/svg+xml,${encodeURIComponent(body)}")`;
// 角を落とした枠だけ(真ん中は抜く)。一時停止・ダンジョンの金具の板(41-game-buttons.jsx の gearPlateSvg)と同じ角の落とし方で、縁を金か鉄にする
const refreshBeatFrame = ({ rim, under, w = 3, c = 9, T = 5, line = '' }) => {
  const W = 60, h = W - T;
  const shape = (i, top) => { const r = W - i, t = top + i, m = top + h - i, k = c - i * 0.6; return `M${i + k} ${t}H${r - k}L${r} ${t + k}V${m - k}L${r - k} ${m}H${i + k}L${i} ${m - k}V${t + k}Z`; };
  return refreshBeatSvg(`<svg xmlns='http://www.w3.org/2000/svg' width='60' height='60' viewBox='0 0 60 60'><defs><linearGradient id='r' x1='0' y1='0' x2='.35' y2='1'><stop offset='0' stop-color='${rim[0]}'/><stop offset='.28' stop-color='${rim[1]}'/><stop offset='.55' stop-color='${rim[2]}'/><stop offset='.72' stop-color='${rim[3]}'/><stop offset='1' stop-color='${rim[2]}'/></linearGradient></defs>${T ? `<path fill-rule='evenodd' d='${shape(0, T)}${shape(w - 0.5, 0)}' fill='${under}'/>` : ''}<path fill-rule='evenodd' d='${shape(0, 0)}${shape(w, 0)}' fill='url(#r)'/><path d='${shape(w + 0.6, 0)}' fill='none' stroke='#05030c' stroke-opacity='.6' stroke-width='1.2'/>${line ? `<path d='${shape(w + 3.2, 0)}' fill='none' stroke='${line}' stroke-width='1'/>` : ''}</svg>`);
};
const RFB_MARKS = Object.freeze({
  play: "<path d='M6 3.5v17l14-8.500z'/>",
  again: "<path d='M12 4a8 8 0 1 0 8 8h-3a5 5 0 1 1-5-5v3l6-4.500L12 1z'/>",
  back: "<path d='M11 4L3 12l8 8v-5h10V9H11z'/>",
  random: "<path d='M3 6h4.500l3 4-1.800 2.400L6 9H3zM21 7.500L16.500 3v3H14L6 15H3v3h4.500l8-9h1v3zM21 16.500L16.500 12v3h-1l-2-2.300-1.900 2.300L14 18h2.500v3z'/>",
  crown: "<path d='M2 7l5 4 5-7 5 7 5-4-2 11H4zM4 20h16v2H4z'/>",
  note: "<path d='M9 4l11-2v13.500a3.500 3.500 0 1 1-2.500-3.300V7L11.500 8.200v9.300A3.500 3.500 0 1 1 9 14.200z'/>",
  gear: "<path d='M3 5h9v3H3zM16 5h5v3h-5zM12.500 3h3v7h-3zM3 16h4v3H3zM11 16h10v3H11zM7.500 14h3v7h-3z'/>",
  turn: "<path d='M2 8.500L8 3v3.500h13v4H8V14zM22 15.500L16 21v-3.500H3v-4h13V10z'/>",
  friend: "<circle cx='16.900' cy='8' r='3.200'/><path d='M13.700 12.300c1-.7 2-1 3.200-1 3 0 4.900 2.500 4.900 6.700v1.500h-6.600c0-3-.4-5.300-1.500-7.200z'/><circle cx='8.500' cy='6.800' r='4'/><path d='M1.700 19.500c0-4.600 2.600-7.500 6.800-7.500s6.800 2.900 6.800 7.500z'/>",
  lock: "<path fill-rule='evenodd' d='M6 10V8a6 6 0 0 1 12 0v2h1.500v11.500h-15V10zM9 10h6V8a3 3 0 0 0-6 0zM12 12.800a2 2 0 0 0-1 3.700V19h2v-2.500a2 2 0 0 0-1-3.700z'/>",
  gate: "<path fill-rule='evenodd' d='M2 22V11a10 10 0 0 1 20 0v11h-4.200V11a5.800 5.800 0 0 0-11.600 0v11z'/><path d='M7.500 9.600L9.300 7.500V22H7.500zM11.100 6.500h1.800V22h-1.800zM14.700 7.500l1.800 2.100V22h-1.800zM7 12.500h10v1.700H7zM7 17.300h10V19H7z'/>",
  cup: "<path fill-rule='evenodd' d='M6.500 2.500h11V5H22c0 4.700-1.800 7.300-5 7.900-.9 1.500-2 2.300-3.500 2.700V18H17v3.500H7V18h3.500v-2.400c-1.500-.4-2.600-1.200-3.500-2.700-3.200-.6-5-3.200-5-7.900h4.500zM4.300 7c.3 1.800 1 3 2.200 3.500V7zm15.400 0h-2.200v3.500c1.200-.5 1.900-1.700 2.200-3.500z'/>",
});
const RFB_H = 'html[data-mh-refresh]';
// 横向き(端末を横にした時と、縦横ボタンで回した時の両方)。選び方は「R 」で始める
const refreshBeatLand = (css, cond = '') => `@media(orientation:landscape)${cond}{${css.replace(/\bR /g, `${RFB_H} `)}}\n${css.replace(/\bR /g, `${RFB_H} [data-mh-view-rotation="true"] `)}`;
const rfbCut = (c) => `polygon(${c}px 0,calc(100% - ${c}px) 0,100% ${c}px,100% calc(100% - ${c}px),calc(100% - ${c}px) 100%,${c}px 100%,0 calc(100% - ${c}px),0 ${c}px)`;
// 石の模様の場所。広い面では、この絵とグラデーションを同じ background に並べない(Chrome では、見た目を計算し直すたびに塗り直しになる・2026-12-22 に測って分かった)
const RFB_ST = "url('images/home-refresh/ui/stone.webp')";
const rfbStone = (color, x = 0, y = 0, shade = '#ffffff30,#fff0 26%,#0000 58%,#00000070') => `linear-gradient(180deg,${shade}),${RFB_ST} ${x}px ${y}px/240px,linear-gradient(${color},${color})`;
// 石の板。kind は枠の種類(gold = 金の縁 / iron = 鉄の縁 / main = 主のボタン / sel = 選んでいる札)
const RFB_PLATES = { gold: [5, 9], iron: [3, 7], main: [6, 12], sel: [5, 10], key: [4, 8] };
const rfbPlate = (color, x, y, kind = 'gold') => { const [T, c] = RFB_PLATES[kind]; return `border-style:solid!important;border-color:transparent!important;border-width:0 0 ${T}px!important;border-radius:0!important;background:${rfbStone(color, x, y)}!important;border-image:var(--rbt-${kind}) 20 20 23 20/20px 20px 23px 20px stretch!important;clip-path:${rfbCut(c)};box-shadow:none!important;transform:none!important`; };
const RFB_CARVE = 'text-shadow:0 -1px 1px #000c,0 1px 0 #ffffff3d';
const RFB_INSET = 'linear-gradient(#0e0920,#1a1236)';
// ランクが刻まれる時に飛ぶ、石のかけら(1つの点の影だけで描く)
const RFB_CHIPS = [[-46, -40, 1], [-22, -58, 0], [8, -62, 1.5], [40, -50, 0], [62, -24, 1], [66, 10, 0], [54, 40, 1.5], [24, 56, 0], [-10, 60, 1], [-40, 44, 0], [-60, 14, 1], [-58, -14, 0]].map(([x, y, z], i) => `${x}px ${y}px 0 ${z}px ${i % 3 ? '#c98f5c' : '#ffe2a0'}`).join(',');
const RFB_RAINBOW = 'conic-gradient(#ff8fa0,#ffe08a,#a0f5b0,#8ad2ff,#d0a8ff,#ff8fa0)';
const rfbMark = (id, size = 18) => `content:""!important;position:static!important;display:block!important;flex:0 0 auto;width:${size}px!important;height:${size}px!important;inset:auto!important;border:0!important;border-radius:0!important;background:currentColor!important;box-shadow:none!important;opacity:.95!important;-webkit-mask:var(--rfm-${id}) center/contain no-repeat;mask:var(--rfm-${id}) center/contain no-repeat`;

// 円盤石そのもの(どの画面でも同じ)
// 決まりの相手は、必ず印(class・属性)で名指しする。`:is(A,B)`・`> *`・`> span` で終わる決まりは、画面の全部の部品に当てて確かめられるので、
// 曲を1回選ぶたびの計算が重くなる(2026-12-22 に測って分かった)。並びは rfbOf(前, [A,B], 後) でばらす
const rfbOf = (before, list, after = '') => list.map((x) => `${before}${x}${after}`).join(',');
const RFB_CAMPAIGN = ['[data-rhythm-beat-point-campaign]', '[data-rhythm-beat-point-active]'], RFB_PICKS = ['[data-rhythm-genre-option]', '[data-rhythm-sort-option]', '[data-rhythm-sort-desc]'];
const RFB_NEWS = ['[data-rhythm-result-quick-run]', '[data-rhythm-result-quick-run-failed]', '[data-rhythm-result-luck]', '[data-rhythm-result-beat-points]', '[data-rhythm-result-unlock]', '[data-rhythm-result-partner-line]', '[data-rhythm-live-log]'];
const refreshBeatDiscCss = () => `
/* 一覧の円盤は、影まで描いた1枚の絵(行ごとに影やぼかしを描かない)。ジャケットに隠れる左の36%は絵に入れていない。置き方は tools/image/beat-disc.js の PL・PT・CW・CH と対 */
${RFB_H} .rbt-mini{position:absolute;z-index:0;left:36px;top:50%;width:50px;height:50px;margin-top:-26px;box-sizing:border-box;padding-left:21px;font-size:17px;line-height:50px;text-align:center;font-weight:900;font-style:normal;letter-spacing:-.07em;-webkit-text-stroke:3px #140a1f;paint-order:stroke fill;-webkit-text-fill-color:color-mix(in srgb,currentColor 80%,#fff)}
/* 字の箱(padding-left から右)は、ジャケットの右のふちから円盤の右のふちまで = 見えている所のまん中。ジャケットか円盤の大きさ・位置を変えたら、padding-left も合わせる。2字のランク(SS・MF)は一段小さく */
${RFB_H} .rbt-mini[data-n="2"]{font-size:15px}
${RFB_H} .rbt-mini::before{content:"";position:absolute;z-index:-1;left:36%;top:-2%;width:74%;height:116%;background:url('images/home-refresh/ui/disc-mini.webp') 0 0/500% 100% no-repeat}
${RFB_H} .rbt-mini[data-t=ok]::before{background-position:25% 0}${RFB_H} .rbt-mini[data-t=fc]::before{background-position:50% 0}${RFB_H} .rbt-mini[data-t=ae]::before{background-position:75% 0}${RFB_H} .rbt-mini[data-t=am]::before{background-position:100% 0}
${RFB_H} .rbt-disc>b{position:absolute;display:block;text-align:center;font-weight:900;font-style:normal;letter-spacing:-.07em;line-height:1}
${RFB_H} .rbt-disc>b>u{text-decoration:none;color:color-mix(in srgb,currentColor 80%,#fff)}
${RFB_H} .rbt-disc{position:absolute;display:block;width:var(--w,126px);height:var(--w,126px);border-radius:50%;box-shadow:0 0 0 1.5px #05030c,4px 6px 10px #000a;font-style:normal}
${rfbOf(`${RFB_H} `, ['.rbt-base', '.rbt-rim', '.rbt-turn', '.rbt-face', '.rbt-lit', '.rbt-spun', '.rbt-sheen'])}{position:absolute;inset:0;display:block;border-radius:50%}
/* 回すのは内側の彫りの面だけ。縁は下に敷いて動かさない(光の当たり方が変わらない)。割合は tools/image/beat-disc.js の「面」 */
${RFB_H} .rbt-base{background:url('images/home-refresh/ui/disc-face.webp') 50% 50%/100% 100%}
${rfbOf(`${RFB_H} .rbt-disc>`, ['.rbt-turn', '.rbt-spun', '.rbt-sheen'])}{inset:auto;left:7.37%;top:6.5%;width:83.82%;height:83.82%}
${RFB_H} .rbt-face{background:url('images/home-refresh/ui/disc-face.webp') 45.52% 40.17%/119.31% 119.31%}
${RFB_H} .rbt-turn::before{content:"";position:absolute;z-index:1;inset:0;border-radius:50%;opacity:0;background:#140a1f6b}
${RFB_H} .rbt-lit{z-index:2;opacity:0;background:var(--lit,#ffd65c);-webkit-mask:url('images/home-refresh/ui/disc-carve.webp') 45.52% 40.17%/119.31% 119.31%;mask:url('images/home-refresh/ui/disc-carve.webp') 45.52% 40.17%/119.31% 119.31%}
/* 字の下だけ暗くして、彫りを沈める。達成がある時は面も少し沈め、彫りの光を立てる */
${RFB_H} .rbt-disc::before{content:"";position:absolute;z-index:1;inset:0;border-radius:50%;background:radial-gradient(circle at var(--lx,76%) var(--ly,50%),#10091ca8 0,#10091c80 14%,#10091c00 27%)}
${RFB_H} .rbt-disc[data-t=no]::before{content:none}
${rfbOf(`${RFB_H} .rbt-disc:is([data-t=no],[data-t=ng]) `, ['.rbt-base', '.rbt-face'])}{filter:grayscale(.75) brightness(.62)}
${rfbOf(`${RFB_H} .rbt-disc:is([data-t=fc],[data-t=ae],[data-t=am]) `, ['.rbt-lit', '.rbt-rim', '.rbt-turn::before'])}{opacity:1}
${RFB_H} .rbt-rim{opacity:0;box-shadow:0 0 0 2.5px var(--rc),0 0 0 4px #05030c,0 0 12px 3px var(--rg)}
${RFB_H} .rbt-disc[data-t=fc]{--lit:#ffd65c;--rc:#ffd65c;--rg:#ffb52e80}
${RFB_H} .rbt-disc[data-t=ae]{--lit:#a8ecff;--rc:#a8ecff;--rg:#5cc0ff80}
${RFB_H} .rbt-disc[data-t=am]{--rc:#ffd0ee;--rg:#ff9ad880}${RFB_H} .rbt-disc[data-t=am] .rbt-lit{background:${RFB_RAINBOW}}
${RFB_H} .rbt-disc>b{z-index:3;left:calc(var(--lx,76%) - 50%);width:100%;top:var(--ly,50%);height:1em;margin-top:-.5em;font-size:var(--lf,34px);font-style:italic;-webkit-text-stroke:.17em #140a1f;paint-order:stroke fill;text-shadow:0 .05em 0 #0009}
/* 回っている間だけ見える物: 流れた石の色(絵の、中心からの距離ごとの平均)と、CD のような虹の照り(照りは回らず、同じ向きに留まってふるえる) */
${RFB_H} .rbt-spun{opacity:0;z-index:1;background:radial-gradient(closest-side,#ba855c 0,#a6774f 8%,#976c46 16%,#8a613e 26%,#996e48 36%,#825c3b 55%,#a3764a 71%,#95693f 84%,#9b734a 88%,#4f3117 92%,#bf9060 96%,#845b33)}
${RFB_H} .rbt-sheen{opacity:0;z-index:2;background:conic-gradient(#fff0 5deg,#ff9ac433 13deg,#ffc2a06b 21deg,#fff3c58c 30deg,#ffffff8f 36deg,#9adcff7a 45deg,#a9b4ff57 54deg,#e2a8ff26 61deg,#fff0 67deg 95deg,#ffeeaa45 104deg,#b4f5cf4d 110deg,#9adcff45 116deg,#fff0 126deg 185deg,#ff9ac433 194deg,#ffc2a061 202deg,#fff3c580 211deg,#ffffff80 217deg,#9adcff70 226deg,#a9b4ff4d 235deg,#e2a8ff21 242deg,#fff0 248deg 275deg,#ffeeaa3d 284deg,#b4f5cf45 291deg,#9adcff3d 298deg,#fff0 306deg);-webkit-mask:radial-gradient(closest-side,#0000 11%,#000 13% 96%,#0000);mask:radial-gradient(closest-side,#0000 11%,#000 13% 96%,#0000)}
@keyframes rfbTurn{from{transform:rotate(0)}to{transform:rotate(360deg)}}
/* 試聴の間、選んだ曲の円盤だけゆっくり回す(印は refreshBeatListen が付ける)。止まったら、その向きのまま止まる。
   速さは16秒で1周。描き直しは1秒15回(steps(240))。linear だと、小さな円盤1つのために画面を毎秒60回塗り直し続ける(2026-12-24 r1223-286 社長の選択) */
${RFB_H} [data-rbt-listen] .rbt-disc .rbt-turn{animation:rfbTurn 16s steps(240) infinite paused;will-change:transform}${RFB_H} [data-rbt-listen="1"] .rbt-disc .rbt-turn{animation-play-state:running}
@media(prefers-reduced-motion:reduce){${RFB_H} .rbt-disc .rbt-turn{animation:none!important}}
`;

const refreshBeatSongsCss = () => { const S = `${RFB_H} main[data-rbt-songs]`, Z = `${RFB_H}[data-mh-refresh] main[data-rbt-songs]`; return `
${S}{--j:120px;--p:calc(var(--j)*.5);background:${RFB_ST} 0 0/240px,#2a2152!important;color:#f6f0ff}
/* 陰は、石を敷いた main ではなく中の欄に塗る(絵とグラデーションを分けるため) */
${S} [data-quick-run-start-portrait]{background:#1a1436a0}${S} [data-rhythm-song-select]{background:radial-gradient(120% 40% at 50% 0,#6a55b566,#0000 72%),linear-gradient(#1a1436b0,#0d0a1fdc)}
/* 上の帯。切り欠きの余白は body がもう取っているので、内側では取らない(縦の iPhone で上に47px・下に34pxの空きが二重に出ていた) */
${S}>header{padding-top:4px!important;gap:5px!important;background:${rfbStone('#352a63', 40, 10, '#ffffff14,#0000 40%,#0006')}!important;border-bottom:3px solid #e0ad45!important;box-shadow:0 1px 0 #6b430f,0 4px 8px #0008}
${S}>header h2{font-size:19px;letter-spacing:.04em;${RFB_CARVE}}
${S}>header [data-rhythm-beat-point-balance]{color:#ffd98a!important}${S}>header [data-rhythm-beat-point-balance] span{color:#d8c48f!important}
${S}>header [data-rhythm-play-mode-toggle],${S}>header [data-rhythm-orientation-toggle],${S}>header [data-rhythm-demo-options]{display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:2px!important;min-width:46px!important;height:45px;min-height:45px!important;padding:0 4px!important;color:#efe8ff!important;font-size:11px;${rfbPlate('#54479a', 120, 30, 'iron')}}
${S}>header :is([data-rhythm-play-mode-toggle],[data-rhythm-demo-options],[data-rhythm-orientation-toggle])>span:last-child{font-size:11px;${RFB_CARVE}}
${S}>header [data-rhythm-orientation-toggle]::before{${rfbMark('turn', 14)}}${S}>header [data-rhythm-demo-options]::before{${rfbMark('gear', 14)}}
${S}>header [data-rhythm-play-mode-toggle]>span:first-child,${S} [data-rhythm-song-notice-state]{width:12px;height:12px;border-radius:50%;background:#160f2e!important;box-shadow:inset 0 1px 3px #000,0 0 0 1.5px #05030c,0 1px 0 1.5px #ffffff40!important}
${S}>header [data-rhythm-play-mode-toggle][aria-pressed=true]>span:first-child,${S} [data-rhythm-song-notice-state=on]{background:radial-gradient(circle at 35% 30%,#fff,#ffd257 45%,#c97d12)!important}
${S}>header [data-rhythm-play-mode-toggle][aria-pressed=true]{color:#ffe9a0!important}
/* 知らせの帯 */
${rfbOf(`${S} `, RFB_CAMPAIGN)}{border:0!important;background:${RFB_INSET}!important;color:#efe0b4!important;padding:3px 12px!important}
${rfbOf(`${S} `, [...RFB_CAMPAIGN, '[data-rhythm-beat-band-landscape]'], '>span:first-child')}{border-radius:3px!important;background:#e2b048!important;color:#2f1b02!important}
${S} [data-quick-run-start]{border:0!important;background:none!important;padding-block:0!important}${S} [data-quick-run-start] summary{min-height:34px;color:#b9aede!important}
${S} [data-rhythm-song-notice]{padding-top:4px!important}${S} [data-assistant-bubble]>div:nth-child(2),${S} [data-assistant-bubble]>button:nth-child(2){background:#140d2bdd!important;border-radius:8px!important}
/* 絞り込み */
${S} [data-rhythm-song-toolbar]{padding-top:6px!important;gap:7px!important}
${S} [data-rhythm-song-toolbar]>button{height:44px;min-height:44px!important;padding-inline:12px!important;color:#efe8ff!important;${rfbPlate('#463a80', 60, 20, 'iron')}}
${S} [data-rhythm-song-toolbar]>button small{color:#c3b8ea!important}${S} [data-rhythm-song-toolbar]>[data-rhythm-song-notice-toggle]{padding-inline:2px!important}
${S} [data-rhythm-song-notice-badge]{right:2px;top:2px}
/* 一覧: 石の壁に刻んだ棚。選んでいる曲だけが、石の板として浮き出る */
${S} [data-rhythm-song-list]{padding:4px 8px 10px!important}
${S} [data-rhythm-song-block]{display:flex;flex-direction:column}${S} [data-rhythm-song-block]>li{margin:0!important}
${S} .rbt-row{position:relative;isolation:isolate;min-height:58px!important;gap:42px!important;padding:4px 10px 4px 8px!important;border:solid!important;border-width:0 0 1px!important;border-color:#352b66!important;border-radius:0!important;background:none!important;box-shadow:none!important}
${S} .rbt-j{z-index:1;width:49px;border:1px solid #05030c;border-radius:0;box-shadow:none}
${S} .rbt-t{height:auto!important;min-height:30px!important;overflow:visible!important}${S} .rbt-t>b{margin-block:-2.5px}${S} .rbt-c{display:none!important}
${S} .rbt-r{color:#d9d0f6!important;font-size:12px!important}${S} .rbt-s{color:#d9d0f6!important}
${S} .rbt-k{border:1px solid #8b6a2b!important;border-radius:0!important;background:#241a33!important;color:#ffe09a!important}
${S} .rbt-v{display:block!important;padding:0!important;border:0!important;background:none!important;color:#b9aede!important}
@container(max-width:130px){${S} .rbt-t{height:30px!important;overflow:hidden!important}${S} .rbt-t b{font-size:10.5px!important;line-height:1.25!important;letter-spacing:-.03em}${S} .rbt-t b>span:last-child{font-size:10px;letter-spacing:-.05em}${S} .rbt-r{font-size:10.5px!important;letter-spacing:-.06em}${S} b.rbt-l{font-size:13px}${S} [data-rhythm-song-row-level-tone]{padding-inline:3px!important;margin-right:-2px!important}${S} small.text-rose-300{margin-right:-5px}}
@media(max-width:359px){${S} [data-rhythm-beat-point-campaign]{gap:6px!important;padding-inline:9px!important;letter-spacing:-.055em}}
@container(max-width:112px){${S} .rbt-row[aria-pressed=true] [data-rhythm-song-row-level-tone]>small,${S} .rbt-row[aria-pressed=true] small.text-rose-300{display:none!important}}
@container(max-width:150px){${S} .rbt-v{display:none!important}${S} [data-rhythm-song-row-level-tone]{margin-right:0!important;padding-inline:4px!important}}
${S} [data-rhythm-song-row-level-tone]{padding:2px 6px!important;border-radius:0!important;background:#0d081f!important;box-shadow:inset 0 0 0 1px var(--d,#ff9dba)}
${S} .rbt-l{color:var(--d)!important}${S} b.rbt-l{font-size:15px}
${Object.entries(RFB_DIFF).map(([k, [d, b]]) => `${S} [data-rhythm-song-row-level-tone=${k}]{--d:${d}}${S} [data-rhythm-difficulty=${k}]{--d:${d};--db:${b}}`).join('')}
/* 幅の狭い一覧(切り欠きのある横の iPhone もここ)。円盤だけを左へ寄せると字がジャケットに隠れるので、ジャケットも小さくする(2026-12-26 r1226-101) */
@container(max-width:262px){${S} .rbt-j{width:46px;margin-right:-11px}${S} .rbt-row>.rbt-mini{left:35px;width:46px;height:46px;margin-top:-23px;padding-left:19px;line-height:46px}${S} .rbt-row>.rbt-mini[data-n="2"]{font-size:14px}${S} .rbt-row[aria-pressed=true]>.rbt-j{margin-right:-12px}}
${S} .rbt-row[aria-pressed=true]{min-height:76px!important;margin:3px 0 4px;gap:52px!important;padding:8px 14px 12px 12px!important;${rfbPlate('#7a6cb8', 20, 50, 'sel')}}
${S} .rbt-row[aria-pressed=true]>.rbt-j{width:57px}
${S} .rbt-row[aria-pressed=true] .rbt-mini{left:45px;top:calc(50% - 2px);width:62px;height:62px;margin-top:-31px;padding-left:24px;font-size:21px;line-height:62px}${S} .rbt-row[aria-pressed=true] .rbt-mini[data-n="2"]{font-size:19px}
${S} .rbt-row[aria-pressed=true] .rbt-t b{color:#fff6d8!important;text-shadow:0 0 8px #ffb52e88,0 -1px 1px #000,0 1px 2px #000}${S} .rbt-row[aria-pressed=true] .rbt-v{color:#e4dcff!important}
/* 下の台: 選んだ曲 */
${S} [data-rhythm-song-detail]{padding:10px 12px 9px!important;border:0!important;border-top:3px solid #e0ad45!important;background:${rfbStone('#3b3070', 80, 60, '#ffffff1f,#0000 30%,#0007')}!important;box-shadow:0 -1px 0 #05030c,0 -8px 14px #0007}
${S} [data-rhythm-song-detail-grid]{grid-template-columns:var(--j) var(--p) minmax(0,1fr)!important;grid-template-areas:'art . title' 'art . stats' 'art . vers' 'diff diff diff' 'hint hint hint' 'act act act' 'foot foot foot'!important;grid-template-rows:auto 1fr auto auto auto auto auto!important;gap:0!important}
${S} [data-rhythm-song-detail-art]{width:var(--j)!important;height:var(--j);justify-self:start!important}
${S} [data-rhythm-song-detail-art]>[data-rhythm-song-art-zoom]{position:relative;z-index:2;width:var(--j);max-width:none!important;border:0;border-radius:3px;box-shadow:0 0 0 2px #05030c,3px 4px 8px #000b}
${S} [data-rhythm-song-art-zoom]>i:not([data-rhythm-song-new]),${S} [data-rhythm-song-detail-art]>span{display:none!important}
${S} [data-rhythm-song-detail-art]>.rbt-disc{--w:calc(var(--j)*1.05);--lx:76%;--lf:calc(var(--j)*.27);z-index:1;left:calc(var(--j)*.45);top:calc(var(--j)*-.025)}
${S} [data-rhythm-song-detail-grid]>[data-rhythm-song-detail-title]{position:relative;padding-left:9px}
${S} [data-rhythm-song-title]{text-shadow:0 -1px 1px #000a,0 1px 2px #000}
${S} [data-rhythm-song-favorite]{min-width:34px!important;min-height:34px!important;margin:-4px -2px 0 0;border:0!important;background:none!important;font-size:20px!important;color:#ff9db0!important;text-shadow:0 2px 2px #0009}
${S} [data-rhythm-song-meta]{margin-top:1px!important;line-height:15px!important;overflow:visible!important;color:#cfc4f2!important}${S} [data-rhythm-song-meta]>span{color:#cfc4f2!important}
${S} [data-rhythm-song-detail-art]>.rbt-listen{position:absolute;z-index:3;left:calc(var(--j)*1.02);bottom:-3px;display:flex;align-items:center;gap:3px;width:max-content;height:20px;padding:0 8px 0 6px;white-space:nowrap;border:0;border-radius:0;font-size:11px;font-weight:900;line-height:20px;color:#fff6dc;background:#0f0a22;box-shadow:none;clip-path:${rfbCut(5)}}${S} .rbt-listen::before{${rfbMark('note', 11)};color:#ffd98a}${S} .rbt-listen::after{content:"";position:absolute;inset:-12px -6px}
${S} [data-rhythm-song-stats]{align-self:center;display:block!important;margin-left:9px;padding:0!important;border:0!important;background:none!important}
${S} [data-rhythm-song-stats]>div{display:flex!important;flex-wrap:wrap;align-items:baseline;gap:0 7px!important}
/* 「ベスト」の字は出さず、中の印(旧・ダンジョン・未クリア)だけを残す */${S} [data-rhythm-song-stats]>div>small{display:flex!important;gap:4px;order:9;font-size:0!important}${rfbOf(`${S} `, ['[data-rhythm-demo-legacy-best]', '[data-rhythm-demo-dungeon-best]', '[data-rhythm-demo-uncleared]'])}{font-size:10px!important}
${S} [data-rhythm-demo-best]{flex:0 0 auto;font-size:25px!important;line-height:1!important;color:#ffe09a!important;text-shadow:0 -1px 0 #4a2a00,0 2px 2px #000b}${S} [data-rhythm-demo-best][data-unplayed]{font-size:0!important}${S} [data-rhythm-demo-best][data-unplayed]::after{content:"未プレイ";font-size:15px;line-height:25px;color:#a79bd0;text-shadow:none}${S} [data-rhythm-demo-best][data-unplayed]+[data-rhythm-demo-combo]{display:none!important}
${S} [data-rhythm-demo-combo]{display:block!important;font-size:10px;letter-spacing:-.01em;color:#cfc4f2!important}
${S} [data-rhythm-demo-rank]{display:none!important}
${S} .rbt-fc{display:inline-block;padding:1px 6px;font-size:10px;letter-spacing:-.01em;line-height:14px;font-weight:900;font-style:normal;color:#3a2200;background:linear-gradient(#ffe9a8,#e2ac3f);clip-path:${rfbCut(4)}}${S} .rbt-fc[data-t=ae]{color:#04303c;background:linear-gradient(#e6fbff,#7fd8f5)}${S} .rbt-fc[data-t=am]{color:#3a1230;background:linear-gradient(90deg,#ffb3bf,#ffe9a8,#b9f5c4,#a8dcff,#dcc0ff)}
/* 版・難易度 */
${S} [data-rhythm-song-detail-grid]>[data-rhythm-song-detail-diff]{display:contents!important}
${S} [data-rhythm-song-versions]{grid-area:vers;margin:2px 0 0 9px!important;gap:4px!important}
${S} [data-rhythm-song-version]{min-height:30px!important;height:30px!important;padding:0 2px!important;border:0!important;border-radius:0!important;color:#b9aede!important;background:linear-gradient(#0008,#0000 50%),#1b1338!important;box-shadow:inset 0 0 0 1px #5a4d92!important;clip-path:${rfbCut(5)}}
${S} [data-rhythm-song-version][aria-pressed=true]{color:#ffe9a0!important;background:${rfbStone('#7a6cb8', 60, 0)}!important;box-shadow:inset 0 0 0 2px #e6b64f,inset 0 0 0 3px #05030c80!important;text-shadow:0 0 6px #ffb52e99,0 -1px 1px #000,0 1px 1px #000}
${S} [data-rhythm-difficulty-row]{grid-area:diff;gap:5px!important;margin-top:5px;align-items:flex-end}
${S} [data-rhythm-difficulty]{height:46px!important;border:0!important;border-radius:0!important;color:var(--d)!important;background:linear-gradient(#000a,#0000 55%),#1b1338!important;box-shadow:inset 0 0 0 1px #4f4386,inset 0 -3px 0 var(--db)!important;clip-path:${rfbCut(7)}}
${S} [data-rhythm-difficulty]>b{font-size:20px!important;color:var(--d)!important;text-shadow:0 1px 2px #000!important}${S} [data-rhythm-difficulty]>[data-rhythm-hell-level]{font-size:23px!important}${S} [data-rhythm-difficulty]:disabled>[data-rhythm-hell-level]{font-size:18px!important}${S} [data-rhythm-difficulty]>[data-rhythm-difficulty-name]{color:var(--d)!important;font-size:10px}
@container(max-width:44px){${S} [data-rhythm-difficulty]>[data-rhythm-difficulty-name]{transform:scaleX(.8)!important}}@container(max-width:36px){${S} [data-rhythm-difficulty]>[data-rhythm-difficulty-name]{transform:scaleX(.62)!important}}
${S} [data-rhythm-difficulty][aria-pressed=true]{height:53px!important;flex-grow:1.35;margin-bottom:-1px;color:#fff!important;${rfbPlate('#c23a66', 30, 20, 'key')}}${Object.entries(RFB_DIFF).map(([k, [, b]]) => `${S} [data-rhythm-difficulty=${k}][aria-pressed=true]{background:${rfbStone(b, 30, 20)}!important}`).join('')}
${S} [data-rhythm-difficulty][aria-pressed=true]>b{font-size:26px!important;color:#fff!important;text-shadow:0 -1px 1px #000a,0 0 9px #fff8,0 2px 2px #000a!important}${S} [data-rhythm-difficulty][aria-pressed=true]>[data-rhythm-difficulty-name]{color:#fff!important;text-shadow:0 1px 2px #000}
${S} [data-rhythm-difficulty]>[data-rhythm-difficulty-best]{display:none!important}
${S} [data-rhythm-difficulty]:disabled{background:#211e36!important;box-shadow:none!important}${rfbOf(`${S} [data-rhythm-difficulty]:disabled>`, ['b', '[data-rhythm-difficulty-name]', '[data-rhythm-difficulty-best]'])}{color:#8a86a0!important;text-shadow:none!important}${S} [data-rhythm-difficulty]:disabled>[data-rhythm-difficulty-best]{display:block!important}${S} [data-rhythm-difficulty]:disabled>b{font-size:16px!important}
/* 7つ目の SINGULARITY(12/23 社長「この形でよい」): 6枚の下に横いっぱいの1段。札は 29-rhythm-screens.jsx の RhythmSingularityPlate が描く。
   押す範囲(44px)は板の外へ広がるので、札を切り抜く形は掛けない。横はその段のぶんジャケットを小さくして、決定まで見せる */
${S} [data-rhythm-difficulty=SINGULARITY]{clip-path:none!important}${S} [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-difficulty-row]{row-gap:5px!important}
${S} [data-rhythm-difficulty-lock-hint]{grid-area:hint;margin:3px 0 0!important;color:#b9aede!important}
/* 横の錠の説明は、入り切らない時に「…」で切らず、「／」の所で2行へ送る(端末の字の幅で、844 の横でも「MASTERクリアでHEL…」と切れていた)。
   狭い横(iPhone SE の横 667 など)は、SINGULARITY の名前が増えた分だけ錠の説明が長く、「MASTERクリアでHE…」で切れて開け方が読めなかった。「クリア」を省いて全部見せる */
${(() => { const at = (home) => (h) => `${h}main[${home}][data-rbt-songs] [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-difficulty-lock-hint]`, solo = at('data-rhythm-demo-home'), room = at('data-rhythm-multi'), H = RFB_H + ' ', R = RFB_H + ' [data-mh-view-rotation="true"] ';
  const fold = (s) => `${s}{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;word-break:keep-all}`, brief = (s) => `${s} [data-rhythm-lock-long]{display:none!important}`, small = (s) => `${s}{font-size:9.5px!important;letter-spacing:-.05em}`;
  // 部屋の曲選び(room)は、横ではいつも「クリア」を省いて1行で全部見せる(844 の横でも「HELL・SIN…」で切れていた・2026-12-24)
  return `@media(orientation:landscape){${fold(solo(H))}${fold(room(H))}${brief(room(H))}}${fold(solo(R))}${fold(room(R))}${brief(room(R))}@media(orientation:landscape) and (max-width:700px){${small(solo(H))}${brief(solo(H))}${small(room(H))}}@media(orientation:portrait) and (max-height:700px){${small(solo(R))}${brief(solo(R))}${small(room(R))}}`; })()}
/* 決める・ランダム・順位 */
${S} [data-rhythm-song-act]{margin-top:8px;gap:8px!important;background:none!important}
${S} [data-rhythm-song-act] .mhg-plate{display:flex;align-items:center;justify-content:center;gap:9px;min-height:55px!important;color:#fff6dc!important;${RFB_CARVE};${rfbPlate('#5b4fa0', 150, 40, 'gold')}}
${S} [data-rhythm-song-act] .mhg-plate.thin{flex-direction:column;gap:3px;font-size:11px!important}
${S} [data-rhythm-song-act] .mhg-plate:not(.thin){min-height:56px!important;color:#2f1b02!important;text-shadow:0 1px 0 #fff8;${rfbPlate('#e8b850', 20, 70, 'main')}}
${S} [data-rhythm-song-act] .mhg-plate:enabled:active{filter:brightness(.86)}
${S} [data-rhythm-song-act] .mhg-plate:disabled{color:#99a39e!important;background:#2b2a38!important;border-image:none!important}
${S} [data-rhythm-song-act] .mhg-plate::before{${rfbMark('play')}}${S} [data-rhythm-song-act] [data-rhythm-song-random]::before{-webkit-mask-image:var(--rfm-random);mask-image:var(--rfm-random)}${S} [data-rhythm-song-act] [data-rhythm-demo-ranking]::before{-webkit-mask-image:var(--rfm-crown);mask-image:var(--rfm-crown)}
${S} [data-rhythm-song-act] [data-rhythm-song-buy]{flex-direction:column;gap:2px!important}${S} [data-rhythm-song-act] [data-rhythm-song-buy]::before{content:none!important}
/* 1番小さい縦(320×568 など)のマルチの選曲は、ヘッダーと下の欄で埋まり、曲の一覧が15pxしか残らず下の欄と重なった。
   一覧の選んだ行と同じ事を書いている絵・点を畳み(題は残す。「全員の選曲から…」の行が出ている間だけ、題も畳んで1曲は見せる)、「決定」とランキング・おまかせを1段にして、一覧を2行ぶん見せる */
@media(orientation:portrait) and (max-height:600px){${(() => { const D = `${RFB_H} [data-rhythm-multi]:not([data-mh-view-rotation="true"] *) [data-rhythm-song-detail]`, G = `${D} ${'[data-rhythm-song-detail-grid]'.repeat(4)}`; return `${RFB_H} [data-rhythm-multi]:not([data-mh-view-rotation="true"] *) [data-rhythm-song-select]:has([data-rhythm-song-notice]) [data-rhythm-song-detail-grid]${'[data-rhythm-song-detail-grid]'.repeat(3)}>[data-rhythm-song-detail-title]{display:none!important}${G}{grid-template-columns:minmax(0,1fr) minmax(0,1.1fr)!important;grid-template-areas:'title title' 'vers vers' 'diff diff' 'hint hint' 'act foot'!important;grid-template-rows:none!important;align-items:center;column-gap:6px!important}${G}>[data-rhythm-song-detail-title]{padding-left:0!important}${G} :is([data-rhythm-song-detail-art],[data-rhythm-song-stats],[data-rhythm-song-meta]){display:none!important}${G} [data-rhythm-song-act] .mhg-plate{font-size:14px!important;padding-inline:4px!important;gap:5px!important}${G}>[data-rhythm-song-footer]{margin:6px 0 0!important}${G} [data-rhythm-multi-select-footer]{grid-template-columns:1fr 1fr!important}${G} [data-rhythm-multi-select-footer]>button{min-width:0;padding-inline:0!important;font-size:11px!important;white-space:nowrap}${G} [data-rhythm-multi-select-footer]>button>span{font-size:12px!important}`; })()}}
/* ボタンが細い所(1番小さい横・PC の曲選び)は「500ビートPで買う」の両端が切れるので「500Pで買う」にする(一覧の札の「500P」と同じ書き方)。画面でなくボタンの幅で決める */
${S} [data-rhythm-song-act] [data-rhythm-song-buy]{container-type:inline-size}@container (max-width:128px){${S} [data-rhythm-song-buy] [data-rhythm-buy-long]{display:none}}}
${S} [data-rhythm-song-act] [data-rhythm-demo-ranking]{width:58px!important}
${S} [data-rhythm-song-footer]>[data-rhythm-play-modes]{display:none!important}
${S} [data-rhythm-assist-note]{margin-top:5px!important;font-size:10px!important}
/* 下から出る選ぶ所 */
${S} :is([data-rhythm-genre-sheet],[data-rhythm-sort-sheet])>section{border:0!important;border-top:3px solid #e0ad45!important;border-radius:0!important;background:${rfbStone('#352a63', 20, 40, '#ffffff14,#0000 40%,#0006')}!important}
${rfbOf(`${S} `, RFB_PICKS)}{border:0!important;border-radius:0!important;color:#d9d0f6!important;background:linear-gradient(#0008,#0000 50%),#1b1338!important;box-shadow:inset 0 0 0 1px #5a4d92!important;clip-path:${rfbCut(6)}}
${rfbOf(`${S} `, RFB_PICKS, '[aria-pressed=true]')}{color:#ffe9a0!important;background:${rfbStone('#7a6cb8', 60, 0)}!important;box-shadow:inset 0 0 0 2px #e6b64f,inset 0 0 0 3px #05030c80!important}${S} :is([data-rhythm-genre-option],[data-rhythm-sort-option],[data-rhythm-sort-desc])[aria-pressed=true] small{color:#ece6ff!important}
${rfbOf(`${S} `, ['[data-rhythm-genre-close]', '[data-rhythm-sort-close]'])}{min-height:50px;color:#fff6dc!important;${rfbPlate('#5b4fa0', 150, 40, 'gold')}}
${S} button:focus-visible{outline:2px solid #fff;outline-offset:-3px}
/* 小さい縦(幅320・高さ700まで): ジャケットを一段小さくし、版の札は下の1段へ。一覧の場所を本番と同じだけ残す */
@media(orientation:portrait) and (max-height:700px),(orientation:portrait) and (max-width:359px){
${S}{--j:90px}
${S} [data-rhythm-song-detail]{padding:8px 10px 7px!important}
${S} [data-rhythm-song-detail-grid]{grid-template-areas:'art . title' 'art . stats' 'vers vers vers' 'diff diff diff' 'hint hint hint' 'act act act' 'foot foot foot'!important}
${S} [data-rhythm-song-versions]{margin:5px 0 0!important}${S} [data-rhythm-song-version]{min-height:28px!important;height:28px!important}
${S} [data-rhythm-demo-best]:not([data-unplayed]){font-size:22px!important}${S} [data-rhythm-demo-combo]>span:first-child{display:none}
${S} [data-rhythm-difficulty]{height:42px!important}${S} [data-rhythm-difficulty][aria-pressed=true]{height:48px!important}${S} [data-rhythm-difficulty][aria-pressed=true]>b{font-size:23px!important}
${S} [data-rhythm-song-act]{margin-top:6px}${S} [data-rhythm-song-act] .mhg-plate,${S} [data-rhythm-song-act] .mhg-plate:not(.thin){min-height:50px!important}
${S} .rbt-row[aria-pressed=true]{min-height:70px!important}}
@media(max-width:359px){${S} [data-rhythm-song-buy]>span:first-child{font-size:14px!important}${S}>header{gap:3px!important}${S}>header [data-rhythm-play-mode-toggle],${S}>header [data-rhythm-orientation-toggle],${S}>header [data-rhythm-demo-options]{min-width:44px!important;padding:0 1px!important}${S}>header h2{font-size:16px;letter-spacing:0}${S}>header [data-rhythm-beat-point-balance] span{display:none}${S}>header [data-rhythm-beat-point-balance]::after{content:"P"}}
${refreshBeatLand(`R main[data-rbt-songs]{--j:clamp(96px,calc(100cqh - 167px),40cqw)}
R main[data-rbt-songs]>header [data-rhythm-header-play-modes]{display:flex!important;gap:5px!important}
R main[data-rbt-songs]>header [data-quick-run-start-header]{max-width:210px!important}
R main[data-rbt-songs] .rbt-row[aria-pressed=true] .rbt-t{height:34px!important}R main[data-rbt-songs] .rbt-row[aria-pressed=true] .rbt-t b{font-size:14px!important}@container(max-width:130px){R main[data-rbt-songs] .rbt-row[aria-pressed=true] .rbt-t b{font-size:11px!important}}
R main[data-rbt-songs] [data-rhythm-song-toolbar]{width:100px!important;padding:8px 0 8px 8px!important}
R main[data-rbt-songs] [data-rhythm-song-toolbar]>button{height:50px;padding-inline:9px!important}
R main[data-rbt-songs] [data-rhythm-song-toolbar]>[data-rhythm-song-notice-toggle]{height:46px}
R main[data-rbt-songs] [data-rhythm-beat-band-landscape]{border:0!important;border-radius:0!important;padding:7px 8px!important;background:${RFB_INSET}!important;color:#efe0b4!important;clip-path:${rfbCut(6)}}
R main[data-rbt-songs] [data-rhythm-song-select]>div:first-child{border:0!important}
R main[data-rbt-songs] [data-rhythm-song-detail]{--j:clamp(96px,calc(100cqh - 146px),40cqw);--p:calc(var(--j)*.5);width:50.5%!important;max-width:620px!important;padding:12px 14px 9px!important;border-top:0!important;border-left:3px solid #e0ad45!important;box-shadow:-1px 0 0 #05030c,-8px 0 14px #0007;overflow:hidden!important}
R main[data-rbt-songs] [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]){--j:clamp(96px,calc(100cqh - 187px),40cqw)}
/* 横の助手のひとこと(1行): 「ひとこと」が入の間だけ、ジャケットをその1行ぶん(36px)小さくして場所を作る。入らない大きさでは、画面の側(noteFit)が今までどおり出さない */
R main[data-rbt-songs] [data-rhythm-song-detail]:has([data-rhythm-song-notice-landscape]){--j:clamp(96px,calc(100cqh - 182px),40cqw)}R main[data-rbt-songs] [data-rhythm-song-detail]:has([data-rhythm-song-notice-landscape]):has([data-rhythm-difficulty=SINGULARITY]){--j:clamp(96px,calc(100cqh - 223px),40cqw)}
R main[data-rbt-songs] [data-rhythm-song-detail-grid]{min-height:100%!important;grid-template-areas:'art . title' 'art . stats' '. . .' 'diff diff diff' 'hint hint hint' 'note note note' 'act act act'!important;grid-template-rows:auto auto minmax(0,1fr) auto auto auto auto!important}
R main[data-rbt-songs] [data-rhythm-song-title]{order:1;flex-basis:0!important}
R main[data-rbt-songs] [data-rhythm-song-detail-grid]>[data-rhythm-song-detail-title]>.flex{position:relative}R main[data-rbt-songs] [data-rhythm-song-favorite]{position:absolute;right:-5px;top:calc(100% + 1px);margin:0}
R main[data-rbt-songs] [data-rhythm-song-versions]{order:3;flex:1 0 100%!important;margin:3px 0 0!important}R main[data-rbt-songs] [data-rhythm-song-version]{flex:1 1 0;max-width:none!important}
R main[data-rbt-songs] [data-rhythm-song-meta]{margin-top:5px!important}R main[data-rbt-songs] [data-rhythm-song-meta]>[data-rhythm-demo-level],R main[data-rbt-songs] [data-rhythm-song-meta]>[data-rhythm-demo-ticks]{display:none!important}
R main[data-rbt-songs] [data-rhythm-song-stats]{align-self:start;margin:6px 0 0 9px}
R main[data-rbt-songs] [data-rhythm-demo-best]:not([data-unplayed]){font-size:27px!important}
R main[data-rbt-songs] [data-rhythm-song-notice-landscape]{display:block!important;margin-top:3px}
R main[data-rbt-songs] [data-rhythm-song-act]{position:static!important}
${RFB_H} [data-mh-view-rotation="true"] main[data-rbt-songs] [data-rhythm-song-detail]{padding-right:max(14px,var(--mh-safe-bottom,env(safe-area-inset-bottom)))!important}/* 🔄横では、端末の下の切り欠きが右の欄の右はしに来る(「-Another-」などが入っていた) */
R main[data-rbt-songs] [data-rhythm-song-action-extra]{display:flex!important}
/* SINGULARITY の札がある曲(横): 札の1段と下のすき間のぶん、コンボの行を外して点の横へ達成の札を上げる。「決定」は最初から全部見せる */
R main[data-rbt-songs] [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-demo-combo]{display:none!important}R main[data-rbt-songs] [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-demo-best]:not([data-unplayed]){font-size:20px!important;line-height:1.2!important}
R main[data-rbt-songs] [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-song-act]{margin-top:4px!important}R main[data-rbt-songs] [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-song-act] .mhg-plate{height:48px;min-height:0!important}
@container(min-height:300px){/* 高さがある横では、ノーツ数と刻みの数も出す(2行目)。その分は「MAX」を外して達成の札を同じ行へ上げる */
R main[data-rbt-songs] [data-rhythm-song-meta]{max-width:138px;white-space:normal!important}R main[data-rbt-songs] [data-rhythm-song-meta]>[data-rhythm-demo-level],R main[data-rbt-songs] [data-rhythm-song-meta]>[data-rhythm-demo-ticks]{display:inline-block!important}R main[data-rbt-songs] [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-song-meta]>span:is([data-rhythm-demo-level],[data-rhythm-demo-ticks]){display:none!important}
R main[data-rbt-songs] [data-rhythm-song-meta]>[data-rhythm-demo-level]{margin-left:0!important}R main[data-rbt-songs] [data-rhythm-demo-combo]>span{display:none!important}}`)}
@container(max-height:328px){${Z} [data-rhythm-song-detail]:has([data-rhythm-song-notice-landscape]):has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-song-detail-grid]{--j:clamp(72px,calc(100cqh - 243px),40cqw)}}
/* 横で欄が低い時(568×320 ほど): 字を詰めて、決定まで必ず見せる */
@container(max-height:285px){
${Z} [data-rhythm-song-detail-grid]{--j:clamp(84px,calc(100cqh - 132px),40cqw);--p:calc(var(--j)*.46)}
${Z} [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-song-detail-grid]{--j:clamp(76px,calc(100cqh - 169px),40cqw)}${Z} [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-song-detail-grid]{position:relative}${Z} [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-song-detail-grid]>[data-rhythm-song-detail-title]{position:static}${Z}:not([data-rhythm-multi]) [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-song-stats]{padding-left:12px!important}${Z} [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-song-act]{margin-top:0!important}${Z} [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-song-act] .mhg-plate{height:42px;min-height:0!important}
${Z} [data-rhythm-song-title]{line-height:1.08!important}${Z} [data-rhythm-demo-combo]{display:none!important}${Z} [data-rhythm-song-meta]{margin-top:2px!important;font-size:10px!important;line-height:14px!important;letter-spacing:-.07em;white-space:nowrap}/* SINGULARITY の段がある曲は曲名の下に置く場所が無いので、ジャケットの下の空きへ置く(曲の長さと BPM は必ず見せる・社長 2026-11-29) */${Z} [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-song-meta]{display:block!important;position:absolute;left:0;top:calc(var(--j) + 10px);width:calc(var(--j) + var(--p) + 6px);margin:0!important;font-size:11px!important;letter-spacing:-.03em}/* 部屋の曲選びはジャケットが小さく、1行だと右の「未プレイ」に重なるので、BPM と長さを2行に */${Z}[data-rhythm-multi] [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-song-meta]{top:calc(var(--j) + 4px);width:calc(var(--j) + var(--p));font-size:10px!important;line-height:12px!important}${Z}[data-rhythm-multi] [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-song-bpm]{display:block}${Z} [data-rhythm-song-favorite]{top:calc(100% - 8px)!important;right:-12px!important}
${Z} [data-rhythm-song-versions]>button{min-height:26px!important;height:26px!important;font-size:10px!important}${Z} [data-rhythm-demo-best]:not([data-unplayed]){font-size:20px!important}${Z} [data-rhythm-song-stats]{margin-top:4px!important}
${Z} [data-rhythm-difficulty]{height:38px!important}${Z} [data-rhythm-difficulty][aria-pressed=true]{height:44px!important}${Z} [data-rhythm-difficulty][aria-pressed=true]>b{font-size:20px!important}
${Z} [data-rhythm-song-notice-landscape]{display:none!important}${Z} [data-rhythm-song-act]{margin-top:5px!important}${Z} [data-rhythm-song-act] .mhg-plate,${Z} [data-rhythm-song-act] .mhg-plate:not(.thin){min-height:46px!important}}
/* 欄が最も詰まった時(667×375 で長い曲名など)も BPM の行は残し、行のあいだで取り返す */
@container(min-height:285px) and (max-height:330px){${Z} [data-rhythm-song-detail][data-rhythm-song-note-fit="5"]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-song-meta]{margin-top:1px!important}${Z} [data-rhythm-song-detail][data-rhythm-song-note-fit="5"]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-song-stats]{margin-top:2px!important}${Z} [data-rhythm-song-detail][data-rhythm-song-note-fit="5"]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-song-stats]:has([data-unplayed]){height:20px;overflow:visible}${Z} [data-rhythm-song-detail][data-rhythm-song-note-fit="5"]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-song-act]{margin-top:0!important}}
@container(max-height:262px){/* 難易度を開く条件の行も出ている間(まだ遊んでいない人)は、その分だけジャケットを小さくし、条件を1行にして、BPM の行と決定の両方を入れる */${Z} [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]):has([data-rhythm-difficulty-lock-hint]) [data-rhythm-song-detail-grid]{--j:66px}${Z} [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]):has([data-rhythm-difficulty-lock-hint]) [data-rhythm-song-detail-art]{margin-bottom:26px}${Z} [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]):has([data-rhythm-difficulty-lock-hint]) [data-rhythm-song-meta]{top:calc(var(--j) + 8px)}${Z} [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]):has([data-rhythm-difficulty-lock-hint]) [data-rhythm-song-detail-grid] [data-rhythm-difficulty-lock-hint]{margin:1px 0 0!important;line-height:12px;width:112%;overflow:visible;letter-spacing:-.08em;white-space:nowrap!important;transform:scaleX(.89);transform-origin:0 50%}${Z} [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]):has([data-rhythm-difficulty-lock-hint]) [data-rhythm-lock-long]{display:none!important}${Z} [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]):has([data-rhythm-difficulty-lock-hint]) [data-rhythm-song-stats]:has([data-unplayed]){margin-top:0!important;height:22px;overflow:visible}/* 字の幅が広い端末で長い曲名が3行になった時(詰め方の5段目)だけ、版の札と点の行をもう少し詰める */${Z} [data-rhythm-song-detail][data-rhythm-song-note-fit="5"]:has([data-rhythm-difficulty=SINGULARITY]):has([data-rhythm-difficulty-lock-hint]) [data-rhythm-song-versions]{margin-top:0!important}${Z} [data-rhythm-song-detail][data-rhythm-song-note-fit="5"]:has([data-rhythm-difficulty=SINGULARITY]):has([data-rhythm-difficulty-lock-hint]) [data-rhythm-song-versions]>button{min-height:24px!important;height:24px!important}${Z} [data-rhythm-song-detail][data-rhythm-song-note-fit="5"]:has([data-rhythm-difficulty=SINGULARITY]):has([data-rhythm-difficulty-lock-hint]) [data-rhythm-song-stats]:has([data-unplayed]){height:17px}}
@media(orientation:landscape) and (max-width:640px){${Z} [data-rhythm-beat-band-landscape]{padding-inline:4px!important;letter-spacing:-.07em}${Z} [data-rhythm-song-toolbar]{width:84px!important;padding-left:5px!important}${Z} [data-rhythm-song-toolbar]>button{padding-inline:6px!important}${Z} [data-rhythm-song-list]{padding-inline:5px!important}${Z} [data-rhythm-song-detail]{width:48%!important;padding-inline:10px!important}}
@media(orientation:portrait) and (max-height:640px){${Z.replace(' main', ' [data-mh-view-rotation="true"] main')} [data-rhythm-song-toolbar]{width:84px!important;padding-left:5px!important}${Z.replace(' main', ' [data-mh-view-rotation="true"] main')} [data-rhythm-song-toolbar]>button{padding-inline:6px!important}${Z.replace(' main', ' [data-mh-view-rotation="true"] main')} [data-rhythm-song-list]{padding-inline:5px!important}${Z.replace(' main', ' [data-mh-view-rotation="true"] main')} [data-rhythm-song-detail]{width:48%!important;padding-inline:10px!important}}
/* 縦に長い欄(PC など): ジャケットを大きく。円盤は右下へのぞかせ、下へ積む */
@container(min-height:540px){
${Z} [data-rhythm-song-detail-grid]{--j:min(66cqw,calc(100cqh - 420px));--p:0px;grid-template-columns:minmax(0,1fr)!important;grid-template-areas:'art' 'title' 'stats' '.' 'diff' 'hint' 'note' 'act'!important;grid-template-rows:auto auto auto minmax(0,1fr) auto auto auto auto!important}
${Z} [data-rhythm-song-detail-art]{height:calc(var(--j)*1.4)}${Z} [data-rhythm-song-detail-art]>.rbt-disc{--lx:76%;--ly:72%;left:calc(var(--j)*.3);top:calc(var(--j)*.34)}${Z} [data-rhythm-song-detail-art]>.rbt-listen{left:0;bottom:calc(var(--j)*.4 - 30px)}
${Z} [data-rhythm-song-detail-grid]>[data-rhythm-song-detail-title]{margin-top:10px;padding-left:0}${Z} [data-rhythm-song-stats]{margin-left:0!important}${Z} [data-rhythm-song-detail-grid] [data-rhythm-song-favorite]{left:auto;right:-4px;top:-6px}${Z} [data-rhythm-song-detail-grid] [data-rhythm-song-title]{padding-right:34px}
${Z} [data-rhythm-song-notice-landscape]{display:block!important;margin-top:6px}}
@media(orientation:landscape) and (max-width:1500px) and (min-height:600px){${Z} [data-rhythm-song-detail]{width:43%!important}}
`; };

const refreshBeatResultCss = () => { const R = `${RFB_H} [data-rhythm-result][data-rbt]`, L = 'R [data-rhythm-result][data-rbt]'; return `
${R}{--j:134px;--w:160px;--o:26px;background:${RFB_ST} 0 0/240px,#2a2152!important;color:#f6f0ff}
${R}::before{display:none!important}${R} [data-rhythm-result-frame]{background:radial-gradient(90% 34% at 50% 9%,#8f78dc70,#0000 74%),linear-gradient(#1a1436b0,#0d0a1fdc)}
${R}{padding-top:0!important}
${R} [data-rhythm-result-scroll]{padding:12px 12px 10px!important}
${R} [data-rhythm-result-summary-main]{display:block}
/* 石の台に、ジャケット・円盤石・相棒が並ぶ */
${R} [data-rhythm-result-song]{position:relative;display:block!important;padding:calc(var(--w) + 11px) 2px 0!important;border:0!important;background:none!important}
${R} [data-rhythm-result-song]::before{content:"";position:absolute;left:-12px;right:-12px;top:calc(var(--w) - 14px);height:22px;background:${rfbStone('#4d4188', 30, 40, '#ffffff40,#0000 50%,#000a')};border-top:2px solid #e0ad45;box-shadow:0 6px 10px #0009}
${R} [data-rhythm-result-jacket]{position:absolute;z-index:2;left:2px;top:calc(var(--w) - var(--j) - 1px);width:var(--j)!important;height:var(--j)!important;border:0!important;border-radius:3px!important;box-shadow:0 0 0 2px #05030c,4px 5px 10px #000b}
${R} .rbt-disc::before{background:radial-gradient(circle at 65% 50%,#10091ca8 0,#10091c80 14%,#10091c00 27%)}${R} .rbt-disc{--lx:65%;z-index:1;left:calc(var(--j)*.66);top:-2px}
${R} [data-rhythm-result-rank]{position:absolute!important;z-index:3;left:calc(var(--j)*.66 + var(--w)*.15);top:-2px;display:flex!important;align-items:center;justify-content:center;width:var(--w)!important;height:var(--w)!important;border:0!important;border-radius:50%;background:none!important;box-shadow:none!important;font-size:calc(var(--w)*.38)!important;line-height:1;letter-spacing:-.09em;-webkit-text-stroke:.15em #140a1f;paint-order:stroke fill;text-shadow:0 .05em 0 #0009;animation:none!important;pointer-events:none}
${R} [data-rhythm-result-title-ribbon],${R} [data-rhythm-result-rank-ring]{display:none!important}
${R} .rbt-mon{position:absolute;z-index:3;right:-12px;top:0;width:calc(100% - var(--j)*.66 - var(--w) + 34px);max-width:156px;height:calc(var(--w) - 1px);display:flex;align-items:flex-end;justify-content:center;pointer-events:none}
${R} .rbt-mon::before{content:"";position:absolute;left:16%;right:16%;bottom:-3px;height:13px;border-radius:50%;background:radial-gradient(closest-side,#05030cd0,#05030c00)}
${R} .rbt-mon img{position:relative;width:100%;max-height:calc(var(--w)*.86);object-fit:contain;object-position:50% 100%}
${R} [data-rhythm-result-song-name]{font-size:20px!important;line-height:1.2!important;${RFB_CARVE}}
${R} [data-rhythm-result-level-row]{margin-top:1px!important;font-size:12px!important}${R} [data-rhythm-result-achievement]{color:#ffe09a!important}
${R} [data-rhythm-result-play-mode]>span{border:0!important;border-radius:0!important;background:#0d081f!important;clip-path:${rfbCut(4)}}
/* 溝に金を流したゲージ */
${R} [data-rhythm-result-gauge]{margin-top:7px!important;padding:0!important}
${R} [data-rhythm-result-gauge]>div:first-child{height:10px!important;border-radius:5px;background:#0d081f!important;box-shadow:inset 0 2px 3px #000,0 1px 0 #ffffff2e}
${R} [data-rhythm-result-gauge-fill]{border-radius:5px;background:linear-gradient(#fff3c0,#e0ad45 45%,#a36f22)!important}
${R} [data-rhythm-result-gauge]>div:first-child>i:not([data-rhythm-result-gauge-fill]){height:10px!important;width:2px!important;background:#05030ccc!important}
${R} [data-rhythm-result-gauge]>div:last-child{margin:3px 5px 0!important;height:13px!important;font-size:11px!important}
/* 点 */
${R} [data-rhythm-result-score-card]{position:relative!important;margin-top:9px!important;padding:9px 14px 13px!important;${rfbPlate('#4d4188', 40, 20, 'sel')};color:#f6f0ff!important}
${R} [data-rhythm-result-score-card] small{color:#cfc4f2!important;font-style:normal!important;letter-spacing:.06em!important;font-size:12px!important}
${R} [data-rhythm-result-score-card] [data-rhythm-result-score]{--mh-result-score-max:54px!important;font-size:min(54px,calc((100cqw - 96px)/4.35))!important;letter-spacing:-.04em;line-height:1.02!important;color:#ffe09a!important;background:none!important;-webkit-text-fill-color:currentColor!important;filter:none!important;text-shadow:0 -2px 0 #5b3503,0 2px 1px #fff3,0 4px 6px #000b!important}
${R} [data-rhythm-new-record]{order:-1;margin-right:16px;transform-origin:25% 50%;padding:4px 10px!important;border-radius:0!important;font-size:0!important;color:#fff!important;background:${rfbStone('#b23a2a', 0, 0)}!important;box-shadow:none!important;text-shadow:0 -1px 1px #0009;clip-path:${rfbCut(5)}}${R} [data-rhythm-new-record]::after{content:"NEW RECORD";font-size:12px;line-height:12px}
${R} [data-rhythm-record-gain]{display:none!important}
${R} [data-rhythm-record-prev]{letter-spacing:0!important}
${R} [data-rhythm-result-clear][data-cleared=true]{display:none!important}
${R} [data-rhythm-result-clear][data-cleared=false]{margin-top:3px!important;padding:0!important;border:0!important;background:none!important}${R} [data-rhythm-result-clear][data-cleared=false] b{display:none!important}${R} [data-rhythm-result-clear][data-cleared=false] small{color:#ffb3bd!important;letter-spacing:0!important}
${R} [data-rhythm-result-best]{color:#fff!important}${R} [data-rhythm-next-rank]{font-size:12px!important;color:#cfc4f2!important}
${R} [data-rhythm-result-vs-best]{margin-top:2px!important}
${R} [data-rhythm-result-vs-best-gauge]{height:8px!important;border-radius:4px;background:#0d081f!important;box-shadow:inset 0 2px 3px #000,0 1px 0 #ffffff2e}
${R} [data-rhythm-result-vs-best-fill]{border-radius:4px;background:linear-gradient(#fff3c0,#e0ad45 45%,#a36f22)!important;box-shadow:none!important}
${R} [data-rhythm-result-vs-best-mark]{background:#fff!important;box-shadow:none!important}${R} [data-rhythm-result-vs-best-mark] small{left:auto!important;right:-4px;transform:none!important;font-size:10px!important;color:#fff!important;letter-spacing:0!important}
${R} [data-rhythm-result-score-card][data-new-record="1"] [data-rhythm-best-diff]{position:absolute;right:16px;bottom:29px;margin:0!important}${R} [data-rhythm-result-score-card][data-new-record="1"] [data-rhythm-result-vs-best-mark] small{display:none}${R} [data-rhythm-result-score-card][data-new-record="1"] [data-rhythm-result-vs-best-gauge]{margin-top:8px!important}
${R} [data-rhythm-best-diff]{font-size:13px!important;color:#ffb3bd!important}${R} [data-rhythm-best-diff][data-reached="1"]{color:#9ff0c4!important}${R} [data-rhythm-best-diff][data-short="1"]{font-size:15px!important;line-height:18px}
${R} .rbt-stamp{position:absolute;right:16px;top:11px;display:flex;align-items:center;justify-content:center;width:70px;height:70px;box-sizing:border-box;border:3px solid currentColor;border-radius:50%;box-shadow:inset 0 0 0 2px #0000,inset 0 0 0 3px currentColor,0 2px 0 #05030c;text-align:center;font-style:normal;font-weight:900;font-size:16px;line-height:1.08;letter-spacing:-.01em;color:#8ff0c0;text-shadow:0 2px 0 #0a3a26;transform:rotate(-12deg)}
${R} .rbt-stamp[data-k=ng]{color:#ff8b9b;text-shadow:0 2px 0 #4a0713;font-size:15px}${R} .rbt-stamp[data-k=fc]{color:#ffd65c;text-shadow:0 2px 0 #5b3503;font-size:14px}${R} .rbt-stamp[data-k=ae]{color:#a8ecff;text-shadow:0 2px 0 #0c3c4c}${R} .rbt-stamp[data-k=am]{color:#ffc4ea;text-shadow:0 2px 0 #4c1238}${R} .rbt-stamp:is([data-k=ae],[data-k=am]){right:12px;top:8px;width:78px;height:78px;font-size:11px;letter-spacing:-.045em}
/* 判定 */
${R} [data-rhythm-result-summary-judgments]{margin-top:9px!important}
${R} [data-rhythm-result-ratio]{height:9px!important;margin:0 0 6px!important;border-radius:2px!important;box-shadow:0 0 0 1.5px #05030c}
${R} [data-rhythm-result-judgments]{gap:8px!important}
${R} [data-rhythm-result-judgment-table],${R} [data-rhythm-result-combo]{border:0!important;border-radius:0!important;background:${RFB_INSET}!important;box-shadow:inset 0 0 0 1px #5a4d92;clip-path:${rfbCut(8)}}
${R} [data-rhythm-result-judgment-table]{gap:0!important;padding:7px 14px!important;font-style:normal!important;font-size:14px!important;font-weight:900;line-height:21px!important}
${R} [data-rhythm-result-judgment-table]>dt,${R} [data-rhythm-result-judgment-table]>dd{padding:0!important;border-bottom:1px solid #3a2f68;line-height:21px!important;filter:none!important;text-shadow:none!important}${R} [data-rhythm-result-judgment-table]>dt:nth-last-child(-n+2),${R} [data-rhythm-result-judgment-table]>dd:nth-last-child(-n+2){border:0}
${R}:not([data-rhythm-count-anim="1"]) [data-rhythm-result-judgment-table]>dt,${R}:not([data-rhythm-count-anim="1"]) [data-rhythm-result-judgment-table]>dd{animation:none!important}
${R} [data-rhythm-result-judgment-table]>dd{font-family:inherit!important;font-variant-numeric:tabular-nums;font-size:15px}
${R} [data-rhythm-result-combo]{width:37%!important;padding:8px!important;justify-content:space-between!important}
${R} [data-rhythm-result-combo]>small:first-child{letter-spacing:.04em!important;font-size:11px!important;color:#ffe09a!important}
${R} [data-rhythm-max-combo]{font-size:42px!important;line-height:1!important;letter-spacing:-.03em;color:#ffe09a!important;text-shadow:0 -1.5px 0 #5b3503,0 3px 4px #000b}
${R} [data-rhythm-result-ticks]{font-size:11px!important}${R} [data-rhythm-result-ticks]>span:last-child:not(.text-rose-300){display:none!important}
${R} [data-rhythm-result-fast],${R} [data-rhythm-result-slow]{padding:3px 0!important;border-radius:0!important;background:#ffffff12!important}
${R} [data-rhythm-timing-tendency]{border:0!important;border-radius:0!important;font-size:11px!important;background:${RFB_INSET}!important;clip-path:${rfbCut(6)}}
/* 経験値 */
${R} [data-player-rank-gain]{margin:10px 0 8px!important;padding:10px 14px!important;border:0!important;border-radius:0!important;background:${rfbStone('#3b3070', 90, 30)}!important;box-shadow:inset 0 0 0 1.5px #8d80c4!important;clip-path:${rfbCut(8)}}
${R} [data-player-rank-gain] .mh-prxb>div:first-child>span:first-child{border-radius:0!important;background:#0f0a22!important;color:#ffe09a!important;font-size:11px!important;clip-path:${rfbCut(4)}}${R} [data-player-rank-gain] .mh-prxb>div:first-child>span:first-child>span{display:none}
${R} [data-player-rank-gain-add]{font-size:20px!important;color:#fff!important;text-shadow:0 1px 2px #000!important}
${R} [data-player-rank-gain-parts]{margin:2px 0 0!important;gap:0 14px!important}${R} .mh-prxb-chip{padding:0!important;border:0!important;background:none!important;box-shadow:none!important;color:#cfc4f2!important;font-size:12px!important}${R} .mh-prxb-chip b{color:#ffe09a!important}
${R} .mh-prxb-track{margin-top:6px}${R} .mh-prxb-bar{height:10px!important;border:0!important;border-radius:5px!important;background:#0d081f!important;box-shadow:inset 0 2px 3px #000,0 1px 0 #ffffff2e!important}${R} .mh-prxb-fill{border-radius:5px!important;background:linear-gradient(#d9f6ff,#5fc3e8 45%,#2a6f9d)!important;box-shadow:none!important}
${R} [data-player-rank-xp-left],${R} [data-player-rank-gain-next]{font-size:11px!important;color:#cfc4f2!important}/* 棒の上をずっと流れる光は出さない(止まっている画面で塗り直しを続けないため。増える時の動きは今のまま) */${R} .mh-prxb-fill::after{content:none!important}
/* そのほかの知らせ */
${R} [data-rhythm-result-scroll]>[data-rhythm-result-quick-run],${R} [data-rhythm-result-scroll]>[data-rhythm-result-quick-run-failed],${R} [data-rhythm-result-scroll]>[data-rhythm-result-luck],${R} [data-rhythm-result-scroll]>[data-rhythm-result-beat-points],${R} [data-rhythm-result-scroll]>[data-rhythm-result-unlock],${R} [data-rhythm-result-scroll]>[data-rhythm-result-partner-line],${R} [data-rhythm-result-scroll]>[data-rhythm-live-log]{display:block!important;max-width:none!important;margin:8px 0 0!important;border:0!important;border-radius:0!important;background:${RFB_INSET}!important;box-shadow:inset 0 0 0 1px #5a4d92;clip-path:${rfbCut(8)}}
${R} [data-rhythm-result-scroll]>[data-rhythm-result-partner-line]{display:flex!important}
${R} [data-rhythm-live-log]>div:first-child>b{color:#ffe09a!important}
/* 下のボタン */
/* 「▼ 下に…」の札は、金の線から下の段の中へ下げて付ける。線をまたいで上へ出すと、経験値や「解放されました」の字に重なった(2026-12-23) */
${R} [data-rhythm-result-actions]{padding:21px 12px 8px!important;border-top:3px solid #e0ad45!important;background:${rfbStone('#3b3070', 80, 60, '#ffffff1f,#0000 30%,#0007')}!important;box-shadow:0 -1px 0 #05030c,0 -8px 14px #0007}
${R} [data-rhythm-result-more]>span{border:0!important;background:#0f0a22!important;color:#ffe9a0!important}${R} div[data-rhythm-result-more]:not([data-rhythm-result-more="inline"]){position:absolute;z-index:2;left:0;right:0;top:0;margin:0!important}${R} div[data-rhythm-result-more]:not([data-rhythm-result-more="inline"])>span{padding:0 12px 1px!important;border-radius:0 0 9px 9px!important;line-height:15px!important;box-shadow:0 0 0 1px #e0ad45,0 2px 4px #0008}${R} [data-rhythm-result-more="inline"]{border:0!important;border-radius:0!important;background:#0f0a22!important;color:#ffe9a0!important;clip-path:${rfbCut(7)}}
${R} [data-rhythm-result-actions] .grid-cols-\\[minmax\\(0\\,1fr\\)_minmax\\(0\\,2fr\\)\\]{grid-template-columns:minmax(0,1.32fr) minmax(0,2fr)!important;gap:10px!important}
${R} [data-rhythm-result-actions] .mhg-plate{display:flex;align-items:center;justify-content:center;gap:8px;min-height:55px!important;padding:0 6px!important;color:#fff6dc!important;font-size:14px!important;${RFB_CARVE};${rfbPlate('#5b4fa0', 150, 40, 'gold')}}
${R} [data-rhythm-result-actions] .mhg-plate>span{white-space:nowrap}
${R} [data-rhythm-result-actions] .mhg-plate:not(.thin){min-height:56px!important;color:#2f1b02!important;text-shadow:0 1px 0 #fff8;font-size:19px!important;${rfbPlate('#e8b850', 20, 70, 'main')}}
${R} [data-rhythm-result-actions] .mhg-plate:enabled:active{filter:brightness(.86)}
${R} [data-rhythm-result-actions] .mhg-plate::before{${rfbMark('back', 17)}}
/* マルチ・レイド: 次は「みんなの結果」「レイドの結果」へ進むので、印は進む向き。縦横のボタンも石の板に */
${rfbOf(RFB_H + ' [data-rhythm-result]', ['[data-rbt=multi]', '[data-rbt=raid]'], ' [data-rhythm-result-actions] .mhg-plate:not(.thin)::before')}{order:2;-webkit-mask-image:var(--rfm-play);mask-image:var(--rfm-play)}
${R} [data-rhythm-result-orientation] button{width:54px!important;height:54px!important;min-height:54px!important;padding:0!important;font-size:12px!important;color:#efe8ff!important;${rfbPlate('#54479a', 120, 30, 'iron')}}${R} [data-rhythm-result-actions] [data-rhythm-result-retry]::before{-webkit-mask-image:var(--rfm-again);mask-image:var(--rfm-again)}
/* ==== 円盤石が回って止まり、ランクが刻まれる(点の数え上げの間。押して飛ばすと、止まった形へ) ==== */
@keyframes rfbSpin{0%{transform:rotate(-1980deg)}62%{transform:rotate(-360deg);animation-timing-function:cubic-bezier(.24,.66,.4,1)}100%{transform:rotate(0)}}
@keyframes rfbSlide{from{transform:translateX(calc(var(--j)*-.5))}}
@keyframes rfbPress{0%{transform:none}30%{transform:scale(.95)}100%{transform:none}}
@keyframes rfbChip{0%{opacity:0;transform:scale(.25)}12%{opacity:1}70%{opacity:1}100%{opacity:0;transform:scale(1.3) translateY(9px)}}
@keyframes rfbFlow{0%,58%{opacity:.86}88%,100%{opacity:0}}
@keyframes rfbSheen{0%,72%{opacity:1}100%{opacity:0}}
@keyframes rfbShiver{from{transform:rotate(-5deg)}to{transform:rotate(5deg)}}
@keyframes rfbSink{0%{opacity:0}100%{opacity:1}}
@keyframes rfbLitIn{0%{opacity:0}35%{opacity:1}100%{opacity:var(--lo,0)}}
@keyframes rfbCut{0%{opacity:0;transform:scale(1.34)}26%,100%{opacity:1;transform:scale(1)}}
@keyframes rfbBurn{0%,34%{opacity:1}100%{opacity:0}}
@keyframes rfbHit{0%{opacity:0;transform:scale(.7)}18%{opacity:1}100%{opacity:0;transform:scale(1.28)}}
@keyframes rfbStamp{0%{opacity:0;transform:rotate(-12deg) scale(1.9)}55%{opacity:1;transform:rotate(-12deg) scale(.94)}100%{transform:rotate(-12deg)}}
${R}[data-rhythm-count-anim="1"] .rbt-disc{animation:rfbSlide .5s cubic-bezier(.2,.9,.3,1) backwards,rfbPress .34s var(--mh-count-stamp,2490ms) ease-out}
${R}[data-rhythm-count-anim="1"] .rbt-turn{animation:rfbSpin var(--mh-count-stamp,2490ms) linear both;will-change:transform}
${R}[data-rhythm-count-anim="1"] .rbt-spun{animation:rfbFlow var(--mh-count-stamp,2490ms) linear both}
${R}[data-rhythm-count-anim="1"] .rbt-sheen{animation:rfbSheen var(--mh-count-stamp,2490ms) linear both,rfbShiver .17s ease-in-out infinite alternate}
${R}[data-rhythm-count-anim="1"] .rbt-disc::before{animation:rfbSink .3s calc(var(--mh-count-stamp,2490ms) - 220ms) ease-out backwards}
${R}[data-rhythm-count-anim="1"] .rbt-lit,${R}[data-rhythm-count-anim="1"] .rbt-rim,${R}[data-rhythm-count-anim="1"] .rbt-turn::before{animation:rfbLitIn .7s var(--mh-count-stamp,2490ms) ease-out both}
/* 刻まれた時に白く焼ける光。ぼけた影の色を毎コマ変えると塗り直しになるので、光った字を1枚重ねて、濃さだけを変える */
${R}[data-rhythm-count-anim="1"] [data-rhythm-result-rank][data-r]::before{content:attr(data-r);position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;text-shadow:0 0 4px #fff,0 0 18px #ffe9a0,0 0 34px #ffb52e;opacity:0;animation:rfbBurn .8s var(--mh-count-stamp,2490ms) cubic-bezier(.2,.9,.3,1) backwards}
${R}[data-rhythm-count-anim="1"] [data-rhythm-result-rank]::after{content:"";position:absolute;z-index:-1;left:50%;top:50%;width:4px;height:4px;margin:-2px;border-radius:1px;opacity:0;color:#e9b27c;background:currentColor;box-shadow:${RFB_CHIPS};animation:rfbChip .62s var(--mh-count-stamp,2490ms) cubic-bezier(.1,.7,.3,1) both}
${R} .rbt-disc:is([data-t=fc],[data-t=ae],[data-t=am]){--lo:1}
${R} .rbt-disc[data-t=ok]{--lit:#bfeaff}
${R}[data-rhythm-count-anim="1"] [data-rhythm-result-rank]{animation:rfbCut .8s var(--mh-count-stamp,2490ms) cubic-bezier(.2,.9,.3,1) backwards!important}
${R}[data-rhythm-count-anim="1"] .rbt-disc::after{content:"";position:absolute;z-index:4;inset:0;border-radius:50%;background:radial-gradient(circle at 65% 50%,#fffbe6 0,#ffe08aa6 22%,#ffb52e40 42%,#0000 62%);opacity:0;animation:rfbHit .55s var(--mh-count-stamp,2490ms) ease-out both}
/* 毎コマ変わる「あと ○○」とゲージは別の1枚に。同じ板に描くと、石の板ごと塗り直しになる(測って 4.28 → 3.94 ミリ秒) */
${rfbOf(`${R}[data-rhythm-count-anim="1"] `, ['[data-rhythm-best-diff]', '[data-rhythm-result-vs-best-gauge]'])}{will-change:transform}
${R}[data-rhythm-count-anim="1"] .rbt-stamp{animation:rfbStamp .4s var(--mh-count-ribbon,2750ms) cubic-bezier(.2,1.2,.4,1) backwards}
@media(prefers-reduced-motion:reduce){${R} .rbt-disc,${R} .rbt-disc *,${R} .rbt-disc::before,${R} .rbt-disc::after,${R} .rbt-stamp{animation:none!important}}
/* 小さい縦: 判定の行が最初から見える数を減らさないように、台と点の札を低くする */
@media(orientation:portrait) and (max-width:359px),(orientation:portrait) and (max-height:700px){
${R}{--j:86px;--w:104px}${R} [data-rhythm-result-scroll]{padding-top:7px!important}
${R} [data-rhythm-result-song-name]{font-size:16px!important}${R} [data-rhythm-result-gauge]{margin-top:4px!important}${R} [data-rhythm-result-gauge]>div:last-child{margin-top:1px!important}
${R} [data-rhythm-result-score-card]{margin-top:4px!important;padding:5px 12px 9px!important}${R} [data-rhythm-record-prev]{margin-top:0!important}${R} [data-rhythm-result-vs-best]{margin-top:0!important}${R} [data-rhythm-result-score-card] [data-rhythm-result-vs-best-gauge]{margin-top:6px!important}
${R} .rbt-stamp{width:58px;height:58px;right:12px;top:9px;border-width:2.5px;font-size:12.5px}${R} .rbt-stamp:is([data-k=fc],[data-k=ng]){font-size:11.5px}${R} .rbt-stamp:is([data-k=ae],[data-k=am]){right:8px;top:7px;width:62px;height:62px;font-size:8.8px}
${R} [data-rhythm-result-summary-judgments]{margin-top:5px!important}${R} [data-rhythm-result-ratio]{height:6px!important;margin-bottom:4px!important}
${R} [data-rhythm-result-judgment-table]{padding:3px 10px!important;font-size:12px!important}${R} [data-rhythm-result-judgment-table]>dt,${R} [data-rhythm-result-judgment-table]>dd{line-height:18px!important}${R} [data-rhythm-result-judgment-table]>dd{font-size:13px}
${R} [data-rhythm-result-combo]{padding:6px 8px!important}${R} [data-rhythm-max-combo]{font-size:30px!important}
${R} [data-rhythm-result-score-card]:not([data-new-record="1"]){display:grid!important;grid-template-columns:auto 1fr;column-gap:12px}${R} [data-rhythm-result-score-card]:not([data-new-record="1"])>:first-child,${R} [data-rhythm-result-score-card]:not([data-new-record="1"])>[data-rhythm-result-vs-best],${R} [data-rhythm-result-score-card]:not([data-new-record="1"])>p:not([data-rhythm-next-rank]){grid-column:1/-1}
${R} [data-rhythm-result-score-card]:not([data-new-record="1"])>.rbt-best{margin:2px 0 0!important;padding:0!important;border:0!important;gap:6px;justify-content:flex-start!important}${R} [data-rhythm-result-score-card]:not([data-new-record="1"])>.rbt-best>span{font-size:0}${R} [data-rhythm-result-score-card]:not([data-new-record="1"])>.rbt-best>span::before{content:"BEST";font-size:11px}
${R} [data-rhythm-result-score-card]:not([data-new-record="1"])>[data-rhythm-next-rank]{margin:2px 0 0!important;text-align:right;font-size:11px!important;white-space:nowrap}${R} [data-rhythm-result-score-card]:not([data-new-record="1"]) [data-rhythm-best-diff]{position:absolute;left:62px;top:9px;margin:0!important;font-size:10.5px!important}${R} [data-rhythm-result-score-card]:not([data-new-record="1"]) [data-rhythm-result-vs-best-mark] small{display:none}
${R} [data-rhythm-result-clear][data-cleared=false] small{font-size:10.5px!important;white-space:nowrap}${R} [data-rhythm-result-score-card][data-new-record="1"] [data-rhythm-best-diff]{right:12px;bottom:23px;font-size:14px!important}
${R} [data-rhythm-result-actions]{padding:20px 12px 5px!important}${R} [data-rhythm-result-actions] .mhg-plate.thin::before{content:none!important}${R} [data-rhythm-result-actions] .mhg-plate{min-height:50px!important;font-size:13px!important;gap:5px}${R} [data-rhythm-result-actions] .mhg-plate:not(.thin){min-height:51px!important;font-size:16px!important}}
${refreshBeatLand(`${L}{--w:calc(140px - var(--mh-sa-bottom,0px)*.85);--j:calc(var(--w)*.85)}
${L} [data-rhythm-result-scroll]{container-type:normal!important;display:grid!important;grid-template-columns:minmax(0,338px) minmax(0,1fr)!important;grid-template-rows:none!important;grid-auto-rows:auto;align-content:start!important;column-gap:14px!important;row-gap:0!important;padding:10px 14px 8px!important}
${L} [data-rhythm-result-scroll]>[data-rhythm-result-summary],${L} [data-rhythm-result-scroll] [data-rhythm-result-summary-main]{display:contents!important}
${L} [data-rhythm-result-scroll] [data-rhythm-result-song]{grid-column:1!important;grid-row:1/span 2!important;align-self:start;padding-top:calc(var(--w) + 6px)!important}
${L} [data-rhythm-result-song]::before{left:-14px;right:-4px;height:17px}
${L} .rbt-mon{right:-8px;max-width:118px}
${L} [data-rhythm-result-song-name]{font-size:18px!important;-webkit-line-clamp:1}${L} [data-rhythm-result-gauge]{margin-top:4px!important}
${L} [data-rhythm-result-scroll] [data-rhythm-result-score-card]{grid-column:2!important;grid-row:1!important;margin:0!important;padding:8px 16px 12px!important}
${L} [data-rhythm-result-score-card] [data-rhythm-result-score]{font-size:46px!important;line-height:1!important}
${L} [data-rhythm-record-prev]{margin:2px 0 0!important}
${L} [data-rhythm-result-score-card][data-new-record="1"] [data-rhythm-best-diff]{right:auto;left:178px;bottom:26px}
${L} [data-rhythm-result-score-card]:not([data-new-record="1"]){display:grid!important;grid-template-columns:auto 1fr;column-gap:18px}${L} [data-rhythm-result-score-card]:not([data-new-record="1"])>div:first-child,${L} [data-rhythm-result-score-card]:not([data-new-record="1"])>[data-rhythm-result-vs-best],${L} [data-rhythm-result-score-card]:not([data-new-record="1"])>p:not([data-rhythm-next-rank]){grid-column:1/-1}
${L} [data-rhythm-result-score-card]:not([data-new-record="1"])>.rbt-best{margin:3px 0 0!important;padding:0!important;border:0!important;gap:8px}${L} [data-rhythm-result-score-card]:not([data-new-record="1"])>[data-rhythm-next-rank]{margin:3px 0 0!important}
${L} [data-rhythm-result-score-card]:not([data-new-record="1"]) [data-rhythm-best-diff]{position:absolute;left:78px;top:9px;margin:0!important}
${L} [data-rhythm-result-vs-best]{margin-top:0!important}${L} [data-rhythm-result-vs-best-gauge]{margin-top:7px!important}${L} [data-rhythm-result-vs-best-mark] small{display:none}
${L} .rbt-stamp{right:18px;top:8px;width:62px;height:62px;font-size:14px}${L} .rbt-stamp[data-k=fc]{font-size:12.5px}${L} .rbt-stamp:is([data-k=ae],[data-k=am]){right:14px;top:6px;width:66px;height:66px;font-size:9.5px}
/* 判定と経験値は細かい行にまたがらせる(判定の高さの余りが、曲の欄のすぐ下の隙間にならないように) */
${L} [data-rhythm-result-scroll] [data-rhythm-result-summary-judgments]{grid-column:2!important;grid-row:2/span 24!important;margin:8px 0 0!important;align-self:start}
${L} [data-rhythm-result-ratio]{height:8px!important;margin-bottom:5px!important}
${L} [data-rhythm-result-judgment-table]{padding:2px 14px 3px!important;font-size:13px!important;line-height:17px!important}${L} [data-rhythm-result-judgment-table]>dt,${L} [data-rhythm-result-judgment-table]>dd{line-height:17px!important}
${L} [data-rhythm-result-scroll] [data-rhythm-result-combo]{width:40%!important;padding:6px 10px!important}
${L} [data-rhythm-max-combo]{font-size:34px!important}
${L} [data-rhythm-result-scroll]>[data-player-rank-gain]{grid-column:1!important;grid-row:3/span 23!important;display:block!important;align-self:start!important;min-height:auto!important;margin:5px 0 0!important;padding:5px 12px 6px!important}
${L} [data-player-rank-gain-add]{font-size:15px!important}${L} [data-player-rank-gain] .mh-prxb>div:first-child{align-items:center;flex-wrap:nowrap!important}
${L} [data-player-rank-gain-parts]{margin:0!important}${L} .mh-prxb-chip{font-size:11px!important}
${L} .mh-prxb-track{margin-top:3px}${L} .mh-prxb-bar{height:8px!important}
${L} [data-player-rank-xp-left]{position:absolute;right:0;top:0;margin:0!important;line-height:22px}${L} [data-player-rank-gain] .mh-prxb>div:first-child>span:last-child{display:none}
${L} [data-player-rank-gain-next]{margin-top:2px!important;white-space:nowrap}
${rfbOf(`${L} [data-rhythm-result-scroll]>`, RFB_NEWS)}{grid-column:1/-1!important;grid-row:auto!important;margin-top:8px!important}
${L} [data-rhythm-result-actions]{padding:7px 14px 7px!important}
${L} [data-rhythm-result-actions] .mhg-plate{min-height:51px!important}${L} [data-rhythm-result-actions] .mhg-plate:not(.thin){min-height:52px!important}
@container(max-width:679px){
${L} [data-rhythm-result-scroll]{--w:104px;--j:88px;grid-template-columns:minmax(0,214px) minmax(0,1fr)!important;column-gap:10px!important;padding:8px 10px 6px!important}
${L} .rbt-mon{display:none}${L} [data-rhythm-result-song-name]{font-size:15px!important}${L} [data-rhythm-result-level-row]{font-size:11px!important}
${L} [data-rhythm-result-scroll] [data-rhythm-result-score-card]{padding:6px 12px 10px!important}${L} [data-rhythm-result-score-card] [data-rhythm-result-score]{font-size:36px!important}
${L} .rbt-stamp.rbt-stamp{right:10px;top:7px;width:50px;height:50px;border-width:2px;font-size:11px}${L} .rbt-stamp.rbt-stamp[data-k=fc]{font-size:10px}${L} .rbt-stamp.rbt-stamp:is([data-k=ae],[data-k=am]){font-size:7.5px}
${L} [data-rhythm-result-score-card][data-new-record="1"] [data-rhythm-best-diff]{left:auto;right:12px;bottom:23px;font-size:14px!important}${L} [data-rhythm-result-score-card]:not([data-new-record="1"]) [data-rhythm-best-diff]{left:62px;top:7px;font-size:11px!important}
${L} [data-rhythm-result-score-card]:not([data-new-record="1"])>.rbt-best>span{font-size:0}${L} [data-rhythm-result-score-card]:not([data-new-record="1"])>.rbt-best>span::before{content:"BEST";font-size:11px}${L} [data-rhythm-result-score-card]:not([data-new-record="1"])>[data-rhythm-next-rank]{text-align:right;font-size:11px!important;white-space:nowrap}
${L} [data-rhythm-result-judgment-table]{padding-inline:9px!important;font-size:11px!important}${L} [data-rhythm-result-combo]>small:first-child{font-size:10px!important}${L} [data-rhythm-max-combo]{font-size:26px!important}
${L} [data-player-rank-gain] .mh-prxb>div:first-child>span:first-child,${L} [data-player-rank-gain-next],${L} [data-player-rank-xp-left]{display:none!important}
${L} [data-rhythm-result-actions]{padding:5px 10px!important}${L} [data-rhythm-result-actions] .mhg-plate,${L} [data-rhythm-result-actions] .mhg-plate:not(.thin){min-height:46px!important}}`, ' and (max-height:600px)')}
`; };

// ==== 入口(モード選び)の下 ====
// 上の舞台の絵(ソロライブ)はそのまま。下の4つの行き先は、同じ大きさ・同じ形の金の縁の板(2026-12-22 総点検5位「円盤の付く札と付かない札が混ざる」)。
//   左に、行き先の印を刻んだ円盤石。説明は1行だけ。フリーマッチの待っている人数は、札の上の縁にかかる小さな印(数えている間も同じ形で、数の所だけ「–」)
//   石の色だけ少しずつ変えて、4つを見分けられるようにする
const RFB_TOP_CARDS = Object.freeze({ '[data-rhythm-multi-free]': ['#71489f', 'friend', 150, 40], '[data-rhythm-mode-private]': ['#4b59a8', 'lock', 60, 20], '[data-rhythm-mode-dungeon]': ['#4a3d86', 'gate', 20, 70], '[data-rhythm-mode-ranking]': ['#7a5084', 'cup', 190, 10] });
const rfbTopVisit = (T, plate) => `${T} [data-mode-v2-hero-visitors]{position:absolute!important;z-index:2;top:2px!important;left:auto!important;right:54px;width:max-content!important;margin:0!important;padding:0!important;pointer-events:none}${T} [data-mode-v2-hero-visitors] :is([role=button],button){pointer-events:auto;min-width:34px!important}${T} [data-mode-v2-hero-visitors]>small{position:absolute;top:100%;right:4px;margin:1px 0 0!important;white-space:nowrap;text-shadow:0 0 4px #000,0 1px 3px #000}`; // 「練習中」の字は顔の列の下へ(左に並べると立ち絵の羽に重なって読めない)。下の「ソロライブ」を押せるように、字の所は通す(顔だけ押せる)
const RFB_TOP_NEWS = ['[data-rhythm-buddy-intro]', '[data-rhythm-buddy-rank-intro]'];
const rfbTopSeal = (g, size, mark) => `${g}.mhms-card{--ico:${size}px}${g}.mhms-card .mhms-ico{width:${size}px!important;height:${size}px!important;flex:0 0 ${size}px!important}${g}.mhms-card .mhms-ico::before{inset:${(size - mark) / size * 50}%!important}`;
// 小さい画面の札: 円盤石と字を小さくする。道具の列は字の長さに合わせて幅を分ける
const rfbTopSmall = (m) => { const g = `${m}[data-mode-v2-group] `; return `
${g}.mhms-card{min-height:50px!important;padding:2px 5px 7px 7px!important;column-gap:6px!important}${rfbTopSeal(g, 30, 18)}
${g}.mhms-card>span>b{font-size:15px!important}${g}.mhms-card small{font-size:10px!important}${g}[data-rhythm-multi-free]>[data-rhythm-multi-lobby-count]{top:-7px;height:17px;padding:0 6px 0 5px!important;font-size:10px!important;line-height:17px!important}${g}[data-rhythm-multi-free]>[data-rhythm-multi-lobby-count] b{font-size:12px!important;line-height:17px!important}
${m}[data-mode-v2-dock]{grid-template-columns:1.28fr 1fr .8fr 1fr 1.12fr!important;gap:3px!important}`; };
const rfbTopLow = (h) => { const m = `${h}main[data-rhythm-mode-select].mhbr-refit `; return `${m}>header{padding-top:2px!important;padding-bottom:2px!important}${m}[data-mode-v2-group]>h2{display:none!important}${m}[data-mode-v2-board]{gap:4px 8px!important}${m}[data-mode-v2-group]{grid-template-rows:1fr!important}${m}.mhbr-stage{min-height:70px}${m}.mhbr-entry-line{min-height:40px}
${rfbTopSmall(m)}${m}[data-mode-v2-group=multi] .mhms-card{padding-top:13px!important}${m}[data-rhythm-multi-free]>[data-rhythm-multi-lobby-count]{top:-3px!important}${m}[data-mode-v2-group] .mhms-card>span>b{font-size:14px!important}${m}[data-rhythm-mode-dungeon].mhms-card small{letter-spacing:-.03em}
${m}[data-rhythm-mode-session]{white-space:nowrap!important;flex-wrap:nowrap!important;column-gap:3px;font-size:9.5px}`; };
const refreshBeatTopCss = () => { const T = `${RFB_H} main[data-rhythm-mode-select]`, G = `${RFB_H}[data-mh-refresh] main[data-rhythm-mode-select] [data-mode-v2-group] `, TL = 'R main[data-rhythm-mode-select].mhbr-refit ', GL = `${TL}[data-mode-v2-group] `, COUNT = '[data-rhythm-multi-free]>[data-rhythm-multi-lobby-count]', RUN = `${RFB_H} [data-mh-view-rotation="false"] main[data-rhythm-mode-select]>header:has(>[data-rhythm-multi-quick-run])`, RUNB = RUN.replace('(>[', '(>button['); return `
${T}{background:${RFB_ST} 0 0/240px,#2a2152!important;color:#f6f0ff}${T} [data-mode-v2-body]{background:linear-gradient(#1a1436a0,#0d0a1fe0)!important}
${T}>header{background:${rfbStone('#352a63', 40, 10, '#ffffff14,#0000 40%,#0006')}!important;border-bottom:3px solid #e0ad45!important;box-shadow:0 1px 0 #6b430f,0 4px 8px #0008}
${T}>header h2{${RFB_CARVE}}${rfbOf(`${T}>header `, ['[data-rhythm-back]', '[data-rhythm-orientation-toggle]'])}{color:#efe8ff!important;${rfbPlate('#54479a', 120, 30, 'iron')}}
/* 縦で周回中: 題と「モード選び」は1行目に全部出し、周回の札は2行目(ビートランクの右)へ。「次のランクまで」の字は周回中だけしまう。長い文(追いつき中・止まった理由)の時は「ビートランク」の字もしまう。
   始め直す・再開するのボタンは題の右に2行で置く。帯の高さは変えない(390幅で札が題を「モンヒ…」に押しつぶし、「モード選び」と「次のランクまで」に重なっていた・2026-12-23 社長の実機) */
@media(orientation:portrait){${RUN}{display:grid!important;grid-template-columns:auto minmax(min-content,1fr) auto auto;gap:2px 6px!important}${RUN}>[data-rhythm-back]{grid-area:1/1/3/2}${RUN}>div:has(>[data-rhythm-orientation-toggle]){grid-area:1/4/3/5}
${RUN}>div:has(>.mhbr-title-row){display:contents}${RUN} .mhbr-title-row{grid-area:1/2/2/4;align-self:end;width:0;min-width:100%}${RUN} .mhbr-title-row+div{grid-area:2/2/3/3;margin:0}${RUN} [data-player-rank-strip]>small,${RUN}:has(>small[data-long]) .mh-prb-tag{display:none!important}
${RUN}>small[data-rhythm-multi-quick-run]{grid-area:2/3/3/4;max-width:none;padding:2px 7px;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;line-height:1.25;text-align:center;border-radius:12px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3}
${RUNB}>button[data-rhythm-multi-quick-run]{grid-area:1/3/3/4;width:62px;max-width:none;padding:2px 6px!important;line-height:1.25}${RUNB} .mhbr-title-row{grid-area:1/2/2/3}${RUNB} .mhbr-subtitle{display:none}}
@media(orientation:portrait) and (max-width:359px){${RUN} .mh-prb-tag,${RUN}:has(>small[data-long]) [role=progressbar]{display:none!important}${RUNB} .mhms-title{font-size:15px}}
${T} [data-mode-v2-group]{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:7px 8px!important}
${T} [data-mode-v2-group]>h2{grid-column:1/-1;margin:0!important;font-size:12px!important;letter-spacing:.06em;color:#ffe09a!important;text-shadow:0 1px 2px #000}
/* 4つの行き先の板 */
${G}.mhms-card{position:relative;overflow:visible!important;color:#f6f0ff!important;text-align:left;padding:6px 7px 8px 9px!important;min-height:72px!important;column-gap:9px!important;${rfbPlate('#5b4fa0', 150, 40, 'gold')}}
${Object.entries(RFB_TOP_CARDS).map(([k, [color, mark, x, y]]) => `${G}${k}.mhms-card{background:${rfbStone(color, x, y)}!important}${G}${k}.mhms-card .mhms-ico::before{-webkit-mask-image:var(--rfm-${mark})!important;mask-image:var(--rfm-${mark})!important}`).join('')}
${G}.mhms-card::after{display:none!important}${G}.mhms-card .mhms-mark{display:none!important}
${G}.mhms-card .mhms-ico{align-self:center!important;margin:0!important;border-radius:50%;background:url('images/home-refresh/ui/disc-face.webp') 50%/104% no-repeat;box-shadow:inset 0 0 0 30px #140b2e8c,0 0 0 1.5px #e0ad45,0 2px 4px #000b}
${G}.mhms-card .mhms-ico::before{background:#ffe9b0!important}${rfbTopSeal(G, 46, 27)}
${G}.mhms-card>span>b{color:#fff!important;font-style:normal!important;font-size:17px!important;line-height:1.15!important;white-space:nowrap;${RFB_CARVE}}
${G}.mhms-card small{color:#ece5ff!important;font-size:11px!important;font-weight:700!important;line-height:1.25!important;white-space:nowrap;text-shadow:0 1px 2px #000c}
/* 字が大きく出る端末では、円い印を縮めて題(フリーマッチ・プライベート)に幅を譲る。字がふつうなら縮まない(2026-12-27)。
   4つの印がそろって縮むように、どの板の題にも、長い2つの題と同じ幅を取らせる(b::after・見えない)。
   ビートクエストの横いっぱいの石(.mhbh-stone)は除く(字の幅に余裕があり、右の3体と横に並べる) */
@media(orientation:portrait){${G}.mhms-card:where(:not(.mhbh-stone)){display:grid!important;grid-template-columns:minmax(26px,var(--ico,46px)) minmax(max-content,1fr);align-content:center;align-items:center!important}${G}.mhms-card:where(:not(.mhbh-stone))>.mhms-ico{width:100%!important;height:auto!important;aspect-ratio:1}${G}.mhms-card:where(:not(.mhbh-stone))>[data-rhythm-free-people]{grid-column:1/-1;width:0!important;min-width:100%!important}${G}.mhms-card:where(:not(.mhbh-stone))>span>b::after{content:"フリーマッチ\\A プライベート";display:block;height:0;overflow:hidden;white-space:pre;visibility:hidden}}
/* いる人の行(顔と名前)。名前は 12px。縦320 は、人数の印が題にかからないよう上を空ける */
${G}[data-rhythm-free-people] [data-rhythm-beat-visitor-name]{font-size:12px!important;line-height:14px!important;color:#fff!important}${G}[data-rhythm-free-people]>small{color:#d9d0f6!important;font-size:10px!important}
/* 待っている人数の印。札の角を切る形を、印の所だけ上へ広げる */
${G}[data-rhythm-multi-free].mhms-card{clip-path:polygon(9px 0,calc(100% - 90px) 0,calc(100% - 90px) -10px,calc(100% - 9px) -10px,calc(100% - 9px) 0,100% 9px,100% calc(100% - 9px),calc(100% - 9px) 100%,9px 100%,0 calc(100% - 9px),0 9px)}
${G}${COUNT}{position:absolute!important;z-index:2;right:10px;top:-9px;display:flex!important;align-items:center;gap:3px;height:19px;padding:0 7px 0 6px!important;color:#cfc4ee!important;font-size:11px!important;line-height:19px!important;background:#120b2a!important;box-shadow:inset 0 0 0 1.5px #a98235;clip-path:${rfbCut(5)};text-shadow:none!important}
${G}${COUNT}::before{content:"";width:7px;height:7px;flex:none;border-radius:50%;background:#5d5384;box-shadow:inset 0 0 0 1px #0008}
${G}${COUNT} b{min-width:1ch;font-size:13px!important;line-height:19px!important;text-align:center;color:inherit!important;text-shadow:none!important;font-variant-numeric:tabular-nums}
${G}${COUNT}[data-on]{color:#fff!important;box-shadow:inset 0 0 0 1.5px #ffe08a}${G}${COUNT}[data-on]::before{background:#7dfb9b;box-shadow:0 0 5px #7dfb9b}
/* 出てくる動きが終わったら、札ごとの層を手放す(終わっても層が残り、角を切る形と合わせて層が 11 → 18枚に増えていた) */
${T} .mhms-in{animation-fill-mode:backwards!important}
/* 助手のひとことと、出す・出さない */
${T} [data-rhythm-mode-assistant-line]{border:0!important;border-radius:0!important;background:${RFB_INSET}!important;box-shadow:inset 0 0 0 1px #5a4d92;clip-path:${rfbCut(7)}}
${rfbOf(`${T} `, ['[data-rhythm-mode-toggle-art]', '[data-rhythm-mode-toggle-comment]'])}{border-radius:0!important;color:#efe8ff!important;font-size:11px!important;${rfbPlate('#54479a', 120, 30, 'iron')}}
${rfbOf(`${T} `, ['[data-rhythm-mode-toggle-art]', '[data-rhythm-mode-toggle-comment]'], '[aria-pressed=false]')}{color:#a79bd0!important;filter:brightness(.72)}
/* お知らせの箱(マスモンを呼べる・マスモンランキング): 沈んだ石に、印を刻んだ円盤石と板のボタン */
${rfbOf(`${T} `, RFB_TOP_NEWS)}{border:0!important;border-radius:0!important;background:${RFB_INSET}!important;box-shadow:inset 0 0 0 1.5px #a98235;clip-path:${rfbCut(9)};padding:9px 10px!important}${rfbOf(`${T} `, RFB_TOP_NEWS, '>p')}{color:#f3edff!important}
${rfbOf(`${T} `, RFB_TOP_NEWS, '>span:first-child')}{position:relative;width:36px;height:36px;flex:none;border-radius:50%;font-size:0!important;background:url('images/home-refresh/ui/disc-face.webp') 50%/104% no-repeat;box-shadow:inset 0 0 0 20px #140b2e8c,0 0 0 1.5px #e0ad45}
${rfbOf(`${T} `, RFB_TOP_NEWS, '>span:first-child::before')}{content:"";position:absolute;inset:8px;background:#ffe9b0;-webkit-mask:var(--rfm-note) center/contain no-repeat;mask:var(--rfm-note) center/contain no-repeat}${T} ${RFB_TOP_NEWS[1]}>span:first-child::before{-webkit-mask-image:var(--rfm-cup);mask-image:var(--rfm-cup)}
${rfbOf(`${T} `, RFB_TOP_NEWS, ' button:first-child')}{padding:0 12px 3px!important;color:#3a2505!important;font-size:12px!important;${rfbPlate('#d9a441', 40, 30, 'gold')}}${rfbOf(`${T} `, RFB_TOP_NEWS, ' button:last-child')}{padding:0 12px 3px!important;color:#efe8ff!important;font-size:12px!important;${rfbPlate('#54479a', 120, 30, 'iron')}}
/* 道具の列 */
${T} [data-mode-v2-dock]{gap:5px!important;border:0!important;background:none!important}
${T} [data-mode-v2-dock]>button{border:0!important;border-radius:0!important;color:#e6defc!important;background:${RFB_INSET}!important;box-shadow:inset 0 0 0 1px #5a4d92!important;clip-path:${rfbCut(6)}}
${T} [data-mode-v2-dock]>button:active,${G}.mhms-card:active{filter:brightness(.86)}
/* 出す・出さないは2行の小さい板にして、助手のひとことに幅を譲る */
${T} [data-mode-v2-hero-foot] [data-rhythm-mode-assistant-toggles]{display:grid;grid-auto-flow:column;grid-auto-columns:1fr}
/* 幅は 50px から字に合わせて伸ばし、2つを同じ幅にする(字がふつうなら 50px のまま)。50px に固定していた時は、字が大きく出る端末で「コメン／ト ON」と折れた(2026-12-27) */
${T} [data-mode-v2-hero-foot] [data-rhythm-mode-assistant-toggles]>button{width:auto!important;min-width:50px;padding:1px .22em 3px!important;line-height:1.15!important}${T} [data-mode-v2-hero-foot] [data-rhythm-mode-assistant-toggles]>button>span{display:block}
/* 縦: 下の空きは、板を伸ばして埋める(112px まで。背の低い縦は 78px まで)。空きが無ければ伸ばさない */
@media(orientation:portrait){${['[data-mode-v2-board]{min-height:100%}', '[data-mode-v2-grid]{flex:1 0 auto}', '[data-mode-v2-group]{flex:1 0 auto}', '[data-mode-v2-group] .mhms-card{height:100%}', '[data-mode-v2-group] .mhms-card{max-height:var(--cardmax,112px)}', '[data-mode-v2-group]:has([data-rhythm-free-people]) .mhms-card{max-height:none}'].map((x) => `${RFB_H} [data-mh-view-rotation="false"] main[data-rhythm-mode-select] ${x}`).join('')}}
/* 背の低い縦(320×568): 見出しを省いて詰め、6つの行き先と道具の列を最初から全部見せる */
@media(orientation:portrait) and (max-height:660px){${T}{--cardmax:78px}${T}>header{padding:4px 8px!important}${T} [data-mode-v2-group]>h2{display:none!important}${T} .mhbr-stage{height:114px}${T} .mhbr-entry-line{min-height:48px;padding-block:3px}
${rfbTopSmall(`${RFB_H}[data-mh-refresh] main[data-rhythm-mode-select] `)}
${G}.mhms-card{padding-top:5px!important;padding-bottom:6px!important}${G}[data-rhythm-multi-free].mhms-card:has([data-rhythm-free-people]){padding-top:10px!important}${G}.mhms-card>span>b{font-size:14px!important}
${T} [data-rhythm-mode-session]{white-space:nowrap!important;flex-wrap:nowrap!important;column-gap:3px;font-size:9.5px}${T} [data-mode-v2-dock]{padding-top:2px!important}}
/* 中くらいの縦(375×667): 見出しだけ省いて、4つの行き先を最初から全部見せる */
@media(orientation:portrait) and (min-height:661px) and (max-height:719px){${T} .mhbr-stage{height:158px}${T} [data-mode-v2-group]>h2{display:none!important}${G}.mhms-card{min-height:64px!important}}
/* 小さい画面で「練習中」の助手が居る時: 舞台の絵の上のふち・名前の札の左へ重ねて、高さを取らない(下に1行取ると、道具の列が隠れた。右下へ重ねると、顔が「ソロライブ」の真ん中に乗って押せなかった・2026-12-23) */
@media(orientation:portrait) and (max-height:719px){${rfbTopVisit(T, '66px')}}@media(orientation:portrait) and (max-height:660px){${rfbTopVisit(T, '50px')}}@media(orientation:landscape) and (max-height:359px){${rfbTopVisit(T, '46px')}}
/* 縦(661px 以上): 舞台の絵の高さは、見出しと下の並びを除いた「残りの高さ」で決める(画面の高さで決めると、切り欠きのある端末をホーム画面に追加した時に、道具の列が下へ隠れた・2026-12-23)。
   456 = 舞台のほかに要る高さ(ひとこと4行ぶんの余裕こみ)。上限の 27dvh は今までの高さなので、余っている端末の見え方は変わらない */
@media(orientation:portrait) and (min-height:661px){${T} [data-mode-v2-body]{container:rbttop/size}}
@container rbttop (max-height:719px){${rfbTopVisit(T, '66px')}}@container rbttop (min-height:596px){${T} .mhbr-stage{height:clamp(132px,calc(100cqh - 456px),27dvh)}}
@container rbttop (max-height:595px){${T} [data-mode-v2-group]>h2{display:none!important}${G}.mhms-card{min-height:64px!important}${T} .mhbr-stage{height:clamp(114px,calc(100cqh - 386px),27dvh)}}
/* 幅の狭い縦: 題が縁に触れないよう、円盤石と題を少し小さく */
@media(orientation:portrait) and (min-height:661px) and (max-width:384px){${rfbTopSeal(G, 40, 24)}${G}.mhms-card{column-gap:7px!important}${G}.mhms-card>span>b{font-size:16px!important}}
/* 横: セッションと道具の列を右の列へ入れる。左は絵と助手のひとこと */
${refreshBeatLand(`${TL}[data-mode-v2-board]{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1.12fr);gap:6px 10px!important;align-content:stretch;min-height:100%}
${TL}[data-mode-v2-board]>*{grid-column:1/-1;order:-1}${TL}[data-mode-v2-board]>[data-mode-v2-grid]{display:contents!important}
${TL}[data-mode-v2-solo-stage]{grid-area:auto/1/span 4/auto!important}${TL}[data-mode-v2-solo-stage]>[data-rhythm-mode-solo]{display:flex!important;flex:1 1 auto;flex-direction:column}${TL}.mhbr-stage{flex:1 1 76px;height:auto;min-height:76px}${TL}.mhbr-entry-line{flex:none;width:100%}${TL}[data-mode-v2-group]{grid-template-rows:auto 1fr;align-content:stretch!important}${rfbOf(TL, ['[data-mode-v2-group]', '[data-rhythm-mode-session]', '[data-mode-v2-dock]'])}{grid-area:auto/2/auto/auto!important;order:0}
/* ビートクエストの石がある時(社長 12/27): 右の列が1段増えるので、見出しを外して詰める。左の列は道具の列の上まで(ひとことが、送らずに見える) */
${TL}[data-mode-v2-board]:has([data-rhythm-mode-hub]) [data-mode-v2-group]>h2{display:none!important}${TL}[data-mode-v2-board]:has([data-rhythm-mode-hub]) [data-mode-v2-group]{grid-template-rows:1fr!important}${rfbTopVisit(`${TL}[data-mode-v2-board]:has([data-rhythm-mode-hub])`, '')}${TL}.mhbh-entry[data-mode-v2-group]{margin-top:5px!important}
${TL}[data-mode-v2-dock]{align-self:end;padding-top:0!important;margin:0!important}${TL}[data-rhythm-mode-session]{margin:0!important}
${GL}.mhms-card{min-height:62px!important}
${TL}[data-mode-v2-board]:has([data-rhythm-free-people]) [data-mode-v2-group]>h2{display:none!important}${TL}[data-mode-v2-board]:has([data-rhythm-free-people]) [data-mode-v2-group]{grid-template-rows:1fr!important}${TL}[data-mode-v2-board]:has([data-rhythm-free-people]) [data-rhythm-multi-free]>[data-rhythm-multi-lobby-count]{top:-4px!important}${TL}[data-mode-v2-group] [data-rhythm-multi-free].mhms-card:has([data-rhythm-free-people]){padding-top:10px!important;row-gap:3px!important}`)}
/* 背の高い横長(PC・タブレットの横)は、ゲームの器が細いまま札が縦長になる。絵の右に字を置くと題字が右で切れるので、絵の下に字を置く(2026-12-23)。道具の列は字の長さで幅を分ける */
@media(orientation:landscape) and (min-height:600px){${G}.mhms-card{flex-direction:column!important;align-items:center!important;justify-content:center!important;row-gap:8px!important;text-align:center!important}${G}.mhms-card>span.min-w-0{flex:0 0 auto!important;max-width:100%}${T} [data-mode-v2-dock]{display:flex!important}${T} [data-mode-v2-dock]>button{flex:1 1 auto!important;width:auto!important;min-width:0!important;padding-inline:3px!important;font-size:10px!important}}
/* 小さいスマホの横(667×375): 題字の右が切れるので、縦の小さい画面と同じ大きさにする */
@media(orientation:landscape) and (max-width:740px) and (min-height:360px) and (max-height:599px){${rfbTopSeal(G, 40, 24)}${G}.mhms-card{column-gap:6px!important}${G}.mhms-card>span>b{font-size:15.5px!important}${T} [data-mode-v2-dock]{display:flex!important}${T} [data-mode-v2-dock]>button{flex:1 1 auto!important;width:auto!important;min-width:0!important;padding-inline:3px!important}}
/* 背の低い横(568×320): 見出しを省く */
@media(orientation:landscape) and (max-height:359px){${rfbTopLow(RFB_H + ' ')}}@media(orientation:portrait) and (max-width:359px){${rfbTopLow(RFB_H + ' [data-mh-view-rotation="true"] ')}}
`; };

// ==== ビートランクが上がった時のお祝い ====
// 2026-12-22 総点検13位「小さな六角と絵文字の札だけ。後ろの結果の字が透ける」。時刻・音の呼び方・押すと先へ進む決まりは 43-player-rank-ui.jsx の PlayerRankUpFx のまま(ここは絵だけ)。
//   0〜0.5秒 円盤石の上で、前のランクの六角が震えて溝から光がもれる → 0.5秒 割れる → 0.75秒 溝がいっぱいに光り、1.6倍の六角が飛び出して翼が開く・光の筋 → もらった物が1つずつ台に乗る
//   石の六角は、面ごとに明るさを変えて立体に見せる(1枚の絵は足していない)。動かすのは位置・大きさ・濃さだけ
const RFB_RANK_COLORS = Object.freeze({
  1: { l: '#ffb56e', a: '#ffdcb8', b: '#e08a4a', c: '#6e3312', ray: '#ff9d5c', face: '#a9541f', cut: ['#f0b27c', '#a85a26', '#4f200a', '#7a3a14', '#cf7f42', '#ffe6cb'] },
  2: { l: '#dceaff', a: '#ffffff', b: '#b9c6d8', c: '#4c596e', ray: '#bcd4ff', face: '#74839a', cut: ['#e8eef6', '#8f9db2', '#414d60', '#5f6d82', '#b9c5d5', '#ffffff'] },
  3: { l: '#ffe27a', a: '#fff6c8', b: '#f5bb3f', c: '#85500a', ray: '#ffcf4a', face: '#d08d18', cut: ['#ffe48a', '#cc8a18', '#663a05', '#935a0d', '#f3b93a', '#fffbdc'] },
  4: { l: '#e2a6ff', a: '#f8e2ff', b: '#bb74f5', c: '#52198f', ray: '#c07bff', face: '#7f3cc4', cut: ['#e4b2ff', '#8f45d6', '#3b0c70', '#60229f', '#b973f2', '#fdeeff'] },
  5: { l: '#ffffff', a: '#ffffff', b: '#8ad2ff', c: '#4a3cc0', ray: '#ffffff', face: '#2a2168', cut: ['#ffd98a', '#8cf0a8', '#7ab8ff', '#a48bff', '#ff8fd2', '#ff9f9f'] },
});
// 翼: 根元から開く4枚の刃 [角度, 長さ]。1枚を上の面(明るい)と下の面(暗い)に分ける
const RFB_WING = [[-62, 74], [-36, 100], [-10, 116], [17, 96]];
const RefreshBeatWing = ({ side }) => <svg className={`rbu-wing ${side}`} viewBox={side === 'l' ? '-124 -100 130 152' : '-6 -100 130 152'} aria-hidden="true"><g transform={side === 'l' ? 'scale(-1 1)' : undefined}>{RFB_WING.map(([deg, len], i) => <g key={i} transform={`rotate(${deg})`} data-i={i}><path className="u" d={`M12-9L${len * 0.62}-13L${len} 0H12z`}/><path className="d" d={`M12 0H${len}L${len * 0.58} 10L12 8z`}/></g>)}</g></svg>;
const RefreshBeatHex = ({ rank, t }) => <span className="rbu-hex" data-t={t}><i/><u/><s/><b className={String(rank).length >= 3 ? 'w3' : undefined}>{rank}</b></span>;
// 「ビートP 200」「セッション券 1枚」を、名前と数に分ける。品物の絵がある物は絵、無い物は今までの印
const refreshBeatGain = (g) => { const m = /^(.+?)\s+([\d,]+.*)$/.exec(String(g.text || '')), name = m ? m[1] : String(g.text || ''); return { name, num: m ? m[2] : '', id: { 'ビートP': 'beatPoint', 'セッション券': 'session_ticket', '性格の種': 'buddy_trait_seed', 'カードパック券': 'cardPackTicket' }[name] || '' }; };
// 札の下の小さい字。角の「5ランクごと」と同じ事は書かない
const refreshBeatGainNote = (g) => String(g.note || '').replace(/^5ランクごとのおまけ(?:\((.*)\))?$/, '$1').replace(/\(ランク[\d,]+ → [\d,]+\)$/, '');
// kind … beat / card(カードランク。形・動き・時刻は同じで、色と石だけ 42-refresh-g.jsx が替える)。gains の pic … 絵の部品(品物の絵が無い物)・tag … 角の札の字
const refreshBeatRankUp = ({ kind = 'beat', stage, next, from, to, tierFrom, tierTo, tierUp, list, gainStart, label }) => { ensureRefreshBeatCss(); return (
  <div data-player-rank-up-fx={kind} data-player-rank-up-fx-stage={stage} data-t={tierTo.t} data-up={tierUp ? '1' : undefined} data-n={Math.min(5, list.length)} className={`mh-prfx rbu ${stage}`} role="dialog" aria-modal="true"
    aria-label={`${label}が${to}に上がりました`} tabIndex={0} onClick={next} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); next(); } }}>
    <i className="rbu-rays" aria-hidden="true"><i/></i>
    <div className="rbu-stage">
      <div className="rbu-emblem" aria-hidden="true">
        <i className="rbt-disc" data-t="up"><i className="rbt-base"/><i className="rbt-rim"/><i className="rbt-turn"><i className="rbt-face"/><i className="rbt-lit"/></i></i>
        <RefreshBeatWing side="l"/><RefreshBeatWing side="r"/>
        <i className="rbu-ring"/><i className="rbu-ring two"/><i className="rbu-chips"/><i className="rbu-sparks"/><i className="rbu-sparks two"/>
        <span className="rbu-old l"><RefreshBeatHex rank={from} t={tierFrom.t}/></span><span className="rbu-old r"><RefreshBeatHex rank={from} t={tierFrom.t}/></span>
        <span className="rbu-new"><RefreshBeatHex rank={to} t={tierTo.t}/></span>
      </div>
      <div className="rbu-title">RANK UP!</div>
      <div className="rbu-kind">{label}<b>{from}</b><i aria-hidden="true"/><b>{to}</b></div>
      {tierUp && <div className="rbu-band">{`${tierTo.name}に昇格!`}</div>}
      {list.length > 0 && <ul className="rbu-gains" aria-label="もらった物">{list.map((g, i) => { const it = refreshBeatGain(g); return (
        <li key={i} className={`mh-prfx-gain rbu-gain${g.bonus ? ' bonus' : ''}`} style={{ '--d': `${gainStart + i * 0.35}s` }}>
          {(g.tag || g.bonus) && <em>{g.tag || '5ランクごと'}</em>}
          <span className="pic" aria-hidden="true">{g.pic ? g.pic : it.id && itemMarkOf(it.id) ? <ItemSeal id={it.id}/> : cardIconNode(g.icon, 40)}</span>
          <span className="txt"><small>{it.name}</small>{it.num && <b>{it.num}</b>}{refreshBeatGainNote(g) && <u style={JA_WRAP_STYLE}>{jaWrap(refreshBeatGainNote(g))}</u>}</span>
        </li>); })}</ul>}
    </div>
    <div className="rbu-hint">{stage === 'play' ? '押すと先へ' : '押すと閉じる'}</div>
    <i className="rbu-flash" aria-hidden="true"/>
  </div>); };
const RFB_HEX = 'polygon(50% 0,100% 18%,100% 70%,50% 100%,0 70%,0 18%)';
// 飛び散る光の粒(1つの点の影だけで描く。[横, 縦, 大きさ])
const rfbDots = (n, r0, r1, colors, seed, k = 1) => Array.from({ length: n }, (_, i) => { const a = (i * 137.5 + seed) * Math.PI / 180, r = r0 + ((i * 7 + seed) % 10) / 10 * (r1 - r0); return `${Math.round(Math.cos(a) * r)}px ${Math.round(Math.sin(a) * r)}px 0 ${((i * 3 + seed) % 4 - 1) * k}px ${colors[i % colors.length]}`; }).join(',');
const refreshBeatRankUpCss = () => { const U = `${RFB_H} .rbu.mh-prfx`, P = `${U}.play`, D = `${U}.done`; return `
${U}{--h:clamp(96px,min(40cqw,18.5cqh),190px);--cy:37cqh;background:#0b0720;overflow:hidden;color:#fff}
${U}::before{content:"";position:absolute;inset:0;background:radial-gradient(70cqmax 46cqmax at 50% var(--cy),color-mix(in srgb,var(--ray) 46%,#1d1145),#1d1145 46%,#0b0720 100%)}
${Object.entries(RFB_RANK_COLORS).map(([t, c]) => `${U}[data-t="${t}"]{--l:${c.l};--a:${c.a};--b:${c.b};--c:${c.c};--ray:${c.ray}}${U} .rbu-hex[data-t="${t}"]{--fc:${c.face};--ink:${c.c};--cut:conic-gradient(from 0deg at 50% 47%,${c.cut[0]} 0 57.5deg,${c.cut[1]} 57.5deg 117.5deg,${c.cut[2]} 117.5deg 180deg,${c.cut[3]} 180deg 242.5deg,${c.cut[4]} 242.5deg 302.5deg,${c.cut[5]} 302.5deg)}`).join('')}
${U}[data-n="4"],${U}[data-n="5"]{--cy:26cqh;--pic:48px}${U}[data-n="4"] .rbu-gain,${U}[data-n="5"] .rbu-gain,${U}[data-n="3"] .rbu-gain{padding-top:18px}
/* 光の筋。外側で開き、内側はゆっくり回って止まる(回り続けると、終わった後も大きい面を重ねたままになる) */
${U} .rbu-rays{position:absolute;left:50%;top:var(--cy);width:640px;height:640px;margin:-320px 0 0 -320px;opacity:.95}
${U} .rbu-rays>i{position:absolute;inset:0;border-radius:50%;background:repeating-conic-gradient(from 0deg,color-mix(in srgb,var(--ray) 62%,#0000) 0 5deg,#0000 5deg 15deg,color-mix(in srgb,var(--ray) 34%,#0000) 15deg 18deg,#0000 18deg 30deg);-webkit-mask:radial-gradient(closest-side,#000 24%,#0009 52%,#0000);mask:radial-gradient(closest-side,#000 24%,#0009 52%,#0000);transform:rotate(34deg)}
${U}[data-t="5"] .rbu-rays>i{background:repeating-conic-gradient(from 0deg,#ff8fa08c 0 5deg,#0000 5deg 15deg,#ffe08a80 15deg 20deg,#0000 20deg 30deg,#a0f5b080 30deg 35deg,#0000 35deg 45deg,#8ad2ff8c 45deg 50deg,#0000 50deg 60deg,#d0a8ff8c 60deg 65deg,#0000 65deg 72deg)}
${U} .rbu-stage{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding:calc(var(--cy) - var(--h)*.95) 14px 44px;overflow:hidden auto;scrollbar-width:none}
${U} .rbu-emblem{position:relative;flex:none;width:calc(var(--h)*1.9);height:calc(var(--h)*1.9);margin-bottom:calc(var(--h)*-.2)}
/* 円盤石: 溝と縁の光は、上がったランクの色 */
${U} .rbt-disc{--w:calc(var(--h)*1.9);--lit:var(--l);--rc:var(--b);--rg:color-mix(in srgb,var(--ray) 60%,#0000);--lx:50%;left:0;top:0;z-index:0}${rfbOf(`${U} `, ['.rbu-old', '.rbu-new'])}{z-index:2}${rfbOf(`${U} `, ['.rbu-wing', '.rbu-ring'])}{z-index:1}${rfbOf(`${U} `, ['.rbu-chips', '.rbu-sparks'])}{z-index:3}
${U} .rbt-disc::before{background:radial-gradient(circle,#10091cb0 0,#10091c70 34%,#10091c00 52%)}
${rfbOf(`${U} `, ['.rbt-lit', '.rbt-rim'])}{opacity:1}${U}[data-t="5"] .rbt-lit{background:${RFB_RAINBOW}}
/* 六角: 外は6つの面、その内側に彫った石 */
${U} .rbu-hex{position:relative;display:block;width:var(--h);height:calc(var(--h)*1.11);filter:drop-shadow(0 calc(var(--h)*.05) 0 #0009)}
${rfbOf(`${U} .rbu-hex>`, ['i', 'u', 's'])}{position:absolute;inset:0;display:block;clip-path:${RFB_HEX};background:var(--cut);text-decoration:none}
${U} .rbu-hex>i::after{content:"";position:absolute;inset:8.2%;clip-path:${RFB_HEX};background:#0b0514b8}
${U} .rbu-hex>u{inset:10%;background:radial-gradient(90% 60% at 34% 16%,#ffffff8c,#fff0 70%),linear-gradient(#0000 40%,#0000005c),${RFB_ST} 30px 20px/200px,linear-gradient(var(--fc),var(--fc))}
${U} .rbu-hex>s{background:none}${U} .rbu-hex>s::before{content:"";position:absolute;inset:-10% 0;width:34%;transform:translateX(-190%) skewX(-18deg);background:linear-gradient(90deg,#fff0,#ffffffb8,#fff0)}
${U} .rbu-hex>b{position:absolute;inset:-3% 0 3%;display:flex;align-items:center;justify-content:center;font-size:calc(var(--h)*.56);font-weight:900;line-height:1;letter-spacing:-.05em;color:#fff;-webkit-text-stroke:calc(var(--h)*.075) var(--ink);paint-order:stroke fill;text-shadow:0 calc(var(--h)*.03) 0 var(--ink)}${U} .rbu-hex>b.w3{font-size:calc(var(--h)*.42)}
${rfbOf(`${U} `, ['.rbu-old', '.rbu-new'])}{position:absolute;left:calc(50% - var(--h)*.5);top:calc(50% - var(--h)*.555)}
${U} .rbu-old.l{clip-path:polygon(-10% -10%,54% -10%,41% 34%,57% 52%,44% 110%,-10% 110%)}${U} .rbu-old.r{clip-path:polygon(54% -10%,110% -10%,110% 110%,44% 110%,57% 52%,41% 34%)}
/* 翼 */
${U} .rbu-wing{position:absolute;top:calc(50% - var(--h)*.8);width:calc(var(--h)*.94);height:calc(var(--h)*1.1);overflow:visible;transform-origin:4% 66%}${U} .rbu-wing.r{left:calc(50% + var(--h)*.33)}${U} .rbu-wing.l{right:calc(50% + var(--h)*.33);transform-origin:96% 66%}
${U} .rbu-wing path{stroke:#1a0d2ecc;stroke-width:1.6;stroke-linejoin:round}${U} .rbu-wing .u{fill:var(--a)}${U} .rbu-wing .d{fill:var(--b)}${U} .rbu-wing [data-i="0"] .d,${U} .rbu-wing [data-i="3"] .d{fill:var(--c)}${U} .rbu-wing [data-i="0"] .u,${U} .rbu-wing [data-i="3"] .u{fill:var(--b)}
${U}[data-t="5"] .rbu-wing [data-i="0"] .u{fill:#ff9fc0}${U}[data-t="5"] .rbu-wing [data-i="1"] .u{fill:#ffe08a}${U}[data-t="5"] .rbu-wing [data-i="2"] .u{fill:#a0f5b0}${U}[data-t="5"] .rbu-wing [data-i="3"] .u{fill:#8ad2ff}
/* 広がる輪・石のかけら・光の粒 */
${rfbOf(`${U} `, ['.rbu-ring', '.rbu-chips', '.rbu-sparks'])}{position:absolute;left:50%;top:50%;opacity:0;pointer-events:none}
${U} .rbu-ring{width:calc(var(--h)*1.5);height:calc(var(--h)*1.5);margin:calc(var(--h)*-.75) 0 0 calc(var(--h)*-.75);border-radius:50%;border:5px solid var(--a)}
${U} .rbu-chips{width:6px;height:6px;box-shadow:${rfbDots(18, 24, 64, ['#c98f5c', '#8a5b34', '#ffe2a0'], 3)}}
${U} .rbu-sparks{width:2px;height:2px;margin:-1px;box-shadow:${rfbDots(34, 34, 92, ['#fff', '#ffe08a', '#ffc45c', 'var(--l)'], 5, 0.5)}}${U} .rbu-sparks.two{box-shadow:${rfbDots(30, 22, 74, ['#fff6cf', 'var(--a)', '#ffe08a'], 2, 0.35)}}
/* 題 */
${U} .rbu-title{position:relative;z-index:1;flex:none;font-size:clamp(28px,calc(var(--h)*.37),70px);font-weight:900;font-style:italic;line-height:1.12;letter-spacing:.02em;white-space:nowrap;padding:0 .12em;color:#0000;background:linear-gradient(#fffdf0 12%,#ffe58c 42%,#e59a1c 55%,#ffd566 72%,#fff3c0);-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 1px 0 #7a4408) drop-shadow(0 3px 0 #4d2703) drop-shadow(0 4px 5px #000a)}
${U} .rbu-kind{flex:none;display:flex;align-items:center;gap:8px;margin-top:4px;padding:3px 16px 5px;font-size:clamp(12px,calc(var(--h)*.095),16px);font-weight:900;line-height:1.3;color:#e6dcff;background:#120b2a;box-shadow:inset 0 0 0 1.5px #a98235;clip-path:${rfbCut(7)}}
${U} .rbu-kind b{font-size:1.3em;line-height:1;color:#fff}${U} .rbu-kind b:last-child{font-size:1.55em;color:var(--a)}${U} .rbu-kind i{width:.72em;height:.86em;background:#ffd65c;clip-path:polygon(0 0,100% 50%,0 100%)}
${U} .rbu-band{flex:none;align-self:stretch;margin:9px -14px 0;padding:6px 0 7px;text-align:center;font-size:clamp(16px,calc(var(--h)*.15),26px);font-weight:900;line-height:1.2;color:#fff;-webkit-text-stroke:4px #1a0d2e;paint-order:stroke fill;background:linear-gradient(90deg,#0000,color-mix(in srgb,var(--c) 90%,#0000) 16% 84%,#0000)}
/* もらった物: 品物の絵を主役にした、石の台 */
${U} .rbu-gains{flex:none;list-style:none;margin:12px 0 0;padding:0;display:flex;flex-wrap:wrap;justify-content:center;gap:8px;width:100%;max-width:560px}
${U} .rbu-gain{position:relative;box-sizing:border-box;flex:0 1 calc(50% - 4px);max-width:190px;display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 6px 10px;text-align:center;opacity:1;${rfbPlate('#43357e', 60, 20, 'gold')}}
${U}[data-n="3"] .rbu-gain,${U}[data-n="5"] .rbu-gain{flex-basis:calc(33.33% - 6px)}
${U} .rbu-gain.bonus{background:${rfbStone('#7a5a9c', 150, 40)}!important;box-shadow:none!important}
${U} .rbu-gain .pic{display:block;width:var(--pic,clamp(44px,calc(var(--h)*.46),76px));height:var(--pic,clamp(44px,calc(var(--h)*.46),76px));margin-bottom:-5px;background:radial-gradient(closest-side,#ffe9a066,#ffe9a000)}${U} .rbu-gain .pic .mhr-item{display:block;width:100%;height:100%;flex:none}${U} .rbu-gain .pic img{width:100%;height:100%;object-fit:contain;transform:translate(7%,4%)}
${U} .rbu-gain .txt{display:block;min-width:0}${U} .rbu-gain small{display:block!important;font-size:12px;font-weight:900;line-height:1.25;color:#efe8ff}${U} .rbu-gain b{font-size:22px;line-height:1.1;color:#ffe58c;text-shadow:0 2px 0 #1a0d2e;white-space:nowrap}
${U} .rbu-gain u{display:block;margin-top:2px;font-size:10px;font-weight:700;line-height:1.3;text-decoration:none;color:#cfc3f2}
${U} .rbu-gain em{position:absolute;left:0;top:0;padding:1px 9px 2px 7px;font-size:10px;font-weight:900;font-style:normal;line-height:1.4;color:#3a2505;background:#ffd65c;clip-path:polygon(0 0,100% 0,calc(100% - 7px) 100%,0 100%)}
${U} .rbu-hint{position:absolute;left:0;right:0;bottom:max(12px,var(--mh-sa-bottom,0px));text-align:center;font-size:13px;font-weight:900;color:#f3edff;text-shadow:0 1px 3px #000}
${U} .rbu-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
/* 背の低い縦(320×568) */
@container (orientation:portrait) and (max-height:620px){${U} .rbu-stage{--h:104px;padding-bottom:30px}${U}[data-n="4"],${U}[data-n="5"]{--cy:19.5cqh;--pic:36px}${U}[data-n="4"] .rbu-stage,${U}[data-n="5"] .rbu-stage{--h:80px}${U}[data-n] .rbu-gain{padding:5px 4px 8px}${U}[data-n="4"] .rbu-gain,${U}[data-n="5"] .rbu-gain{padding-top:16px}${U} .rbu-gains{margin-top:8px;gap:6px}${U} .rbu-gain b{font-size:18px}${U}[data-n="4"] .rbu-gain u,${U}[data-n="5"] .rbu-gain u{display:none}${U} .rbu-hint{bottom:4px;font-size:12px}}
/* 高さ621〜720(iPhone SE など)で、もらった物が4つ以上: 札の下の段に「押すと閉じる」が重なっていた。印を小さくして、下に1行ぶん空ける */
@container (orientation:portrait) and (min-height:620.1px) and (max-height:720px){${U}:is([data-n="4"],[data-n="5"]){--cy:22cqh;--pic:38px}${U}:is([data-n="4"],[data-n="5"]) .rbu-stage{--h:92px;padding-bottom:34px}${U}:is([data-n="4"],[data-n="5"]) .rbu-gains{margin-top:8px;gap:7px}${U}:is([data-n="4"],[data-n="5"]) .rbu-hint{bottom:max(6px,var(--mh-sa-bottom,0px))}}
/* 横: 印・題・もらった物を、まん中に縦に並べる */
@container (orientation:landscape) and (max-height:520px){${U}[data-n]{--cy:29cqh}${U}[data-n="4"],${U}[data-n="5"]{--cy:28.5cqh}${U} .rbu-stage{--h:clamp(84px,27cqh,140px);padding-bottom:24px}${U} .rbu-emblem{margin-bottom:calc(var(--h)*-.42)}${U} .rbu-title{font-size:calc(var(--h)*.4)}${U} .rbu-kind{margin-top:1px;padding:1px 14px 3px}
${U} .rbu-band{margin-top:5px;padding:3px 0 4px}${U} .rbu-gains{margin-top:7px;max-width:740px;flex-wrap:nowrap;gap:7px}${U}[data-n] .rbu-gain{--pic:46px;flex:0 1 250px;max-width:none;flex-direction:row;gap:6px;padding:3px 10px 7px;text-align:left}${U}[data-n] .rbu-gain .pic{margin:0}${U}[data-n="4"] .rbu-gain,${U}[data-n="5"] .rbu-gain{--pic:40px;padding:13px 6px 7px;gap:4px}${U}[data-n] .rbu-gain small{white-space:nowrap}${U}[data-n="5"] .rbu-gain small{font-size:11.5px;letter-spacing:-.03em}${U} .rbu-gain b{font-size:19px}
${U}[data-n="3"] .rbu-gain u,${U}[data-n="4"] .rbu-gain u,${U}[data-n="5"] .rbu-gain u{display:none}${U} .rbu-hint{bottom:max(5px,var(--mh-sa-bottom,0px));font-size:12px}}
@container (orientation:landscape) and (max-height:345px){${U} .rbu-stage{padding-bottom:20px}${U}[data-n] .rbu-gain{--pic:36px;flex-basis:200px;padding:2px 7px 6px;gap:4px}${U}[data-n="4"],${U}[data-n="5"]{--cy:24cqh}${U}[data-n="4"] .rbu-stage,${U}[data-n="5"] .rbu-stage{--h:74px}${U}[data-n="4"] .rbu-gain,${U}[data-n="5"] .rbu-gain{--pic:28px;flex-direction:column;gap:0;padding:14px 3px 7px;text-align:center}${U} .rbu-gain u{display:none}${U} .rbu-gain b{font-size:16px}${U} .rbu-gain small{font-size:11px}${U} .rbu-hint{font-size:11px;bottom:4px}}
/* 動き */
${P}{animation:rbuIn .18s ease-out}
${P} .rbt-lit,${P} .rbt-rim{animation:rbuLeak .95s linear both}${P} .rbu-old .rbu-hex{animation:rbuShake .5s ease-in both}${P} .rbu-old.l{animation:rbuBreakL .42s cubic-bezier(.3,.1,.7,1) .5s both}${P} .rbu-old.r{animation:rbuBreakR .42s cubic-bezier(.3,.1,.7,1) .5s both}
${P} .rbu-chips{animation:rbuBurst .6s cubic-bezier(.1,.7,.3,1) .5s both}${P} .rbu-new{animation:rbuPop .55s cubic-bezier(.2,1.5,.4,1) .75s both}${P} .rbu-rays{animation:rbuRays .8s cubic-bezier(.1,.8,.3,1) .75s both}${P} .rbu-rays>i{animation:rbuTurn 3.8s cubic-bezier(.2,.6,.4,1) .75s both}
${P} .rbu-ring{animation:rbuRing .75s ease-out .75s}${P} .rbu-ring.two{animation-delay:.92s;animation-duration:.95s}${P} .rbu-sparks{--s:2.6;animation:rbuBurst 1.25s cubic-bezier(.1,.7,.3,1) .75s both}${P} .rbu-sparks.two{--s:3.6;animation-duration:1.7s;animation-delay:.8s}
${P} .rbu-wing.r{animation:rbuWingR .5s cubic-bezier(.2,1.5,.4,1) .9s both}${P} .rbu-wing.l{animation:rbuWingL .5s cubic-bezier(.2,1.5,.4,1) .9s both}
${P} .rbu-title{animation:rbuSlam .38s cubic-bezier(.2,.9,.3,1) .9s both}${P} .rbu-kind{animation:mhPrfxFade .3s ease-out 1.15s both}${P} .rbu-band{animation:mhPrfxBand .5s ease-out 1.3s both}${P} .rbu-gain{animation:rbuLand .42s cubic-bezier(.3,1.3,.5,1) var(--d) both}
${P} .rbu-flash{animation:rbuFlash .5s ease-out .72s}${U}[data-up].play .rbu-flash{--f:.92;animation-duration:.7s}
${rfbOf(`${U} .rbu-new `, ['.rbu-hex>s::before'])}{animation:rbuShine 4.6s ease-in-out 1.7s infinite!important}
${rfbOf(`${D} `, ['.rbu-old', '.rbu-ring', '.rbu-chips', '.rbu-sparks', '.rbu-flash'])}{display:none}
@keyframes rbuIn{from{opacity:0}}
@keyframes rbuLeak{0%{opacity:0}50%{opacity:.75}56%{opacity:.35}80%{opacity:1}}
@keyframes rbuShake{0%{transform:none}15%{transform:translate(-3px,1px) rotate(-2deg)}30%{transform:translate(4px,-1px) rotate(2deg)}45%{transform:translate(-5px,0) rotate(-3deg)}60%{transform:translate(6px,1px) rotate(4deg) scale(1.03)}75%{transform:translate(-7px,-1px) rotate(-4deg) scale(1.05)}90%{transform:translate(6px,0) rotate(4deg) scale(1.08)}100%{transform:scale(1.1)}}
@keyframes rbuBreakL{0%{transform:none;opacity:1}100%{transform:translate(-96px,70px) rotate(-46deg) scale(.8);opacity:0}}
@keyframes rbuBreakR{0%{transform:none;opacity:1}100%{transform:translate(96px,70px) rotate(46deg) scale(.8);opacity:0}}
@keyframes rbuBurst{0%{opacity:0;transform:scale(.3) rotate(20deg)}12%{opacity:1}60%{opacity:1}100%{opacity:0;transform:scale(var(--s,2.1)) rotate(45deg)}}
@keyframes rbuPop{0%{opacity:0;transform:scale(.25)}30%{opacity:1}100%{opacity:1;transform:none}}
@keyframes rbuRays{0%{opacity:0;transform:scale(.15)}100%{opacity:.95;transform:none}}
@keyframes rbuTurn{from{transform:none}to{transform:rotate(34deg)}}
@keyframes rbuRing{0%{opacity:1;transform:scale(.45)}100%{opacity:0;transform:scale(2.7)}}
@keyframes rbuWingR{0%{opacity:0;transform:rotate(64deg) scale(.3)}100%{opacity:1;transform:none}}
@keyframes rbuWingL{0%{opacity:0;transform:rotate(-64deg) scale(.3)}100%{opacity:1;transform:none}}
@keyframes rbuSlam{0%{opacity:0;transform:scale(2.4)}60%{opacity:1;transform:scale(.94)}100%{opacity:1;transform:none}}
@keyframes rbuLand{0%{opacity:0;transform:translateY(-46px) scale(1.18)}70%{opacity:1;transform:translateY(3px) scale(1.02,.97)}100%{opacity:1;transform:none}}
@keyframes rbuFlash{0%{opacity:var(--f,.6)}28%{opacity:calc(var(--f,.6)*.4)}60%{opacity:calc(var(--f,.6)*.1)}100%{opacity:0}}
@keyframes rbuShine{0%{transform:translateX(-190%) skewX(-18deg)}22%,100%{transform:translateX(420%) skewX(-18deg)}}
@media(prefers-reduced-motion:reduce){${U} .rbu-new .rbu-hex>s::before{animation:none!important}}
`; };

// ==== ランキング(この曲・総合・週間・イベント・マスモン・ビートランク) ====
// 順位の数字を円盤石に刻む。1位は金の縁の大きい板、2位と3位は鉄の縁の板、4位から下は線だけの行。自分の行は明るい石に金の印
// 順位の名前。長い名前を「…」で切らずに、置ける幅へ字の大きさを合わせる(10px まで)。--n は全角で数えた長さ。
// 幅は容れ物の幅(cqw)から出すので、画面を回した時も測り直しが要らない
const rbtNameWidth = (text) => { let n = 0; for (const c of String(text || '')) n += /[\x20-\x7e\uff61-\uff9f]/.test(c) ? 0.68 : 1; return Math.max(1, Math.ceil(n * 10) / 10); };
const RbtFit = ({ children }) => <span className="rbt-fit" style={{ '--n': rbtNameWidth(Array.isArray(children) ? children.join('') : children) }}>{children}</span>;
// 順位がまだ無い時・準備中・読み込めない時(2026-12-22 総点検18位「字だけで、下が空いたまま」)。円盤石の台に乗ったモンスター + 一言 + 次にすること(あれば金の板1つ)を、まん中にまとめる
const RefreshBeatEmpty = ({ mon = 'mocchi', title, note = '', act = '', onAct = null, dim = false, children = null, ...rest }) => <div {...rest} className="rbt-empty" data-dim={dim ? '1' : undefined}>
  <span className="stand" aria-hidden="true"><i className="rbt-disc" data-t="no"><i className="rbt-base"/></i><span><img src={`images/monster-icons/face/${mon}.png`} alt="" draggable={false} decoding="async"/></span></span>
  <b style={JA_WRAP_STYLE}>{jaWrap(title)}</b>{note && <p style={JA_WRAP_STYLE}>{jaWrap(note)}</p>}{children}{onAct && <button type="button" className="rbt-go" data-rbt-empty-go onClick={onAct}>{act}</button>}
</div>;
const refreshBeatRankCss = () => { const E = `${RFB_H}[data-mh-refresh] .rbt-empty.rbt-empty`, EV = ['.rbt-es', '.rbt-et'], P = `${RFB_H} main[data-rhythm-ranking] `, Y = `${RFB_H} [data-rhythm-mode-ranking-layer]`, W = `${RFB_H} .rbt-line`, DISC = "url('images/home-refresh/ui/disc-face.webp')",
  LI = ['[data-rhythm-ranking-list]>li', '[data-rhythm-total-list]>li', '[data-rhythm-event-list]>li'], B = '[data-rhythm-buddy-ranking-row="', K = '[data-player-rank-board=beat]>ol:first-of-type>[data-player-rank-row]';
  const top = (n, tail = '') => rfbOf(`${RFB_H} `, [...LI.map((l) => `${l}:nth-child(${n})>.rbt-line`), `.rbt-buddy${B}${n}"]`, `${K}:nth-child(${n})`], tail);
  const no = (n) => rfbOf(`${RFB_H} `, [...LI.map((l) => `${l}:nth-child(${n}) .rbt-no`), `.rbt-buddy${B}${n}"]>.rbt-no`, `${K}:nth-child(${n})>b`]);
  const TAB = ['[data-rhythm-ranking-tab]', '[data-rhythm-event-phase]', '[data-rhythm-event-division]', '[data-rhythm-buddy-ranking-tab]', '[data-rhythm-buddy-ranking-friends]', '[data-rhythm-mode-ranking-tab]'], ON = ['[data-rhythm-ranking-tab][data-rbt-on]', '[data-rhythm-event-phase][data-rhythm-event-phase-active]', '[data-rhythm-event-division][data-rbt-on]', '[data-rhythm-buddy-ranking-tab][data-rbt-on]', '[data-rhythm-buddy-ranking-friends][aria-pressed=true]', '[data-rhythm-mode-ranking-tab][aria-pressed=true]'];
  const landCard = (n) => { const S = LI[0] + n, T = LI[1] + n; return `${rfbOf('R ', [`${S}>.rbt-line.rbt-gd`, `${S}>.rbt-line>.rbt-gd`])}{grid-template-columns:42px 34px minmax(0,1fr) 0 30px;gap:0 7px!important}R ${T}>.rbt-tot{grid-template-columns:42px 34px minmax(0,1fr) auto;gap:0 7px!important}
R ${S} .rbt-no,R ${T} .rbt-no{grid-row:1/4}${rfbOf('R ', [`${S} .rbt-gd>.shrink-0`, `${S}>.rbt-gd>.shrink-0`, `${T}>.rbt-tot>.shrink-0`])}{grid-row:1/4}R ${S} .rbt-pt>p:first-child,R ${T} .rbt-pt>p:first-child{grid-area:2/3/3/5!important;justify-self:start!important;margin:0!important;font-size:19px!important}
R ${S} .rbt-who>p:first-child{grid-column:3/6!important}R ${S} .rbt-who>p:last-child,R ${T} .rbt-who>p:last-child{grid-area:3/3/4/4!important}R ${S} .rbt-pt>p:last-child{grid-row:2/4!important}R ${T} .rbt-pt>p:last-child{grid-area:3/4/4/5!important}R ${T} .rbt-who>p:first-child{grid-column:3/5!important;padding-right:0}`; };
  // マスモンの行の狭い形: 名前とブリーダー名に、行の残りの幅をぜんぶ使う
  const buddyNarrow = (n, head = `${RFB_H} `) => { const S = `${head}.rbt-buddy[data-rhythm-buddy-ranking-row]${n}`; return `${S}{display:grid!important;grid-auto-rows:max-content;align-content:center;grid-template-columns:36px 54px minmax(0,1fr) auto auto!important;gap:0 5px!important}${S}>.rbt-no{grid-area:1/1/5/2}${S}>.h-11{grid-area:1/2/5/3;align-self:center;margin-top:-6px}${S}>.shrink-0:not(.rbt-no){grid-area:1/2/5/3;z-index:1;align-self:end;justify-self:end;filter:drop-shadow(0 1px 2px #000)}
${S}>.min-w-0,${S}>b:last-child{display:contents}${S}>.min-w-0>b{grid-area:1/3/2/6}${S}>.min-w-0>small{grid-area:2/3/3/6}${S}>b:last-child>span{color:#ffe09a;font-size:17px;line-height:1.1}`; };
  const buddyCard = (n) => { const S = `R .rbt-buddy[data-rhythm-buddy-ranking-row]${n}`; return `${buddyNarrow(n, 'R ')}${S}{min-height:76px}${S}>b:last-child>span{grid-area:3/3/4/4;text-align:left}${S}>b:last-child>small{grid-area:3/4/4/5;align-self:center}${S}>.min-w-0>small:last-child{grid-area:4/3/5/6}`; };
  return `
${rfbOf(`${RFB_H} `, ['main[data-rhythm-ranking]', '[data-rhythm-mode-ranking-layer]'])}{background:${RFB_ST} 0 0/240px,#2a2152!important;color:#f6f0ff}
${rfbOf(`${RFB_H} `, ['[data-rhythm-ranking-scroll]', '[data-rhythm-buddy-ranking]', '[data-rhythm-beat-rank-ranking]'])}{background:linear-gradient(#1a1436b8,#0d0a1fe6)!important}
${Y} main[data-rhythm-ranking]{background:none!important}
/* 開いている間は、下に隠れている入口を描かない(立ち絵の canvas が、送るたびに毎コマ手間をかけていた) */
${RFB_H} main[data-rbt-hub]>[data-mode-v2-body]{visibility:hidden}
/* 見出し・戻る・更新・タブ */
${P.trim()}>header{background:${rfbStone('#352a63', 40, 10, '#ffffff14,#0000 40%,#0006')}!important;border-bottom:3px solid #e0ad45!important;box-shadow:0 1px 0 #6b430f,0 4px 8px #0008}
${P.trim()}>header>h2{${RFB_CARVE}}
${rfbOf(`${RFB_H} `, ['main[data-rhythm-ranking]>header>button', '[data-rhythm-buddy-ranking-back]', '[data-rhythm-beat-rank-ranking] button[aria-label="戻る"]'])}{min-height:44px!important;min-width:44px;padding:0 9px 3px!important;color:#efe8ff!important;font-size:11px;${rfbPlate('#54479a', 120, 30, 'iron')}}
${P}[data-rhythm-ranking-refresh]{margin-left:auto!important}${P}[data-rhythm-ranking-refresh]>span{font-size:12px;font-weight:900}
${P}[data-rhythm-ranking-tabs]{gap:5px!important;padding:6px 10px!important;border:0!important;background:#120c28!important}
${rfbOf(`${RFB_H} `, TAB)}{border:0!important;border-radius:0!important;color:#bdb0e4!important;background:${RFB_INSET}!important;box-shadow:inset 0 0 0 1px #4f4386!important;clip-path:${rfbCut(7)}}
${rfbOf(`${RFB_H} `, ON)}{color:#fff!important;text-shadow:0 1px 2px #000c;${rfbPlate('#7a69c4', 30, 20, 'sel')}}
${Y} [data-rhythm-mode-ranking-tabs]{gap:6px!important;padding-top:8px!important;border:0!important;border-top:3px solid #e0ad45!important;background:${rfbStone('#352a63', 40, 10, '#ffffff14,#0000 40%,#0006')}!important}
/* この曲: ジャケットの後ろから円盤石がのぞく */
${P}[data-rhythm-ranking-song-head]{--s:clamp(64px,min(28vw,22vh),120px);position:relative;border:0!important;border-radius:0!important;background:none!important;padding:2px 0 6px!important;margin-bottom:4px!important}
${P}[data-rhythm-ranking-song-head]::before{content:"";position:absolute;left:calc(var(--s)*.48);top:calc(2px + var(--s)*.04);width:calc(var(--s)*.92);height:calc(var(--s)*.92);border-radius:50%;background:${DISC} 50% 50%/100% 100%;box-shadow:0 0 0 1.5px #05030c,0 5px 9px #0009}
${P}[data-rhythm-ranking-song-art]{z-index:1;border:2px solid #0a0618!important;border-radius:5px!important;box-shadow:0 0 0 1px #8d80c4,3px 3px 8px #000a}
${P}[data-rhythm-ranking-song-text]{padding-left:calc(var(--s)*.38)}${P}[data-rhythm-ranking-song]{${RFB_CARVE}}
${P}[data-rhythm-ranking-diffs]{gap:4px!important}${P}[data-rhythm-ranking-diff]{--db:#8d80c4;border:0!important;border-radius:0!important;color:#e6defc!important;background:linear-gradient(#000a,#0000 55%),#1b1338!important;box-shadow:inset 0 0 0 1px #4f4386,inset 0 -3px 0 var(--db)!important;clip-path:${rfbCut(6)}}
${P}[data-rhythm-ranking-diff][aria-pressed=true]{color:#fff!important;${rfbPlate('#7a69c4', 30, 20, 'key')}}${P}[data-rhythm-ranking-diff][aria-pressed=true]>span{color:#fff!important;text-shadow:0 1px 2px #000}
${Object.entries(RFB_DIFF).map(([k, [d, b]]) => `${P}[data-rhythm-ranking-diff=${k}]{--db:${b}}${P}[data-rhythm-ranking-diff=${k}][aria-pressed=true]{background:${rfbStone(b, 30, 20)}!important}${RFB_H} [data-rbt-diff=${k}]{color:${d}!important}${RFB_H} [data-rbt-diff=${k}][data-rbt-on]{color:#fff!important;background:${b}!important}`).join('')}
/* 行(5つの順位表で同じ) */
${rfbOf(`${RFB_H} `, [...LI.map((l) => l.slice(0, -3)), '[data-player-rank-board=beat]>ol'])}{margin-top:4px}${rfbOf(`${RFB_H} `, LI)}{margin:0!important}
${rfbOf(`${RFB_H} `, ['.rbt-line', '[data-player-rank-row=beat]'])}{min-height:52px;margin:0!important;padding:5px 10px 5px 4px!important;border:0!important;border-radius:0!important;background:none!important;box-shadow:inset 0 -1px 0 #4b3f7c!important;color:#f6f0ff}
${W}.mhg-tap{--tap-mark:#e0ad45;padding-right:16px!important}${W}.mhg-tap::after{width:11px;height:11px;bottom:3px}
${rfbOf(`${RFB_H} `, ['.rbt-no', '[data-player-rank-row=beat]>b'])}{display:grid!important;flex:none;place-items:center;box-sizing:border-box;width:32px!important;height:32px;color:#c9bdf0!important;font-size:15px!important;font-variant-numeric:tabular-nums}
${top(1)}{min-height:68px;margin:0 0 5px!important;padding:6px 14px 10px 8px!important;${rfbPlate('#6d5cba', 150, 40, 'gold')}}
${rfbOf('', [2, 3].map((n) => top(n)))}{min-height:56px;margin:0 0 4px!important;padding:4px 14px 7px 6px!important;${rfbPlate('#463a80', 60, 20, 'iron')}}
${rfbOf('', [1, 2, 3].map(no))}{color:#fff!important;font-size:19px!important;font-weight:900;text-shadow:1px 1px 0 #140c22,-1px 1px 0 #140c22,1px -1px 0 #140c22,-1px -1px 0 #140c22,0 2px 2px #000!important;border-radius:50%;width:38px!important;height:38px;margin-left:-3px;background:${DISC} 50% 50%/100% 100%!important;box-shadow:0 0 0 1.5px #05030c,0 3px 5px #0008}
${no(1)}{width:46px!important;height:46px;margin-left:0;font-size:24px!important;color:#fff2b8!important;filter:saturate(1.5) brightness(1.18)}${no(2)}{filter:grayscale(.85) brightness(1.2)}
${rfbOf(`${RFB_H} `, ['.rbt-line[data-rbt-mine]', '.rbt-line[data-rbt-mine].mhg-tap', '[data-player-rank-row=beat][data-player-rank-mine]'])}{background:linear-gradient(90deg,#7363c4,#4a3d8c)!important;box-shadow:inset 4px 0 0 #ffd65c,inset 0 -1px 0 #4b3f7c!important}
${W} .rbt-who>p:first-child{font-size:14px;line-height:1.3;color:#fff;text-shadow:0 1px 2px #0009}${W} .rbt-who>p{font-size:11px;line-height:1.3}${W} .rbt-who>.text-slate-400{color:#b9aede}
/* 順位がまだ無い時。残りの高さのまん中に置く。円盤石の内側の面に、モンスターの顔を入れる */
${rfbOf(`${RFB_H}[data-mh-refresh] `, ['[data-rhythm-ranking-scroll]', '[data-rhythm-buddy-ranking]>.overflow-y-auto', '[data-rhythm-beat-rank-ranking]>.overflow-y-auto'], ':has(>.rbt-empty)')}{display:flex!important;flex-direction:column}
/* イベントの頁は、低い横画面では記録が無い時も「今回/前回・イベント名・詳細」を1行に並べる(縦に積むと、順位の欄が下のメニューに隠れる。見張り: rhythm-event-ranking-landscape-check) */
${refreshBeatLand(`R [data-rhythm-ranking-scroll][data-rhythm-ranking-scroll]:has(>[data-rhythm-event-phase-tabs]):has(>.rbt-empty){display:grid!important}`, ' and (max-height:520px)')}
${E}{--d:clamp(112px,calc(var(--mh-vh)*.21),176px);flex:1 0 auto;grid-column:1/-1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:4px 16px 12px!important;text-align:center;background:none!important;box-shadow:none!important;clip-path:none!important}
${E} .stand{position:relative;display:block;flex:none;width:var(--d);height:var(--d);margin-bottom:4px}${E} .rbt-disc{--w:var(--d);left:0;top:0;z-index:0}${E} .rbt-base{filter:none!important}
${E} .stand>span{position:absolute;z-index:1;left:9.5%;top:8.6%;width:79.6%;height:79.6%;overflow:hidden;border-radius:50%;background:#120a2a8a}${E} .stand img{position:absolute;left:5%;bottom:-4%;width:90%;height:90%;object-fit:contain}
${E}[data-dim] .rbt-base{filter:grayscale(.75) brightness(.7)!important}${E}[data-dim] .stand img{filter:grayscale(.45) brightness(.78)}
${E}>b{display:block;max-width:100%;font-size:18px;font-weight:900;line-height:1.35;color:#fff;${RFB_CARVE}}${E}>p{margin:0;font-size:13px;font-weight:700;line-height:1.55;color:#d9d0f6}
${RFB_H} .rbt-go{min-width:200px;min-height:50px;margin-top:8px;padding:0 20px 5px;font-size:16px;font-weight:900;color:#2f1b02;text-shadow:0 1px 0 #fff8;${rfbPlate('#e8b850', 20, 70, 'main')}}${RFB_H} .rbt-go:active{filter:brightness(.88)}
@media(orientation:portrait) and (max-height:620px){${RFB_H}[data-mh-refresh] [data-mh-view-rotation="false"] [data-rhythm-ranking-empty].rbt-empty.rbt-empty{--d:82px;gap:3px}${RFB_H} [data-mh-view-rotation="false"] .rbt-go{min-height:46px;margin-top:5px}}
/* 横: 左に円盤石、右に字とボタン */
${refreshBeatLand(`R .rbt-empty.rbt-empty.rbt-empty.rbt-empty{--d:clamp(104px,calc(var(--mh-vh)*.34),150px);display:grid!important;grid-template-columns:auto minmax(0,300px);grid-template-rows:1fr auto auto auto 1fr;gap:4px 26px;align-content:center;justify-content:center;justify-items:start;text-align:left}R .rbt-empty.rbt-empty .stand{grid-area:1/1/6/2;align-self:center;margin:0}R .rbt-empty.rbt-empty>b{grid-area:2/2}R .rbt-empty.rbt-empty>p{grid-area:3/2}R .rbt-empty.rbt-empty>.rbt-go{grid-area:4/2}`)}
@media(orientation:portrait){${RFB_H}[data-mh-refresh] [data-mh-view-rotation="true"] .rbt-empty.rbt-empty.rbt-empty{--d:130px}}
${RFB_H} .rbt-fit{font-size:clamp(10px,calc((100cqw - 2px)/var(--n)/1.03),var(--f,14px))}${rfbOf(`${RFB_H} `, ['.rbt-who>p:first-child', '.rbt-buddy>.min-w-0>.truncate:not(:last-child)', '[data-player-rank-row=beat]>.truncate'])}{container-type:inline-size}${top(1)}{--f:16px}${RFB_H} .rbt-buddy small{--f:11px}
${W} .rbt-pt>p:first-child{font-family:inherit;font-size:18px;line-height:1.05;color:#ffe09a;font-variant-numeric:tabular-nums;text-shadow:0 1px 2px #000b}${W} .rbt-pt>.text-slate-400{color:#b9aede;font-size:11px}
${RFB_H} .rbt-gd{display:grid!important;grid-template-columns:38px 32px minmax(0,auto) minmax(0,1fr) 32px;gap:2px 8px!important;align-items:center}${rfbOf(`${RFB_H} .rbt-gd>`, ['.rbt-who', '.rbt-pt'])}{display:contents}
${RFB_H} .rbt-gd>.rbt-no{grid-area:1/1/3/2;justify-self:center}${RFB_H} .rbt-gd>.shrink-0{grid-row:1/3}${RFB_H} .rbt-gd>.rbt-who>p:first-child{grid-area:1/3/2/5}${RFB_H} .rbt-gd>.rbt-who>p:last-child{grid-area:2/3/3/4}
${RFB_H} .rbt-gd>.rbt-pt>p:first-child{grid-area:2/4/3/5;justify-self:end}${RFB_H} .rbt-gd>.rbt-pt>p:last-child{grid-area:1/5/3/6;text-align:center;font-size:22px;line-height:1;font-style:italic;text-shadow:0 2px 2px #000a}
${top(1, ' .rbt-pt>p:first-child')}{font-size:22px}${top(1, ' .rbt-who>p:first-child')}{font-size:16px}${top(1, '.rbt-gd')}{grid-template-columns:46px 44px minmax(0,auto) minmax(0,1fr) 34px}${top(1, '>.rbt-gd')}{grid-template-columns:46px 44px minmax(0,auto) minmax(0,1fr) 34px}
${RFB_H} .rbt-tot{display:grid!important;grid-template-columns:38px 32px minmax(0,1fr) auto;gap:2px 8px!important;align-items:center}${rfbOf(`${RFB_H} .rbt-tot>`, ['.rbt-who', '.rbt-pt'])}{display:contents}
${RFB_H} .rbt-tot>.rbt-no{grid-area:1/1/3/2;justify-self:center}${RFB_H} .rbt-tot>.shrink-0{grid-row:1/3}${RFB_H} .rbt-tot>.rbt-who>p:first-child{grid-area:1/3/2/5;padding-right:42px}${RFB_H} .rbt-tot>.rbt-who>p:last-child{grid-area:2/3/3/4;white-space:nowrap;overflow:hidden}
${RFB_H} .rbt-tot>.rbt-pt>p:last-child{grid-area:1/4/2/5;justify-self:end}${RFB_H} .rbt-tot>.rbt-pt>p:first-child{grid-area:2/4/3/5;justify-self:end}${top(1, '.rbt-tot')}{grid-template-columns:46px 44px minmax(0,1fr) auto}
${rfbOf(`${RFB_H} `, EV)}{display:grid!important;grid-template-columns:38px 32px auto minmax(0,1fr) auto;grid-auto-rows:max-content;align-content:center;gap:2px 8px!important;align-items:center}${rfbOf(`${RFB_H} `, EV.flatMap((e) => [`${e}>.rbt-who`, `${e}>.rbt-pt`]))}{display:contents}
${rfbOf(`${RFB_H} `, EV, '>.rbt-no')}{grid-area:1/1/5/2;justify-self:center}${rfbOf(`${RFB_H} `, EV, '>.shrink-0:nth-child(2)')}{grid-area:1/2/5/3}${rfbOf(`${RFB_H} `, EV, '>button')}{grid-area:1/5/3/6;padding:0 9px 3px!important;font-size:11px;border:0!important;color:#efe8ff!important;${rfbPlate('#54479a', 120, 30, 'iron')}}
${rfbOf(`${RFB_H} `, EV, '>.rbt-who>p:first-child')}{grid-area:1/3/2/5}${RFB_H} .rbt-es>.rbt-who>p:first-child{padding-right:36px}${rfbOf(`${RFB_H} `, EV, '>.rbt-who>p:nth-child(2)')}{grid-area:3/3/4/6;font-size:10px;white-space:nowrap}${RFB_H} .rbt-et>.rbt-who>p:nth-child(3){grid-area:3/3/4/6;justify-self:end;font-size:10px;color:#a99fd0;white-space:nowrap}
${rfbOf(`${RFB_H} `, EV, '>.rbt-pt>p:first-child')}{grid-area:2/3/3/4;font-size:19px!important}${RFB_H} .rbt-es>.rbt-pt>p:nth-child(2){grid-area:1/4/2/5;justify-self:end;font-size:20px;line-height:1;font-style:italic;text-shadow:0 2px 2px #000a}${rfbOf(`${RFB_H} `, ['.rbt-es>.rbt-pt>p:nth-child(3)', '.rbt-et>.rbt-pt>p:nth-child(2)'])}{grid-area:2/4/3/5;justify-self:start;align-self:end;font-size:10px;line-height:1.7;white-space:nowrap}
${top(1, '.rbt-es')},${top(1, '.rbt-et')}{grid-template-columns:46px 40px auto minmax(0,1fr) auto}${rfbOf(`${RFB_H} `, EV, ' .w-11')}{width:40px;height:40px}
/* マスモン */
${RFB_H} .rbt-buddy{grid-template-columns:40px 30px 44px minmax(0,1fr) auto!important;gap:7px!important}${RFB_H} .rbt-buddy>.rbt-no{justify-self:center;margin-left:0}${RFB_H} .rbt-buddy[data-rbt-kind=score]{gap:5px!important}${RFB_H} .rbt-buddy[data-rhythm-buddy-ranking-row="1"]{grid-template-columns:42px 30px 44px minmax(0,1fr) auto!important}${RFB_H} .rbt-buddy>span.h-11{border-radius:6px!important;background:#150e2c!important;box-shadow:inset 0 0 0 1px #5a4d92}${RFB_H} .rbt-buddy>b:last-child{color:#ffe09a!important;font-size:18px}${RFB_H} .rbt-buddy small{color:#b9aede!important}
/* ビートランク: 経験値と盾を横に並べる */
${RFB_H} [data-player-rank-row=beat]{display:grid!important;grid-template-columns:38px 32px minmax(0,1fr) auto;gap:0 8px!important;align-items:center}${K}:nth-child(1){grid-template-columns:46px 32px minmax(0,1fr) auto}${RFB_H} [data-player-rank-row=beat]>span:last-child{display:contents}
${RFB_H} [data-player-rank-row=beat]>b{grid-area:1/1/3/2;justify-self:center;margin-left:0!important}${RFB_H} [data-player-rank-row=beat]>.shrink-0{grid-row:1/3}${RFB_H} [data-player-rank-row=beat]>span:nth-last-child(2){grid-area:1/3/2/4;font-size:14px}
${RFB_H} [data-player-rank-row=beat] small{grid-area:2/3/3/4;font-size:11px;color:#b9aede!important}${RFB_H} [data-player-rank-row=beat] [data-player-rank-badge]{grid-area:1/4/3/5}
/* マスモン・ビートランクの見出しも、全国と同じ石の帯に */
${rfbOf(`${RFB_H} `, ['[data-rhythm-buddy-ranking]>.flex:first-child', '[data-rhythm-beat-rank-ranking]>.flex:first-child'])}{padding:4px 12px!important;background:${rfbStone('#352a63', 40, 10, '#ffffff14,#0000 40%,#0006')}!important;border-bottom:3px solid #e0ad45;box-shadow:0 1px 0 #6b430f,0 4px 8px #0008}${RFB_H} [data-rhythm-buddy-ranking]>.flex:first-child{margin:-12px -12px 0}
/* まだ無い・読み込み中などの知らせ */
${rfbOf(P, ['loading', 'error'].flatMap((k) => ['ranking', 'total', 'event', 'event-board'].map((n) => `[data-rhythm-${n}-${k}]`)).concat(['total-not-ready', 'total-self-empty', 'total-empty', 'event-none-now', 'event-none-prev', 'event-not-ready', 'event-closed', 'event-self-empty', 'event-empty'].map((n) => `[data-rhythm-${n}]`)))}{border:0!important;border-radius:0!important;color:#d6ccf2!important;background:${RFB_INSET}!important;box-shadow:inset 0 0 0 1px #4f4386;clip-path:${rfbCut(8)}}
/* 内訳・催しの詳しい窓 */
${rfbOf(P, ['[data-rhythm-ranking-detail-modal]>div', '[data-rhythm-event-detail]>div'])}{padding:16px 16px 20px!important;border:0!important;${rfbPlate('#3a2f72', 60, 20, 'gold')}}
${rfbOf(P, ['[data-rhythm-ranking-detail-modal] dl', '[data-rhythm-event-detail] section', '[data-rhythm-event-detail] dl'])}{border:0!important;border-radius:0!important;background:${RFB_INSET}!important;box-shadow:inset 0 0 0 1px #4f4386;clip-path:${rfbCut(7)}}
${P}[data-rhythm-ranking-detail-modal] dl{padding:8px 12px!important}${rfbOf(P, ['[data-rhythm-ranking-detail-modal] h3', '[data-rhythm-event-detail] h3'])}{font-size:16px!important;color:#ffe09a!important;${RFB_CARVE}}${rfbOf(P, ['[data-rhythm-ranking-detail-modal] ', '[data-rhythm-event-detail] '].map((x) => `${x}.text-slate-400`))}{color:#c4b8ea!important}
${P}[data-rhythm-ranking-detail-close]{padding-bottom:3px!important;color:#efe8ff!important;${rfbPlate('#54479a', 120, 30, 'iron')}}
/* マスモンの詳しい画面: 円盤石の前に、モンスターが立つ */
${RFB_H} [data-rhythm-buddy-rank-detail]{background:linear-gradient(#1a1436b8,#0d0a1fe6),${RFB_ST} 0 0/240px,#2a2152!important}
${RFB_H} [data-rhythm-buddy-rank-detail-back]{color:#efe8ff!important;${rfbPlate('#54479a', 120, 30, 'iron')}}${RFB_H} [data-rhythm-buddy-rank-detail] .text-lime-100{color:#ffe09a!important;${RFB_CARVE}}${RFB_H} [data-rhythm-buddy-rank-detail] .text-lime-200{color:#ffe09a!important}
${RFB_H} [data-rhythm-buddy-rank-detail] .h-40{overflow:visible!important;border:0!important;border-radius:50%!important;background:${DISC} 50% 50%/100% 100%!important;box-shadow:0 0 0 2px #05030c,0 8px 16px #000a}
${rfbOf(`${RFB_H} [data-rhythm-buddy-rank-detail] `, ['.grid>.rounded-xl', 'section'])}{border:0!important;border-radius:0!important;background:${RFB_INSET}!important;box-shadow:inset 0 0 0 1px #4f4386;clip-path:${rfbCut(7)}}${RFB_H} [data-rhythm-buddy-rank-detail] .text-slate-400{color:#c4b8ea!important}
/* お知らせの札・催しの札・小さい札 */
${rfbOf(P, ['[data-rhythm-event-window]', '[data-rhythm-event-detail-open]', '[data-rhythm-total-remaining]'])}{border:0!important;border-radius:0!important;${rfbPlate('#463a80', 60, 20, 'iron')}}
${RFB_H} [data-rbt-diff]{border:0!important;border-radius:0!important;background:#1b1338!important;box-shadow:inset 0 0 0 1px #4f4386!important;clip-path:${rfbCut(6)};min-height:44px!important}${rfbOf(`${RFB_H} `, ['[data-rhythm-buddy-ranking-tab]', '[data-rhythm-buddy-ranking-friends]'])}{min-height:44px!important;padding:0 14px!important}
@container(max-width:44px){${P}[data-rhythm-ranking-diff]>span.inline-block{transform:scaleX(.8)!important}}@container(max-width:36px){${P}[data-rhythm-ranking-diff]>span.inline-block{transform:scaleX(.64)!important}}${P}[data-rhythm-ranking-diff]{display:flex;align-items:center;justify-content:center}
@media(max-width:359px){${rfbOf('', [top(1, '.rbt-gd'), top(1, '>.rbt-gd')])}{grid-template-columns:44px 36px minmax(0,auto) minmax(0,1fr) 30px;gap:2px 6px!important}${W} .rbt-who>p:last-child{font-size:10px}${W} .rbt-pt>p:first-child{font-size:17px}${top(1, ' .rbt-pt>p:first-child')}{font-size:19px}${rfbOf(`${RFB_H} .rbt-line `, ['.w-11'])}{width:36px!important;height:36px!important}
${RFB_H} .rbt-tot{min-height:48px;gap:1px 5px!important;padding-right:8px!important}${top(1, '.rbt-tot')}{grid-template-columns:42px 34px minmax(0,1fr) auto}${top(1, '.rbt-tot .rbt-pt>p:first-child')}{font-size:17px}${rfbOf('', EV.map((e) => top(1, e)))}{grid-template-columns:40px 34px auto minmax(0,1fr) auto}${rfbOf('', [...EV, '.rbt-tot'].map((e) => top(1, `${e} .w-11`)))}{width:34px!important;height:34px!important}${rfbOf(`${RFB_H} `, EV)}{grid-template-columns:34px 32px auto minmax(0,1fr) auto;gap:1px 6px!important}
${rfbOf(`${RFB_H} `, ['.rbt-es>.rbt-pt>p:nth-child(3)', '.rbt-et>.rbt-pt>p:nth-child(2)'])}{grid-area:3/3/4/6;justify-self:end;line-height:1.3}${RFB_H} .rbt-et>.rbt-who>p:nth-child(3){grid-area:4/3/5/6;justify-self:start}${buddyNarrow('')}
${RFB_H} .rbt-buddy>b:last-child>span{grid-area:3/4/4/5}${RFB_H} .rbt-buddy>b:last-child>small{grid-area:3/5/4/6;align-self:center}${RFB_H} .rbt-buddy>.min-w-0>small:last-child{grid-area:3/3/4/4}}
${refreshBeatLand(`${rfbOf('R ', [...LI.map((l) => l.slice(0, -3)), '[data-player-rank-board=beat]>ol:first-of-type', '[data-rhythm-buddy-ranking]>.overflow-y-auto:not([data-rhythm-buddy-rank-detail])'])}{display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr));gap:0 10px;align-content:start}
${rfbOf('R ', ['[data-rhythm-buddy-ranking]', '[data-rhythm-beat-rank-ranking]'], '>.overflow-y-auto')}{container-type:inline-size}R [data-rhythm-buddy-ranking]>.overflow-y-auto>p{grid-column:1/-1}
${rfbOf('R ', [...LI, '.rbt-buddy', '[data-player-rank-board=beat]>ol:first-of-type>[data-player-rank-row]'])}{grid-column:span 3}
${rfbOf('R ', [...LI.map((l) => `${l}:nth-child(-n+3)`), '.rbt-buddy:nth-child(-n+3)', '[data-player-rank-board=beat]>ol:first-of-type>[data-player-rank-row]:nth-child(-n+3)'])}{grid-column:span 2}
${rfbOf('R ', [...LI.map((l) => `${l}:nth-child(-n+3)>.rbt-line`), '.rbt-buddy:nth-child(-n+3)', '[data-player-rank-board=beat]>ol:first-of-type>[data-player-rank-row]:nth-child(-n+3)'])}{height:calc(100% - 5px);min-height:62px;box-sizing:border-box}
${rfbOf('R ', [...['song', 0].map((k) => `${k ? LI[0] : LI[1]}:nth-child(-n+3)>.rbt-line`)])}{min-height:72px}
${landCard(':nth-child(-n+3)')}${rfbOf('R ', [`${LI[0]}:nth-child(1)>.rbt-line.rbt-gd`, `${LI[0]}:nth-child(1)>.rbt-line>.rbt-gd`])}{grid-template-columns:42px 44px minmax(0,1fr) 0 30px}R ${LI[1]}:nth-child(1)>.rbt-tot{grid-template-columns:42px 44px minmax(0,1fr) auto}
R .rbt-buddy{display:grid!important}${buddyCard(':nth-child(-n+3)')}R ${LI[2]}:nth-child(n){grid-column:span 3}
R [data-rhythm-mode-ranking-tabs]{padding:4px 12px calc(4px + var(--mh-sa-bottom,0px))!important}R [data-rhythm-mode-ranking-tab]{height:44px!important;flex-direction:row!important}
@container(max-width:700px){${rfbOf('R ', [...LI.map((l) => `${l}:nth-child(1)`), '.rbt-buddy:nth-child(1)', '[data-player-rank-board=beat]>ol:first-of-type>[data-player-rank-row]:nth-child(1)'])}{grid-column:1/-1}
${rfbOf('R ', [...LI.map((l) => `${l}:nth-child(n+2)`), '.rbt-buddy:nth-child(n+2)', '[data-player-rank-board=beat]>ol:first-of-type>[data-player-rank-row]:nth-child(n+2)'])}{grid-column:span 3}${rfbOf('R ', LI.map((l) => `${l}:nth-child(1)>.rbt-line`))}{min-height:58px}${landCard(':nth-child(n+4)')}${buddyCard(':nth-child(n+4)')}R ${LI[2]}:nth-child(n){grid-column:1/-1}}
/* 横の iPhone(左右の切り欠きを除いた幅 726px ほど): 3枚を横に並べたまま、すき間と顔を詰めて、名前と点を切らない */
@container(min-width:701px) and (max-width:755px){${rfbOf('R ', [...LI.map((l) => `${l}:nth-child(-n+3)>.rbt-line`), '.rbt-buddy:nth-child(-n+3)', '[data-player-rank-board=beat]>ol:first-of-type>[data-player-rank-row]:nth-child(-n+3)'])}{padding-inline:6px 10px!important;column-gap:5px!important}
R .rbt-line .rbt-fit{letter-spacing:-.05em}${rfbOf('R ', ['.rbt-buddy:nth-child(-n+3)', '[data-player-rank-board=beat]>ol:first-of-type>[data-player-rank-row]:nth-child(-n+3)'])}{letter-spacing:-.05em;white-space:nowrap}R ${LI[1]}:nth-child(-n+3)>.rbt-tot p{letter-spacing:-.07em}
${rfbOf('R ', [`${LI[0]}:nth-child(1)>.rbt-line.rbt-gd`, `${LI[0]}:nth-child(1)>.rbt-line>.rbt-gd`])}{grid-template-columns:42px 34px minmax(0,1fr) 0 30px;gap:0 5px!important}R ${LI[1]}:nth-child(1)>.rbt-tot{grid-template-columns:42px 34px minmax(0,1fr) auto;gap:0 5px!important}
${rfbOf('R ', [LI[0], LI[1]].map((l) => `${l}:nth-child(1)>.rbt-line .w-11`))}{width:34px!important;height:34px!important}R ${LI[0]}:nth-child(-n+3)>.rbt-line .rbt-pt>p:first-child{font-size:18px;letter-spacing:-.03em}
R [data-player-rank-board=beat]>ol:first-of-type>[data-player-rank-row]:nth-child(1){grid-template-columns:42px 32px minmax(0,1fr) auto}R [data-player-rank-board=beat]>ol:first-of-type>[data-player-rank-row]:nth-child(1)>b:first-child{width:42px;height:42px}}
R main[data-rhythm-ranking] [data-rhythm-ranking-song-head]::before{content:none}
R main[data-rhythm-ranking] [data-rhythm-ranking-song-text]{padding-left:0}
R main[data-rhythm-ranking]::before{content:"";grid-area:1/1/2/-1;background:${rfbStone('#352a63', 40, 10, '#ffffff14,#0000 40%,#0006')};border-bottom:3px solid #e0ad45;box-shadow:0 1px 0 #6b430f,0 4px 8px #0008}
R main[data-rhythm-ranking]>header{z-index:1;background:none!important;border-bottom-color:transparent!important;box-shadow:none!important}R main[data-rhythm-ranking] [data-rhythm-ranking-tabs]{z-index:1;padding:3px 10px 3px 4px!important;background:none!important;border-bottom:3px solid transparent!important;box-shadow:none!important}`)}
`; };

// ==== ビートP交換所の分け札 ====
// 2026-12-22 総点検22位「分け札が11個・3段」。11個とも、いつも見えていて1回押せば開ける形は変えない(社長「押す場所や手順を増やさない」)。
//   印を付けて小さくし、縦は6列の2段に(前は4列の3段。貼り付いたまま送るので、品物が見える高さが増える)。横は左の列が細いので4列のまま
//   印は [色, 形]。共通の印(41-game-marks.jsx)にある物は名前だけ
const RFB_SHOP_MARKS = Object.freeze({ disc: 'disc', item: 'gift', monsuc: 'grow', stamp: 'talk', song: 'note', material: 'psyche',
  assist: ['#8fcbff', '<path d="M10 2.500 20.500 5.300l-3.200 12L14.500 16.500V7.500H8.700Z"/><path d="M3.500 7.500h11v14h-11Z"/><path class="k" d="m9 10.500 1.300 2.700 2.900.4-2.100 2 .5 2.900L9 17.100l-2.600 1.400.5-2.900-2.100-2 2.900-.4Z"/>'],
  frame: ['#ffb75e', '<path fill-rule="evenodd" d="M2.500 2.500h19v19h-19ZM7.500 7.500v9h9v-9Z"/><path class="d" d="m2.500 2.500 5 5M21.500 2.500l-5 5M2.500 21.500l5-5M21.500 21.500l-5-5"/>'],
  costume: ['#ff9fc8', '<path d="M8.500 2.500c.7 1.700 1.800 2.400 3.500 2.400s2.800-.7 3.500-2.400l4 2-1.700 5.300-1.800-.8.4 3 4.100 9.500h-17l4.100-9.500.4-3-1.800.8L4.500 4.500Z"/><path class="d" d="M8 12.300h8"/>'],
  icon: ['#93d982', '<path d="M6 2.500h12A3.500 3.500 0 0 1 21.500 6v12a3.500 3.500 0 0 1-3.500 3.500H6A3.500 3.500 0 0 1 2.500 18V6A3.500 3.500 0 0 1 6 2.500Z"/><circle class="k" cx="12" cy="9.800" r="3.600"/><path class="k" d="M5.300 19.300c.4-3.500 2.800-5.200 6.700-5.200s6.300 1.700 6.700 5.200Z"/>'],
  furniture: ['#ffab5c', '<path d="M5 10.500V7A2.500 2.500 0 0 1 7.500 4.500h9A2.500 2.500 0 0 1 19 7v3.500c-1.300.3-2 1.300-2 2.500v.500H7V13c0-1.200-.7-2.200-2-2.500Z"/><path d="M2 13.300a1.800 1.800 0 0 1 3.600 0v2.200h12.800v-2.200a1.800 1.800 0 0 1 3.600 0V19h-2v1.800h-2V19H6v1.800H4V19H2Z"/>'],
});
const RefreshBeatShopMark = ({ id }) => { const m = RFB_SHOP_MARKS[id]; return m === 'disc' ? <i className="rbt-shop-disc" aria-hidden="true"/> : typeof m === 'string' ? <GameMark id={m} size={19}/> : m ? <svg className="mh-mark" width="19" height="19" viewBox="0 0 24 24" style={{ color: m[0] }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: m[1] }}/> : null; };
const refreshBeatShopCss = () => { const G = `${RFB_H}[data-mh-refresh] [data-rbt-shop]`, L = `${RFB_H} [data-mh-screen]`; return `
${G}{grid-template-columns:repeat(var(--cols,6),minmax(0,1fr));gap:4px;margin-bottom:6px}
${G}>button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-height:44px;padding:3px 0 4px;font-size:10.5px;line-height:1.1;letter-spacing:-.03em}
${G}>button::after{display:none!important}${G}>button[aria-selected="false"]{color:#c9d6cf!important}
${G} .mh-mark,${G} .rbt-shop-disc{display:block;flex:none;width:19px;height:19px}${G} .rbt-shop-disc{border-radius:50%;background:url('images/home-refresh/ui/disc.webp') 50%/104% no-repeat}
${G}>button[aria-selected="false"] .mh-mark,${G}>button[aria-selected="false"] .rbt-shop-disc{opacity:.82}
@media(max-width:359px){${G}>button{font-size:10px;letter-spacing:-.05em}}
${refreshBeatLand('R [data-rbt-shop]{--cols:4}')}
@media(orientation:landscape) and (min-width:780px){${G}{--cols:6}}@media(orientation:portrait) and (min-height:780px){${RFB_H} [data-mh-view-rotation="true"] [data-rbt-shop]{--cols:6}} /* 左の列が300pxある横は2段にして、下のタブに隠さない */
/* 小さい横(568×320): 左の列に分け札が3段とも入るよう、助手のひとことを省き、所持の数が切れないようにする */
@media(orientation:landscape) and (max-height:359px){${L}:has(>[data-rbt-shop]) [data-assistant-bubble]{display:none!important}${L}:has(>[data-rbt-shop]) [data-market-balance]>span:first-child{display:none}${L}:has(>[data-rbt-shop])>header h2{font-size:15px}${G}>button{min-height:40px;padding:1px 0 2px}${G} .mh-mark,${G} .rbt-shop-disc{width:16px;height:16px}}
`; };

// ==== 部屋(マルチ)のお知らせの音(2026-12-22 社長「お知らせの音だけ鳴らす」・音の選びと時刻はオンガクくん) ====
//   新しい見た目の端末だけで鳴らす。演奏の画面が出ている間と、裏で回っているバトルの音は、鳴らす側(Audio_)が受け持つ
//   now: 絵に合わせる音なので、先読みの0.1秒を待たずに鳴らす
const RFB_ROOM_SE = ['su-step', 'su-appear', 'su-drum'];
const refreshRoomSeOn = () => homeRefreshOn() && typeof SeKit !== 'undefined';
const refreshRoomSeLoad = () => { if (refreshRoomSeOn()) SeKit.load(RFB_ROOM_SE); };
const refreshRoomSeStop = (sec) => { if (typeof SeKit !== 'undefined') SeKit.stop('multi', sec); };
// 曲の抽選: 札が2つ替わるごとに1つ。曲が止まる瞬間に、現れる音のいちばん大きい所(鳴り始めの260ミリ秒あと)を合わせる
const refreshRoomShuffleSe = (stopMs) => { if (!refreshRoomSeOn()) return; for (let at = 0; at < stopMs; at += 220) SeKit.play('su-step', { scope: 'multi', db: -4, at, now: true }); SeKit.play('su-appear', { scope: 'multi', at: stopMs - 260, now: true }); };
// 始まる前の数え下げ: 3・2・1 だけ。0 では鳴らさない(曲の頭とまぎれないように・窓口の決め)
const refreshRoomCountSe = (left) => { if (refreshRoomSeOn() && left >= 1 && left <= 3) SeKit.play('su-drum', { scope: 'multi', db: -4, now: true }); };

// ==== 部屋(マルチ): 待合い・選曲・難易度えらび・抽選・みんなの結果・入口のシート ====
// 人の札は、円盤石の前に顔が立つ石の板(自分は金の縁)。空いている席は、円盤石をはめる穴。選曲は、ひとり用の曲えらびと同じ見た目
const RFB_MAIN = `color:#2f1b02!important;text-shadow:0 1px 0 #fff8;${rfbPlate('#e8b850', 20, 70, 'main')}`;
const RFB_IRON = `color:#efe8ff!important;text-shadow:0 1px 2px #000a;${rfbPlate('#54479a', 120, 30, 'iron')}`;
// 細い札の吹き出しの字。終わりの「！」「、」などは手前の1字と一緒に置く(「お願いします／！」と、「！」だけが次の行に落ちた・2026-12-23)。
//   長いかたまりを「折らない」と決めると、細い札では端で切れるので、折らないのはこの2〜3字だけ
const rfbSay = (text) => String(jaWrapPoints(text)).split('\u200B').map((seg, i) => <React.Fragment key={i}>{i > 0 && !/^\s/.test(seg) && <wbr/>}{seg.split(/(.[！？!?。、…♪♡〜～]+)/u).map((t, k) => (k % 2 ? <span key={k} style={{ whiteSpace: 'nowrap' }}>{t}</span> : t))}</React.Fragment>);
// 人の札の中身と吹き出し(2026-12-23 総点検: 吹き出しが助手の名前と「選曲済」の印を隠していた)。名前と印は、どの画面でも隠さない。
//   「助手」の札は顔の円盤石の下の縁へ重ねて、1行ぶんの高さを取らない。だれの札でも、顔と名前が同じ高さに並ぶ
//   高さに余りがある札 = 顔の上に吹き出しの場所を空けておく / 低い札(rfbSeatLow)= 名前のすぐ上へ出す(顔の上半分は見える)
const RFB_SAY = 'color:#241638!important;background:#fffaf0!important';
const rfbSeats = (M) => { const T = `${M}:not([data-rhythm-multi-step=select]) `, S = `${M}[data-rhythm-multi-step=select] `, m = '[data-rhythm-multi-member]', b = `${M} ${m}>[data-rhythm-multi-chat-bubble]`, t = `${b}:not([data-rhythm-multi-stamp-bubble])`, m0 = `${M} ${m}>span.shrink-0>`; return `
${T.trim()}>[data-rhythm-multi-cards]{container-type:size}${T}${m}{--n:15px;--s:12px;--fm:54px;--f:clamp(38px,calc(100cqh - 40px - var(--n) - var(--s)),var(--fm));justify-content:flex-start!important;padding:0 1px!important}${T}${m}::before{content:"";flex:1 1 34px}${T}${m}::after{content:"";flex:1 1 4px;order:4}
${M} ${m}>span.shrink-0{order:1}${M} ${m}>span:last-child{position:relative;order:3;margin-top:2px!important}${T}${m}>span.shrink-0{padding:4px}${T}${m}>span.shrink-0>:first-child{width:calc(var(--f) - 8px)!important;height:calc(var(--f) - 8px)!important}
${T}[data-rhythm-multi-member-name]{line-height:var(--n)!important}${T}${m} small.text-slate-400{line-height:var(--s)!important}
${M} [data-rhythm-multi-member-badge]{top:-7px!important;z-index:41!important;font-size:10px!important;line-height:13px!important;padding:0 6px!important;letter-spacing:-.03em;box-shadow:0 0 0 1.5px #140c2e}
${M} [data-rhythm-multi-cpu-mark]{position:absolute!important;z-index:1;left:50%;bottom:calc(100% + 1px);transform:translateX(-50%);margin:0!important;padding:0 3px!important;font-size:10px!important;line-height:12px!important;border-radius:3px!important;box-shadow:0 0 0 1.5px #140c2e}
${b}{position:relative!important;inset:auto!important;order:0;align-self:stretch;flex:none!important;height:0;flex-direction:column;align-items:center!important;justify-content:flex-end!important;overflow:visible!important}
${b}{margin-inline:-1px}${m0}[class*="-bottom-1"]{bottom:2px!important}${m0}[class*="-top-1.5"]{top:auto!important;right:auto!important;left:-5px;bottom:-1px}
${t}>span{position:relative;flex:none;max-height:none!important;padding:0 2px 2px!important;border:solid #fffaf0;border-width:2px 0 .5px;border-radius:7px!important;font-size:10px;line-height:1.2!important;letter-spacing:-.06em;${RFB_SAY};box-shadow:0 0 0 1.5px #140c2e,0 2px 5px #0009!important}
${t}>span::after{content:"";position:absolute;inset:auto 0 0;height:2.5px;background:#fffaf0}
${b}::after{content:"";position:relative;z-index:1;flex:none;width:7px;height:7px;margin:-4px 0 -2px;background:#fffaf0;box-shadow:1.5px 1.5px 0 #140c2e;transform:rotate(45deg)}
${rfbStamp(M, b)}
${S}${m}{padding:0 2px 2px!important;justify-content:flex-end!important}${S}${m}>span:last-child{height:24px;margin-top:1px!important}${S}[data-rhythm-multi-member-name]{line-height:13px!important}${S}${m}>span:last-child>small{font-size:10px!important;line-height:11px!important;letter-spacing:-.04em}
${S}[data-rhythm-multi-cpu-mark]{left:2px;transform:none}${rfbSeatLow(S)}${S}[data-rhythm-multi-member-badge]{top:-8px!important}${S}${m}>[data-rhythm-multi-chat-bubble]{top:0!important}${S}${m}>[data-rhythm-multi-chat-bubble]::after{content:none}
@container(max-height:108px){/* 切り欠きのある端末などで札が低い時は、顔を大きいまま下へそろえ、吹き出しは名前のすぐ上へ(吹き出しの1行目が印に隠れた) */${rfbSeatPin(T, 54, 15, 12, 4)}}`; };
// 絵のスタンプ(顔×言葉): 言葉は絵の下の縁へ重ねて低くする。--st = 絵の大きさ。言葉は「…」で切らない(1行に入らなければ2行)
const rfbStamp = (M, b) => { const w = `${M} [data-rhythm-multi-stamp-bubble]`; return `${M}{--st:32px}${w}{container-type:normal!important}${b}>.mh-seat-stamp{flex:none;flex-direction:column;gap:0;max-height:none!important;padding:1px 0!important;border-radius:7px!important;${RFB_SAY};box-shadow:0 0 0 1.5px #140c2e,0 2px 5px #0009!important}
${b} .mh-seat-stamp-img{width:var(--st);height:var(--st);max-width:none}${b} .mh-seat-stamp-word{position:relative;margin-top:-8px;padding:0 1px;border-radius:4px;line-height:1.15;letter-spacing:-.06em;${RFB_SAY}}
${b}[data-rhythm-multi-stamp-strip]>span{flex:none;width:100%;height:27px}${b} .mh-seat-stamp-strip-img{width:27px;height:27px;box-shadow:0 0 0 1.5px #140c2e!important}${b} .mh-seat-stamp-strip-word{bottom:0;border-radius:4px;${RFB_SAY}}
${w}[data-rhythm-multi-result-bubble]>span>img{width:var(--st)!important;height:var(--st)!important}${w}[data-rhythm-multi-result-bubble]>span>b{position:relative;margin-top:-8px;padding:0 1px;border-radius:4px;overflow:visible;white-space:normal;overflow-wrap:anywhere;line-height:1.15;text-align:center;${RFB_SAY}}
@media(orientation:portrait){${RFB_H} [data-mh-view-rotation="false"] main[data-rhythm-multi][data-rhythm-multi-step=result]{--st:28px}}@media(max-width:359px){${RFB_H} [data-mh-view-rotation="false"] main[data-rhythm-multi][data-rhythm-multi-step]{--st:25px}${w} b{letter-spacing:-.1em!important}}`; };
// 低い札: 吹き出しは名前のすぐ上へ重ねる(顔の上半分は見える。しっぽは顔へ向ける)
const rfbSeatLow = (T) => { const b = `${T}[data-rhythm-multi-member]>[data-rhythm-multi-chat-bubble]`; return `${b}{order:2;flex-direction:column-reverse!important;justify-content:flex-start!important;top:-1px!important}${b}::after{margin:0 0 -4px;box-shadow:-1.5px -1.5px 0 #140c2e}`; };
// 札の大きさを決めて、中身を下へそろえる(f=顔 n=名前の行 s=下の行 pb=下の余白)
const rfbSeatPin = (T, f, n, s, pb) => `${T}[data-rhythm-multi-member]{--f:clamp(26px,calc(100cqh - ${7 + n + s + pb}px),${f}px);--n:${n}px;--s:${s}px}${T}[data-rhythm-multi-member]::before{flex:1 1 auto}${T}[data-rhythm-multi-member]::after{flex:0 0 ${pb}px}${T}[data-rhythm-multi-member]>span:last-child{margin-top:0!important}${rfbSeatLow(T)}`;
const rfbRoomLow = (h) => { const m = `${h}main[data-rhythm-multi] `; return `${h}main[data-rhythm-multi]>header{gap:3px!important;padding-inline:6px!important}${h}main[data-rhythm-multi]>header>[data-rhythm-multi-timer]{padding-inline:5px!important}${h}main[data-rhythm-multi]>header>[data-rhythm-multi-advance]{padding-inline:6px!important}${m}[data-rhythm-multi-streak-next]{padding-inline:4px!important;letter-spacing:-.06em}${h}main[data-rhythm-multi]>header>div>b{display:none}${h}main[data-rhythm-multi]>header>div>small{font-size:10px!important;line-height:1.2!important}${m}[data-rhythm-multi-results]{margin-top:2px!important;padding:1px 10px 6px!important}${m}[data-rhythm-multi-results]>span:first-child{width:38px!important;height:38px!important}${m}[data-rhythm-multi-team-rank]{width:42px!important;height:42px!important;font-size:23px!important}${m}[data-rhythm-multi-gauge]{margin-top:10px!important}
${m}[data-rhythm-multi-mvp]{left:3px!important;padding:0 4px!important;letter-spacing:-.02em}${m}[data-rhythm-multi-result-chat]{padding-top:2px!important}${m}[data-rhythm-multi-result-chat][data-rhythm-multi-result-chat]>[data-rhythm-multi-chat-open]{height:38px!important;min-height:0!important}${m}[data-rhythm-song-detail]{padding:5px 10px 4px!important;overflow:auto!important}${m}[data-rhythm-difficulty]{height:36px!important}${m}[data-rhythm-difficulty][aria-pressed=true]{height:41px!important}${m}[data-rhythm-difficulty]>b{font-size:16px!important}${m}[data-rhythm-song-act]{margin-top:3px!important}${m}[data-rhythm-song-act] .mhg-plate:not(.thin){height:42px!important;min-height:0!important;margin:0!important;padding-block:0 2px!important;font-size:16px}${m}[data-rhythm-song-footer]{margin-top:3px!important}${m}[data-rhythm-song-footer] button{height:32px!important;min-height:0!important;margin:0!important;padding-block:0 2px!important}${m}[data-rhythm-song-stats]{margin-top:0!important}${m}[data-rhythm-demo-best]{font-size:15px!important;line-height:1.2!important}${m}[data-rhythm-difficulty-lock-hint]{margin:0!important;line-height:1.1;letter-spacing:-.05em}${m}[data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-difficulty-lock-hint]{display:none}${m}[data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-difficulty]:not([aria-pressed=true]){height:35px!important}${m}[data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-song-footer]{margin-top:0!important}${m}[data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-song-act]{margin-top:1px!important}${h}main[data-rhythm-multi]:not([data-rhythm-multi-step=select])>[data-rhythm-multi-cards]{min-height:88px!important}${rfbSeatPin(`${h}main[data-rhythm-multi]:not([data-rhythm-multi-step=select]) `, 46, 16, 12, 3)}${rfbSeatPin(`${h}main[data-rhythm-multi][data-rhythm-multi-step=matching] `, 34, 15, 11, 3)}${h}main[data-rhythm-multi]:not([data-rhythm-multi-step=select]) [data-rhythm-multi-member-name]{font-size:12px!important}${m}[data-rhythm-multi-member]>span.shrink-0{padding:2px}${m}[data-rhythm-multi-drawn-box]>span:first-child{width:52px!important;height:52px!important}${m}[data-rhythm-multi-difficulty]{min-height:46px!important}${m}[data-rhythm-multi-difficulty]>span:first-child{font-size:16px}${m}[data-rhythm-multi-difficulty-need]{line-height:1!important}${m}[data-rhythm-multi-exit-row]{grid-template-columns:104px minmax(0,1fr) 72px!important;gap:5px!important}${m}[data-rhythm-multi-matching] .text-slate-400{letter-spacing:-.05em}${m}[data-rhythm-multi-exit-row] button{padding-inline:2px!important;font-size:11px!important;letter-spacing:-.05em}${m}[data-rhythm-multi-ready]{min-height:46px!important}${m}[data-rhythm-multi-look],${m}[data-rhythm-multi-live-toggle]{min-height:28px!important}`; };
// 縦の結果: 曲名が4行になる長い曲・切り欠きのある端末でも、札の中身(難易度の字)と友情Lv の行が切れないようにする(2026-12-23・まとめの PR の CI。CI の英字は手元より14%広い)
//   吹き出しの段を 58→48px、育ちの札の上下を詰め、「連続」の札は1行に。札の列が低い時(152px 以下 = 難易度の字が2行の時に要る高さ)は、顔を小さくして中身を収める。それでも足りない時は、育ちの札を縮めずに、まとめの欄ごと送る
const rfbMultiResultTall = (V) => { const row = `${V}[data-rhythm-multi-result-row]`, say = `${V}[data-rhythm-multi-result-bubble]`; return `@media(orientation:portrait){${V}[data-rhythm-multi-streak]{padding-inline:5px!important;white-space:nowrap;letter-spacing:-.08em}${V}[data-rhythm-multi-result-cards]{container-type:size}${V}[data-rhythm-buddy-growth-list]{flex-shrink:0!important}${V}[data-rhythm-buddy-growth-list]>*{padding-block:2px!important}${say} [data-ja-keep]{white-space:normal!important}}
@media(orientation:portrait) and (min-height:700px){${V}[data-rhythm-multi-result-cards]{padding-top:48px!important}${V}[data-rhythm-multi-result-bubbles]{height:48px!important}${say}>span{padding:0 2px 1px!important;font-size:10px!important;line-height:1.2!important;letter-spacing:-.06em}${say}[data-rhythm-multi-stamp-bubble]>span>img{width:28px!important;height:28px!important}}
@container(max-height:152px){${row}{padding-bottom:3px!important}${row}>span.shrink-0:first-of-type>:first-child{width:40px!important;height:40px!important}${row}>span.shrink-0:nth-of-type(2){margin-top:1px!important}${row}>[data-rhythm-multi-fc-label]{height:12px;line-height:12px!important}${row}>small:not([data-rhythm-multi-fc-label]){margin-top:1px!important}}`; };
const refreshBeatRoomCss = () => { const M = `${RFB_H} main[data-rhythm-multi]`, G = `${M}>header`, E = `${RFB_H}[data-mh-refresh] main[data-rhythm-mode-select] `, DISC = "url('images/home-refresh/ui/disc-face.webp')", BAND = rfbStone('#352a63', 40, 10, '#ffffff14,#0000 40%,#0006'), PANEL = `background:${RFB_INSET}!important;border:0!important;border-radius:0!important;box-shadow:inset 0 0 0 1px #4f4386!important;clip-path:${rfbCut(8)}`;
  const TOOLS = ['[data-rhythm-buddy-header]', '[data-rhythm-orientation-toggle]', '[data-rhythm-multi-live-header]', '[data-rhythm-multi-options-open]', '[data-rhythm-multi-invite-open]', '[data-rhythm-multi-chat-open]'];
  return `
${M}{background:${RFB_ST} 0 0/240px,#2a2152!important;color:#f6f0ff}
/* 上の帯: 1段目に題と残り時間、2段目に道具を同じ幅で並べる(横は1段) */
${G}{gap:5px!important;padding-bottom:5px!important;background:${BAND}!important;border-bottom:3px solid #e0ad45!important;box-shadow:0 1px 0 #6b430f,0 4px 8px #0008}
${G}>div>b{color:#ffe09a!important;font-size:17px;${RFB_CARVE}}${G}>div>small:not([data-rhythm-multi-streak-next]){color:#d9d0f6!important}${rfbOf(`${M} `, ['[data-rhythm-multi-streak-next]', '[data-rhythm-multi-streak]'])}{background:#a8481a!important}
${rfbOf(`${G}>`, ['[data-rhythm-multi-back]', '[data-rhythm-multi-exit]', ...TOOLS])}{height:44px;min-height:44px!important;padding:0 2px 3px!important;font-size:11px!important;${RFB_IRON}}${G}>[data-rhythm-multi-back]{width:46px;flex:none}${G}>[data-rhythm-multi-chat-open]{padding-top:11px!important;letter-spacing:-.03em}
${rfbOf(`${G}>`, TOOLS)}{order:3;flex:1 1 0;min-width:0!important}${G}>[data-rhythm-multi-live-header]>b{margin-top:3px}${G}>[data-rhythm-buddy-header]{flex-direction:column!important}
${G}>[data-rhythm-multi-live-header][aria-pressed=true]{color:#ffe9a0!important}${G} [data-rhythm-multi-live-lamp]{background:#160f2e!important;box-shadow:inset 0 1px 3px #000,0 0 0 1.5px #05030c,0 1px 0 1.5px #ffffff40!important}${G} [data-rhythm-multi-live-lamp=on]{background:radial-gradient(circle at 35% 30%,#fff,#ffd257 45%,#c97d12)!important}
${G}>[data-rhythm-multi-advance]{order:1;min-height:44px!important;padding:0 10px 4px!important;font-size:13px!important;${RFB_MAIN}}${G}>[data-rhythm-multi-select-time]{order:1;${RFB_IRON}}
${G}>[data-rhythm-multi-timer]{order:1;border-radius:0!important;padding:5px 9px!important;font-size:16px;color:#ffe09a!important;background:${RFB_INSET}!important;box-shadow:inset 0 0 0 1px #8b6a2b;clip-path:${rfbCut(6)}}${G}>[data-rhythm-multi-timer].bg-rose-600{color:#fff!important;background:#a51e34!important}
${G}::after{content:"";order:2;flex:0 0 100%;height:0}${rfbOf(`${M} `, ['[data-rhythm-multi-chat-unread]', '[data-rhythm-buddy-header]>b'])}{right:2px!important;top:2px!important;min-width:16px!important;font-size:10px!important;line-height:16px!important}
${refreshBeatLand(`R main[data-rhythm-multi]>header::after{content:none}R main[data-rhythm-multi]>header{flex-wrap:nowrap!important;gap:4px!important}${rfbOf('R main[data-rhythm-multi]>header>', TOOLS)}{flex:0 1 48px!important;min-width:37px!important}`)}
/* 人の札 */
${M}>[data-rhythm-multi-cards]{border:0!important;background:linear-gradient(#0d0a1fb0,#1a143640)!important}
${M} [data-rhythm-multi-cards]>li:not([data-rhythm-multi-member]){border:0!important;border-radius:6px!important;color:#a99bd8!important;background:radial-gradient(circle at 50% 50%,#070411 0 23px,#5a4d92 24px 25px,#0000 26px),#0d081f70!important;box-shadow:inset 0 2px 7px #000b,inset 0 0 0 1px #4f438680}
${M} [data-rhythm-multi-member]{border:0!important;border-radius:6px!important;background:${rfbStone('#463a80', 60, 20)}!important;box-shadow:inset 0 0 0 1.5px #a99ddb,inset 0 0 0 3px #05030c66,0 3px 0 #130c33,0 5px 8px #0008!important}
${M} [data-rhythm-multi-member][class*="border-cyan-300"]{background:${rfbStone('#6d5cba', 150, 40)}!important;box-shadow:inset 0 0 0 2px #f4d27c,inset 0 0 0 3.5px #8a5a18,0 3px 0 #4a3110,0 5px 8px #0008!important}
${M} [data-rhythm-multi-member]>span.shrink-0{border-radius:50%;padding:5px;background:${DISC} 50% 50%/100% 100%;box-shadow:0 0 0 1.5px #05030c,0 3px 6px #0009}
${M} [data-rhythm-multi-member] small.text-slate-400{color:#d9d0f6!important}${M}:not([data-rhythm-multi-step=select]) [data-rhythm-multi-member] small.text-slate-400{font-size:10px}
${M}[data-rhythm-multi-step=select] [data-rhythm-multi-cards]>li:not([data-rhythm-multi-member]){background:#0d081f70!important}${M}[data-rhythm-multi-step=select] [data-rhythm-multi-member]>span.shrink-0{padding:2px}${rfbSeats(M)}
/* 板のボタン・ランプの札・選ぶ札 */
${M} .mhg-plate:not(.thin){min-height:52px!important;${RFB_MAIN}}${M} .mhg-plate.thin{min-height:44px;${RFB_IRON}}${M} .mhg-plate:disabled{filter:grayscale(.7) brightness(.62)}
${M} [data-rhythm-multi-ranking]{min-height:44px;border:0!important;${RFB_IRON}}
${M} .mhg-tag{border:0!important;color:#efe8ff!important;text-align:left;${rfbPlate('#463a80', 60, 20, 'iron')}}${M} .mhg-tag small{color:#c3b8ea!important}
${M} .mhg-seg{border:0!important;background:none!important;box-shadow:none!important;gap:4px}${M} .mhg-seg>button{min-height:44px!important;border:0!important;border-radius:0!important;color:#bdb0e4!important;background:${RFB_INSET}!important;box-shadow:inset 0 0 0 1px #4f4386!important;clip-path:${rfbCut(6)}}${M} .mhg-seg>button[aria-pressed=true]{color:#fff!important;${rfbPlate('#7a69c4', 30, 20, 'sel')}}
/* 待合い: 合言葉を大きく刻む */
${M} [data-rhythm-multi-wait-panel]{border:0!important;background:linear-gradient(#1a1436d0,#0d0a1ff0)!important}
${M} [data-rhythm-multi-matching]{padding:10px 12px!important;${PANEL}}${M} [data-rhythm-multi-matching] .text-slate-400{color:#c3b8ea!important}${M} [data-rhythm-multi-matching-title].text-lime-200{color:#ffe09a!important}
${M} [data-rhythm-multi-matching] small{font-size:10px}${M} [data-rhythm-multi-room-code]{color:#ffe09a!important;font-size:30px!important;text-shadow:0 -1px 1px #000,0 1px 0 #ffffff4d,0 0 12px #ffb52e59}
${rfbOf(`${M} [data-rhythm-multi-exit-row] `, ['[data-rhythm-multi-ranking]', '[data-rhythm-multi-step-away]'])}{color:#cfc4f2!important;text-shadow:none;border:0!important;border-radius:0!important;background:${RFB_INSET}!important;box-shadow:inset 0 0 0 1px #6a5ca6!important;clip-path:${rfbCut(7)}}
${rfbOf(M, [' .mhg-plate[data-rhythm-multi-leave]', '>header>[data-rhythm-multi-exit]'])}{color:#ffe1df!important;text-shadow:0 1px 2px #000c;${rfbPlate('#7d2b3a', 120, 30, 'iron')}}
${M} [data-rhythm-multi-wait-panel] .mhg-tag{background:${RFB_INSET}!important;border:0!important;border-image:none!important;box-shadow:inset 0 0 0 1px #4f4386!important;clip-path:${rfbCut(7)}}
${M} [data-rhythm-multi-friend-invite]{padding:0!important;border:0!important;background:none!important}${M} [data-rhythm-multi-exit-row]{border-color:#5a4d92!important;background:#171030!important;box-shadow:0 -8px 12px #0d0a1fe6!important}
/* 小さい iPhone(実機で使える高さ678〜720px)では、待ち合わせの欄を少し詰める。「マスモン・助手を呼ぶ」が下の段の裏に隠れないように(2026-12-23) */
@media(orientation:portrait) and (max-height:780px) and (min-height:601px){${RFB_H} [data-mh-view-rotation="false"] main[data-rhythm-multi][data-rhythm-multi-step=matching]>[data-rhythm-multi-cards]{padding-block:9px 6px!important}${(() => { const W = `${RFB_H} [data-mh-view-rotation="false"] main[data-rhythm-multi][data-rhythm-multi-step=matching] `; return `${W}[data-rhythm-multi-wait-panel]{padding:6px 8px!important}${W}[data-rhythm-multi-matching]{padding:6px 12px!important}${W}[data-rhythm-multi-room-code]{font-size:26px!important}${W}[data-rhythm-multi-wait-panel] .mhg-tag{min-height:42px;margin-top:4px;padding-block:3px!important}${W}[data-rhythm-multi-select-time-row]{margin-top:4px!important}${W}[data-rhythm-multi-wait-panel]>div{margin-top:5px!important}${W}[data-rhythm-multi-wait-panel]>div>*+*{margin-top:6px!important}${W}[data-rhythm-multi-confirm]{min-height:48px!important}${W}[data-rhythm-multi-exit-row]{padding-top:6px!important}`; })()}}
/* 選曲: 一覧はひとり用と同じ。下の札だけ部屋の物 */
${M} [data-rhythm-song-select]{background:none!important}${M} [data-rhythm-multi-select-time]{min-height:40px;${RFB_IRON}}${M} [data-rhythm-song-select] p.bg-slate-900\\/80{border-radius:0!important;color:#d9d0f6!important;background:${RFB_INSET}!important;box-shadow:inset 0 0 0 1px #4f4386}
@media(orientation:portrait){${M} [data-rhythm-song-detail]{--j:84px!important;padding-top:7px!important}${M} [data-rhythm-song-act] .mhg-plate:not(.thin){min-height:48px!important}${M} .rbt-row[aria-pressed=true]{min-height:66px!important;padding-block:4px!important}}${M} .mh-multi-select-omakase{min-height:44px;border:0!important;border-radius:0!important;${RFB_IRON}}${M} .mh-multi-select-omakase[aria-pressed=true]{color:#fff!important;${rfbPlate('#7a69c4', 30, 20, 'sel')}}
${refreshBeatLand(`R main[data-rhythm-multi]:not([data-rhythm-multi-step=select]) [data-rhythm-multi-member]{--n:18px;--s:13px;--f:clamp(38px,calc(100cqh - 77px),var(--fm))}R main[data-rhythm-multi]:not([data-rhythm-multi-step=select]) [data-rhythm-multi-member]>[data-rhythm-multi-chat-bubble]>span{font-size:11px}${rfbSeatPin('R main[data-rhythm-multi][data-rhythm-multi-step=matching] ', 52, 18, 13, 6)}
R main[data-rhythm-multi][data-rhythm-multi-step=select] [data-rhythm-multi-member]{padding:0 4px!important}R main[data-rhythm-multi][data-rhythm-multi-step=select] [data-rhythm-multi-member]>span:last-child{align-self:flex-start;margin-top:7px!important}R main[data-rhythm-multi][data-rhythm-multi-step=select] [data-rhythm-multi-member-name]{line-height:12px!important}R main[data-rhythm-multi][data-rhythm-multi-step=select] [data-rhythm-multi-member-sub]{padding-left:3px}
R main[data-rhythm-multi][data-rhythm-multi-step=select] [data-rhythm-multi-cpu-mark]{left:-35px;top:18px;bottom:auto}R main[data-rhythm-multi]{--st:27px}R main[data-rhythm-multi] [data-rhythm-multi-member]>[data-rhythm-multi-chat-bubble]>.mh-seat-stamp{flex-direction:row}R main[data-rhythm-multi] .mh-seat-stamp-word{margin-top:0!important;padding-right:4px!important}
R main[data-rhythm-multi] [data-rhythm-multi-stamp-bubble][data-rhythm-multi-result-bubble]>span{flex-direction:row!important}R main[data-rhythm-multi] [data-rhythm-multi-stamp-bubble][data-rhythm-multi-result-bubble]>span>b{margin-top:0;padding-right:4px}
R main[data-rhythm-multi][data-rhythm-multi-step=select]{--st:23px}R main[data-rhythm-multi][data-rhythm-multi-step=select] [data-rhythm-multi-member]>[data-rhythm-multi-chat-bubble]{position:absolute!important;top:19px!important;right:2px!important;left:38px!important;height:auto;flex-direction:row-reverse!important;align-items:flex-start!important;justify-content:flex-end!important}
R main[data-rhythm-multi][data-rhythm-multi-step=select] [data-rhythm-multi-member]>[data-rhythm-multi-chat-bubble]::after{content:"";margin:5px -4px 0 0;box-shadow:-1.5px 1.5px 0 #140c2e}
R main[data-rhythm-multi] [data-rhythm-song-detail]{padding:8px 12px 6px!important}R main[data-rhythm-multi] [data-rhythm-song-detail] [data-rhythm-song-detail-grid]{--j:clamp(54px,calc(100cqh - 178px),34cqw)!important;--p:calc(var(--j)*.5)!important;row-gap:0!important}R main[data-rhythm-multi] [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-song-detail-grid]{--j:clamp(40px,calc(100cqh - 221px),34cqw)!important}R main[data-rhythm-multi] [data-rhythm-song-detail-grid]{grid-template-areas:'art . title' 'art . stats' '. . .' 'diff diff diff' 'hint hint hint' 'note note note' 'act act act' 'foot foot foot'!important;grid-template-rows:auto auto minmax(0,1fr) auto auto auto auto auto!important}
R main[data-rhythm-multi] [data-rhythm-song-act] .mhg-plate:not(.thin){min-height:46px!important}R main[data-rhythm-multi] [data-rhythm-song-footer] button{min-height:38px!important}R main[data-rhythm-multi]>header>[data-rhythm-multi-chat-open]{font-size:10px!important}
R main[data-rhythm-multi][data-rhythm-multi-step=ready]>div:last-of-type{flex-wrap:wrap;gap:6px 10px!important;padding-top:6px!important}R main[data-rhythm-multi] [data-rhythm-multi-drawn-box]{flex:1 0 100%;width:auto!important;padding:0!important}R main[data-rhythm-multi] [data-rhythm-multi-drawn-box]>span:first-child{width:62px!important;height:62px!important;margin-right:30px}
R main[data-rhythm-multi] [data-rhythm-multi-drawn-box]>.flex-1{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto auto;column-gap:10px;align-items:center}R main[data-rhythm-multi] [data-rhythm-multi-light-look]{grid-area:1/2/3/3;margin:0!important;flex-wrap:nowrap!important}R main[data-rhythm-multi] [data-rhythm-multi-live-toggle]{grid-area:3/2/4/3;justify-self:end;margin-top:3px!important}
R main[data-rhythm-multi] [data-rhythm-multi-drawn]{font-size:18px!important}R main[data-rhythm-multi][data-rhythm-multi-step=ready]>div:last-of-type>.mhg-plate{flex:0 0 32%;width:auto!important}`)}
@media(orientation:landscape) and (max-height:359px){${rfbRoomLow(RFB_H + ' ')}}@media(orientation:portrait) and (max-width:359px){${rfbRoomLow(RFB_H + ' [data-mh-view-rotation="true"] ')}}
@container(max-width:130px){${M} .rbt-row[aria-pressed=true] .rbt-t b{font-size:11px!important;line-height:1.15!important}}
@media(max-width:359px){${M}:not([data-rhythm-multi-step=select]) [data-rhythm-multi-member]{--fm:50px}${rfbOf(`${M} `, ['[data-rhythm-multi-cards] [data-rhythm-multi-member-name]', '[data-rhythm-multi-result-row]>span.truncate'])}{font-size:10px!important;letter-spacing:-.14em!important}${M} [data-rhythm-multi-result-row]{padding-inline:0!important}${M} [data-rhythm-multi-difficulty] [data-rhythm-multi-difficulty-need]{letter-spacing:-.14em}}
/* 背の低い縦(320×568): 詰めて、一覧と「メンバー確定」を最初から見せる */
/* 縦の小さい画面だけ。🔄横は器が横長なので当てない(「順位」が「いつもの」にかぶっていた) */
@media(orientation:portrait) and (max-height:620px){${M.replace(' main', ' [data-mh-view-rotation="false"] main')} [data-rhythm-multi-drawn-box]{position:relative;align-items:flex-start!important}${M.replace(' main', ' [data-mh-view-rotation="false"] main')} [data-rhythm-multi-drawn-box]>.flex-1{padding-top:2px}${M.replace(' main', ' [data-mh-view-rotation="false"] main')} [data-rhythm-multi-drawn-box]>.flex-1>small,${M.replace(' main', ' [data-mh-view-rotation="false"] main')} [data-rhythm-multi-drawn]{padding-right:52px}${M.replace(' main', ' [data-mh-view-rotation="false"] main')} [data-rhythm-multi-drawn-box]>.shrink-0:last-child{position:absolute;top:0;right:4px}${M.replace(' main', ' [data-mh-view-rotation="false"] main')} [data-rhythm-multi-light-look]{flex-wrap:nowrap!important;margin-top:7px!important}${M.replace(' main', ' [data-mh-view-rotation="false"] main')} [data-rhythm-multi-look]{padding-inline:5px!important}${M.replace(' main', ' [data-mh-view-rotation="false"] main')} [data-rhythm-multi-drawn-box]>span:first-child{margin-top:4px}${G}>div>small>.whitespace-nowrap+.whitespace-nowrap{display:none}${rfbOf(`${G}>`, TOOLS)}{height:40px;min-height:40px!important}
${M} [data-rhythm-song-detail]{--j:60px!important}${M} [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]){--j:50px!important}${M} [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-difficulty-lock-hint]{display:none}${M} [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) .mhg-plate:not(.thin){min-height:44px!important}${M} [data-rhythm-song-toolbar]>button{height:40px;min-height:40px!important}${M} [data-rhythm-difficulty-lock-hint]{white-space:nowrap;font-size:9.5px!important;letter-spacing:-.05em}${M} .mh-multi-select-footer button{min-height:40px!important}
${M}[data-rhythm-multi-step=matching]>[data-rhythm-multi-cards]{flex:0 1 96px!important;min-height:86px!important;padding-top:9px!important}${rfbSeatPin(`${M}[data-rhythm-multi-step=matching] `, 38, 13, 11, 3)}
${M} [data-rhythm-multi-wait-panel]{max-height:none!important;padding:5px 8px!important}${M} [data-rhythm-multi-matching]{padding:6px 10px!important}${M} [data-rhythm-multi-room-code]{font-size:25px!important}${M} [data-rhythm-multi-select-time-row]{flex-wrap:nowrap!important;gap:5px!important}${M} [data-rhythm-multi-select-time-row]>small{flex:none;width:44px;white-space:normal;word-break:keep-all;line-height:1.15}${M} .mhg-seg>button{min-width:42px!important;padding-inline:2px!important}
${M} .mhg-tag{min-height:40px;padding-block:2px 4px!important}${M} [data-rhythm-multi-confirm]{min-height:46px!important}${M} [data-rhythm-multi-exit-row]{padding-top:5px!important;gap:5px!important}}
/* 少し低い縦(iPhone の Safari 390×664・375×667 など): SINGULARITY の札の1段が増えた曲では、曲の一覧が 45px しか残らなかった。
   ジャケットを小さくし、錠の説明を1行にして(幅の狭い端末は、札の錠だけにして)、一覧を 80px より多く見せる */
@media(orientation:portrait) and (min-height:621px) and (max-height:700px){${M} [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]){--j:56px!important}${M} [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-difficulty-lock-hint]{white-space:nowrap;font-size:9.5px!important;letter-spacing:-.05em}}
@media(orientation:portrait) and (min-height:621px) and (max-height:700px) and (max-width:389px){${M} [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]){--j:50px!important}${M} [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) [data-rhythm-difficulty-lock-hint]{display:none}${M} [data-rhythm-song-detail]:has([data-rhythm-difficulty=SINGULARITY]) .mhg-plate:not(.thin){min-height:46px!important}${M} [data-rhythm-song-toolbar]>button{height:42px;min-height:42px!important}}
/* 横の曲選び: 2行になった席の吹き出しが、席の札の下へ 10px はみ出して曲の一覧に重なっていた。札の下の辺にそろえ、上へ伸ばす。低い横のチャットは、発言の一覧を 150px 残す */
${refreshBeatLand('R main[data-rhythm-multi][data-rhythm-multi-step=select] [data-rhythm-multi-member]>[data-rhythm-multi-chat-bubble]:not([data-rhythm-multi-stamp-bubble]){top:auto!important;bottom:1px!important}R main[data-rhythm-multi] [data-rhythm-multi-chat-sheet] [data-rhythm-buddy-talk-tip]{padding-block:4px!important}')}
/* 難易度選びも、SINGULARITY の1段(32px)が増えた分だけ詰める。詰めないと「準備完了」が画面の下へ切れる(390×844 のホーム画面から開いた iPhone で 30px)。
   高い縦はジャケットを小さく・低い縦は見た目の列と「準備完了」を低く・横は段のすき間を狭く。どれも、その曲に SINGULARITY がある時だけ */
@media(orientation:portrait) and (min-height:730px){${RFB_H} [data-mh-view-rotation="false"] main[data-rhythm-multi]:has([data-rhythm-multi-difficulty=SINGULARITY]) [data-rhythm-multi-drawn-box]>span:first-child{--dj:clamp(62px,calc(var(--mh-vh) - env(safe-area-inset-top) - env(safe-area-inset-bottom) - 608px),200px)}}
@media(orientation:portrait) and (max-height:620px){${M}:has([data-rhythm-multi-difficulty=SINGULARITY]) [data-rhythm-multi-light-look]{margin-top:2px!important}${M}:has([data-rhythm-multi-difficulty=SINGULARITY]) [data-rhythm-multi-ready]{min-height:44px!important;height:44px!important}${M}:has([data-rhythm-multi-difficulty=SINGULARITY]) .mhg-tag{min-height:34px}}
${refreshBeatLand('R main[data-rhythm-multi][data-rhythm-multi-step=ready]:has([data-rhythm-multi-difficulty=SINGULARITY])>div:last-of-type{row-gap:3px!important;padding-top:2px!important}')}
/* 難易度選び: ジャケットの後ろから円盤石 */
${M}[data-rhythm-multi-step=ready]>div:last-of-type{border:0!important;border-top:3px solid #e0ad45!important;background:${BAND}!important;box-shadow:0 -1px 0 #6b430f}
${M} [data-rhythm-multi-drawn-box]{border-radius:0!important;background:none!important}${M} [data-rhythm-multi-drawn-box]>span:first-child{position:relative;margin-right:26px}${M} [data-rhythm-multi-drawn-box]>span:first-child::before{content:"";position:absolute;left:36%;top:4%;width:92%;height:92%;border-radius:50%;background:${DISC} 50% 50%/100% 100%;box-shadow:0 0 0 1.5px #05030c,0 5px 9px #0009}${M} [data-rhythm-multi-drawn-box]>span:first-child>*{position:relative}
${[[160, 3], [192, 4]].map(([h, n]) => `@container(min-height:${h}px){${M}:not([data-rhythm-multi-step=select]) [data-rhythm-multi-member]>[data-rhythm-multi-chat-bubble]>span{-webkit-line-clamp:${n}}}`).join('')}
/* ジャケットは、残りの高さに合わせて縮める。200px の決め打ちだと、実機の高さ(390×797 など)や長い曲名で「準備完了」が下へはみ出した(2026-12-23)。572px = 上の帯・札の列・曲名2行・「◯◯の希望の曲にしたよ」・難易度・「準備完了」 */
@media(orientation:portrait) and (min-height:730px){${RFB_H} [data-mh-view-rotation="false"] main[data-rhythm-multi][data-rhythm-multi-step=ready]{--st:46px}${RFB_H} [data-mh-view-rotation="false"] main[data-rhythm-multi] [data-rhythm-multi-drawn-box]{flex-wrap:wrap;justify-content:center;row-gap:12px;padding-top:14px!important}${RFB_H} [data-mh-view-rotation="false"] main[data-rhythm-multi] [data-rhythm-multi-drawn-box]>span:first-child{--dj:clamp(96px,calc(var(--mh-vh) - env(safe-area-inset-top) - env(safe-area-inset-bottom) - 572px),200px);width:var(--dj);height:var(--dj);margin:0 calc(var(--dj)*.34) 0 0}${RFB_H} [data-mh-view-rotation="false"] main[data-rhythm-multi] [data-rhythm-multi-drawn-box]>.flex-1{flex:1 1 70%}}
${M} [data-rhythm-multi-drawn]{${RFB_CARVE}}${M} [data-rhythm-multi-look]{min-height:32px!important;border:0!important;border-radius:0!important;color:#bdb0e4!important;background:${RFB_INSET}!important;box-shadow:inset 0 0 0 1px #4f4386;clip-path:${rfbCut(5)}}${M} [data-rhythm-multi-look][aria-pressed=true]{color:#fff!important;transform:none!important;background:#7a69c4!important;box-shadow:inset 0 0 0 1.5px #f4d27c!important}
${M} [data-rhythm-multi-live-toggle]{min-height:32px!important;border:0!important;border-radius:0!important;color:#efe8ff!important;background:#54479a!important;box-shadow:inset 0 0 0 1px #a99ddb;clip-path:${rfbCut(5)};transform:none!important}
${M} [data-rhythm-multi-difficulty]{border:0!important;border-radius:0!important;opacity:1!important;color:var(--d)!important;background:linear-gradient(#000a,#0000 55%),#1b1338!important;box-shadow:inset 0 0 0 1px #4f4386,inset 0 -3px 0 var(--db)!important;clip-path:${rfbCut(7)}}${M} [data-rhythm-multi-difficulty]>span:first-child{font-size:20px;font-weight:900}${M} [data-rhythm-multi-difficulty]>span:nth-child(2){font-size:10px;letter-spacing:-.03em}${M} [data-rhythm-multi-difficulty-need]{font-size:10px!important;letter-spacing:-.08em;opacity:1!important}
${M} [data-rhythm-multi-difficulty].bg-fuchsia-600{color:#fff!important;text-shadow:0 1px 2px #000b;${rfbPlate('#c23a66', 30, 20, 'key')}}${M} [data-rhythm-multi-difficulty][data-rhythm-multi-difficulty-locked="1"]{color:#8a86a0!important;background:#211e36!important;box-shadow:none!important}
${M} [data-rhythm-multi-difficulty=SINGULARITY]{clip-path:none!important;min-height:0!important}
${Object.entries(RFB_DIFF).map(([k, [d, b]]) => `${M} [data-rhythm-multi-difficulty=${k}]{--d:${d};--db:${b}}${M} [data-rhythm-multi-difficulty=${k}].bg-fuchsia-600{background:${rfbStone(b, 30, 20)}!important}`).join('')}
${M} [data-rhythm-multi-ready-done]{border:0!important;color:#c9ffe4!important;${rfbPlate('#2f7a62', 60, 20, 'iron')}}
/* 抽選: 大きい円盤石が回って、止まった曲に決まる */
${M} [data-rhythm-multi-shuffle]{border:0!important;background:none!important}${M} [data-rhythm-multi-shuffle]>b:first-child{color:#ffe09a!important}
${M} [data-rhythm-multi-shuffle]>span{position:relative}${M} [data-rhythm-multi-shuffle]>span::before{content:"";position:absolute;inset:-26px;border-radius:50%;background:${DISC} 50% 50%/100% 100%;box-shadow:0 0 0 2px #05030c,0 10px 22px #000a;animation:rfbTurn .9s linear infinite}${M} [data-rhythm-multi-shuffle].border-amber-300>span::before{animation:none}${M} [data-rhythm-multi-shuffle]>span>*{position:relative}
${M}[data-rhythm-multi-step=shuffle] ul>li{border-radius:0!important;background:${RFB_INSET}!important;box-shadow:inset 0 0 0 1px #4f4386}${M}[data-rhythm-multi-step=shuffle] ul>li[class*="amber-500"]{background:linear-gradient(90deg,#7363c4,#4a3d8c)!important;box-shadow:inset 4px 0 0 #ffd65c!important}
/* みんなの結果: 組のランクを円盤石に刻む */
${M} [data-rhythm-multi-results]{gap:9px!important;border:0!important;border-radius:0!important;padding:8px 11px 11px!important;${rfbPlate('#5b4fa0', 150, 40, 'gold')}}${M} [data-rhythm-multi-results]>span:first-child{width:52px;height:52px}${M} [data-rhythm-multi-result-title]{line-height:1.2!important}
${M} [data-rhythm-multi-team-rank-label]{font-size:10px!important;letter-spacing:-.06em}${M} [data-rhythm-multi-drawn-box] small{font-size:10px!important}${M} [data-rhythm-multi-results] .text-slate-400{color:#d9d0f6!important;font-size:12px}${M} [data-rhythm-multi-results]>div:last-child{width:66px}
${M} [data-rhythm-multi-team-rank]{display:grid;place-items:center;width:58px;height:58px;border-radius:50%;font-size:34px!important;font-style:italic;color:#fff2b8!important;text-shadow:1.5px 1.5px 0 #140c22,-1.5px 1.5px 0 #140c22,1.5px -1.5px 0 #140c22,-1.5px -1.5px 0 #140c22,0 3px 3px #000!important;filter:none!important;background:${DISC} 50% 50%/100% 100%;box-shadow:0 0 0 1.5px #05030c,0 4px 7px #0009}
${M}[data-rhythm-multi-step=result] div.bg-slate-800.rounded-full{height:13px;background:#0a0618!important;box-shadow:inset 0 2px 4px #000,0 1px 0 #ffffff26}${M}[data-rhythm-multi-step=result] div.bg-slate-800.rounded-full>.bg-gradient-to-r{background:linear-gradient(#fff0b0,#e2b048 45%,#a8701c)!important}
${M} [data-rhythm-multi-result-row]{border:0!important;border-radius:6px!important;background:${rfbStone('#463a80', 60, 20)}!important;box-shadow:inset 0 0 0 1.5px #a99ddb,inset 0 0 0 3px #05030c66,0 3px 0 #130c33,0 5px 8px #0008!important}
${M} [data-rhythm-multi-result-row].mhmv-mvp{background:${rfbStone('#8a6a2c', 150, 40)}!important;box-shadow:inset 0 0 0 2px #f4d27c,inset 0 0 0 3.5px #8a5a18,0 3px 0 #4a3110,0 5px 8px #0008!important}
${M} [data-rhythm-multi-result-row]>span.shrink-0:first-of-type{border-radius:50%;padding:5px;margin:-5px 0;background:${DISC} 50% 50%/100% 100%;box-shadow:0 0 0 1.5px #05030c,0 3px 6px #0009}${M} [data-rhythm-multi-score]{color:#ffe09a;font-size:15px!important;text-shadow:0 1px 2px #000c}
${M} [data-rhythm-multi-result-bubble]>span{padding:1px 1px 2px!important;border:0!important;border-radius:7px!important;font-size:10px!important;line-height:1.2!important;letter-spacing:-.08em;${RFB_SAY};box-shadow:0 0 0 1.5px #140c2e,0 2px 6px #000a!important}${M} [data-rhythm-multi-result-bubble]>span>i{width:9px;height:9px;bottom:-4.5px;border-width:0 1.5px 1.5px 0!important;border-color:#140c2e!important;background:#fffaf0!important}
${M} [data-rhythm-multi-result-row]>small:not([data-rhythm-multi-fc-label]){font-size:10px!important;line-height:1.15!important}
/* 札の列の高さで中身を詰める(切り欠きのある端末・育ちの札が多い時に、難易度の字が札の枠で切れた) */
${M} [data-rhythm-multi-result-cards]{container-type:size}@media(orientation:portrait){${RFB_H} [data-mh-view-rotation="false"] main[data-rhythm-multi] [data-rhythm-multi-result-row]>small:not([data-rhythm-multi-fc-label]){color:#efe8ff!important;background:none!important;text-shadow:0 1px 2px #000,0 0 3px #000}${rfbOf(`${RFB_H} [data-mh-view-rotation="false"] main[data-rhythm-multi] `, ['[data-rhythm-multi-member]>[data-rhythm-multi-chat-bubble]:not([data-rhythm-multi-stamp-bubble])>span', '[data-rhythm-multi-result-bubble]:not([data-rhythm-multi-stamp-bubble])>span'])}{padding-inline:1px!important;letter-spacing:-.09em!important}}
@container(max-height:134px){${M} [data-rhythm-multi-result-row]{padding:5px 1px 3px!important}${M} [data-rhythm-multi-result-row]>span.shrink-0:first-of-type>:first-child{width:36px!important;height:36px!important}${M} [data-rhythm-multi-result-row]>span.shrink-0:nth-of-type(2){margin-top:2px}${M} [data-rhythm-multi-fc-label]{height:12px;line-height:12px!important}${M} [data-rhythm-multi-result-row]>small:not([data-rhythm-multi-fc-label]){margin-top:1px!important}}
${M}[data-rhythm-multi-step=result] .rounded-full>span>small{font-size:10px!important}
${M} [data-rhythm-multi-self-mark]{position:absolute;z-index:21;left:50%;top:100%;margin-top:-13px;transform:translateX(-50%);padding:0 3px;border-radius:3px;font-size:10px;font-weight:900;line-height:12px;letter-spacing:-.04em;white-space:nowrap;color:#1c1236;background:#ffd65c;box-shadow:0 0 0 1.5px #140c2e}
${rfbMultiResultTall(`${RFB_H} [data-mh-view-rotation="false"] main[data-rhythm-multi] `)}
${M}[data-rhythm-multi-step=result]>b[aria-hidden]{display:none}${M}[data-rhythm-multi-step=result]>div:last-of-type:not([data-rhythm-multi-stats]){border:0!important;border-top:3px solid #e0ad45!important;background:${BAND}!important}
${M} [data-rhythm-buddy-growth-list]>*{border:0!important;border-radius:0!important;background:${RFB_INSET}!important;box-shadow:inset 3px 0 0 #9bd66b,inset 0 0 0 1px #4f4386!important}
${rfbOf(`${M} `, ['[data-rhythm-multi-chat-stamp]', '[data-rhythm-multi-result-chat]>[data-rhythm-multi-chat-open]'])}{padding-bottom:3px!important;${RFB_IRON}}${M} [data-rhythm-multi-result-chat]>[data-rhythm-multi-chat-open]{min-height:44px!important;justify-content:center}
${rfbOf(M, [`${'>header'} [data-rhythm-orientation-toggle]`, ' [data-rhythm-multi-result-orientation] button'])}{height:44px;min-height:44px!important;padding:0 4px 3px!important;font-size:11px!important;${RFB_IRON}}
${refreshBeatLand(`R main[data-rhythm-multi] [data-rhythm-multi-results]{gap:8px!important;padding:2px 10px 7px!important;margin-top:4px!important}R main[data-rhythm-multi] [data-rhythm-multi-results]>span:first-child{width:44px!important;height:44px!important}
R main[data-rhythm-multi] [data-rhythm-multi-results]>.flex-1:not(.hidden){flex:1 1 0!important;max-width:none!important}R main[data-rhythm-multi] [data-rhythm-multi-results]>.hidden{flex:0 0 clamp(152px,31%,300px)!important}R main[data-rhythm-multi] [data-rhythm-multi-result-title]{line-height:1.12!important}R main[data-rhythm-multi] [data-rhythm-multi-results] .text-slate-400{line-height:1.25}
R main[data-rhythm-multi] [data-rhythm-multi-streak-wide]{display:block;width:max-content;margin-top:4px!important;padding-inline:5px!important;letter-spacing:-.045em}R main[data-rhythm-multi] [data-rhythm-multi-results]>div:last-child{position:relative;width:66px;flex-direction:column}
R main[data-rhythm-multi] [data-rhythm-multi-team-rank-label]{position:absolute;bottom:-3px;padding:0 3px;border-radius:3px;font-size:10px!important;line-height:13px!important;letter-spacing:-.08em;color:#ffe9a0!important;background:#1d1440;box-shadow:0 0 0 1.5px #8a5a18}R main[data-rhythm-multi] [data-rhythm-multi-team-rank]{width:46px;height:46px;margin-block:-1px;padding-bottom:7px;font-size:26px!important}R main[data-rhythm-multi] [data-rhythm-multi-gauge]>span:last-child>small{transform:translateX(-22%)}
R main[data-rhythm-multi] [data-rhythm-multi-result-cards]{padding-top:30px!important}R main[data-rhythm-multi] [data-rhythm-multi-result-bubbles]{height:30px!important}R main[data-rhythm-multi] [data-rhythm-multi-result-bubble]>span{font-size:11px!important;line-height:1.15!important}R main[data-rhythm-multi] [data-rhythm-multi-result-orientation]{align-self:center}
R main[data-rhythm-multi][data-rhythm-multi-step=result]>div:last-of-type:not([data-rhythm-multi-stats]){padding-top:4px!important;padding-bottom:calc(4px + var(--mh-sa-bottom,0px))!important}R main[data-rhythm-multi][data-rhythm-multi-step=result]>div:last-of-type .mhg-plate{height:46px!important;min-height:0!important;margin:0!important;padding-block:0 2px!important}R main[data-rhythm-multi] [data-rhythm-buddy-growth-list]{padding-bottom:2px}R main[data-rhythm-multi] [data-rhythm-buddy-growth-list]>*{padding-block:1px!important;line-height:1.2!important}R main[data-rhythm-multi] [data-rhythm-buddy-growth-list]>:only-child{grid-column:1/-1}
R main[data-rhythm-multi] [data-rhythm-multi-result-row]>span.shrink-0:first-of-type{padding:4px;margin:-4px 0}R main[data-rhythm-multi] [data-rhythm-multi-result-chat]{padding-top:3px!important}R main[data-rhythm-multi] [data-rhythm-multi-result-chat]>*,R main[data-rhythm-multi] [data-rhythm-multi-result-chat] button{min-height:36px!important}R main[data-rhythm-multi] [data-rhythm-multi-result-chat][data-rhythm-multi-result-chat]>[data-rhythm-multi-chat-open]{height:40px!important;min-height:0!important}R main[data-rhythm-multi] [data-rhythm-multi-result-cards]{padding-bottom:0!important}R main[data-rhythm-multi] [data-rhythm-multi-mvp]{top:2px!important;left:6px!important;transform:none!important;font-size:10px!important;padding:1px 6px!important}`)}
@media(max-width:359px){${M} [data-rhythm-multi-results]{gap:8px!important;padding:5px 9px 9px!important}${M} [data-rhythm-multi-results]>span:first-child{width:44px;height:44px}${M} [data-rhythm-multi-results] .text-slate-400{font-size:10px}${M} [data-rhythm-multi-results]>div:last-child{width:58px}${M} [data-rhythm-multi-team-rank]{width:50px;height:50px;font-size:29px!important}
${M} [data-rhythm-multi-result-row]>span.shrink-0:first-of-type{padding:3px;margin:-3px 0}${M} [data-rhythm-multi-score]{font-size:12.5px!important}${M} [data-rhythm-multi-mvp]{top:1px!important;font-size:10px!important;padding:1px 6px!important}}
/* 上に重なるシート(チャット・招待・入口の2つ) */
${rfbOf(`${M} `, ['[data-rhythm-multi-chat-sheet]', '[data-rhythm-multi-invite-sheet]'])},${E}[data-rhythm-mode-free-sheet],${E}[data-rhythm-mode-private-sheet]{border:0!important;border-top:3px solid #e0ad45!important;border-radius:0!important;color:#f6f0ff;background:linear-gradient(#1a143699,#0d0a1fcc),${RFB_ST} 0 0/240px,#2a2152!important;box-shadow:0 -1px 0 #6b430f,0 -12px 24px #000a!important}
/* チャット */
${rfbOf(`${M} `, ['[data-rhythm-multi-chat-close]', '[data-rhythm-multi-invite-sheet]>div:first-child>button', '[data-rhythm-buddy-talk-tip]>button', '[data-rhythm-multi-chat-mode-chip]', '[data-rhythm-buddy-ask-toggle]', '[data-rhythm-buddy-ask-chip]'])}{min-height:40px;padding:0 12px 3px!important;border:0!important;${RFB_IRON}}${M} [data-rhythm-buddy-talk-tip]{border:0!important;border-radius:0!important;background:${RFB_INSET}!important;box-shadow:inset 3px 0 0 #9bd66b,inset 0 0 0 1px #4f4386}
${M} [data-rhythm-multi-chat-list]{border-radius:0!important;background:#0705118c!important;box-shadow:inset 0 2px 7px #000b}${M} [data-rhythm-multi-chat-mode-btn]{min-height:40px!important;border-radius:0!important;color:#bdb0e4!important;background:${RFB_INSET}!important;box-shadow:inset 0 0 0 1px #4f4386;clip-path:${rfbCut(6)}}${M} [data-rhythm-multi-chat-mode-btn].bg-cyan-600{color:#fff!important;${rfbPlate('#7a69c4', 30, 20, 'sel')}}
${M} [data-rhythm-multi-chat-input]{border:0!important;border-radius:0!important;background:#070411!important;box-shadow:inset 0 3px 8px #000,inset 0 0 0 1px #8d80c4}${M} [data-rhythm-multi-chat-send]{min-width:64px;${RFB_MAIN}}${M} [data-rhythm-multi-chat-send]:disabled{filter:grayscale(.7) brightness(.62)}
/* 一緒に遊ぶ相手を呼ぶ */
${M} [data-rhythm-buddy-sheet]{border:0!important;border-top:3px solid #e0ad45!important;border-radius:0!important;background:linear-gradient(#1a143699,#0d0a1fcc),${RFB_ST} 0 0/240px,#2a2152!important}${M} [data-rhythm-buddy-sheet]>div:first-child .text-lime-200,${M} [data-rhythm-buddy-sheet]>div:first-child b{color:#ffe09a!important}
${M} [data-rhythm-buddy-sheet] button.rounded-full.bg-slate-800{min-height:44px!important;min-width:44px!important;${RFB_IRON}}${M} [data-rhythm-buddy-tab]{min-height:44px!important;border:0!important;border-radius:0!important;color:#bdb0e4!important;background:${RFB_INSET}!important;box-shadow:inset 0 0 0 1px #4f4386!important;clip-path:${rfbCut(7)}}${M} [data-rhythm-buddy-tab].border-2{color:#fff!important;${rfbPlate('#7a69c4', 30, 20, 'sel')}}
${M} [data-rhythm-buddy-picker] button:not([data-rhythm-buddy-card]){border:0!important;padding-bottom:7px!important;${RFB_IRON}}${M} [data-rhythm-buddy-card]{border:0!important;border-radius:8px!important;background:${rfbStone('#463a80', 60, 20)}!important;box-shadow:inset 0 0 0 1.5px #a99ddb,0 3px 0 #130c33!important}
${M} [data-rhythm-buddy-multi]{border:0!important;${PANEL}}${M} [data-rhythm-buddy-call-all]{min-height:52px!important;${RFB_MAIN}}${M} [data-rhythm-buddy-call-all]:disabled{filter:grayscale(.7) brightness(.62)}
${E}[data-rhythm-mode-private-sheet]>section{padding:10px 12px 14px!important;${PANEL}}${E}[data-rhythm-mode-private-sheet]>div>span:first-child{display:none!important}
${rfbOf(E, ['[data-rhythm-mode-private-sheet]>div>button', '[data-monbeat-lobby-head]>button', '[data-rhythm-multi-room-list-back]'])}{min-height:44px!important;border:0!important;padding:0 14px 3px!important;${RFB_IRON}}
${rfbOf(E, ['[data-rhythm-multi-create]', '[data-monbeat-lobby-actions]>[data-rhythm-multi-free-create]', '[data-rhythm-multi-room-list-create]'])}{min-height:56px!important;border:0!important;${RFB_MAIN}}${E}[data-rhythm-multi-join]{min-height:52px!important;${RFB_IRON}}
${E}[data-rhythm-multi-code-input]{border:0!important;border-radius:0!important;color:#ffe09a!important;font-size:26px!important;background:#070411!important;box-shadow:inset 0 3px 8px #000,inset 0 0 0 1px #8b6a2b}
${E}[data-monbeat-lobby-actions]>button{min-height:64px;padding:4px 14px 5px!important;border:0!important;${rfbPlate('#5b4fa0', 60, 20, 'iron')}}${E}[data-monbeat-lobby-actions]>button b{font-size:17px!important}${E}[data-monbeat-lobby-actions]>button>span:first-child{display:none!important}${E}[data-monbeat-lobby-actions]>button small{color:#d9d0f6!important}${E}[data-monbeat-lobby-actions]>[data-rhythm-multi-free-create] small{color:#4a2c05!important;text-shadow:none}
${E}[data-monbeat-lobby-head]{border-color:#5a4d92!important}${E}[data-monbeat-lobby-head]>span:first-child{display:none!important}
`; };

// ==== 曲えらびの円盤を回す(2026-12-22 社長「ゆっくり回す」) ====
// 選んだ曲の円盤だけを、試聴が流れている間だけ回す。ランクの字と縁は回らない。
// 回さない時: 端末の「動きを減らす」/ 軽量モード / 描く回数・画質の「省電力」/ 曲の音量0 / 電池が残り2割以下で充電していない時
// (電池の残りが読める端末だけ。iPhone の低電力モードは、ブラウザからは分からない)
const RFB_LISTEN = { on: false, low: false, el: null, watch: false };
const rfbListenApply = () => { const el = RFB_LISTEN.el; if (!el) return; const v = RFB_LISTEN.on && !RFB_LISTEN.low ? '1' : '0', now = el.getAttribute('data-rbt-listen'); if (v !== now && (v === '1' || now !== null)) el.setAttribute('data-rbt-listen', v); };
const refreshBeatListen = (playing, settings) => {
  if (!homeRefreshOn()) return;
  const s = settings || {};
  RFB_LISTEN.on = !!playing && !prefersReducedMotion() && !s.lightweightMode && s.frameRateMode !== 'POWER_SAVE' && s.renderQuality !== 'SAVE' && Number(s.bgmVolume) > 0;
  if (RFB_LISTEN.on && !RFB_LISTEN.watch) {
    RFB_LISTEN.watch = true;
    try { if (typeof navigator !== 'undefined' && typeof navigator.getBattery === 'function') navigator.getBattery().then((b) => { const see = () => { RFB_LISTEN.low = !b.charging && b.level <= 0.2; rfbListenApply(); }; see(); b.addEventListener('levelchange', see); b.addEventListener('chargingchange', see); }).catch(() => {}); } catch (_) { /* 読めない端末は、電池では止めない */ }
  }
  rfbListenApply();
};
// 流れ始めた試聴を受け取り、止める時に円盤も止まるようにして返す。公開の印が切なら、受け取った物をそのまま返す
const refreshBeatListenHandle = (audio, settings) => { if (!homeRefreshOn()) return audio; refreshBeatListen(true, settings); return { stop: () => { refreshBeatListen(false); audio.stop(); } }; };
// 選んだ曲の欄が画面に出た時・消えた時に覚える(流れている途中で開いても、すぐ回る)
const refreshBeatListenRef = (el) => { RFB_LISTEN.el = el || null; rfbListenApply(); };

// 切り欠きの余白を1回だけにする(2026-12-23)。上下の余白は body が持っている(index.html の body の padding)ので、その中に収まる画面がもう1度取ると、
//   ホーム画面に追加した iPhone で、見出しの上が47〜59px空き、縦が足りずに難易度選びの「準備完了」や入口の道具の列が画面の下へ押し出された。
//   全面に重ねる窓(.fixed)は body の外側まで広がるので、今までどおり自分で余白を持つ。左右は body が持っていないので、ランキングと部屋は画面の側で取る(戻る・順位の列が切り欠きに入っていた)。🔄横(data-mh-view-rotation="true")は、回した器がもう0にしている
const RFB_ROOTS = ['main[data-rhythm-demo-home]', '[data-rhythm-result]', 'main[data-rhythm-mode-select]', 'main[data-rhythm-ranking]', 'main[data-rhythm-multi]', 'main[data-rbto]', 'main[data-rhythm-demo-help]', 'main[data-rhythm-note-dex]', 'main[data-rhythm-demo-monsters-screen]'];
const refreshBeatSafeCss = () => { const V = `${RFB_H} [data-mh-view-rotation="false"] `; const LR = '{padding-left:var(--mh-sa-left,0px);padding-right:var(--mh-sa-right,0px)}'; return `@media(orientation:landscape){${V}[data-rhythm-mode-ranking-layer]${LR}${V}main[data-rhythm-ranking]${LR}${V}main[data-rhythm-multi]${LR}${V}.mhdg${LR}${rfbOf(`${V}main[data-rhythm-multi] `, ['[data-rhythm-multi-stats]', '[data-rhythm-multi-chat-sheet]', '[data-rhythm-multi-invite-sheet]'])}{padding-left:max(12px,var(--mh-sa-left,0px));padding-right:max(12px,var(--mh-sa-right,0px))}${V}[data-rhythm-mode-ranking-layer]>*{--mh-sa-left:0px;--mh-sa-right:0px}}${rfbOf(V, RFB_ROOTS)}{--mh-sa-top:0px;--mh-sa-bottom:0px}${rfbOf(V, [...RFB_ROOTS.map((r) => `.fixed ${r}`), ...RFB_ROOTS.map((r) => `${r} .fixed`)])}{--mh-sa-top:var(--mh-safe-top,env(safe-area-inset-top));--mh-sa-bottom:var(--mh-safe-bottom,env(safe-area-inset-bottom))}`; };
// マルチの選曲の並び(2026-12-26 社長「縦をこの横仕様にしてもっとみやすくしたい」)。main の data-mls(77-screen-rhythm-multi.jsx の rhythmMultiSelectLayoutNow)で形を分ける。
//   wide = 広い画面(縦でも横でも): 左に絞り込みと曲の一覧・右に選んだ曲 / slim = ふつうの縦: 選んだ曲の欄を低くして、一覧を5曲以上見せる / low = 低い横・🔄横: 今の3列のまま
// 目立たせるのは「選んでいる曲」と「この曲で決定」だけ。道具・絞り込み・参加者は平らな濃い板に落とす。1人の曲選びには効かない
// 広い画面の、1人の結果(2026-12-26 r1226-051)。左に曲と経験値・右に点と判定。下の知らせは横いっぱい
const refreshBeatWideResultCss = () => {
  const U = `${RFB_H} [data-rhythm-result][data-rbt][data-rbt]:not([data-mh-view-rotation="true"] *)`, u = `${U} `, s = `${u}[data-rhythm-result-scroll]`;
  return `@media(min-width:640px) and (min-height:600px){
${RFB_H} #root>div:has([data-rhythm-result][data-rbt]){max-width:1280px!important}
${U}{--w:clamp(180px,min(26vw,34vh),330px);--j:calc(var(--w)*.86)}
${s}{container-type:normal!important;display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr)!important;grid-auto-rows:auto;align-content:start!important;column-gap:22px!important;row-gap:0!important;padding:16px 20px 14px!important}
${s}>[data-rhythm-result-summary],${s} [data-rhythm-result-summary-main]{display:contents!important}
${s} [data-rhythm-result-song]{grid-column:1!important;grid-row:1/span 2!important;align-self:start}
${u}[data-rhythm-result-song]::before{left:-20px;right:-22px}
${u}[data-rhythm-result-song-name]{font-size:24px!important}${u}[data-rhythm-result-level-row]{font-size:14px!important}
${u}.rbt-mon{right:-14px;max-width:230px}
${s} [data-rhythm-result-score-card]{grid-column:2!important;grid-row:1!important;margin:0!important;padding:16px 20px 20px!important}
${u}[data-rhythm-result-score-card] [data-rhythm-result-score]{font-size:58px!important;line-height:1.1!important}
${s} [data-rhythm-result-summary-judgments]{grid-column:2!important;grid-row:2/span 24!important;margin:16px 0 0!important;align-self:start}
${u}[data-rhythm-result-judgment-table]{padding:8px 16px!important;font-size:16px!important}${u}[data-rhythm-result-judgment-table]>dt,${u}[data-rhythm-result-judgment-table]>dd{line-height:clamp(24px,4.4vh,46px)!important}
${u}[data-rhythm-max-combo]{font-size:46px!important}
${s}>[data-player-rank-gain]{grid-column:1!important;grid-row:3/span 23!important;align-self:start!important;margin:16px 0 0!important}
${rfbOf(`${s}>`, RFB_NEWS)}{grid-column:1/-1!important;grid-row:auto!important;margin-top:16px!important}
${u}[data-rhythm-result-actions]{padding-inline:20px!important}
@media(max-width:759px){${u}[data-player-rank-gain]{padding-inline:10px!important}${u}[data-player-rank-gain] .mh-prxb>div:first-child{flex-wrap:nowrap!important;column-gap:5px!important;white-space:nowrap}${u}[data-player-rank-gain-add]{font-size:16px!important}${u}[data-player-rank-gain] .mh-prxb>div:first-child>span:last-child{font-size:11px!important;letter-spacing:-.04em}${s}{column-gap:12px!important;padding:12px 12px 10px!important}${u}[data-rhythm-result-score-card] [data-rhythm-result-score]{font-size:44px!important}${u}[data-rhythm-result-judgment-table]{padding:4px 10px!important;font-size:13px!important}${u}[data-rhythm-max-combo]{font-size:32px!important}${u}.rbt-mon{display:none}}
}`;
};
// 広い画面(幅640以上・高さ600以上。タブレット・折りたたみ・パソコン)の、待ち合わせ・難易度選び・結果(2026-12-26 r1226-051)。スマホの大きさでは何も変えない
const refreshBeatWideCss = () => {
  const at = (n) => `${RFB_H} :not([data-mh-view-rotation="true"])>main[data-rhythm-multi]${`[data-rhythm-multi-step=${n}]`.repeat(4)}`;
  const Q = at('matching'), R = at('ready'), X = at('result'), q = `${Q} `, r = `${R} `, x = `${X} `;
  const seat=(p)=>`${p}[data-rhythm-multi-member]{--fm:min(170px,calc(20vw - 26px))!important;--n:26px!important;--s:20px!important;--f:clamp(44px,calc(100cqh - 118px),var(--fm))!important}${p}[data-rhythm-multi-member-name]{font-size:16px!important}${p}[data-rhythm-multi-member-sub]{font-size:13px!important}${p}[data-rhythm-multi-member]>span.shrink-0>[class*="-top-1.5"]{left:calc(var(--f)*.146 - 9px)!important;bottom:calc(var(--f)*.146 - 9px)!important;font-size:18px!important;line-height:1!important}${p}[data-rhythm-multi-member]>span.shrink-0>[class*="-bottom-1"]{right:calc(var(--f)*.146 - 10px)!important;bottom:calc(var(--f)*.146 - 10px)!important;width:20px!important;height:20px!important;font-size:12px!important}${p}[data-rhythm-multi-member-badge]{font-size:12px!important;line-height:16px!important;top:-9px!important;padding:0 9px!important}${p}[data-rhythm-multi-cpu-mark]{font-size:11px!important;line-height:14px!important;padding:0 5px!important}${p}[data-rhythm-multi-member]>[data-rhythm-multi-chat-bubble]>span{font-size:12px!important;letter-spacing:-.02em!important;padding:1px 5px 3px!important}${p}[data-rhythm-multi-member]::before{flex:1 1 30px!important}${p}[data-rhythm-multi-member]::after{flex:1 1 4px!important}@media(orientation:landscape){${p}[data-rhythm-multi-member]>[data-rhythm-multi-chat-bubble]{order:0!important;flex-direction:column!important;justify-content:flex-end!important;top:0!important}${p}[data-rhythm-multi-member]>[data-rhythm-multi-chat-bubble]::after{margin:-4px 0 -2px!important;box-shadow:1.5px 1.5px 0 #140c2e!important}}`;
  return `@media(min-width:640px) and (min-height:600px){
${seat(q)}${seat(r)}
${q}[data-rhythm-multi-cards]{flex:1 1 0!important;min-height:180px!important;max-height:min(60vh,600px)!important;gap:10px!important;padding:18px 14px 10px!important}
${q}[data-rhythm-multi-wait-panel]{flex:0 1 auto!important;background:none!important;border:0!important;box-shadow:none!important;display:grid!important;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr)!important;align-content:start;gap:14px!important;max-height:none!important;margin-top:0!important;padding:14px!important}
${q}[data-rhythm-multi-wait-panel]>*{margin-top:0!important}
${q}[data-rhythm-multi-matching]{padding:16px!important}${q}[data-rhythm-multi-matching]>*+*{margin-top:12px!important}
${q}[data-rhythm-multi-matching-title]{font-size:16px!important}${q}[data-rhythm-multi-matching]>p:not([data-rhythm-multi-matching-title]){font-size:12px!important}
${q}[data-rhythm-multi-room-code]{font-size:34px!important}
${q}[data-rhythm-multi-friend-invite],${q}[data-rhythm-multi-wait-panel] div:has(>[data-rhythm-buddy-open]){display:block!important}
${q}[data-rhythm-multi-confirm]{min-height:64px!important;font-size:18px!important}
${r}[data-rhythm-multi-cards]{flex:0 0 clamp(206px,26vh,260px)!important;max-height:none!important;gap:10px!important;padding:18px 14px 10px!important}
${R}>div:has(>[data-rhythm-multi-drawn-box]){--j:min(40vw,calc(var(--mh-vh) - 400px - clamp(206px,26vh,260px)),360px);flex:1 1 0!important;min-height:0;margin-top:0!important;display:grid!important;grid-template-columns:auto minmax(0,1fr) auto!important;grid-template-rows:minmax(0,1fr) auto auto!important;gap:12px 14px!important;padding:14px!important;align-items:stretch!important;max-height:none!important}
${r}[data-rhythm-multi-drawn-box]{display:contents!important}
${r}[data-rhythm-multi-drawn-box]>span:first-child{--j:inherit;grid-column:1;grid-row:1;align-self:center;width:var(--j)!important;height:var(--j)!important;margin:0 calc(var(--j)*.28 + 12px) 0 0!important}
${r}[data-rhythm-multi-drawn-box]>.shrink-0:last-child{position:static!important;grid-column:3;grid-row:3;display:flex}${r}[data-rhythm-multi-drawn-box]>.shrink-0:last-child>button{height:auto!important;min-height:64px!important;width:64px!important;margin:0!important}
${r}[data-rhythm-multi-drawn-box]>div:nth-child(2){display:block!important;grid-column:2/4;grid-row:1;align-self:center;width:auto!important;padding:0!important;text-align:left}${r}[data-rhythm-multi-drawn-box]>div:nth-child(2)>*{position:static!important;margin-left:0!important}${r}[data-rhythm-multi-light-look]{justify-content:flex-start!important}
${r}[data-rhythm-multi-drawn]{font-size:24px!important;word-break:keep-all;overflow-wrap:anywhere;line-height:1.25!important;white-space:normal!important;overflow:visible!important}
${r}[data-rhythm-multi-drawn-box] small{font-size:12px!important}
${r}[data-rhythm-multi-light-look]{margin-top:14px!important;gap:6px!important}${r}[data-rhythm-multi-look]{min-height:36px!important;padding:0 12px!important;font-size:12px!important}
${r}[data-rhythm-multi-live-toggle]{margin-left:0!important;margin-right:auto!important;justify-self:start!important;margin-top:10px!important;min-height:36px!important;padding:0 12px!important;font-size:12px!important}
${r}[data-rhythm-multi-difficulties]{grid-column:1/4;grid-row:2;gap:10px!important}${r}[data-rhythm-multi-difficulty]:not([data-rhythm-multi-difficulty=SINGULARITY]){min-height:66px!important;font-size:12px!important}${r}[data-rhythm-multi-difficulty]:not([data-rhythm-multi-difficulty=SINGULARITY])>span:first-child{font-size:24px!important}
${r}[data-rhythm-multi-ready],${r}[data-rhythm-multi-advance].mhg-plate,${r}[data-rhythm-multi-ready-done]{grid-column:1/3;grid-row:3;width:auto!important;min-height:64px!important;font-size:18px!important}
${X}>[data-rhythm-multi-results]{padding:10px 16px!important}${x}[data-rhythm-multi-result-title]{font-size:18px!important}
${x}[data-rhythm-multi-result-cards]{flex:1 1 0!important;max-height:min(58vh,560px)!important;gap:10px!important;padding-inline:14px!important}
${x}[data-rhythm-multi-result-row]>span.shrink-0:first-of-type>:first-child{width:clamp(56px,calc(100cqh - 190px),140px)!important;height:clamp(56px,calc(100cqh - 190px),140px)!important}
${x}[data-rhythm-multi-result-row]>span.truncate{margin-top:14px!important;font-size:16px!important;line-height:22px!important}${x}[data-rhythm-multi-score]{margin-top:4px!important;font-size:22px!important;line-height:28px!important}${x}[data-rhythm-multi-result-row]>small:not([data-rhythm-multi-fc-label]){font-size:12px!important}${x}[data-rhythm-multi-fc-label]{height:auto!important;margin-top:4px!important;font-size:13px!important;line-height:18px!important}
${x}[data-rhythm-multi-result-bubble]>span{font-size:12px!important;letter-spacing:-.02em!important}
/* 吹き出し: 札の上のふちに食い込まない所へ上げ、3行まで全部出す */
${x}[data-rhythm-multi-result-bubble]{bottom:5px!important}${x}[data-rhythm-multi-result-bubble]:not([data-rhythm-multi-stamp-bubble])>span{padding:2px 7px 4px!important}${x}[data-rhythm-multi-result-bubble]>span>.line-clamp-2{-webkit-line-clamp:3!important}${x}[data-rhythm-multi-result-cards]{padding-top:66px!important}${x}[data-rhythm-multi-result-bubbles]{height:66px!important}
${x}[data-rhythm-buddy-growth-list]>*{font-size:12px!important;padding-block:4px!important}
@media(max-width:759px){${x}[data-rhythm-multi-result-bubble]:not([data-rhythm-multi-stamp-bubble])>span{padding-inline:3px!important}${r}[data-rhythm-multi-member]{--f:clamp(44px,calc(100cqh - 134px),var(--fm))!important}${r}[data-rhythm-multi-member]>span.shrink-0>[class*="-bottom-1"]{right:-9px!important;bottom:4px!important;width:16px!important;height:16px!important;font-size:10px!important}${q}[data-rhythm-multi-member]>[data-rhythm-multi-chat-bubble]>span,${r}[data-rhythm-multi-member]>[data-rhythm-multi-chat-bubble]>span{font-size:11px!important;letter-spacing:-.05em!important;padding-inline:3px!important}}
@media(orientation:landscape){${R}>div:has(>[data-rhythm-multi-drawn-box]){--j:min(calc(var(--mh-vh) - 96px - clamp(206px,26vh,260px)),36vw,440px);gap:12px!important;padding:16px 22px!important}${r}[data-rhythm-multi-drawn-box]>span:first-child{grid-row:1/4}${r}[data-rhythm-multi-difficulties]{grid-column:2/4}${r}[data-rhythm-multi-ready],${r}[data-rhythm-multi-advance].mhg-plate,${r}[data-rhythm-multi-ready-done]{grid-column:2/3}}
}`;
};
const refreshBeatRoomSelectCss = () => {
  const at = (name) => `${RFB_H}[data-mh-refresh] main[data-rhythm-multi]${`[data-mls=${name}]`.repeat(4)}`;
  // wide は1人の曲選び(RhythmSongSelectScreen)と共用。main に付く data-mls=wide だけで選ぶ
  const A = `${RFB_H}[data-mh-refresh] main${'[data-mls=wide]'.repeat(5)}`, B = at('slim'), C = at('low'), W = `${A} `, N = `${B} `, L = `${C} `;
  const all = (sel, css) => `${rfbOf('', [W, N, L], sel)}{${css}}`, two = (sel, css) => `${rfbOf('', [W, N], sel)}{${css}}`;
  const FLAT = (c = 6) => `border:0!important;border-image:none!important;border-radius:0!important;background:#150e2c!important;box-shadow:inset 0 0 0 1px #5a4d92!important;clip-path:${rfbCut(c)};transform:none!important`;
  const TOOLS = ['[data-rhythm-buddy-header]', '[data-rhythm-orientation-toggle]', '[data-rhythm-multi-live-header]', '[data-rhythm-multi-options-open]', '[data-rhythm-multi-invite-open]', '[data-rhythm-multi-chat-open]', '[data-rhythm-multi-select-time]'];
  const DET = '[data-rhythm-song-detail]', GRID = '[data-rhythm-song-detail-grid]', SG = '[data-rhythm-difficulty=SINGULARITY]';
  return `
/* ── 共通: 道具と絞り込みは平らに・読む字は明るく ── */
${[W, N, L].map((M) => `${rfbOf(`${M}>header>`, TOOLS)}{color:#e6defc!important;${FLAT()}}`).join('')}
${all('[data-rhythm-song-toolbar]>button', FLAT(7))}
${all('[data-rhythm-song-meta]', 'color:#f0eaff!important')}${all('[data-rhythm-song-meta]>span', 'color:#f0eaff!important')}
${all('.rbt-s', 'color:#f0eaff!important')}${all('[data-rhythm-demo-best][data-unplayed]::after', 'color:#f0eaff!important')}
${[A, B, C].map((M) => `${M}>header>div:has(>b){display:flex;flex-wrap:wrap;align-items:center;gap:3px 7px}${M}>header>div:has(>b)>*{margin:0!important}${M}>header>div:has(>b)>small:not([data-rhythm-multi-streak-next]){order:3;flex:1 0 100%}`).join('')}
/* 参加者: 濃い板。決めた人は桃のふち、選んでいる途中の人は細いふちだけ */
${all('[data-rhythm-multi-member]', 'background:#150e2c!important;box-shadow:inset 0 0 0 1.5px #5a4d92!important')}
${all('[data-rhythm-multi-member][class*="border-cyan-300"]', 'background:linear-gradient(#5b4b9e,#40347a)!important')}/* 自分の札は地を明るく(長い名前では「*」が「…」で消える) */
${all('[data-rhythm-multi-member]:has([data-rhythm-multi-member-sub])', 'box-shadow:inset 0 0 0 1.5px #e879f9!important')}
${all('[data-rhythm-multi-member] [data-rhythm-multi-member-sub]', 'color:#fff!important')}
${two('[data-rhythm-multi-member] [data-rhythm-multi-member-sub]', 'display:-webkit-box!important;-webkit-box-orient:vertical;-webkit-line-clamp:2;white-space:normal!important;overflow:hidden;word-break:auto-phrase;overflow-wrap:anywhere;letter-spacing:-.04em')}
${two('[data-rhythm-song-notice-landscape]', 'display:none!important')}
/* 発言: 札の外の1か所(題字の場所)。題字は、出ているあいだだけ透かす。話している人の札は、吹き出しと同じ色のふち */
${[A, B, C].map((M) => `${M}>header>div:has(>b){position:relative}${M}>header>div:has(>[data-rhythm-multi-say])>:not([data-rhythm-multi-say]){opacity:0}`).join('')}
${all('[data-rhythm-multi-say]', '--h:52px;position:absolute;left:0;right:0;top:50%;height:var(--h);margin-top:calc(var(--h)*-.5)!important;display:flex;align-items:center;gap:9px;z-index:2')}
${all('[data-rhythm-multi-say-face]', 'flex:none')}
${all('[data-rhythm-multi-say-box]', 'position:relative;display:flex;align-items:center;gap:6px;min-width:0;max-width:100%;max-height:100%;padding:2px 8px;border-radius:12px;color:#241638;background:#fffaf0')}
${all('[data-rhythm-multi-say-box]::before', 'content:"";position:absolute;left:-5px;top:50%;margin-top:-6px;border:solid transparent;border-width:6px 6px 6px 0;border-right-color:#fffaf0')}
${all('[data-rhythm-multi-say-box]>img', 'flex:none;width:40px;height:40px;object-fit:cover;border-radius:8px')}
${all('[data-rhythm-multi-say-text]', 'display:block;min-width:0;max-height:48px;overflow:hidden;scroll-behavior:smooth;font-weight:900;text-align:left;word-break:auto-phrase;overflow-wrap:anywhere')}
${all('[data-rhythm-multi-member][data-talking][data-talking]', 'box-shadow:inset 0 0 0 2.5px #fffaf0!important')}
${all('[data-rhythm-multi-say][data-face=""]>[data-rhythm-multi-say-face]', 'display:none')}${all('[data-rhythm-multi-say][data-face=""]>[data-rhythm-multi-say-box]', 'padding:2px 6px')}${all('[data-rhythm-multi-say][data-face=""]>[data-rhythm-multi-say-box]::before', 'content:none')}

/* ── wide ── */
/* 画面の枠は600pxまでで、左右に黒い帯が出ていた。広い画面では1280pxまで使う(選曲・待ち合わせ・難易度選び・結果) */
@media(min-width:640px) and (min-height:600px){${RFB_H} #root>div:has(main:is([data-mls=wide],[data-rhythm-multi][data-rhythm-multi-step]:not([data-rhythm-multi-step=select]))){max-width:1280px!important}}
${A}>header{flex-wrap:nowrap!important;gap:6px!important;padding:6px 10px!important}${A}>header::after{content:none!important}
${rfbOf(`${A}>header>`, TOOLS)}{order:3;flex:0 1 54px!important;min-width:40px!important}
${A}>header>[data-rhythm-multi-select-time]{display:block!important;height:44px}
${W}[data-rhythm-multi-cards]{gap:8px!important;padding:12px 10px 6px!important;border:0!important}
${W}[data-rhythm-multi-cards]>li{height:54px!important}
${W}[data-rhythm-multi-member]{flex-direction:row!important;align-items:center!important;justify-content:flex-start!important;gap:6px!important;padding:5px 6px!important}
${W}[data-rhythm-multi-member]>span.shrink-0>:first-child{width:34px!important;height:34px!important}
${W}[data-rhythm-multi-member]>span:has(>[data-rhythm-multi-member-name]){order:3;position:relative;flex:1 1 0!important;width:auto!important;height:auto!important;align-self:center!important;margin:0!important;text-align:left!important}
${W}[data-rhythm-multi-member-name]{font-size:12px!important;line-height:15px!important}
/* 2行の時も、3行目の字の頭が下に覗かないよう1px手前で切る */
${W}[data-rhythm-multi-member-sub]{max-height:23px;padding:0!important;font-size:10px!important;line-height:12px!important}
${W}[data-rhythm-multi-cpu-mark]{left:-46px!important;top:auto!important;bottom:-7px!important}
${W}[data-rhythm-multi-member-art]{order:4;flex:none;width:44px;height:44px!important;margin:0!important;align-self:center!important}@media(max-width:759px){${W}[data-rhythm-multi-member-art]{display:none!important}}
${W}[data-rhythm-multi-member]>[data-rhythm-multi-chat-bubble]{position:absolute!important;inset:auto 2px 2px 42px!important;height:auto!important;margin:0!important;flex-direction:row-reverse!important;align-items:flex-start!important;justify-content:flex-end!important}${N}[data-rhythm-multi-member]>[data-rhythm-multi-chat-bubble]{position:absolute!important;inset:18px 1px auto 1px!important;height:auto!important;margin:0!important}${N}[data-rhythm-multi-member]>[data-rhythm-multi-chat-bubble]:not([data-rhythm-multi-stamp-bubble])>span{max-width:100%;padding-inline:4px!important}
${W}[data-rhythm-multi-member-art]>span{display:block;width:44px;border-radius:3px;box-shadow:0 0 0 1.5px #05030c}
${W}[data-rhythm-song-select]{flex-direction:row!important}
${W}[data-rhythm-song-select]>div:first-child{flex-direction:column!important;border:0!important}
${W}[data-rhythm-song-toolbar]{order:0;flex-direction:row!important;align-items:center!important;width:auto!important;padding:8px 8px 4px 10px!important;gap:8px!important}
${W}[data-rhythm-song-toolbar]>button{flex:1 1 0!important;width:auto!important;height:44px!important;min-height:44px!important;padding-inline:12px!important}
${W}[data-rhythm-song-toolbar]>[data-rhythm-song-notice-toggle]{flex:0 0 62px!important;white-space:nowrap}${W}[data-rhythm-song-notice-toggle]>span:nth-of-type(1){display:inline!important}${W}[data-rhythm-song-notice-toggle]>span:nth-of-type(2){display:none!important}
${W}[data-rhythm-song-toolbar]>button>span:first-child:not(:only-child){display:block!important}${W}[data-rhythm-song-toolbar] small{font-size:11px!important}${W}[data-rhythm-song-toolbar] small>span{display:inline!important}
${W}[data-rhythm-song-notice]{order:1;display:block!important;padding:2px 10px 2px!important}
${N}[data-rhythm-song-notice]{padding:0 8px!important}
${two('[data-rhythm-song-notice] p', 'padding:0 2px!important;background:none!important;border:0!important;box-shadow:none!important;clip-path:none!important;font-size:11px!important;line-height:16px!important;letter-spacing:-.05em;color:#d9d0f6!important')}
${W}[data-rhythm-song-list]{order:2;padding:4px 8px 10px 10px!important}
${W}.rbt-row{min-height:52px!important;padding-block:2px!important}${W}.rbt-row .rbt-t{height:auto!important;min-height:27px!important}${W}.rbt-row[aria-pressed=true]{min-height:70px!important;padding-block:6px 10px!important}
${W}${DET}{container-type:size!important;flex:0 0 clamp(268px,44%,420px)!important;width:auto!important;max-width:none!important;padding:12px 14px 12px!important;border-top:0!important;border-left:3px solid #e0ad45!important;box-shadow:-1px 0 0 #05030c,-8px 0 14px #0007!important;overflow:hidden auto!important}
${W}${GRID}{--j:clamp(96px,min(calc(100cqh - 446px - var(--sg-row,0px) - var(--ver-row,0px) - var(--hint-row,0px)),64cqw),320px)!important;--p:0px!important;height:100%;min-height:100%!important;gap:0!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;grid-template-areas:'art art' 'title title' 'stats stats' 'vers vers' '. .' 'diff diff' 'hint hint' 'act act' 'foot foot'!important;grid-template-rows:minmax(auto,1fr) auto auto auto 10px auto auto auto auto!important}
${W}${DET}:has(${SG}){--sg-row:42px}${W}${DET}:has([data-rhythm-song-versions]){--ver-row:46px}${W}${DET}:has([data-rhythm-difficulty-lock-hint]){--hint-row:20px}
${W}[data-rhythm-difficulty]:disabled>[data-rhythm-difficulty-best]{position:absolute;right:4px;top:4px;font-size:10px!important}${W}[data-rhythm-difficulty]:not(${SG}){position:relative}
${two('[data-rhythm-lock-long]','display:none!important')}${two('[data-rhythm-difficulty-lock-hint]','letter-spacing:-.05em')}
${W}[data-rhythm-song-detail-art]{justify-self:center!important;align-self:center!important;transform:translateX(calc(var(--j)*-.25))}
${W}${GRID}>[data-rhythm-song-detail-title]{margin-top:12px;padding:0!important}
${W}[data-rhythm-song-meta]{font-size:13px!important;line-height:18px!important;max-width:none!important}
${W}[data-rhythm-song-stats]{margin:4px 0 0!important}
${W}[data-rhythm-demo-best]:not([data-unplayed]){font-size:28px!important}
${W}[data-rhythm-song-versions]{margin:8px 0 0!important}${W}[data-rhythm-song-version]{height:36px!important;min-height:36px!important}
${W}[data-rhythm-difficulty-row]{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px!important;margin-top:8px;align-items:stretch}
${W}[data-rhythm-difficulty]:not(${SG}){flex-direction:row!important;gap:6px!important;align-items:center!important;height:46px!important;margin:0!important}
${W}[data-rhythm-difficulty]:not(${SG})>[data-rhythm-difficulty-name]{font-size:11px!important;transform:none!important}
${W}[data-rhythm-difficulty]:not(${SG})>b{font-size:20px!important}
${W}${SG}{grid-column:1/-1}
${W}[data-rhythm-song-act]{position:static!important;margin-top:10px!important}
${W}[data-rhythm-song-act] .mhg-plate:not(.thin){height:auto!important;min-height:64px!important;font-size:18px!important}
@container(min-height:780px){${W}[data-rhythm-difficulty]:not(${SG}){height:58px!important}${W}[data-rhythm-difficulty]:not(${SG})>b{font-size:23px!important}${W}[data-rhythm-difficulty]:not(${SG})>[data-rhythm-difficulty-name]{font-size:12px!important}${W}${GRID}{grid-template-rows:minmax(auto,1fr) auto auto auto 18px auto auto auto auto!important}${W}[data-rhythm-song-act] .mhg-plate:not(.thin){min-height:72px!important;font-size:20px!important}${W}[data-rhythm-demo-best]:not([data-unplayed]){font-size:32px!important}${W}[data-rhythm-song-footer]{margin-top:12px!important}${W}.mh-multi-select-footer>button{height:48px!important}}
@container(max-height:640px){${W}${GRID}{--j:clamp(80px,min(calc(100cqh - 420px - var(--sg-row,0px) - var(--ver-row,0px) - var(--hint-row,0px)),64cqw),320px)!important}${W}${GRID}>[data-rhythm-song-detail-title]{margin-top:6px}${W}[data-rhythm-difficulty]:not(${SG}){height:44px!important}${W}[data-rhythm-song-act] .mhg-plate:not(.thin){min-height:54px!important}${W}[data-rhythm-song-versions]{margin-top:4px!important}}
@container(max-width:300px){${W}[data-rhythm-demo-combo]{display:none!important}${W}[data-rhythm-difficulty]:not(${SG}){gap:4px!important}${W}[data-rhythm-difficulty]:not(${SG})>b{font-size:18px!important}${W}[data-rhythm-difficulty]:not(${SG})>[data-rhythm-difficulty-name]{font-size:10px!important}${W}[data-rhythm-demo-combo]>span:first-child{display:none!important}}
${two('.rbt-fc','white-space:nowrap')}${W}[data-rhythm-song-footer]{margin-top:8px}${W}.mh-multi-select-footer{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px!important}
${two('.mh-multi-select-footer>button', `${FLAT(7)};color:#e6defc!important`)}${W}.mh-multi-select-footer>button{height:44px!important;min-height:44px!important;padding:0 4px!important;font-size:12px!important}
${W}.mh-multi-select-footer [data-rhythm-multi-omakase-note]{display:none!important}
/* 1人の曲選び: キャンペーンの札は、横長でも見出しの下の1行にする(並べ替えの横に4行の札が立っていた) */
@media(orientation:landscape){${A}>[data-rhythm-beat-band-portrait]{display:block!important}${W}[data-rhythm-beat-band-landscape]{display:none!important}}

/* ── slim ── */
${B}>header{padding:4px 6px 6px!important;gap:5px 4px!important}${B}>header:has(>[data-rhythm-multi-timer])>div>small:not([data-rhythm-multi-streak-next])>span+span{display:none!important}${N}[data-rhythm-multi-chat-open]>[data-rhythm-multi-chat-unread]{top:-7px!important;right:-3px!important}${N}[data-rhythm-multi-chat-open]{padding-top:0!important}
${rfbOf(`${B}>header>`, TOOLS)}{position:relative;height:34px!important;min-height:0!important;padding:0 2px!important;display:flex!important;flex-direction:row!important;gap:4px!important;align-items:center!important;justify-content:center!important;clip-path:none!important;overflow:visible!important}
@media(max-width:374px){${B}>header>[data-rhythm-buddy-header]{gap:1px!important}${B}>header [data-rhythm-buddy-header-faces]>span{width:15px!important;height:15px!important}${B}>header [data-rhythm-buddy-header-faces]>span+span{margin-left:-7px!important}${N}[data-rhythm-orientation-toggle]::before{content:none!important}${B}>header>[data-rhythm-multi-live-header]{gap:2px!important}${B}>header>[data-rhythm-multi-live-header] [data-rhythm-multi-live-lamp]{width:9px!important;height:9px!important}}/* 「呼ぶ」「横画面」「スコア」が枠(約44〜49px)に1行で入るように、顔とランプを小さく・矢印は省く */
${rfbOf(`${B}>header>`, TOOLS, '::after')}{content:"";position:absolute;inset:-5px 0}${B}>header>[data-rhythm-multi-live-header]>b{margin:0!important}
${B}>header>[data-rhythm-multi-select-time]{order:1;height:44px!important;flex:none!important;flex-direction:column!important;gap:0!important;padding:0 6px!important}${N}[data-rhythm-multi-select-time] br{display:none}
${N}[data-rhythm-multi-select-time-narrow]{display:none!important}
${B}>header>:has(>[data-rhythm-orientation-toggle]){order:3;flex:1 1 0;min-width:0!important}${N}[data-rhythm-orientation-toggle]{position:relative;width:100%;height:34px!important;min-height:0!important;min-width:0!important;padding:0 2px!important;display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:center!important;gap:3px!important;font-size:11px!important;color:#e6defc!important;${FLAT()};clip-path:none!important}${N}[data-rhythm-orientation-toggle]::after{content:"";position:absolute;inset:-5px 0}
${N}[data-rhythm-multi-cards]{padding:13px 6px 3px!important;border:0!important}${N}[data-rhythm-multi-cards]>li{height:52px!important}
/* 顔は札の左上の角へ半分かけ、右に「選曲済」を並べて、名前に札の幅を全部使う。「i」と王冠は自分の顔に重ねる(札の外へ出すと、となりの人の物に見える) */
${N}[data-rhythm-multi-member]{--fw:25px;padding:13px 4px 0!important;justify-content:flex-start!important}
${N}[data-rhythm-multi-member]>span.shrink-0{position:static!important;padding:0!important;background:none!important;box-shadow:none!important}${N}[data-rhythm-multi-member]>span.shrink-0>:first-child{position:absolute!important;z-index:42;left:1px;top:-12px;width:var(--fw)!important;height:var(--fw)!important;border-radius:50%!important;overflow:hidden;background:#6d5cba!important;box-shadow:0 0 0 1.5px #140c2e}
${N}[data-rhythm-multi-member]>span.shrink-0>[class*="-top-1.5"]{z-index:43;left:-3px!important;right:auto!important;top:3px!important;bottom:auto!important;font-size:10px!important;line-height:11px}${N}[data-rhythm-multi-member]>span.shrink-0>[class*="-bottom-1"]{z-index:43;left:calc(var(--fw) - 8px)!important;right:auto!important;top:3px!important;bottom:auto!important;width:11px!important;height:11px!important;box-shadow:0 0 0 1px #140c2e}
${N}[data-rhythm-multi-member-badge]{left:calc(var(--fw) + 4px)!important;transform:none!important;padding:0 4px!important}
/* 「助手」「CPU」の札は場所が無いので、名前の色で見分ける(助手 = 桃・マスモン = 黄緑)。読み上げには残す */
${N}[data-rhythm-multi-member-name]:has([data-rhythm-multi-cpu-mark]){color:#d9f99d}${N}[data-rhythm-multi-member-name]:has([data-rhythm-multi-assist-mark]){color:#fbb6dc}${N}[data-rhythm-multi-cpu-mark]{position:absolute!important;inset:0 auto auto 0!important;width:1px!important;height:1px!important;padding:0!important;overflow:hidden!important;clip-path:inset(50%);opacity:0}
${N}[data-rhythm-multi-member]>span:has(>[data-rhythm-multi-member-name]){width:100%!important;height:auto!important;margin:0!important;text-align:left!important}
${N}[data-rhythm-multi-member-name]{padding-right:1px;font-size:10px!important;line-height:14px!important;letter-spacing:-.05em}
${N}[data-rhythm-multi-member-sub]{max-height:23px;padding:0!important;font-size:10px!important;line-height:12px!important}
${N}[data-rhythm-song-toolbar]{padding:4px 8px 3px!important;gap:6px!important}${N}[data-rhythm-song-toolbar]>button{height:40px!important;min-height:40px!important}
${N}[data-rhythm-song-list]{padding:2px 8px 6px!important}
${N}.rbt-mini{left:33px!important}${N}.rbt-row{min-height:50px!important;padding-block:2px!important}${N}.rbt-row .rbt-j{width:45px!important}${N}.rbt-row .rbt-t{height:auto!important;min-height:26px!important}
${N}.rbt-row[aria-pressed=true]{min-height:64px!important;margin:2px 0!important;padding:4px 12px 8px 10px!important}${N}${''}.rbt-row[aria-pressed=true]>.rbt-j{width:48px!important}${N}.rbt-row[aria-pressed=true] .rbt-mini{left:34px!important}
${N}${DET}{padding:7px 10px 8px!important}
${N}${GRID}${GRID}${GRID}{--j:46px!important;--p:0px!important;gap:0 8px!important;align-items:center!important;grid-template-columns:46px minmax(0,1fr) 46px 98px!important;grid-template-areas:'art title title title' 'art stats stats meta' 'vers vers vers vers' 'diff diff diff diff' 'hint hint hint hint' 'act act foot foot'!important;grid-template-rows:none!important}
${N}${GRID}>[data-rhythm-song-detail-title]{display:contents!important}${N}${GRID}>[data-rhythm-song-detail-title]>.flex{grid-area:title;align-items:center!important}
${N}[data-rhythm-song-meta]{grid-area:meta;display:block!important;margin:0!important;text-align:right;font-size:11px!important;white-space:nowrap}
${N}${DET}:has([data-rhythm-song-versions]) ${GRID}${GRID}${GRID}{grid-template-areas:'art title title meta' 'art vers vers vers' 'diff diff diff diff' 'hint hint hint hint' 'act act foot foot'!important}${N}${DET}:has([data-rhythm-song-versions]) [data-rhythm-song-stats]{display:none!important}${N}[data-rhythm-song-detail-art]{display:block!important}${N}[data-rhythm-song-detail-art]>.rbt-disc,${N}[data-rhythm-song-detail-art]>.rbt-listen{display:none!important}
${N}[data-rhythm-song-stats]{display:block!important;margin:0!important}${N}[data-rhythm-song-stats]>div{flex-wrap:nowrap!important}${N}[data-rhythm-demo-best]:not([data-unplayed]){font-size:18px!important}${N}[data-rhythm-demo-combo]{display:none!important}
${N}[data-rhythm-song-favorite]{min-height:26px!important;margin:0!important;position:relative}${N}[data-rhythm-song-favorite]::after{content:"";position:absolute;inset:-9px -5px}
${N}[data-rhythm-song-versions]{margin:0!important}${N}[data-rhythm-song-version]{position:relative;height:28px!important;min-height:0!important;clip-path:none!important}${N}[data-rhythm-song-version]::after{content:"";position:absolute;inset:-6px 0 -5px}
${N}[data-rhythm-difficulty-row]{margin-top:5px!important}
${N}[data-rhythm-song-act]{margin-top:7px!important}${N}[data-rhythm-song-act]{height:50px}${N}[data-rhythm-song-act] .mhg-plate:not(.thin){margin:0!important;min-height:50px!important;height:50px;font-size:16px!important}
${N}[data-rhythm-song-footer]{align-self:stretch;margin-top:7px}${N}.mh-multi-select-footer{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:5px!important}
${N}.mh-multi-select-footer>button{height:46px!important;min-height:44px!important;padding:0 1px!important;font-size:11px!important}${N}.mh-multi-select-footer [data-rhythm-multi-omakase-note]{display:none!important}

/* 幅320ほど: 字を枠に収める。高さ600まで(320×568)は、曲名・難易度・決定だけにして一覧を広げる */
@media(max-width:374px){${N}${GRID}${GRID}${GRID}{grid-template-columns:46px minmax(0,1fr) 34px 92px!important}${N}.mh-multi-select-footer>button{letter-spacing:-.06em}${B}>header>div:first-of-type{min-width:6.4rem!important}${B}>header>[data-rhythm-multi-timer]{padding:5px 4px!important;font-size:13px!important;letter-spacing:-.04em}${N}[data-rhythm-song-notice] p{font-size:10px!important}${B}>header>[data-rhythm-multi-advance]{padding-inline:3px!important;font-size:11px!important}${B}>header>[data-rhythm-multi-select-time]{padding-inline:3px!important}${N}[data-rhythm-multi-member]{--fw:22px}${N}[data-rhythm-multi-member-badge]{left:calc(var(--fw) + 2px)!important;padding:0 2px!important;letter-spacing:-.08em!important}}
@media(max-height:600px){${N}${GRID}${GRID}${GRID}${GRID}${GRID}{grid-template-areas:'title title title title' 'vers vers vers vers' 'diff diff diff diff' 'hint hint hint hint' 'act act foot foot'!important}${N}${DET}${DET}:has([data-rhythm-song-versions]) ${GRID}${GRID}${GRID}${GRID}${GRID}{grid-template-areas:'title title title title' 'vers vers vers vers' 'diff diff diff diff' 'hint hint hint hint' 'act act foot foot'!important}${N}${GRID} :is([data-rhythm-song-detail-art],[data-rhythm-song-stats],[data-rhythm-song-meta]){display:none!important}
${B}>header{padding-block:2px 4px!important;row-gap:3px!important}${B}>header [data-rhythm-multi-streak-next]{display:none!important}
${rfbOf(`${B}>header>`, TOOLS)}{height:32px!important}${N}[data-rhythm-orientation-toggle]{height:32px!important}${N}[data-rhythm-multi-cards]{padding:12px 6px 1px!important}${N}[data-rhythm-multi-cards]>li{height:36px!important}${N}[data-rhythm-difficulty-row]{row-gap:2px!important}${N}[data-rhythm-multi-member]{padding-top:10px!important}${N}[data-rhythm-multi-member]>span.shrink-0>:first-child{top:-11px}${N}[data-rhythm-multi-member]>span.shrink-0>[class*="-top-1.5"]{top:-1px!important}${N}[data-rhythm-multi-member]>span.shrink-0>[class*="-bottom-1"]{left:calc(var(--fw) - 9px)!important;top:-12px!important;width:10px!important;height:10px!important}${N}[data-rhythm-multi-member-name]{line-height:13px!important}${N}[data-rhythm-multi-member]>[data-rhythm-multi-chat-bubble]{inset:auto 0 1px!important}${N}[data-rhythm-multi-member] [data-rhythm-multi-member-sub]{display:block!important;white-space:nowrap!important;text-overflow:ellipsis}
${N}[data-rhythm-song-toolbar]{padding:2px 8px 1px!important}${N}[data-rhythm-song-toolbar]>button{height:36px!important;min-height:36px!important}
${N}.rbt-row{min-height:44px!important}${N}.rbt-row .rbt-j{width:40px!important}${N}.rbt-row .rbt-mini{left:27px!important}${N}.rbt-row .rbt-t{height:auto!important;min-height:26px!important}${N}.rbt-row{padding-block:0!important}${N}.rbt-row[aria-pressed=true]{min-height:52px!important;margin:1px 0!important;padding-block:1px 6px!important}${N}.rbt-row[aria-pressed=true]>.rbt-j{width:42px!important}${N}.rbt-row[aria-pressed=true] .rbt-mini{left:28px!important}
${N}${DET}{padding:4px 10px 5px!important}${N}[data-rhythm-difficulty-row]{margin-top:2px!important}${N}[data-rhythm-difficulty]:not(${SG}){height:38px!important}${N}[data-rhythm-difficulty][aria-pressed=true]:not(${SG}){height:42px!important}${N}[data-rhythm-difficulty]:not(${SG})>b{font-size:18px!important}
${N}[data-rhythm-song-act],${N}[data-rhythm-song-footer]{margin-top:4px!important}${N}[data-rhythm-song-act]{height:44px}${N}[data-rhythm-song-act] .mhg-plate:not(.thin){min-height:44px!important;height:44px}${N}.mh-multi-select-footer>button{height:44px!important}}

/* ── low ── */
${C}>header{padding-block:3px 4px!important}
${L}[data-rhythm-orientation-toggle]{color:#e6defc!important;${FLAT()}}${A}[data-rhythm-multi] [data-rhythm-orientation-toggle]{color:#e6defc!important;${FLAT()}}
${L}.mh-multi-select-footer>button{${FLAT(7)};color:#e6defc!important}${L}${DET}{width:47%!important;padding-bottom:13px!important}
${L}${DET} ${GRID}{--j:clamp(54px,calc(100cqh - 160px),34cqw)!important}${L}${DET}:has(${SG}) ${GRID}{--j:clamp(40px,calc(100cqh - 204px),34cqw)!important}${L}${DET}:has(${SG}):not(:has(:is([data-rhythm-difficulty-lock-hint],[data-rhythm-song-versions]))) ${GRID}{--j:clamp(40px,calc(100cqh - 176px),34cqw)!important}
/* 版がある曲で、ランキング・おまかせが欄の下へ切れていた。「この曲で決定」と同じ段に並べる */
${L}[data-rhythm-song-act]{width:calc(58% - 6px);align-self:center!important}${L}[data-rhythm-song-footer]{grid-area:act!important;justify-self:end;align-self:center;width:42%;margin-top:4px}${L}.mh-multi-select-footer{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:4px!important}${L}.mh-multi-select-footer>button{height:44px!important;padding:0!important;letter-spacing:-.05em}
${L}.rbt-row{min-height:55px!important}${L}.rbt-row[aria-pressed=true]{min-height:70px!important;margin:2px 0!important;padding-block:5px 9px!important}
${L}[data-rhythm-multi-cards]>li{height:44px!important}${L}[data-rhythm-multi-member]>span:last-child{margin-top:8px!important;height:auto!important}${L}[data-rhythm-multi-member-sub]{display:-webkit-box!important;-webkit-box-orient:vertical;-webkit-line-clamp:2;white-space:normal!important;overflow:hidden;overflow-wrap:anywhere;max-height:21px;padding-left:4px!important;font-size:10px!important;line-height:11px!important;letter-spacing:-.05em}${L}[data-rhythm-multi-member-name]{line-height:11px!important}
/* 小さい横(667×375・568×320 など): 欄が低く、版がある曲で「この曲で決定」まで下へ切れるので、段を詰める */
@media(orientation:landscape) and (max-width:700px),(orientation:portrait) and (max-height:700px){${C}>header [data-rhythm-multi-streak-next]{display:none!important}${L}[data-rhythm-multi-cards]{padding-top:8px!important}${L}[data-rhythm-multi-cards]>li{height:38px!important}${L}[data-rhythm-multi-member-sub]{display:block!important;white-space:nowrap!important;text-overflow:ellipsis}}
@container(max-height:260px){${L}${DET} ${GRID}{margin-top:-4px}${L}[data-rhythm-difficulty]:not(${SG}){height:34px!important}${L}[data-rhythm-difficulty][aria-pressed=true]:not(${SG}){height:38px!important}${L}[data-rhythm-song-act] .mhg-plate:not(.thin){min-height:40px!important;height:40px!important}${L}.mh-multi-select-footer>button{height:38px!important;min-height:0!important}${L}[data-rhythm-difficulty-lock-hint]{display:none!important}${L}[data-rhythm-song-footer]{margin-top:0}${L}[data-rhythm-song-title]{line-height:1.05!important}${L}[data-rhythm-song-versions]{margin-top:1px!important}${L}[data-rhythm-song-version]{height:24px!important;min-height:0!important}${L}[data-rhythm-song-stats]{margin-top:0!important;height:18px;overflow:visible}${L}[data-rhythm-difficulty]:disabled:not(${SG})>b{font-size:12px!important}${L}[data-rhythm-difficulty]:disabled>[data-rhythm-difficulty-best]{font-size:8px!important}${L}[data-rhythm-difficulty-row]{margin-top:1px!important}${L}[data-rhythm-song-act] .mhg-plate:not(.thin)::before{content:none!important}${L}.mh-multi-select-footer>button{font-size:10px!important;letter-spacing:-.08em}${L}[data-rhythm-demo-best][data-unplayed]::after{font-size:13px;line-height:18px}${L}[data-rhythm-demo-best]:not([data-unplayed]){font-size:18px!important}}
`;
};
const ensureRefreshBeatCss = () => {
  try {
    if (typeof document === 'undefined' || !homeRefreshOn() || document.getElementById('mh-refresh-beat-css')) return;
    const V = { gold: { rim: ['#fff3c0', '#e0ad45', '#8a5a18', '#f4d27c'], under: '#2a1c08' }, iron: { rim: ['#cfc6f2', '#8d80c4', '#4b4180', '#a99ddb'], under: '#130c33', w: 2 }, main: { rim: ['#fff8dc', '#ffe08a', '#a86f1c', '#fff0b8'], under: '#6b430f', line: '#8a5510' }, sel: { rim: ['#fff3c0', '#e0ad45', '#8a5a18', '#f4d27c'], under: '#4a3110' }, key: { rim: ['#fff3c0', '#e0ad45', '#8a5a18', '#f4d27c'], under: '#4a3110' } };
    const vars = Object.entries(V).map(([k, o]) => `--rbt-${k}:${refreshBeatFrame({ ...o, T: RFB_PLATES[k][0], c: RFB_PLATES[k][1] })}`).concat(Object.entries(RFB_MARKS).map(([k, p]) => `--rfm-${k}:${refreshBeatSvg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'>${p}</svg>`)}`)).join(';');
    const el = document.createElement('style'); el.id = 'mh-refresh-beat-css';
    el.textContent = (`${rfbOf(`${RFB_H} `, [...RFB_ROOTS, '.rbu', '.mhdg'])}{${vars}}` + refreshBeatSafeCss() + refreshBeatDiscCss() + refreshBeatSongsCss() + refreshBeatResultCss() + refreshBeatTopCss() + refreshBeatRankUpCss() + refreshBeatRankCss() + refreshBeatRoomCss() + refreshBeatRoomSelectCss() + refreshBeatWideCss() + refreshBeatWideResultCss() + (typeof refreshBeatOptionsCss === 'function' ? refreshBeatOptionsCss() : '') + (typeof refreshDungeonCss === 'function' ? refreshDungeonCss() : '')).replace(/\/\*[\s\S]*?\*\//g, '');
    document.head.appendChild(el);
  } catch (_) { /* 入れられなくても、今までの見た目で遊べる */ }
};
