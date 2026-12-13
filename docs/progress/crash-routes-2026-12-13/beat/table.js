#!/usr/bin/env node
// select-dwell-measure.js の --json から、10 秒ごとの表(Markdown)を作る
//   node docs/progress/crash-routes-2026-12-13/beat/table.js <json> [--every <行>]
'use strict';
const fs = require('fs');
const args = process.argv.slice(2);
const d = JSON.parse(fs.readFileSync(args[0], 'utf8'));
const every = Number((args[args.indexOf('--every') + 1]) || 1) || 1;
const out = [];
out.push(`端末 ${d.device}・${d.cycles}回・曲えらび ${d.dwell}秒・演奏 ${d.play}秒・CPU 1/${d.cpu}・${d.crashed ? `落ちた ${d.crashed}` : '落ちない'}`);
out.push('');
out.push('| 秒 | 画面 | 何を | JS | 全体(描画+GPU+本体) | 描画 | 絵の置き場 | 音(AudioBuffer) | buf | 部品 | 画像 |');
out.push('| ---: | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
d.rows.forEach((r, i) => {
  const key = /始め|入った|戻った|始める前|最後/.test(r.label);
  if (!key && i % every) return;
  out.push(`| ${r.t} | ${r.scr} | ${r.label}${r.gc ? '(GC後)' : ''} | ${r.js} | ${r.all} | ${r.pfR} | ${r.img} | ${r.abN}本 ${r.abMB}MB | ${r.buf} | ${r.nodes} | ${r.imgN} |`);
});
out.push('');
out.push('演奏に入る瞬間(100ms ごとの実メモリ・MB)');
out.push('');
out.push('| 回 | 曲 | 押す前(計/描画/GPU) | 山(計/描画/GPU) | 跳ね | 山の時刻 | 新しく解いた音 |');
out.push('| ---: | --- | --- | --- | ---: | ---: | --- |');
for (const s of d.starts) out.push(`| ${s.cycle} | ${String(s.song || '').split('(')[0]} | ${s.pre.proc.計}/${s.pre.proc.描画}/${s.pre.proc.GPU} | ${s.peak.計}/${s.peak.描画}/${s.peak.GPU} | +${s.peak.計 - s.pre.proc.計} | ${s.peak.ms}ms | ${(s.decs || []).map((x) => `${x.mb}MB(${x.scr})`).join(' ') || 'なし'} |`);
const dec = d.decAll || [];
out.push('');
out.push(`解いた音: ${dec.length} 回・合計 ${Math.round(dec.reduce((t, x) => t + x.mb, 0))}MB(曲えらび ${dec.filter((x) => x.scr === '曲えらび').length} 回・演奏 ${dec.filter((x) => x.scr === '演奏').length} 回)`);
if (d.final) out.push(`\n最後の曲 ${d.final.song} ${d.final.diff}: コマ ${d.final.n}・平均 ${d.final.avg}ms・34ms超 ${d.final.over34}・50ms超 ${d.final.over50}・95% ${d.final.p95}ms・最大 ${d.final.max}ms(CPU 1/${d.final.cpu})`);
console.log(out.join('\n'));
