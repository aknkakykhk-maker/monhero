// 事前ダウンロード(曲・画像を端末にためておく)の Service Worker。
// 説明の正本: docs/spec/ASSET_PREFETCH.md / 一覧: asset-manifest.json(tools/build-asset-manifest.js が作る)
//
// 【いちばん大事な決めごと】
// ・扱うのは asset-manifest.json に載っている音源・画像と、ゲーム本体・データの JS・CSS(pack:'core')だけ。
//   HTML(index.html)・JSON・version.json・Supabase などには respondWith しない(ブラウザがふつうに取りに行く)
// ・本体・データの JS・CSS は、URL の ?v= が一覧の版とぴったり同じときだけ返す(置き場 mh-code-v1)。
//   どの版を読むかを決めるのは毎回ネットから来る index.html なので、新しい版を出せば URL が変わり、必ず新しい版が動く。
//   &retry= の付いた取得(index.html の読み込み直し)は素通し。止め札は CODE_CACHE_OFF(true にして出せば素通しになり置き場も消す)
// ・ためる鍵は「パス?v=<中身のハッシュ>」。中身が変われば鍵が変わるので、古い絵や音を返すことはない
// ・一覧が変わったら、一覧に無い・版の違う古いものを消す
// ・Range(範囲指定)つきの取得には手を出さない(<video> など。丸ごと返すと iPhone で再生できない)
// ・保存データ(localStorage)とランキングには一切触れない
'use strict';

const CACHE_NAME = 'mh-assets-v1';
// 本体・データの JS・CSS の置き場(2026-10-27 社長「本体とデータもダウンロードに入れる」)。画像・音源とは分けて、止め札で置き場ごと消せるようにする
const CODE_CACHE = 'mh-code-v1';
// 止め札。本体・データをためる仕組みで困ったら、この1行を true にして公開する(次に開いたときから素通しになり、mh-code-v1 を消す)
const CODE_CACHE_OFF = false;
// game/*.js は本体の切れ端(index.html の GAME_CHUNKS・2026-12-11 r1211-031)。変わった切れ端だけ取り直す
const CODE_PATH_RE = /^(game-system\.compiled\.js|game\/[a-z0-9_.-]+\.js|tailwind\.css|data\/[a-z0-9_\/.-]+\.js|vendor\/[a-z0-9_.-]+\.js)$/i;
const META_CACHE = 'mh-assets-meta-v1';
const META_KEY = 'manifest.json';
const SCOPE = self.registration.scope; // 例: https://…/monhero/monster-hero/

let manifest = null;        // { id, files: { path: { v, size, pack } } }
let manifestReady = null;   // 一覧を取り直している Promise(ナビゲーションのたびに作り直す)。★取得を返すときは長く待たない
// 端末に保存した一覧を読む Promise(起きてすぐ1回。手元だけなので速い)。取得を返すときに待つのは基本これだけ(2026-12-11 r1211-031)。
//   以前は、起きたばかりの SW(iPhone はアプリを開くたびに起き直す)が、ネットから一覧(約350KB)を取り直し、
//   公開の直後は古いものの掃除まで終えるのを待ってから、絵・CSS・データを返していた。そのあいだ起動の読み込み画面が出ず暗いままだった
let storedReady = null;
const ensureStored = () => (manifest ? Promise.resolve(manifest) : (storedReady || (storedReady = loadStoredManifest())));
// 取り直しを待つのは、この長さまで(それを過ぎたら手元の一覧で決める)
const waitRefresh = (ms) => (manifestReady ? Promise.race([manifestReady.catch(() => null), new Promise((r) => setTimeout(r, ms))]) : Promise.resolve());
let disabled = false;       // 設定で切にされた(外れるまでのあいだ、何もためず何も返さない)

const relPath = (url) => (url.href.startsWith(SCOPE) ? decodeURIComponent(url.pathname.slice(new URL(SCOPE).pathname.length)) : null);
const cacheKey = (path, v) => `${SCOPE}${encodeURI(path)}?v=${v}`;

async function loadStoredManifest() {
  try {
    const meta = await caches.open(META_CACHE);
    const res = await meta.match(META_KEY);
    if (res) manifest = await res.json();
  } catch (e) { /* 読めなければ一覧なしとして扱う(=何もしない) */ }
  return manifest;
}

// 一覧を取り直す。変わっていたら保存し、古いものを消す
async function refreshManifest() {
  let next = null;
  try {
    const res = await fetch(`${SCOPE}asset-manifest.json?t=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) next = await res.json();
  } catch (e) { /* 通信できないときは手元の一覧のまま */ }
  if (!next || !next.files || typeof next.id !== 'string') return manifest || loadStoredManifest();
  if (!manifest) await ensureStored();
  const changed = !manifest || manifest.id !== next.id;
  manifest = next;
  if (changed) {
    try {
      const meta = await caches.open(META_CACHE);
      await meta.put(META_KEY, new Response(JSON.stringify(next), { headers: { 'Content-Type': 'application/json' } }));
    } catch (e) { /* 保存できなくても、この起動のあいだは使える */ }
    pruneLater();
  }
  return manifest;
}

// 古いものの掃除は、起動の取得と取り合わないよう少し待ってから裏でする(ためた数が多いと、iPhone では数秒かかる)
let pruneTimer = null;
function pruneLater() {
  if (pruneTimer) return;
  pruneTimer = new Promise((resolve) => setTimeout(resolve, 15000)).then(() => pruneCache()).then(() => pruneCode()).catch(() => {}).then(() => { pruneTimer = null; });
}

// ---- 入れた物の控え(ここから「控えここまで」まで、13-asset-kept.jsx と sw.js で同じ文。tools/boot/asset-kept-check.js が見る) ----
const MH_KEPT = (() => {
  const DB = 'mh-asset-kept-v1', META = 'mh-assets-meta-v1', MARK = 'kept-mark', WAIT = 4000;
  let opening = null, restTill = 0;
  const open = () => opening || (opening = new Promise((ok, ng) => {
    const q = globalThis.indexedDB.open(DB, 1);
    q.onupgradeneeded = () => { q.result.createObjectStore('kept'); q.result.createObjectStore('state'); };
    q.onsuccess = () => { const db = q.result; db.onclose = () => { opening = null; }; db.onversionchange = () => { opening = null; db.close(); }; ok(db); };
    q.onerror = () => ng(q.error);
  }));
  // 裏に回ると切れる端末(iPhone)があるので、1回だけ開き直す。返事をしない端末では、待つ長さを決め、1分は控えを使わない(数えるたびに待たせない)
  const tx = async (mode, fn) => {
    if (Date.now() < restTill) throw new Error('kept: rest');
    for (let again = false; ; again = true) {
      let timer = null;
      try {
        return await Promise.race([new Promise((_, ng) => { timer = setTimeout(() => { restTill = Date.now() + 60000; ng(new Error('kept: late')); }, WAIT); }), open().then((db) => new Promise((ok, ng) => {
          const t = db.transaction(['kept', 'state'], mode), out = {};
          t.oncomplete = () => ok(out); t.onabort = t.onerror = () => ng(t.error || new Error('kept'));
          fn(t.objectStore('kept'), t.objectStore('state'), out);
        }))]);
      } catch (e) { opening = null; if (again || Date.now() < restTill) throw e; } finally { clearTimeout(timer); }
    }
  };
  const ask = (q, fn) => { q.onsuccess = () => fn(q.result); };
  const mark = async () => { if (!(await globalThis.caches.has(META))) return null; const hit = await (await globalThis.caches.open(META)).match(MARK); return hit ? hit.text() : null; };
  // 控えを使えなくする(次に要る時、置き場を数え直して作る)
  const drop = async () => { if (await globalThis.caches.has(META)) await (await globalThis.caches.open(META)).delete(MARK); };
  // { keys, state } か null。null … 控えが無い・置き場ごと消えて印が合わない・読めない
  const all = async () => {
    try {
      const m = await mark(); if (!m) return null;
      const r = await tx('readonly', (kept, state, out) => { ask(state.get('s'), (s) => { out.state = s; }); ask(kept.getAllKeys(), (k) => { out.keys = k; }); });
      return r.state && r.state.mark === m && Array.isArray(r.keys) ? { keys: new Set(r.keys), state: r.state } : null;
    } catch (e) { return null; }
  };
  const has = async (key) => { try { return !!(await tx('readonly', (kept, state, out) => { ask(kept.get(key), (v) => { out.v = v; }); })).v; } catch (e) { return false; } };
  // ★足すのは、置き場へ書き終えてから。書けなくても困らない(「無い」と思うだけで、取り直す前に置き場を見る)
  const add = (keys) => (keys.length ? tx('readwrite', (kept) => { for (const k of keys) kept.put(1, k); }).catch(() => {}) : Promise.resolve());
  // ★消すのは、置き場から消す前。消せなければ、控えごと使えなくする
  const del = (keys) => (keys.length ? tx('readwrite', (kept, state) => { for (const k of keys) kept.delete(k); ask(state.get('s'), (s) => state.put({ ...s, dels: ((s && s.dels) || 0) + 1 }, 's')); }).catch(drop) : Promise.resolve());
  const note = (more) => tx('readwrite', (kept, state) => { ask(state.get('s'), (s) => { if (s) state.put({ ...s, ...more }, 's'); }); }).catch(() => {});
  // list() が置き場を全部数えて返した並びで作り直す。並びはいつも返す。
  // ・控えは、数え始める前に空にする。数えている間に足された物(画面が使った絵など)は、そのまま残る
  // ・数えている間に誰かが消した時は、控えとして使わない
  const rebuild = async (list) => {
    let before = -1;
    try {
      await drop();
      const s = (await tx('readwrite', (kept, state, out) => { kept.clear(); ask(state.get('s'), (v) => { out.s = v; }); })).s; before = (s && s.dels) || 0;
    } catch (e) { /* 控えが使えない端末 */ }
    const keys = await list();
    if (before >= 0) try {
      const m = `${Date.now()}-${Math.random()}`, now = Date.now();
      await (await globalThis.caches.open(META)).put(MARK, new Response(m));
      const r = await tx('readwrite', (kept, state, out) => { ask(state.get('s'), (s) => {
        if (((s && s.dels) || 0) !== before) return;
        for (const k of keys) kept.put(1, k);
        state.put({ dels: before, mark: m, fullAt: now, sweptAt: now, part: 0 }, 's');
        ask(kept.getAllKeys(), (all) => { out.keys = all; });
      }); });
      if (r.keys) return r.keys;
    } catch (e) { /* 次に要る時、また数える */ }
    return keys;
  };
  return { all, has, add, del, note, drop, rebuild };
})();
// ---- 控えここまで ----

// 一覧に無いもの・版の違うものを消す。
//   何が入っているかは控えで見る。置き場を全部数える(cache.keys())のは、控えが無い時と、前に数えてから30日たった時だけ
//   (公開のたびに数えると、たくさん入っている iPhone では、起動の15秒あとに何秒も重くなる)
const KEPT_FULL_MS = 30 * 86400000;
async function pruneCache() {
  if (!manifest) return 0;
  let removed = 0;
  try {
    const live = (path, v) => { const entry = path && manifest.files[path]; return !!entry && v === entry.v; };
    const cache = await caches.open(CACHE_NAME), saved = await MH_KEPT.all();
    if (saved && Date.now() - saved.state.fullAt < KEPT_FULL_MS) {
      const old = [...saved.keys].filter((k) => { const at = k.lastIndexOf('?v='); return !live(k.slice(0, at), k.slice(at + 3)); });
      await MH_KEPT.del(old);
      for (const k of old) { const at = k.lastIndexOf('?v='); await cache.delete(cacheKey(k.slice(0, at), k.slice(at + 3))); removed++; }
      return removed;
    }
    await MH_KEPT.rebuild(async () => {
      const stay = [];
      for (const req of await cache.keys()) {
        const url = new URL(req.url), path = relPath(url), v = url.searchParams.get('v');
        if (live(path, v)) stay.push(`${path}?v=${v}`); else { await cache.delete(req); removed++; }
      }
      return stay;
    });
  } catch (e) { /* 次の機会に消す */ }
  return removed;
}

// 本体・データの置き場から、一覧に無い・版の違うものを消す
async function pruneCode() {
  if (!manifest) return 0;
  let removed = 0;
  try {
    if (!(await caches.has(CODE_CACHE))) return 0;
    const cache = await caches.open(CODE_CACHE);
    for (const req of await cache.keys()) {
      const url = new URL(req.url);
      const path = relPath(url);
      const entry = path && manifest.files[path];
      if (CODE_CACHE_OFF || !entry || entry.pack !== 'core' || url.searchParams.get('v') !== entry.v) { await cache.delete(req); removed++; }
    }
  } catch (e) { /* 次の機会に消す */ }
  return removed;
}

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // 名前の違う古い置き場(将来 v2 にしたときの v1 など)を消す
    for (const name of await caches.keys()) {
      if (name.startsWith('mh-assets-') && name !== CACHE_NAME && name !== META_CACHE) await caches.delete(name);
      if (name.startsWith('mh-code-') && (name !== CODE_CACHE || CODE_CACHE_OFF)) await caches.delete(name);
    }
    // 一覧の取り直しは待たない(待つと、そのあいだページの取得が全部止まる)。取り直しはナビゲーションのたびにもする
    await self.clients.claim();
    manifestReady = refreshManifest();
  })());
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'mh-asset-refresh') {
    manifestReady = refreshManifest();
    event.waitUntil(manifestReady.then(() => event.source && event.source.postMessage({ type: 'mh-asset-manifest', id: manifest && manifest.id })));
  } else if (data.type === 'mh-asset-disable') {
    disabled = true;
    event.waitUntil((async () => {
      for (const name of await caches.keys()) if (name.startsWith('mh-assets-') || name.startsWith('mh-code-')) await caches.delete(name);
      if (event.source) event.source.postMessage({ type: 'mh-asset-disabled' });
    })());
  } else if (data.type === 'mh-asset-prune') {
    event.waitUntil(pruneCache());
  } else if (data.type === 'mh-game-assemble' && event.ports && event.ports[0]) {
    // ページが「本体を切れ端から組み立てられるか」を聞く(2026-12-12 r1211-031 続き)。
    //   ok: この版の切れ端の並びを知っている / have: 組み立てた本体がもう置き場にある(切れ端を取り直さなくてよい)
    const port = event.ports[0], v = String(data.v || '');
    event.waitUntil((async () => {
      let ok = false, have = false;
      try {
        if (!manifest) await ensureStored();
        if (!(manifest && manifest.game && manifest.game.v === v)) await waitRefresh(2000);
        ok = !disabled && !CODE_CACHE_OFF && !!(manifest && manifest.game && manifest.game.v === v);
        if (ok) have = !!(await (await caches.open(CODE_CACHE)).match(cacheKey(GAME_WHOLE, v)));
      } catch (e) { ok = false; }
      port.postMessage({ type: 'mh-game-assemble', ok, have });
    })());
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  // ページを開くたびに一覧を取り直す。ページ本体の応答には手を出さない(respondWith しない)
  if (req.mode === 'navigate') {
    manifestReady = refreshManifest();
    event.waitUntil(manifestReady.then(() => pruneTimer));
    return;
  }
  if (req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const path = relPath(url);
  // 本体・データの JS・CSS: ?v= 付き・retry なしのときだけ(版の無い取得・読み込み直しは素通し)
  if (path && CODE_PATH_RE.test(path)) {
    if (disabled || CODE_CACHE_OFF || !url.searchParams.get('v') || url.searchParams.has('retry')) return;
    event.respondWith(serveCode(event, req, url, path));
    return;
  }
  // 譜面は曲の音源と一緒に「ビート」「全部」の置き場へ。版が違えば使わない。
  if (disabled || !path) return;
  const chart = /^rhythm-charts\/[a-z0-9_]+\.js$/.test(path) && url.searchParams.get('v') && !url.searchParams.has('retry');
  if (!chart && !/^(audio|images|data\/images)\/.+\.(mp3|png|jpe?g|webp)$/i.test(path)) return;
  event.respondWith(serveAsset(event, req, url, path, chart));
});

// ダウンロードの途中で版が切り替わり、同じ名前に別の譜面が入った場合も、
// その1曲だけを取り直せるようにする。実行時は script.integrity で全体も照合する。
async function chartMatches(res, version) {
  const digest = await crypto.subtle.digest('SHA-256', await res.clone().arrayBuffer());
  return Array.from(new Uint8Array(digest, 0, 6), b => b.toString(16).padStart(2, '0')).join('') === version;
}

// もう配っていない絵の、いまの置き場所(2026-12-22 公開物を軽くした)。
//   公開の前からゲームを開いたままの人は、前の道筋で取りに来る。絵が欠けないよう、同じ絵へ回す
//   ・助手の全身画の原本 fullbody/ → 画面に出す版 fullbody-view/(tools/image/unpublished-art.js)
//   ・png → 劣化なしの webp(tools/image/png-to-webp.js)
function movedArt(path) {
  const m = /^images\/assistant\/fullbody\/([a-z0-9_-]+)\.(?:png|webp)$/i.exec(path);
  if (m) return `images/assistant/fullbody-view/${m[1]}.webp`;
  return /^images\/.+\.png$/i.test(path) ? path.replace(/\.png$/i, '.webp') : null;
}

// 同じ場所(GitHub Pages)に無い曲を、Supabase の置き場から読む(2026-12-26・docs/spec/ASSET_STORAGE.md)。
//   いまの版のページは自分で置き場から読む(13-asset-source.jsx)。ここは、公開の前からゲームを開いたままの、前の版のページのため。
//   ・使うのは、同じ場所が 404 を返した曲だけ。曲がある間は、何も変わらない
//   ・host・base・re は 13-asset-source.jsx の MH_ASSET_SOURCE・MH_ASSET_KINDS と同じ(tools/boot/sw-audio-fallback-check.js が見る)
//   ・名前は中身の印。読んだ中身も同じ印かを確かめ、違えば使わない。だめなら 404 のまま返す(待ち続けない)
//   ・読む前に、止まっていないかを見る(farStopped)。ページの側が止まっても、ここが読めば読み出しは減らないため
const AUDIO_STORE = {
  host: 'aknkakykhk-maker.github.io',
  base: 'https://zrzevudkbgtxlbvmuziy.supabase.co/storage/v1/object/public/game-assets/v1/',
  re: /^audio\/(?!(?:se|voice|jingle)-)[^/]+\.mp3$/,
  headMs: 8000, stallMs: 10000,
  askMs: 3000, askEvery: 600000, // 「止まっているか」の返事を待つ長さ・聞き直すまでの長さ
};
// 止め札。一覧(asset-manifest.json)の far = ページの側の設定。mode が置き場を使わない形か、サーバーが「止める」(false)と返したら読まない。
//   サーバーへは、ページの側と同じ口で聞く。読んだ曲も同じ口で数に入れ、その返事でも止まる。返事が無い時は止めない(ページの側と同じ)
let farOff = false, farAskedAt = 0;
async function tellFar(names) {
  const far = manifest && manifest.far;
  farAskedAt = Date.now();
  const abort = new AbortController(), timer = setTimeout(() => abort.abort(), AUDIO_STORE.askMs);
  try {
    const res = await fetch(far.report, { method: 'POST', headers: { apikey: far.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_ok: names, p_ng: [] }), keepalive: true, signal: abort.signal });
    if (res.ok) farOff = (await res.json()) === false;
  } catch (e) { /* 聞けなかった時は、前の答えのまま */ } finally { clearTimeout(timer); }
}
async function farStopped() {
  if (!(manifest && manifest.far)) { manifestReady = manifestReady || refreshManifest(); await waitRefresh(AUDIO_STORE.askMs); } // 一覧がまだ、この形になる前の物
  if (!(manifest && manifest.far) || manifest.far.mode !== 'supabase') return true;
  if (!farAskedAt || Date.now() - farAskedAt > AUDIO_STORE.askEvery) await tellFar([]);
  return farOff;
}
const fromStore = new WeakSet(); // 置き場から読んだ返事(印を確かめてあるので、端末にためてよい)
async function fetchStoredSong(path, v) {
  if (self.location.hostname !== AUDIO_STORE.host || !AUDIO_STORE.re.test(path) || !/^[0-9a-f]{12}$/.test(v || '') || await farStopped()) return null;
  const abort = new AbortController();
  let timer = null;
  const arm = (ms) => { clearTimeout(timer); timer = setTimeout(() => abort.abort(), ms); };
  try {
    arm(AUDIO_STORE.headMs);
    const res = await fetch(`${AUDIO_STORE.base}${v}.mp3`, { credentials: 'omit', signal: abort.signal });
    if (!res.ok || !res.body) return null;
    arm(AUDIO_STORE.stallMs);
    const reader = res.body.getReader(), parts = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      arm(AUDIO_STORE.stallMs);
      parts.push(value);
    }
    clearTimeout(timer);
    const made = new Response(new Blob(parts, { type: 'audio/mpeg' }), { status: 200, headers: { 'Content-Type': 'audio/mpeg' } });
    if (!await chartMatches(made, v)) return null;
    fromStore.add(made);
    tellFar([`${v}.mp3`]); // 数に入れる。待たない
    return made;
  } catch (e) { return null; } finally { clearTimeout(timer); }
}

// 版違いを取得済みにせず、次も配信元に取りに行く。
async function fetchAsset(req, chart, version) {
  if (!chart) {
    const res = await fetch(req);
    if (res.status !== 404) return res;
    const path = relPath(new URL(req.url)), song = path && await fetchStoredSong(path, version);
    if (song) return song;
    const to = path && movedArt(path);
    if (!to) return res;
    try { const moved = await fetch(`${SCOPE}${encodeURI(to)}`, { credentials: 'same-origin' }); return moved.ok ? moved : res; } catch (e) { return res; }
  }
  const res = await fetch(req, { cache: 'no-store' });
  if (res.ok && !await chartMatches(res, version)) return Response.error();
  return res;
}

// 選曲時の自動保管と演奏開始が重なっても、同版の譜面は照合・保管まで1回だけ取得する。
// 応答の本文は1回しか読めないので、各要求へ複製を返す。失敗時も次の再試行を妨げない。
const chartRequests = new Map();
function serveAsset(event, req, url, path, chart) {
  if (!chart) return loadAsset(event, req, url, path, chart);
  const key = req.url;
  if (!chartRequests.has(key)) {
    const pending = loadAsset(event, req, url, path, chart).finally(() => chartRequests.delete(key));
    chartRequests.set(key, pending);
  }
  return chartRequests.get(key).then(res => res.clone());
}

async function loadAsset(event, req, url, path, chart) {
  if (!manifest) { try { await ensureStored(); } catch (e) {} }
  const v = url.searchParams.get('v');
  // ?v= の無い取得は、開いたばかりのページの一覧がそろうのを少しだけ待つ(古い一覧で古い絵を返さないため)。
  //   一覧の取り直しは約350KB なので、遅い回線では待ち切らずに手元の一覧で決める(起動の背景の絵がこれに当たる。2026-12-11 r1211-031)
  if (!v) await waitRefresh(1200);
  const entry = manifest && manifest.files[path];
  // 一覧に無い・版が一覧と違う → ためない。ふつうに取りに行く
  if (!entry || (v && v !== entry.v)) return fetchAsset(req, chart, v);
  const key = cacheKey(path, entry.v);
  let cache = null;
  try {
    cache = await caches.open(CACHE_NAME);
    const hit = await cache.match(key);
    if (hit) {
      if (!chart || await chartMatches(hit, v)) return hit;
      await MH_KEPT.del([`${path}?v=${entry.v}`]); await cache.delete(key);
    }
  } catch (e) { cache = null; }
  // 版つきの URL で取りに行く(GitHub Pages は ?v= を無視して同じファイルを返し、ブラウザの古いキャッシュには当たらない)
  const res = await fetchAsset(v ? req : new Request(key, { credentials: 'same-origin' }), chart, entry.v);
  if (cache && res.ok && res.status === 200 && (res.type === 'basic' || fromStore.has(res)) && (chart || !req.headers.has('x-mh-prefetch'))) {
    const stored = (disabled ? Promise.resolve() : cache.put(key, res.clone()).then(() => { event.waitUntil(MH_KEPT.add([`${path}?v=${entry.v}`])); })).catch(() => { /* 容量いっぱいなどは、ためずに返すだけ */ }); // 控えに書くのは待たない
    // 譜面だけはページ側の保管を待つ隙間に再取得が起こる。書き終わるまで同じ処理を共有する。
    if (chart) await stored;
    else event.waitUntil(stored);
  }
  return res;
}


// 本体・データの JS・CSS を返す。URL の版が一覧とぴったり同じときだけ、ためた物を返す・ためる
// 本体(game-system.compiled.js)を、置き場の切れ端(一覧の game.chunks)から組み立てる(2026-12-12 r1211-031 続き)。
//   ページは本体を URL の決まった <script src="game-system.compiled.js?v=…"> で1本読む(端末がコンパイルの結果を使い回せる)。
//   置き場に本体が無ければ、ここで切れ端をつないで作り、置き場に入れて返す。ネットから取るのは置き場に無い切れ端だけ。
//   切れ端をつなぐと本体と1バイトも違わない(tools/game-chunks.js --check)。大きさが合わない・取れないときは null(ふつうにネットから取る)
const GAME_WHOLE = 'game-system.compiled.js';
const putting = new Map();     // 置き場へ入れている最中の取得(鍵 → Promise)。入れ終わる前に同じ物を取りに来たら待つ
const assembling = new Map();  // 組み立て中の本体(鍵 → Promise)
function assembleGame(v) {
  const g = manifest && manifest.game;
  if (!g || g.v !== v || !Array.isArray(g.chunks) || disabled || CODE_CACHE_OFF) return Promise.resolve(null);
  const key = cacheKey(GAME_WHOLE, v);
  if (assembling.has(key)) return assembling.get(key);
  const job = (async () => {
    try {
      const cache = await caches.open(CODE_CACHE);
      const parts = await Promise.all(g.chunks.map(async ([rel, cv, size]) => {
        const k = cacheKey(rel, cv);
        if (putting.has(k)) { try { await putting.get(k); } catch (e) {} }
        let res = await cache.match(k), fromNet = false;
        if (!res) { res = await fetch(`${SCOPE}${encodeURI(rel)}?v=${cv}`, { credentials: 'same-origin' }); fromNet = true; }
        if (!res || !res.ok) throw new Error('chunk');
        const b = await res.blob();
        if (b.size !== size) throw new Error('chunk size');
        if (fromNet) { try { await cache.put(k, new Response(b, { status: 200, headers: { 'Content-Type': 'text/javascript' } })); } catch (e) {} }
        return b;
      }));
      const whole = new Blob(parts, { type: 'text/javascript' });
      if (whole.size !== g.size) return null;
      try { await cache.put(key, new Response(whole, { status: 200, headers: { 'Content-Type': 'text/javascript' } })); } catch (e) {}
      return (await cache.match(key)) || new Response(whole, { status: 200, headers: { 'Content-Type': 'text/javascript' } });
    } catch (e) { return null; }
  })();
  assembling.set(key, job);
  job.then(() => assembling.delete(key), () => assembling.delete(key));
  return job;
}

async function serveCode(event, req, url, path) {
  if (!manifest) { try { await ensureStored(); } catch (e) {} }
  const v = url.searchParams.get('v');
  const key = cacheKey(path, v);
  if (putting.has(key)) { try { await putting.get(key); } catch (e) {} }
  const sameAs = (m) => { const e = m && m.files[path]; return !!(e && e.pack === 'core' && e.v === v); };
  let cache = null;
  if (sameAs(manifest)) {
    try {
      cache = await caches.open(CODE_CACHE);
      const hit = await cache.match(key);
      if (hit) return hit;
    } catch (e) { cache = null; }
  }
  if (path === GAME_WHOLE) {
    const made = await assembleGame(v);
    if (made) return made;
  }
  const res = await fetch(req);
  if (!res.ok || res.status !== 200 || res.type !== 'basic') return res;
  // ためるのは返したあと。新しい版を出した直後は手元の一覧が古いことがあるので、ページを開いたときの一覧の取り直しを待ってから決める。
  // 一覧の版とぴったり同じで、中身の大きさも一覧と同じときだけためる(途中で切れた物をためない)
  const copy = res.clone();
  const put = (async () => {
    try {
      if (!sameAs(manifest) && manifestReady) await manifestReady;
      if (disabled || CODE_CACHE_OFF || !sameAs(manifest)) return;
      const body = await copy.blob();
      if (body.size !== manifest.files[path].size) return;
      const c = cache || await caches.open(CODE_CACHE);
      // 見出しは種類だけ写す(content-encoding などを写すと、もう元に戻した中身を読み違える端末がある)
      await c.put(key, new Response(body, { status: 200, headers: { 'Content-Type': copy.headers.get('Content-Type') || (path.endsWith('.css') ? 'text/css' : 'text/javascript') } }));
    } catch (e) { /* 容量いっぱいなどは、ためずに返すだけ */ }
  })();
  putting.set(key, put);
  put.then(() => { if (putting.get(key) === put) putting.delete(key); });
  event.waitUntil(put);
  return res;
}
