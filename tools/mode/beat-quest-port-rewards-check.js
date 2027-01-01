#!/usr/bin/env node
// 第2章の渡し物・素材・作製と追加効果。本体の計算を読み、手元だけの隊で確かめる。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const part = (n) => fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts/', n + '.jsx'), 'utf8');
const lines = fs.readFileSync(path.join(__dirname, '../../monster-hero/data/assistants.js'), 'utf8');
const screen = part('80-screen-rhythm-quest');
const gear = part('39-beat-quest-gear-ui');
const parts = [
  part('39-beat-quest-gear-art-more'),
  lines.slice(lines.indexOf('const BEAT_QUEST_ARM_GIFT_LINES'), lines.indexOf('// <beat-quest-story-ch1>')),
  screen.match(/^let beatQuestArmReachNow = .+;$/m)[0],
  screen.slice(screen.indexOf('const BEAT_QUEST_CH1_COACH ='), screen.indexOf('const BeatQuestRunResult =')),
  gear.slice(gear.indexOf('const BQG_WEAPON_ART ='), gear.indexOf('const beatQuestArmItemName =')),
  "const beatQuestTrainDayKey = () => '2026-12-27';", // 同じ日の周回だけを測る
  ...['39-beat-quest', '39-beat-quest-turn', '39-beat-quest-weapon', '39-beat-quest-arm', '39-beat-quest-arm-can', '39-beat-quest-auto', '39-beat-quest-farm'].map(part),
  part('39-beat-quest-arm-gift').split('// 「槍を手に入れた」の札の上に')[0],
  part('39-beat-quest-starter').split('// ── 相棒を選ぶ画面')[0],
];
const ctx = vm.createContext({ console, __mhBeatQuestFull: true });
vm.runInContext(parts.join('\n;\n'), ctx);
const q = (name) => vm.runInContext('beatQuest' + name, ctx);
const eq = (x, y) => assert.deepEqual(JSON.parse(JSON.stringify(x)), y);
const members = ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 0 }));
const base = () => ({ armOk: true, farmOk: true, storyOk: true, party: { members }, starter: { pick: 'Mocchi', joined: ['Tiger', 'Suezo'] }, armWield: {}, arms: q('NormalizeArms')({ items: [] }), farm: q('FarmState')(null).farm, mats: { shard: 0 } });
// 装備ランクと技ランクは別。拾う通常品は、上振れした段や別の型でも技ランク3以内。
{
  const users = vm.runInContext('BEAT_QUEST_ARM_CAN', ctx);
  const tech = q('ArmTech'), roll = q('WeaponRollTier');
  eq([q('RankDropLo')(2), q('RankDropHi')(2)], [2, 4]);
  for (const boss of [false, true]) {
    const tiers = new Set(Array.from({ length: 1000 }, (_, i) => roll({ chapter: 2, boss }, () => i / 1000)));
    eq([...tiers], [2, 3, 4, 5, 6]);
    for (const [sp, forms] of Object.entries(users)) for (const form of forms) {
      for (const tier of tiers) for (const line of [1, 2]) {
        const t = tech({ uid: 'ordinary', form, tier, line, rarity: tier > 4 ? 'R' : 'L' /* 第2章の伝説は装備ランク4まで(r1226-533) */, plus: 0, dup: 0 }, sp);
        assert(t && !t.legend && t.rank >= 1 && t.rank <= 3, [sp, form, tier, line].join(' '));
      }
    }
  }
}
const items = { 11: 'dagger', 12: 'chakram', 13: 'claw', 14: 'tome', 15: 'stick', 16: 'bow', 18: 'staff' };
{
  const s = base();
  for (let no = 1; no <= 20; no++) {
    const rows = q('ArmGiftLeft')(s.arms, no);
    if (no >= 11) eq(rows, items[no] ? [[items[no], '', 'before']] : []);
    if (!rows.length) continue;
    Object.assign(s, q('ArmGiftGive')(s, rows.map((r) => [no, r]), no, true));
    eq(q('ArmGiftLeft')(s.arms, no), []);
    if (no < 11) continue;
    const w = s.arms.items.at(-1);
    for (const sp of vm.runInContext('Object.keys(BEAT_QUEST_ARM_CAN)', ctx)) assert(q('ArmCanUse')(sp, w));
  }
  assert.equal(vm.runInContext('Object.keys(BEAT_QUEST_ARM_CAN).length', ctx), 31);
  assert.equal(s.arms.items.length, 19);
  assert.equal(Object.values(s.armWield).flat().filter(Boolean).length, 12);
  for (const m of members) assert.equal(q('ArmCanUse')(m.sp, { form: 'bow' }), false);
}
// 初回のボス直前に、武器と持ち替えの案内が一緒に入る。受け取り済み・読めない時は案内を出さない。
for (const no of Object.keys(items).map(Number)) {
  const s = base(), uid = 'gift-' + no + '-' + items[no];
  const live = q('ArmGiftScript')(no), read = q('ArmGiftScript')(no, 'before', true);
  assert(live.length > 0 && !live.some((l) => l.band), '持ち替えの窓より先に入手のお知らせを出さない');
  eq(read.filter((l) => l.band).map((l) => l.weaponArt), [[items[no]]]);
  s.battle = { over: 'win', run: { story: no, step: 0, foes: [{}, {}, {}] } };
  const give = () => q('PortGift')(s, no);
  assert.equal(give(), null);
  s.battle.run.step = 1;
  s.armOk = false;
  assert.equal(give(), null);
  s.armOk = true;
  Object.assign(s, give());
  eq([s.battle.run.portGift, s.arms.items[0].uid], [uid, uid]);
  assert(Object.values(s.armWield).flat().includes(uid));
  assert.equal(give(), null);
}
// 手下を1体ごとに抽選するのは周回。物語は初勝利した時に一度だけまとめて渡す。
for (let no = 11; no <= 20; no++) {
  const s = base(), [mat, loot] = no < 14 ? ['grass', 'note'] : no < 17 ? ['straw', 'vane'] : ['stone', no === 20 ? 'rock' : 'skin'];
  eq(q('MatsOf')('', no), [mat, loot]);
  const give = (kind, firstClear = true, over = 'win') => {
    const step = kind === 'boss' ? 2 : 0;
    const battle = { over, armed: true, foe: { kind }, run: { story: no, ch: 2, step, settled: step, firstClear, seed: 4, ended: step === 2 } };
    return q('FarmLoot')(s, { battle }, (i) => 'a' + i);
  };
  eq(give('minion').farm.mats, {});
  eq(give('boss', false).farm.mats, {});
  const won = give('boss');
  eq(won.farm.mats, { [mat]: 2, [loot]: 1 });
  assert.equal(q('FarmLoot')(s, won), won);
  for (const over of ['lose', 'time']) assert.equal(give('boss', true, over).farm, undefined);
  for (const kind of ['minion', 'boss']) {
    const r = q('LapRoll')({ kind, no, chapter: 2, mul: 1 }, () => 0.3);
    eq(r.mats, { [kind === 'boss' ? loot : mat]: 1 });
  }
}
{
  const story = { cleared: Array.from({ length: 19 }, (_, i) => i + 1) };
  assert.equal(q('MatEpisode')('skin', story), 19);
  assert.equal(q('MatEpisode')('rock', story), 10);
  assert.equal(q('MatEpisode')('vane', story), 16);
  assert.equal(q('MatEpisode')('note', story), 13);
  eq(q('MatsOf')('', 21), null);
}
// 修行の場は1勝の手下素材3つとボス素材2つ。伝説を直接受け取る抽選はない。
for (const [spot, mat, loot] of [
  ['c2_breakwater', 'grass', 'note'], ['c2_pier', 'straw', 'vane'], ['c2_reef', 'straw', 'vane'], ['c2_undersea', 'stone', 'skin'],
]) {
  const battle = { over: 'win', armed: true, foe: { kind: 'boss' }, run: { train: spot, trainLv: 15, ch: 2, step: 0, settled: 0, ended: true, seed: 7 } };
  const patch = q('FarmLoot')(base(), { battle }, (i) => 'r' + i);
  eq(patch.farm.mats, { [mat]: 3, [loot]: 2 });
  assert(!patch.battle.run.farmGot.some(q('PortLegend')));
}
const crafted = {};
for (const [no, form, move, rank, mat, loot] of [
  [15, 'spear', 'ピーチトルネード', 4, 'straw', 'vane'],
  [20, 'axe', 'デュー・オルタンシア', 3, 'stone', 'rock'],
]) {
  const s = base();
  s.story = { cleared: [5, 10] };
  s.farm = { ...s.farm, shard: 300, mats: { [mat]: 60, [loot]: 80 } };
  const coach = (extra = {}, over = 'win') => q('ChapterResultCoach')({ over, run: { story: no, firstClear: true, ended: true, ...extra } }, false, {});
  for (const over of ['lose', 'time']) assert.equal(coach({}, over), null);
  for (const extra of [{ firstClear: false }, { replayPlan: [1] }, { ended: false }, { drop: ['plain_sword'] }]) assert.equal(coach(extra), null);
  const [title, place, how] = coach();
  assert.equal(place, 'lab');
  assert(how.includes(move) && how.includes('技ランク' + rank));
  assert.match(how, new RegExp('研究所.*武器を育てる\\s+作る.*伝説.*第' + no + '話'));
  const craft = () => q('PortCraft')(s, no, 'p' + no);
  assert.equal(craft(), null);
  s.story.cleared.push(no);
  ctx.__mhBeatQuestFull = false;
  assert.equal(coach(), null);
  assert.equal(craft(), null);
  ctx.__mhBeatQuestFull = true;
  for (const flag of ['storyOk', 'armOk', 'farmOk']) {
    s[flag] = false;
    assert.equal(craft(), null);
    s[flag] = true;
  }
  for (const [bag, key] of [[s.farm.mats, mat], [s.farm.mats, loot], [s.farm, 'shard']]) {
    bag[key]--;
    assert.equal(craft(), null);
    bag[key]++;
  }
  eq([s.farm.mats, s.farm.shard, s.arms.items], [{ [mat]: 60, [loot]: 80 }, 300, []]);
  const out = craft(), w = out.arms.items[0], t = q('ArmTech')(w);
  assert.equal(q('PortCraft')({ ...s, ...out }, no, 'second'), null);
  crafted[no] = w;
  assert.equal(q('PortLegend')(w).name, no === 15 ? 'ラブキュート・スピア' : 'ミステリアス・アクス');
  assert.equal(title, q('PortLegend')(w).name);
  const art = vm.runInContext('bqgWeaponArt', ctx);
  assert.equal(art(q('PortArm')(no)), art(w));
  assert(art(w) && fs.existsSync(path.join(__dirname, '../../monster-hero', art(w))));
  eq([out.farm.mats, out.farm.shard], [{}, 0]);
  eq([w.form, w.rarity, w.tier, w.lock, t.name, t.rank, t.guts, t.legend], [form, 'L', 4, true, move, rank, 24, no]);
  eq(q('ArmTech')(q('NormalizeArm')(w)), JSON.parse(JSON.stringify(t)));
  const ordinary = q('ArmTech')({ ...w, uniq: '' });
  assert.notEqual(ordinary.name, move);
  assert(!ordinary.legend);
  for (const [i, rate] of [0.59, 0.6, 0.8, 0.95].entries()) {
    const st = { foe: { hp: 500, ad: {} }, members: [1000, 70, 0].map((hp, j) => ({ hp, hpMax: j ? 100 : 2000, guts: 0 })) };
    const rows = q('ArmRows')(st, st.members[0], t);
    assert.equal(rows.length, 1);
    assert.equal(q('ArmHit')(st, 0, t).own, 0);
    q('ArmApply')(st, 1, t, { rate }, 100);
    eq(st.foe.ad, {});
    if (form === 'spear') {
      const n = [16, 26, 32, 40][i];
      eq(st.members.map((m) => m.guts), [n, n, 0]);
      assert.equal(rows[0].at[3 - i].s, '+' + n);
    } else {
      eq(st.members.map((m) => m.hp), [Math.min(2000, 1000 + [456, 730, 912, 1140][i]), 70, 0]);
      assert(!rows[0].who.includes('全員'));
    }
  }
}
{
  const s = base(), a = crafted[15], b = crafted[20], copy = { ...a, uid: 'other' };
  s.arms.items = [a, b, copy];
  s.armWield = { Mocchi: [a.uid] };
  const clash = (key, slot, w) => q('PortClash')(s, key, slot, w.uid);
  assert(clash('Mocchi', 1, b));
  assert(clash('Suezo', 1, copy));
  assert(!clash('Mocchi', 0, b));
  assert(!clash('Suezo', 1, a));
  assert(!clash('Suezo', 1, b));
  const wield = { Mocchi: [a.uid, b.uid], Suezo: [copy.uid] };
  eq(q('ArmWieldFit')(wield, s.arms, members), { Mocchi: [a.uid, null] });
}
{
  const s = base(), cap = vm.runInContext('BEAT_QUEST_WEAPON_BAG_MAX', ctx);
  s.arms.items = Array.from({ length: cap }, (_, i) => ({ uid: 's' + i, form: 'sword', rarity: 'N', tier: 1, plus: 0, dup: 0 }));
  const more = q('FarmPut')(s, s.farm, [q('PortArm')(15)], () => 'reserve');
  eq([more.melt, more.arms.items.length, more.arms.keep[0].lock], [0, cap, true]);
  assert.equal(q('PortLegend')(q('NormalizeArm')(more.arms.keep[0])).ep, 15);
  assert.equal(q('ArmGiftGive')(s, [[11, ['dagger', '', 'before']]], 11), null);
}
{
  const story = { cleared: Array.from({ length: 19 }, (_, i) => i + 1) };
  const legends = vm.runInContext('BEAT_QUEST_PORT_LEGENDS', ctx);
  eq(q('MatEpisodes')('rock', story), [10]);
  eq(q('PortRoutes')('rock', story, legends[20]), []);
  eq(q('PortRoutes')('shard', story, legends[20]), []);
  eq(q('PortRoutes')('vane', story, legends[15]), [15, 16, 14]);
  eq(q('PortRoutes')('straw', story, legends[15]), [15, 16, 14]);
  eq(q('PortRoutes')('shard', story, legends[15]), [15]);
  eq(q('PortRoutes')('vane', story, null), [16, 15, 14]);
  story.cleared.push(20);
  eq(q('MatEpisodes')('rock', story), [20, 19, 18, 10]);
  eq(q('PortRoutes')('rock', story, legends[20]), [20, 19, 18]);
  eq(q('PortRoutes')('stone', story, legends[20]), [20, 19, 18, 17]);
  eq(q('PortRoutes')('shard', story, legends[20]), [20]);
  eq(q('MatEpisodes')('skin', story), [19, 18, 17, 9, 8, 7]);
  for (const no of [18, 19]) {
    for (const target of ['rock', '']) {
      const r = q('LapRoll')({ kind: 'boss', no, chapter: 2, mul: 1, target }, () => 0.6);
      eq(r.mats, { [target || 'skin']: 1 });
    }
  }
}
// 周回の決着処理を通す。伝説が出た時にも通常の素材が入り、同じ戦いでは二度引かない。
for (const no of [15, 20]) {
  const s = base();
  s.story = { cleared: [5, 10, no] };
  const sum = { down: 3, exp: 0, shared: 0, farmGot: [], farmMats: {}, farmShard: 0, farmTicket: 0 };
  const fight = (seed, kind = 'boss', over = 'win') => ({ over, foe: { kind }, log: [{ k: 'ally', rate: 80 }], run: { story: no, lap: true, step: 3, settled: 3, ch: 2, seed, hand: true, sum } });
  const attempt = (b) => q('LapResolve')(s, b, (i) => 'a' + i);
  let first = null;
  for (let seed = 1; seed <= 2000; seed++) {
    const r = attempt(fight(seed));
    if (r.battle.run.farmGot.some((w) => q('PortLegend')(w)?.ep === no)) { first = r; break; }
  }
  assert(first);
  eq(first.battle.run.farmMats, { [no === 15 ? 'vane' : 'rock']: 1 });
  assert.equal(attempt(first.battle).arms, undefined);
  const seed = first.battle.run.seed;
  assert.equal(attempt(fight(seed, 'boss', 'time')).arms, undefined);
  assert(!attempt(fight(seed, 'minion')).battle.run.farmGot.some(q('PortLegend')));
  s.story.cleared.pop();
  assert(!attempt(fight(seed)).battle.run.farmGot.some(q('PortLegend')));
}

// 合成した記録でなく、実戦の武器欄から取り出した技で演出用のログまで確かめる。
{
  const { Q } = require('./beat-quest-measure');
  for (const no of [15, 20]) {
    const w = crafted[no];
    const can = Object.keys(Q.BEAT_QUEST_ARM_CAN).filter((sp) => Q.beatQuestArmCanUse(sp, w));
    assert.equal(can.length, no === 15 ? 21 : 11);
    const party = { members: [{ sp: can[0], exp: 2000 }], bank: {}, techs: {} };
    const key = Q.beatQuestMemberKey(party.members[0]);
    const equip = { gear: { items: [] }, loadout: {}, arms: Q.beatQuestNormalizeArms({ items: [w] }), armWield: { [key]: [w.uid] }, armSlots: 4 };
    const boss = Q.beatQuestStoryBossOf(17);
    let b = Q.beatQuestTurnStart({ party, boss, tier: 2, equip, progression: true, ch: 2 });
    b.run = { story: 17, step: 2, seed: 1, ch: 2, firstClear: true, foes: [boss, boss, boss] };
    while (Q.beatQuestTurnNow(b)?.who === 'foe') b = Q.beatQuestTurnApply(b, { rate: 1 }, null);
    const m = b.members[0], t = Q.beatQuestTechById(m.sp, m.techs[0], m);
    assert.equal(t.legend, no);
    const next = Q.beatQuestTurnApply(b, { rate: 0.8, critForce: 0 }, t.id);
    const log = next.log.at(-1);
    assert(log.v > 0);
    eq([log.k, log.id, log.tech], ['ally', t.id, no === 15 ? 'ピーチトルネード' : 'デュー・オルタンシア']);
  }
}

// 港を1日2話・奇数2周、偶数3周。毎朝リセットし、6日目から各武器の素材だけを毎日5周集める。
// 端数だけ抽選する本体と同じ確率で、所持数ごとの確率を順に足す。必要数以上は末尾にまとめる。
{
  const { lap, drop, cost } = vm.runInContext('({ lap: BEAT_QUEST_LAP, drop: BEAT_QUEST_LAP_DROP, cost: BEAT_QUEST_PORT_COST })', ctx);
  const routes = [15, 20], miss = { 15: 1, 20: 1 };
  const stock = ['grass', 'note', 'straw', 'vane', 'stone', 'skin', 'rock'];
  const counts = Object.fromEntries(stock.map((id) => [id, 0]));
  const dist = Object.fromEntries(stock.map((id) => [id, [1]]));
  function receive(id, value, cap) {
    counts[id] += value;
    const next = Array(cap + 1).fill(0), whole = Math.floor(value), p = value - whole;
    dist[id].forEach((chance, n) => {
      next[Math.min(cap, n + whole)] += chance * (1 - p);
      next[Math.min(cap, n + whole + 1)] += chance * p;
    });
    dist[id] = next;
  }
  const mul = q('LapMul');
  function lapWin(no, today) {
    const [mat, loot] = q('MatsOf')('', no);
    const first = (today - 1) * (lap.minions + 1) + 1;
    for (let i = 0; i < lap.minions; i++) receive(mat, drop.minion.mat * mul(first + i), cost.mat);
    const end = mul(first + lap.minions);
    receive(loot, drop.boss.loot * end, cost.loot);
    return end;
  }
  for (let no = 11; no <= 20; no++) {
    const [mat, loot] = q('MatsOf')('', no);
    receive(mat, 2, cost.mat);
    receive(loot, 1, cost.loot);
    for (let i = no % 2 ? 1 : 3; i <= (no % 2 ? 2 : 5); i++) {
      const bonus = lapWin(no, i);
      if (routes.includes(no)) miss[no] *= 1 - cost.rate * bonus;
    }
  }
  eq(Object.values(counts).map((n) => +n.toFixed(2)), [18.03, 11.3, 20.52, 13, 25.7, 11.3, 4.9]);
  assert.equal(+((1 - miss[15] * miss[20]) * 100).toFixed(3), 3.013);
  // 初勝利分を含めず25周の最低分だけでも300を超える。かけらで止まらない。
  assert(25 * (lap.minions * drop.minion.shard + drop.boss.shard) >= cost.shard);
  for (const no of routes) {
    const [mat, loot] = q('MatsOf')('', no), passes = [];
    for (let i = 1; i <= 80; i++) {
      lapWin(no, (i - 1) % 5 + 1);
      const ready = dist[mat][cost.mat] * dist[loot][cost.loot];
      [0.1, 0.5, 0.9].forEach((p, j) => { if (!passes[j] && ready >= p) passes[j] = i; });
    }
    eq(passes, no === 15 ? [52, 55, 59] : [59, 62, 65]);
    const s = base();
    s.farm.shard = 300;
    s.farm.mats[loot] = no === 15 ? 13 : 5;
    eq(q('PortEstimate')(s, no), { days: Math.ceil(passes[1] / 5), laps: passes[1] });
    console.log('第' + no + '話の伝説　25周後の追加周回数（10％・50％・90％）', passes.join('・'));
  }
}
console.log('第2章　渡し物7本・素材10話・伝説2本の入手、装備と成績4段階の効果を確認');
