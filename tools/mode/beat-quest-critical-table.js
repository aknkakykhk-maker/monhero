#!/usr/bin/env node
// クリティカル(台帳 r1218-002)の決まっていない数字(当選率の上がり方・スーパーの倍率)を選ぶための試算の表を作る。
//   node tools/mode/beat-quest-critical-table.js [--runs 40] [--md <書き出すファイル>]
// 比べる物: 前の会心(main の 39-beat-quest-turn.jsx を git から読む・ディスクへは書かない)と、今の作りで数字だけ替えた案。
// 測り方は beat-quest-measure.js(本体と同じ隊・装備・敵で遠征を通す・1手20個の模擬判定)。オール MARVELOUS の手には結果の称号を付ける。
// 山場の手数 … 物語の話の主(山場)との戦いで、味方と敵の番を合わせた数の平均。勝ち … 何回中何回勝ったか。
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const RUNS = Number(argOf('--runs', 40)), MD = argOf('--md', '');
const TURN = path.join(ROOT, 'monster-hero/src/parts/39-beat-quest-turn.jsx'), MEASURE = path.join(__dirname, 'beat-quest-measure.js');
const mainTurn = execFileSync('git', ['show', 'origin/main:monster-hero/src/parts/39-beat-quest-turn.jsx'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 });
const nowTurn = fs.readFileSync(TURN, 'utf8');
const realRead = fs.readFileSync;
// 測る道具を、差し替えた本体の文で読み込む(require の度に新しく)
const load = (turnSrc) => {
  fs.readFileSync = function (p, ...rest) {
    const f = path.resolve(String(p));
    if (f === TURN) return turnSrc;
    const out = realRead.call(fs, p, ...rest);
    if (f === MEASURE) return String(out).replace('fullCombo: !judgments.MISS, cleared: true }', 'fullCombo: !judgments.MISS, cleared: true, allMarvelous: marv === n }');
    return out;
  };
  try { delete require.cache[MEASURE]; return require(MEASURE); } finally { fs.readFileSync = realRead; }
};
const variant = (p50, p80, superMul) => nowTurn.replace(/superMul: [0-9.]+,/, `superMul: ${superMul},`).replace(/p50: [0-9.]+, p80: [0-9.]+,/, `p50: ${p50}, p80: ${p80},`);
const V = [
  { id: 'old', name: '前の会心(main)', src: mainTurn },
  { id: 'A18', name: '案A・スーパー1.8倍(いまの仮)', src: variant(10, 50, 1.8) },
  { id: 'A16', name: '案A・スーパー1.6倍', src: variant(10, 50, 1.6) },
  { id: 'B18', name: '案B・スーパー1.8倍', src: variant(20, 60, 1.8) },
  { id: 'B16', name: '案B・スーパー1.6倍', src: variant(20, 60, 1.6) },
];
// 装備(ぽっけの試算 bq-critical-calibration-20261218-1413 と同じ置き方)
const GEAR = {
  std: { name: '標準', of: (no) => ({ lv: { 10: 7, 20: 14 }[no], tier: no < 20 ? 3 : 5, plus: no < 20 ? 3 : 6, rarity: 'U', armor: 'standard' }) },
  light: { name: '軽装', of: (no) => ({ lv: { 10: 4, 20: 6 }[no], tier: { 10: 2, 20: 4 }[no], plus: 0, rarity: 'N', armor: 'none' }) },
};
const rows = [];
for (const v of V) {
  const M = load(v.src);
  for (const g of Object.keys(GEAR)) for (const no of [10, 20]) for (const rate of [0.6, 0.8, 1]) {
    let win = 0, boss = 0, n = 0;
    for (let i = 0; i < RUNS; i++) {
      const set = M.prepare(GEAR[g].of(no));
      const r = M.fight(set, { boss: M.Q.beatQuestStoryBossOf(no), difficulty: 2, seed: i + 1, mean: rate, story: no, notes: true });
      if (r.win) win++;
      if (r.bossTurns !== null) { boss += r.bossTurns; n++; }
    }
    rows.push({ v: v.id, g, no, rate, win, boss: n ? boss / n : null });
  }
  process.stderr.write(`${v.name} 済み\n`);
}
// 1手の倍率の見込み(当選率 × 倍率)
const chance = (pct, p50, p80) => (pct < 50 ? 0 : pct >= 95 ? 100 : pct <= 80 ? p50 + ((p80 - p50) * (pct - 50)) / 30 : p80 + ((100 - p80) * (pct - 80)) / 15);
const out = [];
out.push('## 当選率(普通の攻撃技・上乗せなし)\n');
out.push('| MARVELOUS の割合 | 50% | 60% | 70% | 80% | 90% | 95%〜 | 全部(称号あり) |');
out.push('|---|---:|---:|---:|---:|---:|---:|---|');
for (const [id, p50, p80] of [['案A(いまの仮)', 10, 50], ['案B', 20, 60]]) out.push(`| ${id} | ${[50, 60, 70, 80, 90, 95].map((x) => `${Math.round(chance(x, p50, p80) * 10) / 10}%`).join(' | ')} | スーパー確定 |`);
out.push('\n前の会心: クリティカルの型の技だけ・MARVELOUS 55% 以上で必ず ×1.5。ほかの技は出ない(「会心アップ」の効果が付いた技は 95% から)。\n');
out.push(`## 物語の山場の手数(平均)と勝ち(${RUNS}回中)\n`);
out.push('成績は狙いの値 ±8(全部 MARVELOUS は揺らさない)・1手20個の模擬判定。隊はモッチー・ライガー・ピクシー。難しさは2。手数は味方と敵の番を合わせた数。\n');
const pct = (x) => (x === 1 ? '全部M' : `${Math.round(x * 100)}%`);
for (const g of Object.keys(GEAR)) {
  out.push(`### ${GEAR[g].name}(第10話 ${JSON.stringify(GEAR[g].of(10))}・第20話 ${JSON.stringify(GEAR[g].of(20))})\n`);
  out.push(`| 話・成績 | ${V.map((v) => v.name).join(' | ')} |`);
  out.push(`|---|${V.map(() => '---:').join('|')}|`);
  for (const no of [10, 20]) for (const rate of [0.6, 0.8, 1]) {
    out.push(`| 第${no}話・${pct(rate)} | ${V.map((v) => { const r = rows.find((x) => x.v === v.id && x.g === g && x.no === no && x.rate === rate); return r.boss === null ? `— (${r.win}勝)` : `${r.boss.toFixed(1)}手 (${r.win}勝)`; }).join(' | ')} |`);
  }
  out.push('');
}
const text = out.join('\n');
if (MD) fs.writeFileSync(MD, text + '\n');
console.log(text);
