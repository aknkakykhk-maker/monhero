const CLOUD_AUTH_KEY = 'mhcloud_auth_v1';
const CLOUD_PKCE_KEY = 'mhcloud_pkce_v1';
const CLOUD_PKCE_TTL_MS = 15 * 60 * 1000;
const CLOUD_AUTH_PROVIDERS = Object.freeze({
  google: 'google',
  x: 'x'
});
const CLOUD_AUTH_PROVIDER_LABEL = Object.freeze({
  google: 'Google',
  x: 'X'
});
const cloudLsGet = key => {
  try {
    return window.localStorage.getItem(key);
  } catch (_) {
    return null;
  }
};
const cloudLsSet = (key, value) => {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch (_) {
    return false;
  }
};
const cloudLsDel = key => {
  try {
    window.localStorage.removeItem(key);
  } catch (_) {}
};
const cloudParse = raw => {
  try {
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
};
const cloudB64Url = bytes => {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const cloudRandomVerifier = () => {
  const bytes = new Uint8Array(48);
  window.crypto.getRandomValues(bytes);
  return cloudB64Url(bytes);
};
const cloudPkceChallenge = async verifier => {
  const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return cloudB64Url(new Uint8Array(digest));
};
const CLOUD_AUTH_ENTRY_URL = 'https://aknkakykhk-maker.github.io/monhero/monster-hero/';
const cloudAuthRedirectUrl = () => {
  try {
    const origin = window.location.origin;
    const dir = String(window.location.pathname || '/').replace(/[^/]*$/, '');
    const here = origin + dir;
    if (CLOUD_AUTH_ENTRY_URL.startsWith(origin + '/')) return CLOUD_AUTH_ENTRY_URL;
    return here;
  } catch (_) {
    return '';
  }
};
const cloudAuthStandalone = () => {
  try {
    if (window.navigator && window.navigator.standalone === true) return true;
    return !!(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  } catch (_) {
    return false;
  }
};
const CLOUD_HANDOFF_PARAM = 'mhh';
const cloudSafeNonce = v => typeof v === 'string' && /^[A-Za-z0-9_-]{32,64}$/.test(v) ? v : '';
const cloudAuthInAppBrowser = () => {
  try {
    return /\bLine\/|Instagram|FBAN|FBAV|FB_IAB|MicroMessenger/i.test(navigator.userAgent || '');
  } catch (_) {
    return false;
  }
};
const normalizeCloudSession = value => {
  if (!value || typeof value !== 'object') return null;
  const access = typeof value.access_token === 'string' ? value.access_token : '';
  const refresh = typeof value.refresh_token === 'string' ? value.refresh_token : '';
  const userId = typeof value.user_id === 'string' && /^[0-9a-f-]{36}$/i.test(value.user_id) ? value.user_id : '';
  const expiresAt = Number(value.expires_at);
  if (!access || !refresh || !userId || !Number.isFinite(expiresAt)) return null;
  const providers = Array.isArray(value.providers) ? value.providers.filter(p => typeof p === 'string').slice(0, 4) : [];
  return {
    v: 1,
    access_token: access,
    refresh_token: refresh,
    expires_at: expiresAt,
    user_id: userId,
    providers,
    at: Number.isFinite(Number(value.at)) ? Number(value.at) : 0
  };
};
const cloudSessionFromToken = body => {
  if (!body || typeof body !== 'object') return null;
  const user = body.user && typeof body.user === 'object' ? body.user : {};
  const expiresIn = Number(body.expires_in);
  const expiresAt = Number.isFinite(Number(body.expires_at)) ? Number(body.expires_at) : Math.floor(Date.now() / 1000) + (Number.isFinite(expiresIn) ? expiresIn : 3600);
  const providers = Array.isArray(user.identities) ? user.identities.map(i => i && i.provider).filter(p => typeof p === 'string') : user.app_metadata && Array.isArray(user.app_metadata.providers) ? user.app_metadata.providers : [];
  return normalizeCloudSession({
    access_token: body.access_token,
    refresh_token: body.refresh_token,
    expires_at: expiresAt,
    user_id: user.id,
    providers,
    at: Date.now()
  });
};
const cloudReadSession = () => normalizeCloudSession(cloudParse(cloudLsGet(CLOUD_AUTH_KEY)));
const cloudWriteSession = session => {
  const s = normalizeCloudSession(session);
  if (!s) {
    cloudLsDel(CLOUD_AUTH_KEY);
    return null;
  }
  cloudLsSet(CLOUD_AUTH_KEY, JSON.stringify(s));
  return s;
};
const cloudAuthFetch = async (path, {
  method = 'POST',
  body,
  token,
  timeoutMs = 15000
} = {}) => {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const headers = {
      apikey: SUPABASE_KEY,
      'Content-Type': 'application/json'
    };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${SUPABASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller ? controller.signal : undefined
    });
    let json = null;
    try {
      json = await res.json();
    } catch (_) {}
    return {
      ok: res.ok,
      status: res.status,
      json
    };
  } catch (e) {
    return {
      ok: false,
      status: 0,
      json: null,
      error: e && e.name || 'network'
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
};
async function mhCloudSignIn(provider) {
  const name = CLOUD_AUTH_PROVIDERS[provider];
  if (!name) return {
    ok: false,
    reason: 'bad_provider'
  };
  if (cloudAuthInAppBrowser()) return {
    ok: false,
    reason: 'in_app_browser'
  };
  if (!(window.crypto && window.crypto.subtle && window.crypto.getRandomValues)) return {
    ok: false,
    reason: 'no_crypto'
  };
  const redirect = cloudAuthRedirectUrl();
  if (!redirect) return {
    ok: false,
    reason: 'no_redirect'
  };
  const verifier = cloudRandomVerifier();
  const challenge = await cloudPkceChallenge(verifier);
  const nonce = cloudAuthStandalone() ? cloudRandomVerifier().slice(0, 40) : '';
  if (!cloudLsSet(CLOUD_PKCE_KEY, JSON.stringify({
    v: 1,
    verifier,
    provider,
    at: Date.now(),
    nonce
  }))) return {
    ok: false,
    reason: 'storage'
  };
  const redirectTo = nonce ? `${redirect}?${CLOUD_HANDOFF_PARAM}=${nonce}` : redirect;
  const q = new URLSearchParams({
    provider: name,
    redirect_to: redirectTo,
    code_challenge: challenge,
    code_challenge_method: 's256'
  });
  window.location.assign(`${SUPABASE_URL}/auth/v1/authorize?${q.toString()}`);
  return {
    ok: true
  };
}
async function mhCloudHandleRedirect() {
  let params;
  try {
    params = new URLSearchParams(window.location.search);
  } catch (_) {
    return null;
  }
  const pending = cloudParse(cloudLsGet(CLOUD_PKCE_KEY));
  const code = params.get('code');
  const err = params.get('error_description') || params.get('error');
  const handoff = cloudSafeNonce(params.get(CLOUD_HANDOFF_PARAM));
  if (handoff && code && !(pending && pending.nonce === handoff)) {
    cloudAuthCleanUrl();
    const put = await cloudAuthFetch('/rest/v1/rpc/cloud_handoff_put', {
      body: {
        p_nonce: handoff,
        p_code: code
      }
    });
    const sent = !!(put.ok && put.json && put.json.ok);
    cloudAuthShowHandoffNote(sent);
    return {
      ok: false,
      reason: sent ? 'handoff_sent' : 'handoff_failed',
      handoff: true
    };
  }
  if (!pending || typeof pending.verifier !== 'string') return null;
  if (!code && !err) {
    if (!(Number(pending.at) > Date.now() - CLOUD_PKCE_TTL_MS)) cloudLsDel(CLOUD_PKCE_KEY);
    return null;
  }
  cloudAuthCleanUrl();
  cloudLsDel(CLOUD_PKCE_KEY);
  if (err || !(Number(pending.at) > Date.now() - CLOUD_PKCE_TTL_MS)) {
    return {
      ok: false,
      reason: err ? 'provider_error' : 'expired',
      detail: err ? String(err).slice(0, 160) : ''
    };
  }
  const res = await cloudAuthFetch('/auth/v1/token?grant_type=pkce', {
    body: {
      auth_code: code,
      code_verifier: pending.verifier
    }
  });
  const session = res.ok ? cloudSessionFromToken(res.json) : null;
  if (!session) return {
    ok: false,
    reason: 'exchange_failed',
    status: res.status
  };
  cloudWriteSession(session);
  return {
    ok: true,
    provider: pending.provider
  };
}
function cloudAuthCleanUrl() {
  try {
    const url = new URL(window.location.href);
    ['code', 'error', 'error_code', 'error_description', 'state', CLOUD_HANDOFF_PARAM].forEach(k => url.searchParams.delete(k));
    window.history.replaceState(window.history.state, '', url.pathname + (url.search || '') + url.hash);
  } catch (_) {}
}
function cloudAuthShowHandoffNote(sent) {
  try {
    const show = () => {
      if (document.querySelector('[data-cloud-handoff-note]')) return;
      const box = document.createElement('div');
      box.setAttribute('data-cloud-handoff-note', sent ? 'sent' : 'failed');
      box.setAttribute('role', 'alert');
      box.style.cssText = 'position:fixed;left:12px;right:12px;top:calc(12px + env(safe-area-inset-top));z-index:2147483647;' + 'background:#15213a;border:2px solid #fde047;border-radius:16px;padding:12px;color:#edf2fa;font-weight:900;' + 'font-size:16px;line-height:1.4;word-break:auto-phrase;box-shadow:0 8px 28px rgba(0,0,0,.6)';
      const title = document.createElement('div');
      title.textContent = sent ? 'ログインできました' : 'ログインを渡せませんでした';
      const body = document.createElement('div');
      body.style.cssText = 'margin-top:4px;font-size:13px;font-weight:700;color:#b4c1d5';
      body.textContent = sent ? 'ホーム画面のアプリに戻ってください。このページは閉じてかまいません。' : 'アプリに戻って、もう一度連携してください。';
      const close = document.createElement('button');
      close.type = 'button';
      close.textContent = '閉じる';
      close.style.cssText = 'margin-top:8px;width:100%;min-height:44px;border-radius:12px;border:1px solid #55618a;background:#2a3350;color:#eef2ff;font-size:13px;font-weight:900';
      close.onclick = () => box.remove();
      box.append(title, body, close);
      document.body.appendChild(box);
    };
    if (document.body) show();else window.addEventListener('DOMContentLoaded', show, {
      once: true
    });
  } catch (_) {}
}
let cloudHandoffBusy = false;
async function mhCloudTakeHandoff() {
  if (cloudHandoffBusy) return null;
  const pending = cloudParse(cloudLsGet(CLOUD_PKCE_KEY));
  const nonce = pending && cloudSafeNonce(pending.nonce);
  if (!nonce || typeof pending.verifier !== 'string') return null;
  if (!(Number(pending.at) > Date.now() - CLOUD_PKCE_TTL_MS)) {
    cloudLsDel(CLOUD_PKCE_KEY);
    return null;
  }
  cloudHandoffBusy = true;
  try {
    const got = await cloudAuthFetch('/rest/v1/rpc/cloud_handoff_take', {
      body: {
        p_nonce: nonce
      }
    });
    const code = got.ok && got.json && got.json.ok && typeof got.json.code === 'string' ? got.json.code : '';
    if (!code) return null;
    cloudLsDel(CLOUD_PKCE_KEY);
    const res = await cloudAuthFetch('/auth/v1/token?grant_type=pkce', {
      body: {
        auth_code: code,
        code_verifier: pending.verifier
      }
    });
    const session = res.ok ? cloudSessionFromToken(res.json) : null;
    if (!session) return {
      ok: false,
      reason: 'exchange_failed',
      status: res.status
    };
    cloudWriteSession(session);
    try {
      window.dispatchEvent(new CustomEvent('mh-cloud-auth', {
        detail: {
          ok: true,
          provider: pending.provider
        }
      }));
    } catch (_) {}
    return {
      ok: true,
      provider: pending.provider,
      handoff: true
    };
  } finally {
    cloudHandoffBusy = false;
  }
}
async function mhCloudGetSession({
  refresh = true
} = {}) {
  const s = cloudReadSession();
  if (!s) return null;
  if (!refresh || s.expires_at - 60 > Math.floor(Date.now() / 1000)) return s;
  const res = await cloudAuthFetch('/auth/v1/token?grant_type=refresh_token', {
    body: {
      refresh_token: s.refresh_token
    }
  });
  if (res.ok) {
    const next = cloudSessionFromToken(res.json);
    if (next) return cloudWriteSession(next);
  }
  if (res.status === 400 || res.status === 401) {
    cloudLsDel(CLOUD_AUTH_KEY);
    return null;
  }
  return s;
}
async function mhCloudSignOut() {
  const s = cloudReadSession();
  if (s) await cloudAuthFetch('/auth/v1/logout', {
    token: s.access_token,
    timeoutMs: 8000
  });
  cloudLsDel(CLOUD_AUTH_KEY);
  cloudLsDel(CLOUD_PKCE_KEY);
  return {
    ok: true
  };
}
const cloudAuthReasonText = reason => ({
  in_app_browser: 'アプリの中のブラウザでは連携できません。Safari か Chrome で開いてください',
  no_crypto: 'このブラウザでは連携できません',
  storage: '端末に書き込めませんでした',
  provider_error: 'ログインが取り消されました',
  expired: '時間がたちすぎました。もう一度連携してください',
  exchange_failed: 'ログインを受け取れませんでした',
  bad_provider: '入口の名前がちがいます',
  no_redirect: '戻る先が分かりません'
})[reason] || '連携できませんでした';
const mhCloudAuthBoot = (() => {
  if (typeof window === 'undefined') return Promise.resolve(null);
  try {
    return mhCloudHandleRedirect().then(r => r === null ? mhCloudTakeHandoff() : r).catch(() => null);
  } catch (_) {
    return Promise.resolve(null);
  }
})();
try {
  if (typeof window !== 'undefined' && typeof document !== 'undefined' && !window.__mhCloudHandoffHook) {
    window.__mhCloudHandoffHook = true;
    const waiting = () => {
      const p = cloudParse(cloudLsGet(CLOUD_PKCE_KEY));
      return !!(p && cloudSafeNonce(p.nonce));
    };
    let poll = null;
    const startPoll = () => {
      if (poll || !waiting()) return;
      poll = setInterval(() => {
        if (!waiting()) {
          clearInterval(poll);
          poll = null;
          return;
        }
        if (document.visibilityState === 'visible') mhCloudTakeHandoff();
      }, 4000);
    };
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && waiting()) {
        mhCloudTakeHandoff();
        startPoll();
      }
    });
    mhCloudAuthBoot.then(startPoll, startPoll);
  }
} catch (_) {}
const CLOUD_BACKUP_STATE_KEY = 'mh_cloud_backup_v1';
const CLOUD_RESTORE_DONE_KEY = 'mh_cloud_restore_done_v1';
const CLOUD_SAVE_BUCKET = 'cloud-saves';
const CLOUD_SAVE_SLOTS = Object.freeze(['latest', 'before_restore', 'not_chosen']);
const CLOUD_SAVE_MAGIC = 'MHC1';
const CLOUD_IDB_NAME = 'mhcloud';
const CLOUD_IDB_STORE = 'snapshots';
const cloudIsOwnKey = key => typeof key === 'string' && key.startsWith('mh_cloud_');
const cloudSafeId = v => typeof v === 'string' && /^[a-z0-9]{12,40}$/.test(v) ? v : '';
const cloudSafeRev = v => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 ? n : null;
};
const cloudSafeHash = v => typeof v === 'string' && /^[0-9a-f]{16,64}$/.test(v) ? v : '';
const cloudSafeUid = v => typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v) ? v : '';
const normalizeCloudBackupState = value => {
  const v = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const lastAt = Number(v.lastAt);
  return {
    v: 1,
    deviceId: cloudSafeId(v.deviceId),
    userId: cloudSafeUid(v.userId),
    lastRev: cloudSafeRev(v.lastRev),
    lastHash: cloudSafeHash(v.lastHash),
    lastAt: Number.isFinite(lastAt) && lastAt > 0 ? lastAt : 0,
    auto: v.auto !== false,
    conflictRev: cloudSafeRev(v.conflictRev)
  };
};
const cloudReadState = () => normalizeCloudBackupState(cloudParse(cloudLsGet(CLOUD_BACKUP_STATE_KEY)));
const cloudWriteState = patch => {
  const next = normalizeCloudBackupState({
    ...cloudReadState(),
    ...(patch || {})
  });
  cloudLsSet(CLOUD_BACKUP_STATE_KEY, JSON.stringify(next));
  try {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') window.dispatchEvent(new CustomEvent('mh-cloud-state', {
      detail: {
        conflictRev: next.conflictRev
      }
    }));
  } catch (_) {}
  return next;
};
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
const cloudStateIsMine = (state, session) => !!(state && session && state.userId === session.user_id && state.deviceId && state.deviceId === cloudDeviceId());
const normalizeCloudRestoreDone = value => {
  const v = value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  if (!v) return null;
  const rev = cloudSafeRev(v.rev);
  const path = typeof v.path === 'string' && v.path.length <= 200 ? v.path : '';
  if (!rev || !path) return null;
  return {
    v: 1,
    slot: CLOUD_SAVE_SLOTS.includes(v.slot) ? v.slot : 'latest',
    rev,
    path,
    at: Number(v.at) || 0
  };
};
const cloudCollectLocal = () => {
  const data = {};
  try {
    const ls = window.localStorage;
    for (let i = 0; i < ls.length; i++) {
      const key = ls.key(i);
      if (key && key.startsWith('mh_') && !cloudIsOwnKey(key)) data[key] = ls.getItem(key);
    }
  } catch (_) {}
  try {
    if (typeof window.mhAddExtraBackupKeys === 'function') window.mhAddExtraBackupKeys(data);
  } catch (_) {}
  return data;
};
const cloudSummaryOf = data => {
  const read = k => {
    try {
      return data && typeof data[k] === 'string' ? JSON.parse(data[k]) : null;
    } catch (_) {
      return null;
    }
  };
  const name = read('mh_breeder_name');
  const xp = Number(read('mh_breeder_xp'));
  const mons = read('mh_masu_mons');
  const gold = Number(read('mh_gold'));
  let lv = null;
  try {
    if (Number.isFinite(xp) && typeof levelInfo === 'function') lv = levelInfo(xp).level;
  } catch (_) {
    lv = null;
  }
  return {
    name: typeof name === 'string' ? name.slice(0, 12) : '',
    lv: Number.isFinite(Number(lv)) ? Math.floor(Number(lv)) : null,
    mons: Array.isArray(mons) ? mons.length : null,
    gold: Number.isFinite(gold) ? Math.floor(gold) : null,
    keys: data ? Object.keys(data).length : 0
  };
};
const cloudSha256Hex = async text => {
  const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
};
const cloudStreamBytes = async (bytes, stream) => {
  const out = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
};
const cloudEncode = async data => {
  const json = JSON.stringify(data);
  const raw = new TextEncoder().encode(json);
  let body = raw;
  let flag = 0;
  if (typeof CompressionStream === 'function') {
    try {
      body = await cloudStreamBytes(raw, new CompressionStream('gzip'));
      flag = 1;
    } catch (_) {
      body = raw;
      flag = 0;
    }
  }
  const head = new TextEncoder().encode(CLOUD_SAVE_MAGIC);
  const bytes = new Uint8Array(head.length + 1 + body.length);
  bytes.set(head, 0);
  bytes[head.length] = flag;
  bytes.set(body, head.length + 1);
  return {
    bytes,
    json,
    hash: await cloudSha256Hex(json)
  };
};
const cloudDecode = async bytes => {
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
  return {
    data,
    keys,
    hash: await cloudSha256Hex(json)
  };
};
const cloudRest = async (session, path, {
  method = 'GET',
  body,
  headers = {},
  raw = false,
  timeoutMs = 30000
} = {}) => {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const h = {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${session.access_token}`,
      ...headers
    };
    if (!raw && body !== undefined && !h['Content-Type']) h['Content-Type'] = 'application/json';
    const res = await fetch(`${SUPABASE_URL}${path}`, {
      method,
      headers: h,
      body: body === undefined ? undefined : raw ? body : JSON.stringify(body),
      signal: controller ? controller.signal : undefined
    });
    return res;
  } catch (e) {
    return {
      ok: false,
      status: 0,
      json: async () => null,
      arrayBuffer: async () => new ArrayBuffer(0),
      error: e && e.name || 'network'
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
};
const cloudJson = async res => {
  try {
    return await res.json();
  } catch (_) {
    return null;
  }
};
const cloudNewObjectPath = (uid, slot) => {
  const bytes = new Uint8Array(6);
  window.crypto.getRandomValues(bytes);
  return `${uid}/${slot}/${Date.now().toString(36)}-${Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')}.bin`;
};
const cloudUploadObject = async (session, path, bytes) => {
  const res = await cloudRest(session, `/storage/v1/object/${CLOUD_SAVE_BUCKET}/${path}`, {
    method: 'POST',
    body: bytes,
    raw: true,
    headers: {
      'Content-Type': 'application/octet-stream',
      'x-upsert': 'false'
    },
    timeoutMs: 60000
  });
  return res.ok;
};
const cloudDownloadObject = async (session, path) => {
  const res = await cloudRest(session, `/storage/v1/object/authenticated/${CLOUD_SAVE_BUCKET}/${path}`, {
    timeoutMs: 60000
  });
  if (!res.ok) return null;
  return new Uint8Array(await res.arrayBuffer());
};
const cloudDeleteObjects = async (session, paths) => {
  const list = (paths || []).filter(p => typeof p === 'string' && p.startsWith(`${session.user_id}/`));
  if (!list.length) return true;
  const res = await cloudRest(session, `/storage/v1/object/${CLOUD_SAVE_BUCKET}`, {
    method: 'DELETE',
    body: {
      prefixes: list
    }
  });
  return res.ok;
};
const cloudListObjects = async (session, slot) => {
  const res = await cloudRest(session, `/storage/v1/object/list/${CLOUD_SAVE_BUCKET}`, {
    method: 'POST',
    body: {
      prefix: `${session.user_id}/${slot}`,
      limit: 100,
      offset: 0
    }
  });
  const rows = res.ok ? await cloudJson(res) : null;
  return Array.isArray(rows) ? rows.map(r => r && typeof r.name === 'string' ? `${session.user_id}/${slot}/${r.name}` : '').filter(Boolean) : [];
};
const cloudPut = async (session, slot, expectedRev, objectPath, meta) => {
  const res = await cloudRest(session, '/rest/v1/rpc/cloud_save_put', {
    method: 'POST',
    body: {
      p_slot: slot,
      p_expected_rev: expectedRev,
      p_object_path: objectPath,
      p_device_id: meta.deviceId || null,
      p_last_played_at: new Date(meta.lastPlayedAt || Date.now()).toISOString(),
      p_size_bytes: meta.size,
      p_hash: meta.hash || null,
      p_summary: meta.summary || {}
    }
  });
  const json = await cloudJson(res);
  if (!res.ok || !json || typeof json !== 'object') return {
    ok: false,
    reason: 'network',
    status: res.status
  };
  return json;
};
async function mhCloudReadSlots(session) {
  const res = await cloudRest(session, '/rest/v1/cloud_saves?select=slot,rev,object_path,saved_at,device_id,last_played_at,size_bytes,hash,summary');
  const rows = res.ok ? await cloudJson(res) : null;
  if (!Array.isArray(rows)) return null;
  const out = {
    latest: null,
    before_restore: null,
    not_chosen: null
  };
  rows.forEach(r => {
    if (r && CLOUD_SAVE_SLOTS.includes(r.slot)) out[r.slot] = r;
  });
  return out;
}
const cloudPrune = async session => {
  try {
    const slots = await mhCloudReadSlots(session);
    if (!slots) return;
    const keep = new Set(CLOUD_SAVE_SLOTS.map(s => slots[s] && slots[s].object_path).filter(Boolean));
    const all = [];
    for (const s of CLOUD_SAVE_SLOTS) all.push(...(await cloudListObjects(session, s)));
    await cloudDeleteObjects(session, all.filter(p => !keep.has(p)));
  } catch (_) {}
};
const cloudIdbPut = (key, value) => new Promise(resolve => {
  try {
    const idb = typeof window !== 'undefined' ? window.indexedDB : null;
    if (!idb) return resolve(false);
    const req = idb.open(CLOUD_IDB_NAME, 1);
    req.onupgradeneeded = () => {
      try {
        req.result.createObjectStore(CLOUD_IDB_STORE);
      } catch (_) {}
    };
    req.onerror = () => resolve(false);
    req.onsuccess = () => {
      try {
        const db = req.result;
        const tx = db.transaction(CLOUD_IDB_STORE, 'readwrite');
        tx.objectStore(CLOUD_IDB_STORE).put(value, key);
        tx.oncomplete = () => {
          db.close();
          resolve(true);
        };
        tx.onerror = () => {
          db.close();
          resolve(false);
        };
      } catch (_) {
        resolve(false);
      }
    };
  } catch (_) {
    resolve(false);
  }
});
const cloudPutLocalTo = async (session, slot, expectedRev) => {
  const data = cloudCollectLocal();
  if (!Object.keys(data).length) return {
    ok: false,
    reason: 'empty'
  };
  const enc = await cloudEncode(data);
  const path = cloudNewObjectPath(session.user_id, slot);
  if (!(await cloudUploadObject(session, path, enc.bytes))) return {
    ok: false,
    reason: 'upload'
  };
  const put = await cloudPut(session, slot, expectedRev, path, {
    deviceId: cloudDeviceId(),
    size: enc.bytes.length,
    hash: enc.hash,
    summary: cloudSummaryOf(data)
  });
  if (!put.ok) {
    await cloudDeleteObjects(session, [path]);
    return {
      ...put,
      ok: false
    };
  }
  return {
    ok: true,
    rev: put.rev,
    hash: enc.hash,
    path,
    size: enc.bytes.length,
    data
  };
};
let cloudBackupInflight = null;
function mhCloudBackupNow() {
  if (cloudBackupInflight) return cloudBackupInflight;
  cloudBackupInflight = cloudBackupNowOnce().finally(() => {
    cloudBackupInflight = null;
  });
  return cloudBackupInflight;
}
async function cloudBackupNowOnce() {
  const session = await mhCloudGetSession();
  if (!session) return {
    ok: false,
    reason: 'not_signed_in'
  };
  const state = cloudReadState();
  const expected = cloudStateIsMine(state, session) ? state.lastRev : null;
  if (expected !== null) {
    const pre = await mhCloudReadSlots(session);
    if (!pre) return {
      ok: false,
      reason: 'network'
    };
    const cur0 = pre.latest;
    if (cur0 && Number(cur0.rev) === expected && cloudSafeHash(cur0.hash) !== state.lastHash) {
      cloudWriteState({
        conflictRev: Number(cur0.rev)
      });
      return {
        ok: false,
        reason: 'conflict',
        cloud: cur0,
        local: cloudSummaryOf(cloudCollectLocal())
      };
    }
  }
  let r = await cloudPutLocalTo(session, 'latest', expected);
  if (!r.ok && r.reason === 'conflict') {
    const slots = await mhCloudReadSlots(session);
    const cur = slots && slots.latest;
    const mine = cur && cloudSafeId(cur.device_id) && cloudSafeId(cur.device_id) === cloudDeviceId() && cloudStateIsMine(cloudReadState(), session);
    const localHash = mine ? await cloudSha256Hex(JSON.stringify(cloudCollectLocal())) : '';
    if (mine && cloudSafeHash(cur.hash) && cur.hash === localHash) {
      cloudWriteState({
        userId: session.user_id,
        lastRev: Number(cur.rev),
        lastHash: localHash,
        lastAt: Date.now(),
        conflictRev: null,
        deviceId: cloudDeviceId()
      });
      return {
        ok: true,
        rev: Number(cur.rev),
        size: cur.size_bytes,
        at: Date.now(),
        same: true
      };
    } else {
      cloudWriteState({
        conflictRev: cur ? Number(cur.rev) : (Number(expected) || 0) + 1
      });
      return {
        ok: false,
        reason: 'conflict',
        cloud: cur || null,
        local: cloudSummaryOf(cloudCollectLocal())
      };
    }
  }
  if (r.ok) {
    cloudWriteState({
      userId: session.user_id,
      lastRev: r.rev,
      lastHash: r.hash,
      lastAt: Date.now(),
      conflictRev: null,
      deviceId: cloudDeviceId()
    });
    cloudPrune(session);
    return {
      ok: true,
      rev: r.rev,
      size: r.size,
      at: Date.now()
    };
  }
  if (r.reason === 'conflict') {
    const slots = await mhCloudReadSlots(session);
    cloudWriteState({
      conflictRev: slots && slots.latest ? Number(slots.latest.rev) : (Number(expected) || 0) + 1
    });
    return {
      ok: false,
      reason: 'conflict',
      cloud: slots && slots.latest,
      local: cloudSummaryOf(cloudCollectLocal())
    };
  }
  return r;
}
async function mhCloudRestore(fromSlot = 'latest', backupSlot = 'before_restore') {
  if (!CLOUD_SAVE_SLOTS.includes(fromSlot) || !['before_restore', 'not_chosen'].includes(backupSlot) || fromSlot === backupSlot) return {
    ok: false,
    reason: 'bad_slot'
  };
  if (typeof window.mhApplyBackupRestore !== 'function') return {
    ok: false,
    reason: 'no_restore'
  };
  const session = await mhCloudGetSession();
  if (!session) return {
    ok: false,
    reason: 'not_signed_in'
  };
  const slots = await mhCloudReadSlots(session);
  const row = slots && slots[fromSlot];
  if (!row) return {
    ok: false,
    reason: 'no_cloud'
  };
  const done = normalizeCloudRestoreDone(cloudParse(cloudLsGet(CLOUD_RESTORE_DONE_KEY)));
  if (done && done.path === row.object_path && done.rev === Number(row.rev)) return {
    ok: false,
    reason: 'already'
  };
  const bytes = await cloudDownloadObject(session, row.object_path);
  if (!bytes) return {
    ok: false,
    reason: 'download'
  };
  let decoded;
  try {
    decoded = await cloudDecode(bytes);
  } catch (_) {
    return {
      ok: false,
      reason: 'broken'
    };
  }
  if (row.hash && decoded.hash !== row.hash) return {
    ok: false,
    reason: 'broken'
  };
  const local = cloudCollectLocal();
  if (Object.keys(local).length) {
    const kept = await cloudPutLocalTo(session, backupSlot, null);
    if (!kept.ok) return {
      ok: false,
      reason: 'keep_failed'
    };
    await cloudIdbPut(backupSlot, {
      at: Date.now(),
      data: local
    });
  }
  let applied;
  try {
    applied = window.mhApplyBackupRestore(decoded.data, decoded.keys);
  } catch (_) {
    return {
      ok: false,
      reason: 'apply_failed'
    };
  }
  cloudLsSet(CLOUD_RESTORE_DONE_KEY, JSON.stringify({
    v: 1,
    slot: fromSlot,
    rev: Number(row.rev),
    path: row.object_path,
    at: Date.now()
  }));
  if (fromSlot === 'latest') cloudWriteState({
    userId: session.user_id,
    lastRev: Number(row.rev),
    lastHash: cloudSafeHash(row.hash) || decoded.hash,
    lastAt: Date.now(),
    conflictRev: null,
    deviceId: cloudDeviceId()
  });
  cloudPrune(session);
  return {
    ok: true,
    reload: true,
    applied
  };
}
async function mhCloudKeepLocal() {
  const session = await mhCloudGetSession();
  if (!session) return {
    ok: false,
    reason: 'not_signed_in'
  };
  const slots = await mhCloudReadSlots(session);
  const cur = slots && slots.latest;
  if (cur) {
    const moved = await cloudPut(session, 'not_chosen', null, cur.object_path, {
      deviceId: cloudSafeId(cur.device_id),
      size: cur.size_bytes,
      hash: cloudSafeHash(cur.hash),
      summary: cur.summary || {},
      lastPlayedAt: Date.parse(cur.last_played_at) || Date.now()
    });
    if (!moved.ok) return {
      ok: false,
      reason: 'keep_failed'
    };
  }
  const r = await cloudPutLocalTo(session, 'latest', cur ? Number(cur.rev) : null);
  if (!r.ok) return r;
  cloudWriteState({
    userId: session.user_id,
    lastRev: r.rev,
    lastHash: r.hash,
    lastAt: Date.now(),
    conflictRev: null,
    deviceId: cloudDeviceId()
  });
  cloudPrune(session);
  return {
    ok: true,
    rev: r.rev
  };
}
async function mhCloudForget() {
  const session = await mhCloudGetSession();
  if (!session) return {
    ok: false,
    reason: 'not_signed_in'
  };
  const res = await cloudRest(session, '/rest/v1/rpc/cloud_save_forget', {
    method: 'POST',
    body: {}
  });
  const json = res.ok ? await cloudJson(res) : null;
  if (!json || !json.ok) return {
    ok: false,
    reason: 'network'
  };
  const all = [];
  for (const s of CLOUD_SAVE_SLOTS) all.push(...(await cloudListObjects(session, s)));
  await cloudDeleteObjects(session, all);
  cloudWriteState({
    userId: '',
    lastRev: null,
    lastHash: '',
    lastAt: 0,
    conflictRev: null
  });
  return {
    ok: true
  };
}
const cloudSaveReasonText = reason => ({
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
  no_restore: '復元の仕組みが読み込めていません',
  bad_slot: '枠の名前がちがいます'
})[reason] || '失敗しました';
const CLOUD_AUTO_GAP_MS = 90 * 1000;
const cloudAuto = {
  running: false,
  timer: null,
  lastResult: null
};
const cloudLocalHash = async () => cloudSha256Hex(JSON.stringify(cloudCollectLocal()));
async function mhCloudAutoBackup(reason = '') {
  try {
    if (typeof window === 'undefined' || cloudAuto.running) return {
      ok: false,
      reason: 'busy'
    };
    const state = cloudReadState();
    if (!state.auto) return {
      ok: false,
      reason: 'auto_off'
    };
    if (state.conflictRev) return {
      ok: false,
      reason: 'conflict_wait'
    };
    if (!cloudReadSession()) return {
      ok: false,
      reason: 'not_signed_in'
    };
    const wait = state.lastAt + CLOUD_AUTO_GAP_MS - Date.now();
    if (wait > 0) {
      if (!cloudAuto.timer) cloudAuto.timer = setTimeout(() => {
        cloudAuto.timer = null;
        mhCloudAutoBackup('after_wait');
      }, wait + 500);
      return {
        ok: false,
        reason: 'wait'
      };
    }
    cloudAuto.running = true;
    try {
      if (state.lastHash && cloudStateIsMine(state, cloudReadSession()) && (await cloudLocalHash()) === state.lastHash) {
        return cloudAuto.lastResult = {
          ok: false,
          reason: 'same'
        };
      }
      const r = await mhCloudBackupNow();
      cloudAuto.lastResult = {
        ...r,
        by: reason,
        at: Date.now()
      };
      if (!r.ok && r.reason !== 'conflict') {
        cloudWriteState({
          lastAt: Date.now()
        });
        if (!cloudAuto.timer && r.reason !== 'not_signed_in') cloudAuto.timer = setTimeout(() => {
          cloudAuto.timer = null;
          mhCloudAutoBackup('retry');
        }, CLOUD_AUTO_GAP_MS + 500);
      }
      try {
        window.dispatchEvent(new CustomEvent('mh-cloud-auto', {
          detail: {
            ok: r.ok,
            reason: r.reason || ''
          }
        }));
      } catch (_) {}
      return r;
    } finally {
      cloudAuto.running = false;
    }
  } catch (_) {
    cloudAuto.running = false;
    try {
      if (!cloudAuto.timer) cloudAuto.timer = setTimeout(() => {
        cloudAuto.timer = null;
        mhCloudAutoBackup('retry');
      }, CLOUD_AUTO_GAP_MS + 500);
    } catch (__) {}
    return {
      ok: false,
      reason: 'error'
    };
  }
}
const mhCloudSetAuto = on => cloudWriteState({
  auto: !!on
});
try {
  if (typeof document !== 'undefined' && typeof window !== 'undefined' && !window.__mhCloudAutoHook) {
    window.__mhCloudAutoHook = true;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') mhCloudAutoBackup('hidden');
    });
    window.addEventListener('pagehide', () => mhCloudAutoBackup('pagehide'));
  }
} catch (_) {}
const LevelGrowthBar = ({
  levelBefore,
  levelAfter,
  onComplete
}) => {
  const leveledUp = levelAfter.level > levelBefore.level;
  const totalBefore = Number(levelBefore?.totalXp);
  const totalAfter = Number(levelAfter?.totalXp);
  const hasTotals = Number.isFinite(totalBefore) && Number.isFinite(totalAfter);
  const gainedXp = hasTotals ? Math.max(0, totalAfter - totalBefore) : 0;
  const [curLevel, setCurLevel] = useState(levelBefore.level);
  const [pct, setPct] = useState(Math.max(0, Math.min(100, levelBefore.xpIntoLevel / Math.max(1, levelBefore.xpForNext) * 100)));
  const [remain, setRemain] = useState(Math.max(0, levelBefore.xpForNext - levelBefore.xpIntoLevel));
  const [flash, setFlash] = useState(false);
  useEffect(() => {
    const timers = [];
    if (leveledUp) {
      timers.push(setTimeout(() => setPct(100), 200));
      timers.push(setTimeout(() => {
        Audio_.se.levelUp();
        setFlash(true);
      }, 900));
      timers.push(setTimeout(() => {
        setFlash(false);
        setCurLevel(levelAfter.level);
        setPct(0);
        setRemain(levelAfter.xpForNext);
      }, 2000));
      timers.push(setTimeout(() => {
        setPct(Math.max(0, Math.min(100, levelAfter.xpIntoLevel / Math.max(1, levelAfter.xpForNext) * 100)));
        setRemain(Math.max(0, levelAfter.xpForNext - levelAfter.xpIntoLevel));
      }, 2100));
      timers.push(setTimeout(() => onComplete?.(), 2800));
    } else {
      timers.push(setTimeout(() => {
        setPct(Math.max(0, Math.min(100, levelAfter.xpIntoLevel / Math.max(1, levelAfter.xpForNext) * 100)));
        setRemain(Math.max(0, levelAfter.xpForNext - levelAfter.xpIntoLevel));
      }, 200));
      timers.push(setTimeout(() => onComplete?.(), 900));
    }
    return () => timers.forEach(clearTimeout);
  }, []);
  return React.createElement("div", null, React.createElement("div", {
    className: "flex items-center justify-between text-[9px] mb-0.5"
  }, React.createElement("span", {
    className: "font-mono text-slate-300 font-bold"
  }, "LV.", curLevel), flash ? React.createElement("span", {
    className: "text-amber-400 font-black animate-pulse"
  }, "LEVEL UP!") : React.createElement("span", {
    className: "text-slate-500 font-mono"
  }, "次Lvまで", remain.toLocaleString())), React.createElement("div", {
    className: "h-2 bg-slate-800 rounded-full overflow-hidden border border-white/10"
  }, React.createElement("div", {
    className: "h-full bg-gradient-to-r from-indigo-500 to-purple-400 transition-all duration-700 ease-out",
    style: {
      width: `${pct}%`
    }
  })), React.createElement("div", {
    className: "flex items-center justify-between text-[8px] font-mono mt-0.5 gap-2"
  }, React.createElement("span", {
    className: leveledUp ? 'text-amber-300 font-black shrink-0' : 'text-slate-500 shrink-0'
  }, "Lv.", levelBefore.level, " → Lv.", levelAfter.level), hasTotals && React.createElement("span", {
    className: "text-slate-500 truncate"
  }, "累計 ", totalBefore.toLocaleString(), " → ", totalAfter.toLocaleString(), gainedXp > 0 ? ` (+${gainedXp.toLocaleString()})` : '')));
};
const CountUpNumber = ({
  from,
  to,
  onComplete
}) => {
  const [val, setVal] = useState(from);
  useEffect(() => {
    const duration = 700,
      start = performance.now();
    let raf;
    const tick = now => {
      const t = Math.min(1, (now - start) / duration);
      setVal(Math.round(from + (to - from) * t));
      if (t < 1) raf = requestAnimationFrame(tick);else onComplete?.();
    };
    const timer = setTimeout(() => {
      raf = requestAnimationFrame(tick);
    }, 200);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, []);
  return React.createElement("span", null, val.toLocaleString());
};
const BondProgressionGainLines = ({
  gain
}) => {
  if (!gain) return null;
  return React.createElement("div", {
    className: "mt-1 space-y-0.5"
  }, gain.gainedEnhancePoints > 0 && React.createElement("div", {
    className: "text-[8px] text-amber-300 font-black flex items-center gap-1"
  }, React.createElement(Sparkles, {
    size: 9
  }), "強化ポイント +", gain.gainedEnhancePoints), gain.gainedTranscendPoints > 0 && React.createElement("div", {
    className: "text-[8px] text-fuchsia-300 font-black flex items-center gap-1"
  }, React.createElement(Sparkles, {
    size: 9
  }), "超越P +", gain.gainedTranscendPoints), gain.gainedSoulPoints > 0 && React.createElement("div", {
    className: "text-[8px] text-sky-300 font-black flex items-center gap-1"
  }, React.createElement(Sparkles, {
    size: 9
  }), "魂格P +", gain.gainedSoulPoints), gain.soulRankEvolutionReady && React.createElement("div", {
    className: "text-[9px] text-emerald-300 font-black flex items-center gap-1"
  }, React.createElement(Sparkles, {
    size: 10
  }), "魂格進化できます"));
};
const RewardSummaryCard = ({
  summary,
  onPresentationComplete
}) => {
  const completedPartsRef = useRef(new Set());
  const expectedParts = 2 + (summary.heroBondGain ? 1 : 0) + (summary.allyBondGains?.length || 0);
  const markPresented = part => {
    completedPartsRef.current.add(part);
    if (completedPartsRef.current.size >= expectedParts) onPresentationComplete?.();
  };
  return React.createElement("div", {
    className: "w-full max-w-xs bg-black/30 border border-white/10 rounded-2xl p-3 mb-2 text-left shrink-0 flex flex-col min-h-0"
  }, React.createElement("div", {
    className: "space-y-3 shrink-0"
  }, summary.xmasBonus > 1 && React.createElement("div", {
    "data-xmas-battle-bonus": true,
    className: "rounded-lg border border-emerald-400/40 bg-emerald-950/50 px-2 py-1 text-[10px] font-black leading-snug text-emerald-100"
  }, "🎄 クリスマスイベント中！ 経験値とダイヤが", summary.xmasBonus, "倍"), React.createElement("div", null, React.createElement("div", {
    className: "flex items-center justify-between text-[11px] mb-1"
  }, React.createElement("span", {
    className: "text-indigo-300 font-black flex items-center gap-1"
  }, React.createElement(Crown, {
    size: 12
  }), "ブリーダー経験値"), React.createElement("span", {
    className: "text-white font-mono font-bold"
  }, "+", summary.breederXpGain.toLocaleString())), React.createElement(LevelGrowthBar, {
    levelBefore: summary.breederLevelBefore,
    levelAfter: summary.breederLevelAfter,
    onComplete: () => markPresented('breeder')
  })), React.createElement("div", {
    "data-reward-gold": true,
    className: "pt-2 border-t border-white/10 text-[11px]"
  }, React.createElement("div", {
    className: "flex items-center justify-between"
  }, React.createElement("span", {
    className: "text-amber-300 font-black flex items-center gap-1"
  }, React.createElement(Gem, {
    size: 12
  }), "ダイヤ"), React.createElement("span", {
    className: "text-white font-mono font-bold"
  }, "+", React.createElement(CountUpNumber, {
    from: 0,
    to: Math.max(0, summary.goldAfter - summary.goldBefore),
    onComplete: () => markPresented('gold')
  }))), React.createElement("div", {
    className: "mt-0.5 text-right text-[9px] font-mono font-bold text-slate-300"
  }, "所持 ", summary.goldBefore.toLocaleString(), " → ", summary.goldAfter.toLocaleString())), summary.psycheGain > 0 && React.createElement("div", {
    className: "pt-2 border-t border-white/10 flex items-center justify-between text-[11px]"
  }, React.createElement("span", {
    className: "text-fuchsia-300 font-black flex items-center gap-1"
  }, React.createElement("span", {
    "aria-hidden": "true"
  }, "🌈"), "虹のプシュケー"), React.createElement("span", {
    className: "text-white font-mono font-bold"
  }, "×", summary.psycheGain.toLocaleString())), summary.heroProofGain > 0 && React.createElement("div", {
    className: "pt-2 border-t border-white/10 flex items-center justify-between text-[11px]"
  }, React.createElement("span", {
    className: "text-amber-200 font-black flex items-center gap-1"
  }, React.createElement("span", {
    "aria-hidden": "true"
  }, "🏅"), "勇者の証"), React.createElement("span", {
    className: "text-white font-mono font-bold"
  }, "×", summary.heroProofGain.toLocaleString())), summary.proQuickAward && summary.proQuickAward.loops > 0 && React.createElement("div", {
    "data-pro-quick-award": true,
    className: "pt-2 border-t border-white/10"
  }, React.createElement("div", {
    className: "flex items-center justify-between text-[11px] mb-1"
  }, React.createElement("span", {
    className: "text-cyan-300 font-black flex items-center gap-1"
  }, React.createElement("span", {
    "aria-hidden": "true"
  }, "⚔"), "クイック周回ぶん"), React.createElement("span", {
    className: "text-white font-mono font-bold"
  }, summary.proQuickAward.loops.toLocaleString(), "周")), React.createElement("p", {
    className: "text-[9px] leading-relaxed text-slate-400"
  }, [summary.proQuickAward.xp > 0 ? `経験値 +${summary.proQuickAward.xp.toLocaleString()}` : null, summary.proQuickAward.gold > 0 ? `ダイヤ +${summary.proQuickAward.gold.toLocaleString()}` : null, summary.proQuickAward.bond > 0 ? `絆 +${summary.proQuickAward.bond.toLocaleString()}` : null, summary.proQuickAward.psyche > 0 ? `虹のプシュケー ×${summary.proQuickAward.psyche.toLocaleString()}` : null, summary.proQuickAward.shard > 0 ? `勇者の証片 ×${summary.proQuickAward.shard.toLocaleString()}` : null].filter(Boolean).join(' ／ '))), summary.heroProofShardGain > 0 && React.createElement("div", {
    className: "pt-2 border-t border-white/10 flex items-center justify-between text-[11px]"
  }, React.createElement("span", {
    className: "text-amber-200 font-black flex items-center gap-1"
  }, React.createElement("span", {
    "aria-hidden": "true"
  }, "🎖️"), "勇者の証片"), React.createElement("span", {
    className: "text-white font-mono font-bold"
  }, "×", summary.heroProofShardGain.toLocaleString())), summary.heroBondGain && React.createElement("div", {
    className: "pt-2 border-t border-white/10"
  }, React.createElement("div", {
    className: "flex items-center justify-between text-[11px] mb-1"
  }, React.createElement("span", {
    className: "text-pink-300 font-black flex items-center gap-1 truncate"
  }, React.createElement(Heart, {
    size: 12
  }), "絆レベル：", summary.heroBondGain.name), React.createElement("span", {
    className: "text-white font-mono font-bold shrink-0"
  }, "+", summary.heroBondGain.xpGain.toLocaleString())), React.createElement(LevelGrowthBar, {
    levelBefore: summary.heroBondGain.levelBefore,
    levelAfter: summary.heroBondGain.levelAfter,
    onComplete: () => markPresented('hero')
  }), React.createElement(BondProgressionGainLines, {
    gain: summary.heroBondGain
  })), summary.allyBondGains && summary.allyBondGains.length > 0 && React.createElement("div", {
    className: "pt-2 border-t border-white/10 space-y-2"
  }, React.createElement("div", {
    className: "text-[10px] text-pink-300 font-black flex items-center gap-1"
  }, React.createElement(Heart, {
    size: 10
  }), "仲間の絆経験値"), summary.allyBondGains.map((a, i) => React.createElement("div", {
    key: i
  }, React.createElement("div", {
    className: "flex items-center justify-between text-[10px] mb-0.5"
  }, React.createElement("span", {
    className: "text-slate-300 font-bold truncate"
  }, a.name), React.createElement("span", {
    className: "text-white font-mono font-bold shrink-0"
  }, "+", a.xpGain.toLocaleString())), React.createElement(LevelGrowthBar, {
    levelBefore: a.levelBefore,
    levelAfter: a.levelAfter,
    onComplete: () => markPresented(`ally-${i}`)
  }), React.createElement(BondProgressionGainLines, {
    gain: a
  }))))), summary.waveHistory && summary.waveHistory.length > 0 && React.createElement("div", {
    className: "pt-2 mt-3 border-t border-white/10 shrink-0 flex flex-col min-h-0"
  }, React.createElement("div", {
    className: "text-[10px] text-cyan-300 font-black flex items-center gap-1 mb-1 shrink-0"
  }, React.createElement(Trophy, {
    size: 11
  }), "WAVE別ログ"), React.createElement("div", {
    className: "space-y-0.5 overflow-y-auto mh-scroll max-h-[18vh]"
  }, summary.waveHistory.map(w => React.createElement("div", {
    key: w.wave,
    className: "flex items-center justify-between gap-1 text-[9px] bg-white/5 rounded-lg px-2 py-1"
  }, React.createElement("span", {
    className: "text-slate-400 font-bold shrink-0"
  }, "WAVE ", w.wave), !summary.quickMode && React.createElement("span", {
    className: "text-white font-mono font-bold truncate"
  }, "スコア +", w.roundScore.toLocaleString()), React.createElement("span", {
    className: "text-indigo-300 font-mono font-bold shrink-0"
  }, "XP+", w.xpGain.toLocaleString()), React.createElement("span", {
    className: "text-amber-300 font-mono font-bold shrink-0"
  }, "💎+", w.goldGain.toLocaleString()))))));
};
const bootLoadRatio = () => {
  try {
    return window.__mhBoot ? window.__mhBoot.ratio() : 1;
  } catch (e) {
    return 1;
  }
};
const bootProgressNow = label => ({
  done: Math.round(bootLoadRatio() * 1000),
  total: 1000,
  label
});
const bootLoadDone = name => {
  try {
    if (window.__mhBoot) window.__mhBoot.done(name);
  } catch (e) {}
};
const bootLoadFinish = () => {
  try {
    if (window.__mhBoot) window.__mhBoot.finish();
  } catch (e) {}
};
const bootLoadWatch = fn => {
  try {
    return window.__mhBoot ? window.__mhBoot.watch(fn) : null;
  } catch (e) {
    return null;
  }
};
const DyeMaskTouchEditor = ({
  onClose,
  onTryInGame,
  onReleaseTemporary,
  onReleaseAllTemporary,
  temporaryMasks,
  active = true
}) => {
  const targets = useMemo(makeDyeMaskEditorTargets, []),
    [targetIndex, setTargetIndex] = useState(0),
    target = targets[targetIndex];
  const bodyRef = useRef(null),
    maskRef = useRef(null),
    originalRef = useRef(null),
    bodyDataRef = useRef(null),
    outsideRef = useRef(null),
    outlineRef = useRef(null),
    warningRef = useRef(null),
    loupeRef = useRef(null),
    historyRef = useRef({
      undo: [],
      redo: []
    }),
    pointersRef = useRef(new Map()),
    gestureRef = useRef(null),
    lastTapRef = useRef(0),
    previewFrameRef = useRef(null);
  const [ready, setReady] = useState(false),
    [error, setError] = useState(''),
    [view, setView] = useState('composite'),
    [opacity, setOpacity] = useState(50),
    [dirty, setDirty] = useState(false),
    [search, setSearch] = useState('');
  const [previewMaskUrl, setPreviewMaskUrl] = useState(null),
    [previewRevision, setPreviewRevision] = useState(0),
    [previewColors, setPreviewColors] = useState(['red', 'green', 'blue', 'yellow', 'magenta']);
  const [color, setColor] = useState('red'),
    [tool, setTool] = useState('brush'),
    [size, setSize] = useState(18),
    [zoom, setZoom] = useState(1),
    [pan, setPan] = useState({
      x: 0,
      y: 0
    }),
    [historyTick, setHistoryTick] = useState(0),
    [details, setDetails] = useState(false),
    [imageSize, setImageSize] = useState({
      width: 2,
      height: 3
    });
  const [pointerDistance, setPointerDistance] = useState(50),
    [pointerDirection, setPointerDirection] = useState('up'),
    [pointer, setPointer] = useState(null),
    [loupe, setLoupe] = useState(true);
  const colors = {
      red: [255, 0, 0, 255],
      green: [0, 255, 0, 255],
      blue: [0, 0, 255, 255],
      yellow: [255, 255, 0, 255],
      magenta: [255, 0, 255, 255],
      eraser: [0, 0, 0, 0]
    },
    colorCss = {
      red: '#ff0000',
      green: '#00ff00',
      blue: '#0000ff',
      yellow: '#ffff00',
      magenta: '#ff00ff',
      eraser: '#ffffff'
    };
  const context = () => maskRef.current?.getContext('2d', {
      willReadFrequently: true
    }),
    snap = () => {
      const c = maskRef.current;
      return c && context()?.getImageData(0, 0, c.width, c.height);
    },
    restore = image => {
      if (image) context()?.putImageData(image, 0, 0);
    };
  const requestCompositePreview = () => {
    if (view !== 'composite' || previewFrameRef.current !== null) return;
    previewFrameRef.current = requestAnimationFrame(() => {
      previewFrameRef.current = null;
      setPreviewRevision(v => v + 1);
    });
  };
  const flushCompositePreview = () => {
    if (previewFrameRef.current !== null) {
      cancelAnimationFrame(previewFrameRef.current);
      previewFrameRef.current = null;
    }
    if (view === 'composite') setPreviewRevision(v => v + 1);
  };
  const checkpoint = () => {
    const image = snap();
    if (!image) return;
    const h = historyRef.current;
    h.undo.push(image);
    if (h.undo.length > 12) h.undo.shift();
    h.redo = [];
    setHistoryTick(v => v + 1);
  };
  const undo = () => {
      const h = historyRef.current;
      if (!h.undo.length) return;
      h.redo.push(snap());
      restore(h.undo.pop());
      setDirty(true);
      setHistoryTick(v => v + 1);
    },
    redo = () => {
      const h = historyRef.current;
      if (!h.redo.length) return;
      h.undo.push(snap());
      restore(h.redo.pop());
      setDirty(true);
      setHistoryTick(v => v + 1);
    };
  const findOutside = (body, w, h) => {
    const outside = new Uint8Array(w * h),
      queue = new Int32Array(w * h);
    let head = 0,
      tail = 0;
    const add = i => {
      if (i < 0 || i >= outside.length || outside[i] || body[i * 4 + 3]) return;
      outside[i] = 1;
      queue[tail++] = i;
    };
    for (let x = 0; x < w; x++) {
      add(x);
      add((h - 1) * w + x);
    }
    for (let y = 0; y < h; y++) {
      add(y * w);
      add(y * w + w - 1);
    }
    while (head < tail) {
      const i = queue[head++],
        x = i % w;
      if (x) add(i - 1);
      if (x < w - 1) add(i + 1);
      add(i - w);
      add(i + w);
    }
    return outside;
  };
  const MASK_REGION_RGB = [[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 0], [255, 0, 255]],
    MASK_REGION_CSS = ['#f00', '#0f0', '#00f', '#ff0', '#f0f'];
  const normalizeMask = (image, outside, regionCount = 3) => {
    const data = image.data,
      palette = MASK_REGION_RGB.slice(0, Math.max(3, Math.min(MASK_REGION_RGB.length, regionCount)));
    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      if (outside[p] || !data[i + 3]) {
        data[i] = data[i + 1] = data[i + 2] = data[i + 3] = 0;
        continue;
      }
      const r = data[i],
        g = data[i + 1],
        b = data[i + 2];
      let best = 0,
        bestD = Infinity;
      for (let k = 0; k < palette.length; k++) {
        const c = palette[k],
          d = (r - c[0]) * (r - c[0]) + (g - c[1]) * (g - c[1]) + (b - c[2]) * (b - c[2]);
        if (d < bestD) {
          bestD = d;
          best = k;
        }
      }
      data[i] = palette[best][0];
      data[i + 1] = palette[best][1];
      data[i + 2] = palette[best][2];
      data[i + 3] = 255;
    }
    return image;
  };
  const updateWarning = () => {
    const c = maskRef.current,
      wc = warningRef.current,
      outside = outsideRef.current;
    if (!c || !wc || !outside) return;
    const source = context().getImageData(0, 0, c.width, c.height).data,
      ctx = wc.getContext('2d'),
      warning = ctx.createImageData(c.width, c.height);
    for (let p = 0; p < outside.length; p++) {
      const i = p * 4;
      if (outside[p] && source[i + 3]) {
        warning.data[i] = 255;
        warning.data[i + 1] = 0;
        warning.data[i + 2] = 255;
        warning.data[i + 3] = 255;
      }
    }
    ctx.putImageData(warning, 0, 0);
  };
  const loadTarget = useCallback(async () => {
    let cancelled = false;
    setReady(false);
    setError('');
    historyRef.current = {
      undo: [],
      redo: []
    };
    setHistoryTick(v => v + 1);
    try {
      const load = url => new Promise((resolve, reject) => {
        const image = new window.Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('画像を読み込めません'));
        image.src = url;
      });
      const body = await load(target.imageUrl);
      if (cancelled) return () => {};
      const w = body.naturalWidth || body.width,
        h = body.naturalHeight || body.height,
        b = bodyRef.current,
        m = maskRef.current,
        wc = warningRef.current;
      b.width = m.width = wc.width = w;
      b.height = m.height = wc.height = h;
      setImageSize({
        width: w,
        height: h
      });
      const bc = b.getContext('2d', {
        willReadFrequently: true
      });
      bc.drawImage(body, 0, 0, w, h);
      bodyDataRef.current = bc.getImageData(0, 0, w, h).data;
      outsideRef.current = findOutside(bodyDataRef.current, w, h);
      const mc = context();
      mc.clearRect(0, 0, w, h);
      if (target.maskUrl) {
        const rawMask = await load(target.maskUrl);
        mc.imageSmoothingEnabled = false;
        mc.drawImage(rawMask, 0, 0, w, h);
      } else if (target.hasMask) {
        const urls = await getDyeRegionMasks(target.baseId, target.imageUrl);
        if (urls) {
          const layers = await Promise.all(urls.slice(0, MASK_REGION_CSS.length).map(load));
          layers.forEach((layer, index) => {
            const temp = document.createElement('canvas');
            temp.width = w;
            temp.height = h;
            const tc = temp.getContext('2d');
            tc.drawImage(layer, 0, 0, w, h);
            tc.globalCompositeOperation = 'source-in';
            tc.fillStyle = MASK_REGION_CSS[index];
            tc.fillRect(0, 0, w, h);
            mc.drawImage(temp, 0, 0);
          });
        }
      }
      const original = mc.createImageData(w, h);
      original.data.set(mc.getImageData(0, 0, w, h).data);
      originalRef.current = original;
      updateWarning();
      const outline = document.createElement('canvas');
      outline.width = w;
      outline.height = h;
      const oc = outline.getContext('2d'),
        alpha = bodyDataRef.current,
        od = oc.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (!alpha[i + 3]) continue;
        const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1 || !alpha[i - 4 + 3] || !alpha[i + 4 + 3] || !alpha[i - w * 4 + 3] || !alpha[i + w * 4 + 3];
        if (edge) {
          od.data[i] = 255;
          od.data[i + 1] = 255;
          od.data[i + 3] = 255;
        }
      }
      oc.putImageData(od, 0, 0);
      outlineRef.current = outline;
      setDirty(false);
      setZoom(1);
      setPan({
        x: 0,
        y: 0
      });
      setReady(true);
    } catch (e) {
      setError(e.message);
    }
    return () => {
      cancelled = true;
    };
  }, [target]);
  useEffect(() => {
    let cleanup;
    loadTarget().then(fn => cleanup = fn);
    return () => cleanup?.();
  }, [loadTarget]);
  useEffect(() => {
    if (ready) updateWarning();
  }, [ready, historyTick]);
  useEffect(() => {
    if (!ready || view !== 'composite') return;
    const c = maskRef.current,
      ctx = context();
    if (!c || !ctx) return;
    let cancelled = false;
    const source = ctx.getImageData(0, 0, c.width, c.height),
      image = ctx.createImageData(c.width, c.height);
    image.data.set(source.data);
    normalizeMask(image, outsideRef.current, dyeRegionCount(target.baseId));
    const temp = document.createElement('canvas');
    temp.width = c.width;
    temp.height = c.height;
    temp.getContext('2d').putImageData(image, 0, 0);
    temp.toBlob(blob => {
      if (cancelled || !blob) return;
      const nextUrl = URL.createObjectURL(blob);
      setPreviewMaskUrl(previous => {
        if (previous) URL.revokeObjectURL(previous);
        return nextUrl;
      });
    }, 'image/png');
    return () => {
      cancelled = true;
    };
  }, [ready, view, historyTick, previewRevision, target.baseId]);
  useEffect(() => () => {
    if (previewFrameRef.current !== null) cancelAnimationFrame(previewFrameRef.current);
    setPreviewMaskUrl(previous => {
      if (previous) URL.revokeObjectURL(previous);
      return null;
    });
  }, []);
  const confirmDiscard = () => !dirty || window.confirm('未書き出しの編集があります。破棄してモンスターを切り替えますか？');
  const selectTarget = index => {
    if (index === targetIndex || !confirmDiscard()) return;
    setTargetIndex(index);
  };
  const offsetClient = e => {
    const side = pointerDistance / Math.sqrt(2);
    return pointerDirection === 'left' ? {
      x: e.clientX - side,
      y: e.clientY - side
    } : pointerDirection === 'right' ? {
      x: e.clientX + side,
      y: e.clientY - side
    } : {
      x: e.clientX,
      y: e.clientY - pointerDistance
    };
  };
  const pointFromClient = client => {
    const c = maskRef.current,
      r = c.getBoundingClientRect();
    return {
      x: (client.x - r.left) * c.width / r.width,
      y: (client.y - r.top) * c.height / r.height
    };
  };
  const paint = (from, to) => {
    const c = maskRef.current,
      ctx = context(),
      body = bodyDataRef.current,
      rgba = colors[color],
      distance = Math.hypot(to.x - from.x, to.y - from.y),
      count = Math.max(1, Math.ceil(distance / Math.max(1, size * .22))),
      radius = size / 2,
      left = Math.max(0, Math.floor(Math.min(from.x, to.x) - radius)),
      top = Math.max(0, Math.floor(Math.min(from.y, to.y) - radius)),
      right = Math.min(c.width, Math.ceil(Math.max(from.x, to.x) + radius + 1)),
      bottom = Math.min(c.height, Math.ceil(Math.max(from.y, to.y) + radius + 1)),
      width = right - left,
      height = bottom - top;
    if (!width || !height) return;
    const image = ctx.getImageData(left, top, width, height),
      data = image.data;
    for (let n = 0; n <= count; n++) {
      const cx = from.x + (to.x - from.x) * n / count,
        cy = from.y + (to.y - from.y) * n / count;
      for (let y = Math.max(top, Math.floor(cy - radius)); y < Math.min(bottom, Math.ceil(cy + radius + 1)); y++) for (let x = Math.max(left, Math.floor(cx - radius)); x < Math.min(right, Math.ceil(cx + radius + 1)); x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 > radius ** 2) continue;
        const local = ((y - top) * width + x - left) * 4,
          global = (y * c.width + x) * 4;
        if (color !== 'eraser' && !body[global + 3]) continue;
        data.set(rgba, local);
      }
    }
    ctx.putImageData(image, left, top);
    setDirty(true);
    requestCompositePreview();
  };
  const fill = p => {
    const c = maskRef.current,
      ctx = context(),
      image = ctx.getImageData(0, 0, c.width, c.height),
      data = image.data,
      body = bodyDataRef.current,
      rgba = colors[color],
      x = Math.max(0, Math.min(c.width - 1, Math.floor(p.x))),
      y = Math.max(0, Math.min(c.height - 1, Math.floor(p.y))),
      start = y * c.width + x,
      o = start * 4,
      targetColor = [data[o], data[o + 1], data[o + 2], data[o + 3]];
    if (color !== 'eraser' && !body[o + 3] || targetColor.every((v, i) => v === rgba[i])) return;
    checkpoint();
    const q = [start],
      seen = new Uint8Array(c.width * c.height);
    while (q.length) {
      const i = q.pop();
      if (seen[i]) continue;
      seen[i] = 1;
      const d = i * 4;
      if (color !== 'eraser' && !body[d + 3] || !targetColor.every((v, j) => data[d + j] === v)) continue;
      data.set(rgba, d);
      const x = i % c.width,
        y = i / c.width | 0;
      if (x) q.push(i - 1);
      if (x < c.width - 1) q.push(i + 1);
      if (y) q.push(i - c.width);
      if (y < c.height - 1) q.push(i + c.width);
    }
    ctx.putImageData(image, 0, 0);
    setDirty(true);
    setHistoryTick(v => v + 1);
  };
  const drawLoupe = p => {
    if (!loupe || !p) return;
    const c = loupeRef.current;
    if (!c) return;
    const ctx = c.getContext('2d'),
      span = Math.max(12, size * 3),
      sx = p.x - span / 2,
      sy = p.y - span / 2;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(bodyRef.current, sx, sy, span, span, 0, 0, c.width, c.height);
    ctx.globalAlpha = opacity / 100;
    ctx.drawImage(maskRef.current, sx, sy, span, span, 0, 0, c.width, c.height);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = colorCss[color];
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(c.width / 2, c.height / 2, Math.max(4, size / span * c.width / 2), 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(c.width / 2 - 7, c.height / 2);
    ctx.lineTo(c.width / 2 + 7, c.height / 2);
    ctx.moveTo(c.width / 2, c.height / 2 - 7);
    ctx.lineTo(c.width / 2, c.height / 2 + 7);
    ctx.stroke();
  };
  useEffect(() => {
    if (pointer?.p) drawLoupe(pointer.p);
  }, [pointer, loupe, opacity, size, color]);
  const beginPan = () => {
    const ps = [...pointersRef.current.values()];
    if (ps.length < 2) return;
    const a = ps[0],
      b = ps[1];
    gestureRef.current = {
      kind: 'pan',
      mid: {
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2
      },
      distance: Math.hypot(a.x - b.x, a.y - b.y),
      pan,
      zoom
    };
    setPointer(null);
  };
  const down = e => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointersRef.current.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY
    });
    if (pointersRef.current.size >= 2) {
      beginPan();
      return;
    }
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      setZoom(1);
      setPan({
        x: 0,
        y: 0
      });
      lastTapRef.current = 0;
      return;
    }
    lastTapRef.current = now;
    const client = offsetClient(e),
      p = pointFromClient(client);
    setPointer({
      ...client,
      p
    });
    drawLoupe(p);
    if (tool === 'fill') {
      fill(p);
      return;
    }
    checkpoint();
    gestureRef.current = {
      kind: 'draw',
      pointerId: e.pointerId,
      point: p
    };
    paint(p, p);
  };
  const move = e => {
    if (!pointersRef.current.has(e.pointerId)) return;
    e.preventDefault();
    pointersRef.current.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY
    });
    const g = gestureRef.current;
    if (pointersRef.current.size >= 2) {
      if (g?.kind !== 'pan') beginPan();
      const pg = gestureRef.current,
        ps = [...pointersRef.current.values()],
        a = ps[0],
        b = ps[1],
        mid = {
          x: (a.x + b.x) / 2,
          y: (a.y + b.y) / 2
        },
        distance = Math.hypot(a.x - b.x, a.y - b.y),
        nextZoom = Math.max(.5, Math.min(8, pg.zoom * distance / Math.max(1, pg.distance)));
      setZoom(nextZoom);
      setPan({
        x: pg.pan.x + mid.x - pg.mid.x,
        y: pg.pan.y + mid.y - pg.mid.y
      });
      return;
    }
    if (!g || g.kind !== 'draw' || g.pointerId !== e.pointerId) return;
    const client = offsetClient(e),
      p = pointFromClient(client);
    setPointer({
      ...client,
      p
    });
    drawLoupe(p);
    paint(g.point, p);
    g.point = p;
  };
  const up = e => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2 && gestureRef.current?.kind === 'pan') gestureRef.current = null;
    if (!pointersRef.current.size) {
      gestureRef.current = null;
      setPointer(null);
    }
    setHistoryTick(v => v + 1);
    flushCompositePreview();
  };
  const resetOriginal = () => {
      if (!dirty || window.confirm('編集中の内容を破棄して元マスクを再読込しますか？')) {
        restore(originalRef.current);
        historyRef.current = {
          undo: [],
          redo: []
        };
        setDirty(false);
        setHistoryTick(v => v + 1);
      }
    },
    clearAll = () => {
      if (window.confirm('現在のマスクを全消去しますか？')) {
        checkpoint();
        context().clearRect(0, 0, maskRef.current.width, maskRef.current.height);
        setDirty(true);
        setHistoryTick(v => v + 1);
      }
    },
    cleanOutside = () => {
      const c = maskRef.current,
        image = context().getImageData(0, 0, c.width, c.height),
        outside = outsideRef.current;
      let changed = false;
      for (let p = 0; p < outside.length; p++) {
        const i = p * 4;
        if (outside[p] && image.data[i + 3]) {
          image.data[i] = image.data[i + 1] = image.data[i + 2] = image.data[i + 3] = 0;
          changed = true;
        }
      }
      if (!changed) return;
      checkpoint();
      context().putImageData(image, 0, 0);
      setDirty(true);
      setHistoryTick(v => v + 1);
    };
  const exportPng = () => {
    const c = maskRef.current,
      image = normalizeMask(context().getImageData(0, 0, c.width, c.height), outsideRef.current);
    context().putImageData(image, 0, 0);
    c.toBlob(blob => {
      const a = document.createElement('a'),
        url = URL.createObjectURL(blob);
      a.href = url;
      a.download = `${target.id}-dye-mask.PNG`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setDirty(false);
    }, 'image/png');
  };
  const tryInGame = () => {
    const c = maskRef.current;
    if (!c || !ready) return;
    const image = normalizeMask(context().getImageData(0, 0, c.width, c.height), outsideRef.current, dyeRegionCount(target.baseId));
    context().putImageData(image, 0, 0);
    c.toBlob(blob => {
      if (blob) onTryInGame(target, blob, previewColors);
    }, 'image/png');
  };
  const MASK_PALETTE = [['red', '赤', '#f00'], ['green', '緑', '#080'], ['blue', '青', '#00f'], ['yellow', '黄', '#880'], ['magenta', 'マゼンタ', '#808']];
  const close = () => {
      if (confirmDiscard()) onClose();
    },
    colorButton = (id, label, bg) => React.createElement("button", {
      onClick: () => setColor(id),
      "aria-pressed": color === id,
      className: `min-h-[42px] rounded-xl border-2 text-[9px] font-black ${color === id ? 'border-white' : 'border-transparent'}`,
      style: {
        backgroundColor: bg
      }
    }, label),
    history = historyRef.current,
    filtered = targets.map((t, i) => ({
      t,
      i
    })).filter(({
      t
    }) => t.name.includes(search) || t.baseId.toLowerCase().includes(search.toLowerCase()));
  return React.createElement("main", {
    className: `${active ? 'flex' : 'hidden'} fixed inset-0 z-50 flex-col overflow-hidden bg-slate-950`,
    style: {
      paddingTop: 'max(.25rem,env(safe-area-inset-top))'
    }
  }, React.createElement("header", {
    className: "flex h-10 shrink-0 items-center px-1"
  }, React.createElement("button", {
    onClick: close,
    className: "min-h-[40px] min-w-[40px]"
  }, React.createElement(ArrowLeft, {
    size: 20
  })), React.createElement("div", {
    className: "min-w-0"
  }, React.createElement("small", {
    className: "block text-[7px] font-black text-cyan-400"
  }, "DEBUG・メモリ上だけ／再読込で消去"), React.createElement("h2", {
    className: "truncate text-[11px] font-black"
  }, "汎用染色マスクエディタ")), React.createElement("button", {
    onClick: exportPng,
    disabled: !ready,
    className: "ml-auto min-h-[36px] rounded-xl bg-cyan-600 px-2 text-[8px] font-black disabled:opacity-40"
  }, "PNG書出")), React.createElement("section", {
    className: "shrink-0 px-2 pb-1"
  }, React.createElement("div", {
    className: "grid grid-cols-[38px_1fr_38px] gap-1"
  }, React.createElement("button", {
    onClick: () => selectTarget((targetIndex - 1 + targets.length) % targets.length),
    className: "rounded-lg bg-slate-800",
    "aria-label": "前のモンスター"
  }, "←"), React.createElement("select", {
    "aria-label": "モンスター選択",
    value: targetIndex,
    onChange: e => selectTarget(+e.target.value),
    className: "min-h-[34px] min-w-0 rounded-lg bg-slate-800 px-2 text-[9px] font-black"
  }, targets.map((t, i) => React.createElement("option", {
    key: t.baseId,
    value: i
  }, t.name, "／", t.hasMask ? '染色マスクあり' : '染色マスクなし'))), React.createElement("button", {
    onClick: () => selectTarget((targetIndex + 1) % targets.length),
    className: "rounded-lg bg-slate-800",
    "aria-label": "次のモンスター"
  }, "→")), React.createElement("input", {
    value: search,
    onChange: e => setSearch(e.target.value),
    list: "dye-mask-monsters",
    placeholder: "名前検索",
    className: "mt-1 min-h-[30px] w-full rounded-lg bg-slate-800 px-2 text-[9px]"
  }), React.createElement("datalist", {
    id: "dye-mask-monsters"
  }, filtered.map(({
    t
  }) => React.createElement("option", {
    key: t.baseId,
    value: t.name
  }))), search && filtered.length > 0 && React.createElement("button", {
    onClick: () => {
      selectTarget(filtered[0].i);
      setSearch('');
    },
    className: "mt-1 w-full rounded bg-cyan-900 py-1 text-[8px]"
  }, "「", filtered[0].t.name, "」を選択"), React.createElement("p", {
    className: `text-center text-[8px] font-black ${target.hasMask ? 'text-emerald-300' : 'text-amber-300'}`
  }, target.name, "・", target.hasMask ? '既存の染色マスクを読込' : '染色マスクなし（完全透明から開始）', dirty ? '・未書き出し' : '')), React.createElement("div", {
    className: "grid shrink-0 grid-cols-4 gap-1 px-2"
  }, [['composite', '合成'], ['body', '本体のみ'], ['mask', 'マスクのみ'], ['boundary', '境界確認']].map(([id, label]) => React.createElement("button", {
    key: id,
    onClick: () => setView(id),
    className: `min-h-[30px] rounded-lg text-[8px] font-black ${view === id ? 'bg-cyan-700' : 'bg-slate-800'}`
  }, label))), React.createElement("section", {
    className: "relative m-2 min-h-0 flex-1 overflow-hidden rounded-xl bg-slate-600",
    style: {
      touchAction: 'none'
    },
    onPointerDown: down,
    onPointerMove: move,
    onPointerUp: up,
    onPointerCancel: up
  }, error ? React.createElement("p", {
    className: "p-4 text-center text-red-200"
  }, error) : !ready && React.createElement("p", {
    className: "p-4 text-center"
  }, "画像を読み込み中…"), React.createElement("div", {
    className: "absolute inset-0 flex items-center justify-center",
    style: {
      transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})`,
      pointerEvents: ready ? 'auto' : 'none'
    }
  }, React.createElement("div", {
    className: "relative max-h-full max-w-full",
    style: {
      height: '100%',
      aspectRatio: `${imageSize.width} / ${imageSize.height}`
    }
  }, view === 'composite' && previewMaskUrl && React.createElement(DyedMonsterImage, {
    baseId: target.baseId,
    src: target.imageUrl,
    alt: `${target.name}合成`,
    masuColors: previewColors,
    debugMaskPlacement: {
      maskUrl: previewMaskUrl
    },
    className: "absolute inset-0 h-full w-full object-contain"
  }), React.createElement("canvas", {
    ref: bodyRef,
    "aria-label": `${target.name}本体レイヤー`,
    className: "absolute inset-0 h-full w-full",
    style: {
      display: view === 'mask' || view === 'composite' ? 'none' : 'block'
    }
  }), React.createElement("canvas", {
    ref: maskRef,
    "aria-label": "染色マスク編集レイヤー",
    className: "absolute inset-0 h-full w-full",
    style: {
      display: view === 'body' ? 'none' : 'block',
      opacity: view === 'composite' ? 0 : view === 'boundary' ? opacity / 100 : 1
    }
  }), view === 'boundary' && outlineRef.current && React.createElement("img", {
    src: outlineRef.current.toDataURL(),
    alt: "本体の外周",
    className: "pointer-events-none absolute inset-0 h-full w-full"
  }), React.createElement("canvas", {
    ref: warningRef,
    "aria-label": "本体範囲外のマスク警告",
    className: "pointer-events-none absolute inset-0 h-full w-full",
    style: {
      display: view === 'boundary' ? 'block' : 'none'
    }
  }))), loupe && pointer && React.createElement("canvas", {
    ref: loupeRef,
    width: "120",
    height: "120",
    "aria-label": "拡大鏡",
    className: "pointer-events-none absolute left-2 top-2 rounded-full border-2 border-white bg-slate-950 shadow-xl"
  }), pointer && React.createElement("div", {
    className: "pointer-events-none fixed z-10 rounded-full border-2",
    style: {
      left: pointer.x - size * zoom / 2,
      top: pointer.y - size * zoom / 2,
      width: size * zoom,
      height: size * zoom,
      borderColor: colorCss[color],
      background: color === 'eraser' ? 'repeating-linear-gradient(45deg,transparent,transparent 3px,rgba(255,255,255,.7) 3px,rgba(255,255,255,.7) 5px)' : 'transparent'
    }
  }, React.createElement("span", {
    className: "absolute left-1/2 top-1/2 h-px w-3 -translate-x-1/2 bg-white"
  }), React.createElement("span", {
    className: "absolute left-1/2 top-1/2 h-3 w-px -translate-y-1/2 bg-white"
  }))), React.createElement("section", {
    className: "shrink-0 rounded-t-2xl border-t-2 border-cyan-400 bg-slate-900 px-2 pt-1",
    style: {
      paddingBottom: 'max(.4rem,env(safe-area-inset-bottom))'
    }
  }, React.createElement("div", {
    className: "grid grid-cols-5 gap-1"
  }, MASK_PALETTE.slice(0, Math.max(3, dyeRegionCount(target.baseId))).map(([id, label, bg], idx) => React.createElement(React.Fragment, {
    key: id
  }, colorButton(id, `${'①②③④⑤'[idx]}${label}`, bg))), colorButton('eraser', '消す', '#475569'), React.createElement("button", {
    onClick: undo,
    disabled: !history.undo.length,
    className: "rounded-xl bg-slate-700 text-[7px] disabled:opacity-30"
  }, "Undo"), React.createElement("button", {
    onClick: redo,
    disabled: !history.redo.length,
    className: "rounded-xl bg-slate-700 text-[7px] disabled:opacity-30"
  }, "Redo"), React.createElement("button", {
    onClick: () => setTool('brush'),
    className: `rounded-xl text-[7px] ${tool === 'brush' ? 'bg-violet-700' : 'bg-slate-700'}`
  }, "ブラシ"), React.createElement("button", {
    onClick: () => setTool('fill'),
    className: `rounded-xl text-[7px] ${tool === 'fill' ? 'bg-violet-700' : 'bg-slate-700'}`
  }, "塗りつぶし")), React.createElement("div", {
    className: "mt-1 grid grid-cols-3 gap-1"
  }, React.createElement("button", {
    onClick: tryInGame,
    disabled: !ready,
    className: "min-h-[38px] rounded-lg bg-fuchsia-700 text-[8px] font-black disabled:opacity-40"
  }, "ゲームで試す"), React.createElement("button", {
    onClick: () => onReleaseTemporary(target.baseId),
    disabled: !temporaryMasks[target.baseId],
    className: "rounded-lg bg-amber-800 text-[7px] font-black disabled:opacity-30"
  }, "一時反映を解除"), React.createElement("button", {
    onClick: onReleaseAllTemporary,
    disabled: !Object.keys(temporaryMasks).length,
    className: "rounded-lg bg-red-900 text-[8px] font-black disabled:opacity-30"
  }, "全て解除")), temporaryMasks[target.baseId] && React.createElement("p", {
    className: "pt-0.5 text-center text-[8px] font-black text-fuchsia-300"
  }, "● 一時反映中"), React.createElement("button", {
    onClick: () => setDetails(v => !v),
    className: "mt-1 min-h-[28px] w-full rounded-lg bg-slate-700 text-[8px]"
  }, "詳細 ", details ? '▲' : '▼'), details && React.createElement("div", {
    className: "mt-1 grid grid-cols-2 gap-2 rounded-xl bg-slate-800 p-2 text-[8px]"
  }, React.createElement("div", {
    className: "col-span-2 grid grid-cols-3 gap-1"
  }, Array.from({
    length: dyeRegionCount(target.baseId)
  }, (_, idx) => React.createElement("label", {
    key: idx,
    className: "text-[7px] text-fuchsia-200"
  }, "染色", '①②③④⑤'[idx], React.createElement("select", {
    value: previewColors[idx] || '',
    onChange: e => setPreviewColors(current => {
      const next = [...current];
      next[idx] = e.target.value || null;
      return next;
    }),
    className: "block min-h-[28px] w-full rounded bg-slate-700 text-[8px]"
  }, React.createElement("option", {
    value: ""
  }, "元の色"), Object.keys(MASU_COLOR_TARGET).map(id => React.createElement("option", {
    key: id,
    value: id
  }, MASU_COLOR_LABELS[id])))))), React.createElement("label", null, "ブラシ ", size, "px", React.createElement("input", {
    className: "block w-full",
    type: "range",
    min: "2",
    max: "100",
    step: "2",
    value: size,
    onChange: e => setSize(+e.target.value)
  })), React.createElement("label", null, "透明度 ", opacity, "%", React.createElement("input", {
    className: "block w-full",
    type: "range",
    min: "25",
    max: "100",
    step: "25",
    value: opacity,
    onChange: e => setOpacity(+e.target.value)
  })), React.createElement("label", null, "ポインター距離", React.createElement("select", {
    value: pointerDistance,
    onChange: e => setPointerDistance(+e.target.value),
    className: "block w-full bg-slate-700"
  }, [0, 30, 50, 70].map(n => React.createElement("option", {
    key: n,
    value: n
  }, n, "px")))), React.createElement("label", null, "方向", React.createElement("select", {
    value: pointerDirection,
    onChange: e => setPointerDirection(e.target.value),
    className: "block w-full bg-slate-700"
  }, React.createElement("option", {
    value: "up"
  }, "真上"), React.createElement("option", {
    value: "left"
  }, "左上"), React.createElement("option", {
    value: "right"
  }, "右上"))), React.createElement("button", {
    onClick: () => setLoupe(v => !v),
    className: "rounded bg-slate-700"
  }, "拡大鏡 ", loupe ? 'ON' : 'OFF'), React.createElement("button", {
    onClick: () => {
      setZoom(1);
      setPan({
        x: 0,
        y: 0
      });
    },
    className: "rounded bg-slate-700"
  }, "全体表示"), React.createElement("button", {
    onClick: cleanOutside,
    className: "rounded bg-fuchsia-900"
  }, "範囲外を掃除"), React.createElement("button", {
    onClick: clearAll,
    className: "rounded bg-red-900"
  }, "全消去"), React.createElement("button", {
    onClick: resetOriginal,
    className: "rounded bg-amber-900"
  }, "元マスク再読込")), React.createElement("p", {
    className: "pt-1 text-center text-[7px] text-slate-400"
  }, "1本指：描画・2本指：パン/ピンチ・ダブルタップ：全体表示・", Math.round(zoom * 100), "%")));
};
function PressRepeatButton({
  onPress,
  disabled,
  className,
  children,
  ...props
}) {
  const delayRef = useRef(null),
    repeatRef = useRef(null),
    longPressedRef = useRef(false);
  const clearPress = useCallback(() => {
    if (delayRef.current !== null) clearTimeout(delayRef.current);
    if (repeatRef.current !== null) clearInterval(repeatRef.current);
    delayRef.current = repeatRef.current = null;
  }, []);
  useEffect(() => clearPress, [clearPress]);
  const startPress = event => {
    if (disabled || event.pointerType === 'mouse' && event.button !== 0) return;
    clearPress();
    longPressedRef.current = false;
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {}
    delayRef.current = setTimeout(() => {
      longPressedRef.current = true;
      onPress();
      repeatRef.current = setInterval(onPress, 110);
    }, 420);
  };
  const clickPress = event => {
    if (longPressedRef.current) {
      longPressedRef.current = false;
      event.preventDefault();
      return;
    }
    onPress();
  };
  return React.createElement("button", _extends({
    type: "button",
    disabled: disabled,
    onPointerDown: startPress,
    onPointerUp: clearPress,
    onPointerCancel: clearPress,
    onLostPointerCapture: clearPress,
    onClick: clickPress,
    className: className,
    style: {
      touchAction: 'manipulation',
      WebkitTouchCallout: 'none'
    }
  }, props), children);
}
const RHYTHM_CLEAR_FLASH_MS = 260;
const RHYTHM_JUDGMENT_DISPLAY_MS = 450;
const RHYTHM_MONSTER_ABILITY_DISPLAY_MS = 1400;
const rhythmInputKey = (kind, id) => `${kind}:${id}`;
const RHYTHM_END_FADE_MS = 1400;
const RHYTHM_END_FADE_MARGIN_MS = 1500;
const RHYTHM_NOTE_TRAVEL_BASE_MS = 2150;
const RHYTHM_NOTE_TRAVEL_MS_POINTS = Object.freeze([7000, 6000, 5000, 4000, 3000, RHYTHM_NOTE_TRAVEL_BASE_MS, 1680, 1300, 1020, 800, 630, 500]);
const rhythmTravelMsForSpeed = value => {
  const raw = value == null || value === '' ? NaN : Number(value),
    fallback = DEFAULT_RHYTHM_SETTINGS.noteSpeed;
  const speed = Math.max(RHYTHM_NOTE_SPEED_MIN, Math.min(RHYTHM_NOTE_SPEED_MAX, Number.isFinite(raw) ? raw : fallback));
  const offset = speed - RHYTHM_NOTE_SPEED_MIN;
  const index = Math.max(0, Math.min(RHYTHM_NOTE_TRAVEL_MS_POINTS.length - 2, Math.floor(offset)));
  const from = RHYTHM_NOTE_TRAVEL_MS_POINTS[index],
    to = RHYTHM_NOTE_TRAVEL_MS_POINTS[index + 1];
  return Math.round(from + (to - from) * (offset - index));
};
const rhythmSnapOptionValue = (value, min, max, step) => {
  const raw = Number(value);
  if (!Number.isFinite(raw)) return min;
  const snapped = min + Math.round((raw - min) / step) * step;
  return Math.max(min, Math.min(max, Number(snapped.toFixed(6))));
};
const rhythmNudgeOptionValue = (value, min, max, step, amount) => rhythmSnapOptionValue(Number(value) + Number(amount), min, max, step);
const RhythmLandscapeHint = ({
  className = ''
}) => React.createElement("p", {
  "data-rhythm-landscape-hint": true,
  className: `hidden portrait:block rounded-xl border border-cyan-300/30 bg-cyan-500/10 px-2 py-1 text-[9px] font-bold leading-relaxed text-cyan-100 ${className}`,
  style: JA_WRAP_STYLE
}, jaWrap('📱 横画面にも対応しています。端末を横にすると、曲の一覧と選んだ曲を左右に並べて見られます。曲選びの「🔄 横」ボタンからも切り替えられます。'));
const screenOrientationApi = () => {
  if (typeof window === 'undefined') return null;
  const o = window.screen && window.screen.orientation;
  return o && typeof o.lock === 'function' ? o : null;
};
const deviceIsLandscape = () => {
  if (typeof window === 'undefined') return false;
  if (typeof window.matchMedia === 'function') return window.matchMedia('(orientation: landscape)').matches;
  const w = Number(window.innerWidth),
    h = Number(window.innerHeight);
  if (w > 0 && h > 0) return w > h;
  const o = window.screen && window.screen.orientation;
  if (o && typeof o.type === 'string') return o.type.indexOf('landscape') === 0;
  return false;
};
const orientationIsLandscape = () => {
  const device = deviceIsLandscape();
  return RHYTHM_VIEW_ROTATION.active() ? !device : device;
};
let screenOrientationLockedByUs = false;
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) screenOrientationLockedByUs = false;
  });
}
const waitForScreenOrientation = (want, timeoutMs = 900) => {
  const wantLandscape = want === 'landscape';
  if (orientationIsLandscape() === wantLandscape) return Promise.resolve(true);
  if (typeof window === 'undefined') return Promise.resolve(false);
  return new Promise(resolve => {
    let settled = false;
    const orientation = window.screen && window.screen.orientation;
    const mql = typeof window.matchMedia === 'function' ? window.matchMedia('(orientation: landscape)') : null;
    const cleanup = () => {
      clearTimeout(timer);
      if (orientation && orientation.removeEventListener) orientation.removeEventListener('change', onChange);
      if (mql) {
        if (mql.removeEventListener) mql.removeEventListener('change', onChange);else if (mql.removeListener) mql.removeListener(onChange);
      }
      if (typeof window.removeEventListener === 'function') window.removeEventListener('resize', onChange);
    };
    const finish = value => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(value);
    };
    const onChange = () => {
      if (orientationIsLandscape() === wantLandscape) finish(true);
    };
    const timer = setTimeout(() => finish(orientationIsLandscape() === wantLandscape), timeoutMs);
    if (orientation && orientation.addEventListener) orientation.addEventListener('change', onChange);
    if (mql) {
      if (mql.addEventListener) mql.addEventListener('change', onChange);else if (mql.addListener) mql.addListener(onChange);
    }
    if (typeof window.addEventListener === 'function') window.addEventListener('resize', onChange);
  });
};
const lockScreenOrientation = async target => {
  const orientation = screenOrientationApi();
  const root = typeof document !== 'undefined' ? document.documentElement : null;
  if (!orientation || !root) return false;
  if (!document.fullscreenElement && typeof root.requestFullscreen === 'function') {
    try {
      await root.requestFullscreen({
        navigationUI: 'hide'
      });
    } catch (_) {}
  }
  try {
    await orientation.lock(target);
  } catch (_) {
    return false;
  }
  if (!(await waitForScreenOrientation(target))) return false;
  screenOrientationLockedByUs = true;
  return true;
};
let forcedRotationWantLandscape = null;
const applyForcedRotation = wantLandscape => {
  forcedRotationWantLandscape = wantLandscape;
  if (deviceIsLandscape() === wantLandscape) {
    RHYTHM_VIEW_ROTATION.set(0);
    return 'already';
  }
  RHYTHM_VIEW_ROTATION.set(RHYTHM_VIEW_ROTATION.preferredAngle());
  return 'rotated';
};
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  const recheck = () => {
    if (forcedRotationWantLandscape === null) return;
    applyForcedRotation(forcedRotationWantLandscape);
  };
  window.addEventListener('orientationchange', recheck);
  window.addEventListener('resize', recheck);
  if (typeof window.matchMedia === 'function') {
    const mql = window.matchMedia('(orientation: landscape)');
    if (mql.addEventListener) mql.addEventListener('change', recheck);else if (mql.addListener) mql.addListener(recheck);
  }
}
const applyScreenOrientation = async target => {
  const wantLandscape = target === 'landscape';
  RHYTHM_VIEW_ROTATION.set(0);
  if (await lockScreenOrientation(target)) return 'device';
  const done = applyForcedRotation(wantLandscape);
  return done === 'rotated' ? 'forced' : done === 'already' ? 'already' : '';
};
const releaseScreenOrientation = () => {
  const hadForcedRotation = RHYTHM_VIEW_ROTATION.active();
  forcedRotationWantLandscape = null;
  RHYTHM_VIEW_ROTATION.set(0);
  if (!screenOrientationLockedByUs) return hadForcedRotation;
  screenOrientationLockedByUs = false;
  const orientation = screenOrientationApi();
  if (orientation && typeof orientation.unlock === 'function') {
    try {
      orientation.unlock();
    } catch (_) {}
  }
  if (typeof document !== 'undefined' && document.fullscreenElement && typeof document.exitFullscreen === 'function') {
    try {
      document.exitFullscreen();
    } catch (_) {}
  }
  return true;
};
const screenOrientationStateLine = () => {
  if (typeof window === 'undefined') return '';
  const o = window.screen && window.screen.orientation;
  const type = o && typeof o.type === 'string' ? o.type : 'なし';
  const angle = o && Number.isFinite(Number(o.angle)) ? `${Number(o.angle)}度` : '不明';
  const full = typeof document !== 'undefined' && document.fullscreenElement ? 'あり' : 'なし';
  const rot = RHYTHM_VIEW_ROTATION.active() ? `${RHYTHM_VIEW_ROTATION.get()}度` : 'なし';
  const lock = screenOrientationApi() ? 'あり' : 'なし';
  return `画面 ${window.innerWidth}×${window.innerHeight} / 端末 ${type} ${angle} / 全画面 ${full} / 回す機能 ${lock} / 絵の回転 ${rot}`;
};
const useRhythmForcedRotationStyle = () => {
  const [angle, setAngle] = useState(() => RHYTHM_VIEW_ROTATION.get());
  const [, bumpSize] = useState(0);
  useEffect(() => {
    setAngle(RHYTHM_VIEW_ROTATION.get());
    return RHYTHM_VIEW_ROTATION.subscribe(setAngle);
  }, []);
  useEffect(() => {
    if (angle === 0 || typeof window === 'undefined') return undefined;
    const onResize = () => bumpSize(n => n + 1);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, [angle]);
  return angle === 0 ? null : RHYTHM_VIEW_ROTATION.frameStyle();
};
const rhythmQuietModeCan = () => ({
  fullscreen: typeof document !== 'undefined' && typeof document.documentElement?.requestFullscreen === 'function',
  wakeLock: typeof navigator !== 'undefined' && !!navigator.wakeLock && typeof navigator.wakeLock.request === 'function'
});
const rhythmQuietModeSupportText = () => {
  const can = rhythmQuietModeCan();
  const tail = '通知そのものを止めることはブラウザからはできないので、確実に止めたいときは端末の「集中モード」もお使いください。';
  if (can.fullscreen && can.wakeLock) return `この端末では、演奏のあいだだけ全画面にして、画面が消えないようにできます。全画面のあいだは画面1番上の通知バーが隠れるので、通知が降りてくる表示も出にくくなります。${tail}`;
  if (can.fullscreen) return `この端末では、演奏のあいだだけ全画面にできます。全画面のあいだは画面1番上の通知バーが隠れます。画面が消えないようにする機能はこのブラウザにはありません。${tail}`;
  if (can.wakeLock) return `この端末では、演奏のあいだ画面が消えないようにできます。全画面にする機能がこのブラウザには無いため、通知バーは隠せません。${tail}`;
  return `この端末のブラウザでは、全画面にすることも画面が消えないようにすることもできません。ONにしても何も起きないので、通知を止めたいときは端末の「集中モード」をお使いください。`;
};
const RHYTHM_QUIET_MODE = (() => {
  let fullscreenByUs = false,
    wakeLock = null,
    watching = false;
  const reacquire = async () => {
    if (!wakeLock && !watching) return;
    if (typeof document === 'undefined' || document.visibilityState !== 'visible') return;
    if (wakeLock) return;
    try {
      wakeLock = await navigator.wakeLock.request('screen');
    } catch (_) {}
  };
  const onVisibility = () => {
    reacquire();
  };
  const enter = async () => {
    const can = rhythmQuietModeCan();
    if (can.fullscreen && !document.fullscreenElement) {
      try {
        await document.documentElement.requestFullscreen({
          navigationUI: 'hide'
        });
        fullscreenByUs = true;
      } catch (_) {}
    }
    if (can.wakeLock && !wakeLock) {
      try {
        wakeLock = await navigator.wakeLock.request('screen');
        if (!watching) {
          watching = true;
          document.addEventListener('visibilitychange', onVisibility);
        }
      } catch (_) {}
    }
    return fullscreenByUs || !!wakeLock;
  };
  const exit = async () => {
    if (wakeLock) {
      try {
        await wakeLock.release();
      } catch (_) {}
      wakeLock = null;
    }
    if (watching) {
      watching = false;
      document.removeEventListener('visibilitychange', onVisibility);
    }
    if (fullscreenByUs) {
      fullscreenByUs = false;
      if (typeof document !== 'undefined' && document.fullscreenElement && typeof document.exitFullscreen === 'function') {
        try {
          await document.exitFullscreen();
        } catch (_) {}
      }
    }
  };
  return {
    enter,
    exit,
    can: rhythmQuietModeCan
  };
})();
const RhythmOrientationButton = ({
  className = ''
}) => {
  const [landscape, setLandscape] = useState(() => orientationIsLandscape());
  const [note, setNote] = useState('');
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const mql = window.matchMedia('(orientation: landscape)');
    const onChange = () => setLandscape(orientationIsLandscape());
    onChange();
    if (mql.addEventListener) mql.addEventListener('change', onChange);else if (mql.addListener) mql.addListener(onChange);
    const unsubscribe = RHYTHM_VIEW_ROTATION.subscribe(onChange);
    return () => {
      if (mql.removeEventListener) mql.removeEventListener('change', onChange);else if (mql.removeListener) mql.removeListener(onChange);
      unsubscribe();
    };
  }, []);
  const [busy, setBusy] = useState(false);
  const target = landscape ? 'portrait' : 'landscape';
  const label = landscape ? '縦画面にする' : '横画面にする';
  const wanted = landscape ? '縦' : '横';
  const toggle = async () => {
    if (busy) return;
    setBusy(true);
    setNote('');
    try {
      const how = await applyScreenOrientation(target);
      setLandscape(orientationIsLandscape());
      if (how === 'device') return;
      if (how === 'already') return;
      if (how === 'forced') {
        setNote(`本体の向きが変わらなかったので、画面の表示を${wanted}向きに回しました。本体を${wanted}向きに持ち替えてください`);
        return;
      }
      setNote(`画面を${wanted}にできませんでした。お手数ですが本体を${wanted}向きにしてお使いください。\n${screenOrientationStateLine()}`);
    } finally {
      setBusy(false);
    }
  };
  const pcLike = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(hover: hover) and (pointer: fine)').matches && Math.min(window.innerWidth || 0, window.innerHeight || 0) >= 600;
  const rotatedNow = typeof RHYTHM_VIEW_ROTATION === 'object' && !!RHYTHM_VIEW_ROTATION && typeof RHYTHM_VIEW_ROTATION.active === 'function' && RHYTHM_VIEW_ROTATION.active();
  if (pcLike && !rotatedNow && note === '') return null;
  return React.createElement("div", {
    className: `relative shrink-0 ${className}`
  }, React.createElement("button", {
    "data-rhythm-orientation-toggle": true,
    "data-orientation": landscape ? 'landscape' : 'portrait',
    "aria-label": label,
    title: label,
    onClick: toggle,
    disabled: busy,
    "aria-busy": busy ? 'true' : undefined,
    className: "flex min-h-[44px] min-w-[40px] flex-col items-center justify-center rounded-xl border border-white/15 bg-slate-900/80 px-1 leading-none text-slate-100 disabled:opacity-60"
  }, React.createElement("span", {
    className: "whitespace-nowrap text-[10px] font-black leading-none"
  }, landscape ? '縦画面' : '横画面')), note !== '' && React.createElement("p", {
    "data-rhythm-orientation-note": true,
    role: "status",
    onClick: () => setNote(''),
    style: {
      whiteSpace: 'pre-line',
      top: '50%',
      transform: 'translateY(-50%)',
      left: 'calc(var(--mh-sa-left, 0px) + 16px)',
      right: 'calc(var(--mh-sa-right, 0px) + 16px)'
    },
    className: "fixed z-[90000] mx-auto max-w-lg rounded-xl border border-amber-300/60 bg-slate-950/95 px-3 py-1.5 text-[10px] font-bold leading-snug text-amber-100 shadow-lg"
  }, note, React.createElement("span", {
    className: "mt-1 block text-[10px] font-black text-amber-300/80"
  }, "タップで閉じる")));
};
const RHYTHM_CALIBRATION_MAX_MS = RHYTHM_TIMING_OFFSET_MAX_MS;
const RHYTHM_CALIBRATION_STEP_MS = RHYTHM_TIMING_OFFSET_STEP_MS;
const RHYTHM_CALIBRATION_OUTLIER_FLOOR_MS = 12;
const RHYTHM_CALIBRATION_MIN_USED = 4;
const RHYTHM_CALIBRATION_STABLE_SPREAD_MS = 25;
const rhythmCalibrationMedian = sorted => {
  const count = sorted.length;
  if (!count) return 0;
  const middle = count >> 1;
  return count % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};
const rhythmCalibrationOffsetFromTaps = deltas => {
  const list = (Array.isArray(deltas) ? deltas : []).filter(value => typeof value === 'number' && Number.isFinite(value)).sort((a, b) => a - b);
  if (!list.length) return null;
  const center = rhythmCalibrationMedian(list);
  const mad = rhythmCalibrationMedian(list.map(value => Math.abs(value - center)).sort((a, b) => a - b));
  const limit = Math.max(mad * 3, RHYTHM_CALIBRATION_OUTLIER_FLOOR_MS);
  const inside = list.filter(value => Math.abs(value - center) <= limit);
  const used = inside.length >= Math.min(RHYTHM_CALIBRATION_MIN_USED, list.length) ? inside : list;
  const mean = used.reduce((sum, value) => sum + value, 0) / used.length;
  const variance = used.reduce((sum, value) => sum + (value - mean) * (value - mean), 0) / used.length;
  const spread = Math.sqrt(variance);
  const stepped = Math.round(mean / RHYTHM_CALIBRATION_STEP_MS) * RHYTHM_CALIBRATION_STEP_MS;
  return {
    offsetMs: Math.max(-RHYTHM_CALIBRATION_MAX_MS, Math.min(RHYTHM_CALIBRATION_MAX_MS, stepped)),
    usedCount: used.length,
    droppedCount: list.length - used.length,
    rawMeanMs: Math.round(mean),
    medianMs: Math.round(center),
    spreadMs: Math.round(spread),
    stable: spread <= RHYTHM_CALIBRATION_STABLE_SPREAD_MS
  };
};
const rhythmEventRewardItem = reward => {
  if (!reward || typeof reward !== 'object') return null;
  if (reward.kind === 'speciesFruit') {
    const item = speciesTranscendFruitItems()[reward.lineageId];
    return item ? {
      id: item.id,
      name: item.name,
      emoji: item.emoji || '🍇'
    } : null;
  }
  if (reward.kind === 'heroProof') return {
    id: HERO_PROOF_ITEM_ID,
    name: HERO_PROOF_ITEM.name,
    emoji: HERO_PROOF_ITEM.emoji
  };
  if (reward.kind === 'heroProofShard') return {
    id: HERO_PROOF_SHARD_ITEM_ID,
    name: HERO_PROOF_SHARD_ITEM.name,
    emoji: HERO_PROOF_SHARD_ITEM.emoji
  };
  if (reward.kind === 'rainbowFruit') return {
    id: RAINBOW_TRANSCEND_FRUIT_ITEM_ID,
    name: RAINBOW_TRANSCEND_FRUIT_ITEM.name,
    emoji: '🌈'
  };
  return null;
};
const RhythmEventBanner = ({
  event,
  className = ''
}) => {
  const src = rhythmEventBanner(event);
  const [failed, setFailed] = React.useState(false);
  React.useEffect(() => {
    setFailed(false);
  }, [src]);
  if (!src || failed) return null;
  return React.createElement("img", {
    "data-rhythm-event-banner": true,
    src: src,
    alt: `${event && event.name ? event.name : 'イベント'}の告知`,
    onError: () => setFailed(true),
    loading: "lazy",
    decoding: "async",
    className: `w-full rounded-2xl border border-fuchsia-300/30 ${className}`
  });
};
const rhythmEventGiftRewards = prize => {
  const totals = new Map();
  const add = (type, itemId, amount) => {
    const n = Math.max(0, Math.floor(Number(amount) || 0));
    if (n <= 0) return;
    const key = `${type}:${itemId || ''}`;
    const found = totals.get(key);
    if (found) found.amount += n;else totals.set(key, itemId ? {
      type,
      itemId,
      amount: n
    } : {
      type,
      amount: n
    });
  };
  const beatPointOn = typeof rhythmWeeklyBeatPointActive === 'function' && rhythmWeeklyBeatPointActive(prize && prize.event);
  const addReward = reward => {
    if (!reward) return;
    const item = rhythmEventRewardItem(reward);
    if (item) add(GIFT_ITEM_REWARD_TYPE, item.id, reward.count);
    add('rainbowPsyche', null, reward.psyche);
    add('diamond', null, reward.gold);
    if (beatPointOn) add('beatPoint', null, reward.beatPoint);
  };
  (Array.isArray(prize && prize.prizes) ? prize.prizes : []).forEach(entry => addReward(entry && entry.reward));
  const join = prize && prize.participation;
  if (join) {
    if (join.count > 0 && typeof HERO_PROOF_SHARD_ITEM !== 'undefined') add(GIFT_ITEM_REWARD_TYPE, HERO_PROOF_SHARD_ITEM.id, join.count);
    if (join.heroProof > 0 && typeof HERO_PROOF_ITEM !== 'undefined') add(GIFT_ITEM_REWARD_TYPE, HERO_PROOF_ITEM.id, join.heroProof);
    add('rainbowPsyche', null, join.psyche);
    add('diamond', null, join.gold);
    if (beatPointOn) add('beatPoint', null, join.beatPoint);
  }
  return [...totals.values()];
};
const rhythmEventParticipationText = reward => {
  if (!reward) return '';
  const parts = [];
  if (reward.count > 0) parts.push(`${HERO_PROOF_SHARD_ITEM.emoji} ${HERO_PROOF_SHARD_ITEM.name}×${reward.count.toLocaleString()}`);
  if (reward.heroProof > 0) parts.push(`${HERO_PROOF_ITEM.emoji} ${HERO_PROOF_ITEM.name}×${reward.heroProof.toLocaleString()}`);
  if (reward.gold > 0) parts.push(`💎 ダイヤ×${reward.gold.toLocaleString()}`);
  if (reward.psyche > 0) parts.push(`💗 虹のプシュケー×${reward.psyche.toLocaleString()}`);
  if (reward.beatPoint > 0) parts.push(`🎵 ビートP×${reward.beatPoint.toLocaleString()}`);
  return parts.join(' ／ ');
};
const rhythmEventRewardText = reward => {
  if (!reward) return '';
  const item = rhythmEventRewardItem(reward);
  const parts = [];
  if (item && reward.count > 0) parts.push(`${item.emoji} ${item.name}×${reward.count}`);
  if (reward.psyche > 0) parts.push(`💗 虹のプシュケー×${reward.psyche.toLocaleString()}`);
  if (reward.gold > 0) parts.push(`💎 ダイヤ×${reward.gold.toLocaleString()}`);
  if (reward.beatPoint > 0) parts.push(`🎵 ビートP×${reward.beatPoint.toLocaleString()}`);
  return parts.join(' ／ ');
};
const rhythmScoreFitSize = (text, maxPx, minPx) => {
  let em = 0;
  for (const ch of String(text ?? '')) em += /[0-9]/.test(ch) ? .62 : ch === ',' || ch === '.' ? .3 : .62;
  return `clamp(${minPx}px, calc(100cqw / ${Math.max(1, em * 1.06).toFixed(2)}), ${maxPx}px)`;
};
