// ===== モンヒロサクセスの素材(2026-12-22 社長「もっと頑張って仕上げてみて」) =====
// 木の看板・金の縁・印・庭を、立体から描き出した絵に替える(元の道具: tools/ui/render-kit/)。いまはメイン画面1枚の見本。
// 'a' = 並びは今と同じ / 'b' = 庭を画面の上半分いっぱいに広げ、情報を上に重ねる / 'c' = 庭を上いっぱい・情報はその下
// b と c は、助手の吹き出しを庭の下のふちに重ねる。行動のボタンの場所と順番はどれも同じ
// 公開の印 RELEASE_FLAGS.monsucKit(偽)の後ろ。見本を撮るときだけ window.__MSX_KIT = 'a' | 'b'。何も保存しない
const msxKit = () => (typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.monsucKit) || (typeof window !== 'undefined' && window.__MSX_KIT) || '';
const MSX_KIT_ART = Object.freeze({ imageDir: 'images/success/scenes-3d', done: ['home-spring-day', 'home-spring-night'] });
const msxKitBg = (name) => (msxKit() && MSX_KIT_ART.done.includes(name) ? `${MSX_KIT_ART.imageDir}/${name}.webp` : null);
// 印の並び(images/success/kit/icons.webp・横6つ)。tools/ui/render-kit/icons.py の SET と同じ順
const MSX_KIT_ICONS = ['rest', 'train', 'stats', 'clinic', 'play', 'shugyo', 'cup', 'bag', 'look', 'log', 'menu', 'pause', 'life', 'stress', 'loyal', 'pop', 'pow', 'wise', 'hit', 'eva', 'tough', 'apt', 'tag', 'peak', 'spring'];
const msxKitIcon = (k) => { const i = msxKit() ? MSX_KIT_ICONS.indexOf(k) : -1; return i < 0 ? null : <i className="msx-mk k3" aria-hidden="true" style={{ backgroundPosition: `${(i % 6) * 20}% ${Math.floor(i / 6) * 25}%` }}/>; };
// 編成の列などの小さい顔(42px以下・染色なし)は、本体と同じ範囲を先に切り取った小さい写しを使う(tools/image/make-monster-face-small.js)
const MSX_FACE_S = Object.freeze({ imageDir: 'images/monster-face-s', ids: ['Mocchi', 'Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Mia', 'Pandora', 'Monol', 'Oboro', 'Plant', 'Zan', 'Eiki', 'KenshiMocchi', 'Mitarashi', 'Ark', 'Iblis', 'Snegurochka', 'Undine', 'Yaobikuni', 'Yggdrasil', 'MelWhip', 'Melody', 'Kuromy', 'Ghost', 'Spooky', 'Illumine', 'Dreamy', 'Kyubi', 'Orihime', 'Floriel'] });
const msxFaceS = (species, colors) => (msxKit() && MSX_FACE_S.ids.includes(species) && !(Array.isArray(colors) && colors.some(Boolean)) ? `${MSX_FACE_S.imageDir}/${species}.webp` : '');
const msxFaceSm = (src) => (msxKit() && typeof mhSmallArt === 'function' ? mhSmallArt(src) : src);
const MSX_KIT_H = '.msx.kit:has(:is(.v-scene.home,[data-msx-train-swipe]))'; // 素材を使う画面(メイン・トレーニング)
// 親の部品に data-ki="名前" を付けると、その前に印を描く(印のための部品を増やさない)
const MSX_KIT_KI = `.msx.kit [data-ki]::before{content:'';display:inline-block;flex:none;width:20px;height:20px;margin-right:2px;vertical-align:middle;background:url("images/success/kit/icons.webp") 0 0/600% 500% no-repeat}` + MSX_KIT_ICONS.map((k, i) => `.msx.kit [data-ki="${k}"]::before{background-position:${(i % 6) * 20}% ${Math.floor(i / 6) * 25}%}`).join('');
const MSX_KIT_CSS = MSX_KIT_KI + `
.msx.kit .msx-mk.k3{background:url("images/success/kit/icons.webp") 0 0/600% auto no-repeat;font-style:normal;overflow:hidden;width:20px;height:20px;margin-right:1px}
H{background:linear-gradient(180deg,#0000 40%,#0006),#1c120b url("images/success/kit/desk.webp") 50% 100%/cover no-repeat}
H .v-pf.tag::after{content:'';width:17px;height:17px;right:-7px;top:-9px;background:url("images/success/kit/icons.webp") 80% 75%/600% auto no-repeat}
H .v-ft{background:none;border-top:0}
/* 看板(角と辺を分けた1枚の絵を伸ばす) */
H .v-p:not(.main){background:none;border:12px solid;border-image:url("images/success/kit/board.webp") 40 fill/12px stretch;border-radius:12px;box-shadow:0 5px 5px -1px #0009;padding:0;color:#3a2010;text-shadow:0 1px 0 #fff3d0b3;overflow:visible}
H .v-p.off.off{border-image-source:url("images/success/kit/boardoff.webp");color:#e4e2da;text-shadow:0 1px 0 #0008;box-shadow:none;filter:none}H .v-p.off.off small{color:#dcdad2}
H .v-p:not(.main) small{color:#5a3617;font-size:11px;font-weight:800}H .v-p small.pt{color:#a3210a}
H .v-p:not(.main){margin:0;line-height:1.15}H .v-p:not(.main) .e{height:32px;margin:-5px 0 1px}H .v-p .e::before{width:40px;height:40px;margin:-6px 0 0;filter:drop-shadow(0 2px 1px #0006)}
H .v-p.off .e::before{filter:grayscale(1) brightness(.9)}
H .v-p.main:not(.worn){background:none;border:0;border-image:none;box-shadow:none;overflow:visible;isolation:isolate;font-size:20px;letter-spacing:-.03em;padding:4px 6px 0;-webkit-text-stroke:5px #7a2506;paint-order:stroke fill;text-shadow:0 3px 0 #5b1a03}
H .v-p.main:not(.worn)::before{content:'';position:absolute;z-index:-1;left:-13px;right:-13px;top:-25px;bottom:-5px;background:url("images/success/kit/hero.webp") 0 0/100% 100% no-repeat;filter:drop-shadow(0 5px 3px #0008)}
H .v-p.main small{font-size:11px;letter-spacing:-.05em;-webkit-text-stroke:3px #7a2506;text-shadow:none}H .v-p.main small::before{width:20px;height:20px;margin:-4px 1px -2px 0;vertical-align:middle}
H .v-p.main .mt{padding-left:18px}H .v-p.main .mt::before{position:absolute;left:-10px;top:-16px;width:58px;height:58px;margin:0;filter:drop-shadow(0 2px 1px #0007)}
H .v-act{margin-top:14px;gap:8px}H .v-act+.v-act{margin-top:9px}
H .v-p:not(.main):enabled:active{transform:translateY(4px);box-shadow:0 1px 1px #000a}
H .v-p.main:not(.worn):enabled:active{transform:translateY(4px) scale(.985);box-shadow:none}
H .v-p::after{left:0;right:0;top:0;bottom:0;width:auto;transform:none;border-radius:8px;background:linear-gradient(105deg,#fff0 30%,#ffffffb3 50%,#fff0 70%) 180% 0/60% 100% no-repeat}H .v-p:enabled:active::after{animation:msxKitSweep .38s ease-out}
@keyframes msxKitSweep{from{background-position:-120% 0}to{background-position:220% 0}}
H .v-ft>button:not(.go){background:none!important;border:11px solid!important;border-image:url("images/success/kit/foot.webp") 40 fill/12px stretch!important;box-shadow:0 4px 4px -1px #0008!important;padding:0;color:#ffeecb;font-size:15px!important;text-shadow:0 2px 0 #2b1405}
H .v-ft>button::before{width:28px;height:28px;margin:-7px 4px -7px 0;vertical-align:middle}
.msx.kit.land:has(.v-scene.home) :is(.v-hd,.v-band){background:#1a0f08e6}H .v-hd .bk.pause{background:none;border:10px solid;border-image:url("images/success/kit/foot.webp") 40 fill/11px stretch;box-shadow:0 3px 3px #0007;padding:0 2px;color:#ffeecb;text-shadow:0 2px 0 #2b1405}H .v-hd .bk.pause::before{width:20px;height:20px;margin:-4px 1px -4px -3px;vertical-align:middle}
/* 持ち物・詳しく・編成・能力 */
H .v-under{position:relative;z-index:3}H .v-bagb{overflow:visible;background:none;border:9px solid;border-image:url("images/success/kit/board.webp") 40 fill/10px stretch;box-shadow:0 4px 4px -1px #0008;padding:0;color:#3a2010}H .v-bagb::before{position:static;border-radius:0;width:36px;height:36px;min-height:36px;margin:-16px auto -5px;display:block;filter:drop-shadow(0 2px 1px #0006)}H .v-bagb small{font-size:10.5px;white-space:nowrap}
H .v-bagb>i{z-index:2;right:-13px;top:-14px}
H .v-party.row,H .v-st{background:#1a0f08cc;border:0;border-radius:9px;box-shadow:0 0 0 1.5px #c9963f,inset 0 2px 5px #000a}
H .v-st .v-sthd{background:none;border-bottom:1px solid #c9963f66}
H .v-st>div{border-left:1px solid #c9963f40;box-shadow:none}
H .v-st small[data-ki]::before{width:15px;height:15px;margin:-3px 1px -2px 0;vertical-align:middle}H .v-st small{white-space:nowrap;letter-spacing:-.06em}
H .v-sttg{background:none;border:8px solid;border-image:url("images/success/kit/board.webp") 40 fill/9px stretch;box-shadow:none;padding:0 1px;color:#3a2010}H .v-sttg::before{width:18px;height:18px;margin:-4px 0;vertical-align:middle}
/* 助手の吹き出し・名札 */
H .v-sayrow .bub{background:none;border:10px solid;border-image:url("images/success/kit/talk.webp") 34 fill/11px stretch;box-shadow:none;padding:0 3px;filter:drop-shadow(0 2px 2px #0007)}
H .v-scene.home .msx-roam .v-nm{bottom:calc(var(--mb,25%) - 30px)}H .v-nm{background:none;border:8px solid;border-image:url("images/success/kit/board.webp") 40 fill/9px stretch;box-shadow:none;padding:0 5px;color:#3a2010;filter:drop-shadow(0 2px 2px #0008)}
H .v-chip{background:#1a0f08d9;border:0;box-shadow:0 0 0 1.5px #d9a94c;border-radius:7px}H .v-chip.hot{background:#b8330f;box-shadow:0 0 0 1.5px #ffd96a,0 2px 3px #0008}
H .v-chip::before{width:20px;height:20px;margin:-4px 1px -3px -2px;vertical-align:middle}
/* ゲージ: 金の管 */
H .v-ga .tr{height:18px;border:0;background:none;box-shadow:none;border-radius:9px;overflow:visible;isolation:isolate}
H .v-ga .tr::before{content:'';position:absolute;inset:0;z-index:-1;border:9px solid;border-image:url("images/success/kit/gauge.webp") 26 fill/9px stretch}
H .v-ga .tr i{top:4px;bottom:4px;left:4px;height:auto;border-radius:5px;max-width:calc(100% - 8px);box-shadow:inset 0 3px 0 #ffffff80,inset 0 -3px 0 #0003}
H .v-ga .tr::after{inset:4px;border-radius:5px;background:repeating-linear-gradient(90deg,#0000 0 calc(25% - 1px),#0006 calc(25% - 1px) 25%)}
H .v-ga>span::before{width:24px;height:24px;margin:-4px 2px -4px -4px}H .v-b3 [data-ki]::before{width:20px;height:20px;margin:-4px 0}
/* 庭 */
H .v-scene.home .sh{background:none!important}H .v-scene.home .sh::after,H .v-scene.home::after{display:none!important}
H .v-scene.home .bg{object-position:50% 100%;max-width:none}
H .v-scene.home .gr{height:7%;background:radial-gradient(ellipse,#1c0d06d9 0,#1c0d0680 42%,#1c0d0600 72%)}
/* --- A: 並びは今と同じ --- */
.msx.kit-a:has(.v-scene.home) .v-hd,.msx.kit-a:has(.v-scene.home) .v-band{background:#1a0f08a6}
.msx.kit-a:has(.v-scene.home) .v-band{border-bottom:2px solid #d9a94c}
.msx.kit-a .v-scene.home{border:13px solid;border-image:url("images/success/kit/frame.webp") 62/21px stretch;border-radius:14px;box-shadow:0 5px 6px #0008;background:none}
.msx.kit-a .v-scene.home .bg{inset:-7px;width:calc(100% + 14px);height:calc(100% + 14px);object-position:50% 68%}
/* --- B: 庭を上半分いっぱいに --- */
.msx.kit-w:has(.v-scene.home) .v-body{overflow:visible}
.msx.kit-w:not(.land):has(.v-scene.home) .v-hd,.msx.kit-w:not(.land):has(.v-scene.home) .v-band,.msx.kit-w:not(.land):has(.v-scene.home) .v-sayrow{position:relative;z-index:3;background:none;border:0;box-shadow:none}
.msx.kit-w:not(.land):has(.v-scene.home) .v-hd .ti,.msx.kit-b:has(.v-scene.home) .v-band :is(.ph,.ph small,.n,.v-pow small,.v-ga>span,.v-ga b,.v-b3 span){-webkit-text-stroke:3px #160a1c;paint-order:stroke fill}
.msx.kit-w:not(.land):has(.v-scene.home) .v-body>*{order:3}.msx.kit-w:not(.land):has(.v-scene.home) .v-body>.v-scene.home{order:1;margin:-44px -10px -14px;z-index:0;border:0;border-radius:0;box-shadow:none;overflow:visible;background:none}.msx.kit-w:not(.land):has(.v-scene.home) .v-body>.v-sayrow{order:2;margin-top:-46px;margin-bottom:2px}
.msx.kit-w:not(.land):has(.v-scene.home).kit-b .v-body>.v-band{order:0}.msx.kit-w:not(.land):has(.v-scene.home).kit-b .v-body>.v-scene.home{margin-top:-182px}.msx.kit-w:not(.land):has(.v-scene.home).kit-b .v-body>.v-sayrow{margin-bottom:8px}
.msx.kit-w:not(.land):has(.v-scene.home) .v-scene.home .bg{height:calc(100% + 10px);-webkit-mask:linear-gradient(#000 92%,#0000);mask:linear-gradient(#000 92%,#0000)}
.msx.kit-w:not(.land):has(.v-scene.home).kit-b .v-scene.home .sh{background:linear-gradient(180deg,#0d0a1f99 0,#0d0a1f8c 62px,#0d0a1fb8 100px,#0d0a1fb8 170px,#0d0a1f00 226px)!important}
.msx.kit-w:not(.land):has(.v-scene.home) .v-scene.home .v-chips{top:50px}.msx.kit-w:not(.land):has(.v-scene.home).kit-b .v-scene.home .v-chips{top:186px}
.msx.kit-w:not(.land):has(.v-scene.home):not(.s320) .v-body .v-scene.home .mon{height:47%;bottom:30%}.msx.kit-w:not(.land):has(.v-scene.home):not(.s320) .v-scene.home .gr{bottom:28.500%;width:36%}.msx.kit-w:not(.land):has(.v-scene.home):not(.s320) .v-scene.home .msx-roam .v-nm{bottom:calc(30% - 27px)}
.msx.kit-w:not(.land):has(.v-scene.home).kit-b:not(.s320) .v-body .v-scene.home .mon{height:32%;bottom:23%}.msx.kit-w:not(.land):has(.v-scene.home).kit-b:not(.s320) .v-scene.home .gr{bottom:21.500%;width:32%}.msx.kit-w:not(.land):has(.v-scene.home).kit-b:not(.s320) .v-scene.home .msx-roam .v-nm{bottom:calc(23% - 27px)}
/* 背の低い縦(320 など): 板を薄くして、庭の高さを空ける */
.msx.kit.s320:has(.v-scene.home) .v-p:not(.main){border-width:7px;border-image-width:9px;min-height:44px;height:44px;grid-template-columns:auto auto;column-gap:2px;white-space:nowrap}.msx.kit.s320:has(.v-scene.home) .v-p:not(.main) .e{height:20px;margin:0}.msx.kit.s320:has(.v-scene.home) .v-p .e::before{width:24px;height:24px;margin:-3px 0 0}.msx.kit.s320:has(.v-scene.home) .v-p:not(.main) small{font-size:10px;letter-spacing:-.08em;line-height:1.1}
.msx.kit.s320:has(.v-scene.home) .v-p.main{height:44px;min-height:44px;padding:0 4px}.msx.kit.s320:has(.v-scene.home) .v-p.main:not(.worn)::before{top:-17px;left:-8px;right:-8px}.msx.kit.s320:has(.v-scene.home) .v-p.main .mt::before{width:36px;height:36px;left:-9px;top:-16px}.msx.kit.s320:has(.v-scene.home) .v-p.main .mt{padding-left:10px}.msx.kit.s320:has(.v-scene.home) .v-p.main small{font-size:9.5px;letter-spacing:-.07em}.msx.kit.s320:has(.v-scene.home) .v-p.main small::before{width:14px;height:14px}
.msx.kit.s320:has(.v-scene.home) .v-act{margin-top:10px}.msx.kit.s320:has(.v-scene.home) .v-act+.v-act{margin-top:6px}.msx.kit.s320:has(.v-scene.home) .v-st .br,.msx.kit.s320:has(.v-scene.home) .v-st .mxv{display:none}.msx.kit.s320:has(.v-scene.home) .v-ft>button:not(.go){min-height:44px;height:44px}.msx.kit.s320:has(.v-scene.home) .v-sayrow .bub{border-width:6px;border-image-width:9px}
.msx.kit.s320:has(.v-scene.home).kit-a .v-scene.home{border-width:6px;border-image-width:11px}.msx.kit.s320:has(.v-scene.home).kit-a .v-scene.home .mon{height:86%;bottom:4%}.msx.kit.s320:has(.v-scene.home).kit-a .v-scene.home .gr{bottom:0}
.msx.kit-w.s320:not(.land):has(.v-scene.home) .v-body .v-scene.home .mon{height:42%;bottom:24%;left:36%}.msx.kit-w.s320:not(.land):has(.v-scene.home) .v-scene.home .gr{bottom:22%;left:36%;width:32%}.msx.kit-w.s320:not(.land):has(.v-scene.home).kit-b .v-body>.v-scene.home{margin-top:-160px}.msx.kit-w.s320:not(.land):has(.v-scene.home).kit-b .v-scene.home .v-chips{top:166px}.msx.kit-w.s320:not(.land):has(.v-scene.home):not(.kit-b) .v-scene.home .mon{height:52%}
H .v-under{gap:6px;padding:0 1px}H .v-party.row{flex:1 1 0;min-width:0;padding-left:5px;padding-right:4px}H .v-under .v-bagb{flex:0 0 46px;width:46px;margin:0;left:0;bottom:0;height:auto}.msx.kit.s320:has(.v-scene.home) .v-under .v-bagb{flex-basis:42px;width:42px}
H .v-st small[data-ki]{font-size:10.5px;letter-spacing:-.05em}.msx.kit.s320:has(.v-scene.home) .v-st small[data-ki]::before{display:none}
.msx.kit-w.s320:not(.land):has(.v-scene.home).kit-w .v-body .v-scene.home .mon{height:30%;bottom:22%;left:40%}.msx.kit-w.s320:not(.land):has(.v-scene.home) .v-scene.home .gr{bottom:20%;left:40%}.msx.kit-w.s320:not(.land):has(.v-scene.home):not(.kit-b) .v-body .v-scene.home .mon{height:46%}
/* ===== トレーニングを選ぶ画面 ===== */
.msx.kit:has([data-msx-train-swipe]) .v-tr .o{width:54px;height:54px;border:0;border-radius:50%;background:url("images/success/kit/train.webp") 0 0/600% 100% no-repeat!important;box-shadow:none!important;filter:drop-shadow(0 3px 2px #0009)!important;overflow:visible}
.msx.kit:has([data-msx-train-swipe]) .v-tr .o[data-tm=life]{background-position:0% 0!important}.msx.kit:has([data-msx-train-swipe]) .v-tr .o[data-tm=pow]{background-position:20% 0!important}.msx.kit:has([data-msx-train-swipe]) .v-tr .o[data-tm=wise]{background-position:40% 0!important}.msx.kit:has([data-msx-train-swipe]) .v-tr .o[data-tm=hit]{background-position:60% 0!important}.msx.kit:has([data-msx-train-swipe]) .v-tr .o[data-tm=eva]{background-position:80% 0!important}.msx.kit:has([data-msx-train-swipe]) .v-tr .o[data-tm=tough]{background-position:100% 0!important}
.msx.kit:has([data-msx-train-swipe]) .v-tr:not(.sel) .o{filter:brightness(.86) drop-shadow(0 3px 2px #0009)!important}.msx.kit:has([data-msx-train-swipe]) .v-tr.sel .o{width:68px;height:68px;min-width:68px;margin:-12px -4px 0;filter:drop-shadow(0 0 5px #ffe27a) drop-shadow(0 4px 2px #0009)!important}.msx.kit:has([data-msx-train-swipe]) .v-tr .o::after{display:none}
.msx.kit:has([data-msx-train-swipe]) .v-tr .o .lv{background:#1a0f08;box-shadow:0 0 0 1.5px #e9b64c;bottom:-5px}.msx.kit:has([data-msx-train-swipe]) .v-tr .o .tgm{background:none;border:0;width:24px;height:24px}.msx.kit:has([data-msx-train-swipe]) .v-tr .o .tgm::before{width:24px;height:24px;margin:0}
.msx.kit:has([data-msx-train-swipe]) .v-tr .nm{text-shadow:0 1px 0 #000,0 0 3px #000}.msx.kit:has([data-msx-train-swipe]) .v-tr .tn.one{color:#ffe3a6;text-shadow:0 1px 0 #000}.msx.kit:has([data-msx-train-swipe]) .v-trs{margin-top:10px;padding-top:30px}
.msx.kit:has([data-msx-train-swipe]) .v-tr .fb{top:-34px;background:#fff6df;color:#8f1408;border-radius:6px;box-shadow:0 0 0 1.5px #96531f,0 2px 2px #0008}
.msx.kit:has([data-msx-train-swipe]) .v-cm.v-cm{background:none;border:1px solid;border-image:url("images/success/kit/board.webp") 40 fill/9px stretch;box-shadow:none;border-radius:0;filter:drop-shadow(0 3px 2px #0008)}.msx.kit:has([data-msx-train-swipe]) .v-cm.v-cm.tag{border-image-source:url("images/success/kit/boardtag.webp")}.msx.kit:has([data-msx-train-swipe]) .v-cm .tx b{color:#3a2010}.msx.kit:has([data-msx-train-swipe]) .v-cm small::before{width:18px;height:18px;margin:-4px 1px -2px -2px}
.msx.kit:has([data-msx-train-swipe]) .v-fx.v-fx{background:none;border:10px solid;border-image:url("images/success/kit/foot.webp") 40 fill/12px stretch;box-shadow:none;padding:1px 6px;filter:drop-shadow(0 4px 3px #0009)}.msx.kit:has([data-msx-train-swipe]) .v-fx.v-fx:not(.plain){border-image:url("images/success/kit/strip.webp") 45 fill/15px stretch}.msx.kit:has([data-msx-train-swipe]) .v-fx .t .big::before{width:26px;height:26px;margin:-6px 3px -4px -2px}
.msx.kit:has([data-msx-train-swipe]) .v-lvx i{background:#160c06;border:0;box-shadow:0 0 0 1.5px #e9b64c;border-radius:5px}.msx.kit:has([data-msx-train-swipe]) .v-lvx i u{border-radius:4px}
.msx.kit:has([data-msx-train-swipe]) .v-ft .msx-go-plate.mhg-plate{background:none;border:14px solid;border-image:url("images/success/kit/go.webp") 48 fill/17px stretch;box-shadow:none;border-radius:0;filter:drop-shadow(0 5px 3px #0009);padding:0;font-size:23px;-webkit-text-stroke:5px #7a2506;paint-order:stroke fill;text-shadow:0 3px 0 #5b1a03}.msx.kit:has([data-msx-train-swipe]) .v-ft .msx-go-plate.mhg-plate:enabled:active{transform:translateY(4px);box-shadow:none;filter:brightness(.94)}.msx.kit:has([data-msx-train-swipe]) .msx-go-plate::before{display:none}
.msx.kit:has([data-msx-train-swipe]) .v-hd .bk{background:none!important;border:10px solid!important;border-image:url("images/success/kit/foot.webp") 40 fill/11px stretch!important;box-shadow:0 3px 3px #0007!important;padding:0 3px;color:#ffeecb}
.msx.kit:has([data-msx-train-swipe]) .v-st>div.up{background:linear-gradient(180deg,#b86a12e6,#6b3a08e6);box-shadow:inset 0 2px 0 #ffd96a}
.msx.kit:has([data-msx-train-swipe]) .v-scene .sh{background:none!important}.msx.kit:has([data-msx-train-swipe]) .v-scene .sh::after{display:none!important}.msx.kit:has([data-msx-train-swipe]) .v-scene .bg{max-width:none;object-position:50% 100%}.msx.kit:has([data-msx-train-swipe]) .v-scene .gr{background:radial-gradient(ellipse,#1c0d06d9 0,#1c0d0680 42%,#1c0d0600 72%)}
.msx.kit:has([data-msx-train-swipe]) .v-ga .tr{margin-right:33px}
.msx.kit-w:not(.land):has([data-msx-train-swipe]) .v-body{overflow:visible}.msx.kit-w:not(.land):has([data-msx-train-swipe]) .v-hd,.msx.kit-w:not(.land):has([data-msx-train-swipe]) .v-band{position:relative;z-index:3;background:none;border:0;box-shadow:none}.msx.kit-w:not(.land):has([data-msx-train-swipe]) .v-hd .ti,.msx.kit-w:not(.land):has([data-msx-train-swipe]) .v-band :is(.ph,.ph small,.n,.v-pow small,.v-ga>span,.v-ga b,.v-b3 span){-webkit-text-stroke:3px #160a1c;paint-order:stroke fill}
.msx.kit-w:not(.land):has([data-msx-train-swipe]) [data-msx-train-swipe]{margin:-182px -10px 0;z-index:0;border:0;border-radius:0;box-shadow:none;overflow:visible;background:none}.msx.kit-w:not(.land):has([data-msx-train-swipe]) [data-msx-train-swipe] .bg{height:calc(100% + 14px);-webkit-mask:linear-gradient(#000 93%,#0000);mask:linear-gradient(#000 93%,#0000)}
.msx.kit-w:not(.land):has([data-msx-train-swipe]) [data-msx-train-swipe] .sh{background:linear-gradient(180deg,#0d0a1f99 0,#0d0a1f8c 62px,#0d0a1fb8 100px,#0d0a1fb8 170px,#0d0a1f00 226px)!important}
.msx.kit-w:not(.land):has([data-msx-train-swipe]) .v-trov{top:188px;left:10px;right:10px;bottom:6px}.msx.kit-w:not(.land):has([data-msx-train-swipe]):not(.s320) [data-msx-train-swipe] .mon{height:33%!important;bottom:20%!important;left:27%!important}.msx.kit-w:not(.land):has([data-msx-train-swipe]):not(.s320) [data-msx-train-swipe] .gr{bottom:18.500%!important;left:27%!important;width:32%!important}
.msx.kit.land:has([data-msx-train-swipe]) :is(.v-hd,.v-band){background:#1a0f08e6}.msx.kit.land:has([data-msx-train-swipe]) [data-msx-train-swipe]{border:13px solid;border-image:url("images/success/kit/frame.webp") 62/21px stretch;box-shadow:none}.msx.kit.land:has([data-msx-train-swipe]) .v-tr.sel .o{width:56px;height:56px;min-width:56px;margin:-10px auto 0}
.msx.kit-w.s320:not(.land):has([data-msx-train-swipe]) .v-sthd,.msx.kit-w.s320:not(.land):has([data-msx-train-swipe]) .v-st .br{display:none}.msx.kit-w.s320:not(.land):has([data-msx-train-swipe]) [data-msx-train-swipe]{margin-top:-160px}.msx.kit-w.s320:not(.land):has([data-msx-train-swipe]) .v-trov{top:152px;left:6px;right:6px;bottom:3px}.msx.kit-w.s320:not(.land):has([data-msx-train-swipe]) [data-msx-train-swipe] .mon{height:33%!important;bottom:19%!important;left:19%!important}.msx.kit-w.s320:not(.land):has([data-msx-train-swipe]) [data-msx-train-swipe] .gr{left:19%!important;bottom:18%!important}
.msx.kit-w.s320:not(.land):has([data-msx-train-swipe]) .v-tr .o{width:44px;height:44px}.msx.kit-w.s320:not(.land):has([data-msx-train-swipe]) .v-tr.sel .o{width:54px;height:54px;min-width:54px;margin:-9px -3px 0}.msx.kit-w.s320:not(.land):has([data-msx-train-swipe]) .v-trs{margin-top:6px}.msx.kit-w.s320:not(.land):has([data-msx-train-swipe]) .v-fx.v-fx{border-width:8px}.msx.kit-w.s320:not(.land):has([data-msx-train-swipe]) .v-cm small::before,.msx.kit.land:has([data-msx-train-swipe]) .v-cm small::before{display:none}
.msx.kit-w.s320:not(.land):has([data-msx-train-swipe]) .v-st small[data-ki]::before{display:none}
/* 庭の動き: 花びら(季節の物)と、夜の蛍。transform と opacity だけ */
H .v-scene.home .sh{overflow:hidden}H .v-scene.home .sh::before{content:'';position:absolute;left:-200px;right:0;top:-200px;bottom:0;background:var(--pt) 0 0/200px 200px;opacity:.8;animation:msxPolFall 15s linear infinite}
.msx.kit .v-scene.home:has(>.bg[src*="-night."])>.v-chips::before{content:'';position:absolute;left:10px;top:120px;width:4px;height:4px;border-radius:50%;background:#f6ff9a;box-shadow:0 0 8px 3px #d8ff6a99,70px 34px 0 0 #f6ff9a,70px 34px 8px 3px #d8ff6a80,250px -18px 0 0 #f6ff9a,250px -18px 8px 3px #d8ff6a80,318px 44px 0 0 #f6ff9a,318px 44px 8px 3px #d8ff6a80;pointer-events:none;animation:msxKitFly 5s ease-in-out infinite alternate}
/* 歩く幅をせばめて、左のラベル(ピーク中など)が顔にかからないように */
H .v-scene.home .msx-roam{animation-name:msxKitRoam}
@keyframes msxKitRoam{0%{transform:translate(9.0%,0.0%) scale(1.000)}10%{transform:translate(16.2%,0.0%) scale(1.000)}14%{transform:translate(16.2%,0.0%) scale(1.000)}15%{transform:translate(16.2%,0.0%) scale(1.000)}26%{transform:translate(7.8%,0.4%) scale(1.028)}30%{transform:translate(7.8%,0.4%) scale(1.028)}31%{transform:translate(7.8%,0.4%) scale(1.028)}40%{transform:translate(2.4%,0.3%) scale(1.021)}41%{transform:translate(2.4%,0.3%) scale(1.021)}52%{transform:translate(3.6%,-1.2%) scale(0.972)}56%{transform:translate(3.6%,-1.2%) scale(0.972)}57%{transform:translate(3.6%,-1.2%) scale(0.972)}68%{transform:translate(15.0%,-1.2%) scale(0.972)}72%{transform:translate(15.0%,-1.2%) scale(0.972)}73%{transform:translate(15.0%,-1.2%) scale(0.972)}88%{transform:translate(9.0%,0.0%) scale(1.000)}92%{transform:translate(9.0%,0.0%) scale(1.000)}93%{transform:translate(9.0%,0.0%) scale(1.000)}100%{transform:translate(9.0%,0.0%) scale(1.000)}}
@keyframes msxKitFly{from{transform:translate(0,0);opacity:.25}50%{opacity:1}to{transform:translate(14px,-22px);opacity:.4}}
@media (prefers-reduced-motion:reduce){H .v-scene.home .msx-roam,H .v-scene.home .sh::before,.msx.kit .v-scene.home>.v-chips::before{animation:none}}
`.replace(/(^|[},])H(?=[ {])/gm, (m, a) => a + MSX_KIT_H);
