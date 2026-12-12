#!/usr/bin/env node
// モンヒロビートの全曲・全難易度の譜面(ノーツ・数・項目)を1つの指紋にまとめて書き出す道具(2026-12-12 r1211-031 続き・開発部クラフト)。
//   node tools/mode/rhythm-chart-snapshot.js [出力ファイル]   … 譜面ごとの指紋を JSON で書く(出力を省くと件数と全体の指紋だけ出す)
//   node tools/mode/rhythm-chart-snapshot.js --compare <前の出力>   … 今の譜面が前と1つも変わっていないかを見る
// 譜面を「使うときに組み立てる」形へ直すとき、中身が変わっていないことを確かめるのに使う。
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..', '..');
const ctx = vm.createContext({ console, Math, Date, JSON, Object, Array, Number, String, Set, Map, WeakMap, Symbol, Promise });
vm.runInContext(fs.readFileSync(path.join(ROOT, 'monster-hero/data/rhythm-mode.js'), 'utf8') + '\n;this.__songs = typeof RHYTHM_SONGS !== "undefined" ? RHYTHM_SONGS : null; this.__demo = typeof RHYTHM_DEMO_SONGS !== "undefined" ? RHYTHM_DEMO_SONGS : null;', ctx, { filename: 'rhythm-mode.js' });
const lists = [ctx.__songs, ctx.__demo].filter(Boolean);
const seen = new Set(); const out = {};
const sig = (chart) => {
  const plain = {}; for (const k of Object.keys(chart)) plain[k] = chart[k];
  return crypto.createHash('sha256').update(JSON.stringify({ keys: Object.keys(chart), body: plain })).digest('hex').slice(0, 16);
};
for (const list of lists) for (const song of (Array.isArray(list) ? list : Object.values(list))) {
  if (!song || typeof song !== 'object') continue;
  const id = song.id || song.songId; if (!id || seen.has(id)) continue; seen.add(id);
  const charts = song.charts || song.difficulties || {};
  for (const [d, chart] of Object.entries(charts)) if (chart && typeof chart === 'object') out[`${id}/${d}`] = sig(chart);
}
const all = crypto.createHash('sha256').update(JSON.stringify(out)).digest('hex').slice(0, 16);
const ci = process.argv.indexOf('--compare');
if (ci >= 0) {
  const before = JSON.parse(fs.readFileSync(process.argv[ci + 1], 'utf8'));
  const diff = Object.keys({ ...before.charts, ...out }).filter((k) => before.charts[k] !== out[k]);
  console.log(diff.length ? `NG: 譜面が ${diff.length} 本変わった: ${diff.slice(0, 10).join(', ')}` : `OK: 譜面 ${Object.keys(out).length} 本が前と1つも変わっていない(${all})`);
  process.exit(diff.length ? 1 : 0);
}
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify({ all, charts: out }));
console.log(`譜面 ${Object.keys(out).length} 本・全体の指紋 ${all}`);
