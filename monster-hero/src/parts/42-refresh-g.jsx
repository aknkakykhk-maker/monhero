// 全画面の一新 G組: MFバトルカードのトップ・デッキの棚・デッキを組む画面(2026-12-22)。素材の部品は 42-refresh-stone.jsx。
// ・主役はいつもカードの絵。トップは「卓の向こうに助手・手前にいまのデッキの3体」、デッキは「選んだ1つを大きく・残りは石の棚に立てる」
// ・カードの絵には何も重ねない(名前・枚数・ボタンは絵の外の石に置く)。絵は images/card-battle のまま
// ・ここの部品は印 homeRefreshOn() が入のときだけ使う。押した先・保存は 84・87 のまま
const rgRoot = () => `${RF_H}[data-mh-card]`; // カードの画面を開いている間だけ、画面の根に付く印(useRefreshCardTint)
let refreshCardTintCount = 0; // 画面と盤の両方が使うので、最後の1つが消えたら印を外す
const useRefreshCardTint = () => React.useLayoutEffect(() => {
  if (!homeRefreshOn() || typeof document === 'undefined') return undefined;
  const root = document.documentElement; refreshCardTintCount += 1; root.setAttribute('data-mh-card', '');
  return () => { refreshCardTintCount -= 1; if (refreshCardTintCount <= 0) root.removeAttribute('data-mh-card'); };
}, []);
const RG_POLISH = 'linear-gradient(#0b1420,#142235)';
const RG_IRON = 'linear-gradient(#a3b4c8,#46586e) border-box';
// 1番小さい横(568×320)だけの決まり。端末を横にした時と、縦横ボタンで回した時(元の縦の幅が320)の両方へ
const rgTiny = (css) => `@media(orientation:landscape) and (max-height:350px){${css.replace(/\bR /g, `${RF_H} `)}}\n@media(orientation:portrait) and (max-width:350px){${css.replace(/\bR /g, `${RF_H} [data-mh-view-rotation="true"] `)}}`;
const refreshGCss = () => { const RG = rgRoot(); return `
/* ==== 石の色: カードの画面は全部、藍色(2026-12-22 社長。売り場 = 87-card-pack-stone.jsx と同じ色)。金の縁・石の模様はほかの画面と同じ ==== */
${RG}{--mh-bg:#0f1c2c;--mh-surface:#2c4663;--mh-surface-low:#142235;--mh-border:#3a516b;--mh-muted:#c8d6e6;--rf-line:#4d6784;--rf-cell:#142235;--rf-panel:#2c4663;--rf-deep:#0b1420;--rf-sub:#c8d6e6}
${RG} .mh-screen-shell.mh-screen-shell{background:radial-gradient(120% 46% at 50% 0,#4b77a28c,#0000 70%),linear-gradient(#0b1522a6,#070d17d9),var(--rf-st,none) 0 0/240px,#1a2c42}
/* 時間帯の色(44-time-of-day。夕方は橙を画面の根に重ねる)は、藍色と混ざって灰色に見えるので、カードの画面では外す */
${RG} :is(.mh-screen-shell,.mhms-stage[data-card-refresh]){box-shadow:none!important}
${RG} .mh-screen-shell.mh-screen-shell>.mh-screen-head.mh-screen-head{background:${rfStone('#28425f', 40, 10, '#0000')};border-color:#e0ad45}
/* 札の形の切り替え(role=tab で、共通のタブの部品でない所) */
${RG} [role="tablist"]>[role="tab"]:not(.mh-tab){min-height:44px;border:2px solid transparent;border-radius:9px;font-size:13px;white-space:nowrap;color:#a9bacd;background:linear-gradient(#0006,#0000 45%),#141f30!important;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #3a516b}
${RG} [role="tablist"]>[role="tab"]:not(.mh-tab)[aria-selected="true"]{color:#ffe9a0;background:${rfStone('#4f7699', 90, 30)}!important;text-shadow:0 1px 2px #000,0 0 3px #000;box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #5a3d12}
${[['background-color:#0d1826', 'bg-slate-950 bg-slate-950/95 bg-slate-950/90 bg-slate-950/85 bg-slate-950/80 bg-slate-950/70 bg-slate-950/60'],
    ['background-color:#1c2d44', 'bg-slate-900 bg-slate-900/95 bg-slate-900/85 bg-slate-900/80 bg-slate-900/70 bg-slate-900/60'],
    ['background-color:#27405d', 'bg-slate-800 bg-slate-800/90 bg-slate-800/80 bg-slate-800/70 bg-slate-800/60 bg-slate-700 bg-slate-700/80'],
    ['background-color:#142235', 'bg-black/30 bg-black/40 bg-black/25 bg-white/5'],
    ['border-color:#3a516b', 'border-white/5 border-white/10 border-white/15 border-white/20 border-slate-800 border-slate-700 border-slate-700/60 border-slate-600 border-slate-600/60'],
    ['color:#dbe5f0', 'text-slate-300'], ['color:#b4c4d6', 'text-slate-400 text-slate-500'],
  ].map(([to, names]) => `${RG} :is(.mh-screen-shell.mh-screen-shell,.mh-msheet.rf,.mh-mframe.rf) ${rfPick(names)}{${to}}`).join('\n')}
${RG} .mh-tab.mh-tab[aria-selected="false"]{color:#a9bacd;background:linear-gradient(#0006,#0000 45%),#141f30;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #3a516b}
${RG} .mh-tab.mh-tab[aria-selected="true"]{background:${rfStone('#4f7699', 90, 30)}!important}
${RG} :is(.mhg-plate.thin,.mhg-chip,.mh-msheet.rf .mh-msheet-btn:not(.go,.danger)):enabled{background:${rfStone('#41607f', 150, 40)}!important}
${RG} .mhg-plate.thin:enabled:nth-child(even){background-position:0 0,40px 170px,0 0,0 0!important}
${RG} .mh-panel.mh-panel{border:2px solid transparent;background:linear-gradient(#142235F2,#0f1a2aF2) padding-box,${RG_IRON};box-shadow:0 0 0 1px #0a0d0c,0 5px 8px #0007}
${RG} .mh-panel-flat.mh-panel-flat{background:${RG_POLISH};border-color:#3a516b}
${RG} .mhg-tag.mhg-tag,${RG} .mhg-seg.mhg-seg>button{border-color:#4d6784;background:#1c2d44;color:#c8d6e6}
${RG} .mhg-seg.mhg-seg>button[aria-pressed="true"]{border:2px solid transparent;background:${rfStone('#4f7699', 60, 90)};color:#ffe9a0;text-shadow:0 1px 2px #000}
${RG} :is(.mh-msheet.rf .mh-msheet-box,.mh-mframe.rf>div){background:linear-gradient(#142235e6,#0f1a2ae6) padding-box,var(--rf-st,none) 0 0/240px padding-box,linear-gradient(#2c4663,#2c4663) padding-box,${RF_GOLD}}
${RG} .mh-msheet.rf .mh-msheet-hd{background:${rfStone('#28425f', 60, 0, '#0000')}}${RG} .mh-msheet.rf .mh-msheet-ft{background:#0f1a2a;border-top-color:#3a516b}
${RG} [data-card-deck-edit] [data-card-deck-chips]>button:not(.bg-amber-300){background-color:#141f30!important}
${RG} [data-card-deck-edit] [data-card-deck-pick]{background-color:#0000!important}
/* ==== トップ ==== */
${RF_H} .mhms-stage[data-card-refresh]{background:linear-gradient(#0b1522a6,#070d17d9),var(--rf-st,none) 0 0/240px,#1a2c42;color:#fff3d6}
[data-card-refresh]>header{min-height:52px;border:0;border-bottom:3px solid #e0ad45;background:${rfStone('#28425f', 40, 10, '#0000')};box-shadow:0 1px 0 #6b430f,0 5px 9px #0008;backdrop-filter:none}
[data-card-refresh]>header .mhms-title{background:none;color:#fff3d6;filter:none;font-size:20px;letter-spacing:.02em;${RF_CARVE}}
[data-card-refresh]>header .mhms-title::before{content:none}
[data-card-refresh]>header [data-card-rank-chip]{min-width:44px;min-height:44px;justify-content:center;background:none;border:0;padding:0 4px}
[data-card-refresh]>header [data-card-point-pill]{border:2px solid transparent;border-radius:9px;padding:5px 9px;font-size:13px;color:#ffd96a;background:${RG_POLISH} padding-box,${RF_GOLD}}
/* 卓: 奥に助手、手前にいまのデッキの3体 */
.rg-table{position:relative;isolation:isolate;flex:none;container-type:size;height:clamp(258px,44dvh,400px);overflow:hidden;border-bottom:3px solid #e0ad45;box-shadow:0 5px 9px #0008;background:#254338}
.rg-scene{position:absolute;z-index:-1;left:46%;top:0;width:auto;height:150cqh;max-width:none;transform:translateX(-46%)}
/* 広い画面では、景色の幅が卓に足りなくならないようにする */
@media(min-width:700px){.rg-scene{width:max(100%,225cqh);height:auto}}
.rg-table::before{content:"";position:absolute;z-index:-1;inset:0;background:linear-gradient(#0000 40%,#070d17c7)}
.rg-foe{position:absolute;left:4cqw;top:0;width:44cqh;height:37cqh;overflow:hidden}
.rg-foe>*{position:absolute;left:50%;top:2cqh;width:auto;height:84cqh;max-width:none;transform:translateX(-50%)}
.rg-say{position:absolute;left:calc(4cqw + 40cqh);right:10px;top:8px;margin:0;padding:6px 9px;border:2px solid;border-radius:12px;background:#0b1420;color:#fff;font-size:12px;font-weight:700;line-height:1.4}
.rg-table.noart .rg-say{left:10px}
.rg-hand{position:absolute;left:0;right:0;bottom:0;display:flex;height:62cqh;flex-direction:column;align-items:center;justify-content:flex-end;gap:5px;padding:0 8px 8px;color:inherit}
.rg-cards{--w:min(37cqh,31.5cqw);display:flex;align-items:flex-end;justify-content:center;padding-bottom:4px}
.rg-cards>img{display:block;width:var(--w);height:auto;aspect-ratio:5/7;border-radius:5%/3.6%;box-shadow:0 0 0 1px #0a0d0c,0 5px 6px #000a}
.rg-cards>img:nth-child(1){transform:rotate(-4deg) translateY(4%)}.rg-cards>img:nth-child(2){position:relative;z-index:1;transform:translateY(-3%)}.rg-cards>img:nth-child(3){transform:rotate(4deg) translateY(4%)}
.rg-plate{position:relative;z-index:2;display:flex;width:100%;max-width:420px;min-height:38px;align-items:center;gap:8px;padding:2px 10px;border:2px solid transparent;border-radius:10px;background:${rfStone('#2c4663', 60, 20)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12;text-align:left}
.rg-plate>b{min-width:0;flex:1;overflow:hidden;font-size:16px;font-weight:900;text-overflow:ellipsis;white-space:nowrap;${RF_CARVE}}
.rg-num{flex:none;padding:1px 8px;border-radius:6px;background:${RG_POLISH};box-shadow:inset 0 1px 3px #000;color:#ffd96a;font-size:16px;font-weight:900;font-variant-numeric:tabular-nums}
.rg-num>small{color:#cdbf9b;font-size:11px}.rg-num.ng{color:#ff9d8c}
.rg-hand:active .rg-plate{transform:translateY(3px);box-shadow:0 0 0 1.5px #0a0d0c}
/* 対戦 = 金の石の1枚 / デッキ・マーケット = 実物がのぞく石 / 残り = 円盤 */
.rg-battle{position:relative;display:flex;width:100%;min-height:62px;align-items:center;justify-content:center;gap:14px;border:3px solid transparent;border-radius:14px;background:${rfStone('#e2b048', 20, 70)};color:#2f1b02;font-size:24px;font-weight:900;letter-spacing:.16em;text-shadow:0 1px 0 #fff8;box-shadow:inset 0 0 0 1.5px #6b430f6b,0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #6b430f}
.rg-battle>span{padding-left:.16em}
.rg-battle>i{display:flex;width:44px;height:44px;align-items:center;justify-content:center;border-radius:50%;background:${RF_DISC} 50% 50%/102% no-repeat;box-shadow:inset 0 0 0 22px #1c100494,0 0 0 2px #6b430f,0 1px 0 2px #fff6}
.rg-battle>i:last-child{transform:scaleX(-1)}
.rg-battle:disabled{opacity:.5}
.rg-battle:enabled:active{transform:translateY(4px);box-shadow:inset 0 2px 5px #0007,0 0 0 1.5px #0a0d0c,0 1px 0 1.5px #6b430f}
.rg-tile{position:relative;isolation:isolate;display:flex;min-width:0;min-height:64px;align-items:center;overflow:hidden;padding:0 0 0 12px;border:2px solid transparent;border-radius:12px;background:${rfStone('#41607f', 150, 40)};color:#fff6dc;font-size:16px;font-weight:900;text-align:left;${RF_CARVE};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #3b2a12}
.rg-tile+.rg-tile{background-position:0 0,40px 170px,0 0,0 0}
.rg-tile>img{position:absolute;z-index:-1;right:27px;top:10px;width:42px;height:auto;border-radius:3px;box-shadow:0 0 0 1px #0a0d0c,0 2px 4px #000a;transform:rotate(-7deg)}
.rg-tile>img:last-child{right:5px;transform:rotate(8deg)}
.rg-tile:enabled:active{transform:translateY(3px);box-shadow:inset 0 2px 5px #0008,0 0 0 1.5px #0a0d0c}
.rg-medal{display:flex;min-width:0;min-height:66px;flex-direction:column;align-items:center;gap:3px;color:#fff3d6;font-size:11px;font-weight:900;line-height:1.2;white-space:nowrap;text-shadow:0 1px 2px #000}
.rg-medal>i{display:flex;width:48px;height:48px;align-items:center;justify-content:center;border-radius:50%;background:${RF_DISC} 50% 50%/102% no-repeat;box-shadow:inset 0 0 0 24px #0b142066,0 0 0 2px #e0ad45,0 0 0 3.5px #0a0d0c,0 5px 0 2px #3b2a12;font-style:normal;font-size:24px;color:#ffd96a}
.rg-medal:active>i{transform:translateY(3px);box-shadow:inset 0 0 0 24px #0b142099,0 0 0 2px #e0ad45,0 0 0 3.5px #0a0d0c}
[data-card-refresh] [data-card-top-menu]{padding:12px 12px 10px}
[data-card-refresh] [data-card-top-menu]>*+*{margin-top:12px}
@media(orientation:portrait) and (min-height:760px){.rg-battle{min-height:72px;font-size:27px}.rg-battle>i{width:50px;height:50px}.rg-tile{min-height:72px}.rg-medal{min-height:76px}.rg-medal>i{width:56px;height:56px}[data-card-refresh] [data-card-top-menu]>*+*{margin-top:15px}}
[data-card-refresh] [data-rhythm-mode-assistant-toggles]>button{min-height:44px;border:0;border-radius:9px;background:#141f30;color:#c8d6e6;font-size:11px;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #3a516b}
[data-card-refresh] [data-rhythm-mode-assistant-toggles]>button[aria-pressed="true"]{border:2px solid transparent;background:${rfStone('#4f7699', 90, 30)};color:#ffe9a0}
@media(max-width:359px){.rg-battle{min-height:54px;font-size:22px}.rg-tile{min-height:52px;font-size:13px;padding-left:9px}.rg-tile>img{width:33px;right:21px;top:9px}.rg-tile>img:last-child{right:3px}[data-card-refresh]>header .mhms-title{font-size:17px}[data-card-refresh] [data-card-top-menu]>*+*{margin-top:10px}.rg-say{top:4px;padding:3px 7px;font-size:11px;line-height:1.35}}
${rfLand(`R .rg-table{height:auto;flex:0 0 48%;align-self:stretch;border-bottom:0;border-right:3px solid #e0ad45}R [data-card-refresh] [data-card-top-menu]{padding:8px 12px}R [data-card-refresh] [data-card-top-menu]>*+*{margin-top:9px}R .rg-battle{min-height:50px;font-size:22px}R .rg-battle>i{width:38px;height:38px}R .rg-tile{min-height:48px}R .rg-tile>img{top:7px}R .rg-medal{min-height:58px;gap:2px}R .rg-medal>i{width:42px;height:42px}R .rg-say{padding:4px 8px;font-size:11px}`)}

/* ==== デッキの棚 ==== */
.rg-deck{flex:none;margin-bottom:10px;padding:9px 4px 8px;border:3px solid transparent;border-radius:16px;background:${rfStone('#2c4663', 10, 0)};box-shadow:${RF_GROOVE},0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #3b2a12,0 10px 12px #0008}
.rg-deck-name,.rg-deck-note,.rg-deck-acts{padding:0 6px}
.rg-deck-name{display:flex;align-items:center;gap:8px;min-height:26px}
.rg-deck-name>b{min-width:0;flex:1;overflow:hidden;color:#fff3cf;font-size:18px;font-weight:900;text-overflow:ellipsis;white-space:nowrap;${RF_CARVE}}
/* カードを立てる、彫った3つのくぼみ */
.rg-slots{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:7px 0 0;padding:6px 4px 8px;border-radius:11px;background:radial-gradient(75% 80% at 50% 30%,#ffe2a33d,#0000),linear-gradient(#050a12,#142235);box-shadow:inset 0 3px 8px #000,0 0 0 1.5px #6b430f,0 1px 0 2px #ffffff30}
.rg-slots>*{display:block;width:100%;aspect-ratio:5/7;border-radius:5%/3.6%}
.rg-slots>img{box-shadow:0 5px 5px #000c}
.rg-slots>i,.rg-rack>i{background:#0b1420;box-shadow:inset 0 2px 6px #000,inset 0 0 0 1px #3a516b}
.rg-deck-note{margin:7px 0 0;min-height:16px;font-size:11px;font-weight:800;line-height:1.4;color:#a8e6b8}.rg-deck-note.ng{color:#ffc27a}
.rg-deck-acts{display:grid;grid-template-columns:1.6fr 1fr 1fr 1.16fr;gap:6px;margin-top:5px}
.rg-deck-acts>.mhg-plate.mhg-plate{min-width:0;min-height:46px;margin:1px 1px 5px;padding:0 2px;font-size:14px;white-space:nowrap}
.rg-deck-acts>.mhg-plate:first-child{font-size:16px}
.rg-deck-acts>.mhg-plate:last-child{min-width:44px!important;margin-left:9px}
.rg-shelf-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;font-size:13px;font-weight:900;color:#e9dfc4}
.rg-shelf-hd b{color:#ffd96a;font-size:20px}
.rg-shelf{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 0;padding:2px 2px 14px}
/* 1つのデッキ = 棚板に立つ3枚と、棚板に彫った名前 */
.rg-stand{position:relative;display:flex;min-width:0;flex-direction:column;align-items:center;color:#fff3d6;text-align:center}
.rg-rack{--w:min(58px,14vw);display:flex;width:100%;height:calc(var(--w)*1.4 + 12px);align-items:flex-end;justify-content:center;gap:2px;background:radial-gradient(60% 80% at 50% 60%,#ffe2a338,#0000),linear-gradient(#050a12,#142235)}
.rg-rack>*{display:block;width:var(--w);height:calc(var(--w)*1.4);border-radius:4px}
.rg-rack>img{box-shadow:0 1px 4px #000}
.rg-ledge{display:flex;flex:1 0 auto;width:100%;min-height:44px;flex-direction:column;justify-content:center;padding:3px 6px 4px;background:linear-gradient(#ffffff73,#fff0 3px,#0000 70%,#0007),var(--rf-st,none) 0 0/240px,#3b5672;box-shadow:0 5px 6px #000b}
.rg-stand:nth-child(even)>.rg-ledge{background-position:0 0,110px 60px,0 0}
.rg-ledge>b{width:100%;font-size:13px;font-weight:900;line-height:1.35;overflow-wrap:anywhere;word-break:auto-phrase;text-wrap:balance;${RF_CARVE}}
.rg-ledge>small{font-size:11px;font-weight:800;line-height:1.3;color:#d3e2f2;text-shadow:0 1px 2px #000}.rg-ledge>small.ng{color:#ffc27a}
.rg-stand[aria-pressed="true"]>.rg-ledge{background:linear-gradient(#fff8,#fff0 3px,#0000 70%,#0005),var(--rf-st,none) 0 0/240px,#6d97bd;box-shadow:inset 0 0 0 2.5px #ffd257,0 5px 6px #000b}
.rg-stand[aria-pressed="true"]>.rg-rack{background:radial-gradient(70% 95% at 50% 60%,#ffd97a8c,#0000),linear-gradient(#0b1420,#1f3854)}
.rg-stand[aria-pressed="true"]>.rg-rack>img{transform:translateY(-4px)}
.rg-stand:active>.rg-rack>img{transform:translateY(-6px)}
.rg-using{display:inline-block;flex:none;padding:2px 8px;border-radius:6px;background:#b23a2a;color:#fff;font-size:11px;font-weight:900;line-height:1.4;box-shadow:inset 0 0 0 1.5px #ffd9c8,0 1px 2px #000a}
.rg-stand>.rg-using{position:absolute;z-index:1;left:50%;top:-9px;transform:translateX(-50%)}
@media(max-width:359px){.rg-deck{padding:6px 4px 4px;margin-bottom:6px}.rg-slots{padding:4px 4px 6px;margin-top:3px}.rg-deck-note{margin-top:5px}.rg-deck-acts{gap:4px}}
${rfLand(`R [data-card-deck-list]>.rg-deck{align-self:start;padding:6px 4px 4px}R .rg-slots{padding:4px 4px 6px;margin-top:3px}R .rg-rack{--w:58px}R .rg-deck-acts{gap:4px;margin-top:3px}R .rg-deck-note{margin-top:5px}`)}
${rgTiny(`R .rg-cards{--w:min(29cqh,24cqw)}R .rg-foe{left:0;height:44cqh}R .rg-table .rg-say{left:36cqh;right:6px;padding:3px 6px;font-size:10px;line-height:1.3}R .rg-tile{padding-left:9px;font-size:13px}R .rg-tile>img:not(:last-child){display:none}R .rg-tile>img:last-child{width:34px}R .rg-medal{font-size:10px}R .rg-rack{--w:44px}R .rg-deck-name>b{font-size:15px}R [data-card-deck-list]{grid-template-columns:236px minmax(0,1fr)!important;column-gap:8px!important}R .rg-deck-acts{grid-template-columns:repeat(3,44px) 44px;justify-content:space-between;gap:0}R .rg-deck-acts>.mhg-plate:first-child:nth-last-child(3){grid-column:span 2}R .rg-deck-acts>.mhg-plate.mhg-plate{margin-left:0;margin-right:0;min-width:44px}R .rg-deck-name,R .rg-deck-acts{padding:0 2px}R .rg-deck-acts>.mhg-plate.mhg-plate{font-size:12px!important}R .rg-ledge>small{font-size:10px}R [data-card-deck-edit] [data-card-deck-bar="closed"]>span:first-child{display:none}`)}

/* ==== 対戦を選ぶ ==== */
.rg-mode{display:flex;flex-direction:column;gap:14px;padding:4px 2px 14px}
.rg-door{position:relative;isolation:isolate;display:flex;width:100%;min-width:0;overflow:hidden;border:3px solid transparent;border-radius:16px;color:#fff6dc;text-align:left;background:${rfStone('#2c4663', 30, 0)};box-shadow:0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #3b2a12,0 9px 10px #0007}
.rg-door:enabled:active{transform:translateY(4px);box-shadow:inset 0 3px 7px #0009,0 0 0 1.5px #0a0d0c,0 1px 0 1.5px #3b2a12}
.rg-door:disabled{opacity:.55}
.rg-door b{display:block;font-size:20px;font-weight:900;line-height:1.25;${RF_CARVE}}
.rg-door small{display:block;font-size:11px;font-weight:700;line-height:1.4;color:#dbe5f0;text-shadow:0 1px 2px #000}
.rg-door.free{flex-direction:column;height:clamp(190px,34dvh,290px)}
.rg-door.free>.view{position:absolute;z-index:-1;inset:0;overflow:hidden;border-radius:13px;background:#254338}
.rg-door.free>.view>*{width:100%;height:100%;object-fit:cover;object-position:50% 20%}
.rg-door.free>.view::after{content:"";position:absolute;inset:0;background:linear-gradient(#0000 45%,#0a1420d9 78%)}
.rg-door.free>.faces{display:flex;flex:1;flex-wrap:wrap;align-content:center;align-items:center;justify-content:center;gap:8px 10px;padding:12px 10px 0}
.rg-door.free>.faces>:is(img,canvas){width:62px;height:62px;border-radius:50%;background:#0b1420;object-fit:cover;object-position:top;box-shadow:0 0 0 2.5px #e0ad45,0 0 0 4px #0a0d0c,0 5px 6px #000a}
.rg-door.free>.name{padding:8px 14px 10px}.rg-door.free b{font-size:26px}
.rg-door.side{min-height:84px;align-items:center;gap:12px;padding:8px 12px}
.rg-door.side>.name{min-width:0;flex:1}
.rg-door.side>.art{display:flex;flex:none;align-items:center}
.rg-door.side>.art>:is(img,canvas){width:48px;height:auto;border-radius:4px;box-shadow:0 0 0 1px #0a0d0c,0 3px 5px #000a}
.rg-door.side>.art>:is(img,canvas)+*{margin-left:-14px}
.rg-door.side>.art.vs>:first-child{transform:rotate(-8deg)}.rg-door.side>.art.vs>:last-child{margin-left:-6px;transform:rotate(8deg)}
.rg-door.side>.art>i{display:flex;width:62px;height:62px;align-items:center;justify-content:center;border-radius:50%;background:${RF_DISC} 50% 50%/102% no-repeat;box-shadow:inset 0 0 0 31px #0b142066,0 0 0 2px #e0ad45,0 0 0 3.5px #0a0d0c}
.rg-door.side:nth-child(3n+2){background-position:0 0,130px 90px,0 0,0 0}.rg-door.side:nth-child(3n){background-position:0 0,220px 170px,0 0,0 0}
@media(max-width:359px){.rg-door b{font-size:17px}.rg-door.free>.faces>:is(img,canvas){width:50px;height:50px}.rg-door.side{min-height:72px}.rg-mode{gap:11px}}
${rfLand(`R .rg-mode{display:grid;grid-template-columns:1.1fr 1fr;grid-auto-rows:minmax(72px,1fr);gap:12px;min-height:100%}R .rg-door.free{grid-row:1/span var(--n,3);height:auto;min-height:200px}R .rg-door.side{min-height:72px;padding:6px 12px}R .rg-door.side>.art>:is(img,canvas){width:42px}`)}
/* ==== 相手を選ぶ: 選んだ助手が卓の向こうに立つ → 顔 → 強さ ==== */
${RG} [data-card-top="foe"]>.mh-scroll{display:flex;flex-direction:column;gap:9px}
${RG} [data-card-top="foe"]>.mh-scroll>*{margin:0!important}
${RG} [data-card-top="foe"]>.mh-scroll>div:has(>[data-card-foe-intro]){display:contents}
${RG} [data-card-foe-intro]{--mh-foe-art-h:clamp(118px,25dvh,220px);order:-1;position:relative;flex:none;align-items:flex-end;padding:0 10px 0 4px;overflow:hidden;border:3px solid transparent;border-radius:14px;background:linear-gradient(90deg,#0000 40%,#0a1420a6) padding-box,url('images/home-refresh/home/card-scene.webp') 40% 0/cover padding-box,${RF_GOLD};box-shadow:0 0 0 1.5px #0a0d0c,0 5px 8px #0007}
${RG} [data-card-foe-intro]>div:last-child{align-self:center;padding:8px 0}
${RG} [data-card-foe-intro]>div:last-child>div:first-child{display:inline-block;padding:1px 8px;border-radius:6px;background:#0b1420;color:#e9dfc4}
${RG} [data-card-foe-intro-line]{background:#0b1420!important;color:#fff!important}
${RG} [data-card-foe]{border:2px solid transparent!important;border-radius:11px;background:linear-gradient(#0006,#0000 45%),#141f30!important;color:#c8d6e6;box-shadow:0 0 0 1px #3a516b}
${RG} [data-card-foe]:has([data-card-foe-name]).bg-white\\/10{background:${rfStone('#4f7699', 40, 20)}!important;color:#ffe9a0;box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #5a3d12}
${RG} [data-card-level]{border:2px solid transparent!important;border-radius:10px;font-size:12px;color:#fff6dc;background:${rfStone('#41607f', 150, 40, RG_IRON)}!important;box-shadow:0 0 0 1px #0a0d0c,0 3px 0 1px #131f2e;${RF_CARVE}}
${RG} [data-card-level]:nth-child(even){background-position:0 0,60px 120px,0 0,0 0!important}
${RG} [data-card-level].border-amber-300{color:#2f1b02;background:${rfStone('#e2b048', 20, 70)}!important;text-shadow:0 1px 0 #fff6;box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #6b430f}
${RG} [data-card-level].border-amber-300>span{color:#4b2c04}
${RG} [data-card-level]:disabled{opacity:1;color:#8494a6;background:#1b2735!important;box-shadow:inset 0 2px 3px #0008,inset 0 0 0 1.5px #33465a;text-shadow:none}
${RG} :is([data-card-foe-intro],[data-card-result-talk])>:first-child{-webkit-mask:linear-gradient(90deg,#000 80%,#0000);mask:linear-gradient(90deg,#000 80%,#0000)}
@media(orientation:portrait) and (max-height:700px){${RG} [data-card-top="foe"]>.mh-scroll{gap:6px}${RG} [data-card-foe-intro]{--mh-foe-art-h:86px}${RG} [data-card-foe-intro]>div:last-child{padding:4px 0}${RG} [data-card-foe-intro]>div:last-child>div:first-child{display:none}${RG} [data-card-foe]>img{width:38px;height:38px}${RG} [data-card-foe-mydeck]{margin-bottom:0}${RG} [data-card-foe-mydeck]>div:first-child{font-size:11px}${RG} [data-card-top="foe"]>.mh-scroll>div:has(+[data-card-level-hint]){display:none}}
@media(max-width:359px){${RG} [data-card-level]{padding:0;font-size:10px}}
/* 568×320: 8人を1段に並べると、いちばん長い名前の字が 7px を切るので、札の間を詰めて幅を足す */
${rgTiny('R [data-card-foe-grid]{column-gap:2px}')}
${rfLand(`R [data-card-foe-intro]{--mh-foe-art-h:clamp(84px,26vh,120px)}R [data-card-foe-grid]{grid-template-columns:repeat(8,minmax(0,1fr))!important}R [data-card-top="foe"]>.mh-scroll{gap:7px}`)}
/* ==== 使うデッキを選ぶ: 石の棚に立てる ==== */
${RG} [data-card-deck-pick].mh-screen-shell .rg-shelf{padding-top:12px}
.rg-stand:disabled>.rg-rack>*{opacity:.5}.rg-stand:disabled>.rg-ledge{background:linear-gradient(#ffffff40,#fff0 3px),#1b2735}.rg-ledge>small.why{white-space:normal;line-height:1.35;color:#ffc27a}
.rg-owner{font-size:11px;font-weight:800;color:#a8e6b8}
/* ==== 結果: 勝ち負けを彫った石板 → もらった数 ==== */
${RG} [data-card-result-banner]{padding:12px 10px 13px;border:3px solid transparent;border-radius:14px;box-shadow:${RF_GROOVE},0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #1c2838}
${RG} [data-card-result-banner="win"]{background:${rfStone('#d9a63e', 20, 60)};box-shadow:${RF_GROOVE},0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #6b430f}
${RG} [data-card-result-banner]:not([data-card-result-banner="win"]){background:${rfStone('#3a4a5e', 70, 20, RG_IRON)}}
${RG} [data-card-result-banner]>div:first-child{font-style:normal;color:#e6edf5;text-shadow:0 -2px 1px #000b,0 1px 0 #ffffff40!important}
${RG} [data-card-result-banner="win"]>div:first-child{color:#3a2203;text-shadow:0 -1px 0 #6b430f,0 2px 0 #fff7!important}
${RG} [data-card-result-banner]>div:nth-child(2){display:none}
${RG} [data-card-result-talk]{padding:0 10px 0 4px;overflow:hidden;border:3px solid transparent;border-radius:14px;background:linear-gradient(90deg,#0000 40%,#0a1420a6) padding-box,url('images/home-refresh/home/card-scene.webp') 40% 0/cover padding-box,${RG_IRON};box-shadow:0 0 0 1.5px #0a0d0c,0 5px 8px #0007}
${RG} [data-card-result-talk]>div:last-child{align-self:center;margin:0;background:#0b1420;color:#fff}
${RG} [data-card-result-vs]{border:0;border-radius:10px;background:${RG_POLISH};box-shadow:inset 0 1px 4px #000,0 0 0 1px #3a516b}
${RG} [data-card-gain-count]{margin:2px 0 8px;padding:9px 6px;border-radius:10px;background:${RG_POLISH};box-shadow:inset 0 2px 5px #000,0 0 0 1.5px #e0ad45;color:#ffd96a;text-shadow:none!important}

/* ==== 対戦中: B案「部屋の卓」(2026-12-22 社長)。操作の流れ・運ぶ当たり・ルールは変えない ====
   上半分 = 相手(赤み・赤い縁)/ 下半分 = 自分(金の光・金の縁)。番は data-rg-phase(me 金・foe 赤・guard 水色)で画面ごと光る */
${RG} [data-card-battle]{--foe:#ff7d69;--me:#f0c24e;--tray:linear-gradient(#24120a,#43250f);background:#143a2d!important}
.rg-scene-bd,.rg-scene-tint{position:absolute;z-index:-10;inset:0;overflow:hidden;pointer-events:none}
.rg-scene-bd{background:url('images/home-refresh/scenes/card-tate.webp') 47% 0/cover no-repeat}.rg-scene-bd.wide{background:url('images/home-refresh/scenes/card-yoko.webp') 50% 35%/cover no-repeat}
.rg-scene-tint::before,.rg-scene-tint::after{content:"";position:absolute;inset:0;transition:opacity .25s}
.rg-scene-tint::before{background:linear-gradient(#0a0808c7 0,#5a120c8f 12%,#7a1a1059 36%,#0000 50%,#0000 56%,#c98a1a33 72%,#0d1712b8 92%)}
${RG} [data-rg-phase="foe"] .rg-scene-tint::after{background:linear-gradient(#ff43308c 0,#ff433040 34%,#0000 48%,#02060499 66%,#020604b3)}
${RG} [data-rg-phase="me"] .rg-scene-tint::after{background:linear-gradient(#02060466 0,#0000 44%,#ffb52e4d 62%,#ffb52e26 80%,#ffb52e4d)}
${RG} [data-rg-phase="guard"] .rg-scene-tint::after{background:linear-gradient(#02060480 0,#0000 40%,#38b6ff59 60%,#38b6ff40);box-shadow:inset 0 0 46px 10px #45b8ffb3}
/* 帯: 押す所を44pxにするため、上の帯・相手の帯・自分の帯を44px以上に */
${RG} [data-card-head]{height:44px;background:${rfStone('#28425f', 40, 10, '#0000')};box-shadow:0 2px 0 #e0ad45,0 5px 7px #0007}
${RG} [data-card-foe-head]{min-height:44px}
${RG} [data-card-me-head]{min-height:44px;padding-top:0;padding-bottom:0}
/* 320×568 で下に余白がある時など、盤の詰め方(84 の boardFit)が最後の段でも入り切らないと、下のボタンが切れた。最後の段まで来た時だけ、2人の帯を細くする */
${RG} [data-card-battle][data-rg-tight="1"] :is([data-card-foe-head],[data-card-me-head]){min-height:33px}
${RG} [data-card-battle] :is([data-card-head] [data-card-log-open],[data-card-quit]){position:relative;border-color:#0a0d0c;color:#fff6dc;background:linear-gradient(#ffffff38,#fff0 30%,#0005),var(--rf-st,none) 0 0/240px,#41607f;box-shadow:inset 0 0 0 1px #e0ad45,0 2px 0 #131f2e;text-shadow:0 1px 2px #000}
${RG} [data-card-battle] [data-card-head] [data-card-quit]:not([data-card-replay-exit]){background:linear-gradient(#ffffff38,#fff0 30%,#0005),var(--rf-st,none) 0 0/240px,#a3362a}
${RG} [data-card-head] :is([data-card-log-open],[data-card-quit])::after{content:"";position:absolute;inset:-9px -7px}
${RG} [data-card-head-turn]{border-radius:8px}
${RG} [data-card-head-turn].bg-amber-300{background:linear-gradient(#fff6,#fff0 40%,#0003),var(--rf-st,none) 0 0/240px,#e2b048;color:#2f1b02;box-shadow:inset 0 0 0 1.5px #6b430f,0 0 0 1px #0a0d0c}
${RG} [data-card-head-turn].bg-slate-500\\/25{background:linear-gradient(#fff3,#fff0 40%,#0004),var(--rf-st,none) 0 0/240px,#9c372c;color:#fff1e6;box-shadow:inset 0 0 0 1.5px #ff9d8c,0 0 0 1px #0a0d0c}
${RG} [data-rg-phase="guard"] [data-card-head-turn]:not([data-card-pvp-signal]):not(.bg-rose-500){background:linear-gradient(#fff6,#fff0 40%,#0003),var(--rf-st,none) 0 0/240px,#69bdf0;color:#052338;box-shadow:inset 0 0 0 1.5px #0b4a70,0 0 0 1px #0a0d0c}
/* 1番小さい横(568×320): 高さが足りないので帯は元の高さ。真ん中を詰めて、自分の帯まで画面に入れる(今の見た目では半分切れている) */
${rgTiny('R [data-card-battle] [data-card-head]{height:36px}R [data-card-battle] [data-card-foe-head]{min-height:36px}R [data-card-battle] [data-card-me-head]{min-height:28px}R [data-card-battle] [data-card-stage]{min-height:36px}R [data-card-log]>div>div{white-space:normal!important;font-size:11px!important}')}
/* 1体 = 1枚の札。名前・ライフ・地上/空中は、景色に負けない濃い帯へ */
${RG} [data-card-floor]{background:none!important;box-shadow:none!important}
${RG} [data-card-mon]{--rim:var(--foe);border-radius:11px;background:linear-gradient(#3a0f0bd9,#1f0a08d1);box-shadow:inset 0 0 0 2px var(--rim),inset 0 0 0 4px #0a0605a6,0 3px 7px #0009}
${RG} [data-card-floor="me"] [data-card-mon]{--rim:var(--me);background:linear-gradient(#3d2f0ed1,#16261bd9)}
${RG} [data-rg-phase="foe"] [data-card-floor="foe"] [data-card-mon]{--rim:#ffb0a0;background:linear-gradient(#8a2418e0,#4a150ed9)}
${RG} [data-rg-phase="me"] [data-card-floor="me"] [data-card-mon]{--rim:#ffe07a;background:linear-gradient(#8a6618e0,#3f3a15d9)}
${RG} [data-rg-phase="guard"] [data-card-floor="me"] [data-card-mon]{--rim:#a8e2ff;background:linear-gradient(#1f6490e0,#123c57d9)}
${RG} [data-card-mon]>div:has([data-card-mon-type]){position:relative;z-index:1;width:100%;justify-content:center;border-radius:8px;background:#1c0705f2}
${RG} [data-card-floor="me"] [data-card-mon]>div:has([data-card-mon-type]){background:#0d140cf2}
${RG} [data-card-mon] div:has(>[data-card-mon-type]){color:#fff;font-size:15px;text-shadow:0 1px 2px #000}
${RG} [data-card-mon-type]{box-shadow:0 0 0 1px #0007}
${RG} [data-card-mon] .rounded.bg-slate-700{border-radius:3px;background:#05090f;box-shadow:0 0 0 1px #0a0d0c,0 0 0 2px #ffffff2e}
${RG} [data-card-mon] .bg-emerald-400{background:linear-gradient(#9df5b8 45%,#2fb567 45%)}${RG} [data-card-mon] .h-full.bg-amber-400{background:linear-gradient(#ffe08a 45%,#e39a1c 45%)}${RG} [data-card-mon] .h-full.bg-rose-500{background:linear-gradient(#ff9d8c 45%,#d83a2a 45%)}
${RG} [data-card-art]::before{content:"";position:absolute;z-index:-1;left:50%;bottom:-4px;width:84%;height:20px;transform:translateX(-50%);background:radial-gradient(closest-side,#000b,#0000)}
${RG} [data-card-mon].ring-rose-400{box-shadow:inset 0 0 0 2px #fff1e6,0 0 0 3px #ff5a46,0 0 14px 4px #ff5a46}
${RG} [data-card-mon].ring-amber-300{box-shadow:inset 0 0 0 2px #fff6d0,0 0 0 3px #ffd257,0 0 14px 4px #ffb52e}
${RG} [data-card-mon].ring-emerald-300{box-shadow:inset 0 0 0 2px #e6fff0,0 0 0 3px #6ee7b7,0 0 14px 4px #34d399}
${RG} [data-card-mon]:has([data-card-flip="ko"]){filter:grayscale(.75) brightness(.72)}
/* 山札・ガッツ・捨て札 = 実物の束を置いた木の受け皿 */
${RG} [data-card-battle] :is([data-card-deck-of],[data-card-guts-of]:not(.ring-4),[data-card-guts-of]:not(.ring-4)+button){border-color:#8a5a2c;color:#fff3d6}
${RG} [data-card-battle] [data-card-deck-of]{padding-left:20px;background:url('images/card-battle/s/back.jpg') 4px 50%/12px 17px no-repeat,url('images/card-battle/s/back.jpg') 6px 40%/12px 17px no-repeat,var(--tray)}
${RG} [data-card-battle] [data-card-guts-of]:not(.ring-4){border-color:#e0ad45;color:#ffd96a;background:var(--tray)}
${RG} [data-card-battle] [data-card-guts-of]+button{position:relative;padding-left:20px;background:linear-gradient(#8da0b5,#8da0b5) 7px 50%/7px 11px no-repeat,linear-gradient(#e8eef5,#e8eef5) 5px 50%/11px 16px no-repeat,var(--tray)}
${RG} [data-card-battle] [data-card-guts-of]+button::after{content:"";position:absolute;inset:-12px -3px}
/* 真ん中の紋: 番の色で光る。知らせの帯・札が出ている間は隠す(後ろで半分だけ見えないように) */
${RG} [data-card-vs-mark]{display:grid;width:66px;height:66px;place-items:center;border-radius:50%;font-size:21px;font-style:normal;color:#f3e2b4;background:linear-gradient(#1c100473,#1c100473),${RF_DISC} 50% 50%/102% no-repeat;box-shadow:0 0 0 2px #e0ad45,0 0 0 4px #0a0d0c,0 4px 6px 3px #0008;text-shadow:0 -1px 0 #000;transition:opacity .15s}
${RG} [data-rg-phase="foe"] [data-card-vs-mark]{box-shadow:0 0 0 2px #ff8d7a,0 0 0 4px #0a0d0c,0 0 18px 6px #ff5a4699}
${RG} [data-rg-phase="me"] [data-card-vs-mark]{box-shadow:0 0 0 2px #ffd96a,0 0 0 4px #0a0d0c,0 0 18px 6px #ffb52e80}
${RG} [data-rg-phase="guard"] [data-card-vs-mark]{box-shadow:0 0 0 2px #a8e2ff,0 0 0 4px #0a0d0c,0 0 18px 6px #45b8ff99}
${RG} [data-card-stage]:is(:has([data-card-log]:not([data-card-log-empty])),:has([data-card-action]),:has([data-card-turn-summary-chip]),:has([data-card-env])) [data-card-vs-mark],${RG} [data-card-stage][data-card-stage-fit]:not([data-card-stage-fit="0"]) [data-card-vs-mark]{opacity:0}
/* 「◯◯のターンにしたこと」の札: 実況の上に重ねず、1番下の1段として並べる(前は説明の3行目に重なった) */
${RG} [data-card-turn-summary-chip]{position:relative;left:auto;bottom:auto;order:9;flex:none;margin:0 auto;transform:none}
${RG} [data-card-stage][data-card-stage-fit="3"] [data-card-turn-summary-chip]{padding-top:0;padding-bottom:0;line-height:1.2}
${RG} [data-card-stage][data-card-stage-fit="3"]:has([data-card-turn-summary-chip]){gap:2px;padding-bottom:1px}
${RG} [data-card-stage][data-card-stage-fit="3"]:has([data-card-turn-summary-chip]) [data-card-log]{padding-top:1px;padding-bottom:1px}
${RG} [data-card-stage][data-card-stage-fit="3"]:has([data-card-turn-summary-chip]) [data-card-log] .line-clamp-2{-webkit-line-clamp:1}
/* 縮むと、中の字だけが下の札の上へはみ出し、入り切らないことも測れない(2026-12-22) */
${RG} [data-card-stage]>:is([data-card-log],[data-card-bubble][data-card-bubble-cut],[data-card-turn-summary-chip]){flex-shrink:0}
/* 1番小さい画面(320×568・568×320)の、3行になる長い台詞 */
@media(max-width:359px){${RG} [data-card-stage][data-card-stage-fit="3"] [data-card-bubble][data-card-bubble-cut]{padding-block:0!important;font-size:10.5px!important;line-height:1.12!important}}
${rgTiny('R [data-card-stage][data-card-stage-fit="3"] [data-card-bubble][data-card-bubble-cut]{padding-block:0!important;font-size:10.5px!important;line-height:1.12!important}R [data-card-back-attack].mh-button{padding-inline:6px;font-size:12px;letter-spacing:-.05em}')}
${RG} [data-card-log]{background:#0d0f12f2;box-shadow:0 0 0 1px #8a5a2c}
/* 手札: 使える札 = 番の色の縁で一段前へ / 使えない札 = 灰色。理由は絵(札の上半分)を避けて下半分へ */
${RG} [data-rg-phase="me"] [data-card-hand-card][data-rg-on="1"]>img:not(.outline){box-shadow:0 0 0 2px #ffd257,0 0 0 3.5px #0a0d0c,0 0 12px 3px #ffb52ea6}
${RG} [data-rg-phase="guard"] [data-card-hand-card][data-rg-on="1"]>img:not(.outline){box-shadow:0 0 0 2px #8ed8ff,0 0 0 3.5px #0a0d0c,0 0 12px 3px #45b8ffb3}
${RG} [data-card-hand-card][data-rg-on="0"]>img:not(.outline){opacity:1;filter:grayscale(.85) brightness(.55)}
${RG} [data-card-hand-card][data-rg-on="0"]>div{opacity:.8}
/* 横の低い画面は列が43pxしかない。字の大きさはそのまま、字の間だけ詰めて隣の札と重ねない */
${rgTiny('R [data-card-hand-cap],R [data-card-hand-cost]{letter-spacing:-.1em}')}
${RG} [data-card-why]{top:38%;width:max-content;max-width:100%;padding:1px 2px;border:0;border-radius:4px;background:#0a0d12f0;color:#ffb8a8;font-size:10px;line-height:1.15;box-shadow:0 0 0 1px #ff8d7a80}
/* 下のボタンと、横の画面の右の列 */
${RG} [data-card-battle] .mh-button:is(.bg-violet-900,.from-orange-400,.bg-slate-800,.bg-slate-700){border:0;color:#fff6dc;background:linear-gradient(#ffffff38,#fff0 26%,#0000 58%,#0006),var(--rf-st,none) 60px 30px/240px,#41607f;box-shadow:inset 0 0 0 2px #e0ad45,0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #131f2e;text-shadow:0 1px 2px #000}
${RG} [data-card-battle] .mh-button:is(.mh-button-primary,.from-orange-400){border:0;color:#2f1b02;background:linear-gradient(#fff6,#fff0 28%,#0000 60%,#0004),var(--rf-st,none) 20px 70px/240px,#e2b048;box-shadow:inset 0 0 0 2px #fff0b8,inset 0 0 0 3.5px #8a5a18,0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #6b430f;text-shadow:0 1px 0 #fff6}
${RG} [data-card-battle] .mh-button:disabled{opacity:1;color:#99a3ae;background:#2a323c;box-shadow:inset 0 2px 3px #0008,inset 0 0 0 1.5px #4a5562;text-shadow:none}
${RG} :is([data-card-replay-prev-turn],[data-card-replay-next-turn]){padding:0;font-size:11px;letter-spacing:-.06em;white-space:nowrap}
${RG} [data-card-side]:not(.contents){border-left-color:#e0ad45;background:linear-gradient(#24120ae0,#3a200ee0)}
/* 対戦中に開く窓 */
${RG} [data-card-battle] .fixed.inset-0>.bg-slate-900{border:3px solid transparent;border-radius:16px;background:linear-gradient(#142235f2,#0f1a2af2) padding-box,${RF_GOLD};box-shadow:0 0 0 2px #0a0d0c,0 12px 28px #000c}
${RG} [data-card-battle] .fixed.inset-0>.bg-slate-900 button:not(.mh-button):is(.bg-slate-700,.bg-slate-800){background:#27405d;box-shadow:inset 0 0 0 1px #4d6784}
/* ==== カードランクアップの演出(部品はモンヒロビートと同じ。カードの時だけ石にする) ==== */
${RG} [data-player-rank-up="card"]{border:2px solid transparent;border-radius:12px;background:${rfStone('#41607f', 60, 90)};box-shadow:0 0 0 1.5px #0a0d0c}
${RG} [data-player-rank-up="card"]>small{color:#ffe08a}
/* 画面いっぱいのお祝いは、モンヒロビートの新しい形(42-refresh-f.jsx の refreshBeatRankUp)のまま。地と石を藍色にする */
${RF_H} .rbu.mh-prfx[data-player-rank-up-fx="card"]{background:#070d17}
${RF_H} .rbu.mh-prfx[data-player-rank-up-fx="card"]::before{background:radial-gradient(70cqmax 46cqmax at 50% var(--cy),color-mix(in srgb,var(--ray) 34%,#2b5580b3),#1b3856b3 46%,#070d17e6 100%),var(--rf-st,none) 0 0/240px,#1a2c42}
${RF_H} .rbu.mh-prfx[data-player-rank-up-fx="card"] .rbu-kind{color:#d3e2f2;background:#0b1624}
${RF_H} .rbu.mh-prfx[data-player-rank-up-fx="card"] .rbu-gain{${rfbPlate('#2f4d6d', 60, 20, 'gold')}}
${RF_H} .rbu.mh-prfx[data-player-rank-up-fx="card"] .rbu-gain.bonus{background:${rfbStone('#4f7699', 60, 90)}!important}
${RF_H} .rbu.mh-prfx[data-player-rank-up-fx="card"] .rbu-gain small{color:#e6f0fa}${RF_H} .rbu.mh-prfx[data-player-rank-up-fx="card"] .rbu-gain u{color:#c3d5e8}${RF_H} .rbu.mh-prfx[data-player-rank-up-fx="card"] .rbu-gain small{white-space:nowrap;letter-spacing:-.05em}${RF_H} .rbu.mh-prfx[data-player-rank-up-fx="card"] .rbu-gain em{white-space:nowrap;letter-spacing:-.04em}
@container (orientation:portrait) and (max-width:350px){${RF_H} .rbu.mh-prfx[data-player-rank-up-fx="card"] .rbu-gain small{font-size:11px;letter-spacing:-.08em}}
/* 横: 円盤石を上で切らない・角の札(5ランクごと)を絵に重ねない */
@container (orientation:landscape) and (max-height:520px){${RF_H} .rbu.mh-prfx[data-player-rank-up-fx="card"][data-n],${RF_H} .rbu.mh-prfx[data-player-rank-up-fx="card"][data-n][data-n="4"],${RF_H} .rbu.mh-prfx[data-player-rank-up-fx="card"][data-n][data-n="5"]{--cy:29.5cqh}${RF_H} .rbu.mh-prfx[data-player-rank-up-fx="card"] .rbu-stage{--h:clamp(76px,24cqh,132px)}${RF_H} .rbu.mh-prfx[data-player-rank-up-fx="card"][data-n] .rbu-gain:has(em){padding-top:18px}${RF_H} .rbu.mh-prfx[data-player-rank-up-fx="card"][data-n]:has(.rbu-gain em) .rbu-gain{--pic:36px}}
@container (orientation:landscape) and (max-height:345px){${RF_H} .rbu.mh-prfx[data-player-rank-up-fx="card"][data-n],${RF_H} .rbu.mh-prfx[data-player-rank-up-fx="card"][data-n][data-n="4"],${RF_H} .rbu.mh-prfx[data-player-rank-up-fx="card"][data-n][data-n="5"]{--cy:24cqh}${RF_H} .rbu.mh-prfx[data-player-rank-up-fx="card"] .rbu-stage{--h:72px}${RF_H} .rbu.mh-prfx[data-player-rank-up-fx="card"][data-n]:has(.rbu-gain em) .rbu-gain{--pic:26px}}
/* セットできる枚数が増えた時の絵: 実物のカードの裏を、その枚数だけ扇に */
.rg-fan{position:relative;display:block;width:100%;height:100%}
.rg-fan>img.rg-fan-c{position:absolute;left:50%;bottom:17%;width:48%!important;height:auto!important;margin-left:-24%;border-radius:3px;transform:rotate(var(--r))!important;transform-origin:50% 130%;box-shadow:0 0 0 1px #0a0d0c,0 2px 4px #000a}

/* ==== 図鑑・ルール・記録・オプション・ランキング・マルチの部屋・デッキ登録 ==== */
/* 選ぶボタン(図鑑・ランキング・オプション): 沈んだ暗い石 / 選んでいる = 明るい石 + 金の縁。44px */
/* 図鑑の札の列は横に流すだけ。札が44pxになって高さが出たので、縦には流れないと決めておく(見え方は同じ) */
${RG} [data-card-dex-tabs]{overflow-y:hidden}
${RG} :is([data-card-dex-tab],[data-card-dex-show],[data-card-ranking-tab],[data-card-ranking-period],[data-card-ranking-level],[data-card-setting-option],[data-card-options] button.rounded-xl){min-height:44px;border:2px solid transparent!important;border-radius:9px;color:#b9c9da!important;background:linear-gradient(#0006,#0000 45%),#141f30!important;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #3a516b}
${RG} :is([data-card-dex-tab],[data-card-dex-show],[data-card-ranking-tab],[data-card-ranking-period],[data-card-ranking-level],[data-card-setting-option],[data-card-options] button.rounded-xl):is([aria-pressed="true"],.bg-amber-300,.border-amber-300,[class*="bg-amber-500/"]){color:#ffe9a0!important;background:${rfStone('#4f7699', 90, 30)}!important;box-shadow:0 0 0 1.5px #0a0d0c,0 2px 0 1.5px #5a3d12;text-shadow:0 1px 2px #000}
${RG} :is([data-card-dex-tab],[data-card-dex-show],[data-card-ranking-tab],[data-card-ranking-period],[data-card-ranking-level],[data-card-setting-option],[data-card-options] button.rounded-xl) span{color:inherit!important}
/* 図鑑 */
${RG} [data-card-dex]>.mh-screen-head+div{display:flex;align-items:baseline;gap:4px;padding:5px 12px 6px;border:2px solid transparent;border-radius:11px;background:${rfStone('#2c4663', 60, 20)};font-size:13px;color:#fff3d6}
${RG} [data-card-dex-total]{margin-left:auto;font-size:26px;line-height:1;color:#ffd96a;text-shadow:0 2px 0 #0008}
${RG} [data-card-dex-part]{order:-1;margin:0;color:#c8d6e6;font-size:11px}
${RG} [data-card-dex-head]{padding:4px 10px;border-radius:8px;box-shadow:inset 0 0 0 1px #ffffff40,0 2px 4px #0007}
${RG} [data-card-dex-tile]{padding:3px 3px 4px;border-radius:9px;background:#142235;box-shadow:0 0 0 1px #3a516b}
${RG} [data-card-dex-tile].ring-2{box-shadow:0 0 0 2px #e0ad45}
${RG} [data-card-dex-tile][data-card-dex-have="0"] img{filter:grayscale(1) brightness(.32)}
${RG} [data-card-dex-count]{top:auto;bottom:3px;right:3px;background:#e2b048;color:#2f1b02}${RG} [data-card-dex-count="0"]{background:#27384c;color:#c8d6e6}
${RG} [data-card-dex-no]{width:100%;padding-left:2px;text-align:left;font-size:10px;letter-spacing:-.03em;color:#c8d6e6}
/* ルール: 番号を彫った石の見出し */
${RG} [data-card-rules]>.mh-scroll{counter-reset:rule}
${RG} [data-card-rule]{counter-increment:rule;padding:0 0 10px!important;overflow:hidden}
${RG} [data-card-rule]>div:first-child{display:flex;align-items:center;gap:9px;padding:7px 12px;color:#fff3cf;font-size:17px;background:${rfStone('#2f4c6c', 40, 10, '#0000')};border-bottom:2px solid #e0ad45;text-shadow:0 -1px 1px #000c,0 1px 0 #ffffff3d}
${RG} [data-card-rule]>div:first-child::before{content:counter(rule);display:grid;width:28px;height:28px;flex:none;place-items:center;border-radius:7px;color:#2f1b02;font-size:16px;background:linear-gradient(#fff6,#fff0 40%,#0003),#e2b048;box-shadow:0 0 0 1.5px #6b430f;text-shadow:0 1px 0 #fff6}
${RG} [data-card-rule]>ul{padding:4px 12px 0}${RG} [data-card-rule] li+li{padding-top:4px;border-top:1px solid #3a516b80}
/* 記録: 勝ち負けの数を主役に */
${RG} [data-card-record]{margin:4px 0 8px;padding:10px;border-radius:10px;text-align:center;font-size:32px;line-height:1.1;color:#ffd96a;background:${RG_POLISH};box-shadow:inset 0 2px 5px #000,0 0 0 1.5px #e0ad45}
${RG} [data-card-record-view] .bg-black\\/30{border-radius:9px;background:${RG_POLISH};box-shadow:inset 0 1px 4px #000,0 0 0 1px #3a516b}
/* ランキング */
${RG} [data-card-ranking-mine]{border:2px solid transparent;border-radius:11px;background:${rfStone('#2c4663', 60, 20)};color:#fff3d6}
${RG} [data-card-ranking-mine]>b:last-child{font-size:24px;line-height:1;color:#ffd96a}
${RG} [data-card-ranking-row]{border:2px solid transparent;border-radius:10px;background:linear-gradient(#1c2d44,#142235) padding-box,${RG_IRON}}
${RG} [data-card-ranking-place="1"]{background:linear-gradient(#5a4316,#2b2410) padding-box,${RF_GOLD}}
${RG} [data-card-ranking-place="2"]{background:linear-gradient(#3d4b5c,#1e2a38) padding-box,linear-gradient(#fff,#8fa0b3) border-box}
${RG} [data-card-ranking-place="3"]{background:linear-gradient(#4a2f1c,#261a12) padding-box,linear-gradient(#e8b48a,#8a5230) border-box}
${RG} [data-card-ranking-row][data-mine]{box-shadow:0 0 0 2px #ffd257}
/* 過去の対戦・マルチの履歴: 勝った試合は左の縁が金、負けた試合は鉄 */
${RG} :is([data-card-replay-row],[data-card-pvp-history-row].mh-button){position:relative;overflow:hidden;padding-left:12px;border:2px solid transparent;border-radius:10px;background:linear-gradient(#1c2d44,#142235) padding-box,${RG_IRON};box-shadow:none}
${RG} :is([data-card-replay-row],[data-card-pvp-history-row])::before{content:'';position:absolute;inset:0 auto 0 0;width:6px;background:linear-gradient(#8fa0b3,#4a5b70)}
${RG} [data-card-replay-row]:has([data-card-replay-result].text-amber-200)::before,${RG} [data-card-pvp-history-row]:has(.bg-amber-300)::before{background:linear-gradient(#fff0b8,#e0ad45 40%,#8a5a18)}
${RG} [data-card-replay-result].text-amber-200{color:#ffd96a}${RG} [data-card-replay-fav]{min-width:44px;min-height:44px}
${RG} [data-card-pvp-history-total]{border:0;border-radius:10px;font-size:15px;background:${RG_POLISH};box-shadow:inset 0 2px 5px #000,0 0 0 1.5px #e0ad45}
${RG} [data-card-pvp-history-tab].mh-button{min-height:44px;border:2px solid transparent;color:#c8d6e6;background:linear-gradient(#0006,#0000 45%),#141f30;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #3a516b}
${RG} [data-card-pvp-history-tab].mh-button.bg-sky-400{color:#2f1b02;background:${rfStone('#e2b048', 20, 70)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #6b430f}
/* レイドの結果: 見せ場の札を石に */
${RG} [data-card-raid-result] .border-\\[\\#fde047\\]{border:3px solid transparent;background:${rfStone('#2c4663', 50, 20)};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #3b2a12}
${RG} [data-card-raid-damage]{color:#ffd96a;text-shadow:0 2px 0 #0008}${RG} [data-card-raid-result] .bg-black\\/30{border:0;background:${RG_POLISH};box-shadow:inset 0 1px 4px #000,0 0 0 1px #3a516b}
/* スターター選び: 3体を大きく。「中身を見る」は名前の行に収め、カードに重ねない */
${RG} [data-card-kit]{padding:9px 10px 8px;border:2px solid transparent;border-radius:12px;background:linear-gradient(#1c2d44,#142235) padding-box,${RG_IRON}}
${RG} [data-card-kit].border-amber-300{background:${rfStone('#3f5f80', 40, 30)};box-shadow:0 0 0 2px #ffd257,0 0 12px 1px #ffb52e80}
${RG} [data-card-kit]>div:first-child{display:flex;min-height:44px;align-items:center;font-size:16px;line-height:1.25;padding-right:96px;${RF_CARVE}}
${RG} [data-card-kit]>div:nth-child(2){justify-content:center;gap:8px}${RG} [data-card-kit]>div:nth-child(2)>img{width:min(31%,13dvh);box-shadow:0 2px 5px #000}
${RG} [data-card-kit]>div:last-child{text-align:center;color:#d3e2f2}
${RG} [data-card-kit-contents]{top:9px;right:10px;min-height:44px;border:2px solid transparent;border-radius:9px;color:#fff6dc;background:${rfStone('#41607f', 150, 40)}}
${rfLand('R [data-card-kit]{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);grid-template-rows:auto 1fr;column-gap:12px}R [data-card-kit]>div:nth-child(2){grid-area:1/1/3/2;align-items:flex-start;justify-content:flex-start;gap:6px;margin:0}R [data-card-kit]>div:nth-child(2)>img{width:min(31.5%,84px)!important;height:auto}R [data-card-kit]>div:first-child{grid-area:1/2;min-height:0!important;padding:3px 0 2px!important;word-break:auto-phrase}R [data-card-kit]>div:last-child{grid-area:2/2;padding-bottom:46px;font-size:11px;text-align:left!important;word-break:auto-phrase}R [data-card-kit-contents]{top:auto!important;bottom:9px}')}
${rgTiny('R [data-card-kit]>div:first-child{font-size:12px!important;letter-spacing:-.05em}R [data-card-top="starter"]>.mh-screen-head h2{font-size:16px;letter-spacing:-.04em}R [data-card-top="starter"] .mh-button-primary{padding-inline:4px;font-size:13px;letter-spacing:-.05em}')}
/* 戦術カードの一覧: 送った時に上に残る種類の札の地 */
${RG}{--ct-bar:#0f1a2a}
${rgTiny('R [data-card-tactics]>.mh-screen-head h2{font-size:13px;letter-spacing:-.05em}R [data-card-reg]>.mh-screen-head{flex-wrap:wrap}R [data-card-reg]>.mh-screen-head>div:first-of-type{flex-basis:108px}R [data-card-reg]>.mh-screen-head h2{font-size:16px}')}
${RG} .tcd-side{border-color:#3a516b;background:#0f1a2a}
${RG} [data-card-reg-row] .tcr b{letter-spacing:-.07em}
@media(max-width:359px){${RG} [data-card-reg-row] .tcr b{font-size:10px;letter-spacing:-.1em}${RG} [data-card-reg-row] button:not(.tcr){min-width:34px}}
/* デッキ登録の「戦い方」「登録」 */
${RG} [data-card-reg]>:not(.mh-screen-head) .mh-button:not(.mh-button-primary):not(.mh-screen-head .mh-button),${RG} [data-card-pvp="over"]>:not(.mh-screen-head) .mh-button:not(.mh-button-primary),${RG} [data-card-reg-mon-copy].mh-button{border:2px solid transparent;color:#fff6dc;background:${rfStone('#41607f', 150, 40)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #131f2e;text-wrap:balance}
${RG} [data-card-reg] .mh-button-primary{word-break:auto-phrase;text-wrap:balance}
${RG} [data-card-reg-row] button{min-width:38px;min-height:32px}
${RG} :is([data-card-reg-edit],[data-card-reg-aces-toggle]){min-height:44px;margin-block:-8px;padding-inline:6px}
${RG} [data-card-reg-smart]>div:first-child{flex-wrap:wrap;white-space:nowrap}
${RG} :is([data-card-reg-base-slot] b,[data-card-reg-mon-sheet] small,[data-card-reg-row] span,[data-card-reg-sec]>div:first-child>p){word-break:auto-phrase!important}
@media(max-width:359px){${RG} [data-card-pvp-seekers]{margin-bottom:10px}${RG} [data-card-pvp-history-row] small{word-break:auto-phrase;letter-spacing:-.03em}${RG} [data-card-replay-open] .text-slate-400{white-space:nowrap;letter-spacing:-.05em}${RG} [data-card-reg-sec]>div:first-child b{white-space:nowrap;font-size:14px;letter-spacing:-.04em}${RG} [data-card-reg-sec]>div:first-child b+span{padding:2px 6px;font-size:10px;letter-spacing:-.03em}${RG} [data-card-reg-base-slot] b{font-size:13px;letter-spacing:-.04em}}
${rfLand('R [data-card-reg-step="custom"]>.mh-screen-head h2{letter-spacing:-.05em}')}
/* マルチの相手探し: 卓の景色の上で待つ */
${RG} [data-card-pvp-seek]{display:flex;min-height:min(230px,34dvh);flex-direction:column;justify-content:flex-end;border:3px solid transparent;background:linear-gradient(#0a142026,#0a1420d9) padding-box,url('images/home-refresh/home/card-scene.webp') 40% 0/cover padding-box,${RF_GOLD}}
${RG} [data-card-pvp-seek]>p{color:#fff;text-shadow:0 1px 3px #000,0 0 5px #000}${RG} [data-card-pvp-seek]>p:first-child{font-size:18px}
${RG} [data-card-ranking-refresh]{border:2px solid transparent;color:#fff6dc;background:${rfStone('#41607f', 150, 40)}}
/* マルチの部屋: 卓の景色 */
${RG} [data-card-pvp-seekers]{border:3px solid transparent!important;background:linear-gradient(#0a142059,#0a1420c7) padding-box,url('images/home-refresh/home/card-scene.webp') 40% 0/cover padding-box,${RF_GOLD}!important;padding-top:26px!important;padding-bottom:16px!important}
${RG} [data-card-pvp-seekers]>p{text-shadow:0 1px 3px #000,0 0 5px #000;color:#fff!important}${RG} [data-card-pvp-seekers]>p:first-child{font-size:17px}
${RG} [data-card-reg-steps]{gap:6px}
${RG} [data-card-reg-steps]>span{padding:7px 0;border-radius:8px;color:#8ea2b8;background:linear-gradient(#0006,#0000 45%),#141f30;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #3a516b}
${RG} [data-card-reg-steps]>span.bg-amber-400{color:#2f1b02;background:linear-gradient(#fff6,#fff0 40%,#0003),var(--rf-st,none) 0 0/240px,#e2b048;box-shadow:0 0 0 1.5px #6b430f}
${RG} [data-card-reg-steps]>span.bg-emerald-800{color:#d5f5e0;background:#1f5a44}
${RG} [data-card-dex] .mh-tab{padding:0;font-size:12px;letter-spacing:-.04em}
${RG} [data-card-ranking-level]{padding:0;letter-spacing:-.04em}
${RG} [data-card-options-jump]{min-height:44px}
/* マルチの部屋: 縦に長い画面では、使うデッキの3体を1番上に */
@media(orientation:portrait) and (min-height:760px){${RG} [data-card-pvp="idle"]>.mh-scroll{display:flex;flex-direction:column;gap:12px}${RG} [data-card-pvp="idle"]>.mh-scroll>*{margin-top:0;margin-bottom:0}${RG} [data-card-pvp="idle"] [data-card-pvp-deck-strip]{order:-1}}
@media(max-width:359px){${RG} [data-card-pvp-seekers]>p:first-child{font-size:14px}${RG} [data-card-dex-no]{white-space:nowrap}${RG} [data-card-dex-count]{top:0;right:auto;bottom:auto;left:4px;margin-top:calc(140% - 23px)}${RG} [data-card-cup] [role="tablist"]>[role="tab"]{padding:0;font-size:12px;letter-spacing:-.04em}}
${RG} [data-card-reg]>.mh-screen-head{padding-top:6px;padding-bottom:5px}${RG} [data-card-reg]>.mh-screen-head button{min-height:44px}
${rfLand('R [data-card-replays-open]{display:none!important}')}
/* 何も無いときの印: 絵文字でなく、円盤石に彫った印 */
.rg-empty{display:flex;width:84px;height:84px;margin:0 auto 6px;align-items:center;justify-content:center;border-radius:50%;background:linear-gradient(#0b142066,#0b142066),${RF_DISC} 50% 50%/102% no-repeat;box-shadow:0 0 0 2px #e0ad45,0 0 0 4px #0a0d0c,0 5px 8px #000a}
/* 画面の外の札は、送って見えるまで描かない(開いた時の重さを本番以下にする)。高さの見込みを渡すので、送る棒は跳ねない */
${RG} [data-card-rule]{content-visibility:auto;contain-intrinsic-size:auto 230px}
${RG} [data-card-options]>.mh-scroll>.mh-panel{content-visibility:auto;contain-intrinsic-size:auto 260px}
${RG} [data-card-ranking-row]{content-visibility:auto;contain-intrinsic-size:auto 52px}
/* ==== 大会・個人杯・みんなのデッキ・デッキ登録の札: 紺と紫の地をやめて石へ ==== */
${RG} .mh-screen-shell :is([class*="bg-indigo-950"],[data-card-tour-match],[data-card-cup-join],[data-card-cup-join-nodeck],[data-card-cup-prize]):is(.rounded-2xl),${RG} .mh-screen-shell .rounded-2xl.border-2[class*="border-amber-600"]{border:2px solid transparent;border-radius:14px;background:linear-gradient(#1c2d44,#142235) padding-box,${RG_IRON};box-shadow:0 0 0 1px #0a0d0c,0 4px 7px #0007}
${RG} .mh-screen-shell :is([data-card-tour-head],[data-card-cup-row],[data-card-tour-history-row]):is(.rounded-2xl){border:3px solid transparent;background:${rfStone('#2c4663', 50, 20)};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #3b2a12}
${RG} .mh-screen-shell :is([data-card-tour-head],[data-card-cup-row]) b{${RF_CARVE}}
${RG} [data-card-cup-row].is-tap,${RG} [data-card-cup-row]{margin-bottom:12px}
${RG} .mh-screen-shell [data-card-tour-reward]:is(.rounded-2xl){border:3px solid transparent;background:linear-gradient(#0b1420,#1b2c42) padding-box,${RF_GOLD};color:#fff3d6;box-shadow:0 0 0 1.5px #0a0d0c}
${RG} [data-card-tour-reward] :not(button):not(button *){color:#ffe9a0}
${RG} [data-card-tour-match] .bg-amber-100{min-height:44px;border:2px solid transparent;color:#fff6dc;background:${rfStone('#41607f', 150, 40)};box-shadow:0 0 0 1.5px #0a0d0c}
${RG} [data-card-tour-match] .bg-amber-100:disabled{opacity:1;color:#99a3ae;background:#2a323c;box-shadow:inset 0 2px 3px #0008}
${RG} [data-card-tour] b.block.bg-amber-500{border-radius:8px;color:#fff3cf;background:${rfStone('#2f4c6c', 40, 10, '#0000')};box-shadow:0 2px 0 #e0ad45;${RF_CARVE}}
${RG} [data-card-reg-style]{border:2px solid transparent;border-radius:12px;background:linear-gradient(#1c2d44,#142235) padding-box,${RG_IRON};box-shadow:0 0 0 1px #0a0d0c}
${RG} [data-card-reg-style].border-amber-300{border:3px solid transparent;background:${rfStone('#4f7699', 60, 90)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #5a3d12}
/* ==== デッキを組む ==== */
${RF_H} [data-card-deck-edit] [data-card-deck-bar]{min-height:44px}
${RF_H} [data-card-deck-edit] [data-card-deck-bar="closed"]{min-height:62px}
${RF_H} [data-card-deck-edit] [data-card-deck-bar="closed"]>img{height:56px;border-radius:4px;box-shadow:0 0 0 1px #0a0d0c,0 2px 4px #000a}
${RF_H} [data-card-deck-edit] [data-card-deck-bar="closed"]>span:first-child{display:-webkit-box;overflow:hidden;-webkit-box-orient:vertical;-webkit-line-clamp:2;font-size:15px;line-height:1.35;color:#fff3cf;white-space:normal;word-break:auto-phrase;text-wrap:balance}
${RF_H} [data-card-deck-edit] .mh-panel-flat.mh-panel-flat{padding:6px 10px;border:2px solid transparent;background:${rfStone('#2c4663', 60, 20, RG_IRON)};box-shadow:0 0 0 1px #0a0d0c,0 4px 6px #0007}
${RF_H} [data-card-deck-edit] [data-card-deck-name]{min-height:44px;border:0;background:${RG_POLISH};box-shadow:inset 0 1px 4px #000,0 0 0 1px #4d6784}
${RF_H} [data-card-deck-edit] [data-card-deck-mon]{width:22%!important;max-width:${'76px'}!important}
${RF_H} [data-card-deck-edit] [data-card-deck-chips]{gap:6px;padding:3px 24px 6px 2px}
${RF_H} [data-card-deck-edit] [data-card-deck-chips]>button{min-width:44px;min-height:44px;padding:0 10px;border:0;border-radius:9px;background:linear-gradient(#0006,#0000 45%),#141f30;color:#c8d6e6;font-size:12px;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #3a516b}
${RF_H} [data-card-deck-edit] [data-card-deck-chips]>button.bg-amber-300{border:2px solid transparent;background:${rfStone('#4f7699', 90, 30)};color:#ffe9a0;text-shadow:0 -1px 1px #000,0 1px 2px #000;box-shadow:0 0 0 1.5px #0a0d0c,0 2px 0 1.5px #5a3d12}
@media(max-width:359px){${RF_H} [data-card-deck-edit] [data-card-deck-bar="closed"]{min-height:52px}${RF_H} [data-card-deck-edit] [data-card-deck-bar="closed"]>img{height:50px}${RF_H} [data-card-deck-edit] [data-card-deck-bar="closed"]>span:first-child{font-size:13px}}
${rfLand(`R [data-card-deck-edit] [data-card-deck-bar="closed"]{min-height:50px}R [data-card-deck-edit] [data-card-deck-bar="closed"]>img{height:48px}R [data-card-deck-edit] [data-card-deck-bar="closed"]>span:first-child{font-size:13px}R [data-card-deck-edit] [data-card-deck-chips]{gap:5px;padding:1px 2px 4px}R [data-card-deck-edit] [data-card-deck-chips]>button{padding:0 8px;font-size:11px}`)}
/* 1枚 = 絵はそのまま、下に石の台。台の左半分で外す・右半分で入れる(押せる幅を、前の27から半分ずつへ広げた) */
${RF_H} [data-card-deck-edit] [data-card-deck-pick]{margin:0 -3px;padding:3px 3px 7px;border-radius:7px;background:none;box-shadow:none;content-visibility:auto;contain-intrinsic-size:auto 184px}
${RF_H} [data-card-deck-edit] [data-card-deck-pick]>div:last-child{position:relative;height:36px;margin-top:3px;border-radius:8px;background:#1c2d44;box-shadow:inset 0 0 0 1.5px #4d6784,0 3px 0 #0a0d0c}
${RF_H} [data-card-deck-edit] [data-card-deck-pick]>div:last-child>button{position:absolute;z-index:1;top:-5px;bottom:-7px;padding-bottom:2px;width:50%;height:auto;align-items:center;border-radius:0;background:none;color:#fff3d6;font-size:20px;text-shadow:0 -1px 1px #000}
${RF_H} [data-card-deck-minus]{left:0;justify-content:flex-start!important;padding-left:7px}${RF_H} [data-card-deck-plus]{right:0;justify-content:flex-end!important;padding-right:7px}
${RF_H} [data-card-deck-plus]:enabled{right:-2px!important;top:-2px!important;bottom:-2px!important;width:34%!important;justify-content:center!important;padding:0!important;border-radius:0 7px 7px 0!important;background:${rfStone('#e2b048', 20, 70, '#0000')}!important;color:#2f1b02!important;text-shadow:0 1px 0 #fff6!important;box-shadow:-1.5px 0 0 #0a0d0c}
${RF_H} [data-card-deck-plus]:enabled::before{content:"";position:absolute;inset:-5px -3px -8px -16px}
${RF_H} [data-card-deck-pick]:has([data-card-deck-plus]:enabled) [data-card-deck-in]{padding-right:22%}
${RF_H} [data-card-deck-edit] [data-card-deck-pick]>div:last-child>button:disabled{color:#4a5a6e!important;opacity:.55;text-shadow:none}
${RF_H} [data-card-deck-in]{flex:1;font-size:16px}${RF_H} [data-card-deck-in]>span{font-size:11px;color:#b4c4d6}
${RF_H} [data-card-deck-edit] [data-card-deck-pick].ring-2>div:last-child{border:2px solid transparent;background:${rfStone('#5d86ab', 30, 0)};box-shadow:0 0 0 1px #0a0d0c,0 3px 0 1px #5a3d12}
${RF_H} [data-card-deck-edit] [data-card-deck-pick].ring-2 [data-card-deck-in]{color:#ffe27a;text-shadow:0 1px 2px #000,0 0 3px #000}
${RF_H} [data-card-deck-edit] [data-card-deck-pick].ring-2 [data-card-deck-in]>span{color:#fff}
${RF_H} [data-card-deck-edit] [data-card-deck-pick].ring-2>[data-card-deck-tile]{border-radius:6px;box-shadow:0 0 0 2.5px #ffd257}
${RF_H} [data-card-deck-info]{position:relative;width:22px;height:22px;border-color:#e0ad45}${RF_H} [data-card-deck-info]::after{content:"";position:absolute;inset:-6px -4px}
/* 相手を選ぶ画面の「デッキ」の選び口: 1行44px以上。背の低い画面や、昔のデッキが増えた時は、一覧の中だけを送る */
${RG} :is([data-card-foe-deck-picker-open],[data-card-foe-deck-choice]){min-height:44px;font-size:13px}
${RG} [data-card-foe-deck-picker-list]{max-height:300px;overflow-y:auto;scrollbar-width:thin}
@media(orientation:portrait) and (max-height:700px){${RG} [data-card-foe-deck-picker-list]{max-height:206px}}
${rfLand('R [data-card-foe-deck-picker-list]{max-height:264px}')}
${rgTiny('R [data-card-foe-deck-picker-list]{max-height:164px}')}
/* 大技の帯(85 の CardCutIn): 横画面では、相手と自分の場の間に収まる大きさに縮めて、技が当たる所を隠さない(右の手札の列にもかけない)。「ダウン！」の帯も、2つの場の間へ下げる。縮め方は zoom(transform の scale だと、横が重くなった・2026-12-23 実測) */
${rfLand('R [data-card-battle] [data-card-cutin]{zoom:.44;top:57%;right:calc(42% + 8px)}R [data-card-cutin] .mh-cutin-sub{font-size:26px}R [data-card-battle] [data-card-down-band]{padding-top:46px}')}
${rgTiny('R [data-card-battle] [data-card-cutin]{zoom:.36}R [data-card-cutin] .mh-cutin-sub{font-size:29px}')}
/* 大技の帯の動き: 見え方は 70 の mhCutinLines・mhCutinCard と同じまま、背景の位置と left を動かすのをやめて、絵の移動だけにする(前の形は、1秒の間ずっと毎コマ画面全体を並べ直していた・2026-12-23 実測)。
   線は右へ 420px 長くしておいて左へ流す(はみ出した分は帯の外で切れる)。cqw の無い古い端末は、70 の動きのまま */
@supports (width:1cqw){${RF_H} [data-card-cutin]{container-type:inline-size}
${RF_H} [data-card-cutin] .mh-cutin-lines{right:-430px;background-size:calc(100% - 420px) 100%;transform-origin:calc(50% - 210px) 50%;animation-name:rgCutinLines}
${RF_H} [data-card-cutin] .mh-cutin-card{left:0;animation-name:rgCutinCard}}
@keyframes rgCutinLines{0%{transform:skewY(-7deg) translateX(0);opacity:0}15%{opacity:1}100%{transform:skewY(-7deg) translateX(-420px);opacity:0}}
@keyframes rgCutinCard{0%{translate:105cqw;transform:rotate(10deg) scale(1.2)}22%{translate:14px;transform:rotate(-5deg) scale(1)}85%{translate:6px;opacity:1}100%{translate:-200px;opacity:0}}
/* ==== 対戦前の「VS」: 部屋の卓をはさんで、向こうに相手・手前に自分。名前の石は外の端、3体は真ん中の円盤石へ向けて寄せる ==== */
/* overflow は clip。hidden だと、画面の外から入る3体を「見えない間は描かない→見えた所で描き直す」が1体ずつ起きる(hidden は clip の無い古い端末用) */
.rg-vs{position:relative;isolation:isolate;display:flex;min-height:0;flex:1;flex-direction:column;overflow:hidden;overflow:clip;cursor:pointer;user-select:none;color:#fff;background:#143a2d}
.rg-vs-half{position:relative;display:flex;min-width:0;min-height:0;flex:1 1 0;flex-direction:column;--sub:.6;--big:min(44*var(--cw),46*var(--ch),230px)}
.rg-vs-half.stand{--sub:.55;--big:min(29*var(--cw),44*var(--ch),180px)}.rg-vs-half.me{--big:min(44*var(--cw),56*var(--ch),260px)}
.rg-vs-half::before{content:"";position:absolute;z-index:-1;inset:0;background:linear-gradient(#0a0808b3,#7a1a1080 45%,#7a1a1000)}
.rg-vs-half.me::before{background:linear-gradient(#c98a1a00,#c98a1a40 45%,#0d1712cc)}
.rg-vs-name{position:relative;z-index:3;display:flex;flex:none;min-height:54px;align-items:center;gap:10px;padding:5px 14px;background:${rfStone('#7c2c24', 40, 10, '#0000')};box-shadow:0 2px 0 #e0ad45,0 5px 7px #0007}
.rg-vs-half.me .rg-vs-name{order:9;background:${rfStone('#28425f', 40, 30, '#0000')};box-shadow:0 -2px 0 #e0ad45,0 -5px 7px #0007}
.rg-vs-name>div{min-width:0;flex:1}
.rg-vs-name.two>div:first-child{flex:1 0 auto}
.rg-vs-name b{display:block;overflow:hidden;font-size:20px;font-weight:900;line-height:1.25;text-overflow:ellipsis;white-space:nowrap;${RF_CARVE}}
.rg-vs-name b.long{font-size:16px}
.rg-vs-name small{display:block;overflow:hidden;font-size:12px;font-weight:700;line-height:1.35;color:#ffe9b0;text-overflow:ellipsis;white-space:nowrap}
${RF_H} .rg-vs-name>.rg-vs-style{display:flex;flex:0 1 auto;max-width:74%;flex-direction:column;align-items:flex-end;gap:2px}${RF_H} .rg-vs-style>div{margin:0;padding:0;border:0;border-radius:0;background:none;box-shadow:none;justify-content:flex-end;gap:5px;font-size:11px;line-height:1.3;color:#ffe9b0;text-align:right}${RF_H} .rg-vs-style>div:last-child{font-size:13px;color:#fff}
${RF_H} .rg-vs-style small{padding:0 5px;border-radius:4px;font-size:10px;line-height:1.4;color:#ffe9b0;background:#0b1420a6}${RF_H} .rg-vs-style [data-card-foe-deck-chip-name]>[aria-hidden]{display:none}
.rg-vs-icon{position:relative;flex:none;width:76px;height:76px;margin:-34px 0 0;filter:drop-shadow(0 3px 4px #000a)}
.rg-vs-half.foe .rg-vs-icon{margin:0 0 -34px}
.rg-vs-stage{position:relative;display:flex;min-height:0;flex:1;align-items:flex-end;justify-content:center;padding:0 6px 56px}
.rg-vs-half.me .rg-vs-stage{align-items:center;padding:40px 6px 6px}
.rg-vs-stand{--f:min(15.4*var(--cw),15.2*var(--ch));--fx:calc(var(--f)*1.2);position:absolute;z-index:0;inset:0 0 -17px}
.rg-vs-stand>div{position:absolute;inset:0;overflow:hidden;clip-path:polygon(0 0,100% 0,100% calc(100% - 36px),0 100%);-webkit-mask:linear-gradient(90deg,#000 calc(var(--f)*2.4),#0000 calc(var(--f)*3.3));mask:linear-gradient(90deg,#000 calc(var(--f)*2.4),#0000 calc(var(--f)*3.3))}
.rg-vs-stand img{position:absolute;max-width:none}
.rg-vs-half.stand .rg-vs-mons{margin-left:auto}
.rg-vs-say{position:absolute;z-index:2;top:12px;right:10px;width:52%;padding:7px 11px;border:2px solid #e0ad45;border-radius:12px 12px 12px 3px;background:#0b1420;font-size:13px;font-weight:700;line-height:1.4}
.rg-vs-mons{position:relative;z-index:1;display:flex;align-items:flex-end;justify-content:center}
.rg-vs-mon{position:relative;display:flex;flex:none;flex-direction:column;align-items:center;width:calc(var(--big)*var(--sub));margin:0 0 19px;z-index:2}
.rg-vs-mon>:first-child::before{content:"";position:absolute;z-index:-1;top:calc(100% - 15px);left:7%;width:86%;height:18px;background:radial-gradient(closest-side,#000b,#0000)}.rg-vs-mon.big>:first-child::before{top:calc(100% - 12px)}
.rg-vs-mon.big{z-index:1;margin-bottom:0;width:var(--big)}
.rg-vs-mon>span:last-child{max-width:100%;padding:0 6px;border-radius:5px;background:#0b1420d9;font-size:11px;font-weight:900;line-height:17px;white-space:nowrap}
.rg-vs-mon.big>span:last-child{font-size:13px;line-height:20px}
.rg-vs-mon>span.long:last-child{max-width:none;padding:0 3px;font-size:10px;letter-spacing:-.04em}.rg-vs-mon.big>span.long:last-child{font-size:12px}.rg-vs-mon:last-child>span.long{position:relative;left:-14px}
.rg-vs-half.stand .rg-vs-stage{padding-right:2px}.rg-vs-half.stand .rg-vs-mon:first-child>span.long{position:relative;left:9px}
.rg-vs-cut{position:absolute;z-index:2;top:50%;left:-4%;width:108%;height:5px;margin-top:-2.5px;transform:rotate(-5deg);background:linear-gradient(#fff3c0,#e0ad45 45%,#8a5a18);box-shadow:0 0 0 1.5px #0a0d0c,0 4px 7px #000a}
.rg-vs-disc{position:absolute;z-index:4;top:50%;left:50%;width:96px;height:96px;margin:-48px 0 0 -48px}
.rg-vs-disc .face{position:absolute;inset:0;animation:rgVsTurn .36s ease-out both}
.rg-vs-disc .face>i{position:absolute;inset:0;border-radius:50%;background:linear-gradient(#1c100466,#1c100466),${RF_DISC} 50% 50%/102% no-repeat;box-shadow:0 0 0 3px #e0ad45,0 0 0 5px #0a0d0c,0 6px 10px 4px #000a}
${RF_H} .rg-vs-disc [data-card-vs-mark].rg-vs-mark{position:absolute;inset:0;display:grid;width:auto;height:auto;place-items:center;border-radius:0;background:none;box-shadow:none;font-size:36px;font-weight:900;font-style:normal;line-height:1;color:#ffe9b0;text-shadow:0 -1px 0 #000,0 3px 0 #0a0d0c,0 0 6px #000}
.rg-vs-go{flex:none;font-size:20px;color:#ffd96a;text-shadow:0 2px 2px #000}
/* 足もとの影・石の絵は、動く要素の内側の、動かない要素に描く(動く要素そのものや、その ::before に書くと、毎コマ計算し直す)。石の回転は VS の字が止まる時に一緒に止める(横の重さ・2026-12-23 実測) */
/* 動き終わっても重ねたままにする。1つずつ解いても、最後にまとめて解いても、その描き直しのほうが重い(絵のある層の数は今の本番と同じ15枚・2026-12-23 実測) */
/* 石(.face)は回りながら、字(VS)はそのまま、同じ大きさの動き(mhVsPop)で飛び出す。飛び出す箱の中で石だけを回すと、動きが二重になって描き直しが増える */
@keyframes rgVsTurn{0%{transform:scale(2.4) rotate(-300deg);opacity:0}60%{transform:scale(.9) rotate(-60deg);opacity:1}100%{transform:none;opacity:1}}
@media (prefers-reduced-motion:reduce){.rg-vs-disc .face{animation:none}}
@media(max-width:359px){${RF_H} .rg-vs-name>.rg-vs-style{max-width:none}${RF_H} .rg-vs-style>div{flex-wrap:nowrap;font-size:10px;letter-spacing:-.04em;white-space:nowrap}${RF_H} .rg-vs-style>div:last-child{font-size:12px}.rg-vs-name.two{gap:6px}.rg-vs-name{min-height:46px;padding:3px 10px}.rg-vs-name b{font-size:16px}.rg-vs-name small{font-size:11px}.rg-vs-icon{width:60px;height:60px}.rg-vs-say{top:8px;padding:4px 8px;font-size:12px}.rg-vs-disc{width:72px;height:72px;margin:-36px 0 0 -36px}${RF_H} .rg-vs-disc [data-card-vs-mark].rg-vs-mark{font-size:27px}.rg-vs-stage{padding-bottom:42px}.rg-vs-half.me .rg-vs-stage{padding-top:34px}.rg-vs-half.me{--big:min(44*var(--cw),50*var(--ch))}}
${rfLand('R .rg-vs{flex-direction:row-reverse}R .rg-vs-half.rg-vs-half{--big:min(38*var(--cw),50*var(--ch),190px)}R .rg-vs-half.rg-vs-half.stand{--big:min(28*var(--cw),44*var(--ch),170px)}R .rg-vs-name{order:9;min-height:50px;box-shadow:0 -2px 0 #e0ad45,0 -5px 7px #0007}R .rg-vs-half .rg-vs-icon.rg-vs-icon{width:60px;height:60px;margin:-18px 0 0}R .rg-vs-half.foe:not(.stand) .rg-vs-name{flex-direction:row-reverse;text-align:right}R .rg-vs-half .rg-vs-stage.rg-vs-stage{align-items:flex-end;padding:8px 6px 16px}R .rg-vs-half.foe .rg-vs-stage.rg-vs-stage{padding-left:40px}R .rg-vs-half.me .rg-vs-stage.rg-vs-stage{padding-right:40px}R .rg-vs-half.foe.stand .rg-vs-stage.rg-vs-stage{padding-left:14px}R .rg-vs-half.stand .rg-vs-mons{margin:0 auto 0 0}R .rg-vs-stand{--f:min(15*var(--cw),15*var(--ch));--fx:calc(100% - var(--f)*1.2);inset:0}R .rg-vs-stand>div{clip-path:none;-webkit-mask:linear-gradient(270deg,#000 calc(var(--f)*2.4),#0000 calc(var(--f)*3.3));mask:linear-gradient(270deg,#000 calc(var(--f)*2.4),#0000 calc(var(--f)*3.3))}R .rg-vs-say{right:auto;left:62px;top:14px;width:50%;border-radius:12px 12px 3px 12px}R .rg-vs-cut{top:-4%;left:50%;width:5px;height:108%;margin:0 0 0 -2.5px;transform:rotate(5deg);background:linear-gradient(90deg,#fff3c0,#e0ad45 45%,#8a5a18)}R .rg-vs-disc{top:29%}R .rg-vs-half::before{background:linear-gradient(90deg,#7a1a1026,#7a1a1099)}R .rg-vs-half.me::before{background:linear-gradient(90deg,#0d171299,#c98a1a26)}')}
${rgTiny('R .rg-vs-name>.rg-vs-style{max-width:none}R .rg-vs-style>div{flex-wrap:nowrap;font-size:10px;letter-spacing:-.05em;white-space:nowrap}R .rg-vs-style>div:last-child{gap:3px;font-size:11px}R .rg-vs-style>div:last-child>small{padding:0 3px}R .rg-vs-style>div:first-child>small{display:none}R .rg-vs-name{min-height:42px;padding:2px 10px}R .rg-vs-name b{font-size:16px}R .rg-vs-name b.long{font-size:13px}R .rg-vs-name small{font-size:11px}R .rg-vs-half .rg-vs-icon.rg-vs-icon{width:50px;height:50px;margin:-14px 0 0}R .rg-vs-disc{width:72px;height:72px;margin:-36px 0 0 -36px}R .rg-vs-disc [data-card-vs-mark].rg-vs-mark{font-size:27px}R .rg-vs-half.stand .rg-vs-mon:last-child>span.long{left:-24px}R .rg-vs-say{left:46px;top:8px;width:54%;padding:4px 8px;font-size:12px}')}
`; };

// ---- トップ: 卓と、いまのデッキの3体 ----
const refreshGMons = (db, deck) => [0, 1, 2].map((i) => (deck && deck.monsters[i] ? cardMonsterOf(db, deck.monsters[i]) : null));
const RefreshCardTable = ({ db, deck, assistant, showArt, showComment, onOpen }) => {
  const stand = assistant && showArt ? homeRefreshEntryStandSrc(assistant) : '';
  const size = CARD_BATTLE_DECK_SIZE;
  return <div className={`rg-table${stand ? '' : ' noart'}`} data-card-refresh-table>
    <ShrunkArt className="rg-scene" aria-hidden="true" src="images/home-refresh/scenes/card.webp" maxHeight={480}/>
    {stand && <div className="rg-foe" aria-hidden="true"><ShrunkArt data-card-refresh-assistant src={stand} maxHeight={600}/></div>}
    {assistant && showComment && <p data-rhythm-mode-assistant-line className="rg-say" style={{ ...JA_WRAP_STYLE, borderColor: assistant.accent }}>
      <b className="mr-1" style={{ color: assistant.accent }}>{assistant.name}</b>{jaWrap(assistant.text)}</p>}
    <button type="button" data-card-active-deck onClick={onOpen} className="rg-hand" aria-label={deck ? `いまのデッキ ${deck.name}。デッキ編成へ` : 'デッキ編成へ'}>
      <span className="rg-cards">{refreshGMons(db, deck).map((m, i) => <img key={i} src={m ? CARD_IMG(m.img) : CARD_BACK_IMG()} alt="" draggable={false}/>)}</span>
      {deck && <span className="rg-plate"><b>{deck.name}</b><span className={`rg-num${deck.cards.length === size ? '' : ' ng'}`}>{deck.cards.length}<small>/{size}枚</small></span></span>}
    </button>
  </div>;
};
// 入口のボタン。big・small は 84 のボタンの表(押した先・確かめ用の名前はそのまま)
const REFRESH_G_MEDALS = Object.freeze({ dex: 'smart', ranking: 'cup', record: 'day', options: 'sound' });
const RefreshCardMenu = ({ big, small, glowKey }) => {
  const [battle, decks, market, ranking] = big;
  const [dex, rules, record, options] = small;
  const main = <button type="button" {...battle.attr} {...(glowKey === battle.key ? { 'data-card-first-glow': '' } : {})} disabled={!!battle.disabled} onClick={battle.onClick} className="rg-battle">
    <i aria-hidden="true"><GameMark id="attack" size={26}/></i><span>{battle.label}</span><i aria-hidden="true"><GameMark id="attack" size={26}/></i></button>;
  return <>
    <div data-card-top-cards className="grid grid-cols-2 gap-3">
      <div className={`col-span-2${glowKey === battle.key ? ' mhcard-first-glow flex' : ''}`}>{main}</div>
      <button type="button" {...decks.attr} onClick={decks.onClick} className="rg-tile">{decks.label}<img src={CARD_BACK_IMG('s')} alt="" draggable={false}/><img src={CARD_BACK_IMG('s')} alt="" draggable={false}/></button>
      <button type="button" {...market.attr} onClick={market.onClick} className="rg-tile">{market.label}<img src="images/card-battle/packs/p1-thumb.webp" alt="" draggable={false}/><img src="images/card-battle/packs/p8-thumb.webp" alt="" draggable={false}/></button>
    </div>
    <div data-card-top-shortcuts className="grid grid-cols-5 gap-1">
      {[dex, ranking, record, rules, options].map((b) => <button key={b.key} type="button" {...b.attr} onClick={b.onClick} className="rg-medal">
        <i aria-hidden="true">{REFRESH_G_MEDALS[b.key] ? <GameMark id={REFRESH_G_MEDALS[b.key]} size={26}/> : '？'}</i>{b.label}</button>)}
    </div>
  </>;
};

// ---- デッキの棚: 上(横は左)に選んだデッキ、下(横は右)に全部のデッキ ----
const RefreshCardDeckList = ({ db, collection, decks, onBack, onEdit, onPut, onRemove, onActive }) => {
  const [sel, setSel] = useState(decks.active);
  const [confirmDel, setConfirmDel] = useState(null);
  const col = collection || {}; const size = CARD_BATTLE_DECK_SIZE;
  const full = decks.decks.length >= CARD_DECK_MAX;
  const d = decks.decks.find((x) => x.id === sel) || decks.decks.find((x) => x.id === decks.active) || decks.decks[0] || null;
  const newDeck = () => { Audio_.fgSe.tap(); onEdit({ id: cardNewDeckId(decks.decks, Date.now()), name: `デッキ${decks.decks.length + 1}`, monsters: [], cards: [] }); };
  const on = !!d && d.id === decks.active; const ready = !!d && cardDeckReady(db, d, col); const dead = d ? cardDeckDeadCount(db, d) : 0;
  const edit = d && (() => { Audio_.fgSe.tap(); onEdit(d); });
  return (
    <div data-mh-screen data-card-deck-list className={SCREEN_SHELL_CLASS}>
      <ScreenHead title="デッキ編成" accent="text-amber-200" onBack={onBack}/>
      {d && <section className="rg-deck" data-card-deck-stage={d.id}>
        <div className="rg-deck-name"><b>{d.name}</b><span className={`rg-num${d.cards.length === size ? '' : ' ng'}`}>{d.cards.length}<small>/{size}枚</small></span></div>
        <div className="rg-slots">{refreshGMons(db, d).map((m, i) => (m ? <img key={i} src={CARD_IMG(m.img)} alt={m.name} draggable={false}/> : <i key={i}/>))}</div>
        <p className={`rg-deck-note${ready && !dead ? '' : ' ng'}`}>{on && <span data-card-deck-using={d.id} className="rg-using mr-1.5">使用中</span>}{ready ? '対戦に使えます' : 'まだ対戦に使えません'}{dead > 0 && <span data-card-deck-dead={d.id}>{`・使えないカード ${dead}枚`}</span>}</p>
        <div className="rg-deck-acts">
          {on ? <PlateButton data-card-deck-open={d.id} style={{ gridColumn: 'span 2' }} onClick={edit}>組む</PlateButton> : <>
            <PlateButton data-card-deck-use={d.id} disabled={!ready} onClick={() => { Audio_.fgSe.tap(); onActive(d.id); }}>使う</PlateButton>
            <PlateButton thin data-card-deck-open={d.id} onClick={edit}>組む</PlateButton></>}
          <PlateButton thin data-card-deck-copy={d.id} disabled={full} onClick={() => { Audio_.fgSe.tap(); onPut({ ...d, id: cardNewDeckId(decks.decks, Date.now()), name: `${d.name}のコピー`.slice(0, 20), monsters: d.monsters.slice(), cards: d.cards.slice() }); }}>コピー</PlateButton>
          <PlateButton thin data-card-deck-del={d.id} disabled={decks.decks.length <= 1} onClick={() => setConfirmDel(d)}>消す</PlateButton>
        </div>
      </section>}
      <div className={SCREEN_LIST_CLASS}>
        <div className="rg-shelf-hd"><span data-card-deck-count={decks.decks.length}>デッキ <b>{decks.decks.length}</b> / {CARD_DECK_MAX}</span>
          <PlateButton thin data-card-deck-new disabled={full} onClick={newDeck}>{full ? 'いっぱいです' : '＋ 新しく作る'}</PlateButton></div>
        <div className="rg-shelf">
          {decks.decks.map((x) => {
            const ok = cardDeckReady(db, x, col);
            return <button key={x.id} type="button" data-card-deck-row={x.id} aria-pressed={!!d && x.id === d.id} onClick={() => { Audio_.fgSe.tap(); setSel(x.id); }} className="rg-stand">
              {x.id === decks.active && <span className="rg-using">使用中</span>}
              <span className="rg-rack">{refreshGMons(db, x).map((m, i) => (m ? <img key={i} src={CARD_IMG(m.img)} alt="" draggable={false}/> : <i key={i}/>))}</span>
              <span className="rg-ledge"><b>{x.name}</b><small className={ok ? '' : 'ng'}>{x.cards.length}/{size}枚{ok ? '' : '・まだ使えません'}</small></span>
            </button>;
          })}
        </div>
      </div>
      {confirmDel && <ConfirmSheet title={`「${confirmDel.name}」を消しますか？`} message="デッキだけを消します(カードは消えません)" confirmLabel="消す" danger onCancel={() => setConfirmDel(null)} onConfirm={() => { const id = confirmDel.id; setConfirmDel(null); onRemove(id); }}/>}
    </div>
  );
};

// ---- 対戦を選ぶ: フリー対戦を卓の絵で大きく、ほかは実物の札 ----
//   doors … { key, attr, label, sub, onClick, disabled, tag }。faces … もう会っている助手の顔(会っていない助手は渡さない)
const RefreshCardMode = ({ db, deck, faces, doors, onBack, guide }) => {
  const art = {
    multi: <span className="art vs" aria-hidden="true">{[0, 1].map((i) => <ShrunkArt key={i} src={CARD_BACK_IMG()} maxHeight={200}/>)}</span>,
    tactics: <span className="art" aria-hidden="true">{refreshGMons(db, deck).map((m, i) => <ShrunkArt key={i} src={m ? CARD_IMG(m.img) : CARD_BACK_IMG()} maxHeight={200}/>)}</span>,
  };
  return <div data-mh-screen data-card-top="mode" className={SCREEN_SHELL_CLASS}>
    <ScreenHead title="対戦" accent="text-amber-200" onBack={onBack}/>
    {guide}
    <div className="mh-scroll-pane min-h-0 flex-1 overflow-y-auto"><div className="rg-mode" style={{ '--n': Math.max(1, doors.length - 1) }}>
      {doors.map((d) => (d.key === 'assistant'
        ? <button key={d.key} type="button" {...d.attr} onClick={d.onClick} className="rg-door free"><span className="view" aria-hidden="true"><ShrunkArt src="images/home-refresh/scenes/card.webp" maxHeight={330}/></span>
          <span className="faces" aria-hidden="true">{faces.map((x) => <ShrunkArt key={x.id} src={assistantFaceImage(x, 'normal')} maxHeight={130}/>)}</span>
          <span className="name"><b>{d.label}</b><small>{d.sub}</small></span></button>
        : <button key={d.key} type="button" {...d.attr} disabled={!!d.disabled} onClick={d.onClick} className="rg-door side">
          <span className="name"><b>{d.label}</b><small>{d.tag || d.sub}</small></span>
          {art[d.key] || <span className="art" aria-hidden="true"><i><GameMark id={d.key === 'cup' ? 'friend' : 'cup'} size={34}/></i></span>}</button>))}
    </div></div>
  </div>;
};
// 使うデッキを選ぶ画面の1組(棚に立てる)。rows … cardDeckPickChoices の行
const RefreshCardPickShelf = ({ db, rows, sel, usable, onPick, attrs = null }) => <div className="rg-shelf">
  {rows.map((c) => { const ok = usable(c); return <button key={c.id} type="button" {...(attrs ? attrs(c) : { 'data-card-deck-pick-row': c.id, 'data-card-deck-pick-on': c.id === sel ? '1' : undefined })} aria-pressed={c.id === sel} disabled={!ok} onClick={() => onPick(c.id)} className="rg-stand">
    <span className="rg-rack">{refreshGMons(db, c).map((m, i) => (m ? <img key={i} src={CARD_IMG(m.img)} alt="" draggable={false}/> : <i key={i}/>))}</span>
    <span className="rg-ledge">{c.kind === 'rent' && <span data-card-deck-pick-rent className="rg-owner">{`借りたデッキ(${c.owner || 'ブリーダー'}さんの)`}</span>}<b>{c.name}</b>
      {ok ? <small>{`${c.count}/${CARD_BATTLE_DECK_SIZE}枚`}</small> : <small data-card-deck-pick-why={c.id} className="why">{c.why.flatMap((w) => String(w).split(/(?=[(（])/)).map((t, i) => <span key={i} className="inline-block">{t}</span>)}</small>}</span>
  </button>; })}
</div>;
// 画面いっぱいの演出を、送る箱の外(画面の根)へ出す。横の画面では、送る箱のぼかし(mask)が中の fixed まで切るため
// ==== 対戦の音(2026-12-22 社長「この音で入れる」)。新しい見た目の時だけ。場面と名前の表: docs/progress/se-renewal-2026-12-22/README.md ====
const REFRESH_CARD_SE_FIRST = ['vs', 'vs-s', 'win', 'lose', 'deal'];
const REFRESH_CARD_SE = ['draw', 'pick', 'play', 'foe', 'hit1', 'hit2', 'hit3', 'finish', 'sw1', 'sw2', 'sw3', 'cutin', 'guard', 'dodge', 'reflect', 'zero', 'heal', 'guts', 'cant', 'down', 'turn', 'foeturn', 'defturn'];
// 先に読む。VS では初めと終わりの音、対戦に入ったら残りと、2人のデッキにある技の属性の分だけ(効果音の控えは16MBまでなので、使わない属性は読まない)
const refreshCardSeLoad = (db = null, st = null) => {
  if (!homeRefreshOn()) return;
  if (!st) { SeKit.load(REFRESH_CARD_SE_FIRST.map((n) => `cb-${n}`)); return; }
  const kinds = new Set(); st.players.forEach((p) => new Set([...(p.hand || []), ...(p.deck || [])]).forEach((no) => { const k = cardOf(db, no) ? cardMotionKindOf(db, no, null) : null; if (k) kinds.add(k); }));
  const elements = [...new Set([...kinds].map(refreshCardSeElement).filter(Boolean))];
  SeKit.load([...REFRESH_CARD_SE.map((n) => `cb-${n}`), ...elements.flatMap((e) => ['c', 'h', 'b'].map((k) => `bt2-${k}-${e}`))]);
};
// name … 新しい音 / old … 今の見た目の時に鳴らす、今までの音
const refreshCardSe = (name, { old = null, ...opts } = {}) => { if (homeRefreshOn()) { if (name) SeKit.play(`cb-${name}`, { scope: 'card', now: true, ...opts }); } else if (old) old(); };
const refreshCardSeStop = (scope = 'card') => { if (homeRefreshOn()) SeKit.stop(scope); };
// 攻撃の動きが始まってから、絵が当たる瞬間まで(ms)。当たりの音・数字・受ける動きをここにそろえる(今の見た目は、動きの長さの半分のまま)
const refreshCardLead = (kind) => { const half = Math.round(cardMotionMs(kind) * 0.5); if (!homeRefreshOn()) return half; const sp = skillFxSpecOf(kind); return sp && Number.isFinite(sp.hit) ? Math.round(sp.hit) : half; };
// 技の種類 → 属性(振りかぶりの代わりに溜めの音・当たりに重ねる音 audio/se-bt2-*.mp3 を選ぶ)。ここに無い種類は属性なし
const REFRESH_CARD_SE_KIND = Object.freeze({
  fire: ['cardFire', 'cardBreath', 'cardAreaFire'], ice: ['cardIce', 'cardAreaIce'], bolt: ['cardThunder'], water: ['cardWater'], dark: ['cardDark'],
  holy: ['cardLight', 'cardBeam', 'cardAreaStar', 'cardSpeRing'], magic: ['cardOrb', 'cardSong', 'cardKiss', 'cardSpeSong', 'cardSpeEye'], plant: ['cardLeaf', 'cardGas'],
  slash: ['cardSword', 'cardBlade', 'cardClaw', 'cardDrill', 'cardTail', 'cardSpin', 'cardAreaWind'],
});
// モンヒロの技の動き・キュービの技は、名前でなく動きの色で引く
const REFRESH_CARD_SE_COLOR = Object.freeze({ fire: 'fire', ice: 'ice', thunder: 'bolt', blue: 'water', dark: 'dark', holy: 'holy', cosmic: 'magic', plant: 'plant' });
const refreshCardSeElement = (kind) => {
  const head = String(kind || '').split('@')[0];
  const byName = Object.keys(REFRESH_CARD_SE_KIND).find((e) => REFRESH_CARD_SE_KIND[e].includes(head)); if (byName) return byName;
  if (/^card(?!Kyubi|Orihime)/.test(head)) return '';
  const sp = head ? skillFxSpecOf(head) : null; if (!sp) return '';
  const color = Object.keys(SKM_COLOR).find((c) => SKM_COLOR[c][0] === sp.c1 && SKM_COLOR[c][1] === sp.c2);
  return REFRESH_CARD_SE_COLOR[color] || '';
};
// now … 先読み(Tone の既定は100ms)をせず、指示の時刻にそのまま鳴らす。付けないと、絵より100ms遅れて耳に届く
// 1つの攻撃の音: ①大技・とどめはカットイン ②属性があれば溜め・無ければ振りかぶり ③当たり ④属性の重ね。
//   hits … この手の当たりと回復 / no・kind … 攻めた技のカードと動きの種類(動きを流さない手は null・空)/ at … 絵が当たる時刻(動きの始まりから)/ last … 相手の最後の1体を倒した / cut … カットインが出た
const refreshCardHitSe = (db, hits, { no = null, kind = '', at = 0, last = false, cut = false } = {}) => {
  const se = (name, t, db0 = 0) => SeKit.play(name, { scope: 'card', now: true, max: 6, at: Math.max(0, t), db: db0 });
  const names = new Map(); const put = (n, t) => { if (!names.has(n)) names.set(n, t); };
  const tiers = [];
  hits.forEach((h) => {
    if (h.heal) { put('heal', at); return; }
    if (h.reflect) { put('reflect', at + 260); return; }
    if (h.evaded && !h.dmg) { put('dodge', at); return; }
    if (h.guarded && !last) { put('guard', at); return; }
    if (!(h.dmg > 0)) { put('zero', at); return; }
    const c = no && !h.self ? cardOf(db, no) : null;
    tiers.push(c ? CARD_MOTION_TIER_OF(c) : h.dmg >= 6 ? 'L' : h.dmg >= 3 ? 'M' : 'S');
  });
  const tier = last ? 'F' : tiers.includes('L') ? 'L' : tiers.includes('M') ? 'M' : tiers.length ? 'S' : '';
  const element = refreshCardSeElement(kind);
  if (cut || last) se('cb-cutin', at > 0 ? -20 : 0, -5);
  if (kind && at > 0) { // 動きを流す手だけ
    if (element) se(`bt2-c-${element}`, at - 460, -1);
    else if (at < 330) se('cb-sw1', at - 165); else if (at < 700) se('cb-sw2', at - 345); else se('cb-sw3', at - 735);
  }
  if (tier) {
    if (tier === 'F') se('cb-finish', at, -1); else if (tier === 'L') se('cb-hit3', at, -1); else se(tier === 'M' ? 'cb-hit2' : 'cb-hit1', at);
    if (element) se(`bt2-${tier === 'S' ? 'h' : 'b'}-${element}`, at - 15, { S: -5, M: -4, L: -7, F: -4 }[tier]);
    else if (tier === 'L' && /^cardBite/.test(kind)) se('bt2-b-strike', at - 15, -7);
  }
  names.forEach((t, n) => se(`cb-${n}`, t));
};
const refreshGPortal = (node) => { const to = homeRefreshOn() ? rotationAwarePortalTarget() : null; return to ? ReactDOM.createPortal(node, to) : node; };
// 対戦中と対戦前の部屋の景色。元の絵 scenes/card.webp(1024×683)から見える所だけを切り出しておいた小さい画像(縦 300×500・横 560×329)を敷く。
//   縦は、部屋と卓のふちが相手側・緑の布が自分側に来る切り方。画面の中で canvas に切り出すのは止めた(置いてある間ずっと毎コマ描き直しが走り、切り出す時も重い。2026-12-23 実測)
const RefreshCardBoardScene = ({ wide }) => <div className={`rg-scene-bd${wide ? ' wide' : ''}`} aria-hidden="true"/>;
// カードランクのお祝いの「セットできる枚数」の札(97 の cardRankFxGains から)。何ランクも一度に上がった時は、最後の枚数だけを1枚ずつ
const RefreshCardFan = ({ n }) => { const c = Math.max(1, Math.min(5, n)); return <span className="rg-fan">{Array.from({ length: c }, (_, i) => <img key={i} className="rg-fan-c" src={CARD_BACK_IMG()} alt="" draggable={false} style={{ '--r': `${(i - (c - 1) / 2) * (c > 3 ? 13 : 17)}deg` }}/>)}</span>; };
const refreshCardFrameGains = (frames) => [['base', '基本カード'], ['breeder', 'ブリーダー'], ['mon', 'モンスターごと']].flatMap(([key, name]) => { const n = Math.max(0, ...frames.map((f) => f[key] || 0)); return n ? [{ pic: <RefreshCardFan n={n}/>, tag: 'セットできる数', text: `${name} ${n}枚まで`, note: '戦術カード' }] : []; });
// 対戦前の「VS」(83 の CardVsIntro から)。3体の並びは盤・トップと同じ順で、まんなかの1体を大きく。動きの始まる時刻(mh-vs-*)は今までと同じ
const RefreshCardVsMons = ({ db, monsters, side, start, step }) => (
  <div className="rg-vs-mons">{(monsters || []).slice(0, 3).map((no, i, all) => {
    const m = cardMonsterOf(db, no); if (!m) return null;
    const art = cardMonArtOk(m); const big = i === (all.length > 1 ? 1 : 0);
    return <div key={`${no}-${i}`} data-card-vs-mon={no} className={`${side === 'foe' ? 'mh-vs-mon-foe' : 'mh-vs-mon-me'} rg-vs-mon${big ? ' big' : ''}`} style={{ animationDelay: `${start + i * step}ms` }}>
      {art ? <CardVsArt src={art} alt={m.name} aspect={1} spread={1.1} kira={cardKiraOf(db, no)} onImgError={cardArtOnError(art, CARD_IMG(m.img))}/>
        : <div className="relative flex w-full justify-center"><img src={CARD_IMG(m.img)} alt={m.name} draggable={false} className="rounded-md object-cover" style={{ width: '70%', aspectRatio: '63 / 88' }}/></div>}
      <span data-card-vs-mon-name className={String(m.name).length > 5 ? 'long' : undefined}>{m.name}</span>
    </div>;
  })}</div>
);
// 相手の助手の立ち絵。助手ライフの「顔の点の表」で、8人とも顔を同じ大きさ・同じ場所(縦は左の端・横は右の端)に置く。3体が顔にかからない。
//   --f … 顔の大きさの元(m=1 の人の「目から顎」)/ --fx … 顔の横の真ん中。顔だけの絵(ドラ)は少し小さくして、下の端に置く
const RefreshCardVsStand = ({ src, alt }) => {
  const f = cardArtFaceBySrc(src), b = cardVsBoxOf(src);
  if (!f || !b) return <CardAssistantArt src={src} alt={alt} style={{ width: '50%', height: '100%' }}/>;
  const [x0, y0, x1, y1, a] = b, h = assistantLifeStandVisH(f, f.head ? 0.65 : 1) / (y1 - y0), w = h * a, n = (v) => `var(--f) * ${v.toFixed(3)}`;
  const top = f.head ? `calc(100% - 26px - ${n(y1 * h)})` : `max(6px + ${n(Math.min(0.75, f.above || 0.2) * ASSISTANT_LIFE_STAND_FACE_LEN - (y0 + f.top * (y1 - y0)) * h)}, 100% - ${n(y1 * h)})`; // 丈の短い絵は、体の下が浮かないように下げる
  return <img src={src} alt={alt} draggable={false} style={{ width: `calc(${n(w)})`, height: `calc(${n(h)})`, left: `calc(var(--fx) - ${n((x0 + (Number.isFinite(f.cx) ? f.cx : 0.5) * (x1 - x0)) * w)})`, top }}/>;
};
const refreshCardVsSize = () => { const t = rotationAwarePortalTarget(), turned = !!t && t !== document.body; return turned ? { w: window.innerHeight, h: window.innerWidth } : { w: window.innerWidth, h: window.innerHeight }; };
const RefreshCardVs = ({ db, intro, who, short, step, meIcon, onTap }) => {
  useRefreshCardTint();
  const foe = intro.foe || {}, me = intro.me || {};
  // 画面の半分(縦は上下・横は左右)の大きさ。--cw・--ch はその 1%。🔄で回している時は、縦と横を入れ替えて見る
  const [size, setSize] = React.useState(() => refreshCardVsSize());
  React.useEffect(() => { const f = () => setSize(refreshCardVsSize()); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  const wide = size.w > size.h;
  const long = (t) => (String(t || '').length > 11 ? 'long' : undefined);
  return <div data-mh-screen data-card-vs={intro.mode} role="button" tabIndex={0} aria-label="対戦開始(タップで始める)" onClick={onTap} className="rg-vs" style={{ '--cw': `${size.w / (wide ? 200 : 100)}px`, '--ch': `${size.h / (wide ? 100 : 200)}px` }}>
    <style>{CARD_VS_CSS}</style>
    <RefreshCardBoardScene wide={wide}/>
    <div data-card-vs-side="foe" className={`rg-vs-half foe${who ? ' stand' : ''}`}>
      <div className={`rg-vs-name mh-vs-fade${foe.styleName ? ' two' : ''}`}>
        {!who && <span className="rg-vs-icon" data-card-vs-foe-icon data-card-vs-raid-boss={foe.raidBoss ? '' : undefined}>
          {foe.raidBoss ? <CardRaidBossFace className="h-full w-full overflow-hidden rounded-full"/> : <CardPvpAvatar icon={foe.icon} frame={foe.frame} className="h-full w-full"/>}</span>}
        <div><b className={long(foe.name)}>{foe.name || 'あいて'}</b>{foe.deckName && !foe.styleName && <small data-card-vs-deck-name>{foe.deckName}</small>}</div>
        {foe.styleName && <div className="rg-vs-style" data-card-vs-style><CardFoeTeamName text={foe.deckName}/><CardFoeDeckChip name={foe.styleName} styleId={foe.styleId} kind="vs"/></div>}
      </div>
      <div className="rg-vs-stage">
        {who && <div className="rg-vs-stand mh-vs-foe" data-card-vs-foe-art><div><RefreshCardVsStand src={assistantFullImage(who, (foe.line && foe.line.e) || 'happy')} alt={who.name}/></div></div>}
        {foe.line && foe.line.t && <p data-card-vs-line className="rg-vs-say mh-vs-fade" style={{ ...JA_WRAP_STYLE, animationDelay: '250ms' }}>{cardRuleLine(foe.line.t)}</p>}
        <RefreshCardVsMons db={db} monsters={foe.monsters} side="foe" start={short ? 200 : 500} step={step}/>
      </div>
    </div>
    <i className="rg-vs-cut" aria-hidden="true"/>
    <div className="rg-vs-disc" aria-hidden="true"><span className="face" style={{ animationDelay: short ? '400ms' : '1000ms' }}><i/></span><span data-card-vs-mark className="rg-vs-mark mh-vs-pop" style={{ animationDelay: short ? '400ms' : '1000ms' }}>VS</span></div>
    <div data-card-vs-side="me" className="rg-vs-half me">
      <div className="rg-vs-stage"><RefreshCardVsMons db={db} monsters={me.monsters} side="me" start={short ? 500 : 1100} step={step}/></div>
      <div className="rg-vs-name mh-vs-fade" style={{ animationDelay: short ? '600ms' : '1200ms' }}>
        {meIcon && <span data-card-vs-me-icon aria-hidden="true" className="rg-vs-icon">{meIcon}</span>}
        <div><b className={long(me.name)}>{me.name || 'あなた'}</b>{me.deckName && <small data-card-vs-deck-name>{me.deckName}</small>}</div>
        <span className="rg-vs-go" aria-hidden="true">▶</span>
      </div>
    </div>
  </div>;
};
// 使えない理由の字。小さい手札(縦320)は、1行4字までで言葉の切れ目に折り、隣の札と重ねない
const refreshGWhy = (text, small) => {
  const t = String(text || ''); if (!small) return jaWrap(t);
  const guts = /^ガッツ不足\(あと(\d+)\)$/.exec(t);
  const lines = guts ? ['ガッツ', `あと${guts[1]}`] : t === '守りに使う' ? ['守り用'] : /専用$/.test(t) && t.length > 4 ? [t.slice(0, -2), '専用'] : null;
  return lines ? lines.map((x, i) => <span key={i} className="block whitespace-nowrap">{x}</span>) : jaWrap(t);
};
// ビートPの印。新しい見た目では、どの画面も同じ「音符の玉」(2026-12-23 窓口)。emoji … 今の見た目の印
const refreshCardBeat = (emoji, size = '1.1em') => (homeRefreshOn() ? <GameMark id="beat" size={size} className="inline-block align-[-.18em]"/> : emoji);
// 一覧が空のときの印(ScreenEmpty の emoji へ渡す)。今の見た目では絵文字のまま
const refreshGEmpty = (id, emoji) => (homeRefreshOn() ? <span className="rg-empty"><GameMark id={id} size={44}/></span> : emoji);
