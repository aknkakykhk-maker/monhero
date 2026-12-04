// モンサク β3 で「アシモンによる上限アップ」がどれだけ効いているかを、周回を重ねて測る試算(追跡表 r1204-003 追記8・2026-12-04 クラフト)
//   node tools/success/monsuc-cap-inflation-sim.js                           … 全部の案 × 回すだけの人/工夫する人 × 4人 × 120回
//   node tools/success/monsuc-cap-inflation-sim.js --variant pub,b3 --players 2 --runs 30 --start strong
//   オプション: --start realS(育て終えた子らしい6体から・既定)/ strong(1つの能力が 10,000 前後の6体から)/ --json <出力先>
// 社長「アシモンの影響での上限アップ割合が高すぎた。いま作ってる人で 10000 とか異常に伸びてた」
// 案は芯の文字を読み込みの中だけで差し替える(ファイルの写しは作らない・本物の芯は書き換えない)。
//   pub   … 今の公開版(β3 の印なし)
//   b3    … 今の β3: 相性(厳しめ)×0.85(上限アップ・能力の補正・はじめの能力・修行の編成の分 #8696)+ 体力のアシスト β3(#8691)
//   b3m75 … β3 で、合ったときの効きを ×0.85 → ×0.75
//   b3m60 … β3 で、合ったときの効きを ×0.85 → ×0.6
//   b3log … β3 で、999 を超えた分を「曲線」で数える: 3000 × ln(1 + 0.85 × 超えた分 / 3000)。天井は無い(いくらでも増えるが、増え方がゆるくなる)
//   b3cap … β3 で、上限アップの割合だけを 20% → 12%(能力の補正・はじめの能力・修行はそのまま)
// 流れ(monsuc-assist-design-sim.js と同じ): はじめのボックスから、毎回 6体を編成にして46ターン育て、育てた子をすぐボックスへ入れて次へ。
//   回すだけの人 = ボックスの総合力の高い順(種はなるべくばらばら)/ 工夫する人 = 育てる子の得意な3能力の上限・補正・はじめの能力がいちばん大きくなる6体
'use strict';
const fs = require('fs');
const path = require('path');
const Module = require('module');
const { ROOT, CORE, loadDeps, depsFor } = require('./load');
const { playRun, K } = require('./monsuc-play-run');
const battleLoad = require('../masmon-battle/load.js');

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const PLAYERS = Math.max(1, Number(opt('--players', 4)) || 4);
const RUNS = Math.max(1, Number(opt('--runs', 120)) || 120);
const START = opt('--start', 'realS');
const JSON_OUT = opt('--json', '');

const rep = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`芯に元の文字が1つだけ無い: ${a.slice(0, 70)}`); return s.replace(a, b); };
let src = fs.readFileSync(CORE, 'utf8');
src = rep(src, '(fit.apt.includes(k) ? (v - FIT_AT) * FIT_MUL : 0)', '(fit.apt.includes(k) ? globalThis.__MSX_FE(v - FIT_AT, fit.apt.indexOf(k), FIT_MUL) : 0)'); // 2つ目は得意の何番目か(0〜2)
src = rep(src, 'const rate = capRateOf(t);', 'const rate = capRateOf(t) * (fit ? globalThis.__MSX_CAPR : 1);');
const m = new Module(CORE, module); m.filename = CORE; m.paths = Module._nodeModulePaths(path.dirname(CORE)); m._compile(src, CORE);
const SUC0 = m.exports.create(depsFor(loadDeps()));
const AT = require(path.join(ROOT, 'monster-hero', 'data', 'monhero-success-assist.js'));
const { engine, catalog } = battleLoad.load();
const GAME = require('./game-fight.js').makeGameFight(catalog);

const VARIANTS = {
  pub: { name: '今の公開版', b3: false, fe: (x) => x * 0.85, capr: 1 },
  b3: { name: '今の β3(芯の FIT_MUL)', b3: true, fe: (x, i, m) => x * m, capr: 1 },
  b3m75: { name: 'β3・合ったときの効き ×0.75', b3: true, fe: (x) => x * 0.75, capr: 1 },
  b3m60: { name: 'β3・合ったときの効き ×0.6', b3: true, fe: (x) => x * 0.6, capr: 1 },
  b3log: { name: 'β3・超えた分を曲線で(3000×ln(1+0.85x/3000))', b3: true, fe: (x) => 3000 * Math.log(1 + 0.85 * x / 3000), capr: 1 },
  b3cap: { name: 'β3・上限アップの割合 20%→12%', b3: true, fe: (x) => x * 0.85, capr: 0.6 },
  // ---- 下げつつ伸び続ける案(r1204-003 追記・社長「もっと下げたい。でも、やればやるほど強くなるのは変えたくない。上振れも必要」) ----
  b3m80: { name: 'β3・合ったときの効き ×0.8', b3: true, fe: (x) => x * 0.8, capr: 1 },
  b3m70: { name: 'β3・合ったときの効き ×0.7', b3: true, fe: (x) => x * 0.7, capr: 1 },
  b3top: { name: 'β3・得意1位にぴったり ×0.85/2・3位は ×0.55', b3: true, fe: (x, i) => x * (i === 0 ? 0.85 : 0.55), capr: 1 },
  b3sqrt: { name: 'β3・超えた分をゆるい右肩上がりに(0.85x÷√(1+x/3000))', b3: true, fe: (x) => 0.85 * x / Math.sqrt(1 + x / 3000), capr: 1 },
};
let V = VARIANTS.b3;
globalThis.__MSX_FE = (x, i, m) => V.fe(x, i, m); globalThis.__MSX_CAPR = 1;
const SUC = { ...SUC0, newRun: (o) => SUC0.newRun({ ...o, ...(V.b3 ? { assistFit: true, hpAssist3: true } : {}) }) };
const fight = (s) => GAME.msxR3Fight(engine, SUC, { s, nick: '' });

const STYLES = [
  { style: { tr: 8, rest: 1, play: 0, shu: 1, cup: 1 }, react: 'praise', pick: 'first', focus: 'ev' },
  { style: { tr: 2, rest: 1, play: 0, shu: 6, cup: 1 }, react: 'praise', pick: 'first', focus: 'ev' },
  { style: { tr: 4, rest: 1, play: 0, shu: 2, cup: 4 }, react: 'praise', pick: 'rand', focus: 'ev' },
  { style: { tr: 5, rest: 2, play: 1, shu: 2, cup: 2 }, react: 'praise', pick: 'first', focus: 'ev' },
];
const SP = ['Undine', 'Mocchi', 'Golem', 'Pixie', 'Tiger', 'Kyubi'];
// はじめのボックス: realS = 能力の合計 4,300(1つ 700 前後)/ strong = 1つの能力が 10,000 前後(合計 4万台)の6体
const startBox = () => SP.map((x, i) => {
  const sum = START === 'strong' ? 46000 : 4300; const st = {}; K.forEach((k, j) => { st[k] = Math.round(sum / 6 * (0.7 + ((i + j) % 4) * 0.2)); });
  return { kind: 'raised', species: x, name: `箱${i + 1}`, stats: st, lv: 30, loy: 85, pop: 70, techs: SUC.techsOf(x).slice(0, 8).map((t) => t.id), assists: AT.autoPick(AT.pointsOf(START === 'strong' ? 150000 : 14500)).picks, __uses: 0 };
});
const strip = (o) => { const { __p, __uses, ...x } = o; return x; };
const powOf = (o) => { try { return SUC.memberOf(o).power || 0; } catch (e) { return 0; } };
let APT = [];
const naiveTeam = (box, species) => {
  const ranked = box.slice().sort((a, b) => b.__p - a.__p); const out = []; const used = new Set();
  for (const x of ranked) { if (out.length >= 6) break; if (x.species === species || used.has(x.species)) continue; out.push(x); used.add(x.species); }
  for (const x of ranked) { if (out.length >= 6) break; if (!out.includes(x) && x.species !== species) out.push(x); }
  return out;
};
const scoreOf = (species, team) => {
  const s = SUC.newRun({ id: 'peek', species, team: team.map(strip) });
  return APT.reduce((t, k) => t + s.cap[k] + s.team.reduce((a, x) => a + (x.bonus[k] || 0), 0) * 8 + s.stats[k] * 2, 0);
};
const cleverTeam = (box, species) => {
  const pool = box.filter((x) => x.species !== species).sort((a, b) => b.__p - a.__p).slice(0, 18); const team = [];
  while (team.length < 6 && pool.length) {
    let best = null; let bv = -Infinity;
    for (const x of pool) { if (team.includes(x)) continue; const v = scoreOf(species, [...team, x]); if (v > bv) { bv = v; best = x; } }
    if (!best) break; team.push(best);
  }
  return team;
};
const childOf = (r) => {
  const s = r.s; const ev = r.ev;
  const c = { kind: 'raised', species: s.species, name: s.species, stats: { ...s.stats }, lv: ev.lv, loy: ev.loyal, pop: ev.pop, techs: (s.techs || []).slice(), masteries: (s.techs || []).map((t) => (s.mastery && s.mastery[t]) || 0), assists: AT.autoPick(AT.pointsOf(ev.power), s.hints).picks, __uses: 0 };
  c.__p = powOf(c); return c;
};
const q = (a, p) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(b.length * p))] : 0; };
const fmt = (n) => Math.round(n).toLocaleString('en-US');

const vlist = String(opt('--variant', Object.keys(VARIANTS).join(','))).split(',').filter((k) => VARIANTS[k]);
const rows = []; const t0 = Date.now();
for (const vk of vlist) {
  V = VARIANTS[vk]; globalThis.__MSX_CAPR = V.capr;
  for (const who of ['naive', 'clever']) {
    for (let p = 0; p < PLAYERS; p++) {
      const st = STYLES[p % STYLES.length];
      const box = startBox().map((x) => ({ ...x, __p: powOf(x) }));
      for (let i = 0; i < RUNS; i++) {
        const species = SP[(i + p) % SP.length];
        APT = SUC.memberOf({ kind: 'base', species }).top.slice(0, 3);
        const team = who === 'clever' ? cleverTeam(box, species) : naiveTeam(box, species);
        const r = playRun(SUC, { id: `ci-${p}-${i}`, species, team: team.map(strip), ...st, seed: 1000 * p + i + 1, fight });
        box.push(childOf(r));
        const topK = K.slice().sort((a, b) => r.s.stats[b] - r.s.stats[a])[0];
        rows.push({ v: vk, who, player: p, run: i + 1, power: r.ev.power, top: r.s.stats[topK], cap: r.s.cap[topK], capMax: Math.max(...K.map((k) => r.s.cap[k])), sum: K.reduce((t, k) => t + r.s.stats[k], 0), win: r.wins / Math.max(1, r.wins + r.losses) });
      }
    }
    process.stderr.write(`  ${V.name} / ${who} 済み(${Math.round((Date.now() - t0) / 1000)}秒)\n`);
  }
}

const POINTS = [[1, 1], [2, 10], [21, 30], [51, 60], [111, 120]].filter(([a]) => a <= RUNS);
const pick = (v, who, a, b, key, p = 0.5) => q(rows.filter((x) => x.v === v && x.who === who && x.run >= a && x.run <= b).map((x) => x[key]), p);
const out = [];
out.push(`# アシモンによる上限アップの効き(はじめのボックス ${START}・${PLAYERS}人 × ${RUNS}回 × 2種類のプレイヤー・${Math.round((Date.now() - t0) / 1000)}秒)\n`);
for (const who of ['naive', 'clever']) {
  out.push(`\n## ${who === 'naive' ? '回すだけの人' : '工夫する人'}(中央。かっこは上位1割)\n`);
  out.push(`| 案 | ${POINTS.map(([a, b]) => `${a === b ? `${a}回目` : `${a}〜${b}回目`}`).join(' | ')} |`);
  out.push(`|---|${POINTS.map(() => '---').join('|')}|`);
  for (const vk of vlist) {
    out.push(`| ${VARIANTS[vk].name} 総合力 | ${POINTS.map(([a, b]) => `${fmt(pick(vk, who, a, b, 'power'))}(${fmt(pick(vk, who, a, b, 'power', 0.9))})`).join(' | ')} |`);
    out.push(`| 〃 いちばん高い能力(上位1割) / その上限 | ${POINTS.map(([a, b]) => `${fmt(pick(vk, who, a, b, 'top'))}(${fmt(pick(vk, who, a, b, 'top', 0.9))}) / ${fmt(pick(vk, who, a, b, 'cap'))}`).join(' | ')} |`);
  }
}
out.push('\n## 工夫の差(工夫する人 ÷ 回すだけの人・総合力の中央)\n');
out.push(`| 案 | ${POINTS.map(([a, b]) => `${a === b ? `${a}回目` : `${a}〜${b}回目`}`).join(' | ')} | 回すだけの伸び(最後 ÷ 1回目) |`);
out.push(`|---|${POINTS.map(() => '---').join('|')}|---|`);
for (const vk of vlist) {
  const last = POINTS[POINTS.length - 1];
  out.push(`| ${VARIANTS[vk].name} | ${POINTS.map(([a, b]) => `${(pick(vk, 'clever', a, b, 'power') / Math.max(1, pick(vk, 'naive', a, b, 'power'))).toFixed(2)}`).join(' | ')} | ×${(pick(vk, 'naive', last[0], last[1], 'power') / Math.max(1, pick(vk, 'naive', 1, 1, 'power'))).toFixed(1)} |`);
}
console.log(out.join('\n'));
if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(rows));
