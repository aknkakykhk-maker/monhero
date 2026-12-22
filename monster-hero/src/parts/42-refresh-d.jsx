// 全画面の一新 D組 = 神殿(2026-12-22)。入口・中の画面・儀式の演出・魂格オーラの見た目。印 html[data-mh-refresh] の端末だけに効く。
// 42-refresh-stone.jsx の終わりで、ほかの決まりとまとめて head へ入れる。動きの中身は 43-rite-engine.jsx / 43-rite-fx.jsx
const refreshDCss = () => `
/* ---- 魂格オーラ: 1体1枚の canvas。箱の2.4倍の升を、箱の下の端が升の89%に来るように置く ---- */
${RF_H} .mh-soul-aura{position:absolute;z-index:-1;left:-70%;top:-114%;width:240%;height:240%;display:block;pointer-events:none}
${RF_H} .mh-soul-aura.is-small{left:-55%;top:-87%;width:210%;height:210%}
${RF_H} .mh-soul-aura.is-battle{left:-46%;top:-49%;width:192%;height:192%}
/* バトルの枠: 名前の行は、いつもオーラより手前・濃い地の上 */
${RF_H} [data-mh-slot-name]:has(~* .mh-soul-aura){position:relative;z-index:40;background:#1a0d12e6}
${RF_H} .mh-soul-aura.is-home{left:-51%;top:-79%;width:202%;height:202%}
/* 詳細の頭: 炎が名前にかからず、窓の端で切れないだけの余白を取る */
${RF_H} [data-mh-detail-head="soul"]{gap:28px;padding:50px 0 18px 28px}
${RF_H} [data-mh-detail-head="soul"]>:last-child{position:relative;z-index:1;margin-top:-46px}
${RF_H} [data-mh-detail-head="soul"]>:last-child>.flex{flex-wrap:wrap}
${RF_H} [data-mh-detail-head="soul"] .mh-soul-aura{left:-58%;top:-96%;width:216%;height:216%}
@media(max-width:359px){${RF_H} [data-mh-detail-head="soul"]{gap:20px;padding-left:22px}}
/* 魂格の印は、体に重ねず炎の右下の外へ */
${RF_H} [data-mh-detail-head="soul"] .mh-soul-rank-badge{left:-26px;right:auto;top:auto;bottom:-14px;scale:1.25}
/* Ⅳ・Ⅴは、札のまわりまで光が届く(札の影なので、隣の字は隠れない) */
${RF_H} .mh-mb-card:has(.mh-soul-aura.is-stage-4){box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #1a2621,0 0 18px 4px #ff5a4866}
${RF_H} .mh-mb-card:has(.mh-soul-aura.is-stage-5){box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #1a2621,-9px 0 18px 3px #ff8fd06e,9px 0 18px 3px #7ac8ff6e,0 0 26px 7px #ffe08a57}
/* 一覧の札: いまの本番の炎(高さ約115px)より小さくせず、隣の札の字にかからない大きさ */
${RF_H} .mh-mb-card .mh-soul-aura{left:-16%;top:-17%;width:132%;height:132%}
${RF_H} .mh-soul-aura>canvas{display:block;width:100%;height:100%}
${RF_H} .mh-soul-aura.is-ceremony{opacity:0;animation:mhReincarnationAura 4s cubic-bezier(.2,.75,.25,1) forwards}
/* ---- 儀式の演出(全画面) ---- */
${RF_H} .mh-rite{position:fixed;inset:0;z-index:52000;overflow:hidden;background:#07100d;color:#fff3cf;touch-action:manipulation;user-select:none;-webkit-user-select:none;contain:strict;padding-top:env(safe-area-inset-top)}
${RF_H} .mh-rite [data-rite]{position:absolute}
${RF_H} .mh-rite :is([data-rite="cam"],[data-rite="cam2"],[data-rite="dim"],[data-rite="foot"],[data-rite="flash"],[data-rite="back"],[data-rite="front"]){inset:0;width:100%;height:100%;pointer-events:none}
${RF_H} .mh-rite:not([data-ready="1"])>:not([data-rite="result"]){visibility:hidden}
${RF_H} .mh-rite:not([data-ready])>[data-rite="result"]{visibility:hidden}
${RF_H} .mh-rite [data-rite="dim"]{background:#040a10;opacity:0}
${RF_H} .mh-rite [data-rite="foot"]{top:auto;height:48%;background:linear-gradient(#07100d00,#07100df2 48%);opacity:0}
${RF_H} .mh-rite [data-rite="flash"]{background:#fff6dc;opacity:0}
${RF_H} .mh-rite [data-rite="mon"]{max-width:none;object-fit:contain;object-position:50% 100%;transform-origin:50% 60%;opacity:0}
${RF_H} .mh-rite :is([data-rite="mon"],[data-rite="sub"]).is-lit{filter:brightness(0) invert(1)}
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
/* モンスターの絵・オーラ・★・題字 */
${RF_H} .mh-rite :is([data-rite="mon"],[data-rite="sub"]){transform-origin:50% 48%}
${RF_H} .mh-rite div:is([data-rite="mon"],[data-rite="sub"]) :is(img,canvas){object-position:50% 100%!important}
${RF_H} .mh-rite :is([data-rite="aura-from"],[data-rite="aura-to"]){transform-origin:50% 80%;opacity:0}
${RF_H} .mh-rite :is([data-rite="aura-from"],[data-rite="aura-to"])>canvas{position:absolute;left:-22%;top:-52%;width:144%;aspect-ratio:1}
${RF_H} .mh-rite [data-rite="star"]{font-size:64px;line-height:1;opacity:0;filter:drop-shadow(0 0 9px #ffb52e) drop-shadow(0 3px 0 #6b430f)}
${RF_H} .mh-rite [data-rite="star"]>*{width:60px!important;height:60px!important;font-size:64px!important;line-height:1!important}
${RF_H} .mh-rite [data-rite="word"]{opacity:0;font-size:104px;font-weight:900;line-height:1;letter-spacing:.06em;white-space:nowrap;color:#fff3c0;-webkit-text-stroke:10px #5a3208;paint-order:stroke fill;text-shadow:0 6px 0 #2a1604}
${RF_H} .mh-rite-badge{display:flex;justify-content:center;align-items:center;gap:4px;height:26px;margin-bottom:5px;font-size:22px;line-height:1}
${RF_H} .mh-rite-badge>*{font-size:22px!important}${RF_H} .mh-rite-badge>img{width:22px!important;height:22px!important}
${RF_H} .mh-rite-stats>.is-wide{grid-column:1/-1;grid-template-columns:auto minmax(0,1fr) auto}
${RF_H} .mh-rite-stats>div:not(.is-wide):not(:has(u)){grid-template-columns:auto minmax(0,1fr)}
${RF_H} .mh-rite:not([data-mh-rite="disc"]) .mh-rite-stats>div:not(.is-wide):has(u){grid-template-columns:auto minmax(0,1fr) auto}
${RF_H} .mh-rite-stats i{min-width:0;overflow:hidden;text-overflow:ellipsis}
${RF_H} .mh-rite:not([data-mh-rite="disc"]) .mh-rite-stats>div{height:36px}
@media(max-width:359px){${RF_H} .mh-rite-result{padding-left:8px;padding-right:8px}${RF_H} .mh-rite-stats>div{grid-template-columns:auto minmax(0,1fr) 32px;gap:2px;padding:0 6px}${RF_H} .mh-rite-stats b{font-size:16px}${RF_H} .mh-rite-stats u{font-size:13px}}
@media(min-aspect-ratio:1/1){${RF_H} .mh-rite-result{left:auto;right:0;width:46%;top:50%;bottom:auto;translate:0 -50%;padding:0 calc(14px + env(safe-area-inset-right)) 0 0}${RF_H} .mh-rite [data-rite="foot"]{top:0;left:44%;width:56%;height:100%;background:linear-gradient(90deg,#07100d00,#07100dd9 30%)}}
`;
