// node tools/mode/beat-quest-commit-check.js データ選び
// 既存の保存検査と同じ仮の端末と、本物の隊・袋・装備・受け取り・まとめ書きを使う。
const assert = require('node:assert/strict');
const vm = require('node:vm');
module.exports = async ({ boot, base, part, cut }) => {
  const prefix = part('39-beat-quest').match(/const BEAT_QUEST_PARTY_KEY = '(mh_beat_quest_(?:open_)?)party_v2'/)[1], pick = prefix + 'slot_v1';
  const individual = 'party_v2 starter_v2 story_v2 tavern_v2 tutorial_v2 guide_v1 train_intro_v1 resume_v1 replays_v1 wield_v2 wield_sub_v2 wield_v3 story_equip_v1 bag_loadout_v2 tx_v2 tavern_tx_v2 played_v1'.split(' ');
  const common = 'weapons_v2 weapons_v3 bag_v2 bag_armor_v2 bag_book_v2 combo_v1 farm_v1 weekly_v2 train_daily_v1 best_v2 tech_rate_v1 ui_v2'.split(' ');
  const fixed = ['rank_v1', 'volume_v1', 'play_v1', 'wield_see_v1'].map((s) => 'mh_beat_quest_' + s);
  const allowed = new Set([pick, ...fixed, prefix + 'slot2_perks_v1', prefix + 'slot3_perks_v1', ...common.map((s) => prefix + s), ...individual.flatMap((s) => ['', 'slot2_', 'slot3_'].map((n) => prefix + n + s))]);
  const locked = require('../../boot/saved-value-lock.json').storageKeys;
  for (const key of allowed) assert(locked.includes(key), key);
  const open = async (disk, off = false, fail = () => false, expected = 'ready') => {
    const writes = [];
    const storage = new Proxy(disk, {
      set(d, k, v) { writes.push(k); if (fail(k)) throw Error('保存先がいっぱいです'); d[k] = v; return true; },
      deleteProperty(d, k) { writes.push(k); delete d[k]; return true; },
    });
    const z = boot(storage, undefined, undefined, null, (ctx) => {
      Object.assign(ctx.window, { location: { reload() {} }, history: { replaceState() {} } });
      ctx.Event = Event;
      const slots = part('39-beat-quest-slots'), tutorialKey = part('39-beat-quest-guide').match(/^const BEAT_QUEST_TUTORIAL_KEY = '[^']+';/m)[0];
      vm.runInContext(`if (typeof BEAT_QUEST_TUTORIAL_KEY === 'undefined') { globalThis.BEAT_QUEST_TUTORIAL_KEY = ${tutorialKey.match(/'[^']+'/)[0]}; }`, ctx);
      const slotScript = off ? slots.replace('BEAT_QUEST_SLOTS_ON = true', 'BEAT_QUEST_SLOTS_ON = false') : slots;
      vm.runInContext(slotScript.replace('BEAT_QUEST_PARTY_KEY.slice', `'${prefix}party_v2'.slice`), ctx);
    });

    vm.runInContext(part('39-beat-quest-slots-worn'), z.ctx);
    vm.runInContext([
      cut(part('25-storage'), 'const storeGet =', 'const readStored ='),
      cut(part('25-storage'), 'const storeSet =', '  // メモリの控えにも書かない。') + ' throw Error("名簿外"); };',
      cut(part('80-screen-rhythm-quest'), 'const beatQuestStarterSave =', '// 物語の仲間が入る'),
      'this.slot = { beatQuestSlotChoose, beatQuestSlotKey, beatQuestSlotRows, beatQuestSlotReplayMark, beatQuestSlotReplayRead, beatQuestStarterSave, beatQuestSlotWrite, BEAT_QUEST_SLOT };',
    ].join('\n'), z.ctx);
    writes.length = 0;
    await z.BEAT_QUEST_STORE.load();
    assert.equal(z.S().entryRead, expected);
    return { ...z, ...z.ctx.slot, check() {
      const other = writes.filter((k) => !allowed.has(k) && ![...allowed].some((key) => k === 'mh_corrupt_' + key + '_v1'));
      assert.deepEqual(other, [], 'ビートクエスト以外に書かない');
    } };
  };
  const data = base(30, 50, { [prefix + 'story_v2']: { v: 1, started: [1], cleared: [1] } });
  const original = { ...data };
  // 公開版の名前は固定。追加分以外は、開き直しても元の文字列のまま。
  assert.equal(prefix, 'mh_beat_quest_open_');
  const live = new Set([...common, ...individual.filter((s) => !['played_v1', 'replays_v1'].includes(s))].map((s) => prefix + s));
  assert.equal(live.size, 27);
  assert.deepEqual(locked.filter((s) => s.startsWith(prefix)).sort(), [...allowed].filter((s) => s.startsWith(prefix)).sort());
  for (const no of [0, 3, 10]) {
    const ids = Array.from({ length: no }, (_, i) => i + 1);
    const d = base(30, 50, {
      [prefix + 'story_v2']: { v: 1, started: no ? ids : [1], cleared: ids },
      [prefix + 'wield_v3']: { Mocchi: ['a1', null, null, null] },
      [prefix + 'resume_v1']: no ? null : { v: 1, at: 'pick' },
      mh_beat_quest_volume_v1: { v: 1, own: true, se: 32 }, mh_beat_quest_play_v1: { v: 1, fx: 'short' },
    });
    if (!no) delete d[prefix + 'starter_v2'];
    const prior = { ...d };
    for (let i = 0; i < 3; i++) {
      const z = await open(d);
      assert.equal(z.BEAT_QUEST_SLOT, 1);
      assert.equal(z.S().story.cleared.length, no);
      assert.deepEqual(d, prior);
      z.check();
    }
  }
  const both = { ...original };
  const other = (n) => Object.fromEntries([...individual, 'perks_v1'].map((s) => {
    const key = prefix + (n === 1 ? '' : 'slot' + n + '_') + s;
    return [key, both[key]];
  }));
  for (const n of [2, 3]) {
    const keep = n === 2 ? 3 : 2, one = other(1), rest = other(keep);
    const z = await open(both);
    assert(await z.beatQuestSlotChoose(n)); z.check();
    const playing = await open(both);
    assert(await playing.beatQuestStarterSave(n === 2 ? 'Tiger' : 'Suezo'));
    assert(await playing.beatQuestSlotReplayMark('bq_ch1_ep1'));
    assert.deepEqual(other(1), one);
    assert.deepEqual(other(keep), rest);
    playing.check();
  }
  const sharedKeys = [...common.map((s) => prefix + s), ...fixed];
  const originalShared = sharedKeys.map((k) => both[k]);
  for (const n of [2, 3]) {
    const keep = n === 2 ? 3 : 2, one = other(1), rest = other(keep);
    const z = await open(both);
    const rows = await z.beatQuestSlotRows();
    assert(rows[n - 1].used);
    assert(await z.beatQuestSlotChoose(n, true, rows[n - 1].snapshot));
    const check = await open(both);
    assert(!(await check.beatQuestSlotRows())[n - 1].used);
    assert.deepEqual(other(1), one);
    assert.deepEqual(other(keep), rest);
    assert.deepEqual(sharedKeys.map((k) => both[k]), originalShared);
    z.check(); check.check();
  }
  const concurrent = { ...original };
  const z = await open(concurrent);
  const [firstRow] = await z.beatQuestSlotRows();
  concurrent[prefix + 'party_v2'] += ' ';
  const editedElsewhere = { ...concurrent };
  assert.equal(await z.beatQuestSlotChoose(1, true, firstRow.snapshot), false);
  assert.deepEqual(concurrent, editedElsewhere);
  z.check();
  for (const raw of [null, '', '壊れた値', '0', '4', '2.5', '"2"']) {
    const d = raw === null ? {} : { ...original, [pick]: raw };
    const z = await open(d);
    assert.equal(z.BEAT_QUEST_SLOT, 1);
    z.check();
    for (const k of Object.keys(original)) if (raw !== null) assert.equal(d[k], original[k]);
  }
  const partial = await open({ ...original, [pick]: '2', [prefix + 'slot2_party_v2']: '{', [prefix + 'slot2_tx_v2']: '{' });
  assert(await partial.beatQuestSlotChoose(3));
  assert.equal(partial.disk[prefix + 'slot2_party_v2'], '{');
  partial.check();
  for (const pending of [{}, { slot: 4 }]) {
    const raw = JSON.stringify({ v: 1, current: { seal: '', items: [] }, pending });
    const bad = await open({ ...original, [prefix + 'bag_armor_v2']: raw });
    assert(await bad.beatQuestSlotChoose(2));
    assert.equal(bad.disk[prefix + 'bag_armor_v2'], raw);
    bad.check();
  }
  for (const key of ['bag_armor_v2', 'slot2_tavern_tx_v2']) {
    const bad = await open({ ...original, [pick]: '2', [prefix + key]: '{' }, false, undefined, key === 'bag_armor_v2' ? 'ready' : 'failed');
    assert(await bad.beatQuestSlotChoose(1));
    assert.equal(bad.disk[prefix + key], '{');
    bad.check();
  }
  const broken = { ...original, [prefix + 'party_v2']: '{' };
  (await open(broken)).check();
  assert.equal(broken[prefix + 'party_v2'], '{');
  // 最後の1つも消せる。全部を消す前のどの位置で書けなくなっても、元の値を保つ。
  const only = { ...original, mh_beat_quest_preview_proto: '1', [prefix + 'farm_v1']: '{"v":1,"exp":80,"perks":{"Tiger":{}}}' };
  for (const key of [pick, ...individual.map((s) => prefix + s), prefix + 'farm_v1']) {
    const d = { ...only }, z = await open(d, false, (k) => k === key);
    assert.equal(await z.beatQuestSlotChoose(1, true), false, key);
    assert.deepEqual(d, only);
    z.check();
  }
  const single = await open(only);
  assert(await single.beatQuestSlotChoose(1, true));
  single.check();
  const empty = await open(only);
  assert.equal(empty.S().starter, null);
  assert.equal(empty.S().farm.exp, 80);
  assert.deepEqual(JSON.parse(only[prefix + 'farm_v1']), { v: 1, exp: 80 });
  assert(empty.beatQuestSlotReplayRead().reset);
  empty.check();
  const edited = await open({ ...original });
  assert(await edited.BEAT_QUEST_STORE.update((s) => ({ party: s.party })));
  assert.equal(edited.disk[prefix + 'played_v1'], undefined);
  edited.check();
  const one = await open(data), old = await open(data);
  assert(await one.beatQuestSlotChoose(2));
  assert.equal(await old.beatQuestTicketCheck({ cleared: [3] }), false);
  old.check(); one.check();
  let shared = null;
  for (let i = 0; i < 10; i++) {
    const z = await open(data);
    assert.equal(z.S().starter, null);
    assert.equal(z.beatQuestSlotReplayRead().seen.length, 0);
    assert(await z.beatQuestStarterSave('Tiger'));
    assert(JSON.parse(data[prefix + 'slot2_played_v1']) > 0);
    await z.beatQuestSlotReplayMark('bq_ch1_ep1');
    assert.equal(z.beatQuestSlotReplayRead().seen[0], 'bq_ch1_ep1');
    assert.equal(await z.beatQuestArmGiftTake(1, 'before'), i === 0);
    assert.equal(await z.beatQuestTicketCheck({ cleared: [3] }), i === 0);
    assert(await z.beatQuestSlotChoose(1));
    z.check();
    const first = await open(data);
    assert.equal(first.S().starter.pick, 'Mocchi');
    assert.equal(first.beatQuestSlotReplayRead().seen.length, 0);
    assert.equal(first.S().arms.items.length, 4);
    assert.equal(first.S().farm.ticket, 3);
    assert.equal(first.S().farm.exp, 99999);
    if (!shared) shared = [...fixed, ...common.map((s) => prefix + s)].map((key) => data[key]);
    assert.deepEqual([...fixed, ...common.map((s) => prefix + s)].map((key) => data[key]), shared);
    for (const s of individual) assert.equal(data[prefix + s], original[prefix + s]);
    assert.equal((await first.beatQuestSlotRows())[1].starter.pick, 'Tiger');
    assert(await first.beatQuestSlotChoose(2, true));
    first.check();
    const again = await open(data);
    assert(!(await again.beatQuestSlotRows())[1].used);
    assert(await again.beatQuestSlotChoose(2));
    again.check();
  }
  const spend = { ...data, [prefix + 'slot2_party_v2']: original[prefix + 'party_v2'], [prefix + 'slot2_starter_v2']: original[prefix + 'starter_v2'] };
  const second = await open(spend);
  const m = second.S().party.members[0], step = +Object.keys(second.BEAT_QUEST_PERK_STEPS)[0];
  const ability = second.BEAT_QUEST_PERK_STEPS[step].find((id) => second.beatQuestPerkOf(m.sp, id));
  assert(await second.beatQuestPerkGo(second.beatQuestMemberKey(m), step, ability));
  assert.equal(JSON.parse(spend[prefix + 'slot2_perks_v1'])[second.beatQuestMemberKey(m)][step], ability);
  assert(!JSON.parse(spend[prefix + 'farm_v1']).perks);
  const member = second.S().party.members[1], exp = member.exp + second.S().farm.exp;
  assert(await second.beatQuestSharedGo(second.beatQuestMemberKey(member), 20));
  assert.equal(second.S().party.members[1].exp + second.S().farm.exp, exp);
  assert.equal(spend[prefix + 'party_v2'], original[prefix + 'party_v2']);
  second.check();
  const savedNumber = data[pick];
  const full = await open(data, false, (k) => k === pick);
  assert.equal(await full.beatQuestSlotChoose(3), false);
  assert.equal(data[pick], savedNumber);
  full.check();
  const oldTab = await open(data), eraser = await open(data);
  assert(await eraser.beatQuestSlotChoose(2, true));
  assert.equal(await oldTab.beatQuestStarterSave('Tiger'), false);
  oldTab.check(); eraser.check();
  const damaged = await open({ ...data, [prefix + 'slot2_perks_v1']: '{' });
  assert.equal(damaged.S().farm.slotPerks, null);
  damaged.check();
  const three = await open({ ...data, [pick]: '3' });
  assert(await three.beatQuestStarterSave('Suezo'));
  const before = { ...three.disk };
  const back = await open({ ...before }, true);
  assert.equal(back.BEAT_QUEST_SLOT, 1);
  assert.equal(back.S().starter.pick, 'Mocchi');
  assert.deepEqual({ ...back.disk }, before);
  const pending = { ...before, [pick]: '2', [prefix + 'slot3_tx_v2']: JSON.stringify({ v: 1, set: { [prefix + 'story_v2']: { started: [1], cleared: [1] } } }) };
  const held = await open({ ...pending, [prefix + 'slot3_tx_v2']: JSON.stringify({ v: 1, set: { [prefix + 'farm_v1']: { v: 1, exp: 1234 } } }) }, true);
  const was = held.disk[prefix + 'farm_v1'];
  assert.equal(await held.beatQuestTicketCheck({ cleared: [6] }), false);
  assert.equal(held.disk[prefix + 'farm_v1'], was);
  held.check();
  const interrupted = await open({ ...held.disk });
  assert.equal(await interrupted.beatQuestSlotChoose(1, true), false);
  assert.equal(interrupted.disk[prefix + 'farm_v1'], was);
  interrupted.check();
  const recovery = await open(pending);
  assert.equal(await recovery.beatQuestSlotChoose(3, true), false);
  assert(await recovery.beatQuestSlotChoose(3));
  recovery.check();
  const replay = await open(pending);
  assert.equal(replay.S().story.cleared[0], 1);
  assert.equal(replay.disk[prefix + 'slot3_tx_v2'], 'null');
  three.check(); back.check(); replay.check();
  console.log('OK データ選び・保存先の固定・10回の作り直し・二重受け取り防止・別の窓・容量不足・中断と復旧・印を切った時');
};
