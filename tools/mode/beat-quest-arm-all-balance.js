#!/usr/bin/env node
// 31体を相棒にして、第1章(第1〜10話)を通した数字を比べる(計算だけ・保存も通信もしない)。3体の平均から1割以内に入っているかを出す。
//   node tools/mode/beat-quest-arm-all-balance.js [--camps 40] [--rate 75] [--grow 3] [--only Ham,Zan] [--json out.json]
//   通し方は beat-quest-trial-balance.js と同じ(物語の武器を受け取り、落ちた武器を総合力が上がる枠へ持ち、1話ごとに修行を --grow 回)。仲間は本体の決まりの2体
//   比べる数字は「10話で押した曲の数」(少ないほど強い)
'use strict';
const { execFile } = require('child_process'), path = require('path'), fs = require('fs'), os = require('os');
const A = process.argv.slice(2), arg = (k, d) => (A.includes(k) ? A[A.indexOf(k) + 1] : d);
process.env.BQ_ALL31 = '1';
const { Q } = require('./beat-quest-measure'), TRIO = ['Mocchi', 'Tiger', 'Suezo'];
const N = +arg('--camps', 40), RATE = arg('--rate', '75'), GROW = arg('--grow', '3'), only = arg('--only', '').split(',').filter(Boolean);
const list = Object.keys(Q.BEAT_QUEST_ARM_CAN).filter((s) => !only.length || only.includes(s) || TRIO.includes(s)), out = {};
const one = (sp) => new Promise((done, ng) => execFile('node', [path.join(__dirname, 'beat-quest-trial-balance.js'), '--pick', sp, '--rates', RATE, '--camps', String(N), '--gear', 'std', '--grow', GROW, '--rec', '--drops', '--chapter-json'], { env: process.env, maxBuffer: 1 << 24 }, (e, so) => { if (e) return ng(e); out[sp] = JSON.parse(so.trim().split('\n').pop()); done(); }));
(async () => {
  const q = list.slice(); await Promise.all(Array.from({ length: Math.max(1, os.cpus().length) }, async () => { while (q.length) await one(q.shift()); }));
  const sum = (l) => l.reduce((a, b) => a + b, 0), turns = (sp) => sum(out[sp].turns), base = sum(TRIO.map(turns)) / 3;
  const rows = list.map((sp) => { const o = out[sp], t = turns(sp); return { sp, t, d: t / base - 1, win: sum(o.wins) / (N * 10), stuck: sum(o.stuck), left: sum(o.left) / 10, trio: TRIO.includes(sp) }; });
  console.log(`成績${RATE}%・修行${GROW}回・各${N}通り。基準(3体の平均) ${base.toFixed(1)}曲\n`);
  for (const r of rows.slice().sort((a, b) => a.t - b.t)) console.log(`${r.trio ? '＝' : Math.abs(r.d) > 0.1 ? '✕' : '○'} ${r.sp.padEnd(13)} ${r.t.toFixed(1)}曲 ${(r.d >= 0 ? '+' : '') + (r.d * 100).toFixed(1)}%  初回勝ち${Math.round(r.win * 100)}% 残り${Math.round(r.left * 100)}% 詰まり${r.stuck}`);
  const off = rows.filter((r) => !r.trio && Math.abs(r.d) > 0.1); console.log(`\n1割を外れた相棒 ${off.length}体 ${off.map((r) => r.sp).join('・')}`);
  if (arg('--json', '')) fs.writeFileSync(arg('--json'), JSON.stringify({ N, RATE, GROW, base, rows, out }, null, 1));
})();
