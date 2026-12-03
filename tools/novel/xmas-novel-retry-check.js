#!/usr/bin/env node
// 事件簿の結末の「選び直す」「選択の直前からやり直す」の見張り(2026-12-01 社長「死んでないはずの俺が死んだことになってる」)。
//   戻る先の問いの行では、その問いに着いた時の状態(登場人物の生死・行方不明、フラグ、手がかり、答えの記録)へ丸ごと戻る。
//   死の分岐で付いた印が残らないこと。
//   1. 台本を実際に進める: 問いごとに選択肢を選び、返し・行を当てながら(問いの行では地図の記録 route.at を残す)結末まで進め、
//      「選び直す」のある結末に着いたら xmasNovelRetryCur で戻し、戻る先の問いに着いた時の状態と同じかを見る
//   2. 作った状態でも見る: 選び直しのある結末ごとに、死の印を付けた状態から戻して、問いの時点の状態に戻るか
//   3. 地図の記録が無い時は、前と同じ跳び方(場所だけ問いの行へ)
// 使い方: node tools/novel/xmas-novel-retry-check.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const P = (f) => path.join(ROOT, 'monster-hero/src/parts', f);
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8')}\n${fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8')}
this.E = { XMAS_NOVEL_SCRIPT, xmasNovelSceneById, xmasNovelFindRow, xmasNovelRowAt, xmasNovelRetryCur, xmasNovelJump, xmasNovelSettle, xmasNovelStep,
  xmasNovelApplyRow, xmasNovelAnswer, xmasNovelOptionsOf, xmasNovelCtx, xmasNovelRouteRecord, xmasNovelRouteNormalize, xmasNovelRouteKeyOf };`, ctx);
const E = ctx.E;
const S = E.XMAS_NOVEL_SCRIPT;
const fails = [];
const fail = (m) => fails.push(m);
const J = (x) => JSON.stringify(x);
// 比べるのは状態の中身(場所・フラグ・手がかり・答え・登場人物)。キーの並びは問わない
const sorted = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.keys(o).sort().reduce((a, k) => { a[k] = sorted(o[k]); return a; }, {}) : Array.isArray(o) ? o.map(sorted) : o);
const same = (a, b) => ['scene', 'idx', 'flags', 'clues', 'ans', 'panel'].every((k) => J(sorted(a && a[k])) === J(sorted(b && b[k])));

const retryTarget = (scene) => (scene && scene.next && !E.xmasNovelSceneById(S, scene.next) && E.xmasNovelFindRow(S, scene.next) ? scene.next : null);
const retryEnds = S.scenes.filter((s) => s.ending && retryTarget(s));
if (retryEnds.length < 10) fail(`選び直しのある結末が ${retryEnds.length} 件しかない(検査の前提が崩れた)`);

// ---- 1. 台本を実際に進める ----
const questions = [];
S.scenes.forEach((sc) => (sc.rows || []).forEach((r, idx) => { if (r && r.t === 'q' && r.kind === 'action') questions.push({ sc, idx, r }); }));
const covered = new Set();
let checked = 0;
const ENDINGS = []; // 見た結末(おまけの選択肢の条件用)は空のまま
for (const { sc, idx, r: q0 } of questions) {
  for (const side of [1, 2]) {
    const base = { scene: sc.id, idx, flags: { f_A1: side }, clues: [], ans: {}, panel: {} };
    const opts = E.xmasNovelOptionsOf(q0, E.xmasNovelCtx(S, base, ENDINGS));
    for (const o of opts) {
      let route = E.xmasNovelRouteRecord(E.xmasNovelRouteNormalize(null, S), S, base);
      let st = E.xmasNovelSettle(S, base);
      let pick = o.i;
      let first = true;
      for (let guard = 0; st && guard < 4000; guard += 1) {
        if (!st.row) {
          const t = retryTarget(st.ending ? st.scene : null);
          if (st.ending && t) {
            const back = E.xmasNovelRetryCur(S, st.cur, t, null, route);
            const want = route.at[E.xmasNovelRouteKeyOf(t, st.cur)];
            if (!want) break; // 戻る先の問いより後から進め始めた(その問いを通っていない)組み合わせは、ここでは見ない
            if (!same(back, want)) fail(`${sc.id}:${q0.id} の${o.i + 1}つめ → ${st.scene.id} の「選び直す」で ${t} の時点に戻らない: 登場人物 ${J(back.panel)}(正しくは ${J(want.panel)})`);
            const row = E.xmasNovelRowAt(S, back);
            if (!row || row.id !== t) fail(`${st.scene.id} の「選び直す」の行き先が ${t} の行でない`);
            covered.add(st.scene.id); checked += 1;
          }
          break;
        }
        const r = st.row;
        if (r.t !== 'q') { st = E.xmasNovelStep(S, E.xmasNovelApplyRow(st.cur, r)); continue; }
        route = E.xmasNovelRouteRecord(route, S, st.cur);
        if (!first) {
          if (r.once) break; // やり直しのない推理の先は別の検査(結末の道筋)で見る
          if (r.kind === 'present') pick = (r.answer || [])[0];
          else if (r.kind === 'person') pick = (r.answer || [])[0];
          else { const os = E.xmasNovelOptionsOf(r, E.xmasNovelCtx(S, st.cur, ENDINGS)); pick = os.length ? os[0].i : null; }
          if (pick === null || pick === undefined) break;
        }
        first = false;
        const a = E.xmasNovelAnswer(S, st.cur, r, pick, ENDINGS, []);
        let c = a.cur; (a.replies || []).forEach((x) => { c = E.xmasNovelApplyRow(c, x); });
        st = a.then === 'next' ? E.xmasNovelStep(S, c) : a.then === 'retry' ? null : E.xmasNovelSettle(S, E.xmasNovelJump(S, c, a.then.to));
      }
    }
  }
}
if (checked < 10) fail(`実際に進めて「選び直す」を確かめられたのが ${checked} 回しかない(検査の前提が崩れた)`);

// ---- 2. 作った状態で見る(選び直しのある結末すべて) ----
const someone = 'atsu';
for (const e of retryEnds) {
  const t = retryTarget(e);
  const at = E.xmasNovelFindRow(S, t);
  const snap = { scene: at.scene.id, idx: at.idx, flags: { f_A1: 1, f_keep: 1 }, clues: [{ n: '前からの手がかり', d: '' }], ans: {}, panel: { kuroba: 'missing' } };
  const route = { at: { [E.xmasNovelRouteKeyOf(t, snap)]: snap } };
  const dead = { scene: e.id, idx: (e.rows || []).length, flags: { f_A1: 1, f_keep: 1, f_dead_branch: 1 }, clues: [{ n: '前からの手がかり', d: '' }, { n: '死の分岐の手がかり', d: '' }], ans: { [t]: { t: 1, f: true, pick: 0 } }, panel: { kuroba: 'missing', [someone]: 'dead' } };
  const back = E.xmasNovelRetryCur(S, dead, t, null, route);
  if (!same(back, snap)) fail(`${e.id} の「選び直す」で死の分岐の印が残る: ${J({ panel: back.panel, flags: back.flags, clues: back.clues.length })}`);
  // 3. 地図の記録が無い → 前と同じ(場所だけ問いの行へ)
  const old = E.xmasNovelRetryCur(S, dead, t, null, null);
  const jumped = E.xmasNovelJump(S, dead, t, null);
  if (J(old) !== J(jumped)) fail(`${e.id}: 地図の記録が無い時の跳び方が前と変わった`);
  // 別の問いの記録しか無い → 使わない
  const other = { at: { 'ZZ9|1': { ...snap, scene: 'nope' } } };
  if (J(E.xmasNovelRetryCur(S, dead, t, null, other)) !== J(jumped)) fail(`${e.id}: 別の問いの記録で戻ってしまう`);
}

const uncovered = retryEnds.filter((e) => !covered.has(e.id)).map((e) => e.id);
if (fails.length) {
  console.error(`✗ 事件簿の「選び直す」の検査で ${fails.length} 件`);
  fails.slice(0, 20).forEach((m) => console.error(`  - ${m}`));
  process.exit(1);
}
console.log(`✓ 事件簿の「選び直す」: 選び直しのある結末 ${retryEnds.length} 件・実際に進めて ${checked} 回(${covered.size} 件の結末)で、問いの時点の状態に戻る${uncovered.length ? `(実際には着かなかった結末 ${uncovered.length} 件は作った状態で確認)` : ''}`);
