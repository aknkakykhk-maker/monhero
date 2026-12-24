#!/usr/bin/env node
// 節目の能力・ボス専用武器・武器の刻印(39-beat-quest-talent.jsx・台帳 r1223-399〜402)が、何番早くなるかを本体の計算そのもので測る。保存・通信なし。
//   node tools/mode/beat-quest-talent-balance.js --set uniq|own|common|insc|build [--rate 80] [--n 24] [--only 名前,名前] [--no 10]
//   同じ隊・同じ手順から始めて「無し」と「有り」を同じ回数だけ探し直し、差を見る(4つに分けて並べて回す)。能力と刻印は3体とも・専用武器は先頭の1体だけ
//   --patch '{"u_greatsword":[["store",0.4,4]]}' … 本体を書き替えずに、専用武器の部品だけ差し替えて試す
'use strict';
const { spawn } = require('child_process'), args = process.argv.slice(2), arg = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const avg = (a) => a.reduce((n, x) => n + x, 0) / Math.max(1, a.length);
const show = (l) => Object.keys(l[0]).map((k) => {
  const a = l.flatMap((x) => x[k]), w = a.filter((x) => x[0] && x[1]), d = w.map((x) => x[2] - x[3]), m = avg(d);
  return { m, t: `| ${k} | ${m.toFixed(2)}番早い(±${Math.sqrt(avg(d.map((x) => (x - m) ** 2)) / Math.max(1, d.length)).toFixed(2)}) | もと${avg(w.map((x) => x[2])).toFixed(1)}番 | 勝ち ${Math.round(avg(a.map((x) => x[0])) * 100)}→${Math.round(avg(a.map((x) => x[1])) * 100)}% | 残り ${Math.round(avg(w.map((x) => x[4])) * 100)}→${Math.round(avg(w.map((x) => x[5])) * 100)}% | ${a.length}組 |` };
}).sort((a, b) => b.m - a.m).map((x) => x.t).join('\n');
const PART = Number(arg('--part', -1));
if (require.main === module && PART < 0) {
  Promise.all([0, 1, 2, 3].map((k) => new Promise((done, bad) => { let o = ''; const c = spawn(process.execPath, [__filename, ...args, '--part', String(k)], { stdio: ['ignore', 'pipe', 'inherit'] }); c.stdout.on('data', (d) => { o += d; }); c.on('close', (e) => (e ? bad(new Error(`失敗 ${e}`)) : done(JSON.parse(o)))); }))).then((l) => console.log(show(l)), (e) => { console.error(e.message); process.exit(1); });
} else {
  const B = require('./beat-quest-arm-balance.js'), { Q } = B, SET = arg('--set', 'uniq'), RATE = Number(arg('--rate', 80)) / 100, N = Number(arg('--n', 24)), TRIES = Number(arg('--tries', 60)), MORE = Number(arg('--more', 40)), NO = Number(arg('--no', 10)), ONLY = arg('--only', ''), PATCH = JSON.parse(arg('--patch', '{}'));
  const HARD = [0, 0, 0.02, 0.06, 0.1, 0.12], WAVE = [0.05, -0.04, 0.02, -0.06, 0.04, 0, -0.02, 0.06, -0.05, 0.03]; // 難しい技で下がる分・番ごとの上下
  let s = 11 + PART * 977; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, SPS = Object.keys(Q.BEAT_QUEST_EX);
  const comboIn = (st, r) => { if (r.length === 3 && Q.beatQuestComboFind(r.map((i) => st.members[i].sp))) return r; for (let a = 0; a < r.length; a++) for (let b = a + 1; b < r.length; b++) if (Q.beatQuestComboFind([st.members[r[a]].sp, st.members[r[b]].sp])) return [r[a], r[b]]; return null; };
  const play = (st0, plan) => {
    let st = st0, n = 0, own = 0;
    while (!st.over && n < 90) {
      const now = Q.beatQuestTurnNow(st), rate = Math.min(1, RATE + WAVE[n % 10]); n++;
      if (now.who === 'foe') { st = Q.beatQuestTurnApply(st, B.perfOf(rate), null); st.log = st.log.slice(-2); continue; }
      const ready = Q.beatQuestExReady(st); if (ready.length && plan[30 + (own % 20)] < 8) { const c = comboIn(st, ready); if (c) st = Q.beatQuestExFire(st, c); for (const k of ready) if (!st.over && !(c && c.includes(k))) st = Q.beatQuestExFire(st, [k]); if (st.over) break; }
      const m = st.members[now.i], id = m.techs[plan[own++ % 30] % (m.techs.length + 1)], t = id && Q.beatQuestTechById(m.sp, id, m);
      st = !t || Q.beatQuestTalentCost(st, now.i, t) > m.guts ? Q.beatQuestTurnApply(st, 0, Q.BEAT_QUEST_REST_ID) : Q.beatQuestTurnApply(st, B.perfOf(Math.max(0, rate - HARD[Q.beatQuestTechRank(t)] * (1 - rate) / 0.2)), id);
    }
    const left = st.members.reduce((a, m) => a + Math.max(0, m.hp) / m.hpMax, 0) / 3, win = st.over === 'win';
    return { win, n, left, v: win ? n - left * 1.5 : 200 + 100 * st.foe.hp / st.foe.hpMax };
  };
  const P0 = () => Array.from({ length: 50 }, () => Math.floor(rnd() * 10));
  const climb = (st, from, tries, seed) => { const keep = s; if (seed) s = seed; let p = from || P0(), b = play(st, p); for (let i = 0; i < tries; i++) { const q = i % 23 === 22 && !from ? P0() : p.slice(); for (let k = 0; k <= i % 3; k++) q[Math.floor(rnd() * 50)] = Math.floor(rnd() * 10); const x = play(st, q); if (x.v <= b.v) { b = x; p = q; } } if (seed) s = keep; return { ...b, p }; };
  // 隊も持ち方もくじ。form … 先頭の子のメインに必ず持たせる武器(エピック)
  const team = (form) => {
    const l = []; while (l.length < 3) { const x = SPS[Math.floor(rnd() * SPS.length)]; if (!l.includes(x)) l.push(x); }
    const set = B.setup(10, false, l), items = set.equip.arms.items, all = Object.keys(Q.BEAT_QUEST_ARM_ROLES).map((f) => [rnd(), f]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), forms = [...(form ? [form] : []), ...all.filter((f) => f !== form)].slice(0, 12);
    set.equip.arms = Q.beatQuestNormalizeArms({ items: items.map((x, i) => ({ ...x, form: forms[i], ...(form && i === 0 ? { rarity: 'R' } : {}) })) }); return set;
  };
  // 部品を直接持たせる(刻印・専用武器の保存の形は、まだ武器に付いていない)
  const begin = (set, fx, uniq) => {
    const eq = { ...set.equip }, items = eq.arms.items.map((w, i) => (uniq && i === 0 ? { ...w, uniq } : w)); eq.arms = { ...eq.arms, items }; eq.talent = { perks: {} };
    if (fx) eq.arms = { ...eq.arms, items: items.map((w, i) => (i < 3 ? { ...w, insc: [{ id: 'start', v: 3 }] } : w)) }; // 状態を作らせるための仮の印。下で部品ごと入れ替える
    const st = B.start(NO, { ...set, equip: eq }); if (fx) st.members.forEach((m) => { m.tl.fx = fx; m.x = 40; });
    if (fx) { const sum = (k) => fx.reduce((n, p) => n + (p[0] === k ? p[1] : 0), 0); st.members.forEach((m) => { m.x = Math.min(100, m.x + Math.min(18, sum('start'))); m.dodge = sum('dodge'); m.tl.linger = sum('linger'); m.sh = Math.round(m.hpMax * sum('shield')); for (const t of Object.values(m.wt)) if (t.id !== m.tl.main) t.fxUp *= 1 + sum('subFx'); }); }
    if (uniq && PATCH[uniq]) { const m = st.members[0]; m.tl.fx = PATCH[uniq]; const g = PATCH[uniq].find((p) => p[0] === 'uguts'), b = Q.BEAT_QUEST_UNIQUES[uniq].fx.find((p) => p[0] === 'uguts'), t = m.wt[m.tl.uq]; t.guts += (b ? b[1] : 0) - (g ? g[1] : 0); }
    return st;
  };
  const rows = {}, INSC = Object.entries(Q.BEAT_QUEST_ARM_INSC).map(([, d]) => [d.name, d.fx(d.cap)]);
  if (SET === 'uniq') for (const [id, u] of Object.entries(Q.BEAT_QUEST_UNIQUES)) rows[u.name] = { uniq: id, form: u.form };
  if (SET === 'common') for (const x of Object.values(Q.BEAT_QUEST_PERKS)) rows[x.name] = { fx: x.fx };
  if (SET === 'own') for (const x of Object.values(Q.BEAT_QUEST_PERK_OWN)) rows[x.name] = { fx: x.fx };
  if (SET === 'insc') { for (const [k, p] of INSC) rows[k] = { fx: [p] }; rows['8種ぜんぶ上限'] = { fx: INSC.map((x) => x[1]) }; }
  if (SET === 'build') { const mk = (l) => l.flatMap((x) => Q.BEAT_QUEST_PERKS[x].fx), BU = { 'Lv10まで': ['sub_stage', 'swap_beat'], 'サブの達人': ['sub_stage', 'swap_beat', 'sub_craft', 'quartet', 'sub_light'], 'メインひとすじ': ['heartbeat', 'swap_beat', 'solo', 'parry', 'opening'], 'EXの達人': ['heartbeat', 'swap_beat', 'solo', 'encore', 'opening', 'prelude'], '守りの達人': ['cloak', 'breath', 'last_note', 'parry', 'ear'] };
    for (const [k, l] of Object.entries(BU)) { rows[k] = { fx: mk(l) }; if (k !== 'Lv10まで') rows[`${k}+刻印ぜんぶ`] = { fx: [...mk(l), ...INSC.map((x) => x[1])] }; } }
  const out = {}, list = Object.entries(rows).filter(([k]) => !ONLY || ONLY.split(',').includes(k));
  for (let k = 0; k < N; k++) { let same = null; for (const [name, r] of list) {
    if (!same || r.uniq) { const set = team(r.form), st = begin(set), p = climb(st, null, TRIES).p, seed = 1 + Math.floor(rnd() * 1e9); same = { set, p, seed, b: climb(st, p, MORE, seed) }; }
    const x = climb(begin(same.set, r.fx, r.uniq), same.p, MORE, same.seed), b = same.b; (out[name] = out[name] || []).push([b.win ? 1 : 0, x.win ? 1 : 0, b.n, x.n, b.left, x.left]);
  } }
  console.log(JSON.stringify(out));
}
