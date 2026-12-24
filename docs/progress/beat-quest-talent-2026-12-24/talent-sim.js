#!/usr/bin/env node
// 節目の能力・刻印・専用武器を、本体の戦いの計算に外から足して測る(TALENTS.md・UNIQUES.md・INSCRIPTIONS.md の表)。保存・通信なし。
//   node talent-sim.js <tools/mode の場所> --set common|own|uniq|insc|pairs|build [--rate 80] [--part 0/4] [--n 40] [--tries 90] [--more 40]
//   本体に第1章のやさしい敵とゲージの分が入った後は、--boost 0 --hp 1 を付ける(二重に足さない)
//   同じ隊・同じ手順から始めて「無し」と「有り」を同じ回数だけ探し直し、差を見る。能力は3体ともに持たせる(1体ぶんは、だいたい1/3)
//   入れていない物: クリティカルは平均の伸びで代用・属性と個性の相性は見ない
'use strict';
const path = require('path'), args = process.argv.slice(3), arg = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
// 本体の計算から、測るのに要る関数だけを追加で取り出す(本体の道具は書き替えない)
const vm = require('vm'), run0 = vm.runInNewContext, MORE_Q = ['beatQuestArmApply', 'beatQuestArmCount', 'beatQuestArmPut', 'beatQuestExHit', 'BEAT_QUEST_ARM_BUFFS', 'BEAT_QUEST_ARM_ROLES'];
vm.runInNewContext = (code, ...r) => run0(code.replace('({ BEAT_QUEST_COMBOS,', `({ ${MORE_Q.join(', ')}, BEAT_QUEST_COMBOS,`), ...r);
const B = require(path.resolve(process.argv[2], 'beat-quest-arm-balance.js')), { Q } = B; vm.runInNewContext = run0;
const T = require('./talents.js'), U = require('./uniques.js'), C = T.CAPS;
const SET = arg('--set', 'common'), RATE = Number(arg('--rate', 80)) / 100, N = Number(arg('--n', 40)), TRIES = Number(arg('--tries', 90)), MORE = Number(arg('--more', 40)), HP = Number(arg('--hp', 1.35)), ATK = Number(arg('--atk', 1)), [PK] = arg('--part', '0/1').split('/').map(Number);
const HARD = [0, 0, 0.02, 0.06, 0.1, 0.12], LEFT = 30, BOOST = Number(arg('--boost', 0.25)); // 本体に「次の合体技 +25%」が入った枝では --boost 0
let s = 11 + PK * 977; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const comboIn = (st, r) => { if (r.length === 3 && Q.beatQuestComboFind(r.map((i) => st.members[i].sp))) return r; for (let a = 0; a < r.length; a++) for (let b = a + 1; b < r.length; b++) if (Q.beatQuestComboFind([st.members[r[a]].sp, st.members[r[b]].sp])) return [r[a], r[b]]; return null; };
const SUPPORT = ['stick', 'bell', 'flute', 'fan', 'baton', 'tome', 'whip', 'staff', 'axe', 'hammer', 'sword', 'gauntlet'], WEAK = ['whip', 'staff', 'axe'], BUFF = ['fan', 'baton', 'bell'], HEAL = ['bell', 'flute'];
const sum = (fx, k) => fx.reduce((n, p) => n + (p[0] === k ? p[1] : 0), 0), has = (fx, k) => fx.find((p) => p[0] === k);
// FX … 隊員ごとの部品の並び
const prep = (st0, FX) => {
  const st = JSON.parse(JSON.stringify(st0));
  st.members.forEach((m, i) => { const fx = FX[i], cut = Math.min(C.guts, sum(fx, 'guts')), sub = sum(fx, 'subFx'), sg = sum(fx, 'subGuts');
    m.techs.forEach((id, k) => { const t = m.wt[id]; if (!t) return; if (k > 0 && sub) t.fxUp *= 1 + sub; const c = Math.min(C.guts, cut + (k > 0 ? sg : 0)); if (c) t.guts = Math.max(5, t.guts - c); if (has(fx, 'uguts') && has(fx, 'uniq')[1] === t.form) t.guts -= sum(fx, 'uguts'); });
    m.x = Math.min(100, m.x + Math.min(C.start, sum(fx, 'start'))); if (has(fx, 'dodge')) m.dodge = (Number(m.dodge) || 0) + sum(fx, 'dodge');
    const sh = FX.reduce((n, f) => Math.max(n, sum(f, 'shield')), 0) * (SET === 'own' ? 1 : 1); if (sh) m.sh = Math.round(m.hpMax * sh); });
  return st;
};
const WAVE = [0.05, -0.04, 0.02, -0.06, 0.04, 0, -0.02, 0.06, -0.05, 0.03]; // 人の成績は番ごとに上下する
const play = (st0, plan, rate0, FX) => {
  let rate = rate0;
  let st = prep(st0, FX), n = 0, own = 0, mood = 0, acts = 0, all = 0, last = -1, run = 0, ferry = 0, echo = 0, wind = 0, lastTech = null, subNow = -1, roots = 0, moved = false, round = st.round;
  const P = FX.map(() => ({ prev: '', kinds: new Set(), streak: 0, acted: 0, parry: 0, hurt: 0, mate: 0, weak: 0, buff: 0, tome: 0, sup: null, mates: 0, end: 0, free: 0, box: 0, long: 0, cover: 0, store: 0, third: 0, rest: 0 }));
  const veil = { v: 0 }, hit = (v) => { if (v > 0 && !st.over) { st.foe.hp = Math.max(0, st.foe.hp - Math.round(v)); if (!st.foe.hp) { st.killed = true; st.over = 'win'; } } };
  const heal = (m, r) => { if (m.hp > 0) m.hp = Math.min(m.hpMax, m.hp + Math.round(m.hpMax * r)); }, teamT = 1 - FX.reduce((a, f) => a * (1 - sum(f, 'teamTough')), 1), soft = 1 - FX.reduce((a, f) => a * (1 - sum(f, 'foeSoft')), 1), cheer = FX.map((f) => has(f, 'cheer')).find(Boolean), pud = FX.map((f) => has(f, 'pudding')).find(Boolean), rootFx = FX.map((f) => has(f, 'root')).find(Boolean);
  const gain = (i, x0) => { const m = st.members[i]; if (m.x > x0) m.x = Math.min(100, x0 + (m.x - x0) * (1 + Math.min(C.gain, sum(FX[i], 'gain') + (subNow === i ? sum(FX[i], 'subGain') : 0)))); };
  const weaks = () => ['defDown', 'atkDown', 'elWeak'].filter((k) => st.foe.ad && st.foe.ad[k] && st.foe.ad[k].t > 0).length;
  while (!st.over && n < 90) {
    if (st.round !== round) { round = st.round; moved = false; FX.forEach((f) => { const v = sum(f, 'nurse'); if (v) { const w = st.members.filter((m) => m.hp > 0).sort((a, b) => a.hp / a.hpMax - b.hp / b.hpMax)[0]; if (w) heal(w, v); } }); }
    const now = Q.beatQuestTurnNow(st), x0 = st.members.map((m) => m.x), h0 = st.members.map((m) => m.hp), f0 = st.foe.hp, w0 = weaks(); rate = Math.min(1, rate0 + WAVE[n % 10]); n++;
    if (now.who === 'foe') {
      const cov = st.members.findIndex((m) => m.hp > 0 && m.ac && m.ac.t > 0);
      // 軽減は本体の「EX の受けるダメージ」と同じ入れ物に、この番だけ重ねる
      const cut = st.members.map((_, i) => 1 - (1 - Math.min(C.tough, sum(FX[i], 'tough'))) * (1 - teamT) * (1 - (w0 ? soft : 0)) * (1 - veil.v)), take0 = st.members.map((m) => (m.xb && m.xb.take && m.xb.take.t > 0 ? m.xb.take.v : null));
      st.members.forEach((m, i) => { if (cut[i]) { m.xb = m.xb || {}; m.xb.take = { v: 1 - (1 - (take0[i] || 0)) * (1 - cut[i]), t: take0[i] === null ? 9 : m.xb.take.t }; } });
      let nx = Q.beatQuestTurnApply(st, B.perfOf(rate), null); const save = nx.members.map((m, i) => (h0[i] > 0 && !(m.hp > 0) && has(FX[i], 'endure') && !P[i].end ? i : -1)).filter((i) => i >= 0);
      if (save.length) { save.forEach((i) => { st.members[i].sh = 1e9; P[i].end = 1; }); nx = Q.beatQuestTurnApply(st, B.perfOf(rate), null); save.forEach((i) => { nx.members[i].sh = 0; nx.members[i].hp = Math.max(1, Math.round(nx.members[i].hpMax * sum(FX[i], 'endure'))); }); }
      st = nx; st.members.forEach((m, i) => { if (cut[i] && m.xb && m.xb.take) { if (take0[i] === null) delete m.xb.take; else m.xb.take.v = take0[i]; } }); st.log = st.log.slice(-2); acts++;
      st.members.forEach((m, i) => {
        if (h0[i] > m.hp) { P[i].hurt = 1; P.forEach((p, k) => { if (k !== i) p.mate = 1; }); }
        P[i].parry = rate >= 0.8 ? 1 : 0; if (rate >= 0.6 && has(FX[i], 'ear80')) st.members.forEach((y) => heal(y, sum(FX[i], 'ear80'))); gain(i, x0[i]);
      });
      if (cov >= 0) P[cov].cover = Math.min(3, P[cov].cover + 1); veil.v = 0; continue;
    }
    const i = now.i, d = plan[30 + (own % 20)], ready = Q.beatQuestExReady(st);
    if (ready.length && d < 8) {
      const c = comboIn(st, ready), back = (k) => { const e = sum(FX[k], 'encore'); st.members[k].x = Math.min(100, st.members[k].x + e); };
      if (c) { st = Q.beatQuestExFire(st, c); const r = st.log.find((x) => x.k === 'ex' && x.combo && !x.up); if (r) { r.up = 1; hit(r.v * BOOST * Math.min(3, mood)); r.list.forEach((x) => hit(x.v * sum(FX[x.i], 'exHit'))); } mood = 0; c.forEach(back); }
      for (const k of ready) if (!st.over && !(c && c.includes(k))) { const b = st.foe.hp; st = Q.beatQuestExFire(st, [k]); st.members[k].x = LEFT; back(k); hit((b - st.foe.hp) * sum(FX[k], 'exHit')); mood++; }
      if (st.over) break;
    }
    const m = st.members[i], fx = FX[i], p = P[i], id = m.techs[plan[own++ % 30] % (m.techs.length + 1)], t = id && Q.beatQuestTechById(m.sp, id, m), u = t && has(fx, 'uniq') && has(fx, 'uniq')[1] === t.form ? fx : [], f1 = st.foe.hp, h1 = st.members.map((y) => y.hp), x1 = st.members.map((y) => y.x), g1 = m.guts, cost = t ? Q.beatQuestTechCost(t) : 0;
    const free = has(fx, 'free') && (p.free + 1) % 3 === 0, need = Math.round(cost * (wind ? 1 - wind : 1));
    if (!t || need > m.guts) { st = Q.beatQuestTurnApply(st, 0, Q.BEAT_QUEST_REST_ID); heal(st.members[i], sum(fx, 'restHeal')); p.streak = 0; p.rest = 1; p.store = Math.min(4, p.store + 1); if (last !== i) last = i; P.forEach((q, k) => { if (k === i) { q.hurt = q.mate = q.mates = 0; } }); continue; }
    if (need < cost) m.guts += cost - need;
    let perf = B.perfOf(Math.max(0, rate - HARD[Q.beatQuestTechRank(t)] * (1 - rate) / 0.2)); const prevTech = lastTech, sup = SUPPORT.includes(t.form), sub = m.techs.indexOf(id) > 0, swap = p.prev && p.prev !== id, buffs = Q.beatQuestArmCount(m.ab, Q.BEAT_QUEST_ARM_BUFFS), low = m.hp <= m.hpMax * 0.5, big = cost >= 40, foeLow = st.foe.hp <= st.foe.hpMax * 0.3, ear = has(fx, 'ear') && perf.rate >= 0.6 && perf.rate < 0.8;
    if (ear) m.wt[id].fxUp *= 1.25;
    p.kinds.add(id); const first = !moved, cond = { main: !sub, sub, swap, kinds: p.kinds.size, low, opener: !p.acted, rich: g1 >= 70, big, buffs: buffs >= 2, weaks: w0 >= 2, foeLow, streak: p.streak, parry: p.parry, hurt: p.hurt, mateHurt: p.mate, afterWeak: p.weak, afterBuff: p.buff, alt: p.sup !== null && p.sup !== sup, mates: p.mates, round: st.round - 1, always: 1, first, chase: w0 > 0, rested: p.rest, again2: p.tome, again: p.prev === id };
    let up = 0, crit = 0, bolt = 0; for (const [k, c, v, mx] of fx) if (k === 'up') up += v * Math.min(mx || 1, Number(cond[c])); else if (k === 'crit' && cond[c]) crit += v; else if (k === 'bolt' && cond[c]) bolt += v;
    up = Math.min(C.up, up); const box = has(fx, 'box'); if (box && p.box % 3 === 0) up += box[1]; if (free) up += has(fx, 'free')[1];
    // 専用武器(持っている武器の技の時だけ)
    const eat = has(u, 'eat'), store = has(fx, 'store'), third = has(u, 'third'), cu = has(fx, 'coverUp'); let extra = 0;
    if (eat) { const left = Math.max(0, m.guts - cost); extra += Math.min(eat[2], Math.floor(left / 10) * eat[1]); m.guts -= left; }
    if (cu && p.cover) { extra += cu[1] * p.cover; } if (has(u, 'store')) { extra += p.store * store[1]; } if (third && p.third % 3 === 2) extra += third[1] - 1; if (pud && m.sh > 0) extra += pud[1]; if (cheer) extra += cheer[1] * Math.min(cheer[2], run);
    const down = st.foe.ad.defDown && st.foe.ad.defDown.t > 0; if (rootFx && down) { extra += rootFx[1] * Math.min(rootFx[2], roots); roots++; } else roots = 0;
    const regen0 = has(u, 'spill');
    st = Q.beatQuestTurnApply(st, perf, id); const me = st.members[i]; if (ear) me.wt[id].fxUp /= 1.25; const dmg = Math.max(0, f1 - st.foe.hp);
    hit(dmg * ((1 + up) * (1 + extra) * (1 + Math.min(C.crit, crit) / 100 * 0.3) * (1 + bolt + echo) * (1 + ferry) - 1)); ferry = echo = wind = 0; if (cu && p.cover) p.cover = 0;
    if (!st.over) {
      const pay = sum(fx, 'pay'); if (pay) me.hp = Math.max(1, me.hp - Math.round(me.hpMax * pay)); if (box) { if (p.box % 3 === 1) me.guts = Math.min(100, me.guts + box[2]); if (p.box % 3 === 2) heal(me, box[3]); p.box++; }
      const hv = Math.min(C.heal, sum(fx, 'heal')); if (hv) st.members.forEach((y, k) => { if (y.hp > h1[k]) y.hp = Math.min(y.hpMax, y.hp + Math.round((y.hp - h1[k]) * hv)); });
      if (free) me.guts = Math.min(100, me.guts + need); p.free++; if (sup && !WEAK.includes(t.form) && has(fx, 'supGuts') && [...BUFF, ...HEAL].includes(t.form)) st.members.forEach((y, k) => { if (k !== i && y.hp > 0) y.guts = Math.min(100, y.guts + sum(fx, 'supGuts')); }); if (has(fx, 'supGauge') && [...BUFF, ...HEAL].includes(t.form)) st.members.forEach((y, k) => { if (k !== i && y.hp > 0) y.x = Math.min(100, y.x + sum(fx, 'supGauge')); });
      if (BUFF.includes(t.form)) { if (has(fx, 'supHeal')) st.members.forEach((y) => heal(y, sum(fx, 'supHeal'))); if (has(fx, 'long') && p.long < sum(fx, 'long')) { p.long++; const k = t.form === 'fan' ? 'defUp' : t.form === 'bell' ? 'regen' : 'atkUp'; st.members.forEach((y) => { if (y.ab && y.ab[k]) y.ab[k].t++; }); } }
      if (HEAL.includes(t.form)) veil.v = Math.max(veil.v, sum(fx, 'veil')); if (has(fx, 'ovation') && perf.rate >= 0.95) st.members.forEach((y, k) => { if (k !== i && y.hp > 0) y.guts = Math.min(100, y.guts + sum(fx, 'ovation')); });
      ferry = sum(fx, 'ferry'); if (has(u, 'echoNext')) echo = has(u, 'echoNext')[1]; if (has(u, 'tailwind')) { wind = has(u, 'tailwind')[1]; ferry += has(u, 'tailwind')[2]; } if (has(fx, 'link') ) ferry += sum(fx, 'link');
      if (third) { if (p.third % 3 === 2 && st.foe.hp > 0) Q.beatQuestArmPut(st.foe.ad, 'defDown', third[2], 1); p.third++; }
      if (regen0) st.members.forEach((y) => { if (y.hp > 0) { const v = y.hpMax * 0.1 * 3, room = y.hpMax - y.hp; y.sh = Math.max(Number(y.sh) || 0, Math.round(Math.min(y.hpMax * regen0[1], Math.max(0, v - room)))); } });
      if (has(u, 'replay') && prevTech && prevTech.i !== i && prevTech.t.form !== 'tome') { const k = st.log; Q.beatQuestArmApply(st, i, { ...prevTech.t, fxUp: (prevTech.t.fxUp || 1) * has(u, 'replay')[1] }, perf, 0); st.log = k; }
      if (has(fx, 'store')) p.store = has(u, 'store') ? 0 : Math.min(4, p.store + 1); all++; const tl = FX.map((f) => has(f, 'tails')).filter(Boolean); if (tl.length && all % tl[0][1] === 0) tl.forEach((x) => hit(Q.beatQuestExHit(JSON.parse(JSON.stringify(st)), i, x[2], rate)));
      lastTech = { i, t };
    }
    run = perf.rate >= 0.6 ? run + 1 : 0; moved = true; p.acted = 1; p.streak++; p.prev = id; p.sup = sup; p.weak = WEAK.includes(t.form) ? 1 : 0; p.buff = BUFF.includes(t.form) ? 1 : 0; p.tome = has(u, 'replay') ? 1 : 0; p.parry = p.hurt = p.mate = p.mates = p.rest = 0; P.forEach((q, k) => { if (k !== i) q.mates++; });
    subNow = sub ? i : -1; st.members.forEach((_, k) => gain(k, x1[k])); subNow = -1; if (t.form === 'fan') st.members.forEach((y, k) => { if (k !== i && y.hp > 0) y.x = Math.min(100, y.x + 8); });
  }
  const left = st.members.reduce((a, m) => a + Math.max(0, m.hp) / m.hpMax, 0) / 3, win = st.over === 'win';
  return { win, n, left, v: win ? n - left * 1.5 : 200 + 100 * st.foe.hp / st.foe.hpMax };
};
const P0 = () => Array.from({ length: 50 }, () => Math.floor(rnd() * 10));
const climb = (st, rate, FX, from, tries, seed) => { const keep = s; if (seed) s = seed; let p = from || P0(), b = play(st, p, rate, FX); for (let i = 0; i < tries; i++) { const q = i % 23 === 22 && !from ? P0() : p.slice(); for (let k = 0; k <= i % 3; k++) q[Math.floor(rnd() * 50)] = Math.floor(rnd() * 10); const x = play(st, q, rate, FX); if (x.v <= b.v) { b = x; p = q; } } if (seed) s = keep; return { ...b, p }; };
const SPS = Object.keys(Q.BEAT_QUEST_EX);
// 隊も武器の持ち方もくじ。uniqForm … その武器を必ず先頭の子のメインに持たせる
const begin = (uniqForm) => {
  const team = []; while (team.length < 3) { const x = SPS[Math.floor(rnd() * SPS.length)]; if (!team.includes(x)) team.push(x); }
  const set = B.setup(10, false, team), items = set.equip.arms.items, all = Object.keys(Q.BEAT_QUEST_ARM_ROLES).sort(() => rnd() - 0.5), forms = [...(uniqForm ? [uniqForm] : []), ...all.filter((f) => f !== uniqForm)].slice(0, 12);
  set.equip.arms = Q.beatQuestNormalizeArms({ items: items.map((x, i) => ({ ...x, form: forms[i], ...(uniqForm && i === 0 ? { rarity: 'R' } : {}) })) });
  const st = B.start(10, set); st.foe.hp = st.foe.hpMax = Math.round(st.foe.hpMax * HP); for (const k of ['atk', 'pow', 'wise']) st.foe[k] *= ATK; st.members.forEach((m) => { m.x = 40; }); return st;
};
const three = (fx) => [fx, fx, fx], INSC = { 'ひびき': ['gain', 0.3], 'はじまり': ['start', 16], '一番手': ['up', 'first', 0.16], 'いたわり': ['heal', 0.3], '追いうち': ['up', 'chase', 0.14], 'ふんばり': ['tough', 0.1], '身軽': ['guts', 4] };
const INEW = { 'つなぎ': ['link', 0.1], 'くり返し': ['up', 'again', 0.2], '身軽(変更案)': ['up', 'swap', 0.12] };
module.exports = { play, begin, climb, three };
if (require.main === module) {
  const rows = {}, add = (k, fx, uniq) => { rows[k] = { fx, uniq }; }, pick = (id) => T.COMMON.find((x) => x.id === id), II = (fx) => fx.map((p) => p.map((v, i) => (i && typeof v === 'number' && !(p[0] === 'up' && i === 3) ? v * 1.5 : v)));
  if (SET === 'common') T.COMMON.forEach((x) => add(x.name, three(x.fx)));
  if (SET === 'own') T.OWN.forEach((x) => add(x.name, three(x.fx)));
  if (SET === 'uniq') U.forEach((x) => add(x.name, [[['uniq', x.form], ...x.fx], [], []], x.form));
  if (SET === 'insc') { Object.entries({ ...INSC, ...INEW }).forEach(([k, p]) => add(k, three([p]))); add('8種ぜんぶ上限', three(Object.values(INSC))); }
  if (SET === 'pairs') { const e = Object.entries({ ...INSC, ...INEW }); e.forEach(([a, p], i) => e.slice(i + 1).forEach(([b, q]) => add(`${a}+${b}`, three([p, q])))); }
  if (SET === 'build') { const mk = (l) => l.flatMap((x) => (x.endsWith('2') ? II(pick(x.slice(0, -1)).fx) : pick(x).fx)), IN = Object.values(INSC);
    const B1 = { 'サブの達人': ['sub_stage', 'swap_beat', 'sub_craft', 'quartet', 'sub_light'], 'メインひとすじ': ['heartbeat', 'swap_beat', 'solo', 'parry', 'opening'], 'EXの達人': ['heartbeat', 'swap_beat', 'solo', 'encore', 'opening', 'prelude'], '守りの達人': ['cloak', 'breath', 'last_note', 'parry', 'ear'] };
    add('Lv10まで(サブの見せ場+持ちかえ)', three(mk(['sub_stage', 'swap_beat']))); for (const [k, l] of Object.entries(B1)) { add(`${k} Lv25〜30`, three(mk(l))); add(`${k}+刻印8種`, three([...mk(l), ...IN])); }
    add('サブの達人 Lv50', three([...mk(['sub_stage2', 'swap_beat2', 'sub_craft2', 'quartet2', 'sub_light', 'dawn'])])); add('サブの達人 Lv50+刻印8種', three([...mk(['sub_stage2', 'swap_beat2', 'sub_craft2', 'quartet2', 'sub_light', 'dawn']), ...IN])); }
  const only = arg('--only', ''), out = {}, none = three([]);
  for (let k = 0; k < N; k++) for (const [name, r] of (() => { const e = Object.entries(rows).filter(([x]) => !only || only.split(',').includes(x)); return e; })()) {
    if (!r.uniq && k >= 0) { if (out._k !== k) { out._k = k; out._st = begin(); out._p = climb(out._st, RATE, none, null, TRIES).p; out._seed = 1 + Math.floor(rnd() * 1e9); out._b = climb(out._st, RATE, none, out._p, MORE, out._seed); } } else { out._st = begin(r.uniq); out._p = climb(out._st, RATE, none, null, TRIES).p; out._seed = 1 + Math.floor(rnd() * 1e9); out._b = climb(out._st, RATE, none, out._p, MORE, out._seed); }
    const x = climb(out._st, RATE, r.fx, out._p, MORE, out._seed), b = out._b; (out[name] = out[name] || []).push([b.win ? 1 : 0, x.win ? 1 : 0, b.n, x.n, b.left, x.left]);
  }
  for (const k of Object.keys(out)) if (k[0] === '_') delete out[k]; console.log(JSON.stringify(out));
}
