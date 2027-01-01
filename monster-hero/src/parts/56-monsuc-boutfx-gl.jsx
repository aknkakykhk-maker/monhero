// ===== モンサクの試合の新しい演出: 描く道具(2026-12-23 社長「もんさくばとるもあぶでのなかにいれたい」) =====
// 会場・2体・技の絵を、1枚の面(WebGL)へ1回の命令で描く。canvas 2D に近い書き方で受け取る。にじみや小さな面の重ねは使わない(軽さのため)
//   使えない端末・途中で失った時は null / lost()。呼ぶ側(MsxBoutStage)は今までの画面へ戻る
//   絵は試合の前に1枚の大きな面へ置き、置いたら元の canvas を手放す(メモリ)
const MSX_FX_VS = 'attribute vec2 p,u;attribute vec4 k,c;varying vec2 vu;varying vec4 vk,vc;uniform vec2 s;void main(){vu=u;vk=k;vc=c;gl_Position=vec4(p.x/s.x*2.-1.,1.-p.y/s.y*2.,0.,1.);}';
// 色 = 絵 × k(濃さと、掛ける色)+ 形 × c(塗りつぶす色)。枝分かれをさせず、1画素の計算を最小にする
const MSX_FX_FS = 'precision mediump float;varying vec2 vu;varying vec4 vk,vc;uniform sampler2D t;void main(){vec4 x=texture2D(t,vu);gl_FragColor=x*vk+x.a*vc;}';
const MSX_FX_FS0 = 'precision mediump float;varying vec2 vu;uniform sampler2D t;uniform lowp vec4 d;void main(){gl_FragColor=texture2D(t,vu)*d.a+vec4(d.rgb,0.);}'; // 会場(透けない)。d = 場を暗くする分(暗い幕を上から重ねずに済む)
// 場の灯り(大きな光の玉)を混ぜた会場。l = 玉の真ん中と、半径の逆数 / e = 灯りの色と、下を隠す濃さ。m = 玉の絵(tex の orb)と同じ坂
const MSX_FX_VS1 = 'attribute vec2 p,u;varying vec2 vu,vl;uniform vec2 s;uniform vec4 l;void main(){vu=u;vl=(p-l.xy)*l.zw;gl_Position=vec4(p.x/s.x*2.-1.,1.-p.y/s.y*2.,0.,1.);}';
const MSX_FX_FS1 = 'precision mediump float;varying vec2 vu,vl;uniform sampler2D t;uniform lowp vec4 d,e;void main(){float r=min(length(vl),1.),m=max(min(1.-.9333*r,1.1486-1.4286*r),.6286*(1.-r));gl_FragColor=(texture2D(t,vu)*d.a+vec4(d.rgb,0.))*(1.-e.a*m)+vec4(e.rgb*m,0.);}';
const MSX_FX_LAMP = [-1, -0.72, -0.46, -0.22, 0, 0.22, 0.46, 0.72, 1]; // 光の玉を割る線(半径に対する割合)
const MSX_FX_ATLAS = 2048;
const MSX_FX_QUADS = 3200;     // 1コマに置ける四角の数。超えた分は描かない(送るのは使った分だけ。体を細かい升で動かすビートクエストの28体の技で、分身の技が2430まで使う)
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
  const vs = sh(gl.VERTEX_SHADER, MSX_FX_VS), mk = (f, v = vs) => { const q = gl.createProgram(); gl.attachShader(q, v); gl.attachShader(q, sh(gl.FRAGMENT_SHADER, f)); ['p', 'u', 'k', 'c'].forEach((n, i) => gl.bindAttribLocation(q, i, n)); gl.linkProgram(q); return gl.getProgramParameter(q, gl.LINK_STATUS) ? { q, s: gl.getUniformLocation(q, 's') } : null; }, pr = mk(MSX_FX_FS), p0 = mk(MSX_FX_FS0), p1 = mk(MSX_FX_FS1, sh(gl.VERTEX_SHADER, MSX_FX_VS1));
  if (!pr || !p0 || !p1) { battleFxBoostReleaseGL(gl); return null; }
  const F = 6, buf = new ArrayBuffer(MSX_FX_QUADS * 6 * F * 4), fd = new Float32Array(buf), ud = new Uint32Array(buf);
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
  [[0, 2, gl.FLOAT, false, 0], [1, 2, gl.FLOAT, false, 8], [2, 4, gl.UNSIGNED_BYTE, true, 16], [3, 4, gl.UNSIGNED_BYTE, true, 20]].forEach(([i, n, t, z, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, z, F * 4, o); });
  const ud0 = gl.getUniformLocation(p0.q, 'd'), u1 = ['d', 'e', 'l'].map((k) => gl.getUniformLocation(p1.q, k)); const fitS = () => { for (const x of [p0, p1, pr]) { gl.useProgram(x.q); gl.uniform2f(x.s, W, H); } }; fitS(); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0.06, 0.04, 0.1, 1);
  const A = MSX_FX_ATLAS, tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, A, A, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((p) => gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE)); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((p) => gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR));
  const map = new Map(); let n = 0, dead = false, area = 0, miss = 0, cut = 0, back = null, base = null; const free = [[0, 0, A, A]]; // 面の空いている四角 [左, 上, 幅, 高さ]
  // 空きは、重なりを許した「入る限り大きい四角」で覚える(置いた四角にかかる空きを、上下左右の4つに割り直す)。細切れになりにくい
  const place = (w, h) => {
    let b = -1, m = 1e9; free.forEach(([, , fw, fh], i) => { if (fw >= w && fh >= h) { const q = Math.min(fw - w, fh - h); if (q < m) { m = q; b = i; } } }); if (b < 0) return null; const [x, y] = free[b], out = [];
    for (const f of free) { const [a, t, fw, fh] = f; if (x >= a + fw || x + w <= a || y >= t + fh || y + h <= t) { out.push(f); continue; } if (x > a) out.push([a, t, x - a, fh]); if (x + w < a + fw) out.push([x + w, t, a + fw - x - w, fh]); if (y > t) out.push([a, t, fw, y - t]); if (y + h < t + fh) out.push([a, y + h, fw, t + fh - y - h]); }
    const has = (p, q) => q[0] >= p[0] && q[1] >= p[1] && q[0] + q[2] <= p[0] + p[2] && q[1] + q[3] <= p[1] + p[3]; free.length = 0; out.forEach((q, i) => { if (!out.some((p, k) => k !== i && has(p, q) && (k < i || !has(q, p)))) free.push(q); });
    return [x, y];
  };
  // 大きな絵の、何も描いていない升は塗らない(8分の1に縮めて調べる)
  const tilesOf = (im, w, h, N = 10) => {
    if (w < 160 || h < 160) return null;
    const sw = Math.max(N, Math.round(w / 8)), shh = Math.max(N, Math.round(h / 8)), k = msxFxCanvas(sw, shh, (x) => x.drawImage(im, 0, 0, sw, shh)); let d = null;
    try { d = k.getContext('2d').getImageData(0, 0, sw, shh).data; } catch (_) { return null; }
    const T = []; let area = 0;
    for (let j = 0; j < N; j++) { const y0 = Math.floor(shh * j / N), y1 = Math.ceil(shh * (j + 1) / N); let st = -1; for (let i = 0; i <= N; i++) { let on = false; if (i < N) { const x0 = Math.max(0, Math.floor(sw * i / N) - 1), x1 = Math.min(sw, Math.ceil(sw * (i + 1) / N) + 1); for (let y = Math.max(0, y0 - 1); y < Math.min(shh, y1 + 1) && !on; y++) for (let x = x0; x < x1; x++) if (d[(y * sw + x) * 4 + 3] > 2) { on = true; break; } } if (on && st < 0) st = i; if (!on && st >= 0) { T.push([st / N, j / N, i / N, (j + 1) / N]); area += (i - st) / N / N; st = -1; } } }
    k.width = k.height = 1; return area < 0.88 ? T : null;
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
        gl.texSubImage2D(gl.TEXTURE_2D, 0, px, py, gl.RGBA, gl.UNSIGNED_BYTE, im); map.set(k, { x: px, y: py, w, h, t: tilesOf(im, w, h), t2: k === 'rays' ? tilesOf(im, w, h, 20) : null /* 集中線は細い筋なので、mix の技では升を細かくして塗る所を減らす */, snap: !!(this.snapOf && this.snapOf(k)), body: !!this.snapOf && /^mA0[cx]?$/.test(k), form: this.forms && this.forms.get(k.replace(/@.*$/, '')) });
        if (im.getContext) { im.width = 1; im.height = 1; } // 元の絵は手放す
      }
      gl.flush(); return ok; // 絵の受け渡しを貯めない(貯めると、最初の1コマで全部まとめて待つ)
    },
    // 面がいっぱいの時の片づけ。mark = ここまで置いた絵(会場・2体・共通)は残す、の印。wipe = 印の後に置いた技の絵を全部外して、空きを印の時に戻す
    mark() { base = { free: free.map((q) => [...q]), keys: new Set(map.keys()), area }; this.kept = (k) => base.keys.has(k); }, kept: null, // kept(名前) = 片づけても残る絵か。印を付けるまでは null(片づけは働かない)
    wipe() { if (dead || !base) return false; for (const k of [...map.keys()]) if (!base.keys.has(k)) map.delete(k); free.splice(0, free.length, ...base.free.map((q) => [...q])); area = base.area; return true; },
    // 本番の前に、2つの描き方を1画素だけ使っておく(はじめて使う時の準備が、最初の1コマに重ならないように)
    warm() { if (dead) return; gl.viewport(0, 0, 1, 1); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array([0, 0, 0, 0, 0, 0, W, 0, 0, 0, 0, 0, 0, H, 0, 0, 0, 0])); gl.useProgram(p0.q); gl.uniform4f(ud0, 0, 0, 0, 1); gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND); gl.useProgram(p1.q); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.useProgram(pr.q); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.flush(); },
    save() { this.st.push([...this.M, this.a]); }, restore() { const s = this.st.pop(); this.a = s.pop(); this.M = s; },
    translate(x, y) { const m = this.M; m[4] += m[0] * x + m[2] * y; m[5] += m[1] * x + m[3] * y; },
    rotate(r) { const [a, b, c1, d] = this.M, C = Math.cos(r), S = Math.sin(r); this.M[0] = a * C + c1 * S; this.M[1] = b * C + d * S; this.M[2] = c1 * C - a * S; this.M[3] = d * C - b * S; },
    scale(x, y) { const m = this.M; m[0] *= x; m[1] *= x; m[2] *= y; m[3] *= y; },
    v(x, y, u, v, al) { fd[n] = x; fd[n + 1] = y; fd[n + 2] = u; fd[n + 3] = v; const A8 = al * 255 | 0, w = this.add ? 0 : A8, t = this.tint, m = t >>> 24; if (!m) { ud[n + 4] = (A8 | A8 << 8 | A8 << 16 | w << 24) >>> 0; ud[n + 5] = 0; } else { const q = ((t & 255) * al | 0) | ((t >> 8 & 255) * al | 0) << 8 | ((t >> 16 & 255) * al | 0) << 16; if (m === 255) { ud[n + 4] = (w << 24) >>> 0; ud[n + 5] = q; } else { ud[n + 4] = (q | w << 24) >>> 0; ud[n + 5] = 0; } } n += F; },
    // 絵 k を (x, y, w, h) へ。s = 絵の中の範囲 [左, 上, 右, 下](0〜1)
    img(k, x, y, w, h, s) {
      if (this.ext && k === 'rays') { const e = 1 / this.ext.z; x -= w * (e - 1) / 2; y -= h * (e - 1) / 2; w *= e; h *= e; }
      let R = at(k); if (!R || this.a <= 0.004) return; if (R.mute || (this.hush && k === 'crack')) return; if (!s && cut && this.mix && ((k === 'white' && this.veil(x, y, w, h)) || (k === 'orb' && this.lamp(x, y, w, h)))) return; const on9 = R.on; if (s && (R.form || (R.wear && !this.net)) && !(s[0] > 0 || s[1] > 0 || s[2] < 1 || s[3] < 1)) s = null; /* 絵の全部を指す範囲は、範囲なしと同じ(体の形を動かす型と、後ろと前へ重ねる装備が効くように) */ if (R.body && this.tint >>> 24 !== 255) { if (this.a >= 0.9) this.full = 2; else if (this.solo && this.a < 0.6) return; } if (R.snap && this.a < 0.97) { if (this.a < 0.5) return; const a9 = this.a; this.a = 1; this.img(k, x, y, w, h, s); this.a = a9; return; } if (R.form && !s && !this.bare && R.form(this, k, x, y, w, h)) return; if (s && R.wear && R.wear.flat && !this.bare && !this.net) R = at(R.wear.flat) || R; /* 体を切り分けて描く時は、装備も一緒に焼いた1枚から切る */ const wr = R.wear && !s && !this.bare ? R.wear : null; if (wr) wr.under(this, x, y, w, h); if (R.on && R.on.live && !s && !this.bare && R.on.live(this, x, y, w, h)) { if (wr && !wr.first) wr.over(this, x, y, w, h); return; } /* 武器を振っている間は、腕と武器を動かした体を代わりに描く */ const m = this.M;
      const one = (f0, g0, f1, g1) => {
        if (n + 6 * F > fd.length) return; const xa = x + w * f0, xb = x + w * f1, ya = y + h * g0, yb = y + h * g1;
        const X0 = m[0] * xa + m[2] * ya + m[4], Y0 = m[1] * xa + m[3] * ya + m[5], X1 = m[0] * xb + m[2] * ya + m[4], Y1 = m[1] * xb + m[3] * ya + m[5], X2 = m[0] * xb + m[2] * yb + m[4], Y2 = m[1] * xb + m[3] * yb + m[5], X3 = m[0] * xa + m[2] * yb + m[4], Y3 = m[1] * xa + m[3] * yb + m[5];
        if (Math.max(X0, X1, X2, X3) < 0 || Math.min(X0, X1, X2, X3) > W || Math.max(Y0, Y1, Y2, Y3) < 0 || Math.min(Y0, Y1, Y2, Y3) > H) return;
        const [a0, b0, a1, b1] = s || [0, 0, 1, 1], ux = (q) => (R.x + 0.5 + (R.w - 1) * (a0 + (a1 - a0) * q)) / A, vy = (q) => (R.y + 0.5 + (R.h - 1) * (b0 + (b1 - b0) * q)) / A, u0 = ux(f0), u1 = ux(f1), v0 = vy(g0), v1 = vy(g1), al = Math.min(1, this.a);
        this.v(X0, Y0, u0, v0, al); this.v(X1, Y1, u1, v0, al); this.v(X2, Y2, u1, v1, al); this.v(X0, Y0, u0, v0, al); this.v(X2, Y2, u1, v1, al); this.v(X3, Y3, u0, v1, al);
      };
      if (R.t && !s) for (const t of (this.mix && R.t2) || R.t) one(t[0], t[1], t[2], t[3]); else one(0, 0, 1, 1);
      if (wr && wr.first) wr.over(this, x, y, w, h); const o = this.bare ? null : on9; if (o && !o.off && !(this.snapOf && this.a < 0.6) /* 薄い残像には、武器を付けない */) { const [a0, b0, a1, b1] = s || [0, 0, 1, 1]; if (o.gx >= a0 && o.gx < a1 && o.gy >= b0 && o.gy < b1) { const zx = w / (a1 - a0), zy = h / (b1 - b0); this.img(o.lit && o.lit[1] === o.k && this.tint >>> 24 === 255 && map.has(o.lit[0]) ? o.lit[0] /* 1色で光らせる時は、体と重なる所を抜いた絵。重なった所だけ2度光って、四角い切れ目に見えるのを防ぐ */ : o.k, x + (o.x - a0) * zx, y + (o.y - b0) * zy, o.w * zx, o.h * zy); } }
      if (wr && !wr.first) wr.over(this, x, y, w, h);
    },
    // 絵 k を描く時に、いつも一緒に重ねる絵 o をひも付ける(手に持った武器)。o = { k, x, y, w, h … k の絵に対する割合の場所, gx, gy … 握る所。絵の一部だけを描く時は、握る所が入っている時だけ重ねる }
    join(k, o) { const R = map.get(k); if (R && map.has(o.k)) R.on = o; },
    // 絵 k の代わりに、体の形を動かして描く(ビートクエストの28体の技。39-beat-quest-form.jsx)。fn が真を返した時は、k は描かない
    form(k, fn) { const R = map.get(k); if (R) R.form = fn; }, mute(k) { const R = map.get(k); if (R) R.mute = true; }, // mute … この絵は描かない(振り付けの腕の代わりに、型の腕が動く時)
    forms: null, // Map(絵の名前 → form の fn)。技の間だけ置く絵(パンドラの天使と悪魔)は、置くたびにひも付ける
    full: 0, solo: 0, // 1 の間、技を出す体がはっきり見えている: 前の形の薄い体(残像)は描かない
    // snapOf(名前)が真の絵(腕・手)は、薄く重ねない。濃さが半分より下なら描かず、半分から上なら濃く描く(前の形と次の形が二重に見えない。ビートクエストの28体の技だけ)
    snapOf: null,
    // 絵 k の後ろと前に、いつも一緒に描く物(ビートクエストの装備。39-beat-quest-wear.jsx)
    wear(k, o) { const R = map.get(k); if (R) R.wear = o; },
    // 折れ線を1本の帯で描く。k = 幅方向の断面の絵(横長)。w0 → w1 = はじめと終わりの太さ。a0・a1 = 濃さ
    strip(P, w0, w1, k, a0 = 1, a1 = a0) {
      const R = at(k), N = P.length; if (!R || R.mute || N < 2 || (a0 <= 0.004 && a1 <= 0.004)) return; const m = this.M, z = Math.hypot(m[0], m[1]), vy = (R.y + R.h / 2) / A, u0 = (R.x + 0.5) / A, u1 = (R.x + R.w - 0.5) / A; let q = null;
      const Q = P.map(([x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]);
      if (this.snapOf && N <= 3 && k === 'halo' && a0 === a1 && a0 > 0.02 && Math.abs(Q[0][1] - Q[N - 1][1]) < 2 && Math.abs(Q[0][0] - Q[N - 1][0]) > W * 0.45) { const [i, j] = Q[0][0] < Q[N - 1][0] ? [0, N - 1] : [N - 1, 0]; Q[i][0] = Math.min(Q[i][0], -80); Q[j][0] = Math.max(Q[j][0], W + 80); } // 地面に敷く横長の光は、画面の端まで(ビートクエストの28体の技だけ。四角い切れ目を見せない)
      if (this.ext && N <= 4) { const top = (a, b, w, al) => { const dx = a[0] - b[0], dy = a[1] - b[1]; if (w <= 3 || al <= 0.03 || dy > -8 || Math.abs(dx) > -dy * 1.6 || (a[1] - this.ext.ty) / this.ext.z > 0 || (N > 2 && Math.abs((Q[0][0] - Q[1][0]) * (Q[N - 1][1] - Q[0][1]) - (Q[0][1] - Q[1][1]) * (Q[N - 1][0] - Q[0][0])) > 40 * Math.hypot(Q[0][0] - Q[N - 1][0], Q[0][1] - Q[N - 1][1]))) return a; const k = Math.max(0, (a[1] + 60) / -dy); return [a[0] + dx * k, a[1] + dy * k]; }, A0 = top(Q[0], Q[1], w0, a0), Z0 = top(Q[N - 1], Q[N - 2], w1, a1); Q[0] = A0; Q[N - 1] = Z0; } // まっすぐ上へ抜ける帯だけ(輪の弧は、のばすと余計な線になる)
      for (let i = 0; i < N; i++) {
        const a = Q[Math.max(0, i - 1)], b = Q[Math.min(N - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, f = i / (N - 1), w = (w0 + (w1 - w0) * f) / 2 * z, nx = -(b[1] - a[1]) / L * w, ny = (b[0] - a[0]) / L * w, l = [Q[i][0] + nx, Q[i][1] + ny, Q[i][0] - nx, Q[i][1] - ny, Math.max(0, Math.min(1, a0 + (a1 - a0) * f))];
        if (q && n + 6 * F <= fd.length) { this.v(q[0], q[1], u0, vy, q[4]); this.v(q[2], q[3], u1, vy, q[4]); this.v(l[2], l[3], u1, vy, l[4]); this.v(q[0], q[1], u0, vy, q[4]); this.v(l[2], l[3], u1, vy, l[4]); this.v(l[0], l[1], u0, vy, l[4]); }
        q = l;
      }
    },
    // 4つの角で置く(めくれるページ・かたむく板)。P = [左上, 右上, 右下, 左下]
    quad(k, P, s, al = 1) { let R = at(k); if (!R || R.mute || n + 6 * F > fd.length) return; if (R.wear && R.wear.flat && !this.bare && !this.net) R = at(R.wear.flat) || R; const m = this.M, [a0, b0, a1, b1] = s || [0, 0, 1, 1], Q = P.map(([x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]), u0 = (R.x + 0.5 + (R.w - 1) * a0) / A, u1 = (R.x + 0.5 + (R.w - 1) * a1) / A, v0 = (R.y + 0.5 + (R.h - 1) * b0) / A, v1 = (R.y + 0.5 + (R.h - 1) * b1) / A, o9 = Math.min(1, this.a * al), o = R.snap ? (o9 < 0.5 ? 0 : 1) : o9; if (o <= 0.004) return; this.v(Q[0][0], Q[0][1], u0, v0, o); this.v(Q[1][0], Q[1][1], u1, v0, o); this.v(Q[2][0], Q[2][1], u1, v1, o); this.v(Q[0][0], Q[0][1], u0, v0, o); this.v(Q[2][0], Q[2][1], u1, v1, o); this.v(Q[3][0], Q[3][1], u0, v1, o); },
    // 絵を細かい升に分けて、升の角を f(u, v) → [dx, dy] だけずらして描く(体のへこみ・波打ち)
    mesh(k, x, y, w, h, f, nx = 9, ny = 11) { const wr = !this.bare && (at(k) || {}).wear; if (wr) wr.bend(this, x, y, w, h, f, true); const net9 = this.net; this.net = true; /* 装備は、上で別に曲げて重ねている */ const G = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, [a, b] = f(u, v); G.push([x + w * u + a, y + h * v + b]); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; this.quad(k, [G[a], G[a + 1], G[a + nx + 2], G[a + nx + 1]], [i / nx, j / ny, (i + 1) / nx, (j + 1) / ny]); } this.net = net9; const R = at(k), o = R && R.on; if (o && !o.off) this.mesh(o.k, x + o.x * w, y + o.y * h, o.w * w, o.h * h, (u, v) => f(o.x + u * o.w, o.y + v * o.h), 5, 7); if (wr) wr.bend(this, x, y, w, h, f, false); },
    // 横長の絵を、折れ線にそって曲げてのばす(腕・尾・舌)。W = 点ごとの太さ / U = 点ごとの絵の位置(0 根もと 〜 1 先)
    bend(k, P, W2, U, al = 1) { let q = null; const N = P.length; for (let i = 0; i < N; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = W2[i] / 2, nx = (b[1] - a[1]) / L * w, ny = -(b[0] - a[0]) / L * w, e = [[P[i][0] + nx, P[i][1] + ny], [P[i][0] - nx, P[i][1] - ny]]; if (q) this.quad(k, [q[0], e[0], e[1], q[1]], [U[i - 1], 0, U[i], 1], al); q = e; } },
    resize(w, h) { W = w; H = h; this.W = w; this.H = h; if (!dead) fitS(); },
    solid() { cut = n; }, // ここまでに描いた物(会場)は透けない。重ね合わせの計算を省く
    // ここまでに描いた物の上へ、画面いっぱいの色 [r, g, b](0〜1)を濃さ a で敷く。幕を1枚重ねずに、会場を描く計算と、会場の後に描いた物(観客・かがり火・影など)の色へ、同じだけ混ぜる(塗る広さが1画面ぶん減る。見え方は同じ)。
    //   1画素の式: 幕なしの色を C + (1 - α)B とすると、幕の後は C(1 - a) + αqa + (1 - α)(B(1 - a) + qa)。B が会場、C と α が後から描いた物
    //   足し算で光る物(濃さ0で色だけ足す)が混じっている時は、明るさの頭打ちで色が変わるので false。呼ぶ側で幕を重ねる
    wash(q, a) {
      if (!cut || (!this.mix && n !== cut) || this.lit || this.glows()) return false;
      const w = this.wq || [0, 0, 0, 0], k = 1 - a, [r, g, b] = [q[0] * a, q[1] * a, q[2] * a]; this.wq = [w[0] * k + r, w[1] * k + g, w[2] * k + b, 1 - (1 - w[3]) * k];
      for (let i = cut; i < n; i += F) { const x = ud[i + 4], y = ud[i + 5], A8 = (x >>> 24) + (y >>> 24); if (!A8) continue; ud[i + 4] = ((x & 255) * k + 0.5 | (x >> 8 & 255) * k + 0.5 << 8 | (x >> 16 & 255) * k + 0.5 << 16 | (x >>> 24) << 24) >>> 0; ud[i + 5] = ((y & 255) * k + A8 * r + 0.5 | (y >> 8 & 255) * k + A8 * g + 0.5 << 8 | (y >> 16 & 255) * k + A8 * b + 0.5 << 16 | (y >>> 24) << 24) >>> 0; }
      return true;
    },
    glows() { for (let i = cut; i < n; i += F) if (!(ud[i + 4] >>> 24) && !(ud[i + 5] >>> 24) && ud[i + 4] | ud[i + 5]) return true; return false; }, // 会場の後に、足し算で光る物を描いたか
    // 背景(会場・大技の空間)のすぐ上に置く大きな光の玉(技の場の灯り)も、重ねずに混ぜる。会場は塗る計算の中で(MSX_FX_FS1)、会場の後に描いた物(観客・影・集中線など)は角の色へ。大きい四角は、光の玉にそって割る
    //   lit = いまの灯り(1コマに1つ。2つ目からは重ねて描く)/ bedN = 背景を描き終えた所(舞台が bed() で印を付ける)。その後に何か描いていたら false(呼ぶ側で玉を重ねる)
    //   mix = この混ぜ方を使うか。場の色と大きい主役を足した技(行の mix)だけ。ほかの技は、前からの重ね方のまま(1画素も変えない)
    mix: false, lit: 0, bedN: -1, bed() { this.bedN = n; },
    lamp(x, y, w, h) {
      const m = this.M, t = this.tint; if (!cut || this.lit || n !== this.bedN || n > fd.length * 0.5 || m[1] || m[2] || this.glows()) return false;
      const rx = Math.abs(m[0] * w) / 2, ry = Math.abs(m[3] * h) / 2, cx = m[0] * (x + w / 2) + m[4], cy = m[3] * (y + h / 2) + m[5]; if (rx < 60 || ry < 60) return false; if (cx + rx < 0 || cx - rx > W || cy + ry < 0 || cy - ry > H) return true;
      const a = Math.min(1, this.a), keep1 = this.add ? 0 : a, L = t ? [t & 255, t >> 8 & 255, t >> 16 & 255] : [255, 255, 255], N9 = n;
      this.lit = { l: [cx, cy, 1 / rx, 1 / ry], e: [L[0] / 255 * a, L[1] / 255 * a, L[2] / 255 * a, keep1] }; if (n === cut) return true;
      if (!back) { back = new ArrayBuffer(buf.byteLength); } const f2 = new Float32Array(back, 0, N9), u2 = new Uint32Array(back, 0, N9); f2.set(fd.subarray(cut, N9), cut); n = cut; // 会場の後に描いた物は、角の色へ混ぜる
      const put = (X, Y, U, V, i) => { let K = u2[i + 4], C = u2[i + 5]; const d = Math.sqrt(((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2); if (d < 1) { const p = d < 0.3 ? 1 - d * 0.9333 : d < 0.65 ? 0.72 - (d - 0.3) * 1.4286 : 0.22 - (d - 0.65) * 0.6286, k = 1 - keep1 * p, q = a * p * ((K >>> 24) + (C >>> 24)) / 255; K = ((K & 255) * k + 0.5 | (K >> 8 & 255) * k + 0.5 << 8 | (K >> 16 & 255) * k + 0.5 << 16 | (K >>> 24) << 24) >>> 0; C = (Math.min(255, (C & 255) * k + L[0] * q + 0.5) | Math.min(255, (C >> 8 & 255) * k + L[1] * q + 0.5) << 8 | Math.min(255, (C >> 16 & 255) * k + L[2] * q + 0.5) << 16 | (C >>> 24) << 24) >>> 0; } fd[n] = X; fd[n + 1] = Y; fd[n + 2] = U; fd[n + 3] = V; ud[n + 4] = K; ud[n + 5] = C; n += F; };
      const cuts = (p, q, c0, r, hi) => { const lo = Math.max(Math.min(p, q), -1), up = Math.min(Math.max(p, q), hi + 1), o = [lo]; for (const e of MSX_FX_LAMP) { const v = c0 + e * r; if (v > lo + 6 && v < up - 6) o.push(v); } o.push(up); return o; };
      for (let i = cut; i < N9; i += 6 * F) {
        const x0 = f2[i], y0 = f2[i + 1], x1 = f2[i + 2 * F], y1 = f2[i + 2 * F + 1], far9 = Math.max(x0, x1) < cx - rx || Math.min(x0, x1) > cx + rx || Math.max(y0, y1) < cy - ry || Math.min(y0, y1) > cy + ry;
        if (far9 || f2[i + F + 1] !== y0 || f2[i + F] !== x1 || Math.abs(x1 - x0) < 1 || Math.abs(y1 - y0) < 1 || (Math.abs(x1 - x0) < rx * 0.36 && Math.abs(y1 - y0) < ry * 0.36)) { for (let j = 0; j < 6; j++) { const o = i + j * F; if (n + F <= fd.length) put(f2[o], f2[o + 1], f2[o + 2], f2[o + 3], o); } continue; }
        const u0 = f2[i + 2], v0 = f2[i + 3], ku = (f2[i + 2 * F + 2] - u0) / (x1 - x0), kv = (f2[i + 2 * F + 3] - v0) / (y1 - y0), XS = cuts(x0, x1, cx, rx, W), YS = cuts(y0, y1, cy, ry, H);
        for (let b = 0; b < YS.length - 1; b++) for (let e = 0; e < XS.length - 1; e++) { if (n + 6 * F + (N9 - i) > fd.length) break; const A9 = XS[e], B9 = XS[e + 1], C9 = YS[b], D9 = YS[b + 1], U0 = u0 + (A9 - x0) * ku, U1 = u0 + (B9 - x0) * ku, V0 = v0 + (C9 - y0) * kv, V1 = v0 + (D9 - y0) * kv; if (((A9 + B9) / 2 - cx) * ((C9 + D9) / 2 - cy) > 0) { put(A9, C9, U0, V0, i); put(B9, C9, U1, V0, i); put(B9, D9, U1, V1, i); put(A9, C9, U0, V0, i); put(B9, D9, U1, V1, i); put(A9, D9, U0, V1, i); } else { put(A9, C9, U0, V0, i); put(B9, C9, U1, V0, i); put(A9, D9, U0, V1, i); put(B9, C9, U1, V0, i); put(B9, D9, U1, V1, i); put(A9, D9, U0, V1, i); } }
      }
      return true;
    },
    // 画面をすっかりおおう無地の白(技の場の色・暗い幕)は、上の wash で敷く。敷けた時だけ true
    veil(x, y, w, h) { const m = this.M, t = this.tint; if (this.add || m[1] || m[2] || this.a > 1) return false; const a = m[0] * x + m[4], b = a + m[0] * w, d = m[3] * y + m[5], e = d + m[3] * h; if (Math.min(a, b) > 0 || Math.max(a, b) < W || Math.min(d, e) > 0 || Math.max(d, e) < H) return false; return this.wash(t ? [(t & 255) / 255, (t >> 8 & 255) / 255, (t >> 16 & 255) / 255] : [1, 1, 1], this.a); },
    // ext = { z, tx, ty }(引いている間だけ・ビートクエストの28体の技): ふだんの画面の上の外で終わるまっすぐな光の帯は、先をのばす。引いた時に、切れた端が見えない
    ext: null, begin() { this.deep = this.mix && this.wq ? this.wq[3] : 0; this.mix = false; /* 前のコマで、会場に敷いた色の濃さ */ cut = 0; this.lit = 0; this.bedN = -1; this.solo = 0; if (this.full) this.full--; this.ext = null; this.suf = ''; this.dim = 0; this.wq = null; n = 0; this.M = [1, 0, 0, 1, 0, 0]; this.st = []; this.a = 1; this.add = 0; this.tint = 0; },
    flush() { if (dead) return; gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT); if (!n) return; if (!cut) gl.useProgram(pr.q); gl.bufferSubData(gl.ARRAY_BUFFER, 0, fd.subarray(0, n)); if (cut) { const o = this.lit, [r, g, b, w] = this.wq || [0, 0, 0, 0], k = (this.dim || 0) * (1 - w); gl.useProgram(o ? p1.q : p0.q); gl.uniform4f(o ? u1[0] : ud0, 0.04 * k + r, 0.024 * k + g, 0.094 * k + b, 1 - k - w); if (o) { gl.uniform4f(u1[1], ...o.e); gl.uniform4f(u1[2], ...o.l); } gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLES, 0, cut / F); gl.enable(gl.BLEND); gl.useProgram(pr.q); } if (n > cut) gl.drawArrays(gl.TRIANGLES, cut / F, (n - cut) / F); },
    quads: () => n / F / 6, used: () => Math.round(area / A / A * 100), missed: () => miss,
    lost: () => dead || gl.isContextLost(),
    free() { if (dead) return; dead = true; map.clear(); battleFxBoostReleaseGL(gl); try { canvas.width = 1; canvas.height = 1; } catch (_) {} },
  };
  return c;
};
