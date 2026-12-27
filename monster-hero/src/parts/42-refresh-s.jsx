// 全画面の一新 S組: 設定のいちばん上・BGMアレンジ・タイトル画像/ホーム画面アレンジ(2026-12-22)。画面は 51-settings-stone.jsx。
// ・曲 = ジャケットの額 / ジャケットの無い曲は、流れる場所の絵をはめたレコード盤。選んでいる物は太い金の縁
// ・広い面は磨いた石、押す札だけ石の模様。字は磨いた面に置く
const RF_S_OWN = 'linear-gradient(160deg,#fff3c0,#e0ad45 30%,#a36f22 70%,#ffe9a8) border-box';
const refreshSCss = () => { const RF_S = `${RF_H} .mhs-full`, RF_B = `${RF_H} .mhs-full.is-beat main[data-rbt-songs]`; return `
/* ---- 画面いっぱいの入れ物 ---- */
.mhs-full{position:fixed;inset:0;display:flex;justify-content:center;background:#0a1512;color:#fff6dc}
.mhs-full>.mhs-shell{width:100%;max-width:600px;height:100%;padding-top:calc(16px + var(--mh-sa-top,0px));padding-bottom:calc(10px + var(--mh-sa-bottom,0px))}
.mhs-full button{touch-action:manipulation}
.mhs-board,.mhs-gallery{flex:1;min-height:0;display:flex;flex-direction:column}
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
${RF_S} :is(.mhs-place,.mhs-foe,.mhs-story):active{transform:translateY(3px)}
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
/* 開いてから曲を替えた場面(判子)と、いま替えた場面(太い金のふち) */
.mhs-scroll.is-scenes{position:relative}.mhs-foe,.mhs-story{position:relative}
.mhs-done{position:absolute;right:6px;top:6px;padding:0 7px;border-radius:4px;font-size:11px;font-style:normal;font-weight:900;line-height:20px;color:#fff;background:#c8372d;box-shadow:0 0 0 1.5px #0a0d0c}
.mhs-foe>.mhs-done{right:0;top:0;padding:0 5px;line-height:18px}.mhs-story>.mhs-done{position:static;flex:none;margin-left:auto}
${RF_S} :is(.mhs-place,.mhs-foe,.mhs-story).is-last{outline:3px solid #ffe07a;outline-offset:1px}
/* ---- 曲を選ぶ画面 ---- */
/* 形はモンヒロビートの曲選び(42-refresh-f.jsx の refreshBeatSongsCss)と同じ物。ここは、BGM の曲だけにある物(曲名で探す欄・いまの曲とデフォルトの札・試し聴き)と、難易度が無いぶんの並びだけ */
.mhs-full.is-beat{flex-direction:column;background:#0d0a1f;padding:var(--mh-sa-top,0px) 0 var(--mh-sa-bottom,0px)}
.mhs-b-scene{container-type:inline-size}.mhs-b-scene>small{color:#cfc4f2}
.mhs-b-art{aspect-ratio:1;background:#1b1338}.mhs-b-art>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:76% 50%}.mhs-b-art>s{position:absolute;inset:0;opacity:.42;mix-blend-mode:color}
.mhs-b-sub{display:flex;align-items:center;gap:6px;min-height:18px;margin:0;font-size:11px;font-weight:900;line-height:18px;white-space:nowrap;color:#b9aede}
.mhs-b-sub>small{font-size:11px;font-weight:700}.mhs-b-sub>small.is-on{color:#8ff0b0;font-weight:900}
.mhs-b-sub>em{flex:none;padding:0 6px;font-size:11px;font-style:normal;line-height:18px;color:#ffe09a;background:#241a33;box-shadow:inset 0 0 0 1px #8b6a2b}
.mhs-b-sub>em.is-now{color:#2f1b02;background:#ffd257;box-shadow:none}
@container(max-width:130px){.rbt-row .mhs-b-sub{gap:3px}.rbt-row .mhs-b-sub>:is(small,em){font-size:10px;letter-spacing:-.06em}.rbt-row .mhs-b-sub>em{padding:0 3px}}
/* 行が細い所で2つ重なる時は「いまの曲」だけ(選んだ曲の欄には両方出る) */@container(max-width:112px){.rbt-row .mhs-b-sub>em.is-now+em{display:none}}
[data-rhythm-song-stats] .mhs-b-sub{flex-wrap:wrap;gap:4px 6px}[data-rhythm-song-stats] .mhs-b-sub>small{min-width:0;white-space:normal;word-break:auto-phrase;line-height:1.35}
.mhs-b-none{margin:0;padding:24px 12px;text-align:center;font-size:13px;font-weight:700;line-height:1.7;color:#d9d0f6}
/* 棚は送る面を1枚に分け、送るたびに札を描き直さない(4分の1の速さで 1コマ 23→19ms) */
[data-bgm-shelf]{contain:strict;will-change:transform}
${RF_B} [data-rhythm-song-toolbar]>input{box-sizing:border-box;flex:none;width:100%;min-width:0;height:44px;padding:0 12px;border:0;border-radius:0;color:#f6f0ff;background:#0d081f;box-shadow:inset 0 0 0 1px #5a4d92;font-size:16px;font-weight:700;-webkit-appearance:none;appearance:none}
${RF_B} [data-rhythm-song-toolbar]>input::placeholder{color:#a79bd0}
${RF_B} [data-rhythm-song-detail-grid]{grid-template-areas:'art . title' 'art . stats' 'act act act'!important;grid-template-rows:1fr 1fr auto!important}
${RF_B} [data-rhythm-song-detail-grid]>[data-rhythm-song-detail-title]{align-self:end}
/* 字の絵が後から届いて幅が変わっても、曲名の終わりが切れないよう、折れるようにしておく */${RF_B} [data-rhythm-title-fit]{white-space:normal!important}
${RF_B} [data-rhythm-song-stats]{align-self:start!important;margin-top:7px!important}
${RF_B} .rbt-row:is([aria-pressed=true],[aria-pressed=false]) .rbt-t.rbt-t>b{font-size:var(--fs)!important}
${RF_B} .rbt-row[aria-pressed=true] .mhs-b-sub>small{color:#e4dcff}
${RF_B} [data-rhythm-song-toolbar]>input::placeholder{font-size:13px}
${RF_B} [data-rhythm-song-act]{margin-top:12px!important}
/* 3つのボタンの高さと上下の端をそろえる(形は曲選びのまま) */${RF_B} [data-rhythm-song-act]>.mhg-plate:is(.thin,:not(.thin)):is(button){box-sizing:border-box;min-height:58px!important;margin:0!important}
${RF_B} [data-rhythm-song-act] .mhg-plate.thin:is(button){padding:0;white-space:nowrap;font-size:11px!important}
${RF_B} [data-rhythm-song-act] [data-bgm-trial][data-on]::before{-webkit-mask:linear-gradient(#000,#000) center/72% 72% no-repeat!important;mask:linear-gradient(#000,#000) center/72% 72% no-repeat!important}
${RF_B} [data-rhythm-song-act] [data-bgm-default]::before{-webkit-mask-image:var(--rfm-again)!important;mask-image:var(--rfm-again)!important}
${RF_B} [data-rhythm-song-act] [data-bgm-decide]:disabled::before{content:none!important}
@media(orientation:portrait) and (max-height:700px),(orientation:portrait) and (max-width:359px){${RF_B}{--j:76px}${RF_B} [data-rhythm-song-act]{--side:66px;margin-top:9px!important}${RF_B} [data-rhythm-song-act]>.mhg-plate:is(.thin,:not(.thin)):is(button){min-height:52px!important}${RF_B} [data-rhythm-song-act] [data-bgm-default]{letter-spacing:-.07em}${RF_B} [data-rhythm-song-act] [data-bgm-decide]::before{content:none!important}}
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
.mhs-tile.is-bgm>.mhs-words>b{font-size:16px;white-space:nowrap}.mhs-tile.is-bgm>.mhs-words{flex:none}.mhs-tile.is-bgm>.mhs-peek{min-width:0}
.mhs-tile.is-bgm>.mhs-words>small{color:#f3ead0}
.mhs-peek{display:flex;gap:8px}.mhs-peek>i{display:block;width:62px;font-style:normal;text-align:center}.mhs-peek .mhs-art{width:54px;margin:0 auto}
.mhs-peek small{display:block;margin-top:4px;font-size:10px;font-weight:800;white-space:nowrap;color:#fff6dc;text-shadow:0 1px 2px #000}
.mhs-artcard{display:block;min-width:0;padding:0;overflow:hidden}
.mhs-artcard>:is(canvas,img){display:block;width:100%;height:104px;object-fit:cover;object-position:50% 50%;border-radius:9px 9px 0 0}
.mhs-artcard>.mhs-words{padding:6px 8px 7px;background:#0b1512c4}
.mhs-artcard>.mhs-words>b{white-space:nowrap;font-size:clamp(11px,3.3vw,13px)}
@media(max-width:359px){.mhs-tile{gap:6px;padding:5px 6px}.mhs-tile>.mhr-seal{width:30px;height:30px}.mhs-sec.is-two .mhs-words>b{font-size:11px;white-space:nowrap}.mhs-peek>i{width:50px}.mhs-peek .mhs-art{width:44px}.mhs-peek{gap:3px}.mhs-tile.is-bgm>.mhs-words>b{font-size:13px;white-space:nowrap}.mhs-tile.is-bgm{padding:9px 6px 9px 8px}.mhs-peek small{letter-spacing:-.06em}
 .mhs-place>.mhs-words{padding:5px 5px 7px}
 .mhs-caption>b{font-size:16px}.mhs-gallery-side{padding-top:6px}.mhs-views,.mhs-gallery-side>.mhg-tag{margin-bottom:5px}}
/* 選んでいない物の字は、読める明るさに。選んだ物との差は、金の枠・明るい石・光る字で出す */
${RF_H} :is(.mhs-full,[data-settings-page],[data-battle-settings-page]) :is(.mh-tab.mh-tab[aria-selected="false"],.mhg-seg.mhg-seg>button[aria-pressed="false"]){color:#e6eee4;background:linear-gradient(#0004,#0000 45%),#22332d}
${RF_H} .mhs-full .mh-theme-chips.mh-theme-chips>button{font-weight:900;color:#f6f1df;text-shadow:0 1px 2px #000}
${RF_H} .mhs-full .mh-theme-chips.mh-theme-chips>button[aria-pressed="true"]{color:#ffe9a0;text-shadow:0 0 7px #ffb52e,0 1px 1px #000}
/* 設定の中の札は、どの画面も同じ枠(磨いた面 + 鉄の縁) */
${RF_H} :is([data-settings-page],[data-asset-download-page]) .mh-panel.mh-panel.mh-panel{padding:12px;border:2px solid transparent;border-radius:13px;background:${RF_POLISH.replace(')', ') padding-box')},${RF_IRON};box-shadow:0 0 0 1px #0a0d0c,0 4px 6px #0006}
${RF_H} [data-settings-page] .mh-panel b.block{font-size:16px;color:#ffe9a0;${RF_CARVE}}${RF_H} [data-settings-page] .mh-panel p{font-size:11px;color:#e9dfc4}
.mhs-clock{color:#ffd96a;filter:drop-shadow(0 1px 1px #000)}
/* 下に続きがある時だけ、下の端をぼかして ▼ を出す */
.mhs-more{position:relative;flex:1;min-height:0;display:flex;flex-direction:column}
.mhs-more[data-more="on"]>.mhs-page{-webkit-mask:linear-gradient(#000 calc(100% - 58px),#0000 calc(100% - 8px));mask:linear-gradient(#000 calc(100% - 58px),#0000 calc(100% - 8px))}
.mhs-more>i{display:none;position:absolute;left:50%;bottom:0;width:44px;height:24px;margin-left:-22px;align-items:center;justify-content:center;border-radius:12px;background:#0a1512e6;box-shadow:0 0 0 1.5px #e0ad45;color:#ffd96a;font-size:13px;font-style:normal;pointer-events:none}
.mhs-more[data-more="on"]>i{display:flex}
/* 曲名のまとまり・別テイクの帯・色を重ねた盤・お知らせの絵 */
.mhs-u{display:inline-block;max-width:100%;overflow-wrap:anywhere;word-break:auto-phrase}
.mhs-art>u{position:absolute;left:0;right:0;bottom:0;padding:2px 0;border-radius:0 0 5px 5px;background:#0a1512e0;color:#ffe9a0;font-size:10px;font-weight:900;line-height:1.2;text-align:center;text-decoration:none;white-space:nowrap}
:is(.mhs-story,.mhs-peek,.mhs-place)>.mhs-art>u,.mhs-peek .mhs-art>u{display:none}
.mhs-art>s{position:absolute;inset:14%;border-radius:50%;opacity:.42}
.mhr-seal>.mhs-notice{width:82%;height:auto}
/* ---- 中の画面(音量・画面テーマ・データ引き継ぎ・バトル設定) ---- */
.mhs-page{display:flex;flex-direction:column;gap:12px}.mhs-page>*{flex:none}
.mhs-slab{padding:12px;border:2px solid transparent;border-radius:13px;background:${RF_POLISH.replace(')', ') padding-box')},${RF_IRON};box-shadow:0 0 0 1px #0a0d0c,0 4px 6px #0006}
.mhs-slab>h3{margin:0 0 8px;font-size:16px;font-weight:900;color:#ffe9a0;${RF_CARVE}}
.mhs-foot{flex:none;padding-top:8px}
.mhs-volume{margin-top:14px}.mhs-volume>p{display:flex;align-items:baseline;justify-content:space-between;margin:14px 2px 4px}.mhs-volume>p>b{font-size:16px;font-weight:900;${RF_CARVE}}.mhs-volume>p>strong{font-size:28px;line-height:1;font-weight:900;color:#ffd96a;font-variant-numeric:tabular-nums}
.mhs-volume.is-muted{opacity:.5}
.mhs-volume>div>div:first-child>span:last-child,.mhs-volume [data-volume-value]{display:none}
.mhs-volume button{width:48px;height:48px;border:2px solid transparent;border-radius:11px;color:#fff6dc;font-size:20px;background:${rfStone('#587568', 150, 40)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
.mhs-volume button:active{transform:translateY(3px);box-shadow:0 0 0 1.5px #0a0d0c}
.mhs-volume [role=slider]{height:48px;margin:0 8px}.mhs-volume [role=slider]>div{height:14px;border:0;background:#070d0b;box-shadow:inset 0 2px 3px #000,0 0 0 1.5px #5d7168}
.mhs-volume [role=slider]>div>div:first-child{background:linear-gradient(#ffdf8a,#d59a2c)}
.mhs-volume [role=slider]>div>div:last-child{width:30px!important;height:30px!important;border:2px solid #8a5a18;background:radial-gradient(circle at 40% 32%,#fff6d0,#e0ad45 60%,#a36f22);box-shadow:0 2px 4px #000a}
.mhs-slab.is-help [data-audio-troubleshoot],.mhs-slab.is-help [data-reload-log]{border-color:#47574f;background:#0a1310}
.mhs-slab.is-help [data-audio-troubleshoot] button{border:2px solid transparent;background:${rfStone('#587568', 150, 40)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
.mhs-slab.is-help [data-reload-log] button{min-height:44px}
.mhs-page.is-theme{display:grid;grid-auto-rows:max-content;grid-template-columns:repeat(2,minmax(0,1fr));align-content:start}.mhs-page.is-theme>.is-all{grid-column:1/-1}
.is-all>p{margin:8px 0 0;font-size:11px;font-weight:700;line-height:1.6;color:#e9dfc4}
.mhs-slab.is-theme-row{padding:0 0 8px;overflow:hidden}
.mhs-theme-pic{position:relative;margin-bottom:8px}.mhs-theme-pic>:is(canvas,img){display:block;width:100%;height:92px;object-fit:cover}.mhs-theme-pic>.mhs-words{padding:6px 8px 0}
${RF_H} .is-theme-row .mh-theme-chips.mh-theme-chips{grid-template-columns:repeat(2,minmax(0,1fr));padding:0 7px}
.is-all>.mh-theme-chips.mh-theme-chips{grid-template-columns:repeat(3,minmax(0,1fr))}
.mhs-zones{margin-bottom:12px}.mhs-zones>div{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}
.mhs-zones span{position:relative;display:block;overflow:hidden;border:3px solid transparent;border-radius:11px;background:${RF_IRON};opacity:.62}.mhs-zones span.is-now{opacity:1;background:${RF_GOLD}}
.mhs-zones img{display:block;width:100%;height:96px;object-fit:cover;border-radius:7px}.mhs-zones span>b{position:absolute;left:0;right:0;bottom:0;padding:3px 0;background:#0a1512d9;font-size:13px;font-weight:900;text-align:center;color:#fff6dc}
.mhs-zones>p{margin:10px 0 0;font-size:13px;font-weight:900;text-align:center;color:#e9dfc4}.mhs-zones strong{margin-left:4px;font-size:28px;color:#ffd96a;font-variant-numeric:tabular-nums}
.mhs-choices{display:flex;flex-direction:column;gap:10px;padding:3px}.mhs-choices>*{flex:none}
.mhs-choice-head{display:flex;align-items:center;gap:10px}.mhs-choice-head>b{flex:1;min-width:0;font-size:16px;font-weight:900;color:#fff6dc;${RF_CARVE}}.mhs-choice-head>.mhg-tag{flex:1;min-width:0}
${RF_H} .mhs-choice-head>.mhg-chip.mhg-chip{flex:none;justify-content:center;min-width:52px;min-height:44px;font-size:11px}
.is-choice>.mhg-seg{display:flex;width:100%;margin-top:9px}.is-choice>.mhg-seg>button{flex:1;min-width:0;padding:0 2px}
.mhs-choice-note{display:block;margin-top:7px;font-size:11px;font-weight:700;color:#ffd96a}
.is-choice>p{margin:7px 0 0;padding:8px 10px;border-radius:9px;background:#070d0b;font-size:11px;font-weight:700;line-height:1.7;color:#e9dfc4}
.is-backup ol{display:grid;gap:8px;margin:12px 0 0;padding:0;list-style:none}.is-backup li{display:flex;gap:9px;align-items:flex-start;font-size:13px;font-weight:700;line-height:1.5;color:#f3ead0}
.is-backup li>i{display:flex;flex:none;width:22px;height:22px;align-items:center;justify-content:center;border-radius:50%;background:#e0ad45;color:#2d1c05;font-size:13px;font-style:normal;font-weight:900}
.is-backup .mhs-slab>small{display:block;margin-top:10px;font-size:11px;font-weight:700;color:#cdbf9b;overflow-wrap:anywhere}
.is-backup textarea{box-sizing:border-box;width:100%;min-height:84px;margin-bottom:8px;padding:10px;border:1.5px solid #5d7168;border-radius:10px;background:#0b1512;color:#fff6dc;font-size:16px}
.is-backup .mhs-warn{margin:10px 0 0;padding:8px 10px;border-radius:9px;background:#4a1d14;font-size:13px;font-weight:800;line-height:1.5;color:#ffd9c9}
.is-backup .mhs-message{margin:0;padding:10px;border-radius:10px;background:#0b1512;font-size:13px;font-weight:800;text-align:center;color:#ffd96a}
.mhs-cloud:empty{display:none}.mhs-cloud>div{margin:0;border-color:#e0ad4566;background:#0d1a16}
/* ダウンロード */
.mhs-pack{display:flex;flex:none;width:56px;height:56px;align-items:center;justify-content:center;overflow:hidden;border:2px solid #e0ad45;border-radius:11px;background:#0b1512}.mhs-pack>img{width:100%;height:100%;object-fit:cover}
${RF_H} [data-asset-download-page] button:is([data-asset-download],[data-asset-enable],[data-asset-cancel],[data-asset-remove]){border:2px solid transparent;border-radius:10px;font-size:13px;color:#fff6dc;background:${rfStone('#587568', 150, 40)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12;${RF_CARVE}}
${RF_H} [data-asset-download-page] button:is([data-asset-download],[data-asset-enable]):enabled{color:#2f1b02;background:${rfStone('#e2b048', 20, 70)};text-shadow:0 1px 0 #fff6}
${RF_H} [data-asset-download-page] button[data-asset-remove]:enabled{background:${rfStone('#7d3428', 20, 70)}}
${RF_H} [data-asset-download-page] button:disabled{color:#99a39e;background:#2b302e;box-shadow:inset 0 2px 3px #0008,inset 0 0 0 1.5px #4a524e;text-shadow:none;opacity:1}
${RF_H} [data-asset-download-page] [role=progressbar]{height:12px;background:#070d0b;box-shadow:inset 0 2px 3px #000,0 0 0 1.5px #5d7168}${RF_H} [data-asset-download-page] [role=progressbar]>div{background:linear-gradient(#ffdf8a,#d59a2c)}
@media(max-width:359px){.mhs-page.is-theme{grid-template-columns:minmax(0,1fr)}${RF_H} .is-theme-row .mh-theme-chips.mh-theme-chips{grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}${RF_H} .is-theme-row .mh-theme-chips.mh-theme-chips>button{font-size:11px;letter-spacing:-.08em}.mhs-theme-pic>:is(canvas,img){height:76px}.mhs-zones img{height:78px}.mhs-slab{padding:10px}.mhs-slab.is-theme-row{padding:0 0 7px}.mhs-volume [role=slider]{margin:0 4px}}
/* ---- 横の低い画面(端末を横・縦横ボタンで回した横) ---- */
${rfLand(`R .mhs-full>.mhs-shell{max-width:none;padding-top:calc(16px + var(--mh-sa-top,0px));padding-left:max(16px,var(--mh-sa-left,0px));padding-right:max(16px,var(--mh-sa-right,0px));padding-bottom:max(6px,var(--mh-sa-bottom,0px))}
R .mhs-full .mhs-shell>.mh-screen-head{margin-bottom:8px!important;min-height:46px!important}
R .mhs-places{grid-template-columns:repeat(4,minmax(0,1fr))}
R .mhs-stories{grid-template-columns:repeat(2,minmax(0,1fr))}
R .mhs-board>.mhs-scroll:has(.mhs-mode:not(.is-auto)){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 10px;align-content:start}
R .mhs-mode.is-auto{display:grid;grid-template-columns:repeat(auto-fit,minmax(218px,1fr));gap:4px 8px}R .mhs-mode.is-auto>:is(h3,p){grid-column:1/-1}
R .mhs-full.is-beat main[data-rbt-songs] [data-rhythm-song-toolbar]{width:118px!important}
R .mhs-full.is-beat main[data-rbt-songs] [data-rhythm-song-toolbar]>button b{letter-spacing:-.06em}
R .mhs-full.is-beat main[data-rbt-songs] [data-rhythm-song-detail]{--j:clamp(96px,calc(100cqh - 130px),44cqw)}
R .mhs-full.is-beat main[data-rbt-songs] [data-rhythm-song-detail-grid]{grid-template-areas:'art . title' 'art . stats' '. . .' 'act act act'!important;grid-template-rows:auto auto minmax(0,1fr) auto!important}
R .mhs-full.is-beat main[data-rbt-songs] [data-rhythm-song-detail-title]{align-self:end}
@container(max-width:300px){R .mhs-full.is-beat main[data-rbt-songs] [data-rhythm-song-act]{--side:62px;gap:5px!important}R .mhs-full.is-beat main[data-rbt-songs] [data-rhythm-song-act] .mhg-plate.thin{letter-spacing:-.08em}R .mhs-full.is-beat main[data-rbt-songs] [data-rhythm-song-act] [data-bgm-decide]{padding:0 4px;font-size:14px}R .mhs-full.is-beat main[data-rbt-songs] [data-rhythm-song-act] [data-bgm-decide]::before{content:none!important}}
R .mhs-gallery{flex-direction:row;gap:14px}R .mhs-gallery-side{flex:0 0 42%;align-self:center;max-height:100%;overflow-y:auto;padding:0 2px}
R .mhs-wall.is-all:not(.is-wide){display:flex;justify-content:center;max-width:none}R .mhs-wall.is-all:not(.is-wide)>button.is-tile{flex:0 1 auto;height:100%;width:auto;aspect-ratio:941/1672}
R .mhs-wall.is-all.is-wide{container-type:size;grid-template-columns:auto auto;grid-auto-rows:auto;grid-auto-flow:column;align-content:center;justify-content:center}R .mhs-wall.is-all.is-wide>button.is-tile{grid-column:2;width:32cqw;height:auto}R .mhs-wall.is-all.is-wide>button.is-tile[aria-pressed="true"]{grid-column:1;grid-row:1/span var(--rest,2);width:64cqw;align-self:center}R .mhs-wall.is-all.is-wide>button.is-tile>span{position:absolute;left:0;right:0;bottom:0;background:#0a1512d9}R .mhs-wall.is-all.is-wide>button.is-tile{position:relative}
R .mhs-tile.is-bgm>.mhs-words>b{white-space:nowrap}R :is([data-settings-page],[data-battle-settings-page],[data-asset-download-page])>.mh-screen-head h2{font-size:clamp(14px,2.5vw,20px)!important;white-space:nowrap!important}
R [data-settings-top] .mhs-artcard>:is(canvas,img){height:84px}
R .mhs-page.is-sound{flex-direction:row;align-items:flex-start}R .mhs-page.is-sound>.mhs-slab{flex:1.5 1 0;min-width:0}R .mhs-page.is-sound>.is-help{flex:1 1 0}
R .mhs-page.is-theme{grid-template-columns:repeat(3,minmax(0,1fr))}R .mhs-page.is-theme>.is-all{grid-column:1;grid-row:1/span 4;align-self:start}R .is-all>.mh-theme-chips.mh-theme-chips{grid-template-columns:minmax(0,1fr)}R .mhs-zones img{height:64px}R .mhs-theme-pic>:is(canvas,img){height:72px}
R .mhs-page.is-backup{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}R .mhs-page.is-backup>:is(.mhs-cloud,[role=tablist],.mhs-message){grid-column:1/-1;margin:0}
R .mhs-foot{align-self:center;width:min(420px,100%);padding-top:4px}`)}
@media(orientation:landscape) and (max-width:640px){${RF_B} [data-rhythm-song-toolbar][data-rhythm-song-toolbar]{width:92px!important}${RF_B} [data-rhythm-song-toolbar]>button{gap:0;padding-inline:5px!important}${RF_B} [data-rhythm-song-toolbar]>button b[class]{font-size:10px;letter-spacing:-.08em}${RF_B} [data-rhythm-song-toolbar]>input{padding:0 6px}${RF_B} [data-rhythm-song-toolbar]>input::placeholder{font-size:12px}}
@media(orientation:landscape) and (min-width:641px){${RF_B} [data-rhythm-song-toolbar]{width:122px!important}}
@container(min-height:540px){${RF_B} [data-rhythm-song-detail] [data-rhythm-song-detail-grid]{--j:min(66cqw,calc(100cqh - 330px));grid-template-areas:'art' 'title' 'stats' '.' 'act'!important;grid-template-rows:auto auto auto minmax(0,1fr) auto!important}${RF_B} [data-rhythm-song-detail] .mhs-b-sub{margin:0}}
@media(orientation:landscape) and (max-width:600px){${RF_H} [data-settings-top]:has(>.mh-scroll){grid-template-columns:minmax(0,43fr) minmax(0,57fr)}.mhs-peek>i{width:50px}.mhs-peek .mhs-art{width:40px}.mhs-peek{gap:1px}.mhs-peek small{letter-spacing:-.06em}.mhs-artcard>.mhs-words{padding:6px 5px 7px}.mhs-artcard>.mhs-words>b{font-size:11px;letter-spacing:-.02em}.mhs-sec.is-two>.mhs-tile .mhs-words>b{font-size:11px;white-space:nowrap}.mhs-sec.is-two>.mhs-tile{gap:6px;padding:5px 6px}.mhs-tile.is-bgm{padding:9px 6px 9px 9px}.mhs-tile.is-bgm>.mhs-words>b{font-size:13px}}
`; };
