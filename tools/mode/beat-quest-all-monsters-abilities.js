// 案の照合。node tools/mode/beat-quest-all-monsters.js --abilities
// 章の自動選択では出番のない技も、条件を作って1つずつ戦闘の計算で確認する。
'use strict';
const assert = require('node:assert/strict');

module.exports = ({ Q, beforeQ, roster, changes, weapons, abilities, worth, prepare, perf }) => {
  const trial = [], result = {}, missing = [], weaponMissing = [], selfOnly = [];
  const gifts = new Set(Object.values(Q.BEAT_QUEST_ARM_GIFTS).flat().map(([f]) => f));
  const sum = { weapons: 0, changed: 0, same: 0, plain: 0, help: 0, checks: 0, turns: 0 };
  const equalNumber = (a, b) => assert(Math.abs(a - b) < 1e-8, a + ' と ' + b + ' を確認');
  const value = r => Object.fromEntries(Object.entries(r).filter(([k]) =>
    !['power', 'rank', 'guts', 'say'].includes(k)));
  const list = (roles, own = []) => [...new Set(own.concat(roles.flatMap(r => abilities.aid(r))))];
  function test(t, r) {
    // 3人目は倒れている。復活、吸収、全員への回復が別々に効いたかを確かめる。
    const ally = hp => ({ hp, hpMax: 2000, guts: 30, ab: {} });
    const members = [ally(800), ally(600), ally(0)];
    const st = { members, foe: { hp: 1000, ad: {} }, hate: [50, 0, 0] };
    assert.equal(t.power, r.power);
    assert.equal(Q.beatQuestTechCost(t), Math.round(r.power * 0.9 + worth(r)));
    assert.equal(!!t.help, !!r.help);
    assert.equal(t.say, abilities.describe(r));
    const fields = Object.keys(value(r)).filter(k => k !== 'help' && k !== 'turns').sort();
    assert.deepEqual(Array.from(Q.beatQuestArmRows(st, members[0], t), x => x.id).sort(), fields);
    assert.equal(!fields.length, r.say === '効果なし');
    const hit = Q.beatQuestArmHit(st, 0, t);
    equalNumber(hit.own, r.first || 0);
    equalNumber(hit.crit, r.crit || 0);
    equalNumber(hit.pierce, r.pierce || 0);
    const weak = { v: 0.1, t: 1 };
    const later = Q.beatQuestArmHit({ ...st, armActed: true, foe: { ad: { defDown: weak, atkDown: weak } } }, 0, t);
    equalNumber(later.own, (r.perWeak || 0) * 2 + (r.vsDefDown || 0));
    Q.beatQuestArmApply(st, 0, t, 0.8, t.help ? 0 : 400);
    const heal = Math.round(2000 * (r.heal || 0));
    assert.equal(members[0].hp, 800 + heal + Math.round(400 * (r.drain || 0)));
    assert.equal(members[1].hp, 600 + heal);
    assert.equal(members[2].hp, Math.round(2000 * (r.revive || 0)));
    assert.equal(st.hate[0], 50 - (r.calm || 0));
    equalNumber(st.foe.stag || 0, r.stagger || 0);
    equalNumber(st.aw || 0, r.wall || 0);
    const effects = ids => Object.fromEntries(ids.filter(k => r[k]).map(k => [k, { v: r[k], t: r.turns }]));
    assert.deepEqual(structuredClone(st.foe.ad), effects(['defDown', 'atkDown', 'elWeak']));
    for (const m of members.slice(0, 2)) {
      assert.equal(m.guts, 30 + (r.teamGuts || 0));
      assert.deepEqual(structuredClone(m.ab), effects(['atkUp', 'defUp', 'regen']));
    }
    sum.checks++;
  }

  // 章の自動選択では使わない技も含め、練習用の3体で実際に1手ずつ選ぶ。
  // 回復・復活・吸収が働くように、味方のライフを減らしてから攻撃する。
  function testTurn(sp, form, t, r) {
    let st = prepare([sp, 'Tiger', 'Suezo'], 5);
    let now = Q.beatQuestTurnNow(st);
    for (let i = 0; i < 6 && (now.who === 'foe' || now.i !== 0); i++) {
      st = now.who === 'foe' ? Q.beatQuestTurnApply(st, perf, null)
        : Q.beatQuestTurnApply(st, 0, Q.BEAT_QUEST_REST_ID);
      now = Q.beatQuestTurnNow(st);
    }
    assert(now.who !== 'foe' && now.i === 0);
    for (const m of st.members) {
      m.guts = 50;
      m.hp = Math.floor(m.hpMax / 3);
    }
    if (r.revive) st.members[2].hp = 0;
    const first = st.members[0], name = weapons.name(sp, form, 1);
    first.wt[t.id] = { ...t, name };
    first.techs.push(t.id);
    const after = Q.beatQuestTurnApply(st, perf, t.id);
    const action = after.log.findLast(row => row.id === t.id);
    assert(action && action.tech === name && action.rate === 80, sp + ' ' + name);
    if (r.help) assert(action.help && action.v === 0);
    else assert(action.v > 0);
    if (r.drain) assert(after.members[0].hp > first.hp);
    if (r.heal) assert(after.members[1].hp > st.members[1].hp);
    if (r.revive) assert(action.rise === 2 && after.members[2].hp > 0);
    sum.turns++;
  }

  for (const [sp, m] of Object.entries(roster)) {
    const own = m.techs.flatMap(t => {
      const of = api => api.beatQuestTechById(sp, t.id, { ab: {} });
      const current = of(Q), old = of(beforeQ);
      assert.deepEqual({ ...current.own }, { ...old.own });
      assert.equal(Q.beatQuestSupportOf(current), beforeQ.beatQuestSupportOf(old));
      return abilities.aid(current.own, Q.beatQuestSupportOf(current));
    });
    const tech = (api, form, tier) => api.beatQuestArmTech({ uid: 'sample', form, tier, rarity: 'N', plus: 0, dup: 0 }, sp);
    if (m.trial) {
      assert(!changes[sp]);
      for (const f of Object.keys(Q.BEAT_QUEST_ARM_ROLES)) {
        for (let tier = 1; tier <= 14; tier++) {
          assert.deepEqual(structuredClone(tech(Q, f, tier)), structuredClone(tech(beforeQ, f, tier)));
        }
      }
      trial.push(sp);
      continue;
    }
    const before = [], after = [], normal = [], story = [], seen = new Map();
    for (const form of weapons.forms(sp)) {
      sum.weapons++;
      const source = weapons.equivalent(sp, form);
      const old = beforeQ.beatQuestTechRole(tech(beforeQ, source, 1));
      const t = tech(Q, source, 1), r = Q.beatQuestTechRole(t);
      before.push(old);
      after.push(r);
      if (Q.BEAT_QUEST_ARM_CAN[sp].includes(form)) normal.push(r);
      if (gifts.has(form)) story.push(r);
      assert.equal(t.rank, tech(beforeQ, form, 1).rank);
      assert(!Q.beatQuestSupportOf({ ...t, name: weapons.name(sp, form, 1) }));
      if (changes[sp]?.[form]) {
        assert.deepEqual(r, changes[sp][form]);
        assert.deepEqual(Q.beatQuestTechRole(tech(Q, form, 1)), r);
        assert.notDeepEqual(value(r), value(old), sp + ' ' + form);
        test(t, r);
        testTurn(sp, form, t, r);
        sum.changed++;
        if (r.help) sum.help++;
        if (r.say === '効果なし') sum.plain++;
      } else {
        assert.deepEqual({ ...r }, { ...old });
        sum.same++;
      }
      for (let tier = 1; tier <= 14; tier++) {
        const name = weapons.name(sp, form, tier), fresh = tech(Q, source, tier);
        assert.equal(fresh.rank, old.rank);
        assert.equal(fresh.guts, r.guts);
        equalNumber(fresh.power, Math.round(r.power * (1 + (tier - 1) * 0.04) * 10) / 10);
        const key = name + '/' + tier;
        if (seen.has(key)) assert.deepEqual({ ...r }, seen.get(key));
        seen.set(key, { ...r });
      }
    }
    const all = list(after, own);
    if (!list(after).length) weaponMissing.push(m.name);
    if (!all.length) missing.push(m.name);
    else if (all.every(k => k === '吸収')) selfOnly.push(m.name);
    result[sp] = { before: list(before, own), after: all, normal: list(normal, own),
      story: list(story, own), weapons: list(after) };
  }
  assert.equal(trial.length, 3);
  assert.equal(Object.keys(result).length, 28);
  assert.equal(sum.weapons, 454);
  assert.equal(sum.changed, 188);
  assert.equal(sum.checks, sum.changed);
  assert.equal(sum.turns, sum.changed);
  assert.equal(sum.changed + sum.same, sum.weapons);
  return { sum, missing, weaponMissing, selfOnly, result };
};
