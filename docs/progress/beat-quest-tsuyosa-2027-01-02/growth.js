// 控えた隊(states.js)と、もらった武器だけの隊の、攻める力・耐える力・総合力を出す。案ごとに BQT_PLAN を替えて打つ。 node growth.js 控え.json 出す先.json
'use strict';
const T = '../../../tools/mode/', fs = require('fs'), R = require(T + 'beat-quest-port-run'), AB = require(T + 'beat-quest-arm-balance'), Q = R.Q;
const val = (ms) => { const a = ms.map((m) => { const at = Math.max(m.pow, m.wise), ts = Object.values(m.wt || {}).filter((t) => t.power > 0), p = ts.length ? ts.reduce((x, t) => x + t.power, 0) / ts.length : 12; return [(20 + .6 * at) * p, m.hpMax * (300 + m.tough * .9 + at * .45) / 300, Q.beatQuestForceOf(m), m.speed]; }); return [0, 1, 2].map((i) => a.reduce((x, r) => x + r[i], 0)).concat([a.map((r) => r[3])]); };
const out = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).map(({ code, pick, k, no, s }) => { const b = R.begin(structuredClone(s), { no, seed: 1 }); return { code, pick, k, no, v: val(b.members), foe: Q.beatQuestStoryBossOf(no).speed }; });
for (let no = 1; no <= 10; no++) { const st = AB.start(no, AB.setup(no)); out.push({ code: 'gift', no, v: val(st.members), foe: st.foe.speed }); }
fs.writeFileSync(process.argv[3], JSON.stringify(out));
