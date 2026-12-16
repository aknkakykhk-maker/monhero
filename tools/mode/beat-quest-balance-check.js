#!/usr/bin/env node
// node tools/mode/beat-quest-balance-check.js
// 遠征の山場・支援の経験値を本体の関数で確かめる。保存・通信なし。
'use strict';
const assert = require('node:assert/strict');
const { Q, prepare } = require('./beat-quest-measure');
const { party, equip, forced } = prepare({
  field: ['Mia', 'Melody', 'Mocchi'], lv: 10, tier: 3, plus: 10, rarity: 'U', form: 'baton,flute,bell',
});
assert.equal(forced.length, 0, '種族ごとの対象にある形を使う');

// 山場だけ指定 Lv。道中や Lv を指定していない敵は従来の逆算を使う。
const plan = (boss) => Q.beatQuestRunPlan({ party, boss, seed: 17 });
for (let no = 1; no <= 20; no++) {
  const boss = Q.beatQuestStoryBossOf(no);
  const { lv, ...auto } = boss;
  const foes = plan(boss);
  assert.equal(lv, no);
  assert.deepEqual(foes.slice(0, 2), plan(auto).slice(0, 2));
  assert.equal(Q.beatQuestFoeStats(foes[2], 2).lv, lv, '第' + no + '話の山場');
}
for (const boss of [Q.BEAT_QUEST_TURN_BOSSES[0]]) {
  const foe = plan(boss)[2];
  assert.equal(foe.lv, undefined, 'Lv 未指定の敵は上書きしない');
  assert.deepEqual(Q.beatQuestFoeStats(foe, 2), Q.beatQuestFoeStats(boss, 2));
}
console.log('OK 山場だけ指定 Lv を継承。道中・未指定の敵は不変');

// 攻める番と防ぐ番で同じ支援技を実際に使い、できた記録から経験値を計算。
const boss = Q.beatQuestStoryBossOf(10);
const start = (common = equip.common) => Q.beatQuestTurnStart({ party, boss, tier: 2, equip: { ...equip, common } });
const st = start();
const play = (who, i, rate, id, act = null, state = st) =>
  Q.beatQuestTurnApply({ ...state, queue: [{ who, i }, { who: 'ally', i: 1 }] }, rate, id, act).log;
const xp = (logs, over = 'win') => Q.beatQuestFightExp({ ...st, over, log: logs.flat() }, ['minion', 'minion', 'boss']);
const tech = (i) => Q.beatQuestGuardActs(st).find((a) => a.i === i).t.id;
const attackId = st.members[0].techs.find((id) => !Q.beatQuestSupportOf(Q.beatQuestTechById('Mia', id, st.members[0])));
const hit = (rate) => play('ally', 0, rate, attackId);
const support = (rate, i = 0) => play('ally', i, rate, tech(i));
const guard = play('foe', 0, 1, null, { i: 0, techId: tech(0) });
const rest = play('ally', 0, 1, Q.BEAT_QUEST_REST_ID);
const idle = play('foe', 0, 1, null, { idle: true });
const gear = Q.beatGearNormalize({ items: [{ uid: 'flower', from: 'quest', base: 'heal_flower' }] });
const key = Q.beatQuestMemberKey(party.members[0]);
const loadout = Q.beatGearNormalizeLoadout({ quest: { [key]: { charm: 'flower' } } }, gear);
const flower = play('ally', 0, 0.8, attackId, null, start({ gear, loadout }));
assert.equal(hit(0.8)[0].k, 'ally');
assert.equal(support(0.8)[0].sup, 'cheer');
assert.equal(support(0.8, 1)[0].sup, 'heal');
assert.equal(flower[0].k, 'heal');
assert.equal(guard[0].k, 'heal');
assert.equal(guard[1].pre, 'sup');
assert.equal(rest[0].k, 'rest');
assert.equal(idle[0].k, 'idle');
for (const log of [hit(0.8), support(0.8), support(0.8, 1), flower]) assert.equal(xp([log]), 32);
assert.equal(xp([hit(0.6), support(1)]), 32, '攻撃と支援を各1手として平均する');
assert.equal(xp([hit(1), support(0)]), 24, '成績0の支援も1手に数える');
assert.equal(xp([hit(0.8), guard, rest, idle]), 32, '防ぐ番の支援・ためる・何もしないは除外');
for (const over of ['lose', 'time']) assert.equal(xp([support(1)], over), 0);
console.log('OK 攻める番の支援・回復を経験値に含め、防ぐ番・敗北・時間切れは据え置き');
