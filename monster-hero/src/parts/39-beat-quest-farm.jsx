
// ── ビートクエスト: 新しい武器の落ち方・育て方(社長 12/24・台帳 r1223-341〜370。設計 docs/progress/beat-quest-farm-2026-12-24/FARM.md) ──
// 数字はこの表だけから読む。物語と修行で勝った時、戦いの結果と同じ1回の更新で、武器とかけらを渡す(beatQuestFarmLoot)。
//   武器の記録が読めない端末(armOk が偽)では、武器を owed に残し、読めるようになってから渡す。
// よく出る5種ずつ(追加4種が入なら6種ずつ)。4つの修行の場と第1章の話で同じ分け方。作る時の素材もこの組で決まる。第10話と第2章からは全部の種類
const BEAT_QUEST_FARM_SETS = Object.freeze({
  gate: Object.freeze(['spear', 'bell', 'axe', 'sword', 'dagger', ...(BEAT_QUEST_NEW4_ON ? ['cannon'] : [])]),
  windmill: Object.freeze(['fan', 'greatsword', 'bow', 'flute', 'baton', ...(BEAT_QUEST_NEW4_ON ? ['flag'] : [])]),
  wheat: Object.freeze(['gauntlet', 'katana', 'chakram', 'whip', 'stick', ...(BEAT_QUEST_NEW4_ON ? ['knuckle'] : [])]),
  cave: Object.freeze(['hammer', 'scythe', 'claw', 'staff', 'tome', ...(BEAT_QUEST_NEW4_ON ? ['mirror'] : [])]),
});
const BEAT_QUEST_FARM_SPOTS = Object.freeze({ c1_gate: 'gate', c1_windmill: 'windmill', c1_wheat: 'wheat', c1_cave: 'cave' });
const BEAT_QUEST_FARM_EPS = Object.freeze({ 1: 'gate', 2: 'gate', 3: 'gate', 4: 'windmill', 5: 'wheat', 6: 'wheat', 7: 'cave', 8: 'cave', 9: 'cave' });
// rate … 武器が落ちる割合 / n … 落ちる本数 / w … レア度の重み / shard … かけら。rest … 敵の種類が表に無い時に見る行
const BEAT_QUEST_FARM_DROP = Object.freeze({
  minion: Object.freeze({ rate: 0.5, n: 1, shard: 2, w: Object.freeze({ N: 60, U: 30, R: 9.3, L: 0.7 }) }),
  boss: Object.freeze({ rate: 1, n: 1, shard: 8, w: Object.freeze({ N: 0, U: 71, R: 26, L: 3 }) }),
  train: Object.freeze({ rate: 1, n: 3, shard: 25, w: Object.freeze({ N: 0, U: 67, R: 30, L: 3 }) }),
});
const BEAT_QUEST_FARM_FROM = Object.freeze({ R: 4, L: 7 }); // エピックは第4話から・伝説は第7話から。それより前の分は1つ下のレア度になる
// ── 保存: mh_beat_quest_open_farm_v1(新しいキー)。shard … 周回で拾ったかけら / owed … 武器の記録が読めなかった時の、まだ渡していない武器 ──
//   読めない・この版より新しい時は farmOk が偽。使わず、書かない。知らない項目(raw)は書く時に戻す
const BEAT_QUEST_FARM_KEY = 'mh_beat_quest_open_farm_v1';
const BEAT_QUEST_FARM_OWED_MAX = 60;
//   farmWhy … 使えない理由。read = 開き直せば読めるかもしれない(いま読めない・新しい版の記録) / broken = 中身が壊れていて、開き直しても読めない
const beatQuestFarmState = (raw, readOk = true, broken = false) => {
  const none = raw === null || raw === undefined, farmOk = readOk === true && (none || (beatQuestArmBox(raw) && raw.v === 1)), r = farmOk && !none ? raw : {};
  const farmWhy = farmOk ? '' : broken || (readOk === true && !(beatQuestArmBox(raw) && raw.v > 1)) ? 'broken' : 'read';
  return { farmOk, farmWhy, farm: { shard: beatQuestMatNum(r.shard), owed: Array.isArray(r.owed) ? r.owed : [], ...beatQuestLapState(r), raw: r } };
};
// 周回で足した項目(素材・チケット・今日の勝利など)は、中身がある時か、前から書いてあった時だけ書く
const beatQuestFarmForSave = (farm) => {
  const lap = beatQuestLapState(farm), none = beatQuestLapState(null), same = (k) => JSON.stringify(lap[k]) === JSON.stringify(none[k]);
  return { ...farm.raw, v: 1, shard: beatQuestMatNum(farm.shard), owed: farm.owed, ...Object.fromEntries(BEAT_QUEST_LAP_KEYS.filter((k) => !same(k) || (farm.raw && k in farm.raw)).map((k) => [k, lap[k]])) };
};
// ── 防具とアクセの凸の数(周回の記録の項目 gearDup { 品の uid: 凸 }) ──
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
// ── 袋に入りきらない品(121個目から) ──
// 前の版は、装備の袋を120個までしか読まず、書く時に残りを落とす。袋には120個までを書き、残りは周回の記録の項目 gearMore [{ at, it }] に置く(前の版は、知らない項目を残して書き戻す)
//   at … 手に入れた順に並べた時の場所。it … 袋と同じ形の品。袋と両方に有る時は、袋の品だけを使う
//   着けている品は袋の側に置く(前の版で開いても、外れて見えない)。この版で読めない行は、そのまま残す
const BEAT_QUEST_GEAR_MAIN = 120;
const beatQuestGearMoreRows = (farm) => { const d = farm && farm.raw && farm.raw.gearMore; return Array.isArray(d) ? d : []; };
const beatQuestGearJoin = (gear, rows, asBag = false) => { // asBag … 袋の形(from つき)で並べる
  if (!rows.length) return gear; const main = gear.items, have = new Set(main.map((x) => x.uid)), at = new Map(rows.map((r) => [r && r.it && r.it.uid, r]));
  const add = beatQuestNormalizeGear({ items: rows.map((r) => r && r.it) }).items.filter((x) => !have.has(x.uid)).slice(0, Math.max(0, BEAT_QUEST_GEAR_READ_MAX - main.length))
    .map((x) => ({ x: asBag ? { ...x, from: 'quest' } : x, at: Number(at.get(x.uid).at) || 0 })).sort((a, b) => a.at - b.at);
  if (!add.length) return gear; const items = [];
  for (let m = 0, k = 0; m < main.length || k < add.length;) items.push(k < add.length && (m >= main.length || add[k].at <= items.length) ? add[k++].x : main[m++]);
  return { ...gear, items };
};
const beatQuestGearUidsIn = (v, out = []) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach((x) => beatQuestGearUidsIn(x, out)); return out; };
// 着け方の書き換えで、袋の外の品を着けるか(その時は、袋の側へ入れ替える)
const beatQuestGearWornOut = (s, patch) => { const rows = beatQuestGearMoreRows(s.farm); if (!rows.length || !s.farmOk || !(patch.loadout || patch.storyEquipRaw)) return false; const on = new Set(beatQuestGearUidsIn([patch.loadout, patch.storyEquipRaw])); return rows.some((r) => r && r.it && on.has(r.it.uid)); };
// 書く前: patch.gear(持っている品の全部)を、袋と周回の記録へ分ける。c … 今の袋。canMove … 品を動かしてよいか(段の控えが読めない間は動かさない)。置く所が無い時は null
const beatQuestGearSplit = (s, patch, c, canMove) => {
  const farm = patch.farm || s.farm, rows = beatQuestGearMoreRows(farm), all = patch.gear.items; if (!rows.length && all.length <= BEAT_QUEST_GEAR_MAIN) return patch;
  const was = new Set(c.gear.items.map((x) => x.uid)), by = new Map(all.map((x) => [x.uid, x])), out = new Set(rows.map((r) => r && r.it && r.it.uid).filter((u) => !was.has(u)));
  let main;
  if (canMove && s.farmOk) {
    main = new Set(); const worn = beatQuestGearUidsIn([patch.loadout, c.loadout, patch.storyEquipRaw || s.storyEquipRaw, [...(s.slotWorn && s.slotWorn.gear ? s.slotWorn.gear.owners.keys() : [])]]);
    for (const uid of [...worn, ...all.map((x) => x.uid).filter((u) => was.has(u)), ...by.keys()]) { if (main.size >= BEAT_QUEST_GEAR_MAIN) break; if (by.has(uid)) main.add(uid); }
  } else { main = new Set([...by.keys()].filter((u) => !out.has(u))); if (main.size > BEAT_QUEST_GEAR_MAIN && [...main].some((u) => !was.has(u))) return null; }
  const known = new Set([...was, ...s.gear.items.map((x) => x.uid)]), more = [...rows.filter((r) => !(r && r.it && known.has(r.it.uid))), ...all.flatMap((it, at) => (main.has(it.uid) ? [] : [{ at, it }]))];
  const next = { ...patch, gear: { ...patch.gear, items: all.filter((x) => main.has(x.uid)) } }; if (JSON.stringify(more) === JSON.stringify(rows)) return next;
  if (!s.farmOk) return null; const { gearMore: _m, ...raw } = farm.raw || {};
  return { ...next, farm: { ...farm, raw: { ...raw, ...(more.length ? { gearMore: more } : {}) } } };
};
// 持ち物({ items })を本当の数にする(袋の外に置いた品も並べる)。周回の記録が読めない間(ok が偽)は、控えの数のまま・袋の品だけ。中身が同じなら前と同じ物を返す(画面が毎回描き直さないように)
const BEAT_QUEST_GEAR_LIFTED = new WeakMap();
const beatQuestGearLift = (gear, farm, ok = true, asBag = false) => {
  if (!gear || !Array.isArray(gear.items) || !ok) return gear; const plus = beatQuestGearPlusRows(farm), dup = beatQuestGcDups(farm), rows = beatQuestGearMoreRows(farm), more = rows.length ? rows : null, was = BEAT_QUEST_GEAR_LIFTED.get(gear);
  if (was && was.plus === plus && was.dup === dup && was.more === more) return was.out; const joined = beatQuestGearJoin(gear, rows, asBag), items = joined.items.map((it) => beatQuestGearTrue(it, farm)), out = joined !== gear || items.some((x, i) => x !== gear.items[i]) ? { ...gear, items } : gear;
  BEAT_QUEST_GEAR_LIFTED.set(gear, { plus, dup, more, out }); return out;
};
// 今の袋(5枠の付け方つき)を、本当の数で。袋を直に読む画面と戦いは、ここを通す
const BEAT_QUEST_BAG_LIFTED = new WeakMap();
const beatQuestBagNow = (s) => {
  const c = typeof BEAT_QUEST_GEAR_BAG !== 'undefined' ? BEAT_QUEST_GEAR_BAG.get() : null; if (!c || !c.gear || !s) return c;
  const gear = beatQuestGearLift(c.gear, s.farm, s.farmOk, true), was = BEAT_QUEST_BAG_LIFTED.get(c); if (gear === c.gear) return c; if (was && was.gear === gear) return was; const out = { ...c, gear }; BEAT_QUEST_BAG_LIFTED.set(c, out); return out;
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
// ── かけらの合計と支払い ── 払う所(作る・強化・能力の選び直し・刻印)は、どれも beatQuestShardPay を通す
//   合計 = 装備の袋 + 周回で拾った分(shard) − 袋から使った分(bagUsed)。払う時は袋を書かず、周回の記録だけを変える。
//   武器や能力と同じ1回のまとめ書きに入るので、途中で落ちても、払っただけ・もらっただけにはならない
const beatQuestShardTotal = (s) => beatQuestMatNum(beatQuestMatNum(s.mats && s.mats.shard) + (s.farmOk ? s.farm.shard - (s.farm.bagUsed || 0) : 0));
const beatQuestShardView = (s) => (s.farmOk && (s.farm.shard || s.farm.bagUsed) ? { ...s, mats: { ...s.mats, shard: beatQuestShardTotal(s) } } : s);
// cost を払った後の周回の記録。足りない・記録が読めない時は null
const beatQuestShardPay = (s, cost, farm = s.farm) => {
  if (!s.farmOk || !Number.isFinite(cost) || cost < 0 || beatQuestShardTotal(s) < cost) return null;
  const left = farm.shard - (farm.bagUsed || 0) - cost; return { ...farm, shard: Math.max(0, left), bagUsed: Math.max(0, -left) };
};
// 合計で計算した変更(patch.mats)を、袋の分と周回の分に分ける。装備(gear)は袋と同じ書き込みなので、その時だけ袋から先に払う
const beatQuestShardSplit = (s, patch) => {
  if (!patch || !patch.mats) return patch;
  if (!s.farmOk) return patch.mats.shard < beatQuestMatNum(s.mats.shard) ? null : patch; // 周回の記録が読めない間は、使った数が分からないので払わない(もらう分は袋へ入る)
  const diff = patch.mats.shard - beatQuestShardTotal(s), have = beatQuestMatNum(s.mats.shard), { mats, ...rest } = patch;
  const fromBag = diff < 0 && patch.gear ? Math.min(have, -diff) : 0, cost = diff < 0 ? -diff - fromBag : 0, farm = cost ? beatQuestShardPay({ ...s, mats: { ...s.mats, shard: have - fromBag } }, cost, patch.farm || s.farm) : null;
  if (cost && !farm) return null;
  const bag = beatQuestMatNum(have + Math.max(0, diff) - fromBag), same = bag === s.mats.shard && ['stone', 'soul', 'keeper'].every((k) => mats[k] === s.mats[k]); // 袋が変わらなければ袋へは書かない
  return { ...rest, ...(same ? {} : { mats: { ...mats, shard: bag } }), ...(farm ? { farm } : {}) };
};
const beatQuestFarmRow = (kind) => (kind === 'train' || kind === 'minion' ? BEAT_QUEST_FARM_DROP[kind] : BEAT_QUEST_FARM_DROP.boss); // エリートとミミックは山場と同じ
// 出るレア度の割合(合計1)。画面の表と抽選で、同じこれを使う
const beatQuestFarmRarity = (kind, no) => {
  const w = { ...beatQuestFarmRow(kind).w }; if (no < BEAT_QUEST_FARM_FROM.L) { w.R += w.L; w.L = 0; } if (no < BEAT_QUEST_FARM_FROM.R) { w.U += w.R; w.R = 0; }
  const sum = w.N + w.U + w.R + w.L; return { N: w.N / sum, U: w.U / sum, R: w.R / sum, L: w.L / sum };
};
const beatQuestFarmPick = (w, rnd) => { let r = rnd(); for (const k of ['N', 'U', 'R', 'L']) { r -= w[k]; if (r < 0) return k; } return w.L ? 'L' : w.R ? 'R' : 'U'; };
// その場所で出る種類。spot … 修行の場の id / no … 話の番号
// axe … 斧も出すか。斧は、第3話で村長からもらった後から(r1226-305)
const beatQuestFarmAxeOk = (s) => !!(s && s.arms && Array.isArray(s.arms.gifts) && s.arms.gifts.includes('3:axe'));
const beatQuestFarmForms = (spot, no, axe = true) => { const k = spot ? BEAT_QUEST_FARM_SPOTS[spot] : BEAT_QUEST_FARM_EPS[no]; return (k ? BEAT_QUEST_FARM_SETS[k] : Object.values(BEAT_QUEST_FARM_SETS).flat()).filter((f) => beatQuestTrialFormOk(f) && (axe || f !== 'axe')); }; // 体験版は、使える子のいない種類を出さない
// 落ちる武器1本ぶんのくじ(種類・レア度・装備ランク)。装備ランクとレア度は別々に引く(レア度で装備ランクの下限は付けない・r1226-305)。usable … 隊のだれかが使える種類。10回に7回は、その中から選ぶ(r1223-449)
const beatQuestFarmArm = ({ kind, spot = '', no = 1, chapter = 1, owned = [], usable = null, axe = true }, rnd = Math.random) => {
  const all = beatQuestFarmForms(spot, no, axe), fit = usable ? all.filter((f) => usable.includes(f)) : all, forms = fit.length && fit.length < all.length && rnd() < BEAT_QUEST_ARM_USABLE_RATE ? fit : all, have = new Set(owned), fresh = forms.filter((f) => !have.has(f)), pool = fresh.length && rnd() < 0.5 ? fresh : forms, form = pool[Math.floor(rnd() * pool.length) % pool.length], rarity = beatQuestFarmPick(beatQuestFarmRarity(kind, no), rnd);
  return { form, rarity, tier: beatQuestWeaponTierClamp(form, Math.min(beatQuestWeaponRollTier({ chapter, boss: kind !== 'minion', no, spot }, rnd), rarity === 'L' && chapter === 2 ? 4 : Infinity)) /* 第2章は、伝説でも技ランク3まで(社長 r1226-533) */, ...beatQuestArmLineRoll(form, rnd) };
};
// 1戦ぶんの抽選。owned … 今持っている種類(候補の半分は、まだ持っていない種類から選ぶ)
const beatQuestFarmRoll = ({ kind, spot = '', no = 1, chapter = 1, owned = [], usable = null, axe = true }, rnd = Math.random) => {
  const D = beatQuestFarmRow(kind), have = owned.slice(), out = [];
  for (let i = 0; i < D.n; i++) {
    if (D.rate < 1 && rnd() >= D.rate) continue;
    const w = beatQuestFarmArm({ kind, spot, no, chapter, owned: have, usable, axe }, rnd); have.push(w.form); out.push(w);
  }
  return { arms: out, shard: D.shard };
};
// 拾った・作った武器に、運で刻印を付ける(39-beat-quest-arm-insc.jsx。印が切の間は、そのまま)
const beatQuestArmDress = (w) => (typeof beatQuestAiDress === 'function' ? beatQuestAiDress(w) : w);
// 防具とアクセの分(39-beat-quest-gear-craft.jsx)。武器のくじとは別に引くので、武器の出方は変わらない
const beatQuestGearGive = (s, farm, kinds, at) => (typeof beatQuestGcGive === 'function' ? beatQuestGcGive(s, farm, kinds, at) : { got: [], melt: 0, farm });
// 落ちた武器を持ち物へ。いっぱいの時、伝説は箱のうしろ(keep)に残し、ほかはかけら(melt)に替える。武器の記録が読めない時は控え(owed)へ
//   { got: 見せる並び, arms: 書く中身か null, owed, melt }。前に渡せなかった武器があれば、先に入れる
const beatQuestFarmPut = (s, farm, drops, uidOf = (i) => `a${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}${i}`) => {
  const got = [], items = s.arms.items.slice(), keep = s.arms.keep.slice(), owed = farm.owed.slice(); let melt = 0;
  if (s.armOk && s.farmOk) for (let i = 0; i < owed.length && items.length < BEAT_QUEST_WEAPON_BAG_MAX;) {
    const w = beatQuestNormalizeArm(owed[i]);
    // 印を切った間に読めなくなった武器は、また読めるまで控えに残して次の1本へ。
    if (!w && owed[i] && typeof owed[i].form === 'string' && !Object.hasOwn(BEAT_QUEST_WEAPON_FORM_BY_ID, owed[i].form)) { i++; continue; }
    owed.splice(i, 1);
    if (w && !items.some((x) => x.uid === w.uid)) items.push(w);
  }
  for (const x of drops) {
    const w = beatQuestArmDress({ uid: uidOf(got.length), ...x, plus: 0, dup: 0, ...(x.rarity === 'L' ? { lock: true } : {}), isNew: true });
    if (!s.armOk) { if (s.farmOk && owed.length < BEAT_QUEST_FARM_OWED_MAX) { owed.push(w); got.push({ ...w, later: true }); } } else if (items.length < BEAT_QUEST_WEAPON_BAG_MAX) { items.push(w); got.push(w); } else if (x.rarity === 'L') { keep.push(w); got.push({ ...w, later: true }); } else { melt += BEAT_QUEST_ARM_SHARDS[x.rarity]; got.push({ ...w, melt: BEAT_QUEST_ARM_SHARDS[x.rarity] }); }
  }
  return { got, owed, melt, arms: s.armOk && (items.length > s.arms.items.length || keep.length > s.arms.keep.length) ? { ...s.arms, items, keep } : null };
};
// 勝った戦いの更新(beatQuestTurnResolve の patch)へ、落ちた物を足す。同じ戦いで2回は渡さない(run.farmStep)
const beatQuestFarmLoot = (s, patch, uidOf) => {
  const b = patch && patch.battle, run = b && b.run;
  if (!run || !(b.armed || !s.armOk) || b.over !== 'win' || run.nextPhase || run.settled !== run.step || run.farmStep === run.step || !(run.story || run.train)) return patch;
  if (run.mugen || (typeof beatQuestNoGear === 'function' && beatQuestNoGear())) return patch;
  const no = beatQuestAdventureRewardLv(run) || 1, chapter = Math.min(run.ch || 1, Math.ceil(no / 10)), rnd = beatQuestRng(((run.seed || 1) ^ (run.step + 23) * 2654435761) >>> 0);
  const kinds = run.train ? ['train'] : run.replayPlan ? run.replayPlan.map((f) => f.kind) : [b.foe.kind], owned = s.arms.items.map((w) => w.form), usable = beatQuestArmUsable(beatQuestFieldParty(s.party, s.starter).members);
  const first = s.armOk && !s.arms.items.length && !s.arms.gifts.length; // 初めの武器は、お話の場面で受け取る(第1話の1・2戦目で先に落とさない)
  let shard = 0; const drops = [];
  for (const kind of kinds) { const r = beatQuestFarmRoll({ kind, spot: run.train || '', no, chapter, owned: [...owned, ...drops.map((x) => x.form)], usable, axe: beatQuestFarmAxeOk(s) }, rnd); shard += r.shard; if (!first) drops.push(...r.arms); }
  const put = beatQuestFarmPut(s, s.farm, drops, uidOf); shard += put.melt;
  // 素材。武器のくじの後に引く(武器の出方は変えない)
  let mats = {};
  if ((beatQuestPortEpisode(run.story) || beatQuestIslandNo(run.story)) && !run.train) {
    // 初勝利の時だけ手下2つ・ボス1つをまとめて受け取る。道中の抽選と重ねない。
    if (run.firstClear && run.ended && b.foe.kind === 'boss') mats = beatQuestMatsRoll('', no, 2, 1, rnd);
  } else {
    for (const kind of kinds) mats = beatQuestMatsAdd(mats, run.train ? beatQuestMatsRoll(run.train, no, BEAT_QUEST_TRAIN_MATS.mat, BEAT_QUEST_TRAIN_MATS.loot, rnd) : beatQuestMatsRoll('', no, kind === 'boss' ? 0 : BEAT_QUEST_LAP_DROP.minion.mat, kind === 'boss' ? 1 : 0, rnd));
  }
  const shared = run.train && s.farmOk && patch.last ? beatQuestSharedOf(patch.last.exp) : 0; // 修行の場でも、1体分と同じ量が共有経験値にたまる(r1223-406)
  const gc = beatQuestGearGive(patch.gear ? { ...s, gear: patch.gear } : s, s.farm, kinds, { spot: run.train || '', no, chapter, seed: run.seed, step: run.step, rateOf: beatQuestFarmRow });
  return { ...patch, ...(gc.gear ? { gear: gc.gear } : {}), battle: { ...b, run: { ...run, ...(shared ? { farmExp: shared } : {}), farmStep: run.step, farmGot: [...(run.farmGot || []), ...put.got, ...gc.got], farmShard: (run.farmShard || 0) + (s.farmOk ? shard + gc.melt : 0), ...(s.farmOk ? { farmMats: beatQuestMatsAdd(run.farmMats, mats) } : { farmBad: true }) } },
    ...(s.farmOk ? { farm: { ...gc.farm, shard: beatQuestMatNum(gc.farm.shard + shard), owed: put.owed, mats: beatQuestMatsAdd(s.farm.mats, mats), exp: beatQuestLapNum(s.farm.exp + shared) } } : {}), ...(put.arms ? { arms: put.arms } : {}) };
};

// ── 育てる ──
// 開く話(終えたら使える)。強化は第3話、限界突破は第7話、刻印を移すのは第9話
const BEAT_QUEST_FARM_OPEN = Object.freeze({ plus: 3, dup: 7, insc: 9 });
const beatQuestFarmOpen = (story, id) => !!(story && Array.isArray(story.cleared) && story.cleared.includes(BEAT_QUEST_FARM_OPEN[id]));
const beatQuestArmPlusMax = (w) => beatQuestLimitTop(w.rarity, w.dup); // 強化できる上限。これより上に育ててある武器も、その数のまま使える
// 強化を1回(失敗しない・社長 r1226-950)。{ arms, mats, result } か、できない時 null(上限・かけら不足・無い武器)
const beatQuestArmEnhance = (arms, mats, uid) => {
  const w = arms.items.find((x) => x.uid === uid); if (!w || w.plus >= beatQuestArmPlusMax(w)) return null;
  const cost = beatQuestWeaponForgeCost(w.plus), have = beatQuestMatNum(mats && mats.shard); if (have < cost) return null;
  return { arms: { ...arms, items: arms.items.map((x) => (x === w ? { ...w, plus: w.plus + 1 } : x)) }, mats: { ...mats, shard: have - cost }, result: 'ok' };
};
// 同じ種類の武器を [{ x, why }] で。使える物が先。その中は、凸の少ない・レア度の低い・強化の少ない物が先
const beatQuestArmMats = (arms, wield, w) => {
  const order = Object.keys(BEAT_QUEST_ARM_GROW.rarity);
  return w ? arms.items.filter((x) => x !== w && x.form === w.form && !x.uniq).map((x) => ({ x, why: beatQuestArmMatNo(wield, w, x) })).sort((a, b) => !!a.why - !!b.why || a.x.dup - b.x.dup || order.indexOf(a.x.rarity) - order.indexOf(b.x.rarity) || a.x.plus - b.x.plus) : [];
};
const beatQuestArmFodder = (arms, wield, w) => beatQuestArmMats(arms, wield, w).filter((m) => !m.why).map((m) => m.x);
