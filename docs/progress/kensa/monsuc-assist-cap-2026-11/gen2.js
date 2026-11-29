'use strict';
// 周回点検: 案(CORE_OVR)× 遊び方の型 × アシモンの選び方 で、代をつないで回す。1行1回を jsonl に書く
const fs = require('fs'); const path = require('path');
const { makeLab, K } = require(path.join(__dirname, '..', 'gen', 'run.js'));
const AT = require('/home/user/monhero/monster-hero/data/monhero-success-assist.js');
const a = process.argv.slice(2); const opt = (n, d) => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : d; };
const CASE = opt('--case', 'now'), TYPE = opt('--type', 'shugyo'), SEL = opt('--sel', 'auto');
const GENS = +opt('--gens', 12), RUNS = +opt('--runs', 16), OUT = opt('--out');
const lab = makeLab(); const { SUC } = lab;
const STRAT = { shugyo: ['shugyo'], cup: ['cup'], train: ['train'], battleS: ['ev', 'balance', 'train', 'shugyo'] }[TYPE];
const BATTLE = AT.LIST.filter((x) => x.type === 'battle').map((x) => ({ id: x.id, n: x.max }));
const top3sp = (sp) => K.slice().sort((x, y) => SUC.aptMult(sp, y) - SUC.aptMult(sp, x)).slice(0, 3);
const fd = fs.openSync(OUT, 'w');
let pool = [];
const pickTeam = (sp) => {
  if (!pool.length) return null; // 1代目は real-S
  if (SEL === 'auto') return pool.slice().sort((x, y) => y.power - x.power).slice(0, 6).map((x) => x.m);
  // 工夫: 育てる子の伸びやすい3つの能力を、上位3つに持つアシモンを選ぶ(合う能力の値の合計が大きい順)
  const f = top3sp(sp);
  const score = (x) => f.reduce((t, k) => t + (x.top.includes(k) ? x.m.stats[k] : 0), 0) + x.power / 1000;
  return pool.slice().sort((x, y) => score(y) - score(x)).slice(0, 6).map((x) => x.m);
};
for (let g = 1; g <= GENS; g++) {
  const made = [];
  for (let j = 0; made.length < RUNS && j < RUNS * 40; j++) {
    const i = g * 100003 + j * 7 + 3; const c = lab.condOf(i);
    if (!STRAT.includes(c.strategy)) continue;
    if (g === 1 && c.team !== (TYPE === 'battleS' ? 'battle-S' : 'real-S')) continue;
    const team = pickTeam(c.species);
    globalThis.__TEAM = team;
    const r = lab.runOne(i); const s = r._s;
    const top1 = Math.max(...K.map((k) => s.stats[k])); const capK = K.find((k) => s.stats[k] === top1);
    const cap = s.cap ? s.cap[capK] || 999 : 999;
    const row = { case: CASE, type: TYPE, sel: SEL, gen: g, species: r.species, strategy: r.strategy, power: r.power, grade: r.grade, top1, cap, hitCap: top1 >= cap - 1, statSum: r.statSum, wins: r.wins, matches: r.matches, earlyEnd: r.earlyEnd };
    fs.writeSync(fd, JSON.stringify(row) + '\n');
    made.push({ power: r.power, top: SUC.top3Of(s.stats, r.species), m: { kind: 'raised', gen: g, species: r.species, name: 'x', stats: { ...s.stats }, lv: s.lv, loy: Math.min(100, (s.ama || 0) + (s.fear || 0)), pop: s.pop, techs: (s.techs || []).map((t) => (typeof t === 'string' ? t : t.id)), pv: 2, assists: TYPE === 'battleS' ? BATTLE : AT.autoPick(AT.pointsOf(r._e.powerS)).picks } });
  }
  pool = pool.concat(made).sort((x, y) => y.power - x.power).slice(0, 48);
}
