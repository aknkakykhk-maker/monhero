// 絵を読む共通の1つ(2027-01-02 社長「画像表示が出ない場面とか」「敵の画像出てこないときもたたある」)。
// 直した事: 1回つながらない・返事が来ないままになる・届いたのに描くと空(iPhone でメモリが足りない時など、onload の後でも drawImage が何も描かない)、
//   のどれでも、前は「出ない」が控えに残り、ゲームを開き直すまで出なかった。
// 決まり: 描ける所まで届いたかを、小さく写して見る。だめなら間をあけて読み直す。だめだった事は控えに残さない。
//   ★遅いだけの回線で、同じ絵を二重に取らない(細い回線を自分でふさぐ)。読んでいる途中の同じ絵は1本にまとめ、待つのをやめた人がいても、読む方は続ける。
//   ★読み直しは、絵ごとに回数を覚えて 1秒・3秒・8秒・15秒・30秒 と間を延ばし、MAX 回で止める(電波が戻った時・画面に戻った時に、また始める)
// ・SURE_ART.load(src)        読んで <img> を返す。だめなら少し間をあけて3回まで。待つのは limit まで(出来上がりを待つ場面が止まらないように)。読めなければ null
//     look:true … ほどける所まで待ち、空でないかも見る。大きい絵を余分に1回ほどくので、ふつうは付けない(技の場面の絵に全部付けたら、遅い端末で1手目が1秒遅れた)。
//       付けない時は、描いた側の出来上がり(焼いた絵・染めた絵)を inked で見て、空なら控えに残さない。given … 受け取ってある物を渡すと、続きから
// ・SURE_ART.until(src, fn)   読めるまで続ける。読めたら fn を1回。戻り値は止める関数
// ・SURE_ART.soon(fn, 回数)    間をあけて fn を1回。電波が戻った時・画面に戻った時は、待たずにすぐ。戻り値は止める関数
// ・SURE_ART.inked(絵, 全面)   描いた物が空でないか(全面 … すき間なく塗れているか)
// 画面の <img> は、どの画面の物も下の mend が見ていて、読めなかった物・止まったままの物を読み直す
const SURE_ART = (() => {
  const WAITS = [400, 1500], AGAIN = [1000, 3000, 8000, 15000, 30000], MAX = 12, FORGET_MS = 300000;
  const QUIET_MS = 25000, LONE_MS = 90000, LIMIT_MS = 120000, DECODE_MS = 5000;
  const local = (src) => /^(data|blob):/.test(src), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const pics = () => Array.from(document.images || []); // 画面の無い検査では、絵の一覧も無い
  const shown = (el) => el.complete && el.naturalWidth > 0;
  // ---- 空でないか。画素を読むのは 16×16 に写した物だけ ----
  let pad = null;
  const inked = (pic, full = false) => {
    try {
      if (!pad) { const c = document.createElement('canvas'); c.width = c.height = 16; pad = c.getContext('2d', { willReadFrequently: true }); pad.imageSmoothingQuality = 'high'; }
      pad.clearRect(0, 0, 16, 16); pad.drawImage(pic, 0, 0, 16, 16);
      const d = pad.getImageData(0, 0, 16, 16).data; let n = 0;
      for (let i = 3; i < 1024; i += 4) if (d[i] > (full ? 250 : 0)) n++;
      if (full ? n === 256 : n > 0) return true;
      pad.fillStyle = '#fff'; pad.fillRect(0, 0, 1, 1); if (!pad.getImageData(0, 0, 1, 1).data[3]) { pad = null; return true; } // 見る側の小さい面がだめになっている。絵のせいにしない
      return false;
    } catch (_) { return true; } // 確かめられない端末では、今までどおり描けた事にする
  };
  // ---- 大きい絵をほどくのは、同時に2枚まで(メモリの山を下げる) ----
  let open = 0; const line = [];
  const gate = async (job) => { if (open >= 2) await new Promise((ok) => line.push(ok)); else open++; try { return await job(); } finally { if (line.length) line.shift()(); else open--; } };
  const ready = (im, src) => gate(async () => { if (im.decode) await Promise.race([im.decode().catch(() => {}), wait(DECODE_MS)]); return local(src) || inked(im); });
  const picOf = (url) => new Promise((ok) => { const i = new window.Image(), end = (v) => { i.onload = i.onerror = null; ok(v); }; i.onload = () => end(i); i.onerror = () => end(null); i.src = url; });

  // ---- 間をあけて、もう一度 ----
  const tries = new Map(); // src → { n 読み直した回数, at }。しばらく読み直していなければ忘れる
  const triesOf = (src) => { const r = tries.get(src); return r && Date.now() - r.at < FORGET_MS ? r.n : 0; };
  const count = (src) => { const n = triesOf(src) + 1; tries.delete(src); tries.set(src, { n, at: Date.now() }); while (tries.size > 400) tries.delete(tries.keys().next().value); return n; };
  const sleepers = new Set();
  const soon = (fn, n = 0) => {
    let timer = 0; const off = () => { clearTimeout(timer); sleepers.delete(run); };
    const run = () => { if (document.hidden) return; off(); fn(); }; // 画面の裏では読まない。戻った時に wake が起こす
    sleepers.add(run); if (n < MAX) timer = setTimeout(run, AGAIN[Math.min(n, AGAIN.length - 1)]); return off;
  };

  // ---- 読んでいる途中の絵。同じ絵は1本だけ ----
  const flights = new Map(); // src → { from, im, job, end, taken }
  const gone = new Set();    // もう配っていない絵(404)
  // 止まっていた絵を受け取り直した物。あとから同じ住所で作られた <img> は、止まっている方に相乗りするので、こちらを入れる
  const got = new Map(), keep = (src, url) => { const old = got.get(src); got.set(src, url); if (old) URL.revokeObjectURL(old); while (got.size > 24) { const [k, v] = got.entries().next().value; got.delete(k); URL.revokeObjectURL(v); } };
  const reach = async (src) => {
    if (gone.has(src)) return null; if (got.has(src)) return picOf(got.get(src));
    let f = flights.get(src);
    if (!f) {
      f = { from: Date.now(), im: new window.Image(), taken: false }; const im = f.im; flights.set(src, f);
      f.job = new Promise((ok) => { f.end = (v) => { im.onload = im.onerror = null; if (flights.get(src) === f) flights.delete(src); ok(v); }; im.onload = () => f.end(im); im.onerror = () => f.end(null); im.src = src; });
    }
    const im = await f.job; if (!im) return null;
    if (!f.taken) { f.taken = true; return im; } return picOf(got.get(src) || src); // 一緒に待っていた人には、別の <img> を渡す(使った後に手放す所があるため)
  };
  // 読み直し。受け取ったファイルから新しく作る(前の <img> の、ほどけなかった覚えを引き継がない)
  const again = async (src) => {
    if (local(src) || typeof fetch !== 'function' || !URL.createObjectURL) return reach(src);
    let url = ''; try { const r = await fetch(src); if (!r.ok) { if (r.status === 404) gone.add(src); return null; } url = URL.createObjectURL(await r.blob()); } catch (_) { return null; }
    const im = await picOf(url); setTimeout(() => URL.revokeObjectURL(url), 30000); return im;
  };
  const load = (src, { limit = LIMIT_MS, look = false, given = null } = {}) => new Promise((ok) => {
    if (!src || typeof window === 'undefined' || !window.Image) { ok(null); return; }
    let done = false, spare = null; const end = (im) => { if (done) return; done = true; clearTimeout(last); ok(im); }, last = setTimeout(() => end(spare), limit); // 待つのはここまで。読む方は続けるので、次に頼んだ時は続きから待てる
    void (async () => {
      for (let n = 0; !done; n++) {
        const im = n ? (spare ? await again(src) : await reach(src)) : given || await reach(src); if (done) return;
        if (im) { if (!look || await ready(im, src)) { end(im); return; } spare = im; if (count(src) > 4) break; /* 何度も空の絵は、ここでは粘らない。間をあけて頼む側に任せる */ }
        if (gone.has(src) || n >= WAITS.length) break; await wait(WAITS[n]);
      }
      end(spare);
    })().catch(() => end(spare));
  });
  const jobs = new Map(); // src → { subs, off }。同じ絵は1本だけ
  const until = (src, fn) => {
    let row = jobs.get(src); const sub = { fn };
    if (row) row.subs.add(sub);
    else {
      row = { subs: new Set([sub]), off: null }; jobs.set(src, row);
      const go = async () => {
        if (!row.subs.size) return; const n = count(src), im = await again(src).catch(() => null), ok = im && await ready(im, src);
        if (!ok && !gone.has(src)) { if (row.subs.size) row.off = soon(go, n); return; }
        if (jobs.get(src) === row) jobs.delete(src); if (ok) for (const s of [...row.subs]) { try { s.fn(im); } catch (_) { /* 出す側が無くなった */ } }
      };
      row.off = soon(go, triesOf(src));
    }
    return () => { row.subs.delete(sub); if (!row.subs.size && jobs.get(src) === row) { jobs.delete(src); if (row.off) row.off(); } };
  };

  // ---- 画面の <img> ----
  const same = (src) => pics().filter((el) => el.getAttribute('src') === src);
  // 読めなかった物: 間をあけて、同じ住所を入れ直す。1回目だけ、配っている絵かを確かめる
  const mending = new Set(), mend = (src) => {
    if (!src || local(src) || mending.has(src) || gone.has(src)) return;
    try { if (new URL(src, window.location.href).origin !== window.location.origin) return; } catch (_) { return; }
    const n = triesOf(src), broken = () => same(src).filter((el) => el.complete && !shown(el) && el.style.display !== 'none'); mending.add(src);
    soon(async () => {
      if (broken().length) { count(src); if (!n) { try { const r = await fetch(src); if (r.status === 404) gone.add(src); else await r.blob(); } catch (_) { /* まだつながらない。下で入れ直すと、失敗して次の番になる */ } } }
      mending.delete(src); if (!gone.has(src)) for (const el of broken()) el.setAttribute('src', src);
    }, n);
  };
  // 返事が来ないままの物: 遅いだけの回線と見分けるため、ほかの物も何も届かないまま QUIET_MS たった時だけ取り直す(ほかが届いている間は、残りが3枚までで LONE_MS たった時)。
  //   1本取り直して届いたら、回線は生きているので、同じだけ待っている物も続けて取り直す。取り直しは全体で同時に1本・1枚につき3回まで
  //   取り直しの流れも細いなら、止まっているのではなく、みんなで細い回線を分け合っている。すぐやめて、次に疑うまでを倍に延ばす
  const since = new Map(), redone = new Map(); let came = Date.now(), redo = null, restTo = 0, fails = 0, quickAt = 0, patience = QUIET_MS;
  const HEAD_MS = 10000; // 取り直しの返事を待つ長さ・途中で何も届かなくなってから待つ長さ。電波が止まっている間に頼んだ1本で、長く待たない
  const HEAD_MAX = 40000; let head = HEAD_MS; // 返事の頭が来ないたびに 10→20→40秒と延ばす(返事に10秒より長くかかる回線では、10秒のままだと、いつまでも届かない)。延ばした長さは、画面に戻る・電波が戻るまで覚えておく
  const fill = async (r, slow, beat) => { if (!r.body || !r.body.getReader) return r.blob(); const reader = r.body.getReader(), parts = []; let n = 0; const late = setTimeout(() => { if (n < 200000) slow(); }, 5000); try { for (;;) { const { done, value } = await reader.read(); if (done) return new Blob(parts, { type: r.headers.get('content-type') || '' }); beat(); parts.push(value); n += value.length; } } finally { clearTimeout(late); } };
  try { if (typeof PerformanceObserver === 'function') new PerformanceObserver((l) => { if (l.getEntries().some((e) => e.decodedBodySize > 10000)) came = Date.now(); /* 新しい版があるかなどの、小さい問い合わせは数えない */ }).observe({ type: 'resource' }); } catch (_) { /* 分からない端末では、絵が届いた時だけを見る */ }
  const arrived = () => Math.max(came, typeof MH_LOAD_PROGRESS !== 'undefined' && MH_LOAD_PROGRESS.at ? MH_LOAD_PROGRESS.at() : 0);
  const look = async () => {
    if (document.hidden || redo || Date.now() < restTo) return; const t = Date.now(), now = new Map([...flights].map(([src, f]) => [src, f.from]));
    for (const el of pics()) {
      if (el.complete) continue; const src = el.getAttribute('src'); if (!src || local(src) || now.has(src)) continue;
      if (got.has(src)) { el.src = got.get(src); continue; }
      if (el.loading === 'lazy') { const r = el.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) continue; } // 画面の外なので、まだ読んでいないだけ
      now.set(src, since.get(src) || t);
    }
    since.clear(); for (const [src, from] of now) since.set(src, from);
    const quiet = t - arrived() >= patience, old = [...now].filter(([src, from]) => t - from >= QUIET_MS && !local(src) && (redone.get(src) || 0) < 3 && (quiet || from + QUIET_MS <= quickAt || (now.size <= 3 && t - from >= LONE_MS))).sort((x, y) => x[1] - y[1])[0];
    if (!old || typeof fetch !== 'function' || !URL.createObjectURL || (typeof navigator !== 'undefined' && navigator.onLine === false)) return;
    const src = old[0], stop = typeof AbortController === 'function' ? new AbortController() : null, mine = { stop: () => { if (stop) stop.abort(); } }; redo = mine; let timer = 0, answered = false; const asked = Date.now(), beat = (ms) => { clearTimeout(timer); timer = setTimeout(mine.stop, ms || HEAD_MS); }; beat(head);
    try {
      const r = await fetch(src, { cache: 'no-store', ...(stop ? { signal: stop.signal } : null) }); answered = true; beat(); if (!r.ok) throw new Error(String(r.status)); // ブラウザの控えを通すと、止まっている前の分が終わるのを一緒に待ってしまう
      const url = URL.createObjectURL(await fill(r, () => { patience = Math.min(patience * 2, 400000); mine.stop(); }, beat)); fails = 0; quickAt = Date.now(); /* 細い流れなら途中でやめているので、届いた=回線は生きている */ keep(src, url);
      for (const el of same(src)) if (!el.complete) el.src = url; // 入れ替えると、止まっていた方は取り消される
      const f = flights.get(src); if (f) { const im = await picOf(url); f.im.removeAttribute('src'); f.end(im); }
    } catch (_) {
      if (redo === mine) { if (!answered && Date.now() - asked >= head - 200) head = Math.min(head * 2, HEAD_MAX); restTo = Date.now() + Math.min(20000, 3000 * ++fails); if (answered) redone.set(src, (redone.get(src) || 0) + 1); } // 返事も無いのは、絵でなく電波のせい。少しだけ休んで頼み直し、回数には入れない
    } finally { clearTimeout(timer); if (redo === mine) redo = null; }
    if (quickAt > t) void look(); // 続けて、同じだけ待っている次の1枚へ
  };
  // 画面に戻った・電波が戻った: 待たずに読み直す。取り直している途中の1本は、止まっている間に頼んだ物かもしれないので、やめて頼み直す。裏にいた間は、待った長さに数えない
  let hidAt = 0; const hide = () => { if (document.hidden) hidAt = Date.now(); };
  const wake = (e) => { if (document.hidden) return; const t = Date.now(), away = hidAt ? t - hidAt : 0; hidAt = 0;
    for (const [src, from] of since) since.set(src, from + away); for (const f of flights.values()) f.from += away;
    if (redo || (e && e.type === 'online')) quickAt = t; if (redo) { redo.stop(); redo = null; } restTo = fails = 0; head = HEAD_MS; came = t; patience = QUIET_MS; tries.clear(); redone.clear(); for (const s of [...sleepers]) s(); };
  if (typeof window !== 'undefined' && window.addEventListener && typeof document !== 'undefined' && document.addEventListener) {
    // 読めなかった時に自分で別の絵へ替える所・消す所もあるので、それが済んでから見る
    window.addEventListener('error', (e) => { const el = e.target; if (!el || el.tagName !== 'IMG') return; const src = el.getAttribute('src'); setTimeout(() => { if (el.isConnected && el.getAttribute('src') === src && el.complete && !shown(el) && el.style.display !== 'none') mend(src); }, 0); }, true);
    window.addEventListener('online', wake); document.addEventListener('visibilitychange', hide); document.addEventListener('visibilitychange', wake); window.addEventListener('pageshow', wake);
    const t = setInterval(look, 2000); if (t && typeof t.unref === 'function') t.unref();
  }
  return { load, until, soon, inked, count, triesOf };
})();
// CSS の背景(戦いの場所の絵)。住所をそのまま返し、裏で読めるかを見る。読めなかった時だけ、読めた所で出ている背景を描き直す
const SURE_BG = (() => {
  const row = new Map(); // 住所 → { no 読み直した回数 }
  const url = (src) => {
    if (!src || typeof document === 'undefined' || typeof window === 'undefined' || !window.Image) return src;
    let r = row.get(src);
    if (!r) {
      r = { no: 0 }; row.set(src, r);
      SURE_ART.load(src).then((im) => { if (im) return; SURE_ART.until(src, () => { const was = url(src); r.no++; const now = url(src);
        for (const el of document.querySelectorAll('[style*="--bq-ch2-battle-bg"]')) { const v = el.style.getPropertyValue('--bq-ch2-battle-bg'); if (v.includes(`"${was}"`)) el.style.setProperty('--bq-ch2-battle-bg', v.replace(`"${was}"`, `"${now}"`)); } }); });
    }
    return r.no ? `${src}#${r.no}` : src; // 同じ住所のままだと、読めなかった覚えが残って読み直さない端末がある
  };
  return { url };
})();
// 読めない間だけ別の絵に替える所。[いま読めないか, 読めなかった時に呼ぶ]。裏で読み直し、読めたら本物へ戻す
const useSureArtBad = (src) => {
  const [lost, setLost] = React.useState(''), bad = !!src && lost === src;
  React.useEffect(() => (bad ? SURE_ART.until(src, () => setLost('')) : undefined), [bad, src]);
  return [bad, () => setLost(src)];
};
// ビートクエストを出た時に、技のために焼いた絵をまとめて手放す(2027-01-03)。持ったままだと、HOME やほかの遊びの間も、装備を着けた3体で約60MB(画素3倍)が残っていた。
//   焼く側が「自分の手放し方」を足しておく。呼ぶのは 60-app.jsx(ビートクエストの画面から出た時だけ。戦いと演奏の行き来では呼ばない)。次に入った時は、はじめて入った時と同じ道で焼き直す
const BEAT_QUEST_BAKED = new Set(), beatQuestBakedFree = () => { for (const free of BEAT_QUEST_BAKED) { try { free(); } catch (_) { /* 1つが失敗しても、残りは手放す */ } } };
