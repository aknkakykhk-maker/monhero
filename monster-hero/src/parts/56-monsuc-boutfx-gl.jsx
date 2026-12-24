// ===== モンサクの試合の新しい演出: 描く道具(2026-12-23 社長「もんさくばとるもあぶでのなかにいれたい」) =====
// 会場・2体・技の絵を、1枚の面(WebGL)へ1回の命令で描く。canvas 2D に近い書き方で受け取る。にじみや小さな面の重ねは使わない(軽さのため)
//   使えない端末・途中で失った時は null / lost()。呼ぶ側(MsxBoutStage)は今までの画面へ戻る
//   絵は試合の前に1枚の大きな面へ置き、置いたら元の canvas を手放す(メモリ)
const MSX_FX_VS = 'attribute vec2 p,u;attribute vec4 k,c;varying vec2 vu;varying vec4 vk,vc;uniform vec2 s;void main(){vu=u;vk=k;vc=c;gl_Position=vec4(p.x/s.x*2.-1.,1.-p.y/s.y*2.,0.,1.);}';
// 色 = 絵 × k(濃さと、掛ける色)+ 形 × c(塗りつぶす色)。枝分かれをさせず、1画素の計算を最小にする
const MSX_FX_FS = 'precision mediump float;varying vec2 vu;varying vec4 vk,vc;uniform sampler2D t;void main(){vec4 x=texture2D(t,vu);gl_FragColor=x*vk+x.a*vc;}';
const MSX_FX_FS0 = 'precision mediump float;varying vec2 vu;uniform sampler2D t;uniform lowp vec4 d;void main(){gl_FragColor=texture2D(t,vu)*d.a+vec4(d.rgb,0.);}'; // 会場(透けない)。d = 場を暗くする分(暗い幕を上から重ねずに済む)
const MSX_FX_ATLAS = 2048;
const MSX_FX_SOFT = /^(rays|orb|sand|shad|fire|puff)$/; // 透明な外側を塗らずに済ませる、にじんだ絵。くっきりした絵(体・ひび・光線)は、塗る形を変えると輪郭の点がわずかに変わるので入れない
const MSX_FX_TRIM = 2400;       // これより小さく出す絵(縦×横)は、そのまま四角で塗る
const MSX_FX_QUADS = 1600;     // 1コマに置ける四角の数。超えた分は描かない
const MSX_FX_TINTS = new Map(); // '#rrggbb'(掛ける)・'!#rrggbb'(塗りつぶす)→ 4バイトの値
const msxFxTint = (v) => {
  if (!v) return 0;
  let n = MSX_FX_TINTS.get(v);
  if (n === undefined) { const solid = v[0] === '!'; const h = parseInt(v.slice(solid ? 2 : 1), 16) || 0; n = ((h >> 16) | (h & 0xff00) | ((h & 255) << 16) | ((solid ? 255 : 128) << 24)) >>> 0; MSX_FX_TINTS.set(v, n); }
  return n;
};
// 下書きの面。中を読む(getImageData)・面へ写す、だけの使い捨てなので、読み書き用として作る。付けないと GPU 側に置かれ、読むたびに描き終わりを待って画面が止まり、面の分のメモリも二重にかかる
const msxFxCanvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); if (f) f(x); return c; };

const msxFxRenderer = (canvas, W, H, keep = false) => {
  let gl = null;
  try { gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: keep, powerPreference: 'high-performance' }); } catch (_) { gl = null; }
  if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const vs = sh(gl.VERTEX_SHADER, MSX_FX_VS), mk = (f) => { const q = gl.createProgram(); gl.attachShader(q, vs); gl.attachShader(q, sh(gl.FRAGMENT_SHADER, f)); ['p', 'u', 'k', 'c'].forEach((n, i) => gl.bindAttribLocation(q, i, n)); gl.linkProgram(q); return gl.getProgramParameter(q, gl.LINK_STATUS) ? { q, s: gl.getUniformLocation(q, 's') } : null; }, pr = mk(MSX_FX_FS), p0 = mk(MSX_FX_FS0);
  if (!pr || !p0) { battleFxBoostReleaseGL(gl); return null; }
  const F = 6, buf = new ArrayBuffer(MSX_FX_QUADS * 6 * F * 4), fd = new Float32Array(buf), ud = new Uint32Array(buf);
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
  [[0, 2, gl.FLOAT, false, 0], [1, 2, gl.FLOAT, false, 8], [2, 4, gl.UNSIGNED_BYTE, true, 16], [3, 4, gl.UNSIGNED_BYTE, true, 20]].forEach(([i, n, t, z, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, z, F * 4, o); });
  const ud0 = gl.getUniformLocation(p0.q, 'd'); const fitS = () => { for (const x of [p0, pr]) { gl.useProgram(x.q); gl.uniform2f(x.s, W, H); } }; fitS(); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0.06, 0.04, 0.1, 1);
  const A = MSX_FX_ATLAS, tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, A, A, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((p) => gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE)); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((p) => gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR));
  const map = new Map(); let n = 0, dead = false, area = 0, miss = 0, cut = 0, base = null; const free = [[0, 0, A, A]]; // 面の空いている四角 [左, 上, 幅, 高さ]
  // 空きは、重なりを許した「入る限り大きい四角」で覚える(置いた四角にかかる空きを、上下左右の4つに割り直す)。細切れになりにくい
  const place = (w, h) => {
    let b = -1, m = 1e9; free.forEach(([, , fw, fh], i) => { if (fw >= w && fh >= h) { const q = Math.min(fw - w, fh - h); if (q < m) { m = q; b = i; } } }); if (b < 0) return null; const [x, y] = free[b], out = [];
    for (const f of free) { const [a, t, fw, fh] = f; if (x >= a + fw || x + w <= a || y >= t + fh || y + h <= t) { out.push(f); continue; } if (x > a) out.push([a, t, x - a, fh]); if (x + w < a + fw) out.push([x + w, t, a + fw - x - w, fh]); if (y > t) out.push([a, t, fw, y - t]); if (y + h < t + fh) out.push([a, y + h, fw, t + fh - y - h]); }
    const has = (p, q) => q[0] >= p[0] && q[1] >= p[1] && q[0] + q[2] <= p[0] + p[2] && q[1] + q[3] <= p[1] + p[3]; free.length = 0; out.forEach((q, i) => { if (!out.some((p, k) => k !== i && has(p, q) && (k < i || !has(q, p)))) free.push(q); });
    return [x, y];
  };
  // 大きな絵の、何も描いていない升は塗らない(8分の1に縮めて調べる)
  const tilesOf = (im, w, h) => {
    if (w < 160 || h < 160) return null;
    const N = 10, sw = Math.max(N, Math.round(w / 8)), shh = Math.max(N, Math.round(h / 8)), k = msxFxCanvas(sw, shh, (x) => x.drawImage(im, 0, 0, sw, shh)); let d = null;
    try { d = k.getContext('2d').getImageData(0, 0, sw, shh).data; } catch (_) { return null; }
    const T = []; let area = 0;
    for (let j = 0; j < N; j++) { const y0 = Math.floor(shh * j / N), y1 = Math.ceil(shh * (j + 1) / N); let st = -1; for (let i = 0; i <= N; i++) { let on = false; if (i < N) { const x0 = Math.max(0, Math.floor(sw * i / N) - 1), x1 = Math.min(sw, Math.ceil(sw * (i + 1) / N) + 1); for (let y = Math.max(0, y0 - 1); y < Math.min(shh, y1 + 1) && !on; y++) for (let x = x0; x < x1; x++) if (d[(y * sw + x) * 4 + 3] > 2) { on = true; break; } } if (on && st < 0) st = i; if (!on && st >= 0) { T.push([st / N, j / N, i / N, (j + 1) / N]); area += (i - st) / N / N; st = -1; } } }
    k.width = k.height = 1; return area < 0.88 ? T : null;
  };
  // にじんだ絵の、何も描いていない外側は塗らない(2026-12-25)。面に置く時に1度だけ絵の濃さを調べ、色のある所(となりの点へにじむ1画素も)を全部おおう形を、4つの角(0〜1)の並びで返す
  //   光の筋(rays)= 筋のある向きだけの、まん中から外への形 / ほか = 4つの角を落とした八角形。となり合う形は同じ点を使う(すき間の点が出ない)
  const shapeOf = (im, w, h, fan) => {
    let d = null; try { d = im.getContext('2d').getImageData(0, 0, w, h).data; } catch (_) { return null; } const mx = w - 1, my = h - 1;
    if (!fan) {
      let c = 1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3]) c = Math.min(c, (Math.min(x, mx - x) - 1) / mx + (Math.min(y, my - y) - 1) / my);
      if (c < 0.15) return null; c = Math.min(c, 0.45); const e = 1 - c; return [[[c, 0], [e, 0], [1, c], [0, c]], [[0, c], [1, c], [1, e], [0, e]], [[0, e], [1, e], [e, 1], [c, 1]]];
    }
    const B = 720, P2 = Math.PI * 2, on = new Uint8Array(B), cx = mx / 2, cy = my / 2; let r0 = 1e9;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3]) { const r = Math.hypot(x - cx, y - cy), e = 1.5 / Math.max(r, 1), q = Math.atan2(y - cy, x - cx); r0 = Math.min(r0, r); for (let i = Math.floor((q - e) / P2 * B); i <= Math.floor((q + e) / P2 * B); i++) on[(i + B * 2) % B] = 1; }
    const s = on.indexOf(0), r = Math.max(0, r0 - 2) * 0.98, T = [], p = (q, z) => [0.5 + Math.cos(q) * z / mx, 0.5 + Math.sin(q) * z / my], out = (q) => p(q, 1 / Math.max(Math.abs(Math.cos(q)) / cx, Math.abs(Math.sin(q)) / cy)); if (s < 0) return null;
    for (let i = 1, st = -1; i <= B; i++) { const v = on[(s + i) % B]; if (v && st < 0) st = i; if (!v && st >= 0) { const a = (s + st) / B * P2, b = (s + i) / B * P2, L = [a]; for (let z = 0; z < 3; z++) for (const f of [Math.atan2(cy, cx), Math.atan2(cy, -cx), Math.atan2(-cy, -cx) + P2, Math.atan2(-cy, cx) + P2]) { const q = f + z * P2; if (q > a && q < b) L.push(q); } L.push(b); for (let j = 1; j < L.length; j++) T.push([p(L[j - 1], r), out(L[j - 1]), out(L[j]), p(L[j], r)]); st = -1; } } // 絵の角をまたぐ所は、角で2つに分ける
    return T;
  };
  const at = (k) => (c.suf && map.get(k + c.suf)) || map.get(k);
  const c = {
    suf: '', // 染めた子の技の間だけ '@A0' など。同じ名前の絵の、その子の色の版があればそちらを使う
    W, H, a: 1, add: 0, tint: 0, M: [1, 0, 0, 1, 0, 0], st: [],
    has: (k) => map.has(k), size: (k) => at(k),
    // 絵を面へ置く。list = [[名前, canvas]…]。置けなければ false(その絵は描かれないだけ)
    put(list, wide = false) { // wide = 縦の長さではなく、縦横の長い方の順に置く(片づけた後の置き直し)
      let ok = true; if (dead) return false; gl.bindTexture(gl.TEXTURE_2D, tx);
      for (const [k, im] of list.filter(([k, im]) => im && !map.has(k)).sort((a, b) => (wide ? Math.max(b[1].width, b[1].height) - Math.max(a[1].width, a[1].height) : b[1].height - a[1].height))) {
        const w = im.width, h = im.height, at = place(w + 2, h + 2); if (!at) { ok = false; miss++; continue; } const [px, py] = at; area += (w + 2) * (h + 2);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, px, py, gl.RGBA, gl.UNSIGNED_BYTE, im); map.set(k, { x: px, y: py, w, h, t: MSX_FX_SOFT.test(k) ? null : tilesOf(im, w, h), f: MSX_FX_SOFT.test(k) ? shapeOf(im, w, h, k === 'rays') : null });
        if (im.getContext) { im.width = 1; im.height = 1; } // 元の絵は手放す
      }
      gl.flush(); return ok; // 絵の受け渡しを貯めない(貯めると、最初の1コマで全部まとめて待つ)
    },
    // 面がいっぱいの時の片づけ。mark = ここまで置いた絵(会場・2体・共通)は残す、の印。wipe = 印の後に置いた技の絵を全部外して、空きを印の時に戻す
    mark() { base = { free: free.map((q) => [...q]), keys: new Set(map.keys()), area }; },
    wipe() { if (dead || !base) return false; for (const k of [...map.keys()]) if (!base.keys.has(k)) map.delete(k); free.splice(0, free.length, ...base.free.map((q) => [...q])); area = base.area; return true; },
    // 本番の前に、2つの描き方を1画素だけ使っておく(はじめて使う時の準備が、最初の1コマに重ならないように)
    warm() { if (dead) return; gl.viewport(0, 0, 1, 1); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array([0, 0, 0, 0, 0, 0, W, 0, 0, 0, 0, 0, 0, H, 0, 0, 0, 0])); gl.useProgram(p0.q); gl.uniform4f(ud0, 0, 0, 0, 1); gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND); gl.useProgram(pr.q); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.flush(); },
    save() { this.st.push([...this.M, this.a]); }, restore() { const s = this.st.pop(); this.a = s.pop(); this.M = s; },
    translate(x, y) { const m = this.M; m[4] += m[0] * x + m[2] * y; m[5] += m[1] * x + m[3] * y; },
    rotate(r) { const [a, b, c1, d] = this.M, C = Math.cos(r), S = Math.sin(r); this.M[0] = a * C + c1 * S; this.M[1] = b * C + d * S; this.M[2] = c1 * C - a * S; this.M[3] = d * C - b * S; },
    scale(x, y) { const m = this.M; m[0] *= x; m[1] *= x; m[2] *= y; m[3] *= y; },
    v(x, y, u, v, al) { fd[n] = x; fd[n + 1] = y; fd[n + 2] = u; fd[n + 3] = v; const A8 = al * 255 | 0, w = this.add ? 0 : A8, t = this.tint, m = t >>> 24; if (!m) { ud[n + 4] = (A8 | A8 << 8 | A8 << 16 | w << 24) >>> 0; ud[n + 5] = 0; } else { const q = ((t & 255) * al | 0) | ((t >> 8 & 255) * al | 0) << 8 | ((t >> 16 & 255) * al | 0) << 16; if (m === 255) { ud[n + 4] = (w << 24) >>> 0; ud[n + 5] = q; } else { ud[n + 4] = (q | w << 24) >>> 0; ud[n + 5] = 0; } } n += F; },
    // 絵 k を (x, y, w, h) へ。s = 絵の中の範囲 [左, 上, 右, 下](0〜1)
    img(k, x, y, w, h, s) {
      const R = at(k); if (!R || this.a <= 0.004) return; const m = this.M;
      const one = (f0, g0, f1, g1) => {
        if (n + 6 * F > fd.length) return; const xa = x + w * f0, xb = x + w * f1, ya = y + h * g0, yb = y + h * g1;
        const X0 = m[0] * xa + m[2] * ya + m[4], Y0 = m[1] * xa + m[3] * ya + m[5], X1 = m[0] * xb + m[2] * ya + m[4], Y1 = m[1] * xb + m[3] * ya + m[5], X2 = m[0] * xb + m[2] * yb + m[4], Y2 = m[1] * xb + m[3] * yb + m[5], X3 = m[0] * xa + m[2] * yb + m[4], Y3 = m[1] * xa + m[3] * yb + m[5];
        if (Math.max(X0, X1, X2, X3) < 0 || Math.min(X0, X1, X2, X3) > W || Math.max(Y0, Y1, Y2, Y3) < 0 || Math.min(Y0, Y1, Y2, Y3) > H) return;
        const [a0, b0, a1, b1] = s || [0, 0, 1, 1], ux = (q) => (R.x + 0.5 + (R.w - 1) * (a0 + (a1 - a0) * q)) / A, vy = (q) => (R.y + 0.5 + (R.h - 1) * (b0 + (b1 - b0) * q)) / A, u0 = ux(f0), u1 = ux(f1), v0 = vy(g0), v1 = vy(g1), al = Math.min(1, this.a);
        this.v(X0, Y0, u0, v0, al); this.v(X1, Y1, u1, v0, al); this.v(X2, Y2, u1, v1, al); this.v(X0, Y0, u0, v0, al); this.v(X2, Y2, u1, v1, al); this.v(X3, Y3, u0, v1, al);
      };
      if (R.t && !s) for (const t of R.t) one(t[0], t[1], t[2], t[3]); else if (R.f && !s && Math.abs((m[0] * m[3] - m[1] * m[2]) * w * h) >= MSX_FX_TRIM) for (const P of R.f) this.poly(R, x, y, w, h, P); else one(0, 0, 1, 1);
    },
    // 絵 R の中の4つの角 P(0〜1)を、その場所のまま置く
    poly(R, x, y, w, h, P) {
      if (n + 6 * F > fd.length) return; const m = this.M, o = Math.min(1, this.a), Q = P.map(([u, v]) => { const a = x + w * u, b = y + h * v; return [m[0] * a + m[2] * b + m[4], m[1] * a + m[3] * b + m[5], (R.x + 0.5 + (R.w - 1) * u) / A, (R.y + 0.5 + (R.h - 1) * v) / A]; });
      if (Math.max(Q[0][0], Q[1][0], Q[2][0], Q[3][0]) < 0 || Math.min(Q[0][0], Q[1][0], Q[2][0], Q[3][0]) > W || Math.max(Q[0][1], Q[1][1], Q[2][1], Q[3][1]) < 0 || Math.min(Q[0][1], Q[1][1], Q[2][1], Q[3][1]) > H) return;
      for (const i of [0, 1, 2, 0, 2, 3]) this.v(Q[i][0], Q[i][1], Q[i][2], Q[i][3], o);
    },
    // 折れ線を1本の帯で描く。k = 幅方向の断面の絵(横長)。w0 → w1 = はじめと終わりの太さ。a0・a1 = 濃さ
    strip(P, w0, w1, k, a0 = 1, a1 = a0) {
      const R = at(k), N = P.length; if (!R || N < 2 || (a0 <= 0.004 && a1 <= 0.004)) return; const m = this.M, z = Math.hypot(m[0], m[1]), vy = (R.y + R.h / 2) / A, u0 = (R.x + 0.5) / A, u1 = (R.x + R.w - 0.5) / A; let q = null;
      const Q = P.map(([x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]);
      for (let i = 0; i < N; i++) {
        const a = Q[Math.max(0, i - 1)], b = Q[Math.min(N - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, f = i / (N - 1), w = (w0 + (w1 - w0) * f) / 2 * z, nx = -(b[1] - a[1]) / L * w, ny = (b[0] - a[0]) / L * w, l = [Q[i][0] + nx, Q[i][1] + ny, Q[i][0] - nx, Q[i][1] - ny, Math.max(0, Math.min(1, a0 + (a1 - a0) * f))];
        if (q && n + 6 * F <= fd.length) { this.v(q[0], q[1], u0, vy, q[4]); this.v(q[2], q[3], u1, vy, q[4]); this.v(l[2], l[3], u1, vy, l[4]); this.v(q[0], q[1], u0, vy, q[4]); this.v(l[2], l[3], u1, vy, l[4]); this.v(l[0], l[1], u0, vy, l[4]); }
        q = l;
      }
    },
    // 4つの角で置く(めくれるページ・かたむく板)。P = [左上, 右上, 右下, 左下]
    quad(k, P, s, al = 1) { const R = at(k); if (!R || n + 6 * F > fd.length) return; const m = this.M, [a0, b0, a1, b1] = s || [0, 0, 1, 1], Q = P.map(([x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]), u0 = (R.x + 0.5 + (R.w - 1) * a0) / A, u1 = (R.x + 0.5 + (R.w - 1) * a1) / A, v0 = (R.y + 0.5 + (R.h - 1) * b0) / A, v1 = (R.y + 0.5 + (R.h - 1) * b1) / A, o = Math.min(1, this.a * al); if (o <= 0.004) return; this.v(Q[0][0], Q[0][1], u0, v0, o); this.v(Q[1][0], Q[1][1], u1, v0, o); this.v(Q[2][0], Q[2][1], u1, v1, o); this.v(Q[0][0], Q[0][1], u0, v0, o); this.v(Q[2][0], Q[2][1], u1, v1, o); this.v(Q[3][0], Q[3][1], u0, v1, o); },
    // 絵を細かい升に分けて、升の角を f(u, v) → [dx, dy] だけずらして描く(体のへこみ・波打ち)
    mesh(k, x, y, w, h, f, nx = 9, ny = 11) { const G = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, [a, b] = f(u, v); G.push([x + w * u + a, y + h * v + b]); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; this.quad(k, [G[a], G[a + 1], G[a + nx + 2], G[a + nx + 1]], [i / nx, j / ny, (i + 1) / nx, (j + 1) / ny]); } },
    // 横長の絵を、折れ線にそって曲げてのばす(腕・尾・舌)。W = 点ごとの太さ / U = 点ごとの絵の位置(0 根もと 〜 1 先)
    bend(k, P, W2, U, al = 1) { let q = null; const N = P.length; for (let i = 0; i < N; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = W2[i] / 2, nx = (b[1] - a[1]) / L * w, ny = -(b[0] - a[0]) / L * w, e = [[P[i][0] + nx, P[i][1] + ny], [P[i][0] - nx, P[i][1] - ny]]; if (q) this.quad(k, [q[0], e[0], e[1], q[1]], [U[i - 1], 0, U[i], 1], al); q = e; } },
    resize(w, h) { W = w; H = h; this.W = w; this.H = h; if (!dead) fitS(); },
    solid() { cut = n; }, // ここまでに描いた物(会場)は透けない。重ね合わせの計算を省く
    begin() { cut = 0; this.suf = ''; this.dim = 0; n = 0; this.M = [1, 0, 0, 1, 0, 0]; this.st = []; this.a = 1; this.add = 0; this.tint = 0; },
    flush() { if (dead) return; gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT); if (!n) return; if (!cut) gl.useProgram(pr.q); gl.bufferSubData(gl.ARRAY_BUFFER, 0, fd.subarray(0, n)); if (cut) { gl.useProgram(p0.q); { const k = this.dim || 0; gl.uniform4f(ud0, 0.04 * k, 0.024 * k, 0.094 * k, 1 - k); } gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLES, 0, cut / F); gl.enable(gl.BLEND); gl.useProgram(pr.q); } if (n > cut) gl.drawArrays(gl.TRIANGLES, cut / F, (n - cut) / F); },
    quads: () => n / F / 6, used: () => Math.round(area / A / A * 100), missed: () => miss,
    lost: () => dead || gl.isContextLost(),
    free() { if (dead) return; dead = true; map.clear(); battleFxBoostReleaseGL(gl); try { canvas.width = 1; canvas.height = 1; } catch (_) {} },
  };
  return c;
};
