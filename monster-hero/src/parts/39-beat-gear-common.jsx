// ==================== 共通の装備(ビートクエストにまとめる ①・台帳 r1213-001 追記34・38) ====================
// 案: docs/progress/beat-quest-design-2026-12-11/MERGE-DUNGEON-PLAN.md(§1 枠・§2 2つの顔・§3 上限・§4 写し)
// ダンジョン(公開中)とビートクエスト(公開の印の中)の装備を1つの持ち物にまとめる。ここは計算と写しだけ(画面を持たない)。
// **今の保存キーは消さない・書き換えない**。新しいキーへ一度だけ写し、写し終えた印があれば二度と写さない。
//   古いキー: mh_rhythm_dungeon_gear_v1・_loadout_v1・_collection_v1 / mh_beat_quest_gear_v1・_loadout_v1・_gear_book_v1・_mats_v1(読むだけ)
//   新しいキー: mh_gear_common_v1(持ち物と素材)・mh_gear_common_loadout_v1(付け方)・mh_gear_common_book_v1(図鑑)・mh_gear_common_migrated_v1(写し終えた印)
// 使い始めるのは、まとめた形を出すとき(公開の印 BEAT_QUEST_RELEASE か見る印)。それまで公開中のダンジョンは今のキーのまま動く。

const BEAT_GEAR_COMMON_KEY = 'mh_gear_common_v1';
const BEAT_GEAR_COMMON_LOADOUT_KEY = 'mh_gear_common_loadout_v1';
const BEAT_GEAR_COMMON_CODEX_KEY = 'mh_gear_common_book_v1';
const BEAT_GEAR_COMMON_MIGRATED_KEY = 'mh_gear_common_migrated_v1';
// 旧版も残せる実体(uid/土台/装着/素材)と、新しい段・レア度・鍛冶の情報を分ける。
// 新しい情報は、ビートクエスト専用の袋(mh_beat_quest_bag_*_v2・80-screen-rhythm-dungeon.jsx)の更新印と一緒に、この1キーだけに控える
//   (ミハリの指摘 a・12/17: 控えは専用の袋の側に付ける。ダンジョンの共通の袋 mh_gear_common_* は控えを読まない・書かない・投げない)。
//   段を知らない版が袋を保存し直しても、ここは捨てない
const BEAT_QUEST_ARMOR_META_KEY = 'mh_beat_quest_open_bag_armor_v2';
// 写す元(名前は本体の定数と同じ。並びの順で先に読まれても困らないよう、ここでも字で持つ。検査が本体の定数と同じかを見張る)
const BEAT_GEAR_OLD_KEYS = Object.freeze({
  dGear: 'mh_rhythm_dungeon_gear_v1', dLoadout: 'mh_rhythm_dungeon_loadout_v1', dCodex: 'mh_rhythm_dungeon_collection_v1', dRun: 'mh_rhythm_dungeon_run_v1',
  qGear: 'mh_beat_quest_gear_v1', qLoadout: 'mh_beat_quest_loadout_v1', qCodex: 'mh_beat_quest_gear_book_v1', qMats: 'mh_beat_quest_mats_v1',
});

// まとめた形を使うか(公開の印・見る印)。beatQuestOpen は 80-screen-rhythm-quest.jsx(画面の部品)にある
const beatGearCommonOn = () => typeof beatQuestOpen === 'function' && beatQuestOpen() === true;

// ── 枠(§1): 共通の5枠。戦い(物語・今週のボス)は5枠すべて、演奏(ダンジョン・無限回廊)は腕・胸・お守りの3枠 ──
const BEAT_GEAR_SLOTS = Object.freeze([
  Object.freeze({ id: 'weapon', name: '武器', battle: true, play: false }),
  Object.freeze({ id: 'arm', name: '腕', battle: true, play: true }),
  Object.freeze({ id: 'chest', name: '胸', battle: true, play: true }),
  Object.freeze({ id: 'charm', name: 'お守り', battle: true, play: true }),
  Object.freeze({ id: 'inst', name: '楽器', battle: true, play: false }),
]);
const BEAT_GEAR_SLOT_IDS = Object.freeze(BEAT_GEAR_SLOTS.map((s) => s.id));
const BEAT_GEAR_PLAY_SLOTS = Object.freeze(['arm', 'chest', 'charm']);
// ビートクエストの土台の行き先(今の4枠の「飾り」を腕・胸・お守りへ分ける・盾と胸飾りは胸へ)。書いていない物は今の枠のまま
//   誰でも持てる武器3品(木の剣・連打の手甲・太鼓のばち)は腕へ(台帳 r1213-001・武器は全部血統の物)。土台の表の slot と保存は変えない(読み替えだけ)
const BEAT_GEAR_QUEST_SLOT_MOVE = Object.freeze({
  gamble_ring: 'arm', mu_horn: 'charm', cursed_mask: 'chest', heavy_shield: 'chest', stone_pendant: 'chest',
  plain_sword: 'arm', combo_gauntlet: 'arm', drum_stick: 'arm',
  // 物語と修行で拾う防具・飾りは、旧4枠で読んでも共通5枠では正しい部位に付ける。
  ribbon: 'arm', wood_bangle: 'arm',
  wood_shield: 'chest', leather_vest: 'chest', traveler_scarf: 'chest', sailor_vest: 'chest', reef_shield: 'chest',
});
// 防具の絵の形(社長 12/17 OK・docs/progress/beat-quest-armor-forms-2026-12-17/README.md)。各枠5つの形。
//   絵は「枠 × 形 × レア度」で引く(品ごとに絵を持たない)。保存と品の id は変えない(表で読み替えるだけ)
const BEAT_QUEST_ARMOR_FORMS = Object.freeze({
  arm: Object.freeze(['gauntlet', 'bangle', 'ring', 'band', 'tool']),
  chest: Object.freeze(['shield', 'vest', 'mantle', 'pendant', 'mask']),
  charm: Object.freeze(['pouch', 'flower', 'jewel', 'horn', 'nut']),
  inst: Object.freeze(['bell', 'staff', 'feather', 'gear', 'drum']),
});
// 品 → 形(枠は beatGearSlotOf の行き先)。新しい品を足すときはここに1行足す(beat-quest-equip-flat-check.js が見張る)
const BEAT_QUEST_ARMOR_FORM_OF = Object.freeze({
  plain_sword: 'tool', combo_gauntlet: 'gauntlet', drum_stick: 'tool', gamble_ring: 'ring', ribbon: 'band', wood_bangle: 'bangle',
  heavy_shield: 'shield', stone_pendant: 'pendant', cursed_mask: 'mask',
  wood_shield: 'shield', reef_shield: 'shield', leather_vest: 'vest', sailor_vest: 'vest', traveler_scarf: 'mantle',
  plain_charm: 'pouch', heal_flower: 'flower', mu_horn: 'horn',
  bell_charm: 'pouch', feather_charm: 'pouch', moon_charm: 'pouch', flower_crown: 'flower', earring: 'jewel', star_brooch: 'jewel', acorn_charm: 'nut',
  twin_bell: 'bell', hold_staff: 'staff', flick_wing: 'feather', metronome: 'gear',
});
// 付ける枠の形とは別の絵を使う品(r1226-295)。武器の名前と絵だった「太鼓のばち」は、小太鼓の飾りにした
const BEAT_QUEST_ARMOR_ART_FROM = Object.freeze({ drum_stick: 'inst-drum', plain_sword: 'arm-armband', combo_gauntlet: 'arm-fingerless', twin_bell: 'inst-twinbell', bell_charm: 'inst-bell', hold_staff: 'inst-fork', feather_charm: 'charm-feathercharm', heavy_shield: 'chest-towershield' });
const BEAT_QUEST_ARMOR_ART_TOP = Object.freeze({ 'arm-armband': 4, 'arm-fingerless': 4, 'inst-twinbell': 4, 'inst-fork': 4, 'charm-feathercharm': 4, 'chest-towershield': 4 }); // Ⅴから上の絵がまだ無い物(ぽっけの新しい絵・r1226-298)。上の位も、ここまでの絵で出す
// 1品の絵の置き場所(images/beat-quest-armor/<枠>-<形>-<位>.webp・形 × 位・台帳 r1217-009)。形の無い物は ''(今の絵のまま)。
//   位 Ⅰ〜Ⅳ は -N・-U・-R・-L(前のレア度の4枚)、Ⅴ〜ⅩⅣ は -t05〜-t14(Ⅺ〜ⅩⅣ は 12/19)。画面は 39-beat-quest-gear-ui.jsx の bqgArmorArt(同じ並び)
const beatQuestArmorArtOf = (it) => {
  const b = beatGearBaseOf(it); if (!b || it.from === 'dungeon') return '';
  const form = BEAT_QUEST_ARMOR_FORM_OF[b.id], slot = beatGearSlotOf(it);
  if (!form || !BEAT_QUEST_ARMOR_FORMS[slot] || !BEAT_QUEST_ARMOR_FORMS[slot].includes(form)) return '';
  const key = BEAT_QUEST_ARMOR_ART_FROM[b.id] || `${slot}-${form}`, rank = Math.min(BEAT_QUEST_ARMOR_ART_TOP[key] || 14, (typeof beatQuestGearArtRankOf === 'function' ? beatQuestGearArtRankOf(it) : 0) || 1);
  return `images/beat-quest-armor/${key}-${rank <= 4 ? 'NURL'[rank - 1] : `t${String(Math.min(14, rank)).padStart(2, '0')}`}.webp`;
};
// レア度(§2・Q5): id は今のまま(保存を壊さない)。名前と色はビートクエストの4段にそろえる(ダンジョンの「めずらしい」は「レア」、「レア」は「エピック」と出る)
const BEAT_GEAR_RARITIES = Object.freeze([
  Object.freeze({ id: 'N', name: 'ふつう', color: '#e2e8f0' }), Object.freeze({ id: 'U', name: 'レア', color: '#60a5fa' }),
  Object.freeze({ id: 'R', name: 'エピック', color: '#c084fc' }), Object.freeze({ id: 'L', name: '伝説', color: '#fb923c' }),
]);
const BEAT_GEAR_RARITY_BY_ID = Object.freeze(Object.fromEntries(BEAT_GEAR_RARITIES.map((r) => [r.id, r])));
const BEAT_GEAR_RARITY_IDX = Object.freeze({ N: 0, U: 1, R: 2, L: 3 });

const BEAT_GEAR_BAG_MAX = 120;        // 60 + 60(今の両方の持ち物がそのまま入る)。ビートクエストの121個目からは、袋でなく周回の記録に置く(39-beat-quest-farm.jsx の beatQuestGearSplit)
const BEAT_GEAR_BAG_READ_MAX = 2000;  // 読んでよい数。受け取ってよい数(上)とは別にする: 多く入った記録を開いても、超えた分を捨てない・隠さない
const BEAT_GEAR_PLUS_MAX = 10;        // 鍛える上限を +10 にそろえる(ダンジョンの +p は +2p として読む・Q3)
const BEAT_GEAR_MAT_MAX = 9999999;
const BEAT_GEAR_UID_RE = /^[\w-]{1,40}$/;

// 土台を引く(どちらの表か)
const beatGearBaseOf = (it) => {
  if (!it) return null;
  if (it.from === 'dungeon') return typeof RHYTHM_DUNGEON_GEAR_BY_ID !== 'undefined' ? RHYTHM_DUNGEON_GEAR_BY_ID[it.base] || null : null;
  if (it.from === 'quest') return typeof BEAT_QUEST_GEAR_BY_ID !== 'undefined' ? BEAT_QUEST_GEAR_BY_ID[it.base] || null : null;
  return null;
};
// 1品の枠(共通の5枠)
const beatGearSlotOf = (it) => {
  const b = beatGearBaseOf(it); if (!b) return null;
  if (it.from === 'quest') return BEAT_GEAR_QUEST_SLOT_MOVE[b.id] || b.slot;
  return b.slot; // ダンジョンは腕・胸・お守りのまま
};

// ── 2つの顔(§2) ──
// ダンジョンで生まれた物に足す「戦いの顔」(%)。枠 × レア度 [ふつう, レア, エピック, 伝説]
const BEAT_GEAR_BATTLE_FACE = Object.freeze({
  arm: Object.freeze({ fx: 'atk', label: '攻撃', v: Object.freeze([3, 4, 5, 6]) }),
  chest: Object.freeze({ fx: 'hp', label: '体力', v: Object.freeze([4, 5, 6, 8]) }),
  charm: Object.freeze({ fx: 'guardUp', label: '守り', v: Object.freeze([2, 3, 4, 5]) }),
});
// ダンジョンの装備に備わる、ビートクエストでだけ効く固定値(上の割合と両方を足す)。
// 演奏のライフや特殊効果と別の値。強化・★は固定値に掛けず、保存もしない。
const BEAT_GEAR_DUNGEON_BATTLE_FLAT = Object.freeze({
  mochi_band: Object.freeze({ hpFlat: 30, defFlat: 4 }),
  suezo_lens: Object.freeze({ hpFlat: 42, defFlat: 12 }),
  ham_pouch: Object.freeze({ hpFlat: 24 }),
  oboro_leaf: Object.freeze({ defFlat: 10 }),
  tiger_claw: Object.freeze({ atkFlat: 20 }),
  pixie_feather: Object.freeze({ hpFlat: 55, defFlat: 14 }),
  mia_score: Object.freeze({ hpFlat: 36 }),
  golem_plate: Object.freeze({ hpFlat: 65, defFlat: 24 }),
  zan_guard: Object.freeze({ atkFlat: 20, defFlat: 12 }),
  monol_mirror: Object.freeze({ defFlat: 24 }),
  guard_crown: Object.freeze({ hpFlat: 80, defFlat: 28 }),
  green_shard: Object.freeze({ atkFlat: 18, hpFlat: 18 }),
  charm_mua: Object.freeze({ hpFlat: 44 }),
  charm_kiki: Object.freeze({ atkFlat: 22 }),
  charm_momosuke: Object.freeze({ hpFlat: 34, defFlat: 8 }),
  charm_atsu: Object.freeze({ defFlat: 22 }),
  // ききのリボン(r1217-008): ビートクエストの同じ名前の品と同じ攻撃(固定)
  kiki_ribbon_n: Object.freeze({ atkFlat: 6 }), kiki_ribbon_u: Object.freeze({ atkFlat: 8 }), kiki_ribbon_r: Object.freeze({ atkFlat: 10 }), kiki_ribbon_l: Object.freeze({ atkFlat: 12 }),
});
// ビートクエストで生まれた物に足す「演奏の顔」。武器と楽器は演奏の顔を持たない
const BEAT_GEAR_PLAY_FACE = Object.freeze({
  arm: Object.freeze({ fx: 'score', v: Object.freeze([1, 1, 2, 3]), label: (v) => `点数 +${v}%` }),
  chest: Object.freeze({ fx: 'life', v: Object.freeze([30, 45, 60, 80]), label: (v) => `最大ライフ +${v}` }),
  charm: Object.freeze({ fx: 'heal', v: Object.freeze([10, 15, 20, 30]), label: (v) => `階ごとに回復 +${v}` }),
});
// 演奏の顔の鍛え: 1段 +5%(+10 で +50% = 今のダンジョンの +5 × 10% と同じ)
const beatGearPlayPlusMul = (plus) => 1 + 0.05 * Math.max(0, Math.min(BEAT_GEAR_PLUS_MAX, Math.floor(Number(plus) || 0)));
// 戦いの顔の割合は +1 ごとに元の5%、+10 でも1.5倍まで。演奏の顔は別に数える。
const beatGearBattlePlusMul = (plus) => 1 + 0.05 * Math.max(0, Math.min(BEAT_GEAR_PLUS_MAX, Math.floor(Number(plus) || 0)));
const BEAT_GEAR_PLAY_SCALE = Object.freeze(['life', 'drop', 'claw', 'marvHeal', 'chainHeal']); // ダンジョンの決まった効果で鍛えて伸びる物(今の rhythmDungeonGearStats と同じ)

// 1品の戦いの顔(ビートクエストの効き目の形 { atk, hp, guardUp, ... })。武器・楽器を含む
const beatGearBattleFx = (it, grow) => { // grow … ビートクエスト生まれの物の伸びの表(無ければ今の伸び)
  const b = beatGearBaseOf(it); if (!b) return {};
  if (it.from === 'quest') return typeof beatQuestItemFx === 'function' ? beatQuestItemFx(it, grow) : {};
  const face = BEAT_GEAR_BATTLE_FACE[beatGearSlotOf(it)]; if (!face) return {};
  const v = face.v[BEAT_GEAR_RARITY_IDX[it.rarity] || 0];
  return { ...BEAT_GEAR_DUNGEON_BATTLE_FLAT[b.id], [face.fx]: Math.round((v / 100) * beatGearBattlePlusMul(it.plus) * 1000) / 1000 };
};
// 隊員1体の、共通の5枠の戦いの効き目(段2後半)。c … 共通の持ち物と付け方(beatGearNormalize と付け方の形)。
//   noWeapon … 専用武器を持っているとき(武器の枠の物は効かない)。重ねると足す物は BEAT_QUEST_FX_SUM_KEYS、ほかは付けた物の値。
//   組(セット)はビートクエスト生まれの物の土台で数える(今の beatQuestGearFx と同じ数字)
// 物語・修行専用。戦う相手の数字、装備の元の枠・ID、今週のボス・ビートダンジョンは変えない。
const BEAT_QUEST_STORY_EQUIP_KEY = 'mh_beat_quest_open_story_equip_v1';
const beatQuestStoryEquipFamily = (it) => {
  if (!it) return '';
  const base = /^kiki_ribbon_[nurl]$/.test(it.base) ? 'kiki_ribbon' : it.base;
  return (base === 'kiki_ribbon' ? '' : it.from + ':') + base;
};
const beatQuestStoryEquipKind = (it) => {
  const slot = beatGearSlotOf(it);
  return slot === 'chest' ? 'armor' : ['arm', 'charm', 'inst'].includes(slot) ? 'acc' : '';
};
const beatQuestStoryEquipIsRecord = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const beatQuestStoryEquipIsUid = (x) => x === null || (typeof x === 'string' && BEAT_GEAR_UID_RE.test(x));
const beatQuestStoryEquipIsMember = (k) => !['__proto__', 'prototype', 'constructor'].includes(k) && beatQuestKeyOk(k);
const beatQuestStoryEquipShapeOk = (raw) => beatQuestStoryEquipIsRecord(raw) && raw.v === 1 &&
  raw.importedFrom === 'bag_loadout_v2' && beatQuestStoryEquipIsRecord(raw.members) &&
  Object.entries(raw.members).every(([key, row]) => beatQuestStoryEquipIsMember(key) && beatQuestStoryEquipIsRecord(row) &&
    beatQuestStoryEquipIsUid(row.armor) && Array.isArray(row.acc) && row.acc.length === 3 &&
    [0, 1, 2].every((i) => beatQuestStoryEquipIsUid(row.acc[i])));
const beatQuestStoryEquipProjectLegacy = (legacy) => ({
  v: 1, importedFrom: 'bag_loadout_v2',
  members: Object.fromEntries(Object.entries(legacy || {}).filter(([key, row]) => beatQuestStoryEquipIsMember(key) && beatQuestStoryEquipIsRecord(row))
    .map(([key, row]) => [key, { armor: row.chest || null, acc: [row.arm || null, row.charm || null, row.inst || null] }])),
});
const beatQuestStoryEquipClean = (record, items) => {
  const by = new Map(items.map((it) => [it.uid, it])), used = new Set();
  const members = Object.fromEntries(Object.entries(record.members).map(([key, row]) => {
    const families = new Set();
    const take = (uid, kind) => {
      const it = by.get(uid);
      if (!it || used.has(uid) || beatQuestStoryEquipKind(it) !== kind) return null;
      const family = beatQuestStoryEquipFamily(it);
      if (kind === 'acc' && families.has(family)) return null;
      used.add(uid); if (kind === 'acc') families.add(family);
      return uid;
    };
    return [key, { armor: take(row.armor, 'armor'), acc: row.acc.map((uid) => take(uid, 'acc')) }];
  }));
  return { v: 1, importedFrom: 'bag_loadout_v2', members };
};
// 無いことと読めないことを分ける。壊れた時は旧装備だけを表示・計算し、書かない。
const beatQuestStoryEquipRead = (raw, c) => {
  const legacy = c?.loadout?.quest || {}, items = c?.gear?.items;
  if (!Array.isArray(items) || c.gok === false || c.lok === false) return { ok: false, active: false, record: null };
  if (raw === null) return { ok: true, active: true, record: beatQuestStoryEquipClean(beatQuestStoryEquipProjectLegacy(legacy), items) };
  if (!beatQuestStoryEquipShapeOk(raw)) return { ok: false, active: false, record: null };
  return { ok: true, active: true, record: beatQuestStoryEquipClean(raw, items) };
};
const beatQuestStoryEquipChange = (current, c, memberKey, slot, uid, allowMove = false) => {
  if (!current?.ok || !current.record || !beatQuestStoryEquipIsMember(memberKey) || !beatQuestStoryEquipIsUid(uid) ||
      !(slot === 'armor' || Number.isInteger(slot) && slot >= 0 && slot < 3)) return { ok: false, reason: 'read' };
  const members = Object.fromEntries(Object.entries(current.record.members).map(([key, row]) => [key, { armor: row.armor, acc: row.acc.slice() }]));
  const row = members[memberKey] || (members[memberKey] = { armor: null, acc: [null, null, null] });
  const items = c.gear.items, by = new Map(items.map((x) => [x.uid, x])), it = by.get(uid);
  if (uid && beatQuestStoryEquipKind(it) !== (slot === 'armor' ? 'armor' : 'acc')) return { ok: false, reason: 'kind' };
  if (uid && slot !== 'armor' && row.acc.some((other, i) =>
    i !== slot && other !== uid && other && beatQuestStoryEquipFamily(by.get(other)) === beatQuestStoryEquipFamily(it))) return { ok: false, reason: 'family' };
  const owner = uid && Object.entries(members).find(([, entry]) => entry.armor === uid || entry.acc.includes(uid));
  if (owner && owner[0] !== memberKey && !allowMove) return { ok: false, reason: 'move', owner: owner[0] };
  if (owner) {
    if (owner[1].armor === uid) owner[1].armor = null;
    owner[1].acc = owner[1].acc.map((u) => u === uid ? null : u);
  }
  if (slot === 'armor') row.armor = uid; else row.acc[slot] = uid;
  return { ok: true, record: { v: 1, importedFrom: 'bag_loadout_v2', members } };
};
// 装備IDだけを解決し、元の枠で付く固定値・効果自体は同じ関数から読む。
// itemFx … 1品の効き目の読み方(新しい武器の時は、防具とアクセの育ちを入れた beatQuestGcItemFx)
const beatQuestStoryEquipFx = (c, record, key, noWeapon = false, itemFx = beatGearBattleFx) => {
  const by = new Map((c?.gear?.items || []).map((it) => [it.uid, it])), row = record?.members?.[key];
  const setItems = new Map(), seen = new Set(), out = Object.create(null);
  const ids = [
    noWeapon ? null : c?.loadout?.quest?.[key]?.weapon,
    row?.armor, ...(row?.acc || []),
  ];
  ids.forEach((uid, index) => {
    const it = by.get(uid);
    if (!it || seen.has(uid) || (index === 0 ? beatGearSlotOf(it) !== 'weapon' :
      beatQuestStoryEquipKind(it) !== (index === 1 ? 'armor' : 'acc'))) return;
    seen.add(uid);
    for (const [stat, value] of Object.entries(itemFx(it))) {
      if (!Number.isFinite(value)) continue;
      if (BEAT_QUEST_FX_SUM_KEYS.includes(stat)) out[stat] = (out[stat] || 0) + value;
      else out[stat] = Object.hasOwn(out, stat) ? Math.max(out[stat], value) : value;
    }
    const base = it.from === 'quest' && BEAT_QUEST_GEAR_BY_ID[it.base];
    if (base?.set) {
      if (!setItems.has(base.set)) setItems.set(base.set, new Set());
      setItems.get(base.set).add(base.id);
    }
  });
  for (const [sid, got] of setItems) {
    const set = BEAT_QUEST_SET_BY_ID[sid];
    if (!set) continue;
    for (const stats of [got.size >= 2 ? set.two : null, got.size >= 3 ? set.three : null]) {
      for (const [key, value] of Object.entries(stats || {})) out[key] = BEAT_QUEST_FX_SUM_KEYS.includes(key)
        ? (out[key] || 0) + value : Object.hasOwn(out, key) ? Math.max(out[key], value) : value;
    }
  }
  return { ...out };
};

const beatGearCommonFx = (c, memberKey, noWeapon = false, grow = undefined) => {
  const fx = {};
  const slots = c && c.loadout && c.loadout.quest && c.loadout.quest[memberKey] ? c.loadout.quest[memberKey] : {};
  const byUid = new Map((c && c.gear && Array.isArray(c.gear.items) ? c.gear.items : []).map((it) => [it.uid, it]));
  const sum = typeof BEAT_QUEST_FX_SUM_KEYS !== 'undefined' ? BEAT_QUEST_FX_SUM_KEYS : ['atk', 'hp', 'guardUp', 'atkFlat', 'hpFlat', 'defFlat', 'spdFlat', 'hateBias'];
  const add = (k, v) => { fx[k] = sum.includes(k) ? (fx[k] || 0) + v : v; };
  const sets = {};
  for (const id of BEAT_GEAR_SLOT_IDS) {
    if (id === 'weapon' && noWeapon) continue;
    const it = byUid.get(slots[id]); if (!it || beatGearSlotOf(it) !== id) continue;
    for (const [k, v] of Object.entries(beatGearBattleFx(it, grow))) add(k, v);
    const b = it.from === 'quest' && typeof BEAT_QUEST_GEAR_BY_ID === 'object' ? BEAT_QUEST_GEAR_BY_ID[it.base] : null;
    if (b && b.set) (sets[b.set] = sets[b.set] || new Set()).add(b.id);
  }
  if (typeof BEAT_QUEST_SET_BY_ID === 'object') for (const [sid, got] of Object.entries(sets)) {
    const d = BEAT_QUEST_SET_BY_ID[sid]; if (!d) continue;
    if (got.size >= 2) for (const [k, v] of Object.entries(d.two)) add(k, v);
    if (got.size >= 3) for (const [k, v] of Object.entries(d.three)) add(k, v);
  }
  return fx;
};
// ── 付けているだけで効く力(社長 12/14・LEVEL-AND-TECH-PLAN.md §16-2)。武器以外の4枠の、今の得と引き換えの効果をこの力として読み替える ──
// 効き目は今の装備の効き目(beatQuestItemFx)のまま。ここは名前と説明だけ(土台の id・保存は変えない)。力のレベル(素材で上げる)は段3から
const BEAT_GEAR_PASSIVES = Object.freeze([
  Object.freeze({ id: 'streak', fx: 'streak', name: '連撃' }),
  Object.freeze({ id: 'gamble', fx: 'gamble', name: '賭け' }),
  Object.freeze({ id: 'guard', fx: 'guardUp', name: '守り' }),
  Object.freeze({ id: 'curse', fx: 'drop', name: '呪い' }),
  Object.freeze({ id: 'heal', fx: 'healer', name: '癒し' }),
  Object.freeze({ id: 'guts', fx: 'gutsUp', name: 'ガッツ' }),
  Object.freeze({ id: 'count', fx: 'outer', name: '成績の数え方' }),
  Object.freeze({ id: 'count', fx: 'hold', name: '成績の数え方' }),
  Object.freeze({ id: 'count', fx: 'flick', name: '成績の数え方' }),
]);
// 1品の付けているだけで効く力 { id, name, text } か null(数字だけの物・武器・ダンジョン生まれの物)
const beatGearPassiveOf = (it) => {
  if (!it || it.from !== 'quest' || beatGearSlotOf(it) === 'weapon') return null;
  const b = typeof BEAT_QUEST_GEAR_BY_ID === 'object' ? BEAT_QUEST_GEAR_BY_ID[it.base] : null; if (!b || !b.fx) return null;
  const p = BEAT_GEAR_PASSIVES.find((x) => Number.isFinite(b.fx[x.fx]) && b.fx[x.fx] > 0); if (!p) return null;
  return { id: p.id, name: p.name, text: `${b.gain}${b.cost ? `・${b.cost}` : ''}` };
};
// ── 装備の画面の5枠(段2後半の画面)。付け替えは BEAT_QUEST_STORE の loadout の書き換えとして返す(beatGearQuestApply が5枠へ振り分ける) ──
// 返す形: { 隊員の鍵: { 枠: uid } }(ビートクエスト生まれの物だけ・全員分)。ダンジョン生まれの物は beatGearQuestApply がそのまま残す
const beatGearQuestLoadoutOf = (c) => {
  const byUid = new Map((c && c.gear && Array.isArray(c.gear.items) ? c.gear.items : []).map((it) => [it.uid, it]));
  const out = {};
  for (const [k, v] of Object.entries((c && c.loadout && c.loadout.quest) || {})) {
    const slots = Object.fromEntries(Object.entries(v || {}).filter(([, u]) => byUid.get(u) && byUid.get(u).from === 'quest'));
    if (Object.keys(slots).length) out[k] = slots;
  }
  return out;
};
// 5枠画面からの更新は、4枠へ畳んだ値と区別する(空の付け方も区別)。印と元の値は保存へ書かない。
const BEAT_GEAR_QUEST_LOADOUT5 = Symbol('beatGearQuestLoadout5');
const beatGearQuestPatch5 = (before, after) => Object.defineProperty(after, BEAT_GEAR_QUEST_LOADOUT5, { value: before });
// 1つの枠を付ける・外す(uid が null なら外す)。同じ物を別の子が付けていたら、そちらは外れる
const beatGearQuestEquip5 = (c, memberKey, slot, uid) => {
  const before = beatGearQuestLoadoutOf(c), lo = {};
  for (const [k, v] of Object.entries(before)) {
    const slots = Object.fromEntries(Object.entries(v).filter(([s, u]) => !(uid && u === uid) && !(k === memberKey && s === slot)));
    if (Object.keys(slots).length) lo[k] = slots;
  }
  if (uid) lo[memberKey] = { ...(lo[memberKey] || {}), [slot]: uid };
  return beatGearQuestPatch5(before, lo);
};
// おすすめで付ける(5枠)。決まりは4枠の beatQuestAutoEquip と同じ: 総合力がいちばん伸びる物・癒しの品も候補・良い物が無い枠は今のまま・ほかのモンスターが付けている物は取らない
//   force … 共通の持ち物と付け方({ common })でのその1体の総合力を返す物(80-screen の beatQuestAutoForce)
const beatGearQuestAuto5 = (c, memberKey, force = null) => {
  const before = beatGearQuestLoadoutOf(c), lo = { ...before }, all = c && c.gear && Array.isArray(c.gear.items) ? c.gear.items : [], quest = (c && c.loadout && c.loadout.quest) || {};
  const items = all.filter((it) => it.from === 'quest'), byUid = new Map(all.map((it) => [it.uid, it]));
  const others = new Set(Object.entries(lo).filter(([k]) => k !== memberKey).flatMap(([, v]) => Object.values(v)));
  const mine = { ...(lo[memberKey] || {}) }, worn = { ...(quest[memberKey] || {}) };
  for (const s of BEAT_GEAR_SLOT_IDS) {
    const candidates = items.filter((it) => !others.has(it.uid) && beatGearSlotOf(it) === s);
    // 総合力が同じ時の比べ方。位の付いた品がある枠は、レア度でなく数字の強さで比べる(位の高いふつうの品が、位の低い伝説より強いことがある)
    const defense = candidates.some((it) => typeof beatQuestArmorTierOf === 'function' && beatQuestArmorTierOf(it));
    const score = (it) => defense ? beatQuestItemPowerScore(it) : (typeof beatQuestItemScore === 'function' ? beatQuestItemScore(it) : 0);
    const rate = (it) => ({ it, v: (force && force({ common: { ...c, loadout: { ...c.loadout, quest: { ...quest, [memberKey]: { ...worn, [s]: it.uid } } } } })) || 0, s: score(it) });
    const cur = byUid.get(worn[s]) || null; let best = cur ? rate(cur) : null;
    for (const it of candidates) { if (it === cur) continue; const x = rate(it); if (beatQuestAutoBetter(x, best)) best = x; }
    if (best && best.it !== cur) { mine[s] = best.it.uid; worn[s] = best.it.uid; } // 今の物のままの枠には触らない(ダンジョン生まれの物も残る)
  }
  lo[memberKey] = mine;
  return beatGearQuestPatch5(before, lo);
};
// 1品の演奏の顔(ダンジョンの効き目の形 { life, heal, score, ... })。武器・楽器は空
const beatGearPlayFx = (it) => {
  const b = beatGearBaseOf(it); if (!b) return {};
  const out = {};
  if (it.from === 'dungeon') {
    const up = beatGearPlayPlusMul(it.plus);
    for (const [k, v] of Object.entries(b.fx)) out[k] = (out[k] || 0) + (BEAT_GEAR_PLAY_SCALE.includes(k) ? Math.round(v * up) : v);
    const AF = typeof RHYTHM_DUNGEON_AFFIX_BY_K !== 'undefined' ? RHYTHM_DUNGEON_AFFIX_BY_K : {};
    for (const a of Array.isArray(it.affixes) ? it.affixes : []) if (a && AF[a.k] && Number.isFinite(Number(a.v))) out[a.k] = (out[a.k] || 0) + Number(a.v);
    return out;
  }
  const face = BEAT_GEAR_PLAY_FACE[beatGearSlotOf(it)]; if (!face) return out;
  // 防具の段とレア度はクエスト用。共通演奏は従来の土台と最大+10の鏡だけ。
  const rarity = typeof beatQuestArmorTierOf === 'function' && beatQuestArmorTierOf(it) ? b.rarity : it.rarity;
  out[face.fx] = Math.round(face.v[BEAT_GEAR_RARITY_IDX[rarity] || 0] * beatGearPlayPlusMul(it.plus));
  return out;
};
// 演奏の顔の合計の上限(§3・Q4): 今の3枠で届く最大(腕・胸・お守りの伝説 +5・刻印2つ)を超えない。
//   最大ライフ 390(もち肌の腕輪 +5 で 150 + 刻印 80 × 3)・回復 90・点数 9%・ボスの減り 60%(今も本体に上限)
const BEAT_GEAR_PLAY_CAP = Object.freeze({ life: 390, heal: 90, score: 9, boss: 60 });
const BEAT_GEAR_PLAY_KEYS = Object.freeze(['life', 'heal', 'score', 'boss', 'curse', 'drop', 'shield', 'coverHalf', 'heavyImmune', 'claw', 'marvHeal', 'zanBoss', 'reflect', 'crown', 'extraDoor', 'chainHeal']);
// 付けた物(演奏の3枠)の効き目の合計。形は rhythmDungeonGearStats と同じ
const beatGearPlayStats = (items) => {
  const out = Object.fromEntries(BEAT_GEAR_PLAY_KEYS.map((k) => [k, 0]));
  for (const it of Array.isArray(items) ? items : []) {
    if (!BEAT_GEAR_PLAY_SLOTS.includes(beatGearSlotOf(it))) continue;
    for (const [k, v] of Object.entries(beatGearPlayFx(it))) if (k in out && Number.isFinite(v)) out[k] += v;
  }
  for (const [k, cap] of Object.entries(BEAT_GEAR_PLAY_CAP)) out[k] = Math.min(cap, out[k]);
  return out;
};


// ── 防具の段の読み書き(ドラフトの試験時だけ新しい品を渡す) ──
// 主保存は旧版と同じ項目だけを各品に残す。袋全体の armorSeal は追記の照合印。
const BEAT_GEAR_ARMOR_EMPTY = Object.freeze({ seal: '', items: Object.freeze([]) });
const beatGearArmorError = () => Object.assign(new Error('防具の段の保存を照合できない'), { code: 'BQ_ARMOR_META' });
const beatGearArmorShell = (it) => {
  if (!it || it.from !== 'quest') return it;
  const { armorTier, ...out } = it;
  if (Object.hasOwn(BEAT_QUEST_GEAR_BY_ID, out.base)) out.rarity = BEAT_QUEST_GEAR_BY_ID[out.base].rarity;
  if (Number.isFinite(out.plus) && out.plus > BEAT_QUEST_FORGE.plusMax) out.plus = BEAT_QUEST_FORGE.plusMax;
  return out;
};
const beatGearArmorEntry = (it) => {
  const tier = it && it.from === 'quest' ? beatQuestArmorTierOf(it) : 0;
  if (!tier) return null;
  return { uid: it.uid, base: it.base, armorTier: tier, rarity: beatQuestArmorRarityOf(it),
    plus: Math.min(beatQuestGearPlusReadOf(it), beatQuestGearForgeQuote(it).plus), star: it.star || 1 };
};
const beatGearArmorEntries = (items) => items.map(beatGearArmorEntry).filter(Boolean).sort((a, b) => a.uid < b.uid ? -1 : a.uid > b.uid ? 1 : 0);
const beatGearArmorSealOk = (seal) => typeof seal === 'string' && /^[a-z0-9-]{3,48}$/.test(seal);
const beatGearArmorReadRecord = (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !Array.isArray(raw.items) || raw.items.length > BEAT_GEAR_BAG_READ_MAX) throw beatGearArmorError();
  if (!beatGearArmorSealOk(raw.seal) && !(raw.seal === '' && !raw.items.length)) throw beatGearArmorError();
  let previous = '';
  const items = raw.items.map((it) => {
    if (!it || !beatQuestArmorUidOk(it.uid) || it.uid <= previous
      || !beatQuestArmorDropMeta(it.base, it.armorTier, it.rarity)
      || !Number.isInteger(it.plus) || it.plus < 0 || it.plus > beatQuestGearPlusReadOf(it)
      || !Number.isInteger(it.star) || it.star < 1 || it.star > BEAT_QUEST_FORGE.starMax) throw beatGearArmorError();
    previous = it.uid;
    return { uid: it.uid, base: it.base, armorTier: it.armorTier, rarity: it.rarity, plus: it.plus, star: it.star };
  });
  return { seal: raw.seal, items };
};
// 動作中に落ちても、主保存の印で書き込みの前後を決める。既存装備を無いものとして補い直さない。
const beatGearArmorRead = (gear, raw, slot = typeof beatQuestSlotCurrent === 'function' ? beatQuestSlotCurrent() : 1) => {
  const hasSeal = !!gear && Object.hasOwn(gear, 'armorSeal');
  const seal = hasSeal ? gear.armorSeal : '';
  if (hasSeal && !beatGearArmorSealOk(seal)) throw beatGearArmorError();
  if (raw == null) {
    if (hasSeal || (gear && Array.isArray(gear.items) && gear.items.some((it) => it && it.from === 'quest' && beatQuestArmorUidOk(it.uid)))) throw beatGearArmorError();
    return { record: BEAT_GEAR_ARMOR_EMPTY, replay: null };
  }
  if (!gear || !Array.isArray(gear.items) || raw.v !== 1 || !Object.hasOwn(raw, 'current')) throw beatGearArmorError();
  const record = beatGearArmorReadRecord(raw.current);
  if (Object.hasOwn(raw, 'pending')) {
    // データ2・3の書きかけを、旧版や別の番号でデータ1の着け方に戻さない。
    const owner = raw.pending?.slot ?? 1;
    if (owner !== slot || ![1, 2, 3].includes(owner)) throw beatGearArmorError();
    const p = owner === 1 ? raw.pending : { ...raw.pending, loadout: raw.pending.slotLoadout };
    if (!p || typeof p !== 'object' || Array.isArray(p) || !p.loadout || typeof p.loadout !== 'object' || Array.isArray(p.loadout) || !p.codex || typeof p.codex !== 'object' || Array.isArray(p.codex)) throw beatGearArmorError();
    const next = beatGearArmorReadRecord(p.next);
    if (!next.seal || next.seal === record.seal || (p.beforeSeal !== '' && p.beforeSeal !== record.seal) || (seal !== next.seal && seal !== p.beforeSeal)) throw beatGearArmorError();
    if (seal === next.seal) return { record: next, replay: { loadout: p.loadout, codex: p.codex } };
    return { record, replay: null, abort: true };
  }
  // 旧版の普通の書き直しで袋の追記印が無くなることはある。一致品は下で土台と鍛冶の控えを再照合する。
  if (hasSeal && seal !== record.seal) throw beatGearArmorError();
  return { record, replay: null };
};
const beatGearArmorJoin = (gear, record) => {
  if (!gear || !Array.isArray(gear.items)) return gear;
  const byUid = new Map(record.items.map((it) => [it.uid, it]));
  const used = new Set();
  const items = gear.items.map((it) => {
    const a = it && byUid.get(it.uid);
    // 旧版で消費/分解された品は持ち物に復元しない。未知の段が本体にだけあっても使わない。
    if (!a) {
      if (it && it.from === 'quest' && beatQuestArmorUidOk(it.uid)) throw beatGearArmorError();
      return beatGearArmorShell(it);
    }
    if (used.has(it.uid) || it.from !== 'quest' || it.base !== a.base
      || (it.plus || 0) !== Math.min(BEAT_QUEST_FORGE.plusMax, a.plus)
      || (it.star || 1) !== a.star || it.rarity !== BEAT_QUEST_GEAR_BY_ID[a.base].rarity) throw beatGearArmorError();
    used.add(it.uid);
    return { ...it, armorTier: a.armorTier, rarity: a.rarity, plus: a.plus, star: a.star };
  });
  return { ...gear, items };
};
// 新旧のデータを混ぜず検査後にだけ確定する。印なしの旧袋には段の無い従来形式のまま書く。
const beatGearArmorPlan = (n, before, nonce, beforeSeal = before.seal) => {
  const items = beatGearArmorEntries(n.gear.items);
  if (items.some((it) => !beatQuestArmorUidOk(it.uid))) throw beatGearArmorError();
  const changed = JSON.stringify(items) !== JSON.stringify(before.items);
  const seal = changed ? (typeof nonce === 'function' ? nonce() : nonce) : before.seal;
  if (changed && (!beatGearArmorSealOk(seal) || seal === before.seal)) throw beatGearArmorError();
  const gear = { v: 1, items: n.gear.items.map(beatGearArmorShell), mats: n.gear.mats, ...(seal ? { armorSeal: seal } : {}) };
  const current = changed ? { seal, items } : before;
  const pending = changed ? { v: 1, current: before, pending: { beforeSeal, next: current, loadout: n.loadout, codex: n.codex } } : null;
  if (pending && typeof beatQuestSlotCurrent === 'function' && beatQuestSlotCurrent() > 1) {
    pending.pending.slot = beatQuestSlotCurrent();
    pending.pending.slotLoadout = pending.pending.loadout;
    delete pending.pending.loadout;
  }
  return { gear, pending, final: { v: 1, current } };
};
// 書く順番は控えの予定→袋本体の印→着け方・図鑑→控えの確定。一度に1本の共通保存から呼ぶ。
const beatGearArmorWrite = async (io, plan, writes, oldMeta) => {
  const set = async (k, v) => { try { return (await io.set(k, v)) !== false; } catch (_) { return false; } };
  if (!(await set(BEAT_QUEST_ARMOR_META_KEY, plan.pending))) {
    return await set(BEAT_QUEST_ARMOR_META_KEY, oldMeta) ? 'rolled-back' : 'uncertain';
  }
  const attempted = [];
  for (const w of writes) {
    attempted.push(w);
    if (await set(w[0], w[1])) continue;
    // 元に戻せない時は予定を残す。特に、着け方等が戻せていないうちは袋の印を戻さない。
    for (const d of attempted.reverse()) if (!(await set(d[0], d[2]))) return 'uncertain';
    return await set(BEAT_QUEST_ARMOR_META_KEY, oldMeta) ? 'rolled-back' : 'uncertain';
  }
  // 最後の印を確定できなくても、次の読込で袋の印を見て予定を書き切れる。
  await set(BEAT_QUEST_ARMOR_META_KEY, plan.final);
  return 'ok';
};
// keys … 袋の保存キー({ loadout, codex })。控えはいつも BEAT_QUEST_ARMOR_META_KEY
const beatGearArmorRecover = async (io, read, keys) => {
  if (!read.replay && !read.abort) return true;
  const set = async (k, v) => { try { return (await io.set(k, v)) !== false; } catch (_) { return false; } };
  if (read.replay) {
    if (!(await set(keys.loadout, read.replay.loadout)) || !(await set(keys.codex, read.replay.codex))) return false;
  }
  return set(BEAT_QUEST_ARMOR_META_KEY, read.record.seal ? { v: 1, current: read.record } : null);
};
const beatGearArmorProgress = (it) => (it && beatQuestArmorTierOf(it) ? [it.base, beatQuestArmorTierOf(it), it.rarity, it.plus || 0, it.star || 1] : null);
const beatGearArmorSame = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// 新版同士でも鍛冶の古い見え方を受け付けない。変更していない防具は最新の実体を使う。
const beatGearArmorMergeQuest = (before, current, offered) => {
  const prev = new Map((before && before.gear && Array.isArray(before.gear.items) ? before.gear.items : []).map((it) => [it.uid, it]));
  const kept = new Map(offered.map((it) => [it.uid, it]));
  const live = new Map(current.map((it) => [it.uid, it]));
  for (const [uid, old] of prev) {
    const now = live.get(uid), next = kept.get(uid);
    // 直前に他の操作で進行・消費が変わった装備へ、古い結果を重ねない。
    if (!beatGearArmorProgress(old) && !beatGearArmorProgress(now) && !beatGearArmorProgress(next)) continue;
    const comparable = (it) => {
      if (!it) return null;
      const { from: _from, isNew: _new, ...rest } = it;
      return Object.entries(rest).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
    };
    if (beatGearArmorSame(comparable(old), comparable(now))) continue;
    if (!next || !beatGearArmorSame(comparable(old), comparable(next))) return null;
    if (now) kept.set(uid, now);
    else kept.delete(uid); // 既に無い物を別操作で復活させない。
  }
  for (const [uid, it] of kept) if (!prev.has(uid) && live.has(uid) && (beatGearArmorProgress(it) || beatGearArmorProgress(live.get(uid)))) return null;
  return [...kept.values()];
};

// ── 持ち物の形(§4) ──
// 1品: { uid, base, from:'dungeon'|'quest', rarity, plus?, affixes?(ダンジョン), insc?/star?/lb?/armorTier?(ビートクエスト), floor?, lock?, isNew? }（段の進行は控えから読み込む）
const beatGearNormalizeItem = (raw) => {
  if (!raw || typeof raw !== 'object' || typeof raw.uid !== 'string' || !BEAT_GEAR_UID_RE.test(raw.uid)) return null;
  const it = { uid: raw.uid, base: raw.base, from: raw.from };
  const b = beatGearBaseOf(it); if (!b) return null;
  const plus = Number.isFinite(Number(raw.plus)) ? Math.max(0, Math.min(BEAT_GEAR_PLUS_MAX, Math.floor(Number(raw.plus)))) : 0;
  const lock = raw.lock === true ? { lock: true } : {};
  const fresh = raw.isNew === true ? { isNew: true } : {};
  if (it.from === 'dungeon') {
    const one = typeof rhythmDungeonNormalizeItem === 'function' ? rhythmDungeonNormalizeItem({ ...raw, plus: 0 }) : null; if (!one) return null;
    return { uid: one.uid, base: one.base, from: 'dungeon', rarity: one.rarity, ...(plus ? { plus } : {}), affixes: one.affixes, ...(one.floor ? { floor: one.floor } : {}), ...lock, ...fresh };
  }
  const q = typeof beatQuestNormalizeGear === 'function' ? beatQuestNormalizeGear({ items: [{ ...raw }] }).items[0] : null; if (!q) return null;
  const { lock: _l, ...rest } = q, low = beatQuestGearPlusReadOf(q);
  return { ...rest, ...(q.plus > low ? { plus: low } : {}), from: 'quest', ...lock, ...fresh }; // 袋には、前の版でも読める数まで
};
const beatGearMatNum = (v) => (Number.isFinite(Number(v)) ? Math.max(0, Math.min(BEAT_GEAR_MAT_MAX, Math.floor(Number(v)))) : 0);
// 持ち物と素材: { v:1, items, mats:{ shard(音のかけら), stone, soul, keeper } }
const beatGearNormalize = (raw) => {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const seen = new Set(), items = [];
  for (const x of Array.isArray(src.items) ? src.items : []) { const n = beatGearNormalizeItem(x); if (n && !seen.has(n.uid)) { seen.add(n.uid); items.push(n); if (items.length >= BEAT_GEAR_BAG_READ_MAX) break; } }
  const m = src.mats && typeof src.mats === 'object' ? src.mats : {};
  return { v: 1, items, mats: { shard: beatGearMatNum(m.shard), stone: beatGearMatNum(m.stone), soul: beatGearMatNum(m.soul), keeper: beatGearMatNum(m.keeper) } };
};
// 付け方: { dungeon:{ arm?, chest?, charm? }, quest:{ [隊員の鍵]:{ weapon?, arm?, chest?, charm?, inst? } } }
//   持っていない物・枠の合わない物は外す。演奏は3枠だけ。戦いは同じ物を2体に付けない(演奏と戦いの両方に同じ物は付けてよい)
const beatGearNormalizeLoadout = (raw, gear) => {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const byUid = new Map((gear && Array.isArray(gear.items) ? gear.items : []).map((it) => [it.uid, it]));
  const fits = (uid, slot) => { const it = byUid.get(uid); return !!it && beatGearSlotOf(it) === slot; };
  const dungeon = {};
  const d = src.dungeon && typeof src.dungeon === 'object' ? src.dungeon : {};
  for (const s of BEAT_GEAR_PLAY_SLOTS) if (typeof d[s] === 'string' && fits(d[s], s)) dungeon[s] = d[s];
  const quest = {}, used = new Set();
  const q = src.quest && typeof src.quest === 'object' && !Array.isArray(src.quest) ? src.quest : {};
  for (const [k, v] of Object.entries(q)) {
    const keyOk = typeof beatQuestKeyOk === 'function' ? beatQuestKeyOk(k) : (typeof k === 'string' && k.length <= 80);
    if (!keyOk || !v || typeof v !== 'object') continue;
    const slots = {};
    for (const s of BEAT_GEAR_SLOT_IDS) if (typeof v[s] === 'string' && !used.has(v[s]) && fits(v[s], s)) { slots[s] = v[s]; used.add(v[s]); }
    // 枠が読み替わった物(前の保存で武器の枠にある木の剣など)は、行き先の枠が空いていればそこに付けて読む。空いていなければ外れて持ち物に残る(保存の値は読むときだけ読み替える)
    for (const s of BEAT_GEAR_SLOT_IDS) {
      const u = v[s]; if (typeof u !== 'string' || used.has(u) || !byUid.get(u)) continue;
      const to = beatGearSlotOf(byUid.get(u)); if (to && to !== s && !slots[to]) { slots[to] = u; used.add(u); }
    }
    const ordered = Object.fromEntries(BEAT_GEAR_SLOT_IDS.filter((s) => slots[s]).map((s) => [s, slots[s]])); // 枠の並びにそろえる(読み直しても同じ形)
    if (Object.keys(ordered).length) quest[k] = ordered;
  }
  return { dungeon, quest };
};
// 図鑑: { seen: { 'd:土台' | 'q:土台': 拾った数 } }(2つの表の id がぶつからないよう頭に印)。今の持ち物にある物は拾ったことにする
const beatGearCodexKey = (it) => (it && (it.from === 'dungeon' || it.from === 'quest') ? `${it.from === 'dungeon' ? 'd' : 'q'}:${it.base}` : '');
const beatGearNormalizeCodex = (raw, gear = null) => {
  const seen = {};
  const src = raw && typeof raw === 'object' && raw.seen && typeof raw.seen === 'object' && !Array.isArray(raw.seen) ? raw.seen : {};
  for (const [k, v] of Object.entries(src)) {
    const m = /^([dq]):([A-Za-z0-9_]{1,40})$/.exec(k); const n = Number(v);
    if (!m || !Number.isFinite(n) || n < 1) continue;
    seen[k] = Math.min(99999, Math.floor(n));
    if (Object.keys(seen).length >= 800) break;
  }
  for (const it of gear && Array.isArray(gear.items) ? gear.items : []) { const k = beatGearCodexKey(it); if (k && !seen[k]) seen[k] = 1; }
  return { seen };
};

// ── 一度だけの写し(§4)。古い値 → 新しい3つの値(純粋な計算・保存には触れない) ──
// old: { dGear, dLoadout, dCodex, qGear, qLoadout, qCodex, qMats }(どれも保存から読んだそのままの値・無ければ null)
//   uid は変えない。ダンジョンとビートクエストでぶつかった時だけ、ビートクエスト側の uid の後ろに q を足す(付け方も同じに直す)
//   ダンジョンの plus(0〜5)は 2倍にして入れる(演奏の顔の強さは変わらない)。持ち物はダンジョン → ビートクエストの順
const beatGearMigrateValues = (old) => {
  const o = old && typeof old === 'object' ? old : {};
  const dG = typeof rhythmDungeonNormalizeGear === 'function' ? rhythmDungeonNormalizeGear(o.dGear) : { items: [], shards: 0 };
  const dL = typeof rhythmDungeonNormalizeLoadout === 'function' ? rhythmDungeonNormalizeLoadout(o.dLoadout, dG) : {};
  const qG = typeof beatQuestNormalizeGear === 'function' ? beatQuestNormalizeGear(o.qGear) : { items: [] };
  const qL = typeof beatQuestNormalizeLoadout === 'function' ? beatQuestNormalizeLoadout(o.qLoadout, qG) : {};
  const qM = typeof beatQuestNormalizeMats === 'function' ? beatQuestNormalizeMats(o.qMats) : { shard: 0, stone: 0, soul: 0, keeper: 0 };
  const items = [], taken = new Set();
  for (const it of dG.items) {
    const { plus, ...rest } = it;
    items.push({ ...rest, from: 'dungeon', ...(plus ? { plus: Math.min(BEAT_GEAR_PLUS_MAX, plus * 2) } : {}) });
    taken.add(it.uid);
  }
  const rename = {};
  for (const it of qG.items) {
    let uid = it.uid;
    if (taken.has(uid)) { uid = `${uid.slice(0, 39)}q`; let n = 0; while (taken.has(uid)) uid = `${it.uid.slice(0, 36)}q${(n++).toString(36)}`.slice(0, 40); rename[it.uid] = uid; }
    taken.add(uid);
    items.push({ ...it, uid, from: 'quest' });
  }
  const gear = beatGearNormalize({ items, mats: { shard: dG.shards + qM.shard, stone: qM.stone, soul: qM.soul, keeper: qM.keeper } });
  // ビートクエストの付け方: 今の4枠 → 共通の5枠(行き先がぶつかったら先の枠の物を残す・外れた物は持ち物に残る)
  const quest = {};
  for (const [k, v] of Object.entries(qL)) {
    const slots = {};
    for (const s of ['weapon', 'charm', 'deco', 'inst']) {
      const u = v[s]; if (!u) continue;
      const uid = rename[u] || u; const it = gear.items.find((x) => x.uid === uid); const to = it && beatGearSlotOf(it);
      if (to && !slots[to]) slots[to] = uid;
    }
    if (Object.keys(slots).length) quest[k] = slots;
  }
  const loadout = beatGearNormalizeLoadout({ dungeon: { ...dL }, quest }, gear);
  // 図鑑: ダンジョンの seen とビートクエストの got を足し合わせる
  const seen = {};
  const dC = typeof rhythmDungeonNormalizeCodex === 'function' ? rhythmDungeonNormalizeCodex(o.dCodex, dG) : { seen: {} };
  const qC = typeof beatQuestNormalizeCodex === 'function' ? beatQuestNormalizeCodex(o.qCodex) : { got: {} };
  for (const [k, n] of Object.entries(dC.seen || {})) seen[`d:${k}`] = n;
  for (const [k, n] of Object.entries(qC.got || {})) if (typeof BEAT_QUEST_GEAR_BY_ID === 'undefined' || BEAT_QUEST_GEAR_BY_ID[k]) seen[`q:${k}`] = n;
  const codex = beatGearNormalizeCodex({ seen }, gear);
  return { gear, loadout, codex };
};

// 写しを走らせる。io … { get(k, 既定値), set(k, v) → 書けたら true }(本体は storeGet・storeSet)。now … 印に残す時刻
//   戻り値: 'done'(もう写してある)・'copied'(いま写した)・'later'(潜りの途中なので後で)・'fail'(読めない・書けない。印を置かないので次にやり直す)
//   写しは新しい3つのキーを全部書けた時だけ印を置く。古いキーには何も書かない
const beatGearMigrate = async (io, now = Date.now()) => {
  try {
    const mark = await io.get(BEAT_GEAR_COMMON_MIGRATED_KEY, null);
    if (mark && typeof mark === 'object' && mark.v === 1) return 'done';
    const K = BEAT_GEAR_OLD_KEYS;
    const run = await io.get(K.dRun, null);
    if (run && typeof run === 'object' && !run.ended && run.v2) return 'later'; // 潜りの途中(持ち込んだ物が run の中にある)は終わってから
    const old = {};
    for (const [name, key] of Object.entries(K)) if (name !== 'dRun') old[name] = await io.get(key, null);
    const next = beatGearMigrateValues(old);
    for (const [k, v] of [[BEAT_GEAR_COMMON_KEY, next.gear], [BEAT_GEAR_COMMON_LOADOUT_KEY, next.loadout], [BEAT_GEAR_COMMON_CODEX_KEY, next.codex]]) {
      if ((await io.set(k, v)) === false) return 'fail';
    }
    const t = Number.isFinite(Number(now)) ? Number(now) : 0;
    if ((await io.set(BEAT_GEAR_COMMON_MIGRATED_KEY, { v: 1, at: t, d: next.gear.items.filter((x) => x.from === 'dungeon').length, q: next.gear.items.filter((x) => x.from === 'quest').length })) === false) return 'fail';
    return 'copied';
  } catch (_) {
    return 'fail';
  }
};

// ── 見え方(共通の持ち物 → 今の2つの画面の形)と、書き戻し(今の形の書き換え → 共通の持ち物) ──
// 今の画面・遊びの計算は今の形のまま動かし、保存だけを共通のキーへ向ける(古いキーには書かない)。
// 書き戻しは「見せた物」との差で行う: 見せていない物(相手の遊びで生まれた物・上限で見せきれなかった物)は触らない
const beatGearViewUids = (view) => new Set((view && view.gear && Array.isArray(view.gear.items) ? view.gear.items : []).map((it) => it.uid));
const beatGearOwnItems = (c, from) => c.gear.items.filter((it) => it.from === from);
// ビートクエストの見え方: { gear:{items}, loadout:{隊員:{weapon,charm,deco,inst}}, codex:{got}, mats }
const beatGearQuestView = (c) => {
  const gear = beatQuestNormalizeGear({ items: beatGearOwnItems(c, 'quest').map(({ from: _f, isNew: _n, ...rest }) => rest) });
  const raw = {};
  for (const [k, v] of Object.entries(c.loadout.quest)) {
    const slots = {};
    for (const uid of Object.values(v)) { const it = gear.items.find((x) => x.uid === uid); const b = it && BEAT_QUEST_GEAR_BY_ID[it.base]; if (b && !slots[b.slot]) slots[b.slot] = uid; }
    raw[k] = slots;
  }
  const got = {};
  for (const [k, n] of Object.entries(c.codex.seen)) if (k.startsWith('q:')) got[k.slice(2)] = n;
  return { gear, loadout: beatQuestNormalizeLoadout(raw, gear), codex: beatQuestNormalizeCodex({ got }), mats: beatQuestNormalizeMats(c.mats) };
};
// 付け替えは画面で触った差分だけを5枠へ反映。拾得・鍛冶などは4枠の見え方が同じなら何も外さない。
// 4枠画面で見えない物を押しのける入れ替えはしない。実際に無くなった物だけは後段の正規化で外れる。
const beatGearQuestApplyLoadout = (cur, old, lo, gear, full) => {
  const out = Object.fromEntries(Object.entries(cur).map(([k, v]) => [k, { ...v }]));
  const byUid = new Map(gear.items.map((it) => [it.uid, it]));
  const seenKeys = new Set([...Object.keys(old), ...Object.keys(lo)]);
  for (const key of seenKeys) {
    const prev = old[key] || {}, next = lo[key] || {};
    const slots = new Set([...Object.keys(prev), ...Object.keys(next)]);
    for (const slot of slots) {
      const was = prev[slot], uid = next[slot]; if (was === uid) continue;
      const it = byUid.get(uid);
      const to = it && it.from === 'quest' ? beatGearSlotOf(it) : null;
      if (uid && (!to || (full ? to !== slot : beatGearBaseOf(it).slot !== slot))) continue;
      const dst = to && out[key] && out[key][to];
      if (!full && dst && dst !== was && dst !== uid && byUid.has(dst)) continue;
      if (out[key] && was) for (const id of Object.keys(out[key])) if (out[key][id] === was) delete out[key][id];
      if (to) {
        // 1本を2体にしない。移った元の枠だけを外す。
        for (const v of Object.values(out)) for (const id of Object.keys(v)) if (v[id] === uid) delete v[id];
        (out[key] = out[key] || {})[to] = uid;
      }
    }
  }
  return out;
};
// patch … BEAT_QUEST_STORE の書き換え(gear・loadout・codex・mats のうち入っている物)・before … その書き換えの元にした見え方
const beatGearQuestApply = (c, before, patch) => {
  let items = c.gear.items;
  if ('gear' in patch) {
    const shown = beatGearViewUids(before); const old = new Map(items.map((it) => [it.uid, it]));
    const offered = (patch.gear && Array.isArray(patch.gear.items) ? patch.gear.items : []).map((it) => ({ ...it, from: 'quest', ...(old.get(it.uid) && old.get(it.uid).isNew ? { isNew: true } : {}) }));
    const next = beatGearArmorMergeQuest(before, items, offered);
    if (!next) return null;
    const nextUids = new Set(next.map((it) => it.uid));
    // 相手の遊びの物と、見せていない物はそのまま。見せた物は書き換え後の並びで置き換える(消えた物は消す)
    items = [...items.filter((it) => !nextUids.has(it.uid) && !(it.from === 'quest' && shown.has(it.uid))), ...next];
    if (items.length > BEAT_GEAR_BAG_MAX && next.some((it) => beatGearArmorProgress(it) && !old.has(it.uid))) return null;
  }
  let mats = c.mats;
  if ('mats' in patch) {
    // 素材は差で足す(ダンジョンの側が同じ時にかけらを増やしても消さない)
    const b = before && before.mats ? before.mats : {}; const p = patch.mats || {};
    const delta = Object.fromEntries(['shard', 'stone', 'soul', 'keeper'].map((k) => [k, beatGearMatNum(p[k]) - beatGearMatNum(b[k])]));
    // 古い鍛冶画面で、もう別の遊びが使ったかけらを支払ったことにしない。
    if (Object.entries(delta).some(([k, v]) => (c.mats[k] || 0) + v < 0)
      && !beatGearArmorSame(beatGearArmorEntries(items), beatGearArmorEntries(c.gear.items))) return null;
    mats = Object.fromEntries(Object.entries(delta).map(([k, v]) => [k, beatGearMatNum((c.mats[k] || 0) + v)]));
  }
  const gear = beatGearNormalize({ items, mats });
  let quest = c.loadout.quest;
  if ('loadout' in patch) {
    const lo = patch.loadout || {};
    const fullBefore = lo[BEAT_GEAR_QUEST_LOADOUT5];
    const base = before && before.loadout ? before.loadout : beatGearQuestView(c).loadout;
    quest = beatGearQuestApplyLoadout(quest, fullBefore || base, lo, gear, !!fullBefore);
  }
  const loadout = beatGearNormalizeLoadout({ dungeon: c.loadout.dungeon, quest }, gear);
  let codex = c.codex;
  if ('codex' in patch) {
    const seen = Object.fromEntries(Object.entries(c.codex.seen).filter(([k]) => !k.startsWith('q:')));
    for (const [k, n] of Object.entries((patch.codex && patch.codex.got) || {})) seen[`q:${k}`] = n;
    codex = { seen };
  }
  return { gear, loadout, codex: beatGearNormalizeCodex(codex, gear) };
};
// ダンジョンの見え方: { gear:{items, shards}, loadout:{arm,chest,charm}, codex:{seen} }。鍛えは共通の +0〜10 を今の +0〜5 で見せる
const beatGearDungeonView = (c) => {
  const gear = rhythmDungeonNormalizeGear({ items: beatGearOwnItems(c, 'dungeon').map(({ from: _f, plus, ...rest }) => ({ ...rest, plus: Math.floor((plus || 0) / 2) })), shards: c.mats.shard });
  const seen = {};
  for (const [k, n] of Object.entries(c.codex.seen)) if (k.startsWith('d:')) seen[k.slice(2)] = n;
  return { gear, loadout: rhythmDungeonNormalizeLoadout(c.loadout.dungeon, gear), codex: rhythmDungeonNormalizeCodex({ seen }, gear) };
};
const beatGearDungeonApply = (c, before, patch) => {
  let items = c.gear.items; let mats = c.mats;
  if ('gear' in patch) {
    const shown = beatGearViewUids(before); const old = new Map(items.map((it) => [it.uid, it]));
    const bPlus = new Map((before && before.gear ? before.gear.items : []).map((it) => [it.uid, it.plus || 0]));
    const next = (patch.gear && Array.isArray(patch.gear.items) ? patch.gear.items : []).map((it) => {
      const o = old.get(it.uid); const p = Math.max(0, Math.floor(Number(it.plus) || 0));
      // 鍛えが変わっていなければ共通の値のまま(奇数の +を落とさない)・変わったら 2倍で入れる
      const plus = o && o.from === 'dungeon' && bPlus.has(it.uid) && bPlus.get(it.uid) === p ? (o.plus || 0) : Math.min(BEAT_GEAR_PLUS_MAX, p * 2);
      const { plus: _p, isNew, ...rest } = it; // 新着の印はダンジョンの画面が付け外しする(見た物は外れる)
      return { ...rest, from: 'dungeon', ...(plus ? { plus } : {}), ...(isNew === true ? { isNew: true } : {}) };
    });
    const nextUids = new Set(next.map((it) => it.uid));
    items = [...items.filter((it) => !nextUids.has(it.uid) && !(it.from === 'dungeon' && shown.has(it.uid))), ...next];
    const bs = before && before.gear ? Number(before.gear.shards) || 0 : 0;
    mats = { ...mats, shard: beatGearMatNum((mats.shard || 0) + ((Number(patch.gear && patch.gear.shards) || 0) - bs)) };
  }
  const gear = beatGearNormalize({ items, mats });
  let dungeon = c.loadout.dungeon;
  if ('loadout' in patch || 'gear' in patch) {
    const lo = 'loadout' in patch ? (patch.loadout || {}) : (before ? before.loadout : {});
    const byUid = new Map(gear.items.map((it) => [it.uid, it]));
    dungeon = Object.fromEntries(Object.entries(c.loadout.dungeon).filter(([, u]) => byUid.get(u) && byUid.get(u).from === 'quest')); // ビートクエスト生まれの物は残す
    for (const s of BEAT_GEAR_PLAY_SLOTS) if (typeof lo[s] === 'string' && byUid.get(lo[s]) && byUid.get(lo[s]).from === 'dungeon') dungeon[s] = lo[s];
  }
  const loadout = beatGearNormalizeLoadout({ dungeon, quest: c.loadout.quest }, gear);
  let codex = c.codex;
  if ('codex' in patch) {
    const seen = Object.fromEntries(Object.entries(c.codex.seen).filter(([k]) => !k.startsWith('d:')));
    for (const [k, n] of Object.entries((patch.codex && patch.codex.seen) || {})) seen[`d:${k}`] = n;
    codex = { seen };
  }
  return { gear, loadout, codex: beatGearNormalizeCodex(codex, gear) };
};
