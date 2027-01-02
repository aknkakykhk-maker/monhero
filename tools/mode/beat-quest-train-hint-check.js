#!/usr/bin/env node
// ビートクエスト: 修行で勝てなかった後の案内と「もう一度」のボタンを確かめる(保存・通信・画面なし)。
//   node tools/mode/beat-quest-train-hint-check.js
// 見ること: 開いた時の Lv が、推奨が総合力を超えない、いちばん高い Lv / 修行の場の全部 × 選べる Lv の全部で、Lv を変える案内は、本当に下げられる時だけ出る / もっと低い Lv の場所を勧める時は、その場所がもう開いている / 縦では残りの数が2行目に出る
'use strict';
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts/80-screen-rhythm-quest.jsx'), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert(i >= 0 && j > i, `${a} が見つからない`); return src.slice(i, j); };
const { SPOTS, hint } = vm.runInNewContext(`${cut('const BEAT_QUEST_TRAIN_SPOTS =', '\n});')}\n});${cut('const beatQuestTrainLossHint =', '\n};')}\n};({ SPOTS: BEAT_QUEST_TRAIN_SPOTS, hint: beatQuestTrainLossHint })`);
const all = Object.values(SPOTS).flat(); let n = 0; assert(all.length >= 4);
for (const spot of all) for (let lv = spot.lo; lv <= spot.hi; lv++) for (const noGear of [false, true]) {
  const t = hint(spot, lv, noGear), at = `${spot.name} Lv${lv}${noGear ? ' 装備なし' : ''}: ${t}`; n++;
  assert.equal(/修行の Lv (を下げ|か装備を変更)/.test(t), lv > spot.lo, at);
  // 低い場所を勧めるのは、いちばん低い Lv を選んでいて、もっと低い所がこの場所より前に(または同時に)開いている時だけ
  assert.equal(/Lv の低い修行の場/.test(t), lv === spot.lo && all.some((x) => x.lo < spot.lo && x.after <= spot.after), at);
  assert.equal(/装備/.test(t), !noGear, at); assert(/再挑戦できます$/.test(t), at);
  assert(t.split('|').every((x) => x.length <= 18), `折り返せない所が長い(縦320で切れる) ${at}`);
}
const button = cut('data-beat-quest-train-again disabled', '</PlateButton>');
assert(/wide \? `チケットでもう一度（×/.test(button) && /<small>チケット×/.test(button) && /wide \? `もう一度（残り/.test(button) && /<small>残り/.test(button), '縦では残りの数を2行目に分ける(1行だと縦320・390で隣のボタンにかかる)');
assert(/\[data-beat-quest-train-again\] small\{display:block/.test(src), '残りの数の行の見た目が無い');
// 修行の場を開いた時の Lv: 推奨が、いまの総合力を超えない、いちばん高い Lv。無ければ、いちばん低い Lv。総合力が分からない時も、いちばん低い Lv
const startLv = vm.runInNewContext(`const beatQuestForceGot = () => true, beatQuestForceNeed = (lv) => lv * 100, beatQuestStoryForce = (base) => base;${cut('const beatQuestTrainStartLv =', '\n')};beatQuestTrainStartLv`), L = [4, 5, 6, 7];
for (const [now, want] of [[0, 4], [399, 4], [400, 4], [599, 5], [600, 6], [9999, 7]]) assert.equal(startLv(L, now ? { now, size: 3, arms: null } : null), want, `総合力 ${now} の時の始まりの Lv`);
console.log(`OK: 修行の後の案内 ${n}通り(修行の場 ${all.length}か所)`);
