#!/usr/bin/env node
// 前回(11/23)の「画面の文」の件(高・中)の「該当の文」が、今の更新履歴・ヘルプの本文に残っているかを機械で照合する(読むだけ)。
//   node text-prev-match.js <前回の text-findings.md> <全文の置き場(all-changelog.json・help.json)> <出力.json>
'use strict';
const fs = require('fs'), path = require('path');
const [MD, CORP, OUT] = process.argv.slice(2);
const norm = (s) => String(s || '').replace(/\*\*[^*]*\*\*/g, '').replace(/[\s　…]/g, '').replace(/[「」『』]/g, '');
const cl = JSON.parse(fs.readFileSync(path.join(CORP, 'all-changelog.json'), 'utf8'));
const help = JSON.parse(fs.readFileSync(path.join(CORP, 'help.json'), 'utf8'));
const body = norm(cl.map((e) => `${e.title}${(e.items || []).join('')}`).join('') + help.map((c) => c.topics.map((t) => t.text).join('')).join(''));
const rows = fs.readFileSync(MD, 'utf8').split('\n').filter((l) => /^\| (高|中) \|/.test(l)).map((l) => l.split('|').map((x) => x.trim()));
const out = rows.map((c, i) => {
  const quote = c[5]; const fixedMark = /済/.test(c[6] || '') || /空振り/.test(c[6] || '');
  const parts = norm(quote).split(/[。、]/).filter((p) => p.length >= 6);
  const hit = parts.length ? parts.filter((p) => body.includes(p)).length / parts.length : (body.includes(norm(quote)) ? 1 : 0);
  return { id: `T${String(i + 1).padStart(3, '0')}`, priority: c[1], kind: c[2], owner: c[3], where: c[4], quote, fix: c[6], still: hit >= 0.5, hit: Math.round(hit * 100) / 100, marked: fixedMark };
});
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
const n = (f) => out.filter(f).length;
console.log(`前回の高・中 ${out.length}件: 文が残っている ${n((o) => o.still)}(高 ${n((o) => o.still && o.priority === '高')})・消えた ${n((o) => !o.still)} / 済の印があるのに残る ${n((o) => o.still && o.marked)}`);
