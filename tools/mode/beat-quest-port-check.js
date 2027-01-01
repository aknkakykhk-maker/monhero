#!/usr/bin/env node
// 港町ミナトーン。演奏の成績だけを固定し、本体の戦闘を通す。端末の記録・通信は使わない。
// node tools/mode/beat-quest-port-check.js
'use strict';
const assert = require('node:assert/strict');
const { Q } = require('./beat-quest-measure');

const partyOf = (sps = ['Mocchi', 'Tiger', 'Suezo']) => ({
  members: sps.map((sp) => ({ sp, exp: 2000 })), bank: {}, techs: {},
});
const equipOf = (party, forms = ['dagger', 'bell', 'stick', 'axe']) => {
  const items = [], armWield = {};
  for (const m of party.members) {
    armWield[Q.beatQuestMemberKey(m)] = forms.map((form) => {
      const uid = 'p' + items.length;
      items.push({ uid, form, tier: 1, rarity: 'N', plus: 0, dup: 0 });
      return uid;
    });
  }
  return { gear: { items: [] }, loadout: {}, arms: Q.beatQuestNormalizeArms({ items }), armWield, armSlots: 4 };
};
const start = (no, { party = partyOf(), forms, boss = Q.beatQuestStoryBossOf(no), ch = 2, gear = true, lap = false, seed = 1 } = {}) => {
  const st = Q.beatQuestTurnStart({ party, boss, tier: 2, equip: gear ? equipOf(party, forms) : null, progression: true, ch, lap, seed });
  st.run = { story: no, step: 2, seed, ch, firstClear: true, foes: [boss, boss, boss] };
  return st;
};
const last = (b) => b.log.at(-1);
const act = (b, index = -1, rate = 0.8) => {
  const q = Q.beatQuestTurnNow(b); assert(q && !b.over);
  const id = q.who === 'foe' ? null : index < 0 ? Q.BEAT_QUEST_REST_ID : b.members[q.i].techs[index];
  const next = Q.beatQuestTurnApply(b, { rate, critForce: 0 }, id);
  assert.notEqual(next, b);
  return next;
};
// 同じ条件のまま複数周期を見たい試合だけ、双方のライフを多くしておく。
const long = (st) => {
  st.foe.hp = st.foe.hpMax = 50000;
  st.members.forEach((m) => { m.hpMax = m.hp = 50000; });
  return st;
};
const beforeFoe = (st) => {
  for (let n = 0; n < 20 && Q.beatQuestTurnNow(st)?.who === 'ally'; n++) st = act(st);
  assert.equal(Q.beatQuestTurnNow(st)?.who, 'foe');
  return st;
};
const foe = (b) => act(beforeFoe(b));

// 物語と周回で同じ技。敵は章の1～3、精鋭とミミックも2まで。元の種族の技表には書き込まない。
const stages = [
  ['霧つぶて', '浮きはじき', '長ぐつ返し', '水のゆりかご'],
  ['階段流し', '翔べ泡沫の刃よ', '祈れ潮路の環よ', '海よ時を巻きもどせ'],
  ['枕はこび', '綱さらい', '布団なだれ', '帆柱倒し'],
  ['背表紙打ち', '根のはさみ', 'しおり抜き', '花びらの嵐'],
  ['貝の拍子木', '傘の石突き', '網渡り', '投網の輪舞'],
  ['忍び足', '寝ぼけ投げ', '綱のうなり', '寝返り大波'],
  ['影踏み', '爪弾き', '水晶のアルペジオ', '三弦の和音'],
  ['魚群返し', '三つ又突き', '逆風の門', '沖つ波'],
  ['針走り', '黒弓の一閃', '仮面のカノン', '影縫い'],
  ['泡の檻', 'ひれ返し', '深海のうた', '天まで潮吹き'],
];
for (const [i, names] of stages.entries()) {
  const no = 11 + i, boss = Q.beatQuestStoryBossOf(no), party = partyOf();
  const initial = start(no);
  assert.equal(initial.foe.hpMax, Math.round(boss.hp * Q.beatQuestArmFoeUp(no)[0]), '物語の表にあるライフ(武器の能力の分だけ増やした数)を港で上書きしない');
  assert.equal(initial.foe.port.taken, undefined);
  assert.equal(start(no, { lap: true }).foe.port.taken, undefined);
  let b = long(initial);
  assert.equal(b.foe.port.no, no);
  assert(Q.beatQuestPortNotice(b)?.text);
  for (let n = 0; n < 6; n++) {
    b = beforeFoe(b);
    const t = Q.beatQuestFoeTechNow(b);
    {
      assert.equal(t.rank, 1 + b.foe.port.next);
      assert.equal(t.chartId || t.id, b.foe.techs[t.rank - 1]);
      assert.equal(t.target, no === 12 || (t.rank === 2 && no !== 13) || (t.rank === 3 && [14, 15, 17, 18, 20].includes(no)) ? 'all' : 'one');
      assert.deepEqual(Q.beatQuestFoeTechNow(JSON.parse(JSON.stringify(b))), t);
    }
    assert.equal(t.name, names[t.rank]);
    assert.equal(t.best, t.rank === 3);
    if (no === 12) assert.equal(t.target, 'all', '灯台では毎回全員を防ぐ');
    if (no === 13) assert.equal(t.target, 'one', '宿では毎回1体を狙う');
    if (no === 16 && t.rank === 1) assert(t.power > 30, '寝起きの一投が重い');
    if (no === 17 && t.rank === 2) assert(t.power > 40 && t.target === 'all', '弦の2手目は強い全体技');
    if (no === 20 && t.rank === 3) assert(t.power === 29 + 2 * (b.foe.port.breath - 2) && t.portMul === 1, 'ひと休みの前に大技');
    {
      const chart = Q.beatQuestTechChart(t, boss.songId, b.tier, true, { ratio: 1, no, ch: 2 });
      assert(chart?.totalNotes > 0, '防ぐ譜面 ' + t.name);
    }
    const next = act(b);
    assert.equal(last(next).tech, t.name);
    assert.equal(last(next).target, t.target);
    assert.equal(b.foe.port.acts, n);
    b = next;
  }
  const seen = new Set();
  for (let seed = 1; seed <= 200 && seen.size < 3; seed++) {
    const f = Q.beatQuestRunPlan({ party, boss, seed })[1];
    if (seen.has(f.kind)) continue;
    seen.add(f.kind);
    const x = long(start(no, { boss: f }));
    assert.equal(Q.beatQuestFoeTechNow(x).name, names[0]);
    assert(Q.beatQuestTechChart(Q.beatQuestFoeTechNow(x), f.songId, x.tier, true, { ratio: 1, no, ch: 2 })?.totalNotes > 0);
    assert.equal(Q.beatQuestFoeTechNow(foe(x)).name, ({ elite: '追い風蹴り', mimic: 'からくり噛み' })[f.kind] || names[0]);
    assert.equal(Q.beatQuestPortNotice(x), null);
  }
  assert.equal(seen.size, 3);
  const lap = Q.beatQuestLapStart({ party, equip: equipOf(party), boss, no, ch: 2, seed: 42 });
  assert.equal(lap.run.foes.length, 4);
  // 周回の土台は手下のみ物語と共通。手下3戦、山場とも、そこに周回表が1回だけ掛かる。
  const row = Q.BEAT_QUEST_LAP_POWER[no];
  let trip = lap;
  for (let step = 0; step <= 3; step++) {
    if (step) trip = Q.beatQuestRunNext({ ...trip, over: 'win' }, party, equipOf(party));
    assert.equal(trip.run.step, step);
    assert.equal(trip.foe.port.no, no);
    const foe = trip.run.foes[step], base = start(no, { boss: foe, lap: true }).foe;
    if (step < 3) assert.deepEqual(base, start(no, { boss: foe }).foe);
    assert.equal(trip.foe.hp, trip.foe.hpMax);
    assert.equal(trip.foe.hpMax, Math.round(base.hpMax * (step === 3 ? row.bossHp : row.roadHp)));
    for (const k of ['atk', 'pow', 'wise']) assert.equal(trip.foe[k], Math.round(base[k] * (step === 3 ? row.bossAtk : row.roadAtk)));
  }
  const full = start(no), raw = start(no, { lap: true });
  assert.equal(raw.foe.hpMax, Math.round(full.foe.hpMax * .8));
  const atk = no >= 19 ? .5 : .6;
  for (const k of ['atk', 'pow', 'wise']) assert(Math.abs(raw.foe[k] - full.foe[k] * atk) <= 1);
  assert.equal(Q.beatQuestFoeTechNow(trip).name, names[1 + trip.foe.port.next]);
  assert.equal(start(no).foe.hpMax, full.foe.hpMax);

  assert.equal(Q.beatQuestFoeTechNow(lap).name, names[0]);
  const replay = start(no, { boss: lap.run.foes.at(-1) });
  assert.equal(Q.beatQuestFoeTechNow(replay).name, names[1 + replay.foe.port.next]);
}
assert.equal(start(10, { ch: 1 }).foe.port, undefined);
assert.equal(start(21, { ch: 3 }).foe.port.no, 21); // 宝箱の島も同じ土台(beat-quest-island-rules-check.js)
assert.equal(start(31, { ch: 4 }).foe.port, undefined);
assert.equal(start(20, { ch: 0 }).foe.port, undefined);
assert.equal(start(20, { gear: false }).foe.port, undefined);
assert.equal(start(20, { boss: Q.BEAT_QUEST_TURN_BOSSES[0] }).foe.port, undefined);
console.log('港の道中12技・山場30技、技順、予告、防ぐ譜面、周回、ほかの戦いとの分離を確認');

// 第11～16話。実際の処理から、境界値と二重発動の有無を確かめる。
{
  const b = start(11);
  assert.equal(Q.beatQuestPortDamage(b, 450, false), 450);
  assert.equal(Q.beatQuestPortDamage(b, 600, false), 540);
  const c = start(13);
  assert.equal(Q.beatQuestPortDamage(c, 1000, false), 700);
  assert.equal(Q.beatQuestPortDamage(c, 1000, true), 1000);
  c.foe.hp = c.foe.hpMax / 2;
  assert.equal(Q.beatQuestPortDamage(c, 1000, false), 850);
}
{
  assert.equal(Q.beatQuestTurnNow(start(11)).who, 'foe');
}
for (const round of [1, 2]) {
  const b = beforeFoe(start(12)); b.round = round;
  b.foe.port.next = 2;
  b.foe.ad = { defDown: { t: 3, v: 0.2 }, atkDown: { t: 1, v: 0.1 } };
  b.queue.push({ who: 'ally', i: 0 });
  const result = act(b);
  assert.equal(result.foe.ad.defDown.t, 2);
  assert.equal(result.foe.ad.atkDown, undefined);
  assert.equal(last(result).port, 'rewind');
  for (const index of [0, 1]) {
    b.foe.port.next = index;
    const regular = act(b);
    assert.deepEqual(JSON.parse(JSON.stringify(regular.foe.ad)), b.foe.ad);
    assert.notEqual(last(regular).port, 'rewind');
  }
}
{
  let b = beforeFoe(foe(long(start(14))));
  b.foe.port.next = 1;
  b.queue.push({ who: 'ally', i: 0 });
  b.members.forEach((m) => { m.ab = { atkUp: { t: 4, v: 0.2 }, defUp: { t: 2, v: 0.1 } }; });
  b = act(b);
  assert(b.members.every((m) => !m.ab.atkUp && m.ab.defUp));
  assert.equal(last(b).port, 'bookmark');
  // 回数は同じでも、嵐なら強化を消さない。予告も選ばれた技だけを見る。
  const storm = beforeFoe(foe(long(start(14))));
  storm.foe.port.next = 2;
  storm.members[0].ab = { atkUp: { t: 4, v: 0.2 } };
  assert(Q.beatQuestPortNotice(storm).hot && Q.beatQuestPortNotice(storm).text.includes('花びらの嵐'));
  assert.equal(Q.beatQuestFoeTechNow(storm).power, 34);
  assert(act(storm).members[0].ab.atkUp);
  const none = long(start(14));
  none.foe.port.next = 2;
  assert(Q.beatQuestPortNotice(none).hot, '強化なしでも大技の合図が出る');
}
{
  let b = beforeFoe(start(15)); b.queue = [b.queue[0]];
  b.members.forEach((m) => { m.guts = 30; }); b.members[2].hp = 0;
  b = act(b);
  assert.equal(b.members[0].guts, 30 + Q.beatQuestArmGutsBack(b.members[0]) - 10);
  assert.equal(b.members[2].guts, 30);
}
{
  let b = start(16);
  assert(!b.queue.some((q) => q.who === 'foe'));
  b = beforeFoe(b);
  assert.equal(b.round, 4); assert.equal(b.foe.port.awake, 4); assert.equal(b.foe.adventureTaken, 1);
  assert.equal(Q.beatQuestFoeTechNow(b).portMul, 1.3);
  assert.equal(Q.beatQuestFoeTechNow(beforeFoe(foe(foe(b)))).portMul, 1 + 2 * Q.BEAT_QUEST_PORT_TRAIT[16].rage); // 寝起きの +30% は切れるが、怒りはラウンドごとに残る(r1226-583。割合は特徴の表)
  const x = start(16, { boss: { ...Q.beatQuestStoryBossOf(16), speed: 1 } });
  const m = x.members[x.queue[0].i]; m.pow = m.wise = 3000;
  const woke = act(x, 3);
  assert.equal(woke.foe.port.awake, 1);
  assert.equal(woke.foe.adventureTaken, 1);
  assert.equal(woke.queue.filter((q) => q.who === 'foe').length, 1);
}
console.log('第11～16話の軽減、弱体短縮、強化解除、網、起床を確認');

// 名前ではなく効果で示す。印がある技の番でだけ弦・ひれの判定に進む。
for (const no of [13,17,20]) {
  for (const healer of [false,true]) for (const k of [0,1,2,3]) {
    let b = long(start(no));
    const m = b.members[0], t = Q.beatQuestTechById(m.sp, m.techs[k], m);
    m.fx = { healer };
    const mark = () => Q.beatQuestPortTechMark(b,m,t);
    b.queue = [{ who:'ally',i:0 }, { who:'ally',i:1 }];
    if (no === 20) {
      assert.equal(mark(), undefined);
      b.foe.port.rest = true;
    }
    const before = mark(), attack = k === 0 || k === 3;
    assert.equal(before, attack && no === 17 ? '弦' : attack && no === 20 ? '的' : undefined);
    if (before) assert(Q.beatQuestPortNotice(b).text.includes(before));
    b = act(b,k);
    if (no === 17) assert.equal(b.foe.port.marks[0], !!before);
    if (no === 20) {
      assert.equal(b.foe.port.untied, !!before);
      if (before) assert.equal(mark(), undefined);
    }
    m.hp = 0;
    assert.equal(mark(), undefined);
  }
}
// 第17話。3枠 ×（戦闘不能、攻撃、回復、支援）の全通り。ラウンドをまたいで人数も印も足さない。
for (let mask = 0; mask < 64; mask++) {
  let b = long(start(17));
  const choices = b.members.map((m, i) => (mask >> (2 * i)) & 3);
  b.members.forEach((m, i) => { if (!choices[i]) m.hp = 0; });
  b.queue = b.queue.filter((q) => q.who === 'foe' || choices[q.i]);
  while (!b.over && b.round === 1) b = act(b, choices[b.queue[0].i] - 1);
  if (!mask) assert.equal(b.over, 'lose');
  const open = !!mask && choices.every((x) => x < 2);
  assert.equal(b.foe.port.open, open, '弦 ' + mask);
  assert(!b.foe.port.marks.some(Boolean));
  if (b.over) continue;
  assert.equal(b.foe.adventureTaken, open ? 1.35 : 0.4); // 弦がそろうまでのシールド(r1226-583)
  while (b.round === 2) b = act(b, 0);
  assert(b.foe.port.open, '次のラウンド ' + mask);
  while (b.round === 3) b = act(b);
  assert(!b.foe.port.open);
}
{
  // 支援は数えない。癒しの野花は攻撃のまま回復もする（N24）。
  let b = long(start(17));
  b.queue = [{ who: 'ally', i: 0 }, { who: 'ally', i: 1 }, { who: 'ally', i: 2 }];
  b.members[1].fx = { healer: true };
  b = act(b, 0, 0); assert(b.foe.port.marks[0]);
  b.members[0].hp -= 300;
  b = act(b, 0); assert.equal(last(b).k, 'ally'); assert(last(b).v > 0 && last(b).hl > 0); assert(b.foe.port.marks[1]);
  b = act(b, 2); assert(!b.foe.port.open);
  // 先頭だけが攻撃。番の終わりまでに残りが倒れれば、1体分で解ける。
  b.queue = [{ who: 'ally', i: 0 }, { who: 'foe', i: 0 }];
  b = act(b, 0);
  b.members[1].hp = b.members[2].hp = 1;
  b.foe.port.acts = 1;
  b = act(b);
  assert.equal(b.members.filter((m) => m.hp > 0).length, 1);
  assert(b.foe.port.open);
}
{
  const fire = (sps, list) => {
    const b = long(start(17, { party: partyOf(sps) }));
    b.queue = [{ who: 'ally', i: 0 }, { who: 'ally', i: 1 }, { who: 'ally', i: 2 }];
    b.members.forEach((m) => { m.x = Q.BEAT_QUEST_EX_RULE.max; m.xq = 0.8; });
    const next = Q.beatQuestExFire(b, list);
    assert.notEqual(next, b);
    Q.beatQuestPortEx(next);
    assert.equal(next.queue.length, 3);
    return next;
  };
  const combo = fire(['Mocchi', 'Tiger', 'Suezo'], [0, 1]);
  assert.deepEqual([...Q.beatQuestPortMarks(combo)], [true, true, false]);
  const aid = fire(['Mia', 'Dreamy', 'Tiger'], [0, 1, 2]);
  assert.deepEqual([...Q.beatQuestPortMarks(aid)], [false, false, true]);
  const counter = fire(['Mocchi', 'Ham', 'Tiger'], [0, 1]);
  assert.deepEqual([...Q.beatQuestPortMarks(counter)], [false, false, false]);
  const supportOnly = start(17, { forms: ['bell', 'fan', 'stick', 'flute'] });
  assert(supportOnly.foe.port.missing.every(Boolean));
  assert(Q.beatQuestPortNotice(supportOnly).text.includes('攻撃技なし'));
  supportOnly.foe.hp = 1;
  supportOnly.queue = [{ who: 'ally', i: 0 }];
  const bell = act(supportOnly, 0); assert.equal(bell.foe.hp, 1, '味方だけを助ける鈴にダメージはない');
  assert.equal(act(supportOnly, 2).over, 'win', '弦が未完成でも撃破できる');
}
console.log('第17話の全64通り、ラウンド末の生存者、回復、支援、EXの発動記録を確認');

// 第18～19話。次の属性と予告。使える技が2つ以上のときだけ、1回封印して元の順に戻す。
{
  let b = start(18); assert.equal(b.foe.el, 'water');
  while (b.round === 1) b = act(b);
  assert.equal(b.foe.el, 'wind');
  while (b.round === 2) b = act(b);
  assert.equal(b.foe.el, 'water');
}
{
  const x = beforeFoe(foe(long(start(19))));
  x.members[0].guts = 0; x.members[2].techs = x.members[2].techs.slice(0, 1);
  x.foe.port.next = 2;
  const ids = [...x.members[1].techs];
  const m = x.members[1], usable = ids.map(id => Q.beatQuestTechById(m.sp, id, m)).filter(t => !t.help && Q.beatQuestTechCost(t) <= m.guts);
  const strongest = usable.sort((a,b) => b.power - a.power)[0].id;
  x.queue = [{ who: 'foe', i: 0 }, { who: 'ally', i: 1 }];
  let b = act(x);
  assert.equal(b.foe.port.seal.i, 1); assert.equal(b.foe.port.seal.id, strongest);
  assert.deepEqual([...b.members[1].techs], ids.filter(id => id !== strongest));
  assert.equal(Q.beatQuestTurnApply(b, 1, strongest), b);
  b = act(b);
  assert.equal(b.foe.port.seal, null);
  assert.deepEqual([...b.members[1].techs], ids);
  x.members[1].guts = 12; x.members[1].techs = ids.slice(0, 2);
  assert.equal(act(x).foe.port.seal, null);
}
console.log('第18話の満ち引き、第19話の封印対象、残りの技、元に戻る順を確認');

const untilSpout = (b) => {
  for (let n = 1; n <= 6; n++) {
    const t = Q.beatQuestFoeTechNow(b);
    assert.equal(Q.beatQuestPortNotice(b).hot, t.best);
    b = foe(b);
    assert.equal(!!b.foe.port.rest, t.best);
    if (t.best) {
      assert(n >= 3);
      assert.equal(b.foe.port.breath, 0);
      return b;
    }
    assert.equal(b.foe.port.breath, n);
  }
  assert.fail('6手以内に吹かない');
};
// 第20話。敵が先頭・途中・最後のどこで吹いても、直後から本来の敵の番まで。全員が一度ずつ狙える。
for (const speed of [0, 55, 65, 100]) {
  let b = long(start(20));
  b.foe.speed = speed; b.members.forEach((m, i) => { m.speed = 50 + i * 10; });
  assert.equal(b.foe.adventureTaken, 1);
  b = untilSpout(b);
  assert.equal(last(b).port, 'spout');
  assert.equal(b.foe.port.rest, true);
  const go = (s, hit) => {
    const who = new Set();
    while (s.foe.port.rest && who.size <= 3) {
      assert.equal(s.foe.adventureTaken, 1.5);
      const q = Q.beatQuestTurnNow(s);
      assert.equal(q.who, 'ally'); assert(!who.has(q.i)); who.add(q.i);
      s = act(s, hit ? 0 : -1);
    }
    assert.equal(who.size, 3);
    assert.equal(s.foe.adventureTaken, 1);
    return s;
  };
  b = go(b, false);
  assert(!b.foe.port.untied);
  b = go(untilSpout(b), true);
  assert(b.foe.port.untied);
  b = go(untilSpout(b), true);
  assert.equal(b.log.filter((l) => l.port === 'untie').length, 1);
}
{
  const b = long(start(20)); b.foe.hp = 1;
  b.queue = [{ who: 'ally', i: 0 }];
  const won = act(b, 0);
  assert.equal(won.over, 'win');
  assert.equal(last(won).port, 'finish');
  assert(won.foe.port.untied);
  assert(!b.foe.port.untied);
  const opening = untilSpout(long(start(20)));
  assert(Q.beatQuestPortNotice(opening).text.includes('「的」'));
  const aid = untilSpout(long(start(20, { forms: ['bell', 'fan', 'stick', 'flute'] })));
  assert(Q.beatQuestPortNotice(aid).text.includes('勝利でも解除'));
  aid.foe.hp = 1;
  assert.equal(act(aid, 0).foe.hp, 1, '回復の鈴だけでは救出しない');
  const aided = act(aid, 2);
  assert.equal(aided.over, 'win');
  assert.equal(last(aided).port, 'untie');
  opening.members[1].x = Q.BEAT_QUEST_EX_RULE.max;
  opening.members[1].xq = 0.8;
  const strike = Q.beatQuestExFire(opening, [1]);
  Q.beatQuestPortEx(strike);
  assert.equal(last(strike).port, 'untie', '潮吹き直後のEXでもほどける');
  assert.equal(strike.queue.length, opening.queue.length);
  opening.foe.hp = 1;
  const final = act(opening, 0);
  assert.equal(final.over, 'win');
  assert.equal(last(final).port, 'untie', 'ひと休みの一撃が決着なら、潮を二度吹かない');
  const loss = beforeFoe(long(start(20)));
  loss.foe.port.next = 2; loss.foe.port.breath = 2;
  loss.members.forEach((m) => { m.hp = 1; });
  const lost = act(loss, -1, 0);
  assert.equal(lost.over, 'lose');
  assert(!lost.foe.port.untied && !lost.foe.port.rest);
  assert.equal(Q.beatQuestPortNotice(lost), null);
  // 途中で閉じ、もう一度始めたときも、前の潮吹き・弦の印・封印を引き継がない。
  const abandoned = untilSpout(long(start(20)));
  assert(abandoned.foe.port.rest);
  const retry = start(20);
  assert(!retry.foe.port.rest && !retry.foe.port.untied);
  assert.equal(retry.foe.port.acts, 0);
  assert.equal(Q.beatQuestBossTimed(retry), false);
  // 時間切れのある修行には、物語の仕掛けを持ち込まない。
  const spot = Q.BEAT_QUEST_TRAIN_SPOTS[2].find((s) => s.id === 'c2_breakwater');
  let training = long(start(20, { boss: Q.beatQuestTrainLord(spot, spot.lo) }));
  training.run = { train: spot.id, trainLv: spot.lo, ch: 2, step: 0, seed: 1 };
  assert.equal(training.foe.port, undefined);
  for (let i = 0; !training.over && i < 20; i++) training = act(training);
  assert.equal(training.over, 'time');
}
console.log('第20話のひと休み、速度順4通り、見送り、結び目の一度限りの解除、早期決着・敗北・中断後の再戦・修行の時間切れを確認');
