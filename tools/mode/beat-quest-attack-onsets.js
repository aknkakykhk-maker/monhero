#!/usr/bin/env node
// ビートクエストのくじに足す新曲の、「打つ音の出だし」だけを測り直した解析を作る(r1226-114)。
//   node tools/mode/beat-quest-attack-onsets.js --song <songId> --hot 80563-124645[,始め-終わり] [--double] [--out <json>]
// 作る物: tools/mode/beat-quest-beats/<曲>-quest-v3-audio.json。beat-quest-song-beats-build.js は、同じ音源の解析が両方にあればこちらを使う。モンヒロビートの解析と譜面には触らない
// なぜ要るか: いつもの解析は、低い響き(ベース・太鼓の胴)の立ち上がりを、打った瞬間より 40〜80ms 遅い別の出だしとして拾う事がある。技の短い譜面は出だしの上にノーツを置くので、何も鳴っていない所を叩かせてしまう。
//   ここでは低い所(200Hz より下)を除いた音の立ち上がりだけを出だしにする
// --hot … 切り出してよい範囲(曲の盛り上がる所・ミリ秒)。所は、この中で「拍の頭から始まり、最後のノーツが小節の頭に来る」所だけから選ばれる
// --timing 速さ,拍の頭(ミリ秒) … 速さがゆれる曲(Kanon)で、範囲の中だけの速さと、小節の頭の時刻を渡す。書かなければ、いつもの解析の値
// --double … 遅い曲(BPM 120 より下)。16分の間が 125ms より空くと速い段の譜面が作れないので、倍の速さで数える
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..'), at = (p) => path.join(ROOT, p);
const A = process.argv.slice(2), opt = (k) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : ''; };
const SR = 22050, HOP = 88, MIN_GAP = 60; // HOP ≒ 4ms

const envelope = (file, filter) => {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-af', filter, '-ac', '1', '-ar', String(SR), '-f', 's16le', '-'], { maxBuffer: 1e9 });
  const n = Math.floor(b.length / 2 / HOP), e = new Float64Array(n);
  for (let i = 0; i < n; i++) { let v = 0; for (let j = 0; j < HOP; j++) { const x = b.readInt16LE((i * HOP + j) * 2) / 32768; v += x * x; } e[i] = Math.sqrt(v / HOP); }
  return e;
};
const rise = (e) => { const m = [...e].sort((a, b) => a - b)[Math.floor(e.length * 0.95)] || 1, d = new Float64Array(e.length); for (let i = 3; i < e.length - 1; i++) d[i] = Math.max(0, (e[i] + e[i + 1]) / 2 - (e[i - 2] + e[i - 3]) / 2) / m; return d; };
const measure = (file) => {
  const band = { low: 'lowpass=f=180', mid: 'highpass=f=200,highpass=f=200,lowpass=f=2500', hi: 'highpass=f=4000,highpass=f=4000' }, E = {}, R = {};
  for (const [k, f] of Object.entries(band)) { E[k] = envelope(file, f); R[k] = rise(E[k]); }
  const n = Math.min(...Object.values(E).map((e) => e.length)), flux = new Float64Array(n), out = [];
  for (let i = 0; i < n; i++) flux[i] = R.mid[i] + R.hi[i];
  const half = Math.round(400 / (HOP / SR * 1000)), pre = new Float64Array(n + 1); for (let i = 0; i < n; i++) pre[i + 1] = pre[i] + flux[i];
  for (let i = 2; i < n - 2; i++) {
    const v = flux[i]; if (v < 0.12 || v < flux[i - 1] || v < flux[i + 1]) continue;
    const a = Math.max(0, i - half), b = Math.min(n, i + half); if (v < (pre[b] - pre[a]) / (b - a) * 2.2) continue;
    const t = i * HOP / SR * 1000, p = out[out.length - 1]; if (p && t - p.t < MIN_GAP) { if (v > p.v) out.pop(); else continue; }
    const s = (k) => { let w = 0; for (let j = i; j < Math.min(n, i + 12); j++) w = Math.max(w, R[k][j]); return w; }, low = s('low'), mid = s('mid'), hi = s('hi'), sum = low + mid + hi || 1;
    let end = i + 5; const top = Math.max(...E.mid.slice(i, i + 8)); while (end < n && E.mid[end] > top * 0.5) end++;
    out.push({ t, v, share: { low: low / sum, mid: mid / sum, hi: hi / sum }, sus: (end - i) * HOP / SR * 1000 });
  }
  const vs = out.map((o) => o.v).sort((x, y) => x - y), ref = vs[Math.floor(vs.length * 0.9)] || 1, r3 = (x) => Math.round(x * 1000) / 1000;
  return out.map((o) => ({ timeMs: Math.round(o.t * 10) / 10, strength: r3(Math.min(1, o.v / ref)), sustainMs: Math.round(o.sus), share: { low: r3(o.share.low), mid: r3(o.share.mid), hi: r3(o.share.hi) } }));
};
module.exports = { measure };
if (require.main === module) {
  const song = opt('--song'), hot = opt('--hot').split(',').filter(Boolean).map((r) => r.split('-').map(Number));
  if (!/^\w+$/.test(song) || !hot.length || hot.some((r) => r.length !== 2 || !(r[1] - r[0] > 6000))) { console.error('使い方: --song <songId> --hot 始め-終わり[,…](ミリ秒・6秒より長く) [--double]'); process.exit(1); }
  const name = song.replace(/_/g, '-'), x = JSON.parse(fs.readFileSync(at(`tools/mode/authoring/${name}-v3-audio.json`), 'utf8')), mul = A.includes('--double') ? 2 : 1, own = opt('--timing').split(',').map(Number),
    T = own.length === 2 && own[0] > 0 && Number.isFinite(own[1]) ? { ...x.timing, bpm: own[0], beatZeroMs: own[1], gridMs: 15000 / own[0] } : x.timing, gridOf = (g) => T === x.timing ? g : (x.timing.beatZeroMs + g * x.timing.gridMs - T.beatZeroMs) / T.gridMs;
  if (T.triplet || T.subdivisionsPerBeat !== 4) { console.error('NG 16分で数えない曲は、この道具では作れない'); process.exit(1); }
  const onsets = measure(at(x.audio)), out = { schemaVersion: 1, analysisType: 'beat-quest-attack-onsets', audio: x.audio, audioSha256: x.audioSha256, durationMs: x.durationMs,
    timing: { bpm: T.bpm * mul, beatZeroMs: T.beatZeroMs, gridMs: T.gridMs, beatsPerBar: T.beatsPerBar * mul }, hot, onsets, pitchCurve: x.pitchCurve.filter((c) => c.clarity >= 0.5).map(({ grid, clarity, height }) => ({ grid: Math.round(gridOf(grid) * 1000) / 1000, clarity, height })) };
  const g = T.gridMs, off = onsets.filter((o) => hot.some(([a, b]) => o.timeMs >= a && o.timeMs < b)).map((o) => { const d = (o.timeMs - T.beatZeroMs) / g; return [(d - Math.round(d)) * g, o.strength]; }), all = off.reduce((s, o) => s + o[1], 0);
  const file = opt('--out') || at(`tools/mode/beat-quest-beats/${name}-quest-v3-audio.json`);
  fs.writeFileSync(file, JSON.stringify(out).replace(/\{"timeMs"/g, '\n{"timeMs"') + '\n');
  console.log(`${song}: 出だし ${onsets.length}・盛り上がりの範囲で元の16分に合う割合 ${(off.filter((o) => Math.abs(o[0]) <= 24).reduce((s, o) => s + o[1], 0) / all).toFixed(3)}・ずれの真ん中 ${off.map((o) => o[0]).sort((a, b) => a - b)[off.length >> 1].toFixed(1)}ms → ${path.relative(ROOT, file)}(${Math.round(fs.statSync(file).size / 1000)}KB)`);
}
