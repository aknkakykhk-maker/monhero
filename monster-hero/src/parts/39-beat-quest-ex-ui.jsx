// ── ビートクエストの EX の画面の部品: 戦いの札のゲージ・撃つ板・合体技の一覧(社長 12/24・r1223-270〜284。止め絵 combo/1-ex-gauge.jpg・4-list-steps.jpg のとおり) ──
// 新しい武器で戦う時(b.armed)だけ出る。計算は 39-beat-quest-ex.jsx・39-beat-quest-combo.jsx、場面は 39-beat-quest-ex-show.jsx
const BEAT_QUEST_EX_MARKS = Object.freeze({ atk: '攻撃↑', take: '守り↑', crit: 'クリ率↑', regen: '回復', gutsRegen: 'ガッツ回復', back: 'おぼろ返し', bolt: '追い打ち', taken: '守り↓', atkDown: '攻撃↓', confuse: 'まどい' });
// 技や敵の番の後に起きた EX の続き(追い打ち・反撃など)を、戦いの記録の文にする
const beatQuestExLogText = (l) => (Array.isArray(l.ex) ? l.ex : []).map((e) => ({ bolt: `・追い打ち ${e.v}`, counter: `・反撃 ${e.v}`, reflect: `・反射 ${e.v}`, lastStand: '・致死回避 ライフ1', bloomed: `・花が返す ${e.v}`, miss: '・まどって空振り', dodge: '・ひらりとかわした', stage: `・全員のガッツ +${e.v}` })[e.k] || '').join('');

const BEAT_QUEST_EX_CSS = `
/* 見える板は --h の高さ(r1226-957「枠ごと細く」)。押す広さは44px: 満ちた時だけ、上(--it)と下(--ib)の何も無い所まで広げ、同じだけ余白を引く。満ちる前と後で、札の高さは変わらない。中の物はみな --it・--ib の内側に描く */
.bqx-g{--h:22px;--ib:0px;--it:0px;--mt:6px;--mb:2px;position:relative;box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:4px;width:calc(100% + 6px);height:calc(var(--h) + var(--it) + var(--ib));margin:calc(var(--mt) - var(--it)) -3px calc(var(--mb) - var(--ib));padding:var(--it) 9px var(--ib) 8px;border:0;background:none;color:#fff;font-weight:900;line-height:1;transform:skewX(-7deg);text-align:left}
.bqx-g .tube{position:absolute;inset:var(--it) 0 var(--ib);overflow:hidden;box-sizing:border-box;border:2px solid #a9782f;border-image:linear-gradient(#ffe9ab,#c48f3f 26%,#5f3a16 60%,#d9a650) 1;background:linear-gradient(#070302,#2a1a14 46%,#170d09 78%,#33211a);box-shadow:0 0 0 1px #1a0d06}
/* 光の束(r1226-908・絵は tools/art-sources/beat-quest-ex-beam/make.py)。--v ためた割合・--r 育ちの段(0〜3)。形の絵にモンスターの色を流し、白い芯を重ねる。先はぼかして、光(.tip)を置く */
.bqx-g .tube::before{content:'';position:absolute;inset:0;background:url('images/ui/beat-quest-fx/ex-beam-core.webp') 0 66.7%/100% 400%;opacity:.1}.bqx-g .tube i{position:absolute;inset:0}.bqx-g .beam{--x:calc(var(--v,0)*100%);-webkit-mask:linear-gradient(90deg,#000 calc(var(--x) - 15px),#0000 calc(var(--x) + 1px));mask:linear-gradient(90deg,#000 calc(var(--x) - 15px),#0000 calc(var(--x) + 1px));transform-origin:0 50%}
.bqx-g.full .beam{-webkit-mask:none;mask:none}.bqx-g .tube .hue{background:linear-gradient(#ffffff59,#fff0 42%,#0000 62%,#0005),var(--c);-webkit-mask:url('images/ui/beat-quest-fx/ex-beam-tint.webp') 0 calc(var(--r)*100%/3)/100% 400%;mask:url('images/ui/beat-quest-fx/ex-beam-tint.webp') 0 calc(var(--r)*100%/3)/100% 400%}
.bqx-g .tube .core{background:url('images/ui/beat-quest-fx/ex-beam-core.webp') 0 calc(var(--r)*100%/3)/100% 400%}.bqx-g .tube .glow{background:linear-gradient(#0000 22%,var(--c) 50%,#0000 78%);opacity:calc(.12 + .1*var(--r))}
.bqx-g .beam.grow{animation:bqxGrow .42s ease-out both}.bqx-g .beam.r2{animation-name:bqxGrow2}.bqx-g .beam.r3{animation-name:bqxGrow3}
.bqx-g .tube .flow{width:200%;right:auto;background:url('images/ui/beat-quest-fx/ex-beam-flow.webp') 0 0/50% 100%;animation:bqxFlow 3.7s linear infinite}
.bqx-g .tube .gain{background:var(--c);opacity:.3;transform:scaleX(var(--v,0));transform-origin:0 50%}
.bqx-g .tube u{position:absolute;top:0;bottom:0;width:1.5px;background:linear-gradient(#e9bd6c 0 16%,#0a050366 16% 84%,#e9bd6c 84%)}
.bqx-g .tip{position:absolute;z-index:1;top:calc(50% + (var(--it) - var(--ib))/2);width:38px;height:38px;margin:-19px 0 0 -21px;background:url('images/ui/beat-quest-fx/ex-beam-tip.webp') center/contain no-repeat,radial-gradient(closest-side,var(--c),#0000 78%);scale:calc(.62 + .17*var(--r));pointer-events:none}
.bqx-g em,.bqx-g b{position:relative;z-index:3;flex:none;-webkit-text-stroke:3.5px #160a05;paint-order:stroke;text-shadow:0 1px 3px #160a05,0 0 5px #160a05}
.bqx-g em{font-size:18px;font-style:italic;letter-spacing:-.5px}.bqx-g b{font-size:20px;font-variant-numeric:tabular-nums}.bqx-g b small{font-size:12px;margin-left:1px}
.bqx-g .up{position:absolute;z-index:4;left:52%;top:calc(var(--it) - 4px);translate:-50% -50%;font-size:17px;line-height:1;color:#ffe25c;-webkit-text-stroke:5px #160a05;paint-order:stroke;animation:bqxUp 1.5s ease-out both}
.bqx-g.full{--ib:5px;--it:calc(44px - var(--h) - var(--ib))}.bqx-g.full .tube{border-image:linear-gradient(#fff,#ffe58f 30%,#fff6d0 52%,#ffc53d) 1;box-shadow:0 0 0 2px var(--c),0 0 13px 4px var(--c)}.bqx-g.full em{font-size:20px}.bqx-g.full b{font-size:16px}
.bqx-g.full em,.bqx-g.full b{-webkit-text-stroke-width:4px;letter-spacing:.5px}
.bqp-mem:has(.bqx-g.full) .gt{position:relative;z-index:3;pointer-events:none}.bqp-mem:has(.bqx-g.full) .gt b{text-shadow:0 0 3px #fff4d8,0 0 3px #fff4d8,0 0 5px #fff4d8,0 0 7px #fff4d8}
.bqx-g .zap{position:absolute;z-index:2;inset:calc(var(--it) - 3px) -5px calc(var(--ib) - 3px);overflow:hidden;pointer-events:none}.bqx-g .zap i{position:absolute;left:0;top:0;width:800%;height:100%;background:var(--z) 0 0/100% 100% no-repeat;animation:bqxZap 1.04s steps(8) infinite}
.bqp-mem:nth-child(2) .zap i{animation-delay:-.39s}.bqp-mem:nth-child(3) .zap i{animation-delay:-.78s}
.bqx-g .zap.tip{inset:-5px auto -5px 0;width:34px;margin-left:-19px}.bqx-g.trio .tube{box-shadow:0 0 0 2px #ffd23f,0 0 0 3.5px var(--c),0 0 9px 5px var(--c)} /* 稲妻も光もゲージの中だけ。ガッツ・ヘイト・苦手の字に掛けない */
.bqx-g .bang{position:absolute;z-index:2;inset:var(--it) 0 var(--ib);pointer-events:none}.bqx-g .bang::before{content:'';position:absolute;inset:-7px -9px;background:radial-gradient(60% 90% at 84% 50%,#fff,var(--c) 46%,#0000);animation:bqxBang .5s ease-out both}.bqx-g .bang::after{content:'';position:absolute;left:88%;top:50%;width:130px;height:130px;margin:-65px;background:url('images/ui/beat-quest-fx/ex-beam-tip.webp') center/contain no-repeat;animation:bqxStar .5s ease-out both}
.bqx-g:has(.bang)>b{animation:bqxPop .5s ease-out both;transform-origin:100% 60%}
.bqp-mem:has(.bqx-g.full){z-index:1;box-shadow:inset 0 0 0 3px var(--c)}.bqp-mem:has(.bqx-g.trio){box-shadow:inset 0 0 0 3px #ffd23f,inset 0 0 18px 2px var(--c)}
.bqv-camp .bqp-main:not(.bqp-wide):has(.bqx-g) .bqv-turn-cue{top:33%}
@container bqcamp (max-height:745px){.bqv-camp .bqp-main:not(.bqp-wide):has(.bqx-g) .bqv-turn-cue{top:21%}} /* 低い縦画面で、仲間のカード(ライフとガッツの動き)に重ならない高さ */
button.bqx-g[aria-pressed=true] .tube{box-shadow:0 0 0 2px #fff,0 0 0 5px #ffc62e,0 0 12px 7px var(--c)}
.bqp-mem:has(button.bqx-g[aria-pressed=true]){background:#fff6d6;box-shadow:inset 0 0 0 4px #ffe04d}
.bqp-mem:has(.bqx-g) .marks{flex-wrap:wrap;margin-top:3px;row-gap:1px}
/* ── 撃つ板(円陣)── 光の輪の中に、選んだモンスターが並ぶ。--cl --cc --cr = 左・まん中・右の光の色 */
.bqx-p{display:flex;flex-direction:column;flex:0 1 auto;min-height:0}.bqx-p>*{flex:none} /* 高さが足りない時は、絵を先に縮める。文字は縮めない */
.bqv-camp .bqp-main:not(.bqp-wide):has(.bqx-p) .bqp-field{min-height:54px} /* 敵の名前とライフは必ず見せる */
.bqv-camp .bqp-main:not(.bqp-wide)>.bqv-panel:has(>.bqx-p){display:flex;flex-direction:column;flex:0 1 auto;min-height:0}
.bqx-p>.bqx-s{flex:0 20 var(--sh)}.bqx-s{--sh:172px;--sm:110px;position:relative;min-height:var(--sm);margin:2px -7px 6px;overflow:hidden;isolation:isolate;container-type:inline-size;background:radial-gradient(60% 90% at 50% 62%,#fff7d0 0,#ffcf5a 10%,#0000 46%),#1a0f2a}
.bqx-s i{position:absolute;pointer-events:none}
.bqx-s .rays{inset:0;background:linear-gradient(90deg,var(--cl),var(--cc) 50%,var(--cr));-webkit-mask:repeating-conic-gradient(from 0deg at 50% 66%,#000 0 7deg,#0000 7deg 15deg);mask:repeating-conic-gradient(from 0deg at 50% 66%,#000 0 7deg,#0000 7deg 15deg);opacity:.85}
.bqx-s .ring{left:50%;top:62%;z-index:1;width:var(--r);height:var(--r);margin:calc(var(--r)/-2);border-radius:50%;border:3px solid #fff6c8;transform:scaleY(.62);opacity:var(--o);animation:bqxRing 1.8s ease-out infinite}
.bqx-s .r0{--r:130px;--o:.75}.bqx-s .r1{--r:230px;--o:.5;animation-delay:.16s}.bqx-s .r2{--r:340px;--o:.3;animation-delay:.32s}
@keyframes bqxRing{0%{transform:scale(.9,.558)}35%{transform:scale(1.03,.639)}100%{transform:scale(1,.62)}}
.bqx-s .who{position:absolute;z-index:3;bottom:20%;width:40%;height:78%}.bqx-s .who :is(img,canvas){position:absolute!important;inset:0;width:100%!important;height:100%!important;max-width:none;object-fit:contain;object-position:center bottom}
.bqx-s .c{left:30%;height:84%;bottom:14%;z-index:4}.bqx-s .l{left:4%;transform:rotate(-5deg)}.bqx-s .r{right:4%;transform:rotate(5deg)}.bqx-s .s{left:28%;width:44%;height:84%;bottom:14%}
.bqx-s.n2 .who{width:44%;height:80%}.bqx-s.n2 .l{left:7%}.bqx-s.n2 .r{right:7%}
.bqx-s .spark{left:50%;top:46%;width:84px;height:84px;margin:-42px;z-index:5;background:url('images/ui/beat-quest-fx/crit-rainbow-star.webp') center/contain no-repeat;animation:bqxSpin .5s steps(4) infinite}
.bqx-s .tt{position:absolute;inset:0;z-index:6;display:flex;align-items:flex-end;gap:8px;padding:0 10px 5px;color:#fff;background:linear-gradient(#0000 58%,#1a0a08d8 84%)}
.bqx-s .tt p{margin:0;min-width:0}.bqx-s .tt small{display:block;width:max-content;margin:0 0 3px -10px;padding:1px 10px;font-size:11px;line-height:1.5;font-weight:900;white-space:nowrap;background:#1a0a08d0}
.bqx-s .tt strong{display:block;font-size:min(30px,calc(58cqw/var(--n)));line-height:1.05;font-weight:900;white-space:nowrap;color:#ffe25c;-webkit-text-stroke:6px #2a0b06;paint-order:stroke}
.bqx-s .tt small i{position:static;font-style:normal}.bqx-s .tt .hot small{animation:bqxPulse .7s ease-in-out infinite alternate}
.bqx-s .tt .dm{margin-left:auto;flex:none;text-align:right}.bqx-s .tt .dm small{width:auto;margin:0;padding:0;line-height:1.2;color:#ffe7b4;background:none;text-shadow:0 0 3px #000,0 1px 2px #000}
.bqx-s .tt .dm b{display:block;font:900 32px/1 'Arial Black','Noto Sans JP',sans-serif;letter-spacing:-.02em;color:#ffe25c;-webkit-text-stroke:5px #3a1a0c;paint-order:stroke;font-variant-numeric:tabular-nums}
.bqx-p .why{margin:0 0 6px;text-align:center;font-size:13px;line-height:1.4;font-weight:900;color:#ffb8a6;word-break:auto-phrase}
/* 1体ずつの効き目。入りきらない時はここだけ送れる */
.bqx-p>.fxs{--f:26px;display:grid;align-content:start;grid-auto-rows:max-content;gap:3px;margin-bottom:8px;flex:0 1 auto;min-height:28px;overflow-y:auto}
.bqx-p .fxs p{display:grid;grid-template-columns:var(--f) minmax(0,1fr) auto;align-items:center;gap:7px;margin:0;min-height:28px;padding:1px 6px 1px 2px;background:#1b110bcc;border-left:4px solid var(--c,#c9a56a)}
.bqv-camp .bqx-p .fxs :is(img,canvas){width:var(--f)!important;height:var(--f)!important;object-fit:contain}
.bqx-p .fxs span{display:flex;flex-wrap:wrap;gap:0 10px;min-width:0;font-size:13px;line-height:1.3;font-weight:800;color:#fff6dc}
.bqx-p .fxs em{font-style:normal}.bqx-p .fxs em i{margin-left:4px;font-style:normal;font-size:11px;color:#ffd58a;white-space:nowrap}.bqx-p .fxs .xt{color:#ffb03a}
.bqx-p .fxs small{font-size:11px;font-weight:700;color:#e2cda5;white-space:nowrap}
.bqx-p .fxs .aid{grid-template-columns:auto minmax(0,1fr);padding-left:6px}.bqx-p .fxs .aid b{padding:0 8px;font-size:12px;line-height:1.5;color:#fff;background:#205b45}
.bqx-p>.fxs[data-more]{-webkit-mask-image:linear-gradient(#000 calc(100% - 26px),#0004);mask-image:linear-gradient(#000 calc(100% - 26px),#0004)}
.bqx-p>.fxs[data-more]~.go::before{content:'▼ 下に続き';position:absolute;z-index:2;left:50%;bottom:calc(100% + 1px);transform:translateX(-50%);padding:0 10px;background:#2a1a10;color:#fff0ce;font-size:11px;font-weight:900;line-height:18px;white-space:nowrap;pointer-events:none}
/* 控えと主は、高さと上下の端をそろえる。主の金の板は、選んだ数が増えるほど強く */
.bqx-p .go{position:relative;display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px;align-items:stretch;padding-bottom:4px}
.bqv-camp .bqx-p .go>[data-beat-quest-ex-cancel]{display:flex;align-items:center;justify-content:center;align-self:stretch;height:auto;min-width:84px;margin:0;padding-inline:4px;border-radius:10px;text-align:center}.bqx-p .go>[data-beat-quest-ex-cancel]::before{content:none}.bqx-p .go>[data-beat-quest-ex-cancel]>*{margin:0 auto;padding:0}
.bqx-p .fire{--fh:54px;min-height:var(--fh);border:2px solid #6b430f;border-radius:10px;background:linear-gradient(#f6d27a 0 48%,#dfa638 48%);color:#2f1b02;box-shadow:0 4px 0 #5a3508,inset 0 2px 0 #fff0b8;font-size:21px;font-weight:900}
.bqx-p .fire i{margin-left:8px;font-size:.72em;font-style:normal}.bqx-p .fire:active{transform:translateY(4px);box-shadow:0 0 0 #5a3508,inset 0 2px 0 #fff0b8}
.bqx-p .fire.n2{background:linear-gradient(#ffe08a 0 48%,#f0b02c 48%)}
.bqx-p .fire.n3{--fh:58px;font-size:24px;border-color:#7a2a08;background:linear-gradient(#fff09a 0 48%,#ffc21f 48%);box-shadow:0 4px 0 #7a2a08,inset 0 2px 0 #fff,0 0 0 3px #fff3b0}
/* 縦の低い画面で板を開くと戦場がつぶれるので、名前とライフだけにする */
/*   大技の予告(.big)だけは、その高さでも残す。消すと、構えに気づく手がかりも、案内が指す物も無くなる(320x568・375x553 で、技が4つあるモンスターの番に起きていた・12/28)。予測ダメージの札より低い時(72px から下)は、置く所が無いので消す */
@container bqpf (max-height:190px){.bqp-main:not(.bqp-wide) .bqp-sub>.bqp-next:not(.big){display:none}}
@container bqpf (max-height:150px){.bqp-main:not(.bqp-wide):is(:has(.bqx-p),[data-bqlo]) .bqp-field>:is(.bqp-allies,.bqp-foe-art,.bqp-sub:not(:has(>.big)),.bqp-order),.bqp-main:not(.bqp-wide):is(:has(.bqx-p),[data-bqlo]) .bqp-field>.bqp-sub>:not(.big){display:none}.bqp-main:not(.bqp-wide):is(:has(.bqx-p),[data-bqlo]) .bqp-field>.bqp-sub::after{content:none}}
@container bqpf (max-height:72px){.bqp-main:not(.bqp-wide) .bqp-field>.bqp-sub{display:none}}
@keyframes bqxFlow{from{transform:translateX(-50%)}to{transform:none}}@keyframes bqxGrow{0%{transform:scaleY(.5)}45%{transform:scaleY(1.32)}100%{transform:none}}@keyframes bqxGrow2{0%{transform:scaleY(.5)}45%{transform:scaleY(1.32)}100%{transform:none}}@keyframes bqxGrow3{0%{transform:scaleY(.5)}45%{transform:scaleY(1.32)}100%{transform:none}}@keyframes bqxPop{0%{scale:.5}38%{scale:1.5}66%{scale:.92}100%{scale:1}}@keyframes bqxPulse{to{color:#fff}}@keyframes bqxZap{to{transform:translateX(-100%)}}@keyframes bqxUp{0%{transform:translateY(16px) scale(.5);opacity:0}16%{transform:translateY(-3px) scale(1.35);opacity:1}30%,75%{transform:none;opacity:1}to{transform:translateY(-6px);opacity:0}}@keyframes bqxBang{0%{opacity:.95}to{opacity:0}}@keyframes bqxStar{0%{transform:scale(.3);opacity:1}30%{transform:scale(1.25);opacity:1}to{transform:scale(1.5);opacity:0}}@keyframes bqxSpin{to{transform:rotate(90deg) scale(1.12)}}
@container bqcamp (max-height:655px){.bqv-camp .bqp-main:not(.bqp-wide):has(.bqx-g) .bqv-turn-cue{top:21%}.bqx-g{--h:18px;--mt:4px;--mb:1px}.bqp-wide .bqx-g{--mb:3px}.bqx-g em{font-size:15px}.bqx-g b{font-size:16px}.bqx-g :is(em,b){-webkit-text-stroke-width:3px}.bqx-g .up{font-size:14px}.bqx-g .tip{width:32px;height:32px;margin:-16px 0 0 -18px}.bqp-mem:has(.bqx-g) .marks{height:14px;overflow:hidden}}
@container bqcamp (max-height:655px){.bqx-g.full{--ib:2px}.bqx-g.full em{font-size:16px}.bqx-g.full b{font-size:14px;letter-spacing:0}}
@container bqcamp (max-height:655px) and (max-aspect-ratio:1/1){.bqx-s{--sh:178px}.bqx-s.n3{--sh:150px}.bqx-s .tt .dm b{font-size:24px}.bqx-p>.fxs{--f:20px}.bqx-p .fxs p{min-height:22px;grid-template-columns:var(--f) minmax(0,1fr)}.bqx-p .fxs small{display:none}.bqx-p .fxs span{font-size:11px;line-height:1.2}.bqx-p .fire{--fh:46px;font-size:20px}.bqx-p .fire.n3{--fh:48px;font-size:21px}}
@container bqcamp (min-aspect-ratio:1/1){.bqx-p{flex:1 1 auto}.bqx-p>.bqx-s{flex:1 20 var(--sh)}.bqx-s{--sh:clamp(72px,37cqh,150px);--sm:92px;max-height:200px;margin-bottom:4px}.bqx-s .tt strong{font-size:min(22px,calc(52cqw/var(--n)))}.bqx-s .tt .dm b{font-size:24px}.bqx-p>.fxs{--f:22px;margin-bottom:5px;gap:2px}.bqx-p .fxs p{min-height:24px;grid-template-columns:var(--f) minmax(0,1fr)}.bqx-p .fxs small{display:none}.bqx-p .fxs span{font-size:12px;line-height:1.2}.bqx-p .fire,.bqx-p .fire.n3{--fh:46px;font-size:19px}}
@container bqcamp (max-width:700px) and (max-height:380px) and (min-aspect-ratio:1/1){.bqx-s{--sh:80px;--sm:62px;max-height:130px}.bqx-s .tt .hot small i{display:none}.bqx-s .spark{width:52px;height:52px;margin:-26px}.bqx-p .head small{display:none!important}.bqx-p>.fxs{--f:18px}.bqx-p .fxs p{min-height:20px;gap:4px;padding:0 4px 0 1px;border-left-width:3px}.bqx-p .fxs span{gap:0 6px;font-size:11px;line-height:1.15;letter-spacing:-.04em}.bqx-p .fxs em i{margin-left:2px;font-size:10px}.bqx-p .fire,.bqx-p .fire.n3{--fh:44px;font-size:17px}}
@media(prefers-reduced-motion:reduce){.bqx-p *,.bqx-g *{animation:none!important}.bqx-g .bang,.bqx-g .up{display:none}}`;

// その子の色(絵のいちばん目立つ色を、ゲージで見える明るさにしたもの)
const BEAT_QUEST_EX_TINT = Object.freeze(Object.fromEntries('Mocchi ff6fa5|KenshiMocchi ff5f86|Mitarashi ff9226|Tiger 6d6bff|Ham e8863f|Suezo f5b800|Golem c98d55|Pixie ff3f63|Mia e8a820|Pandora b05cff|Monol 6f7fb5|Zan 5f78ff|Eiki e060ac|Ark 2f9bff|Iblis a060f0|Floriel ff82b8|Snegurochka 22c3ce|Undine 2b8dff|Yaobikuni 86ba2c|Yggdrasil 7cbd1c|MelWhip a9c41c|Melody 45a9f5|Kuromy a97cff|Oboro 28b4f2|Plant ff5a7d|Ghost cdb060|Spooky 16ad9e|Illumine 8a45ff|Dreamy 6fb4ee|Kyubi ff9438|Orihime 7a66e0'.split('|').map((x) => { const [sp, c] = x.split(' '); return [sp, `#${c}`]; })));
const beatQuestExTint = (sp) => (Object.hasOwn(BEAT_QUEST_EX_TINT, sp) ? BEAT_QUEST_EX_TINT[sp] : '#eba323');
// ばちばちの絵: 稲妻8コマを横に並べた1枚。色ごとに1回だけ作り、横へ送って見せる(毎コマ描き直さない)
const beatQuestExZap = (() => {
  const made = new Map();
  const make = (c) => {
    let r = 20261224; const rnd = () => { r = (r * 1103515245 + 12345) % 2147483648; return r / 2147483648; }; let d = '', thin = '';
    const bolt = (x0, y0, x1, y1, n, amp) => { let p = `M${x0.toFixed(1)} ${y0.toFixed(1)}`; for (let k = 1; k <= n; k++) { const t = k / n, off = k === n ? 0 : (rnd() - 0.5) * amp; p += `L${(x0 + (x1 - x0) * t + (k === n ? 0 : (rnd() - 0.5) * 5)).toFixed(1)} ${(y0 + (y1 - y0) * t + off).toFixed(1)}`; } return p; };
    for (let f = 0; f < 8; f++) { const X = f * 160, big = f < 5;
      if (big) { const top = f % 2 === 0, a = 6 + rnd() * 20, b = 128 + rnd() * 26, y = top ? 13 : 57; d += bolt(X + a, y, X + b, y + (rnd() - 0.5) * 10, 9, 17); }
      for (let k = 0; k < (big ? 10 : 8); k++) { const x = X + 12 + rnd() * 134, up = rnd() < 0.5, y = up ? 14 : 56; thin += bolt(x, y, x + (rnd() - 0.5) * 18, up ? 2 + rnd() * 5 : 63 + rnd() * 5, 3, 7); } }
    const line = (p, w, col, o) => `<path d="${p}" stroke="${col}" stroke-width="${w}" stroke-opacity="${o}"/>`;
    return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="70" viewBox="0 0 1280 70" preserveAspectRatio="none"><g fill="none" stroke-linejoin="bevel">${line(d, 10, c, 0.3)}${line(d, 5.6, c, 0.9)}${line(d, 2.4, '#fff', 1)}${line(thin, 5, c, 0.9)}${line(thin, 2.1, '#fff', 1)}</g></svg>`)}")`;
  };
  return (c) => { if (!made.has(c)) made.set(c, make(c)); return made.get(c); };
})();
// 増えた分を動かして見せる。演奏の間は画面が替わるので、前に見せた数を覚えておく(1つの戦いの間だけ。保存しない)
const BEAT_QUEST_EX_SEEN = new Map(), beatQuestExSeenKey = (b) => (b.run ? String(b.run.seed) : '');
const useBeatQuestExRise = (id, v, wait) => {
  const [s, set] = React.useState(() => { const p = BEAT_QUEST_EX_SEEN.get(id); return { from: Number.isFinite(p) && p < v ? p : v, at: Number.isFinite(p) && p < v ? p : v, up: 0, bang: false }; });
  const cur = React.useRef(s.at);
  React.useEffect(() => {
    if (wait) return undefined; const from = cur.current; if (BEAT_QUEST_EX_SEEN.size > 12) BEAT_QUEST_EX_SEEN.clear(); BEAT_QUEST_EX_SEEN.set(id, v);
    if (from >= v) { cur.current = v; set({ from: v, at: v, up: 0, bang: false }); return undefined; }
    let raf = 0, end = 0; const t0 = performance.now() + 260, full = v >= BEAT_QUEST_EX_RULE.max, T = full ? 680 : 440 + 2 * (v - from), ease = (t) => (!full ? 1 - (1 - t) ** 3 : t < 0.62 ? 0.78 * (1 - (1 - t / 0.62) ** 2) : 0.78 + 0.22 * ((t - 0.62) / 0.38) ** 2); // 勢いよく進んで止まる。満タンの時は、一度ためてから端まで走り切る
     set({ from, at: from, up: v - from, bang: false });
    const tick = () => { const t = Math.max(0, Math.min(1, (performance.now() - t0) / T)), at = from + (v - from) * ease(t); cur.current = at; set({ from, at, up: v - from, bang: full && t >= 1 });
      if (t < 1) { raf = requestAnimationFrame(tick); return; }
      if (full) beatQuestExFullSe();
      end = setTimeout(() => set({ from: v, at: v, up: 0, bang: false }), 900); };
    raf = requestAnimationFrame(tick); return () => { cancelAnimationFrame(raf); clearTimeout(end); };
  }, [id, v, wait]);
  return s;
};
// beat … 押した時の動き { key, kind: 'on' 押した / 'echo' 先に選んでいて響く / 'off' 取り消した, n 選んでいる数 }(39-beat-quest-ex-surge.jsx)
const BeatQuestExGauge = ({ m, id, ready, on, trio = false, wait = false, beat = null, onPick }) => {
  const max = BEAT_QUEST_EX_RULE.max, v = Math.max(0, Math.min(max, Math.floor(m.x || 0))), name = m.name || beatQuestMonName(m.sp), c = beatQuestExTint(m.sp), s = useBeatQuestExRise(id, v, wait), at = Math.floor(s.at), full = at >= max && m.hp > 0;
  const [all, setAll] = React.useState(() => trio && BEAT_QUEST_EX_SEEN.get(id) === max); // 3体そろった派手さは、最後の1体が満ちるのを見せてから
  React.useEffect(() => { if (!trio) { setAll(false); return undefined; } if (wait) return undefined; const t = setTimeout(() => setAll(true), 1150); return () => clearTimeout(t); }, [trio, wait]);
  const go = ready && !!onPick, cls = `bqx-g${full ? ' full' : ''}${full && trio && all ? ' trio' : ''}${beat ? ` bt-${beat.kind}${beat.key % 2 ? ' odd' : ''}` : ''}`, style = { '--k': beat ? beat.n : undefined, '--c': c, '--z': full ? beatQuestExZap(c) : 'none', '--r': full ? 3 : at >= 60 ? 2 : at >= 30 ? 1 : 0 }, r = style['--r'];
  const body = (<>
    <span className="tube" aria-hidden="true">{s.up && !full ? <i className="gain" style={{ '--v': v / max }} /> : null}{at > 2 ? <i className={`beam r${r}${s.up && r ? ' grow' : ''}`} style={{ '--v': s.at / max }}><i className="glow" /><i className="hue" /><i className="core" />{full ? <i className="flow" /> : null}</i> : null}{full ? null : [25, 50, 75].map((x) => <u key={x} style={{ left: `${x}%` }} />)}</span>
    {full ? <span className="zap" aria-hidden="true"><i /></span> : at > 2 ? <span className="tip" aria-hidden="true" style={{ left: `${s.at / max * 100}%` }} /> : null}
    <em>EX</em><b>{full ? (go ? <>撃つ{on ? <i className="ok"> ✓</i> : null}</> : 'MAX') : <>{at}<small>%</small></>}</b>
    {s.up ? <span className="up" aria-hidden="true">+{Math.round(s.up)}</span> : null}{s.bang ? <><span className="bang" aria-hidden="true" /><span className="beat pop" aria-hidden="true" style={{ '--zk': beatQuestExCrack(c, 1), '--zn': 1.5 }}><u /></span></> : null}{beat && beat.kind !== 'off' ? <span key={beat.key} className="beat" aria-hidden="true" style={{ '--zk': beatQuestExCrack(c, Math.max(1, Math.min(3, beat.n))), '--zn': (3 + Math.max(1, Math.min(3, beat.n))) / 2 }}><i /><span className="run"><s /></span><u /></span> : null}
  </>);
  return go ? <button type="button" className={cls} style={style} data-beat-quest-ex-pick aria-pressed={on} aria-label={`${name}の EX を撃つ`} onClick={onPick}>{body}</button>
    : <div className={cls} style={style} data-beat-quest-ex-gauge={v} role="img" aria-label={`EX ${v}%`}>{body}</div>;
};
// 撃つ板(円陣・社長 r1226-278 → r1226-301 案1): 選んだ子が光の輪の中に並び、合体技の名前とダメージを絵の上に大きく出す。下に、1体ずつの効き目
//   まだ編み出していない組は「？？？」と合図。3体の時は、選んだ2番目の子がまん中の手前
const BEAT_QUEST_EX_AT = { 1: ['s'], 2: ['l', 'r'], 3: ['l', 'c', 'r'] };
const BeatQuestExPanel = ({ b, list, spark, book, why, onFire, onCancel }) => {
  React.useEffect(() => beatQuestExPrep.warm(list.map((i) => b.members[i])), [list.join()]); // 場面に出る姿を、選んでいる間に着せておく
  const hit = beatQuestComboFind(list.map((i) => b.members[i].sp)), known = hit && book && beatQuestComboFound(book, hit.c.id) ? hit.c : null, n = list.length, aid = !!hit && hit.c.kind === 'aid'; // サポートは、まだ編み出していなくても先に知らせる
  const now = why ? null : beatQuestExNow(b, list); // 今の数字: 大きさは、ゲージをためた時の成績で決まる
  const at = BEAT_QUEST_EX_AT[n] || [], tint = (k) => { const i = at.indexOf(k); return beatQuestExTint(b.members[list[i < 0 ? 0 : i]].sp); }, nameOf = (m) => m.name || beatQuestMonName(m.sp);
  const lights = n === 1 ? { '--cl': tint('s'), '--cc': tint('s'), '--cr': tint('s') } : { '--cl': tint('l'), '--cc': n === 3 ? tint('c') : '#ffd76a', '--cr': tint('r') };
  const mood = !aid && !why && (known || spark) ? beatQuestExMood(b) : 1, title = known ? known.name : spark ? '？？？' : n > 1 ? 'EX連発' : beatQuestExOf(b.members[list[0]].sp).name;
  return (
    <div className="bqx-p" data-beat-quest-ex-panel={spark ? 'spark' : known ? 'combo' : 'ex'}>
      <div className="head bqv-noted-head"><div><h3>EXを撃つ</h3></div><small style={{ display: 'block' }}>このターンの技も使えます</small></div>
      <div className={`bqx-s n${n}`} style={lights}>
        <i className="rays" aria-hidden="true" /><i className="ring r0" aria-hidden="true" /><i className="ring r1" aria-hidden="true" /><i className="ring r2" aria-hidden="true" />
        {list.map((i, k) => { const m = b.members[i]; return <div key={i} className={`who ${at[k]}`} role="img" aria-label={`${nameOf(m)}・${beatQuestExOf(m.sp).name}`}><BeatQuestSceneArt m={m} /></div>; })}
        {spark ? <i className="spark" aria-hidden="true" /> : null}
        <div className="tt">
          <p className={spark ? 'hot' : ''}><small>{known ? '合体技' : spark ? <><i>{hit.c.sps.length}体の力が、</i>ひびき合っている…</> : n > 1 ? `${n}体同時` : b.members[list[0]].xt ? '真EX' : 'EX'}</small><strong style={{ '--n': Array.from(title).length }}>{title}</strong></p>
          {now && now.v > 0 ? <p className="dm"><small>{n > 1 ? 'ダメージ合計' : 'ダメージ'}</small><b>{now.v.toLocaleString()}</b></p> : null}
        </div>
      </div>
      {why ? <p className="why" role="alert">{why}</p> : null}
      {now || aid || mood > 1 ? <div className="fxs" data-beat-quest-ex-now ref={beatQuestMoreRef}>
        {aid && !why ? <p className="aid" data-beat-quest-ex-aid><b>サポート</b><span>ダメージなし・味方を助ける</span></p> : null}
        {mood > 1 ? <p className="aid" data-beat-quest-ex-mood><b>勢い</b><span>合体の一撃 +{Math.round((mood - 1) * 100)}%</span></p> : null}
        {now ? now.rows.map((r) => { const m = b.members[r.i]; return <p key={r.i} style={{ '--c': beatQuestExTint(m.sp) }}><BeatQuestFace m={m} size={52} />
          <span>{n > 1 && m.xt ? <em className="xt">真EX</em> : null}{(r.say.length ? r.say : ['敵にダメージ']).map((x, k) => { const t = /^(.*?)（(\d+ラウンド)）$/.exec(x); return <em key={k} style={JA_LABEL_STYLE}>{t ? <>{t[1]}<i>{t[2]}</i></> : x}</em>; })}</span>
          <small>成績{Math.round(r.q * 100)}%</small></p>; }) : null}
      </div> : null}
      <div className="go"><ChipButton data-beat-quest-ex-cancel onClick={onCancel}>キャンセル</ChipButton><button type="button" className={`fire n${n}`} data-beat-quest-ex-fire onClick={onFire}>{n > 1 ? `${n}体で撃つ` : 'EXを撃つ'}<i aria-hidden="true">▶</i></button></div>
    </div>
  );
};

// ── 合体技の一覧。まだの技は、その組の子が EX を撃つほど見えてくる(beatQuestComboStep) ──
// 効果の帯: 1つの効果を1行に「だれに・何が・いくつ・何ラウンド」。合体技の一覧と「編み出した!」の窓で同じ物を使う(39-beat-quest-ex-show.jsx)
// 紙・木・金の縁・印は、今ある手描きの素材から焼いた絵(作り直し = docs/progress/beat-quest-gattai-mitame-2026-12-28/yaku/yaku.py)。攻めと助けの違いは、縁と左の板の色と、印の絵で分ける(地は同じ紙)
const BQC_FX_CSS = `
.bqcf{list-style:none;margin:0;padding:0;display:grid;grid-auto-rows:max-content;gap:3px;text-align:left}
.bqcf[data-more]{-webkit-mask-image:linear-gradient(#000 calc(100% - 22px),#0004);mask-image:linear-gradient(#000 calc(100% - 22px),#0004)}
.bqcf li{--ink:#17543c;box-sizing:border-box;display:grid;grid-template-columns:36px auto minmax(0,1fr) auto auto;align-items:center;gap:7px;min-height:42px;padding:3px 14px 3px 9px;color:#2c1a0c;border:0 solid transparent;border-image:url('images/ui/beat-quest-combo/band-us.webp') 0 28 0 112 fill / 0 14px 0 56px / 0 stretch} /* 上下は切らずに伸ばす(左の斜めの線が折れない) */
.bqcf :is(.to-hit,.to-foe){--ink:#a02a18;border-image-source:url('images/ui/beat-quest-combo/band-foe.webp')}
.bqcf .ic{width:36px;height:36px;margin:-2px 0;background:url('images/ui/beat-quest-combo/marks.webp') calc(var(--k)*100%/7) 0/800% 100%}
.bqcf .w{display:flex;justify-content:center;margin-left:8px}.bqcf .w>*{box-sizing:border-box;flex:none;width:28px!important;height:28px!important;object-fit:contain;border-radius:50%;background:#fff5dd;border:2px solid var(--ink)}.bqcf .w>*+*{margin-left:-8px}
.bqcf .w>.t{width:auto!important;height:auto!important;padding:1px 6px;border:0;border-radius:3px;background:var(--ink);font-size:12px;line-height:1.4;font-weight:900;color:#fff5dd}
.bqcf .m{font-size:13px;line-height:1.25;font-weight:900;word-break:auto-phrase;text-wrap:balance}.bqcf .v{font-size:23px;line-height:1;font-weight:900;color:var(--ink);white-space:nowrap}
.bqcf .n{padding-left:7px;border-left:2px solid #8a6a4380;font-size:10px;line-height:1.1;font-weight:800;color:#5e4836;text-align:center}.bqcf .n b{display:block;font-size:16px;color:#2c1a0c}
:is(em,span).bqk{box-sizing:border-box;display:inline-flex;align-items:center;gap:3px;align-self:flex-start;min-height:26px;padding:2px 9px;color:#fff3d6;font:900 12px/17px inherit;font-weight:900;font-size:12px;font-style:normal;text-shadow:0 1px 0 #1a0a04;border:0 solid transparent;border-image:url('images/ui/beat-quest-combo/tag-atk.webp') 18 fill / 9px / 0 stretch}:is(em,span).bqk.mix{border-image-source:url('images/ui/beat-quest-combo/tag-mix.webp')}:is(em,span).bqk.aid{border-image-source:url('images/ui/beat-quest-combo/tag-aid.webp')}
:is(em,span).bqk i{display:none}
@media(max-width:340px){.bqcf li{gap:4px;min-height:37px;padding-right:13px}.bqcf .ic{width:33px;height:33px;margin-left:2px}.bqcf .w{margin-left:4px}.bqcf .w>*{width:24px!important;height:24px!important}.bqcf .w>.t{padding:1px 5px}.bqcf .m{font-size:12px;letter-spacing:-.03em}.bqcf .v{font-size:18px}.bqcf .n{padding-left:5px}}
.bqcsee{box-sizing:border-box;flex:none;min-height:48px;padding:0 17px;border:0 solid transparent;border-image:url('images/ui/beat-quest-combo/button.webp') 32 fill / 16px / 0 stretch;background:none;color:#fff3d6;font-size:15px;font-weight:900;white-space:nowrap;text-shadow:0 2px 0 #0d2a20;filter:drop-shadow(0 3px 0 #1a0d06)}.bqcsee:active{transform:translateY(3px);filter:none}
`;
// 合体技の一覧(図鑑の見開き・社長 r1226-286 → r1226-306 案2): 上(横は左)に選んだ1つを大きく、下(横は右)に全部の絵を並べる。大きさは器で決めるので、横画面ボタンで回しても同じ形
const BQC_CSS = BQC_FX_CSS + `
.bqc{position:absolute;inset:0;container:bqcz / size;background:#cda777 url('images/ui/beat-quest-battle/battle-party-cloth.png') center/cover;color:#2c1a0c;overflow:hidden}.bqc .in{height:100%;display:flex;flex-direction:column}
.bqc .tabs{flex:none;display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:8px 10px 0}.bqc .tabs button{min-height:46px;padding:0 8px;border:0 solid transparent;border-image:url('images/ui/beat-quest-combo/frame.webp') 28 fill / 13px / 0 stretch;background:none;color:#cdbb92;font-size:16px;font-weight:900;text-shadow:0 1px 0 #1a0a04}.bqc .tabs button[aria-pressed=true]{border-image-source:url('images/ui/beat-quest-combo/card.webp');color:#2c1a0c;text-shadow:none}.bqc .tabs small{font-size:13px;margin-left:8px} /* 選んでいる方 = 紙の板・もう片方 = 木の板 */
.bqc .bk{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;padding:8px max(10px,var(--mh-sa-right,0px)) 0 max(10px,var(--mh-sa-left,0px))}
.bqc .po{position:relative;overflow:hidden;display:flex;justify-content:center;align-items:flex-end;background:#171029}
.bqc .po{background:#2a2a5c url('images/ui/beat-quest-combo/mist.webp') center/cover}
.bqc .po img{position:relative;z-index:1;flex:0 1 44%;min-width:0;height:88%;margin:0 -3%;object-fit:contain;object-position:center bottom}
/* まだの技: 手描きの霧の中に立つ。手前にも霧を重ねて、足元を隠す */
.bqc .po.fog::after{content:'';position:absolute;z-index:2;inset:0;pointer-events:none;background:url('images/ui/beat-quest-combo/mist.webp') center 100%/118% auto;-webkit-mask-image:linear-gradient(#0000 var(--f,68%),#000 86%);mask-image:linear-gradient(#0000 var(--f,68%),#000 86%)}
/* 編み出した技: その技の決めの瞬間の1枚 */
.bqc .po .cut{position:absolute;inset:0;width:100%;height:100%;max-width:none;margin:0;object-fit:cover;object-position:var(--x,50%) var(--y,30%)}
.bqc .badge{position:absolute;z-index:3;right:-5px;top:-5px;min-height:0;padding:3px 10px;font-size:10px;line-height:13px;color:#fff;border-image-source:url('images/ui/beat-quest-combo/new.webp');transform:rotate(5deg)}
.bqc .dia{font-size:12px;line-height:1.3;letter-spacing:-1px;color:#f0bf45}
/* 選んだ1つ */
.bqc .look{position:relative;flex:none;display:flex;flex-direction:column;max-height:68%;box-sizing:border-box;padding:6px;border:0 solid transparent;border-image:url('images/ui/beat-quest-combo/frame.webp') 28 fill / 14px / 0 stretch;color:#fff}
.bqc .look>*{flex:none}.bqc .look .po{box-sizing:border-box;flex:0 999 calc(50cqw - 16px);min-height:88px;padding:10px 0 20px;border:1px solid #2c170b}
/* 種類ののぼり: 絵の右の上から下がる。場面の絵は、ここに顔が来ない1枚を選んである */
.bqc .look .po>.bqk{position:absolute;z-index:3;right:8px;top:0;flex-direction:column;justify-content:flex-start;gap:0;width:46px;height:59px;padding:2px 0 0;font-size:11px;line-height:14px;letter-spacing:-.04em;border:0;border-image:none;background:url('images/ui/beat-quest-combo/flag-atk.webp') center/100% 100%}.bqc .look .po>.bqk.mix{background-image:url('images/ui/beat-quest-combo/flag-mix.webp')}.bqc .look .po>.bqk.aid{background-image:url('images/ui/beat-quest-combo/flag-aid.webp')}
.bqc .look .po>.bqk i{display:block;width:28px;height:28px;background:url('images/ui/beat-quest-combo/marks.webp') calc(var(--k)*100%/7) 0/800% 100%}
/* 名前の板: 絵の下の縁に少しだけ重ねる(顔・武器には掛けない) */
.bqc .look .nm{position:relative;z-index:3;display:flex;align-items:center;gap:6px;box-sizing:border-box;min-height:58px;margin:-14px -2px 0;padding:4px 7px 4px 14px;border:0 solid transparent;border-image:url('images/ui/beat-quest-combo/title.webp') 32 fill / 16px / 0 stretch}
.bqc .look .nm>div{flex:1;min-width:0}.bqc .look .nm small{display:block;font-size:11px;line-height:1.35;font-weight:800;color:#f0d9a8;white-space:nowrap}
.bqc .look .nm b{display:block;font-size:min(25px,calc((100cqw - 160px)/var(--n)));line-height:1.25;font-weight:900;white-space:nowrap;color:#fff3d0;-webkit-text-stroke:5px #2a0f05;paint-order:stroke;transform:skewX(-6deg);transform-origin:0 100%}
.bqc .look .bqcf,.bqc .look .tip{flex:0 1 auto;min-height:36px;margin:4px 0 0;overflow-y:auto}
.bqc .look .tip{box-sizing:border-box;padding:7px 12px;color:#2c1a0c;border:0 solid transparent;border-image:url('images/ui/beat-quest-combo/card.webp') 24 fill / 12px / 0 stretch}
.bqc .look .tip p{margin:0;font-size:15px;line-height:1.45;font-weight:900;word-break:auto-phrase}.bqc .look .tip .how{font-size:12px;font-weight:700;color:#5e4836}.bqc .look .tip .left{font-size:15px}.bqc .look .tip .left b{margin:0 4px;font-size:24px;line-height:1.1;color:#a02a18}
/* 全部の絵 */
.bqc .all{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:max-content;gap:8px 6px;align-content:start;padding:5px 5px calc(16px + var(--mh-sa-bottom,0px))}
.bqc .ti{position:relative;display:flex;flex-direction:column;justify-content:flex-start;width:100%;min-width:0;padding:5px 5px 6px;border:0 solid transparent;border-image:url('images/ui/beat-quest-combo/frame.webp') 28 fill / 11px / 0 stretch;background:none;color:#f6e3bb;text-align:center}.bqc .ti.s6{color:#2c1a0c;border-image-source:url('images/ui/beat-quest-combo/card.webp')}.bqc .ti .po{flex:none;height:auto;aspect-ratio:1.72;margin-bottom:4px}.bqc .ti>u{display:block;text-decoration:none}.bqc .ti .fog::after{--f:76%}.bqc .ti .cut{transform:scale(var(--z,1));transform-origin:var(--ox,50%) var(--oy,40%)}
.bqc .ti b{display:block;margin:0 4px;font-size:11px;line-height:1.3;font-weight:900;word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance}.bqc .ti .dia{display:block}.bqc .ti[aria-pressed=true]{outline:3px solid #fde047;outline-offset:-1px;border-radius:9px}
.bqc .ti .bqk:not(.badge){display:none}
/* 技が3つまで(体験版)の時は、1つずつ横長の札で大きく並べる */
.bqc .all.few{grid-template-columns:minmax(0,1fr);gap:9px}.bqc .few .ti{flex-direction:row;align-items:center;gap:12px;padding:6px 12px 6px 6px;text-align:left}.bqc .few .ti .po{width:min(46%,190px);margin:0;aspect-ratio:1.9}.bqc .few .ti>u{flex:1;min-width:0;text-decoration:none}.bqc .few .ti b{margin:0;font-size:16px;letter-spacing:0;text-wrap:wrap}.bqc .few .ti .bqk:not(.badge){display:inline-flex;margin-top:5px}
.bqc .none{padding:24px 16px;font-size:15px;font-weight:700;text-align:center}
@container bqcz (max-width:340px){.bqc .look .po>.bqk{transform:scale(.84);transform-origin:100% 0}.bqc .look .nm{padding-left:12px}.bqc .look .nm b{font-size:min(22px,calc((100cqw - 146px)/var(--n)))}.bqc .ti b{margin-inline:-1px;letter-spacing:-.09em}.bqcsee{padding:0 13px}}
/* 横: 名前の板を、絵の下の方へ深めに重ねる(場面の絵は下が地面)。高さが足りない時は絵から縮める */
@container bqcz (min-aspect-ratio:1/1){.bqc .in{display:grid;grid-template:auto auto minmax(0,1fr)/50% minmax(0,1fr)}.bqc .mhqg-hd{grid-column:1/-1}.bqc .bk{display:contents} /* 2体・3体の札は右の欄へ。左は見出しの下から全部、選んだ1つに使う */
 .bqc .tabs{grid-area:2/2;padding:6px max(10px,var(--mh-sa-right,0px)) 0 4px;background:none}.bqc .all{grid-area:3/2;margin:4px max(6px,var(--mh-sa-right,0px)) 0 0}.bqc .none{grid-area:3/1/4/3}
 .bqc .look{grid-area:2/1/4/2;max-height:none;margin:6px 4px max(6px,var(--mh-sa-bottom,0px)) max(10px,var(--mh-sa-left,0px))}.bqc .look .po{flex:1 999 150px;min-height:56px;max-height:calc(25cqw)}
 .bqc .look .nm{min-height:50px;margin-top:-22px}.bqc .look .nm b{font-size:min(23px,calc((50cqw - 146px)/var(--n)))}.bqcf li{min-height:38px}.bqcf .ic{width:33px;height:33px}.bqcsee{min-height:44px}.bqc .all.few{gap:7px;padding-bottom:6px}.bqc .few .ti{padding-block:5px}.bqc .few .ti .po{width:34%}}
@container bqcz (min-aspect-ratio:1/1) and (max-height:340px){.bqc .look .po{min-height:44px}.bqc .look .po>.bqk{transform:scale(.8);transform-origin:100% 0}.bqc .tabs{padding-top:4px}.bqc .tabs button{min-height:40px;font-size:14px}.bqc .look{margin-top:4px}.bqc .look .nm{min-height:46px}.bqc .look .nm small{display:none}.bqcf li{gap:5px;min-height:32px;padding-block:1px;padding-right:9px}.bqcf .m{font-size:11px;line-height:1.1;letter-spacing:-.03em}.bqcf .v{font-size:16px}.bqcf .n{padding-left:5px;font-size:9px}.bqcf .n b{font-size:13px}.bqc .bqcf .w>.t{padding:1px 4px;font-size:11px}.bqc .bqcf .ic+.w+.m{word-spacing:-.2em}.bqc .few .ti b{font-size:14px}.bqc .few .ti{gap:8px}.bqcf .ic{width:29px;height:29px;margin-inline:3px}.bqcf .w{margin-left:2px}.bqcf .w>*{width:24px!important;height:24px!important}.bqc .ti b{margin-inline:-1px;font-size:10px;letter-spacing:-.09em}.bqc .few .ti b{margin-inline:0;letter-spacing:0}.bqcsee{min-height:40px;padding:0 13px}}`;
// 種類の印(攻め・合わせ・サポート)。色だけに頼らず、字でも分かる形
const BEAT_QUEST_COMBO_MARK = Object.freeze({ hit: 0, guard: 1, life: 2, guts: 3, up: 4, down: 5, stop: 6, mix: 7, atk: 0, aid: 2 }); // 印の絵(marks.webp)の並び
const BeatQuestComboKind = ({ c }) => <em className={`bqk ${c.kind}`} data-beat-quest-combo-kind={c.kind}><i style={{ '--k': BEAT_QUEST_COMBO_MARK[c.kind] }} aria-hidden="true" />{BEAT_QUEST_COMBO_KINDS[c.kind]}</em>;
// 効果1つ分の行。中身は効果の板と同じ部品(39-beat-quest-fx-board.jsx の beatQuestFxRowOf)から作る。一撃だけは、数字がまだ無いので大きさの言葉で出す
const beatQuestComboRowOf = (c, p) => {
  if (p[0] === 'hit') return { who: 'foe', what: `${p[3] ? '連続の' : ''}ダメージ${p[2] === 'crit' ? '・必ずクリティカル' : ''}`, v: p[1] >= 50 ? '特大' : p[1] >= 28 ? '大' : '', t: 0, k: 'to-hit', ic: 'hit' };
  const r = beatQuestFxRowOf(p); return r && { ...r, ...(p[0] === 'relay' && c.sps.length > 2 ? { what: '続く仲間の技' } : {}), k: r.who === 'foe' ? 'to-foe' : 'to-us' };
};
const BEAT_QUEST_COMBO_WHO = Object.freeze({ foe: '敵', all: '全員', weak: '弱った1体', mates: '仲間' });
const BeatQuestComboFx = ({ c, memOf = (sp) => ({ sp }) }) => <ul className="bqcf" aria-label={beatQuestComboSay(c)} data-beat-quest-combo-fx ref={beatQuestMoreRef}>{c.parts.map((p, i) => { const r = beatQuestComboRowOf(c, p), who = r && (r.who === 'we' && c.sps.length > 2 ? 'all' : r.who); return r ? (
  <li key={i} className={r.k}><i className="ic" style={{ '--k': BEAT_QUEST_COMBO_MARK[r.ic] || 0 }} aria-hidden="true" /><span className="w">{BEAT_QUEST_COMBO_WHO[who] ? <b className="t">{BEAT_QUEST_COMBO_WHO[who]}</b> : c.sps.map((sp) => <BeatQuestFace key={sp} m={memOf(sp)} size={56} />)}</span><span className="m">{r.what}</span>{r.v ? <b className="v">{r.v}{r.unit || ''}</b> : null}{r.t ? <span className="n"><b>{r.t}</b>ラウンド</span> : null}</li>) : null; })}</ul>;
// 絵: まだの技は、だれも同じ「だれか分からない影」(形・大きさで答えが分からない)。段が進むと属性の色が付き、姿が見える。影の絵の作り直し = docs/progress/beat-quest-zukan-2026-12-27/dareka/make.js
const BEAT_QUEST_COMBO_SOMEONE = Object.freeze({ none: 'images/ui/beat-quest-combo/who-none.webp', fire: 'images/ui/beat-quest-combo/who-fire.webp', water: 'images/ui/beat-quest-combo/who-water.webp', wind: 'images/ui/beat-quest-combo/who-wind.webp', earth: 'images/ui/beat-quest-combo/who-earth.webp', light: 'images/ui/beat-quest-combo/who-light.webp', dark: 'images/ui/beat-quest-combo/who-dark.webp' });
// 編み出した技の絵: その技の演出の決めの瞬間を焼いた1枚(体験版の4つ)。[絵, 上の欄での横・縦の位置, 升での寄りの倍率と中心]。無い技は、技の光の種類に合う景色に立ち絵
const BEAT_QUEST_COMBO_CUT = Object.freeze({
  d01: ['images/ui/beat-quest-combo/scene-d01.webp', { '--x': '60%', '--y': '46%', '--z': 1.22, '--ox': '64%', '--oy': '46%' }], d02: ['images/ui/beat-quest-combo/scene-d02.webp', { '--x': '14%', '--y': '40%', '--z': 1.2, '--ox': '20%', '--oy': '36%' }],
  d05: ['images/ui/beat-quest-combo/scene-d05.webp', { '--x': '50%', '--y': '26%', '--z': 1 }], t01: ['images/ui/beat-quest-combo/scene-t01.webp', { '--x': '40%', '--y': '46%', '--z': 1 }],
});
const BEAT_QUEST_COMBO_PLACE = Object.freeze({ bolt: 'images/fx/battle/bq-scene-rail-night.webp', flame: 'images/fx/battle/bq-scene-sling-sky.webp', light: 'images/fx/battle/bq-scene-sky-day.webp', ice: 'images/story-bg/bq2_bg_fog_bridge.jpg', water: 'images/story-bg/bq2_spot_night_reef.jpg', dark: 'images/story-bg/bq_whisper_cave.webp' });
const beatQuestComboPlace = (c, s) => (s < 6 ? { className: 'po fog' } : BEAT_QUEST_COMBO_CUT[c.id] ? { className: 'po' } : { className: 'po', style: { background: `url('${BEAT_QUEST_COMBO_PLACE[(BEAT_QUEST_COMBO_LOOK[c.id] || {}).el] || BEAT_QUEST_COMBO_PLACE.light}') center 70%/cover` } });
const BeatQuestComboArt = ({ c, s }) => s === 6 && BEAT_QUEST_COMBO_CUT[c.id] ? <img className="cut" src={BEAT_QUEST_COMBO_CUT[c.id][0]} style={BEAT_QUEST_COMBO_CUT[c.id][1]} alt="" loading="lazy" draggable={false} /> : c.sps.map((sp, i) => { const el = s >= 3 || (s === 2 && i === 0) ? beatQuestElOf(sp) : '', open = s >= 5 || (s === 4 && i === 0); return <img key={sp} className={open ? '' : 'who'} src={open ? beatQuestMonImg(sp) : BEAT_QUEST_COMBO_SOMEONE[el] || BEAT_QUEST_COMBO_SOMEONE.none} alt="" loading="lazy" draggable={false} />; });
// 升の名前の折り目: 漢字・カタカナの言葉の頭で折る(最後の1字だけが次の行へ落ちない)。ひらがなが続く名前は、何字目で折るかを印で決める
const BEAT_QUEST_COMBO_FOLD = Object.freeze({ d41: [5], d42: [3], d44: [3, 8], d48: [5], d50: [4, 8] });
const beatQuestComboFold = (id, name) => (BEAT_QUEST_COMBO_FOLD[id] && name !== '？？？' ? Array.from(name).map((x, i) => (BEAT_QUEST_COMBO_FOLD[id].includes(i) ? '\n' : '') + x).join('') : name.replace(/([^一-龥々])(?=[一-龥])/g, '$1\n').replace(/([^ァ-ヶー\n])(?=[ァ-ヶ])/g, '$1\n')).split('\n').map((t, i) => <React.Fragment key={i}>{i ? <wbr /> : null}{t}</React.Fragment>);
// 一覧に出す組(体験版は3体だけで出せる組。数の「/」も同じ)
const beatQuestComboShown = () => (beatQuestTrialForm() ? BEAT_QUEST_COMBOS.filter((c) => c.sps.every((sp) => BEAT_QUEST_TRIAL_TEAM.includes(sp))) : BEAT_QUEST_COMBOS);
const BeatQuestComboList = ({ st, onBack, backLabel = '装備へ', lab = '' }) => {
  const [size, setSize] = React.useState(2), [sel, setSel] = React.useState(''), [play, setPlay] = React.useState(null), [looked, setLooked] = React.useState([]), book = st.combo, was = React.useRef(book).current; // NEW は開いた時の記録と比べて付ける。押して見た物は、すぐ消す
  React.useEffect(() => { void beatQuestComboSeen(); }, []);
  // 見返す間は、その技に合う戦いの曲(2026-12-27 社長 r1226-286)。見終わったら、元の曲へなめらかに戻る
  const playId = play ? play.log.combo : '';
  React.useEffect(() => { const c = playId && BEAT_QUEST_COMBOS.find((x) => x.id === playId); if (!c) return undefined; beatQuestSetViewScene(beatQuestComboBgmScene(c)); return () => { beatQuestSetViewScene(null); beatQuestSeLeave(); }; }, [playId]);
  const rows = beatQuestComboShown().filter((c) => c.sps.length === size).map((c, i, l) => { const s = beatQuestComboStep(book, c); return { c, i: s >= 5 ? i : (i * 37 + 11) % l.length, s, fresh: !looked.includes(c.id) && beatQuestComboNews(was, book, c) }; }).sort((x, y) => y.s - x.s || x.i - y.i); // 編み出した技が先頭、その後はヒントの多い順。答えが見える前は、表の順(同じモンスターの組が続く)を散らして、並んだ場所で分からないようにする
  const got = (n) => { const l = beatQuestComboShown().filter((c) => c.sps.length === n); return `${l.filter((c) => beatQuestComboFound(book, c.id)).length} / ${l.length}`; };
  const see = (c) => { const members = c.sps.map((sp) => st.party.members.find((m) => m.sp === sp) || { sp }), team = c.sps.map((_, i) => i); setPlay({ b: { members, foe: { sp: 'Mocchi', look: 'Golem', hp: 1 } }, log: { k: 'ex', list: team.map((i) => ({ i, name: beatQuestExOf(c.sps[i]).name })), combo: c.id, team, v: c.parts.some((p) => p[0] === 'hit') ? 1 : 0 } }); };
  const dia = (n) => '◆'.repeat(Math.min(5, n)) + '◇'.repeat(Math.max(0, 5 - n));
  const cur = rows.find((x) => x.c.id === sel) || rows[0], nameOf = (c, s) => (s >= 5 ? c.name : '？？？');
  return (
    <div data-mh-screen data-beat-quest-gear="combo" data-beat-quest-combo-list className="mhqg"><BeatQuestGearStyle /><ViewCss>{BQC_CSS + (lab ? BQL_ROOM_CSS : '')}</ViewCss>
      <div className="bqc"><div className="in">
        <div className="mhqg-hd"><ScreenHead title="合体技" onBack={onBack} backLabel={backLabel} compact right={beatQuestGearHeadRight(null)} /></div>
        <div className="tabs">{[2, 3].map((n) => <button key={n} type="button" aria-pressed={size === n} onClick={() => { setSize(n); setSel(''); }}>{n}体<small>{got(n)}</small></button>)}</div>
        {book.locked ? <p className="none" role="alert">合体技の記録が読めません。記録を守るため、一覧は出していません。</p> : cur ? <div className="bk" key={size}>
          <section className={`look s${cur.s}`} data-beat-quest-combo-look={cur.c.id} aria-live="polite">
            <div {...beatQuestComboPlace(cur.c, cur.s)}><BeatQuestComboArt c={cur.c} s={cur.s} />{cur.s >= 5 ? <BeatQuestComboKind c={cur.c} /> : null}</div>
            <div className="nm"><div>{cur.s >= 5 ? <small>{cur.c.sps.map((sp) => beatQuestMonName(sp)).join(' × ')}</small> : null}<b style={{ '--n': Array.from(nameOf(cur.c, cur.s)).length }}>{nameOf(cur.c, cur.s)}</b></div>{cur.s === 6 ? <button type="button" className="bqcsee" data-beat-quest-combo-see aria-label={`${cur.c.name}を見る`} onClick={() => see(cur.c)}>▶ 見る</button> : null}</div>
            {cur.s >= 5 ? <BeatQuestComboFx c={cur.c} memOf={(sp) => st.party.members.find((m) => m.sp === sp) || { sp }} /> : null}
            {cur.s < 6 ? <div className="tip">{cur.s >= 1 && cur.s < 5 ? <p>{cur.c.hint}</p> : null}<p className="how" data-beat-quest-combo-how>{cur.s === 5 ? `${cur.c.sps.length}体で撃てば、編み出せます` : 'この技のモンスターが EX を撃つと、ヒントが増えます'}</p>{cur.s < 5 ? <p className="left" data-beat-quest-combo-left>EXをあと<b>{beatQuestComboLeft(book, cur.c)}</b>回で、次のヒント</p> : null}</div> : null}
          </section>
          <div className={`all${rows.length < 4 ? ' few' : ''}`}>{rows.map(({ c, s, fresh }) => <button key={c.id} type="button" className={`ti s${s}`} data-beat-quest-combo={c.id} data-step={s} aria-pressed={c === cur.c} onClick={() => { setSel(c.id); setLooked((l) => [...l, c.id]); }}>
            <span {...beatQuestComboPlace(c, s)}><BeatQuestComboArt c={c} s={s} /></span>{fresh ? <span className="bqk badge" aria-label="新しく分かった">NEW</span> : null}<u><b>{beatQuestComboFold(c.id, nameOf(c, s))}</b>{s >= 5 ? <BeatQuestComboKind c={c} /> : null}{s < 6 ? <span className="dia" aria-label={`見えてきた段 ${Math.min(5, s)}/5`}>{dia(s)}</span> : null}</u></button>)}</div>
        </div> : null}
      </div></div>
      {play ? <BeatQuestExShow b={play.b} log={play.log} demo onDone={() => setPlay(null)} /> : null}
    </div>
  );
};
