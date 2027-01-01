// 画面の最初に見える絵が、描ける所まで届いたかを見る(2027-01-01 r1226-783 社長「その画面になってなにもうつらないの微妙」)。
// ・firstArtLoad(src) … 絵を1枚、描ける所まで取る(取れなくても終わる)。取った物は手放さないので、次に出す時にすぐ描ける
// ・firstArtMissing(root) … いま画面の中に見えている物のうち、まだ描けない絵(<img> と、背景に敷いた絵)の一覧
// ・firstArtReady(root, maxMs) … 見えている絵がそろうまで待つ。maxMs で必ず終わる。読めない絵があっても止まらない
const FIRST_ART_KEPT = new Map(); // src → { done, job, im }
const firstArtLoad = (src) => {
  if (!src) return Promise.resolve();
  const had = FIRST_ART_KEPT.get(src); if (had) return had.job;
  const row = { done: false, job: null, im: null }; FIRST_ART_KEPT.set(src, row);
  row.job = new Promise((resolve) => {
    const end = () => { row.done = true; if (row.im) row.im.onload = row.im.onerror = null; resolve(); }; // 知らせは外す(持っている絵の数だけ監視が残るため)
    try {
      const im = row.im = new Image();
      im.onload = () => { if (im.decode) im.decode().then(end, end); else end(); };
      im.onerror = () => { FIRST_ART_KEPT.delete(src); end(); }; // 取れなかった物は、次に呼ばれた時にもう一度取りに行く
      im.src = src;
    } catch (_) { end(); }
  });
  return row.job;
};
const firstArtMissing = (root) => {
  const miss = new Set();
  if (!root || typeof window === 'undefined') return [];
  const W = window.innerWidth, H = window.innerHeight;
  const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < H && r.right > 0 && r.left < W; };
  const add = (bg) => { for (const m of String(bg || '').matchAll(/url\("?([^")]+)"?\)/g)) { if (m[1].startsWith('data:') || m[1].startsWith('blob:')) continue; const k = FIRST_ART_KEPT.get(m[1]); if (!k || !k.done) miss.add(m[1]); } };
  for (const e of root.querySelectorAll('*')) {
    if (e.tagName === 'IMG') { const src = e.currentSrc || e.src; if (src && !e.complete && seen(e)) miss.add(src); continue; }
    if (!seen(e)) continue;
    add(getComputedStyle(e).backgroundImage); add(getComputedStyle(e, '::before').backgroundImage);
  }
  return [...miss];
};
const firstArtReady = (root, maxMs = 4000) => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  // 描いた後から現れる絵もあるので、そろったらもう一度だけ見る
  const look = async () => { for (let n = 0; n < 2; n++) { const miss = firstArtMissing(root); if (!miss.length) return; await Promise.all(miss.map(firstArtLoad)); await wait(0); } };
  return Promise.race([look().catch(() => {}), wait(maxMs)]);
};
