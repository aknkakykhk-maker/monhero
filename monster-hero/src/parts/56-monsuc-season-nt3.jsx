// ==================== モンサク: 作り込んだ季節の行事 その12「花火の夜」(8月・3年目の夏祭り) ====================
// 流れ: 湖のほとりの夜 → 題字 → 花火玉が3つ落ちてくる → 選ぶ(どの能力を伸ばすか)→ 板を指でたたいて回し、火だねから打ち上げ筒まで導火線の道をつなぐ(3回。筒は2本 → 3本 → 4本)
//       つながると火花が線を走り、火の届いた筒の数だけ、うしろの夜空に本当に花火が上がる → 大筒に選んだ玉を入れる → 打ち上がると、カメラが空を見上げる → 大玉が開く
//       大成功では、連発・金魚の形の花火(1年目の思い出)・湖の上の光の滝・最後に、育てているモンスターの形の花火 → 能力が伸びる → 記念の品
// 共通の台は 56-monsuc-season-kit.jsx、夏祭りの共通の絵・音は 56-monsuc-season-nt1.jsx
// 絵: images/success/season/natsu(背景と花火玉は番号13の絵から nt3_make.py。板・導火線・筒・題字は自作の立体 nt3_props.py)。花火はその場で canvas に描く / 音: sound_nt.py の se-nt-*
const MSX_NT3_ART = Object.freeze({
  'nt3-tate-0': 'images/success/season/natsu/nt3-tate-0.webp',
  'nt3-tate-1': 'images/success/season/natsu/nt3-tate-1.webp',
  'nt3-yoko-0': 'images/success/season/natsu/nt3-yoko-0.webp',
  'nt3-yoko-1': 'images/success/season/natsu/nt3-yoko-1.webp',
  'title': 'images/success/season/natsu/title-nt3.webp',
  'waku': 'images/success/season/natsu/waku.webp',
  'ita': 'images/success/season/natsu/ita.webp',
  'd-i-0': 'images/success/season/natsu/d-i-0.webp',
  'd-i-1': 'images/success/season/natsu/d-i-1.webp',
  'd-i-2': 'images/success/season/natsu/d-i-2.webp',
  'd-l-0': 'images/success/season/natsu/d-l-0.webp',
  'd-l-1': 'images/success/season/natsu/d-l-1.webp',
  'd-l-2': 'images/success/season/natsu/d-l-2.webp',
  'd-t-0': 'images/success/season/natsu/d-t-0.webp',
  'd-t-1': 'images/success/season/natsu/d-t-1.webp',
  'd-t-2': 'images/success/season/natsu/d-t-2.webp',
  'tsutsu': 'images/success/season/natsu/tsutsu.webp',
  'hidane': 'images/success/season/natsu/hidane.webp',
  'oozutsu': 'images/success/season/natsu/oozutsu.webp',
  'oozutsu-f': 'images/success/season/natsu/oozutsu-f.webp',
  'tama-a': 'images/success/season/natsu/tama-a.webp',
  'tama-b': 'images/success/season/natsu/tama-b.webp',
  'tama-c': 'images/success/season/natsu/tama-c.webp',
  'w-perfect': 'images/success/season/natsu/w-tamaya.webp',
});
const msxNt3Src = (n) => MSX_NT3_ART[n] || msxNtSrc(n);
const msxNt3PicBox = {}; const msxNt3Pic = (n) => { if (!msxNt3PicBox[n]) { const i = new Image(); i.src = msxNt3Src(n); msxNt3PicBox[n] = i; } return msxNt3PicBox[n]; };
// ---- 導火線つなぎの決まり。板は 横4 × 縦3。向き … 0 上・1 右・2 下・3 左 / tubes … 筒の数 / limit … その回の時間(過ぎると、つながった所までで火がつく)/ step … 火花が1ますを走る時間(ms)
const MSX_NT3_PLAY = Object.freeze({ cols: 4, rows: 3, tubes: Object.freeze([2, 3, 4]), limit: Object.freeze([20000, 28000, 36000]), step: 150 });
const MSX_NT3_ARM = Object.freeze({ i: Object.freeze([0, 2]), l: Object.freeze([0, 1]), t: Object.freeze([0, 1, 3]) }); // 回す前の絵で、線の出ている向き
const msxNt3Arms = (k, r) => MSX_NT3_ARM[k].map((d) => (d + r) % 4);
const msxNt3Next = (i, d) => { const C = MSX_NT3_PLAY.cols; const x = i % C; const y = Math.floor(i / C); if (d === 0) return y > 0 ? i - C : -1; if (d === 2) return y < MSX_NT3_PLAY.rows - 1 ? i + C : -1; if (d === 1) return x < C - 1 ? i + 1 : -1; return x > 0 ? i - 1 : -1; };
const msxNt3Rnd = (seed) => { let h = 2166136261; for (const c of String(seed)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } let a = h >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// 火だねから、つながっている所をたどる。戻り … { at: ますごとの { d:火が入る向き, n:何番目 }(届かなければ null), tubes: 火の届く筒 → 何番目 }
const msxNt3Flow = (G, rot) => {
  const at = Array(12).fill(null); const tubes = {}; const s0 = 8 + G.src; if (!msxNt3Arms(G.k[s0], rot[s0]).includes(2)) return { at, tubes }; at[s0] = { d: 2, n: 0 }; const Q = [s0];
  while (Q.length) { const i = Q.shift(); msxNt3Arms(G.k[i], rot[i]).forEach((d) => { if (d === at[i].d) return; if (d === 0 && i < 4 && G.tubes.includes(i)) { tubes[i] = at[i].n + 1; return; } const j = msxNt3Next(i, d); if (j < 0 || at[j] || !msxNt3Arms(G.k[j], rot[j]).includes((d + 2) % 4)) return; at[j] = { d: (d + 2) % 4, n: at[i].n + 1 }; Q.push(j); }); }
  return { at, tubes };
};
// その回の板を作る(育成と回から決まるので、開き直しても同じ)。必ず解ける道を先に引いてから、板をばらばらに回す
const msxNt3Make = (seed, round) => {
  const R = msxNt3Rnd(`${seed}/hanabi/${round}`); const pick = (a) => a[Math.floor(R() * a.length)]; const n = MSX_NT3_PLAY.tubes[round];
  const build = () => {
    const src = Math.floor(R() * 4); const tubes = [0, 1, 2, 3].sort(() => R() - 0.5).slice(0, n).sort(); const link = Array.from({ length: 12 }, () => []); const deg = (i) => link[i].length; link[8 + src].push(2); const tree = new Set([8 + src]);
    for (const t of [...tubes].sort(() => R() - 0.5)) { // 筒から下へ、もうある道にぶつかるまで進む
      if (tree.has(t)) { if (deg(t) > 2) return null; link[t].push(0); continue; }
      let i = t; const path = [i]; const seen = new Set(path); const into = []; let end = -1; for (let q = 0; q < 14 && end < 0; q++) { const c = [0, 1, 2, 3].map((d) => [d, msxNt3Next(i, d)]).filter(([, j]) => j >= 0 && !seen.has(j) && (!tree.has(j) || deg(j) < 3)); if (!c.length) return null; const [d, j] = pick(c); into.push(d); if (tree.has(j)) { end = j; break; } i = j; seen.add(j); path.push(j); } if (end < 0) return null;
      link[t].push(0); path.forEach((p, x) => { link[p].push(into[x]); const nx = x < path.length - 1 ? path[x + 1] : end; link[nx].push((into[x] + 2) % 4); tree.add(p); });
    }
    if ([...tree].some((i) => deg(i) < 2 || deg(i) > 3)) return null; const k = link.map((a) => (a.length === 3 ? 't' : a.length === 2 ? (Math.abs(a[0] - a[1]) === 2 ? 'i' : 'l') : R() < 0.45 ? 'i' : 'l'));
    const ok = link.map((a, i) => (a.length < 2 ? Math.floor(R() * 4) : [0, 1, 2, 3].find((r) => msxNt3Arms(k[i], r).every((d) => a.includes(d))))); return { src, tubes, k: k.join(''), ok, used: tree.size };
  };
  const want = [5, 7, 8][round]; let G = null; for (let q = 0; q < 600 && !G; q++) { const g = build(); if (g && g.used >= want && g.used <= want + 4) G = g; }
  if (!G) G = { src: 0, tubes: [0, 1, 2, 3].slice(0, n), k: n === 4 ? 'iiiitttlilil' : n === 3 ? 'iiilttlilili' : 'iilitliliili', ok: n === 4 ? [0, 0, 0, 0, 0, 3, 3, 3, 0, 0, 0, 0] : n === 3 ? [0, 0, 0, 0, 0, 3, 3, 0, 0, 0, 0, 0] : [0, 0, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0], used: 8 };
  let rot = G.ok; for (let q = 0; q < 60; q++) { rot = G.ok.map((r, i) => (r + (G.k[i] === 'i' ? (R() < 0.7 ? 1 : 0) : 1 + Math.floor(R() * 3))) % 4); if (!Object.keys(msxNt3Flow(G, rot).tubes).length) break; }
  return { ...G, rot };
};
// 開き直した時の控え(壊れていれば、その回のはじめから)。{ r:板の向き 0〜3 を12けた, t:始まってからのms }
const msxNt3Saved = (q) => (q && typeof q.r === 'string' && /^[0-3]{12}$/.test(q.r) && Number.isFinite(q.t) && q.t >= 0 && q.t < 120000 ? { rot: [...q.r].map(Number), t: q.t } : null);
// ---- 置き場所 ----
const MSX_NT3_BG = Object.freeze({ tate: Object.freeze({ w: 1170, h: 3692, up: 520, src: 2532, fall: [0.455, 0.605], lake: [0.608, 0.676] }), yoko: Object.freeze({ w: 2532, h: 1500, up: 330, src: 1170, fall: [0.33, 0.553], lake: [0.553, 0.655] }) }); // up … もとの絵の上に足した空(nt3_make.py と同じ数)/ fall … 光の滝の上と下 / lake … 湖(もとの絵の高さに対して)
const msxNt3Layout = (W, H) => {
  const ratio = 0.615; const L = msxSeaLayout(W, H, ratio); const land = L.land; const tw = land ? L.title.w : Math.min(W * 0.90, H * 0.42); const title = land ? { ...L.title, y: H * 0.40 } : { ...L.title, w: tw, y: (tw * ratio) / 2 + 12 };
  const A = MSX_NT3_BG[land ? 'yoko' : 'tate']; const bh = H * (land ? 1 : 1.04); const k = Math.max(W / A.w, bh / A.src); const y0 = (bh - A.src * k) * (land ? 0.6 : 0.62) - A.up * k; const lim = (s) => Math.round(Math.max(H - A.h * k, Math.min(0, y0 + s)));
  const foot = { play: L.low ? 0.462 : 0.492, shake: 0.60, open: 0.935 }; const at = (f) => (land ? 0 : (f - 0.735) * H); const bg = { k, x: (W - A.w * k) / 2, w: A.w * k, h: A.h * k, rest: lim(0), play: lim(at(foot.play)), shake: lim(at(foot.shake)), open: lim(land ? H * 0.16 : at(foot.open)), ch: (A.up + A.src * (A.lake[1] + 0.012)) * k, fall: A.fall.map((f) => (A.up + A.src * f) * k), lake: A.lake.map((f) => (A.up + A.src * f) * k) };
  const c = land ? Math.min((W * 0.5) / 4.4, (H - 42) / 5.14) : Math.min((W - 12) / 4.4, (H * (0.996 - foot.play)) / 5.14); const bw = c * 4.4; const bx = land ? W * 0.735 - bw / 2 : (W - bw) / 2; const by = H - c * 0.80 - c * 3.4 - 2; const board = { c, x: bx, y: by, w: bw, h: c * 3.4 };
  const os = land ? Math.min(W * 0.27, H * 0.60) : Math.min(W * 0.50, H * 0.25); const oo = { x: land ? W * 0.70 : W * 0.5, y: H - (land ? 6 : 10), w: os, h: os * 1.1458 };
  const big = land ? { x: W * 0.685, y: H * 0.44 + H * 0.17, s: H * 0.34 } : { x: W * 0.5, y: H * 0.335 + W * 0.17, s: W * 0.34 }; const bk = L.low ? 0.70 : 0.78; const dy = H * 0.018; const box = land ? L.box.map((b) => ({ ...b, s: b.s * 0.84 })) : L.box.map((b) => ({ ...b, y: b.y + dy, s: b.s * bk })); // big … 大玉の開く所
  return { ...L, title, ...(land ? {} : { dn: Math.max(0, Math.round(title.y + (tw * ratio) / 2 + 8 - H * 0.18)) }), bg, foot, board, oo, big, box, tag: land ? L.tag : { ...L.tag, y: L.tag.y + dy }, word: { ...L.word, x: board.x + bw / 2, y: by + c * 1.7, h: Math.min(L.word.h * 1.15, c * 0.95) }, stamp: { ...L.stamp, ...(land ? { y: H * 0.15 } : { y: H * (L.low ? 0.115 : 0.105) }) },
    toy: land ? [{ x: W * 0.51, y: H * 0.72 }, { x: W * 0.92, y: H * 0.72 }] : [{ x: L.toyS * 0.42 + 6, y: H * 0.585 }, { x: W - L.toyS * 0.42 - 6, y: H * 0.585 }], toyS: land ? L.toyS * 0.9 : Math.min(W * 0.23, H * 0.11) };
};
// ---- 夜空の花火(Stage に1つ。どの場面からでも msxNt3Sky.current で上げる)----
//   up(花火, 始まりのx, のぼる時間) … のぼって開く / burst(花火) … その場で開く / fall(秒) … 光の滝 / 花火 = { k:種類, x, y, R, c:[外の色, 内の色], at:何秒後 }。x・y は画面の座標
//   k … kiku 尾を引いて広がる / botan 尾の無い丸 / yanagi 金の柳 / wa 土星の輪 / sen 小さい花が一面に / kata 形(pts)
const msxNt3Sky = { current: null };
const MSX_NT3_COL = Object.freeze({ a: Object.freeze(['#ff4a5e', '#ffd23a']), b: Object.freeze(['#3fa8ff', '#d6f6ff']), c: Object.freeze(['#46e07a', '#f6ff9a']), v: Object.freeze(['#c06bff', '#ffc4f2']), g: Object.freeze(['#ffb52e', '#fff2b0']), p: Object.freeze(['#ff6fb4', '#fff0c8']), s: Object.freeze(['#35e0d8', '#ffffff']) });
const msxNt3Ball = (() => { const box = {}; return (n) => { if (!box[n]) { const P = []; for (let i = 0; i < n; i++) { const z = 1 - (2 * (i + 0.5)) / n; const r = Math.sqrt(1 - z * z); const a = i * 2.39996; const j = 0.93 + 0.12 * Math.abs(Math.sin(i * 12.9)); P.push([r * Math.cos(a) * j, z * j, (Math.sin(i * 78.2) + 1) / 2]); } box[n] = P; } return box[n]; }; })(); // 玉の面に並ぶ光(手前から見た形)
const msxNt3DotBox = {}; const msxNt3Dot = (col) => { if (!msxNt3DotBox[col]) { const c = document.createElement('canvas'); c.width = 24; c.height = 24; const x = c.getContext('2d'); x.fillStyle = col; x.globalAlpha = 0.28; x.beginPath(); x.arc(12, 12, 11, 0, 6.3); x.fill(); x.globalAlpha = 1; x.beginPath(); x.arc(12, 12, 5.4, 0, 6.3); x.fill(); msxNt3DotBox[col] = c; } return msxNt3DotBox[col]; }; // 光の点1つ(芯の半径 5.4 / 24)
const msxNt3Kata = (im, w = 46) => { // 絵を、花火の点の集まりにする。ふちは金・暗い所(目など)は濃い紺・ほかは絵の色をあざやかに。読めなければ null
  try {
    const iw = im.naturalWidth || im.width; const ih = im.naturalHeight || im.height; if (!iw || !ih) return null; const k = w / Math.max(iw, ih); const cw = Math.max(1, Math.round(iw * k)); const ch = Math.max(1, Math.round(ih * k)); const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0, cw, ch); const d = cx.getImageData(0, 0, cw, ch).data; let x0 = cw; let x1 = 0; let y0 = ch; let y1 = 0; const P = []; const lum = (i) => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; const ls = []; for (let i = 0; i < d.length; i += 4) if (d[i + 3] >= 130) ls.push(lum(i)); ls.sort((a, b) => a - b); const dark = Math.min(122, (ls[ls.length >> 1] || 0) * 0.58); /* 体の明るさに合わせて、目など特に暗い所だけを選ぶ */
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const i = (y * cw + x) * 4; if (d[i + 3] < 130) continue; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); const A = (u, v) => (u < 0 || v < 0 || u >= cw || v >= ch ? 0 : d[(v * cw + u) * 4 + 3]); if (A(x - 1, y) < 130 || A(x + 1, y) < 130 || A(x, y - 1) < 130 || A(x, y + 1) < 130) { P.push([x, y, '#ffe27a']); continue; } if (lum(i) < dark) { P.push([x, y, '#1c1140']); continue; } const m = Math.max(1, d[i], d[i + 1], d[i + 2]); const sh = 0.62 + 0.38 * Math.min(1, lum(i) / Math.max(40, (ls[ls.length >> 1] || 0) * 1.05)); const q = (v) => Math.max(0, Math.min(255, Math.round(((m - (m - v) * 1.65) / m) * sh * 15) * 17)); P.push([x, y, `rgb(${q(d[i])},${q(d[i + 1])},${q(d[i + 2])})`]); }
    if (P.length < 30) return null; const s = Math.max(x1 - x0, y1 - y0) / 2; const mx = (x0 + x1) / 2; const my = (y0 + y1) / 2; const by = {}; P.forEach(([x, y, c], i) => { (by[c] = by[c] || []).push([(x - mx) / s, (y - my) / s, ((i * 37) % 97) / 97]); }); return { by: Object.entries(by), dot: 1 / s };
  } catch (_) { return null; }
};
function MsxNt3Skies({ L, lite, calm }) {
  const ref = useRef(null); const B = L.bg;
  useEffect(() => {
    const cv = ref.current; const cx = cv.getContext('2d'); const W = L.W; const H = B.ch; const dpr = Math.min(lite ? 1 : 1.5, window.devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); let raf = 0; let now0 = performance.now(); let T = 0; let F = []; let fall = null; let clean = false; let tick = now0; let ema = 16; let slow = false; let odd = false; const lw = L.land ? 1.15 : 1; const top = () => { const e = cv.parentElement; const a = e.getBoundingClientRect(); const b = e.parentElement.getBoundingClientRect(); return (a.top - b.top) * (e.offsetHeight / Math.max(1, a.height)); }; // いま、空の絵がどれだけ上下にずれているか
    const life = { kiku: 1.9, botan: 1.6, yanagi: 2.5, wa: 1.8, sen: 1.7, kata: 3.1 };
    const api = {
      burst: (o) => { F.push({ ...o, y: o.y - top(), t: -(o.at || 0) }); if (F.length > 40) F = F.slice(-40); },
      up: (o, x0, d = 0.8) => { const y = o.y - top(); F.push({ k: 'up', x0: x0 === undefined ? o.x : x0, x: o.x, y, d, c: o.c, t: -(o.at || 0) }); if (o.k !== 'none') F.push({ ...o, y, t: -(o.at || 0) - d }); },
      fall: (d) => { fall = { t: 0, d }; }, clear: () => { F = []; fall = null; },
    }; msxNt3Sky.current = api;
    const seg = (P, R, t, tau, k, g, a, w, col, step, tw) => { // 尾を引く光をまとめて1本の道で描く
      const e = 1 - Math.exp(-k * t); const u = Math.max(0, t - tau); const e0 = 1 - Math.exp(-k * u); const gy = g * R * t * t; const g0 = g * R * u * u; cx.beginPath(); for (let i = 0; i < P.length; i += step) { const p = P[i]; if (tw && ((i * 7 + tw) % 3) === 0) continue; cx.moveTo(p[0] * R * e0, p[1] * R * e0 + g0); cx.lineTo(p[0] * R * e, p[1] * R * e + gy); } cx.strokeStyle = col; if (w > 1.6 && R > 90 && !lite) { cx.globalAlpha = a * 0.30; cx.lineWidth = w * 3; cx.stroke(); } cx.globalAlpha = a; cx.lineWidth = w; cx.stroke();
    };
    const dots = (P, R, t, k, g, a, s, col, tw) => { const e = 1 - Math.exp(-k * t); const gy = g * R * t * t; const D1 = msxNt3Dot(col); const z = (s * 24) / 10.8; cx.globalAlpha = a; for (let i = 0; i < P.length; i++) { if (tw && ((i * 5 + tw) % 3) === 0) continue; const p = P[i]; cx.drawImage(D1, p[0] * R * e - z / 2, p[1] * R * e + gy - z / 2, z, z); } };
    let cur = null; const curtain = () => { // 光の滝の絵(幕・流れる光2枚・まわりの明るさ)
      if (cur) return cur; const h = B.fall[1] - B.fall[0]; const k = dpr; const mk = (w, hh, draw) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(hh * k); const x = c.getContext('2d'); x.scale(k, k); x.lineCap = 'round'; draw(x); return c; }; const N = Math.round(W / (lite ? 9 : 4.6)); const r = (i, m) => (Math.sin(i * 91.7 + m * 13) + 1) / 2;
      const veil = mk(W, h + 3, (x) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff2b8'); g.addColorStop(0.35, '#ffc04acc'); g.addColorStop(1, '#ff8a2a30'); x.strokeStyle = g; x.lineWidth = 1.7 * lw; x.beginPath(); for (let i = 0; i < N; i++) { const X = ((i + 0.5) / N) * W; x.moveTo(X, 3); x.lineTo(X, h * (0.76 + 0.24 * r(i, 1))); } x.stroke(); x.fillStyle = '#fffbe0'; x.beginPath(); for (let i = 0; i < N; i += 2) { const X = ((i + 0.5) / N) * W; const z = (1.3 + 1.2 * r(i, 2)) * lw; x.moveTo(X + z, 3); x.arc(X, 3, z, 0, 6.3); } x.fill(); });
      const rain = [['#ffb03a', 1.2, 2], ['#fff6cc', 1.0, 1]].map(([col, w, num], m) => mk(W, h, (x) => { x.strokeStyle = col; x.lineWidth = w * lw; x.beginPath(); for (let i = 0; i < N; i++) for (let j = 0; j < num; j++) { const X = ((i + 0.5) / N) * W + (r(i, j) - 0.5) * 1.4; const y = ((r(i, 3 + m) + j / num) % 1) * h; const l = h * (0.10 + 0.12 * r(i, 5 + j)); [0, -h].forEach((d) => { x.moveTo(X, y + d); x.lineTo(X, y + d + l); }); } x.stroke(); })); const glow = mk(W / k, (h * 1.7) / k, (x) => { x.scale(1 / k, 1 / k); for (let i = 0; i < 6; i++) x.drawImage(msxXmGlow('#ffb43a'), W * (i / 6) - W * 0.08, 0, W * 0.33, h * 1.7); });
      cur = { veil, rain, glow, k }; return cur;
    }; const pre = setTimeout(curtain, 1900); // 題字の間に描いておく
    const kata = (o) => { const S = Math.round(o.R * 2.12 * dpr); const s0 = Math.max(1.3, o.R * o.pts.dot * 0.46) * dpr; return [0, 1, 2, 3].map((v) => { const c = document.createElement('canvas'); c.width = S; c.height = S; const x = c.getContext('2d'); x.translate(S / 2, S / 2); o.pts.by.forEach(([col, P]) => { const s = col === '#1c1140' ? s0 * 1.4 : s0; x.fillStyle = col; x.beginPath(); P.forEach((p) => { const h = Math.floor(p[2] * 97); if (v > 1 && h % 2 === v - 2) return; const z = s * (0.90 + 0.20 * (((h * 7 + v * 5) % 10) / 10)); const X = p[0] * o.R * dpr; const Y = p[1] * o.R * dpr; x.moveTo(X + z, Y); x.arc(X, Y, z, 0, 6.3); }); x.fill(); }); return c; }); }; // 0・1 … またたき2枚 / 2・3 … 散る時の、点の半分ずつ
    const one = (o) => {
      const t = o.t; const R = o.R; const D = o.D || life[o.k]; const q = t / D; const a = q < 0.55 ? 1 : Math.max(0, 1 - (q - 0.55) / 0.45); const tw = q > 0.5 ? Math.floor(t * 22) : 0; const [c1, c2] = o.c || ['#ffd23a', '#fff']; const w = Math.max(1.2, R / 70) * lw; cx.save(); cx.translate(o.x, o.y);
      const fl = Math.exp(-t * 5); const G = msxXmGlow(o.k === 'kata' ? '#ffe2a0' : c1); const gs = R * (2.5 + 1.2 * fl); const kt = o.k === 'kata'; cx.globalAlpha = Math.min(1, (kt ? 0.16 : 0.36) * a + 0.32 * fl); cx.drawImage(G, -gs / 2, -gs / 2, gs, gs); if (t < 0.24) { const s = R * (0.85 - t * 2); cx.globalAlpha = 1 - t / 0.24; cx.drawImage(msxXmGlow('#ffffff'), -s / 2, -s / 2, s, s); }
      if (o.k === 'kiku') { const P = msxNt3Ball(lite || R < 70 ? 44 : 84); seg(P, R, t, 0.85, 3.3, 0.075, a * Math.min(1, 0.25 + t * 2.5), w, q < 0.12 ? '#fff4d0' : c1, 1, tw); dots(P, R, t, 3.3, 0.075, a, w * 1.05, c2, tw); seg(msxNt3Ball(26), R * 0.52, t, 0.60, 3.6, 0.10, a * 0.95, w * 0.9, c2, 1, tw); }
      else if (o.k === 'botan') { const P = msxNt3Ball(lite ? 60 : 130); seg(P, R, t, 0.20, 3.6, 0.07, a * 0.6, w * 0.8, c1, 1, tw); dots(P, R, t, 3.6, 0.07, a, w * 1.45, c1, tw); dots(msxNt3Ball(34), R * 0.55, t, 3.8, 0.09, a, w * 1.5, c2, tw); }
      else if (o.k === 'yanagi') { const P = msxNt3Ball(lite ? 36 : 66); seg(P, R, t, 1.15, 2.1, 0.115, a * Math.min(0.95, 0.10 + t * 2.2), w * 0.95, '#ffc24a', 1, tw); dots(P, R, t, 2.1, 0.115, a, w * 0.9, '#fff6d0', tw); }
      else if (o.k === 'wa') { const e = 1 - Math.exp(-3.6 * t); dots(msxNt3Ball(60), R * 0.60, t, 3.6, 0.07, a, w * 1.5, c1, tw); cx.save(); cx.translate(0, 0.07 * R * t * t); cx.rotate(-0.38); const P = Array.from({ length: 34 }, (_, i) => [Math.cos(i * 0.1848) * e * R, Math.sin(i * 0.1848) * e * R * 0.30]); const D1 = msxNt3Dot(c2); const z = w * 3.3; cx.globalAlpha = a; P.forEach(([x, y]) => cx.drawImage(D1, x - z / 2, y - z / 2, z, z)); cx.restore(); }
      else if (o.k === 'sen') { const C = [c1, c2, '#ff7ab8', '#7ad8ff', '#ffe04a']; msxNt3Ball(lite ? 12 : 22).forEach((p, i) => { const u = t - 0.10 - p[2] * 0.55; if (u <= 0 || u > 1) return; cx.save(); cx.translate(p[0] * R * 0.95, p[1] * R * 0.80); seg(msxNt3Ball(14), R * 0.24, u, 0.22, 5, 0.2, 1 - u, w * 0.95, C[i % 5], 1, 0); cx.restore(); }); }
      else if (o.k === 'kata' && o.pts) { const V = o.im || (o.im = kata(o)); const e = 1 - Math.pow(1 - Math.min(1, t / 0.62), 3); const dr = Math.max(0, t - D * 0.66); const z = R * 2.12 * e * (1 + 0.05 * dr); cx.globalCompositeOperation = 'source-over'; const n = Math.floor(t * 9) % 2; if (dr <= 0) { cx.globalAlpha = 1; cx.drawImage(V[n], -z / 2, -z / 2, z, z); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.22 + 0.10 * Math.sin(t * 8); cx.drawImage(V[n], -z / 2, -z / 2, z, z); } else for (let i = 0; i < 2; i++) { const u = dr / (D * 0.34); cx.globalAlpha = Math.max(0, 1 - u * (i ? 1.0 : 1.7)); cx.drawImage(V[2 + i], -z / 2, -z / 2 + dr * dr * R * (i ? 0.30 : 0.12), z, z); } cx.globalCompositeOperation = 'lighter'; } // 散る時は、点の半分ずつが、ちがう速さで落ちて消える
      cx.restore();
    };
    const lake = (x, col, a, w) => { const [l0, l1] = B.lake; const h = l1 - l0; cx.globalAlpha = Math.min(0.6, a * 0.55); cx.drawImage(msxXmGlow(col), x - w, l0 - h * 0.55, w * 2, h * 1.9); const G = msxXmGlow(col); const nn = w > 70 ? 9 : 6; for (let i = 0; i < nn; i++) { const v = (i + 0.5) / nn; const y = l0 + h * (0.06 + 0.92 * v); const s = w * (0.10 + 0.30 * v) * (0.45 + 0.75 * Math.abs(Math.sin(T * 2.1 + i * 1.9))); const m = x + Math.sin(T * 1.3 + i * 2.4) * w * (0.10 + 0.30 * v); const z = h * (0.07 + 0.08 * v); cx.globalAlpha = Math.min(0.95, a * (0.55 + 0.45 * Math.sin(T * 3.1 + i * 1.3))); cx.drawImage(G, m - s, y - z, s * 2, z * 2); } }; // 湖の映り
    const f = (now) => {
      raf = requestAnimationFrame(f); const gap = now - tick; tick = now; if (F.length || fall) ema += (Math.min(60, gap) - ema) * 0.08; if (ema > 23) slow = true; odd = !odd; if (slow && odd) return; /* 重い端末では、空だけを2コマに1回描く(人物・板・押す所は、なめらかなまま) */ const dt = Math.min(0.08, Math.max(0, (now - now0) / 1000)); now0 = now; T += dt; if (!F.length && !fall) { if (!clean) { cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); clean = true; } return; }
      clean = false; cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); cx.lineCap = 'round'; cx.globalCompositeOperation = 'lighter';
      cx.save(); cx.beginPath(); cx.rect(0, B.lake[0], W, B.lake[1] - B.lake[0]); cx.clip(); F.forEach((o) => { if (o.t <= 0 || o.k === 'up') return; const D = o.D || life[o.k]; const q = o.t / D; lake(o.x, o.k === 'kata' ? '#ffc86a' : (o.c || ['#ffd23a'])[0], (q < 0.5 ? 0.62 : 0.62 * (1 - (q - 0.5) * 2)) + 0.4 * Math.exp(-o.t * 5), o.R * 0.85); });
      if (fall) { const a = Math.min(1, fall.t / 0.8) * Math.min(1, Math.max(0, (fall.d - fall.t) / 0.8)); [0.14, 0.38, 0.62, 0.86].forEach((x) => lake(x * W, '#ffb84a', a * 0.50, W * 0.17)); } cx.restore();
      if (fall) { // 光の滝: 先に描いておいた幕と、流れ落ちる光の帯(縦につながる絵)を、速さを変えて2枚ずらす。細い列ごとに置くので、真ん中がたるむ
        fall.t += dt; const [Y0, Y1] = B.fall; const h = Y1 - Y0; const V = curtain(); const grow = Math.min(1, fall.t / 0.7); const a = Math.min(1, Math.max(0, (fall.d - fall.t) / 0.8)); const x0 = W * (0.5 - 0.5 * grow); const len = Math.min(1, fall.t / 1.1); const n = 26; const cw = W / n; const q = V.k;
        cx.globalAlpha = 0.40 * a * grow; cx.drawImage(V.glow, 0, Y0 - h * 0.35, W, h * 1.7); cx.save(); cx.beginPath(); cx.rect(x0, Y0 - 6, W - 2 * x0, h * len + 6); cx.clip();
        for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; const sag = 4 * u * (1 - u) * h * 0.10; const X = i * cw; const H1 = h - sag; const sx = X * q; const sw = cw * q; cx.globalAlpha = 0.62 * a; cx.drawImage(V.veil, sx, 0, sw, V.veil.height, X, Y0 + sag - 3, cw, h + 3); [[0.62, 0], [0.95, 1]].forEach(([v, m]) => { const o = ((T * v + m * 0.4 + (i % 3) * 0.13) % 1) * h; const im = V.rain[m]; cx.globalAlpha = a * (m ? 0.95 : 0.8); const y = Y0 + sag; const c1 = Math.min(o, H1); if (c1 > 1) cx.drawImage(im, sx, (h - o) * q, sw, c1 * q, X, y, cw, c1); if (H1 - o > 1) cx.drawImage(im, sx, 0, sw, (H1 - o) * q, X, y + o, cw, H1 - o); }); } cx.restore();
        if (fall.t >= fall.d) fall = null; }
      F = F.filter((o) => { o.t += dt; if (o.t < 0) return true; if (o.k === 'up') { const u = o.t / o.d; if (u >= 1) return false; const y0 = B.ch; const pos = (v) => { const e = 1 - Math.pow(1 - Math.max(0, v), 2.1); return [o.x0 + (o.x - o.x0) * e + Math.sin(v * 17) * 2, y0 + (o.y - y0) * e]; }; const [x, y] = pos(u); const C = '#ffe6a0'; cx.strokeStyle = C; for (let i = 0; i < 6; i++) { const [xa, ya] = pos(u - i * 0.035); const [xb, yb] = pos(u - (i + 1) * 0.035); cx.globalAlpha = 0.85 * (1 - i / 6); cx.lineWidth = 3.4 - i * 0.42; cx.beginPath(); cx.moveTo(xa, ya); cx.lineTo(xb, yb); cx.stroke(); } cx.globalAlpha = 0.95; cx.drawImage(msxXmGlow('#fff0b8'), x - 13, y - 13, 26, 26); return true; } if (o.t >= (o.D || life[o.k])) return false; if (o.k !== 'kata') one(o); return true; }); F.forEach((o) => { if (o.k === 'kata' && o.t >= 0) one(o); }); // 形の花火は、いちばん手前に描く
      cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
    };
    raf = requestAnimationFrame(f); return () => { cancelAnimationFrame(raf); clearTimeout(pre); if (msxNt3Sky.current === api) msxNt3Sky.current = null; };
  }, [L.W, L.H, lite]);
  return <canvas ref={ref} className="n3-sky" style={{ width: `${L.W}px`, height: `${Math.round(B.ch)}px` }} aria-hidden="true"/>;
}
// 育てているモンスターの形(色を変えていれば、その色で)。題字の間に先に作っておく
const msxNt3MonBox = { key: '', pts: null };
const msxNt3Mon = (run) => { const sp = run.s.species; const col = run.colors; const key = `${sp}|${(col || []).join()}`; if (msxNt3MonBox.key === key) return; msxNt3MonBox.key = key; msxNt3MonBox.pts = null; const src = msxMonImg(sp); const set = (im) => { if (im && msxNt3MonBox.key === key) msxNt3MonBox.pts = msxNt3Kata(im, 58); }; const plain = () => { const i = new Image(); i.onload = () => set(i); i.src = src; }; if (col && col.some(Boolean) && typeof bakeDyedMonsterCanvas === 'function') bakeDyedMonsterCanvas({ baseId: sp, src, masuColors: col }, 256).then((c) => (c ? set(c) : plain())).catch(plain); else plain(); };
function MsxNt3Stage({ P }) {
  const { L, phase, opened, grade, calm, ext } = P; const lit = opened && grade !== 'miss'; const B = L.bg; const play = phase === 'zoom' || phase === 'play'; const up = (phase === 'shake' && ext === 'up') || phase === 'open'; const pan = up ? B.open : phase === 'shake' ? B.shake : play ? B.play : B.rest; const n = `nt3-${L.land ? 'yoko' : 'tate'}`; const px = (v) => `${Math.round(v * 10) / 10}px`; const W = L.W; const H = L.H;
  useEffect(() => { msxNt3Mon(P.run); msxNtPic('kin-big'); }, []);
  useEffect(() => { // 大筒から打ち上げる → カメラが空を見上げる
    if (phase !== 'shake' || calm) return undefined; const a = setTimeout(() => { P.setExt('up'); const s = msxNt3Sky.current; if (s) s.up({ k: 'none', x: L.big.x, y: L.big.y - L.big.s * 0.5 + (B.shake - B.open), R: 1, c: MSX_NT3_COL[P.c] }, L.oo.x, 0.95); if (P.fx.current) { P.fx.current.puff(L.oo.x, L.oo.y - L.oo.h * 0.92, L.oo.w); P.fx.current.spark(L.oo.x, L.oo.y - L.oo.h * 0.95, 30, '#ffb03a', 420); } }, 1150); return () => clearTimeout(a);
  }, [phase]);
  useEffect(() => { // 能力が伸びる間も、うしろの空で上がりつづける
    if (!opened || phase === 'open' || calm || grade === 'miss') return undefined; let i = 0; const f = () => { const s = msxNt3Sky.current; if (!s || document.hidden) return; const X = L.land ? [0.05, 0.62, 0.94, 0.80] : [0.10, 0.90, 0.62, 0.36]; const Y = L.land ? [0.20, 0.10, 0.22, 0.12] : [0.36, 0.20, 0.46, 0.13]; const K = ['botan', 'kiku', 'wa', 'kiku']; const C = ['p', 's', 'g', 'v']; s.up({ k: K[i % 4], x: W * X[i % 4], y: H * Y[i % 4], R: Math.min(W, H) * (P.big ? 0.20 : 0.15), c: MSX_NT3_COL[C[(i * 3) % 4]] }, undefined, 0.7); i += 1; }; const t = setInterval(f, P.big ? 950 : 1700); return () => clearInterval(t);
  }, [phase]);
  return <><MsxHnBack P={P} on={play} foot={L.foot.play} a={0.52} m={0.66} x={0.03}/><MsxHnBack P={P} on={phase === 'shake' && !up} foot={L.foot.shake} a={0.66} m={0.74}/><MsxHnBack P={P} on={up} foot={L.foot.open} a={0.56} m={0.66} x={0.04}/>
    <div className="n3-pan" style={{ height: px(B.h), transform: `translate3d(0,${pan}px,0)` }}>
      <img className="n3-bg" src={msxNt3Src(`${n}-${lit ? 1 : 0}`)} alt="" draggable={false} style={{ left: px(B.x), width: px(B.w), height: px(B.h) }} data-msx-nt-lit={lit ? 1 : 0}/>
      <MsxNt3Skies L={L} lite={P.lite} calm={calm}/>
    </div></>;
}
// ---- 遊び: 導火線の板 ----
function MsxNt3Round({ P, round, from, on }) {
  const { L, calm, lite, fx } = P; const A = MSX_NT3_PLAY; const Q = L.board; const C = Q.c; const cv = useRef(null); const bar = useRef(null); const st = useRef(null);
  const HD = C * 1.28; const y0 = HD + C * 0.20; const x0 = C * 0.20; const CW = Q.w; const CH = HD + Q.h + C * 0.80 + 2; // canvas の中の、板の左上(HD … 板の上の、筒の置き場)
  if (!st.current) { const G = msxNt3Make(P.run.s.id, round); const rot = from ? from.rot : G.rot; st.current = { G, rot: [...rot], ang: rot.map((r) => r * 90), t: from ? from.t : 0, mode: 'turn', flow: msxNt3Flow(G, rot), touched: !!from, sec: 0, burn: 0, sent: {}, smoke: [], ready: 0 }; }
  const G = st.current.G; const keep = () => { const q = st.current; P.keep({ hits: P.hits, r: q.rot.join(''), t: Math.round(q.t) }); };
  const [say, setSay] = useState('go');
  const fire = () => { const q = st.current; if (q.mode !== 'turn') return; q.mode = 'burn'; q.burn = 0; q.flow = msxNt3Flow(G, q.rot); keep(); P.se('fire'); setSay('burn'); };
  const live = useRef(false); live.current = on;
  useEffect(() => {
    const q = st.current; const el = cv.current; const cx = el.getContext('2d'); const dpr = Math.min(lite ? 1.5 : 2, window.devicePixelRatio || 1); el.width = Math.round(CW * dpr); el.height = Math.round(CH * dpr); let raf = 0; let last = performance.now(); let T = 0; Object.keys(MSX_NT3_ART).filter((k) => /^(d-|ita|tsutsu|hidane|tama)/.test(k)).forEach(msxNt3Pic); if (on) keep();
    const img = (n, x, y, w, h) => { const im = msxNt3Pic(n); if (im.naturalWidth) cx.drawImage(im, x, y, w, h); }; const cen = (i) => [x0 + (i % 4 + 0.5) * C, y0 + (Math.floor(i / 4) + 0.5) * C]; const step = calm ? 60 : A.step; const D = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    const piece = (i, ver) => { const [x, y] = cen(i); cx.save(); cx.translate(x, y); cx.rotate((q.ang[i] * Math.PI) / 180); img(`d-${G.k[i]}-${ver}`, -C / 2, -C / 2, C, C); cx.restore(); };
    const burnt = (i, u) => { // 火の入った向きから、u(0〜1)まで燃えた所だけを、燃えたあとの絵にする
      const [x, y] = cen(i); const a = q.flow.at[i]; const arms = msxNt3Arms(G.k[i], q.rot[i]); const h = C / 2 + 1; cx.save(); cx.beginPath();
      if (G.k[i] === 'l') { const o = arms.find((d) => d !== a.d); const [ex, ey] = D[a.d]; const [ox, oy] = D[o]; const px_ = x + (ex + ox) * C * 0.5; const py_ = y + (ey + oy) * C * 0.5; const s = Math.atan2(-oy, -ox); const e = Math.atan2(-ey, -ex); let d = e - s; while (d > Math.PI) d -= 6.28319; while (d < -Math.PI) d += 6.28319; cx.moveTo(px_, py_); cx.arc(px_, py_, C * 0.75, s, s + d * u, d < 0); cx.closePath(); }
      else arms.forEach((d) => { const [vx, vy] = D[d]; const inn = d === a.d; const f0 = inn ? 1 - Math.min(1, u * 2) : 0; const f1 = inn ? 1 : Math.max(0, u * 2 - 1); if (f1 <= f0) return; const w = C * 0.17; const ax = x + vx * h * f0; const ay = y + vy * h * f0; const bx = x + vx * h * f1; const by = y + vy * h * f1; cx.rect(Math.min(ax, bx) - (vx ? 0 : w), Math.min(ay, by) - (vy ? 0 : w), Math.abs(bx - ax) + (vx ? 0 : w * 2), Math.abs(by - ay) + (vy ? 0 : w * 2)); });
      cx.clip(); piece(i, 2); cx.restore();
    };
    const heads = (i, u) => { const [x, y] = cen(i); const a = q.flow.at[i]; const arms = msxNt3Arms(G.k[i], q.rot[i]); const h = C / 2; if (G.k[i] === 'l') { const o = arms.find((d) => d !== a.d); const px_ = x + (D[a.d][0] + D[o][0]) * h; const py_ = y + (D[a.d][1] + D[o][1]) * h; const s = Math.atan2(-D[o][1], -D[o][0]); const e = Math.atan2(-D[a.d][1], -D[a.d][0]); let d = e - s; while (d > Math.PI) d -= 6.28319; while (d < -Math.PI) d += 6.28319; return [[px_ + Math.cos(s + d * u) * h, py_ + Math.sin(s + d * u) * h]]; } if (u < 0.5) return [[x + D[a.d][0] * h * (1 - u * 2), y + D[a.d][1] * h * (1 - u * 2)]]; return arms.filter((d) => d !== a.d).map((d) => [x + D[d][0] * h * (u * 2 - 1), y + D[d][1] * h * (u * 2 - 1)]); };
    const sparkle = (x, y, z = 1) => { cx.globalCompositeOperation = 'lighter'; const s = C * 0.9 * z * (0.85 + 0.3 * Math.random()); cx.drawImage(msxXmGlow('#ffb03a'), x - s / 2, y - s / 2, s, s); cx.drawImage(msxXmGlow('#ffffff'), x - s * 0.2, y - s * 0.2, s * 0.4, s * 0.4); cx.strokeStyle = '#ffe9a0'; cx.lineWidth = 1.5; cx.beginPath(); for (let k = 0; k < 9; k++) { const a = Math.random() * 6.28; const r = C * (0.12 + 0.34 * Math.random()) * z; cx.moveTo(x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45); cx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } cx.stroke(); cx.globalCompositeOperation = 'source-over'; };
    const flame = (x, y, s) => { const w = Math.sin(T * 13) * 0.10 + Math.sin(T * 23) * 0.06; cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.75; cx.drawImage(msxXmGlow('#ff8a2a'), x - s * 1.5, y - s * 1.9, s * 3, s * 3); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; [['#ff7a1e', 1], ['#ffc83a', 0.68], ['#fffbe0', 0.36]].forEach(([c, k]) => { const h = s * 1.25 * k * (1 + 0.10 * Math.sin(T * 17)); const r = s * 0.36 * k; cx.fillStyle = c; cx.beginPath(); cx.moveTo(x + w * s * k, y - h); cx.bezierCurveTo(x + r * 0.7, y - h * 0.55, x + r * 1.25, y - h * 0.10, x, y); cx.bezierCurveTo(x - r * 1.25, y - h * 0.10, x - r * 0.7, y - h * 0.55, x + w * s * k, y - h); cx.fill(); }); };
    const stub = (x, ya, yb, ver) => { const im = msxNt3Pic(`d-i-${ver}`); if (!im.naturalWidth) return; const h = yb - ya; cx.drawImage(im, 107, 0, 42, (256 * h) / C, x - C * 0.082, ya, C * 0.164, h); }; // 板の外の、短い線
    const f = (now) => {
      raf = requestAnimationFrame(f); const stop = P.paused.current || !live.current; const dt = stop ? 0 : Math.min(50, Math.max(0, now - last)); last = now; T += Math.min(50, dt || 16) / 1000;
      if (q.mode === 'turn' && dt) { q.t += dt; if (Math.floor(q.t / 1000) !== q.sec) { q.sec = Math.floor(q.t / 1000); if (q.t < A.limit[round]) keep(); if (A.limit[round] - q.t < 5000) P.se('tick'); } if (Object.keys(q.flow.tubes).length === G.tubes.length) { q.ready += dt; if (q.ready > (calm ? 60 : 280)) fire(); } else if (q.t >= A.limit[round]) fire(); }
      if (q.mode === 'burn' && dt) {
        q.burn += dt; const b = q.burn / step - 1.4; const N = Object.keys(q.flow.tubes); const deep = Math.max(0, ...q.flow.at.map((a) => (a ? a.n + 1 : 0))); const order = N.sort((a, c) => q.flow.tubes[a] - q.flow.tubes[c] || a - c); let prev = -9;
        order.forEach((t, i) => { const go = Math.max(q.flow.tubes[t] + 0.6, prev + (calm ? 0.2 : 1.7)); prev = go; if (b >= go && !q.sent[t]) { q.sent[t] = q.burn; P.se('pon'); const X = Q.x + cen(Number(t))[0]; const top = Q.y - HD + C * 0.30; if (fx.current) { fx.current.puff(X, top, C * 0.8); fx.current.spark(X, top, 12, '#ffb03a', 240); } msxHnHop(P); const s = msxNt3Sky.current; const K = ['kiku', 'botan', 'wa', 'yanagi']; const c = MSX_NT3_COL[i === 0 ? P.c : ['v', 'g', 's', 'p'][(i + round) % 4]]; const cols = L.land ? [0.06, 0.20, 0.36, 0.50] : [0.13, 0.38, 0.62, 0.87]; const R = Math.min(L.W * 0.20, L.H * (L.land ? 0.20 : 0.115)); if (s) s.up({ k: K[(i + round) % 4], x: L.W * cols[t], y: L.H * (L.land ? 0.24 : L.low ? 0.20 : 0.165) + (t % 2) * R * 0.45, R: R * (1 + 0.12 * round), c }, L.land ? undefined : X, 0.72); setTimeout(() => P.se(`bang${1 + (i % 3)}`), calm ? 0 : 700); } });
        const end = order.length ? prev + (calm ? 1 : 5.6) : deep + 3; if (!order.length && b > deep && !q.fizz) { q.fizz = true; P.se('fizz'); const last_ = q.flow.at.findIndex((a) => a && a.n === deep - 1); const [x, y] = last_ >= 0 ? cen(last_) : [x0 + (G.src + 0.5) * C, y0 + 3 * C]; if (fx.current) fx.current.puff(Q.x + x, Q.y - HD + y, C); }
        if (b >= end) { q.mode = 'done'; P.judge(order.length === G.tubes.length ? 2 : order.length ? 1 : 0); }
      }
      q.rot.forEach((r, i) => { let d = r * 90 - (q.ang[i] % 360); if (d < -1) d += 360; q.ang[i] += Math.min(Math.abs(d), Math.max(0.5, Math.abs(d) * 0.30)) * Math.sign(d); });
      if (bar.current) { const k = Math.max(0, 1 - q.t / A.limit[round]); bar.current.style.transform = `scaleX(${q.mode === 'turn' ? k : 0})`; }
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, CW, CH); const b = q.mode === 'turn' ? -9 : q.mode === 'done' ? 99 : q.burn / step - 1.4; const flow = q.flow; const settle = (i) => Math.abs((q.rot[i] * 90 - q.ang[i]) % 360) < 12 || Math.abs((q.rot[i] * 90 - q.ang[i]) % 360) > 348;
      for (let i = 0; i < 12; i++) { const [x, y] = cen(i); img('ita', x - C / 2, y - C / 2, C, C); }
      const sx = x0 + (G.src + 0.5) * C; const sy = y0 + 3 * C; const hy = sy + C * 0.36; stub(sx, sy, hy, 1); if (b > -1.4) { cx.save(); cx.beginPath(); cx.rect(0, sy + (hy - sy) * Math.max(0, -b / 1.4), CW, C); cx.clip(); stub(sx, sy, hy, 2); cx.restore(); }
      G.tubes.forEach((t) => { const x = cen(t)[0]; const ok = flow.tubes[t] !== undefined; const u = ok ? b - flow.tubes[t] : -1; stub(x, y0 - C * 0.36, y0 + 0.5, ok ? 1 : 0); if (u > 0) { cx.save(); cx.beginPath(); cx.rect(0, y0 - C * 0.36 * Math.min(1, u / 0.6), CW, C * 0.36); cx.clip(); stub(x, y0 - C * 0.36, y0 + 0.5, 2); cx.restore(); } });
      for (let i = 0; i < 12; i++) { const a = flow.at[i]; const u = a ? b - a.n : -1; piece(i, u >= 1 ? 2 : a && settle(i) ? 1 : 0); if (u > 0 && u < 1) burnt(i, u); }
      G.tubes.forEach((t) => { const x = cen(t)[0]; const ok = flow.tubes[t] !== undefined; const out = q.sent[t]; const kick = out ? Math.max(0, 1 - (q.burn - out) / 180) : 0; const w = C * 0.62; const h = w * 1.476; const y = y0 - C * 0.24 - h + kick * C * 0.10; if (ok && q.mode === 'turn') { cx.globalAlpha = 0.55 + 0.25 * Math.sin(T * 7); cx.drawImage(msxXmGlow('#ffcf4a'), x - w, y - h * 0.10, w * 2, h * 1.2); cx.globalAlpha = 1; } if (!out) img(`tama-${P.c}`, x - w * 0.30, y - w * 0.18, w * 0.60, w * 0.60); if (out) img('tsutsu', x - w / 2, y, w, h); else { const im = msxNt3Pic('tsutsu'); if (im.naturalWidth) { cx.save(); cx.beginPath(); cx.rect(x - w, y, w * 2, h * 0.115); cx.ellipse(x, y + h * 0.115, w, 0.1, 0, 0, 6.3); cx.restore(); cx.save(); cx.beginPath(); cx.moveTo(x - w, y + h * 1.1); cx.lineTo(x - w, y + h * 0.13); cx.lineTo(x - w * 0.315, y + h * 0.13); cx.bezierCurveTo(x - w * 0.27, y + h * 0.222, x + w * 0.27, y + h * 0.222, x + w * 0.315, y + h * 0.13); cx.lineTo(x + w, y + h * 0.13); cx.lineTo(x + w, y + h * 1.1); cx.closePath(); cx.clip(); img('tsutsu', x - w / 2, y, w, h); cx.restore(); } } });
      const hw = C * 0.58; const tip = hy + C * 0.015; img('hidane', sx - hw / 2, tip - hw * 0.87 * 0.150, hw, hw * 0.87); if (b < -1.2) flame(sx, tip + C * 0.02, C * 0.26);
      if (q.mode === 'burn') { if (b > -1.4 && b < 0) sparkle(sx, sy + (hy - sy) * (-b / 1.4), 0.8); flow.at.forEach((a, i) => { if (a && b >= a.n && b < a.n + 1) heads(i, b - a.n).forEach(([x, y]) => sparkle(x, y)); }); G.tubes.forEach((t) => { const n = flow.tubes[t]; if (n !== undefined && b >= n && !q.sent[t]) sparkle(cen(t)[0], y0 - C * 0.36 * Math.min(1, (b - n) / 0.6), 0.8); }); }
      if (!q.touched && round === 0 && q.mode === 'turn' && !stop) { const i = q.hint === undefined ? (q.hint = Math.max(0, G.ok.findIndex((r, k) => k > 3 && r !== q.rot[k] && G.k[k] !== 'i'))) : q.hint; const [x, y] = cen(i); const a = T * 2.4; const r = C * 0.36; cx.strokeStyle = '#ffe04a'; cx.lineWidth = 4; cx.globalAlpha = 0.65 + 0.35 * Math.sin(T * 6); cx.beginPath(); cx.arc(x, y, r, a, a + 4.4); cx.stroke(); cx.fillStyle = '#ffe04a'; cx.save(); cx.translate(x + Math.cos(a + 4.4) * r, y + Math.sin(a + 4.4) * r); cx.rotate(a + 4.4); cx.beginPath(); cx.moveTo(-8, -2); cx.lineTo(8, -2); cx.lineTo(0, 11); cx.fill(); cx.restore(); cx.globalAlpha = 1; }
    };
    raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
  }, [on]);
  const turn = (i) => { const q = st.current; if (q.mode !== 'turn' || P.paused.current || !live.current) return; q.touched = true; q.rot[i] = (q.rot[i] + 1) % 4; const was = q.flow; q.flow = msxNt3Flow(G, q.rot); q.ready = 0; keep(); const n = (o) => Object.keys(o.tubes).length; const m = (o) => o.at.filter(Boolean).length; P.se(n(q.flow) > n(was) ? `tube${Math.min(4, n(q.flow))}` : m(q.flow) > m(was) ? 'link' : 'kaku'); try { if (navigator.vibrate && !calm) navigator.vibrate(n(q.flow) > n(was) ? 14 : 5); } catch (_) { /* ふるえない端末 */ } };
  const px = (v) => `${Math.round(v * 10) / 10}px`; const T = { go: '板をたたいて回し、線を筒までつなごう', burn: '点火！' }[say];
  return <><canvas ref={cv} className="n3-cv" style={{ left: 0, top: px(-HD), width: px(CW), height: px(CH) }} aria-hidden="true"/>
    {on ? Array.from({ length: 12 }, (_, i) => <button key={i} type="button" className="n3-cell" aria-label={`${Math.floor(i / 4) + 1}段目の${(i % 4) + 1}番の板を回す`} style={{ left: px(C * 0.2 + (i % 4) * C), top: px(C * 0.2 + Math.floor(i / 4) * C), width: px(C), height: px(C) }} onPointerDown={(e) => { if (e.cancelable) e.preventDefault(); turn(i); }} onClick={(e) => { e.stopPropagation(); if (e.detail === 0) turn(i); }} data-msx-season-fuse={i} ref={i ? undefined : (x) => { if (x) x.__msx = { st, G, round }; }}/>) : null}
    {on ? <button type="button" className="n3-cell" aria-label="すぐに火をつける" style={{ left: px(C * 0.2 + (G.src + 0.08) * C), top: px(C * 3.42), width: px(C * 0.84), height: px(C * 0.76) }} onClick={(e) => { e.stopPropagation(); fire(); }} data-msx-season-fire/> : null}
    {on ? <div className="xm-cnt h3-cnt n2-cnt n3-cnt" style={L.land ? { left: px(L.W * 0.36 - Q.x), width: px(L.W * 0.64 - 6), top: px(4 - Q.y) } : { left: px(-Q.x), width: px(L.W), top: px(10 - Q.y) }}><span className={say === 'burn' ? 'go' : ''}>{T}</span><div><em>{[0, 1, 2].map((k) => <img key={k} className={P.hits[k] === 2 ? 'g' : P.hits[k] === 1 ? 'n' : 'x'} src={msxNtSrc(P.hits[k] ? 'goal-on' : 'goal-off')} alt="" draggable={false}/>)}</em><u>{round + 1}回目</u><i className="sea-bar"><u ref={bar}/></i></div></div> : null}</>;
}
function MsxNt3Board({ P }) { const from = useRef(P.hits.length); const was = useRef(undefined); if (was.current === undefined) was.current = msxNt3Saved(P.saved); const round = Math.min(2, P.hold !== null ? P.hits.length - 1 : P.hits.length); const Q = P.L.board; const px = (v) => `${Math.round(v * 10) / 10}px`; return <div className="n3-board" style={{ left: px(Q.x), top: px(Q.y), width: px(Q.w), height: px(Q.h) }}><img src={msxNt3Src('waku')} alt="" draggable={false}/><MsxNt3Round key={round} P={P} round={round} from={round === from.current ? was.current : null} on={P.phase === 'play'}/></div>; }
function MsxNt3Main({ P }) {
  const { L, phase, c, opened } = P; const px = (v) => `${Math.round(v * 10) / 10}px`; if (phase === 'in') return null; const O = L.oo; const Q = L.board; const up = P.ext === 'up';
  return <>
    {['a', 'b', 'c'].map((k, i) => { if (['play', 'shake'].includes(phase) || opened) return null; const B = L.box[i]; const mine = k === c; const go = mine && phase === 'zoom'; const T = go ? { x: Q.x + Q.w / 2, y: Q.y + Q.c * 0.2, s: Q.c * 0.42 } : B;
      return <div key={k} className={`xm-box hn-pl${go ? ' go n3-in' : ''}${c && !mine ? ' away' : ''}`} style={{ width: px(B.s), height: px(B.s), transform: `translate3d(${px(T.x - B.s / 2)},${px(T.y - B.s)},0) scale(${(T.s / B.s).toFixed(3)})`, '--d': `${i * 210}ms` }}>
        {phase === 'pick' ? <button type="button" className="hit" aria-label={P.label(k)} onClick={(e) => { e.stopPropagation(); P.choose(k); }} data-msx-season-box={k}/> : null}
        <div className="in"><i className="sd"/><img src={msxNt3Src(`tama-${k}`)} alt="" draggable={false}/></div></div>; })}
    {phase === 'zoom' || phase === 'play' ? <MsxNt3Board P={P}/> : null}
    {phase === 'shake' ? <div className={`n3-oo${up ? ' up' : ''}`} style={{ left: px(O.x - O.w / 2), top: px(O.y - O.h), width: px(O.w), height: px(O.h), '--go': px(L.H * 0.5) }}><i className="sd"/><img src={msxNt3Src('oozutsu')} alt="" draggable={false}/><img className="tm" src={msxNt3Src(`tama-${c}`)} alt="" draggable={false}/><img src={msxNt3Src('oozutsu-f')} alt="" draggable={false}/><i className="fi"/>{up ? <i className="fl"/> : null}</div> : null}
  </>;
}
// 見せ場の順番(大玉が開いてからの秒)。大成功 = 連発 → 金魚の形 → 光の滝 → 育てているモンスターの形
const msxNt3Show = ({ L, c, grade, big, calm }) => {
  const s = msxNt3Sky.current; if (!s) return; const W = L.W; const H = L.H; const X = L.big.x; const Y = L.big.y - L.big.s * 0.5; const U = L.land ? H * 0.40 : W * 0.46; const C = MSX_NT3_COL; const l = L.land; const dx = l ? W * 0.21 : W * 0.29; s.clear();
  s.burst({ k: 'kiku', x: X, y: Y, R: U * (big ? 1.06 : grade === 'good' ? 0.92 : 0.56), c: C[c] }); if (grade === 'miss') return; s.burst({ k: 'wa', x: X, y: Y, R: U * 0.62, c: C.g, at: 0.10 });
  s.up({ k: 'botan', x: X - dx, y: Y - U * 0.28, R: U * 0.50, c: C.v, at: 0.10 }, undefined, 0.62); s.up({ k: 'botan', x: X + dx, y: Y - U * 0.05, R: U * 0.50, c: C.s, at: 0.36 }, undefined, 0.62);
  if (!big) { s.up({ k: 'yanagi', x: X, y: Y - U * 0.20, R: U * 0.85, c: C.g, at: 0.85 }, undefined, 0.6); return; }
  const kin = msxNtPic('kin-big'); const fish = kin.naturalWidth ? msxNt3Kata(kin, 34) : null; [[-1, 0.06, 1.05], [1, -0.20, 1.32]].forEach(([d, y, at], i) => s.up(fish ? { k: 'kata', pts: fish, x: X + dx * 0.86 * d, y: Y + U * y, R: U * 0.42, D: 2.0, at } : { k: 'kiku', x: X + dx * d, y: Y + U * y, R: U * 0.5, c: C[i ? 'p' : 'a'], at }, undefined, 0.55));
  s.up({ k: 'sen', x: X, y: Y - U * 0.15, R: U * 1.0, c: C.g, at: 2.05 }, undefined, 0.5); s.up({ k: 'yanagi', x: X - dx * 0.7, y: Y - U * 0.5, R: U * 0.8, D: 2.1, c: C.g, at: 1.95 }, undefined, 0.5); s.up({ k: 'yanagi', x: X + dx * 0.7, y: Y - U * 0.5, R: U * 0.8, D: 2.1, c: C.g, at: 2.15 }, undefined, 0.5);
  s.up(msxNt3MonBox.pts ? { k: 'kata', pts: msxNt3MonBox.pts, x: X, y: Y + U * (l ? -0.14 : 0.02), R: U * (l ? 0.74 : 0.86), at: 3.05 } : { k: 'kiku', x: X, y: Y, R: U * 1.15, c: C[c], at: 3.05 }, undefined, 0.85); [[-1, 0.55, 4.15, 'p'], [1, 0.62, 4.40, 'b'], [-1, -0.75, 4.75, 'c'], [1, -0.70, 4.95, 'a']].forEach(([d, y, at, k]) => s.up({ k: 'kiku', x: X + dx * 1.35 * d, y: Y + U * y, R: U * 0.34, c: C[k], at }, undefined, 0.45)); if (!calm) setTimeout(() => { const q = msxNt3Sky.current; if (q === s) q.fall(9); }, 1500);
};
MSX_SEASON_DEFS.nt3 = {
  title: '花火の夜', bgm: 'playNatsu', season: 'summer', cls: 'hn nt nt2 nt3', src: msxNt3Src, se: (n) => `audio/se-nt-${{ shake: 'shake3', open: 'open3', 'open-s': 'open3-s' }[n] || n}.mp3`, ses: ['in', 'drop', 'pick', 'kaku', 'link', 'tube1', 'tube2', 'tube3', 'tube4', 'fire', 'pon', 'bang1', 'bang2', 'bang3', 'fizz', 'tick', 'hit1', 'hit2', 'hit3', 'good', 'off', 'shake3', 'open3', 'open3-s', 'stat1', 'stat2', 'keep'], layout: msxNt3Layout, shakeMs: 2100, endMs: 1500, openMs: 6000, gold: '#ffd84a',
  art: (land) => [...Object.entries(MSX_NT3_ART).filter(([k]) => !k.startsWith(land ? 'nt3-tate' : 'nt3-yoko')).map(([, u]) => u), msxNtSrc('kin-big'), ...Object.entries(MSX_XM_ART).filter(([k]) => /^(toy|w|goal)-/.test(k)).map(([, u]) => u), MSX_MEMO_LOOK.natsu3.art],
  onDrop: (f, b) => f.puff(b.x, b.y - 6, b.s * 0.8),
  onOpen: (P) => { msxNt3Show(P); if (P.fx.current && P.grade !== 'miss') P.fx.current.spark(P.L.big.x, P.L.big.y - P.L.big.s * 0.5, 26, '#ffffff', 520); },
  Stage: MsxNt3Stage, Main: MsxNt3Main,
  css: `${MSX_SEASON_DEFS.nt2.css}
.msx-xm.nt3{background:#0a1650}.msx-xm.nt3 .xm-ray{display:none}.msx-xm.nt3 .xm-flash{background:radial-gradient(circle at 50% 34%,#fff 0,#fff3c8 22%,#ffd98a00 72%)}
.msx-xm.nt3:is(.p-zoom,.p-play,.p-shake) .xm-dim{opacity:0}.msx-xm.nt3.p-open .xm-dim{opacity:0}.msx-xm.nt3.p-shake .xm-cam{transform:none}
.msx-xm.nt3 .n3-pan{position:absolute;left:0;top:0;width:100%;will-change:transform;transition:transform .85s cubic-bezier(.35,.05,.2,1)}.msx-xm.nt3 .n3-bg{position:absolute;top:0;max-width:none}.msx-xm.nt3 .n3-sky{position:absolute;left:0;top:0}
.msx-xm.nt3 .xm-who{transition:translate .85s cubic-bezier(.35,.05,.2,1),scale .85s cubic-bezier(.35,.05,.2,1)}.msx-xm.nt3 .sd{background:radial-gradient(#180a20b0,#180a2000 70%)}
.msx-xm.nt3 .n3-board{position:absolute;z-index:4;filter:drop-shadow(0 6px 6px #0a061499);animation:ntPool .6s cubic-bezier(.3,1.15,.45,1) both}.msx-xm.nt3 .n3-board>img{position:absolute;inset:0;width:100%;height:100%}.msx-xm.nt3 .n3-cv{position:absolute;pointer-events:none}
.msx-xm.nt3 .n3-cell{position:absolute;margin:0;padding:0;background:none;border:0;box-shadow:none;min-height:0;min-width:0;border-radius:8px;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent}
.msx-xm.nt3 .n3-in{z-index:3}.msx-xm.nt3 .n3-in .in{animation:n3In .62s ease-in both}@keyframes n3In{70%{opacity:1}100%{opacity:0}}
.msx-xm.nt3 .n3-cnt span{text-shadow:2px 0 0 #1a1460,-2px 0 0 #1a1460,0 2px 0 #1a1460,0 -2px 0 #1a1460,1.4px 1.4px 0 #1a1460,-1.4px 1.4px 0 #1a1460,1.4px -1.4px 0 #1a1460,-1.4px -1.4px 0 #1a1460,0 0 8px #1a1460}.msx-xm.nt3 .n3-cnt>div{background:#140e4ad9}.msx-xm.nt3 .n3-cnt .sea-bar{width:120px;height:10px;background:#2b2a7c}.msx-xm.nt3 .n3-cnt .sea-bar u{font-size:0}
.msx-xm.nt3.low:not(.land) .n3-cnt span{font-size:15px}.msx-xm.nt3.land .n3-cnt .sea-bar{flex:none;width:clamp(36px,10vw,84px)}.msx-xm.nt3.land .n3-cnt{gap:8px;justify-content:flex-end}.msx-xm.nt3.land .n3-cnt span{font-size:clamp(11px,1.75vw,15px)}.msx-xm.nt3.land .n3-cnt em img{width:clamp(18px,3vw,26px);height:clamp(18px,3vw,26px)}.msx-xm.nt3.land .n3-cnt u{font-size:clamp(11px,1.7vw,14px)}
/* 形の花火が開く前に、「大成功」の字は空をゆずる */.msx-xm.nt3.big .xm-stamp{animation:xmStamp .6s .28s cubic-bezier(.2,1.4,.4,1) both,n3Bye .5s 3.1s ease-in forwards}@keyframes n3Bye{to{opacity:0;scale:.8;translate:0 -30px}}
.msx-xm.nt3 .n3-oo{position:absolute;z-index:5;transform-origin:50% 100%;animation:ntPool .45s cubic-bezier(.3,1.15,.45,1) both}.msx-xm.nt3 .n3-oo>img{position:absolute;inset:0;width:100%;height:100%}.msx-xm.nt3 .n3-oo>img.tm{inset:auto;left:28%;width:44%;height:auto;aspect-ratio:1;top:-10%;animation:n3Tm .75s .28s cubic-bezier(.5,0,.8,.7) both}@keyframes n3Tm{0%{transform:translateY(-210%) rotate(-20deg)}72%{transform:none}84%{transform:translateY(8%)}100%{transform:translateY(74%)}}
.msx-xm.nt3 .n3-oo .fi{position:absolute;left:50%;top:0;width:60%;aspect-ratio:1;margin:-14% 0 0 -30%;border-radius:50%;opacity:0;background:radial-gradient(circle,#fff6d0 0,#ffb03acc 28%,#ff7a1e00 66%);animation:n3Fi .4s .86s ease-in both}@keyframes n3Fi{to{opacity:1;transform:scale(1.25)}}
.msx-xm.nt3 .n3-oo.up{animation:n3Go .85s cubic-bezier(.35,.05,.2,1) both}@keyframes n3Go{0%{transform:scale(1.10,.86)}16%{transform:scale(.97,1.05)}28%{transform:none}100%{transform:translateY(var(--go))}}.msx-xm.nt3 .n3-oo.up .tm{display:none}.msx-xm.nt3 .n3-oo.up .fi{animation:xmFlash .5s ease-out both}
.msx-xm.nt3 .n3-oo .fl{position:absolute;left:30%;right:30%;bottom:88%;height:120%;transform-origin:50% 100%;background:linear-gradient(0deg,#fff6c4,#ffc04aaa 40%,#ff8a2a00);-webkit-mask-image:linear-gradient(90deg,#0000,#000 34% 66%,#0000);mask-image:linear-gradient(90deg,#0000,#000 34% 66%,#0000);animation:n3Fl .55s ease-out both}@keyframes n3Fl{0%{transform:scale(.6,.2);opacity:1}40%{transform:scale(1.2,1);opacity:1}100%{transform:scale(1.5,1.1);opacity:0}}
`,
};
