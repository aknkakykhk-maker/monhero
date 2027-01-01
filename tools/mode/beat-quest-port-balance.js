#!/usr/bin/env node
// 第2章の計測。node tools/mode/beat-quest-port-balance.js > 成績.json
// 連勝の計測。node tools/mode/beat-quest-port-balance.js --through > 通し.json
// 戦いは物語・クエストバトルとも本体の手番を最後まで回す。端末・通信には触れない。
'use strict';
const assert = require('node:assert/strict');
const Q = require('./beat-quest-measure').measurePort();
assert.equal(Q.beatQuestTrialForm(),false);
const plans = { なし: Array(10).fill(0), 一周: Array(10).fill(1), 二周: Array(10).fill(2) };
const forms = (n) => Q.beatQuestArmGiftsOf(n).map(([form]) => form);
const starter = ['Mocchi', 'Tiger', 'Suezo'];
const rng = (seed) => Q.beatQuestRng(seed >>> 0);
const pick = (a, r) => a[Math.floor(r() * a.length)];
const sum = (a) => a.reduce((x, y) => x + y, 0);
const avg = (a) => a.length ? Math.round(10 * sum(a) / a.length) / 10 : null;
const median = (a) => {
  const x = a.slice().sort((x, y) => x - y);
  return Math.round((x[(a.length - 1) >> 1] + x[a.length >> 1]) / 2);
};
// 体験版から持ち越す3体を含め、同じ組が重複しない32通り。並び順で武器を固定しない。
function teams() {
  const pool = Object.keys(Q.BEAT_QUEST_ARM_CAN), r = rng(1227);
  assert(pool.length >= 10 && pool.includes('Mocchi'));
  const out = [starter], keys = new Set([starter.slice().sort().join()]);
  for (let k = 0; k < 1000 && out.length < 32; k++) {
    const t = [pool[k % pool.length], pick(pool,r), pick(pool,r)], key = t.slice().sort().join();
    if (new Set(t).size !== 3 || keys.has(key)) continue;
    keys.add(key); out.push(t);
  }
  assert.equal(out.length,32);
  return out;
}
const parties = teams();
// 体験版終了時の所持例。武器は贈り物の12種。防具・伝説・修行・EXを使わない条件。
function setup(team, rate, seed) {
  const rnd = rng(seed), party = { members: team.map(sp => ({ sp, exp: 0 })), bank: {}, techs: {} };
  const weapons = new Map(), other = new Set(), slots = team.map(() => []);
  let exp = 0, wins = 0, laps = 0, shared = 0, shard = 0;
  function gift(no) {
    for (const form of forms(no)) {
      if (!weapons.has(form)) weapons.set(form, { form, uid: 'gift-' + no + '-' + form, rarity:'N', tier:1, plus:0, dup:0 });
      const order = team.map((sp,i) => ({ i, can: Q.beatQuestArmCan(sp,form), n: slots[i].length }));
      order.sort((a,b) => a.n - b.n || Number(b.can) - Number(a.can));
      const pos = order.find(x => x.can && x.n < 4) || order.find(x => x.n < 4) || order.find(x => x.can) || order[0];
      slots[pos.i].unshift(form); slots[pos.i].length = Math.min(4, slots[pos.i].length);
    }
  }
  // 第1章を各話1回、物語と同じ合計経験値で通した時点から。強化・重ねは0から数える。
  for (let no = 1; no <= 10; no++) {
    gift(no);
    exp += Math.round(Q.beatQuestAdventureBaseExp(no) * rate / .8);
  }
  function set(no) {
    party.members.forEach(m => { m.exp = exp; });
    const arms = Q.beatQuestNormalizeArms({ items: [...weapons.values()] }), armWield = {};
    assert.equal(arms.items.length,weapons.size);
    party.members.forEach((m,i) => { armWield[Q.beatQuestMemberKey(m)] = slots[i].map(f => weapons.get(f).uid); });
    assert.deepEqual(Q.beatQuestArmWieldFit(armWield,arms,party.members),armWield);
    return { party, equip: { arms, armWield, armSlots: Q.beatQuestArmSlotsAt(no), gear: { items:[] }, loadout:{} } };
  }
  function grow(no, lap, kinds) {
    // 1回の勝利ぶんだけ育てる。2話ごとに周回の「今日の勝利」を戻す。
    if (lap) laps++;
    else if (no % 2) wins = 0;
    assert.equal(kinds.length,lap ? 4 : 3);
    const owned = [...new Set([...weapons.keys(), ...other])], usable = Q.beatQuestArmUsable(party.members);
    kinds.forEach((kind,step) => {
      const st = { armed:true, run:{ story:no, step, firstClear:!lap }, foe:{kind}, tier:2, members: team.map(() => ({lv: Q.beatQuestLevelOf(exp).lv})), over:'win', log:[{k:'ally',rate:100*rate}] };
      const mul = lap ? Q.beatQuestLapMul(++wins) : 1;
      const g = lap ? Q.beatQuestLapExp({kind,no,rate,fade:Q.beatQuestExpFade(st,no),mul}) : Q.beatQuestFightExp(st,kinds);
      exp += g;
      if (lap) shared += Q.beatQuestSharedOf(g);
      const item = (lap ? Q.beatQuestLapRoll : Q.beatQuestFarmRoll)({kind,no,chapter:no > 20 ? 3 : 2,owned,usable,mul},rnd);
      shard += item.shard;
      for (const w of item.arms) {
        const old = weapons.get(w.form);
        if (!old) { other.add(w.form); if (!owned.includes(w.form)) owned.push(w.form); continue; }
        const material = { ...w, uid:'mate', plus:0, dup:0 };
        const m = Q.beatQuestArmMerge({items:[old,material]}, {}, old.uid, material.uid);
        if (m.ok) weapons.set(old.form,m.arms.items[0]);
      }
    });
    const worn = slots.flat().map(f => weapons.get(f));
    for (;;) {
      const w = worn.filter(x => x.plus < Q.beatQuestWeaponPlusMax(x.tier)).sort((a,b) => a.plus - b.plus)[0];
      if (!w) break;
      const cost = Q.beatQuestWeaponForgeCost(w.plus);
      if (!(cost > 0 && cost <= shard)) break;
      shard -= cost; if (rnd() < Q.beatQuestWeaponForgeRate(w.plus)) w.plus++;
    }
  }
  return { set,grow,gift, info:() => ({lv:Q.beatQuestLevelOf(exp).lv,laps,shared}) };
}
function fight(c,no,rate,seed,lap,auto = false,asStory = null) {
  const args = { ...c.set(no), no, boss:Q.beatQuestStoryBossOf(no), ch:2, tier:2, progression:true, seed };
  let b = lap ? Q.beatQuestLapStart(args) : Q.beatQuestRunStart(args);
  b.run.story = no; b.run.ch = 2; b.run.firstClear = !lap;
  if (!lap) b = Q.beatQuestStoryFightBegin(b);
  const r = rng(seed ^ 0x83ac5), marv = rate - .2;
  const perf = { rate, marv, just:marv*.3, done:true, mJ:Math.round(marv*20), nJ:20 };
  const kinds = b.run.foes.map(f => f.kind || 'boss');
  let startStats = null, turns = 0, bossTurns = 0, opened = false, spout = false, untied = false;
  for (;;) {
    const boss = b.foe.kind === 'boss';
    assert.equal(b.foe.port.no,no);
    if (boss) {
      // 比較する1戦だけ、同じ隊・難易度で測った物語の山場の数値を戻す。
      // 通常の物語・周回・全オートには触れず、乱数・道中も同じにする。
      if (asStory) Object.assign(b.foe,asStory);
      const { hp,hpMax,pow,wise,atk } = b.foe;
      startStats = { hp,hpMax,pow,wise,atk };
    }
    while (!b.over) {
      assert(++turns < 600, '手番が終わらない');
      if (boss) bossTurns++;
      const a = Q.beatQuestTurnNow(b);
      if (auto) b = Q.beatQuestAutoTurn(b,'',r);
      else {
        // どの成績でも同じ選び方で攻めと防御を演奏。休む番は演奏しない。
        const id = a.who === 'foe' ? null : Q.beatQuestAutoPick(b,a.i,r);
        b = Q.beatQuestTurnApply(b,id === Q.BEAT_QUEST_REST_ID ? 0 : perf,id);
      }
      if (boss) {
        opened ||= !!b.foe.port.open;
        spout ||= b.log.at(-1)?.port === 'spout';
        untied ||= b.log.at(-1)?.port === 'untie';
      }
    }
    if (b.over !== 'win' || boss) break;
    if (!lap && b.run.step === 1) c.gift(no);
    const { party,equip } = c.set(no);
    b = Q.beatQuestRunNext(b,party,equip);
  }
  return {kinds,opened,spout,untied,startStats,win:b.over === 'win',turns,bossTurns,hp:Math.round(100 * avgHp(b.members))};
}
const avgHp = (members) => sum(members.map(m => Math.max(0,m.hp)/m.hpMax))/members.length;
// collect … 第20話の周回まで終えた隊を渡す(第3章の計測が続きに使う)。省略可
function run(plan,rate,collect = null) {
  const cells = Array.from({length:10},() => []);
  parties.forEach((team,i) => {
    const c = setup(team,rate,i*7919+13);
    plan.forEach((count,k) => {
      const no = k + 11, seed = no*10000 + i*73;
      const info = c.info(), story = fight(c,no,rate,seed,false);
      if (!story.bossTurns) c.gift(no);
      const {party,equip} = c.set(no);
      const force = Q.beatQuestForceSum(Q.beatQuestForceTeam(party,equip));
      c.grow(no,false,story.kinds);
      const lap = fight(c,no,rate,seed+500,true);
      // 別枠。演奏した周回の勝率と、成績50％・防御なしの本体オートを混同しない。
      const auto = rate === .6 && plan[0] === 2 ? fight(c,no,rate,seed+500,true,true) : null;
      if (auto) assert(story.startStats, '比較用の物語の山場まで未到達');
      const same = auto ? fight(c,no,rate,seed+500,true,true,story.startStats) : null;
      cells[k].push({...info,force,story,lap,auto,same});
      for (let n=0;n<count;n++) c.grow(no,true,lap.kinds);
    });
    if (collect) collect(c);
  });
  return cells.map((a,k) => ({ no:k+11, laps:a[0].laps, lv:a[0].lv, shared:a[0].shared, force:median(a.map(x=>x.force)),
    story:a.filter(x=>x.story.win).length, lap:a.filter(x=>x.lap.win).length,
    turns:avg(a.map(x=>x.story.turns)),boss:avg(a.map(x=>x.story.bossTurns)),hp:avg(a.map(x=>x.story.hp)),
    lapTurns: avg(a.map(x=>x.lap.turns)), lapHp:avg(a.map(x=>x.lap.hp)),
    ...(a[0].auto ? {auto:a.filter(x=>x.auto.win).length,autoStory:a.filter(x=>x.same.win).length} : {}),
    ...(k===6 ? {opened:a.filter(x=>x.story.opened).length} : {}),
    ...(k===9 ? {spout:a.filter(x=>x.story.spout).length,untied:a.filter(x=>x.story.untied).length} : {}),
    losses:a.map((x,i)=>x.story.win ? null : i+1).filter(Boolean) }));
}
// 話ごとの比較と別に、負けた所で打ち切る。目安や半分の周回も1周ごとに戦って勝った分だけ持ち越す。
// 同じ隊・同じ試行なら3つの周回計画で出会う相手は同じ。2周目以降は別の相手の並びにする。
// collect … 一度も負けずに港を出た隊だけを渡す。省略可
function through(plan,rate,collect = null) {
  const trials = 5, total = trials * parties.length;
  const episodes = plan.map((laps,i) => ({ no:i+11, laps, entered:0, cleared:0, after:0, wonLaps:0 }));
  const losses = [];
  for (let j=0;j<trials;j++) parties.forEach((team,i) => {
    const offset = j*1000003, c = setup(team,rate,i*7919+13+offset);
    for (const e of episodes) {
      e.entered++;
      for (let n=0;n<=e.laps;n++) {
        const seed = e.no*10000 + i*73 + n*500 + offset;
        const result = fight(c,e.no,rate,seed,n>0);
        if (!result.win) {
          losses.push({trial:j+1,team:i+1,no:e.no,lap:n});
          return;
        }
        if (!n) e.cleared++; else e.wonLaps++;
        c.grow(e.no,n>0,result.kinds);
      }
      e.after++;
    }
    assert.equal(c.info().laps,sum(plan));
    if (collect) collect(c,i,j);
  });
  for (const [i,e] of episodes.entries()) {
    assert.equal(e.entered,i ? episodes[i-1].after : total);
    assert(e.entered >= e.cleared && e.cleared >= e.after);
    assert(e.wonLaps >= e.after*e.laps && e.wonLaps <= e.cleared*e.laps);
  }
  assert.equal(episodes.at(-1).after + losses.length,total);
  return {trials,total,episodes,losses};
}
module.exports = { parties, plans, run, through, avg, median };
if (require.main === module) {
  const data = { parties, plans, results:[] }, sequential = process.argv.includes('--through');
  for (const [label,plan] of Object.entries(plans)) for (const rate of [60,80,95]) {
    const result = sequential ? through(plan,rate/100) : {episodes:run(plan,rate/100)};
    data.results.push({label,rate,...result});
  }
  console.log(JSON.stringify(data,null,2));
}
