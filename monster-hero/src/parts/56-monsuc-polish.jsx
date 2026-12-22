// ===== モンヒロサクセスの描画の質(2026-12-22 社長「表現はいまのほうがいい。ただ改善できるところがあればして。特に描画クオリティー」) =====
// 並びと見せ方は変えず、庭の景色・炎・光・影・印・枠・ボタンの仕上げと、横・背の低い縦で切れる所を直す(根の .msx に pol を付ける)。
// 炎・火の粉・タッグの光は images/success/fx/(tools/art-sources/battle-fx/received/ の fire-body・light-hit を切り出した小さい版)。
// 何も保存しない。公開の印 RELEASE_FLAGS.monsucTrainPolish(偽)の後ろ。見本を撮るときだけ window.__MSX_POL = true
const msxPolOn = () => (typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.monsucTrainPolish === true) || (typeof window !== 'undefined' && window.__MSX_POL === true);
// トレーニングの名前を折ってよい所(道具と動作の境目)。狭い列で隣の名前に重ならないように
const msxPolBreak = (t) => { const m = /^(.{2,}?)(ダッシュ|パズル|的当て|受け止め|かけ登り|ときあかし|くだき|よけ|割り)$/.exec(t || ''); return m ? <>{m[1]}<wbr/>{m[2]}</> : t; };
// 庭の景色: 同じ構図のまま細かく描きこんだ版(tools/success/scene-paint.js・自分たちの道具で描いた絵)。会場・修行の景色は今までどおり
const MSX_POL_SCENES = Object.freeze({ imageDir: 'images/success/scenes-hd' });
const msxPolBg = (src) => { const m = /scenes\/(home-(?:spring|summer|autumn|winter)-(?:day|evening|night))\.png/.exec(src || ''); return m && msxPolOn() ? `${MSX_POL_SCENES.imageDir}/${m[1]}.webp` : src; };
// 図形で描いた印。能力6つ(stat)とトレーニング6つ(train)。線は太く、左上からの光・右下の陰の2段塗り
const MSX_POL_INK = '#26162e';
const MSX_POL_MARK = Object.freeze({
  stat: {
    life: <><path d="M24 43C9 32 4 24 5 15C6 6 18 4 24 13C30 4 42 6 43 15C44 24 39 32 24 43Z" fill="#ef3f56"/><path d="M24 43C39 32 44 24 43 15C42 10 38 7 34 7C40 16 36 29 20 40Z" fill="#b01f42" stroke="none"/><path d="M11 18Q10 11 16 10" stroke="#ffc2cb" fill="none"/></>,
    pow: <><path d="M14 21H34V27H14Z" fill="#c9cfdd"/><rect x="8" y="10" width="8" height="28" rx="3" fill="#e2533f"/><rect x="32" y="10" width="8" height="28" rx="3" fill="#e2533f"/><rect x="3" y="15" width="6" height="18" rx="2.500" fill="#a32c33"/><rect x="39" y="15" width="6" height="18" rx="2.500" fill="#a32c33"/><path d="M11 15V23M35 15V23" stroke="#ffc0a8" fill="none"/></>,
    wise: <><path d="M24 13Q14 5 4 9V38Q14 34 24 41Q34 34 44 38V9Q34 5 24 13Z" fill="#2f9e60"/><path d="M24 14Q15 8 8 10V33Q16 31 24 37Q32 31 40 33V10Q33 8 24 14Z" fill="#fff6df"/><path d="M24 14V37" fill="none"/><path d="M12 16Q16 16 20 19M12 22Q16 22 20 25M28 19Q32 16 36 16M28 25Q32 22 36 22" stroke="#8a7a5c" strokeWidth="2.200" fill="none"/></>,
    hit: <><circle cx="24" cy="24" r="16" fill="#ff7fb4"/><circle cx="24" cy="24" r="9" fill="#fff"/><circle cx="24" cy="24" r="4" fill="#e0367f"/><path d="M24 2V12M24 36V46M2 24H12M36 24H46" strokeWidth="4.500" fill="none"/></>,
    eva: <><path d="M17 6H30V21Q32 27 42 29Q46 31 45 38H12V28Q17 20 17 6Z" fill="#3f8be6"/><path d="M12 33H45V41H12Z" fill="#fff1cf"/><path d="M18 24Q9 26 2 18Q8 18 9 16Q4 15 3 10Q12 14 18 13Z" fill="#fff"/><path d="M21 10V19M31 27L27 31M36 29L33 33" stroke="#bfe0ff" fill="none"/></>,
    tough: <><path d="M24 4Q33 9 43 9Q44 32 24 45Q4 32 5 9Q15 9 24 4Z" fill="#c3cbe0"/><path d="M24 10Q31 13 37 14Q37 30 24 38Q11 30 11 14Q17 13 24 10Z" fill="#5a60c4"/><path d="M24 10Q31 13 37 14Q37 30 24 38Z" fill="#3b3f92" stroke="none"/><path d="M15 17V23" stroke="#c6caff" fill="none"/></>,
  },
  train: {
    life: <><path d="M2 42Q14 38 20 28Q26 16 34 15Q42 16 46 42Z" fill="#5fae4a"/><path d="M12 42Q24 36 25 29Q26 21 33 16Q38 22 33 29Q29 36 32 42Z" fill="#e2bb7e"/><path d="M33 16V3" fill="none"/><path d="M33 3L46 7L33 12Z" fill="#e8433f"/><path d="M8 38Q16 33 20 26" stroke="#b9e58c" fill="none"/></>,
    pow: <><path d="M6 24H38V40H6Z" fill="#a9683a"/><ellipse cx="38" cy="32" rx="6" ry="8" fill="#f2cf94"/><path d="M38 28Q41 32 38 36" stroke="#a87440" strokeWidth="2" fill="none"/><path d="M10 29H28M12 35H30" stroke="#6b3b1e" strokeWidth="2.200" fill="none"/><path d="M20 24L24 34L28 24Z" fill="#ffe3a8"/><path d="M25 22L42 4" stroke="#26162e" strokeWidth="7" fill="none"/><path d="M25 22L42 4" stroke="#d79a5c" strokeWidth="3" fill="none"/><path d="M13 12Q22 8 30 15L24 27Q17 25 13 12Z" fill="#dfe5f0"/></>,
    wise: <><rect x="4" y="26" width="18" height="18" rx="2.500" fill="#4a93e0"/><rect x="25" y="26" width="18" height="18" rx="2.500" fill="#f0b93a"/><path d="M14 23L30 23L22 6Z" fill="#e8524a"/><path d="M8 31H15M29 31H36" stroke="#fff" strokeWidth="2.600" fill="none"/><circle cx="34" cy="37" r="2.500" fill="#26162e" stroke="none"/><path d="M19 17L22 11" stroke="#ffc6b8" strokeWidth="2.600" fill="none"/></>,
    hit: <><path d="M10 44L16 34M36 44L30 34" strokeWidth="5" fill="none"/><circle cx="22" cy="23" r="18" fill="#fff4dc"/><circle cx="22" cy="23" r="12.500" fill="#e2483f"/><circle cx="22" cy="23" r="7" fill="#fff4dc"/><circle cx="22" cy="23" r="3" fill="#e2483f"/><path d="M22 23L39 8" strokeWidth="4" fill="none"/><path d="M37 10L38 2L45 1L44 8Z" fill="#4fb0e8"/></>,
    eva: <><path d="M6 20Q10 4 28 4Q29 20 14 25L8 30Z" fill="#f08a2c"/><path d="M10 25Q16 15 24 8" stroke="#8f3a14" strokeWidth="2.400" fill="none"/><path d="M24 26Q34 16 45 22Q42 36 30 34L23 37Z" fill="#e0502e"/><path d="M26 34Q34 27 41 24" stroke="#7a1f18" strokeWidth="2.400" fill="none"/><path d="M8 34Q16 31 21 38Q16 46 8 43L3 44Z" fill="#f5c13c"/></>,
    tough: <><path d="M9 14L20 5L35 7L44 20L41 36L28 44L11 41L4 28Z" fill="#a79f9c"/><path d="M35 7L44 20L41 36L28 44L30 27Z" fill="#6c6468" stroke="none"/><path d="M12 17L20 10L28 11" stroke="#e8e2dc" fill="none"/><path d="M20 5L23 18L16 25L25 33L22 43" strokeWidth="2.800" fill="none"/><path d="M9 14L20 5L35 7L44 20L41 36L28 44L11 41L4 28Z" fill="none"/></>,
  },
});
const MsxPolMark = ({ set = 'stat', k }) => <svg className="msx-mk" viewBox="0 0 48 48" aria-hidden="true" stroke={MSX_POL_INK} strokeWidth={set === 'stat' ? 2.2 : 3.2} strokeLinejoin="round" strokeLinecap="round">{MSX_POL_MARK[set][k]}</svg>;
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
/* 庭の光となじませる: 夜は月の青、夕方は夕日の橙が、上のふちに細く乗る */
.msx.pol .v-scene:has(>.bg[src*="-night."]) .msxfx-tint{filter:brightness(.92) saturate(.94) drop-shadow(0 -1px 0 #bccdffb3) drop-shadow(0 1px 0 #120a2a) drop-shadow(0 6px 4px #0008)!important}
.msx.pol .v-scene:has(>.bg[src*="-evening."]) .msxfx-tint{filter:sepia(.1) saturate(1.04) drop-shadow(1px -1px 0 #ffd79ab3) drop-shadow(0 1px 0 #3a1030) drop-shadow(0 6px 4px #0007)!important}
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
.msx.pol.s320 .v-scene.home .mon{left:27%;height:74%;bottom:8%}.msx.pol.s320 .v-scene.home .gr{left:27%;bottom:4%}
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
/* --- 描いた印 --- */
.msx.pol .msx-mk{display:inline-block;width:15px;height:15px;vertical-align:-3px;margin-right:1px;flex:none;overflow:visible}
.msx.pol .v-tr .o .msx-mk{width:36px;height:36px;margin:0;filter:drop-shadow(0 2px 0 #26162e66)}
.msx.pol .v-tr .o{background:radial-gradient(circle at 36% 26%,#ffffff8c 0,#ffffff00 42%),radial-gradient(circle at 50% 50%,color-mix(in srgb,var(--c) 38%,#fff6e4) 0,color-mix(in srgb,var(--c) 58%,#fff6e4) 60%,var(--c) 100%)}
.msx.pol .v-tr.sel .o{background:radial-gradient(circle at 36% 26%,#fff 0,#ffffff00 44%),radial-gradient(circle at 50% 50%,#fff6e4 0,color-mix(in srgb,var(--c) 45%,#fff6e4) 62%,var(--c) 100%)}
.msx.pol .v-tr:not(.sel) .o{filter:none}
.msx.pol.land .v-tr .o .msx-mk,.msx.pol.s320 .v-tr .o .msx-mk{width:30px;height:30px}
.msx.pol .v-tr .o .lv{bottom:-6px}.msx.pol .v-tr .nm{margin-top:9px}
/* --- 庭のゆっくりした動き: 花びら・葉・雪が1枚の層で流れる(transform だけ)。雲の影が地面を渡る --- */
.msx.pol .v-scene:has(>.bg[src*="scenes-hd/home-"]) .sh{overflow:hidden}
.msx.pol .v-scene:has(>.bg[src*="scenes-hd/home-"]) .sh::before{content:'';position:absolute;left:-200px;right:0;top:-200px;bottom:0;background:var(--pt) 0 0/200px 200px;opacity:.85;animation:msxPolFall 15s linear infinite}
.msx.pol .v-scene:has(>.bg[src*="home-"][src*="-day."]) .sh::after{content:'';position:absolute;left:0;bottom:4%;width:70%;height:34%;background:radial-gradient(ellipse,#0a2a3a38 0,#0a2a3a00 68%);animation:msxPolCloud 26s linear infinite}
.msx.pol .v-scene:has(>.bg[src*="home-spring"]){--pt:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='260' height='260'%3E%3Cg transform='translate(174 80) rotate(183) scale(1.18)' fill='%23ffd3e4'%3E%3Cpath d='M0-7Q7-4 4 4Q0 8-4 4Q-7-4 0-7Z'/%3E%3C/g%3E%3Cg transform='translate(230 204) rotate(333) scale(1.25)' fill='%23ffb3cf'%3E%3Cpath d='M0-7Q7-4 4 4Q0 8-4 4Q-7-4 0-7Z'/%3E%3C/g%3E%3Cg transform='translate(22 230) rotate(238) scale(1.17)' fill='%23fff0f6'%3E%3Cpath d='M0-7Q7-4 4 4Q0 8-4 4Q-7-4 0-7Z'/%3E%3C/g%3E%3Cg transform='translate(78 181) rotate(26) scale(1.24)' fill='%23ffd3e4'%3E%3Cpath d='M0-7Q7-4 4 4Q0 8-4 4Q-7-4 0-7Z'/%3E%3C/g%3E%3Cg transform='translate(43 110) rotate(240) scale(1.22)' fill='%23ffb3cf'%3E%3Cpath d='M0-7Q7-4 4 4Q0 8-4 4Q-7-4 0-7Z'/%3E%3C/g%3E%3Cg transform='translate(112 154) rotate(52) scale(1.04)' fill='%23fff0f6'%3E%3Cpath d='M0-7Q7-4 4 4Q0 8-4 4Q-7-4 0-7Z'/%3E%3C/g%3E%3Cg transform='translate(18 202) rotate(110) scale(0.94)' fill='%23ffd3e4'%3E%3Cpath d='M0-7Q7-4 4 4Q0 8-4 4Q-7-4 0-7Z'/%3E%3C/g%3E%3C/svg%3E")}
.msx.pol .v-scene:has(>.bg[src*="home-autumn"]){--pt:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='260' height='260'%3E%3Cg transform='translate(174 80) rotate(183) scale(1.18)' fill='%23f78f36'%3E%3Cpath d='M0-10Q7-3 4 4L0 11L-4 4Q-7-3 0-10Z'/%3E%3C/g%3E%3Cg transform='translate(230 204) rotate(333) scale(1.25)' fill='%23d45a2a'%3E%3Cpath d='M0-10Q7-3 4 4L0 11L-4 4Q-7-3 0-10Z'/%3E%3C/g%3E%3Cg transform='translate(22 230) rotate(238) scale(1.17)' fill='%23ffc24f'%3E%3Cpath d='M0-10Q7-3 4 4L0 11L-4 4Q-7-3 0-10Z'/%3E%3C/g%3E%3Cg transform='translate(78 181) rotate(26) scale(1.24)' fill='%23f78f36'%3E%3Cpath d='M0-10Q7-3 4 4L0 11L-4 4Q-7-3 0-10Z'/%3E%3C/g%3E%3Cg transform='translate(43 110) rotate(240) scale(1.22)' fill='%23d45a2a'%3E%3Cpath d='M0-10Q7-3 4 4L0 11L-4 4Q-7-3 0-10Z'/%3E%3C/g%3E%3Cg transform='translate(112 154) rotate(52) scale(1.04)' fill='%23ffc24f'%3E%3Cpath d='M0-10Q7-3 4 4L0 11L-4 4Q-7-3 0-10Z'/%3E%3C/g%3E%3Cg transform='translate(18 202) rotate(110) scale(0.94)' fill='%23f78f36'%3E%3Cpath d='M0-10Q7-3 4 4L0 11L-4 4Q-7-3 0-10Z'/%3E%3C/g%3E%3C/svg%3E")}
.msx.pol .v-scene:has(>.bg[src*="home-winter"]){--pt:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='260' height='260'%3E%3Cg transform='translate(174 80) rotate(183) scale(1.18)' fill='%23ffffff'%3E%3Ccircle r='4'/%3E%3C/g%3E%3Cg transform='translate(230 204) rotate(333) scale(1.25)' fill='%23e8f1fc'%3E%3Ccircle r='4'/%3E%3C/g%3E%3Cg transform='translate(22 230) rotate(238) scale(1.17)' fill='%23ffffff'%3E%3Ccircle r='4'/%3E%3C/g%3E%3Cg transform='translate(78 181) rotate(26) scale(1.24)' fill='%23e8f1fc'%3E%3Ccircle r='4'/%3E%3C/g%3E%3Cg transform='translate(43 110) rotate(240) scale(1.22)' fill='%23ffffff'%3E%3Ccircle r='4'/%3E%3C/g%3E%3Cg transform='translate(112 154) rotate(52) scale(1.04)' fill='%23e8f1fc'%3E%3Ccircle r='4'/%3E%3C/g%3E%3Cg transform='translate(18 202) rotate(110) scale(0.94)' fill='%23ffffff'%3E%3Ccircle r='4'/%3E%3C/g%3E%3C/svg%3E")}
.msx.pol .v-scene:not(.dk) .sh{background:radial-gradient(60% 34% at var(--lx,50%) 74%,#fff3c926 0,#fff3c900 100%),linear-gradient(180deg,#0d0a2447 0,#0d0a2400 22%,#0a071d00 78%,#0a071d99 100%)}
@keyframes msxPolFall{to{transform:translate3d(200px,200px,0)}}
@keyframes msxPolCloud{from{transform:translate3d(-110%,0,0)}to{transform:translate3d(210%,0,0)}}
@media (prefers-reduced-motion:reduce){.msx.pol .sh::before,.msx.pol .sh::after{animation:none!important}}
`;
