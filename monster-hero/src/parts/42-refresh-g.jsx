// 全画面の一新 G組: MFバトルカードのトップ・デッキの棚・デッキを組む画面(2026-12-22)。素材の部品は 42-refresh-stone.jsx。
// ・主役はいつもカードの絵。トップは「卓の向こうに助手・手前にいまのデッキの3体」、デッキは「選んだ1つを大きく・残りは石の棚に立てる」
// ・カードの絵には何も重ねない(名前・枚数・ボタンは絵の外の石に置く)。絵は images/card-battle のまま
// ・ここの部品は印 homeRefreshOn() が入のときだけ使う。押した先・保存は 84・87 のまま
const rgRoot = () => `${RF_H} :is([data-card-top],[data-card-deck-list],[data-card-deck-edit])`; // 藍色にするカードの画面の根(RF_H は後ろのファイルにあるので、使う時に作る)
const RG_POLISH = 'linear-gradient(#0b1420,#142235)';
const RG_IRON = 'linear-gradient(#a3b4c8,#46586e) border-box';
// いちばん小さい横(568×320)だけの決まり。端末を横にした時と、縦横ボタンで回した時(元の縦の幅が320)の両方へ
const rgTiny = (css) => `@media(orientation:landscape) and (max-height:350px){${css.replace(/\bR /g, `${RF_H} `)}}\n@media(orientation:portrait) and (max-width:350px){${css.replace(/\bR /g, `${RF_H} [data-mh-view-rotation="true"] `)}}`;
const refreshGCss = () => { const RG = rgRoot(); return `
/* ==== 石の色: カードの画面は全部、藍色(2026-12-22 社長。売り場 = 87-card-pack-stone.jsx と同じ色)。金の縁・石の模様はほかの画面と同じ ==== */
${RG}{--mh-bg:#1a2c42;--mh-surface:#2c4663;--mh-surface-low:#142235;--mh-border:#3a516b;--mh-muted:#c8d6e6;--rf-line:#4d6784;--rf-cell:#142235;--rf-panel:#2c4663;--rf-deep:#0b1420;--rf-sub:#c8d6e6}
${RG}.mh-screen-shell.mh-screen-shell{background:radial-gradient(120% 46% at 50% 0,#4b77a28c,#0000 70%),linear-gradient(#0b1522a6,#070d17d9),var(--rf-st,none) 0 0/240px,#1a2c42}
${RG}.mh-screen-shell.mh-screen-shell>.mh-screen-head{background:${rfStone('#28425f', 40, 10, '#0000')}}
/* 共通の決まりが緑へ読み替える色(42-refresh-skin の rfSwaps)を、編集の画面では藍色へ */
${RG} [data-card-deck-chips]>button:not(.bg-amber-300){background-color:#141f30!important}
${RG} [data-card-deck-pick]{background-color:#0000!important}
${RG} .mhg-plate.thin:enabled{background:${rfStone('#41607f', 150, 40)}!important}
${RG} .mhg-plate.thin:enabled:nth-child(even){background-position:0 0,40px 170px,0 0,0 0!important}
${RG} .mh-msheet.rf .mh-msheet-box{background:linear-gradient(#142235e0,#0f1a2ae0) padding-box,var(--rf-st,none) 0 0/240px padding-box,linear-gradient(#2c4663,#2c4663) padding-box,${RF_GOLD}}
${RG} .mh-msheet.rf .mh-msheet-hd{background:${rfStone('#28425f', 60, 0, '#0000')}}${RG} .mh-msheet.rf .mh-msheet-ft{background:#0f1a2a;border-top-color:#3a516b}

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
.rg-battle>i{display:flex;width:44px;height:44px;align-items:center;justify-content:center;border-radius:50%;background:url("images/disc-icons/stone-base.png") 50% 50%/116% no-repeat;box-shadow:inset 0 0 0 22px #1c100494,0 0 0 2px #6b430f,0 1px 0 2px #fff6}
.rg-battle>i:last-child{transform:scaleX(-1)}
.rg-battle:disabled{opacity:.5}
.rg-battle:enabled:active{transform:translateY(4px);box-shadow:inset 0 2px 5px #0007,0 0 0 1.5px #0a0d0c,0 1px 0 1.5px #6b430f}
.rg-tile{position:relative;isolation:isolate;display:flex;min-width:0;min-height:64px;align-items:center;overflow:hidden;padding:0 0 0 12px;border:2px solid transparent;border-radius:12px;background:${rfStone('#41607f', 150, 40)};color:#fff6dc;font-size:16px;font-weight:900;text-align:left;${RF_CARVE};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #3b2a12}
.rg-tile+.rg-tile{background-position:0 0,40px 170px,0 0,0 0}
.rg-tile>img{position:absolute;z-index:-1;right:27px;top:10px;width:42px;height:auto;border-radius:3px;box-shadow:0 0 0 1px #0a0d0c,0 2px 4px #000a;transform:rotate(-7deg)}
.rg-tile>img:last-child{right:5px;transform:rotate(8deg)}
.rg-tile:enabled:active{transform:translateY(3px);box-shadow:inset 0 2px 5px #0008,0 0 0 1.5px #0a0d0c}
.rg-medal{display:flex;min-width:0;min-height:66px;flex-direction:column;align-items:center;gap:3px;color:#fff3d6;font-size:11px;font-weight:900;line-height:1.2;white-space:nowrap;text-shadow:0 1px 2px #000}
.rg-medal>i{display:flex;width:48px;height:48px;align-items:center;justify-content:center;border-radius:50%;background:url("images/disc-icons/stone-base.png") 50% 50%/116% no-repeat;box-shadow:inset 0 0 0 24px #0b142066,0 0 0 2px #e0ad45,0 0 0 3.5px #0a0d0c,0 5px 0 2px #3b2a12;font-style:normal;font-size:24px;color:#ffd96a}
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
.rg-deck-acts{display:grid;grid-template-columns:1.7fr 1fr 1fr 1fr;gap:6px;margin-top:5px}
.rg-deck-acts>.mhg-plate.mhg-plate{min-width:0;min-height:46px;margin:1px 1px 5px;padding:0 2px;font-size:14px;white-space:nowrap}
.rg-deck-acts>.mhg-plate:first-child{font-size:16px}
.rg-shelf-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;font-size:13px;font-weight:900;color:#e9dfc4}
.rg-shelf-hd b{color:#ffd96a;font-size:20px}
.rg-shelf{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 0;padding:2px 2px 14px}
/* 1つのデッキ = 棚板に立つ3枚と、棚板に彫った名前 */
.rg-stand{position:relative;display:flex;min-width:0;flex-direction:column;align-items:center;color:#fff3d6;text-align:center}
.rg-rack{--w:min(58px,14vw);display:flex;width:100%;height:calc(var(--w)*1.4 + 12px);align-items:flex-end;justify-content:center;gap:2px;background:radial-gradient(60% 80% at 50% 60%,#ffe2a338,#0000),linear-gradient(#050a12,#142235)}
.rg-rack>*{display:block;width:var(--w);height:calc(var(--w)*1.4);border-radius:4px}
.rg-rack>img{box-shadow:0 1px 4px #000}
.rg-ledge{display:flex;width:100%;min-height:44px;flex-direction:column;justify-content:center;padding:3px 6px 4px;background:linear-gradient(#ffffff73,#fff0 3px,#0000 70%,#0007),var(--rf-st,none) 0 0/240px,#3b5672;box-shadow:0 5px 6px #000b}
.rg-stand:nth-child(even)>.rg-ledge{background-position:0 0,110px 60px,0 0}
.rg-ledge>b{overflow:hidden;width:100%;font-size:13px;font-weight:900;line-height:1.35;text-overflow:ellipsis;white-space:nowrap;${RF_CARVE}}
.rg-ledge>small{font-size:11px;font-weight:800;line-height:1.3;color:#d3e2f2;text-shadow:0 1px 2px #000}.rg-ledge>small.ng{color:#ffc27a}
.rg-stand[aria-pressed="true"]>.rg-ledge{background:linear-gradient(#fff8,#fff0 3px,#0000 70%,#0005),var(--rf-st,none) 0 0/240px,#6d97bd;box-shadow:inset 0 0 0 2.5px #ffd257,0 5px 6px #000b}
.rg-stand[aria-pressed="true"]>.rg-rack{background:radial-gradient(70% 95% at 50% 60%,#ffd97a8c,#0000),linear-gradient(#0b1420,#1f3854)}
.rg-stand[aria-pressed="true"]>.rg-rack>img{transform:translateY(-4px)}
.rg-stand:active>.rg-rack>img{transform:translateY(-6px)}
.rg-using{display:inline-block;flex:none;padding:2px 8px;border-radius:6px;background:#b23a2a;color:#fff;font-size:11px;font-weight:900;line-height:1.4;box-shadow:inset 0 0 0 1.5px #ffd9c8,0 1px 2px #000a}
.rg-stand>.rg-using{position:absolute;z-index:1;left:50%;top:-9px;transform:translateX(-50%)}
@media(max-width:359px){.rg-deck{padding:6px 4px 4px;margin-bottom:6px}.rg-slots{padding:4px 4px 6px;margin-top:3px}.rg-deck-note{margin-top:5px}.rg-deck-acts{gap:4px}}
${rfLand(`R [data-card-deck-list]>.rg-deck{align-self:start;padding:6px 4px 4px}R .rg-slots{padding:4px 4px 6px;margin-top:3px}R .rg-rack{--w:58px}R .rg-deck-acts{gap:4px;margin-top:3px}R .rg-deck-note{margin-top:5px}`)}
${rgTiny(`R .rg-foe{display:none}R .rg-table .rg-say{left:10px}R .rg-tile{padding-left:9px;font-size:13px}R .rg-tile>img:not(:last-child){display:none}R .rg-tile>img:last-child{width:34px}R .rg-medal{font-size:10px}R .rg-rack{--w:44px}R .rg-deck-name>b{font-size:15px}R .rg-deck-acts{grid-template-columns:1fr 1fr 1.35fr 1fr;gap:3px}R .rg-deck-name,R .rg-deck-acts{padding:0 2px}R .rg-deck-acts>.mhg-plate.mhg-plate{font-size:12px!important}R .rg-ledge>small{font-size:10px}R [data-card-deck-edit] [data-card-deck-bar="closed"]>span:first-child{display:none}`)}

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
${RF_H} [data-card-deck-pick]{margin:0 -3px;padding:3px 3px 7px;border-radius:7px;background:none;box-shadow:none;content-visibility:auto;contain-intrinsic-size:auto 184px}
${RF_H} [data-card-deck-pick]>div:last-child{position:relative;height:36px;margin-top:3px;border-radius:8px;background:#1c2d44;box-shadow:inset 0 0 0 1.5px #4d6784,0 3px 0 #0a0d0c}
${RF_H} [data-card-deck-pick]>div:last-child>button{position:absolute;z-index:1;top:-5px;bottom:-7px;padding-bottom:2px;width:50%;height:auto;align-items:center;border-radius:0;background:none;color:#fff3d6;font-size:20px;text-shadow:0 -1px 1px #000}
${RF_H} [data-card-deck-minus]{left:0;justify-content:flex-start!important;padding-left:7px}${RF_H} [data-card-deck-plus]{right:0;justify-content:flex-end!important;padding-right:7px;color:#ffd96a!important}
${RF_H} [data-card-deck-pick]>div:last-child>button:disabled{color:#66788d!important;text-shadow:none}
${RF_H} [data-card-deck-in]{flex:1;font-size:16px}${RF_H} [data-card-deck-in]>span{font-size:11px;color:#b4c4d6}
${RF_H} [data-card-deck-pick].ring-2>div:last-child{border:2px solid transparent;background:${rfStone('#5d86ab', 30, 0)};box-shadow:0 0 0 1px #0a0d0c,0 3px 0 1px #5a3d12}
${RF_H} [data-card-deck-pick].ring-2 [data-card-deck-in]{color:#ffe27a;text-shadow:0 1px 2px #000,0 0 3px #000}
${RF_H} [data-card-deck-pick].ring-2 [data-card-deck-in]>span{color:#fff}
${RF_H} [data-card-deck-pick].ring-2>[data-card-deck-tile]{border-radius:6px;box-shadow:0 0 0 2.5px #ffd257}
${RF_H} [data-card-deck-info]{position:relative;width:22px;height:22px;border-color:#e0ad45}${RF_H} [data-card-deck-info]::after{content:"";position:absolute;inset:-6px -4px}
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
