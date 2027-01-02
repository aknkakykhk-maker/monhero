#!/usr/bin/env node
// 共通の装備(ビートクエストにまとめる ①)の写しと2つの顔を見張る(2026-12-13・r1213-001 追記34・38)。
//   node tools/mode/beat-gear-common-check.js
// 本体の関数を読み込んで、にせの保存で回す。本物の保存・Supabase には触れない。
// 見張る事: 古いキーに何も書かない・一度だけ写す(印)・途中で書けなければ印を置かない・潜りの途中は写さない・
//   持ち物/かけら/付け方/図鑑を落とさない・ダンジョンの +p は +2p・演奏の顔の強さが今と同じ・上限
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let ng = 0; const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? ` (${note})` : ''}`); };
const P = 'monster-hero/src/parts/';
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(`${read('monster-hero/data/assistant-masmon-techs.js')}\n${read(P + '39-rhythm-dungeon.jsx')}\n${read(P + '39-beat-quest-turn.jsx')}\n${read(P + '39-beat-quest-weapon.jsx')}\n${read(P + '39-beat-gear-common.jsx')}
this.Z = { RHYTHM_DUNGEON_GEAR_KEY, RHYTHM_DUNGEON_LOADOUT_KEY, RHYTHM_DUNGEON_CODEX_KEY, RHYTHM_DUNGEON_RUN_KEY, BEAT_QUEST_GEAR_KEY, BEAT_QUEST_LOADOUT_KEY, BEAT_QUEST_CODEX_KEY, BEAT_QUEST_MATS_KEY,
  BEAT_GEAR_OLD_KEYS, BEAT_GEAR_COMMON_KEY, BEAT_GEAR_COMMON_LOADOUT_KEY, BEAT_GEAR_COMMON_CODEX_KEY, BEAT_GEAR_COMMON_MIGRATED_KEY, BEAT_GEAR_SLOTS,
  beatGearMigrate, beatGearMigrateValues, beatGearNormalize, beatGearNormalizeLoadout, beatGearSlotOf, beatGearPlayFx, beatGearBattleFx, beatGearPlayStats,
  rhythmDungeonGearStats, RHYTHM_DUNGEON_GEAR_BASES, BEAT_QUEST_GEAR_BASES, BEAT_QUEST_GEAR_BY_ID, rhythmDungeonNormalizeGear,
  beatGearQuestView, beatGearQuestApply, beatGearQuestEquip5, beatGearQuestAuto5, beatGearDungeonView, beatGearDungeonApply, beatGearCommonFx, beatGearPassiveOf, beatQuestAutoEquip, beatQuestGearFx, beatQuestTurnStart };`, ctx);
const Z = ctx.Z, K = Z.BEAT_GEAR_OLD_KEYS;
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y), clone = (v) => JSON.parse(JSON.stringify(v));

ok('写す元のキーの名前が本体の定数と同じ', K.dGear === Z.RHYTHM_DUNGEON_GEAR_KEY && K.dLoadout === Z.RHYTHM_DUNGEON_LOADOUT_KEY && K.dCodex === Z.RHYTHM_DUNGEON_CODEX_KEY && K.dRun === Z.RHYTHM_DUNGEON_RUN_KEY
  && K.qGear === Z.BEAT_QUEST_GEAR_KEY && K.qLoadout === Z.BEAT_QUEST_LOADOUT_KEY && K.qCodex === Z.BEAT_QUEST_CODEX_KEY && K.qMats === Z.BEAT_QUEST_MATS_KEY);
ok('新しいキーは mh_gear_common_*_v1 の4つ(古いキーと別)', same([Z.BEAT_GEAR_COMMON_KEY, Z.BEAT_GEAR_COMMON_LOADOUT_KEY, Z.BEAT_GEAR_COMMON_CODEX_KEY, Z.BEAT_GEAR_COMMON_MIGRATED_KEY], ['mh_gear_common_v1', 'mh_gear_common_loadout_v1', 'mh_gear_common_book_v1', 'mh_gear_common_migrated_v1']));
ok('共通の枠は5つ(武器・腕・胸・お守り・楽器)', same(Z.BEAT_GEAR_SLOTS.map((s) => s.id), ['weapon', 'arm', 'chest', 'charm', 'inst']));
{ const bad = Z.BEAT_QUEST_GEAR_BASES.filter((b) => !['weapon', 'arm', 'chest', 'charm', 'inst'].includes(Z.beatGearSlotOf({ from: 'quest', base: b.id })));
  ok('ビートクエストの土台は全部、共通の5枠のどれかへ行く(飾りが残らない)', bad.length === 0, bad.map((b) => b.id).join()); }
{ const bad = Z.RHYTHM_DUNGEON_GEAR_BASES.filter((b) => Z.beatGearSlotOf({ from: 'dungeon', base: b.id }) !== b.slot);
  ok('ダンジョンの土台は今の枠のまま', bad.length === 0); }

// 公開中の人の持ち物に近い見本(ダンジョンだけ)と、見る印の端末の見本(両方)
const dGear = { items: [
  { uid: 'abc123', base: 'mochi_band', rarity: 'N', affixes: [], plus: 5, floor: 3, isNew: false },
  { uid: 'def456', base: 'golem_plate', rarity: 'R', affixes: [{ k: 'life', v: 80 }, { k: 'heal', v: 30 }], plus: 2, floor: 10, isNew: true, lock: true },
  { uid: 'ghi789', base: 'charm_mua', rarity: 'L', affixes: [{ k: 'score', v: 3 }, { k: 'boss', v: 15 }], plus: 0, floor: 20, isNew: false },
  { uid: 'g1', base: 'mochi_band', rarity: 'N', affixes: [], plus: 0, floor: 1 }, // uid が短すぎてダンジョンでも読めない物(今も落ちる)
], shards: 123 };
const dLoadout = { arm: 'abc123', chest: 'def456', charm: 'ghi789' };
const dCodex = { seen: { mochi_band: 4, golem_plate: 1, charm_mua: 2, tiger_claw: 3 } };
const qGear = { items: [
  { uid: 'abc123', base: 'plain_sword', rarity: 'N', plus: 4, insc: [{ id: 'atk', v: 10 }] }, // ダンジョンの uid とぶつかる
  { uid: 'gq2', base: 'gamble_ring', rarity: 'R' },
  { uid: 'gq3', base: 'cursed_mask', rarity: 'L', lock: true, star: 2 },
  { uid: 'gq4', base: 'heavy_shield', rarity: 'R' },
  { uid: 'gq5', base: 'plain_charm', rarity: 'N' },
] };
const qLoadout = { Mocchi: { weapon: 'abc123', deco: 'gq2', charm: 'gq5' }, Suezo: { deco: 'gq3', charm: 'gq4' } };
const qCodex = { got: { plain_sword: 2, gamble_ring: 1, nope_future: 3 } };
const qMats = { shard: 40, stone: 2, soul: 1, keeper: 0 };
const OLD = { [K.dGear]: dGear, [K.dLoadout]: dLoadout, [K.dCodex]: dCodex, [K.qGear]: qGear, [K.qLoadout]: qLoadout, [K.qCodex]: qCodex, [K.qMats]: qMats };

const mkIo = (init = {}, { fail = () => false, throwOn = '' } = {}) => {
  const disk = clone(init); const log = [];
  return { disk, log, get: async (k, d) => (k in disk && disk[k] !== null ? clone(disk[k]) : d),
    set: async (k, v) => { if (k === throwOn) throw new Error('boom'); if (fail(k)) return false; disk[k] = clone(v); log.push(k); return true; } };
};

(async () => {
  // 1. 写す
  const io = mkIo(OLD); const r = await Z.beatGearMigrate(io, 1765600000000);
  const g = io.disk[Z.BEAT_GEAR_COMMON_KEY], lo = io.disk[Z.BEAT_GEAR_COMMON_LOADOUT_KEY], cx = io.disk[Z.BEAT_GEAR_COMMON_CODEX_KEY], mk = io.disk[Z.BEAT_GEAR_COMMON_MIGRATED_KEY];
  ok('写す: copied・新しい3つのキーと印を書く', r === 'copied' && g && lo && cx && mk && mk.v === 1 && mk.at === 1765600000000);
  ok('写す: 古いキーには何も書かない(中身もそのまま)', io.log.every((k) => k.startsWith('mh_gear_common_')) && Object.entries(OLD).every(([k, v]) => same(io.disk[k], v)));
  ok('写す: 印は最後に書く', io.log[io.log.length - 1] === Z.BEAT_GEAR_COMMON_MIGRATED_KEY);
  const dOk = Z.rhythmDungeonNormalizeGear(dGear).items;
  ok('持ち物: ダンジョンで読めていた物は全部入る(from:dungeon)', dOk.every((it) => g.items.some((x) => x.uid === it.uid && x.from === 'dungeon' && x.base === it.base && x.rarity === it.rarity && same(x.affixes, it.affixes))), `${dOk.length}品`);
  ok('持ち物: ビートクエストの物も全部入る(from:quest)', g.items.filter((x) => x.from === 'quest').length === qGear.items.length);
  ok('持ち物: ダンジョンの +p は +2p(+5 → +10・+2 → +4・+0 は項目なし)', g.items.find((x) => x.uid === 'abc123' && x.from === 'dungeon').plus === 10 && g.items.find((x) => x.uid === 'def456').plus === 4 && !('plus' in g.items.find((x) => x.uid === 'ghi789')));
  ok('持ち物: 鍵・新着・★・刻印・ビートクエストの強化はそのまま', g.items.find((x) => x.uid === 'def456').lock === true && g.items.find((x) => x.uid === 'def456').isNew === true && g.items.find((x) => x.uid === 'gq3').star === 2 && g.items.find((x) => x.uid === 'gq3').lock === true
    && same(g.items.find((x) => x.from === 'quest' && x.base === 'plain_sword').insc, [{ id: 'atk', v: 10 }]) && g.items.find((x) => x.from === 'quest' && x.base === 'plain_sword').plus === 4);
  const renamed = g.items.find((x) => x.from === 'quest' && x.base === 'plain_sword');
  ok('持ち物: uid がぶつかった時だけビートクエスト側に q を足す(ほかは変えない)', renamed.uid === 'abc123q' && g.items.filter((x) => x.from === 'quest' && x.base !== 'plain_sword').every((x) => qGear.items.some((y) => y.uid === x.uid)) && new Set(g.items.map((x) => x.uid)).size === g.items.length);
  ok('素材: かけらは足し合わせ(123 + 40)・石と魂と番人の石はそのまま', same(g.mats, { shard: 163, stone: 2, soul: 1, keeper: 0 }));
  ok('付け方: ダンジョンの3枠はそのまま', same(lo.dungeon, dLoadout));
  ok('付け方: ビートクエストの4枠 → 5枠(武器の枠の木の剣は腕・ぶつかった uid は付け直し・同じ腕へ行く飾りの指輪は外れて持ち物に残る)', same(lo.quest.Mocchi, { arm: 'abc123q', charm: 'gq5' }) && g.items.some((x) => x.uid === 'gq2'));
  ok('付け方: 行き先がぶつかったら先の枠の物を残す(盾と仮面はどちらも胸 → 先の「お守り」の枠の盾)', same(lo.quest.Suezo, { chest: 'gq4' }) && g.items.some((x) => x.uid === 'gq3'));
  ok('図鑑: 両方の数を足し合わせる(知らない土台は落とす)', cx.seen['d:mochi_band'] === 4 && cx.seen['d:tiger_claw'] === 3 && cx.seen['q:plain_sword'] === 2 && cx.seen['q:gamble_ring'] === 1 && !('q:nope_future' in cx.seen) && cx.seen['q:cursed_mask'] === 1);
  ok('読み直しても同じ形(整える関数を通しても変わらない)', same(Z.beatGearNormalize(g), g) && same(Z.beatGearNormalizeLoadout(lo, g), lo));

  // 2. 二度写さない
  const io2 = mkIo(io.disk); io2.disk[K.dGear] = { items: [], shards: 999 }; const r2 = await Z.beatGearMigrate(io2);
  ok('二度写さない: 印があれば done・何も書かない(かけらの二重取りなし)', r2 === 'done' && io2.log.length === 0 && same(io2.disk[Z.BEAT_GEAR_COMMON_KEY], g));

  // 3. 途中で書けない・投げる → 印を置かない → 次にやり直して写し切る
  for (const key of [Z.BEAT_GEAR_COMMON_KEY, Z.BEAT_GEAR_COMMON_LOADOUT_KEY, Z.BEAT_GEAR_COMMON_CODEX_KEY, Z.BEAT_GEAR_COMMON_MIGRATED_KEY]) {
    const a = mkIo(OLD, { fail: (k) => k === key }); const ra = await Z.beatGearMigrate(a);
    const b = mkIo(a.disk); const rb = await Z.beatGearMigrate(b);
    ok(`${key} が書けない: fail・印なし・古いキーはそのまま → 次に開くと写し切る`, ra === 'fail' && !a.disk[Z.BEAT_GEAR_COMMON_MIGRATED_KEY] && Object.entries(OLD).every(([k, v]) => same(a.disk[k], v)) && rb === 'copied' && same(b.disk[Z.BEAT_GEAR_COMMON_KEY], g));
  }
  { const a = mkIo(OLD, { throwOn: Z.BEAT_GEAR_COMMON_LOADOUT_KEY }); ok('書き込みが投げても外へ投げず fail・印なし', (await Z.beatGearMigrate(a)) === 'fail' && !a.disk[Z.BEAT_GEAR_COMMON_MIGRATED_KEY]); }
  { const a = mkIo(OLD); a.get = async () => { throw new Error('read'); }; ok('読めない時は fail(何も書かない)', (await Z.beatGearMigrate(a)) === 'fail' && a.log.length === 0); }

  // 4. 潜りの途中は写さない
  { const a = mkIo({ ...OLD, [K.dRun]: { v2: true, floor: 4, loot: [] } }); const ra = await Z.beatGearMigrate(a);
    const b = mkIo({ ...OLD, [K.dRun]: { v2: true, ended: true } }); const rb = await Z.beatGearMigrate(b);
    ok('潜りの途中は later(何も書かない)・終わった潜りなら写す', ra === 'later' && a.log.length === 0 && rb === 'copied'); }

  // 5. 何も無い端末・壊れた値
  { const a = mkIo({}); const ra = await Z.beatGearMigrate(a);
    ok('何も無い端末: 空の持ち物で写し終える', ra === 'copied' && same(a.disk[Z.BEAT_GEAR_COMMON_KEY], { v: 1, items: [], mats: { shard: 0, stone: 0, soul: 0, keeper: 0 } })); }
  { const a = mkIo({ [K.dGear]: 'x', [K.dLoadout]: [1], [K.dCodex]: 5, [K.qGear]: { items: 'x' }, [K.qLoadout]: null, [K.qCodex]: [], [K.qMats]: { shard: -5 } }); const ra = await Z.beatGearMigrate(a);
    ok('壊れた古い値: 落ちずに空で写す', ra === 'copied' && a.disk[Z.BEAT_GEAR_COMMON_KEY].items.length === 0 && a.disk[Z.BEAT_GEAR_COMMON_KEY].mats.shard === 0); }
  { const n = Z.beatGearNormalize({ items: [{ uid: 'x1', base: 'mochi_band', from: 'quest' }, { uid: 'x2', base: 'plain_sword', from: 'dungeon' }, { uid: 'x3', base: 'mochi_band' }, null, 7], mats: 'x' });
    ok('壊れた新しい値: 表と from が合わない物・from の無い物は落とす', n.items.length === 0 && n.mats.shard === 0); }
  { const items = Array.from({ length: 70 }, (_, i) => ({ uid: `dd${String(i).padStart(4, '0')}`, base: 'mochi_band', rarity: 'N', affixes: [], plus: 0, floor: 1 }));
    const qi = Array.from({ length: 60 }, (_, i) => ({ uid: `q${i}`, base: 'plain_sword' }));
    const v = Z.beatGearMigrateValues({ dGear: { items, shards: 0 }, qGear: { items: qi } });
    ok('持ち物の上限 120: 今の両方の上限(60 + 60)がそのまま入る', v.gear.items.length === 120 && v.gear.items.filter((x) => x.from === 'dungeon').length === 60); }

  // 6. 2つの顔
  const pick = (uid) => g.items.find((x) => x.uid === uid);
  const before = Z.rhythmDungeonGearStats({ loot: dGear.items.filter((x) => dLoadout[Z.RHYTHM_DUNGEON_GEAR_BASES.find((b) => b.id === x.base).slot] === x.uid), gear: dLoadout });
  const after = Z.beatGearPlayStats(['abc123', 'def456', 'ghi789'].map(pick));
  ok('演奏の顔: 写したダンジョンの物の強さは今と同じ(+p → +2p で伸びが同じ)', ['life', 'heal', 'score', 'boss', 'shield', 'drop'].every((k) => before[k] === after[k]), `今 life ${before.life} heal ${before.heal} score ${before.score} / 後 life ${after.life} heal ${after.heal} score ${after.score}`);
  ok('演奏の顔: ビートクエストの物(腕 エピック・胸 伝説・お守り ふつう)', Z.beatGearPlayFx({ from: 'quest', base: 'gamble_ring', rarity: 'R' }).score === 2 && Z.beatGearPlayFx({ from: 'quest', base: 'cursed_mask', rarity: 'L' }).life === 80 && Z.beatGearPlayFx({ from: 'quest', base: 'plain_charm', rarity: 'N' }).heal === 10
    && Z.beatGearPlayFx({ from: 'quest', base: 'cursed_mask', rarity: 'L', plus: 10 }).life === 120);
  ok('演奏の顔: 楽器は持たない・腕へ読み替えた木の剣は腕の顔', same(Z.beatGearPlayFx({ from: 'quest', base: 'twin_bell', rarity: 'U' }), {}) && Z.beatGearPlayFx({ from: 'quest', base: 'plain_sword', rarity: 'N' }).score === 1);
  ok('戦いの顔: ダンジョンの物(腕 ふつう 攻撃3%・胸 エピック 体力6%・お守り 伝説 守り5%)', Z.beatGearBattleFx({ from: 'dungeon', base: 'mochi_band', rarity: 'N' }).atk === 0.03 && Z.beatGearBattleFx({ from: 'dungeon', base: 'golem_plate', rarity: 'R' }).hp === 0.06 && Z.beatGearBattleFx({ from: 'dungeon', base: 'charm_mua', rarity: 'L' }).guardUp === 0.05
    && Z.beatGearBattleFx({ from: 'dungeon', base: 'mochi_band', rarity: 'N', plus: 10 }).atk === 0.045);
  ok('戦いの顔: ビートクエストの物は鍛えた木の剣の効果と固定攻撃', Z.beatGearBattleFx(renamed).atk === 0.059 && Z.beatGearBattleFx(renamed).atkFlat === 18); // 3% × 1.24(強化4段 × 6%・r1226-930)+ 刻印 2.2%
  // 上限: 伝説 +10 を3つ・刻印の強い物を並べても、今の最大を超えない
  const strong = [{ uid: 'm1', from: 'dungeon', base: 'mochi_band', rarity: 'L', plus: 10, affixes: [{ k: 'life', v: 80 }, { k: 'heal', v: 30 }] },
    { uid: 'm2', from: 'quest', base: 'cursed_mask', rarity: 'L', plus: 10 }, { uid: 'm3', from: 'dungeon', base: 'charm_mua', rarity: 'L', plus: 10, affixes: [{ k: 'life', v: 80 }, { k: 'score', v: 3 }] }];
  const cap = Z.beatGearPlayStats(strong);
  ok('演奏の顔の合計の上限: 最大ライフ 390・回復 90・点数 9%・ボスの減り 60% を超えない', cap.life <= 390 && cap.heal <= 90 && cap.score <= 9 && cap.boss <= 60, `life ${cap.life}`);
  ok('演奏の合計は腕・胸・お守りの3枠だけ(武器・楽器は数えない)', same(Z.beatGearPlayStats([{ from: 'quest', base: 'plain_sword', rarity: 'N' }]).life, 0));

  // 7. 見え方と書き戻し(2つの画面の保存の窓口が、まとめた形のときに使う)
  {
    const C = { gear: { items: g.items }, mats: g.mats, loadout: lo, codex: cx };
    const toC = (n) => ({ gear: { items: n.gear.items }, mats: n.gear.mats, loadout: n.loadout, codex: n.codex });
    const qv = Z.beatGearQuestView(C), dv = Z.beatGearDungeonView(C);
    ok('見え方: ビートクエストにはビートクエスト生まれの物だけ・ダンジョンにはダンジョン生まれの物だけ', qv.gear.items.length === g.items.filter((x) => x.from === 'quest').length && dv.gear.items.length === g.items.filter((x) => x.from === 'dungeon').length);
    ok('見え方: ダンジョンの鍛えは今の +0〜5(+10 → +5)・かけらは共通の数', dv.gear.items.find((x) => x.uid === 'abc123').plus === 5 && dv.gear.shards === 163);
    ok('見え方: ビートクエストの付け方は今の4枠(腕へ読み替えた木の剣は土台の武器の枠)', same(qv.loadout.Mocchi, { weapon: 'abc123q', charm: 'gq5' }) || same(Object.keys(qv.loadout.Mocchi).sort(), ['charm', 'weapon']));
    ok('見え方: 図鑑・素材', qv.codex.got.plain_sword === 2 && dv.codex.seen.tiger_claw === 3 && qv.mats.shard === 163);
    const nq = toC(Z.beatGearQuestApply(C, qv, { gear: qv.gear, loadout: qv.loadout, codex: qv.codex, mats: qv.mats }));
    ok('書き戻し: そのまま書き戻しても変わらない(ビートクエスト)', same(new Set(nq.gear.items.map((x) => JSON.stringify(x))).size, g.items.length) && nq.gear.items.every((x) => g.items.some((y) => same(x, y))) && same(nq.loadout, lo) && same(Object.entries(nq.codex.seen).sort(), Object.entries(cx.seen).sort()) && same(nq.mats, g.mats));
    const nd = toC(Z.beatGearDungeonApply(C, dv, { gear: dv.gear, loadout: dv.loadout, codex: dv.codex }));
    ok('書き戻し: そのまま書き戻しても変わらない(ダンジョン)', nd.gear.items.every((x) => g.items.some((y) => same(x, y))) && nd.gear.items.length === g.items.length && same(nd.loadout, lo) && same(Object.entries(nd.codex.seen).sort(), Object.entries(cx.seen).sort()) && same(nd.mats, g.mats));
    // 奇数の + を落とさない・鍛えたら 2倍
    const C3 = { ...C, gear: { items: g.items.map((x) => (x.uid === 'def456' ? { ...x, plus: 3 } : x)) } };
    const dv3 = Z.beatGearDungeonView(C3);
    const up = toC(Z.beatGearDungeonApply(C3, dv3, { gear: { ...dv3.gear, items: dv3.gear.items.map((x) => (x.uid === 'abc123' ? { ...x, plus: 4 } : x)) } }));
    ok('書き戻し: 鍛えていない物の奇数の + はそのまま(+3)・鍛えた物は今の +p を 2倍(+4 → +8)', up.gear.items.find((x) => x.uid === 'def456').plus === 3 && up.gear.items.find((x) => x.uid === 'abc123' && x.from === 'dungeon').plus === 8);
    // ビートクエストで1つ捨てる → その1つだけ消え、ダンジョンの物は残る
    const dropOne = toC(Z.beatGearQuestApply(C, qv, { gear: { items: qv.gear.items.filter((x) => x.uid !== 'gq5') }, mats: { ...qv.mats, shard: qv.mats.shard + 5 } }));
    ok('書き戻し: ビートクエストで捨てた1つだけ消える・ダンジョンの物はそのまま・かけらは差で足す', !dropOne.gear.items.some((x) => x.uid === 'gq5') && dropOne.gear.items.length === g.items.length - 1 && g.items.filter((x) => x.from === 'dungeon').every((x) => dropOne.gear.items.some((y) => same(x, y))) && dropOne.mats.shard === 168 && !('charm' in (dropOne.loadout.quest.Mocchi || {})));
    // 素材の差: ダンジョンでかけらが増えた共通の値へ、ビートクエストの古い見え方から書いても消さない
    const Cm = { ...C, mats: { ...C.mats, shard: 200 } };
    const m2 = toC(Z.beatGearQuestApply(Cm, qv, { mats: { ...qv.mats, stone: qv.mats.stone + 1 } }));
    ok('書き戻し: 相手の遊びで増えたかけらを消さない(差で足す)', m2.mats.shard === 200 && m2.mats.stone === 3);
    // 見せていない物(上限で見せきれなかった物)は消さない
    const Ch = { ...C, gear: { items: [...g.items, { uid: 'hidden1', from: 'quest', base: 'plain_sword', rarity: 'N' }] } };
    const h = toC(Z.beatGearQuestApply(Ch, qv, { gear: qv.gear }));
    ok('書き戻し: 見せていない物は消さない', h.gear.items.some((x) => x.uid === 'hidden1'));
    // ダンジョンで拾った新しい物は from:dungeon で入る・付け方のビートクエストの側は残る
    const nn = toC(Z.beatGearDungeonApply(C, dv, { gear: { ...dv.gear, items: [...dv.gear.items, { uid: 'newd01', base: 'mochi_band', rarity: 'U', affixes: [], plus: 0, floor: 5 }] } }));
    ok('書き戻し: ダンジョンで拾った物は from:dungeon・ビートクエストの付け方は変わらない', nn.gear.items.some((x) => x.uid === 'newd01' && x.from === 'dungeon') && same(nn.loadout.quest, lo.quest));
  }
  // 8. 読めない時を分ける読み口(ミハリの注意 a)
  {
    const mk = (getImpl, ls) => { const c2 = { console, window: ls === undefined ? {} : { localStorage: ls }, storeGet: getImpl, storeSet: async () => true };
      vm.createContext(c2); const src = read(P + '80-screen-rhythm-dungeon.jsx'); const i = src.indexOf('const BEAT_GEAR_NONE'), j = src.indexOf('const beatGearStrictIo');
      vm.runInContext(`${src.slice(i, j)}\nthis.F = beatGearStrictGet;`, c2); return c2.F; };
    const F1 = mk(async (k, d) => d, { getItem: () => null });
    const F2 = mk(async (k, d) => d, { getItem: () => { throw new Error('denied'); } });
    const F3 = mk(async () => ({ a: 1 }), { getItem: () => '{"a":1}' });
    let threw = false; try { await F2('k', null); } catch (_) { threw = true; }
    ok('読み口: 無い時は既定値・読めない時は投げる・読めた時はその値', (await F1('k', 'D')) === 'D' && threw && same(await F3('k', null), { a: 1 }));
  }

  // 9. 写し終えた端末は、印が無くても共通のキーを読む(窓口の判断 12/13)・まだ写していない端末は印が無ければ今のキーのまま
  {
    const src = read(P + '80-screen-rhythm-dungeon.jsx'); const i = src.indexOf('const BEAT_GEAR_NONE'), j = src.indexOf('// 保存の窓口。読み書きは1本の列');
    const mkStore = (disk, open) => {
      const ls = { getItem: (k) => (k in disk ? JSON.stringify(disk[k]) : null) };
      const c3 = { console, window: { localStorage: ls }, beatQuestOpen: () => open,
        storeGet: async (k, d) => (k in disk ? JSON.parse(JSON.stringify(disk[k])) : d), storeSet: async (k, v) => { disk[k] = JSON.parse(JSON.stringify(v)); return true; } };
      vm.createContext(c3);
      vm.runInContext(`${read('monster-hero/data/assistant-masmon-techs.js')}\n${read(P + '39-rhythm-dungeon.jsx')}\n${read(P + '39-beat-quest-turn.jsx')}\n${read(P + '39-beat-quest-weapon.jsx')}\n${read(P + '39-beat-gear-common.jsx')}\n${src.slice(i, j)}\nthis.S = BEAT_GEAR_COMMON;`, c3);
      return c3.S;
    };
    const done = { ...clone(io.disk) };
    const r1 = await mkStore(done, false).ready();
    const fresh = clone(OLD); const r2 = await mkStore(fresh, false).ready();
    const r3 = await mkStore(clone(OLD), true).ready();
    ok('写し終えた端末は印が無くても共通のキーを読む・写していない端末は印が無ければ今のまま(写さない)・印があれば写す', !!r1 && r1.gear.items.length === g.items.length && r2 === null && !(Z.BEAT_GEAR_COMMON_MIGRATED_KEY in fresh) && !!r3);
  }

  // 段2後半: 戦いは共通の5枠で数える・付けているだけで効く力の名前
  { const items = [{ uid: 'q_w', base: 'plain_sword', from: 'quest', rarity: 'N' }, { uid: 'q_ring', base: 'gamble_ring', from: 'quest', rarity: 'R' },
      { uid: 'q_shield', base: 'heavy_shield', from: 'quest', rarity: 'R' }, { uid: 'd_band', base: 'mochi_band', from: 'dungeon', rarity: 'N', affixes: [], plus: 0 },
      { uid: 'q_flower', base: 'heal_flower', from: 'quest', rarity: 'R' }, { uid: 'q_wing', base: 'flick_wing', from: 'quest', rarity: 'U' }];
    const slotOf = (u) => Z.beatGearSlotOf(items.find((x) => x.uid === u));
    const c = { gear: { items }, loadout: { dungeon: {}, quest: { Mocchi: { arm: 'q_w', chest: 'q_shield', charm: 'q_flower', inst: 'q_wing' }, Suezo: { arm: 'q_ring' }, Pixie: { arm: 'd_band' } } } };
    ok('賭けの指輪は腕・重い盾は胸へ', slotOf('q_ring') === 'arm' && slotOf('q_shield') === 'chest');
    ok('誰でも持てる武器3品(木の剣・連打の手甲・太鼓のばち)は腕へ。武器の枠へ行くビートクエストの土台は無い', ['plain_sword', 'combo_gauntlet', 'drum_stick'].every((b) => Z.beatGearSlotOf({ from: 'quest', base: b }) === 'arm')
      && Z.BEAT_QUEST_GEAR_BASES.every((b) => Z.beatGearSlotOf({ from: 'quest', base: b.id }) !== 'weapon'));
    ok('土台の表の枠は変えない(今の4枠の保存はそのまま読める)', ['plain_sword', 'combo_gauntlet', 'drum_stick'].every((b) => Z.BEAT_QUEST_GEAR_BY_ID[b].slot === 'weapon'));
    const fx = Z.beatGearCommonFx(c, 'Mocchi');
    ok('4枠が効く(腕の木の剣の攻撃・胸の守りと引き換え・お守りの癒し・楽器のフリック)', Math.abs(fx.atk - (0.03 - 0.04)) < 1e-9 && fx.guardUp === 0.08 && fx.atkFlat === 33 && fx.hpFlat === 124 && fx.defFlat === 38 && fx.healer === 1 && fx.flick === 1, JSON.stringify(fx));
    ok('腕の賭けの指輪が効く', Z.beatGearCommonFx(c, 'Suezo').gamble === 1);
    ok('武器を持っても腕の木の剣は効く(武器の枠の物ではない)', Math.abs(Z.beatGearCommonFx(c, 'Mocchi', true).atk - (0.03 - 0.04)) < 1e-9);
    // 読み替え: 前の保存で武器の枠に付けていた3品は、腕が空いていれば腕として読む。空いていなければ外れて持ち物に残る。保存の値は書き換えない
    { const g3 = { items: [{ uid: 'p1', base: 'plain_sword', from: 'quest', rarity: 'N' }, { uid: 'p2', base: 'combo_gauntlet', from: 'quest', rarity: 'U' }, { uid: 'p3', base: 'drum_stick', from: 'quest', rarity: 'U' },
        { uid: 'r1', base: 'gamble_ring', from: 'quest', rarity: 'R' }, { uid: 's2', base: 'stone_pendant', from: 'quest', rarity: 'U' }, { uid: 'm3', base: 'metronome', from: 'quest', rarity: 'U' }] };
      const raw = { dungeon: {}, quest: { Mocchi: { weapon: 'p1' }, Suezo: { weapon: 'p2', arm: 'r1' }, Golem: { weapon: 'p3', chest: 's2', inst: 'm3' } } };
      const keep = clone(raw), L = Z.beatGearNormalizeLoadout(raw, g3);
      ok('読み替え: 武器の枠の木の剣は腕として読む', same(L.quest.Mocchi, { arm: 'p1' }));
      ok('読み替え: 腕がふさがっていれば今の腕のまま(手甲は外れて持ち物に残る)', same(L.quest.Suezo, { arm: 'r1' }));
      ok('読み替え: 太鼓のばちが腕へ来ても打楽器の組はそろったまま', same(L.quest.Golem, { arm: 'p3', chest: 's2', inst: 'm3' }) && Z.beatGearCommonFx({ gear: g3, loadout: L }, 'Golem').chain === 1, JSON.stringify(Z.beatGearCommonFx({ gear: g3, loadout: L }, 'Golem')));
      ok('読み替え: 保存の値は書き換えない・読み直しても同じ形', same(raw, keep) && same(Z.beatGearNormalizeLoadout(L, g3), L)); }
    const fd = Z.beatGearCommonFx(c, 'Pixie');
    ok('ダンジョン生まれの物は戦いの顔で効く', fd.atk > 0 && JSON.stringify(fd) === JSON.stringify(Z.beatGearBattleFx(items[3])), JSON.stringify(fd));
    ok('付けていない子は何も効かない・壊れた値でも落ちない', JSON.stringify(Z.beatGearCommonFx(c, 'Golem')) === '{}' && JSON.stringify(Z.beatGearCommonFx(null, 'x')) === '{}');
    const st = Z.beatQuestTurnStart({ party: { members: [{ sp: 'Mocchi' }, { sp: 'Pixie' }, { sp: 'Golem' }] }, boss: { id: 'x', sp: 'Golem', name: 'g', hp: 100, atk: 1, speed: 1, kind: 'minion' }, tier: 2, equip: { gear: { items: [] }, loadout: {}, common: c } });
    ok('戦いの始まりが共通の5枠を読む', st.members[0].fx && st.members[0].fx.healer === 1 && st.members[1].fx && st.members[1].fx.atk > 0);
    const pn = (u) => { const r = Z.beatGearPassiveOf(items.find((x) => x.uid === u)); return r ? r.name : null; };
    ok('付けているだけで効く力: 賭け・守り・癒し・成績の数え方。武器とダンジョン生まれは無し', pn('q_ring') === '賭け' && pn('q_shield') === '守り' && pn('q_flower') === '癒し' && pn('q_wing') === '成績の数え方' && pn('q_w') === null && pn('d_band') === null);
    ok('力の説明は今の得と引き換えの字', /95%/.test(Z.beatGearPassiveOf(items[1]).text) && /−12%/.test(Z.beatGearPassiveOf(items[1]).text)); }

  // 4枠の見え方で同じ「お守り」に畳まれる胸とお守りを、一緒に保存しても離さない。
  { const items = [
      { uid: 'drum', base: 'drum_stick', from: 'quest' }, { uid: 'shield', base: 'heavy_shield', from: 'quest' },
      { uid: 'grass', base: 'plain_charm', from: 'quest' }, { uid: 'flower', base: 'heal_flower', from: 'quest' }, { uid: 'stone', base: 'stone_pendant', from: 'quest' },
      { uid: 'bell', base: 'bell_charm', from: 'quest' }, // 草のお守りより上、癒しの花より下。癒しの花も候補に入る事を確かめる
      { uid: 'mirr', base: 'monol_mirror', from: 'dungeon', rarity: 'L' },
    ];
    const gear = Z.beatGearNormalize({ items, mats: { shard: 100 } });
    const saved = { gear, loadout: Z.beatGearNormalizeLoadout({ dungeon: { charm: 'mirr' }, quest: { Mocchi: { arm: 'drum', chest: 'shield', charm: 'grass' }, Suezo: { charm: 'mirr' } } }, gear), codex: { seen: {} }, mats: gear.mats };
    const view = Z.beatGearQuestView(saved), original = clone(saved.loadout.quest), apply = (patch) => Z.beatGearQuestApply(saved, view, patch);
    ok('5枠への戻し: 胸の重い盾と草のお守りは古い画面では1品だけに畳まれる', same(view.loadout.Mocchi, { weapon: 'drum', charm: 'shield' }), JSON.stringify(view.loadout));
    const picked = { gear: { items: [...view.gear.items, { uid: 'newDrop', base: 'hold_staff' }] }, loadout: view.loadout, codex: { got: { hold_staff: 1 } } };
    const pickedOut = apply(picked);
    ok('5枠への戻し: 拾得と図鑑更新でも、元の5枠が装着されたまま', same(pickedOut.loadout.quest, original) && pickedOut.gear.items.some((it) => it.uid === 'newDrop') && pickedOut.codex.seen['q:hold_staff'] === 1 && same(pickedOut.loadout.dungeon, saved.loadout.dungeon));
    ok('5枠への戻し: ただ並び替える・鍛えるだけなら装着はそのまま', [apply({ loadout: { Mocchi: { charm: 'shield', weapon: 'drum' } } }), apply({ gear: { items: view.gear.items.map((it) => it.uid === 'shield' ? { ...it, plus: 2 } : it) } })].every((out) => same(out.loadout.quest, original)));
    const removed = apply({ loadout: { Mocchi: { weapon: 'drum' } } });
    ok('5枠への戻し: 旧画面で外した物だけ外す。畳まれたお守りと他の子は変更なし', !removed.loadout.quest.Mocchi.chest && removed.loadout.quest.Mocchi.charm === 'grass' && removed.loadout.quest.Suezo.charm === 'mirr');
    const replaced = apply({ loadout: { Mocchi: { ...view.loadout.Mocchi, charm: 'stone' } } });
    ok('5枠への戻し: 旧画面で見えていた胸だけ差し替える', replaced.loadout.quest.Mocchi.chest === 'stone' && replaced.loadout.quest.Mocchi.charm === 'grass');
    const unapplied = apply({ loadout: { Mocchi: { ...view.loadout.Mocchi, charm: 'flower' } } });
    ok('5枠への戻し: 旧画面から見えない別の枠へ置き換えるときは安全に見送る', same(unapplied.loadout.quest, original));
    const full = apply({ loadout: Z.beatGearQuestEquip5(saved, 'Mocchi', 'charm', null) });
    const move = apply({ loadout: Z.beatGearQuestEquip5(saved, 'Tiger', 'charm', 'grass') });
    const auto = apply({ loadout: Z.beatGearQuestAuto5(saved, 'Mocchi') });
    ok('5枠画面: 畳まれる側だけ明示的に外す・別の子に渡す・おすすめでも関係ない枠は残る',
      !full.loadout.quest.Mocchi.charm && full.loadout.quest.Mocchi.chest === 'shield' && !move.loadout.quest.Mocchi.charm && move.loadout.quest.Tiger.charm === 'grass' && auto.loadout.quest.Mocchi.chest === 'shield' && auto.loadout.quest.Mocchi.arm === 'drum' && auto.loadout.quest.Mocchi.charm === 'flower' && auto.loadout.quest.Suezo.charm === 'mirr' && same(auto.loadout.dungeon, saved.loadout.dungeon));
    const manual = apply({ loadout: Z.beatGearQuestEquip5(saved, 'Mocchi', 'charm', 'flower') });
    const again = Z.beatGearQuestApply(manual, Z.beatGearQuestView(manual), { loadout: Z.beatGearQuestAuto5(manual, 'Mocchi') });
    ok('5枠画面: 癒しの花も効き、おすすめでも選ばれる。付けている時に押しても外れない',
      manual.loadout.quest.Mocchi.charm === 'flower' && Z.beatGearCommonFx(manual, 'Mocchi').healer === 1
      && again.loadout.quest.Mocchi.charm === 'flower' && Z.beatGearCommonFx(again, 'Mocchi').healer === 1);
    const lone = { ...saved, loadout: { ...saved.loadout, quest: { Mocchi: { charm: 'grass' }, Suezo: { charm: 'mirr' } } } };
    const toEmpty = Z.beatGearQuestApply(lone, Z.beatGearQuestView(lone), { loadout: Z.beatGearQuestEquip5(lone, 'Mocchi', 'charm', null) });
    ok('5枠画面: 空の変更も明示的なら外せる・印は保存へ漏れない', !toEmpty.loadout.quest.Mocchi && toEmpty.loadout.quest.Suezo.charm === 'mirr' && Object.getOwnPropertySymbols(toEmpty.loadout.quest).length === 0);
    const discarded = apply({ gear: { items: view.gear.items.filter((it) => it.uid !== 'shield') }, loadout: { Mocchi: { weapon: 'drum' } }, mats: { shard: 108 } });
    ok('5枠への戻し: 持ち物から消えた物だけ外す。畳まれた残りは保存し直しても残る', !discarded.gear.items.some((it) => it.uid === 'shield') && !discarded.loadout.quest.Mocchi.chest && discarded.loadout.quest.Mocchi.charm === 'grass' && discarded.gear.mats.shard === 108);
  }

  // ほかに良いお守りが無い時、付けている癒しの花を外さない。ほかのモンスターが付けている花も取らない
  { const gear = Z.beatGearNormalize({ items: [
      { uid: 'bqa-flower', base: 'heal_flower', from: 'quest', armorTier: 10, rarity: 'L' },
      { uid: 'other', base: 'heal_flower', from: 'quest' },
    ] });
    const quest = { Mocchi: { charm: 'bqa-flower' }, Tiger: { charm: 'other' } };
    const saved = { gear, loadout: Z.beatGearNormalizeLoadout({ quest }, gear), codex: { seen: {} }, mats: gear.mats };
    const view = Z.beatGearQuestView(saved), auto = Z.beatGearQuestApply(saved, view, { loadout: Z.beatGearQuestAuto5(saved, 'Mocchi') });
    const keep = { Mocchi: { charm: 'bqa-flower' }, Tiger: { charm: 'other' } };
    ok('5枠のおすすめ: 花だけなら今のまま。仲間が付けている花は取らない',
      Z.beatGearCommonFx(saved, 'Mocchi').healer === 1 && same(auto.loadout.quest, keep) && same(auto.gear.items, gear.items)
      && !Z.beatGearQuestAuto5(auto, 'Pixie').Pixie.charm);
    ok('旧4枠のおすすめ: 花だけなら今のまま。仲間が付けている花は取らない',
      Z.beatQuestGearFx(view.loadout, view.gear, 'Mocchi').healer === 1
      && same(Z.beatQuestAutoEquip(view.loadout, view.gear, 'Mocchi'), keep) && same(Z.beatQuestAutoEquip(keep, view.gear, 'Pixie'), keep));
  }

  // おすすめは、戦利品の「おすすめ」と同じく総合力の伸びで選ぶ(窓口 2026-12-28・r1226-402)。1品の強さの目安(レア度が先)と食い違う物で、総合力の高い方が選ばれるか。5枠と旧4枠の両方
  { const gear = Z.beatGearNormalize({ items: [
      { uid: 'rare', base: 'bell_charm', from: 'quest' }, { uid: 'strong', base: 'plain_charm', from: 'quest' }, { uid: 'flower', base: 'heal_flower', from: 'quest' }, { uid: 'mirr', base: 'monol_mirror', from: 'dungeon', rarity: 'L' } ] });
    const at = (quest) => ({ gear, loadout: Z.beatGearNormalizeLoadout({ quest }, gear), codex: { seen: {} }, mats: gear.mats }), V = { strong: 120, rare: 110, flower: 100, mirr: 130 }, worth = (u) => 1000 + (V[u] || 0);
    const five = (quest, f) => { const c = at(quest); return Z.beatGearQuestApply(c, Z.beatGearQuestView(c), { loadout: Z.beatGearQuestAuto5(c, 'Mocchi', f) }).loadout.quest; }, F5 = (p) => worth(p.common.loadout.quest.Mocchi.charm);
    const four = (lo, f) => Z.beatQuestAutoEquip(lo, Z.beatGearQuestView(at({})).gear, 'Mocchi', f), F4 = (p) => worth(p.loadout.Mocchi.charm);
    ok('おすすめ: 総合力がいちばん伸びる物を選ぶ(レア度の高い順ではない)', five({}, F5).Mocchi.charm === 'strong' && four({}, F4).Mocchi.charm === 'strong' && five({}, () => null).Mocchi.charm !== 'strong');
    ok('おすすめ: 総合力が伸びない枠は今の物のまま。仲間が付けている物は取らない', five({ Mocchi: { charm: 'strong' } }, F5).Mocchi.charm === 'strong' && five({ Tiger: { charm: 'strong' } }, F5).Mocchi.charm === 'rare' && five({ Tiger: { charm: 'strong' } }, F5).Tiger.charm === 'strong'
      && five({ Mocchi: { charm: 'mirr' } }, F5).Mocchi.charm === 'mirr' && five({ Mocchi: { charm: 'flower' } }, (p) => (p.common.loadout.quest.Mocchi.charm === 'flower' ? 1001 : 1000)).Mocchi.charm === 'flower' && four({ Mocchi: { charm: 'flower' } }, (p) => (p.loadout.Mocchi.charm === 'flower' ? 1001 : 1000)).Mocchi.charm === 'flower');
    const S = read(P + '80-screen-rhythm-quest.jsx'); ok('おすすめ: 画面のボタンは、本物の総合力(beatQuestForceRows)を渡す', /beatGearQuestAuto5\(c, key, beatQuestAutoForce\(s, key\)\)/.test(S) && /beatQuestAutoEquip\(s\.loadout, s\.gear, key, beatQuestAutoForce\(s, key\)\)/.test(S) && /const beatQuestAutoForce = [\s\S]{0,400}beatQuestForceRows\(s, \{ \.\.\.base, \.\.\.patch \}, \[m\]\)/.test(S)); }

  console.log(ng ? `\nNG ${ng} 件` : '\nすべて OK');
  process.exit(ng ? 1 : 0);
})();
