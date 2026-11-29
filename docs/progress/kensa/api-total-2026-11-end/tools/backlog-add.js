#!/usr/bin/env node
// 通しの台帳(docs/progress/kensa/API_TOTAL_BACKLOG.md)の末尾へ行を足す(番号は付け足すだけ。前の行の番号は変えない)。
//   node backlog-add.js <source名> <rows.json>
//   rows.json = [{ priority, dept, place, problem, status?, pr? }]
//   同じ source名 を2回足さない(docs/progress/kensa/api-total-2026-11-end/backlog-sources.json に記録)
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..');
const MD = path.join(ROOT, 'docs/progress/kensa/API_TOTAL_BACKLOG.md');
const IDX = path.join(ROOT, 'docs/progress/kensa/api-total-2026-11-end/backlog-sources.json');
const [SRC, ROWS] = process.argv.slice(2);
const idx = fs.existsSync(IDX) ? JSON.parse(fs.readFileSync(IDX, 'utf8')) : {};
if (idx[SRC]) { console.log(`${SRC} はもう足してある(${idx[SRC].from}〜${idx[SRC].to})`); process.exit(0); }
const rows = JSON.parse(fs.readFileSync(ROWS, 'utf8'));
const md = fs.readFileSync(MD, 'utf8');
const last = Math.max(0, ...[...md.matchAll(/^\| AT-2611E-(\d+) \|/gm)].map((m) => Number(m[1])));
const rank = { 高: 0, 中: 1, 低: 2 };
const esc = (s) => String(s ?? '').replace(/\|/g, '｜').replace(/\n/g, ' ');
rows.sort((a, b) => rank[a.priority] - rank[b.priority]);
const lines = rows.map((r, i) => `| AT-2611E-${String(last + i + 1).padStart(3, '0')} | ${r.priority} | ${esc(r.dept)} | ${esc(r.place)} | ${esc(r.problem)} | ${r.status || '未着手'} | ${r.pr || ''} |`);
fs.writeFileSync(MD, md.replace(/\n*$/, '\n') + lines.join('\n') + '\n');
idx[SRC] = { from: `AT-2611E-${String(last + 1).padStart(3, '0')}`, to: `AT-2611E-${String(last + rows.length).padStart(3, '0')}`, n: rows.length, at: new Date().toISOString() };
fs.writeFileSync(IDX, JSON.stringify(idx, null, 1) + '\n');
const c = (k) => rows.filter((r) => r.priority === k).length;
console.log(`${SRC}: ${idx[SRC].from}〜${idx[SRC].to}(高 ${c('高')}・中 ${c('中')}・低 ${c('低')})`);
console.log(lines.filter((l) => / 高 \|/.test(l)).map((l) => l.split('|').slice(1, 4).join('|')).join('\n'));
