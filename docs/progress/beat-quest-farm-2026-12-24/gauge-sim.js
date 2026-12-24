#!/usr/bin/env node
// ビートクエスト: EX ゲージの4つの打ち方と、刻印・重ねるの偏りを測る(GAUGE.md の表)。本体の戦いの計算に、下の G の案を外から足す。保存・通信なし。
//   node gauge-sim.js <tools/mode の場所> --mode ways|hp|farm|gear [--hp 1.35] [--part 0/4] [--tries 100] [--reps 2] [--no 10] …オプションで G を替えられる(--left 25 など)
//   4つは同じ手探りの回数で比べる(使い分けだけ多く探す、をしない)
//   打ち方: なし / 単発だけ / 合体だけ(合体技になる組がそろった時だけ) / 使い分け(どちらも選べる)。選び方は手順をくり返し試して見つけた物(beat-quest-arm-balance.js と同じ考え)
'use strict';
const path = require('path'), args = process.argv.slice(3), arg = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const B = require(path.resolve(process.argv[2], 'beat-quest-arm-balance.js')), { Q } = B;
const G = {
  left: Number(arg('--left', 25)),          // 単発で撃った後に残るゲージ(合体技は0)
  push: Number(arg('--push', 0)),           // 単発で撃つと、ほかの仲間のゲージが増える
  boost: Number(arg('--boost', 0)), boostMax: 3, // 単発を撃つたびに、次の合体技の一撃が大きくなる(3回まで)
  drain: Number(arg('--drain', 0)), drainEvery: 3, drainFloor: 20, // 敵の邪魔: 3回に1回、いちばんたまっている子から吸う。20より下へは吸わない
  dry: Number(arg('--dry', 0)),             // 敵の邪魔: 「しずけさ」3回に1回、次の1ラウンドはゲージがたまらない
  gain: Number(arg('--gain', 0)),           // 装備と刻印の、たまる量の上乗せ(1体ぶん)
  start: Number(arg('--start', 40)),        // 始まりのゲージ(持ち越しの見立て)
  team: Number(arg('--team', 0)), teamForm: arg('--team-form', 'fan'), // 仲間の技: この武器の技を使うと、使った子以外のゲージが増える
};
const HP = Number(arg('--hp', 1.35)), ATK = Number(arg('--atk', 1)), WAYS = arg('--ways', 'none,one,combo,both').split(','), TRIES = Number(arg('--tries', 100)), REPS = Number(arg('--reps', 2)), NO = Number(arg('--no', 10)), [PK, PN] = arg('--part', '0/1').split('/').map(Number);
const HARD = [0, 0, 0.02, 0.06, 0.1, 0.12];
let s = 7 + PK * 101; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const comboIn = (st, ready) => { // 撃てる子の中でできる、いちばん大きい合体技の組
  if (ready.length === 3 && Q.beatQuestComboFind(ready.map((i) => st.members[i].sp))) return ready;
  const l = []; for (let a = 0; a < ready.length; a++) for (let b = a + 1; b < ready.length; b++) if (Q.beatQuestComboFind([st.members[ready[a]].sp, st.members[ready[b]].sp])) l.push([ready[a], ready[b]]); return l[0] || null;
};
const fireAlone = (st, i) => { const t = Q.beatQuestExFire(st, [i]); if (t !== st) t.members.forEach((m, k) => { if (k === i) m.x = G.left; else if (m.hp > 0) m.x = Math.min(100, m.x + G.push); }); return t; };
// way … なし:'' / 'one' / 'combo' / 'both'
const play = (st0, plan, rate, way, inc = null) => {
  let st = st0, n = 0, own = 0, one = 0, both = 0, mood = 0, seen = 0, acts = 0, quiet = 0;
  while (!st.over && n < 90) {
    const now = Q.beatQuestTurnNow(st), was = st.members.map((m) => m.x), hpWas = st.members.map((m) => m.hp), foeWas = st.foe.hp; n++;
    if (now.who === 'foe') {
      st = Q.beatQuestTurnApply(st, B.perfOf(rate), null); st.log = st.log.slice(-2); acts++;
      if (inc && inc.tough) st.members.forEach((m, i) => { if (m.hp > 0 && m.hp < hpWas[i]) m.hp = Math.min(m.hpMax, m.hp + Math.round((hpWas[i] - m.hp) * inc.tough)); });
      if (quiet) quiet--;
      if (G.dry && acts % 3 === 0) quiet = 1;
      st.members.forEach((m, i) => { if (m.x > was[i]) m.x = quiet ? was[i] : Math.min(100, was[i] + (m.x - was[i]) * (1 + G.gain + (inc ? inc.gain || 0 : 0))); });
      if (G.drain && acts % G.drainEvery === 0) { const k = st.members.reduce((a, m, i) => (m.hp > 0 && m.x > st.members[a].x ? i : a), 0), m = st.members[k]; if (m.x > G.drainFloor) m.x = Math.max(G.drainFloor, m.x - G.drain); }
      continue;
    }
    const d = plan[30 + (own % 20)], ready = way ? Q.beatQuestExReady(st) : [];
    if (ready.length && d < 8) {
      // 使い分けの考え方は4つ(手順のくじで1つ選ぶ): 先に合体してから単発 / 序盤は単発・後半は合体 / 出だしだけ単発 / 合体に入らない子だけ単発。敵があと少しなら、待たずに撃つ
      const c = comboIn(st, ready), hp = st.foe.hp / st.foe.hpMax, rule = plan[49] % 4, pair = way === 'both' ? comboIn(st, [0, 1, 2].filter((i) => st.members[i].hp > 0)) || [] : [];
      const late = rule === 1 ? hp > 0.55 : rule === 2 ? hp > 0.75 : false, alone = way === 'one' ? ready : way === 'both' ? ready.filter((i) => hp < 0.15 || late || (rule === 0 && both > 0) || !pair.includes(i)) : [];
      if (c && way !== 'one' && !(way === 'both' && late)) { st = Q.beatQuestExFire(st, c); both++; if (G.boost && mood && !st.over) { const r = st.log.find((x) => x.k === 'ex' && x.combo && !x.up); if (r) { r.up = 1; st.foe.hp = Math.max(0, st.foe.hp - Math.round(r.v * G.boost * Math.min(G.boostMax, mood))); if (!st.foe.hp) { st.killed = true; st.over = 'win'; } } } mood = 0; for (const i of alone) if (!st.over && !c.includes(i)) { st = fireAlone(st, i); one++; mood++; } } else for (const i of alone) if (!st.over) { st = fireAlone(st, i); one++; mood++; }
      if (st.over) break;
    }
    const m = st.members[now.i], id = m.techs[plan[own++ % 30] % (m.techs.length + 1)], t = id && Q.beatQuestTechById(m.sp, id, m), x0 = st.members.map((y) => y.x);
    if (!t || Q.beatQuestTechCost(t) > m.guts) { st = Q.beatQuestTurnApply(st, 0, Q.BEAT_QUEST_REST_ID); continue; }
    const weak = ['defDown', 'atkDown', 'elWeak'].some((k) => st.foe.ad && st.foe.ad[k] && st.foe.ad[k].t > 0), first = st.round !== seen, foeAt = st.foe.hp; seen = st.round;
    st = Q.beatQuestTurnApply(st, B.perfOf(Math.max(0, rate - HARD[Q.beatQuestTechRank(t)] * (1 - rate) / 0.2)), id);
    if (inc) { // 刻印の分を外から足す: 1手目・弱体中の敵・ガッツ・回復
      const up = (first ? inc.first || 0 : 0) + (weak ? inc.chase || 0 : 0), d2 = Math.max(0, foeAt - st.foe.hp); if (up && d2 && !st.over) { st.foe.hp = Math.max(0, st.foe.hp - Math.round(d2 * up)); if (!st.foe.hp) { st.killed = true; st.over = 'win'; } }
      if (inc.guts && st.members[now.i]) st.members[now.i].guts = Math.min(100, st.members[now.i].guts + Math.min(inc.guts, Q.beatQuestTechCost(t)));
      if (inc.heal) st.members.forEach((y, i) => { if (y.hp > hpWas[i] && y.hp < y.hpMax) y.hp = Math.min(y.hpMax, y.hp + Math.round((y.hp - hpWas[i]) * inc.heal)); });
    }
    st.members.forEach((y, i) => { if (y.x > x0[i]) y.x = quiet ? x0[i] : Math.min(100, x0[i] + (y.x - x0[i]) * (1 + G.gain + (inc ? inc.gain || 0 : 0))); if (G.team && !quiet && t.form === G.teamForm && i !== now.i && y.hp > 0) y.x = Math.min(100, y.x + G.team); });
  }
  const left = st.members.reduce((a, m) => a + Math.max(0, m.hp) / m.hpMax, 0) / st.members.length, win = st.over === 'win';
  return { win, n, left, one, both, v: win ? n - left * 1.5 : 200 + 100 * st.foe.hp / st.foe.hpMax };
};
const P = () => Array.from({ length: 50 }, () => Math.floor(rnd() * 10));
const best = (st, rate, way, seeds = [], inc = null) => {
  let p = null, b = null; for (const q of [P(), P(), ...seeds]) { const x = play(st, q, rate, way, inc); if (!b || x.v < b.v) { b = x; p = q; } }
  for (let i = 0; i < TRIES; i++) { const q = i % 27 === 26 ? P() : p.slice(); if (i % 27 !== 26) for (let k = 0; k <= i % 3; k++) q[Math.floor(rnd() * 50)] = Math.floor(rnd() * 10); const x = play(st, q, rate, way, inc); if (x.v <= b.v) { b = x; p = q; } }
  return { ...b, p };
};
const begin = (sps, no, hp, change) => {
  const set = B.setup(no, false, sps), base = B.start(no, set); if (change) set.equip.arms = Q.beatQuestNormalizeArms({ items: set.equip.arms.items.map(change) });
  const st = change ? B.start(no, set) : base; st.foe.hp = st.foe.hpMax = Math.round(base.foe.hpMax * hp); for (const k of ['atk', 'pow', 'wise']) st.foe[k] *= ATK; st.members.forEach((m) => { m.x = G.start; }); return st;
};
const T3 = Q.BEAT_QUEST_COMBOS.filter((c) => c.sps.length === 3).map((c) => c.sps), T2 = Q.BEAT_QUEST_COMBOS.filter((c) => c.sps.length === 2).filter((_, i) => i % 4 === 0).map((c) => [...c.sps, ['Mocchi', 'Plant', 'Mia', 'Zan', 'Tiger'].find((x) => !c.sps.includes(x))]);
const TEAMS = arg('--teams', 'all') === '3' ? T3 : arg('--teams', 'all') === '2' ? T2 : [...T3, ...T2];
const mine = TEAMS.filter((_, i) => i % PN === PK);
module.exports = { G, Q, B, play, best, begin, T2, T3, TEAMS };
if (require.main === module) {
  const mode = arg('--mode', 'ways'), out = [];
  if (mode === 'gear') { // 育ちと刻印で何番早くなるか。1つずつと、全部
    const w = (o) => (x) => ({ ...x, ...o }), all = { gain: 0.3, start: 16, first: 0.16, heal: 0.3, chase: 0.14, tough: 0.1, guts: 4 };
    const list = { '基準(ふつう・+5)': [{}], '強化+10': [{ plus: 10 }], '重ねる5本': [{ dup: 5 }], 'エピック': [{ rarity: 'R' }], '伝説': [{ rarity: 'L' }], '装備ランクⅢ': [{ tier: 3 }],
      'ひびき +30%': [{}, { gain: 0.3 }], 'はじまり +16': [{}, { start: 16 }], '一番手 +16%': [{}, { first: 0.16 }], 'いたわり +30%': [{}, { heal: 0.3 }], '追いうち +14%': [{}, { chase: 0.14 }], 'ふんばり −10%': [{}, { tough: 0.1 }], '身軽 −4': [{}, { guts: 4 }],
      '刻印ぜんぶ上限': [{}, all], '伝説・+10・重ねる5本': [{ rarity: 'L', plus: 10, dup: 5 }], 'その上に刻印ぜんぶ上限': [{ rarity: 'L', plus: 10, dup: 5 }, all] };
    const row = {}; for (const [name, [o, inc]] of Object.entries(list)) row[name] = mine.map((sps) => { const st = begin(sps, NO, HP, w(o)); if (inc && inc.start) st.members.forEach((m) => { m.x = Math.min(100, m.x + inc.start); }); return best(st, Number(arg('--rates', '80')) / 100, 'both', [], inc || null); }).map((x) => [x.win ? 1 : 0, x.n, x.left]);
    console.log(JSON.stringify(row)); process.exit(0);
  }
  if (mode === 'ways') for (const rate of arg('--rates', '60,80,95').split(',').map((x) => x / 100)) for (const sps of mine) {
    const st = begin(sps, NO, HP);
    for (let k = 0; k < REPS; k++) { if (WAYS.length === 1) { const x = best(st, rate, 'both'); out.push({ rate, three: false, none: x, one: x, combo: x, both: x }); continue; } const none = best(st, rate, ''), one = best(st, rate, 'one', [none.p]), combo = best(st, rate, 'combo', [none.p]), both = best(st, rate, 'both', [none.p]); out.push({ rate, three: sps.length === 3 && T3.includes(sps), none, one, combo, both }); }
  }
  console.log(JSON.stringify(out.map((x) => ({ r: x.rate, t: x.three, ...Object.fromEntries(['none', 'one', 'combo', 'both'].map((k) => [k, [x[k].win ? 1 : 0, x[k].n, +x[k].left.toFixed(2), x[k].one, x[k].both]])) }))));
}
