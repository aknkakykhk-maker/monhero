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

// mh_cloud_backup_v1: { v:1, deviceId, userId, lastRev, lastHash, lastAt, auto, conflictRev }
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
// 状態がこの端末・この人の物か(写ってきた状態なら false)
const cloudStateIsMine = (state, session) => !!(state && session && state.userId === session.user_id && state.deviceId && state.deviceId === cloudDeviceId());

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
  // あつ～るの保存も一緒に預ける(引き継ぎのファイルと同じ。戻すときは mhApplyBackupRestore がセーブにあれば書き戻す)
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
  let lv = null;
  try { if (Number.isFinite(xp) && typeof levelInfo === 'function') lv = levelInfo(xp).level; } catch (_) { lv = null; }
  return {
    name: typeof name === 'string' ? name.slice(0, 12) : '',
    lv: Number.isFinite(Number(lv)) ? Math.floor(Number(lv)) : null,
    mons: Array.isArray(mons) ? mons.length : null,
    gold: Number.isFinite(gold) ? Math.floor(gold) : null,
    keys: data ? Object.keys(data).length : 0,
  };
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
  if (!res.ok || !json || typeof json !== 'object') return { ok: false, reason: 'network', status: res.status };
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
    const keep = new Set(CLOUD_SAVE_SLOTS.map(s => slots[s] && slots[s].object_path).filter(Boolean));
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

// 端末の今を1つの枠へ預ける(控えの枠は比べずに上書き)
const cloudPutLocalTo = async (session, slot, expectedRev) => {
  const data = cloudCollectLocal();
  if (!Object.keys(data).length) return { ok: false, reason: 'empty' };
  const enc = await cloudEncode(data);
  const path = cloudNewObjectPath(session.user_id, slot);
  if (!(await cloudUploadObject(session, path, enc.bytes))) return { ok: false, reason: 'upload' };
  const put = await cloudPut(session, slot, expectedRev, path, {
    deviceId: cloudDeviceId(), size: enc.bytes.length, hash: enc.hash, summary: cloudSummaryOf(data),
  });
  if (!put.ok) { await cloudDeleteObjects(session, [path]); return { ...put, ok: false }; }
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
async function cloudBackupNowOnce() {
  const session = await mhCloudGetSession();
  if (!session) return { ok: false, reason: 'not_signed_in' };
  const state = cloudReadState();
  const expected = cloudStateIsMine(state, session) ? state.lastRev : null;
  // ミハリの案(2026-12-11): 版が合っていても、クラウドの中身の印が「この端末が最後に預けた・戻した印」と違えば上から書かない
  if (expected !== null) {
    const pre = await mhCloudReadSlots(session);
    if (!pre) return { ok: false, reason: 'network' };
    const cur0 = pre.latest;
    if (cur0 && Number(cur0.rev) === expected && cloudSafeHash(cur0.hash) !== state.lastHash) {
      cloudWriteState({ conflictRev: Number(cur0.rev) });
      return { ok: false, reason: 'conflict', cloud: cur0, local: cloudSummaryOf(cloudCollectLocal()) };
    }
  }
  let r = await cloudPutLocalTo(session, 'latest', expected);
  if (!r.ok && r.reason === 'conflict') {
    const slots = await mhCloudReadSlots(session);
    const cur = slots && slots.latest;
    const mine = cur && cloudSafeId(cur.device_id) && cloudSafeId(cur.device_id) === cloudDeviceId() && cloudStateIsMine(cloudReadState(), session);
    // この端末が書いた版(控えを書けずに終わった・別のタブ)で、中身が同じなら版を合わせるだけ。
    // 中身が違うときは書き直さない(ミハリの再確認・2026-12-11): 端末の保存領域を丸ごと移すと、端末の id も状態も同じになり、
    // 「この端末の版」に見えても実は別の端末の版のことがある。そのときは下の止まりへ回し、選ぶ窓で決めてもらう
    const localHash = mine ? await cloudSha256Hex(JSON.stringify(cloudCollectLocal())) : '';
    if (mine && cloudSafeHash(cur.hash) && cur.hash === localHash) {
      cloudWriteState({ userId: session.user_id, lastRev: Number(cur.rev), lastHash: localHash, lastAt: Date.now(), conflictRev: null, deviceId: cloudDeviceId() });
      return { ok: true, rev: Number(cur.rev), size: cur.size_bytes, at: Date.now(), same: true };
    } else {
      // ほかの端末の版。読み取りに失敗して相手が分からなくても、止まりの印は必ず残す(黙って上書きしない)
      cloudWriteState({ conflictRev: cur ? Number(cur.rev) : (Number(expected) || 0) + 1 });
      return { ok: false, reason: 'conflict', cloud: cur || null, local: cloudSummaryOf(cloudCollectLocal()) };
    }
  }
  if (r.ok) {
    cloudWriteState({ userId: session.user_id, lastRev: r.rev, lastHash: r.hash, lastAt: Date.now(), conflictRev: null, deviceId: cloudDeviceId() });
    cloudPrune(session);
    return { ok: true, rev: r.rev, size: r.size, at: Date.now() };
  }
  if (r.reason === 'conflict') {
    // 書き直しの間にほかの端末が書いた
    const slots = await mhCloudReadSlots(session);
    cloudWriteState({ conflictRev: slots && slots.latest ? Number(slots.latest.rev) : (Number(expected) || 0) + 1 });
    return { ok: false, reason: 'conflict', cloud: slots && slots.latest, local: cloudSummaryOf(cloudCollectLocal()) };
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
    const kept = await cloudPutLocalTo(session, backupSlot, null);
    if (!kept.ok) return { ok: false, reason: 'keep_failed' };
    await cloudIdbPut(backupSlot, { at: Date.now(), data: local });
  }

  // 戻す(既存の口)。mh_cloud_* は戻さない
  let applied;
  try { applied = window.mhApplyBackupRestore(decoded.data, decoded.keys); } catch (e) { return { ok: false, reason: e && e.code === 'storage-full' ? 'device_full' : 'apply_failed' }; }
  cloudLsSet(CLOUD_RESTORE_DONE_KEY, JSON.stringify({ v: 1, slot: fromSlot, rev: Number(row.rev), path: row.object_path, at: Date.now() }));
  if (fromSlot === 'latest') cloudWriteState({ userId: session.user_id, lastRev: Number(row.rev), lastHash: cloudSafeHash(row.hash) || decoded.hash, lastAt: Date.now(), conflictRev: null, deviceId: cloudDeviceId() });
  cloudPrune(session);
  return { ok: true, reload: true, applied };
}

// 食い違いで「この端末」を選んだ: クラウドの最新を「選ばなかった方」へ移し、端末の今を最新にする
async function mhCloudKeepLocal() {
  const session = await mhCloudGetSession();
  if (!session) return { ok: false, reason: 'not_signed_in' };
  const slots = await mhCloudReadSlots(session);
  const cur = slots && slots.latest;
  if (cur) {
    const moved = await cloudPut(session, 'not_chosen', null, cur.object_path, {
      deviceId: cloudSafeId(cur.device_id), size: cur.size_bytes, hash: cloudSafeHash(cur.hash), summary: cur.summary || {},
      lastPlayedAt: Date.parse(cur.last_played_at) || Date.now(),
    });
    if (!moved.ok) return { ok: false, reason: 'keep_failed' };
  }
  const r = await cloudPutLocalTo(session, 'latest', cur ? Number(cur.rev) : null);
  if (!r.ok) return r;
  cloudWriteState({ userId: session.user_id, lastRev: r.rev, lastHash: r.hash, lastAt: Date.now(), conflictRev: null, deviceId: cloudDeviceId() });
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
  cloudWriteState({ userId: '', lastRev: null, lastHash: '', lastAt: 0, conflictRev: null });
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
}[reason] || '失敗しました');

// ===== 段3: 区切りごとに自動で預ける(2026-12-11 r1211-014) =====
// 社長の決め: 遊びが終わったとき(HOME に戻ったとき)・アプリを裏に回したとき。続けて送らないよう 90 秒あける。
// 90 秒の内に次の区切りが来たら、待ちが明けたときに1回だけ送る。中身が変わっていなければ送らない。
// つないでいない・自動が切・食い違いで止めている(conflictRev)ときは何もしない。失敗しても遊びは止めない(次の区切りで)
const CLOUD_AUTO_GAP_MS = 90 * 1000;
const cloudAuto = { running: false, timer: null, lastResult: null };

// いまの中身の印(預けたときの hash と同じ作り)
const cloudLocalHash = async () => cloudSha256Hex(JSON.stringify(cloudCollectLocal()));

async function mhCloudAutoBackup(reason = '') {
  try {
    if (typeof window === 'undefined' || cloudAuto.running) return { ok: false, reason: 'busy' };
    const state = cloudReadState();
    if (!state.auto) return { ok: false, reason: 'auto_off' };
    if (state.conflictRev) return { ok: false, reason: 'conflict_wait' };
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
