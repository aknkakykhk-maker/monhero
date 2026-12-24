// 使えない武器がある4体が弱くならないか: node equip-sim.js <tools/mode の場所> [種族] … 先頭の子の4本を「20種から」「使える物だけから」くじで選んで比べる(残り2体の8本は同じ)
const T = require('./total-sim.js'), NO = require('./equip-table.js'), { Q, B, squad, think, rnd, seed, SPS } = T, all = Object.keys(Q.BEAT_QUEST_ARM_ROLES), sp = process.argv[3], N = 110;
const bad = Object.values(Q.BEAT_QUEST_WEAPON_FORMS_OF || {}); void bad;
for (const rate of [0.6, 0.8]) { const d = [], b = [];
  for (let k = 0; k < N; k++) { seed(3000 + k); const mates = SPS.filter((x) => x !== sp).sort(() => rnd() - 0.5).slice(0, 2), mix = all.slice().sort(() => rnd() - 0.5), rest = mix.slice(8, 16);
    const run = (four) => { const forms = Array.from({ length: 12 }, (_, i) => (i % 3 ? rest[Math.floor(i / 3) * 2 + (i % 3) - 1] : four[i / 3])); seed(8000 + k); return think(B.start(10, squad(10, { team: [sp, ...mates], forms })), rate, 40).n; };
    const pool = mix.filter((f) => !rest.includes(f)), x = run(pool.slice(0, 4)), y = run(pool.filter((f) => !NO[sp].includes(f)).slice(0, 4)); b.push(x); d.push(y - x); }
  const m = d.reduce((a, c) => a + c, 0) / N, se = Math.sqrt(d.reduce((a, c) => a + (c - m) ** 2, 0) / N / N); console.log(`${sp} ${rate * 100}%: 20種から ${(b.reduce((a, c) => a + c, 0) / N).toFixed(1)}番 → 使える物だけ ${m > 0 ? '+' : ''}${m.toFixed(2)}番(±${se.toFixed(2)})`); }
