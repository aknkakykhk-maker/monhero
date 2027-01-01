// 全画面の一新 D組 = 神殿(2026-12-22)。入口・中の画面・儀式の演出・魂格オーラの見た目。印 html[data-mh-refresh] の端末だけに効く。
// 42-refresh-stone.jsx の終わりで、ほかの決まりとまとめて head へ入れる。動きの中身は 43-rite-engine.jsx / 43-rite-fx.jsx
const refreshDCss = () => `
/* ---- 魂格オーラ: 1体1枚の canvas。--ah = 高さ(絵の箱に対して)・--ar = 縦横比。足もとが箱の下の端のすぐ下に来る。横長の札でも炎の形は変わらない ---- */
${RF_H} .mh-soul-aura{--ah:176%;--ar:.72;position:absolute;z-index:-1;left:50%;translate:-50% 0;top:calc(104% - var(--ah)*.95);width:auto;aspect-ratio:var(--ar);height:var(--ah);display:block;pointer-events:none}
/* バトルの枠: 名前の行は、いつもオーラより手前・濃い地の上 */
${RF_H} [data-mh-slot-name]:has(~* .mh-soul-aura){position:relative;z-index:40;background:#1a0d12e6}
/* ---- 円盤石の部品(ほかの画面でも使う) ---- */
${RF_H} .mh-spin-disc{position:relative;margin:0 auto}${RF_H} .mh-spin-disc>canvas{position:absolute}${RF_H} .mh-spin-disc:not([data-ready])>canvas{visibility:hidden}
${RF_H} .mh-spin-disc-on{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
/* ---- 強化の画面 ---- */
${RF_H} .mh-enh-stage{--enh-stage-h:clamp(132px,22vh,200px);position:relative;flex:none;min-height:var(--enh-stage-h);margin-bottom:8px;border-radius:14px;overflow:hidden;box-shadow:0 0 0 2px #e0ad45,0 0 0 3.5px #0a0d0c}
${RF_H} .mh-enh-stage>.mh-enh-bg{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:50% 46%;filter:none}
${RF_H} .mh-enh-stage::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#07100d00 34%,#07100dd9 62%)}
${RF_H} .mh-enh-stage>canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}${RF_H} .mh-enh-front{z-index:3}
${RF_H} .mh-enh-mon{position:absolute;z-index:2;left:7%;bottom:11%;height:calc(var(--enh-stage-h) * .58);aspect-ratio:1}
${RF_H} .mh-enh-mon :is(img,canvas){object-position:50% 100%}${RF_H} .mh-enh-lit{position:absolute;inset:0;opacity:0;filter:brightness(0) invert(1);pointer-events:none}
/* 名前や所持数の行が増えたら、その高さまで帯を伸ばす。左の絵は元の高さを基準にする。 */
${RF_H} .mh-enh-info{position:relative;z-index:4;right:12px;margin-left:auto;min-height:inherit;box-sizing:border-box;padding-block:4px;width:52%;display:flex;flex-direction:column;justify-content:center;gap:2px;text-align:right;font-weight:900}
${RF_H} .mh-enh-info h3{flex:none;margin:0;font-size:16px;line-height:1.35;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#fff3cf}
${RF_H} .mh-enh-info p{margin:0;line-height:1.18;font-size:11px;color:#d6e2da}
${RF_H} .mh-enh-power{display:grid;justify-items:end;margin-top:4px;line-height:1.1;font-variant-numeric:tabular-nums}${RF_H} .mh-enh-info small{font-size:11px;color:#e9dfc4}
${RF_H} .mh-enh-power>b{font-size:30px;color:#ffe08a;text-shadow:0 2px 3px #000}${RF_H} .mh-enh-power>span{font-size:20px;color:#fde047;text-shadow:0 1px 3px #000}${RF_H} .mh-enh-power i{margin-right:4px;font-size:11px;font-style:normal}${RF_H} .mh-enh-power u{margin-left:6px;font-size:13px;text-decoration:none;color:#a7f3d0}
${RF_H} .mh-enh-points{align-self:flex-end;display:flex;align-items:baseline;gap:5px;margin-top:5px;padding:3px 10px;border-radius:9px;background:${RF_POLISH};box-shadow:inset 0 1px 3px #000,0 0 0 1px #e0ad45;font-variant-numeric:tabular-nums}${RF_H} .mh-enh-points b{font-size:20px;line-height:1.2;color:#fff}
${RF_H} .mh-enh-power>b>i{margin:0 4px;font-size:13px}
${RF_H} .mh-enh-chips{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px}${RF_H} .mh-enh-chips b{font-size:16px}
${RF_H} .mh-enh-chips .mh-enh-points{align-items:center;flex-wrap:wrap;justify-content:flex-end;gap:0 4px;max-width:100%}
${RF_H} .mh-enh-chips small{white-space:nowrap;line-height:1.15}
/* 高さ601〜760(iPhone SE など): 舞台が低く、数の札が2段になると名前が押しつぶされて消えていた。名前は縮めず、数字の方を小さくする */
@media(min-width:360px) and (min-height:601px) and (max-height:760px){${RF_H} [data-mh-offering] .mh-enh-info :is(h3,p){flex:none}${RF_H} [data-mh-offering] .mh-enh-info{gap:1px}${RF_H} [data-mh-offering] .mh-enh-power{margin-top:1px}${RF_H} [data-mh-offering] .mh-enh-power>b{font-size:22px}${RF_H} [data-mh-offering] .mh-enh-chips{gap:3px}${RF_H} [data-mh-offering] .mh-enh-chips .mh-enh-points{margin-top:1px;padding:0 8px}${RF_H} [data-mh-offering] .mh-enh-chips b{font-size:14px}}
/* 背の低い画面・幅320: 舞台を低くし、数字を小さくまとめる(名前は見出しか一覧で分かるので省く) */
@media(max-height:600px),(max-width:359px){${RF_H} .mh-enh-stage{--enh-stage-h:112px}${RF_H} .mh-enh-info h3{display:none}${RF_H} .mh-enh-info{gap:1px;width:56%}${RF_H} .mh-enh-power{margin-top:1px}${RF_H} .mh-enh-power>b{font-size:20px}${RF_H} .mh-enh-power>span{font-size:16px}${RF_H} .mh-enh-points{margin-top:2px;padding:1px 7px}${RF_H} .mh-enh-points b{font-size:16px}${RF_H} .mh-enh-chips{gap:2px}${RF_H} .mh-enh-chips .mh-enh-points{margin-top:1px;padding:0 6px}${RF_H} .mh-enh-chips b,${RF_H} .mh-enh-chips small{font-size:11px;white-space:nowrap}${RF_H} [data-soul-trait-party-preview]>:last-child:not(.grid){display:none}}
@media(max-height:600px),(max-width:359px){${RF_H} [data-mh-offering] .mh-enh-stage{--enh-stage-h:130px}${RF_H} [data-mh-offering] .mh-enh-info h3{display:block;font-size:14px;line-height:1.3}}
@media(max-width:359px) and (orientation:portrait){${RF_H} [data-mh-offering] .mh-enh-stage{--enh-stage-h:120px;margin-bottom:6px}${RF_H} [data-mh-offering] .mh-enh-info{gap:0}${RF_H} [data-mh-offering] .mh-enh-info h3{line-height:1.2}${RF_H} [data-mh-offering]>.mh-scroll>*+*{margin-top:8px!important}${RF_H} [data-mh-offering]>.mh-scroll>.mh-panel{padding:6px 8px}${RF_H} [data-mh-offering] .mh-panel>*+*{margin-top:6px!important}${RF_H} [data-mh-offering] [data-offering-diamond-input]{min-height:44px;padding-block:6px}${RF_H} [data-mh-offering] .mh-panel button{font-size:11px;white-space:nowrap}}
/* 568×320などでは左の帯に所持数を1行ずつ置ける幅を渡し、戻ると題を同じ行に置く。 */
${rfLand(`R [data-mh-offering]:has(>.mh-scroll){grid-template-columns:minmax(0,max(36%,min(48%,264px))) minmax(0,1fr)}
R [data-mh-offering]>.mh-screen-head:not(:has(>:nth-child(3)))>.flex-1{flex-basis:64px}
R [data-mh-offering] .mh-enh-info{right:8px;width:58%;gap:0}
R [data-mh-offering] .mh-enh-info :is(h3,p){line-height:1.15}
R [data-mh-offering] .mh-enh-chips .mh-enh-points{padding-inline:3px}`,420)}
${RF_H} [data-mh-reincarnate-skill] .mhp-hero.stage{height:clamp(180px,29vh,244px)}${RF_H} :is([data-mh-reincarnate-skill],[data-mh-offering])>.mh-scroll{padding-bottom:24px;-webkit-mask-image:linear-gradient(#000 calc(100% - 22px),#0000);mask-image:linear-gradient(#000 calc(100% - 22px),#0000)}
/* 魂格特性・お布施: 区切りのタブと、足のボタン */
${RF_H} :is([data-soul-trait-screen],[data-mh-offering]) [role="tab"]{border:0;border-radius:9px;font-size:13px;color:#9fb0a6;background:linear-gradient(#0006,#0000 45%),#1a2723;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #47574f!important}
${RF_H} :is([data-soul-trait-screen],[data-mh-offering]) [role="tab"][aria-selected="true"]{border:3px solid transparent;color:#ffe9a0;background:${rfStone('#5e8274', 90, 30)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #5a3d12!important;text-shadow:0 0 7px #ffb52e,0 1px 2px #000}
/* ---- 神殿の途中の画面(確認・固有技を選ぶ): 札は磨いた石、費用は暗い石の帯に金の字 ---- */
${RF_H} .mh-temple-card:not(.mh-mb-card){border:2px solid transparent;border-radius:12px;background:linear-gradient(#14231eeb,#101c18eb) padding-box,var(--rf-st) 0 0/240px padding-box,linear-gradient(#2d4a40,#2d4a40) padding-box,${RF_IRON};box-shadow:0 0 0 1.5px #0a0d0c}
${RF_H} button.mh-temple-card:not(.mh-mb-card){background:linear-gradient(#0b151240,#0b151280) padding-box,var(--rf-st) 60px 30px/240px padding-box,linear-gradient(#38544a,#38544a) padding-box,${RF_IRON};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #1a2621}
${RF_H} button.mh-temple-card:not(.mh-mb-card):is(.is-on,[aria-pressed="true"]){border-width:3px;padding:11px;background:${rfStone('#5e8274', 90, 30)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #5a3d12}
${RF_H} .mh-temple-card:not(.mh-mb-card) :is(.text-slate-400,.text-slate-500){color:#d5ded4}
${RF_H} button.mh-temple-card:not(.mh-mb-card):is(.is-on,[aria-pressed="true"]) *{text-shadow:0 1px 2px #000}
${RF_H} .mhp-plate-row{border:2px solid transparent;border-radius:12px;color:#fff3cf;background:${RF_POLISH} padding-box,var(--st-gold) border-box;box-shadow:0 0 0 1.5px #0a0d0c}
${RF_H} .mhp-plate-row b{font-size:16px;color:#ffd96a}${RF_H} .mhp-plate-row b.is-short{color:#ff8f86}
@media(max-width:359px){${RF_H} .mhp-plate-row b{font-size:13px}}
/* ---- 固有技の強化(詳細の窓の中)と、オリジナル強化のシート ---- */
${RF_H} [data-unique-point-box]{padding:9px;border:2px solid transparent;border-radius:14px;background:linear-gradient(#14231eeb,#101c18eb) padding-box,var(--rf-st) 0 0/240px padding-box,linear-gradient(#2d4a40,#2d4a40) padding-box,${RF_IRON}}
${RF_H} [data-unique-point-box="on"]{background:linear-gradient(#14231eeb,#101c18eb) padding-box,var(--rf-st) 0 0/240px padding-box,linear-gradient(#2d4a40,#2d4a40) padding-box,var(--st-gold) border-box}
${RF_H} [data-unique-point-box]>div:first-of-type>div{font-size:13px;color:#ffe9a0}
${RF_H} [data-unique-point-box] [class*="text-[8px]"]{font-size:10px;color:#c9d6cd}${RF_H} [data-unique-point-box] [class*="text-[9px]"]{font-size:11px;color:#d5ded4}
${RF_H} [data-unique-point-row]{position:relative;overflow:hidden;padding:8px 9px;border:0;border-radius:10px;background:${RF_POLISH};box-shadow:inset 0 1px 3px #000,0 0 0 1px #6f857a}
${RF_H} [data-unique-point-row="on"]{box-shadow:inset 0 1px 3px #000,0 0 0 2px #e0ad45}
${RF_H} [data-unique-point-row]>div:first-of-type>span:first-child{font-size:13px;color:#fff3cf}${RF_H} [data-unique-point-row]>div:first-of-type>span:last-child{font-size:13px;color:#ffd96a}
${RF_H} [data-unique-point-row] span.w-8{width:40px;font-size:16px;color:#ffd96a}
${RF_H} [data-unique-point-box] button{min-height:44px;border:2px solid transparent;border-radius:11px;font-size:13px;color:#fff6dc;opacity:1;background:${rfStone('#587568', 150, 40)};${RF_CARVE};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_H} [data-unique-point-row] button.w-9{width:44px;font-size:20px}
${RF_H} [data-unique-point-box] button:is(.bg-amber-600,[data-unique-boost-open]):enabled{color:#2f1b02;text-shadow:0 1px 0 #fff6;background:${rfStone('#e2b048', 20, 70)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #6b430f}
${RF_H} :is([data-unique-point-box],[data-unique-boost-panel]) button:disabled{color:#99a39e;opacity:1;background:#2b302e;box-shadow:inset 0 0 0 1.5px #4a524e;text-shadow:none}
${RF_H} :is([data-unique-point-box],[data-unique-boost-panel]) button:enabled:active{transform:translateY(3px);box-shadow:0 0 0 1.5px #0a0d0c}
${RF_H} [data-unique-boost-panel]{border:3px solid transparent;border-bottom:0;background:linear-gradient(#14231eeb,#101c18eb) padding-box,var(--rf-st) 0 0/240px padding-box,linear-gradient(#2d4a40,#2d4a40) padding-box,var(--st-gold) border-box}
${RF_H} [data-unique-boost-panel] button{border:2px solid transparent;border-radius:11px;color:#fff6dc;background:${rfStone('#587568', 150, 40)};${RF_CARVE};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_H} [data-unique-boost-panel] [role="tab"][aria-selected="false"]{border:0;color:#9fb0a6;background:linear-gradient(#0006,#0000 45%),#1a2723;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #47574f}
${RF_H} [data-unique-boost-panel] [role="tab"][aria-selected="true"]{border:3px solid transparent;color:#ffe9a0;background:${rfStone('#5e8274', 90, 30)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #5a3d12;text-shadow:0 0 7px #ffb52e,0 1px 2px #000}
${RF_H} [data-unique-boost-panel] button.w-6{border:0;color:#d5ded4;background:none;box-shadow:none}
${RF_H} [data-unique-boost-commit]:enabled{color:#2f1b02;text-shadow:0 1px 0 #fff6;background:${rfStone('#e2b048', 20, 70)};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #6b430f}
${RF_H} [data-unique-boost-row]{border:2px solid transparent;border-radius:12px;background:linear-gradient(#0b151240,#0b151280) padding-box,var(--rf-st) 60px 30px/240px padding-box,linear-gradient(#38544a,#38544a) padding-box,${RF_IRON}}
${RF_H} [data-unique-boost-row][data-on]{background:linear-gradient(#0b151230,#0b151260) padding-box,var(--rf-st) 60px 30px/240px padding-box,linear-gradient(#4a665b,#4a665b) padding-box,var(--st-gold) border-box}
${RF_H} [data-unique-boost-row] [class*="text-[9px]"]{font-size:11px;color:#d5ded4}${RF_H} [data-unique-boost-panel] :is(.text-slate-400,.text-slate-500){color:#c9d6cd}
@media(max-width:359px){${RF_H} [data-unique-boost-head]>div:first-child{flex-wrap:wrap;row-gap:2px}}
/* ---- マスモンの登録(戦いの結果から): 本人を円盤石の前に立たせる石の窓 ---- */
${RF_H} [data-masu-register-rite] .mh-rite{z-index:91000}
${RF_H} [data-masu-register]>div{gap:12px;padding:14px;border:3px solid transparent;border-radius:18px;background:linear-gradient(#14231eeb,#101c18eb) padding-box,var(--rf-st) 0 0/240px padding-box,linear-gradient(#2d4a40,#2d4a40) padding-box,var(--st-gold) border-box}
${RF_H} [data-masu-register-art]{display:flex;align-items:flex-end;justify-content:center;width:176px;height:176px;margin:0 auto 8px;background:${RF_DISC} 50% 50%/100% no-repeat}
${RF_H} [data-masu-register-art]>img{width:148px;height:148px;margin-bottom:6px;object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 5px 3px #000b)}
${RF_H} [data-masu-register] h3{font-size:20px;color:#fff3cf;${RF_CARVE}}${RF_H} [data-masu-register] h3+div{font-size:11px;color:#d5ded4}
${RF_H} [data-masu-register] input{min-height:48px;border:0;font-size:16px;background:${RF_POLISH};box-shadow:inset 0 1px 3px #000,0 0 0 1px #6f857a}
${RF_H} [data-masu-register] button{min-height:48px;border:3px solid transparent;border-radius:12px;font-size:13px;color:#fff6dc;background:${rfStone('#587568', 150, 40)};${RF_CARVE};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #3b2a12}
${RF_H} [data-masu-register] button[data-masu-register-go]{font-size:16px;color:#2f1b02;text-shadow:0 1px 0 #fff6;background:${rfStone('#e2b048', 20, 70)};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #6b430f}
@media(max-height:480px){${RF_H} [data-masu-register-art]{width:92px;height:92px;margin-bottom:2px}${RF_H} [data-masu-register-art]>img{width:78px;height:78px}${RF_H} [data-masu-register]>div{gap:7px;padding:8px 14px 12px}}
/* ---- 神殿の一覧: 「超」の印が札の上の端で切れない余白 ---- */
${RF_H} :is([data-temple-hero],[aria-label="合体一覧の並べ替え"])~.mh-scroll{padding-top:9px}
${RF_H} [data-temple-hero]{flex-shrink:0}
/* 横の低い画面では高さが足りないので、お布施の使い方が出ている間と、まとめて転生の足がある時は、吹き出しより所持ダイヤと操作を先に見せる */
/* お布施の使い方の箱: 磨いた石 */
${RF_H} [data-offering-intro]{border:2px solid transparent;border-radius:12px;background:linear-gradient(#14231ef2,#101c18f2) padding-box,var(--rf-st) 0 0/240px padding-box,linear-gradient(#2d4a40,#2d4a40) padding-box,var(--st-gold) border-box}
${RF_H} [data-offering-intro]>div>div{font-size:13px;color:#ffe9a0}${RF_H} [data-offering-intro]>ol{font-size:11px;color:#e4ebe5;word-break:auto-phrase}
${rfLand(`R [data-mh-screen]:has(>[data-offering-intro])>div:first-of-type{display:none}R [data-offering-intro]>ol{font-size:10px;line-height:1.45}
R [data-mh-screen]:has(>[data-reincarnate-bulk-bar])>div:first-of-type{display:none}
R [aria-label="合体一覧の並べ替え"]{overflow:visible!important;-webkit-mask-image:none!important;mask-image:none!important}R [aria-label="合体一覧の並べ替え"]>span{display:none}`)}
/* 儀式の結果: 飛ばすボタンがある間は、まだ押せない「閉じる」を出さない(2つ重なって見えるため) */
${RF_H} .mh-rite:has(>.mh-rite-skip) .mh-rite-result>.mhg-plate{visibility:hidden}
/* 魂格特性の一覧: 印を彫った石板が2列に並ぶ(C組の形を引き取った物) */
${RF_H} [data-soul-trait-list]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-content:start;gap:10px 8px;padding:3px 3px 12px}
${RF_H} [data-soul-trait-list]>*{margin:0!important}${RF_H} [data-soul-trait-list]>div{grid-column:1/-1}
${RF_H} [data-soul-trait-card].mh-panel{display:flex;flex-direction:column;justify-content:space-between;min-height:112px;padding:8px 9px 7px;border:2px solid transparent;border-radius:12px;box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #1a2621}
${[['attack', 'attack', '#ff9a6a'], ['defense', 'guard', '#86c9f2'], ['support', 'shine', '#ffd96a']].map(([k, m, c]) => `${RF_H} [data-soul-trait-list="${k}"]{--seal:${rfSeal(m, c)}}`).join('\n')}
/* 印は特性ごとに見分ける。零・近・中・遠の極意は、間合いの色(赤・黄・緑・青) */
${[['rangeZeroDamage', 'attack', '#ff5a4a'], ['rangeNearDamage', 'attack', '#ffc83a'], ['rangeMidDamage', 'attack', '#4fe08a'], ['rangeFarDamage', 'attack', '#5aaeff'], ['allDamage', 'fire', '#ff8a4a'], ['uniqueDamage', 'star', '#ffd257'], ['normalDamage', 'power', '#ffb48a'], ['comboFinalDamage', 'bolt', '#ffe36a'], ['critRate', 'look', '#ffb3d1'], ['critDamage', 'shard', '#ff8fb8'], ['partyEvasion', 'dodge', '#b9f2d8'], ['partyReflect', 'gem', '#d8ccff'], ['partyAbsorb', 'water', '#7fd0ff'], ['enemyDisable', 'warn', '#ffb84a'], ['gutsCostReduction', 'down', '#ffd96a'], ['autoGutsRecovery', 'grow', '#9fe87a'], ['coordination', 'friend', '#ffb3d1']].map(([k, m, c]) => `${RF_H} [data-soul-trait-card="${k}"]{--seal:${rfSeal(m, c)}}`).join('\n')}
${RF_H} [data-soul-trait-list]>[data-soul-trait-card].mh-panel{background:linear-gradient(#0b151260,#0b151299) padding-box,var(--seal) calc(100% + 27px) calc(100% + 18px)/74px 74px no-repeat padding-box,${RF_DISC} calc(100% + 27px) calc(100% + 18px)/74px 74px no-repeat padding-box,var(--rf-st) 40px 90px/240px padding-box,linear-gradient(#30483f,#30483f) padding-box,${RF_IRON}}
${RF_H} [data-soul-trait-list]>[data-soul-trait-card][data-lv].mh-panel{background:linear-gradient(#0b151230,#0b151270) padding-box,var(--seal) calc(100% + 27px) calc(100% + 18px)/74px 74px no-repeat padding-box,${RF_DISC} calc(100% + 27px) calc(100% + 18px)/74px 74px no-repeat padding-box,var(--rf-st) 40px 90px/240px padding-box,linear-gradient(#4a665b,#4a665b) padding-box,var(--st-gold) border-box}
${RF_H} [data-soul-trait-card].mh-panel:active{transform:translateY(3px);box-shadow:0 0 0 1.5px #0a0d0c}
${RF_H} [data-soul-trait-card]>div:first-of-type{flex-direction:column;align-items:stretch;gap:2px}
${RF_H} [data-soul-trait-card]>div:first-of-type>div:first-child>div:first-child{font-size:14px;color:#fff3cf;${RF_CARVE}}
${RF_H} [data-soul-trait-card]>div:first-of-type>div:last-child{display:flex;gap:6px;text-align:left}
${RF_H} [data-soul-trait-card] .text-slate-400{color:#d5ded4}
${RF_H} [data-soul-trait-card]>div:last-of-type{justify-content:flex-start;gap:5px;margin-top:5px;white-space:nowrap;letter-spacing:-.05em}${RF_H} [data-soul-trait-card]>div:last-of-type>span:first-child{padding:2px 5px;border-radius:6px;white-space:nowrap;background:#0b1512;color:#ffd96a;box-shadow:0 0 0 1px #6f857a}
${RF_H} [data-soul-trait-screen] :is([data-soul-crystal-open],[data-soul-trait-respec-open]){border:2px solid transparent;color:#fff6dc;opacity:1;background:${rfStone('#587568', 150, 40)};${RF_CARVE};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_H} [data-soul-trait-screen] :is([data-soul-crystal-open],[data-soul-trait-respec-open]):disabled{border-color:transparent;color:#99a39e;background:#2b302e;box-shadow:inset 0 2px 3px #0008,inset 0 0 0 1.5px #4a524e;text-shadow:none}
${RF_H} [data-soul-trait-screen]>.mh-screen-footer{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
${RF_H} [data-soul-trait-screen]>.mh-screen-footer>div{gap:6px;margin:0}
${RF_H} [data-soul-trait-screen]>.mh-screen-footer>div>div{padding:2px 0;border:0;background:none!important}
${RF_H} [data-soul-trait-screen] [role="dialog"]>div{border-radius:16px}${RF_H} [data-soul-trait-screen] [role="dialog"] button.rounded-full{border-radius:9px;color:#fff6dc;background:#0b1512;box-shadow:0 0 0 1px #8ea59a}${RF_H} [data-soul-trait-screen] [role="dialog"] .rounded-xl.border{border-color:#6f857a;background:#0b1512}
${RF_H} [data-soul-trait-screen]>.mh-screen-footer button{min-height:44px;padding:0 9px}
@media(max-width:359px){${RF_H} [data-soul-trait-screen]>.mh-screen-footer>div>div>div:first-child{letter-spacing:-.08em}${RF_H} [data-soul-trait-screen]>.mh-screen-footer button{padding:0 5px;letter-spacing:-.06em}${RF_H} [data-soul-trait-card].mh-panel{min-height:128px}${RF_H} [data-soul-trait-list]>[data-soul-trait-card].mh-panel.mh-panel{background-size:auto,58px 58px,58px 58px,240px,auto,auto;background-position:0 0,calc(100% + 16px) 46px,calc(100% + 16px) 46px,40px 90px,0 0,0 0}}
${rfLand(`R [data-soul-trait-party-preview]{margin-bottom:4px;padding-block:3px}R [data-soul-trait-screen] [role="tablist"]{margin-bottom:4px}R [data-soul-trait-screen] .mh-enh-stage{--enh-stage-h:100px;margin-bottom:5px}R [data-soul-trait-party-preview-empty],R [data-soul-trait-locked]{margin-bottom:5px;padding-block:3px}R [data-soul-trait-screen]>.mh-screen-footer>div{flex-direction:column;align-items:stretch;gap:2px}R [data-soul-trait-screen]>.mh-screen-footer>div>div{display:flex;justify-content:space-between;padding:0 2px}`)}
${RF_H} [data-soul-trait-card]{position:relative;overflow:hidden}
${RF_H} .mh-gain-light{position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:linear-gradient(90deg,#fff6,#9adcffcc 55%,#54bcff2e);box-shadow:inset 0 0 0 2px #d5f0ff;animation:mhEnhPulse 1.1s ease-out both}
@media(prefers-reduced-motion:reduce){${RF_H} .mh-gain-light{display:none}}
${RF_H} .mh-enh-list>*+*{margin-top:8px}
${RF_H} .mh-enh-units{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:3px;border-radius:11px;background:#1a2723;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #47574f}
${RF_H} .mh-enh-units>button{min-height:44px;border-radius:9px;font-size:13px;font-weight:900;color:#9fb0a6}
${RF_H} .mh-enh-units>button[aria-pressed="true"]{border:2px solid transparent;color:#ffe9a0;background:${rfStone('#5e8274', 90, 30)};box-shadow:0 0 0 1.5px #0a0d0c;text-shadow:0 0 7px #ffb52e,0 1px 2px #000}
${RF_H} .mh-enh-rows{display:grid;gap:4px;padding:5px;border:2px solid transparent;border-radius:13px;background:${rfStone('#2b453c', 70, 20, RF_IRON)};box-shadow:0 0 0 1px #0a0d0c}
${RF_H} .mh-enh-row{--e:#e9dfc4;display:grid;grid-template-columns:52px minmax(0,1fr) 44px 46px 44px;align-items:center;gap:4px;height:44px;padding-left:8px;border-radius:9px;background:${RF_POLISH};box-shadow:inset 0 1px 3px #000}
${RF_H} .mh-enh-row.is-up{background:linear-gradient(90deg,#3d3410,#16241f 62%);box-shadow:inset 0 0 0 1.5px #e0ad45}
${RF_H} .mh-enh-label{font-size:13px;font-weight:900;color:var(--e);white-space:nowrap}
${RF_H} .mh-enh-value{position:relative;display:flex;align-items:baseline;gap:4px;min-width:0;font-weight:900;white-space:nowrap;font-variant-numeric:tabular-nums}
${RF_H} .mh-enh-value b{font-size:16px;color:#fff}${RF_H} .mh-enh-value i{font-size:10px;font-style:normal;color:#fde047}${RF_H} .mh-enh-value strong{font-size:20px;line-height:1;color:#fde047}
${RF_H} .mh-enh-value em{position:absolute;left:0;right:8px;bottom:-9px;display:flex;gap:2px}${RF_H} .mh-enh-value s{flex:1;height:4px;border-radius:2px;background:#34443d}${RF_H} .mh-enh-value s.on{background:#9fc5b2}${RF_H} .mh-enh-value s.add{background:#fde047}
${RF_H} .mh-enh-btn{width:44px;height:44px;font-size:20px;font-weight:900;line-height:1;color:#fff6dc;border:5px solid transparent;border-radius:14px;background:linear-gradient(#587568,#3c5449) padding-box}
${RF_H} .mh-enh-btn.is-add{color:#2f1b02;background:linear-gradient(#ffdc80 45%,#e2b048 45%) padding-box}${RF_H} .mh-enh-btn:disabled{color:#6c7a73;background:#26302b padding-box}${RF_H} .mh-enh-btn:enabled:active{transform:translateY(2px)}
${RF_H} .mh-enh-row>input{width:100%;height:34px;padding:0 2px;border:1px solid #47574f;border-radius:8px;background:#0b1512;text-align:center;font-size:16px;font-weight:900;color:#fff;outline:none;font-variant-numeric:tabular-nums}${RF_H} .mh-enh-row.is-up>input{border-color:#e0ad45;color:#fde047}${RF_H} .mh-enh-row>input:disabled{opacity:.45}
${RF_H} .mh-enh-note{margin-bottom:0;font-size:11px;font-weight:700;text-align:center;color:#d6e2da}
${RF_H} .mh-enh-tools{display:grid;gap:4px}${RF_H} .mh-enh-tools.is-2{grid-template-columns:1fr 1fr}${RF_H} .mh-enh-tools.is-3{grid-template-columns:repeat(3,minmax(0,1fr))}${RF_H} .mh-enh-tools small{display:block;font-size:11px;line-height:1.3;color:#e9dfc4}
${RF_H} .mh-enh-list.is-sky .mh-enh-row.is-up{background:linear-gradient(90deg,#123a52,#16241f 62%);box-shadow:inset 0 0 0 1.5px #54bcff}${RF_H} .mh-enh-list.is-sky :is(.mh-enh-value strong,.mh-enh-value i){color:#9adcff}${RF_H} .mh-enh-list.is-sky .mh-enh-value s.add{background:#54bcff}
${RF_H} .mh-enh-intro{padding:10px 12px;border-radius:12px;background:${RF_POLISH};box-shadow:0 0 0 1.5px #a3e635;font-size:13px}${RF_H} .mh-enh-intro p{margin:3px 0 6px;font-size:11px;line-height:1.6}${RF_H} .mh-enh-intro>div{display:grid;grid-template-columns:1fr 1.5fr;gap:4px}
${RF_H} .mh-enh-join{display:flex;justify-content:space-between;gap:8px;margin-bottom:0;padding:8px 10px;border-radius:9px;background:${RF_POLISH};font-size:11px;font-weight:700;color:#d6e2da}${RF_H} .mh-enh-join b{color:#fff;text-align:right}
${RF_H} .mh-enh-foot{display:grid;grid-template-columns:96px minmax(0,1fr);gap:4px}
@keyframes mhEnhPulse{0%{opacity:1;transform:translateX(-60%)}35%{opacity:.95}100%{opacity:0;transform:none}}
@keyframes mhEnhNum{0%{transform:scale(1.8);color:#fde047}60%{transform:none;color:#fde047}100%{color:#fff}}
${RF_H} .mh-enh-row.is-pulse{position:relative;overflow:hidden}${RF_H} .mh-enh-row.is-pulse::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:linear-gradient(90deg,#fff6,#ffe08acc 55%,#ffd2572e);box-shadow:inset 0 0 0 2px #ffe9a0;animation:mhEnhPulse 1s ease-out both}${RF_H} .mh-enh-row.is-pulse .mh-enh-value b{transform-origin:0 60%;animation:mhEnhNum 1.1s cubic-bezier(.2,1.2,.4,1) both}
@media(prefers-reduced-motion:reduce){${RF_H} .mh-enh-row.is-pulse::after{display:none}${RF_H} .mh-enh-row.is-pulse .mh-enh-value b{animation:none}}
@media(max-width:359px){${RF_H} .mh-enh-row{grid-template-columns:44px minmax(0,1fr) 44px 38px 44px;gap:2px;padding-left:6px}${RF_H} .mh-enh-value b{font-size:13px}${RF_H} .mh-enh-value strong{font-size:16px}${RF_H} .mh-enh-label{font-size:11px}${RF_H} .mh-enh-power>b{font-size:24px}}
/* 強化と魂格特性: 文字を大きくしても題と戻るボタン、切り替えの字どうしが重ならないようにする。 */
${RF_H} :is([data-mh-screen]:has(>[data-transcend-enhance-tabs]),[data-soul-trait-screen])>.mh-screen-head{flex-wrap:wrap;row-gap:1px}
${RF_H} :is([data-mh-screen]:has(>[data-transcend-enhance-tabs]),[data-soul-trait-screen])>.mh-screen-head>.flex-1{flex-basis:max-content;max-width:100%}
${RF_H} [data-soul-trait-screen]>.mh-screen-head>.flex-1{flex-basis:6em}
${RF_H} [data-soul-trait-screen]>.mh-screen-head>div:last-child{margin-left:auto}
/* 縦の短い画面は説明で高さが埋まるので、一覧と下の操作まで画面ごと送る。 */
@media(orientation:portrait){
${RF_H} [data-soul-trait-screen]{overflow-y:auto}
${RF_H} [data-soul-trait-screen]>[data-soul-trait-list]{min-height:156px}
}
@media(orientation:portrait) and (max-height:719px){
${RF_H} [data-soul-trait-screen]>[data-soul-trait-list]{flex:none;overflow-y:visible;height:max-content}
}
${RF_H} [data-transcend-enhance-tabs]{grid-template-columns:minmax(0,4fr) minmax(0,4fr) minmax(0,5fr);gap:4px}
${RF_H} [data-transcend-enhance-tabs] .mh-tab{white-space:normal;min-width:0;padding-inline:0;text-wrap:balance;word-break:auto-phrase}
${RF_H} :is(.mh-enh-foot,.mh-enh-tools,.mh-enh-intro) button{line-height:1.3;min-width:0;padding-inline:4px;white-space:normal;text-wrap:balance;word-break:auto-phrase}
${RF_H} .mh-enh-foot button>span{min-width:0;max-width:100%;white-space:normal;word-break:normal;overflow-wrap:anywhere;text-wrap:balance}
/* 特性の長い説明と必要Pの行を札の中に収める。 */
${RF_H} [data-soul-trait-list]{grid-auto-rows:max-content}
${RF_H} [data-soul-trait-list]>[data-soul-trait-card].mh-panel>div{flex-shrink:0}
${RF_H} [data-soul-trait-card]>div:last-of-type{flex-wrap:wrap}
${rfLand(`R :is([data-mh-screen]:has(>[data-transcend-enhance-tabs]),[data-soul-trait-screen]):has(>.mh-scroll){grid-template-columns:minmax(0,max(36%,min(48%,264px))) minmax(0,1fr)}
R :is([data-mh-screen]:has(>[data-transcend-enhance-tabs]),[data-soul-trait-screen])>.mh-screen-head [data-screen-title]{flex-wrap:wrap}
R :is([data-mh-screen]:has(>[data-transcend-enhance-tabs]),[data-soul-trait-screen]) .mh-enh-info{right:8px;width:54%}`,420)}
@media(max-width:400px){
${RF_H} [data-soul-trait-screen]>.mh-screen-footer>div{flex-direction:column;gap:1px;align-items:stretch}
${RF_H} [data-soul-trait-screen]>.mh-screen-footer>div>div{padding:0 1px}
}
/* マスモンの詳細の窓: 炎と冠が窓の端で切れず、名前にもかからない大きさ・余白にする(窓そのものの形は 42-refresh-c) */
${RF_H} [data-rfc-window]>div[data-mh-detail-head="soul"]:first-child{grid-template-columns:135px minmax(0,1fr);column-gap:27px;padding:44px 12px 12px}
${RF_H} [data-rfc-window]>div[data-mh-detail-head="soul"]:first-child>div:first-child,${RF_H} [data-rfc-window]>div[data-mh-detail-head="soul"]:first-child>div:first-child>.rounded-full:first-child{width:116px;height:116px}
${RF_H} [data-rfc-window]>div[data-mh-detail-head="soul"]:first-child>div:first-child{margin-left:15px}
${RF_H} [data-rfc-window]>div[data-mh-detail-head="soul"]:first-child .mh-soul-aura{scale:none;--ah:160%;--ar:.79}
${RF_H} [data-rfc-window]>div[data-mh-detail-head="soul"]:first-child>div:last-child{margin-top:-30px}
@media(max-width:359px){${RF_H} [data-rfc-window]>div[data-mh-detail-head="soul"]:first-child{grid-template-columns:100px minmax(0,1fr);column-gap:20px;padding:30px 10px 9px}${RF_H} [data-rfc-window]>div[data-mh-detail-head="soul"]:first-child>div:first-child{margin-left:10px}${RF_H} [data-rfc-window]>div[data-mh-detail-head="soul"]:first-child>div:last-child{margin-top:0}${RF_H} [data-rfc-window]>div[data-mh-detail-head="soul"]:first-child>div:last-child>:first-child>div>:first-child{max-width:100%;margin-top:8px}${RF_H} [data-rfc-window]>div[data-mh-detail-head="soul"]:first-child>div:first-child,${RF_H} [data-rfc-window]>div[data-mh-detail-head="soul"]:first-child>div:first-child>.rounded-full:first-child{width:88px;height:88px}}
/* Ⅳ・Ⅴは、札のまわりまで光が届く(札の影なので、隣の字は隠れない) */
${RF_H} .mh-mb-card:has(.mh-soul-aura.is-stage-4){box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #1a2621,0 0 18px 4px #ff5a4866}
${RF_H} .mh-mb-card:has(.mh-soul-aura.is-stage-5){box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #1a2621,-9px 0 18px 3px #ff8fd06e,9px 0 18px 3px #7ac8ff6e,0 0 26px 7px #ffe08a57}
/* 一覧の札: いまの本番の炎(高さ約115px)より小さくせず、隣の札の字にかからない大きさ */
${RF_H} .mh-mb-card .mh-soul-aura{--ah:136%;--ar:.87}
${RF_H} .mh-soul-aura>canvas{display:block;width:100%;height:100%}
${RF_H} .mh-soul-aura.is-ceremony{opacity:0;animation:mhReincarnationAura 4s cubic-bezier(.2,.75,.25,1) forwards}
/* ---- 儀式の演出(全画面) ---- */
${RF_H} .mh-rite{position:fixed;inset:0;z-index:52000;overflow:hidden;background:#07100d;color:#fff3cf;touch-action:manipulation;user-select:none;-webkit-user-select:none;contain:strict;padding-top:env(safe-area-inset-top)}
${RF_H} .mh-rite [data-rite]{position:absolute}
${RF_H} .mh-rite :is([data-rite="cam"],[data-rite="cam2"],[data-rite="face"],[data-rite="glow"],[data-rite="blur"],[data-rite="sheen"],[data-rite="mon"],[data-rite="sub"]){will-change:transform}
${RF_H} .mh-rite :is([data-rite="cam"],[data-rite="cam2"],[data-rite="dim"],[data-rite="foot"],[data-rite="flash"],[data-rite="back"],[data-rite="front"]){inset:0;width:100%;height:100%;pointer-events:none}
${RF_H} .mh-rite:not([data-ready="1"])>:not([data-rite="result"]){visibility:hidden}
${RF_H} .mh-rite:not([data-ready])>[data-rite="result"]{visibility:hidden}
${RF_H} .mh-rite [data-rite="dim"]{background:#040a10;opacity:0}
${RF_H} .mh-rite [data-rite="foot"]{top:auto;height:48%;background:linear-gradient(#07100d00,#07100df2 48%);opacity:0}
${RF_H} .mh-rite [data-rite="flash"]{background:#fff6dc;opacity:0}
${RF_H} .mh-rite [data-rite="mon"]{max-width:none;object-fit:contain;object-position:50% 100%;transform-origin:50% 60%;opacity:0}
/* 立ち絵の真ん中は monsterArtStyle がそろえる。ここでは下合わせだけを伝える */
${RF_H} :is(.mh-rite,.mh-enh-mon,[data-masu-register-art]){--mh-art-py:100%}
${RF_H} .mh-rite canvas[data-white]{display:block;width:100%!important;height:100%!important;object-fit:contain;object-position:50% 100%}
${RF_H} .mh-rite [data-rite="place"]{max-width:none;pointer-events:none}${RF_H} .mh-rite :is([data-rite="wet"],[data-rite="haze"]){pointer-events:none}${RF_H} .mh-rite [data-rite="haze"]{left:0;top:0;width:100%}${RF_H} .mh-rite[data-mh-rite="dye"] [data-rite="mon"]{opacity:1}@media(min-aspect-ratio:1/1){${RF_H} .mh-rite[data-mh-rite="dye"] [data-rite="foot"]{top:0;left:36%;width:64%;height:100%;background:linear-gradient(90deg,#07100d00,#07100d 54%)!important}}
${RF_H} .mh-rite-inks{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 14px;padding:4px 0 2px}${RF_H} .mh-rite-inks>span{display:grid;justify-items:center;gap:6px;min-width:28px;font-size:13px;font-weight:900;line-height:1.2;color:#fff3cf}
${RF_H} .mh-rite-inks.is-many{flex-wrap:nowrap;gap:clamp(6px,2.4vw,14px)}${RF_H} .mh-rite-inks.is-many>span{min-width:0}@media(max-width:359px){${RF_H} .mh-rite-inks.is-many i{width:24px;height:24px;font-size:11px}}
${RF_H} .mh-rite-inks i{display:grid;place-items:center;font-size:13px;font-style:normal;line-height:1;width:28px;height:28px;border-radius:50%;box-shadow:inset 0 2px 3px #ffffff70,inset 0 -3px 4px #0006,0 0 0 2px #0a0d0c,0 0 0 3.5px #d9a441}${RF_H} .mh-rite-inks i.is-none{color:#d6e2da;background:#38544a;box-shadow:inset 0 2px 4px #000a,0 0 0 2px #0a0d0c,0 0 0 3.5px #5c6b63}
${RF_H} .mh-rite [data-rite="shade"]{border-radius:50%;background:radial-gradient(closest-side,#000d,#0000);opacity:0}
${RF_H} .mh-rite-result{left:0;right:0;bottom:0;width:min(420px,100%);margin:0 auto;padding:0 14px calc(12px + env(safe-area-inset-bottom))}
${RF_H} .mh-rite-name{position:relative;z-index:1;display:flex;align-items:baseline;gap:8px;width:max-content;max-width:92%;margin:0 auto -14px;padding:6px 20px;border:3px solid transparent;border-radius:12px;background:${rfStone('#5e8274', 90, 30)};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #3b2a12;font-weight:900;line-height:1.35;white-space:nowrap}
${RF_H} .mh-rite-name>b{min-width:0;overflow:hidden;text-overflow:ellipsis;font-size:20px;${RF_CARVE}}
${RF_H} .mh-rite-name>span{font-size:16px;color:#ffe9a0;text-shadow:0 1px 2px #000}
${RF_H} .mh-rite-plate{margin-bottom:10px;padding:18px 8px 9px;border:3px solid transparent;border-radius:14px;background:${rfStone('#38544a', 30, 0)};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #3b2a12}
${RF_H} .mh-rite-plate>p{margin:0 4px 4px;font-size:11px;font-weight:700;line-height:1.4;text-align:right;color:#e9dfc4;text-shadow:0 1px 2px #000}
${RF_H} .mh-rite-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
${RF_H} .mh-rite-stats>div{display:grid;grid-template-columns:auto minmax(0,1fr) 40px;align-items:center;gap:4px;height:38px;padding:0 8px;border-radius:9px;background:${RF_POLISH};box-shadow:inset 0 1px 3px #000,0 0 0 1px #3b4a43;font-variant-numeric:tabular-nums;white-space:nowrap}
${RF_H} .mh-rite-stats i{font-size:13px;font-style:normal;font-weight:900;color:#d6e2da}
${RF_H} .mh-rite-stats b{font-size:20px;font-weight:900;text-align:right}
${RF_H} .mh-rite-stats u{font-size:16px;font-weight:900;text-align:right;text-decoration:none;color:#9fb0a6}
${RF_H} .mh-rite-stats .is-up u{color:#fde047}${RF_H} .mh-rite-stats .is-down u{color:#ff8f86}
${RF_H} .mh-rite-plate>p.is-note{margin:0 4px;font-size:13px;line-height:1.6;text-align:left;color:#fff3cf}
${RF_H} .mh-rite-skip{position:absolute;right:0;bottom:calc(6px + env(safe-area-inset-bottom));min-width:104px;min-height:48px;padding:0 16px;font-size:13px;font-weight:900;color:#e9dfc4;text-shadow:0 1px 3px #000}
${RF_H} .mh-rite-skip.is-often{right:14px;bottom:calc(16px + env(safe-area-inset-bottom));border:2px solid transparent;border-radius:12px;color:#fff6dc;background:${rfStone('#587568', 150, 40)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_H} .mh-rite-stop{grid-column:1/-1;margin:2px 4px 0;font-size:11px;line-height:1.5;color:#ffe9a0}
${RF_H} .mh-rite-word{left:0;right:0;bottom:calc(64px + env(safe-area-inset-bottom));margin:0;padding:0 16px;text-align:center;font-size:16px;font-weight:900;color:#fff3cf;text-shadow:0 1px 4px #000,0 0 12px #000}
/* 一覧の上の説明の1行は、背景の絵に重ならないよう、濃い台に載せる */
${RF_H} [data-mh-screen]:has(>.mhp-hero.band)>.mh-screen-note{margin-bottom:8px;padding:6px 10px;border-radius:9px;background:${RF_POLISH};box-shadow:0 0 0 1px #47574f;font-size:11px;color:#fff3cf;text-align:left}
/* ---- 神殿の一覧の札 ---- 選べない札は、絵と数字だけを沈めて、理由の字は読めるままにする */
${RF_H} .mh-mb-card.is-temple:disabled{opacity:1;background:#1c2824;box-shadow:inset 0 0 0 1px #34443d}
${RF_H} .mh-mb-card.is-temple:disabled>div:first-child{opacity:.42;filter:saturate(.5)}${RF_H} .mh-mb-card.is-temple:disabled .mh-soul-aura{display:none}
${RF_H} .mh-mb-card.is-temple:disabled .mh-monster-card-name{color:#a9b8b0}
${RF_H} .mh-mb-card.is-temple>div:not(:first-child){height:auto!important;min-height:0;overflow:visible}${RF_H} .mh-mb-card.is-temple>div:has(>.font-mono){margin-top:auto}
/* ---- 寄付の確認と結果の窓 ---- */
${RF_H} .mh-temple-win{border:3px solid transparent!important;background:linear-gradient(#14231ee0,#101c18e0) padding-box,var(--st-skin,none) 0 0/300px padding-box,linear-gradient(#2d4a40,#2d4a40) padding-box,${RF_GOLD}!important;box-shadow:0 0 0 2px #0a0d0c,0 16px 40px #000c!important;color:#fff3cf}
${RF_H} .mh-temple-win h3{color:#fff3cf;${RF_CARVE}}
${RF_H} .mh-temple-win button{border:2px solid transparent;border-radius:12px;font-size:13px;color:#fff6dc;background:${rfStone('#587568', 150, 40)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_H} .mh-temple-win button:last-child{border-width:3px;font-size:16px;color:#2f1b02;background:${rfStone('#e2b048', 20, 70)};box-shadow:0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #6b430f}
/* モンスターの絵・オーラ・★・題字 */
${RF_H} .mh-rite :is([data-rite="mon"],[data-rite="sub"]){transform-origin:50% 48%}
${RF_H} .mh-rite div:is([data-rite="mon"],[data-rite="sub"]) :is(img,canvas){object-position:50% 100%}
${RF_H} .mh-rite :is([data-rite="aura-from"],[data-rite="aura-to"]){transform-origin:50% 80%;opacity:0}
${RF_H} .mh-rite :is([data-rite="aura-from"],[data-rite="aura-to"])>canvas{position:absolute;left:-4%;top:-96%;width:108%;height:210%}${RF_H} .mh-rite [data-rite="aura-to"]>canvas{-webkit-mask-image:linear-gradient(#0000,#000 16%);mask-image:linear-gradient(#0000,#000 16%)}
${RF_H} .mh-rite [data-rite="word"]>span{display:inline-block}
${RF_H} .mh-rite [data-rite="word"]{opacity:0;font-size:104px;font-weight:900;line-height:1;letter-spacing:.06em;white-space:nowrap;color:#fff3c0;-webkit-text-stroke:10px #5a3208;paint-order:stroke fill;text-shadow:0 6px 0 #2a1604}
${RF_H} .mh-rite-badge{display:flex;justify-content:center;align-items:center;gap:4px;height:26px;margin-bottom:5px;font-size:22px;line-height:1}
${RF_H} .mh-rite-badge .mh-rebirth-stars{display:flex;justify-content:center;align-items:center;gap:4px;position:static;transform:none}${RF_H} .mh-rite-badge .mh-rebirth-stars>*{font-size:22px!important}${RF_H} .mh-rite-badge .mh-rebirth-stars>img{width:22px!important;height:22px!important}
${RF_H} .mh-rite-stats>.is-wide{grid-column:1/-1;grid-template-columns:auto minmax(0,1fr) auto}
${RF_H} .mh-rite-stats>div:not(.is-wide):not(:has(u)){grid-template-columns:auto minmax(0,1fr)}
${RF_H} .mh-rite:not([data-mh-rite="disc"]) .mh-rite-stats>div:not(.is-wide):has(u){grid-template-columns:auto minmax(0,1fr) auto}
${RF_H} .mh-rite-stats i{min-width:0;overflow:hidden;text-overflow:ellipsis}
${RF_H} .mh-rite:not([data-mh-rite="disc"]) .mh-rite-stats>div{height:36px}
@media(max-width:359px){${RF_H} .mh-rite-result{padding-left:8px;padding-right:8px}${RF_H} .mh-rite-stats>div{grid-template-columns:auto minmax(0,1fr) 32px;gap:2px;padding:0 6px}${RF_H} .mh-rite-stats b{font-size:16px}${RF_H} .mh-rite-stats u{font-size:13px}}
@media(min-aspect-ratio:1/1){${RF_H} .mh-rite-result{left:auto;right:0;width:46%;top:50%;bottom:auto;translate:0 -50%;padding:0 calc(14px + env(safe-area-inset-right)) 0 0}${RF_H} .mh-rite [data-rite="foot"]{top:0;left:44%;width:56%;height:100%;background:linear-gradient(90deg,#07100d00,#07100dd9 30%)}}
/* 背の低い画面の窓: 中身だけを送り、下のボタンはいつも見える(2026-12-24 まとめて転生の確認と、仲良し度のごほうび一覧で、ボタンが画面の下に隠れていた)。38px は窓の縁と内側の余白 */
@media(max-height:680px){${RF_H} .mh-mframe [data-reincarnate-bulk-confirm]{max-height:calc(var(--mh-vh) - max(16px,env(safe-area-inset-top)) - max(16px,env(safe-area-inset-bottom)) - 38px);overflow-y:auto;overscroll-behavior:contain}${RF_H} .mh-mframe [data-reincarnate-bulk-confirm]>[data-reincarnate-bulk-list]{max-height:none}${RF_H} .mh-mframe [data-reincarnate-bulk-confirm]>:last-child{position:sticky;z-index:2;bottom:0;padding:8px 0 5px;background:#1b332a;box-shadow:0 -8px 10px #1b332a}
${RF_H} .mh-mframe [data-assistant-bond-reward-list]{display:flex;flex-direction:column;max-height:calc(var(--mh-vh) - max(16px,env(safe-area-inset-top)) - max(16px,env(safe-area-inset-bottom)) - 38px)}${RF_H} .mh-mframe [data-assistant-bond-reward-list]>*{flex:none}${RF_H} .mh-mframe [data-assistant-bond-reward-list]>ol{flex:0 1 auto;min-height:0}}
/* まとめて転生は取り消せないので、得る物・失う物・ダイヤの合計がボタンと一緒に見えるように並べる。縦は一覧より先に、横は一覧の右に */
@media(orientation:portrait) and (max-height:680px){${RF_H} .mh-mframe [data-reincarnate-bulk-confirm]{display:flex;flex-direction:column}${RF_H} .mh-mframe [data-reincarnate-bulk-confirm]>*{flex:none}${RF_H} .mh-mframe [data-reincarnate-bulk-confirm]>ul{order:1}${RF_H} .mh-mframe [data-reincarnate-bulk-confirm]>ul+div+p,${RF_H} .mh-mframe [data-reincarnate-bulk-confirm]>ul+p+div+p{order:2}${RF_H} .mh-mframe [data-reincarnate-bulk-confirm]>:last-child{order:3}}
@media(orientation:landscape) and (max-height:500px){${RF_H} .mh-mframe [data-reincarnate-bulk-confirm]{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);column-gap:12px;align-content:start}${RF_H} .mh-mframe [data-reincarnate-bulk-confirm]>*{grid-column:2;margin-top:6px!important}${RF_H} .mh-mframe [data-reincarnate-bulk-confirm]>h3,${RF_H} .mh-mframe [data-reincarnate-bulk-confirm]>h3+p,${RF_H} .mh-mframe [data-reincarnate-bulk-confirm]>:last-child{grid-column:1/-1;margin-top:0!important}${RF_H} .mh-mframe [data-reincarnate-bulk-confirm]>[data-reincarnate-bulk-list][data-reincarnate-bulk-list]{grid-column:1;grid-row:3/span 4;align-self:start;max-height:calc(var(--mh-vh) - 196px);overflow-y:auto}${RF_H} .mh-mframe [data-reincarnate-bulk-confirm]>:last-child{grid-row:8;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr)}${RF_H} .mh-mframe [data-reincarnate-bulk-confirm] .p-3{padding:7px 9px;font-size:11px}${RF_H} .mh-mframe>div:has(>[data-reincarnate-bulk-confirm]){max-width:min(680px,100%)}}
`;
