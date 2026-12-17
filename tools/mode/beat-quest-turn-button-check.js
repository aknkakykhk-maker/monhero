#!/usr/bin/env node
// ビートクエストの全画面に横向きボタンがあるかを、部品の書き方から確かめる(社長 12/13「全画面に横向きボタン」・12/15 戦いと演奏中が抜けていた)。
//   ・ビートクエストの部品(39-beat-quest*.jsx・80-screen-rhythm-quest.jsx)の画面の根(data-mh-screen)は、その中に頭の札 ScreenHead か横向きボタン(beatQuestTurnButton)を持つ
//   ・頭の札 ScreenHead の right は beatQuestTurnButton / beatQuestHeadRight / beatQuestGearHeadRight を通す(演奏の奥に敷く飾りの札 onBack={() => {}} は除く)
//   ・演奏中はポーズの窓に置く(30-rhythm-play.jsx の data-rhythm-pause-orientation・ビートクエストのときだけ)
//   node tools/mode/beat-quest-turn-button-check.js
'use strict';
const fs = require('fs'), path = require('path');
const DIR = path.resolve(__dirname, '..', '..', 'monster-hero', 'src', 'parts');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const files = fs.readdirSync(DIR).filter((f) => /^39-beat-quest.*\.jsx$/.test(f) || f === '80-screen-rhythm-quest.jsx');
const TURN = /beatQuestTurnButton\(|beatQuestHeadRight\(|beatQuestGearHeadRight\(/;
// 1つの JSX のタグ(<名前 … />)を、{ } の深さを数えて切り出す
const tagAt = (s, a) => { let d = 0; for (let i = a; i < s.length; i++) { const c = s[i]; if (c === '{') d++; else if (c === '}') d--; else if (d === 0 && s.startsWith('/>', i)) return s.slice(a, i + 2); } return s.slice(a); };
const lineOf = (s, i) => s.slice(0, i).split('\n').length;
let heads = 0, roots = 0;
for (const f of files) {
  const s = fs.readFileSync(path.join(DIR, f), 'utf8');
  for (let a = s.indexOf('<ScreenHead '); a >= 0; a = s.indexOf('<ScreenHead ', a + 1)) {
    const tag = tagAt(s, a); if (/onBack=\{\(\) => \{\}\}/.test(tag)) continue; heads++;
    check(`${f}:${lineOf(s, a)} 頭の札に横向きボタン`, TURN.test(tag), TURN.test(tag) ? '' : tag.slice(0, 90));
  }
  for (let a = s.indexOf('data-mh-screen'); a >= 0; a = s.indexOf('data-mh-screen', a + 1)) {
    roots++; const near = s.slice(a, a + 1800);
    const ok = /<ScreenHead /.test(near) || TURN.test(near);
    check(`${f}:${lineOf(s, a)} 画面に頭の札か横向きボタン`, ok);
  }
}
const play = fs.readFileSync(path.join(DIR, '30-rhythm-play.jsx'), 'utf8');
// ダンジョン・無限回廊の演奏中にも出す(社長 12/17)ので、条件は dungeon(ビートクエストも dungeon を渡す)。ビートクエストだけの条件でもよい
check('演奏中(ポーズの窓)に横向きボタン(ビートクエストのとき)', /dungeon&&(dungeon\.quest&&)?typeof RhythmOrientationButton==='function'&&<div data-rhythm-pause-orientation/.test(play));
check('頭の札と画面の根を見つけた', heads >= 8 && roots >= 8, `頭の札 ${heads}・画面 ${roots}`);
console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
process.exit(failed ? 1 : 0);
