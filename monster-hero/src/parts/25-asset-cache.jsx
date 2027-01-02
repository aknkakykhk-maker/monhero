// ==== 事前ダウンロード(ASSET_CACHE) ====
//
// 曲や画像を前もって端末へためておく仕組みのページ側(2026-10-11 社長依頼「よくゲームにある事前ダウンロード」)。
// 説明の正本は docs/spec/ASSET_PREFETCH.md。Service Worker 本体は monster-hero/sw.js、
// 一覧(ファイルごとの版の印)は monster-hero/asset-manifest.json(tools/build-asset-manifest.js がビルドで作る)。
//
// 【決めごと】
// ・ためる置き場は Cache Storage の 'mh-assets-v1' だけ。鍵は「パス?v=<中身のハッシュ>」なので、
//   中身が変わったファイルは別の鍵になり、古い絵や音は出ない。一覧から消えた・版の違うものは SW が消す
// ・保存データ(mh_*)・ランキングには触れない。この仕組みの記憶は専用キー mh_asset_prefetch_v1 だけ
//   (入/切・自動の前もって落とし・最近選んだ曲)。読めない・壊れているときは既定値に戻す
// ・既定は入(ASSET_CACHE_DEFAULT_ENABLED)。DEBUG MENU の切り替えで切にすると SW を外し、ためたものも消す
// ・遊んでいる間は、自動も手動も止める(下の playing。2027-01-02 社長「バトルやばいおそい 敵の画像出てこないときもたたある」)。
//   曲の準備・演奏(修理部ドライバーくんの印 window.__mhSongPrepBusy / __mhSongPlaying と mh:song-prep-* / mh:song-play-*)・戦い・お話・
//   ビートクエスト・モンサクの試合。取っている途中の物もやめて、終わったら続きから取る。画面が自分の絵を待っている間も、次を取り始めない
const ASSET_CACHE_KEY = 'mh_asset_prefetch_v1';
const ASSET_CACHE_NAME = 'mh-assets-v1';
const ASSET_CACHE_META = 'mh-assets-meta-v1';
// 本体・データの JS・CSS の置き場(sw.js の CODE_CACHE と同じ名前)。切にしたときに一緒に消す
const ASSET_CODE_CACHE_NAME = 'mh-code-v1';
// 2026-10-11 社長の了承で既定を入にした(「既定『する』で公開」)。保存値が無い人(既存・新規とも)は入・自動ダウンロードも「する」。
// 一度「しない」を選んだ人(auto:false)や、デバッグで切にした人(enabled:false)の保存値はそのまま使う(normalizeAssetCacheSettings)
const ASSET_CACHE_DEFAULT_ENABLED = true;
// 設定の「ダウンロード」に並べるまとまり。容量は一覧(asset-manifest.json)から出す
const ASSET_PACKS = [
  { id: 'beat', icon: '🎵', label: 'モンヒロビート', desc: '全曲の音源とジャケット' },
  { id: 'battle', icon: '⚔️', label: 'バトル', desc: 'バトル・HOMEのBGM、モンスター・敵・演出・助手の画像' },
  // MFバトルカードのカードの絵(小さい版と大きい版。2026-10-25 社長)。公開の印(RELEASE_FLAGS.cardBattle)が立つまでは、
  // デバッグ端末にだけ見せる。遊ぶ人には出さず、「全部」にも自動ダウンロードにも入れない(assetPackOpen)。公開した日から自動で入る
  { id: 'card', icon: '🃏', label: 'バトルカード', desc: 'MFバトルカードのカードの絵', gate: 'cardBattle' },
  { id: 'all', icon: '📦', label: '全部', desc: 'モンヒロビートとモンヒロバトルの両方' },
];
// まとまりを出してよいか(公開の印か、デバッグの合言葉が合った端末か。印は読むだけ)
const assetPackOpen = (pack) => {
  if (!pack || !pack.gate) return true;
  try { if (typeof EVENT_REPLAY_RELEASE_FLAGS !== 'undefined' && EVENT_REPLAY_RELEASE_FLAGS[pack.gate]) return true; } catch (e) {}
  try { return typeof localStorage !== 'undefined' && typeof DEBUG_UNLOCK_KEY !== 'undefined' && localStorage.getItem(DEBUG_UNLOCK_KEY) === '1'; } catch (e) { return false; }
};
const assetPackOfId = (id) => ASSET_PACKS.find((p) => p.id === id) || null;
// 設定の「ダウンロード」に並べるまとまり(出してよいものだけ)。「全部」の説明も、バトルカードを出すときは3つにする
const assetPacksShown = () => {
  const cardOpen = assetPackOpen(assetPackOfId('card'));
  return ASSET_PACKS.filter(assetPackOpen).map((p) => (p.id === 'all' && cardOpen ? { ...p, desc: 'モンヒロビート・モンヒロバトル・MFバトルカードの全部' } : p));
};
// 自動ダウンロードで、よく使う画像のあとに落とすカードの絵。小さい版を先に、大きい版をそのあとに(2026-10-25 社長「両方入れる」)
const ASSET_CARD_AUTO_PREFIXES = ['images/card-battle/s/', 'images/card-battle/l/'];
// MFバトルカードの対戦で出すモンスターの立ち絵(84 の cardArtPrefetchPaths)。一覧では「バトル」に入っているが、カードの対戦でも使うので、
//   「バトルカード」のまとまりにも入れ、自動の前もって落としではカードの絵より先に落とす(2026-10-31 社長「立ち絵が表示されないときがある」)
const assetCardArtPaths = () => { try { return typeof cardArtPrefetchPaths === 'function' ? cardArtPrefetchPaths() : []; } catch (e) { return []; } };
// 自動の前もって落としで、まず落とす「よく使う画面の画像」(背景・タイトル・画面の部品・顔アイコン)
const ASSET_CORE_PREFIXES = ['data/images/', 'images/ui/', 'images/monster-icons/'];
// 自動の前もって落としで1回の起動に落とす上限(バイト)。モバイル回線では少なく、わからない端末(iPhone)は控えめに
const ASSET_AUTO_BUDGET = { cellular: 8 * 1024 * 1024, unknown: 30 * 1024 * 1024, wifi: 200 * 1024 * 1024 };
const ASSET_RECENT_SONG_LIMIT = 12;
// この画面・この部品が出ている間は「遊んでいる」とみて、前もって落とさない
const ASSET_PLAY_SCREENS = new Set(['BATTLE', 'BATTLE_TUTORIAL', 'RPG_DEBUG_BATTLE', 'CARD_BATTLE', 'CARD_PACK_OPEN', 'RHYTHM_PLAY', 'RHYTHM_MASU_BEAT', 'RHYTHM_MULTI']);
const ASSET_PLAY_PARTS = '[data-beat-quest],[data-beat-quest-battle],[data-beat-quest-cap],[data-beat-quest-map],[data-event-story],[data-xmas-novel="read"],[data-msa-stagebox]';
const ASSET_PLAY_REST_MS = 3000;  // 遊び終わってから、続きを取り始めるまで(結果の画面などの絵が先)
// 取れなかった物を取り直すまでの間。3回続けてだめなら「取れなかった」に数える(曲は、届いた量が増えていれば数え直す=細い回線でも少しずつ進む)
// 同時に取る数。小さい絵は1本ごとの返事待ちが長いので多めに並べ、大きい物(曲など)は回線を分け合うだけなので少なくする
const ASSET_LINES = { all: 6, big: 2, bigFrom: 1000000 };
const ASSET_RETRY_WAITS = [3000, 10000, 30000];
const ASSET_WANT_MAX_MS = 10000;  // 画面の絵を待つのは、ここまで(読めない絵が1枚あるだけで、ずっと止まらないように)

const normalizeAssetCacheSettings = (raw) => {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  return {
    // 入/切は、本人が切り替えたとき(enabledChosen:true)だけ保存値を使う。
    // 既定が切だったころ(2026-10-11 #2739〜#2743)に、曲を選んだだけで enabled:false が書かれていた端末がある。
    // それは本人の選択ではないので、印の無い enabled は読まずに既定で読む(読み方を変えるだけで、保存値は書き換えない)
    enabled: src.enabledChosen === true && typeof src.enabled === 'boolean' ? src.enabled : ASSET_CACHE_DEFAULT_ENABLED,
    enabledChosen: src.enabledChosen === true,
    auto: typeof src.auto === 'boolean' ? src.auto : true,
    songs: Array.isArray(src.songs) ? src.songs.filter(s => typeof s === 'string' && s).slice(0, ASSET_RECENT_SONG_LIMIT) : [],
  };
};

const ASSET_CACHE = (() => {
  let settings = normalizeAssetCacheSettings(null);
  let manifest = null, manifestPromise = null;
  let job = null;               // まとまりのダウンロード中: { packId, total, done, bytesTotal, bytesDone, failed, cancel, error }
  let status = { packs: {}, usage: null, quota: null, persisted: null, supported: false, checkedAt: 0 };
  const listeners = new Set();
  let emitAt = 0, emitTimer = null;
  const emit = () => { clearTimeout(emitTimer); emitTimer = null; emitAt = Date.now(); for (const fn of [...listeners]) { try { fn(); } catch (e) {} } };
  // 進み具合の描き直しは、1秒に1回まで
  const emitSoon = () => { if (!emitTimer) emitTimer = setTimeout(emit, Math.max(0, emitAt + 1000 - Date.now())); };
  const supported = () => typeof window !== 'undefined' && typeof window.caches !== 'undefined'
    && typeof navigator !== 'undefined' && 'serviceWorker' in navigator && window.isSecureContext !== false
    && /^https?:$/.test(window.location.protocol);
  const save = () => { try { localStorage.setItem(ASSET_CACHE_KEY, JSON.stringify(settings)); } catch (e) {} };
  const keyOf = (path, v) => `${path}?v=${v}`;
  const absKey = (path, v) => new URL(keyOf(encodeURI(path), v), window.location.href).href;
  const stripVersion = (src) => String(src || '').split('?')[0];

  // 1つ取ってくる。置き場に置いた種類(いまは音源)は Supabase の置き場から先に(13-asset-source.jsx。使わないとき・だめなときは null)、それ以外は今までどおり
  //   priority … 画面が自分で要る絵・音を先に通す(知らない端末では、ただ無視される)
  const fetchFile = async (path, v, signal) => {
    const far = await MH_ASSET_NET.fetchResponse(path, v); if (far) return far;
    if (signal && signal.aborted) throw new Error('stopped');
    const res = await fetch(keyOf(encodeURI(path), v), { headers: { 'x-mh-prefetch': '1' }, priority: 'low', signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    // 全部受け取ってから返す。受け取りながら置き場へ書くと、途中でやめた時に「やめた」と返っても置き場には入っている事があり、控えとずれる
    const bytes = await res.arrayBuffer();
    return new Response(bytes, { status: 200, headers: { 'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream', 'Content-Length': String(bytes.byteLength) } });
  };

  // ---- 遊んでいる間は取らない ----
  const songBusy = () => !!(window.__mhSongPrepBusy || window.__mhSongPlaying);
  const playing = () => {
    if (songBusy()) return true;
    try { if (typeof CRASH_WATCH !== 'undefined' && ASSET_PLAY_SCREENS.has(CRASH_WATCH.spot().screen)) return true; } catch (e) {}
    try { return !!document.querySelector(ASSET_PLAY_PARTS); } catch (e) { return false; }
  };
  // 画面が自分の絵を待っているか(後回しの印 lazy は、画面の外の物もあるので数えない)
  let wantFrom = 0;
  const wanting = () => {
    let yes = false;
    try { for (const el of document.images) if (!el.complete && el.loading !== 'lazy' && el.getAttribute('src')) { yes = true; break; } } catch (e) {}
    if (!yes) { wantFrom = 0; return false; }
    if (!wantFrom) wantFrom = Date.now();
    return Date.now() - wantFrom < ASSET_WANT_MAX_MS;
  };
  const inflight = new Set();   // 取っている途中の AbortController
  let playedAt = 0, guardTimer = null;
  const held = () => { if (playing()) { playedAt = Date.now(); return true; } return Date.now() - playedAt < ASSET_PLAY_REST_MS; };
  const stopInflight = () => { for (const c of [...inflight]) c.abort(); MH_ASSET_NET.stopBack(); };
  // 取っている間だけ見張る。遊び始めたら、途中の物もやめる
  const guard = () => {
    if (guardTimer) return;
    guardTimer = setInterval(() => { if (!job && !autoBusy) { clearInterval(guardTimer); guardTimer = null; return; } if (inflight.size && playing()) { playedAt = Date.now(); stopInflight(); } }, 300);
  };
  // 控えに足すのは、1秒ぶんをまとめて(1本ずつ書くと、そのぶん熱くなる)。書く前に閉じても「無い」と思うだけで、取り直す前に置き場を見る
  let noteKeys = [], noteTimer = null;
  const keepFlush = () => { clearTimeout(noteTimer); noteTimer = null; const keys = noteKeys; noteKeys = []; return MH_KEPT.add(keys); };
  const keepNote = (key) => { if (kept) kept.add(key); noteKeys.push(key); if (!noteTimer) noteTimer = setTimeout(keepFlush, 1000); };
  // 1つ取って、ためる。戻り値: 'ok' / 'stopped'(遊び始めたので、あとで取り直す)
  const keepFile = async (cache, path, f) => {
    const ctl = new AbortController(); inflight.add(ctl); guard();
    try {
      const res = await fetchFile(path, f.v, ctl.signal);
      await cache.put(absKey(path, f.v), res);
      noteKept(path, f); keepNote(keyOf(path, f.v));
      return 'ok';
    } catch (e) { if (ctl.signal.aborted) return 'stopped'; throw e; } finally { inflight.delete(ctl); }
  };

  const ensureManifest = () => {
    if (manifest) return Promise.resolve(manifest);
    if (!manifestPromise) {
      const build = (typeof window !== 'undefined' && window.__mhGameBuild) || Date.now();
      manifestPromise = fetch(`asset-manifest.json?v=${build}`)
        .then(res => (res.ok ? res.json() : null))
        .then(json => { manifest = json && json.files && typeof json.id === 'string' ? json : null; manifestPromise = null; return manifest; })
        .catch(() => { manifestPromise = null; return null; });
    }
    return manifestPromise;
  };
  // 「全部」には、出してよいまとまりのものだけを入れる(公開前のバトルカードは入れない)
  // 本体・データ(pack:'core')は設定のまとまりに入れない。遊んだときに SW が置き場 mh-code-v1 へためる(2026-10-27)
  const filesOfPack = (m, packId) => {
    const cardArt = packId === 'card' ? new Set(assetCardArtPaths()) : null;
    return Object.entries(m.files).filter(([path, f]) => f.pack !== 'core' && (packId === 'all' ? assetPackOpen(assetPackOfId(f.pack)) : f.pack === packId || (cardArt && cardArt.has(path))));
  };

  // 端末にあるもの(版も一覧と同じもの)を数え直す。
  // ★数え直し(cache.keys())は重い。iPhone は置き場のファイルを全部読むので、入っている本数だけ時間がかかる。
  //   ダウンロード中に2秒ごとに呼んでいて、たくさん入っている人ほど遅く、熱くなっていた(2027-01-02 社長「1MB増えるのに30秒から1分」)。
  //   ・同時に走るのは1つだけ。走っている間に頼まれたら、その結果を一緒に待つ(fresh … 中身を変えた後なので、終わってからもう一度数える)
  //   ・ダウンロードの間は数え直さない。入れた1本ぶんを noteKept で足していき、終わった時に1回だけ数える
  let kept = null;              // 置き場にある「パス?v=印」。数えた時に作る
  let inPacks = new Map();      // パス → それが入るまとまりの id
  let keptAt = 0;               // 最後に置き場を全部数えた時刻
  let counted = false;          // kept が、いま置き場を全部数えた物か(false … 控えから読んだ物。控えに無くても、置き場にはあるかもしれない)
  let counting = null;
  // 控えを信じてよいか。まとまりごとに12本を抜き取って置き場を見る。1本でも無ければ信じない(端末が消した・前の版のタブが消した)
  const sampled = async (cache, m, keys) => {
    if (!m) return true;
    const byPack = new Map();
    for (const [path, f] of Object.entries(m.files)) if (f.size < 200000 && keys.has(keyOf(path, f.v))) { if (byPack.has(f.pack)) byPack.get(f.pack).push([path, f]); else byPack.set(f.pack, [[path, f]]); }
    for (const list of byPack.values()) for (let i = 0; i < 12 && list.length; i++) {
      const [[path, f]] = list.splice(Math.floor(Math.random() * list.length), 1);
      if (!(await cache.match(absKey(path, f.v)))) return false;
    }
    return true;
  };
  const refreshStatus = (fresh = false) => {
    if (job && !job.preparing && kept) { emit(); return Promise.resolve(status); }
    if (counting) return fresh === true ? counting.then(() => refreshStatus()) : counting;
    counting = countKept().finally(() => { counting = null; });
    return counting;
  };
  const noteKept = (path, f) => {
    const key = keyOf(path, f.v); if (!kept || kept.has(key)) return; kept.add(key);
    const packs = { ...status.packs };
    for (const id of inPacks.get(path) || []) if (packs[id]) packs[id] = { ...packs[id], haveCount: packs[id].haveCount + 1, haveBytes: packs[id].haveBytes + f.size };
    status = { ...status, packs, usage: Number.isFinite(status.usage) ? status.usage + f.size : status.usage };
  };
  const countKept = async () => {
    status = { ...status, supported: supported() };
    if (!status.supported) { emit(); return status; }
    const m = await ensureManifest();
    let have = new Set(), read = true, recent = false; counted = true;
    try {
      // window.caches.open は無ければ空の置き場を作ってしまうので、あるときだけ開く
      if (!(await window.caches.has(ASSET_CACHE_NAME))) throw new Error('none');
      const cache = await window.caches.open(ASSET_CACHE_NAME);
      await keepFlush();
      // 控えを書けない端末(置き場がいっぱい・記録が使えない)では、この画面で前に数えた物を10分まで使う。どちらも、抜き取りで確かめてから
      const saved = (await MH_KEPT.all()) || (kept && Date.now() - keptAt < 600000 ? { keys: kept } : null);
      // 10分のうちに全部数えていれば、控えに無い物は置き場にも無い(その後に入れた物は、控えにも足している)
      if (saved && await sampled(cache, m, saved.keys)) { have = saved.keys; counted = Date.now() - keptAt < 600000; recent = true; }
      else have = new Set(await MH_KEPT.rebuild(async () => {
        const root = new URL('./', window.location.href).pathname.length, keys = [];
        for (const req of await cache.keys()) { const url = new URL(req.url); keys.push(`${decodeURIComponent(url.pathname.slice(root))}?v=${url.searchParams.get('v')}`); }
        return keys;
      }));
    } catch (e) { read = !!e && e.message === 'none'; }
    if (!recent) keptAt = Date.now();
    kept = read ? have : null;
    const packs = {}, where = new Map();
    if (m) {
      for (const p of ASSET_PACKS) {
        const files = filesOfPack(m, p.id);
        let count = 0, bytes = 0, haveCount = 0, haveBytes = 0;
        for (const [path, f] of files) {
          count++; bytes += f.size; if (where.has(path)) where.get(path).push(p.id); else where.set(path, [p.id]);
          if (have.has(keyOf(path, f.v))) { haveCount++; haveBytes += f.size; }
        }
        packs[p.id] = { count, bytes, haveCount, haveBytes };
      }
      inPacks = where;
    }
    let usage = null, quota = null, persisted = null;
    try { if (navigator.storage && navigator.storage.estimate) ({ usage = null, quota = null } = await navigator.storage.estimate()); } catch (e) {}
    try { if (navigator.storage && navigator.storage.persisted) persisted = await navigator.storage.persisted(); } catch (e) {}
    status = { ...status, packs, usage, quota, persisted, checkedAt: Date.now(), manifestId: m && m.id };
    emit();
    return status;
  };

  const register = async () => {
    if (!supported()) return false;
    try {
      const reg = await navigator.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' });
      try { reg.update().catch(() => {}); } catch (e) {}
      return true;
    } catch (e) { return false; }
  };
  // 切にしたとき: SW を外し、ためたものを消す(保存データ・ランキングには触れない)
  const unregister = async () => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    // 外しても、このページを閉じるまでは SW が動き続ける。先に「何もためない」にしてもらう
    try {
      const ctl = navigator.serviceWorker.controller;
      if (ctl) {
        await new Promise((resolve) => {
          const timer = setTimeout(resolve, 2000);
          const onMsg = (e) => { if (e.data && e.data.type === 'mh-asset-disabled') { clearTimeout(timer); navigator.serviceWorker.removeEventListener('message', onMsg); resolve(); } };
          navigator.serviceWorker.addEventListener('message', onMsg);
          ctl.postMessage({ type: 'mh-asset-disable' });
        });
      }
    } catch (e) {}
    try {
      for (const reg of await navigator.serviceWorker.getRegistrations()) {
        const sw = reg.active || reg.waiting || reg.installing;
        if (sw && /\/sw\.js(\?|$)/.test(sw.scriptURL)) await reg.unregister();
      }
    } catch (e) {}
    try { await window.caches.delete(ASSET_CACHE_NAME); await window.caches.delete(ASSET_CACHE_META); await window.caches.delete(ASSET_CODE_CACHE_NAME); } catch (e) {}
  };

  // ---- まとまりのダウンロード ----
  let running = Promise.resolve(), removing = null;
  // 途中で終わった訳。次にダウンロードを押すか、そのまとまりを消すまで画面に出す(前は、止まって数秒で消えていた)
  //   { packId, why: 'quota'(端末の空きが足りない)/ 'left'(届かなかった物がある), left: 残った数 }。自分で取り消した時は出さない
  let ended = null;
  // ダウンロードの間は、画面を消さない(消えると iPhone は通信も止める)。使えない端末では何もしない。別のアプリへ行くとブラウザが外すので、戻ったら取り直す
  let wantAwake = false, awake = null;
  const stayAwake = async () => {
    if (!wantAwake || awake || document.hidden || !navigator.wakeLock || typeof navigator.wakeLock.request !== 'function') return;
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (!wantAwake || awake) { lock.release().catch(() => {}); return; }
      awake = lock; lock.addEventListener('release', () => { if (awake === lock) awake = null; });
    } catch (e) { /* 電池の節約中など。ダウンロードは続ける */ }
  };
  const letSleep = () => { wantAwake = false; const lock = awake; awake = null; if (lock) lock.release().catch(() => {}); };
  const runDownload = async (packId) => {
    if (job || !settings.enabled || !supported() || !ASSET_PACKS.some(p => p.id === packId && assetPackOpen(p))) return false;
    // 最初の await より前に job を置く(2つ同時に始めると、進み具合を取り合う)
    const j = job = { packId, preparing: true, total: 0, done: 0, bytesTotal: 0, bytesDone: 0, failed: 0, cancel: false, error: null };
    ended = null; emit();
    if (removing) await removing; // 消し終わるまで待つ(消えていく物を「ある」と数えないため)
    const m = await ensureManifest();
    if (!m || j.cancel) { if (job === j) job = null; emit(); return false; }
    try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {}
    const cache = await window.caches.open(ASSET_CACHE_NAME);
    await refreshStatus(); // 何が入っているかは、始めに1回だけ数える(1つずつ探さない)
    const todo = [];
    // 控えに無い物は、置き場も1つずつ見てから取る(無い物を探すのは軽い)。もうある物を落とし直さないため
    for (const [path, f] of filesOfPack(m, packId)) {
      if (j.cancel) break;
      if (kept && kept.has(keyOf(path, f.v))) continue;
      if (kept && counted) todo.push([path, f]);
      else if (await cache.match(absKey(path, f.v))) { noteKept(path, f); keepNote(keyOf(path, f.v)); }
      else todo.push([path, f]);
    }
    if (j.cancel) { if (job === j) job = null; emit(); return false; }
    Object.assign(j, { preparing: false, total: todo.length, bytesTotal: todo.reduce((s, [, f]) => s + f.size, 0) });
    emit();
    const lines = { ...ASSET_LINES, ...(window.__mhAssetLinesTest || {}) }; // __mhAssetLinesTest … 測る道具が数を替える
    const isBig = (item) => item[1].size >= lines.bigFrom, queue = { big: todo.filter(isBig), small: todo.filter((x) => !isBig(x)) };
    const again = []; // 遊び始めて途中でやめた物
    const later = []; // 取れなかったので、間をあけて取り直す物 { item, at }
    const tried = new Map(); // パス → { n: 続けてだめだった数, got: 届いていた量 }
    const open = new Map();  // いま取っている物
    const waiting = new Map(); // 途中まで届いて、取り直しを待っている物。取っている物と一緒に、届いた分を進み具合に足す
    let full = 0;
    const count = () => { let sum = full; for (const [path, f] of [...open, ...waiting]) sum += Math.min(f.size, MH_ASSET_NET.gotOf(path, f.v)); const moved = sum !== j.bytesDone; j.bytesDone = sum; return moved; };
    const beat = setInterval(() => { if (count()) emitSoon(); }, 1000);
    const retry = (item, e) => {
      const [path, f] = item, t = tried.get(path) || { n: 0, got: 0 }, got = MH_ASSET_NET.gotOf(path, f.v);
      if (got > t.got) { t.got = got; t.n = 0; }
      const gone = /^HTTP 4/.test(String(e && e.message)); // 無いと言われた物は、1回だけ確かめ直す
      if (t.n >= (gone ? 1 : ASSET_RETRY_WAITS.length) && navigator.onLine !== false) return false; // つながっていない間は、数えずに待つ
      later.push({ item, at: Date.now() + ASSET_RETRY_WAITS[Math.min(t.n, ASSET_RETRY_WAITS.length - 1)] });
      t.n++; tried.set(path, t);
      return true;
    };
    const pick = () => {
      let busy = 0; for (const f of open.values()) if (f.size >= lines.bigFrom) busy++;
      const ok = (item) => busy < lines.big || !isBig(item);
      const a = again.findIndex(ok); if (a >= 0) return again.splice(a, 1)[0];
      const at = later.findIndex((x) => x.at <= Date.now() && ok(x.item));
      return at >= 0 ? later.splice(at, 1)[0].item : (busy < lines.big && queue.big.shift()) || queue.small.shift() || null;
    };
    const worker = async () => {
      while (!j.cancel && !j.error && j.done < j.total) {
        const item = held() || wanting() ? null : pick();
        if (!item) { await new Promise(r => setTimeout(r, 500)); continue; }
        const [path, f] = item;
        waiting.delete(path); open.set(path, f);
        try {
          if (await keepFile(cache, path, f) === 'stopped') { waiting.set(path, f); open.delete(path); again.push(item); continue; }
          full += f.size;
        } catch (e) {
          if (e && (e.name === 'QuotaExceededError' || /quota/i.test(String(e.message)))) j.error = 'quota';
          else if (retry(item, e)) { waiting.set(path, f); open.delete(path); continue; }
          else j.failed++;
        }
        open.delete(path); j.done++;
        count(); emitSoon();
      }
    };
    if (todo.length) { wantAwake = true; void stayAwake(); }
    try { await Promise.all(Array.from({ length: lines.all }, () => worker())); } finally { clearInterval(beat); letSleep(); MH_ASSET_NET.forgetHalves(); }
    if (!j.cancel && (j.error || j.failed)) ended = { packId, why: j.error ? 'quota' : 'left', left: j.total - (j.done - j.failed) };
    if (job === j) job = null;
    await refreshStatus(true);
    return !j.cancel && !j.error && !j.failed;
  };
  // 用意の間(始めの数え直しは何秒もかかる事がある)なら、待たずにその場で終わる。後から戻ってきた runDownload は、cancel を見て何もせずに返る
  const cancel = () => { if (job) { job.cancel = true; if (job.preparing) job = null; stopInflight(); emit(); } };
  const download = (packId) => { const run = runDownload(packId); if (job) running = run.catch(() => {}); return run; };
  // 消すのは1つずつ。ダウンロード中なら、取っている途中の物が終わるのを待ってから消す(消した後に書きこまれて残らないように)
  const remove = (packId) => { const run = (removing || Promise.resolve()).then(() => runRemove(packId)), mine = run.catch(() => {}).then(() => { if (removing === mine) removing = null; }); removing = mine; return run; };
  const runRemove = async (packId) => {
    if (!supported()) return;
    if (job) { const last = job.preparing ? null : running; cancel(); await last; }
    const m = await ensureManifest();
    kept = null; if (ended && (packId === 'all' || ended.packId === packId || ended.packId === 'all')) ended = null;
    try {
      const cache = await window.caches.open(ASSET_CACHE_NAME);
      if (packId === 'all' || !m) {
        await MH_KEPT.drop();
        for (const req of await cache.keys()) await cache.delete(req);
        await MH_KEPT.drop();
      } else {
        await keepFlush(); await MH_KEPT.del(filesOfPack(m, packId).map(([path, f]) => keyOf(path, f.v)));
        for (const [path, f] of filesOfPack(m, packId)) await cache.delete(absKey(path, f.v));
        await MH_KEPT.del(filesOfPack(m, packId).map(([path, f]) => keyOf(path, f.v))); // 消している間に、ほかの所が数えて控えを作り直していても残らないように、もう1度
      }
    } catch (e) {}
    await refreshStatus(true);
  };

  // ---- 自動の前もって落とし ----
  const autoQueue = [];
  const autoQueued = new Set();
  const autoTried = new Map(); // 届かなかった曲 → 取り直した数(1回の起動に3回まで)
  let autoTimer = null, autoBusy = false, autoSpent = 0;
  const connectionKind = () => {
    const c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (!c) return 'unknown';
    if (c.saveData) return 'off';
    if (c.effectiveType === 'slow-2g' || c.effectiveType === '2g') return 'off';
    if (c.type === 'cellular') return 'cellular';
    if (c.type === 'wifi' || c.type === 'ethernet') return 'wifi';
    return 'unknown';
  };
  const scheduleAuto = (ms) => {
    if (autoTimer) return;
    autoTimer = setTimeout(() => { autoTimer = null; pumpAuto(); }, ms);
  };
  const pumpAuto = async () => {
    if (autoBusy || !settings.enabled || !settings.auto || !supported() || !autoQueue.length) return;
    // 遊びのじゃまをしない: まとめてダウンロード中・遊んでいる間・画面が自分の絵を待っている間・画面が裏のときは待つ
    if (job || held() || wanting() || document.hidden) { scheduleAuto(5000); return; }
    const kind = connectionKind();
    if (kind === 'off') return;
    const budget = ASSET_AUTO_BUDGET[kind] || ASSET_AUTO_BUDGET.unknown;
    const m = await ensureManifest();
    if (!m) return;
    autoBusy = true;
    try {
      const cache = await window.caches.open(ASSET_CACHE_NAME);
      while (autoQueue.length && !job && !held() && !wanting() && !document.hidden) {
        const path = autoQueue.shift();
        const f = m.files[path];
        if (!f) continue;
        if (await cache.match(absKey(path, f.v))) continue;
        if (autoSpent + f.size > budget) { autoQueue.length = 0; break; }
        try {
          if (await keepFile(cache, path, f) === 'stopped') { autoQueue.unshift(path); break; }
          autoSpent += f.size;
        } catch (e) {
          if (/^HTTP /.test(String(e && e.message))) continue;
          const n = autoTried.get(path) || 0; if (e && e.again && n < 3) { autoTried.set(path, n + 1); autoQueue.push(path); }
          break;
        }
        // 1つずつ、間をあけて取る(通信を占有しない)
        await new Promise(r => setTimeout(r, 600));
      }
    } catch (e) {}
    autoBusy = false;
    if (autoQueue.length) scheduleAuto(5000);
  };
  const enqueue = (paths, front = false) => {
    const fresh = paths.filter(p => p && !autoQueued.has(p));
    for (const p of fresh) autoQueued.add(p);
    if (front) autoQueue.unshift(...fresh); else autoQueue.push(...fresh);
    if (fresh.length) scheduleAuto(1500);
  };
  const songPaths = (songId) => {
    const songs = typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS : [];
    const song = songs.find(s => s && s.songId === songId);
    if (!song) return [];
    const track = typeof BGM_TRACK_BY_ID !== 'undefined' ? BGM_TRACK_BY_ID[song.bgmTrackId] : null;
    const paths = [track && track.src, stripVersion(song.artwork)].filter(Boolean);
    // 選曲時と最近の曲の自動取得で、音源より先に譜面を同じ容量枠で取る。演奏まで実行しない。
    const chart = typeof mhSongChartPath === 'function' && mhSongChartPath(songId);
    if (paths.length && chart) paths.unshift(chart);
    return paths;
  };
  // 曲えらびで選んだ曲・遊んだ曲を覚えて、前もって落とす
  const noteSong = (songId, { front = true } = {}) => {
    if (typeof songId !== 'string' || !songId) return;
    const paths = songPaths(songId);
    if (!paths.length) return;
    if (settings.songs[0] !== songId) {
      settings = { ...settings, songs: [songId, ...settings.songs.filter(s => s !== songId)].slice(0, ASSET_RECENT_SONG_LIMIT) };
      save();
    }
    if (settings.enabled && settings.auto) enqueue(paths, front);
  };
  const startAuto = async () => {
    if (!settings.enabled || !settings.auto) return;
    const m = await ensureManifest();
    if (!m) return;
    enqueue(Object.keys(m.files).filter(p => m.files[p].pack !== 'core' && ASSET_CORE_PREFIXES.some(pre => p.startsWith(pre))));
    for (const songId of settings.songs) enqueue(songPaths(songId));
    // カードの絵(小さい版→大きい版)は、バトルカードのまとまりを出してよいときだけ(公開前の遊ぶ人の端末では落とさない)
    if (assetPackOpen(assetPackOfId('card'))) {
      enqueue(assetCardArtPaths().filter(p => m.files[p]));
      for (const pre of ASSET_CARD_AUTO_PREFIXES) enqueue(Object.keys(m.files).filter(p => p.startsWith(pre)));
    }
  };

  // ---- 控えの見回り ----
  // 1日に1回、一覧の7分の1ずつ、置き場と見比べる(1週間で一回り)。遊んでいる時・ダウンロード中・画面が裏の時はしない。
  // 続けて働くのは0.03秒までにして、そのあと休む。控えにあるのに置き場に無い物が1つでもあれば、控えを捨てて、次に要る時に全部数え直す
  const SWEEP_EVERY = 86400000, SWEEP_PARTS = 7;
  let sweeping = false;
  const sweep = async () => {
    if (sweeping || !settings.enabled || !supported()) return null;
    sweeping = true;
    try {
      const saved = await MH_KEPT.all(), m = saved && await ensureManifest();
      if (!m || Date.now() - saved.state.sweptAt < SWEEP_EVERY) return null;
      const part = (saved.state.part || 0) % SWEEP_PARTS, cache = await window.caches.open(ASSET_CACHE_NAME), found = [];
      const files = Object.entries(m.files).filter(([, f]) => f.pack !== 'core').filter((x, i) => i % SWEEP_PARTS === part);
      let busy = 0;
      for (const [path, f] of files) {
        while (job || document.hidden || held() || wanting()) { if (!settings.enabled) return null; await new Promise(r => setTimeout(r, 5000)); }
        const key = keyOf(path, f.v), t = performance.now(), hit = await cache.match(absKey(path, f.v));
        if (hit && !saved.keys.has(key)) found.push(key);
        if (!hit && saved.keys.has(key) && await MH_KEPT.has(key)) { kept = null; await MH_KEPT.drop(); return { lost: key }; } // has … 見回りの間に、ほかの所が消した物は数えない
        busy += performance.now() - t;
        if (busy > 30) { busy = 0; await new Promise(r => setTimeout(r, 300)); }
      }
      await MH_KEPT.add(found); await MH_KEPT.note({ sweptAt: Date.now(), part: (part + 1) % SWEEP_PARTS });
      return { looked: files.length, found: found.length };
    } catch (e) { return null; } finally { sweeping = false; }
  };

  let listening = false;
  const listen = () => {
    if (listening || typeof window === 'undefined') return;
    listening = true;
    window.addEventListener('mh:song-prep-start', (e) => { const id = e && e.detail && e.detail.songId; if (id) noteSong(id, { front: false }); });
    const resume = () => scheduleAuto(3000);
    window.addEventListener('mh:song-prep-end', resume);
    window.addEventListener('mh:song-play-end', resume);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { resume(); void stayAwake(); } });
  };

  return {
    get enabled() { return settings.enabled; },
    get auto() { return settings.auto; },
    get job() { return job; },
    get ended() { return ended; },
    // 自動ダウンロードが取っている最中か(落ちたときの足あとの印 dl・24-crash-watch.jsx)
    get autoBusy() { return autoBusy; },
    get status() { return status; },
    get supported() { return supported(); },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    // 起動時に1回呼ぶ(70-bootstrap 相当の場所から)
    restore() {
      try { settings = normalizeAssetCacheSettings(JSON.parse(localStorage.getItem(ASSET_CACHE_KEY) || 'null')); } catch (e) { settings = normalizeAssetCacheSettings(null); }
      if (!supported()) return settings.enabled;
      listen();
      if (settings.enabled) { register(); setTimeout(startAuto, 45000); setTimeout(sweep, 120000); }
      return settings.enabled;
    },
    async setEnabled(next) {
      settings = { ...settings, enabled: !!next, enabledChosen: true };
      save();
      if (settings.enabled) { listen(); await register(); startAuto(); } else { cancel(); autoQueue.length = 0; autoQueued.clear(); await unregister(); }
      await refreshStatus(true);
      return settings.enabled;
    },
    setAuto(next) {
      settings = { ...settings, auto: !!next };
      save();
      if (settings.auto) startAuto(); else { autoQueue.length = 0; autoQueued.clear(); }
      emit();
      return settings.auto;
    },
    refreshStatus, download, cancel, remove, noteSong, sweep,
  };
})();

// 画面から状態を見るためのフック。開いているあいだだけ数え直す
function useAssetCacheState() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const off = ASSET_CACHE.subscribe(() => setTick(t => t + 1));
    ASSET_CACHE.refreshStatus();
    return off;
  }, []);
  return ASSET_CACHE;
}

const formatAssetMB = (bytes) => {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '0MB';
  const mb = n / 1024 / 1024;
  return mb >= 10 ? `${Math.round(mb)}MB` : `${mb.toFixed(1)}MB`;
};

// 起動時に記憶を読み、入なら SW を登録する(BATTLE_PERF と同じく、読み込んだ時点で1回だけ)
ASSET_CACHE.restore();
