// ===== モンヒロサクセスの描画の質(2026-12-22 社長「表現はいまのほうがいい。ただ改善できるところがあればして。特に描画クオリティー」) =====
// 並びと見せ方は変えず、庭の景色・炎・光・影・印・枠・ボタンの仕上げと、横・背の低い縦で切れる所を直す(根の .msx に pol を付ける)。
// 炎・火の粉・タッグの光は images/success/fx/(tools/art-sources/battle-fx/received/ の fire-body・light-hit を切り出した小さい版)。
// 何も保存しない。公開の印 RELEASE_FLAGS.monsucTrainPolish(偽)の後ろ。見本を撮るときだけ window.__MSX_POL = true
const msxPolOn = () => (typeof msxKit === 'function' && msxKit() !== '') || (typeof RELEASE_FLAGS !== 'undefined' && (RELEASE_FLAGS.monsucTrainPolish === true || RELEASE_FLAGS.monsucBeta4 === true)) || (typeof window !== 'undefined' && window.__MSX_POL === true);
// トレーニングの名前を折ってよい所(道具と動作の境目)。狭い列で隣の名前に重ならないように
const msxPolBreak = (t) => { const m = /^(.{2,}?)(ダッシュ|パズル|的当て|受け止め|かけ登り|ときあかし|くだき|よけ|割り)$/.exec(t || ''); return m ? `${m[1]}\u200b${m[2]}` : t; };
// 庭の景色: 同じ構図のまま細かく描きこんだ版(tools/success/scene-paint.js・自分たちの道具で描いた絵)。会場・修行の景色は今までどおり
const MSX_POL_SCENES = Object.freeze({ imageDir: 'images/success/scenes-hd' });
const msxGardenOn = () => (typeof RELEASE_FLAGS !== 'undefined' && (RELEASE_FLAGS.monsucGardenHd === true || RELEASE_FLAGS.monsucBeta4 === true)) || (typeof window !== 'undefined' && window.__MSX_GARDEN === true);
const msxPolBg = (src) => { const m = /scenes\/(home-(?:spring|summer|autumn|winter)-(?:day|evening|night))\.png/.exec(src || ''); const kb = m && typeof msxKitBg === 'function' ? msxKitBg(m[1]) : null; if (kb) return kb; return m && msxGardenOn() ? `${MSX_POL_SCENES.imageDir}/${m[1]}.webp` : src; };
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
  act: {
    rest: <><path d="M4 12V42M44 27V42" fill="none" strokeWidth="5"/><path d="M4 24H36Q44 24 44 34V37H4Z" fill="#4aa3c9"/><rect x="7" y="17" width="14" height="9" rx="4" fill="#fff6df"/><path d="M4 31H44" stroke="#2a6f92" strokeWidth="3" fill="none"/><path d="M28 5H37L28 14H37" stroke="#ffe28a" strokeWidth="3.600" fill="none"/></>,
    train: <><path d="M14 21H34V27H14Z" fill="#dfe4ee"/><rect x="8" y="9" width="8" height="30" rx="3" fill="#e2533f"/><rect x="32" y="9" width="8" height="30" rx="3" fill="#e2533f"/><rect x="2" y="15" width="7" height="18" rx="2.500" fill="#a32c33"/><rect x="39" y="15" width="7" height="18" rx="2.500" fill="#a32c33"/><path d="M12 14V24M36 14V24" stroke="#ffc9b4" fill="none"/></>,
    stats: <><rect x="5" y="26" width="10" height="17" rx="2" fill="#4aa3c9"/><rect x="19" y="16" width="10" height="27" rx="2" fill="#f0b93a"/><rect x="33" y="5" width="10" height="38" rx="2" fill="#e2533f"/><path d="M8.500 30V37M22.500 20V30M36.500 9V22" stroke="#fff" strokeWidth="2.600" opacity=".8" fill="none"/></>,
    clinic: <><rect x="5" y="9" width="38" height="33" rx="6" fill="#fff6ea"/><path d="M20 15H28V22H35V30H28V37H20V30H13V22H20Z" fill="#e2483f"/></>,
    play: <><circle cx="24" cy="25" r="18" fill="#f5c13c"/><path d="M24 7Q12 15 13 28Q14 38 21 43Q8 41 6 27Q6 11 24 7Z" fill="#e2533f"/><path d="M24 7Q36 15 35 28Q34 38 27 43Q40 41 42 27Q42 11 24 7Z" fill="#4a93e0"/><path d="M13 16Q15 12 19 11" stroke="#fff" fill="none"/></>,
    shugyo: <><path d="M9 4L31 28L26 33L4 9V4Z" fill="#e6ebf5"/><path d="M39 4L17 28L22 33L44 9V4Z" fill="#b9c3d8"/><path d="M8 27L21 40M27 40L40 27" stroke="#26162e" strokeWidth="8" fill="none"/><path d="M8 27L21 40M27 40L40 27" stroke="#f0b93a" strokeWidth="4" fill="none"/><path d="M12 36L5 43M36 36L43 43" strokeWidth="6" fill="none"/></>,
    cup: <><path d="M12 10H5Q5 23 15 24M36 10H43Q43 23 33 24" fill="none" strokeWidth="5"/><path d="M11 5H37Q38 28 24 31Q10 28 11 5Z" fill="#f7c53d"/><path d="M29 5H37Q38 28 24 31Q31 22 29 5Z" fill="#cf8a1f" stroke="none"/><path d="M21 31H27V37H21Z" fill="#cf8a1f"/><rect x="13" y="37" width="22" height="7" rx="2" fill="#8a4b2a"/><path d="M16 10Q16 17 18 21" stroke="#fff3b8" fill="none"/></>,
    bag: <><path d="M16 12Q16 3 24 3Q32 3 32 12" fill="none" strokeWidth="4.500"/><path d="M9 13Q24 7 39 13L42 40Q24 48 6 40Z" fill="#d9713c"/><path d="M8 24Q24 31 40 24" fill="none"/><rect x="19" y="23" width="10" height="11" rx="2" fill="#f7c53d"/><path d="M13 17Q12 20 12 22" stroke="#ffd0a8" fill="none"/></>,
    look: <><path d="M31 31L43 43" strokeWidth="9" fill="none"/><path d="M32 32L42 42" stroke="#d79a5c" strokeWidth="4" fill="none"/><circle cx="20" cy="20" r="15" fill="#bfe8ff"/><path d="M11 19Q12 11 20 10" stroke="#fff" strokeWidth="4" fill="none"/></>,
    log: <><path d="M10 5H38Q41 5 41 8V43H12Q7 43 7 38V9Q7 5 10 5Z" fill="#c9823f"/><path d="M12 36H41V43H12Q8 43 8 39Q8 36 12 36Z" fill="#fff6df"/><path d="M16 13H33M16 20H29" stroke="#fff0cf" fill="none"/></>,
    menu: <path d="M7 12H41M7 24H41M7 36H41" strokeWidth="6" stroke="currentColor" fill="none"/>,
    stress: <><path d="M20 4V13Q20 20 13 20H4M28 4V13Q28 20 35 20H44M20 44V35Q20 28 13 28H4M28 44V35Q28 28 35 28H44" fill="none" strokeWidth="10"/><path d="M20 4V13Q20 20 13 20H4M28 4V13Q28 20 35 20H44M20 44V35Q20 28 13 28H4M28 44V35Q28 28 35 28H44" fill="none" strokeWidth="5" stroke="#d07bf0"/></>,
    loyal: <><path d="M13 4H35L30 24H18Z" fill="#4a93e0"/><path d="M20 4H28L26 24H22Z" fill="#fff"/><circle cx="24" cy="32" r="12.500" fill="#f7c53d"/><path d="M24 39Q17 34 18 30Q21 26 24 30Q27 26 30 30Q31 34 24 39Z" fill="#e2483f" strokeWidth="2"/></>,
    pop: <><path d="M24 3L30 17L45 18L33.500 28L37 43L24 35L11 43L14.500 28L3 18L18 17Z" fill="#ffcf3f"/><path d="M24 3L30 17L45 18L33.500 28L37 43L24 35Z" fill="#e79a22" stroke="none"/><path d="M19 21L22 13" stroke="#fffbe0" fill="none"/></>,
    tag: <><path d="M17 42Q4 33 5 23Q7 15 17 21Q27 15 29 23Q30 33 17 42Z" fill="#ff7fa8"/><path d="M32 27Q21 19 22 11Q24 4 32 9Q40 4 42 11Q43 19 32 27Z" fill="#ffd24a"/><path d="M10 25Q10 22 13 22" stroke="#fff" fill="none"/></>,
    apt: <><path d="M8 17H34L27 9M40 31H14L21 39" strokeWidth="6" stroke="currentColor" fill="none"/></>,
    peak: <><path d="M25 3Q28 13 36 20Q44 29 38 38Q32 46 22 45Q8 43 8 29Q9 20 16 16Q17 22 21 23Q26 14 25 3Z" fill="#f2632b"/><path d="M25 26Q34 33 30 40Q26 44 20 41Q14 37 19 31Q23 31 25 26Z" fill="#ffd84a" strokeWidth="2"/></>,
    spring: <><path d="M24 24Q15 18 17 9L22 11L24 7L26 11L31 9Q33 18 24 24Q34 19 41 25L38 29L40 34L35 34Q29 39 24 24Q27 35 20 42L17 38L12 38L13 33Q9 26 24 24Q13 28 7 20L11 17L11 12L16 14Q23 14 24 24Z" fill="#ff9cc4" strokeWidth="2.400"/><circle cx="24" cy="24" r="3.500" fill="#ffe28a" strokeWidth="2"/></>,
    summer: <><path d="M24 2L28 11L36 5L36 15L46 14L39 22L47 27L37 30L41 39L31 36L28 46L22 38L14 44L14 34L4 34L11 26L2 20L12 18L9 8L19 12Z" fill="#ffd03a" strokeWidth="2.600"/><circle cx="24" cy="24" r="8.500" fill="#ff8a3c"/></>,
    autumn: <><path d="M24 46V32" fill="none" strokeWidth="4"/><path d="M24 3L29 13L36 10L35 20L45 20L38 29L41 34L28 34L24 38L20 34L7 34L10 29L3 20L13 20L12 10L19 13Z" fill="#ef6a2c"/><path d="M24 12V33" stroke="#8f2f14" strokeWidth="2" fill="none"/></>,
    winter: <><path d="M24 4V44M7 14L41 34M41 14L7 34M18 7L24 13L30 7M18 41L24 35L30 41M8 22L15 19L14 11M40 26L33 29L34 37M40 22L33 19L34 11M8 26L15 29L14 37" fill="none" strokeWidth="7"/><path d="M24 4V44M7 14L41 34M41 14L7 34M18 7L24 13L30 7M18 41L24 35L30 41M8 22L15 19L14 11M40 26L33 29L34 37M40 22L33 19L34 11M8 26L15 29L14 37" fill="none" stroke="#dff3ff" strokeWidth="3"/></>,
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
const MsxPolMark = ({ set = 'stat', k }) => (typeof msxKitIcon === 'function' && set !== 'train' && msxKitIcon(k)) || <svg className="msx-mk" viewBox="0 0 48 48" aria-hidden="true" stroke={MSX_POL_INK} strokeWidth={set === 'stat' ? 2.2 : 3.2} strokeLinejoin="round" strokeLinecap="round">{MSX_POL_MARK[set][k]}</svg>;
// 印を出す。見本の切り替えが切なら、いままでの絵文字のまま
const msxIc = (k, emoji, set = 'act') => (msxPolOn() ? <MsxPolMark set={set} k={k}/> : emoji);
// 描き出した素材のときは、印は親の部品の飾り(data-ki)で描く。部品を増やさない
const MSX_IK_EMO = Object.freeze({ train: '💪', tag: '🤝', pop: '⭐', loyal: '🤝' });
const msxIk = (k, emoji = MSX_IK_EMO[k], set = 'act') => (typeof msxKit === 'function' && msxKit() && MSX_KIT_ICONS.includes(k) ? null : msxIc(k, emoji, set));
const msxNoEmoji = (t) => (msxPolOn() ? String(t).replace(/^[^\u3040-\u30ff\u4e00-\u9fff]+/, '') : t);
const MSX_POL_CSS = `
/* --- 炎: 描いた炎と火の粉(受け取り済みの素材の切り出し)。ふちが光るだけの影は外す --- */
.msx.pol .msx-peakfx .fl{display:block;border-radius:0;background:url("images/success/fx/peak-flame.webp") 50% 100%/100% 100% no-repeat;filter:none}
.msx.pol .msx-peakfx .fl:nth-child(1){left:-4%;width:50%;height:66%;bottom:1%}
.msx.pol .msx-peakfx .fl:nth-child(2){left:15%;width:70%;height:100%;bottom:3%}
.msx.pol .msx-peakfx .fl:nth-child(3){left:54%;width:50%;height:62%;bottom:1%}
.msx.pol .msx-peakfx .base{left:4%;right:4%;height:17%;background:radial-gradient(ellipse at 50% 60%,#ffd65ae6 0,#ff6a1499 38%,#ff3c0000 70%)}
.msx.pol .msx-peakfx .em{width:9px;height:16px;border-radius:0;box-shadow:none;background:url("images/success/fx/peak-ember.webp") 50%/contain no-repeat}
.msx.pol .msx-peakfx .em:nth-child(1){left:2%}.msx.pol .msx-peakfx .em:nth-child(2){left:13%}.msx.pol .msx-peakfx .em:nth-child(3){left:82%}.msx.pol .msx-peakfx .em:nth-child(4){left:94%}
.msx.pol .msx-peakon>.msx-kira{filter:drop-shadow(0 0 1px #7a2606)}
/* --- 場面: 奥はかすみ、手前は締め、真ん中に光が落ちる。モンスターの足もとに芯のある影 --- */
.msx.pol .v-scene{border:2px solid #0b0920;border-radius:12px;box-shadow:0 0 0 1px #6b5fa8,inset 0 0 0 1px #ffffff2e}
.msx.pol .v-scene:not(.dk) .sh{background:radial-gradient(60% 34% at var(--lx,50%) 74%,#fff3c92e 0,#fff3c900 100%),linear-gradient(180deg,#0d0a2459 0,#0d0a2400 24%,#b9c8ff1f 47%,#b9c8ff00 60%,#0a071d00 74%,#0a071dbf 100%)}
.msx.pol .v-scene:has([data-msx-train-mult]) .sh{--lx:30%}
.msx.pol .v-scene .gr{height:6%;background:radial-gradient(ellipse,#05030ff2 0,#05030fb8 34%,#05030f00 72%)}
/* 育てるモンスターは、夜や夕方でも暗くぼかさず、細い濃いふちでくっきり */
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
/* メイン画面のモンスターの大きさ(42%・2026-12-08 r1208-006 追記1 社長の決め)は、ふつうの縦では変えない */
/* --- メイン画面の行動の板 --- */
.msx.pol .v-p{background:#34405e;border:1px solid #0b0920;border-radius:10px;box-shadow:inset 0 2px 0 #ffffff33,0 3px 0 #0b0920}
.msx.pol .v-p.main:not(.worn){background:linear-gradient(180deg,#fb9a5c 0 50%,#ea6a34 50%);box-shadow:inset 0 2px 0 #ffffff80,0 0 0 2px #ffe3c2,0 4px 0 2px #7a2c0a;animation:none}
.msx.pol .v-p.off{background:#1c2236;box-shadow:inset 0 1px 0 #ffffff14}
.msx.pol .v-party.row,.msx.pol .v-bagb{background:#17122f;border:1px solid #0b0920;border-radius:9px;box-shadow:0 0 0 1px #6b5fa8,inset 0 1px 0 #ffffff26}
/* --- 背の低い縦(320 など): 数字の段を詰めて、モンスターの場所を空ける。仲間は右に2段、モンスターは左 --- */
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
/* ===== 見本4: 部品の仕上げ。色と押した感じはホームの決まり(docs/progress/home-refresh-2026-12-22/UI-BASE.md)に合わせる ===== */
.msx.pol{--gd:#e3c27a;--num:#ffd96a;--ink:#150d1c;--dk:#10251f;--cr:#f7e8c6;--wd:#8a5a30;background:linear-gradient(180deg,#183a2f 0,#0f231d 46%,#0b1814 100%)}
.msx.pol .msx-mk{width:16px;height:16px;vertical-align:-3px;margin-right:2px}
/* --- ① 情報: 箱をやめて、幅いっぱいの1枚の帯。細い縦線で区切り、下に金の線 --- */
.msx.pol .v-hd{background:var(--dk);margin:0;padding-bottom:2px}
.msx.pol .v-hd .bk:not(.pause){background:none;box-shadow:none;border:0;padding-left:6px;padding-right:6px;font-size:13px}
.msx.pol .v-hd .ti{font-size:16px;color:#f4ecd6}
.msx.pol .v-hd .bk.pause{background:#5b1d1a;border:1px solid #d98a6a;border-radius:8px;box-shadow:inset 0 1px 0 #ffffff33,0 2px 0 #1c0706}
.msx.pol .v-band{margin:0 -10px;padding:2px 12px 7px;background:var(--dk);border:0;border-bottom:2px solid var(--gd);border-radius:0;box-shadow:0 4px 10px #0006}
.msx.pol .v-turn{gap:10px}
.msx.pol .v-turn .ph{background:none;box-shadow:none;border-radius:0;border-right:1px solid #e3c27a66;padding:2px 10px 2px 0;font-size:13px;color:#cdeB8a}
.msx.pol .v-turn .ph small{font-size:11px;color:#dfe7d8}
.msx.pol .v-turn .n b{font-size:32px;color:var(--num);-webkit-text-stroke:5px var(--ink);paint-order:stroke fill;text-shadow:0 3px 0 var(--ink);margin:0 3px}
.msx.pol .v-pow{background:none;border:0;border-left:1px solid #e3c27a66;border-radius:0;box-shadow:none;padding:0 0 0 12px;gap:8px}
.msx.pol .v-pow small{color:#dfe7d8;font-size:11px}
.msx.pol .v-pow b{font-size:22px;color:var(--num);text-shadow:0 2px 0 var(--ink);font-variant-numeric:tabular-nums}
.msx.pol .v-pow i.big{box-shadow:inset 0 2px 0 #ffffff80,inset 0 -3px 0 #0003,0 0 0 2px var(--ink),0 3px 0 1px var(--ink)}
.msx.pol .v-b3{margin-top:5px;font-size:11px;color:#dfe7d8;gap:10px}.msx.pol .v-b3 b{font-size:13px;color:#fff}
.msx.pol .v-b3 .v-lw,.msx.pol .v-b3 .v-lw small{font-size:11px}
/* --- ゲージ: 金物の枠・4つの目盛り・減る分は赤い斜め縞で明滅する端・増える分は明るい縞 --- */
.msx.pol .v-ga .tr{height:15px;border:2px solid #0a0612;border-radius:4px;background:#241a2c;box-shadow:0 0 0 1px #b79a5e,inset 0 2px 0 #0008}
.msx.pol .v-ga .tr::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,#0000 0 calc(25% - 1.5px),#0a0612b3 calc(25% - 1.5px) 25%);pointer-events:none}
.msx.pol .v-ga .tr i{border-radius:0;box-shadow:inset 0 4px 0 #ffffff73,inset 0 -3px 0 #00000040}
.msx.pol .v-ga .tr u{background:repeating-linear-gradient(115deg,#ff5a4a 0 4px,#8f1420 4px 8px);border-left:2px solid #fff;animation:msxPolUse 1.1s ease-in-out infinite alternate}
.msx.pol .v-ga .tr u.add{background:repeating-linear-gradient(115deg,#f9c4ff 0 4px,#a23fd0 4px 8px)}
.msx.pol .v-ga b{font-size:16px}.msx.pol .v-ga em{margin-left:5px;font-size:14px;font-weight:900;text-shadow:0 1px 0 var(--ink)}
.msx.pol .v-ga>span{font-size:12px}
/* --- ② 景色: 木の額縁 --- */
.msx.pol .v-scene{border:5px solid;border-color:#b98149 #8a5a30 #5c391c #a56f3d;border-radius:10px;box-shadow:0 0 0 2px var(--ink),0 4px 0 1px #0006,inset 0 0 0 2px var(--ink)}
.msx.pol .v-chip{background:#10251fe6;border:1px solid var(--gd);border-radius:6px;font-size:11px}
.msx.pol .v-chip.hot{background:#c8451f;border-color:#ffd96a;box-shadow:inset 0 1px 0 #ffffff66,0 2px 0 #4a1406}
.msx.pol .v-nm{background:var(--cr);color:#3b2415;border:2px solid #6b4324;border-radius:6px;box-shadow:0 2px 0 #2b1708}
.msx.pol .v-cm{background:#f7e8c6f2;border:1px solid #6b4324;border-left:4px solid #8aa36a;border-radius:7px;box-shadow:0 2px 0 #2b1708;color:#3b2415}
.msx.pol .v-cm .tx b{color:#3b2415}.msx.pol .v-cm .tx small{color:#2b6b34}.msx.pol .v-cm .afl{color:#6b4f33}.msx.pol .v-cm .afl i{background:#cbb68c;box-shadow:inset 0 1px 0 #0004}.msx.pol .v-cm .afl i b{background:#e06a8c}
.msx.pol .v-cm.tag{background:linear-gradient(180deg,#ffe79a,#f7c14a);border-color:#7a3a08;border-left-color:#d8421f;box-shadow:inset 0 2px 0 #fff9,0 2px 0 #4a2204}.msx.pol .v-cm.tag .tx small{color:#a02a10}.msx.pol .v-cm.tag .afl i b{background:#d8421f}
.msx.pol .v-cm .v-pf img{border-color:#6b4324;background:#2a5a45}
.msx.pol .v-fx,.msx.pol .v-fx:not(.plain){border:0;border-radius:7px;background:#10251ff2;box-shadow:0 0 0 1px var(--gd),0 3px 0 #0008}
.msx.pol .v-fx:not(.plain){background:linear-gradient(180deg,#c8451f 0 50%,#a5320f 50%);box-shadow:inset 0 2px 0 #ffffff59,0 0 0 2px var(--num),0 4px 0 1px #3b1003}
.msx.pol .v-fx .t .big{color:#fff;font-size:17px;text-shadow:0 2px 0 #4a1406}.msx.pol .v-fx .t .mx{font-size:20px;color:var(--num);-webkit-text-stroke:3px var(--ink);paint-order:stroke fill;text-shadow:none}
.msx.pol .v-fx .t .msx-mk{width:20px;height:20px;vertical-align:-4px}
.msx.pol .v-lvx b{color:#fff}.msx.pol .v-lvx i{height:8px;border:1px solid var(--ink)}.msx.pol .v-lvx i u{background:#8fe05a;box-shadow:inset 0 2px 0 #fff8}
/* --- ③ 能力: 1枚の板を縦線で6つに割る。上がる所は金の旗 --- */
.msx.pol .v-st{gap:0;background:#1b4034;border-radius:8px;box-shadow:inset 0 1px 0 #ffffff26,0 0 0 2px var(--ink),0 3px 0 1px #0006;overflow:visible}
.msx.pol .v-st .v-sthd{margin:0;padding:0 4px 0 8px;background:#10251f;border-radius:8px 8px 0 0;border-bottom:1px solid #e3c27a59;min-height:28px}
.msx.pol .v-st>div{background:none;border:0;border-left:1px solid #0b1814;border-radius:0;box-shadow:inset 1px 0 0 #ffffff14;padding:4px 1px 5px}
.msx.pol .v-st>div:first-of-type{border-left:0}
.msx.pol .v-st small{font-size:11px}
.msx.pol .v-st b{font-size:17px;font-variant-numeric:tabular-nums;text-shadow:0 2px 0 var(--ink)}
.msx.pol .v-st>div.up{background:linear-gradient(180deg,#8a5a12,#5b3807);border-color:#0b1814;box-shadow:inset 0 3px 0 var(--num)}
.msx.pol .v-st>div.up em{font-size:15px;color:#d6f58a;-webkit-text-stroke:3px var(--ink);paint-order:stroke fill;text-shadow:none}
.msx.pol .v-st>div.up.main em{font-size:20px;color:var(--num)}
.msx.pol .v-sttg{background:var(--cr);color:#3b2415;border:0;border-radius:6px;box-shadow:inset 0 1px 0 #fff,0 2px 0 #6b4324}
.msx.pol .v-st .br u{border-radius:2px;background:#0b1814;box-shadow:inset 0 1px 0 #000}
/* --- ④ 行動: 木の立て札。主役=橙の厚い板 / ふつう=生成りの札 / 使えない=へこんだ暗い板 --- */
.msx.pol .v-act{gap:7px;margin-top:8px}
.msx.pol .v-act+.v-act{margin-top:9px}
.msx.pol .v-p{overflow:hidden;background:linear-gradient(180deg,#fff6de 0,#f3dfb4 62%,#e2c68f 100%);color:#3b2415;border:2px solid #6b4324;border-radius:9px;box-shadow:inset 0 2px 0 #ffffffd9,inset 0 -2px 0 #b98f5480,0 4px 0 #3a2110;font-size:14px;transition:transform .06s,box-shadow .06s}
.msx.pol .v-p small{color:#7a5a34;font-size:11px}.msx.pol .v-p .e .msx-mk{width:26px;height:26px;margin:0}
.msx.pol .v-p small.pt{color:#a5320f}
.msx.pol .v-p.main:not(.worn){background:linear-gradient(180deg,#ffb45e 0,#fb8a35 48%,#e8631b 49%,#d9520f 100%);color:#fff;border:2px solid #fff0cf;border-radius:11px;box-shadow:0 0 0 2px #5b1f05,0 6px 0 2px #5b1f05,inset 0 3px 0 #ffffff80;font-size:20px;text-shadow:0 2px 0 #7a2c0a}
.msx.pol .v-p.main .mt .msx-mk{width:30px;height:30px;vertical-align:-8px;margin-right:4px}
.msx.pol .v-p.main small{color:#fff6de;font-size:12px;text-shadow:0 1px 0 #7a2c0a}
.msx.pol .v-p.main.worn{background:linear-gradient(180deg,#c9b48c,#a88f64);color:#3b2415;border-color:#6b4324;text-shadow:none}.msx.pol .v-p.main.worn small{color:#8f1420}
.msx.pol .v-p.rest-hot{background:linear-gradient(180deg,#c9f1ff,#7fcbe8);border-color:#14506b;box-shadow:inset 0 2px 0 #fff,0 0 0 2px var(--num),0 4px 0 2px #0f3345}.msx.pol .v-p.rest-hot small{color:#0f3345}
.msx.pol .v-p.hosp{background:linear-gradient(180deg,#ffe3dc,#f3a898);border-color:#7a2418;box-shadow:inset 0 2px 0 #fff,0 4px 0 #4a120a}
.msx.pol .v-p.off.off{background:#16302a;color:#8fa59a;border-color:#0b1814;box-shadow:inset 0 3px 5px #0009,0 1px 0 #ffffff1f}.msx.pol .v-p.off.off small{color:#8fa59a}.msx.pol .v-p.off .e{filter:grayscale(1) brightness(.75);opacity:.75}
.msx.pol .v-p::after,.msx.pol .v-tr .o::after,.msx.pol .msx-go-plate::after{content:'';position:absolute;top:0;bottom:0;left:-60%;width:40%;background:linear-gradient(100deg,#fff0,#ffffffb3,#fff0);transform:skewX(-18deg);pointer-events:none;opacity:0}
.msx.pol .v-p:enabled:active{transform:translateY(4px);box-shadow:inset 0 3px 4px #6b432466,0 0 0 #3a2110}
.msx.pol .v-p.main:not(.worn):enabled:active{box-shadow:0 0 0 2px #5b1f05,0 2px 0 2px #5b1f05,inset 0 3px 5px #7a2c0a99}
.msx.pol .v-p:enabled:active::after,.msx.pol .msx-go-plate:enabled:active::after{opacity:1;animation:msxPolSweep .38s ease-out}
.msx.pol .v-ft .msx-go-plate.mhg-plate{overflow:hidden;font-size:20px;color:#fff;text-shadow:0 2px 0 #7a2c0a;background:linear-gradient(180deg,#ffb45e 0,#fb8a35 48%,#e8631b 49%,#d9520f 100%);border-color:#fff0cf;box-shadow:0 0 0 2px #5b1f05,0 5px 0 2px #5b1f05,inset 0 3px 0 #ffffff80}
.msx.pol .v-ft .msx-go-plate.mhg-plate:enabled:active{transform:translateY(4px);box-shadow:0 0 0 2px #5b1f05,0 1px 0 2px #5b1f05,inset 0 3px 5px #7a2c0a99}
.msx.pol .v-under{margin-top:8px}
.msx.pol .v-party.row{background:#1b4034;border:0;border-radius:8px;box-shadow:inset 0 1px 0 #ffffff26,0 0 0 2px var(--ink)}.msx.pol .v-party.row>small{color:#dfe7d8}
.msx.pol .v-bagb{background:linear-gradient(180deg,#fff6de,#e2c68f);color:#3b2415;border:2px solid #6b4324;border-radius:9px;box-shadow:inset 0 2px 0 #fff,0 3px 0 #3a2110}.msx.pol .v-bagb .msx-mk{width:22px;height:22px;margin:0}
.msx.pol .v-bagb:active{transform:translateY(3px);box-shadow:inset 0 2px 3px #6b432466}
.msx.pol .v-ft{background:var(--dk);border-top:2px solid var(--gd)}
.msx.pol .v-ft>button:not(.go):not(.mhg-plate){background:#1b4034;border:1px solid #6d8f7c;border-radius:8px;box-shadow:inset 0 1px 0 #ffffff33,0 3px 0 #06100d;color:#f4ecd6;font-size:13px}
.msx.pol .v-ft>button:not(.go):not(.mhg-plate):active{transform:translateY(3px);box-shadow:inset 0 2px 3px #0008}
.msx.pol .v-sayrow .bub{background:#fffaf0;border:2px solid #6b4324;box-shadow:0 2px 0 #2b1708}
.msx.pol .v-tr .nm{font-size:12px;text-shadow:0 1px 0 var(--ink)}.msx.pol .v-tr .tn.one{color:#ffe7a8;font-size:11px}
.msx.pol .v-tr .o{transition:transform .06s}.msx.pol .v-tr:active .o{transform:translateY(4px) scale(1)}
.msx-stsh-mind{display:flex;justify-content:center;gap:14px;margin:8px 0;font-size:13px;font-weight:900}.msx-stsh-mind b{font-size:16px;margin-left:3px}.msx-stsh-mind .msx-mk{width:18px;height:18px;vertical-align:-4px}
/* --- 背景(いまの絵のまま): 斜めの光・手前の草花のぼけ --- */
.msx.pol .v-scene:has(>.bg[src*="home-"]):not(.dk) .sh{background:linear-gradient(112deg,var(--ry,#fff3c900) 0 8%,#0000 9% 17%,var(--ry,#fff3c900) 18% 30%,#0000 31% 38%,var(--ry,#fff3c900) 39% 44%,#0000 45%) 0 0/100% 82% no-repeat,radial-gradient(60% 34% at var(--lx,50%) 74%,#fff3c926 0,#fff3c900 100%),linear-gradient(180deg,#0d0a2438 0,#0d0a2400 22%,#0a071d00 76%,#0a071d8c 100%)}
.msx.pol .v-scene:has(>.bg[src*="-day."]){--ry:#fffbdc21}.msx.pol .v-scene:has(>.bg[src*="-evening."]){--ry:#ffd08a24}.msx.pol .v-scene:has(>.bg[src*="-night."]){--ry:#b9ccff12}
.msx.pol .v-scene.home:not(:has(.v-bagw))::after{content:'';position:absolute;left:-4%;right:-4%;bottom:-5%;height:26%;pointer-events:none;background:var(--fg) 0 100%/auto 100% no-repeat,var(--fg2) 100% 100%/auto 100% no-repeat}
@keyframes msxPolSweep{to{left:120%}}
@keyframes msxPolUse{from{filter:brightness(.85)}to{filter:brightness(1.25)}}
@media (prefers-reduced-motion:reduce){.msx.pol .v-ga .tr u{animation:none}.msx.pol .v-p::after,.msx.pol .msx-go-plate::after{display:none}}
.msx.pol .v-b3 span{align-items:center}.msx.pol .v-b3 .msx-mk,.msx.pol .v-ga .msx-mk{vertical-align:middle;position:relative;top:-1px}
.msx.pol .v-ga>span{display:inline-flex;align-items:center;gap:2px}
/* --- 小さい縦・横: 忠誠・人気・方針を消さずに1行で --- */
.msx.pol.s320 .v-b3{display:flex;margin-top:2px;gap:10px;font-size:11px}.msx.pol.s320 .v-b3 .v-lw,.msx.pol.s320 .v-b3 small{display:none}
.msx.pol.s320 .v-hd{height:40px;min-height:0;padding-top:0;padding-bottom:0}.msx.pol.s320 .v-hd .bk{min-height:40px}
.msx.pol.s320 .v-turn .n b{font-size:26px}.msx.pol.s320 .v-pow{min-height:36px}.msx.pol.s320 .v-pow b{font-size:18px}.msx.pol.s320 .v-turn{gap:6px}.msx.pol.s320 .v-turn .ph{padding-right:6px;font-size:12px}.msx.pol.s320 .v-band{padding-bottom:3px;padding-top:0}
.msx.pol.s320 .v-ga .tr{height:12px}.msx.pol.s320 .v-ga b{font-size:14px}
.msx.pol.s320 .v-sayrow{margin-top:4px}.msx.pol.s320 .v-sayrow .bub{padding:2px 7px}
.msx.pol.s320 .v-scene{border-width:4px;margin-top:4px}
.msx.pol.s320 .v-under{margin-top:5px}.msx.pol.s320 .v-party-btn,.msx.pol.s320 .v-bagb{min-height:44px;height:44px}
.msx.pol.s320 .v-st{margin-top:5px}.msx.pol.s320 .v-st>div{padding:2px 1px 3px}
.msx.pol.s320 .v-act{margin-top:6px;gap:5px}.msx.pol.s320 .v-act+.v-act{margin-top:7px}
.msx.pol.s320 .v-p:not(.main){display:grid;grid-template-columns:auto auto;justify-content:center;align-content:center;align-items:center;column-gap:3px;font-size:12px;min-height:44px;padding:2px 0}
.msx.pol.s320 .v-p:not(.main) small{grid-column:1/-1;font-size:10px;letter-spacing:-.06em;margin:0}.msx.pol.s320 .v-p .e{line-height:1}.msx.pol.s320 .v-p .e .msx-mk{width:18px;height:18px}
.msx.pol.s320 .v-p.main{padding:3px 2px}.msx.pol.s320 .v-p.main:not(.worn){font-size:16px}.msx.pol.s320 .v-p.main small{font-size:10px;letter-spacing:-.04em;margin:0}.msx.pol.s320 .v-p.main .mt .msx-mk{width:20px;height:20px;vertical-align:-5px}
.msx.pol.s320 .v-ft{padding-top:1px;padding-bottom:1px}
.msx.pol.s320 .v-st small{font-size:10px}.msx.pol.s320 .v-st .msx-mk{width:12px;height:12px;margin:0;vertical-align:-2px}.msx.pol.s320 .v-st b{font-size:15px}
.msx.pol.s320 .v-body:has(.v-scene.home) .v-scene.home .v-chips{flex-direction:column}
.msx.pol.land .v-band{margin:-42px 0 0;padding:0 10px 5px;border-radius:0 0 8px 8px;position:relative;z-index:2}
.msx.pol.land .v-band .v-b3{display:flex;margin-top:2px;gap:14px}.msx.pol.land .v-band .v-b3 .v-lw{margin-left:auto}
.msx.pol.land .v-under{margin-top:7px}.msx.pol.land .v-party-btn,.msx.pol.land .v-bagb{height:44px;min-height:44px}
.msx.pol.land .v-act{margin-top:7px}.msx.pol.land .v-act+.v-act{margin-top:7px}.msx.pol.land .v-p{font-size:13px;padding:2px}.msx.pol.land .v-p.main:not(.worn){font-size:17px}.msx.pol.land .v-p.main .mt .msx-mk{width:24px;height:24px;vertical-align:-6px}
.msx.pol.land .v-tr .nm{margin-top:7px}
.msx.pol.land .v-body{overflow:visible}
.msx.pol .v-tr .o .tgm{width:20px;height:20px;background:#5b1f05;border:1px solid var(--num);display:grid;place-items:center}.msx.pol .v-tr .o .tgm .msx-mk{width:14px;height:14px;margin:0;filter:none}
.msx.pol .v-st .msx-mk{width:13px;height:13px;margin-right:1px}.msx.pol .v-st small{letter-spacing:-.04em}
.msx.pol.s320 .v-hd .bk.pause{min-height:36px;height:36px}
.msx.pol.s320 .v-trs{padding-top:14px;margin-top:5px}.msx.pol.s320 .v-tr .tn.one{font-size:10px;letter-spacing:-.05em}
.msx.pol.s320 .v-fx{padding:1px 8px}.msx.pol.s320 .v-fx .t .big{font-size:14px}.msx.pol.s320 .v-fx .t .mx{font-size:16px}.msx.pol.s320 .v-trov>.v-fx{margin-top:2px}
.msx.pol.s320 .v-trov{inset:3px}.msx.pol.s320 .v-trov .v-cmi{gap:3px!important}.msx.pol.s320 .v-trov .v-cmi .v-cm{padding:1px 2px!important;min-height:0!important;border-top-width:2px;box-shadow:0 1px 0 #2b1708}
.msx.pol.s320 .v-trov .v-cmi .v-cm .v-pf,.msx.pol.s320 .v-trov .v-cmi .v-cm .v-pf img{width:26px!important}.msx.pol.s320 .v-trov .v-cmi .v-cm .v-pf img{height:26px!important}
.msx.pol.s320 .v-trov .v-cm .msx-mk{display:none}.msx.pol.s320 .v-body:has([data-msx-train-mult]) .v-sthd{min-height:22px}
.msx.pol{--fg:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 220 130' width='220' height='130'%3E%3Cfilter id='b' x='-20%25' y='-20%25' width='140%25' height='140%25'%3E%3CfeGaussianBlur stdDeviation='3.2'/%3E%3C/filter%3E%3Cg filter='url(%23b)' opacity='.92'%3E%3Cpath d='M0 0Q-9-44 0-79Q9-44 0 0Z' transform='translate(17 128) rotate(-4)' fill='%2317402a'/%3E%3Cpath d='M0 0Q-9-24 0-43Q9-24 0 0Z' transform='translate(86 128) rotate(-14)' fill='%2317402a'/%3E%3Cpath d='M0 0Q-9-31 0-57Q9-31 0 0Z' transform='translate(19 128) rotate(27)' fill='%2317402a'/%3E%3Cpath d='M0 0Q-9-39 0-70Q9-39 0 0Z' transform='translate(67 128) rotate(3)' fill='%232a6636'/%3E%3Cpath d='M0 0Q-9-28 0-51Q9-28 0 0Z' transform='translate(16 128) rotate(23)' fill='%2317402a'/%3E%3Cpath d='M0 0Q-9-37 0-66Q9-37 0 0Z' transform='translate(114 128) rotate(-7)' fill='%231c4a2a'/%3E%3Cpath d='M0 0Q-9-23 0-42Q9-23 0 0Z' transform='translate(25 128) rotate(21)' fill='%2317402a'/%3E%3Cpath d='M0 0Q-9-48 0-87Q9-48 0 0Z' transform='translate(79 128) rotate(4)' fill='%2317402a'/%3E%3Cpath d='M0 0Q-9-51 0-92Q9-51 0 0Z' transform='translate(39 128) rotate(2)' fill='%232a6636'/%3E%3Cpath d='M0 0Q-9-23 0-43Q9-23 0 0Z' transform='translate(153 128) rotate(1)' fill='%232a6636'/%3E%3Cpath d='M0 0Q-9-48 0-88Q9-48 0 0Z' transform='translate(19 128) rotate(16)' fill='%233c7f3f'/%3E%3Cpath d='M0 0Q-9-51 0-93Q9-51 0 0Z' transform='translate(44 128) rotate(9)' fill='%2317402a'/%3E%3Cpath d='M0 0Q-9-48 0-87Q9-48 0 0Z' transform='translate(76 128) rotate(19)' fill='%231c4a2a'/%3E%3Cpath d='M0 0Q-9-38 0-68Q9-38 0 0Z' transform='translate(146 128) rotate(27)' fill='%232a6636'/%3E%3Cpath d='M0 0Q-9-30 0-54Q9-30 0 0Z' transform='translate(103 128) rotate(15)' fill='%231c4a2a'/%3E%3Ccircle cx='79' cy='62' r='9' fill='%23ffd45c'/%3E%3Ccircle cx='14' cy='74' r='13' fill='%23ffd45c'/%3E%3Ccircle cx='10' cy='89' r='12' fill='%23fff0d8'/%3E%3Ccircle cx='2' cy='72' r='12' fill='%23fff0d8'/%3E%3Ccircle cx='5' cy='80' r='9' fill='%23ff9cc4'/%3E%3C/g%3E%3C/svg%3E");--fg2:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 220 130' width='220' height='130'%3E%3Cfilter id='b' x='-20%25' y='-20%25' width='140%25' height='140%25'%3E%3CfeGaussianBlur stdDeviation='3.2'/%3E%3C/filter%3E%3Cg filter='url(%23b)' opacity='.92'%3E%3Cpath d='M0 0Q-9-61 0-110Q9-61 0 0Z' transform='translate(205 128) rotate(17)' fill='%231c4a2a'/%3E%3Cpath d='M0 0Q-9-32 0-59Q9-32 0 0Z' transform='translate(217 128) rotate(-25)' fill='%232a6636'/%3E%3Cpath d='M0 0Q-9-23 0-42Q9-23 0 0Z' transform='translate(180 128) rotate(-4)' fill='%2317402a'/%3E%3Cpath d='M0 0Q-9-28 0-51Q9-28 0 0Z' transform='translate(163 128) rotate(-24)' fill='%231c4a2a'/%3E%3Cpath d='M0 0Q-9-47 0-85Q9-47 0 0Z' transform='translate(164 128) rotate(-17)' fill='%2317402a'/%3E%3Cpath d='M0 0Q-9-52 0-95Q9-52 0 0Z' transform='translate(167 128) rotate(-18)' fill='%233c7f3f'/%3E%3Cpath d='M0 0Q-9-56 0-103Q9-56 0 0Z' transform='translate(216 128) rotate(5)' fill='%2317402a'/%3E%3Cpath d='M0 0Q-9-24 0-44Q9-24 0 0Z' transform='translate(216 128) rotate(13)' fill='%231c4a2a'/%3E%3Cpath d='M0 0Q-9-43 0-78Q9-43 0 0Z' transform='translate(162 128) rotate(-27)' fill='%232a6636'/%3E%3Cpath d='M0 0Q-9-37 0-67Q9-37 0 0Z' transform='translate(139 128) rotate(13)' fill='%232a6636'/%3E%3Cpath d='M0 0Q-9-58 0-105Q9-58 0 0Z' transform='translate(213 128) rotate(1)' fill='%2317402a'/%3E%3Cpath d='M0 0Q-9-36 0-65Q9-36 0 0Z' transform='translate(197 128) rotate(-22)' fill='%232a6636'/%3E%3Cpath d='M0 0Q-9-47 0-85Q9-47 0 0Z' transform='translate(212 128) rotate(-3)' fill='%233c7f3f'/%3E%3Cpath d='M0 0Q-9-44 0-81Q9-44 0 0Z' transform='translate(116 128) rotate(-30)' fill='%232a6636'/%3E%3Cpath d='M0 0Q-9-36 0-65Q9-36 0 0Z' transform='translate(194 128) rotate(8)' fill='%231c4a2a'/%3E%3Ccircle cx='131' cy='91' r='10' fill='%23ffd45c'/%3E%3Ccircle cx='182' cy='94' r='9' fill='%23fff0d8'/%3E%3Ccircle cx='191' cy='71' r='9' fill='%23fff0d8'/%3E%3Ccircle cx='142' cy='71' r='9' fill='%23ffd45c'/%3E%3Ccircle cx='202' cy='83' r='8' fill='%23ff9cc4'/%3E%3C/g%3E%3C/svg%3E")}
.msx.pol.land .v-pow{padding-top:3px}
.msx.pol .v-chip.ylw{background:var(--num);color:#3b1503;border-color:#6b4324}.msx.pol .v-chip.bad{background:#7f1d1d;border-color:#fca5a5}
.msx.pol .v-b3>span:not(.v-lw)>small{display:none}.msx.pol .v-b3{gap:9px;flex-wrap:nowrap}.msx.pol .v-b3 .v-lw,.msx.pol .v-b3 .v-lw small{font-size:10.5px}
/* メイン画面のモンスターの大きさは、いまの本番と同じ高さ(縦390で約120px)になるように合わせる */
.msx.pol:not(.s320):not(.land) .v-scene.home .mon{height:49%}
.msx.pol .v-scene.home .v-chips{left:7px;right:auto;align-items:flex-start}
.msx.pol .v-b3{flex-wrap:wrap;row-gap:0}
.msx.pol .v-ft.msx-flow-ask>button.pr,.msx.pol .v-ft.msx-flow-ask>button.sc{background:linear-gradient(180deg,#fff6de,#e2c68f);color:#3b2415;border:2px solid #6b4324;box-shadow:inset 0 2px 0 #fff,0 4px 0 #3a2110;font-size:15px}
.msx.pol .v-ft.msx-flow-ask>button small{color:#a5320f}.msx.pol .v-ft.msx-flow-ask>button.sc small{color:#1f5f8a}.msx.pol .msx-flow-ask p{color:#fff6de}
`;
