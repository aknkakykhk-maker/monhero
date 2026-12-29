// 第1章の山場を、最初の技の前と後で比べる(体験版の3体・装備は話で受け取る物だけ)。node docs/progress/beat-quest-tech-fit-2026-12-29/win.js [回数] [話,話]
'use strict';
const { Q, setup, start, perfOf } = require('../../../tools/mode/beat-quest-arm-balance.js');
const N = Number(process.argv[2]) || 400; let s = 11; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
// 選び方は「撃てる技からくじ」(人より下手)と「威力 ÷ 残りガッツを見て強い物から」(素直)の半々
const fight = (st, rate) => {
  let n = 0; while (!st.over && n < 90) {
    const now = Q.beatQuestTurnNow(st); n++; if (now.who === 'foe') { st = Q.beatQuestTurnApply(st, perfOf(rate), null); st.log = st.log.slice(-2); continue; }
    const m = st.members[now.i], can = m.techs.map((id) => Q.beatQuestTechById(m.sp, id, m)).filter((t) => t && Q.beatQuestTechCost(t) <= m.guts);
    const t = !can.length ? null : rnd() < 0.5 ? can[Math.floor(rnd() * can.length)] : can.reduce((a, b) => (b.power > a.power ? b : a));
    st = Q.beatQuestTurnApply(st, t ? perfOf(Math.max(0, rate + (rnd() - 0.5) * 0.1)) : 0, t ? t.id : Q.BEAT_QUEST_REST_ID);
  } return { w: st.over === 'win', n, l: st.members.reduce((a, m) => a + Math.max(0, m.hp) / m.hpMax, 0) / st.members.length };
};
for (const [no, lead] of [[1, ['Mocchi']], [1, ['Tiger']], [1, ['Suezo']], [2, ['Mocchi', 'Tiger']], [2, ['Suezo', 'Tiger']], ...[3, 4, 5, 6, 7, 8, 9, 10].map((n) => [n, ['Mocchi', 'Tiger', 'Suezo']])]) {
  if (process.argv[3] && !process.argv[3].split(',').includes(String(no))) continue;
  const out = [0.6, 0.8].map((r) => { const set = setup(no, false, lead); let w = 0, n = 0, l = 0; for (let k = 0; k < N; k++) { const x = fight(start(no, set), r); if (x.w) { w++; n += x.n; l += x.l; } } return `${Math.round(w / N * 100)}%・${(n / Math.max(1, w)).toFixed(1)}番・残${Math.round(l / Math.max(1, w) * 100)}%`; });
  console.log(`| ${no} | ${lead.map((x) => ({ Mocchi: 'モッチー', Tiger: 'ライガー', Suezo: 'スエゾー' })[x]).join('・')} | ${out.join(' | ')} |`);
}
