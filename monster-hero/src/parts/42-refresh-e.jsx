// 全画面の一新 E組: モンヒロバトルの途中の画面(2026-12-22)。素材の部品は 42-refresh-stone.jsx。
// ・勇者モン選び = 闘技場の石の壁に、1体ずつ円盤石の前へ立たせる(一覧と同じ札)
// ・供モン・位置・トレーニング・教え・WAVE の結果は、共通の飾り(.mh-ph-*。70-bootstrap.jsx)でできている。ここで石に替えると全部そろう
// ・画面の識別色(--ph)と、選ぶ枠の種類の色(--mh-rc)はそのまま使う。石の色に混ぜるだけ
const RF_ROCK = 'linear-gradient(#1d141299,#120c0bc7),var(--rf-st,none) 0 0/240px,#291b18';
const RF_BROWN_POLISH = 'linear-gradient(#120b0a,#1e1412)';
const refreshECss = () => `
/* ---- 地: 闘技場の岩。上から、その画面の色の光が落ちる ---- */
${RF_H} .mh-ph-bg{background:radial-gradient(110% 42% at 50% 0,rgba(var(--ph,243,176,90),.34),#0000 72%),${RF_ROCK}!important}
${RF_H} .mh-ph-title{background:none!important;color:#ffe9a0!important;font-style:normal;letter-spacing:.04em;filter:none;text-shadow:0 -1.5px 1px #000,0 2px 2px #000a,0 0 10px #ffb52e80}
${RF_H} .mh-ph-plate{border:2px solid transparent;border-radius:9px;padding:3px 12px;font-size:11px;letter-spacing:.06em;color:#fff1c8;background:${rfStone('#5a3a30', 30, 20)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3a2208;text-shadow:0 1px 2px #000}
${RF_H} .mh-ph-panel{border:4px solid transparent!important;border-radius:13px;background:linear-gradient(#1b1311F2,#241815F2) padding-box,linear-gradient(180deg,#ffffff40,#0000 40%,#0006) border-box,var(--rf-st,none) 0 0/240px border-box,linear-gradient(#93817a,#93817a) border-box!important;box-shadow:inset 0 0 0 1.5px #0a0d0c,0 0 0 1px #0a0d0c,0 3px 0 1px #3a2c27}
${RF_H} .mh-ph-panel-label{color:#f0d49a!important;font-size:11px!important;letter-spacing:.04em}
${RF_H} .mh-ph-cell{background:${RF_BROWN_POLISH}!important;box-shadow:inset 0 1px 3px #000,0 0 0 1px #5a443d}
/* ---- 選ぶ枠 = 種類の色が染みた石の板。選んでいる枠は金の太い縁と光 ---- */
${RF_H} .mh-ph-frame{--mh-face:color-mix(in srgb,rgb(var(--mh-rc,150,120,100)) 24%,#33271f);border:3px solid transparent!important;background:radial-gradient(80% 60% at 50% 30%,#0000,#0007) padding-box,linear-gradient(180deg,#ffffff30,#fff0 22%,#0000 60%,#0006) padding-box,var(--rf-st,none) 0 0/240px padding-box,linear-gradient(var(--mh-face),var(--mh-face)) padding-box,linear-gradient(#b3a299,#5a4840) border-box!important;box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #241815!important}
${RF_H} .mh-ph-frame:nth-child(2n){background-position:0 0,0 0,120px 60px,0 0,0 0!important}
${RF_H} .mh-ph-frame[data-ph-on]{--mh-face:color-mix(in srgb,rgb(var(--mh-rc,150,120,100)) 40%,#3a2c24);background:radial-gradient(90% 70% at 50% 26%,rgba(var(--mh-rc2,255,230,170),.26),#0000) padding-box,linear-gradient(180deg,#ffffff40,#fff0 22%,#0000 64%,#0005) padding-box,var(--rf-st,none) 0 0/240px padding-box,linear-gradient(var(--mh-face),var(--mh-face)) padding-box,${RF_GOLD}!important;box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #6b430f,0 0 14px 1px #ffb52eb0!important}
${RF_H} .mh-ph-sparkle{display:none}
${RF_H} .mh-ph-medal{border:0!important;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat!important;box-shadow:0 0 0 2px #e0ad45,0 3px 4px 1px #000a!important}
/* ---- ボタン ---- */
${RF_H} .mh-ph-btn-gold{border:3px solid transparent!important;color:#2f1b02!important;background:${rfStone('#e2b048', 20, 70)}!important;text-shadow:0 1px 0 #fff6;box-shadow:0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #6b430f!important}
${RF_H} .mh-ph-btn-gold::after{display:none}
${RF_H} .mh-ph-btn{border:2px solid transparent!important;color:#fff6dc!important;background:${rfStone('#587568', 150, 40)}!important;box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12!important;${RF_CARVE}}
${RF_H} .mh-ph-btn-off{border:0!important;color:#8d8580!important;background:#2e2826!important;box-shadow:inset 0 0 0 1px #4a403c!important;text-shadow:none}
${RF_H} :is(.mh-ph-btn-gold,.mh-ph-btn):enabled:active{transform:translateY(3px)}
/* ---- いまどこか(強化フェーズの並び) ---- */
${RF_H} :is(.mh-ph-step-now,.mh-ph-step-todo){border-radius:7px!important;padding:3px 7px!important;font-size:11px!important}
${RF_H} .mh-ph-step-now{border:2px solid transparent!important;color:#ffe9a0!important;background:${rfStone('#5e8274', 60, 90)}!important;box-shadow:0 0 0 1px #0a0d0c,0 2px 0 1px #5a3d12!important;text-shadow:0 0 6px #ffb52e,0 1px 2px #000}
${RF_H} .mh-ph-step-todo{border:0!important;color:#b9aaa0!important;background:linear-gradient(#0006,#0000 45%),#261a18!important;box-shadow:inset 0 2px 3px #000a,0 0 0 1px #574640}
/* ---- 立つモンスターの後ろ: 回る輪と魔法陣の代わりに、円盤石 ---- */
${RF_H} [data-pick-hero] .mh-ph-rune{width:116%;height:auto;aspect-ratio:1;left:-8%;top:-4%;margin:0;animation:none!important;filter:none;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat;box-shadow:0 0 0 3px #e0ad45,0 0 18px 2px rgba(var(--ph,243,176,90),.6),0 6px 8px #000b}
${RF_H} [data-pick-hero] .mh-ph-floor{display:none}
/* ---- 場面の切り替わりの帯: 石の帯に彫った字 ---- */
${RF_H} .mh-banner-band{background:linear-gradient(90deg,#120c0b,#0000 16% 84%,#120c0b),${rfStone('#4a2b25', 40, 10, '#0000')};border:0;box-shadow:inset 0 3px 0 #e0ad45,inset 0 -3px 0 #e0ad45,inset 0 5px 0 #0a0d0c80}
${RF_H} .mh-banner-title{background:none;-webkit-text-fill-color:currentColor;color:#ffe9a0;font-style:normal;filter:none;text-shadow:0 -1.5px 1px #000,0 2px 2px #000a,0 0 12px #ffb52e99}
${RF_H} .mh-banner-sub{font-size:12px;letter-spacing:.12em;color:#fff1d2;text-shadow:0 1px 2px #000}
/* ---- 供モン選び: 頭は勇者モン選びと同じ戻る。候補も円盤石の前に立つ ---- */
${RF_H} [data-pick-screen="ally"]>[data-pick-head]>button{min-height:44px;padding:0 12px 0 6px;border:2px solid transparent;border-radius:11px;color:#fff6dc;background:${rfStone('#587568', 150, 40)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_H} [data-ph-kind="ally"]>div:has(>.w-12){display:flex;width:80px;height:80px;align-items:center;justify-content:center;border-radius:50%;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat;box-shadow:0 0 0 2px #e0ad45,0 4px 5px 1px #000a}
${RF_H} [data-ph-kind="ally"]>div>.w-12{width:74px;height:74px;border:0;overflow:visible;border-radius:0;filter:drop-shadow(0 3px 2px #000a)}
${RF_H} [data-ph-kind="ally"]>div>.w-12>:is(img,canvas){object-fit:contain!important}
${RF_H} .mh-ph-bg .text-slate-500,${RF_H} .mh-ph-bg .text-slate-400{color:#cbb8a6}${RF_H} .mh-ph-bg .text-slate-600{color:#a89686}${RF_H} .mh-ph-bg .text-slate-700{color:#8f8074}
/* ---- WAVE の結果 ---- */
${RF_H} [data-wave-result]>button{border:3px solid transparent!important;border-radius:14px!important;color:#2f1b02!important;background:${rfStone('#e2b048', 20, 70)}!important;text-shadow:0 1px 0 #fff6;box-shadow:0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #6b430f!important}
${RF_H} [data-wave-result]>button:enabled:active{transform:translateY(3px)}
${RF_H} [data-wave-result-rows]>.bg-indigo-950\\/60{border:0;background:${RF_BROWN_POLISH};box-shadow:inset 0 1px 3px #000,0 0 0 1px #5a443d}
${RF_H} [data-wave-result-rows] .text-indigo-200{color:#f0dcc0}${RF_H} [data-wave-result-rows] .text-indigo-400{color:#ffd96a}${RF_H} [data-wave-result-rows] .text-indigo-300{color:#d9c8ff}
${RF_H} [data-wave-result-rows] .bg-indigo-600\\/40{border:0;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat}
${RF_H} [data-wave-result-rows] .border-white\\/10{border-color:#5a443d}
/* ---- 仲間になった・カードを覚えた: 輪の代わりに円盤石へ ---- */
${RF_H} .mh-ph-rune{animation:none!important;filter:none;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat;box-shadow:0 0 0 3px #e0ad45,0 0 18px 2px rgba(var(--ph,243,176,90),.55),0 6px 8px #000b;width:112%;height:112%;margin:-55% 0 0 -56%}
${RF_H} .mh-ph-floor{display:none}
${RF_H} .mh-ph-medal{border-radius:50%!important}
${RF_H} .mh-ph-rune~.mh-ph-medal{background:none!important;box-shadow:none!important}
/* ---- 助手の説明の窓 ---- */
${RF_H} [data-assistant-help-sheet] button.w-full{border:2px solid transparent!important;border-radius:12px;color:#fff6dc!important;background:${rfStone('#587568', 150, 40)}!important;box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12;${RF_CARVE}}
${RF_H} [data-assistant-help-sheet]>div{border:5px solid transparent!important;border-bottom:0!important;background:linear-gradient(#14241e,#101c18) padding-box,linear-gradient(180deg,#ffffff4d,#0000 40%,#0005) border-box,var(--rf-st) 0 0/240px border-box,linear-gradient(#6f877b,#6f877b) border-box;box-shadow:inset 0 0 0 1.5px #e0ad45,0 0 0 1.5px #0a0d0c}
/* ---- ランキング: 1人ずつ石の札。1〜3位は、縁と順位の石を金・銀・銅に ---- */
${RF_H} .mhbs-screen [data-ranking-kind]{border:2px solid transparent;border-radius:12px;background:${rfStone('#46312a', 30, 10, 'linear-gradient(#8d7a70,#463731) border-box')};box-shadow:0 0 0 1px #0a0d0c,0 3px 0 1px #1d1411}
/* モンスター名を省略せず、総合力では絆Lvを名前の下に。絵と詳細ボタンの高さは両一覧で共通 */
${RF_H} .mhbs-screen [data-ranking-kind] :is([data-bond-detail],[data-power-detail]){grid-area:1/3/3/4;min-height:44px;padding-inline:8px}
${RF_H} .mhbs-screen [data-ranking-kind] div:has(>[data-ranking-soul-badge]){display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:0 4px}
${RF_H} .mhbs-screen [data-ranking-kind] [data-ranking-soul-badge]{grid-area:1/1/3/2}
${RF_H} .mhbs-screen [data-ranking-kind] [data-ranking-soul-badge]+b{font-size:11px;white-space:normal}
${RF_H} .mhbs-screen [data-ranking-kind="bond"] [data-ranking-soul-badge]+b{grid-row:1/3}
${RF_H} .mhbs-screen [data-ranking-kind="power"] :is(strong>span:first-child,b+span){font-size:11px}
${RF_H} .mhbs-screen [data-ranking-kind]:nth-child(2n){background-position:0 0,140px 50px,0 0,0 0}
${RF_H} .mhbs-screen [data-ranking-kind] .w-7.h-7.font-black{width:32px;height:32px;border:2px solid transparent;font-size:14px;color:#f0dcc0;background:${RF_BROWN_POLISH} padding-box,linear-gradient(#8d7a70,#463731) border-box;text-shadow:0 1px 1px #000}
${[['bg-amber-500', '#e2b048', RF_GOLD, '#2f1b02'], ['bg-slate-300', '#b9c2c8', 'linear-gradient(160deg,#fff,#9aa6ad 40%,#5d686e 60%,#e6edf0) border-box', '#1c2226'], ['bg-orange-600', '#b9713c', 'linear-gradient(160deg,#ffd9b0,#b06a34 40%,#6b3a18 60%,#f0b07c) border-box', '#2a1204']].map(([k, face, rim, ink]) => `${RF_H} .mhbs-screen [data-ranking-kind]:has(.w-7.${k}){border-width:3px;background:${rfStone('#5b4036', 30, 10, rim)}}${RF_H} .mhbs-screen [data-ranking-kind] .w-7.h-7.font-black.${k}{color:${ink};background:${rfStone(face, 20, 10, rim)};text-shadow:0 1px 0 #fff6}`).join('\n')}
${RF_H} .mhbs-screen [data-ranking-kind] .text-indigo-300{color:#ffd96a}${RF_H} .mhbs-screen [data-ranking-kind] .text-white{color:#fff6e2;text-shadow:0 1px 2px #000}
${RF_H} .mhbs-screen [data-ranking-kind] .bg-black\\/30,${RF_H} .mhbs-screen [data-ranking-kind] .bg-black\\/20{background:${RF_BROWN_POLISH};box-shadow:inset 0 1px 3px #000}
${RF_H} .mhbs-screen [data-ranking-kind] .rounded-full>.bg-slate-800{font-size:0;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat}
${RF_H} .mhbs-screen [data-ranking-kind] button{min-height:32px;padding:0 11px;border:2px solid transparent;border-radius:9px;color:#fff6dc;font-size:11px;background:${rfStone('#587568', 150, 40)};box-shadow:0 0 0 1px #0a0d0c,0 2px 0 1px #3b2a12}
${RF_H} .mhbs-screen .overflow-x-auto>button.rounded-full{min-height:36px;padding:0 12px;border:0;border-radius:9px;font-size:11px;background:linear-gradient(#0006,#0000 45%),#271b18;box-shadow:inset 0 2px 3px #000a,0 0 0 1px #574640;margin:1px}
/* 絆Lv と総合力の種族ボタン。選択時もふちの分だけ幅が変わらないようにする */
${RF_H} [data-battle-system-rank] .overflow-x-auto>button.rounded-full{min-height:44px}
${RF_H} .mhbs-screen .overflow-x-auto>button.rounded-full:is(.bg-pink-600,.bg-amber-600){border:2px solid transparent;padding-inline:10px;color:#ffe9a0;background:${rfStone('#5e8274', 60, 90)};box-shadow:0 0 0 1px #0a0d0c,0 2px 0 1px #5a3d12;text-shadow:0 0 6px #ffb52e,0 1px 2px #000}
${RF_H} [data-battle-system-select].mhbs-screen .mhms-title{background:none;-webkit-text-fill-color:currentColor;color:#ffe9a0;${RF_CARVE}}
${RF_H} .mhbs-screen [data-battle-system-rank]~p,${RF_H} .mhbs-screen [data-battle-system-rank]>p{color:#cbb8a6}
/* ---- 極限・冥界: 同じ石碑を、その難易度の色(--acc)で染める ---- */
${RF_H} [data-extreme-difficulties] .mhbt-tile.mhbt-tile{clip-path:none;border:4px solid transparent;border-radius:16px;background:radial-gradient(100% 46% at 50% 0,color-mix(in srgb,var(--acc) 38%,#0000),#0000) padding-box,linear-gradient(color-mix(in srgb,var(--acc) 12%,#1b1311),#1a1211) padding-box,linear-gradient(180deg,#ffffff3d,#0000 30%,#0006) border-box,var(--rf-st,none) 0 0/240px border-box,linear-gradient(color-mix(in srgb,var(--acc) 34%,#5f5350),color-mix(in srgb,var(--acc) 34%,#5f5350)) border-box!important;box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--acc) 60%,#e0ad45),0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #2a1c22!important}
${RF_H} [data-extreme-difficulties] .mhbt-tile::before,${RF_H} [data-extreme-difficulties] .mhbt-tile::after{display:none}
${RF_H} [data-extreme-difficulties] .mhbt-name{background:none;-webkit-text-fill-color:currentColor;color:color-mix(in srgb,var(--acc) 55%,#fff);font-style:normal;text-align:center;filter:none;text-shadow:0 -1.5px 1px #000,0 2px 2px #000,0 0 12px var(--acc)}
${RF_H} [data-extreme-difficulties] .mhbt-tile :is(.bg-black\\/40,.bg-black\\/35,.bg-black\\/30){background:${RF_BROWN_POLISH};box-shadow:inset 0 1px 3px #000,0 0 0 1px #5a443d;color:#cbb8a6}
${RF_H} [data-extreme-difficulties] :is(.mhbt-pb,.mhbt-go){clip-path:none;transform:none;font-style:normal;border-radius:11px}
${RF_H} [data-extreme-difficulties] .mhbt-pb{border:2px solid transparent;color:#fff6dc;background:${rfStone('#587568', 150, 40)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_H} [data-extreme-difficulties] .mhbt-go{border:3px solid transparent;color:#2f1b02;background:${rfStone('#e2b048', 20, 70)}!important;text-shadow:0 1px 0 #fff6;box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #6b430f}
${RF_H} [data-extreme-difficulties] :is(.mhbt-pb,.mhbt-go):disabled{border-color:#4a403c;color:#8d8580;background:#2e2826!important;box-shadow:none;text-shadow:none}
${RF_H} [data-extreme-difficulties] .mhbt-tile>.h-\\[42px\\]{height:54px}
/* ---- 種族チャレンジ: 種族も、勇者モンも、円盤石の前に立つ ---- */
${RF_H} [data-species-challenge-selection]{padding-top:0!important;background:radial-gradient(110% 40% at 50% 0,#3f8f9a59,#0000 72%),${RF_ROCK}}
${RF_H} [data-species-challenge-selection]>header{min-height:52px;margin:0 -16px 10px;padding:3px 12px 3px 6px;background:${rfStone('#4a2b25', 40, 10, '#0000')};border-width:0 0 3px;border-style:solid;border-color:#e0ad45;box-shadow:0 1px 0 #6b430f,0 5px 9px #0008}
${RF_H} [data-species-challenge-selection]>header h2{background:none;-webkit-text-fill-color:currentColor;color:#fff1d2!important;font-style:normal;letter-spacing:.02em;${RF_CARVE}}
${RF_H} [data-species-challenge-selection]>header small{display:none}
${RF_H} :is([data-species-row],[data-species-monster-card]){border:3px solid transparent!important;border-radius:13px!important;background:${rfStone('#5b4036', 10, 0, 'linear-gradient(#b3a299,#5a4840) border-box')};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #241815}
${RF_H} :is([data-species-row],[data-species-monster-card]):nth-child(3n+2){background-position:0 0,120px 80px,0 0,0 0}
${RF_H} :is([data-species-row],[data-species-monster-card])[aria-pressed="true"]{background:${rfStone('#7a5a48', 10, 0)};box-shadow:0 0 0 1.5px #0a0d0c,0 0 12px 2px #ffb52e99,0 3px 0 1.5px #5a3d12}
${RF_H} :is([data-species-row],[data-species-monster-card])>:first-child{border:0!important;border-radius:50%!important;overflow:visible;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat!important;box-shadow:0 0 0 2px #e0ad45,0 3px 4px #000a}
${RF_H} [data-species-row]>.min-w-0.flex-1>b,${RF_H} [data-species-monster-card] b{color:#fff6dc!important;font-size:12px!important;text-shadow:0 1px 2px #000}
${RF_H} [data-species-row]>.min-w-0.flex-1>small{color:#d9c6b0!important;font-size:9px!important}
${RF_H} [data-species-row]>.min-w-0.flex-1>span>small{border-radius:6px;font-size:8.5px!important;color:#ffe6b0!important;background:${RF_BROWN_POLISH}!important;box-shadow:inset 0 1px 2px #000}
${RF_H} [data-species-challenge-selection] .bg-cyan-950\\/95{border:4px solid transparent;background:linear-gradient(#1b1311F2,#241815F2) padding-box,var(--rf-st,none) 0 0/240px border-box,linear-gradient(#93817a,#93817a) border-box;color:#f0dcc0}
${RF_H} [data-species-challenge-selection] section.bg-slate-900\\/90{border:4px solid transparent;background:linear-gradient(#1b1311F2,#241815F2) padding-box,var(--rf-st,none) 0 0/240px border-box,linear-gradient(#93817a,#93817a) border-box}
${RF_H} [data-species-challenge-selection]>footer>button{border:3px solid transparent;color:#2f1b02;background:${rfStone('#e2b048', 20, 70)};text-shadow:0 1px 0 #fff6;box-shadow:0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #6b430f;margin-bottom:5px}
${RF_H} [data-species-challenge-selection]>footer>button:disabled{border:0;color:#8d8580;opacity:1;background:#2e2826;box-shadow:inset 0 0 0 1px #4a403c;text-shadow:none}
${RF_H} [data-species-challenge-selection] .bg-cyan-300,${RF_H} [data-species-challenge-selection] .bg-cyan-400{border:1.5px solid transparent;border-radius:7px;color:#2f1b02;background:${rfStone('#e2b048', 20, 70)};box-shadow:0 0 0 1px #0a0d0c}
${RF_H} [data-species-row]>.bg-cyan-300{top:-9px!important;right:8px!important}${RF_H} [data-species-row]{overflow:visible}
${RF_H} [data-species-challenge-selection] .text-cyan-100{color:#f6e3c3}
/* ---- 最終結果: 金の光が落ちる石の間。冠は円盤石に、点は石板に彫る ---- */
${RF_H} [data-champion-screen]{background:radial-gradient(90% 46% at 50% 4%,#ffd25ab3,#c9803c40 45%,#0000 75%),${RF_ROCK}!important}
${RF_H} [data-champion-screen] .mh-end-crown{box-sizing:border-box;width:92px;height:92px;padding:21px;border-radius:50%;color:#ffd96a;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat;box-shadow:0 0 0 3px #e0ad45,0 0 22px 4px #ffb52e99,0 6px 8px #000b;animation:none}
${RF_H} [data-champion-screen] .mh-end-title{color:#ffe9a0;font-style:normal;letter-spacing:.05em;text-shadow:0 -1.5px 1px #000,0 3px 3px #000,0 0 14px #ffb52e}
${RF_H} [data-champion-screen] .mh-end-score{padding:14px;border:5px solid transparent;border-radius:16px;background:${RF_BROWN_POLISH} padding-box,linear-gradient(180deg,#ffffff40,#0000 40%,#0006) border-box,var(--rf-st,none) 0 0/240px border-box,linear-gradient(#93817a,#93817a) border-box;box-shadow:inset 0 0 0 2px #e0ad45,0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #3a2c27}
${RF_H} [data-champion-screen] .mh-end-score .text-white{color:#ffe9a0;font-family:inherit;font-variant-numeric:tabular-nums;text-shadow:0 2px 3px #000,0 0 12px #ffb52e80}
${RF_H} [data-champion-rewards] .bg-black\\/30{border:4px solid transparent;background:linear-gradient(#1b1311F2,#241815F2) padding-box,linear-gradient(180deg,#ffffff40,#0000 40%,#0006) border-box,var(--rf-st,none) 0 0/240px border-box,linear-gradient(#93817a,#93817a) border-box}
${RF_H} [data-champion-rewards] .text-indigo-300{color:#ffd96a}${RF_H} [data-champion-rewards] :is(.text-slate-500,.text-slate-400){color:#cbb8a6}
@media(max-height:700px){${RF_H} [data-champion-screen] .mh-end-crown{width:64px;height:64px;padding:15px;margin-bottom:6px}}
/* ---- 勇者モン選び ---- */
${RF_H} [data-pick-screen="hero"]{background:radial-gradient(110% 40% at 50% 0,#c9803c57,#0000 72%),${RF_ROCK}!important;padding-top:0}
${RF_H} [data-pick-screen="hero"]>[data-pick-head]{min-height:52px;margin:0 -16px 10px;padding:3px 12px 3px 6px;background:${rfStone('#4a2b25', 40, 10, '#0000')};border-width:0 0 3px;border-style:solid;border-color:#e0ad45;box-shadow:0 1px 0 #6b430f,0 5px 9px #0008}
${RF_H} [data-pick-screen="hero"]>[data-pick-head]>button{min-height:44px;margin:0;padding:0 10px 0 4px;border:0;border-right:1px solid #7a5a4e;border-radius:0;background:none;box-shadow:none;color:#e0cdb4}
${RF_H} [data-pick-screen="hero"]>[data-pick-head] h2{color:#fff1d2;${RF_CARVE}}
${RF_H} [data-pick-screen="hero"]>[data-pick-head] p{color:#dcc6ab;font-size:11px}
${RF_H} [data-pick-hero-card]{--g:#e0ad45;position:relative;overflow:visible!important;gap:3px;margin:0 0 5px;padding:4px 6px 7px;border:3px solid transparent!important;border-radius:14px;background:${rfStone('#5b4036', 10, 0, 'linear-gradient(#b3a299,#5a4840) border-box')}!important;box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #241815!important}
${RF_H} [data-pick-hero-card]:nth-child(3n+2){background-position:0 0,120px 80px,0 0,0 0!important}${RF_H} [data-pick-hero-card]:nth-child(3n){background-position:0 0,220px 40px,0 0,0 0!important}
${RF_H} [data-pick-hero-card]:enabled:active{transform:translateY(3px)}
${RF_H} [data-pick-hero-card]>div:has(>.w-12){display:flex;width:86px;height:86px;align-items:center;justify-content:center;border-radius:50%;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat;box-shadow:0 0 0 2px var(--g),0 4px 5px 1px #000a}
${RF_H} [data-pick-hero-card]>div>.w-12{width:80px;height:80px;border:0;overflow:visible;border-radius:0;filter:drop-shadow(0 3px 2px #000a)}
${RF_H} [data-pick-hero-card]>div>.w-12>:is(img,canvas){object-fit:contain!important}
${RF_H} [data-pick-hero-card] .mh-monster-card-name{height:auto;min-height:18px;color:#fff6dc;font-size:13px;text-shadow:0 1px 2px #000,0 0 3px #000}
${RF_H} [data-pick-hero-card] .text-amber-300{color:#ffd96a;font-size:12px;text-shadow:0 1px 2px #000}
${RF_H} [data-pick-hero-card]>.grid{padding:4px 6px;column-gap:10px;border-radius:7px;background:${RF_BROWN_POLISH};box-shadow:inset 0 1px 3px #000;font-family:inherit;font-size:11px;font-variant-numeric:tabular-nums}
${RF_H} [data-pick-hero-card]>.grid .text-slate-500{color:#cbb8a6}
@media(max-width:359px){${RF_H} [data-pick-hero-card]>.grid{padding:4px;column-gap:6px;font-size:10px}${RF_H} [data-pick-hero-card]>div:has(>.w-12){width:72px;height:72px}${RF_H} [data-pick-hero-card]>div>.w-12{width:66px;height:66px}}
${rfLand(`R [data-pick-screen="hero"]>[data-pick-head]{min-height:46px;margin-bottom:6px}R [data-pick-hero-card]{gap:1px;margin-bottom:3px;padding:2px 5px 4px}R [data-pick-hero-card]>div:has(>.w-12){width:62px;height:62px}R [data-pick-hero-card]>div>.w-12{width:58px;height:58px}R [data-pick-hero-card]>.grid{padding:2px 4px;column-gap:6px;font-size:10px}`, 520)}
/* ---- プロの編成: 枠はくぼみ、入れたら円盤石。一覧も円盤石の札 ---- */
${RF_H} [data-pro-party],${RF_H} [data-pro-pick-detail],${RF_H} [data-pro-party-step="hero"] .rounded-2xl.bg-black\\/30{border:3px solid transparent;background:linear-gradient(#1b1311F2,#241815F2) padding-box,linear-gradient(180deg,#ffffff40,#0000 40%,#0006) border-box,var(--rf-st,none) 0 0/240px border-box,linear-gradient(#93817a,#93817a) border-box;box-shadow:0 0 0 1px #0a0d0c}
${RF_H} [data-pro-party] .text-indigo-200{color:#f0d49a}${RF_H} [data-pro-party] .text-slate-400{color:#dcc6ab}
${RF_H} [data-pro-party-guide]{color:#f6e3c3;background:${RF_BROWN_POLISH};box-shadow:inset 0 1px 3px #000}
${RF_H} [data-pro-party-slot]{border:2px solid transparent;background:linear-gradient(#0006,#0000 45%),#261a18;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #574640}
${RF_H} [data-pro-party-slot]>.rounded-full:first-child{border:0;overflow:visible;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat;opacity:.95}
${RF_H} [data-pro-party-slot] .text-slate-600{color:#e0cdb4}
${RF_H} [data-pro-party-slot][data-pro-party-active]{background:${rfStone('#5e8274', 60, 90)};box-shadow:0 0 0 1px #0a0d0c,0 0 10px 1px #ffb52e99}
${RF_H} [data-pro-party-slot][data-pro-party-hero]{background:${rfStone('#7a5a30', 20, 30)};box-shadow:0 0 0 1px #0a0d0c,0 0 10px 1px #ffb52e99}
${RF_H} [data-pro-pick-grid] [data-pro-pick-tabs]>button{border:0;border-radius:9px;color:#d9c3a9;background:linear-gradient(#0006,#0000 45%),#271b18;box-shadow:inset 0 2px 3px #000a,0 0 0 1px #574640;margin:1px}
${RF_H} [data-pro-pick-grid] [data-pro-pick-tabs]>button[aria-selected="true"]{border:2px solid transparent;color:#ffe9a0;background:${rfStone('#5e8274', 60, 90)};box-shadow:0 0 0 1px #0a0d0c,0 2px 0 1px #5a3d12;text-shadow:0 0 6px #ffb52e,0 1px 2px #000}
${RF_H} [data-pro-pick-scroll] .grid>button{border:2px solid transparent;border-radius:12px;background:${rfStone('#5b4036', 10, 0, 'linear-gradient(#b3a299,#5a4840) border-box')};box-shadow:0 0 0 1px #0a0d0c,0 2px 0 1px #241815}
${RF_H} [data-pro-pick-scroll] .grid>button:nth-child(3n+2){background-position:0 0,120px 80px,0 0,0 0}
${RF_H} [data-pro-pick-scroll] .grid>button[aria-pressed="true"]{background:${rfStone('#7a5a48', 10, 0)};box-shadow:0 0 0 1px #0a0d0c,0 0 10px 1px #ffb52e99}
${RF_H} [data-pro-pick-scroll] .grid>button>.rounded-full.w-14,${RF_H} [data-pro-pick-detail] .w-12.h-12{border:0;border-radius:50%;overflow:visible;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat;box-shadow:0 0 0 1.5px #e0ad45}
${RF_H} [data-pro-pick-scroll] .grid>button>.text-white{color:#fff6dc;font-size:10px;text-shadow:0 1px 2px #000}
${RF_H} [data-pro-pick-scroll] .text-slate-400,${RF_H} [data-pro-pick-detail] :is(.text-slate-400,.text-slate-500){color:#cbb8a6}
${RF_H} [data-pro-pick-detail] .bg-white\\/5{background:${RF_BROWN_POLISH};box-shadow:inset 0 1px 2px #000}
${RF_H} [data-pro-pick-detail] :is(.text-indigo-200,.text-indigo-400){color:#ffd9a0}
${RF_H} [data-pro-pick-detail] button{border:2px solid transparent;color:#fff6dc;background:${rfStone('#587568', 150, 40)};box-shadow:0 0 0 1px #0a0d0c,0 2px 0 1px #3b2a12;${RF_CARVE}}
${RF_H} [data-pro-pick-detail] button[aria-pressed="true"]{color:#ffd96a}
${RF_H} [data-pro-pick-detail] button.flex-1,${RF_H} [data-pro-party-next],${RF_H} [data-pro-party-done]{border:3px solid transparent;color:#2f1b02;background:${rfStone('#e2b048', 20, 70)};text-shadow:0 1px 0 #fff6;box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #6b430f}
${RF_H} :is([data-pro-pick-detail] button.flex-1,[data-pro-party-next],[data-pro-party-done]):disabled{border:0;opacity:1;color:#8d8580;background:#2e2826;box-shadow:inset 0 0 0 1px #4a403c;text-shadow:none}
${RF_H} [data-pro-party-back]{border:2px solid transparent;color:#fff6dc;background:${rfStone('#587568', 150, 40)};box-shadow:0 0 0 1px #0a0d0c,0 3px 0 1px #3b2a12}
/* ---- あきらめた・負けた: 光の消えた石の間 ---- */
${RF_H} .mh-game-over-screen{background:radial-gradient(80% 40% at 50% 0,#6f7f8a4d,#0000 72%),linear-gradient(#0a0808b3,#050404e6),var(--rf-st,none) 0 0/240px,#1c1514!important}
${RF_H} .mh-game-over-head>svg{box-sizing:border-box;width:76px;height:76px;padding:18px;border-radius:50%;color:#c9d2d6;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat;box-shadow:0 0 0 2.5px #7d8a8f,0 5px 8px #000b}
${RF_H} .mh-game-over-head .mh-end-skull{color:#ff8b78}
${RF_H} .mh-game-over-head h2{font-style:normal;color:#dfe6e8;letter-spacing:.05em;text-shadow:0 -1.5px 1px #000,0 2px 3px #000}
${RF_H} .mh-game-over-head>.rounded-3xl,${RF_H} .mh-game-over-head>.rounded-2xl{border:5px solid transparent;background:${RF_BROWN_POLISH} padding-box,linear-gradient(180deg,#ffffff38,#0000 40%,#0006) border-box,var(--rf-st,none) 0 0/240px border-box,linear-gradient(#7d7470,#7d7470) border-box;box-shadow:inset 0 0 0 1.5px #0a0d0c,0 0 0 1.5px #0a0d0c}
${RF_H} .mh-game-over-screen .bg-black\\/30.rounded-2xl{border:3px solid transparent;background:linear-gradient(#171110F2,#1d1614F2) padding-box,linear-gradient(180deg,#ffffff30,#0000 40%,#0006) border-box,var(--rf-st,none) 0 0/240px border-box,linear-gradient(#7d7470,#7d7470) border-box}
${rfLand(`R .mh-game-over-head>svg{width:36px;height:36px;padding:8px;margin-bottom:2px}R .mh-game-over-head h2{font-size:19px;line-height:1.1}R .mh-game-over-head .mh-end-score{margin-top:4px;margin-bottom:5px;padding:4px;border-width:3px}`, 520)}
${RF_H} .mh-game-over-screen .text-indigo-300{color:#ffd96a}${RF_H} .mh-game-over-screen :is(.text-slate-500,.text-slate-400,.text-slate-600){color:#cbb8a6}
@media(max-width:359px){${RF_H} [data-pro-pick-scroll] .grid>button{padding-inline:1px}${RF_H} [data-pro-pick-scroll] .grid>button>.text-white{font-size:9px;letter-spacing:-.06em}}
@media(max-height:620px){${RF_H} .mh-game-over-head>svg{width:46px;height:46px;padding:10px}}
/* ==== 小さい画面: 前に見えていた物が切れないように詰める ==== */
@media(max-width:359px){${RF_H} :is(.mh-ph-step-now,.mh-ph-step-todo){padding:2px 4px!important;font-size:10px!important}${RF_H} .mh-ph-frame{border-width:2px!important}${RF_H} [data-ph-kind="ally"]>div:has(>.w-12){width:62px;height:62px}${RF_H} [data-ph-kind="ally"]>div>.w-12{width:58px;height:58px}${RF_H} .mh-ph-panel{border-width:3px!important}}
@media(max-height:700px){${RF_H} .mh-ph-plate{padding:1px 10px;font-size:10px}}
${rfLand(`R .mh-ph-frame{border-width:2px!important}R .mh-ph-panel{border-width:2px!important}R .mh-ph-plate{padding:1px 10px;font-size:10px}R [data-ph-kind="ally"]>div:has(>.w-12){width:50px;height:50px}R [data-ph-kind="ally"]>div>.w-12{width:46px;height:46px}R [data-pick-screen="ally"]{padding-top:10px}R [data-pick-screen="ally"]>[data-pick-head]{margin-bottom:2px}R .mh-ph-rune{width:100%;height:100%;margin:-50% 0 0 -50%}R [data-extreme-difficulties] .mhbs-tabs{margin-bottom:4px}R [data-extreme-difficulties] .mhbt-tile.mhbt-tile{padding-top:6px;padding-bottom:4px}R [data-extreme-difficulties] .mhbt-tile>.h-\\[42px\\]{height:46px}R [data-extreme-card-actions]{gap:5px;padding-top:2px}R [data-extreme-card-actions] .mhbt-pb{min-height:36px}R [data-extreme-card-actions] .mhbt-go{min-height:42px}`, 520)}
`;
