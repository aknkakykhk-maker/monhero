// 本物の「見てみる」の画面を、決まった曲の時刻から1コマずつ撮る。
//   CTRL=<ポート> node cap.js <出力フォルダ> <大きさ> <始まりの秒> <コマ数> <コマ/秒> [押す物(コンマ区切り・data-rhythm-option-nudge)] [撮るコマの範囲 a-b]
const fs = require('fs'), path = require('path'), B = require('/tmp/claude-0/s/062009717629/scratchpad/bench/bench4.js');
const [,, out, size = 'tate', from = '3', frames = '1', fps = '30', nudge = '', range = ''] = process.argv; fs.mkdirSync(out, { recursive: true });
const SZ = { tate: [390, 844], yoko: [844, 390], s320: [320, 568] };
const init = () => {
  const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => raf(() => cb(performance.now()));
  const proto = BaseAudioContext.prototype, desc = Object.getOwnPropertyDescriptor(proto, 'currentTime');
  Object.defineProperty(proto, 'currentTime', { configurable: true, get() { const f = window.__mhFrozen; if (f && f.ctx === this) return f.base != null ? f.base + (performance.now() - f.p0) / 1000 : f.t; return desc.get.call(this); } });
  const start = AudioBufferSourceNode.prototype.start; window.__arm = false;
  AudioBufferSourceNode.prototype.start = function (...a) { if (window.__arm && this.buffer && this.buffer.duration > 8) { const now = desc.get.call(this.context), when = Number(a[0]) || 0; window.__mhSong = { ctx: this.context, t: when > now ? when : now, offset: Number(a[1]) || 0 }; this.loop = true; } return start.apply(this, a); };
  window.__mhFreezeSong = (sec) => { const s = window.__mhSong; if (!s) return false; const lat = typeof rhythmAudioOutputLatencyMs === 'function' ? rhythmAudioOutputLatencyMs(s.ctx) / 1000 : 0; window.__mhFrozen = { ctx: s.ctx, t: s.t + (sec - s.offset) + lat }; return true; };
};
(async () => {
  const s = await B.open('songs', true, init), p = s.page, [w, h] = SZ[size]; if (w !== 390) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(700); }
  await p.evaluate(() => document.querySelector('[data-rhythm-demo-options]').click()); await p.waitForSelector('[data-rhythm-options-tabs]', { timeout: 20000 }); await p.waitForTimeout(400);
  if (process.env.SHOT_OPTIONS) await p.screenshot({ path: process.env.SHOT_OPTIONS });
  for (const k of nudge.split(',').filter(Boolean)) { const ok = await p.evaluate((q) => { const b = document.querySelector(`[data-rhythm-option-nudge="${q}"]`); if (b) b.click(); return !!b; }, k); if (!ok) console.log('押せない', k); await p.waitForTimeout(120); }
  await p.evaluate(() => { window.__arm = true; document.querySelector('[data-rhythm-option-preview-open]').click(); });
  await p.waitForFunction(() => !!window.__mhSong, null, { timeout: 40000 });
  await p.waitForFunction((sec) => { const s = window.__mhSong; return s.ctx.currentTime - s.t >= sec - 0.4; }, Number(from), { timeout: 60000, polling: 30 });
  await p.evaluate((sec) => window.__mhFreezeSong(sec), Number(from)); await p.waitForTimeout(500);
  await p.addStyleTag({ content: '[data-rhythm-option-preview-back],[data-rhythm-option-preview-note]{visibility:hidden!important}' });
  await p.evaluate(() => { const f = window.__mhFrozen; f.base = f.t; f.p0 = performance.now(); });
  const cdp = await p.context().newCDPSession(p); const advance = (ms) => new Promise((r) => { cdp.once('Emulation.virtualTimeBudgetExpired', r); cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance', budget: ms }); });
  const [a, b] = range ? range.split('-').map(Number) : [0, Number(frames) - 1];
  for (let i = 0; i <= b; i++) { await advance(1000 / Number(fps)); if (i >= a) await p.screenshot({ path: path.join(out, `${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 90 }); }
  console.log('CAP DONE', out, a, b); process.exit(0);
})().catch((e) => { console.log('CAP FAILED', String(e && e.stack || e).slice(0, 500)); process.exit(1); });
