// データ1の名前は既存のまま。実際に読む・書く時だけ、個別の名簿にある物に番号を付ける。
// この印を切るとデータ1で開く。2・3の記録と装備の保護は残す。
const BEAT_QUEST_SLOTS_ON = true;
const BEAT_QUEST_SLOT_PREFIX = BEAT_QUEST_PARTY_KEY.slice(0, -'party_v2'.length);
const BEAT_QUEST_SLOT_PICK = BEAT_QUEST_SLOT_PREFIX + 'slot_v1';
const BEAT_QUEST_SLOT_PLAYED = BEAT_QUEST_SLOT_PREFIX + 'played_v1';
const BEAT_QUEST_SLOT_REPLAYS = BEAT_QUEST_SLOT_PREFIX + 'replays_v1';
const BEAT_QUEST_SLOT_PERKS = BEAT_QUEST_SLOT_PREFIX + 'perks_v1';
const BEAT_QUEST_SLOT_PRIVATE = new Set([
  'starter_v2', 'party_v2', 'tavern_v2', 'story_v2', 'tutorial_v2', 'guide_v1', 'train_intro_v1', 'resume_v1', 'replays_v1',
  'wield_v2', 'wield_sub_v2', 'wield_v3', 'story_equip_v1', 'bag_loadout_v2', 'tx_v2', 'tavern_tx_v2', 'played_v1', 'perks_v1',
].map((s) => BEAT_QUEST_SLOT_PREFIX + s));
const BEAT_QUEST_SLOT_SHARED = new Set([
  'weapons_v2', 'weapons_v3', 'bag_v2', 'bag_armor_v2', 'bag_book_v2', 'combo_v1', 'farm_v1',
  'weekly_v2', 'train_daily_v1', 'best_v2', 'tech_rate_v1', 'ui_v2',
].map((s) => BEAT_QUEST_SLOT_PREFIX + s));
// 公開時にも名前が変わらない成績とオプション。
for (const key of ['mh_beat_quest_rank_v1', 'mh_beat_quest_play_v1', 'mh_beat_quest_volume_v1', 'mh_beat_quest_wield_see_v1', 'mh_beat_quest_wear_see_v1']) BEAT_QUEST_SLOT_SHARED.add(key);
if (typeof BEAT_QUEST_ITEMS_ON !== 'undefined' && BEAT_QUEST_ITEMS_ON) {
  BEAT_QUEST_SLOT_SHARED.add(BEAT_QUEST_ITEMS_KEY);
  BEAT_QUEST_SLOT_PRIVATE.add(BEAT_QUEST_ITEM_RUN_KEY);
  BEAT_QUEST_SLOT_PRIVATE.add(BEAT_QUEST_ITEM_SET_KEY);
}
const beatQuestSlotHandles = (key) => BEAT_QUEST_SLOT_PRIVATE.has(key) || BEAT_QUEST_SLOT_SHARED.has(key);
const beatQuestSlotPickRaw = () => {
  try { return window.localStorage.getItem(BEAT_QUEST_SLOT_PICK); } catch (_) { return undefined; }
};
const BEAT_QUEST_SLOT_START = BEAT_QUEST_SLOTS_ON ? beatQuestSlotPickRaw() : null;
// 同じ番号を消した時にも、前の画面と区別するため番号と世代を1つのキーで扱う。
const beatQuestSlotPick = (raw) => {
  try {
    const v = JSON.parse(raw);
    if ([1, 2, 3].includes(v)) return { n: v, rev: 0 };
    if ([1, 2, 3].includes(v?.n) && Number.isSafeInteger(v.rev) && v.rev > 0) return v;
  } catch (_) { /* 変な値は1 */ }
  return { n: 1, rev: 0 };
};
const BEAT_QUEST_SLOT = beatQuestSlotPick(BEAT_QUEST_SLOT_START).n;
const beatQuestSlotKey = (key, n = BEAT_QUEST_SLOT) => {
  if (n === 1 || !BEAT_QUEST_SLOT_PRIVATE.has(key)) return key;
  if (n !== 2 && n !== 3) throw Error('データの番号を確認してください');
  return BEAT_QUEST_SLOT_PREFIX + 'slot' + n + '_' + key.slice(BEAT_QUEST_SLOT_PREFIX.length);
};
const beatQuestSlotRaw = async (key) => window.storage ? (await window.storage.get(key, false))?.value : window.localStorage.getItem(key);

// 切り替えはページを開き直して、案内や戦いの途中の状態を持ち越さない。
// 別の窓で一度でも替わったら、番号を戻しても、この窓では再開しない。
let beatQuestSlotOld = false;
const beatQuestSlotStop = () => {
  if (beatQuestSlotOld) return;
  beatQuestSlotOld = true;
  window.dispatchEvent(new Event('beat-quest-stale'));
};
const beatQuestSlotStale = () => {
  if (BEAT_QUEST_SLOTS_ON && beatQuestSlotPickRaw() !== BEAT_QUEST_SLOT_START) beatQuestSlotStop();
  return beatQuestSlotOld;
};
if (BEAT_QUEST_SLOTS_ON && typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('storage', (e) => {
    if (e.key === BEAT_QUEST_SLOT_PICK && e.newValue !== BEAT_QUEST_SLOT_START) beatQuestSlotStop();
  });
  window.addEventListener('pageshow', beatQuestSlotStale);
}
const beatQuestSlotCanWrite = () => !isStorageWriteBlocked() && !beatQuestSlotStale() && (!BEAT_QUEST_SLOTS_ON || BEAT_QUEST_SLOT_START !== undefined);
// 復元直後など、他の番号に共有品の書きかけがある間はそちらの復旧を優先する。
const beatQuestSlotPending = async () => {
  for (const n of [1, 2, 3]) {
    if (n === BEAT_QUEST_SLOT) continue;
    const raw = await beatQuestSlotRaw(beatQuestSlotKey(BEAT_QUEST_TX_KEY, n));
    if (raw == null || raw === 'null') continue;
    let tx;
    try { tx = beatQuestTxOf(JSON.parse(raw)); } catch (_) { continue; }
    if (tx && (tx.bag || Object.keys(tx.set).some((key) => BEAT_QUEST_SLOT_SHARED.has(key)))) return n;
  }
  return 0;
};
// 容量不足でも、別の遊びの履歴を短くしたり、保存できない値をメモリに残したりしない。
const beatQuestSlotWrite = async (base, val) => {
  if (!beatQuestSlotHandles(base) || !beatQuestSlotCanWrite()) return false;
  if (BEAT_QUEST_SLOT_SHARED.has(base) && await beatQuestSlotPending()) return false;
  if (!beatQuestSlotCanWrite()) return false;
  const key = beatQuestSlotKey(base), raw = JSON.stringify(val);
  if (typeof raw !== 'string') return false;
  try {
    if (window.storage) await window.storage.set(key, raw, false);
    else window.localStorage.setItem(key, raw);
    return (await beatQuestSlotRaw(key)) === raw;
  } catch (_) { return false; }
};
const beatQuestSlotRead = async (base, def) => {
  const key = beatQuestSlotKey(base), raw = await beatQuestSlotRaw(key);
  if (raw == null) return def;
  try { return parseStoredOrStash(key, raw); } catch (_) { return def; }
};
// 選択前の端末でも、引き継いだ記録や相棒を決める前の中断があれば切り替えられる。
const beatQuestHasAdventure = async () => {
  if (BEAT_QUEST_SLOT_START !== null) return true;
  try {
    for (const n of [1, 2, 3]) {
      for (const base of [BEAT_QUEST_STORY_KEY, BEAT_QUEST_RESUME_KEY, BEAT_QUEST_STARTER_KEY, BEAT_QUEST_PARTY_KEY]) {
        const raw = await beatQuestSlotRaw(beatQuestSlotKey(base, n));
        if (raw != null && raw !== 'null') return true;
      }
    }
    return false;
  } catch (_) { return true; }
};

// 選んだ時に表示した記録と、最後の確認時の記録を同じ保存先で照合する。
const beatQuestSlotSnapshot = async (n) => {
  const keys = [...BEAT_QUEST_SLOT_PRIVATE].map((key) => n === 1 && key === BEAT_QUEST_SLOT_PERKS ? BEAT_QUEST_FARM_KEY : beatQuestSlotKey(key, n));
  return new Map(await Promise.all(keys.map(async (key) => [key, await beatQuestSlotRaw(key)])));
};
const beatQuestSlotRows = async () => Promise.all([1, 2, 3].map(async (n) => {
  const snapshot = await beatQuestSlotSnapshot(n);
  const get = (base) => {
    const raw = snapshot.get(beatQuestSlotKey(base, n));
    if (raw == null) return null;
    try { return JSON.parse(raw); } catch (_) { return {}; }
  };
  const [pick, team, progress, played, resume, tut] = [BEAT_QUEST_STARTER_KEY, BEAT_QUEST_PARTY_KEY, BEAT_QUEST_STORY_KEY, BEAT_QUEST_SLOT_PLAYED, BEAT_QUEST_RESUME_KEY, BEAT_QUEST_TUTORIAL_KEY].map(get);
  // 開いただけの案内の印は冒険ではない。途中まで読んだ第0章などは続きのあるデータ。
  const begun = Array.isArray(tut?.seen) && tut.seen.some((id) => ['opening-parcel','opening-young','opening-trip-done'].includes(id));
  // 読めない値のある記録は、空きとみなさない。
  const unreadable = [...snapshot.values()].some((raw) => { try { if (raw != null) JSON.parse(raw); return false; } catch (_) { return true; } });
  return { n, snapshot, unreadable, used: unreadable || begun || [pick, team, progress, resume].some((v) => v !== null), starter: beatQuestNormalizeStarter(pick),
    party: beatQuestNormalizeParty(team), story: beatQuestStoryNormalize(progress),
    date: Number.isSafeInteger(played) && played > 0 && played <= 8640000000000000 ? played : 0 };
}));

// 開き直した行き先は履歴だけに置く。保存の鍵と形は増やさない。
// 旧 true や期限切れ・壊れた印は、記録に触れずモード選びへ。一回取り除けた時だけ直行。
const BEAT_QUEST_SLOT_RETURN_TTL = 60000;
const beatQuestSlotReturnSet = (selection, kind) => {
  try {
    if (beatQuestSlotPickRaw() !== JSON.stringify(selection)) return false;
    const mark = { v: 1, n: selection.n, rev: selection.rev, at: Date.now(), kind };
    window.history.replaceState({ ...window.history.state, beatQuestReturn: mark }, '');
    const actual = window.history.state?.beatQuestReturn;
    return !!actual && Object.keys(mark).every((k) => actual[k] === mark[k]);
  } catch (_) { return false; }
};
const beatQuestSlotReturnTake = () => {
  let state;
  try { state = window.history.state; } catch (_) { return null; }
  if (!state || !Object.hasOwn(state, 'beatQuestReturn')) return null;
  try {
    const { beatQuestReturn: mark, ...rest } = state;
    // 消えたことを確かめてから読む。履歴が書けなければ直行しない。
    window.history.replaceState(rest, '');
    if (window.history.state && Object.hasOwn(window.history.state, 'beatQuestReturn')) return 'mode';
    const pick = JSON.parse(beatQuestSlotPickRaw()), age = Date.now() - mark?.at;
    if (!mark || mark.v !== 1 || !['enter','mode'].includes(mark.kind) || ![1,2,3].includes(mark.n) || !Number.isSafeInteger(mark.rev) || mark.rev <= 0 ||
        !Number.isSafeInteger(mark.at) || age < 0 || age > BEAT_QUEST_SLOT_RETURN_TTL || !pick || pick.n !== mark.n || pick.rev !== mark.rev ||
        BEAT_QUEST_SLOT_START !== beatQuestSlotPickRaw() || BEAT_QUEST_SLOT !== mark.n || beatQuestSlotStale()) return 'mode';
    return mark.kind;
  } catch (_) { return 'mode'; }
};
// 番号を替える前に、共有品を含むまとめ書きを終えたことを確かめる。
// 削除は名簿の中だけ。空の値も書き出しに含め、復元先の以前の記録と混ざらないようにする。
const beatQuestSlotChoose = async (n, erase = false, snapshot = null) => {
  if (!BEAT_QUEST_SLOTS_ON || !beatQuestOpen() || ![1, 2, 3].includes(n) || !beatQuestSlotCanWrite() || window.storage) return false;
  try {
    const ok = await beatQuestAlone(async () => {
      const ls = window.localStorage;
      if ((erase && await beatQuestSlotPending()) || !beatQuestSlotCanWrite()) return false;
      // 読めない値は残す。別の番号を開くだけなら復旧不能な印に閉じ込めない。
      const read = (key) => {
        const raw = ls.getItem(key);
        try { return JSON.parse(raw); } catch (_) { return null; }
      };
      for (const i of erase ? [n, BEAT_QUEST_SLOT] : [BEAT_QUEST_SLOT]) {
        if (beatQuestTxOf(read(beatQuestSlotKey(BEAT_QUEST_TX_KEY, i)))) return false;
        const tavern = read(beatQuestSlotKey(BEAT_QUEST_TAVERN_TX_KEY, i));
        if (tavern !== null && (erase || beatQuestTavernTxValid(tavern))) return false;
      }
      const armor = read(BEAT_QUEST_ARMOR_META_KEY);
      if (armor?.pending) {
        if (erase) return false;
        const owner = armor.pending.slot ?? 1, gear = read(BEAT_QUEST_GEAR_BAG_KEYS.gear);
        // 復旧できる時だけ、書きかけを持つ番号へ戻る。
        try { if (owner !== n && beatGearArmorRead(gear, armor, owner)) return false; }
        catch (_) { /* 読めない時は元の記録を残す */ }
      }
      const writes = new Map();
      if (snapshot && [...snapshot].some(([key, value]) => ls.getItem(key) !== value)) {
        beatQuestSlotStop();
        return false;
      }
      if (erase) {
        const farm = n === 1 && JSON.parse(ls.getItem(BEAT_QUEST_FARM_KEY));
        if (farm && Object.hasOwn(farm, 'perks')) {
          if (farm.v !== 1) return false;
          delete farm.perks;
          writes.set(BEAT_QUEST_FARM_KEY, JSON.stringify(farm));
        }
        for (const key of BEAT_QUEST_SLOT_PRIVATE) {
          if (n === 1 && key === BEAT_QUEST_SLOT_PERKS) continue;
          const empty = key === BEAT_QUEST_SLOT_REPLAYS ? { reset: true, seen: [] } : key === BEAT_QUEST_STORY_EQUIP_KEY ? { v: 1, importedFrom: 'bag_loadout_v2', members: {} } : null;
          writes.set(beatQuestSlotKey(key, n), JSON.stringify(empty));
        }
      }
      const rev = beatQuestSlotPick(BEAT_QUEST_SLOT_START).rev;
      const selection = { n: erase ? BEAT_QUEST_SLOT : n, rev: rev < Number.MAX_SAFE_INTEGER ? rev + 1 : 1 };
      writes.set(BEAT_QUEST_SLOT_PICK, JSON.stringify(selection));
      // ここからは同期。失敗したら元の字をそのまま戻す。長くなる物を先に試す。
      const plan = [...writes].map(([key, raw]) => ({ key, raw, old: ls.getItem(key) })).filter((w) => w.old !== w.raw);
      const growth = (w) => w.raw.length - (w.old || '').length;
      const done = [];
      try {
        for (const w of plan.sort((a, b) => growth(b) - growth(a))) {
          ls.setItem(w.key, w.raw);
          done.push(w);
          if (ls.getItem(w.key) !== w.raw) throw Error('保存できません');
        }
      } catch (_) {
        for (const w of done.reverse()) {
          if (w.old === null) ls.removeItem(w.key);
          else ls.setItem(w.key, w.old);
        }
        return false;
      }
      beatQuestSlotOld = true;
      return selection;
    });
    if (ok) {
      beatQuestSlotReturnSet(ok, erase ? 'mode' : 'enter');
      window.location.reload();
    }
    return !!ok;
  } catch (_) { return false; }
};
// 最終日は進みの確定後にだけ更新。日付を書けなくても、確定した戦いをやり直さない。
let beatQuestSlotToday = '';
const beatQuestSlotTouch = async () => {
  if (!BEAT_QUEST_SLOTS_ON) return;
  const now = new Date(), day = now.toDateString();
  if (beatQuestSlotToday !== day && await beatQuestSlotWrite(BEAT_QUEST_SLOT_PLAYED, now.getTime())) beatQuestSlotToday = day;
};

// 回想の旧記録はデータ1でそのまま参照。新たに見た話は専用の印だけに書く。
const beatQuestSlotReplayRead = () => {
  try {
    const saved = JSON.parse(window.localStorage.getItem(beatQuestSlotKey(BEAT_QUEST_SLOT_REPLAYS)));
    if (saved === null) return { reset: false, seen: [] };
    return Array.isArray(saved?.seen) ? saved : null;
  } catch (_) { return null; }
};
const beatQuestSlotReplayMark = (id) => beatQuestAlone(async () => {
  const prev = beatQuestSlotReplayRead();
  if (!prev || prev.seen.includes(id)) return prev;
  const next = { ...prev, seen: [...prev.seen, id] };
  return await beatQuestSlotWrite(BEAT_QUEST_SLOT_REPLAYS, next) ? next : prev;
});
