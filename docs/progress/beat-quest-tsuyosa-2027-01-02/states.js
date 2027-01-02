// 今の本体で第1話から自力で進んだ人の、話の始めの隊を控える。 node states.js 出す先.json [育て方ごとの数]
'use strict';
const T = '../../../tools/mode/', { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads'), fs = require('fs');
const PLANS = { few: { laps: 0, practice: 1 }, std: { laps: 3, practice: 3 }, many: { laps: 6, practice: 3 } };
const READY = { rate: .8, ex: true, forge: true, perks: true, armorForge: true, between: true, learn: true, lifeFromPort: true };
if (!isMainThread) {
  const { journey } = require(T + 'beat-quest-port-journey'), { fight } = require(T + 'beat-quest-port-run'), out = [];
  for (const [code, pick, k] of workerData) journey(pick, { ...READY, ...PLANS[code], measure: (s, opt, settle) => { out.push({ code, pick, k, no: opt.no, s: JSON.parse(JSON.stringify(s)) }); return fight(s, opt, settle); }, measureFrom: 1 }, k, 30);
  parentPort.postMessage(out);
} else {
  const { picks } = require(T + 'beat-quest-port-journey'), n = Number(process.argv[3] || 1);
  const jobs = Object.keys(PLANS).flatMap((c) => Array.from({ length: n }, (_, k) => picks.map((p, i) => [c, p, k * picks.length + i])).flat());
  Promise.all([0, 1, 2, 3].map((j) => new Promise((ok, no) => { const w = new Worker(__filename, { workerData: jobs.filter((_, i) => i % 4 === j) }); w.on('message', ok); w.on('error', no); }))).then((a) => { fs.writeFileSync(process.argv[2], JSON.stringify(a.flat())); console.log(a.flat().length, '隊'); });
}
