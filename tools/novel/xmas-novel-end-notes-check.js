#!/usr/bin/env node
// 事件簿の「綴じた結末」の解説(79-xmas-novel-end-notes.jsx・2026-11-30)の見張り。
//   ① 台本の結末(scene.ending.id)の全部に解説がある / 台本に無い結末の解説が無い
//   ② 解説 t は 80〜200字、真相を見たあとの追記 a は 140字まで
//   ③ 真エンドの前に見られる結末の t に、推理の答えに直結する語(犯人の名前・動機・手口)が無い
//   ④ 綴じた結末の画面が、まだ見ていない結末の解説を出さず、追記は END-G を綴じるまで伏せる(画面の部品の文字で見る)
// 使い方: node tools/novel/xmas-novel-end-notes-check.js   最後に OK / NG の要約だけを出す
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const P = (f) => path.join(ROOT, 'monster-hero/src/parts', f);
const ng = [];

const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8')}\n${fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8')}\n${fs.readFileSync(P('79-xmas-novel-end-notes.jsx'), 'utf8')}
this.E = { XMAS_NOVEL_SCRIPT, xmasNovelScenes, XMAS_NOVEL_END_NOTES };`, ctx);
const { XMAS_NOVEL_SCRIPT: S, xmasNovelScenes, XMAS_NOVEL_END_NOTES: N } = ctx.E;
const ends = xmasNovelScenes(S).filter((s) => s.ending && s.ending.id).map((s) => s.ending);
const ids = new Set(ends.map((e) => e.id));

// ①
ends.forEach((e) => { if (!N[e.id]) ng.push(`解説が無い結末: ${e.id}「${e.name}」`); });
Object.keys(N).forEach((k) => { if (!ids.has(k)) ng.push(`台本に無い結末の解説: ${k}`); });

// ②
Object.entries(N).forEach(([k, v]) => {
  const t = (v && v.t) || '';
  if (t.length < 80 || t.length > 200) ng.push(`${k} の解説の字数 ${t.length}(80〜200字)`);
  if (v && v.a && v.a.length > 140) ng.push(`${k} の追記の字数 ${v.a.length}(140字まで)`);
});

// ③ 真エンドの前に見られる結末: 視点の編・もしもの道(真エンドのあとに開く)と、真相が語られたあとの結末・真エンドを条件に開くおまけを除いた物
const AFTER_TRUTH = new Set(['END-G', 'END-G2', 'END-G3', 'END-N', 'END-DKN1', 'END-DMN1', 'END-DE1', 'END-DK1', 'END-DM1', 'END-DM3', 'END-B2', 'END-O', 'END-O4', 'END-O7']);
const SPOIL = ['きゅうこ', 'カノン', '13分', '十三分', '息子', 'お母さん', '仕返し', 'ねじ巻き', '鏡の扉', '踏んで戻', '楽器のケース', '針を進', '針を動か', 'かばって', 'かばう'];
let pre = 0;
ends.filter((e) => e.kind !== 'pov' && e.kind !== 'ifroute' && !AFTER_TRUTH.has(e.id)).forEach((e) => {
  pre += 1;
  const t = (N[e.id] && N[e.id].t) || '';
  SPOIL.forEach((w) => { if (t.includes(w)) ng.push(`${e.id} の解説(真エンドの前に読める)に「${w}」`); });
});

// ④ 画面: 見た結末の窓にだけ解説の札、追記は END-G を綴じたときだけ
const ui = fs.readFileSync(P('79-xmas-novel-ends.jsx'), 'utf8');
if (!/data-xmas-novel-ending-note/.test(ui)) ng.push('綴じた結末の窓に解説の札(data-xmas-novel-ending-note)が無い');
const hintStart = ui.indexOf('{pick && pick.hint && (');
const hintEnd = ui.indexOf('{pick && !pick.hint && (');
if (hintStart >= 0 && hintEnd > hintStart && /XMAS_NOVEL_END_NOTES|xmasNovelEndNoteOf/.test(ui.slice(hintStart, hintEnd))) ng.push('まだ見ていない結末の窓で解説を引いている');
if (!/afterG\s*&&[^\n]*\.a\b|\.a\s*&&\s*afterG/.test(ui)) ng.push('追記(a)を END-G の前にも出しているかもしれない(afterG で伏せる)');

if (ng.length) { ng.slice(0, 20).forEach((m) => console.log(`NG: ${m}`)); console.log(`NG ${ng.length}件(結末 ${ends.length}・解説 ${Object.keys(N).length})`); process.exit(1); }
console.log(`OK: 結末 ${ends.length} 個すべてに解説・真エンドの前に読める ${pre} 個に伏せる語なし・未見は出さない・追記は END-G のあと`);
