const MSX_CREW_SPOT = Object.freeze([{
  left: '11%',
  bottom: '14%'
}, {
  left: '89%',
  bottom: '14%'
}, {
  left: '11%',
  bottom: '36%'
}, {
  left: '89%',
  bottom: '36%'
}, {
  left: '11%',
  bottom: '58%'
}, {
  left: '89%',
  bottom: '58%'
}]);
const MSX_CREW_SPOT_AID = Object.freeze([{
  left: '11%',
  bottom: '14%'
}, {
  left: '86%',
  bottom: '60%'
}, {
  left: '11%',
  bottom: '36%'
}, {
  left: '64%',
  bottom: '70%'
}, {
  left: '11%',
  bottom: '58%'
}, {
  left: '36%',
  bottom: '72%'
}]);
const MSX_CREW_SPOT_TAG = Object.freeze([{
  left: '25%',
  bottom: '12%'
}, {
  left: '75%',
  bottom: '12%'
}, {
  left: '13%',
  bottom: '34%'
}, {
  left: '87%',
  bottom: '34%'
}]);
const MSX_CREW_SPOT_TAG_AID = Object.freeze([{
  left: '20%',
  bottom: '10%'
}, {
  left: '10%',
  bottom: '33%'
}, {
  left: '84%',
  bottom: '58%'
}, {
  left: '14%',
  bottom: '56%'
}]);
const MSX_CREW_CSS = `
.msx .msx-act .crew .cm.duo{height:31%;animation:msxCrewIn .3s cubic-bezier(.2,1.4,.4,1) both}
.msx .msx-act .crew .cm.duo img{animation:msxCrewJump .7s cubic-bezier(.3,0,.4,1) .35s 2 both}
.msx .msx-act.tagx .me .mon{animation:msxCrewJumpMe .7s cubic-bezier(.3,0,.4,1) .35s 2 both}
.msx .msx-act .tagglow{position:absolute;inset:0;z-index:0;pointer-events:none;background:radial-gradient(circle at 50% 60%,#fde04755,#f59e0b22 45%,transparent 70%);animation:msxTagGlow .9s ease-in-out .1s 2 alternate both}
.msx .msx-act .tagstar{position:absolute;z-index:5;pointer-events:none;font-style:normal;font-size:20px;left:calc(8% + var(--i) * 12%);top:calc(30% + (var(--i) * 37 % 40) * 1%);animation:msxTagStar .9s ease-out both;animation-delay:calc(.5s + var(--i) * .06s);filter:drop-shadow(0 0 6px #fde047)}
.msx .msx-act .tagcut{position:absolute;left:-4%;right:-4%;top:8%;z-index:7;pointer-events:none;height:106px;transform:rotate(-4deg);background:repeating-linear-gradient(115deg,#ffffff00 0 16px,#ffffff17 16px 30px),linear-gradient(90deg,#78350fee,#f59e0bf2 30%,#fde047f5 50%,#f59e0bf2 70%,#78350fee);border-top:3px solid #fff7c2;border-bottom:3px solid #fff7c2;box-shadow:0 0 34px #fde047cc,0 6px 18px #0008;display:flex;align-items:center;justify-content:center;gap:3px;padding:0 6%;animation:msxTagCut 1.5s cubic-bezier(.2,.9,.3,1) .05s both}
.msx .msx-act .tagcut .fc{width:min(56px,14vw);height:min(56px,14vw);flex:none;border-radius:50%;background:#fff;border:3px solid #fff7c2;box-shadow:0 0 0 2px #b45309,0 3px 0 #0006;overflow:hidden;display:flex;align-items:center;justify-content:center}
.msx .msx-act .tagcut .fc img{width:100%;height:100%;object-fit:cover}
.msx .msx-act .tagcut .x{font-size:17px;font-weight:900;color:#7c2d12}
.msx .msx-act .tagcut b{margin-left:4px;font-size:min(37px,9.3vw);font-weight:900;font-style:italic;color:#fff;-webkit-text-stroke:2px #7c2d12;paint-order:stroke fill;text-shadow:0 3px 0 #7c2d12;white-space:nowrap;animation:msxTagCutPunch .5s cubic-bezier(.2,1.6,.4,1) .3s both}
.msx .msx-act .tagcut b small{display:block;font-size:12.5px;-webkit-text-stroke:0;text-shadow:none;color:#7c2d12;font-style:normal}
@keyframes msxCrewJump{0%,100%{transform:translateY(0)}40%{transform:translateY(-34%) scale(1.05)}70%{transform:translateY(0) scaleY(.92)}}
@keyframes msxCrewJumpMe{0%,100%{translate:0 0}40%{translate:0 -18%}70%{translate:0 0}}
@keyframes msxTagGlow{from{opacity:.2}to{opacity:1}}
@keyframes msxTagStar{0%{opacity:0;transform:scale(.3) rotate(0)}40%{opacity:1;transform:scale(1.2) rotate(90deg)}100%{opacity:0;transform:scale(.6) translateY(-30px) rotate(180deg)}}
@keyframes msxTagCut{0%{opacity:0;transform:rotate(-4deg) translateX(-110%)}14%{opacity:1;transform:rotate(-4deg) translateX(0)}84%{opacity:1;transform:rotate(-4deg) translateX(0) scale(1)}100%{opacity:0;transform:rotate(-4deg) translateX(30%) scale(.96)}}
@keyframes msxTagCutPunch{0%{transform:scale(2.1);opacity:0}55%{transform:scale(.94);opacity:1}100%{transform:scale(1);opacity:1}}
.msx .v-bchips{position:absolute;right:7px;bottom:8px;display:flex;flex-direction:column;align-items:flex-end;gap:3px;max-width:calc(100% - 14px);z-index:3}
.msx .v-bchip{display:flex;align-items:center;gap:4px;max-width:100%;background:#0f0d24d0;border:1px solid #ffffff33;border-radius:99px;padding:1px 8px 1px 2px;font-size:10.5px;font-weight:900;white-space:nowrap}
.msx .v-bchip img{width:20px;height:20px;flex:none;border-radius:50%;object-fit:cover;background:#ffffff22;border:1.5px solid #ffffff66}
.msx .v-bchip .bc-nm{overflow:hidden;text-overflow:ellipsis;min-width:0;max-width:9em}
.msx .v-bchip .bc-up{flex:none}
.msx .v-bchip.tag{border-color:#fbbf24;background:linear-gradient(90deg,#78350fd8,#0f0d24d0 70%);box-shadow:0 0 6px #f59e0b88}
.msx .v-bchip.tag img{border-color:#fde047;box-shadow:0 0 5px #fde047}
.msx .v-bchip .bc-tg{flex:none;font-size:11px}
.msx .msx-act .crew{position:absolute;inset:0;z-index:4;pointer-events:none}
.msx .msx-act .crew .cm{position:absolute;transform:translateX(-50%);height:18%;aspect-ratio:1/1;display:flex;align-items:flex-end;justify-content:center;animation:msxCrewIn .35s cubic-bezier(.2,1.4,.4,1) both;animation-delay:calc(.08s + var(--i) * .07s)}
.msx .msx-act .crew .cm img{max-height:100%;max-width:100%;object-fit:contain;filter:drop-shadow(0 3px 0 #0007);animation:msxCrewHop .5s ease-in-out infinite alternate;animation-delay:calc(var(--i) * .11s)}
.msx .msx-act .crew .cm.tag{height:21%}
.msx .msx-act .crew .cm.tag img{filter:drop-shadow(0 0 6px #fde047) drop-shadow(0 0 14px #f59e0b) drop-shadow(0 3px 0 #0007)}
.msx .msx-act .crew .cm .tg{position:absolute;top:-16px;left:50%;transform:translateX(-50%);white-space:nowrap;font-size:11px;font-weight:900;color:#7c2d12;background:linear-gradient(#fef08a,#f59e0b);border:1.5px solid #fff;border-radius:99px;padding:0 6px;box-shadow:0 2px 0 #0006}
.msx .msx-act .crew .cm .ch{position:absolute;top:-6px;right:-8px;font-size:16px;animation:msxCrewCheer .6s ease-in-out infinite alternate}
.msx .msx-act .crew .aid{position:absolute;right:-8%;bottom:10%;height:44%;width:38%;display:flex;align-items:flex-end;justify-content:flex-end;animation:msxCrewSide .4s cubic-bezier(.2,1.3,.4,1) .15s both}
.msx .msx-act .crew .aid img{height:100%;max-width:100%;object-fit:contain;object-position:right bottom;filter:drop-shadow(0 4px 0 #0006)}
.msx .msx-act .crew .aid.tag img{filter:drop-shadow(0 0 8px #fde047) drop-shadow(0 4px 0 #0006)}
.msx .msx-act .crew .aid .say{position:absolute;right:46%;top:-4%;white-space:nowrap;font-size:13px;font-weight:900;color:#be185d;background:#fff;border:2px solid #f9a8d4;border-radius:12px;padding:2px 8px;box-shadow:0 2px 0 #0005;animation:msxCrewPop .3s cubic-bezier(.2,1.4,.4,1) .45s both}
.msx .msx-act .crew .aid.tag .say{color:#7c2d12;background:linear-gradient(#fef9c3,#fde68a);border-color:#f59e0b}
@keyframes msxCrewIn{from{opacity:0;transform:translateX(-50%) translateY(14px) scale(.6)}to{opacity:1;transform:translateX(-50%)}}
@keyframes msxCrewHop{from{transform:translateY(0)}to{transform:translateY(-12%)}}
@keyframes msxCrewCheer{from{transform:rotate(-14deg) scale(.9)}to{transform:rotate(14deg) scale(1.1)}}
@keyframes msxCrewSide{from{opacity:0;transform:translateX(30%)}to{opacity:1;transform:none}}
@keyframes msxCrewPop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}
`;
let msxCrewCssDone = false;
const msxCrewEnsureCss = () => {
  if (msxCrewCssDone || typeof document === 'undefined') return;
  msxCrewCssDone = true;
  const el = document.createElement('style');
  el.setAttribute('data-msx-crew-css', '1');
  el.textContent = MSX_CREW_CSS;
  document.head.appendChild(el);
};
function MsxActCrew({
  run,
  o
}) {
  msxCrewEnsureCss();
  const s = run && run.s;
  const card = o && o.card;
  if (!s || !card) return null;
  const tags = Array.isArray(card.tags) ? card.tags : [];
  const team = Array.isArray(s.team) ? s.team : [];
  const ms = (Array.isArray(card.members) ? card.members : []).filter(i => Number.isInteger(i) && team[i] && team[i].species).slice(0, MSX_CREW_SPOT.length);
  ms.sort((a, b) => Number(tags.includes(b)) - Number(tags.includes(a)));
  const aid = Boolean(card.aid || tags.includes('aid')) && s.aid;
  const aidImg = aid && typeof msxBody === 'function' ? msxBody(s.aid, 'happy') : '';
  const SPOT = aidImg ? MSX_CREW_SPOT_AID : MSX_CREW_SPOT;
  const tagMs = ms.filter(i => tags.includes(i)).slice(0, MSX_CREW_SPOT_TAG.length);
  const restMs = ms.filter(i => !tagMs.includes(i));
  const tagged = tagMs.length > 0 || tags.includes('aid');
  if (typeof msxUseTimedSe === 'function') msxUseTimedSe(tagged ? [['actTag', 60], ['actTag', 330], ['actTagSpark', 620]] : [], []);
  const thumb = sp => typeof msxMonThumb === 'function' ? msxMonThumb(sp) : typeof msxMonImg === 'function' ? msxMonImg(sp) : '';
  const monImg = m => {
    const img = typeof msxMonImg === 'function' ? msxMonImg(m.species) : '';
    if (!img) return null;
    return Array.isArray(m.colors) && m.colors.some(Boolean) && typeof DyedMonsterImage === 'function' ? React.createElement(DyedMonsterImage, {
      baseId: m.species,
      src: img,
      masuColors: m.colors,
      alt: "",
      draggable: false
    }) : React.createElement("img", {
      src: img,
      alt: ""
    });
  };
  const faceImg = (sp, colors) => typeof MsxMonFace === 'function' ? React.createElement(MsxMonFace, {
    species: sp,
    colors: colors
  }) : Array.isArray(colors) && colors.some(Boolean) && typeof DyedMonsterImage === 'function' ? React.createElement(DyedMonsterImage, {
    baseId: sp,
    src: typeof msxMonImg === 'function' ? msxMonImg(sp) : '',
    masuColors: colors,
    alt: "",
    draggable: false
  }) : React.createElement("img", {
    src: thumb(sp),
    alt: ""
  });
  if (!ms.length && !aidImg) return null;
  const meSp = run && run.s ? run.s.species : '';
  return React.createElement("div", {
    className: "crew",
    "aria-hidden": "true",
    "data-msx-crew": ms.length,
    "data-msx-crew-tag": tagMs.length,
    "data-msx-crew-aid": aidImg ? 1 : 0,
    "data-msx-tagscene": tagged ? 1 : 0
  }, tagged ? React.createElement("span", {
    className: "tagglow"
  }) : null, tagged ? Array.from({
    length: 8
  }, (_, i) => React.createElement("i", {
    key: `st${i}`,
    className: "tagstar",
    style: {
      '--i': i
    }
  }, "✨")) : null, tagMs.map((i, n) => {
    const img = monImg(team[i]);
    return img ? React.createElement("div", {
      key: `t${i}`,
      className: "cm tag duo",
      style: {
        ...(aidImg ? MSX_CREW_SPOT_TAG_AID : MSX_CREW_SPOT_TAG)[n],
        '--i': n
      }
    }, img, React.createElement("b", {
      className: "tg"
    }, "🤝 タッグ")) : null;
  }), restMs.map((i, n) => {
    const img = monImg(team[i]);
    return img ? React.createElement("div", {
      key: i,
      className: "cm",
      style: {
        ...SPOT[Math.min(SPOT.length - 1, n + (aidImg ? tagMs.length : 0))],
        '--i': n
      }
    }, img, React.createElement("i", {
      className: "ch"
    }, "📣")) : null;
  }), aidImg ? React.createElement("div", {
    className: `aid${tags.includes('aid') ? ' tag' : ''}`
  }, React.createElement("img", {
    src: aidImg,
    alt: ""
  }), React.createElement("b", {
    className: "say"
  }, tags.includes('aid') ? '🤝 いっしょに!' : 'がんばれ〜!')) : null, tagged ? React.createElement("div", {
    className: "tagcut",
    "data-msx-tag-cutin": tagMs.length + (tags.includes('aid') ? 1 : 0)
  }, React.createElement("span", {
    className: "fc"
  }, faceImg(meSp, run.colors)), tagMs.slice(0, 3).map(i => React.createElement(React.Fragment, {
    key: i
  }, React.createElement("span", {
    className: "x"
  }, "×"), React.createElement("span", {
    className: "fc"
  }, faceImg(team[i].species, team[i].colors)))), tags.includes('aid') && typeof msxFace === 'function' ? React.createElement(React.Fragment, null, React.createElement("span", {
    className: "x"
  }, "×"), React.createElement("span", {
    className: "fc"
  }, React.createElement("img", {
    src: msxFace(s.aid, 'excited') || msxFace(s.aid, 'happy'),
    alt: ""
  }))) : null, React.createElement("b", null, "友情タッグ!", React.createElement("small", null, "いっしょに 力を合わせる"))) : null);
}
function MsxBondChips({
  s,
  card,
  add
}) {
  msxCrewEnsureCss();
  if (!s || !card) return null;
  const tags = Array.isArray(card.tags) ? card.tags : [];
  const team = Array.isArray(s.team) ? s.team : [];
  const ms = (Array.isArray(card.members) ? card.members : []).filter(i => Number.isInteger(i) && team[i]);
  const aid = Boolean(card.aid) && s.aid;
  if (!ms.length && !aid) return null;
  const thumb = m => typeof msxMonThumb === 'function' ? msxMonThumb(m.species) : typeof msxMonImg === 'function' ? msxMonImg(m.species) : '';
  const nameOf = m => typeof msxMemberName === 'function' ? msxMemberName(m) : m.species;
  return React.createElement("div", {
    className: "v-bchips",
    "data-msx-bond-chips": ms.length + (aid ? 1 : 0)
  }, ms.map(i => {
    const tag = tags.includes(i);
    const m = team[i];
    return React.createElement("span", {
      key: i,
      className: `v-bchip${tag ? ' tag' : ''}`,
      "data-msx-bond-chip": tag ? 'tag' : 'm'
    }, typeof MsxMonFace === 'function' ? React.createElement(MsxMonFace, {
      species: m.species,
      colors: m.colors
    }) : Array.isArray(m.colors) && m.colors.some(Boolean) && typeof DyedMonsterImage === 'function' ? React.createElement(DyedMonsterImage, {
      baseId: m.species,
      src: typeof msxMonImg === 'function' ? msxMonImg(m.species) : '',
      masuColors: m.colors,
      alt: "",
      draggable: false
    }) : React.createElement("img", {
      src: thumb(m),
      alt: ""
    }), tag ? React.createElement("i", {
      className: "bc-tg"
    }, "🤝") : null, React.createElement("span", {
      className: "bc-nm"
    }, nameOf(m)), React.createElement("span", {
      className: "bc-up"
    }, "親密度 +", add));
  }), aid ? React.createElement("span", {
    className: `v-bchip${tags.includes('aid') ? ' tag' : ''}`,
    "data-msx-bond-chip": "aid"
  }, React.createElement("img", {
    src: typeof msxFace === 'function' ? msxFace(s.aid, 'happy') : '',
    alt: ""
  }), tags.includes('aid') ? React.createElement("i", {
    className: "bc-tg"
  }, "🤝") : null, React.createElement("span", {
    className: "bc-nm"
  }, typeof msxAidName === 'function' ? msxAidName(s.aid) : ''), React.createElement("span", {
    className: "bc-up"
  }, "親密度 +", add)) : null);
}
const MSX_ARR_LINES = Object.freeze({
  'scn.atsu.arr.intro': 'トレーニングで上がる能力、3回まで俺が組み替えてやるよ。人がそろったトレーニングで使うと効くぞ笑',
  'scn.atsu.arr.pick': 'どれを伸ばしたい？ 押した順に、よく伸びるからな',
  'scn.atsu.arr.last': 'これが最後の組み替えだな。大事に使えよ笑',
  'scn.atsu.arr.call': '約束、覚えてるからな。来てないやつも1人、呼んでやるよ笑',
  'scn.atsu.arr.cap': 'そっちはもう仕上がってる。別のを伸ばそうぜ笑',
  'scn.atsu.arr.cut.s': '今日のメニュー、組み替えるぞ笑',
  'scn.atsu.arr.cut.m': 'いい人数そろってんな。今日のメニュー、組み替えるぞ笑',
  'scn.atsu.arr.cut.l': '全員そろった。こりゃ組み替えがいがあるわ笑',
  'scn.atsu.arr.cut.call': '約束の1枚だ。…おーい、こっち来い！ 全員で行くぞ！'
});
const MSX_ARR_NAME = 'あつ流アレンジ';
const MSX_ARR_ICON = '🔀';
const MSX_ARR_CUT_MS = 1200;
const MSX_ARR_CUT_FAST_MS = 400;
const msxArrOn = s => !!(s && s.ar3 === 1 && typeof msxSuc !== 'undefined' && msxSuc && msxSuc.SUC && typeof msxSuc.SUC.arrLeft === 'function');
const msxArrLeft = (SUC, s) => SUC && typeof SUC.arrLeft === 'function' ? SUC.arrLeft(s) : 0;
const msxArrLine = (ctx, id) => {
  const l = typeof msxPickLine === 'function' ? msxPickLine(ctx || {}, id, {
    who: 'atsu'
  }) : null;
  if (l && l.t) return {
    t: l.t,
    e: l.e || 'normal'
  };
  const t = MSX_ARR_LINES[id] || '';
  return {
    t: typeof msxFill === 'function' ? msxFill(t, ctx || {}) : t,
    e: 'happy'
  };
};
const msxArrCutId = (n, call) => call ? 'scn.atsu.arr.cut.call' : n >= 5 ? 'scn.atsu.arr.cut.l' : n >= 4 ? 'scn.atsu.arr.cut.m' : 'scn.atsu.arr.cut.s';
const msxArrFrameOn = () => typeof msxAidLookCur !== 'undefined' && msxAidLookCur === 'atsu' && typeof MSX_AIDX_UI !== 'undefined';
const msxArrReduced = () => {
  try {
    return typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (_) {
    return false;
  }
};
const MSX_ARR_CSS = `
.msx .msx-arr-bar{display:flex;align-items:center;gap:6px;margin:4px 8px 0;padding:6px 8px;border-radius:12px;background:rgba(15,23,42,.72);border:1px solid rgba(251,191,36,.55);color:#fde68a;font-size:12px;font-weight:700}
.msx .msx-arr-bar button{border:0;border-radius:10px;padding:6px 10px;font-weight:800;font-size:12px;cursor:pointer}
.msx .msx-arr-bar .go{background:linear-gradient(180deg,#fbbf24,#f59e0b);color:#3b2600;flex:1 1 auto;text-align:left}
.msx .msx-arr-bar .go[disabled]{filter:grayscale(1);opacity:.55;cursor:default}
.msx .msx-arr-bar .x{background:rgba(255,255,255,.14);color:#fff}
.msx .msx-arr-bar .on{flex:1 1 auto;color:#fff}
.msx .msx-arr-sheet{position:fixed;inset:0;z-index:9500;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;background:rgba(2,6,23,.55)}
.msx .msx-arr-sheet .pn{width:100%;max-width:520px;box-sizing:border-box;background:#0f172a;border-top:2px solid #fbbf24;border-radius:16px 16px 0 0;padding:10px 12px calc(12px + env(safe-area-inset-bottom));color:#fff;max-height:86%;overflow:auto}
.msx .msx-arr-sheet .hd{font-weight:900;font-size:15px;color:#fde68a;margin-bottom:6px}
.msx .msx-arr-sheet .sub{font-size:11px;color:#cbd5e1;margin:2px 0 6px}
.msx .msx-arr-sheet .now{display:flex;flex-wrap:wrap;gap:6px;font-size:12px;margin:4px 0 8px}
.msx .msx-arr-sheet .now span{background:rgba(255,255,255,.08);border-radius:8px;padding:3px 7px}
.msx .msx-arr-sheet .now b{color:#86efac}
.msx .msx-arr-sheet .st{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.msx .msx-arr-sheet .st button{position:relative;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:#fff;border-radius:12px;padding:9px 4px;font-weight:800;font-size:13px;cursor:pointer}
.msx .msx-arr-sheet .st button.sel{border-color:#fbbf24;background:rgba(251,191,36,.18)}
.msx .msx-arr-sheet .st button.cap{opacity:.45}
.msx .msx-arr-sheet .st i{position:absolute;top:-6px;left:-4px;width:20px;height:20px;border-radius:50%;background:#f59e0b;color:#1f1300;font-style:normal;font-size:12px;line-height:20px}
.msx .msx-arr-sheet .st small{display:block;font-size:11px;color:#86efac;font-weight:700;min-height:14px}
.msx .msx-arr-sheet .warn{font-size:11px;color:#fca5a5;margin-top:4px;min-height:14px}
.msx .msx-arr-sheet .cl{margin-top:8px;padding:6px;border-radius:10px;background:rgba(251,191,36,.08);border:1px dashed rgba(251,191,36,.5)}
.msx .msx-arr-sheet .cl .row{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.msx .msx-arr-sheet .cl button{border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:#fff;border-radius:10px;padding:5px 8px;font-size:12px;cursor:pointer}
.msx .msx-arr-sheet .cl button.sel{border-color:#fbbf24;background:rgba(251,191,36,.22)}
.msx .msx-arr-sheet .arr-ft{display:flex;gap:8px;margin-top:10px}
.msx .msx-arr-sheet .arr-ft button{flex:1;border:0;border-radius:12px;padding:11px 6px;font-weight:900;font-size:14px;cursor:pointer}
.msx .msx-arr-sheet .arr-ft .ok{background:linear-gradient(180deg,#fbbf24,#f59e0b);color:#3b2600}
.msx .msx-arr-sheet .arr-ft .ok[disabled]{filter:grayscale(1);opacity:.5;cursor:default}
.msx .msx-arr-sheet .arr-ft .ng{background:rgba(255,255,255,.12);color:#fff}
.msx .msx-arr-cut{position:fixed;inset:0;z-index:9510;display:flex;align-items:center;justify-content:center;background:linear-gradient(100deg,rgba(15,23,42,.0) 0%,rgba(15,23,42,.82) 18%,rgba(120,53,15,.85) 50%,rgba(15,23,42,.82) 82%,rgba(15,23,42,0) 100%);cursor:pointer;animation:msxArrCutIn .18s ease-out}
.msx .msx-arr-cut .in{display:flex;align-items:center;gap:10px;padding:0 14px;animation:msxArrSlide .28s ease-out}
.msx .msx-arr-cut img{width:84px;height:84px;object-fit:contain;filter:drop-shadow(0 4px 10px rgba(0,0,0,.5))}
.msx .msx-arr-cut .tx{color:#fff}
.msx .msx-arr-cut .nm{font-size:22px;font-weight:900;color:#fde68a;letter-spacing:.04em;text-shadow:0 2px 0 #92400e}
.msx .msx-arr-cut .ln{font-size:13px;font-weight:700;margin-top:2px}
.msx .msx-arr-mark{display:inline-block;margin-left:6px;padding:1px 6px;border-radius:8px;background:#f59e0b;color:#1f1300;font-size:11px;font-weight:900;vertical-align:middle}
@keyframes msxArrCutIn{from{opacity:0}to{opacity:1}}
@keyframes msxArrSlide{from{opacity:0;transform:translateX(-40px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion: reduce){.msx .msx-arr-cut,.msx .msx-arr-cut .in{animation:none}}
`;
let msxArrCssDone = false;
const msxArrEnsureCss = () => {
  if (msxArrCssDone || typeof document === 'undefined') return;
  msxArrCssDone = true;
  const el = document.createElement('style');
  el.setAttribute('data-msx-arr-css', '1');
  el.textContent = MSX_ARR_CSS;
  document.head.appendChild(el);
};
function MsxArrBar({
  SUC,
  s,
  pick,
  onOpen,
  onClear
}) {
  msxArrEnsureCss();
  if (!msxArrOn(s)) return null;
  if (msxArrFrameOn()) return null;
  const left = msxArrLeft(SUC, s);
  if (pick) {
    return React.createElement("div", {
      className: "msx-arr-bar",
      "data-msx-arr-bar": "on"
    }, React.createElement("span", {
      className: "on"
    }, MSX_ARR_ICON, " アレンジ中: ", pick.arr.map(k => MSX_STAT_NAME[k]).join(' → '), Number.isInteger(pick.call) ? ' ・1人呼ぶ' : ''), React.createElement("button", {
      type: "button",
      className: "x",
      "data-msx-arr-edit": true,
      onClick: onOpen
    }, "変える"), React.createElement("button", {
      type: "button",
      className: "x",
      "data-msx-arr-clear": true,
      onClick: onClear
    }, "✕"));
  }
  return React.createElement("div", {
    className: "msx-arr-bar",
    "data-msx-arr-bar": left > 0 ? 'ready' : 'empty'
  }, React.createElement("button", {
    type: "button",
    className: "go",
    disabled: left <= 0,
    "data-msx-arr-open": true,
    onClick: onOpen
  }, MSX_ARR_ICON, " ", MSX_ARR_NAME, left > 0 ? `(残り${left}回)` : '(使い切った)'));
}
function MsxArrChip({
  s
}) {
  if (!msxArrOn(s) || msxArrFrameOn()) return null;
  const left = msxArrLeft(msxSuc.SUC, s);
  return React.createElement("span", {
    className: `v-chip${left > 0 ? '' : ' dim'}`,
    "data-msx-arr-chip": left
  }, MSX_ARR_ICON, " アレンジ ", left > 0 ? `残り${left}回` : '使い切った');
}
function MsxArrSheet({
  SUC,
  s,
  stat,
  card,
  ctx,
  init,
  onOk,
  onClose,
  onClear
}) {
  msxArrEnsureCss();
  const [order, setOrder] = useState(() => init && Array.isArray(init.arr) ? init.arr.slice(0, 3) : []);
  const [call, setCall] = useState(() => init && Number.isInteger(init.call) ? init.call : null);
  if (!msxArrOn(s) || !card) return null;
  const left = msxArrLeft(SUC, s);
  const callOk = typeof SUC.arrCallOk === 'function' && SUC.arrCallOk(s);
  const team = Array.isArray(s.team) ? s.team : [];
  const outs = callOk ? team.map((m, i) => i).filter(i => team[i] && !card.members.includes(i)) : [];
  const capOf = k => typeof SUC.statCapOf === 'function' ? SUC.statCapOf(s, k) : 999;
  const capped = k => Number(s.stats[k]) >= capOf(k);
  const base = SUC.preview(s, {
    kind: 'train',
    stat
  });
  const pv = order.length === 3 ? SUC.preview(s, {
    kind: 'train',
    stat,
    arr: order,
    ...(Number.isInteger(call) ? {
      call
    } : {})
  }) : null;
  const press = k => {
    if (order.includes(k)) setOrder(order.filter(x => x !== k));else if (order.length < 3) setOrder([...order, k]);
  };
  const warn = order.some(capped);
  const head = callOk ? msxArrLine(ctx, 'scn.atsu.arr.call') : left === 1 ? msxArrLine(ctx, 'scn.atsu.arr.last') : msxArrLine(ctx, s.arrN ? 'scn.atsu.arr.pick' : 'scn.atsu.arr.intro');
  const gainTx = g => Object.entries(g || {}).filter(([, v]) => v).map(([k, v]) => React.createElement("span", {
    key: k
  }, MSX_STAT_ICON[k], MSX_STAT_NAME[k], " ", React.createElement("b", null, "+", v)));
  return React.createElement("div", {
    className: "msx-arr-sheet",
    "data-msx-arr-sheet": true,
    onClick: onClose
  }, React.createElement("div", {
    className: "pn",
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "hd"
  }, MSX_ARR_ICON, " ", MSX_ARR_NAME, React.createElement("small", {
    style: {
      marginLeft: 8,
      color: '#cbd5e1',
      fontSize: 11
    }
  }, "残り ", left, " 回")), typeof MsxSay === 'function' && head.t ? React.createElement(MsxSay, {
    aid: "atsu",
    ex: head.e,
    text: head.t
  }) : null, React.createElement("div", {
    className: "sub"
  }, "いま上がる能力(", MSX_STAT_NAME[stat], "のトレーニング)"), React.createElement("div", {
    className: "now",
    "data-msx-arr-base": true
  }, base ? gainTx(base.gain) : null), React.createElement("div", {
    className: "sub"
  }, "伸ばしたい順に3つ押す。1つ目が1番伸びる"), React.createElement("div", {
    className: "st"
  }, MSX_STATS.map(k => {
    const i = order.indexOf(k);
    return React.createElement("button", {
      type: "button",
      key: k,
      className: `${i >= 0 ? 'sel' : ''}${capped(k) ? ' cap' : ''}`,
      "data-msx-arr-stat": k,
      onClick: () => press(k)
    }, i >= 0 ? React.createElement("i", null, i + 1) : null, MSX_STAT_ICON[k], " ", MSX_STAT_NAME[k], React.createElement("small", null, pv && pv.gain[k] ? `+${pv.gain[k]}` : capped(k) ? 'もう上限' : ''));
  })), React.createElement("div", {
    className: "warn",
    "data-msx-arr-warn": warn ? 'cap' : ''
  }, warn ? msxArrLine(ctx, 'scn.atsu.arr.cap').t : ''), callOk && outs.length ? React.createElement("div", {
    className: "cl",
    "data-msx-arr-call": true
  }, React.createElement("div", {
    className: "sub",
    style: {
      margin: 0
    }
  }, "約束の1枚: 来ていない仲間を1人、このトレーニングへ呼べる"), React.createElement("div", {
    className: "row"
  }, outs.map(i => React.createElement("button", {
    type: "button",
    key: i,
    className: call === i ? 'sel' : '',
    "data-msx-arr-call-pick": i,
    onClick: () => setCall(call === i ? null : i)
  }, msxMemberName(team[i]))))) : null, React.createElement("div", {
    className: "arr-ft"
  }, React.createElement("button", {
    type: "button",
    className: "ng",
    "data-msx-arr-cancel": true,
    onClick: onClose
  }, "やめる"), init && typeof onClear === 'function' ? React.createElement("button", {
    type: "button",
    className: "ng",
    "data-msx-arr-off": true,
    onClick: onClear
  }, "外す") : null, React.createElement("button", {
    type: "button",
    className: "ok",
    disabled: order.length !== 3,
    "data-msx-arr-ok": true,
    onClick: () => onOk({
      arr: order.slice(),
      ...(Number.isInteger(call) ? {
        call
      } : {})
    })
  }, "これでいく"))));
}
function MsxArrStory({
  s,
  picked,
  ep,
  ctx
}) {
  if (!msxArrOn(s) || !picked) return null;
  const se = typeof msxSuc !== 'undefined' && msxSuc ? msxSuc.script : null;
  const evOf = id => {
    try {
      return se && typeof se.event === 'function' ? se.event(id, {
        ...(ctx || {}),
        aid: 'atsu'
      }) : null;
    } catch (_) {
      return null;
    }
  };
  const max = msxSuc.SUC.ARRANGE && Number.isFinite(msxSuc.SUC.ARRANGE.max) ? msxSuc.SUC.ARRANGE.max : 3;
  const used = Math.round(Number(s.arrN) || 0);
  const evId = ep === 1 ? 'turn.aid.atsu.intro' : ep === 4 && s.storyEnd === 'good' && used >= max ? 'scn.atsu.arr.end4' : null;
  if (evId) {
    const ev = evOf(evId);
    if (!ev || !ev.lines || !ev.lines.length) return null;
    return React.createElement("div", {
      className: "v-log",
      "data-msx-arr-story": ep === 1 ? 'intro' : 'end4'
    }, MSX_ARR_ICON, " ", React.createElement("b", {
      className: "ga"
    }, ep === 1 ? `${msxAidName('atsu')}の${MSX_ARR_NAME}` : msxAidName('atsu')), ev.lines.map((l, i) => React.createElement("div", {
      key: i
    }, l.who === 'narr' ? l.t : `「${l.t}」`)));
  }
  const c = picked.arc === 'a' || picked.arc === 'b' ? picked.arc : '';
  if (ep !== 2 && ep !== 3 || !c) return null;
  const t = msxArrLine(ctx, `scn.atsu.arr.ep${ep}.${c}`).t;
  return t ? React.createElement("div", {
    className: "v-log",
    "data-msx-arr-story": `ep${ep}`
  }, MSX_ARR_ICON, " ", React.createElement("b", {
    className: "ga"
  }, msxAidName('atsu')), "「", t, "」") : null;
}
function MsxArrCutin({
  s,
  n,
  call,
  ctx,
  onDone
}) {
  msxArrEnsureCss();
  const doneRef = useRef(false);
  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  };
  useEffect(() => {
    const t = setTimeout(finish, msxArrReduced() ? MSX_ARR_CUT_FAST_MS : MSX_ARR_CUT_MS);
    return () => clearTimeout(t);
  }, []);
  const l = msxArrLine(ctx, msxArrCutId(n, call));
  return React.createElement("div", {
    className: "msx-arr-cut",
    "data-msx-arr-cut": true,
    onClick: finish
  }, React.createElement("div", {
    className: "in"
  }, typeof msxFace === 'function' ? React.createElement("img", {
    src: msxFace('atsu', l.e === 'normal' ? 'happy' : l.e),
    alt: ""
  }) : null, React.createElement("div", {
    className: "tx"
  }, React.createElement("div", {
    className: "nm"
  }, MSX_ARR_ICON, " ", MSX_ARR_NAME), React.createElement("div", {
    className: "ln"
  }, l.t))));
}
if (typeof MSX_AIDX_UI !== 'undefined') {
  MSX_AIDX_UI.atsu = {
    gauge: s => {
      if (!msxArrOn(s)) return null;
      const left = msxArrLeft(msxSuc.SUC, s);
      return {
        kind: 'pips',
        n: left,
        max: msxSuc.SUC.ARRANGE ? msxSuc.SUC.ARRANGE.max : 3,
        label: 'アレンジ',
        ready: left > 0,
        note: left > 0 ? `残り${left}回` : '使い切った',
        mini: '使い切った'
      };
    },
    button: (s, v, ctx) => {
      if (!msxArrOn(s) || !ctx || !ctx.card || typeof ctx.setArrOpen !== 'function') return null;
      const left = msxArrLeft(msxSuc.SUC, s);
      return {
        label: left <= 0 && !ctx.arrOn ? `${MSX_ARR_ICON} 使い切った` : `${MSX_ARR_ICON} アレンジ(${left})`,
        name: MSX_ARR_NAME,
        sub: left > 0 ? `残り${left}回` : '使い切った',
        mark: '組替',
        on: !!ctx.arrOn,
        disabled: left <= 0 && !ctx.arrOn,
        onPress: () => ctx.setArrOpen(true)
      };
    }
  };
}
const MSX_DSC_TEXT = Object.freeze({
  name: 'あつの弟子',
  icon: '🎓',
  perk: '始めに選んだ弟子が一緒に育つ。弟子Lv6で一人前(いつでも友情タッグ)、そのあと二番弟子を迎える',
  morning: '同じトレーニングを3回目からやると、トレーニングレベルが2倍の速さで上がる',
  pickHead: '弟子',
  pickNote: '一緒にトレーニングすると弟子Lvが上がる。Lv6で一人前、二番弟子を迎える'
});
const MSX_DSC_TECH = Object.freeze({
  life: Object.freeze({
    n: '打たれ強さ',
    d: (T, k) => `トレーニングの体力の減り −${Math.round(T.hp * k * 100)}%`
  }),
  pow: Object.freeze({
    n: 'ど根性',
    d: (T, k) => `失敗しない・上がる量 +${Math.round(T.gain * k * 100)}%`
  }),
  wise: Object.freeze({
    n: '見て覚える',
    d: (T, k) => `1番低い能力にも ${Math.round(T.spill * k * 100)}%`
  }),
  hit: Object.freeze({
    n: '狙いすまし',
    d: (T, k) => `大成功の率 +${Math.round(T.great * k * 100)}%`
  }),
  eva: Object.freeze({
    n: '身軽',
    d: (T, k) => `トレーニングLvの経験 +${Math.round(T.xp * k * 10) / 10}`
  }),
  tough: Object.freeze({
    n: '仲間思い',
    d: (T, k) => `ほかの仲間の上がる量 +${Math.round(T.mate * k * 10) / 10}%`
  })
});
const MSX_DSC_BELT = Object.freeze({
  w: Object.freeze({
    n: '白',
    c: '#f8fafc',
    t: '#0f172a'
  }),
  y: Object.freeze({
    n: '黄',
    c: '#facc15',
    t: '#422006'
  }),
  g: Object.freeze({
    n: '緑',
    c: '#16a34a',
    t: '#fff'
  }),
  k: Object.freeze({
    n: '黒',
    c: '#0b0b12',
    t: '#fde047'
  })
});
const msxDscBelt = (who, lv) => {
  const max = who === 2 ? 10 : 6;
  const b = lv >= 10 && who === 2 ? 'k' : lv >= 6 ? 'g' : lv >= 3 ? 'y' : 'w';
  const t = b === 'k' ? '免許皆伝' : b === 'g' ? who === 2 ? '二番弟子' : '一番弟子' : b === 'y' ? '弟子' : '見習い';
  return {
    key: b,
    ...MSX_DSC_BELT[b],
    title: t,
    star: who === 2,
    top: lv >= max
  };
};
const MSX_DSC_SAY = Object.freeze({
  pick: 'こいつは俺が見とくわ。まかせとけ笑',
  up: Object.freeze(['お、いい動きになってきたな笑', '昨日より一歩前。その調子だぞ', 'コツ、つかんできたな笑', '毎日の積み重ねだ。続けようぜ', 'もう少しで一人前だな。楽しみだ笑']),
  max1: 'もう一人前だな。…俺の自慢の弟子だ',
  max2: '免許皆伝だ。…お前ら二人とも、俺の自慢だよ',
  open: Object.freeze([Object.freeze(['{d}のやつ、最近ちょっと伸び悩んでてさ。どうすっかな', 'あつ兄、もっと教えてください! このままじゃ終われない!']), Object.freeze(['{d}、今日はやけに張り切ってんな笑 何かあったか?', '{mon}に負けてらんないからな!']), Object.freeze(['お、{d}が自主練してるぞ。見て見ぬふりしといてやるか笑', 'あ、見られてた…! 内緒にしてくださいよ!']), Object.freeze(['{d}が「次は何やるんだ」ってうるさくてさ笑', '早く次の練習しましょうよ! 待ちきれない!'])]),
  senpai: Object.freeze(['こいつ、俺の若い頃にそっくりだな。根性あるぜ笑', 'あつ兄の練習、きついだろ? 俺もそうだった', '焦んなよ。毎日やってりゃ、ちゃんと伸びる', 'お前ならいける。兄弟子が見ててやる']),
  reply: Object.freeze({
    hard: 'ぐっ…もう一本、お願いしますっ!',
    praise: 'やった! もっと頑張れる気がします!',
    trust: 'はいっ! 任せてください!'
  }),
  after: Object.freeze({
    hard: '弱音一つ吐かなかったな。えらいぞ笑',
    praise: 'いい顔になったな。褒められて伸びるタイプだ笑',
    trust: '…ほらな。やりゃできんじゃねぇか笑'
  }),
  mile3: Object.freeze(['{d}、今日から黄帯だ。粘り強さ、形になってきたな笑', '見てくれてたんですね! うれしいです!']),
  mile6: Object.freeze(['{d}、緑帯だ。昨日の自分に勝ち続けてるな、えらいぞ', 'あつ兄…! まだまだ、続けます!']),
  mile10: Object.freeze(['{d}、今日から黒帯だ。もう俺から教えることは無ぇよ', 'ありがとうございましたっ!']),
  grad: Object.freeze(['…一人前だ、{d}。根性だけは最初から一人前だったけどな笑', 'あつ兄……! ありがとうございますっ!', 'で、だ。次のやつも見てやれ。兄弟子だろ笑']),
  welcome: Object.freeze(['よろしくお願いしますっ!', 'おう、よろしくな後輩! あつ兄の練習、きついぞ笑']),
  tech: Object.freeze({
    life: '打たれても倒れねぇ。それが一番強ぇんだ',
    pow: '最後の一歩で踏ん張れるやつは伸びるぞ笑',
    wise: '見てるだけで覚えちまうタイプだな笑',
    hit: 'ここぞで決める目、持ってるじゃねぇか',
    eva: '身軽だな。練習の飲み込みが早ぇ',
    tough: '仲間のために頑張れるやつは強ぇよ'
  })
});
const msxDscSay = (ctx, id, t0, fill, type) => {
  let l = null;
  const c2 = fill && (fill.d || fill.d1) ? {
    ...(ctx || {}),
    cheer: fill.d || ctx && ctx.cheer,
    cheer2: fill.d1 || ctx && ctx.cheer2
  } : ctx || {};
  for (const sc of [type ? `scn.atsu.dsc.${id}.${type}` : null, `scn.atsu.dsc.${id}`]) {
    if (!sc || l) continue;
    const x = typeof msxPickLine === 'function' ? msxPickLine(c2, sc, {
      who: '*'
    }) : null;
    if (x && x.t) l = x;
  }
  let t = l && l.t ? l.t : String(t0 || '');
  Object.entries(fill || {}).forEach(([k, v]) => {
    t = t.split(`{${k}}`).join(v);
  });
  return typeof msxFill === 'function' ? msxFill(t, ctx || {}) : t;
};
const msxDscOf = s => typeof msxSuc !== 'undefined' && msxSuc && msxSuc.SUC && typeof msxSuc.SUC.dscOf === 'function' ? msxSuc.SUC.dscOf(s) : null;
const msxDscLine = (lv, max, who) => {
  const j = Math.min(MSX_DSC_SAY.up.length - 1, Math.floor((Math.max(1, lv) - 1) / 2));
  return max ? msxDscSay({}, who === 2 ? 'max2' : 'max1', who === 2 ? MSX_DSC_SAY.max2 : MSX_DSC_SAY.max1) : msxDscSay({}, `up${j + 1}`, MSX_DSC_SAY.up[j]);
};
const msxDscName = m => !m ? '' : typeof msxMemberName === 'function' ? msxMemberName(m) : m.name || m.species;
const msxDscTechKey = (s, i) => s && s.team && s.team[i] && Array.isArray(s.team[i].top) ? s.team[i].top[0] : null;
const msxDscTechDesc = (key, k) => {
  const T = msxSuc && msxSuc.SUC && msxSuc.SUC.DSC_TECH ? msxSuc.SUC.DSC_TECH[key] : null;
  const x = MSX_DSC_TECH[key];
  return T && x ? x.d(T, Math.max(1, k)) : '';
};
let msxDscCssDone = false;
function msxDscEnsureCss() {
  if (msxDscCssDone || typeof document === 'undefined') return;
  msxDscCssDone = true;
  const el = document.createElement('style');
  el.setAttribute('data-msx-dsc-css', '');
  el.textContent = `
.v-cm.msx-dsc{position:relative;overflow:visible}
.msx-dsc-b{position:absolute;right:-3px;top:-8px;z-index:2;display:inline-flex;align-items:center;gap:3px;padding:0 5px 0 3px;border-radius:8px;background:#1e1a36;color:#fff;font-size:10px;font-weight:800;line-height:15px;white-space:nowrap;border:1px solid #fff9}
.msx-dsc-b i{display:inline-block;width:12px;height:6px;border-radius:2px;background:var(--bc);border:1px solid #0006;font-style:normal}
.msx-dsc-b.k{background:#0b0b12;border-color:#fde047;color:#fde047}
.v-cm.msx-dsc{box-shadow:0 0 0 2px #ff9a1a}
.msx-dsc-up{border-color:#ff9a1a !important}
.msx-dsc-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.msx-dsc-row .dfc{display:flex;gap:4px;flex-wrap:wrap}
.msx-dsc-row button.f{width:44px;height:44px;padding:0;border-radius:12px;border:2px solid #475569;background:#1e293b;overflow:hidden;position:relative}
.msx-dsc-row button.f.on{border-color:#fde047}
.msx-dsc-row button.f:disabled{opacity:.35}
.msx-dsc-row button.f img{width:100%;height:100%;object-fit:cover}
.msx-dsc-row button.f u{position:absolute;right:1px;bottom:0;font-size:10px;text-decoration:none}
.msx .v-talk .msx-dsc-who{color:#c2410c;margin-right:4px;font-weight:900}
.msx .msx-dsc-ev .v-talk{font-size:13px}
.msx .msx-dsc-belt{position:absolute;left:8px;top:44px;z-index:3;display:flex;align-items:center;gap:6px;padding:4px 10px 4px 6px;border-radius:12px;background:#1e1a36ee;border:1px solid #3b3566;color:#fff;font-size:13px;font-weight:900}
.msx .msx-dsc-belt i{display:inline-block;width:28px;height:10px;border-radius:3px;background:var(--bc);border:1px solid #0008;font-style:normal}
.msx .msx-dsc-belt small{font-size:11px;font-weight:700;color:#cbd5e1}
.msx .msx-dsc-belt.pop{animation:msxDscPop .45s cubic-bezier(.2,1.6,.4,1) both}
.msx .msx-dsc-pick{margin:6px 0 0;padding:8px;border-radius:14px;background:#1e1a36;border:1px solid #3b3566}
.msx .msx-dsc-pick .k{font-size:13px;font-weight:900;color:#fde68a}
.msx .msx-dsc-pick small{display:block;font-size:11px;color:#cbd5e1;font-weight:700;margin-top:4px}
@keyframes msxDscPop{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion: reduce){.msx .msx-dsc-belt.pop{animation:none}}
`;
  document.head.appendChild(el);
}
function MsxDscBeltTag({
  who,
  lv,
  className = '',
  attrs
}) {
  const b = msxDscBelt(who, lv);
  return React.createElement("span", _extends({
    className: `msx-dsc-b ${b.key}${className ? ` ${className}` : ''}`,
    style: {
      '--bc': b.c
    }
  }, attrs || {}), React.createElement("i", {
    "aria-hidden": "true"
  }), b.star ? '★' : '', b.title, b.top ? '' : ` Lv${lv}`);
}
function MsxDscBadge({
  s,
  i
}) {
  msxDscEnsureCss();
  const d = msxDscOf(s);
  if (!d) return null;
  if (d.i === i) return React.createElement(MsxDscBeltTag, {
    who: 1,
    lv: d.lv,
    attrs: {
      'data-msx-dsc-badge': d.lv
    }
  });
  if (d.d2 && d.d2.i === i) return React.createElement(MsxDscBeltTag, {
    who: 2,
    lv: d.d2.lv,
    attrs: {
      'data-msx-dsc-badge': d.d2.lv,
      'data-msx-dsc2-badge': d.d2.lv
    }
  });
  return null;
}
const msxDscIs = (s, i) => {
  const d = msxDscOf(s);
  return !!(d && (d.i === i || d.d2 && d.d2.i === i));
};
function MsxDscUp({
  s,
  o
}) {
  msxDscEnsureCss();
  if (!o || !s || !Array.isArray(s.team)) return null;
  const list = [o.dsc, o.dsc2].filter(u => u && s.team[u.i]);
  if (!list.length) return null;
  return React.createElement(React.Fragment, null, list.map(u => {
    const who = u.who === 2 ? 2 : 1;
    const nm = msxDscName(s.team[u.i]);
    const b = msxDscBelt(who, u.lv);
    return React.createElement("div", {
      key: who,
      className: "v-lvup msx-dsc-up",
      "data-msx-dsc-up": u.lv,
      "data-msx-dsc-who": who
    }, cardIconNode(MSX_DSC_TEXT.icon, 16), " ", who === 2 ? '二番弟子' : '弟子', "の", nm, " ", React.createElement("b", null, u.max ? who === 2 ? `Lv.${u.lv} 免許皆伝!` : `Lv.${u.lv} 一人前になった!` : `Lv.${u.lv - 1} → Lv.${u.lv}`), React.createElement("small", null, u.max && who === 1 ? 'いつでも友情タッグ・' : '', b.n, "帯「", b.title, "」・上がる量 +", u.add, "%。あつ「", msxDscLine(u.lv, u.max, who), "」"));
  }));
}
function MsxDscEvent({
  run,
  setRun,
  v,
  ev,
  ctx,
  onDone
}) {
  msxDscEnsureCss();
  const {
    SUC
  } = msxSuc;
  const s = run.s;
  const o = run.out || {};
  const res = o.dsPick || null;
  const [hold, setHold] = useState(null);
  const [nx, setNx] = useState(null);
  const d = msxDscOf(s);
  const e = s.dsEv;
  if (!d || !e && !res) return React.createElement("div", {
    className: "v-ft",
    style: {
      marginTop: 6
    }
  }, React.createElement("button", {
    type: "button",
    className: "go",
    onClick: () => onDone(run),
    "data-msx-dsc-next": true
  }, "次へ ▶"));
  const DS = SUC.DISCIPLE || {
    max: 6,
    max2: 10,
    hardHp: 5,
    praiseBond: 5,
    praiseStress: 5
  };
  const who = res ? res.who : e.who;
  const mile = res ? res.mile : e.mile;
  const tgtI = res ? res.i : who === 2 && d.d2 ? d.d2.i : d.i;
  const tgt = s.team[tgtI];
  const nm = msxDscName(tgt);
  const d1nm = msxDscName(s.team[d.i]);
  const lvNow = who === 2 && d.d2 ? d.d2.lv : d.lv;
  const maxW = who === 2 ? DS.max2 : DS.max;
  const tkNow = who === 2 && d.d2 ? d.d2.tk : d.tk;
  const tkey = msxDscTechKey(s, tgtI);
  const tech = MSX_DSC_TECH[tkey];
  const fill = {
    d: nm,
    d1: d1nm
  };
  const say = (id, t, type = tkey) => msxDscSay(ctx, id, t, fill, type);
  const nAt = Math.max(0, Number(s.ds && s.ds.ev) || 0);
  const L = (w, id, t) => ({
    w,
    t: say(id, t)
  });
  const wA = 'あつ';
  const wD = nm;
  const wD1 = d1nm;
  let lines;
  if (hold) lines = MSX_DSC_SAY.grad.map((t, j) => L(j === 1 ? wD1 : wA, `grad.${j + 1}`, t));else if (res) {
    lines = [L(wD, `reply.${res.pick}`, MSX_DSC_SAY.reply[res.pick]), res.pick === 'trust' && res.tech && MSX_DSC_SAY.tech[res.tech] ? {
      w: wA,
      t: say(`tech.${res.tech}`, MSX_DSC_SAY.tech[res.tech], String(res.tk || 1))
    } : L(wA, `after.${res.pick}`, MSX_DSC_SAY.after[res.pick])];
    if (Number.isInteger(res.ds2) && s.team[res.ds2]) {
      const n2 = msxDscName(s.team[res.ds2]);
      const t2 = msxDscTechKey(s, res.ds2);
      lines = [{
        w: n2,
        t: say('welcome.1', MSX_DSC_SAY.welcome[0], t2)
      }, {
        w: wD1,
        t: say('welcome.2', MSX_DSC_SAY.welcome[1], t2)
      }];
    }
  } else if (mile) {
    const m = MSX_DSC_SAY[`mile${mile}`] || MSX_DSC_SAY.mile3;
    lines = [L(wA, `mile${mile}.1`, m[0]), L(wD, `mile${mile}.2`, m[1])];
  } else {
    const op = MSX_DSC_SAY.open[nAt % MSX_DSC_SAY.open.length];
    lines = [L(wA, `open${nAt % 4 + 1}.1`, op[0]), L(wD, `open${nAt % 4 + 1}.2`, op[1])];
    if (who === 2) lines.push(L(wD1, `senpai${nAt % 4 + 1}`, MSX_DSC_SAY.senpai[nAt % MSX_DSC_SAY.senpai.length]));
  }
  const choices = res || hold ? [] : typeof SUC.dscChoices === 'function' ? SUC.dscChoices(s) : [];
  const label = {
    hard: '厳しく鍛える',
    praise: '褒めて伸ばす',
    trust: who === 2 ? '兄弟子に任せる' : '任せてみる'
  };
  const fx = p => p === 'hard' ? `${lvNow < maxW ? '弟子Lv +1・' : ''}体力 −${DS.hardHp}` : p === 'praise' ? `親密度 +${DS.praiseBond}・ストレス −${DS.praiseStress}` : tech ? `技「${tech.n}」${tkNow > 0 ? 'が強くなる' : 'を覚える'}` : '技を覚える';
  const willGrad = p => who === 1 && !d.d2 && (d.lv >= DS.max || p === 'hard' && d.lv + 1 >= DS.max);
  const apply = (p, next) => {
    const r = SUC.dscChoose(s, p, next);
    if (!r.out || !r.out.ok) {
      onDone(run);
      return;
    }
    setHold(null);
    setRun({
      ...run,
      s: r.state,
      out: {
        ...o,
        dsPick: {
          ...r.out,
          hp0: s.hp,
          st0: s.stress
        }
      }
    });
  };
  const choose = p => willGrad(p) ? setHold(p) : apply(p);
  const rec = hold ? SUC.dscRank(s.team, s.species).filter(x => x !== d.i)[0] : null;
  const cur = hold ? Number.isInteger(nx) && nx !== d.i ? nx : rec : null;
  const belt = msxDscBelt(who, lvNow);
  const showBelt = !!mile || res && res.pick === 'hard';
  const monImg = (m, style) => !m ? null : Array.isArray(m.colors) && m.colors.some(Boolean) && typeof DyedMonsterImage === 'function' ? React.createElement(DyedMonsterImage, {
    baseId: m.species,
    src: msxMonImg(m.species),
    masuColors: m.colors,
    alt: "",
    draggable: false,
    className: "mon",
    style: style
  }) : React.createElement("img", {
    className: "mon",
    src: msxMonImg(m.species),
    alt: "",
    style: style
  });
  const sideI = who === 2 && d.i !== tgtI ? d.i : null;
  return React.createElement("div", {
    className: "msx-dsc-ev",
    "data-msx-dsc-ev": res ? `done-${res.pick}` : hold ? 'grad' : mile ? `mile${mile}` : 'open',
    style: {
      display: 'contents'
    }
  }, res && Number.isFinite(res.hp0) ? React.createElement(MsxBand, {
    s: s,
    v: v,
    ev: ev,
    hpFrom: res.hp0,
    stFrom: res.st0
  }) : React.createElement(MsxBand, {
    s: s,
    v: v,
    ev: ev
  }), React.createElement("div", {
    className: "v-scene",
    style: {
      flex: '1 1 0'
    }
  }, React.createElement("img", {
    className: "bg",
    src: msxSceneBg(s.turn).bg,
    alt: ""
  }), React.createElement("div", {
    className: "sh"
  }), React.createElement("img", {
    src: msxBody('atsu', res ? 'happy' : mile ? 'happy' : 'normal'),
    alt: "",
    style: {
      position: 'absolute',
      right: '-3%',
      bottom: '17%',
      height: '88%',
      width: '52%',
      objectFit: 'contain',
      objectPosition: 'right bottom'
    }
  }), sideI != null ? monImg(s.team[sideI], {
    left: '14%',
    bottom: '34%',
    height: '24%'
  }) : null, React.createElement("div", {
    className: "gr",
    style: {
      left: '30%',
      bottom: 'calc(30% - 5px)'
    }
  }), monImg(hold && Number.isInteger(cur) ? s.team[cur] : res && Number.isInteger(res.ds2) ? s.team[res.ds2] : tgt, {
    left: '30%',
    bottom: '30%',
    height: '34%'
  }), React.createElement(MsxEvHead, {
    kind: "team",
    label: MSX_DSC_TEXT.name,
    title: hold ? '一人前' : res && Number.isInteger(res.ds2) ? '二番弟子' : `${who === 2 ? '二番弟子' : '弟子'} ${nm}`
  }), showBelt && !hold ? React.createElement("div", {
    className: `msx-dsc-belt${res ? ' pop' : ''}`,
    style: {
      '--bc': belt.c
    },
    "data-msx-dsc-belt": belt.key
  }, React.createElement("i", {
    "aria-hidden": "true"
  }), belt.star ? '★' : '', belt.title, React.createElement("small", null, belt.n, "帯")) : null, React.createElement("div", {
    className: "v-talk"
  }, lines.map((l, j) => React.createElement("div", {
    key: j
  }, React.createElement("b", {
    className: "msx-dsc-who"
  }, l.w), "「", l.t, "」")))), hold ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "msx-dsc-pick msx-dsc-row",
    "data-msx-dsc-next-pick": cur
  }, React.createElement("span", {
    className: "k"
  }, cardIconNode(MSX_DSC_TEXT.icon, 16), " 二番弟子を迎える"), React.createElement("span", {
    className: "dfc"
  }, s.team.map((m, i) => React.createElement("button", {
    type: "button",
    key: i,
    className: `f${i === cur ? ' on' : ''}`,
    disabled: i === d.i,
    "aria-pressed": i === cur,
    "aria-label": msxDscName(m),
    "data-msx-dsc2-face": i,
    onClick: () => setNx(i)
  }, React.createElement("img", {
    src: msxMonImg(m.species),
    alt: ""
  }), i === rec ? React.createElement("u", null, "⭐") : null))), React.createElement("small", {
    style: {
      flexBasis: '100%'
    }
  }, msxDscName(s.team[cur]), cur === rec ? '(おすすめ)' : '', MSX_DSC_TECH[msxDscTechKey(s, cur)] ? `・技「${MSX_DSC_TECH[msxDscTechKey(s, cur)].n}」` : '')), React.createElement("div", {
    className: "v-ft",
    style: {
      marginTop: 6
    }
  }, React.createElement("button", {
    type: "button",
    onClick: () => setHold(null)
  }, "戻る"), React.createElement("button", {
    type: "button",
    className: "go",
    onClick: () => apply(hold, cur),
    "data-msx-dsc2-ok": true
  }, "二番弟子にする ▶"))) : res ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "v-log",
    "data-msx-dsc-res": res.pick
  }, res.pick === 'hard' ? React.createElement(React.Fragment, null, cardIconNode(MSX_DSC_TEXT.icon, 16), " ", nm, " ", React.createElement("b", {
    className: "gu"
  }, "弟子Lv ", res.lv), "・体力 −", DS.hardHp) : null, res.pick === 'praise' ? React.createElement(React.Fragment, null, cardIconNode(MSX_DSC_TEXT.icon, 16), " ", nm, " 親密度 ", React.createElement("b", {
    className: "gu"
  }, "+", DS.praiseBond), "・ストレス ", React.createElement("b", {
    className: "gu"
  }, "−", DS.praiseStress)) : null, res.pick === 'trust' && MSX_DSC_TECH[res.tech] ? React.createElement(React.Fragment, null, "🥋 技「", React.createElement("b", {
    className: "ga"
  }, MSX_DSC_TECH[res.tech].n), "」", res.tk > 1 ? `が段${res.tk}に!` : 'を覚えた!', React.createElement("br", null), React.createElement("small", null, msxDscTechDesc(res.tech, res.tk), "(育成中ずっと)")) : null, Number.isInteger(res.ds2) && s.team[res.ds2] ? React.createElement(React.Fragment, null, React.createElement("br", null), cardIconNode(MSX_DSC_TEXT.icon, 16), " 二番弟子に ", React.createElement("b", {
    className: "ga"
  }, msxDscName(s.team[res.ds2])), " を迎えた") : null), React.createElement("div", {
    className: "v-ft",
    style: {
      marginTop: 6
    }
  }, React.createElement("button", {
    type: "button",
    className: "go",
    onClick: () => onDone({
      ...run,
      out: {
        ...o,
        dsPick: undefined
      }
    }),
    "data-msx-dsc-next": true
  }, "次へ ▶"))) : React.createElement("div", {
    className: "v-opts"
  }, choices.map(p => React.createElement("button", {
    key: p,
    type: "button",
    className: "v-opt",
    onClick: () => choose(p),
    "data-msx-dsc-pick": p
  }, React.createElement("span", {
    style: JA_LABEL_STYLE
  }, jaWrap(label[p])), React.createElement("small", {
    style: JA_LABEL_STYLE
  }, jaWrap(fx(p)))))));
}
function MsxDscPickRow({
  SUC,
  members,
  species,
  value,
  onChange
}) {
  msxDscEnsureCss();
  if (!SUC || typeof SUC.dscRank !== 'function' || !Array.isArray(members) || !members.length) return null;
  const rec = SUC.dscRank(members, species)[0] || 0;
  const cur = Number.isInteger(value) && value >= 0 && value < members.length ? value : rec;
  const nm = m => m.name && m.name !== m.species ? m.name : typeof msxMonName === 'function' ? msxMonName(m.species) : m.species;
  const tk = members[cur] && Array.isArray(members[cur].top) ? MSX_DSC_TECH[members[cur].top[0]] : null;
  return React.createElement("div", {
    className: "v-sum msx-dsc-row",
    "data-msx-dsc-pick": cur
  }, React.createElement("span", {
    className: "k"
  }, cardIconNode(MSX_DSC_TEXT.icon, 16), " ", MSX_DSC_TEXT.pickHead), React.createElement("span", {
    className: "dfc"
  }, members.map((m, i) => React.createElement("button", {
    type: "button",
    key: i,
    className: `f${i === cur ? ' on' : ''}`,
    "aria-pressed": i === cur,
    "aria-label": nm(m),
    "data-msx-dsc-face": i,
    onClick: () => onChange(i)
  }, React.createElement("img", {
    src: typeof msxMonImg === 'function' ? msxMonImg(m.species) : '',
    alt: ""
  }), i === rec ? React.createElement("u", null, "⭐") : null))), React.createElement("small", {
    className: "v-sumsub",
    style: {
      flexBasis: '100%'
    }
  }, nm(members[cur]), cur === rec ? '(おすすめ)' : '', tk ? `・技「${tk.n}」` : '', "。", MSX_DSC_TEXT.pickNote));
}
const MSX_TFX_MS = Object.freeze({
  base: 2000,
  tag: 2100,
  great: 2300,
  both: 2500
});
const MSX_TFX_SE = Object.freeze({
  tag: [['actTagJoin', 1300], ['actTagFin', 1560], ['actHit', 1560], ['actTagSpark', 1640]],
  great: [['actGreatCharge', 1200], ['actGreatBoom', 1500], ['actGreatFlash', 1500], ['actGreatBoom', 1590], ['actHit', 1780], ['actGreatSpark', 1840]],
  both: [['actTagJoin', 1200], ['actGreatCharge', 1300], ['actComboBoom', 1550], ['actGreatBoom', 1580], ['actGreatBoom', 1670], ['actHit', 1920], ['actGreatSpark', 1980]]
});
const msxTfxKind = o => {
  if (!o || !o.result) return 'base';
  const tag = !!(o.card && Array.isArray(o.card.tags) && o.card.tags.length > 0);
  const great = o.result === 'great';
  return great && tag ? 'both' : great ? 'great' : tag && o.result !== 'sab' ? 'tag' : 'base';
};
const msxTfxMs = o => MSX_TFX_MS[msxTfxKind(o)] || MSX_TFX_MS.base;
const msxTfxResSound = o => msxTfxKind(o) === 'both' ? 'trainGreatTag' : msxTfxKind(o) === 'tag' && o && o.result === 'ok' ? 'trainTag' : null;
const msxTfxOpt = () => {
  let load = 'RICH';
  let shake = true;
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('mh_battle_fx_v1') : null;
    const v = raw ? JSON.parse(raw) : null;
    if (v && typeof v === 'object') {
      if (typeof v.load === 'string') load = v.load;
      if (v.shake === 'OFF') shake = false;
    }
  } catch (e) {}
  const calm = typeof msxFxCalm === 'function' && msxFxCalm();
  return {
    lite: calm || load === 'LIGHT' || load === 'MINIMAL',
    shake: shake && !calm,
    calm
  };
};
const msxTfxFrom = (s, card) => {
  const tags = Array.isArray(card && card.tags) ? card.tags : [];
  const team = s && Array.isArray(s.team) ? s.team : [];
  const ms = (Array.isArray(card && card.members) ? card.members : []).filter(i => Number.isInteger(i) && team[i] && tags.includes(i));
  const aid = Boolean(card && (card.aid || tags.includes('aid')));
  const SP = typeof MSX_CREW_SPOT_TAG !== 'undefined' ? aid ? MSX_CREW_SPOT_TAG_AID : MSX_CREW_SPOT_TAG : [{
    left: '22%',
    bottom: '12%'
  }, {
    left: '78%',
    bottom: '12%'
  }];
  const pts = ms.slice(0, SP.length).map((_, n) => ({
    x: parseFloat(SP[n].left),
    y: 100 - parseFloat(SP[n].bottom) - 10
  }));
  if (tags.includes('aid')) pts.push({
    x: 86,
    y: 66
  });
  if (!pts.length) pts.push({
    x: 18,
    y: 78
  });
  return pts.slice(0, 5);
};
const MSX_TFX_COLS = ['#f472b6', '#67e8f9', '#f9a8d4', '#a5f3fc', '#fbcfe8'];
const MSX_TFX_CX = 50;
const MSX_TFX_CY = 58;
const MSX_TFX_CSS = `
.msx .msx-act.tfx-tag .tagcut,.msx .msx-act.tfx-both .tagcut{background:linear-gradient(90deg,#9d174dee,#f472b6f2 28%,#fdf2f8f5 50%,#67e8f9f2 72%,#0e7490ee);border-top-color:#fff;border-bottom-color:#fff;box-shadow:0 0 24px #f9a8d4,0 0 30px #67e8f9aa}
.msx .msx-act.tfx-both .tagcut{border-top-color:#fde047;border-bottom-color:#fde047;box-shadow:0 0 26px #fde047,0 0 34px #f9a8d4;animation-duration:1.05s}
.msx .msx-act.tfx-tag .tagcut .fc,.msx .msx-act.tfx-both .tagcut .fc{border-color:#fff;box-shadow:0 0 0 2px #db2777,0 0 12px #fff}
.msx .msx-act.tfx-tag .tagcut .x,.msx .msx-act.tfx-both .tagcut .x{color:#fff;text-shadow:0 0 6px #db2777}
.msx .msx-act.tfx-tag .tagcut b,.msx .msx-act.tfx-both .tagcut b{-webkit-text-stroke-color:#831843;text-shadow:0 3px 0 #831843,0 0 12px #fff}
.msx .msx-act.tfx-tag .tagcut b small,.msx .msx-act.tfx-both .tagcut b small{color:#831843}
.msx .msx-act.tfx-tag .tagglow,.msx .msx-act.tfx-both .tagglow{background:radial-gradient(circle at 50% 60%,#f9a8d455,#67e8f922 45%,transparent 70%)}
.msx .msx-act.tfx-tag .crew .cm.tag img,.msx .msx-act.tfx-both .crew .cm.tag img{filter:drop-shadow(0 0 6px #f9a8d4) drop-shadow(0 0 12px #67e8f9) drop-shadow(0 3px 0 #0007)}
.msx .msx-act.tfx-tag .crew .cm .tg,.msx .msx-act.tfx-both .crew .cm .tg{color:#831843;background:linear-gradient(#fdf2f8,#f9a8d4)}
.msx .msx-act.tfx-tag .tagstar,.msx .msx-act.tfx-both .tagstar{filter:drop-shadow(0 0 6px #f472b6) drop-shadow(0 0 4px #67e8f9)}
.msx .msx-act.tfx-shake{animation:msxTfxShake .36s linear var(--sk,1.5s) both}
.msx .msx-act.tfx-shake.sk2{animation:msxTfxShake .36s linear var(--sk,1.5s) both,msxTfxShake2 .24s linear var(--sk2,1.75s) both}
.msx .tfx{position:absolute;inset:0;z-index:7;pointer-events:none;overflow:hidden}
.msx .tfx .dim{position:absolute;inset:0;opacity:0;animation:msxTfxDim var(--dd,.8s) ease-out var(--d,1.3s) both}
.msx .tfx .thread{position:absolute;inset:0;width:100%;height:100%;opacity:0;animation:msxTfxThread .8s ease-out .5s both}
.msx .tfx .thread path{fill:none;stroke-linecap:round;vector-effect:non-scaling-stroke;stroke-dasharray:6 1000;stroke-dashoffset:0}
.msx .tfx .thread .glow{stroke-width:9;opacity:.75}
.msx .tfx .thread .core{stroke:#fff;stroke-width:3}
.msx .tfx .hrt{position:absolute;font-style:normal;font-size:var(--fs,18px);opacity:0;filter:drop-shadow(0 0 5px #fff);animation:msxTfxHeart 1.1s ease-out var(--d,.5s) both}
.msx .tfx .orb{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;opacity:0;background:radial-gradient(#fff 20%,var(--c) 70%);box-shadow:0 0 18px var(--c),0 0 6px #fff;animation:msxTfxOrb .32s ease-in var(--d,1.3s) both}
.msx .tfx .orb.gold{animation-name:msxTfxOrbGold}
.msx .tfx .ring{position:absolute;left:${MSX_TFX_CX}%;top:${MSX_TFX_CY}%;border-radius:50%;opacity:0;transform:translate(-50%,-50%) scale(.2)}
.msx .tfx .ring.kz{width:70vmin;height:70vmin;max-width:330px;max-height:330px;border:6px solid #fff;box-shadow:0 0 22px #f472b6,inset 0 0 22px #67e8f9;animation:msxTfxRing .75s cubic-bezier(.2,.8,.3,1) var(--d,1.6s) both}
.msx .tfx .ring.kz.b{border-color:#fbcfe8;box-shadow:0 0 22px #67e8f9,inset 0 0 18px #f472b6}
.msx .tfx .ring.halo{width:80vmin;height:80vmin;max-width:380px;max-height:380px;background:conic-gradient(#f472b6,#67e8f9,#fff,#f472b6,#67e8f9,#fff,#f472b6);filter:blur(8px);animation:msxTfxHalo .8s ease-out var(--d,1.6s) both}
.msx .tfx .ring.shock{width:86vmin;height:86vmin;max-width:400px;max-height:400px;border:14px solid #fde047;box-shadow:0 0 30px #f59e0b,inset 0 0 30px #fff;animation:msxTfxShock .55s cubic-bezier(.1,.8,.3,1) var(--d,1.5s) both}
.msx .tfx .ring.shock.w{border-width:4px;border-color:#fff9;box-shadow:none;animation-duration:.75s}
.msx .tfx .ring.rainbow{width:90vmin;height:90vmin;max-width:420px;max-height:420px;background:conic-gradient(#fde047,#f472b6,#67e8f9,#fde047,#f472b6,#67e8f9,#fde047);-webkit-mask:radial-gradient(circle,transparent 60%,#000 61%,#000 71%,transparent 72%);mask:radial-gradient(circle,transparent 60%,#000 61%,#000 71%,transparent 72%);animation:msxTfxShock .6s cubic-bezier(.1,.8,.3,1) var(--d,1.55s) both}
.msx .tfx .aura{position:absolute;left:${MSX_TFX_CX}%;top:${MSX_TFX_CY}%;width:64%;height:62%;transform:translate(-50%,-50%);border-radius:50%;opacity:0;background:radial-gradient(#fde047cc,#f59e0b66 45%,transparent 70%);mix-blend-mode:screen;animation:msxTfxAura .3s ease-in var(--d,1.2s) both}
.msx .tfx .aura.mix{background:radial-gradient(#fde047bb,#f472b655 45%,transparent 70%)}
.msx .tfx .speed{position:absolute;inset:-30%;opacity:0;background:repeating-conic-gradient(from 0deg at 50% ${MSX_TFX_CY}%,#000a 0 3deg,#0000 3deg 9deg);-webkit-mask:radial-gradient(circle at 50% ${MSX_TFX_CY}%,transparent 30%,#000 62%);mask:radial-gradient(circle at 50% ${MSX_TFX_CY}%,transparent 30%,#000 62%);animation:msxTfxSpeed .32s linear var(--d,1.2s) both}
.msx .tfx .flash{position:absolute;inset:0;opacity:0;background:radial-gradient(circle at 50% ${MSX_TFX_CY}%,#fff,#fef9c3dd 30%,#fde04766 55%,transparent 80%);animation:msxTfxFlash .45s ease-out var(--d,1.5s) both}
.msx .tfx .flash.mix{background:radial-gradient(circle at 50% ${MSX_TFX_CY}%,#fff,#fde047dd 25%,#f9a8d499 45%,#67e8f966 60%,transparent 82%)}
.msx .tfx .bit{position:absolute;left:${MSX_TFX_CX}%;top:${MSX_TFX_CY}%;font-style:normal;font-size:20px;opacity:0;animation:msxTfxBit .6s cubic-bezier(.1,.7,.3,1) var(--d,1.5s) both}
.msx .tfx .word{position:absolute;left:0;right:0;text-align:center;font-weight:900;white-space:nowrap;opacity:0;line-height:1.1}
.msx .tfx .word.kz{top:6%;font-size:min(38px,9.8vw);letter-spacing:-.04em;font-style:italic;color:#fff;-webkit-text-stroke:2px #831843;paint-order:stroke fill;text-shadow:0 0 14px #f472b6,0 0 22px #67e8f9;animation:msxTfxWord .55s cubic-bezier(.2,1.4,.4,1) var(--d,1.6s) both}
.msx .tfx .word.gg{top:7%;font-size:min(30px,7.6vw);color:#fde047;text-shadow:0 0 10px #f59e0b,0 3px 0 #7c2d12;animation:msxTfxGogo var(--wd,.3s) linear var(--d,1.2s) both}
.msx .tfx .word.don{top:5%;font-size:min(46px,11.6vw);color:#fff;-webkit-text-stroke:3px #9a3412;paint-order:stroke fill;text-shadow:0 0 20px #fde047;animation:msxTfxDon var(--wd,.28s) ease-out var(--d,1.5s) both}
.msx .tfx .word.don.mix{font-size:min(40px,10vw);text-shadow:0 0 18px #fde047,0 0 26px #f472b6}
.msx .tfx .word.mn{top:7%;font-size:min(24px,6.2vw);color:#fff;text-shadow:0 0 10px #f472b6,0 0 14px #fde047,0 2px 0 #0008;animation:msxTfxGogo var(--wd,.35s) linear var(--d,1.2s) both}
.msx .tfx .slam{position:absolute;left:0;right:0;top:9%;text-align:center;font-size:min(80px,20vw);font-weight:900;letter-spacing:.06em;line-height:1;white-space:nowrap;color:#fde047;-webkit-text-stroke:3px #9a3412;paint-order:stroke fill;text-shadow:0 6px 0 #9a3412,0 0 40px #fde047;opacity:0;animation:msxTfxSlam .6s cubic-bezier(.3,0,.3,1) var(--d,1.7s) both}
.msx .tfx .slam.mix{text-shadow:0 6px 0 #9a3412,0 0 26px #f472b6,0 0 40px #67e8f9,0 0 50px #fde047}
.msx .tfx .rays{position:absolute;inset:-40%;opacity:0;background:repeating-conic-gradient(from 6deg at 50% 50%,#fde047a0 0 7deg,#0000 7deg 15deg);animation:msxTfxRays .6s ease-out var(--d,1.7s) both}
.msx .tfx.lite .ring.halo,.msx .tfx.lite .thread .glow{filter:none;display:none}
@keyframes msxTfxDim{to{opacity:1}}
@keyframes msxTfxThread{0%{opacity:0}25%{opacity:1}85%{opacity:1}100%{opacity:0}}
@keyframes msxTfxHeart{0%{opacity:0;transform:scale(.3)}30%{opacity:1;transform:scale(1.15)}100%{opacity:0;transform:translateY(-34px) scale(.8)}}
@keyframes msxTfxOrb{0%{opacity:0;transform:scale(.4)}25%{opacity:1;transform:scale(1.1)}100%{opacity:1;left:${MSX_TFX_CX}%;top:${MSX_TFX_CY}%;transform:scale(.6)}}
@keyframes msxTfxOrbGold{0%{opacity:0;transform:scale(.4)}25%{opacity:1;transform:scale(1.1)}100%{opacity:1;left:${MSX_TFX_CX}%;top:${MSX_TFX_CY}%;transform:scale(.7);background:radial-gradient(#fff 20%,#fde047 70%);box-shadow:0 0 22px #fde047}}
@keyframes msxTfxRing{0%{opacity:0;transform:translate(-50%,-50%) scale(.15)}25%{opacity:1}100%{opacity:0;transform:translate(-50%,-50%) scale(1.1)}}
@keyframes msxTfxHalo{0%{opacity:0;transform:translate(-50%,-50%) scale(.3) rotate(0)}35%{opacity:.6}100%{opacity:0;transform:translate(-50%,-50%) scale(1.15) rotate(120deg)}}
@keyframes msxTfxShock{0%{opacity:1;transform:translate(-50%,-50%) scale(.1)}70%{opacity:.9}100%{opacity:0;transform:translate(-50%,-50%) scale(1.3)}}
@keyframes msxTfxAura{0%{opacity:0;transform:translate(-50%,-50%) scale(.6)}100%{opacity:1;transform:translate(-50%,-50%) scale(1.05)}}
@keyframes msxTfxSpeed{0%{opacity:0;transform:scale(1.25)}100%{opacity:1;transform:scale(1)}}
@keyframes msxTfxFlash{0%{opacity:0}15%{opacity:1}100%{opacity:0}}
@keyframes msxTfxBit{0%{opacity:1;transform:translate(-50%,-50%) scale(.6)}100%{opacity:0;transform:translate(calc(-50% + var(--x)),calc(-50% + var(--y))) rotate(var(--r)) scale(1)}}
@keyframes msxTfxWord{0%{opacity:0;transform:scale(.4)}60%{opacity:1;transform:scale(1.08)}85%{opacity:1;transform:scale(1)}100%{opacity:1}}
@keyframes msxTfxGogo{0%{opacity:0;transform:translateX(-3px)}15%{opacity:1;transform:translateX(3px)}30%{transform:translateX(-3px)}45%{transform:translateX(3px)}60%{transform:translateX(-2px)}85%{opacity:1;transform:none}100%{opacity:0}}
@keyframes msxTfxDon{0%{opacity:0;transform:scale(2.2)}30%{opacity:1;transform:scale(.95)}45%{transform:scale(1)}85%{opacity:1}100%{opacity:0;transform:scale(1.15)}}
@keyframes msxTfxSlam{0%{opacity:0;transform:rotate(-4deg) scale(2.6)}35%{opacity:1;transform:rotate(-4deg) scale(.92)}50%{transform:rotate(-4deg) scale(1.04)}100%{opacity:1;transform:rotate(-4deg) scale(1)}}
@keyframes msxTfxRays{0%{opacity:0;transform:rotate(0)}100%{opacity:1;transform:rotate(14deg)}}
@keyframes msxTfxShake{0%,100%{translate:0 0}10%{translate:9px -6px}25%{translate:-8px 5px}40%{translate:7px 4px}55%{translate:-6px -5px}70%{translate:4px 3px}85%{translate:-2px -2px}}
@keyframes msxTfxShake2{0%,100%{translate:0 0}25%{translate:-5px 4px}50%{translate:4px -3px}75%{translate:-2px 2px}}
/* 結果の画面の飾り */
.msx .v-tfx{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden}
.msx .v-tfx .grays{position:absolute;inset:-40%;background:repeating-conic-gradient(from 6deg at 50% 46%,#fde04770 0 7deg,#0000 7deg 15deg);animation:msxTfxSpin 18s linear infinite}
.msx .v-tfx .pastel{position:absolute;inset:0;background:radial-gradient(circle at 50% 46%,#f9a8d455,#67e8f933 50%,transparent 76%)}
.msx .v-tfx .gstar{position:absolute;font-style:normal;color:#fef9c3;font-size:18px;text-shadow:0 0 8px #fde047,0 0 16px #f59e0b;animation:msxTfxTwinkle 1.4s ease-in-out infinite alternate;animation-delay:calc(var(--i) * .17s)}
.msx .v-tfx .rhrt{position:absolute;font-style:normal;font-size:var(--fs,18px);filter:drop-shadow(0 0 5px #fff);animation:msxTfxFloat 2.4s ease-in-out infinite alternate;animation-delay:calc(var(--i) * .23s)}
.msx .v-tfxtop{position:absolute;inset:0;z-index:4;pointer-events:none}
.msx .v-tfx-rib{position:absolute;left:0;right:0;margin:0 auto;width:max-content;top:calc(9% + 66px);transform:rotate(-3deg);display:flex;align-items:center;gap:6px;max-width:calc(100% - 20px);padding:4px 14px 4px 5px;border-radius:99px;background:linear-gradient(90deg,#db2777,#f9a8d4 45%,#67e8f9 55%,#0891b2);border:2.5px solid #fff;box-shadow:0 0 16px #f9a8d4,0 3px 0 #0006;color:#fff;font-weight:900;font-size:15px;white-space:nowrap;text-shadow:0 1px 0 #831843,0 0 4px #831843;animation:msxTfxRib .45s cubic-bezier(.2,1.4,.4,1) .15s both}
.msx .v-tfx-rib.both{border-color:#fde047;box-shadow:0 0 16px #fde047,0 0 22px #f9a8d4,0 3px 0 #0006}
.msx .v-tfx-rib .fcs{display:flex;flex:none}
.msx .v-tfx-rib .fcs img{width:34px;height:34px;border-radius:50%;object-fit:cover;background:#fff;border:2px solid #fff;margin-right:-8px;box-shadow:0 0 0 1.5px #db2777}
.msx .v-tfx-rib .fcs img:last-child{margin-right:0}
.msx .v-tfx-rib .t{overflow:hidden;text-overflow:ellipsis;min-width:0}
.msx .v-tfx-rib .pct{margin-left:3px;padding:0 8px;border-radius:99px;background:#831843c9;font-size:16px;text-shadow:none;white-space:nowrap}
/* 結果を開いた瞬間の大きな名乗り(2026-11-18 社長: タッグの見せ方を大きく)。軽減時は出さない(呼ぶ側で抑え、静かなリボンだけ残る) */
.msx .v-tfx-flash{position:absolute;left:0;right:0;top:30%;z-index:6;text-align:center;font-size:min(43px,10.8vw);font-weight:900;font-style:italic;letter-spacing:.02em;color:#fff;-webkit-text-stroke:2px #831843;paint-order:stroke fill;text-shadow:0 0 16px #f472b6,0 0 26px #67e8f9,0 4px 0 #831843;opacity:0;pointer-events:none;animation:msxTfxTagWord 1.3s cubic-bezier(.2,1.3,.4,1) .12s both}
@keyframes msxTfxTagWord{0%{opacity:0;transform:scale(2.3) rotate(-5deg)}16%{opacity:1;transform:scale(.95) rotate(-3deg)}26%{transform:scale(1) rotate(-3deg)}76%{opacity:1}100%{opacity:0;transform:scale(1.03) rotate(-3deg) translateY(-8px)}}
.msx .v-tfx-badge{position:absolute;right:12px;top:calc(9% - 6px);font-weight:900;color:#7c2d12;background:linear-gradient(#fef9c3,#facc15 60%,#f59e0b);border:2.5px solid #fff;border-radius:10px;padding:1px 9px;font-size:15px;line-height:1.35;white-space:nowrap;box-shadow:0 0 14px #fde047,0 3px 0 #0007;transform:rotate(8deg);animation:msxTfxBadge .4s cubic-bezier(.2,1.6,.4,1) .3s both}
.msx .v-stamp.tfx-gold{font-size:60px;animation:msx-popin .35s cubic-bezier(.2,1.4,.4,1),msxTfxStampGlow 1.6s ease-in-out .4s infinite alternate}
.msx .v-stamp.tfx-both{-webkit-text-stroke:2px #9a3412;text-shadow:0 4px 0 #9a3412,0 0 18px #f472b6,0 0 30px #67e8f9,0 0 46px #fde047}
@keyframes msxTfxSpin{to{transform:rotate(360deg)}}
@keyframes msxTfxTwinkle{from{opacity:.25;transform:scale(.7)}to{opacity:1;transform:scale(1.15)}}
@keyframes msxTfxFloat{from{transform:translateY(0)}to{transform:translateY(-10px)}}
@keyframes msxTfxRib{from{opacity:0;transform:rotate(-3deg) scale(.5)}to{opacity:1;transform:rotate(-3deg)}}
@keyframes msxTfxBadge{from{opacity:0;transform:rotate(8deg) scale(2)}to{opacity:1;transform:rotate(8deg)}}
@keyframes msxTfxStampGlow{from{filter:brightness(1)}to{filter:brightness(1.18) drop-shadow(0 0 10px #fde047)}}
.msx .v-tfx.calm *,.msx .v-tfxtop.calm *,.msx .v-stamp.tfx-gold.calm{animation:none!important}
`;
let msxTfxCssDone = false;
const msxTfxEnsureCss = () => {
  if (msxTfxCssDone || typeof document === 'undefined') return;
  msxTfxCssDone = true;
  const el = document.createElement('style');
  el.setAttribute('data-msx-tfx-css', '1');
  el.textContent = MSX_TFX_CSS;
  document.head.appendChild(el);
};
const msxTfxActProps = o => {
  const k = msxTfxKind(o);
  if (k === 'base') return {
    cls: '',
    style: undefined
  };
  const op = msxTfxOpt();
  const shake = op.shake && (k === 'great' || k === 'both');
  return {
    cls: ` tfx-${k}${shake ? ' tfx-shake sk2' : ''}`,
    style: shake ? k === 'both' ? {
      '--sk': '1.55s',
      '--sk2': '1.92s'
    } : {
      '--sk': '1.5s',
      '--sk2': '1.78s'
    } : undefined
  };
};
const msxTfxHearts = (n, d0, y0) => Array.from({
  length: n
}, (_, i) => React.createElement("i", {
  key: `h${i}`,
  className: "hrt",
  style: {
    left: `${8 + i * 37 % 84}%`,
    top: `${y0 + i * 23 % 40}%`,
    '--fs': `${15 + i % 3 * 5}px`,
    '--d': `${(d0 + i * 0.07).toFixed(2)}s`
  }
}, i % 2 ? '💞' : '💗'));
const msxTfxBits = (n, d, em) => Array.from({
  length: n
}, (_, i) => {
  const a = i / n * Math.PI * 2;
  const r = 120 + i % 3 * 30;
  return React.createElement("i", {
    key: `b${i}`,
    className: "bit",
    style: {
      '--x': `${Math.round(Math.cos(a) * r)}px`,
      '--y': `${Math.round(Math.sin(a) * r)}px`,
      '--r': `${i * 67 % 180}deg`,
      '--d': `${d}s`
    }
  }, em[i % em.length]);
});
function MsxTrainFinish({
  run,
  o
}) {
  msxTfxEnsureCss();
  const k = msxTfxKind(o);
  const op = msxTfxOpt();
  if (typeof msxUseTimedSe === 'function') msxUseTimedSe(op.calm ? [] : MSX_TFX_SE[k] || [], []);
  if (k === 'base' || op.calm) return null;
  const pts = k === 'great' ? [] : msxTfxFrom(run && run.s, o.card);
  const lite = op.lite;
  const threads = pts.length ? React.createElement("svg", {
    className: "thread",
    viewBox: "0 0 100 100",
    preserveAspectRatio: "none",
    "aria-hidden": "true"
  }, pts.map((p, i) => {
    const c = MSX_TFX_COLS[i % MSX_TFX_COLS.length];
    const d = `M${p.x} ${p.y} Q${(p.x + MSX_TFX_CX) / 2} ${Math.min(p.y, MSX_TFX_CY) - 18} ${MSX_TFX_CX} ${MSX_TFX_CY}`;
    return React.createElement("g", {
      key: i
    }, React.createElement("path", {
      className: "glow",
      d: d,
      stroke: c
    }), React.createElement("path", {
      className: "core",
      d: d
    }));
  })) : null;
  const orbs = (d, gold) => pts.map((p, i) => React.createElement("i", {
    key: `o${i}`,
    className: `orb${gold ? ' gold' : ''}`,
    style: {
      left: `${p.x}%`,
      top: `${p.y}%`,
      '--c': MSX_TFX_COLS[i % MSX_TFX_COLS.length],
      '--d': `${(d + i * 0.04).toFixed(2)}s`
    }
  }));
  let body = null;
  if (k === 'tag') {
    body = React.createElement(React.Fragment, null, threads, msxTfxHearts(lite ? 3 : 6, 0.55, 30), React.createElement("span", {
      className: "dim",
      style: {
        background: '#1e0b2e8c',
        '--d': '1.3s',
        '--dd': '.3s'
      }
    }), orbs(1.3, false), lite ? null : React.createElement("span", {
      className: "ring halo",
      style: {
        '--d': '1.56s'
      }
    }), React.createElement("span", {
      className: "ring kz",
      style: {
        '--d': '1.56s'
      }
    }), React.createElement("span", {
      className: "ring kz b",
      style: {
        '--d': '1.72s'
      }
    }), React.createElement("b", {
      className: "word kz",
      style: {
        '--d': '1.56s'
      }
    }, "タッグフィニッシュ!"), msxTfxHearts(lite ? 2 : 5, 1.62, 52));
  } else if (k === 'great') {
    body = React.createElement(React.Fragment, null, React.createElement("span", {
      className: "dim",
      style: {
        background: '#000b',
        '--d': '1.2s',
        '--dd': '.25s'
      }
    }), React.createElement("span", {
      className: "speed",
      style: {
        '--d': '1.2s'
      }
    }), React.createElement("span", {
      className: "aura",
      style: {
        '--d': '1.2s'
      }
    }), React.createElement("b", {
      className: "word gg",
      style: {
        '--d': '1.2s'
      }
    }, "ゴゴゴゴ…!"), React.createElement("span", {
      className: "flash",
      style: {
        '--d': '1.5s'
      }
    }), React.createElement("span", {
      className: "ring shock",
      style: {
        '--d': '1.5s'
      }
    }), lite ? null : React.createElement("span", {
      className: "ring shock w",
      style: {
        '--d': '1.55s'
      }
    }), msxTfxBits(lite ? 5 : 10, 1.5, ['🪨', '✨', '💥']), React.createElement("b", {
      className: "word don",
      style: {
        '--d': '1.5s'
      }
    }, "ドォン!!"), React.createElement("span", {
      className: "rays",
      style: {
        '--d': '1.78s'
      }
    }), React.createElement("b", {
      className: "slam",
      style: {
        '--d': '1.78s'
      }
    }, "大成功"));
  } else {
    body = React.createElement(React.Fragment, null, threads, React.createElement("span", {
      className: "dim",
      style: {
        background: '#000a',
        '--d': '1.2s',
        '--dd': '.3s'
      }
    }), React.createElement("span", {
      className: "speed",
      style: {
        '--d': '1.2s'
      }
    }), React.createElement("span", {
      className: "aura mix",
      style: {
        '--d': '1.25s'
      }
    }), orbs(1.2, true), React.createElement("b", {
      className: "word mn",
      style: {
        '--d': '1.2s',
        '--wd': '.35s'
      }
    }, "みんなの力が 1つに…!"), React.createElement("span", {
      className: "flash mix",
      style: {
        '--d': '1.55s'
      }
    }), React.createElement("span", {
      className: "ring rainbow",
      style: {
        '--d': '1.55s'
      }
    }), lite ? null : React.createElement("span", {
      className: "ring shock",
      style: {
        '--d': '1.6s'
      }
    }), msxTfxBits(lite ? 5 : 10, 1.55, ['💗', '✨', '💥', '💞']), React.createElement("b", {
      className: "word don mix",
      style: {
        '--d': '1.55s',
        '--wd': '.37s'
      }
    }, "絆の大爆発!!"), React.createElement("span", {
      className: "rays",
      style: {
        '--d': '1.92s'
      }
    }), React.createElement("b", {
      className: "slam mix",
      style: {
        '--d': '1.92s'
      }
    }, "大成功"));
  }
  return React.createElement("div", {
    className: `tfx${lite ? ' lite' : ''}`,
    "aria-hidden": "true",
    "data-msx-tfx": k
  }, body);
}
function MsxTrainResFx({
  run,
  o,
  layer
}) {
  msxTfxEnsureCss();
  const k = msxTfxKind(o);
  if (k === 'base') return null;
  const op = msxTfxOpt();
  const s = run && run.s;
  const card = o && o.card || {};
  const tags = Array.isArray(card.tags) ? card.tags : [];
  const calm = op.calm ? ' calm' : '';
  if (layer === 'back') {
    return React.createElement("div", {
      className: `v-tfx${calm}`,
      "aria-hidden": "true",
      "data-msx-tfx-res": k
    }, k !== 'tag' ? React.createElement("span", {
      className: "grays"
    }) : null, k !== 'great' ? React.createElement("span", {
      className: "pastel"
    }) : null, k !== 'tag' ? Array.from({
      length: op.lite ? 4 : 9
    }, (_, i) => React.createElement("i", {
      key: `s${i}`,
      className: "gstar",
      style: {
        '--i': i,
        left: `${6 + i * 41 % 86}%`,
        top: `${26 + i * 29 % 44}%`
      }
    }, "✦")) : null, k !== 'great' ? Array.from({
      length: op.lite ? 3 : 6
    }, (_, i) => React.createElement("i", {
      key: `h${i}`,
      className: "rhrt",
      style: {
        '--i': i,
        '--fs': `${14 + i % 3 * 5}px`,
        left: `${5 + i * 53 % 88}%`,
        top: `${30 + i * 31 % 42}%`
      }
    }, i % 2 ? '💞' : '💗')) : null);
  }
  const team = s && Array.isArray(s.team) ? s.team : [];
  const thumb = sp => typeof msxMonThumb === 'function' ? msxMonThumb(sp) : typeof msxMonImg === 'function' ? msxMonImg(sp) : '';
  const faceNode = (sp, colors) => !sp || !thumb(sp) ? null : typeof MsxMonFace === 'function' ? React.createElement(MsxMonFace, {
    species: sp,
    colors: colors
  }) : React.createElement("img", {
    src: thumb(sp),
    alt: ""
  });
  const faces = [faceNode(s && s.species, run && run.colors)].concat(tags.filter(i => Number.isInteger(i) && team[i]).slice(0, 3).map(i => faceNode(team[i].species, team[i].colors)));
  if (tags.includes('aid') && typeof msxFace === 'function' && s) {
    const af = msxFace(s.aid, 'happy');
    if (af) faces.push(React.createElement("img", {
      src: af,
      alt: ""
    }));
  }
  const tagPct = Number.isFinite(card.tag) ? Math.round(card.tag * 100) : 0;
  const R = typeof msxSuc !== 'undefined' && msxSuc && msxSuc.SUC && msxSuc.SUC.RESULTS ? msxSuc.SUC.RESULTS : null;
  const gm = R && R.great && Number.isFinite(R.great.mult) ? R.great.mult : 1.5;
  return React.createElement("div", {
    className: `v-tfxtop${calm}`,
    "data-msx-tfx-top": k
  }, !op.calm && k !== 'great' ? React.createElement("div", {
    className: "v-tfx-flash",
    "aria-hidden": "true"
  }, "🤝 友情タッグ！") : null, k !== 'great' ? React.createElement("div", {
    className: `v-tfx-rib${k === 'both' ? ' both' : ''}`,
    "data-msx-tfx-rib": tags.length
  }, React.createElement("span", {
    className: "fcs"
  }, faces.filter(Boolean).slice(0, 5).map((f, i) => React.createElement(React.Fragment, {
    key: i
  }, f))), React.createElement("span", {
    className: "t"
  }, "🤝 友情タッグ ×", tags.length), tagPct > 0 ? React.createElement("b", {
    className: "pct"
  }, "伸び +", tagPct, "%") : null) : null, k !== 'tag' ? React.createElement("div", {
    className: "v-tfx-badge",
    "data-msx-tfx-badge": gm
  }, "伸び ×", gm) : null);
}
const msbOn = () => typeof MONSUC_FX_RENEW_PUBLIC_RELEASE !== 'undefined' && MONSUC_FX_RENEW_PUBLIC_RELEASE === true || typeof window !== 'undefined' && window.__mhMonsucFxRenewPreview === true;
const msbOpt = () => typeof msxTfxOpt === 'function' ? msxTfxOpt() : {
  lite: false,
  shake: true,
  calm: false
};
const msbActive = (lite = false) => {
  if (lite || !msbOn()) return false;
  const o = msbOpt();
  return !o.lite && !o.calm;
};
const MSB_SHEETS = Object.freeze({
  'toon-star': {
    src: 'images/fx/battle/toon-star.webp',
    n: 11,
    w: 120,
    h: 120
  },
  'flame-swirl': {
    src: 'images/fx/battle/flame-swirl.webp',
    n: 14,
    w: 120,
    h: 120
  },
  'sparkle-pink': {
    src: 'images/fx/battle/sparkle-pink.webp',
    n: 16,
    w: 112,
    h: 112
  },
  'sparkle-cyan': {
    src: 'images/fx/battle/sparkle-cyan.webp',
    n: 16,
    w: 112,
    h: 112
  },
  'slash-cyan': {
    src: 'images/fx/battle/slash-cyan.webp',
    n: 6,
    w: 120,
    h: 144
  },
  'spark-rise': {
    src: 'images/fx/battle/spark-rise.webp',
    n: 12,
    w: 112,
    h: 112
  },
  'thunder-ball': {
    src: 'images/fx/battle/thunder-ball.webp',
    n: 20,
    w: 104,
    h: 120
  },
  'water-splash': {
    src: 'images/fx/battle/water-splash.webp',
    n: 16,
    w: 112,
    h: 112
  },
  'smoke-dark': {
    src: 'images/fx/battle/smoke-dark.webp',
    n: 19,
    w: 112,
    h: 112
  }
});
const MSB_SE = Object.freeze({
  strikeS: {
    src: 'audio/se-ms-strike-s.mp3'
  },
  strikeL: {
    src: 'audio/se-ms-strike-l.mp3'
  },
  slashS: {
    src: 'audio/se-ms-slash-s.mp3'
  },
  slashL: {
    src: 'audio/se-ms-slash-l.mp3'
  },
  fire: {
    src: 'audio/se-ms-fire.mp3'
  },
  thunder: {
    src: 'audio/se-ms-thunder.mp3',
    lead: 220
  },
  magicS: {
    src: 'audio/se-ms-magic-s.mp3'
  },
  magicL: {
    src: 'audio/se-ms-magic-l.mp3'
  },
  dark: {
    src: 'audio/se-ms-dark.mp3'
  },
  water: {
    src: 'audio/se-ms-water.mp3'
  },
  bigRise: {
    src: 'audio/se-ms-big-rise.mp3'
  },
  bigBoom: {
    src: 'audio/se-ms-big-boom.mp3'
  },
  cutRise: {
    src: 'audio/se-ms-cut-rise.mp3'
  },
  cheer: {
    src: 'audio/se-ms-cheer.mp3'
  },
  kikiCharge: {
    src: 'audio/se-ms-kiki-charge.mp3'
  },
  kikiHit: {
    src: 'audio/se-ms-kiki-hit.mp3'
  },
  ko: {
    src: 'audio/se-ms-ko.mp3'
  },
  guard: {
    src: 'audio/se-bt-guard.mp3'
  },
  fanfare: {
    src: 'audio/se-ms-fanfare.mp3'
  },
  miss: {
    src: 'audio/se-ms-miss.mp3'
  }
});
const MSB_KIND = Object.freeze({
  strike: {
    s: 'toon-star',
    col: '#fb923c',
    c2: '#fde047',
    hit: ['strikeS', 'strikeL'],
    p: 'burst'
  },
  slash: {
    s: 'slash-cyan',
    col: '#67e8f9',
    c2: '#e0f2fe',
    hit: ['slashS', 'slashL'],
    p: 'burst'
  },
  fire: {
    s: 'flame-swirl',
    col: '#f97316',
    c2: '#fde047',
    hit: ['fire', 'fire'],
    p: 'rise'
  },
  thunder: {
    s: 'thunder-ball',
    col: '#fde047',
    c2: '#fff7cc',
    hit: ['thunder', 'thunder'],
    p: 'burst'
  },
  magic: {
    s: 'sparkle-cyan',
    col: '#67e8f9',
    c2: '#c4b5fd',
    hit: ['magicS', 'magicL'],
    p: 'burst'
  },
  pink: {
    s: 'sparkle-pink',
    col: '#f472b6',
    c2: '#fbcfe8',
    hit: ['magicS', 'magicL'],
    p: 'rise'
  },
  dark: {
    s: 'smoke-dark',
    col: '#a855f7',
    c2: '#e9d5ff',
    hit: ['dark', 'dark'],
    p: 'burst'
  },
  water: {
    s: 'water-splash',
    col: '#38bdf8',
    c2: '#e0f2fe',
    hit: ['water', 'water'],
    p: 'fall'
  },
  holy: {
    s: 'spark-rise',
    col: '#fde68a',
    c2: '#fffbeb',
    hit: ['magicL', 'magicL'],
    p: 'rise'
  }
});
const msbHash = s => {
  let h = 2166136261;
  const t = String(s || '');
  for (let i = 0; i < t.length; i += 1) {
    h ^= t.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};
const msbHue = hex => {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex || ''));
  if (!m) return -1;
  const [r, g, b] = [m[1], m[2], m[3]].map(x => parseInt(x, 16) / 255);
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const d = mx - mn;
  if (d < 0.12) return -1;
  const h = mx === r ? (g - b) / d % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return Math.round((h * 60 + 360) % 360);
};
const MSB_NAME_KIND = Object.freeze([['fire', /火|炎|焔|煉獄|バーン|ファイア|フレイム/], ['thunder', /雷|サンダー|ライトニング|ボルト|スタナー/], ['magic', /氷|冷|吹雪|ブリザード|フリーズ/], ['water', /水|泡|しぶき|アクア|スプラッシュ/], ['dark', /闇|影|ダーク|シャドウ|宵|呪|アビス|ドクロ/], ['slash', /斬|刃|ひっかき|クロウ|ナイフ|突き刺し|爪|牙|閃/], ['fire', /爆弾|グレネード|ボム/], ['thunder', /プラズマ/], ['strike', /地震/]]);
const msbKindOf = (motionKind, kind, name = '') => {
  const nm = String(name || '');
  const byName = nm ? MSB_NAME_KIND.find(([, re]) => re.test(nm)) : null;
  if (byName) return byName[0];
  const sp = motionKind && typeof skillFxSpecOf === 'function' ? skillFxSpecOf(motionKind) : null;
  const over = sp ? String(sp.over || '') : '';
  const body = sp ? String(sp.body || '') : '';
  const bits = sp && Array.isArray(sp.fx) ? sp.fx.map(f => String(f && f.p || f && f.kind || '')).join(',') : '';
  if (/xslash|claw|slash/.test(over) || /slash/.test(body)) return 'slash';
  if (/thunder|bolt/.test(over) || /bolt/.test(bits)) return 'thunder';
  if (/fire|flame/.test(over) || /fire/.test(bits)) return 'fire';
  if (/shadow|ghost/.test(over)) return 'dark';
  if (/pillar|aurora/.test(over)) return 'holy';
  if (/bloom|heart/.test(over) || /heart|petal|sakura/.test(bits)) return 'pink';
  const hue = sp ? msbHue(sp.c2) : -1;
  if (kind === 'wise') {
    if (hue >= 270 && hue < 300) return 'dark';
    if (hue >= 300 || hue >= 0 && hue < 15) return 'pink';
    if (hue >= 15 && hue < 45) return 'fire';
    if (hue >= 45 && hue < 70) return 'thunder';
    return 'magic';
  }
  if (/fist|boom|dust|wave/.test(over) || /jab|kick|punch|hop|roll|dive|dash|jump|flip/.test(body)) return 'strike';
  return hue >= 15 && hue < 40 && /cast|gather/.test(body) ? 'fire' : 'strike';
};
const msbSe = (name, ms = 0, timers = null) => {
  const se = MSB_SE[name];
  if (!se) return;
  const src = se.src;
  const play = () => {
    try {
      if (typeof SuccessSound !== 'undefined' && SuccessSound && typeof SuccessSound.seFile === 'function') SuccessSound.seFile(src);
    } catch (_) {}
  };
  const w = Math.max(0, Math.round((Number(ms) || 0) - (Number(se.lead) || 0)));
  if (w <= 0) {
    play();
    return;
  }
  const id = setTimeout(play, w);
  if (Array.isArray(timers)) timers.push(id);
};
let msbPreloaded = false;
const msbPreload = () => {
  if (msbPreloaded || typeof window === 'undefined') return;
  msbPreloaded = true;
  Object.values(MSB_SHEETS).forEach(sh => {
    try {
      const im = new Image();
      im.decoding = 'async';
      im.src = sh.src;
    } catch (_) {}
  });
};
const msbRowSe = (info, timers) => {
  const e = info && info.e;
  if (!e) return false;
  if (e.ev === 'ko') {
    msbSe('ko', 160, timers);
    return true;
  }
  if (e.ev === 'guard') {
    msbSe('guard', 0, timers);
    return true;
  }
  if (e.ev !== 'tech') return false;
  const fx = info.fx || {};
  const k = MSB_KIND[msbKindOf(info.motionKind, e.kind, e.name)] || MSB_KIND.strike;
  const rank = Math.max(1, Number(fx.rank) || 1);
  const at = Math.max(0, Number(info.hitMs) || 0);
  if (fx.cut > 0) msbSe('cutRise', 0, timers);
  if (rank >= 4 && at - (fx.cut || 0) > 300) msbSe('bigRise', fx.cut || 0, timers);
  if (!e.hit) {
    msbSe('miss', at, timers);
    return true;
  }
  if (e.guarded) {
    msbSe('guard', at, timers);
    return true;
  }
  msbSe(k.hit[rank >= 3 ? 1 : 0], at, timers);
  if (rank >= 5 || fx.fin && rank >= 3) msbSe('bigBoom', at + 10, timers);
  return true;
};
function useMsbShake(key, lv, delay) {
  const [on, setOn] = React.useState(0);
  React.useEffect(() => {
    setOn(0);
    if (key == null || !lv || !msbOpt().shake) return undefined;
    let t2 = null;
    let raf = 0;
    const t1 = setTimeout(() => {
      setOn(0);
      raf = requestAnimationFrame(() => {
        setOn(lv);
        t2 = setTimeout(() => setOn(0), lv >= 4 ? 520 : lv >= 3 ? 400 : 280);
      });
    }, Math.max(0, Number(delay) || 0));
    return () => {
      clearTimeout(t1);
      if (t2) clearTimeout(t2);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [key]);
  return on ? `msb-shk m${on}` : '';
}
const MSB_CSS = `
.msb{position:absolute;width:0;height:0;pointer-events:none;z-index:8}
.msb>i{position:absolute;left:0;top:0;display:block;pointer-events:none;opacity:0}
.msb>[data-msbfx]{overflow:hidden;contain:layout paint;transform:rotate(var(--r,0deg));animation:msbShow var(--d,300ms) linear var(--at,0ms) forwards}
.msb>[data-msbfx]>img{display:block;height:100%;width:calc(100% * var(--n));max-width:none;will-change:transform;animation:msbStep var(--fd,300ms) steps(var(--n)) var(--at,0ms) both}
.msb>[data-msbfx].loop>img{animation-iteration-count:infinite}
.msb>[data-msbfx].loop{animation-name:msbShowLoop}
@keyframes msbStep{from{transform:translateX(0)}to{transform:translateX(-100%)}}
@keyframes msbShow{0%,85%{opacity:1}100%{opacity:0}}
@keyframes msbShowLoop{0%{opacity:0}12%,85%{opacity:1}100%{opacity:0}}
.msb>.ring{border-radius:50%;border:var(--bw,4px) solid var(--c,#fde047);box-shadow:0 0 10px var(--c,#fde047);animation:msbRing var(--d,460ms) cubic-bezier(.2,.7,.3,1) var(--at,0ms) forwards}
@keyframes msbRing{0%{opacity:0;transform:scale(.25)}15%{opacity:1}100%{opacity:0;transform:scale(var(--s,2))}}
.msb>.wave{border-radius:50%;border:3px solid var(--c,#fde047);box-shadow:0 0 12px var(--c,#fde047);animation:msbWave var(--d,620ms) ease-out var(--at,0ms) forwards}
@keyframes msbWave{0%{opacity:0;transform:scale(.2,.12)}20%{opacity:.9}100%{opacity:0;transform:scale(1,.6)}}
.msb>.glow{border-radius:50%;background:radial-gradient(circle,var(--c,#fde047) 0,transparent 68%);mix-blend-mode:screen;animation:msbGlow var(--d,420ms) ease-out var(--at,0ms) forwards}
@keyframes msbGlow{0%{opacity:0;transform:scale(.6)}20%{opacity:var(--a,.35);transform:scale(1)}100%{opacity:0;transform:scale(1.25)}}
.msb>.lines{border-radius:50%;background:repeating-conic-gradient(transparent 0 9deg,var(--c,#fff) 9deg 11deg,transparent 11deg 24deg);-webkit-mask:radial-gradient(circle,transparent 34%,#000 44%,transparent 70%);mask:radial-gradient(circle,transparent 34%,#000 44%,transparent 70%);animation:msbLines var(--d,300ms) ease-out var(--at,0ms) forwards}
@keyframes msbLines{0%{opacity:0;transform:scale(.6) rotate(var(--r,0deg))}25%{opacity:.95}100%{opacity:0;transform:scale(1.3) rotate(var(--r,0deg))}}
.msb>.slit{height:4px;border-radius:4px;background:linear-gradient(90deg,transparent,#fff 45%,var(--c,#67e8f9) 60%,transparent);box-shadow:0 0 8px var(--c,#67e8f9);transform-origin:50% 50%;animation:msbSlit var(--d,200ms) ease-out var(--at,0ms) forwards}
@keyframes msbSlit{0%{opacity:0;transform:rotate(var(--r,0deg)) scaleX(.1)}30%{opacity:1;transform:rotate(var(--r,0deg)) scaleX(1)}100%{opacity:0;transform:rotate(var(--r,0deg)) scaleX(1.15)}}
.msb>.pt{width:var(--z,7px);height:var(--z,7px);margin:calc(var(--z,7px) / -2) 0 0 calc(var(--z,7px) / -2);border-radius:50%;background:var(--c2,#fff);box-shadow:0 0 6px var(--c,#fde047);animation:msbPt var(--d,520ms) cubic-bezier(.15,.8,.3,1) var(--at,0ms) forwards}
@keyframes msbPt{0%{opacity:0;transform:translate(0,0) scale(1)}12%{opacity:1}100%{opacity:0;transform:translate(var(--dx,0px),var(--dy,0px)) scale(.4)}}
.msb>.in{width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:var(--c2,#fff);box-shadow:0 0 8px var(--c,#fde047);animation:msbIn var(--d,500ms) ease-in var(--at,0ms) forwards}
@keyframes msbIn{0%{opacity:0;transform:translate(var(--dx,0px),var(--dy,0px)) scale(1.4)}20%{opacity:1}90%{opacity:1}100%{opacity:0;transform:translate(0,0) scale(.3)}}
.msb-shk.m1{animation:msbShk1 .28s linear both}.msb-shk.m2{animation:msbShk2 .32s linear both}.msb-shk.m3{animation:msbShk3 .4s linear both}.msb-shk.m4{animation:msbShk4 .52s linear both}
@keyframes msbShk1{0%,100%{transform:translate(0,0)}25%{transform:translate(-2px,1px)}50%{transform:translate(2px,-1px)}75%{transform:translate(-1px,0)}}
@keyframes msbShk2{0%,100%{transform:translate(0,0)}20%{transform:translate(-3px,1px)}40%{transform:translate(3px,-2px)}60%{transform:translate(-2px,1px)}80%{transform:translate(1px,0)}}
@keyframes msbShk3{0%,100%{transform:translate(0,0)}15%{transform:translate(-4px,2px)}30%{transform:translate(4px,-2px)}45%{transform:translate(-3px,1px)}60%{transform:translate(3px,-1px)}80%{transform:translate(-1px,0)}}
@keyframes msbShk4{0%,100%{transform:translate(0,0)}12%{transform:translate(-5px,3px)}24%{transform:translate(5px,-2px)}36%{transform:translate(-4px,2px)}50%{transform:translate(4px,-1px)}66%{transform:translate(-2px,1px)}82%{transform:translate(1px,0)}}
.msa-stage.msb-on .msa-cut .cf{display:none}
.msx .msx-ax.msb-on .flash{background:radial-gradient(circle at 34% 62%,#fde68acc,#f9731666 38%,transparent 66%)}
.msx .msx-ax.msb-on.noshk .shk{animation:none}
.msx .msx-ax.msb-on .msb{z-index:4}
.msx .msx-ax.msb-on .dot{position:absolute;width:7px;height:7px;margin:-3px 0 0 -3px;border-radius:50%;background:#fff;box-shadow:0 0 6px var(--c,#f472b6),0 0 12px var(--c,#f472b6);opacity:0;animation:msbDot var(--d,900ms) cubic-bezier(.15,.8,.3,1) var(--at,0s) both;will-change:transform,opacity}
@keyframes msbDot{0%{opacity:0;transform:translate(0,0) scale(.4)}15%{opacity:1}100%{opacity:0;transform:translate(var(--dx,0px),var(--dy,0px)) scale(1)}}
.msx .msx-ax.msb-on .orb{position:absolute;right:36%;top:33%;width:34px;height:34px;border-radius:50%;background:radial-gradient(circle,#fff,#fde047 40%,transparent 70%);z-index:3;animation:msbOrb .6s .1s ease-in-out infinite alternate}
@keyframes msbOrb{from{opacity:.6;transform:scale(.85)}to{opacity:1;transform:scale(1.15)}}
.msx .msx-ax.msb-on .sweep{position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,#ffffffaa 48%,transparent 62%);transform:translateX(-120%);animation:msbSweep .5s .25s ease-out both}
@keyframes msbSweep{to{transform:translateX(120%)}}
@media (prefers-reduced-motion: reduce){.msb,.msb-shk{display:none;animation:none}}`;
const msbEnsureCss = () => {
  if (typeof document === 'undefined' || document.getElementById('msb-css')) return;
  const el = document.createElement('style');
  el.id = 'msb-css';
  el.textContent = MSB_CSS;
  document.head.appendChild(el);
};
const MsbSprite = ({
  k,
  size,
  at,
  d,
  r = 0,
  x = 0,
  y = 0,
  loop = false
}) => {
  const sh = MSB_SHEETS[k];
  if (!sh) return null;
  const w = Math.round(size);
  const h = Math.round(size * sh.h / sh.w);
  const fd = loop ? Math.max(320, sh.n * 55) : d;
  return React.createElement("i", {
    "data-msbfx": k,
    className: loop ? 'loop' : undefined,
    style: {
      left: Math.round(x - w / 2),
      top: Math.round(y - h / 2),
      width: w,
      height: h,
      '--n': sh.n,
      '--r': `${r}deg`,
      '--at': `${Math.round(at)}ms`,
      '--d': `${Math.round(d)}ms`,
      '--fd': `${Math.round(fd)}ms`
    }
  }, React.createElement("img", {
    src: sh.src,
    alt: "",
    draggable: false
  }));
};
function MsbHit({
  e,
  x,
  motionKind,
  rank,
  at,
  fin
}) {
  if (!e || !e.hit) return null;
  msbEnsureCss();
  const kd = msbKindOf(motionKind, e.kind, e.name);
  const K = MSB_KIND[kd] || MSB_KIND.strike;
  const rk = Math.max(1, Math.min(5, Number(rank) || 1));
  const h = msbHash(`${e.move || e.name}|${kd}`);
  const vary = (n, m) => (h >>> n) % m;
  const U = [92, 104, 118, 136, 160][rk - 1];
  const dir = e.side === 'B' ? -1 : 1;
  const out = [];
  const g = e.guarded ? 0.6 : 1;
  const rot = vary(0, 40) - 20;
  out.push(React.createElement("i", {
    key: "g",
    className: "glow",
    style: {
      width: U * 2.3,
      height: U * 2.3,
      marginLeft: -U * 1.15,
      marginTop: -U * 1.15,
      '--c': K.col,
      '--a': (0.16 + rk * 0.05 + (e.crit ? 0.08 : 0)).toFixed(2),
      '--at': `${at}ms`,
      '--d': `${380 + rk * 40}ms`
    }
  }));
  const S = (key, p) => out.push(React.createElement(MsbSprite, _extends({
    key: key,
    k: K.s
  }, p)));
  if (kd === 'slash') {
    const base = 10 + vary(3, 50);
    const n = rk >= 4 ? 3 : rk >= 2 ? 2 : 1;
    [0, 62, -34].slice(0, n).forEach((a, j) => S(`s${j}`, {
      size: U * 1.2 * g * (j ? 0.92 : 1),
      at: at - 20 + j * 55,
      d: 170,
      r: base + a
    }));
    [0, 62].slice(0, n >= 2 ? 2 : 1).forEach((a, j) => out.push(React.createElement("i", {
      key: `sl${j}`,
      className: "slit",
      style: {
        width: U * 1.6,
        marginLeft: -U * 0.8,
        marginTop: -2,
        '--c': K.col,
        '--r': `${base + a - 90}deg`,
        '--at': `${at - 30 + j * 55}ms`,
        '--d': '200ms'
      }
    })));
  } else if (kd === 'fire' || kd === 'thunder' || kd === 'dark' || kd === 'water') {
    S('a', {
      size: U * 1.25 * g,
      at: at - 15,
      d: kd === 'thunder' ? 320 : 420,
      r: rot
    });
    if (rk >= 3) S('b', {
      size: U * 0.85 * g,
      at: at + 110,
      d: 340,
      r: -rot * 1.5,
      x: dir * U * (0.18 + vary(6, 10) / 50),
      y: -U * 0.22
    });
    if (rk >= 5) S('c', {
      size: U * 0.9,
      at: at + 230,
      d: 360,
      r: rot + 40,
      x: -dir * U * 0.25,
      y: U * 0.05
    });
  } else if (kd === 'holy') {
    S('a', {
      size: U * 1.2,
      at: at - 30,
      d: 520,
      y: -U * 0.25
    });
    if (rk >= 3) S('b', {
      size: U * 0.8,
      at: at + 80,
      d: 420,
      x: dir * U * 0.3,
      y: -U * 0.1,
      r: 8
    });
  } else {
    if (rk >= 2) S('a', {
      size: U * 0.6 * g,
      at: at - 40,
      d: 220,
      r: rot - 15,
      x: -dir * U * 0.14,
      y: -U * 0.12
    });
    S('b', {
      size: U * 1.15 * g,
      at: at + (rk >= 2 ? 40 : 0),
      d: 330,
      r: rot
    });
    if (rk >= 4) S('c', {
      size: U * 0.8,
      at: at + 170,
      d: 320,
      r: rot + 30,
      x: dir * U * 0.22,
      y: -U * 0.2
    });
  }
  const rings = rk >= 5 ? 3 : rk >= 4 ? 2 : rk >= 2 ? 1 : 0;
  for (let j = 0; j < rings; j += 1) out.push(React.createElement("i", {
    key: `r${j}`,
    className: "ring",
    style: {
      width: U * 0.8,
      height: U * 0.8,
      marginLeft: -U * 0.4,
      marginTop: -U * 0.4,
      '--c': j === 1 ? K.c2 : K.col,
      '--bw': `${Math.max(2, 5 - j)}px`,
      '--s': (1.8 + j * 0.7 + rk * 0.1).toFixed(2),
      '--at': `${at + j * 90}ms`,
      '--d': `${420 + j * 110}ms`
    }
  }));
  if (rk >= 5 || fin) out.push(React.createElement("i", {
    key: "w",
    className: "wave",
    style: {
      width: U * 3.4,
      height: U * 0.9,
      marginLeft: -U * 1.7,
      marginTop: U * 0.35,
      '--c': K.col,
      '--at': `${at + 40}ms`,
      '--d': '640ms'
    }
  }));
  if (rk >= 3 && (kd === 'strike' || kd === 'slash')) out.push(React.createElement("i", {
    key: "l",
    className: "lines",
    style: {
      width: U * 2.2,
      height: U * 2.2,
      marginLeft: -U * 1.1,
      marginTop: -U * 1.1,
      '--c': K.c2,
      '--r': `${rot}deg`,
      '--at': `${at}ms`,
      '--d': '300ms'
    }
  }));
  const np = 3 + rk * 2;
  for (let j = 0; j < np; j += 1) {
    const a = (j / np * 360 + vary(9, 30)) * Math.PI / 180;
    const r = U * (0.55 + (j * 7 + vary(12, 5)) % 5 * 0.14);
    let dx = Math.cos(a) * r;
    let dy = Math.sin(a) * r;
    if (K.p === 'rise') {
      dx *= 0.55;
      dy = -Math.abs(dy) - U * 0.35;
    } else if (K.p === 'fall') {
      dx *= 0.8;
      dy = Math.abs(dy) * 0.6 + U * 0.1;
    } else dx += dir * U * 0.15;
    out.push(React.createElement("i", {
      key: `p${j}`,
      className: "pt",
      style: {
        '--c': K.col,
        '--c2': j % 3 ? K.c2 : '#fff',
        '--z': `${4 + j % 3 * 2}px`,
        '--dx': `${Math.round(dx)}px`,
        '--dy': `${Math.round(dy)}px`,
        '--at': `${at + 20 + j % 4 * 18}ms`,
        '--d': `${460 + j % 3 * 90}ms`
      }
    }));
  }
  return React.createElement("div", {
    className: "msa-hx msb",
    style: {
      left: `${x * 100}%`
    },
    "aria-hidden": "true",
    "data-msb-hit": kd,
    "data-msb-rank": rk
  }, out);
}
function MsbCharge({
  e,
  x,
  motionKind,
  rank,
  at,
  dur
}) {
  if (!e || !(rank >= 4) || !(dur > 120)) return null;
  msbEnsureCss();
  const K = MSB_KIND[msbKindOf(motionKind, e.kind, e.name)] || MSB_KIND.strike;
  const U = rank >= 5 ? 130 : 110;
  const out = [];
  out.push(React.createElement(MsbSprite, {
    key: "sr",
    k: "spark-rise",
    size: U * 1.3,
    at: at,
    d: dur + 120,
    y: -U * 0.2,
    loop: true
  }));
  const n = rank >= 5 ? 12 : 8;
  for (let j = 0; j < n; j += 1) {
    const a = j / n * Math.PI * 2;
    const r = U * (0.9 + j % 3 * 0.25);
    out.push(React.createElement("i", {
      key: `i${j}`,
      className: "in",
      style: {
        '--c': K.col,
        '--c2': K.c2,
        '--dx': `${Math.round(Math.cos(a) * r)}px`,
        '--dy': `${Math.round(Math.sin(a) * r)}px`,
        '--at': `${Math.round(at + j % 4 * (dur / 8))}ms`,
        '--d': `${Math.round(Math.max(260, dur * 0.55))}ms`
      }
    }));
  }
  return React.createElement("div", {
    className: "msa-hx msb",
    style: {
      left: `${x * 100}%`
    },
    "aria-hidden": "true",
    "data-msb-charge": rank
  }, out);
}
function MsbKo({
  x
}) {
  msbEnsureCss();
  const U = 150;
  return React.createElement("div", {
    className: "msa-hx msb",
    style: {
      left: `${x * 100}%`
    },
    "aria-hidden": "true",
    "data-msb-ko": "1"
  }, React.createElement("i", {
    className: "glow",
    style: {
      width: U * 2.2,
      height: U * 2.2,
      marginLeft: -U * 1.1,
      marginTop: -U * 1.1,
      '--c': '#fbbf24',
      '--a': '.4',
      '--at': '60ms',
      '--d': '600ms'
    }
  }), React.createElement(MsbSprite, {
    k: "toon-star",
    size: U * 1.4,
    at: 40,
    d: 560,
    r: 8
  }), React.createElement("i", {
    className: "ring",
    style: {
      width: U * 0.7,
      height: U * 0.7,
      marginLeft: -U * 0.35,
      marginTop: -U * 0.35,
      '--c': '#fef08a',
      '--bw': '5px',
      '--s': '2.6',
      '--at': '60ms',
      '--d': '560ms'
    }
  }), React.createElement("i", {
    className: "ring",
    style: {
      width: U * 0.7,
      height: U * 0.7,
      marginLeft: -U * 0.35,
      marginTop: -U * 0.35,
      '--c': '#fb923c',
      '--bw': '3px',
      '--s': '3.4',
      '--at': '180ms',
      '--d': '640ms'
    }
  }), React.createElement("i", {
    className: "wave",
    style: {
      width: U * 3.2,
      height: U * 0.8,
      marginLeft: -U * 1.6,
      marginTop: U * 0.35,
      '--c': '#fbbf24',
      '--at': '80ms',
      '--d': '700ms'
    }
  }));
}
const msbAxFx = (aid, {
  short,
  sm,
  kdMs,
  first
} = {}) => {
  if (!msbActive() || short) return null;
  msbEnsureCss();
  msbPreload();
  const noshk = msbOpt().shake ? '' : ' noshk';
  if (aid === 'kiki') {
    const kd = Number(kdMs) || 450;
    const layer = React.createElement("div", {
      className: "msb",
      style: {
        left: '34%',
        top: '62%'
      },
      "aria-hidden": "true",
      "data-msb-ax": "kiki"
    }, React.createElement(MsbSprite, {
      k: "flame-swirl",
      size: sm ? 200 : 250,
      at: kd - 40,
      d: 620
    }), React.createElement(MsbSprite, {
      k: "toon-star",
      size: sm ? 150 : 190,
      at: kd,
      d: 360,
      r: 14
    }), React.createElement("i", {
      className: "ring",
      style: {
        width: 90,
        height: 90,
        marginLeft: -45,
        marginTop: -45,
        '--c': '#fb923c',
        '--bw': '5px',
        '--s': '3',
        '--at': `${kd + 30}ms`,
        '--d': '560ms'
      }
    }));
    return {
      cls: ` msb-on${noshk}`,
      layer,
      sounds: [['kikiCharge', 0], ['kikiHit', kd]]
    };
  }
  const n = sm ? 12 : 18;
  const cols = ['#f472b6', '#fde047', '#67e8f9', '#a78bfa'];
  const dots = Array.from({
    length: n
  }, (_, i) => {
    const a = i / n * Math.PI * 2 + i % 2 * 0.2;
    const r = (sm ? 80 : 110) + i % 3 * 36;
    return React.createElement("i", {
      key: `d${i}`,
      className: "dot",
      style: {
        left: '68%',
        top: '52%',
        '--c': cols[i % cols.length],
        '--dx': `${Math.round(Math.cos(a) * r)}px`,
        '--dy': `${Math.round(Math.sin(a) * r * 0.8)}px`,
        '--at': `${0.3 + i % 5 * 0.07}s`,
        '--d': `${0.8 + i % 4 * 0.12}s`
      }
    });
  });
  const layer = React.createElement(React.Fragment, null, React.createElement("div", {
    className: "msb",
    style: {
      left: '68%',
      top: '50%'
    },
    "aria-hidden": "true",
    "data-msb-ax": "mua"
  }, React.createElement(MsbSprite, {
    k: "sparkle-pink",
    size: sm ? 150 : 190,
    at: 300,
    d: 520
  }), React.createElement(MsbSprite, {
    k: "sparkle-pink",
    size: sm ? 100 : 130,
    at: 560,
    d: 460,
    x: -70,
    y: -60,
    r: 30
  }), React.createElement(MsbSprite, {
    k: "sparkle-cyan",
    size: sm ? 100 : 130,
    at: first ? 1400 : 760,
    d: 460,
    x: 60,
    y: 40,
    r: -20
  })), dots);
  return {
    cls: ` msb-on${noshk}`,
    layer,
    sounds: first ? [['cheer', 0], ['magicS', 1400]] : [['cheer', 0]]
  };
};
function useMsbAxSound(list) {
  React.useEffect(() => {
    if (!Array.isArray(list) || !list.length) return undefined;
    if (typeof SuccessSound !== 'undefined' && SuccessSound && typeof SuccessSound.isActive === 'function' && !SuccessSound.isActive() && !(typeof window !== 'undefined' && window.__mhMonsucFxRenewPreview)) return undefined;
    const timers = [];
    list.forEach(([k, ms]) => msbSe(k, ms, timers));
    return () => timers.forEach(clearTimeout);
  }, []);
}
const MSX_AX_LINES = Object.freeze({
  mua: Object.freeze({
    cut: 'いっけぇー!',
    cut3a: 'すぅー…はぁー…。いっけぇー!',
    cut3b: 'お守りパワー! いっけぇー!',
    voice: '両手を口にあてて…いっけぇー!',
    first: 'エールがたまったら、ここぞってときに全力で声援するね! まぢで伸びるから!',
    ready: 'エール満タン! いつでも声援いけるよ!',
    stop: 'うぅ…いまはちょっと声が出ないかも。休んだり遊んだりして、元気になったらまたためよ',
    ep1: '{mon}の好きなこと、分かってきた! 声援にも気持ちがのりそう!',
    ep2: '張り切りすぎは注意…だけど、そのぶんエールはいっぱい!',
    ep3: 'お守り(深呼吸)のおかげで、声援がもっと届く気がする!',
    end4: '最後の声援、ちゃんと届いたよね…! {mon}、ありがと!'
  }),
  kiki: Object.freeze({
    cut: '一撃だけ、でつ',
    first: '体力が満ちてるときなら、一本に全部のせられまつ。そのあとは、ちゃんと休みましょ',
    ready: '体力、満ちてまつ。一撃、いけまつ',
    short: '一撃は、体力が満ちてから…でつ。いまは休みましょ',
    rest: '次の一撃のために、今日は休みましょ',
    ep1: 'あの岩を思い出しまつ。一撃の重さが、少し変わりまつた',
    ep2: '攻めも守りも、一本にのせるやり方がありまつ',
    ep3: 'もう、ためらいまつん。押し切りまつ',
    end4: 'あの岩の続き…ちゃんと、割れまつた'
  }),
  atsu: Object.freeze({
    cut: '型ってのは、崩してナンボだろ笑',
    cutFirst: '見とけよ。型ってのは、崩してナンボだ笑',
    cutCall: '約束の1枚だ。全員で行くぞ!'
  })
});
const MSX_AX_SCN = Object.freeze({
  mua: Object.freeze({
    cut: 'turn.aid.mua.cheer',
    voice: 'turn.aid.mua.fx.voice',
    cut3a: 'turn.aid.mua.fx.breath',
    cut3b: 'turn.aid.mua.fx.omamori',
    first: 'turn.aid.mua.first',
    ready: 'turn.aid.mua.gain',
    stop: 'turn.aid.mua.nogain',
    intro: 'turn.aid.mua.intro'
  }),
  atsu: Object.freeze({
    cut: 'scn.atsu.arr.kime',
    cutFirst: 'scn.atsu.arr.kime.first',
    cutCall: 'scn.atsu.arr.kime.call'
  }),
  kiki: Object.freeze({
    cut: 'turn.aid.kiki.cut',
    first: 'turn.aid.kiki.pick',
    ready: 'turn.aid.kiki.pick',
    short: 'turn.aid.kiki.lowhp',
    rest: 'turn.aid.kiki.rest',
    intro: 'turn.aid.kiki.intro'
  })
});
const msxAxLine = (ctx, aid, key) => {
  const sc = (MSX_AX_SCN[aid] || {})[key];
  for (const scene of [sc, `ax3.${aid}.${key}`]) {
    if (!scene) continue;
    const got = typeof msxPickLine === 'function' ? msxPickLine(ctx || {}, scene, {
      who: aid
    }) : null;
    if (got && got.t) return got.t;
  }
  const t = (MSX_AX_LINES[aid] || {})[key] || '';
  return typeof msxFill === 'function' ? msxFill(t, ctx || {}) : t;
};
const MSX_AX_NAME = Object.freeze({
  mua: Object.freeze({
    ico: '✨',
    name: 'キラキラ声援',
    short: '声援',
    mark: '声援',
    col: '#f472b6'
  }),
  kiki: Object.freeze({
    ico: '🔥',
    name: '一撃入魂',
    short: '一撃',
    mark: '入魂',
    col: '#ef4444'
  })
});
const msxAxOn = s => !!(s && s.ax3 && typeof s.ax3 === 'object' && MSX_AX_NAME[s.aid]);
const msxAxLookOn = s => {
  try {
    return typeof msxAidLookCur !== 'undefined' && !!msxAidLookCur && !!s && msxAidLookCur === s.aid;
  } catch (_) {
    return false;
  }
};
const msxAxShort = () => typeof msxTfxOpt === 'function' ? msxTfxOpt().lite : typeof msxFxCalm === 'function' && msxFxCalm();
const msxAxMs = o => msxAxShort() ? 400 : o && o.ax && o.ax.first ? 2500 : 1200;
const msxAxStage = s => {
  const c = s && s.ax3 && typeof s.ax3.c === 'string' ? s.ax3.c.charAt(2) : '';
  return c === 'a' ? 'ep3a' : c === 'b' ? 'ep3b' : 'pre';
};
const MSX_AX_CSS = `
.msx .msx-axchip{background:linear-gradient(90deg,#831843,#db2777);border-color:#fbcfe8}
.msx .msx-axchip.kiki{background:linear-gradient(90deg,#450a0a,#b91c1c);border-color:#fecaca}
.msx .msx-axchip.dim{opacity:.72;filter:saturate(.5)}
.msx .msx-axchip.rdy{box-shadow:0 0 0 1px #fff,0 0 10px #f9a8d4;animation:msxAxPulse 1.4s ease-in-out infinite}
.msx .msx-axchip.kiki.rdy{box-shadow:0 0 0 1px #fff,0 0 10px #f87171}
.msx .msx-axtg{min-width:96px;flex:0 0 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;border-radius:12px;border:2px solid #f9a8d4;background:#3b0a24;color:#fce7f3;font-weight:900;font-size:13px;line-height:1.15;padding:4px 8px;min-height:44px}
.msx .msx-axtg small{font-size:10px;font-weight:700;opacity:.9}
.msx .msx-axtg.kiki{border-color:#fca5a5;background:#3a0808;color:#fee2e2}
.msx .msx-axtg.on{background:linear-gradient(135deg,#db2777,#f59e0b);color:#fff;border-color:#fff;box-shadow:0 0 12px #f9a8d4}
.msx .msx-axtg.kiki.on{background:linear-gradient(135deg,#7f1d1d,#ef4444);box-shadow:0 0 12px #f87171}
.msx .msx-axtg:disabled{opacity:.5;filter:grayscale(.6)}
.msx .msx-ax{position:absolute;inset:0;z-index:30;overflow:hidden;cursor:pointer;contain:layout paint}
.msx .msx-ax .bg{position:absolute;inset:0;background:radial-gradient(circle at 70% 46%,#fdf2f8ee,#f472b6bb 38%,#831843ee);animation:msxAxIn .25s ease-out both}
.msx .msx-ax .rays{position:absolute;left:70%;top:52%;width:150vmax;height:150vmax;margin:-75vmax 0 0 -75vmax;background:repeating-conic-gradient(from 0deg,#fff6 0deg 9deg,#fff0 9deg 22deg);-webkit-mask:radial-gradient(circle,#000 8%,#0000 42%);mask:radial-gradient(circle,#000 8%,#0000 42%);animation:msxAxIn .3s ease-out both,msxAxSpin 6s linear infinite;will-change:transform}
.msx .msx-ax .band{position:absolute;left:-10%;right:-10%;top:10%;height:20%;transform:rotate(-8deg);background:repeating-linear-gradient(90deg,#f472b6 0 18px,#fde047 18px 36px,#67e8f9 36px 54px);opacity:.88;animation:msxAxBand .5s ease-out both;box-shadow:0 0 0 3px #fff,0 6px 0 3px #9d174d55}
.msx .msx-ax .band b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:900;color:#fff;-webkit-text-stroke:5px #9d174d;paint-order:stroke fill;letter-spacing:2px;text-shadow:0 3px 0 #9d174d;white-space:nowrap}
.msx .msx-ax .who{position:absolute;right:-4%;bottom:0;width:62%;height:78%;overflow:hidden;animation:msxAxSlide .38s cubic-bezier(.2,1.4,.4,1) both}
.msx .msx-ax .who img{position:absolute;left:0;top:0;width:100%;height:190%;object-fit:contain;object-position:center top;filter:drop-shadow(0 6px 8px #0007)}
.msx .msx-ax.mua .who img{filter:drop-shadow(0 0 6px #fff) drop-shadow(0 0 14px #f9a8d4);animation:msxAxHop .42s .38s ease-in-out 3 both;transform-origin:50% 60%}
.msx .msx-ax .bub{position:absolute;left:5%;top:40%;max-width:60%;background:#fff;color:#9d174d;border:3px solid #9d174d;border-radius:18px;padding:8px 12px;font-size:24px;font-weight:900;line-height:1.2;animation:msxAxPop .3s .18s cubic-bezier(.2,1.6,.4,1) both;box-shadow:0 4px 0 #9d174d;z-index:2}
.msx .msx-ax .bub small{display:block;font-size:12px;font-weight:700;color:#831843;margin-top:4px}
.msx .msx-ax .prop{position:absolute;right:36%;top:31%;font-size:40px;z-index:3;animation:msxAxPop .3s .1s both,msxAxShout .3s .4s ease-in-out 3;transform-origin:70% 60%}
.msx .msx-ax .prop.glow{filter:drop-shadow(0 0 10px #fde047)}
.msx .msx-ax .wave{position:absolute;right:calc(36% + 30px);top:calc(31% + 2px);width:46px;height:46px;border-radius:50%;border:4px solid #fff;border-right-color:#0000;border-bottom-color:#0000;transform:rotate(-45deg);filter:drop-shadow(0 0 4px #f472b6);opacity:0;animation:msxAxWave .7s var(--wd,.4s) ease-out both;z-index:2}
.msx .msx-ax .tw{position:absolute;font-style:normal;line-height:1;color:#fff;text-shadow:0 0 6px #fde047,0 0 12px #f472b6;opacity:0;animation:msxAxTw var(--td,1s) var(--tl,0s) ease-out both;will-change:transform,opacity}
.msx .msx-ax .cf{position:absolute;top:-8%;width:8px;height:12px;border-radius:2px;animation:msxAxFall 1.2s linear both}
.msx .msx-ax.kiki .bg{background:#000;opacity:.9;animation:msxAxDark .22s ease-out both}
.msx .msx-ax.kiki .shk{position:absolute;inset:-12px;animation:msxAxShake .36s var(--kd,.45s) linear both}
.msx .msx-ax.kiki .aura{position:absolute;left:-6%;bottom:-6%;width:66%;height:86%;border-radius:50% 50% 40% 40%;background:radial-gradient(ellipse at 50% 70%,#fde047cc,#f97316aa 30%,#dc262666 55%,#0000 72%);filter:blur(2px);opacity:0;animation:msxAxAura var(--kd,.45s) ease-in both,msxAxFlick .18s var(--kd,.45s) ease-in-out infinite alternate;transform-origin:50% 100%}
.msx .msx-ax.kiki .emb{position:absolute;bottom:4%;width:6px;height:6px;border-radius:50%;background:#fdba74;box-shadow:0 0 6px #f97316,0 0 10px #dc2626;opacity:0;animation:msxAxEmber .9s var(--ed,0s) ease-out infinite;will-change:transform,opacity}
.msx .msx-ax.kiki .lines{position:absolute;inset:-30%;background:repeating-conic-gradient(from 0deg at 50% 50%,#fff0 0deg 7deg,#fff 7deg 8deg,#fff0 8deg 15deg);opacity:0;animation:msxAxLines .5s var(--kd,.45s) ease-out both;-webkit-mask:radial-gradient(circle,#0000 22%,#000 48%);mask:radial-gradient(circle,#0000 22%,#000 48%)}
.msx .msx-ax.kiki .flash{position:absolute;inset:0;background:radial-gradient(circle at 34% 62%,#fff,#fde68a 40%,#fff 70%);opacity:0;animation:msxAxFlash .3s var(--kd,.45s) ease-out both}
.msx .msx-ax.kiki .burst{position:absolute;left:34%;top:62%;width:120%;aspect-ratio:1;margin-left:-60%;margin-top:-60%;background:conic-gradient(from 10deg,#fde047,#f97316,#dc2626,#fde047,#f97316,#dc2626,#fde047);clip-path:polygon(50% 0,57% 36%,85% 15%,64% 43%,100% 50%,64% 57%,85% 85%,57% 64%,50% 100%,43% 64%,15% 85%,36% 57%,0 50%,36% 43%,15% 15%,43% 36%);opacity:0;animation:msxAxBurst .5s var(--kd,.45s) cubic-bezier(.1,.9,.3,1) both}
.msx .msx-ax.kiki .ring{position:absolute;left:34%;top:62%;width:60px;height:60px;margin:-30px 0 0 -30px;border-radius:50%;border:6px solid #fff;box-shadow:0 0 14px #f97316,inset 0 0 10px #f97316;opacity:0;animation:msxAxRing .55s var(--kd,.45s) ease-out both}
.msx .msx-ax.kiki .who{left:-6%;right:auto;filter:brightness(.15);animation:msxAxKiki .5s var(--kd,.45s) ease-out both}
.msx .msx-ax.kiki .who img{filter:drop-shadow(0 0 3px #fff) drop-shadow(0 0 12px #ef4444)}
.msx .msx-ax.kiki .dots{position:absolute;left:0;right:0;top:44%;text-align:center;color:#e5e7eb;font-size:22px;font-weight:700;letter-spacing:6px;animation:msxAxDots var(--kd,.45s) linear both;z-index:2}
.msx .msx-ax.kiki .dots{animation-fill-mode:forwards}
.msx .msx-ax.kiki .bub{left:auto;right:5%;top:auto;bottom:6%;color:#7f1d1d;border-color:#7f1d1d;box-shadow:0 4px 0 #7f1d1d;animation-delay:var(--kd,.45s)}
.msx .msx-ax.kiki .big{position:absolute;left:0;right:0;top:9%;text-align:center;font-size:44px;font-weight:900;color:#fff;-webkit-text-stroke:6px #7f1d1d;paint-order:stroke fill;text-shadow:0 4px 0 #7f1d1d,0 0 18px #f87171;animation:msxAxHit .4s var(--kd,.45s) cubic-bezier(.2,1.6,.4,1) both;white-space:nowrap;z-index:2}
.msx .msx-ax.sm .band b{font-size:26px;-webkit-text-stroke:4px #9d174d}
.msx .msx-ax.sm .bub{top:34%;max-width:62%;font-size:17px;padding:5px 9px;border-radius:14px;border-width:2px}
.msx .msx-ax.sm .bub small{font-size:10px;margin-top:2px;line-height:1.25}
.msx .msx-ax.sm .prop{font-size:28px;top:auto;bottom:3%;right:3%}
.msx .msx-ax.sm .wave{display:none}
.msx .msx-ax.kiki.sm .big{font-size:32px;-webkit-text-stroke:5px #7f1d1d;top:5%}
.msx .msx-ax.kiki.sm .bub{top:auto;bottom:4%;max-width:60%}
.msx .msx-ax.short .band,.msx .msx-ax.short .who,.msx .msx-ax.short .cf,.msx .msx-ax.short .lines,.msx .msx-ax.short .dots,.msx .msx-ax.short .prop,.msx .msx-ax.short .rays,.msx .msx-ax.short .tw,.msx .msx-ax.short .wave,.msx .msx-ax.short .aura,.msx .msx-ax.short .emb,.msx .msx-ax.short .burst,.msx .msx-ax.short .ring{display:none}
.msx .msx-ax.short{--kd:0s}
.msx .msx-ax.short .shk{animation:none}
.msx .msx-axres{position:absolute;right:6px;top:44px;z-index:6;padding:3px 10px;border-radius:999px;font-weight:900;font-size:14px;color:#422006;background:linear-gradient(135deg,#fde047,#f59e0b);border:2px solid #fff;box-shadow:0 0 10px #fde047}
.msx .v-log b.gu.ax{color:#c2410c;background:linear-gradient(transparent 55%,#fde68a 55%);padding:0 2px}
.msx .v-log .msx-axmul{margin-left:6px;padding:0 6px;border-radius:6px;background:#f59e0b;color:#fff;font-size:11px;font-weight:900}
.msx .msx-ax.atsu .bg{background-color:#1c1410;background-image:linear-gradient(#fb923c33 1px,#0000 1px),linear-gradient(90deg,#fb923c33 1px,#0000 1px);background-size:22px 22px;animation:msxAxIn .2s ease-out both,msxAxGrid .8s linear infinite}
.msx .msx-ax.atsu .run{position:absolute;inset:0;background:repeating-linear-gradient(100deg,#0000 0 46px,#fdba7455 46px 49px,#0000 49px 120px);animation:msxAxRun .5s linear infinite;opacity:.8}
.msx .msx-ax.atsu .band{background:repeating-linear-gradient(90deg,#c2410c 0 22px,#1c1410 22px 26px);box-shadow:0 0 0 3px #fde68a,0 6px 0 3px #7c2d1255}
.msx .msx-ax.atsu .band b{-webkit-text-stroke:5px #7c2d12;text-shadow:0 3px 0 #7c2d12}
.msx .msx-ax.atsu .who img{filter:drop-shadow(0 6px 8px #0008) drop-shadow(0 0 10px #fb923c)}
.msx .msx-ax.atsu .bub{top:32%;max-width:58%;color:#7c2d12;border-color:#7c2d12;box-shadow:0 4px 0 #7c2d12;font-size:20px}
.msx .msx-ax.atsu .bub small{color:#9a3412}
.msx .msx-ax.atsu .cards{position:absolute;left:4%;right:30%;bottom:5%;display:flex;gap:6px;align-items:flex-end;z-index:3}
.msx .msx-ax.atsu .cd{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:1px;padding:6px 2px 5px;border-radius:12px;background:#fffbeb;border:2px solid #7c2d12;box-shadow:0 4px 0 #7c2d12;color:#7c2d12;font-weight:900;line-height:1.15;opacity:0;animation:msxAxStamp .32s var(--cd,.45s) cubic-bezier(.2,1.6,.4,1) both}
.msx .msx-ax.atsu .cd .ic{font-size:20px}
.msx .msx-ax.atsu .cd b{font-size:13px;white-space:nowrap}
.msx .msx-ax.atsu .cd small{font-size:11px;font-weight:800;color:#c2410c}
.msx .msx-ax.atsu .cd i{position:absolute;margin:-14px 0 0 -30px;width:20px;height:20px;border-radius:50%;background:#c2410c;color:#fff;font-style:normal;font-size:11px;line-height:20px;text-align:center}
.msx .msx-ax.atsu .cd{position:relative}
.msx .msx-ax.atsu .side{position:absolute;left:4%;bottom:calc(5% + 78px);display:flex;gap:6px;z-index:3;opacity:0;animation:msxAxIn .25s var(--cd3,.85s) ease-out both}
.msx .msx-ax.atsu .side span{display:inline-flex;align-items:center;gap:4px;padding:2px 8px 2px 2px;border-radius:999px;background:#1c1410ee;border:1px solid #fdba74;color:#fff;font-size:11px;font-weight:800;white-space:nowrap}
.msx .msx-ax.atsu .side img{width:28px;height:28px;border-radius:50%;object-fit:cover;background:#fff2}
.msx .msx-ax.atsu .side i{display:inline-block;width:14px;height:6px;border-radius:2px;background:var(--bc);border:1px solid #0008}
.msx .msx-ax.atsu .call{position:absolute;right:36%;bottom:24%;width:76px;height:76px;z-index:4;opacity:0;animation:msxAxJump .4s var(--cd3,.85s) cubic-bezier(.2,1.6,.4,1) both}
.msx .msx-ax.atsu .call img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 4px 6px #0008)}
.msx .msx-ax.atsu .pips{position:absolute;right:4%;top:4%;z-index:4;display:flex;gap:2px;font-size:18px;color:#fde047;text-shadow:0 2px 0 #7c2d12}
.msx .msx-ax.atsu .pips .gone{animation:msxAxGone .4s var(--cd3,.85s) ease-in both}
.msx .msx-ax.atsu .pips .off{color:#57534e}
.msx .msx-ax.atsu.sm .band{top:3%;height:17%}
.msx .msx-ax.atsu.sm .band b{font-size:22px;-webkit-text-stroke:4px #7c2d12}
.msx .msx-ax.atsu.sm .bub{font-size:13px;top:25%;max-width:56%;padding:4px 8px}
.msx .msx-ax.atsu.sm .cards{left:3%;right:3%;bottom:4%;gap:4px}
.msx .msx-ax.atsu.sm .cd{flex-direction:row;justify-content:center;gap:3px;padding:4px 2px;border-radius:8px}
.msx .msx-ax.atsu.sm .cd .ic{font-size:13px}
.msx .msx-ax.atsu.sm .cd b{font-size:11px}
.msx .msx-ax.atsu.sm .cd small{font-size:10px}
.msx .msx-ax.atsu.sm .cd i{display:none}
.msx .msx-ax.atsu.sm .side{display:none}
.msx .msx-ax.atsu.sm .pips{font-size:14px}
.msx .msx-ax.atsu.short .run,.msx .msx-ax.atsu.short .side,.msx .msx-ax.atsu.short .call{display:none}
.msx .msx-ax.atsu.short .cd,.msx .msx-ax.atsu.short .pips .gone{animation:none;opacity:1}
.msx .msx-ax.atsu.short .cards{right:4%}
@keyframes msxAxGrid{to{background-position:0 22px,22px 0}}
@keyframes msxAxRun{from{background-position:0 0}to{background-position:-120px 0}}
@keyframes msxAxStamp{0%{opacity:0;transform:scale(1.8) rotate(-8deg)}100%{opacity:1;transform:none}}
@keyframes msxAxJump{0%{opacity:0;transform:translate(60px,40px) scale(.4)}100%{opacity:1;transform:none}}
@keyframes msxAxGone{0%{opacity:1;transform:none}100%{opacity:.25;transform:scale(.6)}}
@media (prefers-reduced-motion: reduce){.msx .msx-ax.atsu .bg,.msx .msx-ax.atsu .run{animation:none}}
@media (max-width:359px){.msx .msx-axchip .v-chip-sub{display:none}.msx .msx-axtg{min-width:72px;font-size:12px}}
@keyframes msxAxPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
@keyframes msxAxIn{from{opacity:0}to{opacity:1}}
@keyframes msxAxBand{from{transform:rotate(-8deg) translateX(-110%)}to{transform:rotate(-8deg)}}
@keyframes msxAxSlide{from{transform:translateX(110%)}to{transform:none}}
@keyframes msxAxPop{from{opacity:0;transform:scale(.3)}to{opacity:1;transform:none}}
@keyframes msxAxFall{from{transform:translateY(0) rotate(0)}to{transform:translateY(130vh) rotate(720deg)}}
@keyframes msxAxDark{from{opacity:0}to{opacity:.88}}
@keyframes msxAxLines{0%{opacity:0;transform:scale(1.6)}30%{opacity:.95}100%{opacity:.55;transform:scale(1)}}
@keyframes msxAxFlash{0%{opacity:.9}100%{opacity:0}}
@keyframes msxAxKiki{0%{filter:brightness(.15);transform:translateX(-30%)}100%{filter:brightness(1);transform:none}}
@keyframes msxAxDots{0%{opacity:0}30%{opacity:1}85%{opacity:1}100%{opacity:0}}
@keyframes msxAxHit{from{opacity:0;transform:scale(2.4)}to{opacity:1;transform:none}}
@keyframes msxAxSpin{to{transform:rotate(360deg)}}
@keyframes msxAxHop{0%,100%{transform:none}40%{transform:translateY(-6%) rotate(-2deg)}70%{transform:translateY(1%) rotate(1deg)}}
@keyframes msxAxShout{0%,100%{transform:none}50%{transform:scale(1.18) rotate(-10deg)}}
@keyframes msxAxWave{0%{opacity:.95;transform:translateX(0) rotate(-45deg) scale(.5)}100%{opacity:0;transform:translateX(-44px) rotate(-45deg) scale(1.7)}}
@keyframes msxAxTw{0%{opacity:0;transform:translate(0,0) scale(.2) rotate(0)}25%{opacity:1;transform:translate(calc(var(--tx,0px)*.4),calc(var(--ty,0px)*.4)) scale(1.15) rotate(40deg)}100%{opacity:0;transform:translate(var(--tx,0px),var(--ty,0px)) scale(.6) rotate(140deg)}}
@keyframes msxAxShake{0%{transform:translate(0,0)}15%{transform:translate(-10px,6px)}30%{transform:translate(9px,-7px)}45%{transform:translate(-7px,-4px)}60%{transform:translate(6px,5px)}75%{transform:translate(-3px,2px)}100%{transform:none}}
@keyframes msxAxAura{0%{opacity:0;transform:scale(.6,.4)}100%{opacity:.95;transform:scale(1.05,1.1)}}
@keyframes msxAxFlick{from{filter:blur(2px) brightness(1)}to{filter:blur(3px) brightness(1.35)}}
@keyframes msxAxEmber{0%{opacity:0;transform:translate(0,0) scale(1)}20%{opacity:1}100%{opacity:0;transform:translate(var(--ex,0px),-170px) scale(.3)}}
@keyframes msxAxBurst{0%{opacity:1;transform:scale(.1) rotate(0)}60%{opacity:.95}100%{opacity:0;transform:scale(1) rotate(25deg)}}
@keyframes msxAxRing{0%{opacity:1;transform:scale(.3)}100%{opacity:0;transform:scale(5)}}
@media (prefers-reduced-motion: reduce){.msx .msx-ax *{animation-duration:.01s !important;animation-delay:0s !important;animation-iteration-count:1 !important}}
`;
let msxAxCssDone = false;
const msxAxEnsureCss = () => {
  if (typeof msxAxPreload === 'function') msxAxPreload();
  if (msxAxCssDone || typeof document === 'undefined') return;
  msxAxCssDone = true;
  const el = document.createElement('style');
  el.setAttribute('data-msx-ax-css', '1');
  el.textContent = MSX_AX_CSS;
  document.head.appendChild(el);
};
const msxAxCan = s => {
  try {
    const SUC = msxSuc && msxSuc.SUC;
    return SUC && typeof SUC.ax3Can === 'function' ? SUC.ax3Can(s) : null;
  } catch (_) {
    return null;
  }
};
function MsxAxChip({
  s
}) {
  if (!msxAxOn(s) || msxAxLookOn(s)) return null;
  msxAxEnsureCss();
  const can = msxAxCan(s);
  const N = MSX_AX_NAME[s.aid];
  let small = false;
  try {
    small = typeof window !== 'undefined' && (window.innerWidth < 360 || window.innerHeight < 640);
  } catch (_) {
    small = false;
  }
  if (small) {
    if (s.aid === 'mua') return React.createElement("span", {
      className: `v-chip msx-axchip${can && can.ok ? ' rdy' : ''}${Number(s.stress) >= 60 ? ' dim' : ''}`,
      "data-msx-ax-chip": "mua"
    }, "📣 ", Math.round(Number(s.ax3.e) || 0), can && can.ok ? ' ✨' : '');
    return React.createElement("span", {
      className: `v-chip msx-axchip kiki${can && can.ok ? ' rdy' : ' dim'}`,
      "data-msx-ax-chip": "kiki"
    }, "🔥", can && can.ok ? ' いけまつ' : '');
  }
  if (s.aid === 'mua') {
    const e = Number.isFinite(Number(s.ax3.e)) ? Math.round(Number(s.ax3.e)) : 0;
    const need = can && can.need ? can.need : 5;
    const stop = Number(s.stress) >= 60;
    return React.createElement("span", {
      className: `v-chip msx-axchip${can && can.ok ? ' rdy' : ''}${stop ? ' dim' : ''}`,
      "data-msx-ax-chip": "mua"
    }, "📣 エール ", e, React.createElement("small", {
      className: "v-chip-sub"
    }, stop ? 'ストレスが高くて、いまはたまらない' : can && can.ok ? `${N.ico} ${N.name}ができる` : `あと${Math.max(0, need - e)}で ${N.name}`));
  }
  const line = can && can.line ? can.line : 90;
  return React.createElement("span", {
    className: `v-chip msx-axchip kiki${can && can.ok ? ' rdy' : ' dim'}`,
    "data-msx-ax-chip": "kiki"
  }, N.ico, " ", N.name, React.createElement("small", {
    className: "v-chip-sub"
  }, can && can.ok ? 'いま使える' : `体力${line}から`));
}
function MsxAxToggle({
  s,
  pv,
  on,
  set
}) {
  if (!msxAxOn(s)) return null;
  msxAxEnsureCss();
  const N = MSX_AX_NAME[s.aid];
  const can = pv && pv.ax ? pv.ax : msxAxCan(s);
  const ok = !!(can && can.ok);
  const sub = s.aid === 'mua' ? `エール ${Math.round(Number(s.ax3.e) || 0)}/${can && can.need ? can.need : 5}` : ok ? `伸び ×${pv && pv.ax && pv.ax.mul ? pv.ax.mul : 2.4}` : `体力${can && can.line ? can.line : 90}から`;
  const face = typeof msxFace === 'function' ? msxFace(s.aid, 'normal') : null;
  const Stamp = typeof StampToggle === 'function' ? StampToggle : null;
  if (!Stamp) return React.createElement("button", {
    type: "button",
    className: "msx-axtg",
    disabled: !ok,
    "aria-pressed": !!(on && ok),
    onClick: () => set(!on),
    "data-msx-ax-toggle": s.aid
  }, N.name, React.createElement("small", null, sub));
  return React.createElement(Stamp, {
    on: !!(on && ok),
    onChange: v => set(!!v),
    disabled: !ok,
    label: N.name,
    sub: sub,
    mark: N.mark,
    icon: face && typeof GameIcon === 'function' ? React.createElement(GameIcon, {
      src: face,
      size: 28,
      round: true
    }) : null,
    "data-msx-ax-toggle": s.aid
  });
}
const MSX_AX_FILE = Object.freeze({
  shimmer: Object.freeze({
    src: 'audio/se-xmas-love-shimmer.mp3',
    db: 3
  }),
  heavy: Object.freeze({
    src: 'audio/se-xmas-fall-heavy.mp3',
    db: -8
  })
});
const MSX_AX_SND = Object.freeze({
  mua: Object.freeze([['file', 'shimmer', 0], ['se', 'actTagSpark', 380]]),
  muaFirst: Object.freeze([['file', 'shimmer', 0], ['se', 'actTagSpark', 380], ['se', 'actTagSpark', 1500]]),
  kiki: Object.freeze([['swell', '', 0], ['file', 'heavy', 'kd'], ['se', 'actGreatBoom', 'kd']]),
  atsu: Object.freeze([['se', 'actTagSpark', 'kd'], ['se', 'actTagSpark', 'kd2'], ['se', 'actGreatBoom', 'kd3']])
});
let msxAxPreloaded = false;
const msxAxPreload = () => {
  if (msxAxPreloaded) return;
  try {
    if (SuccessSound.preloadFiles(Object.values(MSX_AX_FILE).map(f => f.src))) msxAxPreloaded = true;
  } catch (_) {}
};
const msxAxSwell = (ctx, out, sec) => {
  const t = ctx.currentTime + 0.02;
  const end = t + Math.max(0.3, sec);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(1.6, end - 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, end + 0.06);
  g.connect(out);
  const o1 = ctx.createOscillator();
  o1.type = 'sawtooth';
  o1.frequency.setValueAtTime(70, t);
  o1.frequency.exponentialRampToValueAtTime(260, end);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(300, t);
  lp.frequency.exponentialRampToValueAtTime(2400, end);
  const o1g = ctx.createGain();
  o1g.gain.value = 0.3;
  o1.connect(lp).connect(o1g).connect(g);
  const len = Math.ceil(ctx.sampleRate * (end - t + 0.1));
  const nb = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = nb.getChannelData(0);
  let seed = 7;
  for (let i = 0; i < len; i += 1) {
    seed = seed * 16807 % 2147483647;
    d[i] = seed / 2147483647 * 2 - 1;
  }
  const ns = ctx.createBufferSource();
  ns.buffer = nb;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 1.2;
  bp.frequency.setValueAtTime(400, t);
  bp.frequency.exponentialRampToValueAtTime(3200, end);
  const ng = ctx.createGain();
  ng.gain.value = 0.45;
  ns.connect(bp).connect(ng).connect(g);
  o1.start(t);
  ns.start(t);
  o1.stop(end + 0.1);
  ns.stop(end + 0.1);
  return () => {
    try {
      const n = ctx.currentTime;
      g.gain.cancelScheduledValues(n);
      g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), n);
      g.gain.exponentialRampToValueAtTime(0.0001, n + 0.12);
      o1.stop(n + 0.15);
      ns.stop(n + 0.15);
    } catch (_) {}
  };
};
const msxAxUseSound = (key, kdMs) => {
  React.useEffect(() => {
    const list = MSX_AX_SND[key];
    if (!list || typeof SuccessSound === 'undefined' || !SuccessSound.isActive()) return undefined;
    let gone = false;
    const timers = [];
    const stops = [];
    const at = w => w === 'kd' ? kdMs : w === 'kd2' ? kdMs * 1.4 : w === 'kd3' ? kdMs * 1.8 : Number(w) || 0;
    list.forEach(([kind, id, w]) => {
      const fire = () => {
        if (gone) return;
        try {
          if (kind === 'se') {
            SuccessSound.se(id);
            return;
          }
          if (kind === 'file' && MSX_AX_FILE[id]) {
            const f = MSX_AX_FILE[id];
            SuccessSound.seFileHandle(f.src, f.db ? {
              db: f.db
            } : undefined).then(h => {
              if (!h) return;
              if (gone) h.stop(0.3);else stops.push(() => h.stop(0.3));
            }).catch(() => {});
          } else if (kind === 'swell') {
            SuccessSound.synthOut().then(o => {
              if (!o || !o.ctx || !o.out || gone) return;
              stops.push(msxAxSwell(o.ctx, o.out, kdMs / 1000));
            }).catch(() => {});
          }
        } catch (_) {}
      };
      const ms = Math.max(0, at(w));
      if (ms > 0) timers.push(setTimeout(fire, ms));else fire();
    });
    return () => {
      gone = true;
      timers.forEach(clearTimeout);
      stops.forEach(f => {
        try {
          f();
        } catch (_) {}
      });
    };
  }, []);
};
function MsxAxCutin({
  run,
  o,
  ctx,
  onDone
}) {
  msxAxEnsureCss();
  const s = run.s;
  const aid = s.aid;
  const arrOnly = aid === 'atsu' && o && o.arrange && !o.ax;
  const ms = arrOnly ? msxAxShort() ? 400 : Number(s.arrN) === 1 ? 2500 : 1200 : msxAxMs(o);
  const short = ms <= 400;
  const done = React.useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };
  React.useEffect(() => {
    const id = setTimeout(finish, ms);
    return () => clearTimeout(id);
  }, []);
  const first = arrOnly ? Number(s.arrN) === 1 : !!(o && o.ax && o.ax.first);
  const kdMs = arrOnly ? first && !short ? 600 : 300 : first && !short ? 900 : 450;
  let sm0 = false;
  try {
    sm0 = typeof window !== 'undefined' && (window.innerWidth < 360 || window.innerHeight < 640);
  } catch (_) {
    sm0 = false;
  }
  const rn = !arrOnly && typeof msbAxFx === 'function' ? msbAxFx(aid, {
    short,
    sm: sm0,
    kdMs: first && !short ? 900 : 450,
    first
  }) : null;
  msxAxUseSound(short || rn ? '' : arrOnly ? 'atsu' : aid === 'kiki' ? 'kiki' : first ? 'muaFirst' : 'mua', kdMs);
  if (typeof useMsbAxSound === 'function') useMsbAxSound(rn ? rn.sounds : null);
  let sm = false;
  try {
    sm = typeof window !== 'undefined' && (window.innerWidth < 360 || window.innerHeight < 640);
  } catch (_) {
    sm = false;
  }
  const mul = o && o.ax && o.ax.mul ? o.ax.mul : aid === 'mua' ? 1.5 : 2.4;
  const body = typeof msxBody === 'function' ? msxBody(aid, aid === 'kiki' ? 'angry' : 'excited') : '';
  const n = c => Array.from({
    length: c
  }, (_, i) => i);
  if (arrOnly) return React.createElement(MsxAxAtsuCut, {
    s: s,
    o: o,
    ctx: ctx,
    first: first,
    short: short,
    sm: sm,
    kdMs: kdMs,
    finish: finish
  });
  if (aid === 'kiki') {
    const kStyle = first && !short ? {
      '--kd': '.9s'
    } : undefined;
    return React.createElement("div", {
      className: `msx-ax kiki${short ? ' short' : ''}${sm ? ' sm' : ''}${rn ? rn.cls : ''}`,
      onClick: finish,
      "data-msx-ax-cut": "kiki",
      style: kStyle
    }, React.createElement("span", {
      className: "bg"
    }), React.createElement("div", {
      className: "shk"
    }, React.createElement("span", {
      className: "aura",
      "aria-hidden": "true"
    }), short ? null : n(sm ? 7 : 10).map(i => React.createElement("i", {
      key: i,
      className: "emb",
      "aria-hidden": "true",
      style: {
        left: `${4 + i * 23 % 52}%`,
        '--ed': `${i % 5 * 0.16}s`,
        '--ex': `${i * 37 % 60 - 30}px`
      }
    })), React.createElement("span", {
      className: "lines",
      "aria-hidden": "true"
    }), React.createElement("span", {
      className: "burst",
      "aria-hidden": "true"
    }), React.createElement("span", {
      className: "ring",
      "aria-hidden": "true"
    }), body ? React.createElement("div", {
      className: "who"
    }, React.createElement("img", {
      src: body,
      alt: ""
    })) : null, rn ? rn.layer : null, React.createElement("span", {
      className: "flash",
      "aria-hidden": "true"
    }), React.createElement("div", {
      className: "big"
    }, rn ? '一撃入魂' : '🔥 一撃入魂')), React.createElement("span", {
      className: "dots",
      "aria-hidden": "true"
    }, "……"), React.createElement("div", {
      className: "bub"
    }, "一撃だけ、でつ", React.createElement("small", null, "上がる能力全ての伸び ×", mul)));
  }
  const st = msxAxStage(s);
  const cols = ['#f472b6', '#fde047', '#67e8f9', '#a78bfa', '#fb7185', '#34d399'];
  const tw = ['✨', '★', '✦', '♥', '✨', '★'];
  const twN = sm ? 10 : 16;
  return React.createElement("div", {
    className: `msx-ax mua${short ? ' short' : ''}${sm ? ' sm' : ''}${rn ? rn.cls : ''}`,
    onClick: finish,
    "data-msx-ax-cut": "mua"
  }, React.createElement("span", {
    className: "bg"
  }), React.createElement("span", {
    className: "rays",
    "aria-hidden": "true"
  }), React.createElement("div", {
    className: "band"
  }, React.createElement("b", null, rn ? 'キラキラ声援!' : '✨ キラキラ声援!'), rn ? React.createElement("span", {
    className: "sweep",
    "aria-hidden": "true"
  }) : null), body ? React.createElement("div", {
    className: "who"
  }, React.createElement("img", {
    src: body,
    alt: ""
  })) : null, rn ? rn.layer : null, short || rn ? null : n(twN).map(i => {
    const a = i / twN * Math.PI * 2;
    const r = 90 + i % 3 * 40;
    return React.createElement("i", {
      key: `t${i}`,
      className: "tw",
      "aria-hidden": "true",
      style: {
        left: '68%',
        top: '52%',
        fontSize: `${14 + i % 4 * 5}px`,
        color: i % 6 === 3 ? '#fb7185' : undefined,
        '--tx': `${Math.round(Math.cos(a) * r)}px`,
        '--ty': `${Math.round(Math.sin(a) * r * 0.8)}px`,
        '--tl': `${0.3 + i % 5 * 0.12}s`,
        '--td': `${0.8 + i % 4 * 0.15}s`
      }
    }, tw[i % tw.length]);
  }), rn ? st === 'ep3b' ? React.createElement("span", {
    className: "orb",
    "aria-hidden": "true"
  }) : null : React.createElement("span", {
    className: `prop${st === 'ep3b' ? ' glow' : ''}`,
    "aria-hidden": "true"
  }, st === 'ep3b' ? '🧿' : '📣'), short || st === 'ep3b' ? null : n(3).map(i => React.createElement("span", {
    key: `w${i}`,
    className: "wave",
    "aria-hidden": "true",
    style: {
      '--wd': `${0.4 + i * 0.22}s`
    }
  })), React.createElement("div", {
    className: "bub"
  }, "いっけぇー!", React.createElement("small", null, "伸び ×", mul, "・ストレスが増えない・失敗しにくい")), short ? null : n(sm ? 12 : 18).map(i => React.createElement("i", {
    key: i,
    className: "cf",
    style: {
      left: `${i * 37 % 100}%`,
      background: cols[i % cols.length],
      animationDelay: `${i % 7 * 0.08}s`,
      animationDuration: `${0.9 + i % 5 * 0.15}s`
    }
  })));
}
function MsxAxAtsuCut({
  s,
  o,
  ctx,
  first,
  short,
  sm,
  kdMs,
  finish
}) {
  const SUC = msxSuc && msxSuc.SUC;
  const A = SUC && SUC.ARRANGE ? SUC.ARRANGE : {
    max: 3,
    shares: [1, 0.35, 0.15]
  };
  const st = o.arrange && Array.isArray(o.arrange.stats) ? o.arrange.stats : [];
  const call = o.arrange && Number.isInteger(o.arrange.call) && s.team[o.arrange.call] ? s.team[o.arrange.call] : null;
  const left = SUC && typeof SUC.arrLeft === 'function' ? SUC.arrLeft(s) : 0;
  const body = typeof msxBody === 'function' ? msxBody('atsu', 'happy') : '';
  const kime = msxAxLine(ctx, 'atsu', call ? 'cutCall' : first ? 'cutFirst' : 'cut');
  const nm = k => typeof MSX_STAT_NAME !== 'undefined' ? MSX_STAT_NAME[k] : k;
  const ic = k => typeof MSX_STAT_ICON !== 'undefined' ? MSX_STAT_ICON[k] : '';
  const step = kdMs / 1000;
  const cd = j => `${(step * (1 + j * 0.4)).toFixed(2)}s`;
  const d = SUC && typeof SUC.dscOf === 'function' ? SUC.dscOf(s) : null;
  const side = [];
  if (d && typeof msxDscBelt === 'function') {
    [[1, d.i, d.lv, d.tk], ...(d.d2 ? [[2, d.d2.i, d.d2.lv, d.d2.tk]] : [])].forEach(([w, i, lv, tk]) => {
      if (lv < 3 || !s.team[i]) return;
      const b = msxDscBelt(w, lv);
      side.push(React.createElement("span", {
        key: `d${w}`,
        "data-msx-ax-dsc": w
      }, React.createElement("img", {
        src: msxMonImg(s.team[i].species),
        alt: ""
      }), React.createElement("i", {
        style: {
          '--bc': b.c
        },
        "aria-hidden": "true"
      }), b.star ? '★' : '', b.title));
      const key = Array.isArray(s.team[i].top) ? s.team[i].top[0] : null;
      if (tk > 0 && typeof MSX_DSC_TECH !== 'undefined' && MSX_DSC_TECH[key]) side.push(React.createElement("span", {
        key: `t${w}`,
        "data-msx-ax-tech": key
      }, "🥋 ", MSX_DSC_TECH[key].n));
    });
  }
  return React.createElement("div", {
    className: `msx-ax atsu${short ? ' short' : ''}${sm ? ' sm' : ''}`,
    onClick: finish,
    "data-msx-ax-cut": "atsu",
    "data-msx-arr-cut": true,
    style: {
      '--cd3': cd(2)
    }
  }, React.createElement("span", {
    className: "bg"
  }), React.createElement("span", {
    className: "run",
    "aria-hidden": "true"
  }), React.createElement("div", {
    className: "band"
  }, React.createElement("b", null, "🔀 あつ流アレンジ!")), body ? React.createElement("div", {
    className: "who"
  }, React.createElement("img", {
    src: body,
    alt: ""
  })) : null, React.createElement("div", {
    className: "bub"
  }, kime, React.createElement("small", null, "上がる能力を組み替え")), React.createElement("div", {
    className: "pips",
    "aria-label": `残り${left}回`
  }, Array.from({
    length: A.max
  }, (_, j) => React.createElement("span", {
    key: j,
    className: j < left ? '' : j === left ? 'gone' : 'off'
  }, "★"))), side.length ? React.createElement("div", {
    className: "side"
  }, side) : null, call ? React.createElement("div", {
    className: "call",
    "data-msx-ax-call": true
  }, React.createElement("img", {
    src: msxMonImg(call.species),
    alt: ""
  })) : null, React.createElement("div", {
    className: "cards"
  }, st.map((k, j) => React.createElement("div", {
    key: k,
    className: "cd",
    style: {
      '--cd': cd(j)
    },
    "data-msx-ax-card": k
  }, React.createElement("i", null, j + 1), React.createElement("span", {
    className: "ic",
    "aria-hidden": "true"
  }, ic(k)), React.createElement("b", null, nm(k)), React.createElement("small", null, "×", A.shares[j])))));
}
const msxAxAfterSay = (ctx, s, o) => {
  if (s && s.aid === 'atsu' && o && o.arrange && !o.ax && typeof msxArrLine === 'function' && typeof msxArrCutId === 'function') {
    const l = msxArrLine(ctx, msxArrCutId(o.card && Array.isArray(o.card.members) ? o.card.members.length : 0, Number.isInteger(o.arrange.call)));
    return l && l.t ? {
      t: l.t,
      e: 'happy'
    } : null;
  }
  if (!msxAxOn(s) || !o || !o.ax) return null;
  const aid = s.aid;
  const st = msxAxStage(s);
  const first = !!o.ax.first;
  let main = '';
  if (aid === 'kiki') main = msxAxLine(ctx, aid, 'cut');else main = msxAxLine(ctx, aid, st === 'ep3a' ? 'cut3a' : st === 'ep3b' ? 'cut3b' : (s.ax3 && Number.isFinite(Number(s.ax3.n)) ? Number(s.ax3.n) : 1) % 2 === 0 ? 'voice' : 'cut');
  const fl = first ? msxAxLine(ctx, aid, 'first') : '';
  const t = [main, fl].filter(Boolean).join(' ');
  return t ? {
    t,
    e: aid === 'kiki' ? 'angry' : 'excited'
  } : null;
};
function MsxAxResTag({
  o
}) {
  if (!o || !o.ax || !MSX_AX_NAME[o.ax.kind === 'yell' ? 'mua' : 'kiki']) return null;
  msxAxEnsureCss();
  const N = MSX_AX_NAME[o.ax.kind === 'yell' ? 'mua' : 'kiki'];
  return React.createElement("div", {
    className: "msx-axres msx-pop",
    "data-msx-ax-res": true
  }, N.ico, " ", N.short, " ×", o.ax.mul);
}
function MsxAxStory({
  s,
  picked,
  ep,
  ctx
}) {
  if (!msxAxOn(s) || !picked) return null;
  const aid = s.aid;
  const N = MSX_AX_NAME[aid];
  const end = picked.ax3End === aid;
  const key = end ? 'end4' : Number.isInteger(ep) && ep >= 1 && ep <= 3 ? `ep${ep}` : null;
  if (!key) return null;
  const c = picked.axc === 'a' || picked.axc === 'b' ? picked.axc : '';
  const byC = c && !end && typeof msxPickLine === 'function' ? msxPickLine(ctx || {}, `ax3.${aid}.${key}.${c}`, {
    who: aid
  }) : null;
  if (key === 'ep1') {
    const se = typeof msxSuc !== 'undefined' && msxSuc ? msxSuc.script : null;
    let ev = null;
    try {
      ev = se && typeof se.event === 'function' ? se.event(MSX_AX_SCN[aid].intro, {
        ...(ctx || {}),
        aid
      }) : null;
    } catch (_) {
      ev = null;
    }
    if (ev && ev.lines && ev.lines.length) return React.createElement("div", {
      className: "v-log",
      "data-msx-ax-story": "intro"
    }, N.ico, " ", React.createElement("b", {
      className: "ga"
    }, msxAidName(aid), "の", N.name), ev.lines.map((l, i) => React.createElement("div", {
      key: i
    }, "「", l.t, "」")));
  }
  const t = byC && byC.t ? byC.t : msxAxLine(ctx, aid, key);
  return t ? React.createElement("div", {
    className: "v-log",
    "data-msx-ax-story": key
  }, N.ico, " ", React.createElement("b", {
    className: "ga"
  }, msxAidName(aid)), "「", t, "」", end && aid === 'mua' ? React.createElement(React.Fragment, null, React.createElement("br", null), React.createElement("small", null, "エールが届いて、全部の能力が少し上がった")) : null) : null;
}
const msxAxCareSay = (ctx, s, o) => {
  if (!msxAxOn(s) || !o) return null;
  if (s.aid === 'mua' && o.ax3) {
    const got = o.ax3.earn > 0;
    return {
      say: {
        t: msxAxLine(ctx, 'mua', got ? 'ready' : 'stop'),
        e: got ? 'happy' : 'troubled'
      },
      note: got ? `📣 エール +${o.ax3.earn}(いま ${o.ax3.e})` : '📣 ストレスが高くて、エールがたまらなかった'
    };
  }
  if (s.aid === 'kiki' && o.kind === 'rest') return {
    say: {
      t: msxAxLine(ctx, 'kiki', 'rest'),
      e: 'happy'
    },
    note: null
  };
  return null;
};
if (typeof MSX_AIDX_UI !== 'undefined' && MSX_AIDX_UI && typeof MSX_AIDX_UI === 'object') {
  MSX_AIDX_UI.mua = {
    gauge: s => {
      if (!msxAxOn(s) || s.aid !== 'mua') return null;
      msxAxPreload();
      const can = msxAxCan(s);
      const need = can && can.need ? can.need : 5;
      const e = Math.round(Number(s.ax3.e) || 0);
      let small = false;
      try {
        small = typeof window !== 'undefined' && (window.innerWidth < 360 || window.innerHeight < 640);
      } catch (_) {
        small = false;
      }
      return {
        kind: small ? 'bar' : 'pips',
        n: Math.min(e, need),
        max: need,
        label: 'エール',
        ready: e >= need,
        note: e >= need ? e > need ? `いけるよ!(${e})` : 'いけるよ!' : Number(s.stress) >= 60 ? 'いまはたまらない' : `あと${need - e}`
      };
    }
  };
  MSX_AIDX_UI.kiki = {
    gauge: s => {
      if (!msxAxOn(s) || s.aid !== 'kiki') return null;
      msxAxPreload();
      const can = msxAxCan(s);
      const line = can && Number.isFinite(can.line) ? can.line : 90;
      const hp = Math.round(Number(s.hp) || 0);
      const mx = Math.max(1, Math.round(Number(s.hpMax) || 100));
      return {
        kind: 'bar',
        n: hp,
        max: mx,
        label: '入魂',
        line: Math.min(1, line / mx),
        ready: hp >= line,
        note: hp >= line ? 'いけまつ' : `あと${line - hp}`
      };
    }
  };
}
const MSX_IFX_KIND = Object.freeze({
  heal: {
    c1: '#4ade80',
    c2: '#bbf7d0',
    pt: ['➕', '✨', '💚'],
    se: 'itemHeal',
    word: '体力が回復!'
  },
  calm: {
    c1: '#67e8f9',
    c2: '#cffafe',
    pt: ['🌿', '✨', '💧'],
    se: 'itemHeal',
    word: 'すっきり!'
  },
  fruit: {
    c1: '#fb923c',
    c2: '#fed7aa',
    pt: ['💥', '✨', '🔥'],
    se: 'itemBuff',
    word: '力がみなぎる!'
  },
  elixir: {
    c1: '#a78bfa',
    c2: '#ede9fe',
    pt: ['🫧', '✨', '🫧'],
    se: 'itemBuff',
    word: '技のひらめきが冴える!'
  },
  star: {
    c1: '#facc15',
    c2: '#fef9c3',
    pt: ['⭐', '✨', '🌟'],
    se: 'itemBuff',
    word: 'キラキラ輝く!'
  },
  bond: {
    c1: '#f472b6',
    c2: '#fce7f3',
    pt: ['💗', '✨', '💞'],
    se: 'itemBond',
    word: '気持ちが通じた!'
  },
  box: {
    c1: '#d97706',
    c2: '#fde68a',
    pt: ['🎁', '✨', '🎉'],
    se: 'itemBox',
    word: '中身が出てきた!'
  },
  loupe: {
    c1: '#818cf8',
    c2: '#e0e7ff',
    pt: ['🔍', '✨', '💡'],
    se: 'itemBuff',
    word: '準備ばっちり!'
  },
  max: {
    c1: '#f87171',
    c2: '#fecaca',
    pt: ['🍑', '✨', '💪'],
    se: 'itemHeal',
    word: 'おなかいっぱい!'
  }
});
const MSX_IFX_ELIXIR = Object.freeze([['#ef4444', '零'], ['#f97316', '近'], ['#22c55e', '中'], ['#6366f1', '遠']]);
const msxIfxCalm = () => typeof msxFxCalm === 'function' && msxFxCalm();
const msxIfxNum = x => Number.isFinite(Number(x)) ? Number(x) : 0;
function msxItemFxOf(key, s0, s1) {
  const SUC = typeof msxSuc !== 'undefined' && msxSuc ? msxSuc.SUC : null;
  const it = SUC && SUC.ITEMS && SUC.ITEMS[key] || {};
  const FX = SUC && SUC.ITEM_FX || {
    fruit: 1.5,
    pop: 1.5,
    elixir: 20
  };
  const chips = [];
  const buffs = [];
  const a = s0 || {};
  const b = s1 || {};
  const d = k => Math.round(msxIfxNum(b[k]) - msxIfxNum(a[k]));
  if (d('hpMax')) chips.push({
    t: '❤️ 体力の最大値',
    v: d('hpMax')
  });
  if (d('hp')) chips.push({
    t: '❤️ 体力',
    v: d('hp')
  });
  if (d('stress')) chips.push({
    t: '💢 ストレス',
    v: d('stress'),
    good: d('stress') < 0
  });
  if (d('ama')) chips.push({
    t: '💗 甘え度',
    v: d('ama')
  });
  if (d('fear')) chips.push({
    t: '😨 恐れ度',
    v: d('fear')
  });
  const cured = Object.keys(a.yosu || {}).filter(k => a.yosu[k] && !(b.yosu || {})[k]);
  const yName = typeof MSX_YOSU_NAME !== 'undefined' ? MSX_YOSU_NAME : {};
  cured.forEach(k => chips.push({
    t: `🩺「${yName[k] || k}」が治った`,
    v: null
  }));
  if (it.gives) Object.entries(it.gives).forEach(([k, n]) => {
    const nm = SUC && SUC.ITEMS && SUC.ITEMS[k] && SUC.ITEMS[k].name || k;
    chips.push({
      t: `🎁 ${nm}`,
      v: n,
      unit: '個'
    });
  });
  if (it.fruit) buffs.push(`このターンのトレーニングで、${typeof MSX_STAT_NAME !== 'undefined' && MSX_STAT_NAME[it.fruit] || it.fruit}の伸び ×${FX.fruit}`);
  if (Number.isInteger(it.elixir)) buffs.push(`このターンの修行で、${(MSX_IFX_ELIXIR[it.elixir] || [])[1] || ''}の間合いの技を覚える率 +${FX.elixir}`);
  if (it.popTurn) buffs.push(`このターンだけ、人気の上がり ×${FX.pop}`);
  if (it.issaSure) buffs.push('このターン、博士の実験が必ず成功する');
  if (it.hpFull && !d('hp')) chips.push({
    t: '❤️ 体力はもう満タン',
    v: null
  });
  if (it.cure && !cured.length) chips.push({
    t: '🩺 悪いようすは無かった',
    v: null
  });
  const kind = it.fruit ? 'fruit' : Number.isInteger(it.elixir) ? 'elixir' : it.popTurn ? 'star' : it.gives ? 'box' : it.issaSure ? 'loupe' : it.ama || it.fear || it.loyal ? 'bond' : it.hpMax ? 'max' : it.stress && !it.hp && !it.hpFull ? 'calm' : 'heal';
  const K = {
    ...MSX_IFX_KIND[kind]
  };
  if (kind === 'elixir' && MSX_IFX_ELIXIR[it.elixir]) {
    K.c1 = MSX_IFX_ELIXIR[it.elixir][0];
  }
  if (!chips.length && !buffs.length) chips.push({
    t: '変化なし',
    v: null
  });
  return {
    kind,
    K,
    chips,
    buffs
  };
}
const MSX_IFX_CSS = `
.msx .msx-ifx{position:absolute;inset:0;z-index:20;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:10px;cursor:pointer;background:radial-gradient(circle at 50% 42%,var(--c1a),#0f0d24e6 62%);animation:msxIfxIn .25s ease-out both}
.msx .msx-ifx .ifx-rays{position:absolute;inset:-40%;pointer-events:none;background:repeating-conic-gradient(from 0deg at 50% 50%,var(--c1b) 0 8deg,#0000 8deg 18deg);animation:msxIfxSpin 9s linear infinite;opacity:.6}
.msx .msx-ifx .ifx-st{position:relative;width:min(220px,60%);aspect-ratio:1/1;flex:none}
.msx .msx-ifx .ifx-st .ifx-mon{position:absolute;left:50%;bottom:0;height:88%;width:84%;display:block;transform:translateX(-50%);filter:drop-shadow(0 6px 4px #0008);animation:msxIfxMon .6s cubic-bezier(.2,1.4,.4,1) .55s both}
.msx .msx-ifx .ifx-st .glow{position:absolute;inset:6%;border-radius:50%;background:radial-gradient(var(--c2),var(--c1a) 45%,transparent 70%);opacity:0;animation:msxIfxGlow .9s ease-out .5s both}
.msx .msx-ifx .ifx-st .ring{position:absolute;left:50%;top:55%;width:100%;height:100%;border-radius:50%;border:5px solid var(--c1);box-shadow:0 0 18px var(--c1);opacity:0;transform:translate(-50%,-50%) scale(.2);animation:msxIfxRing .7s ease-out .5s both}
.msx .msx-ifx .ifx-st .it{position:absolute;left:50%;top:0;font-size:54px;line-height:1;opacity:0;filter:drop-shadow(0 0 10px var(--c1)) drop-shadow(0 3px 0 #0007);animation:msxIfxItem .55s cubic-bezier(.3,0,.5,1) both}
.msx .msx-ifx .ifx-st .pt{position:absolute;left:50%;top:55%;font-style:normal;font-size:18px;opacity:0;animation:msxIfxPt 1s ease-out both;animation-delay:calc(.55s + var(--i) * .05s)}
.msx .msx-ifx .ifx-hd{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;font-weight:900;color:#fff;line-height:1.25;animation:msxIfxPop .4s cubic-bezier(.2,1.4,.4,1) .7s both}
.msx .msx-ifx .ifx-hd b{display:block;max-width:100%;font-size:min(24px,6.4vw);-webkit-text-stroke:2px #1e1a36;paint-order:stroke fill;text-shadow:0 0 12px var(--c1),0 3px 0 #1e1a36}
.msx .msx-ifx .ifx-hd small{display:block;font-size:13px;color:var(--c2);text-shadow:0 1px 0 #000}
.msx .msx-ifx .ifx-ch{position:relative;display:flex;flex-wrap:wrap;justify-content:center;gap:5px;max-width:100%}
.msx .msx-ifx .ifx-ch span{display:inline-flex;align-items:center;justify-content:center;gap:4px;background:#1e1a36;border:1.5px solid var(--c1);border-radius:99px;padding:3px 11px;font-size:12.5px;font-weight:900;color:#fff;white-space:nowrap;box-shadow:0 0 8px var(--c1a);animation:msxIfxPop .35s cubic-bezier(.2,1.4,.4,1) both;animation-delay:calc(.85s + var(--i) * .08s)}
.msx .msx-ifx .ifx-ch span em{font-style:normal;color:#fde047}
.msx .msx-ifx .ifx-ch span em.dn{color:#fca5a5}
.msx .msx-ifx .ifx-ch span em.gd{color:#86efac}
.msx .msx-ifx .ifx-bf{position:relative;max-width:100%;text-align:center;background:linear-gradient(90deg,transparent,var(--c1a) 15%,var(--c1a) 85%,transparent);border-top:1.5px solid var(--c1);border-bottom:1.5px solid var(--c1);padding:4px 16px;font-size:12.5px;font-weight:900;color:#fff;text-shadow:0 1px 0 #000;animation:msxIfxPop .4s cubic-bezier(.2,1.4,.4,1) 1s both}
.msx .msx-ifx .ifx-bf small{display:block;font-size:10.5px;color:var(--c2)}
.msx .msx-ifx .ifx-tap{position:relative;font-size:10.5px;color:#ffffffaa;animation:msxIfxPop .3s ease-out 1.4s both}
.msx .msx-ifx.calm *,.msx .msx-ifx.calm{animation:none!important}
.msx .msx-ifx.calm .ifx-st .it{opacity:1;transform:translate(-50%,-10%) scale(.7)}
.msx .msx-ifx.calm .ifx-st .glow{opacity:1}
@keyframes msxIfxIn{from{opacity:0}to{opacity:1}}
@keyframes msxIfxSpin{to{transform:rotate(360deg)}}
@keyframes msxIfxItem{0%{opacity:0;transform:translate(-50%,-60%) scale(1.6) rotate(-20deg)}35%{opacity:1;transform:translate(-50%,0) scale(1.1) rotate(8deg)}70%{opacity:1;transform:translate(-50%,40%) scale(.8)}100%{opacity:0;transform:translate(-50%,90%) scale(.3)}}
@keyframes msxIfxMon{0%{transform:translateX(-50%) scale(1)}35%{transform:translateX(-50%) translateY(-12%) scale(1.06)}70%{transform:translateX(-50%) scale(.97,1.03)}100%{transform:translateX(-50%) scale(1)}}
@keyframes msxIfxGlow{0%{opacity:0;transform:scale(.4)}40%{opacity:1}100%{opacity:.75;transform:scale(1)}}
@keyframes msxIfxRing{0%{opacity:1;transform:translate(-50%,-50%) scale(.2)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.3)}}
@keyframes msxIfxPt{0%{opacity:0;transform:translate(-50%,-50%) scale(.4)}25%{opacity:1}100%{opacity:0;transform:translate(calc(-50% + var(--x)),calc(-50% + var(--y))) scale(1)}}
@keyframes msxIfxPop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}
`;
let msxIfxCssDone = false;
const msxIfxEnsureCss = () => {
  if (msxIfxCssDone || typeof document === 'undefined') return;
  msxIfxCssDone = true;
  const el = document.createElement('style');
  el.setAttribute('data-msx-ifx-css', '1');
  el.textContent = MSX_IFX_CSS;
  document.head.appendChild(el);
};
const msxIfxHex = (c, a) => {
  const h = String(c || '#ffffff').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(x => x + x).join('') : h, 16);
  return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
};
function MsxItemUseFx({
  run,
  fx,
  onDone
}) {
  msxIfxEnsureCss();
  const info = React.useMemo(() => msxItemFxOf(fx.key, fx.s0, fx.s1), [fx]);
  const calm = msxIfxCalm();
  React.useEffect(() => {
    if (calm || typeof SuccessSound === 'undefined' || !SuccessSound.isActive()) return undefined;
    const ids = [['itemUse', 0], [info.K.se, 520]].map(([id, ms]) => setTimeout(() => {
      try {
        SuccessSound.se(id);
      } catch (e) {}
    }, ms));
    return () => ids.forEach(clearTimeout);
  }, [fx]);
  const K = info.K;
  const style = {
    '--c1': K.c1,
    '--c2': K.c2,
    '--c1a': msxIfxHex(K.c1, 0.45),
    '--c1b': msxIfxHex(K.c1, 0.22)
  };
  return React.createElement("div", {
    className: `msx-ifx k-${info.kind}${calm ? ' calm' : ''}`,
    style: style,
    onClick: onDone,
    "data-msx-item-fx": fx.key,
    "data-msx-item-kind": info.kind
  }, React.createElement("span", {
    className: "ifx-rays",
    "aria-hidden": "true"
  }), React.createElement("div", {
    className: "ifx-st",
    "aria-hidden": "true"
  }, React.createElement("span", {
    className: "glow"
  }), React.createElement("span", {
    className: "ring"
  }), typeof MsxMonArt === 'function' ? React.createElement(MsxMonArt, {
    run: run,
    className: "ifx-mon",
    noPeak: true
  }) : null, calm ? null : Array.from({
    length: 10
  }, (_, i) => {
    const a = i / 10 * Math.PI * 2;
    return React.createElement("i", {
      key: i,
      className: "pt",
      style: {
        '--i': i,
        '--x': `${Math.round(Math.cos(a) * 95)}px`,
        '--y': `${Math.round(Math.sin(a) * 80 - 20)}px`
      }
    }, K.pt[i % K.pt.length]);
  }), React.createElement("span", {
    className: "it"
  }, typeof msxItemIco === 'function' ? msxItemIco(fx) : fx.e)), React.createElement("div", {
    className: "ifx-hd"
  }, React.createElement("b", null, React.createElement("span", {
    style: {
      display: 'inline-block'
    }
  }, fx.name), React.createElement("span", {
    style: {
      display: 'inline-block'
    }
  }, "を使った!")), React.createElement("small", null, K.word)), React.createElement("div", {
    className: "ifx-ch",
    "data-msx-item-chips": info.chips.length
  }, info.chips.map((c, i) => React.createElement("span", {
    key: i,
    style: {
      '--i': i
    }
  }, c.t, c.v != null ? React.createElement("em", {
    className: c.good ? 'gd' : c.v < 0 ? 'dn' : ''
  }, c.v > 0 ? `+${c.v}` : `−${Math.abs(c.v)}`, c.unit || '') : null))), info.buffs.length ? React.createElement("div", {
    className: "ifx-bf",
    "data-msx-item-buff": true
  }, info.buffs.map((t, i) => React.createElement("div", {
    key: i
  }, "✨ ", t)), React.createElement("small", null, "使ったターンが終わるまで効く")) : null, React.createElement("div", {
    className: "ifx-tap"
  }, "タップで閉じる"));
}
const MSX_GFX_ROW_MS = 900;
const MSX_GFX_STAGGER = 220;
const msxGfxEase = p => 1 - Math.pow(1 - Math.max(0, Math.min(1, p)), 3);
function MsxGaugeFx({
  items,
  title = null
}) {
  const calm = typeof msxFxCalm === 'function' && msxFxCalm();
  const list = (Array.isArray(items) ? items : []).filter(it => it && Number.isFinite(it.from) && Number.isFinite(it.to) && Math.round(it.from) !== Math.round(it.to));
  const total = MSX_GFX_ROW_MS + Math.max(0, list.length - 1) * MSX_GFX_STAGGER;
  const [el, setEl] = React.useState(calm ? total : 0);
  React.useEffect(() => {
    if (calm || !list.length) {
      setEl(total);
      return undefined;
    }
    let raf = 0;
    const t0 = performance.now();
    const loop = now => {
      const e = Math.min(total, now - t0);
      setEl(e);
      if (e < total) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  const se = list.slice(0, 4).map((it, i) => [it.good === false ? 'itemUse' : 'itemHeal', i * MSX_GFX_STAGGER]);
  if (typeof msxUseTimedSe === 'function') msxUseTimedSe(calm ? [] : se, []);
  if (!list.length) return null;
  return React.createElement("div", {
    className: "v-gfx",
    "data-msx-gfx": list.length
  }, title ? React.createElement("div", {
    className: "hd2"
  }, title) : null, list.map((it, i) => {
    const p = msxGfxEase((el - i * MSX_GFX_STAGGER) / MSX_GFX_ROW_MS);
    const now = Math.round(it.from + (it.to - it.from) * p);
    const max = Math.max(1, Number(it.max) || Math.max(it.from, it.to, 1));
    const w = Math.max(0, Math.min(100, (it.from + (it.to - it.from) * p) / max * 100));
    const d = Math.round(it.to) - Math.round(it.from);
    const up = d > 0;
    const good = it.good === undefined ? up : it.good;
    const started = el - i * MSX_GFX_STAGGER > 0;
    return React.createElement("div", {
      key: it.k,
      className: `r ${it.cls || ''}${good ? ' gd' : ' bd'}`,
      "data-msx-gfx-row": it.k,
      "data-msx-gfx-to": Math.round(it.to)
    }, React.createElement("span", {
      className: "n"
    }, it.e ? React.createElement("span", {
      className: "e"
    }, it.e) : null, it.name), React.createElement("span", {
      className: "tr"
    }, React.createElement("i", {
      style: {
        width: `${w}%`
      }
    })), React.createElement("b", {
      className: "v"
    }, now.toLocaleString(), it.unit || ''), React.createElement("em", {
      className: `dl ${up ? 'up' : 'dn'}`,
      style: {
        animationDelay: `${i * MSX_GFX_STAGGER}ms`,
        visibility: started || calm ? 'visible' : 'hidden'
      }
    }, up ? `+${d.toLocaleString()}` : `−${Math.abs(d).toLocaleString()}`));
  }));
}
const msxIntroScene = aid => `scn.${aid}.start`;
function MsxRunIntro({
  run,
  ctx,
  onDone
}) {
  const s = run.s;
  if (typeof useMsxBeta === 'function') useMsxBeta();
  const [loaded, setLoaded] = useState(false);
  const [i, setI] = useState(0);
  useEffect(() => {
    let alive = true;
    Promise.resolve(typeof msxScriptLoad === 'function' ? msxScriptLoad(s.aid) : null).catch(() => null).then(() => {
      if (alive) setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, [s.aid]);
  const se = msxSuc && msxSuc.script;
  let ev = null;
  try {
    ev = loaded && se && typeof se.event === 'function' ? se.event(msxIntroScene(s.aid), {
      ...ctx,
      aid: s.aid
    }) : null;
  } catch (e) {
    ev = null;
  }
  const lines = ev && Array.isArray(ev.lines) ? ev.lines : [];
  const seenBefore = typeof msxBetaSeen === 'function' && msxBetaSeen('start');
  const finish = () => {
    if (typeof msxBetaMark === 'function') msxBetaMark('start');
    onDone();
  };
  useEffect(() => {
    if (loaded && !lines.length) onDone();
  }, [loaded, lines.length]);
  if (!loaded || !lines.length) return React.createElement(React.Fragment, null, React.createElement("style", null, MSX_INTRO_CSS), React.createElement("div", {
    className: "v-body"
  }));
  const n = Math.min(i, lines.length - 1);
  const l = lines[n];
  const last = n + 1 >= lines.length;
  const who = l.who === 'narr' ? null : l.who === 'mon' ? run.nick : msxAidName(l.who);
  const next = () => {
    if (last) finish();else setI(n + 1);
  };
  return React.createElement(React.Fragment, null, React.createElement("style", null, MSX_INTRO_CSS), React.createElement("div", {
    className: "v-body msx-intro-body"
  }, React.createElement("div", {
    className: "v-scene msx-intro",
    style: {
      flex: '1 1 0'
    },
    onClick: next,
    "data-msx-intro": n
  }, React.createElement("img", {
    className: "bg",
    src: msxSceneBg(s.turn).bg,
    alt: ""
  }), React.createElement("div", {
    className: "sh"
  }), React.createElement("div", {
    className: "gr",
    style: {
      left: '30%',
      bottom: 'calc(30% - 5px)'
    }
  }), React.createElement(MsxMonArt, {
    run: run,
    className: "mon",
    style: {
      left: '30%',
      bottom: '30%',
      height: '28%'
    },
    live: true
  }), React.createElement("img", {
    className: "msx-intro-aid",
    src: msxBody(s.aid, l.who === s.aid ? l.e || 'happy' : 'happy'),
    alt: ""
  }), React.createElement(MsxEvHead, {
    kind: "story",
    label: "ストーリー 序章",
    title: `${typeof msxScenarioOf === 'function' ? msxScenarioOf(run.scn).name : 'ヒーローへの道'}のはじまり`
  }), React.createElement("div", {
    className: "v-talk msx-intro-talk"
  }, who ? React.createElement(React.Fragment, null, React.createElement("span", {
    className: "who"
  }, who), `「${l.t}」`) : l.t, React.createElement("small", {
    className: "pg"
  }, n + 1, "/", lines.length)))), React.createElement("div", {
    className: "v-ft"
  }, seenBefore ? React.createElement("button", {
    type: "button",
    onClick: finish,
    "data-msx-intro-skip": true
  }, "スキップ ⏭") : null, React.createElement("button", {
    type: "button",
    className: "go",
    onClick: next,
    "data-msx-intro-next": true
  }, last ? '育成を始める ▶' : '次へ ▶')));
}
const MSX_INTRO_CSS = `
.msx .msx-intro{cursor:pointer}
/* 横画面: ほかの画面の2列の並べ方を使わず、場面を画面いっぱいに。文の窓は右下 */
.msx.land .v-body.msx-intro-body{display:flex;flex-direction:column}
.msx.land .msx-intro{flex:1 1 auto;min-height:0}
.msx.land .msx-intro-talk{left:auto;width:52%}
.msx.land .msx-intro-aid{right:auto;left:48%;width:30%;height:88%;bottom:0}
.msx.land .msx-intro .mon{height:60%!important;bottom:12%!important;left:24%!important}
.msx.land .msx-intro .gr{left:24%!important;bottom:calc(12% - 5px)!important}
.msx .msx-intro-aid{position:absolute;right:-6%;bottom:16%;height:66%;width:62%;object-fit:contain;object-position:right bottom;filter:drop-shadow(0 6px 4px #0008)}
.msx .msx-intro-talk{position:absolute;left:10px;right:10px;bottom:10px;z-index:3;word-break:auto-phrase}
.msx .msx-intro-talk .pg{display:block;text-align:right;font-size:10px;color:#64748b;margin-top:2px}
`;
const MSX_KI_CHAPTER = Object.freeze(['第一章', '第二章', '第三章', '第四章', '最終章']);
const MSX_KI_MS = Object.freeze([2600, 2600]);
const msxKiCalm = () => typeof msxFxCalm === 'function' && msxFxCalm();
function MsxKiShow({
  run,
  v,
  ev,
  ki,
  onDone
}) {
  msxKiEnsureCss();
  const calm = msxKiCalm();
  const P = msxSuc.core.PERIODS;
  const now = v.period.index;
  const prev = Math.max(0, now - 1);
  const [st, setSt] = React.useState(0);
  const done = React.useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };
  const step = () => {
    if (st >= 1) finish();else setSt(1);
  };
  React.useEffect(() => {
    if (calm) return undefined;
    const id = setTimeout(step, MSX_KI_MS[st] || 2600);
    return () => clearTimeout(id);
  }, [st]);
  if (typeof msxUseTimedSe === 'function') msxUseTimedSe(st === 1 ? [['kiNext', 0]] : [], [st]);
  const s = run.s;
  const fame = Number.isFinite(s.fameTotal) ? s.fameTotal : 0;
  const has = ki && ki.p === prev && Number.isFinite(ki.fame) && Number.isFinite(ki.power);
  const dFame = has ? fame - ki.fame : null;
  const dPow = has ? ev.power - ki.power : null;
  const isFinal = P[now] && P[now].key === 'final';
  const left = isFinal ? 2 : v.period.left;
  const sign = n => n >= 0 ? `+${msxFmt(n)}` : `−${msxFmt(-n)}`;
  const rungs = P.map((p, i) => ({
    i,
    name: p.key === 'final' ? 'ヒーローズファイナル' : p.name,
    gold: p.key === 'final',
    state: i < now ? 'done' : i === now ? 'next' : 'later'
  })).reverse();
  return React.createElement("div", {
    className: `v-scene msx-ki st${st}`,
    style: {
      flex: '1 1 0'
    },
    onClick: step,
    "data-msx-ki": st
  }, React.createElement("img", {
    className: "bg",
    src: msxSceneBg(s.turn).bg,
    alt: ""
  }), React.createElement("div", {
    className: "sh"
  }), React.createElement("span", {
    className: "msx-ki-dim",
    "aria-hidden": "true"
  }), s.awake ? React.createElement("span", {
    className: `msx-ki-aura k${s.awake}`,
    "aria-hidden": "true"
  }) : null, React.createElement(MsxMonArt, {
    run: run,
    className: "mon msx-ki-mon",
    style: st === 0 ? {
      bottom: '25%',
      height: '52%'
    } : {
      bottom: '2%',
      height: '62%'
    },
    live: true
  }), st === 0 ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "msx-ki-ttl",
    key: "t0"
  }, React.createElement("b", null, MSX_KI_CHAPTER[prev], " 終了"), React.createElement("span", null, P[prev].name)), React.createElement("div", {
    className: "msx-ki-sum",
    key: "s0"
  }, React.createElement("div", {
    className: "h"
  }, dFame != null ? 'この章の獲得賞金' : '獲得賞金'), React.createElement("div", {
    className: `ki-n${dFame != null ? dFame < 0 ? ' dn' : ' up' : ''}`
  }, dFame != null ? sign(dFame) : msxFmt(fame), React.createElement("small", null, "G")), React.createElement("div", {
    className: "h"
  }, dPow != null ? 'この章で伸びた総合力' : '総合力'), React.createElement("div", {
    className: `ki-n${dPow != null ? dPow < 0 ? ' dn' : ' up' : ''}`
  }, dPow != null ? sign(dPow) : msxFmt(ev.power)))) : React.createElement(React.Fragment, null, React.createElement("div", {
    className: "msx-ki-next",
    key: "t1",
    "data-msx-ki-left": left
  }, React.createElement("small", null, "NEXT")), React.createElement("div", {
    className: "msx-ki-lad",
    key: "l1"
  }, rungs.map((r, j) => React.createElement(React.Fragment, {
    key: r.i
  }, j ? React.createElement("i", {
    className: "up",
    "aria-hidden": "true"
  }, "▲") : null, React.createElement("div", {
    className: `rg ${r.state}${r.gold ? ' gold' : ''}`,
    style: {
      '--j': rungs.length - 1 - j
    }
  }, React.createElement("span", {
    className: "mk"
  }, r.state === 'done' ? '✓' : r.state === 'next' ? '▶' : ''), r.name))))), React.createElement("div", {
    className: "msx-ki-tap"
  }, "タップで次へ ▶"));
}
const MSX_KI_CSS = `
.msx .msx-ki{cursor:pointer;overflow:hidden}
.msx .msx-ki-dim{position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(180deg,rgba(15,13,36,.35),rgba(15,13,36,0) 30%,rgba(15,13,36,0) 60%,rgba(15,13,36,.55))}
.msx .msx-ki.st1 .msx-ki-dim{background:rgba(15,13,36,.55)}
.msx .msx-ki .msx-ki-mon{z-index:2;transition:bottom .4s,height .4s}
.msx .msx-ki.st1 .msx-ki-mon{opacity:.45;filter:blur(1px)}
.msx .msx-ki-aura{position:absolute;left:50%;bottom:20%;width:86%;height:66%;transform:translateX(-50%);z-index:1;border-radius:50%;background:radial-gradient(ellipse at 50% 60%,rgba(253,224,71,.55),rgba(251,146,60,.25) 45%,transparent 70%);animation:msxKiAura 1.2s ease-in-out infinite alternate;pointer-events:none}
.msx .msx-ki-aura.k2{background:radial-gradient(ellipse at 50% 60%,rgba(244,114,182,.55),rgba(96,165,250,.3) 45%,transparent 70%)}
.msx .msx-ki-ttl{position:absolute;left:0;right:0;top:5%;z-index:4;text-align:center;animation:msxKiDrop .45s cubic-bezier(.2,1.3,.4,1) both}
.msx .msx-ki-ttl b{display:inline-block;max-width:calc(100% - 16px);white-space:nowrap;font-size:min(40px,calc((100cqw - 48px) / 6.8));font-weight:900;letter-spacing:.06em;line-height:1.1;color:#fde047;-webkit-text-stroke:2px #7c2d12;paint-order:stroke fill;text-shadow:0 4px 0 #7c2d12,0 0 18px #fb923c88;padding:2px 14px;border-radius:10px;background:linear-gradient(180deg,#fff7c288,#f59e0b33);border:2px solid #fde68a}
.msx .msx-ki-ttl span{display:block;margin:6px auto 0;width:78%;font-size:15px;font-weight:900;color:#fff;background:linear-gradient(90deg,transparent,#0f0d24dd 15%,#0f0d24dd 85%,transparent);padding:3px 0}
.msx .msx-ki-sum{position:absolute;left:10px;right:10px;bottom:10px;z-index:4;background:#0f0d24e6;border:1.5px solid #64748b;border-radius:12px;padding:6px 14px 8px;animation:msxKiUp .45s ease-out .35s both}
.msx .msx-ki-sum .h{font-size:11px;font-weight:900;color:#e2e8f0;text-align:center;display:flex;align-items:center;gap:8px}
.msx .msx-ki-sum .h::before,.msx .msx-ki-sum .h::after{content:'';flex:1;border-top:1px dashed #94a3b8}
.msx .msx-ki-sum .r{margin:1px 0 3px}
.msx .msx-ki-sum .r>b{font-size:26px;color:#fff}
.msx .msx-ki-sum .r>b>em{font-size:15px}
.msx .msx-ki-sum small{font-size:.6em;margin-left:2px}
.msx .msx-ki-next{position:absolute;left:0;right:0;top:4%;z-index:4;text-align:center;color:#fde047;font-weight:900;-webkit-text-stroke:2px #7c2d12;paint-order:stroke fill;text-shadow:0 4px 0 #7c2d12;animation:msxKiDrop .45s cubic-bezier(.2,1.3,.4,1) both}
.msx .msx-ki-next small{display:block;font-size:34px;font-style:italic;letter-spacing:.08em;line-height:1}
.msx .msx-ki .msx-ki-next div{display:flex;justify-content:center;align-items:baseline;gap:8px;font-size:22px;line-height:1.1;margin-top:2px}
.msx .msx-ki .msx-ki-next div b{display:block;flex:none;width:auto;min-width:max-content;font-size:64px;line-height:1;letter-spacing:0;margin:0}
.msx .msx-ki .msx-ki-next div span{flex:none;white-space:nowrap}
/* 場面が低いとき(幅320で大きい文字など)は NEXT の字を一段小さくして、下のはしごにかからないようにする */
.msx .v-scene.msx-ki{container-type:size}
@container (max-height:330px){.msx .msx-ki .msx-ki-next small{font-size:24px}.msx .msx-ki .msx-ki-next div{font-size:17px}.msx .msx-ki .msx-ki-next div b{font-size:44px}}
.msx .msx-ki .msx-ki-next div span.tn{margin-left:10px}
.msx .msx-ki .msx-ki-next div b.nm{font-size:min(32px,8.4cqw);white-space:nowrap}
.msx .msx-ki-sum .ki-n{position:static!important;display:block;text-align:center;font-size:26px;font-weight:900;line-height:1.2;margin:1px 0 3px;color:#fff;font-variant-numeric:tabular-nums}.msx .msx-ki-sum .ki-n.up{color:#86efac}.msx .msx-ki-sum .ki-n.dn{color:#fca5a5}
.msx .msx-ki-lad{position:absolute;left:0;right:0;top:36%;z-index:4;display:flex;flex-direction:column;align-items:center;gap:1px}
.msx .msx-ki-lad .up{font-style:normal;font-size:10px;line-height:10px;color:#e2e8f0aa}
.msx .msx-ki-lad .rg{position:relative;width:62%;min-height:28px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:900;color:#e2e8f0;background:#334155e6;border:1.5px solid #64748b;border-radius:8px;text-align:center;animation:msxKiUp .35s ease-out both;animation-delay:calc(.15s + var(--j) * .08s)}
.msx .msx-ki-lad .rg .mk{position:absolute;left:10px;font-size:14px;color:#f87171}
.msx .msx-ki-lad .rg.done{opacity:.85}
.msx .msx-ki-lad .rg.next{background:#e0f2fe;color:#0f172a;border-color:#7dd3fc;box-shadow:0 0 12px #7dd3fc}
.msx .msx-ki-lad .rg.next .mk{left:-18px;color:#fde047;text-shadow:0 0 6px #000}
.msx .msx-ki-lad .rg.gold{min-height:36px;background:linear-gradient(180deg,#fde68a,#d97706);color:#3b1d05;border-color:#fef3c7;box-shadow:0 0 14px #fbbf2499}
.msx .msx-ki-lad .rg.gold.next{box-shadow:0 0 18px #fde047,0 0 4px #fff}
.msx .msx-ki-tap{position:absolute;right:10px;bottom:4px;z-index:5;font-size:11px;font-weight:900;color:#e2e8f0;padding:1px 8px;border-radius:8px;background:#0f0d24b3}
/* 章の区切り(段0): 見出しは1行のまま幅に合わせて縮める。TAP は見出しに重ねず、賞金の箱の下に置く(2026-11-20 点検 Q0「第二章 終/了」) */
.msx .msx-ki.st0 .msx-ki-sum{bottom:26px}
@container (max-height:330px){.msx .msx-ki-ttl{top:3%}.msx .msx-ki-ttl b{font-size:min(28px,calc((100cqw - 48px) / 6.8))}.msx .msx-ki-ttl span{margin-top:3px;font-size:13px}.msx .msx-ki-sum{padding:3px 12px 4px}.msx .msx-ki-sum .r{margin:0}.msx .msx-ki-sum .r>b{font-size:20px}.msx .msx-ki-sum .r>b>em{font-size:12px}}
@keyframes msxKiDrop{from{opacity:0;transform:translateY(-18px) scale(.85)}to{opacity:1;transform:none}}
@keyframes msxKiUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@keyframes msxKiAura{from{opacity:.6;transform:translateX(-50%) scale(.96)}to{opacity:1;transform:translateX(-50%) scale(1.04)}}
@media (prefers-reduced-motion: reduce){.msx .msx-ki *{animation:none!important;transition:none!important}}
`;
let msxKiCssDone = false;
const msxKiEnsureCss = () => {
  if (msxKiCssDone || typeof document === 'undefined') return;
  msxKiCssDone = true;
  const el = document.createElement('style');
  el.setAttribute('data-msx-ki-css', '1');
  el.textContent = MSX_KI_CSS;
  document.head.appendChild(el);
};
