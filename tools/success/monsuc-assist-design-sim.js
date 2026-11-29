#!/usr/bin/env node
// モンサク「アシモン(編成の子)の能力が次の子へ効く仕組み」の作り直し案を並べて比べる試算(r1126-109 追記4・追記6)。2026-11-29 クラフト
//   node tools/success/monsuc-assist-design-sim.js                         … 全部の案 × 回すだけの人/工夫する人 × 6人 × 100回
//   node tools/success/monsuc-assist-design-sim.js --variant now,C --players 4 --runs 60
//   node tools/success/monsuc-assist-design-sim.js --json <出力先>
// 案は芯の写し(作業用の一時ファイル)で試す。本物の芯は書き換えない。効く3か所(①上限アップ ②能力の補正 ③はじめの能力)で、
// 編成の子の能力 v を「案の関数 E(場所, v, 能力, その子)」に通した値で数える。
// プレイヤーは2つ:
//   回すだけの人(naive) … 毎回、ボックスの総合力の高い順に(種がなるべくばらばらな)6体
//   工夫する人(clever) … 毎回、その案のもとで「育てる子の得意な3能力の上限 + 補正」がいちばん大きくなる6体を、ボックスから1体ずつ選んで組む
// 流れは monsuc-over-mul-sim.js と同じ(はじめのボックスは real-S・育てた子はすぐボックスへ・本番の試合 msxR3Fight・引退はおまかせ)。
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { ROOT, CORE, loadDeps, depsFor } = require('./load');
const battleLoad = require('../masmon-battle/load.js');
const { playRun, K } = require('./monsuc-play-run');

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
const PLAYERS = Math.max(1, Number(opt('--players', 6)) || 6);
const RUNS = Math.max(1, Number(opt('--runs', 100)) || 100);
const STEP = Math.max(1, Number(opt('--step', 10)) || 10);
const JSON_OUT = opt('--json', '');

// ---- 芯の写し: 3か所を globalThis.__MSX_E へ通す ----
const rep = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`芯に元の文字が1つだけ無い: ${a.slice(0, 70)}`); return s.replace(a, b); };
let src = fs.readFileSync(CORE, 'utf8');
src = rep(src, 'r2(fitEff(stats[k], k, fit) / 40 * POS_COEF[i]', "r2(globalThis.__MSX_E('bonus', stats[k], k, o) / 40 * POS_COEF[i]");
src = rep(src, 'v: Math.floor(fitEff(stats[top[0]], top[0], fit) / START_STAT_DIV) }', "v: Math.floor(globalThis.__MSX_E('start', stats[top[0]], top[0], o) / START_STAT_DIV) }");
src = rep(src, 'Math.floor(fitEff(num(m.stats[k]), k, fit) * rate + 1e-9)', "Math.floor(globalThis.__MSX_E('cap', num(m.stats[k]), k, m.__src) * rate + 1e-9)");
src = rep(src, "      return {\n        ...(so ? { none:", "      return {\n        __src: { __uses: o.__uses, __gen: o.__gen, __dan: o.__dan },\n        ...(so ? { none:");
const TMP = fs.mkdtempSync(path.join(process.env.SCRATCH || os.tmpdir(), 'monsuc-design-'));
const f = path.join(TMP, 'core.js'); fs.writeFileSync(f, src);
globalThis.__MSX_E = (ch, v) => v;
const SUC = require(f).create(depsFor(loadDeps()));
const AT = require(path.join(ROOT, 'monster-hero', 'data', 'monhero-success-assist.js'));
const { engine, catalog } = battleLoad.load();
const GAME = require('./game-fight.js').makeGameFight(catalog);
const fight = (s) => GAME.msxR3Fight(engine, SUC, { s, nick: '' });

// ---- 案 ----
const CTX = { apt: [] }; // 育てる子の得意な3能力(種の素質の上位3つ)
const over = (v) => Math.max(0, v - 999); const under = (v) => Math.min(v, 999);
const VARIANTS = {
  now: { name: '今のまま', E: (ch, v) => v },
  o05: { name: '999超え 0.5倍(前の本命)', E: (ch, v) => under(v) + over(v) * 0.5 },
  rate10: { name: '上限へ効く割合を 20%→10%', E: (ch, v) => (ch === 'cap' ? v * 0.5 : v) },
  gen: { name: '代を重ねるほど細る(999超えの分 ×0.75^代)', E: (ch, v, k, o) => under(v) + over(v) * Math.pow(0.75, (o && o.__gen) || 0) },
  reuse: { name: '使い回すと薄れる(999超えの分 ×0.6^使った回数)', E: (ch, v, k, o) => under(v) + over(v) * Math.pow(0.6, (o && o.__uses) || 0) },
  aptm: { name: '相性: 育てる子の得意な能力だけ999超えが効く(ほかは ×0.2)', E: (ch, v, k) => under(v) + over(v) * (CTX.apt.includes(k) ? 1 : 0.2) },
  aptm0: { name: '相性(厳しめ): 得意が合わない能力の999超えは効かない', E: (ch, v, k) => under(v) + (CTX.apt.includes(k) ? over(v) : 0) },
  comboSoft: { name: '相性 + ゆるく薄れる(×0.85^使った回数)', E: (ch, v, k, o) => under(v) + over(v) * (CTX.apt.includes(k) ? 1 : 0.2) * Math.pow(0.85, (o && o.__uses) || 0) },
  fit90: { name: '相性(厳しめ)+ 薄れ ×0.90', E: (ch, v, k, o) => under(v) + (CTX.apt.includes(k) ? over(v) : 0) * Math.pow(0.90, (o && o.__uses) || 0) },
  fit93: { name: '相性(厳しめ)+ 薄れ ×0.93', E: (ch, v, k, o) => under(v) + (CTX.apt.includes(k) ? over(v) : 0) * Math.pow(0.93, (o && o.__uses) || 0) },
  fit95: { name: '相性(厳しめ)+ 薄れ ×0.95', E: (ch, v, k, o) => under(v) + (CTX.apt.includes(k) ? over(v) : 0) * Math.pow(0.95, (o && o.__uses) || 0) },
  fit85: { name: '相性(厳しめ)・合ったときの効き ×0.85', E: (ch, v, k) => under(v) + (CTX.apt.includes(k) ? over(v) * 0.85 : 0) },
  fit90m: { name: '相性(厳しめ)・合ったときの効き ×0.9', E: (ch, v, k) => under(v) + (CTX.apt.includes(k) ? over(v) * 0.9 : 0) },
  apt2: { name: '相性(厳しめ)・得意は2つ', aptN: 2, E: (ch, v, k) => under(v) + (CTX.apt.includes(k) ? over(v) : 0) },
  apt2b: { name: '相性(厳しめ)・得意は2つ・合ったら ×1.2', aptN: 2, E: (ch, v, k) => under(v) + (CTX.apt.includes(k) ? over(v) * 1.2 : 0) },
  // 根本案「得意の段」: 能力の数値は上限へ効かせない(999 までは今のまま)。上限は相性の合う子の段で決まる(段1つ = 999 × 10%)。
  //   段は子から子へ受け継ぐ(編成でいちばん高い段)。育てた子がその能力で上限の 95% に届いたら +1。1回に1つずつしか上がらない(一直線で伸びる)
  dan: { name: '根本案「得意の段」(数値でなく段を受け継ぐ)', E: (ch, v, k, o) => {
    if (ch !== 'cap') return under(v);
    const d = (o && o.__dan && o.__dan[k]) || 0; return CTX.apt.includes(k) && d > 0 ? under(v) + 999 * 0.1 * d / 0.2 : under(v);
  }, child: (child, r, team) => {
    child.__dan = {}; K.forEach(k => { const inh = Math.max(0, ...team.map(m => (m.__dan && m.__dan[k]) || 0)); const reach = r.s.cap && r.s.stats[k] >= r.s.cap[k] * 0.95 && r.s.cap[k] > 999 * 0.95 ? 1 : 0; child.__dan[k] = inh + (CTX.apt.includes(k) ? Math.max(reach, inh === 0 && r.s.stats[k] >= 950 ? 1 : 0) : 0); });
  } },
  combo: { name: '相性 + 使い回すと薄れる', E: (ch, v, k, o) => under(v) + over(v) * (CTX.apt.includes(k) ? 1 : 0.2) * Math.pow(0.6, (o && o.__uses) || 0) },
};
const vlist = String(opt('--variant', Object.keys(VARIANTS).join(','))).split(',').filter(k => VARIANTS[k]);
const STYLES = [
  { style: { tr: 8, rest: 1, play: 0, shu: 1, cup: 1 }, react: 'praise', pick: 'first', focus: 'ev' },
  { style: { tr: 2, rest: 1, play: 0, shu: 6, cup: 1 }, react: 'praise', pick: 'first', focus: 'ev' },
  { style: { tr: 4, rest: 1, play: 0, shu: 2, cup: 4 }, react: 'praise', pick: 'rand', focus: 'ev' },
  { style: { tr: 5, rest: 2, play: 1, shu: 2, cup: 2 }, react: 'praise', pick: 'first', focus: 'ev' },
];
const SP = ['Undine', 'Mocchi', 'Golem', 'Pixie', 'Tiger', 'Kyubi'];
const realS = () => SP.map((x, i) => { const st = {}; K.forEach((k, j) => { st[k] = Math.round(4300 / 6 * (0.7 + ((i + j) % 4) * 0.2)); }); return { kind: 'raised', species: x, name: `箱${i + 1}`, stats: st, lv: 30, loy: 85, pop: 70, techs: SUC.techsOf(x).slice(0, 8).map(t => t.id), assists: AT.autoPick(AT.pointsOf(14500)).picks, __gen: 0, __uses: 0 }; });
const strip = (m) => { const { __p, ...x } = m; return x; };
const powOf = (m) => { try { return SUC.memberOf(m).power || 0; } catch (e) { return 0; } };
const naiveTeam = (box, species) => {
  const ranked = box.slice().sort((a, b) => b.__p - a.__p); const out = []; const used = new Set();
  for (const m of ranked) { if (out.length >= 6) break; if (m.species === species || used.has(m.species)) continue; out.push(m); used.add(m.species); }
  for (const m of ranked) { if (out.length >= 6) break; if (!out.includes(m) && m.species !== species) out.push(m); }
  return out;
};
// 工夫する人: 候補(総合力の上位 18 + 使った回数の少ない上位 6)から、点が最も上がる子を1体ずつ足す
const scoreOf = (species, team) => {
  const s = SUC.newRun({ id: 'peek', species, team: team.map(strip) });
  return CTX.apt.reduce((t, k) => t + s.cap[k] * 1 + s.team.reduce((a, m) => a + (m.bonus[k] || 0), 0) * 8 + s.stats[k] * 2, 0);
};
const cleverTeam = (box, species) => {
  const pool0 = box.filter(m => m.species !== species);
  const byP = pool0.slice().sort((a, b) => b.__p - a.__p).slice(0, 18);
  const byFresh = pool0.slice().sort((a, b) => (a.__uses - b.__uses) || (b.__p - a.__p)).slice(0, 6);
  const pool = [...new Set([...byP, ...byFresh])]; const team = [];
  while (team.length < 6 && pool.length) {
    let best = null, bv = -Infinity;
    for (const m of pool) { if (team.includes(m)) continue; const v = scoreOf(species, [...team, m]); if (v > bv) { bv = v; best = m; } }
    if (!best) break; team.push(best);
  }
  return team;
};
const childOf = (r, team) => {
  const s = r.s; const ev = r.ev;
  const m = { kind: 'raised', species: s.species, name: s.species, stats: { ...s.stats }, lv: ev.lv, loy: ev.loyal, pop: ev.pop, techs: (s.techs || []).slice(), masteries: (s.techs || []).map(t => (s.mastery && s.mastery[t]) || 0),
    assists: AT.autoPick(AT.pointsOf(ev.power), s.hints).picks, __gen: 1 + Math.max(0, ...team.map(x => x.__gen || 0)), __uses: 0 };
  m.__p = powOf(m); return m;
};
const q = (a, p) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(b.length * p))] : 0; };
const fmt = (n) => Math.round(n).toLocaleString('en-US');

const rows = []; const t0 = Date.now();
for (const vk of vlist) {
  globalThis.__MSX_E = VARIANTS[vk].E;
  for (const who of ['naive', 'clever']) {
    for (let p = 0; p < PLAYERS; p++) {
      const st = STYLES[p % STYLES.length];
      const box = realS().map(m => ({ ...m, __p: powOf(m) }));
      for (let i = 0; i < RUNS; i++) {
        const species = SP[(i + p) % SP.length];
        CTX.apt = SUC.memberOf({ kind: 'base', species }).top.slice(0, VARIANTS[vk].aptN || 3);
        const team = who === 'clever' ? cleverTeam(box, species) : naiveTeam(box, species);
        const r = playRun(SUC, { id: `dz-${p}-${i}`, species, team: team.map(strip), ...st, seed: 1000 * p + i + 1, fight });
        team.forEach(m => { m.__uses += 1; });
        const child = childOf(r, team); if (VARIANTS[vk].child) VARIANTS[vk].child(child, r, team); box.push(child);
        rows.push({ v: vk, who, player: p, run: i + 1, power: r.ev.power, top: Math.max(...K.map(k => r.s.stats[k])), cap: Math.max(...K.map(k => r.s.cap[k])), wins: r.wins, losses: r.losses, gen: child.__gen, uses: team.reduce((a, m) => a + m.__uses - 1, 0) / Math.max(1, team.length) });
      }
    }
    process.stderr.write(`  ${VARIANTS[vk].name} / ${who} 済み(${Math.round((Date.now() - t0) / 1000)}秒)\n`);
  }
}

const med = (v, who, a, b) => q(rows.filter(x => x.v === v && x.who === who && x.run >= a && x.run <= b).map(x => x.power), 0.5);
const p90 = (v, who, a, b) => q(rows.filter(x => x.v === v && x.who === who && x.run >= a && x.run <= b).map(x => x.power), 0.9);
const out = [];
out.push(`# アシモンの効き方の案 ${PLAYERS}人 × ${RUNS}回 × 2種類のプレイヤー(${Math.round((Date.now() - t0) / 1000)}秒)\n`);
out.push('## まとめ(総合力の中央。かっこは上位1割)\n');
const last = [Math.max(1, RUNS - STEP + 1), RUNS];
out.push(`| 案 | 1回目 | 回すだけ 21〜30 | 回すだけ ${last[0]}〜${last[1]} | 工夫 21〜30 | 工夫 ${last[0]}〜${last[1]} | 工夫の差(${last[0]}〜${last[1]}) | 回すだけの伸び(${last[0]}〜${last[1]} ÷ 1〜10) |`);
out.push('|---|---|---|---|---|---|---|---|');
for (const vk of vlist) {
  const r1 = q(rows.filter(x => x.v === vk && x.who === 'naive' && x.run === 1).map(x => x.power), 0.5);
  const n1 = med(vk, 'naive', 1, 10); const nL = med(vk, 'naive', ...last); const cL = med(vk, 'clever', ...last);
  out.push(`| ${VARIANTS[vk].name} | ${fmt(r1)} | ${fmt(med(vk, 'naive', 21, 30))} | ${fmt(nL)}(${fmt(p90(vk, 'naive', ...last))}) | ${fmt(med(vk, 'clever', 21, 30))} | ${fmt(cL)}(${fmt(p90(vk, 'clever', ...last))}) | ${((cL / nL - 1) * 100).toFixed(0)}% | ×${(nL / n1).toFixed(2)} |`);
}
for (const vk of vlist) {
  out.push(`\n### ${VARIANTS[vk].name}(${vk})\n`);
  out.push('| 回 | 回すだけ 中央(上位1割) | 工夫 中央(上位1割) | 工夫の差 | いちばん高い能力の中央 回すだけ / 工夫 | 上限の中央 回すだけ / 工夫 | 勝率 回すだけ / 工夫 |');
  out.push('|---|---|---|---|---|---|---|');
  for (let a = 1; a <= RUNS; a += STEP) {
    const b = Math.min(RUNS, a + STEP - 1);
    const sel = (who) => rows.filter(x => x.v === vk && x.who === who && x.run >= a && x.run <= b);
    const wr = (r) => { const w = r.reduce((t, x) => t + x.wins, 0); const l = r.reduce((t, x) => t + x.losses, 0); return (w / Math.max(1, w + l) * 100).toFixed(0) + '%'; };
    const n = sel('naive'), c = sel('clever');
    out.push(`| ${a}〜${b} | ${fmt(q(n.map(x => x.power), 0.5))}(${fmt(q(n.map(x => x.power), 0.9))}) | ${fmt(q(c.map(x => x.power), 0.5))}(${fmt(q(c.map(x => x.power), 0.9))}) | ${((q(c.map(x => x.power), 0.5) / q(n.map(x => x.power), 0.5) - 1) * 100).toFixed(0)}% | ${fmt(q(n.map(x => x.top), 0.5))} / ${fmt(q(c.map(x => x.top), 0.5))} | ${fmt(q(n.map(x => x.cap), 0.5))} / ${fmt(q(c.map(x => x.cap), 0.5))} | ${wr(n)} / ${wr(c)} |`);
  }
}
console.log(out.join('\n'));
if (JSON_OUT) fs.writeFileSync(JSON_OUT, rows.map(r => JSON.stringify(r)).join('\n') + '\n');
