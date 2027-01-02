// 体験版で、1日に落ちる物・かけら・同じ装備の本数を、本体のくじで数える。 node docs/progress/beat-quest-genkai-2027-01-02/drops.js
'use strict';
const J = require('../beat-quest-tsuyosa-2027-01-02/lib.js').J, E = (c) => J.beatQuestLapRoll.constructor('return (' + c + ')')();
J.beatQuestLapRoll.constructor('globalThis.__mhBeatQuestPortTry=false;globalThis.__mhBeatQuestIslandTry=false;bag={gear:{items:[]},loadout:{quest:{}}}')();
const rnd = J.beatQuestRng(20270102), DAYS = 500;
const TEAM = ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 2150 })), usable = J.beatQuestArmUsable(TEAM), forms = E('Object.values(BEAT_QUEST_FARM_SETS).flat().filter(beatQuestTrialFormOk)');
const SH = E('BEAT_QUEST_ARM_SHARDS'), GS = E('BEAT_QUEST_FORGE').salvage, mul = J.beatQuestLapMul;
const PLAY = { '5周': [5, 5], '30周': [5, 30], '100周': [5, 100] }, OUT = {};
console.log('体験版か', J.beatQuestTrialForm(), '種類', forms.length, '隊が使える', usable.length);
const day = ([tr, laps], spot, no) => {
  const arms = [], gear = []; let shard = 0; const mats = {};
  const addM = (m) => { for (const [k, v] of Object.entries(m)) mats[k] = (mats[k] || 0) + v; };
  for (let i = 0; i < tr; i++) {
    const r = J.beatQuestFarmRoll({ kind: 'train', spot, no: 10, chapter: 1, owned: forms, usable }, rnd); arms.push(...r.arms); shard += r.shard;
    addM(E('beatQuestMatsRoll')(spot, 10, 3, 2, rnd));
    const seed = 1 + Math.floor(rnd() * 2 ** 31);
    gear.push(...J.beatQuestTrainDropGroups({ over: 'win', tier: 2, foe: { kind: 'boss' }, members: [], armed: true, run: { seed, ch: 1, train: spot, trainLv: 10, trainFocus: '', step: 0, foes: [{ kind: 'boss' }] } }).map((g) => g.armorOffers));
  }
  let n = 0; for (let l = 0; l < laps; l++) for (const kind of ['minion', 'minion', 'minion', 'boss']) { const r = J.beatQuestLapRoll({ kind, no, chapter: 1, owned: forms, usable, mul: mul(++n) }, rnd); arms.push(...r.arms); shard += r.shard; addM(r.mats); }
  return { arms, gear, shard, mats };
};
const R = ['N', 'U', 'R', 'L'];
for (const [name, p] of Object.entries(PLAY)) {
  for (const [spot, no] of [['c1_cave', 9], ['c1_cave', 10]]) {
    let sh = 0, melt = 0, gm = 0, na = 0; const cnt = {}, M = {}, g = {}; let picks = 0;
    for (let d = 0; d < DAYS; d++) { const x = day(p, spot, no); sh += x.shard; na += x.arms.length; for (const a of x.arms) { melt += SH[a.rarity]; const k = a.form + a.tier + a.rarity; cnt[k] = (cnt[k] || 0) + 1; }
      for (const [k, v] of Object.entries(x.mats)) M[k] = (M[k] || 0) + v;
      for (const offers of x.gear) { picks++; gm += Math.max(...offers.map((o) => GS[o.rarity])); const seen = new Set(); for (const o of offers) { const b = o.base.replace(/^(kiki_ribbon)_.*/, '$1'), k = b + ' ' + (o.armorTier || o.tier) + o.rarity; g[k] = (g[k] || 0) + 1; } } }
    console.log(`\n■ ${name} 修行=${spot} 周回=第${no}話: かけら 拾う${(sh / DAYS).toFixed(0)} + 武器${(na / DAYS).toFixed(1)}本を分解${(melt / DAYS).toFixed(0)} + 防具・アクセ${(picks / DAYS).toFixed(0)}品を分解${(gm / DAYS).toFixed(0)} = ${((sh + melt + gm) / DAYS).toFixed(0)}/日`);
    const cave0 = E('beatQuestFarmForms')('c1_cave', 10), B = [...new Set(Object.keys(g).map((k) => k.split(' ')[0]))], up = (f) => Object.fromEntries([1, 2, 3, 4].map((t) => [t, R.map((r) => f(t, R.slice(R.indexOf(r))))]));
    OUT[name + no] = { shard: (sh + melt + gm) / DAYS, M: Object.fromEntries(Object.entries(M).map(([k, v]) => [k, v / DAYS])), arm: up((t, l) => cave0.reduce((q, f) => q + l.reduce((z, x) => z + (cnt[f + t + x] || 0), 0), 0) / cave0.length / DAYS), gear: up((t, l) => B.reduce((q, b) => q + l.reduce((z, x) => z + (g[b + ' ' + t + x] || 0), 0), 0) / B.length / DAYS) };
    console.log('  素材/日', Object.fromEntries(Object.entries(M).map(([k, v]) => [k, +(v / DAYS).toFixed(1)])));
    const cave = E("beatQuestFarmForms")('c1_cave', 10), avg = (t, r) => cave.reduce((s, f) => s + R.slice(R.indexOf(r)).reduce((q, x) => q + (cnt[f + t + x] || 0), 0), 0) / cave.length / DAYS;
    console.log('  同じ種類の武器(狙った場の1種・レア度は同じか上)が1日に出る本数。行=装備ランク 列=ふつう/レア/エピック/伝説', cave.join(','));
    for (const t of [1, 2, 3, 4]) console.log('   ' + t, R.map((r) => avg(t, r).toFixed(3)).join('  '));
    { const bases = [...new Set(Object.keys(g).map((k) => k.split(' ')[0]))]; console.log('  防具・アクセ 候補に出る品の種類', bases.length, '1品あたり/日(候補に出た数)'); for (const t of [1, 2, 3, 4]) console.log('   ' + t, R.map((r) => (bases.reduce((s, b) => s + R.slice(R.indexOf(r)).reduce((q, x) => q + (g[b + ' ' + t + x] || 0), 0), 0) / bases.length / DAYS).toFixed(3)).join('  ')); }
  }
}
require('fs').writeFileSync(__dirname + '/drops.json', JSON.stringify(OUT));
