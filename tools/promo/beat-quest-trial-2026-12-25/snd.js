// 撮っている間に鳴った音を、全部控える(どの音を・いつ・どの大きさで)。後で mix.py が同じ時刻に並べて音を作る。
// 止めた時計で撮るので、録音はできない。AudioBufferSourceNode の start と、つながっている音量(gain)を控える。
//   1分より長い音源は曲、短い音は効果音として分ける
module.exports = () => {
  if (window.__snd) return;
  const out = new Map(), log = [], bufs = new Map(); let bid = 0;
  const con = AudioNode.prototype.connect, dis = AudioNode.prototype.disconnect;
  AudioNode.prototype.connect = function (d, ...a) { if (d instanceof AudioNode) { if (!out.has(this)) out.set(this, new Set()); out.get(this).add(d); } return con.call(this, d, ...a); };
  AudioNode.prototype.disconnect = function (...a) { if (!a.length) out.delete(this); else if (out.has(this)) out.get(this).delete(a[0]); return dis.apply(this, a); };
  // 出口までの音量の掛け算(道が2つに分かれる時は、いちばん大きい道)
  const gainOf = (n, depth = 0) => { if (n instanceof AudioDestinationNode) return 1; if (depth > 12) return 0; let best = 0; for (const d of out.get(n) || []) best = Math.max(best, gainOf(d, depth + 1)); return best * (n instanceof GainNode ? n.gain.value : 1); };
  const st = AudioBufferSourceNode.prototype.start, sp = AudioBufferSourceNode.prototype.stop, on = new WeakMap();
  AudioBufferSourceNode.prototype.start = function (when = 0, offset = 0, dur) {
    if (this.buffer) { let b = bufs.get(this.buffer); if (!b) { b = ++bid; bufs.set(this.buffer, b); }
      const t = performance.now() + Math.max(0, when - this.context.currentTime) * 1000, e = { t, buf: b, len: this.buffer.duration, offset, dur: dur === undefined ? null : dur, rate: this.playbackRate.value, loop: this.loop, gain: null, ctx: this.context.state }; on.set(this, e); log.push(e);
      e.gain = gainOf(this); const n = this; queueMicrotask(() => { e.gain = Math.max(e.gain, gainOf(n)); }); }
    return st.apply(this, [when, offset, ...(dur === undefined ? [] : [dur])]); };
  AudioBufferSourceNode.prototype.stop = function (when = 0) { const e = on.get(this); if (e) e.stop = performance.now() + Math.max(0, when - this.context.currentTime) * 1000; return sp.call(this, when); };
  const media = []; const pl = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { media.push([performance.now(), String(this.currentSrc || this.src).split('/').pop(), this.currentTime, this.volume]); return pl.call(this); };
  window.__snd = { log, media, wav: (id) => { for (const [b, k] of bufs) if (k === id) { const L = b.getChannelData(0), R = b.numberOfChannels > 1 ? b.getChannelData(1) : L, a = new Int16Array(L.length * 2); for (let i = 0; i < L.length; i++) { a[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767; a[2 * i + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; } const u = new Uint8Array(a.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return [b.sampleRate, btoa(s)]; } return null; } };
};
