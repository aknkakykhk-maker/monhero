// 全画面の一新(2026-12-22)の共通の見た目。印 homeRefreshOn()(21-home-refresh-nav.jsx)が入の端末だけ、<head> へ1枚の決まりを足す。
// 画面ごとに色を書き直さず、共通部品(ScreenHead・ScreenTabs・ModalSheet・PlateButton・ChipButton・TapCard・PlaceHero・PlaceTile)の
// 名前と渡し方はそのままで、見た目だけをここで替える。色と寸法の元: docs/progress/home-refresh-2026-12-22/UI-BASE.md・7-parts.webp。
// ・光る影・ぼかし・常に動く飾りは使わない(重さは今の本番以下)
// ・効く範囲(RF_AREA)は、共通の画面の根(.mh-screen-shell)と共通の窓だけ。モンサク(.msx)・助手ライフ(.alu)・演奏中・対戦中には色替えをかけない
// ・距離・カードの種類・難易度・レア度など、意味のある色は替えない
// ・ビートクエストは別の見た目で作っている最中なので外す
const RF_SHELL = '.mh-screen-shell:not([data-rhythm-hub],[data-rhythm-hub-wait],[data-beat-quest-tavern-recovery])';
const RF_AREA = `html[data-mh-refresh] :is(${RF_SHELL},.mh-msheet.rf,.mh-mframe.rf,.mh-ontop.rf,.mh-title-dialog,[data-mh-help])`;
const RF_BATTLE = 'html[data-mh-refresh] :is(.mhbs-screen,[data-home-refresh-battle-entry])'; // モンヒロバトルの入口〜難易度は、同じ3段を焦げ茶で
// 横の低い画面の決まりを、「端末を横にした」ときと「縦横ボタンで回した」とき([data-mh-view-rotation])の両方へ出す。css の選び方は R で書き始める
const rfLand = (css, max = 600) => `@media(orientation:landscape) and (max-height:${max}px){${css.replace(/\bR /g, 'html[data-mh-refresh] ')}}\n${css.replace(/\bR /g, 'html[data-mh-refresh] [data-mh-view-rotation="true"] ')}`;
// よく使う紺・灰の指定を、濃い緑の3段(地・札・升)へ読み替える。[替える先, クラスの一覧]
const rfPick = (names) => `:is(${names.split(' ').map((n) => `.${n.replace(/\//g, '\\/')}`).join(',')})`;
const rfSwaps = () => [
  ['background-color:#0c1b16', 'bg-slate-950 bg-slate-950/95 bg-slate-950/90 bg-slate-950/85 bg-slate-950/80 bg-slate-950/70 bg-slate-950/60', 'background-color:#1a1211'],
  ['background-color:#1b352d', 'bg-slate-900 bg-slate-900/95 bg-slate-900/85 bg-slate-900/80 bg-slate-900/70 bg-slate-900/60', 'background-color:#3a2624'],
  ['background-color:#254539', 'bg-slate-800 bg-slate-800/90 bg-slate-800/80 bg-slate-800/70 bg-slate-800/60 bg-slate-700 bg-slate-700/80', 'background-color:#4a312d'],
  ['background-color:#132a23', 'bg-black/30 bg-black/40 bg-black/25 bg-white/5', 'background-color:#1a1211'],
  ['border-color:#3f5c4d', 'border-white/5 border-white/10 border-white/15 border-white/20 border-slate-800 border-slate-700 border-slate-700/60 border-slate-600 border-slate-600/60', 'border-color:#6b4a3f'],
  ['color:#fff3d6', 'text-slate-100 text-slate-200'],
  ['color:#dcd9bd', 'text-slate-300', 'color:#e6d3ba'],
  ['color:#b9c3a9', 'text-slate-400 text-slate-500', 'color:#c9b39b'],
].map(([to, names, brown]) => `${RF_AREA} ${rfPick(names)}{${to}}${brown ? `\n${RF_BATTLE} ${rfPick(names)}{${brown}}` : ''}`).join('\n');

const refreshSkinCss = () => `
html[data-mh-refresh]{--rf-ink:#fff3d6;--rf-sub:#cdbf9b;--rf-deep:#10251f;--rf-panel:#1b352d;--rf-cell:#132a23;--rf-gold:#e3c27a;--rf-num:#ffd96a;--rf-line:#3f5c4d;--rf-edge:#0a1612;
 --mh-bg:#0d1f1a;--mh-surface:#1b352d;--mh-surface-low:#132a23;--mh-border:#3f5c4d;--mh-text:#fff3d6;--mh-muted:#cdbf9b;--mh-gold:#f6c654;--mh-gold-light:#ffdc80;--mh-on-gold:#2d1c05;--mh-panel-radius:12px;--mh-bubble-bg:#132a23}
${rfSwaps()}
/* ---- 上の帯: 画面の幅いっぱいの1枚。下に金の線。戻るは枠なし ---- */
html[data-mh-refresh] ${RF_SHELL}>.mh-screen-head{min-height:52px;margin:-16px calc(-1*max(1rem,var(--mh-sa-right,0px))) 10px calc(-1*max(1rem,var(--mh-sa-left,0px)));padding:3px max(12px,var(--mh-sa-right,0px)) 3px max(6px,var(--mh-sa-left,0px));background:var(--rf-deep);border-bottom:2px solid var(--rf-gold)}
html[data-mh-refresh] .mh-screen-head h2{color:var(--rf-ink);font-size:20px;letter-spacing:.02em}
html[data-mh-refresh] .mh-screen-head>.mh-button.mh-button{margin:0;min-height:44px;padding:0 10px 0 4px;background:none;border:0;border-right:1px solid var(--rf-line);border-radius:0;box-shadow:none;color:var(--rf-sub)}
html[data-mh-refresh] .mh-screen-footer{border-color:var(--rf-line)}
/* ---- 縦に送る一覧は、横へは動かさない(r1223-154。札の角の飾りが数px出るだけで、指で左右にずれた)。
   「横画面」で回している間は外す(横を隠すと、回した箱が指で縦にも送れなくなる。index.html の data-mh-view-rotation の所) ---- */
html[data-mh-refresh] .mh-scroll.overflow-y-auto:not([class*="overflow-x-"]):not([data-mh-view-rotation="true"] *){overflow-x:hidden}
/* ---- 印 ---- */
.mh-mark{flex:none;display:inline-block;overflow:visible;vertical-align:-.2em;fill:currentColor;stroke:#0a1612;stroke-width:1.5;stroke-linejoin:round;stroke-linecap:round;paint-order:stroke}
.mh-mark .d{fill:none;stroke:#0a1612;stroke-width:1.5}.mh-mark .w{stroke-width:2.6}.mh-mark .k{fill:#0a1612;stroke:none}.mh-mark .s{fill:none;stroke:currentColor;stroke-width:2.2}.mh-mark .dash{stroke-dasharray:1.5 2.6}
/* 横の低い画面は左の列だけの帯になるので、右の端も閉じて1枚の看板にする */
${rfLand(`R ${RF_SHELL}:has(>.mh-scroll)>.mh-screen-head{margin-right:0;border-right:2px solid var(--rf-gold);border-bottom-right-radius:12px}`, 600)}
/* ---- タブ: 選んだ札だけ金の板 ---- */
html[data-mh-refresh] .mh-tab.mh-tab{min-height:44px;border:0;border-radius:10px;font-size:13px;white-space:nowrap}
html[data-mh-refresh] .mh-tab[aria-selected="false"]{background:#1b352d;color:var(--rf-sub);box-shadow:inset 0 0 0 1.5px var(--rf-line),0 0 0 1.5px var(--rf-edge)}
html[data-mh-refresh] .mh-tab[aria-selected="true"]{background:linear-gradient(#ffdc80 0 34%,#f6c654 34%)!important;color:#2d1c05!important;box-shadow:inset 0 0 0 1.5px #fff5cf,0 0 0 1.5px var(--rf-edge)}
/* ---- 札と升 ---- */
html[data-mh-refresh] .mh-panel.mh-panel{border-color:var(--rf-line);box-shadow:0 0 0 1.5px var(--rf-edge)}
/* ---- ボタン3段 ---- */
html[data-mh-refresh] .mhg-plate:not(:is(.msx,.mhdg,.mhgx) *){--pl-face:#ffdc80;--pl-face2:#f6c654;--pl-edge:#fff5cf;--pl-under:#8a5a14;--pl-ink:#2d1c05;min-height:52px;margin:2px 2px 8px;border:0;font-size:17px;background:linear-gradient(var(--pl-face) 0 34%,var(--pl-face2) 34%);box-shadow:inset 0 0 0 1.5px var(--pl-edge),0 0 0 2px #0a1612,0 5px 0 0 var(--pl-under),0 5px 0 2px #0a1612}
html[data-mh-refresh] .mhg-plate:not(:is(.msx,.mhdg,.mhgx) *)::before{left:5px;right:5px;top:5px;bottom:5px;height:auto;border-radius:8px;background:none;border:1px solid var(--pl-ink);opacity:.24}
html[data-mh-refresh] .mhg-plate:not(:is(.msx,.mhdg,.mhgx) *):enabled:active,html[data-mh-refresh] .mhg-plate.is-down:not(:is(.msx,.mhdg,.mhgx) *){transform:translateY(4px);box-shadow:inset 0 0 0 1.5px var(--pl-edge),0 0 0 2px #0a1612,0 1px 0 0 var(--pl-under),0 1px 0 2px #0a1612}
html[data-mh-refresh] .mhg-plate.orange:not(:is(.msx,.mhdg,.mhgx) *){--pl-face:#ffb067;--pl-face2:#fb9647;--pl-edge:#ffe7cd;--pl-under:#8c3c0c;--pl-ink:#331302}
html[data-mh-refresh] .mhg-plate.pink:not(:is(.msx,.mhdg,.mhgx) *){--pl-face:#ffa9cb;--pl-face2:#f688b5;--pl-edge:#ffe6f0;--pl-under:#8c2454;--pl-ink:#360a1f}
html[data-mh-refresh] .mhg-plate.danger:not(:is(.msx,.mhdg,.mhgx) *){--pl-face:#d9503d;--pl-face2:#c53a28;--pl-edge:#ff9f90;--pl-under:#771a0f;--pl-ink:#fff}
html[data-mh-refresh] .mhg-plate:not(:is(.msx,.mhdg,.mhgx) *):disabled{--pl-face:#5b6a61;--pl-face2:#4d5b53;--pl-edge:#75857b;--pl-under:#2b362f;--pl-ink:#d0dad2}
html[data-mh-refresh] .mhg-plate.wide:not(:is(.msx,.mhdg,.mhgx) *){width:calc(100% - 4px)}
html[data-mh-refresh] :is(.mhg-plate.thin,.mh-msheet.rf .mh-msheet-btn):not(:is(.msx,.mhdg,.mhgx) *){--pl-ink:#fff3d6;min-height:44px;margin:1.5px 1.5px 5px;border:0;border-radius:10px;font-size:14px;color:#fff3d6;background:linear-gradient(#2c5145 0 50%,#254539 50%);box-shadow:inset 0 0 0 1.5px #e3c27a,0 0 0 1.5px #0a1612,0 3px 0 1.5px #0a1612}
html[data-mh-refresh] .mhg-plate.thin:not(:is(.msx,.mhdg,.mhgx) *)::before{content:none}
html[data-mh-refresh] :is(.mhg-plate.thin,.mh-msheet.rf .mh-msheet-btn):enabled:active{transform:translateY(3px);box-shadow:inset 0 0 0 1.5px #e3c27a,0 0 0 1.5px #0a1612}
html[data-mh-refresh] .mhg-plate.thin:not(:is(.msx,.mhdg,.mhgx) *):disabled{color:#a9b8ad;background:#22362e;box-shadow:inset 0 0 0 1.5px #55685d,0 0 0 1.5px #0a1612,0 3px 0 1.5px #0a1612}
html[data-mh-refresh] .mh-msheet.rf .mh-msheet-btn.go{color:#2d1c05;background:linear-gradient(#ffdc80 0 34%,#f6c654 34%);box-shadow:inset 0 0 0 1.5px #fff5cf,0 0 0 1.5px #0a1612,0 4px 0 1.5px #8a5a14}
html[data-mh-refresh] .mh-msheet.rf .mh-msheet-btn.danger{color:#fff;background:linear-gradient(#d9503d 0 34%,#c53a28 34%);box-shadow:inset 0 0 0 1.5px #ff9f90,0 0 0 1.5px #0a1612,0 4px 0 1.5px #771a0f}
html[data-mh-refresh] .mh-button.mh-button-primary{border:0;background:linear-gradient(#ffdc80 0 34%,#f6c654 34%);box-shadow:inset 0 0 0 1.5px #fff5cf,0 0 0 1.5px #0a1612,0 3px 0 1.5px #8a5a14}
html[data-mh-refresh] .mhg-chip:not(:is(.msx,.mhdg,.mhgx) *){border:0;color:#fff3d6;background:#254539;box-shadow:inset 0 0 0 1px #7f9a7b,0 2px 0 1px #0a1612}
html[data-mh-refresh] .mhg-chip:not(:is(.msx,.mhdg,.mhgx) *):enabled:active{box-shadow:inset 0 0 0 1px #7f9a7b,0 0 0 1px #0a1612}
html[data-mh-refresh] .mhg-tag:not(:is(.msx,.mhdg,.mhgx) *){border-color:#7f9a7b;background:#1b352d;color:#fff3d6;box-shadow:0 3px 0 #0a1612}
html[data-mh-refresh] .mhg-tag-text:not(:is(.msx,.mhdg,.mhgx) *)>small{color:#cdbf9b}
html[data-mh-refresh] .mhg-seg:not(:is(.msx,.mhdg,.mhgx) *)>button{border-color:#3f5c4d;background:#1b352d;color:#cdbf9b}
html[data-mh-refresh] .mhg-seg:not(:is(.msx,.mhdg,.mhgx) *)>button[aria-pressed="true"]{border-color:#ffd96a;background:#0c1b16;color:#ffd96a}
/* ---- 窓 ---- */
html[data-mh-refresh] :is(.mh-msheet.rf .mh-msheet-box,.mh-mframe.rf>div){border-color:#e3c27a;border-radius:16px;background:#132a23;color:#fff3d6;box-shadow:0 0 0 2px #0a1612}
html[data-mh-refresh] .mh-msheet.rf{background:#050d0ad9}
html[data-mh-refresh] .mh-msheet.rf .mh-msheet-hd{background:#10251f;border-bottom:1.5px solid #e3c27a}
html[data-mh-refresh] .mh-msheet.rf .mh-msheet-ft{background:#10251f;border-color:#3f5c4d}
/* ---- 場所の絵と入口の板(木の額縁) ---- */
html[data-mh-refresh] .mhp-hero-plate{min-height:30px;border:0;border-radius:8px;background:#10251f;color:#fff3d6;box-shadow:inset 0 0 0 1.5px #e3c27a,0 0 0 1.5px #0a1612}
html[data-mh-refresh] .mhp-hero.band>.mhp-hero-plate{left:5px;right:5px;bottom:5px;border-radius:0 0 8px 8px}
@media(orientation:portrait) and (max-height:640px),(orientation:landscape) and (max-height:600px){html[data-mh-refresh] .mhp-hero.band>.mhp-hero-plate{border-radius:8px}}
html[data-mh-refresh] .mhp-hero-plate b{color:#ffd96a;font-size:16px}
html[data-mh-refresh] .mhp-hero-plate .is-short{color:#ff8372}
html[data-mh-refresh] .mhp-hero.band{border:0;border-radius:12px;padding:5px;box-sizing:border-box;background:linear-gradient(#9c7649,#6b4a2b);box-shadow:inset 0 0 0 1.5px #d8b078,0 0 0 1.5px #0a1612}
html[data-mh-refresh] .mhp-hero.band>img:not(.mhp-hero-mon){border-radius:8px}
@media(orientation:portrait) and (max-height:640px){html[data-mh-refresh] .mhp-hero.band{padding:0;background:none;box-shadow:none}}
${rfLand(`R [data-mh-screen]>.mhp-hero.band:has(.mhp-hero-plate){padding:0;background:none;box-shadow:none}`, 600)}
html[data-mh-refresh] :is(.mhp-tile,.mhp-card){--pt-face:#33463a;--pt-edge:#d8b078;--pt-under:#4a2f17;--pt-ink:#fff3d6;--pt-sub:#d9cba4;--pt-pic:#10251f}
html[data-mh-refresh] :is(.mhp-tile,.mhp-card){border:4px solid #7f5d38;box-shadow:inset 0 0 0 1.5px #d8b078,0 0 0 1.5px #0a1612,0 4px 0 1.5px #4a2f17;text-shadow:none}
html[data-mh-refresh] :is(.mhp-tile,.mhp-card) *{text-shadow:none}
html[data-mh-refresh] :is(.mhp-tile,.mhp-card):enabled:active{box-shadow:inset 0 0 0 1.5px #d8b078,0 0 0 1.5px #0a1612,0 1px 0 1.5px #4a2f17}
/* ---- 品物の札(マーケット) ---- */
html[data-mh-refresh] :is(.mh-market-card-face,.mh-mb-card){border:0;border-radius:12px;background:#1b352d;box-shadow:inset 0 0 0 1.5px #3f5c4d,0 0 0 1.5px #0a1612}
html[data-mh-refresh] :is([data-market-card],[data-market-row-card]){border-radius:12px}
html[data-mh-refresh] :is([data-market-card],[data-market-row-card]).mh-market-card-face :is(img,span){--tw-ring-color:#e3c27a}
html[data-mh-refresh] .mh-market-buybtn.mh-market-buybtn{border:0;border-radius:9px;color:#ffd96a;font-size:14px;background:linear-gradient(#2c5145 0 50%,#254539 50%);box-shadow:inset 0 0 0 1.5px #e3c27a,0 0 0 1.5px #0a1612,0 3px 0 1.5px #0a1612}
html[data-mh-refresh] .mh-market-buybtn.mh-market-buybtn:enabled:active{filter:none;transform:translateY(3px);box-shadow:inset 0 0 0 1.5px #e3c27a,0 0 0 1.5px #0a1612}
html[data-mh-refresh] :is([data-market-card],[data-market-row-card]) .text-indigo-300{border-color:#7f9a7b;background:#254539;color:#fff3d6}
/* 320幅の横長の札は、名前の右に値段(1画面に出る数が増える) */
@media(max-width:359px){html[data-mh-refresh] [data-market-row-card]>div{flex-direction:row;align-items:center;justify-content:space-between}}
/* 横の低い画面の入口は、右の列の高さいっぱいに板を広げる */
${rfLand(`R [data-market-top-list]{display:flex;flex-direction:column;height:100%;min-height:200px}R [data-market-top]{flex:1 1 auto!important}R [data-market-top-list]>*{flex:1 1 0;align-items:stretch}`, 600)}
/* ---- モンスターの札(M/B管理): 名前は札の頭の帯、総合力が主役の数字 ---- */
html[data-mh-refresh] .mh-mb-card{padding:8px 6px 10px;box-shadow:inset 0 0 0 1.5px #7f9a7b,0 0 0 1.5px #0a1612,0 4px 0 1.5px #0a1612}
html[data-mh-refresh] .mh-mb-card:enabled:active{transform:translateY(3px);box-shadow:inset 0 0 0 1.5px #7f9a7b,0 0 0 1.5px #0a1612}
html[data-mh-refresh] .mh-mb-card.is-tap::after{background:linear-gradient(135deg,transparent 0 50%,#e3c27a 50%)}
html[data-mh-refresh] .mh-mb-card:is([aria-pressed="true"],.is-on){padding:8px 6px 10px;background:#2b4433;box-shadow:inset 0 0 0 2px #ffd96a,0 0 0 1.5px #0a1612,0 4px 0 1.5px #0a1612}
html[data-mh-refresh] .mh-mb-card .mh-monster-card-name{border-color:transparent;background:#0c1b16;color:#fff3d6}
html[data-mh-refresh] .mh-mb-card :is(.text-amber-200,.font-mono){color:#ffd96a}
html[data-mh-refresh] .mh-mb-card .font-mono{font-size:16px;font-family:inherit}
html[data-mh-refresh] .mh-mb-card .text-pink-300{color:#ffb3d1}
`;
// 難易度を選ぶ画面(BATTLE_DIFFICULTY_SELECT)。難易度1つ = 木の額縁の看板1枚: 闘技場の絵 → 難易度の色の名前の板 → 記録 → 報酬 → 挑戦する。
// 難易度の色(.mhbt-d-*)は名前の板にだけ使う(意味のある色なので値は替えない)。いつも光が流れる飾りと背景の光の帯は止める
const refreshBattlePickCss = () => `
html[data-mh-refresh] .mhbs-screen{background:#211719;--mh-bubble-bg:#1a1211}
html[data-mh-refresh] .mhbs-screen>.mhms-fx{display:none}
html[data-mh-refresh] .mhbs-screen.mhbs-screen>header{background:#2f1d1c;border-bottom:2px solid #e3c27a}
html[data-mh-refresh] .mhbs-screen>header>button{color:#cdbf9b}
html[data-mh-refresh] .mhbs-screen .mhbs-tabs{padding:0;gap:8px;border:0;background:none;box-shadow:none}
html[data-mh-refresh] .mhbs-screen .mhbs-tab{min-height:44px;border-radius:10px;font-size:13px;background:#3a2624;color:#d9c3a9;box-shadow:inset 0 0 0 1.5px #6b4a3f,0 0 0 1.5px #120b0b}
html[data-mh-refresh] .mhbs-screen .mhbs-tab.on{color:#2d1c05;background:linear-gradient(#ffdc80 0 34%,#f6c654 34%);box-shadow:inset 0 0 0 1.5px #fff5cf,0 0 0 1.5px #120b0b}
html[data-mh-refresh] [data-extreme-tab-locked]{font-size:11px;color:#d9c3a9}
html[data-mh-refresh] .mhbs-dot.on{background:#ffd96a}
html[data-mh-refresh] :is([data-difficulty-carousel],[data-mode-carousel]){align-items:stretch}
/* モンヒロバトルの入口の下半分: 木の額縁 + 遊びごとの濃い単色 + ふち取りの題字(ホームの看板「バトル」と同じ作り) */
html[data-mh-refresh] .mhp-tile.ember{--pt-face:#5a1f16;--pt-ink:#ffc08a;--pt-sub:#f3d2b4;--rf-stroke:#2c0a05}
html[data-mh-refresh] .mhp-tile.sky{--pt-face:#173a55;--pt-ink:#a9d8ff;--pt-sub:#cfe0ea;--rf-stroke:#071724}
html[data-mh-refresh] .mhp-tile.leaf{--pt-face:#1d4a34;--pt-ink:#c3ea86;--pt-sub:#d5e3c4;--rf-stroke:#08190f}
html[data-mh-refresh] .mhbs-sys-tile [data-battle-system-title]{padding:1px 3px 2px;margin-left:-3px;font-size:18px;letter-spacing:.02em;-webkit-text-stroke:4px var(--rf-stroke);paint-order:stroke fill}
html[data-mh-refresh] .mhbs-sys-tile.is-main [data-battle-system-title]{font-size:24px}
html[data-mh-refresh] :is([data-home-refresh-battle-entry],.mhbs-screen){--mh-bubble-bg:#1a1211}
html[data-mh-refresh] [data-home-refresh-battle-entry] .mhms-bubble::before{content:none}
html[data-mh-refresh] .mhbs-screen .mhbs-tabs.grid-cols-4{gap:5px}html[data-mh-refresh] .mhbs-screen .mhbs-tabs.grid-cols-4 .mhbs-tab{font-size:11px;word-break:keep-all;letter-spacing:-.03em}
html[data-mh-refresh] [data-home-refresh-battle-entry][data-home-refresh-battle-entry]>header{backdrop-filter:none;background:#2f1d1c;border-bottom:2px solid #e3c27a}
html[data-mh-refresh] [data-home-refresh-battle-entry] [data-rhythm-mode-assistant-line]{background:#1a1211}
html[data-mh-refresh] [data-home-refresh-battle-entry] [data-rhythm-mode-assistant-toggles]>button{border:0;border-radius:10px;background:#254539;color:#fff3d6;box-shadow:inset 0 0 0 1px #7f9a7b,0 2px 0 1px #120b0b}
html[data-mh-refresh] [data-home-refresh-battle-entry] .mhbr-battle-guide-art{border:0;box-shadow:inset 0 0 0 1.5px #d8b078,0 0 0 4px #7f5d38,0 0 0 5.5px #120b0b;margin:5px;width:calc(100% - 10px)}
html[data-mh-refresh] .mhbs-screen .mhbs-arrow{width:44px;height:44px;border:0;border-radius:10px;color:#fff3d6;background:#254539;box-shadow:inset 0 0 0 1.5px #e3c27a,0 0 0 1.5px #0a1612,0 3px 0 1.5px #0a1612}
html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-tile.mhbt-tile{height:auto;margin:2px 0 6px;padding:0 12px 10px;clip-path:none;border:5px solid #7f5d38;border-radius:14px;color:#fff3d6;background:#2a1f1c!important;box-shadow:inset 0 0 0 1.5px #d8b078,0 0 0 1.5px #120b0b,0 4px 0 1.5px #4a2f17!important}
html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-tile::after,html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-tile::before{content:none}
.mhr-pick-art{display:block;flex:1 0 clamp(110px,19vh,168px);height:0;min-height:0;width:calc(100% + 24px);max-width:none;margin:0 -12px;object-fit:cover;object-position:50% 60%;border-radius:8px 8px 0 0}
html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-name{margin:0 -12px;padding:7px 12px 8px;font-style:normal;text-align:center;background:var(--d-bg,var(--acc,#5a1512));border-block:1.5px solid #d8b078;text-shadow:none}
html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-sub{min-height:0;text-align:center;text-wrap:balance;color:#d9c3a9}
html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-feats li{justify-content:center;color:#e6d3ba;border-color:#4b3630}
html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-score{margin-top:10px;text-align:center}
html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-score b{font-style:normal;font-size:28px;color:#ffd96a}
html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-score small{font-size:10px;letter-spacing:-.02em;white-space:nowrap;color:#d9c3a9}
html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-cells>div{display:flex;align-items:baseline;justify-content:center;gap:6px;padding:6px 0;border-radius:8px;font-size:11px;color:#d9c3a9;background:#1a1211;box-shadow:inset 0 0 0 1px #4b3630}
html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-cells b{font-size:16px;color:#fff3d6}
html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-note{font-size:11px;color:#d9c3a9;justify-content:center}
html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-reward{border-radius:8px;background:#1a1211;box-shadow:inset 0 0 0 1px #4b3630}
html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-reward :is(span,b,div){font-size:11px}
html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-reward>span{color:#d9c3a9}
html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-pb{min-height:44px;border-radius:10px;color:#fff3d6;background:linear-gradient(#2c5145 0 50%,#254539 50%);box-shadow:inset 0 0 0 1.5px #e3c27a,0 0 0 1.5px #120b0b,0 3px 0 1.5px #120b0b;margin-bottom:4px}
html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-pb:enabled:active{transform:translateY(3px);box-shadow:inset 0 0 0 1.5px #e3c27a,0 0 0 1.5px #120b0b}
/* 字が大きく出る端末(2026-12-27): 2つの小ボタンは、字が入らない時だけ上下に並ぶ。モードの3行は、1行に入らない時だけ折る */
@media(min-width:360px){html[data-mh-refresh] .mhbs-screen .mhbt-pair{flex-wrap:wrap}html[data-mh-refresh] .mhbs-screen .mhbt-pair>.mhbt-pb{flex:1 1 calc(50% - 4px);min-width:max-content}}
html[data-mh-refresh] .mhbs-screen .mhbt-feats{width:max-content;min-width:100%;max-width:100%;grid-template-columns:minmax(0,1fr)}html[data-mh-refresh] .mhbs-screen .mhbt-feat{text-align:center;overflow:visible;white-space:normal;word-break:keep-all;text-wrap:balance}html[data-mh-refresh] .mhbs-screen .mhbt-feats.is-long{max-width:calc(100% + 12px)}@media(orientation:landscape){html[data-mh-refresh] .mhbs-screen .mhbt-feats{max-width:calc(100% + 12px)}html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-cells.mhbt-cells{min-width:max-content}html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-cells>div{gap:0}html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-cells>div::after{content:"";order:1;flex:0 1 6px}html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-cells>div>b{order:2}}@media(orientation:portrait){html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-cells>div{flex-wrap:wrap;gap:0 6px}html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-name{padding-inline:0}}
html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-go{min-height:52px;padding-inline:1px;text-overflow:clip;margin:0 1px 6px;border-radius:12px;clip-path:none;font-style:normal;font-size:17px;color:#2d1c05;background:linear-gradient(#ffdc80 0 34%,#f6c654 34%)!important;box-shadow:inset 0 0 0 1.5px #fff5cf,0 0 0 2px #120b0b,0 5px 0 0 #8a5a14,0 5px 0 2px #120b0b;opacity:1}
html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-go:enabled:active{transform:translateY(4px);box-shadow:inset 0 0 0 1.5px #fff5cf,0 0 0 2px #120b0b,0 1px 0 0 #8a5a14,0 1px 0 2px #120b0b}
html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-go:disabled{color:#d8cbc2;background:linear-gradient(#5f504b 0 34%,#51433f 34%)!important;box-shadow:inset 0 0 0 1.5px #7d6a62,0 0 0 2px #120b0b;font-size:12px;white-space:normal;word-break:keep-all;text-wrap:balance}
html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-go:disabled::after{content:none}
html[data-mh-refresh] .mhbs-screen .mhbs-arrow:disabled{visibility:hidden}
[data-difficulty-select]:has([data-quick-reward-policy]) .mhr-pick-art{flex-basis:60px}
html[data-mh-refresh] .mhbs-screen [data-quick-reward-policy]{margin:0 0 6px;padding:0;border:0;background:none}
html[data-mh-refresh] [data-quick-reward-policy] legend{font-size:11px;color:#d9c3a9}
html[data-mh-refresh] [data-quick-reward-policy] button{border:0;border-radius:10px;color:#d9c3a9;background:#3a2624;box-shadow:inset 0 0 0 1.5px #6b4a3f}
html[data-mh-refresh] [data-quick-reward-policy] button[aria-pressed="true"]{color:#ffd96a;background:#1a1211;box-shadow:inset 0 0 0 2px #ffd96a}
html[data-mh-refresh] [data-quick-reward-policy] :is(p,small){font-size:10px;color:#d9c3a9}
html[data-mh-refresh] [data-quick-reward-policy] :is(p,button){word-break:keep-all;text-wrap:balance}
@media(orientation:portrait) and (max-height:640px){html[data-mh-refresh] [data-home-refresh-battle-entry] .mhbr-battle-guide-art{height:96px}html[data-mh-refresh] [data-home-refresh-battle-entry] .mhbs-sys-tile.is-main{min-height:58px}html[data-mh-refresh] [data-home-refresh-battle-entry] .mhbr-battle-menu{padding:4px 10px}html[data-mh-refresh] [data-home-refresh-battle-entry] .mhbs-sys-tile.is-main [data-battle-system-title]{font-size:21px}}
${rfLand(`R [data-home-refresh-battle-entry] .mhbs-sys-tile.is-main{min-height:60px}R [data-home-refresh-battle-entry] .mhbs-sys-tile.is-sub{min-height:48px}R [data-home-refresh-battle-entry] .mhbr-battle-menu{padding-top:6px}`)}
/* 横は札を左右2列に。端末を横にした時は今の指定どおり、縦横ボタンで回した時も同じ形にする(前は1列で、挑戦のボタンが下へ隠れていた) */
${rfLand(`R .mhbs-screen>.max-w-md{max-width:42rem}R .mhbs-screen :is([data-difficulty-card],[data-battle-mode]).mhbt-tile{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:16px;align-content:start}
R .mhbs-screen :is([data-difficulty-card],[data-battle-mode]).mhbt-tile>*{grid-column:1}R .mhbs-screen :is([data-difficulty-card],[data-battle-mode]).mhbt-tile>:is(.mhbt-reward,.mhbt-feats,div:last-child){grid-column:2}
R .mhbs-screen [data-battle-mode].mhbt-tile>.mhbt-feats{grid-row:1/span 3;margin-top:4px}R .mhbs-screen [data-battle-mode].mhbt-tile>div:last-child{grid-row:4/span 2;padding-top:4px}
R [data-quick-reward-policy] p,R [data-difficulty-assistant]{display:none}R [data-difficulty-top-row]:has([data-quick-reward-policy]){display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:8px;align-items:end}`, 520)}
/* 小さい縦(320×568): 絵を外し、2つの小ボタンを1列に並べて「この難易度で挑戦」まで見せる */
@media(orientation:portrait) and (max-height:700px){html[data-mh-refresh] [data-difficulty-carousel]{align-items:flex-start}.mhr-pick-art{display:none}html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-name{border-top:0;padding:4px 12px 5px;font-size:20px}
html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-score{margin-top:6px}html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-score b{font-size:24px}html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-cells{margin-top:5px}html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-cells>div{padding:3px 0}
html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-tile>div:last-child{padding-top:6px}html[data-mh-refresh] .mhbs-screen div:has(>.mhbt-pb){flex-direction:row}html[data-mh-refresh] .mhbs-screen:not([data-extreme-difficulties]) .mhbt-tile.mhbt-tile{padding-bottom:4px}}
/* 横の低い画面: 左 = 名前と記録 / 右 = 報酬とボタン。報酬は1段目、ボタンは2段目から下 */
${rfLand(`R [data-difficulty-carousel]{align-items:flex-start}R .mhr-pick-art{display:none}R .mhbs-screen:not([data-extreme-difficulties]) .mhbt-tile.mhbt-tile{padding:6px 12px 2px}
R .mhbs-screen:not([data-extreme-difficulties]) .mhbt-name{align-self:start;margin-top:-6px;margin-right:0;padding:5px 12px 6px;border-top:0;border-right:1.5px solid #d8b078;border-radius:8px 0 8px 0}
R [data-difficulty-card].mhbt-tile>.mhbt-reward{grid-row:1/span 1!important}R [data-difficulty-card].mhbt-tile>div:last-child{grid-row:2/span 3!important;padding-top:2px}
R .mhbs-screen:not([data-extreme-difficulties]) .mhbt-score{margin-top:2px}R .mhbs-screen:not([data-extreme-difficulties]) .mhbt-go{min-height:46px}R .mhbs-screen .mhbs-tab{min-height:40px}`, 520)}
`;
// <head> へ入れるのは、素材の決まりとまとめて 42-refresh-stone.jsx の終わりで1回だけ
