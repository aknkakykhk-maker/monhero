#!/usr/bin/env node
// 宝箱の島(第21〜30話)のボスの仕掛けを、本体の手番(beatQuestTurnApply)で動かして確かめる。端末の記録・通信なし。
//   見る事: 次の技がくじで替わる(決まった順番でない)/ 決め技の予告の後に必ず味方の番がある / 掛かっている割合が、全部、敵の札に出ている / 10体の仕掛けの始まりと終わり
'use strict';
const assert = require('node:assert/strict');
const { Q, begin, seedOf } = require('./beat-quest-port-run'), { fixed } = require('./beat-quest-port-teams');
const T = Q.BEAT_QUEST_ISLAND_TRAIT, last = (b) => b.log.at(-1), P = (b) => b.foe.port, NOS = Object.keys(T).map(Number);
assert.deepEqual(NOS, Array.from({ length: 10 }, (_, i) => i + 21));
const boss = (no, seed = 1, mode = 'story') => {
  const s = { ...fixed(no, 1, 0, mode), itemSet: null }; let b = begin(s, { no, seed: seedOf(seed, no), mode });
  const foes = b.run.foes, run = { ...b.run, step: foes.length - 1 };
  b = Q.beatQuestTurnStart({ party: s.party, boss: foes.at(-1), tier: 2, equip: Q.measureEquip(s, { gear: { items: [] }, loadout: {} }), progression: true, ch: 3, lap: mode === 'lap', seed: run.seed });
  b.run = run; if (mode === 'story') b = Q.beatQuestStoryFightBegin(b);
  for (const m of b.members) m.hp = m.hpMax = 9e6; // 手順だけを見るので、倒れない隊にする
  b.foe.hp = 9e7; return b;
};
const attacks = (b, i) => b.members[i].techs.map((id) => Q.beatQuestTechById(b.members[i].sp, id, b.members[i])).filter((t) => Q.beatQuestPortAttack(t));
const step = (b, pick) => {
  const now = Q.beatQuestTurnNow(b); for (const m of b.members) m.guts = Math.max(m.guts, 80);
  const id = now.who === 'foe' ? null : pick ? pick(b, now.i) : attacks(b, now.i)[0]?.id ?? Q.BEAT_QUEST_REST_ID;
  return Q.beatQuestTurnApply(b, id === Q.BEAT_QUEST_REST_ID ? 0 : { rate: .8, crit: false, marv: 0, just: 0, nJ: 20, mJ: 0, done: true }, id);
};
const rest = () => Q.BEAT_QUEST_REST_ID, until = (b, ok, pick, n = 200) => { while (n-- > 0) { if (ok(b)) return b; b = step(b, pick); } throw Error('そこまで進まない 第' + b.run.story + '話'); };
const wide = (s) => [...s].reduce((x, c) => x + (/[ -~]/.test(c) ? .55 : 1), 0); // 全角で何字分か
const pc = (v) => `${v > 1 ? '+' : '−'}${Math.round(Math.abs(v - 1) * 100)}%`;

for (const no of NOS) {
  const orders = new Set(), used = new Set();
  for (let seed = 1; seed <= 6; seed++) {
    let b = boss(no, seed), order = ''; assert(P(b).next < 2, '開幕に決め技を予告しない ' + no);
    for (let n = 0; n < 60; n++) {
      const now = Q.beatQuestTurnNow(b), next = P(b).next, a = b; b = step(b);
      const texts = Q.beatQuestPortTraitMarks(b).map((x) => x.t), take = b.foe.adventureTaken, mul = Q.beatQuestIslandMul(b);
      if (take !== 1) assert(texts.includes('被ダメージ ' + pc(take)), `第${no}話 受ける割合 ${take} が札に出ていない`);
      if (mul !== 1) assert(texts.includes('攻撃 ' + pc(mul)), `第${no}話 攻撃の割合 ${mul} が札に出ていない`);
      assert.equal(Q.beatQuestFoeTechNow(b).portMul, mul); assert([T[no].sh, T[no].op].includes(take));
      const cue = Q.beatQuestPortNotice(b); assert(cue.name && cue.who && cue.text); assert(wide(cue.text) <= 9.7 && wide(cue.name) <= 9, `第${no}話 予告が縦320の1行に入らない「${cue.name}」「${cue.text}」`);
      if (now.who === 'foe') {
        order += next; used.add(next); assert(!(next === 2 && P(b).next === 2), '決め技が続く ' + no);
        // 決め技を予告した時は、次の敵の番までに必ず味方の番がある
        if (P(b).next === 2) assert.equal(Q.beatQuestTurnNow(b).who, 'ally', `第${no}話 予告に手を打てない`);
      }
      assert(a.round <= b.round);
    }
    orders.add(order);
  }
  assert(orders.size >= 4, `第${no}話 技の順番が決まっている`); assert.equal(used.size, 3, `第${no}話 使わない技がある`);
  assert.equal(boss(no, 1, 'lap').queue.filter((q) => q.who === 'foe').length, 1, '周回は1回だけ動く');
  assert.equal(boss(no).queue.filter((q) => q.who === 'foe').length, T[no].twice ? 2 : 1);
}
{ let b = boss(21); assert(P(b).sand); b = until(b, (x) => last(x)?.k === 'ally'); assert(!P(b).sand && last(b).port === 'sand'); const n = b.log.length; b = until(b, (x) => x.log.length > n && last(x).k === 'ally'); assert(P(b).sand, '次の1撃で戻る'); }
{ // 閉じている間に最後に見せた技だけ、開いた時にガッツが増える。1回使うか、ふたが閉じたら戻る
  let b = until(boss(22), (x) => P(x).lid && P(x).copy), c = P(b).copy.id, i = b.members.findIndex((m) => m.techs.includes(c)), m = b.members[i];
  assert.equal(Q.beatQuestTechById(m.sp, c, m).guts, Q.beatQuestTechById(m.sp, c, { ...m, cost: null }).guts + T[22].cost);
  assert.equal(Q.beatQuestTechById(m.sp, c, { ...m, guts: Q.beatQuestTechById(m.sp, c, { ...m, cost: null }).guts }).guts, Q.beatQuestTechById(m.sp, c, { ...m, cost: null }).guts, '払える所までしか増えない');
  b = until(b, (x) => !P(x).lid, rest); assert(!P(b).copy && b.members.every((x) => !x.cost)); }
{ let b = until(boss(23), (x) => P(x).futon === 0 && !P(x).land); b.foe.port.next = 2; assert.equal(Q.beatQuestFoeTechNow(b).target, 'one'); b.foe.port.futon = 1; assert.equal(Q.beatQuestFoeTechNow(b).target, 'all'); }
{ let b = until(boss(24), (x) => P(x).land && P(x).steps === 2, rest); const i = Q.beatQuestTurnNow(b).i, m = b.members[i], t = attacks(b, i)[0]; assert.equal(t.guts, Q.beatQuestTechById(m.sp, t.id, { ...m, cost: null }).guts - 2 * T[24].ease); b = step(b, () => t.id); assert.equal(P(b).steps, 0); assert(b.members.every((x) => !x.cost)); }
{ let b = until(boss(25), (x) => last(x)?.port === 'cage', rest); assert(last(b).back.v >= 0 && P(b).cage === 0 && P(b).land); }
{ let b = until(boss(26), (x) => P(x).next === 2); b.foe.port.pow = b.foe.port.wise = true; assert.equal(Q.beatQuestIslandMul(b), T[26].weak); const n = b.log.length; b = until(b, (x) => x.log.length > n && last(x).k === 'foe', rest); assert(!P(b).pow && !P(b).wise); }
{ let b = until(boss(27), (x) => Number.isInteger(P(x).pin)); assert.equal(Q.beatQuestIslandMul(b), T[27].pin); b = until(b, (x) => last(x).k === 'foe', rest); assert.equal(last(b).port, 'tag'); assert(!Number.isInteger(P(b).pin)); }
{ let b = until(boss(28), (x) => P(x).loose, (x, i) => attacks(x, i).find((t) => t.id !== P(x).seen)?.id ?? Q.BEAT_QUEST_REST_ID); assert.equal(Q.beatQuestIslandMul(b), T[28].loose); }
{ let b = boss(29); b.foe.hp = Math.floor(b.foe.hpMax / 2) + 1; b = until(b, (x) => P(x).heavy); assert(P(b).wait && Q.beatQuestIslandMul(b) === 1); let c = until(b, (x) => !P(x).wait, rest); assert(P(c).steady && Q.beatQuestIslandMul(c) === 1); c = until(b, (x) => !P(x).wait); assert.equal(Q.beatQuestIslandMul(c), T[29].rush); }
{ let b = boss(30); assert.equal(b.foe.name, '八音の大波'); assert.equal(P(b).left, 8); b = until(b, (x) => last(x)?.k === 'ally'); assert.equal(P(b).left, 7); b.foe.port.next = 2; assert(Math.abs(Q.beatQuestIslandMul(b) - (1 + T[30].wave * 7 / 8)) < 1e-9); }
console.log('OK 島の10体: 技はくじ・予告の後に味方の番・割合は全部札に出る・仕掛けの始まりと終わり');
