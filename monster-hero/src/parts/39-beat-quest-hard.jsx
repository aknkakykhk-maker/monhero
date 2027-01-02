// ── ビートクエスト: 強化素材7種の使い道(社長 r1226-694・案は docs/progress/beat-quest-honkokai-2026-12-31/KYOUKA-SOZAI.md)。武器・防具・アクセのどれにも使える ──
//   かがやき石 … どの装備も1凸できる(下の「配る限凸素材」)/ 七色毛玉 … 強化は失敗しなくなったので、使い道が無い。配らず、持っていても使えないまま残す(減らさない・消さない。社長 r1226-950)
//   銀・金のかたまり … 限界突破の「同じ品」1つの代わり(銀 ふつう・レア / 金 エピック・伝説)
//   パパス杉の丸太 … 3つで刻印の枠を1つ増やす(1品に1回。品の項目 lb。防具とアクセは、前の「限界突破」と同じ項目)
//   エメラルド … 刻印を1つ、別の種類に作り直す / 金剛石 … 刻印の数を引き直す(前より下がらない)
// 素材は道具の袋 mh_beat_quest_items_v1 の数。減らすのと、品が変わるのは、必ず1回の更新で一緒に書く
// 公開の印 BEAT_QUEST_HM_ON と beatQuestHmOn は 39-beat-quest-items.jsx(素材の1行の文がそこにあり、先に読まれるため)
const BEAT_QUEST_HM = Object.freeze({ slotCost: 3, ingot: Object.freeze({ N: 'silver', U: 'silver', R: 'gold', L: 'gold' }) });
const beatQuestHmHave = (s, id) => (beatQuestHmOn() && s && s.items && Number.isFinite(s.items[id]) ? Math.max(0, Math.floor(s.items[id])) : 0);
// n 個使った後の袋。足りない時は null
const beatQuestHmPay = (s, id, n = 1) => (beatQuestHmHave(s, id) < n ? null : beatQuestNormalizeItems({ ...s.items, [id]: s.items[id] - n }));
const beatQuestHmIngot = (rarity) => BEAT_QUEST_HM.ingot[rarity] || '';

// ── 配る限凸素材(社長 r1226-951「たまには限凸素材をイベントとかで配る想定」) ── 絵と名前は「かがやき石」のまま。1つで、武器・防具・アクセのどれでも1凸
//   使う所は、持っている人にだけ出る。配る口(beatQuestStoneGift)の印は切。入れるまで、だれも持たない
const BEAT_QUEST_STONE = 'kagayaki', BEAT_QUEST_STONE_GIFT_ON = false;
const beatQuestStoneHave = (s) => (s && s.items && Number.isFinite(s.items[BEAT_QUEST_STONE]) ? Math.max(0, Math.floor(s.items[BEAT_QUEST_STONE])) : 0);
const beatQuestStonePay = (s) => (beatQuestStoneHave(s) ? beatQuestNormalizeItems({ ...s.items, [BEAT_QUEST_STONE]: s.items[BEAT_QUEST_STONE] - 1 }) : null);
const beatQuestStoneArm = (s, uid) => { const w = s.armOk ? s.arms.items.find((x) => x.uid === uid) : null, items = w && w.dup < BEAT_QUEST_LIMIT.max ? beatQuestStonePay(s) : null; return items ? beatQuestHmArmPut(s, w, { ...w, dup: w.dup + 1 }, items) : null; };
const beatQuestStoneGear = (s, uid) => { const it = s.farmOk ? s.gear.items.find((x) => x.uid === uid) : null, have = it ? beatQuestGcDup(s.farm, uid) : 0, items = it && beatQuestArmorTierOf(it) && beatQuestGcKind(it) && have < BEAT_QUEST_LIMIT.max ? beatQuestStonePay(s) : null; return items ? { items, farm: beatQuestGcDupSet(s.farm, uid, have + 1) } : null; };
// イベントで配る。event … その配る物の名前。同じ名前では1回だけ(周回の記録の項目 stoneGot に残す)。{ items, farm } か null
const beatQuestStoneGift = (s, event, n = 1, on = BEAT_QUEST_STONE_GIFT_ON) => {
  const got = s.farm && s.farm.raw && s.farm.raw.stoneGot, had = got && typeof got === 'object' && !Array.isArray(got) ? got : {}; if (!on || !s.farmOk || !/^[\w-]{1,40}$/.test(event) || !Number.isInteger(n) || n < 1 || Object.hasOwn(had, event)) return null;
  return { items: beatQuestNormalizeItems({ ...s.items, [BEAT_QUEST_STONE]: beatQuestStoneHave(s) + n }), farm: { ...s.farm, raw: { ...(s.farm.raw || {}), stoneGot: { ...had, [event]: n } } } };
};

// ── 武器 ── どれも (状態) → 書き換える物。できない時は null で、何も減らさない
const beatQuestHmArmPut = (s, w, next, items) => ({ items, arms: { ...s.arms, items: s.arms.items.map((x) => (x === w ? next : x)) } });
const beatQuestHmArmDup = (s, uid) => { const w = s.arms.items.find((x) => x.uid === uid), items = w && w.dup < BEAT_QUEST_ARM_GROW.dupMax ? beatQuestHmPay(s, beatQuestHmIngot(w.rarity)) : null; return items ? beatQuestHmArmPut(s, w, { ...w, dup: w.dup + 1 }, items) : null; };
const beatQuestHmArmSlot = (s, uid) => { const w = s.arms.items.find((x) => x.uid === uid), items = w && !w.lb && beatQuestAiOn() ? beatQuestHmPay(s, 'papas', BEAT_QUEST_HM.slotCost) : null; return items ? beatQuestHmArmPut(s, w, { ...w, lb: true }, items) : null; };
// 刻印を1つ作り直す(emerald … 別の種類 / diamond … 数だけ)。数の幅は、拾った時と同じ
const beatQuestHmArmPool = (w) => beatQuestAiPool(w.rarity).filter((id) => !beatQuestAiList(w).some((x) => x.id === id));
const beatQuestHmArmTop = (w, id) => beatQuestAiRange(id, w.rarity)[1];
const beatQuestHmArmInsc = (s, uid, at, id, rnd = Math.random) => {
  const w = s.arms.items.find((x) => x.uid === uid), was = w && beatQuestAiOn() ? beatQuestArmInscOf(w).find((x) => x.id === at) : null; if (!was || !['emerald', 'diamond'].includes(id)) return null;
  const pick = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1)) % (hi - lo + 1), pool = beatQuestHmArmPool(w); if (id === 'emerald' ? !pool.length : was.v >= beatQuestHmArmTop(w, at)) return null;
  const items = beatQuestHmPay(s, id); if (!items) return null; const to = id === 'emerald' ? pool[pick(0, pool.length - 1)] : at, v = pick(...beatQuestAiRange(to, w.rarity)), made = { id: to, v: id === 'emerald' ? v : Math.max(was.v, v) };
  return { ...beatQuestHmArmPut(s, w, { ...w, insc: w.insc.map((x) => (x.id === at ? { ...x, ...made } : x)) }, items), made };
};

// ── 防具とアクセ ──
const beatQuestHmGcOk = (s, it) => !!it && s.farmOk && beatQuestGcOn() && !!beatQuestGcKind(it);
const beatQuestHmGcPut = (s, it, next, items) => ({ items, gear: { items: s.gear.items.map((x) => (x === it ? next : x)) } });
const beatQuestHmGcDup = (s, uid) => { const it = s.gear.items.find((x) => x.uid === uid), have = it ? beatQuestGcDup(s.farm, uid) : 0, items = beatQuestHmGcOk(s, it) && have < BEAT_QUEST_ARM_GROW.dupMax ? beatQuestHmPay(s, beatQuestHmIngot(beatQuestGcRarity(it))) : null; return items ? { items, farm: beatQuestGcDupSet(s.farm, uid, have + 1) } : null; };
const beatQuestHmGcSlot = (s, uid) => { const it = s.gear.items.find((x) => x.uid === uid), items = beatQuestHmGcOk(s, it) && !it.lb ? beatQuestHmPay(s, 'papas', BEAT_QUEST_HM.slotCost) : null; return items ? beatQuestHmGcPut(s, it, { ...it, lb: true }, items) : null; };
const beatQuestHmGcTop = (it, id) => Math.max(1, Math.round(BEAT_QUEST_INSC_BY_ID[id].max * (BEAT_QUEST_INSC_RULE[beatQuestGcRarity(it)] || BEAT_QUEST_INSC_RULE.N).hi));
const beatQuestHmGcInsc = (s, uid, at, id, rnd = Math.random) => {
  const it = s.gear.items.find((x) => x.uid === uid), was = ((it && it.insc) || []).find((x) => x.id === at); if (!was || !beatQuestHmGcOk(s, it) || !['emerald', 'diamond'].includes(id)) return null;
  const pool = beatQuestGcRerollPool(it), rule = BEAT_QUEST_INSC_RULE[beatQuestGcRarity(it)] || BEAT_QUEST_INSC_RULE.N; if (id === 'emerald' ? !pool.length : was.v >= beatQuestHmGcTop(it, at)) return null;
  const items = beatQuestHmPay(s, id); if (!items) return null; const to = id === 'emerald' ? pool[Math.floor(rnd() * pool.length) % pool.length] : at, v = Math.max(1, Math.round(BEAT_QUEST_INSC_BY_ID[to].max * (rule.lo + rnd() * (rule.hi - rule.lo)))), made = { id: to, v: id === 'emerald' ? v : Math.max(was.v, v) };
  return { ...beatQuestHmGcPut(s, it, { ...it, insc: it.insc.map((x) => (x.id === at ? made : x)) }, items), made };
};
