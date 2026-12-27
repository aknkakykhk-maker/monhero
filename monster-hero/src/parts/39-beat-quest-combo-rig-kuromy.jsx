// クロミー：公式の立ち絵の同じ面に、日傘・握り手・頭巾・しっぽ・相棒の耳と足の節を置く。
// 別々の切れ端を透かして重ねず、接している輪郭は同じ頂点を共有する。顔は一枚のまま。
// draw = beatQuestKuromyKit(K); draw(cap[i].art, x, 足下, 高さ, { lean, parasol, ears, step, reach, tail, bounce, ... })
// 動きは各 -1..1（bounce は 0..1、大きく動かす lean は -2..2、parasol は -3..3）。戻り値：L=日傘の握り、R=空いている手、tip=日傘の先。
// 位置・回転・反転・不透明度は stage と同じ。最初の支度には beatQuestKuromyWarm(X, o) を使える。
const beatQuestKuromySource = new WeakMap();
const beatQuestKuromyClamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : 0));
const beatQuestKuromySmooth = (a, b, x) => { const t = beatQuestKuromyClamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const beatQuestKuromyWeights = (x, y) => {
  const S = beatQuestKuromySmooth, near = (cx, cy, rx, ry, inside = 0.45) => 1 - S(inside, 1, Math.hypot((x - cx) / rx, (y - cy) / ry));
  const seat = (1 - S(478, 596, y)) * (1 - S(70, 115, Math.max(190 - x, x - 445, 0)) * S(450, 500, y));
  // 日傘と軸は同じ回転。横にある頭巾へは緩く影響を落とし、顔の中心には及ぼさない。
  const stickX = 185 + (y - 170) * 0.17, shaft = 1 - S(12, 52, Math.abs(x - stickX));
  const cap = 1 - S(180, 285, y + (x - 240) * 0.18);
  const para = Math.max(cap, shaft * (1 - S(380, 445, y)));
  const free = near(354, 503, 42, 64, 0.27), tail = near(454, 457, 57, 72, 0.32);
  const tips = (near(230, 211, 76, 95, 0.34) + near(500, 255, 91, 108, 0.34)) * (1 - para);
  const ear = near(109, 520, 119, 95, 0.43) - near(515, 528, 105, 86, 0.43);
  const feet = S(776, 878, y) * (1 - S(185, 260, x) - S(348, 423, x));
  const knee = near(105, 800, 91, 209, 0.15) - near(506, 805, 89, 214, 0.15);
  return [seat, para, free, tail, tips, ear, feet, knee];
};
const beatQuestKuromyBones = (p) => {
  const C = (k, m = 1) => beatQuestKuromyClamp(p[k], -m, m), lean = C('lean', 2) * 0.155, para = C('parasol', 3) * 0.091, bounce = beatQuestKuromyClamp(p.bounce, 0, 1);
  const ca = Math.cos(lean) - 1, sa = Math.sin(lean), cb = Math.cos(para) - 1, sb = Math.sin(para);
  const hand = C('reach'), tail = C('tail'), ears = C('ears'), step = C('step');
  return (x, y, w, out = []) => {
    const [seat, umb, free, tuft, tips, ear, feet, knee] = w;
    const ax = x - 220, ay = y - 398, bx = x - 323, by = y - 510;
    const dx = (ca * bx - sa * by) * seat + (cb * ax - sb * ay) * umb
      + 9 * hand * free + 8 * tail * tuft + 6 * ears * tips * Math.sign(x - 332) + 3 * ears * ear + step * (6 * feet + 3 * knee);
    const dy = (sa * bx + ca * by - 8 * bounce) * seat + (sb * ax + cb * ay) * umb
      - 12 * Math.max(0, hand) * free - 6 * tail * tuft - 8 * ears * tips - 12 * ears * Math.abs(ear)
      - 13 * Math.max(0, step * feet) - 2 * Math.abs(step * knee);
    out[0] = x + dx; out[1] = y + dy; return out;
  };
};
const beatQuestKuromyWarm = (X, o) => {
  if (!o || !o.im) return null; if (beatQuestKuromySource.has(o)) return beatQuestKuromySource.get(o);
  const im = o.im, W = 568, H = 916, iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
  if (!iw || !ih) return null;
  // 実行時の絵は原寸のほか、縁に余白のある合成済みの絵にも対応する。
  const r = o.r || [0, 0, iw, ih], doc = document, canvas = () => doc.createElement('canvas');
  const ref = canvas(); ref.width = W; ref.height = H;
  ref.getContext('2d').drawImage(im, r[0], r[1], r[2], r[3], 0, 0, W, H);
  const xs = [], ys = []; for (let x = 0; x < W; x += 20) xs.push(x); xs.push(W);
  for (let y = 0; y < H; y += 20) ys.push(y); ys.push(H);
  const vertices = []; for (const y of ys) for (const x of xs) vertices.push([x, y, beatQuestKuromyWeights(x, y)]);
  // 格子の外の透明な面は、以降の描画から除く。原画を取得するのは初回だけ。
  let px;
  try { px = ref.getContext('2d').getImageData(0, 0, W, H).data; }
  catch (err) { // 画素を読めない外部画像だけは、戦闘を止めず、元の立ち絵を保つ。
    if (!err || err.name !== 'SecurityError') throw err;
    const plain = { W, H, ref, plain: true }; beatQuestKuromySource.set(o, plain); return plain;
  }
  const tri = [], n = xs.length;
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < n - 1; i++) {
    let on = false; for (let y = Math.max(0, ys[j] - 1); y <= Math.min(H - 1, ys[j + 1] + 1) && !on; y++) for (let x = Math.max(0, xs[i] - 1); x <= Math.min(W - 1, xs[i + 1] + 1); x++) if (px[(y * W + x) * 4 + 3]) { on = true; break; }
    if (!on) continue; const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    tri.push(a, b, d, a, d, c);
  }
  const points = vertices.map(() => [0, 0, 0, 0]);
  const state = { W, H, ref, canvas, vertices, tri, points, tex: new Map(), surf: canvas(), buffer: null };
  beatQuestKuromySource.set(o, state); return state;
};
const beatQuestKuromyMip = (rig, level, tone) => {
  const { W, H } = rig, key = level + ':' + tone; if (rig.tex.has(key)) return rig.tex.get(key);
  const q = level / H, w = Math.ceil(W * q), h = level, c = rig.canvas(); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(rig.ref, 0, 0, w, h);
  if (/^#[0-9a-f]{6}$/i.test(tone)) { g.globalCompositeOperation = 'multiply'; g.fillStyle = tone; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; g.drawImage(rig.ref, 0, 0, w, h); }
  const data = g.getImageData(0, 0, w, h).data;
  // 半透明のふちに透明な隣の画素の色を混ぜない。縮小にも同じ原画を使う。
  for (let i = 0; i < data.length; i += 4) { const a = data[i + 3] / 255; data[i] *= a; data[i + 1] *= a; data[i + 2] *= a; }
  const t = { c, data, w, h }; if (rig.tex.size >= 8) rig.tex.delete(rig.tex.keys().next().value); rig.tex.set(key, t); return t;
};
// 共有頂点の三角面に一度だけ元絵を写す。面と面の境に輪郭を描かない。
// 行単位で面の左右を求め、同じ画素を透かして重ねない。角度によって面が裏返るポーズは許していない。
const beatQuestKuromyPaint = (rig, pose, tex, level) => {
  const q = level / rig.H, pad = Math.ceil(117 * q), W = tex.w + pad * 2, H = level + pad * 2, canvas = rig.surf;
  if (canvas.width !== W || canvas.height !== H || !rig.buffer) { canvas.width = W; canvas.height = H; rig.ctx = canvas.getContext('2d'); rig.buffer = rig.ctx.createImageData(W, H); }
  const out = rig.buffer.data; out.fill(0); const src = tex.data, sw = tex.w, sh = tex.h, qx = sw / rig.W, qy = sh / rig.H;
  const dest = rig.points;
  for (let i = 0; i < dest.length; i++) { const [u, v, weights] = rig.vertices[i], pt = pose(u, v, weights, dest[i]); pt[0] = pt[0] * q + pad; pt[1] = pt[1] * q + pad; pt[2] = u * qx - 0.5; pt[3] = v * qy - 0.5; }
  for (let t = 0; t < rig.tri.length; t += 3) {
    let a = dest[rig.tri[t]], b = dest[rig.tri[t + 1]], c = dest[rig.tri[t + 2]];
    let tmp; if (a[1] > b[1]) {tmp=a;a=b;b=tmp;} if (b[1] > c[1]) {tmp=b;b=c;c=tmp;} if (a[1] > b[1]) {tmp=a;a=b;b=tmp;}
    const bx = b[0] - a[0], by = b[1] - a[1], cx = c[0] - a[0], cy = c[1] - a[1], det = bx * cy - by * cx;
    if (Math.abs(det) < 1e-6) continue;
    const ux = ((b[2]-a[2])*cy - (c[2]-a[2])*by)/det, uy = (bx*(c[2]-a[2]) - cx*(b[2]-a[2]))/det;
    const vx = ((b[3]-a[3])*cy - (c[3]-a[3])*by)/det, vy = (bx*(c[3]-a[3]) - cx*(b[3]-a[3]))/det;
    const first = Math.max(0, Math.ceil(a[1] - 0.5)), stop = Math.min(H, Math.ceil(c[1] - 0.5));
    for (let y = first; y < stop; y++) {
      const py = y + 0.5, dy = py - a[1], edge = a[0] + cx * dy / cy;
      const other = py < b[1] ? a[0] + bx * dy / by : b[0] + (c[0] - b[0]) * (py - b[1]) / (c[1] - b[1]);
      const l = Math.max(0, Math.ceil(Math.min(edge, other) - 0.5)), r = Math.min(W, Math.ceil(Math.max(edge, other) - 0.5));
      let u = a[2] + ux * (l + 0.5 - a[0]) + uy * dy, v = a[3] + vx * (l + 0.5 - a[0]) + vy * dy, k = (y * W + l) * 4;
      for (let x = l; x < r; x++, u += ux, v += vx, k += 4) {
        const uu = Math.max(0, Math.min(sw - 1.001, u)), vv = Math.max(0, Math.min(sh - 1.001, v));
        const ix = uu | 0, iy = vv | 0, fu = uu - ix, fv = vv - iy, i = (iy * sw + ix) * 4, j = i + sw * 4;
        const wx = (1-fu)*(1-fv), xx = fu*(1-fv), wy = (1-fu)*fv, xy = fu*fv;
        const al = src[i+3]*wx + src[i+7]*xx + src[j+3]*wy + src[j+7]*xy;
        if (al < 0.5) continue; const s = 255 / al; out[k+3] = al;
        out[k] = (src[i]*wx + src[i+4]*xx + src[j]*wy + src[j+4]*xy)*s;
        out[k+1] = (src[i+1]*wx + src[i+5]*xx + src[j+1]*wy + src[j+5]*xy)*s;
        out[k+2] = (src[i+2]*wx + src[i+6]*xx + src[j+2]*wy + src[j+6]*xy)*s;
      }
    }
  }
  rig.ctx.putImageData(rig.buffer, 0, 0); return [canvas, -pad / q, -pad / q, W / q, H / q];
};
const beatQuestKuromyKit = (K) => (o, x, foot, h, p = {}) => {
  const { g, X } = K, rig = beatQuestKuromyWarm(X, o); if (!rig || !(h > 0) || p.a === 0) return null;
  const pose = beatQuestKuromyBones(rig.plain ? {} : p), G = g.getTransform(), inv = G.inverse(), size = h / rig.H;
  const sx = beatQuestKuromyClamp(p.sx === undefined ? 1 : p.sx, 0.80, 1.28), sy = beatQuestKuromyClamp(p.sy === undefined ? 1 : p.sy, 0.80, 1.23);
  const mid = p.mid || 0, scr = h * Math.max(Math.hypot(G.a, G.b) * sx, Math.hypot(G.c, G.d) * sy);
  // 実描画サイズの近くにそろえる。小さな立ち位置でも原寸１枚ぶんの計算はしない。
  const level = scr > 840 ? 916 : Math.max(144, Math.round(scr / 48) * 48);
  const tone = (!rig.plain && p.skin && p.skin !== 'im' && X && X.lit && X.lit[p.skin] || [])[0] || '', active = !rig.plain && ['lean','parasol','reach','tail','ears','step','bounce'].some(k => p[k]);
  g.save(); g.translate(x, foot - h * mid); g.rotate(p.rot || 0); g.translate(0, h * mid);
  g.scale((p.flip ? -1 : 1) * sx * size, sy * size); g.translate(-rig.W / 2, -rig.H);
  g.globalAlpha *= beatQuestKuromyClamp(p.a === undefined ? 1 : p.a, 0, 1);
  if (active) { const key = [level, tone, p.lean || 0, p.parasol || 0, p.reach || 0, p.tail || 0, p.ears || 0, p.step || 0, p.bounce || 0].join(':');
    if (key !== rig.lastKey) { rig.lastFrame = beatQuestKuromyPaint(rig, pose, beatQuestKuromyMip(rig, level, tone), level); rig.lastKey = key; }
    g.drawImage(...rig.lastFrame);
  }
  else g.drawImage(tone ? beatQuestKuromyMip(rig, level, tone).c : rig.ref, 0, 0, rig.W, rig.H);
  const M = inv.multiply(g.getTransform()), point = (u, v) => { const [px, py] = pose(u, v, beatQuestKuromyWeights(u, v)); return [M.a*px + M.c*py + M.e, M.b*px + M.d*py + M.f]; };
  const out = { L: point(218,398), R: point(352,504), tip: point(163,32), seat: point(318,514), tail: point(465,424) }; g.restore(); return out;
};
