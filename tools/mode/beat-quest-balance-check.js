#!/usr/bin/env node
// node tools/mode/beat-quest-balance-check.js
// 遠征の山場・支援の経験値・回廊用の抽選を本体の関数で確かめる。保存・通信なし。
'use strict';
const assert = require('node:assert/strict');
const { Q, prepare } = require('./beat-quest-measure');
const { party, equip, forced } = prepare({
  field: ['Mia', 'Melody', 'Mocchi'], lv: 10, tier: 3, plus: 10, rarity: 'U', form: 'baton,flute,bell',
});
assert.equal(forced.length, 0, '種族ごとの対象にある形を使う');

// 山場だけ指定 Lv。道中や Lv を指定していない敵は従来の逆算を使う。
const plan = (boss) => Q.beatQuestRunPlan({ party, boss, seed: 17 });
for (let no = 1; no <= 120; no++) {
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
assert.equal(flower[0].k, 'ally'); assert(flower[0].v > 0); // 癒しの花を付けても攻撃できる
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

// 武器が落ちた場合の段の分布。種族・形・レア度を先頭に固定し、段の乱数だけを1,000等分の中央に置く。
const histogram = (cleared, depth, boss) => {
  const cap = cleared === null ? 0 : Q.beatQuestCorridorTierCap(cleared);
  const chapter = Q.beatQuestCorridorChapter(depth);
  const rolls = boss ? 4 : 5, counts = {};
  for (let i = 0; i < 1000; i++) {
    let n = 0;
    const id = Q.beatQuestWeaponDropRoll({ foe: { kind: boss ? 'boss' : 'minion' }, won: true, chapter, cap },
      () => ++n === rolls ? (i + 0.5) / 1000 : 0);
    assert.equal(n, rolls, '乱数の引き直しなし');
    const { tier } = Q.beatQuestWeaponDropOf(id);
    counts[tier] = (counts[tier] || 0) + 1;
  }
  return counts;
};
for (const boss of [false, true]) {
  const normal = boss ? [300, 400, 260, 30, 10] : [500, 330, 150, 15, 5];
  const capped = boss ? [300, 400, 260, 40] : [500, 330, 150, 20];
  const at = (start, counts) => Object.fromEntries(counts.map((count, i) => [start + i, count]));
  assert.deepEqual(histogram(1, 1, boss), at(1, normal));
  // 章 c の幅は c〜c+2(社長 12/19)。回廊の上限はクリアした章の上限 +2(ⅩⅣまで)
  assert.deepEqual(histogram(2, 11, boss), at(2, normal));
  for (const [cleared, depth, start] of [[1, 11, 2], [1, 21, 2], [2, 21, 3], [2, 31, 3], [3, 31, 4]]) {
    assert.deepEqual(histogram(cleared, depth, boss), at(start, capped), cleared + '章クリア・' + depth + '階');
  }
  assert.deepEqual(histogram(null, 11, boss), at(2, normal), '回廊以外の第2章');
  assert.deepEqual(histogram(null, 31, boss), at(4, normal), '回廊以外の第4章');
  for (const c of [5, 6, 7, 8, 9, 10]) {
    assert.deepEqual(histogram(null, 10 * c - 9, boss), at(c, normal), '第' + c + '章の通常枠とまれな2枠');
  }
  assert.deepEqual(histogram(null, 101, boss), at(11, capped), '第11章のまれな2枠はⅩⅣに集約');
  assert.deepEqual(histogram(null, 111, boss), boss ? { 12: 300, 13: 400, 14: 300 } : { 12: 500, 13: 330, 14: 170 }, '第12章の上限はⅩⅣ');
  assert.deepEqual(histogram(null, 121, boss), histogram(null, 111, boss));
}
console.log('OK 回廊の抽選幅が上限を越えるときだけ下の段へ戻す。形の最終段も反映');
