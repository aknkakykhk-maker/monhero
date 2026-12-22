// ===== モンヒロサクセスの描画の質(2026-12-22 社長「表現はいまのほうがいい。ただ改善できるところがあればして。特に描画クオリティー」) =====
// 並びと見せ方は変えず、炎・光・影・枠・ボタンの仕上げと、横・背の低い縦で切れる所だけを直す。CSS だけ(根の .msx に pol を付ける)。
// 炎・火の粉・タッグの光は images/success/fx/(tools/art-sources/battle-fx/received/ の fire-body・light-hit を切り出した小さい版)。
// 何も保存しない。公開の印 RELEASE_FLAGS.monsucTrainPolish(偽)の後ろ。見本を撮るときだけ window.__MSX_POL = true
const msxPolOn = () => (typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.monsucTrainPolish === true) || (typeof window !== 'undefined' && window.__MSX_POL === true);
// トレーニングの名前を折ってよい所(道具と動作の境目)。狭い列で隣の名前に重ならないように
const msxPolBreak = (t) => { const m = /^(.{2,}?)(ダッシュ|パズル|的当て|受け止め|かけ登り|ときあかし|くだき|よけ|割り)$/.exec(t || ''); return m ? <>{m[1]}<wbr/>{m[2]}</> : t; };
const MSX_POL_CSS = `
/* --- 炎: 描いた炎と火の粉(受け取り済みの素材の切り出し)。ふちが光るだけの影は外す --- */
.msx.pol .msx-peakfx .fl{display:none}
.msx.pol .msx-peakfx .fl:nth-child(1),.msx.pol .msx-peakfx .fl:nth-child(3),.msx.pol .msx-peakfx .fl:nth-child(5){display:block;border-radius:0;background:url("images/success/fx/peak-flame.webp") 50% 100%/100% 100% no-repeat;filter:none}
.msx.pol .msx-peakfx .fl:nth-child(1){left:-4%;width:50%;height:66%;bottom:1%}
.msx.pol .msx-peakfx .fl:nth-child(3){left:15%;width:70%;height:100%;bottom:3%}
.msx.pol .msx-peakfx .fl:nth-child(5){left:54%;width:50%;height:62%;bottom:1%}
.msx.pol .msx-peakfx .base{left:4%;right:4%;height:17%;background:radial-gradient(ellipse at 50% 60%,#ffd65ae6 0,#ff6a1499 38%,#ff3c0000 70%)}
.msx.pol .msx-peakfx .em{width:9px;height:16px;border-radius:0;box-shadow:none;background:url("images/success/fx/peak-ember.webp") 50%/contain no-repeat}
.msx.pol .msx-peakfx .em:nth-child(n+5){display:none}
.msx.pol .msx-peakfx .em:nth-child(1){left:2%}.msx.pol .msx-peakfx .em:nth-child(2){left:13%}.msx.pol .msx-peakfx .em:nth-child(3){left:82%}.msx.pol .msx-peakfx .em:nth-child(4){left:94%}
.msx.pol .msx-peakon>.msx-kira{filter:drop-shadow(0 0 1px #7a2606)}
/* --- 場面: 奥はかすみ、手前は締め、真ん中に光が落ちる。子の足もとに芯のある影 --- */
.msx.pol .v-scene{border:2px solid #0b0920;border-radius:12px;box-shadow:0 0 0 1px #6b5fa8,inset 0 0 0 1px #ffffff2e}
.msx.pol .v-scene:not(.dk) .sh{background:radial-gradient(60% 34% at var(--lx,50%) 74%,#fff3c92e 0,#fff3c900 100%),linear-gradient(180deg,#0d0a2459 0,#0d0a2400 24%,#b9c8ff1f 47%,#b9c8ff00 60%,#0a071d00 74%,#0a071dbf 100%)}
.msx.pol .v-scene:has([data-msx-train-mult]) .sh{--lx:30%}
.msx.pol .v-scene .gr{height:6%;background:radial-gradient(ellipse,#05030ff2 0,#05030fb8 34%,#05030f00 72%)}
/* 育てる子は、夜や夕方でも暗くぼかさず、細い濃いふちでくっきり */
.msx.pol .msxfx-tint{filter:drop-shadow(0 1px 0 #1a0f2e) drop-shadow(0 6px 4px #0007)!important}
/* --- 枠: 光る縁をやめ、面・ふち・厚みのある板に --- */
.msx.pol .v-band{background:#231c49;border:2px solid #0b0920;border-radius:12px;box-shadow:0 0 0 1px #6b5fa8,inset 0 1px 0 #ffffff33,inset 0 -10px 0 #0000001f}
.msx.pol .v-band .ph{background:#b83280;border:0;border-radius:7px;box-shadow:inset 0 1px 0 #ffffff73,0 2px 0 #5b1440}
.msx.pol .v-turn .n b{text-shadow:0 2px 0 #7c2d12}
.msx.pol .v-pow{background:#120e2b;border:1px solid #a78bfa;border-radius:9px;box-shadow:inset 0 2px 0 #0007}
.msx.pol .v-ga .tr{border:0;border-radius:4px;background:#0b0920;box-shadow:inset 0 2px 0 #000a,0 1px 0 #ffffff2e}
.msx.pol .v-ga .tr i{border-radius:3px;box-shadow:inset 0 3px 0 #ffffff66,inset 0 -3px 0 #0000003d}
.msx.pol .v-cm{background:#17122fee;border:1px solid #0b0920;border-left:4px solid #6b7aa8;border-radius:8px;box-shadow:inset 0 1px 0 #ffffff26,0 2px 0 #0b0920}
.msx.pol .v-cm.tag{background:#3a2707f2;border-left-color:#fbbf24;box-shadow:inset 0 1px 0 #ffe9a873,0 2px 0 #0b0920}
.msx.pol .v-pf.base img{border-style:solid;opacity:1}
.msx.pol .v-fx{background:#17122ff2;border:1px solid #0b0920;border-radius:9px;box-shadow:inset 0 1px 0 #ffffff26,0 0 0 1px #6b5fa8}
.msx.pol .v-fx:not(.plain){background:linear-gradient(180deg,#6b3f07,#4a2805);box-shadow:inset 0 2px 0 #ffd97a99,0 0 0 2px #f2b530,0 3px 0 #3b1d02}
.msx.pol .v-fx .t .big{text-shadow:0 2px 0 #3b1d02}
.msx.pol .v-lvx i{border-radius:3px;background:#0b0920;box-shadow:inset 0 1px 0 #000}
.msx.pol .v-st>div{background:#1d1740;border:1px solid #0b0920;border-radius:8px;box-shadow:inset 0 1px 0 #ffffff21,0 2px 0 #0b0920}
.msx.pol .v-st>div.up{background:#4a2f08;border-color:#0b0920;box-shadow:inset 0 3px 0 #f2b530,0 2px 0 #0b0920;animation:none}
.msx.pol .v-st>div.up b,.msx.pol .v-st>div.up small,.msx.pol .v-st>div.up em{text-shadow:0 1px 0 #0b0920}
.msx.pol .v-sttg{background:#2b3348;border:1px solid #64748b;border-radius:7px;color:#fff;box-shadow:0 2px 0 #0b0920}
/* --- トレーニングの丸: 能力の色のほうろう + 金物のふち。タッグは描いた光が後ろに --- */
.msx.pol .v-tr:nth-of-type(1){--c:#e0a312;--d:#8a5c05}.msx.pol .v-tr:nth-of-type(2){--c:#e25555;--d:#8c2323}.msx.pol .v-tr:nth-of-type(3){--c:#33a866;--d:#155c35}.msx.pol .v-tr:nth-of-type(4){--c:#dd5a9f;--d:#85265a}.msx.pol .v-tr:nth-of-type(5){--c:#4385dd;--d:#1c4a8c}.msx.pol .v-tr:nth-of-type(6){--c:#6d73d8;--d:#363a8c}
.msx.pol .v-tr .o{background:radial-gradient(circle at 50% 30%,#ffffff59 0,#ffffff00 46%),radial-gradient(circle at 50% 50%,var(--c) 0,var(--c) 52%,var(--d) 100%);border:0;box-shadow:inset 0 0 0 1px #0b0920,0 0 0 3px #aab3cc,0 0 0 4px #0b0920,0 5px 0 2px #0b0920}
.msx.pol .v-tr:not(.sel) .o{filter:saturate(.72) brightness(.82)}
.msx.pol .v-tr.sel .o{background:radial-gradient(circle at 50% 30%,#ffffff80 0,#ffffff00 50%),radial-gradient(circle at 50% 50%,var(--c) 0,var(--c) 56%,var(--d) 100%);box-shadow:inset 0 0 0 1px #0b0920,0 0 0 3px #fff,0 0 0 5px #f2b530,0 0 0 6px #0b0920,0 6px 0 3px #0b0920}
.msx.pol .v-tr.tag::before{content:'';position:absolute;left:50%;top:25px;width:112px;height:112px;margin:-60px 0 0 -56px;z-index:0;pointer-events:none;background:url("images/success/fx/tag-burst.webp") 50%/contain no-repeat}
.msx.pol .v-tr.tag:not(.sel)::before{width:88px;height:88px;margin:-42px 0 0 -44px}
.msx.pol .v-tr>*{position:relative;z-index:1}.msx.pol .v-tr .fb{position:absolute;z-index:3}
.msx.pol .v-tr .o .lv{border:0;border-radius:4px;background:#0b0920;box-shadow:0 0 0 1px #aab3cc}
.msx.pol .v-tr .fb{border-radius:5px;box-shadow:0 0 0 1px #0b0920,0 2px 0 #0b0920}
.msx.pol .v-tr .tn.one{white-space:normal;word-break:keep-all;letter-spacing:0;margin:0;display:block;line-height:1.15;min-height:2.3em}
.msx.pol .v-trs{padding-bottom:3px}
/* --- 主役を大きく(並びは同じ) --- */
.msx.pol .v-scene:has([data-msx-train-mult]) .mon{height:46%!important;bottom:24%!important;left:29%!important}
.msx.pol .v-scene:has([data-msx-train-mult]) .gr{bottom:calc(24% - 6px)!important;left:29%!important;width:32%!important}
/* メイン画面の子の大きさ(42%・2026-12-08 r1208-006 追記1 社長の決め)は、ふつうの縦では変えない */
/* --- メイン画面の行動の板 --- */
.msx.pol .v-p{background:#34405e;border:1px solid #0b0920;border-radius:10px;box-shadow:inset 0 2px 0 #ffffff33,0 3px 0 #0b0920}
.msx.pol .v-p.main:not(.worn){background:linear-gradient(180deg,#fb9a5c 0 50%,#ea6a34 50%);box-shadow:inset 0 2px 0 #ffffff80,0 0 0 2px #ffe3c2,0 4px 0 2px #7a2c0a;animation:none}
.msx.pol .v-p.off{background:#1c2236;box-shadow:inset 0 1px 0 #ffffff14}
.msx.pol .v-party.row,.msx.pol .v-bagb{background:#17122f;border:1px solid #0b0920;border-radius:9px;box-shadow:0 0 0 1px #6b5fa8,inset 0 1px 0 #ffffff26}
/* --- 背の低い縦(320 など): 数字の段を詰めて、子の場所を空ける。仲間は右に2段、子は左 --- */
.msx.pol.s320 .v-b3,.msx.pol.s320 .v-lvx,.msx.pol.s320 .v-scene.home .v-nm{display:none}
.msx.pol.s320 .v-sthd{min-height:18px}
.msx.pol.s320 .v-trov .v-cmi{width:58%!important;max-width:none!important;flex-direction:row!important;flex-wrap:wrap!important;justify-content:flex-end!important;margin-left:auto}
.msx.pol.s320 .v-trov .v-cmi .v-cm{flex:0 0 calc(25% - 3px)!important;border-left-width:1px;border-top:3px solid #6b7aa8}
.msx.pol.s320 .v-trov .v-cmi .v-cm.tag{border-top-color:#fbbf24}
.msx.pol.s320 .v-fx{padding:3px 8px}
.msx.pol.s320 .v-scene:has([data-msx-train-mult]) .mon{left:22%!important;height:68%!important;bottom:25%!important}
.msx.pol.s320 .v-scene:has([data-msx-train-mult]) .gr{left:22%!important;bottom:calc(25% - 5px)!important}
.msx.pol.s320 .v-scene.home .mon{left:27%;height:84%;bottom:8%}.msx.pol.s320 .v-scene.home .gr{left:27%;bottom:4%}
.msx.pol.s320 .v-body:has(.v-scene.home) .v-sthd{display:none}
.msx.pol.s320 .v-scene.home .v-chips{left:7px;right:auto;align-items:flex-start}
.msx.pol.s320 .v-scene.home .msx-roam{left:24%;right:-24%}
.msx.pol.s320 .v-st small{letter-spacing:-.08em}
/* --- 横: 右の列を1画面に収め、ボタンを切らない --- */
.msx.pol.land .v-band .v-b3{display:none}
.msx.pol.land .v-band .v-b2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.msx.pol.land .v-sthd{display:none}
.msx.pol.land .v-body{overflow:hidden}
.msx.pol.land .v-body>.v-scene{height:100%;min-height:0}
.msx.pol.land .v-trov .v-cmi.n6 .v-cm,.msx.pol.land .v-trov .v-cmi.n7 .v-cm,.msx.pol.land .v-trov .v-cmi.n8 .v-cm{border-left-width:1px;border-top:3px solid #6b7aa8}.msx.pol.land .v-trov .v-cmi .v-cm.tag{border-top-color:#fbbf24}
.msx.pol.land .v-trs{padding-top:16px;margin-top:4px}
.msx.pol.land .v-tr .o{width:42px;height:42px;font-size:20px}
.msx.pol.land .v-tr .tn.one{min-height:0;white-space:nowrap;letter-spacing:-.06em}
.msx.pol.land .v-sayrow{grid-column:1;grid-row:1/-1;align-self:end;z-index:2;margin:0 8px 8px}
.msx.pol.land .v-scene.home .v-nm{display:none}
.msx.pol.land .v-scene.home .mon{height:50%;bottom:27%}.msx.pol.land .v-scene.home .gr{bottom:25%}
.msx.pol.land .v-act .v-p{min-height:44px;padding-top:3px;padding-bottom:3px}
.msx.pol.land .v-act .v-p .e{display:none}
`;
