#!/usr/bin/env node
// ビートクエスト: 全部入りの計算(数字のまとめ役・r1223-404・405)。戦いは本体の計算そのもの(武器・サブ・Lv・EX・合体技・癖・防具)。保存・通信なし。
//   node total-sim.js <tools/mode の場所> --mode story|roles|gear [--rates 40,60,80,95] [--armor none|standard|r3] [--reps 30] [--part 0/4] [--eps 1-10]
//   選び方は「ふつうの人」: 弱ったら守りと回復、あとは威力の高い技に寄せたくじ。前の farm-sim は t.pow を見ていて寄せが効いていなかった(--old-pick でその形)
//   敵の数は本体の表のまま使う。ここで倍率を掛けない(前の farm-sim は体力1.4倍・攻撃1.9倍を掛けていた)
'use strict';
const path = require('path'), args = process.argv.slice(3), arg = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d), DIR = path.resolve(process.argv[2]);
const vm = require('vm'), run0 = vm.runInNewContext, X = JSON.parse(arg('--set', '{}'));
// 数の試し: 本体の文字を書き替えて読む(--set '{"元の文字":"新しい文字"}')。1か所だけに当たらない時は止める
vm.runInNewContext = (code, ...r) => { let c = code.replace('({ BEAT_QUEST_COMBOS,', '({ BEAT_QUEST_ARM_ROLES, BEAT_QUEST_ARM_RULE, BEAT_QUEST_ARM_GROW, beatQuestArmCount, BEAT_QUEST_COMBOS,'); for (const [a, b] of Object.entries(X)) { if (c.split(a).length !== 2) throw Error('書き替えの当たりが1か所でない: ' + a + ' … ' + (c.split(a).length - 1)); c = c.replace(a, b); } return run0(c, ...r); };
// 防具の並べ方(commonOf)は、本体の測定の道具の物をそのまま借りる
const Mod = require('module'), comp0 = Mod.prototype._compile; Mod.prototype._compile = function (c, f) { return comp0.call(this, f.endsWith('beat-quest-measure.js') ? c + '\nmodule.exports.commonOf = commonOf;' : c, f); };
const B = require(path.join(DIR, 'beat-quest-arm-balance.js')), M = require(path.join(DIR, 'beat-quest-measure.js')), { Q } = B; vm.runInNewContext = run0;
const HARD = [0, 0, 0.02, 0.06, 0.1, 0.12], CARE = ['bell', 'flute', 'fan', 'tome'], SPS = Object.keys(Q.BEAT_QUEST_EX), OLD = args.includes('--old-pick');
let s = 5; const seed = (n) => { s = (n * 2654435761 + 11) >>> 0; for (let i = 0; i < 3; i++) rnd(); }, rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const pick = (st, m) => {
  const c = m.techs.map((id) => ({ id, t: id && Q.beatQuestTechById(m.sp, id, m) })).filter((x) => x.t && Q.beatQuestTechCost(x.t) <= m.guts); if (!c.length) return null;
  const g = c.filter((x) => CARE.includes(x.t.form)); if (st.members.some((x) => x.hp > 0 && x.hp / x.hpMax < 0.55) && g.length && rnd() < 0.75) return g[Math.floor(rnd() * g.length)].id;
  const a = c.filter((x) => !g.includes(x) || rnd() < 0.3), l = a.length ? a : c; l.sort((x, y) => (OLD ? 0 : y.t.power - x.t.power)); return l[Math.floor(rnd() * rnd() * l.length)].id;
};
// EX: all たまったらすぐ全員 / none 撃たない / solo 1体ずつ別々 / combo 合体技になるまで待つ
const fire = (st, ex) => {
  const r = Q.beatQuestExReady(st); if (!r.length || ex === 'none') return st;
  if (ex === 'solo') { for (const i of r) if (!st.over) st = Q.beatQuestExFire(st, [i]); return st; }
  if (ex === 'combo') { let go = null; if (r.length === 3 && Q.beatQuestComboFind(r.map((i) => st.members[i].sp))) go = r; for (let a = 0; !go && a < r.length; a++) for (let b = a + 1; b < r.length; b++) if (Q.beatQuestComboFind([st.members[r[a]].sp, st.members[r[b]].sp])) go = [r[a], r[b]]; return go ? Q.beatQuestExFire(st, go) : st; }
  return Q.beatQuestExFire(st, r);
};
const fight = (st, rate, { ex = 'all', max = 90, choose = pick } = {}) => {
  let n = 0, own = 0; const hp0 = st.foe.hp;
  while (!st.over && n < max) {
    const now = Q.beatQuestTurnNow(st), wave = rate ? Math.max(0, Math.min(1, rate + (rnd() - 0.5) * 0.12)) : 0; n++;
    if (now.who === 'foe') { st = Q.beatQuestTurnApply(st, B.perfOf(wave), null); st.log = st.log.slice(-2); continue; }
    st = fire(st, ex); if (st.over) break; own++; const m = st.members[now.i], id = choose(st, m);
    st = id ? Q.beatQuestTurnApply(st, B.perfOf(Math.max(0, wave - HARD[Q.beatQuestTechRank(Q.beatQuestTechById(m.sp, id, m))] * (1 - rate) / 0.2)), id) : Q.beatQuestTurnApply(st, 0, Q.BEAT_QUEST_REST_ID);
  }
  return { win: st.over === 'win' ? 1 : 0, n, own, left: st.members.reduce((a, m) => a + Math.max(0, m.hp) / m.hpMax, 0) / st.members.length, dealt: hp0 - Math.max(0, st.foe.hp), hp: hp0 };
};
// 隊: no 話 / team 種族(無ければくじ) / forms 武器の並び(無ければその話までに受け取る物) / armor / w 武器の育ち / lv
const squad = (no, { team, forms, armor = 'none', w = {}, lv = no, shuffle = false } = {}) => {
  const set = B.setup(no, false, team || ''); let exp = 0; for (let l = 1; l < lv; l++) exp += Q.beatQuestExpToNext(l); set.party.members.forEach((m) => { m.exp = exp; });
  let items = set.equip.arms.items; if (shuffle) { const f = items.map((x) => x.form).sort(() => rnd() - 0.5); items = items.map((x, i) => ({ ...x, form: f[i] })); }
  if (forms) items = items.map((x, i) => ({ ...x, form: forms[i % forms.length] })); set.equip.arms = Q.beatQuestNormalizeArms({ items: items.map((x, i) => ({ ...x, ...(typeof w === 'function' ? w(x, i) : w) })) });
  if (armor !== 'none') { const c = M.commonOf(set.party.members, armor); set.equip.common = c; } return set;
};
const avg = (l, k) => l.reduce((a, x) => a + x[k], 0) / Math.max(1, l.length), sum = (l) => { const w = l.filter((x) => x.win); return { win: avg(l, 'win'), n: avg(w, 'n'), left: avg(w, 'left') }; };
module.exports = { Q, B, M, SPS, seed, rnd, pick, fight, squad, avg, sum, arg, CARE };
// 考える人: 手順をくり返し試して、いちばん早く倒せる物を選ぶ(武器の出番・育ちの差を見る時)。w0 … 番 − 残りライフ×1.5
const think = (st, rate, tries, ex = 'all') => {
  const P = () => Array.from({ length: 30 }, () => Math.floor(rnd() * 5)), sd = Math.floor(rnd() * 1e9), go = (p) => { const k = s; seed(sd); let i = 0; const r = fight(st, rate, { ex, choose: (x, m) => { const id = m.techs[p[i++ % 30] % (m.techs.length + 1)], t = id && Q.beatQuestTechById(m.sp, id, m); return t && Q.beatQuestTechCost(t) <= m.guts ? id : null; } }); s = k; return { ...r, v: r.win ? r.n - r.left * 1.5 : 200 - r.dealt / st.foe.hpMax * 100 }; };
  let p = P(), b = go(p); for (let i = 0; i < tries; i++) { const q = i % 23 === 22 ? P() : p.slice(); for (let k = 0; k <= i % 3; k++) q[Math.floor(rnd() * 30)] = Math.floor(rnd() * 5); const x = go(q); if (x.v <= b.v) { b = x; p = q; } } return b;
};
module.exports.think = think;
if (require.main === module && arg('--mode', 'story') === 'roles') {
  // 20種から12種をくじで選んだ隊。その武器が入った隊と入っていない隊の差(+ は早くなる)を出す
  const [PK, PN] = arg('--part', '0/1').split('/').map(Number), N = Number(arg('--reps', 60)), rate = Number(arg('--rates', '80')) / 100, all = Object.keys(Q.BEAT_QUEST_ARM_ROLES), NO = Number(arg("--no", 10)), out = [];
  for (let k = PK; k < N; k += PN) { seed(9000 + k); const team = []; while (team.length < 3) { const x = SPS[Math.floor(rnd() * SPS.length)]; if (!team.includes(x)) team.push(x); }
    const forms = all.slice().sort(() => rnd() - 0.5).slice(0, 12), r = think(B.start(NO, squad(NO, { team, forms, armor: arg('--armor', 'none') })), rate, Number(arg('--tries', 60))); out.push([forms, r.win, r.n, r.left]); }
  console.log(JSON.stringify(out));
} else if (require.main === module && arg('--mode', 'story') === 'vary') {
  // 1つだけ変えた時の番。同じ隊・同じくじで比べる。隊は合体技の組(3体)
  const [PK, PN] = arg('--part', '0/1').split('/').map(Number), N = Number(arg('--reps', 60)), rate = Number(arg('--rates', '80')) / 100, NO = Number(arg('--no', 10)), out = {}, T3 = Q.BEAT_QUEST_COMBOS.filter((c) => c.sps.length === 3).map((c) => c.sps), one = (o) => (x, i) => (i % 3 ? {} : o);
  const V = { 'もと': {}, 'EXなし': { ex: 'none' }, 'EX 1体ずつ': { ex: 'solo' }, 'EX 合体だけ待つ': { ex: 'combo' }, '強化+10': { w: { plus: 10 } }, '重ねる5本': { w: { dup: 5 } }, 'エピック': { w: { rarity: 'R' } }, '伝説': { w: { rarity: 'L' } }, '装備ランク2': { w: { tier: 2 } }, 'Lv+5': { lv: NO + 5 }, 'Lv+5・1体だけ': { lead: NO + 5 }, '防具4品': { armor: 'standard' }, '防具4品 +10・★3・ライフ刻印': { armor: 'hp' }, '武器も防具も全部': { w: { rarity: 'L', plus: 10, dup: 5 }, armor: 'hp', lv: NO + 5 }, '自分の技だけ(武器なし)': { bare: 1 } };
  const W = { '武器なし': { bare: 1 }, '初めの武器(ふつう・+0)': { w: { plus: 0 } }, 'ふつう・+5': { w: { plus: 5 } }, 'エピック・+5': { w: { plus: 5, rarity: 'R' } }, '伝説・+10・重ねる5本': { w: { plus: 10, rarity: 'L', dup: 5 } } };
  for (let k = PK; k < N; k += PN) for (const [name, v] of Object.entries(args.includes('--weapons') ? W : V)) { seed(700 + k); const team = T3[Math.floor(rnd() * T3.length)], o = { team, shuffle: true, armor: v.armor || 'none', w: v.w || {}, lv: v.lv || NO }, set = squad(NO, o); if (v.lead) { let e = 0; for (let l = 1; l < v.lead; l++) e += Q.beatQuestExpToNext(l); set.party.members[0].exp = e; } if (v.bare) set.equip.arms = Q.beatQuestNormalizeArms({ items: [] });
    const r = think(B.start(NO, set), rate, Number(arg('--tries', 40)), v.ex || 'all'); (out[name] = out[name] || []).push([r.win, args.includes('--weapons') ? r.n * r.hp / Math.max(1, r.dealt) : r.n, r.left, 1]); }
  console.log(JSON.stringify(out));
} else if (require.main === module) {
  const REPS = Number(arg('--reps', 30)), [PK, PN] = arg('--part', '0/1').split('/').map(Number), rates = arg('--rates', '40,60,80,95').split(',').map((x) => x / 100), [e0, e1] = arg('--eps', '1-10').split('-').map(Number), out = {};
  const armor = arg('--armor', 'none'), lvUp = Number(arg('--lv-up', 0));
  for (let no = e0; no <= (e1 || e0); no++) for (const rate of rates) for (let k = PK; k < REPS; k += PN) {
    seed(no * 1000 + k); const team = []; while (team.length < Math.min(3, no)) { const x = SPS[Math.floor(rnd() * SPS.length)]; if (!team.includes(x)) team.push(x); }
    const st = B.start(no, squad(no, { team, armor, shuffle: true, lv: no + lvUp })), r = fight(st, rate, { ex: arg('--ex', 'all') }); (out[`${no}|${rate}`] = out[`${no}|${rate}`] || []).push([r.win, r.n, r.left]);
  }
  console.log(JSON.stringify(out));
}
