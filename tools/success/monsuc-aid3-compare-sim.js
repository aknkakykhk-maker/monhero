#!/usr/bin/env node
// モンサク β3 の3人の助手(みゅあ・あつ・きき)の強さを、同じ道具で並べる試算(r1204-008・2026-12-04 クラフト)。
//   node tools/success/monsuc-aid3-compare-sim.js                    … 既定 20育成 × 種4つ × 編成2種
//   node tools/success/monsuc-aid3-compare-sim.js --runs 30 --shares 1,0.45,0.25;1,0.6,0.4   … あつ流アレンジの割合の候補もくらべる
// ★芯に みゅあ「キラキラ声援」・きき「一撃入魂」(#8717)と あつ流アレンジ(#8713)の両方が入っていること(どちらか無ければ止める)
// どの助手も同じにそろえる物: 芯・種・編成・乱数の種・ふだんの育て方(人の多い札でトレーニング・体力35%未満は休む・ストレス60以上は遊ぶ・
//   出られる大会に 15%)・試合は本番の msxR3Fight・β3 の共通の印(相性 assistFit・体力のアシスト hpAssist3)は全部の行で入
// くらべる物(助手ごと):
//   切   … 助手の独自の仕組みを切った物(助手のもとからの効き目は残る)
//   回す … 仕組みを入・何も考えずに使う(みゅあ・きき=ボタンが光ったら押す/あつ=はじめの3回のトレーニングですぐ入れ替える)
//   上手 … 仕組みを入・使いどころを選ぶ(みゅあ=ストレス35〜59で遊んでエールをため、人の多い札で声援/きき=体力が足りれば人の多い札で一撃・
//          足りなければ戻るまで休む/あつ=4人以上の札かプロ期以降の3人以上の札で、上限に届いていない素質の高い3能力へ。約束の1枚は来ていない子を呼ぶ)
// 入の印: みゅあ = aidSkill3 + muaHalf(褒めで甘え・恐れ 0.5) / きき = aidSkill3(特色「失敗率 −5」は芯の AX3.kiki.failCut・#8721) / あつ = atsuArrange3
// 案は芯の文字を読み込みの中だけで差し替える(ファイルの写しは作らない・本物の芯は書き換えない)
'use strict';
const fs = require('fs');
const path = require('path');
const Module = require('module');
const { CORE, loadDeps, depsFor } = require('./load');
const battleLoad = require('../masmon-battle/load.js');

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
const RUNS = Math.max(1, Number(opt('--runs', 20)) || 20);
const SHARES = String(opt('--shares', '')).split(';').filter(Boolean);
const ONLY = opt('--aid', 'mua,atsu,kiki').split(',');

const SHARES_SRC = 'shares: Object.freeze([1, 0.45, 0.25])';
const coreOf = (shares) => {
  let src = fs.readFileSync(CORE, 'utf8');
  if (!src.includes('aidSkill3') || !src.includes('atsuArrange3')) throw new Error('芯に声援・一撃(#8717)と あつ流アレンジ(#8713)の両方が入っていない');
  // ききの特色「失敗率 −5」は #8721 で芯に入った(AX3.kiki.failCut・仕組みが入の育成だけ)。入っていなければ止める
  if (!src.includes('AX3.kiki.failCut')) throw new Error('芯に ききの特色「失敗率 −5」(AX3.kiki.failCut・#8721)が無い');
  if (shares) { if (!src.includes(SHARES_SRC)) throw new Error('あつ流アレンジの割合が見つからない'); src = src.replace(SHARES_SRC, `shares: Object.freeze([${shares}])`); }
  const m = new Module(CORE, module); m.filename = CORE; m.paths = Module._nodeModulePaths(path.dirname(CORE)); m._compile(src, CORE);
  return m.exports.create(depsFor(loadDeps()));
};
let SUC = coreOf('');
const { engine, catalog } = battleLoad.load();
const GAME = require('./game-fight.js').makeGameFight(catalog);
const K = ['life', 'pow', 'wise', 'hit', 'eva', 'tough'];
const SPECIES = ['Mocchi', 'Golem', 'Tiger', 'Pixie'];
const REAL = { B: { sum: 2600, techs: 4, loy: 70, pop: 40 }, A: { sum: 3400, techs: 6, loy: 80, pop: 55 } };
// asst … 編成の子に持たせるアシスト(偏りの試算 monsuc-b3-skew-sim.js 用。既定は持たせない = 今までどおり)
const teamOf = (rk, asst) => {
  const p = REAL[rk]; const sp = ['Undine', 'Mocchi', 'Golem', 'Pixie', 'Tiger', 'Kyubi'];
  return sp.map((x, i) => { const st = {}; K.forEach((k, j) => { st[k] = Math.round(p.sum / 6 * (0.7 + ((i + j) % 4) * 0.2)); }); return { kind: 'raised', species: x, name: `箱${i + 1}`, stats: st, lv: 30, loy: p.loy, pop: p.pop, techs: SUC.techsOf(x).slice(0, p.techs).map((t) => t.id), ...(asst ? { assists: asst.map((a) => ({ ...a })) } : {}) }; });
};
const flagsOf = (aid, on) => ({ assistFit: true, hpAssist3: true, ...(on ? (aid === 'atsu' ? { atsuArrange3: true } : aid === 'mua' ? { aidSkill3: true, muaHalf: true } : { aidSkill3: true }) : {}) });

// 1育成。mode … 'off' | 'push' | 'smart'
const runOne = (species, rk, aid, mode, seed, asst) => {
  let s = SUC.newRun({ id: `a3-${species}-${rk}-${seed}`, species, aid, team: teamOf(rk, asst), aidBondLv: 3, ...flagsOf(aid, mode !== 'off') });
  let r = (seed * 2654435761 + 7) >>> 0; const rnd = () => { r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff; };
  let lastUse = null; const out = { used: 0, wins: 0, games: 0, rest: 0 };
  const fight = () => { const f = GAME.msxR3Fight(engine, SUC, { s, nick: '' }); lastUse = f ? f.use : null; out.games += 1; if (f && f.won) out.wins += 1; return Boolean(f && f.won); };
  const top3 = SUC.top3Of(s.stats, species);
  const capOf = (k) => (typeof SUC.statCapOf === 'function' ? SUC.statCapOf(s, k) : 999);
  const best3 = () => { // あつ: 上限に届いていない能力のうち、主に置いたときの伸びが大きい順の3つ
    const g = (k) => { const p = SUC.preview(s, { kind: 'train', stat: 'pow', arr: [k, ...K.filter((x) => x !== k).slice(0, 2)] }); return p && p.gain ? p.gain[k] || 0 : 0; };
    let ks = K.slice().sort((a, b) => g(b) - g(a)); const open = ks.filter((k) => s.stats[k] < capOf(k) - 5); if (open.length >= 3) ks = open; return ks.slice(0, 3);
  };
  let trained = 0; let guard = 0;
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
    const cardsBy = () => K.map((k) => ({ k, c: vw.cards[`train:${k}`] })).sort((p, q) => (q.c.members.length - p.c.members.length) || ((top3.indexOf(q.k) < 0 ? -1 : 3 - top3.indexOf(q.k)) - (top3.indexOf(p.k) < 0 ? -1 : 3 - top3.indexOf(p.k))));
    const best = () => cardsBy()[0].k;
    const usual = () => (rnd() < 0.6 ? best() : top3[Math.floor(rnd() * 3)]);
    if (vw.can.includes('cond')) a = { kind: 'cond' };
    else if (vw.can.includes('retry')) a = { kind: 'retry' };
    else if (vw.can.includes('clinic')) a = { kind: 'clinic' };
    else {
      const frac = s.hp / s.hpMax; const cup = vw.cups.find((c) => c.entry.ok);
      const can = aid !== 'atsu' && typeof SUC.ax3Can === 'function' ? SUC.ax3Can(s) : null;
      if (mode === 'smart' && aid === 'kiki') {
        if (can && can.ok) a = { kind: 'train', stat: best(), ax: true };
        else if (frac < 0.35 || (can && s.hp < can.line && s.hp + s.hpMax * 0.7 >= can.line && frac < 0.6)) a = { kind: 'rest' };
        else if (s.stress >= 60) a = { kind: 'play' };
        else a = { kind: 'train', stat: usual() };
      } else if (mode === 'smart' && aid === 'mua') {
        if (frac < 0.35) a = { kind: 'rest' };
        else if (can && can.ok) a = { kind: 'train', stat: best(), ax: true };
        else if (s.stress >= 35) a = { kind: 'play' };
        else a = { kind: 'train', stat: usual() };
      } else {
        if (frac < 0.35) a = { kind: 'rest' };
        else if (s.stress >= 60) a = { kind: 'play' };
        else if (cup && rnd() < 0.15) a = { kind: 'cup', id: cup.id };
        else a = { kind: 'train', stat: usual(), ...(mode === 'push' && can && can.ok ? { ax: true } : {}) };
      }
      if (a.kind === 'train' && aid === 'atsu' && mode !== 'off' && SUC.arrLeft(s) > 0) {
        const c = vw.cards[`train:${a.stat}`]; const late = vw.period.key === 'pro' || vw.period.key === 'final';
        if (mode === 'push' && trained < 3) a.arr = best3();
        if (mode === 'smart') {
          const big = cardsBy()[0]; // 上手なあつは、いちばん人の多い札を待って使う
          if (big.c.members.length >= 4 || (late && big.c.members.length >= 3) || (vw.period.key === 'final' && vw.period.left <= SUC.arrLeft(s))) {
            a.stat = big.k; a.arr = best3();
            if (SUC.arrCallOk(s)) { const outI = s.team.map((_, i) => i).filter((i) => !big.c.members.includes(i)); if (outI.length) a.call = outI[0]; }
          }
          void c;
        }
      }
      if (a.kind === 'train') trained += 1;
    }
    let x = SUC.act(s, a); if (!x.out.ok) x = SUC.act(s, { kind: 'rest' }); s = x.state;
    if (s.last && s.last.kind === 'rest') out.rest += 1;
    if (x.out.ax || x.out.arrange) out.used += 1;
    if (s.last && ['train', 'shugyo'].includes(s.last.kind)) s = SUC.react(s, SUC.reactOf(s) ? 'praise' : null).state;
    if (SUC.issaComes(s)) s = SUC.issa(s, 'none').state;
    s = SUC.endTurn(s).state;
  }
  s = SUC.autoPts(s).state;
  return { power: SUC.evaluate(s).power, used: out.used, sum: K.reduce((t, k) => t + s.stats[k], 0), win: out.games ? out.wins / out.games : 0, stats: { ...s.stats }, rest: out.rest };
};

const avg = (a) => a.reduce((t, x) => t + x, 0) / Math.max(1, a.length);
const cell = (aid, mode) => {
  const p = []; const u = []; const w = [];
  for (const rk of ['B', 'A']) for (const sp of SPECIES) for (let i = 0; i < RUNS; i++) { const x = runOne(sp, rk, aid, mode, i + 1); p.push(x.power); u.push(x.used); w.push(x.win); }
  return { power: avg(p), used: avg(u), win: avg(w) };
};
module.exports = { runOne, SPECIES, K };
if (require.main !== module) return;
const t0 = Date.now();
const res = {};
for (const aid of ONLY) { res[aid] = {}; for (const m of ['off', 'push', 'smart']) { res[aid][m] = cell(aid, m); process.stderr.write(`  ${aid} ${m} 済み(${Math.round((Date.now() - t0) / 1000)}秒)\n`); } }
const ref = res.mua ? res.mua.off.power : res[ONLY[0]].off.power;
const pct = (x, b) => `${x / b - 1 >= 0 ? '+' : ''}${((x / b - 1) * 100).toFixed(1)}%`;
const fmt = (n) => Math.round(n).toLocaleString('en-US');
console.log(`# モンサク β3 3人の助手を同じ道具で(${RUNS}育成 × 種${SPECIES.length} × 編成2種 = ${RUNS * SPECIES.length * 2}育成ずつ・${Math.round((Date.now() - t0) / 1000)}秒)\n`);
console.log('| 助手 | 切(仕組みなし) | 回す | 上手 | 回すの伸び | 上手の伸び | 上手 ÷ みゅあの切 | 上手の使った回数 | 上手の勝率 |');
console.log('|---|---|---|---|---|---|---|---|---|');
for (const aid of ONLY) {
  const o = res[aid];
  console.log(`| ${aid} | ${fmt(o.off.power)} | ${fmt(o.push.power)} | ${fmt(o.smart.power)} | ${pct(o.push.power, o.off.power)} | ${pct(o.smart.power, o.off.power)} | ${(o.smart.power / ref * 100).toFixed(0)} | ${o.smart.used.toFixed(1)} | ${(o.smart.win * 100).toFixed(0)}% |`);
}
// あつ流アレンジの割合の候補
if (SHARES.length && ONLY.includes('atsu')) {
  console.log('\n## あつ流アレンジの割合の候補(上手・回すの伸びは、あつの切との差)\n');
  console.log('| 割合 | 回す | 上手 | 回すの伸び | 上手の伸び | 上手 ÷ みゅあの切 |');
  console.log('|---|---|---|---|---|---|');
  for (const sh of SHARES) {
    SUC = coreOf(sh); const push = cell('atsu', 'push'); const smart = cell('atsu', 'smart');
    console.log(`| ${sh} | ${fmt(push.power)} | ${fmt(smart.power)} | ${pct(push.power, res.atsu.off.power)} | ${pct(smart.power, res.atsu.off.power)} | ${(smart.power / ref * 100).toFixed(0)} |`);
    process.stderr.write(`  割合 ${sh} 済み\n`);
  }
}
