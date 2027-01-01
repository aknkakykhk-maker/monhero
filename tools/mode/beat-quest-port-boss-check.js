#!/usr/bin/env node
// 港の10話の予告と実戦。node tools/mode/beat-quest-port-boss-check.js
// 同じ隊で山場だけを戦う。技を長く観察するため防御100%、攻撃80%、EXなし。11・12・17は奇数ラウンド、13・15・16・18・19は4の倍数以外でガッツをためる。勝率の測定とは分ける。
'use strict';
const assert = require('node:assert/strict');
const { Q, seedOf, begin, advance, range } = require('./beat-quest-port-run');
const { fixed } = require('./beat-quest-port-teams');

function boss(no, sample) {
  const team = no <= 12 || no === 14 ? fixed(no, 3, 0) : no === 20 ? fixed(no, 3, 2, 'story', null, 20) : fixed(no, 4, 0, 'story', null, 15);
  let b = begin(team, { no, seed: seedOf(sample, no) });
  for (let step = 0; step < 2; step++) b = advance(team, { ...b, over: 'win', run: { ...b.run, settled: step } });
  return b;
}
function play(no, sample, extended = false) {
  let b = boss(no, sample);
  // 並びの種類を見るための長時間観察。早く負けると並びが短くなるので、味方のライフだけを4倍にする。
  if (extended) for (const m of b.members) m.hp = m.hpMax *= 4;
  const ranks = [], moves = [];
  let breath = 0;
  if (!sample) console.log(no, b.members.map(m => m.sp + ' Lv' + m.lv).join(' / '));
  while (!b.over) {
    assert(b.log.length < 200);
    const t = Q.beatQuestFoeTechNow(b), cue = Q.beatQuestPortNotice(b);
    const q = Q.beatQuestTurnNow(b), guard = q.who === 'foe';
    const charge = [13,15,16,18,19].includes(no) ? b.round % 4 !== 0 : no !== 14 && no !== 20 && b.round % 2 === 1;
    const id = guard ? null : charge ? Q.BEAT_QUEST_REST_ID : Q.beatQuestPickTechFor(b.members[q.i], .8);
    // 閉じて開いても予告を読み直すだけ。味方の攻撃で半分を切っても確定した技は変えない。
    const copy = JSON.parse(JSON.stringify(b));
    assert.deepEqual(Q.beatQuestFoeTechNow(copy), t);
    assert.deepEqual(Q.beatQuestPortNotice(copy), cue);
    const next = Q.beatQuestTurnApply(copy, { rate: guard ? 1 : .8, crit: false, marv: .6, just: .18, mJ: 12, nJ: 20, done: true }, id);
    if (guard) {
      const hit = next.log.slice(b.log.length).find(x => x.k === 'foe');
      assert.equal(hit.tech, t.name);
      assert.equal(hit.target, no === 12 || (t.rank === 2 && no !== 13) || (t.rank === 3 && [14, 15, 17, 18, 20].includes(no)) ? 'all' : 'one');
      assert.equal(t.chartId || t.id, b.foe.techs[t.rank - 1]);
      assert(!b.foe.port.rest);
      assert.equal(hit.port === 'bookmark', no === 14 && t.rank === 2);
      assert.equal(hit.port === 'spout', no === 20 && t.best && next.over !== 'lose');
      assert.equal(hit.port === 'rewind', no === 12 && t.best);
      if (t.best) {
        assert(ranks.length > 0 && ranks.at(-1) !== 3 && cue.hot);
        assert((cue.name + cue.text).includes(no === 20 ? '潮吹き' : t.name));
      } else assert((cue.name + cue.text).includes(t.name));
      if (no === 20) {
        assert.equal(b.foe.port.breath, breath);
        if (t.best) {
          assert(breath >= 2 && breath <= 5);
          assert.equal(t.power, 29 + 2 * (breath - 2));
          assert(cue.name.includes(String(t.power)));
          breath = 0;
        } else assert(++breath <= 5);
      }
      assert(ranks.at(-2) !== t.rank || ranks.at(-1) !== t.rank);
      ranks.push(t.rank);
      moves.push(t.name + (no === 20 && t.best ? '(' + t.power + ')' : ''));
    } else if (!next.over) {
      // 満ち引きと寝起きの残り時間はラウンドで進む。選んだ技と対象は変わらない。
      const expected = Q.beatQuestFoeTechNow(b);
      if (no === 18) expected.portEl = next.round % 2 ? 'water' : 'wind';
      if (no === 16) expected.portMul = next.foe.port.awake && next.round < next.foe.port.awake + 2 ? 1.3 : 1;
      if (next.foe.port.rage) expected.portMul = (no === 16 ? expected.portMul : 1) * (1 + next.foe.port.rage);
      assert.deepEqual(Q.beatQuestFoeTechNow(next), expected);
    }
    b = next;
  }
  console.log('| ' + (sample + 1) + ' | ' + b.run.seed + ' | ' + moves.join(' → ') + ' | ' + (b.over === 'win' ? '勝' : '負') + ' |');
  return ranks.join('');
}
for (const no of [20, 14, 11, 12, 13, 15, 16, 17, 18, 19]) {
  if (no === 17) {
    const normal = range(0, 9).map(i => play(no, i));
    console.log('17 通常の並び', new Set(normal).size);
  }
  const rows = range(0, 9).map(i => play(no, i, true));
  assert.equal(new Set(rows).size, 10);
}

// 同じ32個の種で、次の予告を決める直前の条件を一つずつ変える。
// 同じ通常技の直後でそろえ、3連続禁止・しおり抜きによる解除と混ぜない。
function counts(no, buff, low, breath, afterStorm = false) {
  const tally = [0, 0, 0];
  for (const i of range(0, 31)) {
    const b = boss(no, i), f = b.foe;
    b.queue = [{ who: 'foe', i: 0 }, { who: 'ally', i: 0 }];
    f.port.next = 0;
    if (afterStorm) f.port.last = 2;
    if (no === 11) {
      b.members.forEach(m => { m.hp = m.hpMax; });
      if (breath) b.members[0].hp = Math.floor(b.members[0].hpMax * .49);
    }
    if (no === 12) {
      if (breath >= 1) f.ad.defDown = { t: 4, v: .2 };
      if (breath >= 2) f.xd = { atkDown: { t: 4, v: .1 } };
    }
    if (buff) b.members[0].ab.atkUp = { t: 4, v: 0.2 };
    if (low) f.hp = Math.floor(f.hpMax * .49);
    if (no === 20) {
      f.port.breath = breath - 1;
      // 息を変えても通算の行動数を固定し、同じくじで比較する。
      f.port.acts = f.acts = 10;
    }
    const after = Q.beatQuestTurnApply(b, 1, null);
    tally[after.foe.port.next]++;
  }
  if (no === 11 || no === 12) console.log(no, no === 11 ? (breath ? '1体49%' : '3体元気') : '弱体' + breath, tally.join('/'));
  else if (afterStorm) console.log(no, '嵐の2手後', tally.join('/'));
  else console.log(no, buff ? '強化あり' : '強化なし', low ? '残り49%' : '満タン', breath ?? '', tally.join('/'));
  return tally;
}
const healthy = counts(11, false, false, 0), weak = counts(11, false, false, 1);
assert(healthy[1] > weak[1] && weak[2] > healthy[2]);
const rewinds = range(0, 2).map(n => counts(12, false, false, n)[2]);
assert(rewinds[0] < rewinds[1] && rewinds[1] < rewinds[2]);
const full = counts(14, false, false), buff = counts(14, true, false), low = counts(14, false, true);
assert(buff[1] > full[1] && buff[2] < full[2] && low[2] > full[2]);
const reduced = counts(14, false, false, null, true);
assert(reduced[2] < full[2]);
const spouts = range(1, 5).map(n => counts(20, false, false, n)[2]);
assert.equal(spouts[0], 0);
assert.equal(spouts.at(-1), 32);
assert(spouts.slice(1).every((x, i) => x > spouts[i]));

// 戦いの区切りから同じ種で再構成した初手と、追加項目を持たない旧状態の次の番。
for (const no of [14, 20, 11, 12]) {
  const start = boss(no, 0), resumed = boss(no, 0);
  assert.deepEqual(resumed.foe.port, start.foe.port);
  const old = start.foe.port;
  delete old.next;
  delete old.breath;
  delete old.last;
  old.acts = start.foe.acts = 2;
  start.queue = [{ who: 'foe', i: 0 }, { who: 'ally', i: 0 }];
  assert.equal(Q.beatQuestFoeTechNow(start).rank, 3);
  const after = Q.beatQuestTurnApply(start, 1, null);
  assert.equal(after.log.at(-1).tech, {11:'水のゆりかご', 12:'海よ時を巻きもどせ', 14:'花びらの嵐', 20:'天まで潮吹き'}[no]);
  assert([0, 1].includes(after.foe.port.next));
  if (no === 20) assert(after.foe.port.rest && after.foe.port.breath === 0);
}

// 選ぶ瞬間の状態を固定し、直前の被弾やガッツ回復が条件に混ざらないようにする。
function situation(no, label, setup = () => {}, used = 0) {
  const tally = [0, 0, 0];
  for (const i of range(0, 31)) {
    const b = boss(no, i), f = b.foe;
    b.round = 2;
    f.port.acts = f.acts = 3;
    f.port.last = null;
    b.members.forEach(m => { m.hp = m.hpMax; m.guts = 40; });
    setup(b, f);
    Q.beatQuestPortPlan(b, b.run.seed, used);
    tally[f.port.next]++;
  }
  console.log('case', no, label, tally.join('/'));
  return tally;
}
const late = (b, f) => { f.hp = Math.floor(f.hpMax * .49); };
const high = b => b.members.forEach(m => { m.guts = 100; });
const mast = situation(13, '通常');
assert(situation(13, 'かばう', b => { b.members[0].ac = {t: 3, v: .4}; })[2] > mast[2]);
assert(situation(13, '敵49%', late)[2] > mast[2]);
const net = situation(15, '全員40');
assert(situation(15, '全員100', high)[2] > net[2]);
assert(situation(15, '1体10', b => { b.members[0].guts = 10; })[0] > net[0]);
// 同じ種に対する境界を直接検査し、少数の実戦の偏りで抽選率を判定しない。
const first16 = [0, 0, 0], weak16 = [0, 0, 0], afterThrow = [0, 0, 0];
for (const i of range(0, 31)) {
  const b = boss(16, i), f = b.foe;
  first16[f.port.next]++;
  assert.equal(f.port.next, boss(16, i).foe.port.next);
  b.members[0].hp = 1;
  Q.beatQuestPortPlan(b, b.run.seed);
  weak16[f.port.next]++;
  b.round = f.port.awake = 2;
  f.port.acts = f.acts = 1;
  for (const repeat of [false, true]) {
    f.port.last = repeat ? 0 : null;
    Q.beatQuestPortPlan(b, b.run.seed, 0);
    const roll = Q.beatQuestRng(b.run.seed ^ 0x9e3779b1 ^ Math.imul(2, 0x6d2b79f5) ^ 16)();
    assert.equal(f.port.next === 2, roll >= .35);
    if (repeat) assert.notEqual(f.port.next, 0);
    else afterThrow[f.port.next]++;
  }
}
assert(first16[0] && first16[1] && first16[2] === 0);
assert(weak16[0] > first16[0] && weak16[1] && weak16[2] === 0);
assert(afterThrow.every(x => x > 0));
console.log('case 16 初手・1体弱り・投げ直後（弱りあり）', first16, weak16, afterThrow);
const wave = situation(16, '寝ぼけ投げ直後', (b, f) => { f.port.acts = f.acts = 1; f.port.awake = 2; });
assert(wave.every(x => x > 0));
const rope = situation(16, '寝起き後・うなり直後', (b, f) => { b.round = 5; f.port.awake = 1; }, 1);
assert(rope[1] > rope[0] && rope[1] > rope[2]);
assert(wave[2] > rope[2]);
// 戦闘は増やさず、同じ状態でくじだけを引く。実際に初手が投げだった種も別に集計。
{
  const b = boss(16, 0), p = b.foe.port;
  const all = [0, 0, 0], natural = [0, 0, 0];
  b.members.forEach(m => { m.hp = m.hpMax; });
  for (const i of range(0, 1023)) {
    const seed = seedOf(i, 16);
    p.acts = b.foe.acts = 0;
    p.awake = 0;
    Q.beatQuestPortPlan(b, seed);
    const first = p.next;
    assert(first === 0 || first === 1);
    p.acts = b.foe.acts = 1;
    p.awake = b.round = 2;
    Q.beatQuestPortPlan(b, seed, 0);
    all[p.next]++;
    if (first === 0) natural[p.next]++;
  }
  for (const counts of [all, natural]) {
    const n = counts.reduce((a, b) => a + b);
    assert(counts[2] >= .60 * n && counts[2] <= .70 * n);
  }
  console.log('case 16 投げ後の抽選・うち初手も投げ', all, natural);
}
const shield = situation(17, '守りあり'), open = situation(17, '守り低下', (b, f) => { f.port.open = true; });
assert(open[2] > shield[2] && open[1] < shield[1]);
const flood = situation(18, '次が満ち潮'), ebb = situation(18, '次が引き潮', b => { b.round = 1; });
assert(flood[2] > ebb[2] && flood[1] < ebb[1]);
assert(situation(18, '満ち潮・1体弱り', b => { b.members[0].hp = 1; })[0] > flood[0]);
assert.equal(situation(19, 'ガッツ0', b => b.members.forEach(m => { m.guts = 0; }))[2], 0);
const thread = situation(19, '全員100', high), bow = situation(19, '全員100・敵49%', (b, f) => { high(b); late(b, f); });
assert(thread[2] > bow[2] && thread[0] < bow[0] && thread[1] < bow[1]);

// 技を選ぶ頻度と、その技が実際に狙う子を別々に検査する。
for (const no of [13, 15, 18]) {
  for (const target of range(0, 2)) {
    const b = boss(no, 0);
    b.foe.port.next = no === 13 ? 2 : 0;
    for (const m of b.members) { m.hp = m.hpMax; m.guts = 80; }
    const m = b.members[target];
    if (no === 13) m.ac = { t: 3, v: .4 };
    if (no === 15) m.guts = 25;
    if (no === 18) m.hp = Math.floor(m.hpMax / 2);
    assert.equal(Q.beatQuestFoeAim(b), target);
  }
}
{
  const b = boss(19, 0);
  high(b);
  b.foe.port.next = 2;
  const aim = Q.beatQuestFoeAim(b);
  const before = b.members[aim].techs.slice();
  Q.beatQuestPortAfterFoe(b, { aim, vs: [0, 0, 0] });
  assert.equal(b.foe.port.seal, null);
  assert.deepEqual(b.members[aim].techs, before);
}
