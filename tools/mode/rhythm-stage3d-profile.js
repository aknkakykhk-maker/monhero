#!/usr/bin/env node
// 演奏中のメインの時間が、どの関数・どの描画命令に使われているかを出す(作業用)。実際に描く形で、曲の頭から決めた秒数を測る。
//   node tools/mode/rhythm-stage3d-profile.js --tier mid|on|low|off [--hud 1] [--from 6000] [--ms 12000] [--top 25]
'use strict';
const gate = require('./rhythm-perf-gate');
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const tier = arg('tier', 'mid'), hud = arg('hud', ''), from = +arg('from', 6000), ms = +arg('ms', 12000), top = +arg('top', 25);
const init = `${tier === 'off' ? '' : `localStorage.setItem('mh_rhythm_stage3d_proto_v1','${tier}');`}${hud ? `localStorage.setItem('mh_rhythm_hud_look_v1','${hud}');` : ''}`;
(async () => {
  const r = await gate.measure({ song: 'almagest', diff: 'HELL', cpu: 1, burn: 0, overlay: null, css: '', init, profile: { from, ms } });
  const p = r.profile, by = new Map(), dt = p.timeDeltas, self = new Map(); let total = 0;
  p.samples.forEach((id, i) => { self.set(id, (self.get(id) || 0) + dt[i] / 1000); total += dt[i] / 1000; });
  for (const n of p.nodes) { const t = self.get(n.id) || 0; if (!t) continue; const f = n.callFrame, k = `${f.functionName || '(無名)'} ${f.url.split('/').pop()}:${f.lineNumber + 1}:${f.columnNumber}`; by.set(k, (by.get(k) || 0) + t); }
  console.log(`段 ${tier} ${hud ? '表示' + hud : ''}: ${(total / 1000).toFixed(1)}秒・全体 メイン ${r.mainMsPerFrame.toFixed(2)} 描く側 ${r.gpuMsPerFrame.toFixed(2)} コマ ${r.frames}`);
  [...by].sort((a, b) => b[1] - a[1]).slice(0, top).forEach(([k, t]) => console.log(`${(t / total * 100).toFixed(1).padStart(5)}%  ${(t / total * 1000).toFixed(0).padStart(4)}ms/秒  ${k}`));
})().catch(e => { console.error('✗', e.message); process.exit(1); });
