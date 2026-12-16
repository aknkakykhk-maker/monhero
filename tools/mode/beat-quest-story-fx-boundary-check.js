#!/usr/bin/env node
// node tools/mode/beat-quest-story-fx-boundary-check.js
// 同じ判定を並べ替えても、物語の追加効果の60%と90%を丸め誤差で落とさない。週ボスは元の比較のまま。
'use strict';
const assert = require('node:assert/strict');
const { Q, prepare } = require('./beat-quest-measure.js');

const { party, equip } = prepare({ field: ['Mocchi', 'Suezo', 'Pixie'], lv: 6, tier: 5, rarity: 'U' });
delete equip.wield[Q.beatQuestMemberKey(party.members[1])]; // スエゾーの自前技が武器の技で置き換わらない条件。
const flute = { uid: 'bqg-shell_flute-gboundary', base: 'hold_staff', rarity: 'U', from: 'quest' };
assert.equal(Q.beatGearSlotOf(flute), 'inst');
equip.common.gear = Q.beatGearNormalize({ items: [flute, { ...flute, uid: 'bqg-shell_flute-gboundary2' }] });
equip.common.loadout = Q.beatGearNormalizeLoadout({ quest: {
  [Q.beatQuestMemberKey(party.members[0])]: { inst: flute.uid },
  [Q.beatQuestMemberKey(party.members[1])]: { inst: 'bqg-shell_flute-gboundary2' },
} }, equip.common.gear);

const cases = [
  { i: 0, name: 'もちもち応援', side: 'ally', fx: 'defUp', turns: 2 },
  { i: 1, name: 'ツバはき', side: 'foe', fx: 'atkDown', turns: 1 },
];
const boundaries = [
  { exact: 0.60, judgments: { MARVELOUS: 16, GREAT: 8, GOOD: 6, MISS: 10 } },
  { exact: 0.90, judgments: { MARVELOUS: 30, GREAT: 8, GOOD: 1, MISS: 1 } },
];
let count = 0, lower = 0;
const eq = (a, b, s) => { assert.equal(a, b, s); count++; };
const week = { cond: { week: '2026-12-14' }, step: 2 };
const durations = (s, c) => ((c.side === 'foe' ? s.foe : s.members[c.i]).buffs || []).find((b) => b.id === c.fx)?.turns || 0;
for (const episode of [15, 20, 0]) for (const c of cases) for (const { exact, judgments } of boundaries) {
  const story = episode > 0;
  const boss = story ? Q.beatQuestStoryBossOf(episode) : Q.BEAT_QUEST_TURN_BOSSES[0];
  const s = Q.beatQuestTurnStart({ party, boss, tier: 2, equip, progression: story });
  s.run = story ? { story: episode, ch: 2, step: 2 } : week;
  const m = s.members[c.i];
  const tech = m.techs.map((id) => Q.beatQuestTechById(m.sp, id, m)).find((t) => t && t.name === c.name);
  assert(tech && tech.habit !== 'sure' && Q.beatQuestTechCost(tech) <= m.guts, c.name);
  assert(m.fx.holdUp > 0, '長押しの楽器が実装備として効いていない');
  s.queue = [{ who: 'ally', i: c.i }, ...s.queue.filter((p) => p.who !== 'ally' || p.i !== c.i)];
  const apply = (p) => durations(Q.beatQuestTurnApply(s, p, tech.id), c);
  const raw = Q.beatQuestPerfOf({ judgments, cleared: true }, tech.habit);
  assert(Math.abs(raw.rate - exact) < 1e-13);
  for (let seed = 0; seed < 200; seed++) {
    const notes = Object.entries(judgments).flatMap(([j, n]) => Array.from({ length: n }, () => ({ j, lane: 2, type: 'TAP' })));
    const rng = Q.beatQuestRng(seed * 821 + 13);
    for (let i = notes.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [notes[i], notes[j]] = [notes[j], notes[i]];
    }
    const perf = Q.beatQuestGearPerf(raw, m.fx, notes, tech.habit);
    assert(Math.abs(perf.rate - exact) < 1e-13, '長押しがないので譜面の点は変わらない');
    if (story && perf.rate < exact) lower++;
    const should = story || perf.rate >= exact;
    const want = exact === 0.60 ? (should ? c.turns : 0) : c.turns + (should ? 1 : 0);
    eq(apply(perf), want, `${story ? episode + '話' : '週'} ${c.name} ${exact} ${perf.rate} #${seed}`);
  }
  // 本当に下回る/上回る点はこれまでどおり。表示に丸められる点との互換を検査するため少しだけ離す。
  eq(apply({ ...raw, rate: exact - 0.000001 }), exact === 0.60 ? 0 : c.turns, '実際に下回る');
  eq(apply({ ...raw, rate: exact + 0.000001 }), exact === 0.60 ? c.turns : c.turns + 1, '実際に上回る');
}
assert(lower > 0, '丸め誤差を試せていない');
console.log(`ビートクエスト: 物語の追加効果の境界 ${count} 件・物語で加算誤差が出た ${lower} 件も合格（週は従来比較）`);
