#!/usr/bin/env node
// 第11・12・14・20話の予告と実戦。node tools/mode/beat-quest-port-boss-check.js
// 同じ隊で山場だけを戦う。技を長く観察するため防御100%、攻撃80%、EXなし。第11・12話は奇数ラウンドにガッツをためる。勝率の測定とは分ける。
'use strict';
const assert = require('node:assert/strict');
const { Q, seedOf, begin, advance, range } = require('./beat-quest-port-run');
const { fixed } = require('./beat-quest-port-teams');

function boss(no, sample) {
  const team = no !== 20 ? fixed(no, 3, 0) : fixed(no, 3, 2, 'story', null, 20);
  let b = begin(team, { no, seed: seedOf(sample, no) });
  for (let step = 0; step < 2; step++) b = advance(team, { ...b, over: 'win', run: { ...b.run, settled: step } });
  return b;
}
function play(no, sample) {
  let b = boss(no, sample);
  const ranks = [], moves = [];
  let breath = 0;
  if (!sample) console.log(no, b.members.map(m => m.sp + ' Lv' + m.lv).join(' / '));
  while (!b.over) {
    assert(b.log.length < 200);
    const t = Q.beatQuestFoeTechNow(b), cue = Q.beatQuestPortNotice(b);
    const q = Q.beatQuestTurnNow(b), guard = q.who === 'foe';
    const id = guard ? null : no <= 12 && b.round % 2 === 1 ? Q.BEAT_QUEST_REST_ID : Q.beatQuestPickTechFor(b.members[q.i], .8);
    // 閉じて開いても予告を読み直すだけ。味方の攻撃で半分を切っても確定した技は変えない。
    const copy = JSON.parse(JSON.stringify(b));
    assert.deepEqual(Q.beatQuestFoeTechNow(copy), t);
    assert.deepEqual(Q.beatQuestPortNotice(copy), cue);
    const next = Q.beatQuestTurnApply(copy, { rate: guard ? 1 : .8, crit: false, marv: .6, just: .18, mJ: 12, nJ: 20, done: true }, id);
    if (guard) {
      const hit = next.log.slice(b.log.length).find(x => x.k === 'foe');
      assert.equal(hit.tech, t.name);
      assert.equal(hit.target, no === 12 || t.rank === 2 || (no !== 11 && t.rank === 3) ? 'all' : 'one');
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
    } else if (!next.over) assert.deepEqual(Q.beatQuestFoeTechNow(next), t);
    b = next;
  }
  console.log('| ' + (sample + 1) + ' | ' + b.run.seed + ' | ' + moves.join(' → ') + ' | ' + (b.over === 'win' ? '勝' : '負') + ' |');
  return ranks.join('');
}
for (const no of [20, 14, 11, 12]) {
  const rows = range(0, 9).map(i => play(no, i));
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
