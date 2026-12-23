// 魂格オーラの見本(本体にはまだ入れない)。社長が用意した5枚の炎の絵だけを材料にする。
//   1. 絵を小さく写し、暗い濁りを外して「光」だけにする
//   2. 段階ごとの形に組む(Ⅰ 足元の灯 → Ⅱ 立ちのぼる → Ⅲ 閉じて円環 → Ⅳ 翼 → Ⅴ 翼2対と冠)
//   3. 上へ流れる揺れで12コマに焼き、以後は1体につき1枚の canvas へ写すだけ(filter・blur は使わない)
(function (g) {
  const N = 12, LOOP = 1300, TAU = Math.PI * 2;
  const SRC = ['', 'I_blue', 'II_yellow', 'III_green', 'IV_red', 'V_rainbow'];
  const TINT = ['', '#7cc4ff', '#ffe27a', '#86f0a4', '#ff8a7a', '#ffffff'];
  const mk = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const load = (src) => new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ng; i.src = src; });
  // 形: x,y=足元の中心(升に対する割合) w=幅 rot=傾き top=この高さより上を消す(0=消さない) a=濃さ
  const SHAPE = {
    1: { arch: { y: .9, w: .74, h: .86, top: .5 } },
    2: { arch: { y: .91, w: .8, h: .92, top: .22 } },
    3: { arch: { y: .92, w: .8, h: .86, top: 0 } },
    4: { arch: { y: .92, w: .76, h: .82, top: .2 }, wing: { n: 5, from: .62, to: 1.95, len: .5, wid: .17, y: .56, x: .1 } },
    5: { arch: { y: .93, w: .74, h: .86, top: .12 }, wing: { n: 6, from: .3, to: 2.05, len: .5, wid: .17, y: .54, x: .09 }, crown: 1 },
  };
  const cache = {};
  const bake = async (stage, S, root = '') => {
    const img = await load(`${root}images/effects/soul_rank_${SRC[stage]}.png`);
    const w0 = Math.round(S * .8), h0 = Math.round(w0 * 4 / 3), base = mk(w0, h0), bx = base.getContext('2d', { willReadFrequently: true });
    bx.imageSmoothingQuality = 'high'; bx.drawImage(img, 0, 0, w0, h0);
    const d = bx.getImageData(0, 0, w0, h0), p = d.data;
    for (let i = 0; i < p.length; i += 4) { const m = Math.max(p[i], p[i + 1], p[i + 2], 1), k = 255 / m; p[i] *= k; p[i + 1] *= k; p[i + 2] *= k; p[i + 3] *= Math.pow(m / 255, stage === 5 ? 2.2 : 1.5); }
    bx.putImageData(d, 0, 0);
    const q = SHAPE[stage], arch = mk(w0, h0), ax = arch.getContext('2d'); ax.drawImage(base, 0, 0);
    if (q.arch.top) { ax.globalCompositeOperation = 'destination-in'; const gr = ax.createLinearGradient(0, 0, 0, h0); gr.addColorStop(q.arch.top * .55, '#0000'); gr.addColorStop(Math.min(1, q.arch.top + .22), '#000'); ax.fillStyle = gr; ax.fillRect(0, 0, w0, h0); }
    const st = mk(S), sx = st.getContext('2d', { willReadFrequently: true });
    // 羽根・冠 = 絵のいちばん上の1本の炎。付け根へ向けて溶かす
    const fw = Math.round(w0 * .17), fh = Math.round(h0 * .215), fe = mk(fw, fh), fc = fe.getContext('2d'); fc.drawImage(base, w0 * .5 - fw / 2, 0, fw, fh, 0, 0, fw, fh);
    fc.globalCompositeOperation = 'destination-in'; { const gr = fc.createLinearGradient(0, 0, 0, fh); gr.addColorStop(.6, '#000'); gr.addColorStop(1, '#0000'); fc.fillStyle = gr; fc.fillRect(0, 0, fw, fh); }
    fc.globalCompositeOperation = 'source-atop'; { const gr = fc.createLinearGradient(0, 0, fw, 0); gr.addColorStop(.3, '#fff0'); gr.addColorStop(.5, stage === 4 ? '#ffe2b8c0' : '#ffffff60'); gr.addColorStop(.7, '#fff0'); fc.fillStyle = gr; fc.fillRect(0, fh * .2, fw, fh); }
    if (q.wing) for (const sd of [-1, 1]) for (let i = q.wing.n - 1; i >= 0; i--) { const w = q.wing, r = i / (w.n - 1), L = w.len * (1 - .42 * r) * S; sx.save(); sx.translate((.5 + sd * w.x) * S, (w.y + .1 * r) * S); sx.scale(sd, 1); sx.rotate(w.from + (w.to - w.from) * r); sx.globalAlpha = .92; sx.drawImage(fe, -w.wid * S / 2, -L, w.wid * S, L); sx.restore(); }
    sx.drawImage(arch, (.5 - q.arch.w / 2) * S, (q.arch.y - q.arch.h) * S, q.arch.w * S, q.arch.h * S);
    if (q.crown) sx.drawImage(fe, .42 * S, .015 * S, .16 * S, .24 * S);
    const s = sx.getImageData(0, 0, S, S).data, sheet = mk(S * 4, S * 3), hx = sheet.getContext('2d');
    for (let f = 0; f < N; f++) {
      const o = hx.createImageData(S, S), q = o.data, ph = f / N * TAU;
      for (let y = 0; y < S; y++) {
        const v = y / S, up = smooth(.9, .35, v), amp = S * (.003 + .017 * up);
        for (let x = 0; x < S; x++) {
          const u = x / S;
          const fx = x + amp * (Math.sin(v * 13 + u * 5 + ph) + .6 * Math.sin(v * 27 - u * 9 + 2 * ph + 1.3));
          const fy = y + amp * 1.5 * Math.sin(u * 17 + v * 9 + ph + 2) * up;
          const xi = fx | 0, yi = fy | 0; if (xi < 0 || yi < 0 || xi >= S - 1 || yi >= S - 1) continue;
          const tx = fx - xi, ty = fy - yi, a = (yi * S + xi) * 4, b = a + S * 4, w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty;
          const A = s[a + 3] * w00 + s[a + 7] * w10 + s[b + 3] * w01 + s[b + 7] * w11; if (A < 3) continue;
          const lick = 1 + up * (.42 * Math.sin(v * 19 + u * 11 + ph + .7) + .26 * Math.sin(v * 31 - u * 23 + 2 * ph));
          const i = (y * S + x) * 4;
          for (let c = 0; c < 3; c++) q[i + c] = (s[a + c] * s[a + 3] * w00 + s[a + 4 + c] * s[a + 7] * w10 + s[b + c] * s[b + 3] * w01 + s[b + 4 + c] * s[b + 7] * w11) / A;
          q[i + 3] = Math.max(0, Math.min(255, A * lick * (.86 + .14 * lick)));
        }
      }
      hx.putImageData(o, (f % 4) * S, (f / 4 | 0) * S);
      if (f % 3 === 2) await new Promise((r) => setTimeout(r, 0));
    }
    // 円環(Ⅲから): 円盤石の縁の刻みを、光の輪にした物
    let halo = null;
    if (stage >= 3) {
      const H = Math.round(S * (stage === 5 ? .9 : .8)); halo = mk(H); const c = halo.getContext('2d'), R = H / 2; c.translate(R, R);
      if (stage === 5) { const cg = c.createConicGradient(0, 0, 0); ['#ff7a8a', '#ffd76a', '#8af0a0', '#74c8ff', '#c79bff', '#ff7a8a'].forEach((k, i) => cg.addColorStop(i / 5, k)); c.strokeStyle = cg; } else c.strokeStyle = TINT[stage];
      const ring = (r, lw, al) => { c.globalAlpha = al; c.lineWidth = lw; c.beginPath(); c.arc(0, 0, r * R, 0, TAU); c.stroke(); };
      ring(.93, H * .05, .13); ring(.93, H * .012, .95); ring(.78, H * .006, .7); if (stage === 5) ring(.985, H * .006, .6);
      const n = stage === 5 ? 36 : 24; for (let i = 0; i < n; i++) { c.save(); c.rotate(i / n * TAU); c.globalAlpha = i % 3 ? .45 : .95; c.lineWidth = H * (i % 3 ? .006 : .014); c.beginPath(); c.moveTo(0, -.9 * R); c.lineTo(0, -(i % 3 ? .84 : .79) * R); c.stroke(); c.restore(); }
    }
    return { S, sheet, halo, stage };
  };
  const get = (stage, S, root) => cache[stage + ':' + S] || (cache[stage + ':' + S] = bake(stage, S, root));
  const draw = (x, W, b, t, seed, sparks) => {
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, W);
    const { S, sheet, halo, stage } = b, k = ((t / LOOP + seed) % 1) * N, f = k | 0, m = k - f;
    if (halo) { x.save(); x.translate(W / 2, W * .47); x.rotate(t / 9000 * (stage === 4 ? -1 : 1)); const H = halo.width / S * W; x.globalAlpha = (stage === 5 ? .6 : .72) + .14 * Math.sin(t / 700 + seed * 6); x.drawImage(halo, -H / 2, -H / 2, H, H); x.restore(); }
    x.globalCompositeOperation = 'lighter';
    for (const [i, a] of [[f, 1 - m], [(f + 1) % N, m]]) { x.globalAlpha = a; x.drawImage(sheet, (i % 4) * S, (i / 4 | 0) * S, S, S, 0, 0, W, W); }
    // 魂の欠片: 絵にあるひし形と同じ形。段階の数だけ、足元から昇る
    if (sparks) for (let i = 0; i < stage * 2; i++) {
      const life = ((t / (2300 + i * 170) + i * .37 + seed) % 1), sd = i % 2 ? 1 : -1, px = W * (.5 + sd * (.24 + .13 * ((i * .618) % 1)) + .02 * Math.sin(life * 9 + i)), py = W * (.86 - life * .72), r = W * .013 * (1 + (i % 3) * .3);
      x.globalAlpha = Math.sin(life * Math.PI) * .95; x.fillStyle = stage === 5 ? ['#ff9aa8', '#ffe08a', '#a4f5b6', '#94d6ff', '#d5b4ff'][i % 5] : TINT[stage];
      x.beginPath(); x.moveTo(px, py - r * 2.1); x.lineTo(px + r, py); x.lineTo(px, py + r * 2.1); x.lineTo(px - r, py); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.moveTo(px, py - r); x.lineTo(px + r * .45, py); x.lineTo(px, py + r); x.lineTo(px - r * .45, py); x.fill();
    }
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  };
  g.SoulAuraProto = { get, draw, cache };
})(window);
