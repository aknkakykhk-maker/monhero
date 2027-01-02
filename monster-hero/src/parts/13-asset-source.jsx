// ==== 音源などの読み先(MH_ASSET_NET) ====
//
// ファイル(いまは曲と環境音の mp3 だけ)を Supabase の置き場(公開バケット game-assets)から先に読み、だめなら GitHub Pages の同じファイルへ戻る。
// 説明の正本: docs/spec/ASSET_STORAGE.md(2026-12-22 社長「すーぱーべーすのほうがいいかも」。GitHub Pages の公開物は1GBまで)
//
// あとで絵・動画も同じ道で読めるように、種類は MH_ASSET_KINDS に足す(足すときの残りの仕事は資料の「絵へ広げるとき」)
//
// 【決めごと】
// ・どこから読むかは MH_ASSET_SOURCE.mode の1か所: 'pages'(今までどおり) / 'trial'(trial の曲だけ Supabase) / 'supabase'(全曲)
// ・効果音・声・ジングル(se-・voice-・jingle-)は対象にしない。小さくて数が多く、鳴らす直前に読む物もあるので、いつも GitHub Pages から読む。
//   モンサクの試合の音(se-mb-)などは一覧に載せておらず、置き場にも無い。聞きに行くと1音ごとに断られて遅れる(2026-12-26)
// ・置き場の名前は中身の印(sha256 の先頭12桁)。読んだ中身も同じ印かを確かめ、違えば使わない(=曲と判定の時刻はずれない)
// ・端末にためる場所と鍵(mh-assets-v1・「パス?v=印」)は事前ダウンロード(sw.js・25-asset-cache.jsx)と同じ。
//   もう持っている人は取り直さず、ここで読んだ物も2回目から通信しない
// ・本番の公開先でだけ使う。手元・検査では今までどおり同じ場所から読む(検査のたびに読み出しの量を使わない)
// ・読んだ数だけを知らせる(だれが・どの端末かは送らない)。返事が「止める」なら、そのあとは GitHub Pages から読む
// ・保存データ(mh_*)・ランキングには触れない
// 置き場から読んでよい種類。path が一致した物だけが対象
const MH_ASSET_KINDS = Object.freeze([
  Object.freeze({ re: /^audio\/(?!(?:se|voice|jingle)-)[^/]+\.mp3$/, ext: 'mp3', type: 'audio/mpeg' }),
]);
const MH_ASSET_SOURCE = Object.freeze({
  mode: 'supabase',
  trial: Object.freeze(['audio/bgm-monster-hero-theme.mp3']),
  // GitHub Pages に曲を残すか: 'all'(全部残す) / 'few'(置き場にある曲は外し、stay の曲だけ残す)。公開の道具 tools/ci/pages-songs.js も同じ値を見る。
  //   'few' では戻り先が無いので、stay のほかの曲は、つながらなかった後も休まず、長めに待つ(alone の値)。サーバーが「止める」と返した時だけ読まない。★戻す時は 'all' にして公開する(手順: docs/spec/ASSET_STORAGE.md「戻し方」)
  pages: 'few',
  // いつも残す曲。起動・HOME・バトルなど最初に鳴る物と、前の版の端末が最初に鳴らす物
  stay: Object.freeze([
    'audio/bgm-heroes-horizon-title.mp3', 'audio/bgm-title.mp3', 'audio/bgm-battle.mp3', 'audio/bgm-result.mp3', 'audio/bgm-game-over.mp3', 'audio/bgm-enhance.mp3',
    'audio/bgm-profile.mp3', 'audio/bgm-market.mp3', 'audio/bgm-pandora-boss-remix.mp3', 'audio/bgm-kaze-ga-soyogu-basho.mp3', 'audio/bgm-monster-hero-theme-alt.mp3', 'audio/bgm-dear-santa.mp3',
  ]),
  host: 'aknkakykhk-maker.github.io',
  base: 'https://zrzevudkbgtxlbvmuziy.supabase.co/storage/v1/object/public/game-assets/v1/',
  report: 'https://zrzevudkbgtxlbvmuziy.supabase.co/rest/v1/rpc/game_asset_report',
  cacheMs: 2000,    // 端末にためた物を探す長さ。過ぎたら今までの道へ(sw.js も同じ置き場を見るので、ためてあれば取り直さない)
  headMs: 4000,     // 返事が来るまで待つ長さ
  stallMs: 6000,    // 途中で中身が届かなくなってから待つ長さ
  alone: Object.freeze({ headMs: 12000, stallMs: 20000 }), // 戻り先が無い曲の待つ長さ
  restMs: 600000,   // つながらなかったあと、Supabase を試さずに休む長さ
  partCount: 3000000, // 曲の一部だけを読んだ分は、合わせてこの量(曲1本のおよその大きさ)になるごとに1本と数える
  reportMs: 5000,   // 読んだ数をまとめて知らせるまでの長さ
});

// 音源がどこまで届いたか(2026-12-27 r1226-170)。読む所(下の download・14-audio.jsx の readAudioBody)が書き、演奏画面の「曲を読み込んでいます」の窓が見る。
// size … 全部の大きさ。分からない時は 0(窓は数字を出さない)
const MH_LOAD_PROGRESS = (() => {
  const now = new Map(); let at = 0; // パス → { got, size } / at … 最後に何か届いた時刻(21-kept-sure-art.jsx が、回線が生きているかを見る)
  return Object.freeze({
    set: (path, got, size) => { at = Date.now(); now.set(path, { got, size: size > 0 && size >= got ? size : 0 }); },
    drop: (path) => { now.delete(path); },
    of: (path) => now.get(path) || null,
    at: () => at,
  });
})();

const MH_ASSET_NET = (() => {
  const KEY_RE = /^[0-9a-f]{12}$/;
  const running = new Map();    // 印 → { job, users }。選曲時の前もって落としと演奏の読み込みが重なっても1回だけ取る
  const badKeys = new Set();    // 中身の印が違った物・置き場にまだ無い物(この起動のあいだは試さない)
  let restUntil = 0, serverOff = false;
  // 途中で切れた曲の、届いた所まで。印 → { bytes, size }。次に頼まれた時は続きだけを頼む(2027-01-02。前は捨てて頭から取り直し、細い回線で進まなかった)。
  // 持つのは6曲・24MBまで(古い物から捨てる)。つないだ後に印を照合し、違えば捨てて頭から
  const halves = new Map(), HALF_MAX = 6, HALF_BYTES = 24e6;
  const keepHalf = (key, buf, n, size) => {
    halves.delete(key); halves.set(key, { bytes: buf.slice(0, n), size });
    let sum = 0; for (const h of halves.values()) sum += h.bytes.length;
    for (const [k, h] of halves) { if (halves.size <= HALF_MAX && sum <= HALF_BYTES) break; halves.delete(k); sum -= h.bytes.length; }
  };
  const stats = { far: 0, cached: 0, fail: 0, last: '' };

  // 検査は window.__mhAssetSourceTest で読み先を差し替える
  const setting = () => (typeof window !== 'undefined' && window.__mhAssetSourceTest ? { ...MH_ASSET_SOURCE, ...window.__mhAssetSourceTest } : MH_ASSET_SOURCE);
  const kindOf = (path) => (typeof path === 'string' && MH_ASSET_KINDS.find((k) => k.re.test(path))) || null;
  const wants = (cfg, path, key) => {
    if (cfg.mode !== 'supabase' && !(cfg.mode === 'trial' && cfg.trial.includes(path))) return false;
    if (!kindOf(path) || !KEY_RE.test(key || '')) return false;
    if (typeof window === 'undefined' || typeof fetch !== 'function' || typeof AbortController !== 'function') return false;
    if (window.location.hostname !== cfg.host) return false;
    return !!(window.crypto && window.crypto.subtle); // 中身を確かめられない端末では使わない
  };

  // GitHub Pages に戻り先が無い曲か
  const alone = (cfg, path) => cfg.pages === 'few' && !cfg.stay.includes(path);

  // ---- 端末の置き場(事前ダウンロードと同じ場所・同じ鍵) ----
  const localKey = (path, key) => new URL(`${encodeURI(path)}?v=${key}`, window.location.href).href;
  const localCache = async () => {
    try {
      if (typeof ASSET_CACHE === 'undefined' || !ASSET_CACHE.enabled || !ASSET_CACHE.supported) return null;
      return await window.caches.open(ASSET_CACHE_NAME);
    } catch (e) { return null; }
  };
  const asResponse = (bytes, kind) => new Response(bytes, { status: 200, headers: { 'Content-Type': kind.type, 'Content-Length': String(bytes.byteLength) } });

  // ---- 読んだ数の知らせ(まとめて。1回40本までは、サーバーの受け取る上限と同じ) ----
  // 開いて最初に使うとき1回、何も読んでいなくても聞く(もう止まっているのに、開くたびに読んでしまわないように)
  let okNames = [], ngReasons = [], reportTimer = null, asked = false;
  const sendReport = async (ask = false) => {
    clearTimeout(reportTimer); reportTimer = null;
    const p_ok = okNames.splice(0, 40), p_ng = ngReasons.splice(0, 40);
    if (!ask && !p_ok.length && !p_ng.length) return;
    try {
      const res = await fetch(setting().report, { method: 'POST', headers: SB_HEADERS, body: JSON.stringify({ p_ok, p_ng }), keepalive: true });
      if (res.ok && (await res.json()) === false) serverOff = true;
    } catch (e) { /* 数えられなくても、音は鳴る */ }
    if (okNames.length || ngReasons.length) queueReport();
  };
  const queueReport = () => { if (!reportTimer) reportTimer = setTimeout(sendReport, setting().reportMs); };
  if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('pagehide', () => { sendReport(); }); // 閉じる前に、まだの分を知らせる

  // ---- Supabase から読む ----
  const digestKey = async (bytes) => {
    const d = new Uint8Array(await window.crypto.subtle.digest('SHA-256', bytes), 0, 6);
    return Array.from(d, (b) => b.toString(16).padStart(2, '0')).join('');
  };
  const failure = (reason, onlyThis = false) => { const e = new Error(`asset source: ${reason}`); e.reason = reason; e.onlyThis = onlyThis; return e; };
  // note(届いた量, 全部の大きさ) … 届くたびに呼ぶ
  // range({ from, to }・to は含まない)を渡すと、その所だけを頼む。返り値は { bytes, whole }(whole … 曲の全部が届いた)
  const download = async (cfg, name, key, range = null, note = null, ctl = null) => {
    const abort = new AbortController(); if (ctl) ctl.abort = abort;
    let timer = null, timedOut = false, half = range ? null : halves.get(key) || null, buf = null, n = 0, size = 0;
    const from = range || (half ? { from: half.bytes.length, to: half.size } : null);
    const arm = (ms) => { clearTimeout(timer); timer = setTimeout(() => { timedOut = true; abort.abort(); }, ms); };
    try {
      arm(cfg.headMs);
      // 余計な見出しは付けない(付けると、別の場所からの読み込みの下調べ(OPTIONS)が1往復増える。Range は、決まりでは下調べの要らない見出し)
      // 控えは「ふつう」で読む。曲は1年の控えが付くので取り直さない。「無い」という返事は覚えさせない(強い控えで読むと、後から写した曲もずっと「無い」になる)
      const res = await fetch(`${cfg.base}${name}`, { cache: 'default', credentials: 'omit', signal: abort.signal, ...(from ? { headers: { Range: `bytes=${from.from}-${from.to - 1}` } } : {}) });
      if (!res.ok) { if (res.status === 416) halves.delete(key); throw failure('http', res.status === 400 || res.status === 404); } // 置き場に無い物は 400 で返る
      if (half && res.status !== 206) half = null; // 続きを頼んでも全部が返った時は、頭から受け取る
      if (!range) halves.delete(key);              // ここから先は buf が持つ
      arm(cfg.stallMs);
      let bytes;
      if (res.body && res.body.getReader) {
        // 受け皿は1つだけ作って書き足す(細切れをためてからつなぐと、終わりに曲2本ぶんのメモリが要る。14-audio.jsx の readAudioBody と同じ)
        const reader = res.body.getReader(); size = half ? half.size : Number(res.headers.get('content-length'));
        buf = new Uint8Array(size > 0 && size <= 67108864 ? size : 1048576);
        if (half) { buf.set(half.bytes); n = half.bytes.length; }
        if (note) note(n, size);
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          arm(cfg.stallMs);
          if (n + value.length > buf.length) { const more = new Uint8Array(Math.max(buf.length * 2, n + value.length)); more.set(buf.subarray(0, n)); buf = more; }
          buf.set(value, n); n += value.length;
          if (note) note(n, size);
        }
        bytes = n === buf.length ? buf.buffer : buf.slice(0, n).buffer;
      } else if (half) throw failure('net'); // 続きをつなげない端末では、次から頭で取り直す
      else bytes = await res.arrayBuffer();
      clearTimeout(timer);
      // 一部だけの返事は、印の照合ができないので長さを見る(置き場の名前が中身の印なので、別の版の中身は返らない)
      if (range && res.status === 206) {
        if (bytes.byteLength !== range.to - range.from) throw failure('net');
        return { bytes, whole: false };
      }
      buf = null; // 届き終わった。ここから先でだめになっても、途中の分としては残さない
      if ((await digestKey(bytes)) !== key) throw failure('hash', !half); // つないだ物が違う時は、その曲を見限らず頭から取り直す
      return { bytes, whole: true };
    } catch (e) {
      if (!range && buf && n > 0 && n < size) keepHalf(key, buf, n, size);
      throw (e && e.reason) ? e : failure(timedOut ? 'timeout' : 'net');
    } finally { clearTimeout(timer); }
  };

  // 戻り先の無い曲を裏で取っている時(back)は、1本だめでも全体を休ませない。間をあけて取り直すのは、呼んだ側(25-asset-cache.jsx)がする
  const failed = (cfg, key, e, calm = false) => {
    stats.fail++; stats.last = e.reason;
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    if (e.onlyThis) badKeys.add(key); // その曲だけ。ほかの曲は休ませない
    else if (!offline && !calm) restUntil = Date.now() + cfg.restMs;
    if (!offline) { ngReasons.push(e.reason); queueReport(); }
    return null;
  };
  const resting = (key) => serverOff || badKeys.has(key) || Date.now() < restUntil;

  const load = async (cfg, path, key, back, ctl) => {
    const kind = kindOf(path), name = `${key}.${kind.ext}`;
    // 端末の置き場が返事をしない端末がある。そこで固まらないように、待つ長さを決めておく
    let cache = null, waiting = null;
    const look = (async () => {
      cache = await localCache();
      try { const hit = cache && await cache.match(localKey(path, key)); return hit ? await hit.arrayBuffer() : null; } catch (e) { return null; }
    })();
    const kept = await Promise.race([look, new Promise((r) => { waiting = setTimeout(() => r('late'), cfg.cacheMs); })]);
    clearTimeout(waiting);
    if (kept === 'late' && !alone(cfg, path)) { stats.last = 'cache-late'; return null; }
    if (kept && kept !== 'late') { stats.cached++; stats.last = 'cache'; return kept; }
    if (serverOff || (resting(key) && !alone(cfg, path)) || (back && badKeys.has(key))) return null; // 戻り先が無い曲は休まない。置き場に無いと分かった曲は、裏では公開物の側を見る
    if (ctl.stopped) return null;
    MH_LOAD_PROGRESS.drop(path); // 前に読み終えた時の数字を、返事が来るまで見せない
    try {
      const { bytes } = await download(cfg, name, key, null, (got, size) => MH_LOAD_PROGRESS.set(path, got, size), ctl);
      stats.far++; stats.last = 'supabase';
      okNames.push(name); queueReport();
      // ためるのは待たない(容量いっぱいなどで失敗しても、音は鳴らす)。裏の事前ダウンロードは、呼んだ側がためる(同じ曲を2回書かない)
      if (cache && !back) cache.put(localKey(path, key), asResponse(bytes, kind)).then(() => MH_KEPT.add([`${path}?v=${key}`])).catch(() => {});
      return bytes;
    } catch (e) { MH_LOAD_PROGRESS.drop(path); if (ctl.stopped) return null; const calm = back && alone(cfg, path); ctl.again = calm && !e.onlyThis; return failed(cfg, key, e, calm); } // 遊び始めたので自分で止めた分は、だめだった数に入れない
  };

  const waitsOf = (cfg, path) => (alone(cfg, path) ? { ...cfg, ...cfg.alone } : cfg);
  const ask = () => { if (!asked) { asked = true; sendReport(true); } };
  // 中身(ArrayBuffer)を返す。null なら、呼んだ側が今までどおり GitHub Pages から読む
  // told … 裏の事前ダウンロードが渡す入れ物。「あとで同じ道で取り直せばよい」時に again が立つ
  const fetchBytes = async (path, key, back = false, told = null) => {
    const cfg = waitsOf(setting(), path);
    if (!wants(cfg, path, key)) return null;
    ask();
    let entry = running.get(key);
    if (!entry) {
      const ctl = { abort: null, stopped: false, again: false };
      entry = { users: 0, back, ctl, job: load(cfg, path, key, back, ctl).finally(() => running.delete(key)) };
      running.set(key, entry);
    }
    entry.users++;
    const bytes = await entry.job; if (told) told.again = entry.ctl.again;
    if (!bytes && entry.back && !back && !serverOff && alone(cfg, path)) return fetchBytes(path, key); // 裏のダウンロードに相乗りして読めなかった時は、自分で読みに行く
    // 音に戻す処理(decodeAudioData)は渡した中身を空にするので、何人かで分けるときは写しを渡す
    return bytes && entry.users > 1 ? bytes.slice(0) : bytes;
  };
  // 事前ダウンロード用。ためる形(Response)で返す。ためるのは呼んだ側。
  // null … 公開物の側を見る / again の付いた失敗 … 戻り先の無い曲が届かなかった(公開物へ回しても 404 で、sw.js が短い待ち時間で頭から取る遠回りになるだけ)
  const fetchResponse = async (path, key) => {
    const told = {}, bytes = await fetchBytes(path, key, true, told);
    if (!bytes && told.again) { const e = new Error('asset source: later'); e.again = true; throw e; }
    return bytes ? asResponse(bytes, kindOf(path)) : null;
  };
  // いままでに届いた量(取っている途中か、途中で切れて持っている分)
  const gotOf = (path, key) => { const now = running.has(key) && MH_LOAD_PROGRESS.of(path), half = halves.get(key); return Math.max(now ? now.got : 0, half ? half.bytes.length : 0); };
  const forgetHalves = () => halves.clear(); // ダウンロードを取り消した時。持っていたメモリを返す
  // 裏の事前ダウンロードが取っている途中の物を止める(遊び始めた時)。演奏などが一緒に待っている物は止めない
  const stopBack = () => { for (const e of running.values()) if (e.back && e.users < 2) { e.ctl.stopped = true; if (e.ctl.abort) e.ctl.abort.abort(); } };
  // 曲の一部(from から to の手前まで)だけを読む。返り値は { bytes, whole } か null(null なら、呼んだ側が GitHub Pages から読む)。
  // 端末にためた曲から切り出すのは呼んだ側(14-audio.jsx の fetchAudioPart)がする。ここで読んだ一部は、端末にはためない
  // 数の知らせは曲1本の大きさで数えられるので、一部を読むたびに送ると何倍にもなる。partCount ごとに1本とする
  let partBytes = 0;
  const fetchPart = async (path, key, from, to) => {
    const cfg = waitsOf(setting(), path);
    if (!wants(cfg, path, key) || !(from >= 0 && to > from)) return null;
    ask();
    if (serverOff || (resting(key) && !alone(cfg, path))) return null;
    const name = `${key}.${kindOf(path).ext}`;
    try {
      const got = await download(cfg, name, key, { from, to });
      stats.far++; stats.last = 'supabase';
      partBytes += got.bytes.byteLength;
      if (partBytes >= cfg.partCount) { partBytes %= cfg.partCount; okNames.push(name); queueReport(); }
      return got;
    } catch (e) { return failed(cfg, key, e); }
  };
  return { fetchBytes, fetchPart, fetchResponse, stopBack, gotOf, forgetHalves, alone: (path) => alone(setting(), path), stats: () => ({ ...stats, serverOff, resting: Date.now() < restUntil }) };
})();
