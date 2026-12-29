// ビートクエストの装備を使い切る時だけ、3つのデータの付け方を合わせて調べる。
// 付け替え・戦いには選んだデータの並びを使う。選ぶ画面を止めた時も保護は続ける。
const beatQuestSlotWornRead = async () => {
  const box = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  const read = async (key, n) => {
    const text = await beatQuestSlotRaw(beatQuestSlotKey(key, n));
    if (text == null) return null;
    const data = JSON.parse(text);
    if (data === null) return null; // 削除済み
    if (!box(data)) throw Error('装備の記録が読めません');
    return data;
  };
  const all = async (get) => {
    const owners = new Map(), failed = [];
    const rows = await Promise.all([1, 2, 3].map((n) => get(n).catch(() => null)));
    rows.forEach((ids, i) => {
      if (!ids || !ids.every((uid) => uid === null || typeof uid === 'string')) { failed.push(i + 1); return; }
      for (const uid of new Set(ids)) if (uid) owners.set(uid, [...(owners.get(uid) || []), i + 1]);
    });
    return { owners, failed };
  };
  const [arms, weapons, gear] = await Promise.all([
    all(async (n) => {
      const rows = Object.values(await read(BEAT_QUEST_ARM_WIELD_KEY, n) || {});
      return rows.every(Array.isArray) ? rows.flat() : null;
    }),
    all(async (n) => {
      const [main, sub] = await Promise.all([read(BEAT_QUEST_WIELD_KEY, n), read(BEAT_QUEST_WIELD_SUB_KEY, n)]);
      const rows = Object.values(sub || {});
      return rows.every(Array.isArray) ? [...Object.values(main || {}), ...rows.flat().map((x) => x?.u)] : null;
    }),
    all(async (n) => {
      const [bag, story] = await Promise.all([read(BEAT_QUEST_GEAR_BAG_KEYS.loadout, n), read(BEAT_QUEST_STORY_EQUIP_KEY, n)]);
      if (story && !beatQuestStoryEquipShapeOk(story)) return null;
      if (bag && (!box(bag.quest) || !Object.values(bag.quest).every(box))) return null;
      return [...Object.values(bag?.quest || {}).flatMap(Object.values),
        ...Object.values(story?.members || {}).flatMap((row) => [row.armor, ...row.acc])];
    }),
  ]);
  return { arms, weapons, gear };
};
// 表示用の控え。読めないデータがあれば、その種類の消費だけを止める。
const beatQuestSlotWornText = (s, kind, uid) => {
  const view = s.slotWorn?.[kind];
  if (!view) return '';
  const ids = view.owners.get(uid);
  if (ids) return `データ${ids.join('・')}で装備中`;
  return view.failed.length ? `データ${view.failed.join('・')}読込不可` : '';
};
// 同じ品はあるが材料にできない時、どのデータで使っているかをまとめて出す。
const beatQuestSlotMaterialText = (s, kind, same) => {
  const view = s.slotWorn?.[kind];
  if (!view) return '';
  const ids = new Set(s[kind].items.filter(same).flatMap((it) => view.owners.get(it.uid) || []));
  return ids.size ? `データ${[...ids].sort().join('・')}で装備中` : '';
};
// 保存の鍵を取った後、実際になくなる品があれば現物から調べ直す。まとめて使う時も1つでもあれば止める。
const beatQuestSlotConsumeBlocked = async (state, patch) => {
  const gone = [];
  for (const kind of ['gear', 'arms', 'weapons']) {
    if (!patch[kind]?.items) continue;
    const left = new Set(patch[kind].items.map((it) => it.uid));
    for (const it of state[kind].items) if (!left.has(it.uid)) gone.push([kind, it.uid]);
  }
  if (!gone.length) return null;
  const view = await beatQuestSlotWornRead();
  return gone.some(([kind, uid]) => view[kind].failed.length || view[kind].owners.has(uid)) ? view : null;
};
