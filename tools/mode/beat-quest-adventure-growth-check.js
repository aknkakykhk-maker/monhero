#!/usr/bin/env node
// 物語・修行に限る成長補正。本体の計算だけを実行する。
'use strict';
const assert = require('node:assert/strict');
const { Q, prepare } = require('./beat-quest-measure');
let checks = 0;
const eq = (a, b) => { assert.deepStrictEqual(a, b); checks++; };
const yes = (ok) => { assert.ok(ok); checks++; };
const runHit = (p0, progression, mode, story = 10) => {
  const boss = mode === 'week' ? Q.BEAT_QUEST_TURN_BOSSES[0] : Q.beatQuestStoryBossOf(story);
  const s = Q.beatQuestTurnStart({ ...p0, boss, tier: 2, progression });
  s.queue = [{ who: 'ally', i: 0 }];
  s.run = mode === 'story' ? { story } : mode === 'train' ? { train: 'gate' } : { cond: { tier: 2 } };
  const m = s.members[0], id = 'sk-0401';
  assert.ok(m.techs.includes(id) && Q.beatQuestTechCost(Q.beatQuestTechById(m.sp, id, m)) <= m.guts, '比較対象のもちきが選べない');
  return Q.beatQuestTurnApply(s, { rate: .8, crit: false }, id).log.find(x => x.k === 'ally').v;
};
const setup = { field: ['Mocchi','Tiger','Suezo'], lv: 4, tier: 3, armor: 'none' };
const plain = prepare(setup), forge = prepare({ ...setup, plus: 4 });
const trained = prepare({ ...setup, lv: 5 }), unarmed = prepare({ ...setup, noWeapon: true });
const alone = prepare({ ...setup, lv: 10, plus: 5 }), withSub = prepare({ ...setup, lv: 10, plus: 5, subs: 1 });
const star1 = prepare({ ...setup, plus: 14 }), star2 = prepare({ ...setup, plus: 14, star: 2 });
const lord = Q.BEAT_QUEST_TRAIN_SPOTS[2].find((spot) => spot.id === 'c2_reef');
const trainingPlan = Q.beatQuestTrainPlan(lord, 100);
const comparisonPlan = Q.beatQuestTrainPlan({ ...lord, lordAtk: undefined }, 100);
const base = runHit(plain, true, 'story'), strong = runHit(forge, true, 'story');
// 鍛冶4回の伸び18%は、ふつうの硬さのボス(第5話)で見る。第10話のボスは硬く(防御478・社長 2026-12-31 r1226-563)、
// もとからの技の小さい一撃を持ち上げる補助が効くぶん差が縮むので、硬い相手でも12%以上は伸びることを別に見る。
yes(runHit(forge, true, 'story', 5) >= runHit(plain, true, 'story', 5) * 1.18);
yes(strong >= base * 1.12);
yes(runHit(trained, true, 'story') > base && runHit(trained, true, 'story') < strong);
yes(runHit(unarmed, true, 'story') < base);
yes(runHit(star2, true, 'story') > runHit(star1, true, 'story'));
yes(runHit(withSub, true, 'story') > runHit(alone, true, 'story'));
eq(trainingPlan.slice(0, 2), comparisonPlan.slice(0, 2));
eq(trainingPlan[2].hp, comparisonPlan[2].hp);
eq(Q.beatQuestFoeStats(trainingPlan[2], 2).lv, Q.beatQuestFoeStats(comparisonPlan[2], 2).lv);
yes(trainingPlan[2].atk < comparisonPlan[2].atk);
eq(runHit(forge, false, 'week'), runHit(forge, true, 'week'));
eq(runHit(forge, true, 'train'), strong);
const max = { plus:99, star:3 }, full = Array(3).fill({ w:max });
yes(Q.beatQuestAdventurePower(13,{plus:10,star:3},full) <= 1.85);
yes(Q.beatQuestAdventurePower(13,max,full,340) <= 4.777);
yes(Q.beatQuestAdventurePower(25,max,full,5000) > Q.beatQuestAdventurePower(25,{plus:14,star:1},[],5000));
yes(Q.beatQuestAdventurePower(4,null,[],320) > Q.beatQuestAdventurePower(4,null,[],240));
const early = prepare({ ...setup, lv:1 });
// r1216-005: Lvだけで2.4倍を超す旧仕様をやめ、経験値による序盤の倍率を他の補正から切り分ける。
// Lvと装備を同じにして、経験値の上限で1.6倍に達し、以降は上がらないこと。
for (const lv of [1, 4, 6, 13, 25]) {
  const power = (exp) => Q.beatQuestAdventurePower(lv, null, [], exp);
  yes(Math.abs(power(340) / power(0) - 1.6) < 1e-10);
  eq(power(340), power(5000));
}
// 同じ技・同じ段のまま、無強化のLv4では旧2.4倍を下回る。鍛冶を上限まで進めれば超す。
const first = runHit(early, true, 'story');
yes(base > first * 1.6 && base < first * 2.4);
yes(runHit(star1, true, 'story') > first * 2.4);
for (const lv of [4, 10, 21, 50, 100, 1000]) yes(Q.beatQuestAdventurePower(lv + 1,null,[],5000) > Q.beatQuestAdventurePower(lv,null,[],5000));
// r1216-005: 設定HPは話が進むと逆戻りしない。第1・2章の最後は前3話より大きく上がる。
//   例外は第11話(第2章の始まり・第10話より下げる)と第16話の2か所だけ(社長の決め 12/17・台帳 r1216-005 追記2)
const storyHp = Array.from({ length: 20 }, (_, i) => Q.beatQuestStoryBossOf(i + 1).hp);
const HP_DIPS = [11, 16];
for (let i = 1; i < storyHp.length; i++) yes(HP_DIPS.includes(i + 1) ? storyHp[i] < storyHp[i - 1] : storyHp[i] > storyHp[i - 1]);
eq(storyHp, [420, 870, 1600, 2600, 3800, 4600, 5300, 6000, 6600, 9000, 7500, 8300, 9300, 10300, 12000, 11300, 12800, 14500, 16400, 20000]);
yes(storyHp[12] > storyHp[9]); // 第13話から第10話の山場より強い
const hpStep = (no) => storyHp[no - 1] - storyHp[no - 2];
for (const end of [10, 20]) yes(hpStep(end) > Math.max(hpStep(end - 1), hpStep(end - 2), hpStep(end - 3)));
console.log('OK 冒険と週ボスを分けた成長補正: ' + checks + '件 (' + base + ' → ' + strong + ')');
