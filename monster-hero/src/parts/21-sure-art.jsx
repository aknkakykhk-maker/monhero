// 絵を読む共通の1つ(2027-01-02 社長「画像表示が出ない場面とか」「敵の画像出てこないときもたたある」)。
// 直した事: 1回つながらない・返事が来ないままになる・届いたのに描くと空(iPhone でメモリが足りない時など、onload の後でも drawImage が何も描かない)、
//   のどれでも、前は「出ない」が控えに残り、ゲームを開き直すまで出なかった。
// 決まり: 描ける所まで届いたかを、小さく写して見る。だめなら間をあけて読み直す。だめだった事は控えに残さない。
// ・SURE_ART.load(src)        読んで <img> を返す。だめなら少し間をあけて3回まで。待つのは limit まで(出来上がりを待つ場面が止まらないように)。読めなければ null
//     bare:true … 受け取る所まで(ほどかない)。given … それを渡すと、続きから(大きい絵を並べて受け取り、1枚ずつほどく時)
// ・SURE_ART.until(src, fn)   読めるまで、画面が出ている間ずっと続ける。読めたら fn を1回。戻り値は止める関数
// ・SURE_ART.soon(fn, 回数)    間(1秒・3秒・8秒…)をあけて fn を1回。電波が戻った時・画面に戻った時は、待たずにすぐ。戻り値は止める関数
// ・SURE_ART.inked(絵, 全面)   描いた物が空でないか(全面 … すき間なく塗れているか)
// 画面の <img> は、どの画面の物も下の heal が見ていて、読めなかった物・止まったままの物を読み直す
const SURE_ART = (() => {
  const WAITS = [400, 1500], AGAIN = [1000, 3000, 8000, 15000, 30000], STALL_MS = 15000, LIMIT_MS = 40000, DECODE_MS = 5000;
  const local = (src) => /^(data|blob):/.test(src);
  const pics = () => Array.from(document.images || []); // 画面の無い検査では、絵の一覧も無い
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  // ---- 空でないか。画素を読むのは 16×16 に写した物だけ ----
  let pad = null;
  const inked = (pic, full = false) => {
    try {
      if (!pad) { const c = document.createElement('canvas'); c.width = c.height = 16; pad = c.getContext('2d', { willReadFrequently: true }); pad.imageSmoothingQuality = 'high'; }
      pad.clearRect(0, 0, 16, 16); pad.drawImage(pic, 0, 0, 16, 16);
      const d = pad.getImageData(0, 0, 16, 16).data; let n = 0;
      for (let i = 3; i < 1024; i += 4) if (d[i] > (full ? 250 : 0)) n++;
      return full ? n === 256 : n > 0;
    } catch (_) { return true; } // 確かめられない端末では、今までどおり描けた事にする
  };
  // ---- 大きい絵をほどくのは、同時に2枚まで(メモリの山を下げる) ----
  let open = 0; const line = [];
  const gate = async (job) => { if (open >= 2) await new Promise((ok) => line.push(ok)); else open++; try { return await job(); } finally { if (line.length) line.shift()(); else open--; } };
  // 返事待ちのまま止まった住所 → 受け取り直した物。あとから同じ住所で作られた <img> は、止まっている方に相乗りするので、こちらを入れる
  const got = new Map(), keep = (src, url) => { const old = got.get(src); got.set(src, url); if (old) URL.revokeObjectURL(old); while (got.size > 24) { const [k, v] = got.entries().next().value; got.delete(k); URL.revokeObjectURL(v); } };
  // 1回読む。fresh … 前に読んだ物の控えを使わず、ファイルから受け取り直す。戻り値 { im 描ける絵, spare 届いたが描くと空の絵, gone もう無い }
  //   bare … 受け取るだけ(ほどかない・中身を見ない) / given … もう受け取ってある <img> / stuck … 前の分が返事待ちのまま(ブラウザの控えを通すと、それが終わるのを一緒に待ってしまう)
  const take = async (src, fresh, { bare = false, given = null, stuck = false } = {}) => {
    let url = src, made = '';
    if (fresh && !local(src) && typeof fetch === 'function' && typeof URL !== 'undefined' && URL.createObjectURL) {
      let res = null; try { res = await fetch(src, stuck ? { cache: 'no-store' } : undefined); } catch (_) { return {}; }
      if (!res.ok) return { gone: res.status === 404 };
      try { url = made = URL.createObjectURL(await res.blob()); } catch (_) { return {}; }
    }
    const im = given || await new Promise((ok) => { const i = new window.Image(), end = (v) => { i.onload = i.onerror = null; ok(v); }; i.onload = () => end(i); i.onerror = () => end(null); i.src = url; });
    const out = im && bare ? { im } : im ? await gate(async () => {
      if (im.decode) await Promise.race([im.decode().catch(() => {}), wait(DECODE_MS)]);
      return local(src) || inked(im) ? { im } : { spare: im };
    }) : {};
    if (made) { if (stuck && out.im) keep(src, made); else setTimeout(() => URL.revokeObjectURL(made), 30000); if (out.im) for (const el of pics()) if (!el.complete && el.getAttribute('src') === src) el.src = made; } // 同じ絵を待ったままの <img> にも入れる
    return out;
  };
  const load = (src, { limit = LIMIT_MS, waits = WAITS, bare = false, given = null } = {}) => new Promise((ok) => {
    if (!src || typeof window === 'undefined' || !window.Image) { ok(null); return; }
    let n = 0, live = 0, done = false, spare = null, stall = 0, next = 0;
    const end = (im) => { if (done) return; done = true; clearTimeout(stall); clearTimeout(next); clearTimeout(last); ok(im); };
    const last = setTimeout(() => end(spare), limit);
    const go = (stuck = false) => {
      if (done) return; const at = n++; live++; clearTimeout(stall); clearTimeout(next);
      if (n <= waits.length) stall = setTimeout(go, STALL_MS, true); // 返事が来ないまま: 前の分も待ちながら、もう1本読む
      take(src, at > 0, { bare, given: at ? null : given, stuck }).catch(() => ({})).then((r) => {
        live--; if (done) return; if (r.im) { end(r.im); return; } if (r.spare) spare = r.spare;
        if (r.gone) { end(null); return; } if (live > 0) return;
        if (n > waits.length) end(spare); else { clearTimeout(stall); next = setTimeout(go, waits[n - 1]); }
      });
    };
    go();
  });
  // ---- 間をあけて、もう一度 ----
  const sleepers = new Set();
  const wake = () => { if (document.hidden) return; for (const s of [...sleepers]) s(); };
  const soon = (fn, n = 0) => {
    let timer = 0; const off = () => { clearTimeout(timer); sleepers.delete(run); };
    const run = () => { if (document.hidden) return; off(); fn(); }; // 画面の裏では読まない。戻った時に wake が起こす
    sleepers.add(run); timer = setTimeout(run, AGAIN[Math.min(n, AGAIN.length - 1)]); return off;
  };
  const jobs = new Map(); // src → { subs, off }。同じ絵は1本だけ読む
  const until = (src, fn, { now = false, alive = null } = {}) => {
    let row = jobs.get(src); const sub = { fn, alive };
    if (row) row.subs.add(sub);
    else {
      row = { subs: new Set([sub]), off: null, n: 0 }; jobs.set(src, row);
      const drop = () => { if (jobs.get(src) === row) jobs.delete(src); };
      const go = async () => {
        for (const s of [...row.subs]) if (s.alive && !s.alive()) row.subs.delete(s);
        if (!row.subs.size) { drop(); return; }
        const r = await Promise.race([take(src, true, { stuck: now && !row.n }).catch(() => ({})), wait(STALL_MS * 2).then(() => ({}))]);
        if (r.im || r.gone) { drop(); if (r.im) for (const s of [...row.subs]) { try { s.fn(r.im); } catch (_) { /* 出す側が無くなった */ } } return; }
        row.off = soon(go, ++row.n);
      };
      if (now) void go(); else row.off = soon(go, 0);
    }
    return () => { row.subs.delete(sub); if (!row.subs.size && jobs.get(src) === row) { jobs.delete(src); if (row.off) row.off(); } };
  };
  // ---- 画面の <img> ----
  const shown = (el) => el.complete && el.naturalWidth > 0, healing = new WeakMap(), since = new Map();
  const heal = (el, now) => {
    const src = el.getAttribute('src'); if (!src || local(src) || healing.get(el) === src) return;
    try { if (new URL(src, window.location.href).origin !== window.location.origin) return; } catch (_) { return; }
    const same = () => el.isConnected && el.getAttribute('src') === src; healing.set(el, src);
    until(src, () => { healing.delete(el); if (!same() || shown(el)) return; el.setAttribute('src', src); }, { now, alive: () => { const on = same() && !shown(el); if (!on) healing.delete(el); return on; } });
  };
  // 止まったまま: 出ている所なのに、長く届かない。<img> が作り直されても数え直さないよう、住所ごとに数える
  const look = () => {
    if (document.hidden) return; const t = Date.now(), now = new Set();
    for (const el of pics()) {
      if (el.complete) continue; const src = el.getAttribute('src'); if (!src || local(src)) continue;
      if (got.has(src)) { el.src = got.get(src); continue; }
      if (el.loading === 'lazy') { const r = el.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) continue; } // 画面の外なので、まだ読んでいないだけ
      now.add(src); if (!since.has(src)) since.set(src, t); else if (t - since.get(src) >= STALL_MS) heal(el, true);
    }
    for (const src of [...since.keys()]) if (!now.has(src)) since.delete(src);
  };
  if (typeof window !== 'undefined' && window.addEventListener && typeof document !== 'undefined' && document.addEventListener) {
    // 読めなかった時に自分で別の絵へ替える所・消す所もあるので、それが済んでから見る
    window.addEventListener('error', (e) => { const el = e.target; if (!el || el.tagName !== 'IMG') return; healing.delete(el); setTimeout(() => { if (el.isConnected && !shown(el) && el.style.display !== 'none') heal(el, false); }, 0); }, true);
    window.addEventListener('online', wake); document.addEventListener('visibilitychange', wake); window.addEventListener('pageshow', wake);
    const t = setInterval(look, 3000); if (t && typeof t.unref === 'function') t.unref();
  }
  return { load, until, soon, inked };
})();
// CSS の背景(戦いの場所の絵)。住所をそのまま返し、裏で読めるかを見る。読めなかった時だけ、読めた所で出ている背景を描き直す
const SURE_BG = (() => {
  const row = new Map(); // 住所 → { no 読み直した回数 }
  const url = (src) => {
    if (!src || typeof document === 'undefined' || typeof window === 'undefined' || !window.Image) return src;
    let r = row.get(src);
    if (!r) {
      r = { no: 0 }; row.set(src, r);
      SURE_ART.load(src, { waits: [] }).then((im) => { if (im) return; SURE_ART.until(src, () => { const was = url(src); r.no++; const now = url(src);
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
