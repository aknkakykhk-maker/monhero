'use strict';
const path = require('path'); const { makeLab, K } = require(path.join(__dirname, 'run.js'));
const AT = require('/home/user/monhero/monster-hero/data/monhero-success-assist.js');
const lab = makeLab(); const { SUC } = lab; const q = (a, p) => { const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(p * b.length))]; };
const fitOf = (sp) => K.slice().sort((x, y) => (SUC.aptMult(sp, y) - SUC.aptMult(sp, x)) || (K.indexOf(x) - K.indexOf(y))).slice(0, 3);
const X = 15000; const lent = { kind: 'raised', species: 'Golem', name: 'f', stats: { pow: X, tough: Math.round(X * 0.8), life: Math.round(X * 0.6), wise: 600, hit: 600, eva: 600 }, lv: 40, loy: 90, pop: 80, techs: [], assists: AT.autoPick(AT.pointsOf(20000)).picks, uses: 0 };
const res = { match: [], miss: [], none: [] };
for (let j = 0; j < 3000 && (res.match.length < 30 || res.miss.length < 30 || res.none.length < 30); j++) {
  const i = 900000 + j; const c = lab.condOf(i); if (!['train', 'shugyo', 'ev', 'balance'].includes(c.strategy)) continue;
  const fit = fitOf(c.species); const hits = ['pow', 'tough', 'life'].filter((k) => fit.includes(k)).length;
  globalThis.__SP = c.species; globalThis.__FIT = fit;
  const kind = res.none.length < 30 && j % 3 === 0 ? 'none' : (hits >= 2 ? 'match' : hits === 0 ? 'miss' : null);
  if (!kind || res[kind].length >= 30) continue;
  globalThis.__TEAM = kind === 'none' ? [] : [{ ...lent }];
  res[kind].push(lab.runOne(i).power);
}
console.log(JSON.stringify({ case: process.env.CASE, none: q(res.none, .5), match: q(res.match, .5), miss: q(res.miss, .5), n: [res.none.length, res.match.length, res.miss.length] }));
