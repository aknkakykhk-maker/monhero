#!/usr/bin/env node
// 事件簿の「見た結末を、お話の初めから通しで見る」(2026-12-23・79-xmas-novel-guide.jsx の xmasNovelThroughPlan)の見張り。画面は開かない。
//   ① 全部の結末(案内しない頁を除く)で、初めから1行ずつ・道の答えで進むと、必ずその結末に着く(読んだ印が無い保存・全部読んだ保存の両方)
//   ② 初めは「はじめから」と同じ場面。過去編の結末だけは過去編の初めから
//   ③ 章の一覧は、道で通る章だけを通る順に持ち、どの章へ飛んでも同じ結末に着く
//   ④ 続き(場面と行の番号)から作った状態が、通しで進んだ時の状態と同じ。道に無い場所は null(呼ぶ側は初めから)
//   ⑤ まだ見ていない結末・案内しない頁には道を返さない
//   ⑥ 続きの保存の正規化(壊れた値を捨てる)
//   ⑦ 画面側: 通しの間は読んだ印を増やさない・続きの保存は別のキーだけ
// 使い方: node tools/novel/xmas-novel-through-check.js [--verbose]
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const P = (f) => path.join(ROOT, 'monster-hero/src/parts', f);
const VERBOSE = process.argv.includes('--verbose');
const guideSrc = fs.readFileSync(P('79-xmas-novel-guide.jsx'), 'utf8');
const mark = guideSrc.indexOf('// ---- 見取り図の道しるべの窓に出す欄 ----');
if (mark < 0) { console.log('NG 通し: 79-xmas-novel-guide.jsx の区切りが無い'); process.exit(1); }
const ctx = vm.createContext({});
vm.runInContext([fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8'), fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8'), guideSrc.slice(0, mark),
  'this.E = { S: XMAS_NOVEL_SCRIPT, xmasNovelScenes, xmasNovelFreshCur, xmasNovelChapters, xmasNovelSettle, xmasNovelStep, xmasNovelApplyRow, xmasNovelGuideAfter, xmasNovelThroughPlan, xmasNovelThroughAt, xmasNovelThroughNormalize, XMAS_NOVEL_GUIDE_NONE };'].join('\n'), ctx);
const E = ctx.E; const S = E.S;
const scenes = E.xmasNovelScenes(S);
const ids = [...new Set(scenes.filter((s) => s.ending && s.ending.id).map((s) => s.ending.id))];
const allRead = [...new Set(scenes.flatMap((s) => (s.rows || []).map((r) => r && r.k).filter(Boolean)))];
const none = (id) => Object.prototype.hasOwnProperty.call(E.XMAS_NOVEL_GUIDE_NONE, id);
const bad = [];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// 画面の「すすめる」と同じに、1行ずつ進む(早送りを使わない)
const play = (plan, cur0, seen, visit) => {
  let st = E.xmasNovelSettle(S, cur0, seen);
  for (let k = 0; k < 40000 && st; k += 1) {
    if (!st.row) return st.ending ? st.ending.id : '(終わり)';
    if (visit) visit(st);
    if (st.row.t !== 'q') { st = E.xmasNovelStep(S, E.xmasNovelApplyRow(st.cur, st.row), seen); continue; }
    if (!Object.prototype.hasOwnProperty.call(plan.picks, st.row.id)) return `(道に無い問い ${st.row.id})`;
    st = E.xmasNovelGuideAfter(S, st, st.row, plan.picks[st.row.id], seen);
  }
  return '(進めない)';
};
const past = new Set(E.xmasNovelChapters(S).filter((c) => c.past).map((c) => c.id));
let n = 0; let restored = 0; let jumps = 0;
[['印なし', []], ['全部読んだ', allRead]].forEach(([name, read]) => ids.forEach((id, no) => {
  const seen = { endings: ids, read };
  const plan = E.xmasNovelThroughPlan(S, seen, id);
  if (none(id)) { if (plan) bad.push(`${id}: 案内しない頁なのに道が返った`); return; }
  if (!plan) { bad.push(`${id}[${name}]: 道が無い`); return; }
  const order = []; const heads = {}; const spots = []; let k = 0;
  const end = play(plan, plan.start, seen, (st) => {
    if (!order.includes(st.scene.chapter)) { order.push(st.scene.chapter); heads[st.scene.chapter] = st.cur; }
    if ((k += 1) % 397 === no % 397 || st.row.t === 'q' && k % 5 === 0) spots.push(st.cur);
  });
  if (end !== id) bad.push(`${id}[${name}]: 初めから通すと ${end} に着く`); else n += 1;
  const first = scenes.find((s) => s.id === plan.start.scene);
  if (plan.start.scene !== E.xmasNovelFreshCur(S).scene && !(first && past.has(first.chapter))) bad.push(`${id}: 初めの場面が ${plan.start.scene}`);
  if (!same(order, plan.chapters.map((c) => c.id))) bad.push(`${id}: 章の並びが道と違う ${plan.chapters.map((c) => c.id)} / ${order}`);
  if (!read.length) return;
  // 章の頭の状態が、初めから通した時の状態と1字も違わなければ、その先も同じ道(進み方は状態だけで決まる)。毎回最後まで通すと遅いので比べる
  plan.chapters.forEach((c) => { const st = E.xmasNovelSettle(S, c.cur, seen); jumps += 1; if (!st.row || !same(st.cur, heads[c.id])) bad.push(`${id}: 章 ${c.id} へ飛んだ時の状態が、初めから通した時と違う`); });
  { const c = plan.chapters[no % plan.chapters.length]; const e = play(plan, c.cur, seen); if (e !== id) bad.push(`${id}: 章 ${c.id} へ飛ぶと ${e} に着く`); } // 1つは実際に最後まで
  spots.filter((_, i) => i % Math.ceil(spots.length / 6) === 0).forEach((c) => {
    const got = E.xmasNovelThroughAt(S, plan, seen, { s: c.scene, i: c.idx });
    restored += 1;
    if (!got || !same([got.scene, got.idx, got.flags, got.clues, got.ans], [c.scene, c.idx, c.flags, c.clues, c.ans])) bad.push(`${id}: ${c.scene} の ${c.idx} 行目の続きが、通した時の状態と違う`);
  });
  [{ s: 'NO-SUCH', i: 0 }, { s: plan.start.scene, i: 99999 }, null].forEach((at) => { if (E.xmasNovelThroughAt(S, plan, seen, at)) bad.push(`${id}: 道に無い続き ${JSON.stringify(at)} から状態を作った`); });
  if (VERBOSE) console.log(`  ${id}: 問い ${Object.keys(plan.picks).length} / 章 ${order.join('>')}`);
}));
ids.forEach((id) => { if (E.xmasNovelThroughPlan(S, { endings: ids.filter((x) => x !== id), read: [] }, id)) bad.push(`${id}: まだ見ていない結末に道を返した`); });
const nz = E.xmasNovelThroughNormalize;
[null, 5, [], { at: 3 }, { at: [] }].forEach((x) => { if (!same(nz(x), { v: 1, at: {} })) bad.push(`正規化: ${JSON.stringify(x)}`); });
if (!same(nz({ v: 1, at: { 'END-G': { s: 'C1-1', i: 3, c: 'C1', z: 1 }, 'END-A': { s: 'C1-1', i: -1 }, 'END-B': { s: 5, i: 1 }, bad: { s: 'C1-1', i: 1 } } }), { v: 1, at: { 'END-G': { s: 'C1-1', i: 3, c: 'C1' } } })) bad.push('正規化: 良い物だけを残していない');
const scr = fs.readFileSync(P('79-screen-xmas-novel.jsx'), 'utf8');
if (!/!s\.read\.includes\(r\.k\) && !\(guideRef\.current && guideRef\.current\.through\)\) s = /.test(scr)) bad.push('画面: 通しの間に読んだ印を増やさない所が見つからない');
if (!/const XMAS_NOVEL_THROUGH_KEY = 'mh_xmas_novel_through_v1';/.test(guideSrc)) bad.push('続きの保存キーの名前が変わった');
if (bad.length) { console.log(`NG 通し: ${bad.length}件`); bad.slice(0, 40).forEach((b) => console.log(`  - ${b}`)); process.exit(1); }
console.log(`OK 通し: ${n / 2} の結末が初めから着く(2通りの保存)・章へ飛ぶ ${jumps}・続きから ${restored}`);
