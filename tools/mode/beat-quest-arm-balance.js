#!/usr/bin/env node
// 新しい武器と技(39-beat-quest-arm.jsx・台帳 r1223-229〜255)で、物語第1章の山場を本体の計算そのもので回す。保存・通信なし。
//   node tools/mode/beat-quest-arm-balance.js [--episodes 1-10] [--rates 60,80,95] [--reps 5] [--tries 80] [--tune]
//   選び方は「少し考えて選ぶ人」: 手順をくり返し試して、いちばん早く倒せた物。人の選び方そのものではない
//   武器はその話までに受け取る物だけ(QUIRKS.md)。「無し」は、その話で受け取る武器だけを外した隊。Lv は話の番号と同じ
//   --ex … EX を撃つ形でも回す(「EX なし → あり」を並べる・敵の体力は --hp 倍)。--ex-table … 31体を1体ずつ先頭に入れて、その子の EX だけの効き目を比べる(4つに分けて並べて回すなら --part 0-3)
//   --combo-table … 合体技78組を、その組で「別々に撃つ → 同時に撃つ」で比べる(--part 0-3 で4つに分ける)
//   --combo-gain … 合体技78組の得を、同じ手順の並びで「別々に撃つ」と比べる(与えたダメージ・12番の間のライフの平均。--reps 500 くらい・4つに分けて約30秒)。--combo-table よりぶれが小さい
//   --tune … 敵の体力(成績80%での番の目標)と攻撃(成績60%での残りライフの目標)を探して、BEAT_QUEST_ARM_FOE の形で出す
'use strict';
const { Q, fieldOf } = require('./beat-quest-measure');
const args = process.argv.slice(2), arg = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const eps = arg('--episodes', '1-10').split(',').flatMap((s) => { const [a, b] = s.split('-').map(Number); return b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a]; });
const rates = arg('--rates', '60,80,95').split(',').map((x) => Number(x) / 100), REPS = Number(arg('--reps', 5)), TRIES = Number(arg('--tries', 80));
const GIVE = { 1: ['spear'], 2: ['bell'], 3: ['axe'], 4: ['greatsword', 'fan'], 5: ['gauntlet'], 6: ['sword', 'katana'], 7: ['flute'], 8: ['hammer'], 9: ['whip'], 10: ['scythe'] };
const KEY = { 1: 'spear', 2: 'bell', 3: 'axe', 4: 'fan', 5: 'gauntlet', 6: 'katana', 7: 'flute', 8: 'hammer', 9: 'whip', 10: 'scythe' };
const GOAL = [5, 7, 9, 10, 11, 12, 13, 14, 15, 17], PLUS = [0, 0, 1, 2, 2, 3, 3, 4, 4, 5];
const DROP = [0, 0, 0.02, 0.06, 0.1, 0.12]; // 技が難しいほど成績が下がる分(80%の人で)
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const setup = (no, noKey, lead = '') => {
  const field = Array.isArray(lead) ? lead : lead ? [lead, ...['Golem', 'Pixie', 'Tiger'].filter((x) => x !== lead)].slice(0, 3) : fieldOf(no), lv = no, slots = Q.beatQuestArmSlotsAt(no); let exp = 0; for (let l = 1; l < lv; l++) exp += Q.beatQuestExpToNext(l);
  const party = { members: field.map((sp) => ({ sp, exp })), bank: {}, techs: {} }, all = [];
  for (let n = no; n >= 1; n--) all.push(...GIVE[n].slice().reverse());
  const forms = all.filter((f) => !(noKey && f === KEY[no])).slice(0, field.length * slots);
  const arms = Q.beatQuestNormalizeArms({ items: forms.map((form, i) => ({ uid: `a${i}`, form, rarity: 'N', tier: 1, plus: PLUS[no - 1], dup: 0 })) }), armWield = {};
  party.members.forEach((m, i) => { armWield[Q.beatQuestMemberKey(m)] = Array.from({ length: 4 }, (_, s) => (forms[i + s * field.length] ? `a${i + s * field.length}` : null)); });
  return { party, equip: { gear: { items: [] }, loadout: {}, arms, armWield, armSlots: slots } };
};
const start = (no, set, foe) => {
  const st = Q.beatQuestTurnStart({ party: set.party, boss: Q.beatQuestStoryBossOf(no), tier: 2, equip: set.equip, progression: true, ch: Math.ceil(no / 10) });
  st.run = { story: no, step: 2, foes: [], seed: 1, firstClear: true };
  if (foe) { if (foe.hp) st.foe.hpMax = st.foe.hp = Math.round(foe.hp); if (foe.atk) for (const k of ['atk', 'pow', 'wise']) st.foe[k] = Math.max(1, st.foe[k] * foe.atk); }
  return st;
};
const perfOf = (r) => { const marv = Math.max(0, r - 0.2), mJ = Math.round(marv * 20); return { rate: r, crit: false, marv, just: marv * 0.3, done: true, mJ, nJ: 20 }; };
// ex … EX を撃ってよい子(null なら撃たない)。撃つかどうかも手順のうち
const play = (st0, plan, rate, ex = null, apart = false) => {
  let st = st0, n = 0, own = 0, fired = 0;
  while (!st.over && n < 90) {
    const now = Q.beatQuestTurnNow(st); n++;
    if (now.who === 'foe') { st = Q.beatQuestTurnApply(st, perfOf(rate), null); st.log = st.log.slice(-2); continue; }
    if (ex && plan[30 + (own % 10)] < 4) { const go = Q.beatQuestExReady(st).filter((i) => ex.includes(i)); if (go.length) { for (const l of apart ? go.map((i) => [i]) : [go]) st = Q.beatQuestExFire(st, l); fired += go.length; if (st.over) break; } }
    const m = st.members[now.i], id = m.techs[plan[own++ % plan.length] % (m.techs.length + 1)], t = id && Q.beatQuestTechById(m.sp, id, m);
    if (!t || Q.beatQuestTechCost(t) > m.guts) { st = Q.beatQuestTurnApply(st, 0, Q.BEAT_QUEST_REST_ID); continue; }
    st = Q.beatQuestTurnApply(st, perfOf(Math.max(0, rate - DROP[Q.beatQuestTechRank(t)] * (1 - rate) / 0.2)), id);
  }
  const left = st.members.reduce((a, m) => a + Math.max(0, m.hp) / m.hpMax, 0) / st.members.length;
  return { win: st.over === 'win', n, left, fired, v: st.over === 'win' ? n - left * 1.5 : 200 + 100 * st.foe.hp / st.foe.hpMax };
};
const best = (st, rate, ex = null, apart = false) => {
  const P = () => Array.from({ length: 40 }, () => Math.floor(rnd() * 5)); let p = P(), b = play(st, p, rate, ex, apart);
  for (let i = 0; i < TRIES; i++) { const q = i % 27 === 26 ? P() : p.slice(); if (i % 27 !== 26) for (let k = 0; k <= i % 3; k++) q[Math.floor(rnd() * (ex ? 40 : 24))] = Math.floor(rnd() * 5); const x = play(st, q, rate, ex, apart); if (x.v <= b.v) { b = x; p = q; } }
  return b;
};
const cell = (no, rate, { noKey = false, foe = null, reps = REPS, ex = null } = {}) => {
  const set = setup(no, noKey), st = start(no, set, foe), l = Array.from({ length: reps }, () => best(st, rate, ex)), w = l.filter((x) => x.win), avg = (k) => w.reduce((a, x) => a + x[k], 0) / Math.max(1, w.length);
  return { win: w.length / reps, n: avg('n'), left: avg('left'), fired: avg('fired') };
};
const show = (c) => (c.win < 0.5 ? '負け' : `${c.n.toFixed(1)}番 残${Math.round(c.left * 100)}%${c.win < 1 ? '△' : ''}`);
if (require.main !== module) { /* 検査から部品だけを使う */ } else if (args.includes('--ex-table')) {
  // 先頭の1体だけが EX を撃つ。同じ手探りの数で「なし」と「あり(ふつう・真)」を比べる
  const [k0] = [Number(arg('--part', -1))], ids = Object.keys(Q.BEAT_QUEST_EX).filter((_, i) => k0 < 0 || i % 4 === k0), mulHp = Number(arg('--hp', 1.3)), no = eps[eps.length - 1];
  for (const sp of ids) { const set = setup(no, false, sp), out = [];
    for (const [ex, best1] of [[null, false], [[0], false], [[0], true]]) { const st = start(no, set); st.foe.hp = st.foe.hpMax = Math.round(st.foe.hpMax * mulHp); st.members[0].xt = best1; const l = Array.from({ length: REPS }, () => best(st, rates[0], ex)), w = l.filter((x) => x.win), a = (k) => w.reduce((n, x) => n + x[k], 0) / Math.max(1, w.length); out.push(`${a('n').toFixed(1)}番 残${Math.round(a('left') * 100)}%${w.length < REPS ? ` 勝${w.length}/${REPS}` : ''}${ex ? ` 撃${a('fired').toFixed(1)}` : ''}`); }
    console.log(`| ${sp} | ${out.join(' | ')} |`); }
} else if (args.includes('--combo-table')) {
  const k0 = Number(arg('--part', -1)), mulHp = Number(arg('--hp', 1.3)), no = eps[eps.length - 1];
  Q.BEAT_QUEST_COMBOS.forEach((c, k) => { if (k0 >= 0 && k % 4 !== k0) return; const n = c.sps.length, set = setup(no, false, n === 3 ? c.sps : [...c.sps, ['Mocchi', 'Plant', 'Mia', 'Zan', 'Tiger'].find((s) => !c.sps.includes(s))]), st = start(no, set), team = c.sps.map((_, i) => i); st.foe.hp = st.foe.hpMax = Math.round(st.foe.hpMax * mulHp); st.members.forEach((m) => { m.x = m.sp && c.sps.includes(m.sp) ? 40 : 0; });
    const [a, b] = [true, false].map((apart) => { const l = Array.from({ length: REPS }, () => best(st, rates[0], team, apart)); return { n: l.reduce((s, x) => s + x.n, 0) / REPS, left: l.reduce((s, x) => s + x.left, 0) / REPS, win: l.filter((x) => x.win).length }; });
    console.log(`${(b.n - a.n).toFixed(1)}番 | ${c.id} ${c.name} | ${a.n.toFixed(1)}番 残${Math.round(a.left * 100)}% → ${b.n.toFixed(1)}番 残${Math.round(b.left * 100)}%${a.win + b.win < REPS * 2 ? ` 勝${a.win}/${b.win}` : ''}`); });
} else if (args.includes('--combo-gain')) {
  // 傷つき(ライフ50%)・ガッツ40の隊が、攻撃を --atk 倍(初めは2)にした敵に、初めの番に撃つ。その後 --turns 番(初めは12)を、同じくじの手順で続ける。1番 = 別々に撃った時の1番ぶんのダメージ
  const k0 = Number(arg('--part', -1)), no = eps[eps.length - 1], T = Number(arg('--turns', 12));
  Q.BEAT_QUEST_COMBOS.forEach((c, k) => { if (k0 >= 0 && k % 4 !== k0) return; const n = c.sps.length, set = setup(no, false, n === 3 ? c.sps : [...c.sps, ['Mocchi', 'Plant', 'Mia', 'Zan', 'Tiger'].find((s) => !c.sps.includes(s))]), st0 = start(no, set), team = c.sps.map((_, i) => i);
    st0.foe.hp = st0.foe.hpMax = 9e6; for (const q of ['atk', 'pow', 'wise']) if (st0.foe[q]) st0.foe[q] = Math.round(st0.foe[q] * Number(arg('--atk', 2))); st0.members.forEach((m) => { m.x = 0; m.guts = 40; m.hp = Math.round(m.hpMax * 0.5); }); team.forEach((i) => { st0.members[i].x = 100; st0.members[i].xq = rates[0]; });
    const sum = [[0, 0, 0], [0, 0, 0]];
    for (let r = 0; r < REPS; r++) { const plan = Array.from({ length: T }, () => rnd()); [true, false].forEach((apart, z) => {
      let st = JSON.parse(JSON.stringify(st0)), own = 0, life = 0; for (let i = 0; i < 200 && !st.over && own < T; i++) { const now = Q.beatQuestTurnNow(st); if (now.who === 'foe') { st = Q.beatQuestTurnApply(st, perfOf(rates[0]), null); continue; }
        if (!own) for (const l of apart ? team.map((x) => [x]) : [team]) st = Q.beatQuestExFire(st, l);
        const m = st.members[now.i], can = m.techs.filter((id) => { const t = Q.beatQuestTechById(m.sp, id, m); return t && Q.beatQuestTechCost(t) <= m.guts; }), id = can[Math.floor(plan[own++] * can.length)]; st = Q.beatQuestTurnApply(st, id ? perfOf(rates[0]) : 0, id || Q.BEAT_QUEST_REST_ID); life += st.members.reduce((a, x) => a + Math.max(0, x.hp) / x.hpMax, 0) / 3 / T; }
      sum[z][0] += st.foe.hpMax - st.foe.hp; sum[z][1] += life; if (st.over) sum[z][2] += 1; }); }
    const one = sum[0][0] / T; console.log(`${c.id} | ${c.kind || ''} | ${((sum[1][0] - sum[0][0]) / one).toFixed(1)} | ${Math.round((sum[1][1] - sum[0][1]) / REPS * 100)} | 残${sum.map((x) => Math.round(x[1] / REPS * 100)).join('→')} 負${sum.map((x) => x[2]).join('→')}`); });
} else if (args.includes('--ex')) {
  const mulHp = Number(arg('--hp', 1.3)), all = [0, 1, 2];
  for (const no of eps) console.log(`| ${no} | ${rates.map((r) => { const hp = Math.round(start(no, setup(no)).foe.hpMax * mulHp), a = cell(no, r), b = cell(no, r, { foe: { hp }, ex: all }); return `${show(a)} → ${show(b)} 撃${b.fired.toFixed(1)}`; }).join(' | ')} |`);
} else if (args.includes('--tune')) {
  for (const no of eps) {
    const base = start(no, setup(no)).foe; let hp = base.hpMax, atk = 1;
    for (let round = 0; round < 2; round++) {
      let lo = 40, hi = 12000; for (let i = 0; i < 9; i++) { const m = Math.sqrt(lo * hi), c = cell(no, 0.8, { foe: { hp: m, atk }, reps: 3 }); if (c.win < 1 || c.n >= GOAL[no - 1]) hi = m; else lo = m; } hp = Math.round(Math.sqrt(lo * hi) / 5) * 5;
      let a = 0.1, b = 6; for (let i = 0; i < 7; i++) { const m = Math.sqrt(a * b), c = cell(no, 0.6, { foe: { hp, atk: m }, reps: 3 }); if (c.win < 1 || c.left < 0.45) b = m; else a = m; } atk = Math.round(a * 100) / 100;
    }
    console.log(`  ${no}: Object.freeze({ hp: ${hp}, atk: ${atk} }),`);
  }
} else {
  for (const no of eps) console.log(`| ${no} | ${(Q.BEAT_QUEST_STORY_QUIRKS[no] || []).map((q) => Q.BEAT_QUEST_QUIRKS[q].name).join('+')} | ${rates.map((r) => `${show(cell(no, r, { noKey: true }))} → ${show(cell(no, r))}`).join(' | ')} |`);
}
module.exports = { Q, cell, setup, start, play, perfOf };
