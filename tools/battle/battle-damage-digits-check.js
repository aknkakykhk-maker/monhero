#!/usr/bin/env node
// 戦いの数字の書き方(r1223-951)の見張り。画面は1億から「億・兆・京」で短く、ログは区切りつきの全部の桁。
//   node tools/battle/battle-damage-digits-check.js
'use strict';
const fs = require('fs'), path = require('path');
const read = (f) => fs.readFileSync(path.resolve(__dirname, '../../monster-hero/src/parts', f), 'utf8');
const ui = read('41-screen-ui.jsx'), app = read('60-app.jsx'), battle = read('71-screen-battle.jsx');
const from = ui.indexOf('let compactCountFmt'), to = ui.indexOf('// 縮めた数。押すと');
const load = (saved, broken = false) => { const store = saved === undefined ? {} : { mh_battle_num_style_v1: saved }, box = { getItem: (k) => { if (broken) throw new Error('x'); return k in store ? store[k] : null; }, setItem: (k, v) => { store[k] = v; } };
  return { store, ...new Function('localStorage', 'React', `${ui.slice(from, to).replace(/^const BattleNum = [\s\S]*?\n};\n/m, '')}\nreturn { compactCount, battleNumText, battleNumEm, battleFullNum, battlePctNum, battleFit, BATTLE_NUM_STYLE };`)(box, {}) }; };
const { compactCount, battleNumText, battleFullNum, battlePctNum } = load();
let ng = 0;
const eq = (name, got, want) => { const ok = got === want; if (!ok) ng++; console.log(`${ok ? 'OK' : 'NG'}: ${name} → ${got}${ok ? '' : `(正しくは ${want})`}`); };
for (const [n, t] of [[0, '0'], [12704322, '12,704,322'], [99999999, '99,999,999'], [1e8, '1億'], [17212345678, '172億'], [999999999999, '9,999億'], [1.15e12, '1.15兆'], [1927886881597, '1.92兆'], [107711058026782, '107兆'], [9999999999999998, '9,999兆'], [1e16, '1京'], [21781218441234560, '2.17京'], [1.5e20, '1.5垓'], [2e21, '20垓'], [4.31e21, '43.1垓'], [1e24, '1秭'], [1e30, '100穣'], [2.5e33, '25溝'], [1e50, '100極'], [1e100, '9,999極以上'], [-1e100, '-9,999極以上'], [-1927886881597, '-1.92兆'], [NaN, '0']]) eq(`画面 ${n}`, compactCount(n), t);
// 点(r1226-089): 1行に名前と並ぶ所。入れば全部の桁、入らない所だけ短く。どんな大きさでも指数の書き方(e+)にしない
{ const at = ui.indexOf('const scoreText = '), battleEm = load().battleNumEm, scoreText = new Function('battleNumEm', 'compactCount', `${ui.slice(at, ui.indexOf('\n', at))}\nreturn scoreText;`)(load().battleNumEm, compactCount);
  eq('点・入る', scoreText(45054226345, 104), '45,054,226,345'); eq('点・入らない', scoreText(4.31e21, 104), '43.1垓'); eq('点・広ければ全部の桁', scoreText(4.31e21, 208), '4,310,000,000,000,000,000,000'); eq('点・無い', scoreText(undefined, 104), '0');
  let e = 0; for (let k = 0; k <= 100; k++) for (const m of [1, 4.31, 9.9999]) if (/e|NaN|undefined/.test(scoreText(m * 10 ** k, 104)) || battleEm(scoreText(m * 10 ** k, 104)) * 10 > 104) e++; eq('点・1e0〜1e100 で、おかしな字・幅に入らない字', e, 0); }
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
// 設定「ダメージの表示」(r1223-998)
for (const [name, v, b, want] of [['無い', undefined, false, 'short'], ['壊れた値', '{"a":', false, 'short'], ['ほかの値', 'FULL', false, 'short'], ['読めない', 'full', true, 'short'], ['細かく', 'full', false, 'full']]) eq(`保存が${name}とき`, load(v, b).BATTLE_NUM_STYLE.value, want);
{ const t = load(); t.BATTLE_NUM_STYLE.set('full'); eq('選ぶと新しいキー1つだけに保存', JSON.stringify(t.store), '{"mh_battle_num_style_v1":"full"}'); }
{ const t = load('full'), f = (n) => (fmt) => fmt(n); eq('細かく・入る', t.battleFit(f(217812183), 200, 11).t, '217,812,183'); eq('細かく・入らない所だけ短く', t.battleFit(f(21781218441234560), 80, 11).t, '2.17京'); eq('細かく・1億未満は大きさも変えない', String(t.battleFit(f(12704322), 20, 11).s), 'undefined'); }
const has = (name, ok) => { if (!ok) ng++; console.log(`${ok ? 'OK' : 'NG'}: ${name}`); };
has('吹き出しは元の字(text)を残し、描く字(shown)を別に持つ', app.includes('{id,text,shown,side,color,slot:popupSlot,fx}'));
has('吹き出しを描く所は、どれも短い字を使う', !battle.includes('{p.text}</div>') && battle.split('{p.shown??p.text}</div>').length > 6);
has('ログは細かい数字にする', app.includes("battleNumText(String(text ?? '').trim(), true, battleNumKeepNames())"));
// battlePctNum は符号を落とすので、マイナスになる所は符号を別に付ける(「適性込合計」が −19% なのに +19% と出た・2026-12-26 ミハリの指摘)
const result = read('68-screen-run-result.jsx'), clear = read('71-tactics-clear.jsx');
const apt = (/適性込合計(\{combinedTotal<0\?'-':'\+'\})\{battlePctNum\(/.exec(result) || [])[1];
has('「適性込合計」はマイナスなら - を付ける', !!apt); if (apt) eq('適性込合計 補正+1%・適性-20%', new Function('combinedTotal', `return ${apt.slice(1, -1)}`)(-19) + battlePctNum(-0.19) + '%', '-19.0%');
has('枠の下の距離補正は符号を別に付ける', battle.includes("{totalBonus>0?'+':''}{totalBonus<0?'-':''}{battlePctNum(totalBonus,") && clear.includes("{dist > 0 ? '+' : dist < 0 ? '−' : ''}"));
has('列の見出しの距離補正は、丸めてから符号を決める(「+0%」にしない)', clear.includes('Number((dists[i] * 100).toFixed(1)) : dists[i] * 100'));
console.log(ng ? `NG ${ng}` : 'すべてOK'); process.exit(ng ? 1 : 0);
