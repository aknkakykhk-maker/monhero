#!/usr/bin/env node
// node tools/mode/beat-quest-story-fx-boundary-check.js
// 同じ判定を並べ替えても、物語の追加効果の60%と90%を丸め誤差で落とさない。週ボスは元の比較のまま。
'use strict';
const assert = require('node:assert/strict');
const { Q, prepare } = require('./beat-quest-measure.js');

const { party, equip } = prepare({ field: ['Mocchi', 'Suezo', 'Pixie'], lv: 6, tier: 5, rarity: 'U' });
delete equip.wield[Q.beatQuestMemberKey(party.members[1])]; // スエゾーの自前技が武器の技で置き換わらない条件。
// 実在する二刀の鈴を別個体で装備する。レーン1・4は倍率1で、ノーツ順の加算誤差だけが現れる。
const bell = { uid: 'bqg-twin-bell-boundary1', base: 'twin_bell', rarity: 'U', from: 'quest' };
assert.equal(Q.beatGearSlotOf(bell), 'inst');
equip.common.gear = Q.beatGearNormalize({ items: [bell, { ...bell, uid: 'bqg-twin-bell-boundary2' }] });
equip.common.loadout = Q.beatGearNormalizeLoadout({ quest: {
  [Q.beatQuestMemberKey(party.members[0])]: { inst: bell.uid },
  [Q.beatQuestMemberKey(party.members[1])]: { inst: 'bqg-twin-bell-boundary2' },
} }, equip.common.gear);

const cases = [
  { i: 0, name: 'もちもち応援', side: 'ally', fx: 'defUp', turns: 2 },
  { i: 1, name: 'ツバはき', side: 'foe', fx: 'atkDown', turns: 1 },
];
const boundaries = [
  { exact: 0.60, judgments: { MARVELOUS: 16, GREAT: 8, GOOD: 6, MISS: 10 } },
  { exact: 0.90, judgments: { MARVELOUS: 30, GREAT: 8, GOOD: 1, MISS: 1 } },
];
let count = 0, lower = 0, below = 0, above = 0;
const eq = (a, b, s) => { assert.equal(a, b, s); count++; };
const week = { cond: { week: '2026-12-14' }, step: 2 };
const durations = (s, c) => ((c.side === 'foe' ? s.foe : s.members[c.i]).buffs || []).find((b) => b.id === c.fx)?.turns || 0;
for (const episode of [15, 20, 0, -1]) for (const c of cases) for (const { exact, judgments } of boundaries) {
  const story = episode > 0;
  const boss = story ? Q.beatQuestStoryBossOf(episode) : Q.BEAT_QUEST_TURN_BOSSES[0];
  const s = Q.beatQuestTurnStart({ party, boss, tier: 2, equip, progression: story });
  s.run = story ? { story: episode, ch: 2, step: 2 } : episode === 0 ? week : { train: 'practice', ch: 2, step: 0 };
  const m = s.members[c.i];
  const tech = m.techs.map((id) => Q.beatQuestTechById(m.sp, id, m)).find((t) => t && t.name === c.name);
  assert(tech && tech.habit !== 'sure' && Q.beatQuestTechCost(tech) <= m.guts, c.name);
  assert(m.fx.outer, '二刀の鈴が実装備として効いていない');
  s.queue = [{ who: 'ally', i: c.i }, ...s.queue.filter((p) => p.who !== 'ally' || p.i !== c.i)];
  const apply = (p) => durations(Q.beatQuestTurnApply(s, p, tech.id), c);
  const raw = Q.beatQuestPerfOf({ judgments, cleared: true }, tech.habit);
  assert(Math.abs(raw.rate - exact) < 1e-13);
  for (let seed = 0; seed < 200; seed++) {
    const notes = Object.entries(judgments).flatMap(([j, n]) => Array.from({ length: n }, (_, k) => ({ j, lane: k % 2 ? 1 : 4, type: 'TAP' })));
    const rng = Q.beatQuestRng(seed * 821 + 13);
    for (let i = notes.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [notes[i], notes[j]] = [notes[j], notes[i]];
    }
    const perf = Q.beatQuestGearPerf(raw, m.fx, notes, tech.habit);
    assert(Math.abs(perf.rate - exact) < 1e-13, 'レーン1・4は倍率1');
    if (story && perf.rate < exact) lower++;
    const should = story || perf.rate >= exact;
    const want = exact === 0.60 ? (should ? c.turns : 0) : c.turns + (should ? 1 : 0);
    eq(apply(perf), want, `${story ? episode + '話' : episode === 0 ? '今週のボス' : '修行'} ${c.name} ${exact} ${perf.rate} #${seed}`);
  }
  // 40音のうち、MARVELOUS 1音を EXCELLENT にすれば −0.125ポイント、逆に GOOD 1音を GREAT にすれば +0.75ポイント。
  // 直下は表示すると整数60%・90%でも、真の成績は未達（効果を与えない）。装備補正のあるレーンでも同じ。
  for (const [from, to, delta] of [['MARVELOUS', 'EXCELLENT', -0.00125], ['GOOD', 'GREAT', 0.0075]]) {
    const js = { ...judgments, [from]: judgments[from] - 1, [to]: (judgments[to] || 0) + 1 };
    const events = Object.entries(js).flatMap(([j, n]) => Array.from({ length: n }, () => ({ j, lane: 1, type: 'TAP' })));
    const perf = Q.beatQuestGearPerf(Q.beatQuestPerfOf({ judgments: js, cleared: true }, tech.habit), m.fx, events, tech.habit);
    assert(Math.abs(perf.rate - exact - delta) < 1e-13);
    eq(apply(perf), exact === 0.60 ? (delta < 0 ? 0 : c.turns) : c.turns + (delta < 0 ? 0 : 1), '実判定が境目の前後');
    if (delta < 0) below++; else above++;
  }
  for (const [lane, side] of [[0, 1], [2, -1]]) {
    const events = Object.entries(judgments).flatMap(([j, n]) => Array.from({ length: n }, () => ({ j, lane: 1, type: 'TAP' })));
    events[0].lane = lane;
    const perf = Q.beatQuestGearPerf(raw, m.fx, events, tech.habit);
    assert(Math.abs(perf.rate - exact - side * 0.15 / events.length) < 1e-13);
    eq(apply(perf), exact === 0.60 ? (side < 0 ? 0 : c.turns) : c.turns + (side < 0 ? 0 : 1), '実際に装備が点を動かした');
  }
  eq(apply({ rate: exact - Number.EPSILON }), exact === 0.60 ? 0 : c.turns, '判定の内訳の無い値は補わない');
  // 本当に下回る/上回る点はこれまでどおり。表示に丸められる点との互換を検査するため少しだけ離す。
  eq(apply({ ...raw, rate: exact - 0.000001 }), exact === 0.60 ? 0 : c.turns, '実際に下回る');
  eq(apply({ ...raw, rate: exact + 0.000001 }), exact === 0.60 ? c.turns : c.turns + 1, '実際に上回る');
}
assert(lower > 0, '丸め誤差を試せていない');
console.log(`ビートクエスト: 物語の追加効果の境界 ${count} 件・物語で加算誤差が出た ${lower} 件も合格（本当に下/上の実判定 ${below}/${above} 組、週ボス・修行は従来比較）`);
