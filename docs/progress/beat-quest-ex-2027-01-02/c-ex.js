// EX のゲージを置いている間。XS … たまり具合 / 板を開いた時(1体・3体)
const put = (xs) => ev((v) => BEAT_QUEST_STORE.update((s) => { const b = JSON.parse(JSON.stringify(s.battle)); b.foe.hp = b.foe.hpMax; b.members.forEach((m, i) => Object.assign(m, { guts: 100, x: v[i], xq: 0.96 })); return { battle: b }; }), xs);
await fresh(5); await until('ally'); await calm(); await T(3500);
const pick = (i) => ev((k) => document.querySelectorAll('[data-beat-quest-mem]')[k].querySelector('[data-beat-quest-ex-pick]').click(), i);
for (const [n, xs] of [['0-0-0', [0, 0, 0]], ['45-70-45', [45, 70, 45]], ['45-70-100', [45, 70, 100]], ['100x3', [100, 100, 100]]]) { await put(xs); await T(4200); await sample(n, 4); await shot(n); }
await pick(0); await T(1800); await sample('板1体', 4); await pick(1); await T(900); await pick(2); await T(1800); await sample('板3体', 4); await shot('板3体');
