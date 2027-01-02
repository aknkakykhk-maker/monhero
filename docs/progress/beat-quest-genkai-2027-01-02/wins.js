// もらった武器だけの隊(3体・12本・防具なし・Lv.=話の番号)を強化した時の、総合力と第8〜10話のボスの勝率。 BQG=now|plan node wins.js [回数]
'use strict';
const { F, V } = require('./world'), AB = require('../../../tools/mode/beat-quest-arm-balance'), { Q } = require('../../../tools/mode/beat-quest-measure');
const reps = Number(process.argv[2] || 120), R = ['N', 'U', 'R', 'L'];
const SET = [['今の上限 ふつう+10', 'N', 10, 0, 1], ['レア+15・0凸', 'U', 15, 0, 2], ['ふつう+40・10凸', 'N', 40, 10, 2], ['レア+55・10凸', 'U', 55, 10, 2], ['エピック+70・10凸', 'R', 70, 10, 3], ['伝説+30・0凸', 'L', 30, 0, 4], ['伝説+100・10凸', 'L', 100, 10, 4]];
const team = (no, x) => { const s = AB.setup(no); if (x) s.equip.arms = Q.beatQuestNormalizeArms({ items: s.equip.arms.items.map((w, i) => (x[5] && i >= 3 ? w : { ...w, rarity: x[1], tier: x[4], plus: x[2], dup: x[3] })) }); return s; };
const one = (s, no, rate, seed) => { const rnd = Q.beatQuestRng(seed * 7919 + no * 131), plan = Array.from({ length: 40 }, () => Math.floor(rnd() * 5)); return AB.play(AB.start(no, s), plan, rate / 100); };
console.log('■', V, '勝率は 成績60% / 80%(カッコは勝つまでの手番)');
for (const [name, x] of [['ふつうに進めた人(話ごとの+)', null], ...SET.map((x) => [x[0] + ' を全員に', x]), ...SET.filter((x) => x[3]).map((x) => [x[0] + ' を1体に1本だけ', [...x, 1]])]) {
  const out = [8, 9, 10].map((no) => { const s = team(no, x), st = AB.start(no, s), force = st.members.reduce((a, m) => a + F(m), 0);
    return `第${no}話 ${Math.round(force)} ` + [60, 80].map((r) => { const l = Array.from({ length: reps }, (_, i) => one(s, no, r, i + 1)), w = l.filter((q) => q.win); return `${Math.round(100 * w.length / reps)}%(${w.length ? (w.reduce((a, q) => a + q.n, 0) / w.length).toFixed(0) : '-'})`; }).join('/'); });
  console.log(name.padEnd(26, '　'), out.join(' ｜ '));
}
