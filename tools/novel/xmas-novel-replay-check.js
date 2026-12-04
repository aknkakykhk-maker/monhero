#!/usr/bin/env node
// 事件簿の「綴じた結末を、分かれ道の手前から見返す」(r1204-043・79-xmas-novel-guide.jsx の xmasNovelGuideReplayPlan)の見張り。
//   結末ごとに、その結末を見た保存で見返しの道を求め、
//   ① 道が見つかる(案内しない頁 END-KG4 などは「結末だけ見返す」に残るので、道が無いことを確かめる)
//   ② 読み始めの状態から、見返しの選ぶ物どおりに選ぶと、その結末に着く(推理を引っ張る人などの印で別の結末に落ちない)
//   ③ 始まりが「分かれる所」の問い(綴じた結末の分かれる所・見取り図の札)のうち、道の上で最後の物の手前
//   ④ まだ見ていない結末には道を返さない(ネタバレしない)
//   ⑤ 画面側: 見返しの間は一発正解・周の記録・ランキングに数えない(answer の分け方)・抜けるときに見返す前の保存へ戻す
// 使い方: node tools/novel/xmas-novel-replay-check.js [--verbose]  → 最後に OK / NG の要約
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const P = (f) => path.join(ROOT, 'monster-hero/src/parts', f);
const VERBOSE = process.argv.includes('--verbose');
const head = (f, mark) => { const s = fs.readFileSync(P(f), 'utf8'); const i = s.indexOf(mark); if (i < 0) throw new Error(`${f} に「${mark}」が無い`); return s.slice(0, i); };
let E;
try {
  const ctx = vm.createContext({});
  vm.runInContext([fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8'), fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8'),
    head('79-xmas-novel-guide.jsx', '// ---- 見取り図の道しるべの窓に出す欄 ----'),
    head('79-xmas-novel-map.jsx', 'const XmasNovelMap = ('), head('79-xmas-novel-ends.jsx', 'const XmasNovelEndShelf = ('),
    'this.E = { S: XMAS_NOVEL_SCRIPT, xmasNovelScenes, xmasNovelSettle, xmasNovelGuideAfter, xmasNovelGuideSkip, xmasNovelGuideReplayPlan, xmasNovelEndsBranchQs, XMAS_NOVEL_GUIDE_NONE };'].join('\n'), ctx);
  E = ctx.E;
} catch (e) { console.log(`NG 見返し: 読み込めない(${e.message})`); process.exit(1); }
const S = E.S;
const ids = [...new Set(E.xmasNovelScenes(S).filter((s) => s.ending && s.ending.id).map((s) => s.ending.id))];
const bad = [];
let maxMs = 0; let n = 0;
ids.forEach((id) => {
  const seen = { endings: ids, read: [] };
  const qs = E.xmasNovelEndsBranchQs(S, id);
  const t = Date.now();
  const plan = E.xmasNovelGuideReplayPlan(S, seen, id, qs);
  maxMs = Math.max(maxMs, Date.now() - t);
  if (Object.prototype.hasOwnProperty.call(E.XMAS_NOVEL_GUIDE_NONE, id)) { if (plan) bad.push(`${id}: 案内しない頁なのに見返しの道が返った`); return; }
  if (!plan) { bad.push(`${id}: 見返しの道が見つからない`); return; }
  if (E.xmasNovelGuideReplayPlan(S, { endings: ids.filter((x) => x !== id), read: [] }, id, qs)) bad.push(`${id}: まだ見ていない結末に見返しの道を返した`);
  let st = E.xmasNovelSettle(S, plan.start, seen);
  let firstQ = null;
  let ok = false;
  for (let k = 0; k < 20000; k += 1) {
    if (!st.row) { ok = !!(st.ending && st.ending.id === id); if (!ok) bad.push(`${id}: 見返すと別の結末 ${st.ending ? st.ending.id : '(なし)'} に着く`); break; }
    if (st.row.t !== 'q') { st = E.xmasNovelGuideSkip(S, st, seen); continue; }
    if (!firstQ) firstQ = st.row.id;
    if (!Object.prototype.hasOwnProperty.call(plan.picks, st.row.id)) { bad.push(`${id}: 見返しの選ぶ物に無い問い ${st.row.id}`); break; }
    st = E.xmasNovelGuideAfter(S, st, st.row, plan.picks[st.row.id], seen);
    if (!st) { bad.push(`${id}: ${firstQ} の先で進めない`); break; }
  }
  if (firstQ !== plan.at) bad.push(`${id}: 読み始めの先の最初の問いが ${firstQ}(見返しの始まりの問い ${plan.at} ではない)`);
  if (qs.length && !qs.includes(plan.at) && VERBOSE) console.log(`  (参考) ${id}: 分かれる所の問いが道に無く、道の最後の問い ${plan.at} から`);
  if (ok) n += 1;
  if (VERBOSE) console.log(`  ${id}: ${plan.at} の ${plan.back} 行前から`);
});
// 画面側の分け方(文字で見る)
const scr = fs.readFileSync(P('79-screen-xmas-novel.jsx'), 'utf8');
if (!/if \(q\.score && replayRef\.current\)[^\n]*\n\s*else if \(q\.score\)/.test(scr)) bad.push('画面: 見返しの間に答えを一発正解・周・ランキングへ数えない分け方が見つからない');
if (!/const leaveReplay = \(\) =>/.test(scr) || !/const start = \(cur, replay = false\) => \{\n\s*if \(!replay\) leaveReplay\(\);/.test(scr)) bad.push('画面: 見返しを抜けるときに見返す前の保存へ戻す所が見つからない');
if (maxMs > 3000) bad.push(`見返しの道を求めるのが遅い(${maxMs}ms)`);
if (bad.length) { bad.slice(0, 20).forEach((b) => console.log(`NG ${b}`)); console.log(`NG 見返し: ${bad.length} 件`); process.exit(1); }
console.log(`OK 見返し: ${n} 件の結末を分かれ道の手前から見返せて、その結末に着く(いちばん遅い ${maxMs}ms)`);
