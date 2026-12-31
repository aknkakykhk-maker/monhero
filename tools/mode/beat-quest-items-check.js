#!/usr/bin/env node
// 道具の表・中断・戦闘と戦利品。印を入れるのは検査用の仮想環境の中だけ。
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const read = (file) => fs.readFileSync(path.resolve(__dirname, '../../monster-hero', file), 'utf8');
const part = (name) => read('src/parts/39-beat-quest-' + name + '.jsx');
const items = part('items'), flag = 'const BEAT_QUEST_ITEMS_ON = false;';
assert.ok(items.includes(flag), '公開の印は切');
const screen = read('src/parts/80-screen-rhythm-quest.jsx');
const advance = screen.slice(screen.indexOf('const beatQuestRunAdvance ='), screen.indexOf('const beatQuestTakeDrop ='));
for (const name of ['BeatQuestItemsHost', 'BeatQuestItemsGot', 'data-beat-quest-items-open']) {
  assert.ok(screen.split('\n').some((line) => line.includes(name) && line.includes('&& BEAT_QUEST_ITEMS_ON ')), name + ' は印が入った時だけ');
}
const src = [read('data/assistant-masmon-techs.js'), ...['turn', 'arm', 'ex', 'talent', 'auto', 'song-chart', 'foe-set'].map(part),
  part('resume').split('// 「続きから / 最初から」を聞く窓')[0],
  part('items-ui').split('const BeatQuestItemsHost')[0]].join('\n');
const run = (enabled, test) => vm.runInNewContext([src, enabled ? items.replace(flag, 'const BEAT_QUEST_ITEMS_ON = true;') : items, `
  const party = { members: [{ sp: 'Mocchi' }, { sp: 'Tiger' }] };
  const boss = { id: 'b', name: '検査', sp: 'Pixie', kind: 'boss', lv: 1, speed: 1, songId: 'a' };
  const start = () => {
    const b = beatQuestTurnStart({ party, boss });
    b.run = { story: 6, firstClear: true, seed: 25, step: 0, foes: [boss, boss, boss], exp: 10 };
    b.foe.el = 'water'; b.foe.hp = b.foe.hpMax = 999999;
    for (const m of b.members) Object.assign(m, { hp: 40, hpMax: 100, guts: 60 });
    return b;
  };
  const win = (b) => ({ ...b, over: 'win', run: { ...b.run, settled: b.run.step, drop: [] } });
  const copy = (x) => JSON.parse(JSON.stringify(x));
  const tech = beatQuestTechsOf('Mocchi').find((t) => !beatQuestSupportOf(t));
  const play = (b, who) => {
    b.queue = [{ who, i: 0 }, { who: 'ally', i: 1 }];
    return beatQuestTurnApply(b, {rate: .73, critForce: 0}, tech.id);
  };
  const held = Object.fromEntries(BEAT_QUEST_ITEMS.map((x) => [x.id, 3]));
`, test].join('\n'), { assert, console, BEAT_QUEST_WEAPON_FORMS: [], beatQuestMemberKey: (m) => m.sp,
  monsterTypeOf: (sp) => ({ main: sp === 'Tiger' ? 'shadow' : 'attacker' }) });

run(false, `
  let opened = false;
  BEAT_QUEST_ITEMS_SHEET.open = () => { opened = true; };
  for (const mode of ['bag','charm','rest']) beatQuestItemsAsk(mode);
  assert.equal(opened, false);
  const battle = win(start()), patch = { battle }, s = { battle, items: held };
  assert.equal(beatQuestItemSpend(s, battle, 'oily', 0), null);
  assert.equal(beatQuestItemReward(s, patch), patch);
  const b = start(), before = copy(b);
  beatQuestItemBegin(b, 'hikari');
  beatQuestItemsFightBegin(b, [{ atk: .5, take: .5, dodge: 1, hit: .5, guts: 40 }]);
  assert.deepEqual(b, before);
  for (const who of ['ally','foe']) {
    const dirty = start(); dirty.members[0].itemFight = { atk: .5, take: .5, dodge: 1, hit: .5 };
    const a = play(dirty, who), c = play(start(), who);
    assert.deepEqual(a.log, c.log);
    assert.equal(a.dealt, c.dealt);
    assert.deepEqual(a.members.map(m => m.hp), c.members.map(m => m.hp));
  }
`);
console.log('OK 切の間は窓・消費・戦利品なし、敵味方の戦闘結果が一致');

run(true, `
  assert.equal(BEAT_QUEST_ITEMS_KEY, 'mh_beat_quest_items_v1');
  assert.equal(Object.keys(BEAT_QUEST_ITEM_BY_ID).length, 31);
  assert.deepEqual(['rest','charm','material'].map(k => BEAT_QUEST_ITEMS.filter(x => x.kind === k).length), [15,9,7]);
  for (const v of [null, undefined, [], 5, '壊れた値']) assert.deepEqual(beatQuestNormalizeItems(v), {});
  assert.deepEqual(beatQuestNormalizeItems({ future: 7.5, oily: 120, x: -2, y: NaN, z: '1', a: Infinity }), { future: 7, oily: 99 });
  const b = start();
  assert.equal(beatQuestItemSpend({ battle: b, items: held }, b, 'banana', 0), null);
  for (const run of [{ ended: true }, { nextPhase: 1 }, { drop: ['a'] }, { story: 0, train: 1 }, { cond: {} }]) {
    const c = win(b); Object.assign(c.run, run);
    assert.equal(beatQuestItemCanUse(c, 'oily', 0), false);
  }
  const won = win(beatQuestItemBegin(b, 'hikari'));
  won.members[1].hp = 0;
  const st = beatQuestItemReward({ items: { ...held, future: 5 } }, { battle: won });
  assert.equal(st.battle.run.itemGot.length, 1);
  assert.equal(beatQuestItemReward(st, { battle: won }).items, undefined);
  assert.equal(beatQuestItemReward(st, st), st);
  assert.equal(beatQuestItemCanUse(st.battle,'peach_s',0), false);
  assert.equal(beatQuestItemCanUse(st.battle,'oily',1), false);
  assert.equal(beatQuestItemCanUse(st.battle,'gummy',0), true);
  assert.equal(beatQuestItemCanUse(st.battle,'dino',0), false);
  assert.equal(beatQuestItemCanUse(st.battle,'gold',0), false);
  assert.equal(beatQuestItemSpend(st, st.battle,'peach_s',1).battle.members[1].hp, 25);
  const usedUp = beatQuestItemSpend({ ...st, items: { oily: 1, future: 5 } }, st.battle, 'oily', 0);
  assert.deepEqual(usedUp.items, { future: 5 });
  assert.equal(beatQuestItemSpend(usedUp, usedUp.battle, 'oily', 0), null);
  assert.deepEqual(beatQuestNormalizeItems(copy(usedUp.items)), usedUp.items);
  const spent = beatQuestItemSpend(st, st.battle,'peach_g',1);
  assert.equal(spent.battle.members[1].hp, 50);
  assert.equal(beatQuestItemSpend(spent, st.battle,'peach_g',1), null);
  assert.equal(beatQuestItemSpend({ ...spent, battle: st.battle }, st.battle,'peach_g',1), null);
  const old = { ...st, itemRun: null, resumeRec: { at: 'run', no: 6, seed: 25, step: 0 } };
  assert.equal(beatQuestItemSpend(old, old.battle, 'oily', 0).battle.members[0].hp, 70);
  let s = beatQuestItemSpend(spent, spent.battle,'oily',0);
  assert.equal(s.battle.members[0].hp, 70);
  for (const id of ['banana', 'prune', 'torokachin_ex']) s = beatQuestItemSpend(s, s.battle, id, 0);
  assert.equal(s.items.future, 5);
  assert.equal(s.items.oily, st.items.oily - 1);
  const reopened = copy({ items: s.items, itemRun: s.itemRun });
  const back = beatQuestItemRestore(reopened, win(start()));
  assert.deepEqual(back.members.map(m => m.hp), [70,50]);
  assert.equal(back.run.itemCharm, 'hikari');
  assert.equal(beatQuestItemCanUse(back, 'banana', 0), false);
  const other = win(start()); other.run.seed = 99;
  assert.equal(beatQuestItemRestore(reopened, other), other);
  assert.equal(other.members[0].hp, 40);
  assert.equal(other.run.itemNext, undefined);
  const realNext = beatQuestRunNext(back, party);
  assert.equal(realNext.run.step, 1);
  assert.equal(realNext.run.itemNext.length, 0);
  assert.equal(beatQuestItemsAttack(realNext.members[0], tech, 100), 120);
  // 別の窓が同じ続きを開いていた。保存は読み直したが、画面には使用前の戦いが残っている。
  const stale = { ...reopened, battle: st.battle, party };
  const BEAT_QUEST_STORE = { get: () => stale, update: fn => fn(stale) };
  const beatQuestCut = (_, go) => go(), beatQuestCutNextFoe = () => boss;
  const beatQuestFieldParty = p => p, beatQuestEquipOf = () => null;
  ${advance}
  const fromOther = beatQuestRunAdvance().battle;
  assert.deepEqual(fromOther.members.map(m => [m.hp, m.guts]), realNext.members.map(m => [m.hp, m.guts]));
  assert.equal(beatQuestItemsAttack(fromOther.members[0], tech, 100), 120);
  assert.equal(beatQuestItemReward(stale, { battle: win(fromOther) }).battle.run.itemGot.length, 2);
  assert.deepEqual(stale.items, s.items);
  const next = start(); next.run = { ...back.run, step: 1 };
  const enemy = copy(next.foe);
  beatQuestItemBegin(next, next.run.itemCharm);
  assert.deepEqual(next.foe, enemy);
  assert.deepEqual(next.members.map(m => m.guts), [78,78]);
  assert.deepEqual(next.members.map(m => beatQuestItemsAttack(m, tech, 100)), [120,100]);
  assert.deepEqual(next.members.map(m => beatQuestItemsTaken(m, 100)), [120,100]);
  const after = beatQuestItemReward(reopened, { battle: win(next) });
  assert.equal(after.battle.run.itemGot.length, 2);
  assert.equal(beatQuestItemRestore(copy(after), win(next)).run.itemAll.length, 3);
  assert.equal(beatQuestItemReward(after, { battle: won }).items, undefined);
  const full = Object.fromEntries(Object.keys(held).map(id => [id, 99]));
  assert.deepEqual(beatQuestItemReward({items: full}, { battle: won }).items, full);
  const last = start(); last.run = { ...after.battle.run, step: 2 };
  beatQuestItemBegin(last, last.run.itemCharm);
  assert.equal(last.members[0].guts, 66);
  assert.equal(beatQuestItemsAttack(last.members[0], tech, 100), 100);
  assert.equal(beatQuestItemReward(after, { battle: win(last) }).battle.run.itemGot.length, 1);
  const charm = id => beatQuestItemBegin(start(), id);
  assert.equal(beatQuestItemsTaken(charm('danro').members[0], 100), 85);
  assert.equal(beatQuestItemsTaken(charm('ice').members[0], 100), 100);
  assert.equal(beatQuestItemsTaken(charm('dino').members[0], 100), 96);
  assert.equal(beatQuestItemsHealMul(charm('heal_badge').members[0]), 1.1);
  const healed = beatQuestItemReward({items: held}, {battle: win(charm('heal_badge'))});
  const fromSave = beatQuestItemRestore(copy(healed), win(start()));
  assert.equal(beatQuestItemSpend({...healed, battle: fromSave}, fromSave, 'oily', 0).battle.members[0].hp, 73);
  assert.equal(beatQuestItemSpend({...healed, battle: fromSave}, fromSave, 'gummy', 0).battle.members[1].hp, 51);
  assert.equal(beatQuestItemsAttack(charm('kaze_taiko').members[0], {own:true,guts:40}, 100), 106);
  assert.equal(beatQuestItemReward({items: held}, {battle: win(charm('artemis'))}).battle.members[0].hp, 45);
  assert.equal(play(charm('hero_badge'),'ally').dealt, Math.round(play(start(),'ally').dealt * 1.05));
  const auto = charm('kaze_fue'); auto.run.lap = true; auto.queue = [{who:'ally',i:0},{who:'ally',i:1}];
  assert.ok(beatQuestAutoTurn(auto, tech.id).log.length);
  assert.equal(beatQuestItemsFightFx(auto.members[0]).dodge, .04);
  // 周回の手下3戦とボス。自動で倒せる残りライフから、合間に何も使わず続ける。
  let lap = charm('dino'), bag = { items: held };
  Object.assign(lap.run, { lap: true, firstClear: false, foes: [boss, boss, boss, boss] });
  for (let i = 0; i < 4; i++) {
    assert.equal(lap.run.step, i);
    assert.equal(beatQuestItemsTaken(lap.members[0], 100), 96);
    lap.foe.hp = 1;
    lap.queue = [{ who: 'ally', i: 0 }, { who: 'ally', i: 1 }];
    const result = beatQuestRunSettle(beatQuestAutoTurn(lap, tech.id));
    assert.equal(result.over, 'win');
    result.run.lapDone = result.run.step; // 経験値・装備の受け取りを済ませた所から道具の抽選へ
    bag = beatQuestItemReward(bag, {battle: result});
    assert.equal(bag.battle.run.itemAll.length, i + 1);
    assert.equal(bag.itemRun, undefined);
    if (i < 3) lap = beatQuestLapNext(bag.battle, party);
  }
  assert.equal(bag.battle.run.ended, true);
  assert.equal(beatQuestItemCanUse(bag.battle, 'banana', 0), false);
`);
console.log('OK 31種・所持上限・対象・中断と再開・二重受取・次の1戦・お守り・オート');
