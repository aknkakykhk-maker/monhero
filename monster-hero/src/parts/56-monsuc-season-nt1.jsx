// ==================== モンサク: 作り込んだ季節の行事 その10「金魚すくい」(8月・1年目の夏祭り) ====================
// 流れ: 夜の屋台の道 → 題字 → ポイが3つ落ちてくる → 選ぶ(どの能力を伸ばすか)→ 水そうの中でポイをそっと動かし、金魚の下で指をはなすとすくえる(ポイは3枚。速く動かすと紙がやぶれ、金魚も逃げる)
//       → おわんがゆれて、大きな金の金魚がはねる → 大成功と成功では、お祭りの夜が水の中になり、大きな金魚が屋台の空を泳ぐ → 能力が伸びる → 記念の品。共通の台は 56-monsuc-season-kit.jsx
// 絵: images/success/season/natsu(背景・金魚・ポイは番号13の絵から tools/success/season-props/nt_make.py。水そう・おわん・水しぶき・題字は自作の立体 nt1_props.py)/ 音: 自作の合成(sound_nt.py)
const MSX_NT_ART = Object.freeze({
  'nt1-tate-0': 'images/success/season/natsu/nt1-tate-0.webp',
  'nt1-tate-1': 'images/success/season/natsu/nt1-tate-1.webp',
  'nt1-yoko-0': 'images/success/season/natsu/nt1-yoko-0.webp',
  'nt1-yoko-1': 'images/success/season/natsu/nt1-yoko-1.webp',
  'title': 'images/success/season/natsu/title-nt1.webp',
  'pool-tate': 'images/success/season/natsu/pool-tate.webp',
  'pool-yoko': 'images/success/season/natsu/pool-yoko.webp',
  'owan': 'images/success/season/natsu/owan.webp',
  'crown': 'images/success/season/natsu/crown.webp',
  'yura': 'images/success/season/natsu/yura.webp',
  'hold-a': 'images/success/season/natsu/hold-a.webp',
  'hold-b': 'images/success/season/natsu/hold-b.webp',
  'hold-c': 'images/success/season/natsu/hold-c.webp',
  'poi-a': 'images/success/season/natsu/poi-a.webp',
  'poi-b': 'images/success/season/natsu/poi-b.webp',
  'poi-c': 'images/success/season/natsu/poi-c.webp',
  'kami-0': 'images/success/season/natsu/kami-0.webp',
  'kami-1': 'images/success/season/natsu/kami-1.webp',
  'kami-2': 'images/success/season/natsu/kami-2.webp',
  'kami-3': 'images/success/season/natsu/kami-3.webp',
  'kin-r': 'images/success/season/natsu/kin-red.webp',
  'kin-s': 'images/success/season/natsu/kin-cal.webp',
  'kin-k': 'images/success/season/natsu/kin-blk.webp',
  'kin-g': 'images/success/season/natsu/kin-gold.webp',
  'kin-big': 'images/success/season/natsu/kin-big.webp',
});
const msxNtSrc = (n) => MSX_NT_ART[n] || msxXmSrc(n);
const MSX_NT_SE = Object.freeze(['in', 'drop', 'pick', 'dip', 'lift', 'catch1', 'catch2', 'catch3', 'catch4', 'gold', 'tear', 'off', 'shake', 'open', 'open-s', 'stat1', 'stat2', 'keep']);
const msxNtPicBox = {}; const msxNtPic = (n) => { if (!msxNtPicBox[n]) { const i = new Image(); i.src = msxNtSrc(n); msxNtPicBox[n] = i; } return msxNtPicBox[n]; };
// 泳ぐ金魚のコマ(尾へ行くほど大きくゆれる)。1本ずつの縦の列をずらして先に描いておくので、継ぎ目が出ない。絵がまだ開いていない時は null
const MSX_NT_FR = 12; const msxNtFrBox = {}; const msxNtW = (n) => (n === 'kin-big' ? 320 : 200);
const msxNtFrames = (n, only = 0) => { // only … 今回描くコマの数(0 = 残りを全部)。先に少しずつ描いておくと(msxNtWarm)、見せ場で止まらない
  let o = msxNtFrBox[n]; if (o && o.f >= MSX_NT_FR) return o; const im = msxNtPic(n); if (!im.naturalWidth) return null; const w = msxNtW(n); const h = Math.round(w * im.naturalHeight / im.naturalWidth);
  if (!o) { const H = Math.round(h * 1.24); const cv = document.createElement('canvas'); cv.width = w * MSX_NT_FR; cv.height = H; const one = document.createElement('canvas'); one.width = w; one.height = h; one.getContext('2d').drawImage(im, 0, 0, w, h); o = msxNtFrBox[n] = { cv, one, cx: cv.getContext('2d'), w, H, k: H / w, f: 0 }; }
  for (let c = 0; o.f < MSX_NT_FR && (!only || c < only); c++, o.f++) for (let x = 0; x < w; x++) { const u = Math.max(0, (x / w - 0.30) / 0.70); const p = (o.f / MSX_NT_FR) * 6.2832; const d = Math.pow(u, 1.5) * h * 0.115 * Math.sin(p - u * 2.4) - (1 - u) * h * 0.010 * Math.sin(p); o.cx.drawImage(o.one, x, 0, 1, h, o.f * w + x, (o.H - h) / 2 + d, 1, h); }
  return o;
};
const msxNtWarm = () => { const L = ['kin-r', 'kin-s', 'kin-k', 'kin-g', 'kin-big']; L.forEach(msxNtPic); let n = 0; const f = () => { const k = L.find((x) => !msxNtFrBox[x] || msxNtFrBox[x].f < MSX_NT_FR); n += 1; if (!k || n > 900) return; msxNtFrames(k, 1); requestAnimationFrame(f); }; requestAnimationFrame(f); }; // 題字の間に、1コマずつ描いておく
// 金魚1匹。s … 体の長さ / face … 1 左向き・-1 右向き(向きを変える間は細くなる)/ a … かたむき / ph … 尾のゆれの進み(0〜1でひとゆれ)
const msxNtFish = (cx, F, x, y, s, face, a, ph) => { if (!F) return; const f = ((Math.floor(ph * MSX_NT_FR) % MSX_NT_FR) + MSX_NT_FR) % MSX_NT_FR; cx.save(); cx.translate(x, y); cx.scale(Math.abs(face) < 0.5 ? (face < 0 ? -0.5 : 0.5) : face, 1); cx.rotate(a); cx.drawImage(F.cv, f * F.w, 0, F.w, F.H, -s / 2, -s * F.k / 2, s, s * F.k); cx.restore(); };
// 夜の道に漂うホタル
const msxNtAmb = (cx, W, H, t, dt, lite) => { void dt; for (let i = 0; i < (lite ? 5 : 11); i++) { const x = ((i * 0.271 + 0.05 * Math.sin(t * 0.35 + i * 2.1)) % 1) * W; const y = (0.30 + 0.52 * ((i * 0.417) % 1) + 0.03 * Math.sin(t * 0.6 + i)) * H; cx.globalAlpha = 0.55 * Math.max(0, Math.sin(t * 1.1 + i * 1.7)); const s = 14 + (i % 3) * 5; cx.drawImage(msxXmGlow('#d8ff7a'), x - s / 2, y - s / 2, s, s); } cx.globalAlpha = 1; };
// すくう遊びの決まり。kin … 種類ごとの [点, 泳ぐ速さ, 紙のいたみ](赤・さらさ・黒・金)/ bag … 出る順のもと / fish … 水そうにいる数 / wear … 水の中にいるだけで減る紙(1秒)・速く動かした時に増える分・速いと見なす境(輪の半径の何倍/秒)/ dip … 入れた時・空ぶりの紙のいたみ / great・good … 点
const MSX_NT1_PLAY = Object.freeze({ poi: 3, kin: Object.freeze({ r: [1, 0.55, 14], s: [1, 0.62, 15], k: [2, 0.95, 21], g: [3, 1.20, 27] }), bag: 'rrrsskrsrksg', fish: 8, wear: Object.freeze([6, 18, 1.9]), dip: Object.freeze([3, 6]), great: 15, good: 7 });
const msxNt1Pt = (g) => [...g].reduce((n, k) => n + MSX_NT1_PLAY.kin[k][0], 0); const msxNt1Grade = (n) => (n >= MSX_NT1_PLAY.great ? 'great' : n >= MSX_NT1_PLAY.good ? 'good' : 'miss');
// 開き直した時の控え(壊れていれば、はじめから)。{ p:使い終わったポイの数, h:今のポイの紙の残り, g:すくった金魚の並び }
const msxNt1Saved = (q) => (q && Number.isInteger(q.p) && q.p >= 0 && q.p <= MSX_NT1_PLAY.poi && Number.isFinite(q.h) && typeof q.g === 'string' && /^[rskg]{0,80}$/.test(q.g) ? { p: q.p, h: Math.max(1, Math.min(100, q.h)), g: q.g } : null);
const MSX_NT1_IN = Object.freeze({ 'pool-tate': [0.0628, 0.0836], 'pool-yoko': [0.0545, 0.0861] }); // 水そうの絵の、ふちの幅(絵の幅・高さに対して)
const msxNt1Layout = (W, H) => {
  const ratio = 0.62; const L = msxSeaLayout(W, H, ratio); const land = L.land; const tw = land ? L.title.w : Math.min(W * 0.80, H * 0.385); const title = land ? L.title : { ...L.title, w: tw, y: (tw * ratio) / 2 + 12 };
  const pool = land ? { x: W * 0.445, y: 44, w: W * 0.555 - 6, h: H - 44 - 58 } : { x: 6, y: H * 0.533, w: W - 12, h: Math.min(H * 0.352, (W - 12) * 0.82) }; const art = pool.w / pool.h > 1.47 ? 'pool-yoko' : 'pool-tate'; const [ix, iy] = MSX_NT1_IN[art];
  const wt = { x: pool.x + pool.w * ix, y: pool.y + pool.h * iy, w: pool.w * (1 - 2 * ix), h: pool.h * (1 - 2 * iy) }; const R = Math.min(wt.h * 0.165, wt.w * 0.125); const bw = land ? 96 : Math.min(W * 0.33, (H - pool.y - pool.h + 14) * 1.12);
  const big = land ? { x: L.big.x + W * 0.02, y: H * 0.985, s: Math.min(W * 0.31, H * 0.54) } : { x: W * 0.5, y: H - 8, s: Math.min(W * 0.64, H * 0.31) };
  const bk = L.low ? 0.70 : 0.77; const dy = H * 0.02; const box = land ? L.box : L.box.map((b) => ({ ...b, y: b.y + dy, s: b.s * bk })); // 選ぶポイは小さめにして、足に重ねない
  return { ...L, title, box, tag: land ? L.tag : { ...L.tag, y: L.tag.y + dy }, ...(land ? {} : { dn: Math.max(0, Math.round(title.y + (tw * ratio) / 2 + 10 - H * 0.18)) }), big, pool: { ...pool, art }, wt, R, bowl: { x: land ? W - bw * 0.62 : W * 0.735, y: H - 3, w: bw, h: bw * 0.896 }, left: { x: land ? pool.x + 6 : W * 0.05, y: H - (land ? 52 : (H - pool.y - pool.h) * 0.5 + 24), s: land ? 44 : Math.min(48, (H - pool.y - pool.h) * 0.62) },
    toy: land ? [{ x: W * 0.52, y: H * 0.30 }, { x: W * 0.935, y: H * 0.30 }] : [{ x: L.toyS * 0.54 + 4, y: H - L.toyS * 0.62 }, { x: W - L.toyS * 0.54 - 4, y: H - L.toyS * 0.62 }], toyS: land ? L.toyS * 0.9 : Math.min(W * 0.23, H * 0.11) };
};
// 見せ場: 水の中になったお祭りの空を泳ぐ、大きな金魚とあわ(助手とモンスターのうしろ)
function MsxNtSea({ L, big, lite, calm }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; const cx = cv.getContext('2d'); const dpr = Math.min(lite ? 1 : 1.5, window.devicePixelRatio || 1); cv.width = Math.round(L.W * dpr); cv.height = Math.round(L.H * dpr); const U = L.land ? L.H * 0.9 : L.W; let raf = 0; const t0 = performance.now(); const bg = msxXmGlow('#bff0ff');
    const FISH = [['g', 0.52, 0.17, 0.085, 1, 0.10], ['r', 0.36, 0.33, 0.12, -1, 0.42], ['s', 0.40, 0.08, 0.10, -1, 0.80], ['k', 0.30, 0.42, 0.13, 1, 0.62], ['r', 0.24, 0.24, 0.15, 1, 0.92], ['s', 0.28, 0.50, 0.11, 1, 0.30]].slice(0, lite ? 3 : big ? 6 : 4); // 種類・長さ・高さ・速さ・向き・始まり
    const f = (now) => {
      raf = requestAnimationFrame(f); const t = (now - t0) / 1000; const go = calm ? 1 : Math.min(1, t / 0.7); cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, L.W, L.H);
      for (let i = 0; i < (lite ? 6 : 16); i++) { const k = (t * (0.07 + (i % 5) * 0.018) + i * 0.377) % 1; const s = 7 + (i % 4) * 6; const x = ((i * 0.271 + 0.02 * Math.sin(t * 2 + i)) % 1) * L.W; const y = (1.02 - k * 1.1) * L.H; cx.globalAlpha = 0.75 * go; cx.lineWidth = 1.4; cx.strokeStyle = '#e4fbff'; cx.beginPath(); cx.arc(x, y, s / 2, 0, 6.3); cx.stroke(); cx.globalAlpha = 0.4 * go; cx.drawImage(bg, x - s * 0.42, y - s * 0.42, s * 0.5, s * 0.5); }
      FISH.forEach(([k, z, y, v, d, st], i) => { const s = U * z * (big ? 1 : 0.88); const sp = L.W + s * 1.5; const u = (st + (calm ? 0 : t * v)) % 1; const x = d > 0 ? L.W + s * 0.7 - u * sp : -s * 0.7 + u * sp; const w = Math.sin(t * 0.9 + i * 2); cx.globalAlpha = go * (y > 0.2 ? 0.72 : 1); /* 低い所の金魚は、遠くに見えるようにうすくする */ msxNtFish(cx, msxNtFrames(k === 'g' ? 'kin-big' : `kin-${k}`), x, (y + 0.018 * w) * L.H + (1 - go) * 40, s, d, 0.06 * Math.cos(t * 0.9 + i * 2), t * (0.9 + 0.14 * i)); }); cx.globalAlpha = 1;
    };
    raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
  }, [L.W, L.H, big]);
  return <canvas ref={ref} className="nt-sea" aria-hidden="true"/>;
}
// 見せ場のはねる金魚(尾をふる)
function MsxNtJump({ size, calm }) {
  const ref = useRef(null); const S = Math.round(size);
  useEffect(() => { const cv = ref.current; const dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = S * dpr; cv.height = S * dpr; const cx = cv.getContext('2d'); let raf = 0; const t0 = performance.now(); const f = (now) => { raf = requestAnimationFrame(f); cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, S, S); msxNtFish(cx, msxNtFrames('kin-big'), S / 2, S / 2, S * 0.96, 1, 0, calm ? 0 : (now - t0) / 460); }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf); }, [S]);
  return <canvas ref={ref} className="fi" style={{ width: `${S}px`, height: `${S}px` }}/>;
}
function MsxNt1Stage({ P }) {
  const { L, phase, opened, grade } = P; const lit = opened && grade !== 'miss'; const play = phase === 'zoom' || phase === 'play'; const px = (v) => `${Math.round(v)}px`; const B = L.pool;
  return <><MsxHnBack P={P} on={play} foot={0.527} a={0.67} m={0.82} x={0.01}/><MsxHnBack P={P} on={phase === 'shake' || phase === 'open'} foot={0.628} a={0.78} m={0.86}/>
    <img className="sea-bg" src={msxNtSrc(`nt1-${L.land ? 'yoko' : 'tate'}-${lit ? 1 : 0}`)} alt="" draggable={false} data-msx-nt-lit={lit ? 1 : 0}/>
    {lit ? <MsxNtSea L={L} big={P.big} lite={P.lite} calm={P.calm}/> : null}
    {play ? <img className="nt-pool" src={msxNtSrc(B.art)} alt="" draggable={false} style={{ left: px(B.x), top: px(B.y), width: px(B.w), height: px(B.h) }}/> : null}</>;
}
// 水そうの中(金魚・ポイ・水のゆらぎ)と、おわんへ飛ぶ金魚は、1枚の canvas に描く
function MsxNt1Play({ P }) {
  const { L, calm, lite, fx } = P; const A = MSX_NT1_PLAY; const { wt: w, R, bowl: B } = L; const S = R * 1.62; const cv = useRef(null); const num = useRef(null); const bar = useRef(null); const st = useRef(null);
  if (!st.current) { const was = msxNt1Saved(P.saved); st.current = { p: was ? was.p : 0, h: was ? was.h : 100, g: was ? was.g : '', items: null, bag: [], mode: 'air', x: w.x + w.w * 0.5, y: w.y + w.h * 0.55, to: null, down: false, v: 0, z: 1, up: null, fly: [], rip: [], pop: [], done: false, seen: was ? was.g.length : 0, shook: 0, born: 0 }; }
  const [left, setLeft] = useState(A.poi - st.current.p); const n0 = msxNt1Pt(st.current.g);
  const keep = () => { const q = st.current; P.keep({ p: q.p, h: Math.round(q.h), g: q.g }); };
  useEffect(() => {
    const q = st.current; const el = cv.current; const cx = el.getContext('2d'); const dpr = Math.min(lite ? 1 : 2, window.devicePixelRatio || 1); el.width = Math.round(L.W * dpr); el.height = Math.round(L.H * dpr); ['yura', `poi-${P.c}`, 'kami-0', 'kami-1', 'kami-2', 'kami-3'].forEach(msxNtPic); let raf = 0; let last = performance.now(); let t = 0; let sec = 0; const R2 = (a, b) => a + Math.random() * (b - a);
    const kind = () => { if (!q.bag.length) q.bag = [...A.bag].sort(() => Math.random() - 0.5); const k = q.bag.pop(); return (k === 'g' && q.items.some((o) => o.k === 'g')) || (k === 'k' && q.items.filter((o) => o.k === 'k').length > 1) ? 'r' : k; };
    const add = (first) => { const k = kind(); const a = R2(0, 6.28); q.items.push({ k, x: w.x + w.w * R2(0.12, 0.88), y: w.y + w.h * R2(0.14, 0.86), a, to: a, f: Math.cos(a) < 0 ? 1 : -1, v: 0, ph: R2(0, 1), al: first ? 0.6 : 0, flee: 0, turn: R2(0.4, 1.6), id: q.born }); q.born += 1; };
    if (!q.items) { q.items = []; for (let i = 0; i < A.fish; i++) add(true); }
    const show = () => { const n = msxNt1Pt(q.g.slice(0, q.seen)); if (num.current) num.current.textContent = String(n); if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, n / A.great)})`; };
    const scare = (x, y, r, k) => q.items.forEach((o) => { const d = Math.hypot(o.x - x, o.y - y); if (d < r) { o.flee = k; o.to = Math.atan2(o.y - y, o.x - x); } });
    const tear = () => { q.mode = 'tear'; q.up = { t: 0, x: q.x, y: q.y, got: [] }; q.h = 0; q.p += 1; q.down = false; P.se('tear'); scare(q.x, q.y, R * 3, 0.7); if (fx.current) fx.current.spark(q.x, q.y, 12, '#dff6ff', 230); if (navigator.vibrate && !calm) try { navigator.vibrate(24); } catch (_) { /* ふるえない端末 */ } if (q.p < A.poi) q.h = 100; keep(); setLeft(A.poi - q.p); P.nod(0, 460); };
    q.lift = () => { // 指をはなした: 輪の中の金魚をすくい上げる
      if (q.mode !== 'in') { q.down = false; return; } q.down = false; const got = q.items.filter((o) => o.al > 0.5 && Math.hypot(o.x - q.x, (o.y - q.y) * 1.1) < R * 0.78); q.items = q.items.filter((o) => !got.includes(o)); q.mode = 'up'; q.up = { t: 0, got: got.map((o) => ({ ...o, dx: (o.x - q.x) * 0.55, dy: (o.y - q.y) * 0.55 })) }; q.rip.push({ x: q.x, y: q.y, t: 0, r: R }); P.se('lift'); scare(q.x, q.y, R * 2.1, 0.5);
      if (got.length) { q.g += got.map((o) => o.k).join(''); q.h -= got.reduce((x, o) => x + A.kin[o.k][2], 0); if (fx.current) fx.current.spark(q.x, q.y, 10, '#c8f2ff', 220); } else q.h -= A.dip[1]; q.up.end = q.h <= 0; if (q.up.end) { q.p += 1; q.h = q.p < A.poi ? 100 : 0; } keep();
    };
    const near = (o, dt) => { // 1匹の泳ぎ
      o.al = Math.min(1, o.al + dt * 1.6); o.turn -= dt; const spd = A.kin[o.k][1] * R; const mx = S * 0.52; const my = S * 0.44; const wet = q.mode === 'in'; const d = Math.hypot(o.x - q.x, o.y - q.y);
      if (wet && d < R * 1.9 && q.v > R * A.wear[2] * 1.15 && o.flee <= 0) { o.flee = 0.6; o.to = Math.atan2(o.y - q.y, o.x - q.x) + R2(-0.4, 0.4); }
      if (o.flee > 0) o.flee -= dt; else if (o.turn <= 0) { o.to = o.a + R2(-1.3, 1.3); o.turn = R2(0.8, 2.4); }
      if (o.x < w.x + mx || o.x > w.x + w.w - mx || o.y < w.y + my || o.y > w.y + w.h - my) { o.to = Math.atan2(w.y + w.h * 0.5 - o.y, (w.x + w.w * 0.5 - o.x) * 1.0) + 0.3 * Math.sin(o.id); }
      let da = ((o.to - o.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; if (da < -Math.PI) da += Math.PI * 2; o.a += da * Math.min(1, dt * (o.flee > 0 ? 9 : 2.2)); const want = spd * (o.flee > 0 ? 3.4 : 0.75 + 0.35 * Math.sin(t * 1.3 + o.id)); o.v += (want - o.v) * Math.min(1, dt * 4); o.x += Math.cos(o.a) * o.v * dt; o.y += Math.sin(o.a) * o.v * dt * 0.8;
      q.items.forEach((u) => { if (u === o) return; const ex = o.x - u.x; const ey = (o.y - u.y) * 1.35; const e = Math.hypot(ex, ey) || 1; if (e < S * 0.85) { const f = (S * 0.85 - e) * dt * 1.6; o.x += (ex / e) * f; o.y += (ey / e) * f; } }); // 重なりすぎない
      o.x = Math.max(w.x + mx * 0.8, Math.min(w.x + w.w - mx * 0.8, o.x)); o.y = Math.max(w.y + my * 0.8, Math.min(w.y + w.h - my * 0.8, o.y)); const c = Math.cos(o.a); const fc = c < -0.12 ? 1 : c > 0.12 ? -1 : Math.sign(o.f) || 1; o.f += (fc - o.f) * Math.min(1, dt * 13); o.ph += dt * (0.7 + (o.v / R) * 0.75);
    };
    const tilt = (o) => Math.max(-0.5, Math.min(0.5, Math.sin(o.a) * 0.55)) * -1; const size = (k) => S * (k === 'g' ? 1.12 : k === 'k' ? 1.04 : 1); const F = (k) => msxNtFrames(`kin-${k}`);
    let pat = null; const yura = (a, sc, vx, vy) => { const im = msxNtPic('yura'); if (!im.naturalWidth) return; if (!pat) pat = cx.createPattern(im, 'repeat'); const z = (R * sc) / im.naturalWidth; cx.save(); cx.globalAlpha = a; cx.translate(w.x + (((t * vx) % 1) + 1) * R * sc, w.y + (((t * vy) % 1) + 1) * R * sc); cx.scale(z, z); cx.fillStyle = pat; cx.fillRect(-2 * im.naturalWidth, -2 * im.naturalHeight, w.w / z + 3 * im.naturalWidth, w.h / z + 3 * im.naturalHeight); cx.restore(); };
    const poi = (x, y, s, a, k, al = 1) => { const K = (R / 135) * s; const p = msxNtPic(`kami-${k}`); const r = msxNtPic(`poi-${P.c}`); cx.save(); cx.globalAlpha = al; cx.translate(x, y); cx.rotate(a); if (p.naturalWidth) cx.drawImage(p, -112.5 * K, -112.5 * K, 225 * K, 225 * K); if (r.naturalWidth) cx.drawImage(r, -150 * K, -150 * K, 300 * K, 420 * K); cx.restore(); };
    const paper = () => (q.h > 70 ? 0 : q.h > 38 ? 1 : 2); const slot = (i) => { const a = i * 2.4 + 0.6; const r = 0.80 * Math.sqrt(((i % 9) + 0.5) / 9); return [B.x + Math.cos(a) * r * B.w * 0.36, B.y - B.h * 0.57 + Math.sin(a) * r * B.h * 0.26]; };
    const shade = (x, y, s, a) => { cx.globalAlpha = a; cx.fillStyle = '#063a78'; cx.beginPath(); cx.ellipse(x, y, s * 0.36, s * 0.15, 0, 0, 6.3); cx.fill(); cx.globalAlpha = 1; };
    const clip = () => { const rr = R * 0.32; cx.save(); cx.beginPath(); cx.moveTo(w.x + rr, w.y); cx.arcTo(w.x + w.w, w.y, w.x + w.w, w.y + w.h, rr); cx.arcTo(w.x + w.w, w.y + w.h, w.x, w.y + w.h, rr); cx.arcTo(w.x, w.y + w.h, w.x, w.y, rr); cx.arcTo(w.x, w.y, w.x + w.w, w.y, rr); cx.closePath(); cx.clip(); }; // 水の中だけに描く(波・ゆらぎ・影)。ポイの柄は、ふちの手前に出る
    const f = (now) => {
      raf = requestAnimationFrame(f); const stop = P.paused.current; const dt = stop ? 0 : Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; t += dt;
      if (!q.done && q.mode === 'in' && t > sec + 3) { sec = t; keep(); }
      q.items.forEach((o) => near(o, dt)); while (!q.done && !stop && q.items.length < A.fish) add(false);
      // ポイ
      const px0 = q.x; const py0 = q.y; if (dt && (q.mode === 'air' || q.mode === 'in') && q.to) { const k = 1 - Math.pow(q.mode === 'in' ? 0.0005 : 0.00002, dt); q.x += (q.to[0] - q.x) * k; q.y += (q.to[1] - q.y) * k; const v = Math.hypot(q.x - px0, q.y - py0) / dt; q.v += (v - q.v) * Math.min(1, dt * 12); }
      if (dt && q.mode === 'air' && q.down && q.to && Math.hypot(q.to[0] - q.x, q.to[1] - q.y) < R * 0.5) { q.mode = 'in'; q.v = 0; q.h -= A.dip[0]; q.rip.push({ x: q.x, y: q.y, t: 0, r: R }); P.se('dip'); }
      if (dt && q.mode === 'in') { q.h -= dt * (A.wear[0] + Math.min(75, A.wear[1] * Math.max(0, q.v / R - A.wear[2]))); if (q.v > R * 3.2 && t > (q.wave || 0)) { q.wave = t + 0.22; q.rip.push({ x: q.x, y: q.y, t: 0, r: R * 0.8 }); } if (q.h <= 0) tear(); }
      if (dt && q.up) { q.up.t += dt; const u = q.up; if (q.mode === 'up' && u.t > 0.36 && !u.sent) { u.sent = true; u.got.forEach((o, i) => { q.fly.push({ k: o.k, x: q.x + o.dx, y: q.y + o.dy - R * 0.3, t: -i * 0.11, f: o.f }); }); if (!u.got.length) P.se('off'); }
        if (q.mode === 'up' && u.t > (u.end ? 0.55 : 0.46)) { if (u.end) { q.mode = 'tear'; q.up = { t: 0, x: q.x, y: q.y, got: [] }; P.se('tear'); setLeft(A.poi - q.p); } else { q.mode = 'air'; q.up = null; if (!q.down) q.to = null; } }
        else if (q.mode === 'tear' && u.t > 0.75) { if (q.p < A.poi) { q.mode = 'air'; q.up = null; q.x = w.x + w.w * 0.5; q.y = w.y + w.h * 1.05; q.to = q.down && q.to ? q.to : [w.x + w.w * 0.5, w.y + w.h * 0.6]; P.se('drop'); } else { q.mode = 'none'; q.up = null; } } }
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, L.W, L.H); clip();
      yura(0.55, 5.2, 0.030, 0.021); q.items.forEach((o) => shade(o.x + 5, o.y + S * 0.27, size(o.k), 0.20 * o.al)); cx.restore();
      const wob = calm ? 0 : Math.sin(t * 2.2) * 0.03; const lean = Math.max(-0.22, Math.min(0.22, (q.x - px0) / Math.max(1, R * 0.35))); q.ln = (q.ln || 0) + (lean - (q.ln || 0)) * 0.2;
      if (q.mode === 'in') { cx.globalAlpha = 0.24; cx.fillStyle = '#063a78'; cx.beginPath(); cx.arc(q.x + 3, q.y + 6, R * 0.98, 0, 6.3); cx.fill(); cx.globalAlpha = 1; poi(q.x, q.y, 0.95, q.ln, paper(), 0.94); }
      clip(); q.items.slice().sort((a, b) => a.y - b.y).forEach((o) => { cx.globalAlpha = o.al; msxNtFish(cx, F(o.k), o.x, o.y, size(o.k) * (0.8 + 0.2 * o.al), o.f, tilt(o), o.ph); }); cx.globalAlpha = 1;
      q.rip = q.rip.filter((r) => { r.t += dt; const k = r.t / 0.7; if (k >= 1) return false; cx.globalAlpha = 0.75 * (1 - k); cx.strokeStyle = '#f2fdff'; cx.lineWidth = 3 * (1 - k) + 0.6; [1, 0.72].forEach((z) => { cx.beginPath(); cx.arc(r.x, r.y, r.r * (0.9 + 0.75 * k) * z, 0, 6.3); cx.stroke(); }); cx.globalAlpha = 1; return true; });
      yura(0.26, 7.4, -0.022, 0.034); cx.restore();
      if (q.mode === 'air' || q.mode === 'up') { const u = q.up ? Math.min(1, q.up.t / 0.22) : 1; const z = q.mode === 'up' ? 0.95 + 0.23 * u * (2 - u) : 1.08; const ly = q.mode === 'up' ? -R * 0.34 * u : -R * 0.20; cx.globalAlpha = 0.20; cx.fillStyle = '#063a78'; cx.beginPath(); cx.arc(q.x + 5, q.y + R * 0.30, R * 0.96, 0, 6.3); cx.fill(); cx.globalAlpha = 1; poi(q.x, q.y + ly + wob * R, z, q.ln + wob, q.up && q.up.end ? 2 : paper()); if (q.up && !q.up.sent) q.up.got.forEach((o, i) => msxNtFish(cx, F(o.k), q.x + o.dx, q.y + o.dy + ly - Math.abs(Math.sin(q.up.t * 17 + i)) * R * 0.16, size(o.k) * (1 + 0.12 * u), o.f, tilt(o) + Math.sin(q.up.t * 30 + i) * 0.24, q.up.t * 5)); }
      if (q.mode === 'tear') { const u = Math.min(1, q.up.t / 0.75); poi(q.up.x, q.up.y - R * 0.3 * Math.sin(u * 3.14) + u * u * R * 1.4, 1.1, u * 0.5, 3, 1 - Math.max(0, u - 0.6) / 0.4); }
      // おわんの金魚と、飛んでいく金魚
      const G = q.g.slice(0, q.seen); const from = Math.max(0, G.length - 9); q.shook *= Math.pow(0.02, dt); [...G.slice(from)].forEach((k, i) => { const [x, y] = slot(from + i); msxNtFish(cx, F(k), x + Math.sin(t * 0.9 + i * 2) * 3, y - q.shook * 5 * Math.abs(Math.sin(t * 18 + i)), B.w * 0.25, (from + i) % 2 ? 1 : -1, 0.10 * Math.sin(t * 1.1 + i), t * 1.1 + i * 0.3); });
      q.fly = q.fly.filter((o) => { o.t += dt / 0.52; if (o.t < 0) { msxNtFish(cx, F(o.k), o.x, o.y, size(o.k), o.f, 0, t * 4); return true; } const k = Math.min(1, o.t); const [bx, by] = slot(q.seen); const x = o.x + (bx - o.x) * k; const y = o.y + (by - o.y) * k - Math.sin(k * Math.PI) * R * 1.7; msxNtFish(cx, F(o.k), x, y, size(o.k) * (1.1 - 0.35 * k), o.f, (o.f > 0 ? -1 : 1) * k * 5.8, t * 5); if (k < 1) return true; q.seen += 1; q.shook = 1; const pt = A.kin[o.k][0]; P.se(o.k === 'g' ? 'gold' : `catch${Math.min(4, 1 + ((q.seen - 1) % 4))}`); if (fx.current) fx.current.spark(bx, by, o.k === 'g' ? 26 : 9, o.k === 'g' ? '#ffd84a' : '#c8f2ff', o.k === 'g' ? 330 : 210); q.pop.forEach((o) => { if (o.t < 0.5) o.x -= 34; }); q.pop.push({ x: bx, y: by - B.h * 0.3, t: 0, n: pt }); if (o.k === 'g') P.nod(2, 480); else msxHnHop(P); show(); return false; });
      q.pop = q.pop.filter((o) => { o.t += dt; const k = o.t / 0.8; if (k >= 1) return false; cx.globalAlpha = k < 0.65 ? 1 : (1 - k) / 0.35; cx.font = `900 ${Math.round(18 + o.n * 5)}px sans-serif`; cx.textAlign = 'center'; cx.lineJoin = 'round'; cx.lineWidth = 6; cx.strokeStyle = '#12307a'; cx.fillStyle = o.n > 2 ? '#ffe14a' : '#ffffff'; const y = o.y - 24 * Math.min(1, k * 2.4); cx.strokeText(`+${o.n}`, o.x, y); cx.fillText(`+${o.n}`, o.x, y); cx.globalAlpha = 1; return true; });
      if (q.mode === 'none' && !q.fly.length && !q.done && !stop) { q.done = true; keep(); P.setExt(q.g); P.finish(msxNt1Grade(msxNt1Pt(q.g))); }
    };
    if (P.saved && st.current.p < A.poi) show(); keep(); raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
  }, []);
  // 指は柄の先。輪は指より上に出る(指で金魚が隠れない)
  const aim = (e) => { const r = e.currentTarget.getBoundingClientRect(); const z = r.width ? L.W / r.width : 1; const m = R * 0.62; st.current.to = [Math.max(w.x + m, Math.min(w.x + w.w - m, (e.clientX - r.left) * z)), Math.max(w.y + m, Math.min(w.y + w.h - m, (e.clientY - r.top) * z - R * 1.45))]; };
  const down = (e) => { if (e.cancelable) e.preventDefault(); if (P.paused.current) return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) { /* 使えない端末 */ } st.current.down = true; aim(e); }; const move = (e) => { if (st.current.down) aim(e); }; const up = () => { const q = st.current; if (q.down && q.lift) q.lift(); };
  const key = (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); const q = st.current; if (q.mode !== 'air' || q.down || P.paused.current || !q.items) return; const o = q.items.filter((x) => x.al > 0.8).sort((a, b) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y))[0]; if (!o) return; q.x = o.x; q.y = o.y; q.to = [o.x, o.y]; q.mode = 'in'; q.v = 0; q.lift(); }; // キーは、いちばん近い金魚をすくう
  const px = (v) => `${Math.round(v * 10) / 10}px`; const E = L.left;
  return <><div className="nt-left" style={{ left: px(E.x), top: px(E.y - E.s / 2) }} aria-label={`のこりのポイ ${left}枚`}>{[0, 1, 2].map((k) => <img key={k} className={k < left ? '' : 'x'} src={msxNtSrc(`hold-${P.c}`)} alt="" draggable={false} style={{ width: px(E.s), height: px(E.s) }}/>)}</div>
    <div className="nt-bowl" style={{ left: px(B.x - B.w / 2), top: px(B.y - B.h), width: px(B.w), height: px(B.h) }}><i className="sd"/><img src={msxNtSrc('owan')} alt="" draggable={false}/></div><canvas ref={cv} className="hn-cv" aria-hidden="true"/>
    <button type="button" className="sea-hit" aria-label="ポイをそっと動かして、金魚の下で指をはなす" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key} onClick={(e) => e.stopPropagation()} data-msx-season-scoop ref={(el) => { if (el) el.__msx = { st, L, R }; }}/>
    <div className="xm-cnt hn-cnt nt-cnt" style={L.land ? { left: px(L.pool.x), right: '6px', top: '4px' } : { left: 0, right: 0, top: '12px' }}><span>そっと動かして、金魚の下で指をはなそう</span><div><b ref={num}>{n0}</b><i className="sea-bar"><u ref={bar} style={{ transform: `scaleX(${Math.min(1, n0 / A.great)})` }}/><s style={{ left: `${(A.good / A.great) * 100}%` }}/></i></div></div></>;
}
function MsxNt1Main({ P }) {
  const { L, phase, c, opened, panel } = P; const px = (v) => `${Math.round(v * 10) / 10}px`; if (phase === 'in') return null; const B0 = L.big; const bh = B0.s * 0.896; const got = msxNt1Saved(P.saved); const G = (typeof P.ext === 'string' ? P.ext : got ? got.g : '').slice(-8); // すくった金魚(見せ場のおわんの中)
  return <>
    {['a', 'b', 'c'].map((k, i) => { if (['play', 'shake'].includes(phase) || opened) return null; const B = L.box[i]; const mine = k === c; const go = mine && phase === 'zoom'; const T = go ? { x: L.wt.x + L.wt.w / 2, y: L.wt.y + L.wt.h * 0.8, s: L.R * 2.9 } : B;
      return <div key={k} className={`xm-box hn-pl${go ? ' go' : ''}${c && !mine ? ' away' : ''}`} style={{ width: px(B.s), height: px(B.s), transform: `translate3d(${px(T.x - B.s / 2)},${px(T.y - B.s)},0) scale(${(T.s / B.s).toFixed(3)})`, '--d': `${i * 210}ms` }}>
        {phase === 'pick' ? <button type="button" className="hit" aria-label={P.label(k)} onClick={(e) => { e.stopPropagation(); P.choose(k); }} data-msx-season-box={k}/> : null}
        <div className="in"><i className="sd"/><img src={msxNtSrc(`hold-${k}`)} alt="" draggable={false}/></div></div>; })}
    {phase === 'play' ? <MsxNt1Play P={P}/> : null}
    {(phase === 'shake' || opened) && !panel ? <div className={`nt-big${opened ? ' op' : ''}`} style={{ left: px(B0.x - B0.s / 2), top: px(B0.y - bh), width: px(B0.s), height: px(bh) }}><i className="sd"/><img src={msxNtSrc('owan')} alt="" draggable={false}/>
      {[...G].map((k, i) => { const a = i * 2.4 + 0.6; const r = 0.80 * Math.sqrt((i + 0.5) / 8); return <u key={i} style={{ left: `${50 + Math.cos(a) * r * 34}%`, top: `${43 + Math.sin(a) * r * 24}%`, '--d': `${-i * 0.23}s`, '--k': i % 2 ? 1 : -1, zIndex: 1 + Math.round(9 + Math.sin(a) * r * 9) }}><img src={msxNtSrc(`kin-${k}`)} alt="" draggable={false}/></u>; })}
      {opened ? <><i className="gl"/><img className="cr" src={msxNtSrc('crown')} alt="" draggable={false}/><div className="jp"><MsxNtJump size={B0.s * 0.78} calm={P.calm}/></div></> : <><i className="wv"/><i className="wv b"/></>}</div> : null}
  </>;
}
MSX_SEASON_DEFS.nt1 = {
  title: '金魚すくい', bgm: 'playNatsu', season: 'summer', cls: 'hn nt nt1', src: msxNtSrc, se: (n) => `audio/se-nt-${n}.mp3`, ses: MSX_NT_SE, layout: msxNt1Layout, amb: msxNtAmb, shakeMs: 1200, endMs: 500, noWord: true, over: (q) => { const w = msxNt1Saved(q); return !!w && w.p >= MSX_NT1_PLAY.poi; }, gold: '#ffd84a',
  art: (land) => { msxNtWarm(); return [...Object.entries(MSX_NT_ART).filter(([k]) => !k.startsWith(land ? 'nt1-tate' : 'nt1-yoko')).map(([, u]) => u), ...Object.entries(MSX_XM_ART).filter(([k]) => /^(toy|w|ray)-/.test(k)).map(([, u]) => u), MSX_MEMO_LOOK.natsu1.art]; },
  onDrop: (f, b) => f.spark(b.x, b.y - b.s * 0.4, 9, '#bff0ff', 200),
  onOpen: ({ L, fx, big, after }) => { const y = L.big.y - L.big.s * 0.62; const f = fx.current; f.spark(L.big.x, y, big ? 70 : 34, '#bff0ff', big ? 640 : 440); f.spark(L.big.x, y, big ? 34 : 14, '#ffd84a', big ? 480 : 300); if (big) after(460, () => fx.current && fx.current.spark(L.big.x, y - L.big.s * 0.3, 40, '#ffe58a', 520)); },
  Stage: MsxNt1Stage, Main: MsxNt1Main,
  css: `${MSX_SEASON_DEFS.hn1.css}
.msx-xm.nt{background:#12205e}.msx-xm.nt .sd{background:radial-gradient(#2a1206b0,#2a120600 70%)}
.msx-xm.nt .nt-sea{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.msx-xm.nt .nt-pool{position:absolute;max-width:none;object-fit:fill;filter:drop-shadow(0 6px 6px #1a0a0499);animation:ntPool .5s cubic-bezier(.3,1.2,.45,1) both}@keyframes ntPool{from{transform:translateY(110%)}}
.msx-xm.nt .hn-cv{z-index:5}.msx-xm.nt .nt-bowl{position:absolute;z-index:4;pointer-events:none;animation:ntPool .5s .1s cubic-bezier(.3,1.2,.45,1) both}.msx-xm.nt .nt-bowl img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.msx-xm.nt .nt-left{position:absolute;z-index:4;display:flex;gap:2px;pointer-events:none;animation:xmFade .5s ease-out}.msx-xm.nt .nt-left img{object-fit:contain;filter:drop-shadow(0 2px 2px #1a0a04aa);transition:opacity .3s,transform .3s}.msx-xm.nt .nt-left .x{opacity:.22;transform:scale(.8)}
.msx-xm.nt .nt-cnt span{text-shadow:2px 0 0 #14235e,-2px 0 0 #14235e,0 2px 0 #14235e,0 -2px 0 #14235e,1.4px 1.4px 0 #14235e,-1.4px 1.4px 0 #14235e,1.4px -1.4px 0 #14235e,-1.4px -1.4px 0 #14235e,0 0 8px #14235e}.msx-xm.nt .nt-cnt>div{display:flex;align-items:center;gap:10px;padding:2px 12px 3px 6px;border-radius:10px;background:#0b1448d9;box-shadow:0 0 0 2px #ffcf6a,0 2px 4px #0006}.msx-xm.nt .nt-cnt b{color:#fff06a;min-width:1.2em;text-align:right;text-shadow:0 2px 0 #14235e,2px 0 0 #14235e,-2px 0 0 #14235e,0 -2px 0 #14235e}.msx-xm.nt .nt-cnt .sea-bar{width:168px;background:#2b3c8c}.msx-xm.nt.land .nt-cnt .sea-bar{flex:none;width:88px}.msx-xm.nt.land .nt-cnt b{font-size:26px}
.msx-xm.nt.low:not(.land) .nt-cnt span{font-size:15px}
.msx-xm.nt .nt-big{position:absolute;pointer-events:none;transform-origin:50% 96%;animation:hnGrow .45s cubic-bezier(.3,1.4,.5,1) both,ntShake .17s .45s linear infinite}.msx-xm.nt .nt-big>img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}@keyframes ntShake{0%,100%{rotate:-2.4deg}50%{rotate:2.4deg;translate:0 -1.5%}}
.msx-xm.nt .nt-big u{position:absolute;width:26%;translate:-50% -50%}.msx-xm.nt .nt-big u img{display:block;width:100%;animation:ntSwim .5s var(--d) ease-in-out infinite alternate}@keyframes ntSwim{from{transform:scaleX(var(--k)) translateY(-4%) rotate(-5deg)}to{transform:scaleX(var(--k)) translateY(4%) rotate(6deg)}}.msx-xm.nt .nt-big :is(.wv,.cr,.jp){z-index:20}.msx-xm.nt .nt-big{z-index:3}.msx-xm.nt .xm-toy{z-index:4}.msx-xm.nt .nt-big .gl{z-index:-1}.msx-xm.nt .nt-big .wv{position:absolute;left:18%;right:18%;top:21%;height:38%;border-radius:50%;border:3px solid #eafcff;opacity:0;animation:ntWave .6s .3s ease-out infinite}.msx-xm.nt .nt-big .wv.b{animation-delay:.6s}@keyframes ntWave{0%{transform:scale(.15);opacity:.95}100%{transform:scale(1);opacity:0}}
.msx-xm.nt .nt-big.op{animation:ntOp .55s cubic-bezier(.2,1.5,.4,1)}@keyframes ntOp{0%{transform:scale(1.18,.74)}50%{transform:scale(.95,1.07)}}
.msx-xm.nt .nt-big .gl{position:absolute;left:-12%;right:-12%;top:-70%;height:150%;border-radius:50%;background:radial-gradient(circle,#fffbe0d9 0,#8fe4ff80 36%,#8fe4ff00 68%);animation:xmPul .8s ease-in-out infinite alternate}
.msx-xm.nt .nt-big .cr{inset:auto;left:4%;top:-44%;width:92%;height:auto;transform-origin:50% 88%;animation:ntCrown 1.05s cubic-bezier(.15,.8,.4,1) both}@keyframes ntCrown{0%{transform:scale(.3,.1);opacity:1}34%{transform:scale(1.02,1.12);opacity:1}62%{transform:scale(1.10,.82);opacity:.9}100%{transform:scale(1.2,.12);opacity:0}}
.msx-xm.nt .nt-big .jp{position:absolute;left:11%;top:-44%;width:78%;aspect-ratio:1;animation:ntJump 1.15s cubic-bezier(.2,.75,.35,1) both}.msx-xm.nt .nt-big .jp .fi{position:absolute;inset:0;animation:ntFloat 1.5s 1.1s ease-in-out infinite alternate}@keyframes ntJump{0%{transform:translateY(62%) scale(.25) rotate(60deg)}46%{transform:translateY(-22%) scale(1.10) rotate(-20deg)}100%{transform:rotate(6deg)}}@keyframes ntFloat{to{transform:translateY(-5%) rotate(-7deg)}}
`,
};
