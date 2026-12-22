// ===== クラウドに預ける 段1: ログインとログアウトの土台(2026-12-11 開発部クラフト・台帳 r1211-013/014) =====
// 案: docs/progress/google-backup-plan-2026-12-11/PLAN.md / SQL: 同じフォルダの sql/01-cloud-saves.sql
// - 入口は Google(Supabase Auth の OAuth・PKCE)。X ログインはあと回し(r1211-015・使った分だけ払う形のため)。
//   入口の表 CLOUD_AUTH_PROVIDERS には 'x' を残し、あとから画面にボタンを足すだけで並べられるようにしてある。supabase-js は読み込まず REST を直接呼ぶ(外の CDN に頼らない)
// - 公開の印 CLOUD_BACKUP_PUBLIC_RELEASE が false のあいだは、デバッグ設定の「データを用意する」からだけ触れる
// - ★ログインの鍵は mh_ で始まらないキー(mhcloud_*)に置く。引き継ぎコード・.mhsave は localStorage の mh_* を全部写すので、
//   mh_ にすると鍵がコードに混ざって人へ渡ってしまう。既存の mh_* には一切触らない(読みも書きもしない)
// - 預ける・戻すは段2。ここではまだセーブに触れない
// 公開の印 CLOUD_BACKUP_PUBLIC_RELEASE・お知らせの印 CLOUD_BACKUP_NOTICE_RELEASE の本体は 10-core.jsx(2026-12-11 ミハリの指摘:
//   ヘルプの一覧は 19-difficulties-and-rules.jsx の読み込みのときに1回だけ作られるので、印がそれより後ろにあると読めず、ヘルプの注が出なかった)
const CLOUD_AUTH_KEY = 'mhcloud_auth_v1';
const CLOUD_PKCE_KEY = 'mhcloud_pkce_v1';
const CLOUD_PKCE_TTL_MS = 15 * 60 * 1000;
// 連携が知らないうちに外れた印 { v:1, at }(2026-12-22 総点検72番)。HOME で1回知らせたら消す。つなぎ直した・自分で外したときも消す
const CLOUD_LOST_KEY = 'mhcloud_lost_v1';
// Supabase の入口の名前。X は新しい OAuth 2.0 の入口('x')。古い OAuth 1.0a の入口('twitter')は使わない
// (名前は Supabase の画面で確かめる。違っていたらここだけ直す)
const CLOUD_AUTH_PROVIDERS = Object.freeze({ google: 'google', x: 'x' });
const CLOUD_AUTH_PROVIDER_LABEL = Object.freeze({ google: 'Google', x: 'X' });

const cloudLsGet = (key) => { try { return window.localStorage.getItem(key); } catch (_) { return null; } };
const cloudLsSet = (key, value) => { try { window.localStorage.setItem(key, value); return true; } catch (_) { return false; } };
const cloudLsDel = (key) => { try { window.localStorage.removeItem(key); } catch (_) {} };
const cloudParse = (raw) => { try { return raw ? JSON.parse(raw) : null; } catch (_) { return null; } };

const cloudB64Url = (bytes) => {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const cloudRandomVerifier = () => {
  const bytes = new Uint8Array(48);
  window.crypto.getRandomValues(bytes);
  return cloudB64Url(bytes);
};
const cloudPkceChallenge = async (verifier) => {
  const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return cloudB64Url(new Uint8Array(digest));
};

// ログインから戻る先は「ゲームの入口」(フォルダの URL)に決める(2026-12-11 窓口: Site URL に頼らない)。
// Supabase は Redirect URLs に無い戻る先を Site URL へ置きかえるので、.../index.html で開いた人も
// 入口 https://aknkakykhk-maker.github.io/monhero/monster-hero/ へ戻す(ファイル名・問い合わせ・# を外す)
const CLOUD_AUTH_ENTRY_URL = 'https://aknkakykhk-maker.github.io/monhero/monster-hero/';
const cloudAuthRedirectUrl = () => {
  try {
    const origin = window.location.origin;
    const dir = String(window.location.pathname || '/').replace(/[^/]*$/, '');
    const here = origin + dir;
    // 本番ではいつも決まった入口(Redirect URLs に入れた物と1字も違わない)
    if (CLOUD_AUTH_ENTRY_URL.startsWith(origin + '/')) return CLOUD_AUTH_ENTRY_URL;
    return here;
  } catch (_) { return ''; }
};

// ホーム画面に追加したアプリ(iPhone の navigator.standalone・Android の display-mode: standalone)
// 段4(2026-12-11): ここから開いたときだけ、ログインの戻る先に使い捨ての印 ?mhh= を付ける(PLAN.md §7)
const cloudAuthStandalone = () => {
  try {
    if (window.navigator && window.navigator.standalone === true) return true;
    return !!(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  } catch (_) { return false; }
};
const CLOUD_HANDOFF_PARAM = 'mhh';
const cloudSafeNonce = (v) => (typeof v === 'string' && /^[A-Za-z0-9_-]{32,64}$/.test(v) ? v : '');

// LINE・Instagram などのアプリ内ブラウザは Google がログインを断るので、押す前に止めて知らせる
const cloudAuthInAppBrowser = () => {
  try { return /\bLine\/|Instagram|FBAN|FBAV|FB_IAB|MicroMessenger/i.test(navigator.userAgent || ''); } catch (_) { return false; }
};

// 保存する形: { v:1, access_token, refresh_token, expires_at(秒), user_id, providers:[...], at }
// メールアドレス・名前は持たない(画面にも出さない)
const normalizeCloudSession = (value) => {
  if (!value || typeof value !== 'object') return null;
  const access = typeof value.access_token === 'string' ? value.access_token : '';
  const refresh = typeof value.refresh_token === 'string' ? value.refresh_token : '';
  const userId = typeof value.user_id === 'string' && /^[0-9a-f-]{36}$/i.test(value.user_id) ? value.user_id : '';
  const expiresAt = Number(value.expires_at);
  if (!access || !refresh || !userId || !Number.isFinite(expiresAt)) return null;
  const providers = Array.isArray(value.providers) ? value.providers.filter(p => typeof p === 'string').slice(0, 4) : [];
  return { v: 1, access_token: access, refresh_token: refresh, expires_at: expiresAt, user_id: userId, providers, at: Number.isFinite(Number(value.at)) ? Number(value.at) : 0 };
};

// Supabase の /auth/v1/token の答え → 保存する形
const cloudSessionFromToken = (body) => {
  if (!body || typeof body !== 'object') return null;
  const user = body.user && typeof body.user === 'object' ? body.user : {};
  const expiresIn = Number(body.expires_in);
  const expiresAt = Number.isFinite(Number(body.expires_at)) ? Number(body.expires_at)
    : Math.floor(Date.now() / 1000) + (Number.isFinite(expiresIn) ? expiresIn : 3600);
  const providers = Array.isArray(user.identities)
    ? user.identities.map(i => i && i.provider).filter(p => typeof p === 'string')
    : (user.app_metadata && Array.isArray(user.app_metadata.providers) ? user.app_metadata.providers : []);
  return normalizeCloudSession({
    access_token: body.access_token, refresh_token: body.refresh_token, expires_at: expiresAt,
    user_id: user.id, providers, at: Date.now(),
  });
};

const cloudReadSession = () => normalizeCloudSession(cloudParse(cloudLsGet(CLOUD_AUTH_KEY)));
const cloudWriteSession = (session) => {
  const s = normalizeCloudSession(session);
  if (!s) { cloudLsDel(CLOUD_AUTH_KEY); return null; }
  cloudLsSet(CLOUD_AUTH_KEY, JSON.stringify(s));
  cloudLsDel(CLOUD_LOST_KEY);
  return s;
};

const cloudAuthFetch = async (path, { method = 'POST', body, token, timeoutMs = 15000 } = {}) => {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const headers = { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${SUPABASE_URL}${path}`, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: controller ? controller.signal : undefined,
    });
    let json = null;
    try { json = await res.json(); } catch (_) {}
    return { ok: res.ok, status: res.status, json };
  } catch (e) {
    return { ok: false, status: 0, json: null, error: (e && e.name) || 'network' };
  } finally {
    if (timer) clearTimeout(timer);
  }
};

// つなぐ: 合言葉(PKCE)を作ってから、Supabase のログインの入口へ移る
async function mhCloudSignIn(provider) {
  const name = CLOUD_AUTH_PROVIDERS[provider];
  if (!name) return { ok: false, reason: 'bad_provider' };
  if (cloudAuthInAppBrowser()) return { ok: false, reason: 'in_app_browser' };
  if (!(window.crypto && window.crypto.subtle && window.crypto.getRandomValues)) return { ok: false, reason: 'no_crypto' };
  const redirect = cloudAuthRedirectUrl();
  if (!redirect) return { ok: false, reason: 'no_redirect' };
  const verifier = cloudRandomVerifier();
  const challenge = await cloudPkceChallenge(verifier);
  // ホーム画面のアプリ: ログインが Safari 側に戻ってもアプリへ渡せるよう、使い捨ての印を付ける
  const nonce = cloudAuthStandalone() ? cloudRandomVerifier().slice(0, 40) : '';
  if (!cloudLsSet(CLOUD_PKCE_KEY, JSON.stringify({ v: 1, verifier, provider, at: Date.now(), nonce }))) return { ok: false, reason: 'storage' };
  const redirectTo = nonce ? `${redirect}?${CLOUD_HANDOFF_PARAM}=${nonce}` : redirect;
  const q = new URLSearchParams({ provider: name, redirect_to: redirectTo, code_challenge: challenge, code_challenge_method: 's256' });
  window.location.assign(`${SUPABASE_URL}/auth/v1/authorize?${q.toString()}`);
  return { ok: true };
}

// 戻ってきたとき: ?code= を受け取って鍵に替える。待っている合言葉が無ければ何もしない(ほかの用の ?code= には触れない)
async function mhCloudHandleRedirect() {
  let params;
  try { params = new URLSearchParams(window.location.search); } catch (_) { return null; }
  const pending = cloudParse(cloudLsGet(CLOUD_PKCE_KEY));
  const code = params.get('code');
  const err = params.get('error_description') || params.get('error');
  const handoff = cloudSafeNonce(params.get(CLOUD_HANDOFF_PARAM));
  // 段4: 印つきで戻ってきたのに、ここには同じ印の合言葉が無い = ホーム画面のアプリとは別の置き場(Safari 側)。
  //   code をアプリへ渡す置き場に預け、「アプリに戻って」と出す。ここでは鍵に替えない(合言葉はアプリの中だけにある)
  if (handoff && code && !(pending && pending.nonce === handoff)) {
    cloudAuthCleanUrl();
    const put = await cloudAuthFetch('/rest/v1/rpc/cloud_handoff_put', { body: { p_nonce: handoff, p_code: code } });
    const sent = !!(put.ok && put.json && put.json.ok);
    cloudAuthShowHandoffNote(sent);
    return { ok: false, reason: sent ? 'handoff_sent' : 'handoff_failed', handoff: true };
  }
  if (!pending || typeof pending.verifier !== 'string') return null;
  if (!code && !err) {
    if (!(Number(pending.at) > Date.now() - CLOUD_PKCE_TTL_MS)) cloudLsDel(CLOUD_PKCE_KEY);
    return null;
  }
  // URL から印を外す(再読み込みで二度受け取らない)
  cloudAuthCleanUrl();
  cloudLsDel(CLOUD_PKCE_KEY);
  if (err || !(Number(pending.at) > Date.now() - CLOUD_PKCE_TTL_MS)) {
    return { ok: false, reason: err ? 'provider_error' : 'expired', detail: err ? String(err).slice(0, 160) : '' };
  }
  const res = await cloudAuthFetch('/auth/v1/token?grant_type=pkce', { body: { auth_code: code, code_verifier: pending.verifier } });
  const session = res.ok ? cloudSessionFromToken(res.json) : null;
  if (!session) return { ok: false, reason: 'exchange_failed', status: res.status };
  cloudWriteSession(session);
  return { ok: true, provider: pending.provider };
}

function cloudAuthCleanUrl() {
  try {
    const url = new URL(window.location.href);
    ['code', 'error', 'error_code', 'error_description', 'state', CLOUD_HANDOFF_PARAM].forEach(k => url.searchParams.delete(k));
    window.history.replaceState(window.history.state, '', url.pathname + (url.search || '') + url.hash);
  } catch (_) {}
}

// Safari 側に戻ったページに出す知らせ(ゲームの画面より上・閉じるボタンつき)。JSX を使わず DOM で出す
function cloudAuthShowHandoffNote(sent) {
  try {
    const show = () => {
      if (document.querySelector('[data-cloud-handoff-note]')) return;
      const box = document.createElement('div');
      box.setAttribute('data-cloud-handoff-note', sent ? 'sent' : 'failed');
      box.setAttribute('role', 'alert');
      box.style.cssText = 'position:fixed;left:12px;right:12px;top:calc(12px + env(safe-area-inset-top));z-index:2147483647;'
        + 'background:#15213a;border:2px solid #fde047;border-radius:16px;padding:12px;color:#edf2fa;font-weight:900;'
        + 'font-size:16px;line-height:1.4;word-break:auto-phrase;box-shadow:0 8px 28px rgba(0,0,0,.6)';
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
    if (document.body) show(); else window.addEventListener('DOMContentLoaded', show, { once: true });
  } catch (_) {}
}

// アプリ側: 印で code を受け取り、アプリの中の合言葉で鍵に替える(Safari 側が置いたとき)
let cloudHandoffBusy = false;
async function mhCloudTakeHandoff() {
  if (cloudHandoffBusy) return null;
  const pending = cloudParse(cloudLsGet(CLOUD_PKCE_KEY));
  const nonce = pending && cloudSafeNonce(pending.nonce);
  if (!nonce || typeof pending.verifier !== 'string') return null;
  if (!(Number(pending.at) > Date.now() - CLOUD_PKCE_TTL_MS)) { cloudLsDel(CLOUD_PKCE_KEY); return null; }
  cloudHandoffBusy = true;
  try {
    const got = await cloudAuthFetch('/rest/v1/rpc/cloud_handoff_take', { body: { p_nonce: nonce } });
    const code = got.ok && got.json && got.json.ok && typeof got.json.code === 'string' ? got.json.code : '';
    if (!code) return null;
    cloudLsDel(CLOUD_PKCE_KEY);
    const res = await cloudAuthFetch('/auth/v1/token?grant_type=pkce', { body: { auth_code: code, code_verifier: pending.verifier } });
    const session = res.ok ? cloudSessionFromToken(res.json) : null;
    if (!session) return { ok: false, reason: 'exchange_failed', status: res.status };
    cloudWriteSession(session);
    try { window.dispatchEvent(new CustomEvent('mh-cloud-auth', { detail: { ok: true, provider: pending.provider } })); } catch (_) {}
    return { ok: true, provider: pending.provider, handoff: true };
  } finally { cloudHandoffBusy = false; }
}

// 鍵を返す。切れる1分前なら取り直す。取り直せない(つなぎが切れた)ときは消して null
//   取り直しは同時に2つ走らせない(同じ鍵で2回頼むと、あとの方が断られて連携が外れる)
let cloudRefreshing = null;
async function mhCloudGetSession({ refresh = true } = {}) {
  const s = cloudReadSession();
  if (!s) return null;
  if (!refresh || s.expires_at - 60 > Math.floor(Date.now() / 1000)) return s;
  if (!cloudRefreshing) cloudRefreshing = cloudRefreshSession(s).finally(() => { cloudRefreshing = null; });
  return cloudRefreshing;
}
async function cloudRefreshSession(s) {
  const res = await cloudAuthFetch('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: s.refresh_token } });
  if (res.ok) {
    const next = cloudSessionFromToken(res.json);
    if (next) return cloudWriteSession(next);
  }
  // 通信できないだけのときは、鍵を消さずに古いまま返す(次の機会に取り直す)
  if (res.status === 400 || res.status === 401) {
    // ほかの画面(別のタブ)が先に取り直していたら、その新しい鍵を使う。連携は外れていない
    const now = cloudReadSession();
    if (now && now.refresh_token !== s.refresh_token) return now;
    cloudLsDel(CLOUD_AUTH_KEY);
    if (now) {
      cloudLsSet(CLOUD_LOST_KEY, JSON.stringify({ v: 1, at: Date.now() }));
      try { window.dispatchEvent(new CustomEvent('mh-cloud-auth', { detail: { ok: false, reason: 'lost' } })); } catch (_) {}
    }
    return null;
  }
  return s;
}

// つなぎを外す: サーバーへ知らせ(失敗してもよい)、端末の鍵を消す。預けた物は消さない
async function mhCloudSignOut() {
  const s = cloudReadSession();
  if (s) await cloudAuthFetch('/auth/v1/logout', { token: s.access_token, timeoutMs: 8000 });
  cloudLsDel(CLOUD_AUTH_KEY);
  cloudLsDel(CLOUD_PKCE_KEY);
  cloudLsDel(CLOUD_LOST_KEY);
  return { ok: true };
}

const cloudAuthReasonText = (reason) => ({
  in_app_browser: 'アプリの中のブラウザでは連携できません。Safari か Chrome で開いてください',
  no_crypto: 'このブラウザでは連携できません',
  storage: '端末に書き込めませんでした',
  provider_error: 'ログインが取り消されました',
  expired: '時間がたちすぎました。もう一度連携してください',
  exchange_failed: 'ログインを受け取れませんでした',
  bad_provider: '入口の名前がちがいます',
  no_redirect: '戻る先が分かりません',
}[reason] || '連携できませんでした');

// 起動時に1回だけ: ログインから戻ってきたかを見る(待っている合言葉があるときだけ動く)
const mhCloudAuthBoot = (() => {
  if (typeof window === 'undefined') return Promise.resolve(null);
  try {
    return mhCloudHandleRedirect()
      .then(r => (r === null ? mhCloudTakeHandoff() : r))
      .catch(() => null);
  } catch (_) { return Promise.resolve(null); }
})();
// 段4: ホーム画面のアプリで待っているあいだ(合言葉に印があるとき)だけ、前に戻ったとき・4 秒ごとに受け渡しを見る
try {
  if (typeof window !== 'undefined' && typeof document !== 'undefined' && !window.__mhCloudHandoffHook) {
    window.__mhCloudHandoffHook = true;
    const waiting = () => { const p = cloudParse(cloudLsGet(CLOUD_PKCE_KEY)); return !!(p && cloudSafeNonce(p.nonce)); };
    // 4 秒ごとの見回りは、待っているあいだだけ動かし、待ち終えたら止める(止まらないタイマーを残さない)
    let poll = null;
    const startPoll = () => {
      if (poll || !waiting()) return;
      poll = setInterval(() => {
        if (!waiting()) { clearInterval(poll); poll = null; return; }
        if (document.visibilityState === 'visible') mhCloudTakeHandoff();
      }, 4000);
    };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && waiting()) { mhCloudTakeHandoff(); startPoll(); } });
    mhCloudAuthBoot.then(startPoll, startPoll);
  }
} catch (_) {}

// デバッグの札 CloudAuthDebugPanel は 76-screen-debug-data.jsx に置く
// (この範囲は tools/ranking/ranking-request-check.js が JSX なしの JS として動かすため)
