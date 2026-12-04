#!/usr/bin/env node
// モンサク β3 の助手の独自の仕組み(みゅあ「✨ キラキラ声援」・きき「🔥 一撃入魂」)の強さの試算(r1204-008 追記3・資料 docs/progress/monsuc-aid-identity-2026-12-04)。
//   node tools/success/monsuc-ax3-sim.js              … 既定 24育成 × 種4つ × 編成2種
//   node tools/success/monsuc-ax3-sim.js --runs 40
// 比べる物(どれも同じ育て方の芯・同じ種・同じ乱数の種):
//   切     … β3 の仕組みなし(いまの育成)
//   回す   … β3 入・ボタンが光ったら何も考えずに押す(いつもの札で)。みゅあは遊ぶ・休むを工夫しない
//   上手   … β3 入・使いどころを選ぶ(みゅあ=ストレス35〜59で遊んでエールをため、いちばん人の多い札で声援/
//            きき=体力7割以上ならいちばん人の多い札で一撃・7割に戻すまで休む)
//   上手の育て方・仕組みなし … 上手と同じ動き方で、β3 の仕組みを切った物(動き方の差と仕組みの差を分ける)
//   あつ(切)… ほかの助手との比べ(あつは別の会話が作るので、今の芯のまま)
// 出す物: 平均の総合力と、切との差(%)。本物のファイルは書き換えない
'use strict';
const path = require('path');
const { CORE, loadDeps, depsFor } = require('./load');
const battleLoad = require('../masmon-battle/load.js');
const AT = require('../../monster-hero/data/monhero-success-assist.js');

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
const RUNS = Math.max(1, Number(opt('--runs', 24)) || 24);

// --mua-plain みゅあの特色を外す / --kiki 伸び,足す体力,使える体力 / --trait ききの特色の候補(hp15|inj|powgreat|great) / --injmul けがの率の倍率 / --mua 要るエール,伸び … 目盛りを変えた写しで試す(本物のファイルは書き換えない)
const fs = require('fs'); const os = require('os');
const coreSrc = () => {
  let src = fs.readFileSync(CORE, 'utf8');
  const kk = opt('--kiki', ''); const mu = opt('--mua', '');
  if (kk) { const [g, h, l] = kk.split(',').map(Number); const a = 'kiki: Object.freeze({ hpNeed: 90, hpNeed3a: 80, gain: 2.4, gain1a: 2.6, hpAdd: 50, hpAdd1b: 45,'; if (!src.includes(a)) throw new Error('芯の AX3.kiki が変わった'); src = src.replace(a, `kiki: Object.freeze({ hpNeed: ${l}, hpNeed3a: ${l - 10}, gain: ${g}, gain1a: ${g + 0.2}, hpAdd: ${h}, hpAdd1b: ${h - 5},`); }
  const im = opt('--injmul', ''); if (im) { const a = 'injMul: 0.5,'; if (!src.includes(a)) throw new Error('芯の injMul が変わった'); src = src.replace(a, `injMul: ${Number(im)},`); }
  const tr = opt('--trait', ''); if (tr) { const a = "trait: 'fail5',"; if (!src.includes(a)) throw new Error('芯の trait が変わった'); src = src.replace(a, `trait: '${tr}',`); }
  if (mu) { const [n, g] = mu.split(',').map(Number); src = src.replace('mua: Object.freeze({ need: 5, need3a: 4, gain: 1.5, gain1a: 1.6,', `mua: Object.freeze({ need: ${n}, need3a: ${n - 1}, gain: ${g}, gain1a: ${g + 0.1},`); }
  if (args.includes('--mua-plain')) src = src.split("s.aid === 'mua' ? 1.3 : 1").join('1'); // みゅあの特色(遊ぶ・休むでストレス1.3倍減)を外した写し
  const f = path.join(os.tmpdir(), `ax3-core-${process.pid}.js`); fs.writeFileSync(f, src); return f;
};
const SUC = require(coreSrc()).create(depsFor(loadDeps()));
const { engine, catalog } = battleLoad.load();
const GAME = require('./game-fight.js').makeGameFight(catalog);
const K = SUC.KEYS;
const SPECIES = ['Mocchi', 'Golem', 'Tiger', 'Pixie'];
const REAL = { B: { sum: 2600, techs: 4, loy: 70, pop: 40, power: 10000 }, A: { sum: 3400, techs: 6, loy: 80, pop: 55, power: 12500 } };
const teamOf = (rk) => {
  const p = REAL[rk]; const sp = ['Undine', 'Mocchi', 'Golem', 'Pixie', 'Tiger', 'Kyubi'];
  return sp.map((x, i) => { const st = {}; K.forEach((k, j) => { st[k] = Math.round(p.sum / 6 * (0.7 + ((i + j) % 4) * 0.2)); }); return { kind: 'raised', species: x, name: `箱${i + 1}`, stats: st, lv: 30, loy: p.loy, pop: p.pop, techs: SUC.techsOf(x).slice(0, p.techs).map(t => t.id), assists: AT.autoPick(AT.pointsOf(p.power), null) }; });
};

// 1育成。aid … 助手 / mode … 'off' | 'push' | 'smart'
const runOne = (species, rk, aid, mode, seed) => {
  let s = SUC.newRun({ id: `ax3-${species}-${rk}-${seed}`, species, aid, team: teamOf(rk), aidBondLv: 3, ...(mode !== 'off' && mode !== 'smart0' ? { aidSkill3: true } : {}) });
  let r = (seed * 2654435761 + 7) >>> 0; const rnd = () => { r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff; };
  let lastUse = null; const out = { used: 0 };
  const fight = () => { const f = GAME.msxR3Fight(engine, SUC, { s, nick: '' }); lastUse = f ? f.use : null; return Boolean(f && f.won); };
  const top3 = SUC.top3Of(s.stats, species);
  let guard = 0;
  while (!s.over && guard++ < 260) {
    if (s.battle) {
      const opps = SUC.opponents(s); const wins = [];
      for (let j = 0; j < opps.length; j++) { const w = fight(); wins.push(w); if (!w) break; }
      s = SUC.settle(s, wins, lastUse).state;
      if (s.mealReady && !s.over) { const o = SUC.mealOpts(s); if (o[0]) s = SUC.meal(s, o[0]).state; }
      continue;
    }
    if (SUC.storyDue(s) !== null) s = SUC.storyStep(s, rnd() < 0.5 ? 'a' : 'b').state;
    const vw = SUC.peek(s); let a;
    // いちばん人の多いトレーニングの札(同じなら育てる子の得意の順)
    const best = () => K.map(k => ({ k, c: vw.cards[`train:${k}`] })).sort((p, q) => (q.c.members.length - p.c.members.length) || (top3.indexOf(q.k) < 0 ? -1 : 3 - top3.indexOf(q.k)) - (top3.indexOf(p.k) < 0 ? -1 : 3 - top3.indexOf(p.k)))[0].k;
    const usual = () => (rnd() < 0.6 ? best() : top3[Math.floor(rnd() * 3)]);
    if (vw.can.includes('cond')) a = { kind: 'cond' };
    else if (vw.can.includes('retry')) a = { kind: 'retry' };
    else if (vw.can.includes('clinic')) a = { kind: 'clinic' };
    else {
      const frac = s.hp / s.hpMax; const cup = vw.cups.find(c => c.entry.ok);
      const can = SUC.ax3Can(s);
      const use = mode === 'smart'; const sm = mode === 'smart' || mode === 'smart0';
      if (sm && aid === 'kiki') {
        if (use && can && can.ok) a = { kind: 'train', stat: best(), ax: true };
        else if (use && (frac < 0.35 || (s.hp < can.line && s.hp + s.hpMax * 0.7 >= can.line && frac < 0.6))) a = { kind: 'rest' };
        else if (frac < 0.35) a = { kind: 'rest' };
        else if (s.stress >= 60) a = { kind: 'play' };
        else a = { kind: 'train', stat: usual() };
      } else if (sm && aid === 'mua') {
        if (frac < 0.35) a = { kind: 'rest' };
        else if (use && can && can.ok) a = { kind: 'train', stat: best(), ax: true };
        else if (s.stress >= 35 && s.stress < 60) a = { kind: 'play' };
        else if (s.stress >= 60) a = { kind: 'play' };
        else a = { kind: 'train', stat: usual() };
      } else {
        if (frac < 0.35) a = { kind: 'rest' };
        else if (s.stress >= 60) a = { kind: 'play' };
        else if (cup && rnd() < 0.15) a = { kind: 'cup', id: cup.id };
        else a = { kind: 'train', stat: usual(), ...(mode === 'push' && can && can.ok ? { ax: true } : {}) };
      }
    }
    let x = SUC.act(s, a); if (!x.out.ok) x = SUC.act(s, { kind: 'rest' }); s = x.state;
    if (x.out.ax) out.used += 1;
    if (s.last && ['train', 'shugyo'].includes(s.last.kind)) s = SUC.react(s, SUC.reactOf(s) ? 'praise' : null).state;
    if (SUC.issaComes(s)) s = SUC.issa(s, 'none').state;
    s = SUC.endTurn(s).state;
  }
  s = SUC.autoPts(s).state;
  const e = SUC.evaluate(s);
  return { power: e.power, used: out.used, sum: K.reduce((t, k) => t + s.stats[k], 0) };
};

const avg = (a) => a.reduce((t, x) => t + x, 0) / Math.max(1, a.length);
const rows = [];
const cell = (aid, mode) => {
  const p = []; const u = []; const sm = [];
  for (const rk of ['B', 'A']) for (const sp of SPECIES) for (let i = 0; i < RUNS; i++) { const x = runOne(sp, rk, aid, mode, i + 1); p.push(x.power); u.push(x.used); sm.push(x.sum); }
  return { power: avg(p), used: avg(u), sum: avg(sm) };
};
const base = {};
const AIDS = opt('--aid', 'mua,kiki,atsu').split(',');
for (const aid of AIDS) {
  base[aid] = cell(aid, 'off');
  rows.push({ aid, mode: '切', ...base[aid] });
  if (aid === 'atsu') continue;
  for (const [m, name] of [['push', '回す'], ['smart0', '上手の育て方・仕組みなし'], ['smart', '上手']]) rows.push({ aid, mode: name, ...cell(aid, m) });
}
const ref = (base.mua || base[AIDS[0]]).power;
console.log(`モンサク β3 助手の独自の仕組みの試算(${RUNS}育成 × 種${SPECIES.length} × 編成2種)`);
console.log('助手   遊び方   平均の総合力   その助手の切との差   みゅあ(切)との差   使った回数');
rows.forEach(x => {
  const d = (x.power / base[x.aid].power - 1) * 100; const dm = (x.power / ref - 1) * 100;
  console.log(`${x.aid.padEnd(6)} ${x.mode.padEnd(6)} ${Math.round(x.power).toLocaleString().padStart(10)}   ${(d >= 0 ? '+' : '') + d.toFixed(1)}%`.padEnd(48) + `   ${(dm >= 0 ? '+' : '') + dm.toFixed(1)}%      ${x.used.toFixed(1)}   能力の合計 ${Math.round(x.sum)}`);
});
