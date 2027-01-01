// ── ビートクエスト: ボス専用武器を作る計算(社長 12/24・台帳 r1223-360・400「この10本で進める」。設計 docs/progress/beat-quest-talent-2026-12-24/UNIQUES.md) ──
// 計算だけ(画面・読み書きは持たない)。10本の表と戦いの効き目は 39-beat-quest-talent.jsx、支払いは 39-beat-quest-auto.jsx の beatQuestCraftPay
// 保存: 武器の1本(mh_beat_quest_open_weapons_v3)に項目 uniq:'u_bell' を足すだけ。レア度はエピック固定。強化・重ねる・刻印は、ふつうの武器と同じ
const BEAT_QUEST_UQ_ON = false; // 公開の印(社長の合図まで切)。切の間は、作る画面に出ず、作れない
const beatQuestUqOn = () => BEAT_QUEST_UQ_ON === true;
const BEAT_QUEST_UQ_COST = Object.freeze({ loot: 30, shard: 100 }); // そのボスの素材とかけら
// 絵のある物だけ。ここに無い専用武器は、作る画面にも出さない(絵ができたら1行足す)
const BEAT_QUEST_UQ_ART = Object.freeze({ u_bell: 'uniqBell', u_stick: 'uniqStick', u_hammer: 'uniqHammer',
  u_spear: 'uniqSpear', u_axe: 'uniqAxe', u_fan: 'uniqFan', u_gauntlet: 'uniqGauntlet', u_tome: 'uniqTome', u_greatsword: 'uniqGreatsword', u_baton: 'uniqBaton' });
// 大きい名前を2行にする時の、折る所。決めた3つのほかは、最後の「の」のあと(「根しばりの/戦斧」)。「の」の無い名前は折らない
const BEAT_QUEST_UQ_NAME_BREAK = Object.freeze({ u_spear: 'まんぷく', u_greatsword: '歌をのむ', u_tome: '消えない' });
// 島の専用10本(39-beat-quest-island-arm.jsx)は、第3章を試す間だけ、その話のクリア後に1本ずつ開く。上の印とは別
const beatQuestUqIsland = (id) => (typeof BEAT_QUEST_ISLAND_UNIQUES === 'object' && Object.hasOwn(BEAT_QUEST_ISLAND_UNIQUES, String(id)) ? BEAT_QUEST_ISLAND_UNIQUES[id] : null);
const beatQuestUqIslandList = (story) => (typeof beatQuestIslandRecipes === 'function' ? beatQuestIslandRecipes(story) : []);
const beatQuestUqRow = (id) => beatQuestUqIsland(id) || (Object.hasOwn(BEAT_QUEST_UNIQUES, String(id)) ? BEAT_QUEST_UNIQUES[id] : null);
const beatQuestUqNameParts = (id) => { const { name } = beatQuestUqRow(id), head = BEAT_QUEST_UQ_NAME_BREAK[id] || name.slice(0, name.lastIndexOf('の') + 1); return head && name.startsWith(head) ? [head, name.slice(head.length)] : [name]; };
const beatQuestUqArtList = () => Object.keys(BEAT_QUEST_UNIQUES).filter((id) => Object.hasOwn(BEAT_QUEST_UQ_ART, id));
// story を渡すと、いま作れる物だけ。渡さなければ絵のある第1章の10本
const beatQuestUqList = (story = null) => (story ? [...(beatQuestUqOn() && beatQuestCraftOpen(story, 'L') ? beatQuestUqArtList() : []), ...beatQuestUqIslandList(story)] : beatQuestUqArtList());
// 専用武器なら表の1行。絵のまだ無い物・知らない物は null(ふつうの武器として見せる)
const beatQuestUqOf = (w) => (w && beatQuestUqIsland(w.uniq) ? beatQuestIslandUniqueOf(w) : w && Object.hasOwn(BEAT_QUEST_UQ_ART, String(w.uniq)) ? beatQuestUniqueOf(w) : null);
const beatQuestUqArt = (w) => (beatQuestUqOf(w) && Object.hasOwn(BEAT_QUEST_UQ_ART, w.uniq) ? BEAT_QUEST_MAT_ART[BEAT_QUEST_UQ_ART[w.uniq]] : '');
// 開くのは第10話の後
const beatQuestUqOpen = (story) => beatQuestUqList(story || {}).length > 0;
// 要る物の並び [{ id, need, have }]。形は beatQuestCraftNeeds と同じ
const beatQuestUqNeeds = (s, id) => { const row = beatQuestUqRow(id), ids = row ? beatQuestMatsOf('', row.ep) : null; return ids ? beatQuestNeedRows(s, [[ids[1], BEAT_QUEST_UQ_COST.loot], ['shard', BEAT_QUEST_UQ_COST.shard]]) : null; };
const beatQuestUqMake = (id, uid = '') => { const { form } = beatQuestUqRow(id); return { uid, form, rarity: 'R', tier: beatQuestArmRank(form, 'R'), plus: 0, dup: 0, uniq: id }; };
// 1本作る。{ arms, farm } か、できない時 null。うっかり分解しないよう、鍵をかけて渡す
const beatQuestUqCraft = (s, id, uid) => ((beatQuestUqOn() && beatQuestUqArtList().includes(id)) || (s.storyOk === true && beatQuestUqIslandList(s.story).includes(id)) ? beatQuestCraftPay(s, beatQuestUqNeeds(s, id), () => beatQuestArmDress({ ...beatQuestUqMake(id, uid), lock: true, isNew: true })) : null);
// 1体に1本まで。その枠へ持たせると、ほかの枠の専用武器と重なるか
const beatQuestUqClash = (wield, arms, key, slot, uid) => {
  const at = (u) => { const w = arms.items.find((x) => x.uid === u); return beatQuestUniqueOf(w) || (w && beatQuestUqIsland(w.uniq) ? beatQuestIslandUniqueOf(w) : null); }; if (!uid || !at(uid)) return false;
  return (Object.hasOwn(wield || {}, key) ? wield[key] : []).some((u, i) => i !== slot && !!u && u !== uid && !!at(u));
};
