#!/usr/bin/env node
// 事件簿「一発で解いた鍵」を周ごとに数える計算(2026-12-01 社長「はじめから」で数え直す・最も良い周を残す)を確かめる。
//   古い保存(mh_xmas_novel_v1 の first だけ)が1周目の記録になる・何度作っても二重に数えない・はじめからで周が進む・
//   答えていない周は番号を進めない・少ない周で最高を減らさない・同じ数なら早い周のまま・多くなったら上書き・壊れた値は既定値
// 使い方: node tools/novel/xmas-novel-runs-check.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const P = (f) => path.join(ROOT, 'monster-hero/src/parts', f);
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8')}\n${fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8')}
this.E = { S: XMAS_NOVEL_SCRIPT, xmasNovelRunsNormalize, xmasNovelRunBest, xmasNovelRunNow, xmasNovelRunRecord, xmasNovelRunNext, xmasNovelScoreGroups, XMAS_NOVEL_RUNS_KEY };`, ctx);
const E = ctx.E;
const S = E.S;
let bad = 0;
const chk = (l, c, d = '') => { console.log(`${c ? 'OK' : 'NG'}: ${l}${d ? ` — ${d}` : ''}`); if (!c) bad += 1; };
const gs = E.xmasNovelScoreGroups(S);
chk('保存のキーは新しい mh_xmas_novel_runs_v1', E.XMAS_NOVEL_RUNS_KEY === 'mh_xmas_novel_runs_v1');
chk('数えるまとまりがある', gs.length >= 5, String(gs.length));
const first = {};
gs.slice(0, 3).forEach((g) => g.qs.forEach((q) => { first[q] = { f: true }; }));
gs.slice(3, 5).forEach((g) => g.qs.forEach((q) => { first[q] = { f: false }; }));
const save = { first };
let r = E.xmasNovelRunsNormalize(null);
const b = E.xmasNovelRunBest(S, save, r);
chk('古い保存は first の数が1周目の記録', b.n === 3 && b.run === 1, JSON.stringify(b));
r = { ...r, best: b };
chk('何度作っても二重に数えない', JSON.stringify(E.xmasNovelRunBest(S, save, r)) === JSON.stringify(b));
r = E.xmasNovelRunNext(S, save, r);
chk('はじめからで2周目へ・答えは空・最高は残る', r.run === 2 && !Object.keys(r.ans).length && r.best.n === 3, JSON.stringify(r));
chk('答えていない周は番号を進めない', E.xmasNovelRunNext(S, save, r).run === 2);
gs.slice(0, 2).forEach((g) => g.qs.forEach((q) => { r = E.xmasNovelRunRecord(S, save, r, q, true); }));
chk('少ない周は最高を減らさない', r.best.n === 3 && r.best.run === 1, JSON.stringify(r.best));
const nw = E.xmasNovelRunNow(S, save, r);
chk('いまの周の途中経過(当てた・答えた)', nw.got === 2 && nw.done === 2, JSON.stringify(nw));
r = E.xmasNovelRunRecord(S, save, r, gs[0].qs[0], false);
chk('その周で最初の答えだけ残す', r.ans[gs[0].qs[0]].f === true);
gs[2].qs.forEach((q) => { r = E.xmasNovelRunRecord(S, save, r, q, true); });
chk('同じ数なら早い周のまま', r.best.n === 3 && r.best.run === 1, JSON.stringify(r.best));
gs[3].qs.forEach((q) => { r = E.xmasNovelRunRecord(S, save, r, q, true); });
chk('多くなったら上書き(何周目かも)', r.best.n === 4 && r.best.run === 2, JSON.stringify(r.best));
r = E.xmasNovelRunNext(S, save, r);
chk('次の周へ進んでも最高は残る', r.run === 3 && r.best.n === 4 && r.best.run === 2);
chk('1周目の答え(first)は周の記録で書き換えない', JSON.stringify(save.first) === JSON.stringify(first));
chk('壊れた値は既定値', JSON.stringify(E.xmasNovelRunsNormalize({ run: 'x', ans: [1], best: { n: -1 } })) === JSON.stringify({ v: 1, run: 1, ans: {}, best: { n: 0, run: 1 } }));
chk('はじめての人のはじめからは1周目のまま', E.xmasNovelRunNext(S, { first: {} }, E.xmasNovelRunsNormalize(null)).run === 1);
console.log(bad ? `\n${bad}件のNGがあります` : '\nすべてOK');
process.exit(bad ? 1 : 0);
