// ===== クラウドに預ける 段2: 手動で預ける・戻す・控え・食い違い(2026-12-11 開発部クラフト・台帳 r1211-013/014/015) =====
// 案: docs/progress/google-backup-plan-2026-12-11/PLAN.md §2〜§5 / SQL: 同じフォルダの sql/01・02
// ★JSX を書かない(tools/ranking/ranking-request-check.js がこの範囲を JS として動かす)。窓は 41-cloud-backup-ui.jsx
// 守ること(CLAUDE.md ⑦):
// - 預ける中身は引き継ぎコードと同じ「localStorage の mh_* の生の文字列」。ただし mh_cloud_* (この仕組みの控え)は預けない・戻さない
// - 戻すのは既存の口 window.mhApplyBackupRestore(data/mhsave-backup.js)。キーを消して入れ直さない
// - 戻す前に、いまの端末の mh_* をクラウドの控えの枠へ預ける。預けられなければ戻さない。端末の IndexedDB にも控える(できれば)
// - 同じ版を二度戻さない印 mh_cloud_restore_done_v1
// - 「最新」は比べて書く(cloud_save_put)。食い違ったら書かずに知らせ、窓で選ばせる
const CLOUD_BACKUP_STATE_KEY = 'mh_cloud_backup_v1';
const CLOUD_RESTORE_DONE_KEY = 'mh_cloud_restore_done_v1';
const CLOUD_SAVE_BUCKET = 'cloud-saves';
const CLOUD_SAVE_SLOTS = Object.freeze(['latest', 'before_restore', 'not_chosen']);
const CLOUD_SAVE_MAGIC = 'MHC1';
const CLOUD_IDB_NAME = 'mhcloud';
const CLOUD_IDB_STORE = 'snapshots';

const cloudIsOwnKey = (key) => typeof key === 'string' && key.startsWith('mh_cloud_');
const cloudSafeId = (v) => (typeof v === 'string' && /^[a-z0-9]{12,40}$/.test(v) ? v : '');
const cloudSafeRev = (v) => { const n = Number(v); return Number.isInteger(n) && n >= 1 ? n : null; };
const cloudSafeHash = (v) => (typeof v === 'string' && /^[0-9a-f]{16,64}$/.test(v) ? v : '');
const cloudSafeUid = (v) => (typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v) ? v : '');

// 送る前の控え(2026-12-24 r1223-553): これから書く版の [{ path, hash, base, at, dev }]。base はその時に見ていた版(初回は null)。
//   サーバーには書けたのに、手元に版を書く前にアプリが止まる(iPhone で裏に回した時)・返事だけ届かないことがある。
//   そのとき自分の書いた版を「別の端末」と取り違えないため、クラウドの最新がこの控えの物かを見る(cloudSettlePending)。
//   path は毎回新しい乱数なので、ほかの端末の版とは重ならない
//   ★この控えは「いまの端末の中身が、その版の続きである」間だけ使える。復元で中身が入れかわったら捨てる(data/mhsave-backup.js と mhCloudRestore)
//   ★別のキー(写らない mhcloud_*)に分けない。セーブを戻したとき、中身と控えがいつも同じ時の組になるように
const CLOUD_PENDING_MAX = 5;
const normalizeCloudPending = (value) => (Array.isArray(value) ? value : []).map((e) => {
  const v = e && typeof e === 'object' ? e : {};
  const path = typeof v.path === 'string' && /^[0-9a-f-]{36}\/latest\/[0-9a-z-]{8,60}\.bin$/i.test(v.path) ? v.path : '';
  const hash = cloudSafeHash(v.hash); const dev = cloudSafeId(v.dev);
  const base = v.base === null ? null : cloudSafeRev(v.base);
  if (!path || !hash || !dev || (v.base !== null && base === null)) return null;
  return { path, hash, base, at: Number.isFinite(Number(v.at)) && Number(v.at) > 0 ? Number(v.at) : 0, dev };
}).filter(Boolean).slice(-CLOUD_PENDING_MAX);

// mh_cloud_backup_v1: { v:1, deviceId, userId, lastRev, lastHash, lastAt, auto, conflictRev, pending }
// 引き継ぎコードで別の端末へ写っても、userId が違えば「まだ預けていない」と読む(rev は比べて書くので、古い rev で上書きはできない)
const normalizeCloudBackupState = (value) => {
  const v = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const lastAt = Number(v.lastAt);
  return {
    v: 1,
    deviceId: cloudSafeId(v.deviceId),
    userId: cloudSafeUid(v.userId),
    lastRev: cloudSafeRev(v.lastRev),
    lastHash: cloudSafeHash(v.lastHash),
    lastAt: Number.isFinite(lastAt) && lastAt > 0 ? lastAt : 0,
    // 段3(自動): 入/切(初めは入)・食い違いで止めている版(選ぶまで自動は預けない)
    auto: v.auto !== false,
    conflictRev: cloudSafeRev(v.conflictRev),
    pending: normalizeCloudPending(v.pending),
  };
};
const cloudReadState = () => normalizeCloudBackupState(cloudParse(cloudLsGet(CLOUD_BACKUP_STATE_KEY)));
const cloudWriteState = (patch) => {
  const next = normalizeCloudBackupState({ ...cloudReadState(), ...(patch || {}) });
  cloudLsSet(CLOUD_BACKUP_STATE_KEY, JSON.stringify(next));
  // 窓の外の知らせ(41-cloud-backup-ui.jsx の CloudConflictNotice)が読み直す
  try { if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') window.dispatchEvent(new CustomEvent('mh-cloud-state', { detail: { conflictRev: next.conflictRev } })); } catch (_) {}
  return next;
};
// 端末の id(ミハリの再確認 NG・2026-12-11): mh_ で始まらないキーに置く。引き継ぎコード・.mhsave は mh_* を全部写すので、
// mh_cloud_backup_v1 に置くと写した先の端末も同じ id になり、別の端末のクラウドを黙って上書きしていた。
// mhcloud_device_v1 は写らないので、写した先では新しい id になる。mh_cloud_backup_v1.deviceId は「この状態を書いた端末」の印として残し、
// いまの端末の id と違えば、その状態(版・印)は使わない(cloudStateIsMine)
const CLOUD_DEVICE_KEY = 'mhcloud_device_v1';
const cloudDeviceId = () => {
  const have = cloudSafeId(cloudLsGet(CLOUD_DEVICE_KEY));
  if (have) return have;
  const bytes = new Uint8Array(12);
  window.crypto.getRandomValues(bytes);
  const id = (Array.from(bytes, b => (b % 36).toString(36)).join('') + Date.now().toString(36)).slice(0, 32);
  cloudLsSet(CLOUD_DEVICE_KEY, id);
  return cloudSafeId(cloudLsGet(CLOUD_DEVICE_KEY)) || id;
};
// 中身の世代の印: 復元で中身が入れかわるたびに変わる(data/mhsave-backup.js の applyBackupRestore が、中身と一緒に書く)。
// 保存・復元は、版の記録を読んだ時の印を持って進み、待ったあとに印が変わっていたら、そこでやめる(送らない・記録を書かない)。
// 別の画面で復元したときにも効くよう、変数でなく端末に置く
const CLOUD_CONTENT_KEY = 'mhcloud_content_v1';
const cloudContentMark = () => cloudLsGet(CLOUD_CONTENT_KEY) || '';
// 状態がこの端末・この人の物か(写ってきた状態なら false)
const cloudStateIsMine = (state, session) => !!(state && session && state.userId === session.user_id && state.deviceId && state.deviceId === cloudDeviceId());

// ---- 送る前の控え(pending)を読む・足す・答え合わせする ----
// この端末・この人が書いた控えだけ(引き継ぎコードで写った先の端末は id が違うので、使わない)
const cloudMyPending = (state, session) => state.pending.filter(e => e.dev === cloudDeviceId() && e.path.startsWith(`${session.user_id}/`));
const cloudNotePending = (path, hash, base) => cloudWriteState({ pending: [...cloudReadState().pending, { path, hash, base, at: Date.now(), dev: cloudDeviceId() }] });
// 版 rev まで進んだと分かったあとに残す控え(それより前の版を見て送った物は、もう書かれることが無い)
const cloudPendingAfter = (rev) => cloudReadState().pending.filter(e => e.base !== null && e.base >= rev);
// クラウドの最新 cur が、控えの物(この端末が書いた版)なら、版を合わせて true。違えば何も合わせず false(今までどおり止めて選んでもらう)
//   置き場の名前・中身の印・版の並び(見ていた版の次)が全部そろったときだけ自分の版と言う。端末の id が同じだけでは言わない
//   (端末の保存を丸ごと写すと id は同じになる。写した先が控えも持っていたら、その版は写す前に送った物で、写した先の中身はその続き)
const cloudSettlePending = (session, cur) => {
  const mine = cloudMyPending(cloudReadState(), session);
  const hit = cur ? mine.find(e => e.path === cur.object_path && e.hash === cloudSafeHash(cur.hash) && Number(cur.rev) === (e.base || 0) + 1) : null;
  if (!hit) return false;
  const rev = Number(cur.rev);
  cloudWriteState({ userId: session.user_id, lastRev: rev, lastHash: hit.hash, lastAt: hit.at || Date.now(), conflictRev: null, deviceId: cloudDeviceId(), pending: cloudPendingAfter(rev) });
  return true;
};

// mh_cloud_restore_done_v1: { v:1, slot, rev, path, at }
const normalizeCloudRestoreDone = (value) => {
  const v = value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  if (!v) return null;
  const rev = cloudSafeRev(v.rev);
  const path = typeof v.path === 'string' && v.path.length <= 200 ? v.path : '';
  if (!rev || !path) return null;
  return { v: 1, slot: CLOUD_SAVE_SLOTS.includes(v.slot) ? v.slot : 'latest', rev, path, at: Number(v.at) || 0 };
};

// ---- 端末のセーブを集める(引き継ぎコードと同じ中身。mh_cloud_* は除く) ----
const cloudCollectLocal = () => {
  const data = {};
  try {
    const ls = window.localStorage;
    for (let i = 0; i < ls.length; i++) {
      const key = ls.key(i);
      if (key && key.startsWith('mh_') && !cloudIsOwnKey(key)) data[key] = ls.getItem(key);
    }
  } catch (_) {}
  // 秘伝のツール(別の公開ページ)の保存も一緒に預ける(引き継ぎのファイルと同じ。戻すかどうかは mhApplyBackupRestore が端末の秘伝を見て決める)
  try { if (typeof window.mhAddExtraBackupKeys === 'function') window.mhAddExtraBackupKeys(data); } catch (_) {}
  return data;
};

// 窓に出す要約(名前・Lv・マスモン数・ダイヤ)。どれも読めなければ「—」で出す
const cloudSummaryOf = (data) => {
  const read = (k) => { try { return data && typeof data[k] === 'string' ? JSON.parse(data[k]) : null; } catch (_) { return null; } };
  const name = read('mh_breeder_name');
  const xp = Number(read('mh_breeder_xp'));
  const mons = read('mh_masu_mons');
  const gold = Number(read('mh_gold'));
  const play = Number((read('mh_playtime_v1') || {}).totalMs);
  let lv = null;
  try { if (Number.isFinite(xp) && typeof levelInfo === 'function') lv = levelInfo(xp).level; } catch (_) { lv = null; }
  return {
    name: typeof name === 'string' ? name.slice(0, 12) : '',
    lv: Number.isFinite(Number(lv)) ? Math.floor(Number(lv)) : null,
    mons: Array.isArray(mons) ? mons.length : null,
    gold: Number.isFinite(gold) ? Math.floor(gold) : null,
    keys: data ? Object.keys(data).length : 0,
    // どちらが進んでいるかを見る値(2026-12-24)。前に預けた要約には無いので、比べるときは両方にある値だけを使う
    xp: Number.isFinite(xp) && xp > 0 ? Math.floor(xp) : null,
    play: Number.isFinite(play) && play > 0 ? Math.floor(play) : null,
  };
};
// 進んでいるのは 'cloud' / 'local' / ''(同じ・分からない・値どうしが食い違う)。遊んだ時間・経験値・ブリーダーLv のうち、両方にある値で見る。
// 保存した時刻では決めない(先に保存しただけで、進んでいるとは限らない)
const cloudAheadSide = (cloud, local) => {
  const num = (s, k) => (s && typeof s[k] === 'number' && Number.isFinite(s[k]) ? s[k] : null);
  const signs = ['play', 'xp', 'lv'].map(k => { const c = num(cloud, k), l = num(local, k); return c === null || l === null ? 0 : Math.sign(c - l); });
  if (signs.includes(1) && !signs.includes(-1)) return 'cloud';
  if (signs.includes(-1) && !signs.includes(1)) return 'local';
  return '';
};

const cloudSha256Hex = async (text) => {
  const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
};

const cloudStreamBytes = async (bytes, stream) => {
  const out = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
};

// 形: "MHC1" + 1バイト(1=gzip / 0=そのまま) + JSON(UTF-8)
const cloudEncode = async (data) => {
  const json = JSON.stringify(data);
  const raw = new TextEncoder().encode(json);
  let body = raw; let flag = 0;
  if (typeof CompressionStream === 'function') {
    try { body = await cloudStreamBytes(raw, new CompressionStream('gzip')); flag = 1; } catch (_) { body = raw; flag = 0; }
  }
  const head = new TextEncoder().encode(CLOUD_SAVE_MAGIC);
  const bytes = new Uint8Array(head.length + 1 + body.length);
  bytes.set(head, 0); bytes[head.length] = flag; bytes.set(body, head.length + 1);
  return { bytes, json, hash: await cloudSha256Hex(json) };
};
const cloudDecode = async (bytes) => {
  const head = new TextDecoder().decode(bytes.slice(0, 4));
  if (head !== CLOUD_SAVE_MAGIC) throw new Error('bad-magic');
  const flag = bytes[4];
  let body = bytes.slice(5);
  if (flag === 1) {
    if (typeof DecompressionStream !== 'function') throw new Error('no-decompress');
    body = await cloudStreamBytes(body, new DecompressionStream('gzip'));
  } else if (flag !== 0) throw new Error('bad-flag');
  const json = new TextDecoder().decode(body);
  const data = JSON.parse(json);
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('invalid-save');
  const keys = Object.keys(data).filter(k => k.startsWith('mh_') && !cloudIsOwnKey(k) && typeof data[k] === 'string');
  if (!keys.length) throw new Error('no-save-keys');
  return { data, keys, hash: await cloudSha256Hex(json) };
};

// ---- 通信(Bearer はログインの鍵) ----
const cloudRest = async (session, path, { method = 'GET', body, headers = {}, raw = false, timeoutMs = 30000 } = {}) => {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const h = { apikey: SUPABASE_KEY, Authorization: `Bearer ${session.access_token}`, ...headers };
    if (!raw && body !== undefined && !h['Content-Type']) h['Content-Type'] = 'application/json';
    const res = await fetch(`${SUPABASE_URL}${path}`, {
      method, headers: h, body: body === undefined ? undefined : (raw ? body : JSON.stringify(body)),
      signal: controller ? controller.signal : undefined,
    });
    return res;
  } catch (e) {
    return { ok: false, status: 0, json: async () => null, arrayBuffer: async () => new ArrayBuffer(0), error: (e && e.name) || 'network' };
  } finally {
    if (timer) clearTimeout(timer);
  }
};
const cloudJson = async (res) => { try { return await res.json(); } catch (_) { return null; } };

const cloudNewObjectPath = (uid, slot) => {
  const bytes = new Uint8Array(6);
  window.crypto.getRandomValues(bytes);
  return `${uid}/${slot}/${Date.now().toString(36)}-${Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')}.bin`;
};
const cloudUploadObject = async (session, path, bytes) => {
  const res = await cloudRest(session, `/storage/v1/object/${CLOUD_SAVE_BUCKET}/${path}`, {
    method: 'POST', body: bytes, raw: true, headers: { 'Content-Type': 'application/octet-stream', 'x-upsert': 'false' }, timeoutMs: 60000,
  });
  return res.ok;
};
const cloudDownloadObject = async (session, path) => {
  const res = await cloudRest(session, `/storage/v1/object/authenticated/${CLOUD_SAVE_BUCKET}/${path}`, { timeoutMs: 60000 });
  if (!res.ok) return null;
  return new Uint8Array(await res.arrayBuffer());
};
const cloudDeleteObjects = async (session, paths) => {
  const list = (paths || []).filter(p => typeof p === 'string' && p.startsWith(`${session.user_id}/`));
  if (!list.length) return true;
  const res = await cloudRest(session, `/storage/v1/object/${CLOUD_SAVE_BUCKET}`, { method: 'DELETE', body: { prefixes: list } });
  return res.ok;
};
const cloudListObjects = async (session, slot) => {
  const res = await cloudRest(session, `/storage/v1/object/list/${CLOUD_SAVE_BUCKET}`, {
    method: 'POST', body: { prefix: `${session.user_id}/${slot}`, limit: 100, offset: 0 },
  });
  const rows = res.ok ? await cloudJson(res) : null;
  return Array.isArray(rows) ? rows.map(r => r && typeof r.name === 'string' ? `${session.user_id}/${slot}/${r.name}` : '').filter(Boolean) : [];
};

const cloudPut = async (session, slot, expectedRev, objectPath, meta) => {
  const res = await cloudRest(session, '/rest/v1/rpc/cloud_save_put', {
    method: 'POST',
    body: {
      p_slot: slot, p_expected_rev: expectedRev, p_object_path: objectPath, p_device_id: meta.deviceId || null,
      p_last_played_at: new Date(meta.lastPlayedAt || Date.now()).toISOString(),
      p_size_bytes: meta.size, p_hash: meta.hash || null, p_summary: meta.summary || {},
    },
  });
  const json = await cloudJson(res);
  if (!res.ok || !json || typeof json !== 'object') {
    // 断られた(4xx)と分かるとき以外は、書けたのに返事だけ届かなかったかもしれない(unknown)
    const refused = res.status >= 400 && res.status < 500 && res.status !== 408;
    return { ok: false, reason: 'network', status: res.status, unknown: !refused };
  }
  return json;
};

// 3つの枠を読む → { latest, before_restore, not_chosen }(無い枠は null)
async function mhCloudReadSlots(session) {
  const res = await cloudRest(session, '/rest/v1/cloud_saves?select=slot,rev,object_path,saved_at,device_id,last_played_at,size_bytes,hash,summary');
  const rows = res.ok ? await cloudJson(res) : null;
  if (!Array.isArray(rows)) return null;
  const out = { latest: null, before_restore: null, not_chosen: null };
  // 表の決まり(RLS)で本人の行しか返らない。念のため、置き場所が本人のフォルダでない行は使わない
  rows.forEach(r => { if (r && CLOUD_SAVE_SLOTS.includes(r.slot) && String(r.object_path || '').startsWith(`${session.user_id}/`)) out[r.slot] = r; });
  return out;
}

// 表から指されなくなった中身を片づける(失敗してもよい)
const cloudPrune = async (session) => {
  try {
    const slots = await mhCloudReadSlots(session);
    if (!slots) return;
    // 送った答えがまだ分からない物(控え)も残す
    const keep = new Set([...CLOUD_SAVE_SLOTS.map(s => slots[s] && slots[s].object_path), ...cloudReadState().pending.map(e => e.path)].filter(Boolean));
    const all = [];
    for (const s of CLOUD_SAVE_SLOTS) all.push(...await cloudListObjects(session, s));
    await cloudDeleteObjects(session, all.filter(p => !keep.has(p)));
  } catch (_) {}
};

// 端末の IndexedDB に控える(localStorage の 5MB を食わない置き場。できなくても止めない)
const cloudIdbPut = (key, value) => new Promise((resolve) => {
  try {
    const idb = typeof window !== 'undefined' ? window.indexedDB : null;
    if (!idb) return resolve(false);
    const req = idb.open(CLOUD_IDB_NAME, 1);
    req.onupgradeneeded = () => { try { req.result.createObjectStore(CLOUD_IDB_STORE); } catch (_) {} };
    req.onerror = () => resolve(false);
    req.onsuccess = () => {
      try {
        const db = req.result;
        const tx = db.transaction(CLOUD_IDB_STORE, 'readwrite');
        tx.objectStore(CLOUD_IDB_STORE).put(value, key);
        tx.oncomplete = () => { db.close(); resolve(true); };
        tx.onerror = () => { db.close(); resolve(false); };
      } catch (_) { resolve(false); }
    };
  } catch (_) { resolve(false); }
});

// 端末の今を1つの枠へ預ける(控えの枠は比べずに上書き)。mark は expectedRev を読んだ時の中身の世代。変わっていたら 'content_changed' で終える
const cloudPutLocalTo = async (session, slot, expectedRev, mark) => {
  const changed = () => cloudContentMark() !== mark;
  if (changed()) return { ok: false, reason: 'content_changed' };
  const data = cloudCollectLocal();
  if (!Object.keys(data).length) return { ok: false, reason: 'empty' };
  const enc = await cloudEncode(data);
  const path = cloudNewObjectPath(session.user_id, slot);
  if (!(await cloudUploadObject(session, path, enc.bytes))) return { ok: false, reason: 'upload' };
  // 集めてから中身が入れかわった。まだ表には書いていないので、上げた物だけ片づけてやめる
  if (changed()) { await cloudDeleteObjects(session, [path]); return { ok: false, reason: 'content_changed' }; }
  // 書く前に控える。控えられなくても送る(そのときは、止まったら今までどおり選んでもらう)
  if (slot === 'latest') cloudNotePending(path, enc.hash, expectedRev);
  const put = await cloudPut(session, slot, expectedRev, path, {
    deviceId: cloudDeviceId(), size: enc.bytes.length, hash: enc.hash, summary: cloudSummaryOf(data),
  });
  // 答えを待つ間に入れかわった。書けたかどうかに関わらず、いまの中身の記録には何も書かない(上げた物も消さない)
  if (changed()) return { ok: false, reason: 'content_changed' };
  if (!put.ok) {
    // 書けたかどうか分からないときは中身を消さない(書けていたら、最新の版の中身が無くなる)。断られたときも、どの枠からも指されていないと確かめてから消す。
    // 残った物は、次に預けられたあとの片づけ(cloudPrune)で消える
    if (!put.unknown) {
      const slots = await mhCloudReadSlots(session);
      if (slots && !CLOUD_SAVE_SLOTS.some(s => slots[s] && slots[s].object_path === path)) await cloudDeleteObjects(session, [path]);
    }
    return changed() ? { ok: false, reason: 'content_changed' } : { ...put, ok: false };
  }
  return { ok: true, rev: put.rev, hash: enc.hash, path, size: enc.bytes.length, data };
};

// いま預ける(手動・自動の両方がここを通る)。食い違ったら書かずに { ok:false, reason:'conflict', cloud, local } を返す
// ミハリの指摘1(2026-12-11): 「いま預ける」と自動が同時に走ると、同じ版を見て2本書き、後の1本が自分の書いた版と食い違って
//   止まりが誤って出ていた → 走っている間は同じ結果を返す(1本にまとめる)。さらに、食い違いの相手がこの端末自身の書いた版なら止まりにしない
let cloudBackupInflight = null;
function mhCloudBackupNow() {
  if (cloudBackupInflight) return cloudBackupInflight;
  cloudBackupInflight = cloudBackupNowOnce().finally(() => { cloudBackupInflight = null; });
  return cloudBackupInflight;
}
async function cloudBackupNowOnce(again = false) {
  const session = await mhCloudGetSession();
  if (!session) return { ok: false, reason: 'not_signed_in' };
  let slots0 = null;
  // 前に送った版の答えを受け取れずに終わっていたら、先に答え合わせをする(次の控えを足す前に)
  if (cloudMyPending(cloudReadState(), session).length) {
    slots0 = await mhCloudReadSlots(session);
    if (!slots0) return { ok: false, reason: 'network' };
    if (cloudSettlePending(session, slots0.latest) && (await cloudLocalHash()) === cloudReadState().lastHash) {
      return { ok: true, rev: Number(slots0.latest.rev), size: slots0.latest.size_bytes, at: Date.now(), same: true };
    }
  }
  // 版の記録と中身の世代は、続けて(待たずに)読む
  const state = cloudReadState();
  const mark = cloudContentMark();
  const expected = cloudStateIsMine(state, session) ? state.lastRev : null;
  // ミハリの案(2026-12-11): 版が合っていても、クラウドの中身の印が「この端末が最後に預けた・戻した印」と違えば上から書かない
  if (expected !== null) {
    const pre = slots0 || await mhCloudReadSlots(session);
    if (!pre) return { ok: false, reason: 'network' };
    if (cloudContentMark() !== mark) return { ok: false, reason: 'content_changed' };
    const cur0 = pre.latest;
    if (cur0 && Number(cur0.rev) === expected && cloudSafeHash(cur0.hash) !== state.lastHash) {
      cloudWriteState({ conflictRev: Number(cur0.rev) });
      return { ok: false, reason: 'conflict', cloud: cur0, local: cloudSummaryOf(cloudCollectLocal()) };
    }
  }
  const r = await cloudPutLocalTo(session, 'latest', expected, mark);
  if (!r.ok && r.reason === 'conflict') {
    const slots = await mhCloudReadSlots(session);
    if (cloudContentMark() !== mark) return { ok: false, reason: 'content_changed' };
    const cur = slots && slots.latest;
    // 前に送った物が、いま遅れて書かれた・同じ物が二度届いた。自分の版なので、版を合わせて1回だけ送り直す
    if (!again && cloudSettlePending(session, cur)) return cloudBackupNowOnce(true);
    const mine = cur && cloudSafeId(cur.device_id) && cloudSafeId(cur.device_id) === cloudDeviceId() && cloudStateIsMine(cloudReadState(), session);
    // 控えが無くても、この端末の版で中身が同じなら版を合わせるだけ。
    // 中身が違うときは書き直さない(ミハリの再確認・2026-12-11): 端末の保存領域を丸ごと移すと、端末の id も状態も同じになり、
    // 「この端末の版」に見えても実は別の端末の版のことがある。そのときは下の止まりへ回し、選ぶ窓で決めてもらう
    const localHash = mine ? await cloudLocalHash() : '';
    if (cloudContentMark() !== mark) return { ok: false, reason: 'content_changed' };
    if (mine && cloudSafeHash(cur.hash) && cur.hash === localHash) {
      cloudWriteState({ userId: session.user_id, lastRev: Number(cur.rev), lastHash: localHash, lastAt: Date.now(), conflictRev: null, deviceId: cloudDeviceId(), pending: cloudPendingAfter(Number(cur.rev)) });
      return { ok: true, rev: Number(cur.rev), size: cur.size_bytes, at: Date.now(), same: true };
    }
    // ほかの端末の版。読み取りに失敗して相手が分からなくても、止まりの印は必ず残す(黙って上書きしない)
    //   相手が分かったときは、もう書かれることの無い控えを捨てる。分からないときは残し、次の区切りで答え合わせをする
    cloudWriteState({ conflictRev: cur ? Number(cur.rev) : (Number(expected) || 0) + 1, ...(cur ? { pending: cloudPendingAfter(Number(cur.rev)) } : {}) });
    return { ok: false, reason: 'conflict', cloud: cur || null, local: cloudSummaryOf(cloudCollectLocal()) };
  }
  if (r.ok) {
    cloudWriteState({ userId: session.user_id, lastRev: r.rev, lastHash: r.hash, lastAt: Date.now(), conflictRev: null, deviceId: cloudDeviceId(), pending: cloudPendingAfter(r.rev) });
    cloudPrune(session);
    return { ok: true, rev: r.rev, size: r.size, at: Date.now() };
  }
  return r;
}

// クラウドの1つの枠で戻す。戻す前に端末の今を backupSlot('before_restore' か 'not_chosen')へ預ける(できなければ戻さない)
// 成功したら { ok:true, reload:true }。呼んだ側が開き直す
async function mhCloudRestore(fromSlot = 'latest', backupSlot = 'before_restore') {
  if (!CLOUD_SAVE_SLOTS.includes(fromSlot) || !['before_restore', 'not_chosen'].includes(backupSlot) || fromSlot === backupSlot) return { ok: false, reason: 'bad_slot' };
  if (typeof window.mhApplyBackupRestore !== 'function') return { ok: false, reason: 'no_restore' };
  const session = await mhCloudGetSession();
  if (!session) return { ok: false, reason: 'not_signed_in' };
  const slots = await mhCloudReadSlots(session);
  const row = slots && slots[fromSlot];
  if (!row) return { ok: false, reason: 'no_cloud' };
  // 答え合わせは中身が入れかわる前に済ませる(入れかわったあとの中身は、送った版の続きではない)
  cloudSettlePending(session, slots.latest);
  const mark = cloudContentMark();
  const done = normalizeCloudRestoreDone(cloudParse(cloudLsGet(CLOUD_RESTORE_DONE_KEY)));
  // 控え(選ばなかった方・復元する前)は、本人が選んで何度でも戻せる(2026-12-22 総点検8番)
  if (fromSlot === 'latest' && done && done.path === row.object_path && done.rev === Number(row.rev)) return { ok: false, reason: 'already' };

  // 先に中身を落として確かめる(壊れていたら、控えも取らずに何もしない)
  const bytes = await cloudDownloadObject(session, row.object_path);
  if (!bytes) return { ok: false, reason: 'download' };
  let decoded;
  try { decoded = await cloudDecode(bytes); } catch (_) { return { ok: false, reason: 'broken' }; }
  if (row.hash && decoded.hash !== row.hash) return { ok: false, reason: 'broken' };

  // 端末の今を控える: ① クラウド(必須) ② IndexedDB(できれば)
  const local = cloudCollectLocal();
  if (Object.keys(local).length) {
    const kept = await cloudPutLocalTo(session, backupSlot, null, mark);
    if (!kept.ok) return { ok: false, reason: kept.reason === 'content_changed' ? 'content_changed' : 'keep_failed' };
    await cloudIdbPut(backupSlot, { at: Date.now(), data: local });
  }

  // 戻す(既存の口)。mh_cloud_* は戻さない
  if (cloudContentMark() !== mark) return { ok: false, reason: 'content_changed' };
  const before = cloudReadState();
  let applied;
  try { applied = window.mhApplyBackupRestore(decoded.data, decoded.keys); } catch (e) { return { ok: false, reason: e && e.code === 'storage-full' ? 'device_full' : 'apply_failed' }; }
  cloudLsSet(CLOUD_RESTORE_DONE_KEY, JSON.stringify({ v: 1, slot: fromSlot, rev: Number(row.rev), path: row.object_path, at: Date.now() }));
  if (fromSlot === 'latest') cloudWriteState({ userId: session.user_id, lastRev: Number(row.rev), lastHash: cloudSafeHash(row.hash) || decoded.hash, lastAt: Date.now(), conflictRev: null, deviceId: cloudDeviceId(), pending: [] });
  // 控えから戻したとき: いまの中身は控えの枠へ預けてあるので、見ていた版はそのまま使う
  else cloudWriteState({ lastRev: before.lastRev, lastHash: before.lastHash, pending: [] });
  cloudPrune(session);
  return { ok: true, reload: true, applied };
}

// 食い違いで「この端末」を選んだ: クラウドの最新を「選ばなかった方」へ移し、端末の今を最新にする
async function mhCloudKeepLocal() {
  const mark = cloudContentMark();
  const session = await mhCloudGetSession();
  if (!session) return { ok: false, reason: 'not_signed_in' };
  const slots = await mhCloudReadSlots(session);
  const cur = slots && slots.latest;
  if (cloudContentMark() !== mark) return { ok: false, reason: 'content_changed' };
  // 前に「この端末」を選んだ分が、返事だけ届かずに書けていた。クラウドの最新はもう自分の版なので、控えへ移さず続きを預ける
  //   (移すと、選ばなかった方に残した別の端末のデータが消える)
  if (cur && cloudSettlePending(session, cur)) return mhCloudBackupNow();
  if (cur) {
    const moved = await cloudPut(session, 'not_chosen', null, cur.object_path, {
      deviceId: cloudSafeId(cur.device_id), size: cur.size_bytes, hash: cloudSafeHash(cur.hash), summary: cur.summary || {},
      lastPlayedAt: Date.parse(cur.last_played_at) || Date.now(),
    });
    if (!moved.ok) return { ok: false, reason: 'keep_failed' };
  }
  const r = await cloudPutLocalTo(session, 'latest', cur ? Number(cur.rev) : null, mark);
  if (!r.ok) return r;
  cloudWriteState({ userId: session.user_id, lastRev: r.rev, lastHash: r.hash, lastAt: Date.now(), conflictRev: null, deviceId: cloudDeviceId(), pending: cloudPendingAfter(r.rev) });
  cloudPrune(session);
  return { ok: true, rev: r.rev };
}

// 預けた物を全部消す(プライバシーの一文の「消せます」)。表の行は関数で、中身は自分のフォルダから
async function mhCloudForget() {
  const session = await mhCloudGetSession();
  if (!session) return { ok: false, reason: 'not_signed_in' };
  const res = await cloudRest(session, '/rest/v1/rpc/cloud_save_forget', { method: 'POST', body: {} });
  const json = res.ok ? await cloudJson(res) : null;
  if (!json || !json.ok) return { ok: false, reason: 'network' };
  const all = [];
  for (const s of CLOUD_SAVE_SLOTS) all.push(...await cloudListObjects(session, s));
  await cloudDeleteObjects(session, all);
  cloudWriteState({ userId: '', lastRev: null, lastHash: '', lastAt: 0, conflictRev: null, pending: [] });
  return { ok: true };
}

const cloudSaveReasonText = (reason) => ({
  not_signed_in: '連携していません',
  empty: '保存するデータがありません',
  upload: '保存できませんでした。通信を確かめてください',
  network: '通信できませんでした',
  conflict: '別の端末のデータがあります',
  no_cloud: 'クラウドにデータがありません',
  already: 'このデータはもう復元してあります',
  download: 'クラウドから受け取れませんでした',
  broken: 'クラウドのデータが読めませんでした',
  keep_failed: 'いまのデータを控えられなかったので、復元をやめました',
  apply_failed: '復元できませんでした',
  device_full: '端末の空きが足りないので、復元できませんでした。データは変わっていません',
  no_restore: '復元の仕組みが読み込めていません',
  bad_slot: '枠の名前がちがいます',
  content_changed: 'データが入れかわったので、やめました',
}[reason] || '失敗しました');

// ===== 段3: 区切りごとに自動で預ける(2026-12-11 r1211-014) =====
// 社長の決め: 遊びが終わったとき(HOME に戻ったとき)・アプリを裏に回したとき。続けて送らないよう 90 秒あける。
// 90 秒の内に次の区切りが来たら、待ちが明けたときに1回だけ送る。中身が変わっていなければ送らない。
// つないでいない・自動が切・食い違いで止めている(conflictRev)ときは何もしない。失敗しても遊びは止めない(次の区切りで)
const CLOUD_AUTO_GAP_MS = 90 * 1000;
const cloudAuto = { running: false, timer: null, lastResult: null, settledAt: 0 };
// 止まりの印が立っていても、答えの分からない控えが残っていれば、90 秒に1回までクラウドの最新を見る。
// 自分の版だと確かに分かったときだけ印がほどける(ほどけたら true)。書くことはしない
const cloudTryUnlock = async () => {
  const session = cloudReadSession();
  if (!session || !cloudMyPending(cloudReadState(), session).length || Date.now() - cloudAuto.settledAt < CLOUD_AUTO_GAP_MS) return false;
  cloudAuto.settledAt = Date.now();
  const s = await mhCloudGetSession();
  const slots = s ? await mhCloudReadSlots(s) : null;
  return !!slots && cloudSettlePending(s, slots.latest);
};

// いまの中身の印(預けたときの hash と同じ作り)
const cloudLocalHash = async () => cloudSha256Hex(JSON.stringify(cloudCollectLocal()));

// 端末の大事な保存が読めないまま始めた時(25-storage.jsx)。自動の保存を止め、「どちらのデータで遊びますか」の帯で選んでもらう。
// 版と印も外し、「いま保存する」でも選ぶ窓へ進ませる。連携が外れていても、前に預けた記録があれば印を付ける(つなぎ直した時のため)
const cloudHoldAuto = () => {
  const state = cloudReadState();
  if (!cloudReadSession() && !state.lastRev) return;
  cloudWriteState({ conflictRev: state.conflictRev || state.lastRev || 1, lastRev: null, lastHash: '', pending: [] });
};

async function mhCloudAutoBackup(reason = '') {
  try {
    if (typeof unreadableSaveNames === 'function' && unreadableSaveNames().length) return { ok: false, reason: 'unreadable' };
    if (typeof window === 'undefined' || cloudAuto.running) return { ok: false, reason: 'busy' };
    let state = cloudReadState();
    if (!state.auto) return { ok: false, reason: 'auto_off' };
    if (state.conflictRev) {
      cloudAuto.running = true;
      try { if (!(await cloudTryUnlock())) return { ok: false, reason: 'conflict_wait' }; } finally { cloudAuto.running = false; }
      state = cloudReadState();
    }
    if (!cloudReadSession()) return { ok: false, reason: 'not_signed_in' };
    const wait = state.lastAt + CLOUD_AUTO_GAP_MS - Date.now();
    if (wait > 0) {
      // 待ちが明けたら1回だけ(裏に回したときは時計が止まることがある。そのときは次の区切りで)
      if (!cloudAuto.timer) cloudAuto.timer = setTimeout(() => { cloudAuto.timer = null; mhCloudAutoBackup('after_wait'); }, wait + 500);
      return { ok: false, reason: 'wait' };
    }
    cloudAuto.running = true;
    try {
      // 中身の印が取れない(読み取りの失敗)ときも、送り直しの予約へ回す
      if (state.lastHash && cloudStateIsMine(state, cloudReadSession()) && (await cloudLocalHash()) === state.lastHash) {
        return (cloudAuto.lastResult = { ok: false, reason: 'same' });
      }
      const r = await mhCloudBackupNow();
      cloudAuto.lastResult = { ...r, by: reason, at: Date.now() };
      if (!r.ok && r.reason !== 'conflict') {
        // 失敗も 90 秒あける(通信を続けて叩かない)。ミハリの指摘2: 次の区切りを待たず、明けたら1回だけ送り直す
        cloudWriteState({ lastAt: Date.now() });
        if (!cloudAuto.timer && r.reason !== 'not_signed_in') cloudAuto.timer = setTimeout(() => { cloudAuto.timer = null; mhCloudAutoBackup('retry'); }, CLOUD_AUTO_GAP_MS + 500);
      }
      try { window.dispatchEvent(new CustomEvent('mh-cloud-auto', { detail: { ok: r.ok, reason: r.reason || '' } })); } catch (_) {}
      return r;
    } finally { cloudAuto.running = false; }
  } catch (_) {
    cloudAuto.running = false;
    try { if (!cloudAuto.timer) cloudAuto.timer = setTimeout(() => { cloudAuto.timer = null; mhCloudAutoBackup('retry'); }, CLOUD_AUTO_GAP_MS + 500); } catch (__) {}
    return { ok: false, reason: 'error' };
  }
}

// 自動の入/切(窓のランプ)
const mhCloudSetAuto = (on) => cloudWriteState({ auto: !!on });

// アプリを裏に回したとき(iPhone は pagehide も)
try {
  if (typeof document !== 'undefined' && typeof window !== 'undefined' && !window.__mhCloudAutoHook) {
    window.__mhCloudAutoHook = true;
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') mhCloudAutoBackup('hidden'); });
    window.addEventListener('pagehide', () => mhCloudAutoBackup('pagehide'));
  }
} catch (_) {}
