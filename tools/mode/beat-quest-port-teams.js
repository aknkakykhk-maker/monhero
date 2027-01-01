// A と C の固定隊。1戦ごとの経験値や戦利品で、比較条件を変えない。
'use strict';
const assert = require('node:assert/strict');
const { Q, range, seedOf, chapter, key, common, empty } = require('./beat-quest-port-run');
const baseTeam = ['Mocchi', 'Tiger', 'Suezo'];
// 第1章の測定資料 curve-current-186.csv の想定Lv。旧案Lvは使わない。
const levels = [11, 11, 12, 12, 13, 13, 14, 14, 14, 15, 16, 16, 17, 17, 18, 18, 19, 19, 20, 20];
const levelOf = no => chapter(no) === 1 ? no : levels[no - 11];
function receive(s, no, when) {
  const list = Q.beatQuestArmGiftLeft(s.arms, no, when).map(g => [no, g]);
  if (list.length) Object.assign(s, Q.beatQuestArmGiftGive(s, list, Q.beatQuestArmReach(s.story), true));
}
// 186の固定測定は、受け取った物を新しい順に3体へ1本ずつ配る。Bでの自動装備とは分ける。
// 第1章の道中は前話まで、山場と周回はその話まで。港の支給相当は章末の12本をⅡにする。
function rowOfGifts(through) {
  const s = empty(baseTeam);
  s.starter = { pick: baseTeam[0], joined: baseTeam.slice(1) };
  const received = [];
  for (const no of range(1, through)) {
    receive(s, no, 'before');
    s.story = Q.beatQuestStoryWith(s.story, 'cleared', no);
    receive(s, no, 'after');
    for (const [form] of Q.beatQuestArmGiftsOf(no)) received.push(s.arms.items.find(w => w.form === form));
  }
  received.reverse();
  const rows = baseTeam.map((_, i) => received.filter((w, j) => j % baseTeam.length === i));
  return { rows, gifts: s.arms.gifts };
}
const supplies = new Map(range(7, 10).map(no => [no, rowOfGifts(no)]));
assert.equal(new Set(supplies.get(10).rows.flat().map(w => w.uid)).size, 12);
const lineups = new Map();
// 本番の勝敗を見てから隊を選び直さない。山場に有利な属性を優先し、無属性の山場は道中で選ぶ。
// 潮で属性が替わる第18話は、両方を同じ重みで見る。同じ子を二度使わない3組を先に決める。
function counters(no) {
  if (lineups.has(no)) return lineups.get(no);
  const boss = Q.beatQuestStoryBossOf(no);
  const targets = no === 18 ? ['wind', 'water'] : [Q.beatQuestElOf(boss.sp)].filter(Boolean);
  const road = range(0, 63).flatMap(k => Q.beatQuestRunPlan({
    party: { members: [] }, boss, seed: seedOf(k, no, 101),
  }).slice(0, 2).map(f => Q.beatQuestElOf(f.sp))).filter(Boolean);
  const value = (sp, el) => ({ good: 1, bad: -1 })[Q.beatQuestElVs(Q.beatQuestElOf(sp), el)] || 0;
  const scores = Q.beatQuestStarterChoices().map(sp => ({
    sp, weight: 2 * targets.reduce((n, e) => n + value(sp, e), 0) +
      road.reduce((n, e) => n + value(sp, e), 0) / Math.max(road.length, 1),
  })).sort((a, b) => b.weight - a.weight);
  // 第18話は片方に強い属性がもう片方に弱く、合計だけで決めると両方とも入らない。
  // 各組に、潮の切り替わりの前後それぞれで有利になる子を先に割り当てる。
  const teams = [[], [], []];
  for (const el of targets) for (const group of teams) {
    const index = scores.findIndex(({ sp }) => value(sp, el) > 0);
    assert(index >= 0, '有利な属性の子が足りない 第' + no + '話');
    group.push(scores.splice(index, 1)[0].sp);
  }
  for (let j = targets.length; j < 3; j++)
    for (const i of j % 2 ? [2, 1, 0] : [0, 1, 2]) teams[i].push(scores.shift().sp);
  assert.equal(new Set(teams.flat()).size, 9);
  lineups.set(no, teams);
  return teams;
}
function preparedArms(sp, tier, max, i) {
  // 本人が使える通常武器から、攻める技3つと、あれば支援1つ。伝説や専用武器は含めない。
  const options = Q.BEAT_QUEST_ARM_CAN[sp].map(form => {
    const w = { uid: 'n' + i + form, form, tier, rarity: max ? 'R' : 'U',
      plus: max ? Q.beatQuestWeaponPlusMax(tier) : 8, dup: max ? Q.BEAT_QUEST_ARM_GROW.dupMax : 1 };
    const t = Q.beatQuestArmTech(w, sp);
    return { w, support: !Q.beatQuestPortAttack(t), power: t.power };
  }).sort((a, b) => b.power - a.power);
  const first = options.filter(x => !x.support).slice(0, 3);
  const chosen = [...new Set([...first, ...options.filter(x => x.support), ...options])].slice(0, 4);
  return chosen.map(x => x.w);
}
function dress(s, tier, max, rarity = max ? 'R' : 'U', plus = 5) {
  const items = [], members = {};
  for (const [i, m] of s.party.members.entries()) {
    const ids = ['wood_shield', 'drum_stick', 'plain_charm', 'metronome'].map((base, j) => {
      const it = { uid: Q.beatQuestArmorUidOf('c' + i + '-' + j), ...Q.beatQuestArmorDropMeta(base, tier, rarity) };
      it.plus = max ? Q.beatQuestGearPlusMaxOf(it) : plus;
      items.push(it);
      return it.uid;
    });
    members[key(m)] = { armor: ids[0], acc: ids.slice(1) };
  }
  s.gear = Q.beatQuestNormalizeGear({ items });
  assert.equal(s.gear.items.length, 12);
  s.storyEquipRaw = { v: 1, importedFrom: 'bag_loadout_v2', members };
  const read = Q.beatQuestStoryEquipRead(s.storyEquipRaw, common(s));
  assert(read.ok && read.active);
  assert.deepEqual(JSON.parse(JSON.stringify(read.record.members)), members, '防具・アクセの枠が違う');
  for (const it of s.gear.items) assert.equal(it.plus || 0, max ? Q.beatQuestGearPlusMaxOf(it) : plus);
}
function fixed(no, stage = 1, index = 0, mode = 'story', team = null, level = levelOf(no), road = false) {
  const max = stage === 4, good = stage >= 3, ch = chapter(no);
  const lv = level + (max ? 5 : 0);
  const s = empty(team || (stage === 1 ? baseTeam : counters(no)[index]), lv, mode === 'story' ? no - 1 : no);
  const tier = good ? Q.beatQuestRankDropHi(ch) - (max ? 0 : 1) : ch;
  const plus = no <= 10 ? [0, 0, 1, 2, 2, 3, 3, 4, 4, 5][no - 1] : 5;
  const issued = supplies.get(Math.min(10, road ? no - 1 : no));
  const rows = s.party.members.map((m, i) => good ? preparedArms(m.sp, tier, max, i)
    : issued.rows[i].map(w => ({ ...w, tier, plus })));
  // 支給の印は、同じ種類の拾い物と区別して推奨の総合力を出すために必要。
  s.arms = Q.beatQuestNormalizeArms({ items: rows.flat(), gifts: good ? [] : issued.gifts });
  assert.equal(s.arms.items.length, good || no >= 11 ? 12 : no + (road ? 1 : 2));
  for (const w of s.arms.items) {
    assert.equal(w.tier, tier);
    assert.equal(w.plus, max ? Q.beatQuestWeaponPlusMax(w.tier) : good ? 8 : plus);
    assert.equal(w.dup, max ? Q.BEAT_QUEST_ARM_GROW.dupMax : good ? 1 : 0);
  }
  for (const [i, m] of s.party.members.entries()) s.armWield[key(m)] = range(0, 3).map(j => rows[i][j]?.uid || null);
  assert.equal(Q.beatQuestArmWieldFit(s.armWield, s.arms, s.party.members), s.armWield, '装備できない武器');
  if (good) dress(s, tier, max);
  return s;
}
// その話までに拾える防具とアクセを付けた隊。武器は同じ装備ランク(もらった物相当)のまま、防具は拾ったままの強化なし・ふつうのレア度。
function picked(no) {
  const s = fixed(no);
  dress(s, chapter(no), false, 'N', 0);
  return s;
}
module.exports = { picked, baseTeam, levelOf, fixed, counters, receive };
