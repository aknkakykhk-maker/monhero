#!/usr/bin/env node
// 武器の旧検査とは別に、公開版の技の役割が港の仕掛けに届くところまで照合する。
'use strict';
const assert = require('node:assert/strict');
const { Q, begin, advance } = require('./beat-quest-port-run');
const { fixed, baseTeam } = require('./beat-quest-port-teams');

function boss(no) {
  const s = fixed(no);
  let b = begin(s, { no, seed: 61230 });
  for (let step = 0; step < 2; step++) b = advance(s, { ...b, over: 'win', run: { ...b.run, settled: step } });
  return b;
}
const counts = { total: 0, attack: 0, support: 0, weak: 0, buff: 0, cover: 0, wall: 0, rank4: 0 };
const scenes = new Map([12, 13, 14, 17, 20].map(no => [no, boss(no)]));
for (const sp of baseTeam) {
  for (const [key, [effect]] of Object.entries(Q.BEAT_QUEST_ARM_TRIAL[sp])) {
    const form = key.slice(0, -1), line = +key.at(-1);
    if (!Q.beatQuestArmCan(sp, form)) continue;
    for (const tier of [2, 3, 4, 5, 6]) for (const rarity of ['N', 'U', 'R', 'L']) {
      const list = Q.beatQuestArmTechs({ uid: 'test', form, line, rarity, tier, plus: 0, dup: 0 }, sp);
      const r = tier < 5 ? 1 : 2;
      assert.deepEqual(Array.from(list, t => t.rank), rarity === 'L' ? [r + 2, r + 1] : [rarity === 'R' ? r + 1 : r]);
      for (const tech of list) {
        counts.total++;
        if (tech.rank === 4) counts.rank4++;
        assert(tech.armRole[effect] > 0 && !tech.legend);
        assert.equal(Q.beatQuestTechRole(tech), tech.armRole);
        const attack = !['teamGuts', 'atkUp', 'defUp', 'wall', 'cover', 'longBuff', 'regen', 'revive', 'heal', 'lastStand'].includes(effect);
        assert.equal(Q.beatQuestPortAttack(tech), attack, sp + ' ' + tech.name);
        counts[attack ? 'attack' : 'support']++;
        for (const no of [17, 20]) {
          const b = scenes.get(no), m = b.members.find(m => m.sp === sp);
          if (no === 20) b.foe.port.rest = true;
          assert.equal(Q.beatQuestPortTechMark(b, m, tech), attack ? (no === 17 ? '弦' : '的') : undefined);
        }
        const no = ['atkDown', 'defDown', 'elWeak'].includes(effect) ? 12
          : ['regen', 'defUp', 'atkUp'].includes(effect) ? 14 : ['cover', 'wall'].includes(effect) ? 13 : 0;
        if (!no) continue;
        const b = structuredClone(scenes.get(no)), i = b.members.findIndex(m => m.sp === sp);
        Q.beatQuestArmApply(b, i, tech, .8);
        if (no === 12) {
          const old = b.foe.ad[effect].t;
          b.foe.port.next = 2;
          Q.beatQuestPortAfterFoe(b, {});
          assert.equal(b.foe.ad[effect]?.t || 0, old - 1);
          counts.weak++;
        } else if (no === 14) {
          assert(b.members.every(m => m.ab[effect]?.t > 0));
          b.foe.port.next = 1;
          Q.beatQuestPortAfterFoe(b, {});
          assert(b.members.every(m => !m.ab[effect]));
          counts.buff++;
        } else if (effect === 'cover') {
          assert(b.members[i].ac.t > 0 && b.members[i].ac.v > 0);
          counts.cover++;
        } else {
          assert(b.aw > 0);
          counts.wall++;
        }
      }
    }
  }
}
for (const value of Object.values(counts)) assert(value > 0);
console.log(counts);
