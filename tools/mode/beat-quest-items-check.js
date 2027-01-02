#!/usr/bin/env node
// 道具の表・中断・戦闘と戦利品。印を入れるのは検査用の仮想環境の中だけ。
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const read = (file) => fs.readFileSync(path.resolve(__dirname, '../../monster-hero', file), 'utf8');
const part = (name) => read('src/parts/39-beat-quest-' + name + '.jsx');
const items = part('items'), flag = 'const BEAT_QUEST_ITEMS_ON = true;';
assert.ok(items.includes(flag), '公開の印は入(12/31)');
const screen = read('src/parts/80-screen-rhythm-quest.jsx');
for (const name of ['BeatQuestItemsHost', 'BeatQuestItemsGot', 'data-beat-quest-items-open']) {
  assert.ok(screen.split('\n').some((line) => line.includes(name) && line.includes('&& BEAT_QUEST_ITEMS_ON ')), name + ' は印が入った時だけ');
}
const src = [read('data/assistant-masmon-techs.js'), ...['turn', 'arm', 'ex', 'talent', 'auto', 'song-chart', 'foe-set'].map(part),
  part('resume').split('// 「続きから / 最初から」を聞く窓')[0],
  part('item-paint'), part('items-ui').split('const BeatQuestItemsHost')[0]].join('\n');
const run = (enabled, test) => vm.runInNewContext([src, enabled ? items : items.replace(flag, 'const BEAT_QUEST_ITEMS_ON = false;'), `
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
  assert.equal(Object.keys(BEAT_QUEST_ITEM_BY_ID).length, 32);
  assert.deepEqual(['rest','charm','material'].map(k => BEAT_QUEST_ITEMS.filter(x => x.kind === k).length), [15,10,7]);
  for (const v of [null, undefined, [], 5, '壊れた値']) assert.deepEqual(beatQuestNormalizeItems(v), {});
  assert.deepEqual(beatQuestNormalizeItems({ future: 7.5, oily: 120, x: -2, y: NaN, z: '1', a: Infinity }), { future: 7, oily: 99 });
  // 型で効く相手が決まるお守りは、説明でそれが分かり、今の隊で効く仲間の名前が出る(r1226-902)。全員に効く物には出さない
  { const say = (id, sps) => beatQuestItemWhoSay(BEAT_QUEST_ITEM_BY_ID[id], sps.map((sp) => ({ sp, name: 'な' + sp })));
    assert.ok(BEAT_QUEST_ITEM_BY_ID.hero_badge.desc.includes('アタッカー'));
    assert.equal(say('hero_badge', ['Mocchi', 'Tiger', 'Suezo']), '効く仲間：なMocchi・なSuezo'); assert.equal(say('hero_badge', ['Tiger']), '今の隊には、効く仲間がいない'); assert.equal(say('dino', ['Tiger']), '');
    assert.deepEqual(BEAT_QUEST_ITEMS.filter((x) => x.effect.hero).map((x) => x.id), ['hero_badge']); }
  const b = start();
  assert.equal(beatQuestItemSpend({ battle: b, items: held }, b, 'banana', 0), null);
  for (const run of [{ ended: true }, { nextPhase: 1 }, { drop: ['a'] }, { story: 0, train: 1 }, { cond: {} }]) {
    const c = win(b); Object.assign(c.run, run);
    assert.equal(beatQuestItemCanUse(c, 'oily', 0), false);
  }
  const all = BEAT_QUEST_ITEMS.filter((x) => x.kind === 'rest').map((x) => x.id);
  const won = win(beatQuestItemBegin(b, 'hikari', false, all));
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
  // 隊の枠: 持っている数だけ入る・種類の違う物は入らない・壊れた記録は空・持ってきた物だけ使える
  // 最初の1そろいは、そのまま枠に入る
  assert.deepEqual(copy(beatQuestItemSetOf({ items: BEAT_QUEST_ITEM_FIRST.items, itemSet: BEAT_QUEST_ITEM_FIRST.set })), { charm: 'dino', bag: ['oily', 'gummy', 'nikumodoki'] });
  const own = { items: { oily: 1, hikari: 1, banana: 2, future: 3 } };
  assert.deepEqual(beatQuestItemSetOf(own), { charm: '', bag: ['', '', ''] });
  for (const x of [null, 5, [], { charm: 3, bag: 'x' }, { charm: 'oily', bag: ['hikari', 'none', null] }]) assert.deepEqual(beatQuestItemSetOf({ ...own, itemSet: x }), { charm: '', bag: ['', '', ''] });
  let held3 = { ...own, ...beatQuestItemSetNext(own, 'charm', 'hikari') };
  for (const [i, id] of [[0, 'oily'], [1, 'banana'], [2, 'banana']]) held3 = { ...held3, ...beatQuestItemSetNext(held3, i, id) };
  assert.deepEqual(beatQuestItemSetOf(copy(held3)), { charm: 'hikari', bag: ['oily', 'banana', 'banana'] });
  assert.equal(beatQuestItemSetNext(held3, 1, 'oily'), null);
  assert.equal(beatQuestItemSetNext(held3, 0, 'hikari'), null);
  assert.deepEqual(beatQuestItemSetNext(held3, 0, '').itemSet.bag, ['', 'banana', 'banana']);
  const trip = win(beatQuestItemDepart(held3, start()));
  assert.equal(trip.run.itemCharm, 'hikari');
  assert.equal(beatQuestItemCanUse(trip, 'gummy', 0), false);
  const drank = beatQuestItemSpend({ ...held3, battle: trip, resumeRec: { at: 'run', no: 6, seed: 25, step: 0 } }, trip, 'oily', 0);
  assert.deepEqual(drank.battle.run.itemBag, ['banana', 'banana']);
  assert.equal(beatQuestItemRestore({ ...held3, items: drank.items, itemRun: copy(drank.itemRun) }, win(start())).run.itemBag.length, 2);
  // 次の戦いに効く道具は1体に1個まで。戦利品の道具は別
  const ate = beatQuestItemSpend(st, st.battle, 'nikumodoki', 0);
  for (const [id, i, can] of [['torokachin_ex', 0, false], ['torokachin_ex', 1, false], ['niku_big', 0, false], ['prune', 0, true]]) assert.equal(beatQuestItemCanUse(ate.battle, id, i), can, id);
  const alive = copy(ate.battle); alive.members[1].hp = 20; assert.equal(beatQuestItemCanUse(alive, 'torokachin_ex', 1), true);
  // 敵は、隊の枠の分だけ強い
  const strong = start(), was = copy(strong.foe); strong.foe.lv = 5; beatQuestItemBegin(strong, '', false, []);
  assert.equal(strong.foe.hpMax, Math.round(was.hpMax * BEAT_QUEST_ITEM_FOE_UP.at(-1)[1])); assert.equal(strong.foe.hp, strong.foe.hpMax);
  // 道具が始まる前に出発した冒険は、敵も前の強さのまま。読み直しても同じ
  const oldTrip = start(); oldTrip.foe.lv = 5; const oldFoe = copy(oldTrip.foe); beatQuestItemBegin(oldTrip, ''); assert.deepEqual(copy(oldTrip.foe), oldFoe); assert.equal(oldTrip.run.itemBag, undefined);
  const oldWon = beatQuestItemReward({ items: held }, { battle: win(oldTrip) }); assert.equal(beatQuestItemRestore(copy({ items: held, itemRun: oldWon.itemRun }), win(start())).run.itemBag, undefined);
  // 続きの記録だけが書けない端末の、道具なしで受け取る形
  assert.deepEqual(oldWon.itemSkip.run.itemGot, []); assert.equal(oldWon.itemSkip.over, 'win'); assert.equal(oldWon.itemSkip.members[0].hp, 40);
  let s = beatQuestItemSpend(spent, spent.battle,'oily',0);
  assert.equal(s.battle.members[0].hp, 70);
  for (const id of ['prune', 'torokachin_ex']) s = beatQuestItemSpend(s, s.battle, id, 0);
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
  const next = start(); next.run = { ...back.run, step: 1 };
  const enemy = copy(next.foe);
  beatQuestItemBegin(next, next.run.itemCharm);
  assert.deepEqual(next.foe, enemy);
  assert.deepEqual(next.members.map(m => m.guts), [66,66]);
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
  const charm = id => beatQuestItemBegin(start(), id, false, ['oily', 'gummy']);
  assert.equal(beatQuestItemsTaken(charm('danro').members[0], 100), 85);
  assert.equal(beatQuestItemsTaken(charm('ice').members[0], 100), 100);
  assert.equal(beatQuestItemsTaken(charm('dino').members[0], 100), 96);
  assert.equal(beatQuestItemsHealMul(charm('jug_twin').members[0]), 1.1);
  // ヒール(悪役)のバッチは、与えるダメージも受けるダメージも増える。素材は戦利品に出さない
  assert.equal(beatQuestItemsAttack(charm('heal_badge').members[0], null, 100), 108);
  assert.equal(beatQuestItemsTaken(charm('heal_badge').members[0], 100), 108);
  assert.equal(beatQuestItemsHealMul(charm('heal_badge').members[0]), 1);
  for (const id of Object.keys(BEAT_QUEST_ITEM_BY_ID)) assert.ok(BEAT_QUEST_ITEM_PAINT[id], id);
  const healed = beatQuestItemReward({items: held}, {battle: win(charm('jug_twin'))});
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
console.log('OK 32種・所持上限・対象・中断と再開・二重受取・次の1戦・お守り・オート');
