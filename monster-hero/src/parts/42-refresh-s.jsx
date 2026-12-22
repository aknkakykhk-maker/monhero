// 全画面の一新 S組: 設定のいちばん上・BGMアレンジ・タイトル画像/ホーム画面アレンジ(2026-12-22)。画面は 51-settings-stone.jsx。
// ・曲 = ジャケットの額 / ジャケットの無い曲は、流れる場所の絵をはめたレコード盤。選んでいる物は太い金の縁
// ・広い面は磨いた石、押す札だけ石の模様。字は磨いた面に置く
const RF_S_OWN = 'linear-gradient(160deg,#fff3c0,#e0ad45 30%,#a36f22 70%,#ffe9a8) border-box';
const refreshSCss = () => { const RF_S = `${RF_H} .mhs-full`; return `
/* ---- 画面いっぱいの入れ物 ---- */
.mhs-full{position:fixed;inset:0;display:flex;justify-content:center;background:#0a1512;color:#fff6dc}
.mhs-full>.mhs-shell{width:100%;max-width:600px;height:100%;padding-top:calc(16px + var(--mh-sa-top,0px));padding-bottom:calc(10px + var(--mh-sa-bottom,0px))}
.mhs-full button{touch-action:manipulation}
.mhs-board,.mhs-pick,.mhs-gallery{flex:1;min-height:0;display:flex;flex-direction:column}
.mhs-scroll{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:4px 3px 12px}
.mhs-words{display:block;min-width:0;text-align:left}
.mhs-words>b{display:block;font-size:13px;font-weight:900;line-height:1.3;color:#fff6dc;${RF_CARVE}}
.mhs-words>small{display:block;margin-top:2px;font-size:11px;font-weight:700;line-height:1.3;color:#ffd96a}
/* ---- 曲の絵 ---- */
.mhs-art{position:relative;display:block;flex:none;box-sizing:border-box;aspect-ratio:1;border:2px solid transparent;border-radius:8px;background:${RF_IRON};box-shadow:0 0 0 1px #0a0d0c,0 3px 5px #0009}
.mhs-art>img{display:block;width:100%;height:100%;border-radius:5px;object-fit:cover}
.mhs-art.is-disc{border-radius:50%;background:repeating-radial-gradient(circle,#1d2a26 0 1.5px,#0c1412 1.5px 4px) padding-box,${RF_S_OWN}}
.mhs-art.is-disc>img{position:absolute;inset:14%;width:72%;height:72%;border-radius:50%;object-position:76% 50%;background:#33564a;box-shadow:0 0 0 2px #e0ad45}
.mhs-art.is-disc::after{content:"";position:absolute;left:50%;top:50%;width:9%;aspect-ratio:1;border-radius:50%;transform:translate(-50%,-50%);background:#0a1512;box-shadow:0 0 0 1.5px #e0ad45}
.is-own .mhs-art:not(.is-disc){background:${RF_S_OWN}}
/* ---- 場面の一覧 ---- */
.mhs-places{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 10px}
${RF_S} .mhs-place{position:relative;display:flex;flex-direction:column;min-width:0;padding:0;overflow:hidden;border:3px solid transparent;border-radius:13px;background:${RF_POLISH.replace(')', ') padding-box')},${RF_IRON};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #1d2a25}
${RF_S} .mhs-place.is-own{background:${RF_POLISH.replace(')', ') padding-box')},${RF_S_OWN};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #6b4a14}
.mhs-place-bg{display:block;width:100%;height:78px;object-fit:cover;object-position:50% 45%;border-radius:9px 9px 0 0}
.mhs-place-bg.is-title{object-position:50% 74%}
.mhs-place>.mhs-art{position:absolute;left:8px;top:9px;width:62px}
.mhs-place>.mhs-words{padding:6px 8px 9px;width:100%}
.mhs-place>.mhs-words>*{word-break:auto-phrase;overflow-wrap:anywhere}
${RF_S} :is(.mhs-place,.mhs-foe,.mhs-story,.mhs-jackets>button):active{transform:translateY(3px)}
.mhs-mode{margin-bottom:12px;padding:8px;border-radius:13px;border:2px solid transparent;background:${RF_POLISH.replace(')', ') padding-box')},${RF_IRON};box-shadow:0 0 0 1px #0a0d0c}
.mhs-mode>h3{margin:0 0 6px;font-size:16px;font-weight:900;color:#ffe9a0;${RF_CARVE}}
.mhs-mode>div{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhs-foe{display:flex;flex-direction:column;align-items:center;min-width:0;padding:4px 2px;border-radius:9px}
.mhs-foe>.mhs-art{width:min(76px,90%);margin-bottom:5px}
.mhs-foe>.mhs-words{width:100%;text-align:center}
.mhs-foe>.mhs-words>b{font-size:11px;white-space:nowrap}
.mhs-foe>.mhs-words>small{word-break:auto-phrase;overflow-wrap:anywhere}
.mhs-mode.is-auto>button{margin-bottom:8px}.mhs-mode.is-auto{margin-top:16px}.mhs-mode.is-auto>p{margin:0;font-size:11px;font-weight:700;color:#cdbf9b}
.mhs-stories{display:grid;gap:8px}
${RF_S} .mhs-story{display:flex;align-items:center;gap:10px;min-height:64px;padding:5px 10px 5px 6px;border:2px solid transparent;border-radius:12px;background:${RF_POLISH.replace(')', ') padding-box')},${RF_IRON};box-shadow:0 0 0 1px #0a0d0c,0 3px 0 1px #1d2a25}
${RF_S} .mhs-story.is-own{background:${RF_POLISH.replace(')', ') padding-box')},${RF_S_OWN}}
.mhs-story>.mhs-art{width:50px}.mhs-story b{word-break:auto-phrase}
.mhs-places,.mhs-stories{margin-bottom:14px}
/* ---- 曲を選ぶ画面 ---- */
.mhs-stage{flex:none;display:grid;grid-template-columns:122px minmax(0,1fr);gap:4px 14px;align-items:center;margin-bottom:10px;padding:10px;border:3px solid transparent;border-radius:15px;background:linear-gradient(#14231e,#0d1814) padding-box,${RF_GOLD};box-shadow:0 0 0 1.5px #0a0d0c,0 6px 10px #0008}
.mhs-stage>.mhs-art{width:122px}
.mhs-stage-side{min-width:0}
.mhs-stage-side>small{display:block;font-size:11px;font-weight:900;color:#cdbf9b}.mhs-stage-side>small.is-on{color:#8ff0b0}
.mhs-stage-side>b{display:flex;align-items:center;min-height:63px;font-size:16px;font-weight:900;line-height:1.3;overflow-wrap:anywhere;word-break:auto-phrase}
.mhs-stage>.mhs-decide{grid-column:1/-1}
@keyframes mhs-spin{to{transform:rotate(1turn)}}
.mhs-art.is-spin>img{animation:mhs-spin 9s linear infinite}
@media(prefers-reduced-motion:reduce){.mhs-art.is-spin>img{animation:none}}
.mhs-shelf{flex:1;min-height:0;display:flex;flex-direction:column}
.mhs-find{flex:none;display:grid;gap:8px;margin-bottom:6px}
.mhs-find>.mhg-seg{display:flex;width:100%}.mhs-find>.mhg-seg>button{flex:1;padding:0 2px;white-space:nowrap}
.mhs-find>input{box-sizing:border-box;width:100%;min-height:44px;padding:0 14px;border:1.5px solid #5d7168;border-radius:10px;background:#0b1512;color:#fff6dc;font-size:16px;font-weight:700;-webkit-appearance:none;appearance:none}
.mhs-find>input::placeholder{color:#94a79b}
/* 棚は送る面を1枚に分け、送るたびに札を描き直さない(4分の1の速さで 1コマ 23→19ms) */
[data-bgm-shelf]{contain:strict;will-change:transform}
.mhs-jackets{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px 8px}
.mhs-jackets>button{position:relative;display:flex;flex-direction:column;align-items:stretch;min-width:0;padding:5px 5px 7px;border-radius:11px;text-align:center}
.mhs-jackets>button>span:not(.mhs-art){display:block;margin-top:6px;font-size:11px;font-weight:800;line-height:1.3;color:#f3ead0;overflow-wrap:anywhere;word-break:auto-phrase}
.mhs-jackets>button[aria-pressed="true"]{border-radius:11px;background:#33564a;box-shadow:inset 0 0 0 3px #ffd257}
.mhs-jackets em{position:absolute;left:2px;top:2px;padding:2px 7px;border-radius:7px;background:#ffd257;color:#2d1c05;font-size:10px;font-style:normal;font-weight:900;box-shadow:0 0 0 1.5px #0a0d0c}
.mhs-jackets em.is-default{background:#dfe8dc;color:#17251f}
/* ---- 絵を選ぶ ---- */
.mhs-wall{position:relative;flex:1;min-height:0;overflow:hidden}
.mhs-wall>button{padding:0;border:4px solid transparent;border-radius:15px;background:linear-gradient(#0b1512,#0b1512) padding-box,${RF_IRON};box-shadow:0 0 0 1.5px #0a0d0c,0 8px 14px #000a;overflow:hidden}
.mhs-wall>button[aria-pressed="true"]{background:linear-gradient(#0b1512,#0b1512) padding-box,${RF_GOLD}}
.mhs-wall canvas,.mhs-wall img{display:block;width:100%;height:100%;object-fit:cover;border-radius:10px}
.mhs-wall>button>span{display:none}
.mhs-wall.is-big{container-type:size}
.mhs-wall.is-big>button{position:absolute;left:50%;top:50%;width:min(78cqw,calc((100cqh - 14px)*.5628));aspect-ratio:941/1672;transform:translate(-50%,-50%);transition:transform .22s ease-out,opacity .22s}
.mhs-wall.is-big.is-wide>button{width:min(92cqw,calc((100cqh - 14px)*1.777));aspect-ratio:1672/941}
.mhs-wall.is-big>button[data-off="1"]{transform:translate(48%,-50%) scale(.84)}.mhs-wall.is-big>button[data-off="-1"]{transform:translate(-148%,-50%) scale(.84)}
.mhs-wall.is-big>button:is([data-off="1"],[data-off="-1"]){opacity:.62}
.mhs-wall.is-big>button:is([data-off="2"],[data-off="-2"]){visibility:hidden}
.mhs-wall.is-all{display:grid;gap:9px;align-content:center;padding:4px}
.mhs-wall.is-all:not(.is-wide){container-type:size;grid-template-columns:auto auto;justify-content:center;grid-auto-flow:column}
.mhs-wall.is-all.is-wide{grid-template-columns:minmax(0,1fr);grid-auto-rows:minmax(0,1fr);align-content:stretch;justify-items:center}
.mhs-wall.is-all>button{display:flex;flex-direction:column;min-width:0;min-height:0}
.mhs-wall.is-all:not(.is-wide)>button{position:relative;grid-column:2;width:min(32cqw,calc(50cqh - 12px)*.5628)}.mhs-wall.is-all:not(.is-wide)>button[aria-pressed="true"]{grid-column:1;grid-row:1/span var(--rest,2);width:min(64cqw,calc(100cqh - 14px)*.5628);aspect-ratio:941/1672}
.mhs-wall.is-all:not(.is-wide)>button>:is(canvas,img){position:absolute;inset:0}
.mhs-wall.is-all:not(.is-wide)>button>span{position:absolute;left:0;right:0;bottom:0;background:#0a1512d9}
.mhs-wall.is-all.is-wide>button{height:100%;aspect-ratio:1672/941;max-width:100%}.mhs-wall.is-all.is-wide>button>:is(canvas,img){min-height:0;flex:1}
.mhs-wall.is-all>button>span{display:block;padding:6px 0;font-size:13px;font-weight:900;text-align:center;color:#fff6dc}
.mhs-wall.is-all.is-wide>button>span{padding:3px 0;font-size:11px}
.mhs-gallery-side{flex:none;padding:10px 0 0}
.mhs-caption{margin:0 0 8px;text-align:center}.mhs-caption>b{display:block;font-size:20px;font-weight:900;${RF_CARVE}}.mhs-caption>small{display:block;min-height:17px;font-size:11px;font-weight:700;line-height:1.5;color:#e9dfc4}
.mhs-views{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px}.mhs-views>.mhg-seg{display:flex}.mhs-views>.mhg-seg>button{flex:1;padding:0 2px;white-space:nowrap}
.mhs-gallery-side>.mhg-tag{margin-bottom:8px}
/* ---- 設定の入口 ---- */
.mhs-sec{display:grid;grid-template-columns:minmax(0,1fr);gap:9px 9px;margin:0 2px 16px}
.mhs-sec.is-two{grid-template-columns:repeat(2,minmax(0,1fr))}
.mhs-sec>h3{grid-column:1/-1;margin:0;padding-bottom:3px;border-bottom:2px solid #e0ad4566;font-size:16px;font-weight:900;color:#ffe9a0;${RF_CARVE}}
.mhs-tile{display:flex;align-items:center;gap:8px;min-width:0;min-height:56px;padding:5px 8px}
.mhs-tile>.mhr-seal{width:36px;height:36px}
.mhs-tile:disabled{opacity:.5}
.mhs-tile.is-bgm{flex-direction:row-reverse;justify-content:space-between;padding:9px 10px 9px 12px}
.mhs-tile.is-bgm>.mhs-words>b{font-size:16px}
.mhs-tile.is-bgm>.mhs-words>small{color:#f3ead0}
.mhs-peek{display:flex;gap:8px}.mhs-peek>i{display:block;width:62px;font-style:normal;text-align:center}.mhs-peek .mhs-art{width:54px;margin:0 auto}
.mhs-peek small{display:block;margin-top:4px;font-size:10px;font-weight:800;white-space:nowrap;color:#fff6dc;text-shadow:0 1px 2px #000}
.mhs-artcard{display:block;min-width:0;padding:0;overflow:hidden}
.mhs-artcard>:is(canvas,img){display:block;width:100%;height:104px;object-fit:cover;object-position:50% 50%;border-radius:9px 9px 0 0}
.mhs-artcard>.mhs-words{padding:6px 8px 7px;background:#0b1512c4}
.mhs-artcard>.mhs-words>b{white-space:nowrap;font-size:clamp(11px,3.3vw,13px)}
@media(max-width:359px){.mhs-tile{gap:6px;padding:5px 6px}.mhs-tile>.mhr-seal{width:30px;height:30px}.mhs-sec.is-two .mhs-words>b{font-size:11px;white-space:nowrap}.mhs-peek>i{width:50px}.mhs-peek .mhs-art{width:44px}.mhs-peek{gap:3px}.mhs-tile.is-bgm>.mhs-words>b{font-size:13px;white-space:nowrap}.mhs-tile.is-bgm{padding:9px 6px 9px 8px}.mhs-peek small{letter-spacing:-.06em}
 .mhs-stage{grid-template-columns:88px minmax(0,1fr);gap:2px 10px;padding:7px 8px;margin-bottom:7px}.mhs-stage>.mhs-art{width:88px}.mhs-stage-side>b{min-height:36px;font-size:13px}.mhs-place>.mhs-words{padding:5px 5px 7px}.mhs-find{grid-template-columns:minmax(0,2.1fr) minmax(0,1fr);gap:6px}.mhs-find>.mhg-seg>button{font-size:11px;letter-spacing:-.06em}.mhs-find>input{padding:0 8px;font-size:16px}
 .mhs-caption>b{font-size:16px}.mhs-gallery-side{padding-top:6px}.mhs-views,.mhs-gallery-side>.mhg-tag{margin-bottom:5px}}
/* ---- 横の低い画面(端末を横・縦横ボタンで回した横) ---- */
${rfLand(`R .mhs-full>.mhs-shell{max-width:none;padding-top:calc(16px + var(--mh-sa-top,0px));padding-left:max(16px,var(--mh-sa-left,0px));padding-right:max(16px,var(--mh-sa-right,0px));padding-bottom:max(6px,var(--mh-sa-bottom,0px))}
R .mhs-full .mhs-shell>.mh-screen-head{margin-bottom:8px!important;min-height:46px!important}
R .mhs-places{grid-template-columns:repeat(4,minmax(0,1fr))}
R .mhs-stories{grid-template-columns:repeat(2,minmax(0,1fr))}
R .mhs-board>.mhs-scroll:has(.mhs-mode:not(.is-auto)){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 10px;align-content:start}
R .mhs-mode.is-auto{display:grid;grid-template-columns:repeat(auto-fit,minmax(218px,1fr));gap:4px 8px}R .mhs-mode.is-auto>:is(h3,p){grid-column:1/-1}
R .mhs-pick{flex-direction:row;gap:12px}R .mhs-stage{flex:0 0 38%;align-self:stretch;align-content:center;grid-template-columns:minmax(0,34%) minmax(0,1fr);margin:0;overflow-y:auto}R .mhs-stage>.mhs-art{width:100%}R .mhs-stage-side>b{min-height:40px;font-size:13px}
R .mhs-find{grid-template-columns:minmax(0,1.9fr) minmax(0,1fr)}R .mhs-find>.mhg-seg>button{font-size:11px;letter-spacing:-.06em}R .mhs-jackets{grid-template-columns:repeat(auto-fill,minmax(92px,1fr))}
R .mhs-gallery{flex-direction:row;gap:14px}R .mhs-gallery-side{flex:0 0 42%;align-self:center;max-height:100%;overflow-y:auto;padding:0 2px}
R .mhs-wall.is-all:not(.is-wide){display:flex;justify-content:center;max-width:none}R .mhs-wall.is-all:not(.is-wide)>button.is-tile{flex:0 1 auto;height:100%;width:auto;aspect-ratio:941/1672}
R .mhs-wall.is-all.is-wide{container-type:size;grid-template-columns:auto auto;grid-auto-rows:auto;grid-auto-flow:column;align-content:center;justify-content:center}R .mhs-wall.is-all.is-wide>button.is-tile{grid-column:2;width:32cqw;height:auto}R .mhs-wall.is-all.is-wide>button.is-tile[aria-pressed="true"]{grid-column:1;grid-row:1/span var(--rest,2);width:64cqw;align-self:center}R .mhs-wall.is-all.is-wide>button.is-tile>span{position:absolute;left:0;right:0;bottom:0;background:#0a1512d9}R .mhs-wall.is-all.is-wide>button.is-tile{position:relative}
R .mhs-tile.is-bgm>.mhs-words>b{white-space:nowrap}R [data-settings-page]>.mh-screen-head h2{font-size:clamp(14px,2.6vw,20px);white-space:nowrap}
R [data-settings-top] .mhs-artcard>:is(canvas,img){height:84px}`)}
@media(orientation:landscape) and (max-width:600px){${RF_H} [data-settings-top]:has(>.mh-scroll){grid-template-columns:minmax(0,43fr) minmax(0,57fr)}.mhs-peek>i{width:50px}.mhs-peek .mhs-art{width:40px}.mhs-peek{gap:1px}.mhs-peek small{letter-spacing:-.06em}.mhs-artcard>.mhs-words{padding:6px 5px 7px}.mhs-artcard>.mhs-words>b{font-size:11px;letter-spacing:-.02em}.mhs-sec.is-two>.mhs-tile .mhs-words>b{font-size:11px;white-space:nowrap}.mhs-sec.is-two>.mhs-tile{gap:6px;padding:5px 6px}.mhs-tile.is-bgm{padding:9px 6px 9px 9px}.mhs-tile.is-bgm>.mhs-words>b{font-size:13px}}
`; };
