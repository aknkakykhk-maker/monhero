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
  if (x.state.trainXp['train:pow'] !== [0, 1, 2, 4, 6][i]) bad('トレーニングLvの経験がもとの札(ちから)に入っていない(特色「朝の積み重ね」は3回目から +1 で 1・2・4・6)');
  s = x.state;
}
// 特色「朝の積み重ね」
{
  let o = off; for (let i = 1; i <= 2; i++) o = SUC.act({ ...o, acted: false }, { kind: 'train', stat: 'pow' }).state;
  if (o.trainXp['train:pow'] !== 2) bad('印の無い育成で、トレーニングLvの経験が1ずつでない');
  if (SUC.atsuT(off) !== null || SUC.atsuT(on) !== SUC.AX3.atsu || SUC.atsuT(mua) !== null) bad('特色の効く育成が「印のある あつ」だけになっていない');
  const g = (st, k) => Object.values(SUC.preview(st, { kind: 'train', stat: k }).gain).reduce((t, v) => t + v, 0); // その札の伸びの合計(1つずつだと丸めで同じに見える)
  // 弟子入りの「ひとりの練習 −15%」が重ならないよう、アシモンのいない札は −15% を戻して比べる
  const pv = SUC.peek(on); const solo = (k) => (pv.cards[`train:${k}`].members.length === 0 ? (1 - SUC.DISCIPLE.solo) : 1);
  const gO = (k) => g(on, k); const gF = (k) => g(off, k) * solo(k);
  const near = (a, b) => Math.abs(a - b) <= Math.max(1, b * 0.03);
  if (!(gO('wise') > gF('wise') && gO('tough') > gF('tough'))) bad('かしこさ・丈夫さのトレーニングが伸びやすくなっていない');
  if (!(gO('pow') < gF('pow') && gO('eva') < gF('eva'))) bad('ちから・回避のトレーニングが伸びにくくなっていない');
  // r1205-013 から印のある あつは組み合わせ(いっしょに上がる能力)が切と違うので、主の能力の伸びだけを比べる
  const gm = (st, k) => SUC.preview(st, { kind: 'train', stat: k }).gain[k] || 0;
  if (!(near(gm(on, 'life'), gm(off, 'life') * solo('life')) && near(gm(on, 'hit'), gm(off, 'hit') * solo('hit')))) bad('ライフ・命中のトレーニングの伸びが変わってしまう');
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
// 弟子入り(r1205-018 追記1): はじめに1人・一緒にトレーニングで Lv +1・最大で相棒(友情タッグ)・ひとりの練習は −15%・印の無い育成には無い
{
  if (!on.ds || !Number.isInteger(on.ds.i) || on.ds.lv !== 0) bad('印のある育成のはじめに弟子(ds)が無い');
  if ('ds' in off || 'ds' in mua || SUC.dscOf(off) !== null || SUC.dscOf(mua) !== null) bad('印の無い育成・みゅあに弟子が付いてしまう');
  if (mk({ atsuArrange3: true, disciple: 4 }).ds.i !== 4) bad('選んだ弟子にならない');
  if (mk({ atsuArrange3: true, disciple: 9 }).ds.i !== on.ds.i) bad('おかしな番号のとき、おすすめの弟子にならない');
  const v = SUC.peek(on); const di = on.ds.i;
  const withK = Object.keys(v.cards).find(k => v.cards[k].members.includes(di));
  const noK = Object.keys(v.cards).find(k => !v.cards[k].members.includes(di) && v.cards[k].members.length > 0);
  if (withK) {
    const st = withK.split(':')[1];
    const x = SUC.act({ ...on, acted: false }, { kind: 'train', stat: st });
    if (x.state.ds.lv !== 1 || !x.out.dsc || x.out.dsc.lv !== 1) bad('弟子と一緒にトレーニングしても Lv が上がらない');
    // 一番弟子は Lv6 で一人前(必ずタッグ)・節目のイベント → おまかせで二番弟子を迎える(r1205-043)
    const lv5 = { ...JSON.parse(JSON.stringify(on)), ds: { i: di, lv: 5 } };
    const y = SUC.act({ ...lv5, acted: false }, { kind: 'train', stat: st });
    if (y.state.ds.lv !== 6 || !y.out.dsc.max) bad('Lv6 で一人前にならない');
    if (!y.state.dsEv || y.state.dsEv.mile !== 6 || !y.out.dsEv) bad('一人前の節目でイベントが起きない');
    if (!SUC.dscChoices(y.state).includes('trust')) bad('節目のイベントに「任せてみる」が無い');
    const yt = SUC.dscChoose(y.state, 'trust'); if (!yt.out.ok || yt.state.ds.tk !== 1 || !yt.state.ds2 || yt.state.ds2.i === di || yt.state.dsEv) bad('任せてみるで技の段が上がらない・二番弟子が来ない');
    const ye = SUC.endTurn(y.state).state; if (ye.dsEv || !ye.ds2 || ye.ds.tk !== 1) bad('選ばずにターンを終えたとき おまかせにならない');
    const z = SUC.act({ ...yt.state, acted: false, turn: lv5.turn }, { kind: 'train', stat: st });
    if (z.state.ds.lv !== 6) bad('Lv6 より上がってしまう');
    const c6 = SUC.cardMult({ ...lv5, ds: { i: di, lv: 6 } }, v.cards[withK]); const c0 = SUC.cardMult(on, v.cards[withK]);
    if (!(c6.add > c0.add) || !c6.tags.includes(di)) bad('一人前の札で上がる量が増えない・友情タッグにならない');
    // 二番弟子: Lv が上がる・必ずタッグは無い・厳しく鍛えるで Lv +1 と体力 −5
    const t2 = { ...JSON.parse(JSON.stringify(yt.state)), acted: false, turn: lv5.turn };
    const k2 = Object.keys(v.cards).find(k => v.cards[k].members.includes(t2.ds2.i));
    if (k2) { const w = SUC.act(t2, { kind: 'train', stat: k2.split(':')[1] }); if (w.state.ds2.lv !== 1 || !w.out.dsc2) bad('二番弟子と一緒にトレーニングしても Lv が上がらない'); }
    const c2 = SUC.cardMult({ ...t2, ds2: { i: t2.ds2.i, lv: 10, tk: 0 }, bond: t2.bond.map(() => 0) }, { ...v.cards[withK], members: [t2.ds2.i] });
    if (c2.tags.includes(t2.ds2.i)) bad('二番弟子が親密度に関係なくタッグになってしまう');
    const ev = { ...JSON.parse(JSON.stringify(t2)), dsEv: { who: 2, lv: 2, mile: 0 } }; const hp0 = ev.hp;
    const h = SUC.dscChoose(ev, 'hard'); if (!h.out.ok || h.state.ds2.lv !== t2.ds2.lv + 1 || h.state.hp !== Math.max(0, hp0 - 5)) bad('厳しく鍛えるで Lv +1・体力 −5 にならない');
    if (SUC.dscChoose(ev, 'trust').out.ok) bad('節目でないのに任せてみるが選べる');
    // 技: 弟子の得意で効きが変わる(段 1 で効き、段 0 では効かない)
    const tkey = SUC.dscTech({ ...lv5, ds: { i: di, lv: 3, tk: 1 } }, on.team[di].top[0]); if (tkey !== 1) bad('技の段が数えられない');
  }
  if (noK) { const x = SUC.act({ ...on, acted: false }, { kind: 'train', stat: noK.split(':')[1] }); if (x.state.ds.lv !== 0 || x.out.dsc) bad('弟子がいない札で Lv が上がってしまう'); }
  const emptyK = Object.keys(v.cards).find(k => v.cards[k].members.length === 0);
  if (emptyK && !(SUC.cardMult(on, v.cards[emptyK]).add < SUC.cardMult(off, v.cards[emptyK]).add)) bad('アシモンのいない札(ひとりの練習)が −15% になっていない');
  const r = SUC.restore({ ...JSON.parse(JSON.stringify(on)), ds: { i: 3, lv: 4, tk: 2, m: 3, ev: 5 }, ds2: { i: 1, lv: 7, tk: 1 }, dsEv: { who: 2, lv: 7, mile: 6 } }); if (!r || r.ds.i !== 3 || r.ds.lv !== 4 || r.ds.tk !== 2 || r.ds.ev !== 5 || !r.ds2 || r.ds2.lv !== 7 || !r.dsEv || r.dsEv.mile !== 6) bad('読み直しで弟子・二番弟子・イベントが戻らない');
  const rb = SUC.restore({ ...JSON.parse(JSON.stringify(on)), ds: { i: 3, lv: 2 }, ds2: { i: 3, lv: 'x' }, dsEv: 'x' }); if (!rb || rb.ds2 || rb.dsEv || rb.ds.tk !== 0) bad('壊れた二番弟子・イベントが消えない');
  const r2 = SUC.restore({ ...JSON.parse(JSON.stringify(on)), ds: 'x' }); if (!r2 || r2.ds.lv !== 0 || r2.ds.i !== on.ds.i) bad('壊れた弟子の保存が、おすすめの子・Lv 0 にならない');
  const r3 = SUC.restore({ ...JSON.parse(JSON.stringify(on)), ds: { i: 1, lv: 99 } }); if (!r3 || r3.ds.lv !== 6 || !r3.ds2) bad('弟子の Lv が上限で止まらない・前の形で一人前の育成に二番弟子が来ない');
}
// 読み直し
const saved = JSON.parse(JSON.stringify(s));
const r1 = SUC.restore(saved); if (!r1 || r1.ar3 !== 1 || r1.arrN !== 3) bad('読み直しで ar3/arrN が戻らない');
const r2 = SUC.restore({ ...saved, arrN: 'x' }); if (!r2 || r2.arrN !== 0) bad('壊れた arrN が 0 にならない');
const r3 = SUC.restore({ ...saved, arrN: 99 }); if (!r3 || r3.arrN !== 3) bad('大きすぎる arrN が 3 に収まらない');
const o2 = JSON.parse(JSON.stringify(off)); const r4 = SUC.restore(o2); if (!r4 || 'ar3' in r4 || 'arrN' in r4) bad('印の無い記録の読み直しで項目が増えた');
console.log(ng ? `NG ${ng} 件` : 'OK: あつ流アレンジの決まり(切の育成は今まで通り・3回・形の見張り・約束の1枚・読み直し)');
process.exit(ng ? 1 : 0);
