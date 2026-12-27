// 混んだ台で演奏を確かめる検査の部品: 描画のコマが出ていない間は、曲の時計を進めない(2026-12-27)。
//   await ctx.addInitScript(holdSongClock);            … ページを開く前に入れる
//   await page.evaluate(() => window.__songClock.start()); … 曲が流れ始めた後に呼ぶ。ここから効く
//   await page.evaluate((s) => window.__songClock.skip(s), 秒); … 曲を先へ飛ばす(飛ばした時も、ここから効く)
//   await ctx.addInitScript(jam, jamArg());             … MH_JAM=間隔,止めるミリ秒 の時だけ、画面をわざと止める(混んだ台を手元で作る)
//
// なぜ要るか: 音の時計(AudioContext.currentTime)は台が詰まっても進むが、叩く役(自動の手)は描画のコマごとに動く。
// コマが何百ミリ秒も止まる時と、詰まりの後に音の時計だけが数百ミリ秒ひとっ飛びする時に、叩く役だけが遅れてノーツを取り逃がし、画面と関係のない赤になる。
// 1コマの間に曲の時計が進む量を50ミリ秒までにする。帯から外れた時の猶予などは performance.now で数えているので、そちらも同じだけ抑える。コマが出ていれば時計は本物のままなので、押した場所や判定のずれは今までどおり見つかる。
// 起動中の分まで引くと曲の頭で時刻がマイナスになるので、曲が流れ始めた後から数える。
'use strict';
function holdSongClock() {
  const P = (window.BaseAudioContext || window.AudioContext).prototype, d = Object.getOwnPropertyDescriptor(P, 'currentTime'), rawSong = (c) => d.get.call(c);
  const rawPerf = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window), MAX = 50;
  const songs = new Map(); // 音の仕組み(AudioContext)ごとに、ずらした分と、前のコマの時刻を持つ(どれもミリ秒)
  const perf = { shift: 0, last: rawPerf(), raw: rawPerf };
  let on = false, held = 0, lost = 0;
  const of = (c) => { let s = songs.get(c); if (!s) { const raw = () => rawSong(c) * 1000; songs.set(c, s = { shift: 0, last: raw(), raw }); } return s; };
  const over = (s, now) => (on ? Math.max(0, now - s.last - MAX) : 0);
  const read = (s) => { const now = s.raw(); return now + s.shift - over(s, now); };
  const step = (s) => { const now = s.raw(), o = over(s, now); s.shift -= o; s.held = (s.held || 0) + o; s.last = now; return o; };
  const tick = () => { for (const s of songs.values()) { const o = step(s); if (o > 0) { held += 1; lost += o; } } step(perf); raf(tick); }; raf(tick);
  Object.defineProperty(P, 'currentTime', { configurable: true, get() { return read(of(this)) / 1000; } });
  performance.now = () => read(perf);
  // 本物の音は抑えずに鳴っているので、抑えた分だけ先に終わる。「曲が終わった」の合図も、曲の時計がそこへ着くまで遅らせる(止めた時の合図は、すぐ届ける)
  const N = AudioScheduledSourceNode.prototype, ended = Object.getOwnPropertyDescriptor(N, 'onended'), B = AudioBufferSourceNode.prototype, start = B.start, from = new WeakMap(), cut = new WeakSet();
  B.start = function (...a) { from.set(this, of(this.context).held || 0); return start.apply(this, a); };
  for (const T of [N, B]) if (Object.prototype.hasOwnProperty.call(T, 'stop')) { const raw = T.stop; T.stop = function (...a) { cut.add(this); return raw.apply(this, a); }; }
  Object.defineProperty(N, 'onended', { configurable: true, get() { return ended.get.call(this); }, set(fn) {
    if (typeof fn !== 'function') { ended.set.call(this, fn); return; }
    ended.set.call(this, (e) => {
      const s = of(this.context), wait = cut.has(this) ? 0 : (s.held || 0) - (from.get(this) || 0), at = read(s) + wait;
      if (!(wait > 0)) { fn.call(this, e); return; }
      const look = () => { if (cut.has(this)) return; if (read(s) >= at) fn.call(this, e); else setTimeout(look, 20); }; look();
    });
  } });
  window.requestAnimationFrame = (fn) => raf((t) => fn(t + perf.shift)); // コマの時刻も、同じ時計にそろえる
  window.__songClock = {
    start() { if (!on) { for (const s of [perf, ...songs.values()]) s.last = s.raw(); on = true; } },
    skip(sec) { for (const s of songs.values()) s.shift += sec * 1000; this.start(); },
    info: () => ({ 抑えた回数: held, 抑えた秒: Math.round(lost) / 1000 }),
  };
}
const jamArg = () => { const m = /^(\d+),(\d+)$/.exec(process.env.MH_JAM || ''); return m ? { every: +m[1], ms: +m[2] } : null; };
function jam(o) {
  if (!o) return;
  setInterval(() => { if (!((window.__mhTestHooks?.rhythmSongMs?.() ?? -1) > 0)) return; const t = Date.now(); while (Date.now() - t < o.ms) { /* わざと止める */ } }, o.every);
}
module.exports = { holdSongClock, jam, jamArg };
