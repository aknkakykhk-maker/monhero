// B は第1話から自力で進む。固定隊の装備や想定Lvは持ち込まない。
// 合計経験値・落とし物・回数・強化費用には本体の精算を使う。端末への保存はない。
'use strict';
const assert = require('node:assert/strict');
const { Q, range, seedOf, key, field, common, empty, begin, fight } = require('./beat-quest-port-run');
const { baseTeam, receive } = require('./beat-quest-port-teams');
const picks = [...baseTeam, 'Pixie', 'Golem', 'Ham', 'Pandora', 'Illumine'];
assert(picks.every(sp => Q.beatQuestStarterChoices().includes(sp)));
const routes = [
  { code: '80', rate: .8, ex: true, laps: 0 },
  { code: '80off', rate: .8, ex: false, laps: 0 },
  { code: '60', rate: .6, ex: true, laps: 0 },
  { code: '60x1', rate: .6, ex: true, laps: 1 },
  { code: '60x2', rate: .6, ex: true, laps: 2 },
  // 2周分の収入で装備を強化する。周回だけの隊とは別に、第1話から費用を精算する。
  { code: '80prep', rate: .8, ex: true, laps: 2, forge: true },
  { code: '60prep', rate: .6, ex: true, laps: 2, forge: true },
  { code: '50x3', rate: .5, ex: true, laps: 3, practice: 3, forge: true },
];
const held = s => new Set(Object.values(s.armWield).flat().filter(Boolean));
const worn = s => new Set(Object.values(s.storyEquipRaw?.members || {}).flatMap(row => [row.armor, ...row.acc]).filter(Boolean));
function equipArms(s) {
  // 本人が使える物から、空き枠を埋め、同じ形は育ちの大きい物へ。ほかの子からは取らない。
  const slots = Q.beatQuestArmSlotsAt(Q.beatQuestArmReach(s.story));
  const used = held(s), byUid = new Map(s.arms.items.map(w => [w.uid, w]));
  const scores = new Map(s.arms.items.map(w => [w, Q.beatQuestArmAtkUp(w)]));
  const score = w => scores.get(w);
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
// 追加育成の時だけ。強化の倍率だけで選ばず、使える武器を3人に1本ずつ配り直す。
// 1枠目は威力、2枠目はガッツあたりの威力を優先。所持していない武器を足さない。
function redistribute(s) {
  const slots = Q.beatQuestArmSlotsAt(Q.beatQuestArmReach(s.story));
  const members = field(s).members;
  const choices = members.map(m => s.arms.items.filter(w => Q.beatQuestArmCanUse(m.sp, w))
    .map(w => ({ w, t: Q.beatQuestArmTech(w, m.sp) })));
  const used = new Set();
  let wield = {};
  for (let j = 0; j < slots; j++) members.forEach((m, i) => {
    const score = ({ w, t }) => j < 2 ? t.power / (j === 1 ? Math.max(1, t.guts) : 1) : Q.beatQuestArmAtkUp(w);
    const entry = choices[i].sort((a, b) => score(b) - score(a)).find(({ w }) =>
      !used.has(w.uid) && Q.beatQuestArmTwinAt(wield, s.arms, key(m), m.sp, j, w.uid) < 0);
    if (!entry) return;
    used.add(entry.w.uid);
    wield = Q.beatQuestArmEquip(wield, s.arms, key(m), j, entry.w.uid);
  });
  assert.equal(Q.beatQuestArmWieldFit(wield, s.arms, members), wield);
  s.armWield = wield;
  if (!Q.beatQuestFarmOpen(s.story, 'dup')) return;
  for (const uid of used) {
    const main = s.arms.items.find(w => w.uid === uid);
    for (const mat of s.arms.items) {
      if (mat.form !== main.form || mat.uid.startsWith('gift-') || used.has(mat.uid) || mat.lock || mat.uniq) continue;
      const result = Q.beatQuestArmMerge(s.arms, wield, uid, mat.uid);
      if (result.ok) s.arms = result.arms;
    }
  }
}
// plan.uniq … 宝箱の島の専用武器を持つ人。'craft' … 周回でたまった素材とかけらで、まだ専用武器の無い子の分から作る(本体の「作る」と同じ費用) /
//   作れる物があって、まだかけらが足りない間は、強化を止めてためる /
//   'give' … 開いた話の分を、費用なしで、いま持っている同じ種類の武器と同じ育ちで受け取る(働きの分だけを見る比べ用)
function islandArms(s, how) {
  const slots = Q.beatQuestArmSlotsAt(Q.beatQuestArmReach(s.story)); let saving = false; // かけらをためている途中か
  const by = uid => s.arms.items.find(w => w.uid === uid), row = m => s.armWield[key(m)] || [];
  for (const id of Q.beatQuestIslandRecipes(s.story).reverse()) { // 新しい話の分から
    const { form } = Q.BEAT_QUEST_ISLAND_UNIQUES[id];
    if (s.arms.items.some(w => w.uniq === id)) continue;
    const who = field(s).members.filter(m => Q.beatQuestArmCanUse(m.sp, { form, rarity: 'R', uniq: id }) && !Object.values(s.uniqOwner || {}).includes(key(m)));
    if (!who.length) continue;
    const uid = 'uq-' + id, made = Q.beatQuestUqCraft(how === 'give' ? { ...s, farm: { ...s.farm, mats: Object.fromEntries(Q.beatQuestUqNeeds({ ...s, farmOk: true }, id).map(n => [n.id, 999])), shard: 9999 }, farmOk: true } : { ...s, farmOk: true }, id, uid);
    if (!made) { saving = true; continue; }
    s.arms = made.arms;
    if (how !== 'give') s.farm = made.farm;
    s.uniqOwner = { ...s.uniqOwner, [uid]: key(who[0]) };
  }
  // ふだんの付け替えの後で、持ち主の同じ種類の枠へ。無ければ、いちばん弱い枠へ
  for (const [uid, k] of Object.entries(s.uniqOwner || {})) {
    const m = field(s).members.find(x => key(x) === k), w = by(uid);
    if (!m || !w || row(m).includes(uid)) continue;
    const twin = Q.beatQuestArmTwinAt(s.armWield, s.arms, k, m.sp, -1, uid), score = j => (by(row(m)[j]) ? Q.beatQuestArmAtkUp(by(row(m)[j])) : -1);
    const at = twin >= 0 ? twin : range(0, slots - 1).sort((a, b) => score(a) - score(b))[0], old = by(row(m)[at]);
    if (how === 'give' && old) s.arms = { ...s.arms, items: s.arms.items.map(x => (x === w ? { ...w, plus: Math.max(w.plus, old.plus), dup: Math.max(w.dup, old.dup) } : x)) };
    if (Q.beatQuestUqClash(s.armWield, s.arms, k, at, uid)) continue;
    s.armWield = Q.beatQuestArmEquip(s.armWield, s.arms, k, at, uid);
  }
  return saving;
}
function equipArmor(s) {
  // 専用の防具1枠とアクセ3枠。重複と着用可否は装備画面と同じ処理で確認。
  const c = common(s), by = new Map(c.gear.items.map(it => [it.uid, it]));
  let layout = Q.beatQuestStoryEquipRead(s.storyEquipRaw, c);
  assert(layout.ok && layout.active);
  const used = worn(s);
  // 候補を比べている間は品物自体は変わらない。装備の組み替えごとに1品1回だけ本体で評価する。
  const scores = new Map(c.gear.items.map(it => [it, Q.beatQuestItemScore(it)]));
  const score = it => scores.get(it);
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
// 1品の数字。「作る」の印を入れて測る時は、作った品の伸び方で読む
const flatOf = (s, it) => (Q.beatQuestGcOn() && Q.beatQuestGcKind({ ...it, from: 'quest' }) ? Q.beatQuestGcShowFx(it, s.farm) : Q.beatQuestArmorFlatOf(it));
// 素材がそろったら、防具とアクセを作る(plan.craft・「作る」の印を入れて測る時だけ)。付けている物のいちばん弱い1つよりライフが1割以上増える時だけ
function craftGear(s, seed) {
  if (!Q.beatQuestGcOn() || !s.story.cleared.includes(5)) return;
  for (let n = 0; n < 4; n++) {
    const wearing = worn(s), life = it => flatOf(s, it).hpFlat || 0, chapter = 1; // 画面の「作る」は、どの章でも第1章のランクで作る
    const weakest = kind => { const l = s.gear.items.filter(it => wearing.has(it.uid) && Q.beatQuestGcKind({ ...it, from: 'quest' }) === kind).map(life); return l.length < (kind === 'armor' ? 3 : 9) ? 0 : Math.min(...l); };
    let best = null;
    for (const kind of ['armor', 'acc']) {
      const now = weakest(kind);
      for (const item of Q.beatQuestGcList(kind)) for (const rarity of ['U', 'R', 'L']) {
        if (rarity === 'L' && !s.story.cleared.includes(10)) continue;
        const uid = Q.beatQuestArmorUidOf('c' + (s.serial + 1).toString(36));
        const out = Q.beatQuestGcCraft({ ...s, farmOk: true }, item, rarity, uid, { chapter, rnd: Q.beatQuestRng(seed + n) });
        const gain = out ? life(out.made) - now * 1.1 : 0;
        if (gain > 0 && (!best || gain > best.gain)) best = { gain, out };
      }
    }
    if (!best) return;
    s.serial++;
    s.gear = best.out.gear;
    s.farm = best.out.farm;
    s.crafted = (s.crafted || 0) + 1;
    equipLife(s);
  }
}
// 手持ちの防具とアクセを最大ライフ優先で付け直す。成績60％の比較は手持ちの写しを使う。
// 両方の戦闘は同じ敵・同じ種で開始し、比較用の経験値や戦利品を本線へ持ち込まない。
function equipLife(s, defense = false, life = true) {
  const c = common(s), taken = new Set();
  // 防御を足す条件でもライフを見続ける。各装備の実数を合計し、同点は装備評価順。
  const scores = new Map(c.gear.items.map(it => {
    const f = flatOf(s, it);
    return [it, [(life ? f.hpFlat || 0 : 0) + (defense ? 3 * (f.defFlat || 0) : 0), Q.beatQuestItemScore(it)]];
  }));
  const items = c.gear.items.slice().sort((a, b) => scores.get(b)[0] - scores.get(a)[0] || scores.get(b)[1] - scores.get(a)[1]);
  let layout = Q.beatQuestStoryEquipRead(null, c);
  for (const pos of ['armor', 0, 1, 2]) for (const m of field(s).members) {
    for (const it of items) {
      if (taken.has(it.uid)) continue;
      const patch = Q.beatQuestStoryEquipChange(layout, c, key(m), pos, it.uid);
      if (!patch.ok) continue;
      layout = patch;
      taken.add(it.uid);
      break;
    }
  }
  s.storyEquipRaw = layout.record;
}
function lifeTrial(state, opt) {
  const s = structuredClone(state);
  equipLife(s);
  const result = fight(s, opt, settle);
  return { win: result.win, hp: result.hp };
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

// 付けている防具とアクセを、強化の低い物から1つずつ鍛える。武器の残りのかけらだけを使う(plan.armorForge)
function forgeArmor(s, seed) {
  if (!Q.beatQuestFarmOpen(s.story, 'plus') || !s.story.cleared.includes(4)) return; // 鍛冶場の防具は第4話から
  const wearing = worn(s), random = Q.beatQuestRng(seed), done = new Set();
  for (;;) {
    const it = s.gear.items.filter(x => wearing.has(x.uid) && !done.has(x.uid)).sort((a, b) => (a.plus || 0) - (b.plus || 0))[0];
    if (!it) break;
    const next = Q.beatQuestEnhance(s.gear, Q.beatQuestShardView(s).mats, it.uid, random);
    if (!next) { done.add(it.uid); continue; }
    const patch = Q.beatQuestShardSplit(s, { gear: Q.beatQuestNormalizeGear(next.gear), mats: Q.beatQuestNormalizeMats(next.mats) });
    assert(patch);
    Object.assign(s, patch);
  }
}
// 届いた節目のアビリティを、1つずつ選ぶ(plan.perks)。守りを厚くする選び方。Lv25 は、成績60〜79%の人だけ「慣れた手つき」
const perkPlan = rate => ({ 5: 'cloak', 10: 'own', 15: 'last_note', 20: 'quartet', 25: rate >= .6 && rate < .8 ? 'ear' : 'opening', 30: 'own', 35: 'cloak', 40: 'swap_beat', 45: 'encore', 50: 'quartet' });
function pickPerks(s, rate) {
  const chapter = Math.max(1, Math.ceil(Math.max(0, ...s.story.cleared) / 10)), want = perkPlan(rate);
  for (const m of field(s).members) {
    const k = key(m), lv = Q.beatQuestLevelOf(m.exp).lv;
    for (const step of Q.beatQuestPerkLeft(Q.beatQuestPerksOf(s.farm), k, m.sp, lv)) {
      const patch = Q.beatQuestPerkPick({ ...s, battle: null }, { key: k, sp: m.sp, lv, step, id: want[step], chapter });
      assert(patch, 'アビリティを選べない ' + m.sp + ' Lv' + step);
      s.farm = patch.farm;
    }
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
  const { battle, last, itemRun: _itemRun, itemSkip: _itemSkip, ...saved } = Q.beatQuestItemReward(s, patch);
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
// 出発前に、持っている道具で枠を埋める。復活・回復2つまで・次の戦いに効く物。周回では使わないので、お守りだけ持つ
const charms = ['dino', 'artemis', 'jug_twin', 'hikari', 'hero_badge', 'kaze_taiko', 'kaze_fue', 'heal_badge', 'ice', 'danro'];
const rests = [['peach_g', 'peach_s'], ['oily', 'gummy', 'fuyumi'], ['nikumodoki', 'niku_big', 'senbei', 'sakana', 'jaga', 'banana', 'natsumi'], ['gummy', 'oily', 'fuyumi']];
function packItems(s, story) {
  const left = { ...s.items }, bag = [];
  const take = ids => { const id = ids.find(x => left[x] > 0); if (id) left[id]--; return id; };
  const charm = take(charms) || '';
  if (story) for (const ids of rests) if (bag.length < 3) { const id = take(ids); if (id) bag.push(id); }
  s.itemSet = { v: 1, charm, bag };
}
// 育てて越える人の修行: 自分のLvに縛られず、limit までの、選べるいちばん高いLv
function practiceUp(s, limit) {
  const cleared = Math.max(...s.story.cleared);
  return [1, 2, 3].flatMap(ch => Q.BEAT_QUEST_TRAIN_SPOTS[ch]).flatMap(spot => Q.beatQuestTrainLevels(s.story, spot)
    .filter(n => n <= limit).map(n => ({ spot, lv: n, no: Math.min(10 * Q.beatQuestTrainChapter(spot), cleared) })))
    .sort((x, y) => y.lv - x.lv || y.spot.after - x.spot.after)[0];
}
function practiceAt(s, limit = Infinity) {
  // クリア済みの範囲で、自分のLv以下の最高の修行。新しい場所から選ぶ。
  const cleared = Math.max(...s.story.cleared), lv = Q.beatQuestLevelOf(s.party.members[0].exp).lv;
  const spots = [1, 2, 3].flatMap(ch => Q.BEAT_QUEST_TRAIN_SPOTS[ch]);
  return spots.flatMap(spot => Q.beatQuestTrainLevels(s.story, spot)
    .filter(n => n <= limit && n <= lv && n <= cleared + 2)
    .map(n => ({ spot, lv: n, no: Math.min(10 * Q.beatQuestTrainChapter(spot), cleared) })))
    .sort((a, b) => b.lv - a.lv || b.spot.after - a.spot.after)[0];
}
function journey(pick, plan, sample, finish = 20) {
  assert(picks.includes(pick));
  // 第10話の開始直前まで条件が同じ比較は、持ち物・経過日数・再編の有無も丸ごと引き継ぐ。
  const resume = plan.resume;
  const s = resume ? structuredClone(resume.state) : empty([pick, ...Q.beatQuestStarterMatesOf(pick)]);
  if (!resume) s.starter = { v: 1, pick, joined: [] };
  let extraDays = resume?.extraDays || 0, regroup = resume?.regroup || false;
  let learned = false;
  const rows = resume ? resume.rows.slice() : [];
  for (const no of range(rows.length + 1, finish)) {
    if (no === 10 && plan.snapshot) plan.snapshot(structuredClone({ state: s, rows, extraDays, regroup }));
    const add = Q.beatQuestStarterJoinFor(s.starter, no);
    if (add.length) {
      s.party = Q.beatQuestStarterJoinLv(s.party, pick, add);
      s.starter.joined.push(...add);
    }
    s.story = Q.beatQuestStoryWith(s.story, 'started', no);
    let now = Date.UTC(2026, 11, no + extraDays, 3); // 1話ずつ別の日。1日5回とチケットを超えない
    function play(mode, kind, retry = 0, train = {}) {
      if (regroup || (plan.wise && no >= 9) || (learned && no >= 11)) redistribute(s); // plan.wise … 武器を、使う技の威力で配り直す人
      else equipArms(s);
      const saving = !!plan.uniq && no >= 21 && islandArms(s, plan.uniq);
      const port = no >= 11 || (no === 10 && mode !== 'story');
      if (port && plan.outfit) plan.outfit(s, mode === 'story' ? no : no + 1);
      if ((no >= 11 && plan.defense) || (plan.days && regroup)) equipLife(s, true, !plan.defenseOnly || regroup);
      else if ((plan.lifeFromPort || learned) && no >= 11) equipLife(s);
      else equipArmor(s);
      tidy(s);
      packItems(s, mode === 'story');
      if (plan.items === false) s.itemSet = { v: 1, charm: '', bag: [] }; // 道具を持たない隊
      const seed = seedOf(sample, no, kind, retry);
      Q.measureSeed(seed ^ 0x2b7e); // 拾った武器の刻印のくじ
      if (plan.craft) craftGear(s, seed ^ 0x39a1);
      if (plan.forge && !saving) forge(s, seed ^ 0x46e5);
      if (plan.armorForge && !saving) forgeArmor(s, seed ^ 0x71c3);
      if (plan.perks) pickPerks(s, plan.rate);
      const lv = Q.beatQuestLevelOf(s.party.members[0].exp).lv;
      const armor = worn(s).size, weapons = held(s);
      const picked = [...weapons].filter(uid => !uid.startsWith('gift-')).length;
      const plus = s.arms.items.reduce((total, w) => total + (weapons.has(w.uid) ? w.plus : 0), 0);
      const opt = { ...plan, mode, no, seed, now, vary: true, regroup: regroup || !!plan.light, ...train };
      const life = plan.compareLife && mode === 'story' && !retry && no >= 11 ? lifeTrial(s, opt) : null;
      if (train.probe) { // 持ち物も経験値も動かさず、今の隊で勝つ割合だけを見る
        const list = range(1, train.probe).map(i => fight(structuredClone(s), { ...opt, probe: undefined, seed: seedOf(sample, no, 91, retry * 100 + i) }, settle));
        const members = begin(s, opt).members, sum = k => Math.round(members.reduce((x, m) => x + m[k], 0) / members.length);
        return { p: list.filter(x => x.win).length / list.length, lv, armor, picked, plus, force: list[0].force, hpMax: sum('hpMax'), atk: Math.round(members.reduce((x, m) => x + Math.max(m.pow, m.wise), 0) / members.length), turns: list.reduce((x, y) => x + y.turns, 0) / list.length };
      }
      const measure = plan.measure && mode === 'story' && !retry && no >= (plan.measureFrom || 11);
      const result = measure ? plan.measure(s, opt, settle) : fight(s, opt, settle);
      return { ...result, lv, armor, picked, plus, ...(plan.uniq ? { uniq: s.arms.items.filter(w => weapons.has(w.uid) && Q.beatQuestIslandUniqueOf(w)).length } : {}), ...(life ? { life } : {}) };
    }
    // 初戦の結果を先に確定する。やり直しでは実際に入った分だけ持ち越す。勝てない話を飛ばさない。
    const first = play('story', 0);
    const row = { no, ...first, attempts: 1, laps: [], training: [] };
    rows.push(row);
    let cleared = first.win;
    // plan.raise … 負けたら、勝つ割合が goal に届くまで、毎日 修行 train 回と前の話の周回 laps 回を続ける人(育てれば進めるかを測る)
    if (!cleared && plan.raise && no >= 11) {
      const r = plan.raise, log = row.raise = [];
      learned = true;
      let limit = Q.beatQuestLevelOf(s.party.members[0].exp).lv, turns = 0, won = 0, trained = 0;
      for (let day = 0; day <= r.days; day++) {
        if (day) {
          now = Date.UTC(2026, 11, no + ++extraDays, 3);
          for (let j = 0; j < r.train; j++) {
            const next = practiceUp(s, limit), pay = next && Q.beatQuestTrainPay(s.trainDaily, s.farm, now);
            if (!pay) break;
            Object.assign(s, pay);
            const t = play('train', 62, day * 10 + j, next);
            turns += t.turns; trained++; won += t.win;
            limit = next.lv + (t.win ? 1 : -1);
          }
          for (let j = 0; j < r.laps; j++) turns += play('lap', 61, day * 10 + j, { no: no - 1 }).turns;
        }
        if (day % r.every) continue;
        const at = play('story', 0, day, { probe: r.probe });
        log.push({ day, spent: turns, trained, won, limit, ...at });
        if (at.p >= r.goal) break;
      }
    }
    while (!cleared && row.attempts < 15) {
      if (plan.learn && no >= 11) learned = true; // plan.learn … 港で1度負けたら、その後は武器を威力で配り直し、防具はライフを優先して付ける人
      // plan.between … 2回負けるごとに、翌日、ふだんと同じ回数の周回と修行をしてから挑み直す(同じ装備のまま挑み続けない人)
      if (plan.between && no > 1 && row.attempts % 2 === 0) {
        now = Date.UTC(2026, 11, no + ++extraDays, 3);
        for (let j = 0; j < plan.laps; j++) play('lap', 41, row.attempts * 10 + j, { no: no - 1 });
        for (let j = 0; j < (plan.practice || 0); j++) {
          const next = practiceAt(s), pay = next && Q.beatQuestTrainPay(s.trainDaily, s.farm, now);
          if (!pay) break;
          Object.assign(s, pay);
          play('train', 42, row.attempts * 10 + j, next);
        }
      }
      cleared = play('story', 0, row.attempts++).win;
    }
    // 別枠の追跡測定だけ。通常の初勝率・15回の打ち切りとは混ぜない。
    // 一つ前を周回できなければ成功する場所まで戻る。所持品、経験値、強化費は全てそのまま。
    if (!cleared && plan.growth && no > 1) {
      regroup = true;
      const growth = row.growth = { before: Q.beatQuestLevelOf(s.party.members[0].exp).lv, laps: 0, won: 0, training: 0, trained: 0, retries: 0 };
      let spot = no - 1, limit = Infinity;
      for (let turn = 0; !cleared && turn < (plan.days ?? 80); turn++) {
        now = Date.UTC(2026, 11, no + ++extraDays, 3);
        // 修行は1日4回。時間切れなら1段下げ、勝てたら次の段を試す。
        for (let j = 0; j < 4; j++) {
          const next = practiceAt(s, limit) || practiceAt(s);
          if (!next) break;
          const pay = Q.beatQuestTrainPay(s.trainDaily, s.farm, now);
          assert(pay);
          Object.assign(s, pay);
          const practice = play('train', 22, growth.training++, next);
          if (practice.win) growth.trained++;
          limit = next.lv + (practice.win ? 1 : -1);
        }
        for (let j = 0; j < 2; j++) {
          const lap = play('lap', 21, growth.laps++, { no: spot });
          if (lap.win) { growth.won++; spot = Math.min(no - 1, spot + 1); }
          else spot = Math.max(1, spot - 1);
        }
        const retry = play('story', 0, 15 + growth.retries++);
        growth.after = retry.lv;
        growth.plus = retry.plus;
        cleared = retry.win;
      }
      // 軽い技だけでは網の消耗が先に来る場合を切り分ける。育成の上限に達した時だけ、
      // 同じ隊と成績で最初の威力優先へ戻す。追加育成だけで勝てた組と区別する。
      if (!cleared && !plan.days) {
        growth.change = 0;
        while (!cleared && growth.change < 15) {
          cleared = play('story', 0, 15 + growth.retries + growth.change++, { regroup: false }).win;
        }
      }
      growth.cleared = cleared;
      if (plan.days) regroup = false;
    }
    if (!cleared) { row.blocked = true; break; }
    assert(s.story.cleared.includes(no));
    if (no === finish) break;
    if (plan.beforeLaps && no >= 10) plan.beforeLaps(s, no + 1);
    // 追加育成で修行の回数を使った日は、突破後の通常の周回・修行を翌日に行う。
    if (row.growth || (plan.between && row.attempts > 2)) now = Date.UTC(2026, 11, no + ++extraDays, 3);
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
module.exports = { picks, routes, journey, settle, pickPerks, held, worn };
