#!/usr/bin/env node
// あつ流アレンジ(β3・r1204-008・芯 data/monhero-success.js の ARRANGE / arrPick)の決まりを見張る。
//   - 印(atsuArrange3)を渡さない育成・あつ以外の育成は、項目(ar3・arrN)そのものを持たず、入れ替えを渡しても今までと1点も違わない
//   - 印のある育成: はじめから3回・使うたびに arrN が1つ増える・4回目は効かない・トレーニングLvの経験はもとの札に入る
//   - 形の違う入れ替え(同じ能力2つ・知らない能力・2つだけ)は、ふだんのトレーニングとして扱う
//   - 呼ぶ(call)は、3話で約束(astory.path 'good')を選んだときの、残りの最後の1回だけ
//   - 特色「朝の積み重ね」(AX3.atsu・r1204-045): 印のある育成だけ、同じ種類の2回目から経験 +1・丈夫さ/かしこさ +8%・ちから/回避 −8%。
//     印の無い育成・あつ以外・aidSkill3 を渡したあつ(ax3 を持たない)は今まで通り
//   - 途中の記録の読み直し(restore): arrN を読む・壊れていれば0・印の無い記録には足さない
'use strict';
const path = require('path');
const { SUC } = require(path.join(__dirname, 'load')).load();
const { boxSeed } = require(path.join(__dirname, 'monsuc-play10.js'));

let ng = 0; const bad = (m) => { ng += 1; console.log(`NG: ${m}`); };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const team = boxSeed('box-mid').mons.slice(0, 6).map(m => ({ kind: 'raised', species: m.species, name: m.nick, stats: m.st, techs: m.techs }));
const mk = (o) => SUC.newRun({ id: 'arr-check', species: 'Golem', aid: 'atsu', team, aidBondLv: 1, ...o });
const ARR = ['wise', 'hit', 'pow'];

if (!SUC.ARRANGE || SUC.ARRANGE.max !== 3) bad('ARRANGE.max が 3 でない');
// 切の育成
const off = mk({});
if ('ar3' in off || 'arrN' in off) bad('印の無い育成が ar3/arrN を持っている');
if (SUC.arrLeft(off) !== 0) bad('印の無い育成で残りが 0 でない');
if (!eq(SUC.act(off, { kind: 'train', stat: 'pow' }).state, SUC.act(off, { kind: 'train', stat: 'pow', arr: ARR }).state)) bad('印の無い育成で入れ替えを渡すと結果が変わる');
const mua = SUC.newRun({ id: 'arr-check', species: 'Golem', aid: 'mua', team, aidBondLv: 1, atsuArrange3: true });
if ('ar3' in mua) bad('あつ以外の育成が印を持っている');
// 入の育成
const on = mk({ atsuArrange3: true });
if (on.ar3 !== 1 || on.arrN !== 0 || SUC.arrLeft(on) !== 3) bad('印のある育成のはじめが ar3=1・arrN=0・残り3 でない');
const p0 = SUC.preview(on, { kind: 'train', stat: 'pow' });
const p1 = SUC.preview(on, { kind: 'train', stat: 'pow', arr: ARR });
if (!p1 || !p1.arrange || !eq(Object.keys(p1.gain).sort(), ARR.slice().sort())) bad('見込みで、選んだ3つの能力が上がらない');
if (!(p1.gain.wise >= p1.gain.hit)) bad('1つ目に選んだ能力の伸びが2つ目より小さい');
for (const w of [['wise', 'wise', 'pow'], ['wise', 'hit'], ['wise', 'hit', 'zzz'], 'wise']) {
  const p = SUC.preview(on, { kind: 'train', stat: 'pow', arr: w });
  if (!eq(p.gain, p0.gain) || p.arrange) bad(`形の違う入れ替え ${JSON.stringify(w)} がふだんのトレーニングになっていない`);
}
let s = on;
for (let i = 1; i <= 4; i++) {
  s = { ...s, acted: false };
  const x = SUC.act(s, { kind: 'train', stat: 'pow', arr: ARR });
  if (!x.out.ok) { bad(`${i}回目のトレーニングが通らない`); break; }
  if (i <= 3 && (!x.out.arrange || x.state.arrN !== i)) bad(`${i}回目で入れ替えが効かない・arrN が ${i} でない`);
  if (i === 4 && (x.out.arrange || x.state.arrN !== 3)) bad('4回目の入れ替えが効いてしまう');
  if (x.state.trainXp['train:pow'] !== 2 * i - 1) bad('トレーニングLvの経験がもとの札(ちから)に入っていない(特色「朝の積み重ね」で 1・3・5・7)');
  s = x.state;
}
// 特色「朝の積み重ね」
{
  let o = off; for (let i = 1; i <= 2; i++) o = SUC.act({ ...o, acted: false }, { kind: 'train', stat: 'pow' }).state;
  if (o.trainXp['train:pow'] !== 2) bad('印の無い育成で、トレーニングLvの経験が1ずつでない');
  if (SUC.atsuT(off) !== null || SUC.atsuT(on) !== SUC.AX3.atsu || SUC.atsuT(mua) !== null) bad('特色の効く育成が「印のある あつ」だけになっていない');
  const g = (st, k) => Object.values(SUC.preview(st, { kind: 'train', stat: k }).gain).reduce((t, v) => t + v, 0); // その札の伸びの合計(1つずつだと丸めで同じに見える)
  if (!(g(on, 'wise') > g(off, 'wise') && g(on, 'tough') > g(off, 'tough'))) bad('かしこさ・丈夫さのトレーニングが伸びやすくなっていない');
  if (!(g(on, 'pow') < g(off, 'pow') && g(on, 'eva') < g(off, 'eva'))) bad('ちから・回避のトレーニングが伸びにくくなっていない');
  // r1205-013 から印のある あつは組み合わせ(いっしょに上がる能力)が切と違うので、主の能力の伸びだけを比べる
  const gm = (st, k) => SUC.preview(st, { kind: 'train', stat: k }).gain[k] || 0;
  if (!(gm(on, 'life') === gm(off, 'life') && gm(on, 'hit') === gm(off, 'hit'))) bad('ライフ・命中のトレーニングの伸びが変わってしまう');
  const ax = mk({ aidSkill3: true, atsuArrange3: true });
  if ('ax3' in ax || SUC.ax3Can(ax) !== null) bad('あつの育成が声援・一撃の項目(ax3)を持ってしまう');
}
// 呼ぶ
const team6 = SUC.peek(on).cards['train:pow'];
const out = [0, 1, 2, 3, 4, 5].find(i => !team6.members.includes(i));
const withP = (path, n) => ({ ...JSON.parse(JSON.stringify(on)), arrN: n, astory: { ...on.astory, path, ep: 3 } });
if (out !== undefined) {
  if (SUC.preview(withP('good', 1), { kind: 'train', stat: 'pow', arr: ARR, call: out }).arrange.call !== null) bad('約束で、最後の1回でないのに呼べてしまう');
  if (SUC.preview(withP('good', 2), { kind: 'train', stat: 'pow', arr: ARR, call: out }).arrange.call !== out) bad('約束の最後の1回で呼べない');
  if (SUC.preview(withP('bitter', 2), { kind: 'train', stat: 'pow', arr: ARR, call: out }).arrange.call !== null) bad('約束していないのに呼べてしまう');
  const inCard = team6.members[0];
  if (inCard !== undefined && SUC.preview(withP('good', 2), { kind: 'train', stat: 'pow', arr: ARR, call: inCard }).arrange.call !== null) bad('札にいる子を呼べてしまう');
}
// 読み直し
const saved = JSON.parse(JSON.stringify(s));
const r1 = SUC.restore(saved); if (!r1 || r1.ar3 !== 1 || r1.arrN !== 3) bad('読み直しで ar3/arrN が戻らない');
const r2 = SUC.restore({ ...saved, arrN: 'x' }); if (!r2 || r2.arrN !== 0) bad('壊れた arrN が 0 にならない');
const r3 = SUC.restore({ ...saved, arrN: 99 }); if (!r3 || r3.arrN !== 3) bad('大きすぎる arrN が 3 に収まらない');
const o2 = JSON.parse(JSON.stringify(off)); const r4 = SUC.restore(o2); if (!r4 || 'ar3' in r4 || 'arrN' in r4) bad('印の無い記録の読み直しで項目が増えた');
console.log(ng ? `NG ${ng} 件` : 'OK: あつ流アレンジの決まり(切の育成は今まで通り・3回・形の見張り・約束の1枚・読み直し)');
process.exit(ng ? 1 : 0);
