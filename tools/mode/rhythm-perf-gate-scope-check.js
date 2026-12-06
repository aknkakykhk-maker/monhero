#!/usr/bin/env node
// 演奏の重さの比べ(tools/mode/rhythm-perf-gate.js)が「回る・回らない」の見分け(tools/mode/lib/rhythm-play-code.js)の見張り。
// 2026-12-06 社長「最近検査にめちゃくちゃ時間掛かってるけど全部必要なやつ？」→ 譜面データだけの変更では1時間の比べを回さない。
// 逆に、描き方・判定・演出のプログラムや設定値が変わったときは必ず回ること(見逃すと重くなった版が公開される)。
// 今の D/rhythm-mode.js を少しずつ書き換えた版を作り、見分けの答えを確かめる(ブラウザを使わない・十数秒)。
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const { classify } = require('./lib/rhythm-play-code');
const FILE = 'monster-hero/data/rhythm-mode.js';
const base = fs.readFileSync(path.join(ROOT, FILE), 'utf8');

const fails = [];
// 1か所だけ置き換える(見つからなければ検査の作りが古い)
const edit = (src, re, fn) => { const m = src.match(re); if (!m) { fails.push(`置き換える所が見つかりません: ${re}`); return src; } return src.slice(0, m.index) + fn(m[0]) + src.slice(m.index + m[0].length); };

const CASES = [
  // [名前, 期待(true=回す), 書き換え]
  ['譜面のレーン値だけ(ノーツの位置)', false, s => edit(s, /\n {2}t\(\d+,(\d+),6,0\)/, m => m.replace(/,(\d+),6,0\)/, (x, l) => `,${(+l + 1) % 10},6,0)`))],
  ['譜面の Lv. だけ(RHYTHM_CHART_LEVELS)', false, s => edit(s, /\n {2}coconatsu:Object\.freeze\(\{EASY:(\d+)/, m => m.replace(/EASY:(\d+)/, (x, n) => `EASY:${+n + 1}`))],
  ['曲を足す(譜面の宣言を足す・曲の表に1行)', false, s => edit(s, /\nconst coconatsuCharts=/, m => `\nconst zzScopeTestNotes=((t,h,f,s)=>[\n  t(1000,1,6,0),t(1500,2,6,0),\n])(mhTap,mhHoldV2,mhFlick,mhSlideV2);\nconst zzScopeTestCharts=Object.freeze({EASY:mhChart(1,zzScopeTestNotes,60000,6)});${m}`)],
  ['コメントだけ', false, s => edit(s, /\nconst rhythmLanePolygon=/, m => `\n// 試しのコメント${m}`)],
  ['描き方の関数の中身', true, s => edit(s, /\nconst rhythmLanePolygon=lane=>rhythmSpanPolygon\(lane,lane\+1\);/, () => '\nconst rhythmLanePolygon=lane=>rhythmSpanPolygon(lane,lane+2);')],
  ['描き方の設定値(数)', true, s => edit(s, /\nconst RHYTHM_PROJECTION_EDGE_STEPS=16;/, () => '\nconst RHYTHM_PROJECTION_EDGE_STEPS=32;')],
  ['描き方の設定値(表)', true, s => edit(s, /\nconst RHYTHM_ROAD_WIDTH=\{[^}]*?\d/, m => m.replace(/\d$/, d => String((+d + 1) % 10)))],
  ['関数を足す', true, s => edit(s, /\nconst rhythmLanePolygon=/, m => `\nconst rhythmScopeTestFn=(a)=>a+1;${m}`)],
  ['最上位で呼ぶ文を足す', true, s => s + '\ninstallRhythmGestureVisuals();\n'],
];
const files = CASES.map(([name, , fn], i) => ({ file: `case${i}/${FILE}`, base, head: fn(base) }));
const res = classify(files);
CASES.forEach(([name, want], i) => {
  const r = res.get(files[i].file);
  if (!r) { fails.push(`${name}: 答えがない`); return; }
  if (files[i].head === base) return;                                      // 置き換えに失敗(上で数えた)
  if (r.program !== want) fails.push(`${name}: ${want ? '回るはず' : '回らないはず'}なのに ${r.program ? '回る' : '回らない'}(${r.why})`);
});
// 解析できない版・新しいファイルは回す側
const broken = classify([{ file: 'x.js', base: 'const a=1;', head: 'const a=(;' }, { file: 'y.js', base: null, head: 'const a=1;' }]);
if (!broken.get('x.js').program) fails.push('解析できない版で回らない(回す側に倒すはず)');
if (!broken.get('y.js').program) fails.push('新しいファイルで回らない(回す側に倒すはず)');
// JSX の部品の中身は回す・助手の台詞の表(33-rhythm-assistant-session-lines.jsx の形)だけの変更は回さない
const jsxBase = "const LINES = Object.freeze({ mua: { 'listen:a': [['happy', 'やっほ']] } });\nconst Comp = ({ x }) => <div>{LINES.mua ? x : null}</div>;\n";
const jsx = classify([
  { file: 'b.jsx', base: jsxBase, head: jsxBase.replace('<div>', '<div className="p-1">') },
]);
if (!jsx.get('b.jsx').program) fails.push('JSX の部品の中身が変わったのに回らない');
const lines = classify([{ file: 'c.jsx', base: jsxBase.replace(/LINES/g, 'RHYTHM_ASSIST_SESSION_SOLO_LINES'), head: jsxBase.replace(/LINES/g, 'RHYTHM_ASSIST_SESSION_SOLO_LINES').replace("'やっほ'", "'やっほ〜'") }]);
if (lines.get('c.jsx').program) fails.push('助手の台詞の表だけの変更で回る');

if (fails.length) { console.error(`✗ 演奏の重さの比べの対象の見分け: ${fails.length} 件\n  ${fails.join('\n  ')}`); process.exit(1); }
console.log(`✓ 演奏の重さの比べの対象の見分け: ${CASES.length + 4} 通りとも期待どおり(譜面・Lv.・曲の追加・台詞は回さない/関数・設定値・最上位の呼び出しは回す)`);
