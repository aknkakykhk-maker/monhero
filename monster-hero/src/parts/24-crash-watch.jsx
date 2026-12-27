// ==================== 落ちたときの記録(台帳 r1207-028 レイドで落ちる・社長の選択「直しを公開＋記録も作る」) ====================
// スマホでメモリが足りなくなってページごと落とされた瞬間には、ゲームのコードは動かない。そこで
//   ・遊んでいる間(画面が前に出ている間)は「開いている」と、いまの画面・時刻を端末に書き続ける
//   ・裏へ回った・閉じた・読み込み直した(visibilitychange hidden / pagehide)ときは「ふつうに離れた」と書き換える
//   ・次に起動したとき「開いている」のまま残っていたら、前回は前に出たまま終わった(落ちた)と見て、記録に足し、HOME で一度だけ知らせる
// ★保存は新しいキーだけ(CLAUDE.md ⑦)。既存のキーは読まない・書かない。読み込みは壊れた値でも既定値へ落とす
//   mh_crash_watch_v1 … いまの様子 { v:1, open, screen, mode, since, beat }(1つだけ・上書き)
//   mh_crash_log_v1   … 落ちた記録の一覧(新しい順・最大 CRASH_LOG_MAX 件){ at, screen, mode, playedSec, mem, device, seen }
//   (2026-12-12 r1210-002 社長「パソコンとつなぐのは無理」→ 落ちる直前の足あと trail を、上の2つの値に項目として足した。
//    古い記録に trail が無くても読める。送るときは crash_reports の trail 列。列がまだ無ければ trail を外して送り直す)
// ★ゲームの数字・セーブデータ・ランキングには触れない
// ★落ちた記録は、次に起動したときに1件ずつサーバーの crash_reports 表へ送る(2026-12-10 r1210-027 窓口・社長「落ちた記録を集める仕組みは必ず作る」)。
//   送るのは 時刻・画面・遊んでいた時間・JS のメモリ・端末の種類(OS と Chrome の版)・端末のメモリの量・JS の上限・最後に鳴らした曲・ゲームの版 だけ。
//   名前・ID・セーブデータは送らない。送れたら記録に sent を付けて二度と送らない(表がまだ無い・通信できないときは次の起動でまた試す)
const CRASH_WATCH_KEY = 'mh_crash_watch_v1';
const CRASH_LOG_KEY = 'mh_crash_log_v1';
const CRASH_LOG_MAX = 5;
const CRASH_WATCH_BEAT_MS = 15000;          // 前に出ている間、この間隔で時刻を書き直す
const CRASH_WATCH_STALE_MS = 6 * 3600000;   // これより古い「開いている」は数えない(端末の時計のずれ・何日も前の物)
const crashWatchRead = (key, fallback) => {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const v = JSON.parse(raw);
    return v == null ? fallback : v;
  } catch (e) { return fallback; }
};
const crashWatchWrite = (key, value) => { try { if (typeof localStorage !== 'undefined') localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} };
const crashLogNormalize = (v) => (Array.isArray(v) ? v : []).filter((e) => e && typeof e === 'object' && Number.isFinite(Number(e.at)))
  .map((e) => ({ at: Number(e.at), screen: typeof e.screen === 'string' ? e.screen.slice(0, 40) : '', mode: typeof e.mode === 'string' ? e.mode.slice(0, 40) : '',
    playedSec: Number.isFinite(Number(e.playedSec)) ? Math.max(0, Math.round(Number(e.playedSec))) : 0,
    mem: Number.isFinite(Number(e.mem)) ? Math.round(Number(e.mem)) : null, device: typeof e.device === 'string' ? e.device.slice(0, 60) : '', seen: e.seen === true,
    song: typeof e.song === 'string' ? e.song.slice(0, 60) : '', gb: Number.isFinite(Number(e.gb)) && Number(e.gb) > 0 ? Number(e.gb) : null,
    heap: Number.isFinite(Number(e.heap)) && Number(e.heap) > 0 ? Math.round(Number(e.heap)) : null, ver: typeof e.ver === 'string' ? e.ver.slice(0, 20) : '', sent: e.sent === true,
    trail: crashTrailText(e.trail) }))
  .slice(0, CRASH_LOG_MAX);
// 端末の種類(知らせの中に出して、テスターさんが送ってくれたときに分かるように)。名前と OS の版だけ
const crashWatchDevice = () => {
  try {
    const ua = String((typeof navigator !== 'undefined' && navigator.userAgent) || '');
    const ios = ua.match(/(iPhone|iPad|iPod).*?OS (\d+)[_.](\d+)/);
    if (ios) return `${ios[1]} iOS ${ios[2]}.${ios[3]}`;
    if (/Macintosh/.test(ua) && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1) return 'iPad';
    const and = ua.match(/Android (\d+(?:\.\d+)?)/);
    if (and) return `Android ${and[1]}${/Chrome\/(\d+)/.test(ua) ? ` Chrome ${ua.match(/Chrome\/(\d+)/)[1]}` : ''}`;
    if (/Windows/.test(ua)) return 'Windows';
    if (/Mac OS X/.test(ua)) return 'Mac';
    return 'その他';
  } catch (e) { return 'その他'; }
};
// JS の使用メモリ(MB)。Chrome だけが教えてくれる。分からなければ null
const crashWatchMem = () => {
  try { const m = typeof performance !== 'undefined' && performance.memory; return m && Number.isFinite(m.usedJSHeapSize) ? Math.round(m.usedJSHeapSize / 1048576) : null; } catch (e) { return null; }
};
// 端末のメモリの量(GB・Android の Chrome などが教える)と、JS が使える上限(MB・32bit 版の Chrome は小さい)。分からなければ null
const crashWatchDeviceGb = () => { try { const v = Number(typeof navigator !== 'undefined' && navigator.deviceMemory); return Number.isFinite(v) && v > 0 ? v : null; } catch (e) { return null; } };
const crashWatchHeapLimit = () => { try { const m = typeof performance !== 'undefined' && performance.memory; return m && Number.isFinite(m.jsHeapSizeLimit) ? Math.round(m.jsHeapSizeLimit / 1048576) : null; } catch (e) { return null; } };
// 落ちる直前の足あと(2026-12-12 r1210-002)。画面・曲が変わったときと、前に出ている間の15秒ごとに1つ足し、新しい CRASH_TRAIL_MAX 個だけ持つ。
//   1つは「起動からの秒 画面 m:JSのMB n:部品の数 i:絵の数 c:canvasの画素(百万)」の短い文字(曲が変わったときは「秒 ♪曲」)。
//   頭に画面の大きさと画素の密度を1つ置く。名前・ID・セーブデータは入れない
//   (2026-12-13 r1210-002 追記7)後ろに足した: 層の印(read/book/raid/event/life/notes/bq)・g:展開した絵の推定MB・a:持っている音の推定MB・dl:自動ダウンロード中。前の読み方はそのまま使える
const CRASH_TRAIL_MAX = 30;
const crashTrailHead = () => { try { return `${Math.round(window.innerWidth)}x${Math.round(window.innerHeight)}@${Math.round((Number(window.devicePixelRatio) || 1) * 100) / 100}`; } catch (e) { return ''; } };
const crashTrailSample = () => {
  const out = {};
  try {
    if (typeof document === 'undefined') return out;
    out.n = document.getElementsByTagName('*').length;
    out.i = document.images.length;
    let px = 0; const cs = document.getElementsByTagName('canvas');
    for (let k = 0; k < cs.length; k++) px += (cs[k].width || 0) * (cs[k].height || 0);
    out.c = Math.round(px / 100000) / 10;
    // 展開した絵の推定 MB(r1210-002 追記7): 画面の <img> の元の大きさ×4(同じ絵は1回)と canvas の画素×4。m(performance.memory)は約20分に1回しか変わらないので、こちらを主に見る
    const seenImg = new Set(); let ib = px * 4; const imgs = document.images;
    for (let k = 0; k < out.i; k++) { const im = imgs[k]; const u = im && (im.currentSrc || im.src); if (!u || seenImg.has(u) || !im.naturalWidth) continue; seenImg.add(u); ib += im.naturalWidth * im.naturalHeight * 4; }
    out.g = Math.round(ib / 1048576);
    // RAID_JACK はイベントの親画面。属性値や内容は記録せず、固定の印だけを足す。
    if (document.querySelector('[data-xmas-novel="read"]')) out.layer = 'read';
    else if (document.querySelector('[data-xmas-novel]')) out.layer = 'book';
    else if (document.querySelector('[data-raid-jack-screen]')) out.layer = 'raid';
    else if (document.querySelector('[data-xmas-event]')) out.layer = 'event';
    // HOME の上に開く器(画面の名前は HOME のまま・r1210-002 追記6): 助手ライフ・更新履歴の一覧(開くと部品が4000以上増える)
    else if (document.querySelector('[data-assistant-life-screen]')) out.layer = 'life';
    else if (document.querySelector('[data-changelog-list]')) out.layer = 'notes';
    // ビートクエスト(演奏中も RHYTHM_PLAY のままなので、演奏の上の絵 data-beat-quest-cap で見分ける)
    else if (document.querySelector('[data-beat-quest-cap],[data-beat-quest],[data-beat-quest-battle]')) out.layer = 'bq';
  } catch (e) {}
  // 展開した音の推定 MB(14-audio.jsx が持つ AudioBuffer の合計・試聴の分も)と、自動ダウンロードが取っている最中か
  try { const a = typeof Audio_ !== 'undefined' && Audio_.heldAudioMB ? Audio_.heldAudioMB() : null; if (Number.isFinite(a)) out.a = a; } catch (e) {}
  try { if (typeof ASSET_CACHE !== 'undefined' && (ASSET_CACHE.autoBusy || ASSET_CACHE.job)) out.dl = true; } catch (e) {}
  // 手放せる持ち物の合計 MB(10-core.jsx の MEM_HELD・解いた音・握る絵・演奏の取り置きの canvas など。画面に出ていない分も入る・第2段 A)
  try { if (typeof MEM_HELD !== 'undefined') out.h = MEM_HELD.totalMB(); } catch (e) {}
  return out;
};
const CRASH_TRAIL_CHARS = 1500;
// 本体より先に読まれる data/rhythm-mode.js が置いた「あとで登録してほしい持ち物」を MEM_HELD へ(数えるだけ・第2段 A)
try { if (typeof window !== 'undefined' && Array.isArray(window.__mhMemHeldLate)) for (const [name, f, opts] of window.__mhMemHeldLate) MEM_HELD.add(name, f, opts); } catch (e) {}
const crashTrailText = (v) => (typeof v === 'string' ? v.slice(0, CRASH_TRAIL_CHARS) : '');
const crashWatchBuild = () => { try { return typeof window !== 'undefined' && typeof window.__mhBuildDate === 'string' ? window.__mhBuildDate.slice(0, 20) : ''; } catch (e) { return ''; } };
// ==== 途切れ方を見分ける心拍(2026-12-14 社長「重くなったのが原因と決まっているのか」→ 決めつけず、途切れ方を見分ける記録から) ====
// 前に出ている間、主の処理が CRASH_HB_MS ごとに時刻を書く(save の beat)。あわせて、最後のコマ描画・最後の操作・長い仕事の最大・
//   タイマーの遅れの最大(直近30秒)・見えていたか・回線を持つ。落ちたあと次の起動で、足あとの最後に「end …」を1つ足す。
// 固まり(主の処理が止まったまま終わった)と突然消えた(プロセスごと落とされた)を分けるため、小さな裏の作業(Worker)が主の処理の
//   心拍を受け取り、自分の時刻と一緒に IndexedDB(mh_crash_hb_v1)へ書く。主の処理が固まっても Worker は動き続けるので、
//   次の起動で「Worker の最後の時刻 − 主の処理の最後の心拍」= 固まっていた秒数(wk)が分かる。プロセスごと落ちれば両方同時に止まる(wk0)。
// 書くのは時刻と数だけ。ゲームの数字・セーブデータ・ランキングには触れない。遊び・見た目は変えない
const CRASH_HB_MS = 2000;
const CRASH_HB_WORKER_MS = 3000;
const CRASH_HB_WINDOW_MS = 30000;
const CRASH_HB_DB = 'mh_crash_hb_v1';
const CRASH_HB = (() => {
  const st = { input: 0, frame: 0, prevTick: 0, gaps: [], longs: [], worker: null };
  const now = () => Date.now();
  const recent = (arr) => { const t = now() - CRASH_HB_WINDOW_MS; while (arr.length && arr[0][0] < t) arr.shift(); return arr; };
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const onInput = () => { st.input = now(); };
    try { for (const k of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(k, onInput, { capture: true, passive: true }); } catch (e) {}
    try { if (typeof PerformanceObserver === 'function' && (PerformanceObserver.supportedEntryTypes || []).includes('longtask')) new PerformanceObserver((l) => { for (const e of l.getEntries()) { st.longs.push([now(), Math.round(e.duration)]); if (st.longs.length > 60) st.longs.shift(); } }).observe({ type: 'longtask' }); } catch (e) {}
  }
  const net = () => { try { const n = typeof navigator !== 'undefined' ? navigator : null; if (!n) return ''; if (n.onLine === false) return 'off'; const c = n.connection; return (c && typeof c.effectiveType === 'string' ? c.effectiveType : 'on').slice(0, 8); } catch (e) { return ''; } };
  // 心拍のたびに呼ぶ: タイマーの遅れを測り、次のコマが描かれたら時刻を残す(描画が止まっていると frame が古いまま)。Worker へ時刻を渡す
  // open が false(裏へ回った・閉じた)の間は、Worker へ 0 を送って書き込みを止める(電池のため・2026-12-14 ミハリの気がかり)。前に戻れば次の心拍で再開する
  //   止める直前に1回だけ「裏へ回った」(h:1)を IndexedDB へ書く。localStorage はプロセスごと消えると最後の十数秒が残らず、裏で消された物が
  //   前に出たまま消えた形で残るため(2026-12-14 窓口がブラウザで確かめた)。次の起動で足あとの wk の後ろに「bg」が付く。前に戻ると h の無い値で上書きされる
  const tick = (open) => {
    const t = now();
    if (st.prevTick) st.gaps.push([t, Math.max(0, t - st.prevTick - CRASH_HB_MS)]);
    if (st.gaps.length > 30) st.gaps.shift();
    st.prevTick = t;
    try { if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => { st.frame = now(); }); } catch (e) {}
    try { if (st.worker) st.worker.postMessage(open === false ? 0 : t); } catch (e) {}
  };
  const pause = () => { try { if (st.worker) st.worker.postMessage(0); } catch (e) {} };
  // save に足す小さな値(時刻はそのまま・ほかは数)
  const snap = () => {
    const g = recent(st.gaps).reduce((m, x) => Math.max(m, x[1]), 0);
    const ls = recent(st.longs);
    return { f: st.frame, i: st.input, g, lt: ls.reduce((m, x) => Math.max(m, x[1]), 0), ln: ls.length, v: typeof document !== 'undefined' ? String(document.visibilityState || '').slice(0, 1) : '', n: net() };
  };
  // 前回の心拍の値から、足あとの最後に足す1つを作る(秒は心拍の時刻 beat から数える。値が無ければ ?)
  const endText = (hb, beat) => {
    const h = hb && typeof hb === 'object' ? hb : {};
    const ago = (x) => (Number.isFinite(Number(x)) && Number(x) > 0 && Number.isFinite(beat) ? Math.max(0, Math.round((beat - Number(x)) / 1000)) : '?');
    const num = (x) => (Number.isFinite(Number(x)) ? Math.round(Number(x)) : '?');
    return `end f${ago(h.f)} i${ago(h.i)} g${num(h.g)} lt${num(h.lt)}/${num(h.ln)} v${typeof h.v === 'string' && h.v ? h.v.slice(0, 1) : '?'} n${typeof h.n === 'string' && h.n ? h.n.slice(0, 8) : '?'}`;
  };
  // IndexedDB の1件を読む・Worker を立てる(読み終えてから立てる。先に立てると前回の値を上書きしてしまう)
  const readWorker = () => new Promise((resolve) => {
    try {
      const idb = typeof window !== 'undefined' ? window.indexedDB : null;
      if (!idb) { resolve(null); return; }
      const r = idb.open(CRASH_HB_DB, 1);
      r.onupgradeneeded = () => { try { r.result.createObjectStore('hb'); } catch (e) {} };
      r.onerror = () => resolve(null);
      r.onsuccess = () => { try { const db = r.result; const q = db.transaction('hb', 'readonly').objectStore('hb').get('k'); q.onsuccess = () => { resolve(q.result || null); db.close(); }; q.onerror = () => { resolve(null); db.close(); }; } catch (e) { resolve(null); } };
    } catch (e) { resolve(null); }
  });
  const WORKER_SRC = `let m=0,last=0,s='',db=null;const put=(m,h)=>{const v={w:Date.now(),m:m};if(h)v.h=1;if(s)v.s=s;try{db.transaction('hb','readwrite').objectStore('hb').put(v,'k')}catch(x){}};const r=indexedDB.open(${JSON.stringify(CRASH_HB_DB)},1);r.onupgradeneeded=()=>{try{r.result.createObjectStore('hb')}catch(e){}};r.onsuccess=()=>{db=r.result};onmessage=(e)=>{const d=e.data;if(d&&typeof d==='object'){s=String(d.s||'');if(d.m){m=d.m;last=m}if(s&&m&&db)put(m);return}if(d){m=d;last=m;return}if(m&&db)put(last,1);m=0};setInterval(()=>{if(db&&m)put(m)},${CRASH_HB_WORKER_MS});`;
  const startWorker = () => {
    try {
      const W = typeof window !== 'undefined' ? window.Worker : null;
      if (st.worker || typeof W !== 'function' || typeof Blob !== 'function' || typeof URL === 'undefined' || !window.indexedDB) return;
      const url = URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }));
      st.worker = new W(url);
      st.worker.onerror = () => { try { st.worker.terminate(); } catch (e) {} st.worker = null; };
    } catch (e) { st.worker = null; }
  };
  // 演奏画面に入ってから8秒だけの細かい足あと(2026-12-22 社長「プレイ中落ちる原因究明とその直しも進めたい」)。
  //   iPhone で落ちた記録は、足あとの最後が「演奏画面に入った1行」で切れる物が多い。15秒ごとの行と2秒ごとの心拍では、始まりのどこかが分からない。
  //   localStorage は最後の十数秒が消えることがあるので、Worker から IndexedDB へその場で書く(mh_crash_hb_v1 の値に項目 s を足すだけ)。
  //   s の形 … 「h152 x4 0,0.3,0.7,1.2,…」= 入った時に握っている物の合計MB・この起動で手放した WebGL の数・書けた時刻(秒)。次の起動で「st …」として足あとの後ろに付く
  //   2026-12-24: 入って0.3秒以内に消えた記録が続いたので、その間の印を3つ、行の後ろに空白で区切って足す(前からの「0,0.3,…」の形は変えない)。1曲に3回だけで、毎コマの処理には足さない
  //     p0.02 … 演奏の画面を描き始める直前 / g0.05 … 光の描画(WebGL)を作った(作らない設定では付かない) / r0.12 … 最初の画面を描き終えた次のコマ(数字は入ってからの秒)
  const START_MARKS = [300, 700, 1200, 2000, 3000, 4500, 6000, 8000];
  let startTimers = [], startRun = null, startEarly = 0;
  const startMarks = (on) => {
    startTimers.forEach((t) => clearTimeout(t)); startTimers = []; startRun = null;
    const send = (text) => { try { if (st.worker) st.worker.postMessage(text ? { s: text, m: now() } : { s: '' }); } catch (e) {} };
    if (!on) { send(''); return; }
    let held = '', made = '';
    try { held = `h${MEM_HELD.totalMB()} `; } catch (e) {}
    try { made = `x${rhythmReleasedGLCount()} `; } catch (e) {}
    let text = `${held}${made}0`, steps = '';
    const run = startRun = { at: now(), step: (k) => { if (startRun !== run || steps.includes(` ${k}`) || document.visibilityState === 'hidden') return; steps += ` ${k}${Math.round(Math.min(99, Math.max(0, (now() - run.at) / 1000)) * 100) / 100}`; send(text + steps); } };
    // 光の描画は、画面の名前が変わった知らせより先に作られることがある。その時は 0秒として付ける
    if (startEarly && now() - startEarly < 1000) steps = ' g0';
    startEarly = 0;
    send(text + steps);
    try { requestAnimationFrame(() => { run.step('p'); if (startRun === run) requestAnimationFrame(() => run.step('r')); }); } catch (e) {}
    for (const ms of START_MARKS) startTimers.push(setTimeout(() => { if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return; text += `,${ms / 1000}`; send(text + steps); }, ms));
  };
  const startStep = (k) => { if (startRun) startRun.step(k); else startEarly = now(); };
  const startText = (v) => (typeof v === 'string' && v ? ` st ${v.replace(/[^\w ,.]/g, '').slice(0, 80)}` : '');
  return { tick, pause, snap, endText, readWorker, startWorker, startMarks, startStep, startText };
})();
// 足あとの最後に1つ足す(頭の画面の大きさは残し、長すぎれば頭のすぐ後ろの古い行から外す)
const crashTrailAppend = (trail, text) => {
  const parts = String(trail || '').split(';');
  while (parts.length > 1 && (parts.join(';') + ';' + text).length > CRASH_TRAIL_CHARS) parts.splice(1, 1);
  return (parts.join(';') + ';' + text).slice(0, CRASH_TRAIL_CHARS);
};
// 起動したときに1回だけ: 前回の「開いている」が残っていれば記録に足す。そのあと今回の分を書き始める
const CRASH_WATCH = (() => {
  const state = { screen: '', mode: '', since: Date.now(), open: true, mem: null, song: '', ver: crashWatchBuild(), trail: [], over: '', overTab: '' };
  const sec = () => Math.round((Date.now() - state.since) / 1000);
  // 記録に書く画面の名前。HOME の上に開く器(助手ライフ)を開いている間は、その名前にする(2026-12-14 crash_reports id 31: 助手ライフで落ちても HOME と記録されていた)。
  //   App の画面(state.screen)は変えない(画面を出たときの MEM_HELD.enter は今まで通り App の画面で動く)
  const recScreen = () => (state.over && state.screen === 'HOME' ? state.over : state.screen);
  const step = (text) => { state.trail.push(text); if (state.trail.length > CRASH_TRAIL_MAX) state.trail.splice(0, state.trail.length - CRASH_TRAIL_MAX); };
  const stepNow = () => { const x = crashTrailSample(); const sc = recScreen(); step(`${sec()} ${(sc + (state.over && sc === state.over && state.overTab ? ':' + state.overTab : '') + (state.mode ? '/' + state.mode : '')).slice(0, 36) || '-'} m${state.mem == null ? '?' : state.mem} n${x.n == null ? '?' : x.n} i${x.i == null ? '?' : x.i} c${x.c == null ? '?' : x.c}${x.layer ? ' ' + x.layer : ''}${x.g == null ? '' : ' g' + x.g}${x.a == null ? '' : ' a' + x.a}${x.h == null ? '' : ' h' + x.h}${x.dl ? ' dl' : ''}`); };
  let crashAt = null; // この起動で記録に足した落ちた記録の時刻(あとで Worker の値を足す)
  try {
    const prev = crashWatchRead(CRASH_WATCH_KEY, null);
    const beat = prev && Number(prev.beat);
    // タブ破棄後の再読み込み(document.wasDiscarded)は、本当に落ちたのかを見分けきれない(Android で描画のプロセスが落とされたあとの読み直しに付かないとは確かめられていない)。
    //   記録は捨てずに残して送り、足あとの頭に「discarded」の印を付ける。プレイヤーへの「落ちた」の知らせは出さない(seen)
    const discarded = typeof document !== 'undefined' && document.wasDiscarded === true;
    if (prev && typeof prev === 'object' && prev.open === true && Number.isFinite(beat) && Date.now() - beat >= 0 && Date.now() - beat < CRASH_WATCH_STALE_MS) {
      const since = Number(prev.since);
      const log = crashLogNormalize(crashWatchRead(CRASH_LOG_KEY, []));
      log.unshift({ at: beat, screen: typeof prev.screen === 'string' ? prev.screen : '', mode: typeof prev.mode === 'string' ? prev.mode : '',
        playedSec: Number.isFinite(since) ? Math.max(0, Math.round((beat - since) / 1000)) : 0,
        mem: Number.isFinite(Number(prev.mem)) ? Number(prev.mem) : null, device: crashWatchDevice(), seen: discarded,
        song: typeof prev.song === 'string' ? prev.song : '', gb: crashWatchDeviceGb(), heap: crashWatchHeapLimit(), ver: typeof prev.ver === 'string' ? prev.ver : '', sent: false,
        trail: crashTrailAppend(crashTrailText(discarded ? `discarded;${typeof prev.trail === 'string' ? prev.trail : ''}` : prev.trail), CRASH_HB.endText(prev.hb, beat)) });
      crashAt = beat;
      crashWatchWrite(CRASH_LOG_KEY, crashLogNormalize(log));
    }
  } catch (e) {}
  // 古い行から外し、最後の足あとを途中で切らない。
  const trailText = () => {
    const head = crashTrailHead();
    while (state.trail.length && (head + ';' + state.trail.join(';')).length > CRASH_TRAIL_CHARS) state.trail.shift();
    return [head, ...state.trail].join(';');
  };
  const faulted = new Set();
  const save = () => crashWatchWrite(CRASH_WATCH_KEY, { v: 1, open: state.open, screen: recScreen(), mode: state.mode, since: state.since, beat: Date.now(), mem: state.mem, song: state.song, ver: state.ver,
    trail: trailText(), hb: CRASH_HB.snap() });
  const visible = () => typeof document === 'undefined' || document.visibilityState !== 'hidden';
  state.open = visible();
  save();
  if (typeof document !== 'undefined') {
    const sync = () => { state.open = visible(); if (!state.open) CRASH_HB.pause(); save(); };
    document.addEventListener('visibilitychange', sync);
    document.addEventListener('freeze', () => { state.open = false; CRASH_HB.pause(); save(); });
    document.addEventListener('resume', sync);
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', () => { state.open = false; CRASH_HB.pause(); save(); });
    window.addEventListener('pageshow', () => { state.open = visible(); save(); });
    const beat = setInterval(() => { if (!state.open) return; state.mem = crashWatchMem(); stepNow(); save(); }, CRASH_WATCH_BEAT_MS);
    // 検査の中(node)では、この繰り返しがプロセスを抜けさせないので unref する(10-core.jsx と同じ扱い)
    if (beat && typeof beat.unref === 'function') beat.unref();
    // 心拍(CRASH_HB_MS ごと・前に出ている間だけ書く)。書くのは save の1回だけ(足あとの行は増やさない)
    const hb = setInterval(() => { CRASH_HB.tick(state.open); if (state.open) save(); }, CRASH_HB_MS);
    if (hb && typeof hb.unref === 'function') hb.unref();
    // 前回の Worker の値を読んでから、今回の Worker を立てる。落ちた記録があれば、足あとの最後に wk<固まっていた秒>(Worker が前回のものでなければ wk?)を足す
    CRASH_HB.readWorker().then((w) => {
      try {
        if (crashAt != null) {
          const wv = w && Number(w.w), mv = w && Number(w.m);
          const ok = Number.isFinite(wv) && Number.isFinite(mv) && wv >= crashAt - 10000 && wv - crashAt < CRASH_WATCH_STALE_MS;
          const text = ok ? `wk${Math.max(0, Math.round((wv - mv) / 1000))} wb${Math.round((wv - crashAt) / 1000)}${w.h ? ' bg' : ''}${CRASH_HB.startText(w.s)}` : 'wk?';
          crashWatchWrite(CRASH_LOG_KEY, crashLogNormalize(crashWatchRead(CRASH_LOG_KEY, [])).map((e) => (e.at === crashAt && !e.sent ? { ...e, trail: crashTrailAppend(e.trail, text) } : e)));
        }
      } catch (e) {}
      CRASH_HB.startWorker();
    });
  }
  return {
    // いまの画面を書く(App が画面の変わるたびに呼ぶ)
    note: (screen, mode) => {
      const s = String(screen || ''), m = String(mode || '');
      if (s === state.screen && m === state.mode) return;
      const screenChanged = s !== state.screen;
      const wasPlay = state.screen === 'RHYTHM_PLAY';
      state.screen = s; state.mode = m; state.mem = crashWatchMem();
      if (screenChanged && (s === 'RHYTHM_PLAY' || wasPlay)) CRASH_HB.startMarks(s === 'RHYTHM_PLAY');
      stepNow();
      if (state.open) save();
      // 場面を出たら、登録した持ち物のうち次の場面で使わない物を手放す(10-core.jsx の MEM_HELD.enter)。
      //   新しい画面の部品が並んでから(画面に出ている絵を残すため)少し待って呼ぶ
      if (screenChanged && typeof setTimeout === 'function' && typeof MEM_HELD !== 'undefined') { const t = setTimeout(() => { if (state.screen === s) MEM_HELD.enter(s); }, 1500); if (t && typeof t.unref === 'function') t.unref(); }
    },
    // HOME の上に開く器を開いた・中のタブを替えた・閉じた(name が空で閉じた)。開いた瞬間に足あとを1つ書く(15秒ごとの書き込みを待つと、開いてすぐ落ちたときに残らない)
    over: (name, tab) => {
      const n = String(name || '').slice(0, 20), t = String(tab || '').slice(0, 12);
      if (n === state.over && t === state.overTab) return;
      state.over = n; state.overTab = n ? t : '';
      state.mem = crashWatchMem();
      stepNow();
      if (state.open) save();
    },
    // モンヒロビートの曲を鳴らし始めた(14-audio.jsx の startRhythmTrack が呼ぶ。試聴も含む)
    song: (id) => {
      const s = String(id || '').slice(0, 60);
      if (s === state.song) return;
      state.song = s;
      step(`${sec()} ♪${s.slice(0, 30)}`);
      if (state.open) save();
    },
    // 落ちてはいないが、処理の途中で例外が出た(2026-12-14 ビートダンジョンの保存の順番待ち)。落ちた記録と同じ形で1件足し、crash_reports へ送る。
    //   プレイヤーへ「落ちた」とは知らせない(seen)。足あとの頭に fault の印と場所・例外の名前と文の頭を付ける(ゲームの数字・名前は入れない)。
    //   同じ場所は1回の起動で1件だけ
    fault: (where, err) => {
      try {
        const w = String(where || '').slice(0, 40);
        if (faulted.has(w)) return; faulted.add(w);
        const msg = `${(err && err.name) || 'Error'}: ${String((err && err.message) || err || '').slice(0, 120)}`.replace(/;/g, ',');
        const log = crashLogNormalize(crashWatchRead(CRASH_LOG_KEY, []));
        log.unshift({ at: Date.now(), screen: recScreen(), mode: state.mode, playedSec: sec(), mem: crashWatchMem(), device: crashWatchDevice(), seen: true,
          song: state.song, gb: crashWatchDeviceGb(), heap: crashWatchHeapLimit(), ver: state.ver, sent: false, trail: crashTrailText(`fault;${w};${msg};${trailText()}`) });
        crashWatchWrite(CRASH_LOG_KEY, crashLogNormalize(log));
        if (typeof setTimeout === 'function' && typeof crashReportSend === 'function') { const t = setTimeout(() => { crashReportSend(); }, 3000); if (t && typeof t.unref === 'function') t.unref(); }
      } catch (e) {}
    },
    // いまの画面とゲームの版(持ち物の記録 25-storage.jsx が使う)
    spot: () => ({ screen: String(recScreen() || '').slice(0, 40), ver: String(state.ver || '').slice(0, 20) }),
    // まだ知らせていない記録(新しい順)
    unseen: () => crashLogNormalize(crashWatchRead(CRASH_LOG_KEY, [])).filter((e) => !e.seen),
    // 知らせた印を付ける(記録は残す)
    markSeen: () => crashWatchWrite(CRASH_LOG_KEY, crashLogNormalize(crashWatchRead(CRASH_LOG_KEY, [])).map((e) => ({ ...e, seen: true }))),
  };
})();
// まだ送っていない落ちた記録を crash_reports 表へ送る(起動して少し待ってから1回。表が無い・通信できないときは次の起動で)
const CRASH_REPORT_MAX_AGE_MS = 14 * 86400000;
const crashReportRow = (e) => ({ crashed_at: new Date(e.at).toISOString(), screen: e.screen, mode: e.mode, played_sec: e.playedSec,
  mem_mb: e.mem, device: e.device, device_gb: e.gb, heap_limit_mb: e.heap, song: e.song, build: e.ver, trail: e.trail || null });
const crashReportSend = async () => {
  try {
    if (typeof fetch !== 'function' || typeof SUPABASE_URL !== 'string') return;
    const log = crashLogNormalize(crashWatchRead(CRASH_LOG_KEY, []));
    const todo = log.filter((e) => !e.sent && Date.now() - e.at < CRASH_REPORT_MAX_AGE_MS);
    if (!todo.length) return;
    const post = (rows) => fetch(`${SUPABASE_URL}/rest/v1/crash_reports`, { method: 'POST', headers: { ...SB_HEADERS, Prefer: 'return=minimal' }, body: JSON.stringify(rows) });
    let res = await post(todo.map(crashReportRow));
    // trail の列がまだ表に無い(400)ときは、trail を外して前と同じ形で送る。列は全部の行でそろえる(PostgREST は行ごとに違う列を受けない)
    if (res && res.status === 400) res = await post(todo.map((e) => { const r = crashReportRow(e); delete r.trail; return r; }));
    if (!res || !res.ok) return;
    const sentAt = new Set(todo.map((e) => e.at));
    crashWatchWrite(CRASH_LOG_KEY, crashLogNormalize(crashWatchRead(CRASH_LOG_KEY, [])).map((e) => (sentAt.has(e.at) ? { ...e, sent: true } : e)));
  } catch (e) {}
};
if (typeof window !== 'undefined' && typeof setTimeout === 'function') {
  const t = setTimeout(() => { crashReportSend(); }, 8000);
  if (t && typeof t.unref === 'function') t.unref();
}
// 画面の名前(知らせに出す言葉)
const crashWatchScreenLabel = (screen, mode) => {
  if (screen === 'BATTLE') {
    if (mode === BATTLE_MODE_RAID_JACK_A) return 'レイドバトルの戦い';
    if (mode === BATTLE_MODE_RAID_JACK_B) return 'グランドスラムの戦い';
    return 'モンヒロバトルの戦い';
  }
  if (/^RHYTHM/.test(screen)) return 'モンヒロビート';
  if (/^CARD_/.test(screen)) return 'MFバトルカード';
  if (/^RAID/.test(screen) || /XMAS/.test(screen)) return 'イベントの画面';
  if (/SUCCESS|MONSUC/.test(screen)) return 'モンヒロサクセス';
  if (screen === 'ASSISTANT_LIFE') return '助手ライフ';
  if (screen === 'HOME') return 'HOME';
  return 'ゲームの画面';
};
const crashWatchTimeText = (ms) => {
  try { const d = new Date(ms); const p = (n) => String(n).padStart(2, '0'); return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`; } catch (e) { return ''; }
};
// App の一番上に置く部品。画面が変わるたびに記録へ書き、HOME に来たら前回落ちた記録を一度だけ知らせる
const CrashWatchNotice = ({ screen, mode }) => {
  React.useEffect(() => { CRASH_WATCH.note(screen, mode); }, [screen, mode]);
  const [list, setList] = React.useState(null);
  React.useEffect(() => {
    if (screen !== 'HOME' || list) return;
    const t = setTimeout(() => { const u = CRASH_WATCH.unseen(); if (u.length) setList(u); }, 1200);
    return () => clearTimeout(t);
  }, [screen, list]);
  if (!list || !list.length || screen !== 'HOME') return null;
  const last = list[0];
  const close = () => { CRASH_WATCH.markSeen(); setList([]); };
  return (
    <ModalSheet label="前回のプレイが途中で終わりました" onClose={close} dataProps={{ 'data-crash-notice': '' }}
      title={<span style={JA_WRAP_STYLE}>{jaWrap(`前回、${crashWatchScreenLabel(last.screen, last.mode)}の途中でゲームが終わってしまったようです`)}</span>}
      footer={<ModalSheetButton back data-crash-notice-close onClick={close}>閉じる</ModalSheetButton>}>
      <div className="space-y-3 text-white">
        <p className="text-[13px] leading-relaxed text-slate-300" style={JA_WRAP_STYLE}>{jaWrap('スマホのメモリが足りなくなると、ゲームが閉じられることがあります。ほかのアプリを閉じてから遊ぶと起きにくくなります。')}</p>
        <div className="rounded-2xl bg-slate-900 p-3 text-[12px] leading-relaxed text-slate-200">
          {list.slice(0, 3).map((e, i) => (
            <div key={i} data-crash-entry className={i ? 'mt-2 border-t border-white/10 pt-2' : ''}>
              <div className="font-black">{crashWatchTimeText(e.at)}ごろ・{crashWatchScreenLabel(e.screen, e.mode)}</div>
              <div className="text-slate-400">遊んでいた時間 約{Math.max(1, Math.round(e.playedSec / 60))}分{e.mem != null ? `・メモリ ${e.mem}MB` : ''}・{e.device}</div>
            </div>
          ))}
        </div>
        <p className="text-[12px] leading-relaxed text-slate-400" style={JA_WRAP_STYLE}>{jaWrap('何度も起きるときは、この画面を撮って知らせてもらえると直す手がかりになります。')}</p>
      </div>
    </ModalSheet>
  );
};
