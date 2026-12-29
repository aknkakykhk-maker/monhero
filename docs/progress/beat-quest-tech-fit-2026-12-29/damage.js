// 1体ずつ、Nラウンド(初めは10)で与えるダメージの上限をさがす(敵は倒れない・敵の番なし・成績80%・属性なし)。前と後・3体の差を見る
//   own … 自分の技だけ / armed … 第10話までに受け取る武器のうち、その子に渡る4本までと一緒 / mix … その時に自分の技を何回使ったか
'use strict';
const { Q, setup, start, perfOf } = require('../../../tools/mode/beat-quest-arm-balance.js');
const R = Number(process.argv[2]) || 10; let s = 5; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const run = (st0, plan) => { let st = st0, used = {}; for (const k of plan) { const m0 = st.members[0], id = m0.techs[k % m0.techs.length]; st = { ...st, over: null, queue: [{ who: 'ally', i: 0 }] };
  const t = Q.beatQuestTechById(m0.sp, id, m0), can = Q.beatQuestTechCost(t) <= m0.guts; st = Q.beatQuestTurnApply(st, can ? { ...perfOf(0.8), critForce: undefined } : 0, can ? id : Q.BEAT_QUEST_REST_ID); used[can ? t.name : '休む'] = (used[can ? t.name : '休む'] || 0) + 1; st.log = st.log.slice(-1); } return { d: st.dealt, used }; };
const HEAVY = { Mocchi: ['axe', 'greatsword'], Tiger: ['katana', 'greatsword'], Suezo: ['staff', 'baton'] }, TWO = { Mocchi: ['hammer', 'sword'], Tiger: ['katana', 'claw'], Suezo: ['whip', 'staff'] };
for (const sp of ['Mocchi', 'Tiger', 'Suezo']) for (const armed of [0, 1, 2]) {
  const set = setup(armed ? 8 : 1, false, [sp]);
  if (armed) { set.equip.arms.items = (armed > 1 ? HEAVY : TWO)[sp].map((form, i) => ({ ...set.equip.arms.items[0], uid: `b${i}`, form })); for (const k of Object.keys(set.equip.armWield)) set.equip.armWield[k] = ['b0', 'b1', null, null]; } else for (const k of Object.keys(set.equip.armWield)) set.equip.armWield[k] = [null, null, null, null];
  const st = start(armed ? 8 : 1, set); st.foe.hp = st.foe.hpMax = 1e8; st.foe.el = 'none'; st.foe.quirks = [];
  let b = null, p = null; for (let i = 0; i < 1500; i++) { const q = !p || i % 50 === 0 ? Array.from({ length: R }, () => Math.floor(rnd() * 4)) : p.slice(); if (p && i % 50) q[Math.floor(rnd() * R)] = Math.floor(rnd() * 4); const x = run(st, q); if (!b || x.d > b.d) { b = x; p = q; } }
  console.log(sp, armed ? (armed > 1 ? '重い武器2本と' : '武器2本と') : '自分の技だけ', b.d, JSON.stringify(b.used));
}
