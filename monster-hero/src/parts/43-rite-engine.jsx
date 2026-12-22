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

// ダイヤ(面のある宝石の形)
const riteGem = (c, x, y, r, a = 0) => { c.save(); c.translate(x, y); c.rotate(a); const p = [[-1, -.35], [-.5, -.9], [.5, -.9], [1, -.35], [0, 1.05]]; c.beginPath(); p.forEach(([u, v], i) => (i ? c.lineTo(u * r, v * r) : c.moveTo(u * r, v * r))); c.closePath(); const g = c.createLinearGradient(-r, -r, r, r); g.addColorStop(0, '#f2feff'); g.addColorStop(.45, '#7be4ff'); g.addColorStop(1, '#1f8fd0'); c.fillStyle = g; c.fill(); c.lineWidth = Math.max(.6, r * .09); c.strokeStyle = '#f4feff'; c.stroke(); c.beginPath(); c.moveTo(-r, -.35 * r); c.lineTo(r, -.35 * r); c.moveTo(-.4 * r, -.35 * r); c.lineTo(0, r); c.lineTo(.4 * r, -.35 * r); c.stroke(); c.restore(); };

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
  4: { arch: [.62, .92], wing: [6, .42, 1.95, .53], halo: .84 },
  5: { arch: [.62, .86], wing: [8, .38, 2.15, .54], halo: .92, crown: 1 },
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
  // 羽根は片側だけを別の1枚に描き、動かす時に左右へ付けて羽ばたかせる。付け根は升の(.12, .6)
  let wing = null; if (q.wing) { const [n, a0, a1, L] = q.wing, w = riteCanvas(S * .72, S), wx = w.getContext('2d'); wx.imageSmoothingQuality = 'high'; for (let i = n - 1; i >= 0; i -= 1) { const u = i / (n - 1), len = L * (1 - .36 * u) * S, wid = .15 * S; wx.save(); wx.translate(S * .1, S * (.6 + .07 * u)); wx.rotate(a0 + (a1 - a0) * u); wx.globalAlpha = .96; wx.drawImage(fe, -wid / 2, -len, wid, len); wx.restore(); } wing = w; }
  if (q.side) for (const sd of [-1, 1]) for (let i = 0; i < q.side[0]; i += 1) tongue(.5 + sd * (q.side[3] + q.side[4] * i), .93 - .03 * i, q.side[2] * (1 - .26 * i), .13, sd * (.06 + q.side[1] * i), .95);
  // 奥にもう1枚、少し大きい同じ炎を薄く敷いて厚みを出す
  const [aw, ah] = q.arch; sx.globalAlpha = .55; sx.drawImage(base, (.5 - aw * .56) * S, (foot - ah) * S, aw * 1.12 * S, ah * S); sx.globalAlpha = 1; sx.drawImage(base, (.5 - aw / 2) * S, (foot + .005 - ah * .95) * S, aw * S, ah * .95 * S);
  // 冠: 3本の炎を、頭の上に金の輪で束ねる
  let crown = null; if (q.crown) { const c = riteCanvas(S * .27, S * .175), x = c.getContext('2d'), w = c.width, h = c.height, gold = x.createLinearGradient(0, 0, 0, h); gold.addColorStop(0, '#fffbe0'); gold.addColorStop(.5, '#ffd75a'); gold.addColorStop(1, '#d98a1c');
    for (const [a, b, z] of [[.05, .5, .8], [.3, .36, .95], [.5, .24, 1.2], [.7, .36, .95], [.95, .5, .8]]) { x.globalAlpha = .9; const tw = w * .3 * z, th = tw * 1.5; x.drawImage(fe, w * a - tw / 2, h * b - th * .62, tw, th); } // 先から光が立ちのぼる
    x.beginPath(); x.moveTo(w * .1, h * .9); [[.04, .36], [.27, .62], [.3, .2], [.42, .56], [.5, .03], [.58, .56], [.7, .2], [.73, .62], [.96, .36], [.9, .9]].forEach(([a, b]) => x.lineTo(w * a, h * b)); x.quadraticCurveTo(w * .5, h * 1.04, w * .1, h * .9); x.closePath(); x.globalAlpha = .9; x.fillStyle = gold; x.fill(); x.globalAlpha = 1; x.lineWidth = Math.max(1, S * .006); x.strokeStyle = '#fff6cf'; x.stroke();
    [[.5, .72, '#ff5f8f', 1.25], [.27, .76, '#5cc8ff', 1], [.73, .76, '#7df0a0', 1]].forEach(([a, b, k, z]) => { x.fillStyle = k; riteShard(x, w * a, h * b, S * .013 * z, 1.5); x.fillStyle = '#fff'; riteShard(x, w * a - S * .003, h * b - S * .005, S * .004 * z, 1.3); }); crown = c; }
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
  // 昇る炎の舌(どの段階にも。段階の数だけ増える)と、Ⅴの虹の柱
  let pillar = null; if (stage === 5) { pillar = riteCanvas(64, 64); const x = pillar.getContext('2d'), g = x.createLinearGradient(0, 0, 64, 0); ['#ff8fa000', '#ff8fa0', '#ffe08a', '#a0f5b0', '#8ad2ff', '#d0a8ff', '#d0a8ff00'].forEach((k, i) => g.addColorStop(i / 6, k)); x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.globalCompositeOperation = 'destination-in'; const v = x.createLinearGradient(0, 0, 0, 64); v.addColorStop(0, '#0000'); v.addColorStop(.25, '#000'); v.addColorStop(.8, '#000'); v.addColorStop(1, '#0000'); x.fillStyle = v; x.fillRect(0, 0, 64, 64); }
  for (const c of [base, st]) { c.width = 0; c.height = 0; }
  return { S, sheet, halo, stage, wing, crown, tongue: fe, pillar };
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
  e.drop = setTimeout(() => { if (e.use > 0) return; soulAuraCache.delete(key); if (e.bank) for (const c of [e.bank.sheet, e.bank.halo, e.bank.wing, e.bank.crown, e.bank.tongue, e.bank.pillar]) if (c) { c.width = 0; c.height = 0; } }, 20000);
};
// show = 輪・柱・冠の出し具合(0〜1)。魂格進化の演出で、順に出すために使う
const soulAuraDraw = (x, W, b, t, seed, sparks, show = null) => {
  const vh = show ? show.halo : 1, vp = show ? show.pillar : 1, vc = show ? show.crown : 1;
  const { S, sheet, halo, stage, wing, crown, tongue, pillar } = b, k = (((t / SOUL_AURA_LOOP + seed) % 1) + 1) % 1 * SOUL_AURA_N, f = Math.floor(k) % SOUL_AURA_N, m = k - Math.floor(k);
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, W);
  if (pillar && vp > 0) { x.globalCompositeOperation = 'lighter'; for (const [w, a, sp] of [[.62, .34, 900], [.36, .42, 640]]) { x.globalAlpha = vp * a * (.78 + .22 * Math.sin(t / sp + seed * 9)); x.drawImage(pillar, W * (.5 - w / 2), 0, W * w, W * .95); } x.globalCompositeOperation = 'source-over'; }
  if (halo && vh > 0) {
    const H = halo.width / S * W * (1.35 - .35 * vh), ring = (k, dir, a) => { x.save(); x.translate(W / 2, W * .5); x.rotate(t / 7000 * dir); x.globalAlpha = a; x.drawImage(halo, -H * k / 2, -H * k / 2, H * k, H * k); x.restore(); };
    ring(1, stage === 4 ? -1 : 1, vh * .86 + .12 * Math.sin(t / 700 + seed * 6)); 
    // 刻みを走る光
    x.lineCap = 'round'; const run = stage === 5 ? 3 : stage === 4 ? 2 : 1; for (let i = 0; i < run; i += 1) for (let j = 0; j < 9; j += 1) { const a = t / 620 + i / run * RITE_TAU - j * .11; x.globalAlpha = vh * Math.pow(1 - j / 9, 1.4); x.strokeStyle = j < 2 ? '#fff' : stage === 5 ? RITE_RAINBOW[(i * 2 + (j >> 1)) % 5] : SOUL_AURA_TINT[stage]; x.lineWidth = W * (.02 - j * .0014); x.beginPath(); x.arc(W / 2, W * .5, H * .465, a - .13, a); x.stroke(); }
  }
  if (wing) { const flap = Math.sin(t / 620 + seed * 6), k = W / S; for (const sd of [-1, 1]) { x.save(); x.translate(W * (.5 + sd * .05), W * .6); x.scale(sd * (1 + .05 * flap), 1 + .03 * flap); x.rotate(-.1 * flap); x.globalAlpha = 1; x.drawImage(wing, -W * .1, -W * .6, wing.width * k, wing.height * k); x.restore(); } }
  const cell = (i, a) => { x.globalAlpha = a; x.drawImage(sheet, (i % SOUL_AURA_COLS) * S, Math.floor(i / SOUL_AURA_COLS) * S, S, S, 0, 0, W, W); };
  cell(f, 1); if (m > .02) cell((f + 1) % SOUL_AURA_N, m);
  // 足元から勢いよく昇る炎の舌
  { const n = 5 + stage, tw = W * .125, th = tw * tongue.height / tongue.width; for (let i = 0; i < n; i += 1) { const p = ((t / (760 + i * 90) + i * .39 + seed) % 1 + 1) % 1, sd = i % 2 ? 1 : -1, px = W * (.5 + sd * (.13 + .15 * ((i * .618) % 1)) * (1 - .35 * p)), k = 1.25 - .7 * p; x.globalAlpha = Math.sin(Math.PI * Math.min(1, p * 1.15)) * .85; x.drawImage(tongue, px - tw * k / 2, W * (.94 - .7 * p) - th * k, tw * k, th * k); } }
  if (stage === 5 && vh > 0) { const H = halo.width / S * W * .62; x.save(); x.translate(W / 2, W * .5); x.rotate(-t / 4200); x.globalAlpha = .72 * vh; x.drawImage(halo, -H / 2, -H / 2, H, H); x.restore(); }
  if (crown && vc > 0) { const cw = crown.width / S * W, ch = crown.height / S * W; x.globalAlpha = Math.min(1, vc * 2); x.drawImage(crown, (W - cw) / 2, W * (.002 - .09 * (1 - vc) + .006 * Math.sin(t / 800 + seed * 5)), cw, ch); }
  if (sparks) for (let i = 0; i < stage * 3; i += 1) {
    const life = ((t / (2300 + i * 170) + i * .37 + seed) % 1 + 1) % 1, sd = i % 2 ? 1 : -1, px = W * (.5 + sd * (.2 + .16 * ((i * .618) % 1)) + .02 * Math.sin(life * 9 + i)), py = W * (.9 - life * .8), r = W * .011 * (1 + (i % 3) * .3);
    x.globalAlpha = Math.sin(life * Math.PI); x.fillStyle = stage === 5 ? RITE_RAINBOW[i % 5] : SOUL_AURA_TINT[stage]; riteShard(x, px, py, r); x.fillStyle = '#fff'; riteShard(x, px, py, r * .45);
  }
  x.globalAlpha = 1;
};
// 動かす時計は全部で1つ。見えている子だけを、1秒に18回ほど描く
const soulAuraLive = new Set(); let soulAuraRaf = 0, soulAuraLast = 0;
const soulAuraTick = (t) => {
  soulAuraRaf = 0; if (!soulAuraLive.size) return;
  if (Math.abs(t - soulAuraLast) > 54 && document.visibilityState !== 'hidden') { soulAuraLast = t; const rite = document.querySelector('.mh-rite'); for (const a of soulAuraLive) if (a.seen && a.e.bank && (!rite || rite.contains(a.x.canvas))) soulAuraDraw(a.x, a.W, a.e.bank, t, a.seed, a.sparks, a.show); }
  soulAuraRaf = requestAnimationFrame(soulAuraTick);
};
const soulAuraMount = (canvas, { stage, size = 232, px = 240, seed = 0, sparks = false, still = false, show = null }) => {
  canvas.width = canvas.height = px;
  const a = { x: canvas.getContext('2d'), W: px, seed, sparks, show, seen: true, e: soulAuraTake(stage, size) }; let gone = false, io = null;
  a.e.p.then((b) => { if (gone) return; soulAuraDraw(a.x, px, b, 0, seed, sparks, show); if (still) return; soulAuraLive.add(a); if (!soulAuraRaf) soulAuraRaf = requestAnimationFrame(soulAuraTick); }).catch(() => {});
  if (!still && typeof IntersectionObserver === 'function') { io = new IntersectionObserver((r) => { a.seen = r[r.length - 1].isIntersecting; }); io.observe(canvas); }
  return () => { gone = true; soulAuraLive.delete(a); if (io) io.disconnect(); soulAuraGive(stage, size); canvas.width = canvas.height = 0; };
};

// ==== 円盤石の再生 ====
// 円盤石はCDからモンスターを再生できることが元(社長)。正面を向いた面のまま回るのが主役。
//   ゆっくり回り始める → 加速 → 最高速(虹の照り返しが強まり、縁の光の尾が輪になるまで伸びる) 〜1880 → ぴたりと止まって静まる 〜2080 → 光の柱 → 現れる → 結果 〜3000(とびきりは +600)。
//   2026-12-22 社長「もっと長く回す」
// 時刻だけで絵が決まるので、途中で押したら最後の形へ飛ばせる。回すのは、彫りのある内側の面(縁は光を受けたまま動かさない = 継ぎ目がずれない)
const RITE_DISC = { src: 'images/home/temple-altar.webp', size: 1600, cx: 816, cy: 460, face: 347, rim: 412 };
// 円盤だけを使う所(riteSpinDiscMount)の小さい写し。祭壇の絵の (410,60) から 824×824 を切り出し、縁の丸の外を透明にしただけ(縮めない・描き直さない)。550KB を丸ごと読まないため
//   値の意味は RITE_DISC と同じ(cx・cy・face = 回す面 / rx・ry・rim = 縁)。祭壇の絵を替えたら、同じ所を切り出し直す
const RITE_DISC_ONLY = { src: 'images/home/temple-disc.webp', size: 824, cx: 406, cy: 400, face: 347, rx: 412, ry: 412, rim: 412 };
const RITE_TONE = [['#c9efff', '#54bcff'], ['#fff0b4', '#ffb52e'], ['#ffffff', '#ff9ad8']];
const RITE_SPIN = { up: 1880, stop: 130, hush: 70, out: 920, turns: 9, extra: 600, grow: .66 };
// 個体の出来(4つの能力の、出る幅の中の位置の平均)。見せ方だけに使う。0 = ふつう / 1 = 上出来 / 2 = とびきり
const riteDiscTier = (masu, base) => {
  const s = masu && masu.individualStats; if (!s || !base) return 0;
  const v = [['hp', 'baseHp'], ['atk', 'baseAtk'], ['def', 'baseDef'], ['guts', 'baseGuts']].map(([k, b]) => { const n = Number(base[b]); return n > 0 && Number.isFinite(Number(s[k])) ? riteClamp((Number(s[k]) / n - .9) / .2) : .5; });
  const q = v.reduce((a, b) => a + b, 0) / v.length; return q >= .78 ? 2 : q >= .65 ? 1 : 0;
};
const riteDiscTime = (tier) => { const up = RITE_SPIN.up + (tier === 2 ? RITE_SPIN.extra : 0), burst = up + RITE_SPIN.stop + RITE_SPIN.hush; return { up, stop: up + RITE_SPIN.stop, burst, end: burst + RITE_SPIN.out }; };
// ---- ほかの担当も使う部品(ビートの結果・カードのパックなど) ----
// 円盤の面を作る。face・blur・sheen は置き先の canvas、F は1辺の画素。返す lit が、彫りの溝の光(色つき)。
//   ★回す中心は、絵の (816,460)・半径 347 の内側の面だけ。縁(中心 822,472・半径 412)は回さない(厚みと影ががたつく)
const riteRest = () => new Promise((ok) => setTimeout(ok, 0)); // 準備を小分けにして、手を止めない
const riteSheen = () => {
  // CDの照り返し: 光は動かず面だけが回るので、虹の帯は同じ向きに残って、ふるえる
   const B = 260, sheen = riteCanvas(B), x = sheen.getContext('2d'), ramp = x.createLinearGradient(0, 0, 40, 0); ['#ff9ac4', '#ffc2a0', '#ffeeaa', '#b4f5cf', '#9adcff', '#a9b4ff', '#e2a8ff'].forEach((c, i) => ramp.addColorStop(i / 6, c)); x.fillStyle = ramp; x.fillRect(0, 0, 40, 1); const cd = x.getImageData(0, 0, 40, 1).data, CD = Array.from({ length: 40 }, (_, i) => `rgb(${cd[i * 4]},${cd[i * 4 + 1]},${cd[i * 4 + 2]})`); x.clearRect(0, 0, 40, 1); x.translate(B / 2, B / 2); for (const [a0, w, al] of [[-.95, .5, .85], [2.2, .5, .75], [.35, .24, .4], [3.5, .24, .4]]) for (let i = 0; i < 40; i += 1) { const u = i / 39, a = a0 + (u - .5) * w * 2; x.globalAlpha = al * Math.pow(Math.sin(u * Math.PI), 1.7) * .42; x.strokeStyle = CD[Math.round(u * 39)]; x.lineWidth = B * .5 * w / 12; x.beginPath(); x.moveTo(Math.cos(a) * B * .07, Math.sin(a) * B * .07); x.lineTo(Math.cos(a) * B * .49, Math.sin(a) * B * .49); x.stroke(); }
    x.globalCompositeOperation = 'destination-out'; x.lineWidth = .8; x.strokeStyle = '#000'; x.globalAlpha = .4; for (let r = 14; r < B / 2; r += 5) { x.beginPath(); x.arc(0, 0, r, 0, RITE_TAU); x.stroke(); } 
  return sheen;
};
// 円盤の下ごしらえ(面・溝の型・虹の帯)。神殿の画面にいる間に作っておくと、始まる時に手が止まらない。離れたら手放す
let riteReady = null; // { F, face, mask, sheen }
const riteCool = () => { const w = riteReady; riteReady = null; if (w) for (const c of [w.face, w.mask, w.sheen]) { c.width = 0; c.height = 0; } };
const riteFace = async (img, F, D = RITE_DISC) => {
  const face = riteCanvas(F), x = face.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.beginPath(); x.arc(F / 2, F / 2, F / 2 - .5, 0, RITE_TAU); x.clip(); x.drawImage(img, D.cx - D.face, D.cy - D.face, D.face * 2, D.face * 2, 0, 0, F, F); await riteRest();
  // 彫りの溝(絵の暗い所)だけを拾う。行を分けて、手を止めない
  const mask = riteCanvas(F), m = mask.getContext('2d'), step = Math.ceil(F / 6);
  for (let y0 = 0; y0 < F; y0 += step) { const h = Math.min(step, F - y0), d = x.getImageData(0, y0, F, h), p = d.data; for (let y = 0; y < h; y += 1) for (let q = 0; q < F; q += 1) { const i = (y * F + q) * 4, r = Math.hypot(q - F / 2, y + y0 - F / 2) / (F / 2), l = p[i] * .5 + p[i + 1] * .4 + p[i + 2] * .1; p[i] = p[i + 1] = p[i + 2] = 255; p[i + 3] = 255 * riteClamp((112 - l) / 38) * riteClamp((.985 - r) / .02); } m.putImageData(d, 0, y0); await riteRest(); }
  return { F, face, mask, sheen: riteSheen() };
};
const riteWarm = async (F = 480) => { if (riteReady) return; try { const img = await riteImage(RITE_DISC.src), w = await riteFace(img, F); if (riteReady) return; riteReady = w; } catch (_) { /* 作れなくても、始まる時に作る */ } };
const riteDiscLayers = async (img, { F: want, tone, rainbow = false, face, blur, sheen, spins = true, D = RITE_DISC }) => {
  let F = want; const own = riteReady && Math.abs(riteReady.F - F) < 130 ? null : await riteFace(img, F, D), w = own || riteReady; F = w.F; const { mask } = w;
  face.width = face.height = F; face.getContext('2d').drawImage(w.face, 0, 0); await riteRest();
  const tint = (col) => { const c = riteCanvas(F), x = c.getContext('2d'); x.drawImage(mask, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = rainbow ? riteConic(x, F / 2, F / 2) : col; x.fillRect(0, 0, F, F); return c; };
  const lit = riteCanvas(F), lx = lit.getContext('2d'); { const im = tint(tone[1]), a = riteCanvas(F / 6), b = riteCanvas(F / 14); a.getContext('2d').drawImage(im, 0, 0, a.width, a.width); b.getContext('2d').drawImage(a, 0, 0, b.width, b.width); lx.imageSmoothingQuality = 'high'; lx.drawImage(b, -5, -5, F + 10, F + 10); lx.drawImage(a, 0, 0, F, F); lx.drawImage(tint(tone[0]), 0, 0); }
  if (!spins) { if (own) for (const c of [own.face, own.mask, own.sheen]) { c.width = 0; c.height = 0; } return lit; } // 回らない儀式では、速いときの面と虹の照り返しは要らない
  await riteRest();
  // 速いときの面 = 少しずつ回して重ねた物(ぼかしは使わない)
  { const B = Math.min(F, 320); blur.width = blur.height = B; const x = blur.getContext('2d'); x.translate(B / 2, B / 2); for (let i = 0; i < 28; i += 1) { x.rotate(RITE_TAU / 28); x.globalAlpha = 1 / (i + 1); x.drawImage(face, -B / 2, -B / 2, B, B); x.globalAlpha = .06; x.globalCompositeOperation = 'lighter'; x.drawImage(lit, -B / 2, -B / 2, B, B); x.globalCompositeOperation = 'source-over'; } }
  if (sheen) { sheen.width = sheen.height = w.sheen.width; sheen.getContext('2d').drawImage(w.sheen, 0, 0); }
  if (own) for (const c of [own.face, own.mask, own.sheen]) { c.width = 0; c.height = 0; }
  return lit;
};
// モンスターの白い影を1枚に焼く(filter を毎コマ計算させない)。canvas を箱いっぱいに置き、足元をそろえる
const riteWhite = async (canvas, src, w, h) => { const im = await riteImage(src), k = Math.min(w / im.naturalWidth, h / im.naturalHeight), iw = im.naturalWidth * k, ih = im.naturalHeight * k, q = Math.min(1.5, window.devicePixelRatio || 1); canvas.width = Math.round(w * q); canvas.height = Math.round(h * q); const x = canvas.getContext('2d'); x.setTransform(q, 0, 0, q, 0, 0); x.imageSmoothingQuality = 'high'; x.drawImage(im, (w - iw) / 2, h - ih, iw, ih); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); };
// 正面のまま回して止める円盤。box の中の data-disc="rim|face|blur|sheen|glow" を動かす。
//   run(p) … p = 0〜1 の進み。easing='stop'(速く始まり、減速して止まる)/ 'rise'(ゆっくり → 加速 → 急に止まる)。どちらも必ず元の向きで止まる
const riteSpinDiscMount = async (box, { size, tone = 'blue', turns = 3, easing = 'stop' }) => {
  const D = RITE_DISC_ONLY, el = (n) => box.querySelector(`[data-disc="${n}"]`), img = await riteImage(D.src), px = Math.min(2, window.devicePixelRatio || 1), k = size / (D.rim * 2), want = Math.round(Math.min(480, D.face * 2, D.face * 2 * k * px));
  const rim = el('rim'), face = el('face'), blur = el('blur'), sheen = el('sheen'), glow = el('glow'), P = Math.round(Math.min(D.rim * 2, size * px)), { rx, ry } = D;
  rim.width = rim.height = P; const x = rim.getContext('2d'); x.imageSmoothingQuality = 'high'; x.beginPath(); x.arc(P / 2, P / 2, P / 2 - 1, 0, RITE_TAU); x.clip(); x.drawImage(img, rx - D.rim, ry - D.rim, D.rim * 2, D.rim * 2, 0, 0, P, P);
  const lit = await riteDiscLayers(img, { F: want, tone: RITE_TONE[{ blue: 0, gold: 1, rainbow: 2 }[tone] || 0], rainbow: tone === 'rainbow', face, blur, sheen, D }), F = lit.width; img.src = '';
  glow.width = glow.height = F; glow.getContext('2d').drawImage(lit, 0, 0); lit.width = 0;
  for (const e of [face, blur, sheen, glow]) { e.style.left = `${(D.cx - D.face - rx + D.rim) * k}px`; e.style.top = `${(D.cy - D.face - ry + D.rim) * k}px`; e.style.width = e.style.height = `${D.face * 2 * k}px`; }
  rim.style.left = rim.style.top = '0'; rim.style.width = rim.style.height = `${size}px`;
  const rise = .66, vm = 1 / (rise / 3.4 + (.94 - rise) + .03), at = (p) => { if (p >= 1) return [0, 0]; if (easing === 'stop') { const q = 1 - p; return [turns * (1 - q * q * q), q * q]; } if (p < rise) return [turns * vm * rise / 3.4 * Math.pow(p / rise, 3.4), Math.pow(p / rise, 2.4)]; if (p < .94) return [turns * vm * (rise / 3.4 + p - rise), 1]; const u = (p - .94) / .06; return [turns * vm * (rise / 3.4 + .94 - rise + .06 * (u - u * u / 2)), 1 - u]; };
  const run = (p, light = 1) => { const [turn, v] = at(riteClamp(p)), fast = riteClamp((v - .3) / .6), rot = `rotate(${turn}turn)`; face.style.transform = glow.style.transform = blur.style.transform = rot; blur.style.opacity = fast; sheen.style.opacity = riteClamp(.12 + .95 * v); sheen.style.transform = `rotate(${Math.sin(p * 40) * 5 - turn * 9}deg)`; glow.style.opacity = light * (1 - fast * .4); };
  return { run, free: () => { for (const c of [rim, face, blur, sheen, glow]) { c.width = 0; c.height = 0; } } };
};
// 光の柱・放射・足元の輪(奥の canvas へ)。tb = 解き放ってからのミリ秒。o = { X, Y, R, feet, c0, col(i), tier, level(省くと 0) }
const riteBurstLight = (xb, o, tb) => {
  const { X, Y, R, feet, c0, col, tier = 0 } = o;
  const ray = riteSeg(tb, 0, 160) * (1 - riteSeg(tb, 420, 1300) * (tier ? .55 : .85)), n = 14 + tier * 4, by = Y + R * .5;
  if (ray > .01) for (let i = 0; i < n; i += 1) { const a = i / n * RITE_TAU + tb * .00012, w = .035 + riteRnd(i) * .06, L = R * (1.7 + riteRnd(i + 3) * 1.4) * riteOut(riteSeg(tb, 0, 300)); if (L < 1) continue; const g = xb.createRadialGradient(X, by, R * .1, X, by, Math.max(R * .11, L)); g.addColorStop(0, col(i)); g.addColorStop(1, '#0000'); xb.globalAlpha = ray * (.22 + .2 * riteRnd(i + 6)); xb.fillStyle = g; xb.beginPath(); xb.moveTo(X, by); xb.arc(X, by, L, a - w, a + w); xb.fill(); }
  const pil = 1 - riteSeg(tb, 60, 560); if (pil > 0) { const w = R * (.25 + .75 * riteOut(riteSeg(tb, 0, 140))) * (.35 + .65 * pil), g = xb.createLinearGradient(X - w, 0, X + w, 0); g.addColorStop(0, '#0000'); g.addColorStop(.5, c0); g.addColorStop(1, '#0000'); xb.globalAlpha = pil * .85; xb.fillStyle = g; xb.fillRect(X - w, 0, w * 2, feet); }
  for (let i = 0; i < 2 + (tier ? 1 : 0); i += 1) { const q = riteOut(riteSeg(tb, i * 90, 620 + i * 130)); if (q <= 0 || q >= 1) continue; xb.globalAlpha = (1 - q) * .9; xb.strokeStyle = c0; xb.lineWidth = 7 * (1 - q) + .5; xb.beginPath(); xb.ellipse(X, feet - 6, R * (.3 + 1.5 * q), R * (.3 + 1.5 * q) * .24, 0, 0, RITE_TAU); xb.stroke(); }
};
// 不ぞろいな石のかけら(手前の canvas へ)。chip = 石の絵の切れはし
const riteBits = Array.from({ length: 26 }, (_, i) => ({ a: i / 26 * RITE_TAU + riteRnd(i) * .3, q: .5 + riteRnd(i + 9) * .4, z: 4 + Math.pow(riteRnd(i + 5), 2.4) * 17, sp: .8 + riteRnd(i + 3) * 1.1, rot: (riteRnd(i + 7) - .5) * 9, pts: [0, 1, 2, 3, 4].map((k) => { const b = k / 5 * RITE_TAU, r = .45 + riteRnd(i * 5 + k) * .55; return [Math.cos(b) * r * 1.35, Math.sin(b) * r * .8]; }) }));
const riteBurstStones = (xf, o, tb, chip) => {
  const { X, Y, R, c0 } = o, L = riteSeg(tb, 0, 760); if (L >= 1) return;
  for (const q of riteBits) { const r = R * q.q + R * q.sp * riteOut(L) * 1.05; xf.save(); xf.globalCompositeOperation = 'source-over'; xf.globalAlpha = 1 - L * L * L; xf.translate(X + Math.cos(q.a) * r, Y + Math.sin(q.a) * r + 260 * L * L); xf.rotate(q.rot * L); const zz = q.z * (1.1 - .4 * L) * R / 180; xf.beginPath(); q.pts.forEach(([a, b], i) => (i ? xf.lineTo(a * zz, b * zz) : xf.moveTo(a * zz, b * zz))); xf.closePath(); xf.save(); xf.clip(); xf.drawImage(chip, -zz * 1.4, -zz * 1.4, zz * 2.8, zz * 2.8); xf.restore(); xf.globalAlpha *= .45 * (1 + Math.sin(q.a * 9)); xf.fillStyle = '#1b0f08'; xf.fill(); xf.strokeStyle = c0; xf.lineWidth = 1; xf.stroke(); xf.restore(); }
};
// ひし形の欠片が散る(手前の canvas へ)
const riteBurstShards = (xf, o, tb) => {
  const { X, Y, R, col, tier = 0 } = o;
  for (let i = 0; i < 26 + tier * 14; i += 1) { const l = riteSeg(tb, 0, 500 + riteRnd(i) * 600); if (l >= 1) continue; const a = riteRnd(i + 20) * RITE_TAU, r = R * (.3 + (.9 + riteRnd(i + 2) * 1.3) * riteOut(l)); xf.globalAlpha = 1 - l; xf.fillStyle = col(i); xf.save(); xf.translate(X + Math.cos(a) * r, Y + R * .4 + Math.sin(a) * r + 60 * l * l); xf.rotate(a + Math.PI / 2); riteShard(xf, 0, 0, 1.7 + riteRnd(i + 60) * 2, 5 - 3 * l); xf.restore(); }
};

// host の中に置いた要素(data-rite="…")を動かす。W・H は画面の大きさ
// 儀式ごとの時刻(ミリ秒): burst = 解き放つ / end = 結果が出そろう。色は [明るい方, 濃い方]
const RITE_KINDS = {
  disc: { tone: null },
  fusion: { burst: 1160, out: 840, tone: ['#fff1cf', '#ffb35c'], other: ['#d5f0ff', '#5cb8ff'] },
  rebirth: { burst: 820, out: 780, tone: ['#fff3c4', '#ffb02e'] },
  transcend: { burst: 2480, out: 1560, tone: ['#fff4d0', '#ff9fcb'] },
  soul: { byStage: [[1500, 1150], [1620, 1250], [1760, 1450], [1900, 1650], [2100, 2400]], tone: null }, // 段階が上がるほど長く、Ⅴは輪 → 柱 → 冠が順に現れる
  offering: { burst: 1180, out: 880, tone: ['#d8fbff', '#46d3f2'] },
  donation: { burst: 560, out: 940, tone: ['#fff6d6', '#ffd77a'] },
  reincarnate: { burst: 1330, out: 870, tone: ['#dfe6ff', '#8f9dff'] },
};
const riteTimes = (kind, tier, stage) => { const k = RITE_KINDS[kind], [burst, out] = k.byStage ? k.byStage[Math.max(0, Math.min(4, stage - 1))] : [k.burst, k.out], gap = kind === 'soul' ? 330 : kind === 'transcend' ? 420 : 190; return burst ? { up: burst - gap, stop: burst - gap + 130, burst, end: burst + out } : riteDiscTime(tier); };
const riteDiscMount = async (host, { W, H, tier: rank = 0, bottom = 236, top = 0, kind = 'disc', stage = 0, show = null, count = 1 }) => {
  const D = RITE_DISC, el = (n) => host.querySelector(`[data-rite="${n}"]`), T = riteTimes(kind, rank, stage), wide = W > H, plain = kind !== 'disc', spins = kind === 'disc' || kind === 'reincarnate';
  const tier = plain ? (stage === 5 ? 2 : 0) : rank, tone = kind === 'soul' ? [['#d3ecff', '#4aa8ff'], ['#fff6c4', '#ffd02e'], ['#d2ffdc', '#48d978'], ['#ffd9c8', '#ff5a48'], RITE_TONE[2]][stage - 1] : RITE_KINDS[kind].tone || RITE_TONE[tier];
  const img = await riteImage(D.src);
  // 置き場所: 縦は円盤を上に大きく。横は左半分に置く(右は結果の札)
  const area = wide ? W * .54 : W, R = Math.min(area * .47, (H - (wide ? 0 : bottom)) * (wide ? .36 : .31)), s = R / D.rim, X = area / 2, Y = Math.max(R * 1.1 + Math.min(40, top), wide ? H * .4 : (H - bottom) * .36), px = Math.min(2, window.devicePixelRatio || 1);
  const mh = R * 1.55, feet = Y + R * 1.5 > H - (wide ? 8 : bottom) + 14 ? H - (wide ? 8 : bottom) + 14 : Y + R * 1.5;
  const art = el('art'), face = el('face'), blur = el('blur'), glow = el('glow'), sheen = el('sheen'), back = el('back'), front = el('front'), dim = el('dim'), flash = el('flash'), res = el('result'), shade = el('shade'), foot = el('foot'), cams = [el('cam'), el('cam2')], mons = [...host.querySelectorAll('[data-rite="mon"]')];
  const put = (e, x, y, w, h) => { e.style.left = `${x}px`; e.style.top = `${y}px`; e.style.width = `${w}px`; e.style.height = `${h}px`; };
  // 祭壇の絵は、見える分だけを出す大きさで写す(1600×1600 をほどいたまま持たない)
  const ap = Math.min(px, 1.5, 1 / s * 1.02), pad = 24; art.width = Math.round((W + pad * 2) * ap); art.height = Math.round((H + pad * 2) * ap); put(art, -pad, -pad, W + pad * 2, H + pad * 2);
  const ax = art.getContext('2d'); ax.setTransform(ap, 0, 0, ap, pad * ap, pad * ap); ax.imageSmoothingQuality = 'high';
  const ox = X - D.cx * s, oy = Y - D.cy * s, aw = D.size * s; ax.drawImage(img, ox, oy, aw, aw);
  if (oy > -pad) { ax.save(); ax.translate(0, oy); ax.scale(1, -1); ax.drawImage(img, 0, 0, D.size, 220, ox, -1, aw, 220 * s); ax.restore(); } // 絵の上の端より上は、葉の所を折り返してつなぐ
  if (oy > -pad) { const g = ax.createLinearGradient(0, -pad, 0, oy + 46); g.addColorStop(0, '#0f1f14f2'); g.addColorStop(.45, '#0f1f14b0'); g.addColorStop(1, '#0f1f1400'); ax.fillStyle = g; ax.fillRect(-pad, -pad, W + pad * 2, oy + 46 + pad); } // 折り返しの光の筋が山形に見えないよう、上を木かげにする
  // 絵の外(横の低い画面の左右・縦長の画面の下)は、絵の端の色へ溶かす
  const edge = (x0, y0, x1, y1, rx, ry, rw, rh) => { const g = ax.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#07100d00'); g.addColorStop(1, '#07100d'); ax.fillStyle = g; ax.fillRect(rx, ry, rw, rh); };
  if (oy + aw < H + pad) edge(0, oy + aw * .8, 0, oy + aw * .98, -pad, oy + aw * .8, W + pad * 2, H + pad);
  if (ox + aw < W + pad) { // 横の低い画面: 絵の右に、同じ絵の森の所を大きく続ける(つなぎ目は溶かす)
    const x0 = ox + aw - R * .5, w = W + pad - x0, h = H + pad * 2, c = riteCanvas(w * ap, h * ap), x = c.getContext('2d'), sw = 340, sh = Math.min(900, sw * h / w);
    x.drawImage(img, 1240, 40, sw, sh, 0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; const g = x.createLinearGradient(0, 0, R * .5 * ap, 0); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); ax.drawImage(c, x0, -pad, w, h); c.width = 0;
  }
  // 回す面
  const want = Math.round(Math.min(480, D.face * 2, D.face * s * 2 * px)), fr = D.face * s;
  for (const e of [face, blur, glow, sheen]) put(e, X - fr, Y - fr, fr * 2, fr * 2);
  const lit = await riteDiscLayers(img, { F: want, tone, rainbow: tier === 2, face, blur, sheen, spins }), F = lit.width;
  const chip = riteCanvas(64); chip.getContext('2d').drawImage(img, D.cx - 60, D.cy + 90, 90, 90, 0, 0, 64, 64); img.src = '';
  glow.width = glow.height = F; const gx = glow.getContext('2d'), DP = 1; for (const c of [back, front]) { c.width = Math.round(W * DP); c.height = Math.round(H * DP); }
  for (const c of cams) c.style.transformOrigin = `${X}px ${Y}px`;
  for (const m of [...mons, ...host.querySelectorAll('[data-rite="sub"],[data-rite="aura-from"],[data-rite="aura-to"]')]) put(m, X - mh * .6, feet - mh, mh * 1.2, mh);
  const whites = [...host.querySelectorAll('canvas[data-white]')]; await Promise.all(whites.map((c) => { const body = c.parentElement.previousElementSibling, art2 = body && body.querySelector('[style*="transform"]'); if (art2) c.style.transform = art2.style.transform; return riteWhite( // 絵ごとの大きさの調整(DyedMonsterImage)を、白い影にも写す
    c, c.getAttribute('data-white'), mh * 1.2, mh).catch(() => {}); })); put(shade, X - mh * .42, feet - mh * .07, mh * .84, mh * .13);
  const [c0, cA] = tone, sub = el('sub'), subs = [...host.querySelectorAll('[data-rite="sub"]')], auraFrom = el('aura-from'), auraTo = el('aura-to'), star = el('star'), word = el('word'), col = (i) => tier === 2 ? RITE_RAINBOW[i % 5] : i % 3 ? cA : c0, xb = back.getContext('2d'), xf = front.getContext('2d');
  // 回る量: 加速(x^2.4)→ 最高速のまま → 急に止まる。速さが途切れないようにつなぎ、最後はちょうど元の向きで止まる
  const turns = (kind === 'reincarnate' ? -4 : RITE_SPIN.turns + (kind === 'disc' && tier === 2 ? 5 : 0)), Ta = T.up * RITE_SPIN.grow, Tc = T.up - Ta, Ts = RITE_SPIN.stop, Vm = 1 / (Ta / 3.4 + Tc + Ts * .45);
  const speed = (t) => (t >= T.stop ? 0 : t < Ta ? Math.pow(t / Ta, 2.4) : t < T.up ? 1 : 1 - (t - T.up) / Ts);
  const angle = (t) => { if (!spins || t >= T.stop) return 0; if (t < Ta) return turns * Vm * Ta / 3.4 * Math.pow(t / Ta, 3.4); const a = Ta / 3.4 * Vm; if (t < T.up) return turns * (a + Vm * (t - Ta)); const u = (t - T.up) / Ts, c = a + Vm * Tc, rest = 1 - c, m = Vm * Ts; return turns * (c + m * u + (3 * rest - 2 * m) * u * u + (m - 2 * rest) * u * u * u); };
  let lastGlow = -1, lastFx = -1e9, paint = true, lastCam = '', lastSheen = -1e9, lastAll = -1e9; const put2 = (e, k, v) => { const c = e.__p || (e.__p = {}); if (c[k] !== v) { c[k] = v; e.style[k] = v; } }; // 光を描く面は1秒に30回まで(円盤と本人の動きは毎コマ)
  const cy = feet - mh * .52, dot = (c, x, y, r, a, k) => { c.globalAlpha = a; c.fillStyle = k; c.beginPath(); c.arc(x, y, r, 0, RITE_TAU); c.fill(); };
  // 合体: 2つの光が回り合いながら近づく。通った跡を帯で残す。p = 0〜1 の進み
  const orbit = (p, side) => { const q = p * p, a = (side > 0 ? 0 : Math.PI) + q * RITE_TAU * 1.75, r = R * .66 * (1 - q * q); return [X + Math.cos(a) * r, cy - R * .34 * p + Math.sin(a) * r * .5]; };
  const fusionPull = (t) => {
    const p = riteSeg(t, 380, T.burst - 90), pal = [tone, RITE_KINDS.fusion.other]; if (t < 200) return;
    for (const sd of [0, 1]) { const [a, b] = pal[sd]; xf.lineCap = 'round'; for (const [w0, al, k] of [[.3, .22, b], [.17, .45, b], [.07, .9, a]]) { const n = 34; for (let i = 0; i < n; i += 1) { const p1 = p - i * .011, p2 = p1 - .0135; if (p2 <= 0) break; const [x1, y1] = orbit(p1, sd ? 1 : -1), [x2, y2] = orbit(p2, sd ? 1 : -1), f = 1 - i / n; xf.globalAlpha = al * f * f; xf.strokeStyle = k; xf.lineWidth = Math.max(.5, R * w0 * f * (.8 + .5 * p)); xf.beginPath(); xf.moveTo(x1, y1); xf.lineTo(x2, y2); xf.stroke(); } }
      const [x, y] = orbit(p, sd ? 1 : -1), h = riteSeg(t, 300, 480), g = xb.createRadialGradient(x, y, 1, x, y, R * .72); g.addColorStop(0, b); g.addColorStop(1, '#0000'); xb.globalAlpha = .6 * h; xb.fillStyle = g; xb.fillRect(x - R, y - R, R * 2, R * 2); }
  };
  // 合体の光の柱に、2色の帯がねじれて昇る
  const helix = (tb) => { const k = 1 - riteSeg(tb, 120, 760); if (k <= 0) return; xb.lineCap = 'round'; for (const sd of [0, 1]) { xb.strokeStyle = sd ? RITE_KINDS.fusion.other[1] : tone[1]; for (const [lw, al] of [[R * .1, .3], [R * .028, 1]]) { xb.lineWidth = lw * k; xb.globalAlpha = al * k; xb.beginPath(); for (let i = 0; i <= 96; i += 1) { const y = feet - (feet + 20) * i / 96 * riteOut(riteSeg(tb, 0, 260)), x = X + Math.sin(i * .175 + tb * .012 + sd * Math.PI) * R * (.3 + .5 * riteSeg(tb, 0, 500)); if (i) xb.lineTo(x, y); else xb.moveTo(x, y); } xb.stroke(); } } };
  // 超越: 上限の輪。3回打たれてひびが入り、最後に砕ける
  const HITS = [520, 1130, 1760], HEAVY = [6, 11, 18], CR = Math.min(mh * .62, area * .46), crackAt = (h, i) => { const a = -Math.PI / 2 + h * 2.2 + i * .9 + riteRnd(h * 7 + i) * .7; return [a, .72 + riteRnd(h * 9 + i) * .16]; };
  const ringArc = (c, a0, a1, r, dx = 0, dy = 0) => { for (const [k, lw, al, st] of [[1, CR * .17, 1, '#4c4a45'], [1, CR * .13, 1, '#8b8577'], [1.045, 2, .9, '#f4d27c'], [.93, 2, .9, '#e0ad45']]) { c.globalAlpha = al * r; c.strokeStyle = st; c.lineWidth = lw; c.beginPath(); c.arc(X + dx, cy + dy, CR * k, a0, a1); c.stroke(); } };
  const capRing = (t) => {
    const inn = riteOut(riteSeg(t, 60, 300)), qk = quake(t); xf.save(); xf.translate(Math.sin(t * .19) * qk * .7, Math.cos(t * .17) * qk * .7); xf.globalCompositeOperation = 'source-over'; xf.lineCap = 'butt'; ringArc(xf, 0, RITE_TAU, inn);
    for (let i = 0; i < 24; i += 1) { const a = i / 24 * RITE_TAU; xf.globalAlpha = inn * .7; xf.strokeStyle = '#2b2822'; xf.lineWidth = i % 3 ? 1.5 : 3; xf.beginPath(); xf.moveTo(X + Math.cos(a) * CR * .96, cy + Math.sin(a) * CR * .96); xf.lineTo(X + Math.cos(a) * CR * 1.02, cy + Math.sin(a) * CR * 1.02); xf.stroke(); } xf.restore();
    // 打ちおろす光。ひびの入る所へ、画面の外から落ちる
    HITS.forEach((at, h) => { const q = riteSeg(t, at - 130, at); if (q <= 0 || q >= 1) return; for (let i = 0; i <= h + 1; i += 1) { const [a] = crackAt(h, i), x1 = X + Math.cos(a) * CR, y1 = cy + Math.sin(a) * CR, d = R * 3.2 * (1 - q), g = xf.createLinearGradient(x1 + Math.cos(a) * d, y1 + Math.sin(a) * d, x1 + Math.cos(a) * (d + R * 1.4), y1 + Math.sin(a) * (d + R * 1.4)); g.addColorStop(0, '#fff'); g.addColorStop(.3, cA); g.addColorStop(1, '#0000'); xf.globalAlpha = 1; xf.strokeStyle = g; xf.lineWidth = R * (.05 + .025 * h); xf.lineCap = 'round'; xf.beginPath(); xf.moveTo(x1 + Math.cos(a) * d, y1 + Math.sin(a) * d); xf.lineTo(x1 + Math.cos(a) * (d + R * 1.4), y1 + Math.sin(a) * (d + R * 1.4)); xf.stroke(); } });
    HITS.forEach((at, h) => { if (t < at) return; const fall = riteSeg(t, at, at + 640); if (fall < 1) { xf.save(); xf.globalCompositeOperation = 'source-over'; for (let i = 0; i < 6 + h * 5; i += 1) { const a = crackAt(h, i % (h + 2))[0] + (riteRnd(i + h * 20) - .5) * .5, v = R * (.25 + riteRnd(i + 3) * .7), x = X + Math.cos(a) * (CR + v * riteOut(fall)), y = cy + Math.sin(a) * (CR + v * riteOut(fall)) + 300 * fall * fall, zz = 3 + riteRnd(i + h * 9) * (5 + 3 * h); xf.globalAlpha = 1 - fall * fall; xf.fillStyle = i % 3 ? '#8b8577' : '#4c4a45'; xf.save(); xf.translate(x, y); xf.rotate(riteRnd(i) * 9 * fall); xf.beginPath(); riteBits[i].pts.forEach(([p, q2], n) => (n ? xf.lineTo(p * zz, q2 * zz) : xf.moveTo(p * zz, q2 * zz))); xf.closePath(); xf.fill(); xf.restore(); } xf.restore(); } const q = riteSeg(t, at, at + 260), heat = 1 - .45 * riteSeg(t, at + 60, at + 380) + .7 * riteSeg(t, HITS[2] + 200, T.burst); for (let i = 0; i <= h + 1; i += 1) { const [a] = crackAt(h, i); xf.strokeStyle = i % 2 ? '#fff' : cA; for (const [lw, al] of [[8, .28], [2.6, 1]]) { xf.lineWidth = lw; xf.globalAlpha = Math.min(1, al * heat); xf.beginPath(); for (const fork of [0, .1, -.13]) { let b = a; for (let j = fork ? 3 : 0; j <= 7; j += 1) { const r = CR * (.9 + j * .029); b = a + (riteRnd(h * 31 + i * 7 + j) - .5) * .045 + fork * (j - 3) / 4; xf[j > (fork ? 3 : 0) ? 'lineTo' : 'moveTo'](X + Math.cos(b) * r, cy + Math.sin(b) * r); } } xf.stroke();
        xf.lineWidth = lw * .7; xf.beginPath(); for (let j = 0; j <= 6; j += 1) { const b = a + j * .055 * (i % 2 ? 1 : -1), r = CR * (1 + (riteRnd(h * 17 + i * 5 + j) - .5) * .06); xf[j ? 'lineTo' : 'moveTo'](X + Math.cos(b) * r, cy + Math.sin(b) * r); } xf.stroke(); } }
      if (q < 1) { xb.globalAlpha = (1 - q) * .9; xb.strokeStyle = c0; xb.lineWidth = (9 + 7 * h) * (1 - q) + 1; xb.beginPath(); xb.arc(X, cy, CR * (.35 + .95 * riteOut(q)), 0, RITE_TAU); xb.stroke(); for (let i = 0; i < 9; i += 1) { const a = riteRnd(h * 11 + i) * RITE_TAU, r = CR * (1 + .5 * riteOut(q)); xf.globalAlpha = 1 - q; xf.fillStyle = col(i); riteShard(xf, X + Math.cos(a) * r, cy + Math.sin(a) * r, 2.4); } } });
  };
  const capBreak = (tb) => { const L = riteSeg(tb, 0, 820); if (L >= 1) return; xf.save(); xf.globalCompositeOperation = 'source-over'; for (let i = 0; i < 9; i += 1) { const a0 = i / 9 * RITE_TAU + riteRnd(i) * .2, a = a0 + .3, d = R * (.2 + 1.5 * riteOut(L)) * (.7 + riteRnd(i + 4) * .6); xf.save(); xf.translate(X + Math.cos(a) * d, cy + Math.sin(a) * d + 320 * L * L); xf.rotate((riteRnd(i + 2) - .5) * 3 * L); xf.translate(-X, -cy); ringArc(xf, a0, a0 + .52, 1 - L * L); xf.restore(); } xf.restore(); };
  // 超越の柱: 天井まで抜けて、太いまま残ってから細くなる
  const skyPillar = (tb) => { const k = 1 - riteSeg(tb, 700, 1500); if (k <= 0) return; const w = R * (.2 + .95 * riteOut(riteSeg(tb, 0, 200))) * (.25 + .75 * k); for (const [m, a, c] of [[1.5, .45, cA], [.9, .8, c0], [.34, 1, '#ffffff']]) { const g = xb.createLinearGradient(X - w * m, 0, X + w * m, 0); g.addColorStop(0, '#0000'); g.addColorStop(.5, c); g.addColorStop(1, '#0000'); xb.globalAlpha = a * Math.min(1, k * 1.4); xb.fillStyle = g; xb.fillRect(X - w * m, 0, w * m * 2, feet + 6); } for (let i = 0; i < 26; i += 1) { const p = (tb / (420 + riteRnd(i) * 380) + riteRnd(i + 4)) % 1; xb.globalAlpha = k * Math.sin(p * Math.PI); xb.fillStyle = i % 2 ? '#fff' : cA; riteShard(xb, X + (riteRnd(i + 9) - .5) * w * 2, feet * (1 - p), 2 + riteRnd(i) * 2, 7); } };
  // 超越の印: 刻みの輪に「超」の印が4つ。結果のあとも残る
  const crest = (tb) => { const q = riteOut(riteSeg(tb, 820, 1300)); if (q <= 0) return; const HR = Math.min(mh * .66, area * .46) * (1.3 - .3 * q), turn = tb / 11000; xb.save(); xb.translate(X, feet - mh * .53); xb.rotate(turn); xb.strokeStyle = '#ffd98a'; for (const [k, lw, al] of [[1, 9, .22], [1, 2.2, 1], [.87, 1.2, .85]]) { xb.globalAlpha = q * al; xb.lineWidth = lw; xb.beginPath(); xb.arc(0, 0, HR * k, 0, RITE_TAU); xb.stroke(); } for (let i = 0; i < 48; i += 1) { const a = i / 48 * RITE_TAU; xb.globalAlpha = q * (i % 4 ? .5 : 1); xb.lineWidth = i % 4 ? 1 : 2.4; xb.beginPath(); xb.moveTo(Math.cos(a) * HR * .97, Math.sin(a) * HR * .97); xb.lineTo(Math.cos(a) * HR * (i % 4 ? .92 : .88), Math.sin(a) * HR * (i % 4 ? .92 : .88)); xb.stroke(); } xb.restore();
    xb.save(); xb.globalCompositeOperation = 'source-over'; xb.textAlign = 'center'; xb.textBaseline = 'middle'; for (let i = 0; i < 4; i += 1) { const a = turn + (i / 4 + .125) * RITE_TAU, x = X + Math.cos(a) * HR, y = feet - mh * .53 + Math.sin(a) * HR, r = R * .125 * (1.6 - .6 * q); xb.globalAlpha = q; xb.fillStyle = '#3b1d33'; xb.beginPath(); xb.arc(x, y, r, 0, RITE_TAU); xb.fill(); xb.lineWidth = 2; xb.strokeStyle = '#ffe9a0'; xb.stroke(); xb.fillStyle = '#fff3c0'; xb.font = `900 ${Math.round(r * 1.25)}px "Hiragino Mincho ProN","Yu Mincho",serif`; xb.fillText('超', x, y + r * .06); } xb.restore(); };
  // 魂格進化: 開くときの衝撃の輪(段階の数)と、周りへ走る炎の筋
  const soulBlast = (tb) => { const n = stage, by = feet - mh * .42; for (let i = 0; i < n; i += 1) { const q = riteSeg(tb, i * 110, 620 + i * 130); if (q <= 0 || q >= 1) continue; const e = riteOut(q); xb.globalAlpha = 1 - q; xb.strokeStyle = tier === 2 ? RITE_RAINBOW[i % 5] : i % 2 ? c0 : cA; xb.lineWidth = (14 + 3 * stage) * (1 - q) + 1; xb.beginPath(); xb.arc(X, by, R * (.3 + (1.4 + .32 * stage) * e), 0, RITE_TAU); xb.stroke(); }
    const m = 14 + stage * 9; for (let i = 0; i < m; i += 1) { const l = riteSeg(tb, riteRnd(i) * 160, 520 + riteRnd(i) * (300 + stage * 140)); if (l <= 0 || l >= 1) continue; const a = i / m * RITE_TAU + riteRnd(i) * .2, d = R * (.35 + (1.1 + .25 * stage) * riteOut(l)), len = R * (.3 + .08 * stage) * (1 - l); xb.globalAlpha = (1 - l) * .95; xb.strokeStyle = col(i); xb.lineCap = 'round'; xb.lineWidth = (3 + stage * .8) * (1 - l) + .6; xb.beginPath(); xb.moveTo(X + Math.cos(a) * d, by + Math.sin(a) * d); xb.lineTo(X + Math.cos(a) * (d + len), by + Math.sin(a) * (d + len)); xb.stroke(); } };
  // お布施: 捧げたダイヤが降り、本人のまわりで光にほどけて吸い込まれる
  const gemRain = (t) => { xf.save(); xf.globalCompositeOperation = 'source-over'; for (let i = 0; i < 22 + rank * 12; i += 1) { const st = riteRnd(i) * 560, fall = riteSeg(t, st, st + 430), pull = riteSeg(t, st + 400, st + 640); if (fall <= 0 || pull >= 1) continue; const x0 = X + (riteRnd(i + 4) - .5) * area * .9, y0 = cy - R * .2 + (riteRnd(i + 7) - .5) * mh * .7, x = x0 + (X - x0) * pull * pull, y = -30 + (y0 + 30) * fall * fall + (cy - y0) * pull * pull; xf.globalAlpha = 1 - pull; riteGem(xf, x, y, (6 + riteRnd(i + 9) * 7) * (1 - .6 * pull), (riteRnd(i + 2) - .5) * 1.4 + fall * 1.6); } xf.restore(); };
  // 寄付: 光になって昇る。連れていくマスモンの数だけ、小さな光も一緒に昇る。入れかわりにダイヤが祭壇へ降りる
  const farewell = (t) => { const n = Math.min(9, Math.max(1, count)); for (let i = 1; i < n; i += 1) { const l = riteSeg(t, 200 + i * 60, 1150 + i * 45); if (l <= 0 || l >= 1) continue; const sd = i % 2 ? 1 : -1, x = X + sd * (R * (.35 + .13 * i)) + Math.sin(l * 7 + i) * 9, y = feet - (feet + 40) * l * l * (1.2 - .2 * l), rr = R * .17, g = xf.createRadialGradient(x, y, 1, x, y, rr); g.addColorStop(0, '#fff'); g.addColorStop(.35, cA); g.addColorStop(1, '#0000'); xf.globalAlpha = Math.sin(l * Math.PI); xf.fillStyle = g; xf.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    for (let i = 0; i < 40; i += 1) { const l = riteSeg(t, 160 + riteRnd(i) * 620, 700 + riteRnd(i) * 780); if (l <= 0 || l >= 1) continue; xf.globalAlpha = Math.sin(l * Math.PI); xf.fillStyle = col(i); riteShard(xf, X + (riteRnd(i + 5) - .5) * mh * (.9 + l) + Math.sin(l * 6 + i) * 8, feet - mh * riteRnd(i + 8) - l * H * .45, 1.8 + riteRnd(i + 3) * 1.8, 2.6); }
    xf.save(); xf.globalCompositeOperation = 'source-over'; for (let i = 0; i < 12; i += 1) { const l = riteSeg(t, 760 + riteRnd(i) * 300, 1180 + riteRnd(i) * 300); if (l <= 0) continue; const x = X + (riteRnd(i + 6) - .5) * R * 1.5, y = -20 + (feet - 4 + riteRnd(i + 1) * 10 + 20) * l * l; xf.globalAlpha = Math.min(1, l * 4); riteGem(xf, x, y, 6 + riteRnd(i + 2) * 6, (1 - l) * 3 * (riteRnd(i) - .5)); } xf.restore(); };
  // 限界突破: 新しい★が落ちてくる跡
  const starFall = (t) => { const q = riteSeg(t, 330, T.burst), y = starY(q); if (q > 0) { const g = xb.createLinearGradient(0, y - R * 1.3, 0, y); g.addColorStop(0, '#0000'); g.addColorStop(1, cA); xb.globalAlpha = .85; xb.fillStyle = g; xb.beginPath(); xb.moveTo(X, y - R * 1.3); xb.lineTo(X + R * .17, y); xb.lineTo(X - R * .17, y); xb.fill(); } for (let i = 0; i < 18; i += 1) { const l = riteSeg(t, riteRnd(i) * 380, riteRnd(i) * 380 + 420); if (l <= 0 || l >= 1) continue; xf.globalAlpha = Math.sin(l * Math.PI); xf.fillStyle = col(i); riteShard(xf, X + (riteRnd(i + 5) - .5) * mh * 1.1, feet - l * mh, 2 + riteRnd(i + 8) * 1.6, 3.4); } };
  const starTo = feet - mh * 1.09, starY = (q) => -40 + (starTo + 40) * q * q * q;
  const pose = (list, x, y, k, solid, lit) => list.forEach((m, i) => { m.style.transform = `translate(${x}px,${y}px) scale(${k})`; veil(m, i ? lit : solid); });
  // 体は動かさない。位置・大きさ・明るさだけを変える(光の影のあいだだけ移す)
  const actors = (t, tb, on, up, hush) => {
    const back = .74 + .26 * riteBack(riteSeg(tb, 30, 330)), fall = -(1 - riteOut(riteSeg(tb, 60, 440))) * mh * .2, litOut = riteSeg(tb, 0, 50) * (1 - riteSeg(tb, 260, 560)), solidOut = +(tb > 200);
    if (kind === 'fusion') { if (on) { pose(mons, 0, fall, back, solidOut, litOut); pose(subs, 0, 0, .1, 0, 0); return; } const p = riteSeg(t, 380, T.burst - 90), lit = riteSeg(t, 180, 330), k = .66 * (1 - .8 * p * p), inn = riteOut(riteSeg(t, 0, 180)); for (const [list, sd] of [[mons, -1], [subs, 1]]) { const [x, y] = orbit(p, sd); pose(list, x - X + sd * (1 - inn) * 60, y - cy + R * .16 * (1 - p), k, (1 - riteSeg(t, 300, 350)) * inn, lit * (1 - riteSeg(p, .86, 1))); } return; }
    if (kind === 'reincarnate') { if (on) { pose(mons, 0, fall, back, solidOut, litOut); return; } const q = riteSeg(t, 280, 640), e = q * q * q; pose(mons, 0, (Y - cy) * e, 1 - .94 * e, 1 - riteSeg(t, 230, 280), riteSeg(t, 80, 240) * (1 - riteSeg(q, .9, 1))); return; }
    if (kind === 'donation') { const l = riteSeg(t, 330, 1380), e = l * l * (1.25 - .25 * l); pose(mons, 0, -(feet + 30) * e, 1 - .3 * l, 1 - riteSeg(t, 200, 330), riteSeg(t, 60, 230) * (1 - riteSeg(l, .72, 1))); return; }
    const gs = group(t), qk = quake(t) * .35, kick = gs * (on && kind !== 'soul' ? 1 + .1 * Math.sin(riteSeg(tb, 0, 300) * Math.PI) : 1), low = (1 - gs) * mh * .5, warm = on ? litOut : kind === 'soul' ? riteSeg(t, 760, T.stop - 100) * (1 - .55 * riteSeg(t, T.stop - 60, T.stop + 60)) : kind === 'transcend' ? .75 * riteSeg(t, HITS[2], T.burst) : .45 * riteSeg(t, 500, T.burst); pose(mons, Math.sin(t * .19) * qk, low, kick, 1, warm);
    // 前のオーラ: ふくらんでから、体へ吸い込まれる
    if (auraFrom) { const q = riteSeg(t, 620, T.stop - 90), s2 = gs * (1 + .16 * riteSeg(t, 140, 620) - 1.12 * q * q); auraFrom.style.opacity = on ? 0 : riteSeg(t, 0, 120) * (1 - riteSeg(q, .8, 1)); auraFrom.style.transform = `scale(${Math.max(.03, s2)}) rotate(${q * q * 14}deg)`; }
    // 次のオーラ: 画面の外まで爆発して開き、引いた絵の中へ全部おさまる
    if (auraTo) { const q = riteSeg(tb, 20, 300), back2 = riteSeg(tb, 240, 760), s3 = (.3 + (1.55 + .1 * stage) * riteOut(q)) * (1 - back2) + [1.5, 1.42, 1.32, 1.2, 1.2][stage - 1] * .7 * riteOut(back2) + (1 - riteOut(back2)) * back2 * .5; auraTo.style.opacity = on ? riteSeg(tb, 10, 90) : 0; auraTo.style.transform = `scale(${s3})`; }
    if (show) { const five = stage === 5; show.halo = on ? riteOut(riteSeg(tb, five ? 620 : 380, five ? 980 : 760)) : 0; show.pillar = on ? riteOut(riteSeg(tb, 1050, 1400)) : 0; show.crown = on ? riteBack(riteSeg(tb, 1500, 1840)) : 0; }
    if (star) { const q = riteSeg(t, 330, T.burst), hit = on ? 1 + .7 * Math.pow(1 - riteSeg(tb, 0, 260), 2) : 2.1 - .5 * q; star.style.left = `${X}px`; star.style.top = `${on ? starTo : starY(q)}px`; star.style.opacity = riteSeg(q, .02, .2); star.style.transform = `translate(-50%,-50%) scale(${hit}) rotate(${on ? 0 : (1 - q) * -300}deg)`; }
  };
  // 打たれるたびの揺れ(だんだん重く)と、魂格進化の「寄る → 開く瞬間に引く」
  const quake = (t) => (kind === 'transcend' ? HITS.reduce((n, at, i) => n + (t < at ? 0 : HEAVY[i] * Math.pow(1 - riteSeg(t, at, at + 300), 2)), 0) : 0);
  const near = (t) => (kind === 'transcend' ? HITS.reduce((n, at, i) => n + .035 * (i + 1) * riteOut(riteSeg(t, at, at + 130)) * (t >= T.burst ? 0 : 1), 0) : kind === 'soul' ? .2 * riteOut(riteSeg(t, 0, T.up)) * (t >= T.burst ? 1 - riteOut(riteSeg(t, T.burst, T.burst + 420)) : 1) : 0);
  const group = (t) => (kind !== 'soul' ? 1 : t < T.burst ? 1 + .12 * riteOut(riteSeg(t, 0, T.up)) : .7 + .42 * (1 - riteOut(riteSeg(t, T.burst, T.burst + 420))));
  const veil = (e, v0) => { const v = e === dim ? Math.round(v0 * 14) / 14 : Math.round(v0 * 100) / 100; if (e.__v === v) return; e.__v = v; e.style.opacity = v; e.style.visibility = v > .003 ? 'visible' : 'hidden'; }; // 見えない全画面の層は、重ねる仕事ごと外す
  const render = (t) => {
    // 1秒に30回で動かす(社長が見て決めた動画と同じ)。止まる所〜弾けて現れる所だけは、1秒に60回
    const quick = t > T.stop - 60 && t < T.burst + 460; if (!quick && t < T.end && Math.abs(t - lastAll) < 27) return; lastAll = t;
    const up = riteSeg(t, 0, T.up), on = t >= T.burst, tb = t - T.burst, hush = riteSeg(t, T.stop - 40, T.stop + 30) * (on ? 0 : 1), fast = spins ? riteClamp((speed(t) - .3) / .6) : 0;
    const z = on ? 1 + .15 * Math.pow(1 - riteSeg(tb, 0, 420), 3) : 1 + (spins ? 0 : .06 * up * up * up) + (spins ? .15 : .09) * hush, k = on ? 5 * Math.pow(1 - riteSeg(tb, 0, 260), 2) + (kind === 'transcend' ? [380, 610].reduce((n, at) => n + (tb < at ? 0 : 8 * Math.pow(1 - riteSeg(tb, at, at + 200), 2)), 0) : 0) : quake(t);
    // 画面いっぱいの絵は、本当に動いた時だけ描き直させる(毎コマ触ると、画面全体を塗り直す)
    { const cz = Math.round((z + near(t)) * 250) / 250, cx = k > .15 ? Math.sin(t * .11) * k : 0, cy2 = k > .15 ? Math.cos(t * .13) * k : 0, to = `translate(${cx.toFixed(1)}px,${cy2.toFixed(1)}px) scale(${cz})`; if (to !== lastCam) { lastCam = to; for (const c of cams) c.style.transform = to; } }
    // 面は、要る物だけを動かす。最高速の面(blur)はどの向きでも同じ模様なので回さない。それが全部を隠している間は、下の面を外す
    const turn = angle(t), full = fast > .985, blurOn = Math.round(fast * 50) / 50; veil(blur, blurOn); put2(face, 'visibility', full ? 'hidden' : 'visible'); if (!full) put2(face, 'transform', turn ? `rotate(${turn.toFixed(4)}turn)` : 'none'); put2(glow, 'transform', turn ? `rotate(${turn.toFixed(4)}turn)` : 'none');
    veil(glow, (kind === 'transcend' && !on ? .1 + .3 * up : kind === 'soul' && !on ? .5 * up : 1) * (on ? 1 - .3 * riteSeg(tb, 250, 900) : 1 - .5 * hush) * (1 - fast * .4));
    veil(sheen, !spins ? 0 : on ? .1 * (1 - riteSeg(tb, 0, 300)) : riteClamp(.25 * riteSeg(t, 60, 400) + .95 * speed(t)) * (1 - hush * .9)); if (spins && t < T.burst && Math.abs(t - lastSheen) >= 48) { lastSheen = t; put2(sheen, 'transform', `rotate(${(Math.sin(t * .021) * 5 - turn * 9).toFixed(1)}deg)`); }
    veil(dim, kind === 'donation' ? .12 + .14 * Math.sin(riteSeg(t, 0, T.end) * Math.PI) : !on && kind === 'soul' ? .1 + .5 * up + .34 * riteSeg(t, T.stop - 120, T.stop + 40) : on ? (kind === 'transcend' ? .16 + .16 * riteSeg(tb, 900, 1400) : .5 - .22 * riteSeg(tb, 300, 800)) : .1 + .5 * up + .26 * hush); veil(foot, riteOut(riteSeg(tb, 200, 620)));
    // 彫りの光は、内側から外へ読み込まれる
    const read = kind === 'disc' ? T.up * .62 : T.up * .8, load = kind === 'transcend' || kind === 'soul' ? 1 : t >= read ? 1 : riteOut(riteSeg(t, 60, read)); if (load !== lastGlow) { lastGlow = load; gx.globalCompositeOperation = 'source-over'; gx.clearRect(0, 0, F, F); gx.drawImage(lit, 0, 0); if (load < 1) { gx.globalCompositeOperation = 'destination-in'; const r = F * .53 * load, g = gx.createRadialGradient(F / 2, F / 2, Math.max(0, r - F * .09), F / 2, F / 2, r + 1); g.addColorStop(0, '#000'); g.addColorStop(1, '#0000'); gx.fillStyle = g; gx.fillRect(0, 0, F, F); } }
    if (Math.abs(t - lastFx) < 27 && t < T.end) { paint = false; } else { lastFx = t; paint = true; }
    if (paint) for (const c of [xb, xf]) { c.setTransform(DP, 0, 0, DP, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'lighter'; }
    if (paint && !on) {
      const dirn = turns < 0 ? -1 : 1; if (spins) { // 縁を走る光の筋(回るほど長くなる)と、読み取りの輪、吸い込まれる欠片
      const a = angle(t) * RITE_TAU, v = speed(t), len = .14 + 1.92 * v * v, rim = (D.face + 30) * s * z, al = riteSeg(t, 60, 300) * (1 - hush); xf.lineCap = 'round';
      for (let i = 0; i < 3; i += 1) for (let j = 0; j < 14; j += 1) { const q = a + i / 3 * RITE_TAU - len * j / 14 * dirn; xf.globalAlpha = al * Math.pow(1 - j / 14, 1.3) * .95; xf.strokeStyle = j < 2 ? '#fff' : v > .45 ? RITE_RAINBOW[(i + (j >> 1)) % 5] : col(i * 3 + 1); xf.lineWidth = (5 + 3 * v - j * .3) * R / 180; const q0 = q - (len / 14 + .002) * dirn; xf.lineCap = j ? 'butt' : 'round'; xf.beginPath(); xf.arc(X, Y, rim, Math.min(q, q0), Math.max(q, q0)); xf.stroke(); }
      if (v > .5) { const g = xb.createRadialGradient(X, Y, rim * .92, X, Y, rim * 1.42), h = (v - .5) * 2 * (.85 + .15 * Math.sin(t * .05)); g.addColorStop(0, '#0000'); g.addColorStop(.16, cA); g.addColorStop(1, '#0000'); xb.globalAlpha = h * .8; xb.fillStyle = g; xb.fillRect(X - rim * 1.5, Y - rim * 1.5, rim * 3, rim * 3); }
      if (load < 1) { xf.globalAlpha = .9 * riteSeg(t, 60, 160); xf.strokeStyle = c0; xf.lineWidth = 2.5; xf.beginPath(); xf.arc(X, Y, Math.max(1, fr * 1.05 * load * z), a, a + 4.4); xf.stroke(); }
      }
      if (kind === 'fusion') fusionPull(t); else if (kind === 'transcend') capRing(t); else if (kind === 'rebirth') starFall(t); else if (kind === 'offering') gemRain(t); else if (kind === 'donation') farewell(t);
      else for (let i = 0; i < 24 + tier * 10; i += 1) { const st = 140 + riteRnd(i) * T.up * .66, L = riteSeg(t, st, st + 380); if (L <= 0 || L >= 1) continue; const q = L * L * L, r = (1.8 - 1.1 * q) * R, sw = riteRnd(i + 40) * RITE_TAU + q * 1.8; xf.globalAlpha = Math.sin(L * Math.PI) * .95; xf.fillStyle = col(i); xf.save(); xf.translate(X + Math.cos(sw) * r, Y + Math.sin(sw) * r); xf.rotate(sw + .5); riteShard(xf, 0, 0, 1.6 + riteRnd(i + 80) * 1.6, 2 + 5 * q); xf.restore(); }
    } else if (paint) {
      const burst = { X, Y, R, feet, c0, col, tier }; riteBurstLight(xb, burst, tb);
      if (kind === 'fusion') helix(tb); else if (kind === 'transcend') { skyPillar(tb); capBreak(tb); crest(tb); } else if (kind === 'soul') soulBlast(tb); else if (kind === 'donation') farewell(t);
      if (!['rebirth', 'soul', 'offering', 'donation'].includes(kind)) riteBurstStones(xf, burst, tb, chip);
      if (kind !== 'donation') riteBurstShards(xf, burst, tb);
      if ((tier && !plain) || (kind === 'offering' && rank)) { // 出来のよい個体は、結果のあとも刻みの輪と欠片が残る
        const q = riteOut(riteSeg(tb, 200, 700)), HR = Math.min(mh * .66, area * .485) * (1.25 - .25 * q); xb.save(); xb.translate(X, feet - mh * .55); xb.rotate(tb / 9000); xb.strokeStyle = tier === 2 ? riteConic(xb, 0, 0) : cA;
        for (const [r, lw, al] of [[1, 7, .22], [1, 2, 1], [.86, 1, .8]]) { xb.globalAlpha = q * al; xb.lineWidth = lw; xb.beginPath(); xb.arc(0, 0, HR * r, 0, RITE_TAU); xb.stroke(); }
        for (let i = 0; i < 36; i += 1) { const a = i / 36 * RITE_TAU, r1 = HR * (i % 3 ? .92 : .87); xb.globalAlpha = q * (i % 3 ? .5 : 1); xb.lineWidth = i % 3 ? 1 : 2.4; xb.beginPath(); xb.moveTo(Math.cos(a) * HR * .97, Math.sin(a) * HR * .97); xb.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); xb.stroke(); } xb.restore();
        for (let i = 0; i < 6 + tier * 5; i += 1) { const l = (tb / (1900 + i * 120) + riteRnd(i)) % 1; xf.globalAlpha = Math.sin(l * Math.PI) * riteSeg(tb, 500, 900); xf.fillStyle = col(i); riteShard(xf, X + (riteRnd(i + 5) - .5) * mh * 1.5, feet - l * mh * 1.1, 2.4 + riteRnd(i) * 1.8); }
      }
    }
    if (word) { word.style.left = `${wide ? W * .76 : X}px`; word.style.top = `${wide ? H * .46 : Math.min(H - 66, feet + 74)}px`; word.style.opacity = on ? 1 - riteSeg(tb, 960, 1140) : 0; /* 顔に重ならないよう、足元の下に刻む */ word.style.transform = `translate(-50%,-50%) scale(${1 - .12 * riteSeg(tb, 960, 1140)})`; [...word.children].forEach((c, i) => { const q = riteSeg(tb, 200 + i * 230, 380 + i * 230); c.style.opacity = riteSeg(q, 0, .3); c.style.transform = `scale(${1 + 1.9 * Math.pow(1 - q, 2.4)})`; }); }
    veil(flash, kind === 'donation' ? 0 : !on && kind === 'transcend' ? HITS.reduce((n, at, i) => Math.max(n, t < at ? 0 : (.1 + .06 * i) * (1 - riteSeg(t, at, at + 150))), 0) : on ? .42 * Math.pow(1 - riteSeg(tb, 0, 240), 1.5) : 0);
    if (plain) actors(t, tb, on, up, hush); else {
      const sc = on ? .72 + .28 * riteBack(riteSeg(tb, 30, 330)) : .7; mons.forEach((m, i) => { m.style.transform = `translateY(${-(1 - riteOut(riteSeg(tb, 60, 460))) * mh * .22}px) scale(${sc})`; m.style.opacity = !on ? 0 : i ? riteSeg(tb, 0, 50) * (1 - riteSeg(tb, 260, 560)) : +(tb > 200); });
    }
    shade.style.opacity = (on ? riteSeg(tb, 250, 460) : kind === 'transcend' || kind === 'soul' || kind === 'rebirth' || kind === 'offering' ? 1 : plain ? 1 - riteSeg(t, 150, 400) : 0) * .6;
    const late = T.end - T.burst - 920, r = riteOut(riteSeg(tb, 520 + late, 820 + late)); res.style.opacity = r; res.style.transform = `translateY(${(1 - r) * 34}px)`; res.style.pointerEvents = t >= T.end - 200 ? 'auto' : 'none'; [...res.querySelectorAll('[data-rite-row]')].forEach((e, i) => { e.style.opacity = riteSeg(tb, 600 + late + i * 55, 760 + late + i * 55); });
  };
  const free = () => { for (const c of [art, face, blur, glow, sheen, back, front, lit, chip, ...whites]) { c.width = 0; c.height = 0; } };
  // 出来のよい個体の輪は、結果のあとも1.6秒だけ動かして止める(ふつうの個体は、結果が出たら止まる)
  return { render, free, T, rest: T.end + (tier || rank || kind === 'transcend' ? 1600 : 300) };
};
