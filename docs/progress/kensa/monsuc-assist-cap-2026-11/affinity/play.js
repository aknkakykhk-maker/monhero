'use strict';
// 1人が箱から順に育てる周回(1回 = 1代)。型: grind(おまかせ・総合力順)/ kufu(相性と使った回数を見て選ぶ)/ mono(同じ種だけ育てる・おまかせ)
const fs = require('fs'); const path = require('path');
const { makeLab, K } = require(path.join(__dirname, 'run.js'));
const AT = require('/home/user/monhero/monster-hero/data/monhero-success-assist.js');
const a = process.argv.slice(2); const opt = (n, d) => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : d; };
const CASE = opt('--case'), TYPE = opt('--type'), STRAT = opt('--strat'), P = +opt('--player', 0), RUNS = +opt('--runs', 80), OUT = opt('--out');
const D = +opt('--d', 1), FITON = opt('--fit', '0') === '1';
const lab = makeLab(); const { SUC } = lab;
const fitOf = (sp) => K.slice().sort((x, y) => (SUC.aptMult(sp, y) - SUC.aptMult(sp, x)) || (K.indexOf(x) - K.indexOf(y))).slice(0, 3);
const counted = (m, k, fit) => { const v = m.stats[k]; if (v <= 999) return v; return 999 + (v - 999) * (FITON ? (fit.includes(k) ? 1 : 0) : 1) * Math.pow(D, m.uses || 0) * (process.env.SAMESP0 && m.species === globalThis.__SP ? 0 : 1); };
const fd = fs.openSync(OUT, 'w');
let box = lab.teamOf('real-S').map((m) => ({ ...m, uses: 0, power: 14500, id: 'seed' + Math.random() }));
const MONO = lab.species[(P * 7) % lab.species.length];
let j = 0;
for (let n = 1; n <= RUNS; n++) {
  let i, c;
  do { i = (P + 1) * 1000003 + (j++) * 13 + 5; c = lab.condOf(i); } while (c.strategy !== STRAT);
  const sp = TYPE === 'mono' ? MONO : c.species;
  const fit = fitOf(sp);
  let team;
  if (TYPE === 'kufu') {
    // 工夫: 育てる子の得意な3能力について、この案で数えた値(上限・補正に効く分)の合計が大きい子から6体
    const sc = (m) => fit.reduce((t, k) => t + counted(m, k, fit), 0);
    team = box.slice().sort((x, y) => sc(y) - sc(x)).slice(0, 6);
  } else team = box.slice().sort((x, y) => y.power - x.power).slice(0, 6);
  globalThis.__SP = sp; globalThis.__FIT = fit; globalThis.__TEAM = team.map((m) => ({ ...m }));
  const r = lab.runOne(i); const s = r._s;
  team.forEach((m) => { m.uses = (m.uses || 0) + 1; });
  const top1 = Math.max(...K.map((k) => s.stats[k])); const tk = K.find((k) => s.stats[k] === top1); const cap = s.cap ? s.cap[tk] : 999;
  fs.writeSync(fd, JSON.stringify({ case: CASE, type: TYPE, strat: STRAT, player: P, n, species: sp, power: r.power, top1, cap, hitCap: top1 >= cap - 1, wins: r.wins, matches: r.matches, fitTop: fit.includes(tk) }) + '\n');
  box.push({ kind: 'raised', species: sp, name: 'x', stats: { ...s.stats }, lv: s.lv, loy: Math.min(100, (s.ama || 0) + (s.fear || 0)), pop: s.pop, techs: (s.techs || []).map((t) => (typeof t === 'string' ? t : t.id)), pv: 2, assists: AT.autoPick(AT.pointsOf(r._e.powerS)).picks, uses: 0, power: r.power });
  if (box.length > 60) box = box.sort((x, y) => y.power - x.power).slice(0, 60);
}
