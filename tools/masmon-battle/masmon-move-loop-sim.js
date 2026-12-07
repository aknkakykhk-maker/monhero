#!/usr/bin/env node
// 移動の応酬の試算(2026-12-07 r1207-003 モンサクの移動ループ対策)。
//   node tools/masmon-battle/masmon-move-loop-sim.js [戦数]
//   「移動の応酬」= 片方が移動した直後に、もう片方が移動した回数(技・ガード・ためる・交代を挟まない。技で移った・飛ばされたは数えない)。
//   相手(CPU)の動き方の直し(入力 cpuFocus)の前後と、移動攻撃(入力 moveAttack)の有無で、同じ種・同じ乱数の試合を比べる。
//   人の側は「いちばん強い技の間合いへ詰めてから撃つ」(社長が見たループを起こす遊び方)。移動攻撃があるときは、詰める1歩を移動攻撃にする
'use strict';
const { load, makeUnit } = require('./load.js');
const N = Number(process.argv[2]) || 300;
const { data, engine } = load();
const catalog = engine.buildCatalog(data);
const ids = Object.keys(catalog.species);
const pc = (x) => (x * 100).toFixed(1) + '%';

const pureMove = (e) => (e.ev === 'move' && !['techMove', 'blown', 'moveAtk'].includes(e.why)) || e.ev === 'blow';
const ACT = ['tech', 'move', 'guard', 'charge', 'swap', 'blow'];
// 1試合の応酬の回数と、続いた最長(A→B→A… と移動が交互に続いた数)
const exchanges = (log) => {
  let n = 0, run = 0, best = 0, prev = null;
  for (const e of log) {
    if (!ACT.includes(e.ev) || (e.ev === 'move' && (e.why === 'techMove' || e.why === 'blown'))) continue;
    if (e.ev === 'charge' && e.why === 'sulk') { prev = null; run = 0; continue; }
    if (pureMove(e)) {
      if (prev && prev.side !== e.side) { n++; run++; if (run > best) best = run; } else run = 0;
      prev = e;
    } else { prev = null; run = 0; }
  }
  return { n, best };
};

const BASE = { statMax: 99999, judgeTie: 'B', antiStall: true };   // モンサクの試合の決まり(MONSUC_MATCH_RULE)
// 技の数: モンサクの大会の相手は種の技の先頭から2〜数個(monsucTeams)。育てる側も覚えた技だけ。ここでは両方とも先頭から2〜6個
const cutTechs = (u, rng) => { const n = 2 + Math.floor(rng() * 5); u.techs = u.techs.slice(0, n); return u; };
const mkTeams = (rng, size) => {
  const A = [], B = [];
  for (let k = 0; k < size; k++) {
    const a = cutTechs(makeUnit(engine, catalog, rng, { species: ids[Math.floor(rng() * ids.length)] }), rng);
    const b = cutTechs(makeUnit(engine, catalog, rng, { species: ids[Math.floor(rng() * ids.length)] }), rng);
    b.stats = { ...a.stats }; b.lv = a.lv; A.push(a); B.push(b);
  }
  return { teamA: { assistantId: 'atsu', tactics: 50, members: A }, teamB: { assistantId: 'atsu', tactics: 50, members: B } };
};

// 人が詰める試合
const chase = (inp, useMoveAtk) => {
  const m = engine.createMatch({ ...inp, control: { A: 'human' } });
  let o, guard = 0, mAtk = 0;
  while ((o = m.pending()) && guard++ < 600) {
    if (o.kind !== 'act') { m.choose(o.enter.find(x => x.ok)); continue; }
    const big = o.tech.slice().sort((x, y) => y.power - x.power)[0];
    const want = big ? big.dist.reduce((best, dd) => (Math.abs(dd - o.dist) < Math.abs(best - o.dist) ? dd : best), big.dist[0]) : o.dist;
    let c = null;
    const ready = o.tech.filter(t => t.ok).sort((x, y) => y.power - x.power)[0];
    if (want !== o.dist) {
      const step = want > o.dist ? 1 : -1;
      if (useMoveAtk && o.moveAtk) {
        const ma = o.moveAtk.filter(x => x.ok && x.step === step).sort((x, y) => y.p * y.power - x.p * x.power)[0];
        if (ma) { c = ma; mAtk++; }
      }
      if (!c && want === 3 && o.blow && o.blow.ok) c = { type: 'blow' };
      if (!c) { const mv = o.move.find(x => x.ok && x.step === step); if (mv) c = mv; }
    }
    if (!c && ready) c = ready;
    if (!c) c = o.charge.ok ? o.charge : o.guard;
    m.choose(c);
  }
  const r = m.result();
  if (r) r.mAtk = mAtk;
  return r;
};

const run = (label, size, mode, extra, useMoveAtk) => {
  const rng = engine.makeRng(`move-loop-${size}-${mode}`);
  let ex = 0, exMax = 0, ex3 = 0, runBest = 0, rounds = 0, techA = 0, techB = 0, aw = 0, judge = 0, n = 0, mAtk = 0, maHit = 0, maN = 0, maWhiff = 0;
  for (let i = 0; i < N; i++) {
    const inp = { seed: `ml${size}-${i}`, catalog, balance: 'A', ...BASE, ...extra, ...mkTeams(rng, size) };
    const r = mode === 'chase' ? chase(inp, useMoveAtk) : engine.simulate(inp);
    if (!r) continue;
    n++;
    const x = exchanges(r.log);
    ex += x.n; if (x.n > exMax) exMax = x.n; if (x.n >= 3) ex3++; if (x.best > runBest) runBest = x.best;
    rounds += r.rounds; if (r.winner === 'A') aw++; if (r.reason === 'judge') judge++;
    for (const e of r.log) {
      if (e.ev !== 'tech') continue;
      if (e.side === 'A') techA++; else techB++;
      if (e.why === 'moveAtk') { maN++; if (e.hit) maHit++; if (e.whiff) maWhiff++; }
    }
    mAtk += r.mAtk || 0;
  }
  n = n || 1;
  console.log(`■${label}`);
  console.log(`  移動の応酬: 1試合の平均 ${(ex / n).toFixed(2)} 回・1試合の最多 ${exMax} 回・3回以上の試合 ${pc(ex3 / n)}・交互に続いた最長 ${runBest}`);
  console.log(`  平均 ${(rounds / n).toFixed(1)} ラウンド・技 A ${(techA / n).toFixed(1)} / B ${(techB / n).toFixed(1)} 回・A の勝ち ${pc(aw / n)}・判定 ${pc(judge / n)}`
    + (maN ? `・移動攻撃 ${(maN / n).toFixed(2)} 回(当たり ${pc(maHit / maN)}・空振り ${pc(maWhiff / maN)})` : ''));
};

console.log(`戦数 ${N}・同じ能力の編成どうし(種はばらばら)・戦術経験50・技は種の先頭から2〜6個・モンサクの試合の決まり`);
const MA = engine.MOVE_ATTACK ? { moveAttack: true } : null;
if (MA) console.log(`移動攻撃: 威力 ×${engine.MOVE_ATTACK.pow}・命中 −${Math.round(engine.MOVE_ATTACK.hit * 100)}%`);
for (const [size, nm] of [[1, 'モンサク(1体)'], [3, '助手対戦(3体)']]) {
  run(`${nm}・人が詰める・直す前`, size, 'chase', {}, false);
  run(`${nm}・人が詰める・CPU の直し(D)`, size, 'chase', { cpuFocus: true }, false);
  if (MA) run(`${nm}・人が詰める・D＋移動攻撃(A)`, size, 'chase', { cpuFocus: true, ...MA }, true);
  run(`${nm}・CPU どうし・直す前`, size, 'auto', {}, false);
  run(`${nm}・CPU どうし・D`, size, 'auto', { cpuFocus: true }, false);
  if (MA) run(`${nm}・CPU どうし・D＋A`, size, 'auto', { cpuFocus: true, ...MA }, false);
}
