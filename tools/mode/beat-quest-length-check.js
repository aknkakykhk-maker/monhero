#!/usr/bin/env node
// ビートクエストのクエスト1回の長さと手ごたえが、12/14 案A の式にする前と同じ幅にあるかを確かめる(検査の一覧に載せるための入口)。
//   node tools/mode/beat-quest-length-check.js
// 中身は tools/mode/beat-quest-run-length.js --check(番の合計 ±15%・成績80% HARD の見込み 1.5〜3.3分・残りの体力 ±10点・成績100% は勝つ)
// 基準(run-length.js の BEFORE)は 2026-12-16 に測り直した(窓口の判断)。r1215-012 でわざが「初めの2つ + 武器から」になり、
//   前の基準(自身のわざを全部使える・武器なし)の前提が無くなったため。推奨の武器を持たせて測る。幅と見ることは変えていない。
//   前の値は run-length.js の BEFORE の上に書き残した(今週のボス 20.8/23.6/31.1・残り81 など)・PLAN.md §13
'use strict';
const path = require('path'), { spawnSync } = require('child_process');
const r = spawnSync(process.execPath, [path.join(__dirname, 'beat-quest-run-length.js'), '--check'], { encoding: 'utf8' });
const out = `${r.stdout || ''}${r.stderr || ''}`.trim().split('\n');
console.log(out.filter((l) => /^(NG|OK)/.test(l)).join('\n') || out.slice(-5).join('\n'));
process.exit(r.status === 0 ? 0 : 1);
