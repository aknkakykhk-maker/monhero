#!/usr/bin/env node
// ビートラッシュの硬さと落ちる量を、本体の戦いの計算(farm-sim.js の many)で測る。保存・通信なし
//   node rush-sim.js <farm-sim.js の場所> <tools/mode の場所> <話> <隊の番号 0〜2> [--n 24]
const path = require('path'), [farm, mode, no, ti] = process.argv.slice(2);
const n = process.argv.indexOf('--n'), keep = n > 0 ? process.argv.slice(n) : []; process.argv = [process.argv[0], farm, path.resolve(mode), ...keep];
const F = require(path.resolve(farm)), { T, many, hourQuest } = F;
const team = [[10, 5], [15, 10, 'U', 3], [18, 10, 'R', 5, 2]][ti], label = ['Lv10・+5', '育てた隊', '育てきった隊'][ti];
const PLANS = [['元 .8/.18', .8, .18, 1], ['1つ前 .5/.06', .5, .06, .57], ['案 .34/.10', .34, .1, .5], ['決め .28/.13', .28, .13, .5]], LEN = [90, 120, 150, 180, 240];
const base = {}, out = [];
for (const r of [.6, .8, .95]) base[r] = { hp: many(+no, team, r, false, false).hp, hit: many(+no, team, r, false, false, 1e6).perHit };
for (const [name, f, u, d] of PLANS) for (const r of [.6, .8, .95]) {
  const cells = LEN.map((s) => { let left = base[r].hit * s / T.rush.phrase * (1 - T.rush.defend), k = 0, b = 0;
    for (;;) { const boss = (k + 1) % 6 === 0, hp = base[r].hp * f * (1 + u * k) * (boss ? 2 : 1); if (left < hp || k > 60) break; left -= hp; k++; if (boss) b++; }
    const h = 3600 / (s + T.sec.songGap), m = k - b; return { k, b, met: k % 6 === 5 || b > 0, wp: (m * T.weapon.minion + b * T.weapon.boss) * d * h, sh: (m * T.shard.minion + b * T.shard.boss) * d * h, ex: (m * T.exp.minion + b * T.exp.boss) * d * h }; });
  out.push(`| ${name} | ${r * 100}% | ${cells.map((c) => `${c.k}体(ボス${c.b}${c.met ? '' : '・会えない'}) 武器${c.wp.toFixed(1)} かけら${c.sh.toFixed(0)}`).join(' | ')} |`);
}
const q = [.6, .8].map((r) => { const h = hourQuest(+no, team, r, false); return `${r * 100}%: 武器${h.weapon.toFixed(1)} かけら${h.shard.toFixed(0)}(${h.minions.toFixed(0)}+${h.bosses.toFixed(0)}体)`; });
console.log(`\n### 第${no}話・${label}\n1撃/手下の体力(80%) = ${(base[.8].hit / base[.8].hp).toFixed(2)}\n| 数 | 演奏 | ${LEN.map((s) => s + '秒').join(' | ')} |\n${out.join('\n')}\nクエストバトル 1時間 … ${q.join(' / ')}`);
