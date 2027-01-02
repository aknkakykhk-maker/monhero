#!/usr/bin/env node
// 大砲・拳当て・鏡・旗。印の入切は検査の中だけ。保存先にも本体にも書き込まない。
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const read = p => fs.readFileSync(path.resolve(__dirname, '../../monster-hero', p), 'utf8');
const part = p => read('src/parts/39-beat-quest' + (p ? '-' + p : '') + '.jsx');
const flag = 'const BEAT_QUEST_NEW4_ON = true;';
assert.ok(part('weapon').includes(flag), '公開の印は入(12/31)');
const load = on => {
  const files = [read('data/assistant-masmon-techs.js'), part(''), part('turn'), on ? part('weapon') : part('weapon').replace(flag, 'const BEAT_QUEST_NEW4_ON = false;'),
    ...['arm', 'arm-moves', 'arm-can', 'farm', 'ex', 'auto', 'rush', 'talent', 'foe-set', 'song-chart', 'combo'].map(part),
    part('resume').split('// 「続きから / 最初から」を聞く窓')[0]];
  const ctx = vm.createContext({ console });
  vm.runInContext(files.join('\n;\n'), ctx);
  return (code, vars = {}) => vm.runInContext('(() => { ' + code + ' })()', Object.assign(ctx, vars));
};
const off = load(false), on = load(true);
const users = {
  cannon: 'Mocchi Suezo Golem Mitarashi Monol MelWhip Kuromy Ghost Spooky',
  knuckle: 'Mocchi Tiger Ham Golem Mitarashi Zan Dreamy',
  mirror: 'Suezo Pixie Pandora Iblis Snegurochka Undine Yaobikuni Illumine Kyubi Orihime Ghost',
  flag: 'Tiger KenshiMocchi Mia Oboro Plant Eiki Ark Floriel Yggdrasil Melody',
};
const weapon = (form, tier = 1, rarity = 'N') => ({ form, tier, rarity, uid: form, plus: 0, dup: 0 });
const party = { members: ['Mocchi', 'Tiger', 'Suezo'].map(sp => ({ sp })) };
const boss = { id: 'bq_story_120', name: '検査', sp: 'Pixie', kind: 'boss', lv: 10, speed: 10, songId: 'a', hp: 3000,
  phase: 0, phases: [1, 2, 3].map(k => ({ name: '形態' + k, hp: 1000 })) };
const items = [weapon('cannon', 1, 'L'), weapon('knuckle'), weapon('flag'), weapon('mirror'), weapon('sword')];
const wield = { Mocchi: ['cannon', 'knuckle', 'sword'], Tiger: ['flag'], Suezo: ['mirror'] };
const equip = { arms: { items }, armWield: wield, armSlots: 4 };
const copy = x => JSON.parse(JSON.stringify(x));
for (const run of [off, on]) run('return true', { assert, weapon, party, boss, equip, users, items, wield, copy });
for (const [run, enabled] of [[off, false], [on, true]]) run(`
  assert.equal(BEAT_QUEST_WEAPON_FORMS.length, enabled ? 24 : 20);
  const bag = { armOk: true, arms: { items: [] }, farmOk: true, farm: { shard: 99999, mats: Object.fromEntries(Object.values(BEAT_QUEST_MAT_SETS).flat().map(k => [k, 99999])) } };
  for (const [form, names] of Object.entries(users)) {
    assert.equal(beatQuestFarmForms('', 0).includes(form), enabled);
    assert.equal(!!beatQuestCraft(bag, form, 'N', 'crafted'), enabled);
    for (const [sp, list] of Object.entries(BEAT_QUEST_ARM_CAN)) {
      assert.ok(list.length >= 8 && list.length <= 14);
      assert.equal(beatQuestArmCan(sp, form), enabled && names.split(' ').includes(sp), sp + form);
      if (!beatQuestArmCan(sp, form)) continue;
      for (const tier of [1, 16]) for (const rarity of ['N', 'L']) {
        const ts = beatQuestArmTechs(weapon(form, tier, rarity), sp);
        assert.ok(ts.length && ts.every(t => t.name && t.guts > 0 && (form === 'flag' ? !t.power && t.help : t.power > 0)), sp + form);
      }
    }
  }
`, { enabled });
const saved = off(`
  const a = beatQuestNormalizeArms({ v: 3, items });
  assert.equal(a.items.length, 1);
  const w = beatQuestNormalizeArmWield(wield, a);
  assert.equal(w.Mocchi[0], null);
  return { bag: beatQuestArmsForSave(a), worn: beatQuestArmWieldForSave(w, wield, a) };
`);
on(`
  const a = beatQuestNormalizeArms(saved.bag), w = beatQuestNormalizeArmWield(saved.worn, a);
  for (const x of items) assert.deepEqual(copy(a.items.find(y => y.uid === x.uid)), x);
  for (const sp of Object.keys(wield)) assert.deepEqual(copy(w[sp].filter(Boolean)), wield[sp]);
`, { saved: copy(saved) });
console.log('OK 印の入切・装備表・落ちる場所・製作・保存と復帰');
const ally = i => ({ who: 'ally', i }), enemy = { who: 'foe' };
const start = (run = on, gear = equip) => run(`
  const b = beatQuestTurnStart({ party, boss, equip: gear });
  b.run = { story: 120, step: 2, foes: [boss, boss, boss], seed: 42, exp: 0, bossDealt: 0, firstClear: true };
  b.foe.hpMax = b.foe.hp = 100000; b.foe.techs = [];
  return b;
`, { gear });
const act = (b, id, guard = null, run = on) => run('return beatQuestTurnApply(b, { rate: 0.8, critForce: 0 }, id, guard)', { b, id, guard });
const old = { arms: { items: [weapon('sword')] }, armWield: { Mocchi: ['sword'] } };
const play = run => {
  let b = start(run, old);
  for (let n = 0; n < 12 && !b.over; n++) {
    const q = b.queue[0];
    b = act(b, q.who === 'ally' ? b.members[q.i].techs[0] : null, null, run);
  }
  return copy(b);
};
// 同じ12手を実行した結果(2027-01-02 に、剣の能力の見直し r1226-930 の数へ置き直した)。両方の経路が同時に変わっても検出する。
const before = play(off);
assert.equal(before.foe.hp, 98080); // 限界突破(r1226-948)で、0凸の剣の技が前の上限まで強化した強さになった分
assert.deepEqual(before.members.map(m => [m.hp, m.guts]), [[569, 33], [469, 12], [430, 15]]);
assert.deepEqual(before.log.map(l => l.v), [324, 93, 266, 53, 324, 93, 266, 36, 324, 93, 266, 36]);
assert.deepEqual(before, play(on));
console.log('OK 既存武器の戦闘結果・記録は入切で同一');
// 各手の間で、戦闘状態を JSON で往復しても同じになること。
const use = (b, i, id) => {
  const state = copy(b);
  state.queue = [ally(i), enemy]; state.members[i].guts = 100;
  return act(state, 'wa:' + id);
};
const strike = (b, guard = null) => act({ ...copy(b), queue: [enemy, ally(0)] }, null, guard);
{
  const b = use(start(), 0, 'cannon');
  b.round++; b.queue = [ally(0), enemy];
  const m = b.members[0]; m.guts = 100;
  assert.equal(act(b, 'wa:cannon'), b);
  on(`
    const m = b.members[0];
    assert.ok(beatQuestTechLocked(b, m, m.wt['wa:cannon']));
    assert.ok(!beatQuestTechLocked(b, m, m.wt['wa:cannon:2']));
    assert.ok(!beatQuestTechLocked(b, m, m.wt['wa:sword']));
    for (let k = 0; k < 30; k++) assert.notEqual(beatQuestAutoPick(b, 0, beatQuestRng(k)), 'wa:cannon');
    m.techs = ['wa:cannon'];
    assert.equal(beatQuestRushPick(b, m, Math.random), null);
    assert.equal(beatQuestAutoTurn(b).log.at(-1).k, 'rest');
    b.round++;
    assert.equal(beatQuestAutoTurn(b).log.at(-1).id, 'wa:cannon');
  `, { b: copy(b) });
  for (const tier of [1, 5, 9, 13, 16]) for (const rarity of ['N', 'L']) on(`
    const power = form => beatQuestArmTech(weapon(form, tier, rarity), 'Mocchi').power;
    for (const {id} of BEAT_QUEST_WEAPON_FORMS) if (id !== 'cannon') assert.ok(power('cannon') > power(id), [id, tier, rarity].join('/'));
  `, { tier, rarity });
  console.log('OK 大砲の威力・技別の再装填・オート');
}
{
  let b = start();
  const bonus = () => on("return beatQuestArmHit(b, 0, b.members[0].wt['wa:knuckle']).own", { b });
  for (const pct of [0, 15, 30, 45, 45]) {
    assert.equal(Math.round(100 * bonus()), pct);
    b = use(b, 0, 'knuckle');
  }
  b = use(b, 0, 'sword'); assert.equal(bonus(), 0);
  assert.ok(b.members[0].wt['wa:knuckle'].guts < b.members[0].wt['wa:sword'].guts);
  console.log('OK 拳当ての初撃・消費・連続使用・上限と解除');
}
{
  let b = start();
  // 全体攻撃、決め技、こだまを実際の被弾経路で受ける。
  const all = on("return beatQuestTechsOf('Pixie').find(t => beatQuestTechTarget(t) === 'all').id");
  b.round = 4; b.foe.techs = [all]; b.foe.pow = b.foe.wise = 50000;
  b.foe.set = { rows: { [all]: [3, 50] }, best: [all], n: [all] };
  b.members.forEach(m => { m.hp = 5; });
  assert.ok(on('return beatQuestFoeTechNow(b).best', { b }));
  const raised = use(b, 1, 'flag');
  assert.equal(raised.dealt, 0); assert.equal(raised.log.at(-1).v, 0);
  assert.deepEqual(copy(raised.log.at(-1).fx), ['lastStand']); // 攻める番も守る番も、結果の札に「致死回避」と出る
  assert.deepEqual(copy(strike(b, { i: 1, techId: 'wa:flag' }).log.find((l) => l.k === 'heal').fx), ['lastStand']);
  assert.equal(on('return BEAT_QUEST_ARM_FX_NAMES.lastStand'), '致死回避');
  const hit = strike(raised);
  const echo = copy(raised);
  echo.foe.quirks = ['echo']; echo.foe.top = { i: 0, d: echo.foe.hpMax };
  echo.members[0].sh = 999999;
  assert.ok(strike(echo).members[0].flagSaved);
  assert.ok(hit.members.every(m => m.hp === 1 && m.flagSaved));
  const cover = copy(raised); cover.members[0].ac = { v: 0.5, t: 2 };
  const protectedTeam = strike(cover);
  assert.ok(protectedTeam.members.every(m => m.hp === 1 && m.flagSaved && !m.flagHit));
  assert.equal(strike(protectedTeam).over, 'lose');
  on(`
    const m = b.members[0], t = beatQuestArmTech(weapon('tome'), m.sp);
    m.tl = { uq: t.id, fx: [['replay', 1]] }; b.tl = {};
    beatQuestTalentAid(b, 0, t, 1, { i: 1, t: b.members[1].wt['wa:flag'] });
    assert.equal(b.flag.i, 1);
  `, { b: copy(raised) });
  const spent = copy(raised);
  spent.members[1].flagSaved = true;
  const fallen = strike(spent);
  assert.deepEqual(copy(fallen.members.map(m => m.hp)), [1, 0, 1]);
  assert.equal(fallen.flag.active, false);
  hit.round++;
  assert.equal(on("return beatQuestGuardActs(b).filter(x => x.t.form === 'flag').length", { b: hit }), 0);
  hit.round++;
  assert.equal(strike(use(hit, 1, 'flag')).over, 'lose');
  const guard = strike(b, { i: 1, techId: 'wa:flag' });
  assert.ok(guard.members.every(m => m.hp === 1));
  assert.equal(strike(act({ ...raised, queue: [ally(1), enemy] }, on('return BEAT_QUEST_REST_ID'))).over, 'lose');
  console.log('OK 旗は無攻撃・全員各1回・次の自分の番で終了・連続不可・守る番');
}
{
  const rate = on("return beatQuestTechRole(beatQuestArmTech(weapon('mirror', 16, 'L'), 'Suezo')).reflect");
  assert.equal(rate, 0.45);
  const b = use(start(), 2, 'mirror');
  assert.equal(b.members[2].reflect, 0.25);
  b.foe.quirks = ['aimWeak']; b.members[2].hp = 100;
  const shield = copy(b); shield.members[2].sh = 999999;
  assert.equal(strike(shield).foe.hp, shield.foe.hp);
  const hit = strike(b), damage = hit.log.at(-1).vs[2];
  const lethal = copy(b); lethal.members[2].hp = 4; lethal.foe.pow = lethal.foe.wise = 50000;
  const fallen = strike(lethal);
  assert.equal(fallen.members[2].hp, 0);
  assert.equal(fallen.members[2].reflect, undefined);
  assert.equal(lethal.foe.hp - fallen.foe.hp, 1);
  assert.ok(damage > 0);
  assert.equal(b.foe.hp - hit.foe.hp, Math.round(Math.min(100, damage) * 0.25));
  const next = act({ ...b, queue: [ally(2), enemy] }, on('return BEAT_QUEST_REST_ID'));
  assert.equal(strike(next).foe.hp, next.foe.hp);
  b.foe.hp = 1; b.members[0].flagSaved = true;
  const win = strike(b);
  assert.equal(win.over, 'win'); assert.ok(win.killed);
  on(`
    const settled = beatQuestRunSettle(b);
    assert.equal(settled.run.nextPhase, 1);
    assert.equal(beatQuestResumeMake(settled, party), null);
    const next = beatQuestRunNext(settled, party, equip);
    assert.equal(next.foe.phase, 1); assert.ok(next.members[0].flagSaved && !next.over);
    b.foe.phase = 2;
    assert.ok(beatQuestRunSettle(b).run.ended);
  `, { b: copy(win) });
  console.log('OK 鏡の反射率・期限・撃破・形態変化と最終勝利');
}
// 物語での保存は戦いの区切りだけ。再開時も武器は同じで、前の戦いの制限を持ち越さない。
on(`
  const b = used, foes = beatQuestRunPlan({ party, boss, seed: 42 });
  Object.assign(b.run, { step: 0, settled: 0, foes });
  b.over = 'win';
  const rec = beatQuestResumeNormalize(copy(beatQuestResumeMake(b, party)));
  assert.ok(rec && rec.at === 'run');
  const restored = beatQuestResumeBattle({ party }, rec);
  const next = beatQuestRunNext(restored, party, equip);
  assert.equal(next.run.step, 1);
  assert.ok(next.members[0].wt['wa:cannon'] && next.members[1].wt['wa:flag'] && next.members[2].wt['wa:mirror']);
  assert.ok(!next.flag && next.members.every(m => !m.flagSaved && !m.reload && !m.reflect && !m.fist));
`, {
  used: use(use(use(start(), 0, 'cannon'), 1, 'flag'), 2, 'mirror'),
  beatQuestStoryBossOf: () => boss, beatQuestStoryAt: () => ({ ch: { chapter: 12 } }),
  beatQuestFieldParty: p => p, beatQuestEquipOf: () => equip,
});
console.log('OK 戦いの区切りで中断・再開');
// 使えない技しか残らない時も、オート・クエストバトル(手下3戦とボス)・修行・ビートラッシュが必ず進む(大砲の次のラウンド・旗の連続で、同じ番のまま止まらない)
{
  const { Q } = require('./beat-quest-measure'), can = (form) => Object.keys(Q.BEAT_QUEST_ARM_CAN).filter((sp) => Q.beatQuestArmCan(sp, form));
  const kit = (sps, forms, rarity) => {
    const members = sps.map((sp) => ({ sp, exp: 4000 })), items = [], armWield = {};
    members.forEach((m, i) => { armWield[Q.beatQuestMemberKey(m)] = forms[i].map((form, k) => { items.push({ uid: `n${i}${k}`, form, rarity, tier: 1, plus: 0, dup: 0 }); return `n${i}${k}`; }); });
    return { party: { members, bank: {}, techs: {} }, equip: { gear: { items: [] }, loadout: {}, arms: Q.beatQuestNormalizeArms({ items }), armWield, armSlots: 1 } };
  };
  const teams = [...Object.keys(users).flatMap((form) => [[[can(form)[0]], [[form]]], [can(form).slice(0, 3), [[form], [form], [form]]]]), [['Mocchi', 'Tiger', 'Suezo'], [['cannon'], ['flag'], ['mirror']]], [['Golem', 'Tiger', 'Suezo'], [['knuckle'], ['flag'], ['cannon']]]];
  let locked = 0, turns = 0;
  // 1手ごとに、番が必ず進む。only … 持っている武器の技だけにする(自分の技で逃げられない、いちばん止まりやすい形)
  const run = (st, rnd, only, note) => {
    for (let n = 0; n < 1500; n++) {
      if (only) st.members.forEach((m) => { m.techs = m.techs.filter((id) => /^wa:/.test(id)); });
      const now = Q.beatQuestTurnNow(st); if (!now) return st;
      const m = now.who === 'ally' && st.members[now.i]; if (m && m.techs.some((id) => Q.beatQuestTechLocked(st, m, Q.beatQuestTechById(m.sp, id, m)))) locked++;
      const next = Q.beatQuestAutoTurn(st, '', rnd); assert.ok(next !== st && next.log.length > st.log.length, note + ' で番が進まない'); st = next; st.foe.hp = Math.max(0, st.foe.hp); turns++;
    }
    assert.fail(note + ' が終わらない');
  };
  for (const [k, [sps, forms]] of teams.entries()) for (const rarity of ['N', 'L']) for (const only of [false, true]) {
    const { party, equip } = kit(sps, forms, rarity), rnd = Q.beatQuestRng(100 + k), note = `${forms.join('/')} ${rarity} ${only ? '武器の技だけ' : ''}`;
    let b = Q.beatQuestLapStart({ party, equip, boss: Q.beatQuestStoryBossOf(5), no: 5, seed: 7 + k }), wins = 0;
    if (only) b.foe.hp = Math.min(b.foe.hp, 400);
    for (let step = 0; step < 4; step++) {
      b = Q.beatQuestLapSettle(run(b, rnd, only, note)); if (b.run.ended) break;
      wins++; b.run.lapDone = b.run.step; b = Q.beatQuestLapNext(b, party, equip); assert.equal(b.run.step, step + 1, note);
    }
    assert.ok(b.over && b.run.ended, note);
    const st = Q.beatQuestTurnStart({ party, equip, boss: Q.beatQuestTrainLord(Q.BEAT_QUEST_TRAIN_SPOTS[1][0], 3), tier: 2, progression: true, ch: 1 }); st.run = { step: 0, foes: [st.foe], train: 'c1_gate', trainLv: 3, ch: 1, seed: 5 };
    assert.ok(run(st, rnd, only, '修行 ' + note).over);
    if (!only) { const p = Q.beatQuestRushPower({ no: 5, party, equip, boss: Q.beatQuestStoryBossOf(5) }); assert.ok(p.hp > 0 && p.hits.every((v, i) => Number.isFinite(v) && (!i || (v > 0 && v >= p.hits[i - 1]))), 'ラッシュ ' + note + p.hits); }
  }
  assert.ok(locked > 100, `使えない技がある番 ${locked}`);
  console.log(`OK オート・クエストバトル・修行・ラッシュが止まらない(${turns}手・使えない技がある番 ${locked}回)`);
}
