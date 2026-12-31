#!/usr/bin/env node
// 体験版の通し(計算だけ・保存も通信もしない)。node tools/mode/beat-quest-trial-balance.js --pick Mocchi --rates 50,60 --camps 40 --gear none|std --policy smart|power|random|help|first(最初に選ばれている技を押すだけ) --ex 1 --brace 1(大技を受け止める人)
const { Q, prepare } = require('./beat-quest-measure');
const A = process.argv.slice(2), arg = (k, d) => (A.includes(k) ? A[A.indexOf(k) + 1] : d);
const PICK = arg('--pick', 'Mocchi'), RATES = arg('--rates', '60').split(',').map((x) => +x / 100), N = +arg('--camps', 40), GEAR = arg('--gear', 'none'), POL = arg('--policy', 'smart'), EX = arg('--ex', '1') === '1', NOW = A.includes('--noweapon'), LP = +arg('--diff', 2);
const BRACE = arg('--brace', '0') === '1';
const sizeAt = (no) => (no < 3 ? 1 : no < 5 ? 2 : 3); // 戦いに出る数。仲間は第3話で1体目・第5話で2体目(r1226-347)
const GIFTS = { 1: [['spear', 'pick', 'before']], 2: [['bell', 'pick', 'before']], 3: [['axe', '', 'before'], ['greatsword', '', 'after']], 4: [['fan', '', 'before']], 5: [['gauntlet', '', 'before']], 6: [['sword', '', 'before'], ['katana', '', 'before']], 7: [['flute', '', 'before']], 8: [['hammer', '', 'before']], 9: [['whip', '', 'before']], 10: [['scythe', '', 'before']] };
const mates = Q.beatQuestStarterMatesOf(PICK).filter((x) => ['Mocchi', 'Tiger', 'Suezo'].includes(x));
const team = [PICK, ...(['Mocchi', 'Tiger', 'Suezo'].includes(PICK) ? ['Mocchi', 'Tiger', 'Suezo'].filter((x) => x !== PICK).sort((a, b) => mates.indexOf(a) - mates.indexOf(b)) : mates)], EPS = +arg('--eps', 10), LESS = arg('--less', '') ? arg('--less').split(',').map(Number) : null, expAt = (lv) => { let e = 0; for (let l = 1; l < lv; l++) e += Q.beatQuestExpToNext(l); return e; }; // --eps 何話まで・--less 1,2 後から入る1体目・2体目が、相棒よりいくつ低い Lv で入るか(試し)
if (JSON.stringify(Q.beatQuestStarterMatesOf(PICK)) !== JSON.stringify(team.slice(1))) console.log('仲間の順', PICK, Q.beatQuestStarterMatesOf(PICK), '→', team.slice(1));
const TIERS = arg('--tiers', '') ? arg('--tiers').split(',').map(Number) : null; // 持っている武器の装備ランクを、話ごとにそろえて試す(10話ぶん)
const ARMORS = arg('--armors', '') ? arg('--armors').split(',').map(Number) : null; // 防具・アクセの装備ランクを、話ごとにそろえて試す(10話ぶん・0 は防具なし。--gear std と一緒に)
const EVEN1 = A.includes('--even1'); // 第1話の1戦目だけ、敵の素早さを味方と同じまで下げる(必ず味方から)
const PLUS = [0, 0, 1, 2, 2, 3, 3, 4, 4, 5].map((x, i) => (i ? x + +arg('--plusup', 0) : x)); // --plusup … 強化を表より多くする数
const give = (s, no, when) => { if (NOW) return s; const slots = Q.beatQuestArmSlotsAt(no), field = s.members.slice(0, sizeAt(no));
  for (const [form, who, w] of GIFTS[no]) { if (w !== when) continue; const uid = `gift-${no}-${form}`; if (s.items.some((x) => x.uid === uid)) continue; s.items.push({ uid, form, rarity: 'N', tier: 1, plus: 0, dup: 0 });
    const sp = who === 'pick' ? team[0] : who === 'j1' ? team[1] : '', key = (m) => Q.beatQuestMemberKey(m), row = (m) => (s.wield[key(m)] ||= [null, null, null, null]), free = (m) => { for (let k = 0; k < slots; k++) if (!row(m)[k]) return k; return -1; };
    const call = sp && field.find((m) => m.sp === sp); if (call && Q.beatQuestArmCanUse(call.sp, { uid, form })) { row(call)[Math.max(0, free(call))] = uid; continue; }
    const rank = (m) => (sp && m.sp === sp ? 2 : 0) + (Q.beatQuestWeaponFormsOf(m.sp).includes(form) ? 1 : 0), to = field.filter((m) => free(m) >= 0 && Q.beatQuestArmCanUse(m.sp, { uid, form })).sort((a, b) => rank(b) - rank(a) || free(a) - free(b))[0]; if (to) row(to)[free(to)] = uid; }
  return s; };
// 枠が開いた話の初めに、余っている武器を空いた枠へ(持たせる人の動き。--lazy で持たせない)
const fill = (s, no) => { if (NOW || A.includes('--lazy')) return; if (A.includes('--best')) return arrange(s, no); const slots = Q.beatQuestArmSlotsAt(no); for (const it of s.items) { if (Object.values(s.wield).some((r) => r.includes(it.uid))) continue; for (const m of s.members.slice(0, sizeAt(no))) { const r = (s.wield[Q.beatQuestMemberKey(m)] ||= [null, null, null, null]); let k = -1; for (let i = 0; i < slots; i++) if (!r[i]) { k = i; break; } if (k >= 0 && Q.beatQuestArmCanUse(m.sp, it)) { r[k] = it.uid; break; } } } };
const kit = (s, no, size = sizeAt(no)) => { const members = s.members.slice(0, size), party = { members: members.map((m) => ({ ...m })), bank: {}, techs: {} };
  const e = { gear: { items: [] }, loadout: {}, arms: Q.beatQuestNormalizeArms({ items: s.items.map((w) => ({ ...w, plus: GEAR === 'none' ? 0 : PLUS[no - 1], ...(TIERS ? { tier: TIERS[no - 1] } : {}) })) }), armWield: JSON.parse(JSON.stringify(s.wield)), armSlots: Q.beatQuestArmSlotsAt(no) };
  const ar = ARMORS ? ARMORS[no - 1] : GEAR === 'std' && no > 1 ? -1 : 0; if (ar) e.common = prepare({ field: members.map((m) => m.sp), lv: 1, noWeapon: true, armor: ar > 0 ? `r${ar}` : 'standard' }).equip.common; return { party, equip: e }; };
// 味方だけを助ける技を、ふつうに使う人の選び方(--policy help): 効いていない守り・強化は先にかけ、減ったら回復し、あとは攻める技。1体が続けて2回は助けない
const helpPick = (st, m, ok, r) => { const on = (id) => !!(m.ab && m.ab[id] && m.ab[id].t > 0), up = st.members.filter((x) => x.hp > 0), low = Math.min(...up.map((x) => x.hp / x.hpMax)), down = up.length < st.members.length, want = { flute: () => down || low < 0.5, bell: () => !on('regen') && low < 0.8, fan: () => !on('defUp'), tome: () => !(st.aw > 0), baton: () => !on('atkUp'), stick: () => up.some((x) => x.guts < 40), gauntlet: () => up.length > 1 && !(m.ac && m.ac.t > 0) };
  const t = m.helped ? null : ok.find((x) => want[x.form] && (x.form !== 'gauntlet' || x.help) && want[x.form]()); m.helped = !!t; if (t) return t.id;
  const hit = ok.filter((x) => !want[x.form] || (x.form === 'gauntlet' && !x.help)); return Q.beatQuestPickTechFor({ ...m, techs: (hit.length ? hit : ok).map((x) => x.id) }, r); };
// 今は使えない技(大砲の次のラウンド・旗の連続)を外した隊員。本体は使えない技を渡されても何も進めないので、選ぶ前に外す
const freeOf = (st, m) => ({ ...m, techs: m.techs.filter((id) => !Q.beatQuestTechLocked(st, m, Q.beatQuestTechById(m.sp, id, m))) });
const perfOf = (r) => { const marv = Math.max(0, r - 0.2), mJ = Math.round(marv * 20); return { rate: r, crit: false, marv, just: marv * 0.3, done: true, mJ, nJ: 20 }; };
const SET = Object.fromEntries((arg('--set', '') ? arg('--set').split(',') : []).map((x) => { const [n, h, a] = x.split(':').map(Number); return [n, { h, a }]; })), CROWD = Object.fromEntries((arg('--crowd', '') ? arg('--crowd').split(',') : []).map((x) => { const [n, h, a] = x.split(':').map(Number); return [n, { h, a }]; }));
const listOf = (k) => (arg(k, '') ? arg(k).split(',').map(Number) : null), BAS = listOf('--bas'), BHS = listOf('--bhs'); // ボスの攻撃・体力の倍率(10話ぶん・試し)
const MH = +arg('--mh', 1), BH = +arg('--bh', 1), cut = (st, no) => { const T = (st.foe.kind === 'boss' ? SET : CROWD)[no]; if (T) { st.foe.hp = st.foe.hpMax = st.foe.kind === 'boss' ? T.h : Math.round(st.foe.hpMax * T.h); for (const q of ['atk', 'pow', 'wise']) if (st.foe[q]) st.foe[q] = Math.max(1, Math.round(st.foe[q] * T.a)); } const boss = st.foe.kind === 'boss', no9 = Number((/^bq_story_(\d+)$/.exec(String(st.bossId || '')) || [])[1]) || 1, k = boss ? BHS ? BHS[no9 - 1] : BH : MH; if (boss && BAS) for (const q of ['atk', 'pow', 'wise']) if (st.foe[q]) st.foe[q] = Math.max(1, Math.round(st.foe[q] * BAS[no9 - 1])); if (k !== 1) st.foe.hp = st.foe.hpMax = Math.round(st.foe.hpMax * k); return st; }; // 手下とボスの体力の倍率(試し)
// --drops … 社長OKの落ち方(r1226-305)で武器を拾い、装備の画面で「威力が上がる物へ替える・空いた枠へ入れる」だけをする人。レア度による装備ランクの下限は無し
const TIER_W = (no, kind) => (no <= 3 ? (kind === 'boss' ? [40, 60] : [60, 40]) : no <= 6 ? (kind === 'boss' ? [35, 47, 14, 3, 1] : [55, 37, 6, 1.5, 0.5]) : kind === 'boss' ? [30, 40, 26, 3, 1] : [50, 33, 15, 1.5, 0.5]);
const pickW = (w, rnd) => { let r = rnd() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) { r -= w[i]; if (r < 0) return i; } return 0; };
let dropN = 0; const dropAt = (s, no, kind, rnd) => { if (!A.includes('--drops') || (kind === 'minion' && rnd() < 0.5)) return;
  const d = Q.beatQuestFarmArm({ kind, no, chapter: 1, owned: s.items.map((w) => w.form) }, rnd), w = { uid: `d${dropN++}`, form: d.form, rarity: d.rarity, tier: pickW(TIER_W(no, kind), rnd) + 1, plus: 0, dup: 0 }; if (no < 3 && w.form === 'axe') w.form = 'spear';
  wear(s, no, w); };
// --best: 持っている武器の中から、威力の大きい攻める技を順に持たせ直す人(同じ技は1体に1本)。育ててから来た人の持ち方
const arrange = (s, no) => { const slots = Q.beatQuestArmSlotsAt(no), field = s.members.slice(0, sizeAt(no)), all = [];
  for (const m of field) { const row = (s.wield[Q.beatQuestMemberKey(m)] ||= [null, null, null, null]); row.fill(null); for (const w of s.items) if (Q.beatQuestArmCanUse(m.sp, w)) { const t = Q.beatQuestArmTech(w, m.sp); if (!t.help) all.push({ row, w, m, p: t.power, name: t.name }); } }
  const used = new Set(); for (const x of all.sort((a, b) => b.p - a.p)) { const k = x.row.slice(0, slots).indexOf(null); if (k < 0 || used.has(x.w.uid) || Q.beatQuestArmTwinAt(s.wield, s, Q.beatQuestMemberKey(x.m), x.m.sp, k, x.w.uid) >= 0) continue; x.row[k] = x.w.uid; used.add(x.w.uid); } };
// 拾った武器を持ち物へ入れ、威力が上がる物へ替える・空いた枠へ入れる
// --rec … 拾った武器を、隊の総合力の増加が最大になる枠に持たせる。
const forceNow = (s, no) => { const k = kit(s, no); return Q.beatQuestForceSum(Q.beatQuestForceTeam(k.party, k.equip)); };
const wear = (s, no, w) => {
  if (A.includes('--rec')) {
    s.items.push(w);
    const slots = Q.beatQuestArmSlotsAt(no), now = forceNow(s, no);
    let best = null;
    for (const m of s.members.slice(0, sizeAt(no))) {
      if (!Q.beatQuestArmCanUse(m.sp, w)) continue;
      const key = Q.beatQuestMemberKey(m), row = (s.wield[key] ||= [null, null, null, null]);
      for (let k = 0; k < slots; k++) {
        if (Q.beatQuestArmTwinAt(s.wield, s, key, m.sp, k, w.uid) >= 0) continue;
        const was = row[k];
        row[k] = w.uid;
        const gain = forceNow(s, no) - now;
        row[k] = was;
        if (gain > 0 && (!best || gain > best.gain)) best = { row, k, gain };
      }
    }
    if (best) best.row[best.k] = w.uid;
    return;
  }
  s.items.push(w); if (A.includes('--best')) return arrange(s, no); const slots = Q.beatQuestArmSlotsAt(no), up = (x) => (x.tier - 1) * 0.04 + { N: 0, U: 0.04, R: 0.08, L: 0.14 }[x.rarity];
  let best = null; for (const m of s.members.slice(0, sizeAt(no))) { if (!Q.beatQuestArmCanUse(m.sp, w)) continue; const row = (s.wield[Q.beatQuestMemberKey(m)] ||= [null, null, null, null]);
    for (let k = 0; k < slots; k++) { const cur = row[k] && s.items.find((x) => x.uid === row[k]), gain = !cur ? 1 : cur.form === w.form ? up(w) - up(cur) : -1; if (gain > 0 && (!best || gain > best.gain)) best = { row, k, gain }; } }
  if (best) best.row[best.k] = w.uid; };
const battle = (s, no, rate, seed, use) => { const rng = Q.beatQuestRng(seed * 7919 + 13); let k = kit(s, no);
  let st = Q.beatQuestRunStart({ ...k, boss: Q.beatQuestStoryBossOf(no), tier: LP, seed, progression: true }); cut(st, no); if (EVEN1 && no === 1) { const lo = Math.min(...st.members.map((m) => m.speed)); if (st.foe.speed > lo) { st.foe.speed = lo; st.queue = Q.beatQuestTurnOrder(st); } } let low = 1, lowB = 1; st.run.story = no; st.run.firstClear = true;
  if (no >= 3) st = Q.beatQuestStoryFightBegin(st);
  let n = 0; const per = [], foes = []; const zero = () => ({ a: 0, f: 0, x: 0, big: 0, help: 0, up: 0, br: 0, hurt: 0, ko: 0 }); let hit = zero();
  for (let g = 0; g < 600; g++) { const now = Q.beatQuestTurnNow(st);
    if (!now) { st = Q.beatQuestRunSettle(st); dropAt(s, no, st.run.step >= st.run.foes.length - 1 ? 'boss' : 'minion', rng); per.push(n); foes.push({ ...hit, n }); hit = zero(); n = 0; if (st.run.ended) { s.members.slice(0, sizeAt(no)).forEach((m) => { m.exp += st.run.exp || 0; }); break; }
      if (st.run.step === st.run.foes.length - 2) give(s, no, 'before'); k = kit(s, no); st = cut(Q.beatQuestRunNext(st, k.party, k.equip), no); if (no === 9 && st.foe.kind === 'boss' && arg('--k9', '')) { const [a, h] = arg('--k9').split(',').map(Number); for (const q of ['atk', 'pow', 'wise']) if (st.foe[q]) st.foe[q] = Math.max(1, st.foe[q] * a); st.foe.hp = st.foe.hpMax = Math.round(st.foe.hpMax * h); } continue; }
    { const x = Math.min(...st.members.map((m) => Math.max(0, m.hp) / m.hpMax)); low = Math.min(low, x); if (st.foe.kind === 'boss') lowB = Math.min(lowB, x); }
    n++; const r = Math.max(0.01, Math.min(1, rate + (rng() - 0.5) * 0.16));
    if (now.who === 'foe') { hit.f++; const up = Q.beatQuestBraceNow(st), was = st.members.map((m) => m.hp); st = Q.beatQuestTurnApply(st, perfOf(r), null); if (up && st.foe.kind === 'boss') { const l = st.log.filter((x) => x.k === 'foe').slice(-1)[0]; hit.up++; if ((l.quirk || []).includes('brace')) hit.br++; hit.hurt = Math.max(hit.hurt, ...st.members.map((m, i) => (l.vs[i] || 0) / m.hpMax)); hit.ko += was.some((v, i) => v > 0 && v >= st.members[i].hpMax * 0.5 && l.h1[i] <= 0) ? 1 : 0; } continue; }
    if (EX) { const go = Q.beatQuestExReady(st); if (go.length) { const h = st.foe.hp; st = Q.beatQuestExFire(st, go); hit.x++; hit.big = Math.max(hit.big, (h - st.foe.hp) / st.foe.hpMax); if (use) { use.ex = (use.ex || 0) + Math.max(0, h - st.foe.hp); use.exN = (use.exN || 0) + 1; } if (st.over) continue; } }
    const m = st.members[now.i], of = (id) => Q.beatQuestTechById(m.sp, id, m), ok = freeOf(st, m).techs.map(of).filter((t) => t && Q.beatQuestTechCost(t) <= m.guts); let id;
    if (POL === 'help') id = helpPick(st, m, ok, r); else if (POL === 'first') id = (ok.find((t) => !t.help) || ok[0])?.id; else if (POL === 'power') id = ok.slice().sort((a, b) => b.power - a.power)[0]?.id; else if (POL === 'random') id = ok[Math.floor(rng() * ok.length)]?.id; else id = Q.beatQuestPickTechFor(freeOf(st, m), r);
    // --brace 1 … 大技の構えを見たら、使える技の中から受け止められる技を先に使う人(無ければいつもの選び方)
    if (BRACE && Q.beatQuestBraceNow(st) && !Q.beatQuestBraceReady(st)) { const g = ok.filter((x) => Q.beatQuestBraceBy(st, now.i, x)).sort((a, b) => Q.beatQuestTechCost(a) - Q.beatQuestTechCost(b))[0]; if (g) id = g.id; }
    id = id || Q.BEAT_QUEST_REST_ID; const h = st.foe.hp, t = of(id); st = Q.beatQuestTurnApply(st, t ? perfOf(r) : 0, id); hit.a++; if (t && t.help) hit.help++; hit.big = Math.max(hit.big, (h - st.foe.hp) / st.foe.hpMax);
    if (use) { const nm = `${m.sp}:${t ? t.name : 'ためる'}`; const u = (use.tech[nm] ||= [0, 0]); u[0]++; u[1] += Math.max(0, h - st.foe.hp); } }
  if (!st.run.ended) throw new Error(`終わらない ${no}`);
  return { low, lowB, win: st.over === 'win', per, foes, step: st.run.step, left: st.members.reduce((a, m) => a + Math.max(0, m.hp) / m.hpMax, 0) / st.members.length }; };
// ── 修行(--grow 回数): 話を1つ終えるたびに、開いている中でいちばん高い Lv の修行をその回数だけして、経験値と戦利品を受け取ってから次の話へ行く人。--growlv 3 … 高い方から3つ下の Lv
//   --ahead … 上限が終えた話のいくつ先までか(試し)。--top 話:上限,… … 選べる上限を試しに変える(例 2:3,4:5)。--trainhp・--trainatk … 修行のボスの倍率(試し)
const GROW = +arg('--grow', 0), GLV = +arg('--growlv', 0), TOPS = arg('--top', '') ? Object.fromEntries(arg('--top').split(',').map((x) => x.split(':').map(Number))) : null, TH = +arg('--trainhp', 1), TA = +arg('--trainatk', 1);
const SPOTS = Q.BEAT_QUEST_TRAIN_SPOTS[1];
const levelsAt = (spot, no) => { const p = { cleared: Array.from({ length: no }, (_, i) => i + 1) }; const all = Q.beatQuestTrainLevels(p, arg('--ahead', '') ? { ...spot, ahead: +arg('--ahead') } : spot); return TOPS && TOPS[no] ? all.filter((lv, i) => i === 0 || lv <= TOPS[no]) : all; };
const train = (s, no, spot, lv, rate, seed) => { const rng = Q.beatQuestRng(seed * 7919 + 29), k = kit(s, Math.min(10, no + 1), sizeAt(no)), foe = Q.beatQuestTrainLord(spot, lv); foe.hp = Math.round(foe.hp * TH); foe.atk *= TA;
  let st = Q.beatQuestTurnStart({ ...k, boss: foe, tier: LP, progression: true, ch: 1 }); st.run = { step: 0, foes: [foe], exp: 0, bossDealt: 0, ended: false, gained: 0, seed, trainLv: lv, trainFocus: '', train: spot.id, ch: 1 };
  let hit = { a: 0, f: 0, x: 0, big: 0, n: 0, low: 1 };
  for (let g = 0; g < 200; g++) { const now = Q.beatQuestTurnNow(st); hit.low = Math.min(hit.low, ...st.members.map((m) => Math.max(0, m.hp) / m.hpMax)); if (!now) break; hit.n++; const r = Math.max(0.01, Math.min(1, rate + (rng() - 0.5) * 0.16));
    if (now.who === 'foe') { hit.f++; st = Q.beatQuestTurnApply(st, perfOf(r), null); continue; }
    const go = EX ? Q.beatQuestExReady(st) : []; if (go.length) { const h = st.foe.hp; st = Q.beatQuestExFire(st, go); hit.x++; hit.big = Math.max(hit.big, (h - st.foe.hp) / st.foe.hpMax); if (st.over) continue; }
    const m = st.members[now.i], id = Q.beatQuestPickTechFor(freeOf(st, m), r) || Q.BEAT_QUEST_REST_ID, t = Q.beatQuestTechById(m.sp, id, m), h = st.foe.hp; st = Q.beatQuestTurnApply(st, t ? perfOf(r) : 0, id); hit.a++; hit.big = Math.max(hit.big, (h - st.foe.hp) / st.foe.hpMax); }
  const win = st.over === 'win'; if (win) { const e = Q.beatQuestRunSettle(st).run.exp; s.members.slice(0, sizeAt(no)).forEach((m) => { m.exp += e; }); if (A.includes('--drops')) for (let i = 0; i < 3; i++) { const d = Q.beatQuestFarmArm({ kind: 'train', spot: spot.id, no: lv, chapter: 1, owned: s.items.map((w) => w.form), axe: no >= 3 }, rng); wear(s, Math.min(10, no + 1), { uid: `t${dropN++}`, plus: 0, dup: 0, ...d }); } }
  return { win, ...hit }; };
const pct = (x) => Math.round(x * 100), avg = (xs) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
const trainRow = (xs) => `勝ち${pct(avg(xs.map((x) => +x.win)))}% 曲${avg(xs.map((x) => x.n)).toFixed(1)} 攻撃${avg(xs.map((x) => x.a)).toFixed(1)}発 受け${avg(xs.map((x) => x.f)).toFixed(1)} 最大の一撃${pct(avg(xs.map((x) => x.big)))}% 最低ライフ${pct(avg(xs.map((x) => x.low)))}%`;
const copy = (x) => JSON.parse(JSON.stringify(x));
for (const rate of RATES) { const TR = {}, row = Array.from({ length: 11 }, () => ({ w: 0, t: 0, tw: 0, b: 0, lv: 0, left: 0, low: 0, danger: 0, tries: 0, max: 0, bmax: 0, stuck: 0, use: { tech: {} }, foes: [[], [], []] }));
  for (let c = 0; c < N; c++) { const s = { members: team.map((sp) => ({ sp, exp: 0 })), items: [], wield: {} };
    for (let no = 1; no <= EPS; no++) { if (LESS && no > 1) for (let i = sizeAt(no - 1); i < sizeAt(no); i++) s.members[i].exp = Math.max(s.members[i].exp, expAt(Math.max(1, Q.beatQuestLevelOf(s.members[0].exp).lv - LESS[i - 1]))); fill(s, no); const R = row[no]; R.lv += Q.beatQuestLevelOf(s.members[0].exp).lv; let won = false;
      for (let a = 0; a < 15 && !won; a++) { const x = battle(s, no, rate, 1000 * c + 37 * no + a * 7 + 5, a ? null : R.use); if (!a) { x.foes.forEach((f, i) => R.foes[i].push(f)); const T = x.per.reduce((p, q) => p + q, 0); R.t += T; R.max = Math.max(R.max, T); R.low += x.lowB; if (x.lowB < 0.25) R.danger++; if (x.win) { R.w++; R.b += x.per[2]; R.bmax = Math.max(R.bmax, x.per[2]); R.left += x.left; } } R.tries++; won = x.win; }
      if (!won) R.stuck++; give(s, no, 'before'); give(s, no, 'after');
      // 修行の表(--train): その話を終えた時に選べる場所と Lv を、同じ隊で全部1回ずつ試す(経験値と戦利品は受け取らない)
      if (A.includes('--train')) for (const spot of SPOTS) for (const lv of levelsAt(spot, no)) (TR[`${no}|${spot.id}|${lv}`] ||= []).push(train(copy(s), no, spot, lv, rate, 1000 * c + 31 * no + lv));
      for (let g = 0; g < GROW; g++) { let best = null; for (const spot of SPOTS) { const L = levelsAt(spot, no), lv = L[Math.max(0, L.length - 1 - GLV)]; if (lv && (!best || lv >= best.lv)) best = { spot, lv }; } if (best) (TR[`${no}|育てる|${best.lv}`] ||= []).push(train(s, no, best.spot, best.lv, rate, 1000 * c + 31 * no + 100 + g)); } } }
  if (A.includes('--uses')) { // 第5〜10話の隊員ごとの、番の割合・助ける技とためるの割合・1番あたりのダメージ
    const u = {}; for (const r of row.slice(5)) for (const [k, [n, d]] of Object.entries(r.use.tech)) { const [sp, name] = k.split(':'), x = (u[sp] ||= { n: 0, d: 0, help: 0, rest: 0 }); x.n += n; x.d += d; if (name === 'ためる') x.rest += n; else if (!d) x.help += n; }
    console.log(`USES ${PICK} ` + Object.entries(u).map(([sp, x]) => `${sp} 番${(x.n / N).toFixed(0)} 1番${Math.round(x.d / x.n)} 助ける${Math.round(x.help / x.n * 100)}% ためる${Math.round(x.rest / x.n * 100)}%`).join(' | ')); continue;
  }
  if (A.includes('--chapter-json')) {
    console.log(JSON.stringify({ pick: PICK, rate, camps: N, wins: row.slice(1, EPS + 1).map((r) => r.w), stuck: row.slice(1, EPS + 1).map((r) => r.stuck), turns: row.slice(1, EPS + 1).map((r) => r.t / N), left: row.slice(1, EPS + 1).map((r) => (r.w ? r.left / r.w : 0)) }));
    continue;
  }
  if (A.includes('--fourth-json')) { // force-check からは丸める前の初回勝ち数と、勝った時の平均残量を読む
    const r = row[4];
    console.log(JSON.stringify({ rate, wins: r.w, left: r.w ? r.left / r.w : 0 }));
    continue;
  }
  console.log(`# 相棒${PICK} 成績${rate * 100}% 装備=${NOW ? '全部外す' : GEAR} 選び方=${POL} EX=${EX ? 'あり' : 'なし'} (${N}回)`);
  for (let no = 1; no <= EPS; no++) { const R = row[no], tot = Object.values(R.use.tech).reduce((a, u) => a + u[1], 0) + (R.use.ex || 0), top = Object.entries(R.use.tech).sort((a, b) => b[1][1] - a[1][1]).slice(0, +arg("--top3", 3)).map(([k, u]) => `${k} ${Math.round(u[1] / tot * 100)}%`).join(' / ');
    console.log(`第${no}話 Lv${(R.lv / N).toFixed(1)} 初回勝ち${Math.round(R.w / N * 100)}% 挑戦${(R.tries / N).toFixed(2)}${R.stuck ? ` 詰まり${R.stuck}` : ''} 全番${(R.t / N).toFixed(0)}(最大${R.max}) ボス${R.w ? (R.b / R.w).toFixed(1) : '-'}(最大${R.bmax}) 残${R.w ? Math.round(R.left / R.w * 100) : 0}% 低${Math.round(R.low / N * 100)}% 危${Math.round(R.danger / N * 100)}% EX${Math.round((R.use.ex || 0) / tot * 100)}% ${top}`);
    if (A.includes('--hits')) console.log(['手下1', '手下2', 'ボス'].map((k, i) => { const f = R.foes[i]; return `   ${k}: 曲${avg(f.map((x) => x.n)).toFixed(1)} 攻撃${avg(f.map((x) => x.a)).toFixed(1)}発(最少${Math.min(...f.map((x) => x.a))}) 受け${avg(f.map((x) => x.f)).toFixed(1)} EX${avg(f.map((x) => x.x)).toFixed(1)} 最大の一撃${pct(avg(f.map((x) => x.big)))}% 1発${pct(avg(f.map((x) => +(x.a + x.x <= 1))))}%${avg(f.map((x) => x.up)) ? ` 構え${avg(f.map((x) => x.up)).toFixed(1)}回 受け止め${avg(f.map((x) => x.br)).toFixed(1)}回 大技の最大${pct(avg(f.map((x) => x.hurt)))}% ライフ半分から倒れた${avg(f.map((x) => x.ko)).toFixed(2)}回` : ''}`; }).join('\n')); }
  for (const [k, xs] of Object.entries(TR)) console.log(`  修行 第${k.split('|')[0]}話の後 ${k.split('|')[1]} Lv${k.split('|')[2]} ${trainRow(xs)}`); }
