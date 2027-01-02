// 今の形(now)と、役割を分けた形(split)で、体験版で持てる武器を全部比べる。下がる組を数える。 node same.js
'use strict';
const { execFileSync } = require('child_process'), R = ['N', 'U', 'R', 'L'];
if (process.argv[2] === 'run') {
  const { J, member, F } = require('./world'), E = (c) => J.beatQuestLapRoll.constructor('return (' + c + ')')(), TR = E('BEAT_QUEST_ARM_TRIAL'), techs = E('beatQuestArmTechs'), out = { t: [], f: [] };
  for (const sp of ['Mocchi', 'Tiger', 'Suezo']) for (const key of Object.keys(TR[sp])) { const m = /^([a-z]+)(\d)$/.exec(key), form = m[1], line = Number(m[2]); if (!J.beatQuestArmCan(sp, form)) continue;
    for (const rarity of R) for (let tier = 1; tier <= 5; tier++) for (let plus = 0; plus <= 8 + 2 * tier; plus++) for (const dup of [0, 1, 2, 3, 4, 5, 6]) {
      const w = { uid: 'x', form, line, rarity, tier, plus, dup }; out.t.push([sp + key, rarity, tier, plus, dup, techs(w, sp).flatMap((t) => { const id = Object.keys(t.armRole)[0]; return [t.power, Math.round(1e4 * (t.armRole[id] || 0)), -t.guts]; })]);
      if ((plus === 0 || plus === 5 || plus === 8 + 2 * tier) && (dup === 0 || dup === 6) && tier !== 2 && tier !== 4) { const { uid, ...q } = w; out.f.push([sp + key, rarity, tier, plus, dup, [F(member(sp, 10, [q]))]]); } } }
  process.stdout.write(JSON.stringify(out)); return;
}
const run = (v) => JSON.parse(execFileSync('node', [__filename, 'run'], { env: { ...process.env, BQG: v }, maxBuffer: 1 << 29 })), a = run('now'), b = run('split');
for (const [k, name] of [['t', '技(威力・効果・消費)'], ['f', '武器1本の総合力 Lv.10']]) { let n = 0, up = 0; const bad = []; a[k].forEach((x, i) => { const y = b[k][i]; n++; const d = x[5].map((v, j) => y[5][j] - v); if (d.some((v) => v < 0)) bad.push([x.slice(0, 5).join(' '), x[5].join(','), y[5].join(',')]); else if (d.some((v) => v > 0)) up++; }); console.log(name, n, '通り 上がる', up, '同じ', n - up - bad.length, '下がる', bad.length); for (const x of bad.filter((_, i) => i % Math.ceil(bad.length / 8) === 0)) console.log('   ', x.join(' | ')); }
