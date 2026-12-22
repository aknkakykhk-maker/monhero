// 神殿の儀式の演出と魂格オーラの描く所(2026-12-22 社長「円盤石再生とか合体とか…全部改良してね」「こんかくオーラももっとよくしたい」)。
// 画面の部品は 43-rite-fx.jsx。ここは絵を描くだけで、保存・確率・費用には触らない。JSX を使わない(見本ページからもそのまま読むため)。
// 絵の追加なし: 祭壇の絵・社長が用意した魂格の炎5枚・モンスターの絵だけを使う。モンスターは位置・大きさ・明るさだけを変える(体は動かさない)。
const RITE_TAU = Math.PI * 2;
const riteClamp = (v) => Math.max(0, Math.min(1, v));
const riteSeg = (t, a, b) => riteClamp((t - a) / (b - a));
const riteOut = (v) => 1 - Math.pow(1 - v, 3);
const riteBack = (v) => 1 + 2.2 * Math.pow(v - 1, 3) + 1.2 * Math.pow(v - 1, 2);
const riteRnd = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const riteCanvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const riteImage = (src) => new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ng(new Error('rite image')); i.src = src; });
const RITE_RAINBOW = ['#ff8fa0', '#ffe08a', '#a0f5b0', '#8ad2ff', '#d0a8ff'];
const riteConic = (x, cx, cy, a = 0) => { const g = x.createConicGradient(a, cx, cy); [...RITE_RAINBOW, RITE_RAINBOW[0]].forEach((k, i) => g.addColorStop(i / 5, k)); return g; };
// ひし形の欠片(魂格の炎の絵にある形)
const riteShard = (c, x, y, r, q = 2.1) => { c.beginPath(); c.moveTo(x, y - r * q); c.lineTo(x + r, y); c.lineTo(x, y + r * q); c.lineTo(x - r, y); c.fill(); };

// ==== 魂格オーラ ====
// 升は1辺 = 絵の箱の2.4倍(高さは本番の炎 = 箱の約2.1倍より高い)。箱の左右は .29〜.71、箱の下の端は .89。
// 炎の絵を段階ごとの形に組み、上へ流れる揺れで8コマに焼く。あとは1体1枚の canvas へ写すだけ(filter・ぼかしは使わない)
const SOUL_AURA_N = 8, SOUL_AURA_LOOP = 1150, SOUL_AURA_COLS = 4;
const SOUL_AURA_TINT = ['', '#7cc4ff', '#ffe27a', '#86f0a4', '#ffa08a', '#ffffff'];
// arch=炎の門(幅・高さ) / side=左右の炎の柱 / wing=羽根 / halo=刻みの輪 / crown=冠
const SOUL_AURA_SHAPE = {
  1: { arch: [.61, .92] },
  2: { arch: [.66, .95], side: [2, .16, .6, .16, .075] },
  3: { arch: [.68, .94], side: [3, .15, .7, .13, .07], halo: .84 },
  4: { arch: [.62, .93], wing: [5, .42, 1.8, .5], halo: .82 },
  5: { arch: [.62, .93], wing: [7, .3, 2.05, .51], halo: .9, crown: 1 },
};
const soulAuraBake = async (stage, S) => {
  const img = await riteImage(SOUL_RANK_AURA_IMAGES[stage]), q = SOUL_AURA_SHAPE[stage], w0 = Math.round(S * .8), h0 = Math.round(w0 * 4 / 3);
  const base = riteCanvas(w0, h0), bx = base.getContext('2d', { willReadFrequently: true });
  bx.imageSmoothingQuality = 'high'; bx.drawImage(img, 0, 0, w0, h0);
  // 濁った暗い所だけを薄くして、濃さは残す
  const d = bx.getImageData(0, 0, w0, h0), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const m = Math.max(p[i], p[i + 1], p[i + 2], 1) / 255, k = 1 / Math.pow(m, .55); p[i] *= k; p[i + 1] *= k; p[i + 2] *= k; p[i + 3] *= Math.pow(m, .7); }
  bx.putImageData(d, 0, 0);
  // 1本の炎(絵のいちばん上の炎)。羽根・柱・冠はこれを並べる
  const fw = Math.round(w0 * .17), fh = Math.round(h0 * .215), fe = riteCanvas(fw, fh), fc = fe.getContext('2d'); fc.drawImage(base, w0 * .5 - fw / 2, 0, fw, fh, 0, 0, fw, fh);
  fc.globalCompositeOperation = 'destination-in'; let gr = fc.createLinearGradient(0, 0, 0, fh); gr.addColorStop(.6, '#000'); gr.addColorStop(1, '#0000'); fc.fillStyle = gr; fc.fillRect(0, 0, fw, fh);
  fc.globalCompositeOperation = 'source-atop'; gr = fc.createLinearGradient(0, 0, fw, 0); gr.addColorStop(.36, '#fff0'); gr.addColorStop(.5, stage === 4 ? '#ffcf9ab0' : '#ffffff70'); gr.addColorStop(.64, '#fff0'); fc.fillStyle = gr; fc.fillRect(0, fh * .18, fw, fh);
  const st = riteCanvas(S), sx = st.getContext('2d', { willReadFrequently: true }), foot = .955;
  const tongue = (x, y, len, wid, rot, a) => { sx.save(); sx.translate(x * S, y * S); sx.rotate(rot); sx.globalAlpha = a; sx.drawImage(fe, -wid * S / 2, -len * S, wid * S, len * S); sx.restore(); };
  if (q.wing) for (const sd of [-1, 1]) for (let i = q.wing[0] - 1; i >= 0; i -= 1) { const [n, a0, a1, L] = q.wing, r = i / (n - 1); tongue(.5 + sd * .06, .57 + .08 * r, L * (1 - .34 * r), .145, sd * (a0 + (a1 - a0) * r), .95); }
  if (q.side) for (const sd of [-1, 1]) for (let i = 0; i < q.side[0]; i += 1) tongue(.5 + sd * (q.side[3] + q.side[4] * i), .93 - .03 * i, q.side[2] * (1 - .26 * i), .13, sd * (.06 + q.side[1] * i), .95);
  // 奥にもう1枚、少し大きい同じ炎を薄く敷いて厚みを出す
  const [aw, ah] = q.arch; sx.globalAlpha = .55; sx.drawImage(base, (.5 - aw * .56) * S, (foot - ah) * S, aw * 1.12 * S, ah * S); sx.globalAlpha = 1; sx.drawImage(base, (.5 - aw / 2) * S, (foot + .005 - ah * .95) * S, aw * S, ah * .95 * S);
  if (q.crown) for (const [x, r, l] of [[.5, 0, .27], [.44, -.34, .21], [.56, .34, .21]]) tongue(x, .285, l, .13, r, 1);
  const s = sx.getImageData(0, 0, S, S).data, sheet = riteCanvas(S * SOUL_AURA_COLS, S * SOUL_AURA_N / SOUL_AURA_COLS), hx = sheet.getContext('2d');
  const o = hx.createImageData(S, S), out = o.data; // 入れ物は1つを使い回す(コマごとに作ると、焼く間だけメモリが大きく増える)
  for (let f = 0; f < SOUL_AURA_N; f += 1) {
    out.fill(0); const ph = f / SOUL_AURA_N * RITE_TAU;
    for (let y = 0; y < S; y += 1) {
      const v = y / S, up = riteClamp((.94 - v) / .5), amp = S * (.0025 + .014 * up);
      for (let x = 0; x < S; x += 1) {
        const u = x / S, fx = x + amp * (Math.sin(v * 13 + u * 5 + ph) + .6 * Math.sin(v * 27 - u * 9 + 2 * ph + 1.3)), fy = y + amp * 1.6 * Math.sin(u * 17 + v * 9 + ph + 2);
        const xi = fx | 0, yi = fy | 0; if (fx < 0 || fy < 0 || xi >= S - 1 || yi >= S - 1) continue;
        const tx = fx - xi, ty = fy - yi, a = (yi * S + xi) * 4, b = a + S * 4, w00 = (1 - tx) * (1 - ty) * s[a + 3], w10 = tx * (1 - ty) * s[a + 7], w01 = (1 - tx) * ty * s[b + 3], w11 = tx * ty * s[b + 7], A = w00 + w10 + w01 + w11;
        if (A < 3) continue;
        const lick = 1 + up * (.3 * Math.sin(v * 19 + u * 11 + ph + .7) + .18 * Math.sin(v * 31 - u * 23 + 2 * ph)), i = (y * S + x) * 4;
        for (let c = 0; c < 3; c += 1) out[i + c] = (s[a + c] * w00 + s[a + 4 + c] * w10 + s[b + c] * w01 + s[b + 4 + c] * w11) / A;
        out[i + 3] = Math.min(255, A * lick * (.88 + .12 * lick) * riteClamp(Math.min(u, 1 - u, v) * 22));
      }
    }
    hx.putImageData(o, (f % SOUL_AURA_COLS) * S, Math.floor(f / SOUL_AURA_COLS) * S);
    if (f % 2) await new Promise((r) => setTimeout(r, 0)); // 手を止めないよう、小分けに焼く
  }
  let halo = null;
  if (q.halo) { // 円盤石の縁の刻みを、光の輪にした物
    const H = Math.round(S * q.halo); halo = riteCanvas(H); const c = halo.getContext('2d'), R = H / 2; c.translate(R, R);
    c.strokeStyle = stage === 5 ? riteConic(c, 0, 0) : SOUL_AURA_TINT[stage];
    const ring = (r, lw, al) => { c.globalAlpha = al; c.lineWidth = lw; c.beginPath(); c.arc(0, 0, r * R, 0, RITE_TAU); c.stroke(); };
    ring(.93, H * .05, .16); ring(.93, H * .014, 1); ring(.77, H * .007, .8); if (stage === 5) ring(.985, H * .007, .7);
    const n = stage === 5 ? 36 : 24; for (let i = 0; i < n; i += 1) { c.save(); c.rotate(i / n * RITE_TAU); c.globalAlpha = i % 3 ? .5 : 1; c.lineWidth = H * (i % 3 ? .007 : .016); c.beginPath(); c.moveTo(0, -.9 * R); c.lineTo(0, -(i % 3 ? .84 : .78) * R); c.stroke(); c.restore(); }
  }
  for (const c of [base, st, fe]) { c.width = 0; c.height = 0; }
  return { S, sheet, halo, stage };
};
let soulAuraQueue = Promise.resolve(); // 段階は1つずつ焼く
const soulAuraCache = new Map(); // `段階:大きさ` → { p, bank, use, drop }
const soulAuraTake = (stage, S) => {
  const key = `${stage}:${S}`; let e = soulAuraCache.get(key);
  if (!e) { e = { use: 0, bank: null, drop: 0 }; e.p = soulAuraQueue.then(() => soulAuraBake(stage, S)).then((b) => { e.bank = b; return b; }); soulAuraQueue = e.p.catch(() => { soulAuraCache.delete(key); }); soulAuraCache.set(key, e); }
  e.use += 1; clearTimeout(e.drop); return e;
};
// 使う子がいなくなって20秒たったら手放す(画面を行き来するたびに焼き直さない)
const soulAuraGive = (stage, S) => {
  const key = `${stage}:${S}`, e = soulAuraCache.get(key); if (!e) return; e.use -= 1; if (e.use > 0) return;
  e.drop = setTimeout(() => { if (e.use > 0) return; soulAuraCache.delete(key); if (e.bank) for (const c of [e.bank.sheet, e.bank.halo]) if (c) { c.width = 0; c.height = 0; } }, 20000);
};
const soulAuraDraw = (x, W, b, t, seed, sparks) => {
  const { S, sheet, halo, stage } = b, k = (((t / SOUL_AURA_LOOP + seed) % 1) + 1) % 1 * SOUL_AURA_N, f = Math.floor(k) % SOUL_AURA_N, m = k - Math.floor(k);
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, W);
  if (halo) { const H = halo.width / S * W; x.save(); x.translate(W / 2, W * .5); x.rotate(t / 9000 * (stage === 4 ? -1 : 1)); x.globalAlpha = .8 + .14 * Math.sin(t / 700 + seed * 6); x.drawImage(halo, -H / 2, -H / 2, H, H); x.restore(); }
  const cell = (i, a) => { x.globalAlpha = a; x.drawImage(sheet, (i % SOUL_AURA_COLS) * S, Math.floor(i / SOUL_AURA_COLS) * S, S, S, 0, 0, W, W); };
  cell(f, 1); if (m > .02) cell((f + 1) % SOUL_AURA_N, m);
  if (sparks) for (let i = 0; i < stage * 2 + 1; i += 1) {
    const life = ((t / (2300 + i * 170) + i * .37 + seed) % 1 + 1) % 1, sd = i % 2 ? 1 : -1, px = W * (.5 + sd * (.2 + .16 * ((i * .618) % 1)) + .02 * Math.sin(life * 9 + i)), py = W * (.9 - life * .8), r = W * .011 * (1 + (i % 3) * .3);
    x.globalAlpha = Math.sin(life * Math.PI); x.fillStyle = stage === 5 ? RITE_RAINBOW[i % 5] : SOUL_AURA_TINT[stage]; riteShard(x, px, py, r); x.fillStyle = '#fff'; riteShard(x, px, py, r * .45);
  }
  x.globalAlpha = 1;
};
// 動かす時計は全部で1つ。見えている子だけを、1秒に18回ほど描く
const soulAuraLive = new Set(); let soulAuraRaf = 0, soulAuraLast = 0;
const soulAuraTick = (t) => {
  soulAuraRaf = 0; if (!soulAuraLive.size) return;
  if (Math.abs(t - soulAuraLast) > 54 && document.visibilityState !== 'hidden') { soulAuraLast = t; for (const a of soulAuraLive) if (a.seen && a.e.bank) soulAuraDraw(a.x, a.W, a.e.bank, t, a.seed, a.sparks); }
  soulAuraRaf = requestAnimationFrame(soulAuraTick);
};
const soulAuraMount = (canvas, { stage, size = 232, px = 240, seed = 0, sparks = false, still = false }) => {
  canvas.width = canvas.height = px;
  const a = { x: canvas.getContext('2d'), W: px, seed, sparks, seen: true, e: soulAuraTake(stage, size) }; let gone = false, io = null;
  a.e.p.then((b) => { if (gone) return; soulAuraDraw(a.x, px, b, 0, seed, sparks); if (still) return; soulAuraLive.add(a); if (!soulAuraRaf) soulAuraRaf = requestAnimationFrame(soulAuraTick); }).catch(() => {});
  if (!still && typeof IntersectionObserver === 'function') { io = new IntersectionObserver((r) => { a.seen = r[r.length - 1].isIntersecting; }); io.observe(canvas); }
  return () => { gone = true; soulAuraLive.delete(a); if (io) io.disconnect(); soulAuraGive(stage, size); canvas.width = canvas.height = 0; };
};

// ==== 円盤石の再生 ====
// 円盤石はCDからモンスターを再生できることが元(社長)。正面を向いた面のまま回るのが主役。
//   回り始める 0〜940(だんだん速く。彫りへ内側から光が読み込まれ、虹の照り返しが走る) → ぴたりと止まって静まる 〜1130 → 光の柱 1130 → 現れる → 結果 〜2050
// 時刻だけで絵が決まるので、途中で押したら最後の形へ飛ばせる。回すのは、彫りのある内側の面(縁は光を受けたまま動かさない = 継ぎ目がずれない)
const RITE_DISC = { src: 'images/home/temple-altar.webp', size: 1600, cx: 816, cy: 460, face: 347, rim: 412 };
const RITE_TONE = [['#c9efff', '#54bcff'], ['#fff0b4', '#ffb52e'], ['#ffffff', '#ff9ad8']];
const RITE_SPIN = { up: 940, stop: 130, hush: 60, out: 920, turns: 4, extra: 600 };
// 個体の出来(4つの能力の、出る幅の中の位置の平均)。見せ方だけに使う。0 = ふつう / 1 = 上出来 / 2 = とびきり
const riteDiscTier = (masu, base) => {
  const s = masu && masu.individualStats; if (!s || !base) return 0;
  const v = [['hp', 'baseHp'], ['atk', 'baseAtk'], ['def', 'baseDef'], ['guts', 'baseGuts']].map(([k, b]) => { const n = Number(base[b]); return n > 0 && Number.isFinite(Number(s[k])) ? riteClamp((Number(s[k]) / n - .9) / .2) : .5; });
  const q = v.reduce((a, b) => a + b, 0) / v.length; return q >= .78 ? 2 : q >= .65 ? 1 : 0;
};
const riteDiscTime = (tier) => { const up = RITE_SPIN.up + (tier === 2 ? RITE_SPIN.extra : 0), burst = up + RITE_SPIN.stop + RITE_SPIN.hush; return { up, stop: up + RITE_SPIN.stop, burst, end: burst + RITE_SPIN.out }; };
// host の中に置いた要素(data-rite="…")を動かす。W・H は画面の大きさ
const riteDiscMount = async (host, { W, H, tier = 0, bottom = 236, top = 0 }) => {
  const D = RITE_DISC, el = (n) => host.querySelector(`[data-rite="${n}"]`), T = riteDiscTime(tier), wide = W > H;
  const img = await riteImage(D.src);
  // 置き場所: 縦は円盤を上に大きく。横は左半分に置く(右は結果の札)
  const area = wide ? W * .54 : W, R = Math.min(area * .47, (H - (wide ? 0 : bottom)) * (wide ? .36 : .31)), s = R / D.rim, X = area / 2, Y = Math.max(R * 1.1 + Math.min(40, top), wide ? H * .4 : (H - bottom) * .36), px = Math.min(2, window.devicePixelRatio || 1);
  const mh = R * 1.55, feet = Y + R * 1.5 > H - (wide ? 8 : bottom) + 14 ? H - (wide ? 8 : bottom) + 14 : Y + R * 1.5;
  const art = el('art'), face = el('face'), blur = el('blur'), glow = el('glow'), sheen = el('sheen'), back = el('back'), front = el('front'), dim = el('dim'), flash = el('flash'), res = el('result'), shade = el('shade'), foot = el('foot'), cams = [el('cam'), el('cam2')], mons = [...host.querySelectorAll('[data-rite="mon"]')];
  const put = (e, x, y, w, h) => { e.style.left = `${x}px`; e.style.top = `${y}px`; e.style.width = `${w}px`; e.style.height = `${h}px`; };
  // 祭壇の絵は、見える分だけを出す大きさで写す(1600×1600 をほどいたまま持たない)
  const ap = Math.min(px, 1 / s * 1.02), pad = 24; art.width = Math.round((W + pad * 2) * ap); art.height = Math.round((H + pad * 2) * ap); put(art, -pad, -pad, W + pad * 2, H + pad * 2);
  const ax = art.getContext('2d'); ax.setTransform(ap, 0, 0, ap, pad * ap, pad * ap); ax.imageSmoothingQuality = 'high';
  const ox = X - D.cx * s, oy = Y - D.cy * s, aw = D.size * s; ax.drawImage(img, ox, oy, aw, aw);
  if (oy > -pad) { ax.save(); ax.translate(0, oy); ax.scale(1, -1); ax.drawImage(img, 0, 0, D.size, 220, ox, -1, aw, 220 * s); ax.restore(); } // 絵の上の端より上は、葉の所を折り返してつなぐ
  // 絵の外(横の低い画面の左右・縦長の画面の下)は、絵の端の色へ溶かす
  const edge = (x0, y0, x1, y1, rx, ry, rw, rh) => { const g = ax.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#07100d00'); g.addColorStop(1, '#07100d'); ax.fillStyle = g; ax.fillRect(rx, ry, rw, rh); };
  if (oy + aw < H + pad) edge(0, oy + aw * .8, 0, oy + aw * .98, -pad, oy + aw * .8, W + pad * 2, H + pad);
  if (ox + aw < W + pad) { // 横の低い画面: 絵の右に、同じ絵の森の所を大きく続ける(つなぎ目は溶かす)
    const x0 = ox + aw - R * .5, w = W + pad - x0, h = H + pad * 2, c = riteCanvas(w * ap, h * ap), x = c.getContext('2d'), sw = 340, sh = Math.min(900, sw * h / w);
    x.drawImage(img, 1240, 40, sw, sh, 0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; const g = x.createLinearGradient(0, 0, R * .5 * ap, 0); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); ax.drawImage(c, x0, -pad, w, h); c.width = 0;
  }
  // 回す面
  const f2 = D.face * 2, F = Math.round(Math.min(f2, D.face * s * 2 * px)), fr = D.face * s, disc = (c, src, sx, sy, sw) => { c.width = c.height = F; const x = c.getContext('2d', { willReadFrequently: c !== blur }); x.imageSmoothingQuality = 'high'; x.save(); x.beginPath(); x.arc(F / 2, F / 2, F / 2 - .5, 0, RITE_TAU); x.clip(); x.drawImage(src, sx, sy, sw, sw, 0, 0, F, F); x.restore(); return x; };
  const fx = disc(face, img, D.cx - D.face, D.cy - D.face, f2);
  for (const e of [face, blur, glow, sheen]) put(e, X - fr, Y - fr, fr * 2, fr * 2);
  // 彫りの溝(絵の暗い所)だけを拾い、上へ光を重ねる
  const d = fx.getImageData(0, 0, F, F), p = d.data, mask = riteCanvas(F);
  for (let y = 0; y < F; y += 1) for (let x = 0; x < F; x += 1) { const i = (y * F + x) * 4, r = Math.hypot(x - F / 2, y - F / 2) / (F / 2), l = p[i] * .5 + p[i + 1] * .4 + p[i + 2] * .1; p[i] = p[i + 1] = p[i + 2] = 255; p[i + 3] = 255 * riteClamp((112 - l) / 38) * riteClamp((.985 - r) / .02); }
  mask.getContext('2d').putImageData(d, 0, 0);
  const tint = (col) => { const c = riteCanvas(F), x = c.getContext('2d'); x.drawImage(mask, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = tier === 2 ? riteConic(x, F / 2, F / 2) : col; x.fillRect(0, 0, F, F); return c; };
  const lit = riteCanvas(F), lx = lit.getContext('2d'); { const im = tint(RITE_TONE[tier][1]), a = riteCanvas(F / 6), b = riteCanvas(F / 14); a.getContext('2d').drawImage(im, 0, 0, a.width, a.width); b.getContext('2d').drawImage(a, 0, 0, b.width, b.width); lx.imageSmoothingQuality = 'high'; lx.drawImage(b, -5, -5, F + 10, F + 10); lx.drawImage(a, 0, 0, F, F); lx.drawImage(tint(RITE_TONE[tier][0]), 0, 0); }
  // 速いときの面 = 少しずつ回して重ねた物(ぼかしは使わない)
  { const B = Math.min(F, 320); blur.width = blur.height = B; const x = blur.getContext('2d'); x.translate(B / 2, B / 2); for (let i = 0; i < 28; i += 1) { x.rotate(RITE_TAU / 28); x.globalAlpha = 1 / (i + 1); x.drawImage(face, -B / 2, -B / 2, B, B); x.globalAlpha = .06; x.globalCompositeOperation = 'lighter'; x.drawImage(lit, -B / 2, -B / 2, B, B); x.globalCompositeOperation = 'source-over'; } }
  // CDの照り返し: 光は動かず面だけが回るので、虹の帯は同じ向きに残って、ふるえる
  { const B = 260; sheen.width = sheen.height = B; const x = sheen.getContext('2d'), ramp = x.createLinearGradient(0, 0, 40, 0); ['#ff9ac4', '#ffc2a0', '#ffeeaa', '#b4f5cf', '#9adcff', '#a9b4ff', '#e2a8ff'].forEach((c, i) => ramp.addColorStop(i / 6, c)); x.fillStyle = ramp; x.fillRect(0, 0, 40, 1); const cd = x.getImageData(0, 0, 40, 1).data, CD = Array.from({ length: 40 }, (_, i) => `rgb(${cd[i * 4]},${cd[i * 4 + 1]},${cd[i * 4 + 2]})`); x.clearRect(0, 0, 40, 1); x.translate(B / 2, B / 2); for (const [a0, w, al] of [[-.95, .5, .85], [2.2, .5, .75], [.35, .24, .4], [3.5, .24, .4]]) for (let i = 0; i < 40; i += 1) { const u = i / 39, a = a0 + (u - .5) * w * 2; x.globalAlpha = al * Math.pow(Math.sin(u * Math.PI), 1.7) * .42; x.strokeStyle = CD[Math.round(u * 39)]; x.lineWidth = B * .5 * w / 12; x.beginPath(); x.moveTo(Math.cos(a) * B * .07, Math.sin(a) * B * .07); x.lineTo(Math.cos(a) * B * .49, Math.sin(a) * B * .49); x.stroke(); }
    x.globalCompositeOperation = 'destination-out'; x.lineWidth = .8; x.strokeStyle = '#000'; x.globalAlpha = .4; for (let r = 14; r < B / 2; r += 5) { x.beginPath(); x.arc(0, 0, r, 0, RITE_TAU); x.stroke(); } }
  const chip = riteCanvas(64); chip.getContext('2d').drawImage(img, D.cx - 60, D.cy + 90, 90, 90, 0, 0, 64, 64); img.src = '';
  glow.width = glow.height = F; const gx = glow.getContext('2d'), DP = Math.min(1.5, px); for (const c of [back, front]) { c.width = Math.round(W * DP); c.height = Math.round(H * DP); }
  for (const c of cams) c.style.transformOrigin = `${X}px ${Y}px`;
  for (const m of mons) put(m, X - mh * .6, feet - mh, mh * 1.2, mh); put(shade, X - mh * .42, feet - mh * .07, mh * .84, mh * .13);
  const bits = Array.from({ length: 26 }, (_, i) => ({ a: i / 26 * RITE_TAU + riteRnd(i) * .3, q: .5 + riteRnd(i + 9) * .4, z: 4 + Math.pow(riteRnd(i + 5), 2.4) * 17, sp: .8 + riteRnd(i + 3) * 1.1, rot: (riteRnd(i + 7) - .5) * 9, pts: [0, 1, 2, 3, 4].map((k) => { const b = k / 5 * RITE_TAU, r = .45 + riteRnd(i * 5 + k) * .55; return [Math.cos(b) * r * 1.35, Math.sin(b) * r * .8]; }) }));
  const [c0, cA] = RITE_TONE[tier], col = (i) => tier === 2 ? RITE_RAINBOW[i % 5] : i % 3 ? cA : c0, xb = back.getContext('2d'), xf = front.getContext('2d');
  const K = .9, C = 1 / (1 + K * RITE_SPIN.stop / (2 * T.up) * 2.6), turns = RITE_SPIN.turns + (tier === 2 ? 3 : 0); // 速さが途切れないように、回る量を分ける
  const angle = (t) => { if (t >= T.stop) return 0; const slope = 2.6 * C; if (t <= T.up) return turns * C * Math.pow(t / T.up, 2.6); const u = (t - T.up) / RITE_SPIN.stop, rest = 1 - C, m = slope * RITE_SPIN.stop / T.up; return turns * (C + m * u + (3 * rest - 2 * m) * u * u + (m - 2 * rest) * u * u * u); };
  let lastGlow = -1;
  const render = (t) => {
    const up = riteSeg(t, 0, T.up), on = t >= T.burst, tb = t - T.burst, hush = riteSeg(t, T.stop - 40, T.stop + 30) * (on ? 0 : 1), fast = t < T.stop ? Math.max(0, up - .5) * 2 * (1 - riteSeg(t, T.up + 20, T.stop - 20)) : 0;
    const z = on ? 1 + .15 * Math.pow(1 - riteSeg(tb, 0, 420), 3) : 1 + .06 * up * up * up + .09 * hush, k = on ? 5 * Math.pow(1 - riteSeg(tb, 0, 260), 2) : 1.8 * up * up * up * (1 - hush);
    for (const c of cams) c.style.transform = `translate(${Math.sin(t * .11) * k}px,${Math.cos(t * .13) * k}px) scale(${z})`;
    const rot = `rotate(${angle(t)}turn)`; face.style.transform = glow.style.transform = rot; blur.style.opacity = riteClamp(fast * 1.1); blur.style.transform = rot; glow.style.opacity = (on ? 1 - .3 * riteSeg(tb, 250, 900) : 1 - .5 * hush) * (1 - fast * .75);
    sheen.style.opacity = on ? .1 * (1 - riteSeg(tb, 0, 300)) : riteClamp(up * 1.25) * (1 - hush * .9); sheen.style.transform = `rotate(${Math.sin(t * .021) * 5 + (t < T.stop ? angle(t) * -14 : 0)}deg)`;
    dim.style.opacity = on ? .5 - .22 * riteSeg(tb, 300, 800) : .1 + .5 * up + .26 * hush; foot.style.opacity = riteOut(riteSeg(tb, 200, 620));
    // 彫りの光は、内側から外へ読み込まれる
    const load = t >= T.up * .8 ? 1 : riteOut(riteSeg(t, 60, T.up * .8)); if (load !== lastGlow) { lastGlow = load; gx.globalCompositeOperation = 'source-over'; gx.clearRect(0, 0, F, F); gx.drawImage(lit, 0, 0); if (load < 1) { gx.globalCompositeOperation = 'destination-in'; const r = F * .53 * load, g = gx.createRadialGradient(F / 2, F / 2, Math.max(0, r - F * .09), F / 2, F / 2, r + 1); g.addColorStop(0, '#000'); g.addColorStop(1, '#0000'); gx.fillStyle = g; gx.fillRect(0, 0, F, F); } }
    for (const c of [xb, xf]) { c.setTransform(DP, 0, 0, DP, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'lighter'; }
    if (!on) {
      // 縁を走る光の筋(回るほど長くなる)と、読み取りの輪、吸い込まれる欠片
      const a = angle(t) * RITE_TAU, len = .18 + 1.5 * up * up, rim = (D.face + 30) * s * z, al = riteSeg(t, 60, 300) * (1 - hush); xf.lineCap = 'round';
      for (let i = 0; i < 3; i += 1) for (let j = 0; j < 8; j += 1) { const q = a + i / 3 * RITE_TAU - len * j / 8; xf.globalAlpha = al * Math.pow(1 - j / 8, 1.6) * .95; xf.strokeStyle = j < 2 ? '#fff' : col(i * 3 + 1); xf.lineWidth = (5 - j * .4) * R / 180; xf.beginPath(); xf.arc(X, Y, rim, q - len / 8 - .01, q); xf.stroke(); }
      if (load < 1) { xf.globalAlpha = .9 * riteSeg(t, 60, 160); xf.strokeStyle = c0; xf.lineWidth = 2.5; xf.beginPath(); xf.arc(X, Y, Math.max(1, fr * 1.05 * load * z), a, a + 4.4); xf.stroke(); }
      for (let i = 0; i < 24 + tier * 10; i += 1) { const st = 140 + riteRnd(i) * T.up * .66, L = riteSeg(t, st, st + 380); if (L <= 0 || L >= 1) continue; const q = L * L * L, r = (1.8 - 1.1 * q) * R, sw = riteRnd(i + 40) * RITE_TAU + q * 1.8; xf.globalAlpha = Math.sin(L * Math.PI) * .95; xf.fillStyle = col(i); xf.save(); xf.translate(X + Math.cos(sw) * r, Y + Math.sin(sw) * r); xf.rotate(sw + .5); riteShard(xf, 0, 0, 1.6 + riteRnd(i + 80) * 1.6, 2 + 5 * q); xf.restore(); }
    } else {
      const ray = riteSeg(tb, 0, 160) * (1 - riteSeg(tb, 420, 1300) * (tier ? .55 : .85)), n = 14 + tier * 4, by = Y + R * .5;
      if (ray > .01) for (let i = 0; i < n; i += 1) { const a = i / n * RITE_TAU + tb * .00012, w = .035 + riteRnd(i) * .06, L = R * (1.7 + riteRnd(i + 3) * 1.4) * riteOut(riteSeg(tb, 0, 300)); if (L < 1) continue; const g = xb.createRadialGradient(X, by, R * .1, X, by, Math.max(R * .11, L)); g.addColorStop(0, col(i)); g.addColorStop(1, '#0000'); xb.globalAlpha = ray * (.22 + .2 * riteRnd(i + 6)); xb.fillStyle = g; xb.beginPath(); xb.moveTo(X, by); xb.arc(X, by, L, a - w, a + w); xb.fill(); }
      const pil = 1 - riteSeg(tb, 60, 560); if (pil > 0) { const w = R * (.25 + .75 * riteOut(riteSeg(tb, 0, 140))) * (.35 + .65 * pil), g = xb.createLinearGradient(X - w, 0, X + w, 0); g.addColorStop(0, '#0000'); g.addColorStop(.5, c0); g.addColorStop(1, '#0000'); xb.globalAlpha = pil * .85; xb.fillStyle = g; xb.fillRect(X - w, 0, w * 2, feet); }
      for (let i = 0; i < 2 + (tier ? 1 : 0); i += 1) { const q = riteOut(riteSeg(tb, i * 90, 620 + i * 130)); if (q <= 0 || q >= 1) continue; xb.globalAlpha = (1 - q) * .9; xb.strokeStyle = c0; xb.lineWidth = 7 * (1 - q) + .5; xb.beginPath(); xb.ellipse(X, feet - 6, R * (.3 + 1.5 * q), R * (.3 + 1.5 * q) * .24, 0, 0, RITE_TAU); xb.stroke(); }
      const L = riteSeg(tb, 0, 760); if (L < 1) for (const q of bits) { const r = R * q.q + R * q.sp * riteOut(L) * 1.05; xf.save(); xf.globalCompositeOperation = 'source-over'; xf.globalAlpha = 1 - L * L * L; xf.translate(X + Math.cos(q.a) * r, Y + Math.sin(q.a) * r + 260 * L * L); xf.rotate(q.rot * L); const zz = q.z * (1.1 - .4 * L) * R / 180; xf.beginPath(); q.pts.forEach(([a, b], i) => (i ? xf.lineTo(a * zz, b * zz) : xf.moveTo(a * zz, b * zz))); xf.closePath(); xf.save(); xf.clip(); xf.drawImage(chip, -zz * 1.4, -zz * 1.4, zz * 2.8, zz * 2.8); xf.restore(); xf.globalAlpha *= .45 * (1 + Math.sin(q.a * 9)); xf.fillStyle = '#1b0f08'; xf.fill(); xf.strokeStyle = c0; xf.lineWidth = 1; xf.stroke(); xf.restore(); }
      for (let i = 0; i < 26 + tier * 14; i += 1) { const l = riteSeg(tb, 0, 500 + riteRnd(i) * 600); if (l >= 1) continue; const a = riteRnd(i + 20) * RITE_TAU, r = R * (.3 + (.9 + riteRnd(i + 2) * 1.3) * riteOut(l)); xf.globalAlpha = 1 - l; xf.fillStyle = col(i); xf.save(); xf.translate(X + Math.cos(a) * r, Y + R * .4 + Math.sin(a) * r + 60 * l * l); xf.rotate(a + Math.PI / 2); riteShard(xf, 0, 0, 1.7 + riteRnd(i + 60) * 2, 5 - 3 * l); xf.restore(); }
      if (tier) { // 出来のよい個体は、結果のあとも刻みの輪と欠片が残る
        const q = riteOut(riteSeg(tb, 200, 700)), HR = Math.min(mh * .66, area * .485) * (1.25 - .25 * q); xb.save(); xb.translate(X, feet - mh * .55); xb.rotate(tb / 9000); xb.strokeStyle = tier === 2 ? riteConic(xb, 0, 0) : cA;
        for (const [r, lw, al] of [[1, 7, .22], [1, 2, 1], [.86, 1, .8]]) { xb.globalAlpha = q * al; xb.lineWidth = lw; xb.beginPath(); xb.arc(0, 0, HR * r, 0, RITE_TAU); xb.stroke(); }
        for (let i = 0; i < 36; i += 1) { const a = i / 36 * RITE_TAU, r1 = HR * (i % 3 ? .92 : .87); xb.globalAlpha = q * (i % 3 ? .5 : 1); xb.lineWidth = i % 3 ? 1 : 2.4; xb.beginPath(); xb.moveTo(Math.cos(a) * HR * .97, Math.sin(a) * HR * .97); xb.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); xb.stroke(); } xb.restore();
        for (let i = 0; i < 6 + tier * 5; i += 1) { const l = (tb / (1900 + i * 120) + riteRnd(i)) % 1; xf.globalAlpha = Math.sin(l * Math.PI) * riteSeg(tb, 500, 900); xf.fillStyle = col(i); riteShard(xf, X + (riteRnd(i + 5) - .5) * mh * 1.5, feet - l * mh * 1.1, 2.4 + riteRnd(i) * 1.8); }
      }
    }
    flash.style.opacity = on ? .42 * Math.pow(1 - riteSeg(tb, 0, 240), 1.5) : 0;
    const sc = on ? .72 + .28 * riteBack(riteSeg(tb, 30, 330)) : .7; mons.forEach((m, i) => { m.style.transform = `translateY(${-(1 - riteOut(riteSeg(tb, 60, 460))) * mh * .22}px) scale(${sc})`; m.style.opacity = !on ? 0 : i ? riteSeg(tb, 0, 50) * (1 - riteSeg(tb, 260, 560)) : +(tb > 200); });
    shade.style.opacity = riteSeg(tb, 250, 460) * .6;
    const r = riteOut(riteSeg(tb, 520, 820)); res.style.opacity = r; res.style.transform = `translateY(${(1 - r) * 34}px)`; res.style.pointerEvents = t >= T.end - 200 ? 'auto' : 'none'; [...res.querySelectorAll('[data-rite-row]')].forEach((e, i) => { e.style.opacity = riteSeg(tb, 600 + i * 55, 760 + i * 55); });
  };
  const free = () => { for (const c of [art, face, blur, glow, sheen, back, front, mask, lit, chip]) { c.width = 0; c.height = 0; } };
  // 出来のよい個体の輪は、結果のあとも1.6秒だけ動かして止める(ふつうの個体は、結果が出たら止まる)
  return { render, free, T, rest: T.end + (tier ? 1600 : 300) };
};
