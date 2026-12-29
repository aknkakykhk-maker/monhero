// B は第1話から自力で進む。固定隊の装備や想定Lvは持ち込まない。
// 合計経験値・落とし物・回数・強化費用には本体の精算を使う。端末への保存はない。
'use strict';
const assert = require('node:assert/strict');
const { Q, range, seedOf, key, field, common, empty, fight } = require('./beat-quest-port-run');
const { baseTeam, receive } = require('./beat-quest-port-teams');
const picks = [...baseTeam, 'Pixie', 'Golem', 'Ham', 'Pandora', 'Illumine'];
assert(picks.every(sp => Q.beatQuestStarterChoices().includes(sp)));
const routes = [
  { code: '80', rate: .8, ex: true, laps: 0 },
  { code: '80off', rate: .8, ex: false, laps: 0 },
  { code: '60', rate: .6, ex: true, laps: 0 },
  { code: '60x1', rate: .6, ex: true, laps: 1 },
  { code: '60x2', rate: .6, ex: true, laps: 2 },
  { code: '50x3', rate: .5, ex: true, laps: 3, practice: 3, forge: true },
];
const held = s => new Set(Object.values(s.armWield).flat().filter(Boolean));
const worn = s => new Set(Object.values(s.storyEquipRaw?.members || {}).flatMap(row => [row.armor, ...row.acc]).filter(Boolean));
function equipArms(s) {
  // 本人が使える物から、空き枠を埋め、同じ形は育ちの大きい物へ。ほかの子からは取らない。
  const slots = Q.beatQuestArmSlotsAt(Q.beatQuestArmReach(s.story));
  const used = held(s), byUid = new Map(s.arms.items.map(w => [w.uid, w]));
  const score = Q.beatQuestArmAtkUp;
  const candidates = s.arms.items.filter(w => !w.uniq && !used.has(w.uid)).sort((a, b) => score(b) - score(a));
  for (const w of candidates) {
    let best;
    for (const m of field(s).members) {
      if (!Q.beatQuestArmCanUse(m.sp, w)) continue;
      const k = key(m), row = s.armWield[k] || [], twin = Q.beatQuestArmTwinAt(s.armWield, s.arms, k, m.sp, -1, w.uid);
      const at = twin >= 0 ? twin : range(0, slots - 1).find(j => !row[j]);
      if (at === undefined || at >= slots) continue;
      const gain = row[at] ? score(w) - score(byUid.get(row[at])) : 2 - at * .1;
      if (gain > 0 && (!best || gain > best.gain)) best = { k, at, gain };
    }
    if (best) s.armWield = Q.beatQuestArmEquip(s.armWield, s.arms, best.k, best.at, w.uid);
  }
}
function equipArmor(s) {
  // 専用の防具1枠とアクセ3枠。重複と着用可否は装備画面と同じ処理で確認。
  const c = common(s), by = new Map(c.gear.items.map(it => [it.uid, it]));
  let layout = Q.beatQuestStoryEquipRead(s.storyEquipRaw, c);
  assert(layout.ok && layout.active);
  const used = worn(s);
  const score = Q.beatQuestItemScore;
  const spare = c.gear.items.filter(it => !used.has(it.uid)).sort((a, b) => score(b) - score(a));
  for (const it of spare) {
    const kind = Q.beatQuestStoryEquipKind(it);
    if (!kind) continue;
    let best;
    for (const m of field(s).members) {
      const k = key(m), row = layout.record.members[k];
      for (const pos of kind === 'armor' ? ['armor'] : [0, 1, 2]) {
        const uid = pos === 'armor' ? row?.armor : row?.acc[pos];
        const gain = uid ? score(it) - score(by.get(uid)) : 10000 - (pos === 'armor' ? 0 : pos);
        if (gain <= 0 || (best && best.gain >= gain)) continue;
        const patch = Q.beatQuestStoryEquipChange(layout, c, k, pos, it.uid);
        if (patch.ok) best = { gain, patch };
      }
    }
    if (best) layout = best.patch;
  }
  s.storyEquipRaw = layout.record;
}
function tidy(s) {
  // 上限に近づいたら、着けていない通常品を弱い順に分解。装備中・保護中・支給品は避ける。
  if (s.gear.items.length > Q.BEAT_QUEST_GEAR_MAX - 6) {
    const skip = worn(s);
    const ids = s.gear.items.filter(it => !it.lock && !skip.has(it.uid))
      .sort((a, b) => Q.beatQuestItemScore(a) - Q.beatQuestItemScore(b)).slice(0, 12).map(it => it.uid);
    const r = Q.beatQuestSalvage(s.gear, s.loadout, s.mats, ids);
    if (r) { s.gear = r.gear; s.mats = r.mats; }
  }
  if (s.arms.items.length > Q.BEAT_QUEST_WEAPON_BAG_MAX - 10 && Q.beatQuestFarmOpen(s.story, 'plus')) {
    const skip = held(s);
    const free = s.arms.items.filter(w => !w.lock && !w.uniq && !w.uid.startsWith('gift-') && !skip.has(w.uid));
    for (const w of free.sort((a, b) => Q.beatQuestArmAtkUp(a) - Q.beatQuestArmAtkUp(b)).slice(0, 20)) {
      const r = Q.beatQuestArmBreak(s.arms, s.armWield, w.uid);
      assert(r.ok);
      s.arms = r.arms;
      s.farm = { ...s.farm, shard: s.farm.shard + r.shards };
    }
  }
}
function forge(s, seed) {
  if (!Q.beatQuestFarmOpen(s.story, 'plus')) return;
  const equipped = held(s), random = Q.beatQuestRng(seed);
  for (;;) {
    const w = s.arms.items.filter(it => equipped.has(it.uid) && it.plus < Q.beatQuestArmPlusMax(it))
      .sort((a, b) => a.plus - b.plus)[0];
    if (!w) break;
    const next = Q.beatQuestArmEnhance(s.arms, Q.beatQuestShardView(s).mats, w.uid, random);
    if (!next) break;
    const patch = Q.beatQuestShardSplit(s, { arms: next.arms, mats: Q.beatQuestNormalizeMats(next.mats) });
    assert(patch);
    Object.assign(s, patch);
  }
}

// 物語は各戦1つ、修行は表示される組ごとに1つ。画面と同じ段・レア度・刻印で受け取る。
function take(s, run) {
  let r = run;
  while (r.drop?.length && !r.dropTaken) {
    const list = r.drop.flatMap(base => {
      const item = Q.BEAT_QUEST_GEAR_BY_ID[base];
      if (!item || !Q.beatQuestStoryEquipKind({ base, from: 'quest' })) return [];
      const offer = Q.beatQuestRunArmorOffer(r, base);
      const meta = offer ? Q.beatQuestArmorDropMeta(base, offer.armorTier, offer.rarity) : { base, rarity: item.rarity };
      assert(meta);
      return [meta];
    });
    const choice = list.sort((a, b) => Q.beatQuestItemScore(b) - Q.beatQuestItemScore(a))[0];
    if (!choice || s.gear.items.length >= Q.BEAT_QUEST_GEAR_MAX) {
      r = Q.beatQuestRunDropDone(r, 'skip');
      continue;
    }
    const next = 'g' + (++s.serial).toString(36);
    const uid = choice.armorTier ? Q.beatQuestArmorUidOf(next) : next;
    const insc = Q.beatQuestRollInsc(choice.rarity, Q.beatQuestRng(run.seed ^ s.serial));
    const it = { ...choice, uid, insc, ...(choice.rarity === 'L' ? { lock: true } : {}) };
    const gear = Q.beatQuestNormalizeGear({ items: [...s.gear.items, it] });
    assert.equal(gear.items.length, s.gear.items.length + 1);
    s.gear = gear;
    r = Q.beatQuestRunDropDone(r, choice.base);
  }
  return r;
}
function settle(s, b, opt) {
  const { run } = b;
  assert(run.story || run.train);
  const uidOf = () => 'a' + (++s.serial).toString(36);
  const patch = run.lap ? Q.beatQuestLapResolve(s, b, uidOf, opt.now)
    : Q.beatQuestFarmLoot(s, Q.beatQuestTurnResolveBase(s, b), uidOf);
  const { battle, last, ...saved } = patch;
  Object.assign(s, saved);
  battle.run = take(s, battle.run);
  if (run.story && !run.lap && b.over === 'win') {
    if (run.step === run.foes.length - 2) receive(s, run.story, 'before');
    if (run.ended) {
      receive(s, run.story, 'after');
      s.farm = Q.beatQuestTicketGift(s.farm, s.story.cleared);
    }
  }
  return battle;
}
function practiceAt(s) {
  // クリア済みの範囲で、自分のLv以下の最高の修行。新しい場所から選ぶ。
  const cleared = Math.max(...s.story.cleared), lv = Q.beatQuestLevelOf(s.party.members[0].exp).lv;
  const spots = [...Q.BEAT_QUEST_TRAIN_SPOTS[1], ...Q.BEAT_QUEST_TRAIN_SPOTS[2]];
  return spots.flatMap(spot => Q.beatQuestTrainLevels(s.story, spot)
    .filter(n => n <= lv && n <= cleared + 2)
    .map(n => ({ spot, lv: n, no: Q.beatQuestTrainChapter(spot) === 1 ? Math.min(10, cleared) : cleared })))
    .sort((a, b) => b.lv - a.lv || b.spot.after - a.spot.after)[0];
}
function journey(pick, plan, sample, finish = 20) {
  assert(picks.includes(pick));
  const s = empty([pick, ...Q.beatQuestStarterMatesOf(pick)]);
  s.starter = { v: 1, pick, joined: [] };
  const rows = [];
  for (const no of range(1, finish)) {
    const add = Q.beatQuestStarterJoinFor(s.starter, no);
    if (add.length) {
      s.party = Q.beatQuestStarterJoinLv(s.party, pick, add);
      s.starter.joined.push(...add);
    }
    s.story = Q.beatQuestStoryWith(s.story, 'started', no);
    const now = Date.UTC(2026, 11, no, 3); // 1話ずつ別の日。1日5回とチケットを超えない
    function play(mode, kind, retry = 0, train = {}) {
      equipArms(s);
      equipArmor(s);
      tidy(s);
      const seed = seedOf(sample, no, kind, retry);
      if (plan.forge) forge(s, seed ^ 0x46e5);
      const lv = Q.beatQuestLevelOf(s.party.members[0].exp).lv;
      const armor = worn(s).size, weapons = held(s);
      const picked = [...weapons].filter(uid => !uid.startsWith('gift-')).length;
      const plus = s.arms.items.reduce((total, w) => total + (weapons.has(w.uid) ? w.plus : 0), 0);
      const result = fight(s, { ...plan, mode, no, seed, now, vary: true, ...train }, settle);
      return { ...result, lv, armor, picked, plus };
    }
    // 初戦の結果を先に確定する。やり直しでは実際に入った分だけ持ち越す。勝てない話を飛ばさない。
    const first = play('story', 0);
    const row = { no, ...first, attempts: 1, laps: [], training: [] };
    rows.push(row);
    let cleared = first.win;
    while (!cleared && row.attempts < 15) cleared = play('story', 0, row.attempts++).win;
    if (!cleared) { row.blocked = true; break; }
    assert(s.story.cleared.includes(no));
    if (no === finish) break;
    for (let j = 0; j < plan.laps; j++) row.laps.push(play('lap', j + 1).win);
    for (let j = 0; j < (plan.practice || 0); j++) {
      const next = practiceAt(s);
      if (!next) break;
      const pay = Q.beatQuestTrainPay(s.trainDaily, s.farm, now);
      assert(pay);
      Object.assign(s, pay);
      row.training.push(play('train', j + 11, 0, next).win);
    }
    assert.equal(row.laps.length, plan.laps);
    if (!plan.practice) assert.equal(row.training.length, 0);
  }
  assert.equal(rows[0].lv, 1);
  assert.equal(rows[0].picked + rows[0].armor + rows[0].plus, 0, '持ち物の混入');
  if (!plan.ex) assert(rows.every(r => r.exCount === 0));
  if (!plan.forge) assert(rows.every(r => r.plus === 0), '強化の混入');
  assert(rows.at(-1).blocked || rows.length === finish);
  return rows;
}
module.exports = { picks, routes, journey };
