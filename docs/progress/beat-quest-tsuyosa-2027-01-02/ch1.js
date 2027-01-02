// 第1章のボス。もらった武器だけの隊(防具なし・Lv=話の番号)が、成績ごとに何割勝つか。 BQT_PLAN=A node -r ./plan-preload.js ch1.js 成績%,成績% 回数
'use strict';
const { cell, Q } = require('../../../tools/mode/beat-quest-arm-balance'), AB = require('../../../tools/mode/beat-quest-arm-balance');
const rates = process.argv[2].split(',').map(Number), reps = Number(process.argv[3] || 30);
// 技は、ガッツの足りる物からくじで選ぶ人(手順を探さない・考えない人)
const one = (no, rate, seed) => { const rnd = Q.beatQuestRng(seed * 7919 + no * 131), plan = Array.from({ length: 40 }, () => Math.floor(rnd() * 5)); return AB.play(AB.start(no, AB.setup(no)), plan, rate / 100); };
const out = {}; for (let no = 1; no <= 10; no++) out[no] = rates.map((r) => { const l = Array.from({ length: reps }, (_, i) => one(no, r, i + 1)), w = l.filter((x) => x.win); return [Math.round(100 * w.length / reps), Math.round(100 * w.reduce((a, x) => a + x.left, 0) / Math.max(1, w.length)), +(w.reduce((a, x) => a + x.n, 0) / Math.max(1, w.length)).toFixed(1)]; });
console.log((process.env.BQT_PLAN || '今') + ' ' + JSON.stringify(out));
