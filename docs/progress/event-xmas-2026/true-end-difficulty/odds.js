#!/usr/bin/env node
// 事件簿の一周目(見たエンド無し)で、真エンド END-G に着く割合を数える(r1126-115 追記37)。台本とエンジンを画面と同じ手順で動かす。
// 使い方: node docs/progress/event-xmas-2026/true-end-difficulty/odds.js [回数=10000]
//   all  … どの選択も無作為(強制バッドは直前からやり直し・同じ物は選び直さない)
//   main … 本筋に沿って読む(寄り道・危ない方は選ばない)。無作為なのは名指し・動機・終章の行動など「答える所」だけ
//   出力は結末の割合の上位と、本筋の数(要る正解の数・手がかりの数)だけ
'use strict';
const fs = require('fs'); const path = require('path'); const vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const P = (f) => path.join(ROOT, 'monster-hero/src/parts', f);
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8')}\n${fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8')}
this.E = { XMAS_NOVEL_SCRIPT, xmasNovelFreshCur, xmasNovelSettle, xmasNovelStep, xmasNovelAnswer, xmasNovelApplyRow, xmasNovelJump, xmasNovelOptionsOf, xmasNovelCtx };`, ctx);
const E = ctx.E; const S = E.XMAS_NOVEL_SCRIPT; const SEEN = { endings: [], read: [] };
const N = Number(process.argv[2]) || 10000;
const PEOPLE = ['dra', 'kyuko', 'momosuke', 'mochimaru', 'kuroba', 'shirase', 'atsu', 'sorashido', 'myua', 'kiki', 'erubin', 'ichika'];
const away = (o) => !!o.to && (/-[XYZ]\d*$|^XB-|^C\d+-[A-Z]$|^(DE|DK|DM|PD|PE|RW)-/.test(o.to) || /-J[A-Z]\d/.test(o.to));
let seed = 20261129; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; // mulberry32
const pickOf = (a) => a[Math.floor(rnd() * a.length)];
const answerSpot = (row) => row.once || /^(A9|A4k|A6k)$/.test(row.id); // 答える所(やり直しのない推理・終章の行動・決め手を拾う選択 A4k/A6k・r1126-115 追記37)
function run(mode, trace) {
  let st = E.xmasNovelSettle(S, E.xmasNovelFreshCur(S), SEEN); const snaps = []; let back = 0; const need = []; let tried = [];
  for (let step = 0; step < 20000; step += 1) {
    if (!st.row) {
      const en = st.ending || {};
      if (/^(forced|bad)$/.test(en.kind) && snaps.length && back < 60) { const sn = snaps.pop(); tried = [...sn.tried, sn.pick]; st = sn.st; back += 1; continue; }
      return { end: en.id || 'none', kind: en.kind, need, clues: (st.cur && st.cur.clues) || [] };
    }
    const row = st.row;
    if (row.t !== 'q') { st = E.xmasNovelStep(S, E.xmasNovelApplyRow(st.cur, row), SEEN); continue; }
    let pick;
    if (row.kind === 'action') {
      const opts = E.xmasNovelOptionsOf(row, E.xmasNovelCtx(S, st.cur, []));
      let pool = opts.filter((o) => !tried.includes(o.i)); if (!pool.length) pool = opts;
      if (mode === 'main' && !answerSpot(row) && row.id !== 'A1') pool = [opts.find((o) => !o.to) || opts.find((o) => !away(o)) || opts[0]];
      if (mode === 'main' && row.id === 'A1') pool = opts.slice(0, 2); // 派はあつ/ソラシドのどちらか
      const o = trace ? (Array.isArray(row.answer) && row.answer.length ? opts.find((x) => x.i === row.answer[0]) : pool[0]) : pickOf(pool);
      pick = o.i; if (!row.once && row.id !== 'A9') snaps.push({ st, pick, tried }); tried = [];
      if (answerSpot(row)) need.push(`${row.id}(${opts.length}択)`);
    } else if (row.kind === 'person') {
      const pool = [...PEOPLE, ...((row.extra || []).map((e) => e.key))]; pick = trace ? row.answer[0] : pickOf(pool); need.push(`${row.id}(${pool.length}択)`);
    } else if (row.once) { const book = (st.cur.clues || []).map((c) => c.n); pick = trace ? row.answer[0] : pickOf(book); need.push(`${row.id}(手がかり帳${book.length}から)`); }
    else pick = row.answer[0]; // 途中の問い(外しても先へ進む q.pass)は道を変えない
    const res = E.xmasNovelAnswer(S, st.cur, row, pick, []); let c = res.cur; (res.replies || []).forEach((r) => { c = E.xmasNovelApplyRow(c, r); });
    if (res.then === 'retry') { st = E.xmasNovelSettle(S, c, SEEN); continue; }
    st = res.then && res.then.to ? E.xmasNovelSettle(S, E.xmasNovelJump(S, c, res.then.to, SEEN), SEEN) : E.xmasNovelStep(S, { ...c }, SEEN);
  }
  return { end: 'loop' };
}
const t = run('main', true);
console.log(`本筋(正解をたどる): ${t.end} / 答える所 ${t.need.length}: ${t.need.join(' → ')} / 手がかり ${t.clues.length}個`);
for (const mode of ['all', 'main']) {
  const tally = {}; for (let i = 0; i < N; i += 1) { const r = run(mode); tally[r.end] = (tally[r.end] || 0) + 1; }
  const top = Object.entries(tally).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k} ${(v / N * 100).toFixed(1)}%`).join(' / ');
  console.log(`${mode} N=${N}: END-G ${(((tally['END-G'] || 0) / N) * 100).toFixed(2)}% (${tally['END-G'] || 0}回) END-G2 ${tally['END-G2'] || 0}回 | 上位: ${top}`);
}
