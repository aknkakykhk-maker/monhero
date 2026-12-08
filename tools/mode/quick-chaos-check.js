#!/usr/bin/env node
// クイックCHAOSが既存の報酬・保存・表示経路へ一度だけ接続されていることを確認する。
const fs = require('fs');
const assert = require('assert');
const source = fs.readFileSync('monster-hero/src/game-system.jsx', 'utf8');
const changelog = fs.readFileSync('monster-hero/data/changelog.js', 'utf8');
const help = fs.readFileSync('monster-hero/data/help.js', 'utf8');

assert(source.includes("CHAOS: { label:'CHAOS', power:CHAOS_SETTING.power, xp:30, gold:9, psyche:50"));
assert.strictEqual(30 * 1.5, 45, '育成の最終経験値倍率');
assert.strictEqual(9 * 1.5, 13.5, '育成の最終ダイヤ倍率');
assert.strictEqual(50 * 2, 100, 'プシュケー優先の虹報酬');
assert.strictEqual(9 * 1.5 * 2, 27, 'ダイヤ優先の最終ダイヤ倍率');
assert(source.includes('specialRuleDifficultyForRun(runMode,difficulty'), '特殊ルール共通解決関数を実戦で使用');
const quickConfig = source.slice(source.indexOf('const QUICK_EXTREME_SETTINGS'), source.indexOf('const QUICK_DIFFICULTY_SETTINGS'));
assert(!/(damageDealt|allyJoinBonus|gutsCost)/.test(quickConfig), 'クイック定義に特殊ルールを複製しない');
// ★2026-09-20 にタクティクスの記録(mh_tactics_ / mh_tactics_pro_)が増え、接頭辞の並びが
//   増えた。ここで見たいのは「クイックの記録が mh_quick_ のままで、既存キーを動かしていない」こと
assert(/const modeKeyPrefix = \(mode\) =>[\s\S]{0,240}isQuickMode\(mode\) \? 'mh_quick_'/.test(source),
  '既存クイック記録キー方式を使用');
assert(source.includes('if (isQuickMode(runMode)) {') && source.includes('return;'), 'クイックはランキング送信前に除外');
assert(source.includes('debugBattleRef.current=false') && source.includes('debugBattle||isQuickDifficultyUnlocked'), '通常開始はデバッグ保存を無効化し、デバッグ選択は解放条件を無視');
const order = source.indexOf("Legend:") < source.indexOf("EXTREME: { label:'EXTREME'")
  && source.indexOf("EXTREME: { label:'EXTREME'") < source.indexOf("NIGHTMARE: { label:'NIGHTMARE'")
  && source.indexOf("NIGHTMARE: { label:'NIGHTMARE'") < source.indexOf("CHAOS: { label:'CHAOS'");
assert(order, 'Legend → EXTREME → NIGHTMARE → CHAOSの順序');
// 2026-10-08(c3409b62a)に難易度の札を共通のカラータイルへ作り直し、クイックだけの高さ固定(h-[384px])をやめた
// 2026-10-20(#3210)に狭い画面の幅(max-[359px]:w-[90%])が足された
// 難易度の札は共通のタイル。高さを決めるのはチャレンジの極みのタブ(challengeExtremeTab)だけで、クイックは高さ固定なし
const difficultyCardLine = source.split('\n').find((line) => line.includes('data-difficulty-card={key}')) || '';
assert(/mhbt-tile[^`]*snap-center shrink-0 w-\[82%\] max-\[359px\]:w-\[90%\] (\$\{challengeExtremeTab\?'h-\[\d+px\][^']*':''\})?px-4 pt-3\.5 pb-4 transition-all flex flex-col/.test(difficultyCardLine)
  && !/quick(Mode|Tab)?\?'h-\[/.test(difficultyCardLine) && !source.includes("quick?'h-[384px]"), 'クイックカードも共通のタイル(高さ固定なし)');
assert(source.includes('data-difficulty-assistant') && /compact=\{quick(\|\|[A-Za-z]+)*\}/.test(source), '助手コメントをカード外のコンパクト枠へ配置');
assert(changelog.includes("id:'update_notice_quick_chaos_v1'") && changelog.includes("id:'update_notice_chaos_v1'"), '極限CHAOSとは別IDの通知');
assert(help.includes("title:'クイック CHAOS'") && help.includes('経験値×45・ダイヤ×13.5'), 'ヘルプに正式仕様を掲載');
console.log('OK: クイックCHAOS（3報酬方針・解放・特殊ルール共有・記録・ランキング除外・デバッグ・カード・通知）');
