// ── ビートクエスト: 防具とアクセを作る・強くする・刻印を移す(社長 12/24・台帳 r1223-433。設計 docs/progress/beat-quest-armor-craft-2026-12-24/README.md) ──
// 計算だけ(画面・読み書きは持たない)。渡された状態から「書き換える物」を返す。できない時は null で、何も減らさない。
//   素材・強化の費用・レア度と重ねの伸びは、武器と同じ表(39-beat-quest-auto.jsx・39-beat-quest-weapon.jsx・39-beat-quest-arm.jsx)から読む。ここだけの数字は下の表だけ
// 保存: 品は今の専用の袋のまま。重ねた数だけ、周回の記録 mh_beat_quest_open_farm_v1 に項目 gearDup { 品の uid: 本数 } を足す
//   (袋の1品に足すと、前の版が控えを書き直した時に消えるため。周回の記録は、知らない項目を残して書き戻す)
//   品(袋)と、重ねた数・かけら・素材(周回の記録)は、1回の更新で一緒に返す。どこで止まっても両方そろうのは、保存の部品(beatQuestSaveKeys)が受け持つ
const BEAT_QUEST_GC_ON = false; // 公開の印。保存の確かめが済むまで切。切の間は、作る・強くする・移すを受け付けず、戦いの数字も前のまま
// 印を入れる前に: 作る方の強さの計算(下の「強さ」)は、2027-01-02 の強さの見直し(BEAT_QUEST_GEAR_GROW)の前の数のまま。このまま入れると今の品が弱くなるので、先にそろえる
const beatQuestGcOn = () => BEAT_QUEST_GC_ON === true;
const BEAT_QUEST_GC = Object.freeze({
  rank: Object.freeze({ N: 0, U: 1, R: 2, L: 3 }),  // 作った品の装備ランク = その章でいちばん下のランク + これ
  dupLv: 5,                                         // 重ねた分が伸びるのは5本分まで(武器は6本目まで・r1226-903。防具とアクセは決めていないので、前のまま)
  plus: 0.02,                                       // 固定値の、強化1段の伸び
  rankUp: 0.5,                                      // 装備ランクの伸びを、ビートクエストの中だけこの割合にする
  accCost: 0.5,                                     // アクセを作る素材は武器の半分(端数は切り上げ)
  dropMul: 0.5,                                     // 落ちる割合は武器の半分(武器とは別のくじ)
  slots: 2, capMul: 1.5,                            // 刻印の枠 / 1体に合わせた上限 = その刻印のいちばん良い数 × これ
  insc: Object.freeze({ N: Object.freeze([0, 1]), U: Object.freeze([1, 1]), R: Object.freeze([1, 2]), L: Object.freeze([2, 2]) }), // 付く数(少〜多)
});
// 場所ごとの品。武器の5種(BEAT_QUEST_FARM_SETS)と同じ分け方。kiki_ribbon はレア度ごとに別の土台を持つ1つの品。ここに無い品(第2章からの品・ムーの角笛)は、作れない・落ちない
const BEAT_QUEST_GC_SETS = Object.freeze({
  gate: Object.freeze({ armor: Object.freeze(['wood_shield', 'leather_vest']), acc: Object.freeze(['plain_sword', 'ribbon', 'plain_charm', 'bell_charm']) }),
  windmill: Object.freeze({ armor: Object.freeze(['traveler_scarf']), acc: Object.freeze(['feather_charm', 'flick_wing', 'heal_flower', 'wood_bangle']) }),
  wheat: Object.freeze({ armor: Object.freeze(['cursed_mask']), acc: Object.freeze(['acorn_charm', 'combo_gauntlet', 'gamble_ring', 'hold_staff']) }),
  cave: Object.freeze({ armor: Object.freeze(['heavy_shield', 'stone_pendant']), acc: Object.freeze(['drum_stick', 'metronome', 'twin_bell', 'kiki_ribbon']) }),
});
const BEAT_QUEST_GC_INSC_OF = Object.freeze({ armor: Object.freeze(['atk', 'hp', 'guard']), acc: Object.freeze(['hold', 'flick', 'outer', 'marv', 'great', 'full']) });
const beatQuestGcList = (kind) => Object.values(BEAT_QUEST_GC_SETS).flatMap((x) => x[kind] || []);
// 品の名前(作る時に選ぶ物)⇔ 土台。ききのリボンだけ、レア度で土台が替わる
const beatQuestGcBase = (item, rarity) => (item === 'kiki_ribbon' ? `kiki_ribbon_${String(rarity).toLowerCase()}` : item);
const beatQuestGcItem = (base) => (/^kiki_ribbon_[nurl]$/.test(base) ? 'kiki_ribbon' : base);
const beatQuestGcSetOf = (item) => Object.keys(BEAT_QUEST_GC_SETS).find((k) => BEAT_QUEST_GC_SETS[k].armor.includes(item) || BEAT_QUEST_GC_SETS[k].acc.includes(item)) || '';
// 'armor' 防具 / 'acc' アクセ / '' どちらでもない(古い武器など)
const beatQuestGcKind = (it) => { const slot = it ? beatGearSlotOf({ ...it, from: 'quest' }) : ''; return slot === 'chest' ? 'armor' : ['arm', 'charm', 'inst'].includes(slot) ? 'acc' : ''; };
const beatQuestGcRarity = (it) => beatQuestArmorRarityOf(it);
const beatQuestGcRank = (rarity, chapter = 1) => Math.min(BEAT_QUEST_ARMOR_TIER_MAX, beatQuestRankDropLo(chapter) + BEAT_QUEST_GC.rank[rarity]);

// ── 重ねた数 ──
const beatQuestGcDups = (farm) => { const d = farm && farm.raw && farm.raw.gearDup; return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; };
const beatQuestGcDup = (farm, uid) => { const d = beatQuestGcDups(farm), n = Object.hasOwn(d, uid) ? d[uid] : 0; return Number.isFinite(n) ? Math.max(0, Math.min(BEAT_QUEST_ARM_GROW.dupMax, Math.floor(n))) : 0; };
// uid の数を n にし、gone の分を消す。ほかの品の分・知らない項目はそのまま
const beatQuestGcDupSet = (farm, uid, n, gone = '') => { const d = { ...beatQuestGcDups(farm) }; if (n > 0) d[uid] = n; else delete d[uid]; if (gone) delete d[gone]; return { ...farm, raw: { ...(farm.raw || {}), gearDup: d } }; };

// ── 限界突破した品の、本当の強化と凸 ──
// 袋と段の控えには、前の版でも読める数(beatQuestGearPlusReadOf)までを書く。それより上に育てた品は、本当の数を周回の記録の項目 gearPlus { 品の uid: 強化 } に持つ(前の版は、知らない項目を残して書き戻す)
//   使うのは、袋の強化がちょうどその数の時だけ。前の版で品が消えた・作り直された後に残った行は、見ない
//   袋と周回の記録は1回のまとめ書き(beatQuestSaveKeys)に入るので、どこで止まっても片方だけにはならない
const beatQuestGearPlusRows = (farm) => { const d = farm && farm.raw && farm.raw.gearPlus; return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; };
const beatQuestGearTrue = (it, farm) => {
  if (!beatQuestArmorTierOf(it)) return it; const low = beatQuestGearPlusReadOf(it), rows = beatQuestGearPlusRows(farm), n = Object.hasOwn(rows, it.uid) ? rows[it.uid] : 0, dup = beatQuestGcDup(farm, it.uid), up = it.plus === low && Number.isFinite(n) && n > low;
  return up || dup ? { ...it, ...(up ? { plus: Math.min(BEAT_QUEST_LIMIT_READ, Math.floor(n)) } : {}), ...(dup ? { dup } : {}) } : it;
};
// 持ち物({ items })を本当の数にする。周回の記録が読めない間(ok が偽)は、控えの数のまま。中身が同じなら前と同じ物を返す(画面が毎回描き直さないように)
const BEAT_QUEST_GEAR_LIFTED = new WeakMap();
const beatQuestGearLift = (gear, farm, ok = true) => {
  if (!gear || !Array.isArray(gear.items) || !ok) return gear; const plus = beatQuestGearPlusRows(farm), dup = beatQuestGcDups(farm), was = BEAT_QUEST_GEAR_LIFTED.get(gear);
  if (was && was.plus === plus && was.dup === dup) return was.out; const items = gear.items.map((it) => beatQuestGearTrue(it, farm)), out = items.some((x, i) => x !== gear.items[i]) ? { ...gear, items } : gear;
  BEAT_QUEST_GEAR_LIFTED.set(gear, { plus, dup, out }); return out;
};
// 今の袋(5枠の付け方つき)を、本当の数で。袋を直に読む画面と戦いは、ここを通す
const BEAT_QUEST_BAG_LIFTED = new WeakMap();
const beatQuestBagNow = (s) => {
  const c = typeof BEAT_QUEST_GEAR_BAG !== 'undefined' ? BEAT_QUEST_GEAR_BAG.get() : null; if (!c || !c.gear || !s) return c;
  const gear = beatQuestGearLift(c.gear, s.farm, s.farmOk), was = BEAT_QUEST_BAG_LIFTED.get(c); if (gear === c.gear) return c; if (was && was.gear === gear) return was; const out = { ...c, gear }; BEAT_QUEST_BAG_LIFTED.set(c, out); return out;
};
// 書く前: patch.gear の本当の数を、袋に書く数と周回の記録の行に分ける。消えた品・新しく入った品の行は片づける。書けない時は null
const beatQuestGearLower = (s, patch) => {
  if (!patch || !patch.gear || !Array.isArray(patch.gear.items)) return patch;
  const was = new Map(s.gear.items.map((x) => [x.uid, x])), farm = patch.farm || s.farm, plus = { ...beatQuestGearPlusRows(farm) }, dup = { ...beatQuestGcDups(farm) }; let moved = false;
  const clear = (uid) => { for (const d of [plus, dup]) if (Object.hasOwn(d, uid)) { delete d[uid]; moved = true; } };
  const items = patch.gear.items.map((x) => {
    const { dup: _d, ...it } = x, old = was.get(it.uid), low = beatQuestGearPlusReadOf(it), n = it.plus || 0; if (!old) clear(it.uid); was.delete(it.uid);
    if (!old || (old.plus || 0) !== n) { if (n > low) { if (plus[it.uid] !== n) { plus[it.uid] = n; moved = true; } } else if (Object.hasOwn(plus, it.uid)) { delete plus[it.uid]; moved = true; } }
    return n > low ? { ...it, plus: low } : it;
  });
  for (const uid of was.keys()) clear(uid);
  if (!moved) return { ...patch, gear: { ...patch.gear, items } };
  if (!s.farmOk) return items.some((x, i) => (patch.gear.items[i].plus || 0) !== (x.plus || 0)) ? null : { ...patch, gear: { ...patch.gear, items } }; // 読めない間は、行を片づけない(残っていても見ない)
  const { gearPlus: _p, gearDup: _g, ...raw } = farm.raw || {}, some = (d) => Object.keys(d).length > 0;
  return { ...patch, gear: { ...patch.gear, items }, farm: { ...farm, raw: { ...raw, ...(some(plus) ? { gearPlus: plus } : {}), ...(some(dup) ? { gearDup: dup } : {}) } } };
};
// まだ渡していない品
const beatQuestGcOwed = (farm) => { const l = farm && farm.raw && farm.raw.gearOwed; return Array.isArray(l) ? l : []; };
const beatQuestGcSlots = (it) => BEAT_QUEST_GC.slots + (it && it.lb === true ? 1 : 0); // lb … 枠を1つ増やした品(前の「限界突破」・パパス杉の丸太)
const beatQuestGcStar = (dup) => 1 + BEAT_QUEST_ARM_GROW.stars.filter((n) => dup >= n).length;

// ── 強さ ──
// 数の伸び。ランクを持たない前の品は、土台の数にレア度の差が入っているので、レア度を足さない。★は前に付けた分だけ残す
const beatQuestGcMul = (it, dup = 0) => {
  const G = BEAT_QUEST_ARM_GROW, star = Math.max(1, Math.min(BEAT_QUEST_FORGE.starMax, Math.floor(Number(it.star)) || 1));
  return 1 + (beatQuestArmorTierOf(it) ? G.rarity[beatQuestGcRarity(it)] || 0 : 0) + BEAT_QUEST_GC.plus * beatQuestGearForgeQuote(it).plus + G.dup * Math.min(BEAT_QUEST_GC.dupLv, dup) + BEAT_QUEST_ARMOR_FIXED_GROWTH.star * (star - 1);
};
// 1品の刻印1つの効き目(%)。保存した値の 1/6。強化では伸びない・★は前に付けた分だけ
const beatQuestGcInscPct = (x, it = {}) => {
  const d = x && BEAT_QUEST_INSC_BY_ID[x.id]; if (!d || !d.fx || !Number.isFinite(x.v) || x.v <= 0) return 0;
  return beatQuestInscBattlePct(x, { ...it, plus: 0 }, BEAT_QUEST_GEAR_GROW_WEEK);
};
const beatQuestGcInscCap = (id) => { const d = BEAT_QUEST_INSC_BY_ID[id]; return d ? Math.round(d.max * BEAT_QUEST_INSC_BATTLE_RATE * BEAT_QUEST_GC.capMul * 10) / 10 : 0; };
// 1品の効き目(刻印は入れない)。特別な効き目(割合)は強化で伸ばさない
const beatQuestGcItemFx = (it, dup = 0) => {
  const b = it && BEAT_QUEST_GEAR_BY_ID[it.base]; if (!b) return {};
  // 元の表の数には装備ランクの伸びと、レア度の小さな伸び(0・3・6・9%)が入る。レア度は N として読んで外し、武器と同じ伸び(beatQuestGcMul)を掛け直す
  const tier = beatQuestArmorTierOf(it), flat = beatQuestArmorFlatOf({ ...it, plus: 0, star: 1, ...(tier ? { rarity: 'N' } : {}) }, BEAT_QUEST_GEAR_GROW_WEEK), C = tier ? BEAT_QUEST_RANK_CURVE[tier - 1] : 1, soft = (1 + (C - 1) * BEAT_QUEST_GC.rankUp) / C, mul = beatQuestGcMul(it, dup);
  const chest = beatQuestGcKind(it) === 'armor', out = { ...flat };
  for (const k of ['hpFlat', 'defFlat', 'atkFlat']) if (Number.isFinite(flat[k]) && flat[k] > 0) out[k] = Math.max(1, Math.round(flat[k] * mul * (chest && k === 'atkFlat' ? 1 : soft))); // 胸の品の攻撃は、元の表でも装備ランクで伸びない
  const fxMul = beatQuestGearBaseFxMul({ star: it.star }, BEAT_QUEST_GEAR_GROW_WEEK);
  for (const [k, v] of Object.entries(b.fx)) out[k] = BEAT_QUEST_PLUS_KEYS.includes(k) && v > 0 ? Math.round(v * fxMul * 1000) / 1000 : v;
  const profile = beatQuestArmorProfileFor(it); if (profile && profile.fx && Number.isFinite(profile.fx.hateBias)) out.hateBias = beatQuestGearOrderOf(profile.fx, 'hateBias');
  return out;
};
// 1品だけを見せる時の効き目(刻印こみ。1体に合わせた上限は掛けない)
const beatQuestGcShowFx = (it, farm) => {
  const fx = beatQuestGcItemFx(it, beatQuestGcDup(farm, it.uid)); for (const x of Array.isArray(it.insc) ? it.insc : []) { const d = BEAT_QUEST_INSC_BY_ID[x.id], v = beatQuestGcInscPct(x, it); if (d && v) fx[d.fx] = Math.round(((fx[d.fx] || 0) + v / 100) * 1000) / 1000; } return fx;
};
// 隊員1体の効き目。品の数 → 組 → 刻印(1体に合わせた上限つき)
const beatQuestGcEquipFx = (c, record, key, noWeapon, farm) => {
  const fx = beatQuestStoryEquipFx(c, record, key, noWeapon, (it) => (beatQuestGcKind(it) && it.from === 'quest' ? beatQuestGcItemFx(it, beatQuestGcDup(farm, it.uid)) : beatGearBattleFx(it)));
  const by = new Map(((c && c.gear && c.gear.items) || []).map((it) => [it.uid, it])), row = record && record.members && record.members[key], sum = {};
  for (const uid of new Set(row ? [row.armor, ...row.acc] : [])) { const it = by.get(uid); if (it && it.from === 'quest' && beatQuestGcKind(it)) for (const x of Array.isArray(it.insc) ? it.insc : []) sum[x.id] = (sum[x.id] || 0) + beatQuestGcInscPct(x, it); }
  for (const [id, v] of Object.entries(sum)) { const d = BEAT_QUEST_INSC_BY_ID[id]; if (d && d.fx && v) fx[d.fx] = Math.round(((fx[d.fx] || 0) + Math.min(beatQuestGcInscCap(id), v) / 100) * 1000) / 1000; }
  return fx;
};
// 癒しの花の効き目の文。技を使うたびに、隊の全員のライフが戻る(割合は成績で変わる・39-beat-quest-turn.jsx の BEAT_QUEST_HEALER_RATE)。印を入れる前と同じ効き目を残す
const beatQuestGcHealSay = () => `技ごとの隊の回復 +${Math.round(BEAT_QUEST_HEALER_RATE * 50)}〜${Math.round(BEAT_QUEST_HEALER_RATE * 150)}%`;

// ── 刻印を付ける(作った時・落ちた時)。防具は能力・アクセは演奏 ──
const beatQuestGcRollInsc = (kind, rarity, rnd = Math.random) => {
  const [lo, hi] = BEAT_QUEST_GC.insc[rarity] || [0, 0], n = lo + Math.floor(rnd() * (hi - lo + 1)) % (hi - lo + 1), pool = (BEAT_QUEST_GC_INSC_OF[kind] || []).slice(), rule = BEAT_QUEST_INSC_RULE[rarity], out = [];
  for (let i = 0; i < n && pool.length; i++) { const id = pool.splice(Math.floor(rnd() * pool.length) % pool.length, 1)[0]; out.push({ id, v: Math.max(1, Math.round(BEAT_QUEST_INSC_BY_ID[id].max * (rule.lo + rnd() * (rule.hi - rule.lo)))) }); }
  return out;
};
// 1品を組み立てる。tier … 装備ランク / uid … bqa- で始まる印(beatQuestArmorUidOf)
const beatQuestGcMake = (item, rarity, tier, uid, rnd = Math.random) => {
  const meta = beatQuestArmorDropMeta(beatQuestGcBase(item, rarity), tier, rarity); if (!meta || !beatQuestArmorUidOk(uid)) return null;
  const insc = beatQuestGcRollInsc(beatQuestGcKind(meta), rarity, rnd);
  return { uid, ...meta, ...(rarity === 'L' ? { lock: true } : {}), ...(insc.length ? { insc } : {}) };
};

// ── 作る ──
const beatQuestGcCost = (item, rarity) => {
  const c = BEAT_QUEST_CRAFT_COST[rarity], set = beatQuestGcSetOf(item); if (!c || !set) return null;
  const k = BEAT_QUEST_GC_SETS[set].acc.includes(item) ? BEAT_QUEST_GC.accCost : 1; return Object.fromEntries(Object.entries(c).map(([id, n]) => [id, Math.ceil(n * k)]));
};
// 要る物の並び [{ id, need, have }]。id … 素材の名前か 'shard'(武器の beatQuestCraftNeeds と同じ形)
const beatQuestGcNeeds = (s, item, rarity) => {
  const c = beatQuestGcCost(item, rarity); if (!c) return null; const ids = BEAT_QUEST_MAT_SETS[beatQuestGcSetOf(item)];
  return [[ids[0], c.mat], [ids[1], c.loot], ['rock', c.rock], ['shard', c.shard]].filter(([, n]) => n > 0).map(([id, need]) => ({ id, need, have: id === 'shard' ? beatQuestShardTotal(s) : (s.farm.mats && s.farm.mats[id]) || 0 }));
};
// { gear, farm, made } か null(素材が足りない・持ち物がいっぱい・記録が読めない)
const beatQuestGcCraft = (s, item, rarity, uid, { chapter = 1, rnd = Math.random } = {}) => {
  if (!s.farmOk || !beatQuestGcOn() || s.gear.items.length >= BEAT_QUEST_GEAR_MAX || s.gear.items.some((x) => x.uid === uid)) return null;
  const needs = beatQuestGcNeeds(s, item, rarity); if (!needs || needs.some((n) => n.have < n.need)) return null;
  const made = beatQuestGcMake(item, rarity, beatQuestGcRank(rarity, chapter), uid, rnd); if (!made) return null;
  const mats = beatQuestMatsAdd(s.farm.mats, Object.fromEntries(needs.filter((n) => n.id !== 'shard').map((n) => [n.id, n.need])), -1), farm = beatQuestShardPay(s, (needs.find((n) => n.id === 'shard') || { need: 0 }).need, { ...s.farm, mats });
  return farm && { farm, gear: { items: [...s.gear.items, made] }, made };
};

// ── 強くする ──
// 強化。{ gear?, farm, result: 'ok'|'fail' } か null。失敗はかけらだけ失う
const beatQuestGcPlus = (s, uid, rnd = Math.random) => {
  const it = s.gear.items.find((x) => x.uid === uid); if (!it || !beatQuestGcKind(it) || !s.farmOk || !beatQuestGcOn()) return null;
  const { plus, max, cost, rate } = beatQuestGearForgeQuote(it); if (plus >= max) return null;
  const farm = beatQuestShardPay(s, cost); if (!farm) return null; const ok = rnd() < rate;
  return { farm, ...(ok ? { gear: { items: s.gear.items.map((x) => (x === it ? { ...it, plus: plus + 1 } : x)) } } : {}), result: ok ? 'ok' : 'fail' };
};
// 着けている品の uid。物語の着け方(record)と、前の4枠の着け方の両方を守る
const beatQuestGcWorn = (s, record) => new Set([...Object.values(s.loadout || {}).flatMap((v) => Object.values(v || {})), ...Object.values((record && record.members) || {}).flatMap((r) => [r.armor, ...r.acc])].filter(Boolean));
// 限界突破の材料にできない理由('' なら使える)。決まりは武器(beatQuestArmMatNo)と同じ: 同じ種類・同じ装備ランク・レア度は同じか上(社長 r1226-942・945)
const beatQuestGcMatNo = (worn, it, x) => {
  const order = Object.keys(BEAT_QUEST_LIMIT.base), a = beatQuestArmorTierOf(it), b = beatQuestArmorTierOf(x);
  return worn.has(x.uid) ? '装備中' : !b ? '前の装備' : a !== b ? `ランク${BEAT_QUEST_LIMIT_ROMA[b] || b}` : order.indexOf(beatQuestGcRarity(x)) < order.indexOf(beatQuestGcRarity(it)) ? 'レア度が下' : x.lock ? '鍵つき' : '';
};
// 同じ種類の品を [{ x, why }] で。使える物が先。その中は、凸の少ない・レア度の低い・強化の少ない物が先。着け方が読めない時・装備ランクの無い品は []
const beatQuestGcMats = (s, record, uid) => {
  const it = s.gear.items.find((x) => x.uid === uid), order = Object.keys(BEAT_QUEST_LIMIT.base); if (!record || !it || !beatQuestGcKind(it) || !beatQuestArmorTierOf(it)) return [];
  const worn = beatQuestGcWorn(s, record), other = s.slotWorn?.gear, dup = (x) => beatQuestGcDup(s.farm, x.uid);
  if (other?.failed.length) return [];
  if (other) for (const id of other.owners.keys()) worn.add(id);
  return s.gear.items.filter((x) => x !== it && beatQuestGcItem(x.base) === beatQuestGcItem(it.base)).map((x) => ({ x, why: beatQuestGcMatNo(worn, it, x) }))
    .sort((a, b) => !!a.why - !!b.why || dup(a.x) - dup(b.x) || order.indexOf(beatQuestGcRarity(a.x)) - order.indexOf(beatQuestGcRarity(b.x)) || (a.x.plus || 0) - (b.x.plus || 0));
};
const beatQuestGcFodder = (s, record, uid) => beatQuestGcMats(s, record, uid).filter((m) => !m.why).map((m) => m.x);
// 限界突破。1つで1凸・材料の凸も足す。材料は袋から消え、まだ渡していない品(gearOwed)に同じ uid が残っていれば、それも消す(後でもう一度入らないように)。{ gear, farm } か null
const beatQuestGcFuse = (s, record, uid, matUid) => {
  const it = s.gear.items.find((x) => x.uid === uid), mat = beatQuestGcFodder(s, record, uid).find((x) => x.uid === matUid), have = beatQuestGcDup(s.farm, uid), max = BEAT_QUEST_LIMIT.max;
  if (!it || !mat || !s.farmOk || have >= max) return null;
  const farm = beatQuestGcDupSet(s.farm, uid, Math.min(max, have + 1 + beatQuestGcDup(s.farm, matUid)), matUid);
  const { gearOwed: _o, ...raw } = farm.raw, owed = beatQuestGcOwed(farm).filter((x) => !(x && x.uid === matUid));
  return { gear: { items: s.gear.items.filter((x) => x.uid !== matUid) }, farm: { ...farm, raw: owed.length ? { ...raw, gearOwed: owed } : raw } };
};
// 同じ品が無い時: その場所のボスの素材で1凸(数はレア度で決まる・BEAT_QUEST_LIMIT.loot)。場所の無い品(第2章からの品など)はできない
const beatQuestGcLootOf = (it) => (BEAT_QUEST_MAT_SETS[beatQuestGcSetOf(beatQuestGcItem(it.base))] || [])[1] || '';
const beatQuestGcFuseLoot = (s, uid) => {
  const it = s.gear.items.find((x) => x.uid === uid), id = it && beatQuestArmorTierOf(it) ? beatQuestGcLootOf(it) : '', have = beatQuestGcDup(s.farm, uid), need = id ? BEAT_QUEST_LIMIT.loot[beatQuestGcRarity(it)] : 0;
  if (!id || !need || !s.farmOk || have >= BEAT_QUEST_LIMIT.max || ((s.farm.mats && s.farm.mats[id]) || 0) < need) return null;
  return { farm: beatQuestGcDupSet({ ...s.farm, mats: beatQuestMatsAdd(s.farm.mats, { [id]: need }, -1) }, uid, have + 1) };
};

// ── 刻印を移す ──
// 移せる刻印の並び [{ it, x, cost }]。同じ仲間(防具どうし・アクセどうし)・鍵なし。drop … 入れ替えで消す刻印の id('' なら空き枠へ)
const beatQuestGcMoves = (s, toUid, drop = '') => {
  const to = s.gear.items.find((x) => x.uid === toUid), kind = beatQuestGcKind(to); if (!to || !kind) return [];
  const have = (to.insc || []).filter((x) => x.id !== drop); if (drop ? have.length === (to.insc || []).length : have.length >= beatQuestGcSlots(to)) return [];
  return s.gear.items.filter((it) => it !== to && !it.lock && beatQuestGcKind(it) === kind).flatMap((it) => (it.insc || []).filter((x) => !have.some((y) => y.id === x.id)).map((x) => ({ it, x, cost: beatQuestRerollCost({ rarity: beatQuestGcRarity(it) }) })))
    .sort((a, b) => beatQuestGcInscPct(b.x, b.it) - beatQuestGcInscPct(a.x, a.it));
};
// 元の品は残り、刻印だけなくなる。{ gear, farm } か null
const beatQuestGcMove = (s, fromUid, id, toUid, drop = '') => {
  const m = beatQuestGcMoves(s, toUid, drop).find((v) => v.it.uid === fromUid && v.x.id === id); if (!m || !s.farmOk || !beatQuestGcOn()) return null;
  const farm = beatQuestShardPay(s, m.cost); if (!farm) return null;
  const strip = (it, gone) => { const { insc, ...rest } = it, left = (insc || []).filter((x) => x.id !== gone); return left.length ? { ...rest, insc: left } : rest; };
  return { farm, gear: { items: s.gear.items.map((it) => {
    if (it.uid === fromUid) return strip(it, id); if (it.uid !== toUid) return it;
    const list = it.insc || [], at = list.findIndex((x) => x.id === drop), put = { id: m.x.id, v: m.x.v }; return { ...it, insc: at < 0 ? [...list, put] : list.map((x, i) => (i === at ? put : x)) };
  }) } };
};

// ── 刻印を作り直す ── 前の鍛冶場の「作り直し」と同じ費用・同じ数の幅。替わる先は、その仲間(防具・アクセ)に付く刻印のうち、まだ付いていない物
const beatQuestGcRerollPool = (it) => (BEAT_QUEST_GC_INSC_OF[beatQuestGcKind(it)] || []).filter((id) => !((it && it.insc) || []).some((x) => x.id === id));
const beatQuestGcRerollCost = (it) => beatQuestRerollCost({ rarity: beatQuestGcRarity(it) });
// { gear, farm, made: 付いた刻印 } か null(かけらが足りない・替わる先が無い)
const beatQuestGcReroll = (s, uid, id, rnd = Math.random) => {
  const it = s.gear.items.find((x) => x.uid === uid), at = ((it && it.insc) || []).findIndex((x) => x.id === id), pool = beatQuestGcRerollPool(it); if (at < 0 || !pool.length || !s.farmOk || !beatQuestGcOn()) return null;
  const farm = beatQuestShardPay(s, beatQuestGcRerollCost(it)); if (!farm) return null;
  const to = pool[Math.floor(rnd() * pool.length) % pool.length], rule = BEAT_QUEST_INSC_RULE[beatQuestGcRarity(it)] || BEAT_QUEST_INSC_RULE.N, made = { id: to, v: Math.max(1, Math.round(BEAT_QUEST_INSC_BY_ID[to].max * (rule.lo + rnd() * (rule.hi - rule.lo)))) };
  return { farm, made, gear: { items: s.gear.items.map((x) => (x === it ? { ...it, insc: it.insc.map((y, i) => (i === at ? made : y)) } : x)) } };
};

// ── 落ちる品 ── 武器とは別のくじ。割合は武器の半分で、防具とアクセは出る品の数に合わせて出る。レア度の割合は武器と同じ
const beatQuestGcForms = (spot, no) => { const k = spot ? BEAT_QUEST_FARM_SPOTS[spot] : BEAT_QUEST_FARM_EPS[no]; const l = k ? [BEAT_QUEST_GC_SETS[k]] : Object.values(BEAT_QUEST_GC_SETS); return l.flatMap((x) => [...x.armor, ...x.acc]); };
const beatQuestGcRoll = ({ kind, spot = '', no = 1, chapter = 1, rate }, uid, rnd = Math.random) => {
  if (!beatQuestGcOn() || rnd() >= Math.min(1, rate * BEAT_QUEST_GC.dropMul)) return null;
  const forms = beatQuestGcForms(spot, no), item = forms[Math.floor(rnd() * forms.length) % forms.length], rarity = beatQuestFarmPick(beatQuestFarmRarity(kind, no), rnd);
  return beatQuestGcMake(item, rarity, Math.min(BEAT_QUEST_ARMOR_TIER_MAX, beatQuestWeaponRollTier({ chapter, boss: kind !== 'minion', no, spot }, rnd)), uid, rnd);
};
// 落ちた品を持ち物へ。武器(beatQuestFarmPut)と同じ1回の保存に入れる。どの戦いの分かは seed と step で決め、同じ戦いをもう一度受け取っても同じ品・同じ uid になる(2つに増えない)
//   いっぱいの時・袋へ書けない時(段の控えが読めない)は、伝説と、書けない時の品を gearOwed(周回の記録の項目)に残し、次に書ける時に渡す。いっぱいの時のほかの品は、かけらに替える。伝説だけは、控えの上限を超えても残す
//   { got: 見せる並び, farm: 新しい周回の記録, gear?: 書く袋, melt: かけら }。何も落ちず、渡す物も無ければ null
const BEAT_QUEST_GC_OWED_MAX = 60;
// 戦いの受け取り(39-beat-quest-farm.jsx・39-beat-quest-auto.jsx)から呼ぶ所。くじ → 持ち物。返る farm(と、ある時だけ gear)を、武器や経験値と同じ1回の更新に入れる
//   印が切・記録が読めない・何も落ちない時は、farm をそのまま返す。段の控えが読めない間は袋へ書かず、控えに残す(書けない袋を混ぜると、受け取りごと断られる)
const beatQuestGcGive = (s, farm, kinds, at) => {
  const r = beatQuestGcOn() && s.farmOk ? beatQuestGcPut(s, farm, beatQuestGcDrops(kinds, at), typeof beatQuestGcReady !== 'function' || beatQuestGcReady()) : null;
  return r || { got: [], melt: 0, farm };
};
const beatQuestGcDrops = (kinds, { spot = '', no = 1, chapter = 1, mul = 1, rateOf, seed, step = 0 }) => {
  if (!beatQuestGcOn()) return []; const rnd = beatQuestRng(((seed || 1) ^ (step + 41) * 2246822519) >>> 0), out = [];
  kinds.forEach((kind, k) => { const { rate, n = 1 } = rateOf(kind); for (let i = 0; i < n; i++) { const it = beatQuestGcRoll({ kind, spot, no, chapter, rate: rate * mul }, `bqa-d${((seed || 1) >>> 0).toString(36)}-${step}-${k}-${i}`, rnd); if (it) out.push(it); } });
  return out;
};
const beatQuestGcPut = (s, farm, drops, ready = true) => {
  if (!beatQuestGcOn() || !s.farmOk) return null; const was = beatQuestGcOwed(farm), open = ready, items = s.gear.items.slice(), owed = [], got = []; let melt = 0;
  const has = (l, uid) => l.some((x) => x && x.uid === uid), room = () => open && items.length < BEAT_QUEST_GEAR_MAX;
  for (const x of was) { const ok = x && typeof x === 'object' && beatQuestArmorUidOk(x.uid) && beatQuestGcKind(x); if (open && ok && has(items, x.uid)) continue; if (ok && room()) items.push(x); else owed.push(x); } // 読めない物は捨てずに残す
  for (const x of drops) {
    if (has(items, x.uid) || has(owed, x.uid)) got.push(x);
    else if (room()) { items.push(x); got.push(x); }
    else if (x.rarity === 'L' || (!open && owed.length < BEAT_QUEST_GC_OWED_MAX)) { owed.push(x); got.push({ ...x, later: true }); }
    else { const n = BEAT_QUEST_ARM_SHARDS[x.rarity] || 0; melt += n; got.push({ ...x, melt: n }); }
  }
  const moved = items.length > s.gear.items.length, same = JSON.stringify(owed) === JSON.stringify(was); if (!drops.length && !moved && same) return null;
  const { gearOwed: _o, ...raw } = farm.raw || {};
  return { got, melt, farm: { ...farm, shard: beatQuestMatNum(farm.shard + melt), raw: same ? farm.raw : { ...raw, ...(owed.length ? { gearOwed: owed } : {}) } }, ...(moved ? { gear: { items } } : {}) };
};
