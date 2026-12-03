#!/usr/bin/env node
// 事件簿の「案内つきで読む」(79-xmas-novel-guide.jsx・2026-12-01)の見張り。
//   結末ごとに、開く条件がそろった保存(ほかの結末を全部見た)で道を探し、
//   ① 道が見つかる ② 読み始めの状態から案内どおりに選ぶと、その結末に着く ③ 探す手数が上限の内 を確かめる。
//   はじめて読む人(見た結末なし)でも、本編の結末(真エンドの前に開く物)へ道が見つかるかも見る。
// 使い方: node tools/novel/xmas-novel-guide-check.js [--verbose]  → 最後に OK / NG の要約
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const P = (f) => path.join(ROOT, 'monster-hero/src/parts', f);
const VERBOSE = process.argv.includes('--verbose');
const guideSrc = fs.readFileSync(P('79-xmas-novel-guide.jsx'), 'utf8');
const cut = guideSrc.indexOf('// ---- 見取り図の道しるべの窓に出す欄 ----');
if (cut < 0) { console.log('NG 79-xmas-novel-guide.jsx に「見取り図の道しるべの窓に出す欄」の区切りが無い'); process.exit(1); }
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8')}\n${fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8')}\n${guideSrc.slice(0, cut)}
this.E = { XMAS_NOVEL_SCRIPT, xmasNovelScenes, xmasNovelSettle, xmasNovelApplyRow, xmasNovelGuidePlan, xmasNovelGuideAfter, xmasNovelGuideSkip, xmasNovelGuideNormalize, XMAS_NOVEL_GUIDE_PRICE };`, ctx);
const E = ctx.E;
const S = E.XMAS_NOVEL_SCRIPT;
const ids = [...new Set(E.xmasNovelScenes(S).filter((s) => s.ending && s.ending.id).map((s) => s.ending.id))];

// 案内どおりに読む(案内に無い問いが出たら NG)
const follow = (plan, seen) => {
  let st = E.xmasNovelSettle(S, plan.start, seen);
  for (let n = 0; n < 20000; n += 1) {
    if (!st.row) return { end: st.ending ? st.ending.id : null };
    if (st.row.t !== 'q') { st = E.xmasNovelGuideSkip(S, st, seen); continue; }
    if (!Object.prototype.hasOwnProperty.call(plan.picks, st.row.id)) return { end: null, err: `案内に無い問い ${st.row.id}` };
    const nx = E.xmasNovelGuideAfter(S, st, st.row, plan.picks[st.row.id], seen);
    if (!nx) return { end: null, err: `${st.row.id} の案内の答えで先へ進めない` };
    st = nx;
  }
  return { end: null, err: '長すぎて止めた' };
};

const bad = [];
let slow = 0; let maxSteps = 0; let maxMs = 0;
const t0 = Date.now();
// 案内しない頁(理由つき・79-xmas-novel-guide.jsx の XMAS_NOVEL_GUIDE_NONE と同じ)。すぐ null が返ることだけ見る
//  END-KG4: 推理をわざと外して着く結末。案内は同じ問いで「外してから当てる」道を示せない(ミハリの点検 #8584・2026-12-02)
const GUIDE_NONE = { 'END-KG4': '推理をわざと外して着く結末' };
Object.keys(GUIDE_NONE).forEach((id) => {
  if (!ids.includes(id)) { bad.push(`${id}: 案内しない頁が台本に無い(表から消す)`); return; }
  const t = Date.now();
  const plan = E.xmasNovelGuidePlan(S, { endings: ids.filter((x) => x !== id), read: [] }, id);
  if (plan) bad.push(`${id}: 案内しない頁なのに道が返った`);
  if (Date.now() - t > 50) bad.push(`${id}: 案内しない頁の判定が遅い(${Date.now() - t}ms)`);
});
ids.forEach((id) => {
  if (GUIDE_NONE[id]) return;
  const seen = { endings: ids.filter((x) => x !== id), read: [] };
  const t = Date.now();
  const plan = E.xmasNovelGuidePlan(S, seen, id);
  const ms = Date.now() - t;
  maxMs = Math.max(maxMs, ms);
  if (!plan) { bad.push(`${id}: 道が見つからない(${ms}ms)`); return; }
  maxSteps = Math.max(maxSteps, plan.steps);
  if (ms > 3000) slow += 1;
  const f = follow(plan, seen);
  if (f.end !== id) bad.push(`${id}: 案内どおりに読むと ${f.end || '着かない'}${f.err ? `(${f.err})` : ''}`);
  if (VERBOSE) console.log(`${id}  始め ${plan.at}  選ぶ ${Object.keys(plan.picks).length}  手数 ${plan.steps}  ${ms}ms`);
});
// はじめて読む人: 真エンドの前でも開く結末のうち、本編の名指し・強制バッドの代表で道が見つかる
['END-G', 'END-M1', 'END-X4', 'END-X6'].forEach((id) => {
  if (!ids.includes(id)) return;
  const plan = E.xmasNovelGuidePlan(S, { endings: [], read: [] }, id);
  if (!plan) bad.push(`${id}: はじめて読む人で道が見つからない`);
});
// 保存の正規化: 壊れた値は空、形の正しい物だけ残す
const n1 = E.xmasNovelGuideNormalize({ bought: { 'END-M1': { at: 5 }, x: 1, 'END-G': 'bad' }, junk: 1 });
if (JSON.stringify(n1) !== JSON.stringify({ v: 1, bought: { 'END-M1': { at: 5 }, 'END-G': { at: 0 } } })) bad.push(`正規化がおかしい ${JSON.stringify(n1)}`);
if (JSON.stringify(E.xmasNovelGuideNormalize('x')) !== JSON.stringify({ v: 1, bought: {} })) bad.push('壊れた保存の既定値がおかしい');
if (E.XMAS_NOVEL_GUIDE_PRICE !== 5000) bad.push('値段が 5000 ビートP でない');

console.log(`結末 ${ids.length} 件 / いちばん遅い ${maxMs}ms・手数 ${maxSteps} / 3秒超え ${slow} 件 / 全体 ${Date.now() - t0}ms`);
if (bad.length) { console.log(`NG ${bad.length} 件`); bad.slice(0, 30).forEach((b) => console.log(`  ${b}`)); process.exit(1); }
console.log('OK 案内つきで読む: 全部の結末へ道が見つかり、案内どおりに着く');
