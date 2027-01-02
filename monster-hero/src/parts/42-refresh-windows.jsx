// 窓の見た目をそろえる(2026-12-26 社長「ここもしょぼいまま」)。素材の部品は 42-refresh-stone.jsx。
// ・窓は、石の箱 + 金の縁 + 題の石の帯。ボタンは石の板(主 = 金 / 控え = 緑の石 / 危ない事 = 赤い石)
// ・横に並ぶボタンは PlateRow(41-game-buttons.jsx)に入れる。高さ・上の端・下の端・字の中心がそろう
// ・助手の案内(お知らせ・紹介・ひとこと)は AssistantGuideSheet 1つにまとめる。窓ごとに手で書かない
// ・モンサクの中と、モンサクから開いた窓には当てない(refreshWindowClass で分ける)。カードの画面の藍色は 42-refresh-g.jsx が上に重ねる
// ・見張り: tools/ui/old-window-check.js(古い作りの窓が増えたら落ちる)・tools/ui/window-look-check.js(並んだボタンのずれを画面で測る)
const rfwBox = () => `linear-gradient(#14231eE0,#101c18E0) padding-box,var(--rf-st,none) 0 0/240px padding-box,linear-gradient(#2d4a40,#2d4a40) padding-box,${RF_GOLD}`;
// 低い横の画面(横持ち)と、縦の端末で横向き表示にした時の両方に当てる。決まりの頭の「R 」を置き換える
const rfLowWide = (css) => `@media(max-height:460px) and (min-width:520px){${css.replace(/R (?=\.)/g, '')}}@media(max-width:460px) and (min-height:520px){${css.replace(/R (?=\.)/g, '[data-mh-view-rotation="true"] ')}}`;
const refreshWindowsCss = () => `
/* 共通の窓の箱。42-refresh-skin.jsx の平らな決まり(同じ強さ)より後ろに置いて、石と金の縁を勝たせる */
${RF_H} :is(.mh-msheet.rf .mh-msheet-box,.mh-mframe.rf>div){border:3px solid transparent;border-radius:16px;background:${rfwBox()};box-shadow:0 0 0 2px #0a0d0c,0 16px 40px #000c}
${RF_H}[data-mh-card] :is(.mh-msheet.rf .mh-msheet-box,.mh-mframe.rf>div){background:linear-gradient(#142235e6,#0f1a2ae6) padding-box,var(--rf-st,none) 0 0/240px padding-box,linear-gradient(#2c4663,#2c4663) padding-box,${RF_GOLD}}
${RF_H} .mh-mframe.rf{background:#050d0ad9!important}
/* 題の帯: 窓の上の端まで届く石の1枚。下に金の線 */
${RF_H} .mh-mframe.rf .mh-win-hd{margin:-16px -16px 14px;padding:12px 16px 11px;border-radius:12px 12px 0 0;border-bottom:2px solid #e0ad45;color:#fff3cf;font-size:16px;background:${rfStone('#2f5247', 60, 0, '#0000')};${RF_CARVE}}
${RF_H} .mh-mframe.rf .mh-win-hd.danger{background:${rfStone('#6e2f26', 60, 0, '#0000')};color:#ffe2d6}
${RF_H}[data-mh-card] .mh-mframe.rf .mh-win-hd:not(.danger){background:${rfStone('#28425f', 60, 0, '#0000')}}
${RF_H} .mh-mframe.rf .mh-win-hd small{display:block;margin-top:2px;color:#e9dfc4;font-size:11px;font-weight:700;text-shadow:0 1px 2px #000}
/* お話を読む窓(60-app.jsx の data-story-stone): 石の板。題の帯は地の絵だけで描き、台詞の欄の幅と高さは変えない(折る所・ページの分け方がずれるため) */
[data-story-stone]{--st-band:33px;--st-top:10px;--st-gap:14px}
${RF_H} [data-story-stone] [data-story-sheet][data-story-sheet]{padding-top:var(--st-top);border:2px solid transparent;border-bottom-width:0;border-radius:16px 16px 0 0;box-shadow:0 0 0 2px #0a0d0c,0 -8px 28px #000a;background:linear-gradient(#e0ad45,#e0ad45) 0 var(--st-band)/100% 2px no-repeat padding-box,linear-gradient(180deg,#ffffff30,#0000 40%,#0005) 0 0/100% var(--st-band) no-repeat padding-box,var(--rf-st,none) 60px 0/240px var(--st-band) repeat-x padding-box,linear-gradient(#2f5247,#2f5247) 0 0/100% var(--st-band) no-repeat padding-box,linear-gradient(#14231eE0,#101c18E0) padding-box,var(--rf-st,none) 0 0/240px padding-box,linear-gradient(#2d4a40,#2d4a40) padding-box,${RF_GOLD}}
${RF_H} [data-story-stone] [data-story-title-line][data-story-title-line]{margin-bottom:var(--st-gap);color:#fff3cf;letter-spacing:.02em;font-size:max(8px,min(11px,calc((min(var(--mh-vw,100vw),28rem) - 48px)/var(--st-n,1))));line-height:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;${RF_CARVE}}
${RF_H} [data-story-stone] [data-story-title-line] *{white-space:nowrap!important}
${RF_H} [data-story-stone] :is([data-story-line-box],[data-story-guest-bubble]){background:#10201b}
${RF_H} [data-story-stone] [data-story-buttons][data-story-buttons]{margin-top:2px}
${RF_H} [data-story-stone] [data-story-buttons]{grid-template-columns:repeat(2,minmax(0,1fr))}
/* 低い横の画面(🔄で回した時も): ボタンの段を52pxに収めて、台詞の見える高さを削らない */
@media(max-height:500px) and (orientation:landscape){${RF_H} [data-story-stone] [data-story-buttons]>.mhg-plate${RF_NM}{min-height:44px!important;margin:1px 2px 5px!important}}${RF_H} [data-mh-view-rotation="true"] [data-story-stone] [data-story-buttons]>.mhg-plate${RF_NM}{min-height:44px!important;margin:1px 2px 5px!important}
/* 最後のページも「次へ」は同じ場所・同じ大きさ(続けて押すので動かさない)。スキップの所は空ける */
${RF_H} [data-story-stone] [data-story-buttons]>:only-child{grid-column:2}
@media(max-height:500px) and (orientation:landscape){[data-story-stone]{--st-band:24px;--st-top:5px;--st-gap:7px}}[data-mh-view-rotation="true"] [data-story-stone]{--st-band:24px;--st-top:5px;--st-gap:7px}
/* モンヒロビートの窓(紫の石): HELL の遊び方・マスモンの並べ替え・保存していない時・ジャケットを大きく見る窓 */
.mh-win-stack{display:grid;gap:10px}.mh-win-stack>.mh-msheet-btn{width:100%;max-width:none}
.mh-hell-gap{visibility:hidden}${rfLowWide('R .mh-msheet-box.prize .items{grid-template-columns:repeat(4,minmax(0,1fr))}R .mh-msheet-box.prize .mh-win-slab{padding:7px 12px}R .mh-msheet-box.prize .mh-rj-row{padding:6px 0}R .mh-msheet-box.prize .mh-rj-row:first-child{padding-top:0}R .mh-msheet-box.prize .mh-gd-note{margin-top:5px}')}.mh-msheet-box.hell{max-width:760px}
.mh-hell h2{font-size:20px;font-weight:900;line-height:1.3;color:#fff6dc}.mh-hell p{margin-top:8px;font-size:13px;font-weight:700;line-height:1.7}.mh-hell.pic{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px 16px;align-items:start}
.mh-msheet-box.buddy .mh-msheet-bd{height:calc(var(--mh-vh)*.62)}.mh-msheet-box.buddy .mh-win-pick{min-height:48px;gap:6px;padding:4px 8px;font-size:13px;font-weight:900;justify-content:center;text-align:center}
${RF_H} .mh-msheet.rf[data-stone=violet] .mh-win-tabs>button{border-color:#5a4d92;background:#1b1338}${RF_H} .mh-msheet.rf[data-stone=violet] .mh-win-tabs>button[aria-pressed=true]{border-color:#fde047;background:${rfStone('#66539a', 60, 0, '#0000')}}
${RF_H} .mh-msheet.rf[data-stone=violet] :is(.mh-win-rows,.mh-win-slab){border-color:#58457f;background:linear-gradient(#120c22,#1b1338)}
${RF_H} .mh-msheet.rf[data-stone=violet] .mh-win-btn:enabled{background:${rfStone('#66539a', 120, 40)}}
${RF_H} [data-rhythm-song-art-modal][data-rhythm-song-art-modal][data-rhythm-song-art-modal]{background:#07040f!important}
${RF_H} [data-rhythm-song-art-modal][data-rhythm-song-art-modal][data-rhythm-song-art-modal]>:is(img,[data-rhythm-song-art-pages]){border:3px solid transparent;border-bottom-width:0;border-radius:14px 14px 0 0;background:linear-gradient(#120c22,#120c22) padding-box,${RF_GOLD}}
@media(orientation:landscape){${RF_H} [data-rhythm-song-art-modal][data-rhythm-song-art-modal][data-rhythm-song-art-modal]>:is(img,[data-rhythm-song-art-pages],div:last-child:last-child:last-child:last-child){border-width:3px;border-radius:14px}}${RF_H} [data-mh-view-rotation="true"] [data-rhythm-song-art-modal][data-rhythm-song-art-modal][data-rhythm-song-art-modal]>:is(img,[data-rhythm-song-art-pages],div:last-child:last-child:last-child:last-child){border-width:3px;border-radius:14px}
${RF_H} [data-rhythm-song-lyric-full-close].mhg-plate.mhg-plate.mhg-plate{min-width:88px;border:3px solid transparent;border-radius:12px;background:${rfStone('#66539a', 150, 40)}!important;color:#fff6dc}
${RF_H} [data-rhythm-song-art-modal]>div:last-child:last-child:last-child:last-child{border:3px solid transparent;border-top-width:0;border-radius:0 0 14px 14px;background:linear-gradient(#1c1330e6,#120c22e6) padding-box,var(--rf-st,none) 0 0/240px padding-box,linear-gradient(#46346b,#46346b) padding-box,${RF_GOLD}}
${RF_H} [data-rhythm-song-art-modal] :is([data-rhythm-listen-start],[data-rhythm-listen-start-mv],[data-rhythm-listen-options],[data-rhythm-song-art-close]).mhg-plate.mhg-plate.mhg-plate.mhg-plate{min-height:48px!important;margin:2px 2px 6px;border:3px solid transparent;border-radius:12px;clip-path:none;box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #3b2a12;background:${rfStone('#66539a', 150, 40)}!important;color:#fff6dc;font-size:14px;font-weight:900}
${RF_H} [data-rhythm-song-art-modal] [data-rhythm-listen-start].mhg-plate.mhg-plate.mhg-plate.mhg-plate{color:#2f1b02;background:${rfStone('#e2b048', 20, 70)}!important}
${RF_H} .mh-msheet.rf[data-stone=violet] .mh-pick-row{border-color:#6a5aa8;background:${rfStone('#3a2f72', 120, 30, '#0000')}}${RF_H} .mh-msheet.rf[data-stone=violet] .mh-pick-row:disabled{border-color:#46396f;background:#171029;box-shadow:none;color:#b6a8c4}
.mh-mon-pick{display:grid;grid-template-columns:minmax(0,1fr);gap:9px}.mh-mon-pick .nm{flex:1;min-width:0}.mh-mon-pick .nm b{display:block;font-size:13px;font-weight:900;line-height:1.3;overflow-wrap:anywhere}.mh-mon-pick .nm small{display:block;font-size:11px;font-weight:700;color:#d9cdf5}.mh-mon-pick em{flex:none;max-width:44%;font-size:11px;font-style:normal;font-weight:900;line-height:1.3;text-align:right;word-break:auto-phrase;color:#ffb3c6}
/* 全国ランキングの1人の詳細・イベント詳細 */
${RF_H} .mh-msheet.rf[data-stone=violet] .mh-win-rows dt{color:#cfc4ee}.mh-win-rows.judge>div{min-height:26px}
.mh-win-rows>.sub{min-height:24px;padding-left:12px}.mh-win-rows>.sub>:is(dt,dd){font-size:12px}.mh-win-rows>.sub small{margin-left:6px;font-size:11px;color:#f0abfc}.mh-win-rows dt>b,.mh-win-rows dd>b{display:block;width:max-content}.mh-win-rows dd>b{margin-left:auto}.mh-rank-title{text-align:center;font-size:16px;font-weight:900;color:#ffe09a}
.mh-ev,.mh-ev-list{display:flex;min-width:0;flex-direction:column;gap:10px}.mh-ev .mh-win-h{margin:4px 0 0}.mh-ev [data-rhythm-event-banner]{border:0;border-radius:10px;box-shadow:0 0 0 2px #c9963f}
.mh-ev .nm{display:block;font-size:13px;font-weight:900;line-height:1.4;color:#ffe2a0}.mh-ev .nm small{margin-left:8px;font-size:11px;font-weight:700;color:#cfc4ee}.mh-ev .note{font-size:11px;font-weight:700;color:#cfc4ee}
.mh-ev .songs{display:flex;flex-wrap:wrap;gap:2px 12px;margin-top:6px;padding-top:6px;border-top:1px solid #ffffff1a;font-size:12px;font-weight:700}.mh-ev .songs b{width:100%;font-size:11px;color:#cfc4ee}
.mh-ev li{display:grid;grid-template-columns:34px minmax(0,1fr);align-items:center;gap:6px;padding:5px 0;border-top:1px solid #ffffff1a}.mh-ev .nm+ul>li:first-child{border-top:0}.mh-ev li>b{font-size:13px;font-weight:900;color:#ffe2a0}
.mh-ev .items{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px 8px}.mh-ev .it{display:flex;min-width:0;align-items:center;gap:6px}.mh-ev .it>i{display:grid;flex:none;width:30px;height:30px;place-items:center}.mh-ev .it>span{min-width:0}.mh-ev .it small{display:block;font-size:10px;font-weight:700;line-height:1.25;color:#cfc4ee}.mh-ev .it b{display:block;font-size:13px;font-weight:900;line-height:1.25;color:#fff6dc;font-variant-numeric:tabular-nums}
.mh-ev .ranks>div>div{display:grid;grid-template-columns:34px repeat(var(--n),minmax(0,1fr));align-items:center;text-align:center}.mh-ev .ranks .hd{align-items:start;padding:4px 0 5px}.mh-ev .ranks .hd i{display:grid;height:30px;place-items:center}.mh-ev .ranks .hd small{display:block;margin-top:2px;font-size:10px;font-weight:700;line-height:1.25;color:#cfc4ee}.mh-ev .ranks>div+div .hd{display:none}
.mh-ev .ranks .row{min-height:28px;border-top:1px solid #ffffff1a;font-size:13px;font-weight:900;color:#fff6dc;font-variant-numeric:tabular-nums}.mh-ev .ranks .row>b{text-align:left;color:#ffe2a0}
.mh-ev .rule{font-size:12px;font-weight:700;line-height:1.6}.mh-ev .rates{margin-top:4px}.mh-ev .rates>li{grid-template-columns:minmax(76px,auto) minmax(0,1fr);padding:2px 0}.mh-ev .rates b{font-size:11px}
${RF_H} [data-rhythm-song-mv][data-rhythm-song-mv][data-rhythm-song-mv]{gap:24px;background:#07040f!important}
/* 画面いっぱいに見せる絵(終わったイベントの画像) */
.mh-pic-zoom{position:fixed;inset:0;z-index:42000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:#07040ff2;padding:max(12px,var(--mh-sa-top,0px)) max(14px,var(--mh-sa-right,0px)) max(12px,var(--mh-sa-bottom,0px)) max(14px,var(--mh-sa-left,0px))}.mh-pic-zoom>img{min-height:0;max-width:100%;flex:0 1 auto;border-radius:10px;object-fit:contain;box-shadow:0 0 0 2px #c9963f}.mh-pic-zoom>button{flex:none;min-width:160px}
${RF_H} :is([data-rhythm-history-banner-close],[data-rhythm-song-mv-close]).mhg-plate.mhg-plate.mhg-plate{min-width:160px;min-height:48px!important;border:3px solid transparent;border-radius:12px;background:${rfStone('#66539a', 150, 40)}!important;color:#fff6dc;font-size:16px;font-weight:900}
/* マイスタンプ */
.mh-msheet-box.stamp{max-width:560px}.mh-st{display:flex;flex-direction:column;gap:10px}.mh-st-col{display:flex;min-width:0;flex-direction:column;gap:10px}.mh-st-col>*{flex:none}.mh-st .mhg-tag{width:100%}.mh-st .mh-win-h{margin-bottom:6px}
.mh-st-slots{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}.mh-win-pick.mh-st-slot{position:relative;flex-direction:column;gap:3px;min-height:0;padding:5px 3px 4px;border-radius:10px;justify-content:flex-start;text-align:center}.mh-st-slot>img{display:block;width:100%;max-width:72px;aspect-ratio:1;border-radius:7px;object-fit:cover}.mh-st-slot>b{width:100%;font-size:11px;font-weight:900;letter-spacing:-.05em}.mh-st-slot>b.long{font-size:10px}
.mh-st-slot>i{position:absolute;left:3px;top:3px;display:grid;min-width:18px;height:18px;place-items:center;border-radius:5px;background:#0a0716;color:#ffe2a0;font-size:11px;font-style:normal;font-weight:900}.mh-st-slot.none{justify-content:center;min-height:84px;opacity:.7}.mh-st-slot.none>span{font-size:20px;line-height:1}
.mh-st-acts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:9px;padding-bottom:3px}.mh-st-acts .mh-win-btn{padding:0 2px;white-space:nowrap}
.mh-st-top{position:sticky;z-index:2;top:-12px;display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:6px 12px;margin:-10px -12px 8px;padding:10px 12px 8px;border-radius:9px 9px 0 0;background:#140d26}.mh-st-top .mh-win-tabs{margin:0}.mh-st-lock{grid-column:1/-1;padding:6px 10px;border:1px solid #c9963f;border-radius:8px;background:#0b0716;font-size:12px;font-weight:700;line-height:1.45;color:#ffe2a0}
.mh-st-faces{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px;margin-bottom:8px}.mh-st-faces>button{position:relative;min-width:0;padding:1px;border:2px solid #4b3f7c;border-radius:9px;background:#0e0920}.mh-st-faces>button[aria-pressed=true]{border-color:#fde047}.mh-st-faces img{display:block;width:100%;aspect-ratio:1;border-radius:6px;object-fit:cover}.mh-st-faces img.off{opacity:.3}.mh-st-faces span{position:absolute;right:1px;top:-1px;font-size:11px}.mh-st-faces.who>button,.mh-st-faces.who img{border-radius:50%}
.mh-st-free{margin-bottom:9px;padding:8px 10px;border:2px solid #4b3f7c;border-radius:10px}.mh-st-free.on{border-color:#fde047}.mh-st-free label{display:block;margin-bottom:5px;font-size:13px;font-weight:900}.mh-st-free small{margin-left:8px;font-size:11px;font-weight:700;opacity:.75}.mh-st-free input{width:100%;min-width:0;min-height:44px;padding:0 12px;border:1px solid #6a5aa8;border-radius:8px;background:#0a0716;color:#fff;font-size:16px;font-weight:700}
.mh-st-words{display:flex;flex-wrap:wrap;gap:7px}.mh-st-words>button{min-height:40px;padding:0 11px;border:2px solid #5a4d92;border-radius:9px;background:#241a45;color:#fff6dc;font-size:13px;font-weight:900;white-space:nowrap}.mh-st-words>button[aria-pressed=true]{border-color:#fde047;background:#54479a}.mh-st-words>button.off{border-color:#3a315c;background:#150f28;color:#9c91bf}
${RF_H}[data-mh-card] .mh-st :is(.mh-st-top,.mh-win-slab){background:#0f1a2a}${RF_H}[data-mh-card] .mh-st :is(.mh-win-pick,.mh-st-words>button,.mh-st-faces>button,.mh-st-free){border-color:#3a516b}${RF_H}[data-mh-card] .mh-st :is(.mh-win-pick,.mh-st-words>button){background:#17283d}${RF_H}[data-mh-card] .mh-st :is(.mh-win-pick,.mh-st-words>button,.mh-st-faces>button,.mh-win-tabs>button)[aria-pressed=true]{border-color:#fde047;background:#2f5680}
${rfLowWide('R .mh-mon-pick{grid-template-columns:repeat(2,minmax(0,1fr))}R .mh-msheet-box.rank{max-width:min(680px,100%)}R .mh-win-rows.judge>div{min-height:22px}R .mh-msheet-box.rank .mh-win-rows>div:not(.sub){min-height:26px}R .mh-ev,R .mh-ev-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}R .mh-ev-list{grid-column:1/-1}R .mh-ev-list>:is(.mh-win-h,.mh-gd-note),R .mh-ev>.mh-win-slab:first-child,R .mh-ev-list.one>[data-rhythm-event-reward-division]{grid-column:1/-1}R .mh-ev .ranks .row{min-height:24px}R .mh-ev .ranks .hd{padding:0 0 2px}R .mh-ev-list.one .ranks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 22px}R .mh-ev-list.one .ranks>div+div .hd{display:grid}R .mh-ev-list.one>[data-rhythm-event-reward-division]{padding:6px 12px}R .mh-ev{gap:7px 10px}R .mh-ev>.mh-win-slab:first-child{display:flex;align-items:baseline;gap:12px;padding:4px 12px}R .mh-ev-list.one>[data-rhythm-event-reward-division] .items{grid-template-columns:repeat(4,minmax(0,1fr))}R .mh-msheet-box.full .mh-msheet-bd.mh-st{display:grid;grid-template-columns:minmax(0,46%) minmax(0,1fr);gap:10px;overflow:hidden}R .mh-st-col,R .mh-st-make{min-height:0;overflow-y:auto}R .mh-st-top{top:-10px}R .mh-msheet-box.stamp{max-width:min(900px,100%)}R .mh-st-slot>img{max-width:44px}')}
${RF_H} .mh-msheet.rf[data-stone=violet] .mhg-tag.lamp.lamp.lamp{color:#b9aede;background:linear-gradient(#0006,#0000 45%),#1b1338;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #5a4d92}${RF_H} .mh-msheet.rf[data-stone=violet] .mhg-tag.lamp.lamp.lamp[aria-pressed=true]{color:#fff6dc;background:${rfStone('#54479a', 90, 30)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #5a3d12}
${RF_H}[data-mh-card] .mh-msheet.rf .mh-st .mh-win-btn:enabled{background:${rfStone('#48719c', 120, 40)}}${RF_H}[data-mh-card] .mh-msheet.rf .mh-st .mh-win-tabs>button:not([aria-pressed=true]){border-color:#3a516b;background:#0b1420;color:#c3d2e2}
.mh-st-faces>button,.mh-st-words>button{box-shadow:inset 0 1px 0 #ffffff2e,0 2px 0 #0a0716}
/* 幅の狭い画面(320・横568): 決まった言葉が途中で折れない幅を取る */
@media(max-width:359px){.mh-msheet-bd.mh-st{padding-inline:9px}.mh-st .mh-win-slab{padding-inline:6px}.mh-st-top{margin-inline:-6px;padding-inline:8px}.mh-st-slots{gap:5px}.mh-win-pick.mh-st-slot{padding-inline:0}.mh-st-slot>b{font-size:10px;letter-spacing:-.08em}.mh-ev .mh-win-slab{padding-inline:8px}.mh-ev li{grid-template-columns:28px minmax(0,1fr)}.mh-ev .it{gap:4px}.mh-ev .it>i{width:24px}.mh-ev .it>i>*{transform:scale(.8)}.mh-msheet-bd:has(>.mh-ev){padding-inline:9px}.mh-ev .it small{letter-spacing:-.03em}.mh-ev .ranks>div>div{grid-template-columns:28px repeat(var(--n),minmax(0,1fr))}.mh-ev .ranks .hd small{letter-spacing:-.05em}.mh-ev .ranks .row{font-size:12px}}@media(max-width:640px) and (max-height:359px){.mh-ev .ranks .row{font-size:12px}.mh-ev-list.one .ranks{gap:0 12px!important}.mh-win-pick.mh-st-slot>b.long.long{letter-spacing:-.14em}.mh-msheet-bd.mh-st{padding-inline:9px}.mh-st .mh-win-slab{padding-inline:6px}.mh-st-top{margin-inline:-6px;padding-inline:8px}.mh-st-slots{gap:5px}.mh-win-pick.mh-st-slot{padding-inline:0}.mh-st-slot>b{font-size:10px;letter-spacing:-.08em}.mh-msheet-box.full .mh-msheet-bd.mh-st{grid-template-columns:repeat(2,minmax(0,1fr))!important}}@media(max-width:359px) and (max-height:640px){[data-mh-view-rotation="true"] .mh-ev-list.one .ranks{gap:0 12px!important}[data-mh-view-rotation="true"] .mh-win-pick.mh-st-slot>b.long.long{letter-spacing:-.14em}[data-mh-view-rotation="true"] .mh-msheet-bd.mh-st{padding-inline:9px}[data-mh-view-rotation="true"] .mh-st .mh-win-slab{padding-inline:6px}[data-mh-view-rotation="true"] .mh-st-top{margin-inline:-6px;padding-inline:8px}[data-mh-view-rotation="true"] .mh-st-slots{gap:5px}[data-mh-view-rotation="true"] .mh-win-pick.mh-st-slot{padding-inline:0}[data-mh-view-rotation="true"] .mh-st-slot>b{font-size:10px;letter-spacing:-.08em}[data-mh-view-rotation="true"] .mh-msheet-box.full .mh-msheet-bd.mh-st{grid-template-columns:repeat(2,minmax(0,1fr))!important}}
/* AIコピーの手札(24-sorashido-copy-view.jsx) */
.mh-copy-hand{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:1fr;gap:8px;margin-top:10px}.mh-copy-hand>p{grid-column:1/-1;text-align:center}
.mh-copy-hand>div{display:flex;min-height:84px;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:8px 4px;border:2px solid #5a443d;border-radius:12px;background:#1b1210;text-align:center}
.mh-copy-hand b{font-size:13px;font-weight:900;line-height:1.35;color:#fff6dc}.mh-copy-hand small{font-size:11px;font-weight:700;color:#cbb8a6;font-variant-numeric:tabular-nums}
@media(max-width:359px){.mh-copy-hand{gap:6px}.mh-copy-hand>div{padding:8px 0;border-width:1px}.mh-copy-hand b{letter-spacing:-.02em}.mh-copy-hand b{font-size:11px}}.mh-copy-hand>[data-sorashido-hand-next]{border-color:#fde047;background:#3a2a14}.mh-copy-hand em{font-size:11px;font-style:normal;font-weight:900;color:#fde047}
/* 横に並ぶ板: 幅・高さ・字・角・余白・厚みを全部同じにして、色だけで主と控えを見分ける */
${RF_H} .mhg-row>.mhg-plate${RF_NM}{height:auto;min-height:52px!important;margin:2px 2px 8px!important;padding:0 4px;border-radius:12px!important;font-size:16px!important}
${RF_H} .mhg-row>.mhg-plate.thin${RF_NM}:enabled{border-width:3px;box-shadow:0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #3b2a12}
${RF_H} .mhg-row>.mhg-plate.thin${RF_NM}:enabled:active{transform:translateY(4px);box-shadow:inset 0 2px 5px #0008,0 0 0 1.5px #0a0d0c,0 1px 0 1.5px #3b2a12}
/* ボタンが1つだけの窓: どの窓でも同じ幅(6割・220pxまで)で真ん中に置く(2026-12-26 r1226-088) */
.mh-msheet .mh-msheet-ft>.mh-msheet-btn:only-child,.mh-msheet-box.guide .mh-msheet-ft>.mh-msheet-btn:only-child{flex:0 0 auto;width:60%;min-width:140px;max-width:220px;min-height:50px;font-size:16px!important}
${RF_H} :is(.mh-mframe.rf :is([data-mh-back],[data-crash-notice-close]):not(.mhg-row *,.grid *),.mh-gd-panel>*,.mh-gd-panel .mhg-row>:only-child).mhg-plate.wide{display:flex;width:60%;min-width:140px;max-width:220px;min-height:50px;margin:2px auto 8px!important;font-size:16px!important;justify-self:center}
/* 石の色ちがい(ModalSheet の stone="violet"): モンヒロビートの窓は紫の石 */
${RF_H} .mh-msheet.rf[data-stone=violet]{background:#07040fd9!important}
${RF_H} .mh-msheet.rf[data-stone=violet] .mh-msheet-box{background:linear-gradient(#1c1330e6,#120c22e6) padding-box,var(--rf-st,none) 0 0/240px padding-box,linear-gradient(#46346b,#46346b) padding-box,${RF_GOLD}}
${RF_H} .mh-msheet.rf[data-stone=violet] .mh-msheet-hd{background:${rfStone('#4a3378', 60, 0, '#0000')}}
${RF_H} .mh-msheet.rf[data-stone=violet] .mh-msheet-ft{background:#150e26;border-top-color:#58457f}
${RF_H} .mh-msheet.rf[data-stone=violet] .mh-msheet-btn:not(.go,.danger)${RF_NM}:enabled{background:${rfStone('#66539a', 150, 40)}!important}
/* 戦いの中の窓は、難易度の札と同じ茶の石 */
${RF_H} .mh-msheet.rf[data-stone=brown]{background:#0b0605d9!important}
${RF_H} .mh-msheet.rf[data-stone=brown] .mh-msheet-box{background:linear-gradient(#1f1512e6,#170f0de6) padding-box,var(--rf-st,none) 0 0/240px padding-box,linear-gradient(#5c4740,#5c4740) padding-box,${RF_GOLD}}
${RF_H} .mh-msheet.rf[data-stone=brown] .mh-msheet-hd{background:${rfStone('#6d5047', 60, 0, '#0000')}}
${RF_H} .mh-msheet.rf[data-stone=brown] .mh-msheet-ft{background:#1b1210;border-top-color:#6b5148}
${RF_H} .mh-msheet.rf[data-stone=brown] .mh-msheet-btn:not(.go,.danger)${RF_NM}:enabled{background:${rfStone('#8a7067', 150, 40)}!important}
${RF_H} .mh-msheet.rf[data-stone=brown] :is(.mh-win-rows,.mh-win-slab,.mh-win-pick){border-color:#5a443d;background:${RF_POLISH.replace('#0b1512,#16241f', '#120b0a,#1e1412')}}
${RF_H} .mh-msheet.rf[data-stone=brown] :is(.border-t,.border-b){border-color:#5a443d}
${RF_H} .mh-msheet.rf[data-stone=brown] .mh-log-bd li.text-center{border-color:#c9963f99;background:#5c4740;color:#ffe2a0}
${RF_H} .mh-msheet.rf[data-stone=brown] .mh-log-bd li[class*=bg-slate]{border-color:#5a443d;background:#2a1c18;color:#fff6dc}
.mh-win-slab{padding:10px 12px;border:1px solid #47574f;border-radius:10px;background:#10201b;box-shadow:inset 0 1px 3px #000;color:#fff6dc;text-align:left}
.mh-win-h{display:flex;align-items:center;gap:8px;margin:0 0 8px;font-size:13px;font-weight:900;color:#ffe2a0}.mh-win-h::after{content:"";flex:1;height:1px;background:linear-gradient(90deg,#e0ad4599,#0000)}.mh-win-h b{color:#fff6dc;font-variant-numeric:tabular-nums}
/* 中身の多い窓(山札・敵を解析など): 低い横の画面では、画面いっぱい近くまで広げる */
.mh-msheet-box.full{max-width:600px}
.mh-scan{display:flex;flex-direction:column;gap:12px}.mh-scan-who{display:flex;min-width:0;flex-direction:column;align-items:center;gap:10px;text-align:center}
.mh-scan-acts{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;align-items:start;text-align:left}
.mh-msheet-bd.mh-log-bd{display:flex;overflow:hidden;padding:0}
.mh-wave-list,.mh-skill-list{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}
.mh-win-slab.mh-wave{padding:4px 8px}.mh-win-slab.mh-wave.boss{border-color:#c9963f!important}
.mh-win-slab.mh-skill{padding:0;border-width:2px}.mh-win-slab.mh-skill.on{border-color:#fde047!important}.mh-win-slab.mh-skill.off{opacity:.6}
.mh-deck-card{border-width:2px;border-style:solid;background-image:linear-gradient(to bottom,var(--tw-gradient-stops));box-shadow:inset 0 1px 0 #ffffff59,0 3px 0 #0a0605}.mh-win-tab{flex:none;box-shadow:inset 0 1px 0 #ffffff2e,0 3px 0 #0a0605;min-height:38px;padding:0 14px;border:2px solid #6b5148;border-radius:10px;background:#2a1c18;color:#e9dfc4;font-size:13px;font-weight:900;white-space:nowrap}.mh-win-tab[aria-pressed=true]{border-color:#fde047;background:#5c4740;color:#fff}.mh-win-tab.small{min-height:30px;padding:0 10px;border-width:1px;font-size:11px}
.mh-deck{display:flex;flex-direction:column;gap:14px}.mh-deck-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
/* マスモンの札と顔(使う相手を選ぶ・チケットを使う・合体詳細): 円い石の台に立たせる */
.mh-win-disc{position:relative;display:block;flex:none;width:60px;height:60px;border-radius:50%;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat;box-shadow:0 0 0 2px #e0ad45,0 0 0 3px #0a0d0c,0 4px 6px #000b}.mh-win-disc>*{filter:drop-shadow(0 3px 2px #000a)}
.mh-win-mons{display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:9px 7px}
.mh-win-mon{display:flex;min-width:0;flex-direction:column;align-items:center;padding:9px 4px 7px;border:1px solid #6f857a;border-radius:12px;background:#10201b;box-shadow:inset 0 1px 0 #ffffff24,0 0 0 1px #0a0d0c,0 4px 0 #0a0d0c;color:#fff6dc}
.mh-win-mon:active{transform:translateY(3px);box-shadow:inset 0 2px 4px #0008,0 0 0 1px #0a0d0c,0 1px 0 #0a0d0c}
.mh-win-mon>:is(b,small){width:100%;overflow:hidden;text-align:center;text-overflow:ellipsis;white-space:nowrap}.mh-win-mon>b{margin-top:8px;font-size:12px;font-weight:900;line-height:16px}.mh-win-mon>small{font-size:10px;font-weight:700;line-height:14px;color:#c3cfc6}
.mh-win-mon>em,.mh-win-who em{display:flex;align-items:center;gap:3px;font-size:11px;font-style:normal;font-weight:900;color:#ffb3d1;white-space:nowrap}
${RF_H} .mh-win-mon{background:${rfStone('#3b5a4e', 120, 30, '#0000')}}
.mh-win-who{display:flex;align-items:center;gap:14px;padding:4px 4px 2px}.mh-win-who .mh-win-disc{width:84px;height:84px}.mh-win-who b,.mh-win-who small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mh-win-who b{font-size:18px;font-weight:900;color:#fff3cf}.mh-win-who small{margin:1px 0 4px;font-size:11px;font-weight:700;color:#c3cfc6}.mh-win-who em{font-size:13px}
.mh-win-gauge{position:relative;height:12px;overflow:hidden;border-radius:6px;background:#0b1512;box-shadow:inset 0 1px 2px #000,0 0 0 1px #5d7168}.mh-win-gauge>i{position:absolute;inset:0 auto 0 0;background:linear-gradient(#ff9fc6 0 42%,#e0568f 42%)}.mh-win-gauge>i.was{background:#8a6076}
.mh-fuse-who>[class*=border-b]{align-items:center;padding:0!important;border:0!important}
.mh-fuse-who>div>div:first-child,.mh-fuse-who>div>div:first-child>.rounded-full:first-child{width:92px;height:92px}.mh-fuse-who>div>div:first-child::before{content:"";position:absolute;z-index:-1;inset:0;border-radius:50%;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat;box-shadow:0 0 0 2px #e0ad45,0 0 0 3px #0a0d0c}.mh-fuse-who>div>div:first-child>.rounded-full:first-child{overflow:visible;border:0!important;box-shadow:none!important}
${RF_H} .mh-fuse-who [class*=from-amber-950]{border:0;background:${RF_POLISH};box-shadow:inset 0 1px 3px #000,0 0 0 1px #6f857a}${RF_H} .mh-fuse-who [class*=from-amber-950] .font-mono{font-family:inherit;font-size:20px;color:#ffd96a}.mh-fuse-who .text-pink-400{color:#ffd3e4}
${RF_H} .mh-win-slab>.grid>.mh-button.mh-button:enabled{border:2px solid transparent;border-radius:10px;color:#fff6dc;background:${rfStone('#5a7d6f', 120, 40)}!important;${RF_CARVE};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}${RF_H} .mh-win-slab>.grid>.mh-button.mh-button:enabled:active{transform:translateY(2px);box-shadow:0 0 0 1.5px #0a0d0c,0 1px 0 1.5px #3b2a12}
/* 名前は切らずに2行まで折る。魂格の炎・冠の分だけ、上と横を空ける */
.mh-fuse-who h3{font-size:15px;line-height:1.25;overflow:visible;white-space:normal;overflow-wrap:anywhere}.mh-fuse-who>div[data-mh-detail-head=soul]{gap:20px!important;padding:18px 0 0 4px!important}
@media(max-width:359px){.mh-fuse-who>div:not([data-mh-detail-head]){gap:10px!important}.mh-fuse-who>div>div:first-child,.mh-fuse-who>div>div:first-child>.rounded-full:first-child{width:76px;height:76px}.mh-fuse-who>div[data-mh-detail-head=soul]{gap:12px!important;padding-left:2px!important}.mh-fuse-who>div[data-mh-detail-head=soul]>div:first-child,.mh-fuse-who>div[data-mh-detail-head=soul]>div:first-child>.rounded-full:first-child{width:70px;height:70px}.mh-fuse-row{gap:9px;padding:9px 10px}}
@media(orientation:portrait) and (max-height:640px){.mh-msheet-box.ticket .mh-msheet-bd{padding-top:8px;padding-bottom:8px}.mh-msheet-box.ticket .mh-win-cols,.mh-msheet-box.ticket .mh-win-cols>div{gap:8px}.mh-msheet-box.ticket .mh-win-who .mh-win-disc{width:64px;height:64px}.mh-msheet-box.ticket .mh-win-rows>div{min-height:28px}.mh-msheet-box.ticket .mh-win-slab{padding:7px 12px}}
.mh-fuse-row{display:flex;align-items:center;gap:12px}.mh-fuse-row .no{display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:11px;font-weight:900;color:#ffd96a}.mh-fuse-row time{font-weight:700;color:#c3cfc6;font-variant-numeric:tabular-nums}
.mh-fuse-row .nm{font-size:14px;font-weight:900;line-height:1.3;overflow-wrap:anywhere}.mh-fuse-row .nm small{display:inline-block;margin-left:-3px;font-size:11px;font-weight:700;color:#c3cfc6}.mh-fuse-row .xp{display:flex;flex-wrap:wrap;gap:1px 12px;font-size:11px;font-weight:900;color:#ffb3d1}.mh-fuse-row .xp span{display:flex;align-items:center;gap:3px;white-space:nowrap}.mh-fuse-row .uq{display:flex;min-width:0;align-items:center;gap:3px;margin-top:3px;font-size:11px;font-weight:900;white-space:nowrap;color:#ffe2a0}
/* 窓の中の石のボタン(行の操作・チケットの行)。row は 絵 → 名前と説明 → 数 */
.mh-win-btn{min-height:44px;padding:0 10px;border:2px solid #6f857a;border-radius:10px;background:#3b5a4e;color:#fff6dc;font-size:13px;font-weight:900}
${RF_H} .mh-win-btn:enabled{border-color:transparent;background:${rfStone('#5a7d6f', 120, 40)};${RF_CARVE};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}${RF_H} .mh-win-btn:enabled:active{transform:translateY(2px);box-shadow:0 0 0 1.5px #0a0d0c,0 1px 0 1.5px #3b2a12}
.mh-win-btn:disabled{border-color:#4a524e;background:#2b302e;color:#99a39e;box-shadow:inset 0 2px 3px #0008}
.mh-win-btn.row{display:flex;width:100%;min-height:66px;align-items:center;gap:12px;padding:6px 14px 6px 10px;text-align:left}.mh-win-btn.row b,.mh-win-btn.row small{display:block}.mh-win-btn.row b{font-size:14px}.mh-win-btn.row small{font-size:11px;font-weight:700;color:#e9e4d2}.mh-win-btn.row strong{font-size:17px;color:#ffd96a}.mh-win-btn.row:disabled :is(small,strong){color:inherit}
.mh-win-note.small{font-size:12px;line-height:1.55;color:#d6cba9}.mh-win-sub{display:block;font-size:11px;font-weight:700;opacity:.9}
/* 固有技設定の1行 */
.mh-uq-list{display:grid;grid-template-columns:minmax(0,1fr);gap:9px}
.mh-uq .top{display:flex;align-items:center;gap:9px}.mh-uq .top i{display:grid;flex:none;width:24px;height:24px;place-items:center;border-radius:50%;background:#0b1512;box-shadow:0 0 0 1.5px #e0ad45;color:#ffe2a0;font-size:12px;font-style:normal;font-weight:900}.mh-uq .top b{flex:1;min-width:0;font-size:15px;font-weight:900;overflow-wrap:anywhere}.mh-uq .top span{flex:none;font-size:12px;font-weight:900;color:#ffd96a;font-variant-numeric:tabular-nums}
.mh-uq .tags{display:flex;min-width:0;flex-wrap:wrap;align-items:center;gap:4px 6px;margin:4px 0 8px 33px}.mh-uq .tags span{padding:1px 7px;border-radius:5px;background:#0b1512;box-shadow:0 0 0 1px #6f857a;font-size:11px;font-weight:900}.mh-uq .tags .gold{background:#e2b048;box-shadow:none;color:#2f1b02}.mh-uq .tags small{font-size:11px;font-weight:700;color:#c3cfc6}
.mh-uq .acts{display:grid;grid-template-columns:minmax(0,1fr) 48px 48px;gap:9px;padding:0 2px 4px}.mh-win-slab.mh-uq.on{border-color:#e0ad45;background:#1d3128}
/* 選ぶ窓(PickerSheet): 上は動かず、一覧だけ送る */
.mh-msheet-bd.mh-pick{display:flex;flex-direction:column;overflow:hidden;padding:0}
.mh-pick>[data-picker-head]{display:flex;flex:none;flex-direction:column;gap:9px;padding:10px 14px 8px}.mh-pick-note{text-align:center;font-size:11px;font-weight:700;line-height:1.45;color:#d6cba9}
.mh-pick>[data-picker-body]{flex:1;min-height:0;overflow-y:auto;padding:4px 14px 12px}.mh-pick>[data-picker-extra]{flex:none;padding:6px 14px}
.mh-pick [data-picker-preview]{display:flex;align-items:center;gap:14px;padding:9px 16px;border:1px solid #47574f;border-radius:12px;background:#10201b;box-shadow:inset 0 1px 3px #000}.mh-pick [data-picker-preview] b{font-size:14px}.mh-pick [data-picker-preview] small{font-size:11px;color:#c3cfc6}
.mh-pick [data-picker-search]{width:100%;min-height:44px;padding:0 14px;border:1px solid #5d7168;border-radius:10px;background:#0b1512;box-shadow:inset 0 2px 4px #000;color:#fff;font-size:13px;font-weight:700}.mh-pick [data-picker-search]::placeholder{color:#8fa39a}
body[data-msx-rk-on] .mh-pick [data-picker-search]{border-color:#8a6236;background:#1a0f07}body[data-msx-rk-on] .mh-pick [data-picker-search]::placeholder{color:#b89c78}
.mh-pick-chips{display:flex;gap:7px;overflow-x:auto;padding:2px 2px 4px}.mh-pick-chips>button{flex:none;min-height:40px;padding:0 13px;border:2px solid #5d7168;border-radius:10px;background:#1a2723;box-shadow:inset 0 2px 4px #0008;color:#c9d6cd;font-size:13px;font-weight:900;white-space:nowrap}.mh-pick-chips>button>span{margin-left:5px;font-size:11px}.mh-pick-chips>button[aria-selected=true]{border-color:#fde047;background:#3b5d51;color:#fff}
.mh-pick-cell{position:relative;display:flex;min-width:0;flex-direction:column;align-items:center;gap:5px;padding:7px 5px 6px;border:2px solid #6f857a;border-radius:12px;background:#2a4238;box-shadow:0 0 0 1px #0a0d0c,0 4px 0 #0a0d0c;color:#fff6dc}
.mh-pick-cell .nm{width:calc(100% + 6px);overflow:hidden;text-align:center;text-overflow:ellipsis;white-space:nowrap;font-size:10px;font-weight:900;line-height:1.3}.mh-pick-cell .nm.two{white-space:normal;font-size:11px}.mh-pick-cell .how{text-align:center;font-size:10px;font-weight:900;line-height:1.3;color:#ffd96a}
.mh-pick-row{position:relative;display:flex;width:100%;min-height:56px;align-items:center;gap:11px;padding:4px 14px 4px 7px;border:2px solid #6f857a;border-radius:12px;background:#2a4238;box-shadow:0 0 0 1px #0a0d0c,0 3px 0 #0a0d0c;color:#fff6dc;text-align:left}.mh-pick-row.none{min-height:46px;justify-content:center;padding:0;font-size:13px;font-weight:900}
.mh-pick :is(.mh-pick-cell,.mh-pick-row):active{transform:translateY(2px);box-shadow:0 0 0 1px #0a0d0c,0 1px 0 #0a0d0c}
${RF_H} :is(.mh-pick-cell,.mh-pick-row){background:${rfStone('#3b5a4e', 120, 30, '#0000')}}.mh-pick-cell.off{background:#1a2723!important}
.mh-pick :is(.mh-pick-cell,.mh-pick-row)[aria-pressed=true]{border-color:#fde047;background:#3f5d2c!important}
[data-favorite-picker]{gap:9px!important}
@media(max-width:359px){[data-picker-sheet=icon] .grid{grid-template-columns:repeat(3,minmax(0,1fr))}.mh-pick-chips{gap:5px}.mh-pick-chips>button{padding:0 7px;font-size:11px}.mh-uq .acts{gap:7px}.mh-win-btn:not(.row){padding:0 2px}.mh-msheet-box.full .mh-msheet-btn{padding:0 6px}}
.mh-uq .acts .mh-win-btn,.mh-msheet-box.full .mh-msheet-btn{white-space:nowrap}
@media(orientation:portrait) and (max-height:640px){.mh-pick:has(>[data-picker-extra]) .mh-pick-note{display:none}.mh-pick:has(>[data-picker-extra]) [data-picker-preview]{padding:4px 12px}}
${RF_H} [data-assistant-costume-option] .text-\\[9px\\]{margin-inline:-6px;word-break:auto-phrase;overflow-wrap:anywhere}
/* 鍵の掛かった物を押した時の、もらい方の知らせ */
.mh-pick>[data-picker-extra]>div{border:1px solid #c9963f;border-radius:12px;background:#0b1512;padding:8px 10px}.mh-pick>[data-picker-extra] p{font-size:11px;line-height:1.4;color:#d6cba9}.mh-pick>[data-picker-extra] p:first-child{font-size:13px;color:#ffd96a}
/* 助手の着替えだけは、助手の部屋と同じ桃の石 */
${RF_H} .mh-msheet.rf[data-stone=pink]{background:#0f060bd9!important}
${RF_H} .mh-msheet.rf[data-stone=pink] .mh-msheet-box{background:linear-gradient(#2c1b25e6,#1d1119e6) padding-box,var(--rf-st,none) 0 0/240px padding-box,linear-gradient(#6b4756,#6b4756) padding-box,${RF_GOLD}}
${RF_H} .mh-msheet.rf[data-stone=pink] .mh-msheet-hd{background:${rfStone('#7a4a5e', 60, 0, '#0000')}}
${RF_H} .mh-msheet.rf[data-stone=pink] .mh-msheet-ft{background:#21141c;border-top-color:#6b4756}
${RF_H} .mh-msheet.rf[data-stone=pink] .mh-msheet-btn:not(.go,.danger)${RF_NM}:enabled{background:${rfStone('#7a4a5e', 150, 40)}!important}
${RF_H} .mh-msheet[data-stone=pink] [data-assistant-costume-option]:not([aria-pressed=true]){background:linear-gradient(#2a1a23,#21141c) padding-box,linear-gradient(#8a6272,#6b4756) border-box!important;border-color:#0000!important}
/* マスモン・ベースモンの詳細: 右上の閉じるも石の板に。足に「閉じる」がある縦の画面では1つにする */
${RF_H} [data-rfc-window]>div:first-child button.mh-hit-expand{min-width:62px;min-height:40px;border:2px solid transparent;border-radius:10px;color:#fff6dc;font-size:13px;background:${rfStone('#466e5f', 120, 40)};${RF_CARVE};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}${RF_H} [data-rfc-window]>div:first-child button.mh-hit-expand:active{transform:translateY(2px);box-shadow:0 0 0 1.5px #0a0d0c,0 1px 0 1.5px #3b2a12}
@media(orientation:portrait){${RF_H} [data-rfc-window]:has(>button):not([data-mh-view-rotation="true"] *)>div:first-child button.mh-hit-expand{display:none}}
/* 編成の詳しい情報: 話す助手と名前・点 → 4体の札 */
.mh-rp,.mh-rp-top,.mh-rp-list{display:flex;min-width:0;flex-direction:column;gap:10px}.mh-rp-list{gap:8px}
.mh-rp-who .nm{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:16px;font-weight:900;color:#fff3cf}.mh-rp-who small{font-size:12px;font-weight:700;color:#d6cba9}
.mh-rp-who .pt{display:flex;min-width:0;align-items:baseline;justify-content:space-between;gap:10px;margin-top:7px;padding-top:6px;border-top:1px solid #ffffff1f;font-size:12px;font-weight:700;color:#d6cba9}.mh-rp-who .pt b{min-width:0;font-size:18px;font-weight:900;color:#ffd96a;font-variant-numeric:tabular-nums}
.mh-rp-who .pt.wide{flex-direction:column;align-items:stretch;gap:2px}.mh-rp-who .pt.wide b{text-align:right}
.mh-win-slab.mh-rp-mon{display:flex;min-width:0;align-items:center;gap:11px;padding:8px 10px}.mh-win-slab.mh-rp-mon.hero{border-color:#e0ad45!important}
.mh-rp-mon .nm{display:flex;min-width:0;align-items:center;gap:4px}.mh-rp-mon .nm b{min-width:0;overflow-wrap:anywhere;font-size:14px;font-weight:900;line-height:1.25}.mh-rp-mon .bond{display:block;font-size:12px;font-weight:900;color:#ffb3d1}
.mh-rp-mon>.mh-win-btn{flex:none;min-width:56px;white-space:nowrap}.mh-rp-mon>.mh-win-btn:disabled{font-size:11px;line-height:1.3}
${RF_H} .mh-msheet.rf[data-stone=brown] .mh-win-btn:enabled{background:${rfStone('#8a7067', 120, 40)}}
/* 窓の中の切り替え(EXスキル・能力と効果など) */
.mh-win-tabs{display:grid;grid-auto-columns:minmax(0,1fr);grid-auto-flow:column;gap:8px;margin-bottom:12px}.mh-win-tabs>button{min-height:42px;border:2px solid #6b5148;border-radius:10px;background:#1b1210;box-shadow:inset 0 2px 4px #0008;color:#d6cba9;font-size:13px;font-weight:900}
.mh-win-tabs>button[aria-pressed=true]{border-color:#fde047;color:#fff6dc}${RF_H} .mh-win-tabs>button[aria-pressed=true]{background:${rfStone('#6d5047', 60, 0, '#0000')}}
.mh-win-select{width:100%;min-height:48px;padding:0 12px;border:2px solid #6b5148;border-radius:10px;background:#120b0a;color:#fff6dc;font-size:14px;font-weight:900}
.mh-busy{padding:16px 30px;border:3px solid #c9963f;border-radius:14px;background:#1f1512;color:#fff3cf;font-size:16px;font-weight:900}${RF_H} .mh-busy{border-color:transparent;background:linear-gradient(#1f1512e6,#170f0de6) padding-box,var(--rf-st,none) 0 0/240px padding-box,linear-gradient(#5c4740,#5c4740) padding-box,${RF_GOLD};box-shadow:0 0 0 2px #0a0d0c,0 10px 28px #000c}
.mh-win-slab.mhs-volume{margin:0;padding:8px 12px 12px}.mh-win-slab.mhs-volume>p:first-child{margin-top:4px}.mh-win-slab.mhs-volume>p>strong{font-size:22px}
${RF_H} .mh-msheet.rf[data-stone=brown] .mhs-volume button{border-color:#c9963f;background:${rfStone('#8a7067', 150, 40)}}${RF_H} .mh-msheet.rf[data-stone=brown] .mhs-volume [role=slider]>div{background:#0a0605;box-shadow:inset 0 2px 3px #000,0 0 0 1.5px #8a7067}
.mh-win-slab>.mh-ex-rows{margin-top:9px}
/* EXスキル: 名前と効果が主役。決まりは下の表 */
.mh-ex{display:flex;flex-direction:column;gap:12px}.mh-ex>div{min-width:0}
/* だれに・どれに使うかを選ぶ間は、選ぶ所を上に出す(説明が長いと、下で切れていた) */
@media(orientation:portrait){.mh-ex>div:has([data-tactics-ex-choices]){order:-1}}
.mh-ex-name{display:flex;align-items:center;gap:9px}.mh-ex-name .ex{flex:none;padding:3px 8px;border-radius:6px;background:#a21caf;box-shadow:inset 0 1px 0 #ffffff59,0 0 0 1.5px #0a0605;color:#fff;font-size:13px;font-weight:900}.mh-ex-name b{min-width:0;font-size:20px;font-weight:900;line-height:1.25;color:#ffe2a0}
.mh-ex-pill{padding:3px 10px;border-radius:6px;background:#120b0a;box-shadow:0 0 0 1px #8a7067;font-size:12px;font-weight:900;color:#d6cba9}.mh-ex-pill[data-tactics-ex-state-pill=ready]{box-shadow:0 0 0 1px #6ee7a8;color:#a7f3c8}.mh-ex-pill[data-tactics-ex-state-pill=on]{background:#a21caf;box-shadow:0 0 0 1px #f5b8ff;color:#fff}
.mh-ex-rows{display:grid;grid-template-columns:auto minmax(0,1fr);margin:0;border:1px solid #5a443d;border-radius:10px;padding:3px 12px;background:#170f0d;box-shadow:inset 0 1px 3px #000}.mh-ex-rows>:is(dt,dd){margin:0;padding:6px 0;border-top:1px solid #ffffff17;font-size:13px;line-height:1.5}.mh-ex-rows>dt{padding-right:14px;font-size:12px;font-weight:700;color:#d6cba9}.mh-ex-rows>dd{font-weight:900;color:#fff6dc}.mh-ex-rows>dt:first-child,.mh-ex-rows>dt:first-child+dd,.mh-ex-rows>.h+dt,.mh-ex-rows>.h+dt+dd{border-top:0}.mh-ex-rows>dd.warn{color:#fdba8c}
.mh-ex-rows.now{margin-bottom:10px;border:2px solid #d946ef;background:#3a1040}.mh-ex-rows.now>.h{grid-column:1/-1;padding-top:5px;font-size:12px;font-weight:900;color:#f5c2ff}.mh-ex-rows.now>dd{color:#f9d5ff}
.mh-msheet-box[data-tactics-ex-card] .mh-msheet-ft>[data-tactics-ex-use]{flex:1 1 auto;white-space:nowrap}.mh-msheet-box[data-tactics-ex-card] .mh-msheet-ft>[data-tactics-ex-close]:not(:only-child){flex:0 0 34%;white-space:nowrap}
/* レイドの窓(報酬一覧・ランキング・結果・強化) */
.mh-pick .mh-win-tabs{margin:0}.mh-pick-chips>div{flex:none}.mh-pick-chips>div>button{min-height:40px;padding:0 13px;border:2px solid;border-radius:10px;box-shadow:inset 0 2px 4px #0008;font-size:13px;font-weight:900;white-space:nowrap}
${RF_H} .mh-msheet.rf[data-stone=brown] .mh-pick-chips button{border-color:#6b5148;background:#1b1210;color:#d6cba9}${RF_H} .mh-msheet.rf[data-stone=brown] .mh-pick-chips button[aria-pressed=true]{border-color:#fde047;background:#5c4740;color:#fff6dc}
.mh-rj-list{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;align-content:start}.mh-win-slab.gold{border-color:#e0ad45!important}
.mh-rj-boss{display:flex;align-items:center;gap:12px;padding:3px 3px 8px}.mh-rj-boss .mh-win-disc{width:52px;height:52px}.mh-rj-boss img{position:absolute;inset:-6px 0 2px;width:100%;height:calc(100% + 4px);object-fit:contain}.mh-rj-boss>b{min-width:0;font-size:16px;font-weight:900;color:#fff3cf}
.mh-rj-row{padding:8px 0;border-top:1px solid #ffffff1a}.mh-rj-row:first-child,.mh-win-h+.mh-rj-row{padding-top:0;border-top:0}.mh-rj-row:last-child{padding-bottom:0}
.mh-rj-row .who{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 8px;margin-bottom:5px}.mh-rj-row .who b{font-size:13px;font-weight:900;color:#ffe2a0}.mh-rj-row .who small{font-size:11px;font-weight:700;color:#d6cba9}.mh-rj-row .got{margin-left:auto;padding:1px 8px;border-radius:5px;background:#064e3b;box-shadow:0 0 0 1px #34d399;font-size:11px;font-weight:900;color:#a7f3d0}
.mh-rj-row .items{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px 8px}.mh-rj-row .it{display:flex;min-width:0;align-items:center;gap:7px}.mh-rj-row .it>i{display:grid;flex:none;width:30px;height:30px;place-items:center}.mh-rj-row .it>span{min-width:0}.mh-rj-row .it small{display:block;font-size:10px;font-weight:700;line-height:1.25;color:#d6cba9;white-space:nowrap}.mh-rj-row .it b{display:block;font-size:14px;font-weight:900;line-height:1.2;color:#fff6dc;font-variant-numeric:tabular-nums}
${RF_H} .mh-rj-rank [data-raid-jack-ranking-row]{border-color:#5a443d!important;background:#1b1210!important}${RF_H} .mh-rj-rank [data-raid-jack-ranking-row]:first-child{border-color:#e0ad45!important;background:#3a2a14!important}${RF_H} .mh-msheet.rf[data-stone=brown] .mh-rj-rank [data-raid-jack-ranking-rule]{background:${rfStone('#8a7067', 120, 40)}!important}.mh-rj-rank [data-raid-jack-ranking-row]{min-height:48px;font-size:13px}.mh-rj-rank [data-raid-jack-ranking-row]>:is(span,b){font-size:13px}
.mh-rj-res{display:flex;flex-direction:column;gap:10px}.mh-rj-res .hero{display:flex;align-items:center;gap:16px;padding:4px}.mh-rj-res .hero .mh-win-disc{width:92px;height:92px}.mh-rj-res .hero img{position:absolute;inset:-10px 0 4px;width:100%;height:calc(100% + 6px);object-fit:contain}.mh-rj-res .hero b{display:block;font-size:18px;font-weight:900;line-height:1.35;color:#ffe2a0}.mh-rj-res .hero small{display:block;margin-top:3px;font-size:12px;font-weight:700;color:#d6cba9}
.mh-rj-res .dmg{border-color:#e0ad45!important;text-align:center}.mh-rj-res .dmg small{display:block;font-size:12px;font-weight:900;color:#ffe2a0}.mh-rj-res .dmg b{display:block;font-size:34px;font-weight:900;line-height:1.2;color:#fff;font-variant-numeric:tabular-nums}
.mh-rj-res .cap{margin:4px 0 0;text-align:center;font-size:11px;font-weight:700;color:#d6cba9}.mh-rj-res .open{text-align:center;font-size:16px;font-weight:900;color:#a7f3c8}.mh-rj-res .mh-win-rows dd{flex:0 1 auto;min-width:0;text-align:right;overflow-wrap:anywhere}
${RF_H} .mh-rj-rank [data-raid-jack-ranking-row] :is([class*=bg-slate-8],[class*=bg-slate-9]){background:#3b2b25!important}.mh-rj-rank [data-raid-jack-ranking-row] b>small{display:none}.mh-rj-rank .unit{margin:0 9px 3px;text-align:right;font-size:11px;font-weight:700;color:#d6cba9}
@media(max-width:359px){.mh-rj-res .hero{gap:12px}.mh-rj-res .hero .mh-win-disc{width:76px;height:76px}.mh-rj-res .hero b{font-size:16px}}.mh-rj-res .hero small{white-space:nowrap}
.mh-rj-grow{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}.mh-rj-grow .top{display:flex;align-items:center;justify-content:space-between;gap:12px}.mh-rj-grow .top>b{font-size:14px;font-weight:900;color:#ffe2a0}.mh-rj-grow .top>strong{text-align:right;font-size:18px;font-weight:900;line-height:1.3;color:#fff6dc;font-variant-numeric:tabular-nums}.mh-rj-grow p{margin-top:4px;font-size:12px;font-weight:700;line-height:1.55;color:#d6cba9}
.mh-win-btn.row.down{outline:2px solid #fda4af;outline-offset:-2px}
/* 味方・敵の能力と、かかっている効果 */
.mh-ud-stat{min-width:0;padding:6px 10px;border:1px solid #5a443d;border-radius:8px;background:#120b0a}.mh-ud-stat .v{overflow-wrap:anywhere;font-size:15px;font-weight:900;line-height:1.3;color:#fff6dc;font-variant-numeric:tabular-nums}.mh-ud-stat small{display:block;font-size:11px;font-weight:700;color:#cdbf9b}
.mh-ud{display:flex;flex-direction:column;gap:10px}.mh-ud>div:last-child{display:flex;min-width:0;flex-direction:column;gap:12px}
/* 初めての案内のボタンは、字が長いので幅いっぱい */
.mh-gd-panel.first>.mhg-plate.wide{width:100%!important;max-width:none!important}
.mh-ud-who{display:flex;align-items:center;gap:14px;margin-bottom:10px;padding:3px}.mh-ud-who b{display:block;overflow-wrap:anywhere;font-size:18px;font-weight:900;line-height:1.3;color:#fff3cf}.mh-ud-who small{display:block;font-size:12px;font-weight:900;color:#a7f3c8}
.mh-ud-row{padding:6px 10px;border:1px solid #5a443d;border-radius:8px;background:#120b0a}.mh-ud-row small{display:block;font-size:11px;font-weight:700;line-height:1.45;color:#d6cba9}
/* 小さい縦の画面(幅320など): 絵を小さくして、数字と技を先に見せる */
@media(orientation:portrait) and (max-height:640px){.mh-scan{gap:8px}.mh-scan-who{gap:5px}.mh-scan-art{height:96px}.mh-scan-art>img{max-height:96px}.mh-scan-who .mh-win-slab{padding:5px 12px}.mh-msheet-box.full .mh-hero-art{width:104px!important;height:104px!important;margin-bottom:4px}}
${rfLowWide(`R .mh-msheet-box.full{max-width:min(900px,100%)}R .mh-msheet-box.full .mh-msheet-hd{min-height:32px;padding:3px 16px}R .mh-msheet-box.full .mh-msheet-bd{padding:7px 12px}R .mh-msheet-box.full .mh-msheet-ft{padding:3px 14px 4px}R .mh-msheet-box.full .mh-msheet-ft .mh-msheet-btn:only-child{min-height:44px;margin-bottom:5px}
R .mh-scan{display:grid;grid-template-columns:184px minmax(0,1fr);gap:12px;align-items:start}R .mh-scan-who{gap:6px}R .mh-scan-art{width:184px;height:112px}R .mh-scan-art>img{max-height:112px}R .mh-scan-who .mh-win-slab{padding:5px 10px}R .mh-scan-acts{grid-template-columns:repeat(2,minmax(0,1fr))}R .mh-scan-acts .mh-win-slab{padding:7px 10px}
R .mh-uq-list{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}R .mh-msheet-box.full .mh-msheet-bd.mh-pick{display:grid;grid-template-columns:minmax(0,38%) minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;padding:0}R .mh-pick>[data-picker-head]{grid-area:1/1;min-height:0;overflow-y:auto;gap:7px;padding:8px 6px 6px 12px}R .mh-pick-chips{gap:5px}R .mh-pick-chips>button{padding:0 8px;font-size:12px}R [data-rfc-window]>div:first-child button.mh-hit-expand{top:6px!important;min-height:36px!important}R .mh-pick:has(>[data-picker-extra]) .mh-pick-note{display:none}R .mh-pick [data-picker-preview]{gap:9px;padding:5px 9px}R .mh-pick [data-picker-preview] :is(b,small){white-space:normal;word-break:auto-phrase;font-size:clamp(11px,1.9vw,14px);line-height:1.3}R .mh-pick>[data-picker-extra]{grid-area:2/1;padding:0 6px 6px 12px}R .mh-pick>[data-picker-body]{grid-area:1/2/-1/3;padding:8px 12px}
R .mh-rj-grow{grid-template-columns:repeat(2,minmax(0,1fr))}R .mh-rj-res{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start;gap:7px 14px}R .mh-rj-res .hero .mh-win-disc{width:60px;height:60px}R .mh-rj-res .dmg{padding:4px}R .mh-rj-res>:is(.hero,.dmg,.open){grid-column:1}R .mh-rj-res>.tbl{grid-column:2;grid-row:1/span 3}R .mh-rj-res>:is(.cap,.mh-win-slab:not(.dmg),[data-raid-jack-expedition]){grid-column:1/-1}R .mh-rj-res>.mh-win-slab .items{grid-template-columns:repeat(5,minmax(0,1fr))}R .mh-pick.mh-rj-top{display:flex!important}R .mh-pick.mh-rj-top .mh-win-tabs{max-width:360px}R .mh-rj-list{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}R .mh-rj-list>:is(:first-child,.gold,.mh-win-note){grid-column:1/-1}R .mh-pick:has(>.mh-rj-rank) .mh-pick-chips{flex:none;flex-wrap:wrap;overflow:visible}R .mh-pick:has(>.mh-rj-rank) .mh-pick-chips>div{flex:0 1 auto;flex-wrap:wrap}R .mh-pick:has(>.mh-rj-rank) .mh-pick-chips>div+div{padding-left:0;border:0}
R .mh-rp-mon{gap:8px;padding:7px 8px}R .mh-rp-mon>.mh-win-disc{width:46px;height:46px}R .mh-rp-mon>.mh-win-btn{min-width:48px;padding:0 6px}R .mh-win-slab.mhs-volume{padding:3px 12px 7px}R .mh-win-slab.mhs-volume>p{margin:5px 2px 0}R .mh-win-slab.mhs-volume>p>b{font-size:14px}R .mh-win-slab.mhs-volume>p>strong{font-size:17px}R .mh-win-slab.mhs-volume button{width:40px;height:36px}R .mh-win-slab.mhs-volume [role=slider]{height:36px}R .mh-ud{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:start}R .mh-rp{display:grid;grid-template-columns:minmax(232px,30%) minmax(0,1fr);align-items:start}R .mh-rp-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(236px,1fr))}R .mh-ex{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);align-items:start}R .mh-win-tabs{margin-bottom:8px}R .mh-win-tabs>button{min-height:36px}
R .mh-wave-list{grid-template-columns:repeat(2,minmax(0,1fr))}R .mh-skill-list{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}R .mh-msheet-box.full .mh-msheet-bd.mh-log-bd{padding:0}R .mh-log-bd li{padding-top:3px;padding-bottom:3px}R .mh-log-bd [data-battle-log-list]{padding-top:5px;padding-bottom:5px}
R .mh-deck{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:8px 18px;align-items:start}R .mh-deck-deck{grid-column:2;grid-row:1/span 2}R .mh-deck-hand,R .mh-deck-graveyard{grid-column:1}R .mh-deck-deck .mh-deck-grid{grid-template-columns:repeat(7,minmax(0,1fr))}R .mh-deck .mh-win-h{margin-bottom:5px}
R .mh-deck-card{aspect-ratio:auto;height:79px;padding:1px 3px 4px}R .mh-deck-ic{margin-top:0;transform:scale(.78);height:27px}R .mh-deck-nm{height:21px}`)}
/* もらった物の行: 磨いた面に、円い石の台の絵 → 名前 → 数 */
${RF_H} .mh-win-item{display:flex;min-height:52px;align-items:center;gap:10px;padding:4px 12px 4px 6px;border:1px solid #47574f;border-radius:10px;background:${RF_POLISH};box-shadow:inset 0 1px 3px #000}
${RF_H}[data-mh-card] .mh-win-item{border-color:#3a516b;background:linear-gradient(#0b1420,#142235)}
.mh-win-item>.pic{display:grid;flex:none;width:44px;height:44px;place-items:center}.mh-win-item>.nm{flex:1;min-width:0;text-align:left;font-size:13px;font-weight:900;line-height:1.3;color:#fff6dc}.mh-win-item>b{flex:none;color:#ffd96a;font-size:17px;font-weight:900;white-space:nowrap;font-variant-numeric:tabular-nums}
@media(max-height:460px){.mh-win-item.mh-win-item{min-height:42px;gap:6px;padding:2px 8px 2px 4px}.mh-win-item>.pic{width:34px;height:34px}.mh-win-item>.pic>*{transform:scale(.8)}.mh-win-item>.nm{font-size:12px}.mh-win-item>b{font-size:14px}}
/* ---- 助手の案内の窓: 画面の下に置く石の窓。助手の顔と吹き出しが主役 ---- */
.mh-msheet.at-bottom{align-items:flex-end;padding:max(10px,var(--mh-sa-top,env(safe-area-inset-top))) max(8px,var(--mh-sa-right,env(safe-area-inset-right))) max(10px,var(--mh-sa-bottom,env(safe-area-inset-bottom))) max(8px,var(--mh-sa-left,env(safe-area-inset-left)))}
.mh-msheet-box.guide{max-width:460px}
.mh-gd-pic{display:block;width:100%;max-height:min(40vh,300px);margin:0 0 10px;border-radius:10px;object-fit:contain}
.mh-gd-talk{display:flex;align-items:flex-end;gap:12px}
.mh-gd-says{display:flex;flex:1;min-width:0;flex-direction:column;gap:8px}
.mh-gd-say{position:relative;padding:11px 13px;border:2px solid var(--who,#f472b6);border-radius:12px;background:#10201b;color:#fff;font-size:14px;font-weight:700;line-height:1.6;text-align:left}
.mh-gd-say:last-child::before{content:"";position:absolute;left:-10px;bottom:16px;border:8px solid transparent;border-left-width:0;border-right-color:var(--who,#f472b6)}
.mh-gd-note{margin:8px 0 0;text-align:center;font-size:11px;font-weight:700;color:#cdbf9b}
.mh-gd-count{display:block;margin-top:1px;font-size:11px;font-weight:700;opacity:.85;font-variant-numeric:tabular-nums}
.mh-msheet-box.guide .mh-msheet-ft{gap:8px}
.mh-msheet-box.guide .mh-msheet-btn{flex:1 1 0;min-height:50px;font-size:16px!important;white-space:nowrap}
/* 画面の上に浮かべる案内の板(バトルのれんしゅう・画面の案内)。光らせた所を残すため、窓(幕つき)にしない */
.mh-gd-panel{padding:12px;border:2px solid #c9963f;border-radius:16px;background:#10201b;color:#fff;box-shadow:0 6px 24px #000c}
${RF_H} .mh-gd-panel{border:3px solid transparent;background:${rfwBox()};box-shadow:0 0 0 2px #0a0d0c,0 10px 28px #000c}
.mh-gd-panel>.mh-gd-talk{margin-bottom:10px}
/* 画面の案内は、光らせた所をなるべく残すため、低い板にする(縦の画面の難易度の札が隠れない高さ) */
.mh-gd-panel.tight{padding:7px 9px 6px}.mh-gd-panel.tight>.mh-gd-talk{gap:10px;margin-bottom:6px;align-items:center}
.mh-gd-panel.tight .mh-gd-say{padding:6px 10px;font-size:13px;line-height:1.45}.mh-gd-panel.tight .mh-gd-say::before{bottom:calc(50% - 8px)}
${RF_H} .mh-gd-panel.tight .mhg-plate${RF_NM}{min-height:44px!important;margin:1px 2px 6px!important}
/* 名前と値の行(数の前後・使う数など)。磨いた面に並べる。大きくしたい行は big */
.mh-win-rows{margin:0;padding:4px 12px;border:1px solid #47574f;border-radius:10px;background:#10201b;box-shadow:inset 0 1px 3px #000}
${RF_H} .mh-win-rows{background:${RF_POLISH}}
.mh-win-rows>div{display:flex;min-height:32px;align-items:center;justify-content:space-between;gap:10px}.mh-win-rows>div+div{border-top:1px solid #ffffff17}
.mh-win-rows dt{min-width:0;font-size:13px;font-weight:700;color:#d6cba9}.mh-win-rows dd{flex:none;margin:0;font-size:14px;font-weight:900;color:#fff6dc;font-variant-numeric:tabular-nums}.mh-win-rows .big dd{font-size:18px;color:#ffd96a}
.mh-win-note{font-size:13px;font-weight:700;line-height:1.6}.mh-win-note.warn{padding:9px 12px;border:1px solid #b3563c;border-radius:10px;background:#3a1610;color:#ffd9c9}.mh-win-err{text-align:center;font-size:13px;font-weight:900;color:#ff9d8a}
/* 縦は1列、低い横の画面は左右2列(左 = 選ぶ所・右 = 結果)。決めるボタンと結果の数が、送らずに同時に見える */
.mh-win-cols{display:flex;flex-direction:column;gap:12px}.mh-win-cols>div{display:flex;min-width:0;flex-direction:column;gap:10px}
@media(max-height:460px) and (min-width:520px){.mh-win-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:start}}
@media(max-width:460px) and (min-height:520px){[data-mh-view-rotation="true"] .mh-win-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:start}}
/* 選ぶ行(助手・時刻の形など): 磨いた面。選択中は黄のふち */
.mh-win-pick{display:flex;width:100%;min-height:72px;align-items:center;gap:10px;padding:8px 12px;border:2px solid #47574f;border-radius:12px;background:#10201b;box-shadow:inset 0 1px 3px #000,0 3px 0 #0a0d0c;color:#fff6dc;text-align:left}
.mh-win-pick.center{min-height:62px;justify-content:center;text-align:center}
.mh-win-pick.off{opacity:.72;box-shadow:inset 0 1px 3px #000}
button.mh-win-pick:active{transform:translateY(2px);box-shadow:inset 0 1px 3px #000,0 1px 0 #0a0d0c}
.mh-win-pick[aria-pressed=true]{border-color:#fde047;background:#2a3b1f}
${RF_H} .mh-win-pick{background:${RF_POLISH}}
/* 新しい助手の紹介: 話している助手を明るく大きく */
.mh-gd-cast{display:flex;align-items:flex-end;justify-content:center;gap:12px;margin-bottom:10px}
.mh-gd-cast>span{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px;font-weight:900;color:#8fa39a;opacity:.4;transform:scale(.86);transition:opacity .18s,transform .18s}
.mh-gd-cast>span.on{opacity:1;transform:none;color:var(--who)}
.mh-gd-say.solo::before{display:none}
${RF_H} .mh-msheet.rf[data-stone=violet] .mh-win-pick{border-color:#5a4d92;background:linear-gradient(#0008,#0000 50%),#1b1338}
${RF_H} .mh-msheet.rf[data-stone=violet] .mh-win-pick[aria-pressed=true]{border-color:#fde047;background:${rfStone('#7a6cb8', 60, 0, '#0000')}}
@media(max-height:460px){.mh-msheet.at-bottom .mh-msheet-box.guide{max-width:min(680px,100%)}.mh-gd-say{padding:8px 11px;font-size:13px;line-height:1.5}.mh-msheet-box.guide .mh-msheet-btn{min-height:44px}.mh-msheet-box.guide.pic .mh-msheet-bd{display:grid;grid-template-columns:minmax(0,38%) minmax(0,1fr);column-gap:14px;align-items:center}.mh-gd-pic{margin:0;max-height:54vh}}
@media(max-width:359px){.mh-gd-talk{gap:9px}.mh-gd-say{padding:9px 10px;font-size:13px}.mh-msheet-box.guide .mh-msheet-btn{padding:0 6px}}
`;
// 案内の文。名前・日時・曲名・数と単位で割らない部品で折る(2026-11-28 総点検)
//   「♪」「☆」「♡」だけが行の頭に来ないよう、前の言葉へくっつける
//   keep … 途中で割らない言葉(フレンドの名前「テスト2さん」など、決まった言葉でない物)
const assistantGuideText = (text, keep = []) => {
  if (typeof text !== 'string' || typeof xmasNovelWrapPlan !== 'function') return bubbleWrap(text);
  const plan = xmasNovelWrapPlan(text).map((p) => ({ ...p }));
  for (let i = 1; i < plan.length; i += 1) {
    const m = plan[i - 1].space ? null : /^[♪☆★♡♥]+/.exec(plan[i].t);
    if (m) { plan[i - 1].t += m[0]; plan[i].t = plan[i].t.slice(m[0].length); }
  }
  // 「ごほうび|がたまる」のように、助詞の「が」「を」だけが行の頭に来ないよう、前の言葉へ付ける(「がんばる」「がっつり」などの言葉の頭は動かさない)
  for (let i = 1; i < plan.length; i += 1) {
    if (plan[i - 1].space || !/[ぁ-んァ-ヶー一-龠々〇]$/.test(plan[i - 1].t) || !/^(?:を|が(?![んっちまい]))/.test(plan[i].t)) continue;
    plan[i - 1].t += plan[i].t[0]; plan[i].t = plan[i].t.slice(1);
  }
  const spans = keep.filter((x) => x && x.length <= 12).flatMap((x) => { const out = []; for (let at = text.indexOf(x); at >= 0; at = text.indexOf(x, at + x.length)) out.push([at, at + x.length]); return out; });
  const list = []; let pos = 0;
  for (const p of plan) { // 言葉の中の切れ目は、前の切れ端とつなぐ
    const last = list[list.length - 1];
    if (last && spans.some(([from, to]) => pos > from && pos < to)) list[list.length - 1] = { t: last.t + p.t, keep: true, space: false }; else list.push(p);
    pos += p.t.length;
  }
  return <>{list.filter((p) => p.t).map((p, i, all) => <React.Fragment key={i}>{i > 0 && !p.space && !all[i - 1].space && <wbr/>}{p.keep ? <span style={{ whiteSpace: 'nowrap' }}>{p.t}</span> : p.t}</React.Fragment>)}</>;
};
// 文を、渡した切れ目だけで折る(「マスモン|がいなくなります」のような変な折れ方をさせない)。1つの切れ端は15字くらいまで
const winWords = (...words) => words.map((t, i) => <span key={i} className="inline-block">{t}</span>);
// 名前と値の行。rows … [名前, 値, 大きくするか] の並び(偽の物は飛ばす)
const WinRows = ({ rows }) => <dl className="mh-win-rows">{rows.filter(Boolean).map(([name, value, big]) => <div key={name} className={big ? 'big' : ''}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>;
// 助手の案内の窓。
//   who / expression … 話す助手と表情 / title・count … 題と「1 / 3」/ say … 吹き出し1つの中身 / says … 吹き出しを何個も出す時の並び(文の切れ端の並びを渡さない)
//   image … 案内の絵 / note … 下の1行の注 / head・children … 吹き出しの上・下に足す物(一覧など)
//   actions … 足のボタン [{ label, kind: '' | 'go' | 'danger', onClick, back, props }]。控えが左・主が右の順で渡す
const AssistantGuideSheet = ({ who, expression = 'happy', title = null, label = '', count = '', say = null, says = null, image = null, imageAlt = '', note = '', head = null, children = null, actions = [], zIndex = 75000, dataProps = null }) => {
  const low = typeof window !== 'undefined' && (window.innerWidth < 360 || window.innerHeight < 460);
  const [picOk, setPicOk] = React.useState(true);
  React.useEffect(() => { setPicOk(true); }, [image]);
  const lines = (says || [say]).filter((x) => x != null && x !== '');
  const showPic = !!image && picOk;
  return (
    <ModalSheet place="bottom" size={`guide${showPic ? ' pic' : ''}`} label={label} zIndex={zIndex} dataProps={dataProps}
      title={title == null ? null : <>{title}{count ? <small className="mh-gd-count">{count}</small> : null}</>}
      footer={<>{actions.filter(Boolean).map((a, i) => <ModalSheetButton key={i} kind={a.kind || ''} back={!!a.back} disabled={!!a.disabled} onClick={a.onClick} {...(a.props || {})}>{a.label}</ModalSheetButton>)}</>}>
      {/* 絵が読めなかったら黙って消す(壊れた画像のアイコンを残さない) */}
      {showPic && <img data-update-notice-image src={image} alt={imageAlt} onError={() => setPicOk(false)} decoding="async" className="mh-gd-pic"/>}
      <div>
        {head}
        {lines.length > 0 && <div className="mh-gd-talk" style={{ '--who': who ? who.accent : undefined }}>
          {who && <AssistantFace who={who} size={low ? 64 : 88} accent={who.accent} expression={expression}/>}
          <div className="mh-gd-says">{lines.map((line, i) => <div key={i} className="mh-gd-say" style={bubbleWrapStyle()}>{line}</div>)}</div>
        </div>}
        {children}
        {note ? <p className="mh-gd-note">{note}</p> : null}
      </div>
    </ModalSheet>
  );
};
// 新しい助手の紹介(きき・ももすけ)。何人かで話すので、顔を並べて話している助手だけを明るくする。窓の外・中のどこを押しても次へ
//   script … [{ who, e, t }] / onStep(次の番号) / onDone … 見たことにする(スキップも同じ)
const AssistantIntroSheet = ({ label, script, step, onStep, onDone }) => {
  const low = typeof window !== 'undefined' && window.innerHeight < 460;
  const line = script[step], speaker = assistantById(line.who), last = step === script.length - 1;
  // 顔を並べるのは、この台本に出てくる助手だけ(まだ登場していない助手を映さない)
  const cast=ASSISTANT_LIST.filter(who=>script.some((l) => l.who === who.id));
  const next = () => { if (last) onDone(); else onStep(step + 1); };
  return (
    <ModalSheet place="bottom" size="guide" label={label} zIndex={77000} onClose={next} title={<>新しい助手<small className="mh-gd-count">{step + 1} / {script.length}</small></>}
      footer={<>{!last && <ModalSheetButton onClick={onDone}>スキップ</ModalSheetButton>}<ModalSheetButton kind={last ? '' : 'go'} onClick={next}>{last ? '閉じる' : '次へ'}</ModalSheetButton></>}>
      <div onClick={next} style={{ '--who': speaker.accent }}>
        <div className="mh-gd-cast">{cast.map((who) => { const on = who.id === line.who; return <span key={who.id} className={on ? 'on' : ''}><AssistantFace who={who} size={low ? 44 : on ? 84 : 64} accent={who.accent} expression={on ? line.e : 'normal'}/>{who.name}</span>; })}</div>
        <div className="mh-gd-say solo" style={bubbleWrapStyle()}>{assistantGuideText(line.t)}</div>
      </div>
    </ModalSheet>
  );
};
