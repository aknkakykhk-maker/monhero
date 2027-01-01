#!/usr/bin/env node
// ビートクエスト 第1話の3戦の教え方(r1226-344・346)を、本体の計算そのもので確かめる。
//   node tools/mode/beat-quest-ep1-lesson-check.js [--table]   --table … 1発ごとの数字と番の数も出す(数字を決める時に見る) / --all … 本公開の形の31体全部で回す(--only=Zan,Golem で絞る・BQ_ALL31=1 を付ける)
// 見張る事: 相棒3体 × 成績 × 選ぶ技 × 始め方(通し・続きから・1戦目からやり直し)の全部で
//   1戦目 1回目の攻撃では倒れない → 2回目の攻撃までにクリティカル(スーパーは出ない) / 2戦目 1回目がスーパー / ボスの前に EX は満タンにならない →
//   ボスの1回目の攻撃で満タン → EX の後の1つ目の技(ライガーは EX その物でも)で必ず倒れる / 出た数字は、減ったライフと同じ /
//   クリア済みの話・ほかの話では、何も変えない / 1戦目の譜面は叩く音符だけ
'use strict';
const { Q } = require('./beat-quest-measure'), TABLE = process.argv.includes('--table');
let ng = 0; const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note && !cond ? ` (${note})` : ''}`); };
// 成績 r の演奏。all … 全部 MARVELOUS
const perf = (r) => { const nJ = 20, mJ = r >= 1 ? nJ : Math.round(Math.max(0, r - 0.2) * nJ); return { rate: r, base: r, crit: false, marv: mJ / nJ, just: 0, done: true, mJ, nJ, allMarv: mJ === nJ, full: r >= 1 }; };
const party = (sp) => ({ members: [{ sp, exp: 0 }], bank: {}, techs: {} });
// 1・2戦目は武器をまだ1本も持っていないが、新しい武器と同じ式で戦う(r1226-268・beatQuestEquipOf と同じ渡し方)。3戦目の前に槍をもらう
const equip = (sp, spear) => ({ gear: { items: [] }, loadout: {}, arms: Q.beatQuestNormalizeArms({ items: spear ? [{ uid: 'a0', form: 'spear', rarity: 'N', tier: 1, plus: 0, dup: 0 }] : [] }), armWield: spear ? { [Q.beatQuestMemberKey({ sp, exp: 0 })]: ['a0', null, null, null] } : {}, armSlots: Q.beatQuestArmSlotsAt(1) });
const begin = (sp, seed, first = true) => { const st = Q.beatQuestRunStart({ party: party(sp), boss: Q.beatQuestStoryBossOf(1), tier: 2, seed, equip: equip(sp, false), progression: true, ch: 1 }); st.run = { ...st.run, story: 1, ch: 1, firstClear: first }; return Q.beatQuestLessonBegin(st); };
// 「続きから」と同じ作り方: 勝った所だけを組み直してから、次の戦いへ(39-beat-quest-resume.jsx の beatQuestResumeBattle)
const reopen = (sp, st) => { const m = st.members[0], b = Q.beatQuestTurnStart({ party: party(sp), boss: st.run.foes[st.run.step], tier: 2, equip: equip(sp, false), progression: true, ch: 1, carry: [{ hp: 1, x: m.x, xq: m.xq }] }); b.members[0].hp = m.hp; return { ...b, foe: { ...b.foe, hp: 0 }, over: 'win', queue: [], run: { step: st.run.step, foes: st.run.foes, exp: 0, bossDealt: 0, ended: false, gained: 0, seed: st.run.seed, story: 1, ch: 1, firstClear: true, settled: st.run.step, drop: [], dropTaken: '' } }; };
// 1戦を最後まで。ex … 満タンになったら、その番の技の前に撃つ
const fight = (sp, st0, r, choice, ex) => {
  let st = st0; const acts = []; let n = 0; const lie = [];
  while (!st.over && n++ < 120) {
    const now = Q.beatQuestTurnNow(st), hp = st.foe.hp;
    if (now.who === 'foe') { st = Q.beatQuestTurnApply(st, perf(r), null); acts.push({ k: 'foe' }); continue; }
    if (ex && Q.beatQuestExReady(st).length) { st = Q.beatQuestExFire(st, [0]); acts.push({ k: 'ex', v: hp - st.foe.hp, over: !!st.over }); continue; }
    const m = st.members[0], list = m.techs.map((id) => Q.beatQuestTechById(sp, id, m)).filter((t) => t && Q.beatQuestTechCost(t) <= m.guts), arm = list.filter((t) => t.from === 'arm'), by = (arm.length && !acts.some((a) => a.k === 'ally') ? arm : list).sort((a, b) => a.power - b.power);
    const t = choice === 'weak' ? by[0] : by[by.length - 1]; if (!t) { st = Q.beatQuestTurnApply(st, 0, Q.BEAT_QUEST_REST_ID); acts.push({ k: 'rest' }); continue; }
    st = Q.beatQuestTurnApply(st, perf(r), t.id); const l = st.log[st.log.length - 1], bolt = (l.ex || []).filter((e) => e.k === 'bolt').reduce((a, e) => a + e.v, 0);
    acts.push({ k: 'ally', v: l.v, crit: l.superCrit ? 2 : l.crit ? 1 : 0, over: !!st.over, x: st.members[0].x, left: st.foe.hp }); if (l.v !== hp - st.foe.hp - bolt && !(st.over && l.v >= hp - bolt)) lie.push(`${l.v}≠${hp - st.foe.hp}`);
  }
  return { st, acts, mine: acts.filter((a) => a.k === 'ally'), lie };
};
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const PICKS = ONLY.length ? ONLY : process.argv.includes('--all') ? Q.beatQuestStarterChoices() : ['Mocchi', 'Tiger', 'Suezo'], RATES = [0, 0.3, 0.5, 0.6, 0.8, 0.95, 1], bad = { a: [], b: [], c: [], d: [], e: [], f: [], g: [], h: [] };
for (const sp of PICKS) for (const r of RATES) for (const choice of ['strong', 'weak']) for (const how of ['through', 'resume', 'again']) for (const seed of [5, 77, 4242]) {
  const at = `${sp} ${r * 100}% ${choice} ${how} ${seed}`; let st = begin(sp, seed); if (how === 'again') { fight(sp, st, r, choice, true); st = begin(sp, seed + 1); }
  const f1 = fight(sp, st, r, choice, true); if (f1.acts[0].k !== 'ally' || f1.mine[0].over) bad.a.push(at);
  if (!f1.mine.slice(0, 2).some((x) => x.crit === 1) || f1.mine.some((x) => x.crit === 2)) bad.b.push(at);
  const next = (x, spear) => Q.beatQuestRunNext(how === 'resume' ? reopen(sp, x) : x, party(sp), equip(sp, spear));
  const f2 = fight(sp, next(f1.st, false), r, choice, true); if (f2.mine[0].crit !== 2) bad.c.push(at);
  if ([...f1.acts, ...f2.acts].some((x) => x.k === 'ex') || [...f1.mine, ...f2.mine].some((x) => x.x >= Q.BEAT_QUEST_EX_RULE.max)) bad.d.push(at);
  const s3 = next(f2.st, true), f3 = fight(sp, s3, r, choice, true), k = f3.acts.findIndex((x) => x.k === 'ex'), after = f3.acts.slice(k + 1).filter((x) => x.k === 'ally');
  if (f3.mine[0].over || f3.mine[0].x < Q.BEAT_QUEST_EX_RULE.max || k < 0 || f3.acts.slice(0, k).filter((x) => x.k === 'ally').length !== 1) bad.e.push(at);
  if (!(k >= 0 && (f3.acts[k].over || (after.length === 1 && after[0].over)))) bad.f.push(at);
  if (f1.lie.length + f2.lie.length + f3.lie.length) bad.g.push(`${at} ${[...f1.lie, ...f2.lie, ...f3.lie][0]}`);
  if ([f1, f2, f3].some((f) => f.st.over !== 'win')) bad.h.push(at);
  if (TABLE && how === 'through' && seed === 5 && choice === 'strong') { const s = (f) => f.acts.map((x) => (x.k === 'foe' ? '守' : x.k === 'rest' ? '溜' : x.k === 'ex' ? `EX${x.v || ''}` : `${x.v}${['', 'C', 'S'][x.crit]}`)).join(' '); console.log(`${sp} ${Math.round(r * 100)}% | 1戦目 ${f1.st.foe.hpMax}: ${s(f1)} | 2戦目 ${f2.st.foe.hpMax}: ${s(f2)} | ボス ${s3.foe.hpMax}: ${s(f3)}`); }
}
const say = (l) => `${l.length}通り: ${l.slice(0, 4).join(' / ')}${PICKS.length > 3 ? ` … だれ: ${[...new Set(l.map((x) => x.split(' ')[0]))].map((sp) => `${sp}(${[...new Set(l.filter((x) => x.startsWith(`${sp} `)).map((x) => x.split(' ')[1]))].join('・')})`).join(' ')}` : ''}`;
ok('1戦目は味方から始まり、1回目の攻撃では倒れない', !bad.a.length, say(bad.a));
ok('1戦目は、2回目の攻撃までに必ずクリティカルが出る(スーパーは出ない)', !bad.b.length, say(bad.b));
ok('2戦目は、1回目の攻撃が必ずスーパークリティカル', !bad.c.length, say(bad.c));
ok('ボスの前に、EX が満タンにならない', !bad.d.length, say(bad.d));
ok('ボスは1回目の攻撃で倒れず、必ず EX が満タンになる', !bad.e.length, say(bad.e));
ok('EX を撃つと、その EX か、続く1つ目の技で必ず倒れる', !bad.f.length, say(bad.f));
ok('出た数字は、減ったライフと同じ', !bad.g.length, say(bad.g));
ok('3戦とも勝つ', !bad.h.length, say(bad.h));
{ // 1戦目とボスの最初の技: 成績85%と、クリティカルの無い満点の一歩手前で、違うダメージになる(止まる所に当たると、どう叩いても同じ数字に見える)
  const flat = []; for (const sp of PICKS) { let st = begin(sp, 5); const hit = (x, r, id) => { const y = Q.beatQuestTurnApply(x, { ...perf(r), mJ: 0, marv: 0, allMarv: false }, id); return y.log[y.log.length - 1].v; };
    for (const id of st.members[0].techs) if (hit(st, 0.85, id) >= hit(st, 0.99, id) || hit(st, 0.6, id) >= hit(st, 0.85, id)) flat.push(`${sp} 1戦目 ${hit(st, 0.6, id)}/${hit(st, 0.85, id)}/${hit(st, 0.99, id)}`);
    for (const spear of [false, true]) st = Q.beatQuestRunNext(fight(sp, st, 0.6, 'strong', true).st, party(sp), equip(sp, spear)); const arm = st.members[0].techs.find((id) => (Q.beatQuestTechById(sp, id, st.members[0]) || {}).from === 'arm');
    if (Q.beatQuestTurnNow(st).who !== 'ally') st = { ...st, queue: st.queue.filter((q) => q.who === 'ally') }; if (hit(st, 0.85, arm) >= hit(st, 0.99, arm) || hit(st, 0.6, arm) >= hit(st, 0.85, arm)) flat.push(`${sp} ボス ${hit(st, 0.6, arm)}/${hit(st, 0.85, arm)}/${hit(st, 0.99, arm)}`); }
  ok('1戦目とボスの最初の技は、上手に叩くほどダメージが大きい(同じ数字で止まらない)', !flat.length, flat.join(' / ')); }
{ // クリア済み・ほかの話・EX を撃たない人
  const st = begin('Mocchi', 5, false), first = begin('Mocchi', 5), plain = Q.beatQuestRunStart({ party: party('Mocchi'), boss: Q.beatQuestStoryBossOf(1), tier: 2, seed: 5, equip: equip('Mocchi', false), progression: true, ch: 1 });
  ok('クリア済みの第1話では、敵の強さも順番も変えない', JSON.stringify([st.foe, st.queue]) === JSON.stringify([plain.foe, plain.queue]) && Q.beatQuestLessonFight(st.run) === 0 && Q.beatQuestLessonFight(first.run) === 1);
  ok('ほかの話・周回・ボスだけの再戦では働かない', [{ ...first.run, story: 2 }, { ...first.run, lap: true }, { ...first.run, replayPlan: [1] }, { story: 1, step: 2, foes: [], firstClear: true }, null].every((run) => Q.beatQuestLessonFight(run) === 0));
  const boss = (r) => { let x = fight('Mocchi', begin('Mocchi', 5), r, 'strong', false).st; x = fight('Mocchi', Q.beatQuestRunNext(x, party('Mocchi'), equip('Mocchi', false)), r, 'strong', false).st; return fight('Mocchi', Q.beatQuestRunNext(x, party('Mocchi'), equip('Mocchi', true)), r, 'strong', false).st; };
  ok('案内をやめて EX を撃たなくても、ボスは倒せる', [0.3, 0.6, 1].every((r) => boss(r).over === 'win'));
}
{ // 1戦目だけ、叩くだけの譜面(数と時刻はそのまま)
  const kinds = (st, plainOff = false) => { const out = new Set(); let same = true; for (const sp of PICKS) { const m = Q.beatQuestTurnStart({ party: party(sp), boss: st.run.foes[0], tier: 2, equip: equip(sp, false), progression: true, ch: 1 }).members[0]; for (const id of m.techs) for (const songId of Q.BEAT_QUEST_SONG_POOL) { const t = Q.beatQuestTechById(sp, id, m), dan = Q.beatQuestDanStory({ ...st, members: [m] }, null), make = (d) => Q.beatQuestTechSong(t, { songId }, 2, false, 'HARD', false, d, { songId, k: 1, seed: 7 }), a = make(dan), b = make({ ...dan, tap: false }); if (!a) continue; a.chart.notes.forEach((n) => out.add(n.skyHeight ? 'SKY' : n.type)); if (a.chart.notes.length !== b.chart.notes.length || a.chart.notes.some((n, i) => n.timeMs !== b.chart.notes[i].timeMs || n.subLane < 0 || n.subLane + n.subLaneWidth > 12)) same = false; } } return { out: [...out], same }; };
  const one = kinds(begin('Mocchi', 5)), old = kinds(begin('Mocchi', 5, false));
  ok('1戦目の譜面は、叩く音符だけ。数と時刻は変わらず、レーンからはみ出さない', one.out.join() === 'TAP' && one.same, one.out.join()); ok('ほかの戦いでは、音符の種類を変えない', old.out.length > 1, old.out.join());
}
console.log(ng ? `\nNG ${ng}件` : '\nすべて OK'); process.exit(ng ? 1 : 0);
