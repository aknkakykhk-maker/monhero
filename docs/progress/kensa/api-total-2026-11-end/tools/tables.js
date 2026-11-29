#!/usr/bin/env node
// 資料の表を作る(読むだけ)。
//   node tables.js findings <api-findings.json> [--min 中]        見た目の件の表(優先度・場面・大きさ・何が悪いか・直し方)
//   node tables.js prev <compare.json> <groups.json> [overrides.json]  前回の件の状態の表(直り済み・残り・ぶり返し・不明)
//   node tables.js chart <chart-api.json>                          譜面の件の表
//   overrides.json = { "V6": { "status": "ぶり返し", "note": "止め絵で確かめた理由" } } … ミハリが止め絵で確かめて直した判定
'use strict';
const fs = require('fs');
const [MODE, A, B, C] = process.argv.slice(2).filter((x) => !x.startsWith('--'));
const minI = process.argv.indexOf('--min'); const MIN = minI > 0 ? process.argv[minI + 1] : '中';
const rank = { 高: 0, 中: 1, 低: 2 };
const esc = (s) => String(s ?? '').replace(/\|/g, '｜').replace(/\n/g, ' ');
const out = [];
if (MODE === 'findings') {
  const j = JSON.parse(fs.readFileSync(A, 'utf8'));
  const list = j.findings.filter((f) => rank[f.priority] <= rank[MIN]).sort((x, y) => rank[x.priority] - rank[y.priority]);
  out.push('| 番号 | 優先度 | 場面 | 大きさ | 何が悪いか | 直し方 | 測る検査 |', '|---|---|---|---|---|---|---|');
  // 番号は prep-groups.js と同じ(低を除いた並びの順で N001〜)
  const ids = new Map(j.findings.filter((f) => f.priority !== '低').map((f, i) => [f, `N${String(i + 1).padStart(3, '0')}`]));
  for (const f of list) out.push(`| ${ids.get(f) || ''} | ${f.priority} | ${esc(f.scene)} | ${esc((f.sizes || []).join(','))} | ${esc(f.what)} | ${esc(f.fix)} | ${esc(f.machine_verdict || '')} |`);
} else if (MODE === 'prev') {
  const cmp = JSON.parse(fs.readFileSync(A, 'utf8'));
  const prev = JSON.parse(fs.readFileSync(B, 'utf8')).flatMap((g) => g.prev);
  const ov = C ? JSON.parse(fs.readFileSync(C, 'utf8')) : {};
  out.push('| 前回 | 優先度 | 場面 | 前回の印 | 今回 | 何が悪かったか(前回) | 今回の同じ件 |', '|---|---|---|---|---|---|---|');
  for (const p of prev) {
    const r = cmp.prev.find((x) => x.id === p.id) || { status: '不明', cur_ids: [] };
    const o = ov[p.id];
    const st = o ? `**${o.status}**(ミハリ: ${o.note})` : r.status;
    out.push(`| ${p.id} | ${p.priority} | ${esc(p.scene)} | ${p.mark} | ${esc(st)} | ${esc(String(p.what).slice(0, 90))} | ${(r.cur_ids || []).join(',')} |`);
  }
  const fin = prev.map((p) => (ov[p.id] || cmp.prev.find((x) => x.id === p.id) || { status: '不明' }).status);
  const n = (k) => fin.filter((x) => x === k).length;
  out.unshift(`前回の件 ${prev.length}: 直り済み ${n('直り済み')}・残り ${n('残り')}・ぶり返し ${n('ぶり返し')}・不明 ${n('不明')}`, '');
} else if (MODE === 'chart') {
  const j = JSON.parse(fs.readFileSync(A, 'utf8'));
  out.push('| 件 | 優先度 | 曲 | 難易度 | 種類 | 何が | 確かめ方・直すなら | 前回 |', '|---|---|---|---|---|---|---|---|');
  j.findings.sort((x, y) => rank[x.priority] - rank[y.priority]).forEach((f, i) => out.push(`| K${i + 1} | ${f.priority} | ${esc(f.song)} | ${f.difficulty} | ${f.kind} | ${esc(f.what)} | ${esc(f.check)}${f.event ? '(開催中のイベント曲・見るだけ)' : ''} | ${f.prev || ''} |`));
}
console.log(out.join('\n'));
