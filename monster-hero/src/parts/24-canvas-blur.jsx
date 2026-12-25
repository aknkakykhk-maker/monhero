// ============================================================
// canvas の filter: blur(◯px) が効かない端末(iPhone の Safari など)でだけ働く、代わりのぼかし。効く端末では何もしない(1画素も変わらない)
//   判定は名前の有無ではなく、小さな絵を1回焼いて本当にぼけたかを見る。1回だけ測って覚える。技の絵を焼く前に canvasBlurFix() を呼ぶ
//   働くのは、画面に出ていない canvas(先に焼く絵)だけ。画面に出ている面で毎コマぼかすと重いので、そこは今までどおり(ぼけない)
//   filter に blur を入れた面にだけ、その時に描く関数を差し替える。ほかの面(演奏の画面など)の描く速さには触れない
// ============================================================
const canvasBlurWorks = () => {
  try {
    const c = document.createElement('canvas'); c.width = c.height = 24; const x = c.getContext('2d', { willReadFrequently: true }); if (!x) return true;
    x.filter = 'blur(3px)'; x.fillStyle = '#fff'; x.fillRect(8, 8, 8, 8); const d = x.getImageData(0, 0, 24, 24).data, a = (u, v) => d[(v * 24 + u) * 4 + 3]; c.width = c.height = 1;
    return a(5, 12) > 8 && a(12, 12) < 250; // 四角の外へにじみ、まん中が薄くなっていれば効いている
  } catch (_) { return true; } // 測れない端末では何もしない
};
// 画素のぼかし。s = blur の px。細い物は重みつきの足し算、太い物は四角の平均を3回(ブラウザの決まりと同じ大きさ)。色は濃さを掛けてから足す。1色だけの絵(光のにじみ)は、濃さだけをぼかす
const canvasBlurPixels = (d, W, H, s, flat) => { // flat = 1色で塗った絵だと分かっている
  const P32 = new Uint32Array(d.buffer, d.byteOffset, W * H); let x0 = W, x1 = -1, y0 = H, y1 = -1, one = true, rgb = -1, top = 0;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const v = P32[i]; if (v >>> 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; const q = v & 0xffffff, z = v >>> 24; if (flat) { if (z > top) { top = z; rgb = q; } } else if (rgb < 0) rgb = q; else if (one && q !== rgb) one = false; } } if (x1 < 0) return null;
  const m = Math.ceil(s * 3) + 1; x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(W - 1, x1 + m); y1 = Math.min(H - 1, y1 + m);
  const w = x1 - x0 + 1, h = y1 - y0 + 1, C = one ? 1 : 4, N = w * h; let A = new Float32Array(N * C), B = new Float32Array(N * C);
  for (let y = 0, o = 0; y < h; y++) for (let x = 0, i = ((y + y0) * W + x0) * 4; x < w; x++, i += 4, o += C) { const a = d[i + 3]; if (!a) continue; if (one) { A[o] = a; continue; } const k = a / 255; A[o] = d[i] * k; A[o + 1] = d[i + 1] * k; A[o + 2] = d[i + 2] * k; A[o + 3] = a; }
  // 1行(1列)ずつ: n = 並ぶ数・st = 隣までの間・ln = 行の数・ls = 次の行までの間。l・r = 左右に足す数
  const box = (n, st, ln, ls, l, r) => { const a = A, b = B, k = 1 / (l + r + 1), up = (r + 1) * st, dn = l * st; for (let q = 0; q < ln; q++) for (let c = 0; c < C; c++) { let p = q * ls + c, t = 0; for (let i = 0; i <= r && i < n; i++) t += a[p + i * st]; for (let i = 0; i < n; i++, p += st) { b[p] = t * k; if (i + r + 1 < n) t += a[p + up]; if (i >= l) t -= a[p - dn]; } } A = b; B = a; };
  const R = Math.ceil(s * 3), K = new Float32Array(R * 2 + 1); let S = 0; for (let i = -R; i <= R; i++) S += K[i + R] = Math.exp(-i * i / (2 * s * s)); for (let i = 0; i < K.length; i++) K[i] /= S;
  const gauss = (n, st, ln, ls) => { const a = A, b = B; for (let q = 0; q < ln; q++) for (let c = 0; c < C; c++) { const o = q * ls + c; for (let i = 0; i < n; i++) { let t = 0; const f = Math.max(-R, -i), e = Math.min(R, n - 1 - i); for (let j = f, p = o + (i + f) * st; j <= e; j++, p += st) t += a[p] * K[j + R]; b[o + i * st] = t; } } A = b; B = a; };
  const D = Math.floor(s * 3 * Math.sqrt(2 * Math.PI) / 4 + 0.5), e = D >> 1;
  for (const [n, st, ln, ls] of [[w, C, h, w * C], [h, w * C, w, C]]) { if (s < 2) gauss(n, st, ln, ls); else if (D & 1) for (let i = 0; i < 3; i++) box(n, st, ln, ls, e, e); else { box(n, st, ln, ls, e, e - 1); box(n, st, ln, ls, e - 1, e); box(n, st, ln, ls, e, e); } }
  const im = new window.ImageData(w, h), v = im.data;
  if (one) { const V = new Uint32Array(v.buffer); for (let i = 0; i < N; i++) V[i] = (Math.min(255, A[i] + 0.5) << 24 | rgb) >>> 0; }
  else for (let i = 0; i < v.length; i += 4) { const a = A[i + 3]; if (a > 0.4) { const k = 255 / a; v[i] = A[i] * k + 0.5; v[i + 1] = A[i + 1] * k + 0.5; v[i + 2] = A[i + 2] * k + 0.5; v[i + 3] = a + 0.5; } }
  return { im, x: x0, y: y0 };
};
const canvasBlurInstall = (P) => {
  const F = new WeakMap(), PATH = ['moveTo', 'lineTo', 'bezierCurveTo', 'quadraticCurveTo', 'arc', 'arcTo', 'ellipse', 'rect', 'closePath', 'roundRect'].filter((k) => P[k]), COPY = ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'miterLimit', 'lineDashOffset', 'font', 'textAlign', 'textBaseline', 'imageSmoothingEnabled', 'imageSmoothingQuality'];
  const make = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; }, px = (t) => { const m = /blur\(\s*([\d.]+)px\s*\)/.exec(t.v); return m ? Number(m[1]) : 0; };
  // 描く形の入る四角(面の座標)。Q = 形の点の [左, 上, 右, 下]・grow = 線の太さの分。小さい形を大きい面でぼかさないため
  const area = (c, Q, grow = 0) => { if (!Q || !(Q[2] >= Q[0])) return null; const m = c.getTransform(), g = grow * Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)) + 2, X = [], Y = []; for (const x of [Q[0], Q[2]]) for (const y of [Q[1], Q[3]]) { X.push(m.a * x + m.c * y + m.e); Y.push(m.b * x + m.d * y + m.f); } const R = [Math.min(...X) - g, Math.min(...Y) - g, Math.max(...X) + g, Math.max(...Y) + g]; return R.every(Number.isFinite) ? R : null; };
  const span = (t, ...a) => { const Q = t.q || (t.q = [1e9, 1e9, -1e9, -1e9]); for (let i = 0; i < a.length; i += 2) { Q[0] = Math.min(Q[0], a[i]); Q[1] = Math.min(Q[1], a[i + 1]); Q[2] = Math.max(Q[2], a[i]); Q[3] = Math.max(Q[3], a[i + 1]); } };
  const grown = (t, k, a) => { if (k === 'closePath') return; if (k === 'arc' || k === 'ellipse') { const r = k === 'arc' ? a[2] : Math.max(a[2], a[3]); span(t, a[0] - r, a[1] - r, a[0] + r, a[1] + r); } else if (k === 'rect' || k === 'roundRect') span(t, a[0], a[1], a[0] + a[2], a[1] + a[3]); else span(t, ...(k === 'arcTo' ? a.slice(0, 4) : a)); };
  // 別の面に描いてぼかし、もとの面へ重ねる。濃さ・重ね方・影・切り抜きは、重ねる時にもとの面の設定が効く。R = 描く物の入る四角(無ければ面の全部と、そのまわり)/ flat = 1色で塗る
  const put = (c, s, draw, R, flat) => {
    const W = c.canvas.width, H = c.canvas.height, pad = Math.ceil(s * 3) + 1, F0 = [-pad, -pad, W + pad, H + pad], r = R ? [Math.max(F0[0], Math.floor(R[0])), Math.max(F0[1], Math.floor(R[1])), Math.min(F0[2], Math.ceil(R[2])), Math.min(F0[3], Math.ceil(R[3]))] : F0; if (r[2] <= r[0] || r[3] <= r[1]) return;
    const ox = Math.min(r[0], Math.max(0, r[0] - pad)), oy = Math.min(r[1], Math.max(0, r[1] - pad)), t = make(Math.max(r[2], Math.min(W, r[2] + pad)) - ox, Math.max(r[3], Math.min(H, r[3] + pad)) - oy), x = t.getContext('2d', { willReadFrequently: true }), m = c.getTransform(); let q = null, b = null;
    x.setTransform(m.a, m.b, m.c, m.d, m.e - ox, m.f - oy); COPY.forEach((k) => { x[k] = c[k]; }); x.setLineDash(c.getLineDash()); draw(x);
    try { b = canvasBlurPixels(x.getImageData(0, 0, t.width, t.height).data, t.width, t.height, s, flat); if (b) { q = make(b.im.width, b.im.height); q.getContext('2d', { willReadFrequently: true }).putImageData(b.im, 0, 0); } } catch (_) { q = t; b = { x: 0, y: 0 }; } // 画素を読めない絵は、ぼかさずに出す
    if (q) { P.save.call(c); P.setTransform.call(c, 1, 0, 0, 1, 0, 0); P.drawImage.call(c, q, b.x + ox, b.y + oy); P.restore.call(c); q.width = 1; } t.width = 1;
  };
  const hook = (c) => {
    const t = { v: 'none', st: [], p: null, q: null }, isP = (v) => v instanceof Path2D, one = (k) => typeof c[`${k}Style`] === 'string', wide = () => c.lineWidth * Math.max(1, c.lineJoin === 'miter' ? c.miterLimit : 1) / 2 + c.lineWidth; F.set(c, t);
    c.save = () => { t.st.push(t.v); P.save.call(c); }; c.restore = () => { t.v = t.st.length ? t.st.pop() : 'none'; P.restore.call(c); }; // 差し替える前の save に戻る時は、filter の無い所
    c.beginPath = () => { t.p = new Path2D(); t.q = null; P.beginPath.call(c); }; PATH.forEach((k) => { c[k] = (...a) => { if (t.p) { t.p[k](...a); grown(t, k, a); } return P[k].apply(c, a); }; });
    for (const k of ['fill', 'stroke']) c[k] = (...a) => { const s = px(t), p = isP(a[0]) ? a[0] : t.p; if (!s || !p) return P[k].apply(c, a); const r = isP(a[0]) ? a[1] : a[0]; return put(c, s, (x) => (k === 'fill' ? x.fill(p, r || 'nonzero') : x.stroke(p)), isP(a[0]) ? null : area(c, t.q, k === 'fill' ? 0 : wide()), one(k)); };
    for (const k of ['fillRect', 'strokeRect']) c[k] = (...a) => { const s = px(t); return s ? put(c, s, (x) => x[k](...a), area(c, [Math.min(a[0], a[0] + a[2]), Math.min(a[1], a[1] + a[3]), Math.max(a[0], a[0] + a[2]), Math.max(a[1], a[1] + a[3])], k === 'fillRect' ? 0 : wide()), one(k === 'fillRect' ? 'fill' : 'stroke')) : P[k].apply(c, a); };
    for (const k of ['fillText', 'strokeText']) c[k] = (...a) => { const s = px(t); return s ? put(c, s, (x) => x[k](...a), null, one(k === 'fillText' ? 'fill' : 'stroke')) : P[k].apply(c, a); };
    c.drawImage = (...a) => { const s = px(t), w = a[0].naturalWidth || a[0].width, h = a[0].naturalHeight || a[0].height; if (!s) return P.drawImage.apply(c, a); const [X, Y, w9, h9] = a.length === 3 ? [a[1], a[2], w, h] : a.length === 5 ? a.slice(1) : a.slice(5); return put(c, s, (x) => x.drawImage(...a), area(c, [Math.min(X, X + w9), Math.min(Y, Y + h9), Math.max(X, X + w9), Math.max(Y, Y + h9)])); };
    return t;
  };
  Object.defineProperty(P, 'filter', { configurable: true, get() { const t = F.get(this); return t ? t.v : 'none'; }, set(v) { let t = F.get(this); if (!t) { if (!/blur/.test(String(v)) || this.canvas.isConnected) return; t = hook(this); } t.v = String(v); } });
};
let canvasBlurSeen = false;
const canvasBlurFix = () => { if (canvasBlurSeen) return; canvasBlurSeen = true; if (typeof window.CanvasRenderingContext2D === 'function' && !canvasBlurWorks()) canvasBlurInstall(window.CanvasRenderingContext2D.prototype); };
