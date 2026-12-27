// クリア後の試着。第30話の山場だけで、同じレア度・段階の槍を持ち替える。攻略用の試算には入れない。
'use strict';
const assert = require('node:assert/strict');
const Q = require('./engine.cjs');
const { roster, grow, schedules, random } = require('./growth.cjs');
const { tune, perf } = require('./battle.cjs');
const table = require('./table.cjs');
function effects(rate) {
  const k = (1 + Q.BEAT_QUEST_ARM_GROW.rarity.L) * Q.beatQuestArmGrade(rate);
  return {
    follow: Math.round(44 * k),
    stagger: Math.min(Q.BEAT_QUEST_ARM_CAPS.stagger, .6 * k),
    atkUp: Math.min(Q.BEAT_QUEST_ARM_CAPS.atkUp, .25 * k)
  };
}
function rematch(unit, rate, seed, special) {
  const { party, equip } = unit, power = 14, cost = 32;
  const items = equip.arms.items.map(w => w.form !== 'spear' ? w : { ...w, tier: 4, rarity: 'L', plus: 0, dup: 0 });
  const loadout = { ...equip, arms: Q.beatQuestNormalizeArms({ items }) };
  const boss = Q.beatQuestStoryBossOf(30);
  let st = Q.beatQuestTurnStart({ party, equip: loadout, boss, tier: 2, progression: true, ch: 3 });
  st.run = { story: 30, step: 0, ch: 3, foes: [boss], firstClear: false };
  tune(st.foe, 30, 1);
  const wielder = st.members.findIndex(m => Object.values(m.wt).some(t => t.form === 'spear'));
  assert(wielder >= 0);
  const skill = Object.values(st.members[wielder].wt).find(t => t.form === 'spear');
  const bonus = effects(rate);
  let uses = 0, turns = 0;
  while (!st.over) {
    assert(++turns <= 200);
    const { who, i } = Q.beatQuestTurnNow(st);
    if (who === 'foe') {
      st = Q.beatQuestTurnApply(st, perf(rate), null);
      continue;
    }
    const m = st.members[i], phase = uses % 3;
    // 味方の行動順がずれても、同一の隊・ラウンド・隊員なら同じ候補を出す。
    const rnd = random(seed * 7919 + st.round * 1511 + i * 523);
    const id = i === wielder ? skill.id : m.techs[Math.floor(rnd() * 4)];
    const t = m.wt[id];
    const legend = i === wielder && special;
    if (m.guts < (legend ? cost : t.guts)) {
      st = Q.beatQuestTurnApply(st, 0, Q.BEAT_QUEST_REST_ID);
      continue;
    }
    if (i === wielder) uses++;
    if (legend) {
      // 追い打ちは同じ判定で威力に加える。通常の先手効果は併用しない。
      const base = power * (1 + Q.BEAT_QUEST_ARM_GROW.rarity.L + 3 * Q.BEAT_QUEST_ARM_GROW.tier);
      m.wt[id] = { ...t, rank: 4, guts: cost, name: '烈火舞槍', power: Math.round(10 * base) / 10 + (phase === 0 ? bonus.follow : 0) };
      st.armActed = true;
    }
    const round = st.round;
    st = Q.beatQuestTurnApply(st, perf(rate), id);
    if (legend && phase === 1) st.foe.stag = Math.max(st.foe.stag, bonus.stagger);
    if (legend && phase === 2) for (const x of st.members) {
      if (x.hp > 0) Q.beatQuestArmPut(x.ab, 'atkUp', bonus.atkUp, 2 - (st.round - round));
    }
  }
  assert(['win', 'lose'].includes(st.over));
  const hp = st.members.reduce((n, m) => n + m.hp / m.hpMax, 0) / st.members.length;
  const hurt = st.log.filter(x => x.k === 'foe').reduce((n, x) => n + x.v, 0);
  return [st.over === 'win' ? '勝' : '負', turns, uses, +(100 * hp).toFixed(2), hurt];
}
if (require.main === module) {
  const teams = roster();
  const rows = [60, 80, 95].flatMap(pct => teams.map((team, i) => {
    const rate = pct / 100, id = i + 1;
    const unit = grow(team, id, rate, schedules.目安, true)[31];
    return [id, pct, ...rematch(unit, rate, id, false), ...rematch(unit, rate, id, true)];
  }));
  table('spear', '隊 成績% 通常槍勝敗 通常槍番 通常槍使用 通常槍残ライフ% 通常槍被害計 グラビティ・プレッシャー勝敗 グラビティ・プレッシャー番 烈火舞槍使用 烈火舞槍残ライフ% 烈火舞槍被害計', rows);
}
module.exports = { effects, rematch };
