#!/usr/bin/env node
// 測り方の回帰検査。敵の強さや勝ち方はここで決めない。画面との照合は port-parity-check で別に行う。
'use strict';
const assert = require('node:assert/strict');
const { Q, range, seedOf, begin, hp, fight, unguarded } = require('./beat-quest-port-run');
const { fixed, counters, levelOf } = require('./beat-quest-port-teams');
const { picks, routes, journey } = require('./beat-quest-port-journey');
const { summarize, byRoute } = require('./beat-quest-port-curve');
const { measure, change, outfit, summarize: spreadSummary } = require('./beat-quest-port-spread');
const { same, cases } = require('./beat-quest-port-parity-check');

// 1戦目だけ違っても失敗しなければならない。第4話の組と第2章初戦は照合対象から外さない。
const all = cases();
assert(all.some(r => r.no === 4 && r.size === 2 && r.mode === 'story'));
for (const mode of ['story', 'lap']) {
  assert.deepEqual(all.filter(r => r.mode === mode).map(r => r.no), range(1, 20));
  const s = fixed(11, 1, 0, mode);
  const b = begin(s, { no: 11, mode, seed: seedOf(0, 11) });
  assert.equal(b.run.step, 0);
  assert.throws(() => same(b, s.arms, { foe: { ...b.foe, hp: b.foe.hp + 1 } }, '初戦'), /初戦 敵が画面と違う/);
  assert(unguarded(b).shots >= b.foe.techs.length);
}
assert(Q.powerOn);
for (const no of range(3, 20)) {
  assert(Q.BEAT_QUEST_STORY_POWER[no] && Q.BEAT_QUEST_LAP_POWER[no], '物語か周回の強さの表が無い 第' + no + '話');
}
for (const no of [8, 9, 10]) {
  const road = fixed(no, 1, 0, 'story', null, no, true), boss = fixed(no);
  assert(!Q.beatQuestForceGot(road.arms, no) && Q.beatQuestForceGot(boss.arms, no));
  assert.equal(road.arms.items.length + 1, boss.arms.items.length);
  const first = boss.armWield[Q.beatQuestMemberKey(boss.party.members[0])][0];
  assert.equal(boss.arms.items.find(w => w.uid === first).form, Q.beatQuestArmGiftsOf(no, 'before')[0][0]);
}
for (const spot of Q.BEAT_QUEST_TRAIN_SPOTS[2]) {
  let previous;
  for (const lv of Q.beatQuestTrainLevels({ cleared: range(1, 20) }, spot)) {
    const no = spot.after;
    const s = fixed(no, 1, 0, 'train', null, lv);
    const b = begin(s, { no, seed: seedOf(0, no), mode: 'train', spot, lv });
    const levels = Q.beatQuestTrainLevels(s.story, spot), power = { size: 3, arms: s.arms };
    const now = Q.beatQuestStoryForce(Q.beatQuestForceNeed(lv, 3, Q.beatQuestForceGot(s.arms, lv)), lv, true, 2);
    assert.equal(Q.beatQuestTrainStartLv(levels, { ...power, now }, 2), lv);
    assert.equal(Q.beatQuestTrainStartLv(levels, { ...power, now: now - 1 }, 2), Math.max(spot.lo, lv - 1));
    assert.equal(Q.beatQuestDanStory(b, s.arms).ratio, Q.beatQuestForceSum(b.members) / now);
    const base = Q.beatQuestFoeStats(Q.beatQuestTrainLord(spot, lv), 2), row = Q.BEAT_QUEST_STORY_POWER[Math.min(20, lv)];
    assert(b.foe.techs.length && b.foe.techs.every(id => Q.beatQuestTechById(b.foe.sp, id)?.rank <= 3),
      '港の修行の技ランク ' + spot.id + ' Lv' + lv);
    assert.equal(b.foe.hpMax, row.trainHp + Math.max(0, lv - 20) * 80);
    for (const k of ['atk', 'pow', 'wise']) assert.equal(b.foe[k], Math.round(base[k] * row.trainAtk[spot.foes.at(-1)]));
    if (previous) {
      assert(b.foe.hpMax > previous.hpMax && b.foe.atk > previous.atk);
      assert(b.foe.atk <= previous.atk * 1.08, '修行の攻撃が急に上がっている ' + spot.id + ' Lv' + lv);
    }
    const probe = unguarded(b);
    assert(probe.shots >= b.foe.techs.length && !probe.lethal);
    previous = b.foe;
  }
}

// 小さいライフの子が全体攻撃で2人をかばう。物語では実際の合計、周回・修行では上限を適用。
for (const mode of ['story', 'lap', 'train']) {
  const no = 12, spot = Q.BEAT_QUEST_TRAIN_SPOTS[2][0];
  const b = begin(fixed(no, 1, 0, mode), { no, seed: seedOf(0, no), mode, spot, lv: 12 });
  const m = b.members[0], vs = [0, 0, 0];
  m.hp = m.hpMax = 400; m.sh = 60; m.ac = { t: 1, v: .5 };
  for (const j of [1, 2, 0]) Q.beatQuestArmHurt(b, j, 300, 0, vs);
  assert.equal(m.sh, 0);
  assert.equal(vs[0], mode === 'story' ? 540 : 399);
  assert.equal(m.hp, mode === 'story' ? 0 : 1);
  Q.beatQuestArmHurt(b, 0, 10, 0, []);
  assert.equal(m.hp, 0);
}

// 順番を変えても、同じ種と同じ装備なら同じ戦いになる。別の隊の装備は渡さない。
for (const no of range(11, 20)) {
  const teams = counters(no), seed = seedOf(0, no);
  assert.equal(new Set(teams.flat()).size, 9);
  const targets = no === 18 ? ['water', 'wind'] : [Q.beatQuestElOf(Q.beatQuestStoryBossOf(no).sp)].filter(Boolean);
  const plain = fixed(no);
  assert.equal(plain.gear.items.length, 0);
  const need = Q.beatQuestStoryForce(Q.beatQuestForceNeed(no, 3, Q.beatQuestForceGot(plain.arms, no)), no);
  const current = Q.beatQuestDanStory(begin(plain, { no, seed }), plain.arms);
  assert.equal(Q.beatQuestDanShift(current.ratio), 0, '支給相当の隊で譜面の段がずれる');
  const lap = fixed(no, 1, 0, 'lap');
  const battle = begin(lap, { no, seed, mode: 'lap' });
  assert.equal(Q.beatQuestDanStory(battle, lap.arms).ratio, Q.beatQuestForceSum(battle.members) / need);
  assert.equal(current.ratio, Q.beatQuestDanStory(battle, lap.arms).ratio);
  const boss = Q.beatQuestStoryBossOf(no);
  const row = Q.BEAT_QUEST_STORY_POWER[no];
  // 初手だけでなく一巡後まで。周回に物語の補正を持ち込まない。
  function checkPort(b, lap) {
    const boss = b.foe.kind === 'boss';
    const tech = acts => Q.beatQuestFoeTechNow({ ...b, foe: { ...b.foe, acts, port: { ...b.foe.port, acts } } });
    const first = tech(0), again = tech(b.foe.techs.length);
    if ([11, 12, 14, 20].includes(no)) {
      assert.equal(row.bossTaken, undefined);
      assert.equal(row.bossHits, undefined);
      assert.equal(row.roadHits, undefined);
      if (boss && !lap) assert.equal(b.foe.tough, row.bossDef);
      for (const n of range(0, 9)) {
        const t = tech(n);
        assert.equal(t.portSurge, undefined);
        assert.equal(t.portMul, 1);
        if (boss || n % b.foe.techs.length === 0) assert.deepEqual(t, first);
      }
    } else {
      const hits = boss ? row.bossHits : row.roadHits;
      assert.equal(hits.length, boss ? 4 : 2);
      assert(hits.every(k => k > 0 && k < 1));
      assert.equal(first.portSurge, lap ? 1 : hits[0]);
      assert.equal(first.name, again.name);
      assert.equal(again.portSurge, lap ? 1 : hits.at(-1));
      assert.equal(tech(9).portSurge, lap ? 1 : hits.at(-1));
      if (!lap && (!boss || row.wideStart)) assert.equal(first.target, 'all');
      if (boss) {
        assert.equal(tech(1).portSurge, lap ? 1 : hits[1]);
        assert.equal(tech(2).portSurge, lap ? 1 : hits[2]);
        if (no === 15) {
          const notice = Q.beatQuestPortNotice({ ...b, foe: { ...b.foe, port: { ...b.foe.port, acts: 2 } } });
          assert.equal(notice.name.includes(tech(2).name), !lap);
          assert.equal(notice.hot, !lap);
        }
      }
    }
    const cap = lap ? 470 : Infinity;
    assert.equal(Q.beatQuestStoryHitLimit(b, true), cap);
  }
  const first = fight(plain, { no, seed, rate: .8, ex: false, observe(b) {
    checkPort(b, !!b.run.lap);
    if (b.foe.kind === 'boss') {
      assert.equal(b.foe.hpMax, boss.hp, '物語の山場に周回の短縮を掛けない');
      assert.equal(b.foe.port.taken, row.bossTaken, '物語だけに港の守りを反映');
    }
    const probe = unguarded(b);
    assert(probe.shots >= b.foe.techs.length);
    // 防御を捨てれば満タンから倒れる。成績60％では支給品だけでも各技に耐える。
    assert.equal(unguarded(b, .6).lethal, 0, '物語の一撃が強すぎる 第' + no + '話');
  } });
  for (const [index, team] of teams.entries()) {
    for (const el of targets) assert(team.some(sp => Q.beatQuestElVs(Q.beatQuestElOf(sp), el) === 'good'));
    for (const stage of [2, 3, 4]) {
      const s = fixed(no, stage, index), b = begin(s, { no, seed });
      assert.equal(s.gear.items.length, stage === 2 ? 0 : 12);
      assert.equal(b.members.length, 3);
      assert(b.members.every((m, i) => m.sp === team[i] && m.lv === levelOf(no) + (stage === 4 ? 5 : 0)));
      assert(b.members.every(m => Object.values(m.wt).length === 4 && Object.values(m.wt).every(t => !t.legend && t.rank <= 3)));
      if (stage === 2) assert.deepEqual(s.arms.items, plain.arms.items);
    }
  }
  const lapped = fight(lap, { no, mode: 'lap', seed, rate: .8, ex: false, observe(b) {
    checkPort(b, !!b.run.lap);
    if (b.foe.kind === 'boss') assert.equal(b.foe.port.taken, undefined, '周回に物語の守りを重ねない');
  } });
  assert(first.boss && lapped.boss, '物語と周回の山場の両方に到達して調べる');
  const { moves, count, team, ...measured } = measure(plain, { no, seed, rate: .8, ex: false });
  assert.deepEqual(measured, first);
  assert.equal(team.length, 3);
  assert(moves.length > 0);
  assert(count.road[0] > 0);
  for (const [total, down] of Object.values(count)) assert(down >= 0 && down <= total);
  assert.deepEqual(fight(plain, { no, seed, rate: .8, ex: false }), first);
}

// 倒れた子を分母に残し、勝った分の残量と全戦の残量を混ぜない。
assert.equal(hp({ members: [{ hp: 0, hpMax: 300 }, { hp: 100, hpMax: 100 }] }), 25);
const base = { road: 70, peak: 0, level: 10, lethal: 0, turns: 1, force: 1, need: 1, effects: [] };
const summary = summarize([{ ...base, win: true, hp: 80 }, { ...base, win: false, hp: 0 }]);
assert.equal(summary.winHp, 80);
assert.equal(summary.hp, 40);
assert.equal(summary.win, 50);
assert.equal(summarize([{ ...base, hp: 40, win: false, reason: 'time' }]).timedOut, 1);
assert.equal(summarize([]).win, null);

// 第4話で1人が止まった場合、第5話以降を残る7人全勝で100%扱いにしない。
const entries = routes.flatMap(({ code }) => picks.map((pick, i) => ({ pick, route: code,
  story: range(1, 20).map(no => ({
    n: +(i > 0 || no <= 4), wins: +(i > 0 || no < 4), missing: +(i === 0 && no > 4),
    blocked: +(i === 0 && no === 4), lapRuns: 0, lapWins: 0, trainRuns: 0, trainWins: 0,
  })),
})));
const rows = byRoute(entries, 1)['50x3'];
assert.equal(rows[3].blocked, 1);
assert.equal(rows[4].missing, 1);
assert.equal(rows[4].complete, false);
assert.equal(rows[4].win, 87.5);
const run = () => journey(picks[0], routes.find(p => p.code === '60x1'), 0, 4);
assert.deepEqual(run(), run());
// 着替えた戦闘の報酬や乱数を、通常の進行に持ち込まない。
const equipped = routes.find(p => p.code === '60prep');
const usual = journey(picks[0], equipped, 0, 12);
const compared = journey(picks[0], { ...equipped, compareLife: true }, 0, 12);
assert(compared.some(r => r.no === 11 && typeof r.life.win === 'boolean'));
assert(compared.every(r => r.no >= 11 || !r.life));
assert.deepEqual(compared.map(({ life, ...record }) => record), usual);
const survival = journey(picks[0], { ...equipped, lifeFromPort: true }, 0, 11);
assert.deepEqual(survival.slice(0, 10), usual.slice(0, 10));
assert.equal(survival[10].hp, compared[10].life.hp);
// 前の話で育て直しがあった組も突破の追跡は続ける。直行の勝ち数にだけ足さない。
const resumed = spreadSummary([
  { pick: picks[0], rows: [{ growth: { cleared: true } }, { win: true, turns: 8 }] },
  { pick: picks[1], rows: [{}, { win: true, turns: 9 }] },
  { pick: picks[2], rows: [{ blocked: true }] },
], 2);
assert.deepEqual([resumed.total, resumed.reached, resumed.eligible, resumed.wins, resumed.turns], [3, 2, 1, 1, 9]);
// 共有した第10話直前からの再開は、最初から進めた時と同じ。装備変更・交代は写しの中だけ。
let saved;
const snapshot = data => { saved = data; };
assert.deepEqual(journey(picks[0], { ...equipped, snapshot }, 0, 12), usual);
assert.equal(saved.rows.length, 9);
const copy = structuredClone(saved);
const team = saved.state.party.members.map(m => m.sp);
const swapped = structuredClone(saved.state);
change(swapped, 11);
const changed = swapped.party.members.map(m => m.sp);
assert.equal(changed[0], team[0]);
assert.equal(changed.filter(sp => !team.includes(sp)).length, 1);
outfit(swapped, 11);
assert.deepEqual(swapped.party.members.map(m => m.sp), changed);
assert.deepEqual(journey(picks[0], { ...equipped, resume: saved }, 0, 12), usual);
assert.deepEqual(saved, copy);
console.log('初戦の差・支給と強化の分離・属性3組・合計ライフ・未到達・再現性を確認');
