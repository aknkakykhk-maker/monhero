#!/usr/bin/env node
// 戦いの数字の書き方(r1223-951)の見張り。画面は1億から「億・兆・京」で短く、ログは区切りつきの全部の桁。
//   node tools/battle/battle-damage-digits-check.js
'use strict';
const fs = require('fs'), path = require('path');
const read = (f) => fs.readFileSync(path.resolve(__dirname, '../../monster-hero/src/parts', f), 'utf8');
const ui = read('41-screen-ui.jsx'), app = read('60-app.jsx'), battle = read('71-screen-battle.jsx');
const from = ui.indexOf('let compactCountFmt'), to = ui.indexOf('// 縮めた数。押すと');
const { compactCount, battleNumText, battleFullNum, battlePctNum } = new Function(`${ui.slice(from, to)}\nreturn { compactCount, battleNumText, battleFullNum, battlePctNum };`)();
let ng = 0;
const eq = (name, got, want) => { const ok = got === want; if (!ok) ng++; console.log(`${ok ? 'OK' : 'NG'}: ${name} → ${got}${ok ? '' : `(正しくは ${want})`}`); };
for (const [n, t] of [[0, '0'], [12704322, '12,704,322'], [99999999, '99,999,999'], [1e8, '1億'], [17212345678, '172億'], [999999999999, '9,999億'], [1.15e12, '1.15兆'], [1927886881597, '1.92兆'], [107711058026782, '107兆'], [9999999999999998, '9,999兆'], [1e16, '1京'], [21781218441234560, '2.17京'], [1.5e20, '1.5垓'], [2e21, '20垓'], [-1927886881597, '-1.92兆'], [NaN, '0']]) eq(`画面 ${n}`, compactCount(n), t);
eq('会心', battleNumText('1927886881597!!'), '1.92兆!!');
eq('合計', battleNumText('合計 107711058026782'), '合計 107兆');
eq('回復', battleNumText('💚 ライフ +12704322'), '💚 ライフ +12,704,322');
eq('指数で書かれる大きさ', battleNumText(`反射 ${2e21}!!`), '反射 20垓!!');
eq('数でない所は変えない', battleNumText('👻 完全回避！ 残り1回 会心率+1.0% 3/10'), '👻 完全回避！ 残り1回 会心率+1.0% 3/10');
eq('ログ', battleNumText('合計 107711058026782', true), '合計 107,711,058,026,782');
eq('ログ(区切り済み)', battleNumText('敵に 107,711,058,026,782 ダメージ', true), '敵に 107,711,058,026,782 ダメージ');
eq('細かい数', battleFullNum(107711058026782), '107,711,058,026,782');
eq('名前の数字は変えない', battleNumText('かばう！ ハム2026 -123456789', false, ['ハム2026']), 'かばう！ ハム2026 -1.23億');
for (const [r, t] of [[0.5, '50.0'], [-0.123, '12.3'], [50, '5,000'], [19278.86, '192万'], [2178121.844, '2.17億']]) eq(`補正 ${r}`, battlePctNum(r), t);
const has = (name, ok) => { if (!ok) ng++; console.log(`${ok ? 'OK' : 'NG'}: ${name}`); };
has('吹き出しは元の字(text)を残し、描く字(shown)を別に持つ', app.includes('{id,text,shown,side,color,slot:popupSlot,fx}'));
has('吹き出しを描く所は、どれも短い字を使う', !battle.includes('{p.text}</div>') && battle.split('{p.shown??p.text}</div>').length > 6);
has('ログは細かい数字にする', app.includes("battleNumText(String(text ?? '').trim(), true, battleNumKeepNames())"));
console.log(ng ? `NG ${ng}` : 'すべてOK'); process.exit(ng ? 1 : 0);
