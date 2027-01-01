const _memStore = {};
const hasWinStorage = () => typeof window !== 'undefined' && !!window.storage;
const hasLocalStorage = () => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const k = '__mh_ls_test__'; window.localStorage.setItem(k, '1'); window.localStorage.removeItem(k);
    return true;
  } catch { return false; }
};

// 保存の JSON が壊れていて読めなかったときは、壊れた元の文字列を別のキー(mh_corrupt_<元のキー>_v1)へ退避してから既定値を返す(2026-10-27)。
// ★読んでから作り直して書く所(ギフト・持ち物・ポイントなど)は、既定値から作り直して元のキーへ書くので、壊れた中身はそこで消える。
//   あとから手で直せるよう、消える前の文字列を残しておく。最初に見つけた壊れ方を残す(すでにあれば書かない)。足すだけで、元のキーには触らない
const CORRUPT_STORE_PREFIX = 'mh_corrupt_';
const stashCorruptStoreValue = (key, raw) => {
  try {
    if (typeof window === 'undefined' || !window.localStorage || typeof raw !== 'string') return;
    if (String(key).startsWith(CORRUPT_STORE_PREFIX)) return;
    const backupKey = `${CORRUPT_STORE_PREFIX}${key}_v1`;
    if (window.localStorage.getItem(backupKey) !== null) return;
    window.localStorage.setItem(backupKey, raw);
  } catch { /* 退避できなくても読み込みは止めない */ }
};
// 読めなかったときは退避してから、今までどおり投げる(呼ぶ側の流れ=メモリの控え→既定値は変えない)
const parseStoredOrStash = (key, raw) => {
  try { return JSON.parse(raw); } catch (error) { stashCorruptStoreValue(key, raw); throw error; }
};
const SAVE_NOT_READ = {}; // 「値が取れなかった」の目印。無いのか、読めないのかは saveReadState で分ける
const storeGet = async (key, def, shared=false, inspectOnly=false) => {
  if (!shared && typeof beatQuestSlotHandles === 'function' && !inspectOnly && beatQuestSlotHandles(key)) return beatQuestSlotRead(key, def);
  if (inspectOnly || shared || !(key in SAVE_MUST_READ) || _unreadableKeys.has(key) || typeof window === 'undefined' || !(hasWinStorage() || 'localStorage' in window)) return readStored(key, def, shared, inspectOnly);
  for (let again = false; ; again = true) {
    const value = await readStored(key, SAVE_NOT_READ);
    if (value !== SAVE_NOT_READ && saveValueState(key, value) === 'ok') return value;
    const state = await saveReadState(key);
    if (state === 'none') return def;
    if (again) { holdUnreadableSave(key, state); return def; }
    await new Promise((done) => setTimeout(done, SAVE_READ_AGAIN_MS));
  }
};
const readStored = async (key, def, shared=false, inspectOnly=false) => {
  // 古い記録の有無だけ調べる場合は、試し書き・壊れた値の退避・メモリへの保存を行わない。
  // 無いときだけ既定値。読めないときは呼び元が安全な入口を選べるよう例外を返す。
  if (inspectOnly) {
    if (hasWinStorage()) {
      const row = await window.storage.get(key, shared);
      return row == null || row.value == null ? def : JSON.parse(row.value);
    }
    const raw = window.localStorage.getItem(key);
    return raw === null ? def : JSON.parse(raw);
  }
  try {
    if (hasWinStorage()) {
      const r = await window.storage.get(key, shared);
      return r && r.value !== undefined && r.value !== null ? JSON.parse(r.value) : def;
    }
  } catch { /* fall through */ }
  try {
    if (hasLocalStorage()) {
      const raw = window.localStorage.getItem(key);
      noteSeenRaw(key, raw, false);
      return raw !== null ? noteGoodSave(key, raw, parseStoredOrStash(key, raw)) : def;
    }
  } catch { /* fall through to memory */ }
  if (key in _memStore) return _memStore[key];
  // ★保存の場所がいっぱいだと hasLocalStorage() のためし書きが失敗する。そのときも読むだけはできるので、
  //   書かずに読む(ここで既定値を返すと「保存が無い」と読み違え、読んだ値から作り直して書く所で消える。
  //   2026-10-27 カードの見返しで、★の試合ごと49試合が消えるのを検査で見つけた)。
  //   書けずにメモリへ控えた値があれば、そちらが新しいので上で先に返す
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) return noteGoodSave(key, raw, parseStoredOrStash(key, raw));
    }
  } catch { /* 読めなければ既定値 */ }
  return def;
};
// 初回プレイのプレビュー中だけ、保存を丸ごと止めるための鍵。★重要
// 画面ごとに「プレビューなら保存しない」を書き分ける方式だと、必ず書き忘れが出る
// (助手の選択・きき加入フラグ・村案内の既読・名前・アイコンは、それぞれ別の場所で保存している)。
// 保存の入口は storeSet ひとつなので、ここで止めれば経路を問わず取りこぼしがない。
// 読み込み(storeGet)は止めない。プレビュー中も本物のデータを見て画面を組み立てる。
let _storageWriteBlocked = false;
let _otherTabAhead = false; // 同じ端末の別の画面が先に進んだ(下の「2つ開いたとき」)。この印は、開き直すまで外れない
let _unreadableHeld = false; // 大事な保存が読めず、窓を出して保存を止めているあいだ(上の holdUnreadableSave)
const _unreadableKeys = new Set(); // その読めなかったキー
const _shutKeys = new Set(); // そのうち、保存の場所が開かなくて中身を見られていないキー。開き直すまで外さない
const setStorageWriteBlocked = (blocked) => { _storageWriteBlocked = !!blocked || _otherTabAhead; };
const isStorageWriteBlocked = () => _storageWriteBlocked || _unreadableHeld;
// 復元(data/mhsave-backup.js)が終わったあと、開き直すまで保存を止める。画面が持っている前の値で、戻したばかりの保存を上書きしないため
if (typeof window !== 'undefined') window.mhBlockStorageWrites = () => setStorageWriteBlocked(true);
// ===== 同じ端末でゲームを2つ開いたとき(2026-12-22 総点検110番) =====
// 保存の場所は1つなので、古い中身を持った画面がマスモンや持ち物を書くと、もう1つの画面で育てた分が消える。
// よその画面がこれらを書いたら、この画面からの保存を全部止め、「開き直してください」の窓を出す(41-cloud-backup-ui.jsx の OtherTabNotice)。
//   気づき方は2つ: ①ブラウザの合図(storage。自分が書いたときは来ない) ②裏から戻ったとき、最後に読み書きした中身と見比べる
//   (スマホは裏の画面を眠らせるので、①が届かないことがある)
const OTHER_TAB_WATCH_KEYS = Object.freeze(['mh_gold', 'mh_masu_mons', 'mh_owned_items', 'mh_breeder_xp', 'mh_breeder_points', 'mh_rhythm_event_points_v1']);
// ほかの部品が見張りに足すキー(足すのは部品の読み込みの時に1回だけ)。見張り方は上の一覧と同じ
const _otherTabMoreKeys = [];
const watchOtherTabKey = (key) => { if (!OTHER_TAB_WATCH_KEYS.includes(key) && !_otherTabMoreKeys.includes(key)) _otherTabMoreKeys.push(key); };
const otherTabWatched = () => [...OTHER_TAB_WATCH_KEYS, ..._otherTabMoreKeys];
const OTHER_TAB_EVENT = 'mh-other-tab';
const _lastSeenRaw = {};
let _otherTabCheckNeeded = false; // 裏に回っていた。次に書く前か、戻ったときに見比べる
const noteSeenRaw = (key, raw, wrote) => { if (otherTabWatched().includes(key) && (wrote || !(key in _lastSeenRaw))) _lastSeenRaw[key] = raw; };
const isOtherTabAhead = () => _otherTabAhead;
const markOtherTabAhead = () => {
  if (_otherTabAhead) return;
  _otherTabAhead = true;
  setStorageWriteBlocked(true);
  try { window.dispatchEvent(new CustomEvent(OTHER_TAB_EVENT)); } catch (_) {}
};
const checkOtherTab = () => {
  _otherTabCheckNeeded = false;
  if (_otherTabAhead || _storageWriteBlocked) return;
  try {
    if (hasWinStorage()) return;
    // 保存が消えているだけ(null)は、よそで進んだのではない。書けなかったキーは、端末の中身が古くて当たり前なので見ない
    if (otherTabWatched().some((key) => { const raw = key in _lastSeenRaw && !_storageFailedKeys.has(key) ? window.localStorage.getItem(key) : null; return raw !== null && raw !== _lastSeenRaw[key]; })) markOtherTabAhead();
  } catch (_) { /* 読めないときは何もしない */ }
};
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function' && typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  window.addEventListener('storage', (event) => {
    // まだ読んでいないキーは、この画面が古い中身を持っていないので気にしない
    if (!event || !(event.key in _lastSeenRaw) || event.newValue === null || event.newValue === _lastSeenRaw[event.key]) return;
    if (_storageWriteBlocked) { _otherTabCheckNeeded = true; return; } // 保存を止めているあいだ(初回の案内の下見など)は、終わってから見比べる
    markOtherTabAhead();
  });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') _otherTabCheckNeeded = true; else if (_otherTabCheckNeeded) checkOtherTab(); });
}
// ===== 保存が効いているかの見張り =====
// ★storeSet は書き込みの失敗を握りつぶすうえ、失敗しても _memStore には必ず書く。
//   そのため保存できなくなっても、そのセッションのあいだは読み戻せて画面は正常に見え、
//   落ちて読み込み直した瞬間に「最後に書けたところ」まで一斉に戻る
//   (2026-09-21・ユーザー報告「転生100回分戻るとかダイヤやプシュケーも戻ってるみたい」)。
//   ここで結果を控えておき、画面の側が気づいて止められるようにする。
//   ★控えるだけで、保存の中身も経路も変えない(storeSet の戻り値を見ていない呼び出しは今までどおり)。
let _storageWriteFailures = 0;      // 書けていないキーが残っているあいだの失敗数
const _storageFailedKeys = new Set(); // 書けていないキー。そのキーが書けたときだけ外す(ほかの小さい保存が書けても「直った」とみなさない)
let _storageLastError = '';         // 失敗したときの手がかり(QuotaExceededError など)
let _storageLastFailedKey = '';     // どのキーで失敗したか
let _storageLastOkAt = 0;           // 最後に書けた時刻
let _storageLargestWriteChars = 0;  // これまでに書けた1件の最大の長さ(次が書けるかを試す目安)
const noteStorageWriteOk = (chars, key) => {
  _storageFailedKeys.delete(String(key || ''));
  if (_storageFailedKeys.size === 0) { _storageWriteFailures = 0; _storageLastError = ''; _storageLastFailedKey = ''; }
  _storageLastOkAt = Date.now();
  if (chars > _storageLargestWriteChars) _storageLargestWriteChars = chars;
};
const noteStorageWriteFailure = (key, error) => {
  _storageWriteFailures += 1;
  _storageFailedKeys.add(String(key || ''));
  _storageLastFailedKey = String(key || '');
  _storageLastError = String((error && (error.name || error.message)) || error || '');
};
const getStorageHealth = () => ({
  failures: _storageWriteFailures, lastError: _storageLastError,
  lastFailedKey: _storageLastFailedKey, lastOkAt: _storageLastOkAt,
  largestWriteChars: _storageLargestWriteChars,
});
// ===== 大事な保存が読めないとき(2026-12-27) =====
// 「無い」と「読めない」を分ける。下のキーが読めない時は、少し待ってもう1度読み、それでもだめなら保存を全部止めて窓を出す(41-cloud-backup-ui.jsx の SaveUnreadableNotice)。
// 既定値のまま遊びを始めて、元の保存を上書きしないため。ほかのキーは今までどおり
const SAVE_MUST_READ = Object.freeze({ mh_owned_items: 'アイテム', mh_gold: 'ダイヤ', mh_masu_mons: 'マスモン', mh_breeder_points: 'ブリーダーポイント', mh_breeder_xp: 'ブリーダー経験値', mh_gifts: 'ギフト' });
const SAVE_LIST_KEYS = Object.freeze(['mh_masu_mons', 'mh_gifts']); // 中身が一覧の物。アイテムは「品→数」、残りは数
const SAVE_UNREADABLE_EVENT = 'mh-save-unreadable';
const SAVE_READ_AGAIN_MS = 300;
// 読めた値が、そのキーの中身の形をしているか。'none'(空っぽ=無いのと同じ) / 'ok' / 'broken'
const saveValueState = (key, value) => {
  if (value === null || value === undefined) return 'none';
  if (key === 'mh_owned_items' || SAVE_LIST_KEYS.includes(key)) {
    if (typeof value !== 'object') return 'broken';
    if (Array.isArray(value) === SAVE_LIST_KEYS.includes(key)) return 'ok';
    return Object.keys(value).length ? 'broken' : 'none';
  }
  return (typeof value === 'number' || typeof value === 'string') && String(value).trim() !== '' && Number.isFinite(Number(value)) ? 'ok' : 'broken';
};
const saveRawState = (key, raw) => {
  if (raw === null || raw === undefined) return 'none';
  try { return saveValueState(key, JSON.parse(raw)); } catch { return 'broken'; }
};
const _goodSaveRaw = {}; // この画面が最後に正しく読み書きした、端末の文字列
const noteGoodSave = (key, raw, value) => { if (key in SAVE_MUST_READ && saveValueState(key, value) === 'ok') _goodSaveRaw[key] = raw; return value; };
const unreadableSaveNames = () => (_unreadableHeld ? [..._unreadableKeys].map((key) => SAVE_MUST_READ[key]) : []);
const holdUnreadableSave = (key, where) => {
  _unreadableKeys.add(key);
  if (where === 'closed') _shutKeys.add(key);
  if (!_unreadableHeld && typeof CRASH_WATCH !== 'undefined' && CRASH_WATCH.fault) CRASH_WATCH.fault('save.read', new Error(`${where}:${key}`));
  _unreadableHeld = true;
  try { window.dispatchEvent(new CustomEvent(SAVE_UNREADABLE_EVENT)); } catch { /* 窓は次の描き直しで出る */ }
};
// 端末の中身をそのまま見る。上の3つか、'closed'(保存の場所が開かない)
const saveReadState = async (key) => {
  try {
    if (!hasWinStorage()) return saveRawState(key, window.localStorage.getItem(key));
    const row = await window.storage.get(key, false);
    return saveRawState(key, row ? row.value : null);
  } catch { return 'closed'; }
};
// 読めない元の文字列を、控えに残す(前の控えと違う時は、別の控えへ)。読み戻して同じなら true
const stashBrokenSave = (key, raw) => {
  try {
    const first = `${CORRUPT_STORE_PREFIX}${key}_v1`, last = `${CORRUPT_STORE_PREFIX}${key}_last_v1`, ls = window.localStorage;
    stashCorruptStoreValue(key, raw);
    if (ls.getItem(first) !== raw) ls.setItem(last, raw);
    return ls.getItem(first) === raw || ls.getItem(last) === raw;
  } catch { return false; }
};
// 読めなかった物を控えに残す。'kept'(全部残せた)/ 'lost'(残せない物がある)/ 'shut'(保存の場所が開かず、見られない物がある。端末の元のデータには書かない)
const keepUnreadableSave = async () => {
  let result = _unreadableKeys.size > 0 ? 'kept' : 'lost';
  for (const key of _unreadableKeys) {
    const state = await saveReadState(key);
    if (state === 'closed') { if (result === 'kept') result = 'shut'; }
    else if (state === 'broken' && (hasWinStorage() || !stashBrokenSave(key, window.localStorage.getItem(key)))) result = 'lost'; // もう読める物は、始める時に開き直す
  }
  return result;
};
// 「このまま始める」。もう読めるようになっていたら始めない(false。呼んだ側が開き直す)
const startWithoutUnreadableSave = async () => {
  const states = await Promise.all([..._unreadableKeys].map(async (key) => [key, await saveReadState(key)]));
  if (states.some(([key, state]) => state === 'ok' || state === 'none' || (_shutKeys.has(key) && state !== 'closed'))) return false;
  await keepUnreadableSave(); // 残せなくても始められる(窓の文は、残せたかで変わる)
  if (typeof cloudHoldAuto === 'function') cloudHoldAuto(); // クラウドの元のデータを、自動の保存で上書きしない
  _unreadableHeld = false;
  return true;
};
// 大事な保存を書く直前に、端末の中身が読めない形に変わっていないかを見る。書いてよければ ''
//   この画面が正しい中身を持っている … 読めない文字列を控えに残せたら、正しい中身で書き直す。残せなければ書かない
//   正しい中身を1度も読めていない … 書かずに窓を出す
const brokenSaveBeforeWrite = (key) => {
  let raw = null;
  try { if (hasWinStorage() || typeof window === 'undefined' || !window.localStorage) return ''; raw = window.localStorage.getItem(key); } catch { return ''; }
  if (raw === null || raw === _goodSaveRaw[key] || saveRawState(key, raw) !== 'broken') return '';
  if (key in _goodSaveRaw) return stashBrokenSave(key, raw) ? '' : 'full';
  holdUnreadableSave(key, 'write');
  return 'held';
};
// 保存を書く前に、読めていない元のデータを上書きしないかを見る。書いてよければ true
// ふだん(読めない物が無い時)は待たずに答える。storeSet は、呼んだその場で書き終わる作りなので
const savingNeedsLook = (key) => _shutKeys.size > 0 || _unreadableKeys.has(key);
const maySaveNow = (key, val, state = key in SAVE_MUST_READ ? brokenSaveBeforeWrite(key) : '') => {
  // まだ見えない: 端末には書かず、進んだ分はメモリに持つ(「保存できていない」の知らせに回す)
  if (state === 'closed') _memStore[key] = val;
  if (state === 'closed' || state === 'full') noteStorageWriteFailure(key, 'save-unreadable');
  return !['closed', 'full', 'held'].includes(state);
};
const maySaveAfterLook = async (key, val) => {
  // 中身を見られていない物が見えるようになったら、どのキーも書かずに窓を出す(ほかの保存も、既定値から始まっていることがある)
  for (const shut of _shutKeys) {
    if ((await saveReadState(shut)) !== 'closed') { holdUnreadableSave(shut, 'back'); return false; }
  }
  if (!_unreadableKeys.has(key)) return !_unreadableHeld && maySaveNow(key, val);
  const state = await saveReadState(key);
  // 読めないまま始めたあとで、元の保存が読めるようになっていたら、上書きしないでもう1度窓を出す
  if (state === 'ok') holdUnreadableSave(key, 'back');
  if (_unreadableHeld) return false;
  if (state !== 'closed') _unreadableKeys.delete(key); // 「このまま始める」を選んだ物。ここから新しい中身を書く
  return maySaveNow(key, val, state === 'closed' ? state : '');
};
// ===== 持ち物の見張り(2026-12-27) =====
// 書く前に端末の中身と見比べ、持ち物として読めない中身では上書きしない(「保存できていない」の扱いにする)。使い切って0になるのは今までどおり。
// 品が減ったら mh_item_log_v1 に残す。記録は、書けなければ捨てる(持ち物の保存は止めない)。
// ★持ち物の品は、0になっても項目を消さないで書く。復元(data/mhsave-backup.js)は storeSet を通らないので、ここには来ない
const OWNED_ITEMS_KEY = 'mh_owned_items';
const ITEM_LOG_KEY = 'mh_item_log_v1';
const ITEM_LOG_PER_ITEM = 10; // 品ごとに新しい10件
const ITEM_LOG_MAX = 120;     // 全部で
const itemMapOf = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : null);
const itemCountBroken = (n) => n === null || typeof n === 'boolean' || typeof n === 'object' || String(n).trim() === '' || !Number.isFinite(Number(n));
const itemWriteProblem = (before, val) => {
  const next = itemMapOf(val);
  if (!next) return 'shape';
  // 前から壊れていた値は、そのまま通す(ここで止めると、ほかの品まで保存できなくなる)
  if (Object.keys(next).some((id) => itemCountBroken(next[id]) && !(before && id in before && itemCountBroken(before[id])))) return 'number';
  if (before && Object.keys(before).some((id) => Number(before[id]) > 0 && !(id in next))) return 'gone';
  return '';
};
let _ownedItemsUndoRaw; // 直前に書く前の中身。まとめて保存する取引が元へ戻す時に使う
const readItemMapRaw = () => {
  try { return hasWinStorage() || typeof window === 'undefined' || !window.localStorage ? null : window.localStorage.getItem(OWNED_ITEMS_KEY); } catch { return null; }
};
const parseItemMap = (raw) => { try { return raw ? itemMapOf(JSON.parse(raw)) : null; } catch { return null; } };
const ownedItemsWriteProblem = (next) => itemWriteProblem(parseItemMap(readItemMapRaw()), next);
const normalizeItemLog = (value) => {
  const counts = {};
  return (Array.isArray(value) ? value : []).filter((e) => e && typeof e === 'object' && typeof e.item === 'string' && Number.isFinite(e.at) && Number.isFinite(e.from) && Number.isFinite(e.to)
    && (counts[e.item] = (counts[e.item] || 0) + 1) <= ITEM_LOG_PER_ITEM).slice(0, ITEM_LOG_MAX);
};
// 記録は、まとめて保存する取引が終わってから、始まる前と終わった後を比べて書く。
// 途中で書くと、いっぱいの端末で元へ戻すための場所を取ってしまい、元へ戻した取引まで「減った」と残る
let _itemLogBase = null;
const noteItemsWritten = (before) => {
  if (!before || _itemLogBase || typeof setTimeout !== 'function') return;
  _itemLogBase = before;
  setTimeout(() => { const base = _itemLogBase; _itemLogBase = null; noteItemsDecreased(base, parseItemMap(readItemMapRaw())); }, 0);
};
const noteItemsDecreased = (before, next) => {
  try {
    if (!before || !next || _storageFailedKeys.size > 0) return; // 書けていない保存があるあいだは、場所を取らない
    const lost = Object.keys(before).filter((id) => Number(before[id]) > (Number(next[id]) || 0));
    if (!lost.length) return;
    const spot = typeof CRASH_WATCH !== 'undefined' && CRASH_WATCH.spot ? CRASH_WATCH.spot() : { screen: '', ver: '' };
    let log = [];
    try { log = JSON.parse(window.localStorage.getItem(ITEM_LOG_KEY)); } catch { /* 読めない記録は捨てて作り直す */ }
    const add = lost.map((item) => ({ at: Date.now(), item, from: Number(before[item]), to: Number(next[item]) || 0, screen: spot.screen, ver: spot.ver }));
    window.localStorage.setItem(ITEM_LOG_KEY, JSON.stringify(normalizeItemLog([...add, ...(Array.isArray(log) ? log : [])])));
    while (!itemLogLeavesRoom() && shrinkItemLog());
  } catch { /* 記録できなくても、持ち物の保存は済んでいる */ }
};
// 端末がいっぱいで書けない時は、記録を新しい10件まで減らし、それでも足りなければ丸ごと消して場所を空ける。空けられたら true
const shrinkItemLog = () => {
  try {
    const raw = window.localStorage.getItem(ITEM_LOG_KEY);
    if (raw === null) return false;
    let log = [];
    try { log = normalizeItemLog(JSON.parse(raw)); } catch { /* 読めない記録は消す */ }
    const less = JSON.stringify(log.slice(0, 10));
    if (log.length > 10 && less.length < raw.length) window.localStorage.setItem(ITEM_LOG_KEY, less);
    else window.localStorage.removeItem(ITEM_LOG_KEY);
    return true;
  } catch { return false; }
};
// 記録が最後の空きを埋めていないか。このあとの保存のぶんが残っていなければ、記録のほうを引っ込める
const ITEM_LOG_LEAVE = 2048;
// 端末の保存に、あと chars 文字の空きがあるか(ためし書きをして、すぐ消す)
const storageHasRoom = (chars) => {
  try { window.localStorage.setItem(STORAGE_PROBE_KEY, 'x'.repeat(Math.max(1, chars))); return true; } catch { return false; }
  finally { try { window.localStorage.removeItem(STORAGE_PROBE_KEY); } catch { /* ためし書きが残っても、次で上書きする */ } }
};
const itemLogLeavesRoom = () => {
  try { window.localStorage.setItem(STORAGE_PROBE_KEY, 'x'.repeat(ITEM_LOG_LEAVE)); return true; } catch { return false; }
  finally { try { window.localStorage.removeItem(STORAGE_PROBE_KEY); } catch { /* ためし書きが残っても、次で上書きする */ } }
};
const storeSet = async (key, val, shared=false) => {
  if (!shared && typeof beatQuestSlotHandles === 'function' && beatQuestSlotHandles(key)) return beatQuestSlotWrite(key, val);
  // メモリの控えにも書かない。ここへ残すと、プレビューを終えたあとも古い値が読めてしまう
  // (プレビュー中は「保存しないのが正しい」ので、失敗としては数えない)
  if (_storageWriteBlocked) return true;
  if (_unreadableHeld) return true;
  if (_otherTabCheckNeeded && document.visibilityState !== 'hidden') { checkOtherTab(); if (_storageWriteBlocked) return true; }
  if (savingNeedsLook(key) ? !(await maySaveAfterLook(key, val)) : !maySaveNow(key, val)) return false;
  const itemsRaw = key === OWNED_ITEMS_KEY ? readItemMapRaw() : null;
  const itemsBefore = parseItemMap(itemsRaw) || (itemsRaw === null ? null : parseItemMap(_goodSaveRaw[key])); // 端末の中身が壊れていたら、最後に正しく読み書きした中身と比べる
  if (key === OWNED_ITEMS_KEY && !(itemMapOf(val) && _ownedItemsUndoRaw !== undefined && JSON.stringify(val) === (_ownedItemsUndoRaw || '{}'))) {
    const problem = itemWriteProblem(itemsBefore, val);
    if (problem) { // メモリの控えも進めない(あとの書き直しで、止めた中身が書かれないように)
      const error = new Error(`item-guard:${problem}`);
      if (typeof CRASH_WATCH !== 'undefined' && CRASH_WATCH.fault) CRASH_WATCH.fault('items.write', error);
      noteStorageWriteFailure(key, error);
      return false;
    }
  }
  _memStore[key] = val;
  let raw = '';
  try { raw = JSON.stringify(val); } catch (e) { noteStorageWriteFailure(key, e); return false; }
  try {
    if (hasWinStorage()) { await window.storage.set(key, raw, shared); noteStorageWriteOk(raw.length, key); return true; }
  } catch (e) { noteStorageWriteFailure(key, e); }
  try {
    // ★hasLocalStorage() は毎回ためし書きをするので、いっぱいになるとここが false になる。
    //   そのときも「書けなかった」として数える(黙って通り過ぎない)
    let usable = hasLocalStorage();
    while (!usable && shrinkItemLog()) usable = hasLocalStorage();
    if (usable) {
      for (;;) { try { window.localStorage.setItem(key, raw); break; } catch (e) { if (!shrinkItemLog()) throw e; } }
      noteSeenRaw(key, raw, true); noteStorageWriteOk(raw.length, key); noteGoodSave(key, raw, val);
      if (key === OWNED_ITEMS_KEY) { _ownedItemsUndoRaw = itemsRaw; noteItemsWritten(itemsBefore); }
      return true;
    }
    noteStorageWriteFailure(key, 'localStorage が使えません');
    return false;
  } catch (e) { noteStorageWriteFailure(key, e); return false; }
};
// ===== まとめて保存する時の控えと戻し(11-masu-progression.jsx の saveStoredValuesOrRollback だけが使う) =====
// 書く前の端末の文字列を控える。localStorage で保存していない時は null
const snapshotStoredRaw = (entries) => {
  try {
    if (hasWinStorage() || typeof window === 'undefined' || !window.localStorage) return null;
    return new Map(entries.map(({ key }) => [key, window.localStorage.getItem(key)]));
  } catch { return null; }
};
// 控えた文字列へ直接戻す。短くなる物から先に戻すので、元の形が入っていた端末なら必ず入る(ためし書きは通さない)。
// 戻すのは、いま書いた中身(next)のままの物だけ。別の画面が書いた中身には触らない。
// 返すのは、まだ戻っていない物(呼んだ側が before を書く)
const restoreStoredRaw = (snap, entries) => {
  const rest = [];
  try {
    const ls = window.localStorage;
    const added = ({ raw, now }) => (raw === null ? -Infinity : raw.length - (now === null ? 0 : now.length));
    const back = entries.map((entry) => ({ entry, raw: snap.get(entry.key), now: ls.getItem(entry.key), wrote: JSON.stringify(entry.next) }));
    back.filter(({ raw, now, wrote }) => now !== raw && now === wrote).sort((a, b) => added(a) - added(b)).forEach(({ entry, raw }) => {
      try { if (raw === null) ls.removeItem(entry.key); else ls.setItem(entry.key, raw); noteSeenRaw(entry.key, raw, true); } catch { /* 下で rest に入る */ }
    });
    for (const { entry, raw, wrote } of back) {
      const before = entry.before === undefined ? null : entry.before;
      const last = ls.getItem(entry.key);
      if (last === raw && raw === null && before === null) delete _memStore[entry.key]; // 元から無いキーは、無いまま
      else if (last === raw && JSON.stringify(before) === raw) _memStore[entry.key] = before; // 端末は元のまま。メモリの控えもそろえる
      else if (last !== raw && last !== wrote) _memStore[entry.key] = before; // 別の画面が書いた。before で上書きしない
      else rest.push(entry);
    }
    return rest;
  } catch { return entries; }
};
// 古い記録の整理(控えを軽くした物・減らした一覧)を書く口。いま保存してある文字列より短いときだけ、ためし書きを通さずに書く。
// 1文字も空いていない端末でも、短くする書き直しは入るので、整理で空きを作れる。
// ★storeSet のほうは変えない。いっぱいの端末で「短くなる値だけ書ける」と、減る物(ダイヤ・ポイント)だけ残って、増える物が消える
const storeSetCompacted = async (key, val) => {
  if (_storageWriteBlocked) return true;
  if (_unreadableHeld) return true;
  try {
    if (!hasWinStorage() && typeof window !== 'undefined' && window.localStorage) {
      const raw = JSON.stringify(val);
      const now = window.localStorage.getItem(key);
      if (typeof raw === 'string' && now !== null && raw.length < now.length) {
        if (savingNeedsLook(key) ? !(await maySaveAfterLook(key, val)) : !maySaveNow(key, val)) return false;
        window.localStorage.setItem(key, raw);
        _memStore[key] = val;
        noteStorageWriteOk(raw.length, key);
        return true;
      }
    }
  } catch { /* 書けなければ下のふつうの保存へ(失敗もそちらで数える) */ }
  return storeSet(key, val, false);
};
// 「次の1件が書けるか」を先に試す。書いてすぐ消すので、保存データは汚さない。
// ★mh_ で始めないのは、バックアップ(mh_ の全キーを書き出す)へ混ぜないため。
const STORAGE_PROBE_KEY = '__mh_ls_probe__';
const probeStorageWritable = () => {
  if (hasWinStorage()) return true;            // window.storage 側は実際の書き込みの成否で見る
  if (!hasLocalStorage()) return false;
  // ★上限を置く。1度でも大きいものを書けた端末だと、その2倍を試すことになり、
  //   整理したあとでも「書けない」と判定してしまう。見たいのは「次の1件が入る余裕」なので
  //   64KBで十分(いちばん大きいランキングの控えでも、整理後はこの範囲に収まる)
  const chars = Math.min(65536, Math.max(4096, _storageLargestWriteChars * 2));
  try {
    window.localStorage.setItem(STORAGE_PROBE_KEY, 'x'.repeat(chars));
    // ためし書きの失敗だけを取り消す(本物のキーの失敗は、そのキーが書けるまで残す)
    if (_storageFailedKeys.has(STORAGE_PROBE_KEY)) noteStorageWriteOk(0, STORAGE_PROBE_KEY);
    return true;
  } catch (e) {
    noteStorageWriteFailure(STORAGE_PROBE_KEY, e);
    return false;
  } finally {
    try { window.localStorage.removeItem(STORAGE_PROBE_KEY); } catch {}
  }
};
// 書けずに残っているキーを、最後に書こうとした値でもう1度書く。全部書けたら true
const retryFailedStorageWrites = async () => {
  for (const key of [..._storageFailedKeys]) {
    if (key === STORAGE_PROBE_KEY) continue;
    if (key in _memStore) await storeSet(key, _memStore[key], false);
    else noteStorageWriteOk(0, key); // 書くのをやめて、元の「無い」に戻したキー(restoreStoredRaw)。書き直す物が無い
  }
  return _storageFailedKeys.size === 0;
};
// ===== 数の入れ物(ダイヤ・経験値・ブリーダーP・持ち物) =====
// [画面に見せる値, 変える口, 控え] を返す。変える口を通ると控え(ref)がその場で進むので、
// 描き直しの前に次の計算が来ても、いつも最新の数から足し引きできる。計算は必ず控えから読む(60-app.jsx の入れ物の注意書き)
const useWalletValue = (initial) => {
  const [value, setValue] = useState(initial);
  const ref = useRef(value);
  const setterRef = useRef(null);
  if (!setterRef.current) setterRef.current = (next) => {
    ref.current = typeof next === 'function' ? next(ref.current) : next;
    setValue(ref.current);
  };
  return [value, setterRef.current, ref];
};
// いま保存データがどれだけの大きさかを数える(このゲームの mh_ で始まるキーだけ)。
// 上限はブラウザによって違い、iOSのSafariはおおよそ5MBで頭打ちになる。
const storageUsageReport = () => {
  if (!hasLocalStorage()) return null;
  const items = [];
  let total = 0;
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key || key.indexOf('mh_') !== 0) continue;
      const chars = (window.localStorage.getItem(key) || '').length + key.length;
      total += chars;
      items.push({ key, chars });
    }
  } catch { return null; }
  items.sort((a, b) => b.chars - a.chars);
  return { total, items };
};
// ===== 演奏の既定を元へ戻す一度きりの移行(2026-09-24・ユーザー指示
//   「もしもとより操作性変わるならもとのやつをデフォルトに変えて」) =====
// 同じ日に「ライブ背景=派手」「描く回数=省電力」を既定にして出したが、実機で操作感が変わったと言われた。
// 既定を元(シンプル / 端末に合わせる)へ戻しても、オプションで一度「保存」した人は
// 当時の既定がそのまま保存値に入っているので、既定を変えただけでは戻らない。
// そこで**一度だけ**、保存値がその当時の既定と同じときに限って元の値へ置き換える。
// ★ほかの項目・ほかのキーには触らない。済んだら専用のフラグを立て、二度と走らせない(CLAUDE.md ⑦)。
const RHYTHM_PLAY_DEFAULTS_RESTORED_KEY = 'mh_rhythm_play_defaults_restored_v1';
const restoreRhythmPlayDefaultsOnce = async raw => {
  if(await storeGet(RHYTHM_PLAY_DEFAULTS_RESTORED_KEY,false,false)===true)return raw;
  let next=raw;
  if(raw&&typeof raw==='object'&&!Array.isArray(raw)){
    const patch={};
    if(raw.stageEffect==='VIVID')patch.stageEffect='SIMPLE';
    if(raw.frameRateMode==='POWER_SAVE')patch.frameRateMode='DEVICE';
    if(Object.keys(patch).length){next={...raw,...patch};await storeSet(RHYTHM_SETTINGS_KEY,normalizeRhythmSettings(next),false);}
  }
  await storeSet(RHYTHM_PLAY_DEFAULTS_RESTORED_KEY,true,false);
  return next;
};
// ===== 演奏の設定の保存が無い時に、どちらの初めの値を使う端末か(2026-12-23 社長「デフォルトはかえてね 演奏の」・もう遊んでいる人は「そのまま」) =====
//   'STILL' … SINGULARITY の公開の印が入った版で初めて演奏する端末。「月蝕（固定）」から始まる(13-bgm-and-rhythm-settings.jsx の rhythmStartSettings)
//   'MOVE'  … その前から遊んでいる端末。設定を1度も保存していなくても、今までどおり「月蝕」
// 1曲遊ぶと記録ができて、次に開いた時に見分けが付かなくなるので、1度だけ決めて新しいキーに覚える。
// ★保存してある設定には触らない。公開の印が切のあいだは、決めず・書かない。決められない時は、今までの値('MOVE')
const RHYTHM_FIRST_LANE_KEY = 'mh_rhythm_first_lane_v1';
const rhythmPlayedBefore = async () => {
  if(normalizeBeatRank(await storeGet(BEAT_RANK_KEY,null,false)).xp>0)return true;
  const records=await loadRhythmBestRecordsNow();
  return Object.values(records).some(song=>Object.values(song||{}).some(r=>!!r&&(r.played===true||Number(r.bestScore)>0)));
};
const rhythmFirstLane = async () => {
  if(rhythmStartSettings()===DEFAULT_RHYTHM_SETTINGS)return 'MOVE';
  try {
    const kept=await storeGet(RHYTHM_FIRST_LANE_KEY,null,false);
    if(kept==='STILL'||kept==='MOVE')return kept;
    // 保存があるかどうかだけを見る。壊れていて読めない時も「保存がある人」
    let saved=true;
    try { saved=await storeGet(RHYTHM_SETTINGS_KEY,null,false,true)!==null; } catch {}
    const first=saved||await rhythmPlayedBefore()?'MOVE':'STILL';
    await storeSet(RHYTHM_FIRST_LANE_KEY,first,false);
    return first;
  } catch { return 'MOVE'; }
};
// 演奏の設定の保存が無い時に使う値。演奏の設定を読む所は、どれも DEFAULT_RHYTHM_SETTINGS の代わりにこれを渡す
const rhythmUnsavedSettings = async () => await rhythmFirstLane()==='STILL'?rhythmStartSettings():DEFAULT_RHYTHM_SETTINGS;
// もう決めた物を、その場で読むだけの口(観戦の道は、保存した設定を待たずに読む)。まだ決めていない・読めない時は今までの値
const rhythmUnsavedSettingsNow = () => {
  try { return JSON.parse(window.localStorage.getItem(RHYTHM_FIRST_LANE_KEY))==='STILL'?rhythmStartSettings():DEFAULT_RHYTHM_SETTINGS; } catch { return DEFAULT_RHYTHM_SETTINGS; }
};
const saveRhythmSettings = async value => {
  const normalized=normalizeRhythmSettings(value); await storeSet(RHYTHM_SETTINGS_KEY,normalized,false); return normalized;
};
// 鑑賞専用のオプション(r1211-032)。新しいキーにだけ書く。演奏の設定(RHYTHM_SETTINGS_KEY)には触らない
const saveRhythmViewOptions = async value => {
  const normalized=normalizeRhythmViewOptions(value); await storeSet(RHYTHM_VIEW_OPTIONS_KEY,normalized,false); return normalized;
};
// モンスターノーツ用のマスモン設定は既存の音ゲー設定・BESTへ混ぜず、専用キーへ分けて保存する。
// 保存するのは「マスモンの個体IDの並び」だけで、手元にいるかどうかの確認はここでは行わない
// (マスモン一覧を読む前に保存し直しても、設定が消えないようにするため)。
const saveRhythmMonsterSlots = async value => {
  const normalized=sanitizeRhythmMonsterSlotIds(value); await storeSet(RHYTHM_MONSTER_SLOT_KEY,normalized,false); return normalized;
};
// version … 記録の物差しの版(2 = 刻みの数え方・mh_rhythm_best_v2 / それ以外 = 今の数え方・mh_rhythm_best_v1)。
// 書く前にそのキーの保存値を読み直し、そこへ1件だけ入れる(画面が持っている records は別の版のことがあるので、書くもとにしない)。
// 返すのは「いまの数え方で見る記録」(loadRhythmBestRecordsNow と同じ形)
const saveRhythmBestRecord = async (records,songId,difficultyId,value,version=1) => {
  const song=RHYTHM_SONGS.find(item=>item.songId===songId);
  // HELL など5難易度の外の難易度は、その曲に譜面があるときだけ残す
  if(!song||!rhythmSongDifficultyDefs(song).some(item=>item.id===difficultyId)) return normalizeRhythmBestRecords(records);
  // 作り直した譜面(RHYTHM_CHART_RESETS)の記録は、旧の記録(v1・v2)へ書かず専用のキーへ(2026-11-23・r1119-136)
  const resetId=rhythmBestChartResetId(songId,difficultyId);
  if(resetId){
    const resets=normalizeRhythmBestChartResets(await storeGet(RHYTHM_BEST_CHART_RESET_KEY,{},false));
    resets[resetId]=normalizeRhythmBestRecord(value);
    await storeSet(RHYTHM_BEST_CHART_RESET_KEY,resets,false);
    return loadRhythmBestRecordsNow();
  }
  const key=version===2?RHYTHM_BEST_RECORDS_V2_KEY:RHYTHM_BEST_RECORDS_KEY;
  const normalized=normalizeRhythmBestRecords(await storeGet(key,{},false));
  normalized[songId][difficultyId]=normalizeRhythmBestRecord(value);
  await storeSet(key,normalized,false);
  return loadRhythmBestRecordsNow();
};
// その版の自己ベスト(保存値そのまま・正規化だけ)
// 作り直した譜面(RHYTHM_CHART_RESETS)の曲・難易度だけは、どの版でも作り直したあとの記録(mh_rhythm_best_chart_reset_v1)を返す
const loadRhythmBestRecordsOf = async version => rhythmBestRecordsWithChartResets(normalizeRhythmBestRecords(await storeGet(version===2?RHYTHM_BEST_RECORDS_V2_KEY:RHYTHM_BEST_RECORDS_KEY,{},false)),await storeGet(RHYTHM_BEST_CHART_RESET_KEY,{},false));
// いまの数え方で見る自己ベスト。切り替えの時刻(と確認待ちの試作)を見て、新しい数え方なら v2 に旧の印(クリア・称号)を重ねて返す。
// 切り替え前は今までどおり v1 をそのまま返す
// ビートダンジョンの「装備・強化を除いた点」(mh_rhythm_dungeon_bare_best_v1・2026-12-19)は、最後に「高い方」で重ねて見せるだけ(保存値はどれも書き換えない)
const loadRhythmBestRecordsNow = async () => {
  const legacy=await loadRhythmBestRecordsOf(1);
  const tick=typeof rhythmTickRulesActive==='function'&&rhythmTickRulesActive();
  // 旧の記録の印を重ねたあとも、作り直した曲・難易度は作り直したあとの記録だけにする(旧の点・印を混ぜない)
  const shown=!tick?legacy:rhythmBestRecordsWithChartResets(rhythmBestRecordsWithLegacyMarks(await loadRhythmBestRecordsOf(2),legacy),await storeGet(RHYTHM_BEST_CHART_RESET_KEY,{},false));
  if(typeof rhythmBestRecordsWithDungeonBare!=='function')return shown;
  let bare=null;try{bare=await storeGet(RHYTHM_DUNGEON_BARE_BEST_KEY,null,false);}catch(_){bare=null;}
  return rhythmBestRecordsWithDungeonBare(shown,bare,tick?2:1);
};
// ビートダンジョンの1階ぶんの素の点を残す(新しいキーだけ)。version … 点の物差しの版。返すのは見せる記録(loadRhythmBestRecordsNow)
const saveRhythmDungeonBareBest = async (songId,difficultyId,bare,version=1) => {
  const song=RHYTHM_SONGS.find(item=>item.songId===songId);
  if(!song||!rhythmSongDifficultyDefs(song).some(item=>item.id===difficultyId))return loadRhythmBestRecordsNow();
  const store=await storeGet(RHYTHM_DUNGEON_BARE_BEST_KEY,null,false);
  await storeSet(RHYTHM_DUNGEON_BARE_BEST_KEY,rhythmDungeonBareBestMerge(store,version,songId,difficultyId,bare),false);
  return loadRhythmBestRecordsNow();
};
// <rhythm-achievement-io>
// ===== モンヒロビートの実績の台帳(2026-10-05)。定義と計算は 13-bgm-and-rhythm-settings.jsx。仕様: docs/spec/RHYTHM_ACHIEVEMENTS.md =====
// 報酬を渡す処理。キー=報酬の種類(ルールの reward.type)、値=async (reward, info) => 渡せたら true。
// ★いまは空。RHYTHM_ACHIEVEMENT_REWARDS にルールを足したら、ここへ同じ種類の処理を足す。
//   無い種類の報酬は渡さず、受け取り待ちのまま残す(印は付けない)。渡す処理が false を返したり例外を投げたときも同じ。
//   渡せた直後に1件ずつ「受け取り済み」を書くので、途中で落ちても渡し済みのぶんは二重に渡さない
const RHYTHM_ACHIEVEMENT_GRANTERS = {};
// 報酬の対象にしてよい実績か。公開している曲 × 公開している難易度だけ(デバッグ用の曲・難易度で取れた実績には出さない)
const rhythmAchievementEligible = (songId,difficultyId) => {
  const song=RHYTHM_SONGS.find(item=>item.songId===songId);
  if(!song||!rhythmDemoSongs([song]).length)return false;
  // HELL は公開の印が真になってから(2026-10-12 社長の決定で称号にも入れる)
  return (typeof rhythmScoredDifficultyIds==='function'?rhythmScoredDifficultyIds():RHYTHM_DIFFICULTIES.map((d)=>d.id)).includes(difficultyId)&&rhythmDemoDifficulties(song,typeof RHYTHM_PLAY_DIFFICULTIES!=='undefined'?RHYTHM_PLAY_DIFFICULTIES:RHYTHM_DIFFICULTIES).some(item=>item.id===difficultyId);
};
// 「読む → 待つ → 書く」なので、待たずに続けて呼ぶと古い値を書き戻してしまう(ビートPで一度踏んだ)。
// 台帳に触る処理は、前の処理が書き終わってから次を始める順番待ちにする
let rhythmAchievementQueue = Promise.resolve();
const rhythmAchievementEnqueue = task => {
  const run=rhythmAchievementQueue.then(task);
  rhythmAchievementQueue=run.catch(()=>{});
  return run;
};
const readRhythmAchievementLedger = async () => {
  const raw=await storeGet(RHYTHM_ACHIEVEMENT_LEDGER_KEY,null,false);
  return {absent:raw===null||raw===undefined,ledger:normalizeRhythmAchievementLedger(raw)};
};
// BEST記録を台帳へそろえる。足すだけで、消さない。
//  ・台帳がまだ無いとき(初回)は、すでに取れていたぶんを「時刻は不明(0)」で取り込む。
//    取り込む元は initialRecords(あれば。「いまのプレイを反映する前」のBEST) → なければ bestRecords
//  ・initialRecords を渡したときは、そのあとで bestRecords との差を「いま取れた」として時刻を付けて足す
//    (初めて遊んだ人でも、そのプレイで取れた実績が「すでに取っていたぶん」に混ざらない)
// 返すもの … { ledger, added }。added は今回新しく取れた実績のid(報酬や「達成」の表示を出すときの種)
const syncRhythmAchievements = (bestRecords,{initialRecords=null,now=Date.now()}={}) => rhythmAchievementEnqueue(async () => {
  const {absent,ledger:start}=await readRhythmAchievementLedger();
  let ledger=start,changed=false,added=[];
  if(absent){ledger=syncRhythmAchievementLedger(ledger,initialRecords||bestRecords,{now:0}).ledger;changed=true;}
  if(!absent||initialRecords){
    const result=syncRhythmAchievementLedger(ledger,bestRecords,{now});
    ledger=result.ledger;added=result.added;
    if(added.length)changed=true;
  }
  if(changed)await storeSet(RHYTHM_ACHIEVEMENT_LEDGER_KEY,ledger,false);
  return {ledger,added};
});
// 受け取り待ちの報酬を渡す。報酬ルールが空のあいだは、読み書きもせず何もしない。
// 返すもの … { granted: 渡せたもの, pending: 渡せなくて待っているもの }
const claimRhythmAchievementRewards = ({granters=RHYTHM_ACHIEVEMENT_GRANTERS,rules=RHYTHM_ACHIEVEMENT_REWARDS,eligible=rhythmAchievementEligible,now=Date.now()}={}) => rhythmAchievementEnqueue(async () => {
  if(!normalizeRhythmAchievementRules(rules).length)return {granted:[],pending:[]};
  let {ledger}=await readRhythmAchievementLedger();
  const granted=[],waiting=[];
  for(const entry of rhythmAchievementPending(ledger,rules,eligible)){
    const granter=granters&&granters[entry.reward.type];
    if(typeof granter!=='function'){waiting.push(entry);continue;}
    let ok=false;
    try{ok=!!(await granter({...entry.reward},{achievementId:entry.achievementId,songId:entry.songId,difficultyId:entry.difficultyId,kind:entry.kind,ruleId:entry.ruleId}));}catch{ok=false;}
    if(!ok){waiting.push(entry);continue;}
    ledger={...ledger,claimed:{...ledger.claimed,[entry.key]:rhythmAchievementTime(now)||1}};
    await storeSet(RHYTHM_ACHIEVEMENT_LEDGER_KEY,ledger,false);
    granted.push(entry);
  }
  return {granted,pending:waiting};
});
// 画面側から呼ぶ入口。失敗しても遊びを止めない(実績が書けなくても、BEST記録の保存には影響しない)
const recordRhythmAchievements = (bestRecords,options) => syncRhythmAchievements(bestRecords,options)
  .then(result => claimRhythmAchievementRewards().then(() => result))
  .catch(() => ({ledger:null,added:[]}));
// </rhythm-achievement-io>
// ---- 順番待ち(2026-12-22) ----
// 同じ持ち物を「読む → 足し引きする → 書く」処理を、画面をまたいで1つずつ進める。
//   navigator.locks で順番は守れるが、前の処理が書いた保存がこの画面に届くのは少し遅れることがあり、古い値から計算してしまう。
//   書いたあとに通し番号を付け、次の処理は、その番号が保存に届いたのを見てから読む。番号の正しい値は、遅れない置き場所(IndexedDB)に持つ。
//   番号はセーブデータではない(mh_ で始めない = バックアップにも引き継ぎにも入れない)。無い・読めない・届かないときは、待つのをやめて今までどおり進む
const MH_TURN_MARK_KEY='__mh_turn_mark__';
const MH_TURN_WAIT_MS=2000;
const mhTurnSoon=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(null),ms))]).catch(()=>null);
let _mhTurnDb=null;
const mhTurnDb=()=>{
  if(_mhTurnDb)return _mhTurnDb;
  _mhTurnDb=mhTurnSoon(new Promise((ok,no)=>{
    const r=window.indexedDB.open('monhero-turn',1);
    r.onupgradeneeded=()=>{r.result.createObjectStore('turn');};
    r.onsuccess=()=>{const db=r.result;db.onversionchange=()=>{db.close();_mhTurnDb=null;};db.onclose=()=>{_mhTurnDb=null;};ok(db);};
    r.onerror=()=>no(r.error);
  }),MH_TURN_WAIT_MS).then(db=>{if(!db)_mhTurnDb=null;return db;});
  return _mhTurnDb;
};
// 読み書きに失敗したら、つながりを捨てて次に開き直す(スマホで裏に回ったあと、つながりだけが切れて知らせが来ないことがある)
const mhTurnOr=async p=>{const v=await mhTurnSoon(p,MH_TURN_WAIT_MS);if(v===null)_mhTurnDb=null;return v;};
const mhTurnRead=async name=>{
  const db=await mhTurnDb();if(!db)return null;
  return mhTurnOr(new Promise((ok,no)=>{const r=db.transaction('turn').objectStore('turn').get(name);r.onsuccess=()=>ok(Number.isSafeInteger(r.result)&&r.result>0?r.result:0);r.onerror=()=>no(r.error);}));
};
const mhTurnWrite=async (name,n)=>{
  const db=await mhTurnDb();if(!db)return null;
  return mhTurnOr(new Promise((ok,no)=>{const t=db.transaction('turn','readwrite');t.objectStore('turn').put(n,name);t.oncomplete=()=>ok(true);t.onerror=t.onabort=()=>no(t.error);}));
};
const mhTurnMark=name=>{try{const n=Number(window.localStorage.getItem(MH_TURN_MARK_KEY+name));return Number.isSafeInteger(n)&&n>0?n:0;}catch(_){return 0;}};
const mhTurnRun=async (name,fn)=>{
  const n=await mhTurnRead(name);
  if(n!==null)for(const until=Date.now()+MH_TURN_WAIT_MS;mhTurnMark(name)<n&&Date.now()<until;)await new Promise(r=>setTimeout(r,10));
  try{return await fn();}
  finally{
    // 印を保存へ書けたときだけ番号を進める(書けないのに進めると、次からずっと待つ)
    if(n!==null){let ok=false;try{window.localStorage.setItem(MH_TURN_MARK_KEY+name,String(n+1));ok=true;}catch(_){/* いっぱいのとき */}if(ok)await mhTurnWrite(name,n+1);}
  }
};
const mhTurnLocked=(name,fn)=>(typeof navigator!=='undefined'&&navigator.locks&&typeof navigator.locks.request==='function'
  ?navigator.locks.request(name,()=>(typeof window!=='undefined'&&window.indexedDB&&!isStorageWriteBlocked()?mhTurnRun(name,fn):fn())):fn());
// イベントPは通常イベント共通の恒久残高。イベント終了では消さない。
const RHYTHM_EVENT_POINTS_KEY='mh_rhythm_event_points_v1';
const normalizeRhythmEventPoints=value=>{
  const n=Number(value);
  return Number.isFinite(n)?Math.min(Number.MAX_SAFE_INTEGER,Math.max(0,Math.floor(n))):0;
};
const loadRhythmEventPoints=async()=>normalizeRhythmEventPoints(await storeGet(RHYTHM_EVENT_POINTS_KEY,0,false));
const addRhythmEventPointsNow=async amount=>{
  const requested=normalizeRhythmEventPoints(amount);
  const before=await loadRhythmEventPoints();
  if(requested<=0)return {before,after:before,added:0};
  const after=Math.min(Number.MAX_SAFE_INTEGER,before+requested);
  const added=after-before;
  if(added>0)await storeSet(RHYTHM_EVENT_POINTS_KEY,after,false);
  return {before,after,added};
};
// ★「読む → 待つ → 足して書く」なので、待たずに2回続けて呼ぶと、2回とも同じ古い値を読み、
//   あとから書いたほうだけが残る。曲の終わりに本体のビートPとラッキーラッシュのおまけを続けて
//   足していて、本体のぶんが消えていた(2026-09-26 に見つけた。09-25 のラッキーラッシュ追加から)。
//   前の足し算が書き終わってから次を始める順番待ちにして、どこから呼んでも取りこぼさないようにする
let rhythmEventPointsQueue=Promise.resolve();
const addRhythmEventPoints=amount=>{
  const run=rhythmEventPointsQueue.then(()=>addRhythmEventPointsNow(amount));
  rhythmEventPointsQueue=run.catch(()=>{});
  return run;
};

// モンヒロビートの通算クリア回数(キーは data/breeder.js の RHYTHM_CLEAR_TOTAL_KEY)。
// スエゾービートのフレームを買える条件に使う。読んでから足して書くので、順番待ちにして取りこぼさない
const normalizeRhythmClearTotal=value=>{
  const n=Number(value);
  return Number.isFinite(n)?Math.min(Number.MAX_SAFE_INTEGER,Math.max(0,Math.floor(n))):0;
};
const loadRhythmClearTotal=async()=>normalizeRhythmClearTotal(await storeGet(RHYTHM_CLEAR_TOTAL_KEY,0,false));
let rhythmClearTotalQueue=Promise.resolve();
const addRhythmClearTotal=()=>{
  const run=rhythmClearTotalQueue.then(async()=>{
    const next=Math.min(Number.MAX_SAFE_INTEGER,(await loadRhythmClearTotal())+1);
    await storeSet(RHYTHM_CLEAR_TOTAL_KEY,next,false);
    return next;
  });
  rhythmClearTotalQueue=run.catch(()=>{});
  return run;
};

const storeList = async (prefix, shared=false) => {
  try {
    if (hasWinStorage()) {
      const r = await window.storage.list(prefix, shared);
      return (r && r.keys) ? r.keys : [];
    }
  } catch {}
  try {
    if (hasLocalStorage()) {
      const keys = [];
      for (let i=0;i<window.localStorage.length;i++){ const k=window.localStorage.key(i); if(k&&k.startsWith(prefix)) keys.push(k); }
      return keys;
    }
  } catch {}
  return Object.keys(_memStore).filter(k => k.startsWith(prefix));
};

// ===== デバッグ設定の合言葉(2026-10-20 社長決定・改善部の見直し M1) =====
// 合っていた端末だけ mh_debug_unlocked_v1 = '1' を持ち、次から聞かない(新しいキー。既存のキーは触らない)。
// リポジトリは公開なので、合言葉そのものは書かない。合言葉は短い(数字)ので、ただのハッシュだと総当たりで割れる。
// 塩(ランダムな固定値)+ PBKDF2(SHA-256・600,000回)で照らす(端末で1回0.3〜0.5秒ほど)。
// 合言葉を変えるときは node tools/debug-passphrase-hash.js <合言葉> で塩・回数・ハッシュを作り直す
const DEBUG_UNLOCK_KEY = 'mh_debug_unlocked_v1';
const DEBUG_PASSPHRASE_SALT = 'ba3fc07d01681734a3e290689e0d5f32';
const DEBUG_PASSPHRASE_ITERATIONS = 600000;
const DEBUG_PASSPHRASE_HASH = '1378175ce209b7dd290f1c4f5f5a92f8d4ca8127dbd46a845e99ada95a7166e6';
const debugPassphraseMatches = async (text) => {
  const phrase = String(text || '').trim();
  if (!phrase) return false;
  try {
    const subtle = typeof crypto !== 'undefined' && crypto.subtle;
    if (!subtle || typeof TextEncoder === 'undefined') return false;
    const salt = new Uint8Array(DEBUG_PASSPHRASE_SALT.match(/../g).map(h => parseInt(h, 16)));
    const key = await subtle.importKey('raw', new TextEncoder().encode(phrase), 'PBKDF2', false, ['deriveBits']);
    const bits = await subtle.deriveBits({ name:'PBKDF2', hash:'SHA-256', salt, iterations:DEBUG_PASSPHRASE_ITERATIONS }, key, 256);
    const hex = [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
    return hex === DEBUG_PASSPHRASE_HASH;
  } catch { return false; }
};
