#!/usr/bin/env node
// あつ流アレンジ(β3・r1204-008)の強さの試算。計算の芯だけで、同じ育成を「使わない/回すだけ/上手」の3通りで回して総合力を比べる。
//   node tools/success/monsuc-atsu-arrange-sim.js                 … 編成3種 × 既定 40回ずつ
//   node tools/success/monsuc-atsu-arrange-sim.js --runs 80 --shares 1,0.45,0.25
// 行動の選び方(3通りとも同じ): 体力が45%未満なら休む・それ以外は人のいちばん多い札でトレーニング・大会は全部勝ったことにする(試合は回さない)。
//   使わない … 入れ替えなし
//   回すだけ … はじめの3回のトレーニングで、すぐ入れ替える(育てる子の素質の高い順の3つ)
//   上手     … 4人以上の札、またはプロ期以降の3人以上の札を待って使う。行き先は「上限に届いていない能力」のうち素質の高い順の3つ。
//              約束の1枚(3話で a)では来ていない子を1人呼ぶ。最後の期に入っても残っていれば、いちばん大きい札で使い切る
// 3話の選択は a(約束)と b を半分ずつ。助手のほかの効き目(みゅあ・ききの仕組み)は入れていない(あつだけの差を見る)
'use strict';
const path = require('path');
const L = require('./load');
const { boxSeed } = require('./monsuc-play10.js');

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
const RUNS = Math.max(1, Number(opt('--runs', 40)) || 40);
const SHARES = opt('--shares', '');

// 割合を試すときは芯の文字を置き換えた写しで作る(本物のファイルは書き換えない)
const makeSUC = () => {
  if (!SHARES) return L.load().SUC;
  const fs = require('fs'); const os = require('os');
  const src = fs.readFileSync(L.CORE, 'utf8');
  const from = 'shares: Object.freeze([1, 0.45, 0.25])';
  if (!src.includes(from)) throw new Error('ARRANGE の割合が見つからない(芯が変わったら直す)');
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'arr-sim-')), 'core.js');
  fs.writeFileSync(tmp, src.replace(from, `shares: Object.freeze([${SHARES}])`));
  return require(tmp).create(L.depsFor(L.loadDeps()));
};
const SUC = makeSUC();
const K = ['life', 'pow', 'wise', 'hit', 'eva', 'tough'];
const teamOf = (tk) => boxSeed(tk).mons.slice(0, 6).map(m => ({ kind: 'raised', species: m.species, name: m.nick, stats: m.st, techs: m.techs }));
const SPECIES = ['Golem', 'Tiger', 'Pixie', 'Mocchi', 'Kyubi'];

const runOne = (tk, species, seed, mode) => {
  const id = `arr-${tk}-${species}-${seed}`;
  let s = SUC.newRun({ id, species, aid: 'atsu', team: teamOf(tk), aidBondLv: 1, ...(mode === 'none' ? {} : { atsuArrange3: true }) });
  const capOf = (k) => (typeof SUC.statCapOf === 'function' ? SUC.statCapOf(s, k) : 999);
  const best3 = (skipCapped) => {
    // 素質の高い順(1回あたりの伸びの見込みで比べる): 主に置いたときの伸びが大きい順
    const g = (k) => { const p = SUC.preview(s, { kind: 'train', stat: 'pow', arr: [k, ...K.filter(x => x !== k).slice(0, 2)] }); return p ? p.gain[k] || 0 : 0; };
    let ks = K.slice().sort((a, b) => g(b) - g(a));
    if (skipCapped) { const open = ks.filter(k => s.stats[k] < capOf(k) - 5); if (open.length >= 3) ks = open; }
    return ks.slice(0, 3);
  };
  let trained = 0; let g = 0; let used = 0;
  while (!s.over && g++ < 300) {
    if (s.battle) { const o = SUC.opponents(s); s = SUC.settle(s, o.map(() => true)).state; if (s.mealReady && !s.over) { const m = SUC.mealOpts(s); if (m[0]) s = SUC.meal(s, m[0]).state; } continue; }
    if (SUC.storyDue(s) !== null) s = SUC.storyStep(s, seed % 2 === 0 ? 'a' : 'b').state;
    const v = SUC.peek(s); let a;
    if (v.can.includes('cond')) a = { kind: 'cond' };
    else if (v.can.includes('retry')) a = { kind: 'retry' };
    else if (v.can.includes('clinic')) a = { kind: 'clinic' };
    else if (s.hp / s.hpMax < 0.45) a = { kind: 'rest' };
    else {
      const cs = Object.values(v.cards).filter(c => c.kind === 'train').sort((x, y) => y.members.length - x.members.length || y.mult - x.mult);
      const c = cs[0]; a = { kind: 'train', stat: c.stat };
      const left = SUC.arrLeft(s);
      if (left > 0) {
        const late = v.period.key === 'pro' || v.period.key === 'final';
        if (mode === 'rush' && trained < 3) a.arr = best3(false);
        if (mode === 'skill' && (c.members.length >= 4 || (late && c.members.length >= 3) || (v.period.key === 'final' && v.period.left <= left))) {
          a.arr = best3(true);
          if (SUC.arrCallOk(s)) { const out = s.team.map((_, i) => i).filter(i => !c.members.includes(i)); if (out.length) a.call = out[0]; }
        }
      }
      trained += 1;
    }
    let x = SUC.act(s, a); if (!x.out.ok) x = SUC.act(s, { kind: 'rest' }); if (x.out.arrange) used += 1; s = x.state;
    if (SUC.issaComes(s)) s = SUC.issa(s, 'none').state;
    s = SUC.endTurn(s).state;
  }
  return { power: SUC.evaluate(s).power, used };
};

const avg = (a) => a.reduce((p, q) => p + q, 0) / Math.max(1, a.length);
console.log(`あつ流アレンジの試算(${RUNS}回ずつ・割合 ${SHARES || '1,0.45,0.25'})`);
console.log('編成|使わない|回すだけ|上手|回すだけの差|上手の差|上手の使った回数');
const all = { none: [], rush: [], skill: [] };
for (const tk of ['box-low', 'box-mid', 'box-high']) {
  const r = { none: [], rush: [], skill: [] }; const used = [];
  for (let i = 0; i < RUNS; i++) {
    const sp = SPECIES[i % SPECIES.length];
    for (const m of ['none', 'rush', 'skill']) { const o = runOne(tk, sp, i, m); r[m].push(o.power); all[m].push(o.power); if (m === 'skill') used.push(o.used); }
  }
  const n = avg(r.none); const pct = (x) => `${((avg(x) / n - 1) * 100).toFixed(1)}%`;
  console.log(`${tk}|${Math.round(n)}|${Math.round(avg(r.rush))}|${Math.round(avg(r.skill))}|${pct(r.rush)}|${pct(r.skill)}|${avg(used).toFixed(1)}`);
}
const n = avg(all.none);
console.log(`全体|${Math.round(n)}|${Math.round(avg(all.rush))}|${Math.round(avg(all.skill))}|${((avg(all.rush) / n - 1) * 100).toFixed(1)}%|${((avg(all.skill) / n - 1) * 100).toFixed(1)}%|`);
