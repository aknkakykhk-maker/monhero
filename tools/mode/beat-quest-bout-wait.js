// 技の舞台(39-beat-quest-bout.jsx の BEAT_QUEST_BOUT.open)の組み立てを、時計でなく「進んでいるか」で待つ(beat-quest-wear-room-check.js・beat-quest-bout-room-check.js が使う)
//   前は40秒の時計で打ち切っていて、検査機が混むと、中身は正しいのに「組み立てられない(wait)」で赤になった(2027-01-02)
//   進んだ印 … 絵やファイルを受け取った・画面に出ていない面へ絵を写した(焼いた)・面を新しく作った。印が STILL ms 増えず、その間に TURNS 回は様子を見られた時だけ「止まった」とする
//   (混んで順番が回って来ない間は、様子を見る回数も増えないので、止まったとは数えない)。絵が返って来ない・約束が終わらない時は、印が増えないので、ちゃんと赤になる
'use strict';
const STILL = 30000, TURNS = 600;
const install = (page) => page.evaluate(([STILL, TURNS]) => {
  let n = 0; const up = (e) => { if (!e.target.isConnected) n++; } /* 画面に出ている絵(後ろで回っている起動の画面など)は数えない */, C = CanvasRenderingContext2D.prototype;
  for (const k of ['drawImage', 'putImageData', 'getImageData']) { const was = C[k]; C[k] = function (...a) { if (!this.canvas || !this.canvas.isConnected) n++; return was.apply(this, a); }; }
  { const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'); Object.defineProperty(HTMLImageElement.prototype, 'src', { ...src, set(v) { if (!this.__seen) { this.__seen = true; this.addEventListener('load', up); this.addEventListener('error', up); } src.set.call(this, v); } }); }
  { const make = document.createElement; document.createElement = function (t, ...a) { if (String(t).toLowerCase() === 'canvas') n++; return make.call(this, t, ...a); }; }
  new PerformanceObserver((l) => { n += l.getEntries().filter((e) => e.name.startsWith(location.origin) && e.initiatorType === 'script').length; /* 振り付けのファイル。後ろで続いている顔の絵の先読み(fetch)と、外への通信のやり直しは、進んだ印にしない */ }).observe({ type: 'resource' });
  window.__boutWait = async (b) => { let s = '', was = -1, at = 0, turns = 0; while ((s = BEAT_QUEST_BOUT.state(b)) === 'wait') { const now = performance.now(); if (n !== was) { was = n; at = now; turns = 0; } else if (++turns >= TURNS && now - at >= STILL) return `${Math.round((now - at) / 1000)}秒、何も進んでいない`; await new Promise((o) => setTimeout(o, 10)); } return s; };
}, [STILL, TURNS]);
// わざと組み立てられなくする(--stuck): 舞台の背景の絵を、いつまでも返さない。赤になるのが正しい
const stuck = (page) => page.route(/images\/(story-bg\/|ui\/beat-quest-battle\/battle-bg)/, () => {});
module.exports = { install, stuck };
