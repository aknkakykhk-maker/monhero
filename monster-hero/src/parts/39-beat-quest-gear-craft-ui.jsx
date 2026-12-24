// ── ビートクエスト: 防具とアクセの、作る・強くする・刻印の画面と動かす所(社長 12/24・台帳 r1223-433「この形で作る」) ──
// 計算は 39-beat-quest-gear-craft.jsx、保存は 80-screen-rhythm-quest.jsx の BEAT_QUEST_STORE。段の控えが読めない間は何もしない
const beatQuestGcReady = () => beatQuestGcOn() && typeof BEAT_QUEST_GEAR_BAG !== 'undefined' && BEAT_QUEST_GEAR_BAG.armorState() === 'ok';
// 物語の着け方。読めない時は null(着けている品を材料にしてしまわないよう、重ねるは止める)
const beatQuestGcRecord = (s) => { const r = beatQuestStoryEquipRead(s.storyEquipRaw, BEAT_QUEST_GEAR_BAG.get()); return r.ok ? r.record : null; };
// fn(状態) → { patch, 返す物 }。書けた時だけ、返す物を返す
const beatQuestGcDo = async (fn) => {
  if (!beatQuestGcReady()) return null; let out = null;
  const ok = await BEAT_QUEST_STORE.update((s) => { if ((s.battle && !s.battle.over) || !beatQuestGcReady()) return null; const r = fn(s); if (!r) return null; const { made, result, ...patch } = r; out = { made, result }; return patch; });
  return ok ? out : null;
};
const beatQuestGcCraftGo = async (item, rarity) => {
  const story = await beatQuestStoryLoad(); if (!beatQuestCraftOpen(story, rarity)) return null;
  const uid = beatQuestArmorUidOf(beatQuestUid()); return beatQuestGcDo((s) => beatQuestGcCraft(s, item, rarity, uid));
};
const beatQuestGcGrow = async (id, fn) => (beatQuestFarmOpen(await beatQuestStoryLoad(), id) ? beatQuestGcDo(fn) : null);
const beatQuestGcPlusGo = (uid) => beatQuestGcGrow('plus', (s) => beatQuestGcPlus(s, uid));
const beatQuestGcFuseGo = (uid, matUid) => beatQuestGcGrow('dup', (s) => { const record = beatQuestGcRecord(s); return record && beatQuestGcFuse(s, record, uid, matUid); });
const beatQuestGcLootGo = (uid) => beatQuestGcGrow('dup', (s) => beatQuestGcFuseLoot(s, uid));
const beatQuestGcMoveGo = (fromUid, id, toUid, drop = '') => beatQuestGcGrow('insc', (s) => beatQuestGcMove(s, fromUid, id, toUid, drop));

// ── 画面 ──
