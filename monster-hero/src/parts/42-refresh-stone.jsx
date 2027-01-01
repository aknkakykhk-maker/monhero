// 全画面の一新の素材「円盤石」(2026-12-22 社長が A を選択)。42-refresh-skin.jsx の形の上に、石の面・金の縁・光る刻印を重ねる。
// ・石の模様は、ホームの額縁と同じ1枚(images/home-refresh/ui/stone.webp・320×160)。凹凸だけを持つので、下に敷く色を替えればどの色の石にもなる
// ・ふつうの石 = 緑がかった明るい石 + 金の縁 + 下の厚み / 押せない石 = 模様も縁も無い、沈んだ平らな灰 / 選んでいる石 = 明るい石 + 太い金の縁 + 光る刻印
// ・小さい字は、凹凸の無い「磨いた面」(RF_POLISH)に置く。模様の位置は札ごとにずらして、同じ石が並んで見えないようにする
// ・モンサクは木のまま(社長)。.msx の中と、モンサクから開いた窓には当てない(窓は 41-screen-ui.jsx の refreshWindowClass で分ける)
const RF_GOLD = 'linear-gradient(160deg,#fff3c0,#e0ad45 22%,#8a5a18 48%,#f4d27c 62%,#a36f22 82%,#ffe9a8) border-box';
const RF_IRON = 'linear-gradient(#a3b0a8,#4a5850) border-box';
const rfStone = (color, x = 0, y = 0, rim = RF_GOLD, top = '') => `${top}linear-gradient(180deg,#ffffff38,#fff0 24%,#0000 58%,#00000061) padding-box,var(--rf-st,none) ${x}px ${y}px/240px padding-box,linear-gradient(${color},${color}) padding-box,${rim}`;
const RF_POLISH = 'linear-gradient(#0b1512,#16241f)';
const RF_GROOVE = 'inset 0 0 0 1.5px #0009,inset 0 0 0 2.5px #ffffff2b';
const RF_CARVE = 'text-shadow:0 -1px 1px #000c,0 1px 0 #ffffff3d';
// 円盤石: ゲームにある円盤石の絵を使う(ここは disc-icons/disc-stone-base.PNG の小さい写し)。別の紋の円盤は新しく描かない(2026-12-22 社長)
const RF_DISC = 'url("images/home-refresh/ui/disc.webp")';
// 円盤石の上に載せる光る印(印は 41-game-marks.jsx の形)。rfSeal は印だけなので、必ず rfSealOn で円盤石と重ねて敷く
const rfSeal = (id, glow) => {
  const g = `<g transform="translate(20 20) scale(2.5)">${GAME_MARKS[id][2].replace(/ class="[^"]*"/g, '')}</g>`;
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="b"><stop offset=".45" stop-color="#0b0705" stop-opacity=".82"/><stop offset="1" stop-color="#0b0705" stop-opacity="0"/></radialGradient></defs><circle cx="50" cy="50" r="46" fill="url(#b)"/><g fill="${glow}" stroke="#0b0705" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke">${g}</g></svg>`)}")`;
};
const rfSealOn = (id, glow, place) => `${rfSeal(id, glow)} ${place},${RF_DISC} ${place}`;
const RF_H = 'html[data-mh-refresh]';
const RF_NM = ':not(:is(.msx,.mhdg,.mhgx) *)'; // 除く所: モンサク(木のまま)・ビートダンジョンと一時停止(別の担当のボタン)

const RF_BQ = ':is(.mhbq,.mhqg,.mhbq-map,[data-beat-quest],[data-beat-quest-gear-detail],[data-rhythm-hub],.mhbqs-ft,.mhbqo-actions,.mhbql,.mhbql-dye-ft)'; // ビートクエストの画面と窓

const refreshStoneCss = () => `
${RF_H}{--mh-bg:#0c1815;--rf-line:#5d7168;--rf-st:url('images/home-refresh/ui/stone.webp');--st-skin:var(--rf-st);--st-gold:${RF_GOLD.replace(' border-box','')};--st-edge:#0a0d0c;--st-thick:#3b2a12}
/* ---- 地: 石の間。上から光が落ち、下へ沈む ---- */
${RF_H} ${RF_SHELL}{position:relative;isolation:isolate;background:radial-gradient(120% 46% at 50% 0,#3c6a5a8c,#0000 70%),linear-gradient(#0f1f1a99,#0a1512c7),var(--rf-st,none) 0 0/240px,#14271f}
${RF_H} ${RF_SHELL}>.mh-screen-head{background:${rfStone('#24423a', 40, 10, '#0000')};border-width:0 0 3px;border-style:solid;border-color:#e0ad45;box-shadow:0 1px 0 #6b430f,0 5px 9px #0008}
${RF_H} .mh-screen-head h2{${RF_CARVE}}
/* ---- タブ: ほか = 沈んだ暗い石 / 選んでいる = 明るい石 + 太い金の縁 + 光る字と刻印 ---- */
${RF_H} :is(.mh-tab.mh-tab,.mhbs-screen .mhbs-tab)[aria-selected="false"],${RF_H} .mhbs-screen .mhbs-tab:not(.on){border:0;border-radius:9px;color:#9fb0a6;background:linear-gradient(#0006,#0000 45%),#1a2723;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #47574f;text-shadow:none}
${RF_H} .mh-tab.mh-tab[aria-selected="true"],${RF_H} .mhbs-screen .mhbs-tab.on{position:relative;border:3px solid transparent!important;border-radius:9px;color:#ffe9a0!important;background:${rfStone('#5e8274', 90, 30)}!important;box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #5a3d12;text-shadow:0 0 7px #ffb52e,0 -1px 1px #000,0 1px 2px #000}
${RF_H} :is(.mh-tab.mh-tab[aria-selected="true"],.mhbs-screen .mhbs-tab.on)::after{content:"";position:absolute;left:50%;bottom:2px;width:26px;height:3px;margin-left:-13px;border-radius:2px;background:#ffd257;box-shadow:0 0 6px #ffb52e}
/* ---- ボタン ---- */
${RF_H} .mhg-plate:not(.thin)${RF_NM}{border:3px solid transparent;background:${rfStone('#e2b048', 20, 70)};color:#2f1b02;text-shadow:0 1px 0 #fff6;box-shadow:inset 0 0 0 1.5px #6b430f6b,0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #6b430f}
${RF_H} .mhg-plate:not(.thin)${RF_NM}::before{content:none}
${RF_H} .mhg-plate:not(.thin)${RF_NM}:enabled:active{box-shadow:inset 0 2px 5px #0007,0 0 0 1.5px #0a0d0c,0 1px 0 1.5px #6b430f}
/* ビートクエスト: 金と緑が横に並ぶので、角・余白・下の段を緑(薄い板)と同じにそろえ、色だけで見分ける */
${RF_H} ${RF_BQ} .mhg-plate:not(.thin)${RF_NM}{border-radius:10px;border-width:2px;margin:1.5px 1.5px 5px;box-shadow:inset 0 0 0 1.5px #6b430f6b,0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #6b430f}
${RF_H} ${RF_BQ} .mhg-plate:not(.thin)${RF_NM}:enabled:active{transform:translateY(3px);box-shadow:inset 0 2px 5px #0007,0 0 0 1.5px #0a0d0c}
${RF_H} .mhqg .mhg-chip${RF_NM}{border-radius:10px}
${RF_H} .mhg-plate.danger${RF_NM}{color:#fff;background:${rfStone('#b23a2a', 20, 70)};text-shadow:0 -1px 1px #0009}
${RF_H} .mhg-plate.pink${RF_NM}{background:${rfStone('#ee86b1', 20, 70)};color:#360a1f}
${RF_H} :is(.mhg-plate.thin,.mh-msheet.rf .mh-msheet-btn,.mhg-chip,.mh-button.mh-button-primary)${RF_NM}{border:2px solid transparent;color:#fff6dc;background:${rfStone('#587568', 150, 40)};${RF_CARVE};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_H} .mhg-plate.thin:nth-child(even)${RF_NM}{background-position:0 0,40px 170px,0 0,0 0}
${RF_H} :is(.mhg-plate.thin,.mh-msheet.rf .mh-msheet-btn,.mhg-chip,.mh-button.mh-button-primary)${RF_NM}:enabled:active{box-shadow:inset 0 2px 5px #0008,0 0 0 1.5px #0a0d0c}
${RF_H} :is(.mh-button.mh-button-primary,.mh-msheet.rf .mh-msheet-btn.go)${RF_NM}{color:#2f1b02;background:${rfStone('#e2b048', 20, 70)};text-shadow:0 1px 0 #fff6}
${RF_H} .mh-msheet.rf .mh-msheet-btn.danger{color:#fff;background:${rfStone('#b23a2a', 20, 70)}}
/* 押せない: 模様・縁・厚みを全部なくして、地に沈んだ平らな灰 */
${RF_H} :is(.mhg-plate,.mhg-chip,.mh-button.mh-button,.mh-msheet.rf .mh-msheet-btn)${RF_NM}:disabled,${RF_H} .mhbs-screen .mhbt-go.mhbt-go:disabled{border-color:transparent;color:#99a39e;background:#2b302e!important;box-shadow:inset 0 2px 3px #0008,inset 0 0 0 1.5px #4a524e!important;text-shadow:none;opacity:1;filter:none}
/* ---- 窓 ---- */
${RF_H} .mh-msheet.rf .mh-msheet-box,${RF_H} .mh-mframe.rf>div{border:3px solid transparent;border-radius:16px;background:linear-gradient(#14231eE0,#101c18E0) padding-box,var(--rf-st,none) 0 0/240px padding-box,linear-gradient(#2d4a40,#2d4a40) padding-box,${RF_GOLD};box-shadow:0 0 0 2px #0a0d0c,0 16px 40px #000c}
${RF_H} .mh-msheet.rf .mh-msheet-hd{background:${rfStone('#2f5247', 60, 0, '#0000')};border-bottom:2px solid #e0ad45}
${RF_H} .mh-msheet.rf .mh-msheet-ft{background:#0d1915;border-top:1px solid #47574f}
/* ---- 札・場所の帯 ---- */
${RF_H} .mh-panel.mh-panel{border:2px solid transparent;background:${rfStone('#2b453c', 70, 20, RF_IRON)};box-shadow:0 0 0 1px #0a0d0c,0 5px 8px #0007}
${RF_H} .mh-panel-flat.mh-panel-flat{background:${RF_POLISH};border-color:#3b4a43}
${RF_H} :is(.mhp-tile,.mhp-card){border:3px solid transparent;background:${rfStone('#4a665b', 30, 0)};box-shadow:${RF_GROOVE},0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #3b2a12,0 9px 10px #0008}
${RF_H} :is(.mhp-tile,.mhp-card):nth-child(3n+2){background-position:0 0,130px 90px,0 0,0 0}${RF_H} :is(.mhp-tile,.mhp-card):nth-child(3n){background-position:0 0,220px 170px,0 0,0 0}
${RF_H} :is(.mhp-tile,.mhp-card):enabled:active{box-shadow:inset 0 3px 7px #0009,0 0 0 1.5px #0a0d0c,0 1px 0 1.5px #3b2a12}
${RF_H} .mhp-tile::before{content:none}
${RF_H} :is(.mhp-tile,.mhp-card) b{color:#fff3cf;${RF_CARVE}}
${RF_H} :is(.mhp-tile,.mhp-card) small{color:#e9dfc4;text-shadow:0 1px 2px #000}
${RF_H} .mhp-hero:not(.band){border:0;box-shadow:0 0 0 2px #e0ad45,0 0 0 6px #6f857a,0 0 0 7.5px #0a0d0c,0 10px 12px 4px #0009;margin:8px auto 14px;width:calc(100% - 14px)}
/* 場所の絵は、画面の奥に敷く(前は細い帯に切り抜いていた)。前に出るのは、数の札と石の札 */
${RF_H} ${RF_SHELL}>.mhp-hero.band{position:static;height:auto;overflow:visible;padding:0;margin:0 auto 8px;border:0;background:none;box-shadow:none}
${RF_H} ${RF_SHELL}>.mhp-hero.band>img{display:block!important;position:absolute;z-index:-1;left:0;top:50px;width:100%;height:min(330px,58%);border-radius:0;object-fit:cover;object-position:62% 40%;opacity:.62;-webkit-mask:linear-gradient(#000 30%,#0000);mask:linear-gradient(#000 30%,#0000)}
/* 帯が枠を持たないので、左に立つモンスターは画面いっぱいを基準に大きく出て、下のボタンの字を隠していた。だれかは札の名前で分かる */
${RF_H} ${RF_SHELL}>.mhp-hero.band>.mhp-band-mon{display:none}
${RF_H} ${RF_SHELL}>.mhp-hero.band>.mhp-hero-plate{position:static;min-height:32px;border:2px solid transparent;border-radius:9px;background:${RF_POLISH} padding-box,${RF_GOLD};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 6px #0008}
/* 木の札用の濃い字は、石の上では明るく */
${RF_H} .mh-screen-shell .mh-mb-plate-ink.mh-mb-plate-ink,${RF_H} .mh-screen-shell .mh-mb-plate-ink.mh-mb-plate-ink :is(b,span){color:#fff3d6!important;text-shadow:0 1px 2px #000}
/* 一覧の上の、並べ替えの3つ */
${RF_H} ${RF_SHELL}>.flex>button:has([data-monster-sort-label]),${RF_H} ${RF_SHELL}>.flex:has([data-monster-sort-label])>button{border:2px solid transparent;background:${rfStone('#3d584e', 200, 60, RF_IRON)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #1d2a25}

/* ==== マスモン一覧: 1体ずつ、自分の円盤石の前に立つ。石の縁の光は育ち具合(上限)で変わる ==== */
${RF_H} .mh-mb-card{--g:#8ea59a;--gs:0;position:relative;overflow:visible;gap:3px;margin:0 0 5px;padding:4px 5px 7px;border:2px solid transparent;border-radius:14px;background:${rfStone('#38544a', 10, 0, RF_IRON)};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #1a2621,0 9px 10px #0009}
${RF_H} .mh-mb-card:nth-child(4n+2){background-position:0 0,120px 80px,0 0,0 0}${RF_H} .mh-mb-card:nth-child(4n+3){background-position:0 0,230px 30px,0 0,0 0}${RF_H} .mh-mb-card:nth-child(4n){background-position:0 0,60px 200px,0 0,0 0}
${RF_H} .mh-mb-card[data-grow="1"]{--g:#7fe0a0;--gs:5px}${RF_H} .mh-mb-card[data-grow="2"]{--g:#6cc4ff;--gs:7px}${RF_H} .mh-mb-card[data-grow="3"]{--g:#c79bff;--gs:9px}${RF_H} .mh-mb-card[data-grow="4"]{--g:#ffcf4a;--gs:11px}${RF_H} .mh-mb-card[data-grow="5"]{--g:#d9a9c4;--gs:0}/* 魂格は、魂格オーラ(SoulRankAura)が主役。石の縁は静かにする */
${RF_H} .mh-mb-card>div:first-child:has(.mh-mb-art){width:100%;height:102px;background:radial-gradient(closest-side,color-mix(in srgb,var(--g) 60%,#0000),#0000) 50% 40%/118px 110px no-repeat}
${RF_H} .mh-mb-card>div:first-child:has(.mh-mb-art)::before{content:"";position:absolute;z-index:-1;left:50%;top:2px;width:94px;height:94px;margin-left:-47px;border-radius:50%;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat;box-shadow:0 0 0 2px var(--g),0 0 var(--gs) 1px var(--g),0 4px 5px 1px #000a}
${RF_H} .mh-mb-card .mh-mb-art{position:absolute;left:50%;bottom:0;width:94px!important;height:94px!important;margin-left:-47px;border:0!important;border-radius:0!important;overflow:visible;box-shadow:none!important;filter:drop-shadow(0 3px 2px #000a)}
${RF_H} .mh-mb-card .mh-mb-art>:is(img,canvas){object-fit:contain!important}
${RF_H} .mh-mb-card.mh-mb-card:enabled:active{transform:translateY(3px);box-shadow:0 0 0 1.5px #0a0d0c,0 1px 0 1.5px #1a2621}
${RF_H} .mh-mb-card.mh-mb-card:is([aria-pressed="true"],.is-on){padding:4px 5px 7px;background:${rfStone('#6b8f80', 10, 0)};box-shadow:0 0 0 1.5px #0a0d0c,0 0 12px 2px #ffb52e99,0 4px 0 1.5px #5a3d12}
${RF_H} .mh-mb-card.is-tap::after{right:-1px;bottom:-1px;border-bottom-right-radius:12px}
${RF_H} .mh-mb-card .mh-monster-card-name{min-height:20px;padding:0;border:0;background:none;color:#fff6dc;font-size:12px;text-shadow:0 1px 2px #000,0 0 3px #000}
${RF_H} .mh-mb-card>div:has(>.font-mono){order:9;display:flex;height:auto!important;min-height:26px;box-sizing:border-box;padding:3px 4px;border-radius:7px;background:${RF_POLISH};box-shadow:inset 0 1px 3px #000}
${RF_H} .mh-mb-card>div>.font-mono{font-size:17px}
/* 絆: 磨いた溝にゲージ。数はその上に */
${RF_H} .mhr-bond{position:relative;isolation:isolate;display:flex;width:100%;height:16px;align-items:center;justify-content:center;gap:3px;border-radius:5px;background:#0b1512;box-shadow:inset 0 1px 2px #000,0 0 0 1px #5d7168;color:#fff;font-size:11px;font-weight:900;line-height:1;text-shadow:0 1px 2px #000,0 0 2px #000;white-space:nowrap;overflow:hidden}
${RF_H} .mhr-bond::before{content:"";position:absolute;z-index:-1;inset:1px auto 1px 1px;width:calc(var(--v)*(100% - 2px));border-radius:4px;background:linear-gradient(#ff9fc6 0 42%,#e0568f 42%)}
${RF_H} .mhr-bond small{font-size:10px;font-weight:700;color:#ffe0ee}
${''/* 縦320: Lv1000 でも1行に入るよう、ハートを出さず、字の間を詰める */}
@media (max-width:359px){${RF_H} .mhr-bond{gap:1px;font-size:10px}${RF_H} .mhr-bond>svg{display:none}${RF_H} .mhr-bond small{font-size:9px}}
${rfLand(`R .mh-mb-card{gap:2px;margin-bottom:4px;padding:2px 5px 4px}R .mh-mb-card>div:first-child:has(.mh-mb-art){height:80px}R .mh-mb-card>div:first-child:has(.mh-mb-art)::before,R .mh-mb-card .mh-mb-art{width:76px!important;height:76px!important;margin-left:-38px}R .mh-mb-card .mh-monster-card-name{min-height:17px;line-height:17px}R .mh-mb-card>div:has(>.font-mono){min-height:22px;padding:1px 4px}R .grid:has(>.mh-mb-card){row-gap:5px}`)}
@media(max-width:359px){${RF_H} .mh-mb-card>div:first-child:has(.mh-mb-art){height:76px}${RF_H} .mh-mb-card>div:first-child:has(.mh-mb-art)::before,${RF_H} .mh-mb-card .mh-mb-art{width:70px!important;height:70px!important;margin-left:-35px}${RF_H} .mh-mb-card>div>.font-mono{font-size:15px}${RF_H} .mh-mb-card{padding-inline:3px}}

/* ==== 店の棚(ダイヤショップ): 品物が主役。くぼんだ棚 → 石の段 → 名前 → 金の値札 ==== */
${RF_H} [data-market-row-grid]{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:12px 0!important;padding:2px 0 14px}
${RF_H} [data-market-row-card].mh-market-card-face,${RF_H} [data-market-row-card]{flex-direction:column;align-items:center;gap:0;padding:0 4px 4px;border:0;border-radius:0;background:radial-gradient(70% 62px at 50% 44px,#ffe2a357,#0000),linear-gradient(#060c0a 0,#14241e 84px,#0b1714a6 84px) no-repeat!important;box-shadow:none}
${RF_H} [data-market-row-card]::before{content:"";position:absolute;left:0;right:0;top:78px;height:14px;background:linear-gradient(#ffffff66,#fff0 3px,#0000 60%,#0007),var(--rf-st,none) 0 0/240px,#8a9a8f;box-shadow:0 5px 6px #000b}
${RF_H} [data-market-row-card]:nth-child(3n+2)::before{background-position:0 0,110px 60px,0 0}${RF_H} [data-market-row-card]:nth-child(3n)::before{background-position:0 0,210px 140px,0 0}
${RF_H} [data-market-row-card]>span:not([data-market-ribbon]){position:relative;z-index:1;display:flex;height:84px;align-items:flex-end;justify-content:center;filter:drop-shadow(0 4px 2px #000c)}
${RF_H} [data-market-row-card]>span>:is(button,div){width:76px;height:76px;border:0;background:none;overflow:visible;box-shadow:none}${RF_H} [data-market-row-card]>span>:is(button,div)>.text-xl{font-size:46px;line-height:1}
${RF_H} [data-market-row-card]>div{width:100%;flex-direction:column!important;align-items:center!important;justify-content:flex-start!important;gap:3px;margin-top:12px}
${RF_H} [data-market-row-card] [data-market-name-text]{display:flex;min-height:28px;align-items:center;justify-content:center;text-align:center;font-size:11px;color:#fff6dc}
${RF_H} [data-market-row-card] .mh-market-buybtn.mh-market-buybtn,${RF_H} [data-market-card] .mh-market-buybtn.mh-market-buybtn{width:100%;justify-content:center;padding:0 2px;border:2px solid transparent;border-radius:9px;color:#2f1b02;font-size:15px;letter-spacing:-.02em;background:${rfStone('#eab94c', 0, 50)};text-shadow:0 1px 0 #fff7;box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #6b430f}
${RF_H} .mh-market-buybtn svg{color:#1d63a8!important;stroke-width:2.6}
${RF_H} [data-market-row-card] button.mh-button:not(.mh-market-buybtn){width:100%;justify-content:center;border:0;background:${RF_POLISH}!important;box-shadow:inset 0 0 0 1.5px #7d3a34}
${RF_H} [data-market-row-card].bg-emerald-900\\/30{border-color:transparent;filter:saturate(.75)}
/* 3列の小さい札(交換所など)も、同じ店の作り */
${RF_H} [data-market-card].mh-market-card-face{border:2px solid transparent;background:radial-gradient(70% 60px at 50% 40px,#ffe2a34d,#0000) padding-box,${rfStone('#30483f', 40, 90, RF_IRON)};box-shadow:0 0 0 1.5px #0a0d0c,0 6px 8px #0008}
${RF_H} [data-market-card]>:is(button,div):first-child:not([data-market-frame-icon]){width:62px;height:62px;border:0;background:none;overflow:visible;filter:drop-shadow(0 3px 2px #000a)}
${RF_H} [data-market-card] [data-market-card-name]{min-height:28px!important}
/* ==== マーケットの入口: 板にそれぞれの店の品物 ==== */
.mhr-shop{display:flex;align-items:flex-end;justify-content:center;pointer-events:none}.mhr-shop>img{display:block;object-fit:contain;filter:drop-shadow(0 3px 2px #000a)}.mhr-shop>img+img{margin-left:-14%}.mhr-shop>img.round{border-radius:50%;box-shadow:0 0 0 2px #e0ad45,0 0 0 3px #0a0d0c}.mhr-shop>img.jacket{border-radius:5px;box-shadow:0 0 0 1.5px #0a0d0c}.mhr-shop>img.card{border-radius:3px}.mhr-shop>img.jacket+img.jacket{transform:rotate(8deg)}
${RF_H} [data-market-top] .mhp-tile-pic{width:auto;height:auto;padding:0;background:none;box-shadow:none;overflow:visible}
${RF_H} [data-market-top] .mhp-tile.big{min-height:88px;justify-content:space-between;flex-direction:row-reverse;padding:6px 14px 6px 16px}${RF_H} [data-market-top] .mhp-tile.big .mhr-shop>img{width:66px;height:66px}${RF_H} [data-market-top] .mhp-tile.big b{font-size:19px}
/* 字が大きい時は、字を縮めず(絵の下に隠れる)、円盤石の絵の方を小さくする(2027-01-01)。見えない2字(::after)は、字が大きいほど絵との間を広げるため。
   -60px は、その2字と、絵の箱の左のすき間の分(ふつうの字の大きさでは位置も大きさも変わらない) */
${RF_H} [data-market-top] .mhp-tile.big .mhp-tile-text{min-width:max-content}${RF_H} [data-market-top] .mhp-tile.big b::after{content:"ああ";visibility:hidden}${RF_H} [data-market-top] .mhp-tile.big .mhp-tile-pic{position:relative;flex:0 1 auto;min-width:0;margin-left:-60px}${RF_H} [data-market-top] .mhp-tile.big .mhr-shop{min-width:0}${RF_H} [data-market-top] .mhp-tile.big .mhr-shop>img{min-width:0}
${RF_H} [data-market-top] .mhp-tile.small{flex-direction:column;justify-content:flex-end;gap:3px;min-height:92px;padding:6px 4px;text-align:center}${RF_H} [data-market-top] .mhp-tile.small .mhr-shop>img{width:38px;height:38px}
@media(orientation:portrait) and (max-height:640px){${RF_H} [data-market-top] .mhp-tile.big{min-height:70px}${RF_H} [data-market-top] .mhp-tile.big .mhp-tile-pic{margin-left:-54px}${RF_H} [data-market-top] .mhp-tile.big .mhr-shop>img{width:42px;height:42px}${RF_H} [data-market-top] .mhp-tile.big b{font-size:16px}${RF_H} [data-market-top] .mhp-tile.big{padding-inline:10px}${RF_H} [data-market-top] .mhp-tile.small{min-height:78px}${RF_H} [data-market-top] .mhp-tile.small .mhr-shop>img{width:30px;height:30px}}
${rfLand(`R [data-market-top] .mhp-tile.big .mhr-shop>img{width:92px;height:92px}R [data-market-top] .mhp-tile.small .mhr-shop>img{width:58px;height:58px}R [data-market-top][data-shops="4"] .mhp-tile.big{min-height:72px}R [data-market-top][data-shops="4"] .mhp-tile.big .mhr-shop>img{width:60px;height:60px}R [data-market-top][data-shops="4"] .mhp-tile.small{flex-direction:row;align-items:center;justify-content:center;gap:10px;min-height:64px;text-align:left}R [data-market-top][data-shops="4"] .mhp-tile.small .mhr-shop>img{width:42px;height:42px}R [data-market-row-grid]{grid-template-columns:repeat(4,minmax(0,1fr))!important;row-gap:5px!important;padding:0 0 8px}R [data-market-row-card],R [data-market-row-card].mh-market-card-face{padding-bottom:3px;background:radial-gradient(70% 46px at 50% 32px,#ffe2a357,#0000),linear-gradient(#060c0a 0,#14241e 64px,#0b1714a6 64px) no-repeat!important}R [data-market-row-card]::before{top:58px;height:9px}R [data-market-row-card]>span:not([data-market-ribbon]){height:63px}R [data-market-row-card]>span>:is(button,div){width:58px;height:58px}R [data-market-row-card]>span>:is(button,div)>.text-xl{font-size:34px}R [data-market-row-card]>div{gap:1px;margin-top:5px}R [data-market-row-card] [data-market-name-text]{min-height:14px;font-size:10px;letter-spacing:-.05em;white-space:nowrap}R ${RF_SHELL}>.mhp-hero.band>img{width:40%;height:100%;top:0;-webkit-mask:linear-gradient(90deg,#000 40%,#0000);mask:linear-gradient(90deg,#000 40%,#0000)}`)}
@media(orientation:landscape) and (max-width:700px){${RF_H} [data-market-top][data-shops="4"] .mhp-tile.small{flex-direction:column;justify-content:flex-end;gap:2px;padding:4px;text-align:center}${RF_H} [data-market-top][data-shops="4"] .mhp-tile.small .mhr-shop>img{width:26px;height:26px}}
`;

// ---- モンヒロバトルの始め方(入口の下半分・モード・難易度) ----
// 難しさ(--k 0〜1)で、空の色・光・敵の大きさと暗さが変わる。名前の板の色は今の難易度の色のまま
const RF_DIFF_SKY = Object.freeze({ Beginner: '#8be38b', Easy: '#67e8f9', Normal: '#5b9dff', Hard: '#ff9340', Expert: '#ff4a3d', Master: '#b45cff', GrandMaster: '#ffbf2e', Hell: '#ff2418', Legend: '#ffe27a', EXTREME: '#e879f9', NIGHTMARE: '#818cf8', CHAOS: '#f472b6', ULTIMATE: '#e2e8f0' });
const RefreshDifficultyArt = ({ id, index = 0, total = 1, extreme = false }) => {
  const step = total > 1 ? index / (total - 1) : 0, k = extreme ? 1 : step;
  return <div className="mhr-pick-art mhr-diff" data-hard={k >= 0.5 ? '1' : undefined} style={{ '--k': k.toFixed(2), '--sky': RF_DIFF_SKY[id] || '#fde047' }} aria-hidden="true">
    <img className="bg" src="images/home-refresh/home/arena-card.webp" alt="" draggable={false}/>
    <i className="sky"/>
    <img className="foe" src="images/home-refresh/home/foe.webp" alt="" draggable={false}/>
    <span className="pips">{Array.from({ length: Math.max(1, total) }, (_, i) => <i key={i} className={i <= index ? 'on' : undefined}/>)}</span>
  </div>;
};
const RefreshModeArt = ({ mark = 'attack', color = '#fde047' }) => <div className="mhr-pick-art mhr-diff mode" style={{ '--k': 0.2, '--sky': color }} aria-hidden="true">
  <img className="bg" src="images/home-refresh/home/arena-card.webp" alt="" draggable={false}/><i className="sky"/><span className="seal"><GameMark id={mark} size={52}/></span></div>;
const refreshModeMark = (id) => (/species/i.test(id) ? 'paw' : /pro/i.test(id) ? 'crown' : 'attack');

const RF_B = `${RF_H} .mhbs-screen:not([data-extreme-difficulties])`;
const RF_TILES = { ember: ['#8f4b3c', '#ffcfa6', '#ff7a3c', 'attack', 0], sky: ['#46698a', '#cdeaff', '#46a8ff', 'guard', 120], leaf: ['#4a7a5a', '#e2fbbd', '#74d64a', 'bolt', 220] };
const refreshStoneBattleCss = () => `
${RF_H} :is(.mhbs-screen,[data-home-refresh-battle-entry]){background:radial-gradient(110% 44% at 50% 0,#7a3f2c80,#0000 72%),linear-gradient(#1d141299,#120c0bc7),var(--rf-st,none) 0 0/240px,#291b18}
${RF_H} .mhbs-screen .mhbs-tab:not(.on){color:#b9a79b;background:linear-gradient(#0006,#0000 45%),#271b18;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #574640}
${RF_H} :is(.mhbs-screen.mhbs-screen,[data-home-refresh-battle-entry][data-home-refresh-battle-entry])>header{background:${rfStone('#4a2b25', 40, 10, '#0000')};border-width:0 0 3px;border-style:solid;border-color:#e0ad45;box-shadow:0 1px 0 #6b430f,0 5px 9px #0008}
${RF_H} [data-home-refresh-battle-entry] .mhbr-battle-guide-art{box-shadow:0 0 0 2px #e0ad45,0 0 0 6px #8b7a72,0 0 0 7.5px #0a0d0c,0 9px 11px 3px #0009;margin:7px;width:calc(100% - 14px)}
${RF_H} [data-home-refresh-battle-entry] [data-rhythm-mode-assistant-toggles]>button{border:2px solid transparent;background:${rfStone('#587568', 150, 40)};${RF_CARVE};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${Object.entries(RF_TILES).map(([k, [face, ink, glow, mark, x]]) => `${RF_H} .mhp-tile.mhbs-sys-tile.${k}{background:${rfStone(face, x, x / 2, RF_GOLD, `${rfSealOn(mark, glow, 'calc(100% - 88px) 50%/54px 54px no-repeat padding-box')},`)}}${RF_H} .mhp-tile.mhbs-sys-tile.${k} [data-battle-system-title]{color:${ink};-webkit-text-stroke:0;text-shadow:0 -1.5px 1px #000,0 2px 2px #000a,0 0 10px ${glow}}`).join('\n')}
/* 幅320は、紋を外して題字の場所を空ける */
@media(max-width:359px){${RF_H} .mhp-tile.mhbs-sys-tile.mhbs-sys-tile:is(.ember,.sky,.leaf){background-size:0 0,0 0,auto,300px,auto,auto}}
${RF_H} .mhp-tile.mhbs-sys-tile small{color:#fff6e2;text-shadow:0 1px 2px #000,0 0 3px #000}
${RF_H} .mhbs-screen .mhbs-arrow{border:2px solid transparent;border-radius:50%;color:#ffe9a0;background:${rfStone('#587568', 150, 40)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
/* 札 = 石碑。額は石 + 内側に金 */
${RF_B} .mhbt-tile.mhbt-tile{border:7px solid transparent;border-radius:16px;background:linear-gradient(#1b1311,#241815) padding-box,linear-gradient(180deg,#ffffff3d,#0000 30%,#0006) border-box,var(--rf-st,none) 0 0/240px border-box,linear-gradient(#93817a,#93817a) border-box!important;box-shadow:inset 0 0 0 2px #e0ad45,0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #3a2c27,0 12px 14px #000a!important}
${RF_B} .mhbt-pb{border:2px solid transparent;background:${rfStone('#587568', 150, 40)};${RF_CARVE};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_B} .mhbt-go{border:3px solid transparent;color:#2f1b02;background:${rfStone('#e2b048', 20, 70)}!important;text-shadow:0 1px 0 #fff6;box-shadow:0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #6b430f}
${RF_B} :is(.mhbt-cells>div,.mhbt-reward){background:${RF_POLISH.replace('#0b1512,#16241f', '#120b0a,#1e1412')};box-shadow:inset 0 1px 3px #000,0 0 0 1px #5a443d}
${RF_H} .mhbs-screen [data-quick-reward-policy] button{border:0;border-radius:9px;color:#b9aaa0;background:linear-gradient(#0006,#0000 45%),#261a18;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #574640}
${RF_H} .mhbs-screen [data-quick-reward-policy] button[aria-pressed="true"]{border:3px solid transparent;color:#ffe9a0;background:${rfStone('#5e8274', 60, 90)};text-shadow:0 0 6px #ffb52e,0 -1px 1px #000,0 1px 2px #000;box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #5a3d12}
/* 難しさの絵 */
.mhr-diff{position:relative;overflow:hidden}.mhr-diff>img,.mhr-diff>i{position:absolute;display:block;max-width:none;pointer-events:none}
.mhr-diff>.bg{inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 60%;filter:brightness(calc(1.08 - var(--k)*.62)) saturate(calc(1 - var(--k)*.35))}
.mhr-diff>.sky{inset:0;background:radial-gradient(75% 85% at 50% 62%,color-mix(in srgb,var(--sky) calc(18% + var(--k)*62%),#0000),#0000 78%),linear-gradient(color-mix(in srgb,var(--sky) calc(20% + var(--k)*35%),#0000),#0000 55%)}
.mhr-diff[data-hard]>.sky::before{content:"";position:absolute;inset:0;background:radial-gradient(2px 2px at 14% 72%,#ffd98a,#0000),radial-gradient(2.5px 2.5px at 27% 38%,var(--sky),#0000),radial-gradient(2px 2px at 71% 28%,#ffd98a,#0000),radial-gradient(3px 3px at 84% 61%,var(--sky),#0000),radial-gradient(2px 2px at 91% 34%,#ffd98a,#0000),radial-gradient(2px 2px at 8% 44%,var(--sky),#0000),radial-gradient(1.5px 1.5px at 60% 16%,#fff,#0000)}
.mhr-diff>.foe{left:50%;bottom:calc(9% - var(--k)*16%);width:calc(30% + var(--k)*62%);height:auto;transform:translateX(-50%);filter:brightness(calc(1.05 - var(--k)*.55)) drop-shadow(0 0 calc(2px + var(--k)*7px) var(--sky))}
.mhr-diff>.pips{position:absolute;left:0;right:0;bottom:5px;display:flex;justify-content:center;gap:4px}.mhr-diff>.pips>i{width:9px;height:9px;border-radius:2px;transform:rotate(45deg);background:#0b0807;box-shadow:0 0 0 1.5px #a89a8c}.mhr-diff>.pips>i.on{background:#ffd257;box-shadow:0 0 0 1.5px #3a2208,0 0 6px 1px var(--sky)}
.mhr-diff>.seal{position:absolute;left:50%;top:50%;display:flex;width:92px;height:92px;margin:-46px;align-items:center;justify-content:center;border-radius:50%;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat;box-shadow:0 0 0 2.5px #e0ad45,0 0 14px 2px var(--sky),0 6px 8px #000b}.mhr-diff>.seal>.mh-mark{color:var(--sky)!important;filter:drop-shadow(0 0 5px var(--sky)) drop-shadow(0 2px 1px #000)}
/* 小さい縦・横の低い画面: 絵を名前と記録の後ろに敷く(前は外していた) */
@media(orientation:portrait) and (max-height:700px){${RF_B} .mhr-pick-art.mhr-diff{display:block;position:absolute;left:0;right:0;top:0;width:auto;height:104px;margin:0;opacity:.62;-webkit-mask:linear-gradient(#000 60%,#0000);mask:linear-gradient(#000 60%,#0000)}.mhr-diff>.pips{bottom:auto;top:92px}${RF_B} .mhbt-tile>:not(.mhr-pick-art){position:relative}${RF_B} .mhbt-score{align-self:center;padding:5px 14px 6px;border-radius:9px;background:#120b0ae0;box-shadow:0 0 0 1px #e0ad4580}${RF_B} .mhbt-sub{align-self:center;margin-top:5px;padding:2px 10px;border-radius:7px;background:#120b0ae0;color:#f3e4cf}.mhr-diff.mode>.seal{left:84%;top:46%;transform:scale(.62)}}
${rfLand('R .mhbs-screen:not([data-extreme-difficulties]) .mhbt-tile>.mhr-pick-art.mhr-diff{display:block;grid-column:auto!important;grid-row:auto!important;position:absolute;left:0;top:0;bottom:0;width:58%;height:auto;margin:0;opacity:.7;border-radius:8px 0 0 8px;-webkit-mask:linear-gradient(90deg,#000 55%,#0000);mask:linear-gradient(90deg,#000 55%,#0000)}R .mhr-diff>.pips{display:none}R .mhr-diff>.foe{left:60%}R .mhr-diff>.seal{left:50%;top:74%;transform:scale(.72)}R .mhbs-screen:not([data-extreme-difficulties]) .mhbt-tile>:not(.mhr-pick-art){position:relative}R .mhbs-screen .mhbt-tile>.mhbt-score{justify-self:center;align-self:center;padding:1px 12px 2px;border-radius:9px;background:#120b0ad9;box-shadow:0 0 0 1px #e0ad4580}R .mhbs-screen .mhbt-tile>.mhbt-sub{justify-self:center;padding:2px 10px;border-radius:7px;background:#120b0ad9}', 520)}
`;

// 最後の相手が :is(.a,.b) の決まりは class で引けず、画面を描き直すたびに全部の部品へ当てて確かめられる(F組の計測)。
// 入れたあとに1回だけ「.a,.b」へばらす。強さがそろっている物だけなので、見た目は変わらない
const rfSplit = (s, sep) => { // かっこ・引用符の外の sep で分ける
  const out = []; let d = 0, q = '', a = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '(' || c === '[') d++; else if (c === ')' || c === ']') d--;
    else if (!d && sep.includes(c)) { out.push(s.slice(a, i)); a = i + 1; }
  }
  out.push(s.slice(a)); return out;
};
const rfForce = (s) => { // 選び方の強さ(id・class・要素)を1つの数に
  let n = 0;
  const rest = s.replace(/\[[^\]]*\]/g, () => { n += 1000; return ''; });
  let m, r = rest;
  while ((m = /:(not|is|has)\(/.exec(r))) {
    let d = 1, k = m.index + m[0].length; const from = k;
    while (k < r.length && d) { if (r[k] === '(') d++; else if (r[k] === ')') d--; k++; }
    n += Math.max(...rfSplit(r.slice(from, k - 1), ',').map(rfForce)); r = r.slice(0, m.index) + r.slice(k);
  }
  r = r.replace(/::[\w-]+/g, () => { n += 1; return ''; }).replace(/#[\w-]+/g, () => { n += 1e6; return ''; }).replace(/[.:][\w-]+(\([^)]*\))?/g, () => { n += 1000; return ''; });
  return n + (r.match(/[a-z][\w-]*/gi) || []).length;
};
const rfFlat = (sel) => rfSplit(sel, ',').map((one) => {
  const s = one.trim(), tail = rfSplit(s, ' >+~').pop();
  if (!tail.startsWith(':is(')) return s;
  let d = 1, k = 4; while (k < tail.length && d) { if (tail[k] === '(') d++; else if (tail[k] === ')') d--; k++; }
  const alts = rfSplit(tail.slice(4, k - 1), ',').map((x) => x.trim()), rest = tail.slice(k), head = s.slice(0, s.length - tail.length);
  if (alts.some((x) => rfSplit(x, ' >+~').length > 1) || new Set(alts.map(rfForce)).size > 1) return s;
  return alts.map((x) => head + x + rest).join(',');
}).join(',');
const rfFlatten = (rules) => {
  for (const r of rules) {
    if (r.selectorText && r.selectorText.includes(':is(')) { const next = rfFlat(r.selectorText); if (next !== r.selectorText) r.selectorText = next; } else if (r.cssRules && !r.selectorText) rfFlatten(r.cssRules);
  }
};

// 描く前に1回だけ入れる(読み込みのときに印を1回だけ読むので、途中で画面が混ざらない)
(() => {
  if (typeof document === 'undefined' || !document.head || !homeRefreshOn()) return;
  try {
    const root = document.documentElement; root.setAttribute('data-mh-refresh', '');
    const tag = document.createElement('style'); tag.id = 'mh-refresh-skin-css';
    tag.textContent = (refreshSkinCss() + refreshBattlePickCss() + refreshStoneCss() + refreshStoneBattleCss() + refreshACss() + refreshCCss() + refreshCWinCss() + refreshECss() + refreshBCss() + refreshSCss() + refreshDCss() + refreshGCss() + refreshHCss() + refreshRunCss() + refreshTacticsClearCss() + refreshWindowsCss()).replace(/\/\*[\s\S]*?\*\//g, '');
    document.head.appendChild(tag);
    try { rfFlatten(tag.sheet.cssRules); } catch (_) { /* ばらせなくても、見た目は同じ */ }
  } catch (_) { /* 入れられなくても、今までの見た目で遊べる */ }
})();
