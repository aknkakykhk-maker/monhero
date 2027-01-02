// ===== フレンド機能の通信層(Supabase の friend_codes / friend_links) =====
// 設計の正本: docs/spec/FRIENDS.md / SQL: docs/sql/friends/
//
// 決めごと:
//  ・保存データ(mh_*)・ランキング(rankings 等)・breeder_profiles には**一度も書き込まない**。
//    書くのは新設の friend_codes(自分のコードを1回だけ)と friend_links(関係)の2つだけ。
//  ・端末には何も保存しない。フレンドの正本はサーバー。新しい保存キーも作らない。
//  ・ログインが無いので、人は端末ごとのブリーダーID(ensureBreederId)で見分ける。
//  ・行は消さない。解除・断り・ブロックは status を変えるだけ(DELETE の権限が無い)。
//  ・1組(2人)は1行まで(SQLの一意索引)。逆向きに申請されていたら、その行を「承認」に変える。
//  ・表がまだ無い環境(SQL未適用)は「準備中」として扱う。エラー扱いにして画面を壊さない。
const FRIEND_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const FRIEND_CODE_LENGTH = 8;
const FRIENDS_MAX = 50;            // フレンドになれる人数の上限(承認済みの数)
const FRIENDS_PENDING_MAX = 30;    // 申請中(送った・届いた、それぞれ)の上限
const FRIEND_STATUS = Object.freeze({
  PENDING: 'pending', ACCEPTED: 'accepted', DECLINED: 'declined', BLOCKED: 'blocked', REMOVED: 'removed',
});
const FRIENDS_TABLE_CODES = 'friend_codes';
const FRIENDS_TABLE_LINKS = 'friend_links';
const FRIENDS_TIMEOUT_MS = 8000;
const FRIENDS_ONLINE_MS = 5 * 60 * 1000;           // 最後に開いてから5分以内は「いま」
let _friendsUnavailable = false;                   // 表が無いと分かったら、ページを閉じるまで使わない
let _friendPlaytimeDevicesUnavailable = false;   // 端末ごとのプレイ時間の表(friend_playtime_devices)がまだ無いとき(第4弾のSQL未適用)。送らない・読まない
let _friendProfileExtraUnavailable = false;        // friend_profiles に message / records の列がまだ無いとき(第3弾のSQL未適用)。外して送り直す
let _friendProfilesUnavailable = false;           // friend_profiles だけ無いと分かったとき(SQL未適用)。フレンド本体は止めない
let _friendCodeCache = null;                       // { breederId, code }
const friendsUnavailable = () => _friendsUnavailable;

// 申請の結果。画面はこの語だけを見て文言を決める(通信の細部を画面へ持ち込まない)
//   sent / accepted(逆向きの申請があったので成立) / already(すでにフレンド) / pending(申請済み)
//   self / notfound / blocked-by-me / unavailable(断られている・ブロックされている等。理由は言わない)
//   full(自分の上限) / their-full(相手の上限) / limit(申請の上限) / notready(準備中) / error
const friendsMakeCode = () => {
  let code = '';
  for (let i = 0; i < FRIEND_CODE_LENGTH; i += 1) {
    code += FRIEND_CODE_CHARS[Math.floor(Math.random() * FRIEND_CODE_CHARS.length)];
  }
  return code;
};
// 入力されたコードを整える(空白・ハイフン・小文字を許す)。8文字にそろわなければ空文字
const friendsNormalizeCode = (text) => {
  const code = String(text == null ? '' : text).toUpperCase().split('')
    .filter((ch) => FRIEND_CODE_CHARS.includes(ch)).join('');
  return code.length === FRIEND_CODE_LENGTH ? code : '';
};
// 表示用に4文字ずつ区切る(ABCD-2345)
const friendsFormatCode = (code) => {
  const text = typeof code === 'string' ? code : '';
  return text.length === FRIEND_CODE_LENGTH ? `${text.slice(0, 4)}-${text.slice(4)}` : text;
};
// ブリーダーIDとして安全な形か。URLの絞り込み(or=(...))へ入れるので、区切り文字を含むものは通さない
const friendsSafeId = (value) => (typeof value === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(value)) ? value : '';
// ランキングの1行から、フレンド申請の相手になれるブリーダーIDを取り出す(取れなければ空文字)。
// IDが付く前の古い記録(identityKey が name: で始まるもの)は、人を特定できないので申請できない
const friendsIdOfRankingEntry = (entry) => {
  const direct = friendsSafeId(entry?.breederId);
  if (direct) return direct;
  const key = typeof entry?.identityKey === 'string' ? entry.identityKey : '';
  return key.startsWith('name:') ? '' : friendsSafeId(key);
};
// モンスターの「顔アイコン」を、本番のプロフィールのアイコンとまったく同じ見え方で出すための材料(src と id)。
// プロフィールのアイコンは、BreederIcon が id で引く「拡大・位置の調整」を通して丸く切り抜いている。
// その id と絵の決め方は breederIconOptions と同じにする(ここで別の決め方を作らない):
//   ① 最初から使える8体 … モンスターidと、その顔アイコン(顔の専用絵が無ければ立ち絵)
//   ② それ以外 … マーケットで買えるプロフィールアイコン(type:'icon')。商品名は「◯◯のアイコン」
//      (スネグーラチカのように、顔アイコンとは別の絵を商品に使っている子もいるので、絵のファイルではなく名前で探す)
//   ③ 名前で見つからなければ、同じ絵のファイルの商品 → それも無ければモンスターidのまま(調整なし)
const friendsFaceIconOf = (baseId) => {
  const mon = ALL_PLAYER_MONSTERS[baseId];
  const faceSrc = mon ? (mon.faceIconUrl || mon.iconUrl) : null;
  if (!faceSrc) return null;
  const starters = typeof STARTER_MONSTER_IDS !== 'undefined' && Array.isArray(STARTER_MONSTER_IDS) ? STARTER_MONSTER_IDS : [];
  if (starters.includes(baseId)) return { src: faceSrc, id: baseId };
  const bare = (url) => String(url || '').split('?')[0];
  const items = (typeof BREEDER_MARKET_ITEMS !== 'undefined' && Array.isArray(BREEDER_MARKET_ITEMS) ? BREEDER_MARKET_ITEMS : [])
    .filter((entry) => entry && entry.type === 'icon');
  const byName = items.find((entry) => entry.name === `${mon.name}のアイコン`);
  if (byName) return { src: byName.icon, id: byName.id };
  const byPath = items.find((entry) => bare(entry.icon) === bare(faceSrc));
  return byPath ? { src: byPath.icon, id: byPath.id } : { src: faceSrc, id: baseId };
};
// ---- 最近いっしょに遊んだ人 / フレンドのメモ(どちらも端末だけに覚える。サーバーへは送らない) ----
const FRIEND_RECENT_KEY = 'mh_friend_recent_v1';
const FRIEND_RECENT_MAX = 30;
const FRIEND_NOTES_KEY = 'mh_friend_notes_v1';
const FRIEND_NOTE_MAX = 12;
const FRIEND_NOTES_COUNT_MAX = 200;
const friendsNormalizeRecent = (raw) => {
  const out = [];
  (Array.isArray(raw) ? raw : []).forEach((e) => {
    const id = friendsSafeId(e && e.id);
    const at = Number(e && e.at);
    if (id && !out.some((x) => x.id === id)) out.push({ id, name: String((e && e.name) || '').replace(/[\u0000-\u001f]/g, '').slice(0, 12) || '名無しのブリーダー', at: Number.isFinite(at) && at > 0 ? at : 0 });
  });
  return out.sort((a, b) => b.at - a.at).slice(0, FRIEND_RECENT_MAX);
};
// 覚えている一覧へ、いま同じ部屋にいる人を加える(新しい順・同じ人は1件・最大30人)。selfId は自分(覚えない)
const friendsMergeRecent = (existing, incoming, nowMs, selfId = '') => {
  const fresh = (Array.isArray(incoming) ? incoming : []).filter((e) => e && friendsSafeId(e.id) && e.id !== selfId).map((e) => ({ id: e.id, name: e.name, at: nowMs }));
  return friendsNormalizeRecent([...fresh, ...friendsNormalizeRecent(existing)]);
};
const friendsRememberRecent = async (incoming) => {
  try {
    const saved = friendsNormalizeRecent(await storeGet(FRIEND_RECENT_KEY, [], false));
    const next = friendsMergeRecent(saved, incoming, Date.now());
    if (JSON.stringify(next) !== JSON.stringify(saved)) await storeSet(FRIEND_RECENT_KEY, next, false);
  } catch (error) { /* 覚えられなくても、遊びには影響しない */ }
};
// フレンドごとのメモ(自分だけに見える。12文字まで)。{ ブリーダーID: メモ }。壊れていれば空へ倒す
const friendsCleanNote = (value) => String(value == null ? '' : value).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, FRIEND_NOTE_MAX);
const friendsNormalizeNotes = (raw) => {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  Object.keys(raw).slice(0, FRIEND_NOTES_COUNT_MAX).forEach((id) => {
    const safe = friendsSafeId(id);
    const note = friendsCleanNote(raw[id]);
    if (safe && note) out[safe] = note;
  });
  return out;
};
// 招待リンク(コードを渡す): 開くとフレンド申請の確認が出る。base は今開いているページのURL(? 以降なし)
const friendsInviteLink = (base, code) => {
  const c = friendsNormalizeCode(code);
  const url = String(base || '').split('#')[0].split('?')[0];
  return c && url ? `${url}?friend=${c}` : '';
};
// いまのURLの検索部分(?friend=ABCD2345)から、フレンドコードを取り出す(無い・形が違えば空)
const friendsCodeFromSearch = (search) => {
  const m = String(search || '').match(/[?&]friend=([^&#]*)/);
  if (!m) return '';
  let raw = m[1];
  try { raw = decodeURIComponent(raw); } catch (error) { return ''; }
  return friendsNormalizeCode(raw);
};
// 招待リンクで来たフレンドのコードを預ける所(部屋の招待 mh_pending_room_link_v1 と同じ考え方)。はじめての案内の途中で開き直しても失わない。3日で捨てる
const MH_FRIEND_LINK_KEY = 'mh_pending_friend_link_v1';
const MH_FRIEND_LINK_TTL_MS = 3 * 24 * 60 * 60 * 1000;
const mhNormalizeFriendLink = (v, now = Date.now()) => {
  if (!v || typeof v !== 'object') return '';
  const at = Number(v.at);
  if (!Number.isFinite(at) || at > now + 60000 || now - at > MH_FRIEND_LINK_TTL_MS) return '';
  return typeof v.code === 'string' ? friendsNormalizeCode(v.code) : '';
};
// ---- スコア勝負: 相手の曲ごとのベストと、自分の記録を、同じ曲・同じ難易度で比べる ----
// friendSongs … 相手の records.rhythm.songs / myBest … normalizeRhythmBestRecords の形
const friendsCompareScores = (friendSongs, myBest) => (Array.isArray(friendSongs) ? friendSongs : []).map((e) => {
  const mine = myBest && myBest[e.s] && myBest[e.s][e.d] ? friendsInt(myBest[e.s][e.d].bestScore) : 0;
  const played = !!(myBest && myBest[e.s] && myBest[e.s][e.d] && myBest[e.s][e.d].played);
  const diff = mine - e.sc;
  return { ...e, mine, played, diff, result: !played ? 'none' : diff > 0 ? 'win' : diff < 0 ? 'lose' : 'draw' };
});
// ---- フレンド一覧の並べ替え・絞り込み・お気に入り(端末だけの設定。サーバーには送らない) ----
// お気に入りは新しい保存キーへ、ブリーダーIDの配列だけを覚える。壊れていても空へ倒す
const FRIEND_FAVORITES_KEY = 'mh_friend_favorites_v1';
const FRIEND_FAVORITES_MAX = 100;
const friendsNormalizeFavorites = (raw) => {
  const list = Array.isArray(raw) ? raw : [];
  const out = [];
  list.forEach((id) => { const safe = friendsSafeId(id); if (safe && !out.includes(safe)) out.push(safe); });
  return out.slice(0, FRIEND_FAVORITES_MAX);
};
// 一覧に出す順に並べて返す。①お気に入り ②ログイン中 ③最近開いた順 ④名前。query(名前の一部)があれば絞り込む。
// views は friendsGroup の friends / looks は breeder_profiles / summaries は friend_profiles(どちらも無い人は空でよい)
const friendsArrangeList = ({ views, looks, summaries, favorites, query, nowMs, notes = null }) => {
  const fav = new Set(Array.isArray(favorites) ? favorites : []);
  const text = String(query == null ? '' : query).trim().toLowerCase();
  const rows = (Array.isArray(views) ? views : []).map((view) => {
    const look = (looks && looks[view.otherId]) || {};
    const sum = (summaries && summaries[view.otherId]) || null;
    const at = Math.max(sum ? sum.updatedAt || 0 : 0, look.lastSeenAt || 0);
    const seen = friendsPresenceText(sum ? sum.place : null, at, nowMs);
    const note = (notes && notes[view.otherId]) || '';
    return { view, name: look.userName || '名無しのブリーダー', note, favorite: fav.has(view.otherId), online: seen.online, seenAt: at };
  }).filter((row) => !text || row.name.toLowerCase().includes(text) || row.note.toLowerCase().includes(text));
  rows.sort((a, b) => (Number(b.favorite) - Number(a.favorite)) || (Number(b.online) - Number(a.online))
    || (b.seenAt - a.seenAt) || a.name.localeCompare(b.name, 'ja'));
  return rows;
};
const friendsStatusOf = (value) => (Object.values(FRIEND_STATUS).includes(value) ? value : FRIEND_STATUS.REMOVED);

// 行(サーバーの形)を、自分から見た形へ。otherId が相手
const friendLinkView = (selfId, row) => {
  const requester = typeof row?.requester_id === 'string' ? row.requester_id : '';
  const target = typeof row?.target_id === 'string' ? row.target_id : '';
  if (!selfId || (requester !== selfId && target !== selfId)) return null;
  const outgoing = requester === selfId;
  const otherId = outgoing ? target : requester;
  if (!otherId) return null;
  const status = friendsStatusOf(row?.status);
  const updatedMs = Date.parse(row?.updated_at);
  return {
    otherId, status, outgoing,
    blockedByMe: status === FRIEND_STATUS.BLOCKED && row?.blocked_by === selfId,
    updatedAt: Number.isFinite(updatedMs) ? updatedMs : 0,
  };
};
// 関係の一覧を、画面のタブごとに仕分ける。ブロックされた側(相手が自分をブロック)には何も見せない
const friendsGroup = (selfId, rows) => {
  const groups = { friends: [], incoming: [], outgoing: [], blocked: [] };
  (Array.isArray(rows) ? rows : []).forEach((row) => {
    const view = friendLinkView(selfId, row);
    if (!view) return;
    if (view.status === FRIEND_STATUS.ACCEPTED) groups.friends.push(view);
    else if (view.status === FRIEND_STATUS.PENDING) (view.outgoing ? groups.outgoing : groups.incoming).push(view);
    else if (view.blockedByMe) groups.blocked.push(view);
  });
  Object.values(groups).forEach((list) => list.sort((a, b) => b.updatedAt - a.updatedAt));
  return groups;
};
// 最後に開いた時刻から「いま」「◯分前」「◯時間前」「◯日前」の文を作る(表示用の純粋な計算)
const friendsLastSeenText = (updatedAtMs, nowMs) => {
  if (!Number.isFinite(updatedAtMs) || updatedAtMs <= 0) return 'さいごに開いた時間はわかりません';
  const diff = Math.max(0, nowMs - updatedAtMs);
  if (diff < FRIENDS_ONLINE_MS) return 'いま遊んでいるかも';
  const minutes = Math.floor(diff / 60000);
  if (minutes < 60) return `${minutes}分前に開きました`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}時間前に開きました`;
  return `${Math.floor(hours / 24)}日前に開きました`;
};

// ---- 通信の下回り ----
// 失敗は throw、表が無いときだけ notReady を付けた Error を投げる。画面側はそれを「準備中」に変える
// soft … friend_profiles のように「無くてもフレンドは動く」表。無いと分かっても全体は止めず、softMissing だけを付けて投げる
const friendsRequest = async (path, { method = 'GET', body = null, prefer = null, soft = false, token = '' } = {}) => {
  if (_friendsUnavailable) { const e = new Error('friends tables are not ready'); e.notReady = true; throw e; }
  if (soft && _friendProfilesUnavailable) { const e = new Error('friend_profiles is not ready'); e.softMissing = true; throw e; }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FRIENDS_TIMEOUT_MS);
  try {
    const headers = { ...SB_HEADERS, ...(prefer ? { 'Prefer': prefer } : {}), ...(token ? { 'Authorization': `Bearer ${token}` } : {}) };
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      method, headers, cache: 'no-store', signal: controller.signal,
      body: body === null ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    if (!res.ok) {
      if (!path.startsWith('rpc/') && _isMissingTableError(res.status, text)) {
        if (soft) { _friendProfilesUnavailable = true; const e = new Error('friend_profiles is not ready'); e.softMissing = true; throw e; }
        _friendsUnavailable = true;
        const e = new Error('friends tables are not ready'); e.notReady = true; throw e;
      }
      const e = new Error(`friends ${method} ${path.split('?')[0]} ${res.status}: ${text || res.statusText}`);
      e.status = res.status;
      throw e;
    }
    return text ? JSON.parse(text) : [];
  } catch (error) {
    if (error && error.name === 'AbortError') throw new Error(`friends request timed out after ${FRIENDS_TIMEOUT_MS}ms`);
    throw error;
  } finally {
    clearTimeout(timer);
  }
};
const friendsPairFilter = (a, b) =>
  `or=(and(requester_id.eq.${a},target_id.eq.${b}),and(requester_id.eq.${b},target_id.eq.${a}))`;
const friendsFetchPair = async (a, b) => {
  const rows = await friendsRequest(`${FRIENDS_TABLE_LINKS}?select=*&${friendsPairFilter(a, b)}&limit=1`);
  return Array.isArray(rows) && rows.length ? rows[0] : null;
};
// 行の書き換え(PATCH)。主キーの2列で1行だけを指す。向きを入れ替える場合も、いまの向きで指す
const friendsPatchLink = (row, changes) => friendsRequest(
  `${FRIENDS_TABLE_LINKS}?requester_id=eq.${row.requester_id}&target_id=eq.${row.target_id}`,
  { method: 'PATCH', body: changes, prefer: 'return=minimal' });

// ---- 端末の印(mh_friend_key_v1・2026-12-25) ----
// フレンドの書き込みは、番号(ブリーダーID)と一緒に、この端末が持つ印を付けて関数へ送る。フレンドだけに見せる中身も、印を付けて読む。
//   { v:1, id, key(16進64字), ok, got } … id=どの番号の印か(引き継ぎで番号だけが入れ替わった時に、別の番号の印を使わない) / ok=登録が済んだ / got=登録の時に一緒に送った物の目印(増えた時だけ、もう1度送る)
// ★印が使えない時は、どれも今までの道(表へじかに)へ戻る。フレンドの機能もゲームも止めない
//   state … 'ok' 使える / 'taken' 同じ番号がほかの端末で登録済み / 'off' サーバーにまだ関数が無い / 'none' いまは分からない(保存できない・つながらない。1分たったら、また試す)
const FRIEND_KEY_STORE = 'mh_friend_key_v1';
const FRIEND_KEY_RETRY_MS = 60 * 1000;
let _friendKey = { id: '', key: '', state: '', at: 0 };
let _friendKeyWait = null;
const friendsNormalizeKey = (value, id) => (value && typeof value === 'object' && !Array.isArray(value) && value.id === id && /^[0-9a-f]{64}$/.test(value.key)
  ? { v: 1, id, key: value.key, ok: value.ok === true, got: (Array.isArray(value.got) ? value.got : []).filter((x) => typeof x === 'string' && /^[a-z][0-9a-z]{1,8}$/.test(x)).slice(-12) } : null);
const friendsMakeKey = () => { try { return Array.from(globalThis.crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join(''); } catch (error) { return ''; } };
const friendsRpc = (name, body, token = '') => friendsRequest(`rpc/${name}`, { method: 'POST', body, token });
// 登録の時に一緒に送る物: この端末が前から持っているランキングなどの鍵と、クラウドのログイン(している人だけ)
//   目印は短い印(元の値には戻せない)で、端末の got に控える
const friendsShortMark = (kind, text) => { let h = 2166136261; for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return kind + (h >>> 0).toString(36); };
const friendsHeldKeys = async () => {
  const out = [];
  for (const [kind, store, pick] of [['b', 'mh_rhythm_rank_v1', (v) => v && v.k], ['c', 'mh_card_deck_owner_key_v1', (v) => v], ['m', 'mh_masmon_pvp_owner_key_v1', (v) => v]]) {
    try { const key = pick(await storeGet(store, null, false)); if (typeof key === 'string' && /^[A-Za-z0-9_-]{24,128}$/.test(key)) out.push({ key, mark: friendsShortMark(kind, key) }); } catch (error) { /* 無いのと同じ */ }
  }
  return out;
};
const FRIEND_LOGIN_WAIT_MS = 4000; // ログインの取り直しを、これより長く待たない
const friendsLoginMark = () => { try { const s = typeof cloudReadSession === 'function' ? cloudReadSession() : null; return s ? friendsShortMark('u', s.user_id) : ''; } catch (error) { return ''; } };
const friendsLoginToken = async () => {
  try {
    const s = await Promise.race([mhCloudGetSession(), new Promise((resolve) => setTimeout(() => resolve(null), FRIEND_LOGIN_WAIT_MS))]);
    return s ? { token: s.access_token, mark: friendsShortMark('u', s.user_id) } : null;
  } catch (error) { return null; }
};
// 登録。ログインが切れていて断られたら、ログイン無しでもう1度送る。{ answer, marks }
const friendsClaim = async (id, key, held) => {
  const body = { p_id: id, p_key: key, p_keys: held.map((x) => x.key) }, marks = held.map((x) => x.mark);
  const login = friendsLoginMark() ? await friendsLoginToken() : null;
  if (login) {
    try { return { answer: await friendsRpc('friend_key_claim', body, login.token), marks: [...marks, login.mark] }; } catch (error) { if (!error || error.status !== 401) throw error; }
  }
  return { answer: await friendsRpc('friend_key_claim', body), marks };
};
const friendsRpcMissing = (error) => !!error && error.status === 404;
const friendsKeyRefused = (error) => !!error && /"message"\s*:\s*"friend_key"/.test(String(error.message));
const friendsLoadKey = async (id, claim) => {
  const done = (state, key = '') => { _friendKey = { id, key, state, at: Date.now() }; return key; };
  let mine = null;
  try {
    mine = friendsNormalizeKey(await storeGet(FRIEND_KEY_STORE, null, false), id);
    const held = await friendsHeldKeys(), login = friendsLoginMark();
    if (mine && mine.ok && !claim && [...held.map((x) => x.mark), ...(login ? [login] : [])].every((x) => mine.got.includes(x))) return done('ok', mine.key);
    if (!mine || !mine.ok) {
      const key = mine ? mine.key : friendsMakeKey();
      if (!key) return done('none');
      // 端末に残った物だけを登録する(保存できない端末で、毎回ちがう印を登録しない)。
      // ★storeSet は書けなくてもメモリに控え、storeGet はそれを返すので、返り値で確かめる(返り値だけだと、保存を止めている間も true になるので、読み直しも見る)
      const wrote = await storeSet(FRIEND_KEY_STORE, { v: 1, id, key, ok: false, got: [] }, false);
      mine = friendsNormalizeKey(await storeGet(FRIEND_KEY_STORE, null, false), id);
      if (wrote !== true || !mine || mine.key !== key) return done('none');
    }
    const { answer, marks } = await friendsClaim(id, mine.key, held);
    if (answer === 'ok') {
      const got = Array.from(new Set([...mine.got, ...marks])).slice(-12);
      if (!mine.ok || got.length !== mine.got.length) await storeSet(FRIEND_KEY_STORE, { ...mine, ok: true, got }, false);
      return done('ok', mine.key);
    }
    if (answer !== 'taken') return mine.ok && !claim ? done('ok', mine.key) : done('none');
    // 使えない印は残さない(このあと引き継ぎに写ると、写した先の正しい印と入れ替わるため)。一度使えた印は消さない
    // 同じ端末の別の窓が先に登録していたら、そちらの印を使う
    const saved = friendsNormalizeKey(await storeGet(FRIEND_KEY_STORE, null, false), id);
    if (saved && saved.key !== mine.key) return saved.ok ? done('ok', saved.key) : done('none');
    if (!mine.ok) await storeSet(FRIEND_KEY_STORE, null, false);
    return done('taken');
  } catch (error) {
    if (friendsRpcMissing(error)) return done('off');
    return mine && mine.ok && !claim ? done('ok', mine.key) : done('none'); // 登録済みの印は、足す物が送れなかっただけなら、そのまま使う
  }
};
// この番号の印。使えない時は ''
const friendsKeyFor = async (idRaw, claim = false) => {
  const id = friendsSafeId(idRaw);
  if (!id || typeof storeGet !== 'function' || typeof storeSet !== 'function' || typeof ensureBreederId !== 'function') return '';
  if (friendsSafeId(await ensureBreederId()) !== id) return ''; // 印は、この端末の番号の分だけを用意する
  if (_friendKeyWait) await _friendKeyWait;
  const now = _friendKey;
  if (now.id === id && !claim && (now.state === 'ok' || now.state === 'taken' || now.state === 'off' || (now.state === 'none' && Date.now() - now.at < FRIEND_KEY_RETRY_MS))) return now.key;
  _friendKeyWait = friendsLoadKey(id, claim);
  try { return await _friendKeyWait; } finally { _friendKeyWait = null; }
};
// 起動した時と、クラウドにログインした時に呼ぶ。印を用意する(無ければ作る・足りない物を送る)。遊んでいる途中に新しい保存を始めないように、ここで済ませる
const friendsKeyStart = async (id) => {
  if (_friendKeyWait) { try { await _friendKeyWait; } catch (error) { /* 下で試し直す */ } }
  _friendKey = { id: '', key: '', state: '', at: 0 };
  return friendsKeyFor(id);
};
// 印を付けて呼ぶ。印が使えない・関数が無い・関数がエラーを返した時は { used:false }(呼ぶ側が今までの道へ戻る)。印が合わないと言われたら、1回だけ登録し直す
const friendsWithKey = async (id, call) => {
  for (let round = 0; round < 2; round += 1) {
    const key = await friendsKeyFor(id, round > 0);
    if (!key) break;
    try { return { used: true, value: await call(key) }; } catch (error) {
      if (friendsRpcMissing(error)) { _friendKey = { id: friendsSafeId(id), key: '', state: 'off', at: Date.now() }; break; }
      if (!friendsKeyRefused(error)) { if (error && error.status) { console.error('[friends]', error.message); break; } throw error; }
    }
  }
  return { used: false, value: null };
};
// 自分がブロックしている相手のうち、行に出ていない分。読めない時は空(今までどおりの一覧)
const friendsFetchOwnBlocks = async (id) => {
  try { const { value } = await friendsWithKey(id, (key) => friendsRpc('friend_blocks_list', { p_id: id, p_key: key })); return Array.isArray(value) ? value : []; } catch (error) { return []; }
};
// 申請・承認・解除・ブロック。返り値は画面の言葉の印(sent・accepted…)。印が使えない時は null
const friendsAct = async (selfId, otherId, act) => {
  const { value } = await friendsWithKey(selfId, (key) => friendsRpc('friend_link_act', { p_id: selfId, p_key: key, p_other: otherId, p_act: act }));
  return typeof value === 'string' && value ? value : null;
};

// ---- 自分のフレンドコード ----
// 初回だけ作って登録する。同じコードが取られていたら(409)作り直す。登録済みなら同じものを返す
const sbEnsureFriendCode = async (breederId) => {
  const id = friendsSafeId(breederId);
  if (!id) return null;
  if (_friendCodeCache && _friendCodeCache.breederId === id) return _friendCodeCache.code;
  const found = async () => {
    const rows = await friendsRequest(`${FRIENDS_TABLE_CODES}?select=friend_code&breeder_id=eq.${id}&limit=1`);
    const code = Array.isArray(rows) && rows.length ? friendsNormalizeCode(rows[0].friend_code) : '';
    if (code) _friendCodeCache = { breederId: id, code };
    return code || null;
  };
  const existing = await found();
  if (existing) return existing;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      await friendsRequest(FRIENDS_TABLE_CODES, {
        method: 'POST', body: [{ breeder_id: id, friend_code: friendsMakeCode() }], prefer: 'return=minimal' });
      const created = await found();
      if (created) return created;
    } catch (error) {
      if (error && error.notReady) throw error;
      if (error && error.status === 409) {
        // 自分の行がもうある(別の画面から同時に作った)なら、それを使う。無ければコードの重なりなので作り直す
        const again = await found();
        if (again) return again;
        continue;
      }
      throw error;
    }
  }
  return null;
};
// コードから相手のブリーダーIDを引く
const sbFindBreederIdByCode = async (rawCode) => {
  const code = friendsNormalizeCode(rawCode);
  if (!code) return null;
  const rows = await friendsRequest(`${FRIENDS_TABLE_CODES}?select=breeder_id&friend_code=eq.${code}&limit=1`);
  return Array.isArray(rows) && rows.length ? friendsSafeId(rows[0].breeder_id) || null : null;
};

// ---- 関係の読み込み ----
// 行をそのまま読む(人数を数える時は、こちらを使う)
const friendsFetchRows = async (breederId) => {
  const id = friendsSafeId(breederId);
  if (!id) return [];
  const rows = await friendsRequest(
    `${FRIENDS_TABLE_LINKS}?select=*&or=(requester_id.eq.${id},target_id.eq.${id})&order=updated_at.desc&limit=300`);
  return Array.isArray(rows) ? rows : [];
};
// 自分の関係の行を読む
const sbFetchFriendLinks = async (breederId) => {
  const id = friendsSafeId(breederId), list = await friendsFetchRows(id);
  // お互いにブロックしている時、行に出るのは片方だけ。自分の分は印を付けて読み、ふつうの自分のブロックと同じに見せる(r1223-731)
  const hidden = list.filter((row) => row && row.status === FRIEND_STATUS.BLOCKED && row.blocked_by !== id);
  if (!hidden.length) return list;
  const mine = await friendsFetchOwnBlocks(id);
  return list.map((row) => (hidden.includes(row) && mine.includes(row.requester_id === id ? row.target_id : row.requester_id) ? { ...row, blocked_by: id } : row));
};
// 相手たちの名前・アイコン・フレーム・最後に開いた時刻(breeder_profiles から。読むだけ)
const sbFetchFriendProfiles = async (ids) => {
  const safe = Array.from(new Set((Array.isArray(ids) ? ids : []).map(friendsSafeId).filter(Boolean))).slice(0, 100);
  const byId = {};
  if (!safe.length) return byId;
  const rows = await friendsRequest(
    `breeder_profiles?select=breeder_id,user_name,icon,profile_frame,updated_at&breeder_id=in.(${safe.join(',')})`);
  (Array.isArray(rows) ? rows : []).forEach((row) => {
    if (!row || typeof row.breeder_id !== 'string') return;
    const at = Date.parse(row.updated_at);
    byId[row.breeder_id] = {
      userName: row.user_name || '名無しのブリーダー',
      icon: row.icon ?? null,
      profileFrame: normalizeProfileFrameId(row.profile_frame),
      lastSeenAt: Number.isFinite(at) ? at : 0,
    };
  });
  return byId;
};
// プロフィールの中身(モンヒロビートの合計スコア・曲数・ブリーダーLv)。既存の総合ランキングの表から読むだけ
const sbFetchFriendRhythmSummary = async (breederId) => {
  const id = friendsSafeId(breederId);
  if (!id) return null;
  try {
    const rows = await sbFetchRhythmTotalRankings({ limit: 1, identityKeys: [id], requestId: 'friend-profile' });
    const row = Array.isArray(rows) && rows.length ? rows[0] : null;
    return row ? rhythmTotalRankingEntryFromRow(row) : null;
  } catch (error) {
    return null;   // 総合ランキングが準備中・通信失敗でも、プロフィールそのものは出す
  }
};

// ---- 申請・承認・解除・ブロック ----
const friendsCountAccepted = (selfId, rows) =>
  (Array.isArray(rows) ? rows : []).filter((row) => friendLinkView(selfId, row)?.status === FRIEND_STATUS.ACCEPTED).length;
const friendsCountOutgoing = (selfId, rows) =>
  (Array.isArray(rows) ? rows : []).filter((row) => {
    const view = friendLinkView(selfId, row);
    return view && view.status === FRIEND_STATUS.PENDING && view.outgoing;
  }).length;
const friendsGuard = async (fn) => {
  try { return await fn(); } catch (error) {
    if (error && error.notReady) return 'notready';
    console.error('[friends]', error && error.message ? error.message : error);
    // ほかの端末で登録済みの番号は、表へじかに書けなくなった後は操作できない
    return _friendKey.state === 'taken' && error && (error.status === 401 || error.status === 403) ? 'moved' : 'error';
  }
};
// 相手の承認済みの数(上限の判定用)。取れなければ判定しない(通す)
const friendsAcceptedCountOf = async (id) => {
  try {
    const rows = await friendsFetchRows(id);
    return friendsCountAccepted(id, rows);
  } catch (error) { return 0; }
};

const sbSendFriendRequest = (selfIdRaw, targetIdRaw) => friendsGuard(async () => {
  const selfId = friendsSafeId(selfIdRaw);
  const targetId = friendsSafeId(targetIdRaw);
  if (!selfId || !targetId) return 'error';
  if (selfId === targetId) return 'self';
  const done = await friendsAct(selfId, targetId, 'request');
  if (done) return done;
  const mine = await sbFetchFriendLinks(selfId);
  if (friendsCountOutgoing(selfId, mine) >= FRIENDS_PENDING_MAX) return 'limit';
  const existing = mine.find((row) => friendLinkView(selfId, row)?.otherId === targetId) || null;
  if (!existing) {
    // 1組1行で、どちらの向きの行も自分の一覧に入る。ここに無ければ、この2人の行はまだ無い
    if (friendsCountAccepted(selfId, mine) >= FRIENDS_MAX) return 'full';
    try {
      await friendsRequest(FRIENDS_TABLE_LINKS, {
        method: 'POST', body: [{ requester_id: selfId, target_id: targetId, status: FRIEND_STATUS.PENDING }],
        prefer: 'return=minimal' });
      return 'sent';
    } catch (error) {
      if (error && error.status === 409) return 'pending';   // 同時に申請された。もう行がある
      throw error;
    }
  }
  const view = friendLinkView(selfId, existing);
  switch (view.status) {
    case FRIEND_STATUS.ACCEPTED: return 'already';
    case FRIEND_STATUS.PENDING:
      if (view.outgoing) return 'pending';
      // 相手からも申請が来ていた → そのまま成立させる
      if (friendsCountAccepted(selfId, mine) >= FRIENDS_MAX) return 'full';
      if (await friendsAcceptedCountOf(targetId) >= FRIENDS_MAX) return 'their-full';
      await friendsPatchLink(existing, { status: FRIEND_STATUS.ACCEPTED });
      return 'accepted';
    case FRIEND_STATUS.BLOCKED:
      return view.blockedByMe ? 'blocked-by-me' : 'unavailable';
    case FRIEND_STATUS.DECLINED:
      // 自分が断った相手へは申請できる。自分の申請を断られた場合は、理由を言わず申請できないことにする
      if (view.outgoing) return 'unavailable';
      // fallthrough
    default:   // removed / declined(自分が断った)
      if (friendsCountAccepted(selfId, mine) >= FRIENDS_MAX) return 'full';
      await friendsPatchLink(existing, {
        requester_id: selfId, target_id: targetId, status: FRIEND_STATUS.PENDING, blocked_by: null });
      return 'sent';
  }
});

// 届いた申請への返事。action: 'accept' | 'decline' | 'block'
const sbRespondFriendRequest = (selfIdRaw, otherIdRaw, action) => friendsGuard(async () => {
  const selfId = friendsSafeId(selfIdRaw);
  const otherId = friendsSafeId(otherIdRaw);
  if (!selfId || !otherId) return 'error';
  const done = await friendsAct(selfId, otherId, action === 'accept' || action === 'block' ? action : 'decline');
  if (done) return done;
  const row = await friendsFetchPair(selfId, otherId);
  const view = row ? friendLinkView(selfId, row) : null;
  if (!view || view.status !== FRIEND_STATUS.PENDING || view.outgoing) return 'gone';   // もう取り下げられた等
  if (action === 'accept') {
    const mine = await sbFetchFriendLinks(selfId);
    if (friendsCountAccepted(selfId, mine) >= FRIENDS_MAX) return 'full';
    if (await friendsAcceptedCountOf(otherId) >= FRIENDS_MAX) return 'their-full';
    await friendsPatchLink(row, { status: FRIEND_STATUS.ACCEPTED });
    return 'accepted';
  }
  if (action === 'block') {
    await friendsPatchLink(row, { status: FRIEND_STATUS.BLOCKED, blocked_by: selfId });
    return 'blocked';
  }
  await friendsPatchLink(row, { status: FRIEND_STATUS.DECLINED });
  return 'declined';
});
// 自分が送った申請の取り下げ(行は消さず、解除済みにする)
const sbCancelFriendRequest = (selfIdRaw, otherIdRaw) => friendsGuard(async () => {
  const selfId = friendsSafeId(selfIdRaw);
  const otherId = friendsSafeId(otherIdRaw);
  if (!selfId || !otherId) return 'error';
  const done = await friendsAct(selfId, otherId, 'cancel');
  if (done) return done;
  const row = await friendsFetchPair(selfId, otherId);
  const view = row ? friendLinkView(selfId, row) : null;
  if (!view || view.status !== FRIEND_STATUS.PENDING || !view.outgoing) return 'gone';
  await friendsPatchLink(row, { status: FRIEND_STATUS.REMOVED });
  return 'cancelled';
});
const sbRemoveFriend = (selfIdRaw, otherIdRaw) => friendsGuard(async () => {
  const selfId = friendsSafeId(selfIdRaw);
  const otherId = friendsSafeId(otherIdRaw);
  if (!selfId || !otherId) return 'error';
  const done = await friendsAct(selfId, otherId, 'remove');
  if (done) return done;
  const row = await friendsFetchPair(selfId, otherId);
  const view = row ? friendLinkView(selfId, row) : null;
  if (!view || view.status !== FRIEND_STATUS.ACCEPTED) return 'gone';
  await friendsPatchLink(row, { status: FRIEND_STATUS.REMOVED });
  return 'removed';
});
const sbBlockFriendUser = (selfIdRaw, otherIdRaw) => friendsGuard(async () => {
  const selfId = friendsSafeId(selfIdRaw);
  const otherId = friendsSafeId(otherIdRaw);
  if (!selfId || !otherId || selfId === otherId) return 'error';
  const done = await friendsAct(selfId, otherId, 'block');
  if (done) return done;
  const row = await friendsFetchPair(selfId, otherId);
  if (!row) {
    await friendsRequest(FRIENDS_TABLE_LINKS, {
      method: 'POST', body: [{ requester_id: selfId, target_id: otherId, status: FRIEND_STATUS.BLOCKED, blocked_by: selfId }],
      prefer: 'return=minimal' });
    return 'blocked';
  }
  // 相手が先にブロックしていても同じように送る(2人のブロックは別々に残る・r1223-731)
  await friendsPatchLink(row, { status: FRIEND_STATUS.BLOCKED, blocked_by: selfId });
  return 'blocked';
});
const sbUnblockFriendUser = (selfIdRaw, otherIdRaw) => friendsGuard(async () => {
  const selfId = friendsSafeId(selfIdRaw);
  const otherId = friendsSafeId(otherIdRaw);
  if (!selfId || !otherId) return 'error';
  const done = await friendsAct(selfId, otherId, 'unblock');
  if (done) return done;
  const row = await friendsFetchPair(selfId, otherId);
  const view = row ? friendLinkView(selfId, row) : null;
  if (!view || !view.blockedByMe) return 'gone';
  await friendsPatchLink(row, { status: FRIEND_STATUS.REMOVED, blocked_by: null });
  return 'unblocked';
});

// ---- マルチへの招待(friend_invites) ----
// モンヒロビートのマルチ(プライベートルーム)の部屋コードを、フレンドへ渡す。
// 送る人→受ける人ごとに1行へ上書きされる(古い招待が残り続けない)。
// 受ける側は、マルチの入口画面で数秒ごとに読み、承認済みのフレンドからの3分以内の招待だけを出す。
const FRIEND_INVITE_TTL_MS = 3 * 60 * 1000;
const FRIEND_INVITE_POLL_MS = 8000;
const FRIEND_INVITE_CODE_RE = /^[A-HJ-NP-Z2-9]{4}$/;
// 招待を送る(送る相手が承認済みのフレンドかどうかは、画面が名簿から選ばせることで守る)
const sbSendRoomInvite = (selfIdRaw, targetIdRaw, roomCode) => friendsGuard(async () => {
  const selfId = friendsSafeId(selfIdRaw);
  const targetId = friendsSafeId(targetIdRaw);
  const code = typeof roomCode === 'string' ? roomCode.toUpperCase() : '';
  if (!selfId || !targetId || selfId === targetId || !FRIEND_INVITE_CODE_RE.test(code)) return 'error';
  await friendsRequest(`friend_invites?on_conflict=sender_id,target_id`, {
    // 時刻も書く(表には書き換えで時刻を新しくする仕掛けが無いので、同じ相手への2回目の招待が古いまま届かなかった。2026-10-26)
    method: 'POST', body: [{ sender_id: selfId, target_id: targetId, room_code: code, created_at: new Date().toISOString() }],
    prefer: 'resolution=merge-duplicates,return=minimal' });
  return 'invited';
});
// 自分に届いている、有効な招待を返す。[{ senderId, roomCode, createdAt }] (新しい順)
const sbFetchRoomInvites = async (selfIdRaw, nowMs) => {
  const selfId = friendsSafeId(selfIdRaw);
  if (!selfId) return [];
  const since = new Date(nowMs - FRIEND_INVITE_TTL_MS).toISOString();
  const rows = await friendsRequest(
    `friend_invites?select=sender_id,room_code,created_at&target_id=eq.${selfId}`
    + `&created_at=gte.${encodeURIComponent(since)}&order=created_at.desc&limit=20`);
  return (Array.isArray(rows) ? rows : []).map((row) => {
    const at = Date.parse(row?.created_at);
    const code = typeof row?.room_code === 'string' ? row.room_code.toUpperCase() : '';
    return { senderId: friendsSafeId(row?.sender_id), roomCode: code, createdAt: Number.isFinite(at) ? at : 0 };
  }).filter((invite) => invite.senderId && FRIEND_INVITE_CODE_RE.test(invite.roomCode)
    && nowMs - invite.createdAt <= FRIEND_INVITE_TTL_MS);
};
// 招待の相手を選ぶための名簿(承認済みのフレンドだけ)。最近開いた人を上に並べる
const sbFetchFriendRoster = async (selfIdRaw) => {
  const selfId = friendsSafeId(selfIdRaw);
  if (!selfId) return [];
  const groups = friendsGroup(selfId, await sbFetchFriendLinks(selfId));
  const looks = await sbFetchFriendProfiles(groups.friends.map((view) => view.otherId));
  return groups.friends.map((view) => ({
    otherId: view.otherId,
    userName: (looks[view.otherId] || {}).userName || '名無しのブリーダー',
    lastSeenAt: (looks[view.otherId] || {}).lastSeenAt || 0,
    // アイコン(2026-11-08 ビート部の「いまモンヒロビートにいる人」で顔を出す。足すだけ)
    icon: (looks[view.otherId] || {}).icon ?? null,
    // プロフィールのフレーム(2026-11-08 社長「プレイヤー側は顔アイコンとフレームもリンクさせて」。足すだけ)
    profileFrame: (looks[view.otherId] || {}).profileFrame || null,
  })).sort((a, b) => b.lastSeenAt - a.lastSeenAt);
};

// ---- フレンドに見せる情報(friend_profiles) ----
// 端末が自分で計算して、1人1行を上書きする。フレンドの画面で、フレンドにだけ見せる。
// 表がまだ無い環境(SQL未適用)でもフレンド本体は動く(softMissing を握りつぶすだけ)。
const FRIEND_PLACE_TEXT = Object.freeze({
  home: 'ホームにいます', battle: 'バトル中', rhythm: 'モンヒロビートで遊び中', multi: 'みんなで遊び中',
  masu: 'マスモンのお世話中', market: 'マーケットを見ています', other: 'ログイン中',
  // MFバトルカード(2026-10-27 社長「対戦中だけ分ける」・台帳 #235)。表の place には入れられない値なので、
  //   表へは 'other' を送り、細かい場所は records.pl に載せる(FRIEND_SUB_PLACES・friendsPlaceFromRow)。古い版の人には「ログイン中」と出る
  card: 'MFバトルカードで遊び中', cardBattle: 'MFバトルカードで対戦中',
  // マルチの部屋で相手を待っている(2026-10-29 社長「相手がいま何をしているかが見えると誘いやすい」。カード部・ビート部の共通・friendsSetRoomWaiting)
  room: '部屋で待ち中',
  // 2026-11-08 社長「モンビーとかバトルカードとかオート周回中も分かるようにしたい」(FRIEND-PRESENCE-PLAN.md・オトズレ3)
  rhythmPlay: '🎵 モンヒロビートで演奏中', life: '🏡 助手ライフ',
  // モンヒロビートの合言葉(プライベート)の部屋にいる(2026-11-08 社長・ビート部テンポが friendsSetRoomPrivate を呼ぶ)
  roomPrivate: '🔑 プライベート中',
  // クリスマスの事件簿・イベントページ(台帳 r1126-072 追記2)。裏クイックが回っていれば「⚡ オート周回中」の下の行に出る
  xmasNovel: '事件簿を読んでいる', xmasEvent: 'イベントページを見ている',
  // モンヒロサクセス(ホームの上に開く画面・2026-12-25 r1223-594)。前は「ホームにいます」と出ていた
  success: 'モンヒロサクセスで遊び中',
});
// オート周回中・長く操作なし(10分)のときの文。place は今いる画面のまま、records.au(周回中)・records.im(操作なしの分)で足す(バトル部ジンとすり合わせ)
const FRIEND_AUTO_TEXT = '⚡ オート周回中';
const FRIEND_EXPEDITION_TEXT = '🥾 遠征中'; // 遠征が入の時の、開いたまま操作なし(裏では周回しないので「オート周回中」と言わない)
const FRIEND_IDLE_AUTO_MIN = 10;
// 長く操作がないときに「◯◯を開いたまま」と書く場所。演奏中・対戦中は変えない
const FRIEND_IDLE_OPEN_TEXT = Object.freeze({ xmasNovel: '事件簿', xmasEvent: 'イベントページ', success: 'モンヒロサクセス', home: 'ホーム', rhythm: 'モンヒロビート', multi: 'モンヒロビート', room: '部屋', roomPrivate: '合言葉の部屋', card: 'MFバトルカード', masu: 'マスモンの画面', market: 'マーケット', life: '助手ライフ', battle: 'バトル', other: 'ゲーム' });
// 最後に画面へ触れた時刻(端末の中だけ。送るのは「何分たったか」の数だけ)
let _friendsLastInputAt = Date.now();
if (typeof window !== 'undefined' && window.addEventListener) {
  for (const ev of ['pointerdown', 'keydown', 'touchstart', 'wheel']) window.addEventListener(ev, () => { _friendsLastInputAt = Date.now(); }, { passive: true, capture: true });
}
const friendsIdleMinutes = (now = Date.now()) => Math.max(0, Math.floor((now - _friendsLastInputAt) / 60000));
// 「いまの状態をフレンドに見せる」(2026-11-08 社長・既定は入)。切なら place は 'other'(ログイン中)だけを送る
const FRIEND_PRESENCE_SHOW_KEY = 'mh_friend_presence_show_v1';
// 切り替えたら、保存が済んだ所で知らせる。60-app が、次の知らせ(2分ごと)を待たずに1回送る(見せないに変えた人の中身を、すぐ消すため)
const friendsSetPresenceShow = async (on) => {
  try { await storeSet(FRIEND_PRESENCE_SHOW_KEY, !!on, false); } catch (error) { /* 保存できない端末でも、下の知らせは出す */ }
  try { if (typeof window !== 'undefined') window.dispatchEvent(new Event('mh-friend-show')); } catch (error) { /* 2分ごとの知らせで届く */ }
};
// 表(friend_profiles.place)の決まり(check)に無い場所。表へは 'other' で送り、records.pl に本当の場所を載せる
const FRIEND_SUB_PLACES = Object.freeze(['card', 'cardBattle', 'room', 'rhythmPlay', 'life', 'roomPrivate', 'xmasNovel', 'xmasEvent', 'success']);
// クリスマスのイベントページ(画面は RAID_JACK)・その上に重ねて開く事件簿にいるか('event' | 'novel' | '')。App が画面の出入りで知らせる(r1126-072 追記2)
let _friendsXmasSpot = '';
const friendsSetXmasSpot = (spot) => {
  const next = spot === 'novel' || spot === 'event' ? spot : '';
  if (next === _friendsXmasSpot) return;
  _friendsXmasSpot = next;
  try { if (typeof window !== 'undefined') window.dispatchEvent(new Event('mh-friend-spot')); } catch (error) { /* 2分ごとの知らせで届く */ }
};
// モンヒロサクセスを開いているか(60-app)・育成しているモンスターの種類とターン(MonheroSuccessScreen)。2026-12-25 r1223-594
//   開いた・閉じた・育成に入った時だけ知らせ直す。月が進んだだけでは送らない(2分ごとの知らせに載る)。付けた名前は自由に書ける字なので持たない
let _friendsSuccessOpen = false;
let _friendsSuccessRun = null;
const friendsSuccessChanged = () => { try { if (typeof window !== 'undefined') window.dispatchEvent(new Event('mh-friend-spot')); } catch (error) { /* 2分ごとの知らせで届く */ } };
const friendsSetSuccessOpen = (on) => { if (!!on === _friendsSuccessOpen) return; _friendsSuccessOpen = !!on; friendsSuccessChanged(); };
const friendsSetSuccessRun = (species, turn) => {
  const next = typeof species === 'string' && species ? { m: species, t: Math.max(1, Math.floor(Number(turn)) || 1) } : null;
  const same = (next && next.m) === (_friendsSuccessRun && _friendsSuccessRun.m);
  _friendsSuccessRun = next;
  if (!same) friendsSuccessChanged();
};
// マルチの部屋で相手を待っているあいだ真(モンヒロビート・MFバトルカードの部屋が立てる)。次にフレンドへ知らせるとき、場所を「部屋で待ち中」にする
let _friendsRoomWaiting = false;
const friendsSetRoomWaiting = (on) => { _friendsRoomWaiting = !!on; };
// 合言葉(プライベート)の部屋にいるあいだ真(ビート部が部屋の出入りで呼ぶ)。演奏中(RHYTHM_PLAY)は「演奏中」を先にする(テンポと決めた)
let _friendsRoomPrivate = false;
const friendsSetRoomPrivate = (on) => { _friendsRoomPrivate = !!on; };
// 助手ライフの中のどこにいるか(2026-11-08 社長「ただ助手ライフと書かれてるだけだと味気ない」・案A)。家の画面と訪ねた家が知らせる
//   lv … h=家(la があればその助手の部屋)/w=みんなの居場所/f=友情/i=道具/p=フレンドの家を選ぶ/v=フレンドの家を訪ねている
//   records.lv・records.la で送る(表・SQL は増やさない)。「いまの状態をフレンドに見せる」が切なら送らない
const FRIEND_LIFE_SPOTS = Object.freeze(['h', 'w', 'f', 'i', 'p', 'v']);
const FRIEND_LIFE_SPOT_TEXT = Object.freeze({
  h: ['🏡 助手の家', '🏡 助手ライフで家の様子を見ている'],
  w: ['🗺 助手の町', '🗺 助手ライフで町を見ている'],
  f: ['🤝 助手のきずな', '🤝 助手ライフで助手どうしのきずなを見ている'],
  i: ['🎁 助手への贈り物', '🎁 助手ライフで贈る道具を選んでいる'],
  p: ['🏘 遊びに行く家選び', '🏘 遊びに行くフレンドの家を選んでいる'],
  v: ['🏘 フレンドの家へ', '🏘 フレンドの家に遊びに行っている'],
});
let _friendsLifeSpot = { lv: '', la: '' };
let _friendsLifeVisit = 0;
const friendsLifeSpotChanged = () => { try { if (typeof window !== 'undefined') window.dispatchEvent(new Event('mh-friend-spot')); } catch (error) { /* 知らせられなくても、2分ごとの知らせで届く */ } };
const friendsSetLifeSpot = (lv, la = '') => {
  const next = { lv: FRIEND_LIFE_SPOTS.includes(lv) ? lv : '', la: typeof la === 'string' ? la.slice(0, 16) : '' };
  if (next.lv === _friendsLifeSpot.lv && next.la === _friendsLifeSpot.la) return;
  _friendsLifeSpot = next; friendsLifeSpotChanged();
};
const friendsSetLifeVisit = (on) => { _friendsLifeVisit = Math.max(0, _friendsLifeVisit + (on ? 1 : -1)); friendsLifeSpotChanged(); };
// いま送る印(訪ねた家を開いているあいだは v を先にする)
const friendsLifeSpotNow = () => (_friendsLifeVisit > 0 ? { lv: 'v', la: '' } : (_friendsLifeSpot.lv ? { lv: _friendsLifeSpot.lv, la: _friendsLifeSpot.lv === 'h' ? _friendsLifeSpot.la : '' } : null));
// 受け取った印から [一覧の短い形, プロフィールの文の形]。知らない印・知らない助手は出さない(古い版と同じ「🏡 助手ライフ」へ戻る)
const friendsLifeSpotText = (records) => {
  if (!records || !FRIEND_LIFE_SPOTS.includes(records.lv)) return null;
  if (records.lv === 'h' && records.la) {
    const a = typeof assistantById === 'function' ? assistantById(records.la) : null;
    if (a && a.name) return [`🏡 ${a.name}の部屋`, `🏡 ${a.name}の部屋をのぞいている`];
  }
  return FRIEND_LIFE_SPOT_TEXT[records.lv];
};
// 受け取った行の場所。place が 'other' で records.pl があれば、そちら
const friendsPlaceFromRow = (place, records) => {
  if (place === 'other' && records && FRIEND_SUB_PLACES.includes(records.pl)) return records.pl;
  return Object.prototype.hasOwnProperty.call(FRIEND_PLACE_TEXT, place) ? place : null;
};
const FRIEND_HEARTBEAT_MS = 2 * 60 * 1000;   // 開いているあいだ、この間隔で「いま遊んでいる」と知らせる
const FRIEND_PUBLISH_MIN_MS = 15 * 1000;     // 場所や中身が変わっても、これより短い間隔では送らない
// モンヒロビートの曲が鳴っているあいだ(30-rhythm-play の window.__mhSongPlaying)は送らない(2026-11-21 r1119-057・演奏中の止まり)。
// 演奏画面に入ったら曲が鳴る前(幕のあいだ)に送り、鳴っているあいだに来た分は曲の終わりから少し待って送る
const FRIEND_PUBLISH_BEFORE_SONG_MS = 300;
const FRIEND_PUBLISH_AFTER_SONG_MS = 1500;
const FRIEND_PUBLISH_SHOW_MS = 600;          // 「見せる」を切り替えた時だけは、上の15秒を待たない(続けて押した分は1回にまとめる)
const friendsSongPlaying = () => { try { return typeof window !== 'undefined' && !!window.__mhSongPlaying; } catch (e) { return false; } };
// 画面(gameState)から、見せる場所の大分類へ。曲名などの中身は friendsBuildNow(records.nw)が持つ
const friendsPlaceOfScreen = (gameState) => {
  const name = typeof gameState === 'string' ? gameState : '';
  if (_friendsRoomPrivate && name !== 'RHYTHM_PLAY') return 'roomPrivate';
  if (_friendsRoomWaiting) return 'room';
  // プロフィールから「🏘 家へ遊びに行く」で訪ねているあいだも、助手ライフにいることにする
  if (_friendsLifeVisit > 0 && name !== 'RHYTHM_PLAY' && name !== 'CARD_BATTLE') return 'life';
  // モンヒロサクセスは HOME と助手ライフの上に開く
  if (name === 'HOME' && _friendsSuccessOpen) return 'success';
  // 助手ライフは HOME の上に開く器(56-assistant-life の data-assistant-life-screen)
  if (name === 'HOME' && typeof document !== 'undefined' && document.querySelector && document.querySelector('[data-assistant-life-screen]')) return 'life';
  if (name === 'HOME') return 'home';
  if (name === 'RAID_JACK' && _friendsXmasSpot === 'novel') return 'xmasNovel';
  if (name === 'RAID_JACK' && _friendsXmasSpot === 'event') return 'xmasEvent';
  if (name === 'CARD_BATTLE') return 'cardBattle';
  if (name.startsWith('CARD_')) return 'card';
  if (name === 'RHYTHM_MULTI') return 'multi';
  if (name === 'RHYTHM_PLAY') return 'rhythmPlay';
  if (name.startsWith('RHYTHM')) return 'rhythm';
  if (name === 'BREEDER_MARKET') return 'market';
  if (name === 'BATTLE_SCORE_RANKING') return 'other'; // 順位を見ているだけ
  if (/^(MASU_|MB_MANAGEMENT|PASTURE_|MONSTER_|OWNED_MONSTERS)/.test(name)) return 'masu';
  if (/^(BATTLE|PICK_|QUICK_|SKIP_|WAVE_|UPGRADE_|REWARD_|CHAMPION|DEFEAT|RETIRE|TRAINING|TEACHING|AUTO_)/.test(name)) return 'battle';
  return 'other';
};
// ---- していることの中身(records.nw・2026-12-25 r1223-594) ----
//   ['s', 曲, 難易度] / ['g', 育成中の種類, ターン] / ['b', モード, WAVE, 勇者モン] / ['x', 遠征の顔ぶれ(4体まで)]
//   番号だけを短い並びで載せる(100字くらい)。表・SQL は増やさない。古い版は知らない項目を読み飛ばす。「見せる」が切なら送らない
const FRIEND_NOW_ID_RE = /^[A-Za-z0-9_-]{1,60}$/;
const FRIEND_NOW_SONG_FROM = Object.freeze(['demo', 'multi', 'raid', 'dungeon']); // 練習・調整・試作・鑑賞の曲は載せない
const FRIEND_NOW_TEAM_MAX = 4;
const friendsNowMon = (id) => (typeof id === 'string' && Object.prototype.hasOwnProperty.call(ALL_PLAYER_MONSTERS, id) ? id : '');
// 公開中の曲だけ(公開前の曲の名前を、送る側でも受け取る側でも出さない)
const friendsNowSong = (id) => { try { return typeof id === 'string' && typeof RHYTHM_SONGS !== 'undefined' ? rhythmDemoSongs(RHYTHM_SONGS).find((song) => song && song.songId === id) || null : null; } catch (error) { return null; } };
const friendsNowDifficulty = (id) => [...(typeof RHYTHM_PLAY_DIFFICULTIES !== 'undefined' ? RHYTHM_PLAY_DIFFICULTIES : []), ...RHYTHM_DIFFICULTIES].find((d) => d && d.id === id) || null;
const friendsNowMode = (id) => { const mode = typeof id === 'string' && id && typeof battleModeInfo === 'function' ? battleModeInfo(id) : null; return mode && mode.id === id ? mode : null; };
// 送る側。place=friendsPlaceOfScreen の値 / play={song,difficulty,from} / battle={mode,wave,hero} / team=遠征の顔ぶれ(遠征が切なら空) / auto=周回中
const friendsBuildNow = ({ place, play = null, battle = null, team = [], auto = false, idle = 0 }) => {
  if (place === 'rhythmPlay') {
    const song = play && FRIEND_NOW_SONG_FROM.includes(play.from) ? friendsNowSong(play.song && play.song.songId) : null;
    const diff = song && play.difficulty ? friendsNowDifficulty(play.difficulty.id) : null;
    return song && diff ? ['s', song.songId, diff.id] : null;
  }
  if (place === 'cardBattle') return null;
  const fight = () => (battle && friendsNowMode(battle.mode) ? ['b', battle.mode, Math.min(9999, friendsInt(battle.wave)), friendsNowMon(battle.hero)] : null);
  if (auto) return fight();
  if (idle >= FRIEND_IDLE_AUTO_MIN) {
    const mons = (Array.isArray(team) ? team : []).map(friendsNowMon).filter(Boolean).slice(0, FRIEND_NOW_TEAM_MAX);
    return mons.length ? ['x', ...mons] : null;
  }
  if (place === 'success') return _friendsSuccessRun && friendsNowMon(_friendsSuccessRun.m) ? ['g', _friendsSuccessRun.m, Math.min(9999, _friendsSuccessRun.t)] : null;
  return place === 'battle' ? fight() : null;
};
// 受け取る側。知らない曲・モード・モンスターは捨てて null(今までの文へ戻る)
const friendsNormalizeNow = (raw) => {
  if (!Array.isArray(raw) || raw.length > 6) return null;
  const [k, a, b, c] = raw;
  if (k === 's') return FRIEND_NOW_ID_RE.test(a) && friendsNowSong(a) && friendsNowDifficulty(b) ? { k, song: a, diff: b } : null;
  if (k === 'g') return friendsNowMon(a) ? { k, mon: a, turn: Math.max(1, Math.min(9999, friendsInt(b))) } : null;
  if (k === 'b') return friendsNowMode(a) ? { k, mode: a, wave: Math.min(9999, friendsInt(b)), mon: friendsNowMon(c) } : null;
  if (k === 'x') { const mons = raw.slice(1).map(friendsNowMon).filter(Boolean).slice(0, FRIEND_NOW_TEAM_MAX); return mons.length ? { k, mons } : null; }
  return null;
};
const friendsMonName = (id) => (friendsNowMon(id) ? ALL_PLAYER_MONSTERS[id].name || '' : '');
// 中身の言葉。what=していること / main=曲名・モンスター・モード / extra=年月・WAVE(出せない時は空)
const friendsNowWords = (nw) => {
  if (!nw) return null;
  if (nw.k === 's') { const song = friendsNowSong(nw.song); return { what: '演奏中', main: typeof rhythmSongFullName === 'function' ? rhythmSongFullName(song) : song.displayName || '', extra: '' }; }
  if (nw.k === 'g') { const cal = typeof msxCalendar === 'function' ? msxCalendar(nw.turn) : null; return { what: '育成中', main: friendsMonName(nw.mon), extra: cal ? `${cal.year}年目 ${cal.month}月` : '' }; }
  if (nw.k === 'b') return { what: 'バトル中', main: friendsNowMode(nw.mode).label || '', extra: nw.wave > 0 ? `WAVE ${nw.wave}` : '' };
  return { what: '遠征中', main: `${friendsMonName(nw.mons[0])}${nw.mons.length > 1 ? 'たち' : ''}`, extra: '' };
};
// ---- 最近のできごと(2026-12-25 r1223-594・604) ----
//   1件 = [時刻(秒), 種類, a, b, c]。['s'] 曲・難易度・達成(1=初クリア 2=フルコンボ 3=AE 4=AM) / ['g'] モンスター・評価 / ['b'] モード・難易度・勇者モン / ['k'] モンスター・絆Lvの節目
//   達成した所から friendsNote… を呼ぶ(待たせない)。送るのは friendsSyncEvents が、いつもの知らせの後に1回だけ。フレンドだけが読める置き場へ入れ、records には載せない
//   見せる・見せないは friendsEventsShown だけが決める(決め方を替える時は、ここだけ直す)
const FRIEND_EVENTS_KEY = 'mh_friend_events_v1';
const FRIEND_EVENT_MAX = 5, FRIEND_EVENT_SONG_MAX = 3, FRIEND_EVENT_KEEP_SEC = 7 * 24 * 60 * 60, FRIEND_EVENT_AHEAD_SEC = 60 * 60;
const FRIEND_EVENT_RANKS = Object.freeze(['G', 'F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'M']);
const FRIEND_EVENT_EASY_DIFFS = Object.freeze(['EASY', 'NORMAL']); // 初クリアを出さない難易度(フルコンボ以上は出す)
const friendsEventsOn = () => typeof FRIEND_EVENTS_RELEASE !== 'undefined' && FRIEND_EVENTS_RELEASE === true;
const friendsEventsShown = async () => { try { return (await storeGet(FRIEND_PRESENCE_SHOW_KEY, true)) !== false; } catch (error) { return false; } };
// 助手の知らせのうち、見せるが入の人にだけ出す物で、まだ読んでいない1件(無ければ null)
const friendsUnreadNotice = async (notices, seenIds) => { const one = (Array.isArray(notices) ? notices : []).find((n) => n && n.onlyWhen === 'friendShow' && !seenIds.includes(n.id)); return one && (await friendsEventsShown()) ? one : null; };
// 絆Lvの節目: 10・30・50・100、その後は100ごと
const friendsBondMile = (lv) => (lv >= 100 ? Math.floor(lv / 100) * 100 : [50, 30, 10].find((n) => lv >= n) || 0);
// バトルの難易度の名前。まだ公開していない難易度は空。under=冥界の難易度
const friendsBattleDifficulty = (id) => {
  if (typeof id !== 'string') return null;
  if (typeof DIFFICULTY_SETTINGS !== 'undefined' && Object.prototype.hasOwnProperty.call(DIFFICULTY_SETTINGS, id)) return { label: DIFFICULTY_SETTINGS[id].label || id, under: false };
  const set = typeof extremeRuleSetting === 'function' ? extremeRuleSetting(id) : null;
  return set && set.available ? { label: set.label || id, under: typeof isUnderworldDifficultyId === 'function' && isUnderworldDifficultyId(id) } : null;
};
// 1件を整える。知らない曲・モンスター・難易度・古い物・先の時刻は null(送る側も受け取る側もここを通る)
const friendsNormalizeEvent = (raw, nowSec) => {
  if (!Array.isArray(raw) || raw.length > 6) return null;
  const [t, k, a, b, c] = raw;
  if (!Number.isFinite(t) || t > nowSec + FRIEND_EVENT_AHEAD_SEC || t <= nowSec - FRIEND_EVENT_KEEP_SEC) return null;
  const at = Math.min(Math.floor(t), nowSec);
  if (k === 's') return friendsNowSong(a) && friendsNowDifficulty(b) && [1, 2, 3, 4].includes(c) ? [at, k, a, b, c] : null;
  if (k === 'g') return friendsNowMon(a) && FRIEND_EVENT_RANKS.includes(b) ? [at, k, a, b] : null;
  if (k === 'b') return friendsNowMode(a) && friendsBattleDifficulty(b) ? [at, k, a, b, friendsNowMon(c)] : null;
  if (k === 'k') return friendsNowMon(a) && Number.isInteger(b) && b > 0 && b <= 9999 && friendsBondMile(b) === b ? [at, k, a, b] : null;
  return null;
};
// 新しい順に5件まで。曲は3件まで(曲だけで埋まらないように)。roomy=端末に覚えておく分(曲3件+ほか5件)
const friendsPickEvents = (list, nowMs = Date.now(), roomy = false) => {
  let songs = 0, rest = 0;
  const picked = (Array.isArray(list) ? list : []).slice(0, 40).map((e) => friendsNormalizeEvent(e, Math.floor(nowMs / 1000))).filter(Boolean).sort((x, y) => y[0] - x[0])
    .filter((e) => (e[1] === 's' ? (songs += 1) <= FRIEND_EVENT_SONG_MAX : (rest += 1) <= FRIEND_EVENT_MAX));
  return roomy ? picked : picked.slice(0, FRIEND_EVENT_MAX);
};
// 端末の控え { v:1, id, bond, up, list }。bond=見たことのある一番高い絆Lv(-1=まだ見ていない。最初の1回は覚えるだけ) / up=サーバーに何か置いてあるかもしれない(1)
//   番号がちがう・壊れている時は作り直す(ほかの人の記録の続きにしない)
const friendsNormalizeEventStore = (raw, id) => {
  const ok = raw && typeof raw === 'object' && !Array.isArray(raw) && raw.v === 1 && raw.id === id;
  return { v: 1, id, bond: ok && Number.isInteger(raw.bond) && raw.bond >= 0 ? raw.bond : -1, up: ok && raw.up === 1 ? 1 : 0, list: ok ? friendsPickEvents(raw.list, Date.now(), true) : [] };
};
let _friendEventsSent = '';               // この起動で最後に送れた中身
// 端末の読み書きと、送るのを、それぞれ1つずつ順番にする(続けて達成しても前の分を消さない。送るのが長引いても、端末へ書くのは待たせない)
const friendsEventsLine = () => { let work = Promise.resolve(); return (job) => { work = work.then(job).catch((error) => { console.error('[friends] events failed:', error && error.message ? error.message : error); }); return work; }; };
const friendsEventsStore = friendsEventsLine(), friendsEventsSend = friendsEventsLine();
// 達成を1件覚える。呼ぶ側は待たない(結果の画面が出るのを遅らせないよう、画面の仕事が済んでから書く)
const friendsNoteEvent = (kind, ...ref) => {
  if (!friendsEventsOn()) return;
  const at = Math.floor(Date.now() / 1000);
  void friendsEventsStore(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
    const id = friendsSafeId(await ensureBreederId());
    if (!id || !(await friendsEventsShown()) || !friendsNormalizeEvent([at, kind, ...ref], at)) return;
    const cur = friendsNormalizeEventStore(await storeGet(FRIEND_EVENTS_KEY, null), id);
    await storeSet(FRIEND_EVENTS_KEY, { ...cur, list: friendsPickEvents([[at, kind, ...ref], ...cur.list], Date.now(), true) }, false);
  });
};
// 曲の達成。befores=この演奏より前の記録(いくつか渡してよい。前の数え方の記録も「もう取った」に数える) / after=この演奏の後。一番上の1つだけ
const friendsSongMark = (r) => (!r ? 0 : r.allMarvelous ? 4 : r.allExcellent ? 3 : r.fullCombo ? 2 : r.clear ? 1 : 0);
const friendsNoteSong = (from, songId, difficultyId, befores, after) => {
  if (!friendsEventsOn() || !['demo', 'multi', 'raid'].includes(from)) return;
  if (typeof rhythmBestChartResetId === 'function' && rhythmBestChartResetId(songId, difficultyId)) return; // 譜面を作り直した曲は、記録が数え直しなので出さない
  const mark = friendsSongMark(after);
  if (mark <= Math.max(0, ...befores.map(friendsSongMark)) || (mark === 1 && FRIEND_EVENT_EASY_DIFFS.includes(difficultyId))) return;
  friendsNoteEvent('s', songId, difficultyId, mark);
};
// 端末の控えを整えて、送る中身を返す(送る物も消す物も無い時は null)
const friendsSettleEvents = async (id, best) => {
  const show = await friendsEventsShown(), raw = await storeGet(FRIEND_EVENTS_KEY, null), cur = friendsNormalizeEventStore(raw, id);
  let next = show ? cur : { ...cur, list: [] };
  const lv = best && Number.isInteger(best.bestBond) ? best.bestBond : 0;
  if (lv > cur.bond && lv > 0) {
    const mile = friendsBondMile(lv);
    if (show && cur.bond >= 0 && mile > friendsBondMile(cur.bond)) next = { ...next, list: friendsPickEvents([[Math.floor(Date.now() / 1000), 'k', best.bestBondMon, mile], ...next.list], Date.now(), true) };
    next = { ...next, bond: lv };
  }
  const out = show ? friendsPickEvents(next.list) : [];
  if (out.length) next = { ...next, up: 1 };
  // 書くのは変わった時だけ(控えがまだ無い人の、空の控えは書かない)
  if (JSON.stringify(next) !== JSON.stringify(raw == null ? friendsNormalizeEventStore(null, id) : raw)) await storeSet(FRIEND_EVENTS_KEY, next, false);
  // 切の時は、起動ごとに1回は必ず消しに行く
  return out.length || next.up || (!show && _friendEventsSent !== `${id}:[]`) ? out : null;
};
const friendsPutEvents = async (id, out) => {
  const mark = `${id}:${JSON.stringify(out)}`;
  if (mark === _friendEventsSent) return;
  _friendEventsSent = ''; // 送り終えた時だけ覚える
  const { used } = await friendsWithKey(id, (key) => friendsRpc('friend_details_put', { p_id: id, p_key: key, p_part: 'ev', p_body: out.length ? { l: out } : null }));
  if (!used) return;
  _friendEventsSent = mark;
  // 消し終えた印。送っているあいだに達成した分を消さないよう、読み直して書く
  if (!out.length) await friendsEventsStore(async () => { const cur = friendsNormalizeEventStore(await storeGet(FRIEND_EVENTS_KEY, null), id); if (cur.up && !cur.list.length) await storeSet(FRIEND_EVENTS_KEY, { ...cur, up: 0 }, false); });
};
// いつもの知らせの後に呼ぶ。絆Lvの節目を見て、中身が変わった時と起動して最初の1回だけ送る。「見せる」が切なら、端末の分もサーバーの分も消す(消せなければ次の知らせでまた試す)
const friendsSyncEvents = async (idRaw, best) => {
  const id = friendsSafeId(idRaw);
  if (!friendsEventsOn() || !id || friendsSongPlaying()) return;
  let out = null;
  await friendsEventsStore(async () => { out = await friendsSettleEvents(id, best); });
  if (out) await friendsEventsSend(() => friendsPutEvents(id, out));
};
// 受け取った中身を、画面に出す形へ。{ at(ミリ秒), title, brief(一覧の短い言い方。区切ってよい所で分けた並び), sub, song, mon }。underOpen=見る人が冥界を開いているか(まだなら難易度の名前を伏せる)
const friendsReadEvents = (body, nowMs = Date.now()) => friendsPickEvents(body && typeof body === 'object' ? body.l : null, nowMs);
const friendsEventView = (event, underOpen = false) => {
  const [t, k, a, b, c] = event, base = { at: t * 1000, song: null, mon: '' };
  if (k === 's') { const song = friendsNowSong(a); return { ...base, song, title: [`${b}を初クリア`, `${b}をフルコンボ`, `${b}でALL EXCELLENT`, `${b}でALL MARVELOUS`][c - 1], brief: [b, ['初クリア', 'フルコンボ', 'ALL EXCELLENT', 'ALL MARVELOUS'][c - 1]], sub: typeof rhythmSongFullName === 'function' ? rhythmSongFullName(song) : song.displayName || '' }; }
  if (k === 'g') return { ...base, mon: a, title: `育成完了・評価${b}`, brief: ['育成完了', `評価${b}`], sub: friendsMonName(a) };
  if (k === 'b') { const diff = friendsBattleDifficulty(b), name = diff.under && !underOpen ? '冥界' : diff.label; return { ...base, mon: c, title: `${name}を初クリア`, brief: [name, '初クリア'], sub: friendsNowMode(a).label || '' }; }
  return { ...base, mon: a, title: `絆Lv.${b}に到達`, brief: [`絆Lv.${b}`, '到達'], sub: friendsMonName(a) };
};
const friendsEventAgo = (at, nowMs) => {
  const minutes = Math.max(0, Math.floor((nowMs - at) / 60000));
  if (minutes < 60) return `${Math.max(1, minutes)}分前`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)}時間前`;
  const day = (ms) => { const d = new Date(ms); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
  const days = Math.round((day(nowMs) - day(at)) / 86400000);
  return days <= 1 ? '昨日' : `${days}日前`;
};
// 場所の絵(どれもほかの画面で使っている絵)。無い場所(ホーム・部屋で待ち中など)は今までの石の札のまま
const FRIEND_SCENES = Object.freeze({
  beat: ['images/home-refresh/scenes/beat.webp', '100% 60%'], success: ['images/home-refresh/scenes/success.webp', '60% 62%'],
  battle: ['images/home-refresh/home/arena.webp', '60% 70%'], trip: ['images/story-bg/bq_op_01_field.jpg', '50% 66%'],
  card: ['images/home-refresh/scenes/card.webp', '50% 40%'], masu: ['images/home-refresh/scenes/management.webp', '70% 55%'],
  market: ['images/home-refresh/scenes/market.webp', '20% 45%'], town: ['images/story-bg/monhero_plaza.jpg', '50% 60%'],
});
const FRIEND_ROOM_ART = Object.freeze(['atsu', 'dra', 'erubin', 'kiki', 'kyuko', 'momosuke', 'mua', 'sorashido']);
// 中身が無い時(古い版の人・曲えらび中など)の言葉と場所の絵
const FRIEND_PLACE_VIEW = Object.freeze({
  rhythmPlay: ['beat', '演奏中', 'モンヒロビート'], rhythm: ['beat', '遊び中', 'モンヒロビート'], multi: ['beat', 'みんなで遊び中', 'モンヒロビート'],
  battle: ['battle', '遊び中', 'バトル'], card: ['card', '遊び中', 'MFバトルカード'], cardBattle: ['card', '対戦中', 'MFバトルカード'],
  success: ['success', '遊び中', 'モンヒロサクセス'], masu: ['masu', 'お世話中', 'マスモン'], market: ['market', '買い物中', 'マーケット'],
});
// 一覧とプロフィールの絵つきの形。ログイン中で場所の絵がある時だけ返す(null なら今までの形)
//   { what, main, long(プロフィールの文の形), extra, bg, pos, song, diff, mons, assistant }
const friendsNowView = (place, records, seen) => {
  if (!seen || !seen.online) return null;
  const nw = records && records.nw ? records.nw : null, words = friendsNowWords(nw);
  const cut = (text) => text.replace(/^[^\s]+\s/, ''); // 頭の絵文字を外す
  const make = (scene, w, art = {}) => ({ what: w.what, main: w.main || '', long: w.long || w.main || '', extra: w.extra || '', bg: scene[0], pos: scene[1], song: null, diff: null, mons: [], assistant: '', ...art });
  if (seen.auto) {
    // 操作なしの分は、前と同じ条件・同じ数え方で必ず出す(r1223-627 社長「「操作なし」は残す」)。どこを開いたままかは省いて短くする
    const extra = seen.idle ? `${seen.idle}分 操作なし` : '';
    if (nw && nw.k === 'x') return make(FRIEND_SCENES.trip, { ...words, extra }, { mons: nw.mons });
    if (seen.trip) return make(FRIEND_SCENES.trip, { what: '遠征中', extra });
    return make(FRIEND_SCENES.battle, { what: 'オート周回中', extra, main: nw && nw.k === 'b' ? words.main : (FRIEND_PLACE_VIEW[place] || [])[2] || '' }, { mons: nw && nw.k === 'b' && nw.mon ? [nw.mon] : [] });
  }
  if (nw && nw.k === 's' && place === 'rhythmPlay') return make(FRIEND_SCENES.beat, words, { song: friendsNowSong(nw.song), diff: friendsNowDifficulty(nw.diff) });
  if (nw && nw.k === 'g' && place === 'success') return make(FRIEND_SCENES.success, words, { mons: [nw.mon] });
  if (nw && nw.k === 'b' && place === 'battle') return make(FRIEND_SCENES.battle, words, { mons: nw.mon ? [nw.mon] : [] });
  if (place === 'life') {
    const spot = friendsLifeSpotText(records), room = records && records.lv === 'h' && FRIEND_ROOM_ART.includes(records.la) ? records.la : '';
    return make(room ? [`images/life-room/${room}-yoko-day.webp`, '60% 40%'] : FRIEND_SCENES.town, { what: '助手ライフ', main: spot ? cut(spot[0]) : '', long: spot ? cut(spot[1]).replace(/^助手ライフで/, '') : '' }, { assistant: room });
  }
  const plain = FRIEND_PLACE_VIEW[place];
  return plain ? make(FRIEND_SCENES[plain[0]], { what: plain[1], main: plain[2] }) : null;
};
// ---- その人の遊びへ飛ぶ札(2026-12-25 r1223-679・687 社長「この形で作る」) ----
// 一覧の「なにをしているか」に出す札。飛べない時は null(押すとその人のページへ)。
//   観戦・参加は、受付の知らせに本人の番号がある時だけ(満員・終わった・見せない設定・合言葉の部屋には出さない)
//   live … { rooms:[{code,n,hb}](待っている部屋) plays:[{code,hb}](演奏中の部屋) cards:{ [番号]:{live,side} } houses:[番号](行ける家) roomMax inBeat inCard(自分が部屋にいる) }
const friendsJumpOf = (id, place, records, seen, live = {}) => {
  if (!id || !seen || !seen.online || seen.auto) return null;
  const nw = records && records.nw ? records.nw : null, mine = (list) => (Array.isArray(list) ? list : []).find((r) => r && r.hb === id) || null;
  if (['rhythm', 'multi', 'room', 'rhythmPlay'].includes(place) && !live.inBeat) {
    const play = mine(live.plays), room = place === 'rhythmPlay' ? null : mine(live.rooms);
    if (play && place !== 'room') return { kind: 'beatWatch', label: '観戦', hot: true, code: play.code };
    if (room && room.n < (live.roomMax || 5)) return { kind: 'beatJoin', label: '参加', hot: true, code: room.code, n: room.n, max: live.roomMax || 5 };
  }
  if (place === 'cardBattle') { const hit = live.inCard ? null : (live.cards || {})[id]; return hit ? { kind: 'cardWatch', label: '観戦', hot: true, live: hit.live, side: hit.side } : null; }
  if (place === 'rhythmPlay' && nw && nw.k === 's' && friendsNowSong(nw.song)) return { kind: 'song', label: '遊ぶ', song: nw.song, diff: nw.diff };
  if (place === 'success') return { kind: 'success', label: '遊ぶ' };
  if (place === 'battle') return { kind: 'battle', label: '遊ぶ' };
  if (place === 'life' && (live.houses || []).includes(id)) return { kind: 'visit', label: '訪ねる' };
  return null;
};
// 部屋で待っている人の行(場所の値だけでは、どの遊びの部屋か分からないので、受付の知らせで見つけた時だけこの形)
const friendsRoomView = (jump) => ({ what: '部屋で待ち中', main: 'モンヒロビート', long: 'モンヒロビート', extra: `${jump.n}/${jump.max}人`, bg: FRIEND_SCENES.beat[0], pos: FRIEND_SCENES.beat[1], song: null, diff: null, mons: [], assistant: '' });
// 飛んだ先で入れたか。返り値 'ok'(入れた)・''(まだ)・理由の文(入れなかった → その人のページへ戻して知らせる)。ms … 飛んでからの時間
const friendsJumpResult = (kind, state, ms) => {
  const gone = kind === 'beatJoin' ? 'この部屋には、もう入れませんでした' : 'この観戦は、もう終わっていました';
  const full = kind === 'beatJoin' ? 'この部屋は、もういっぱいでした' : 'この観戦は、いっぱいでした';
  if (!state) return ms > 10000 ? gone : '';
  if (state.full) return full;
  if (state.none) return gone;
  if (state.in) return 'ok';
  return ms > 13000 ? (kind === 'beatJoin' ? gone : 'つながりませんでした。もう1度試してください') : '';
};
// 「いまの場所」または「◯分前」の文。online は5分以内に知らせが来ているか
// records … 受け取った records(au=オート周回中・im=操作なしの分)。オート周回中・10分以上操作なしなら「⚡ オート周回中」、下の行 sub に今の場所/開いたまま
const friendsPresenceText = (place, updatedAtMs, nowMs, records = null) => {
  const online = Number.isFinite(updatedAtMs) && updatedAtMs > 0 && nowMs - updatedAtMs < FRIENDS_ONLINE_MS;
  const playing = place === 'rhythmPlay' || place === 'cardBattle';
  if (online && records && !playing && (records.au || records.im >= FRIEND_IDLE_AUTO_MIN)) {
    const trip = !records.au && typeof expeditionOn === 'function' && expeditionOn(), going = trip && records.nw && records.nw.k === 'x' ? friendsNowWords(records.nw) : null;
    const where = FRIEND_IDLE_OPEN_TEXT[place] || FRIEND_IDLE_OPEN_TEXT.other;
    return { online: true, auto: true, ...(trip ? { trip: true } : {}), ...(records.au ? {} : { idle: records.im }), text: going ? `${FRIEND_EXPEDITION_TEXT} ${going.main}` : trip ? FRIEND_EXPEDITION_TEXT : FRIEND_AUTO_TEXT, sub: records.au ? (place && place !== 'other' && place !== 'home' ? FRIEND_PLACE_TEXT[place] : '') : `${where}を開いたまま ${records.im}分 操作なし` };
  }
  if (online && place === 'life') { const sp = friendsLifeSpotText(records); if (sp) return { online: true, text: sp[0], long: sp[1] }; }
  // 中身がある時は短く「演奏中 曲名」「育成中 ライガー」(招待の行・訪ねた家の見出しにも出る)
  const now = online && records && records.nw && { s: 'rhythmPlay', g: 'success', b: 'battle' }[records.nw.k] === place ? friendsNowWords(records.nw) : null;
  if (now) return { online: true, text: `${now.what} ${now.main}` };
  if (online) return { online: true, text: FRIEND_PLACE_TEXT[place] || FRIEND_PLACE_TEXT.other };
  return { online: false, text: friendsLastSeenText(updatedAtMs, nowMs) };
};
// 招待の行に出す「フレンドの今」(2026-10-29 社長「招待の画面で、相手がいま何をしているか・ログインしているかが見えると誘いやすい」)。
//   カード部(91)とビート部(77)の共通。friend_profiles を ids でまとめて読む。読めない人は入れない(行は名前だけになる)
//   返り値: { [id]: { online, text, at } } … online は5分以内に知らせが来ているか・text は「モンヒロビートで遊び中」「3時間前」など・at はその時刻
const friendsPresenceFor = async (ids) => {
  let rows = {};
  try { rows = await sbFetchFriendSummaries(ids); } catch (_) { rows = {}; }
  const now = Date.now();
  const out = {};
  Object.entries(rows && typeof rows === 'object' ? rows : {}).forEach(([id, r]) => {
    if (!r) return;
    const at = Number.isFinite(r.updatedAt) ? r.updatedAt : 0;
    const p = friendsPresenceText(r.place, at, now, r.records);
    // place … いまの場所(friendsPlaceFromRow を通した値。2026-11-08 ビート部が「モンヒロビートにいるか」を見分けるのに足した)
    out[id] = { online: p.online, text: p.text, long: p.long || '', sub: p.sub || '', auto: !!p.auto, at, place: r.place || null };
  });
  return out;
};
// 招待の行の並べ方: ログイン中を上、その中は新しく来た順(様子が分からない人は下。並びは崩さない)
const friendsPresenceSort = (list, presence, idOf = (x) => (x ? x.otherId : '')) => {
  const p = presence && typeof presence === 'object' ? presence : {};
  return (Array.isArray(list) ? list : []).map((x, i) => [x, i]).sort(([a, ia], [b, ib]) => {
    const pa = p[idOf(a)] || null, pb = p[idOf(b)] || null;
    return (Number(!!(pb && pb.online)) - Number(!!(pa && pa.online))) || ((pb ? pb.at : 0) - (pa ? pa.at : 0)) || (ia - ib);
  }).map(([x]) => x);
};
// プレイ時間(ミリ秒)を「◯時間◯分」の文へ(プロフィールの表示と同じ書き方)
const friendsPlaytimeText = (seconds) => {
  const sec = Math.max(0, Math.floor(Number(seconds) || 0));
  const hours = Math.floor(sec / 3600);
  const minutes = Math.floor((sec % 3600) / 60);
  if (hours > 0) return `${hours}時間${String(minutes).padStart(2, '0')}分`;
  return minutes > 0 ? `${minutes}分` : '1分未満';
};
const FRIEND_DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
// ---- ひとこと / 記録のまとめ ----
const FRIEND_MESSAGE_MAX = 30;
// 自由入力のひとこと。制御文字を除き、空白を1つにまとめ、30文字までにする(表示は React が文字として出すので、HTMLとしては解釈されない)
const friendsCleanMessage = (value) => String(value == null ? '' : value)
  .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, FRIEND_MESSAGE_MAX);
const FRIEND_RECORD_SONG_MAX = 15;
// バトル記録の見出し(モードid → 絵文字と名前)。プロフィールの「バトル記録」と同じモードの並び
const friendsBattleModeLabels = () => {
  const modes = [...PUBLIC_BATTLE_MODES, EXTREME_MODE, SPECIES_CHALLENGE_MODE, TACTICS_MODE, TACTICS_SPECIES_MODE, TACTICS_PRO_MODE];
  return Object.fromEntries(modes.filter(Boolean).map((mode) => [mode.id, { emoji: mode.emoji || '⚔️', label: mode.label || mode.id }]));
};
const friendsInt = (value) => { const n = Math.floor(Number(value)); return Number.isFinite(n) && n > 0 ? n : 0; };
// プロフィールの「バトル記録」と同じ並び・同じ数字(代表の1つ)を、モードごとに数だけにして返す。[{ id, k:'s'(スコア)|'w'(WAVE), v }]
const friendsBattleSummary = (src) => {
  const s = src || {};
  const difficultyIds = Object.keys(DIFFICULTY_SETTINGS);
  const modes = [...PUBLIC_BATTLE_MODES, EXTREME_MODE, SPECIES_CHALLENGE_MODE,
    ...[TACTICS_MODE, TACTICS_SPECIES_MODE, TACTICS_PRO_MODE].filter((mode) => battleModePlayable(mode.id))];
  const out = [];
  modes.forEach((mode) => {
    try {
      let entry = null;
      if (isSpeciesChallengeMode(mode.id)) {
        const progress = typeof s.speciesProgressOf === 'function' ? s.speciesProgressOf(mode.id) : null;
        entry = { id: mode.id, k: 's', v: friendsInt(speciesChallengeProfileSummary(progress).bestScore) };
      } else if (isQuickMode(mode.id)) {
        entry = { id: mode.id, k: 'w', v: friendsInt(highestModeWave(s.quickHighestWaves, difficultyIds)) };
      } else {
        const tactics = isTacticsMode(mode.id);
        const scores = mode.id === EXTREME_MODE.id ? s.extremeBestScores
          : tactics ? (typeof s.tacticsHsOf === 'function' ? s.tacticsHsOf(mode.id) : {})
          : isProMode(mode.id) ? s.proHighScores : s.highScores;
        const ids = mode.id === EXTREME_MODE.id ? PUBLIC_EXTREME_DIFFICULTIES.map((item) => item.id)
          : tactics ? TACTICS_DIFFICULTY_IDS : difficultyIds;
        entry = { id: mode.id, k: 's', v: friendsInt(highestModeScore(scores, ids)) };
      }
      if (entry && entry.v > 0) out.push(entry);
    } catch (error) { /* 1モードの失敗で、ほかの記録まで送れなくならないようにする */ }
  });
  return out;
};
// モンヒロビートの曲ごとのベスト(曲ごとに、遊んだいちばん上の難易度の記録)。スコアの高い順に15曲まで。
// f … 0:なし 1:フルコンボ 2:オールエクセレント 3:オールマーベラス
const friendsRhythmSummary = (bestRecords) => {
  const songs = [];
  let played = 0;
  (typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS : []).forEach((song) => {
    const byDifficulty = bestRecords && bestRecords[song.songId];
    if (!byDifficulty) return;
    let pick = null;
    // HELL は公開の印が真になってから(2026-10-12)。SINGULARITY は選ばない(いちばん上の難易度だけを出す作りなので、低い点の SINGULARITY が良い HELL を隠す・2026-12-22)
    (typeof rhythmScoredDifficultyIds==='function'?rhythmScoredDifficultyIds():RHYTHM_DIFFICULTIES.map((d)=>d.id)).filter((id)=>id!=='SINGULARITY').forEach((id, index) => {
      const rec = byDifficulty[id];
      if (rec && rec.played) pick = { s: song.songId, d: id, sc: friendsInt(rec.bestScore), f: rec.allMarvelous ? 3 : rec.allExcellent ? 2 : rec.fullCombo ? 1 : 0, order: index };
    });
    if (pick) { played += 1; songs.push(pick); }
  });
  songs.sort((a, b) => b.sc - a.sc);
  return { played, songs: songs.slice(0, FRIEND_RECORD_SONG_MAX).map(({ order, ...rest }) => rest) };
};
// モンヒロビートの難易度別の実績。公開中の曲のうち、その難易度の譜面がある曲を分母に数える。
// 返す形: [{ d:難易度id, total:分母, clear, fc, ae, am }]。フルコンボ以上は上位の称号も数に含める(AM ⊂ AE ⊂ FC)
const friendsRhythmAchievements = (bestRecords) => {
  const songs = rhythmDemoSongs(RHYTHM_SONGS);
  // HELL は公開の印が真になってから。分母は HELL の譜面がある曲の数(2026-10-12)
  const scoredIds = (typeof rhythmScoredDifficultyIds==='function'?rhythmScoredDifficultyIds():RHYTHM_DIFFICULTIES.map((d)=>d.id));
  const scored = (typeof RHYTHM_PLAY_DIFFICULTIES !== 'undefined' ? RHYTHM_PLAY_DIFFICULTIES : RHYTHM_DIFFICULTIES).filter((d) => scoredIds.includes(d.id));
  const list = rhythmDemoDifficultyList(scored);
  return list.map(({ id }) => {
    const row = { d: id, total: 0, clear: 0, fc: 0, ae: 0, am: 0 };
    songs.forEach((song) => {
      if (!rhythmDemoDifficulties(song, scored).some((x) => x.id === id)) return;
      row.total += 1;
      const rec = bestRecords && bestRecords[song.songId] && bestRecords[song.songId][id];
      if (!rec) return;
      const am = rec.allMarvelous === true, ae = am || rec.allExcellent === true, fc = ae || rec.fullCombo === true;
      if (rec.clear === true || fc) row.clear += 1;
      if (fc) row.fc += 1;
      if (ae) row.ae += 1;
      if (am) row.am += 1;
    });
    return row;
  }).filter((row) => row.total > 0);
};
// 持っているもの・図鑑の進み(数だけ)
const friendsCollectionSummary = ({ masuMons, unlockedMonsterIds, ownedIconIds, ownedFrameIds }) => {
  const list = (Array.isArray(masuMons) ? masuMons : []).filter((m) => m && ALL_PLAYER_MONSTERS[m.baseId]);
  return {
    masu: list.length,
    dex: (Array.isArray(unlockedMonsterIds) ? unlockedMonsterIds : []).filter((id) => ALL_PLAYER_MONSTERS[id]).length,
    dexTotal: Object.keys(ALL_PLAYER_MONSTERS).length,
    transcended: list.filter((m) => m.transcended).length,
    reincarnated: list.filter((m) => friendsInt(m.reincarnateCount) > 0).length,
    icons: Array.isArray(ownedIconIds) ? ownedIconIds.length : 0,
    frames: Array.isArray(ownedFrameIds) ? ownedFrameIds.length : 0,
  };
};
// 送る記録のまとめ全体(サーバーの records 列へ入るJSON)
const friendsBuildRecords = (src) => ({
  v: 1,
  battle: friendsBattleSummary(src),
  rhythm: { ...friendsRhythmSummary(src && src.rhythmBest), ach: friendsRhythmAchievements(src && src.rhythmBest).map((r) => [r.d, r.total, r.clear, r.fc, r.ae, r.am]) },
  collection: friendsCollectionSummary(src || {}),
});
// 受け取った実績を整える。[難易度id, 分母, クリア, FC, AE, AM] の並び。分母を超える数は分母へ丸める
const friendsNormalizeAchievements = (raw) => (Array.isArray(raw) ? raw : []).map((e) => {
  if (!Array.isArray(e) || typeof e[0] !== 'string') return null;
  const total = Math.min(friendsInt(e[1]), 999);
  const n = (v) => Math.min(friendsInt(v), total);
  return { d: e[0].slice(0, 20), total, clear: n(e[2]), fc: n(e[3]), ae: n(e[4]), am: n(e[5]) };
}).filter((r) => r && r.total > 0).slice(0, 8);
// 受け取った records を、安全な形へ整える(型を確かめ、ありえない値は捨てる。未知のモード・曲は読まない)
const friendsNormalizeRecords = (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const battle = (Array.isArray(raw.battle) ? raw.battle : []).map((e) => (e && typeof e.id === 'string' && (e.k === 's' || e.k === 'w') && friendsInt(e.v) > 0)
    ? { id: e.id.slice(0, 40), k: e.k, v: friendsInt(e.v) } : null).filter(Boolean).slice(0, 20);
  const songsRaw = raw.rhythm && Array.isArray(raw.rhythm.songs) ? raw.rhythm.songs : [];
  const songs = songsRaw.map((e) => (e && typeof e.s === 'string' && typeof e.d === 'string')
    ? { s: e.s.slice(0, 80), d: e.d.slice(0, 20), sc: friendsInt(e.sc), f: [0, 1, 2, 3].includes(e.f) ? e.f : 0 } : null).filter(Boolean).slice(0, FRIEND_RECORD_SONG_MAX);
  const c = raw.collection && typeof raw.collection === 'object' ? raw.collection : {};
  return {
    pl: FRIEND_SUB_PLACES.includes(raw.pl) ? raw.pl : null,
    au: raw.au === 1 ? 1 : 0, im: Math.min(1440, friendsInt(raw.im)),
    nw: friendsNormalizeNow(raw.nw),
    ny: typeof newyearFriendRead === 'function' ? newyearFriendRead(raw.ny) : '', // お正月のおみくじの運勢(17-newyear-omikuji-core.jsx)
    lv: FRIEND_LIFE_SPOTS.includes(raw.lv) ? raw.lv : '', la: typeof raw.la === 'string' && /^[a-z0-9_]{1,16}$/i.test(raw.la) ? raw.la : '',
    battle,
    rhythm: { played: friendsInt(raw.rhythm && raw.rhythm.played), songs, ach: friendsNormalizeAchievements(raw.rhythm && raw.rhythm.ach) },
    collection: { masu: friendsInt(c.masu), dex: friendsInt(c.dex), dexTotal: friendsInt(c.dexTotal), transcended: friendsInt(c.transcended),
      reincarnated: friendsInt(c.reincarnated), icons: friendsInt(c.icons), frames: friendsInt(c.frames) },
  };
};
// 端末の持ち物から、フレンドに見せる情報を作る(書く内容はここで決まる)
//  masuMons … 手持ちのマスモン / favoriteMasuId … 「好きなモンスター」に選んだ個体のid / playtime … normalizePlaytime の形
// auto … オート周回(クイックの∞周回)が回っているか(60-app の quickRunProgressRef・ジン)/show … 「いまの状態をフレンドに見せる」
const friendsBuildSummary = ({ place, masuMons, favoriteMasuId, playtime, message = '', records = null, auto = false, show = true, now = null }) => {
  let bestBond = 0, bestBondMon = '', bestPower = 0, bestPowerMon = '', favorite = null;
  (Array.isArray(masuMons) ? masuMons : []).forEach((masu) => {
    try {
      if (!masu || !ALL_PLAYER_MONSTERS[masu.baseId]) return;
      const level = masuBondLevelInfo(masu).level;
      const power = Math.round(Number(masuPowerOf(masu)) || 0);
      if (Number.isFinite(level) && level > bestBond) { bestBond = level; bestBondMon = masu.baseId; }
      if (power > bestPower) { bestPower = power; bestPowerMon = masu.baseId; }
      if (favoriteMasuId != null && String(masu.id) === String(favoriteMasuId)) {
        const colors = rankingPartyColors(masu.baseId, getMasuColors(masu));
        favorite = {
          monsterId: masu.baseId, name: ALL_PLAYER_MONSTERS[masu.baseId].name || null, bondLevel: level, power,
          detail: rankingMasuDetail(masu), ...(colors.some(Boolean) ? { colors } : {}),
        };
      }
    } catch (error) { /* 壊れた1体のために、ほかの情報まで送れなくならないようにする */ }
  });
  const span = playtime && typeof playtime === 'object' ? playtime : {};
  const idle = show && place !== 'rhythmPlay' && place !== 'cardBattle' ? Math.min(1440, friendsIdleMinutes()) : 0;
  let nw = null;
  try { nw = show ? friendsBuildNow({ ...(now || {}), place, auto: !!auto, idle }) : null; } catch (error) { nw = null; }
  const totalMs = Number(span.totalMs);
  return {
    place: show && Object.prototype.hasOwnProperty.call(FRIEND_PLACE_TEXT, place) ? place : 'other',
    au: show && auto ? 1 : 0,
    spot: show && place === 'life' ? friendsLifeSpotNow() : null,
    im: idle, nw,
    ny: typeof newyearFriendSend === 'function' ? newyearFriendSend(show) : null,
    startedOn: (typeof span.since === 'string' && FRIEND_DAY_RE.test(span.since)) ? span.since : null,
    playSeconds: Number.isFinite(totalMs) && totalMs >= 0 ? Math.floor(totalMs / 1000) : null,
    bestBond: bestBond > 0 ? bestBond : null, bestBondMon: bestBondMon || null,
    bestPower: bestPower > 0 ? bestPower : null, bestPowerMon: bestPowerMon || null,
    favorite,
    message: friendsCleanMessage(message) || null,
    records: records && typeof records === 'object' ? records : null,
  };
};
// 自分の分を上書きする。失敗しても進行は止めない(呼ぶ側は結果を見なくてよい)
const sbUpsertFriendProfile = async (breederIdRaw, summary) => {
  const id = friendsSafeId(breederIdRaw);
  if (!id || !summary) return false;
  const sub = FRIEND_SUB_PLACES.includes(summary.place) ? summary.place : null;
  const base = {
    breeder_id: id, place: sub ? 'other' : summary.place, started_on: summary.startedOn, play_seconds: summary.playSeconds,
    best_bond: summary.bestBond, best_bond_mon: summary.bestBondMon, best_power: summary.bestPower,
    best_power_mon: summary.bestPowerMon, favorite: summary.favorite,
  };
  const send = (row) => friendsRequest('friend_profiles?on_conflict=breeder_id', {
    method: 'POST', soft: true, prefer: 'resolution=merge-duplicates,return=minimal', body: [row] });
  // いまの場所などの大分類と、くわしい中身(nw)。中身は、いまの場所(records)と新しい置き場の両方へ入れる(前の版の人からも見えるように)
  const spot = { ...(sub ? { pl: sub } : {}), ...(summary.au ? { au: 1 } : {}), ...(summary.im ? { im: summary.im } : {}),
    ...(summary.spot && summary.spot.lv ? { lv: summary.spot.lv, ...(summary.spot.la ? { la: summary.spot.la } : {}) } : {}), ...(summary.nw ? { nw: summary.nw } : {}), ...(summary.ny ? { ny: summary.ny } : {}) };
  const records = Object.keys(spot).length ? { ...(summary.records || {}), ...spot } : summary.records;
  try {
    const { used } = await friendsWithKey(id, (key) => friendsRpc('friend_profile_put', {
      p_id: id, p_key: key, p_row: { ...base, message: summary.message, records }, p_now: summary.nw ? { nw: summary.nw } : null }));
    if (used) return true;
    // message / records の列がまだ無い環境(SQL未適用)では、その2つを外して送る。ほかの情報は今までどおり届く
    if (_friendProfileExtraUnavailable) await send(base);
    else {
      // MFバトルカードの場所は records.pl に載せる(records が無いときも、場所だけは載せる)
      try { await send({ ...base, message: summary.message, records }); }
      catch (error) {
        if (error && error.status === 400 && /message|records/i.test(String(error.message)) && /column|PGRST204/i.test(String(error.message))) {
          _friendProfileExtraUnavailable = true;
          await send(base);
        } else throw error;
      }
    }
    return true;
  } catch (error) {
    if (!(error && (error.softMissing || error.notReady))) console.error('[friends]', error && error.message ? error.message : error);
    return false;
  }
};
// 端末ごとのプレイ時間を送る(2026-10-06)。1人×1端末で1行を上書きする。表がまだ無ければ黙って何もしない
const sbUpsertFriendPlaytimeDevice = async (breederIdRaw, device) => {
  const id = friendsSafeId(breederIdRaw);
  const dev = typeof normalizePlaytimeDevice === 'function' ? normalizePlaytimeDevice(device) : null;
  if (!id || !dev || _friendPlaytimeDevicesUnavailable) return false;
  try {
    await friendsRequest('friend_playtime_devices?on_conflict=breeder_id,device_id', {
      method: 'POST', soft: true, prefer: 'resolution=merge-duplicates,return=minimal',
      body: [{ breeder_id: id, device_id: dev.deviceId, base_seconds: Math.floor(dev.baseMs / 1000), own_seconds: Math.floor(dev.ownMs / 1000), started_on: dev.since }],
    });
    return true;
  } catch (error) {
    if (error && (error.softMissing || error.notReady)) { if (error.softMissing) _friendPlaytimeDevicesUnavailable = true; return false; }
    console.error('[friends]', error && error.message ? error.message : error);
    return false;
  }
};
// 何人かぶんの端末ごとの行を読み、1人ずつ合計にする。表が無い・読めないときは空
const sbFetchFriendPlaytimeTotals = async (ids) => {
  const totals = {};
  if (_friendPlaytimeDevicesUnavailable || typeof combineDevicePlaytime !== 'function') return totals;
  const safe = Array.from(new Set((Array.isArray(ids) ? ids : []).map(friendsSafeId).filter(Boolean))).slice(0, 100);
  if (!safe.length) return totals;
  try {
    const rows = await friendsRequest(`friend_playtime_devices?select=breeder_id,base_seconds,own_seconds,started_on&breeder_id=in.(${safe.join(',')})`, { soft: true });
    const byId = {};
    (Array.isArray(rows) ? rows : []).forEach((row) => { if (row && typeof row.breeder_id === 'string') (byId[row.breeder_id] = byId[row.breeder_id] || []).push(row); });
    Object.keys(byId).forEach((id) => { const total = combineDevicePlaytime(byId[id]); if (total) totals[id] = total; });
  } catch (error) {
    if (error && error.softMissing) _friendPlaytimeDevicesUnavailable = true;
    else if (!(error && error.notReady)) console.error('[friends]', error && error.message ? error.message : error);
  }
  return totals;
};
// フレンドだけが読める「いましていることの中身」と「最近のできごと」。{ now:{ [番号]: { nw, at } }, ev:{ [番号]: 中身 } }。読めない時は空(画面は大分類だけを出す)
const friendsFetchDetails = async (ids) => {
  const out = { now: {}, ev: {} };
  try {
    const selfId = typeof ensureBreederId === 'function' ? friendsSafeId(await ensureBreederId()) : '';
    if (!selfId) return out;
    const { value } = await friendsWithKey(selfId, (key) => friendsRpc('friend_details_list', { p_id: selfId, p_key: key, p_parts: friendsEventsOn() ? ['now', 'ev'] : ['now'], p_ids: ids }));
    (Array.isArray(value) ? value : []).forEach((row) => {
      const at = row ? Date.parse(row.updated_at) : NaN;
      if (row && typeof row.breeder_id === 'string' && row.part === 'now' && row.body && Number.isFinite(at)) out.now[row.breeder_id] = { nw: row.body.nw, at };
      if (row && typeof row.breeder_id === 'string' && row.part === 'ev' && friendsEventsOn()) out.ev[row.breeder_id] = friendsReadEvents(row.body);
    });
  } catch (error) { /* 中身が無いだけで、一覧は出す */ }
  return out;
};
const FRIEND_DETAIL_WAIT_MS = 3000; // 一覧を、中身のためにこれより長く待たせない
const FRIEND_DETAIL_LAG_MS = 5000; // 大分類よりこれ以上古い中身は使わない(前の版の端末が、あとから大分類だけを書いた時)
// フレンドたちの「見せる情報」を読む。表が無い・通信できないときは空(その場合、画面は名前と見た目だけを出す)
const sbFetchFriendSummaries = async (ids) => {
  const safe = Array.from(new Set((Array.isArray(ids) ? ids : []).map(friendsSafeId).filter(Boolean))).slice(0, 100);
  const byId = {};
  if (!safe.length) return byId;
  try {
    const baseCols = 'breeder_id,place,started_on,play_seconds,best_bond,best_bond_mon,best_power,best_power_mon,favorite,updated_at';
    const fetchRows = (cols) => friendsRequest(`friend_profiles?select=${cols}&breeder_id=in.(${safe.join(',')})`, { soft: true });
    const reading = friendsFetchDetails(safe);
    let rows;
    if (_friendProfileExtraUnavailable) rows = await fetchRows(baseCols);
    else {
      try { rows = await fetchRows(`${baseCols},message,records`); }
      catch (error) {
        if (error && error.status === 400 && /message|records/i.test(String(error.message)) && /column|PGRST/i.test(String(error.message))) {
          _friendProfileExtraUnavailable = true;
          rows = await fetchRows(baseCols);
        } else throw error;
      }
    }
    const details = await Promise.race([reading, new Promise((resolve) => setTimeout(() => resolve({ now: {}, ev: {} }), FRIEND_DETAIL_WAIT_MS))]);
    (Array.isArray(rows) ? rows : []).forEach((row) => {
      if (!row || typeof row.breeder_id !== 'string') return;
      const at = Date.parse(row.updated_at), detail = details.now[row.breeder_id];
      const raw = detail && !(detail.at < at - FRIEND_DETAIL_LAG_MS) ? { ...(row.records || {}), nw: detail.nw } : row.records;
      const num = (value) => (Number.isFinite(Number(value)) && value !== null ? Number(value) : null);
      const fav = row.favorite && typeof row.favorite === 'object' && !Array.isArray(row.favorite) && typeof row.favorite.monsterId === 'string' ? row.favorite : null;
      byId[row.breeder_id] = {
        place: friendsPlaceFromRow(row.place, row.records),
        startedOn: (typeof row.started_on === 'string' && FRIEND_DAY_RE.test(row.started_on)) ? row.started_on : null,
        playSeconds: num(row.play_seconds),
        bestBond: num(row.best_bond), bestBondMon: typeof row.best_bond_mon === 'string' ? row.best_bond_mon : null,
        bestPower: num(row.best_power), bestPowerMon: typeof row.best_power_mon === 'string' ? row.best_power_mon : null,
        favorite: fav, updatedAt: Number.isFinite(at) ? at : 0,
        message: friendsCleanMessage(row.message), records: friendsNormalizeRecords(raw),
        events: details.ev[row.breeder_id] || [],
      };
    });
  } catch (error) {
    if (!(error && (error.softMissing || error.notReady))) console.error('[friends]', error && error.message ? error.message : error);
  }
  // 端末ごとの合計があれば、そちらを出す(2台で遊ぶ人の時間が、最後に開いた端末のぶんだけにならないように)。
  // どちらか大きいほうを出すので、表がまだそろっていない人でも今より短くはならない
  const totals = await sbFetchFriendPlaytimeTotals(Object.keys(byId));
  Object.keys(totals).forEach((id) => {
    const view = byId[id], total = totals[id];
    view.playSeconds = Math.max(Number(view.playSeconds) || 0, total.seconds);
    if (total.startedOn && (!view.startedOn || total.startedOn < view.startedOn)) view.startedOn = total.startedOn;
  });
  return byId;
};
// ---- 声をかける(2026-12-25 r1223-821) ----
//   言葉は決まった物だけ。1人に1日3回・同じ言葉は同じ人へ1日1回・全部で1日30回(日本時間)。届いた声1つにつき「ありがとう」を1回返せる(3回には数えない)
//   数えるのはサーバー。端末は、読んだ中身と「どこまで見たか」だけを持つ。関数が無い・返事が無い時は null(ほかのフレンドの画面は今までどおり)
const FRIEND_VOICE_SEEN_KEY = 'mh_friend_voice_seen_v1';
const FRIEND_VOICES = Object.freeze({ like: { label: 'いいね', mark: 'bond' }, cheer: { label: 'がんばれ', mark: 'fire' }, grats: { label: 'おめでとう', mark: 'crown' }, play: { label: '遊ぼう', mark: 'friend' }, thanks: { label: 'ありがとう', mark: 'gift' } });
const FRIEND_VOICE_KINDS = Object.freeze(['like', 'cheer', 'grats', 'play']);
const FRIEND_VOICE_DAY_MAX = 3, FRIEND_VOICE_ALL_MAX = 30, FRIEND_VOICE_KEEP_MS = 7 * 24 * 60 * 60 * 1000;
const friendsVoicesOn = () => typeof FRIEND_VOICE_RELEASE !== 'undefined' && FRIEND_VOICE_RELEASE === true;
const friendsVoiceDay = (ms = Date.now()) => new Date(ms + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
let _friendVoicesMissing = false;         // サーバーに関数が無いと分かったら、ページを閉じるまで呼ばない
// ★関数が無い(404)のを friendsWithKey へ渡さない。渡すと、ほかのフレンドの通信まで古い道へ戻ってしまう
const friendsVoiceCall = async (idRaw, name, args = {}) => {
  const id = friendsSafeId(idRaw), none = { used: false, value: null };
  if (!friendsVoicesOn() || _friendVoicesMissing || !id) return none;
  try {
    const got = await friendsWithKey(id, (key) => friendsRpc(name, { p_id: id, p_key: key, ...args }).catch((error) => { if (!friendsRpcMissing(error)) throw error; _friendVoicesMissing = true; return null; }));
    return _friendVoicesMissing ? none : got;
  } catch (error) { return none; }
};
// 受け取った中身を整える。{ on, day, rest, f:{ [番号]: { off, sent:[言葉], got:{ id, kind, at, thanked } | null } } }。知らない言葉・古い声は捨てる
const friendsNormalizeVoices = (raw, nowMs = Date.now()) => {
  const obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  if (!obj(raw) || !obj(raw.f)) return null;
  const f = Object.create(null);
  Object.keys(raw.f).slice(0, 200).forEach((key) => {
    const id = friendsSafeId(key), v = raw.f[key], g = v && v.got;
    if (!id || !obj(v)) return;
    const ok = obj(g) && typeof g.id === 'string' && /^[0-9a-f-]{36}$/.test(g.id) && Object.prototype.hasOwnProperty.call(FRIEND_VOICES, g.k) && Number.isFinite(g.at) && g.at > nowMs - FRIEND_VOICE_KEEP_MS;
    f[id] = { off: v.off === true, sent: FRIEND_VOICE_KINDS.filter((k) => Array.isArray(v.sent) && v.sent.includes(k)), got: ok ? { id: g.id, kind: g.k, at: g.at, thanked: g.ty === true } : null };
  });
  return { on: raw.on !== false, day: typeof raw.day === 'string' ? raw.day : '', rest: Number.isInteger(raw.rest) ? Math.max(0, Math.min(FRIEND_VOICE_ALL_MAX, raw.rest)) : 0, f };
};
const friendsFetchVoices = async (id) => { const { used, value } = await friendsVoiceCall(id, 'friend_voice_list'); return used ? friendsNormalizeVoices(value) : null; };
// 'sent' | 'dup'(もう送ってある) | 'limit' | 'limit-all' | 'off' | 'gone' | 'error'
const friendsSendVoice = async (id, otherId, kind, re = null) => {
  const { used, value } = await friendsVoiceCall(id, 'friend_voice_send', { p_to: otherId, p_kind: kind, p_re: re });
  return used && ['sent', 'dup', 'limit', 'limit-all', 'off', 'gone'].includes(value) ? value : 'error';
};
const friendsSetVoiceAccept = async (id, on) => { const { used, value } = await friendsVoiceCall(id, 'friend_voice_accept', { p_on: on === true }); return used && value === (on === true); };
// その人の欄に出す中身。left=今日この人へあと何回 / rest=今日はだれかへまだ送れるか。日が変わっていたら、今日の分はまだ無い
const friendsVoiceView = (voices, otherId, nowMs = Date.now()) => {
  const row = voices && voices.f ? voices.f[otherId] : null;
  if (!row) return null;
  const today = voices.day === friendsVoiceDay(nowMs), sent = today ? row.sent : [], all = today ? voices.rest : FRIEND_VOICE_ALL_MAX;
  return { off: row.off, sent, left: Math.max(0, Math.min(FRIEND_VOICE_DAY_MAX - sent.length, all)), rest: all > 0, got: row.got && row.got.at > nowMs - FRIEND_VOICE_KEEP_MS ? row.got : null };
};
// 送った結果を手元の中身へ写す(次に読むまでのつなぎ)
const friendsVoiceAfter = (voices, otherId, kind, result, nowMs = Date.now()) => {
  const row = voices && voices.f ? voices.f[otherId] : null;
  if (!row || !['sent', 'dup'].includes(result)) return voices;
  const day = friendsVoiceDay(nowMs), today = voices.day === day, sent = today ? row.sent : [], f = Object.assign(Object.create(null), voices.f);
  if (!today) Object.keys(f).forEach((id) => { f[id] = { ...f[id], sent: [] }; });
  f[otherId] = kind === 'thanks' ? { ...f[otherId], got: row.got ? { ...row.got, thanked: true } : null } : { ...f[otherId], sent: sent.includes(kind) ? sent : [...sent, kind] };
  return { ...voices, day, rest: Math.max(0, (today ? voices.rest : FRIEND_VOICE_ALL_MAX) - (result === 'sent' ? 1 : 0)), f };
};
// どこまで見たか { v:1, id, seen:{ [番号]: 最後に見た声の時刻 } }。番号がちがう・壊れている時は作り直す
const friendsNormalizeVoiceSeen = (raw, id, nowMs = Date.now()) => {
  const ok = raw && typeof raw === 'object' && raw.v === 1 && raw.id === id && raw.seen && typeof raw.seen === 'object' && !Array.isArray(raw.seen), seen = {};
  if (ok) Object.keys(raw.seen).filter((k) => friendsSafeId(k) && k !== '__proto__' && Number.isFinite(raw.seen[k]) && raw.seen[k] > nowMs - FRIEND_VOICE_KEEP_MS).slice(0, 200).forEach((k) => { seen[k] = raw.seen[k]; });
  return { v: 1, id, seen };
};
// まだ見ていない声が届いている人
const friendsUnheard = (voices, seen, nowMs = Date.now()) => (voices && voices.f ? Object.keys(voices.f).filter((id) => { const g = voices.f[id].got; return !!g && g.at > nowMs - FRIEND_VOICE_KEEP_MS && !(seen && seen.seen && seen.seen[id] >= g.at); }) : []);
// 60 が1つだけ持つ。読むのは、届いた申請を見に行く時(3分ごと)と、フレンドの画面を開いた時・送った後だけ
const useFriendVoices = (active) => {
  const [data, setData] = React.useState(null), [seen, setSeen] = React.useState(null);
  const box = React.useRef({ data: null, seen: null, turn: 0 }); // turn=送った後に、前から読んでいた古い中身で上書きしないための番号
  const put = (next) => { if (JSON.stringify(next) === JSON.stringify(box.current.data)) return; box.current.data = next; setData(next); };
  const putSeen = (next) => { box.current.seen = next; setSeen(next); };
  const refresh = React.useCallback(async () => {
    if (!active || !friendsVoicesOn()) return;
    const id = friendsSafeId(await ensureBreederId()), turn = box.current.turn += 1;
    if (!id) return;
    if (!box.current.seen || box.current.seen.id !== id) putSeen(friendsNormalizeVoiceSeen(await storeGet(FRIEND_VOICE_SEEN_KEY, null, false), id));
    const got = await friendsFetchVoices(id);
    if (got && turn === box.current.turn) put(got);
  }, [active]);
  const see = (otherId) => {
    const now = box.current.seen;
    if (!now || !friendsUnheard(box.current.data, now).includes(otherId)) return;
    const next = { ...now, seen: { ...now.seen, [otherId]: box.current.data.f[otherId].got.at } };
    putSeen(next);
    Promise.resolve(storeSet(FRIEND_VOICE_SEEN_KEY, next, false)).catch(() => {});
  };
  const send = async (otherId, kind, re = null) => {
    box.current.turn += 1;
    const result = await friendsSendVoice(await ensureBreederId(), otherId, kind, re);
    box.current.turn += 1;
    if (result === 'sent' || result === 'dup') put(friendsVoiceAfter(box.current.data, otherId, kind, result));
    else if (result !== 'error') refresh();
    return result;
  };
  const accept = async (on) => {
    box.current.turn += 1;
    const ok = await friendsSetVoiceAccept(await ensureBreederId(), on);
    if (ok) { if (box.current.data) put({ ...box.current.data, on }); await refresh(); }
    return ok;
  };
  // 解除・ブロックした相手の声は、次に読むのを待たずに外す
  const drop = (otherId) => { box.current.turn += 1; if (!box.current.data || !box.current.data.f[otherId]) return; const f = Object.assign(Object.create(null), box.current.data.f); delete f[otherId]; put({ ...box.current.data, f }); };
  const unheard = active && friendsVoicesOn() ? friendsUnheard(data, seen) : [];
  return { data: active && friendsVoicesOn() ? data : null, unheard, count: unheard.length, refresh, see, send, accept, drop };
};
// 届いている申請の件数(HOME・プロフィールのバッジ用)。通信できない・準備中は 0
const sbCountIncomingFriendRequests = async (breederIdRaw) => {
  const id = friendsSafeId(breederIdRaw);
  if (!id) return { count: 0, names: [], friends: 0 };
  try {
    const rows = await sbFetchFriendLinks(id);
    const { incoming, friends: accepted } = friendsGroup(id, rows), friends = accepted.length; // friends=いまのフレンドの人数
    if (!incoming.length) return { count: 0, names: [], friends };
    const looks = await sbFetchFriendProfiles(incoming.slice(0, 3).map((view) => view.otherId));
    return { count: incoming.length, names: incoming.slice(0, 3).map((view) => (looks[view.otherId] || {}).userName || '名無しのブリーダー'), ids: incoming.map((view) => view.otherId), friends };
  } catch (error) {
    return { count: 0, names: [], friends: 0 };
  }
};
// ---- 遊びごとのプレイ時間(2027-01-02 r1226-883・884。控えの形と足し方は 17-playtime-content.jsx) ----
//   置き場はサーバーの専用の表(読めるのは本人とフレンドだけ)。送るのは端末ごとの控えで、サーバーも遊びごとに大きい方を残す(2台で送っても減らない・増えすぎない)
//   「見せる」はブリーダーごとにサーバーで持つ(2台のどちらで切っても切れる)。切ると、サーバーがフレンドへ渡さない。本人には渡す
//   関数が無い・返事が無い時は null(ほかのフレンドの画面は今までどおり)
const friendsPlayOn = () => typeof PLAYTIME_CONTENT_RELEASE !== 'undefined' && PLAYTIME_CONTENT_RELEASE === true;
let _friendPlayMissing = false; // サーバーに関数が無いと分かったら、ページを閉じるまで呼ばない
let _friendPlaySent = { text: '', at: 0 };
const FRIEND_PLAY_SEND_MS = 110 * 1000;
// ★関数が無い(404)のを friendsWithKey へ渡さない(friendsVoiceCall と同じ。渡すと、ほかのフレンドの通信まで古い道へ戻る)
const friendsPlayCall = async (idRaw, name, args = {}) => {
  const id = friendsSafeId(idRaw), none = { used: false, value: null };
  if (!friendsPlayOn() || _friendPlayMissing || !id) return none;
  try {
    const got = await friendsWithKey(id, (key) => friendsRpc(name, { p_id: id, p_key: key, ...args }).catch((error) => { if (!friendsRpcMissing(error)) throw error; _friendPlayMissing = true; return null; }));
    return _friendPlayMissing ? none : got;
  } catch (error) { return none; }
};
// ミリ秒の控え → 送る形(秒) / 受け取った形(秒) → ミリ秒の控え。壊れた値は捨てる
const friendsPlayWire = (rows) => Object.fromEntries(Object.keys(rows || {}).map((device) => { const row = normalizePlaytimeContentRow(rows[device]); return [device, { s: row.s, c: Object.fromEntries(Object.keys(row.c).map((id) => [id, Math.floor(row.c[id] / 1000)]).filter((x) => x[1] > 0)) }]; }).filter((x) => Object.keys(x[1].c).length > 0));
const friendsPlayRow = (raw) => { const row = normalizePlaytimeContentRow(raw); return { s: row.s, c: Object.fromEntries(Object.keys(row.c).map((id) => [id, row.c[id] * 1000])) }; };
const friendsPlayRows = (raw) => (raw && typeof raw === 'object' && !Array.isArray(raw) ? Object.fromEntries(Object.keys(raw).filter((id) => PLAYTIME_DEVICE_ID_RE.test(id)).map((id) => [id, friendsPlayRow(raw[id])])) : {});
// いつもの知らせの後に送る。中身が同じ・前に送ってから間が無い時は送らない
const friendsSyncPlay = async (id, rows, now = Date.now()) => {
  const wire = friendsPlayWire(rows), text = JSON.stringify(wire);
  if (!friendsPlayOn() || text === '{}' || text === _friendPlaySent.text || now - _friendPlaySent.at < FRIEND_PLAY_SEND_MS) return false;
  _friendPlaySent = { ..._friendPlaySent, at: now }; // 失敗した時も、次まで同じだけ空ける(つながらない間に何度も送らない)。中身は届いた時だけ控えるので、次の回でまた送る
  const { used } = await friendsPlayCall(id, 'friend_play_put', { p_rows: wire });
  if (used) _friendPlaySent = { ..._friendPlaySent, text };
  return used;
};
// 読む。{ on:自分が見せているか, mine:{ 端末: 控え }, f:{ [番号]: 控え } }。見せていない人・まだ無い人は f に入らない
const friendsFetchPlay = async (id, ids = []) => {
  const { used, value } = await friendsPlayCall(id, 'friend_play_list', { p_ids: ids.map(friendsSafeId).filter(Boolean).slice(0, 100) });
  if (!used || !value || typeof value !== 'object') return null;
  const f = {};
  Object.keys(value.f && typeof value.f === 'object' ? value.f : {}).forEach((key) => { const other = friendsSafeId(key), row = friendsPlayRow(value.f[key]); if (other && Object.keys(row.c).length) f[other] = row; });
  return { on: typeof value.on === 'boolean' ? value.on : null, mine: friendsPlayRows(value.mine), f };
};
// 切り替えた後の本当の状態を返す(true / false)。サーバーには届いて返事だけ失われることがあるので、失敗したら読み直す。読み直せない時は null(分からない)
const friendsSetPlayShow = async (id, on) => {
  const { used, value } = await friendsPlayCall(id, 'friend_play_show', { p_on: !!on });
  if (used && value === !!on) return value;
  const play = await friendsFetchPlay(id);
  return play ? play.on : null;
};
