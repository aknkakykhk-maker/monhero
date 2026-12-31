// ── ビートクエスト: 武器の刻印の、付くくじと移す計算(社長 12/24・台帳 r1223-359「運で付き、自分で移せる」・r1223-401。設計 docs/progress/beat-quest-farm-2026-12-24/FARM.md §3) ──
// 計算だけ(画面・読み書きは持たない)。8種の表・1つの幅・戦いの効き目は 39-beat-quest-talent.jsx、付く数・枠・移すかけらは防具とアクセと同じ表を読む
// 保存: 武器の1本(mh_beat_quest_open_weapons_v3)に項目 insc:[{ id, v }] を足すだけ。v は整数。無ければ刻印なし
const BEAT_QUEST_AI_ON = true; // 公開の印(r1226-613 社長「装備の特徴…バリエーションはどんどん増やしていい」)。切の間は、付けない・移せない。武器の1本の読み書き(39-beat-quest-arm.jsx)が insc を通す事は、検査が見張る
const beatQuestAiOn = () => BEAT_QUEST_AI_ON === true;
// レア度ごとに、1つの幅(lo〜hi)のどこからどこまでが出るか
const BEAT_QUEST_AI_BAND = Object.freeze({ N: Object.freeze([0, 0.4]), U: Object.freeze([0.2, 0.6]), R: Object.freeze([0.4, 0.8]), L: Object.freeze([0.7, 1]) });
// そのレア度の武器に付く刻印の id(「長引く」は伝説だけ)
const beatQuestAiPool = (rarity) => Object.keys(BEAT_QUEST_ARM_INSC).filter((id) => !BEAT_QUEST_ARM_INSC[id].only || BEAT_QUEST_ARM_INSC[id].only === rarity);
// 出る数の幅 [いちばん小さい数, いちばん大きい数]
const beatQuestAiRange = (id, rarity) => { const d = BEAT_QUEST_ARM_INSC[id]; return BEAT_QUEST_AI_BAND[rarity].map((k) => Math.round(d.lo + (d.hi - d.lo) * k)); };
const beatQuestAiRoll = (rarity, rnd = Math.random) => {
  const span = BEAT_QUEST_GC.insc[rarity]; if (!span) return [];
  const pick = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1)) % (hi - lo + 1), pool = beatQuestAiPool(rarity), out = [];
  for (let n = pick(...span); n > 0 && pool.length; n--) { const id = pool.splice(pick(0, pool.length - 1), 1)[0]; out.push({ id, v: pick(...beatQuestAiRange(id, rarity)) }); }
  return out;
};
// 拾った・作った武器の1本に刻印を付ける。印が切の間と、もう刻印のある武器は、受け取った物をそのまま返す
const beatQuestAiDress = (w, rnd = Math.random) => { if (!beatQuestAiOn() || !w || w.insc) return w; const insc = beatQuestAiRoll(w.rarity, rnd); return insc.length ? { ...w, insc } : w; };

// ── 移す ──
const beatQuestAiList = (w) => (w && Array.isArray(w.insc) ? w.insc : []);
// 移せる刻印の並び [{ it, x, cost }]。鍵のある武器からは取らない。drop … 入れ替えで消す刻印の id('' なら空き枠へ)
//   今は使えない刻印(新しい版の物など)も枠を1つ使っていると数え、消さない
const beatQuestAiMoves = (s, toUid, drop = '') => {
  const to = s.arms.items.find((x) => x.uid === toUid); if (!to) return [];
  const all = beatQuestAiList(to), have = all.filter((x) => x.id !== drop); if (drop ? !beatQuestArmInscOf(to).some((x) => x.id === drop) : have.length >= beatQuestArmInscMax(to)) return [];
  const at = (m) => { const d = BEAT_QUEST_ARM_INSC[m.x.id]; return d.hi > d.lo ? (m.x.v - d.lo) / (d.hi - d.lo) : 2; }; // 種類で単位が違うので、幅の中の位置で比べる
  return s.arms.items.filter((it) => it !== to && !it.lock).flatMap((it) => beatQuestArmInscOf(it).filter((x) => !have.some((y) => y.id === x.id) && beatQuestAiPool(to.rarity).includes(x.id)).map((x) => ({ it, x, cost: beatQuestRerollCost(it) })))
    .sort((a, b) => at(b) - at(a));
};
// 元の武器は残り、刻印だけなくなる。{ arms, farm } か null(かけらが足りない・記録が読めない・移せない)
const beatQuestAiMove = (s, fromUid, id, toUid, drop = '') => {
  if (!beatQuestAiOn() || !s.armOk || !s.farmOk) return null;
  const m = beatQuestAiMoves(s, toUid, drop).find((v) => v.it.uid === fromUid && v.x.id === id), farm = m && beatQuestShardPay(s, m.cost); if (!farm) return null;
  const strip = (w) => { const { insc, ...rest } = w, left = insc.filter((x) => x.id !== id); return left.length ? { ...rest, insc: left } : rest; };
  const put = (w) => { const l = beatQuestAiList(w); return { ...w, insc: drop ? l.map((x) => (x.id === drop ? { ...m.x } : x)) : [...l, { ...m.x }] }; };
  return { farm, arms: { ...s.arms, items: s.arms.items.map((w) => (w.uid === fromUid ? strip(w) : w.uid === toUid ? put(w) : w)) } };
};
