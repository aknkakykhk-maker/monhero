// 置いておくだけで熱くなる形を、開いている画面から探す(beat-quest-heat-check.js・success/monsuc-heat-check.js が使う)。
//   Safari は、止まらない動きの付いた絵(またはその外側)に影・ぼかし(drop-shadow・blur)がかかっていると、毎コマぼかし直す。
//   影は動く入れ物の「中」の絵にかけ、動きは外側の入れ物に付ける(そうすると、影は最初の1回だけ描けば済む)。
'use strict';
// 時計(39-beat-quest-calm.jsx)が預かって進めている動きは、playState が paused のまま動く。blurred は止まっている物も見る・behind は時刻が進んだかで見る
// ページの中で走る。root … ここより下だけを見る(無ければ全部)/ 戻り値 … 直す所の並び
const blurred = (root) => {
  const top = root ? document.querySelector(root) : document.body, out = new Set(); if (!top) return [`${root} が画面に無い`];
  const name = (e) => `${e.tagName.toLowerCase()}${String((e.className && e.className.baseVal) || e.className || '').trim().split(/\s+/).filter(Boolean).slice(0, 3).map((c) => `.${c}`).join('')}`;
  for (const a of document.getAnimations()) {
    const t = a.effect && a.effect.target; if (!t || !/running|paused/.test(a.playState) || !top.contains(t) || a.effect.getComputedTiming().iterations !== Infinity) continue;
    const r = t.getBoundingClientRect(); if (r.width * r.height < 2000) continue; // 小さい印は、ぼかしても軽い
    for (let e = t, self = true; e && e !== document.body; e = e.parentElement, self = false) { const f = getComputedStyle(e, self ? a.effect.pseudoElement || null : null).filter; if (/drop-shadow|blur/.test(f)) out.add(`${a.animationName || '動き'} ${name(t)}${a.effect.pseudoElement || ''} ← 影は ${self ? '自分' : name(e)}`); }
  }
  return [...out];
};
// 前に出ている画面(front)の裏で、止まらない動きが走っていないか
const behind = async (front) => {
  const f = document.querySelector(front); if (!f) return [`${front} が画面に無い`];
  const was = new Map(document.getAnimations().map((a) => [a, a.currentTime])); await new Promise((ok) => setTimeout(ok, 250));
  return [...new Set(document.getAnimations().filter((a) => { const t = a.effect && a.effect.target; return t && (a.playState === 'running' || (was.has(a) && was.get(a) !== a.currentTime)) && !f.contains(t) && a.effect.getComputedTiming().iterations === Infinity; }).map((a) => `${a.animationName || '動き'} ${a.effect.target.tagName.toLowerCase()}.${String(a.effect.target.className).slice(0, 40)}`))];
};
module.exports = { blurred, behind };
