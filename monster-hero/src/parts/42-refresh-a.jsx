// 全画面の一新 A組: 窓・設定・ヘルプ・お知らせ・マーケットの残り(2026-12-22)。素材の部品は 42-refresh-stone.jsx。
// ・ヘルプ = 石板の並ぶ書庫。行の頭の番号は、小さな円い石に彫る / 設定 = 行の頭の絵文字を、円盤石に彫った印に替える
// ・古い形の窓(.mh-title-dialog。音量・BGM・お知らせ・データ引き継ぎなど)も、共通の窓と同じ石の額に
const refreshACss = () => `
/* ---- 大きい札: 石の模様を広い面に敷くと布のように見えるので、面は磨いた石・縁だけ石にする ---- */
${RF_H} .mh-panel.mh-panel{border:5px solid transparent;border-radius:14px;background:linear-gradient(#14241eF2,#101c18F2) padding-box,linear-gradient(180deg,#ffffff4d,#0000 40%,#0005) border-box,var(--rf-st) 0 0/240px border-box,linear-gradient(#6f877b,#6f877b) border-box;box-shadow:inset 0 0 0 1.5px #0a0d0c,0 0 0 1px #0a0d0c,0 5px 8px #0007}
${RF_H} .mh-panel>:not(:first-child).border-t{border-color:#e0ad4540}
/* ---- 設定の行 ---- */
${RF_H} [data-settings-link]{border:2px solid transparent;border-radius:12px;background:${rfStone('#3f5d52', 30, 0, RF_IRON)};box-shadow:0 0 0 1px #0a0d0c,0 4px 0 1px #1d2a25;transition:transform 60ms ease-out}
${RF_H} [data-settings-link]:nth-of-type(3n+2){background-position:0 0,130px 60px,0 0,0 0}${RF_H} [data-settings-link]:nth-of-type(3n){background-position:0 0,220px 110px,0 0,0 0}
${RF_H} [data-settings-link]:enabled:active{transform:translateY(3px);box-shadow:0 0 0 1px #0a0d0c}
.mhr-item{position:relative;display:flex;box-sizing:border-box;width:100%;height:100%;aspect-ratio:1;align-items:center;justify-content:center;border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,var(--g) 30%,#0b1512cc),#0b151299 76%,#0b151240 82%,#0000),url("images/disc-icons/stone-base.png") 50% 50%/116% no-repeat;box-shadow:0 0 0 1.5px #0a0d0c}
.mhr-item>svg{width:56%;height:56%;color:var(--g);stroke-width:1.2;filter:drop-shadow(0 1.5px 0 #000b)}
.mhr-item>i{position:absolute;left:0;right:0;bottom:9%;display:flex;justify-content:center;gap:3%}.mhr-item>i>b{width:7%;aspect-ratio:1;border-radius:50%;background:var(--g);box-shadow:0 0 0 1px #0a0d0c}
.mhr-item.is-row{flex:none;width:42px;height:42px}.mhr-item.is-head{flex:none;width:56px;height:56px}
/* 画面テーマの選ぶボタン: 選んでいる = 明るい石 + 金の縁 / ほか = 沈んだ石。指で押しやすい高さに */
${RF_H} [data-screen-theme-picker] .mh-theme-chips{gap:8px 6px}
${RF_H} [data-screen-theme-picker] .mh-theme-chips>button{min-height:50px;padding:0;font-size:clamp(11px,3.1vw,13px);letter-spacing:-.03em;border:2px solid transparent;border-radius:11px;color:#e9e2cd;background:${rfStone('#2c4039', 30, 20, RF_IRON)};box-shadow:0 0 0 1px #0a0d0c,0 3px 0 1px #14201b}
${RF_H} [data-screen-theme-picker] .mh-theme-chips>button[aria-pressed="true"]{border-width:3px;color:#fff3c4;background:${rfStone('#5e8274', 30, 20, RF_GOLD)};box-shadow:0 0 0 1px #0a0d0c,0 3px 0 1px #6b4a14;text-shadow:0 1px 1px #000,0 0 8px #ffd96a99}
@media(orientation:landscape) and (max-height:520px){${RF_H} [data-screen-theme-picker] .mh-theme-chips[data-screen-theme-chips]>button{min-height:44px;font-size:11px;letter-spacing:-.07em}}
${RF_H} [data-screen-theme-picker] .mh-theme-chips>button:active{transform:translateY(2px)}
.mhr-seal{display:inline-flex;flex:none;width:44px;height:44px;align-items:center;justify-content:center;border-radius:50%;background:url("images/disc-icons/stone-base.png") 50% 50%/116% no-repeat;box-shadow:inset 0 0 0 20px #0b151275,0 0 0 1.5px #e0ad45,0 2px 3px #000a}
/* ---- 古い形の窓 ---- */
${RF_H} .mh-title-modal{background:#050d0aeb}
${RF_H} .mh-title-dialog{border:3px solid transparent;border-radius:16px;background:linear-gradient(#14231ef0,#101c18f0) padding-box,var(--rf-st) 0 0/240px padding-box,linear-gradient(#2d4a40,#2d4a40) padding-box,${RF_GOLD};color:#fff6dc;box-shadow:0 0 0 2px #0a0d0c,0 16px 40px #000c}
${RF_H} .mh-title-dialog>.mh-dialog-head{margin:-18px -18px 0;padding:10px 16px;background:${rfStone('#2f5247', 60, 0, '#0000')};border-bottom:2px solid #e0ad45}
${RF_H} .mh-title-dialog--changelog>.mh-dialog-head{margin:0}
${RF_H} .mh-dialog-head h3{font-size:16px;${RF_CARVE}}
${RF_H} .mh-dialog-choice{border:2px solid transparent;border-radius:12px;background:${rfStone('#3f5d52', 30, 0, RF_IRON)};color:#fff6dc;box-shadow:0 0 0 1px #0a0d0c,0 3px 0 1px #1d2a25}
${RF_H} .mh-title-dialog .mh-dialog-close.mh-dialog-close{border:2px solid transparent;border-radius:10px;color:#fff6dc;background:${rfStone('#587568', 150, 40)};${RF_CARVE};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_H} .mh-title-dialog .mh-dialog-close.mh-dialog-close:active{transform:translateY(3px);box-shadow:0 0 0 1.5px #0a0d0c}
${RF_H} .mh-title-dialog select{border:1px solid #5d7168;border-radius:9px;background:#0b1512;color:#fff6dc}
${RF_H} .mh-title-dialog .bg-\\[\\#0f172a\\]{background:#101c18;border-color:#e0ad4540}
${RF_H} .mh-title-dialog button.bg-indigo-600,${RF_H} .mh-title-dialog button[aria-label$="を試聴"]{border:2px solid transparent;background:${rfStone('#587568', 150, 40)};${RF_CARVE};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_H} .mh-title-dialog button.bg-indigo-600[aria-pressed="true"],${RF_H} .mh-title-dialog button.bg-indigo-600[aria-selected="true"]{border-width:3px;color:#ffe9a0;background:${rfStone('#5e8274', 90, 30)};text-shadow:0 0 7px #ffb52e,0 -1px 1px #000}
/* 2〜3択: 選んでいる方は、明るい石 + 太い金の縁 */
${RF_H} .mhg-seg${RF_NM}{gap:5px}
${RF_H} .mhg-seg${RF_NM}>button{margin:0;border:0;border-radius:9px!important;color:#9fb0a6;background:linear-gradient(#0006,#0000 45%),#1a2723;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #47574f}
${RF_H} .mhg-seg${RF_NM}>button[aria-pressed="true"]{border:3px solid transparent;transform:none;color:#ffe9a0;background:${rfStone('#5e8274', 90, 30)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #5a3d12;text-shadow:0 0 7px #ffb52e,0 -1px 1px #000,0 1px 2px #000}
/* お知らせ(更新履歴) */
${RF_H} .mh-title-dialog--changelog>.mh-changelog-tabs{gap:8px;padding:0;border:0;background:none}
${RF_H} .mh-title-dialog--changelog>.mh-changelog-tabs button{border-radius:9px;color:#9fb0a6;background:linear-gradient(#0006,#0000 45%),#1a2723;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #47574f}
${RF_H} .mh-title-dialog--changelog>.mh-changelog-tabs button.active{border:3px solid transparent;color:#ffe9a0;background:${rfStone('#5e8274', 90, 30)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #5a3d12;text-shadow:0 0 7px #ffb52e,0 -1px 1px #000}
${RF_H} .mh-title-dialog--changelog>.mh-changelog-list{border-color:#e0ad4540}
${RF_H} .mh-title-dialog--changelog .mh-changelog-day{background:#132620;border-color:#e0ad4540;color:#ffd96a;font-size:13px;font-weight:900}
${RF_H} .mh-title-dialog--changelog .mh-changelog-list article{border:2px solid transparent;border-radius:12px;background:linear-gradient(#16251f,#101b17) padding-box,${RF_IRON};box-shadow:0 0 0 1px #0a0d0c,0 4px 6px #0007}
${RF_H} .mh-title-dialog--changelog .mh-changelog-list article.unread{background:linear-gradient(#1f3129,#15231d) padding-box,${RF_GOLD};box-shadow:0 0 0 1px #0a0d0c,0 4px 6px #0007}
${RF_H} .mh-title-dialog--changelog .mh-changelog-peek{color:#cdd8cb}
/* ---- ヘルプ ---- */
${RF_H} [data-mh-help]{background:radial-gradient(120% 40% at 50% 0,#3c6a5a8c,#0000 70%),linear-gradient(#0f1f1a99,#0a1512c7),var(--rf-st) 0 0/240px,#14271f!important}
${RF_H} [data-mh-help]>header{border-width:0 0 3px;border-style:solid;border-color:#e0ad45;background:${rfStone('#24423a', 40, 10, '#0000')}!important;box-shadow:0 1px 0 #6b430f,0 5px 9px #0008}
${RF_H} [data-mh-help]>header h2{${RF_CARVE}}
${RF_H} [data-mh-help] [data-mh-help-back]{color:#cdbf9b}
${RF_H} [data-mh-help]>:not(header){background-color:transparent!important;border-color:transparent}
${RF_H} [data-mh-help] .mhg-tap{border:2px solid transparent;border-radius:12px;background:${rfStone('#3f5d52', 30, 0, RF_IRON)};box-shadow:0 0 0 1px #0a0d0c,0 4px 0 1px #1d2a25;margin-bottom:5px}
${RF_H} [data-mh-help] .mhg-tap:nth-child(3n+2){background-position:0 0,130px 60px,0 0,0 0}${RF_H} [data-mh-help] .mhg-tap:nth-child(3n){background-position:0 0,220px 110px,0 0,0 0}
${RF_H} [data-mh-help] .mhg-tap:active{transform:translateY(3px);box-shadow:0 0 0 1px #0a0d0c}
${RF_H} [data-mh-help] .mhg-tap:has(img){border-width:3px;background:${rfStone('#4a665b', 30, 0)};box-shadow:0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #3b2a12}
${RF_H} [data-mh-help] .mhg-tap:has(img)>span:first-child{border-radius:8px 8px 0 0}
${RF_H} [data-mh-help] .mhg-tap .text-white{${RF_CARVE}}
/* 番号は、小さな円い石に彫る */
${RF_H} [data-mh-help] [data-help-topic]>span:first-child{display:flex;width:30px;height:30px;margin:0 8px 0 7px;align-items:center;justify-content:center;border-radius:50%;background:#0b1512;box-shadow:inset 0 1px 3px #000,0 0 0 1.5px var(--tap-mark,#e0ad45);color:#ffe9a0;font-size:12px}
${RF_H} [data-mh-help] [data-help-topic-group]{font-size:13px;padding-bottom:4px}
${RF_H} [data-mh-help] :is(.border-slate-700,.border-slate-800).bg-slate-900:not(.mhg-tap),${RF_H} [data-mh-help] .rounded-2xl.border:not(.mhg-tap):not([data-assistant-bubble] *){border:2px solid transparent;background:linear-gradient(#16251f,#101b17) padding-box,${RF_IRON};box-shadow:0 0 0 1px #0a0d0c,0 4px 6px #0007}
/* ---- 店の品物の名前: 語の途中で割れた「スキップ・序チケット」を直す(名前の切れ目ごとの部品を、横に並べない) ---- */
${RF_H} [data-market-row-card]>div>div[data-market-name-text]{display:grid;place-items:center}
@media(max-width:359px){${RF_H} [data-market-row-card] .mh-market-buybtn.mh-market-buybtn{gap:2px;font-size:13px;letter-spacing:-.05em}}
${RF_H} [data-market-row-card] span[data-market-name-text]{display:inline;min-height:0}
${rfLand(`R .mh-title-dialog--changelog{padding:0!important}
R [data-market-row-card]>div>div[data-market-name-text]{min-height:21px;line-height:1.05;white-space:normal}R [data-market-row-card]::before{top:52px}R [data-market-row-card]>span:not([data-market-ribbon]){height:57px}R [data-market-row-card]>span>:is(button,div){width:52px;height:52px}
R [data-settings-hero]{display:none}R [data-mh-screen]:has([data-settings-hero])::after{content:"";grid-column:1;align-self:start;height:clamp(60px,31vh,124px);border-radius:12px;background:linear-gradient(#0000 60%,#0a1512b3),url("images/home-refresh/home/settings-desk.webp") 88% 0/cover;box-shadow:0 0 0 2px #e0ad45,0 0 0 5px #6f857a,0 0 0 6.5px #0a0d0c;margin:8px 8px 10px}`)}
`;
