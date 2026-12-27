#!/usr/bin/env node
// node tools/mode/beat-quest-island-balance.js > 成績.json
// node tools/mode/beat-quest-island-balance.js --through > 通し.json
// 港の記録90行を照合し、各組の最後の周回後の持ち物・経験値・くじの続きで島を測る。
// 物語・周回・全オートとも本体の手番を使う。演奏時だけ判定を固定。通信・端末の記録なし。
'use strict';
const assert = require('node:assert/strict');
const { parties, plans, run, through, avg, median } = require('./beat-quest-port-balance');
const Q = require('./beat-quest-measure').measureIsland();
const port = require('../../docs/progress/beat-quest-ch2-build-2026-12-27/balance.json');
assert.equal(Q.beatQuestIslandTryOn(), true);
assert.deepEqual(parties, port.parties);
assert.deepEqual(plans, port.plans);
const force = ({ party, equip }) => Q.beatQuestForceSum(Q.beatQuestForceTeam(party, equip));
function fight(c, no, rate, seed, lap, auto = false) {
  const args = { ...c.set(no), no, boss: Q.beatQuestStoryBossOf(no), ch: 3, tier: 2, progression: true, seed };
  let b = lap ? Q.beatQuestLapStart(args) : Q.beatQuestRunStart(args);
  Object.assign(b.run, { story: no, ch: 3, firstClear: !lap });
  const r = Q.beatQuestRng((seed ^ 0x83ac5) >>> 0), marv = rate - .2;
  const perf = { rate, marv, just: marv * .3, done: true, mJ: Math.round(marv * 20), nJ: 20 };
  const kinds = b.run.foes.map((f) => f.kind || 'boss');
  assert.equal(kinds.length, lap ? 4 : 3);
  let turns = 0, bossTurns = 0;
  for (;;) {
    const boss = b.foe.kind === 'boss';
    assert.equal(b.foe.island?.no, no);
    assert(!b.foe.port);
    while (!b.over) {
      assert(++turns < 600, '手番が終わらない');
      if (boss) bossTurns++;
      if (auto) b = Q.beatQuestAutoTurn(b, '', r);
      else {
        const a = Q.beatQuestTurnNow(b);
        const id = a.who === 'foe' ? null : Q.beatQuestAutoPick(b, a.i, r);
        b = Q.beatQuestTurnApply(b, id === Q.BEAT_QUEST_REST_ID ? 0 : perf, id);
      }
    }
    if (b.over !== 'win' || boss) break;
    const { party, equip } = c.set(no);
    b = Q.beatQuestRunNext(b, party, equip);
  }
  const left = avg(b.members.map((m) => Math.max(0, m.hp) / m.hpMax * 100));
  return { kinds, win: b.over === 'win', turns, bossTurns, round: bossTurns ? b.round : 0, left };
}
const won = (xs) => xs.filter((x) => x.win).length;
const losses = (xs) => xs.flatMap((x, i) => x.win ? [] : [i + 1]);
function voyage(label, plan, pct) {
  const rate = pct / 100, arrivals = [];
  const before = run(plan, rate, (c) => arrivals.push(c));
  assert.deepEqual(before, port.results.find((x) => x.label === label && x.rate === pct).episodes);
  assert.equal(arrivals.length, 32);
  const cells = Array.from({ length: 10 }, () => []);
  arrivals.forEach((c, i) => {
    const coast = c.set(21);
    assert.deepEqual(coast.party.members.map((m) => m.sp), parties[i]);
    assert(Object.values(coast.equip.armWield).every((v) => v.length === 4));
    const start = c.info().laps;
    for (let no = 21; no <= 30; no++) {
      const seed = no * 10000 + i * 73, n = plan[no - 21], info = c.info(), enter = force(c.set(no));
      const story = fight(c, no, rate, seed, false);
      const other = pct === 60 && label === '半分' ? [1, 2, 3].map((x) => fight(c, no, rate, seed + x * 1000, false)) : [];
      // 各話を比較するため、前の話と予定周数は勝った前提で成長。失敗した隊番号は別に残す。
      c.grow(no, false, story.kinds);
      const first = fight(c, no, rate, seed + 500, true);
      const auto = pct === 60 ? fight(c, no, rate, seed + 500, true, true) : null;
      const laps = [];
      for (let j = 0; j < n; j++) {
        const trial = j ? fight(c, no, rate, seed + 500 + j, true) : first;
        laps.push(trial); c.grow(no, true, trial.kinds);
      }
      cells[no - 21].push({ ...info, laps: info.laps - start, enter, story, first, auto, other, trials: laps, leave: force(c.set(no + 1)), level: c.info().lv });
    }
  });
  // もう一つの見方は港を出た32隊が道中で初めて負けたら打ち切る。
  // 同じ行を、参加した隊だけに絞り直す。比較用に試した予定外の初周と全オートは足さない。
  let active = parties.map((_, i) => i);
  return cells.map((rows, k) => {
    const stories = rows.map((x) => x.story), laps = rows.flatMap((x) => x.trials), auto = rows.map((x) => x.auto).filter(Boolean);
    const extras = rows.flatMap((x) => x.other);
    const entered = active.length, stopStory = active.filter((i) => !rows[i].story.win);
    const through = active.filter((i) => rows[i].story.win);
    const stopLap = through.flatMap((i) => {
      const j = rows[i].trials.findIndex((x) => !x.win);
      return j < 0 ? [] : [[i+1,j+1]];
    });
    active = through.filter((i) => rows[i].trials.every((x) => x.win));
    assert.equal(entered, stopStory.length + through.length);
    assert.equal(through.length, stopLap.length + active.length);
    return {
      no: k + 21, laps: rows[0].laps, lv: rows[0].lv, force: median(rows.map((x) => x.enter)),
      need: Q.beatQuestForceNeed(k + 21), journey: { entered, cleared: through.length, advanced: active.length, stopStory: stopStory.map((i) => i+1), stopLap },
      story: won(stories), losses: losses(stories), turns: avg(stories.map((x) => x.turns)), boss: avg(stories.map((x) => x.bossTurns)), hp: avg(stories.map((x) => x.left)),
      firstLap: won(rows.map((x) => x.first)), lapWins: won(laps), lapTrials: laps.length,
      lapLosses: rows.flatMap(({ trials }, i) => losses(trials).map((j) => [i + 1, j])),
      ...(auto.length ? { auto: won(auto), autoLosses: losses(auto) } : {}),
      ...(extras.length ? { redrawWins: won(extras), redrawTrials: extras.length, redrawLosses: rows.flatMap(({ other }, i) => losses(other).map((j) => [i + 1, j])) } : {}),
      ...([24, 30].includes(k + 21) ? { beforeFourth: stories.filter((x) => x.win && x.round < 4).length } : {}),
      afterLv: rows[0].level, afterForce: median(rows.map((x) => x.leave)),
    };
  });
}
// こちらは「第11話から一度も負けずに第30話へ着けるか」。港で止まった隊を島に足さない。
// 組ごとに5回、相手と入手品のくじを替える。第20話で終えた全周回の直後から続ける。
function cross(label, plan, pct) {
  const measured = require('../../docs/progress/beat-quest-ch2-build-2026-12-27/balance-through.json');
  const rate = pct / 100, arrivals = [];
  const fromPort = through(plan,rate,(c,i,j)=>arrivals.push({c,i,j}));
  assert.deepEqual({label,rate:pct,...fromPort},measured.results.find((x) => x.label === label && x.rate === pct));
  const entered = fromPort.episodes.at(-1).after;
  assert.equal(entered,arrivals.length);
  const episodes = plan.map((laps,i)=>({no:i+21,laps,entered:0,cleared:0,after:0,wonLaps:0}));
  const lost = [];
  for(const {c,i,j} of arrivals) {
    assert.deepEqual(c.set(21).party.members.map((m)=>m.sp),parties[i]);
    island: for(const e of episodes) {
      e.entered++;
      for(let lap=0;lap<=e.laps;lap++) {
        const result=fight(c,e.no,rate,e.no*10000+i*73+lap*500+j*1000003,lap>0);
        if(!result.win) {
          lost.push({trial:j+1,team:i+1,no:e.no,lap});
          break island;
        }
        if(lap) e.wonLaps++;
        else e.cleared++;
        c.grow(e.no,lap>0,result.kinds);
      }
      e.after++;
    }
  }
  for (const [i,e] of episodes.entries()) {
    assert.equal(e.entered,i?episodes[i-1].after:entered);
    assert(e.entered>=e.cleared && e.cleared>=e.after);
    assert(e.wonLaps>=e.after*e.laps && e.wonLaps<=e.cleared*e.laps);
  }
  assert.equal(episodes.at(-1).after+lost.length+fromPort.losses.length,fromPort.total);
  return {trials:fromPort.trials,total:fromPort.total,arrivals:entered,portLosses:fromPort.losses,episodes,losses:lost};
}
const data = { parties, plans, results: [] };
for (const [label, plan] of Object.entries(plans)) for (const rate of [60, 80, 95]) {
  if(process.argv.includes('--through')) {
    const row=cross(label,plan,rate);
    data.results.push({label,rate,...row});
    console.error('第11話から第30話',label,rate+'%',row.episodes.at(-1).cleared+'/'+row.total,'港を出た隊',row.arrivals);
    continue;
  }
  const episodes = voyage(label, plan, rate);
  data.results.push({ label, rate, episodes });
  console.error('第3章', label, rate + '%', episodes.reduce((n, e) => n + e.story, 0) + '/320', '予定周回', episodes.reduce((n, e) => n + e.lapWins, 0), '第30話まで', episodes.at(-1).journey.cleared + '/32');
}
console.log(JSON.stringify(data, null, 2));
