// 演出: カードのパックの見せ場で、円盤石に光が満ち、割れ目から漏れ、砕け散るところ(87-card-pack-stone.jsx の見せ場から呼ぶ。
//   2026-12-22 社長「円盤石が割れるときに色のエフェクトがしょぼかった」→ 色の帯と切り抜きの板をやめて、1枚の画布に光として描く)
// ・円盤はゲームの絵のまま。溝(竜の紋)の場所は、その絵の暗い所を読んで求める(別の絵は足さない)
// ・割れ目と破片は同じ線から作る。光が漏れていた割れ目のとおりに割れる
// ・時刻だけで形が決まる(乱数は種つき)。見せ場が終わったら毎コマの仕事も画布も無くなる
// ・動きを減らす設定・演出を短くしている時は、ここは使わない(呼ぶ側が出さない)
const CPB_TAU = Math.PI * 2;
const CPB_DISC = 'images/home-refresh/ui/disc-full.webp';
// 割れる段の時刻(溜めの始まりから・ミリ秒)。音(se-pk-*-charge)のひびの時刻と同じ
const CPB_PLAN = Object.freeze({
  kira: Object.freeze({ charge: 1250, steps: Object.freeze([640, 1010, 1090]), hits: Object.freeze([1010]), scale: Object.freeze([[0, 0.7], [420, 1], [1000, 1.08], [1080, 1.34], [1250, 1.38]]), shards: 1, sparks: 80, motes: 26, life: 1500 }),
  alt: Object.freeze({ charge: 2300, steps: Object.freeze([760, 1330, 1900]), hits: Object.freeze([760, 1330, 1900]), scale: Object.freeze([[0, 0.6], [420, 0.92], [750, 0.96], [840, 1.12], [1320, 1.16], [1410, 1.4], [1890, 1.46], [1990, 1.82], [2300, 1.88]]), shards: 1.15, sparks: 130, motes: 44, life: 2400 }),
});
const cpbRand = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const cpbClamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const cpbSmooth = (a, b, v) => { const k = cpbClamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const cpbCanvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const cpbCurve = (list, t) => { for (let i = 1; i < list.length; i++) if (t < list[i][0]) { const [a, x] = list[i - 1], [b, y] = list[i]; return x + (y - x) * cpbSmooth(a, b, t); } return list[list.length - 1][1]; };
// 色。キラは金の濃淡、レアキラは切れ目なく移る虹(角度 0〜1 → [赤, 緑, 青])
const CPB_HUES = Object.freeze({
  kira: Object.freeze([[255, 190, 60], [255, 226, 130], [255, 168, 36], [255, 208, 92]]),
  alt: Object.freeze([[255, 84, 120], [255, 150, 70], [255, 222, 84], [104, 240, 150], [70, 214, 255], [104, 136, 255], [198, 110, 255], [255, 96, 206]]),
});
const cpbHue = (tone, at) => { const l = CPB_HUES[tone], x = (((at % 1) + 1) % 1) * l.length, i = Math.floor(x) % l.length, k = x - Math.floor(x), a = l[i], b = l[(i + 1) % l.length]; return [0, 1, 2].map((c) => Math.round(a[c] + (b[c] - a[c]) * k)); };
const cpbCss = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// ---- 割れ方。真ん中から走る9本の割れ目と、それをつなぐ横の割れ目。同じ点から破片(27個)も作る(円盤の半径 = 1) ----
const cpbShape = () => {
  const rnd = cpbRand(77), N = 9, K = 12, hub = [0.05, -0.06];
  const rays = Array.from({ length: N }, (_, i) => {
    const base = (i / N) * CPB_TAU + (rnd() - 0.5) * 0.36; let bend = 0;
    return Array.from({ length: K + 1 }, (_, k) => { const r = k / K; if (k) bend += (rnd() - 0.5) * 0.34 / (0.5 + r * 2.2); return [Math.cos(base + bend) * r * 1.02 + hub[0] * (1 - r), Math.sin(base + bend) * r * 1.02 + hub[1] * (1 - r)]; });
  });
  const cracks = [], shards = [];
  const add = (pts, step, width, late = 0) => { let len = 0; const at = pts.map((p, i) => { if (i) len += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); return len; }); cracks.push({ pts, at, len, step, late, w: pts.map((_, i) => width * (0.3 + rnd() * 1.5) * (1 - 0.72 * (i / (pts.length - 1)))) }); };
  const twig = (from, angle, step) => { const n = 3 + Math.floor(rnd() * 2), pts = [from]; let a = angle, p = from; for (let i = 0; i < n; i++) { a += (rnd() - 0.5) * 0.9; const d = 0.045 + rnd() * 0.055; p = [p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d]; pts.push(p); } add(pts, step, 0.0055, 90 + rnd() * 90); };
  rays.forEach((r, i) => { const step = [0, 1, 2, 0, 2, 1, 0, 2, 1][i]; add(r, step, 0.011 + rnd() * 0.009); [2, 4, 6, 7, 9].forEach((k) => { if (rnd() < 0.78) twig(r[k], Math.atan2(r[k][1], r[k][0]) + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.6), Math.min(2, step + (k > 6 ? 1 : 0))); }); });
  const across = (a, b) => { const mid = [0.22, 0.45, 0.62, 0.82].map((q) => { const x = a[0] + (b[0] - a[0]) * q, y = a[1] + (b[1] - a[1]) * q, s = 1 + (rnd() - 0.5) * 0.17; return [x * s, y * s]; }); return [a, ...mid, b]; };
  for (let i = 0; i < N; i++) {
    const L = rays[i], R = rays[(i + 1) % N], l1 = 3 + Math.floor(rnd() * 3), r1 = 3 + Math.floor(rnd() * 3), l2 = 7 + Math.floor(rnd() * 3), r2 = 7 + Math.floor(rnd() * 3);
    const c1 = across(L[l1], R[r1]), c2 = across(L[l2], R[r2]); add(c1, 1, 0.009, 110); add(c2, 2, 0.009, 110);
    const a0 = Math.atan2(L[K][1], L[K][0]); let a1 = Math.atan2(R[K][1], R[K][0]); if (a1 < a0) a1 += CPB_TAU;
    const arc = Array.from({ length: 5 }, (_, k) => { const a = a0 + (a1 - a0) * k / 4; return [Math.cos(a) * 1.03, Math.sin(a) * 1.03]; });
    shards.push([...L.slice(0, l1 + 1), ...c1.slice(1), ...R.slice(1, r1).reverse()], [...c1, ...R.slice(r1 + 1, r2 + 1), ...c2.slice(0, -1).reverse(), ...L.slice(l1 + 1, l2).reverse()], [...c2, ...R.slice(r2 + 1, K), ...arc.slice().reverse(), ...L.slice(l2 + 1, K).reverse()]);
  }
  return { cracks, shards };
};

// 円盤の向き: 最初の割れ目までに2回り弱回って止まり、割れるたびに少しずれる
const cpbTurn = (plan, t) => { const k = cpbClamp(t / (plan.steps[0] - 40)); return -(1 - k * k * (3 - 2 * k)) * CPB_TAU * 1.75 + plan.hits.reduce((q, hit, i) => q + (i % 2 ? -1 : 1) * 0.07 * cpbSmooth(0, 90, t - hit), 0); };
// 円盤の動き(大きさ・向き・震え)を 25 ミリ秒ごとに先に決めておく
const cpbPoses = (tone) => {
  const plan = CPB_PLAN[tone], top = plan.scale[plan.scale.length - 1][1];
  return Array.from({ length: Math.round(plan.charge / 25) + 1 }, (_, i) => { const t = i * 25, last = plan.hits.filter((q) => t >= q).pop(), kick = last === undefined ? 0 : Math.exp(-(t - last) / 130), jig = (0.4 + cpbSmooth(plan.steps[0] - 380, plan.charge, t) * 2.6 + kick * 5) * cpbSmooth(300, 800, t);
    return { opacity: cpbSmooth(0, 260, t), transform: `translate(${(Math.sin(t * 0.13) * jig).toFixed(2)}px,${(Math.cos(t * 0.171) * jig).toFixed(2)}px) rotate(${cpbTurn(plan, t).toFixed(4)}rad) scale(${(cpbCurve(plan.scale, t) / top).toFixed(4)})` }; });
};
// ---- 使う絵を先に作っておく(1回だけ。同じ会話の間は使い回す) ----
let cpbImg = null, cpbKit = null;
const cpbLoad = () => { if (!cpbImg) { cpbImg = new Image(); cpbImg.decoding = 'async'; cpbImg.src = CPB_DISC; } return cpbImg; };
const cpbDot = (size, stops) => { const c = cpbCanvas(size), x = c.getContext('2d'), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); stops.forEach(([at, col]) => g.addColorStop(at, col)); x.fillStyle = g; x.fillRect(0, 0, size, size); return c; };
// 円盤の絵の、内側の暗い所 = 彫りの溝。縁の影(半径 0.8 より外)は入れない
const cpbGroove = (img, size) => {
  const c = cpbCanvas(size), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, size, size);
  const d = x.getImageData(0, 0, size, size), p = d.data;
  for (let i = 0, n = size * size; i < n; i++) { const q = i * 4, r = Math.hypot((i % size) / size - 0.49, Math.floor(i / size) / size - 0.475) * 2, lum = p[q] * 0.3 + p[q + 1] * 0.59 + p[q + 2] * 0.11; p[q + 3] = r > 0.8 ? 0 : Math.round(255 * (1 - cpbSmooth(66, 116, lum)) * (1 - cpbSmooth(0.74, 0.8, r))); p[q] = p[q + 1] = p[q + 2] = 255; }
  x.putImageData(d, 0, 0); return c;
};
const cpbWheel = (tone, size) => { const c = cpbCanvas(size), x = c.getContext('2d'), d = x.createImageData(size, size); for (let i = 0; i < size * size; i++) { const px = (i % size) - size / 2, py = Math.floor(i / size) - size / 2, r = Math.hypot(px, py) / size, h = cpbHue(tone, Math.atan2(py, px) / CPB_TAU + r * 0.55); d.data.set([h[0], h[1], h[2], 255], i * 4); } x.putImageData(d, 0, 0); return c; };
// 光の筋の濃淡(回すと、漏れる光がゆらいで回る)
const cpbBeams = (size) => { const c = cpbCanvas(size), x = c.getContext('2d'), d = x.createImageData(size, size); for (let i = 0; i < size * size; i++) { const px = (i % size) - size / 2, py = Math.floor(i / size) - size / 2, a = Math.atan2(py, px), v = 0.58 + 0.24 * Math.sin(a * 7 + 1) + 0.2 * Math.sin(a * 13 + 4) + 0.14 * Math.sin(a * 23); d.data[i * 4 + 3] = Math.round(255 * cpbClamp(v) * (1 - cpbSmooth(0.2, 0.325, Math.hypot(px, py) / size))); } x.putImageData(d, 0, 0); return c; };
// 衝撃の輪。レアキラは、内から外へ色が移る(光が分かれたように)
const cpbRing = (tone, size) => { const c = cpbCanvas(size), x = c.getContext('2d'), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2), at = (q, h, a) => g.addColorStop(q, cpbCss(h, a));
  if (tone === 'alt') { at(0.6, [255, 90, 140], 0); at(0.72, [255, 110, 120], 0.35); at(0.79, [255, 214, 90], 0.6); at(0.85, [130, 255, 180], 0.75); at(0.9, [255, 255, 255], 1); at(0.94, [90, 190, 255], 0.8); at(0.98, [180, 110, 255], 0.3); at(1, [180, 110, 255], 0); } else { at(0.62, [255, 160, 30], 0); at(0.82, [255, 176, 48], 0.4); at(0.92, [255, 246, 214], 1); at(0.97, [255, 196, 70], 0.6); at(1, [255, 170, 40], 0); }
  x.fillStyle = g; x.fillRect(0, 0, size, size); return c; };
const cpbTrace = (x, pts, m, ox, oy) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0] * m + ox, p[1] * m + oy) : x.moveTo(p[0] * m + ox, p[1] * m + oy))); x.closePath(); };
// 破片の絵。素の石に、光に照らされた面を重ねる。割れた断面(内側の縁)がいちばん明るい
const cpbShardArt = (img, pts, tone, R) => {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, pad = 0.05, thick = 0.055;
  const w = Math.max(...xs) - Math.min(...xs) + pad * 2, h = Math.max(...ys) - Math.min(...ys) + pad * 2 + thick, a = cpbCanvas(w * R, h * R), b = cpbCanvas(w * R, h * R), x = a.getContext('2d'), y = b.getContext('2d');
  const ox = (w / 2 - cx) * R, oy = ((h - thick) / 2 - cy) * R, hue = cpbHue(tone, Math.atan2(cy, cx) / CPB_TAU + 0.1), far = Math.hypot(cx, cy);
  // 厚み(下へずらした同じ形)。割れた面なので、石の色より暗く、光の色を少し含む
  x.fillStyle = `rgb(${Math.round(52 + hue[0] * 0.2)},${Math.round(36 + hue[1] * 0.16)},${Math.round(28 + hue[2] * 0.16)})`; for (let k = 4; k > 0; k--) { cpbTrace(x, pts, R, ox, oy + thick * R * k / 4); x.fill(); }
  x.save(); cpbTrace(x, pts, R, ox, oy); x.clip(); x.drawImage(img, ox - R, oy - R, R * 2, R * 2); x.restore();
  // 照らされた面: 爆発の中心に近い側から色がかぶり、縁が白く光る
  const g = y.createRadialGradient(ox, oy, Math.max(0, far - 0.3) * R, ox, oy, (far + 0.42) * R); g.addColorStop(0, cpbCss(hue, 0.5)); g.addColorStop(0.45, cpbCss(hue, 0.24)); g.addColorStop(1, cpbCss(hue, 0.04));
  cpbTrace(y, pts, R, ox, oy + thick * R); y.lineJoin = 'round'; y.fillStyle = y.strokeStyle = cpbCss(hue, 0.7); y.lineWidth = R * 0.012; y.fill(); y.stroke(); cpbTrace(y, pts, R, ox, oy); y.globalCompositeOperation = 'destination-out'; y.fill(); y.globalCompositeOperation = 'source-over'; y.fillStyle = g; y.fill();
  y.lineJoin = 'round'; y.strokeStyle = cpbCss(hue, 0.6); y.lineWidth = R * 0.03; y.stroke(); y.strokeStyle = 'rgba(255,255,255,.7)'; y.lineWidth = R * 0.008; y.stroke();
  // 光の強さを3段で先に混ぜておく(飛んでいる間は1枚描くだけで済む)
  const lit = [0.2, 0.55, 1].map((k) => { const c = cpbCanvas(a.width, a.height), z = c.getContext('2d'); z.drawImage(a, 0, 0); z.globalCompositeOperation = 'lighter'; z.globalAlpha = k; z.drawImage(b, 0, 0); return c; });
  return { lit, cx, cy, w, h, far, angle: Math.atan2(cy, cx) };
};
// 1つの仕事を小さく分ける: call するたびに1つ進み、済んだら null を返す
const cpbPrepare = (tone) => {
  const img = cpbLoad(); if (!img.complete || !img.naturalWidth) return null;
  if (!cpbKit) cpbKit = { shape: cpbShape(), tones: {} };
  if (!cpbKit.groove) { try { cpbKit.groove = cpbGroove(img, 320); } catch (e) { cpbKit.groove = cpbCanvas(8); } cpbKit.beams = cpbBeams(128); cpbKit.soft = cpbDot(64, [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,.62)'], [0.55, 'rgba(255,255,255,.2)'], [1, 'rgba(255,255,255,0)']]); return false; }
  const T = cpbKit.tones[tone] || (cpbKit.tones[tone] = { shards: [] });
  if (!T.wheel) { T.poses = cpbPoses(tone); T.wheel = cpbWheel(tone, 160); T.ring = cpbRing(tone, 256); T.dots = Array.from({ length: tone === 'alt' ? 12 : 4 }, (_, i, n = tone === 'alt' ? 12 : 4) => { const h = cpbHue(tone, i / n); return cpbDot(64, [[0, 'rgba(255,255,255,1)'], [0.14, cpbCss(h.map((v) => Math.round(v * 0.4 + 153)), 0.95)], [0.36, cpbCss(h, 0.5)], [1, cpbCss(h, 0)]]); }); T.fog = Array.from({ length: tone === 'alt' ? 8 : 3 }, (_, i, n = tone === 'alt' ? 8 : 3) => cpbDot(64, [[0, cpbCss(cpbHue(tone, i / n), 0.8)], [0.45, cpbCss(cpbHue(tone, i / n), 0.34)], [1, cpbCss(cpbHue(tone, i / n), 0)]])); return false; }
  if (T.shards.length < cpbKit.shape.shards.length) { for (let k = 0; k < 3 && T.shards.length < cpbKit.shape.shards.length; k++) T.shards.push(cpbShardArt(img, cpbKit.shape.shards[T.shards.length], tone, 190)); return false; }
  return T;
};
// 袋を眺めている間に少しずつ作る(切った後も続ける。見せ場の始まりで詰まらせない)。止める関数を返す
const cardPackBurstWarm = (tones) => { let on = true, i = 0, id = 0; const step = () => { if (!on || i >= tones.length) return; if (cpbPrepare(tones[i])) i++; id = setTimeout(step, 40); }; cpbLoad(); id = setTimeout(step, 500); return () => { on = false; clearTimeout(id); }; };
const cardPackBurstFree = () => { cpbKit = null; };

// ---- 描く所の分け方(塗る面を小さくするため) ----
//   1コマに触る画布の枚数がそのまま重さになるので、動かす所・変わった所だけを描く
//   円盤 … 絵のまま1枚。大きさ・向き・震えは先に全部決めて、画面側の動き(animate)に任せる / 割れ目の芯 … 円盤に重ねた画布。割れ目が伸びる間だけ描く / 溝の光 … 円盤に重ねた 320 の画布 / 漏れる光 … 円盤の2倍に広げた 160 の画布
//   前 … 破片・小石・火の粉(細かい物だけ) / 前の光 … 白飛びと衝撃の輪(3分の1の粗さ) / 後ろ … 色の霧(5分の1の粗さ)
const CPB_GLOW = 1 / 3, CPB_SOFT = 0.2;
const cpbClear = (c) => { const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, c.width, c.height); return x; };
const cpbTint = (x, wheel, size, turn) => { x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 1; x.translate(size / 2, size / 2); x.rotate(turn); x.drawImage(wheel, -size * 0.75, -size * 0.75, size * 1.5, size * 1.5); x.setTransform(1, 0, 0, 1, 0, 0); };
// 割れ目を、太さの不ぞろいな帯として描く。t … 溜めの始まりからの時刻
const cpbDrawCracks = (x, cracks, steps, t, m, fat) => {
  x.beginPath();
  cracks.forEach((c) => {
    const s0 = steps[c.step] + c.late; if (t < s0) return;
    const more = c.step === 0 ? steps[1] : 0, grow = more ? 0.5 * cpbSmooth(0, 200, t - s0) + 0.5 * cpbSmooth(0, 160, t - more) : 1 - Math.pow(1 - cpbClamp((t - s0) / 200), 3);
    const end = c.len * grow, open = 1 + 0.45 * steps.filter((q) => q > s0 && t > q).length + 0.35 * cpbClamp((t - s0) / 500), L = [], R = [];
    for (let i = 0; i < c.pts.length; i++) {
      const cut = c.at[i] > end, p = c.pts[i], q = c.pts[Math.min(i + 1, c.pts.length - 1)], o = c.pts[Math.max(0, i - 1)]; let px = p[0], py = p[1];
      if (cut) { const k = (end - c.at[i - 1]) / (c.at[i] - c.at[i - 1]); px = o[0] + (p[0] - o[0]) * k; py = o[1] + (p[1] - o[1]) * k; }
      const dx = q[0] - o[0], dy = q[1] - o[1], d = Math.hypot(dx, dy) || 1, w = cut || i === c.pts.length - 1 ? 0 : (c.w[i] * open + fat) * (0.4 + 0.6 * cpbClamp((end - c.at[i]) * 6));
      L.push([(px - dy / d * w) * m, (py + dx / d * w) * m]); R.push([(px + dy / d * w) * m, (py - dx / d * w) * m]); if (cut) break;
    }
    [...L, ...R.reverse()].forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath();
  });
  x.fill();
};

const CardPackBurst = ({ tone, open }) => {
  const front = useRef(null), back = useRef(null), haze = useRef(null), disc = useRef(null), vein = useRef(null), leak = useRef(null), core = useRef(null), at = useRef({ t0: 0, open: 0, last: 0 });
  if (open && !at.current.open) at.current.open = -1;
  React.useLayoutEffect(() => {
    // 札を押した瞬間は画面の組み立てで忙しいので、光の用意は次のコマから(時刻は押した時から数える)
    at.current.t0 = performance.now(); let stop = null; const id = requestAnimationFrame(() => { stop = start(); });
    return () => { cancelAnimationFrame(id); if (stop) stop(); };
  }, [tone]);
  const start = () => {
    const fc = front.current, bc = back.current, hc = haze.current, dc = disc.current, vc = vein.current, lc = leak.current, kc = core.current, host = fc && fc.parentElement, card = host && host.querySelector('.cps-spot-in'), now0 = performance.now(); if (!card) return null;
    const plan = CPB_PLAN[tone], W = host.clientWidth, H = host.clientHeight, dpr = Math.min(1.5, window.devicePixelRatio || 1), soft = CPB_SOFT, top = plan.scale[plan.scale.length - 1][1];
    fc.width = Math.round(W * dpr); fc.height = Math.round(H * dpr); bc.width = Math.round(W * soft); bc.height = Math.round(H * soft); hc.width = Math.round(W * CPB_GLOW); hc.height = Math.round(H * CPB_GLOW);
    const cx = card.offsetLeft + card.offsetWidth / 2, cy = card.offsetTop + card.offsetHeight / 2, R0 = card.offsetWidth * 0.81, big = Math.hypot(W, H);
    const f = fc.getContext('2d'), b = bc.getContext('2d'), g = vc.getContext('2d'), h = hc.getContext('2d'), rnd = cpbRand(tone === 'alt' ? 9 : 5), S = at.current, spare = cpbCanvas(lc.width); let raf = 0, dead = false;
    // 円盤はいちばん大きい時の大きさで置き、縮めて使う(大きくしてもぼけない)
    dc.style.cssText = `left:${cx - R0 * top}px;top:${cy - R0 * top}px;width:${R0 * top * 2}px;height:${R0 * top * 2}px;opacity:0`;
    kc.width = kc.height = Math.round(Math.min(760, R0 * top * 2 * dpr)); const kx = kc.getContext('2d');
    const pool = Array.from({ length: plan.sparks }, () => ({ a: rnd() * CPB_TAU, v: 0.25 + rnd() * rnd() * 1.1, s: 0.6 + rnd() * 1.5, h: rnd(), w: rnd() * 90, l: 0.55 + rnd() * 0.75 }));
    const motes = Array.from({ length: plan.motes }, () => ({ x: (rnd() - 0.5) * W * 1.05, y: (rnd() - 0.35) * H * 0.9, s: 3 + rnd() * 9, h: rnd(), p: rnd() * CPB_TAU, v: 18 + rnd() * 46 }));
    const grit = Array.from({ length: 46 }, () => ({ a: rnd() * CPB_TAU, v: 0.3 + rnd() * 1.2, s: 1.4 + rnd() * 3.6, r: rnd() * CPB_TAU, d: rnd() }));
    const fogs = Array.from({ length: tone === 'alt' ? 12 : 8 }, (_, i, n = tone === 'alt' ? 12 : 8) => ({ a: (i / n) * CPB_TAU + rnd() * 0.5, d: 0.16 + rnd() * 0.3, s: 0.34 + rnd() * 0.26, h: i / n }));
    const spin = cpbRand(31), fly = Array.from({ length: 27 }, () => ({ v: 0.72 + spin() * 0.75, z: spin() < 0.34 ? 0.35 + spin() * 0.4 : -0.5 + spin() * 0.55, w: (spin() - 0.5) * 7, t: (spin() - 0.5) * 12, u: spin() * 0.5 }));
    const put = (x, img, px, py, s, a) => { if (a <= 0.004) return; x.globalAlpha = Math.min(1, a); x.drawImage(img, px - s / 2, py - s / 2, s, s); };
    const T0 = cpbKit && cpbKit.tones[tone], poses = (T0 && T0.poses) || cpbPoses(tone), move = !S.open && dc.animate ? dc.animate(poses, { duration: plan.charge, fill: 'forwards' }) : null; if (move && now0 > S.t0) move.currentTime = now0 - S.t0;
    // 割れ目が伸びている時刻か(伸び終わったら、芯は描き直さない)
    const growing = (t) => plan.steps.some((q) => t >= q && t < q + 420);
    const charge = (T, t) => {
      const kit = cpbKit, s = cpbCurve(plan.scale, t), R = R0 * s, last = plan.hits.filter((q) => t >= q).pop(), kick = last === undefined ? 0 : Math.exp(-(t - last) / 130), power = cpbSmooth(plan.steps[0] - 380, plan.charge, t), turn = cpbTurn(plan, t), hue = t / 5200, x0 = cx, y0 = cy;
      // 後ろ: 円盤の周りへ、色がだんだん広がる
      b.setTransform(soft, 0, 0, soft, 0, 0); b.globalCompositeOperation = 'lighter';
      if (S.b) fogs.forEach((g) => { const a = g.a + t / 2600; put(b, T.fog[Math.floor(g.h * T.fog.length) % T.fog.length], cx + Math.cos(a) * R * (0.75 + power * 0.35), cy + Math.sin(a) * R * (0.75 + power * 0.35), R * (1.2 + power * 1.1), 0.1 + power * 0.34 + kick * 0.3); });
      // 光の元: 溝は真ん中から外へ満ちる。割れ目はその上に重なる
      const n = vc.width, rho = 0.02 + 0.98 * cpbSmooth(140, plan.steps[0] + (tone === 'alt' ? 60 : 40), t), cracked = t >= plan.steps[0], turnOf = S.n % 3, fresh = turnOf === 0 || (kick > 0.25 && turnOf === 1); // 溝・漏れる光・後ろの霧は、3コマで順番に描き直す(1コマに重ねない)
      if (fresh) cpbClear(vc);
      if (fresh && rho > 0.05 && t > 160) {
        g.globalAlpha = rho > 0.98 ? Math.min(1, 0.62 + 0.24 * power + 0.2 * kick + 0.04 * Math.sin(t / 47)) : 1; g.drawImage(kit.groove, 0, 0, n, n); g.globalAlpha = 1;
        if (rho <= 0.98) { g.globalCompositeOperation = 'destination-in'; const edge = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); edge.addColorStop(0, 'rgba(0,0,0,.62)'); edge.addColorStop(rho * 0.72, 'rgba(0,0,0,.62)'); edge.addColorStop(rho * 0.93, 'rgba(0,0,0,1)'); edge.addColorStop(rho + 0.01, 'rgba(0,0,0,0)'); g.fillStyle = edge; g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'source-over'; }
      }
      if (fresh && cracked) { g.setTransform(1, 0, 0, 1, n / 2, n / 2); g.fillStyle = '#fff'; [[0.03, 0.28], [0.014, 0.6]].forEach(([fat, a]) => { g.globalAlpha = a; cpbDrawCracks(g, kit.shape.cracks, plan.steps, t, n / 2, fat); }); g.setTransform(1, 0, 0, 1, 0, 0); }
      if (fresh) cpbTint(g, T.wheel, n, hue * CPB_TAU - turn);
      // 真ん中から外へ、少しずつ大きくして重ねると、割れ目の形のまま光の筋が伸びる
      const pn = lc.width, far = cracked ? 0.75 + power * 0.25 + kick * 0.5 : 0.3 * power;
      if (far > 0.02 && (turnOf === 1 || !S.p)) { S.p = 1;
        let p = spare, q = lc; { const x = cpbClear(p); x.globalAlpha = 0.16; x.drawImage(kit.groove, pn / 4, pn / 4, pn / 2, pn / 2); x.globalAlpha = 1; x.fillStyle = '#fff'; x.setTransform(1, 0, 0, 1, pn / 2, pn / 2); cpbDrawCracks(x, kit.shape.cracks, plan.steps, t, pn / 4, 0.014); }
        [1.09, 1.24, 1.58].forEach((k) => { const x = cpbClear(q); x.globalAlpha = 0.78; x.drawImage(p, 0, 0); x.globalCompositeOperation = 'lighter'; x.drawImage(p, pn / 2 - pn * k / 2, pn / 2 - pn * k / 2, pn * k, pn * k); [p, q] = [q, p]; });
        cpbTint(p.getContext('2d'), T.wheel, pn, hue * CPB_TAU - turn);
        const x = p.getContext('2d'); x.setTransform(1, 0, 0, 1, pn / 2, pn / 2); x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; x.rotate(t / 900); x.drawImage(kit.beams, -pn * 0.75, -pn * 0.75, pn * 1.5, pn * 1.5); x.globalCompositeOperation = 'destination-out'; x.globalAlpha = 0.7; x.drawImage(kit.soft, -pn * 0.42, -pn * 0.42, pn * 0.84, pn * 0.84); x.setTransform(1, 0, 0, 1, 0, 0);
      }
      lc.style.opacity = Math.min(1, far).toFixed(3);
      if (cracked && (growing(t) || !S.c)) { S.c = 1; const kn = kc.width; cpbClear(kc); kx.setTransform(1, 0, 0, 1, kn / 2, kn / 2); kx.fillStyle = '#fffdf4'; cpbDrawCracks(kx, kit.shape.cracks, plan.steps, t, kn / 2, 0); }
      if (cracked) { f.setTransform(dpr, 0, 0, dpr, 0, 0); f.globalCompositeOperation = 'lighter'; put(f, kit.soft, x0, y0, R * (0.4 + power * 0.14 + kick * 0.6), 0.26 + power * 0.15 + kick * 0.4); }
      // こぼれる粉と、割れるたびに手前へはじける小石・火の粉
      f.setTransform(dpr, 0, 0, dpr, 0, 0);
      const fall = cpbSmooth(380, 700, t); if (fall) { f.globalCompositeOperation = 'source-over'; f.fillStyle = '#c4a792'; grit.forEach((d) => { const life = 620, k = ((t + d.d * life) % life) / life; f.globalAlpha = fall * (1 - k) * 0.85; const r = R * (0.55 + 0.42 * d.v / 1.5); f.fillRect(x0 + Math.cos(d.a) * r, y0 + Math.sin(d.a) * r * 0.9 + k * k * 170, d.s * 0.7, d.s * 0.7); }); }
      plan.hits.forEach((hit, j) => { const u = (t - hit) / 560; if (u < 0 || u > 1) return; const e = 1 - Math.pow(1 - u, 3);
        f.globalCompositeOperation = 'source-over'; for (let i = 0; i < 9; i++) { const sh = T.shards[(i * 4 + j * 7) % 27], a = sh.angle + (i % 3 - 1) * 0.4, k = 0.13 + (i % 4) * 0.05 + e * 0.2; f.save(); f.translate(x0 + Math.cos(a) * R * (0.4 + e * 1.5), y0 + Math.sin(a) * R * (0.4 + e * 1.5) + u * u * 90); f.rotate(e * (i % 2 ? 5 : -4) + i); f.scale(1, Math.cos(e * 5 + i)); f.globalAlpha = 1 - u * u; const w = sh.w * R0 * k * 2, hh = sh.h * R0 * k * 2; f.drawImage(sh.lit[Math.round((1 - u) * 2)], -w / 2, -hh / 2, w, hh); f.restore(); }
        f.globalCompositeOperation = 'lighter'; S.h = 1; const rr = R * (0.5 + e * 1.5); h.globalCompositeOperation = 'lighter'; h.globalAlpha = (1 - u) * 0.55; h.drawImage(T.ring, x0 - rr, y0 - rr, rr * 2, rr * 2); sparks(T, u * 0.62, x0, y0, big * 0.34, j * 31, 34, 1 - u); });
    };
    const sparks = (T, sec, x0, y0, reach, from, count, fade) => {
      f.globalCompositeOperation = 'lighter'; f.lineCap = 'round';
      for (let i = 0; i < count; i++) { const p = pool[(from + i) % pool.length], u = sec / p.l; if (u >= 1) continue; const go = (z) => 1 - Math.exp(-z * 4.2), d1 = go(sec) * p.v * reach, d0 = go(Math.max(0, sec - 0.045)) * p.v * reach, dx = Math.cos(p.a), dy = Math.sin(p.a), g1 = sec * sec * 230, g0 = Math.max(0, sec - 0.045) ** 2 * 230, a = (1 - u * u) * fade; if (a < 0.05) continue;
        const x1 = x0 + dx * d1, y1 = y0 + dy * d1 + g1; if (x1 < -20 || x1 > W + 20 || y1 < -20 || y1 > H + 20) continue; f.globalAlpha = a; f.strokeStyle = cpbCss(cpbHue(tone, tone === 'alt' ? p.a / CPB_TAU + 0.1 : p.h).map((v) => Math.round(v * 0.75 + 64))); f.lineWidth = p.s * (1.5 - u); f.beginPath(); f.moveTo(x0 + dx * d0, y0 + dy * d0 + g0); f.lineTo(x1, y1); f.stroke();
        if (i % 3 === 0) put(f, T.dots[Math.floor((tone === 'alt' ? (p.a / CPB_TAU + 0.1) % 1 : p.h) * T.dots.length)], x1, y1, 10 + p.s * 9 * (1 - u), a * 0.9); }
    };
    const burst = (T, t, s0) => {
      const sec = t / 1000, land = tone === 'alt' ? 820 : 620, end = plan.life;
      // 後ろ: 弾けた色が画面の端まで広がり、霧になって残る
      b.setTransform(soft, 0, 0, soft, 0, 0); b.globalCompositeOperation = 'lighter';
      const spread = 1 - Math.exp(-sec * 5), left = 1 - cpbSmooth(500, end, t);
      if (S.b) {
      b.globalAlpha = Math.min(1, 0.92 * Math.exp(-sec * 1.9)) * (1 - cpbSmooth(900, 1500, t)); b.save(); b.translate(cx, cy); b.rotate(sec * 0.5); b.drawImage(T.wheel, -big * 0.8, -big * 0.8, big * 1.6, big * 1.6); b.restore();
      put(b, cpbKit.soft, cx, cy, big * (0.5 + spread * 1.1), Math.exp(-sec * 5) * 0.95);
      fogs.forEach((g, i) => { const a = g.a + sec * 0.35, d = big * g.d * (0.25 + spread); put(b, T.fog[Math.floor(g.h * T.fog.length) % T.fog.length], cx + Math.cos(a) * d, cy + Math.sin(a) * d - sec * 16, big * g.s * (0.55 + spread * 0.75), left * (0.3 + 0.55 * Math.exp(-sec * 2.4)) * (0.85 + 0.15 * Math.sin(sec * 3 + i))); });
      }
      f.setTransform(dpr, 0, 0, dpr, 0, 0);
      // 破片。割れた瞬間は光の色に照らされ、離れるほど素の石に戻る。奥へ飛ぶ物は小さく暗く、手前の物は大きく通り過ぎる
      if (t < 1100) T.shards.map((sh, i) => [sh, fly[i]]).sort((p, q) => p[1].z - q[1].z).forEach(([sh, v]) => {
        const e = 1 - Math.exp(-sec * 3.6), z = v.z * e * 1.35, k = 1 / (1 - Math.min(0.78, z)), out = (sh.far * R0 * s0 + e * big * 0.52 * v.v * (0.55 + sh.far * 0.6)) * k, a = sh.angle + v.w * 0.02 * e, px = cx + Math.cos(a) * out, py = cy + Math.sin(a) * out + sec * sec * 330, size = R0 * s0 * k * plan.shards * (1 - e * 0.32), w = sh.w * size, h = sh.h * size;
        const gone = 1 - cpbSmooth(480 + v.u * 420, 700 + v.u * 420, t); if (gone <= 0 || px < -w || px > W + w || py < -h || py > H + h) return;
        f.save(); f.translate(px, py); f.rotate(v.w * e * 0.55); f.transform(1, 0, v.w * e * 0.05, Math.cos(v.t * e * 0.42), 0, 0); f.globalCompositeOperation = 'source-over'; f.globalAlpha = gone * (z < 0 ? 1 + z * 0.35 : 1); f.drawImage(sh.lit[Math.min(2, Math.round(Math.exp(-sec * 3.4) * 2.4))], -w / 2, -h / 2, w, h); f.restore(); });
      if (t < 900) { f.globalCompositeOperation = 'source-over'; grit.forEach((d, i) => { const e = 1 - Math.exp(-sec * 4), r = e * big * 0.5 * d.v, px = cx + Math.cos(d.a) * r, py = cy + Math.sin(d.a) * r + sec * sec * 420, z = d.s * (i % 5 === 0 ? 3.4 : 1.5); f.globalAlpha = 1 - cpbSmooth(480, 900, t); f.fillStyle = i % 2 ? '#8d705f' : '#d8bda8'; f.save(); f.translate(px, py); f.rotate(d.r + sec * 9); f.beginPath(); f.moveTo(-z, -z * 0.4); f.lineTo(z * 0.3, -z * 0.8); f.lineTo(z, z * 0.3); f.lineTo(-z * 0.3, z * 0.8); f.fill(); f.restore(); }); }
      // 衝撃の輪(2つ目は床に寝かせて、カードの着地に合わせる)
      S.h = t < land + 430 ? 1 : 0; h.globalCompositeOperation = 'lighter'; [[40, 620, 1.15, 1], [130, 760, 0.8, 0.6]].forEach(([d, ms, far, a]) => { const u = (t - d) / ms; if (u <= 0 || u >= 1) return; const r = big * far * (0.06 + 0.94 * (1 - Math.pow(1 - u, 2.6))) * 0.62; h.globalAlpha = (1 - u) * a; h.drawImage(T.ring, cx - r, cy - r, r * 2, r * 2); });
      if (sec < 1.3) sparks(T, sec, cx, cy, big * 0.62, 0, plan.sparks, 1);
      if (t > land && t < land + 420) { const u = (t - land) / 420, y0 = cy + card.offsetHeight * 0.5; h.globalAlpha = (1 - u) * 0.9; const r = card.offsetWidth * (0.6 + u * 1.5); h.drawImage(T.ring, cx - r, y0 - r * 0.24, r * 2, r * 0.48); }
      // 白飛び: 1回だけ。真ん中が白く、外へ向かって色になる
      const white = Math.exp(-Math.pow(Math.max(0, t - 20) / 82, 1.4)); if (white > 0.01) { h.globalAlpha = white * 0.22; h.drawImage(T.wheel, cx - big * 0.8, cy - big * 0.8, big * 1.6, big * 1.6); put(h, cpbKit.soft, cx, cy, big * (0.95 + sec), white); put(h, cpbKit.soft, cx, cy, big * 0.6, white * 0.6); }
      // 余韻: 光の粒がゆっくり上る(またたきは弱く、くり返しの点滅にしない)
      const linger = cpbSmooth(120, 520, t) * (1 - cpbSmooth(end - 700, end, t)); if (linger > 0) { f.globalCompositeOperation = 'lighter'; motes.forEach((o) => { put(f, T.dots[Math.floor(o.h * T.dots.length)], cx + o.x + Math.sin(sec * 1.4 + o.p) * 9, cy + o.y - o.v * sec, o.s * 2.2, linger * (0.55 + 0.25 * Math.sin(sec * 2.6 + o.p))); }); }
    };
    // 何も描いていない画布は重ねない(重ねるだけでも、画面いっぱいの塗りが1枚増える)
    const show = (el, on) => { const v = on ? '' : 'hidden'; if (el.style.visibility !== v) el.style.visibility = v; };
    const tick = () => {
      if (dead) return; raf = 0; const now = performance.now(); const T = cpbPrepare(tone);
      if (S.open === -1) S.open = now;
      const t = S.open ? now - S.open : now - S.t0;
      // 画布を描き直すのは、ゆっくり動く余韻と、遅い端末(1コマが 22 ミリ秒を超えている時)では1コマおき。円盤とカードは画面側の動きなので、そのまま滑らかに動く
      const gap = now - (S.last || now); S.last = now; S.gap = (S.gap || 16) * 0.8 + Math.min(80, gap) * 0.2; S.k = (S.k || 0) + 1;
      if (S.k % 2 && (S.gap > 22 || (S.open && t > 1100)) && !(S.open && S.open === now)) { raf = requestAnimationFrame(tick); return; }
      S.n = (S.n || 0) + 1; cpbClear(fc); if (S.h) { cpbClear(hc); S.h = 0; } S.b = S.open ? S.n % (t < 700 ? 2 : 4) === 0 || t < 34 : S.n % 3 === 2; if (S.b) cpbClear(bc); h.setTransform(CPB_GLOW, 0, 0, CPB_GLOW, 0, 0);
      if (T && S.open && t > plan.life) { [fc, bc, hc, dc].forEach((el) => show(el, false)); return; }
      if (T) { try { if (S.open) burst(T, t, S.scale || 1); else { S.scale = cpbCurve(plan.scale, t); charge(T, t); } } catch (e) { dead = true; show(dc, false); [fc, bc, hc].forEach(cpbClear); console.warn('cardPackBurst', e); return; /* 光が出せなくても、カードはめくれる */ } }
      show(hc, !!S.h); show(dc, !S.open);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { dead = true; if (move) move.cancel(); cancelAnimationFrame(raf); [fc, bc, hc, kc, spare].forEach((c) => { c.width = 1; c.height = 1; }); };
  };
  return (
    <>
      <canvas ref={back} aria-hidden="true" className="cps-burst-back"/>
      <span ref={disc} aria-hidden="true" className="cps-burst-disc" style={{ opacity: 0 }}><img src={CPB_DISC} alt="" draggable={false}/><canvas ref={vein} width={320} height={320}/><canvas ref={leak} className="leak" width={160} height={160}/><canvas ref={core} width={8} height={8}/></span>
      <canvas ref={front} aria-hidden="true" data-card-pack-bits={tone} className="cps-burst-front"/>
      <canvas ref={haze} aria-hidden="true" className="cps-burst-front"/>
    </>
  );
};
