#!/usr/bin/env node
// 事件簿の結末の題の出し方の見張り(社長「エンディングのタイトルは最後に出るほうが臨場感ある」)。
//   全部の結末で: 1行目の題の帯「十三番目の鐘 エンディング「…」」は、進めるときに飛ばす(本文の前に出ない)
//                 締めの「—— おしまい」の行は最後の1行だけで、そこで画面が題を出す(本文の途中で出ない・二度出ない)
//                 題の帯が1行目以外にあると、本文の途中で出てしまうので NG
//   画面の部品に、締めの札(endClose)と、題が浮かぶまで閉じない待ちがあるか
// 使い方: node tools/novel/xmas-novel-end-close-check.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const P = (f) => path.join(ROOT, 'monster-hero/src/parts', f);
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8')}\n${fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8')}
this.E = { XMAS_NOVEL_SCRIPT, xmasNovelSettle, xmasNovelStep, xmasNovelEndTitleRow, xmasNovelIsEndCloseRow };`, ctx);
const E = ctx.E;
const S = E.XMAS_NOVEL_SCRIPT;
const fails = [];
const fail = (m) => fails.push(m);
const TITLE = /エンディング「/;

const ends = S.scenes.filter((s) => s.ending);
ends.forEach((sc) => {
  const rows = sc.rows || [];
  const titles = rows.map((r, i) => (r.t === 'band' && TITLE.test(r.x || '') ? i : -1)).filter((i) => i >= 0);
  if (titles.length !== 1 || titles[0] !== 0) { fail(`${sc.id}: 題の帯が1行目に1つだけでない(行 ${titles.join(',') || '無し'})`); return; }
  if (!E.xmasNovelEndTitleRow(sc)) { fail(`${sc.id}: 題の帯を見分けられない`); return; }
  const closes = rows.filter((r) => E.xmasNovelIsEndCloseRow(sc, r));
  if (closes.length !== 1) fail(`${sc.id}: 締めの「おしまい」の行が最後の1行に無い(題が出ないまま終わる)`);
  // 頭から進めたとき、題の帯の行に止まらない
  let st = E.xmasNovelSettle(S, { scene: sc.id, idx: 0, flags: {}, clues: [], ans: {}, panel: {} }, { endings: [], read: [] });
  if (st.row && st.row === rows[0]) fail(`${sc.id}: 本文の前に題の帯が出る`);
  for (let g = 0; st && st.row && st.scene && st.scene.id === sc.id && g < 500; g += 1) {
    if (st.row === rows[0]) { fail(`${sc.id}: 進める途中で題の帯に止まった`); break; }
    st = E.xmasNovelStep(S, st.cur, { endings: [], read: [] });
  }
});

const scr = fs.readFileSync(P('79-screen-xmas-novel.jsx'), 'utf8');
if (!/kind: 'endClose'/.test(scr) || !/data-xmas-novel-end-close/.test(scr)) fail('画面に結末の締めの札(endClose)が無い');
if (!/XMAS_NOVEL_END_CLOSE_HOLD_MS/.test(scr)) fail('締めの札に、題が浮かぶまで閉じない待ちが無い');

if (fails.length) { console.log(`NG: 結末の題の出し方 ${fails.length} 件`); fails.slice(0, 20).forEach((m) => console.log(`  - ${m}`)); process.exit(1); }
console.log(`OK: 結末の題は本文の前に出ず、締めで1回だけ出る(結末 ${ends.length} 個)`);
