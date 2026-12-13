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
const BEAT_GEAR_QUEST_SLOT_MOVE = Object.freeze({ gamble_ring: 'arm', mu_horn: 'charm', cursed_mask: 'chest', heavy_shield: 'chest', stone_pendant: 'chest' });
// レア度(§2・Q5): id は今のまま(保存を壊さない)。名前と色はビートクエストの4段にそろえる(ダンジョンの「めずらしい」は「レア」、「レア」は「エピック」と出る)
const BEAT_GEAR_RARITIES = Object.freeze([
  Object.freeze({ id: 'N', name: 'ふつう', color: '#e2e8f0' }), Object.freeze({ id: 'U', name: 'レア', color: '#60a5fa' }),
  Object.freeze({ id: 'R', name: 'エピック', color: '#c084fc' }), Object.freeze({ id: 'L', name: '伝説', color: '#fb923c' }),
]);
const BEAT_GEAR_RARITY_BY_ID = Object.freeze(Object.fromEntries(BEAT_GEAR_RARITIES.map((r) => [r.id, r])));
const BEAT_GEAR_RARITY_IDX = Object.freeze({ N: 0, U: 1, R: 2, L: 3 });

const BEAT_GEAR_BAG_MAX = 120;        // 60 + 60(今の両方の持ち物がそのまま入る)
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
  arm: Object.freeze({ fx: 'atk', label: '攻撃', v: Object.freeze([4, 6, 8, 10]) }),
  chest: Object.freeze({ fx: 'hp', label: '体力', v: Object.freeze([6, 8, 10, 14]) }),
  charm: Object.freeze({ fx: 'guardUp', label: '守り', v: Object.freeze([3, 4, 6, 8]) }),
});
// ビートクエストで生まれた物に足す「演奏の顔」。武器と楽器は演奏の顔を持たない
const BEAT_GEAR_PLAY_FACE = Object.freeze({
  arm: Object.freeze({ fx: 'score', v: Object.freeze([1, 1, 2, 3]), label: (v) => `点数 +${v}%` }),
  chest: Object.freeze({ fx: 'life', v: Object.freeze([30, 45, 60, 80]), label: (v) => `最大ライフ +${v}` }),
  charm: Object.freeze({ fx: 'heal', v: Object.freeze([10, 15, 20, 30]), label: (v) => `階ごとに回復 +${v}` }),
});
// 演奏の顔の鍛え: 1段 +5%(+10 で +50% = 今のダンジョンの +5 × 10% と同じ)
const beatGearPlayPlusMul = (plus) => 1 + 0.05 * Math.max(0, Math.min(BEAT_GEAR_PLUS_MAX, Math.floor(Number(plus) || 0)));
// 戦いの顔の鍛え: 今のビートクエストと同じ1段 +8%
const beatGearBattlePlusMul = (plus) => 1 + 0.08 * Math.max(0, Math.min(BEAT_GEAR_PLUS_MAX, Math.floor(Number(plus) || 0)));
const BEAT_GEAR_PLAY_SCALE = Object.freeze(['life', 'drop', 'claw', 'marvHeal', 'chainHeal']); // ダンジョンの決まった効果で鍛えて伸びる物(今の rhythmDungeonGearStats と同じ)

// 1品の戦いの顔(ビートクエストの効き目の形 { atk, hp, guardUp, ... })。武器・楽器を含む
const beatGearBattleFx = (it) => {
  const b = beatGearBaseOf(it); if (!b) return {};
  if (it.from === 'quest') return typeof beatQuestItemFx === 'function' ? beatQuestItemFx(it) : {};
  const face = BEAT_GEAR_BATTLE_FACE[beatGearSlotOf(it)]; if (!face) return {};
  const v = face.v[BEAT_GEAR_RARITY_IDX[it.rarity] || 0];
  return { [face.fx]: Math.round((v / 100) * beatGearBattlePlusMul(it.plus) * 1000) / 1000 };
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
  out[face.fx] = Math.round(face.v[BEAT_GEAR_RARITY_IDX[it.rarity] || 0] * beatGearPlayPlusMul(it.plus));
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

// ── 持ち物の形(§4) ──
// 1品: { uid, base, from:'dungeon'|'quest', rarity, plus(0〜10)?, affixes?(ダンジョン), insc?/star?/lb?(ビートクエスト), floor?, lock?, isNew? }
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
  const { lock: _l, ...rest } = q;
  return { ...rest, from: 'quest', ...lock, ...fresh };
};
const beatGearMatNum = (v) => (Number.isFinite(Number(v)) ? Math.max(0, Math.min(BEAT_GEAR_MAT_MAX, Math.floor(Number(v)))) : 0);
// 持ち物と素材: { v:1, items, mats:{ shard(音のかけら), stone, soul, keeper } }
const beatGearNormalize = (raw) => {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const seen = new Set(), items = [];
  for (const x of Array.isArray(src.items) ? src.items : []) { const n = beatGearNormalizeItem(x); if (n && !seen.has(n.uid)) { seen.add(n.uid); items.push(n); if (items.length >= BEAT_GEAR_BAG_MAX) break; } }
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
    if (Object.keys(slots).length) quest[k] = slots;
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
