#!/usr/bin/env node
// 体験版の通し(計算だけ・保存も通信もしない)。node tools/mode/beat-quest-trial-balance.js --pick Mocchi --rates 50,60 --camps 40 --gear none|std --policy smart|power|random|help|first(最初に選ばれている技を押すだけ) --ex 1
const { Q, prepare } = require('./beat-quest-measure');
const A = process.argv.slice(2), arg = (k, d) => (A.includes(k) ? A[A.indexOf(k) + 1] : d);
const PICK = arg('--pick', 'Mocchi'), RATES = arg('--rates', '60').split(',').map((x) => +x / 100), N = +arg('--camps', 40), GEAR = arg('--gear', 'none'), POL = arg('--policy', 'smart'), EX = arg('--ex', '1') === '1', NOW = A.includes('--noweapon'), LP = +arg('--diff', 2);
const GIFTS = { 1: [['spear', 'pick', 'before']], 2: [['bell', 'j1', 'before']], 3: [['axe', '', 'before'], ['greatsword', '', 'after']], 4: [['fan', '', 'before']], 5: [['gauntlet', '', 'before']], 6: [['sword', '', 'before'], ['katana', '', 'before']], 7: [['flute', '', 'before']], 8: [['hammer', '', 'before']], 9: [['whip', '', 'before']], 10: [['scythe', '', 'before']] };
const mates = Q.beatQuestStarterMatesOf(PICK).filter((x) => ['Mocchi', 'Tiger', 'Suezo'].includes(x));
const team = [PICK, ...['Mocchi', 'Tiger', 'Suezo'].filter((x) => x !== PICK).sort((a, b) => mates.indexOf(a) - mates.indexOf(b))];
if (JSON.stringify(Q.beatQuestStarterMatesOf(PICK)) !== JSON.stringify(team.slice(1))) console.log('仲間の順', PICK, Q.beatQuestStarterMatesOf(PICK), '→', team.slice(1));
const TIERS = arg('--tiers', '') ? arg('--tiers').split(',').map(Number) : null; // 持っている武器の装備ランクを、話ごとにそろえて試す(10話ぶん)
const PLUS = [0, 0, 1, 2, 2, 3, 3, 4, 4, 5];
const give = (s, no, when) => { if (NOW) return s; const slots = Q.beatQuestArmSlotsAt(no), field = s.members.slice(0, Math.min(3, no));
  for (const [form, who, w] of GIFTS[no]) { if (w !== when) continue; const uid = `gift-${no}-${form}`; if (s.items.some((x) => x.uid === uid)) continue; s.items.push({ uid, form, rarity: 'N', tier: 1, plus: 0, dup: 0 });
    const sp = who === 'pick' ? team[0] : who === 'j1' ? team[1] : '', key = (m) => Q.beatQuestMemberKey(m), row = (m) => (s.wield[key(m)] ||= [null, null, null, null]), free = (m) => { for (let k = 0; k < slots; k++) if (!row(m)[k]) return k; return -1; };
    const call = sp && field.find((m) => m.sp === sp); if (call && Q.beatQuestArmCanUse(call.sp, { uid, form })) { row(call)[Math.max(0, free(call))] = uid; continue; }
    const rank = (m) => (sp && m.sp === sp ? 2 : 0) + (Q.beatQuestWeaponFormsOf(m.sp).includes(form) ? 1 : 0), to = field.filter((m) => free(m) >= 0 && Q.beatQuestArmCanUse(m.sp, { uid, form })).sort((a, b) => rank(b) - rank(a) || free(a) - free(b))[0]; if (to) row(to)[free(to)] = uid; }
  return s; };
// 枠が開いた話の初めに、余っている武器を空いた枠へ(持たせる人の動き。--lazy で持たせない)
const fill = (s, no) => { if (NOW || A.includes('--lazy')) return; const slots = Q.beatQuestArmSlotsAt(no); for (const it of s.items) { if (Object.values(s.wield).some((r) => r.includes(it.uid))) continue; for (const m of s.members.slice(0, Math.min(3, no))) { const r = (s.wield[Q.beatQuestMemberKey(m)] ||= [null, null, null, null]); let k = -1; for (let i = 0; i < slots; i++) if (!r[i]) { k = i; break; } if (k >= 0 && Q.beatQuestArmCanUse(m.sp, it)) { r[k] = it.uid; break; } } } };
const kit = (s, no) => { const members = s.members.slice(0, Math.min(3, no)), party = { members: members.map((m) => ({ ...m })), bank: {}, techs: {} };
  const e = { gear: { items: [] }, loadout: {}, arms: Q.beatQuestNormalizeArms({ items: s.items.map((w) => ({ ...w, plus: GEAR === 'none' ? 0 : PLUS[no - 1], ...(TIERS ? { tier: TIERS[no - 1] } : {}) })) }), armWield: JSON.parse(JSON.stringify(s.wield)), armSlots: Q.beatQuestArmSlotsAt(no) };
  if (GEAR === 'std' && no > 1) e.common = prepare({ field: members.map((m) => m.sp), lv: 1, noWeapon: true, armor: 'standard' }).equip.common; return { party, equip: e }; };
// 味方だけを助ける技を、ふつうに使う人の選び方(--policy help): 効いていない守り・強化は先にかけ、減ったら回復し、あとは攻める技。1体が続けて2回は助けない
const helpPick = (st, m, ok, r) => { const on = (id) => !!(m.ab && m.ab[id] && m.ab[id].t > 0), up = st.members.filter((x) => x.hp > 0), low = Math.min(...up.map((x) => x.hp / x.hpMax)), down = up.length < st.members.length, want = { flute: () => down || low < 0.5, bell: () => !on('regen') && low < 0.8, fan: () => !on('defUp'), tome: () => !(st.aw > 0), baton: () => !on('atkUp'), stick: () => up.some((x) => x.guts < 40), gauntlet: () => up.length > 1 && !(m.ac && m.ac.t > 0) };
  const t = m.helped ? null : ok.find((x) => want[x.form] && (x.form !== 'gauntlet' || x.help) && want[x.form]()); m.helped = !!t; if (t) return t.id;
  const hit = ok.filter((x) => !want[x.form] || (x.form === 'gauntlet' && !x.help)); return Q.beatQuestPickTechFor({ ...m, techs: (hit.length ? hit : ok).map((x) => x.id) }, r); };
const perfOf = (r) => { const marv = Math.max(0, r - 0.2), mJ = Math.round(marv * 20); return { rate: r, crit: false, marv, just: marv * 0.3, done: true, mJ, nJ: 20 }; };
const listOf = (k) => (arg(k, '') ? arg(k).split(',').map(Number) : null), BAS = listOf('--bas'), BHS = listOf('--bhs'); // ボスの攻撃・体力の倍率(10話ぶん・試し)
const MH = +arg('--mh', 1), BH = +arg('--bh', 1), cut = (st) => { const boss = st.foe.kind === 'boss', no9 = Number((/^bq_story_(\d+)$/.exec(String(st.bossId || '')) || [])[1]) || 1, k = boss ? BHS ? BHS[no9 - 1] : BH : MH; if (boss && BAS) for (const q of ['atk', 'pow', 'wise']) if (st.foe[q]) st.foe[q] = Math.max(1, Math.round(st.foe[q] * BAS[no9 - 1])); if (k !== 1) st.foe.hp = st.foe.hpMax = Math.round(st.foe.hpMax * k); return st; }; // 手下とボスの体力の倍率(試し)
// --drops … 社長OKの落ち方(r1226-305)で武器を拾い、装備の画面で「威力が上がる物へ替える・空いた枠へ入れる」だけをする人。レア度による装備ランクの下限は無し
const TIER_W = (no, kind) => (no <= 3 ? (kind === 'boss' ? [40, 60] : [60, 40]) : no <= 6 ? (kind === 'boss' ? [35, 47, 14, 3, 1] : [55, 37, 6, 1.5, 0.5]) : kind === 'boss' ? [30, 40, 26, 3, 1] : [50, 33, 15, 1.5, 0.5]);
const pickW = (w, rnd) => { let r = rnd() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) { r -= w[i]; if (r < 0) return i; } return 0; };
let dropN = 0; const dropAt = (s, no, kind, rnd) => { if (!A.includes('--drops') || (kind === 'minion' && rnd() < 0.5)) return;
  const d = Q.beatQuestFarmArm({ kind, no, chapter: 1, owned: s.items.map((w) => w.form) }, rnd), w = { uid: `d${dropN++}`, form: d.form, rarity: d.rarity, tier: pickW(TIER_W(no, kind), rnd) + 1, plus: 0, dup: 0 }; if (no < 3 && w.form === 'axe') w.form = 'spear';
  s.items.push(w); const slots = Q.beatQuestArmSlotsAt(no), up = (x) => (x.tier - 1) * 0.04 + { N: 0, U: 0.04, R: 0.08, L: 0.14 }[x.rarity];
  let best = null; for (const m of s.members.slice(0, Math.min(3, no))) { if (!Q.beatQuestArmCanUse(m.sp, w)) continue; const row = (s.wield[Q.beatQuestMemberKey(m)] ||= [null, null, null, null]);
    for (let k = 0; k < slots; k++) { const cur = row[k] && s.items.find((x) => x.uid === row[k]), gain = !cur ? 1 : cur.form === w.form ? up(w) - up(cur) : -1; if (gain > 0 && (!best || gain > best.gain)) best = { row, k, gain }; } }
  if (best) best.row[best.k] = w.uid; };
const battle = (s, no, rate, seed, use) => { const rng = Q.beatQuestRng(seed * 7919 + 13); let k = kit(s, no);
  let st = Q.beatQuestRunStart({ ...k, boss: Q.beatQuestStoryBossOf(no), tier: LP, seed, progression: true }); cut(st); let low = 1, lowB = 1; st.run.story = no; let n = 0; const per = [];
  for (let g = 0; g < 600; g++) { const now = Q.beatQuestTurnNow(st);
    if (!now) { st = Q.beatQuestRunSettle(st); dropAt(s, no, st.run.step >= st.run.foes.length - 1 ? 'boss' : 'minion', rng); per.push(n); n = 0; if (st.run.ended) { s.members.slice(0, Math.min(3, no)).forEach((m) => { m.exp += st.run.exp || 0; }); break; }
      if (st.run.step === st.run.foes.length - 2) give(s, no, 'before'); k = kit(s, no); st = cut(Q.beatQuestRunNext(st, k.party, k.equip)); if (no === 9 && st.foe.kind === 'boss' && arg('--k9', '')) { const [a, h] = arg('--k9').split(',').map(Number); for (const q of ['atk', 'pow', 'wise']) if (st.foe[q]) st.foe[q] = Math.max(1, st.foe[q] * a); st.foe.hp = st.foe.hpMax = Math.round(st.foe.hpMax * h); } continue; }
    { const x = Math.min(...st.members.map((m) => Math.max(0, m.hp) / m.hpMax)); low = Math.min(low, x); if (st.foe.kind === 'boss') lowB = Math.min(lowB, x); }
    n++; const r = Math.max(0.01, Math.min(1, rate + (rng() - 0.5) * 0.16));
    if (now.who === 'foe') { st = Q.beatQuestTurnApply(st, perfOf(r), null); continue; }
    if (EX) { const go = Q.beatQuestExReady(st); if (go.length) { const h = st.foe.hp; st = Q.beatQuestExFire(st, go); if (use) { use.ex = (use.ex || 0) + Math.max(0, h - st.foe.hp); use.exN = (use.exN || 0) + 1; } if (st.over) continue; } }
    const m = st.members[now.i], of = (id) => Q.beatQuestTechById(m.sp, id, m), ok = m.techs.map(of).filter((t) => t && Q.beatQuestTechCost(t) <= m.guts); let id;
    if (POL === 'help') id = helpPick(st, m, ok, r); else if (POL === 'first') id = (ok.find((t) => !t.help) || ok[0])?.id; else if (POL === 'power') id = ok.slice().sort((a, b) => b.power - a.power)[0]?.id; else if (POL === 'random') id = ok[Math.floor(rng() * ok.length)]?.id; else id = Q.beatQuestPickTechFor(m, r);
    id = id || Q.BEAT_QUEST_REST_ID; const h = st.foe.hp, t = of(id); st = Q.beatQuestTurnApply(st, t ? perfOf(r) : 0, id);
    if (use) { const nm = `${m.sp}:${t ? t.name : 'ためる'}`; const u = (use.tech[nm] ||= [0, 0]); u[0]++; u[1] += Math.max(0, h - st.foe.hp); } }
  if (!st.run.ended) throw new Error(`終わらない ${no}`);
  return { low, lowB, win: st.over === 'win', per, step: st.run.step, left: st.members.reduce((a, m) => a + Math.max(0, m.hp) / m.hpMax, 0) / st.members.length }; };
for (const rate of RATES) { const row = Array.from({ length: 11 }, () => ({ w: 0, t: 0, tw: 0, b: 0, lv: 0, left: 0, low: 0, danger: 0, tries: 0, max: 0, bmax: 0, stuck: 0, use: { tech: {} } }));
  for (let c = 0; c < N; c++) { const s = { members: team.map((sp) => ({ sp, exp: 0 })), items: [], wield: {} };
    for (let no = 1; no <= 10; no++) { fill(s, no); const R = row[no]; R.lv += Q.beatQuestLevelOf(s.members[0].exp).lv; let won = false;
      for (let a = 0; a < 15 && !won; a++) { const x = battle(s, no, rate, 1000 * c + 37 * no + a * 7 + 5, a ? null : R.use); if (!a) { const T = x.per.reduce((p, q) => p + q, 0); R.t += T; R.max = Math.max(R.max, T); R.low += x.lowB; if (x.lowB < 0.25) R.danger++; if (x.win) { R.w++; R.b += x.per[2]; R.bmax = Math.max(R.bmax, x.per[2]); R.left += x.left; } } R.tries++; won = x.win; }
      if (!won) R.stuck++; give(s, no, 'before'); give(s, no, 'after'); } }
  console.log(`# 相棒${PICK} 成績${rate * 100}% 装備=${NOW ? '全部外す' : GEAR} 選び方=${POL} EX=${EX ? 'あり' : 'なし'} (${N}回)`);
  for (let no = 1; no <= 10; no++) { const R = row[no], tot = Object.values(R.use.tech).reduce((a, u) => a + u[1], 0) + (R.use.ex || 0), top = Object.entries(R.use.tech).sort((a, b) => b[1][1] - a[1][1]).slice(0, 3).map(([k, u]) => `${k} ${Math.round(u[1] / tot * 100)}%`).join(' / ');
    console.log(`第${no}話 Lv${(R.lv / N).toFixed(1)} 初回勝ち${Math.round(R.w / N * 100)}% 挑戦${(R.tries / N).toFixed(2)}${R.stuck ? ` 詰まり${R.stuck}` : ''} 全番${(R.t / N).toFixed(0)}(最大${R.max}) ボス${R.w ? (R.b / R.w).toFixed(1) : '-'}(最大${R.bmax}) 残${R.w ? Math.round(R.left / R.w * 100) : 0}% 低${Math.round(R.low / N * 100)}% 危${Math.round(R.danger / N * 100)}% EX${Math.round((R.use.ex || 0) / tot * 100)}% ${top}`); } }
