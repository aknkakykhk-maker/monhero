#!/usr/bin/env node
// 第2章で「育てれば進めるか」を測る(社長 r1226-710)。初めての挑戦で負けた隊が、毎日 修行5回と前の話の周回4回を続けた時の、勝つ割合・Lv・総合力の伸び。
//   node tools/mode/beat-quest-port-raise.js [--rate 0.6] [--n 3] [--days 30] [--every 3] [--goal 0.5] [--extra '{"perks":true,"armorForge":true}']
//   勝つ割合が goal に届いたら挑んで先へ進む。days 日で届かなければ、そのまま挑む。--n 1 で8組・約30秒
//   perks … 届いた節目のアビリティを選ぶ / armorForge … 残ったかけらで防具とアクセを強化する。どちらも本体の処理をそのまま使う
//   --foe '{"11":[1.2,1.1]}' … ボスの数を案に替える / --text '[["ファイル","正規表現","置き換え"]]' … 育ちの数を案に替える(どちらも測る時だけ)
//   修行は、勝ったら1つ高いLv・負けたら1つ低いLvへ。敵の数も保存も変えない
'use strict';
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
if (!isMainThread) require('./beat-quest-port-world').use(workerData.world || {});
const { journey, picks } = require('./beat-quest-port-journey');
if (!isMainThread) {
  const { jobs, plan, finish, foe } = workerData;
  if (foe) plan.mod = require('./beat-quest-port-world').bossMod(require('./beat-quest-port-run').Q, foe);
  parentPort.postMessage(jobs.map(([pick, k]) => journey(pick, plan, k, finish).map((r) => ({ no: r.no, win: r.win, attempts: r.attempts, blocked: !!r.blocked, raise: r.raise }))));
} else {
  const n = Number(arg('n', 1)), J = Number(arg('jobs', 4)), finish = Number(arg('finish', 20)), rate = Number(arg('rate', 0.6));
  const raise = { days: Number(arg('days', 30)), train: Number(arg('train', 5)), laps: Number(arg('laps', 4)), every: Number(arg('every', 3)), probe: Number(arg('probe', 8)), goal: Number(arg('goal', 0.5)) };
  const plan = { rate, ex: true, laps: rate < 0.7 ? 6 : 3, practice: 3, forge: true, between: true, learn: true, lifeFromPort: true, ...JSON.parse(arg('extra', '{"perks":true,"armorForge":true}')), raise };
  const jobs = Array.from({ length: n }, (_, k) => picks.map((p, i) => [p, k * picks.length + i])).flat(), mean = (l, k) => l.reduce((a, x) => a + x[k], 0) / l.length;
  Promise.all(Array.from({ length: J }, (_, j) => new Promise((ok, no) => {
    const w = new Worker(__filename, { workerData: { plan, finish, foe: arg('foe') && JSON.parse(arg('foe')), world: { text: JSON.parse(arg('text', '[]')).map(([f, a, b]) => [f, new RegExp(a), b]) }, jobs: jobs.filter((_, i) => i % J === j) } }); w.on('message', ok); w.on('error', no);
  }))).then((parts) => {
    const all = parts.flat();
    console.log(`成績${rate * 100}%・${jobs.length}組\n話 | 着いた組 | 初めてで勝った組 | 越えた組 | 育てた日数の中央・最大 | ${raise.days}日で届かない組 | 育てた番の数の中央・最大 || 日ごと: 組・勝つ割合・Lv・総合力`);
    for (let no = 11; no <= finish; no++) {
      const L = all.map((r) => r[no - 1]).filter(Boolean); if (!L.length) break;
      const R = L.map((r) => r.raise).filter(Boolean), last = R.map((r) => r.at(-1)), days = last.map((x) => x.day).sort((a, b) => a - b);
      const line = Array.from({ length: Math.floor(raise.days / raise.every) + 1 }, (_, i) => i * raise.every).map((d) => [d, R.map((r) => r.find((x) => x.day === d)).filter(Boolean)]).filter(([, g]) => g.length)
        .map(([d, g]) => `${d}日 ${g.length}組 ${(100 * mean(g, 'p')).toFixed(0)}% Lv${mean(g, 'lv').toFixed(0)} ${mean(g, 'force').toFixed(0)}`);
      console.log(`${no} | ${L.length} | ${L.filter((r) => r.win).length} | ${L.filter((r) => !r.blocked).length} | ${days.length ? `${days[days.length >> 1]}・${days.at(-1)}日` : '—'} | ${last.filter((x) => x.p < raise.goal).length} | ${days.length ? ((t) => `${t[t.length >> 1]}・${t.at(-1)}番`)(last.map((x) => x.spent).sort((a, b) => a - b)) : '—'} || ${line.join(' / ')}`);
    }
  }).catch((e) => { console.error(e); process.exitCode = 1; });
}
