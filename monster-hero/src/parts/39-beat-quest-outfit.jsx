// ── ビートクエストの「隊の1体 → 装備を着けた姿」の入口(社長 r1226-845「全部の場面で直す(お話の中も含む)」) ──
// モンスターの全身を出す所は、必ず <BeatQuestBody m={隊の1体} /> を使う(80-screen-rhythm-quest.jsx)。何も書かなければ、今の装備を着けた姿で出る。
//   wear … 渡さない: 今の装備 / 装備一式の物: それを着けた姿(下書きの装備など) / 'keep': 渡した m のまま(戦いの始まりに着けた姿・替える画面の試着) / 'off': 着けない(わけを横に書く)
// 染色は m.colors から、同じ1枚に焼かれる。「装備の表示」で消した部位は、BEAT_QUEST_WIELD.look が外す。
// 読むだけで、保存・戦いの計算には触らない。着せ忘れと直書きは tools/mode/beat-quest-outfit-check.js が止める
const BEAT_QUEST_OUTFIT_PX = 300; // 戦いの外で焼く大きさ。どの画面も同じにして、1度着せた絵を使い回す
// 着けた姿の m を返す。隊に居ない子・印が切の間・着ける物が無い時は、渡した m のまま
const beatQuestOutfit = (m, equip = null) => {
  if (!m || m.wield || m.worn || m.tryOn || !beatQuestWieldOn()) return m; // もう着けている(戦いの隊員・試着)
  if (equip) return BEAT_QUEST_WIELD.dress(m, equip);
  const s = BEAT_QUEST_STORE.get(), key = beatQuestMemberKey(m), L = (s.party && s.party.members) || [];
  return L.some((x) => beatQuestMemberKey(x) === key) ? BEAT_QUEST_WIELD.dress(m, beatQuestEquipOf(s, true)) : m;
};
// 装備・隊が替わったら、出ている絵もその場で替える
const useBeatQuestOutfit = (m, wear) => {
  const now = wear === undefined || wear === null, [, tick] = React.useState(0);
  React.useEffect(() => (now ? BEAT_QUEST_STORE.subscribe(() => tick((n) => n + 1)) : undefined), [now]);
  return wear === 'keep' || wear === 'off' ? m : beatQuestOutfit(m, now ? null : wear);
};
// お話に立つ種族 sp の姿の元: 隊の自分の子 → 本編から連れてきた子 → 隊に居ない種族は、ふだんの姿
const beatQuestCastMon = (sp) => { const L = (BEAT_QUEST_STORE.get().party.members || []).filter((x) => x && x.sp === sp); return L.find((x) => !x.from) || L[0] || { sp }; };
// 場面を開く前に、隊の姿を1体ずつ着せておく(開いた時に、着ける前の姿を見せない)。戻り値で止める
const beatQuestOutfitWarm = (wait = 0, px = BEAT_QUEST_OUTFIT_PX) => {
  let stop = false, t = 0; const jobs = [];
  const go = () => {
    if (stop || !jobs.length) return; const m = jobs.shift(), colors = Array.isArray(m.colors) ? m.colors : [];
    void beatQuestBakeArt('body', m.sp, colors, px, false, BEAT_QUEST_WIELD.look(m)).catch(() => null).then(() => { if (!stop) t = setTimeout(go, 60); });
  };
  t = setTimeout(() => { try { for (const m of BEAT_QUEST_STORE.get().party.members || []) { const x = beatQuestOutfit(m); if (x !== m && !beatQuestBeforeSrc(m.sp) && BEAT_QUEST_WIELD.look(x)) jobs.push(x); } } catch (_) { /* 先に作れなくても、出す時に作る */ } go(); }, wait);
  return () => { stop = true; clearTimeout(t); };
};
// 隊の姿を大きく出す時の大きさ: もう焼いてある物があれば、その大きさを使う(待たせない)。無ければ、いちばん前
const beatQuestOutfitPx = (list, sizes) => sizes.find((px) => list.every((m0) => { const m = beatQuestOutfit(m0), a = m && (m.wield || m.worn) ? BEAT_QUEST_WIELD.look(m) : null; return beatQuestArtDone.has(beatQuestArtKey('body', m.sp, Array.isArray(m.colors) ? m.colors : [], px, !!beatQuestBeforeSrc(m.sp), a)); })) || sizes[0];
