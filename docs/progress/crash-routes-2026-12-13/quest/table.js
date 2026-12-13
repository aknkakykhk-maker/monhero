#!/usr/bin/env node
// quest-route-measure.js の --json から、10秒ごとの表(Markdown)を作る
//   node docs/progress/crash-routes-2026-12-13/quest/table.js <json> [--every 10]
'use strict';
const fs = require('fs');
const args = process.argv.slice(2);
const j = JSON.parse(fs.readFileSync(args[0], 'utf8'));
const every = Number((args[args.indexOf('--every') + 1]) || 10) || 10;
const out = ['| 秒 | 画面 | JS(MB) | 全体(MB) | 描画/GPU/本体 | 絵の展開(MB) | 音の展開(本・MB) | buf(MB) | malloc(MB) | 部品 | 画像(img/Image) |', '|---:|---|---:|---:|---|---:|---|---:|---:|---:|---|'];
let last = -1e9;
for (const r of j.rows) {
  if (!r.gc && r.t - last < every) continue;
  if (!r.gc) last = r.t;
  out.push(`| ${r.t}${r.gc ? '(GC後)' : ''} | ${r.scr}${r.gc ? `・${r.label}` : ''} | ${r.js} | ${r.all} | ${r.rend}/${r.gpuP}/${r.brow} | ${r.img} | ${r.abN}本・${r.abMB} | ${r.buf} | ${r.malloc} | ${r.nodes} | ${r.imgN}/${r.imLive} |`);
}
console.log(out.join('\n'));
